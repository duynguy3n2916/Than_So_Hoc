import { aspects as allAspects, periodLabels, positionLabels, topicById, type Aspect, type Knowledge, type Passage, type Period, type ProfileKey, type Topic } from "./knowledge.js";

/** Chỉ các con số đã tính. Họ tên và ngày sinh đầy đủ không bao giờ được gửi lên máy chủ. */
export type Chart = {
  profile: Record<ProfileKey, number | null>;
  birthDay: number;
  lessons: number[];
  pinnacles: number[];
  challenges: number[];
  /** Giai đoạn Đỉnh cao hiện tại (0–3), trình duyệt tính từ tuổi. */
  stage: number;
};
/** Ngày đang xem (không phải ngày sinh) và Năm cá nhân của ngày đó. */
export type When = { date: { year: number; month: number; day: number }; personalYear: number };
/** Một nhận định do tầng phân tích suy ra, luôn kèm mã các đoạn tri thức làm căn cứ. */
export type Finding = { id: string; text: string; refs: string[] };

const masters = [11, 22, 33];
export const reduce = (value: number): number => value > 9 ? reduce([...String(value)].reduce((sum, digit) => sum + Number(digit), 0)) : value;
const root = (value: number) => reduce(value);
const families = [
  { name: "tư duy và độc lập", members: [1, 5, 7] },
  { name: "thực tế và xây dựng", members: [2, 4, 8] },
  { name: "cảm xúc và sáng tạo", members: [3, 6, 9] },
];
const family = (value: number) => families.find((item) => item.members.includes(root(value)))!;
const weekdays = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

export function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
function addDays(date: When["date"], days: number) {
  const next = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
  return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1, day: next.getUTCDate() };
}
const fmt = (date: When["date"]) => `${date.day}/${date.month}`;

/** Ba lớp chu kỳ của một ngày bất kỳ, suy ra từ Năm cá nhân của ngày đang xem. */
export function cyclesAt(when: When, date = when.date) {
  const year = reduce(when.personalYear + (date.year - when.date.year) + 90);
  const month = reduce(year + date.month);
  return { year, month, day: reduce(month + date.day) };
}

function titleOf(knowledge: Knowledge, value: number) {
  return knowledge.numbers[String(value)]?.title.toLowerCase() ?? `số ${value}`;
}
function cycleTitle(knowledge: Knowledge, period: Period, value: number) {
  return knowledge.byId.get(`${period}-${value}`)?.label.split(" · ")[1]?.toLowerCase() ?? "";
}
const coreKeys: ProfileKey[] = ["lifePath", "expression", "soulUrge", "personality", "birthday"];

