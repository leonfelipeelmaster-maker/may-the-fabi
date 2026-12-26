import { ball, box, ell, hero, poly, sparkle, type G } from '../adventure/art';
import { audio } from '../core/audio';
import { backdrop } from '../core/scene';
import { $, buzz, fit, loop } from '../core/ui';
import type { Screen } from '../screens/screens';
import * as B from './bricks-logic';
import { frame, gift, result } from './games';
import * as S from './sled-logic';

interface Bit { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number; c: string; star: boolean }
const line = (g: G, c: string, w: number, f: () => void) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); f(); g.stroke(); };
/** Little particle bag shared by both games. */
function sparks() {
  let list: Bit[] = [];
  return {
    burst(x: number, y: number, n: number, p: number, cs: string[], r = 1, star = false) { for (let i = 0; i < n && list.length < 260; i++) { const a = Math.random() * 6.283, v = p * (0.3 + Math.random() * 0.7); list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.4 + Math.random() * 0.5, r: r * (0.6 + Math.random() * 0.8), c: cs[i % cs.length], star }); } },
    draw(g: G, dt: number, fall: number) { list = list.filter((b) => (b.t += dt) < b.life); for (const b of list) { b.vy += fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = 1 - b.t / b.life; if (b.star) sparkle(g, b.x, b.y, b.r * 1.7, b.c, b.t * 7); else ell(g, b.x, b.y, b.r, b.r, b.c); } g.globalAlpha = 1; },
  };
}
const ICE = ['#e9fbff', '#a9dcf8', '#6db2e6'], ICE2 = ['#d5e2ff', '#8ea9ee', '#5a74cc'];

function brick(g: G, k: B.Brick, t: number) {
  const { x, y } = k, w = B.BW - 0.7, h = B.BH - 0.7, [a, b, c] = k.max > 1 ? ICE2 : ICE; box(g, x + 0.35, y + 0.9, w, h, 1.7, c); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, a); q.addColorStop(1, b); box(g, x + 0.35, y + 0.35, w, h - 0.7, 1.7, q);
  if (k.gift) { const X = x + B.BW / 2, Y = y + B.BH / 2; box(g, X - 2.3, Y - 1.6, 4.6, 3.8, 0.7, '#e25570'); box(g, X - 0.5, Y - 1.6, 1, 3.8, 0, '#ffe08a'); for (const m of [-1, 1]) ell(g, X + m * 1.1, Y - 2, 1.1, 0.7, '#ffe08a', m * 0.5); g.globalAlpha = 0.28 + Math.sin(t * 3 + x) * 0.1; box(g, x + 0.35, y + 0.35, w, h - 0.7, 1.7, '#dff6ff'); g.globalAlpha = 1; }
  line(g, 'rgba(255,255,255,.85)', 0.7, () => { g.moveTo(x + 2, y + 1.7); g.lineTo(x + 4.6, y + 1.7); });
  if (k.hp < k.max) line(g, '#f4f8ff', 0.55, () => { g.moveTo(x + 4.4, y + 0.6); g.lineTo(x + 5.6, y + 2.9); g.lineTo(x + 4.6, y + 4.4); g.lineTo(x + 6, y + 6.4); g.moveTo(x + 5.6, y + 2.9); g.lineTo(x + 8.2, y + 3.7); g.moveTo(x + 4.6, y + 4.4); g.lineTo(x + 2.2, y + 5.2); });
}
/** Fabi holding a snowy board above her head. */
function fabi(g: G, x: number, half: number, walk: number, t: number, hurt: boolean, bump: number) {
  const y = B.BOARD_Y + bump, H = 0.44; g.save(); g.translate(x, 149.5); g.scale(H, H); hero(g, 0, 0, { dx: 0, dy: 1, walk, swing: 0, t, lit: true, hurt, portrait: true }); g.restore();
  for (const m of [-1, 1]) { line(g, '#e9743f', 1.5, () => { g.moveTo(x + m * 1.7, 143); g.quadraticCurveTo(x + m * 6.5, 141, x + m * 6, y + 4); }); ell(g, x + m * 6, y + 3.6, 0.9, 0.9, '#f2be97'); }
  box(g, x - half, y + 0.7, half * 2, 3, 1.5, '#8a5638'); box(g, x - half, y, half * 2, 2.7, 1.35, '#c98a52'); box(g, x - half + 0.6, y - 0.5, half * 2 - 1.2, 1.5, 0.75, '#ffffff'); for (const m of [-1, 1]) box(g, x + m * (half - 2.6) - 0.9, y - 0.2, 1.8, 3.4, 0.6, '#d8506a');
}
function power(g: G, d: B.Drop, t: number) {
  const y = d.y + Math.sin(t * 6 + d.x) * 0.5; ell(g, d.x, y, 4.4, 4.4, d.k === 'life' ? '#ffd0da' : d.k === 'ball' ? '#d6eeff' : '#ffe9b8'); ell(g, d.x, y, 3.7, 3.7, '#fff');
  if (d.k === 'life') { g.fillStyle = '#e8556f'; g.beginPath(); g.moveTo(d.x, y + 2.1); g.bezierCurveTo(d.x - 4, y - 0.6, d.x - 1.7, y - 3.2, d.x, y - 0.9); g.bezierCurveTo(d.x + 1.7, y - 3.2, d.x + 4, y - 0.6, d.x, y + 2.1); g.fill(); }
  else if (d.k === 'ball') for (const [a, b] of [[-1.3, 0.8], [1.3, 0.8], [0, -1.2]]) ell(g, d.x + a, y + b, 1.15, 1.15, '#6db2e6');
  else line(g, '#c97a2e', 0.9, () => { g.moveTo(d.x - 2.4, y); g.lineTo(d.x + 2.4, y); g.moveTo(d.x - 1.3, y - 1.2); g.lineTo(d.x - 2.5, y); g.lineTo(d.x - 1.3, y + 1.2); g.moveTo(d.x + 1.3, y - 1.2); g.lineTo(d.x + 2.5, y); g.lineTo(d.x + 1.3, y + 1.2); });
}

