// Citire de note: vezi nota pe portativ, alegi numele sau atingi clapa ei.
import type { Exercise } from '../../data/curriculum.ts';
import type { Runner } from './types.ts';
import { h, progressBar, staffBox } from '../dom.ts';
import { renderStaff } from '../../lib/staff.ts';
import { parseNote, roName, RO_NAMES } from '../../lib/theory.ts';
import type { MNote } from '../../lib/notation.ts';
import { weightedPick } from '../../lib/random.ts';
import { review, weightFor } from '../../lib/srs.ts';
import { playNote } from '../../audio/audio.ts';
import { answerMode, keyboard, modeSwitch } from '../keyboard.ts';
import type { Keyboard } from '../keyboard.ts';
import { keyboardRange } from '../../lib/keys.ts';

export function wholeNote(pitch: string): MNote {
  return { pitch, dur: 4, type: 'w', dotted: false, tie: false, measure: 0, beat: 0 };
}

export const runNotes: Runner<Extract<Exercise, { kind: 'notes' }>> = (root, ex, ctx) => {
  const total = ex.count ?? 10;
  let i = 0;
  let ok = 0;
  let prev = '';
  let timer = 0;
  let echo = 0;
  let kb: Keyboard | null = null;
  const box = h('div', { class: 'ex ex-notes' });
  root.append(box);
  const [kFrom, kTo] = keyboardRange(ex.pool.map((p) => parseNote(p).midi));

  const next = () => {
    if (i >= total) {
      ctx.finish(ok / total, `${ok} din ${total} note citite corect`);
      return;
    }
    const now = Date.now();
    const weights = ex.pool.map((p) => weightFor(ctx.state.srs[`note:${p}`], now) * (p === prev ? 0.1 : 1));
    const target = weightedPick(ex.pool, weights, Math.random);
    prev = target;
    const correctIdx = parseNote(target).letterIndex;
    const targetMidi = parseNote(target).midi;
    const fb = h('p', { class: 'feedback', 'aria-live': 'polite' }, '\u00a0');
    let answered = false;
    const hear = () => {
      try {
        playNote(target, 0.7);
      } catch {
        /* fără audio */
      }
    };
    /** `heard`: nota corectă tocmai a sunat sub deget, nu o mai cântăm încă o dată */
    const settle = (good: boolean, heard: boolean) => {
      answered = true;
      if (good) ok++;
      fb.textContent = good ? 'Corect!' : `Era ${roName(target)}.`;
      if (!heard) hear();
      ctx.state.srs[`note:${target}`] = review(ctx.state.srs[`note:${target}`], good, Date.now());
      ctx.save();
      i++;
      timer = window.setTimeout(next, good ? 700 : 1500);
    };
    const buttons = RO_NAMES.map((name, li) =>
      h('button', { class: 'choice', 'data-note': name, onclick: () => answer(li) }, name),
    );
    const answer = (li: number) => {
      if (answered) return;
      const good = li === correctIdx;
      buttons[li].classList.add(good ? 'ok' : 'bad');
      if (!good) buttons[correctIdx].classList.add('ok');
      settle(good, false);
    };
    const keys = (): HTMLElement => {
      const k = keyboard({
        from: kFrom,
        to: kTo,
        onKey: (midi) => {
          if (answered) return;
          const good = midi === targetMidi;
          k.mark(midi, good ? 'ok' : 'bad');
          if (!good) {
            k.mark(targetMidi, 'ok');
            // întâi se aude clapa greșită, apoi cea bună: diferența se ține minte cu urechea
            echo = window.setTimeout(hear, 450);
          }
          settle(good, true);
        },
      });
      kb = k;
      return k.el;
    };
    const draw = () => {
      kb?.dispose();
      kb = null;
      const byKeys = answerMode() === 'clape';
      box.replaceChildren(
        h('div', { class: 'ex-head' }, h('span', { class: 'muted' }, `${i + 1} / ${total}`), progressBar(i / total)),
        staffBox(renderStaff({ notes: [wholeNote(target)], time: null, width: 150, noFinalBar: true, scale: 1.8 }).svg, 'big'),
        modeSwitch(() => {
          if (!answered) draw();
        }),
        byKeys ? keys() : h('div', { class: 'choices seven' }, buttons),
        fb,
      );
    };
    draw();
  };
  next();
  return () => {
    clearTimeout(timer);
    clearTimeout(echo);
    kb?.dispose();
  };
};
