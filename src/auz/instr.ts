// Instrumentele orchestrei: galerie cu fotografii reale, fișa fiecărui instrument și testul „cine cântă?”.
import { h, progressBar } from '../ui/dom.ts';
import { haptic } from '../scena/ui/fx.ts';
import { mulberry32 } from '../lib/random.ts';
import { audioCtx, loadClip, newVoice, playClip } from '../audio/audio.ts';
import type { Voice } from '../audio/audio.ts';
import { FAMILY_NAME, INSTRUMENTS, QUESTIONS, STAGES, finish, freshStats, instrument, motif, nextQuestion, record } from './instr-core.ts';
import type { Family, InstrStats, Instrument, Question, StageId } from './instr-core.ts';

export const INSTR_KEY = 'solfegius.instrumente.v1';
const CLIP_GAIN = 0.6;
const FAMILIES: Family[] = ['coarde', 'lemne', 'alamuri', 'percutie'];
const noop = (): void => undefined;

export function loadInstr(): InstrStats {
  try {
    const raw = localStorage.getItem(INSTR_KEY);
    return raw ? { ...freshStats(), ...(JSON.parse(raw) as Partial<InstrStats>), v: 1 } : freshStats();
  } catch {
    return freshStats();
  }
}

function saveInstr(s: InstrStats): void {
  try {
    localStorage.setItem(INSTR_KEY, JSON.stringify(s));
  } catch {
    /* stocare plină */
  }
}

export function clearInstr(): void {
  localStorage.removeItem(INSTR_KEY);
}

const photo = (i: Instrument, cls = ''): HTMLImageElement =>
  h('img', { class: `ig-img ${cls}`.trim(), src: `instrumente/${i.id}.webp`, alt: '', width: 480, height: 480, loading: 'lazy', decoding: 'async' });

interface Credit {
  author: string;
  licence: string;
  page: string;
}
let credits: Promise<Record<string, Credit>> | null = null;