export const bricks: Screen = (root, pet, go) => {
  audio.play('world'); root.innerHTML = frame('puntos'); const off = backdrop($(root, '.bg'), 0.8), cv = $<HTMLCanvasElement>(root, '.field'), g = cv.getContext('2d')!, side = $(root, '.side'), fx = sparks(), keys = new Set<string>();
  let s = B.create(), geo = { k: 1, x: 0, y: 0 }, walk = 0, sad = 0, bump = 0, shake = 0, banner = 2, last = 0, end = false, left = false, trail: { x: number; y: number; t: number }[] = [], sound = 0;
  const xp = () => Math.max(5, Math.min(120, Math.floor(s.score / 30))), start = () => { s = B.create(); end = false; banner = 2; trail = []; };
  const finish = (title: string) => { if (end) return; end = true; void audio.sample('celebrar'); pet.gainXp(xp(), 10); result(title, s.score, xp(), 'bestBricks', start, () => go('arcade')); };
  const L = loop((dt, t) => {
    const { w, h, d } = fit(cv); if (!w || !h) return; const k = Math.min(w / B.W, h / B.H); geo = { k, x: (w - B.W * k) / 2, y: (h - B.H * k) / 2 }; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const dir = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0); if (dir && !end) B.aim(s, s.x + dir * 95 * dt); walk += Math.min(3, Math.abs(s.x - last) * 0.35); last = s.x; sad = Math.max(0, sad - dt); bump = Math.max(0, bump - dt * 9); shake = Math.max(0, shake - dt * 9); banner = Math.max(0, banner - dt); sound -= dt;
    for (const e of end ? [] : B.step(s, dt)) {
      if (e.t === 'hit') { if (sound <= 0) audio.fx('clang'); sound = 0.05; fx.burst(e.x, e.y, 5, 30, ['#fff', '#bfe4fb'], 0.7); }
      else if (e.t === 'break') { if (sound <= 0) audio.fx(e.gift ? 'gift' : 'pop'); sound = 0.05; buzz(8); shake = Math.min(1.2, shake + 0.4); fx.burst(e.x, e.y, 11, 48, ['#ffffff', '#a9dcf8', '#6db2e6'], 1); if (e.gift) fx.burst(e.x, e.y, 7, 40, ['#ffd35c', '#fff3bf'], 1.3, true); }
      else if (e.t === 'board') { audio.fx('step'); bump = 1.3; fx.burst(e.x, B.BOARD_Y, 5, 24, ['#fff', '#e4edff'], 0.7); } else if (e.t === 'power') { audio.fx(e.k === 'life' ? 'heal' : 'spark'); fx.burst(e.x, e.y, 14, 45, ['#ffd35c', '#fff', '#ff9fb2'], 1.4, true); buzz(20); }
      else if (e.t === 'lose') { audio.fx('hurt'); buzz(90); sad = 1.2; trail = []; } else if (e.t === 'level') { audio.fx('solve'); banner = 2; trail = []; fx.burst(50, 60, 60, 90, ['#ffd35c', '#ff7b95', '#79e6ae', '#7cc4ff'], 1.6, true); } else if (e.t === 'win') { audio.fx('win'); fx.burst(50, 60, 80, 100, ['#ffd35c', '#fff', '#ff7b95'], 1.8, true); finish('¡Hielo derretido!'); } else if (e.t === 'over') { audio.fx('down'); finish('¡Se acabó la nieve!'); }
    }
    g.save(); g.translate(geo.x + (Math.random() - 0.5) * shake * 2, geo.y); g.scale(k, k); box(g, -1, -1, B.W + 2, B.H + 2, 5, 'rgba(24,34,88,.74)'); g.beginPath(); g.roundRect(-1, -1, B.W + 2, B.H + 2, 5); g.clip(); const q = g.createLinearGradient(0, 105, 0, B.H); q.addColorStop(0, 'rgba(190,210,255,0)'); q.addColorStop(1, 'rgba(190,210,255,.4)'); g.fillStyle = q; g.fillRect(-1, 105, B.W + 2, 47); ell(g, 50, 153, 70, 6, '#eef3ff');
    for (const b of s.bricks) brick(g, b, t); for (const p of s.drops) power(g, p, t);
    trail = trail.filter((p) => (p.t += dt) < 0.22); for (const p of trail) ell(g, p.x, p.y, B.R * (1 - p.t / 0.22) * 0.9, B.R * (1 - p.t / 0.22) * 0.9, 'rgba(214,234,255,.4)');
    fabi(g, s.x, B.half(s), walk, t, sad > 0, bump); for (const b of s.balls) { if (!b.held) trail.push({ x: b.x, y: b.y, t: 0 }); ell(g, b.x, b.y, B.R, B.R, ball(g, b.x, b.y, B.R, '#ffffff', '#b5c9f2')); line(g, 'rgba(130,155,210,.6)', 0.35, () => g.arc(b.x, b.y, B.R * 0.55, t * 6, t * 6 + 1.8)); }
    fx.draw(g, dt, 70); g.textAlign = 'center'; g.fillStyle = '#fff'; if (banner > 0 && !end) { g.globalAlpha = Math.min(1, banner * 2); g.font = '800 11px "Baloo 2 Variable"'; g.fillText(`Figura ${s.level + 1} de ${B.LEVELS.length}`, 50, 98); } g.globalAlpha = 1; if (!end && s.balls.some((b) => b.held)) { g.font = '700 6px "Baloo 2 Variable"'; g.globalAlpha = 0.75 + Math.sin(t * 5) * 0.25; g.fillText('Toca para lanzar la bola de nieve', 50, 112); g.globalAlpha = 1; } g.restore();
    const n = String(s.score), el = $(root, '.score b'); if (el.textContent !== n) el.textContent = n; const x = `Figura ${s.level + 1} · ${'♥'.repeat(s.lives)}`; if (side.textContent !== x) side.textContent = x;
  });
  const at = (e: PointerEvent) => { if (!end) B.aim(s, (e.clientX - cv.getBoundingClientRect().left - geo.x) / geo.k); }, fire = () => { if (!end && s.balls.some((b) => b.held)) { B.launch(s); audio.fx('shoot'); } };
  // touch: press, slide into place and lift to launch; mouse: click
  cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); at(e); if (e.pointerType === 'mouse') fire(); }; cv.onpointermove = (e) => { if (e.pointerType === 'mouse' || e.buttons) at(e); }; cv.onpointerup = (e) => { if (e.pointerType !== 'mouse') fire(); };
  const down = (e: KeyboardEvent) => { if (document.querySelector('.modal')) return; const n = e.key.length === 1 ? e.key.toLowerCase() : e.key; if ((n === ' ' || n === 'ArrowUp') && !(e.target as Element).closest?.('button')) { e.preventDefault(); fire(); } keys.add(n); }, up = (e: KeyboardEvent) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key), blur = () => keys.clear(); addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur);
  $(root, '.score small').textContent = 'libera los regalos';
  $(root, '.round').onclick = () => { if (left) return; left = true; if (!end) { end = true; if (s.score) pet.gainXp(xp(), 10); } audio.fx('back'); go('arcade'); };
  if (import.meta.env.DEV) (window as any).__bricks = { get s() { return s; }, B };
  return () => { end = true; L.stop(); off(); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur); };
};

