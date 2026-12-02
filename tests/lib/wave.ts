// Înregistrări reale de microfon prin același lanț ca aplicația: WAV -> ferestre de MIC_WINDOW eșantioane la 60 de cadre
// pe secundă -> detectPitch -> toRaw -> analizele antrenorului de voce. Fără browser, rulează în node.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { MIC_RMS_THRESHOLD, MIC_WINDOW } from '../../src/audio/mic.ts';
import { detectPitch, rms } from '../../src/lib/pitch.ts';
import { parseNote } from '../../src/lib/theory.ts';
import { median, messa, midiName, noteOk, noteStats, toFrames, toRaw } from '../../src/voce/analysis.ts';
import type { Raw } from '../../src/voce/analysis.ts';
import { breath, breathVerdict, glide, glideVerdict, release, shortNotes, staccatoVerdict, vibKind } from '../../src/voce/tehnici.ts';

export interface Wave {
  samples: Float32Array;
  sampleRate: number;
  channels: number;
  bits: number;
  sec: number;
}

const tag = (b: Uint8Array, o: number): string => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);

/** WAV PCM (8, 16, 24, 32 de biți) sau float pe 32 de biți, oricâte canale: iese mono, între −1 și 1. */
export function decodeWav(buf: Uint8Array): Wave {
  if (buf.length < 44 || tag(buf, 0) !== 'RIFF' || tag(buf, 8) !== 'WAVE') throw new Error('nu e un fișier WAV (lipsește antetul RIFF/WAVE)');
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let fmt: { format: number; channels: number; sampleRate: number; bits: number } | null = null;
  let data: { off: number; len: number } | null = null;
  for (let o = 12; o + 8 <= buf.length; ) {
    const id = tag(buf, o);
    const len = dv.getUint32(o + 4, true);
    if (id === 'fmt ') {
      let format = dv.getUint16(o + 8, true);
      // WAVE_FORMAT_EXTENSIBLE: formatul adevărat stă în primii doi octeți ai sub-formatului
      if (format === 0xfffe && len >= 26) format = dv.getUint16(o + 8 + 24, true);
      fmt = { format, channels: dv.getUint16(o + 10, true), sampleRate: dv.getUint32(o + 12, true), bits: dv.getUint16(o + 22, true) };
    } else if (id === 'data') {
      data = { off: o + 8, len: Math.min(len, buf.length - o - 8) };
      break;
    }
    o += 8 + len + (len % 2);
  }
  if (!fmt) throw new Error('WAV fără blocul „fmt ”');
  if (!data) throw new Error('WAV fără blocul „data”');
  const { format, channels, sampleRate, bits } = fmt;
  if (format !== 1 && format !== 3) throw new Error(`WAV comprimat (format ${format}): convertește-l în PCM, vezi tests/fixtures/voce/README.md`);
  if (format === 3 && bits !== 32) throw new Error(`WAV float pe ${bits} biți: convertește-l în PCM pe 16 biți`);
  if (![8, 16, 24, 32].includes(bits) || channels < 1) throw new Error(`WAV neobișnuit: ${bits} biți, ${channels} canale`);
  const bytes = bits / 8;
  const n = Math.floor(data.len / (bytes * channels));
  const samples = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let c = 0; c < channels; c++) {
      const p = data.off + (i * channels + c) * bytes;
      if (format === 3) s += dv.getFloat32(p, true);
      else if (bits === 8) s += (dv.getUint8(p) - 128) / 128;
      else if (bits === 16) s += dv.getInt16(p, true) / 32768;
      else if (bits === 24) s += ((dv.getInt8(p + 2) << 16) | (dv.getUint8(p + 1) << 8) | dv.getUint8(p)) / 8388608;
      else s += dv.getInt32(p, true) / 2147483648;
    }
    samples[i] = s / channels;
  }
  return { samples, sampleRate, channels, bits, sec: n / sampleRate };
}

/** WAV mono pe 16 biți, pentru testele care trec prin fișier. */
export function encodeWav(samples: ArrayLike<number>, sampleRate: number): Buffer {
  const n = samples.length;
  const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sampleRate, 24);
  b.writeUInt32LE(sampleRate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  return b;
}

