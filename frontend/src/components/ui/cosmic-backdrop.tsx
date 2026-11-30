/** Các chòm sao nhỏ trên nền, mỗi chòm hiện lên rồi mờ đi thật chậm, lệch nhịp nhau. */
const figures: { x: number; y: number; points: [number, number][]; edges: [number, number][] }[] = [
  { x: 6, y: 10, points: [[0, 30], [40, 10], [80, 22], [118, 0], [150, 30]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { x: 72, y: 8, points: [[0, 0], [30, 40], [70, 34], [96, 70], [52, 86]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]] },
  { x: 82, y: 58, points: [[0, 40], [36, 0], [72, 40], [36, 80]], edges: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  { x: 10, y: 66, points: [[0, 0], [44, 14], [86, 6], [64, 54], [110, 70]], edges: [[0, 1], [1, 2], [1, 3], [3, 4]] },
  { x: 44, y: 82, points: [[0, 20], [34, 0], [70, 18], [104, 4]], edges: [[0, 1], [1, 2], [2, 3]] },
];

export function CosmicBackdrop() {
  return <div className="cosmic-backdrop" aria-hidden="true">
    <div className="nebula n1" /><div className="nebula n2" /><div className="nebula n3" />
    <div className="stars stars-small" /><div className="stars stars-large" />
    {figures.map((figure, index) => <svg key={index} className={`sky-figure f${index}`} style={{ left: `${figure.x}vw`, top: `${figure.y}vh` }} viewBox="-6 -6 170 100" width="170" height="100">
      {figure.edges.map(([a, b]) => <line key={`${a}-${b}`} x1={figure.points[a][0]} y1={figure.points[a][1]} x2={figure.points[b][0]} y2={figure.points[b][1]} />)}
      {figure.points.map(([cx, cy], star) => <circle key={star} cx={cx} cy={cy} r={star % 2 ? 1.6 : 2.3} />)}
    </svg>)}
  </div>;
}
