// Verificările din al doilea val de exerciții din carte: linia neîntreruptă, vocalele egale, supratema, dozarea.
// Fără DOM, ca să le poată testa node.
import { stateWord } from './gcheck.ts';

// ---------- Linia neîntreruptă (P1-XIII-02) ----------

export interface LineFrame {
  t: number;
  /** se aude o notă clară în acest cadru */
  on: boolean;
}

export interface LineStats {
  /** cât la sută din frază a fost sunet */
  pct: number;
  /** opriri de cel puțin GAP_SEC între primul și ultimul sunet */
  gaps: number;
  /** durata frazei, de la primul la ultimul sunet */
  sec: number;
}

/** O tăcere mai scurtă e o consoană sau o ezitare a detectorului, nu o oprire. */
export const GAP_SEC = 0.25;

/** Cât din frază a fost sunet și de câte ori s-a oprit. Măsurăm doar între primul și ultimul sunet. */
export function continuity(fr: LineFrame[]): LineStats | null {
  const first = fr.findIndex((f) => f.on);
  if (first < 0) return null;
  let last = fr.length - 1;
  while (last > first && !fr[last].on) last--;
  let on = 0;
  let off = 0;
  let run = 0;
  let gaps = 0;
  for (let i = first + 1; i <= last; i++) {
    const dt = Math.min(0.3, Math.max(0, fr[i].t - fr[i - 1].t));
    if (fr[i - 1].on) on += dt;
    else {
      off += dt;
      run += dt;
    }
    if (fr[i].on) {
      if (run >= GAP_SEC) gaps++;
      run = 0;
    }
  }
  const sec = on + off;
  if (sec < 0.5) return null;
  return { pct: Math.round((100 * on) / sec), gaps, sec: Math.round(sec * 10) / 10 };
}

/** Varianta legată față de cea separată. */
export function lineVerdict(a: LineStats | null, b: LineStats | null): { ok: boolean; text: string } {
  if (!b) return { ok: false, text: 'Nu am auzit nicio notă clară. Cântă mai aproape de telefon, pe vocala „a”.' };
  if (b.gaps === 0 && b.pct >= 85) {
    const was = a && a.gaps > 0 ? ` Separat aveai ${a.gaps} ${a.gaps === 1 ? 'oprire' : 'opriri'} și sunet ${a.pct}% din timp.` : '';
    return { ok: true, text: `Legat: sunet ${b.pct}% din timp, nicio oprire.${was} Acum e o linie.` };
  }
  if (a && b.gaps < a.gaps) {
    return { ok: false, text: `Mai legat decât prima dată: ${b.gaps} ${b.gaps === 1 ? 'oprire' : 'opriri'} față de ${a.gaps}. Mai cântă o dată, cu gândul dus până la ultima notă.` };
  }
  if (b.gaps === 0) return { ok: false, text: `Fără opriri, dar sunetul a ținut doar ${b.pct}% din timp. Ține fiecare notă până începe următoarea.` };
  return { ok: false, text: `Linia s-a rupt de ${b.gaps} ori. Ia aer înainte și nu opri sunetul între note.` };
}

// ---------- Vocalele egale (P2-V-06) ----------

export const VOWELS = ['A', 'E', 'I', 'O', 'U'] as const;
export const VOWEL_CENTS = 15;
export const VOWEL_DB = 4;

export interface VowelTake {
  v: string;
  /** înălțimea medie (MIDI zecimal) sau null dacă vocala nu s-a auzit destul */
  midi: number | null;
  db: number | null;
}

export interface VowelRow {
  v: string;
  /** abaterea față de mijlocul celorlalte vocale, în cenți (fără octavă) */
  cents: number | null;
  /** tăria față de mijlocul celorlalte, în dB */
  db: number | null;
}

/** „12 cenți”, „30 de cenți”: de la 20 în sus româna cere „de”. */
export const centi = (n: number): string => `${n} ${n % 100 >= 20 || (n >= 100 && n % 100 === 0) ? 'de ' : ''}cenți`;

const mid = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const wrap = (c: number): number => {
  let d = c % 1200;
  if (d < 0) d += 1200;
  return d >= 600 ? d - 1200 : d;
};

