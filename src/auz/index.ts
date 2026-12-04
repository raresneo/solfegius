// Auzul: antrenorul de auz adaptiv. Test de plasare, 8 niveluri, repetiție spațiată pe ce greșești,
// trepte după cadență, intervale, game, acorduri, cadențe, serii de note și cântat din auz.
import { h } from '../ui/dom.ts';
import { markPracticed, recordBest } from '../ui/store.ts';
import type { State } from '../ui/store.ts';
import { haptic, toast } from '../scena/ui/fx.ts';
import { seg } from '../scena/ui/modes.ts';
import { mulberry32, shuffle } from '../lib/random.ts';
import type { Rng } from '../lib/random.ts';
import { Live } from '../voce/live.ts';
import { addLoad, dayKey, loadVoice, saveVoice, todayHealth } from '../voce/store.ts';
import {
  EAR_LEVELS, INTERVALS, KINDS, KIND_NAME, NEED, PLACE_CAP, arpeggio, ask, build, confLabel, confusions, degLabel, degree, earLevel,
  itemLabel, keyName, kindsAt, optLabel, placeQuestions, placeResult, progress, readyUp, record, setEarLevel, soundOf, stablePitch,
  sungCents, sungDegree, weakest,
} from './core.ts';
import type { DoMode, EarProfile, EarSession, Kind, Question } from './core.ts';
import { EAR_KEY, loadEar, logEar, saveEar } from './store.ts';
import { playEvs, stopEvs, withCtx } from './play.ts';
import { clearInstr, instrCard, renderInstr } from './instr.ts';

export interface AuzCtx {
  app: HTMLElement;
  state: State;
  save(): void;
}

interface Runner {
  el: HTMLElement;
  stop(): void;
}

interface Wrong {
  q: Question;
  given: string[];
}

const noop = (): void => undefined;
const ROUTES = [...KINDS, 'slabe', 'plasare'] as string[];
/** Câte întrebări are o serie, pe fel de exercițiu. */
const N_Q: Record<Kind, number> = { trepte: 10, canta: 6, intervale: 10, serii: 6, game: 8, acorduri: 10, cadente: 8 };
const MODES: DoMode[] = ['trepte', 'mobil', 'fix'];

const WHY: Record<Kind, string> = {
  trepte: 'Acest exercițiu te ajută să auzi unde e „acasă”. După cadență, recunoști o notă după cât de tare trage spre tonică, nu după distanța față de nota dinainte. Așa auzi nota înainte să o cânți, în orice tonalitate.',
  canta: 'Acest exercițiu te ajută să intri curat fără notă de referință. Auzi treapta în minte și abia apoi o cânți: exact ce faci la o intrare după interludiu.',
  intervale: 'Acest exercițiu te ajută la salturi. Recunoști distanța dintre două note urcând, coborând sau deodată, deci știi cum sună saltul din partitură înainte să îl cânți.',
  serii: 'Acest exercițiu te ajută să ții minte o frază după auz. Asculți câteva note la rând și le numești în ordine: primul pas spre dicteul melodic.',
  game: 'Acest exercițiu te ajută să recunoști culoarea: majorul, cele trei feluri de minor, apoi modurile. Știi în ce lume sonoră e o arie din primele măsuri.',
  acorduri: 'Acest exercițiu te ajută să auzi ce e sub tine: felul acordului și răsturnarea. Îți acordezi nota după armonie, nu doar după melodie.',
  cadente: 'Acest exercițiu te ajută la frazare. Auzi cum se încheie o frază: definitiv, suspendat sau cu surpriză, și respiri după asta.',
};
const SUB: Record<Kind, string> = {
  trepte: 'Cadență, apoi o notă: ce treaptă e?',
  canta: 'Cadență, apoi cânți treapta cerută, fără notă de referință.',
  intervale: 'Două note: ce interval e între ele?',
  serii: 'Mai multe note la rând, le numești în ordine.',
  game: 'O gamă urcând: ce fel de gamă e?',
  acorduri: 'Un acord: ce fel și în ce răsturnare?',
  cadente: 'Patru acorduri: cum se încheie fraza?',
};

/** Exercițiile ascund bara de jos (mod concentrat). */
export const auzFocus = (parts: string[]): boolean => ROUTES.includes(parts[0] ?? '') || (parts[0] === 'instrumente' && !!parts[1]);

