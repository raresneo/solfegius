// Încălzirea vocală ghidată: pașii, ce se rostește, la ce ajută fiecare și rezumatul. Logică pură, testată în node.
// Ordinea urmează practica obișnuită: corp, aer, gură aproape închisă (buze vibrate, mormăit), alunecări, apoi vocale deschise.
import { midiName, roots } from './analysis.ts';
import type { Glide } from './tehnici.ts';

export type WarmKind = 'timer' | 'breath' | 'glide' | 'pattern' | 'hold';

export interface WarmStep {
  id: string;
  title: string;
  /** rostit de ghidul vocal: scurt, fără litere răzlețe pe care vocea le-ar citi pe silabe */
  say: string;
  /** pe ecran, lângă exercițiu */
  how: string;
  /** „La ce ajută” */
  why: string;
  kind: WarmKind;
  /** cât durează, cu tot cu ascultat (secunde, estimare) */
  sec: number;
  /** respirația: secunde de inspirat și de expirat */
  inSec?: number;
  outSec?: number;
  /** tiparul, în semitonuri față de tonică, și tempo-ul */
  pattern?: number[];
  bpm?: number;
  /** pe ce sunet se cântă */
  sound?: string;
  /** intră și în varianta scurtă */
  short: boolean;
}

export const WARMUP: WarmStep[] = [
  {
    id: 'corp', title: 'Trezește corpul', kind: 'timer', sec: 40, short: false,
    say: 'Rotește umerii înapoi de cinci ori, rar. Apoi lasă maxilarul să cadă și masează-i ușor încheieturile.',
    how: 'Stai în picioare, cu genunchii moi și gâtul lung. Nu cânți încă nimic.',
    why: 'Umerii și maxilarul încordați strâng gâtul. Îi relaxezi înainte de primul sunet, ca vocea să pornească liberă.',
  },
  {
    id: 'aer', title: 'Aerul', kind: 'breath', sec: 60, inSec: 4, outSec: 8, short: true,
    say: 'Inspiră pe nas patru secunde, cu coastele în lateral. Expiră opt secunde pe un s lung, egal până la capăt.',
    how: 'Cercul crește când inspiri și scade când expiri. Cinci respirații.',
    why: 'Expirația lungă și egală e motorul vocii. Pe „sss” simți cât aer dai, fără să pui corzile la lucru.',
  },
  {
    id: 'buze', title: 'Buzele vibrate', kind: 'glide', sec: 45, sound: 'buze vibrate', short: true,
    say: 'Cu buzele vibrând, ca un motoraș, alunecă încet de jos în sus și înapoi. De două ori.',
    how: 'Dacă buzele nu vibrează, sprijină obrajii cu degetele sau cântă printr-un pai.',
    why: 'Cu gura aproape închisă, presiunea se întoarce spre corzi și le ajută să vibreze cu efort mic. E cel mai blând început pentru voce.',
  },
  {
    id: 'mormait', title: 'Mormăit pe cinci note', kind: 'pattern', sec: 75, pattern: [7, 5, 4, 2, 0], bpm: 72, sound: 'mmm', short: true,
    say: 'Cu gura închisă, mormăie cinci note în coborâre, după pian. Caută furnicături pe buze și pe nas.',
    how: 'Asculți tiparul, apoi îl cânți pe metronom. Urcăm de trei ori, cu câte un semiton.',
    why: 'Mormăitul aduce sunetul în față, pe rezonanță, la volum mic. Coborârea așază vocea fără să o împingă.',
  },
  {
    id: 'sirena', title: 'Sirena pe „ng”', kind: 'glide', sec: 45, sound: '„ng”', short: false,
    say: 'Pe sunetul din nas de la sfârșitul cuvântului lung, alunecă din josul vocii până sus și înapoi, fără trepte.',
    how: 'Limba rămâne lipită de cerul gurii. Mergi cât e comod, nu până la limită.',
    why: 'Sirena întinde corzile pe tot ambitusul și leagă registrele. După ea, notele înalte vin mai ușor.',
  },
  {
    id: 'vocale', title: 'Vocala deschisă', kind: 'pattern', sec: 75, pattern: [0, 4, 7, 4, 0], bpm: 80, sound: '„a”', short: false,
    say: 'Acum deschide pe vocala a. Cântă arpegiul legat, după pian, cu gura înaltă și maxilarul liber.',
    how: 'Trei tonalități, din semiton în semiton. Dacă „a” e greu sus, rotunjește-l spre „o”.',
    why: 'Treci de la sunetul închis la vocala pe care cânți de fapt. Arpegiul arată dacă aerul ține nota și la salturi.',
  },
  {
    id: 'control', title: 'Nota de control', kind: 'hold', sec: 30, sound: '„a”', short: true,
    say: 'La final, ține o notă comodă patru secunde, la volum mediu. Las-o să sune singură.',
    how: 'Aceeași măsurătoare ca la Nota ținută: centrul, stabilitatea și vibrato-ul.',
    why: 'O notă liberă și stabilă îți spune că vocea e caldă. Dacă tremură sau coboară, mai fă o dată buzele vibrate.',
  },
];

