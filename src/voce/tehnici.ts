// Tehnica vocală: la ce te ajută fiecare exercițiu și analiza celor patru exerciții de tehnică
// (vibrato natural, sirena, atacul curat, suflul lung). Fără DOM, ca să le poată testa node.
import { median, midiName, pcCents, slope, vibrato } from './analysis.ts';
import type { Frame, Raw, Vibrato } from './analysis.ts';

// ---------- La ce te ajută ----------

export interface Help {
  kind: string;
  title: string;
  /** ce este, într-o propoziție, unde numele nu spune destul */
  what?: string;
  /** „Te ajută:” și lista; fiecare rând începe cu „să” */
  helps: string[];
  stage: string;
  sign: string;
  avoid: string;
}

export const HELP: Help[] = [
  {
    kind: 'nota', title: 'Nota ținută',
    helps: ['să ții nota pe loc, fără să cobori spre final;', 'să pornești direct pe notă, nu de dedesubt;', 'să vezi dacă vibrato-ul tău e regulat.'],
    stage: 'Notele lungi de la sfârșit de frază sunt cele pe care sala le judecă cel mai ușor. O notă care rămâne pe loc sună sigur.',
    sign: 'Centrul notei stă în toleranță, iar alunecarea e sub 5 cenți pe secundă.',
    avoid: 'Nu împinge aerul ca să ții nota sus. Dacă obosești, coboară volumul.',
  },
  {
    kind: 'vocaliza', title: 'Vocaliza',
    helps: ['să păstrezi intonația când nota se schimbă, nu doar când stă;', 'să legi notele între ele pe un singur aer;', 'să-ți încălzești vocea treptat, urcând câte un semiton.'],
    stage: 'Frazele din arii sunt scări și arpegii îmbrăcate în text. Dacă le ai curate pe vocaliză, le ai și acolo.',
    sign: 'Cel puțin 80% din note sunt în toleranță pe fiecare tonică.',
    avoid: 'Nu urca mai sus decât zona ta de lucru doar ca să termini seria.',
  },
  {
    kind: 'messa', title: 'Messa di voce',
    what: 'Pe o singură notă: pornești încet, crești până la tare, apoi revii la încet.',
    helps: ['să crești și să scazi volumul fără să muți nota;', 'să cânți piano cu susținere, nu cu aer scăpat;', 'să ai nuanțe între tare și încet, nu doar două trepte.'],
    stage: 'Un crescendo pe o notă lungă e unul dintre cele mai expresive gesturi din operă și cere control fin al aerului.',
    sign: 'Volumul urcă și coboară cu cel puțin 6 dB, vârful e la mijloc, iar nota rămâne în ±15 cenți.',
    avoid: 'Nu forța partea tare. Dacă nota urcă odată cu volumul, crește mai puțin.',
  },
  {
    kind: 'agilitate', title: 'Agilitate',
    helps: ['să cânți note repezi fără să le amesteci;', 'să păstrezi fiecare notă pe locul ei la tempo mare;', 'să pregătești pasajele de coloratură.'],
    stage: 'Pasajele rapide din Mozart, Rossini sau Händel cer note clare una câte una, nu o alunecare.',
    sign: 'Notele rămân în toleranță și la tempo, judecate pe mijlocul lor.',
    avoid: 'Nu grăbi peste metronom. Dacă notele se amestecă, coboară tempo-ul.',
  },
  {
    kind: 'ambitus', title: 'Ambitusul',
    what: 'Ambitusul e întinderea vocii tale, de la nota cea mai joasă la cea mai înaltă pe care o ții curat.',
    helps: ['să știi în ce zonă lucrează vocea ta comod;', 'să primești exerciții în zona ta, nu peste ea;', 'să vezi în timp dacă zona crește.'],
    stage: 'Alegi repertoriul și tonalitățile după zona în care vocea stă liber, nu după nota cea mai înaltă atinsă o dată.',
    sign: 'Ai note ținute curat o secundă, sus și jos, fără efort.',
    avoid: 'Nu împinge spre extreme. Te oprești când nota nu mai e comodă.',
  },
  {
    kind: 'vibrato', title: 'Vibrato natural',
    what: 'Vibrato-ul e o oscilație regulată a înălțimii notei. Apare singur când aerul curge și laringele e liber; nu se face cu maxilarul sau cu burta.',
    helps: [
      'să afli cum e vibrato-ul tău acum: cât de repede și cât de larg oscilează;',
      'să-l lași să apară singur, din aer liber și gât destins, fără să-l fabrici;',
      'să poți începe o notă dreaptă și să-i dai drumul când vrei;',
      'să recunoști când se rărește sau se grăbește, din oboseală ori din încordare.',
    ],
    stage: 'Un vibrato regulat dă căldură și ajută vocea să treacă peste orchestră. Unul prea rar sună a voce obosită, unul prea des sună a emoție.',
    sign: 'Aplicația găsește o oscilație regulată, de obicei între 4,5 și 7 pe secundă, care apare fără să faci nimic anume.',
    avoid: 'Nu scutura maxilarul, limba sau abdomenul ca să obții vibrato. Dacă nu apare, lucrează la aer și la destindere, nu la vibrato.',
  },
  {
    kind: 'sirena', title: 'Sirena',
    what: 'Aluneci cu vocea de jos în sus și înapoi, fără trepte, ca o sirenă.',
    helps: ['să treci dintr-un registru în altul fără ruptură;', 'să afli la ce notă îți sare vocea;', 'să-ți încălzești vocea cu efort mic;', 'să întinzi vocea în sus fără să împingi.'],
    stage: 'Frazele care urcă prin zona de trecere sunt cele unde vocea se poate rupe. Sirena netezește exact acel loc.',
    sign: 'Alunecarea e continuă, fără opriri și fără salturi, pe cel puțin o cvintă.',
    avoid: 'Nu urca tare. Sirena se face încet, pe „ng”, pe „u” sau cu buzele vibrând.',
  },
  {
    kind: 'staccato', title: 'Atacul curat',
    what: 'Cinci note scurte pe aceeași înălțime, despărțite clar (staccato).',
    helps: ['să pornești nota curat, fără lovitură din gât și fără să vii de dedesubt;', 'să nimerești nota din prima, nu după o jumătate de secundă;', 'să ții abdomenul activ și gâtul liber;', 'să pregătești pasajele repezi.'],
    stage: 'Începutul fiecărei fraze e un atac. Când e curat, toată fraza pornește bine.',
    sign: 'Cinci note scurte, despărțite clar, toate pe aceeași înălțime.',
    avoid: 'Nu lovi nota din gât. Impulsul vine din abdomen, pe un „ha” moale.',
  },
  {
    kind: 'suflu', title: 'Suflul lung',
    helps: ['să duci o frază lungă fără să rămâi fără aer;', 'să dai aerul egal, nu mult la început și puțin la sfârșit;', 'să ții nota și volumul pe loc până la capăt;', 'să-ți vezi progresul în secunde, de la o săptămână la alta.'],
    stage: 'Frazele lungi din Bellini sau Verdi se câștigă cu aer împărțit egal, nu cu plămâni mai mari.',
    sign: 'Nota rămâne pe loc, volumul nu scade spre final, iar durata crește în timp.',
    avoid: 'Nu stoarce ultimul aer. Te oprești cât nota mai e frumoasă.',
  },
];

