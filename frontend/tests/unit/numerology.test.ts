import { describe, expect, it } from "vitest";
import { cycleReading, profileReading, references, topics } from "../../src/content/readings/content";
import { calculateCalendar, calculateProfile, coreKeys, periods, splitName, validName, validNameParts } from "../../src/lib/numerology/calculate";
import { formatISODate, moveDate, parseBirthDate, vietnamToday } from "../../src/lib/numerology/date";

describe("công thức thần số học", () => {
  const name = splitName("Nguyễn Minh An");

  it("đối chiếu ví dụ Đường đời của Hans Decoz, gồm số bậc thầy ở từng phần", () => {
    expect(calculateProfile(name, { year: 1990, month: 8, day: 12 }).values.lifePath.value).toBe(3);
    const masterDate = calculateProfile(name, { year: 1983, month: 11, day: 22 });
    expect(masterDate.values.lifePath.value).toBe(9);
    expect(masterDate.values.lifePath.steps).toContain("11 + 22 + 3 = 36 → 9.");
    expect(calculateProfile(name, { year: 1998, month: 10, day: 15 }).values.lifePath.steps[1]).toContain("16 → 7");
    expect(calculateProfile(name, { year: 1990, month: 1, day: 1 }).values.lifePath.value).toBe(3);
  });

  it("quy đổi Đ, giữ số bậc thầy trong từng phần tên và cho phép đổi cách phân loại Y", () => {
    const birth = { year: 2000, month: 2, day: 29 };
    const parts = splitName("Đỗ Hồng Yến");
    const result = calculateProfile(parts, birth);
    expect(result.values.birthday.value).toBe(11);
    expect(result.values.expression.value).toBe(8);
    expect(result.values.expression.steps[0]).toContain("D(4) + O(6)");
    expect(calculateProfile(splitName("Huyền A"), birth).values.expression.value).toBe(2);
    expect(result.values.soulUrge.value).not.toBe(calculateProfile(parts, birth, [6]).values.soulUrge.value);
    expect(calculateProfile(splitName("An"), birth).values.soulUrge.value).toBe(1);
    expect(calculateProfile(splitName("Rhys"), birth, [2]).values.soulUrge.value).toBeNull();
    expect(validNameParts("Nguyễn Phúc An", { surname: "Nguyễn Phúc", middle: "", given: "An" })).toBe(true);
    expect(validNameParts("Nguyễn Phúc An", { surname: "Nguyễn", middle: "", given: "Anh" })).toBe(false);
    expect(validName("Đỗ-Hà Yến")).toBe(true);
    expect(validName("Minh123")).toBe(false);
  });

  it("đối chiếu bốn Đỉnh cao và bốn Thử thách", () => {
    const result = calculateProfile(name, { year: 1949, month: 5, day: 15 });
    expect(result.pinnacles.map((entry) => entry.value)).toEqual([11, 11, 22, 1]);
    expect(result.challenges.map((entry) => entry.value)).toEqual([1, 1, 0, 0]);
    expect(result.pinnacles[0].age).toContain(String(36 - 7));
  });

  it("đổi ba cấp thời gian khi qua năm và xác định hôm nay theo giờ Việt Nam", () => {
    const birth = { year: 1999, month: 4, day: 12 };
    const november = calculateCalendar(birth, { year: 2026, month: 11, day: 30 });
    expect([november.year.value, november.month.value, november.day.value]).toEqual([8, 1, 4]);
    const february = calculateCalendar({ year: 1990, month: 5, day: 15 }, { year: 2026, month: 2, day: 3 });
    expect([february.year.value, february.month.value, february.day.value]).toEqual([3, 5, 8]);
    const january = calculateCalendar(birth, moveDate({ year: 2026, month: 12, day: 31 }, "day", 1));
    expect([january.year.value, january.month.value, january.day.value]).toEqual([9, 1, 2]);
    expect(formatISODate(vietnamToday(new Date("2026-12-31T17:05:00Z")))).toBe("2027-01-01");
  });

  it("nhận đúng ngày nhuận, chặn ngày sai và giữ tháng hợp lệ khi điều hướng", () => {
    expect(parseBirthDate("29/02/2000")).toEqual({ year: 2000, month: 2, day: 29 });
    expect(parseBirthDate("29/02/1900")).toBeNull();
    expect(parseBirthDate("31/11/2026")).toBeNull();
    expect(parseBirthDate("01/01/0000")).toBeNull();
    expect(moveDate({ year: 2024, month: 1, day: 31 }, "month", 1)).toEqual({ year: 2024, month: 2, day: 29 });
  });
});

describe("bản địa hóa và nguồn tham chiếu", () => {
  it("có đủ 15 chủ đề, bài nền cho 27 mốc và nội dung theo từng chỉ số", () => {
    expect(new Set(topics.map((topic) => topic.id)).size).toBe(15);
    for (const topic of topics) {
      expect(topic.focus).toHaveLength(3);
      expect(topic.sources.every((id) => Boolean(references[id]))).toBe(true);
    }
    for (const period of periods) {
      for (let value = 1; value <= 9; value++) expect(cycleReading(period, value).body.length).toBeGreaterThan(10);
    }
    for (const key of coreKeys) {
      for (const value of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]) expect(profileReading(key, value, 29)).not.toBe("");
    }
    for (let day = 1; day <= 31; day++) expect(profileReading("birthday", 1, day)).not.toContain("undefined");
  });
});

describe("nhập ngày sinh", () => {
  it("tự chèn dấu / khi chỉ gõ số và giữ nguyên cách gõ có dấu /", async () => {
    const { formatBirthInput } = await import("../../src/features/profile/profile-form");
    expect(formatBirthInput("12041999")).toBe("12/04/1999");
    expect(formatBirthInput("123")).toBe("12/3");
    expect(formatBirthInput("12/341")).toBe("12/34/1");
    expect(formatBirthInput("12/34/")).toBe("12/34");
    expect(formatBirthInput("1/4/1999")).toBe("1/4/1999");
  });
});
