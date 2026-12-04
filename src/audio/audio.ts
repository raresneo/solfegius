// Sunet: pian real (note înregistrate, public/pian) cu o sală discretă, metronom, cadență de acordaj.
// Până se încarcă înregistrările, sau dacă lipsesc, cântă pianul sintetizat de dinainte.
import { midiToFreq, parseNote, CADENCE_C } from '../lib/theory.ts';
import type { MNote } from '../lib/notation.ts';
import { toOnsets } from '../lib/notation.ts';
import { PIANO_NOTES, onsetIndex, panFor, pickSample, roomImpulse } from '../lib/piano.ts';

type AC = AudioContext;
let ctx: AC | null = null;
let stale = false;
let recording = false;

/**
 * iOS: implicit, Web Audio e sunet „ambiental” și tace când telefonul e pe silențios (WebKit 237322), deci
 * cadența, notele, metronomul și dicteul nu se auzeau deloc. „playback” = sunet de aplicație muzicală,
 * se aude și pe silențios. Cât e pornit microfonul trebuie „play-and-record”. Safari 16.4+; altundeva nu face nimic.
 */
function setAudioSession(type: 'playback' | 'play-and-record'): void {
  const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (!s) return;
  try {
    if (s.type !== type) s.type = type;
  } catch {
    /* tip nesuportat: rămâne cel implicit */
  }
}

/** Microfonul pornește/se oprește: sesiunea audio trebuie să știe (vezi setAudioSession). */
export function setRecording(on: boolean): void {
  recording = on;
  setAudioSession(on ? 'play-and-record' : 'playback');
}

/**
 * Pe iOS rata de eșantionare a sistemului se schimbă când pornește sau se oprește microfonul,
 * iar un context audio creat înainte raportează rata veche: măsoară și redă notele decalat.
 * După apel, următoarea folosire creează un context nou, cu rata corectă.
 */
export function invalidateAudioCtx(): void {
  stale = true;
}

export function audioCtx(): AC {
  if (!recording) setAudioSession('playback');
  if (ctx && (stale || ctx.state === 'closed')) {
    const old = ctx;
    ctx = null;
    if (old.state !== 'closed') void old.close().catch(() => undefined);
  }
  stale = false;
  if (!ctx) {
    const W = window as unknown as { webkitAudioContext?: typeof AudioContext };
    const Ctor = window.AudioContext ?? W.webkitAudioContext;
    if (!Ctor) throw new Error('Browserul nu suportă Web Audio');
    ctx = new Ctor();
  }
  void loadPiano();
  // iOS pune contextul pe „interrupted” după un apel, Siri sau o notificare: îl repornim la următorul gest
  const st = ctx.state as string;
  if (st === 'suspended' || st === 'interrupted') void ctx.resume().catch(() => undefined);
  return ctx;
}

// ───────── pianul real ─────────

interface Sample {
  buf: AudioBuffer;
  /** secunde de liniște înaintea atacului (vezi onsetIndex) */
  at: number;
}

const samples = new Map<number, Sample>();
let pianoLoad: Promise<boolean> | null = null;
let pianoTried = 0;

/** Cât de tare e o notă înregistrată față de `gain`-ul cerut: potrivit după tăria pianului sintetizat. */
const PIANO_LEVEL = 2;
/** Cât din sunet merge în sală. Discret: se simte, nu se aude ca efect. */
const ROOM_SEND = 0.16;

/** true când cântă pianul real, nu cel sintetizat. */
export function pianoReady(): boolean {
  return samples.size > 0;
}

function decode(data: ArrayBuffer): Promise<AudioBuffer> {
  const W = window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext };
  const Ctor = window.OfflineAudioContext ?? W.webkitOfflineAudioContext;
  if (!Ctor) return Promise.reject(new Error('fără decodor'));
  // context „offline”: decodează fără gest de la utilizator, iar rezultatul merge în orice AudioContext de după
  const off = new Ctor(2, 1, 44100);
  return new Promise((res, rej) => {
    const p = off.decodeAudioData(data, res, rej) as Promise<AudioBuffer> | undefined;
    p?.then(res, rej);
  });
}

/**
 * Aduce și decodează notele de pian. Se poate chema oricând și de oricâte ori: a doua oară nu mai face nimic
 * dacă le are; dacă a eșuat (fără internet la prima deschidere), mai încearcă după jumătate de minut.
 */
export function loadPiano(): Promise<boolean> {
  if (samples.size === PIANO_NOTES.length) return Promise.resolve(true);
  if (pianoLoad) return pianoLoad;
  if (typeof fetch !== 'function' || (pianoTried && Date.now() - pianoTried < 30000)) return Promise.resolve(samples.size > 0);
  pianoTried = Date.now();
  const one = async (midi: number): Promise<void> => {
    if (samples.has(midi)) return;
    const r = await fetch(`pian/${midi}.mp3`);
    if (!r.ok) throw new Error(`pian/${midi}.mp3: ${r.status}`);
    const buf = await decode(await r.arrayBuffer());
    samples.set(midi, { buf, at: onsetIndex(buf.getChannelData(0), buf.sampleRate) / buf.sampleRate });
  };
  pianoLoad = Promise.allSettled(PIANO_NOTES.map(one)).then(() => {
    pianoLoad = null;
    return samples.size > 0;
  });
  return pianoLoad;
}

