// Auzul: conținutul și întrebările antrenorului de auz adaptiv (E1–E8). Logică pură, fără sunet și fără DOM,
// ca să o putem testa. Trepte după cadență, intervale, game și moduri, acorduri, cadențe, serii de note, cântat din auz.
import { pick, shuffle, weightedPick } from '../lib/random.ts';
import type { Rng } from '../lib/random.ts';
import { review, weightFor } from '../lib/srs.ts';
import type { Deck } from '../lib/srs.ts';

export type Kind = 'trepte' | 'canta' | 'intervale' | 'serii' | 'game' | 'acorduri' | 'cadente';
/** Cum numim treptele: cifre romane, Do mobil (ca în Do major / la minor) sau Do fix (numele reale din tonalitate). */
export type DoMode = 'trepte' | 'mobil' | 'fix';

/** Un sunet de redat: una sau mai multe note deodată, la t secunde de la început. */
export interface Ev {
  t: number;
  midi: number[];
  dur: number;
}

export interface Key {
  pc: number;
  /** litera tonicii (0 = Do) și alterația ei */
  letter: number;
  acc: number;
  minor: boolean;
  /** tonica în MIDI, între Sol³ și Fa♯⁴ */
  tonic: number;
}

export interface Question {
  kind: Kind;
  /** elementul întrebat: cheia din statistici */
  id: string;
  key: Key | null;
  /** cadența care fixează tonalitatea (goală când nu e nevoie) */
  ctx: Ev[];
  body: Ev[];
  options: string[];
  /** răspunsul așteptat; mai multe elemente doar la serii */
  answer: string[];
  root: number;
  /** acordul din mijlocul cadenței, ca varianta „ce ai ales” să sune la fel până la final */
  x?: Chord;
  /** la „cântă treapta”: nota țintă */
  target?: number;
}

// ---------- Note, tonalități, trepte ----------

