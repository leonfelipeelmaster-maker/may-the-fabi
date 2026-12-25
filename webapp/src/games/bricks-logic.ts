/** "Rompehielos": Fabi keeps a snowball in the air to free the gifts frozen in the ice. World is 100 x 150. */
export const W = 100, H = 150, COLS = 9, TOP = 12, BW = 10.4, BH = 7.4, LEFT = (W - COLS * BW) / 2, BOARD_Y = 131, R = 2.3;
/** Pictures made of ice: 1 thin, 2 thick, g frozen gift. */
export const LEVELS = [
  ['.11...11.', '11g1.1g11', '111111111', '111121111', '.1112111.', '..11111..', '...1g1...', '....1....'],
  ['....g....', '....1....', '...111...', '..11211..', '...111...', '..1g1g1..', '.1112111.', '111111111', '....2....'],
  ['.11.g.11.', '.1112111.', '..11111..', '111121111', '1g12221g1', '111121111', '..11111..', '.1112111.', '.11.g.11.'],
  ['.2222222.', '.2111112.', '.21g1....', '.21......', '.2111g...', '.21......', '.21......', '.2g......'],
  ['..11.11..', '.1gg1gg1.', '..11211..', '222222222', '111121111', '1g11211g1', '222222222', '111121111', '1111g1111'],
];
export type Power = 'wide' | 'ball' | 'life';
export interface Brick { x: number; y: number; hp: number; max: number; gift: boolean }
export interface Ball { x: number; y: number; vx: number; vy: number; held: boolean }
export interface Drop { x: number; y: number; k: Power }
export type Ev = { t: 'hit' | 'break' | 'board' | 'lose' | 'level' | 'win' | 'over' | 'wall'; x: number; y: number; gift?: boolean } | { t: 'power'; x: number; y: number; k: Power };
export interface State { x: number; wide: number; balls: Ball[]; bricks: Brick[]; drops: Drop[]; lives: number; score: number; level: number; combo: number; idle: number; over: boolean; won: boolean }

export const half = (s: State) => (s.wide > 0 ? 16 : 11);
const speed = (s: State) => 88 + s.level * 7;
const bricksOf = (n: number) => LEVELS[n].flatMap((row, r) => [...row].flatMap((c, i) => (c === '.' ? [] : [{ x: LEFT + i * BW, y: TOP + r * BH, hp: c === '2' ? 2 : 1, max: c === '2' ? 2 : 1, gift: c === 'g' }])));
const held = (s: { x: number }): Ball => ({ x: s.x, y: BOARD_Y - R, vx: 0, vy: 0, held: true });
export function create(): State { return { x: W / 2, wide: 0, balls: [held({ x: W / 2 })], bricks: bricksOf(0), drops: [], lives: 3, score: 0, level: 0, combo: 0, idle: 0, over: false, won: false }; }
export function launch(s: State, rnd = Math.random) { for (const b of s.balls) if (b.held) { const a = (rnd() - 0.5) * 0.9, v = speed(s); b.held = false; b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v; } }
export function aim(s: State, x: number) { const h = half(s); s.x = Math.max(h, Math.min(W - h, x)); }
/** Keeps the pace constant and avoids endless flat bounces. */
function tune(b: Ball, v: number) { const m = Math.hypot(b.vx, b.vy) || 1; b.vx *= v / m; b.vy *= v / m; const min = v * 0.32; if (Math.abs(b.vy) < min) { b.vy = min * (b.vy < 0 ? -1 : 1); b.vx = Math.sqrt(v * v - min * min) * (b.vx < 0 ? -1 : 1); } }

export function step(s: State, dt: number, rnd = Math.random): Ev[] {
  const ev: Ev[] = []; if (s.over || s.won) return ev;
  s.wide = Math.max(0, s.wide - dt); aim(s, s.x); const h = half(s), v = speed(s); if (s.balls.some((b) => !b.held)) s.idle += dt;
  for (const b of s.balls) {
    if (b.held) { b.x = s.x; continue; }
    const n = Math.max(1, Math.ceil((v * dt) / 1.2));
    for (let i = 0; i < n; i++) {
      b.x += (b.vx * dt) / n; b.y += (b.vy * dt) / n;
      if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); ev.push({ t: 'wall', x: b.x, y: b.y }); } if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); ev.push({ t: 'wall', x: b.x, y: b.y }); } if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); ev.push({ t: 'wall', x: b.x, y: b.y }); }
      if (b.vy > 0 && b.y > BOARD_Y - R && b.y < BOARD_Y + 3 && Math.abs(b.x - s.x) < h + R) { const a = Math.max(-1, Math.min(1, (b.x - s.x) / h)) * 1.05; b.y = BOARD_Y - R; b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v; s.combo = 0; ev.push({ t: 'board', x: b.x, y: b.y }); }
      for (const k of s.bricks) {
        const dx = b.x - Math.max(k.x, Math.min(k.x + BW, b.x)), dy = b.y - Math.max(k.y, Math.min(k.y + BH, b.y)); if (dx * dx + dy * dy >= R * R) continue;
        if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.abs(b.vx) * Math.sign(dx); else b.vy = Math.abs(b.vy) * (dy ? Math.sign(dy) : b.y < k.y + BH / 2 ? -1 : 1);
        k.hp--; s.idle = 0; s.combo++; const cx = k.x + BW / 2, cy = k.y + BH / 2; s.score += k.hp > 0 ? 5 : (k.gift ? 30 : 10) + Math.min(20, s.combo - 1); ev.push({ t: k.hp > 0 ? 'hit' : 'break', x: cx, y: cy, gift: k.gift });
        if (k.hp <= 0) { s.bricks.splice(s.bricks.indexOf(k), 1); if (k.gift) { const r = rnd(); s.drops.push({ x: cx, y: cy, k: r < 0.45 ? 'wide' : r < 0.86 ? 'ball' : 'life' }); } } break;
      }
    }
    if (s.idle > 9) { b.vx += (rnd() - 0.5) * v; b.vy -= v * 0.2; }
    tune(b, v);
  }
  if (s.idle > 9) s.idle = 5;
  s.drops = s.drops.filter((d) => {
    d.y += 34 * dt; if (d.y > BOARD_Y - 4 && d.y < BOARD_Y + 8 && Math.abs(d.x - s.x) < h + 4) {
      s.score += 25; ev.push({ t: 'power', x: d.x, y: d.y, k: d.k }); if (d.k === 'wide') s.wide = 14; else if (d.k === 'life') s.lives = Math.min(5, s.lives + 1); else { const f = s.balls.find((b) => !b.held); if (f && s.balls.length < 5) for (const m of [-1, 1]) { const c = { ...f, vx: f.vx * 0.6 + m * v * 0.5, vy: -Math.abs(f.vy) }; tune(c, v); s.balls.push(c); } } return false;
    } return d.y < H + 6;
  });
  s.balls = s.balls.filter((b) => b.y < H + 5);
  if (!s.bricks.length) { s.score += 100; if (s.level === LEVELS.length - 1) { s.won = true; ev.push({ t: 'win', x: W / 2, y: H / 2 }); } else { s.level++; s.bricks = bricksOf(s.level); s.balls = [held(s)]; s.drops = []; s.idle = 0; ev.push({ t: 'level', x: W / 2, y: H / 2 }); } }
  else if (!s.balls.length) { s.lives--; s.combo = 0; s.wide = 0; s.drops = []; s.idle = 0; if (s.lives <= 0) { s.over = true; ev.push({ t: 'over', x: s.x, y: H }); } else { s.balls = [held(s)]; ev.push({ t: 'lose', x: s.x, y: H }); } }
  return ev;
}
