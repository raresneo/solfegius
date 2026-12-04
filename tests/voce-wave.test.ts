// Înregistrări de microfon, ca formă de undă, prin același lanț ca aplicația: fereastra analizorului, detectPitch, toRaw
// și analizele antrenorului de voce. Două părți: voce sintetică realistă (zgomot de cameră, respirație, brum, tremur),
// ca să știm că lanțul rezistă, și înregistrările reale din tests/fixtures/voce, fiecare cu ce se așteaptă de la ea.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MIC_WINDOW } from '../src/audio/mic.ts';
import { room, sing } from './lib/synth.ts';
import type { Seg, SingOpts } from './lib/synth.ts';
import { check, decodeWav, encodeWav, longestRun, measure, resample, runFixtures, suggest, targetMidi, waveToRaw } from './lib/wave.ts';
import type { Measures, Spec } from './lib/wave.ts';

const REAL = 'tests/fixtures/voce';
const QUIET: Seg = { sec: 0.4, midi: null };
/** Voce sintetică -> fișier WAV pe 16 biți -> înapoi, ca să treacă prin același drum ca o înregistrare reală. */
const through = (segs: Seg[], spec: Spec, o: SingOpts = {}): Measures => {
  const sr = o.sr ?? 48000;
  return measure(waveToRaw(decodeWav(encodeWav(sing(segs, o), sr))), spec);
};
const between = (m: Measures, k: string, lo: number, hi: number, what: string) => {
  const v = m[k];
  assert.ok(typeof v === 'number' && v >= lo && v <= hi, `${what}: ${k} = ${v}, așteptat între ${lo} și ${hi}`);
};

test('WAV: PCM pe 16 și 24 de biți, float, stereo, blocuri în plus; fișierele comprimate sunt refuzate cu explicație', () => {
  const x = Float32Array.from({ length: 480 }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / 48000));
  const w = decodeWav(encodeWav(x, 48000));
  assert.deepEqual([w.sampleRate, w.channels, w.bits, w.samples.length], [48000, 1, 16, 480]);
  assert.ok(x.every((v, i) => Math.abs(v - w.samples[i]) < 1 / 30000), '16 biți: aceleași eșantioane');

  // 24 de biți stereo, cu un bloc LIST de lungime impară înainte de date: iese media canalelor
  const head = (format: number, channels: number, bits: number, sr: number, extra = Buffer.alloc(0)) => {
    const fmt = Buffer.alloc(24 + extra.length);
    fmt.write('fmt ', 0); fmt.writeUInt32LE(16 + extra.length, 4); fmt.writeUInt16LE(format, 8); fmt.writeUInt16LE(channels, 10);
    fmt.writeUInt32LE(sr, 12); fmt.writeUInt32LE((sr * channels * bits) / 8, 16); fmt.writeUInt16LE((channels * bits) / 8, 20); fmt.writeUInt16LE(bits, 22);
    extra.copy(fmt, 24);
    return fmt;
  };
  const wrap = (fmt: Buffer, data: Buffer, junk = Buffer.alloc(0)) => {
    const d = Buffer.alloc(8); d.write('data', 0); d.writeUInt32LE(data.length, 4);
    const riff = Buffer.alloc(12); riff.write('RIFF', 0); riff.writeUInt32LE(4 + fmt.length + junk.length + 8 + data.length, 4); riff.write('WAVE', 8);
    return Buffer.concat([riff, fmt, junk, d, data]);
  };
  const list = Buffer.alloc(12); list.write('LIST', 0); list.writeUInt32LE(3, 4);
  const d24 = Buffer.alloc(12);
  d24.writeIntLE(4194304, 0, 3); d24.writeIntLE(-4194304, 3, 3); d24.writeIntLE(-8388608, 6, 3); d24.writeIntLE(-8388608, 9, 3);
  const s24 = decodeWav(wrap(head(1, 2, 24, 44100), d24, list));
  assert.deepEqual([s24.sampleRate, s24.channels, s24.bits], [44100, 2, 24]);
  assert.deepEqual([...s24.samples], [0, -1], 'stereo: stânga +0,5 și dreapta −0,5 dau 0; ambele −1 dau −1');

  const f32 = Buffer.alloc(8); f32.writeFloatLE(0.25, 0); f32.writeFloatLE(-0.75, 4);
  assert.deepEqual([...decodeWav(wrap(head(3, 1, 32, 48000), f32)).samples], [0.25, -0.75], 'float pe 32 de biți');
  // WAVE_FORMAT_EXTENSIBLE: formatul adevărat (1 = PCM) e în sub-format
  const ext = Buffer.alloc(24); ext.writeUInt16LE(22, 0); ext.writeUInt16LE(16, 2); ext.writeUInt32LE(4, 4); ext.writeUInt16LE(1, 8);
  const d16 = Buffer.alloc(4); d16.writeInt16LE(16384, 0); d16.writeInt16LE(-16384, 2);
  assert.deepEqual([...decodeWav(wrap(head(0xfffe, 1, 16, 48000, ext), d16)).samples], [0.5, -0.5], 'extensibil');

  assert.throws(() => decodeWav(Buffer.from('ID3 nu sunt un wav, sunt un mp3 redenumit, cu destui octeți')), /nu e un fișier WAV/);
  assert.throws(() => decodeWav(wrap(head(85, 1, 16, 44100), d16)), /comprimat.*README/);
});

