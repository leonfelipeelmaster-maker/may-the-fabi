import { audio } from '../core/audio';
import { esCumple, fraseDelDia } from '../core/messages';
import { ACTIONS, BRICKS_LEVEL, FROG_LEVEL, GIFTS_LEVEL, SLED_LEVEL, type Action, type Pet } from '../core/pet';
import { dayKey, prefs, save, savePrefs } from '../core/save';
import { backdrop, banner } from '../core/scene';
import { care, preloadCare } from '../core/care';
import { giftShow } from '../core/show';
import { cardArt } from '../games/winter';
import { $, buzz, icon, modal, toast } from '../core/ui';

export type Name = 'intro' | 'daily' | 'home' | 'arcade' | 'settings' | 'gone' | 'adventure' | 'frogs' | 'gifts' | 'bricks' | 'sled';
export type Go = (n: Name) => void;
export type Screen = (root: HTMLElement, pet: Pet, go: Go) => () => void;
const img = (n: string, alt = '') => `<img src="img/${n}.webp" alt="${alt}" draggable="false">`;
const STATS = [['hambre', 'Hambre', 'bowl_food'], ['felicidad', 'Felicidad', 'cute_heart'], ['energia', 'Energía', 'sleepy_moon'], ['salud', 'Salud', 'cute_star']] as const;
const MOOD: Record<string, string> = { feliz: 'Grogu está feliz', cansado: 'Grogu está cansado...', dormido: 'Grogu está dormido... zzz', hambriento: '¡Grogu tiene hambre!', comiendo: 'Grogu está comiendo', jugando: '¡Grogu está jugando!', triste: 'Grogu está triste...', enfermo: 'Grogu no se siente bien', fuerza: 'Grogu usa la Fuerza...' };
const LEVEL_NOTE: Record<number, string> = { 5: 'Así como cuidas a Grogu, cuídate a ti misma cada día. 💚', 10: '10 niveles de constancia. Eres increíble, Fabi. 🥹', 15: 'La fuerza está contigo, y también la constancia. ⭐', 20: '20 niveles. Grogu te ama tanto como yo te aprecio. 💜', 25: 'Eres Grogu Maestra. Nada te detiene cuando te propones algo. 🌙' };

const spr = (m: string, f: number) => `img/${m}_${f}.webp`;

