// Al doilea val de exerciții din carte: capitolele care nu aveau niciun exercițiu ghidat și verificările uneltelor noi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GUIDED } from '../src/scena/guided.ts';
import { exById } from '../src/scena/catalog.ts';
import {
  FLOW_SEC, GAP_SEC, JOINTS, LENS, VOWELS, centi, continuity, doseVerdict, flowAt, flowVerdict, lensNote, lineVerdict, serveVerdict,
  superCheck, superText, vowelRows, vowelVerdict,
} from '../src/scena/gcheck2.ts';
import type { LineFrame } from '../src/scena/gcheck2.ts';

const WAVE2 = ['privitor', 'linie', 'supratema', 'mercur', 'vocale', 'perspectiva'];

test('valul 2: șase capitole noi din carte, fiecare cu unealta lui', () => {
  const g2 = WAVE2.map((id) => GUIDED.find((g) => g.id === id)!);
  assert.ok(g2.every(Boolean));
  assert.deepEqual(g2.map((g) => exById(g.ex!)!.ch), ['1-IV', '1-XIII', '1-XV', '2-IV', '2-V', '2-VII']);
  const before = new Set(GUIDED.filter((g) => g.ex && !WAVE2.includes(g.id)).map((g) => exById(g.ex!)!.ch));
  for (const g of g2) assert.ok(!before.has(exById(g.ex!)!.ch), `${g.id}: capitolul nu avea exercițiu ghidat`);
  const tools = g2.map((g) => g.steps.map((s) => s.do).filter(Boolean));
  assert.deepEqual(tools, [['lens'], ['line-a', 'line-b'], ['super', 'serve'], ['flow'], ['vowels'], ['dose']]);
  for (const g of g2) for (const s of g.steps) if (s.do) assert.equal(s.sec, 0, `${g.id}: pasul cu unealtă merge în ritmul tău`);
});

/** Cadre la 50 pe secundă din bucăți [secunde, sunet]. */
const frames = (pat: [number, boolean][], fps = 50): LineFrame[] => {
  const out: LineFrame[] = [];
  let t = 3;
  for (const [d, on] of pat) for (let i = 0; i < Math.round(d * fps); i++) {
    out.push({ t, on });
    t += 1 / fps;
  }
  return out;
};

test('linia: opririle se numără doar între primul și ultimul sunet, consoanele scurte nu contează', () => {
  const sep = continuity(frames([[0.4, false], [0.5, true], [0.5, false], [0.5, true], [0.5, false], [0.5, true], [0.6, false]]))!;
  assert.deepEqual(sep, { pct: 60, gaps: 2, sec: 2.5 });
  const leg = continuity(frames([[0.2, false], [2.5, true], [0.1, false], [1, true], [0.3, false]]))!;
  assert.equal(leg.gaps, 0, `o tăcere sub ${GAP_SEC} s nu e oprire`);
  assert.ok(leg.pct >= 95);
  assert.equal(continuity(frames([[2, false]])), null, 'fără sunet nu avem ce măsura');
  assert.equal(continuity(frames([[1, false], [0.2, true], [1, false]])), null, 'un sunet prea scurt nu e o frază');
  const v = lineVerdict(sep, leg);
  assert.ok(v.ok);
  assert.match(v.text, /nicio oprire.*Separat aveai 2 opriri/);
  assert.equal(lineVerdict(sep, sep).ok, false);
  assert.match(lineVerdict(sep, sep).text, /s-a rupt de 2 ori/);
  assert.match(lineVerdict({ pct: 50, gaps: 4, sec: 4 }, { pct: 80, gaps: 1, sec: 4 }).text, /Mai legat.*o?prire față de 4/);
  assert.match(lineVerdict(null, { pct: 70, gaps: 0, sec: 3 }).text, /doar 70%/);
  assert.match(lineVerdict(null, null).text, /Nu am auzit/);
});

