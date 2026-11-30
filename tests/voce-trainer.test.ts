// Antrenorul de voce: analiza notei (centru, alunecare, atac, vibrato), messa di voce, adaptarea nivelului și vocalizele.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  adapt, LEVELS, levelOf, messa, messaVerdict, midiName, midiPitch, noteOk, noteStats, pcCents, placeLevel, roots, slotFrames, slots,
  TOL_STEPS, toFrames, vibrato, vibratoNote, workZone,
} from '../src/voce/analysis.ts';
import type { Frame } from '../src/voce/analysis.ts';
import { addLoad, addVibrato, freshVoice, logSession, minTolFor, setLevel } from '../src/voce/store.ts';

/** O notă sintetică la 60 de cadre pe secundă: abatere fixă, alunecare, vibrato și atac. */
function note(o: { dur?: number; offset?: number; drift?: number; vibRate?: number; vibExt?: number; scoop?: number; noise?: number } = {}): Frame[] {
  const { dur = 4, offset = 0, drift = 0, vibRate = 0, vibExt = 0, scoop = 0, noise = 0 } = o;
  const out: Frame[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
  for (let i = 0; i < dur * 60; i++) {
    const t = i / 60;
    const attack = scoop && t < 0.2 ? scoop * (1 - t / 0.2) : 0;
    out.push({ t, cents: offset + drift * t + vibExt * Math.sin(2 * Math.PI * vibRate * t) + attack + noise * rnd() });
  }
  return out;
}

test('nota curată: centru 0, fără alunecare, fără vibrato, reușită la ±20', () => {
  const s = noteStats(note({ noise: 3 }), 20);
  assert.ok(s);
  assert.ok(Math.abs(s.center) <= 2, `centru ${s.center}`);
  assert.equal(s.inTol, 1);
  assert.ok(Math.abs(s.drift) < 2);
  assert.equal(s.vibrato, null);
  assert.ok(noteOk(s, 20));
});

test('vibrato-ul nu e greșeală: ±45 cenți la 5,5 Hz trec la ±20, iar rata și amplitudinea se măsoară', () => {
  const s = noteStats(note({ vibRate: 5.5, vibExt: 45 }), 20);
  assert.ok(s);
  assert.ok(noteOk(s, 20), `inTol ${s.inTol}, centru ${s.center}`);
  assert.ok(s.vibrato);
  assert.ok(Math.abs(s.vibrato.rate - 5.5) <= 0.3, `rata ${s.vibrato.rate}`);
  assert.ok(Math.abs(s.vibrato.extent - 45) <= 6, `amplitudinea ${s.vibrato.extent}`);
});

test('vibrato: zgomotul mic nu e luat drept vibrato, tremolo-ul prea rapid nici el', () => {
  assert.equal(vibrato(note({ noise: 4 })), null);
  assert.equal(vibrato(note({ vibRate: 12, vibExt: 30 })), null);
});

test('alunecarea: nota care coboară 10 cenți pe secundă e prinsă', () => {
  const s = noteStats(note({ drift: -10 }), 50);
  assert.ok(s);
  assert.ok(s.drift <= -8 && s.drift >= -12, `drift ${s.drift}`);
});

test('atacul de jos: primele 0,2 s sub notă dau scoop negativ, dar centrul rămâne pe notă', () => {
  const s = noteStats(note({ scoop: -90 }), 20);
  assert.ok(s);
  assert.ok(s.scoop <= -40, `scoop ${s.scoop}`);
  assert.ok(Math.abs(s.center) <= 2);
});

test('nota falsă: 35 de cenți peste e respinsă la ±20 și acceptată la ±50', () => {
  const s = noteStats(note({ offset: 35 }), 20);
  assert.ok(s);
  assert.equal(s.center, 35);
  assert.ok(!noteOk(s, 20));
  assert.ok(noteOk(noteStats(note({ offset: 35 }), 50), 50));
  assert.equal(noteStats(note({ dur: 0.1 }), 20), null, 'prea puțin sunet');
});

test('cenți fără octavă și cadre dintr-un interval', () => {
  assert.equal(pcCents(60, 60), 0);
  assert.equal(Math.round(pcCents(48.2, 60)), 20, 'o octavă mai jos tot e Do');
  assert.equal(Math.round(pcCents(59.7, 60)), -30);
  const raw = [{ t: 0, midi: 60.1, db: -20 }, { t: 0.5, midi: null, db: -60 }, { t: 1, midi: 72.3, db: -18 }, { t: 2, midi: 60, db: -18 }];
  const fr = toFrames(raw, 60, 0, 1.5);
  assert.equal(fr.length, 2);
  assert.equal(Math.round(fr[1].cents), 30);
  assert.equal(Math.round(toFrames(raw, 60, 0, 1.5, true)[1].cents), 1230);
});

test('messa di voce: crește și scade în jur de 10 dB, vârful la mijloc, intonația pe loc', () => {
  const fr = note({ dur: 6 }).map((f) => ({ ...f, db: -40 + 10 * (1 - Math.abs(f.t - 3) / 3) }));
  const m = messa(fr);
  assert.ok(m);
  assert.ok(m.rise >= 8 && m.fall >= 8, `${m.rise} / ${m.fall}`);
  assert.ok(m.peakAt >= 0.4 && m.peakAt <= 0.6);
  assert.ok(Math.abs(m.pitchShift) <= 3);
  const v = messaVerdict(m);
  assert.match(v[0], /Crescendo clar/);
  assert.match(v[3], /pe loc/);
  const sharp = messa(note({ dur: 6 }).map((f) => ({ ...f, cents: f.cents + 30 * (1 - Math.abs(f.t - 3) / 3), db: -40 + 10 * (1 - Math.abs(f.t - 3) / 3) })));
  assert.ok(sharp && sharp.pitchShift >= 20, 'urcarea în forte se vede');
  assert.match(messaVerdict(sharp).at(-1) ?? '', /ai urcat/);
});

test('niveluri: 8, toleranța scade sau rămâne, messa de la V5, agilitatea de la V6', () => {
  assert.equal(LEVELS.length, 8);
  for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i].tol <= LEVELS[i - 1].tol);
  assert.equal(LEVELS.findIndex((l) => l.messa) + 1, 5);
  assert.equal(LEVELS.findIndex((l) => l.agility) + 1, 6);
  assert.equal(levelOf(0).n, 1);
  assert.equal(levelOf(99).n, 8);
});

