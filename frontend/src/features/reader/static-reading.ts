import { challengePrompts, cycleReading, numberEssence, numberTitle, profileLabels, profileReading, topics } from "../../content/readings/content";
import type { ProfileKey, ProfileResults } from "../../lib/numerology/calculate";
import type { CivilDate } from "../../lib/numerology/date";
import type { Period } from "../../lib/numerology/calculate";
import type { Block, Reading } from "../readings/reading-api";

export const overviewTopic = { id: "overview", title: "Tổng quan bản đồ số", symbol: "✦", intro: "Bức tranh chung khi đặt các chỉ số cốt lõi cạnh nhau." };
const overviewKeys: ProfileKey[] = ["lifePath", "expression", "soulUrge", "personality", "birthday", "maturity"];

export function topicKeys(topicId: string): ProfileKey[] {
  if (topicId === overviewTopic.id) return overviewKeys;
  const topic = topics.find((entry) => entry.id === topicId);
  return topic?.indices.length ? topic.indices : ["lifePath"];
}

type Legacy = { title: string; headline: string; sections: { heading: string; text: string }[]; cautions: string[]; timing: Record<Period, string>; actions: string[]; reflection: string };

/** Bài ghép từ kho nội dung trong trình duyệt, chỉ dùng khi không kết nối được máy chủ. */
function legacyReading(topicId: string, profile: ProfileResults, birth: CivilDate, date: CivilDate, cycles: Record<Period, number>): Legacy {
  const topic = topics.find((entry) => entry.id === topicId);
  const lifePath = profile.values.lifePath.value;
  const sections = topicKeys(topicId).map((key) => {
    const value = profile.values[key].value;
    const essence = key === "birthday" || key === "lifePath" ? "" : numberEssence(value, key);
    return {
      heading: `${profileLabels[key].title} ${value ?? "—"}${value !== null ? ` · ${numberTitle(value)}` : ""}`,
      text: [profileReading(key, value, birth.day), essence].filter(Boolean).join("\n\n"),
    };
  });

  if (topicId === overviewTopic.id || topicId === "growth") {
    const age = date.year - birth.year;
    sections.push({
      heading: "Các giai đoạn cuộc đời",
      text: [
        `Bốn Đỉnh cao của bạn lần lượt là ${profile.pinnacles.map((item) => `${item.value} (${numberTitle(item.value)}, ${item.age.toLowerCase()})`).join("; ")}. Năm nay bạn khoảng ${age} tuổi, hãy đối chiếu giai đoạn hiện tại với khoảng tuổi tương ứng.`,
        `Thử thách chính suốt đời là số ${profile.challenges[2].value}. ${challengePrompts[profile.challenges[2].value]}`,
        profile.lessons.length ? `Họ tên chưa có các giá trị ${profile.lessons.map((value) => `${value} (${numberTitle(value)})`).join(", ")}. Đây là những phẩm chất bạn có thể chủ động rèn luyện.` : "Họ tên đã có đủ chín giá trị từ 1 đến 9.",
      ].join("\n\n"),
    });
  }

  const [year, month, day] = (["year", "month", "day"] as const).map((period) => cycleReading(period, cycles[period]));
  return {
    title: topic?.title ?? overviewTopic.title,
    headline: topic?.intro ?? `Số chủ đạo ${lifePath} · ${numberTitle(lifePath)}`,
    sections,
    cautions: [challengePrompts[profile.challenges[2].value]],
    timing: {
      year: `Năm cá nhân ${cycles.year} · ${year.title}. ${year.body} ${year.prompt}`,
      month: `Tháng cá nhân ${cycles.month} · ${month.title}. ${month.body} ${month.prompt}`,
      day: `Ngày cá nhân ${cycles.day} · ${day.title}. ${day.body} ${day.prompt}`,
    },
    actions: topic?.focus ?? [],
    reflection: topic?.reflection ?? "Điều gì trong bức tranh này bạn thấy đúng với mình nhất, và điều gì bạn muốn thử nhìn khác đi?",
  };
}

const open = (text: string) => ({ kind: "open" as const, text, refs: [] });
const paragraphs = (text: string): Block[] => text.split(/\n\s*\n/).filter((part) => part.trim()).map((part) => ({ type: "paragraph", sentences: [open(part.trim())] }));
const shell = (kind: Reading["kind"], id: string, title: string, headline: string, blocks: Block[]): Reading => ({ kind, id, title, headline, blocks, origin: "offline", model: null, sources: {}, findings: {} });

export function offlineTopicReading(topicId: string, profile: ProfileResults, birth: CivilDate, date: CivilDate, cycles: Record<Period, number>): Reading {
  const legacy = legacyReading(topicId, profile, birth, date, cycles);
  const blocks: Block[] = legacy.sections.flatMap((section) => [{ type: "heading" as const, text: section.heading }, ...paragraphs(section.text)]);
  blocks.push({ type: "heading", text: "Thời điểm hiện tại" }, ...(["year", "month", "day"] as const).flatMap((period) => paragraphs(legacy.timing[period])));
  if (legacy.actions.length) blocks.push({ type: "heading", text: "Việc nên làm" }, { type: "actions", items: legacy.actions.map(open) });
  blocks.push({ type: "heading", text: "Câu hỏi tự suy ngẫm" }, ...paragraphs(legacy.reflection));
  return shell("topic", topicId, legacy.title, legacy.headline, blocks);
}

export function offlinePeriodReading(period: Period, value: number, title: string): Reading {
  const reading = cycleReading(period, value);
  return shell("period", period, title, reading.title, [...paragraphs(reading.body), { type: "heading", text: "Câu hỏi tự suy ngẫm" }, ...paragraphs(reading.prompt)]);
}