test('lanțul e cel al aplicației: 60 de cadre pe secundă, fereastra analizorului, liniștea rămâne liniște', () => {
  const x = sing([QUIET, { sec: 1, midi: 57 }, QUIET]);
  const raw = waveToRaw({ samples: x, sampleRate: 48000 });
  assert.equal(raw.length, 108, '1,8 s la 60 de cadre pe secundă');
  assert.ok(Math.abs(raw[59].t - 1) < 1e-9, 'timpul cadrului e sfârșitul ferestrei');
  assert.ok(raw.slice(0, 20).every((r) => r.midi === null), 'camera goală de la început nu e notă');
  assert.ok(raw.slice(0, 20).every((r) => r.db < -50), 'zgomotul camerei e sub pragul microfonului');
  // nota apare cel târziu după o fereastră plină de sunet (MIC_WINDOW eșantioane ≈ 43 ms)
  const first = raw.find((r) => r.midi !== null)!;
  assert.ok(first.t > 0.4 && first.t <= 0.4 + MIC_WINDOW / 48000 + 2 / 60, `prima notă la ${first.t.toFixed(3)} s`);
  assert.ok(Math.abs((first.midi as number) - 57) < 0.5);
  assert.equal(waveToRaw({ samples: x, sampleRate: 48000 }, 120).length, 216, 'ecran de 120 de cadre pe secundă');
  assert.equal(longestRun(raw).length, raw.filter((r) => r.midi !== null).length, 'o singură notă, fără rupturi');
});

test('alte rate de eșantionare: 44,1 kHz merge direct, 16 kHz e adus la 48 kHz și nota rămâne aceeași', () => {
  for (const sr of [44100, 16000, 22050]) {
    const m = through([QUIET, { sec: 1.8, midi: 57 }, QUIET], { kind: 'nota', target: 'La3' }, { sr });
    assert.equal(m.heard, 'La³', `${sr} Hz`);
    between(m, 'center', -4, 4, `${sr} Hz`);
  }
  assert.equal(resample(new Float32Array(1600), 16000, 48000).length, 4800);
});

test('voci diferite: bas pe „u”, bariton, tenor, sopran pe „i”; nota e auzită în octava ei, fără salturi de octavă', () => {
  const cases: [string, number, string, SingOpts['vowel']][] = [['bas', 40, 'Mi²', 'u'], ['bariton', 45, 'La²', 'a'], ['tenor', 57, 'La³', 'a'], ['sopran', 72, 'Do⁵', 'i'], ['sopran sus', 79, 'Sol⁵', 'a']];
  for (const [who, midi, name, vowel] of cases) {
    const m = through([QUIET, { sec: 2, midi }, QUIET], { kind: 'nota' }, { vowel });
    assert.equal(m.heard, name, who);
    assert.equal(m.octaveErrors, 0, `${who}: fără salturi de octavă`);
    between(m, 'center', -4, 4, who);
    between(m, 'held', 1.8, 2.1, who);
    between(m, 'voiced', 0.66, 0.75, who);
    assert.equal(m.vibKind, 'none', `${who}: tremurul firesc al vocii nu e luat drept vibrato`);
    assert.equal(m.ok, true, who);
  }
});