/** Interpolare liniară: destul pentru detecția de înălțime a vocii. */
export function resample(samples: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return samples;
  const n = Math.floor((samples.length * to) / from);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * from) / to;
    const k = Math.floor(x);
    const a = samples[k] ?? 0;
    out[i] = a + ((samples[k + 1] ?? a) - a) * (x - k);
  }
  return out;
}

/** Ratele la care lucrează de obicei contextul audio al telefonului. Alte rate le aducem la 48 kHz, ca fereastra să dureze la fel ca în aplicație. */
export const APP_RATES = [44100, 48000];
export const FPS = 60;

/**
 * Ce ar fi văzut aplicația dacă înregistrarea venea de la microfon: la fiecare cadru analizorul dă ultimele MIC_WINDOW
 * eșantioane (cu zero înainte de început), iar cadrul trece prin detectPitch și toRaw, exact ca în mic.ts și live.ts.
 */
export function waveToRaw(w: { samples: Float32Array; sampleRate: number }, fps = FPS): Raw[] {
  const sr = APP_RATES.includes(w.sampleRate) ? w.sampleRate : 48000;
  const x = resample(w.samples, w.sampleRate, sr);
  const buf = new Float32Array(MIC_WINDOW);
  const out: Raw[] = [];
  const frames = Math.floor((x.length / sr) * fps);
  for (let k = 1; k <= frames; k++) {
    const end = Math.round((k / fps) * sr);
    for (let i = 0; i < MIC_WINDOW; i++) buf[i] = x[end - MIC_WINDOW + i] ?? 0;
    out.push(toRaw(detectPitch(buf, sr, { rmsThreshold: MIC_RMS_THRESHOLD }), k / fps, rms(buf)));
  }
  return out;
}

// ---------- Măsurători ----------

export type Kind = 'nota' | 'messa' | 'sirena' | 'staccato' | 'suflu' | 'zgomot';
export const KINDS: Kind[] = ['nota', 'messa', 'sirena', 'staccato', 'suflu', 'zgomot'];

export interface Spec {
  kind: Kind;
  /** nota cerută: „La3”, „A3” sau numărul MIDI. Fără ea, luăm cea mai apropiată notă de ce s-a cântat. */
  target?: string | number;
  /** toleranța în cenți (ca la nivelul tău din aplicație) */
  tol?: number;
  /** doar o bucată din înregistrare, în secunde */
  from?: number;
  to?: number;
  /** cadre pe secundă ale ecranului: 60 de obicei, 120 pe telefoanele cu ecran rapid */
  fps?: number;
  /** cine, cu ce telefon, la ce distanță, în ce cameră */
  note?: string;
  expect?: Record<string, Expected>;
}
export type Value = number | string | boolean | null;
export type Expected = Value | [number, number];
export type Measures = Record<string, Value>;

const RO: Record<string, string> = { do: 'C', re: 'D', mi: 'E', fa: 'F', sol: 'G', la: 'A', si: 'B' };

