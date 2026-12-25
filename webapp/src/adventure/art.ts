import { ARENA, H, LAKE, LANTERN_KINDS, PATHS, T, W, inEllipse, solid } from './world';
export type G = CanvasRenderingContext2D;
export const rnd = (x: number, y = 0) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export const ell = (g: G, x: number, y: number, a: number, b: number, c: string | CanvasGradient, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, 7); g.fill(); };
export const box = (g: G, x: number, y: number, w: number, h: number, r: number, c: string | CanvasGradient) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export const poly = (g: G, pts: number[], c: string | CanvasGradient) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
export const ball = (g: G, x: number, y: number, r: number, a: string, b: string) => { const q = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.05); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
const line = (g: G, c: string, w: number, f: () => void) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); f(); g.stroke(); };
export const shade = (g: G, x: number, y: number, a: number, b = a * 0.34) => ell(g, x, y, a, b, 'rgba(58,64,120,.24)');
export function sparkle(g: G, x: number, y: number, r: number, c: string, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = c; g.beginPath();
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + 0.785) * r * 0.42, Math.sin(a + 0.785) * r * 0.42); }
  g.closePath(); g.fill(); g.restore();
}
function eyes(g: G, x: number, y: number, gap: number, s: number, blink: boolean, c = '#3a2a45') {
  for (const k of [-1, 1]) { if (blink) box(g, x + k * gap - s, y - 0.3, s * 2, 0.7, 0.3, c); else { ell(g, x + k * gap, y, s, s * 1.5, c); ell(g, x + k * gap + s * 0.3, y - s * 0.5, s * 0.34, s * 0.4, '#fff'); } }
}

