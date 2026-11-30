import { useEffect, useState } from "react";
import { profileLabels, topics } from "../../content/readings/content";
import { SourceLinks } from "../../components/ui/source-links";
import { calculateCalendar, type ProfileResults } from "../../lib/numerology/calculate";
import { formatBirthDate, type CivilDate } from "../../lib/numerology/date";
import { getInterpretationStatus, loadReading, readingBody, readingKey, useReadingEntry, type InterpretationStatus } from "../readings/reading-api";
import { originBadge, ReadingEntryView } from "../readings/reading-view";
import { offlineTopicReading, overviewTopic, topicKeys } from "./static-reading";

export type TopicMeta = { id: string; title: string; symbol: string; intro: string };

export const readerTopics: TopicMeta[] = [overviewTopic, ...topics];
export const topicMeta = (id: string) => readerTopics.find((item) => item.id === id) ?? overviewTopic;
const concurrency = 2;

/** Dấu nhỏ cạnh tên chủ đề trong danh sách: đang viết hoặc đã xong. */
export function TopicState({ profile, birth, date, id }: { profile: ProfileResults; birth: CivilDate; date: CivilDate; id: string }) {
  const entry = useReadingEntry(readingKey(readingBody(profile, birth, date, { topicId: id })));
  if (entry?.status === "streaming") return <span className="topic-state loading" aria-label="đang viết" />;
  if (entry?.status === "done") return <span className="topic-state done" aria-label="đã xong" />;
  return null;
}

/** Bài luận giải của một chủ đề. Danh sách chủ đề nằm ở trang ngoài. */
export function ReaderPanel({ profile, birth, date, activeId, prefetch, number }: {
  profile: ProfileResults; birth: CivilDate; date: CivilDate; activeId: string; prefetch: string[]; number: string;
}) {
  const [status, setStatus] = useState<InterpretationStatus | null>(null);
  const bodyOf = (id: string) => readingBody(profile, birth, date, { topicId: id });
  const cycles = calculateCalendar(birth, date);
  const offline = (id: string) => () => offlineTopicReading(id, profile, birth, date, { day: cycles.day.value, month: cycles.month.value, year: cycles.year.value });

  useEffect(() => {
    const abort = new AbortController();
    void getInterpretationStatus(abort.signal).then((next) => { if (!abort.signal.aborted) setStatus(next); });
    // Đọc trước tổng quan và các chủ đề chính, mỗi lúc tối đa hai bài.
    const queue = [...prefetch];
    const worker = async () => { for (let id = queue.shift(); id && !abort.signal.aborted; id = queue.shift()) await loadReading(bodyOf(id), offline(id)); };
    void Promise.all(Array.from({ length: concurrency }, worker));
    return () => abort.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { void loadReading(bodyOf(activeId), offline(activeId)); }, [activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const meta = topicMeta(activeId);
  const entry = useReadingEntry(readingKey(bodyOf(activeId)));
  const reading = entry?.status === "done" ? entry.reading : entry?.status === "error" ? entry.fallback : null;
  const badge = entry?.status === "streaming" ? "✦ AI" : originBadge(reading);
  const topic = topics.find((item) => item.id === activeId);

  return <article key={activeId} className="reader-article fade-in" aria-labelledby="reader-title" aria-busy={entry?.status === "streaming"}>
    <header className="reader-head">
      <p className="mono kicker">{number} · {meta.symbol} {badge && <span className={badge === "✦ AI" ? "insight-badge ai" : "insight-badge"} title={status?.model ?? undefined}>{badge}</span>}</p>
      <h2 id="reader-title">{meta.title}</h2>
    </header>
    {!reading?.headline && entry?.status !== "streaming" && <p className="reader-intro">{meta.intro}</p>}
    <ul className="number-chips" aria-label="Chỉ số dùng cho chủ đề">
      {topicKeys(activeId).map((key) => <li key={key}><strong>{profile.values[key].value ?? "—"}</strong><span className="mono">{profileLabels[key].title}</span></li>)}
    </ul>

    {status && !status.enabled && reading?.origin === "static" && <p className="insight-status notice">Luận giải AI chưa bật nên đây là bản ghép trực tiếp từ kho tri thức. Thêm <code>OPENAI_API_KEY</code> vào <code>backend/.env</code> để AI viết bài liền mạch.</p>}
    <ReadingEntryView entry={entry} loadingLabel={`Đang luận giải ${meta.title}… chữ sẽ hiện dần trong vài giây.`} onRetry={() => void loadReading(bodyOf(activeId), offline(activeId))} />

    {topic && topic.sources.length > 0 && <section className="reading-resources"><h3 className="mono">Tài liệu đọc thêm</h3><SourceLinks ids={topic.sources} /></section>}
    <p className="insight-disclaimer mono">Tính theo ngày {formatBirthDate(date)} · Nội dung để tự suy ngẫm, không thay thế lời khuyên chuyên môn</p>
  </article>;
}
