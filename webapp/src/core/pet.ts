import { dayKey, load, save } from './save';

export type Mood = 'feliz' | 'cansado' | 'dormido' | 'hambriento' | 'comiendo' | 'jugando' | 'triste' | 'enfermo' | 'fuerza';
export type Action = 'comer' | 'jugar' | 'dormir' | 'banar' | 'fuerza';
export type Stat = 'hambre' | 'felicidad' | 'energia' | 'salud';
export const SESSION = 600; // seconds of pet time per day
export const FROG_LEVEL = 3, BRICKS_LEVEL = 4, GIFTS_LEVEL = 6, SLED_LEVEL = 8;

interface Data {
  hambre: number; felicidad: number; energia: number; salud: number;
  nivel: number; xp: number; meta: number; left: number; day: string;
  streak: number; claimed: boolean; losses: number;
}
const fresh = (): Data => ({ hambre: 80, felicidad: 80, energia: 80, salud: 80, nivel: 1, xp: 0, meta: 100, left: SESSION, day: '', streak: 0, claimed: false, losses: 0 });
const clamp = (v: number) => Math.max(0, Math.min(100, v));

interface ActionDef { label: string; icon: string; xp: number; secs: number; mood: Mood; gain: Partial<Record<Stat, number>>; needsGrown?: boolean }
export const ACTIONS: Record<Action, ActionDef> = {
  comer: { label: 'Comer', icon: 'cute_bowl', xp: 10, secs: 5, mood: 'comiendo', gain: { hambre: 25, salud: 5 } },
  jugar: { label: 'Jugar', icon: 'cute_controller_game', xp: 15, secs: 5, mood: 'jugando', gain: { felicidad: 20, energia: -10 }, needsGrown: true },
  dormir: { label: 'Dormir', icon: 'sleepy_moon', xp: 8, secs: 6, mood: 'dormido', gain: { energia: 30 } },
  banar: { label: 'Bañar', icon: 'small_bath', xp: 12, secs: 7.3, mood: 'feliz', gain: { salud: 20, felicidad: 10 } },
  fuerza: { label: 'Fuerza', icon: 'cute_frog', xp: 20, secs: 5.3, mood: 'fuerza', gain: { felicidad: 15 }, needsGrown: true },
};

/** Same rules as the original Flutter GroguState; time only advances through tick(). */
export class Pet extends EventTarget {
  d: Data = fresh();
  started = false;
  gone = false;
  paused = false;
  acting: Action | null = null;
  private decay = 0;
  private actLeft = 0;

  constructor(restore = true, now = new Date()) {
    super();
    if (restore) this.d = { ...fresh(), ...load<Partial<Data>>('pet', {}) };
    this.newDay(now);
    this.gone = this.lowest <= 0;
  }
  private emit(type: string, detail?: unknown) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  private store() { save('pet', this.d); this.emit('change'); }

  newDay(now = new Date()) {
    const today = dayKey(now);
    if (this.d.day === today) return;
    const y = new Date(now); y.setDate(y.getDate() - 1);
    this.d.streak = this.d.day === dayKey(y) ? this.d.streak + 1 : 1;
    this.d.day = today; this.d.left = SESSION; this.d.claimed = false; this.started = false;
    save('pet', this.d);
  }
  get lowest() { const d = this.d; return Math.min(d.hambre, d.felicidad, d.energia, d.salud); }
  get spent() { return this.d.left <= 0; }
  get grown() { return this.d.nivel > 10; }
  get stage() { return this.d.nivel <= 10 ? 'Bebé Grogu' : this.d.nivel <= 25 ? 'Grogu Aprendiz' : 'Grogu Maestro Jedi'; }
  get bonus() { return 20 + Math.min(50, this.d.streak * 5); }
  get mood(): Mood {
    if (this.acting) return ACTIONS[this.acting].mood;
    const d = this.d;
    if (d.salud < 30) return 'enfermo';
    if (d.hambre < 20) return 'hambriento';
    if (d.energia < 10) return 'dormido';
    if (d.energia < 20) return 'cansado';
    if (d.felicidad < 20) return 'triste';
    return 'feliz';
  }
  get warning(): string | null {
    const d = this.d;
    if (d.salud < 20) return 'Si no cuidas a Grogu, podría irse';
    if (d.hambre < 20) return 'Grogu tiene mucha hambre, ¡dale de comer!';
    if (d.energia < 20) return 'Grogu está agotado, ¡necesita dormir!';
    if (d.felicidad < 20) return 'Grogu está muy triste, ¡hazle caso!';
    return null;
  }

