// Antrenorul de voce: analiza unei note cântate și adaptarea la nivel. Logică pură, fără microfon, testată în node.
// Nota se judecă după centrul ei stabil, nu cadru cu cadru: vibrato-ul sănătos nu e o greșeală.
import { MIN_CLARITY } from '../lib/pitch.ts';
import type { PitchResult } from '../lib/pitch.ts';
import { freqToMidi } from '../lib/theory.ts';

/** Un cadru de la microfon: timp (s), abaterea față de țintă (cenți, fără octavă) și volumul (dB relativ, opțional). */
export interface Frame {
  t: number;
  cents: number;
  db?: number;
}

export interface Vibrato {
  /** oscilații pe secundă */
  rate: number;
  /** amplitudinea ± față de centru, în cenți */
  extent: number;
}

export interface NoteStats {
  /** cadre valide în zona de mijloc */
  n: number;
  /** centrul notei (mediana), cenți față de țintă */
  center: number;
  /** abaterea absolută medie a centrului netezit */
  mae: number;
  /** cât din timp centrul netezit a fost în toleranță (0..1) */
  inTol: number;
  /** alunecarea, cenți pe secundă (negativ = coboară) */
  drift: number;
  /** atacul: cât a durat până ai intrat la ±30 de cenți (s) */
  onset: number | null;
  /** atacul de jos (−) sau de sus (+): primele 0,2 s față de centru */
  scoop: number;
  vibrato: Vibrato | null;
}

/** Un cadru brut de la microfon. */
export interface Raw {
  t: number;
  /** înălțimea în MIDI zecimal sau null când nu se aude o notă clară */
  midi: number | null;
  db: number;
}

/**
 * Din ce dă detecția la un cadru facem cadrul brut al antrenorului: notă doar dacă sunetul e destul de clar.
 * Aceeași funcție o folosesc microfonul (live.ts) și testele pe înregistrări reale (tests/lib/wave.ts).
 */
export function toRaw(r: PitchResult | null, t: number, level: number, muted = false): Raw {
  const clear = !!r && r.clarity >= MIN_CLARITY && !muted;
  return { t, midi: clear && r ? freqToMidi(r.freq) : null, db: toDb(level) };
}

/** Abaterea față de țintă fără octavă, în [-600, 600). */
export function pcCents(midi: number, target: number): number {
  let d = ((midi - target) * 100) % 1200;
  if (d < 0) d += 1200;
  return d >= 600 ? d - 1200 : d;
}

/** Cadrele clare dintr-un interval, ca abatere față de țintă. */
export function toFrames(raw: Raw[], target: number, from: number, to = Infinity, octave = false): Frame[] {
  return raw
    .filter((r) => r.midi !== null && r.t >= from && r.t <= to)
    .map((r) => ({ t: r.t, cents: octave ? ((r.midi as number) - target) * 100 : pcCents(r.midi as number, target), db: r.db }));
}

export const median = (xs: number[]): number => {
  if (!xs.length) return 0;
  const a = [...xs].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};

/** Media mobilă pe o fereastră de timp: scoate vibrato-ul și lasă doar centrul. */
export function smooth(fr: Frame[], win = 0.4): number[] {
  const out: number[] = [];
  let lo = 0;
  let hi = 0;
  let sum = 0;
  for (let i = 0; i < fr.length; i++) {
    while (hi < fr.length && fr[hi].t <= fr[i].t + win / 2) sum += fr[hi++].cents;
    while (fr[lo].t < fr[i].t - win / 2) sum -= fr[lo++].cents;
    out.push(sum / (hi - lo));
  }
  return out;
}

/** Panta (unități pe secundă) prin regresie liniară. */
export function slope(ts: number[], ys: number[]): number {
  const n = ts.length;
  if (n < 2) return 0;
  const mt = ts.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (ts[i] - mt) * (ys[i] - my);
    den += (ts[i] - mt) ** 2;
  }
  return den ? num / den : 0;
}