/** Rostit la rezumat. */
export const WARM_DONE = 'Gata. Vocea e caldă. Bea o gură de apă și cântă primele minute la volum mediu.';
/** Tot ce rostește ghidul: pentru clipurile cu vocea înregistrată. */
export const WARM_SAYS: string[] = [...WARMUP.map((s) => s.say), WARM_DONE];

export type WarmMode = 'scurta' | 'completa';
export const warmSteps = (mode: WarmMode): WarmStep[] => (mode === 'scurta' ? WARMUP.filter((s) => s.short) : WARMUP);
export const warmMinutes = (steps: WarmStep[]): number => Math.round(steps.reduce((a, s) => a + s.sec, 0) / 60);
/** Pașii în care se cântă (restul sunt corpul și aerul). */
export const sung = (s: WarmStep): boolean => s.kind === 'glide' || s.kind === 'pattern' || s.kind === 'hold';
/** Toleranța la încălzire: largă. Aici contează senzația, nu precizia. */
export const warmTol = (tol: number): number => Math.max(40, tol);

export interface Zone {
  workLow: number;
  workHigh: number;
}
/** Fără ambitus măsurat, pornim de la o notă aleasă după felul vocii. */
export const WARM_BASES = [
  { label: 'Voce gravă', base: 48 },
  { label: 'Voce înaltă', base: 57 },
] as const;

const clamp = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));

/**
 * Tonica de pornire a tiparelor: puțin peste josul zonei de lucru, ca vârful celui mai lung tipar, urcat de două ori,
 * să rămână în zonă. `shift` e mutarea aleasă de cântăreț („mai jos”, „mai sus”). Null = nu știm încă vocea.
 */
export function warmBase(zone: Zone | null, chosen: number | null, shift = 0): number | null {
  if (zone) return clamp(zone.workLow + 2, zone.workLow, Math.max(zone.workLow, zone.workHigh - 9)) + shift;
  return chosen === null ? null : chosen + shift;
}

/** Tonicile unui tipar: de la bază, urcând pe semiton, cât încape în zona de lucru (cel mult trei). */
export function warmRoots(pattern: number[], base: number, zone: Zone | null): number[] {
  const top = Math.max(...pattern);
  return roots(pattern, base, zone ? Math.max(zone.workHigh, base + top) : base + top + 2, 3);
}

/** Nota de control: o terță peste bază, în zona de lucru. */
export const warmHold = (base: number, zone: Zone | null): number => (zone ? clamp(base + 4, Math.min(base, zone.workLow), Math.max(base, zone.workHigh)) : base + 4);

export interface BreathPhase {
  phase: 'in' | 'out';
  /** secunde rămase din fază, rotunjite în sus */
  left: number;
  /** respirații întregi încheiate */
  done: number;
  /** cât de plin e cercul, 0..1 */
  fill: number;
}

export function breathPhase(t: number, inSec: number, outSec: number): BreathPhase {
  const cycle = inSec + outSec;
  const x = ((t % cycle) + cycle) % cycle;
  const done = Math.max(0, Math.floor(t / cycle));
  return x < inSec
    ? { phase: 'in', left: Math.ceil(inSec - x), done, fill: x / inSec }
    : { phase: 'out', left: Math.ceil(cycle - x), done, fill: 1 - (x - inSec) / outSec };
}

export interface WarmResult {
  state: 'done' | 'partial' | 'skipped';
  /** alunecare: cea mai largă */
  low?: number;
  high?: number;
  span?: number;
  gaps?: number;
  /** tipar: cât din note au fost pe loc, 0..1 */
  score?: number;
  /** nota de control */
  center?: number;
  steady?: boolean;
}

const plural = (n: number, one: string, many: string): string => (n === 1 ? one : `${n} ${n % 100 >= 20 || n % 100 === 0 ? 'de ' : ''}${many}`);

