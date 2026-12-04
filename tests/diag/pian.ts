// Măsoară notele de pian din public/pian: acordajul fundamentalei față de La = 440 și tăria primei secunde.
// Rezultatul se copiază în MEASURED din src/lib/piano.ts după fiecare regenerare a fișierelor (scripts/pian.sh).
// Rulare: node tests/diag/pian.ts   (are nevoie de ffmpeg)
import { execFileSync, spawnSync } from 'node:child_process';
import { PIANO_NOTES, onsetIndex } from '../../src/lib/piano.ts';
import { fundamental } from '../lib/fundamental.ts';

const RATE = 44100;
const rows: string[] = [];
for (const m of PIANO_NOTES) {
  const file = `public/pian/${m}.mp3`;
  const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 26 });
  const x = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength >> 2);
  const on = onsetIndex(x, RATE);
  const f = fundamental(x, RATE, on + Math.round(0.05 * RATE), 2, 440 * 2 ** ((m - 69) / 12));
  if (!f) throw new Error(`nu găsesc fundamentala notei ${m}`);
  // tăria primei secunde (cât ține de obicei o notă în exerciții), repetată ca să aibă măsurătoarea destul material
  const log = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-i', file, '-af', `atrim=0:1,aresample=${RATE},aloop=loop=5:size=${RATE},ebur128`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const lufs = Number(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s)/.exec(log)?.[1]);
  if (!Number.isFinite(lufs)) throw new Error(`nu pot măsura tăria notei ${m}`);
  const c = Math.round(f.cents * 10) / 10;
  console.log(`${m}: ${c >= 0 ? '+' : ''}${c} cenți (vârf lat de ${f.spread} cenți), ${lufs} LUFS, atac la ${((on / RATE) * 1000).toFixed(1)} ms`);
  rows.push(`${m}: [${c}, ${lufs}]`);
}
console.log('\nMEASURED = {\n  ' + rows.join(', ') + ',\n};');