test('vibrato real: viteza iese exact, amplitudinea ceva mai mică decât cea cântată, centrul rămâne pe notă', () => {
  // +8 cenți față de La³, vibrato 5,5 pe secundă, ±45 de cenți
  const m = through([QUIET, { sec: 3, midi: 57.08, vib: { rate: 5.5, extent: 45 } }, QUIET], { kind: 'nota', target: 'La3' });
  between(m, 'vibRate', 5.3, 5.7, 'viteza');
  // fereastra de 43 ms netezește vârfurile: aplicația arată cam 85% din amplitudinea reală
  between(m, 'vibExtent', 34, 45, 'amplitudinea');
  between(m, 'center', 3, 13, 'centrul');
  assert.equal(m.vibKind, 'natural');
  assert.equal(m.ok, true, 'vibrato-ul nu strică nota');
  // lent și larg, ca o legănare
  const wobble = through([QUIET, { sec: 3, midi: 57, vib: { rate: 3.7, extent: 80 } }, QUIET], { kind: 'nota', target: 'La3' });
  assert.equal(wobble.vibKind, 'slow');
  // ton drept, apoi liber
  const rel = through([QUIET, { sec: 4.4, midi: 57, vib: { rate: 5.7, extent: 50, from: 2.2 } }, QUIET], { kind: 'nota', target: 'La3' });
  assert.deepEqual([rel.straightFirst, rel.vibLater], [true, true]);
});

// Găsit de acest test: când vibrato-ul pornește după o secundă (cum se întâmplă des), analiza număra și micile treceri
// din partea dreaptă a notei, iar viteza ieșea 4,9–5,0 în loc de 5,6. Reparat în v0.10.0: vibrato() din analysis.ts ia doar
// cel mai lung șir de oscilații mari. Mai multe cazuri: node tests/diag/vibrato.ts
test('vibrato care pornește târziu: viteza și amplitudinea rămân cele cântate', () => {
  for (const from of [0.8, 1.2, 2]) {
    const m = through([QUIET, { sec: 4, midi: 57, vib: { rate: 5.6, extent: 50, from } }, QUIET], { kind: 'nota', target: 'La3' });
    between(m, 'vibRate', 5.35, 5.85, `viteza, vibrato pornit la ${from} s`);
    between(m, 'vibExtent', 37, 50, `amplitudinea, vibrato pornit la ${from} s`);
  }
});

test('greșelile se văd: nota care coboară, atacul de jos, nota cu un sfert de ton prea jos', () => {
  const drift = through([QUIET, { sec: 3.5, midi: (t) => 57 - 0.12 * t }, QUIET], { kind: 'nota', target: 'La3' });
  between(drift, 'drift', -14, -10, 'coboară 12 cenți pe secundă');
  assert.equal(drift.ok, false);
  const scoop = through([QUIET, { sec: 2.5, midi: (t) => 57 - 1.5 * Math.max(0, 1 - t / 0.3) }, QUIET], { kind: 'nota', target: 'La3' });
  between(scoop, 'scoop', -150, -60, 'atac de jos');
  between(scoop, 'onset', 0.15, 0.35, 'intră pe notă după un sfert de secundă');
  between(scoop, 'center', -3, 3, 'după atac nota e curată');
  const flat = through([QUIET, { sec: 2, midi: 56.55 }, QUIET], { kind: 'nota', target: 'La3' });
  between(flat, 'center', -49, -41, 'un sfert de ton prea jos');
  assert.equal(flat.ok, false);
  assert.equal(flat.heard, 'La³');
});