test('vocalele: fiecare față de mijlocul celorlalte, octava nu contează, cea care cade iese în evidență', () => {
  const rows = vowelRows([
    { v: 'A', midi: 60, db: -20 }, { v: 'E', midi: 60.05, db: -21 }, { v: 'I', midi: 59.7, db: -27 }, { v: 'O', midi: 60.02, db: -20 }, { v: 'U', midi: 48, db: -22 },
  ]);
  assert.deepEqual(rows.map((r) => r.cents), [0, 5, -30, 2, 0], 'U cu o octavă mai jos e tot aceeași notă');
  assert.equal(rows[2].db, -6);
  const bad = vowelVerdict(rows);
  assert.equal(bad.ok, false);
  assert.match(bad.lines[0], /„I” coboară cu 30 de cenți/);
  assert.match(bad.lines[1], /„I” sună cu 6 dB mai slab/);
  const good = vowelVerdict(vowelRows(VOWELS.map((v, k) => ({ v, midi: 60 + [0, 0.05, -0.05, 0.02, 0][k], db: -20 - (k % 3) }))));
  assert.ok(good.ok);
  assert.match(good.lines[0], /^Vocale egale: cel mult \d+ cenți și \d dB/);
  const miss = vowelRows([{ v: 'A', midi: 60, db: -20 }, { v: 'E', midi: null, db: null }, { v: 'I', midi: 60, db: -20 }, { v: 'O', midi: null, db: null }, { v: 'U', midi: null, db: null }]);
  assert.equal(miss[1].cents, null);
  assert.match(vowelVerdict(miss).lines[0], /Nu am auzit destule vocale/);
  assert.equal(centi(12), '12 cenți');
  assert.equal(centi(30), '30 de cenți');
  assert.equal(centi(100), '100 de cenți');
});

test('supratema: verb, nu stare; bucățile care o servesc', () => {
  assert.deepEqual(superCheck('vreau să fiu fericită'), { kind: 'state', word: 'fericită' });
  assert.equal(superCheck('vreau să-l conving să rămână').kind, 'ok');
  assert.equal(superCheck('vreau să').kind, 'empty');
  assert.equal(superCheck('').kind, 'empty');
  assert.equal(superText('îl conving'), 'vreau să îl conving');
  assert.equal(superText('Vreau să plec.'), 'Vreau să plec');
  assert.equal(superText('să-l opresc'), 'vreau să-l opresc');
  assert.equal(superText('să plec'), 'vreau să plec');
  assert.match(serveVerdict([true, true, true]), /Toate bucățile/);
  assert.match(serveVerdict([true, false, true, true]), /^3 din 4.*La bucata 2:/);
  assert.match(serveVerdict([true, false, false, true]), /La bucățile 2 și 3:/);
  assert.match(serveVerdict([false, false, true]), /^Doar 1 din 3.*prea îngustă/);
  assert.match(serveVerdict([true, null]), /^Alege/);
});

test('dozarea: un singur vârf, nu în prima bucată', () => {
  assert.equal(doseVerdict([1, 2, 0]).kind, 'todo');
  assert.equal(doseVerdict([3, 3, 3]).kind, 'flat');
  assert.equal(doseVerdict([5, 3, 2]).kind, 'front');
  assert.equal(doseVerdict([5, 3, 5]).kind, 'front', 'chiar dacă vârful revine la final, începutul e deja la maximum');
  assert.match(doseVerdict([2, 5, 5, 3]).text, /2 vârfuri.*bucățile 2 și 3/);
  assert.equal(doseVerdict([2, 5, 3, 3, 2]).kind, 'early');
  assert.match(doseVerdict([2, 3, 5, 3]).text, /la bucata 3 din 4/);
  assert.equal(doseVerdict([2, 3, 4, 5]).kind, 'good');
  assert.equal(doseVerdict([2, 4, 3]).kind, 'good', 'la trei bucăți, mijlocul e un vârf bun');
});

test('imaginația și mercurul', () => {
  assert.equal(LENS.length, 3);
  assert.match(lensNote(2), /eu sunt/);
  assert.notEqual(lensNote(0), lensNote(1));
  assert.deepEqual(JOINTS, ['degete', 'palmă', 'încheietură', 'cot', 'umăr']);
  assert.deepEqual(flowAt(0), { pos: 0, joint: 0, passes: 0, up: true });
  assert.equal(flowAt(FLOW_SEC / 2).joint, 2, 'la jumătatea drumului picătura e la încheietură');
  assert.deepEqual(flowAt(FLOW_SEC), { pos: 1, joint: 4, passes: 1, up: false });
  assert.equal(flowAt(FLOW_SEC * 1.5).pos, 0.5);
  assert.equal(flowAt(FLOW_SEC * 2).passes, 2);
  assert.match(flowVerdict(1, 0), /cel puțin un drum/);
  assert.match(flowVerdict(4, 0), /fără nicio întrerupere/);
  assert.match(flowVerdict(4, 1), /o?\s?întrerupere\. Unde se rupe/);
  assert.match(flowVerdict(4, 2, { passes: 4, breaks: 4 }), /Mai lin decât data trecută/);
  assert.match(flowVerdict(4, 3, { passes: 4, breaks: 1 }), /Data trecută a curs mai bine/);
});