/** Curls: overlapping dark ringlets with soft highlights. */
function curls(g: G, list: number[][], sway: number) {
  for (const [x, y, r] of list) ell(g, x + sway * (y > -6 ? 1 : 0.3), y, r, r, '#1d1822');
  for (const [x, y, r] of list) line(g, 'rgba(140,116,150,.6)', 0.55, () => g.arc(x + sway * (y > -6 ? 1 : 0.3), y, r * 0.56, 3.5, 5.5));
}
/** Fabi: a slim girl with curly black hair and light hazel eyes. */
export function hero(g: G, x: number, y: number, o: { dx: number; dy: number; walk: number; swing: number; t: number; lit: boolean; hurt?: boolean; portrait?: boolean }) {
  const side = Math.abs(o.dx) > Math.abs(o.dy) + 0.01, back = !side && o.dy < 0, st = Math.sin(o.walk), bob = Math.abs(st) * 1.5, blink = o.t % 3.4 < 0.12;
  shade(g, x, y + 1, 7);
  g.save(); g.translate(x, y - 11 - bob); if (side && o.dx < 0) g.scale(-1, 1);
  const staff = () => {
    g.save();
    if (o.swing > 0) { const p = 1 - o.swing, base = side ? 0.2 : back ? -1.4 : 1.7; g.translate(0, -1); g.rotate(base - 1.5 + p * 3 + 1.57); g.translate(0, -8); line(g, '#8a5a3b', 1.7, () => { g.moveTo(0, 6); g.lineTo(0, -7); }); }
    else { g.translate(side ? 8.6 : 9.6, 0); line(g, '#8a5a3b', 1.7, () => { g.moveTo(0, 10.5); g.lineTo(0, -9); }); ell(g, 0, 1.6, 1.5, 1.5, '#e9b48d'); }
    line(g, '#c98f55', 1.2, () => g.arc(0, -10.5, 3.2, 2.4, 7)); ell(g, 0, -10.8, 5.5, 5.5, 'rgba(255,220,120,.32)'); ell(g, 0, -10.8, 2.3, 2.3, o.lit ? '#fff3bf' : '#ffd98a'); g.restore();
  };
  if (back && !o.portrait) staff();
  const sway = Math.sin(o.walk) * 0.7, s1 = side ? st * 3 : 0, l1 = side ? 0 : Math.max(0, st) * 1.7, l2 = side ? 0 : Math.max(0, -st) * 1.7;
  if (!back) curls(g, side ? [[-5.4, -8, 3.4], [-6.4, -4, 3], [-4.4, -2, 2.6]] : [[-6.8, -8, 3.2], [6.8, -8, 3.2], [-7, -4.4, 2.9], [7, -4.4, 2.9], [-5.8, -1.4, 2.3], [5.8, -1.4, 2.3]], sway);
  // long slim legs and snow boots
  box(g, -3 + s1, 3 - l1, 2.6, 8 + bob, 1.2, '#41538c'); box(g, 0.5 - s1, 3 - l2, 2.6, 8 + bob, 1.2, '#4d63a3');
  for (const [k, l, c] of [[-3.5 + s1, l1, '#6b4638'], [0.2 - s1, l2, '#7d5443']] as const) { box(g, k, 7.6 - l + bob, 3.8, 4, 1.4, c); box(g, k - 0.2, 7 - l + bob, 4.2, 1.5, 0.7, '#fff4e4'); }
  // fitted coat
  const q = g.createLinearGradient(-5, -6, 5, 6); q.addColorStop(0, '#fa9d60'); q.addColorStop(1, '#d95f3a'); g.fillStyle = q; g.beginPath(); g.moveTo(-3, -6); g.quadraticCurveTo(-2.6, -1, -4.4 + sway, 3.4); g.quadraticCurveTo(0, 5, 4.4 + sway, 3.4); g.quadraticCurveTo(2.6, -1, 3, -6); g.fill();
  line(g, '#fff0d6', 1.5, () => { g.moveTo(-4.3 + sway, 3.3); g.quadraticCurveTo(0, 4.9, 4.3 + sway, 3.3); }); line(g, '#b8472e', 0.9, () => { g.moveTo(-2.8, -0.6); g.lineTo(2.8, -0.6); }); if (!back) for (const k of [-2.4, 1.2]) ell(g, side ? 1.6 : 0, k, 0.7, 0.7, '#ffe3a0');
  // sleeves
  for (const k of side ? [1] : [-1, 1]) { line(g, '#e9743f', 2, () => { g.moveTo(k * 2.8, -4); g.lineTo(k * (side ? 5 : 5), 1 + (k > 0 ? 0 : st * 1.4)); }); ell(g, k * (side ? 5.6 : 5.3), 1.6 + (k > 0 ? 0 : st * 1.4), 1.3, 1.3, '#f2be97'); }
  if (back) curls(g, [[-6.4, -14, 3.6], [6.4, -14, 3.6], [-3.4, -17.6, 3.8], [3.4, -17.6, 3.8], [0, -18.4, 3.8], [-7.4, -9.6, 3.4], [7.4, -9.6, 3.4], [0, -13, 6], [-4, -9, 4], [4, -9, 4], [-6.6, -5, 3.1], [6.6, -5, 3.1], [-3, -4.4, 3.4], [3, -4.4, 3.4], [0, -2.6, 3.2]], sway);
  else {
    const f = side ? 2 : 0; ell(g, side ? -1 : 0, -13, 8, 7.4, '#1d1822'); box(g, -1.4 + f * 0.4, -7, 2.8, 3.4, 1, '#e3a981'); ell(g, f, -10.8, side ? 5.5 : 6, 5.9, '#f4c39c'); poly(g, [f - 3.4, -7, f + 3.4, -7, f + 1, -4.7, f - 1, -4.7], '#f4c39c');
    if (o.hurt) line(g, '#3a2a35', 1, () => { for (const k of [-2.6, 2.6]) { g.moveTo(f + k - 1.1, -11); g.lineTo(f + k + 1.1, -9.2); g.moveTo(f + k + 1.1, -11); g.lineTo(f + k - 1.1, -9.2); } });
    else for (const k of side ? [-1.5, 3] : [-2.6, 2.6]) {
      const X = f + k; if (blink) { line(g, '#2a1d28', 0.9, () => { g.moveTo(X - 1.3, -10); g.lineTo(X + 1.3, -10); }); continue; }
      ell(g, X, -10.1, 1.6, 2, '#fffdf8'); ell(g, X + (side ? 0.3 : 0), -9.9, 1.35, 1.75, '#a9823f'); ell(g, X + (side ? 0.3 : 0), -9.3, 1, 1, '#d3b765'); ell(g, X + (side ? 0.3 : 0), -10, 0.62, 0.85, '#2a1d28'); ell(g, X + 0.5, -10.8, 0.5, 0.55, '#fff'); line(g, '#2a1d28', 0.75, () => { g.arc(X, -9.7, 2, 3.6, 5.8); }); line(g, '#2f242e', 0.6, () => { g.moveTo(X - 1.3, -13.1); g.quadraticCurveTo(X, -13.8, X + 1.3, -13.1); });
    }
    ell(g, f - 4, -7.7, 1.3, 0.8, 'rgba(236,128,112,.6)'); ell(g, f + 4, -7.7, 1.3, 0.8, 'rgba(236,128,112,.6)'); line(g, '#a34f49', 0.8, () => g.arc(f + (side ? 0.7 : 0), -7.8, 1.4, 0.35, 2.8));
    curls(g, side ? [[-7, -12, 3.2], [-6.4, -16, 3.4], [-2.8, -18.6, 3.5], [1.4, -18.8, 3.2], [4.8, -16.8, 2.7], [-3.6, -13.6, 3], [-0.4, -15.8, 2.8]] : [[-6.9, -12.4, 2.9], [6.9, -12.4, 2.9], [-6, -16, 3.2], [6, -16, 3.2], [-2.6, -18.6, 3.4], [2.6, -18.6, 3.4], [-3.6, -15.4, 2.4], [0.4, -16, 2.5], [4, -15.2, 2.2]], sway);
    sparkle(g, side ? -3 : 5.2, -17, 2.6, '#ffd35c', 0.3);
  }
  box(g, -3.9, -5.4, 7.8, 2.8, 1.4, '#ffd166'); const fl = Math.sin(o.t * 5 + o.walk) * 1.2;
  poly(g, side ? [-3, -5, -10 - fl, -4 + fl, -9 - fl, -1 + fl, -3, -2.8] : [2, -3.2, 4.8 + fl * 0.5, 2, 1.8 + fl * 0.5, 2.6, 0.4, -3.2], '#f2b83f');
  if (!back && !o.portrait) staff();
  g.restore();
}