/** Vibrato: oscilația în jurul centrului netezit. Null dacă nu sunt măcar două oscilații clare. */
export function vibrato(fr: Frame[]): Vibrato | null {
  if (fr.length < 12) return null;
  const base = smooth(fr, 0.4);
  const r = fr.map((f, i) => f.cents - base[i]);
  // treceri prin zero cu histerezis (3 cenți), ca zgomotul să nu numere oscilații false
  const cross: number[] = [];
  const peaks: number[] = [];
  let sign = 0;
  let peak = 0;
  for (let i = 0; i < r.length; i++) {
    const s = r[i] > 3 ? 1 : r[i] < -3 ? -1 : 0;
    if (s && s !== sign) {
      if (sign) {
        cross.push(fr[i].t);
        peaks.push(Math.abs(peak));
      }
      sign = s;
      peak = r[i];
    } else if (s === sign && Math.abs(r[i]) > Math.abs(peak)) peak = r[i];
  }
  if (cross.length < 4) return null;
  // Vibrato-ul pornește des abia după o secundă de ton drept. Micile tremurături dinainte trec și ele pragul de 3 cenți,
  // dar sunt rare și mici: numărate împreună cu vibrato-ul, îi scad viteza și amplitudinea. Păstrăm doar cel mai lung șir
  // de semi-oscilații la rând care au măcar 40% din amplitudinea celor mari.
  const big = [...peaks].sort((a, b) => a - b)[Math.floor(peaks.length * 0.75)];
  const need = Math.max(6, 0.4 * big);
  let from = 1;
  let to = 0;
  for (let i = 1, start = 1; i <= peaks.length; i++) {
    if (i < peaks.length && peaks[i] >= need) continue;
    if (i - start > to - from + 1) {
      from = start;
      to = i - 1;
    }
    start = i + 1;
  }
  const halves = to - from + 1;
  if (halves < 3) return null;
  // semi-oscilația i ține de la trecerea i−1 la trecerea i
  const span = cross[to] - cross[from - 1];
  if (span <= 0) return null;
  const rate = halves / 2 / span;
  const extent = median(peaks.slice(from, to + 1));
  if (extent < 8 || rate < 3 || rate > 9) return null;
  return { rate: Math.round(rate * 10) / 10, extent: Math.round(extent) };
}

/** Analiza unei note: tăiem atacul (0,25 s) și finalul (0,15 s), apoi centru, alunecare, vibrato. */
export function noteStats(fr: Frame[], tol: number): NoteStats | null {
  if (fr.length < 8) return null;
  const t0 = fr[0].t;
  const t1 = fr[fr.length - 1].t;
  const mid = fr.filter((f) => f.t >= t0 + 0.25 && f.t <= t1 - 0.15);
  const body = mid.length >= 8 ? mid : fr;
  const center = median(body.map((f) => f.cents));
  const sm = smooth(body, 0.4);
  const mae = sm.reduce((a, c) => a + Math.abs(c), 0) / sm.length;
  const inTol = sm.filter((c) => Math.abs(c) <= tol).length / sm.length;
  const drift = slope(body.map((f) => f.t), sm);
  const enter = smooth(fr, 0.15).findIndex((c) => Math.abs(c) <= 30);
  const onset = enter >= 0 ? Math.round((fr[enter].t - t0) * 100) / 100 : null;
  const head = fr.filter((f) => f.t <= t0 + 0.2).map((f) => f.cents);
  const scoop = head.length ? Math.round(median(head) - center) : 0;
  return {
    n: body.length,
    center: Math.round(center),
    mae: Math.round(mae),
    inTol: Math.round(inTol * 100) / 100,
    drift: Math.round(drift * 10) / 10,
    onset,
    scoop,
    vibrato: vibrato(body),
  };
}

/** Nota a reușit: centrul în toleranță cel puțin 80% din timp. */
export const noteOk = (s: NoteStats | null, tol: number): boolean => !!s && s.inTol >= 0.8 && Math.abs(s.center) <= tol;

