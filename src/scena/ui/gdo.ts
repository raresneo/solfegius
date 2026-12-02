// Uneltele interactive din pașii ghidați: aplicația măsoară și ține minte ce cartea doar cere.
// Harta încordării, cât de greu a fost gândul în efort și liber, revenirile la punct, obiectele numite,
// ritmul real față de cel fără obiect, verbele bucăților, cheile de simț și ghicitul partenerului.
import { h } from '../../ui/dom.ts';
import type { DoKind } from '../guided.ts';
import { LADDER, cue, nextReview, paceVerdict, quizOrder, stateWord, suggestStep, topParts, tracVerdict, verses } from '../gcheck.ts';
import { haptic, replay, toast } from './fx.ts';
import { cls, fmt, startRecording } from './kit.ts';
import type { Recording } from './kit.ts';
import { seg } from './modes.ts';
import { DO2, book2, summary2 } from './gdo2.ts';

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
  /** înregistrările din sesiune (doar în memorie, nu se salvează) */
  takes: Partial<Record<DoKind, string>> = {};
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
  } else if (DO2.includes(kind)) {
    stop = book2(kind, ses, box, note, title, past);
  } else {
    stop = research(kind, ses, box, note, title);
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
  if (typeof d.ladder === 'number') out.push(`Treapta: ${(d.ladder as number) + 1}. ${LADDER[d.ladder as number]}.`);
  if (typeof d['trac-before'] === 'number' && typeof d['trac-after'] === 'number') {
    out.push(`Tracul: ${d['trac-before']} → ${d['trac-after']}. ${tracVerdict(d['trac-before'] as number, d['trac-after'] as number)}`);
  }
  if (typeof d.pacer === 'number' && d.pacer > 0) out.push(`Respirații lente: ${d.pacer}.`);
  const marks = d.marks as number[] | undefined;
  if (marks?.length) out.push(`Schimbări în muzică: ${marks.length}.`);
  const th = (d.thoughts as string[] | undefined)?.filter((x) => x.trim());
  if (th?.length) out.push(`Gândurile personajului: ${th.join(' · ')}.`);
  if (d.compare) out.push(d.compare === 'rec-2' ? 'Ai ales al doilea cerc ✓' : 'Ai ales alt cerc decât al doilea: mai ascultă o dată.');
  const q = d['lib-quiz'] as { ok: number; n: number } | undefined;
  if (q) out.push(`Libret: ${q.ok} din ${q.n} versuri din memorie.`);
  const f = d.fear as { fear?: string; real?: string } | undefined;
  if (f?.fear) out.push(`Te temeai: ${f.fear}${f.real ? `. Realist: ${f.real}` : ''}.`);
  const df = (d.diffs as string[] | undefined)?.filter((x) => x.trim());
  if (df?.length) out.push(`Ale personajului: ${df.join(' · ')}.`);
  out.push(...summary2(d));
  return out;
}

// ---------- Uneltele exercițiilor din cercetare ----------

const LIB = 'solfegius.scena.libret';
interface LibStore {
  text: string;
  /** recapitulările reușite (ms) */
  reviews: number[];
}
export const loadLib = (): LibStore => {
  try {
    return { text: '', reviews: [], ...(JSON.parse(localStorage.getItem(LIB) ?? '{}') as Partial<LibStore>) };
  } catch {
    return { text: '', reviews: [] };
  }
};
const saveLib = (l: LibStore): void => {
  try {
    localStorage.setItem(LIB, JSON.stringify(l));
  } catch {
    /* plin */
  }
};
const dayName = (at: number): string => new Date(at).toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });
const CIRCLES: Partial<Record<DoKind, string>> = { 'rec-1': 'Primul cerc', 'rec-2': 'Al doilea cerc', 'rec-3': 'Al treilea cerc' };

