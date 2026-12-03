// Exercițiile antrenorului de voce, ca bucăți refolosibile: nota ținută, vocaliza, messa di voce, ambitusul.
import { h } from '../ui/dom.ts';
import { audioCtx, click, newVoice, outputLatency, playNote, tone } from '../audio/audio.ts';
import { median, messa, messaVerdict, midiName, midiPitch, noteOk, noteStats, pcCents, slots, toFrames, vibratoNote, workZone } from './analysis.ts';
import type { Messa, NoteStats, Raw, Vibrato } from './analysis.ts';
import { chart } from './live.ts';
import type { Live } from './live.ts';

export interface Runner {
  el: HTMLElement;
  stop(): void;
}

const sign = (c: number): string => (c > 0 ? `+${c}` : String(c));
/** Abaterea unei note din vocaliză: peste un semiton nu mai e „puțin fals”, e altă notă. */
const off = (c: number): string => (Math.abs(c) >= 100 ? 'altă notă' : sign(c));
const btn = (label: string, on: () => void, cls = 'btn'): HTMLButtonElement => h('button', { class: cls, onclick: on }, label);

/** Cardul unei note ținute: ce înseamnă cifrele, pe înțeles. */
export function noteCard(s: NoteStats | null, tol: number, hist: Vibrato[]): HTMLElement {
  if (!s) return h('div', { class: 'vc-card bad' }, h('p', {}, 'N-am prins destul sunet clar. Apropie telefonul, cântă pe „a” și ține nota.'));
  const ok = noteOk(s, tol);
  const lines: string[] = [];
  lines.push(Math.abs(s.center) <= tol ? `Centrul notei: ${sign(s.center)} cenți, în toleranța de ±${tol}.` : `Centrul notei: ${sign(s.center)} cenți, ${s.center > 0 ? 'prea sus' : 'prea jos'} față de ±${tol}.`);
  lines.push(`În toleranță ${Math.round(s.inTol * 100)}% din timp.`);
  if (Math.abs(s.drift) >= 5) lines.push(s.drift < 0 ? `Alunecare: cobori cu ${-s.drift} cenți pe secundă. Spre final mai mult aer, nu mai puțin.` : `Alunecare: urci cu ${s.drift} cenți pe secundă. Nu împinge nota spre final.`);
  else lines.push('Nota a rămas pe loc, fără alunecare.');
  if (s.scoop <= -25) lines.push(`Atacul vine de jos (${s.scoop} cenți). Gândește nota înainte, apoi pornește direct pe ea.`);
  else if (s.scoop >= 25) lines.push(`Atacul vine de sus (+${s.scoop} cenți). Pornește mai moale.`);
  else if (s.onset !== null) lines.push(`Atac curat: ai intrat pe notă în ${s.onset.toFixed(2)} s.`);
  lines.push(vibratoNote(s.vibrato, hist));
  return h('div', { class: `vc-card ${ok ? 'ok' : 'bad'}` }, h('p', { class: 'vc-verdict' }, ok ? '✓ Notă reușită' : 'Încă o dată'), h('ul', {}, lines.map((l) => h('li', {}, l))));
}

// ---------- Nota ținută ----------

export interface NoteOpts {
  live: Live;
  /** țintele, MIDI (octava se ignoră la notare) */
  targets: number[];
  tol: () => number;
  sustain: number;
  hist: () => Vibrato[];
  onNote?(ok: boolean, s: NoteStats | null): void;
  onDone(all: (NoteStats | null)[]): void;
  /** textul butonului de la capăt, când exercițiul e un pas dintr-un șir */
  doneLabel?: string;
}