// ---------- Niveluri ----------

export interface Level {
  n: number;
  name: string;
  /** toleranța de pornire, ± cenți față de centru */
  tol: number;
  /** cât ții nota la „Nota ținută” (s) */
  sustain: number;
  bpm: number;
  /** câte note pe o bătaie la vocalize */
  perBeat: number;
  /** tiparele vocalizelor, în semitonuri față de tonică */
  patterns: number[][];
  messa: boolean;
  agility: boolean;
  what: string;
}

const S5 = [0, 2, 4, 2, 0];
const S9 = [0, 2, 4, 5, 7, 5, 4, 2, 0];
const ARP = [0, 4, 7, 12, 7, 4, 0];
const OCT = [0, 2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 5, 4, 2, 0];
const MIN9 = [0, 2, 3, 5, 7, 5, 3, 2, 0];
const CHR = [0, 1, 2, 3, 4, 3, 2, 1, 0];
const ARP9 = [0, 4, 7, 12, 14, 12, 7, 4, 0];
const ARP2 = [0, 4, 7, 12, 16, 19, 16, 12, 7, 4, 0];

export const LEVELS: Level[] = [
  { n: 1, name: 'Nota potrivită', tol: 50, sustain: 2, bpm: 60, perBeat: 1, patterns: [[0, 2, 0], [0, 4, 0]], messa: false, agility: false, what: 'Imiți nota de referință și o ții scurt, cu atac moale; apoi doi pași mici, sus și înapoi.' },
  { n: 2, name: 'Stabilitate', tol: 35, sustain: 3, bpm: 60, perBeat: 1, patterns: [S5], messa: false, agility: false, what: 'Note ținute mai lung, fără să cobori; trei, patru trepte legate.' },
  { n: 3, name: 'Legato diatonic', tol: 30, sustain: 4, bpm: 72, perBeat: 1, patterns: [S9, ARP], messa: false, agility: false, what: 'Scări de cinci sunete și arpegii, legat, urcând pe semiton.' },
  { n: 4, name: 'Extindere controlată', tol: 25, sustain: 4, bpm: 80, perBeat: 1, patterns: [OCT, ARP, MIN9], messa: false, agility: false, what: 'Scara pe o octavă și arpegii în major și minor, în zona comodă.' },
  { n: 5, name: 'Control vocal', tol: 20, sustain: 5, bpm: 84, perBeat: 2, patterns: [OCT, MIN9, ARP], messa: true, agility: false, what: 'Messa di voce și note lungi cu vibrato liber, intonația păstrată în crescendo.' },
  { n: 6, name: 'Passaggio și agilitate', tol: 20, sustain: 5, bpm: 96, perBeat: 2, patterns: [S9, CHR, ARP9], messa: true, agility: true, what: 'Cromatic, agilitate în optimi, trecerea prin registre fără ruptură.' },
  { n: 7, name: 'Frază și context', tol: 15, sustain: 6, bpm: 104, perBeat: 2, patterns: [ARP9, OCT, CHR], messa: true, agility: true, what: 'Fraze lungi, intonație fină, agilitate mai rapidă.' },
  { n: 8, name: 'Nivel de conservator', tol: 15, sustain: 6, bpm: 112, perBeat: 4, patterns: [ARP2, OCT, CHR], messa: true, agility: true, what: 'Arpegii largi și rapide, șaisprezecimi, toleranță fină pe centrul notei.' },
];

export const levelOf = (n: number): Level => LEVELS[Math.max(1, Math.min(8, Math.round(n))) - 1];

/** Treptele toleranței (scară 3 jos / 1 sus): 3 reușite la rând strâng, o greșeală lărgește. */
export const TOL_STEPS = [50, 40, 35, 30, 25, 20, 15, 12, 10];

export interface Adapt {
  tol: number;
  streak: number;
}