/** Wooden sled that carries the stacked gifts. */
function sledge(g: G, x: number, y: number, w: number, s: number) {
  line(g, '#ffcf55', s * 0.17, () => { g.moveTo(x - s * 0.2, y + s * 0.95); g.lineTo(x + w - s * 0.2, y + s * 0.95); g.bezierCurveTo(x + w + s * 0.75, y + s * 0.95, x + w + s * 0.75, y + s * 0.1, x + w + s * 0.25, y + s * 0.22); }); for (const u of [0.15, 0.5, 0.85]) box(g, x + w * u - s * 0.09, y + s * 0.3, s * 0.18, s * 0.65, s * 0.05, '#a8623a');
  box(g, x - s * 0.22, y + s * 0.06, w + s * 0.44, s * 0.44, s * 0.2, '#a32c49'); box(g, x - s * 0.22, y, w + s * 0.44, s * 0.38, s * 0.19, '#d8506a'); box(g, x, y + s * 0.07, w, s * 0.08, s * 0.04, 'rgba(255,255,255,.45)');
}
export const sled: Screen = (root, pet, go) => {
  audio.play('world'); root.innerHTML = frame('puntos'); const key = (k: string, l: string, p: string) => `<button data-k="${k}" aria-label="${l}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></button>`;
  $(root, 'main').insertAdjacentHTML('beforeend', `<div class="keys4">${key('l', 'Izquierda', 'M15 5l-7 7 7 7')}${key('t', 'Girar', 'M19 12a7 7 0 11-2.200-5.100M19 3v5h-5')}${key('d', 'Soltar', 'M12 4v11M7 11l5 5 5-5M5 20h14')}${key('r', 'Derecha', 'M9 5l7 7-7 7')}</div>`);
  const off = backdrop($(root, '.bg'), 0.8), cv = $<HTMLCanvasElement>(root, '.field'), g = cv.getContext('2d')!, side = $(root, '.side'), fx = sparks(), face = ['feliz_1', 'jugando_2', 'triste_1'].map((n) => Object.assign(new Image(), { src: `img/${n}.webp` }));
  let s = S.create(), geo = { s: 1, x: 0, y: 0 }, vx = 0, joy = 0, ship: { t: number; full: number[]; before: number[] } | null = null, land: { cells: number[]; t: number } | null = null, end = false, left = false, fast = false, trip = 1, banner = 0, drag: { x: number; y: number; col: number; at: number; moved: boolean; id: number } | null = null; const reps: Record<string, number> = {};
  const xp = () => Math.max(5, Math.min(120, s.rows * 6 + Math.floor(s.pieces / 4))), start = () => { s = S.create(); end = false; ship = land = null; trip = 1; banner = 0; vx = s.x; fast = false; drag = null; }; vx = s.x;
  const finish = () => { if (end) return; end = true; void audio.sample('celebrar'); pet.gainXp(xp(), 10); result('¡Trineo lleno!', s.score, xp(), 'bestSled', start, () => go('arcade')); };
  const locked = (l: S.Locked | null) => {
    if (!l) return; vx = s.x; fast = false; drag = null; land = { cells: l.full.length || l.blast.length ? [] : l.cells, t: 0 }; audio.fx('step'); buzz(12);
    if (l.blast.length) { audio.fx('spark'); joy = 1; for (const i of l.blast) fx.burst(geo.x + ((i % S.COLS) + 0.5) * geo.s, geo.y + (Math.floor(i / S.COLS) + 0.5) * geo.s, 5, geo.s * 5, ['#ffd35c', '#fff3bf'], geo.s * 0.16, true); }
    if (l.full.length) { ship = { t: 0, full: l.full, before: l.before.map((c, i) => (l.blast.includes(i) ? 0 : c)) }; joy = 1.6; audio.fx(l.full.length > 1 ? 'solve' : 'gift'); audio.fx('whoosh'); buzz([20, 30, 40]); if (S.trip(s) > trip) { trip = S.trip(s); banner = 2; } }
    if (s.over) { audio.fx('down'); setTimeout(() => { if (!left && s.over) finish(); }, 700); }
  };
  const act = (k: string) => { if (end || ship || s.over) return; if (k === 'l' || k === 'r') { if (S.move(s, k === 'l' ? -1 : 1)) audio.fx('tap'); } else if (k === 't') { if (S.rotate(s)) { audio.fx('talk'); vx = s.x; } } else { const x = s.x, y0 = s.y, [w] = S.size(s.cur), l = S.drop(s); audio.fx('swing'); if (l) for (let i = y0; i < Math.floor(l.cells[0] / S.COLS || 0); i++) fx.burst(geo.x + (x + w / 2) * geo.s, geo.y + i * geo.s, 1, 20, ['#fff'], geo.s * 0.08); locked(l); } };
  const L = loop((dt, t) => {
    const { w, h, d } = fit(cv); if (!w || !h) return; const z = Math.min((w - 12) / (S.COLS + 0.9), h / (S.ROWS + 3.6), 60); geo = { s: z, x: (w - z * S.COLS) / 2, y: (h - z * (S.ROWS + 3.6)) / 2 + z * 2.4 }; const W = z * S.COLS, H = z * S.ROWS; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); joy = Math.max(0, joy - dt); banner = Math.max(0, banner - dt);
    for (const k of Object.keys(reps)) if ((reps[k] -= dt) <= 0) { reps[k] = 0.075; act(k); } if (ship && (ship.t += dt) > 0.45) { ship = null; vx = s.x; } if (land && (land.t += dt) > 0.25) land = null; if (!ship && !end) locked(S.step(s, dt, fast)); vx += (s.x - vx) * Math.min(1, dt * 26);
    // Grogu watches from the top and shows the next bundle
    const im = face[s.over ? 2 : joy > 0 ? 1 : 0], gs = z * 3.5; if (im.complete) g.drawImage(im, geo.x - z * 0.3, geo.y - gs * 0.755 - 2 - Math.abs(Math.sin(t * 10)) * (joy > 0 ? z * 0.25 : 0), gs, gs); const bx = geo.x + z * 3.5, bw = W - z * 3.5; box(g, bx, geo.y - z * 2.15, bw, z * 1.85, z * 0.4, '#fffaf5'); poly(g, [bx + 2, geo.y - z * 1.5, bx - z * 0.35, geo.y - z * 1.15, bx + 2, geo.y - z * 0.95], '#fffaf5');
    g.fillStyle = '#2b2b55'; g.textAlign = 'left'; g.font = `700 ${Math.max(14, z * 0.46)}px "Baloo 2 Variable"`; if (z >= 26) g.fillText('Sigue', bx + z * 0.4, geo.y - z * 1.07); const [nw, nh] = S.size(s.next), ns = z * Math.min(0.66, 1.6 / nh); for (const [a, b] of s.next.cells) gift(g, bx + bw * (z < 26 ? 0.5 : 0.7) + (a - (nw - 1) / 2) * ns, geo.y - z * 1.22 + (b - (nh - 1) / 2) * ns, ns, s.next.c, t, false);
    box(g, geo.x - 4, geo.y - 4, W + 8, H + 6, z * 0.3, 'rgba(24,34,88,.78)'); for (let i = 0; i < S.COLS; i += 2) box(g, geo.x + i * z, geo.y, z, H, 0, 'rgba(255,255,255,.045)'); sledge(g, geo.x, geo.y + H + 1, W, z);
    g.save(); g.beginPath(); g.rect(geo.x - 4, geo.y - 4, W + z * 3, H + 6); g.clip(); const cell = (x: number, y: number, c: number, size = z) => gift(g, geo.x + (x + 0.5) * z, geo.y + (y + 0.5) * z, size, c, t, false);
    if (ship) { const u = ship.t / 0.45; ship.before.forEach((c, i) => { if (!c) return; const x = i % S.COLS, y = Math.floor(i / S.COLS); if (!ship!.full.includes(y)) { const fall = ship!.full.filter((r) => r > y).length; cell(x, y + fall * Math.max(0, u * 2.2 - 1.2) ** 2, c); } else { const v = Math.max(0, u * 1.5 - (S.COLS - x) * 0.05); g.globalAlpha = Math.max(0, 1 - v * 0.9); cell(x + v * v * 9, y - v * 0.5, c); g.globalAlpha = 1; if (Math.random() < 0.12) fx.burst(geo.x + (x + v * v * 9) * z, geo.y + (y + 0.5) * z, 1, z * 2, ['#ffd35c', '#fff'], z * 0.14, true); } }); }
    else {
      s.board.forEach((c, i) => { if (!c) return; const pop = land?.cells.includes(i) ? 1 + Math.sin((land.t / 0.25) * Math.PI) * 0.1 : 1; g.globalAlpha = s.over ? 0.6 : 1; cell(i % S.COLS, Math.floor(i / S.COLS), c, z * pop); }); g.globalAlpha = 1;
      if (!s.over) { const y = S.landing(s); for (const [a, b] of s.cur.cells) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.roundRect(geo.x + (s.x + a) * z + 3, geo.y + (y + b) * z + 3, z - 6, z - 6, z * 0.2); g.stroke(); } g.setLineDash([]); const off2 = S.fits(s.board, s.cur, s.x, s.y + 1) ? s.acc / S.pace(s) : 0; for (const [a, b] of s.cur.cells) cell(vx + a, s.y + b + Math.min(1, off2), s.cur.c); }
    }
    g.restore(); fx.draw(g, dt, z * 9); if (banner > 0 && !end) { g.globalAlpha = Math.min(1, banner * 2); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `800 ${z * 1.15}px "Baloo 2 Variable"`; g.shadowColor = '#1c2a5a'; g.shadowBlur = 12; g.fillText(`¡Viaje ${trip}!`, geo.x + W / 2, geo.y + H * 0.3); g.shadowBlur = 0; g.globalAlpha = 1; }
    const n = String(s.score), el = $(root, '.score b'); if (el.textContent !== n) el.textContent = n; const x = `Viaje ${S.trip(s)} · ${s.rows} ${s.rows === 1 ? 'fila' : 'filas'}`; if (side.textContent !== x) side.textContent = x;
  });
  // gestures: slide to move, tap to turn, flick down to drop
  cv.onpointerdown = (e) => { if (end) return; cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, col: s.x, at: performance.now(), moved: false, id: e.pointerId }; };
  cv.onpointermove = (e) => { if (!drag || drag.id !== e.pointerId || ship) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 10) drag.moved = true; if (dy > geo.s * 1.6 && dy > Math.abs(dx) * 1.5) { drag = null; act('d'); return; } const to = drag.col + Math.round(dx / (geo.s * 0.85)); while (s.x !== to && S.move(s, Math.sign(to - s.x))) audio.fx('tap'); };
  cv.onpointerup = (e) => { if (drag && drag.id === e.pointerId && !drag.moved && performance.now() - drag.at < 400) act('t'); drag = null; }; cv.onpointercancel = () => (drag = null);
  const stop = () => { for (const k of Object.keys(reps)) delete reps[k]; };
  root.querySelectorAll<HTMLButtonElement>('.keys4 button').forEach((b) => { const k = b.dataset.k!; b.onpointerdown = (e) => { e.preventDefault(); act(k); if (k === 'l' || k === 'r') reps[k] = 0.26; }; b.onpointerup = b.onpointerleave = b.onpointercancel = stop; b.onclick = (e) => { if (!e.detail) act(k); }; });
  const map: Record<string, string> = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 't', w: 't', ' ': 'd' }, down = (e: KeyboardEvent) => { if (document.querySelector('.modal') || (e.target as Element).closest?.('button')) return; const n = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (n === 'ArrowDown' || n === 's') { fast = true; e.preventDefault(); return; } const k = map[n]; if (!k) return; e.preventDefault(); if (k === 'd' && e.repeat) return; act(k); }, up = (e: KeyboardEvent) => { if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') fast = false; }; addEventListener('keydown', down); addEventListener('keyup', up);
  $(root, '.score small').textContent = 'llena las filas';
  $(root, '.round').onclick = () => { if (left) return; left = true; if (!end) { end = true; if (s.pieces) pet.gainXp(xp(), 10); } audio.fx('back'); go('arcade'); };
  if (import.meta.env.DEV) (window as any).__sled = { get s() { return s; }, S, act };
  return () => { left = end = true; L.stop(); off(); removeEventListener('keydown', down); removeEventListener('keyup', up); };
};