/** Fiecare vocală față de mijlocul celor măsurate: o vocală care cade sau slăbește iese în evidență. */
export function vowelRows(takes: VowelTake[]): VowelRow[] {
  const ok = takes.filter((t) => t.midi !== null && t.db !== null);
  if (ok.length < 2) return takes.map((t) => ({ v: t.v, cents: null, db: null }));
  const ref = ok[0].midi as number;
  const rel = ok.map((t) => wrap(((t.midi as number) - ref) * 100));
  const mc = mid(rel);
  const md = mid(ok.map((t) => t.db as number));
  return takes.map((t) => (t.midi === null || t.db === null
    ? { v: t.v, cents: null, db: null }
    : { v: t.v, cents: Math.round(wrap(((t.midi as number) - ref) * 100) - mc), db: Math.round(((t.db as number) - md) * 10) / 10 }));
}

export function vowelVerdict(rows: VowelRow[]): { ok: boolean; lines: string[] } {
  const got = rows.filter((r) => r.cents !== null && r.db !== null);
  if (got.length < 3) return { ok: false, lines: ['Nu am auzit destule vocale. Cântă mai aproape de telefon și reia.'] };
  const lines: string[] = [];
  const pitch = [...got].sort((a, b) => Math.abs(b.cents as number) - Math.abs(a.cents as number))[0];
  const weak = [...got].sort((a, b) => (a.db as number) - (b.db as number))[0];
  if (Math.abs(pitch.cents as number) > VOWEL_CENTS) {
    lines.push(`„${pitch.v}” ${(pitch.cents as number) < 0 ? 'coboară' : 'urcă'} cu ${centi(Math.abs(pitch.cents as number))} față de celelalte. Schimbă doar forma gurii, nota rămâne pe loc.`);
  }
  if ((weak.db as number) < -VOWEL_DB) {
    lines.push(`„${weak.v}” sună cu ${Math.abs(Math.round(weak.db as number))} dB mai slab. Nu o împinge: caută-i locul, cu același aer ca la celelalte.`);
  }
  if (lines.length) return { ok: false, lines };
  const maxC = Math.max(...got.map((r) => Math.abs(r.cents as number)));
  const maxD = Math.max(...got.map((r) => Math.abs(r.db as number)));
  return { ok: true, lines: [`Vocale egale: cel mult ${centi(maxC)} și ${Math.round(maxD)} dB între ele.`] };
}

// ---------- Supratema (P1-XV-01, P1-XV-02) ----------

export type SuperKind = 'empty' | 'state' | 'ok';

/** Supratema trebuie să fie o acțiune, nu o stare. */
export function superCheck(text: string): { kind: SuperKind; word?: string } {
  const t = text.trim();
  if (t.replace(/^vreau\s+s[ăa][\s-]*/i, '').trim().length < 3) return { kind: 'empty' };
  const w = stateWord(t);
  return w ? { kind: 'state', word: w } : { kind: 'ok' };
}

/** „Vreau să …”, oricum ar fi scris-o. */
export const superText = (text: string): string => {
  const t = text.trim().replace(/[.!]+$/, '');
  if (!t) return '';
  if (/^vreau\b/i.test(t)) return t;
  return /^s[ăa][\s-]/i.test(t) ? `vreau ${t}` : `vreau să ${t}`;
};

/** Câte bucăți duc spre supratemă și ce faci cu cele care nu duc. */
export function serveVerdict(ok: (boolean | null)[]): string {
  if (!ok.length || ok.some((x) => x === null)) return 'Alege pentru fiecare bucată: duce sau nu spre supratemă.';
  const n = ok.length;
  const yes = ok.filter(Boolean).length;
  if (yes === n) return 'Toate bucățile duc spre supratemă. Aria are un singur drum.';
  const off = ok.map((x, i) => (x ? 0 : i + 1)).filter(Boolean);
  if (yes * 2 >= n) return `${yes} din ${n} bucăți duc spre supratemă. La ${off.length > 1 ? 'bucățile' : 'bucata'} ${off.join(' și ')}: schimbă verbul sau întreabă-te ce caută acolo.`;
  return `Doar ${yes} din ${n} bucăți duc spre supratemă. Poate e prea îngustă: caută un verb care le cuprinde pe toate.`;
}

