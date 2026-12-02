// Ce aude aplicația într-o înregistrare: rulează fișierul prin lanțul microfonului și arată măsurătorile.
//   npm run wave -- cale/nota.wav --kind nota --target La3            doar raportul
//   npm run wave -- cale/nota.m4a --kind nota --target La3 --write    face și nota.json cu „expect” de pornire
// Feluri: nota, messa, sirena, staccato, suflu, zgomot. Alte opțiuni: --tol 25  --from 1.5  --to 6  --fps 120  --note "iPhone, 40 cm"
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { median, midiName } from '../../src/voce/analysis.ts';
import type { Raw } from '../../src/voce/analysis.ts';
import { FPS, KINDS, check, decodeWav, measure, suggest, targetMidi, waveToRaw } from '../lib/wave.ts';
import type { Kind, Spec } from '../lib/wave.ts';

const args = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const VALUE_FLAGS = ['kind', 'target', 'tol', 'from', 'to', 'fps', 'note'];
const files = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && VALUE_FLAGS.includes(args[i - 1].slice(2))));
const fail = (msg: string): never => {
  console.error(msg);
  process.exit(1);
};
if (files.length !== 1) fail('Folosire: npm run wave -- <fișier.wav|m4a|mp3> [--kind nota|messa|sirena|staccato|suflu|zgomot] [--target La3] [--tol 25] [--from s] [--to s] [--fps 60] [--note "..."] [--write]');

/** Telefonul dă m4a sau mp3: îl facem WAV mono lângă original, dacă există ffmpeg. */
function asWav(file: string): string {
  if (!existsSync(file)) fail(`Nu găsesc ${file}`);
  if (file.toLowerCase().endsWith('.wav')) return file;
  const out = file.replace(/\.[^./\\]+$/, '') + '.wav';
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', out]);
  if (r.error || r.status !== 0) fail(`Nu am putut converti ${file}. Instalează ffmpeg sau convertește de mână:\n  ffmpeg -i ${file} -ac 1 -ar 48000 -c:a pcm_s16le ${out}\n${r.stderr?.toString() ?? ''}`);
  console.log(`convertit: ${out}`);
  return out;
}

/** Nota auzită pe sferturi de secundă: „La³ +12” sau „·” unde nu e sunet clar. */
function trace(raw: Raw[], target: number | null): string[] {
  const lines: string[] = [];
  const end = raw.length ? raw[raw.length - 1].t : 0;
  let row: string[] = [];
  for (let t = 0; t < end; t += 0.25) {
    const fr = raw.filter((r) => r.t > t && r.t <= t + 0.25);
    const on = fr.filter((r) => r.midi !== null).map((r) => r.midi as number);
    let cell = '·';
    if (fr.length && on.length / fr.length >= 0.4) {
      const m = median(on);
      const near = target !== null && Math.abs(m - target) < 6 ? target : Math.round(m);
      const c = Math.round((m - near) * 100);
      cell = `${midiName(near)} ${c > 0 ? '+' : c < 0 ? '−' : ''}${Math.abs(c)}`;
    }
    row.push(cell.padEnd(9));
    if (row.length === 8) {
      lines.push(`${(t - 1.75).toFixed(2).padStart(6)} s  ${row.join('')}`);
      row = [];
    }
  }
  if (row.length) lines.push(`${(Math.floor(end / 2) * 2).toFixed(2).padStart(6)} s  ${row.join('')}`);
  return lines;
}

const wav = asWav(files[0]);
const side = wav.slice(0, -4) + '.json';
const saved: Partial<Spec> = existsSync(side) ? (JSON.parse(readFileSync(side, 'utf8')) as Spec) : {};
const num = (name: 'tol' | 'from' | 'to' | 'fps'): number | undefined => (flag(name) !== undefined ? Number(flag(name)) : saved[name]);
const kind = (flag('kind') ?? saved.kind ?? 'nota') as Kind;
if (!KINDS.includes(kind)) fail(`--kind ${kind} necunoscut; alege din: ${KINDS.join(', ')}`);
const spec: Spec = { kind, target: flag('target') ?? saved.target, tol: num('tol'), from: num('from'), to: num('to'), fps: num('fps'), note: flag('note') ?? saved.note, expect: saved.expect };

const w = decodeWav(readFileSync(wav));
const raw = waveToRaw(w, spec.fps ?? FPS);
const m = measure(raw, spec);
console.log(`\n${wav}: ${w.sec.toFixed(1)} s, ${w.sampleRate} Hz, ${w.channels === 1 ? 'mono' : `${w.channels} canale`}, ${w.bits} biți`);
if (w.sampleRate < 32000) console.log('  atenție: rată mică de eșantionare; aplicația lucrează la 44,1 sau 48 kHz, deci rezultatul e aproximativ');
console.log(`fel: ${kind}${spec.target !== undefined ? `, ținta ${spec.target}` : ', ținta dedusă din ce s-a cântat'}, toleranță ±${spec.tol ?? 25} cenți\n`);
console.log('Ce a auzit aplicația, pe sferturi de secundă:');
for (const l of trace(raw.filter((r) => r.t >= (spec.from ?? 0) && r.t <= (spec.to ?? Infinity)), spec.target !== undefined ? targetMidi(spec.target) : null)) console.log(l);
console.log('\nMăsurători:');
for (const [k, v] of Object.entries(m)) console.log(`  ${k.padEnd(14)} ${v}`);

if (args.includes('--write')) {
  const target = spec.target ?? (typeof m.heardMidi === 'number' ? Math.round(m.heardMidi) : undefined);
  const out: Spec = { kind, ...(target !== undefined && kind !== 'zgomot' ? { target } : {}), ...(spec.tol !== undefined ? { tol: spec.tol } : {}), ...(spec.from !== undefined ? { from: spec.from } : {}), ...(spec.to !== undefined ? { to: spec.to } : {}), ...(spec.fps !== undefined ? { fps: spec.fps } : {}), note: spec.note ?? 'cine, ce telefon, la ce distanță, ce cameră', expect: suggest(measure(raw, { ...spec, target }), kind) };
  writeFileSync(side, JSON.stringify(out, null, 2) + '\n');
  console.log(`\nAm scris ${side}. „expect” e ce a măsurat aplicația, cu marje.`);
  console.log('Confirmă că se potrivește cu ce ai cântat de fapt. Unde aplicația greșește, scrie ce e adevărat: testul rămâne roșu până se repară analiza.');
} else if (spec.expect) {
  const bad = check(m, spec.expect);
  console.log(bad.length ? `\n✘ Nu se potrivește cu ${side}:` : `\n✔ Se potrivește cu ${side}`);
  for (const b of bad) console.log(`  ${b}`);
  process.exitCode = bad.length ? 1 : 0;
}
