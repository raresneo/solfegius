// Rulat în pagină de tests/e2e/pian.mjs: cântă note prin lanțul aplicației într-un context audio „offline”
// și măsoară ce a ieșit: înălțimea fundamentalei, momentul atacului, tăria.
import { loadPiano, tone } from '../../src/audio/audio.ts';
import { fundamental } from '../lib/fundamental.ts';

const RATE = 44100;

async function render(notes: [midi: number, gain: number][], seconds: number): Promise<Float32Array> {
  const c = new OfflineAudioContext(1, Math.round(RATE * seconds), RATE);
  const out = c.createGain();
  out.connect(c.destination);
  for (const [midi, gain] of notes) tone(midi, 0, seconds - 0.4, out, gain);
  return (await c.startRendering()).getChannelData(0);
}

function measure(x: Float32Array, midi: number) {
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
  let first = 0;
  while (first < x.length && Math.abs(x[first]) < peak * 0.02) first++;
  const f = fundamental(x, RATE, Math.round(0.05 * RATE), 2, 440 * 2 ** ((midi - 69) / 12));
  let e = 0;
  for (let i = 0; i < RATE; i++) e += x[i] * x[i];
  return { midi, cents: f ? f.cents : null, peak, attackMs: (first / RATE) * 1000, rmsDb: 10 * Math.log10(e / RATE) };
}

(window as unknown as { pianTest: unknown }).pianTest = async (notes: number[], chord: number[]) => {
  const real = await loadPiano();
  const out = [];
  for (const m of notes) out.push(measure(await render([[m, 0.22]], 2.6), m));
  const ch = await render(chord.map((m) => [m, 0.14] as [number, number]), 2);
  let chordPeak = 0;
  for (let i = 0; i < ch.length; i++) chordPeak = Math.max(chordPeak, Math.abs(ch[i]));
  return { real, out, chordPeak };
};
