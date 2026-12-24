import { prefs } from './save';

/* All music is original and synthesised live: no audio files needed. */
type Voice = 'box' | 'pad' | 'bass' | 'pluck';
interface Track { bpm: number; bars: number; beats: number; parts: { v: Voice; g: number; n: string }[]; bells?: number[]; drum?: boolean }

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const freq = (n: string) => {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n)!;
  return 440 * 2 ** ((SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12 - 69) / 12);
};

// Notes are "pitch(+pitch):beats"; "-" is a rest.
const TRACKS: Record<string, Track> = {
  home: { bpm: 80, bars: 16, beats: 3, bells: [0], parts: [
    { v: 'box', g: 0.2, n: 'A4:2 C5:1 D5:1 C5:1 A4:1 G4:2 Bb4:1 A4:3 F4:1 A4:1 D5:1 C5:2 G4:1 Bb4:1 A4:1 G4:1 F4:3 C5:2 E5:1 F5:1 E5:1 C5:1 D5:2 Bb4:1 C5:3 A4:1 D5:1 F5:1 E5:2 C5:1 D5:1 Bb4:1 G4:1 F4:3' },
    { v: 'pad', g: 0.05, n: 'F3+A3+C4:3 D3+F3+A3:3 Bb3+D4+G3:3 F3+A3+C4:3 D3+F3+A3:3 C3+E3+G3:3 G3+Bb3+C4:3 F3+A3+C4:3 A3+C4+E4:3 F3+A3+C4:3 Bb3+D4+F4:3 F3+A3+C4:3 D3+F3+A3:3 C3+E3+G3:3 G3+Bb3+C4:3 F3+A3+C4:3' },
    { v: 'bass', g: 0.13, n: 'F2:3 D2:3 G2:3 F2:3 D2:3 C2:3 C2:3 F2:3 A2:3 F2:3 Bb2:3 F2:3 D2:3 C2:3 C2:3 F2:3' }] },
  world: { bpm: 108, bars: 16, beats: 4, bells: [0, 1, 2, 3], parts: [
    { v: 'pluck', g: 0.15, n: 'D5:1 F#5:.5 E5:.5 D5:1 A4:1 B4:1 D5:.5 B4:.5 A4:2 G4:1 B4:.5 D5:.5 F#5:1 E5:1 E5:1.5 C#5:.5 A4:2 D5:1 F#5:.5 G5:.5 A5:1 F#5:1 G5:1 E5:.5 D5:.5 B4:2 G4:.5 A4:.5 B4:1 E5:1 C#5:1 D5:3 -:1 B4:1 C#5:.5 D5:.5 F#5:2 E5:1 D5:.5 C#5:.5 A4:2 B4:1 G4:.5 B4:.5 D5:2 C#5:1.5 B4:.5 A4:2 B4:1 D5:.5 F#5:.5 B5:1 A5:1 G5:1 F#5:.5 E5:.5 D5:2 E5:1 G5:.5 E5:.5 C#5:1 E5:1 D5:3 -:1' },
    { v: 'pad', g: 0.04, n: 'D3+F#3+A3:4 G3+B3+D4:4 G3+B3+D4:4 A3+C#4+E4:4 D3+F#3+A3:4 E3+G3+B3:4 A3+C#4+E4:4 D3+F#3+A3:4 B3+D4+F#4:4 A3+C#4+E4:4 G3+B3+D4:4 A3+C#4+E4:4 B3+D4+F#4:4 G3+B3+D4:4 A3+C#4+E4:4 D3+F#3+A3:4' },
    { v: 'bass', g: 0.14, n: 'D2:2 A2:2 G2:2 D2:2 G2:2 B2:2 A2:2 E2:2 D2:2 A2:2 E2:2 B2:2 A2:2 E2:2 D2:4 B2:2 F#2:2 A2:2 E2:2 G2:2 D2:2 A2:2 E2:2 B2:2 F#2:2 G2:2 D2:2 A2:2 A2:2 D2:4' }] },
  boss: { bpm: 142, bars: 8, beats: 4, drum: true, bells: [0, 0.5, 2, 2.5], parts: [
    { v: 'pluck', g: 0.15, n: 'E4:.5 G4:.5 B4:1 A4:.5 G4:.5 F#4:1 E4:.5 G4:.5 C5:1 B4:2 A4:.5 C5:.5 E5:1 D5:.5 C5:.5 B4:1 A4:.5 G4:.5 F#4:1 D#4:2 E5:1 B4:.5 G4:.5 F#4:1 G4:1 A4:1 C5:.5 A4:.5 G4:2 F#4:.5 G4:.5 A4:.5 B4:.5 C5:1 D#5:1 E5:2 B4:1 E4:1' },
    { v: 'bass', g: 0.17, n: Array(8).fill(0).map((_, i) => ['E2', 'C2', 'A2', 'B2', 'E2', 'A2', 'B2', 'E2'][i]).map((r) => `${r}:.5 `.repeat(8)).join('') },
    { v: 'pad', g: 0.04, n: 'E3+G3+B3:4 C3+E3+G3:4 A3+C4+E4:4 B3+D#4+F#4:4 E3+G3+B3:4 A3+C4+E4:4 B3+D#4+F#4:4 E3+G3+B3:4' }] },
  finale: { bpm: 92, bars: 8, beats: 4, bells: [0, 1, 2, 3], parts: [
    { v: 'box', g: 0.18, n: 'D5:1.5 E5:.5 F#5:2 A5:1.5 F#5:.5 E5:2 G5:1 F#5:1 E5:1 B4:1 C#5:3 -:1 D5:1.5 E5:.5 F#5:1 A5:1 B5:2 A5:1 F#5:1 G5:1 E5:1 F#5:1 C#5:1 D5:4' },
    { v: 'pad', g: 0.06, n: 'D3+F#3+A3:4 A3+C#4+E4:4 E3+G3+B3:4 A3+C#4+E4:4 D3+F#3+A3:4 G3+B3+D4:4 A3+C#4+E4:4 D3+F#3+A3:4' },
    { v: 'bass', g: 0.14, n: 'D2:4 A2:4 E2:4 A2:4 D2:4 G2:4 A2:4 D2:4' }] },
};