export function adapt(a: Adapt, ok: boolean, minTol = 10): Adapt {
  const i = TOL_STEPS.findIndex((x) => x <= a.tol);
  const idx = i < 0 ? TOL_STEPS.length - 1 : i;
  if (!ok) return { tol: TOL_STEPS[Math.max(0, idx - 1)], streak: 0 };
  const streak = a.streak + 1;
  if (streak < 3) return { tol: a.tol, streak };
  const next = TOL_STEPS[Math.min(TOL_STEPS.length - 1, idx + 1)];
  return { tol: Math.max(minTol, next), streak: 0 };
}

/** Nivelul propus după testul de plasare: abaterea tipică și cât de bine ai ținut scara. V7 și V8 le alegi tu. */
export function placeLevel(noteErr: number[], scaleOk: number, vib: boolean): number {
  const err = median(noteErr);
  let lvl = err <= 8 ? 6 : err <= 12 ? 5 : err <= 18 ? 4 : err <= 25 ? 3 : err <= 35 ? 2 : 1;
  if (vib && lvl < 6 && err <= 18) lvl++;
  if (scaleOk < 0.6) lvl = Math.min(lvl, 3);
  if (scaleOk < 0.4) lvl = Math.min(lvl, 2);
  return lvl;
}

// ---------- Vocalize ----------

export interface NoteSlot {
  midi: number;
  /** începutul și sfârșitul notei, secunde de la prima notă */
  start: number;
  end: number;
}

/** Notele unei vocalize: tiparul pe tonica dată, la tempo, cu `perBeat` note pe bătaie. */
export function slots(pattern: number[], root: number, bpm: number, perBeat: number): NoteSlot[] {
  const d = 60 / bpm / perBeat;
  return pattern.map((p, i) => ({ midi: root + p, start: i * d, end: (i + 1) * d + (i === pattern.length - 1 ? d : 0) }));
}

/** Cadrele dintr-o notă de vocaliză: lăsăm afară primul sfert (tranziția) și ultimele 10%. */
export function slotFrames(fr: Frame[], s: NoteSlot): Frame[] {
  const len = s.end - s.start;
  return fr.filter((f) => f.t >= s.start + len * 0.25 && f.t <= s.end - len * 0.1);
}

/** Tonicile pe care urci vocaliza: din zona comodă, pe semiton, cât încape tiparul. */
export function roots(pattern: number[], low: number, high: number, reps = 3): number[] {
  const top = Math.max(...pattern);
  const out: number[] = [];
  for (let r = low; r + top <= high && out.length < reps; r++) out.push(r);
  return out.length ? out : [low];
}

// ---------- Ambitus ----------

/** Zona de lucru estimată din ambitusul stabil de azi: lași câte un ton jos și un ton și jumătate sus. Nu e o clasificare de voce. */
export function workZone(low: number, high: number): { low: number; high: number } {
  if (high - low < 7) return { low, high };
  return { low: low + 2, high: high - 3 };
}

// ---------- Messa di voce ----------

export interface Messa {
  /** dB câștigați de la început la vârf */
  rise: number;
  /** dB pierduți de la vârf la final */
  fall: number;
  /** unde a fost vârful (0..1 din durată) */
  peakAt: number;
  /** cât s-a mutat centrul notei de la început până la vârf (cenți) */
  pitchShift: number;
}

export function messa(fr: Frame[]): Messa | null {
  const f = fr.filter((x) => x.db !== undefined);
  if (f.length < 20) return null;
  const t0 = f[0].t;
  const dur = f[f.length - 1].t - t0;
  if (dur < 2) return null;
  const db = smooth(f.map((x) => ({ t: x.t, cents: x.db as number })), 0.5);
  let pk = 0;
  for (let i = 1; i < db.length; i++) if (db[i] > db[pk]) pk = i;
  const avg = (a: number, b: number) => {
    const xs = db.filter((_, i) => f[i].t >= t0 + a && f[i].t <= t0 + b);
    return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : db[0];
  };
  const start = avg(0, 0.6);
  const end = avg(dur - 0.6, dur);
  // Centrul notei se ia de pe curba netezită (fără vibrato), nu de pe cadrele brute: cu vibrato larg, mediana a 0,8 s de
  // cadre brute se mută singură cu până la 25 de cenți, după cum cad oscilațiile în fereastră, și ieșea o coborâre falsă.
  const center = smooth(f, 0.4);
  const cAt = (a: number, b: number) => median(center.filter((_, i) => f[i].t >= a && f[i].t <= b));
  const tp = f[pk].t;
  return {
    rise: Math.round((db[pk] - start) * 10) / 10,
    fall: Math.round((db[pk] - end) * 10) / 10,
    peakAt: Math.round(((tp - t0) / dur) * 100) / 100,
    pitchShift: Math.round(cAt(tp - 0.4, tp + 0.4) - cAt(t0, t0 + 0.8)),
  };
}

