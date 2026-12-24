import { audio } from '../core/audio';
import type { Pet } from '../core/pet';
import { load, save } from '../core/save';
import { $, buzz, curtain, fit, icon, loop, reduced } from '../core/ui';
import * as A from './art';
import * as Wd from './world';
import type { P } from './world';

interface Progress { talked: boolean; sparks: boolean[]; order: number[]; gate: boolean; boss: boolean; done: boolean; wins: number }
const freshRun = (wins = 0): Progress => ({ talked: false, sparks: [false, false, false], order: Wd.newOrder(), gate: false, boss: false, done: false, wins });
interface Foe extends P { r: number; hp: number; z: number; sq: number; c: number; st: 'rest' | 'aim' | 'hop' | 'dead'; k: number; vx: number; vy: number; flash: number; home: P; mad: boolean }
type BossMode = 'sleep' | 'hover' | 'aim' | 'roll' | 'stun' | 'jump' | 'shoot' | 'dead';
interface Part extends P { vx: number; vy: number; life: number; max: number; r: number; c: string; kind: 0 | 1 }
const MAXHP = 5, BOSSHP = 10;
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const near = (v: number, to: number, k: number, dt: number) => v + (to - v) * (1 - Math.exp(-k * dt));

export function adventure(root: HTMLElement, pet: Pet, exit: () => void): () => void {
  let pr: Progress = { ...freshRun(), ...load<Partial<Progress>>('quest', {}) };
  if (pr.done) pr = freshRun(pr.wins);
  const store = () => save('quest', pr);

  root.innerHTML = `<div class="adv"><canvas class="world" aria-label="Aventura"></canvas>
    <div class="hud"><div class="life" role="img"></div><div class="goal" aria-live="polite"></div><button class="round pause" aria-label="Pausa">${icon('pause')}</button></div>
    <div class="bossbar" hidden><b>Cascabelón</b><i><s></s></i></div>
    <div class="pad"><div class="stick" hidden><i></i></div><button class="act dash" aria-label="Esquivar">Esquivar</button><button class="act hit" aria-label="Atacar">Luz</button></div>
    <button class="talk" hidden></button><div class="keys">Flechas o WASD para moverte · Espacio: luz · Shift: esquivar · E: hablar</div></div>`;
  const cv = $<HTMLCanvasElement>(root, '.world'), g = cv.getContext('2d')!, hud = $(root, '.life'), goalEl = $(root, '.goal'), bar = $(root, '.bossbar'), talkBtn = $(root, '.talk'), stick = $(root, '.stick'), hitBtn = $(root, '.hit');
  const land = A.ground(), trees = A.forest(), dark = document.createElement('canvas'), dg = dark.getContext('2d')!;
  // pre-render tree variants: drawing hundreds of vector pines per frame is too slow on phones
  const pines = [0, 1, 2].map((v) => { const c = document.createElement('canvas'); c.width = 60 * 5; c.height = 78 * 5; const q = c.getContext('2d')!; q.scale(5, 5); A.pine(q, 30, 68, 1, v); return c; });

  const h = { x: Wd.SPAWN.x, y: Wd.SPAWN.y, r: 6, vx: 0, vy: 0, fx: 0, fy: 1, hp: MAXHP, walk: 0, swing: 0, cool: 0, dash: 0, dashCool: 0, inv: 0, kx: 0, ky: 0, struck: new Set<object>() };
  if (pr.gate && !pr.boss) Object.assign(h, Wd.YARD_SPAWN);
  const mkFoe = (p: P, i: number): Foe => ({ x: p.x, y: p.y, r: 8, hp: 2, z: 0, sq: 0, c: i, st: 'rest', k: Math.random() * 1.5, vx: 0, vy: 0, flash: 0, home: p, mad: false });
  const foes = Wd.FOES.map(mkFoe);
  const b = { x: Wd.ARENA.x, y: Wd.ARENA.y - 40, r: 24, hp: BOSSHP, mode: 'sleep' as BossMode, k: 0, z: 0, rot: 0, sq: 0, vx: 0, vy: 0, flash: 0, last: '', rolls: 0, shots: 0 };
  let parts: Part[] = [], shots: (P & { vx: number; vy: number; life: number })[] = [], rings: (P & { r: number; hit: boolean })[] = [], drops: (P & { t: number })[] = [], prize: (P & { t: number }) | null = null;
  let lit: number[] = pr.gate ? [...pr.order] : [], gateT = pr.gate ? 1 : 0, sealed = false, glow = 0, shake = 0, stop = 0, time = 0, zoom = 0, paused = false, ending = 0, over = false, leaving = false, hintT = 0, wrongT = 0;
  const cam = { x: h.x, y: h.y };
  const snow = Array.from({ length: reduced() ? 0 : 70 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 0.5 + (i % 5) * 0.28 }));

  const puff = (x: number, y: number, n: number, c: string[], sp = 70, kind: 0 | 1 = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = sp * (0.4 + Math.random() * 0.8), l = 0.35 + Math.random() * 0.45; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: l, max: l, r: 1.6 + Math.random() * 2.6, c: c[i % c.length], kind }); } if (parts.length > 260) parts = parts.slice(-260); };
  const jolt = (n: number) => { if (!reduced()) shake = Math.max(shake, n); };

  /* ---------- HUD ---------- */
  let shown = '';
  const nSparks = () => pr.sparks.filter(Boolean).length;
  const goal = (): { text: string; at: P | null } => {
    if (pr.boss) return { text: 'Lleva la estrella al gran árbol', at: Wd.TREE };
    if (!pr.talked) return { text: 'Habla con la abuela Canela', at: Wd.GRANNY };
    if (nSparks() < 3) { const at = Wd.SPARKS.filter((_, i) => !pr.sparks[i]).sort((p, q) => dist(p, h) - dist(q, h))[0]; return { text: `Encuentra las chispas de luz: ${nSparks()} de 3`, at }; }
    if (!pr.gate) return { text: 'Enciende los faroles en orden. Lee la piedra', at: { x: Wd.POEM.x, y: Wd.POEM.y - 40 } };
    if (b.mode === 'sleep') return { text: 'Cruza la puerta de hielo', at: Wd.GATE };
    return { text: b.mode === 'stun' ? '¡Está mareado! Pégale ahora' : 'Haz que Cascabelón choque contra los árboles', at: b };
  };
  const refresh = () => {
    const s = `${h.hp}|${goal().text}|${b.hp}|${b.mode === 'sleep' || b.mode === 'dead'}`; if (s === shown) return; shown = s;
    hud.innerHTML = Array.from({ length: MAXHP }, (_, i) => `<svg viewBox="-10 -10 20 20" class="${i < h.hp ? 'on' : ''}"><path d="M0-9L2.700-2.700 9 0 2.700 2.700 0 9-2.700 2.700-9 0-2.700-2.700z"/></svg>`).join('');
    hud.setAttribute('aria-label', `Vida: ${h.hp} de ${MAXHP}`); goalEl.textContent = goal().text;
    bar.hidden = b.mode === 'sleep' || b.mode === 'dead'; $(bar, 's').style.width = `${(b.hp / BOSSHP) * 100}%`;
  };

  /* ---------- dialogue ---------- */
  let dialog: { next(): void } | null = null;
  const say = (who: string, lines: string[], done?: () => void) => {
    const el = document.createElement('button'); el.className = 'say'; el.innerHTML = '<b></b><p></p><i>Continuar</i>'; $(root, '.adv').append(el); $(el, 'b').textContent = who; const p = $(el, 'p');
    let i = 0, n = 0, id = 0;
    const type = () => { n = 0; clearInterval(id); id = window.setInterval(() => { n += 2; p.textContent = lines[i].slice(0, n); if (n % 6 === 0) audio.fx('talk'); if (n >= lines[i].length) clearInterval(id); }, 34); };
    dialog = { next() { if (n < lines[i].length) { clearInterval(id); n = lines[i].length; p.textContent = lines[i]; return; } if (++i < lines.length) { audio.fx('tap'); type(); } else { clearInterval(id); el.remove(); dialog = null; done?.(); } } };
    el.addEventListener('click', () => dialog?.next()); type();
  };
  const nearby = (): { label: string; go: () => void } | null => {
    if (dialog || over || ending) return null;
    if (dist(h, Wd.GRANNY) < 34) return { label: 'Hablar', go: talkGranny };
    if (dist(h, { x: Wd.POEM.x + 44, y: Wd.POEM.y }) < 32) return { label: 'Leer', go: () => say('Piedra antigua', [Wd.poem(pr.order)]) };
    if (pr.boss && dist(h, Wd.TREE) < 48) return { label: 'Encender', go: finale };
    return null;
  };
  const talkGranny = () => {
    if (pr.boss) return say('Abuela Canela', ['¡Traes la estrella! Ponla en el gran árbol, corre.']);
    if (!pr.talked) return say('Abuela Canela', ['¡Fabi! Qué bueno que llegas. El gran árbol se apagó justo en Nochebuena.', 'Un cascabel gigante y gruñón se llevó la estrella detrás de la puerta de hielo, al norte.', 'Tu farol está débil. Junta tres chispas de luz en el bosque y podrás encender los faroles antiguos.', 'Cuidado con los esferines: saltan cuando te ven. Pégales con tu luz.'], () => { pr.talked = true; store(); audio.fx('spark'); });
    say('Abuela Canela', [nSparks() < 3 ? `Te faltan ${3 - nSparks()} chispas. Sigue la flechita dorada. Toma, chocolate caliente.` : pr.gate ? 'Dicen que Cascabelón se marea cuando rueda y choca. Toma, chocolate caliente.' : 'Los faroles del norte se encienden en orden. La piedra lo explica. Toma, chocolate caliente.'], () => { h.hp = MAXHP; audio.fx('heal'); });
  };

  /* ---------- hero ---------- */
  const hurt = (from: P) => {
    if (h.inv > 0 || h.dash > 0 || over || ending || prize) return;
    h.hp--; h.inv = 1.3; const d = dist(h, from) || 1; h.kx = ((h.x - from.x) / d) * 210; h.ky = ((h.y - from.y) / d) * 210; audio.fx('hurt'); buzz(60); jolt(5); stop = 0.07; puff(h.x, h.y - 10, 8, ['#fff', '#ffb3b3']);
    if (h.hp <= 0) lose();
  };
  const lose = () => {
    over = true; audio.fx('down'); audio.play('');
    setTimeout(() => { if (leaving) return; void curtain(() => {
      Object.assign(h, pr.gate ? Wd.YARD_SPAWN : Wd.SPAWN, { hp: MAXHP, kx: 0, ky: 0, inv: 1.5, swing: 0, dash: 0 }); Object.assign(cam, { x: h.x, y: h.y });
      Object.assign(b, { x: Wd.ARENA.x, y: Wd.ARENA.y - 40, hp: BOSSHP, mode: 'sleep', z: 0, rot: 0, k: 0, last: '', sq: 0 }); shots = []; rings = []; sealed = false; over = false; audio.play('world');
    }); }, 900);
  };
  const swing = () => {
    if (h.cool > 0 || over || ending) return; h.swing = 1; h.cool = 0.36; h.struck.clear(); audio.fx('swing');
  };
  const dash = () => { if (h.dashCool > 0 || over || ending) return; h.dash = 0.2; h.dashCool = 0.75; audio.fx('dash'); puff(h.x, h.y, 6, ['#fff', '#dce8ff'], 40, 0); };
  const press = (k: 'hit' | 'dash' | 'talk') => {
    if (paused || leaving) return; if (dialog) { if (k !== 'dash') dialog.next(); return; }
    const n = nearby(); if (k === 'talk') n?.go(); else if (k === 'dash') dash(); else swing();
  };
  const strike = () => {
    const c = { x: h.x + h.fx * 15, y: h.y - 5 + h.fy * 15 }, R = 19, once = (o: object) => !h.struck.has(o) && !!h.struck.add(o);
    for (const f of foes) if (f.st !== 'dead' && dist(c, { x: f.x, y: f.y - 6 }) < R + f.r && once(f)) {
      f.hp--; f.flash = 0.12; f.vx = h.fx * 190; f.vy = h.fy * 190; f.st = 'rest'; f.k = 0.55; f.z = 0; f.mad = true; stop = 0.045; jolt(2.5); audio.fx('hit'); puff(f.x, f.y - 8, 7, ['#fff', '#ffd76b']);
      if (f.hp <= 0) { f.st = 'dead'; puff(f.x, f.y - 8, 16, ['#ff9aa5', '#ffd76b', '#fff', '#86c5ff'], 110); audio.fx('gift'); if (h.hp < MAXHP && Math.random() < 0.6) drops.push({ x: f.x, y: f.y, t: 0 }); }
    }
    Wd.LANTERNS.forEach((l, i) => {
      if (dist(c, { x: l.x, y: l.y - 8 }) > R + 9 || !once(l)) return;
      if (pr.gate) return; if (nSparks() < 3) { audio.fx('bad'); if (hintT <= 0) { hintT = 4; say('Fabi', ['Mi luz es muy débil todavía. Necesito las tres chispas.']); } return; }
      const r = Wd.light(pr.order, lit, i); lit = r.lit; if (r.result === 'same') return;
      if (r.result === 'wrong') { audio.fx('bad'); wrongT = 0.6; jolt(2); return; }
      audio.fx('light'); puff(l.x, l.y - 25, 12, [Wd.LANTERN_KINDS[i].color, '#fff']);
      if (r.result === 'solved') { pr.gate = true; store(); pet.gainXp(20); setTimeout(() => audio.fx('solve'), 250); setTimeout(() => { audio.fx('gate'); jolt(4); }, 800); }
    });
    if (b.mode !== 'sleep' && b.mode !== 'dead' && dist(c, { x: b.x, y: b.y - 20 }) < R + 28 && b.z < 20 && once(b)) {
      if (b.mode === 'stun') { b.hp--; b.flash = 0.12; b.sq = 0.16; stop = 0.07; jolt(4); audio.fx('hit'); audio.fx('clang'); puff(b.x, b.y - 14, 12, ['#ffd76b', '#fff', '#ff9aa5'], 120); if (b.hp <= 0) bossDown(); }
      else { audio.fx('clang'); h.kx = -h.fx * 150; h.ky = -h.fy * 150; puff(c.x, c.y, 5, ['#fff']); }
    }
  };

  /* ---------- boss ---------- */
  const bossDown = () => {
    b.mode = 'dead'; b.k = 0; shots = []; rings = []; audio.play(''); buzz([40, 60, 120]); jolt(9); stop = 0.25;
    for (let i = 0; i < 5; i++) setTimeout(() => { if (leaving) return; puff(b.x + (Math.random() - 0.5) * 50, b.y - 20, 18, ['#ffd76b', '#fff', '#ff9aa5', '#cfeaff'], 150); audio.fx('gift'); }, i * 170);
    setTimeout(() => { if (!leaving) { prize = { x: b.x, y: b.y, t: 0 }; audio.fx('solve'); } }, 1100);
  };
  const think = (dt: number) => {
    const rage = b.hp <= BOSSHP / 2, dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy) || 1; b.k -= dt; b.flash -= dt; b.sq = near(b.sq, 0, 9, dt);
    const go = (m: BossMode, k: number) => { b.mode = m; b.k = k; };
    switch (b.mode) {
      case 'sleep': if (pr.gate && !pr.boss && h.y < Wd.ARENA.y + Wd.ARENA.ry - 20 && !over) { sealed = true; gateT = 0; audio.fx('gate'); go('hover', 1.4); audio.play('boss'); jolt(5); say('Cascabelón', ['¡TILÍN! ¡La estrella es mía! Brilla demasiado para una aldea tan chiquita.']); } break;
      case 'hover': b.rot = Math.sin(time * 5) * 0.08; b.z = Math.abs(Math.sin(time * 5)) * 5; Wd.move(b, (dx / d) * 34 * dt, (dy / d) * 34 * dt, false);
        if (b.k <= 0) { b.z = 0; const pick = b.last === 'aim' ? (Math.random() < 0.5 ? 'jump' : 'shoot') : 'aim'; b.last = pick; if (pick === 'aim') { b.rolls = rage ? 2 : 1; go('aim', 0.75); } else if (pick === 'jump') { go('jump', 0.95); b.vx = dx * 0.8; b.vy = dy * 0.8; audio.fx('dash'); } else { b.shots = rage ? 3 : 2; go('shoot', 0.5); } } break;
      case 'aim': b.sq = 0.12 + Math.sin(time * 40) * 0.03; b.vx = dx / d; b.vy = dy / d; if (b.k <= 0) { go('roll', 3); audio.fx('roll'); } break;
      case 'roll': { const v = (rage ? 285 : 235) * dt; b.rot += (b.vx >= 0 ? 1 : -1) * v / 24; if (Math.random() < 0.5) puff(b.x, b.y, 1, ['#fff', '#dce8ff'], 30, 0);
        if (Wd.move(b, b.vx * v, b.vy * v, false) || b.k <= 0) { audio.fx('quake'); audio.fx('clang'); jolt(8); buzz(40); puff(b.x + b.vx * 24, b.y - 14, 18, ['#fff', '#cfeaff'], 120, 0); b.sq = -0.2; b.rot = 0; if (--b.rolls > 0) go('aim', 0.5); else go('stun', rage ? 2.3 : 2.9); } break; }
      case 'stun': if (b.k <= 0) go('hover', rage ? 0.8 : 1.3); break;
      case 'jump': { const p = 1 - b.k / 0.95; b.z = Math.sin(Math.min(1, Math.max(0, p)) * Math.PI) * 90; Wd.move(b, b.vx * dt, b.vy * dt, false); if (b.k <= 0) { b.z = 0; b.sq = 0.28; audio.fx('quake'); jolt(7); rings.push({ x: b.x, y: b.y, r: 20, hit: false }); if (rage) setTimeout(() => { if (b.mode !== 'dead' && b.mode !== 'sleep') rings.push({ x: b.x, y: b.y, r: 20, hit: false }); }, 480); go('hover', 1.5); } break; }
      case 'shoot': if (b.k <= 0) { const n = rage ? 10 : 8, o = Math.random(); for (let i = 0; i < n; i++) { const a = ((i + o) / n) * 6.283; shots.push({ x: b.x, y: b.y - 6, vx: Math.cos(a) * 92, vy: Math.sin(a) * 92, life: 3.2 }); } audio.fx('shoot'); b.sq = -0.12; if (--b.shots > 0) b.k = 0.65; else go('hover', 1.2); } break;
    }
    if (b.mode !== 'sleep' && b.mode !== 'stun' && b.z < 14 && d < b.r + h.r + 1) hurt(b);
  };

  /* ---------- ending ---------- */
  const finale = () => {
    ending = 0.001; audio.play(''); audio.fx('light');
    setTimeout(() => !leaving && audio.play('finale'), 500); setTimeout(() => !leaving && audio.fx('win'), 2600);
    setTimeout(() => { if (leaving) return; pr.done = true; pr.wins++; store(); pet.gainXp(60, 25);
      say('Abuela Canela', ['¡Mira cómo brilla! Ya es Nochebuena otra vez.', 'La luz que encendiste hoy la llevabas tú desde el principio. Feliz Navidad.'], () => {
        const e = document.createElement('div'); e.className = 'fin'; e.innerHTML = '<h2>¡Feliz Navidad!</h2><p>Devolviste la estrella al gran árbol. Ganaste XP para Grogu.</p><button class="btn big">Volver a casa</button>'; $(root, '.adv').append(e); $(e, 'button').onclick = quit; $(e, 'button').focus(); }); }, 5200);
  };
  const quit = () => { if (leaving) return; leaving = true; audio.fx('back'); exit(); };

  /* ---------- update ---------- */
  const keys = new Set<string>(); let jx = 0, jy = 0;
  const update = (dt: number) => {
    time += dt; hintT -= dt; wrongT -= dt; const open = pr.gate && !sealed; gateT = open ? Math.min(1, gateT + dt * 0.9) : pr.gate ? 0 : gateT;
    if (ending) { ending += dt; glow = Math.min(1, Math.max(0, (ending - 0.6) / 3.2)); if (Math.random() < dt * 9 && glow > 0.5) puff(Wd.TREE.x + (Math.random() - 0.5) * 150, Wd.TREE.y - 60 - Math.random() * 90, 10, ['#ffd76b', '#ff9aa5', '#86c5ff', '#fff'], 80); }
    const frozen = !!dialog || over || !!ending;
    let mx = jx, my = jy; const K = (...a: string[]) => a.some((k) => keys.has(k));
    if (K('arrowleft', 'a')) mx -= 1; if (K('arrowright', 'd')) mx += 1; if (K('arrowup', 'w')) my -= 1; if (K('arrowdown', 's')) my += 1;
    const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; } if (frozen) mx = my = 0;
    if (m > 0.2 && !frozen && h.swing < 0.4) { const q = Math.hypot(mx, my); h.fx = mx / q; h.fy = my / q; }
    const ice = Wd.inEllipse(h, Wd.LAKE), v = h.dash > 0 ? 270 : h.swing > 0.3 ? 48 : 96, tx = h.dash > 0 ? h.fx * v : mx * v, ty = h.dash > 0 ? h.fy * v : my * v, grip = ice && h.dash <= 0 ? 2.4 : 16;
    h.vx = near(h.vx, tx, grip, dt); h.vy = near(h.vy, ty, grip, dt); h.kx = near(h.kx, 0, 9, dt); h.ky = near(h.ky, 0, 9, dt);
    Wd.move(h, (h.vx + h.kx) * dt, (h.vy + h.ky) * dt, open);
    const sp = m > 0.1 && !frozen ? Math.hypot(h.vx, h.vy) : 0, w0 = Math.floor(h.walk / Math.PI); if (sp > 12) { h.walk += dt * (sp / 96) * 11; if (Math.floor(h.walk / Math.PI) !== w0) audio.fx('step'); } else h.walk = 0;
    h.dash -= dt; h.dashCool -= dt; h.cool -= dt; h.inv -= dt; if (h.swing > 0) { h.swing = Math.max(0, h.swing - dt / 0.26); if (h.swing > 0.15 && h.swing < 0.85) strike(); }
    if (!frozen) {
      Wd.SPARKS.forEach((s, i) => { if (pr.talked && !pr.sparks[i] && dist(h, s) < 18) { pr.sparks[i] = true; store(); audio.fx('spark'); buzz(30); puff(s.x, s.y - 10, 22, ['#ffe48a', '#fff', '#ffc55a'], 100); pet.gainXp(10); if (nSparks() === 3) say('Fabi', ['¡Las tres chispas! Mi farol ya brilla fuerte. Ahora, a los faroles del norte.']); } });
      drops = drops.filter((d) => { d.t += dt; if (dist(h, d) > 15) return d.t < 14; h.hp = Math.min(MAXHP, h.hp + 1); audio.fx('heal'); puff(d.x, d.y - 6, 8, ['#ffb3b3', '#fff']); return false; });
      for (const f of foes) if (f.st !== 'dead') {
        f.k -= dt; f.flash -= dt; f.sq = near(f.sq, 0, 10, dt); const d = dist(f, h), see = d < 115 && !over;
        if (f.st === 'rest') { f.mad = see; f.vx = near(f.vx, 0, 7, dt); f.vy = near(f.vy, 0, 7, dt); if (f.k <= 0) { f.st = 'aim'; f.k = see ? 0.38 : 0.2; const a = see ? Math.atan2(h.y - f.y, h.x - f.x) : dist(f, f.home) > 60 ? Math.atan2(f.home.y - f.y, f.home.x - f.x) : Math.random() * 6.3, s = see ? 128 : 55; f.vx = Math.cos(a) * 0.01; f.vy = Math.sin(a) * 0.01; f.home = f.home; aimV.set(f, [Math.cos(a) * s, Math.sin(a) * s]); } }
        else if (f.st === 'aim') { f.sq = 0.24; if (f.k <= 0) { [f.vx, f.vy] = aimV.get(f)!; f.st = 'hop'; f.k = 0.46; f.sq = -0.16; } }
        else { f.z = Math.sin((1 - Math.max(0, f.k) / 0.46) * Math.PI) * 17; if (f.k <= 0) { f.z = 0; f.sq = 0.2; f.st = 'rest'; f.k = see ? 0.5 : 0.9 + Math.random(); f.vx *= 0.15; f.vy *= 0.15; if (see) puff(f.x, f.y, 3, ['#fff'], 26, 0); } }
        Wd.move(f, f.vx * dt, f.vy * dt, false); if (d < f.r + h.r - 1) hurt(f);
      }
      if (b.mode !== 'dead') think(dt);
      shots = shots.filter((s) => { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (dist(s, { x: h.x, y: h.y - 5 }) < 10) { hurt(s); if (h.dash <= 0) return false; } return s.life > 0 && !Wd.solid[Math.floor(s.y / Wd.T) * Wd.W + Math.floor(s.x / Wd.T)]; });
      rings = rings.filter((r) => { r.r += 135 * dt; if (!r.hit && Math.abs(Math.hypot(h.x - r.x, (h.y - r.y) / 0.72) - r.r) < 7) { if (h.dash > 0) r.hit = true; else if (h.inv <= 0) { r.hit = true; hurt(r); } } return r.r < 230; });
      if (prize && !leaving) { prize.t += dt; if (prize.t > 0.8 && dist(h, prize) < 26) { prize = null; pr.boss = true; sealed = false; store(); audio.fx('win'); over = true;
        void curtain(() => { Object.assign(h, Wd.SPAWN, { hp: MAXHP, vx: 0, vy: 0, fx: 0, fy: -1, y: Wd.SPAWN.y - 30 }); Object.assign(cam, { x: h.x, y: h.y }); over = false; audio.play('world'); }); } }
    }
    parts = parts.filter((p) => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy = p.vy * 0.95 + 60 * dt; return p.life > 0; }); shake = near(shake, 0, 9, dt);
  };
  const aimV = new Map<Foe, [number, number]>();

  /* ---------- draw ---------- */
  const draw = (dt: number) => {
    const { w, h: vh, d } = fit(cv), fight = b.mode !== 'sleep' && b.mode !== 'dead', want = Math.min(3.4, ending ? Math.min(w / 260, vh / 300) : fight ? Math.min(w / 290, vh / 300) : Math.min(w / 230, vh / 250));
    zoom = zoom ? near(zoom, want, 2.5, dt) : want; const vw = w / zoom, vv = vh / zoom;
    const focus = ending ? { x: Wd.TREE.x, y: Wd.TREE.y - 45 } : fight ? { x: h.x * 0.65 + b.x * 0.35, y: h.y * 0.65 + b.y * 0.35 } : { x: h.x + h.fx * 14, y: h.y + h.fy * 14 - 6 };
    cam.x = near(cam.x, focus.x, 5, dt); cam.y = near(cam.y, focus.y, 5, dt); const lim = (c: number, v: number, max: number) => (v >= max ? max / 2 : Math.max(v / 2, Math.min(max - v / 2, c)));
    const cx = lim(cam.x, vw, Wd.W * Wd.T) - vw / 2 + (Math.random() - 0.5) * shake, cy = lim(cam.y, vv, Wd.H * Wd.T) - vv / 2 + (Math.random() - 0.5) * shake, s = zoom * d;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2b6873'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(s, 0, 0, s, -cx * s, -cy * s); g.drawImage(land, 0, 0, Wd.W * Wd.T, Wd.H * Wd.T);
    const vis = (x: number, y: number, m = 50) => x > cx - m && x < cx + vw + m && y > cy - m && y < cy + vv + m + 60;
    for (const r of rings) { g.globalAlpha = Math.max(0, 1 - r.r / 230); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * 0.72, 0, 0, 7); g.stroke(); g.strokeStyle = '#7fb4ec'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
    if (b.mode === 'aim') { g.save(); g.translate(b.x, b.y - 6); g.rotate(Math.atan2(b.vy, b.vx)); const q = g.createLinearGradient(0, 0, 200, 0); q.addColorStop(0, 'rgba(240,90,110,.42)'); q.addColorStop(1, 'rgba(240,90,110,0)'); g.fillStyle = q; g.fillRect(0, -22, 200, 44); g.restore(); }

    const L: [number, () => void][] = [];
    for (const t of trees) if (vis(t.x, t.y)) L.push([t.y, () => { const near = !over && Math.abs(t.x - h.x) < 15 && t.y > h.y && t.y - h.y < 46; g.globalAlpha = near ? 0.55 : 1; g.drawImage(pines[t.v], t.x - 30 * t.s, t.y - 68 * t.s, 60 * t.s, 78 * t.s); g.globalAlpha = 1; }]);
    for (const o of Wd.HOUSES) if (vis(o.x, o.y, 80)) L.push([o.y, () => A.house(g, o.x, o.y, o.c)]);
    L.push([Wd.TREE.y, () => { const hide = !ending && Math.abs(h.x - Wd.TREE.x) < 40 && h.y < Wd.TREE.y && h.y > Wd.TREE.y - 120; g.globalAlpha = hide ? 0.55 : 1; A.bigTree(g, Wd.TREE.x, Wd.TREE.y, glow, time); g.globalAlpha = 1; }], [Wd.GRANNY.y, () => A.granny(g, Wd.GRANNY.x, Wd.GRANNY.y, time)], [Wd.POEM.y, () => A.stone(g, Wd.POEM.x + 44, Wd.POEM.y)], [Wd.GATE.y, () => A.gate(g, Wd.GATE.x, Wd.GATE.y, gateT)]);
    Wd.LANTERNS.forEach((l, i) => L.push([l.y, () => A.lantern(g, l.x + (wrongT > 0 ? Math.sin(time * 60) * 1.5 : 0), l.y, i, lit.includes(i), time)]));
    Wd.SPARKS.forEach((p, i) => { if (!pr.sparks[i]) L.push([p.y, () => { const f = Math.sin(time * 2.4 + i) * 3; g.globalAlpha = pr.talked ? 1 : 0.35; A.shade(g, p.x, p.y, 7); A.ell(g, p.x, p.y - 14 + f, 13, 13, 'rgba(255,220,120,.35)'); A.sparkle(g, p.x, p.y - 14 + f, 9, '#ffc94f', time); A.sparkle(g, p.x, p.y - 14 + f, 6, '#fff6d6', -time); g.globalAlpha = 1; }]); });
    for (const p of drops) L.push([p.y, () => { if (p.t < 11 || time * 8 % 2 > 0.8) A.cocoa(g, p.x, p.y - Math.abs(Math.sin(time * 3)) * 3); }]);
    for (const f of foes) if (f.st !== 'dead' && vis(f.x, f.y)) L.push([f.y, () => A.foe(g, f.x, f.y, { z: f.z, squash: f.sq, c: f.c, t: time, flash: f.flash > 0, mad: f.mad })]);
    if (!pr.boss && b.mode !== 'dead') L.push([b.y, () => A.boss(g, b.x, b.y, { z: b.z, rot: b.rot, squash: b.sq, stun: b.mode === 'stun', flash: b.flash > 0, t: time, rage: b.hp <= BOSSHP / 2, warn: b.mode === 'aim' || b.mode === 'roll' })]);
    if (prize) { const p = prize; L.push([p.y, () => { A.shade(g, p.x, p.y, 10); A.star(g, p.x, p.y - 22 + Math.sin(time * 3) * 4 - Math.max(0, 0.5 - p.t) * 80, 13, time); }]); }
    L.push([h.y, () => {
      if (h.inv > 0 && !over && Math.floor(time * 14) % 2) return; if (h.dash > 0) { g.globalAlpha = 0.3; A.hero(g, h.x - h.fx * 14, h.y - h.fy * 14, { dx: h.fx, dy: h.fy, walk: h.walk, swing: 0, t: time, lit: true }); g.globalAlpha = 1; }
      g.save(); if (over && h.hp <= 0) { g.translate(h.x, h.y); g.rotate(1.35); g.translate(-h.x, -h.y); }
      if (h.swing > 0.05) { const a = Math.atan2(h.fy, h.fx), p = 1 - h.swing; for (let i = 0; i < 9; i++) { const u = a - 1.5 + 3 * Math.max(0, p - i * 0.045); g.globalAlpha = (1 - i / 9) * 0.6; A.ell(g, h.x + Math.cos(u) * 23, h.y - 7 + Math.sin(u) * 23, 5.5 - i * 0.4, 5.5 - i * 0.4, i < 2 ? '#fffbe2' : '#ffd766'); } g.globalAlpha = 1; }
      A.hero(g, h.x, h.y, { dx: h.fx, dy: h.fy, walk: h.walk, swing: h.swing, t: time, lit: nSparks() === 3, hurt: h.inv > 0.9 || h.hp <= 0 }); if (pr.boss && !ending) A.star(g, h.x, h.y - 40 + Math.sin(time * 3) * 2, 7, time); g.restore();
    }]);
    L.sort((p, q) => p[0] - q[0]).forEach((l) => l[1]());
    for (const q of shots) A.flake(g, q.x, q.y - 4, 7, time);
    for (const p of parts) { g.globalAlpha = p.life / p.max; p.kind ? A.sparkle(g, p.x, p.y, p.r * 1.5, p.c, p.life * 6) : A.ell(g, p.x, p.y, p.r * 1.6, p.r * 1.6, p.c); } g.globalAlpha = 1;

    // dusk light: a tinted layer with soft holes where lamps shine
    const q = 0.25; dark.width = Math.ceil(w * q); dark.height = Math.ceil(vh * q); dg.fillStyle = `rgba(34,38,128,${0.36 - glow * 0.12})`; dg.fillRect(0, 0, dark.width, dark.height); dg.globalCompositeOperation = 'destination-out';
    const lamp = (x: number, y: number, r: number, a: number, tint = '') => { if (!vis(x, y, r)) return; const X = (x - cx) * zoom * q, Y = (y - cy) * zoom * q, R = r * zoom * q, k = dg.createRadialGradient(X, Y, 0, X, Y, R); k.addColorStop(0, `rgba(0,0,0,${a})`); k.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = k; dg.fillRect(X - R, Y - R, R * 2, R * 2); if (tint) glows.push([x, y, r * 0.8, tint]); };
    const glows: [number, number, number, string][] = []; lamp(h.x, h.y - 10, 78 + nSparks() * 14 + Math.sin(time * 4) * 2, 0.95, '255,205,120'); for (const o of Wd.HOUSES) lamp(o.x, o.y - 5, 78, 0.85, '255,190,100');
    Wd.LANTERNS.forEach((l, i) => lit.includes(i) && lamp(l.x, l.y - 24, 55, 0.9, '255,214,130')); Wd.SPARKS.forEach((p, i) => !pr.sparks[i] && lamp(p.x, p.y - 12, 60, 0.9, '255,220,130')); lamp(Wd.GRANNY.x, Wd.GRANNY.y - 10, 44, 0.7);
    if (glow) lamp(Wd.TREE.x, Wd.TREE.y - 60, 60 + glow * 170, glow, '255,214,140'); if (fight || prize) lamp(Wd.ARENA.x, Wd.ARENA.y, 260, 0.55); if (prize) lamp(prize.x, prize.y - 20, 80, 1, '255,220,130'); for (const f of foes) f.st !== 'dead' && lamp(f.x, f.y - 8, 24, 0.5);
    dg.globalCompositeOperation = 'source-over'; g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(dark, 0, 0, w, vh); g.globalCompositeOperation = 'lighter';
    for (const [x, y, r, t] of glows) { const X = (x - cx) * zoom, Y = (y - cy) * zoom, R = r * zoom, k = g.createRadialGradient(X, Y, 0, X, Y, R); k.addColorStop(0, `rgba(${t},.17)`); k.addColorStop(1, `rgba(${t},0)`); g.fillStyle = k; g.fillRect(X - R, Y - R, R * 2, R * 2); } g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(255,255,255,.85)'; for (const f of snow) { f.y += dt * 0.045 * f.s * (1.4 + f.s); f.x += Math.sin(time * 0.7 + f.s * 9) * dt * 0.012; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); } const X = (((f.x - (cx / vw) * f.s * 0.5) % 1) + 1) % 1, Y = (((f.y - (cy / vv) * f.s * 0.5) % 1) + 1) % 1; g.beginPath(); g.arc(X * w, Y * vh, f.s * 1.7, 0, 7); g.fill(); }
    // guide arrow
    const at = goal().at; if (at && !dialog && !ending && !over && !prize && !(at === b && vis(b.x, b.y, -20))) { const X = (at.x - cx) * zoom, Y = (at.y - 20 - cy) * zoom, off = X < 20 || X > w - 20 || Y < 70 || Y > vh - 20; const a = off ? Math.atan2(at.y - h.y, at.x - h.x) : Math.PI / 2, bx = off ? (h.x - cx) * zoom + Math.cos(a) * 46 * zoom : X, by = off ? (h.y - 8 - cy) * zoom + Math.sin(a) * 46 * zoom : Y - (at === Wd.TREE ? 130 : at === b ? 60 : 26) * zoom + Math.sin(time * 5) * 4; g.save(); g.translate(bx, by); g.rotate(a); A.poly(g, [13, 0, -7, -10, -3, 0, -7, 10], '#ffd35c'); g.strokeStyle = '#6b3f4e'; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); g.restore(); }
  };

  /* ---------- input ---------- */
  const setPause = (v: boolean) => {
    if (leaving || v === paused || $(root, '.fin')) return; paused = v; keys.clear(); jx = jy = 0; stick.hidden = true; root.querySelector('.menu')?.remove(); if (!v) return;
    const m = document.createElement('div'); m.className = 'fin menu'; m.innerHTML = '<h2>Pausa</h2><p>Tu avance se guarda solo.</p><button class="btn big go">Seguir jugando</button><button class="btn ghost out">Volver a casa</button>'; $(root, '.adv').append(m);
    $(m, '.go').onclick = () => { audio.fx('tap'); setPause(false); }; $(m, '.out').onclick = quit; $(m, '.go').focus();
  };
  const down = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase(); if (k === 'escape' || k === 'p') return setPause(!paused); if (paused || $(root, '.fin')) return;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'enter', 'shift'].includes(k)) e.preventDefault(); keys.add(k); if (e.repeat) return;
    if (k === ' ' || k === 'j') press('hit'); else if (k === 'shift' || k === 'k') press('dash'); else if (k === 'e' || k === 'enter') press('talk');
  };
  const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const blur = () => { keys.clear(); jx = jy = 0; }; const vis = () => { if (document.hidden && !ending) setPause(true); };
  addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur); document.addEventListener('visibilitychange', vis);
  let pid = -1, ox = 0, oy = 0; const pad = $(root, '.pad');
  pad.addEventListener('pointerdown', (e) => { if (e.target !== pad || pid >= 0) return; if (dialog) { dialog.next(); return; } if (e.pointerType === 'mouse') { press('hit'); return; } pid = e.pointerId; pad.setPointerCapture(pid); ox = e.clientX; oy = e.clientY; stick.hidden = false; stick.style.transform = `translate(${ox}px,${oy}px)`; $(stick, 'i').style.transform = ''; });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; const dx = e.clientX - ox, dy = e.clientY - oy, l = Math.hypot(dx, dy), k = Math.min(1, l / 44); jx = l > 6 ? (dx / l) * k : 0; jy = l > 6 ? (dy / l) * k : 0; $(stick, 'i').style.transform = `translate(${jx * 40}px,${jy * 40}px)`; });
  const lift = (e: PointerEvent) => { if (e.pointerId === pid) { pid = -1; jx = jy = 0; stick.hidden = true; } }; pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
  hitBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); press('hit'); }); $(root, '.dash').addEventListener('pointerdown', (e) => { e.preventDefault(); press('dash'); });
  talkBtn.addEventListener('click', () => press('talk')); $(root, '.pause').onclick = () => { audio.fx('tap'); setPause(true); };

  audio.play('world'); refresh(); setTimeout(() => root.querySelector('.keys')?.classList.add('out'), 7000);
  const L = loop((dt) => { if (paused) return; if (stop > 0) stop -= dt; else update(dt); draw(dt); refresh(); const n = nearby(); talkBtn.hidden = !n; if (n && talkBtn.textContent !== n.label) talkBtn.textContent = n.label; });
  if (import.meta.env.DEV) (window as any).__adv = { h, b, foes, press, keys, get pr() { return pr; }, get dialog() { return dialog; }, get lit() { return lit; }, get prize() { return prize; }, get over() { return over; }, Wd };
  return () => { leaving = true; L.stop(); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur); document.removeEventListener('visibilitychange', vis); };
}
