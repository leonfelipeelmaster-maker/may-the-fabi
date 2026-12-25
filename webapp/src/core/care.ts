import { ball, box, ell, poly, rnd, sparkle, type G } from '../adventure/art';
import { audio, type Sfx } from './audio';
import type { Action } from './pet';
import { fit, loop, reduced } from './ui';

/* Animated care scenes. Units: Grogu's picture is 200 wide, his feet rest at (0,0) and y grows downwards. */
interface Dot { x: number; y: number; vx: number; vy: number; g: number; r: number; t: number; life: number; c: string; k: 'dot' | 'bubble' | 'star' | 'heart' | 'z' | 'steam' | 'drop' | 'snow'; ph: number }
interface Ctx { g: G; t: number; dt: number; T: number; W: number; top: number }
interface Scene { back?(c: Ctx): void; draw(c: Ctx): void }
const TAU = Math.PI * 2, clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Smooth 0..1 ramp between two moments. */
const ramp = (t: number, a: number, b: number) => { const v = clamp((t - a) / (b - a)); return v * v * (3 - 2 * v); };
/** 0..1 ramp that overshoots a little before settling. */
const back = (t: number, a: number, b: number) => { const v = clamp((t - a) / (b - a)) - 1; return 1 + 2.7 * v ** 3 + 1.7 * v * v; };
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const R = (a: number, b: number) => a + Math.random() * (b - a);
const line = (g: G, c: string, w: number, f: () => void) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); f(); g.stroke(); };

const pics: Record<string, HTMLImageElement> = {};
const pic = (n: string) => (pics[n] ??= Object.assign(new Image(), { src: `img/${n}.webp` }));
export function preloadCare() { for (const m of ['feliz', 'comiendo', 'dormido', 'fuerza', 'jugando']) { pic(`${m}_1`); pic(`${m}_2`); } pic('cute_frog'); pic('sleepy_moon'); pic('cute_star'); pic('cute_heart'); }

/** Grogu standing on y, squashed around his feet. */
function grogu(g: G, n: string, x = 0, y = 0, sx = 1, sy = 1, rot = 0) {
  const i = pic(n); if (!i.complete || !i.naturalWidth) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy); g.drawImage(i, -100, -151, 200, 200); g.restore();
}
function sprite(g: G, n: string, x: number, y: number, s: number, rot = 0, a = 1) {
  const i = pic(n); if (!i.complete || !i.naturalWidth || s <= 0) return; const k = s / Math.max(i.naturalWidth, i.naturalHeight);
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.drawImage(i, (-i.naturalWidth * k) / 2, (-i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k); g.restore();
}
const floor = (g: G, x: number, w: number, a = 0.26) => ell(g, x, 1, w, w * 0.13, `rgba(50,56,120,${a})`);
function foam(g: G, list: readonly (readonly [number, number, number])[], k: number, t: number) {
  if (k <= 0) return; const at = (i: number) => { const [x, y, r] = list[i], s = clamp(k * 1.7 - (i / list.length) * 0.7); return [x + Math.sin(t * 2 + i) * 0.7, y + Math.cos(t * 1.7 + i * 2) * 0.6, r * s] as const; };
  for (let i = 0; i < list.length; i++) { const [x, y, r] = at(i); ell(g, x, y + 1.6, r, r, '#c3d6f3'); }
  for (let i = 0; i < list.length; i++) { const [x, y, r] = at(i); ell(g, x, y, r * 0.96, r * 0.94, '#f7fbff'); }
  for (let i = 0; i < list.length; i++) { const [x, y, r] = at(i); ell(g, x - r * 0.3, y - r * 0.35, r * 0.26, r * 0.2, '#ffffff'); line(g, 'rgba(160,190,232,.55)', 0.8, () => g.arc(x, y, r * 0.62, 0.3, 1.5)); }
}
function bubble(g: G, x: number, y: number, r: number, a = 1) {
  g.save(); g.globalAlpha *= a; const q = g.createRadialGradient(x, y, r * 0.35, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.04)'); q.addColorStop(0.75, 'rgba(190,226,255,.28)'); q.addColorStop(0.9, 'rgba(255,190,232,.5)'); q.addColorStop(1, 'rgba(150,210,255,.85)'); ell(g, x, y, r, r, q);
  ell(g, x - r * 0.36, y - r * 0.4, r * 0.24, r * 0.15, 'rgba(255,255,255,.95)', -0.7); ell(g, x + r * 0.42, y + r * 0.42, r * 0.09, r * 0.09, 'rgba(255,255,255,.8)'); g.restore();
}
function heart(g: G, x: number, y: number, r: number, c: string) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.4, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.8, y - r * 1.4, x + r * 1.7, y - r * 0.2, x, y + r); g.fill(); }