/** Esferín: a grumpy bauble that hops. */
export function foe(g: G, x: number, y: number, o: { z: number; squash: number; c: number; t: number; flash: boolean; mad: boolean }) {
  shade(g, x, y, 9 - o.z * 0.12); const [a, b] = [['#ff9aa5', '#c23a58'], ['#a4c6ff', '#4a66c4'], ['#a8ecc2', '#2f9474']][o.c % 3];
  g.save(); g.translate(x, y - o.z); g.scale(1 + o.squash, 1 - o.squash); g.translate(0, -9); g.rotate(Math.sin(o.t * 4 + x) * 0.06);
  line(g, '#d9b25a', 1.3, () => g.arc(0, -13, 2.2, 0, 7)); box(g, -3.4, -11.6, 6.8, 4, 1.2, '#e8c56a');
  ell(g, 0, 0, 9, 9, o.flash ? '#fff' : ball(g, 0, 0, 9, a, b));
  if (!o.flash) {
    g.save(); g.beginPath(); g.arc(0, 0, 9, 0, 7); g.clip(); line(g, 'rgba(255,255,255,.75)', 1.5, () => { for (let i = -10; i <= 10; i += 2.5) g.lineTo(i, 5 + (Math.round(i / 2.5) % 2 ? 1.6 : -0.6)); }); g.restore();
    eyes(g, 0, -0.4, 3.1, 1.2, false); line(g, '#3a2a45', 1.3, () => { g.moveTo(-5.4, o.mad ? -4.6 : -3.4); g.lineTo(-1.6, -2.4); g.moveTo(5.4, o.mad ? -4.6 : -3.4); g.lineTo(1.6, -2.4); }); line(g, '#3a2a45', 1, () => g.arc(0, 4.2, 1.6, 3.5, 5.9));
    ell(g, -4, -5.4, 2.2, 1.3, 'rgba(255,255,255,.75)', -0.6);
  }
  g.restore();
}

