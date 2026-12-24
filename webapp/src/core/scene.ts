import * as A from '../adventure/art';
import { prefs } from './save';
import { fit, loop, reduced } from './ui';

/** Living backdrop: snowy village at Christmas, or a starry meadow when the festive mode is off. */
export function backdrop(cv: HTMLCanvasElement, horizon = 0.62): () => void {
  const g = cv.getContext('2d')!, still = document.createElement('canvas'), bg = still.getContext('2d')!; let key = '', acc = 1;
  const flakes = Array.from({ length: 60 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 0.5 + (i % 5) * 0.3 }));
  const paint = (w: number, h: number, d: number) => {
    still.width = w * d; still.height = h * d; bg.setTransform(d, 0, 0, d, 0, 0); const x = prefs.xmas, Y = h * horizon;
    const s = bg.createLinearGradient(0, 0, 0, Y); s.addColorStop(0, x ? '#22346f' : '#1f2757'); s.addColorStop(0.65, x ? '#6a6fb4' : '#55539a'); s.addColorStop(1, x ? '#f0b7b0' : '#b58ac0'); bg.fillStyle = s; bg.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { bg.globalAlpha = 0.3 + A.rnd(i, 3) * 0.6; A.ell(bg, A.rnd(i, 1) * w, A.rnd(i, 2) * Y * 0.7, 0.7 + A.rnd(i, 4), 0.7 + A.rnd(i, 4), '#fff'); } bg.globalAlpha = 1;
    const mx = w * 0.82, my = Math.max(70, Y * 0.2); A.ell(bg, mx, my, 60, 60, 'rgba(255,244,214,.12)'); A.ell(bg, mx, my, 30, 30, '#fff3d6'); A.ell(bg, mx - 9, my - 5, 5, 5, '#f2dfbd'); A.ell(bg, mx + 9, my + 9, 7, 6, '#f2dfbd');
    const hill = (y: number, a: number, k: number, c: string) => { bg.fillStyle = c; bg.beginPath(); bg.moveTo(0, h); for (let i = 0; i <= w + 20; i += 20) bg.lineTo(i, y + Math.sin(i / k + a) * 16 + Math.sin(i / (k * 0.43) + a * 2) * 6); bg.lineTo(w, h); bg.fill(); };
    const S = Math.max(1, Math.min(1.7, w / 480)); hill(Y - 46, 1, 130, x ? '#aeb4e2' : '#5f8a94'); for (let i = 0; i < w / 34; i++) { const X = i * 34 + A.rnd(i, 1) * 16; A.pine(bg, X, Y - 26 + Math.sin(X / 130 + 1) * 16, 0.55 + A.rnd(i) * 0.3, i); }
    hill(Y - 14, 3, 170, x ? '#d3dbf6' : '#6fa58e'); bg.save(); bg.translate(w * 0.17, Y + 8); bg.scale(S, S); A.house(bg, 0, 0, '#c9596a'); bg.restore(); for (const [u, z] of [[0.98, 1.5], [0.02, 1.3], [0.33, 0.9]]) A.pine(bg, w * u, Y + 16, z * S, 1);
    hill(Y + 14, 5, 210, x ? '#f1f5ff' : '#8cc39a'); const q = bg.createLinearGradient(0, Y, 0, h); q.addColorStop(0, x ? 'rgba(160,176,230,0)' : 'rgba(60,120,110,0)'); q.addColorStop(1, x ? 'rgba(150,166,226,.75)' : 'rgba(50,100,110,.7)'); bg.fillStyle = q; bg.fillRect(0, Y, w, h);
  };
  const L = loop((dt, t) => {
    const { w, h, d } = fit(cv); if (!w || !h) return; const k = `${w}|${h}|${prefs.xmas}`; if (k !== key) { key = k; paint(w, h, d); acc = 1; } else if (reduced() && (acc += dt) < 1) return; acc = 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); if (!prefs.xmas) return;
    const S = Math.max(0.85, Math.min(1.5, w / 480)); g.save(); g.translate(w * 0.83, h * horizon + 14); g.scale(S, S); A.bigTree(g, 0, 0, 1, t); g.restore();
    if (!reduced()) for (const f of flakes) { f.y += dt * 0.04 * f.s; f.x += Math.sin(t * 0.6 + f.s * 8) * dt * 0.01; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); } A.ell(g, f.x * w, f.y * h, f.s * 1.9, f.s * 1.9, 'rgba(255,255,255,.85)'); }
  });
  return () => L.stop();
}
/** Painted banner for the adventure button. */
export function banner(cv: HTMLCanvasElement): () => void {
  const g = cv.getContext('2d')!; let acc = 1;
  const L = loop((dt, t) => {
    if (reduced() && (acc += dt) < 1) return; acc = 0; const { w, h, d } = fit(cv); if (!w) return; const s = h / 74; g.setTransform(d * s, 0, 0, d * s, 0, 0); const W = w / s;
    const q = g.createLinearGradient(0, 0, W, 74); q.addColorStop(0, '#31498f'); q.addColorStop(1, '#8a7fc4'); g.fillStyle = q; g.fillRect(0, 0, W, 74); A.ell(g, W * 0.75, 82, W * 0.62, 30, '#dfe7fb'); A.ell(g, W * 0.2, 88, W * 0.5, 28, '#cbd6f5');
    A.pine(g, W - 12, 62, 0.95, 0); A.pine(g, W - 122, 58, 0.7, 1); A.foe(g, W - 38, 66, { z: Math.abs(Math.sin(t * 2.6)) * 6, squash: 0, c: 0, t, flash: false, mad: true }); A.ell(g, W - 74, 40, 34, 34, 'rgba(255,215,120,.16)'); A.hero(g, W - 82, 66, { dx: 1, dy: 0, walk: t * 5, swing: 0, t, lit: true });
  });
  return () => L.stop();
}
