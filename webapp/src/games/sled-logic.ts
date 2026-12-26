/** "El trineo de Grogu": oddly shaped bundles of gifts must be packed; every full layer is delivered. */
export const COLS = 8, ROWS = 12;
export type Cell = readonly [number, number];
/** Bundles of one to five gifts, chosen for this game. The lone star clears everything around it. */
export const SHAPES: { cells: Cell[]; w: number }[] = [
  { cells: [[0, 0], [1, 0]], w: 5 }, { cells: [[0, 0], [1, 0], [2, 0]], w: 5 }, { cells: [[0, 0], [0, 1], [1, 1]], w: 6 }, { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], w: 4 },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], w: 2 }, { cells: [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0]], w: 1.5 }, { cells: [[0, 0]], w: 2 },
];
export interface Piece { cells: Cell[]; c: number }
export interface State { board: number[]; cur: Piece; next: Piece; x: number; y: number; acc: number; ground: number; rows: number; score: number; pieces: number; over: boolean }
export interface Locked { cells: number[]; full: number[]; blast: number[]; before: number[] }

export function deal(rnd = Math.random): Piece {
  if (rnd() < 0.05) return { cells: [[0, 0]], c: 5 };
  let r = rnd() * SHAPES.reduce((s, p) => s + p.w, 0); const s = SHAPES.find((p) => (r -= p.w) < 0) ?? SHAPES[0]; let p: Piece = { cells: s.cells, c: 1 + Math.floor(rnd() * 4) };
  for (let n = Math.floor(rnd() * 4); n > 0; n--) p = turn(p); return p;
}
export function turn(p: Piece): Piece { const h = Math.max(...p.cells.map((c) => c[1])); return { c: p.c, cells: p.cells.map(([x, y]) => [h - y, x] as const) }; }
export const size = (p: Piece) => [Math.max(...p.cells.map((c) => c[0])) + 1, Math.max(...p.cells.map((c) => c[1])) + 1] as const;
export const fits = (b: number[], p: Piece, x: number, y: number) => p.cells.every(([a, c]) => x + a >= 0 && x + a < COLS && y + c < ROWS && (y + c < 0 || !b[(y + c) * COLS + x + a]));
const entry = (p: Piece) => Math.floor((COLS - size(p)[0]) / 2);
export function create(rnd = Math.random): State { const cur = deal(rnd); return { board: Array(COLS * ROWS).fill(0), cur, next: deal(rnd), x: entry(cur), y: 0, acc: 0, ground: 0, rows: 0, score: 0, pieces: 0, over: false }; }
export const trip = (s: State) => Math.floor(s.rows / 8) + 1;
/** Seconds per row. */
export const pace = (s: State) => Math.max(0.16, 0.85 * 0.86 ** (trip(s) - 1));
export function move(s: State, d: number) { if (s.over || !fits(s.board, s.cur, s.x + d, s.y)) return false; s.x += d; s.ground = 0; return true; }
export function rotate(s: State) {
  if (s.over) return false; const p = turn(s.cur), [w] = size(s.cur), [n] = size(p), base = s.x + Math.floor((w - n) / 2);
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, -1], [2, 0], [-2, 0]]) if (fits(s.board, p, base + dx, s.y + dy)) { s.cur = p; s.x = base + dx; s.y += dy; return true; } return false;
}
export function landing(s: State) { let y = s.y; while (fits(s.board, s.cur, s.x, y + 1)) y++; return y; }
export function drop(s: State, rnd = Math.random): Locked | null { if (s.over) return null; const y = landing(s); s.score += y - s.y; s.y = y; return lock(s, rnd); }
function lock(s: State, rnd: () => number): Locked {
  const cells = s.cur.cells.filter(([, c]) => s.y + c >= 0).map(([a, c]) => (s.y + c) * COLS + s.x + a), out = s.cur.cells.some(([, c]) => s.y + c < 0); for (const i of cells) s.board[i] = s.cur.c; const before = [...s.board]; let blast: number[] = [];
  if (s.cur.c === 5) { const i = cells[0] ?? 0, X = i % COLS, Y = Math.floor(i / COLS); for (let y = Y - 1; y <= Y + 1; y++) for (let x = X - 1; x <= X + 1; x++) if (x >= 0 && x < COLS && y >= 0 && y < ROWS && s.board[y * COLS + x]) blast.push(y * COLS + x); s.score += blast.length * 10; for (const k of blast) s.board[k] = 0; }
  const full = Array.from({ length: ROWS }, (_, r) => r).filter((r) => s.board.slice(r * COLS, (r + 1) * COLS).every(Boolean));
  if (full.length) { const rest = Array.from({ length: ROWS }, (_, r) => r).filter((r) => !full.includes(r)).flatMap((r) => s.board.slice(r * COLS, (r + 1) * COLS)); s.board = [...Array(full.length * COLS).fill(0), ...rest]; s.rows += full.length; s.score += full.length * full.length * 50 + full.length * 50; }
  s.pieces++; s.cur = s.next; s.next = deal(rnd); s.x = entry(s.cur); s.y = 0; s.acc = s.ground = 0; if (out || !fits(s.board, s.cur, s.x, 0)) s.over = true;
  return { cells, full, blast, before };
}
/** Gravity, with a short grace period on the ground to slide a bundle into place. */
export function step(s: State, dt: number, fast = false, rnd = Math.random): Locked | null {
  if (s.over) return null; if (!fits(s.board, s.cur, s.x, s.y + 1)) { s.acc = 0; s.ground += dt; return s.ground > (fast ? 0.12 : 0.45) ? lock(s, rnd) : null; }
  s.ground = 0; s.acc += dt; const p = fast ? Math.min(0.05, pace(s)) : pace(s); while (s.acc >= p && fits(s.board, s.cur, s.x, s.y + 1)) { s.acc -= p; s.y++; } return null;
}
