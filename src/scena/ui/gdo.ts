// Uneltele interactive din pașii ghidați: aplicația măsoară și ține minte ce cartea doar cere.
// Harta încordării, cât de greu a fost gândul în efort și liber, revenirile la punct, obiectele numite,
// ritmul real față de cel fără obiect, verbele bucăților, cheile de simț și ghicitul partenerului.
import { h } from '../../ui/dom.ts';
import type { DoKind } from '../guided.ts';
import { paceVerdict, stateWord, topParts } from '../gcheck.ts';
import { haptic, replay, toast } from './fx.ts';
import { cls, fmt } from './kit.ts';
import { seg } from './modes.ts';

const KEY = 'solfegius.scena.ghid';

export interface GLog {
  at: number;
  data: Partial<Record<DoKind, unknown>>;
}
type Store = Record<string, GLog[]>;

const load = (): Store => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Store;
  } catch {
    return {};
  }
};

/** Sesiunile trecute ale unui exercițiu ghidat, de la cea mai veche. */
export const history = (gid: string): GLog[] => load()[gid] ?? [];

/** Ce măsori în sesiunea de acum; se salvează la final, la „Vezi rezultatul”. */
export class Session {
  data: Partial<Record<DoKind, unknown>> = {};
  constructor(readonly gid: string) {}
  commit(): void {
    if (!Object.keys(this.data).length) return;
    const s = load();
    s[this.gid] = [...(s[this.gid] ?? []), { at: Date.now(), data: this.data }].slice(-30);
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* stocare plină: mergem mai departe */
    }
  }
}

const PARTS = ['frunte', 'maxilar', 'gât', 'umeri', 'piept', 'burtă', 'mâini', 'genunchi'];
const EASE = ['Ușor', 'Merge', 'Greu', 'Blocat'];
const THOUGHTS = ['Vino lângă mine', 'Pleacă', 'Iartă-mă'];
const SENSES = ['Văz', 'Auz', 'Miros', 'Atingere', 'Gust'];

const past = <T,>(gid: string, k: DoKind): T[] =>
  history(gid).map((l) => l.data[k] as T | undefined).filter((x): x is T => x !== undefined && x !== null);

export interface DoTool {
  el: HTMLElement;
  /** oprește ce rulează (cronometrul) când pleci de pe pas */
  stop(): void;
}