export function noteRunner(o: NoteOpts): Runner {
  const ch = chart();
  const head = h('p', { class: 'vc-target' });
  const status = h('p', { class: 'vc-status', 'aria-live': 'polite' }, 'Ascultă nota, apoi apasă „Cânt”.');
  const out = h('div', { class: 'vc-out' });
  const next = h('div', { class: 'vc-next' });
  const all: (NoteStats | null)[] = [];
  let k = 0;
  let phase: 'idle' | 'wait' | 'take' | 'done' = 'idle';
  let t0 = 0;
  let lastClear = 0;
  let raf = 0;
  const target = () => o.targets[k];
  const paint = () => { head.textContent = `Nota ${k + 1} din ${o.targets.length}: ${midiName(target())} · ține ${o.sustain} s · ±${o.tol()} cenți`; };
  const loop = () => {
    ch.draw(o.live.raw, phase === 'idle' ? null : target(), o.tol(), performance.now() / 1000);
    raf = requestAnimationFrame(loop);
  };
  const finish = (t: number) => {
    phase = 'done';
    const s = noteStats(toFrames(o.live.raw, target(), t0, t), o.tol());
    const tol = o.tol();
    all.push(s);
    out.replaceChildren(noteCard(s, tol, o.hist()));
    o.onNote?.(noteOk(s, tol), s);
    status.textContent = '';
    next.replaceChildren(k + 1 < o.targets.length
      ? btn('Nota următoare ›', () => { k++; phase = 'idle'; out.replaceChildren(); next.replaceChildren(); paint(); status.textContent = 'Ascultă nota, apoi apasă „Cânt”.'; }, 'btn primary')
      : btn(o.doneLabel ?? 'Vezi rezumatul ›', () => o.onDone(all), 'btn primary'),
      btn('↻ Refă nota', () => { all.pop(); phase = 'idle'; out.replaceChildren(); next.replaceChildren(); status.textContent = 'Ascultă nota, apoi apasă „Cânt”.'; }));
  };
  o.live.listener = (r: Raw) => {
    if (phase === 'wait' && r.midi !== null && Math.abs(pcCents(r.midi, target())) <= 150) {
      phase = 'take';
      t0 = r.t;
      lastClear = r.t;
    } else if (phase === 'take') {
      if (r.midi !== null) lastClear = r.t;
      const el = r.t - t0;
      status.textContent = `Ține nota… ${Math.max(0, o.sustain - el).toFixed(1)} s`;
      if (el >= o.sustain || r.t - lastClear > 0.8) finish(r.t);
    }
  };
  const listen = () => {
    playNote(midiPitch(target()), 1.2);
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
    status.textContent = 'Cântă nota pe „a”, cât de stabil poți. Pornesc când te aud.';
  };
  paint();
  loop();
  return {
    el: h('div', { class: 'vc-run' }, head, ch.el, status, h('div', { class: 'vc-row' }, btn('▶ Ascultă nota', listen), btn('🎙 Cânt', () => void sing(), 'btn primary')), out, next),
    stop: () => cancelAnimationFrame(raf),
  };
}

// ---------- Vocaliza ----------

export interface ScaleOpts {
  live: Live;
  pattern: number[];
  roots: number[];
  bpm: number;
  perBeat: number;
  tol: () => number;
  onRep?(score: number): void;
  onDone(scores: number[]): void;
  doneLabel?: string;
}

