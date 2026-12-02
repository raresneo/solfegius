// Tehnica vocală: fiecare exercițiu spune la ce ajută, iar analiza (vibrato, sirenă, atac, suflu) dă verdicte corecte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vibrato } from '../src/voce/analysis.ts';
import type { Frame, Raw } from '../src/voce/analysis.ts';
import {
  HELP, VIB_TITLE, breath, breathVerdict, glide, glideVerdict, helpFor, release, releaseVerdict, shortNotes, staccatoVerdict, vibKind, vibText,
} from '../src/voce/tehnici.ts';

const frames = (dur: number, f: (t: number) => number, fps = 60): Frame[] => Array.from({ length: Math.round(dur * fps) }, (_, i) => ({ t: 10 + i / fps, cents: f(i / fps) }));
const raw = (dur: number, f: (t: number) => number | null, db: (t: number) => number = () => -20, fps = 60): Raw[] =>
  Array.from({ length: Math.round(dur * fps) }, (_, i) => ({ t: 5 + i / fps, midi: f(i / fps), db: db(i / fps) }));
const wave = (rate: number, extent: number) => vibrato(frames(4, (t) => extent * Math.sin(2 * Math.PI * rate * t)));

test('fiecare exercițiu de voce spune la ce te ajută, pe scenă, cum știi că a mers și ce eviți', () => {
  assert.deepEqual(HELP.map((x) => x.kind), ['nota', 'vocaliza', 'messa', 'agilitate', 'ambitus', 'vibrato', 'sirena', 'staccato', 'suflu']);
  for (const x of HELP) {
    assert.ok(x.helps.length >= 3 && x.helps.length <= 4, `${x.kind}: 3–4 puncte`);
    for (const l of x.helps) assert.match(l, /^să[ -].*[;.]$/, `${x.kind}: „${l}” continuă „te ajută”`);
    assert.match(x.helps.at(-1)!, /\.$/, `${x.kind}: ultimul punct se încheie cu punct`);
    for (const k of ['stage', 'sign', 'avoid'] as const) assert.ok(x[k].length >= 40 && /[.!]$/.test(x[k]), `${x.kind}: ${k}`);
    assert.match(x.avoid, /^Nu /, `${x.kind}: „Evită” spune ce nu faci`);
    assert.equal(helpFor(x.title), x);
  }
  assert.match(HELP.find((x) => x.kind === 'vibrato')!.what!, /Apare singur/);
  assert.equal(helpFor('Plasare'), undefined);
});

test('vibrato: regulat, rar, des, larg, discret sau ton drept, cu explicația fiecăruia', () => {
  assert.equal(vibKind(wave(5.5, 40)), 'natural');
  assert.equal(vibKind(wave(3.8, 60)), 'slow');
  assert.equal(vibKind(wave(7.8, 30)), 'fast');
  assert.equal(vibKind(wave(5.5, 150)), 'wide');
  assert.equal(vibKind(wave(5.5, 12)), 'narrow');
  assert.equal(vibKind(vibrato(frames(4, () => 2))), 'none');
  assert.match(vibText(wave(5.5, 40)), /^5,5 oscilații pe secundă, ±\d+ cenți\. E în zona obișnuită/);
  assert.match(vibText(wave(3.8, 60)), /legănare.*mai încet și mai ușor/);
  assert.match(vibText(wave(7.8, 30)), /tremur.*încordare/);
  assert.match(vibText(null), /Nu e o greșeală/);
  assert.match(VIB_TITLE.natural, /^✓/);
  assert.doesNotMatch(VIB_TITLE.none, /✓/);
});

test('ton drept, apoi liber: vibrato-ul apare la comandă', () => {
  const ok = release(frames(6, (t) => (t < 2.2 ? 2 * Math.sin(t * 40) : 45 * Math.sin(2 * Math.PI * 5.5 * t))))!;
  assert.equal(ok.straight, true);
  assert.equal(ok.late?.rate, 5.5);
  assert.equal(releaseVerdict(ok).ok, true);
  assert.equal(releaseVerdict(release(frames(6, (t) => 45 * Math.sin(2 * Math.PI * 5.5 * t)))).title, 'Vibrato de la început');
  assert.equal(releaseVerdict(release(frames(6, () => 1))).title, 'A rămas dreaptă');
  assert.equal(releaseVerdict(release(frames(6, (t) => (t < 2 ? 45 * Math.sin(2 * Math.PI * 5.5 * t) : 0)))).title, 'S-a stins');
  assert.equal(release(frames(1, () => 0)), null);
  assert.match(releaseVerdict(null).text, /prea scurtă/);
});