/* ---- Props ---- */
function tubBack(g: G) { ell(g, 0, -56, 84, 11, '#7fb0e2'); ell(g, 0, -55, 78, 8.5, '#bfe4fb'); }
function tubFront(g: G, t: number) {
  for (const k of [-1, 1]) { ell(g, k * 52, -2, 7, 5, '#d99a2b'); ell(g, k * 52, -3.4, 6, 3.8, '#ffd35c'); }
  const q = g.createLinearGradient(0, -56, 0, 0); q.addColorStop(0, '#fff6f2'); q.addColorStop(1, '#efc6cf'); g.fillStyle = q; g.beginPath(); g.moveTo(-81, -56); g.bezierCurveTo(-80, -14, -62, -3, -42, -3); g.lineTo(42, -3); g.bezierCurveTo(62, -3, 80, -14, 81, -56); g.quadraticCurveTo(0, -36, -81, -56); g.fill();
  line(g, 'rgba(255,255,255,.9)', 3.5, () => { g.moveTo(-69, -36); g.quadraticCurveTo(-65, -20, -55, -14); });
  line(g, '#5d93cf', 8, () => { g.moveTo(-83, -56); g.quadraticCurveTo(0, -35, 83, -56); }); line(g, '#a9d2f7', 4, () => { g.moveTo(-83, -57); g.quadraticCurveTo(0, -36.500, 83, -57); });
  const blink = t % 2.8 < 0.13; for (const k of [-1, 1]) { if (blink) line(g, '#3c2f48', 1.5, () => { g.moveTo(k * 13 - 3, -23); g.lineTo(k * 13 + 3, -23); }); else { ell(g, k * 13, -23, 3.3, 4, '#3c2f48'); ell(g, k * 13 + 1, -24.6, 1.2, 1.3, '#fff'); } ell(g, k * 21, -17, 4, 2.4, 'rgba(240,130,150,.55)'); }
  line(g, '#3c2f48', 1.6, () => g.arc(0, -20.5, 3.6, 0.3, 2.84)); heart(g, 47, -23, 5.5, '#ef8097');
}
function duck(g: G, x: number, y: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot); poly(g, [8, -5, 15, -10, 12, 0], '#f2b632'); ell(g, 1, -3, 10, 6.5, '#ffd84f'); ell(g, -6, -12, 6.4, 6, '#ffe06a'); ell(g, 3, -4, 5, 3, '#f2b632', 0.3); ell(g, -12.6, -10.8, 3.6, 1.9, '#f0813e'); ell(g, -7.6, -13.4, 1.1, 1.5, '#3c2f48'); ell(g, -7.2, -14, 0.4, 0.5, '#fff'); g.restore();
}
function shower(g: G, x: number, y: number, top: number) {
  line(g, '#c98a2a', 6, () => { g.moveTo(x + 58, top - 40); g.lineTo(x + 58, y - 24); g.quadraticCurveTo(x + 58, y - 34, x + 46, y - 34); g.lineTo(x + 14, y - 34); g.quadraticCurveTo(x, y - 34, x, y - 18); }); line(g, '#ffd98a', 2.4, () => { g.moveTo(x + 57, top - 40); g.lineTo(x + 57, y - 24); g.quadraticCurveTo(x + 57, y - 35, x + 46, y - 35); g.lineTo(x + 14, y - 35); });
  g.fillStyle = '#ef8fa8'; g.beginPath(); g.moveTo(x - 24, y); g.quadraticCurveTo(x - 20, y - 20, x, y - 20); g.quadraticCurveTo(x + 20, y - 20, x + 24, y); g.fill(); ell(g, x, y, 24, 5.4, '#fbd3dc'); for (let i = -3; i < 4; i++) ell(g, x + i * 6, y + (i % 2) * 1.4, 1.2, 0.9, '#a9607a'); ell(g, x - 11, y - 11, 4, 2, 'rgba(255,255,255,.75)', -0.6);
}
function sponge(g: G, x: number, y: number, rot: number) { g.save(); g.translate(x, y); g.rotate(rot); box(g, -17, -9, 34, 20, 7, '#d99a3a'); box(g, -17, -11, 34, 19, 7, '#ffd873'); for (const [a, b, r] of [[-9, -5, 2.2], [0, 1, 1.7], [8, -5, 2.4], [-4, 3, 1.2], [11, 2, 1.5]]) ell(g, a, b, r, r * 0.8, '#e9b04a'); foam(g, [[-12, 10, 5], [-3, 12, 6], [7, 11, 5.5], [14, 9, 4]], 1, x * 0.05); g.restore(); }
/** Little snacks: carrot, broccoli, cookie, dumpling, strawberry. */
function snack(g: G, k: number, x: number, y: number, rot: number, s: number) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  if (k === 0) { for (const a of [-0.5, 0, 0.5]) ell(g, Math.sin(a) * 9, -15 - Math.cos(a) * 3, 2.8, 7, '#58b36b', a); g.fillStyle = '#f58a3c'; g.beginPath(); g.moveTo(-8, -9); g.quadraticCurveTo(0, -15, 8, -9); g.quadraticCurveTo(5, 8, 0, 15); g.quadraticCurveTo(-5, 8, -8, -9); g.fill(); line(g, '#d96c25', 1.3, () => { g.moveTo(-6, -3); g.lineTo(-1, -2); g.moveTo(5, 3); g.lineTo(1, 4); }); }
  else if (k === 1) { box(g, -4, -1, 8, 14, 3, '#a9d97f'); for (const [a, b, r] of [[-8, -4, 7], [8, -4, 7], [0, -9, 8.5], [0, -2, 6]]) ell(g, a, b, r, r, '#4aa35c'); for (const [a, b] of [[-9, -7], [1, -13], [7, -7]]) ell(g, a, b, 2.6, 2, '#7cc985'); }
  else if (k === 2) { ell(g, 0, 1.4, 13, 13, '#b06f35'); ell(g, 0, 0, 13, 12.6, '#e0a45c'); for (const [a, b] of [[-5, -5], [4, -6], [7, 3], [-2, 3], [-8, 3], [2, 8]]) ell(g, a, b, 2.2, 2, '#6a3f2a'); }
  else if (k === 3) { ell(g, 0, 3, 14, 9.5, '#e8d6bd'); ell(g, 0, 1.5, 14, 9.5, '#fff5e4'); for (let i = -2; i < 3; i++) line(g, '#dcc3a0', 1.3, () => { g.moveTo(i * 4.5, -2); g.quadraticCurveTo(i * 2.5, -7, 0, -9); }); }
  else { g.fillStyle = '#e8455d'; g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-18, 0, -13, -12, 0, -8); g.bezierCurveTo(13, -12, 18, 0, 0, 14); g.fill(); for (const [a, b] of [[-5, -2], [4, -3], [0, 4], [-3, 7], [6, 3]]) ell(g, a, b, 0.9, 1.3, '#ffe0a0'); for (const a of [-1, 0, 1]) ell(g, a * 5, -10, 2.6, 5, '#58b36b', a * 1.1); }
  g.restore();
}
function sheep(g: G, x: number, y: number, t: number) {
  g.save(); g.translate(x, y); for (const k of [-6, -2, 4, 8]) box(g, k, 4, 2.6, 8 + Math.sin(t * 14 + k) * 1.4, 1.2, '#584a70'); for (const [a, b, r] of [[-8, 0, 7], [0, -4, 8.5], [8, 0, 7], [0, 3, 8]]) ell(g, a, b, r, r, '#fbfaff'); ell(g, -14, -4, 5.4, 6, '#6b5b86'); ell(g, -10, -7, 4, 2, '#584a70', 0.5); ell(g, -14, -10, 5, 3.4, '#fbfaff'); line(g, '#fff', 1, () => { g.moveTo(-17, -4); g.lineTo(-14.6, -4); }); g.restore();
}

