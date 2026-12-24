import { audio } from './audio';
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const $ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => root.querySelector<T>(sel)!;
export const buzz = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* unsupported */ } };

const P: Record<string, string> = {
  back: 'M15 5l-7 7 7 7', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', pause: 'M8 5v14M16 5v14', lock: 'M7 11V8a5 5 0 0110 0v3M5 11h14v9H5z',
  gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-5-5-2-4 1 .4 2 4 2 4s1-3.600 2-4c3-1 3 4-2 4', play: 'M8 5l11 7-11 7z', clock: 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18',
};
export const icon = (n: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

export interface Loop { stop(): void }
/** requestAnimationFrame loop with a capped delta in seconds. */
export function loop(fn: (dt: number, t: number) => void): Loop {
  let id = 0, last = performance.now(), on = true;
  const f = (n: number) => { if (!on) return; const dt = Math.min(0.05, (n - last) / 1000); last = n; fn(dt, n / 1000); if (on) id = requestAnimationFrame(f); };
  id = requestAnimationFrame(f);
  return { stop() { on = false; cancelAnimationFrame(id); } };
}
export function fit(cv: HTMLCanvasElement, max = 2) {
  const d = Math.min(max, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  const W = Math.round(w * d), H = Math.round(h * d);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  return { w, h, d };
}
export function toast(text: string) {
  document.querySelectorAll('.toast').forEach((x) => x.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = text; document.body.append(t);
  setTimeout(() => t.classList.add('out'), 1900); setTimeout(() => t.remove(), 2300);
}
export function modal(html: string, cls = ''): { el: HTMLElement; close(): void } {
  const el = document.createElement('div'); el.className = 'modal ' + cls; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="sheet">${html}</div>`; document.body.append(el);
  el.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  return { el, close() { el.classList.add('out'); setTimeout(() => el.remove(), 220); } };
}

/* ---- Snow-curtain transition ---- */
let busy: Promise<void> = Promise.resolve();
export function curtain(swap: () => void | Promise<void>): Promise<void> {
  busy = busy.then(() => run(swap)).catch((e) => console.error(e));
  return busy;
}
async function run(swap: () => void | Promise<void>) {
  const cv = document.getElementById('wipe') as HTMLCanvasElement;
  if (reduced()) { document.body.classList.add('fade'); await wait(160); await swap(); document.body.classList.remove('fade'); return; }
  cv.style.display = 'block'; const { w, h, d } = fit(cv, 1.5), g = cv.getContext('2d')!;
  audio.fx('whoosh');
  const step = Math.max(70, Math.hypot(w, h) / 11), puffs: { x: number; y: number; r: number; o: number; c: string }[] = [];
  for (let y = -step; y < h + step; y += step * 0.8) for (let x = -step; x < w + step; x += step * 0.8)
    puffs.push({ x: x + Math.random() * step * 0.4, y: y + Math.random() * step * 0.4, r: step * (0.95 + Math.random() * 0.25), o: ((x / w + (1 - y / h)) / 2) * 0.55 + Math.random() * 0.08, c: ['#f7faff', '#eaf1ff', '#dbe6fb'][Math.floor(Math.random() * 3)] });
  const phase = (ms: number, inn: boolean) => new Promise<void>((done) => {
    const t0 = performance.now();
    const f = () => {
      const p = Math.min(1, (performance.now() - t0) / ms); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      for (const [lead, tint] of [[0.1, '#ffd35c'], [0.05, '#d8506a'], [0, '']] as const) for (const q of puffs) {
        const k = Math.max(0, Math.min(1, (p - Math.max(0, q.o) * 0.9 - (inn ? 0.1 - lead : lead)) / 0.37)), e = inn ? 1 - (1 - k) ** 3 : 1 - k ** 2;
        if (e > 0) { g.fillStyle = tint || q.c; g.beginPath(); g.arc(q.x, q.y, q.r * e, 0, 7); g.fill(); }
      }
      const s = inn ? Math.max(0, (p - 0.45) / 0.55) : Math.max(0, 1 - p / 0.35), z = Math.min(w, h) * 0.13 * (s * s * (3 - 2 * s)) * (inn ? 1 : 1 + p * 2);
      if (z > 0.5) { g.save(); g.translate(w / 2, h / 2); g.rotate((inn ? p : 1 + p) * 2.2); g.globalAlpha = inn ? 1 : s; for (const [c, m] of [['#ffcf55', 1], ['#fff3bf', 0.62]] as const) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, R = i % 2 ? z * 0.42 * m : z * m; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.fill(); } g.restore(); }
      p < 1 ? requestAnimationFrame(f) : done();
    };
    f(); setTimeout(done, ms + 600); // safety net when rAF is throttled
  });
  await phase(620, true);
  try { await swap(); } finally { await wait(60); await phase(640, false); cv.style.display = 'none'; }
}
