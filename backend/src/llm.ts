import type { Grounding, ReadingRequest } from "./analysis.js";
import { cyclesAt } from "./analysis.js";
import type { Knowledge } from "./knowledge.js";

export type Prompt = { system: string; user: string };
/** Gọi mô hình và đẩy từng mẩu chữ ra ngay khi nhận được. */
export type Generator = (prompt: Prompt, onText: (chunk: string) => void, signal: AbortSignal) => Promise<void>;

export class InterpretationError extends Error {
  constructor(public code: "llm_auth" | "llm_quota" | "llm_error", message: string) { super(message); }
}

const systemPrompt = `Bạn là người luận giải thần số học Pitago bằng tiếng Việt cho website "Bản Đồ Số". Bạn giải thích cặn kẽ như một buổi trò chuyện riêng, nhưng điểm khác biệt là mọi ý về con số đều có nguồn rõ ràng.

ĐẦU RA theo GIAO THỨC DÒNG. Mỗi dòng đúng một câu, bắt đầu bằng mã:
T <tiêu đề bài, một câu ngắn nêu ý chính>        (chỉ một lần, ở dòng đầu)
# <tiêu đề phần>
S [mã tài liệu, ...] <câu diễn đạt lại bằng lời của bạn một ý có trong đoạn tài liệu mang mã đó>
I [mã nhận định hoặc mã tài liệu, ...] <câu suy luận: kết hợp từ hai nguồn trở lên, giải thích vì sao, hoặc triển khai một NHẬN ĐỊNH>
U <câu không cần nguồn: ví dụ tình huống đời thường, câu chuyển ý, lời động viên>
A [mã, ...] <một việc cụ thể nên làm, làm được ngay>
Dòng trống nghĩa là sang đoạn mới. Không dùng JSON, không in đậm, không gạch đầu dòng, không đánh số.

QUY TẮC NGUỒN:
- Chỉ dùng mã có trong danh sách TÀI LIỆU và NHẬN ĐỊNH. Không bịa mã.
- Mọi câu nói con số hay chỉ số mang ý nghĩa gì phải là S hoặc I có mã. Không thêm ý nghĩa con số nằm ngoài tài liệu.
- Câu U chỉ dùng cho ví dụ, chuyển ý, lời khuyên chung; không quá một phần năm số câu.
- Ưu tiên câu I: điểm mạnh của bài là KẾT HỢP các chỉ số và bối cảnh thời gian để rút ra điều riêng cho người này, không phải đọc lại từng con số. Mỗi phần cần ít nhất một câu I giải thích quan hệ giữa hai yếu tố.
- Đoạn có ghi "(chờ duyệt)" vẫn dùng được như tài liệu.

DỄ HIỂU LÀ ƯU TIÊN SỐ MỘT. Người đọc không biết gì về thần số học và thường đọc lướt trên điện thoại:
- Câu đầu tiên sau mỗi tiêu đề phần là câu chốt: nói thẳng kết luận của cả phần, đọc riêng câu đó cũng hiểu phần này nói gì. Các câu sau mới giải thích và cho ví dụ.
- Mỗi câu một ý, ngắn, tối đa khoảng 25 từ. Mỗi đoạn 2–3 câu.
- Dùng từ đời thường như khi nói chuyện. Tránh từ Hán Việt nặng, từ trừu tượng và câu sáo rỗng như "hành trình", "năng lượng vũ trụ", "rung động", "tiềm năng vô hạn".
- Lần đầu nhắc một thuật ngữ (Số chủ đạo, Sứ mệnh, Linh hồn, Nhân cách, Năm cá nhân, số bậc thầy, Đỉnh cao...), giải thích nó là gì trong vài chữ.
- Mỗi khi nói một con số mang ý nghĩa gì, nói luôn điều đó thể hiện ra sao trong đời sống hằng ngày: lúc đi làm, khi yêu, với gia đình, khi tiêu tiền.
- Ví dụ phải là cảnh cụ thể, dễ hình dung (một cuộc họp, một tin nhắn, một buổi tối cuối tuần), không chung chung.
- Tiêu đề phần là cụm từ ngắn, rõ nghĩa, nói thẳng nội dung (ví dụ "Điều bạn cần trong tình yêu"), không dùng ẩn dụ khó đoán.
- Dòng A bắt đầu bằng động từ và nói rõ làm gì, khi nào hoặc trong bao lâu (ví dụ "Dành 10 phút tối nay viết ra...").

GIỌNG VĂN: xưng "bạn", ấm áp, cụ thể, trung thực. Không phán số phận, không hứa kết quả, không khuyên y tế, pháp lý hay đầu tư. Tiếng Việt tự nhiên, có dấu đầy đủ, câu hoàn chỉnh. Không lặp ý giữa các phần.`;

