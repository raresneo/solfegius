// „Începe aici”: exercițiile ghidate. Pe fiecare pas: ilustrația, instrucțiunea mare (citită și cu voce), timpul numărat.
// Pasul trece singur când se termină timpul; poți face pauză, te poți întoarce sau poți trece mai departe.
import { h } from '../../ui/dom.ts';
import { icon } from '../../ui/icons.ts';
import { markPracticed, recordBest } from '../../ui/store.ts';
import { exById } from '../catalog.ts';
import { selfScore } from '../plan.ts';
import { GUIDED, guideKey, guidedById, totalSec } from '../guided.ts';
import type { Guided } from '../guided.ts';
import { art } from './art.ts';
import { Session, doTool, summary } from './gdo.ts';
import type { DoTool } from './gdo.ts';
import { blip, haptic, replay, toast } from './fx.ts';
import { cls, fmt, keepAwake, ring, softBell, startMetronome } from './kit.ts';
import type { Metro } from './kit.ts';
import { nn, seg } from './modes.ts';
import { scResult } from './views.ts';
import type { ScenaCtx } from './views.ts';
import { recordedVoice, roVoice, setVoice, speak, voiceAvailable, voiceOn, warmVoices } from './voice.ts';

const noop = (): void => undefined;
const minutes = (g: Guided): number => Math.max(1, Math.round(totalSec(g) / 60));
const voiceLabel = (): string => (voiceOn() ? 'Voce: pornită' : 'Voce: oprită');

/** Ce voce citește instrucțiunile. Se actualizează după ce se încarcă lista clipurilor înregistrate. */
function voiceNote(): HTMLElement {
  const p = h('p', { class: 'muted small g-voice-note' });
  const paint = () => {
    const rec = recordedVoice();
    if (rec && voiceOn()) p.textContent = `🎙 Vocea: ${rec}. Ascultă instrucțiunea, apoi fă.`;
    else if (!voiceAvailable()) p.textContent = 'Browserul nu poate citi cu voce: urmezi textul mare și semnalul sonor.';
    else if (!roVoice() && !voiceOn()) {
      p.textContent = 'Nu găsesc încă o voce în română pe dispozitiv, așa că urmezi textul și semnalul sonor. Pe iPhone o adaugi din Setări › Accesibilitate › Conținut vorbit › Voci › Română.';
    } else p.textContent = '';
    p.hidden = !p.textContent;
  };
  paint();
  void warmVoices().then(paint);
  return p;
}

/** Lista exercițiilor ghidate: întâi cele din carte, apoi cele din cercetarea care o completează. */
export function viewGuides(c: ScenaCtx): void {
  warmVoices();
  c.app.replaceChildren(...nn(
    h('a', { href: '#/scena', class: 'back' }, '← Scena'),
    h('h1', { class: 'display' }, 'Începe aici'),
    h('p', { class: 'muted' }, `${GUIDED.filter((g) => g.ex).length} exerciții din carte și ${GUIDED.filter((g) => g.src).length} din cercetarea care o completează, pas cu pas. Vezi în poză ce faci, auzi instrucțiunea și ai timpul numărat. Fă-le în ordine, câte unul pe zi.`),
    voiceNote(),
    h('ol', { class: 'g-list' }, GUIDED.flatMap((g, i) => {
      const best = c.state.best[guideKey(g.id)];
      const head = g.src && !GUIDED[i - 1]?.src
        ? [h('li', { class: 'g-sec' }, h('p', { class: 'eyebrow' }, 'Din cercetare'), h('small', { class: 'muted' }, 'Ce completează cartea pentru artistul liric: trac, memorare, muzică, prezență, ieșirea din rol.'))]
        : [];
      return [...head, h('li', { style: `--i:${i}` }, h('a', { class: 'g-row', href: `#/scena/ghid/${g.id}` },
        h('div', { class: 'g-thumb' }, art(g.steps[0].art, undefined, g.steps[0].pic)),
        h('div', { class: 'lt' }, h('strong', {}, `${i + 1}. ${g.title}`), h('small', { class: 'muted' }, `~${minutes(g)} min · ${g.steps.length} pași`),
          h('small', { class: 'g-row-help' }, `Te ajută ${g.helps[0].replace(/;$/, '')}`)),
        best !== undefined ? h('span', { class: cls('badge', best >= 0.7 && 'done') }, `${Math.round(best * 100)}%`) : h('span', { class: 'badge' }, 'nou')))];
    })),
  ));
}