/** Cascabelón: the giant sleigh bell boss. */
export function boss(g: G, x: number, y: number, o: { z: number; rot: number; squash: number; stun: boolean; flash: boolean; t: number; rage: boolean; warn: boolean }) {
  shade(g, x, y, 30 - o.z * 0.12);
  g.save(); g.translate(x, y - o.z); g.scale(1 + o.squash, 1 - o.squash); g.translate(0, -28); g.rotate(o.rot + (o.stun ? Math.sin(o.t * 9) * 0.07 : 0));
  const body = o.flash ? '#fff' : ball(g, 0, 0, 29, o.rage ? '#ffd0a0' : '#ffeaa6', o.rage ? '#c7543c' : '#c98a35');
  ell(g, 0, 0, 28, 27, body);
  if (!o.flash) {
    line(g, 'rgba(120,70,40,.55)', 2, () => { g.moveTo(-27, 3); g.quadraticCurveTo(0, 9, 27, 3); g.moveTo(-27, 0); g.quadraticCurveTo(0, 6, 27, 0); });
    // the slot is its mouth; the heart-clapper shows while stunned
    box(g, -13, 11, 26, o.stun ? 11 : 5, 3, '#4a2a3c'); ell(g, -13, 13.5, 3.4, 3.4, '#4a2a3c'); ell(g, 13, 13.5, 3.4, 3.4, '#4a2a3c');
    if (o.stun) { ell(g, 0, 17, 9, 9, 'rgba(255,120,140,.35)'); ell(g, 0, 17, 5.4, 5.4, ball(g, 0, 17, 6, '#ffd3d8', '#ef4f6e')); }
    if (o.stun) line(g, '#4a2a3c', 2.2, () => { for (const k of [-9, 9]) { g.moveTo(k - 3, -8); g.lineTo(k + 3, -2); g.moveTo(k + 3, -8); g.lineTo(k - 3, -2); } });
    else { eyes(g, 0, -4, 9, 3, o.t % 4 < 0.12); line(g, '#4a2a3c', 2.6, () => { g.moveTo(-15, o.warn ? -14 : -11); g.lineTo(-5, -8); g.moveTo(15, o.warn ? -14 : -11); g.lineTo(5, -8); }); }
    ell(g, -13, -15, 7, 3.4, 'rgba(255,255,255,.6)', -0.6); ell(g, -18, 3, 3.6, 2.2, 'rgba(240,110,90,.45)'); ell(g, 18, 3, 3.6, 2.2, 'rgba(240,110,90,.45)');
  }
  // icicle crown and holly
  poly(g, [-17, -20, -20, -35, -10, -28, -6, -41, 0, -29, 6, -41, 10, -28, 20, -35, 17, -20, 0, -25], '#cfeaff'); poly(g, [-6, -41, 0, -29, -2, -26, -8, -28], '#ffffff'); poly(g, [6, -41, 10, -28, 6, -26, 2, -27], '#a5cdf2');
  g.restore();
  if (o.stun) for (let i = 0; i < 3; i++) sparkle(g, x + Math.cos(o.t * 4 + i * 2.1) * 26, y - 72 + Math.sin(o.t * 4 + i * 2.1) * 6, 5, '#ffe48a');
}

export function granny(g: G, x: number, y: number, t: number) {
  shade(g, x, y + 1, 10); g.save(); g.translate(x, y - 10 + Math.sin(t * 2) * 0.5); const q = g.createLinearGradient(0, -6, 0, 11); q.addColorStop(0, '#5aa58f'); q.addColorStop(1, '#2f7672');
  g.fillStyle = q; g.beginPath(); g.moveTo(-5, -6); g.quadraticCurveTo(-11, 4, -9, 10); g.quadraticCurveTo(0, 13, 9, 10); g.quadraticCurveTo(11, 4, 5, -6); g.fill(); box(g, -5, 0, 10, 10, 3, '#fff3df'); sparkle(g, 0, 5, 2.4, '#ef6a6f');
  ell(g, 0, -20, 5, 4.6, '#f4f1fa'); ell(g, 0, -12, 9, 8.6, ball(g, 0, -12, 9, '#ffffff', '#d8d2ea')); ell(g, 0, -10, 6.8, 6, '#e2a883');
  eyes(g, 0, -10, 2.8, 0.9, t % 4.1 < 0.12); line(g, '#c8963e', 0.8, () => { g.arc(-2.8, -9.8, 2.3, 0, 7); g.moveTo(5.1, -9.8); g.arc(2.8, -9.8, 2.3, 0, 7); }); ell(g, -4.6, -7, 1.4, 0.9, '#e98a7d'); ell(g, 4.6, -7, 1.4, 0.9, '#e98a7d'); line(g, '#8d4d3d', 0.8, () => g.arc(0, -7.6, 1.6, 0.2, 2.9));
  box(g, -6, -5.6, 12, 3.4, 1.7, '#ef6a6f'); box(g, 5, 1, 6, 5, 1.6, '#f6e3c2'); for (let i = 0; i < 2; i++) { g.globalAlpha = 0.45; ell(g, 8 + Math.sin(t * 2 + i) * 1.4, -2 - ((t * 5 + i * 5) % 9), 1.6, 1.6, '#fff'); } g.restore();
}

