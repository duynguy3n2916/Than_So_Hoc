import type { CSSProperties } from "react";

/**
 * Mỗi mục trên trang có một bảng màu và một hình chòm sao riêng.
 * Khi người dùng chuyển mục, nền tinh vân đổi màu và 16 ngôi sao bay sang hình mới.
 * Toạ độ nằm trong hộp 520 × 520.
 */

export type Palette = { a: string; b: string; c: string; n1: string; n2: string; n3: string; bg: string };
export type Point = readonly [number, number];
export type Shape = { points: Point[]; edges: [number, number][]; caption: string };
export type CosmosTheme = { palette: Palette; shape: Shape };

export const STAR_COUNT = 16;
export const MAX_EDGES = 24;
const N = STAR_COUNT;
const C = 260;

const range = (count: number) => Array.from({ length: count }, (_, index) => index);
const chain = (count: number, closed: boolean) => range(closed ? count : count - 1).map((i) => [i, (i + 1) % count] as [number, number]);
const ring = (count: number, radius: number, start = -Math.PI / 2, cx = C, cy = C): Point[] =>
  range(count).map((i) => { const angle = start + (i / count) * Math.PI * 2; return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)] as const; });

/** Rải đều `count` điểm dọc theo một đường gấp khúc. */
function along(polygon: Point[], count: number, closed: boolean): Point[] {
  const segments = range(closed ? polygon.length : polygon.length - 1).map((i) => {
    const from = polygon[i];
    const to = polygon[(i + 1) % polygon.length];
    return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
  });
  const total = segments.reduce((sum, segment) => sum + segment.length, 0);
  const steps = closed ? count : count - 1;
  return range(count).map((i) => {
    let distance = (i / steps) * total;
    let index = 0;
    while (index < segments.length - 1 && distance > segments[index].length) { distance -= segments[index].length; index += 1; }
    const { from, to, length } = segments[index];
    const t = length ? Math.min(1, distance / length) : 0;
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t] as const;
  });
}

const path = (polygon: Point[], closed: boolean, caption: string): Shape => ({ points: along(polygon, N, closed), edges: chain(N, closed), caption });

const scattered: Point[] = [[70, 90], [160, 48], [300, 76], [440, 56], [482, 176], [384, 148], [252, 186], [92, 226], [44, 330], [172, 304], [332, 286], [470, 332], [420, 452], [292, 424], [140, 474], [232, 352]];

