import { audio } from '../core/audio';
import { FROG_LEVEL } from '../core/pet';
import { load, save } from '../core/save';
import { backdrop } from '../core/scene';
import { $, buzz, fit, icon, loop, modal } from '../core/ui';
import { ball, box, ell, sparkle, type G } from '../adventure/art';
import type { Screen } from '../screens/screens';
import * as K from './gifts-logic';

export const frame = (goal: string) => `<canvas class="bg"></canvas><main class="play"><header><button class="round" aria-label="Salir">${icon('back')}</button><div class="score"><b>0</b><small>${goal}</small></div><div class="side"></div></header><canvas class="field" aria-label="Zona de juego"></canvas></main>`;
export function result(title: string, score: number, xp: number, key: string, again: () => void, out: () => void) {
  const best = Math.max(score, load(key, 0)), rec = score > load(key, 0); save(key, best);
  const m = modal(`<h2>${title}</h2><p class="big">${score} puntos</p><p>${rec ? '¡Nuevo récord!' : `Tu récord: ${best}`} · +${xp} XP</p><button class="btn big a">Otra vez</button><button class="btn ghost b">Salir</button>`);
  $(m.el, '.a').onclick = () => { audio.fx('tap'); m.close(); again(); }; $(m.el, '.b').onclick = () => { audio.fx('back'); m.close(); out(); };
}

/** Port of the original frog game: same spawn table, speeds and rewards. */
export const frogs: Screen = (root, pet, go) => {
  root.innerHTML = frame('puntos'); const off = backdrop($(root, '.bg'), 0.8), cv = $<HTMLCanvasElement>(root, '.field'), g = cv.getContext('2d')!, side = $(root, '.side'), pic = new Image(); pic.src = 'img/cute_frog.webp';
  const lv = Math.min(7, Math.floor((pet.d.nivel - FROG_LEVEL) / 3) + 1), c = [[0.48, 1, 0, 0, 5, 3, 4], [0.6, 1, 0, 0, 5, 3, 3.5], [0.72, 2, 0, 0, 8, 3, 3], [0.84, 2, 1, 0, 8, 3, 2.8], [0.96, 3, 1, 0, 12, 3, 2.5], [1.08, 3, 1, 1, 12, 3, 2.2], [1.2, 4, 1, 1, 20, 2, 2]][lv - 1];
  interface F { x: number; y: number; v: number; k: 0 | 1 | 2; w: number } let list: F[], pops: { x: number; y: number; t: number; s: string; c: string }[], score = 0, xp = 0, lives = 0, got = 0, left = 60, spawn = 0, ready = 3, end = false, done = false;
  const start = () => { list = []; pops = []; score = xp = got = 0; lives = c[5]; left = 60; spawn = 0.2; ready = 3; end = false; }; start();
  const finish = () => { if (end) return; end = true; void audio.sample('celebrar'); pet.gainXp(xp, 10); result(lives > 0 ? '¡Tiempo!' : '¡Se escaparon!', score, xp, 'bestFrogs', start, () => go('arcade')); };
  const lose = () => { lives--; buzz(80); audio.fx('bad'); if (lives <= 0) finish(); };
  const L = loop((dt, t) => {
    if (document.hidden) return; const { w, h, d } = fit(cv); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const R = Math.max(34, Math.min(46, w * 0.1));
    if (ready > 0) { const n = Math.ceil(ready); ready -= dt; if (Math.ceil(ready) !== n) audio.fx(ready > 0 ? 'tap' : 'solve'); g.fillStyle = '#fff'; g.font = `800 ${90 + (ready % 1) * 40}px "Baloo 2 Variable"`; g.textAlign = 'center'; g.fillText(String(Math.max(1, Math.ceil(ready))), w / 2, h / 2); }
    else if (!end) {
      left -= dt; spawn -= dt; if (spawn <= 0 && list.length < c[1]) { spawn = c[6]; const k = c[3] && Math.random() < 0.2 ? 2 : c[2] && Math.random() < 0.15 ? 1 : 0; list.push({ x: 0.1 + Math.random() * 0.8, y: -0.1, v: ((c[0] + Math.floor(got / 10) * 0.5 + Math.random() * 0.5) / 100) * 62.5, k, w: Math.random() * 6 }); }
      for (const f of list) f.y += f.v * dt; for (const f of list.filter((q) => q.y > 1.1)) if (!f.k) lose(); list = list.filter((q) => q.y <= 1.1); if (left <= 0) finish();
    }
    for (const f of list) { const x = f.x * w + Math.sin(t * 2 + f.w) * 10, y = f.y * h, a = Math.sin(t * 5 + f.w) * 0.12; if (f.k === 1) { ell(g, x, y, R * 1.35, R * 1.35, 'rgba(255,214,100,.4)'); sparkle(g, x + R, y - R, 11, '#fff3bf', t * 2); } g.save(); g.translate(x, y); g.rotate(a); if (f.k === 2) g.filter = 'hue-rotate(190deg) saturate(.7) brightness(.75)'; if (pic.complete) g.drawImage(pic, -R, -R, R * 2, R * 2); g.restore(); if (f.k === 2) { g.strokeStyle = '#ff7b87'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(x - 9 * s, y - R - 14); g.lineTo(x + 9 * s, y - R + 4); } g.stroke(); } }
    pops = pops.filter((p) => (p.t += dt) < 0.8); for (const p of pops) { g.globalAlpha = 1 - p.t / 0.8; g.fillStyle = p.c; g.font = '800 26px "Baloo 2 Variable"'; g.textAlign = 'center'; g.fillText(p.s, p.x, p.y - p.t * 50); for (let i = 0; i < 6; i++) sparkle(g, p.x + Math.cos(i) * p.t * 90, p.y + Math.sin(i * 1.05) * p.t * 90, 7, p.c, p.t * 6); g.globalAlpha = 1; }
    $(root, '.score b').textContent = String(score); const s = `${Math.max(0, Math.ceil(left))} s · ${'♥'.repeat(Math.max(0, lives))}`; if (side.textContent !== s) side.textContent = s;
  });
  cv.onpointerdown = (e) => { if (end || ready > 0) return; const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, f = list.filter((q) => Math.hypot(q.x * b.width - x, q.y * b.height - y) < 62).sort((p, q) => q.y - p.y)[0]; if (!f) return; list.splice(list.indexOf(f), 1); if (f.k === 2) { pops.push({ x, y, t: 0, s: '¡No!', c: '#ff7b87' }); return lose(); } got++; const m = f.k ? 2 : 1; score += 10 * m; xp += c[4] * m; void audio.sample('jugar'); audio.fx('pop'); buzz(15); pops.push({ x, y, t: 0, s: `+${10 * m}`, c: f.k ? '#ffd35c' : '#c9f7d2' }); };
  $(root, '.round').onclick = () => { if (done) return; done = true; if (!end) { end = true; if (xp) pet.gainXp(xp, 10); } audio.fx('back'); go('arcade'); };
  return () => { end = true; L.stop(); off(); };
};