// ───────── înregistrări scurte (instrumentele orchestrei) ─────────

const clips = new Map<string, Promise<AudioBuffer>>();

/** Aduce și decodează o înregistrare, o singură dată. Dacă nu reușește, următoarea cerere încearcă din nou. */
export function loadClip(url: string): Promise<AudioBuffer> {
  let p = clips.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return r.arrayBuffer();
      })
      .then(decode);
    p.catch(() => clips.delete(url));
    clips.set(url, p);
  }
  return p;
}

/** Redă o înregistrare. `cut`: după câte secunde e oprită (cu o stingere scurtă); null = până la capăt. */
export function playClip(buf: AudioBuffer, start: number, dest: AudioNode, gain = 1, cut: number | null = null): void {
  const c = dest.context as AC;
  const src = c.createBufferSource();
  src.buffer = buf;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, start);
  src.connect(g).connect(dest);
  src.start(start);
  if (cut !== null) {
    g.gain.setValueAtTime(gain, start + Math.max(0, cut - 0.03));
    g.gain.linearRampToValueAtTime(0, start + cut + 0.05);
    src.stop(start + cut + 0.08);
  }
}

const rooms = new WeakMap<BaseAudioContext, GainNode | null>();

/** Sala: o singură reverberație pe context, în care trimite fiecare voce. null dacă browserul nu o poate face. */
function room(c: AC): GainNode | null {
  if (rooms.has(c)) return rooms.get(c) ?? null;
  let send: GainNode | null = null;
  try {
    const [l, r] = roomImpulse(c.sampleRate);
    const ir = c.createBuffer(2, l.length, c.sampleRate);
    ir.getChannelData(0).set(l);
    ir.getChannelData(1).set(r);
    const conv = c.createConvolver();
    conv.normalize = false;
    conv.buffer = ir;
    send = c.createGain();
    send.gain.value = ROOM_SEND;
    send.connect(conv).connect(c.destination);
  } catch {
    send = null;
  }
  rooms.set(c, send);
  return send;
}

export interface Voice {
  out: GainNode;
  stop(): void;
}

/** Un „canal” de redare care poate fi oprit oricând (ex. butonul Stop). */
export function newVoice(volume = 1): Voice {
  const c = audioCtx();
  const out = c.createGain();
  out.gain.value = volume;
  out.connect(c.destination);
  // cu microfonul pornit rămâne sec: coada sălii ar ajunge în microfon și ar fi luată drept voce
  const wet = recording ? null : room(c);
  if (wet) out.connect(wet);
  let stopped = false;
  return {
    out,
    stop() {
      if (stopped) return;
      stopped = true;
      if (c.state === 'closed') return;
      const t = c.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(0, t + 0.05);
      setTimeout(() => out.disconnect(), 120);
    },
  };
}

const watchers = new WeakMap<AudioNode, (midi: number, start: number, dur: number) => void>();

/**
 * Anunță fiecare notă de pian programată pe vocea asta (înălțime, momentul în timpul audio, durată).
 * Așa aprinde claviatura clapele exact când se aud.
 */
export function watchVoice(v: Voice, cb: (midi: number, start: number, dur: number) => void): void {
  watchers.set(v.out, cb);
}

/** O notă de pian. Aceeași semnătură ca înainte: toată aplicația cântă prin ea. */
export function tone(midi: number, start: number, dur: number, dest: AudioNode, gain = 0.22): void {
  watchers.get(dest)?.(midi, start, dur);
  if (!sampleTone(midi, start, dur, dest, gain)) synthTone(midi, start, dur, dest, gain);
}

function sampleTone(midi: number, start: number, dur: number, dest: AudioNode, gain: number): boolean {
  const pick = pickSample(midi, samples.keys());
  const s = pick && samples.get(pick.midi);
  if (!pick || !s) return false;
  const c = dest.context as AC;
  const src = c.createBufferSource();
  src.buffer = s.buf;
  src.playbackRate.value = pick.rate;
  const g = c.createGain();
  const level = gain * PIANO_LEVEL * pick.gain;
  const end = start + Math.max(dur, 0.12);
  g.gain.setValueAtTime(level, start);
  g.gain.setValueAtTime(level, end);
  // amortizorul: nota se stinge repede când se ridică degetul, la fel de repede ca la pianul sintetizat
  g.gain.exponentialRampToValueAtTime(0.0001, end + 0.2);
  // înregistrările sunt mono (un singur microfon): nota e așezată ușor în spațiu, basul spre stânga, acutul spre dreapta
  const pan = typeof c.createStereoPanner === 'function' ? c.createStereoPanner() : null;
  if (pan) {
    pan.pan.value = panFor(midi);
    src.connect(g).connect(pan).connect(dest);
  } else {
    src.connect(g).connect(dest);
  }
  src.start(start, s.at);
  src.stop(end + 0.25);
  return true;
}

