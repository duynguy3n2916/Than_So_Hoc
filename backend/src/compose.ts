import { cyclesAt, type Grounding, type ReadingRequest } from "./analysis.js";
import { periodLabels, positionLabels, type Knowledge, type ProfileKey } from "./knowledge.js";

/**
 * Ba loại câu: theo nguồn (diễn đạt lại một đoạn tri thức), suy luận (kết hợp nhiều nguồn
 * hoặc triển khai một nhận định của tầng phân tích) và mở (ví dụ, chuyển ý, lời khuyên chung, không có nguồn).
 */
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
  origin: "ai" | "static";
  model: string | null;
  sources: Record<string, SourceEntry>;
  findings: Record<string, { text: string; refs: string[] }>;
};
export type Reading = ReadingMeta & { headline: string; blocks: Block[] };

export function readingMeta(knowledge: Knowledge, request: ReadingRequest, grounding: Grounding, origin: ReadingMeta["origin"], model: string | null): ReadingMeta {
  return {
    kind: request.kind,
    id: request.kind === "topic" ? request.topicId : request.period,
    title: grounding.title,
    origin,
    model,
    sources: Object.fromEntries(grounding.passages.map((passage) => {
      const reference = knowledge.references[passage.source];
      return [passage.id, { label: passage.label, text: passage.text, status: passage.status, reference: { id: passage.source, ...reference } }];
    })),
    findings: Object.fromEntries(grounding.findings.map((finding) => [finding.id, { text: finding.text, refs: finding.refs }])),
  };
}

const linePattern = /^([SIUA])\s*(?:\[([^\]]*)\])?\s*(.*)$/;