/** Un exercițiu ghidat: prezentarea, pașii unul câte unul, apoi „cum a mers”. */
export function viewGuide(c: ScenaCtx, id: string): () => void {
  const g = guidedById(id);
  if (!g) {
    viewGuides(c);
    return noop;
  }
  warmVoices();
  let stopAll: () => void = noop;
  let ses = new Session(g.id);
  const fresh = () => {
    ses = new Session(g.id);
    run(0);
  };

  const intro = () => {
    stopAll();
    stopAll = noop;
    const book = g.ex ? exById(g.ex) : undefined;
    c.app.replaceChildren(...nn(
      h('a', { href: '#/scena/ghid', class: 'back' }, '← Începe aici'),
      h('h1', { class: 'ex-title' }, g.title),
      h('div', { class: 'g-hero' }, art(g.steps[0].art, g.steps[0].bpm, g.steps[0].pic)),
      h('div', { class: 'g-helps' },
        h('p', { class: 'eyebrow' }, 'Acest exercițiu te ajută'),
        h('ul', {}, g.helps.map((x) => h('li', {}, x)))),
      h('div', { class: 'st-goal' },
        h('p', { class: 'eyebrow' }, 'De ce'),
        h('p', { class: 'st-sum' }, g.why),
        h('div', { class: 'st-meta' },
          h('span', {}, icon('timer'), `~${minutes(g)} min`),
          h('span', {}, `${g.steps.length} pași`),
          book ? h('span', {}, `pag. ${book.page}`) : null,
          g.src ? h('span', {}, 'din cercetare') : null)),
      h('div', { class: 'g-learn' },
        h('p', {}, h('b', {}, '🎯 Ce antrenezi'), g.skill),
        h('p', {}, h('b', {}, '🎭 Pe scenă'), g.stage),
        h('p', {}, h('b', {}, '✅ Semn că a mers'), g.sign)),
      h('div', { class: 'st-hint' }, icon('list'), h('span', {}, h('b', {}, 'Ai nevoie de: '), g.need)),
      h('div', { class: 'g-avoid' }, h('b', {}, 'Atenție: '), g.avoid),
      h('details', { class: 'g-preview' },
        h('summary', {}, `Vezi toți cei ${g.steps.length} pași`),
        h('ol', {}, g.steps.map((s) => h('li', {},
          h('span', {}, s.say),
          h('small', { class: 'g-li-why' }, h('b', {}, 'De ce: '), s.why),
          h('small', { class: 'muted' }, s.sec ? fmt(s.sec) : 'fără timp, cât ai nevoie'))))),
      voiceNote(),
      h('div', { class: 'g-go' }, h('button', { class: 'btn primary big block', onclick: () => fresh() }, icon('play'), 'Începe ghidat')),
      book ? h('p', { class: 'small' }, h('a', { class: 'link', href: `#/scena/ex/${book.id}` }, `Exercițiul din carte: ${book.title} ›`)) : null,
      g.src ? h('p', { class: 'small muted g-src' }, 'Sursa: ', g.src, '. Vezi docs/CERCETARE.md.') : null,
    ));
  };

  const run = (i: number) => {
    stopAll();
    stopAll = noop;
    if (i >= g.steps.length) {
      reflect();
      return;
    }
    window.scrollTo(0, 0);
    const s = g.steps[i];
    let left = s.sec;
    let end = 0;
    let timer = 0;
    let paused = false;
    let running = false;
    let lastTick = -1;
    let metro: Metro | null = null;
    let release: () => void = noop;
    let cancelSpeak: () => void = noop;
    const r = ring();
    const tool: DoTool | null = s.do ? doTool(s.do, ses) : null;
    const status = h('small', { class: 'g-status' });
    const pauseBtn = h('button', { class: 'btn ghost', onclick: () => togglePause() }, '❚❚ Pauză');
    const nextBtn = h('button', { class: 'btn primary big', onclick: () => run(i + 1) }, s.sec ? 'Următorul ›' : 'Gata, mai departe ›');
    const backBtn = h('button', { class: 'btn ghost', disabled: i === 0, onclick: () => run(i - 1) }, '‹ Înapoi');
    const again = h('button', { class: 'btn ghost', onclick: () => {
      cancelSpeak();
      cancelSpeak = speak(s.say, noop);
    } }, '↻ Ascultă din nou');
    const voiceBtn = h('button', { class: 'btn ghost small', onclick: () => {
      setVoice(!voiceOn());
      voiceBtn.textContent = voiceLabel();
      again.hidden = !voiceOn();
      if (!voiceOn()) cancelSpeak();
    } }, voiceLabel());
    again.hidden = !voiceOn();
    const paint = () => {
      if (s.sec) r.set(left / s.sec, fmt(left));
    };
    const metroOn = () => {
      if (s.bpm && !metro) metro = startMetronome([{ bpm: s.bpm, beats: 4, sub: 1 }]);
    };
    const metroOff = () => {
      metro?.stop();
      metro = null;
    };
    const startTimer = () => {
      if (!s.sec) {
        status.textContent = 'Fă pasul în ritmul tău, apoi apasă mai departe.';
        replay(nextBtn, 'go');
        return;
      }
      running = true;
      status.textContent = 'Acum fă.';
      end = performance.now() + left * 1000;
      release = keepAwake();
      metroOn();
      timer = window.setInterval(() => {
        if (paused) return;
        left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
        if (left <= 3 && left > 0 && left !== lastTick) {
          lastTick = left;
          blip(660, 0.05, 0.05);
          replay(r.el, 'tick');
        }
        paint();
        if (left <= 0) {
          clearInterval(timer);
          timer = 0;
          softBell();
          haptic(30);
          if (i + 1 < g.steps.length) toast(`Pasul ${i + 1} gata ✓`, 'ok');
          run(i + 1);
        }
      }, 250);
    };
    const togglePause = () => {
      paused = !paused;
      pauseBtn.textContent = paused ? '▶ Continuă' : '❚❚ Pauză';
      wrap.classList.toggle('paused', paused);
      if (paused) {
        cancelSpeak();
        metroOff();
        status.textContent = 'Pauză.';
        return;
      }
      if (!running) {
        startTimer();
        return;
      }
      end = performance.now() + left * 1000;
      metroOn();
      status.textContent = 'Acum fă.';
    };
    stopAll = () => {
      clearInterval(timer);
      release();
      cancelSpeak();
      metroOff();
      tool?.stop();
    };
    const wrap = h('div', { class: 'g-player enter' },
      h('div', { class: cls('g-art-wrap', s.art === 'dot' && 'dark') }, art(s.art, s.bpm, s.pic)),
      h('p', { class: 'g-say' }, s.say),
      h('p', { class: 'g-why' }, h('b', {}, 'De ce: '), s.why),
      s.tip ? h('p', { class: 'g-tip' }, s.tip) : null,
      tool ? tool.el : null,
      status,
      s.sec ? r.el : h('p', { class: 'g-free' }, 'Fără timp: apasă când ai terminat.'),
      h('div', { class: 'g-controls' }, backBtn, s.sec ? pauseBtn : null, nextBtn),
      h('div', { class: 'g-controls' }, again));
    c.app.replaceChildren(
      h('div', { class: 'g-top' },
        h('a', { href: `#/scena/ghid/${g.id}`, class: 'back', onclick: (e: Event) => {
          e.preventDefault();
          intro();
        } }, `← ${g.title}`),
        voiceBtn),
      h('div', { class: 'g-dots' }, g.steps.map((_, k) => h('i', { class: cls(k < i && 'done', k === i && 'on') }))),
      h('p', { class: 'eyebrow g-step' }, `Pasul ${i + 1} din ${g.steps.length}`),
      wrap,
    );
    paint();
    status.textContent = voiceOn() ? 'Ascultă instrucțiunea…' : 'Citește, apoi fă.';
    cancelSpeak = speak(s.say, () => {
      if (!paused) startTimer();
    });
  };

  const reflect = () => {
    const measured = summary(ses);
    const ans: (number | null)[] = g.ask.map(() => null);
    const done = h('button', { class: 'btn primary big block', disabled: true, onclick: () => finish() }, 'Vezi rezultatul');
    const cards = g.ask.map((q, k) => {
      const card = h('div', { class: 'chk' }, h('p', {}, q));
      card.append(seg(['Da', 'Parțial', 'Nu'], -1, (j) => {
        ans[k] = [1, 0.5, 0][j];
        card.className = cls('chk', ['a-yes', 'a-mid', 'a-no'][j]);
        replay(card, 'answered');
        haptic(12);
        const n = ans.filter((a) => a !== null).length;
        done.disabled = n < g.ask.length;
        done.classList.toggle('ready', n === g.ask.length);
      }));
      return card;
    });
    const finish = () => {
      ses.commit();
      const score = selfScore(ans);
      recordBest(c.state, guideKey(g.id), score);
      markPracticed(c.state);
      c.save();
      c.st.seen[`G-${g.id}`] = Date.now();
      c.saveSt();
      const next = GUIDED[GUIDED.indexOf(g) + 1];
      c.app.replaceChildren(
        h('h1', { class: 'ex-title' }, g.title),
        scResult(c, score, `Ai făcut toți cei ${g.steps.length} pași.`, [
          h('button', { class: 'btn', onclick: () => fresh() }, '↻ Încă o dată'),
          next ? h('a', { class: 'btn primary', href: `#/scena/ghid/${next.id}` }, `Următorul: ${next.title} ›`) : h('a', { class: 'btn primary', href: '#/scena/ghid' }, 'Toate exercițiile ghidate'),
        ]),
      );
    };
    c.app.replaceChildren(
      h('div', { class: 'g-dots' }, g.steps.map(() => h('i', { class: 'done' }))),
      h('h1', { class: 'ex-title' }, 'Cum a mers?'),
      h('div', { class: 'g-art-wrap' }, art('write')),
      h('div', { class: 'g-learn' }, h('p', {}, h('b', {}, '✅ Semn că a mers'), g.sign)),
      ...nn(measured.length ? h('div', { class: 'g-sum' }, h('p', { class: 'eyebrow' }, 'Ce ai notat azi'), h('ul', {}, measured.map((x) => h('li', {}, x)))) : null),
      h('div', { class: 'st-check' }, h('p', { class: 'muted small' }, 'Răspunde sincer: scorul e pentru tine.'), ...cards, done),
    );
    toast('Toți pașii făcuți ✓', 'ok');
    haptic([40, 40, 40]);
  };

  intro();
  return () => stopAll();
}
