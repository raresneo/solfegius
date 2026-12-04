import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { MAX_SHIFT, PIANO_NOTES, PIANO_SOURCE, onsetIndex, panFor, pickSample, roomImpulse } from '../src/lib/piano.ts';
import { fundamental } from './lib/fundamental.ts';

test('pianul: fiecare notă înregistrată are fișierul ei, iar index.json spune aceleași note', () => {
  for (const m of PIANO_NOTES) {
    const f = `public/pian/${m}.mp3`;
    assert.ok(existsSync(f), `lipsește ${f}`);
    assert.ok(statSync(f).size > 8000, `${f} e prea mic ca să fie o notă de pian`);
  }
  const idx = JSON.parse(readFileSync('public/pian/index.json', 'utf8'));
  assert.deepEqual(idx.notes, [...PIANO_NOTES]);
  assert.match(idx.source, /Salamander Grand Piano V3.*Alexander Holm.*CC BY 3\.0/, 'atribuirea cerută de licență');
});

test('pianul: acordajul și tăria măsurate sunt ale fișierelor de acum (altfel se remăsoară cu tests/diag/pian.ts)', () => {
  const idx = JSON.parse(readFileSync('public/pian/index.json', 'utf8'));
  assert.equal(idx.layer, PIANO_SOURCE.layer);
  assert.equal(idx.gainDb, PIANO_SOURCE.gainDb);
});

test('pianul: fiecare notă e mono, luată de la un singur microfon', () => {
  const idx = JSON.parse(readFileSync('public/pian/index.json', 'utf8'));
  assert.equal(idx.mics.length, PIANO_NOTES.length);
  assert.ok(idx.mics.every((m: number) => m === 0 || m === 1));
  for (const m of PIANO_NOTES) {
    const b = readFileSync(`public/pian/${m}.mp3`);
    let i = 0;
    while (i < b.length - 4 && !(b[i] === 0xff && (b[i + 1] & 0xe0) === 0xe0)) i++;
    // în antetul MP3, modul de canal 3 înseamnă mono
    assert.equal(b[i + 3] >> 6, 3, `public/pian/${m}.mp3 nu e mono`);
  }
});

test('pianul: tot pachetul rămâne mic', () => {
  const total = PIANO_NOTES.reduce((a, m) => a + statSync(`public/pian/${m}.mp3`).size, 0);
  assert.ok(total < 800_000, `${total} octeți`);
});

test('pickSample: orice notă din La¹…Mi⁶ e la cel mult un semiton de înregistrarea ei', () => {
  for (let m = 33; m <= 88; m++) {
    const p = pickSample(m, PIANO_NOTES);
    assert.ok(p, `nota ${m}`);
    assert.ok(Math.abs(p.midi - m) <= 1, `nota ${m} ia înregistrarea ${p.midi}`);
  }
});

test('pickSample: viteza duce nota la înălțimea cerută și aduce fundamentala înregistrării la La = 440', () => {
  const a4 = pickSample(69, PIANO_NOTES)!;
  assert.equal(a4.midi, 69);
  // La⁴ înregistrat are fundamentala cu 0,8 cenți peste 440 Hz: redarea îl coboară exact cu atât
  assert.ok(Math.abs(1200 * Math.log2(a4.rate) + 0.8) < 0.01, String(a4.rate));
  const b4 = pickSample(71, PIANO_NOTES)!;
  assert.equal(b4.midi, 72);
  assert.ok(Math.abs(1200 * Math.log2(b4.rate) - (-100 - 1.8)) < 0.01, 'Si⁴ vine din Do⁵, un semiton mai jos, minus abaterea lui');
  // basul înregistrat e mai jos (acordaj întins), deci e urcat; acutul e coborât
  assert.ok(1200 * Math.log2(pickSample(36, PIANO_NOTES)!.rate) > 11);
  assert.ok(1200 * Math.log2(pickSample(87, PIANO_NOTES)!.rate) < -8);
  for (let m = 33; m <= 88; m++) {
    const p = pickSample(m, PIANO_NOTES)!;
    const shift = 1200 * Math.log2(p.rate) - 100 * (m - p.midi);
    assert.ok(shift <= 12 && shift >= -9, `corecția de acordaj la ${m}: ${shift.toFixed(1)} cenți`);
  }
});

test('pickSample: tăria e egalizată, fără salturi mari', () => {
  const gains = PIANO_NOTES.map((m) => pickSample(m, PIANO_NOTES)!.gain);
  assert.ok(Math.min(...gains) > 0.65 && Math.max(...gains) < 1.7, gains.map((g) => g.toFixed(2)).join(' '));
  // Fa♯² era cea mai tare înregistrare, La⁵ cea mai slabă
  assert.ok(pickSample(42, PIANO_NOTES)!.gain < 0.75);
  assert.ok(pickSample(81, PIANO_NOTES)!.gain > 1.5);
});