/** Phân tích bản đồ: tìm các điểm nổi bật khi đặt các chỉ số cạnh nhau. */
export function analyzeChart(knowledge: Knowledge, chart: Chart): Finding[] {
  const findings: Finding[] = [];
  const value = (key: ProfileKey) => chart.profile[key];

  const positionsOf = new Map<number, ProfileKey[]>();
  for (const key of coreKeys) {
    const number = value(key);
    if (number !== null) positionsOf.set(number, [...(positionsOf.get(number) ?? []), key]);
  }
  for (const [number, keys] of positionsOf) {
    if (keys.length < 2) continue;
    findings.push({
      id: `f-lap-${number}`,
      text: `Số ${number} xuất hiện ở ${keys.map((key) => positionLabels[key]).join(", ")}, nên đặc tính ${titleOf(knowledge, number)} là nét trung tâm của bản đồ: thế mạnh của nó rõ hơn, và điểm cần để ý của nó cũng dễ lộ ra hơn.`,
      refs: ["quy-tac-repeat-core", `so-${number}-core`, `so-${number}-shadow`],
    });
  }
  for (const key of coreKeys) {
    const number = value(key);
    if (number === null || !masters.includes(number)) continue;
    findings.push({
      id: `f-bac-thay-${key}`,
      text: `${positionLabels[key]} là số bậc thầy ${number}: tiềm năng lớn đi kèm áp lực lớn, và khi mệt mỏi bạn có xu hướng sống theo số ${root(number)}.`,
      refs: ["quy-tac-master", `so-${number}-core`, `so-${root(number)}-core`],
    });
  }

  const soul = value("soulUrge"), outer = value("personality");
  if (soul !== null && outer !== null) {
    const same = family(soul) === family(outer);
    findings.push({
      id: "f-trong-ngoai",
      text: same
        ? `Linh hồn ${soul} và Nhân cách ${outer} cùng nhóm ${family(soul).name}, nên điều bạn mong muốn bên trong khá khớp với ấn tượng bạn tạo ra bên ngoài.`
        : `Linh hồn ${soul} thuộc nhóm ${family(soul).name}, còn Nhân cách ${outer} thuộc nhóm ${family(outer).name}: người mới gặp thấy nét ${titleOf(knowledge, outer)}, trong khi điều bạn thật sự cần là ${titleOf(knowledge, soul)}. Người khác dễ chưa thấy hết mong muốn bên trong của bạn.`,
      refs: ["quy-tac-inner-outer", "quy-tac-families", `soulUrge-${soul}`, `personality-${outer}`],
    });
  }

  const path = value("lifePath"), talent = value("expression");
  if (path !== null && talent !== null) {
    const same = family(path) === family(talent);
    findings.push({
      id: "f-duong-cong-cu",
      text: same
        ? `Số chủ đạo ${path} và Sứ mệnh ${talent} cùng nhóm ${family(path).name}: tài năng tự nhiên của bạn đi cùng hướng với con đường chính, nên bạn dễ thấy mình đang làm đúng việc.`
        : `Số chủ đạo ${path} (${titleOf(knowledge, path)}) và Sứ mệnh ${talent} (${titleOf(knowledge, talent)}) thuộc hai nhóm khác nhau: con đường đòi hỏi một kiểu, còn công cụ sẵn có lại thiên về kiểu khác, nên bạn cần học cách dùng tài năng của mình phục vụ con đường đó.`,
      refs: ["quy-tac-path-talent", "quy-tac-families", `lifePath-${path}`, `expression-${talent}`],
    });
  }

  const maturity = value("maturity");
  if (path !== null && maturity !== null) {
    findings.push({
      id: "f-truong-thanh",
      text: root(maturity) === root(path)
        ? `Trưởng thành ${maturity} trùng nhịp với Số chủ đạo, nên càng lớn tuổi bạn càng sống rõ hơn con đường ${titleOf(knowledge, path)} của mình.`
        : `Trưởng thành ${maturity} cho thấy từ tuổi trung niên, mục tiêu của bạn dần chuyển sang hướng ${titleOf(knowledge, maturity)}, bổ sung cho con đường ${titleOf(knowledge, path)}.`,
      refs: ["vi-tri-maturity", `so-${maturity}-core`, `lifePath-${path}`],
    });
  }

  const stage = Math.min(3, Math.max(0, chart.stage));
  const pinnacle = chart.pinnacles[stage];
  if (pinnacle) {
    findings.push({
      id: "f-dinh-cao",
      text: `Bạn đang ở Đỉnh cao thứ ${stage + 1}, mang số ${pinnacle}: bối cảnh giai đoạn này đặt bạn vào những trải nghiệm ${titleOf(knowledge, pinnacle)}${chart.pinnacles[stage + 1] ? `, trước khi chuyển sang Đỉnh cao số ${chart.pinnacles[stage + 1]}` : ""}.`,
      refs: ["vi-tri-pinnacle", `so-${pinnacle}-core`, `so-${pinnacle}-growth`],
    });
  }
  const currentChallenge = chart.challenges[[0, 1, 1, 3][stage]], mainChallenge = chart.challenges[2];
  if (currentChallenge !== undefined && mainChallenge !== undefined) {
    findings.push({
      id: "f-thu-thach",
      text: currentChallenge === mainChallenge
        ? `Thử thách đang nổi bật cũng chính là Thử thách chính suốt đời (số ${mainChallenge}), nên bài học này đang được đặt ra rất rõ.`
        : `Thử thách đang nổi bật là số ${currentChallenge}, bên cạnh Thử thách chính suốt đời là số ${mainChallenge}.`,
      refs: ["vi-tri-challenge", `thu-thach-${currentChallenge}`, `thu-thach-${mainChallenge}`],
    });
  }
  if (chart.lessons.length) {
    findings.push({
      id: "f-bai-hoc",
      text: `Họ tên thiếu ${chart.lessons.map((number) => `số ${number}`).join(", ")}, nên những phẩm chất ${chart.lessons.map((number) => titleOf(knowledge, number)).join(", ")} không tự có sẵn mà cần chủ động rèn.`,
      refs: ["vi-tri-lessons", ...chart.lessons.slice(0, 3).map((number) => `so-${number}-growth`)],
    });
  }
  return findings;
}

