/** Safe localStorage wrapper: the app must keep working when storage is blocked. */
const mem: Record<string, string> = {};
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem('fabi.' + key) ?? mem[key];
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return mem[key] ? JSON.parse(mem[key]) : fallback;
  }
}
export function save(key: string, value: unknown) {
  mem[key] = JSON.stringify(value);
  try { localStorage.setItem('fabi.' + key, mem[key]); } catch { /* private mode */ }
}
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
export interface Prefs { music: number; sfx: number; xmas: boolean }
export const prefs: Prefs = { music: 0.6, sfx: 0.8, xmas: true, ...load<Partial<Prefs>>('prefs', {}) };
export const savePrefs = () => save('prefs', prefs);