/** Unealta interactivă a unui pas. */
export function doTool(kind: DoKind, ses: Session): DoTool {
  const box = h('div', { class: cls('g-do', `do-${kind}`) });
  const note = h('p', { class: 'g-do-note small' });
  let stop = (): void => undefined;
  const d = ses.data;
  const title = (t: string) => h('p', { class: 'g-do-t' }, '✍ ', t);

  if (kind === 'tension') {
    const on = new Set<string>((d.tension as string[] | undefined) ?? []);
    const chips = PARTS.map((p) => h('button', { class: cls('chip', on.has(p) && 'on'), onclick: (e: Event) => {
      const b = e.currentTarget as HTMLElement;
      if (on.has(p)) on.delete(p);
      else on.add(p);
      b.classList.toggle('on', on.has(p));
      d.tension = [...on];
      haptic(8);
    } }, p));
    const top = topParts(past<string[]>(ses.gid, 'tension')).slice(0, 2);
    if (top.length) note.textContent = `De obicei o găsești în: ${top.map(([p, n]) => `${p} (${n}×)`).join(', ')}. Verifică întâi acolo.`;
    box.append(title('Atinge locurile unde ai găsit încordare:'), h('div', { class: 'chips' }, chips), note);
  } else if (kind === 'ease-effort' || kind === 'ease-free') {
    const free = kind === 'ease-free';
    const pick = seg(EASE, typeof d[kind] === 'number' ? (d[kind] as number) : -1, (i) => {
      d[kind] = i;
      haptic(10);
      const e = d['ease-effort'];
      if (free && typeof e === 'number') {
        note.textContent = i < e
          ? `În efort: ${EASE[e]}. Liber: ${EASE[i]}. Corpul liber ți-a deblocat gândul.`
          : i === e ? `La fel de greu în ambele. Mai verifică umerii și respirația, apoi refă.` : `Liber a fost mai greu? Poate ai rămas încordat. Lasă umerii și expiră, apoi refă.`;
        replay(note, 'pop');
      }
    });
    box.append(title(free ? 'Cu corpul liber, cât de greu a fost calculul?' : 'În efort, cât de greu a fost calculul?'), pick, note);
  } else if (kind === 'returns') {
    let n = (d.returns as number | undefined) ?? 0;
    const count = h('b', { class: 'g-count' }, String(n));
    const last = past<number>(ses.gid, 'returns').at(-1);
    const btn = h('button', { class: 'btn big g-tap', onclick: () => {
      n++;
      d.returns = n;
      count.textContent = String(n);
      replay(count, 'pop');
      haptic(12);
    } }, '↩ M-am întors la punct');
    note.textContent = last !== undefined ? `Data trecută: ${last} reveniri. Fiecare revenire e o repetare reușită.` : 'Apasă de fiecare dată când observi că gândul a fugit și îl aduci înapoi.';
    box.append(title('Reveniri la punct:'), h('div', { class: 'g-row2' }, count, btn), note);
  } else if (kind === 'count5') {
    let n = (d.count5 as number | undefined) ?? 0;
    const dots = Array.from({ length: 5 }, (_, k) => h('i', { class: cls(k < n && 'on') }));
    const btn = h('button', { class: 'btn g-tap', onclick: () => {
      if (n >= 5) return;
      n++;
      d.count5 = n;
      dots[n - 1].classList.add('on');
      replay(dots[n - 1], 'pop');
      haptic(10);
      if (n === 5) {
        toast('Cercul mijlociu e plin ✓', 'ok');
        btn.disabled = true;
      }
    } }, '＋ Am numit un obiect');
    btn.disabled = n >= 5;
    box.append(title('Numește în gând cinci obiecte și bifează-le:'), h('div', { class: 'g-row2' }, h('div', { class: 'g-dots5' }, dots), btn));
  } else if (kind === 'watch-real' || kind === 'watch-mime') {
    const mime = kind === 'watch-mime';
    let t0 = 0;
    let tick = 0;
    const shown = h('b', { class: 'g-count' }, typeof d[kind] === 'number' ? fmt(d[kind] as number) : '0:00');
    const verdict = () => {
      const real = (d['watch-real'] as number | undefined) ?? past<number>(ses.gid, 'watch-real').at(-1);
      const m = d['watch-mime'] as number | undefined;
      if (!mime || !real || !m) return;
      const v = paceVerdict(real, m);
      note.textContent = v.kind === 'same'
        ? `Real ${fmt(real)} · fără foi ${fmt(m)}. Ritm aproape identic ✓ Mâinile au ținut minte.`
        : v.kind === 'fast'
          ? `Real ${fmt(real)} · fără foi ${fmt(m)}. Ai mers cu ${v.pct}% mai repede: probabil ai sărit detalii. Refă mai încet.`
          : `Real ${fmt(real)} · fără foi ${fmt(m)}. Ai mers cu ${v.pct}% mai încet. Bine pentru detalii; data viitoare păstrează ritmul real.`;
      replay(note, 'pop');
    };
    const btn = h('button', { class: 'btn big g-tap', onclick: () => {
      if (!t0) {
        t0 = performance.now();
        btn.textContent = '■ Am terminat';
        btn.classList.add('primary');
        tick = window.setInterval(() => { shown.textContent = fmt(Math.round((performance.now() - t0) / 1000)); }, 250);
        haptic(10);
        return;
      }
      stop();
      verdict();
    } }, '▶ Pornesc cronometrul');
    stop = () => {
      if (!t0) return;
      clearInterval(tick);
      d[kind] = Math.max(1, Math.round((performance.now() - t0) / 1000));
      shown.textContent = fmt(d[kind] as number);
      t0 = 0;
      btn.textContent = '↻ Măsoară din nou';
      btn.classList.remove('primary');
      haptic(20);
    };
    note.textContent = mime ? 'Pornește când începi mima și oprește când termini. Compari cu varianta reală.' : 'Pornește când iei teancul și oprește când ai terminat de numărat.';
    box.append(title(mime ? 'Cât durează fără foi?' : 'Cât durează cu foile reale?'), h('div', { class: 'g-row2' }, shown, btn), note);
    verdict();
  } else if (kind === 'verbs') {
    const prev = past<string[]>(ses.gid, 'verbs').at(-1) ?? [];
    const vals: string[] = (d.verbs as string[] | undefined) ?? ['', '', ''];
    const rows = [0, 1, 2].map((k) => {
      const warn = h('small', { class: 'g-warn' });
      const input = h('input', { class: 'g-input', placeholder: prev[k] ? `data trecută: ${prev[k]}` : 'vreau să…', value: vals[k] ?? '' });
      const check = () => {
        vals[k] = input.value;
        d.verbs = [...vals];
        const w = stateWord(input.value);
        warn.textContent = w ? `„${w}” e o stare, nu o acțiune. Scrie ce face personajul: vreau să…` : '';
        input.classList.toggle('bad', !!w);
      };
      input.addEventListener('input', check);
      check();
      return h('label', { class: 'g-field' }, h('span', {}, `Bucata ${k + 1}`), input, warn);
    });
    box.append(title('Scrie verbul fiecărei bucăți:'), ...rows);
  } else if (kind === 'key') {
    const v = (d.key as { sense?: string; text?: string } | undefined) ?? {};
    const input = h('input', { class: 'g-input', placeholder: 'de exemplu: mirosul de tei din curte', value: v.text ?? '' });
    const senses = seg(SENSES, v.sense ? SENSES.indexOf(v.sense) : -1, (i) => {
      v.sense = SENSES[i];
      d.key = { ...v };
    });
    input.addEventListener('input', () => {
      v.text = input.value;
      d.key = { ...v };
    });
    const keys = past<{ sense?: string; text?: string }>(ses.gid, 'key').filter((k) => k.text).slice(-3).reverse();
    box.append(title('Cheia ta: un singur detaliu, și simțul lui'), senses, input);
    if (keys.length) box.append(h('p', { class: 'g-do-note small' }, 'Cheile tale de până acum: ', keys.map((k) => `${k.text} (${(k.sense ?? '').toLowerCase()})`).join(' · ')));
  } else if (kind === 'guess') {
    const tally = past<boolean>(ses.gid, 'guess');
    const pick = seg(THOUGHTS, -1, (i) => {
      d.guess = i === 0;
      note.textContent = i === 0 ? 'Ghicit ✓ Gândul a ajuns fără cuvinte.' : `Primul gând a fost „${THOUGHTS[0]}”. Data viitoare ține gândul mai mult și mai concret.`;
      replay(note, 'pop');
      haptic(i === 0 ? [20, 30, 20] : 30);
    });
    if (tally.length) note.textContent = `Până acum partenerul a ghicit de ${tally.filter(Boolean).length} din ${tally.length} ori.`;
    box.append(title('Ce a ghicit partenerul pentru primul gând?'), pick, note);
  }
  return { el: box, stop: () => stop() };
}