const weekdayNames = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

export function buildPrompt(knowledge: Knowledge, request: ReadingRequest, grounding: Grounding): Prompt {
  const material = grounding.passages.map((passage) => `[${passage.id}] ${passage.label}${passage.status === "draft" ? " (chờ duyệt)" : ""}: ${passage.text}`).join("\n");
  const findings = grounding.findings.map((finding) => `[${finding.id}] ${finding.text} (căn cứ: ${finding.refs.join(", ")})`).join("\n");
  const { date } = request.when;
  const cycles = cyclesAt(request.when);
  const weekday = weekdayNames[new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay()];
  const context = `Ngày đang xem: ${weekday}, ${date.day}/${date.month}/${date.year}. Năm cá nhân ${cycles.year}, Tháng cá nhân ${cycles.month}, Ngày cá nhân ${cycles.day}.`;

  let task: string;
  if (request.kind === "topic" && grounding.topic) {
    const topic = grounding.topic;
    task = `CHỦ ĐỀ: ${topic.title}. ${topic.intro}
Câu hỏi suy ngẫm gốc: ${topic.reflection}

Viết bài luận giải đầy đủ cho chủ đề này, tổng khoảng 1.000–1.400 từ:
- Dòng T, rồi một đoạn mở đầu 2–3 câu nói gọn người này trong chủ đề, như tóm tắt cho người chỉ đọc đoạn này (chưa cần tiêu đề phần).
- 5–6 phần có tiêu đề ngắn, rõ nghĩa${topic.id === "overview" ? ": bức tranh chung từ Số chủ đạo; tài năng tự nhiên; bên trong và bên ngoài; nét nổi bật khi các số lặp lại hoặc là số bậc thầy; giai đoạn cuộc đời hiện tại; thời điểm hiện tại" : ", đi từ nhu cầu bên trong, cách thể hiện ra ngoài, thế mạnh, chỗ dễ vướng, giai đoạn và thời điểm hiện tại trong chủ đề"}. Mỗi phần 2–3 đoạn ngắn, mở bằng câu chốt, có một ví dụ tình huống cụ thể.
- Phần "Việc nên làm" gồm 5 dòng A.
- Phần "Câu hỏi tự suy ngẫm" gồm 1–2 dòng U.`;
  } else {
    const period = request.kind === "period" ? request.period : "day";
    const size = period === "day" ? "300–450" : period === "month" ? "450–650" : "600–850";
    task = `KỲ ĐANG XEM: ${grounding.title} (${period === "day" ? "Ngày" : period === "month" ? "Tháng" : "Năm"} cá nhân ${cycles[period]}).

Viết bài đọc riêng cho ${period === "day" ? "ngày" : period === "month" ? "tháng" : "năm"} này, khoảng ${size} từ:
- Dòng T nêu điều riêng nhất của kỳ này, không chỉ nhắc lại tên con số.
- Mở đầu bằng cách ba lớp năm, tháng${period === "day" ? ", ngày" : ""} lồng vào nhau tạo ra sắc thái gì.
- Bắt buộc dùng các NHẬN ĐỊNH về vị trí trong lịch, kỳ trước và kỳ sau, cộng hưởng với chỉ số gốc để giải thích vì sao kỳ này khác những kỳ có cùng con số. Không viết một bài mô tả chung về số ${cycles[period]}.
- 3–4 phần có tiêu đề ngắn, rõ nghĩa, mỗi phần mở bằng câu chốt; cuối cùng là phần "Việc nên làm" với 3 dòng A và phần "Câu hỏi tự suy ngẫm" với 1 dòng U.`;
  }

  return { system: systemPrompt, user: `${context}\n\n${task}\n\nTÀI LIỆU:\n${material}\n\nNHẬN ĐỊNH (do tầng phân tích suy ra từ bản đồ số):\n${findings || "(không có)"}` };
}