/** Verdictul unei alunecări la încălzire: blând, fără „greșit”. Microfonul prinde mai greu buzele vibrate decât o vocală. */
export function glideLines(g: Glide | null, sound: string): { ok: boolean; title: string; lines: string[] } {
  if (!g) return { ok: false, title: 'Nu te-am auzit destul', lines: [`Microfonul prinde mai greu ${sound}. Contează senzația: sunet ușor, fără efort. Poți reface mai aproape de telefon sau merge mai departe.`] };
  const lines = [g.span < 2 ? `Ai rămas în jurul notei ${midiName(g.low)}.` : `Ai alunecat între ${midiName(g.low)} și ${midiName(g.high)}: ${plural(g.span, 'un semiton', 'semitonuri')}.`];
  if (g.span < 5) lines.push('Întinde alunecarea: pornește mai de jos și urcă puțin mai sus, tot fără efort.');
  if (g.gaps) lines.push(`Sunetul s-a oprit ${g.gaps === 1 ? 'o dată' : `de ${g.gaps} ori`}. Ține aerul în mișcare până la capăt.`);
  if (g.jumps) lines.push(`Vocea a sărit în jurul notei ${midiName(g.at ?? g.low)}. E trecerea ta: treci prin ea mai încet și mai încet ca volum.`);
  const ok = g.span >= 5 && !g.gaps;
  if (ok && !g.jumps) lines.push('Alunecare legată, fără opriri.');
  return { ok, title: ok ? '✓ Alunecare bună' : 'Mai întinde-o', lines };
}

export interface WarmSummary {
  ready: boolean;
  title: string;
  lines: string[];
  /** 0..1, pentru istoric */
  score: number;
}

export function warmSummary(steps: WarmStep[], res: Record<string, WarmResult | undefined>, range: { low: number; high: number } | null): WarmSummary {
  const state = (s: WarmStep) => res[s.id]?.state ?? 'skipped';
  const done = steps.filter((s) => state(s) === 'done');
  const skipped = steps.filter((s) => state(s) === 'skipped');
  const voice = steps.filter(sung);
  const voiceDone = voice.filter((s) => state(s) !== 'skipped');
  const lines = [`Ai făcut ${done.length} din ${plural(steps.length, 'un pas', 'pași')}.${skipped.length ? ` Sărit: ${skipped.map((s) => s.title).join(', ')}.` : ''}`];

  const glides = steps.filter((s) => s.kind === 'glide').map((s) => res[s.id]).filter((r): r is WarmResult => !!r && r.span !== undefined);
  const wide = glides.sort((a, b) => (b.span as number) - (a.span as number))[0];
  if (wide && (wide.span as number) >= 2) {
    lines.push(`În alunecări ai acoperit ${plural(wide.span as number, 'un semiton', 'semitonuri')}, de la ${midiName(wide.low as number)} la ${midiName(wide.high as number)}.`
      + (range && (wide.high as number) >= range.high - 2 ? ' Ai ajuns aproape de vârful ambitusului tău stabil.' : ''));
  }
  const pats = steps.filter((s) => s.kind === 'pattern').map((s) => res[s.id]?.score).filter((x): x is number => x !== undefined);
  if (pats.length) lines.push(`Tiparele cântate: ${Math.round((pats.reduce((a, b) => a + b, 0) / pats.length) * 100)}% din note pe loc, cu toleranță largă.`);
  const hold = res.control;
  const shaky = !!hold && hold.center !== undefined && hold.steady === false;
  if (hold && hold.center !== undefined) {
    lines.push(hold.steady ? `Nota de control: stabilă, la ${hold.center > 0 ? '+' : hold.center < 0 ? '−' : ''}${Math.abs(hold.center)} cenți de centru.` : 'Nota de control a tremurat sau a alunecat. Mai fă o dată buzele vibrate, apoi începe ușor.');
  }
  const ready = voice.length > 0 && voiceDone.length >= Math.ceil(voice.length * 0.6) && !shaky;
  lines.push(ready
    ? 'Poți trece la antrenament sau la repertoriu. Primele minute cântă încă la volum mediu.'
    : voiceDone.length < Math.ceil(voice.length * 0.6)
      ? 'Ai sărit pași cu voce. Înainte de note înalte sau de forte, fă măcar buzele vibrate și mormăitul.'
      : 'Vocea nu e încă așezată. Nu forța: încă două minute de buze vibrate și mormăit.');
  return { ready, title: ready ? 'Vocea e caldă' : 'Încălzire parțială', lines, score: steps.length ? Math.round(((done.length + 0.5 * steps.filter((s) => state(s) === 'partial').length) / steps.length) * 100) / 100 : 0 };
}