export type Sfx = 'tap' | 'back' | 'whoosh' | 'pop' | 'bad' | 'step' | 'swing' | 'hit' | 'clang' | 'hurt' | 'dash' | 'spark' | 'heal' | 'light' | 'solve' | 'gate' | 'roll' | 'quake' | 'shoot' | 'down' | 'talk' | 'win' | 'xp' | 'gift' | 'spkboom';
export type Sample = 'comer' | 'jugar' | 'dormir' | 'banar' | 'fuerza' | 'celebrar' | 'alerta' | 'subir' | 'nave' | 'aparece' | 'regalo';

class AudioEngine {
  private ctx?: AudioContext;
  private music!: GainNode; private sfx!: GainNode; private wet!: GainNode;
  private noise!: AudioBuffer;
  private samples = new Map<string, Promise<AudioBuffer | null>>();
  private current = ''; private bus?: GainNode; private timer = 0;
  private playing?: AudioBufferSourceNode;
  private meter?: AnalyserNode; private wave = new Float32Array(512);
  /** Loudness (0..1) of the recorded sample now playing, used to sync visuals. */
  level() { if (!this.meter) return 0; this.meter.getFloatTimeDomainData(this.wave); let s = 0; for (const v of this.wave) s += v * v; return Math.sqrt(s / this.wave.length); }