test('adaptarea 3 jos / 1 sus: trei reușite strâng, o greșeală lărgește, nu sub minimul nivelului', () => {
  let a = { tol: 35, streak: 0 };
  a = adapt(a, true);
  a = adapt(a, true);
  assert.equal(a.tol, 35);
  a = adapt(a, true);
  assert.equal(a.tol, 30);
  assert.equal(a.streak, 0);
  a = adapt(a, false);
  assert.equal(a.tol, 35);
  let b = { tol: 25, streak: 2 };
  b = adapt(b, true, 25);
  assert.equal(b.tol, 25, 'minimul nivelului ține');
  assert.equal(adapt({ tol: 50, streak: 0 }, false).tol, 50);
  assert.ok(TOL_STEPS.every((x, i) => i === 0 || x < TOL_STEPS[i - 1]));
});

test('plasarea: abaterea mică și scara curată urcă nivelul, scara proastă îl plafonează, niciodată peste V6', () => {
  assert.equal(placeLevel([60, 55, 70], 0.2, false), 1);
  assert.equal(placeLevel([22, 20, 24], 0.8, false), 3);
  assert.equal(placeLevel([15, 16, 14], 0.9, true), 5);
  assert.equal(placeLevel([5, 6, 7], 1, true), 6);
  assert.equal(placeLevel([5, 6, 7], 0.5, true), 3);
});

test('vocaliza: notele cad pe bătăi, ultima ține două, judecăm doar mijlocul notei', () => {
  const sl = slots([0, 2, 4, 2, 0], 60, 60, 1);
  assert.deepEqual(sl.map((s) => s.midi), [60, 62, 64, 62, 60]);
  assert.equal(sl[1].start, 1);
  assert.equal(sl[4].end - sl[4].start, 2);
  const fr = note({ dur: 3 });
  const mid = slotFrames(fr, sl[1]);
  assert.ok(mid[0].t >= 1.25 && mid[mid.length - 1].t <= 1.9);
  assert.deepEqual(roots([0, 2, 4, 5, 7], 57, 66, 3), [57, 58, 59]);
  assert.deepEqual(roots([0, 12], 60, 65), [60], 'tiparul prea mare pornește tot de jos');
});

test('zona de lucru și numele notelor', () => {
  assert.deepEqual(workZone(48, 72), { low: 50, high: 69 });
  assert.deepEqual(workZone(60, 64), { low: 60, high: 64 });
  assert.equal(midiName(60), 'Do⁴');
  assert.equal(midiName(67), 'Sol⁴');
  assert.equal(midiName(61), 'Do#⁴');
  assert.equal(midiPitch(69), 'A4');
  assert.equal(midiPitch(48), 'C3');
});

test('vibrato-ul comparat cu al tău de obicei, fără normă impusă', () => {
  assert.match(vibratoNote(null, []), /Fără vibrato/);
  assert.match(vibratoNote({ rate: 5.5, extent: 50 }, []), /Strâng încă date/);
  const hist = [{ rate: 5.5, extent: 50 }, { rate: 5.6, extent: 48 }, { rate: 5.4, extent: 52 }];
  assert.match(vibratoNote({ rate: 5.5, extent: 50 }, hist), /La fel ca de obicei/);
  assert.match(vibratoNote({ rate: 6.6, extent: 80 }, hist), /mai rapid decât de obicei și mai larg/);
});

test('profilul: nivel nou resetează toleranța, istoricul e plafonat, minutele se adună pe zi', () => {
  const p = freshVoice();
  setLevel(p, 4);
  assert.equal(p.tol, 25);
  assert.equal(minTolFor(4), 20);
  assert.equal(minTolFor(8), 10);
  for (let i = 0; i < 230; i++) logSession(p, { at: i, kind: 'nota', score: 1 });
  assert.equal(p.sessions.length, 200);
  addVibrato(p, null);
  addVibrato(p, { rate: 5, extent: 40 });
  assert.equal(p.vib.length, 1);
  assert.equal(addLoad(p, 90), 90);
  assert.equal(addLoad(p, 30), 120);
});
