import { useSyncExternalStore } from "react";
import { calculateCalendar, coreKeys, extendedKeys, reduceNumber, type Period, type ProfileKey, type ProfileResults } from "../../lib/numerology/calculate";
import type { CivilDate } from "../../lib/numerology/date";

export type SentenceKind = "sourced" | "inferred" | "open";
export type Sentence = { kind: SentenceKind; text: string; refs: string[] };
export type Line =
  | { type: "headline"; text: string }
  | { type: "heading"; text: string }
  | { type: "sentence"; sentence: Sentence }
  | { type: "action"; sentence: Sentence }
  | { type: "break" };
export type Block = { type: "heading"; text: string } | { type: "paragraph"; sentences: Sentence[] } | { type: "actions"; items: Sentence[] };
export type SourceEntry = { label: string; text: string; status: "draft" | "reviewed"; reference: { id: string; label: string; url: string } };
export type ReadingMeta = {
  kind: "topic" | "period";
  id: string;
  title: string;
  origin: "ai" | "static" | "offline";
  model: string | null;
  sources: Record<string, SourceEntry>;
  findings: Record<string, { text: string; refs: string[] }>;
};
export type Reading = ReadingMeta & { headline: string; blocks: Block[] };
export type ReadingBody = {
  kind: "topic" | "period";
  topicId?: string;
  period?: Period;
  chart: ReturnType<typeof chartOf>;
  when: { date: CivilDate; personalYear: number };
};

export type Entry =
  | { status: "streaming"; meta: ReadingMeta | null; lines: Line[] }
  | { status: "done"; reading: Reading }
  | { status: "error"; code: string; message: string; fallback: Reading | null };

export function apiBase() {
  const hostname = window.location.hostname;
  const local = hostname === "localhost" || hostname === "127.0.0.1";
  return process.env.NEXT_PUBLIC_READING_API_URL || (local ? "http://127.0.0.1:4000" : null);
}

/** Giai đoạn Đỉnh cao tại ngày đang xem, tính trong trình duyệt để không phải gửi năm sinh. */
export function pinnacleStage(profile: ProfileResults, birth: CivilDate, date: CivilDate) {
  const age = date.year - birth.year - (date.month < birth.month || (date.month === birth.month && date.day < birth.day) ? 1 : 0);
  const boundary = 36 - reduceNumber(profile.values.lifePath.value ?? 0);
  return age < boundary ? 0 : age < boundary + 9 ? 1 : age < boundary + 18 ? 2 : 3;
}

/** Chỉ gửi các con số đã tính. Họ tên và ngày sinh đầy đủ ở lại trong trình duyệt. */
export function chartOf(profile: ProfileResults, birth: CivilDate, date: CivilDate) {
  const keys: ProfileKey[] = [...coreKeys, ...extendedKeys];
  return {
    profile: Object.fromEntries(keys.map((key) => [key, profile.values[key].value])) as Record<ProfileKey, number | null>,
    birthDay: birth.day,
    lessons: profile.lessons,
    pinnacles: profile.pinnacles.map((item) => item.value),
    challenges: profile.challenges.map((item) => item.value),
    stage: pinnacleStage(profile, birth, date),
  };
}

export function readingBody(profile: ProfileResults, birth: CivilDate, date: CivilDate, target: { topicId: string } | { period: Period }): ReadingBody {
  const when = { date: { year: date.year, month: date.month, day: date.day }, personalYear: calculateCalendar(birth, date).year.value };
  return "topicId" in target
    ? { kind: "topic", topicId: target.topicId, chart: chartOf(profile, birth, date), when }
    : { kind: "period", period: target.period, chart: chartOf(profile, birth, date), when };
}

export function buildBlocks(lines: Line[]) {
  const blocks: Block[] = [];
  let headline = "";
  let open = false;
  for (const line of lines) {
    const last = blocks.at(-1);
    if (line.type === "headline") { if (!headline) headline = line.text; continue; }
    if (line.type === "break") { open = false; continue; }
    if (line.type === "heading") { blocks.push({ type: "heading", text: line.text }); open = false; continue; }
    if (line.type === "action") {
      if (last?.type === "actions") last.items.push(line.sentence);
      else blocks.push({ type: "actions", items: [line.sentence] });
      open = false;
      continue;
    }
    if (open && last?.type === "paragraph") last.sentences.push(line.sentence);
    else blocks.push({ type: "paragraph", sentences: [line.sentence] });
    open = true;
  }
  return { headline, blocks };
}