const shapes: Record<string, Shape> = {
  hero: { points: scattered, edges: [[0, 1], [1, 2], [2, 6], [6, 5], [5, 3], [3, 4], [9, 10], [10, 13], [13, 12], [12, 11]], caption: "Những vì sao đang chờ tên bạn" },
  overview: { points: ring(N, 200), edges: chain(N, true), caption: "Vòng tròn quanh Số chủ đạo" },
  love: {
    points: range(N).map((i) => { const t = (i / N) * Math.PI * 2; return [C + 12 * 16 * Math.sin(t) ** 3, 240 - 12 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))] as const; }),
    edges: chain(N, true), caption: "Trái tim",
  },
  family: path([[110, 450], [410, 450], [410, 250], [260, 100], [110, 250]], true, "Mái nhà"),
  career: path([[60, 460], [140, 460], [140, 370], [230, 370], [230, 280], [320, 280], [320, 190], [410, 190], [410, 90], [470, 60]], false, "Bậc thang đi lên"),
  health: {
    points: range(N).map((i) => { const spikes: Record<number, number> = { 6: 210, 7: 80, 8: 430, 9: 230 }; return [40 + i * 29, spikes[i] ?? 260 + 16 * Math.sin(i * 1.3)] as const; }),
    edges: chain(N, false), caption: "Nhịp tim đều đặn",
  },
  personality: {
    points: range(N).map((i) => { const angle = -Math.PI / 2 + (i / N) * Math.PI * 2; const r = i % 2 === 0 ? 210 : 95; return [C + r * Math.cos(angle), C + r * Math.sin(angle)] as const; }),
    edges: chain(N, true), caption: "Ngôi sao tính cách",
  },
  values: path([[260, 50], [470, 260], [260, 470], [50, 260]], true, "Viên kim cương giá trị"),
  emotions: {
    points: range(N).map((i) => [40 + i * 29, 260 + 110 * Math.sin((i / (N - 1)) * Math.PI * 3)] as const),
    edges: chain(N, false), caption: "Con sóng cảm xúc",
  },
  friends: {
    points: range(N).map((i) => { const t = (i / N) * Math.PI * 2; const d = 1 + Math.sin(t) ** 2; return [C + (210 * Math.cos(t)) / d, C + (210 * Math.sin(t) * Math.cos(t)) / d] as const; }),
    edges: chain(N, true), caption: "Vòng kết nối vô tận",
  },
  communication: {
    points: [...along([[70, 260], [450, 260]], 10, false), [130, 200], [130, 320], [390, 200], [390, 320], [260, 160], [260, 360]],
    edges: [...chain(10, false), [0, 10], [0, 11], [9, 12], [9, 13], [14, 4], [15, 5]], caption: "Hai chiều trao đổi",
  },
  learning: {
    points: [...along([[60, 170], [260, 220], [460, 170]], 7, false), ...along([[460, 380], [260, 430], [60, 380]], 7, false), [260, 325], [260, 120]],
    edges: [...chain(7, false), [6, 7], ...chain(7, false).map(([a, b]) => [a + 7, b + 7] as [number, number]), [13, 0], [3, 14], [14, 10], [15, 3]], caption: "Cuốn sách mở",
  },
  leadership: path([[50, 460], [260, 80], [470, 460]], true, "Đỉnh núi dẫn đầu"),
  money: {
    points: [...ring(12, 190), [C, 120], [C, 400], [210, 190], [310, 330]],
    edges: [...chain(12, true), [12, 14], [14, 15], [15, 13]], caption: "Đồng xu tích luỹ",
  },
  habits: {
    points: [...ring(12, 200), [C, C], [C, 120], [C, C], [360, 300]],
    edges: [...chain(12, true), [12, 13], [14, 15]], caption: "Chiếc đồng hồ thói quen",
  },
  creativity: {
    points: range(N).map((i) => { const angle = -Math.PI / 2 + (i / N) * Math.PI * 2; const r = i % 4 === 0 ? 220 : i % 2 === 0 ? 120 : 70; return [C + r * Math.cos(angle), C + r * Math.sin(angle)] as const; }),
    edges: chain(N, true), caption: "Tia sáng sáng tạo",
  },
  growth: {
    points: [...along([[300, 60], [180, 120], [120, 260], [180, 400], [300, 460]], 9, false), ...along([[300, 460], [230, 380], [210, 260], [230, 140], [300, 60]], 7, false).slice(0, 7)],
    edges: [...chain(9, false), [8, 9], ...range(6).map((i) => [9 + i, 10 + i] as [number, number])], caption: "Vầng trăng lớn dần",
  },
  profile: {
    points: range(N).map((i) => [110 + (i % 4) * 100, 110 + Math.floor(i / 4) * 100] as const),
    edges: [...range(N).filter((i) => i % 4 !== 3).map((i) => [i, i + 1] as [number, number]), ...range(12).map((i) => [i, i + 4] as [number, number])].slice(0, MAX_EDGES),
    caption: "Lưới các con số",
  },
  calendar: { points: range(N).map((i) => { const angle = i * 0.75; const r = 26 + i * 13; return [C + r * Math.cos(angle), C + r * Math.sin(angle)] as const; }), edges: chain(N, false), caption: "Vòng xoắn thời gian" },
};

