import { useEffect } from "react";
import { periodLabels } from "../../content/readings/content";
import { Calculation } from "../../components/ui/source-links";
import { calculateCalendar, type Period, type ProfileResults } from "../../lib/numerology/calculate";
import type { CivilDate } from "../../lib/numerology/date";
import { offlinePeriodReading } from "../reader/static-reading";
import { loadReading, readingBody, readingKey, useReadingEntry } from "../readings/reading-api";
import { originBadge, ReadingEntryView } from "../readings/reading-view";

export function periodTitle(period: Period, date: CivilDate) {
  return period === "day" ? `Ngày ${date.day}/${date.month}/${date.year}` : period === "month" ? `Tháng ${date.month}/${date.year}` : `Năm ${date.year}`;
}

/** Bài đọc riêng cho một ngày, tháng hoặc năm cụ thể: lấy từ máy chủ (AI hoặc bản biên soạn), có nguồn từng câu. */
export function PeriodReading({ profile, birth, date, period, compact = false }: { profile: ProfileResults; birth: CivilDate; date: CivilDate; period: Period; compact?: boolean }) {
  const result = calculateCalendar(birth, date)[period];
  const body = readingBody(profile, birth, date, { period });
  const key = readingKey(body);
  const entry = useReadingEntry(key);
  const offline = () => offlinePeriodReading(period, result.value, periodTitle(period, date));

  useEffect(() => { void loadReading(body, offline); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const reading = entry?.status === "done" ? entry.reading : entry?.status === "error" ? entry.fallback : null;
  const badge = entry?.status === "streaming" ? "✦ AI" : originBadge(reading);
  return <div className={compact ? "period-reading compact" : "period-reading"} aria-busy={entry?.status === "streaming"}>
    <div className="period-head">
      {!compact && <div className="calendar-orb" aria-hidden="true"><span>{result.value}</span></div>}
      <div>
        <p className="kicker">{periodLabels[period].title} cá nhân {result.value}</p>
        <h2>{periodTitle(period, date)}</h2>
      </div>
      {badge && <span className={badge === "✦ AI" ? "insight-badge ai" : "insight-badge"}>{badge}</span>}
    </div>
    <ReadingEntryView entry={entry} loadingLabel={`Đang đọc riêng cho ${periodTitle(period, date).toLowerCase()}…`} onRetry={() => void loadReading(body, offline)} />
    <Calculation result={result} sources={["calculation", period]} />
  </div>;
}
