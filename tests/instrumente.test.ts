import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { FAMILY_NAME, INSTRUMENTS, QUESTIONS, STAGES, finish, freshStats, instrument, motif, nextQuestion, record, stagePool, weight } from '../src/auz/instr-core.ts';
import type { StageId } from '../src/auz/instr-core.ts';
import { mulberry32 } from '../src/lib/random.ts';

const DIR = 'public/instrumente';
const manifest = JSON.parse(readFileSync(`${DIR}/index.json`, 'utf8')) as {
  sounds: { source: string; url: string };
  instruments: { id: string; photo: { title: string; page: string; author: string; licence: string; licenceUrl: string }; sounds: { file: string; source: string; seconds: number }[] }[];
};
const FREE = /^(CC0|Public domain|CC BY(-SA)? \d\.\d( [a-z]{2})?)$/;

/** Lățimea și înălțimea unui WebP, din antet: simplu (VP8), fără pierderi (VP8L) sau extins (VP8X, cu profil de culoare). */
function webpSize(path: string): [number, number] {
  const b = readFileSync(path);
  assert.equal(b.toString('ascii', 0, 4), 'RIFF', `${path} nu e RIFF`);
  assert.equal(b.toString('ascii', 8, 12), 'WEBP', `${path} nu e WebP`);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === 'VP8L') {
    const v = b.readUInt32LE(21);
    return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
  }
  throw new Error(`${path}: fel de WebP necunoscut „${kind}”`);
}

test('instrumente: 13 instrumente, fiecare cu texte complete, pe patru familii', () => {
  assert.equal(INSTRUMENTS.length, 13);
  assert.equal(new Set(INSTRUMENTS.map((i) => i.id)).size, 13);
  for (const i of INSTRUMENTS) {
    assert.match(i.id, /^[a-z]+$/, `${i.id}: id-ul intră în numele fișierelor`);
    assert.ok(i.name.length > 2 && i.hear.length > 25 && i.opera.length > 25, `${i.id}: texte prea scurte`);
    assert.ok(FAMILY_NAME[i.family], `${i.id}: familie necunoscută`);
    assert.ok(!/[—–]/.test(i.hear + i.opera + (i.note ?? '')), `${i.id}: fără linii de pauză în texte`);
    assert.equal(instrument(i.id), i);
  }
  assert.equal(instrument('nimic'), undefined);
  for (const f of ['coarde', 'lemne', 'alamuri'] as const) assert.equal(INSTRUMENTS.filter((i) => i.family === f).length, 4, f);
  assert.deepEqual(INSTRUMENTS.filter((i) => i.rings).map((i) => i.id), ['harpa', 'timpani'], 'doar harpa și timpanii se sting singuri');
});

test('instrumente: manifestul descrie exact instrumentele din aplicație, în aceeași ordine', () => {
  assert.deepEqual(manifest.instruments.map((i) => i.id), INSTRUMENTS.map((i) => i.id));
  assert.match(manifest.sounds.source, /VSCO 2 Community Edition.*Versilian Studios.*CC0/);
  assert.equal(manifest.sounds.url, 'https://github.com/sgossner/VSCO-2-CE');
});