export function lantern(g: G, x: number, y: number, k: number, lit: boolean, t: number) {
  const L = LANTERN_KINDS[k]; shade(g, x, y + 1, 11); box(g, x - 7, y - 4, 14, 6, 2.4, '#7d86a6'); box(g, x - 3.4, y - 17, 6.8, 15, 2, '#9aa3c0');
  box(g, x - 9.5, y - 34, 19, 18, 4, '#6a7396'); box(g, x - 7.5, y - 32, 15, 14, 3, lit ? '#fff4cf' : '#3d4670'); g.save(); g.translate(x, y - 25); emblem(g, L.id, lit ? L.color : '#8791b8', lit ? 1 + Math.sin(t * 5) * 0.06 : 1); g.restore();
  ell(g, x, y - 35, 12.5, 3.6, '#aeb7d3'); ell(g, x, y - 37.5, 10, 4, '#f5f9ff');
}
export function emblem(g: G, id: string, c: string, s = 1) {
  g.save(); g.scale(s, s);
  if (id === 'pino') { poly(g, [0, -6, 4, -1, -4, -1], c); poly(g, [0, -3, 5, 3.4, -5, 3.4], c); box(g, -1, 3, 2, 2.8, 0.4, c); }
  else if (id === 'flor') { for (let i = 0; i < 5; i++) ell(g, Math.cos(i * 1.257 - 1.57) * 3.1, Math.sin(i * 1.257 - 1.57) * 3.1, 2.3, 2.3, c); ell(g, 0, 0, 1.6, 1.6, '#fff1b8'); }
  else if (id === 'luna') { g.fillStyle = c; g.beginPath(); g.arc(0, 0, 5.4, 0.9, 5.4); g.arc(2.6, -0.6, 4.2, 4.9, 1.3, true); g.fill(); }
  else sparkle(g, 0, 0, 6.4, c);
  g.restore();
}

