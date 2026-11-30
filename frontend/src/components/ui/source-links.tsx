import { references, type SourceId } from "../../content/readings/content";
import type { Result } from "../../lib/numerology/calculate";

export function SourceLinks({ ids }: { ids: SourceId[] }) {
  return <ul className="source-list">
    {[...new Set(ids)].map((id) => (
      <li key={id}><a href={references[id].url} target="_blank" rel="noreferrer">{references[id].label}</a></li>
    ))}
  </ul>;
}

export function Calculation({ result, sources, label = "Cách tính và nguồn" }: { result: Result; sources: SourceId[]; label?: string }) {
  return <details className="calculation">
    <summary>{label}</summary>
    <ol className="steps">{result.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
    <SourceLinks ids={sources} />
  </details>;
}
