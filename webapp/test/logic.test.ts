import { describe, expect, it } from 'vitest';
import * as Wd from '../src/adventure/world';
import { _tracks } from '../src/core/audio';
import { Pet } from '../src/core/pet';
import * as K from '../src/games/gifts-logic';

const day = (d: number) => new Date(2026, 11, d, 12);
describe('world', () => {
  const reach = (open: boolean) => {
    const S = 8, seen = new Set<string>(), q = [[Wd.SPAWN.x, Wd.SPAWN.y]]; seen.add(q[0].join());
    while (q.length) { const [x, y] = q.pop()!; for (const [a, b] of [[S, 0], [-S, 0], [0, S], [0, -S]]) { const n = [x + a, y + b], k = n.join(); if (!seen.has(k) && !Wd.blocked(n[0], n[1], 6, open)) { seen.add(k); q.push(n); } } }
    const pts = [...seen].map((s) => s.split(',').map(Number));
    return (p: Wd.P, r: number) => pts.some(([x, y]) => Math.hypot(x - p.x, y - p.y) < r);
  };
  it('everything needed is reachable, and the boss only through the gate', () => {
    const shut = reach(false), open = reach(true);
    for (const p of [...Wd.SPARKS, ...Wd.FOES]) expect(shut(p, 14)).toBe(true);
    for (const l of Wd.LANTERNS) expect(shut(l, 22)).toBe(true);
    expect(shut(Wd.GRANNY, 30) && shut({ x: Wd.POEM.x + 44, y: Wd.POEM.y }, 28) && shut(Wd.TREE, 44) && shut(Wd.YARD_SPAWN, 8)).toBe(true);
    expect(shut(Wd.ARENA, 20)).toBe(false); expect(open(Wd.ARENA, 20)).toBe(true);
  });
  it('foes and boss start in free space', () => { for (const f of Wd.FOES) expect(Wd.blocked(f.x, f.y, 8, false)).toBe(false); expect(Wd.blocked(Wd.ARENA.x, Wd.ARENA.y - 40, 24, false)).toBe(false); });
  it('lantern puzzle', () => {
    const o = [2, 0, 3, 1]; let lit: number[] = [];
    for (const [i, i2] of o.entries()) { const r = Wd.light(o, lit, i2); lit = r.lit; expect(r.result).toBe(i === 3 ? 'solved' : 'ok'); }
    expect(Wd.light(o, [2, 0], 1)).toEqual({ lit: [], result: 'wrong' }); expect(Wd.light(o, [2], 2).result).toBe('same');
    for (let i = 0; i < 50; i++) expect([...Wd.newOrder()].sort()).toEqual([0, 1, 2, 3]);
  });
});
describe('pet', () => {
  it('locks actions while acting, pays XP at the end, levels up', () => {
    const p = new Pet(false, day(1)); let up = 0; p.addEventListener('level', () => up++);
    expect(p.act('comer')).toBe(true); expect(p.act('comer')).toBe(false); expect(p.act('jugar')).toBe(false);
    for (let i = 0; i < 4; i++) p.tick(1, day(1)); expect(p.d.xp).toBe(10); p.gainXp(95); expect(p.d.nivel).toBe(2); expect(p.d.xp).toBe(5); expect(up).toBe(1);
  });
  it('streaks, daily limit and pause', () => {
    const p = new Pet(false, day(1)); expect(p.d.streak).toBe(1); p.newDay(day(2)); expect(p.d.streak).toBe(2); p.newDay(day(5)); expect(p.d.streak).toBe(1);
    p.paused = true; p.tick(1, day(5)); expect(p.d.left).toBe(600); p.paused = false; p.act('comer'); p.d.left = 0.5; p.tick(1, day(5)); expect(p.spent).toBe(true); expect(p.act('comer')).toBe(false); p.tick(1, day(6)); expect(p.spent).toBe(false);
  });
  it('neglect ends and restart recovers', () => { const p = new Pet(false, day(1)); for (let i = 0; i < 400 && !p.gone; i++) p.tick(1, day(1)); expect(p.gone).toBe(true); expect(p.d.losses).toBe(1); p.restart(); expect(p.gone).toBe(false); });
  it('save codes round-trip, accept Flutter codes and reject junk', () => {
    const p = new Pet(false), q = new Pet(false); p.d.nivel = 7; p.d.xp = 33; expect(q.importCode(p.exportCode())).toBe(true); expect([q.d.nivel, q.d.xp]).toEqual([7, 33]);
    expect(q.importCode(btoa('{"hambre":80.0,"felicidad":61.5,"energia":40.0,"salud":90.0,"nivel":12,"xp":20,"xpParaSiguienteNivel":150}'))).toBe(true); expect(q.d.nivel).toBe(12);
    expect(q.importCode('hola')).toBe(false); expect(q.importCode(btoa('{"nivel":1e9}'))).toBe(false);
  });
});
describe('gifts', () => {
  it('groups, gravity and column collapse', () => {
    const b = Array(63).fill(0); b[56] = 1; b[49] = 1; b[42] = 2; b[57] = 1; b[58] = 3; expect(K.group(b, 56).sort()).toEqual([49, 56, 57]);
    const r = K.clear(b, K.group(b, 56)); expect(r.board[56]).toBe(2); expect(r.from[56]).toBe(2); expect(r.board[57]).toBe(3); expect(K.anyMove(r.board)).toBe(false);
  });
});
describe('music', () => { for (const [n, t] of Object.entries(_tracks)) it(`${n}: every part fills its loop`, () => { for (const p of t.parts) expect(p.n.trim().split(/\s+/).reduce((s, x) => s + +x.split(':')[1], 0), p.v).toBeCloseTo(t.bars * t.beats); }); });