function research(kind: DoKind, ses: Session, box: HTMLElement, note: HTMLElement, title: (t: string) => HTMLElement): () => void {
  const d = ses.data;
  let stop = (): void => undefined;

  if (kind === 'trac-before' || kind === 'trac-after') {
    const after = kind === 'trac-after';
    const cur = typeof d[kind] === 'number' ? (d[kind] as number) : -1;
    const pick = seg(Array.from({ length: 11 }, (_, i) => String(i)), cur, (i) => {
      d[kind] = i;
      haptic(10);
      const b = d['trac-before'];
      if (after && typeof b === 'number') {
        note.textContent = `Înainte ${b}, acum ${i}. ${tracVerdict(b, i)}`;
        replay(note, 'pop');
      }
    });
    pick.classList.add('g-scale');
    if (!after) {
      const last = past<number>(ses.gid, 'trac-after').at(-1);
      note.textContent = last !== undefined ? `Data trecută ai terminat la ${last}.` : '0 = liniștit complet, 10 = cel mai mare trac pe care l-ai avut.';
    }
    box.append(title(after ? 'Tracul acum, de la 0 la 10:' : 'Tracul de acum, de la 0 la 10:'), pick, note);
  } else if (kind === 'pacer') {
    const IN = 4;
    const OUT = 6;
    const ball = h('div', { class: 'g-pacer-ball' });
    const word = h('b', { class: 'g-pacer-word' }, 'inspiră');
    const count = h('small', { class: 'g-do-note' }, '0 respirații');
    const t0 = performance.now();
    let phase = '';
    let n = 0;
    const iv = window.setInterval(() => {
      const t = ((performance.now() - t0) / 1000) % (IN + OUT);
      const now = t < IN ? 'in' : 'out';
      const scale = now === 'in' ? 0.55 + 0.45 * (t / IN) : 1 - 0.45 * ((t - IN) / OUT);
      ball.style.transform = `scale(${scale.toFixed(3)})`;
      if (now !== phase) {
        if (phase === 'out') {
          n++;
          d.pacer = n;
          count.textContent = `${n} ${n === 1 ? 'respirație' : 'respirații'}`;
        }
        phase = now;
        word.textContent = now === 'in' ? 'inspiră' : 'expiră';
        haptic(now === 'in' ? 25 : [10, 40, 10]);
      }
    }, 50);
    stop = () => clearInterval(iv);
    box.append(title('Respiră cu cercul: 4 secunde intră, 6 ies'), h('div', { class: 'g-pacer' }, ball, word), count);
  } else if (kind === 'marks') {
    const marks: number[] = (d.marks as number[] | undefined) ?? [];
    let t0 = 0;
    const list = h('p', { class: 'g-do-note' });
    const paint = () => { list.textContent = marks.length ? `Schimbări la: ${marks.map(fmt).join(' · ')}` : 'Pornește când pornești muzica.'; };
    const tap = h('button', { class: 'btn big g-tap', disabled: true, onclick: () => {
      marks.push(Math.round((performance.now() - t0) / 1000));
      d.marks = [...marks];
      paint();
      haptic(12);
      replay(list, 'pop');
    } }, '✦ Aici se schimbă');
    const go = h('button', { class: 'btn', onclick: () => {
      if (!t0) {
        t0 = performance.now();
        marks.length = 0;
        d.marks = [];
        tap.disabled = false;
        go.textContent = '■ Gata';
        paint();
        return;
      }
      t0 = 0;
      tap.disabled = true;
      go.textContent = '↻ Ascultă din nou';
    } }, '▶ Pornesc muzica');
    paint();
    box.append(title('Marchează schimbările din muzică:'), h('div', { class: 'g-row2' }, go, tap), list);
  } else if (kind === 'thoughts') {
    const n = Math.max(2, Math.min(6, (d.marks as number[] | undefined)?.length ?? 3));
    const marks = (d.marks as number[] | undefined) ?? [];
    const vals: string[] = (d.thoughts as string[] | undefined) ?? [];
    const rows = Array.from({ length: n }, (_, k) => {
      const input = h('input', { class: 'g-input', placeholder: k === 0 ? 'de exemplu: nu mai pot tăcea' : 'eu…', value: vals[k] ?? '' });
      input.addEventListener('input', () => {
        vals[k] = input.value;
        d.thoughts = [...vals];
      });
      return h('label', { class: 'g-field' }, h('span', {}, marks[k] !== undefined ? `Schimbarea ${k + 1} (${fmt(marks[k])})` : `Schimbarea ${k + 1}`), input);
    });
    box.append(title('Ce gândește personajul la fiecare schimbare:'), ...rows);
  } else if (kind === 'rec-1' || kind === 'rec-2' || kind === 'rec-3') {
    let rec: Recording | null = null;
    const player = h('audio', { controls: true, class: 'g-audio' });
    if (ses.takes[kind]) player.src = ses.takes[kind] as string;
    player.hidden = !ses.takes[kind];
    const btn = h('button', { class: 'btn big g-tap', onclick: async () => {
      if (rec) {
        const r = rec;
        rec = null;
        const take = await r.stop();
        if (take.url) {
          ses.takes[kind] = take.url;
          player.src = take.url;
          player.hidden = false;
        }
        d[kind] = Math.round(take.stats.duration * 10) / 10;
        btn.textContent = '● Înregistrează din nou';
        btn.classList.remove('primary');
        note.textContent = `Gata: ${fmt(Math.round(take.stats.duration))}.`;
        haptic(20);
        return;
      }
      try {
        rec = await startRecording(CIRCLES[kind] ?? kind, () => undefined);
        btn.textContent = '■ Oprește';
        btn.classList.add('primary');
        note.textContent = 'Înregistrez…';
      } catch (e) {
        note.textContent = `Nu pot porni microfonul: ${(e as Error).message}. Poți face pasul și fără înregistrare.`;
      }
    } }, '● Înregistrează');
    stop = () => {
      rec?.cancel();
      rec = null;
    };
    box.append(title(`${CIRCLES[kind]}: înregistrează fraza`), btn, player, note);
  } else if (kind === 'compare') {
    const order: DoKind[] = ['rec-1', 'rec-3', 'rec-2'];
    const players = order.map((k) => {
      const url = ses.takes[k];
      return h('div', { class: 'g-field' }, h('span', {}, CIRCLES[k] ?? k),
        url ? h('audio', { controls: true, class: 'g-audio', src: url }) : h('small', { class: 'muted' }, 'fără înregistrare'));
    });
    const pick = seg(order.map((k) => CIRCLES[k] ?? k), -1, (i) => {
      d.compare = order[i];
      note.textContent = order[i] === 'rec-2'
        ? 'Exact. În al doilea cerc fraza are o țintă și o așteptare. De aceea o crezi.'
        : order[i] === 'rec-1'
          ? 'Primul cerc poate suna sincer, dar sala nu e invitată. Ascultă încă o dată al doilea cerc.'
          : 'Al treilea cerc sună sigur pe el, dar nu vorbește cu nimeni. Ascultă încă o dată al doilea cerc.';
      replay(note, 'pop');
    });
    box.append(title('Ascultă și alege varianta pe care ai crede-o:'), ...players, pick, note);
  } else if (kind === 'lib-text') {
    const lib = loadLib();
    const area = h('textarea', { class: 'g-input g-area', rows: 8, placeholder: 'un vers pe rând…' });
    area.value = lib.text;
    const info = h('p', { class: 'g-do-note small' });
    const paint = () => { info.textContent = `${verses(area.value).length} versuri salvate.`; };
    area.addEventListener('input', () => {
      saveLib({ ...loadLib(), text: area.value });
      d['lib-text'] = verses(area.value).length;
      paint();
    });
    paint();
    box.append(title('Textul ariei, câte un vers pe rând:'), area, info);
  } else if (kind === 'lib-quiz') {
    const vs = verses(loadLib().text);
    if (vs.length < 2) {
      box.append(title('Ecran negru'), h('p', { class: 'g-do-note' }, 'Scrie întâi cel puțin două versuri la primul pas.'));
      return stop;
    }
    const order = quizOrder(vs.length, 5);
    let k = 0;
    let ok = 0;
    const screen = h('div', { class: 'g-black' });
    const reveal = h('button', { class: 'btn big g-tap' }, 'Arată versul');
    const yes = h('button', { class: 'btn primary', hidden: true }, '✓ Am știut');
    const no = h('button', { class: 'btn', hidden: true }, 'Nu încă');
    const ask = () => {
      screen.textContent = cue(vs[order[k]]);
      screen.classList.remove('shown');
      reveal.hidden = false;
      yes.hidden = true;
      no.hidden = true;
      note.textContent = `Versul ${k + 1} din ${order.length}. Spune-l întreg, cu voce tare, apoi verifică.`;
    };
    const answer = (good: boolean) => {
      if (good) ok++;
      k++;
      d['lib-quiz'] = { ok, n: k };
      haptic(good ? 15 : 30);
      if (k < order.length) return ask();
      screen.textContent = `${ok} din ${order.length}`;
      reveal.hidden = true;
      yes.hidden = true;
      no.hidden = true;
      const pass = ok / order.length >= 0.6;
      if (pass) {
        const lib = loadLib();
        saveLib({ ...lib, reviews: [...lib.reviews, Date.now()] });
      }
      note.textContent = pass ? 'Recapitulare reușită ✓ Am programat-o pe următoarea.' : 'Încă nu. Recitește versurile greșite o dată și reia mâine.';
      replay(screen, 'pop');
    };
    reveal.addEventListener('click', () => {
      screen.textContent = vs[order[k]];
      screen.classList.add('shown');
      reveal.hidden = true;
      yes.hidden = false;
      no.hidden = false;
    });
    yes.addEventListener('click', () => answer(true));
    no.addEventListener('click', () => answer(false));
    ask();
    box.append(title('Ecran negru: doar începutul versului'), screen, reveal, h('div', { class: 'g-row2' }, no, yes), note);
  } else if (kind === 'lib-plan') {
    const lib = loadLib();
    const nx = nextReview(lib.reviews);
    box.append(title('Când revii'), nx
      ? h('p', {}, `Recapitulări reușite: ${nx.n}. Următoarea: ${dayName(nx.at)} (peste ${nx.days} ${nx.days === 1 ? 'zi' : 'zile'}).`)
      : h('p', {}, 'Încă nu ai o recapitulare reușită. Reia ecranul negru mâine.'));
    box.append(h('p', { class: 'g-do-note small' }, 'Ritmul: azi, apoi după 1, 3, 7, 14 și 30 de zile. Dacă ratezi o zi, reiei de unde ai rămas.'));
  } else if (kind === 'ladder') {
    const hist = history(ses.gid).map((l) => ({ step: l.data.ladder as number, after: l.data['trac-after'] as number | undefined }))
      .filter((x) => typeof x.step === 'number');
    const sug = typeof d.ladder === 'number' ? (d.ladder as number) : suggestStep(hist);
    d.ladder = sug;
    const done = new Set(hist.filter((x) => x.after !== undefined && x.after <= 4).map((x) => x.step));
    const pick = seg(LADDER.map((t, i) => `${i + 1}. ${t}${done.has(i) ? ' ✓' : ''}`), sug, (i) => {
      d.ladder = i;
      haptic(10);
    });
    pick.classList.add('g-ladder');
    note.textContent = hist.length ? `Îți propun treapta ${sug + 1}. Urci când tracul de după e cel mult 4, de două ori la rând.` : 'Începe cu prima treaptă, chiar dacă pare ușoară.';
    box.append(title('Treapta de azi:'), pick, note);
  } else if (kind === 'fear') {
    const v = (d.fear as { fear?: string; real?: string } | undefined) ?? {};
    const a = h('input', { class: 'g-input', placeholder: 'de exemplu: dacă mi se rupe vocea, toți râd', value: v.fear ?? '' });
    const b = h('input', { class: 'g-input', placeholder: 'de exemplu: mă opresc o secundă și continui', value: v.real ?? '' });
    const upd = () => { d.fear = { fear: a.value, real: b.value }; };
    a.addEventListener('input', upd);
    b.addEventListener('input', upd);
    box.append(title('Gândul care sperie și varianta realistă:'),
      h('label', { class: 'g-field' }, h('span', {}, 'Mă tem că…'), a),
      h('label', { class: 'g-field' }, h('span', {}, 'Realist, s-ar întâmpla…'), b));
  } else if (kind === 'diffs') {
    const vals: string[] = (d.diffs as string[] | undefined) ?? ['', '', ''];
    const rows = [0, 1, 2].map((k) => {
      const input = h('input', { class: 'g-input', placeholder: k === 0 ? 'el e gelos, eu nu' : 'el…, eu…', value: vals[k] ?? '' });
      input.addEventListener('input', () => {
        vals[k] = input.value;
        d.diffs = [...vals];
      });
      return input;
    });
    box.append(title('Trei lucruri ale personajului, nu ale tale:'), ...rows);
  }
  return () => stop();
}
