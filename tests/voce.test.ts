// Vocea lui Rareș și pozele din „Începe aici”: cheile clipurilor sunt stabile, iar ce s-a generat se potrivește cu pașii.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ARTS, GUIDED } from '../src/scena/guided.ts';
import { FOTO, sayHash } from '../src/scena/media.ts';

const says = GUIDED.flatMap((g) => g.steps.map((s) => s.say));

test('cheia clipului: stabilă, aceeași pentru ș compus sau descompus, unică pe fiecare pas', () => {
  assert.equal(sayHash('test'), 'afd071e5');
  assert.equal(sayHash('Așază-te'), sayHash('As\u0326aza\u0306-te'));
  assert.equal(sayHash(' Ține. '), sayHash('Ține.'));
  assert.equal(new Set(says.map(sayHash)).size, says.length, 'două instrucțiuni au aceeași cheie');
});

test('pozele: 18 pași cu poză, toți din lista desenelor, fără dubluri', () => {
  assert.equal(FOTO.length, 18);
  assert.equal(new Set(FOTO).size, FOTO.length);
  for (const f of FOTO) assert.ok((ARTS as readonly string[]).includes(f), f);
  for (const keep of ['breath', 'metro', 'scan', 'circle-s', 'dot']) assert.ok(!(FOTO as readonly string[]).includes(keep), `${keep} rămâne desen animat`);
});

test('sursele pozelor: doar pași cu poză, doar https', () => {
  const p = 'scripts/foto-surse.json';
  if (!existsSync(p)) return;
  const surse = JSON.parse(readFileSync(p, 'utf8')) as Record<string, string>;
  for (const [k, v] of Object.entries(surse)) {
    assert.ok((FOTO as readonly string[]).includes(k), `${k} nu are poză în FOTO`);
    assert.match(v, /^https:\/\//);
  }
});

test('clipurile generate acoperă exact instrucțiunile actuale', () => {
  const idx = 'public/voce/index.json';
  if (!existsSync(idx)) return;
  const m = JSON.parse(readFileSync(idx, 'utf8')) as { voice: string; clips: string[] };
  assert.ok(m.voice.length > 0);
  assert.deepEqual([...m.clips].sort(), [...new Set(says.map(sayHash))].sort(), 'clipurile nu se potrivesc cu textul: rulează media.yml');
  const files = readdirSync('public/voce').filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort();
  assert.deepEqual(files, [...m.clips].sort());
});

test('pozele descărcate există pentru fiecare sursă', () => {
  const idx = 'public/foto/index.json';
  if (!existsSync(idx)) return;
  const done = JSON.parse(readFileSync(idx, 'utf8')) as Record<string, string>;
  for (const k of Object.keys(done)) assert.ok(existsSync(`public/foto/${k}.webp`), `${k}.webp lipsește`);
});
