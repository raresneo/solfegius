import { sing } from '../lib/synth.ts';
import type { Seg, SingOpts } from '../lib/synth.ts';
import { decodeWav, encodeWav, measure, waveToRaw } from '../lib/wave.ts';
import type { Spec } from '../lib/wave.ts';
const QUIET: Seg = { sec: 0.4, midi: null };
const through = (segs: Seg[], spec: Spec, o: SingOpts = {}) => measure(waveToRaw(decodeWav(encodeWav(sing(segs, o), 48000))), spec);
const swell = (t: number): number => 10 ** ((-14 * Math.abs(t - 3)) / 3 / 20);
let worst = 0;
for (const extent of [30, 50, 70, 90]) for (const rate of [4.5, 5, 5.3, 5.5, 5.8, 6, 6.5]) for (const midi of [50, 57, 64, 69]) {
  const m = through([QUIET, { sec: 6, midi, amp: swell, vib: { rate, extent } }, QUIET], { kind: 'messa', target: ['Re3', 'La3', 'Mi4', 'La4'][[50, 57, 64, 69].indexOf(midi)] });
  worst = Math.max(worst, Math.abs(m.pitchShift as number));
  if (Math.abs(m.pitchShift as number) > 8) console.log('messa', extent, rate, midi, m.pitchShift);
}
console.log('messa: cea mai mare mutare falsă', worst);
for (const sh of [0.2, 0.3, -0.25]) {
  const m = through([QUIET, { sec: 6, midi: (t) => 57 + sh * (1 - Math.abs(t - 3) / 3), amp: swell, vib: { rate: 5.5, extent: 60 } }, QUIET], { kind: 'messa', target: 'La3' });
  console.log('messa cu mutare reală', sh * 100, '→', m.pitchShift);
}
let wr = 0;
for (const rate of [4.8, 5.2, 5.6, 6, 6.4]) for (const extent of [25, 40, 50, 70]) for (const from of [0.8, 1.2, 2]) {
  const m = through([QUIET, { sec: 4, midi: 57, vib: { rate, extent, from } }, QUIET], { kind: 'nota', target: 'La3' });
  const d = Math.abs((m.vibRate as number) - rate);
  wr = Math.max(wr, d);
  if (!(d <= 0.25)) console.log('târziu', rate, extent, from, m.vibRate, m.vibExtent);
}
console.log('vibrato târziu: cea mai mare abatere de viteză', wr);
for (const rate of [4.5, 5.5, 6.5]) for (const extent of [20, 45, 80]) {
  const m = through([QUIET, { sec: 3, midi: 57, vib: { rate, extent } }, QUIET], { kind: 'nota', target: 'La3' });
  console.log('de la început', rate, extent, '→', m.vibRate, m.vibExtent, m.vibKind);
}
const st = through([QUIET, { sec: 3, midi: 57 }, QUIET], { kind: 'nota', target: 'La3' });
console.log('ton drept', st.vibRate, st.vibExtent, st.vibKind);
