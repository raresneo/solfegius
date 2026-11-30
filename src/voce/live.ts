// Microfonul pentru antrenorul de voce: cadre cu înălțimea (MIDI zecimal) și volumul (dB relativ), plus graficul live.
import { h } from '../ui/dom.ts';
import { startMic } from '../audio/mic.ts';
import type { MicHandle } from '../audio/mic.ts';
import { MIN_CLARITY } from '../lib/pitch.ts';
import { freqToMidi } from '../lib/theory.ts';
import { pcCents, toDb } from './analysis.ts';
import type { Raw } from './analysis.ts';

export class Live {
  private mic: MicHandle | null = null;
  private since = 0;
  raw: Raw[] = [];
  listener: (r: Raw) => void = () => undefined;
  /** cadrele de redare (nota de referință) nu se iau drept voce până la acest moment */
  quietUntil = 0;

  get on(): boolean {
    return !!this.mic;
  }

  async start(): Promise<void> {
    if (this.mic) return;
    this.mic = await startMic((r, t, level) => {
      const clear = !!r && r.clarity >= MIN_CLARITY && t >= this.quietUntil;
      const raw: Raw = { t, midi: clear && r ? freqToMidi(r.freq) : null, db: toDb(level) };
      this.raw.push(raw);
      if (this.raw.length > 4000) this.raw.splice(0, 1500);
      this.listener(raw);
    });
    this.since = performance.now() / 1000;
  }

  /** Oprește microfonul; întoarce câte secunde a fost pornit. */
  stop(): number {
    if (!this.mic) return 0;
    this.mic.stop();
    this.mic = null;
    return Math.max(0, performance.now() / 1000 - this.since);
  }
}

/** Graficul live: ultimele secunde, linia țintei și banda de toleranță. */
export function chart(): { el: HTMLElement; draw(raw: Raw[], target: number | null, tol: number, now: number): void } {
  const cv = h('canvas', { class: 'vc-chart', width: 680, height: 260 });
  const ctx = cv.getContext('2d');
  const W = 680;
  const H = 260;
  const SPAN = 4;
  const RANGE = 120;
  const y = (c: number) => H / 2 - (Math.max(-RANGE, Math.min(RANGE, c)) / RANGE) * (H / 2 - 10);
  return {
    el: h('div', { class: 'vc-chart-wrap' }, cv, h('span', { class: 'vc-ax hi' }, '+'), h('span', { class: 'vc-ax lo' }, '−')),
    draw(raw, target, tol, now) {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(74,222,128,0.13)';
      ctx.fillRect(0, y(tol), W, y(-tol) - y(tol));
      ctx.strokeStyle = 'rgba(212,175,55,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();
      if (target === null) return;
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      let pen = false;
      for (const r of raw) {
        if (r.t < now - SPAN) continue;
        if (r.midi === null) {
          pen = false;
          continue;
        }
        const x = ((r.t - (now - SPAN)) / SPAN) * W;
        const c = pcCents(r.midi, target);
        if (Math.abs(c) > RANGE * 2) {
          pen = false;
          continue;
        }
        if (pen) ctx.lineTo(x, y(c));
        else ctx.moveTo(x, y(c));
        pen = true;
      }
      ctx.stroke();
    },
  };
}
