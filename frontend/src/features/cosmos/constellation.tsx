"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_EDGES, type Point, type Shape } from "./themes";

const DURATION = 1500;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Chòm sao 16 sao. Khi `shape` đổi, các sao bay mượt sang vị trí mới. */
export function Constellation({ shape, symbol, className = "" }: { shape: Shape; symbol?: string; className?: string }) {
  const [points, setPoints] = useState<Point[]>(shape.points);
  const current = useRef<Point[]>(shape.points);

  useEffect(() => {
    const from = current.current;
    const to = shape.points;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = to;
      setPoints(to);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = ease(Math.min(1, (now - start) / DURATION));
      const next = to.map((target, i) => {
        const origin = from[i] ?? target;
        return [origin[0] + (target[0] - origin[0]) * t, origin[1] + (target[1] - origin[1]) * t] as const;
      });
      current.current = next;
      setPoints(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [shape]);

  const slots = Array.from({ length: MAX_EDGES }, (_, i) => shape.edges[i] ?? null);
  return <figure className={`constellation ${className}`} aria-hidden="true">
    <svg viewBox="0 0 520 520">
      {slots.map((edge, i) => {
        const [a, b] = edge ?? [0, 0];
        const p = points[a];
        const q = points[b];
        return <g key={i} className="edge" style={{ opacity: edge ? 1 : 0 }}>
          <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} />
          <line className="spark" x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} style={{ animationDelay: `${(i * 0.17).toFixed(2)}s` }} />
        </g>;
      })}
      {points.map(([x, y], i) => <circle key={i} className={`star tone-${i % 3}`} cx={x} cy={y} r={i % 4 === 0 ? 6 : 4} style={{ animationDelay: `${(i * 0.14).toFixed(2)}s` }} />)}
    </svg>
    {symbol && <span className="constellation-symbol prism">{symbol}</span>}
    <figcaption className="mono">{shape.caption}</figcaption>
  </figure>;
}