const sign = (c: number): string => (c > 0 ? `+${c}` : String(c));
const btn = (label: string, on: () => void, cls = 'btn'): HTMLButtonElement => h('button', { class: cls, onclick: on }, label);
const doneToday = (p: EarProfile, kind: EarSession['kind']): boolean => p.sessions.some((s) => s.kind === kind && dayKey(new Date(s.at)) === dayKey());
const totals = (p: EarProfile): { seen: number; acc: number } => {
  const cs = Object.values(p.deck);
  const seen = cs.reduce((a, c) => a + c.seen, 0);
  return { seen, acc: seen ? cs.reduce((a, c) => a + c.correct, 0) / seen : 0 };
};
/** Generatorul de întrebări; testele îl pot fixa din localStorage. */
function makeRng(): Rng {
  const fixed = Number(localStorage.getItem('solfegius.auz.seed'));
  return mulberry32(fixed > 0 ? fixed : (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
}

/** Cartonașul de pe ecranul Azi: nivelul și direct următorul exercițiu nefăcut azi. */
export function auzHomeCard(): HTMLElement {
  const p = loadEar();
  const L = earLevel(p.level);
  const t = totals(p);
  const started = p.placed || t.seen > 0;
  const next = started ? kindsAt(p.level).find((k) => !doneToday(p, k)) : undefined;
  const sub = !started ? 'Test de plasare de 4 minute, apoi întrebări pe măsura ta'
    : `${next ? `Urmează azi: ${KIND_NAME[next]}` : 'Gata pe azi ✓'}${t.seen ? ` · ${Math.round(t.acc * 100)}% corecte` : ''}`;
  return h('a', { class: 'az-home', href: next ? `#/auz/${next}` : '#/auz' },
    h('span', { class: 'vc-lvl' }, `E${L.n}`),
    h('span', { class: 'lt' }, h('strong', {}, started ? L.name : 'Află-ți nivelul de auz'), h('small', { class: 'muted' }, sub)),
    h('span', { class: 'chev' }, '›'));
}

/** Pentru ecranul Progres. */
export function auzStats(): { level: number; seen: number; acc: number; started: boolean } {
  const p = loadEar();
  const t = totals(p);
  return { level: p.level, seen: t.seen, acc: t.acc, started: p.placed || t.seen > 0 };
}

export function clearAuz(): void {
  localStorage.removeItem(EAR_KEY);
  clearInstr();
}

function levelUp(p: EarProfile, again: () => void): HTMLElement | null {
  if (!readyUp(p)) return null;
  const nx = earLevel(p.level + 1);
  return h('div', { class: 'vc-up' },
    h('p', {}, h('b', {}, `Ești gata de E${nx.n}: ${nx.name}.`), ` Ai peste ${Math.round(0.85 * 100)}% la fiecare exercițiu de la nivelul tău. ${nx.what}`),
    btn(`Treci la E${nx.n}`, () => {
      setEarLevel(p, nx.n);
      saveEar(p);
      toast(`Nivel E${nx.n}: ${nx.name}`, 'ok');
      again();
    }, 'btn primary'));
}

function hub(c: AuzCtx): () => void {
  const p = loadEar();
  const again = () => hub(c);
  const L = earLevel(p.level);
  const t = totals(p);
  const prog = progress(p);
  const weak = weakest(p).filter((w) => !w.id.startsWith('v:'));
  const conf = confusions(p);
  const levels = seg(EAR_LEVELS.map((l) => `E${l.n}`), p.level - 1, (i) => {
    setEarLevel(p, i + 1);
    saveEar(p);
    toast(`Nivel E${i + 1}: ${EAR_LEVELS[i].name}`, 'ok');
    again();
  });
  const modes = seg(['I II III', 'Do mobil', 'Do fix'], MODES.indexOf(p.mode), (i) => {
    p.mode = MODES[i];
    saveEar(p);
  });
  c.app.replaceChildren(...[
    h('h1', { class: 'display' }, 'Auzul'),
    h('p', { class: 'muted' }, 'Antrenor adaptiv: ce greșești revine mai des, ce știi se rărește. Când stăpânești tot ce e la nivelul tău, primești nivelul următor.'),
    h('section', { class: 'vc-prof' },
      h('div', { class: 'vc-prof-top' }, h('span', { class: 'vc-lvl big' }, `E${L.n}`), h('div', {}, h('strong', {}, L.name), h('small', { class: 'muted' }, L.what))),
      h('div', { class: 'vc-stats' },
        h('span', {}, h('b', {}, String(t.seen)), h('small', {}, 'răspunsuri')),
        h('span', {}, h('b', {}, t.seen ? `${Math.round(t.acc * 100)}%` : '–'), h('small', {}, 'corecte')),
        h('span', {}, h('b', {}, String(p.sessions.length)), h('small', {}, 'serii'))),
      h('details', { class: 'vc-lv' }, h('summary', {}, 'Schimbă nivelul'), levels, h('p', { class: 'muted small' }, 'E7 și E8 le alegi tu sau cu profesorul: testul de plasare propune cel mult E6.')),
      h('details', { class: 'vc-lv' }, h('summary', {}, 'Cum numești treptele'), modes,
        h('p', { class: 'muted small' }, 'I II III: cifre romane. Do mobil: tonica e mereu Do (La în minor). Do fix: numele reale ale notelor din tonalitate, ca la conservator.'))),
    !p.placed ? h('a', { class: 'btn primary big block', href: '#/auz/plasare' }, '🎯 Test de plasare (~4 min)') : null,
    levelUp(p, again),
    h('h2', { class: 'vc-h2' }, 'Antrenamentul de azi'),
    h('ol', { class: 'vc-list' }, prog.map((k) => h('li', {}, h('a', { class: 'vc-item', href: `#/auz/${k.kind}` },
      h('span', { class: 'lt' }, h('strong', {}, KIND_NAME[k.kind]), h('small', { class: 'muted' }, SUB[k.kind]),
        h('span', { class: 'az-bar', title: 'Drumul spre nivelul următor' }, h('i', { style: `width:${Math.round(Math.min(1, k.n / NEED) * (k.n ? Math.min(1, k.acc / 0.85) : 0) * 100)}%` }))),
      h('span', { class: 'badge' }, doneToday(p, k.kind) ? '✓ azi' : k.ready ? '★' : k.n ? `${Math.round(k.acc * 100)}%` : '›'))))),
    h('p', { class: 'muted small' }, `Bara arată drumul spre E${Math.min(8, L.n + 1)}: ${NEED} răspunsuri recente cu cel puțin 85% corecte la fiecare exercițiu.`),
    h('h2', { class: 'vc-h2' }, 'Instrumentele orchestrei'),
    instrCard(),
    h('h2', { class: 'vc-h2' }, 'Punctele slabe'),
    weak.length || conf.length
      ? h('div', { class: 'vc-card az-weak' },
        weak.length ? h('ul', {}, weak.map((w) => h('li', {}, `${itemLabel(w.id)}: ${Math.round(w.acc * 100)}% din ${w.seen}`))) : null,
        conf.map((x) => h('p', { class: 'small' }, `Confunzi ${itemLabel(x.id)} cu ${confLabel(x.id, x.opt)} (de ${x.n} ori).`)),
        weak.length ? h('a', { class: 'btn primary', href: '#/auz/slabe' }, 'Exersează ce greșești') : null)
      : h('p', { class: 'muted small' }, 'Încă nimic. După câteva serii apar aici elementele pe care le greșești și cu ce le confunzi.'),
    p.placed ? h('p', { class: 'small' }, h('a', { class: 'link', href: '#/auz/plasare' }, 'Refă testul de plasare ›')) : null,
    h('h2', { class: 'vc-h2' }, 'Istoric'),
    p.sessions.length
      ? h('ul', { class: 'vc-sess' }, p.sessions.slice(-6).reverse().map((s) => h('li', {},
        h('span', {}, `${new Date(s.at).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' })} · ${s.kind === 'slabe' ? 'Puncte slabe' : s.kind === 'plasare' ? 'Plasare' : KIND_NAME[s.kind]}`),
        h('b', {}, s.kind === 'plasare' ? `E${Math.round(s.score)}` : `${Math.round(s.score * 100)}%`))))
      : h('p', { class: 'muted small' }, 'Încă nimic.'),
  ].filter((x): x is HTMLElement => !!x));
  return noop;
}

/** Ecran de exercițiu: titlu, explicație, runner; oprește sunetul la ieșire. */
function page(c: AuzCtx, title: string, why: string, body: (p: EarProfile, done: (content: HTMLElement[]) => void) => Runner): () => void {
  const p = loadEar();
  let run: Runner | null = null;
  const done = (content: HTMLElement[]) => {
    run?.stop();
    stopEvs();
    markPracticed(c.state);
    c.save();
    c.app.replaceChildren(h('a', { href: '#/auz', class: 'back' }, '← Auzul'), h('h1', { class: 'ex-title' }, title), ...content,
      h('div', { class: 'vc-row' }, h('a', { class: 'btn', href: location.hash, onclick: () => setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 0) }, '↻ Încă o serie'), h('a', { class: 'btn primary', href: '#/auz' }, 'Înapoi la Auz')));
  };
  run = body(p, done);
  c.app.replaceChildren(h('a', { href: '#/auz', class: 'back' }, '← Auzul'), h('h1', { class: 'ex-title' }, title), h('p', { class: 'vc-why' }, why), run.el);
  return () => {
    run?.stop();
    stopEvs();
  };
}

interface QuizOpts {
  p: EarProfile;
  next(i: number): Question | null;
  head(i: number, q: Question): string;
  onAnswer?(q: Question, ok: boolean): void;
  end(right: number, total: number, wrong: Wrong[]): void;
}

const answerText = (q: Question, opts: string[], mode: DoMode): string => opts.map((o) => optLabel(q, o, mode)).join(', ');

/** Motorul de întrebări: asculți, alegi, vezi ce era și compari cu ce ai ales. */
function quizEl(o: QuizOpts): Runner {
  const head = h('p', { class: 'az-prog' });
  const listen = h('div', { class: 'vc-row' });
  const slots = h('div', { class: 'az-slots' });
  const opts = h('div', { class: 'az-opts' });
  const fb = h('div', { class: 'az-fb', 'aria-live': 'polite' });
  const next = h('div', { class: 'vc-next' });
  const root = h('div', { class: 'az-quiz' }, head, listen, slots, opts, fb, next);
  const wrong: Wrong[] = [];
  let i = 0;
  let right = 0;
  let q: Question;
  let given: string[] = [];
  let answered = false;
  let heard = false;
  const seq = () => q.answer.length > 1;

  const hear = (full: boolean) => {
    heard = true;
    playEvs(full ? withCtx(q.ctx, q.body) : q.body);
    paintListen();
  };
  const paintListen = () => {
    listen.replaceChildren(...[
      heard ? btn('🔊 Din nou', () => hear(false)) : btn('▶ Ascultă', () => hear(true), 'btn primary'),
      heard && q.ctx.length ? btn('Cu cadență', () => hear(true)) : null,
      heard && q.kind === 'acorduri' ? btn('Arpegiat', () => playEvs(arpeggio(q.body))) : null,
    ].filter((x): x is HTMLButtonElement => !!x));
  };
  const paintSlots = () => {
    if (!seq()) {
      slots.replaceChildren();
      return;
    }
    slots.replaceChildren(
      ...q.answer.map((a, k) => h('span', { class: `az-slot${given[k] ? ' fill' : ''}${answered ? (given[k] === a ? ' ok' : ' bad') : ''}` }, given[k] ? optLabel(q, given[k], o.p.mode) : String(k + 1))),
      ...(!answered && given.length ? [btn('⌫', () => { given.pop(); paintSlots(); }, 'btn az-undo')] : []));
  };
  const small = (opt: string): HTMLElement | null => {
    if (opt.startsWith('n')) return h('small', {}, INTERVALS[Number(opt.slice(1))][1]);
    if (opt.startsWith('d') && q.key && o.p.mode !== 'trepte') return h('small', {}, degree(opt, q.key.minor).roman);
    return null;
  };
  const paintOpts = () => {
    opts.className = `az-opts${['acorduri', 'game', 'cadente'].includes(q.kind) ? ' wide' : ''}`;
    opts.replaceChildren(...q.options.map((opt) => h('button', { class: 'az-opt', 'data-opt': opt, onclick: () => choose(opt) }, optLabel(q, opt, o.p.mode), small(opt))));
  };
  const finish = () => {
    answered = true;
    const ok = record(o.p, q, given, Date.now());
    saveEar(o.p);
    o.onAnswer?.(q, ok);
    if (ok) right++;
    else wrong.push({ q, given: [...given] });
    haptic(ok ? 12 : [30, 40, 30]);
    for (const b of Array.from(opts.querySelectorAll('button'))) {
      const opt = b.dataset.opt as string;
      b.disabled = true;
      if (!seq() && opt === q.answer[0]) b.classList.add('ok');
      else if (!seq() && opt === given[0]) b.classList.add('bad');
    }
    paintSlots();
    fb.className = `az-fb ${ok ? 'ok' : 'bad'}`;
    const other = !ok && !seq() ? soundOf(q, given[0]) : null;
    fb.replaceChildren(
      h('p', {}, ok ? `✓ Corect: ${answerText(q, q.answer, o.p.mode)}.` : `✗ Era ${answerText(q, q.answer, o.p.mode)}.${seq() ? '' : ` Ai ales ${answerText(q, given, o.p.mode)}.`}`),
      ...(ok ? [] : [h('div', { class: 'vc-row' }, btn('🔊 Corect', () => playEvs(q.body)), other ? btn('🔊 Ce ai ales', () => playEvs(other)) : null)]));
    i++;
    next.replaceChildren(btn('Mai departe ›', () => show(true), 'btn primary'));
  };
  const choose = (opt: string) => {
    if (answered) return;
    if (!heard) {
      toast('Ascultă întâi.', 'info');
      return;
    }
    given.push(opt);
    if (seq()) paintSlots();
    if (given.length >= q.answer.length) finish();
  };
  const show = (auto: boolean) => {
    const nq = o.next(i);
    if (!nq) {
      stopEvs();
      o.end(right, i, wrong);
      return;
    }
    q = nq;
    given = [];
    answered = false;
    heard = false;
    root.dataset.answer = q.answer.join(',');
    head.textContent = o.head(i, q);
    fb.replaceChildren();
    fb.className = 'az-fb';
    next.replaceChildren();
    paintSlots();
    paintOpts();
    if (auto) hear(true);
    else paintListen();
  };
  show(false);
  return { el: root, stop: stopEvs };
}

/** Rezultatul unei serii: scor, ce ai greșit, cât mai e până la nivelul următor. */
function result(c: AuzCtx, p: EarProfile, kind: Kind | 'slabe', right: number, total: number, wrong: Wrong[]): HTMLElement[] {
  const score = total ? right / total : 0;
  logEar(p, { at: Date.now(), kind, score, n: total });
  saveEar(p);
  recordBest(c.state, `auz:${kind}`, score);
  const k = kind === 'slabe' ? null : progress(p).find((x) => x.kind === kind);
  const lines = wrong.slice(0, 6).map((w) => `${itemLabel(w.q.id)}${w.q.answer.length === 1 && w.given[0] && w.q.kind !== 'canta' ? `: ai ales ${optLabel(w.q, w.given[0], p.mode)}` : ''}`);
  return [
    h('div', { class: `vc-card ${score >= 0.8 ? 'ok' : score < 0.5 ? 'bad' : ''}` },
      h('p', { class: 'vc-verdict' }, `${right} din ${total} corecte`),
      h('p', {}, score >= 0.9 ? 'Foarte bine. Întrebările se îngreunează singure.' : score >= 0.7 ? 'Bine. Ce ai greșit revine mai des în seriile următoare.' : 'E greu acum, și e în regulă: ce ai greșit revine până se așază.'),
      lines.length ? h('ul', {}, lines.map((l) => h('li', {}, l))) : null,
      k && p.level < 8 ? h('p', { class: 'muted small' }, `Spre E${p.level + 1}: ${k.n} din ${NEED} răspunsuri recente, ${Math.round(k.acc * 100)}% corecte${k.ready ? ' ★' : ''}.`) : null),
    levelUp(p, () => window.dispatchEvent(new HashChangeEvent('hashchange'))),
  ].filter((x): x is HTMLElement => !!x);
}

function vKind(c: AuzCtx, kind: Kind): () => void {
  return page(c, KIND_NAME[kind], WHY[kind], (p, done) => {
    if (!kindsAt(p.level).includes(kind)) {
      return { el: h('p', { class: 'vc-tip' }, `${KIND_NAME[kind]} apare de la un nivel mai mare decât E${p.level}.`), stop: noop };
    }
    const rng = makeRng();
    const n = N_Q[kind];
    return quizEl({
      p,
      next: (i) => (i < n ? ask(kind, p.level, p.deck, rng, Date.now()) : null),
      head: (i, q) => `Întrebarea ${i + 1} din ${n}${q.key && q.kind !== 'cadente' ? ` · ${keyName(q.key)}` : ''}`,
      end: (right, total, wrong) => done(result(c, p, kind, right, total, wrong)),
    });
  });
}

function vSlabe(c: AuzCtx): () => void {
  return page(c, 'Punctele slabe', 'Aceste întrebări te ajută exact acolo unde pierzi: doar elementele pe care le-ai greșit cel mai des, amestecate.', (p, done) => {
    const rng = makeRng();
    const idsWeak = weakest(p).filter((w) => !w.id.startsWith('v:')).map((w) => w.id);
    if (!idsWeak.length) return { el: h('p', { class: 'vc-tip' }, 'Nu ai încă puncte slabe măsurate. Fă câteva serii obișnuite.'), stop: noop };
    const n = 10;
    let order: string[] = [];
    return quizEl({
      p,
      next: (i) => {
        if (i >= n) return null;
        if (!order.length) order = shuffle(idsWeak, rng);
        return build(order.pop() as string, p.level, rng);
      },
      head: (i, q) => `Întrebarea ${i + 1} din ${n} · ${KIND_NAME[q.kind]}${q.key && q.kind !== 'cadente' ? ` · ${keyName(q.key)}` : ''}`,
      end: (right, total, wrong) => done(result(c, p, 'slabe', right, total, wrong)),
    });
  });
}

function vPlasare(c: AuzCtx): () => void {
  return page(c, 'Test de plasare', 'Trei întrebări pe nivel, din ce aduce nou fiecare. Treci mai departe cu două corecte din trei. Unde te oprești, de acolo pornești.', (p, done) => {
    const rng = makeRng();
    const rights: number[] = [];
    let L = 1;
    let qs = placeQuestions(L, rng);
    let k = 0;
    let cur = 0;
    return quizEl({
      p,
      next: () => {
        if (k >= qs.length) {
          rights.push(cur);
          if (cur < 2 || L >= PLACE_CAP) return null;
          L++;
          qs = placeQuestions(L, rng);
          k = 0;
          cur = 0;
        }
        return qs[k++];
      },
      head: (_i, q) => `Etapa E${L} · întrebarea ${k} din ${qs.length}${q.key && q.kind !== 'cadente' ? ` · ${keyName(q.key)}` : ''}`,
      onAnswer: (_q, ok) => {
        if (ok) cur++;
      },
      end: () => {
        const level = placeResult(rights);
        setEarLevel(p, level);
        p.placed = true;
        logEar(p, { at: Date.now(), kind: 'plasare', score: level, n: rights.length * 3 });
        saveEar(p);
        const Lv = earLevel(level);
        done([h('div', { class: 'vc-card ok' },
          h('p', { class: 'vc-verdict' }, `Pornești la E${level}: ${Lv.name}`),
          h('p', {}, Lv.what),
          h('ul', {}, rights.map((r, i) => h('li', {}, `E${i + 1}: ${r} din 3`))),
          h('p', { class: 'muted small' }, 'Poți schimba oricând nivelul din ecranul Auzul.'))]);
      },
    });
  });
}

function vCanta(c: AuzCtx): () => void {
  const live = new Live();
  const stopMic = () => {
    const sec = live.stop();
    if (sec > 0) {
      const vp = loadVoice();
      addLoad(vp, sec);
      saveVoice(vp);
    }
  };
  const off = page(c, KIND_NAME.canta, WHY.canta, (p, done) => {
    if (todayHealth(loadVoice()) === 'raguseala') {
      return { el: h('div', { class: 'vc-warn' }, h('b', {}, 'Azi lași vocea să se odihnească.'), ' Ai notat răgușeală sau durere. Fă exercițiile de auz fără cântat.'), stop: noop };
    }
    const rng = makeRng();
    const n = N_Q.canta;
    const tol = Math.max(35, loadVoice().tol);
    const head = h('p', { class: 'az-prog' });
    const target = h('div', { class: 'az-sing' });
    const status = h('p', { class: 'vc-status', 'aria-live': 'polite' });
    const row = h('div', { class: 'vc-row' });
    const fb = h('div', { class: 'az-fb' });
    const next = h('div', { class: 'vc-next' });
    const root = h('div', { class: 'az-quiz' }, head, target, row, status, fb, next);
    let i = 0;
    let right = 0;
    const wrong: Wrong[] = [];
    let q: Question;
    let phase: 'idle' | 'wait' | 'done' = 'idle';
    let deadline = 0;
    const show = () => {
      if (i >= n) {
        stopMic();
        done(result(c, p, 'canta', right, n, wrong));
        return;
      }
      q = ask('canta', p.level, p.deck, rng, Date.now());
      const key = q.key as NonNullable<Question['key']>;
      phase = 'idle';
      root.dataset.target = String(q.target);
      head.textContent = `Treapta ${i + 1} din ${n} · ${keyName(key)}`;
      target.replaceChildren(h('small', {}, 'Cântă treapta'), h('b', {}, degree(q.answer[0], false).roman), h('span', {}, p.mode === 'trepte' ? degLabel(q.answer[0], key, 'fix') : degLabel(q.answer[0], key, p.mode)));
      status.textContent = 'Apasă, ascultă cadența, apoi cântă treapta pe „a” și ține-o o secundă.';
      fb.replaceChildren();
      fb.className = 'az-fb';
      next.replaceChildren();
      row.replaceChildren(btn('🎙 Cadența, apoi cânt', () => void sing(), 'btn primary'));
    };
    const decide = (sung: number) => {
      phase = 'done';
      const key = q.key as NonNullable<Question['key']>;
      const cents = sungCents(sung, q.target as number);
      const sd = sungDegree(sung, key);
      const ok = Math.abs(cents) <= tol;
      const same = sd.opt === q.answer[0];
      record(p, q, ok ? q.answer : same ? [] : [sd.opt], Date.now());
      saveEar(p);
      if (ok) right++;
      else wrong.push({ q, given: [sd.opt] });
      haptic(ok ? 12 : [30, 40, 30]);
      const want = degree(q.answer[0], false).roman;
      fb.className = `az-fb ${ok ? 'ok' : 'bad'}`;
      fb.replaceChildren(h('p', {}, ok ? `✓ Treapta ${want}, ${sign(cents)} cenți.`
        : same ? `✗ Treapta bună, dar ${cents > 0 ? 'prea sus' : 'prea jos'}: ${sign(cents)} cenți (toleranța ta e ±${tol}).`
          : `✗ Ai cântat treapta ${degree(sd.opt, false).roman} (${degLabel(sd.opt, key, 'fix')}). Se cerea ${want}.`));
      status.textContent = '';
      i++;
      row.replaceChildren(btn('🔊 Ascultă treapta', () => { live.quietUntil = performance.now() / 1000 + 1.4; playEvs([{ t: 0, midi: [q.target as number], dur: 1.1 }]); }));
      next.replaceChildren(btn(i >= n ? 'Vezi rezultatul ›' : 'Mai departe ›', show, 'btn primary'));
    };
    live.listener = (r) => {
      if (phase !== 'wait' || r.t < live.quietUntil) return;
      const sp = stablePitch(live.raw.filter((x) => x.t >= live.quietUntil), r.t);
      if (sp !== null) decide(sp);
      else if (r.t > deadline) {
        phase = 'idle';
        status.textContent = 'Nu te-am auzit clar. Apasă din nou și ține nota o secundă.';
      }
    };
    const sing = async () => {
      try {
        await live.start();
      } catch (e) {
        status.textContent = `Nu pot porni microfonul: ${(e as Error).message}.`;
        return;
      }
      const dur = playEvs(q.ctx);
      const now = performance.now() / 1000;
      live.quietUntil = now + dur + 0.2;
      deadline = live.quietUntil + 9;
      phase = 'wait';
      fb.replaceChildren();
      status.textContent = 'Ascultă cadența… apoi cântă.';
    };
    show();
    return { el: root, stop: noop };
  });
  return () => {
    off();
    stopMic();
  };
}

/** Intrarea în modul Auzul: #/auz, #/auz/<exercițiu>. */
export function renderAuz(c: AuzCtx, parts: string[]): () => void {
  const r = parts[0] ?? '';
  if (r === 'instrumente') return renderInstr(c.app, parts.slice(1));
  if (r === 'canta') return vCanta(c);
  if (r === 'slabe') return vSlabe(c);
  if (r === 'plasare') return vPlasare(c);
  if ((KINDS as string[]).includes(r)) return vKind(c, r as Kind);
  return hub(c);
}