// ---------- Dozarea (P2-VII-02) ----------

export type DoseKind = 'todo' | 'flat' | 'front' | 'twin' | 'early' | 'good';

/** Harta ariei: cât dai în fiecare bucată, de la 1 la 5 (0 = încă nealeasă). */
export function doseVerdict(levels: number[]): { kind: DoseKind; text: string } {
  const n = levels.length;
  if (n < 2 || levels.some((x) => !x)) return { kind: 'todo', text: 'Alege un nivel pentru fiecare bucată.' };
  const max = Math.max(...levels);
  if (max === Math.min(...levels)) return { kind: 'flat', text: 'Toate bucățile sunt la același nivel. Fără diferențe nu există creștere: alege un vârf.' };
  if (levels[0] === max) return { kind: 'front', text: 'Dai tot din prima bucată. Nu mai ai unde crește: coboară începutul cu o treaptă sau două.' };
  const peaks = levels.map((x, i) => (x === max ? i + 1 : 0)).filter(Boolean);
  if (peaks.length > 1) return { kind: 'twin', text: `Ai ${peaks.length} vârfuri la fel de mari (bucățile ${peaks.join(' și ')}). Alege unul singur; celelalte coboară cu o treaptă.` };
  const p = peaks[0];
  if (p - 1 < (n - 1) / 2) return { kind: 'early', text: `Vârful vine devreme, la bucata ${p} din ${n}. Dacă acolo e culminația din partitură, e bine. Altfel păstrează rezerva pentru mai târziu.` };
  return { kind: 'good', text: `Un singur vârf, la bucata ${p} din ${n}, iar începutul are rezervă. Așa crește o arie.` };
}

// ---------- Imaginația (P1-IV-14) și mercurul (P2-IV-05) ----------

export const LENS = ['Privitor', 'Mă văd pe mine', 'Sunt înăuntru'] as const;

export const lensNote = (i: number): string => (i === 2
  ? 'Da. Doar dinăuntru poți face ceva. Cartea numește starea aceasta „eu sunt”.'
  : i === 1
    ? 'Când te vezi din afară ești încă spectatorul tău. Reia pasul și privește doar ce e în fața ta.'
    : 'Ca privitor nu poți atinge nimic din film. Reia pasul și fă un pas înăuntru: ce e la un braț de tine?');

/** Încheieturile prin care trece picătura, de la degete la umăr. */
export const JOINTS = ['degete', 'palmă', 'încheietură', 'cot', 'umăr'] as const;
/** Cât durează un drum, de la degete la umăr sau înapoi. */
export const FLOW_SEC = 8;

/** Unde e picătura la un moment dat: poziția 0…1 de la degete la umăr, încheietura și numărul de treceri întregi. */
export function flowAt(elapsed: number): { pos: number; joint: number; passes: number; up: boolean } {
  const k = Math.max(0, elapsed) / FLOW_SEC;
  const passes = Math.floor(k);
  const up = passes % 2 === 0;
  const f = k - passes;
  const pos = up ? f : 1 - f;
  return { pos, joint: Math.min(JOINTS.length - 1, Math.round(pos * (JOINTS.length - 1))), passes, up };
}

export function flowVerdict(passes: number, breaks: number, last?: { passes: number; breaks: number }): string {
  if (passes < 2) return 'Fă cel puțin un drum dus și întors.';
  const base = breaks === 0 ? `${passes} treceri fără nicio întrerupere. Mișcarea curge.` : `${passes} treceri, ${breaks} ${breaks === 1 ? 'întrerupere' : 'întreruperi'}.`;
  if (!last || last.passes < 2) return breaks ? `${base} Unde se rupe, încetinește: de obicei la cot sau la încheietură.` : base;
  const now = breaks / passes;
  const was = last.breaks / last.passes;
  return now < was ? `${base} Mai lin decât data trecută.` : now > was ? `${base} Data trecută a curs mai bine: verifică umărul și încetinește.` : `${base} La fel ca data trecută.`;
}