/** Autorul și licența fiecărei fotografii, din manifestul scris odată cu ele. */
function photoCredits(): Promise<Record<string, Credit>> {
  credits ??= fetch('instrumente/index.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((m: { instruments: { id: string; photo?: Credit }[] }) => Object.fromEntries(m.instruments.filter((x) => x.photo).map((x) => [x.id, x.photo as Credit])))
    .catch(() => {
      credits = null;
      return {};
    });
  return credits;
}

/** Redarea: o singură voce odată; o cerere nouă o oprește pe cea veche, chiar dacă aceea încă se încărca. */
function player() {
  let voice: Voice | null = null;
  let token = 0;
  const bufs = (i: Instrument) => Promise.all([1, 2, 3].map((k) => loadClip(`instrumente/${i.id}-${k}.mp3`)));
  const start = async (i: Instrument, notes: { k: number; at: number; cut: number | null }[]): Promise<boolean> => {
    const mine = ++token;
    voice?.stop();
    voice = null;
    let b: AudioBuffer[];
    try {
      b = await bufs(i);
    } catch {
      return false;
    }
    if (mine !== token) return true;
    const v = newVoice();
    voice = v;
    const t = audioCtx().currentTime + 0.06;
    for (const n of notes) playClip(b[n.k], t + n.at, v.out, CLIP_GAIN, n.cut);
    return true;
  };
  return {
    motif: (i: Instrument, order: number[]) => start(i, motif(i, order).notes),
    note: (i: Instrument, k: number) => start(i, [{ k, at: 0, cut: null }]),
    preload: (i: Instrument) => void bufs(i).catch(noop),
    stop() {
      token++;
      voice?.stop();
      voice = null;
    },
  };
}

const LOAD_FAIL = 'Sunetul nu s-a putut încărca. Verifică internetul și apasă din nou.';

// ───────── galeria ─────────

function hub(app: HTMLElement): () => void {
  const s = loadInstr();
  app.replaceChildren(
    h('a', { href: '#/auz', class: 'back' }, '← Auzul'),
    h('h1', { class: 'display' }, 'Instrumentele orchestrei'),
    h('p', { class: 'muted' }, 'Din fosă, instrumentele îți dau nota, intrarea și culoarea. Dacă le recunoști după sunet, știi pe cine să asculți.'),
    h('h2', { class: 'vc-h2' }, 'Cine cântă?'),
    h('ol', { class: 'vc-list' }, STAGES.map((st) => {
      const best = s.best[st.id];
      return h('li', {}, h('a', { class: 'vc-item', href: `#/auz/instrumente/${st.id}`, 'data-stage': st.id },
        h('span', { class: 'lt' }, h('strong', {}, st.name), h('small', { class: 'muted' }, st.what)),
        h('span', { class: 'badge' }, best === undefined ? '›' : best === 1 ? '★' : `${Math.round(best * 100)}%`)));
    })),
    h('h2', { class: 'vc-h2' }, 'Galeria'),
    h('p', { class: 'muted small' }, 'Atinge un instrument ca să îl vezi de aproape și să îl asculți pe registre.'),
    ...FAMILIES.flatMap((f) => [
      h('h3', { class: 'ig-fam' }, FAMILY_NAME[f]),
      h('div', { class: 'ig-grid' }, INSTRUMENTS.filter((i) => i.family === f).map((i) =>
        h('a', { class: 'ig-tile', href: `#/auz/instrumente/vezi/${i.id}`, 'data-id': i.id }, photo(i), h('span', {}, i.name)))),
    ]),
    h('p', { class: 'muted small credits' }, 'Fotografii reale de pe Wikimedia Commons, sunete reale din VSCO 2 Community Edition (Versilian Studios, CC0). Autorul și licența fiecărei fotografii sunt în fișa instrumentului.'),
  );
  return noop;
}

// ───────── fișa unui instrument ─────────

function detail(app: HTMLElement, i: Instrument): () => void {
  const p = player();
  const fb = h('p', { class: 'muted small ig-fb', 'aria-live': 'polite' }, '\u00a0');
  const run = (job: Promise<boolean>) => void job.then((ok) => {
    fb.textContent = ok ? '\u00a0' : LOAD_FAIL;
  });
  const credit = h('p', { class: 'muted small ig-credit' }, 'Sunet: VSCO 2 Community Edition, CC0.');
  void photoCredits().then((c) => {
    const x = c[i.id];
    if (!x) return;
    credit.replaceChildren('Foto: ', h('a', { class: 'link', href: x.page, target: '_blank', rel: 'noopener' }, x.author.replace(/^(Creator|User):/, '')), `, ${x.licence}, decupată și micșorată. Sunet: VSCO 2 Community Edition, CC0.`);
  });
  const labels = i.labels ?? ['Grav', 'Mediu', 'Acut'];
  app.replaceChildren(
    h('a', { href: '#/auz/instrumente', class: 'back' }, '← Instrumente'),
    h('div', { class: 'ig-hero' }, photo(i, 'big')),
    h('span', { class: 'kind' }, FAMILY_NAME[i.family]),
    h('h1', { class: 'ex-title' }, i.name),
    h('div', { class: 'vc-row ig-play' },
      h('button', { class: 'btn primary', 'data-play': 'motiv', onclick: () => run(p.motif(i, [0, 1, 2])) }, '▶ Ascultă'),
      ...labels.map((l, k) => h('button', { class: 'btn ghost', 'data-play': String(k), onclick: () => run(p.note(i, k)) }, l))),
    fb,
    h('div', { class: 'vc-card' },
      h('h3', {}, 'Cum îl recunoști'), h('p', {}, i.hear),
      h('h3', {}, 'Unde îl întâlnești'), h('p', {}, i.opera),
      i.note ? h('p', { class: 'muted small' }, i.note) : null),
    credit,
  );
  p.preload(i);
  return () => p.stop();
}

// ───────── testul ─────────

function quiz(app: HTMLElement, stage: StageId): () => void {
  const st = STAGES.find((x) => x.id === stage) ?? STAGES[0];
  const s = loadInstr();
  const seed = Number(localStorage.getItem('solfegius.auz.seed'));
  const rnd = seed ? mulberry32(seed) : Math.random;
  const p = player();
  const box = h('div', { class: 'iq' });
  const wrong: { target: Instrument; answer: Instrument }[] = [];
  let n = 0;
  let right = 0;
  let prev: string | undefined;

  const result = () => {
    p.stop();
    finish(s, st.id, right, QUESTIONS);
    saveInstr(s);
    box.replaceChildren(
      h('div', { class: 'result' }, h('div', { class: 'score' }, `${right} / ${QUESTIONS}`), h('p', {}, right === QUESTIONS ? 'Toate recunoscute.' : right >= QUESTIONS * 0.75 ? 'Aproape toate.' : 'Mai ascultă-le în galerie, apoi reia.')),
      wrong.length
        ? h('div', { class: 'vc-card' }, h('h3', {}, 'Ce ai confundat'), h('ul', { class: 'iq-wrong' }, wrong.map((w) =>
          h('li', {}, h('a', { class: 'link', href: `#/auz/instrumente/vezi/${w.target.id}` }, w.target.name), ` luat drept ${w.answer.name.toLowerCase()}`))))
        : '',
      h('div', { class: 'vc-row' },
        h('button', { class: 'btn primary', onclick: () => { n = 0; right = 0; wrong.length = 0; ask(); } }, '↻ Încă o serie'),
        h('a', { class: 'btn ghost', href: '#/auz/instrumente' }, 'Galeria')),
    );
  };

  const ask = () => {
    const q: Question = nextQuestion(st.id, s, rnd, prev);
    prev = q.target;
    const target = instrument(q.target) as Instrument;
    let answered = false;
    const fb = h('div', { class: 'az-fb', 'aria-live': 'polite' });
    const hear = () => void p.motif(target, q.order).then((ok) => {
      if (!ok && !answered) fb.replaceChildren(h('p', {}, LOAD_FAIL));
    });
    const next = h('button', { class: 'btn primary iq-next', hidden: true, onclick: () => { n++; if (n >= QUESTIONS) result(); else ask(); } }, n + 1 >= QUESTIONS ? 'Vezi rezultatul ›' : 'Următorul ›');
    const cards = q.options.map((id) => {
      const i = instrument(id) as Instrument;
      return h('button', { class: 'iq-card', 'data-id': id, onclick: () => answer(i) }, photo(i), h('span', {}, i.name));
    });
    const answer = (i: Instrument) => {
      if (answered) return;
      answered = true;
      const good = record(s, target.id, i.id);
      saveInstr(s);
      haptic(good ? 12 : [30, 40, 30]);
      if (good) right++;
      else wrong.push({ target, answer: i });
      cards.forEach((c) => {
        c.disabled = true;
        if (c.dataset.id === target.id) c.classList.add('ok');
        else if (c.dataset.id === i.id) c.classList.add('bad');
      });
      fb.className = `az-fb ${good ? 'ok' : 'bad'}`;
      fb.replaceChildren(h('p', {}, good ? `Da, ${target.name.toLowerCase()}.` : `Era ${target.name.toLowerCase()}, nu ${i.name.toLowerCase()}.`), h('small', { class: 'muted' }, target.hear));
      if (!good) hear();
      next.hidden = false;
    };
    box.replaceChildren(
      h('div', { class: 'ex-head' }, h('span', { class: 'muted' }, `${n + 1} / ${QUESTIONS}`), progressBar(n / QUESTIONS)),
      h('div', { class: 'vc-row' }, h('button', { class: 'btn ghost iq-again', onclick: hear }, '▶ Ascultă din nou')),
      h('div', { class: 'iq-grid', 'data-answer': q.target }, cards),
      fb,
      next,
    );
    hear();
  };

  box.append(
    h('p', { class: 'vc-why' }, `${st.what} Auzi trei note și alegi instrumentul. ${QUESTIONS} întrebări; cele pe care le greșești revin mai des.`),
    h('button', { class: 'btn primary big', onclick: ask }, '▶ Ascultă primul instrument'),
  );
  app.replaceChildren(h('a', { href: '#/auz/instrumente', class: 'back' }, '← Instrumente'), h('h1', { class: 'ex-title' }, st.name), box);
  return () => p.stop();
}

/** #/auz/instrumente, #/auz/instrumente/vezi/<id>, #/auz/instrumente/<etapă>. */
export function renderInstr(app: HTMLElement, parts: string[]): () => void {
  const r = parts[0] ?? '';
  if (r === 'vezi') {
    const i = instrument(parts[1] ?? '');
    return i ? detail(app, i) : hub(app);
  }
  if (STAGES.some((x) => x.id === r)) return quiz(app, r as StageId);
  return hub(app);
}

/** Cartonașul din tabul Auz. */
export function instrCard(): HTMLElement {
  const s = loadInstr();
  const seen = Object.values(s.seen).reduce((a, x) => a + x.n, 0);
  const ok = Object.values(s.seen).reduce((a, x) => a + x.ok, 0);
  return h('a', { class: 'vc-card ig-card', href: '#/auz/instrumente' },
    h('span', { class: 'ig-strip', 'aria-hidden': 'true' }, ['vioara', 'oboi', 'corn', 'timpani'].map((id) => photo(instrument(id) as Instrument))),
    h('span', { class: 'lt' }, h('strong', {}, 'Cine cântă?'), h('small', { class: 'muted' }, seen ? `${Math.round((ok / seen) * 100)}% recunoscute din ${seen}` : '13 instrumente, cu fotografii și sunete reale')),
    h('span', { class: 'badge' }, '›'));
}
