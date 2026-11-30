import { Fragment, useId, useState } from "react";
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

export function ReadingDocument({ headline, blocks, meta, writing = false }: { headline: string; blocks: Block[]; meta: Pick<ReadingMeta, "sources" | "findings" | "origin">; writing?: boolean }) {
  const prefix = useId().replace(/:/g, "");
  const [picked, setPicked] = useState<string | null>(null);
  const order = numbering(blocks, meta);
  let section = 0;
  return <div className="reading-doc">
    {headline && <p className="reader-headline">{headline}</p>}
    {meta.origin !== "offline" && order.length > 0 && <p className="cite-legend"><sup className="cite sourced"><span>1</span></sup> theo nguồn · <sup className="cite inferred"><span className="cite-kind">∴</span><span>2</span></sup> suy luận từ nhiều nguồn · câu không đánh dấu là diễn giải chung</p>}
    <div className="reader-sections">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          section += 1;
          return <h3 key={index} className="reading-heading"><span className="section-index" aria-hidden="true">{String(section).padStart(2, "0")}</span>{block.text}</h3>;
        }
        if (block.type === "actions") return <ol key={index} className="reading-actions">{block.items.map((item, itemIndex) => <li key={itemIndex}><Sentences sentences={[item]} order={order} prefix={prefix} onPick={setPicked} /></li>)}</ol>;
        return <p key={index}><Sentences sentences={block.sentences} order={order} prefix={prefix} onPick={setPicked} /></p>;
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