test('condiții grele: cameră zgomotoasă, telefonul departe, brum; fără voce nu apare nicio notă', () => {
  const spec: Spec = { kind: 'nota', target: 'La3' };
  const noisy = through([QUIET, { sec: 2, midi: 57 }, QUIET], spec, { room: 0.008 });
  between(noisy, 'center', -5, 5, 'voce în zgomot');
  assert.equal(noisy.octaveErrors, 0);
  const far = through([QUIET, { sec: 2, midi: 57 }, QUIET], spec, { level: 0.008 });
  between(far, 'center', -5, 5, 'telefonul departe');
  between(far, 'held', 1.7, 2.1, 'telefonul departe');
  const breathy = through([QUIET, { sec: 2, midi: 57 }, QUIET], spec, { breath: 0.35 });
  between(breathy, 'center', -6, 6, 'voce cu mult aer');
  // sub pragul microfonului aplicația nu aude nimic: mai bine tăcere decât o notă inventată
  assert.equal(through([QUIET, { sec: 2, midi: 57 }, QUIET], spec, { level: 0.0012, room: 0.0004, hum: 0.0002 }).voiced, 0, 'voce sub prag');
  for (const [what, o] of [['cameră liniștită', {}], ['cameră zgomotoasă', { room: 0.01, hum: 0.001 }], ['brum puternic de rețea', { room: 0.001, hum: 0.006 }]] as [string, SingOpts][]) {
    const m = measure(waveToRaw({ samples: room(2, o), sampleRate: 48000 }), { kind: 'zgomot' });
    assert.equal(m.voiced, 0, `${what}: nicio notă`);
    assert.equal(m.heard, null);
  }
});

/** Piano, forte, piano: 14 dB în sus și înapoi, în șase secunde. */
const swell = (t: number): number => 10 ** ((-14 * Math.abs(t - 3)) / 3 / 20);

test('messa di voce: crescendo și decrescendo măsurate, vârful la mijloc, nota care urcă în forte e prinsă', () => {
  const m = through([QUIET, { sec: 6, midi: 57, amp: swell }, QUIET], { kind: 'messa', target: 'La3' });
  between(m, 'rise', 10, 14, 'crescendo');
  between(m, 'fall', 10, 14, 'decrescendo');
  between(m, 'peakAt', 0.4, 0.6, 'vârful');
  between(m, 'pitchShift', -5, 5, 'intonația pe loc');
  const sharp = through([QUIET, { sec: 6, midi: (t) => 57 + 0.3 * (1 - Math.abs(t - 3) / 3), amp: swell }, QUIET], { kind: 'messa', target: 'La3' });
  between(sharp, 'pitchShift', 20, 30, 'urcă 30 de cenți în forte');
});

// Găsit de acest test: messa() compara mediana a 0,8 s din forte cu mediana primelor 0,8 s. Cu vibrato larg (±70 de cenți e
// obișnuit la cântul clasic) mediana pe atât de puține oscilații se muta singură, iar aplicația spunea „În forte ai coborât”
// deși nota stătea pe loc. Tot de aici pica din când în când testul pe ecran al messei. Reparat în v0.10.0: centrul se ia
// de pe curba netezită, fără vibrato.
test('messa di voce cu vibrato larg: intonația pe loc nu e luată drept coborâre, iar urcarea adevărată tot se vede', () => {
  for (const rate of [5, 5.5, 6]) {
    for (const extent of [50, 70, 90]) {
      const m = through([QUIET, { sec: 6, midi: 57, amp: swell, vib: { rate, extent } }, QUIET], { kind: 'messa', target: 'La3' });
      between(m, 'pitchShift', -6, 6, `vibrato de ${rate} pe secundă, ±${extent} de cenți`);
    }
  }
  const sharp = through([QUIET, { sec: 6, midi: (t) => 57 + 0.3 * (1 - Math.abs(t - 3) / 3), amp: swell, vib: { rate: 5.5, extent: 60 } }, QUIET], { kind: 'messa', target: 'La3' });
  between(sharp, 'pitchShift', 17, 30, 'urcă 30 de cenți în forte, cu vibrato');
});

