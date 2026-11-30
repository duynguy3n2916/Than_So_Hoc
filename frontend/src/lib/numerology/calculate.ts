import type { CivilDate } from "./date";

export const rulesVersion = "1.0";
export const coreKeys = ["lifePath", "expression", "soulUrge", "personality", "birthday"] as const;
export const extendedKeys = ["attitude", "maturity", "balance"] as const;
export const periods = ["day", "month", "year"] as const;
export type ProfileKey = (typeof coreKeys)[number] | (typeof extendedKeys)[number];
export type Period = (typeof periods)[number];
export type NameParts = { surname: string; middle: string; given: string };
export type Result = { value: number | null; steps: string[] };

const masterNumbers = [11, 22, 33];

function reductionChain(value: number, keepMasters: boolean) {
  const chain = [value];
  let current = value;
  while (current > 9 && !(keepMasters && masterNumbers.includes(current))) {
    current = [...String(current)].reduce((total, digit) => total + Number(digit), 0);
    chain.push(current);
  }
  return chain;
}

export function reduceNumber(value: number, keepMasters = false) {
  const chain = reductionChain(value, keepMasters);
  return chain[chain.length - 1];
}

function reduced(value: number, keepMasters = false) {
  return reductionChain(value, keepMasters).join(" → ");
}

export function canonicalName(name: string) {
  return name.normalize("NFD").replace(/\p{M}/gu, "").replace(/[Đđ]/g, "D").toUpperCase();
}

