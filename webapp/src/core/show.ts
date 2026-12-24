import { ell, pine, sparkle } from '../adventure/art';
import { audio } from './audio';
import { buzz, fit, loop, reduced } from './ui';

/* Cinematic gift intro: falling gift -> fireworks party -> space flight -> landing. One canvas, one timeline. */
type Phase = 'fall' | 'open' | 'party' | 'space' | 'land';
interface Dot { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number; c: string; g: number; k: 0 | 1 | 2 }
interface Ribbon { x: number; y: number; vx: number; vy: number; ph: number; len: number; c: [string, string]; w: number }
interface Rocket { x: number; y: number; vy: number; top: number; c: string[]; kind: number }
const COL = [['#ffd35c', '#fff3bf', '#ff9f5a'], ['#ff6f8d', '#ffc1cf', '#ffffff'], ['#7cc4ff', '#d5edff', '#9f9bff'], ['#79e6ae', '#dcffe9', '#ffe48a'], ['#d79bff', '#f4dcff', '#ff9fd0']];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => { v = clamp(v); return v * v * (3 - 2 * v); };
const image = (n: string) => { const i = new Image(); i.src = `img/${n}.webp`; return i; };

export function giftShow(cv: HTMLCanvasElement, stage: HTMLElement, on: { ready(): void; done(): void }) {
  const g = cv.getContext('2d')!, pics = { box: image('caja_sorpresa'), cake: image('caja_feliz_cumple'), ship: image('nave_grogu'), a: image('feliz_1'), b: image('feliz_2') }, calm = reduced();
  let ph: Phase = 'fall', t = -0.5, all = 0, dots: Dot[] = [], ribbons: Ribbon[] = [], rockets: Rocket[] = [], y = -1, vy = 0, sq = 0, sqv = 0, shake = 0, flash = 0, hits = 0, isReady = false;
  let avg = 0, beat = 0, pulse = 0, song = 16, dropY = 0, dropV = 0, bounces = 0, out = false, finished = false;
  const stars = Array.from({ length: 260 }, () => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random(), c: pick(['#fff', '#cfe0ff', '#ffe9c4', '#ffd3e4']) }));
  const add = (d: Partial<Dot> & { x: number; y: number }) => { dots.push({ vx: 0, vy: 0, t: 0, life: 1, r: 3, c: '#fff', g: 0, k: 0, ...d }); if (dots.length > 900) dots.splice(0, dots.length - 900); };
  const snow = (x: number, yy: number, n: number, p: number) => { for (let i = 0; i < n; i++) { const a = -Math.PI * Math.random(); add({ x, y: yy, vx: Math.cos(a) * p * (0.4 + Math.random()), vy: Math.sin(a) * p * 0.55 * Math.random(), g: 420, r: 3 + Math.random() * 7, c: pick(['#fff', '#e6eeff', '#cbd9fa']), life: 0.6 + Math.random() * 0.5 }); } };
  const burst = (x: number, yy: number, c: string[], kind: number, s: number) => {
    const n = calm ? 14 : kind === 1 ? 40 : 64;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283, v = kind === 1 ? s : kind === 2 ? s * (0.55 + 0.45 * Math.abs(Math.cos(a * 2.5))) : s * Math.sqrt(Math.random());
      add({ x, y: yy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 95, r: 2 + Math.random() * 1.8, c: pick(c), life: 1 + Math.random() * 0.8, k: 2 });
    }
    add({ x, y: yy, r: s * 0.55, c: c[0], life: 0.35, k: 1 });
  };
  const launch = (w: number, h: number) => rockets.push({ x: w * (0.08 + Math.random() * 0.84), y: h * 0.96, vy: -h * (0.95 + Math.random() * 0.25), top: h * (0.08 + Math.random() * 0.24), c: pick(COL), kind: Math.floor(Math.random() * 3) });
  const cannon = (w: number, h: number) => {
    for (const s of [-1, 1]) {
      const x = s < 0 ? -8 : w + 8;
      for (let i = 0; i < 6; i++) ribbons.push({ x, y: h * 0.86, vx: -s * w * (0.25 + Math.random() * 0.75), vy: -h * (0.75 + Math.random() * 0.6), ph: Math.random() * 6, len: 60 + Math.random() * 90, c: pick([['#ffd35c', '#d99a2b'], ['#ff7b95', '#c93f60'], ['#7cc4ff', '#3f79d0'], ['#7fe3b0', '#2f9a72'], ['#dcaaff', '#9a5fd0']]) as [string, string], w: 6 + Math.random() * 4 });
      for (let i = 0; i < 22; i++) add({ x, y: h * 0.86, vx: -s * w * Math.random() * 1.1, vy: -h * (0.4 + Math.random() * 0.9), g: h * 0.75, r: 4, c: pick(COL)[0], life: 2.4 });
    }
    ribbons = ribbons.slice(-48);
  };
  const ribbon = (r: Ribbon) => {
    const n = 30; g.lineWidth = 1; for (let i = 0; i < n; i++) {
      const f = (k: number) => [r.x + Math.sin(r.ph + k * 0.4) * 11, r.y - (k / n) * r.len], [x0, y0] = f(i), [x1, y1] = f(i + 1), tw = Math.cos(r.ph + i * 0.4), W = r.w * (0.35 + 0.65 * Math.abs(tw)) * 0.5;
      g.fillStyle = tw > 0 ? r.c[0] : r.c[1]; g.beginPath(); g.moveTo(x0 - W, y0); g.lineTo(x0 + W, y0); g.lineTo(x1 + W, y1 - 1); g.lineTo(x1 - W, y1 - 1); g.fill();
    }
  };
  const pic = (i: HTMLImageElement, x: number, yy: number, s: number, rot = 0, sx = 1, sy = 1, alpha = 1) => { if (!i.complete || !i.naturalWidth || s <= 0) return; g.save(); g.globalAlpha = alpha; g.translate(x, yy); g.rotate(rot); g.scale(sx, sy); g.drawImage(i, -s / 2, -s / 2, s, s); g.restore(); };
  const rays = (x: number, yy: number, R: number, a: number, c: string) => { g.save(); g.translate(x, yy); g.rotate(all * 0.22); for (let i = 0; i < 14; i++) { g.rotate(6.283 / 14); const q = g.createLinearGradient(0, 0, R, 0); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.lineTo(R, -R * 0.1); g.lineTo(R, R * 0.1); g.fill(); } g.restore(); };
  const go = (p: Phase) => { ph = p; t = 0; };

  const space = (w: number, h: number, a: number, dt: number, v: number) => {
    if (a <= 0) return; g.save(); g.globalAlpha = a; const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#0c1238'); q.addColorStop(0.55, '#2a1f5c'); q.addColorStop(1, '#4a2560'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    const M = Math.max(w, h); for (const [x, yy, r, c] of [[0.2, 0.3, 0.55, '110,90,220'], [0.85, 0.65, 0.6, '220,90,160'], [0.5, 0.95, 0.45, '60,150,210']] as const) { const k = g.createRadialGradient(w * x, h * yy, 0, w * x, h * yy, M * r); k.addColorStop(0, `rgba(${c},.34)`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(0, 0, w, h); }
    g.lineCap = 'round'; for (const s of stars) { const z0 = s.z; s.z -= dt * v; if (s.z <= 0.03) { s.z = 1; s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; continue; } const X = w / 2 + (s.x / s.z) * w * 0.5, Y = h / 2 + (s.y / s.z) * h * 0.5, zz = z0 + v * 0.045, X0 = w / 2 + (s.x / zz) * w * 0.5, Y0 = h / 2 + (s.y / zz) * h * 0.5; g.globalAlpha = a * clamp((1 - s.z) * 1.6); g.strokeStyle = s.c; g.lineWidth = (1 - s.z) * 2.6 + 0.4; g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X + 0.1, Y); g.stroke(); }
    // drifting candy-striped planet and a little snow moon
    g.globalAlpha = a; const px = w * (1.06 - t * 0.13), py = h * (0.2 + t * 0.015), R = Math.min(w, h) * 0.13; g.save(); g.translate(px, py); g.rotate(-0.35); g.beginPath(); g.arc(0, 0, R, 0, 7); g.save(); g.clip(); const pq = g.createLinearGradient(-R, -R, R, R); pq.addColorStop(0, '#ffc7b0'); pq.addColorStop(1, '#b2487c'); g.fillStyle = pq; g.fillRect(-R, -R, R * 2, R * 2); for (let i = -2; i < 3; i++) { g.fillStyle = 'rgba(255,240,220,.4)'; g.fillRect(-R, i * R * 0.42, R * 2, R * 0.16); } g.restore(); g.strokeStyle = 'rgba(255,226,170,.85)'; g.lineWidth = R * 0.12; g.beginPath(); g.ellipse(0, 0, R * 1.65, R * 0.4, 0, -0.35, Math.PI + 0.35); g.stroke(); g.restore();
    ell(g, w * (0.1 + t * 0.02), h * 0.78, R * 0.6, R * 0.6, '#cfdcff'); ell(g, w * (0.1 + t * 0.02) - R * 0.2, h * 0.78 - R * 0.15, R * 0.13, R * 0.11, '#a9b9ea'); pine(g, w * (0.1 + t * 0.02) + R * 0.1, h * 0.78 - R * 0.52, R / 62, 1); g.restore();
  };

  const L = loop((dt) => {
    const { w, h, d } = fit(cv); if (!w || !h) return; all += dt; t += dt; let front = () => {}; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const S = Math.min(w * 0.72, h * 0.42, 340), cx = w / 2, cy = h * 0.5; sqv += (-sq * 260 - sqv * 11) * dt; sq += sqv * dt; pulse = Math.max(0, pulse - dt * 3.4); shake = Math.max(0, shake - dt * 26); flash = Math.max(0, flash - dt * 1.7);
    stage.style.transform = shake > 0.3 && !calm ? `translate(${(Math.random() - 0.5) * shake}px,${(Math.random() - 0.5) * shake}px)` : '';

    if (ph === 'fall' || ph === 'open') {
      if (y < 0 && vy === 0 && t < 0) y = -1; // short pause before it drops
      if (ph === 'fall' && t >= 0 && hits < 4) {
        vy += h * 2.5 * dt; y += (vy * dt) / h; if (calm) { y = 0; hits = 4; }
        if (y < -0.25) for (let i = 0; i < 3; i++) add({ x: cx + (Math.random() - 0.5) * S * 0.4, y: cy + y * h - S * 0.3, r: 5 + Math.random() * 6, c: pick(COL[0]), life: 0.7, k: 2 });
        if (y >= 0) { y = 0; hits++; const p = Math.min(1, vy / (h * 2)); sqv = p * 7; shake = p * 20; snow(cx, cy + S * 0.4, 16 + p * 60, 120 + p * 330); if (hits === 1) add({ x: cx, y: cy + S * 0.4, r: S * 0.95, c: '#ffffff', life: 0.4, k: 1 }); audio.fx('quake'); vy *= -0.38; if (Math.abs(vy) < h * 0.16) hits = 4; }
        if (hits >= 4 && !isReady) { isReady = true; vy = 0; y = 0; on.ready(); }
      }
      const idle = isReady && ph === 'fall' ? Math.max(0, Math.sin(all * 1.6)) ** 8 : 0, o = ph === 'open' ? clamp(t / 0.75) : 0, wig = (idle * 0.09 + o * 0.13) * Math.sin(all * (24 + o * 30)), up = clamp(1 + y);
      ell(g, cx, cy + S * 0.4, S * 0.42 * up, S * 0.075 * up, `rgba(40,46,110,${0.34 * up})`); if (isReady) rays(cx, cy, S * (0.95 + o), 0.13 + o * 0.5, '255,226,140');
      pic(pics.box, cx, cy + y * h, S * (1 + o * 0.14), wig, 1 + sq, 1 - sq); if (isReady) for (let i = 0; i < 5; i++) { const a = all * 0.8 + i * 1.257; sparkle(g, cx + Math.cos(a) * S * 0.56, cy + Math.sin(a) * S * 0.5, 7 + Math.sin(all * 4 + i) * 3, '#ffe48a', all); }
      if (ph === 'open' && t > 0.75) { go('party'); flash = 1; pulse = 1; shake = 16; audio.fx('gift'); cannon(w, h); for (const c of [0, 1, 2]) burst(cx, cy, COL[c], c, S * 1.5); buzz([30, 40, 90]); }
    }
    if (ph === 'party') {
      // fireworks follow the real loudness of the song
      const lv = audio.level(); avg += (lv - avg) * dt * 2.2; beat -= dt; const strong = lv > 0.02 && lv > avg * 1.13;
      if (beat <= 0 && (strong || beat < -0.45) && t < song - 0.9) { beat = calm ? 1.2 : 0.21; pulse = 1; launch(w, h); if (Math.random() < 0.3) launch(w, h); }
      if (Math.floor(t / 2.6) !== Math.floor((t - dt) / 2.6)) cannon(w, h); if (!calm && t > song - 2.6 && t < song - 0.6 && Math.random() < dt * 9) launch(w, h);
      rays(cx, cy, Math.max(w, h) * 0.75, 0.16 + pulse * 0.16, '255,214,130'); ell(g, cx, cy, S * (0.62 + pulse * 0.05), S * (0.62 + pulse * 0.05), `rgba(255,220,130,${0.2 + pulse * 0.2})`);
      const inn = clamp(t / 0.45), k = 1 + 2.7 * (inn - 1) ** 3 + 1.7 * (inn - 1) ** 2, end = ease((t - song) / 0.6); // overshoot in, zoom out
      front = () => pic(pics.cake, cx, cy + Math.sin(all * 2.4) * 7, S * 1.12 * k * (1 + pulse * 0.07) * (1 + end * 2.2), Math.sin(all * 1.9) * 0.05, 1, 1, 1 - end);
      if (t > song + 0.6) { go('space'); flash = 0.55; void audio.sample('nave'); audio.fx('dash'); }
    }
    const ground = h * 0.68, G0 = Math.min(w * 0.68, h * 0.4, 330), sh = Math.min(w * 0.5, h * 0.28, 240), hx = cx, hy = h * 0.27;
    if (ph === 'space') {
      const T = 4.1, a = clamp(t / 0.5) * (1 - ease((t - 2.7) / 1.3)); space(w, h, a, dt, 0.24 + 0.5 * (1 - clamp(t / 3)));
      const u = clamp((t - 0.35) / (T - 0.75)), e = ease(u), path = (e: number) => [w * (0.9 - 1.25 * e + 1.35 * e * e - 0.5 * e ** 3), h * (0.1 + 0.95 * e * (1 - e) + 0.17 * e)], [x, yy] = path(e), [x2] = path(Math.min(1, e + 0.02)), s = sh * (0.025 + 0.975 * e ** 2.4), lean = Math.max(-0.5, Math.min(0.5, ((x2 - x) / w) * 16));
      if (u > 0.02) { if (u < 0.97) for (let i = 0; i < 3; i++) add({ x: x - lean * s * 0.6 + (Math.random() - 0.5) * s * 0.4, y: yy + (Math.random() - 0.5) * s * 0.3, vx: -lean * 90, vy: -20, r: 1 + s * 0.045 * Math.random(), c: pick(['#8fe0ff', '#fff', '#ffe48a', '#b9a8ff']), life: 0.7, k: 2 }); if (s < 26) sparkle(g, x, yy, 16 + Math.sin(all * 14) * 5, '#fff6d6', all); ell(g, x, yy, s * 0.66, s * 0.66, 'rgba(150,220,255,.14)'); front = () => pic(pics.ship, x, yy, s * 1.45, lean); }
      if (t > T) { go('land'); dropY = hy; dropV = -30; void audio.sample('aparece'); }
    }
    if (ph === 'land') {
      const leave = clamp((t - 2.5) / 1.1), le = leave ** 2.6, bx = hx + le * w * 0.75, by = hy + Math.sin(all * 3) * 5 - Math.sin(le * 1.57) * h * 0.36 - (leave > 0 ? 0 : 0), open = ease(t / 0.4) * (1 - ease((t - 2) / 0.45));
      if (open > 0) { const q = g.createLinearGradient(0, by, 0, ground); q.addColorStop(0, `rgba(190,240,255,${0.8 * open})`); q.addColorStop(1, `rgba(190,240,255,${0.12 * open})`); g.fillStyle = q; g.beginPath(); g.moveTo(bx - sh * 0.16, by + sh * 0.2); g.lineTo(bx + sh * 0.16, by + sh * 0.2); g.lineTo(cx + G0 * 0.55, ground + 12); g.lineTo(cx - G0 * 0.55, ground + 12); g.fill(); ell(g, cx, ground + 10, G0 * 0.55, G0 * 0.09, `rgba(230,250,255,${0.6 * open})`); if (Math.random() < 0.6) add({ x: cx + (Math.random() - 0.5) * G0 * 0.8, y: ground, vy: -90, r: 4, c: '#e9fbff', life: 1, k: 2 }); }
      if (t > 0.45) {
        if (bounces < 4) { dropV += h * 1.15 * dt; dropY += dropV * dt; const feet = ground; if (dropY >= feet) { dropY = feet; bounces++; const p = Math.min(1, Math.abs(dropV) / h); sqv = p * 8; snow(cx, ground + 6, 12 + p * 50, 90 + p * 260); shake = p * 9; audio.fx(bounces === 1 ? 'quake' : 'pop'); dropV *= -0.42; if (Math.abs(dropV) < h * 0.07) { bounces = 4; dropV = 0; } } }
        const grow = bounces ? 1 : ease((dropY - hy) / (sh * 0.95)), up = clamp((dropY - hy) / (ground - hy)), rot = bounces ? Math.sin(all * 1.6) * 0.02 : Math.sin(t * 9) * 0.16, breathe = bounces > 3 ? Math.sin(all * 2.2) * 0.014 : 0;
        ell(g, cx, ground + 5, G0 * 0.4 * up, G0 * 0.06 * up, `rgba(40,46,110,${0.32 * up})`); const X = 1 + sq + breathe, Y = 1 - sq - breathe; pic(bounces > 3 && Math.floor(all / 0.9) % 2 ? pics.b : pics.a, cx, dropY - G0 * grow * 0.255 * Y, G0 * grow, rot, X, Y);
      }
      if (leave < 1) pic(pics.ship, bx, by, sh * 1.45 * (1 - le * 0.96), le * 0.6); else if (!out) { out = true; add({ x: bx, y: by, r: 60, c: '#fff6d6', life: 0.5, k: 1 }); audio.fx('spark'); }
      if (leave > 0 && leave < 1) add({ x: bx, y: by + sh * 0.2, r: 6 * (1 - le), c: pick(['#8fe0ff', '#fff', '#ffe48a']), life: 0.6, k: 2 });
      if (t > 2.7 && !finished) { finished = true; on.done(); }
    }
    rockets = rockets.filter((r) => { r.y += r.vy * dt; r.vy *= 0.987; add({ x: r.x + (Math.random() - 0.5) * 3, y: r.y, vy: 40, r: 2.2, c: r.c[1], life: 0.4 }); if (r.y > r.top && r.vy < -h * 0.12) return true; burst(r.x, r.y, r.c, r.kind, Math.min(w, h) * (0.36 + Math.random() * 0.2)); audio.fx('spkboom'); return false; });
    ribbons = ribbons.filter((r) => { r.vy += h * 0.75 * dt; r.vy = Math.min(r.vy, h * 0.15); r.vx *= 0.975; r.x += (r.vx + Math.sin(r.ph * 0.5) * 24) * dt; r.y += r.vy * dt; r.ph += dt * 5; if (ph !== 'party' && ph !== 'open') r.y += h * dt; ribbon(r); return r.y < h + r.len + 20; });
    for (const l of [false, true]) { g.globalCompositeOperation = l ? 'lighter' : 'source-over'; for (const p of dots) { if ((p.k === 2) !== l) continue; const k = 1 - p.t / p.life; if (p.k === 1) { g.globalAlpha = k * 0.6; g.strokeStyle = p.c; g.lineWidth = 8 * k; g.beginPath(); g.ellipse(p.x, p.y, p.r * (1 - k * k), p.r * (1 - k * k) * (ph === 'fall' ? 0.3 : 1), 0, 0, 7); g.stroke(); } else if (l) { g.globalAlpha = k; const sp = Math.hypot(p.vx, p.vy); if (sp > 24) { g.strokeStyle = p.c; g.lineWidth = p.r; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); g.stroke(); } else sparkle(g, p.x, p.y, p.r * 1.6, p.c, p.t * 6); } else { g.globalAlpha = Math.min(1, k * 2); ell(g, p.x, p.y, p.r, p.r * (p.life > 2 ? Math.abs(Math.cos(p.t * 9 + p.x)) : 1), p.c); } } }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; dots = dots.filter((p) => { p.t += dt; p.vy += p.g * dt; const f = p.k === 2 ? Math.exp(-1.9 * dt) : 1; p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; return p.t < p.life; });
    front();
    if (flash > 0) { g.fillStyle = `rgba(255,250,230,${flash * (calm ? 0.3 : 0.9)})`; g.fillRect(0, 0, w, h); }
  });
  return {
    open() { if (ph !== 'fall' || !isReady) return; go('open'); audio.play(''); audio.fx('gift'); void audio.sample('regalo'); buzz(30); },
    skip() { if (ph === 'land') return; rockets = []; flash = 0.6; go('land'); dropY = h0(); dropV = 0; void audio.sample('aparece'); },
    stop() { L.stop(); stage.style.transform = ''; },
  };
  function h0() { return cv.clientHeight * 0.27; }
}