export const helpFor = (title: string): Help | undefined => HELP.find((x) => x.title === title);

const dec = (x: number): string => x.toFixed(1).replace('.', ',');
const plural = (n: number, one: string, many: string): string => (n === 1 ? one : `${n} ${many}`);
/** „12 cenți”, „34 de cenți”, „−70 de cenți”. */
const ct = (n: number, signed = false): string => {
  const a = Math.abs(n);
  return `${signed && n > 0 ? '+' : n < 0 ? '−' : ''}${a} ${a % 100 >= 20 || (a >= 100 && a % 100 === 0) ? 'de ' : ''}cenți`;
};
const times = (n: number): string => (n === 1 ? 'o dată' : `de ${n} ori`);

// ---------- Vibrato ----------

export type VibKind = 'none' | 'slow' | 'fast' | 'narrow' | 'wide' | 'natural';
/** Repere din înregistrări de cânt clasic (Prame 1994, 1997). Sunt orientative, nu note de trecere. */
export const VIB_RATE = [4.5, 7] as const;
export const VIB_EXTENT = [20, 120] as const;

export function vibKind(v: Vibrato | null): VibKind {
  if (!v) return 'none';
  if (v.rate < VIB_RATE[0]) return 'slow';
  if (v.rate > VIB_RATE[1]) return 'fast';
  if (v.extent > VIB_EXTENT[1]) return 'wide';
  if (v.extent < VIB_EXTENT[0]) return 'narrow';
  return 'natural';
}

