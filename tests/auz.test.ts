// Antrenorul de auz: scrierea notelor în tonalitate, nivelurile, întrebările, adaptarea, plasarea, cântatul din auz.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/lib/random.ts';
import {
  CADENCES, CHORDS, EAR_LEVELS, KINDS, NEED, arpeggio, ask, build, cadenceCtx, confusions, degLabel, evEnd, freshEar, itemLabel, judge,
  keyName, keyOf, kindOf, kindsAt, optLabel, pickId, placeQuestions, placeResult, pool, progress, readyUp, record, setEarLevel, soundOf,
  spell, stablePitch, sungCents, sungDegree, weakest,
} from '../src/auz/core.ts';
import type { Kind } from '../src/auz/core.ts';
import { withCtx } from '../src/auz/play.ts';

const pcs = (root: number, semis: number[]): number[] => semis.map((s) => (root + s) % 12).sort((a, b) => a - b);

test('tonalități: nume și note scrise corect, inclusiv dublu diez', () => {
  assert.equal(keyName(keyOf(2, false)), 'Re major');
  assert.equal(keyName(keyOf(1, false)), 'Re♭ major');
  assert.equal(keyName(keyOf(1, true)), 'do♯ minor');
  assert.equal(spell(keyOf(2, false), 2, 4), 'Fa♯', 'terța în Re major');
  assert.equal(spell(keyOf(5, true), 2, 3), 'La♭', 'terța în fa minor');
  assert.equal(spell(keyOf(8, true), 6, 11), 'Fa×', 'sensibila în sol♯ minor');
  assert.equal(keyOf(7, false).tonic, 55, 'Sol sub Do central');
  assert.equal(keyOf(6, false).tonic, 66);
});

test('treptele în cele trei feluri de numire', () => {
  const re = keyOf(2, false);
  assert.deepEqual(['trepte', 'mobil', 'fix'].map((m) => degLabel('d5', re, m as 'fix')), ['V', 'Sol', 'La']);
  const mi = keyOf(4, true);
  assert.deepEqual(['trepte', 'mobil', 'fix'].map((m) => degLabel('d7', mi, m as 'fix')), ['VII', 'Sol♯', 'Re♯']);
  const doM = keyOf(0, false);
  assert.deepEqual(['db2', 'db3', 'd#4', 'db6', 'db7'].map((o) => degLabel(o, doM, 'fix')), ['Re♭', 'Mi♭', 'Fa♯', 'La♭', 'Si♭']);
  assert.equal(degLabel('d#4', doM, 'trepte'), '♯IV');
});

test('nivelurile: conținutul se adună, fiecare element e la felul lui de exercițiu', () => {
  assert.equal(EAR_LEVELS.length, 8);
  assert.deepEqual(kindsAt(1), ['trepte', 'canta']);
  assert.deepEqual(kindsAt(2), ['trepte', 'canta', 'intervale', 'serii']);
  assert.deepEqual(kindsAt(8), KINDS);
  assert.equal(pool('trepte', 1).length, 5);
  assert.equal(pool('trepte', 2).length, 7);
  assert.equal(pool('intervale', 4).length, 36, 'urcând, coborând și armonic');
  const all = EAR_LEVELS.flatMap((l) => Object.entries(l.add).flatMap(([k, xs]) => xs.map((id) => [k, id] as const)));
  assert.equal(new Set(all.map((x) => x[1])).size, all.length, 'fără dubluri între niveluri');
  for (const [k, id] of all) assert.equal(kindOf(id), k, id);
});

test('fiecare element dă o întrebare validă: răspunsul e printre opțiuni, notele sunt în registru', () => {
  const rng = mulberry32(11);
  for (const L of EAR_LEVELS) {
    for (const id of Object.values(L.add).flat()) {
      for (let r = 0; r < 8; r++) {
        const q = build(id, L.n, rng);
        assert.equal(q.id, id);
        assert.ok(judge(q, q.answer), id);
        if (q.kind !== 'canta') {
          for (const a of q.answer) assert.ok(q.options.includes(a), `${id}: ${a} lipsește din opțiuni`);
          assert.ok(q.body.length > 0, id);
          for (const o of q.options) assert.ok(optLabel(q, o, 'fix').length > 0, `${id}: ${o}`);
        } else assert.ok(q.target !== undefined && q.ctx.length === 4, id);
        for (const e of [...q.ctx, ...q.body]) for (const m of e.midi) assert.ok(m >= 36 && m <= 96, `${id}: nota ${m}`);
        assert.ok(itemLabel(id).length > 3);
      }
    }
  }
});

