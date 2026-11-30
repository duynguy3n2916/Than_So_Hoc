export type CivilDate = { year: number; month: number; day: number };

export function daysInMonth(year: number, month: number) {
  if (month === 2) {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function validDate(year: number, month: number, day: number): CivilDate | null {
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return null;
  }
  return { year, month, day };
}

export function parseBirthDate(value: string): CivilDate | null {
  const parts = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  return parts ? validDate(+parts[3], +parts[2], +parts[1]) : null;
}

export function parseISODate(value: string): CivilDate | null {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return parts ? validDate(+parts[1], +parts[2], +parts[3]) : null;
}

export function formatISODate({ year, month, day }: CivilDate) {
  return [String(year).padStart(4, "0"), String(month).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
}

export function formatBirthDate(date: CivilDate) {
  return formatISODate(date).split("-").reverse().join("/");
}

export function vietnamToday(now = new Date()): CivilDate {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(now);
  return {
    year: Number(parts.find((part) => part.type === "year")?.value),
    month: Number(parts.find((part) => part.type === "month")?.value),
    day: Number(parts.find((part) => part.type === "day")?.value),
  };
}

function utcDate(date: CivilDate) {
  const utc = new Date(0);
  utc.setUTCFullYear(date.year, date.month - 1, date.day);
  return utc;
}

export function mondayOffset(date: CivilDate) {
  return (utcDate(date).getUTCDay() + 6) % 7;
}

export function moveDate(date: CivilDate, period: "day" | "month" | "year", amount: number): CivilDate {
  if (period === "day") {
    const next = utcDate(date);
    next.setUTCDate(next.getUTCDate() + amount);
    return validDate(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate()) ?? date;
  }

  const monthIndex = date.year * 12 + date.month - 1 + (period === "year" ? amount * 12 : amount);
  const year = Math.floor(monthIndex / 12);
  if (year < 1 || year > 9999) return date;
  const month = monthIndex % 12 + 1;
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}