/** Small pictures for the arcade cards. */
export function cardArt(cv: HTMLCanvasElement, n: string) {
  const g = cv.getContext('2d')!; cv.width = cv.height = 184; g.scale(1.84, 1.84); const q = g.createLinearGradient(0, 0, 0, 100); q.addColorStop(0, '#31498f'); q.addColorStop(1, '#9a90d6'); box(g, 2, 2, 96, 96, 26, q); g.beginPath(); g.roundRect(2, 2, 96, 96, 26); g.clip();
  if (n === 'bricks') { g.save(); g.translate(-8, -8); g.scale(1.75, 1.75); for (const [x, y, hp, gf] of [[6, 9, 1, 0], [16.4, 9, 1, 1], [26.8, 9, 2, 0], [37.2, 9, 1, 0], [47.6, 9, 1, 0], [11, 16.4, 2, 0], [21.4, 16.4, 1, 0], [42, 16.4, 1, 1]]) brick(g, { x, y, hp, max: hp, gift: !!gf }, 0); g.restore(); ell(g, 63, 47, 6, 6, ball(g, 63, 47, 6, '#fff', '#b5c9f2')); ell(g, 50, 104, 60, 12, '#eef3ff'); g.save(); g.translate(50 - 50 * 1.9, 97 - 149.5 * 1.9); g.scale(1.9, 1.9); fabi(g, 50, 13, 0, 1, false, 0); g.restore(); }
  else { ell(g, 50, 102, 62, 14, '#eef3ff'); const s = 17, x = 16, y = 78; sledge(g, x, y, s * 4, s); for (const [a, b, c] of [[0, 0, 1], [1, 0, 1], [0, 1, 1], [2, 0, 3], [3, 0, 3], [1, 1, 2], [2, 1, 2]]) gift(g, x + (a + 0.5) * s, y - (b + 0.5) * s, s, c, 0, false); for (const a of [2, 3]) gift(g, x + (a + 0.5) * s, y - 3.6 * s, s, 4, 0, false); sparkle(g, 22, 22, 7, '#ffe48a'); }
}