/** Ce ai măsurat azi, pe scurt, pentru ecranul de final. */
export function summary(ses: Session): string[] {
  const d = ses.data;
  const out: string[] = [];
  const tension = d.tension as string[] | undefined;
  if (tension?.length) out.push(`Încordare găsită în: ${tension.join(', ')}.`);
  if (typeof d['ease-effort'] === 'number' && typeof d['ease-free'] === 'number') {
    out.push(`Calculul: în efort „${EASE[d['ease-effort'] as number]}”, liber „${EASE[d['ease-free'] as number]}”.`);
  }
  if (typeof d.returns === 'number') out.push(`Reveniri la punct: ${d.returns}.`);
  if (typeof d.count5 === 'number') out.push(`Obiecte numite în cercul mijlociu: ${d.count5} din 5.`);
  if (typeof d['watch-real'] === 'number' && typeof d['watch-mime'] === 'number') {
    const v = paceVerdict(d['watch-real'] as number, d['watch-mime'] as number);
    out.push(`Real ${fmt(d['watch-real'] as number)}, fără foi ${fmt(d['watch-mime'] as number)}${v.kind === 'same' ? ': ritm aproape identic.' : `: diferență de ${v.pct}%.`}`);
  }
  const verbs = (d.verbs as string[] | undefined)?.filter((v) => v.trim());
  if (verbs?.length) out.push(`Verbele bucăților: ${verbs.join(' · ')}.`);
  const key = d.key as { sense?: string; text?: string } | undefined;
  if (key?.text) out.push(`Cheia ta: ${key.text}${key.sense ? ` (${key.sense.toLowerCase()})` : ''}.`);
  if (typeof d.guess === 'boolean') out.push(d.guess ? 'Partenerul a ghicit primul gând ✓' : 'Partenerul nu a ghicit primul gând încă.');
  return out;
}