/** „La3”, „Sol#2”, „Sib4”, „A3” sau 57 -> număr MIDI. */
export function targetMidi(t: string | number): number {
  if (typeof t === 'number') return t;
  const m = /^(do|re|mi|fa|sol|la|si)(#|b)?(-?\d)$/i.exec(t.trim());
  const name = m ? `${RO[m[1].toLowerCase()]}${m[2] ?? ''}${m[3]}` : t.trim();
  return parseNote(name).midi;
}

/** Cea mai lungă bucată cântată; pauzele sub `gap` secunde nu o rup. O tuse dinainte de notă rămâne pe dinafară. */
export function longestRun(raw: Raw[], gap = 0.3): Raw[] {
  let best: Raw[] = [];
  let run: Raw[] = [];
  let last = -1;
  for (const r of raw) {
    if (r.midi === null) continue;
    if (last >= 0 && r.t - last >= gap) {
      if (run.length > best.length) best = run;
      run = [];
    }
    run.push(r);
    last = r.t;
  }
  return run.length > best.length ? run : best;
}

const r1 = (x: number): number => Math.round(x * 10) / 10;
const r2 = (x: number): number => Math.round(x * 100) / 100;

/** Tot ce măsoară aplicația pe o înregistrare, ca valori simple pe care le poți fixa în „expect”. */
export function measure(all: Raw[], spec: Spec): Measures {
  const raw = all.filter((r) => r.t >= (spec.from ?? 0) && r.t <= (spec.to ?? Infinity));
  const voiced = raw.filter((r) => r.midi !== null);
  const quiet = raw.filter((r) => r.midi === null);
  const med = voiced.length ? median(voiced.map((r) => r.midi as number)) : null;
  const target = spec.target !== undefined ? targetMidi(spec.target) : med === null ? null : Math.round(med);
  const tol = spec.tol ?? 25;
  const out: Measures = {
    sec: raw.length ? r1(raw[raw.length - 1].t - raw[0].t) : 0,
    voiced: raw.length ? r2(voiced.length / raw.length) : 0,
    // nota auzită, cu octava ei reală: aici se vede dacă detecția sare o octavă
    heard: med === null ? null : midiName(Math.round(med)),
    heardMidi: med === null ? null : r1(med),
    octaveErrors: med === null ? 0 : r2(voiced.filter((r) => Math.abs((r.midi as number) - med) >= 9).length / voiced.length),
    level: voiced.length ? r1(median(voiced.map((r) => r.db))) : null,
    noise: quiet.length ? r1(median(quiet.map((r) => r.db))) : null,
  };
  if (spec.kind === 'zgomot' || target === null) return out;
  out.target = midiName(target);
  if (spec.kind === 'nota') {
    const run = longestRun(raw);
    const fr = run.length ? toFrames(run, target, run[0].t) : [];
    const s = noteStats(fr, tol);
    const rel = release(fr);
    Object.assign(out, {
      held: run.length ? r1(run[run.length - 1].t - run[0].t) : 0,
      center: s?.center ?? null, mae: s?.mae ?? null, inTol: s?.inTol ?? null, drift: s?.drift ?? null, onset: s?.onset ?? null, scoop: s?.scoop ?? null,
      vibRate: s?.vibrato?.rate ?? null, vibExtent: s?.vibrato?.extent ?? null, vibKind: s ? vibKind(s.vibrato) : null,
      ok: noteOk(s, tol),
      straightFirst: rel ? rel.straight : null, vibLater: rel ? !!rel.late : null,
    });
  } else if (spec.kind === 'messa') {
    const run = longestRun(raw);
    const md = run.length ? messa(toFrames(run, target, run[0].t)) : null;
    Object.assign(out, { held: run.length ? r1(run[run.length - 1].t - run[0].t) : 0, rise: md?.rise ?? null, fall: md?.fall ?? null, peakAt: md?.peakAt ?? null, pitchShift: md?.pitchShift ?? null });
  } else if (spec.kind === 'sirena') {
    const g = glide(raw);
    Object.assign(out, { low: g ? midiName(g.low) : null, high: g ? midiName(g.high) : null, span: g?.span ?? null, gaps: g?.gaps ?? null, jumps: g?.jumps ?? null, glideSec: g?.sec ?? null, ok: glideVerdict(g).ok });
  } else if (spec.kind === 'staccato') {
    const n = shortNotes(raw, target);
    const cents = n.map((x) => x.cents);
    Object.assign(out, { count: n.length, onPitch: n.filter((x) => Math.abs(x.cents) <= tol).length, noteDur: n.length ? r2(median(n.map((x) => x.dur))) : null, spread: n.length ? Math.max(...cents) - Math.min(...cents) : null, ok: staccatoVerdict(n, tol).ok });
  } else {
    const b = breath(raw, target);
    Object.assign(out, { breathSec: b?.sec ?? null, drift: b?.drift ?? null, fade: b?.fade ?? null, ok: breathVerdict(b, null).ok });
  }
  return out;
}

/** Compară măsurătorile cu „expect”: [min, max] pentru numere, altfel egalitate. Întoarce toate nepotrivirile, nu doar prima. */
export function check(m: Measures, expect: Record<string, Expected>): string[] {
  const bad: string[] = [];
  for (const [k, want] of Object.entries(expect)) {
    if (!(k in m)) {
      bad.push(`„${k}” nu e o măsurătoare. Există: ${Object.keys(m).join(', ')}`);
      continue;
    }
    const got = m[k];
    if (Array.isArray(want)) {
      if (typeof got !== 'number' || got < want[0] || got > want[1]) bad.push(`${k}: ${got}, așteptat între ${want[0]} și ${want[1]}`);
    } else if (got !== want) bad.push(`${k}: ${got}, așteptat ${want}`);
  }
  return bad;
}

export interface FixtureResult {
  name: string;
  spec: Spec | null;
  measures: Measures | null;
  problems: string[];
}

/** Rulează toate înregistrările dintr-un dosar: fiecare „nume.wav” are alături „nume.json” cu felul exercițiului și ce aștepți. */
export function runFixtures(dir: string): FixtureResult[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.wav')).sort().map((f) => {
    const name = f.slice(0, -4);
    const side = join(dir, `${name}.json`);
    if (!existsSync(side)) return { name, spec: null, measures: null, problems: [`lipsește ${name}.json; fă-l cu: npm run wave -- ${join(dir, f)} --kind nota --write`] };
    try {
      const spec = JSON.parse(readFileSync(side, 'utf8')) as Spec;
      if (!KINDS.includes(spec.kind)) return { name, spec, measures: null, problems: [`kind „${spec.kind}” necunoscut; alege din: ${KINDS.join(', ')}`] };
      const measures = measure(waveToRaw(decodeWav(readFileSync(join(dir, f))), spec.fps ?? FPS), spec);
      const problems = spec.expect && Object.keys(spec.expect).length ? check(measures, spec.expect) : ['„expect” e gol: înregistrarea nu verifică nimic'];
      return { name, spec, measures, problems };
    } catch (e) {
      return { name, spec: null, measures: null, problems: [(e as Error).message] };
    }
  });
}