export function scaleRunner(o: ScaleOpts): Runner {
  const ch = chart();
  const head = h('p', { class: 'vc-target' });
  const chips = h('div', { class: 'vc-chips' });
  const status = h('p', { class: 'vc-status', 'aria-live': 'polite' }, 'Ascultă vocaliza, apoi apasă „Cânt”: întâi nota de pornire, patru bătăi, apoi cânți pe metronom.');
  const next = h('div', { class: 'vc-next' });
  const scores: number[] = [];
  let k = 0;
  let raf = 0;
  let timers: number[] = [];
  let live: { start: number; sl: ReturnType<typeof slots> } | null = null;
  const sl = () => slots(o.pattern, o.roots[k], o.bpm, o.perBeat);
  const paint = () => {
    head.textContent = `Tonica ${k + 1} din ${o.roots.length}: ${midiName(o.roots[k])} · ${o.bpm} bătăi pe minut · ±${o.tol()} cenți`;
    chips.replaceChildren(...sl().map((s) => h('span', { class: 'vc-chip' }, midiName(s.midi).replace(/[⁰-⁹¹²³]/g, ''))));
  };
  const loop = () => {
    const now = performance.now() / 1000;
    let target: number | null = null;
    if (live) {
      const rel = now - live.start;
      const i = live.sl.findIndex((s) => rel >= s.start && rel < s.end);
      if (i >= 0) {
        target = live.sl[i].midi;
        chips.querySelectorAll('.vc-chip').forEach((c, j) => c.classList.toggle('now', j === i));
      }
    }
    ch.draw(o.live.raw, target, o.tol(), now);
    raf = requestAnimationFrame(loop);
  };
  const clear = () => { timers.forEach((t) => clearTimeout(t)); timers = []; };
  const listen = () => {
    const v = newVoice();
    const t = v.out.context.currentTime + 0.05;
    for (const s of sl()) tone(s.midi, t + s.start, (s.end - s.start) * 0.92, v.out, 0.2);
  };
  const evaluate = () => {
    if (!live) return;
    const tol = o.tol();
    const res = live.sl.map((s) => {
      const len = s.end - s.start;
      const fr = toFrames(o.live.raw, s.midi, live!.start + s.start + len * 0.25, live!.start + s.end - len * 0.1);
      return fr.length >= 3 ? Math.round(median(fr.map((f) => f.cents))) : null;
    });
    live = null;
    const ok = res.filter((c) => c !== null && Math.abs(c) <= tol).length;
    const score = ok / res.length;
    scores.push(score);
    chips.replaceChildren(...res.map((c, i) => h('span', { class: `vc-chip ${c === null ? 'miss' : Math.abs(c) <= tol ? 'ok' : 'bad'}` },
      midiName(sl()[i].midi).replace(/[⁰-⁹¹²³]/g, ''), h('small', {}, c === null ? '–' : Math.abs(c) >= 100 ? '≠' : sign(c)))));
    o.onRep?.(score);
    const worst = res.map((c, i) => ({ c, i })).filter((x) => x.c !== null && Math.abs(x.c as number) > tol);
    status.textContent = `${ok} din ${res.length} note în toleranță.` + (worst.length ? ` Cele mai departe: ${worst.slice(0, 3).map((x) => `${midiName(sl()[x.i].midi)} (${off(x.c as number)})`).join(', ')}.` : ' Toate pe loc.') + (res.some((c) => c === null) ? ' Unde e liniuță nu te-am auzit clar.' : '');
    next.replaceChildren(k + 1 < o.roots.length
      ? btn('Urcă un semiton ›', () => { k++; next.replaceChildren(); paint(); status.textContent = 'Apasă „Cânt” când ești gata.'; }, 'btn primary')
      : btn(o.doneLabel ?? 'Vezi rezumatul ›', () => o.onDone(scores), 'btn primary'),
      btn('↻ Refă', () => { scores.pop(); next.replaceChildren(); paint(); }));
  };
  const sing = async () => {
    try {
      await o.live.start();
    } catch (e) {
      status.textContent = `Nu pot porni microfonul: ${(e as Error).message}.`;
      return;
    }
    clear();
    next.replaceChildren();
    paint();
    const c = audioCtx();
    const v = newVoice();
    const beat = 60 / o.bpm;
    const t0 = c.currentTime + 0.15;
    tone(o.roots[k], t0, 0.9, v.out, 0.2);
    o.live.quietUntil = performance.now() / 1000 + 1.4;
    const cIn = t0 + 1.2;
    for (let b = 0; b < 4; b++) click(cIn + b * beat, v.out, b === 0);
    const tStart = cIn + 4 * beat;
    const s = sl();
    const total = s[s.length - 1].end;
    for (let b = 0; b * beat < total; b++) click(tStart + b * beat, v.out, b % 4 === 0);
    live = { start: performance.now() / 1000 + (tStart - c.currentTime) + outputLatency(c), sl: s };
    status.textContent = 'Nota de pornire… patru bătăi… cântă!';
    timers.push(window.setTimeout(evaluate, (tStart - c.currentTime + total + 0.4) * 1000));
  };
  paint();
  loop();
  return {
    el: h('div', { class: 'vc-run' }, head, ch.el, chips, status, h('div', { class: 'vc-row' }, btn('▶ Ascultă vocaliza', listen), btn('🎙 Cânt', () => void sing(), 'btn primary')), next),
    stop: () => { cancelAnimationFrame(raf); clear(); },
  };
}