export const VIB_TITLE: Record<VibKind, string> = {
  none: 'Ton drept', slow: 'Vibrato rar', fast: 'Vibrato des', narrow: '✓ Vibrato discret', wide: 'Vibrato larg', natural: '✓ Vibrato regulat',
};

export function vibText(v: Vibrato | null): string {
  const k = vibKind(v);
  if (!v || k === 'none') return 'Nu am găsit vibrato: nota a fost dreaptă. Nu e o greșeală. Apare de obicei când lași aerul să curgă și gâtul destins.';
  const r = dec(v.rate);
  if (k === 'slow') return `${r} oscilații pe secundă, ±${v.extent} cenți. Sub 4,5 pe secundă sună a legănare. Vine des din presiune sau oboseală: cântă mai încet și mai ușor.`;
  if (k === 'fast') return `${r} oscilații pe secundă, ±${v.extent} cenți. Peste 7 pe secundă sună a tremur. Vine de obicei din încordare: lasă maxilarul și umerii, dă mai mult aer.`;
  if (k === 'wide') return `${r} oscilații pe secundă, ±${v.extent} cenți. Peste ±120 nota începe să sune nesigur. Scade volumul și presiunea.`;
  if (k === 'narrow') return `${r} oscilații pe secundă, ±${v.extent} cenți. E regulat, doar discret. La volum mai mare se lărgește singur.`;
  return `${r} oscilații pe secundă, ±${v.extent} cenți. E în zona obișnuită la cântul clasic.`;
}

export interface Release {
  /** primele secunde au fost fără vibrato */
  straight: boolean;
  early: Vibrato | null;
  late: Vibrato | null;
}

/** Ton drept, apoi liber: vibrato-ul din primele `split` secunde față de cel de după. */
export function release(fr: Frame[], split = 2): Release | null {
  if (fr.length < 30) return null;
  const t0 = fr[0].t;
  const a = fr.filter((f) => f.t - t0 >= 0.3 && f.t - t0 < split);
  const b = fr.filter((f) => f.t - t0 >= split + 0.4);
  if (a.length < 12 || b.length < 12) return null;
  const early = vibrato(a);
  return { straight: !early || early.extent < 15, early, late: vibrato(b) };
}

export function releaseVerdict(r: Release | null): { ok: boolean; title: string; text: string } {
  if (!r) return { ok: false, title: 'Încă o dată', text: 'Nota a fost prea scurtă. Ține cel puțin patru secunde: două drept, două liber.' };
  if (r.straight && r.late) return { ok: true, title: '✓ La comandă', text: 'Ai ținut nota dreaptă, apoi i-ai dat drumul și vibrato-ul a apărut. Asta e controlul.' };
  if (!r.straight && r.late) return { ok: false, title: 'Vibrato de la început', text: 'Vibrato-ul a pornit din prima clipă. Nu e rău, dar aici întâi vine tonul drept: gândește nota ca pe o linie, apoi dă-i drumul.' };
  if (r.straight) return { ok: false, title: 'A rămas dreaptă', text: 'Nota a rămas dreaptă până la capăt. Când îi dai drumul nu adăuga nimic: doar nu o mai ține.' };
  return { ok: false, title: 'S-a stins', text: 'Vibrato la început, apoi a dispărut. De obicei se termină aerul: ia mai mult aer înainte.' };
}

// ---------- Sirena ----------

export interface Glide {
  low: number;
  high: number;
  /** semitonuri acoperite */
  span: number;
  /** opriri ale sunetului */
  gaps: number;
  /** salturi bruște ale vocii */
  jumps: number;
  /** nota din jurul primei rupturi (MIDI) */
  at: number | null;
  sec: number;
}

const GLIDE_GAP = 0.25;
const GLIDE_JUMP = 2;