export const toDb = (rms: number): number => 20 * Math.log10(Math.max(rms, 1e-5));

/** Verdictul pentru messa di voce, pe înțeles. */
export function messaVerdict(m: Messa): string[] {
  const out: string[] = [];
  out.push(m.rise >= 6 ? `Crescendo clar: +${m.rise} dB.` : `Crescendo mic: +${m.rise} dB. Lasă-l să crească treptat, din aer, nu din gât.`);
  out.push(m.fall >= 6 ? `Decrescendo clar: −${m.fall} dB.` : `Decrescendo scurt: −${m.fall} dB. Revino la piano fără să lași nota să cadă.`);
  out.push(m.peakAt >= 0.35 && m.peakAt <= 0.65 ? 'Vârful a venit la mijloc, cum trebuie.' : m.peakAt < 0.35 ? 'Ai ajuns prea repede la forte. Împarte crescendo-ul pe toată prima jumătate.' : 'Forte-ul a venit târziu. Pornește crescendo-ul mai devreme.');
  out.push(Math.abs(m.pitchShift) <= 15 ? 'Intonația a rămas pe loc în crescendo.' : m.pitchShift > 0 ? `În forte ai urcat cu ${m.pitchShift} cenți. Păstrează nota, crește doar volumul.` : `În forte ai coborât cu ${-m.pitchShift} cenți. Mai mult aer, nu mai multă apăsare.`);
  return out;
}

/** Comparația vibrato-ului cu propriul istoric: descriptiv, fără normă impusă. */
export function vibratoNote(v: Vibrato | null, history: Vibrato[]): string {
  if (!v) return 'Fără vibrato măsurabil pe această notă. E în regulă la nivelurile de început sau dacă l-ai ținut drept intenționat.';
  const base = `Vibrato: ${v.rate.toFixed(1)} oscilații pe secundă, ±${v.extent} cenți.`;
  if (history.length < 3) return `${base} Strâng încă date ca să-l compar cu al tău de obicei.`;
  const r = median(history.map((h) => h.rate));
  const e = median(history.map((h) => h.extent));
  const dr = v.rate - r;
  const de = v.extent - e;
  const parts: string[] = [];
  if (Math.abs(dr) >= 0.6) parts.push(dr > 0 ? 'mai rapid decât de obicei' : 'mai lent decât de obicei');
  if (Math.abs(de) >= 15) parts.push(de > 0 ? 'mai larg' : 'mai îngust');
  return parts.length ? `${base} Azi e ${parts.join(' și ')} (de obicei ${r.toFixed(1)} pe secundă, ±${Math.round(e)}).` : `${base} La fel ca de obicei.`;
}

/** Numele unei note după MIDI, cu octava: „Sol³”. */
export function midiName(m: number): string {
  const names = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
  const sup = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸'];
  const r = Math.round(m);
  const oct = Math.floor(r / 12) - 1;
  return names[((r % 12) + 12) % 12] + (sup[oct] ?? String(oct));
}

/** Nume intern („C#4”) pentru redare. */
export function midiPitch(m: number): string {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const r = Math.round(m);
  return names[((r % 12) + 12) % 12] + String(Math.floor(r / 12) - 1);
}