// ---------- Messa di voce ----------

export interface MessaOpts {
  live: Live;
  target: number;
  dur: number;
  tol: () => number;
  onDone(m: Messa | null, s: NoteStats | null): void;
}

export function messaRunner(o: MessaOpts): Runner {
  const ch = chart();
  const cursor = h('i', { class: 'vc-mdv-cursor' });
  const guide = h('div', { class: 'vc-mdv', html: '<svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d="M0 28 L50 3 L100 28" /></svg>' }, cursor,
    h('span', { class: 'l' }, 'piano'), h('span', { class: 'm' }, 'forte'), h('span', { class: 'r' }, 'piano'));
  const status = h('p', { class: 'vc-status', 'aria-live': 'polite' }, `Ascultă nota, apoi pornește piano, crește până la forte la jumătate și revino la piano. ${o.dur} secunde.`);
  const out = h('div', { class: 'vc-out' });
  let phase: 'idle' | 'wait' | 'take' | 'done' = 'idle';
  let t0 = 0;
  let raf = 0;
  const loop = () => {
    const now = performance.now() / 1000;
    if (phase === 'take') cursor.style.left = `${Math.min(100, ((now - t0) / o.dur) * 100)}%`;
    ch.draw(o.live.raw, phase === 'idle' ? null : o.target, o.tol(), now);
    raf = requestAnimationFrame(loop);
  };
  o.live.listener = (r: Raw) => {
    if (phase === 'wait' && r.midi !== null && Math.abs(pcCents(r.midi, o.target)) <= 150) {
      phase = 'take';
      t0 = r.t;
    } else if (phase === 'take' && r.t - t0 >= o.dur) {
      phase = 'done';
      const fr = toFrames(o.live.raw, o.target, t0, r.t);
      const m = messa(fr);
      const s = noteStats(fr, o.tol());
      out.replaceChildren(m
        ? h('div', { class: 'vc-card' }, h('p', { class: 'vc-verdict' }, 'Messa di voce'), h('ul', {}, messaVerdict(m).map((x) => h('li', {}, x))))
        : h('div', { class: 'vc-card bad' }, h('p', {}, 'N-am prins destul sunet. Mai încearcă, mai aproape de telefon.')));
      status.textContent = '';
      o.onDone(m, s);
    } else if (phase === 'take') status.textContent = r.t - t0 < o.dur / 2 ? 'Crescendo…' : 'Decrescendo…';
  };
  const sing = async () => {
    try {
      await o.live.start();
    } catch (e) {
      status.textContent = `Nu pot porni microfonul: ${(e as Error).message}.`;
      return;
    }
    out.replaceChildren();
    cursor.style.left = '0%';
    phase = 'wait';
    status.textContent = 'Pornește nota piano. Încep când te aud.';
  };
  loop();
  return {
    el: h('div', { class: 'vc-run' }, h('p', { class: 'vc-target' }, `${midiName(o.target)} · ${o.dur} s · ±${o.tol()} cenți`), guide, ch.el, status,
      h('div', { class: 'vc-row' }, btn('▶ Ascultă nota', () => { playNote(midiPitch(o.target), 1.2); o.live.quietUntil = performance.now() / 1000 + 1.55; }), btn('🎙 Cânt', () => void sing(), 'btn primary')), out),
    stop: () => cancelAnimationFrame(raf),
  };
}

// ---------- Ambitusul ----------

export interface RangeResult {
  low: number;
  high: number;
  workLow: number;
  workHigh: number;
}