const palettes: Record<string, Palette> = {
  hero: { a: "#ffd27a", b: "#ff8fd0", c: "#8ab4ff", n1: "#5b2bff", n2: "#00a3b8", n3: "#d6246e", bg: "#020208" },
  overview: { a: "#ffd27a", b: "#c9a4ff", c: "#8ab4ff", n1: "#5b2bff", n2: "#2a5bd7", n3: "#b8860b", bg: "#03030a" },
  love: { a: "#ff8fb0", b: "#ff5ca8", c: "#ffc2a8", n1: "#d6246e", n2: "#ff7a59", n3: "#8a1fd1", bg: "#0d0208" },
  family: { a: "#ffc46b", b: "#ff8a4c", c: "#ffe3a3", n1: "#c2410c", n2: "#b45309", n3: "#7c2d12", bg: "#0c0602" },
  career: { a: "#6ff5e4", b: "#4aa8ff", c: "#b6ff9e", n1: "#007f8c", n2: "#1d4fd1", n3: "#00b37a", bg: "#010a0c" },
  health: { a: "#a8f07a", b: "#5ee0a0", c: "#e6ff8f", n1: "#15803d", n2: "#0f766e", n3: "#4d7c0f", bg: "#020a04" },
  personality: { a: "#ffe08a", b: "#9fd8ff", c: "#ffffff", n1: "#a16207", n2: "#0369a1", n3: "#6d28d9", bg: "#05060c" },
  values: { a: "#d8b4fe", b: "#ffd27a", c: "#a5b4fc", n1: "#6d28d9", n2: "#a16207", n3: "#3730a3", bg: "#06030d" },
  emotions: { a: "#7dd3fc", b: "#a5f3fc", c: "#c4b5fd", n1: "#0369a1", n2: "#0e7490", n3: "#4338ca", bg: "#01060d" },
  friends: { a: "#fdba74", b: "#fde68a", c: "#fda4af", n1: "#c2410c", n2: "#ca8a04", n3: "#be123c", bg: "#0c0504" },
  communication: { a: "#67e8f9", b: "#c084fc", c: "#f0abfc", n1: "#0891b2", n2: "#7e22ce", n3: "#a21caf", bg: "#04030c" },
  learning: { a: "#bef264", b: "#93c5fd", c: "#fef08a", n1: "#4d7c0f", n2: "#1d4ed8", n3: "#a16207", bg: "#03070a" },
  leadership: { a: "#fca5a5", b: "#ffd27a", c: "#fdba74", n1: "#b91c1c", n2: "#b45309", n3: "#7f1d1d", bg: "#0c0303" },
  money: { a: "#fcd34d", b: "#6ee7b7", c: "#fef3c7", n1: "#a16207", n2: "#047857", n3: "#854d0e", bg: "#070602" },
  habits: { a: "#a5b4fc", b: "#7dd3fc", c: "#e0e7ff", n1: "#4338ca", n2: "#0369a1", n3: "#1e3a8a", bg: "#03040c" },
  creativity: { a: "#f9a8d4", b: "#c4b5fd", c: "#fde68a", n1: "#be185d", n2: "#7c3aed", n3: "#ca8a04", bg: "#0b030a" },
  growth: { a: "#d9f99d", b: "#fcd34d", c: "#a7f3d0", n1: "#3f6212", n2: "#a16207", n3: "#065f46", bg: "#040802" },
  profile: { a: "#e2e8f0", b: "#ffd27a", c: "#93c5fd", n1: "#334155", n2: "#a16207", n3: "#1e40af", bg: "#030409" },
  calendar: { a: "#c4b5ff", b: "#8a7dff", c: "#7fe3ff", n1: "#4c1d95", n2: "#3730a3", n3: "#0e7490", bg: "#04030d" },
};

export function cosmosTheme(id: string): CosmosTheme {
  return { palette: palettes[id] ?? palettes.overview, shape: shapes[id] ?? shapes.overview };
}

export function paletteStyle(palette: Palette) {
  return {
    "--a": palette.a, "--b": palette.b, "--c": palette.c,
    "--n1": palette.n1, "--n2": palette.n2, "--n3": palette.n3, "--bg": palette.bg,
  } as CSSProperties;
}