test('sirena: alunecarea legată trece, saltul și oprirea sunt numărate', () => {
  const up = (t: number) => 48 + 14 * Math.sin((Math.PI * t) / 5);
  const ok = through([QUIET, { sec: 5, midi: up, amp: 0.7 }, QUIET], { kind: 'sirena' }, { vowel: 'u' });
  between(ok, 'span', 12, 14, 'o nonă de la Do³');
  assert.deepEqual([ok.gaps, ok.jumps, ok.ok], [0, 0, true]);
  const crack = through([QUIET, { sec: 2.5, midi: (t) => 48 + 3.6 * t, amp: 0.7 }, { sec: 2.5, midi: (t) => 62 - 3.6 * t, amp: 0.7 }, QUIET], { kind: 'sirena' }, { vowel: 'u' });
  assert.deepEqual([crack.jumps, crack.gaps, crack.ok], [1, 0, false], 'vocea sare o cvartă la mijloc');
  const stop = through([QUIET, { sec: 2, midi: (t) => 48 + 3.6 * t, amp: 0.7 }, { sec: 0.5, midi: null }, { sec: 2, midi: (t) => 55 - 3.6 * t, amp: 0.7 }, QUIET], { kind: 'sirena' }, { vowel: 'u' });
  assert.deepEqual([stop.gaps, stop.ok], [1, false], 'sunetul se oprește o jumătate de secundă');
});

test('atacul curat: cinci note scurte, una prea sus; o singură notă lungă nu trece', () => {
  const segs: Seg[] = [QUIET];
  for (let i = 0; i < 5; i++) segs.push({ sec: 0.22, midi: 57 + (i === 3 ? 0.4 : 0) }, { sec: 0.3, midi: null });
  const m = through(segs, { kind: 'staccato', target: 'La3' });
  assert.deepEqual([m.count, m.onPitch, m.ok], [5, 4, true]);
  between(m, 'noteDur', 0.17, 0.27, 'durata notelor');
  between(m, 'spread', 30, 50, 'a patra notă e cu 40 de cenți mai sus');
  const one = through([QUIET, { sec: 1.8, midi: 57 }, QUIET], { kind: 'staccato', target: 'La3' });
  assert.deepEqual([one.count, one.ok], [1, false]);
});

test('suflul lung: secundele, nota care coboară, volumul care se stinge', () => {
  const even = through([QUIET, { sec: 6, midi: 57, amp: (t) => 1 - 0.02 * t }, QUIET], { kind: 'suflu', target: 'La3' });
  between(even, 'breathSec', 5.8, 6.1, 'șase secunde');
  between(even, 'drift', -6, 6, 'nota pe loc');
  between(even, 'fade', -2.5, 0.5, 'volum aproape egal');
  assert.equal(even.ok, true);
  // −15 dB și −40 de cenți până la capăt
  const dying = through([QUIET, { sec: 6, midi: (t) => 57 - 0.07 * t, amp: (t) => 10 ** ((-15 * t) / 6 / 20) }, QUIET], { kind: 'suflu', target: 'La3' });
  between(dying, 'fade', -13, -7, 'se stinge');
  between(dying, 'drift', -46, -30, 'coboară');
  assert.equal(dying.ok, false);
});

test('„expect”: interval pentru numere, egalitate pentru rest, toate nepotrivirile deodată', () => {
  const m: Measures = { center: -12, vibRate: null, heard: 'La³', ok: true };
  assert.deepEqual(check(m, { center: [-15, -5], vibRate: null, heard: 'La³', ok: true }), []);
  assert.deepEqual(check(m, { center: [-5, 5], vibRate: [5, 6], heard: 'La²', ok: false, tempo: 3 }), [
    'center: -12, așteptat între -5 și 5',
    'vibRate: null, așteptat între 5 și 6',
    'heard: La³, așteptat La²',
    'ok: true, așteptat false',
    '„tempo” nu e o măsurătoare. Există: center, vibRate, heard, ok',
  ]);
  assert.deepEqual([targetMidi('La3'), targetMidi('Sol#2'), targetMidi('Sib4'), targetMidi('A3'), targetMidi(57)], [57, 44, 70, 57, 57]);
  assert.throws(() => targetMidi('H3'), /Notă invalidă/);
  // propunerea de pornire trece pe propria înregistrare și e destul de strânsă cât să prindă o notă falsă
  const good = through([QUIET, { sec: 2.5, midi: 57, vib: { rate: 5.5, extent: 45 } }, QUIET], { kind: 'nota', target: 'La3' });
  const exp = suggest(good, 'nota');
  assert.deepEqual(check(good, exp), []);
  assert.deepEqual(Object.keys(exp), ['voiced', 'heard', 'octaveErrors', 'held', 'center', 'drift', 'vibRate', 'vibExtent', 'vibKind', 'ok']);
  const flat = through([QUIET, { sec: 2, midi: 56.7 }, QUIET], { kind: 'nota', target: 'La3' });
  assert.ok(check(flat, exp).some((p) => p.startsWith('center:')), 'nota cu 30 de cenți mai jos nu trece de „expect”-ul celei bune');
  assert.deepEqual(suggest({ voiced: 0, heard: null, octaveErrors: 0 }, 'zgomot'), { voiced: [0, 0.02] });
});

