import { describe, expect, it } from 'vitest';
import * as B from '../src/games/bricks-logic';
import * as S from '../src/games/sled-logic';

const seeded = (n: number) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; };
describe('bricks', () => {
  it('levels are well formed', () => { for (const l of B.LEVELS) { for (const r of l) expect(r).toMatch(/^[.12g]{9}$/); expect(B.TOP + l.length * B.BH).toBeLessThan(B.BOARD_Y - 30); } });
  it('a careful player clears every picture and the ball never escapes', () => {
    for (let k = 1; k <= 6; k++) { const r = seeded(k), s = B.create(); let t = 0; while (!s.won && !s.over && t < 1500) { B.launch(s, r); const low = s.balls.filter((b) => b.vy > 0).sort((a, b) => b.y - a.y)[0]; if (low) B.aim(s, low.x + Math.sin(t * 3) * 7); B.step(s, 1 / 60, r); t += 1 / 60; for (const b of s.balls) { expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x).toBeLessThanOrEqual(B.W); expect(Number.isFinite(b.y)).toBe(true); } } expect(s.won, `seed ${k}, level ${s.level}, left ${s.bricks.length}`).toBe(true); }
  }, 20000);
  it('doing nothing costs the three lives', () => { const r = seeded(9), s = B.create(); B.aim(s, 0); for (let i = 0; i < 60 * 200 && !s.over; i++) { if (s.balls[0]?.held) B.launch(s, () => 0.95); B.step(s, 1 / 60, r); B.aim(s, s.balls[0]?.x > 50 ? 0 : 100); } expect(s.over).toBe(true); expect(s.lives).toBe(0); });
});
describe('sled', () => {
  it('turning four times gives the same bundle', () => { for (const { cells } of S.SHAPES) { let p: S.Piece = { cells, c: 1 }; for (let i = 0; i < 4; i++) p = S.turn(p); expect(p.cells).toEqual(cells); } });
  it('a full layer is delivered and the rest falls', () => { const s = S.create(seeded(1)); s.board = Array(96).fill(0); for (let x = 0; x < 6; x++) s.board[88 + x] = 1; s.board[80] = 3; s.cur = { cells: [[0, 0], [1, 0]], c: 2 }; s.x = 6; const l = S.drop(s, seeded(2))!; expect(l.full).toEqual([11]); expect(s.board[88]).toBe(3); expect(s.board.filter(Boolean).length).toBe(1); expect(s.rows).toBe(1); });
  it('the star clears its surroundings', () => { const s = S.create(seeded(1)); s.board = Array(96).fill(0); for (const i of [88, 89, 90, 92]) s.board[i] = 1; s.cur = { cells: [[0, 0]], c: 5 }; s.x = 1; S.drop(s, seeded(2)); expect(s.board.map((c, i) => (c ? i : -1)).filter((i) => i >= 0)).toEqual([92]); });
  it('a sensible packer keeps going, a careless one overflows', () => {
    const play = (seed: number, smart: boolean) => { const r = seeded(seed), s = S.create(r); while (!s.over && s.pieces < 160) { if (smart) { let best = Infinity, go = [0, 0];
          for (let k = 0, p = s.cur; k < 4; k++, p = S.turn(p)) for (let x = 0; x < S.COLS; x++) {
            if (!S.fits(s.board, p, x, 0)) continue; let y = 0; while (S.fits(s.board, p, x, y + 1)) y++; const b = [...s.board]; for (const [a, c] of p.cells) b[(y + c) * S.COLS + x + a] = 1;
            const keep = Array.from({ length: S.ROWS }, (_, w) => b.slice(w * S.COLS, (w + 1) * S.COLS)).filter((q) => !q.every(Boolean)), hs: number[] = []; let holes = 0;
            for (let q = 0; q < S.COLS; q++) { let h = 0; keep.forEach((row, w) => { if (row[q]) h ||= keep.length - w; else if (h) holes++; }); hs.push(h); }
            const v = holes * 20 + hs.reduce((m, c) => m + c, 0) * 5 + hs.slice(1).reduce((m, c, i) => m + Math.abs(c - hs[i]), 0) * 2; if (v < best) { best = v; go = [k, x]; }
          }
          for (let k = 0; k < go[0]; k++) s.cur = S.turn(s.cur); s.x = go[1]; } S.drop(s, r); expect(s.board.length).toBe(96); } return s; };
    for (const k of [1, 2, 4, 5]) { expect(play(k, true).rows).toBeGreaterThan(25); expect(play(k, false).over).toBe(true); }
  });
  it('gravity settles and locks on its own', () => { const r = seeded(5), s = S.create(r); let t = 0; while (!s.pieces && t < 30) { S.step(s, 0.05, false, r); t += 0.05; } expect(s.pieces).toBe(1); });
});
