import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import cors from "@fastify/cors";
import { daysInMonth, ground, type Chart, type Grounding, type ReadingRequest, type When } from "./analysis.js";
import { buildBlocks, parseLine, readingMeta, staticLines, type Line, type Reading, type ReadingMeta } from "./compose.js";
import { loadKnowledge, periods, profileKeys, type Knowledge, type Period } from "./knowledge.js";
import { buildPrompt, generatorFromEnv, InterpretationError, type Generator } from "./llm.js";

const loopbackOrigins = ["http://127.0.0.1:3000", "http://localhost:3000"];

/**
 * trustProxy: đọc IP người dùng từ x-forwarded-for khi chạy sau proxy (Lambda Web Adapter, load balancer).
 * heartbeatMs: chu kỳ gửi dòng chú thích SSE để proxy và mạng di động không cắt luồng đang im lặng.
 */
type AppOptions = { llm?: { model: string; generate: Generator } | null; rateLimit?: number; trustProxy?: boolean; heartbeatMs?: number };
type Body = { kind: "topic" | "period"; topicId?: string; period?: Period; chart: Chart; when: When };

const numberValue = { type: ["integer", "null"], minimum: 1, maximum: 33 };
const readingBody = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "chart", "when"],
  properties: {
    kind: { type: "string", enum: ["topic", "period"] },
    topicId: { type: "string", pattern: "^[a-z-]{1,32}$" },
    period: { type: "string", enum: periods },
    chart: {
      type: "object",
      additionalProperties: false,
      required: ["profile", "birthDay", "lessons", "pinnacles", "challenges", "stage"],
      properties: {
        profile: { type: "object", additionalProperties: false, required: [...profileKeys], properties: Object.fromEntries(profileKeys.map((key) => [key, numberValue])) },
        birthDay: { type: "integer", minimum: 1, maximum: 31 },
        lessons: { type: "array", maxItems: 9, items: { type: "integer", minimum: 1, maximum: 9 } },
        pinnacles: { type: "array", minItems: 4, maxItems: 4, items: { type: "integer", minimum: 1, maximum: 33 } },
        challenges: { type: "array", minItems: 4, maxItems: 4, items: { type: "integer", minimum: 0, maximum: 9 } },
        stage: { type: "integer", minimum: 0, maximum: 3 },
      },
    },
    when: {
      type: "object",
      additionalProperties: false,
      required: ["date", "personalYear"],
      properties: {
        date: {
          type: "object", additionalProperties: false, required: ["year", "month", "day"],
          properties: { year: { type: "integer", minimum: 1900, maximum: 2200 }, month: { type: "integer", minimum: 1, maximum: 12 }, day: { type: "integer", minimum: 1, maximum: 31 } },
        },
        personalYear: { type: "integer", minimum: 1, maximum: 9 },
      },
    },
  },
};

function toRequest(body: Body): ReadingRequest | string {
  if (body.when.date.day > daysInMonth(body.when.date.year, body.when.date.month)) return "Ngày không hợp lệ.";
  if (body.kind === "topic") return body.topicId ? { kind: "topic", topicId: body.topicId, chart: body.chart, when: body.when } : "Thiếu chủ đề.";
  return body.period ? { kind: "period", period: body.period, chart: body.chart, when: body.when } : "Thiếu kỳ.";
}

/** Đọc chữ do mô hình sinh ra theo từng dòng hoàn chỉnh. */
function lineReader(grounding: Grounding, onLine: (line: Line) => void) {
  const passageIds = new Set(grounding.passages.map((passage) => passage.id));
  const findingIds = new Set(grounding.findings.map((finding) => finding.id));
  let buffer = "";
  const emit = (raw: string) => { const line = parseLine(raw, passageIds, findingIds); if (line) onLine(line); };
  return {
    push(chunk: string) {
      buffer += chunk;
      const parts = buffer.split("\n");
      buffer = parts.pop() ?? "";
      parts.forEach(emit);
    },
    end() { if (buffer.trim()) emit(buffer); buffer = ""; },
  };
}