export function validName(name: string) {
  const normalized = canonicalName(name.trim());
  return name.length <= 120 && /^[A-Z]+(?:[\s’'\-]+[A-Z]+)*$/.test(normalized);
}

export function splitName(name: string): NameParts {
  const words = name.trim().split(/\s+/);
  return {
    surname: words.length > 1 ? words[0] : "",
    middle: words.slice(1, -1).join(" "),
    given: words.at(-1) ?? "",
  };
}

export function normalizedLetters(name: string) {
  return canonicalName(name).replace(/[^A-Z]/g, "");
}

export function namePartLabels(parts: NameParts) {
  return [
    { label: "Họ", text: parts.surname },
    { label: "Tên đệm", text: parts.middle },
    { label: "Tên", text: parts.given },
  ];
}

export function validNameParts(name: string, parts: NameParts) {
  const values = namePartLabels(parts).map((part) => part.text.trim());
  return Boolean(parts.given.trim()) && values.every((value) => !value || validName(value))
    && values.join(" ").replace(/\s+/g, " ").trim() === name.replace(/\s+/g, " ").trim();
}

function letterValue(letter: string) {
  return (letter.charCodeAt(0) - 65) % 9 + 1;
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function nameNumber(parts: NameParts, selected: (letter: string, index: number) => boolean): Result {
  const subtotals: number[] = [];
  const steps: string[] = [];
  let offset = 0;

  for (const { label, text } of namePartLabels(parts)) {
    const letters = [...normalizedLetters(text)];
    const selectedLetters = letters.filter((letter, index) => selected(letter, offset + index));
    offset += letters.length;
    if (selectedLetters.length === 0) continue;

    const values = selectedLetters.map(letterValue);
    const subtotal = sum(values);
    subtotals.push(reduceNumber(subtotal, true));
    steps.push(`${label} ${text}. ${selectedLetters.map((letter, index) => `${letter}(${values[index]})`).join(" + ")} = ${reduced(subtotal, true)}.`);
  }

  if (subtotals.length === 0) return { value: null, steps: ["Tên đã nhập không có chữ cái thuộc nhóm được dùng để tính chỉ số này."] };

  const total = sum(subtotals);
  return { value: reduceNumber(total, true), steps: [...steps, `Cộng các phần đã rút gọn. ${subtotals.join(" + ")} = ${reduced(total, true)}.`] };
}

export function calculateProfile(parts: NameParts, birthDate: CivilDate, consonantY: number[] = []) {
  const { day, month, year } = birthDate;
  const name = namePartLabels(parts).map((part) => part.text).join(" ");
  const initials = namePartLabels(parts).map((part) => normalizedLetters(part.text)[0]).filter(Boolean);
  const initialTotal = sum(initials.map(letterValue));
  const isVowel = (letter: string, index: number) => "AEIOU".includes(letter) || (letter === "Y" && !consonantY.includes(index));
  const expression = nameNumber(parts, () => true);
  const birthdayValue = reduceNumber(day, true);
  const [reducedMonth, reducedDay, reducedYear] = [month, day, year].map((value) => reduceNumber(value, true));
  const lifeTotal = reducedMonth + reducedDay + reducedYear;
  const lifePath = reduceNumber(lifeTotal, true);
  const maturityTotal = lifePath + (expression.value ?? 0);
  const values: Record<ProfileKey, Result> = {
    lifePath: { value: lifePath, steps: [
      `Rút gọn từng phần. Tháng ${reduced(month, true)}, ngày ${reduced(day, true)}, năm ${reduced(year, true)}.`,
      `${reducedMonth} + ${reducedDay} + ${reducedYear} = ${reduced(lifeTotal, true)}.`,
    ] },
    expression,
    soulUrge: nameNumber(parts, isVowel),
    personality: nameNumber(parts, (letter, index) => !isVowel(letter, index)),
    birthday: { value: birthdayValue, steps: [`Ngày sinh ${day}. Rút gọn ${reduced(day, true)}.`] },
    attitude: { value: reduceNumber(month + day), steps: [`${month} + ${day} = ${reduced(month + day)}.`] },
    maturity: { value: expression.value === null ? null : reduceNumber(maturityTotal, true), steps: expression.value === null ? [] : [
      `Đường đời ${lifePath} + Sứ mệnh ${expression.value} = ${reduced(maturityTotal, true)}.`,
    ] },
    balance: { value: initials.length ? reduceNumber(initialTotal) : null, steps: [
      `Chữ cái đầu của mỗi phần tên. ${initials.map((letter) => `${letter}(${letterValue(letter)})`).join(" + ")} = ${reduced(initialTotal)}.`,
    ] },
  };

  const present = new Set([...normalizedLetters(name)].map(letterValue));
  const lessons = Array.from({ length: 9 }, (_, index) => index + 1).filter((value) => !present.has(value));
  const firstPinnacle = reduceNumber(reducedMonth + reducedDay, true);
  const secondPinnacle = reduceNumber(reducedDay + reducedYear, true);
  const boundary = 36 - reduceNumber(lifePath);
  const pinnacles = [
    { value: firstPinnacle, age: `Từ lúc sinh đến mốc ${boundary} tuổi`, step: `${reducedMonth} + ${reducedDay} = ${reduced(reducedMonth + reducedDay, true)}` },
    { value: secondPinnacle, age: `Từ mốc ${boundary} đến ${boundary + 9} tuổi`, step: `${reducedDay} + ${reducedYear} = ${reduced(reducedDay + reducedYear, true)}` },
    { value: reduceNumber(firstPinnacle + secondPinnacle, true), age: `Từ mốc ${boundary + 9} đến ${boundary + 18} tuổi`, step: `${firstPinnacle} + ${secondPinnacle} = ${reduced(firstPinnacle + secondPinnacle, true)}` },
    { value: reduceNumber(reducedMonth + reducedYear, true), age: `Từ mốc ${boundary + 18} tuổi`, step: `${reducedMonth} + ${reducedYear} = ${reduced(reducedMonth + reducedYear, true)}` },
  ];

  const [m, d, y] = [month, day, year].map((value) => reduceNumber(value));
  const difference = (a: number, b: number, age: string) => ({ value: Math.abs(a - b), age, step: `|${a} − ${b}| = ${Math.abs(a - b)}` });
  const firstChallenge = difference(m, d, "Từ lúc sinh đến khoảng 30–35 tuổi");
  const secondChallenge = difference(d, y, "Nổi bật ở giai đoạn giữa, đến khoảng 55–60 tuổi");
  const challenges = [
    firstChallenge, secondChallenge,
    difference(firstChallenge.value, secondChallenge.value, "Thử thách chính trong suốt cuộc đời"),
    difference(m, y, "Nổi bật từ khoảng 55–60 tuổi"),
  ];

  return { values, lessons, usedValues: [...present].sort((a, b) => a - b), pinnacles, challenges };
}

export type ProfileResults = ReturnType<typeof calculateProfile>;

export function calculateCalendar(birth: CivilDate, selected: CivilDate) {
  const yearTotal = birth.day + birth.month + selected.year;
  const year = reduceNumber(yearTotal);
  const monthTotal = year + selected.month;
  const month = reduceNumber(monthTotal);
  const dayTotal = month + selected.day;
  return {
    day: { value: reduceNumber(dayTotal), steps: [`Tháng cá nhân ${month} + ngày ${selected.day} = ${reduced(dayTotal)}.`] },
    month: { value: month, steps: [`Năm cá nhân ${year} + tháng ${selected.month} = ${reduced(monthTotal)}.`] },
    year: { value: year, steps: [`Ngày sinh ${birth.day} + tháng sinh ${birth.month} + năm ${selected.year} = ${reduced(yearTotal)}.`] },
  };
}
