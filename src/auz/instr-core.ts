// Instrumentele orchestrei: ce sunt, cum le recunoști și cum se pun întrebările. Fără DOM, ca să poată fi testat în Node.
// Fotografiile și sunetele sunt în public/instrumente (vezi scripts/instrumente.py și docs/LICENTE.md).

export type Family = 'coarde' | 'lemne' | 'alamuri' | 'percutie';

export interface Instrument {
  id: string;
  name: string;
  family: Family;
  /** cum îl recunoști după sunet */
  hear: string;
  /** unde îl întâlnești ca solist de operă */
  opera: string;
  /** sunetul se stinge singur după atac (coardă ciupită, tobă): notele motivului sunt lăsate să sune până la capăt */
  rings?: boolean;
  /** ce trebuie spus despre înregistrare, dacă nu e un singur instrument */
  note?: string;
  /** cum se numesc cele trei înregistrări; implicit Grav, Mediu, Acut */
  labels?: [string, string, string];
}

export const FAMILY_NAME: Record<Family, string> = { coarde: 'Coarde', lemne: 'Suflători de lemn', alamuri: 'Alămuri', percutie: 'Percuție' };

export const INSTRUMENTS: Instrument[] = [
  { id: 'vioara', name: 'Vioară', family: 'coarde',
    hear: 'Cea mai acută dintre coarde. Sunet cântat, cu vibrato, care poate ține o notă oricât.',
    opera: 'Viorile duc de obicei melodia și îți dublează des linia. Concertmaestrul e prima vioară.' },
  { id: 'violoncel', name: 'Violoncel', family: 'coarde',
    hear: 'Cald și plin, în registrul vocilor bărbătești.',
    opera: 'Cântă linia de bas împreună cu contrabasul, dar primește și melodii lirice.',
    note: 'Aici auzi partida de violoncele, nu un singur instrument.' },
  { id: 'contrabas', name: 'Contrabas', family: 'coarde',
    hear: 'Cel mai grav instrument cu coarde: sunet adânc, puțin aspru la atac.',
    opera: 'Dă temelia armoniei. Dacă îl auzi, știi pe ce stă acordul.' },
  { id: 'harpa', name: 'Harpă', family: 'coarde', rings: true,
    hear: 'Coarde ciupite: fiecare notă pornește limpede și se stinge singură.',
    opera: 'Solo-ul de harpă pregătește intrarea Luciei din „Lucia di Lammermoor”, înainte de „Regnava nel silenzio”.' },
  { id: 'flaut', name: 'Flaut', family: 'lemne',
    hear: 'Limpede și aerat, fără ancie: se aude puțin suflul. Strălucește în acut.',
    opera: 'În scena nebuniei din „Lucia di Lammermoor” flautul dialoghează de obicei cu soprana.' },
  { id: 'oboi', name: 'Oboi', family: 'lemne',
    hear: 'Nazal și pătrunzător, cu ancie dublă. Se aude clar chiar și peste toată orchestra.',
    opera: 'Oboiul dă La-ul după care se acordează orchestra.' },
  { id: 'clarinet', name: 'Clarinet', family: 'lemne',
    hear: 'Rotund și catifelat, poate porni din aproape nimic. Grav e întunecat, acut e luminos.',
    opera: 'Solo-ul de clarinet deschide „E lucevan le stelle” din „Tosca”.' },
  { id: 'fagot', name: 'Fagot', family: 'lemne',
    hear: 'Basul lemnelor: cald, ușor nazal, cu atac moale.',
    opera: 'Fagotul cântă melodia din introducerea la „Una furtiva lagrima” din „L’elisir d’amore”.' },
  { id: 'corn', name: 'Corn', family: 'alamuri',
    hear: 'Rotund și învăluit, parcă vine de departe. Leagă lemnele de alămuri.',
    opera: 'Chemări de vânătoare, dar și un fundal cald sub voce.' },
  { id: 'trompeta', name: 'Trompetă', family: 'alamuri',
    hear: 'Strălucitor și direct, cu atac precis.',
    opera: 'Fanfarele din marșul triumfal din „Aida”.' },
  { id: 'trombon', name: 'Trombon', family: 'alamuri',
    hear: 'Plin și solemn, mai grav decât trompeta.',
    opera: 'Tromboanele însoțesc statuia Comandorului în finalul din „Don Giovanni”.' },
  { id: 'tuba', name: 'Tubă', family: 'alamuri',
    hear: 'Cel mai grav dintre alămuri: sunet lat și moale.',
    opera: 'Dublează basul orchestrei în momentele mari.' },
  { id: 'timpani', name: 'Timpani', family: 'percutie', rings: true, labels: ['Toba 1', 'Toba 2', 'Toba 3'],
    hear: 'Tobe acordate: lovitura are o notă precisă, cu ecou lung.',
    opera: 'Tunet, tensiune și accentele de la marile cadențe.' },
];

export const instrument = (id: string): Instrument | undefined => INSTRUMENTS.find((i) => i.id === id);

export type StageId = 'departe' | 'coarde' | 'lemne' | 'alamuri' | 'toate';

export interface Stage {
  id: StageId;
  name: string;
  what: string;
}

