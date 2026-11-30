import { equal, match, notDeepEqual, ok } from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import type { Generator } from "../src/llm.js";

const chart = {
  profile: { lifePath: 3, expression: 8, soulUrge: 11, personality: 6, birthday: 11, attitude: 7, maturity: 11, balance: 5 },
  birthDay: 29, lessons: [2, 7], pinnacles: [6, 4, 1, 5], challenges: [2, 2, 0, 4], stage: 1,
};
// Sinh ngày 12/4: Năm cá nhân 2026 là 8, Tháng 11 là 1, nên 3/11, 12/11, 21/11 và 30/11 đều là Ngày cá nhân 4.
const when = (day: number) => ({ date: { year: 2026, month: 11, day }, personalYear: 8 });
type Sentence = { kind: string; text: string; refs: string[] };
type Block = { type: string; text?: string; sentences?: Sentence[]; items?: Sentence[] };
const sentences = (blocks: Block[]) => blocks.flatMap((block) => block.sentences ?? block.items ?? []);

test("các ngày cùng Ngày cá nhân vẫn có bài đọc khác nhau", async (context) => {
  const app = await createApp(undefined, { llm: null });
  context.after(() => app.close());
  const read = async (day: number) => (await app.inject({ method: "POST", url: "/api/readings", payload: { kind: "period", period: "day", chart, when: when(day) } })).json();
  const [a, b, c] = await Promise.all([read(3), read(12), read(30)]);
  for (const reading of [a, b, c]) {
    equal(reading.origin, "static");
    match(reading.headline, /Ngày cá nhân 4/);
    ok(sentences(reading.blocks).every((sentence: Sentence) => sentence.kind === "open" || sentence.refs.every((id) => reading.sources[id] || reading.findings[id])));
  }
  const text = (reading: { blocks: Block[] }) => sentences(reading.blocks).map((sentence) => sentence.text).join(" ");
  notDeepEqual(text(a), text(b));
  notDeepEqual(text(b), text(c));
  match(text(a), /Thứ Ba/);
  match(text(c), /Thứ Hai/);
  match(text(c), /chuyển sang số 2/);
  ok(c.findings["f-chuyen-thang"] && !a.findings["f-chuyen-thang"]);
});

test("bài theo tháng, năm và chủ đề có nhận định kết hợp", async (context) => {
  const app = await createApp(undefined, { llm: null });
  context.after(() => app.close());
  const month = (await app.inject({ method: "POST", url: "/api/readings", payload: { kind: "period", period: "month", chart, when: when(30) } })).json();
  match(month.findings["f-ngay-mo-dau"].text, /9\/11, 18\/11, 27\/11/);
  const year = (await app.inject({ method: "POST", url: "/api/readings", payload: { kind: "period", period: "year", chart, when: when(30) } })).json();
  ok(year.findings["f-lop-nam"]);
  const love = (await app.inject({ method: "POST", url: "/api/readings", payload: { kind: "topic", topicId: "love", chart, when: when(30) } })).json();
  equal(love.title, "Tình duyên");
  ok(love.sources["so-11-relate"] && love.sources["soulUrge-11"]);
  match(love.findings["f-trong-ngoai"].text, /Linh hồn 11/);
  ok(love.findings["f-lap-11"]);
  equal((await app.inject({ method: "POST", url: "/api/readings", payload: { kind: "topic", topicId: "unknown", chart, when: when(30) } })).statusCode, 404);
  equal((await app.inject({ method: "POST", url: "/api/readings", payload: { kind: "period", chart, when: when(30) } })).statusCode, 400);
  equal((await app.inject({ method: "POST", url: "/api/readings", payload: { kind: "period", period: "day", chart, when: { ...when(31) } } })).statusCode, 400);
  equal((await app.inject({ method: "POST", url: "/api/readings", payload: { kind: "topic", topicId: "love", chart: { ...chart, name: "A" }, when: when(30) } })).statusCode, 400);
});

function events(body: string) {
  return body.trim().split("\n\n").filter((chunk) => !chunk.startsWith(":")).map((chunk) => {
    const [eventLine, dataLine] = chunk.split("\n");
    return { event: eventLine.replace("event: ", ""), data: JSON.parse(dataLine.replace("data: ", "")) };
  });
}

