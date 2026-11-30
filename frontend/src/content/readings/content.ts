import type { ProfileKey } from "../../lib/numerology/calculate";
import type { Period } from "../../lib/numerology/calculate";
import sourceData from "../../../../shared/content/references.json";
import birthdays from "../../../../shared/content/birthdays.json";
import cycles from "../../../../shared/content/cycles.json";
import numbers from "../../../../shared/content/numbers.json";
import topicData from "../../../../shared/content/topics.json";

export const references = sourceData;
export type SourceId = keyof typeof references;

export const profileLabels: Record<ProfileKey, { title: string; basis: string }> = {
  lifePath: { title: "Số chủ đạo", basis: "Ngày sinh đầy đủ" },
  expression: { title: "Sứ mệnh", basis: "Toàn bộ họ tên khai sinh" },
  soulUrge: { title: "Linh hồn", basis: "Nguyên âm trong họ tên" },
  personality: { title: "Nhân cách", basis: "Phụ âm trong họ tên" },
  birthday: { title: "Ngày sinh", basis: "Ngày trong tháng" },
  attitude: { title: "Thái độ", basis: "Ngày và tháng sinh" },
  maturity: { title: "Trưởng thành", basis: "Số chủ đạo và Sứ mệnh" },
  balance: { title: "Cân bằng", basis: "Chữ cái đầu của từng phần tên" },
};

export const periodLabels: Record<Period, { title: string; current: string; index: number }> = {
  day: { title: "Ngày", current: "Hôm nay", index: 0 },
  month: { title: "Tháng", current: "Tháng này", index: 1 },
  year: { title: "Năm", current: "Năm nay", index: 2 },
};

export type Topic = {
  id: string;
  title: string;
  symbol: string;
  intro: string;
  indices: ProfileKey[];
  reflection: string;
  focus: string[];
  sources: SourceId[];
};

export const topics = topicData as Topic[];

type NumberContent = {
  title: string;
  lifePath: string;
  expression: string;
  soulUrge: string;
  personality: string;
  balance?: string;
};

const numberContent: Partial<Record<number, NumberContent>> = numbers;

export function numberTitle(value: number | null) {
  return value === null ? "Chưa xác định" : (numberContent[value]?.title ?? "Tự quan sát");
}

export function profileReading(key: ProfileKey, value: number | null, birthDay: number) {
  if (value === null) return "Chỉ số này cần ít nhất một chữ cái thuộc nhóm được dùng trong phép tính.";
  const entry = numberContent[value];
  if (!entry) return "";

  switch (key) {
    case "birthday": return `Ngày ${birthDay} gợi chủ đề về ${birthdays[birthDay - 1].charAt(0).toLowerCase()}${birthdays[birthDay - 1].slice(1)}`;
    case "attitude": return `Thái độ ${value} gợi cách tiếp cận thay đổi qua chủ đề ${entry.title.toLowerCase()}. Khi tình huống mới xuất hiện, bạn có thể thử quan sát xem mình phản ứng ra sao trước khi chọn bước tiếp theo.`;
    case "maturity": return `Trưởng thành ${value} kết hợp Đường đời và Sứ mệnh. Dùng chủ đề ${entry.title.toLowerCase()} để nhìn lại những ưu tiên đã thay đổi và điều bạn muốn phát triển lâu dài.`;
    case "balance": return entry.balance ?? "";
    default: return entry[key];
  }
}

export function cycleReading(period: Period, value: number) {
  return cycles[period][value - 1];
}

export const healthReflections = [
  "Bạn muốn bắt đầu quan sát thói quen sinh hoạt nào?",
  "Ai có thể hỗ trợ bạn dành thời gian nghỉ ngơi?",
  "Bạn có thể nói rõ khi cần nghỉ bằng cách nào?",
  "Phần nào trong lịch sinh hoạt có thể sắp xếp đều đặn hơn?",
  "Điều chỉnh nhỏ nào sẽ giúp lịch sinh hoạt phù hợp hơn?",
  "Bạn đang dành bao nhiêu thời gian cho mình khi chăm sóc người khác?",
  "Bạn nhận ra điều gì khi nhìn lại lịch sinh hoạt gần đây?",
  "Thời gian và không gian nào bạn muốn dành cho việc hồi phục?",
  "Thói quen nào bạn muốn giữ lại sau khi nhìn lại kỳ này?",
];

export const challengePrompts = [
  "Quan sát tình huống nào đang cần bạn chủ động chọn một bài học để tập trung.",
  "Thử nói rõ ý kiến của mình trong một việc thường để người khác quyết định.",
  "Tập nói nhu cầu của mình cùng lúc với việc lắng nghe phía bên kia.",
  "Dành chỗ để thể hiện một ý tưởng và dành thời gian hoàn thiện nó.",
  "Chia một cam kết lớn thành công việc nhỏ có thể duy trì đều đặn.",
  "Chọn một thử nghiệm có giới hạn rõ ràng trước khi thay đổi cách làm.",
  "Phân biệt phần trách nhiệm bạn có thể nhận và phần nên chia sẻ.",
  "Tạo khoảng riêng để suy nghĩ và chọn điều một người khác có thể giúp bạn kiểm tra.",
  "Làm rõ cách bạn đo kết quả và dùng quyền quyết định của mình.",
];

/** Đoạn mô tả chung của một con số, ghép từ các vị trí đã biên soạn. */
export function numberEssence(value: number | null, exclude?: ProfileKey) {
  const entry = value === null ? undefined : numberContent[value];
  if (!entry) return "";
  const parts = (["expression", "soulUrge", "personality"] as const).filter((key) => key !== exclude).map((key) => entry[key]);
  return `Ở mọi vị trí, số ${value} mang chủ đề ${entry.title.toLowerCase()}. ${parts.join(" ")}`;
}