test('dosarul de înregistrări: fiecare WAV cu JSON-ul lui; lipsurile și nepotrivirile sunt spuse pe nume', () => {
  const dir = mkdtempSync(join(tmpdir(), 'voce-wave-'));
  try {
    const note = encodeWav(sing([{ sec: 0.2, midi: null }, { sec: 1.5, midi: 57 }, { sec: 0.2, midi: null }], { sr: 44100 }), 44100);
    const put = (name: string, spec: unknown) => {
      writeFileSync(join(dir, `${name}.wav`), note);
      if (spec !== undefined) writeFileSync(join(dir, `${name}.json`), typeof spec === 'string' ? spec : JSON.stringify(spec));
    };
    put('a-buna', { kind: 'nota', target: 'La3', note: 'sintetic', expect: { heard: 'La³', center: [-5, 5], ok: true } });
    put('b-gresita', { kind: 'nota', target: 'Sol3', expect: { center: [-5, 5], ok: true } });
    put('c-fara-json', undefined);
    put('d-fel-necunoscut', { kind: 'tril', expect: { ok: true } });
    put('e-fara-expect', { kind: 'nota' });
    put('f-json-stricat', '{ kind: nota');
    writeFileSync(join(dir, 'g-nu-e-wav.wav'), 'ftypM4A acesta e un m4a redenumit, nu un wav adevărat, dar are destui octeți');
    writeFileSync(join(dir, 'g-nu-e-wav.json'), JSON.stringify({ kind: 'nota', expect: { ok: true } }));
    writeFileSync(join(dir, 'README.md'), 'nu e înregistrare');
    const res = runFixtures(dir);
    assert.deepEqual(res.map((r) => r.name), ['a-buna', 'b-gresita', 'c-fara-json', 'd-fel-necunoscut', 'e-fara-expect', 'f-json-stricat', 'g-nu-e-wav']);
    const by = Object.fromEntries(res.map((r) => [r.name, r.problems]));
    assert.deepEqual(by['a-buna'], []);
    assert.equal(by['b-gresita'].length, 2, 'La³ cântat, Sol³ cerut: centrul și verdictul nu se potrivesc');
    assert.match(by['b-gresita'][0], /^center: 200, așteptat între -5 și 5$/);
    assert.match(by['c-fara-json'][0], /lipsește c-fara-json\.json; fă-l cu: npm run wave -- .*c-fara-json\.wav/);
    assert.match(by['d-fel-necunoscut'][0], /kind „tril” necunoscut; alege din: nota, messa, sirena, staccato, suflu, zgomot/);
    assert.match(by['e-fara-expect'][0], /„expect” e gol/);
    assert.ok(by['f-json-stricat'][0].length > 0);
    assert.match(by['g-nu-e-wav'][0], /nu e un fișier WAV/);
    assert.deepEqual(runFixtures(join(dir, 'nu-exista')), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const real = runFixtures(REAL);
test(`înregistrările reale din ${REAL}: ce măsoară aplicația se potrivește cu ce s-a cântat`, { skip: real.length ? false : `nicio înregistrare reală încă; vezi ${REAL}/README.md` }, (t) => {
  for (const r of real) {
    t.diagnostic(`${r.name}${r.spec?.note ? ` (${r.spec.note})` : ''}: ${r.problems.length ? 'NU' : 'da'} ${JSON.stringify(r.measures)}`);
    assert.deepEqual(r.problems, [], `${r.name}.wav`);
  }
});