export function glide(raw: Raw[]): Glide | null {
  const first = raw.findIndex((r) => r.midi !== null);
  if (first < 0) return null;
  let last = raw.length - 1;
  while (last > first && raw[last].midi === null) last--;
  const pts = raw.slice(first, last + 1).filter((r) => r.midi !== null).map((r) => ({ t: r.t, m: r.midi as number }));
  if (pts.length < 20 || pts[pts.length - 1].t - pts[0].t < 1) return null;
  // median pe 3 cadre: scoate cadrele izolate greșite
  const m = pts.map((p, i) => (i > 0 && i < pts.length - 1 ? median([pts[i - 1].m, p.m, pts[i + 1].m]) : p.m));
  let gaps = 0;
  let jumps = 0;
  let at: number | null = null;
  for (let i = 1; i < pts.length; i++) {
    const dt = pts[i].t - pts[i - 1].t;
    const d = Math.abs(m[i] - m[i - 1]);
    // un salt de fix o octavă e de regulă o eroare a detectorului, nu a vocii
    const octave = d >= 11 && d <= 13;
    if (dt >= GLIDE_GAP) {
      gaps++;
      at ??= Math.round(m[i - 1]);
    } else if (d >= GLIDE_JUMP && !octave) {
      jumps++;
      at ??= Math.round(m[i - 1]);
    }
  }
  const s = [...m].sort((a, b) => a - b);
  const low = s[Math.floor(s.length * 0.03)];
  const high = s[Math.min(s.length - 1, Math.floor(s.length * 0.97))];
  return { low: Math.round(low), high: Math.round(high), span: Math.round(high - low), gaps, jumps, at, sec: Math.round((pts[pts.length - 1].t - pts[0].t) * 10) / 10 };
}

export function glideVerdict(g: Glide | null): { ok: boolean; title: string; lines: string[] } {
  if (!g) return { ok: false, title: 'Încă o dată', lines: ['N-am prins destul sunet. Alunecă cel puțin două secunde, mai aproape de telefon.'] };
  const lines = [g.span < 2 || g.low === g.high ? `Ai rămas în jurul notei ${midiName(g.low)}.` : `Ai alunecat între ${midiName(g.low)} și ${midiName(g.high)}: ${plural(g.span, 'un semiton', 'semitonuri')}.`];
  if (g.jumps) lines.push(`Vocea a sărit ${times(g.jumps)}, prima dată în jurul notei ${midiName(g.at as number)}. Acolo e trecerea ta: treci prin ea mai încet și mai piano.`);
  if (g.gaps) lines.push(`Sunetul s-a oprit ${times(g.gaps)}. Ține aerul în mișcare și când nota se schimbă.`);
  if (g.span < 5) lines.push('Alunecarea a fost scurtă. Întinde-o pe cel puțin o cvintă, cât e comod.');
  const ok = !g.jumps && !g.gaps && g.span >= 5;
  if (ok) lines.push('Fără opriri și fără salturi: registrele s-au legat.');
  return { ok, title: ok ? '✓ Alunecare legată' : g.jumps || g.gaps ? 'S-a rupt' : 'Prea scurtă', lines };
}

// ---------- Atacul curat (staccato) ----------

export interface Short {
  /** abaterea notei față de țintă, în cenți (fără octavă) */
  cents: number;
  dur: number;
}

/** Notele scurte dintr-o înregistrare: bucăți de sunet despărțite de cel puțin 0,08 s de liniște. */
export function shortNotes(raw: Raw[], target: number): Short[] {
  const out: Short[] = [];
  let run: Raw[] = [];
  let quietSince: number | null = null;
  const close = () => {
    if (run.length >= 3 && run[run.length - 1].t - run[0].t >= 0.05) {
      out.push({ cents: Math.round(median(run.map((r) => pcCents(r.midi as number, target)))) || 0, dur: Math.round((run[run.length - 1].t - run[0].t) * 100) / 100 });
    }
    run = [];
  };
  for (const r of raw) {
    if (r.midi !== null) {
      run.push(r);
      quietSince = null;
    } else if (run.length) {
      quietSince ??= r.t;
      if (r.t - quietSince >= 0.08) close();
    }
  }
  close();
  return out;
}