export type InterpretationStatus = { enabled: boolean; model: string | null };

export async function getInterpretationStatus(signal?: AbortSignal): Promise<InterpretationStatus> {
  const base = apiBase();
  if (!base) return { enabled: false, model: null };
  try {
    const response = await fetch(new URL("/api/interpretations/status", base), { signal, credentials: "omit" });
    if (!response.ok) return { enabled: false, model: null };
    const data = await response.json() as Partial<InterpretationStatus>;
    return { enabled: data.enabled === true, model: typeof data.model === "string" ? data.model : null };
  } catch {
    return { enabled: false, model: null };
  }
}

function validReading(value: unknown): value is Reading {
  const reading = value as Partial<Reading> | null;
  return Boolean(reading && typeof reading.title === "string" && Array.isArray(reading.blocks) && reading.sources && reading.findings);
}

/** Đọc luồng Server-Sent Events từ POST /api/readings/stream. */
export async function streamReading(body: ReadingBody, onEvent: (event: "meta" | "line", data: unknown) => void, signal?: AbortSignal): Promise<Reading> {
  const base = apiBase();
  if (!base) throw Object.assign(new Error("Không có máy chủ luận giải."), { code: "offline" });
  let response: Response;
  try {
    response = await fetch(new URL("/api/readings/stream", base), {
      method: "POST", credentials: "omit", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw Object.assign(new Error("Không kết nối được máy chủ luận giải."), { code: "offline" });
  }
  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => null) as { code?: string; message?: string } | null;
    throw Object.assign(new Error(data?.message ?? "Không tạo được bài đọc."), { code: data?.code ?? "llm_error" });
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";
    for (const chunk of chunks) {
      const event = /^event: (.+)$/m.exec(chunk)?.[1];
      const raw = /^data: (.+)$/m.exec(chunk)?.[1];
      if (!event || !raw) continue;
      const data = JSON.parse(raw) as unknown;
      if (event === "done" && validReading(data)) return data;
      if (event === "error") {
        const failure = data as { code?: string; message?: string; fallback?: unknown };
        throw Object.assign(new Error(failure.message ?? "Không tạo được bài đọc."), { code: failure.code ?? "llm_error", fallback: validReading(failure.fallback) ? failure.fallback : null });
      }
      if (event === "meta" || event === "line") onEvent(event, data);
    }
  }
  throw Object.assign(new Error("Luồng luận giải bị ngắt giữa chừng."), { code: "llm_error" });
}

// Kho bài đọc dùng chung trong trang: mỗi yêu cầu chỉ gọi một lần, các thành phần cùng theo dõi.
const entries = new Map<string, Entry>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
const set = (key: string, entry: Entry) => { entries.set(key, entry); notify(); };

export function readingKey(body: ReadingBody) {
  return JSON.stringify(body);
}

export function loadReading(body: ReadingBody, offline: () => Reading | null) {
  const key = readingKey(body);
  const current = entries.get(key);
  if (current && current.status !== "error") return Promise.resolve();
  set(key, { status: "streaming", meta: null, lines: [] });
  return streamReading(body, (event, data) => {
    const entry = entries.get(key);
    if (entry?.status !== "streaming") return;
    set(key, event === "meta" ? { ...entry, meta: data as ReadingMeta } : { ...entry, lines: [...entry.lines, data as Line] });
  }).then((reading) => set(key, { status: "done", reading }), (error: Error & { code?: string; fallback?: Reading | null }) => {
    set(key, { status: "error", code: error.code ?? "llm_error", message: error.message, fallback: error.fallback ?? offline() });
  });
}

export function useReadingEntry(key: string | null) {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    () => (key ? entries.get(key) : undefined),
    () => undefined,
  );
}