test('la E1–E2 totul e în Do major; de la E3 tonalitatea se schimbă', () => {
  const rng = mulberry32(3);
  for (let i = 0; i < 20; i++) assert.equal(ask('trepte', 2, {}, rng, 0).key?.pc, 0);
  const keys = new Set(Array.from({ length: 60 }, () => ask('trepte', 3, {}, rng, 0).key).map((k) => `${k?.pc}${k?.minor}`));
  assert.ok(keys.size > 10, `doar ${keys.size} tonalități`);
});

test('acordurile: răsturnările au aceleași note ca starea directă', () => {
  assert.deepEqual(pcs(4, CHORDS['a:M6'].semis), pcs(0, CHORDS['a:M'].semis), 'Mi–Sol–Do');
  assert.deepEqual(pcs(7, CHORDS['a:M64'].semis), pcs(0, CHORDS['a:M'].semis));
  assert.deepEqual(pcs(3, CHORDS['a:m6'].semis), pcs(0, CHORDS['a:m'].semis));
  assert.deepEqual(pcs(7, CHORDS['a:m64'].semis), pcs(0, CHORDS['a:m'].semis));
  for (const [id, root] of [['a:65', 11], ['a:43', 2], ['a:2', 5]] as const) assert.deepEqual(pcs(root, CHORDS[id].semis), pcs(7, CHORDS['a:7'].semis), id);
});

test('intervalele: urcând, coborând, armonic; „ce ai ales” pornește de pe aceeași notă', () => {
  const rng = mulberry32(5);
  const up = build('i:a:7', 4, rng);
  assert.equal(up.body[1].midi[0] - up.body[0].midi[0], 7);
  const down = build('i:d:4', 4, rng);
  assert.equal(down.body[1].midi[0] - down.body[0].midi[0], -4);
  const harm = build('i:h:9', 4, rng);
  assert.deepEqual(harm.body[0].midi, [harm.root, harm.root + 9]);
  assert.deepEqual(up.options, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => `n${n}`));
  assert.deepEqual(up.answer, ['n7']);
  const other = soundOf(up, 'n5');
  assert.equal(other?.[0].midi[0], up.root);
  assert.equal((other?.[1].midi[0] as number) - up.root, 5);
  assert.equal(build('i:a:16', 7, rng).options.length, 16);
});

test('cadențele: ultimele două acorduri hotărăsc felul', () => {
  const rng = mulberry32(9);
  const bass = (id: string): number[] => {
    const q = build(id, 6, rng);
    assert.equal(q.body.length, 4);
    return q.body.slice(-2).map((e) => e.midi[0] - q.root);
  };
  assert.deepEqual(bass('c:M:aut'), [-5, -12]);
  assert.deepEqual(bass('c:M:pla'), [-7, -12]);
  assert.deepEqual(bass('c:M:ins'), [-5, -3]);
  assert.deepEqual(bass('c:m:ins'), [-5, -4]);
  assert.deepEqual(bass('c:M:semi'), [-7, -5]);
  const q = build('c:M:aut', 6, rng);
  const pla = soundOf(q, 'pla');
  assert.deepEqual(pla?.slice(-2).map((e) => e.midi[0] - q.root), [-7, -12]);
  assert.deepEqual(Object.keys(CADENCES), q.options);
});

test('seriile: tonale pe trepte, atonale pe intervale', () => {
  const rng = mulberry32(21);
  for (let i = 0; i < 30; i++) {
    const q = build('s:4', 5, rng);
    assert.equal(q.answer.length, 4);
    for (let k = 1; k < 4; k++) assert.notEqual(q.answer[k], q.answer[k - 1], 'fără notă repetată');
    assert.equal(q.body.length, 4);
    assert.ok(q.ctx.length === 4 && q.key);
    const a = build('sa:4', 8, rng);
    assert.equal(a.answer.length, 3);
    assert.equal(a.key, null);
    a.answer.forEach((s, k) => assert.equal(Math.abs(a.body[k + 1].midi[0] - a.body[k].midi[0]), Number(s.slice(1))));
  }
});

test('adaptarea: ce greșești revine mai des și se ține minte cu ce ai confundat', () => {
  const p = freshEar();
  setEarLevel(p, 2);
  const rng = mulberry32(4);
  const q = build('i:a:5', 2, rng);
  assert.equal(record(p, q, ['n7'], 1000), false);
  assert.equal(record(p, q, ['n7'], 1000), false);
  assert.equal(record(p, q, ['n5'], 1000), true);
  assert.deepEqual(p.conf['i:a:5'], { n7: 2 });
  assert.deepEqual(p.recent.intervale, [false, false, true]);
  assert.deepEqual(confusions(p), [{ id: 'i:a:5', opt: 'n7', n: 2 }]);
  for (const id of pool('intervale', 2)) if (id !== 'i:a:5') for (let k = 0; k < 4; k++) record(p, build(id, 2, rng), [`n${id.split(':')[2]}`], 1000);
  for (let k = 0; k < 3; k++) record(p, q, ['n7'], 1000);
  let hits = 0;
  for (let k = 0; k < 2000; k++) if (pickId('intervale', 2, p.deck, rng, 2000) === 'i:a:5') hits++;
  assert.ok(hits > 2000 / 7 * 2, `elementul greșit a ieșit doar de ${hits} ori din 2000`);
  assert.deepEqual(weakest(p).map((w) => w.id), ['i:a:5']);
});