test("stream luận giải theo dòng, kiểm tra mã nguồn và hạ loại câu", async (context) => {
  const prompts: string[] = [];
  const generate: Generator = async (prompt, onText) => {
    prompts.push(prompt.user);
    const text = "T Yêu bằng trực giác\nS [soulUrge-11] Bạn cần kết nối tinh thần.\nI [f-trong-ngoai, so-6-relate] Người khác thấy bạn chu đáo trước khi thấy chiều sâu.\n\nS [bia-dat] Câu có mã bịa.\nI [] Câu suy luận thiếu mã.\n# Việc nên làm\nA [topic-love] Hỏi một câu mở.\n";
    for (let index = 0; index < text.length; index += 7) onText(text.slice(index, index + 7));
  };
  const app = await createApp(undefined, { llm: { model: "test", generate } });
  context.after(() => app.close());
  equal((await app.inject("/api/interpretations/status")).json().enabled, true);

  const response = await app.inject({ method: "POST", url: "/api/readings/stream", payload: { kind: "topic", topicId: "love", chart, when: when(30) } });
  equal(response.statusCode, 200);
  match(String(response.headers["content-type"]), /text\/event-stream/);
  const list = events(response.body);
  equal(list[0].event, "meta");
  ok(list.filter((item) => item.event === "line").length >= 6);
  const done = list.at(-1)!;
  equal(done.event, "done");
  equal(done.data.origin, "ai");
  equal(done.data.headline, "Yêu bằng trực giác");
  const all = sentences(done.data.blocks);
  equal(all[0].kind, "sourced");
  equal(all[1].kind, "inferred");
  equal(all[2].kind, "open");
  equal(all[3].kind, "open");
  equal(done.data.blocks.at(-1).type, "actions");
  match(prompts[0], /\[so-11-relate\]/);
  match(prompts[0], /\[f-trong-ngoai\]/);
  match(prompts[0], /Thứ Hai, 30\/11\/2026/);

  const again = await app.inject({ method: "POST", url: "/api/readings/stream", payload: { kind: "topic", topicId: "love", chart, when: when(30) } });
  equal(events(again.body).length, 1);
  equal(prompts.length, 1);
});

test("lỗi OpenAI trả về bản tĩnh để giao diện dùng tiếp", async (context) => {
  const { InterpretationError } = await import("../src/llm.js");
  const generate: Generator = async () => { throw new InterpretationError("llm_quota", "Hết hạn mức."); };
  const app = await createApp(undefined, { llm: { model: "test", generate } });
  context.after(() => app.close());
  const list = events((await app.inject({ method: "POST", url: "/api/readings/stream", payload: { kind: "period", period: "day", chart, when: when(3) } })).body);
  const failure = list.at(-1)!;
  equal(failure.event, "error");
  equal(failure.data.code, "llm_quota");
  equal(failure.data.fallback.origin, "static");
  const json = await app.inject({ method: "POST", url: "/api/readings", payload: { kind: "period", period: "day", chart, when: when(3) } });
  equal(json.statusCode, 429);
});

test("gửi nhịp giữ kết nối khi mô hình im lặng", async (context) => {
  const generate: Generator = async (_prompt, onText) => {
    await new Promise((resolve) => setTimeout(resolve, 60));
    onText("T Tiêu đề\nS [soulUrge-11] Bạn cần kết nối tinh thần.\n");
  };
  const app = await createApp(undefined, { llm: { model: "test", generate }, heartbeatMs: 10 });
  context.after(() => app.close());
  const response = await app.inject({ method: "POST", url: "/api/readings/stream", payload: { kind: "topic", topicId: "love", chart, when: when(30) } });
  match(response.body, /^: ping$/m);
  equal(events(response.body).at(-1)!.event, "done");
});

test("trustProxy: giới hạn tần suất tính theo IP thật trong x-forwarded-for", async (context) => {
  const generate: Generator = async (_prompt, onText) => { onText("T Tiêu đề\nS [soulUrge-11] Bạn cần kết nối tinh thần.\n"); };
  const app = await createApp(undefined, { llm: { model: "test", generate }, rateLimit: 1, trustProxy: true });
  context.after(() => app.close());
  const ask = (ip: string, day: number) => app.inject({ method: "POST", url: "/api/readings", headers: { "x-forwarded-for": ip }, payload: { kind: "period", period: "day", chart, when: when(day) } });
  equal((await ask("203.0.113.1", 1)).statusCode, 200);
  equal((await ask("203.0.113.2", 2)).statusCode, 200);
  equal((await ask("203.0.113.1", 3)).statusCode, 429);
});
