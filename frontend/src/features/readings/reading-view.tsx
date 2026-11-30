import { Fragment, useId, useState, type ReactNode } from "react";
import { buildBlocks, type Block, type Entry, type Reading, type ReadingMeta, type Sentence } from "./reading-api";

/** Đánh số nguồn theo thứ tự xuất hiện; nhận định kéo theo các nguồn nó dựa vào. */
function numbering(blocks: Block[], meta: Pick<ReadingMeta, "sources" | "findings">) {
  const order: string[] = [];
  const add = (id: string) => {
    if (order.includes(id)) return;
    const finding = meta.findings[id];
    if (finding) finding.refs.forEach(add);
    if (meta.sources[id] || finding) order.push(id);
  };
  for (const block of blocks) for (const sentence of block.type === "paragraph" ? block.sentences : block.type === "actions" ? block.items : []) sentence.refs.forEach(add);
  return order;
}

function Marks({ sentence, order, prefix, onPick }: { sentence: Sentence; order: string[]; prefix: string; onPick: (id: string) => void }) {
  if (sentence.kind === "open" || sentence.refs.length === 0) return null;
  const numbers = [...new Set(sentence.refs)].filter((id) => order.includes(id));
  if (!numbers.length) return null;
  return <sup className={`cite ${sentence.kind}`}>
    {sentence.kind === "inferred" && <span className="cite-kind" title="Suy luận từ nhiều nguồn">∴</span>}
    {numbers.map((id) => <a key={id} href={`#${prefix}-${id}`} onClick={() => onPick(id)} aria-label={`Nguồn ${order.indexOf(id) + 1}`}>{order.indexOf(id) + 1}</a>)}
  </sup>;
}

function Sentences({ sentences, order, prefix, onPick }: { sentences: Sentence[]; order: string[]; prefix: string; onPick: (id: string) => void }) {
  return <>{sentences.map((sentence, index) => <Fragment key={index}>
    <span className={`sentence ${sentence.kind}`}>{sentence.text}</span><Marks sentence={sentence} order={order} prefix={prefix} onPick={onPick} />{" "}
  </Fragment>)}</>;
}

type Section = { heading: string | null; blocks: Block[] };

/** Gom các khối thành từng phần theo tiêu đề để hiển thị thành thẻ riêng. */
function sectionsOf(blocks: Block[]) {
  const sections: Section[] = [];
  for (const block of blocks) {
    if (block.type === "heading") { sections.push({ heading: block.text, blocks: [] }); continue; }
    if (!sections.length) sections.push({ heading: null, blocks: [] });
    sections[sections.length - 1].blocks.push(block);
  }
  return sections.filter((section) => section.heading || section.blocks.length);
}

/** Cắt đoạn dài thành các đoạn ngắn tối đa ba câu cho dễ đọc. */
function chunks(sentences: Sentence[], size = 3) {
  const out: Sentence[][] = [];
  for (let i = 0; i < sentences.length; i += size) out.push(sentences.slice(i, i + size));
  return out;
}

/** Rút gọn câu cho phần Điểm chính: tối đa khoảng 100 ký tự, cắt ở ranh giới từ. */
function shorten(text: string, max = 100) {
  const clause = text.split(/(?<=[,;:])\s/)[0];
  const base = clause.length >= 40 && clause.length < text.length ? clause.replace(/[,;:]$/, "") : text;
  if (base.length <= max) return base.replace(/[.!?]$/, "");
  return `${base.slice(0, base.lastIndexOf(" ", max))}…`;
}

const firstSentence = (section: Section) => {
  const paragraph = section.blocks.find((block) => block.type === "paragraph");
  return paragraph?.type === "paragraph" ? paragraph.sentences[0] : undefined;
};