/** Phân tích một kỳ (ngày, tháng, năm): đặt số của kỳ vào các lớp và bối cảnh lịch để mỗi ngày được đọc riêng. */
export function analyzePeriod(knowledge: Knowledge, chart: Chart, when: When, period: Period): Finding[] {
  const findings: Finding[] = [];
  const cycles = cyclesAt(when);
  const value = cycles[period];
  const { date } = when;

  if (period === "day") {
    findings.push({
      id: "f-lop-ngay",
      text: `Ngày ${fmt(date)} là Ngày cá nhân ${cycles.day} nằm trong Tháng cá nhân ${cycles.month} và Năm cá nhân ${cycles.year}: năm đặt bối cảnh “${cycleTitle(knowledge, "year", cycles.year)}”, tháng dồn trọng tâm vào “${cycleTitle(knowledge, "month", cycles.month)}”, còn hôm nay là nhịp “${cycleTitle(knowledge, "day", cycles.day)}”.`,
      refs: ["quy-tac-layering", `year-${cycles.year}`, `month-${cycles.month}`, `day-${cycles.day}`],
    });
  } else if (period === "month") {
    findings.push({
      id: "f-lop-thang",
      text: `Tháng ${date.month}/${date.year} là Tháng cá nhân ${cycles.month} trong Năm cá nhân ${cycles.year}: chủ đề năm “${cycleTitle(knowledge, "year", cycles.year)}” được dồn vào trọng tâm “${cycleTitle(knowledge, "month", cycles.month)}” trong tháng này.`,
      refs: ["quy-tac-layering", `year-${cycles.year}`, `month-${cycles.month}`],
    });
  } else {
    findings.push({
      id: "f-lop-nam",
      text: `Năm ${date.year} là Năm cá nhân ${cycles.year}, năm thứ ${cycles.year} trong chu kỳ chín năm của bạn${cycles.year === 9 ? ", năm khép lại chu kỳ trước khi Năm 1 mở ra chu kỳ mới" : cycles.year === 1 ? ", năm mở đầu một chu kỳ mới" : `, còn ${9 - cycles.year} năm nữa mới tới Năm 9 khép lại chu kỳ`}.`,
      refs: ["vi-tri-year", `year-${cycles.year}`],
    });
  }

  const outer = period === "day" ? (["month", "year"] as const) : period === "month" ? (["year"] as const) : [];
  for (const layer of outer) {
    if (cycles[layer] !== value) continue;
    findings.push({
      id: `f-trung-${layer}`,
      text: `${periodLabels[period]} trùng số ${value} với ${periodLabels[layer]}, nên chủ đề “${cycleTitle(knowledge, layer, value)}” được nhấn mạnh gấp đôi trong ${period === "day" ? "hôm nay" : "tháng này"}.`,
      refs: ["quy-tac-resonance", `${layer}-${value}`, `${period}-${value}`],
    });
  }

  for (const key of coreKeys) {
    const number = chart.profile[key];
    if (number === null || root(number) !== value) continue;
    findings.push({
      id: `f-cong-huong-${key}`,
      text: `${periodLabels[period]} ${value} trùng nhịp với ${positionLabels[key]} ${number} của bạn, nên đây là kỳ cộng hưởng: nét ${titleOf(knowledge, number)} được khuếch đại, cả thế mạnh lẫn điểm cần để ý.`,
      refs: ["quy-tac-resonance", `so-${number}-gift`, `so-${number}-shadow`],
    });
  }
  const path = chart.profile.lifePath;
  if (path !== null && root(path) !== value) {
    const same = family(path) === family(value);
    findings.push({
      id: "f-nhip-chu-dao",
      text: same
        ? `Số ${value} cùng nhóm ${family(value).name} với Số chủ đạo ${path}, nên nhịp của kỳ này khá thuận với cách bạn vẫn quen làm.`
        : `Số ${value} thuộc nhóm ${family(value).name}, khác với Số chủ đạo ${path} thuộc nhóm ${family(path).name}: kỳ này mời bạn làm khác thói quen, và có thể thấy hơi lạ nhịp lúc đầu.`,
      refs: ["quy-tac-families", `so-${value}-core`, `lifePath-${path}`],
    });
  }

  if (period === "day") {
    const weekday = new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay();
    const weekPart = weekday === 0 || weekday === 6 ? "weekday-end" : weekday <= 2 ? "weekday-start" : "weekday-mid";
    const monthPart = date.day <= 10 ? "early-month" : date.day <= 20 ? "mid-month" : "late-month";
    const yesterday = cyclesAt(when, addDays(date, -1)).day, tomorrow = cyclesAt(when, addDays(date, 1)).day;
    findings.push({
      id: "f-vi-tri-ngay",
      text: `Hôm nay là ${weekdays[weekday]}, ngày ${date.day} trong số ${daysInMonth(date.year, date.month)} ngày của tháng. Nhịp đi từ ngày ${yesterday} hôm qua sang ngày ${cycles.day} hôm nay, rồi ngày ${tomorrow} ngày mai.`,
      refs: [`lich-${weekPart}`, `lich-${monthPart}`, `day-${yesterday}`, `day-${tomorrow}`],
    });
    if (cycles.day === 1 || cycles.day === 9) {
      findings.push({ id: "f-chu-ky-nho", text: cycles.day === 1 ? "Hôm nay mở đầu một chu kỳ chín ngày nhỏ, nên việc bắt đầu hôm nay có đủ chín nhịp để phát triển." : "Hôm nay khép lại một chu kỳ chín ngày nhỏ, hợp để dọn dẹp trước khi nhịp mới bắt đầu.", refs: [cycles.day === 1 ? "lich-mini-start" : "lich-mini-end"] });
    } else {
      const ahead = Array.from({ length: 12 }, (_, index) => addDays(date, index + 1)).find((next) => cyclesAt(when, next).day === 1);
      if (ahead) findings.push({ id: "f-chu-ky-nho", text: `Ngày mở đầu chu kỳ nhỏ tiếp theo là ${fmt(ahead)}, nên những gì bạn làm hôm nay là chặng ${cycles.day} trên chín chặng của chu kỳ đang chạy.`, refs: ["lich-mini-start", "quy-tac-repeat-day"] });
    }
  }
  const remaining = daysInMonth(date.year, date.month) - date.day;
  if ((period === "day" && remaining < 5) || period === "month") {
    const next = addDays({ ...date, day: daysInMonth(date.year, date.month) }, 1);
    const nextCycles = cyclesAt(when, next);
    findings.push({
      id: "f-chuyen-thang",
      text: `Từ ${fmt(next)}, Tháng cá nhân chuyển sang số ${nextCycles.month} (“${cycleTitle(knowledge, "month", nextCycles.month)}”)${next.month === 1 ? ` và Năm cá nhân sang số ${nextCycles.year}` : ""}${period === "day" ? `, chỉ còn ${remaining} ngày nữa` : ""}.`,
      refs: ["quy-tac-next-cycle", `month-${nextCycles.month}`],
    });
  }
  if (period === "month") {
    const starts = Array.from({ length: daysInMonth(date.year, date.month) }, (_, index) => index + 1).filter((day) => cyclesAt(when, { ...date, day }).day === 1);
    findings.push({ id: "f-ngay-mo-dau", text: `Trong tháng này, các ngày mở đầu chu kỳ chín ngày nhỏ là ${starts.map((day) => `${day}/${date.month}`).join(", ")}, hợp để khởi động từng phần việc của tháng.`, refs: ["lich-mini-start"] });
  }
  if (period === "year") {
    const resonant = Array.from({ length: 12 }, (_, index) => index + 1).filter((month) => path !== null && cyclesAt(when, { ...date, month, day: 1 }).month === root(path));
    if (resonant.length) findings.push({ id: "f-thang-cong-huong", text: `Trong năm, các tháng ${resonant.join(", ")} có Tháng cá nhân trùng nhịp với Số chủ đạo, là những lúc bạn dễ thấy mình đúng với con đường nhất.`, refs: ["quy-tac-resonance", `lifePath-${path}`] });
  }
  return findings;
}

