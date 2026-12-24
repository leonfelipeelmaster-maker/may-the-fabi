/** "Taller de regalos": tap connected groups of equal gifts. 0 = empty, 1..4 colours, 5 = star. */
export const COLS = 7, ROWS = 9;
export type Board = number[];
export const make = (colors: number, rnd = Math.random): Board => Array.from({ length: COLS * ROWS }, () => (rnd() < 0.03 ? 5 : 1 + Math.floor(rnd() * colors)));
export function group(b: Board, i: number): number[] {
  const c = b[i]; if (!c) return [];
  if (c === 5) { const y = Math.floor(i / COLS), x = i % COLS, out: number[] = []; for (let Y = y - 1; Y <= y + 1; Y++) for (let X = x - 1; X <= x + 1; X++) if (X >= 0 && Y >= 0 && X < COLS && Y < ROWS && b[Y * COLS + X]) out.push(Y * COLS + X); return out; }
  const seen = new Set([i]), q = [i];
  while (q.length) { const k = q.pop()!, x = k % COLS; for (const n of [x > 0 ? k - 1 : -1, x < COLS - 1 ? k + 1 : -1, k - COLS, k + COLS]) if (n >= 0 && n < b.length && b[n] === c && !seen.has(n)) { seen.add(n); q.push(n); } }
  return [...seen];
}
export const playable = (b: Board, i: number) => b[i] === 5 || group(b, i).length >= 2;
export const anyMove = (b: Board) => b.some((c, i) => c && playable(b, i));
/** Removes cells and lets gifts fall. `from[i]` tells how many rows the gift at i dropped. */
export function clear(b: Board, cells: number[]): { board: Board; from: number[] } {
  const out = Array(b.length).fill(0), from = Array(b.length).fill(0), dead = new Set(cells); let col = 0;
  for (let x = 0; x < COLS; x++) { let y = ROWS - 1, any = false; for (let r = ROWS - 1; r >= 0; r--) { const i = r * COLS + x; if (b[i] && !dead.has(i)) { out[y * COLS + col] = b[i]; from[y * COLS + col] = y - r; y--; any = true; } } if (any) col++; }
  return { board: out, from };
}
export const points = (n: number) => n * n * 5;