function synthTone(midi: number, start: number, dur: number, dest: AudioNode, gain: number): void {
  const c = dest.context as AC;
  const f = midiToFreq(midi);
  const g = c.createGain();
  g.connect(dest);
  const partials: [OscillatorType, number, number][] = [
    ['triangle', 1, 1],
    ['sine', 2, 0.28],
    ['sine', 3, 0.08],
  ];
  const end = start + Math.max(dur, 0.12);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  g.gain.exponentialRampToValueAtTime(gain * 0.45, start + 0.3);
  g.gain.setValueAtTime(gain * 0.45, Math.max(start + 0.31, end - 0.06));
  g.gain.exponentialRampToValueAtTime(0.0001, end + 0.18);
  for (const [type, mult, amp] of partials) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = f * mult;
    const og = c.createGain();
    og.gain.value = amp;
    o.connect(og).connect(g);
    o.start(start);
    o.stop(end + 0.25);
  }
}

export function click(start: number, dest: AudioNode, accent = false): void {
  const c = dest.context as AC;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'square';
  o.frequency.value = accent ? 1760 : 1180;
  g.gain.setValueAtTime(accent ? 0.16 : 0.09, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + 0.04);
  o.connect(g).connect(dest);
  o.start(start);
  o.stop(start + 0.05);
}

export function playNote(pitch: string, dur = 0.9): Voice {
  const v = newVoice();
  tone(parseNote(pitch).midi, v.out.context.currentTime + 0.02, dur, v.out);
  return v;
}

export function playChord(pitches: string[], dur = 0.9): Voice {
  const v = newVoice();
  const t = v.out.context.currentTime + 0.02;
  for (const p of pitches) tone(parseNote(p).midi, t, dur, v.out, 0.14);
  return v;
}

/** Cadența I–IV–V–I în Do (acordajul). Returnează durata în secunde. */
export function playCadence(v: Voice, start: number, chordDur = 0.55): number {
  CADENCE_C.forEach((ch, i) => {
    for (const p of ch) tone(parseNote(p).midi, start + i * chordDur, chordDur * (i === 3 ? 1.6 : 0.95), v.out, 0.12);
  });
  return CADENCE_C.length * chordDur + chordDur * 0.6;
}

export interface PlayOptions {
  bpm: number;
  /** măsuri de numărătoare înainte (metronom) */
  countIn?: number;
  beatsPerMeasure: number;
  metronome?: boolean;
  /** redă și melodia (pian); false = doar metronom, pentru cântat */
  melody?: boolean;
  melodyGain?: number;
  onNote?: (index: number) => void;
  onEnd?: () => void;
}

export interface Playback {
  /** momentul (în timpul audio) când începe prima notă */
  startAt: number;
  /** același moment exprimat în performance.now() / 1000 */
  startPerf: number;
  stop(): void;
}

export function playMelody(notes: MNote[], o: PlayOptions): Playback {
  const v = newVoice();
  const c = v.out.context as AC;
  const beat = 60 / o.bpm;
  const countBeats = (o.countIn ?? 0) * o.beatsPerMeasure;
  const t0 = c.currentTime + 0.1;
  const startAt = t0 + countBeats * beat;
  const onsets = toOnsets(notes, o.bpm);
  const total = notes.reduce((a, n) => a + n.dur, 0);
  if (o.metronome || countBeats > 0) {
    const lastBeat = o.metronome ? countBeats + Math.ceil(total) : countBeats;
    for (let b = 0; b < lastBeat; b++) click(t0 + b * beat, v.out, b % o.beatsPerMeasure === 0);
  }
  if (o.melody !== false) {
    for (const on of onsets) {
      if (on.pitch) tone(parseNote(on.pitch).midi, startAt + on.start, on.dur * 0.95, v.out, o.melodyGain ?? 0.22);
    }
  }
  const timers: number[] = [];
  const perfNow = performance.now() / 1000;
  const startPerf = perfNow + (startAt - c.currentTime) + outputLatency(c);
  for (const on of onsets) {
    timers.push(window.setTimeout(() => o.onNote?.(on.index), (startAt - c.currentTime + on.start) * 1000));
  }
  timers.push(window.setTimeout(() => o.onEnd?.(), (startAt - c.currentTime + total * beat + 0.15) * 1000));
  return {
    startAt,
    startPerf,
    stop() {
      timers.forEach((t) => clearTimeout(t));
      v.stop();
    },
  };
}

export function outputLatency(ac: AC = audioCtx()): number {
  const c = ac as AC & { outputLatency?: number };
  return (c.outputLatency ?? 0) || c.baseLatency || 0;
}