export interface Care { play(a: Action): void; end(): void; poke(x: number, y: number): void; stop(): void; readonly on: boolean }
/** Plays a full scene over Grogu while an action lasts. `pet` gives the position, and hides itself through [data-care]. */
export function care(cv: HTMLCanvasElement, pet: HTMLElement, secs: (a: Action) => number): Care {
  const g = cv.getContext('2d')!, calm = reduced(); let act: Action | null = null, t = 0, last = 0, dots: Dot[] = [], shake = 0, sq = 0, sqv = 0, scene: Scene | null = null, view = { x: 0, y: 0, k: 1 };
  const add = (k: Dot['k'], x: number, y: number, o: Partial<Dot> = {}) => { if (dots.length < 260) dots.push({ x, y, vx: 0, vy: 0, g: 0, r: 3, t: 0, life: 1, c: '#fff', k, ph: Math.random() * TAU, ...o }); };
  const many = (n: number, f: () => void) => { for (let i = 0; i < (calm ? n * 0.4 : n); i++) f(); };
  /** True roughly `n` times per second. */
  const rate = (n: number, dt: number) => Math.random() < n * dt * (calm ? 0.4 : 1);
  /** True once, on the frame that crosses the moment `a`. */
  const at = (c: Ctx, a: number) => c.t >= a && c.t - c.dt < a;
  const thump = (p: number) => { sqv += p; };
  const fx = (n: Sfx) => audio.fx(n);
  const bubbles = (x: number, y: number, n: number, w = 30) => many(n, () => add('bubble', x + R(-w, w), y + R(-6, 6), { vx: R(-14, 14), vy: R(-22, -58), r: R(3, 9), life: R(1.4, 2.8) }));
  const splash = (x: number, y: number, n: number, p: number) => many(n, () => { const a = R(-2.9, -0.24); add('drop', x + R(-40, 40), y, { vx: Math.cos(a) * p * R(0.4, 1), vy: Math.sin(a) * p * R(0.5, 1), g: 330, r: R(1.8, 4), c: pick(['#bfe6ff', '#8fcdf7', '#ffffff']), life: 1.2 }); });
  const hearts = (n: number) => many(n, () => add('heart', R(-55, 55), R(-105, -60), { vy: R(-26, -48), vx: R(-10, 10), r: R(4, 7), c: pick(['#ff7b95', '#ffb0c2', '#ff5d7e']), life: R(1, 1.7) }));
  const stars = (x: number, y: number, n: number, p: number, cs = ['#ffd35c', '#fff3bf', '#ffffff']) => many(n, () => { const a = R(0, TAU); add('star', x, y, { vx: Math.cos(a) * p * R(0.3, 1), vy: Math.sin(a) * p * R(0.3, 1), r: R(3, 7), c: pick(cs), life: R(0.5, 1.1) }); });

  const RIM = [[-70, -57, 9], [-56, -54, 11], [-41, -52, 12], [-26, -49, 11], [-11, -48, 12.5], [5, -48, 11.5], [20, -49, 12.5], [35, -51, 11], [49, -53, 12.5], [63, -56, 10], [-48, -63, 9], [-19, -58, 9.5], [12, -58, 9], [30, -60, 8.5], [-33, -60, 8], [43, -63, 8]] as const;
  const HAT = [[-22, -108, 10], [21, -108, 10], [-11, -114, 11.5], [10, -115, 11.5], [0, -110, 11], [-3, -124, 9.5], [6, -129, 6.5], [-31, -101, 6.5], [30, -101, 6.5]] as const;
  const scenes: Record<Action, () => Scene> = {
    /* Tub slides in, jump, shower, scrub, rinse, and a clean shake. */
    banar: () => ({
      draw(c) {
        const { t, dt } = c, inn = back(t, 0, 0.7), out = ramp(t, 6.35, 6.9), tx = (1 - inn) * (c.W * 0.5 + 100) - out * (c.W * 0.5 + 110), hop = clamp((t - 0.55) / 0.6), hop2 = clamp((t - 5.75) / 0.55), wash = ramp(t, 1.3, 1.8) * (1 - ramp(t, 5.6, 5.9)), inside = t > 1.15 && t < 5.75;
        const wet = ramp(t, 1.35, 1.75) * (1 - ramp(t, 2.35, 2.6)) + ramp(t, 4.6, 4.85) * (1 - ramp(t, 5.3, 5.6)), scrub = ramp(t, 2.45, 2.75) * (1 - ramp(t, 4.35, 4.65)), hat = ramp(t, 2.7, 4.2) * (1 - ramp(t, 4.8, 5.4)), rim = ramp(t, 1.2, 2.9);
        if (at(c, 0.05)) fx('whoosh'); if (at(c, 0.55)) fx('swing'); if (at(c, 1.15)) { fx('dash'); splash(0, -56, 44, 190); bubbles(0, -62, 12, 60); thump(6); shake = 4; } if (at(c, 1.4) || at(c, 4.65)) fx('gate'); for (const m of [2.7, 3.05, 3.4, 3.75, 4.1]) if (at(c, m)) { fx('pop'); bubbles(R(-30, 30), -104, 5); }
        if (at(c, 5.75)) { fx('swing'); splash(0, -58, 24, 150); } if (at(c, 6.3)) { thump(6); fx('heal'); } if (at(c, 6.75)) { stars(0, -70, 18, 120); fx('spark'); hearts(5); }
        const floorX = tx; if (Math.abs(floorX) < c.W) floor(g, floorX, 82, 0.28);
        g.save(); g.translate(tx, 0); if (t < 0.75) g.rotate((1 - inn) * 0.12); tubBack(g); foam(g, [[-62, -61, 9], [-40, -64, 10], [38, -64, 10], [60, -61, 9]], rim, t); g.restore();
        // Grogu: jumps in, bathes low behind the rim, jumps out
        const face = (wet > 0.3 || (scrub > 0.3 && Math.floor(t * 2.2) % 3 > 0) || (t > 6.35 && t < 6.75)) ? 'feliz_2' : 'feliz_1', sway = Math.sin(t * 9) * scrub * 3.4;
        const y = inside ? -13 + Math.sin(t * 3) * 1.4 : t <= 1.15 ? -13 * hop - Math.sin(hop * Math.PI) * 62 : -13 * (1 - hop2) - Math.sin(hop2 * Math.PI) * 66, dry = t > 6.35 && t < 6.75 ? Math.sin(t * 58) * 0.07 : 0;
        if (dry && rate(60, dt)) add('drop', R(-60, 60), R(-95, -30), { vx: R(-150, 150), vy: R(-90, 10), g: 240, r: R(1.4, 2.8), c: '#bfe6ff', life: 0.6 });
        if (!inside) floor(g, 0, 58 * (1 + y / 160), 0.22 * (1 - (t > 0.8 && t < 1.15 ? 1 : 0)));
        const dive = (t > 0.88 && t < 5.98); g.save(); if (dive) { g.beginPath(); g.rect(-200, -400, 400, 354); g.clip(); } grogu(g, face, sway, y, 1 + sq * 0.5, 1 - sq * 0.5, sway * 0.012 + dry); g.restore();
        foam(g, HAT.map(([x, yy, r]) => [x + sway, yy + y + 11, r] as const), hat, t);
        if (inside && !scrub) for (const k of [-1, 1]) if (hat > 0.4) foam(g, [[k * 58, -88 + y + 13, 5]], hat, t);
        if (dive || Math.abs(tx) < c.W) { g.save(); g.translate(tx, 0); if (t < 0.75) g.rotate((1 - inn) * 0.12); tubFront(g, t); foam(g, RIM, rim, t); if (inn > 0.2) duck(g, 56 - ramp(t, 1.3, 5.4) * 108, -64 + Math.sin(t * 4) * 1.8, Math.sin(t * 3.2) * 0.14); g.restore(); }
        if (scrub > 0) { const a = t * 9, sx = 4 + Math.sin(a) * 34, sy = -106 - Math.cos(a * 2) * 5 - (1 - scrub) * 70; sponge(g, sx, sy, Math.sin(a) * 0.3); if (rate(16, dt)) add('bubble', sx + R(-14, 14), sy + 6, { vx: R(-30, 30), vy: R(-14, -46), r: R(2.500, 7), life: R(1, 2.2) }); }
        if (wash > 0) { const hy = -158 - (1 - wash) * 150; if (wet > 0) { g.save(); g.globalAlpha = wet; for (let i = 0; i < 30; i++) { const u = (t * 2.7 + rnd(i, 4)) % 1, x0 = (rnd(i, 9) - 0.5) * 38, x1 = x0 * 2.9, land = Math.abs(x1) < 36 ? -110 : -62, Y = hy + 5 + (land - hy) * u; line(g, i % 3 ? 'rgba(178,226,255,.85)' : 'rgba(255,255,255,.95)', 2, () => { const X = x0 + (x1 - x0) * u; g.moveTo(X, Y); g.lineTo(X + (x1 - x0) * 0.07, Math.min(land, Y + 11)); }); } g.restore(); if (rate(45, dt)) { const x = R(-40, 40); add('drop', x, Math.abs(x) < 30 ? -106 : -84, { vx: R(-70, 70), vy: R(-30, -90), g: 320, r: R(1.2, 2.6), c: '#d8f1ff', life: 0.5 }); } if (rate(9, dt)) add('steam', R(-60, 60), -76, { vy: -26, vx: R(-6, 6), r: R(8, 15), life: 1.5 }); } shower(g, 0, hy, c.top); }
        if (inside && rate(7, dt)) add('bubble', R(-72, 72), -64, { vx: R(-10, 10), vy: R(-20, -48), r: R(3, 10), life: R(1.6, 3) });
        if (t > 6.7 && rate(8, dt)) add('star', R(-70, 70), R(-100, -14), { r: R(4, 8), life: 0.6, c: pick(['#fff', '#ffe48a', '#c9f0ff']) });
      },
    }),
    /* Snacks fly one by one into his mouth; each bite squashes him and drops crumbs. */
    comer: () => {
      const bites = [0.95, 1.7, 2.45, 3.2, 3.95], crumbs = ['#f58a3c', '#58b36b', '#c98545', '#fff1da', '#e8455d'];
      return { draw(c) {
        const { t, dt } = c, near = bites.some((b) => t > b - 0.36 && t < b), full = t > 4.25, bob = full ? 0 : Math.abs(Math.sin(t * 8)) * -2.5;
        floor(g, 0, 62); if (at(c, 0.05)) fx('swing');
        bites.forEach((b, i) => { if (at(c, b - 0.55)) fx('shoot'); if (at(c, b)) { fx('pop'); fx('step'); thump(5.5); many(12, () => add('dot', R(-7, 7), -55, { vx: R(-80, 80), vy: R(-110, -20), g: 330, r: R(1.4, 3.2), c: crumbs[i], life: 0.8 })); add('heart', R(-46, 46), -100, { vy: -38, r: 5.5, c: '#ff8ba2', life: 1 }); } });
        // the rest of the menu waits in a floating row above his head
        bites.forEach((b, i) => { const wait = back(t, 0.05 + i * 0.07, 0.45 + i * 0.07); if (t < b - 0.55 && wait > 0) { const x = (i - 2) * 34; ell(g, x, -140 + Math.sin(t * 3 + i) * 3, 19 * wait, 19 * wait, 'rgba(255,250,240,.3)'); snack(g, i, x, -140 + Math.sin(t * 3 + i) * 3, Math.sin(t * 2 + i) * 0.16, wait * 0.95); } });
        grogu(g, full ? 'feliz_2' : near ? 'comiendo_1' : 'comiendo_2', 0, bob, 1 + sq * 0.5 + (full ? Math.sin((t - 4.25) * 12) * 0.025 : 0), 1 - sq * 0.5, full ? 0 : Math.sin(t * 8) * 0.018);
        bites.forEach((b, i) => { const u = clamp((t - b + 0.55) / 0.55); if (u > 0 && u < 1) { const x0 = (i - 2) * 34, x = x0 * (1 - u), y = -140 + 85 * u - Math.sin(u * Math.PI) * 24; snack(g, i, x, y, u * 6 * (i % 2 ? 1 : -1), 0.95 - u * 0.35); if (rate(30, dt)) add('star', x, y, { r: 3.5, c: '#ffe48a', life: 0.4 }); } });
        if (!full && rate(6, dt)) add('steam', 14 + R(-12, 12), -30, { vy: -24, vx: R(-5, 5), r: R(4, 8), life: 1.2 });
        if (at(c, 4.3)) { hearts(9); fx('heal'); thump(4); stars(0, -60, 10, 90); }
      } };
    },
    /* Hop across a light-up floor catching stars, finishing with a spin. */
    jugar: () => {
      const beat = 0.62, hops = 6, xs = [-34, 34, -34, 34, -20, 0], cs = ['#ff7b95', '#ffd35c', '#79e6ae', '#7cc4ff', '#d79bff'];
      return {
        back(c) { const a = ramp(c.t, 0, 0.4) * (1 - ramp(c.t, c.T - 0.5, c.T)), n = Math.floor(c.t / beat); g.save(); g.globalAlpha = a; for (let k = 0; k < 3; k++) { const x = (k - 1) * 74, col = cs[(n + k * 2) % 5], sw = Math.sin(c.t * 1.8 + k * 2) * 26, q = g.createLinearGradient(0, -210, 0, 4); q.addColorStop(0, col + '00'); q.addColorStop(1, col + '66'); poly(g, [x * 0.5 - 5, -210, x * 0.5 + 5, -210, x + sw + 38, 4, x + sw - 38, 4], q); } for (let r = 0; r < 2; r++) for (let k = -3; k < 3; k++) { const lit = (k + r + n + 6) % 3 === 0, w = 28 + r * 5, s = r * 11; poly(g, [k * w + 1, -5 + s, (k + 1) * w - 1, -5 + s, (k + 1) * (w + 5) - 1, 5 + s, k * (w + 5) + 1, 5 + s], lit ? cs[(k + n + 8) % 5] : 'rgba(70,76,150,.6)'); } g.restore(); },
        draw(c) {
          const { t } = c, u = t / beat, n = Math.min(hops, Math.floor(u)), f = n < hops ? u - n : 1, from = n ? xs[n - 1] : 0, to = n < hops ? xs[n] : 0, x = from + (to - from) * ramp(f, 0.12, 0.88), y = n < hops ? -Math.sin(clamp((f - 0.12) / 0.76) * Math.PI) * 40 : 0, fin = t > hops * beat, spin = n === hops - 1 ? ramp(f, 0.12, 0.88) : 0;
          for (let i = 0; i < hops; i++) { const m = (i + 0.5) * beat; if (at(c, i * beat + 0.08)) fx('shoot'); if (at(c, m)) { fx('spark'); stars((xs[i] + (i ? xs[i - 1] : 0)) / 2, -150, 11, 110); } if (at(c, (i + 0.88) * beat)) { thump(6); fx('step'); many(8, () => add('dot', xs[i] + R(-30, 30), 0, { vx: R(-60, 60), vy: R(-50, -10), g: 180, r: R(2, 4), c: pick(cs), life: 0.5 })); } if (t < m && i - u < 2.4) { const a = clamp(2.4 - (i - u)); sprite(g, 'cute_star', (xs[i] + (i ? xs[i - 1] : 0)) / 2, -150 + Math.sin(t * 5 + i) * 3, (i === n ? 34 : 24) * a, Math.sin(t * 4 + i) * 0.2, i === n ? 1 : 0.55); } }
          floor(g, x, 58 * (1 + y / 130)); grogu(g, y < -14 || fin ? 'jugando_2' : 'jugando_1', x, y + (fin ? -Math.abs(Math.sin(t * 9)) * 7 : 0), (1 + sq * 0.5) * (spin ? Math.cos(spin * TAU) : 1), 1 - sq * 0.5, (to - from) * 0.0022 * Math.sin(f * Math.PI));
          if (at(c, hops * beat)) { fx('solve'); hearts(6); many(46, () => add('dot', R(-110, 110), R(-215, -150), { vx: R(-24, 24), vy: R(10, 50), g: 70, r: R(2.4, 4.4), c: pick(cs), life: R(1, 1.7) })); stars(0, -80, 16, 150); }
        },
      };
    },
    /* Night falls, moon and counting sheep, a blanket that breathes, then a fresh wake-up. */
    dormir: () => ({
      back(c) {
        const { t } = c, n = ramp(t, 0, 0.9) * (1 - ramp(t, 5, 5.7)); g.save(); g.globalAlpha = n; const q = g.createRadialGradient(0, -50, 40, 0, -50, 330); q.addColorStop(0, 'rgba(34,30,92,.5)'); q.addColorStop(1, 'rgba(16,16,58,.86)'); g.fillStyle = q; g.fillRect(-2000, -2000, 4000, 4000);
        for (let i = 0; i < 34; i++) { const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.6 + i)); g.globalAlpha = n * a; sparkle(g, (rnd(i, 1) - 0.5) * c.W, -96 - rnd(i, 2) * 150, 2 + rnd(i, 3) * 4, i % 4 ? '#fff' : '#ffe9a8'); }
        g.globalAlpha = 1; const my = -178 - (1 - back(t, 0.2, 1.2)) * 130 - ramp(t, 4.9, 5.6) * 150, mx = -62 + Math.sin(t * 1.2) * 4; ell(g, mx, my, 46, 46, `rgba(255,236,170,${0.16 * n})`); sprite(g, 'sleepy_moon', mx, my, 66, Math.sin(t * 1.2) * 0.08); g.restore();
      },
      draw(c) {
        const { t, dt } = c, sleep = t > 0.7 && t < 5.05, k = ramp(t, 0.75, 1.35) * (1 - ramp(t, 4.95, 5.3)), br = Math.sin(t * 2.5); if (at(c, 0.1)) fx('talk'); if (at(c, 0.8)) fx('swing'); if (at(c, 5.1)) { fx('heal'); thump(-5); stars(0, -70, 16, 130); } if (at(c, 5.35)) hearts(4);
        // a sheep jumps the little fence each cycle
        const f = k * (1 - ramp(t, 4.6, 5)); if (f > 0) { g.save(); g.globalAlpha = f; for (const x of [58, 74, 90]) box(g, x, -112, 4, 22, 1.5, '#e9dcf5'); for (const y of [-107, -98]) box(g, 53, y, 46, 3, 1.5, '#cdbbe6'); foam(g, [[34, -86, 9], [48, -83, 12], [64, -82, 14], [82, -82, 14], [99, -83, 12], [113, -86, 9]], 1, t * 0.4); const u = ((t - 1.1) / 1.2) % 1; if (t > 1.1) { const x = 126 - u * 104, j = Math.sin(clamp((u - 0.22) / 0.5) * Math.PI); g.globalAlpha = f * clamp(u * 7) * clamp((1 - u) * 7); sheep(g, x, -103 - j * 32, t); } for (const m of [1.6, 2.8, 4]) if (at(c, m)) fx('step'); g.restore(); }
        floor(g, 0, 72); if (k > 0) { g.save(); g.globalAlpha = k; ell(g, -4, -11, 82, 17, '#cfc4ee'); ell(g, -4, -14, 81, 16, '#f6f1ff'); g.restore(); }
        grogu(g, sleep ? (br > 0 ? 'dormido_2' : 'dormido_1') : t < 0.7 ? 'feliz_2' : 'feliz_1', 0, sleep ? -5 * k : 0, 1 + sq * 0.5 + (sleep ? br * 0.012 : 0), (1 - sq * 0.5) * (sleep ? 1 + br * 0.018 : t < 0.7 ? 1 - ramp(t, 0.3, 0.7) * 0.12 : 1));
        if (k > 0) { // quilt
          const y = 60 * (1 - k), h = 27 + br * 2.2; g.save(); g.globalAlpha = clamp(k * 1.6); g.translate(0, y); g.beginPath(); g.moveTo(-76, 5); g.bezierCurveTo(-78, -h * 0.9, -46, -h - 4, 0, -h); g.bezierCurveTo(46, -h - 4, 78, -h * 0.9, 76, 5); g.quadraticCurveTo(0, 14, -76, 5); g.closePath(); g.save(); g.clip(); for (let i = -5; i < 5; i++) for (let j = 0; j < 3; j++) { box(g, i * 17, -34 + j * 16, 17, 16, 0, ['#7f8fe0', '#a58be6', '#6fb3e0'][(i + j + 9) % 3]); sparkle(g, i * 17 + 8.5, -26 + j * 16, 3.6, 'rgba(255,240,190,.85)'); } g.restore(); line(g, '#fdf8ff', 6, () => { g.moveTo(-73, -9); g.bezierCurveTo(-68, -h * 0.98, -44, -h - 4, 0, -h); g.bezierCurveTo(44, -h - 4, 68, -h * 0.98, 73, -9); }); g.restore();
        }
        if (sleep && k > 0.9 && rate(2.2, dt)) add('z', 26, -72, { vx: R(8, 20), vy: -26, r: R(9, 17), life: 2.1, c: pick(['#fff', '#cfd6ff', '#ffe9a8']) });
        if (t > 5.1 && rate(9, dt)) add('star', R(-80, 80), R(-110, -20), { r: R(3, 7), life: 0.6, c: '#ffe48a' });
      },
    }),
    /* Rocks, gifts and a very surprised frog lift off and orbit him, then drop. */
    fuerza: () => {
      const items = Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * TAU, h: -26 - rnd(i, 7) * 84, r: 84 + rnd(i, 2) * 26, s: 0.55 + rnd(i, 5) * 0.4, k: i % 3 }));
      const thing = (k: number, s: number) => { g.scale(s, s); if (k === 0) { poly(g, [-15, 5, -11, -9, 1, -14, 13, -7, 15, 6, 6, 13, -8, 12], '#7b83a8'); poly(g, [-15, 5, -11, -9, 1, -14, 3, -3, -5, 4], '#aab2d2'); poly(g, [1, -14, 13, -7, 3, -3], '#929bc0'); } else if (k === 1) { box(g, -12, -11, 24, 23, 4, '#d8506a'); box(g, -3, -11, 6, 23, 0, '#ffd35c'); box(g, -14, -15, 28, 8, 3, '#ef7282'); box(g, -3, -15, 6, 8, 0, '#ffe48a'); for (const m of [-1, 1]) line(g, '#ffd35c', 3, () => g.ellipse(m * 5, -18, 5, 3.4, m * 0.5, 0, TAU)); } else ell(g, 0, 0, 12, 12, ball(g, 0, 0, 12, '#ffffff', '#b9c8ee')); };
      const orbit = (c: Ctx, front: boolean) => { const up = ramp(c.t, 0.7, 1.7) * (1 - clamp((c.t - 4) / 0.32) ** 2), sp = c.t * 1.2 + ramp(c.t, 2, 4) * 5, half = Math.min(110, c.W / 2 - 14); for (const [i, o] of items.entries()) { const a = o.a + sp, z = Math.sin(a), y = -10 * (1 - up) + (o.h + Math.sin(c.t * 3 + i) * 5) * up + z * 11, vis = ramp(c.t, 0.15 + i * 0.03, 0.5) * (1 - ramp(c.t, 4.75, 5.05)); if (z > 0 !== front || !vis) continue; g.save(); g.globalAlpha = vis; g.translate(Math.cos(a) * Math.min(o.r, half), y); g.scale(1 + z * 0.16, 1 + z * 0.16); if (up > 0.2) ell(g, 0, 0, 17, 17, `rgba(140,255,205,${0.2 * up})`); g.rotate(up * c.t * (i % 2 ? 1.4 : -1.4)); thing(o.k, o.s); g.restore(); } };
      return {
        back(c) { const { t } = c, p = ramp(t, 0.3, 1) * (1 - ramp(t, 4, 4.6)); if (!p) return; const q = g.createRadialGradient(0, -55, 20, 0, -55, 330); q.addColorStop(0, `rgba(80,240,180,${0.34 * p})`); q.addColorStop(0.45, `rgba(20,60,90,${0.42 * p})`); q.addColorStop(1, `rgba(10,16,56,${0.76 * p})`); g.fillStyle = q; g.fillRect(-2000, -2000, 4000, 4000); for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i / 3) % 1; line(g, `rgba(160,255,215,${(1 - u) * 0.75 * p})`, 3.5 * (1 - u) + 0.5, () => g.ellipse(0, -48, 40 + u * 125, 34 + u * 95, 0, 0, TAU)); } },
        draw(c) {
          const { t, dt } = c, p = ramp(t, 0.5, 1.4) * (1 - ramp(t, 3.95, 4.1)); if (at(c, 0.3)) fx('roll'); if (at(c, 1)) fx('light'); if (at(c, 2)) fx('light'); if (at(c, 3)) fx('light'); if (p > 0.1 && !calm) shake = Math.max(shake, p * 1.7);
          if (at(c, 4.3)) { fx('quake'); shake = 10; thump(7); many(34, () => add('snow', R(-110, 110), 2, { vx: R(-70, 70), vy: R(-110, -20), g: 210, r: R(3, 8), c: pick(['#fff', '#dfe8ff']), life: 0.9 })); }
          orbit(c, false); floor(g, 0, 58 * (1 - p * 0.25)); grogu(g, t > 4.45 ? 'feliz_1' : t > 0.25 ? (Math.floor(t * 5) % 2 ? 'fuerza_1' : 'fuerza_2') : 'feliz_1', 0, -p * 13 + Math.sin(t * 3) * 2.5 * p, 1 + sq * 0.5, 1 - sq * 0.5);
          if (p > 0) for (let i = -3; i < 4; i++) ell(g, i * 15, -p * 13 + 1 + Math.sin(t * 5 + i) * 1.5, 13, 6.5 * p, 'rgba(214,255,236,.8)');
          if (p > 0.3) { const y = -58 - p * 13; ell(g, -44, y, 15 + Math.sin(t * 20) * 2, 15 + Math.sin(t * 20) * 2, 'rgba(170,255,215,.3)'); if (rate(26, dt)) { const a = R(0, TAU); add('star', -44 + Math.cos(a) * 34, y + Math.sin(a) * 34, { vx: -Math.cos(a) * 60, vy: -Math.sin(a) * 60, r: R(2, 5), c: '#b9ffdf', life: 0.5 }); } }
          // the frog floats over his head, lands and hops away
          const fi = ramp(t, 0.5, 1.6), fall = clamp((t - 4) / 0.34) ** 2, away = clamp((t - 4.42) / 0.6), fx0 = 60, fy = -20 + (-142 + 20) * fi, y = fy + (-20 - fy) * fall - Math.abs(Math.sin(away * Math.PI * 2)) * 24; sprite(g, 'cute_frog', fx0 * (1 - fi * (1 - fall)) + away * (c.W / 2), y + Math.sin(t * 4) * 4 * fi * (1 - fall), 42, Math.sin(t * 2.2) * 0.45 * fi * (1 - fall), ramp(t, 0.05, 0.3) * (1 - ramp(away, 0.75, 1)));
          orbit(c, true); if (at(c, 4.6)) { stars(0, -75, 14, 130, ['#b9ffdf', '#fff', '#ffe48a']); fx('spark'); hearts(4); }
        },
      };
    },
  };

  const particles = (dt: number) => {
    dots = dots.filter((p) => {
      p.t += dt; if (p.t >= p.life) { if (p.k === 'bubble' && p.r > 5) for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + p.ph; line(g, 'rgba(255,255,255,.9)', 1, () => { g.moveTo(p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r); g.lineTo(p.x + Math.cos(a) * p.r * 1.4, p.y + Math.sin(a) * p.r * 1.4); }); } return false; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const u = p.t / p.life, a = Math.min(1, (1 - u) * 2.5), grow = Math.min(1, p.t * 6);
      if (p.k === 'bubble') bubble(g, p.x + Math.sin(p.ph + p.t * 3) * 4, p.y, p.r * grow); else { g.save(); g.globalAlpha = a;
        if (p.k === 'star') sparkle(g, p.x, p.y, p.r * Math.sin(Math.min(1, u + 0.25) * Math.PI) * 1.2, p.c, p.ph + p.t * 3); else if (p.k === 'heart') heart(g, p.x + Math.sin(p.ph + p.t * 4) * 3, p.y, p.r * grow, p.c); else if (p.k === 'steam') { g.globalAlpha = (1 - u) * 0.32; ell(g, p.x, p.y, p.r * (0.6 + u), p.r * (0.6 + u), '#fff'); } else if (p.k === 'z') { g.fillStyle = p.c; g.font = `800 ${p.r * grow}px "Baloo 2 Variable",sans-serif`; g.fillText('Z', p.x + Math.sin(p.ph + p.t * 2.5) * 5, p.y); } else if (p.k === 'drop') ell(g, p.x, p.y, p.r * 0.75, p.r * 1.25, p.c, Math.atan2(p.vy, p.vx) + Math.PI / 2); else ell(g, p.x, p.y, p.r, p.r, p.c); g.restore(); }
      return true;
    });
  };
  const L = loop((_, now) => {
    const dt = Math.min(0.25, Math.max(0, now - last)); last = now; if (!act && !dots.length) { if (cv.width) cv.width = 0; return; }
    const { w, h, d } = fit(cv), o = cv.getBoundingClientRect(), b = pet.getBoundingClientRect(), k = (pet.offsetWidth * 1.12 * (Number(getComputedStyle(pet).getPropertyValue('--z')) || 1)) / 200; if (!w || !h) return;
    for (let n = Math.ceil(dt / 0.034); n > 0; n--) { sqv += (-sq * 230 - sqv * 12) * 0.017; sq = Math.max(-0.28, Math.min(0.28, sq + sqv * 0.017)); } shake = Math.max(0, shake - dt * 22);
    view = { x: b.left + b.width / 2 - o.left, y: b.bottom - o.top - pet.offsetWidth * (Number(getComputedStyle(pet).getPropertyValue('--z')) || 1) * (1 / 3 - 0.2856), k };
    const sx = calm ? 0 : (Math.random() - 0.5) * shake, sy = calm ? 0 : (Math.random() - 0.5) * shake; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(d * k, 0, 0, d * k, (view.x + sx) * d, (view.y + sy) * d);
    if (act && scene) { t += dt; const c: Ctx = { g, t, dt, T: secs(act), W: (Math.min(view.x, w - view.x) * 2) / k, top: -view.y / k }; scene.back?.(c); scene.draw(c); }
    particles(dt);
  });
  return {
    get on() { return !!act; },
    play(a) { act = a; t = 0; last = performance.now() / 1000; dots = []; sq = sqv = shake = 0; scene = scenes[a](); pet.dataset.care = a; },
    end() { act = null; scene = null; delete pet.dataset.care; },
    /** Taps add foam while bathing and hearts at any other time. Viewport coordinates. */
    poke(px, py) { const o = cv.getBoundingClientRect(); if (!act) { const k = (pet.offsetWidth * 1.12) / 200, b = pet.getBoundingClientRect(); view = { x: b.left + b.width / 2 - o.left, y: b.bottom - o.top, k }; last = performance.now() / 1000; } const x = (px - o.left - view.x) / view.k, y = (py - o.top - view.y) / view.k; if (act === 'banar') { bubbles(x, y, 6, 12); audio.fx('pop'); } else if (act === 'fuerza' || act === 'jugar') stars(x, y, 7, 80); else if (act !== 'dormir') many(7, () => { const m = pick([-1, 1]); add('heart', m * R(58, 92), R(-104, -50), { vy: R(-34, -60), vx: m * R(4, 22), r: R(4.500, 7.5), c: pick(['#ff7b95', '#ffb0c2', '#ff5d7e']), life: R(0.8, 1.3) }); }); },
    stop() { L.stop(); act = null; },
  };
}
