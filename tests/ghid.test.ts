// „Începe aici”, explicat pentru începători: la ce ajută fiecare exercițiu, de ce faci fiecare pas,
// și verificările din uneltele interactive (verbe, ritm real față de mimă, harta încordării).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DO_KINDS, GUIDED } from '../src/scena/guided.ts';
import { paceVerdict, stateWord, topParts } from '../src/scena/gcheck.ts';

test('fiecare exercițiu spune la ce te ajută, ce antrenezi, la ce folosește pe scenă și cum știi că a mers', () => {
  for (const g of GUIDED) {
    assert.ok(g.helps.length >= 3 && g.helps.length <= 5, `${g.id}: 3–5 puncte la „te ajută”`);
    for (const x of g.helps) assert.match(x, /^să[ -]/, `${g.id}: „${x}” continuă „Acest exercițiu te ajută”`);
    for (const k of ['skill', 'stage', 'sign'] as const) assert.ok(g[k].length >= 40, `${g.id}: ${k} prea scurt`);
  }
});

test('fiecare pas are „de ce”, diferit de instrucțiune și încheiat cu punct', () => {
  let n = 0;
  for (const g of GUIDED) {
    for (const s of g.steps) {
      n++;
      assert.ok(s.why.length >= 30, `${g.id}: „de ce” prea scurt la „${s.say}”`);
      assert.notEqual(s.why, s.say);
      assert.match(s.why, /[.!?]$/);
    }
  }
  assert.equal(n, 66);
});

test('uneltele interactive: fiecare apare o dată, perechile stau în același exercițiu', () => {
  const where = new Map<string, string>();
  for (const g of GUIDED) for (const s of g.steps) if (s.do) {
    assert.ok(!where.has(s.do), `${s.do} apare de două ori`);
    where.set(s.do, g.id);
  }
  assert.deepEqual([...where.keys()].sort(), [...DO_KINDS].sort());
  assert.equal(where.get('watch-mime'), where.get('watch-real'));
  assert.equal(where.get('ease-free'), where.get('ease-effort'));
  const banii = GUIDED.find((g) => g.id === 'banii')!;
  for (const s of banii.steps) if (s.do?.startsWith('watch')) assert.equal(s.sec, 0, 'cronometrul tău decide cât durează');
});

test('verbe, nu stări', () => {
  assert.equal(stateWord('trist'), 'trist');
  assert.equal(stateWord('mă simt supărată'), 'supărată');
  assert.equal(stateWord('vreau să fiu fericit'), 'fericit');
  assert.equal(stateWord('vreau să conving'), null);
  assert.equal(stateWord('vreau să-i alin durerea'), null);
  assert.equal(stateWord(''), null);
});

test('ritmul fără obiect față de cel real și harta încordării', () => {
  assert.deepEqual(paceVerdict(50, 48), { kind: 'same', pct: 4 });
  assert.equal(paceVerdict(50, 30).kind, 'fast');
  assert.equal(paceVerdict(40, 60).kind, 'slow');
  assert.deepEqual(topParts([['maxilar', 'umeri'], ['maxilar'], ['gât', 'maxilar', 'maxilar']])[0], ['maxilar', 3]);
});
