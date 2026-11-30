// Redarea întrebărilor de auz: un singur „canal” o dată, ca o întrebare nouă să o oprească pe cea veche.
import { newVoice, tone } from '../audio/audio.ts';
import type { Voice } from '../audio/audio.ts';
import { evEnd } from './core.ts';
import type { Ev } from './core.ts';

let cur: Voice | null = null;

export function stopEvs(): void {
  cur?.stop();
  cur = null;
}

/** Redă sunetele; întoarce durata în secunde. */
export function playEvs(evs: Ev[]): number {
  stopEvs();
  if (!evs.length) return 0;
  const v = newVoice();
  cur = v;
  const t0 = v.out.context.currentTime + 0.06;
  for (const e of evs) for (const m of e.midi) tone(m, t0 + e.t, e.dur, v.out, e.midi.length > 2 ? 0.12 : e.midi.length === 2 ? 0.16 : 0.22);
  return evEnd(evs) + 0.06;
}

/** Cadența, o scurtă pauză, apoi întrebarea. */
export function withCtx(ctx: Ev[], body: Ev[]): Ev[] {
  if (!ctx.length) return body;
  const gap = evEnd(ctx) + 0.35;
  return [...ctx, ...body.map((e) => ({ ...e, t: e.t + gap }))];
}
