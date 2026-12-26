import '@fontsource-variable/baloo-2/wght.css';
import '@fontsource-variable/nunito/wght.css';
import './style.css';
import { adventure } from './adventure/game';
import { audio } from './core/audio';
import { Pet } from './core/pet';
import { dayKey, load, prefs } from './core/save';
import { curtain } from './core/ui';
import { frogs, gifts } from './games/games';
import { bricks, sled } from './games/winter';
import * as S from './screens/screens';

const app = document.getElementById('app')!, pet = new Pet();
const screens: Record<S.Name, S.Screen> = { intro: S.intro, daily: S.daily, home: S.home, arcade: S.arcade, settings: S.settings, gone: S.gone, frogs, gifts, bricks, sled, adventure: (root, p, go) => adventure(root, p, () => go('home')) };
let leave: (() => void) | undefined, now: S.Name | '' = '', moving = false;
const levels: number[] = [];
/** Grogu's needs only advance here. Long games and stories pause them, so nobody loses him by playing. */
const LIVE: string[] = ['home', 'arcade', 'settings', 'frogs'];

function mount(n: S.Name) {
  leave?.(); const old = app.firstElementChild; const root = document.createElement('div'); root.className = `screen s-${n}`;
  old?.remove(); app.append(root); now = n; pet.paused = document.hidden || !LIVE.includes(n); leave = screens[n](root, pet, go);
}
function go(n: S.Name) {
  if (moving) return; moving = true;
  void curtain(() => mount(n)).then(() => { moving = false; if (pet.gone && now !== 'gone') go('gone'); else celebrate(); });
}
/** Level-ups wait until the player is back on a calm screen. */
function celebrate() { if ((now === 'home' || now === 'arcade') && levels.length) { S.levelUp(Math.max(...levels)); levels.length = 0; } }

document.body.classList.toggle('xmas', prefs.xmas);
pet.addEventListener('level', (e) => { levels.push((e as CustomEvent).detail); setTimeout(() => !moving && celebrate(), 900); });
pet.addEventListener('gone', () => { document.querySelectorAll('.modal').forEach((m) => m.remove()); go('gone'); });
pet.addEventListener('spent', () => { document.querySelectorAll('.modal').forEach((m) => m.remove()); if (now !== 'home') go('home'); });
pet.addEventListener('danger', () => { if (now === 'home') void audio.sample('alerta'); });
let last = performance.now(); setInterval(() => { const t = performance.now(); pet.tick(Math.min(1, (t - last) / 1000)); last = t; }, 250);

for (const ev of ['pointerdown', 'keydown'] as const) addEventListener(ev, () => audio.unlock(), { capture: true });
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden) pet.paused = true; else if (LIVE.includes(now)) pet.paused = false; });
addEventListener('contextmenu', (e) => { if ((e.target as Element).closest('canvas,.pad,img')) e.preventDefault(); });
mount(pet.gone ? 'gone' : !load('introSeen', false) ? 'intro' : load('lastDaily', '') !== dayKey() ? 'daily' : 'home');
if (import.meta.env.PROD && 'serviceWorker' in navigator && top === self) navigator.serviceWorker.register('sw.js').catch(() => undefined);
if (import.meta.env.DEV) Object.assign(window, { __pet: pet, __go: go });
