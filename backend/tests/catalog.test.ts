import { deepEqual, equal, ok } from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../src/app.js";

test("phục vụ 15 chủ đề, nguồn và kho tri thức có thẻ", async (context) => {
  const app = await createApp(undefined, { llm: null });
  context.after(() => app.close());
  deepEqual((await app.inject("/api/health")).json(), { status: "ok" });
  equal((await app.inject("/api/topics")).json().topics.length, 15);
  const sources = (await app.inject("/api/sources")).json().sources;
  const passages = (await app.inject("/api/knowledge")).json().passages as { id: string; source: string; tags: string[] }[];
  ok(passages.length > 250);
  ok(passages.every((passage) => sources[passage.source] && passage.tags.length > 0));
  for (const value of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]) ok(passages.some((passage) => passage.id === `so-${value}-relate`));
});

test("giới hạn nguồn gọi từ trình duyệt", async (context) => {
  const app = await createApp(undefined, { llm: null });
  context.after(() => app.close());
  const allowed = await app.inject({ url: "/api/topics", headers: { origin: "http://127.0.0.1:3000" } });
  equal(allowed.headers["access-control-allow-origin"], "http://127.0.0.1:3000");
  const refused = await app.inject({ url: "/api/topics", headers: { origin: "https://example.org" } });
  equal(refused.headers["access-control-allow-origin"], undefined);
});