export function pine(g: G, x: number, y: number, s: number, v: number) {
  shade(g, x + 3, y + 1, 16 * s, 5 * s); box(g, x - 3 * s, y - 8 * s, 6 * s, 9 * s, 2, '#7a5560'); const c = [['#4f9c93', '#2b6873'], ['#458f8d', '#285f70'], ['#5ca896', '#317173']][v % 3];
  for (let i = 0; i < 3; i++) {
    const w = (17 - i * 4) * s, by = y - (6 + i * 12) * s, ty = by - 20 * s, q = g.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, c[0]); q.addColorStop(1, c[1]); g.fillStyle = q;
    g.beginPath(); g.moveTo(x, ty); g.quadraticCurveTo(x + w * 0.4, by - 8 * s, x + w, by - 1); g.quadraticCurveTo(x + w * 0.5, by + 5 * s, x, by + 3 * s); g.quadraticCurveTo(x - w * 0.5, by + 5 * s, x - w, by - 1); g.quadraticCurveTo(x - w * 0.4, by - 8 * s, x, ty); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, ty - 1); g.quadraticCurveTo(x + w * 0.35, by - 11 * s, x + w * 0.72, by - 5 * s); g.quadraticCurveTo(x + w * 0.4, by - 7 * s, x + w * 0.15, by - 4 * s); g.quadraticCurveTo(x - w * 0.1, by - 9 * s, x - w * 0.4, by - 5 * s); g.quadraticCurveTo(x - w * 0.6, by - 6 * s, x - w * 0.78, by - 4 * s); g.quadraticCurveTo(x - w * 0.35, by - 11 * s, x, ty - 1); g.fill();
  }
}
const BULBS = ['#ff7b87', '#ffd76b', '#86c5ff', '#8ee6ac', '#ffb1e0'];
/** Village tree; `glow` 0..1 lights it from the bottom up. */
export function bigTree(g: G, x: number, y: number, glow: number, t: number) {
  shade(g, x, y + 3, 44, 14); box(g, x - 7, y - 14, 14, 17, 4, '#7a5560');
  for (let i = 0; i < 4; i++) {
    const w = 42 - i * 9, by = y - 10 - i * 23, ty = by - 36, q = g.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, '#4fa08d'); q.addColorStop(1, '#23636b'); g.fillStyle = q;
    g.beginPath(); g.moveTo(x, ty); g.quadraticCurveTo(x + w * 0.35, by - 13, x + w, by - 1); g.quadraticCurveTo(x + w * 0.5, by + 9, x, by + 6); g.quadraticCurveTo(x - w * 0.5, by + 9, x - w, by - 1); g.quadraticCurveTo(x - w * 0.35, by - 13, x, ty); g.fill();
    for (const k of [-1, 1]) { g.fillStyle = '#f3f8ff'; g.beginPath(); g.moveTo(x + k * w, by - 2); g.quadraticCurveTo(x + k * w * 0.55, by - 12, x + k * w * 0.3, by - 17); g.quadraticCurveTo(x + k * w * 0.45, by - 4, x + k * w, by - 2); g.fill(); }
    line(g, '#e9d9a6', 0.9, () => { g.moveTo(x - w * 0.82, by - 3); g.quadraticCurveTo(x, by + 7, x + w * 0.82, by - 3); });
    for (let b = 0; b < 6 - i; b++) { const u = (b + 0.5) / (6 - i), bx = x + (u * 2 - 1) * w * 0.78, yy = by - 3 + (1 - (u * 2 - 1) ** 2) * 5, on = glow * 4.4 > i + 0.3, c = BULBS[(b + i * 2) % 5]; if (on) ell(g, bx, yy, 6, 6, c + (Math.sin(t * 3 + b * 2 + i) > -0.3 ? '55' : '22')); ell(g, bx, yy, 2.4, 2.8, on ? c : '#66718f'); }
  }
  if (glow > 0.98) { ell(g, x, y - 119, 18 + Math.sin(t * 3) * 2, 18 + Math.sin(t * 3) * 2, 'rgba(255,226,130,.35)'); }
  if (glow > 0.02) star(g, x, y - 119, 12 * Math.min(1, glow * 4), t); else box(g, x - 1.5, y - 121, 3, 8, 1, '#c9b27a');
}
export function star(g: G, x: number, y: number, r: number, t: number) { sparkle(g, x, y, r * 1.25, '#ffcf55', Math.sin(t * 1.5) * 0.08 + 0.785); sparkle(g, x, y, r * 1.5, '#fff0b4', Math.sin(t * 1.5) * 0.08); if (r > 7) { eyes(g, x, y, r * 0.2, r * 0.08, t % 3 < 0.1); } }
export function house(g: G, x: number, y: number, c: string) {
  shade(g, x, y + 6, 42, 12); box(g, x - 32, y - 26, 64, 32, 5, '#f3dcc0'); for (let i = 0; i < 4; i++) box(g, x - 32, y - 20 + i * 7, 64, 1.2, 0.6, '#dcbd9c');
  box(g, x - 8, y - 15, 16, 21, 6, c); ell(g, x, y - 7, 5.5, 5.5, '#3f8577'); ell(g, x, y - 7, 3, 3, c); ell(g, x, y - 2.5, 1.5, 1.5, '#ffd76b');
  for (const k of [-21, 21]) { box(g, x + k - 7, y - 18, 14, 13, 3, '#8d5f58'); box(g, x + k - 5.4, y - 16.4, 10.8, 9.8, 2, '#ffd98a'); box(g, x + k - 0.5, y - 16.4, 1, 9.8, 0, '#8d5f58'); }
  box(g, x + 14, y - 66, 10, 18, 2, '#a86a68'); box(g, x + 12.5, y - 68, 13, 5, 2.5, '#f5f9ff');
  g.fillStyle = '#f5f9ff'; g.beginPath(); g.moveTo(x - 40, y - 22); g.quadraticCurveTo(x - 26, y - 58, x, y - 62); g.quadraticCurveTo(x + 26, y - 58, x + 40, y - 22); g.quadraticCurveTo(x + 33, y - 15, x + 26, y - 23); g.quadraticCurveTo(x + 18, y - 14, x + 9, y - 23); g.quadraticCurveTo(x, y - 14, x - 9, y - 23); g.quadraticCurveTo(x - 18, y - 14, x - 26, y - 23); g.quadraticCurveTo(x - 33, y - 15, x - 40, y - 22); g.fill();
  g.fillStyle = 'rgba(160,180,226,.4)'; g.beginPath(); g.moveTo(x, y - 62); g.quadraticCurveTo(x + 26, y - 58, x + 40, y - 22); g.quadraticCurveTo(x + 33, y - 15, x + 26, y - 23); g.quadraticCurveTo(x + 22, y - 48, x, y - 62); g.fill();
}
export function stone(g: G, x: number, y: number) { shade(g, x, y + 1, 14); box(g, x - 12, y - 24, 24, 25, 8, '#8791b3'); box(g, x - 9.5, y - 21.5, 19, 18, 5, '#a9b2cf'); for (let i = 0; i < 4; i++) box(g, x - 6, y - 18 + i * 3.6, 12 - (i % 2) * 3, 1.3, 0.6, '#6a7396'); ell(g, x, y - 25, 12, 4, '#f5f9ff'); }
export function gate(g: G, x: number, y: number, open: number) {
  if (open >= 1) return; g.save(); g.globalAlpha = 1 - open; g.translate(x, y + open * 14);
  for (let i = 0; i < 7; i++) { const px = -32 + i * 10.6, h = 34 + rnd(i, 3) * 18; poly(g, [px - 6, 14, px - 5, -h + 12, px, -h, px + 5, -h + 13, px + 6, 14], i % 2 ? '#a9d8f7' : '#c9eafd'); poly(g, [px - 4, 10, px - 3.4, -h + 14, px, -h + 4, px - 1, 10], 'rgba(255,255,255,.7)'); } sparkle(g, 0, -8, 9, '#fff'); g.restore();
}
export function flake(g: G, x: number, y: number, r: number, t: number) { sparkle(g, x, y, r, '#f4fbff', t * 5); sparkle(g, x, y, r * 0.9, '#8fc7f2', t * 5 + 0.785); }
export function cocoa(g: G, x: number, y: number) { shade(g, x, y + 1, 7); box(g, x - 6, y - 11, 11, 11, 3, '#ef6a6f'); line(g, '#ef6a6f', 1.8, () => g.arc(x + 6, y - 6, 2.8, -1.4, 1.4)); ell(g, x - 0.5, y - 11, 5.4, 2.2, '#7b4a3a'); ell(g, x - 2, y - 11.6, 1.8, 1.3, '#fff'); ell(g, x + 1.5, y - 11.2, 1.8, 1.3, '#fff'); }