/** Đọc một dòng theo giao thức, kiểm tra lại mã nguồn và hạ loại câu khi mã không hợp lệ. */
export function parseLine(raw: string, passageIds: Set<string>, findingIds: Set<string>): Line | null {
  const line = raw.trim().replace(/^[-*•]\s+(?=[SIUA][\s[])/, "");
  if (!line) return { type: "break" };
  if (/^```/.test(line)) return null;
  if (/^T\s+/.test(line)) return { type: "headline", text: line.replace(/^T\s+/, "").slice(0, 240) };
  if (/^#+\s*/.test(line)) return { type: "heading", text: line.replace(/^#+\s*/, "").slice(0, 140) };
  const match = linePattern.exec(line);
  if (!match || !match[3]?.trim()) return { type: "sentence", sentence: { kind: "open", text: line.slice(0, 700), refs: [] } };
  const [, code, rawRefs = "", body] = match;
  const refs = [...new Set(rawRefs.split(/[,;\s]+/).map((id) => id.trim()).filter(Boolean))];
  const passages = refs.filter((id) => passageIds.has(id));
  const findings = refs.filter((id) => findingIds.has(id));
  const text = body.trim().slice(0, 700);
  let sentence: Sentence;
  if (code === "S") sentence = passages.length ? { kind: findings.length ? "inferred" : "sourced", text, refs: [...passages, ...findings] } : findings.length ? { kind: "inferred", text, refs: findings } : { kind: "open", text, refs: [] };
  else if (code === "I" || code === "A") sentence = passages.length || findings.length ? { kind: "inferred", text, refs: [...findings, ...passages] } : { kind: "open", text, refs: [] };
  else sentence = { kind: "open", text, refs: [] };
  return code === "A" ? { type: "action", sentence } : { type: "sentence", sentence };
}

/** Ghép các dòng thành khối hiển thị. Dùng chung cho bản tĩnh, bộ nhớ đệm và kiểm thử. */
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

const S = (id: string, text: string): Line => ({ type: "sentence", sentence: { kind: "sourced", text, refs: [id] } });
const I = (refs: string[], text: string): Line => ({ type: "sentence", sentence: { kind: "inferred", text, refs } });
const H = (text: string): Line => ({ type: "heading", text });
const B: Line = { type: "break" };

/** Bản đọc không cần AI: ghép trực tiếp đoạn tri thức và nhận định, vẫn ghi nguồn từng câu. */
export function staticLines(knowledge: Knowledge, request: ReadingRequest, grounding: Grounding): Line[] {
  const has = (id: string) => grounding.passages.some((passage) => passage.id === id);
  const passage = (id: string) => (has(id) ? [S(id, knowledge.byId.get(id)!.text)] : []);
  const lines: Line[] = [];
  const { chart } = request;
  const cycles = cyclesAt(request.when);

  if (request.kind === "topic" && grounding.topic) {
    const topic = grounding.topic;
    const path = chart.profile.lifePath;
    lines.push({ type: "headline", text: `${topic.title} qua Số chủ đạo ${path ?? "?"}${chart.profile.soulUrge !== null ? ` và Linh hồn ${chart.profile.soulUrge}` : ""}` });
    if (has(`topic-${topic.id}`)) lines.push(S(`topic-${topic.id}`, topic.intro), B);
    const keys = [...new Set(["lifePath", ...topic.indices] as ProfileKey[])];
    for (const key of keys) {
      const number = chart.profile[key];
      if (number === null) continue;
      lines.push(H(`${positionLabels[key]} ${key === "birthday" && chart.birthDay !== number ? `${chart.birthDay}/${number}` : number}`));
      lines.push(...passage(`vi-tri-${key}`), ...passage(key === "birthday" ? `birthday-${chart.birthDay}` : `${key}-${number}`), B);
      for (const item of grounding.passages.filter((entry) => entry.tags.includes(`n:${number}`) && entry.id.startsWith("so-"))) lines.push(S(item.id, item.text));
      lines.push(B);
    }
    const chartFindings = grounding.findings.filter((finding) => !finding.id.startsWith("f-lop-") && !finding.id.startsWith("f-cong-huong"));
    if (chartFindings.length) {
      lines.push(H("Khi đặt các chỉ số cạnh nhau"));
      for (const finding of chartFindings) lines.push(I([finding.id, ...finding.refs], finding.text), B);
    }
    lines.push(H("Thời điểm hiện tại"));
    for (const finding of grounding.findings.filter((entry) => entry.id.startsWith("f-lop-") || entry.id.startsWith("f-cong-huong"))) lines.push(I([finding.id, ...finding.refs], finding.text));
    lines.push(B, H("Việc nên làm"));
    for (const focus of topic.focus) lines.push({ type: "action", sentence: { kind: "sourced", text: focus, refs: [`topic-${topic.id}`].filter(has) } });
    lines.push(H("Câu hỏi tự suy ngẫm"), { type: "sentence", sentence: { kind: "open", text: topic.reflection, refs: [] } });
    return lines;
  }

  if (request.kind !== "period") return lines;
  const value = cycles[request.period];
  const label = periodLabels[request.period];
  lines.push({ type: "headline", text: `${grounding.title}: ${label} ${value}` });
  const [layer, ...rest] = grounding.findings;
  if (layer) lines.push(I([layer.id, ...layer.refs], layer.text), B);
  lines.push(H(`Năng lượng số ${value}`), ...passage(`vi-tri-${request.period}`), ...passage(`${request.period}-${value}`), B);
  for (const aspect of ["core", "gift", "shadow"]) lines.push(...passage(`so-${value}-${aspect}`));
  const own = rest.filter((finding) => !["f-dinh-cao", "f-thu-thach"].includes(finding.id));
  if (own.length) {
    lines.push(B, H(request.period === "day" ? "Điều riêng của ngày này" : request.period === "month" ? "Điều riêng của tháng này" : "Điều riêng của năm này"));
    for (const finding of own) lines.push(I([finding.id, ...finding.refs], finding.text), B);
  }
  const prompt = knowledge.byId.get(`${request.period}-${value}`)?.text.split("Câu hỏi gợi mở: ")[1];
  if (prompt) lines.push(H("Câu hỏi tự suy ngẫm"), S(`${request.period}-${value}`, prompt));
  return lines;
}