function confetti(root: HTMLElement) { const c = document.createElement('div'); c.className = 'confetti'; c.innerHTML = Array.from({ length: 44 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#ffd35c', '#ff7b87', '#86c5ff', '#8ee6ac'][i % 4]};animation-delay:${Math.random() * 0.8}s;animation-duration:${2 + Math.random() * 1.6}s"></i>`).join(''); root.append(c); setTimeout(() => c.remove(), 4600); }

export const intro: Screen = (root, _pet, go) => {
  root.innerHTML = `<div class="stage"><canvas class="bg"></canvas><canvas class="bg fx"></canvas></div><main class="intro"><p class="hint" hidden>Toca el regalo</p><button class="tapgift" aria-label="Abrir el regalo" hidden></button><button class="skip" hidden>Saltar</button></main>`;
  const off = backdrop($(root, '.bg')), tap = $(root, '.tapgift'), hint = $(root, '.hint'), skip = $(root, '.skip');
  const show = giftShow($(root, '.fx'), $(root, '.stage'), {
    ready() { tap.hidden = hint.hidden = false; },
    done() { skip.hidden = true; const e = document.createElement('div'); e.className = 'finale'; e.innerHTML = `<h1 class="title">${'May the Fabi be with you'.split(' ').map((w, i) => `<span style="animation-delay:${i * 0.13}s">${w}</span>`).join(' ')}</h1><button class="btn big rise late">Empezar</button>`; $(root, 'main').append(e); $(e, '.btn').onclick = () => { audio.fx('pop'); save('introSeen', true); go('daily'); }; },
  });
  tap.onclick = () => { tap.hidden = hint.hidden = true; skip.hidden = false; show.open(); }; skip.onclick = () => { skip.hidden = true; show.skip(); };
  return () => { show.stop(); off(); audio.hush(); };
};

export const daily: Screen = (root, _pet, go) => {
  const text = fraseDelDia(); save('lastDaily', dayKey()); audio.play('home');
  root.innerHTML = `<canvas class="bg"></canvas><main class="center"><h1 class="title">${esCumple() ? '¡Feliz cumpleaños!' : 'Mensaje de hoy'}</h1><div class="pop hello">${img('feliz_1', 'Grogu')}</div><div class="bubble rise"></div><button class="btn big rise late">¡Gracias, Grogu!</button></main>`;
  $(root, '.bubble').textContent = text; if (esCumple()) confetti(root); $(root, '.btn').onclick = () => { audio.fx('pop'); go('home'); };
  return backdrop($(root, '.bg'));
};

export const home: Screen = (root, pet, go) => {
  audio.play('home');
  root.innerHTML = `<canvas class="bg"></canvas><canvas class="bg care"></canvas><main class="home">
    <header><div class="lvl"><b></b><span></span><i><s></s></i></div><button class="round bonus" aria-label="Reclamar bono diario">${icon('gift')}</button><button class="round cfg" aria-label="Ajustes">${icon('gear')}</button></header>
    <section class="scene"><p class="mood" aria-live="polite"></p><button class="pet" aria-label="Acariciar a Grogu"><span class="halo"></span><img alt="Grogu" draggable="false"></button></section>
    <section class="panel"><div class="stats">${STATS.map(([k, l, i]) => `<div class="stat" data-k="${k}">${img(i)}<div><span>${l}</span><i role="meter" aria-label="${l}" aria-valuemin="0" aria-valuemax="100"><s></s></i></div></div>`).join('')}</div>
      <div class="acts">${(Object.keys(ACTIONS) as Action[]).map((a) => `<button data-a="${a}">${img(ACTIONS[a].icon)}<span>${ACTIONS[a].label}</span></button>`).join('')}</div><p class="time">${icon('clock')}<span></span></p>
      <button class="quest"><canvas></canvas><span><b>${prefs.xmas ? 'La estrella de Nochebuena' : 'La estrella perdida'}</b><small>Aventura</small></span></button><button class="btn wide arc">Minijuegos</button></section></main>`;
  const bg = backdrop($(root, '.bg'), innerWidth >= 860 ? 0.68 : 0.36), bn = banner($(root, '.quest canvas')), im = $<HTMLImageElement>(root, '.pet img'); let f = 1, src = '';
  preloadCare(); const show = care($(root, '.care'), $(root, '.pet'), (a) => ACTIONS[a].secs);
  const face = () => { const s = spr(pet.mood, f); if (s !== src) im.src = src = s; };
  const draw = () => {
    const d = pet.d, cd = Math.ceil(d.left); $(root, '.lvl b').textContent = `Nivel ${d.nivel}`; $(root, '.lvl span').textContent = `${pet.stage} · ${d.xp}/${d.meta} XP`; $(root, '.lvl s').style.width = `${(d.xp / d.meta) * 100}%`;
    for (const [k] of STATS) { const e = $(root, `[data-k=${k}]`), v = Math.round(d[k]); $(e, 's').style.width = v + '%'; $(e, 'i').setAttribute('aria-valuenow', String(v)); e.classList.toggle('low', v < 20); }
    $(root, '.mood').textContent = pet.spent ? 'Así como Grogu necesita descanso, tú también. Vuelve mañana 💜' : pet.acting === 'banar' ? '¡Hora del baño!' : pet.acting ? MOOD[pet.mood] : pet.warning ?? MOOD[pet.mood]; $(root, '.mood').classList.toggle('warn', !pet.spent && !pet.acting && !!pet.warning);
    root.querySelectorAll<HTMLButtonElement>('.acts button').forEach((b) => { const a = b.dataset.a as Action, lock = !!ACTIONS[a].needsGrown && !pet.grown; b.disabled = pet.spent || lock || !!pet.acting; b.classList.toggle('on', pet.acting === a); b.classList.toggle('lock', lock); $(b, 'span').textContent = lock ? 'Nivel 11' : ACTIONS[a].label; });
    $(root, '.time span').textContent = pet.spent ? 'Tiempo de cuidado agotado. La aventura sigue abierta' : pet.started ? `Tiempo de hoy: ${Math.floor(cd / 60)}:${String(cd % 60).padStart(2, '0')}` : 'Tienes 10 minutos de cuidado al día';
    const arc = $<HTMLButtonElement>(root, '.arc'); arc.disabled = d.nivel < FROG_LEVEL || pet.spent; arc.textContent = d.nivel < FROG_LEVEL ? 'Minijuegos en nivel 3' : 'Minijuegos'; $(root, '.bonus').hidden = d.claimed; $(root, '.pet').dataset.s = pet.acting ?? ''; $(root, '.pet').style.setProperty('--z', d.nivel <= 10 ? '1' : d.nivel <= 25 ? '1.12' : '1.22'); face();
  };
  const xp = (e: Event) => { const s = document.createElement('div'); s.className = 'xp'; s.textContent = `+${(e as CustomEvent).detail} XP`; $(root, '.scene').append(s); audio.fx('xp'); setTimeout(() => s.remove(), 1500); };
  const act = (e: Event) => { const a = (e as CustomEvent).detail as Action; void audio.sample(a); buzz(20); show.play(a); };
  const acted = () => { show.end(); draw(); };
  pet.addEventListener('change', draw); pet.addEventListener('acted', acted); pet.addEventListener('act', draw); pet.addEventListener('act', act); pet.addEventListener('xp', xp);
  root.querySelectorAll<HTMLButtonElement>('.acts button').forEach((b) => (b.onclick = () => pet.act(b.dataset.a as Action)));
  $(root, '.pet').onclick = (e) => { const p = $(root, '.pet'), b = p.getBoundingClientRect(); show.poke(e.clientX || b.left + b.width / 2, e.clientY || b.top + b.height / 2); if (show.on) return; p.classList.remove('boing'); void p.offsetWidth; p.classList.add('boing'); audio.fx('pop'); };
  $(root, '.bonus').onclick = () => { const n = pet.bonus; pet.claim(); void audio.sample('celebrar'); confetti(root); toast(`Bono diario: +${n} XP. Racha de ${pet.d.streak} ${pet.d.streak === 1 ? 'día' : 'días'}`); };
  for (const [s, n] of [['.cfg', 'settings'], ['.quest', 'adventure'], ['.arc', 'arcade']] as const) $(root, s).onclick = () => { audio.fx('tap'); go(n); };
  const id = setInterval(() => { f = 3 - f; face(); }, 800); draw();
  return () => { bg(); bn(); clearInterval(id); pet.removeEventListener('change', draw); show.stop(); pet.removeEventListener('acted', acted); pet.removeEventListener('act', draw); pet.removeEventListener('act', act); pet.removeEventListener('xp', xp); };
};

export const arcade: Screen = (root, pet, go) => {
  audio.play('home'); const card = (n: string, pic: string, t: string, p: string, lv: number) => `<button class="game" data-g="${n}" ${pet.d.nivel < lv ? 'disabled' : ''}>${pic ? img(pic) : `<canvas data-art="${n}"></canvas>`}<span><b>${t}</b><small>${pet.d.nivel < lv ? `Se abre en nivel ${lv}` : p}</small></span></button>`;
  root.innerHTML = `<canvas class="bg"></canvas><main class="page"><header><button class="round" aria-label="Volver">${icon('back')}</button><h1>Minijuegos</h1></header>${card('frogs', 'cute_frog', 'Atrapa la rana', 'Tócalas antes de que se escapen.', FROG_LEVEL)}${card('bricks', '', 'Rompehielos', 'Rebota la bola de nieve y libera los regalos.', BRICKS_LEVEL)}${card('gifts', 'caja_sorpresa', 'Taller de regalos', 'Junta grupos del mismo color y despeja la mesa.', GIFTS_LEVEL)}${card('sled', '', 'El trineo de Grogu', 'Acomoda los regalos y llena cada fila.', SLED_LEVEL)}</main>`; root.querySelectorAll<HTMLCanvasElement>('[data-art]').forEach((c) => cardArt(c, c.dataset.art!));
  $(root, '.round').onclick = () => { audio.fx('back'); go('home'); }; root.querySelectorAll<HTMLElement>('.game').forEach((b) => (b.onclick = () => { audio.fx('tap'); go(b.dataset.g as Name); }));
  return backdrop($(root, '.bg'));
};

export const settings: Screen = (root, pet, go) => {
  const n = pet.d.losses;
  root.innerHTML = `<canvas class="bg"></canvas><main class="page"><header><button class="round" aria-label="Volver">${icon('back')}</button><h1>Ajustes</h1></header>
    <section class="card"><label>Música <input id="mus" type="range" min="0" max="1" step=".05" value="${prefs.music}"></label><label>Efectos <input id="sfx" type="range" min="0" max="1" step=".05" value="${prefs.sfx}"></label><label>Modo navideño <input id="xm" type="checkbox" role="switch" ${prefs.xmas ? 'checked' : ''}></label></section>
    <section class="card"><h2>Guardar progreso</h2><p>Copia este código para llevar a Grogu a otro dispositivo. También sirve con la app anterior.</p><button class="btn mk">Generar código</button><textarea id="out" readonly hidden rows="4" aria-label="Tu código"></textarea></section>
    <section class="card"><h2>Restaurar progreso</h2><textarea id="in" rows="3" placeholder="Pega tu código aquí" aria-label="Código para restaurar"></textarea><button class="btn rs">Restaurar</button></section>
    <section class="card"><h2>Historial de Grogu</h2><p>${n ? `Grogu se ha ido ${n} ${n === 1 ? 'vez' : 'veces'}. Recuerda cuidarlo todos los días.` : '¡Grogu está muy bien! Sigue cuidándolo cada día 💚'}</p><button class="btn gf">Abrir el regalo otra vez</button><p>Versión 2.0 · Creado con 💚 para Fabiola</p></section></main>`;
  $(root, '.round').onclick = () => { audio.fx('back'); go('home'); };
  $<HTMLInputElement>(root, '#mus').oninput = (e) => { prefs.music = +(e.target as HTMLInputElement).value; savePrefs(); audio.volumes(); }; const s = $<HTMLInputElement>(root, '#sfx'); s.oninput = () => { prefs.sfx = +s.value; savePrefs(); audio.volumes(); }; s.onchange = () => audio.fx('pop');
  $<HTMLInputElement>(root, '#xm').onchange = (e) => { prefs.xmas = (e.target as HTMLInputElement).checked; savePrefs(); document.body.classList.toggle('xmas', prefs.xmas); audio.fx('light'); };
  $(root, '.mk').onclick = async () => { const o = $<HTMLTextAreaElement>(root, '#out'); o.hidden = false; o.value = pet.exportCode(); audio.fx('pop'); try { await navigator.clipboard.writeText(o.value); toast('Código copiado'); } catch { o.select(); toast('Selecciona y copia el código'); } };
  $(root, '.gf').onclick = () => { audio.fx('tap'); go('intro'); };
  $(root, '.rs').onclick = () => { const i = $<HTMLTextAreaElement>(root, '#in'); if (!i.value.trim()) return toast('Pega un código primero'); if (pet.importCode(i.value)) { i.value = ''; audio.fx('solve'); toast('Progreso restaurado'); } else { audio.fx('bad'); toast('El código no es válido. Revisa que esté completo'); } };
  return backdrop($(root, '.bg'));
};

export const gone: Screen = (root, pet, go) => {
  audio.play(''); audio.fx('down');
  root.innerHTML = `<canvas class="bg"></canvas><main class="center gone"><div class="pop hello">${img('triste_1', 'Grogu triste')}</div><h1 class="title">Grogu se fue...</h1><p>Necesitaba tu cuidado y no llegaste a tiempo. Así como él, a veces nosotros también necesitamos atención diaria.</p><button class="btn big">Darle una nueva oportunidad</button><p class="hint">Su nivel empieza de nuevo. Tu aventura se conserva.</p></main>`;
  $(root, '.btn').onclick = () => { pet.restart(); audio.fx('heal'); go('home'); }; return backdrop($(root, '.bg'));
};

export function levelUp(n: number) {
  void audio.sample('subir'); audio.fx('win'); const extra = n === FROG_LEVEL ? 'Se abrió: Atrapa la rana' : n === BRICKS_LEVEL ? 'Se abrió: Rompehielos' : n === GIFTS_LEVEL ? 'Se abrió: Taller de regalos' : n === SLED_LEVEL ? 'Se abrió: El trineo de Grogu' : n === 11 ? '¡Grogu creció! Ya puede jugar y usar la Fuerza' : '';
  const m = modal(`${img('feliz_2')}<h2>¡Nivel ${n}!</h2><p>${LEVEL_NOTE[n] ?? 'Grogu crece gracias a ti.'}</p>${extra ? `<p><b>${extra}</b></p>` : ''}<button class="btn big">¡Qué bien!</button>`, 'up'); confetti(m.el); $(m.el, 'button').onclick = () => { audio.fx('tap'); m.close(); };
}

