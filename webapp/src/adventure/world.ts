export const T = 32, W = 36, H = 34; // tile size and map size in tiles
export interface P { x: number; y: number }
const t = (x: number, y: number): P => ({ x: x * T, y: y * T });

export const SPAWN = t(18, 28.4), GRANNY = t(15.2, 25.6), TREE = t(18, 23.6), POEM = t(18, 18.4);
export const ARENA = { x: 18 * T, y: 6.2 * T, rx: 7.2 * T, ry: 4.6 * T }, GATE = t(18, 11.5), YARD_SPAWN = t(18, 17.2);
export const SPARKS = [t(4.2, 24), t(5, 12), t(31.5, 11)];
export const LANTERNS = [t(14.4, 14.9), t(16.8, 14.1), t(19.2, 14.1), t(21.6, 14.9)];
export const LANTERN_KINDS = [
  { id: 'pino', name: 'el pino', color: '#5fd08c' }, { id: 'flor', name: 'la flor', color: '#ff6f7d' },
  { id: 'luna', name: 'la luna', color: '#86b7ff' }, { id: 'estrella', name: 'la estrella', color: '#ffd76b' },
] as const;
export const FOES = [t(8, 22), t(7.6, 26.4), t(3.6, 14.4), t(7, 14), t(6.6, 10.8), t(28, 23), t(32.4, 21), t(31, 25), t(29, 10.6), t(33, 13.2), t(30.6, 14)];
export const HOUSES = [{ ...t(13, 23.7), c: '#c9596a' }, { ...t(23.2, 24.2), c: '#4f8f9b' }];
export const LAKE = { x: 5.6 * T, y: 24 * T, rx: 3.9 * T, ry: 3 * T };
export const PATHS: number[][] = [
  [18, 28.4, 18.2, 26, 16.5, 24.6, 17.4, 21.5, 18, 18.6, 18, 11], [17.6, 25.4, 14, 26.4, 12, 26.6, 9.6, 26, 6, 27.6], [18.4, 25.4, 21, 26.2, 25, 25, 30, 22.5, 31, 17, 30.8, 12],
  [18, 16.6, 13, 16.4, 9.8, 15.4, 6, 13], [18, 16.6, 23, 16.4, 26, 15.6, 29.4, 13], [5.6, 20.6, 5.6, 17.8, 5, 13],
];

export const solid = new Uint8Array(W * H).fill(1);
const each = (f: (x: number, y: number) => boolean) => { for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (f(x + 0.5, y + 0.5)) solid[y * W + x] = 0; };
const room = (cx: number, cy: number, rx: number, ry: number) => each((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
const hall = (x0: number, y0: number, x1: number, y1: number) => each((x, y) => x > x0 && x < x1 && y > y0 && y < y1);
room(18, 6.2, 7.2, 4.6); hall(17, 10, 19, 14); room(18, 16, 6.4, 3.6); hall(16, 19, 19, 23); room(18, 26, 8.4, 4.8);
room(5.6, 24, 5, 5); hall(9, 25, 12, 28); room(5.6, 12.6, 4.6, 4.2); hall(4, 16, 7, 20);
room(30.4, 22.8, 4.8, 4.6); hall(25, 24, 28, 27); room(31, 12, 4.4, 4.4); hall(30, 15, 33, 20); hall(9, 14, 13, 17); hall(23, 14, 28, 17);
export const GATE_CELLS = [11 * W + 17, 11 * W + 18];

/** Round obstacles in open ground: [x, y, radius]. */
export const BLOCKS: [number, number, number][] = [
  [TREE.x, TREE.y, 17], [GRANNY.x, GRANNY.y, 8], [POEM.x + 44, POEM.y, 9],
  ...HOUSES.flatMap((h) => [[h.x - 17, h.y - 6, 17], [h.x + 17, h.y - 6, 17]] as [number, number, number][]),
  ...LANTERNS.map((l) => [l.x, l.y, 8] as [number, number, number]),
];
export const inEllipse = (p: P, e: typeof LAKE, pad = 0) => ((p.x - e.x) / (e.rx + pad)) ** 2 + ((p.y - e.y) / (e.ry + pad)) ** 2 < 1;

export function blocked(x: number, y: number, r: number, gateOpen: boolean): boolean {
  for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
    const i = Math.floor((y + dy) / T) * W + Math.floor((x + dx) / T);
    if (solid[i] !== 0 || (!gateOpen && GATE_CELLS.includes(i))) return true;
  }
  return BLOCKS.some(([bx, by, br]) => Math.hypot(x - bx, y - by) < br + r);
}
/** Moves with wall sliding. Returns true when something was hit. */
export function move(o: P & { r: number }, dx: number, dy: number, gateOpen: boolean): boolean {
  let hit = false;
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
  for (let i = 0; i < n; i++) {
    if (!blocked(o.x + dx / n, o.y, o.r, gateOpen)) o.x += dx / n; else hit = true;
    if (!blocked(o.x, o.y + dy / n, o.r, gateOpen)) o.y += dy / n; else hit = true;
  }
  return hit;
}

export function newOrder(rnd = Math.random): number[] {
  const a = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.every((v, i) => v === i) ? [2, 0, 3, 1] : a; // never simply left to right
}
export const poem = (o: number[]) => {
  const n = o.map((i) => LANTERN_KINDS[i].name);
  return `Para abrir el hielo, la luz va en fila:\nprimero ${n[0]}, que nunca vacila;\ndespués ${n[1]}, luego ${n[2]},\ny al final ${n[3]}, y la puerta es tuya.`;
};
/** Lantern puzzle step: wrong lantern puts them all out. */
export function light(order: number[], lit: number[], i: number): { lit: number[]; result: 'ok' | 'wrong' | 'solved' | 'same' } {
  if (lit.includes(i)) return { lit, result: 'same' };
  if (order[lit.length] !== i) return { lit: [], result: 'wrong' };
  const next = [...lit, i];
  return { lit: next, result: next.length === 4 ? 'solved' : 'ok' };
}