test('nivelul următor: fiecare exercițiu de la nivelul tău, cel puțin 12 răspunsuri și 85%', () => {
  const p = freshEar();
  const yes = (n: number, bad = 0): boolean[] => [...Array(n - bad).fill(true), ...Array(bad).fill(false)];
  p.recent = { trepte: yes(NEED), canta: yes(NEED - 1) };
  assert.equal(readyUp(p), false, 'la cântat lipsește un răspuns');
  p.recent.canta = yes(NEED, 2);
  assert.equal(readyUp(p), false, '83% nu ajunge');
  p.recent.canta = yes(NEED, 1);
  assert.equal(readyUp(p), true);
  assert.deepEqual(progress(p).map((k) => k.kind), ['trepte', 'canta']);
  setEarLevel(p, 2);
  assert.deepEqual(p.recent, {}, 'la nivel nou numărătoarea pornește de la zero');
  setEarLevel(p, 8);
  p.recent = Object.fromEntries(KINDS.map((k) => [k, yes(NEED)])) as Record<Kind, boolean[]>;
  assert.equal(readyUp(p), false, 'peste E8 nu mai e nimic');
});

test('plasarea: trei întrebări din ce e nou la fiecare nivel, oprire la primul nivel netrecut, cel mult E6', () => {
  const rng = mulberry32(8);
  for (let L = 1; L <= 6; L++) {
    const qs = placeQuestions(L, rng);
    assert.equal(qs.length, 3, `E${L}`);
    const fresh = Object.values(EAR_LEVELS[L - 1].add).flat();
    for (const q of qs) assert.ok(fresh.includes(q.id) && q.kind !== 'canta' && q.kind !== 'serii', `E${L}: ${q.id}`);
    assert.equal(new Set(qs.map((q) => q.id)).size, 3);
  }
  assert.equal(placeResult([1]), 1);
  assert.equal(placeResult([3, 2, 1]), 3);
  assert.equal(placeResult([3, 3, 3, 3, 3, 0]), 6);
  assert.equal(placeResult([3, 3, 3, 3, 3, 3]), 6);
});

test('cântat din auz: nota stabilă, treapta cântată de fapt, vibrato-ul nu strică', () => {
  const fr = (f: (t: number) => number | null) => Array.from({ length: 60 }, (_, i) => ({ t: 10 + i / 60, midi: f(i / 60) }));
  const vib = stablePitch(fr((t) => 60 + 0.4 * Math.sin(2 * Math.PI * 5.5 * t)), 11);
  assert.ok(vib !== null && Math.abs(vib - 60) < 0.3, String(vib));
  assert.equal(stablePitch(fr((t) => (t < 0.8 ? null : 60)), 11), null, 'prea puține cadre clare');
  assert.equal(stablePitch(fr((t) => 55 + 14 * t), 11), null, 'glissando nu e notă ținută');
  assert.deepEqual(sungDegree(64.1, keyOf(0, false)), { opt: 'd3', cents: 10 });
  assert.deepEqual(sungDegree(50, keyOf(2, false)), { opt: 'd1', cents: 0 }, 'octava nu contează');
  assert.equal(sungCents(48.2, 60), 20);
});

test('redarea: cadența, pauză, apoi întrebarea; arpegiul desface acordul', () => {
  const key = keyOf(0, false);
  const ctx = cadenceCtx(key);
  assert.deepEqual(ctx[0].midi, [48, 64, 67, 72]);
  const all = withCtx(ctx, [{ t: 0, midi: [67], dur: 1 }]);
  assert.equal(all.length, 5);
  assert.ok(all[4].t > evEnd(ctx), 'întrebarea vine după cadență');
  assert.deepEqual(withCtx([], [{ t: 0, midi: [60], dur: 1 }]), [{ t: 0, midi: [60], dur: 1 }]);
  assert.deepEqual(arpeggio([{ t: 0, midi: [60, 64, 67], dur: 2 }]).map((e) => e.midi[0]), [60, 64, 67]);
});