export async function createApp(origins = loopbackOrigins, options: AppOptions = {}) {
  const knowledge: Knowledge = await loadKnowledge();
  const llm = options.llm === undefined ? generatorFromEnv() : options.llm;
  const app = Fastify({ trustProxy: options.trustProxy ?? process.env.TRUST_PROXY?.trim().toLowerCase() === "true", bodyLimit: 8 * 1024, ajv: { customOptions: { removeAdditional: false } } });
  await app.register(cors, { origin: origins, methods: ["GET", "HEAD", "POST"], allowedHeaders: ["content-type"], credentials: false });

  const cache = new Map<string, Reading>();
  const hits = new Map<string, number[]>();
  const limit = options.rateLimit ?? 40;

  const staticReading = (request: ReadingRequest, grounding: Grounding): Reading => ({
    ...readingMeta(knowledge, request, grounding, "static", null),
    ...buildBlocks(staticLines(knowledge, request, grounding)),
  });

  /** Chuẩn bị: kiểm tra đầu vào, chọn tài liệu, xử lý bộ nhớ đệm và giới hạn tốc độ. */
  function prepare(request: FastifyRequest<{ Body: Body }>, reply: FastifyReply) {
    const parsed = toRequest(request.body);
    if (typeof parsed === "string") { void reply.code(400).send({ message: parsed }); return null; }
    const grounding = ground(knowledge, parsed);
    if (!grounding) { void reply.code(404).send({ message: "Không tìm thấy chủ đề." }); return null; }
    const key = JSON.stringify(request.body);
    if (!llm) return { parsed, grounding, key, ready: staticReading(parsed, grounding) };
    const cached = cache.get(key);
    if (cached) return { parsed, grounding, key, ready: cached };
    const now = Date.now();
    const recent = (hits.get(request.ip) ?? []).filter((time) => now - time < 60_000);
    if (recent.length >= limit) { void reply.code(429).send({ code: "rate_limited", message: "Bạn đang gửi quá nhiều yêu cầu. Thử lại sau một phút." }); return null; }
    hits.set(request.ip, [...recent, now]);
    return { parsed, grounding, key, ready: null as Reading | null };
  }

  async function generate(parsed: ReadingRequest, grounding: Grounding, key: string, onMeta: (meta: ReadingMeta) => void, onLine: (line: Line) => void, signal: AbortSignal) {
    const meta = readingMeta(knowledge, parsed, grounding, "ai", llm!.model);
    onMeta(meta);
    const lines: Line[] = [];
    const reader = lineReader(grounding, (line) => { lines.push(line); onLine(line); });
    await llm!.generate(buildPrompt(knowledge, parsed, grounding), (chunk) => reader.push(chunk), signal);
    reader.end();
    const reading: Reading = { ...meta, ...buildBlocks(lines) };
    if (reading.blocks.length === 0) throw new InterpretationError("llm_error", "Luận giải trống.");
    cache.set(key, reading);
    if (cache.size > 500) cache.delete(cache.keys().next().value!);
    return reading;
  }

  const errorOf = (error: unknown) => error instanceof InterpretationError ? { code: error.code, message: error.message } : { code: "llm_error", message: "Không tạo được luận giải." };

  app.get("/api/interpretations/status", async () => ({ enabled: Boolean(llm), model: llm?.model ?? null }));

  app.post<{ Body: Body }>("/api/readings", { schema: { body: readingBody } }, async (request, reply) => {
    const prepared = prepare(request, reply);
    if (!prepared) return reply;
    if (prepared.ready) return prepared.ready;
    try {
      return await generate(prepared.parsed, prepared.grounding, prepared.key, () => undefined, () => undefined, AbortSignal.timeout(300_000));
    } catch (error) {
      request.log.error(error);
      const failure = errorOf(error);
      return reply.code(failure.code === "llm_quota" ? 429 : 502).send({ ...failure, fallback: staticReading(prepared.parsed, prepared.grounding) });
    }
  });

  /** Cùng nội dung như trên nhưng gửi dần qua Server-Sent Events: meta, line, rồi done hoặc error. */
  app.post<{ Body: Body }>("/api/readings/stream", { schema: { body: readingBody } }, async (request, reply) => {
    const prepared = prepare(request, reply);
    if (!prepared) return reply;
    reply.hijack();
    reply.raw.writeHead(200, { ...reply.getHeaders() as Record<string, string>, "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", connection: "keep-alive", "x-accel-buffering": "no" });
    const send = (event: string, data: unknown) => { if (!reply.raw.writableEnded) reply.raw.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); };

    if (prepared.ready) {
      send("done", prepared.ready);
      reply.raw.end();
      return;
    }
    const controller = new AbortController();
    reply.raw.on("close", () => { if (!reply.raw.writableFinished) controller.abort(); });
    const heartbeat = setInterval(() => { if (!reply.raw.writableEnded) reply.raw.write(": ping\n\n"); }, options.heartbeatMs ?? 15_000);
    try {
      const reading = await generate(prepared.parsed, prepared.grounding, prepared.key, (meta) => send("meta", meta), (line) => send("line", line), controller.signal);
      send("done", reading);
    } catch (error) {
      if (!controller.signal.aborted) {
        request.log.error(error);
        send("error", { ...errorOf(error), fallback: staticReading(prepared.parsed, prepared.grounding) });
      }
    } finally {
      clearInterval(heartbeat);
    }
    reply.raw.end();
  });

  app.get("/api/health", async () => ({ status: "ok" }));
  app.get("/api/topics", async () => ({ topics: knowledge.topics }));
  app.get("/api/sources", async () => ({ sources: knowledge.references }));
  /** Toàn bộ kho tri thức, để người duyệt nội dung đọc và kiểm tra. */
  app.get("/api/knowledge", async () => ({ passages: knowledge.passages }));

  return app;
}