export const STAGES: Stage[] = [
  { id: 'departe', name: 'De departe', what: 'Patru instrumente din familii diferite de cel care cântă. Începe aici.' },
  { id: 'coarde', name: 'Coardele', what: 'Vioară, violoncel, contrabas, harpă.' },
  { id: 'lemne', name: 'Lemnele', what: 'Flaut, oboi, clarinet, fagot: cele mai ușor de confundat.' },
  { id: 'alamuri', name: 'Alămurile', what: 'Corn, trompetă, trombon, tubă.' },
  { id: 'toate', name: 'Toată orchestra', what: 'Oricare dintre cele 13, cu variante din aceeași familie.' },
];

export const QUESTIONS = 8;

export interface InstrStats {
  v: 1;
  /** pe instrument: de câte ori a fost întrebat și de câte ori a fost recunoscut */
  seen: Record<string, { n: number; ok: number }>;
  /** cel mai bun scor pe etapă (0..1) */
  best: Partial<Record<StageId, number>>;
  /** „a>b”: de câte ori a fost luat b drept a */
  conf: Record<string, number>;
}

export const freshStats = (): InstrStats => ({ v: 1, seen: {}, best: {}, conf: {} });

export interface Question {
  target: string;
  options: string[];
  /** ordinea în care se aud cele trei note (0 = grav, 1 = mediu, 2 = acut) */
  order: number[];
}

type Rng = () => number;

const ORDERS = [[0, 1, 2], [2, 1, 0], [0, 2, 1], [1, 0, 2], [1, 2, 0]];

function shuffle<T>(xs: T[], rnd: Rng): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Instrumentele din care se alege cel care cântă, pe etapă. */
export function stagePool(stage: StageId): Instrument[] {
  return stage === 'departe' || stage === 'toate' ? INSTRUMENTS : INSTRUMENTS.filter((i) => i.family === stage);
}

/** Cât de des trebuie întrebat un instrument: cele nevăzute și cele greșite vin mai des. */
export function weight(s: InstrStats, id: string): number {
  const x = s.seen[id];
  if (!x || x.n < 2) return 2;
  return 1 + 2 * (1 - x.ok / x.n);
}

export function nextQuestion(stage: StageId, s: InstrStats, rnd: Rng, prev?: string): Question {
  const pool = stagePool(stage);
  const ws = pool.map((i) => weight(s, i.id) * (i.id === prev ? 0.1 : 1));
  let r = rnd() * ws.reduce((a, b) => a + b, 0);
  let target = pool[pool.length - 1];
  for (let k = 0; k < pool.length; k++) {
    r -= ws[k];
    if (r <= 0) {
      target = pool[k];
      break;
    }
  }
  let options: Instrument[];
  if (stage === 'departe') {
    // variante din alte familii: se deosebesc de departe
    options = shuffle([target, ...shuffle(INSTRUMENTS.filter((i) => i.family !== target.family), rnd).slice(0, 3)], rnd);
  } else if (stage === 'toate') {
    // două variante din familia lui (dacă are), restul din afară: aici stau confuziile adevărate
    const kin = shuffle(INSTRUMENTS.filter((i) => i.family === target.family && i.id !== target.id), rnd).slice(0, 2);
    const far = shuffle(INSTRUMENTS.filter((i) => i.family !== target.family), rnd).slice(0, 3 - kin.length);
    options = shuffle([target, ...kin, ...far], rnd);
  } else {
    // în familie variantele stau mereu în aceeași ordine: nu cauți butonul, asculți
    options = pool;
  }
  return { target: target.id, options: options.map((i) => i.id), order: ORDERS[Math.floor(rnd() * ORDERS.length)] };
}

/** Notează un răspuns. */
export function record(s: InstrStats, target: string, answer: string): boolean {
  const good = target === answer;
  const x = (s.seen[target] ??= { n: 0, ok: 0 });
  x.n++;
  if (good) x.ok++;
  else s.conf[`${target}>${answer}`] = (s.conf[`${target}>${answer}`] ?? 0) + 1;
  return good;
}

export function finish(s: InstrStats, stage: StageId, right: number, total: number): void {
  s.best[stage] = Math.max(s.best[stage] ?? 0, total ? right / total : 0);
}

export interface MotifNote {
  /** a câta notă înregistrată (0 = grav, 1 = mediu, 2 = acut) */
  k: number;
  /** când pornește, în secunde de la începutul motivului */
  at: number;
  /** după câte secunde e oprită; null = lăsată să sune până la capătul înregistrării */
  cut: number | null;
}

/**
 * Motivul de trei note. Un suflător sau un arcuș cântă o singură notă odată, deci fiecare notă e oprită când
 * pornește următoarea; harpa și timpanii sunt lăsați să răsune, cum fac și în realitate.
 */
export function motif(i: Instrument, order: number[]): { notes: MotifNote[]; seconds: number } {
  const step = i.rings ? 0.7 : 0.8;
  const notes = order.map((k, n) => ({ k, at: n * step, cut: i.rings || n === order.length - 1 ? null : step }));
  return { notes, seconds: (order.length - 1) * step + 1.8 };
}