export function ReadingDocument({ headline, blocks, meta, writing = false }: { headline: string; blocks: Block[]; meta: Pick<ReadingMeta, "sources" | "findings" | "origin">; writing?: boolean }) {
  const prefix = useId().replace(/:/g, "");
  const [picked, setPicked] = useState<string | null>(null);
  const order = numbering(blocks, meta);
  const sections = sectionsOf(blocks);
  const titled = sections.filter((section) => section.heading);
  // Điểm chính: câu mở đầu của mỗi phần, chỉ hiện khi bài đã viết xong.
  const keyPoints = writing ? [] : titled.map((section) => ({ heading: section.heading!, sentence: firstSentence(section) })).filter((item) => item.sentence).slice(0, 5);
  const marks = (sentences: Sentence[]) => <Sentences sentences={sentences} order={order} prefix={prefix} onPick={setPicked} />;
  let number = 0;

  return <div className="reading-doc">
    {headline && <p className="reader-headline">{headline}</p>}
    {keyPoints.length >= 2 && <aside className="key-points" aria-label="Điểm chính">
      <p className="mono">Điểm chính</p>
      <ul>{keyPoints.map((item, index) => <li key={index}><span className="key-label">{item.heading}</span><span>{shorten(item.sentence!.text)}</span></li>)}</ul>
    </aside>}
    {meta.origin !== "offline" && order.length > 0 && <p className="cite-legend"><sup className="cite sourced"><span>1</span></sup> theo nguồn · <sup className="cite inferred"><span className="cite-kind">∴</span><span>2</span></sup> suy luận từ nhiều nguồn · câu không đánh dấu là diễn giải chung</p>}
    <div className="reader-sections">
      {sections.map((section, sectionIndex) => {
        if (section.heading) number += 1;
        let lead = Boolean(section.heading);
        return <section key={sectionIndex} className={section.heading ? "reading-card" : "reading-intro"}>
          {section.heading && <h3 className="reading-heading"><span className="section-index" aria-hidden="true">{String(number).padStart(2, "0")}</span>{section.heading}</h3>}
          {(() => {
            // Đoạn đầu luôn hiện; phần còn lại gọn trong "Đọc tiếp" để thẻ không thành bức tường chữ.
            const shown: ReactNode[] = [];
            const more: ReactNode[] = [];
            section.blocks.forEach((block, index) => {
              if (block.type === "actions") {
                shown.push(<div key={index} className="reading-actions-box">
                  <p className="mono">Việc nên làm</p>
                  <ol className="reading-actions">{block.items.map((item, itemIndex) => <li key={itemIndex}>{marks([item])}</li>)}</ol>
                </div>);
                return;
              }
              if (block.type !== "paragraph") return;
              chunks(block.sentences).forEach((group, groupIndex) => {
                const key = `${index}-${groupIndex}`;
                if (lead) {
                  lead = false;
                  const [first, ...rest] = group;
                  shown.push(<p key={key}><span className="lead-sentence">{marks([first])}</span>{rest.length > 0 && marks(rest)}</p>);
                } else if (section.heading && !writing && shown.length > 0) more.push(<p key={key}>{marks(group)}</p>);
                else shown.push(<p key={key}>{marks(group)}</p>);
              });
            });
            return <>{shown}{more.length > 0 && <details className="read-more"><summary>Đọc tiếp</summary>{more}</details>}</>;
          })()}
        </section>;
      })}
      {writing && <p className="writing-caret" aria-hidden="true"><i /><i /><i /></p>}
    </div>
    {order.length > 0 && <details className="reading-sources" open={picked !== null || undefined}>
      <summary>Nguồn và căn cứ ({order.length})</summary>
      <ol>
        {order.map((id) => {
          const source = meta.sources[id];
          const finding = meta.findings[id];
          return <li key={id} id={`${prefix}-${id}`} className={picked === id ? "picked" : undefined} value={order.indexOf(id) + 1}>
            {source ? <>
              <strong>{source.label}</strong>{source.status === "draft" && <span className="draft-tag">chờ duyệt</span>}
              <p>{source.text}</p>
              <small>Nguồn: {source.reference.url ? <a href={source.reference.url} target="_blank" rel="noreferrer">{source.reference.label}</a> : source.reference.label}</small>
            </> : finding && <>
              <strong>Nhận định từ phân tích bản đồ</strong>
              <p>{finding.text}</p>
              <small>Căn cứ: {finding.refs.filter((ref) => order.includes(ref)).map((ref) => order.indexOf(ref) + 1).join(", ")}</small>
            </>}
          </li>;
        })}
      </ol>
    </details>}
  </div>;
}

export function ReadingEntryView({ entry, loadingLabel, onRetry }: { entry: Entry | undefined; loadingLabel: string; onRetry: () => void }) {
  if (!entry || (entry.status === "streaming" && entry.lines.length === 0)) {
    return <div className="reader-loading" role="status">
      <div className="orbit-loader" aria-hidden="true"><i /><i /><i /></div>
      <p>{loadingLabel}</p>
      <div className="skeleton"><i /><i /><i /><i /></div>
    </div>;
  }
  if (entry.status === "streaming") {
    const { headline, blocks } = buildBlocks(entry.lines);
    return <ReadingDocument headline={headline} blocks={blocks} meta={entry.meta ?? { sources: {}, findings: {}, origin: "ai" }} writing />;
  }
  if (entry.status === "error") {
    return <>
      <div className="insight-error" role="alert">
        <p>{entry.message}{entry.fallback ? " Tạm thời hiển thị bản biên soạn sẵn." : ""}</p>
        <button type="button" className="button subtle" onClick={onRetry}>Thử lại</button>
      </div>
      {entry.fallback && <ReadingDocument headline={entry.fallback.headline} blocks={entry.fallback.blocks} meta={entry.fallback} />}
    </>;
  }
  return <ReadingDocument headline={entry.reading.headline} blocks={entry.reading.blocks} meta={entry.reading} />;
}

export const originBadge = (reading: Reading | null | undefined) =>
  !reading ? null : reading.origin === "ai" ? "✦ AI" : reading.origin === "static" ? "Bản biên soạn" : "Bản ngoại tuyến";
