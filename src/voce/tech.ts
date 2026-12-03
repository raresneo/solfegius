// Exercițiile de tehnică vocală: un singur fel de ecran (asculți nota, cânți, vezi ce a măsurat aplicația),
// cu analiza diferită pentru fiecare: vibrato, sirena, atacul curat, suflul lung. Plus cardul „La ce te ajută”.
import { h } from '../ui/dom.ts';
import { playNote } from '../audio/audio.ts';
import { midiName, midiPitch, pcCents } from './analysis.ts';
import type { Raw } from './analysis.ts';
import { chart } from './live.ts';
import type { Live } from './live.ts';
import type { Runner } from './run.ts';
import type { Help } from './tehnici.ts';

/** „La ce te ajută”: deschis prima dată, strâns după ce ai făcut exercițiul măcar o dată. */
export function helpCard(x: Help, open: boolean): HTMLElement {
  const d = h('details', { class: 'vc-help' },
    h('summary', {}, 'La ce te ajută'),
    x.what ? h('p', { class: 'vc-help-what' }, x.what) : null,
    h('p', { class: 'vc-help-t' }, 'Acest exercițiu te ajută:'),
    h('ul', {}, x.helps.map((l) => h('li', {}, l))),
    h('p', {}, h('b', {}, 'Pe scenă: '), x.stage),
    h('p', {}, h('b', {}, 'Semn că a mers: '), x.sign),
    h('p', { class: 'vc-help-avoid' }, h('b', {}, 'Evită: '), x.avoid));
  d.open = open;
  return d;
}

export interface TakeResult {
  ok: boolean;
  title: string;
  lines: string[];
}

export interface Take {
  /** ce faci la această încercare */
  head: string;
  hint?: string;
  /** după atâtea secunde de la primul sunet, încercarea se oprește singură */
  max: number;
  /** atâta liniște după sunet încheie încercarea */
  quiet: number;
  analyze(raw: Raw[], t0: number, t1: number): TakeResult;
}

export interface TakeOpts {
  live: Live;
  /** nota de referință (MIDI); null = fără notă, de exemplu la sirenă */
  target: number | null;
  tol: number;
  takes: Take[];
  onDone(results: TakeResult[]): void;
  doneLabel?: string;
}

const btn = (label: string, on: () => void, cls = 'btn'): HTMLButtonElement => h('button', { class: cls, onclick: on }, label);

export function takeRunner(o: TakeOpts): Runner {
  const ch = o.target === null ? null : chart();
  const readout = h('b', { class: 'vc-live' }, '–');
  const head = h('p', { class: 'vc-target' });
  const hint = h('p', { class: 'vc-tip' });
  const status = h('p', { class: 'vc-status', 'aria-live': 'polite' });
  const out = h('div', { class: 'vc-out' });
  const next = h('div', { class: 'vc-next' });
  const stopBtn = btn('■ Gata', () => { if (phase === 'take') end(performance.now() / 1000); });
  stopBtn.hidden = true;
  const results: TakeResult[] = [];
  let k = 0;
  let phase: 'idle' | 'wait' | 'take' | 'done' = 'idle';
  let t0 = 0;
  let lastClear = 0;
  let raf = 0;
  const idle = o.target === null ? 'Apasă „Cânt” și pornește când ești gata.' : 'Ascultă nota, apoi apasă „Cânt”.';
  const paint = () => {
    const t = o.takes[k];
    head.textContent = `${k + 1} din ${o.takes.length} · ${t.head}`;
    hint.textContent = t.hint ?? '';
    hint.hidden = !t.hint;
    status.textContent = idle;
  };
  const loop = () => {
    ch?.draw(o.live.raw, phase === 'idle' ? null : o.target, o.tol, performance.now() / 1000);
    raf = requestAnimationFrame(loop);
  };
  const reset = () => {
    phase = 'idle';
    out.replaceChildren();
    next.replaceChildren();
    paint();
  };
  const end = (t: number) => {
    phase = 'done';
    stopBtn.hidden = true;
    const r = o.takes[k].analyze(o.live.raw.filter((x) => x.t >= t0 && x.t <= t), t0, t);
    results[k] = r;
    out.replaceChildren(h('div', { class: `vc-card ${r.ok ? 'ok' : 'bad'}` }, h('p', { class: 'vc-verdict' }, r.title), h('ul', {}, r.lines.map((l) => h('li', {}, l)))));
    status.textContent = '';
    next.replaceChildren(
      k + 1 < o.takes.length ? btn('Mai departe ›', () => { k++; reset(); }, 'btn primary') : btn(o.doneLabel ?? 'Vezi rezumatul ›', () => o.onDone(results), 'btn primary'),
      btn('↻ Refă', reset));
  };
  o.live.listener = (r: Raw) => {
    if (r.midi !== null) readout.textContent = midiName(Math.round(r.midi));
    if (phase === 'wait' && r.midi !== null && (o.target === null || Math.abs(pcCents(r.midi, o.target)) <= 300)) {
      phase = 'take';
      t0 = r.t;
      lastClear = r.t;
      stopBtn.hidden = false;
    } else if (phase === 'take') {
      if (r.midi !== null) lastClear = r.t;
      const el = r.t - t0;
      status.textContent = `Te aud… ${el.toFixed(1).replace('.', ',')} s`;
      if (el >= o.takes[k].max || r.t - lastClear > o.takes[k].quiet) end(r.t);
    }
  };
  const listen = () => {
    if (o.target === null) return;
    playNote(midiPitch(o.target), 1.2);
    o.live.quietUntil = performance.now() / 1000 + 1.55;
  };
  const sing = async () => {
    try {
      await o.live.start();
    } catch (e) {
      status.textContent = `Nu pot porni microfonul: ${(e as Error).message}.`;
      return;
    }
    phase = 'wait';
    out.replaceChildren();
    next.replaceChildren();
    status.textContent = 'Pornesc când te aud.';
  };
  paint();
  loop();
  return {
    el: h('div', { class: 'vc-run' }, head, hint,
      ch ? ch.el : h('div', { class: 'vc-live-box' }, h('small', {}, 'Nota de acum'), readout),
      status,
      h('div', { class: 'vc-row' }, o.target === null ? null : btn('▶ Ascultă nota', listen), btn('🎙 Cânt', () => void sing(), 'btn primary'), stopBtn),
      out, next),
    stop: () => cancelAnimationFrame(raf),
  };
}
