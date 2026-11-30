import { readFile } from "node:fs/promises";

export const periods = ["day", "month", "year"] as const;
export type Period = (typeof periods)[number];
export const profileKeys = ["lifePath", "expression", "soulUrge", "personality", "birthday", "attitude", "maturity", "balance"] as const;
export type ProfileKey = (typeof profileKeys)[number];
export const aspects = ["core", "gift", "shadow", "relate", "work", "inner", "growth"] as const;
export type Aspect = (typeof aspects)[number];

export type Reference = { label: string; url: string };
export type Topic = { id: string; title: string; symbol: string; intro: string; indices: string[]; reflection: string; focus: string[]; sources: string[] };
type CycleReading = { title: string; body: string; prompt: string };
export type NumberContent = { title: string; lifePath: string; expression: string; soulUrge: string; personality: string; balance?: string };

/** Một đoạn tri thức có mã, thẻ tra cứu, nguồn và trạng thái duyệt. */
export type Passage = { id: string; tags: string[]; label: string; text: string; source: string; status: "draft" | "reviewed" };

type KnowledgeFile = { version: number; topicAspects: Record<string, Aspect[]>; passages: Passage[] };

export const positionLabels: Record<ProfileKey, string> = {
  lifePath: "Số chủ đạo", expression: "Sứ mệnh", soulUrge: "Linh hồn", personality: "Nhân cách",
  birthday: "Ngày sinh", attitude: "Thái độ", maturity: "Trưởng thành", balance: "Cân bằng",
};
export const periodLabels: Record<Period, string> = { day: "Ngày cá nhân", month: "Tháng cá nhân", year: "Năm cá nhân" };

export const overviewTopic: Topic = {
  id: "overview",
  title: "Tổng quan bản đồ số",
  symbol: "✦",
  intro: "Bức tranh chung khi đặt các chỉ số cốt lõi cạnh nhau.",
  indices: ["lifePath", "expression", "soulUrge", "personality", "birthday", "maturity"],
  reflection: "Điều gì trong bức tranh này bạn thấy đúng với mình nhất, và điều gì bạn muốn thử nhìn khác đi?",
  focus: [],
  sources: [],
};

async function readContent<T>(filename: string): Promise<T> {
  const url = new URL(`../../shared/content/${filename}`, import.meta.url);
  return JSON.parse(await readFile(url, "utf8")) as T;
}

/**
 * Nạp toàn bộ nội dung dùng chung và chuyển về một dạng duy nhất: đoạn tri thức có thẻ.
 * Tra cứu dùng thẻ (số, vị trí, khía cạnh, kỳ), không dùng vector hay embedding.
 */
export async function loadKnowledge() {
  const [topics, cycles, references, numbers, birthdays, file] = await Promise.all([
    readContent<Topic[]>("topics.json"),
    readContent<Record<Period, CycleReading[]>>("cycles.json"),
    readContent<Record<string, Reference>>("references.json"),
    readContent<Record<string, NumberContent>>("numbers.json"),
    readContent<string[]>("birthdays.json"),
    readContent<KnowledgeFile>("knowledge.json"),
  ]);

  const passages: Passage[] = [...file.passages];
  for (const [value, entry] of Object.entries(numbers)) {
    for (const key of ["lifePath", "expression", "soulUrge", "personality", "balance"] as const) {
      const text = entry[key];
      if (text) passages.push({ id: `${key}-${value}`, tags: [`position:${key}`, `n:${value}`], label: `${positionLabels[key]} ${value} · ${entry.title}`, text, source: key, status: "reviewed" });
    }
  }
  birthdays.forEach((text, index) => passages.push({ id: `birthday-${index + 1}`, tags: ["position:birthday", `day:${index + 1}`], label: `Ngày sinh ${index + 1}`, text, source: "birthday", status: "reviewed" }));
  for (const period of periods) {
    cycles[period].forEach((entry, index) => passages.push({
      id: `${period}-${index + 1}`, tags: [`period:${period}`, `n:${index + 1}`], label: `${periodLabels[period]} ${index + 1} · ${entry.title}`,
      text: `${entry.body} Câu hỏi gợi mở: ${entry.prompt}`, source: period, status: "reviewed",
    }));
  }
  for (const topic of topics) {
    passages.push({ id: `topic-${topic.id}`, tags: [`topic:${topic.id}`], label: `Chủ đề ${topic.title}`, text: `${topic.intro} Gợi ý đã biên soạn: ${topic.focus.join(" ")}`, source: topic.sources[0] ?? "site", status: "reviewed" });
  }

  const byId = new Map(passages.map((passage) => [passage.id, passage]));
  if (byId.size !== passages.length) throw new Error("Kho tri thức có mã đoạn bị trùng.");
  for (const passage of passages) if (!references[passage.source]) throw new Error(`Đoạn ${passage.id} dùng nguồn không tồn tại: ${passage.source}`);

  const byTag = new Map<string, Passage[]>();
  for (const passage of passages) for (const tag of passage.tags) byTag.set(tag, [...(byTag.get(tag) ?? []), passage]);

  /** Tra theo tất cả thẻ đã cho (giao nhau). */
  const find = (...tags: string[]) => (byTag.get(tags[0]) ?? []).filter((passage) => tags.every((tag) => passage.tags.includes(tag)));

  return { topics, references, numbers, cycles, topicAspects: file.topicAspects, passages, byId, find };
}

export type Knowledge = Awaited<ReturnType<typeof loadKnowledge>>;

export function topicById(knowledge: Knowledge, id: string) {
  return id === overviewTopic.id ? overviewTopic : knowledge.topics.find((topic) => topic.id === id);
}