const band = (x: number, d: number, lo = -Infinity, hi = Infinity): [number, number] => [r2(Math.max(lo, x - d)), r2(Math.min(hi, x + d))];

/**
 * Un „expect” de pornire din ce a măsurat aplicația, cu marje. E doar o propunere: confirmă că se potrivește cu ce ai
 * cântat de fapt. Unde aplicația greșește, scrie ce e adevărat, iar testul rămâne roșu până se repară analiza.
 */
export function suggest(m: Measures, kind: Kind): Record<string, Expected> {
  const e: Record<string, Expected> = {};
  const num = (k: string, d: number, lo?: number, hi?: number) => {
    const v = m[k];
    if (typeof v === 'number') e[k] = band(v, d, lo, hi);
    else if (v === null && k in m) e[k] = null;
  };
  const same = (k: string) => {
    if (k in m) e[k] = m[k];
  };
  if (kind === 'zgomot') {
    e.voiced = [0, r2(Math.max(0.02, (m.voiced as number) + 0.02))];
    return e;
  }
  num('voiced', 0.1, 0, 1);
  same('heard');
  e.octaveErrors = [0, r2(Math.max(0.02, (m.octaveErrors as number) + 0.02))];
  if (kind === 'nota') {
    num('held', 0.3, 0);
    num('center', 8);
    num('drift', 4);
    num('vibRate', 0.5);
    if (typeof m.vibExtent === 'number') e.vibExtent = band(m.vibExtent, Math.max(8, m.vibExtent * 0.3), 0);
    else same('vibExtent');
    same('vibKind');
    same('ok');
  } else if (kind === 'messa') {
    num('held', 0.3, 0);
    num('rise', 3);
    num('fall', 3);
    num('peakAt', 0.12, 0, 1);
    num('pitchShift', 8);
  } else if (kind === 'sirena') {
    num('span', 2, 0);
    same('gaps');
    same('jumps');
    same('ok');
  } else if (kind === 'staccato') {
    same('count');
    num('onPitch', 1, 0);
    num('noteDur', 0.08, 0);
    same('ok');
  } else {
    num('breathSec', 0.5, 0);
    num('drift', 10);
    num('fade', 2);
    same('ok');
  }
  return e;
}
