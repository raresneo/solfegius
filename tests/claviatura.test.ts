import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isBlackKey, keySpots, keyboardRange, whiteCount } from '../src/lib/keys.ts';
import { renderStaff } from '../src/lib/staff.ts';
import { parseMelody } from '../src/lib/notation.ts';
import { GLYPHS, UNITS_PER_SPACE } from '../src/lib/glyphs.ts';
import { parseNote } from '../src/lib/theory.ts';
import { CHAPTERS } from '../src/data/curriculum.ts';

test('claviatura: întinderea cuprinde notele, are cel puțin opt clape albe și capete albe', () => {
  assert.deepEqual(keyboardRange([60, 62, 64, 65, 67]), [60, 72]);
  assert.deepEqual(keyboardRange([59, 72]), [59, 72]);
  assert.deepEqual(keyboardRange([61, 70]), [60, 72]);
  assert.deepEqual(keyboardRange([57, 76]), [57, 76]);
  assert.deepEqual(keyboardRange([]), [60, 72]);
  for (const [a, b] of [keyboardRange([66]), keyboardRange([49, 51]), keyboardRange([70, 85])]) {
    assert.ok(!isBlackKey(a) && !isBlackKey(b));
    assert.ok(whiteCount(keySpots(a, b)) >= 8);
  }
});

test('claviatura: o octavă are 8 clape albe și 5 negre, fiecare neagră între albele ei', () => {
  const s = keySpots(60, 72);
  assert.equal(whiteCount(s), 8);
  const black = s.filter((k) => k.black);
  assert.deepEqual(black.map((k) => k.midi), [61, 63, 66, 68, 70]);
  // Do♯ stă pe muchia dintre Do (locul 0) și Re (locul 1), puțin spre stânga; Sol♯ exact pe muchie
  assert.ok(black[0].at > 0.85 && black[0].at < 1);
  assert.equal(black[3].at, 5);
  assert.ok(black[4].at > 6 && black[4].at < 6.15);
  assert.deepEqual(s.filter((k) => !k.black).map((k) => k.at), [0, 1, 2, 3, 4, 5, 6, 7]);
});

test('claviatura: toate exercițiile de citire încap pe ecranul telefonului fără derulare (cel mult 12 clape albe)', () => {
  const pools = CHAPTERS.flatMap((c) => c.lessons.flatMap((l) => l.exercises.filter((e) => e.kind === 'notes').map((e) => (e as { pool: string[] }).pool)));
  assert.ok(pools.length >= 5);
  for (const pool of pools) {
    const [a, b] = keyboardRange(pool.map((p) => parseNote(p).midi));
    assert.ok(whiteCount(keySpots(a, b)) <= 12, pool.join(' '));
  }
});

test('partitura: semnele sunt contururi gravate, nu litere dintr-un font', () => {
  const m = parseMelody('C4q D4e E4e F#4h | Bb4q. re rq G5q | A5s G5s rs F5s rh.', [4, 4]);
  const out = renderStaff({ notes: m.notes, time: m.time, width: 360 });
  assert.ok(!out.svg.includes('<text') || !/[♯♭]/.test(out.svg), 'alterațiile nu mai sunt caractere');
  assert.ok(!out.svg.includes('<ellipse'), 'capetele de notă nu mai sunt elipse');
  assert.ok(out.svg.includes(GLYPHS.gClef.d.slice(0, 40)), 'cheia sol gravată');
  assert.ok(out.svg.includes(GLYPHS.accidentalSharp.d.slice(0, 40)), 'diezul gravat');
  assert.ok(out.svg.includes(GLYPHS.accidentalFlat.d.slice(0, 40)), 'bemolul gravat');
  assert.ok(out.svg.includes(GLYPHS.timeSig4.d.slice(0, 40)), 'cifrele măsurii gravate');
  assert.ok(out.svg.includes(`scale(${10 / UNITS_PER_SPACE})`));
  for (const g of ['rest8th', 'restQuarter', 'rest16th', 'restHalf', 'augmentationDot', 'flag16thDown'] as const) {
    assert.ok(out.svg.includes(GLYPHS[g].d.slice(0, 40)), g);
  }
});

test('partitura: fiecare fel de notă își ia capul potrivit, câte unul pe notă', () => {
  const m = parseMelody('C4w | D4h E4q F4q', [4, 4]);
  const out = renderStaff({ notes: m.notes, time: m.time, width: 360 });
  const count = (d: string) => out.svg.split(d.slice(0, 40)).length - 1;
  assert.equal(count(GLYPHS.noteheadWhole.d), 1);
  assert.equal(count(GLYPHS.noteheadHalf.d), 1);
  assert.equal(count(GLYPHS.noteheadBlack.d), 2);
  assert.equal((out.svg.match(/ data-i="/g) ?? []).length, 4);
});

test('partitura: semnele vin din Bravura și au dimensiuni plauzibile de gravură', () => {
  assert.equal(UNITS_PER_SPACE, 250);
  assert.ok(Math.abs(GLYPHS.noteheadBlack.box[2] - 1.18) < 0.05, 'capul de notă are cam 1,18 spații lățime');
  assert.ok(GLYPHS.gClef.box[3] - GLYPHS.gClef.box[1] > 6.5, 'cheia sol e mai înaltă decât portativul');
  for (const [name, g] of Object.entries(GLYPHS)) assert.ok(g.d.startsWith('M') && g.d.length > 20, name);
});