export function staccatoVerdict(notes: Short[], tol: number, want = 5): { ok: boolean; title: string; lines: string[] } {
  const n = notes.length;
  if (!n) return { ok: false, title: 'Încă o dată', lines: ['N-am prins nicio notă. Cântă mai aproape de telefon, pe „ha”.'] };
  if (n === 1 && notes[0].dur > 1) return { ok: false, title: 'O singură notă', lines: ['Am auzit o singură notă lungă. Desparte-le: cinci impulsuri scurte, cu o clipă de liniște între ele.'] };
  const inTol = notes.filter((x) => Math.abs(x.cents) <= tol).length;
  const dur = median(notes.map((x) => x.dur));
  const lo = Math.min(...notes.map((x) => x.cents));
  const hi = Math.max(...notes.map((x) => x.cents));
  const lines = [`Am numărat ${plural(n, 'o notă', 'note')}${n === want ? '' : `, din ${want}`}.`, `${inTol} din ${n} pe notă, în ±${tol} cenți.`];
  if (dur > 0.6) lines.push(`Notele sunt lungi, în jur de ${dec(dur)} s. Scurtează-le: atac, apoi liniște.`);
  if (hi - lo > 2 * tol) lines.push(`Notele nu cad în același loc: între ${ct(lo, true).replace(/ (de )?cenți$/, '')} și ${ct(hi, true)}. Gândește nota înainte de fiecare atac.`);
  const ok = Math.abs(n - want) <= 1 && inTol / n >= 0.8 && dur <= 0.6;
  if (ok) lines.push('Atacuri curate, toate în același loc.');
  return { ok, title: ok ? '✓ Atac curat' : 'Încă o dată', lines };
}

// ---------- Suflul lung ----------

export interface Breath {
  sec: number;
  /** cât s-a mutat nota de la început la sfârșit, în cenți */
  drift: number;
  /** tăria ultimei treimi față de prima, în dB */
  fade: number;
}

/** Cea mai lungă notă ținută din înregistrare (pauzele sub 0,3 s nu o rup). */
export function breath(raw: Raw[], target: number): Breath | null {
  let best: Raw[] = [];
  let run: Raw[] = [];
  let lastOn = -1;
  for (const r of raw) {
    if (r.midi === null) continue;
    if (lastOn >= 0 && r.t - lastOn >= 0.3) {
      if (run.length > best.length) best = run;
      run = [];
    }
    run.push(r);
    lastOn = r.t;
  }
  if (run.length > best.length) best = run;
  if (best.length < 20) return null;
  const sec = best[best.length - 1].t - best[0].t;
  if (sec < 1.5) return null;
  const core = best.filter((r) => r.t >= best[0].t + 0.3 && r.t <= best[best.length - 1].t - 0.2);
  if (core.length < 12) return null;
  const k = Math.floor(core.length / 3);
  const avg = (xs: Raw[]) => xs.reduce((a, r) => a + r.db, 0) / xs.length;
  const perSec = slope(core.map((r) => r.t), core.map((r) => pcCents(r.midi as number, target)));
  return { sec: Math.round(sec * 10) / 10, drift: Math.round(perSec * (core[core.length - 1].t - core[0].t)), fade: Math.round((avg(core.slice(-k)) - avg(core.slice(0, k))) * 10) / 10 };
}

export function breathVerdict(b: Breath | null, best: number | null): { ok: boolean; title: string; lines: string[] } {
  if (!b) return { ok: false, title: 'Încă o dată', lines: ['Nota a fost prea scurtă sau prea slabă. Ține-o cât e comod, la volum mediu.'] };
  const lines = [best === null ? `Ai ținut ${dec(b.sec)} secunde.` : b.sec > best ? `Ai ținut ${dec(b.sec)} secunde. E mai mult decât cel mai bun timp al tău, ${dec(best)} s.` : `Ai ținut ${dec(b.sec)} secunde. Cel mai bun timp al tău: ${dec(best)} s.`];
  const fades = b.fade <= -6;
  const drifts = Math.abs(b.drift) >= 20;
  lines.push(fades ? `Volumul a scăzut cu ${Math.round(-b.fade)} dB spre final: ai dat mult aer la început. Pornește mai economic.` : 'Volumul a rămas egal până la capăt.');
  lines.push(!drifts ? 'Nota a rămas pe loc.' : b.drift < 0 ? `Nota a coborât cu ${ct(-b.drift)} până la final. Ține coastele deschise, nu lăsa pieptul să cadă.` : `Nota a urcat cu ${ct(b.drift)} până la final: împingi spre sfârșit.`);
  const ok = b.sec >= 4 && !fades && !drifts;
  return { ok, title: ok ? '✓ Aer egal' : b.sec < 4 ? 'Prea scurt' : 'Aer neegal', lines };
}