const topicFindings: Record<string, string[]> = {
  relate: ["f-trong-ngoai"], work: ["f-duong-cong-cu", "f-dinh-cao"], growth: ["f-bai-hoc", "f-thu-thach", "f-dinh-cao", "f-truong-thanh"],
  core: ["f-trong-ngoai", "f-duong-cong-cu", "f-truong-thanh"], inner: ["f-trong-ngoai", "f-thu-thach"], gift: ["f-duong-cong-cu"], shadow: ["f-thu-thach"],
};

export type ReadingRequest =
  | { kind: "topic"; topicId: string; chart: Chart; when: When }
  | { kind: "period"; period: Period; chart: Chart; when: When };

export type Grounding = { title: string; topic: Topic | null; period: Period | null; passages: Passage[]; findings: Finding[] };

/** Chọn tài liệu bằng thẻ: chỉ số của chủ đề × khía cạnh của chủ đề × chu kỳ hiện tại, cộng các đoạn mà nhận định trích tới. */
export function ground(knowledge: Knowledge, request: ReadingRequest): Grounding | null {
  const ids = new Set<string>();
  const add = (id: string) => { if (knowledge.byId.has(id)) ids.add(id); };
  const { chart, when } = request;
  const cycles = cyclesAt(when);
  const chartFindings = analyzeChart(knowledge, chart);
  let findings: Finding[];
  let topic: Topic | null = null;
  let title: string;

  if (request.kind === "topic") {
    topic = topicById(knowledge, request.topicId) ?? null;
    if (!topic) return null;
    title = topic.title;
    const aspects: Aspect[] = knowledge.topicAspects[topic.id] ?? ["core"];
    const keys = [...new Set([...(topic.indices as ProfileKey[]), "lifePath" as ProfileKey])];
    for (const key of keys) {
      const number = chart.profile[key];
      if (number === null) continue;
      add(`vi-tri-${key}`);
      add(key === "birthday" ? `birthday-${chart.birthDay}` : `${key}-${number}`);
      for (const aspect of key === "lifePath" || topic.id === "overview" ? [...new Set<Aspect>(["core", ...aspects])] : aspects) add(`so-${number}-${aspect}`);
    }
    add(`topic-${topic.id}`);
    for (const period of ["year", "month", "day"] as const) add(`${period}-${cycles[period]}`);
    const wanted = new Set([...aspects.flatMap((aspect) => topicFindings[aspect] ?? []), "f-dinh-cao"]);
    findings = [
      ...chartFindings.filter((finding) => topic!.id === "overview" || wanted.has(finding.id) || finding.id.startsWith("f-lap-") || finding.id.startsWith("f-bac-thay-")),
      ...analyzePeriod(knowledge, chart, when, "year").filter((finding) => finding.id === "f-lop-nam" || finding.id.startsWith("f-cong-huong")),
      ...analyzePeriod(knowledge, chart, when, "day").filter((finding) => finding.id === "f-lop-ngay"),
    ];
  } else {
    title = request.period === "day" ? `Ngày ${when.date.day}/${when.date.month}/${when.date.year}` : request.period === "month" ? `Tháng ${when.date.month}/${when.date.year}` : `Năm ${when.date.year}`;
    add(`vi-tri-${request.period}`);
    const value = cycles[request.period];
    for (const aspect of allAspects.filter((aspect) => aspect !== "growth")) add(`so-${value}-${aspect}`);
    const path = chart.profile.lifePath;
    if (path !== null) add(`lifePath-${path}`);
    findings = [...analyzePeriod(knowledge, chart, when, request.period), ...chartFindings.filter((finding) => ["f-dinh-cao", "f-thu-thach"].includes(finding.id))];
  }

  for (const finding of findings) {
    finding.refs = finding.refs.filter((id) => knowledge.byId.has(id));
    finding.refs.forEach(add);
  }
  return { title, topic, period: request.kind === "period" ? request.period : null, passages: [...ids].map((id) => knowledge.byId.get(id)!), findings };
}
