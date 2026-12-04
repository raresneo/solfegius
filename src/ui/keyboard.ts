// Claviatura de pe ecran: clape care sună când le atingi și se aprind când cântă pianul.
import { h } from './dom.ts';
import { keySpots, whiteCount } from '../lib/keys.ts';
import { newVoice, tone } from '../audio/audio.ts';
import type { Voice } from '../audio/audio.ts';

export type KeyMark = 'on' | 'ok' | 'bad';
const MARKS: KeyMark[] = ['on', 'ok', 'bad'];
const DO_NAMES = ['Do', '', 'Re', '', 'Mi', 'Fa', '', 'Sol', '', 'La', '', 'Si'];

export interface KeyboardOptions {
  /** prima și ultima clapă albă (MIDI); vezi keyboardRange */
  from: number;
  to: number;
  /** atingerea unei clape; fără el claviatura doar arată */
  onKey?: (midi: number) => void;
  /** clapa sună la atingere (implicit da, dacă are onKey) */
  sound?: boolean;
  /** numele notei pe fiecare clapă albă; implicit doar pe Do */
  names?: 'do' | 'all' | 'none';
  /** doar clapele astea răspund; restul sunt stinse */
  only?: number[];
}

export interface Keyboard {
  el: HTMLElement;
  mark(midi: number, kind: KeyMark | null): void;
  /** aprinde o clapă un timp, apoi o stinge */
  flash(midi: number, kind: KeyMark, ms: number): void;
  clear(): void;
  /** de dat lui watchVoice: aprinde clapele exact când se aud; `skip` ascunde notele care ar trăda răspunsul */
  follow(c: BaseAudioContext, skip?: (midi: number, start: number) => boolean): (midi: number, start: number, dur: number) => void;
  dispose(): void;
}

const MODE_KEY = 'solfegius.raspuns';
export type AnswerMode = 'nume' | 'clape';

/** Cum răspunde utilizatorul la citire și dicteu: pe butoane cu nume sau pe clape. Se ține minte. */
export function answerMode(): AnswerMode {
  try {
    return localStorage.getItem(MODE_KEY) === 'clape' ? 'clape' : 'nume';
  } catch {
    return 'nume';
  }
}

export function modeSwitch(onChange: (m: AnswerMode) => void): HTMLElement {
  const mk = (m: AnswerMode, label: string) =>
    h('button', {
      class: `seg-b${answerMode() === m ? ' on' : ''}`,
      'data-mode': m,
      'aria-pressed': answerMode() === m ? 'true' : 'false',
      onclick: () => {
        if (answerMode() === m) return;
        try {
          localStorage.setItem(MODE_KEY, m);
        } catch {
          /* fără stocare: rămâne doar pe ecranul ăsta */
        }
        onChange(m);
      },
    }, label);
  return h('div', { class: 'seg kb-mode', role: 'group', 'aria-label': 'Cum răspunzi' }, mk('nume', 'Nume'), mk('clape', 'Clape'));
}

export function keyboard(o: KeyboardOptions): Keyboard {
  const spots = keySpots(o.from, o.to);
  const n = whiteCount(spots);
  const names = o.names ?? 'do';
  const only = o.only ? new Set(o.only) : null;
  const live = !!o.onKey;
  const keys = new Map<number, HTMLElement>();
  const timers = new Set<number>();
  let voice: Voice | null = null;

  const press = (midi: number, el: HTMLElement) => {
    if (!live || (only && !only.has(midi))) return;
    el.classList.add('down');
    const t = window.setTimeout(() => {
      timers.delete(t);
      el.classList.remove('down');
    }, 160);
    timers.add(t);
    if (o.sound !== false) {
      try {
        voice?.stop();
        voice = newVoice();
        tone(midi, voice.out.context.currentTime + 0.01, 0.9, voice.out);
      } catch {
        /* fără audio */
      }
    }
    o.onKey?.(midi);
  };

  const rail = h('div', { class: 'kb-keys' });
  rail.style.setProperty('--n', String(n));
  for (const k of spots) {
    const pc = ((k.midi % 12) + 12) % 12;
    const label = k.black ? '' : names === 'all' || (names === 'do' && pc === 0) ? DO_NAMES[pc] : '';
    const off = !!only && !only.has(k.midi);
    const el = h(
      live && !off ? 'button' : 'div',
      {
        class: `kb-k ${k.black ? 'kb-b' : 'kb-w'}${off && live ? ' off' : ''}`,
        'data-midi': k.midi,
        'aria-label': live && !off ? `clapa ${DO_NAMES[pc] || 'neagră'}` : null,
        onpointerdown: (e: Event) => {
          e.preventDefault();
          press(k.midi, e.currentTarget as HTMLElement);
        },
        onkeydown: (e: Event) => {
          const key = (e as KeyboardEvent).key;
          if (key === 'Enter' || key === ' ') {
            e.preventDefault();
            press(k.midi, e.currentTarget as HTMLElement);
          }
        },
      },
      label ? h('span', {}, label) : null,
    );
    if (k.black) el.style.left = `${(k.at / n) * 100}%`;
    keys.set(k.midi, el);
    rail.append(el);
  }
  const el = h('div', { class: `kb${live ? ' live' : ''}`, role: 'group', 'aria-label': 'claviatură' }, h('div', { class: 'kb-felt', 'aria-hidden': 'true' }), h('div', { class: 'kb-scroll' }, rail));

  const mark = (midi: number, kind: KeyMark | null) => {
    const k = keys.get(midi);
    if (!k) return;
    k.classList.remove(...MARKS);
    if (kind) k.classList.add(kind);
  };
  const later = (fn: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      timers.delete(t);
      fn();
    }, Math.max(0, ms));
    timers.add(t);
  };
  const flash = (midi: number, kind: KeyMark, ms: number) => {
    mark(midi, kind);
    later(() => keys.get(midi)?.classList.remove(kind), ms);
  };
  const stopTimers = () => {
    timers.forEach((t) => clearTimeout(t));
    timers.clear();
  };
  return {
    el,
    mark,
    flash,
    clear() {
      stopTimers();
      keys.forEach((k) => k.classList.remove('down', ...MARKS));
    },
    follow(c, skip) {
      return (midi, start, dur) => {
        if (skip?.(midi, start)) return;
        later(() => flash(midi, 'on', Math.max(140, dur * 1000 - 40)), (start - c.currentTime) * 1000);
      };
    },
    dispose() {
      stopTimers();
      voice?.stop();
    },
  };
}
