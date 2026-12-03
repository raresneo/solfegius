// Încălzirea vocală ghidată: pașii se pot rosti, fiecare spune la ce ajută, tiparele rămân în zona vocii, rezumatul e cinstit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sayHash } from '../src/scena/media.ts';
import {
  WARMUP, WARM_BASES, WARM_DONE, WARM_SAYS, breathPhase, glideLines, sung, warmBase, warmHold, warmMinutes, warmRoots, warmSteps, warmSummary, warmTol,
} from '../src/voce/incalzire.ts';
import type { WarmResult } from '../src/voce/incalzire.ts';
import type { Glide } from '../src/voce/tehnici.ts';

test('pașii: de la corp și aer, prin gura aproape închisă, la vocala deschisă; fiecare are instrucțiune, cum și la ce ajută', () => {
  assert.deepEqual(WARMUP.map((s) => s.id), ['corp', 'aer', 'buze', 'mormait', 'sirena', 'vocale', 'control']);
  assert.deepEqual(WARMUP.map((s) => s.kind), ['timer', 'breath', 'glide', 'pattern', 'glide', 'pattern', 'hold']);
  assert.equal(new Set(WARMUP.map((s) => s.title)).size, WARMUP.length);
  const firstSung = WARMUP.findIndex(sung);
  assert.ok(firstSung >= 2 && WARMUP.slice(0, firstSung).every((s) => !sung(s)), 'corpul și aerul vin înaintea primului sunet');
  assert.equal(WARMUP[firstSung].id, 'buze', 'primul sunet e cel mai blând: buzele vibrate');
  assert.ok(WARMUP.findIndex((s) => s.id === 'vocale') > WARMUP.findIndex((s) => s.id === 'mormait'), 'vocala deschisă vine după mormăit');
  for (const s of WARMUP) {
    assert.ok(s.say.length >= 60 && s.say.length <= 160, `${s.id}: instrucțiunea rostită are ${s.say.length} caractere`);
    assert.match(s.say, /\.$/, `${s.id}: se încheie cu punct`);
    // literele repetate și ghilimelele sunt citite pe silabe de vocea sintetică
    assert.doesNotMatch(s.say, /sss|mmm|[„”"]|\bng\b/, `${s.id}: fără litere răzlețe în textul rostit`);
    assert.ok(s.how.length >= 30 && /[.!]$/.test(s.how), `${s.id}: cum`);
    assert.ok(s.why.length >= 60 && /\.$/.test(s.why), `${s.id}: la ce ajută`);
    assert.notEqual(s.why, s.say);
    assert.ok(s.sec >= 20 && s.sec <= 90, `${s.id}: durată`);
    if (s.kind === 'pattern') {
      assert.ok(s.pattern && s.pattern.length === 5 && Math.max(...s.pattern) === 7 && s.pattern.at(-1) === 0, `${s.id}: cinci note, cel mult o cvintă, se termină pe tonică`);
      assert.ok(s.bpm && s.bpm >= 60 && s.bpm <= 90, `${s.id}: tempo liniștit`);
    }
    if (s.kind === 'breath') assert.ok((s.outSec as number) >= 1.5 * (s.inSec as number), 'expirația e mai lungă decât inspirația');
    if (sung(s)) assert.ok(s.sound, `${s.id}: spune pe ce sunet se cântă`);
  }
  assert.equal(WARMUP.find((s) => s.id === 'mormait')!.pattern![0], 7, 'mormăitul coboară de la cvintă');
});

test('varianta scurtă și cea completă: patru pași în vreo 4 minute, șapte în vreo 6', () => {
  const short = warmSteps('scurta');
  assert.deepEqual(short.map((s) => s.id), ['aer', 'buze', 'mormait', 'control']);
  assert.equal(warmSteps('completa').length, 7);
  assert.equal(warmMinutes(short), 4);
  assert.equal(warmMinutes(warmSteps('completa')), 6);
  assert.ok(short.filter(sung).length >= 3, 'și scurtă, tot încălzește vocea, nu doar respirația');
});

test('ce rostește ghidul: opt texte, chei unice, sub o mie de caractere cu totul', () => {
  assert.equal(WARM_SAYS.length, 8);
  assert.equal(WARM_SAYS.at(-1), WARM_DONE);
  assert.equal(new Set(WARM_SAYS.map(sayHash)).size, 8);
  const chars = WARM_SAYS.reduce((a, t) => a + t.length, 0);
  assert.ok(chars > 500 && chars < 1000, `${chars} caractere`);
});

test('tonica tiparelor: din zona de lucru măsurată sau din alegerea făcută; „mai jos” și „mai sus” o mută', () => {
  const bar = { workLow: 45, workHigh: 61 };
  assert.equal(warmBase(bar, null), 47, 'un ton peste josul zonei');
  assert.equal(warmBase(bar, 57), 47, 'ambitusul măsurat bate alegerea');
  assert.equal(warmBase(bar, null, -2), 45);
  assert.equal(warmBase(null, null), null, 'fără ambitus și fără alegere nu ghicim vocea');
  assert.equal(warmBase(null, 57, 1), 58);
  assert.deepEqual(WARM_BASES.map((b) => b.base), [48, 57]);
  // zonă îngustă: rămânem pe josul ei, tiparul nu coboară sub
  assert.equal(warmBase({ workLow: 60, workHigh: 60 }, null), 60);
  assert.equal(warmBase({ workLow: 50, workHigh: 60 }, null), 51, 'zonă de o septimă: baza se trage în jos ca vârful să încapă');

  const hum = [7, 5, 4, 2, 0];
  assert.deepEqual(warmRoots(hum, 47, bar), [47, 48, 49], 'trei tonici pe semiton');
  assert.ok(warmRoots(hum, 47, bar).every((r) => r + 7 <= bar.workHigh), 'vârful rămâne în zona de lucru');
  assert.deepEqual(warmRoots(hum, 53, bar), [53, 54], 'sus în zonă încap doar două');
  assert.deepEqual(warmRoots(hum, 60, { workLow: 60, workHigh: 60 }), [60], 'zonă îngustă: o singură tonică');
  assert.deepEqual(warmRoots([0, 4, 7, 4, 0], 48, null), [48, 49, 50], 'fără ambitus: trei tonici de la alegere');
  assert.equal(warmHold(47, bar), 51, 'nota de control: o terță peste bază');
  assert.equal(warmHold(60, { workLow: 60, workHigh: 60 }), 60);
  assert.equal(warmHold(48, null), 52);
  assert.deepEqual([warmTol(50), warmTol(25), warmTol(10)], [50, 40, 40], 'la încălzire toleranța nu coboară sub 40 de cenți');
});

test('cercul de respirație: patru secunde intră, opt ies, respirațiile se numără la capătul expirației', () => {
  assert.deepEqual(breathPhase(0, 4, 8), { phase: 'in', left: 4, done: 0, fill: 0 });
  assert.deepEqual(breathPhase(2, 4, 8), { phase: 'in', left: 2, done: 0, fill: 0.5 });
  assert.deepEqual(breathPhase(4, 4, 8), { phase: 'out', left: 8, done: 0, fill: 1 });
  assert.deepEqual(breathPhase(8, 4, 8), { phase: 'out', left: 4, done: 0, fill: 0.5 });
  assert.equal(breathPhase(11.99, 4, 8).done, 0);
  assert.deepEqual(breathPhase(12, 4, 8), { phase: 'in', left: 4, done: 1, fill: 0 });
  assert.equal(breathPhase(60, 4, 8).done, 5, 'cinci respirații într-un minut');
});

const g = (x: Partial<Glide>): Glide => ({ low: 48, high: 60, span: 12, gaps: 0, jumps: 0, at: null, sec: 6, ...x });

test('alunecarea la încălzire: verdict blând; buzele neauzite nu sunt o greșeală', () => {
  const none = glideLines(null, 'buze vibrate');
  assert.equal(none.ok, false);
  assert.match(none.lines[0], /Microfonul prinde mai greu buze vibrate\. Contează senzația/);
  const good = glideLines(g({}), '„ng”');
  assert.deepEqual([good.ok, good.title], [true, '✓ Alunecare bună']);
  assert.deepEqual(good.lines, ['Ai alunecat între Do³ și Do⁴: 12 semitonuri.', 'Alunecare legată, fără opriri.']);
  const short = glideLines(g({ high: 51, span: 3 }), '„ng”');
  assert.deepEqual([short.ok, short.title], [false, 'Mai întinde-o']);
  assert.match(short.lines[1], /Întinde alunecarea/);
  assert.match(glideLines(g({ high: 48, span: 0 }), 'x').lines[0], /^Ai rămas în jurul notei Do³\.$/);
  const gap = glideLines(g({ gaps: 2 }), 'x');
  assert.equal(gap.ok, false);
  assert.match(gap.lines[1], /Sunetul s-a oprit de 2 ori/);
  const jump = glideLines(g({ jumps: 1, at: 55 }), 'x');
  assert.equal(jump.ok, true, 'un salt la trecere nu strică încălzirea');
  assert.match(jump.lines[1], /Vocea a sărit în jurul notei Sol³/);
  assert.ok(!jump.lines.some((l) => /fără opriri/.test(l)));
});

test('rezumatul: vocea e caldă doar dacă ai cântat destui pași și nota de control stă; pașii săriți sunt spuși pe nume', () => {
  const all = warmSteps('completa');
  const full: Record<string, WarmResult> = {
    corp: { state: 'done' }, aer: { state: 'done' },
    buze: { state: 'done', low: 48, high: 57, span: 9, gaps: 0 },
    mormait: { state: 'done', score: 0.8 },
    sirena: { state: 'done', low: 45, high: 62, span: 17, gaps: 0 },
    vocale: { state: 'done', score: 1 },
    control: { state: 'done', center: -6, steady: true },
  };
  const ok = warmSummary(all, full, { low: 43, high: 64 });
  assert.deepEqual([ok.ready, ok.title, ok.score], [true, 'Vocea e caldă', 1]);
  assert.deepEqual(ok.lines, [
    'Ai făcut 7 din 7 pași.',
    'În alunecări ai acoperit 17 semitonuri, de la La² la Re⁴. Ai ajuns aproape de vârful ambitusului tău stabil.',
    'Tiparele cântate: 90% din note pe loc, cu toleranță largă.',
    'Nota de control: stabilă, la −6 cenți de centru.',
    'Poți trece la antrenament sau la repertoriu. Primele minute cântă încă la volum mediu.',
  ]);
  assert.doesNotMatch(warmSummary(all, full, { low: 43, high: 70 }).lines[1], /vârful ambitusului/, 'departe de vârf nu o spunem');

  // doar corpul și aerul: nu e încălzire de voce
  const dry = warmSummary(all, { corp: { state: 'done' }, aer: { state: 'done' } }, null);
  assert.deepEqual([dry.ready, dry.title], [false, 'Încălzire parțială']);
  assert.equal(dry.lines[0], 'Ai făcut 2 din 7 pași. Sărit: Buzele vibrate, Mormăit pe cinci note, Sirena pe „ng”, Vocala deschisă, Nota de control.');
  assert.match(dry.lines.at(-1)!, /Ai sărit pași cu voce/);
  assert.equal(dry.score, 0.29);

  // totul făcut, dar nota de control tremură
  const shaky = warmSummary(all, { ...full, control: { state: 'done', center: 22, steady: false } }, null);
  assert.equal(shaky.ready, false);
  assert.ok(shaky.lines.some((l) => /Nota de control a tremurat sau a alunecat/.test(l)));
  assert.match(shaky.lines.at(-1)!, /Vocea nu e încă așezată/);

  // varianta scurtă, cu un pas doar început
  const short = warmSteps('scurta');
  const part = warmSummary(short, { aer: { state: 'partial' }, buze: { state: 'done', low: 50, high: 50, span: 0, gaps: 0 }, mormait: { state: 'partial', score: 0.6 }, control: { state: 'done', center: 3, steady: true } }, null);
  assert.equal(part.ready, true, 'trei pași cu voce atinși din trei');
  assert.equal(part.lines[0], 'Ai făcut 2 din 4 pași.');
  assert.ok(!part.lines.some((l) => /În alunecări/.test(l)), 'o alunecare care a stat pe loc nu se laudă');
  assert.equal(part.score, 0.75);
  assert.equal(warmSummary([], {}, null).ready, false);
});