/** Static ground painted once at 2x. */
export function ground(): HTMLCanvasElement {
  const cv = document.createElement('canvas'), S = 2; cv.width = W * T * S; cv.height = H * T * S; const g = cv.getContext('2d')!; g.scale(S, S);
  const q = g.createLinearGradient(0, 0, W * T, H * T); q.addColorStop(0, '#b9c9f2'); q.addColorStop(0.5, '#cad9f8'); q.addColorStop(1, '#d6d3f3'); g.fillStyle = q; g.fillRect(0, 0, W * T, H * T);
  for (let i = 0; i < 260; i++) { const x = rnd(i, 5) * W * T, y = rnd(i, 6) * H * T, r = 20 + rnd(i, 7) * 44; ell(g, x, y, r, r * 0.4, i % 2 ? 'rgba(255,255,255,.34)' : 'rgba(150,168,222,.13)'); }
  const trail = (p: number[], w: number, c: string) => line(g, c, w, () => { g.moveTo(p[0] * T, p[1] * T); let i = 2; for (; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i] * T, p[i + 1] * T, ((p[i] + p[i + 2]) / 2) * T, ((p[i + 1] + p[i + 3]) / 2) * T); g.lineTo(p[i] * T, p[i + 1] * T); });
  for (const p of PATHS) trail(p, 42, 'rgba(120,112,176,.35)'); for (const p of PATHS) trail(p, 37, '#e0c3b4'); for (const p of PATHS) trail(p, 27, '#f0dac4');
  const at = (x: number, y: number) => { const d = g.getImageData(Math.round(x * S), Math.round(y * S), 1, 1).data; return d[0] - d[2] > 8; };
  const spots: [number, number, number][] = []; for (let i = 0; i < 700; i++) { const x = rnd(i, 11) * W * T, y = rnd(i, 12) * H * T; if (!solid[Math.floor(y / T) * W + Math.floor(x / T)] && !inEllipse({ x, y }, LAKE, 14) && !inEllipse({ x, y }, ARENA, 8)) spots.push([x, y, at(x, y) ? 1 : 0]); }
  // plaza, arena floor
  ell(g, 18 * T, 24.2 * T, 88, 40, '#e0c3b4'); ell(g, 18 * T, 24.1 * T, 82, 36, '#f0dac4');
  ell(g, ARENA.x, ARENA.y, ARENA.rx - 8, ARENA.ry - 8, '#b9cdf0'); ell(g, ARENA.x, ARENA.y - 2, ARENA.rx - 13, ARENA.ry - 13, '#cfe0f8'); for (const r of [0.72, 0.4]) line(g, 'rgba(120,150,210,.5)', 2, () => g.ellipse(ARENA.x, ARENA.y, ARENA.rx * r, ARENA.ry * r, 0, 0, 7)); for (let i = 0; i < 8; i++) sparkle(g, ARENA.x + Math.cos(i * 0.785) * ARENA.rx * 0.56, ARENA.y + Math.sin(i * 0.785) * ARENA.ry * 0.56, 9, 'rgba(255,255,255,.75)');
  // frozen lake
  ell(g, LAKE.x, LAKE.y + 3, LAKE.rx + 9, LAKE.ry + 9, '#b3bfe2'); ell(g, LAKE.x, LAKE.y, LAKE.rx + 5, LAKE.ry + 5, '#fafcff'); const lq = g.createLinearGradient(0, LAKE.y - LAKE.ry, 0, LAKE.y + LAKE.ry); lq.addColorStop(0, '#9cd3ee'); lq.addColorStop(1, '#6db0dc'); ell(g, LAKE.x, LAKE.y + 1, LAKE.rx, LAKE.ry, lq);
  g.save(); g.beginPath(); g.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 7); g.clip(); for (let i = 0; i < 7; i++) { const x = LAKE.x - 110 + i * 38; poly(g, [x, LAKE.y - 100, x + 12, LAKE.y - 100, x - 60, LAKE.y + 100, x - 78, LAKE.y + 100], 'rgba(255,255,255,.16)'); } line(g, 'rgba(255,255,255,.7)', 1.2, () => { for (let i = 0; i < 7; i++) { let x = LAKE.x + (rnd(i, 1) - 0.5) * 190, y = LAKE.y + (rnd(i, 2) - 0.5) * 130; g.moveTo(x, y); for (let k = 0; k < 3; k++) g.lineTo((x += (rnd(i, k + 3) - 0.4) * 26), (y += (rnd(i, k + 7) - 0.5) * 18)); } }); g.restore();
  for (const [x, y, p] of spots) {
    const k = rnd(x, y);
    if (p) ell(g, x, y, 2.4, 1.3, '#cdb5b0');
    else if (k < 0.45) line(g, '#8fa9c9', 1.1, () => { g.moveTo(x - 3, y - 5); g.quadraticCurveTo(x - 1, y - 2, x, y); g.quadraticCurveTo(x + 1, y - 4, x + 3, y - 6); });
    else if (k < 0.58) { ell(g, x + 1, y + 3, 9, 4, '#a9b5d8'); ell(g, x, y, 8, 6, ball(g, x, y, 8, '#b9c2de', '#8791b3')); ell(g, x, y - 3, 6.8, 3, '#fafcff'); }
    else if (k < 0.72) { for (const m of [-3, 0, 3]) ell(g, x + m, y - Math.abs(m) * 0.4, 1.7, 1.7, '#e0566a'); ell(g, x - 6, y + 1, 4, 1.8, '#3f8577', 0.4); ell(g, x + 6, y + 1, 4, 1.8, '#4b9786', -0.4); }
    else ell(g, x, y, 10, 3, 'rgba(255,255,255,.8)');
  }
  return cv;
}
export interface Tree { x: number; y: number; s: number; v: number }
export function forest(): Tree[] {
  const a: Tree[] = [];
  for (let y = -1; y <= H + 1; y++) for (let x = -1; x <= W; x++) {
    const inside = x >= 0 && y >= 0 && x < W && y < H; if (inside && !solid[y * W + x]) continue;
    const near = [-1, 0, 1].some((j) => [-1, 0, 1].some((i) => { const X = x + i, Y = y + j; return X >= 0 && Y >= 0 && X < W && Y < H && !solid[Y * W + X]; }));
    a.push({ x: (x + 0.5) * T + (rnd(x, y) - 0.5) * (near ? 6 : 16), y: (y + 0.86) * T + (rnd(y, x) - 0.5) * 6, s: near ? 0.92 + rnd(x + 4, y) * 0.2 : 1.05 + rnd(x + 4, y) * 0.35, v: Math.floor(rnd(x, y + 9) * 3) });
  }
  return a.sort((p, q) => p.y - q.y);
}