test('sirena: alunecare legată, salt de registru, oprire; octava detectorului nu e ruptură', () => {
  const smooth = glide(raw(4, (t) => 55 + 12 * Math.sin((Math.PI * t) / 4)))!;
  assert.deepEqual([smooth.gaps, smooth.jumps, smooth.at], [0, 0, null]);
  assert.ok(smooth.span >= 11);
  assert.equal(glideVerdict(smooth).ok, true);
  const jump = glide(raw(4, (t) => (t < 2 ? 55 + 4 * t : 67 - 2 * (t - 2))))!;
  assert.deepEqual([jump.jumps, jump.at], [1, 63]);
  assert.match(glideVerdict(jump).lines[1], /Vocea a sărit o dată, prima dată în jurul notei Re#⁴\. Acolo e trecerea ta/);
  const gap = glide(raw(4, (t) => (t > 1.5 && t < 2 ? null : 55 + 3 * t)))!;
  assert.equal(gap.gaps, 1);
  assert.match(glideVerdict(gap).lines[1], /Sunetul s-a oprit o dată/);
  const oct = glide(raw(4, (t) => (t > 2 && t < 2.2 ? 67 + 3 * t : 55 + 3 * t)))!;
  assert.equal(oct.jumps, 0, 'un salt de fix o octavă e eroare de detector');
  const flat = glideVerdict(glide(raw(3, () => 60)));
  assert.equal(flat.ok, false);
  assert.deepEqual(flat.lines, ['Ai rămas în jurul notei Do⁴.', 'Alunecarea a fost scurtă. Întinde-o pe cel puțin o cvintă, cât e comod.']);
  assert.equal(glide(raw(0.5, () => 60)), null);
  assert.match(glideVerdict(null).lines[0], /N-am prins destul sunet/);
});

/** Note scurte: `on` secunde sunet, `off` secunde liniște, la abaterile date. */
const stacc = (cents: number[], on = 0.2, off = 0.25): Raw[] => raw(cents.length * (on + off) + 0.5, (t) => {
  const k = Math.floor(t / (on + off));
  return k < cents.length && t - k * (on + off) < on ? 60 + cents[k] / 100 : null;
});

test('atacul curat: numără notele scurte și vede dacă toate cad în același loc', () => {
  const good = shortNotes(stacc([0, 5, -8, 3, 0]), 60);
  assert.deepEqual(good.map((x) => x.cents), [0, 5, -8, 3, 0]);
  assert.ok(good.every((x) => x.dur > 0.1 && x.dur < 0.3));
  assert.equal(staccatoVerdict(good, 25).ok, true);
  const off = staccatoVerdict(shortNotes(stacc([0, 60, -70]), 60), 25);
  assert.equal(off.ok, false);
  assert.deepEqual(off.lines.slice(0, 2), ['Am numărat 3 note, din 5.', '1 din 3 pe notă, în ±25 cenți.']);
  assert.match(off.lines[2], /între −70 și \+60 de cenți/);
  assert.equal(staccatoVerdict(shortNotes(raw(4, () => 60), 60), 25).title, 'O singură notă');
  assert.match(staccatoVerdict(shortNotes(stacc([0, 0, 0, 0, 0], 0.9, 0.2), 60), 25).lines.join(' '), /Notele sunt lungi/);
  assert.match(staccatoVerdict([], 25).lines[0], /nicio notă/);
  assert.equal(shortNotes(stacc([0, 0, 0, 0, 0]), 72)[0].cents, 0, 'octava nu contează');
});

test('suflul lung: secunde, volum care scade, notă care coboară, față de cel mai bun timp al tău', () => {
  const steady = breath(raw(12, () => 60.02), 60)!;
  assert.deepEqual(steady, { sec: 12, drift: 0, fade: 0 });
  assert.deepEqual(breathVerdict(steady, null), { ok: true, title: '✓ Aer egal', lines: ['Ai ținut 12,0 secunde.', 'Volumul a rămas egal până la capăt.', 'Nota a rămas pe loc.'] });
  assert.match(breathVerdict(steady, 9).lines[0], /mai mult decât cel mai bun timp al tău, 9,0 s/);
  const tired = breath(raw(12, (t) => 60 - 0.03 * t, (t) => -18 - t), 60)!;
  assert.ok(tired.drift <= -30 && tired.fade <= -7);
  const v = breathVerdict(tired, 14);
  assert.equal(v.ok, false);
  assert.match(v.lines[0], /Cel mai bun timp al tău: 14,0 s/);
  assert.match(v.lines[1], /Volumul a scăzut cu \d+ dB/);
  assert.match(v.lines[2], /Nota a coborât cu \d+ de cenți/);
  assert.equal(breathVerdict(breath(raw(3, () => 60), 60), null).title, 'Prea scurt');
  const two = breath(raw(10, (t) => (t > 3 && t < 3.6 ? null : 60)), 60)!;
  assert.ok(two.sec > 6 && two.sec < 7, 'o pauză de peste 0,3 s rupe nota; rămâne bucata cea mai lungă');
  assert.equal(breath(raw(1, () => 60), 60), null);
});