const GC = [['#ff98a2', '#d4475f', '#fff0d0'], ['#8fd6b4', '#2f8f78', '#ffe08a'], ['#9fc4ff', '#4d6fd0', '#ffffff'], ['#ffdf8c', '#e39a3a', '#c9506a']];
export function gift(g: G, x: number, y: number, s: number, c: number, t: number, hot: boolean) {
  if (c === 5) { ell(g, x, y, s * 0.6, s * 0.6, 'rgba(255,220,120,.35)'); sparkle(g, x, y, s * 0.52, '#ffc94f', t); sparkle(g, x, y, s * 0.4, '#fff6d6', -t); return; }
  const [a, b, r] = GC[c - 1], k = s * 0.45; if (hot) box(g, x - k - 3, y - k - 3, k * 2 + 6, k * 2 + 6, s * 0.24, '#fff'); box(g, x - k, y - k, k * 2, k * 2, s * 0.2, ball(g, x, y, s * 0.7, a, b)); box(g, x - s * 0.07, y - k, s * 0.14, k * 2, 0, r); box(g, x - k, y - s * 0.07, k * 2, s * 0.14, 0, r); g.fillStyle = r;
  if (c === 1) { for (const m of [-1, 1]) ell(g, x + m * s * 0.13, y - s * 0.1, s * 0.15, s * 0.09, r, m * -0.6); } else if (c === 2) ell(g, x, y, s * 0.15, s * 0.15, r); else if (c === 3) sparkle(g, x, y, s * 0.25, r); else box(g, x - s * 0.13, y - s * 0.13, s * 0.26, s * 0.26, s * 0.05, r);
}
export const gifts: Screen = (root, pet, go) => {
  root.innerHTML = frame('puntos'); const off = backdrop($(root, '.bg'), 0.8), cv = $<HTMLCanvasElement>(root, '.field'), g = cv.getContext('2d')!, side = $(root, '.side');
  let b: K.Board, drop: number[], score = 0, round = 1, fall = 0, hot: number[] = [], bits: { x: number; y: number; vx: number; vy: number; t: number; c: string }[] = [], end = false, next = 0, left = false, geo = { s: 1, x: 0, y: 0 };
  const deal = () => { do b = K.make(round < 3 ? 3 : 4); while (!K.anyMove(b)); drop = b.map(() => K.ROWS); fall = 1; hot = []; }; const start = () => { score = 0; round = 1; end = false; next = 0; deal(); }; start();
  const finish = () => { end = true; const xp = Math.max(5, Math.min(120, Math.floor(score / 40))); void audio.sample('celebrar'); pet.gainXp(xp, 10); result('¡Taller cerrado!', score, xp, 'bestGifts', start, () => go('arcade')); };
  const tap = (i: number) => {
    if (end || next || fall > 0.35 || !b[i]) return; if (!K.playable(b, i)) { audio.fx('bad'); return; } const cells = K.group(b, i); score += K.points(cells.length); audio.fx('gift'); if (cells.length > 5) audio.fx('spark'); buzz(15);
    for (const k of cells) for (let n = 0; n < 5; n++) bits.push({ x: geo.x + ((k % K.COLS) + 0.5) * geo.s, y: geo.y + (Math.floor(k / K.COLS) + 0.5) * geo.s, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 230, t: 0, c: b[k] === 5 ? '#ffd35c' : GC[b[k] - 1][n % 2 ? 0 : 2] });
    const r = K.clear(b, cells); b = r.board; drop = r.from; fall = 1; hot = []; if (!K.anyMove(b)) next = 1.1;
  };
  const L = loop((dt, t) => {
    const { w, h, d } = fit(cv), s = Math.min(w / K.COLS, h / K.ROWS, 74); geo = { s, x: (w - s * K.COLS) / 2, y: (h - s * K.ROWS) / 2 }; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); box(g, geo.x - 6, geo.y - 6, s * K.COLS + 12, s * K.ROWS + 12, 18, 'rgba(30,42,98,.72)'); fall = Math.max(0, fall - dt * 3.2);
    g.save(); g.beginPath(); g.roundRect(geo.x - 6, geo.y - 6, s * K.COLS + 12, s * K.ROWS + 12, 18); g.clip(); b.forEach((c, i) => { if (c) gift(g, geo.x + ((i % K.COLS) + 0.5) * s, geo.y + (Math.floor(i / K.COLS) + 0.5 - drop[i] * fall ** 2) * s, s, c, t, hot.includes(i)); }); g.restore();
    bits = bits.filter((p) => (p.t += dt) < 0.7); for (const p of bits) { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - p.t / 0.7; sparkle(g, p.x, p.y, 7, p.c, p.t * 8); } g.globalAlpha = 1;
    if (next && !end && (next -= dt) <= 0) { next = 0; const rest = b.filter(Boolean).length; if (rest <= 8 && round < 6) { score += (9 - rest) * 50; round++; audio.fx('solve'); deal(); } else finish(); }
    $(root, '.score b').textContent = String(score); const x = `Mesa ${round} · quedan ${b.filter(Boolean).length}`; if (side.textContent !== x) side.textContent = x;
  });
  const at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - geo.x) / geo.s), y = Math.floor((e.clientY - r.top - geo.y) / geo.s); return x >= 0 && y >= 0 && x < K.COLS && y < K.ROWS ? y * K.COLS + x : -1; };
  cv.onpointerdown = (e) => { const i = at(e); if (i >= 0) tap(i); }; cv.onpointermove = (e) => { if (e.pointerType !== 'mouse') return; const i = at(e); hot = i >= 0 && b[i] && K.playable(b, i) ? K.group(b, i) : []; }; cv.onpointerleave = () => (hot = []);
  $(root, '.score small').textContent = 'deja 8 o menos para otra mesa';
  $(root, '.round').onclick = () => { if (left) return; left = true; if (!end) { end = true; if (score) pet.gainXp(Math.max(5, Math.min(120, Math.floor(score / 40))), 10); } audio.fx('back'); go('arcade'); };
  if (import.meta.env.DEV) (window as any).__gifts = { tap, get b() { return b; }, K };
  return () => { end = true; L.stop(); off(); };
};