  /** Browsers only allow sound after a gesture; called from the first pointer/key event. */
  unlock() {
    if (!this.ctx) {
      try { this.ctx = new AudioContext(); } catch { return; }
      const c = this.ctx, comp = c.createDynamicsCompressor();
      comp.connect(c.destination);
      this.music = c.createGain(); this.sfx = c.createGain();
      this.music.connect(comp); this.sfx.connect(comp);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const nd = this.noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const ir = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
      const conv = c.createConvolver(); conv.buffer = ir;
      this.wet = c.createGain(); this.wet.gain.value = 0.28; this.wet.connect(conv); conv.connect(comp);
      this.volumes();
      const want = this.current; this.current = ''; if (want) this.play(want);
    }
    if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
  }
  sleep(hidden: boolean) { if (this.ctx) void (hidden ? this.ctx.suspend() : this.ctx.resume()); }
  /** Fades out a long recorded sample (e.g. when leaving the intro). */
  hush() { try { this.playing?.stop(); } catch { /* already ended */ } this.playing = undefined; }
  volumes() {
    if (!this.ctx) return;
    this.music.gain.setTargetAtTime(prefs.music ** 1.5, this.ctx.currentTime, 0.05);
    this.sfx.gain.setTargetAtTime(prefs.sfx ** 1.5, this.ctx.currentTime, 0.05);
  }
  /** Cross-fades to another looping track; '' fades to silence. */
  play(name: string) {
    if (name === this.current) return;
    this.current = name;
    const c = this.ctx; if (!c) return;
    clearInterval(this.timer);
    if (this.bus) { const b = this.bus; b.gain.setTargetAtTime(0, c.currentTime, 0.25); setTimeout(() => b.disconnect(), 1500); this.bus = undefined; }
    const t = TRACKS[name]; if (!t) return;
    const bus = (this.bus = c.createGain()); bus.connect(this.music);
    const send = c.createGain(); send.gain.value = 0.5; bus.connect(send);
    const mw = c.createGain(); mw.gain.value = prefs.music; send.connect(mw); mw.connect(this.wet);
    const spb = 60 / t.bpm, loop = t.bars * t.beats * spb;
    const ev: { at: number; go: (when: number) => void }[] = [];
    for (const p of t.parts) {
      let b = 0;
      for (const tok of p.n.trim().split(/\s+/)) {
        const [n, l] = tok.split(':'), len = +l;
        if (n !== '-') ev.push({ at: b * spb, go: (w) => n.split('+').forEach((x) => this.voice(p.v, freq(x), w, len * spb, p.g, bus)) });
        b += len;
      }
    }
    for (let bar = 0; bar < t.bars; bar++) {
      for (const b of t.bells ?? []) ev.push({ at: (bar * t.beats + b) * spb, go: (w) => this.hiss(w, 0.09, 7500, b % 2 ? 0.02 : 0.035, bus) });
      if (t.drum) for (let b = 0; b < 4; b++) ev.push({ at: (bar * 4 + b) * spb, go: (w) => (b % 2 ? this.hiss(w, 0.13, 1800, 0.1, bus) : this.tone(w, 130, 45, 0.16, 0.35, 'sine', bus)) });
    }
    ev.sort((a, b) => a.at - b.at);
    let start = c.currentTime + 0.12, i = 0;
    const pump = () => {
      while (start + ev[i].at < c.currentTime + 0.35) {
        const when = start + ev[i].at; if (when > c.currentTime - 0.05) ev[i].go(Math.max(when, c.currentTime));
        if (++i >= ev.length) { i = 0; start += loop; if (start < c.currentTime - loop) start = c.currentTime + 0.1; }
      }
    };
    this.timer = window.setInterval(pump, 90); pump();
  }
  private voice(v: Voice, f: number, t: number, len: number, g: number, out: AudioNode) {
    const c = this.ctx!, e = c.createGain(); e.connect(out);
    const osc = (type: OscillatorType, fr: number, lvl: number, end: number) => { const o = c.createOscillator(), k = c.createGain(); o.type = type; o.frequency.value = fr; k.gain.value = lvl; o.connect(k); k.connect(e); o.start(t); o.stop(end); };
    e.gain.setValueAtTime(0.0001, t);
    if (v === 'pad') { const end = t + len + 0.5; e.gain.linearRampToValueAtTime(g, t + len * 0.3); e.gain.setValueAtTime(g, t + len * 0.7); e.gain.linearRampToValueAtTime(0.0001, end); osc('triangle', f, 1, end); osc('sine', f * 1.004, 0.7, end); return; }
    const dec = v === 'box' ? 1.6 : v === 'bass' ? len + 0.1 : 0.7;
    e.gain.linearRampToValueAtTime(g, t + 0.008); e.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    osc(v === 'box' ? 'sine' : 'triangle', f, 1, t + dec);
    if (v === 'box') osc('sine', f * 4, 0.18, t + dec); if (v === 'pluck') osc('sine', f * 2, 0.35, t + dec);
  }
  private tone(t: number, f0: number, f1: number, d: number, g: number, type: OscillatorType = 'sine', out: AudioNode = this.sfx) {
    const c = this.ctx!, o = c.createOscillator(), e = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(e); e.connect(out); o.start(t); o.stop(t + d + 0.02);
  }
  private hiss(t: number, d: number, f: number, g: number, out: AudioNode = this.sfx, f1 = f, type: BiquadFilterType = 'bandpass') {
    const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain();
    s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = 0.8; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + d);
    e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + Math.min(0.02, d / 4)); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(b); b.connect(e); e.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  private seq(notes: string, step: number, g = 0.16, v: Voice = 'box') { const t = this.ctx!.currentTime; notes.split(' ').forEach((n, i) => this.voice(v, freq(n), t + i * step, step, g, this.sfx)); }
  fx(n: Sfx) {
    if (!this.ctx || !prefs.sfx) return;
    const t = this.ctx.currentTime, r = 0.94 + Math.random() * 0.12;
    switch (n) {
      case 'tap': this.tone(t, 620 * r, 880, 0.08, 0.16); break;
      case 'back': this.tone(t, 700, 420, 0.1, 0.14); break;
      case 'whoosh': this.hiss(t, 0.6, 500, 0.3, this.sfx, 2600); this.seq('E6 B6 G#6', 0.09, 0.05); break;
      case 'pop': this.tone(t, 380 * r, 1100 * r, 0.09, 0.22); break;
      case 'bad': this.tone(t, 260, 130, 0.25, 0.2, 'triangle'); break;
      case 'step': this.hiss(t, 0.07, 900 * r, 0.07); break;
      case 'swing': this.hiss(t, 0.16, 900 * r, 0.22, this.sfx, 3200); break;
      case 'hit': this.tone(t, 300 * r, 90, 0.13, 0.35, 'triangle'); this.hiss(t, 0.08, 2400, 0.25); break;
      case 'clang': for (const f of [830, 1240, 1987]) this.tone(t, f * r, f * r * 0.99, 0.5, 0.08); break;
      case 'hurt': this.tone(t, 520, 170, 0.28, 0.28, 'triangle'); break;
      case 'dash': this.hiss(t, 0.22, 2200, 0.2, this.sfx, 500); break;
      case 'spark': this.seq('A5 C#6 E6 A6', 0.08); break;
      case 'heal': this.seq('E5 G5 C6', 0.07); break;
      case 'light': this.seq(['D5', 'E5', 'F#5', 'A5'][Math.floor(Math.random() * 4)] + ' D6', 0.05); this.hiss(t, 0.3, 700, 0.1); break;
      case 'solve': this.seq('D5 F#5 A5 D6 F#6', 0.12, 0.18); break;
      case 'gate': this.hiss(t, 0.9, 260, 0.5, this.sfx, 120, 'lowpass'); this.hiss(t + 0.1, 0.5, 5000, 0.12); break;
      case 'roll': this.hiss(t, 0.7, 200, 0.6, this.sfx, 420, 'lowpass'); break;
      case 'quake': this.tone(t, 110, 32, 0.5, 0.6); this.hiss(t, 0.3, 600, 0.3); break;
      case 'shoot': this.tone(t, 900, 1500, 0.12, 0.1); break;
      case 'down': this.seq('D5 C#5 A4 F#4', 0.2); break;
      case 'talk': this.tone(t, 420 * r, 470 * r, 0.05, 0.06, 'triangle'); break;
      case 'win': this.seq('D5 F#5 A5 D6 A5 D6 F#6 A6', 0.13, 0.18); break;
      case 'xp': this.seq('B5 E6', 0.07, 0.1); break;
      case 'spkboom': this.hiss(t, 0.35, 700 * r, 0.07, this.sfx, 180, 'lowpass'); this.hiss(t + 0.12, 0.4, 6500, 0.018); break;
      case 'gift': this.tone(t, 500 * r, 900, 0.1, 0.16); this.hiss(t, 0.1, 3000, 0.1); break;
    }
  }
  /** Short recorded sounds carried over from the original app. */
  async sample(n: Sample) {
    const c = this.ctx; if (!c || !prefs.sfx) return;
    if (!this.samples.has(n)) this.samples.set(n, fetch(`snd/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b)).catch(() => null));
    const buf = await this.samples.get(n)!; if (!buf) return;
    if (n !== 'alerta') { try { this.playing?.stop(); } catch { /* already ended */ } }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf;
    const now = c.currentTime; g.gain.setValueAtTime(0.9, now); g.gain.setValueAtTime(0.9, now + Math.max(0, buf.duration - 0.4)); g.gain.linearRampToValueAtTime(0, now + buf.duration);
    if (!this.meter) { this.meter = c.createAnalyser(); this.meter.fftSize = 512; }
    s.connect(g); g.connect(this.sfx); g.connect(this.meter); s.start(); if (n !== 'alerta') this.playing = s;
  }
}
export const audio = new AudioEngine();
export const _tracks = TRACKS;
