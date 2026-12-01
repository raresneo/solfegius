// „Începe aici”, explicat pentru începători: la ce ajută fiecare exercițiu, de ce faci fiecare pas,
// și verificările din uneltele interactive (verbe, ritm real față de mimă, harta încordării).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DO_KINDS, GUIDED } from '../src/scena/guided.ts';
import { LADDER, REVIEW_DAYS, cue, nextReview, paceVerdict, quizOrder, stateWord, suggestStep, topParts, tracVerdict, verses } from '../src/scena/gcheck.ts';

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
  assert.equal(n, 66 + 37 + 33, '66 din primul val din carte, 37 din al doilea, 33 din cercetare');
});

test('uneltele interactive: toate sunt folosite, perechile stau în același exercițiu și în ordine', () => {
  const where = new Map<string, string[]>();
  for (const g of GUIDED) for (const s of g.steps) if (s.do) where.set(s.do, [...(where.get(s.do) ?? []), g.id]);
  assert.deepEqual([...where.keys()].sort(), [...DO_KINDS].sort());
  const pairs: [string, string][] = [['watch-real', 'watch-mime'], ['ease-effort', 'ease-free'], ['trac-before', 'trac-after'], ['marks', 'thoughts'], ['rec-1', 'compare'], ['lib-text', 'lib-quiz'], ['line-a', 'line-b'], ['super', 'serve']];
  for (const g of GUIDED) {
    const ks = g.steps.map((s) => s.do);
    for (const [a, b] of pairs) {
      if (!ks.includes(b as never)) continue;
      assert.ok(ks.indexOf(a as never) >= 0 && ks.indexOf(a as never) < ks.indexOf(b as never), `${g.id}: ${a} înainte de ${b}`);
    }
  }
  const once = ['tension', 'returns', 'count5', 'verbs', 'key', 'guess', 'ladder', 'lib-plan', 'lens', 'line-a', 'line-b', 'super', 'serve', 'flow', 'vowels', 'dose'];
  for (const k of once) assert.equal(where.get(k)?.length, 1, `${k} apare o singură dată`);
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

test('libretul: versuri, indiciu, ordine fără repetări și zilele recapitulării', () => {
  assert.deepEqual(verses(' Una furtiva lagrima \n\n negli occhi spuntò '), ['Una furtiva lagrima', 'negli occhi spuntò']);
  assert.equal(cue('Una furtiva lagrima'), 'Una …');
  assert.equal(cue('quelle festose giovani invidiar sembrò'), 'quelle …');
  assert.equal(cue('m-ama sì m-ama lo vedo lo vedo'), 'm-ama sì …');
  let x = 0.3;
  const rnd = () => (x = (x * 9301 + 49297) % 233280 / 233280);
  const o = quizOrder(8, 5, rnd);
  assert.equal(o.length, 5);
  assert.equal(new Set(o).size, 5);
  assert.ok(o.every((i) => i >= 0 && i < 8));
  assert.equal(quizOrder(3, 5).length, 3);
  assert.equal(nextReview([]), null);
  const d0 = Date.UTC(2026, 11, 1);
  assert.deepEqual(REVIEW_DAYS, [1, 3, 7, 14, 30]);
  assert.equal(nextReview([d0])!.days, 1);
  assert.equal(nextReview([d0, d0 + 1, d0 + 2])!.days, 7);
  assert.equal(nextReview(Array.from({ length: 9 }, (_, i) => d0 + i))!.days, 30);
  assert.equal(nextReview([d0])!.at, d0 + 86_400_000);
});

test('tracul și scara expunerii', () => {
  assert.match(tracVerdict(7, 3), /scăzut cu 4/);
  assert.match(tracVerdict(5, 4), /1 punct\./);
  assert.match(tracVerdict(5, 5), /la fel/);
  assert.match(tracVerdict(4, 6), /coboară/);
  assert.equal(LADDER.length, 8);
  assert.equal(suggestStep([]), 0);
  assert.equal(suggestStep([{ step: 2, after: 6 }]), 2);
  assert.equal(suggestStep([{ step: 2, after: 4 }, { step: 2, after: 3 }]), 3);
  assert.equal(suggestStep([{ step: 7, after: 2 }, { step: 7, after: 1 }]), 7);
});