test('instrumente: fiecare fotografie există, e pătrat WebP de 480 px și are autor, licență liberă și pagină pe Commons', () => {
  for (const i of manifest.instruments) {
    const f = `${DIR}/${i.id}.webp`;
    assert.ok(existsSync(f), `lipsește ${f}`);
    assert.deepEqual(webpSize(f), [480, 480], f);
    const size = statSync(f).size;
    assert.ok(size > 3000 && size < 90_000, `${f}: ${size} octeți`);
    assert.match(i.photo.licence, FREE, `${i.id}: licența „${i.photo.licence}” nu e pe lista celor acceptate`);
    assert.match(i.photo.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, `${i.id}: pagina fotografiei`);
    assert.match(i.photo.title, /^File:/, i.id);
    assert.ok(i.photo.author.trim().length > 2 && i.photo.author !== 'autor nespecificat' || /^(CC0|Public domain)$/.test(i.photo.licence), `${i.id}: licența cere autor`);
    if (!/^(CC0|Public domain)$/.test(i.photo.licence)) assert.match(i.photo.licenceUrl, /^https?:\/\/creativecommons\.org\/licenses\//, `${i.id}: legătura licenței`);
  }
});

test('instrumente: fiecare are trei note reale din VSCO, MP3 de cel mult 1,8 s', () => {
  for (const i of manifest.instruments) {
    assert.equal(i.sounds.length, 3, i.id);
    assert.equal(new Set(i.sounds.map((s) => s.source)).size, 3, `${i.id}: aceeași notă de două ori`);
    i.sounds.forEach((s, k) => {
      assert.equal(s.file, `${i.id}-${k + 1}.mp3`);
      assert.match(s.source, /^(Strings|Woodwinds|Brass|Percussion)\/.+\.wav$/, `${i.id}: sursa notei`);
      assert.ok(s.seconds >= 0.5 && s.seconds <= 1.9, `${s.file}: ${s.seconds} s`);
      const b = readFileSync(`${DIR}/${s.file}`);
      let at = 0;
      while (at < b.length - 4 && !(b[at] === 0xff && (b[at + 1] & 0xe0) === 0xe0)) at++;
      assert.ok(at < 64, `${s.file} nu începe cu un cadru MP3 (fără etichete ID3)`);
      assert.ok(b.length > 6000 && b.length < 60_000, `${s.file}: ${b.length} octeți`);
    });
  }
});

test('instrumente: în dosar nu e nimic în plus și tot pachetul rămâne mic', () => {
  const want = ['index.json', ...INSTRUMENTS.flatMap((i) => [`${i.id}.webp`, `${i.id}-1.mp3`, `${i.id}-2.mp3`, `${i.id}-3.mp3`])].sort();
  assert.deepEqual(readdirSync(DIR).sort(), want);
  const total = readdirSync(DIR).reduce((a, f) => a + statSync(`${DIR}/${f}`).size, 0);
  assert.ok(total < 1_800_000, `${total} octeți`);
});

test('instrumente: lista din scripts/instrumente.json e cea din manifest', () => {
  const cfg = JSON.parse(readFileSync('scripts/instrumente.json', 'utf8')) as { id: string; photo: string; kind: string; sounds: string; files?: string[] }[];
  assert.deepEqual(cfg.map((c) => c.id), INSTRUMENTS.map((i) => i.id));
  cfg.forEach((c, k) => {
    const m = manifest.instruments[k];
    assert.equal(m.photo.title, c.photo, `${c.id}: fotografia din dosar nu e cea din listă (rulează workflow-ul „instrumente”)`);
    assert.ok(['produs', 'foto', 'intreg'].includes(c.kind), c.id);
    assert.ok(m.sounds.every((s) => s.source.startsWith(c.sounds + '/')), `${c.id}: sunetele nu vin din dosarul din listă`);
    if (c.files) assert.deepEqual(m.sounds.map((s) => s.source.split('/').pop()), c.files);
  });
});

test('instrumente: docs/LICENTE.md numește fiecare fotografie cu autorul și licența ei, și sursa sunetelor', () => {
  const doc = readFileSync('docs/LICENTE.md', 'utf8');
  assert.match(doc, /## Instrumentele orchestrei/);
  for (const i of manifest.instruments) {
    assert.ok(doc.includes(`](${i.photo.page})`), `${i.id}: lipsește legătura fotografiei`);
    assert.ok(doc.includes(`| ${i.photo.author} | [${i.photo.licence}](`), `${i.id}: lipsesc autorul și licența`);
  }
  assert.match(doc, /VSCO 2 Community Edition.*Versilian Studios.*CC0 1\.0/);
  assert.match(doc, /rămân.*sub aceeași licență CC BY-SA/, 'fotografiile CC BY-SA decupate păstrează licența');
  assert.match(doc, /Ce am schimbat/);
});

test('instrumente: etapele și instrumentele din care se întreabă', () => {
  assert.deepEqual(STAGES.map((s) => s.id), ['departe', 'coarde', 'lemne', 'alamuri', 'toate']);
  assert.equal(stagePool('departe').length, 13);
  assert.equal(stagePool('toate').length, 13);
  assert.deepEqual(stagePool('lemne').map((i) => i.id), ['flaut', 'oboi', 'clarinet', 'fagot']);
  assert.deepEqual(stagePool('alamuri').map((i) => i.id), ['corn', 'trompeta', 'trombon', 'tuba']);
  assert.deepEqual(stagePool('coarde').map((i) => i.id), ['vioara', 'violoncel', 'contrabas', 'harpa']);
});

test('instrumente: întrebările au mereu 4 variante diferite, cu răspunsul printre ele', () => {
  const rnd = mulberry32(3);
  const s = freshStats();
  for (const st of STAGES) {
    for (let k = 0; k < 300; k++) {
      const q = nextQuestion(st.id, s, rnd);
      assert.equal(q.options.length, 4, st.id);
      assert.equal(new Set(q.options).size, 4, st.id);
      assert.ok(q.options.includes(q.target), st.id);
      assert.ok(stagePool(st.id).some((i) => i.id === q.target), `${st.id}: ${q.target} nu e din etapă`);
      assert.deepEqual([...q.order].sort(), [0, 1, 2], 'motivul are cele trei note, fiecare o dată');
    }
  }
});

test('instrumente: „De departe” nu pune două instrumente din familia celui care cântă', () => {
  const rnd = mulberry32(5);
  for (let k = 0; k < 400; k++) {
    const q = nextQuestion('departe', freshStats(), rnd);
    const fam = instrument(q.target)?.family;
    assert.equal(q.options.filter((o) => instrument(o)?.family === fam).length, 1);
  }
});

test('instrumente: „Toată orchestra” pune două rude din aceeași familie, dacă familia le are', () => {
  const rnd = mulberry32(8);
  for (let k = 0; k < 400; k++) {
    const q = nextQuestion('toate', freshStats(), rnd);
    const fam = instrument(q.target)?.family;
    const kin = q.options.filter((o) => o !== q.target && instrument(o)?.family === fam).length;
    assert.equal(kin, fam === 'percutie' ? 0 : 2, q.target);
  }
});

test('instrumente: în familie variantele stau mereu în aceeași ordine', () => {
  const rnd = mulberry32(2);
  for (const st of ['coarde', 'lemne', 'alamuri'] as StageId[]) {
    for (let k = 0; k < 50; k++) assert.deepEqual(nextQuestion(st, freshStats(), rnd).options, stagePool(st).map((i) => i.id));
  }
});

test('instrumente: toate instrumentele ajung să fie întrebate, iar același nu vine de două ori la rând decât rar', () => {
  const rnd = mulberry32(21);
  const s = freshStats();
  const seen = new Set<string>();
  let prev: string | undefined;
  let repeats = 0;
  for (let k = 0; k < 400; k++) {
    const q = nextQuestion('toate', s, rnd, prev);
    if (q.target === prev) repeats++;
    seen.add(q.target);
    prev = q.target;
  }
  assert.equal(seen.size, 13);
  assert.ok(repeats < 12, `${repeats} repetări la rând din 400`);
});

test('instrumente: ce greșești revine mai des', () => {
  const s = freshStats();
  for (let k = 0; k < 10; k++) {
    record(s, 'oboi', 'clarinet');
    for (const id of ['flaut', 'clarinet', 'fagot']) record(s, id, id);
  }
  assert.equal(weight(s, 'oboi'), 3);
  assert.equal(weight(s, 'flaut'), 1);
  assert.equal(weight(freshStats(), 'flaut'), 2, 'cele nevăzute vin mai des decât cele știute');
  const rnd = mulberry32(4);
  let oboe = 0;
  for (let k = 0; k < 600; k++) if (nextQuestion('lemne', s, rnd).target === 'oboi') oboe++;
  assert.ok(oboe > 250 && oboe < 350, `oboiul a venit de ${oboe} ori din 600 (așteptat în jur de 300)`);
});

test('instrumente: răspunsurile, confuziile și cel mai bun scor se țin minte', () => {
  const s = freshStats();
  assert.equal(record(s, 'corn', 'corn'), true);
  assert.equal(record(s, 'corn', 'trombon'), false);
  assert.equal(record(s, 'corn', 'trombon'), false);
  assert.deepEqual(s.seen.corn, { n: 3, ok: 1 });
  assert.deepEqual(s.conf, { 'corn>trombon': 2 });
  finish(s, 'alamuri', 6, QUESTIONS);
  finish(s, 'alamuri', 4, QUESTIONS);
  assert.equal(s.best.alamuri, 0.75, 'un scor mai slab nu îl șterge pe cel bun');
  finish(s, 'alamuri', 8, QUESTIONS);
  assert.equal(s.best.alamuri, 1);
  assert.equal(s.best.lemne, undefined);
});

test('instrumente: motivul: suflătorii cântă notele pe rând, harpa și timpanii răsună', () => {
  const oboe = motif(instrument('oboi')!, [2, 0, 1]);
  assert.deepEqual(oboe.notes.map((n) => n.k), [2, 0, 1]);
  assert.deepEqual(oboe.notes.map((n) => n.at), [0, 0.8, 1.6]);
  assert.deepEqual(oboe.notes.map((n) => n.cut), [0.8, 0.8, null], 'fiecare notă e oprită când pornește următoarea, ultima sună până la capăt');
  assert.ok(Math.abs(oboe.seconds - 3.4) < 1e-9);
  const harp = motif(instrument('harpa')!, [0, 1, 2]);
  assert.deepEqual(harp.notes.map((n) => n.cut), [null, null, null]);
  assert.deepEqual(harp.notes.map((n) => n.at), [0, 0.7, 1.4]);
});

test('instrumente: versiunea, testul cap-coadă și creditele din aplicație', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.match(pkg.scripts.e2e, /node tests\/e2e\/instrumente\.mjs/);
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /Wikimedia Commons.*VSCO 2 Community Edition de Versilian Studios, CC0/s);
});