  tick(dt: number, now = new Date()) {
    if (this.paused || this.gone) return;
    if (this.d.day !== dayKey(now)) { this.newDay(now); this.emit('change'); }
    if (this.acting && (this.actLeft -= dt) <= 0) {
      const a = this.acting; this.acting = null;
      this.gainXp(ACTIONS[a].xp); this.emit('acted', a);
    }
    if (this.spent) return;
    if (this.started) {
      const before = Math.ceil(this.d.left);
      this.d.left = Math.max(0, this.d.left - dt);
      if (Math.ceil(this.d.left) !== before) this.store();
      if (this.spent) { this.emit('spent'); return; }
    }
    this.decay += dt;
    while (this.decay >= 10) {
      this.decay -= 10;
      const d = this.d;
      d.hambre = clamp(d.hambre - 2.3); d.felicidad = clamp(d.felicidad - 1.15); d.energia = clamp(d.energia - 1.73);
      if (Math.min(d.hambre, d.energia, d.felicidad) < 20) d.salud = clamp(d.salud - 0.58);
      if (this.lowest <= 0) { this.gone = true; d.losses++; this.store(); this.emit('gone'); return; }
      this.store();
      if (this.lowest < 20) this.emit('danger');
    }
  }
  act(a: Action): boolean {
    const def = ACTIONS[a];
    if (this.acting || this.spent || this.gone || (def.needsGrown && !this.grown)) return false;
    this.started = true; this.acting = a; this.actLeft = def.secs;
    for (const [k, v] of Object.entries(def.gain) as [Stat, number][]) this.d[k] = clamp(this.d[k] + v);
    this.store(); this.emit('act', a);
    return true;
  }
  gainXp(n: number, happy = 0) {
    const d = this.d; let up = false;
    d.xp += n; d.felicidad = clamp(d.felicidad + happy);
    while (d.xp >= d.meta) { d.xp -= d.meta; d.nivel++; d.meta = d.nivel <= 10 ? 100 : 150; up = true; }
    this.store();
    if (n) this.emit('xp', n);
    if (up) this.emit('level', d.nivel);
  }
  claim() { if (this.d.claimed) return; this.d.claimed = true; this.gainXp(this.bonus, 15); }
  restart() {
    const { losses, day, streak, claimed } = this.d;
    this.d = { ...fresh(), losses, day, streak, claimed };
    this.gone = this.started = false; this.acting = null; this.decay = 0; this.store();
  }
  /** Codes are compatible in both directions with the Flutter app. */
  exportCode() {
    const { hambre, felicidad, energia, salud, nivel, xp, meta } = this.d;
    return btoa(JSON.stringify({ hambre, felicidad, energia, salud, nivel, xp, xpParaSiguienteNivel: meta })).replace(/(.{6})(?=.)/g, '$1 ');
  }
  importCode(code: string): boolean {
    try {
      const o = JSON.parse(atob(code.replace(/[\s-]/g, '')));
      const stats = [o.hambre, o.felicidad, o.energia, o.salud];
      if (!stats.every((n) => Number.isFinite(n) && n > 0 && n <= 100)) return false;
      if (![o.nivel, o.xp, o.xpParaSiguienteNivel].every(Number.isInteger) || o.nivel < 1 || o.nivel > 999 || o.xp < 0 || o.xpParaSiguienteNivel < 1) return false;
      const [hambre, felicidad, energia, salud] = stats;
      Object.assign(this.d, { hambre, felicidad, energia, salud, nivel: o.nivel, xp: o.xp, meta: o.nivel <= 10 ? 100 : 150 });
      this.gone = false; this.gainXp(0);
      return true;
    } catch { return false; }
  }
}