type OpenAIOptions = { apiKey: string; model: string; baseUrl: string; reasoningEffort?: string; stream: boolean; timeoutMs?: number };

async function failure(response: Response): Promise<InterpretationError> {
  if (response.status === 401 || response.status === 403) return new InterpretationError("llm_auth", "Khóa OpenAI không hợp lệ hoặc không có quyền dùng mô hình này.");
  if (response.status === 429) return new InterpretationError("llm_quota", "OpenAI đang giới hạn yêu cầu hoặc tài khoản đã hết hạn mức.");
  const detail = await response.text().catch(() => "");
  console.error(`OpenAI ${response.status}: ${detail.slice(0, 500)}`);
  return new InterpretationError("llm_error", "OpenAI trả về lỗi khi tạo luận giải.");
}

export function openAIGenerator({ apiKey, model, baseUrl, reasoningEffort, stream, timeoutMs = 240_000 }: OpenAIOptions): Generator {
  const call = (prompt: Prompt, streaming: boolean, signal: AbortSignal) => {
    const body: Record<string, unknown> = {
      model,
      messages: [{ role: "system", content: prompt.system }, { role: "user", content: prompt.user }],
      max_completion_tokens: 16_000,
      stream: streaming,
    };
    if (reasoningEffort) body.reasoning_effort = reasoningEffort;
    return fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]),
    });
  };

  return async (prompt, onText, signal) => {
    let response: Response;
    let streaming = stream;
    try {
      response = await call(prompt, streaming, signal);
      // Một số tài khoản chưa xác minh tổ chức không được stream: tự chuyển sang gọi một lần.
      if (streaming && response.status === 400) {
        const detail = await response.clone().text().catch(() => "");
        if (/stream/i.test(detail)) { streaming = false; response = await call(prompt, false, signal); }
      }
    } catch {
      if (signal.aborted) throw new InterpretationError("llm_error", "Đã hủy yêu cầu.");
      throw new InterpretationError("llm_error", "Không kết nối được OpenAI.");
    }
    if (!response.ok) throw await failure(response);

    if (!streaming || !response.body) {
      const data = await response.json() as { choices?: { finish_reason?: string; message?: { content?: string | null } }[] };
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new InterpretationError("llm_error", "OpenAI không trả về nội dung.");
      onText(content);
      return;
    }

    const decoder = new TextDecoder();
    let buffer = "", received = false, finish: string | undefined;
    for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
      buffer += decoder.decode(chunk, { stream: true });
      const events = buffer.split("\n");
      buffer = events.pop() ?? "";
      for (const event of events) {
        const data = event.replace(/^data:\s*/, "").trim();
        if (!event.startsWith("data:") || !data || data === "[DONE]") continue;
        try {
          const parsed = JSON.parse(data) as { choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[] };
          const text = parsed.choices?.[0]?.delta?.content;
          if (text) { received = true; onText(text); }
          finish = parsed.choices?.[0]?.finish_reason ?? finish;
        } catch { /* Bỏ qua mẩu dữ liệu hỏng. */ }
      }
    }
    if (!received) throw new InterpretationError("llm_error", "OpenAI không trả về nội dung.");
    if (finish === "length") console.warn("OpenAI dừng vì chạm giới hạn độ dài.");
  };
}

export function generatorFromEnv(env = process.env) {
  const apiKey = env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;
  const model = env.OPENAI_MODEL?.trim() || "gpt-5-mini";
  const configuredEffort = env.OPENAI_REASONING_EFFORT?.trim();
  const reasoningEffort = configuredEffort === "none" ? undefined : configuredEffort || (/^(gpt-5|o\d)/.test(model) ? "low" : undefined);
  const stream = env.OPENAI_STREAM?.trim().toLowerCase() !== "false";
  return { model, generate: openAIGenerator({ apiKey, model, baseUrl: env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1", reasoningEffort, stream }) };
}