test('panFor: basul puțin spre stânga, acutul puțin spre dreapta, niciodată mai mult de 0,3', () => {
  assert.ok(panFor(36) < -0.25 && panFor(36) >= -0.3);
  assert.ok(Math.abs(panFor(62)) < 1e-9);
  assert.ok(panFor(84) > 0.25 && panFor(84) <= 0.3);
  assert.equal(panFor(0), -0.3);
  assert.equal(panFor(127), 0.3);
});

test('fundamental: găsește abaterea fundamentalei chiar când parțialele sunt mai sus decât multiplii ei (ca la pian)', () => {
  const rate = 44100;
  for (const [f, off] of [[440, 0], [440, 7.3], [130.81, -3.2], [1046.5, 12], [55, -9]] as const) {
    const x = new Float32Array(rate * 3);
    const ff = f * 2 ** (off / 1200);
    for (let i = 0; i < x.length; i++) {
      const t = i / rate;
      x[i] = Math.exp(-t) * (0.5 * Math.sin(2 * Math.PI * ff * t) + 0.3 * Math.sin(2 * Math.PI * ff * 2.004 * t) + 0.2 * Math.sin(2 * Math.PI * ff * 3.01 * t));
    }
    const r = fundamental(x, rate, 2000, 2, f);
    assert.ok(r && Math.abs(r.cents - off) < 0.3, `${f} Hz, ${off} cenți: ${r?.cents}`);
  }
  // o notă cu un semiton alături nu e „găsită” din greșeală; liniștea nici ea
  const far = new Float32Array(rate * 3);
  for (let i = 0; i < far.length; i++) far[i] = 0.4 * Math.sin((2 * Math.PI * 466.16 * i) / rate);
  assert.equal(fundamental(far, rate, 0, 2, 440), null);
  assert.equal(fundamental(new Float32Array(rate * 3), rate, 0, 2, 440), null);
  assert.equal(fundamental(new Float32Array(1000), rate, 0, 2, 440), null);
});

test('pickSample: cu doar câteva note încărcate le folosește pe ele; prea departe înseamnă pian sintetizat', () => {
  assert.equal(pickSample(64, [60, 72])!.midi, 60);
  assert.equal(pickSample(60 + MAX_SHIFT, [60])!.midi, 60);
  assert.equal(pickSample(60 + MAX_SHIFT + 1, [60]), null);
  assert.equal(pickSample(60, []), null);
  assert.equal(pickSample(20, PIANO_NOTES), null);
});

test('onsetIndex: sare peste liniștea de la început și se oprește cu o milisecundă înaintea atacului', () => {
  const rate = 44100;
  const x = new Float32Array(rate);
  const start = 1200;
  for (let i = start; i < x.length; i++) x[i] = 0.5 * Math.sin((2 * Math.PI * 440 * (i - start)) / rate) * Math.exp(-(i - start) / rate);
  for (let i = 0; i < start; i++) x[i] = 0.0005 * Math.sin(i);
  const on = onsetIndex(x, rate);
  assert.ok(on <= start + 8 && on >= start - 50, String(on));
  assert.equal(onsetIndex(new Float32Array(100), rate), 0);
  const hot = new Float32Array(100).fill(0.3);
  assert.equal(onsetIndex(hot, rate), 0);
});

test('roomImpulse: sala are energia 1 pe canal, începe după o mică întârziere, se stinge și nu e mono', () => {
  const rate = 44100;
  const [l, r] = roomImpulse(rate, 1.1);
  assert.equal(l.length, Math.round(rate * 1.1));
  const energy = (x: Float32Array, a = 0, b = x.length) => {
    let e = 0;
    for (let i = a; i < b; i++) e += x[i] * x[i];
    return e;
  };
  assert.ok(Math.abs(energy(l) - 1) < 1e-3 && Math.abs(energy(r) - 1) < 1e-3);
  assert.equal(energy(l, 0, Math.round(rate * 0.011)), 0, 'întârzierea de la început e liniște');
  assert.ok(energy(l, Math.round(l.length * 0.7)) < 0.01, 'coada e aproape stinsă');
  let diff = 0;
  for (let i = 0; i < l.length; i++) diff += Math.abs(l[i] - r[i]);
  assert.ok(diff > 1, 'stânga și dreapta diferă');
  // aceeași sală de fiecare dată
  assert.deepEqual(Array.from(roomImpulse(rate, 0.05)[0].slice(600, 620)), Array.from(roomImpulse(rate, 0.05)[0].slice(600, 620)));
});

test('pianul: lista din service worker (pentru mers fără internet) e aceeași cu notele înregistrate', () => {
  const sw = readFileSync('public/sw.js', 'utf8');
  const m = /const PIANO = \[([\d, ]+)\]/.exec(sw);
  assert.ok(m, 'lista PIANO lipsește din sw.js');
  assert.deepEqual(m[1].split(',').map((x) => Number(x.trim())), [...PIANO_NOTES]);
});
