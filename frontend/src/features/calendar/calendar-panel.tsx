import { numberTitle, periodLabels } from "../../content/readings/content";
import { calculateCalendar, periods, type Period, type ProfileResults } from "../../lib/numerology/calculate";
import { PeriodReading } from "./period-reading";
import { daysInMonth, formatBirthDate, formatISODate, mondayOffset, moveDate, parseISODate, vietnamToday, type CivilDate } from "../../lib/numerology/date";

const weekDays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export function CalendarPanel({ profile, birth, date, period, onDateChange, onPeriodChange }: {
  profile: ProfileResults; birth: CivilDate; date: CivilDate; period: Period; onDateChange: (date: CivilDate) => void; onPeriodChange: (period: Period) => void;
}) {
  const dateLabel = period === "day" ? formatBirthDate(date) : period === "month" ? `Tháng ${date.month} năm ${date.year}` : `Năm ${date.year}`;
  const selectDate = (next: CivilDate, nextPeriod: Period) => { onDateChange(next); onPeriodChange(nextPeriod); };

  return <div className="calendar-layout">
    <section className="panel calendar-main" aria-label="Chọn kỳ tra cứu">
      <div className="segments" role="group" aria-label="Cấp thời gian">
        {periods.map((key) => <button type="button" aria-pressed={key === period} key={key} onClick={() => onPeriodChange(key)}>{periodLabels[key].title}</button>)}
      </div>
      <div className="calendar-controls">
        <button type="button" className="icon-button" aria-label="Kỳ trước" onClick={() => onDateChange(moveDate(date, period, -1))}>Trước</button>
        <h2>{dateLabel}</h2>
        <button type="button" className="icon-button" aria-label="Kỳ sau" onClick={() => onDateChange(moveDate(date, period, 1))}>Sau</button>
      </div>
      <div className="calendar-picker">
        <label className="date-select">Chọn ngày <input type="date" value={formatISODate(date)} onChange={(event) => { const next = parseISODate(event.target.value); if (next) onDateChange(next); }} /></label>
        <button type="button" className="button subtle" onClick={() => onDateChange(vietnamToday())}>Hôm nay</button>
      </div>
      {period === "year" ? <div className="month-grid">
        {Array.from({ length: 12 }, (_, index) => {
          const month = index + 1;
          const entry = calculateCalendar(birth, { ...date, month, day: 1 }).month;
          return <button type="button" key={month} onClick={() => selectDate({ ...date, month, day: 1 }, "month")}>
            <span>Tháng {month}</span><strong>{entry.value}</strong><small>{numberTitle(entry.value)}</small>
          </button>;
        })}
      </div> : <div className="day-grid" aria-label={`Lịch tháng ${date.month}`}>
        {weekDays.map((day) => <div className="weekday" key={day}>{day}</div>)}
        {Array.from({ length: mondayOffset({ ...date, day: 1 }) }, (_, index) => <div key={`empty-${index}`} aria-hidden="true" />)}
        {Array.from({ length: daysInMonth(date.year, date.month) }, (_, index) => {
          const day = index + 1;
          const entry = calculateCalendar(birth, { ...date, day }).day;
          return <button type="button" key={day} aria-label={`Ngày ${day}, chỉ số ${entry.value}`} aria-current={day === date.day ? "date" : undefined} onClick={() => selectDate({ ...date, day }, "day")}>
            <span>{day}</span><strong>{entry.value}</strong>
          </button>;
        })}
      </div>}
    </section>
    <article className="panel calendar-reading">
      <PeriodReading profile={profile} birth={birth} date={date} period={period} />
    </article>
  </div>;
}
