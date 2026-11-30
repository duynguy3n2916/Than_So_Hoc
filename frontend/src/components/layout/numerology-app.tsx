"use client";

import { useRef, useState } from "react";
import { numberTitle } from "../../content/readings/content";
import { calculateCalendar, calculateProfile, rulesVersion, type Period } from "../../lib/numerology/calculate";
import { formatBirthDate, vietnamToday, type CivilDate } from "../../lib/numerology/date";
import { CalendarPanel } from "../../features/calendar/calendar-panel";
import { Constellation } from "../../features/cosmos/constellation";
import { cosmosTheme, paletteStyle } from "../../features/cosmos/themes";
import { ProfileForm, type ProfileInput } from "../../features/profile/profile-form";
import { ProfileResultsPanel } from "../../features/profile/profile-results";
import { ReaderPanel, readerTopics, TopicState } from "../../features/reader/reader-panel";
import { overviewTopic } from "../../features/reader/static-reading";
import { CosmicBackdrop } from "../ui/cosmic-backdrop";
import { SourceLinks } from "../ui/source-links";

const tools = [
  { id: "profile", title: "Chỉ số chi tiết", symbol: "◎" },
  { id: "calendar", title: "Lịch cá nhân", symbol: "◷" },
] as const;

const numberLabel = (index: number) => String(index + 1).padStart(2, "0");

export function NumerologyApp() {
  const [input, setInput] = useState<ProfileInput>();
  const [today, setToday] = useState<CivilDate>();
  const [calendarDate, setCalendarDate] = useState<CivilDate>();
  const [calendarPeriod, setCalendarPeriod] = useState<Period>("day");
  const [view, setView] = useState<"lookup" | "results">("lookup");
  const [active, setActive] = useState(overviewTopic.id);
  const [lastTopic, setLastTopic] = useState(overviewTopic.id);
  const [submission, setSubmission] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);

  const profile = input ? calculateProfile(input.parts, input.birth, input.consonantY) : null;
  const cycles = input && today ? calculateCalendar(input.birth, today) : null;
  const showResults = Boolean(view === "results" && profile && input && today && calendarDate && cycles);
  const themeId = showResults ? active : "hero";
  const theme = cosmosTheme(themeId);
  const topicIndex = readerTopics.findIndex((topic) => topic.id === active);
  const tool = tools.find((item) => item.id === active);
  const symbol = tool?.symbol ?? (active === overviewTopic.id ? String(profile?.values.lifePath.value ?? "✦") : readerTopics[topicIndex]?.symbol);

  function submit(next: ProfileInput) {
    const now = vietnamToday();
    setInput(next);
    setToday(now);
    setCalendarDate(now);
    setCalendarPeriod("day");
    setActive(overviewTopic.id);
    setLastTopic(overviewTopic.id);
    setSubmission((count) => count + 1);
    setView("results");
    window.scrollTo(0, 0);
  }

  function open(id: string) {
    setActive(id);
    if (!tools.some((item) => item.id === id)) setLastTopic(id);
    requestAnimationFrame(() => {
      const top = contentRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) contentRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }

  function restart() {
    setView("lookup");
    window.scrollTo(0, 0);
  }

  const lifePath = profile?.values.lifePath.value ?? null;

  return <div className="cosmos" style={paletteStyle(theme.palette)}>
    <CosmicBackdrop />
    <a href="#noi-dung" className="skip-link">Đến nội dung chính</a>
    <header className="site-header page-width">
      <button type="button" className="brand" onClick={restart}>Bản Đồ Số <span className="prism" aria-hidden="true">✦</span></button>
      {showResults ? <button type="button" className="link-button mono" onClick={restart}>Tra cứu người khác</button>
        : <span className="mono">Thần số học Pitago</span>}
    </header>

    <main id="noi-dung" tabIndex={-1}>
      {showResults && profile && input && today && calendarDate && cycles ? <div className="page-width">
        <section className="identity" aria-labelledby="identity-name">
          <div className="identity-number prism" aria-hidden="true">{lifePath}</div>
          <div className="identity-text">
            <p className="mono">Số chủ đạo {lifePath} · {numberTitle(lifePath)}</p>
            <h1 id="identity-name">{input.name}</h1>
            <p className="mono muted">{formatBirthDate(input.birth)} · Năm cá nhân {cycles.year.value}</p>
          </div>
          <dl className="core-numbers">
            {([["Sứ mệnh", profile.values.expression.value], ["Linh hồn", profile.values.soulUrge.value], ["Nhân cách", profile.values.personality.value], ["Ngày sinh", profile.values.birthday.value]] as const).map(([label, value], index) => <div key={label} className={`tone-${index % 3}`}>
              <dt className="mono">{label}</dt><dd>{value ?? "—"}</dd>
            </div>)}
          </dl>
        </section>

        <div className="results-grid">
          <div className="sidebar">
          <nav className="topic-nav" aria-label="Chủ đề luận giải">
            <p className="mono nav-label">Chủ đề</p>
            {readerTopics.map((topic, index) => <button key={topic.id} type="button" className="topic-link" aria-pressed={active === topic.id} onClick={() => open(topic.id)}>
              <span className="mono">{numberLabel(index)}</span><span className="topic-title">{topic.id === overviewTopic.id ? "Tổng quan" : topic.title}</span>
              <TopicState profile={profile} birth={input.birth} date={today} id={topic.id} />
            </button>)}
          </nav>
          <nav className="topic-nav tool-nav" aria-label="Công cụ">
            <p className="mono nav-label">Công cụ</p>
            {tools.map((item) => <button key={item.id} type="button" className="topic-link" aria-pressed={active === item.id} onClick={() => open(item.id)}>
              <span className="mono">{item.symbol}</span><span className="topic-title">{item.title}</span>
            </button>)}
          </nav>
          </div>

          <aside className="stage">
            <Constellation shape={theme.shape} symbol={symbol} />
          </aside>

          <div className="content" ref={contentRef}>
            <div hidden={Boolean(tool)}>
              <ReaderPanel key={submission} profile={profile} birth={input.birth} date={today} activeId={lastTopic}
                number={numberLabel(Math.max(0, topicIndex))} />
            </div>
            {active === "profile" && <div className="fade-in"><ProfileResultsPanel result={profile} birthDay={input.birth.day} /></div>}
            {active === "calendar" && <div className="fade-in"><CalendarPanel profile={profile} birth={input.birth} date={calendarDate} period={calendarPeriod} onDateChange={setCalendarDate} onPeriodChange={setCalendarPeriod} /></div>}
          </div>
        </div>
      </div> : <section className="hero page-width" aria-labelledby="landing-title">
        <div className="hero-copy">
          <p className="mono">Tra cứu</p>
          <h1 id="landing-title">Những con số<br /><em className="prism">viết nên bạn.</em></h1>
          <p className="hero-intro">Nhập họ tên và ngày sinh. Mỗi chủ đề bạn chọn sẽ đổi màu bầu trời và xếp lại các vì sao.</p>
          <ProfileForm initial={input} onSubmit={submit} />
        </div>
        <Constellation shape={theme.shape} className="hero-art" />
      </section>}
    </main>

    <footer className="site-footer page-width" id="phuong-phap">
      <p className="mono">Phương pháp và nguồn · Công thức Pitago theo Hans Decoz, quy tắc {rulesVersion} · Nội dung để tham khảo và tự suy ngẫm</p>
      <SourceLinks ids={["calculation", "lifePath", "year"]} />
    </footer>
  </div>;
}