export function rangeRunner(live: Live, onDone: (r: RangeResult) => void): Runner {
  const status = h('p', { class: 'vc-status', 'aria-live': 'polite' }, 'Cântă o notă comodă, de vorbire, pe „a”. Pornesc de la ea.');
  const now = h('p', { class: 'vc-target' }, 'Nota de pornire');
  const reach = h('p', { class: 'muted small' });
  const ch = chart();
  let phase: 'idle' | 'start' | 'up' | 'down' | 'done' = 'idle';
  let start = 0;
  let target = 0;
  let lo: number | null = null;
  let hi: number | null = null;
  let fails = 0;
  let tryAt = 0;
  let ok = 0;
  let lastT = 0;
  let raf = 0;
  const pts: { t: number; m: number }[] = [];
  const paintReach = () => { reach.textContent = `Ambitus stabil de azi: ${midiName(lo ?? start)} – ${midiName(hi ?? start)}`; };
  const probe = () => {
    playNote(midiPitch(target), 1.0);
    const t = performance.now() / 1000;
    live.quietUntil = t + 1.35;
    tryAt = t + 1.35;
    ok = 0;
    now.textContent = `${phase === 'up' ? 'Urcăm' : 'Coborâm'}: ${midiName(target)}. Ascultă, apoi ține-o o secundă.`;
  };
  const turn = () => {
    if (phase === 'up') {
      phase = 'down';
      target = start - 1;
      fails = 0;
      status.textContent = 'Acum coborâm de la nota de pornire.';
      probe();
    } else finish();
  };
  const finish = () => {
    phase = 'done';
    const low = lo ?? start;
    const high = hi ?? start;
    const z = workZone(low, high);
    now.textContent = `Ambitus stabil azi: ${midiName(low)} – ${midiName(high)}`;
    status.textContent = `Zona ta de lucru estimată: ${midiName(z.low)} – ${midiName(z.high)}. Acolo pun vocalizele. Nu e o clasificare a vocii: fachul îl stabilește profesorul, după timbru și passaggio.`;
    stopBtn.hidden = true;
    onDone({ low, high, workLow: z.low, workHigh: z.high });
  };
  live.listener = (r: Raw) => {
    const dt = lastT ? Math.min(0.1, r.t - lastT) : 0;
    lastT = r.t;
    if (phase === 'start') {
      if (r.midi !== null) pts.push({ t: r.t, m: r.midi });
      const recent = pts.filter((p) => p.t > r.t - 1.2);
      if (recent.length >= 40) {
        const m = median(recent.map((p) => p.m));
        if (recent.every((p) => Math.abs(p.m - m) <= 0.6)) {
          start = Math.round(m);
          hi = start;
          lo = start;
          paintReach();
          phase = 'up';
          target = start + 1;
          status.textContent = `Pornim de la ${midiName(start)}. Urcăm pe semiton; te oprești oricând simți efort.`;
          probe();
        }
      }
      return;
    }
    if (phase !== 'up' && phase !== 'down') return;
    if (r.t < tryAt) return;
    if (r.midi !== null && Math.abs(r.midi - target) <= 0.5) ok += dt;
    if (ok >= 1) {
      if (phase === 'up') hi = target;
      else lo = target;
      paintReach();
      fails = 0;
      target += phase === 'up' ? 1 : -1;
      if (Math.abs(target - start) > 24) return turn();
      probe();
    } else if (r.t - tryAt > 6) {
      fails++;
      if (fails >= 2) return turn();
      status.textContent = 'N-am prins-o. Mai încearcă o dată, fără să forțezi.';
      probe();
    }
  };
  const stopBtn = btn('✋ Mă opresc aici', () => (phase === 'up' || phase === 'down' ? turn() : undefined));
  const go = async () => {
    try {
      await live.start();
    } catch (e) {
      status.textContent = `Nu pot porni microfonul: ${(e as Error).message}.`;
      return;
    }
    phase = 'start';
    status.textContent = 'Cântă o notă comodă, de vorbire, pe „a”, și ține-o.';
  };
  const loop = () => {
    ch.draw(live.raw, phase === 'up' || phase === 'down' ? target : null, 50, performance.now() / 1000);
    raf = requestAnimationFrame(loop);
  };
  loop();
  return {
    el: h('div', { class: 'vc-run' }, now, ch.el, status, reach, h('div', { class: 'vc-row' }, btn('🎙 Încep', () => void go(), 'btn primary'), stopBtn),
      h('p', { class: 'vc-safe small' }, 'Oprește-te la orice senzație de strângere, zgâriere sau durere. Extremele nu se forțează: contează nota pe care o ții curat, nu cea pe care o atingi.')),
    stop: () => cancelAnimationFrame(raf),
  };
}