const SEM = [0, 2, 4, 5, 7, 9, 11];
const RO = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
const MAJ = [0, 2, 4, 5, 7, 9, 11];
/** minorul armonic: sensibila e urcată, ca în cadență */
const MIN = [0, 2, 3, 5, 7, 8, 11];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const CHROMA: Record<string, [idx: number, semis: number, roman: string]> = {
  b2: [1, 1, '♭II'], b3: [2, 3, '♭III'], '#4': [3, 6, '♯IV'], b6: [5, 8, '♭VI'], b7: [6, 10, '♭VII'],
};
const MAJ_KEYS: [number, number][] = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];
const MIN_KEYS: [number, number][] = [[0, 0], [0, 1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [6, -1], [6, 0]];

const accStr = (a: number): string => (a === 0 ? '' : a === 1 ? '♯' : a === 2 ? '×' : a === -1 ? '♭' : a === -2 ? '♭♭' : '?');

export function keyOf(pc: number, minor: boolean): Key {
  const [letter, acc] = (minor ? MIN_KEYS : MAJ_KEYS)[pc];
  return { pc, letter, acc, minor, tonic: pc <= 6 ? 60 + pc : 48 + pc };
}

export function keyName(k: Key): string {
  const n = RO[k.letter] + accStr(k.acc);
  return k.minor ? `${n.toLowerCase()} minor` : `${n} major`;
}

/** Treapta unei opțiuni („d5”, „db3”): indicele literei și semitonurile față de tonică. */
export function degree(opt: string, minor: boolean): { idx: number; semis: number; roman: string } {
  const d = opt.slice(1);
  const c = CHROMA[d];
  if (c) return { idx: c[0], semis: c[1], roman: c[2] };
  const i = Number(d) - 1;
  return { idx: i, semis: (minor ? MIN : MAJ)[i], roman: ROMAN[i] };
}

/** Numele corect scris al unei trepte într-o tonalitate („Fa♯”, „Si♭”, „Fa×”). */
export function spell(key: { letter: number; acc: number }, idx: number, semis: number): string {
  const letter = (key.letter + idx) % 7;
  let acc = (((SEM[key.letter] + key.acc + semis - SEM[letter]) % 12) + 12) % 12;
  if (acc > 6) acc -= 12;
  return RO[letter] + accStr(acc);
}

export function degLabel(opt: string, key: Key, mode: DoMode): string {
  const d = degree(opt, key.minor);
  if (mode === 'trepte') return d.roman;
  if (mode === 'mobil') return spell(key.minor ? { letter: 5, acc: 0 } : { letter: 0, acc: 0 }, d.idx, d.semis);
  return spell(key, d.idx, d.semis);
}

// ---------- Intervale, acorduri, game, cadențe ----------

export const INTERVALS: Record<number, [short: string, long: string]> = {
  1: ['2m', 'secundă mică'], 2: ['2M', 'secundă mare'], 3: ['3m', 'terță mică'], 4: ['3M', 'terță mare'],
  5: ['4p', 'cvartă perfectă'], 6: ['4+', 'triton'], 7: ['5p', 'cvintă perfectă'], 8: ['6m', 'sextă mică'],
  9: ['6M', 'sextă mare'], 10: ['7m', 'septimă mică'], 11: ['7M', 'septimă mare'], 12: ['8p', 'octavă'],
  13: ['9m', 'nonă mică'], 14: ['9M', 'nonă mare'], 15: ['10m', 'decimă mică'], 16: ['10M', 'decimă mare'],
};

export const CHORDS: Record<string, { name: string; semis: number[] }> = {
  'a:M': { name: 'major', semis: [0, 4, 7] },
  'a:m': { name: 'minor', semis: [0, 3, 7] },
  'a:d': { name: 'micșorat', semis: [0, 3, 6] },
  'a:A': { name: 'mărit', semis: [0, 4, 8] },
  'a:M6': { name: 'major · sextă (răst. I)', semis: [0, 3, 8] },
  'a:M64': { name: 'major · cvartsextă (răst. II)', semis: [0, 5, 9] },
  'a:m6': { name: 'minor · sextă (răst. I)', semis: [0, 4, 9] },
  'a:m64': { name: 'minor · cvartsextă (răst. II)', semis: [0, 5, 8] },
  'a:7': { name: 'septimă de dominantă', semis: [0, 4, 7, 10] },
  'a:M7': { name: 'major cu septimă mare', semis: [0, 4, 7, 11] },
  'a:m7': { name: 'minor cu septimă mică', semis: [0, 3, 7, 10] },
  'a:ø7': { name: 'semimicșorat', semis: [0, 3, 6, 10] },
  'a:o7': { name: 'micșorat cu septimă micșorată', semis: [0, 3, 6, 9] },
  'a:mM7': { name: 'minor cu septimă mare', semis: [0, 3, 7, 11] },
  'a:65': { name: 'dominantă · cvintsextă (răst. I)', semis: [0, 3, 6, 8] },
  'a:43': { name: 'dominantă · terțcvartă (răst. II)', semis: [0, 3, 5, 9] },
  'a:2': { name: 'dominantă · secundă (răst. III)', semis: [0, 2, 6, 9] },
};

export const SCALES: Record<string, { name: string; semis: number[] }> = {
  'g:maj': { name: 'major', semis: [0, 2, 4, 5, 7, 9, 11, 12] },
  'g:nat': { name: 'minor natural', semis: [0, 2, 3, 5, 7, 8, 10, 12] },
  'g:arm': { name: 'minor armonic', semis: [0, 2, 3, 5, 7, 8, 11, 12] },
  'g:mel': { name: 'minor melodic', semis: [0, 2, 3, 5, 7, 9, 11, 12] },
  'g:pen': { name: 'pentatonică majoră', semis: [0, 2, 4, 7, 9, 12] },
  'g:dor': { name: 'dorian', semis: [0, 2, 3, 5, 7, 9, 10, 12] },
  'g:fri': { name: 'frigian', semis: [0, 1, 3, 5, 7, 8, 10, 12] },
  'g:lid': { name: 'lidian', semis: [0, 2, 4, 6, 7, 9, 11, 12] },
  'g:mix': { name: 'mixolidian', semis: [0, 2, 4, 5, 7, 9, 10, 12] },
  'g:loc': { name: 'locrian', semis: [0, 1, 3, 5, 6, 8, 10, 12] },
  'g:ton': { name: 'tonuri întregi', semis: [0, 2, 4, 6, 8, 10, 12] },
  'g:oct': { name: 'octatonică (ton, semiton)', semis: [0, 2, 3, 5, 6, 8, 9, 11, 12] },
};

export type Chord = 'I' | 'IV' | 'V' | 'VI';
const VOICING: Record<'M' | 'm', Record<Chord, number[]>> = {
  M: { I: [-12, 4, 7, 12], IV: [-7, 5, 9, 12], V: [-5, 2, 7, 11], VI: [-3, 4, 9, 12] },
  m: { I: [-12, 3, 7, 12], IV: [-7, 5, 8, 12], V: [-5, 2, 7, 11], VI: [-4, 3, 8, 12] },
};
/** Ultimele două acorduri hotărăsc cadența; cel din mijloc variază, ca să nu o ghicești după el. */
export const CADENCES: Record<string, { name: string; end: [Chord, Chord]; mid: Chord[] }> = {
  aut: { name: 'autentică (V → I)', end: ['V', 'I'], mid: ['IV', 'VI'] },
  pla: { name: 'plagală (IV → I)', end: ['IV', 'I'], mid: ['VI', 'V'] },
  ins: { name: 'întreruptă (V → VI)', end: ['V', 'VI'], mid: ['IV', 'VI'] },
  semi: { name: 'semicadență (rămâne pe V)', end: ['IV', 'V'], mid: ['VI', 'V'] },
};

export const evEnd = (evs: Ev[]): number => evs.reduce((a, e) => Math.max(a, e.t + e.dur), 0);
const chords = (key: Key, prog: Chord[], each: number): Ev[] =>
  prog.map((ch, i) => ({ t: i * each, midi: VOICING[key.minor ? 'm' : 'M'][ch].map((x) => key.tonic + x), dur: i === prog.length - 1 ? each * 1.7 : each * 0.95 }));

/** Cadența de acordaj I–IV–V–I în tonalitatea dată. */
export const cadenceCtx = (key: Key): Ev[] => chords(key, ['I', 'IV', 'V', 'I'], 0.5);
const degEv = (note: number): Ev[] => [{ t: 0, midi: [note], dur: 1.1 }];
const intervalEv = (root: number, n: number, mode: string): Ev[] =>
  mode === 'h' ? [{ t: 0, midi: [root, root + n], dur: 1.7 }]
    : mode === 'd' ? [{ t: 0, midi: [root + n], dur: 0.7 }, { t: 0.75, midi: [root], dur: 1.1 }]
      : [{ t: 0, midi: [root], dur: 0.7 }, { t: 0.75, midi: [root + n], dur: 1.1 }];
const chordEv = (root: number, id: string): Ev[] => [{ t: 0, midi: CHORDS[id].semis.map((s) => root + s), dur: 1.9 }];
const scaleEv = (root: number, id: string): Ev[] => {
  const s = SCALES[id].semis;
  return s.map((x, i) => ({ t: i * 0.34, midi: [root + x], dur: i === s.length - 1 ? 0.9 : 0.32 }));
};
const cadEv = (key: Key, type: string, x: Chord): Ev[] => chords(key, ['I', x, ...CADENCES[type].end], 0.75);
/** Acordul arpegiat: aceleași note, una după alta. */
export const arpeggio = (evs: Ev[]): Ev[] => evs.flatMap((e) => e.midi.map((m, i) => ({ t: e.t + i * 0.32, midi: [m], dur: i === e.midi.length - 1 ? 0.9 : 0.3 })));

// ---------- Niveluri ----------

export interface EarLevel {
  n: number;
  name: string;
  what: string;
  /** de aici încolo tonalitatea se schimbă la fiecare întrebare */
  allKeys: boolean;
  add: Partial<Record<Kind, string[]>>;
}

const ids = (prefix: string, xs: (string | number)[]): string[] => xs.map((x) => `${prefix}${x}`);
const r12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const EAR_LEVELS: EarLevel[] = [
  { n: 1, name: 'Tonica și primele trepte', what: 'După cadență recunoști treptele I–V în Do major și cânți tonica, terța și cvinta.', allKeys: false,
    add: { trepte: ids('t:M:d', [1, 2, 3, 4, 5]), canta: ids('v:d', [1, 3, 5]) } },
  { n: 2, name: 'Gama majoră', what: 'Toate cele șapte trepte, primele intervale urcătoare și serii de două note.', allKeys: false,
    add: { trepte: ids('t:M:d', [6, 7]), canta: ids('v:d', [2, 4]), intervale: ids('i:a:', [1, 2, 3, 4, 5, 7, 12]), serii: ['s:2'] } },
  { n: 3, name: 'Toate tonalitățile și minorul', what: 'Trepte în orice tonalitate majoră sau minoră, toate intervalele simple urcând și coborând, felurile de game.', allKeys: true,
    add: { trepte: ids('t:m:d', [1, 2, 3, 4, 5, 6, 7]), canta: ids('v:d', [6, 7]), intervale: [...ids('i:a:', [6, 8, 9, 10, 11]), ...ids('i:d:', r12)], game: ids('g:', ['maj', 'nat', 'arm', 'mel']), serii: ['s:3'] } },
  { n: 4, name: 'Armonic: intervale și triade', what: 'Intervale cu notele deodată și cele patru triade în stare directă.', allKeys: true,
    add: { intervale: ids('i:h:', r12), acorduri: ids('a:', ['M', 'm', 'd', 'A']) } },
  { n: 5, name: 'Răsturnări și cadențe', what: 'Triade răsturnate, cele patru cadențe în major și serii de patru note.', allKeys: true,
    add: { acorduri: ids('a:', ['M6', 'M64', 'm6', 'm64']), cadente: ids('c:M:', ['aut', 'pla', 'ins', 'semi']), serii: ['s:4'] } },
  { n: 6, name: 'Septime și cromatism', what: 'Acorduri de septimă, trepte alterate, cadențe în minor, pentatonica.', allKeys: true,
    add: { acorduri: ids('a:', ['7', 'M7', 'm7', 'ø7', 'o7']), trepte: ids('t:M:d', ['b2', 'b3', '#4', 'b6', 'b7']), cadente: ids('c:m:', ['aut', 'pla', 'ins', 'semi']), game: ['g:pen'] } },
  { n: 7, name: 'Moduri și intervale compuse', what: 'Modurile, none și decime, răsturnările septimei de dominantă, serii de cinci note.', allKeys: true,
    add: { game: ids('g:', ['dor', 'fri', 'lid', 'mix', 'loc']), intervale: [...ids('i:a:', [13, 14, 15, 16]), ...ids('i:h:', [13, 14, 15, 16])], acorduri: ids('a:', ['mM7', '65', '43', '2']), serii: ['s:5'] } },
  { n: 8, name: 'Atonal', what: 'Serii fără tonalitate, în care numești fiecare interval, plus gama în tonuri și octatonica.', allKeys: true,
    add: { serii: ['sa:3', 'sa:4'], game: ['g:ton', 'g:oct'] } },
];

export const KINDS: Kind[] = ['trepte', 'canta', 'intervale', 'serii', 'game', 'acorduri', 'cadente'];
export const KIND_NAME: Record<Kind, string> = {
  trepte: 'Trepte', canta: 'Cântă treapta', intervale: 'Intervale', serii: 'Serii de note', game: 'Game și moduri', acorduri: 'Acorduri', cadente: 'Cadențe',
};
export const earLevel = (n: number): EarLevel => EAR_LEVELS[Math.min(8, Math.max(1, Math.round(n))) - 1];
/** Tot ce se poate întreba dintr-un fel de exercițiu până la nivelul dat. */
export const pool = (kind: Kind, level: number): string[] => EAR_LEVELS.slice(0, earLevel(level).n).flatMap((l) => l.add[kind] ?? []);
export const kindsAt = (level: number): Kind[] => KINDS.filter((k) => pool(k, level).length > 0);
export const isNew = (id: string, level: number): boolean => Object.values(earLevel(level).add).some((xs) => xs.includes(id));
export function kindOf(id: string): Kind {
  const p = id.split(':')[0];
  return ({ t: 'trepte', v: 'canta', i: 'intervale', s: 'serii', sa: 'serii', g: 'game', a: 'acorduri', c: 'cadente' } as Record<string, Kind>)[p];
}

// ---------- Întrebări ----------

const randInt = (lo: number, hi: number, rng: Rng): number => lo + Math.floor(rng() * (hi - lo + 1));
const bySemis = (minor: boolean) => (a: string, b: string): number => degree(a, minor).semis - degree(b, minor).semis;
const degreeOpts = (level: number, minor: boolean): string[] =>
  pool('trepte', level).filter((x) => x.startsWith(minor ? 't:m:' : 't:M:')).map((x) => x.slice(4)).sort(bySemis(minor));
const keyFor = (level: number, minor: boolean, rng: Rng): Key => (earLevel(level).allKeys ? keyOf(randInt(0, 11, rng), minor) : keyOf(minor ? 9 : 0, minor));

/** Alege ce întrebăm: ce ai greșit și ce e nou la nivelul tău vine mai des. */
export function pickId(kind: Kind, level: number, deck: Deck, rng: Rng, now: number): string {
  const xs = pool(kind, level);
  return weightedPick(xs, xs.map((id) => weightFor(deck[id], now) * (isNew(id, level) ? 1.6 : 1)), rng);
}

/** Construiește întrebarea pentru un element. */
export function build(id: string, level: number, rng: Rng): Question {
  const kind = kindOf(id);
  const part = id.split(':');
  if (kind === 'trepte' || kind === 'canta') {
    const minor = kind === 'trepte' && part[1] === 'm';
    const opt = kind === 'trepte' ? part[2] : part[1];
    const key = keyFor(level, minor, rng);
    let note = key.tonic + degree(opt, minor).semis;
    if (kind === 'trepte' && earLevel(level).allKeys) {
      const shifted = note + pick([0, 0, 12, -12], rng);
      if (shifted >= 50 && shifted <= 81) note = shifted;
    }
    return kind === 'trepte'
      ? { kind, id, key, ctx: cadenceCtx(key), body: degEv(note), options: degreeOpts(level, minor), answer: [opt], root: key.tonic }
      : { kind, id, key, ctx: cadenceCtx(key), body: [], options: [], answer: [opt], root: key.tonic, target: note };
  }
  if (kind === 'intervale') {
    const n = Number(part[2]);
    const root = randInt(52, Math.min(67, 83 - n), rng);
    const sizes = [...new Set(pool('intervale', level).map((x) => Number(x.split(':')[2])))].sort((a, b) => a - b);
    return { kind, id, key: null, ctx: [], body: intervalEv(root, n, part[1]), options: sizes.map((s) => `n${s}`), answer: [`n${n}`], root };
  }
  if (kind === 'acorduri') {
    const root = randInt(50, 62, rng);
    return { kind, id, key: null, ctx: [], body: chordEv(root, id), options: pool('acorduri', level), answer: [id], root };
  }
  if (kind === 'game') {
    const root = randInt(55, 64, rng);
    return { kind, id, key: null, ctx: [], body: scaleEv(root, id), options: pool('game', level), answer: [id], root };
  }
  if (kind === 'cadente') {
    const key = keyOf(randInt(0, 11, rng), part[1] === 'm');
    const x = pick(CADENCES[part[2]].mid, rng);
    return { kind, id, key, ctx: [], body: cadEv(key, part[2], x), options: Object.keys(CADENCES), answer: [part[2]], root: key.tonic, x };
  }
  const n = Number(part[1]);
  if (part[0] === 'sa') {
    const notes = [randInt(57, 69, rng)];
    const answer: string[] = [];
    while (notes.length < n) {
      const size = randInt(1, 11, rng);
      const last = notes[notes.length - 1];
      const up = last + size <= 80 && (last - size < 50 || rng() < 0.5);
      notes.push(up ? last + size : last - size);
      answer.push(`n${size}`);
    }
    return { kind, id, key: null, ctx: [], body: notes.map((m, i) => ({ t: i * 0.8, midi: [m], dur: i === n - 1 ? 1.1 : 0.75 })), options: ids('n', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), answer, root: notes[0] };
  }
  const minor = level >= 3 && rng() < 0.35;
  const key = keyFor(level, minor, rng);
  const opts = degreeOpts(level, minor).filter((o) => !CHROMA[o.slice(1)]);
  const answer: string[] = [];
  while (answer.length < n) {
    const o = pick(opts, rng);
    if (o !== answer[answer.length - 1]) answer.push(o);
  }
  return {
    kind, id, key, ctx: cadenceCtx(key), options: opts, answer, root: key.tonic,
    body: answer.map((o, i) => ({ t: i * 0.7, midi: [key.tonic + degree(o, minor).semis], dur: i === n - 1 ? 1.1 : 0.65 })),
  };
}

export const ask = (kind: Kind, level: number, deck: Deck, rng: Rng, now: number): Question => build(pickId(kind, level, deck, rng, now), level, rng);

/** Cum ar fi sunat răspunsul ales, pe aceeași notă de pornire: îl compari cu cel corect. */
export function soundOf(q: Question, opt: string): Ev[] | null {
  if (q.kind === 'trepte' && q.key) return degEv(q.key.tonic + degree(opt, q.key.minor).semis);
  if (q.kind === 'intervale') return intervalEv(q.root, Number(opt.slice(1)), q.id.split(':')[1]);
  if (q.kind === 'acorduri') return chordEv(q.root, opt);
  if (q.kind === 'game') return scaleEv(q.root, opt);
  if (q.kind === 'cadente' && q.key) return cadEv(q.key, opt, CADENCES[opt].mid.includes(q.x as Chord) ? (q.x as Chord) : CADENCES[opt].mid[0]);
  return null;
}

export const judge = (q: Question, given: string[]): boolean => given.length === q.answer.length && given.every((g, i) => g === q.answer[i]);

/** Eticheta unei opțiuni de răspuns. */
export function optLabel(q: Question, opt: string, mode: DoMode): string {
  if (opt.startsWith('n')) return INTERVALS[Number(opt.slice(1))][0];
  if (opt.startsWith('d') && q.key) return degLabel(opt, q.key, mode);
  if (CHORDS[opt]) return CHORDS[opt].name;
  if (SCALES[opt]) return SCALES[opt].name;
  return CADENCES[opt]?.name ?? opt;
}

/** Numele unui element în statistici („5p ↓”, „treapta V în minor”). */
export function itemLabel(id: string): string {
  const p = id.split(':');
  if (p[0] === 't') return `treapta ${degree(p[2], p[1] === 'm').roman} în ${p[1] === 'm' ? 'minor' : 'major'}`;
  if (p[0] === 'v') return `cântă treapta ${degree(p[1], false).roman}`;
  if (p[0] === 'i') return `${INTERVALS[Number(p[2])][0]} ${p[1] === 'a' ? '↑' : p[1] === 'd' ? '↓' : 'armonic'}`;
  if (p[0] === 'a') return `acord ${CHORDS[id].name}`;
  if (p[0] === 'g') return `gama ${SCALES[id].name}`;
  if (p[0] === 'c') return `cadența ${CADENCES[p[2]].name} în ${p[1] === 'm' ? 'minor' : 'major'}`;
  return p[0] === 'sa' ? `serie atonală de ${p[1]} note` : `serie de ${p[1]} note`;
}

// ---------- Profil și adaptare ----------

export interface EarSession {
  at: number;
  kind: Kind | 'slabe' | 'plasare';
  score: number;
  n: number;
}

export interface EarProfile {
  v: 1;
  level: number;
  placed: boolean;
  mode: DoMode;
  deck: Deck;
  /** ce ai răspuns când ai greșit: element → opțiune aleasă → de câte ori */
  conf: Record<string, Record<string, number>>;
  /** ultimele răspunsuri la nivelul curent, pe fel de exercițiu */
  recent: Partial<Record<Kind, boolean[]>>;
  sessions: EarSession[];
}

/** Câte răspunsuri recente ținem, câte cerem și ce acuratețe, ca să propunem nivelul următor. */
export const RECENT = 20;
export const NEED = 12;
export const UP = 0.85;

export const freshEar = (): EarProfile => ({ v: 1, level: 1, placed: false, mode: 'trepte', deck: {}, conf: {}, recent: {}, sessions: [] });

export function setEarLevel(p: EarProfile, n: number): void {
  p.level = earLevel(n).n;
  p.recent = {};
}

/** Notează un răspuns: repetiție spațiată pe element, confuzia făcută, șirul recent pe fel de exercițiu. */
export function record(p: EarProfile, q: Question, given: string[], now: number): boolean {
  const ok = judge(q, given);
  p.deck[q.id] = review(p.deck[q.id], ok, now);
  if (!ok && q.answer.length === 1 && given[0]) {
    const c = (p.conf[q.id] ??= {});
    c[given[0]] = (c[given[0]] ?? 0) + 1;
  }
  p.recent[q.kind] = [...(p.recent[q.kind] ?? []), ok].slice(-RECENT);
  return ok;
}

export interface KindProgress {
  kind: Kind;
  n: number;
  acc: number;
  ready: boolean;
}

export function progress(p: EarProfile): KindProgress[] {
  return kindsAt(p.level).map((kind) => {
    const r = p.recent[kind] ?? [];
    const acc = r.length ? r.filter(Boolean).length / r.length : 0;
    return { kind, n: r.length, acc, ready: r.length >= NEED && acc >= UP };
  });
}

/** Gata de nivelul următor: fiecare fel de exercițiu de la nivelul tău e stăpânit. */
export const readyUp = (p: EarProfile): boolean => p.level < 8 && progress(p).every((k) => k.ready);

export interface Weak {
  id: string;
  seen: number;
  acc: number;
}

/** Elementele pe care le greșești cel mai des (cel puțin 3 încercări, sub 75%). */
export function weakest(p: EarProfile, max = 6): Weak[] {
  const all = new Set(KINDS.flatMap((k) => pool(k, p.level)));
  return Object.entries(p.deck)
    .filter(([id, c]) => all.has(id) && c.seen >= 3 && c.correct / c.seen < 0.75)
    .map(([id, c]) => ({ id, seen: c.seen, acc: c.correct / c.seen }))
    .sort((a, b) => a.acc - b.acc || b.seen - a.seen)
    .slice(0, max);
}

export interface Confusion {
  id: string;
  opt: string;
  n: number;
}

export function confusions(p: EarProfile, max = 3): Confusion[] {
  return Object.entries(p.conf)
    .flatMap(([id, m]) => Object.entries(m).map(([opt, n]) => ({ id, opt, n })))
    .filter((c) => c.n >= 2)
    .sort((a, b) => b.n - a.n)
    .slice(0, max);
}

/** Eticheta opțiunii cu care ai confundat un element (fără tonalitate: treptele rămân cifre romane). */
export function confLabel(id: string, opt: string): string {
  if (opt.startsWith('n')) return INTERVALS[Number(opt.slice(1))][0];
  if (opt.startsWith('d')) return `treapta ${degree(opt, id.split(':')[1] === 'm').roman}`;
  return CHORDS[opt]?.name ?? SCALES[opt]?.name ?? CADENCES[opt]?.name ?? opt;
}

// ---------- Plasare ----------

/** Cel mult atâtea niveluri verifică testul; E7 și E8 se câștigă. */
export const PLACE_CAP = 6;
export const PLACE_PER = 3;
const PLACE_KINDS: Kind[] = ['trepte', 'intervale', 'game', 'acorduri', 'cadente'];

/** Trei întrebări din ce aduce nou un nivel, din feluri diferite de exercițiu când se poate. */
export function placeQuestions(level: number, rng: Rng): Question[] {
  const L = earLevel(level);
  const groups = shuffle(PLACE_KINDS.filter((k) => (L.add[k] ?? []).length > 0), rng).map((k) => shuffle(L.add[k] as string[], rng));
  const out: string[] = [];
  for (let round = 0; out.length < PLACE_PER && groups.some((g) => g.length > round); round++) {
    for (const g of groups) if (g[round] && out.length < PLACE_PER) out.push(g[round]);
  }
  return out.map((id) => build(id, level, rng));
}

/** Treci un nivel cu cel puțin 2 din 3. Pornești de la primul nivel pe care nu l-ai trecut, cel mult E6. */
export function placeResult(right: number[]): number {
  const failed = right.findIndex((r) => r < 2);
  return Math.min(PLACE_CAP, failed === -1 ? right.length : failed + 1);
}

// ---------- Cântat din auz ----------

/** Înălțimea stabilă din ultima fereastră (MIDI zecimal) sau null dacă încă nu ții o notă. */
export function stablePitch(frames: { t: number; midi: number | null }[], now: number, win = 0.7): number | null {
  const xs = frames.filter((f) => f.t > now - win && f.midi !== null).map((f) => f.midi as number);
  if (xs.length < 20) return null;
  const s = [...xs].sort((a, b) => a - b);
  const med = s[Math.floor(s.length / 2)];
  return xs.filter((x) => Math.abs(x - med) <= 1).length / xs.length >= 0.8 ? med : null;
}

const pcDiff = (midi: number, target: number): number => {
  let d = ((midi - target) * 100) % 1200;
  if (d < 0) d += 1200;
  return d >= 600 ? d - 1200 : d;
};

/** Ce treaptă ai cântat de fapt și cu câți cenți față de ea (octava nu contează). */
export function sungDegree(sung: number, key: Key): { opt: string; cents: number } {
  let best = { opt: 'd1', cents: 9999 };
  for (let i = 1; i <= 7; i++) {
    const c = pcDiff(sung, key.tonic + degree(`d${i}`, key.minor).semis);
    if (Math.abs(c) < Math.abs(best.cents)) best = { opt: `d${i}`, cents: Math.round(c) || 0 };
  }
  return best;
}

export const sungCents = (sung: number, target: number): number => Math.round(pcDiff(sung, target)) || 0;
