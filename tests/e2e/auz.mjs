// Test cap-coadă pentru Auzul (antrenorul adaptiv), în Chromium headless. Răspunsul corect se citește din data-answer.
// La „Cântă treapta” microfonul e simulat: un Do⁴ cântat cu vibrato de 5,5 Hz și ±40 de cenți, în buclă.
// Rulare: npm run build && node tests/e2e/auz.mjs
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { tmpdir } from 'node:os';

const DIST = new URL('../../dist/', import.meta.url).pathname;
const SHOTS = process.env.SHOTS_DIR ?? 'test-results';
mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.map': 'application/json' };

/** WAV mono: voce sintetică pe Do⁴ cu vibrato (frecvența modulată, faza integrată), plus două armonice. */
function sungWav(seconds = 30, sr = 48000, f0 = 261.63, rate = 5.5, cents = 40) {
  const n = seconds * sr;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    ph += (2 * Math.PI * f0 * 2 ** ((cents * Math.sin(2 * Math.PI * rate * t)) / 1200)) / sr;
    const v = 0.35 * Math.sin(ph) + 0.14 * Math.sin(2 * ph) + 0.05 * Math.sin(3 * ph);
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return buf;
}

const server = createServer((req, res) => {
  let p = decodeURIComponent((req.url ?? '/').split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = join(DIST, p);
  if (!existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const wavPath = join(tmpdir(), 'solfegius-do4-vibrato.wav');
writeFileSync(wavPath, sungWav());

const browser = await chromium.launch({
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wavPath}`, '--autoplay-policy=no-user-gesture-required'],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ['microphone'] });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' && !/\/(voce|foto)\//.test(m.location()?.url ?? '')) errors.push(m.text()); });
const results = [];
const step = async (name, fn) => {
  try { await fn(); results.push(`✔ ${name}`); } catch (e) { results.push(`✘ ${name}: ${e.message.split('\n')[0]}`); }
};
const KEY = 'solfegius.auz.v1';
const seedEar = (extra = {}) => page.evaluate(([k, x]) => {
  localStorage.setItem('solfegius.auz.seed', '7');
  localStorage.setItem(k, JSON.stringify({ v: 1, level: 1, placed: true, mode: 'trepte', deck: {}, conf: {}, recent: {}, sessions: [], ...x }));
}, [KEY, extra]);
const profile = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
const open = async (route, extra) => {
  await page.goto(base);
  await seedEar(extra);
  await page.goto(base + '#/auz/' + route);
  await page.locator('.az-quiz').waitFor();
};
const answer = () => page.locator('.az-quiz').getAttribute('data-answer');
/** Răspunde la întrebarea curentă: corect sau, la cerere, cu prima opțiune greșită. */
const reply = async (right = true) => {
  if (await page.getByText('▶ Ascultă', { exact: true }).count()) await page.getByText('▶ Ascultă', { exact: true }).click();
  const want = ((await answer()) ?? '').split(',');
  if (right) for (const a of want) await page.locator(`.az-opt[data-opt="${a}"]`).click();
  else {
    const all = await page.locator('.az-opt').evaluateAll((bs) => bs.map((b) => b.dataset.opt));
    await page.locator(`.az-opt[data-opt="${all.find((o) => o !== want[0])}"]`).click();
  }
  await page.locator(right ? '.az-fb.ok' : '.az-fb.bad').waitFor({ timeout: 3000 });
};
const forward = () => page.getByText('Mai departe ›').click();

await step('azi: cardul Auzului și tab-ul Auz, șase tab-uri care încap pe ecran', async () => {
  await page.goto(base);
  await page.getByText('Auzul · antrenor adaptiv').waitFor();
  if (!/Află-ți nivelul de auz/.test((await page.locator('.az-home').textContent()) ?? '')) throw new Error('cardul nu propune testul de plasare');
  if ((await page.locator('.tabbar a').count()) !== 6) throw new Error('bara de jos nu are 6 tab-uri');
  const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  if (over) throw new Error('pagina iese din ecran pe lățime');
  const wraps = await page.locator('.tabbar a span:last-child').evaluateAll((xs) => xs.some((x) => x.getBoundingClientRect().height > 22));
  if (wraps) throw new Error('eticheta unui tab se rupe pe două rânduri');
  await page.screenshot({ path: `${SHOTS}/a00-azi.png` });
});

await step('hub: profilul E1, testul de plasare, doar exercițiile nivelului', async () => {
  await page.goto(base + '#/auz');
  await page.getByText('Tonica și primele trepte').waitFor();
  if (!(await page.locator('.tabbar a[data-tab="auz"].active').count())) throw new Error('tab-ul Auz nu e activ');
  await page.getByText('🎯 Test de plasare (~4 min)').waitFor();
  const items = await page.locator('.vc-item strong').allTextContents();
  if (items.join('|') !== 'Trepte|Cântă treapta') throw new Error(`exerciții la E1: ${items.join('|')}`);
  await page.screenshot({ path: `${SHOTS}/a01-hub.png`, fullPage: true });
});

await step('trepte: asculți întâi, răspuns corect, răspuns greșit cu „ce ai ales”, rezultat și profil', async () => {
  await open('trepte');
  if (await page.locator('.tabbar').isVisible()) throw new Error('bara de jos e vizibilă în exercițiu');
  if (!/Acest exercițiu te ajută/.test((await page.locator('.vc-why').textContent()) ?? '')) throw new Error('lipsește „Acest exercițiu te ajută”');
  if ((await page.locator('.az-opt').count()) !== 5) throw new Error('la E1 trebuie 5 trepte');
  await page.locator('.az-opt').first().click();
  if (await page.locator('.az-fb p').count()) throw new Error('a notat un răspuns înainte de ascultare');
  await reply(true);
  if (!/✓ Corect/.test((await page.locator('.az-fb').textContent()) ?? '')) throw new Error('lipsește confirmarea');
  if ((await page.locator('.az-opt.ok').count()) !== 1) throw new Error('răspunsul corect nu e marcat');
  await page.screenshot({ path: `${SHOTS}/a02-trepte-corect.png` });
  await forward();
  await reply(false);
  if (!/✗ Era .* Ai ales /.test((await page.locator('.az-fb').textContent()) ?? '')) throw new Error('lipsește explicația greșelii');
  await page.getByText('🔊 Corect').waitFor();
  await page.getByText('🔊 Ce ai ales').click();
  if ((await page.locator('.az-opt.bad').count()) !== 1 || (await page.locator('.az-opt.ok').count()) !== 1) throw new Error('marcajele de corect și greșit lipsesc');
  await page.screenshot({ path: `${SHOTS}/a03-trepte-gresit.png` });
  for (let i = 0; i < 8; i++) { await forward(); await reply(true); }
  await forward();
  await page.locator('.vc-verdict', { hasText: '9 din 10 corecte' }).waitFor();
  await page.getByText('Spre E2:').waitFor();
  const p = await profile();
  if (p.sessions.length !== 1 || p.sessions[0].kind !== 'trepte' || p.recent.trepte.length !== 10) throw new Error('seria nu a ajuns în profil');
  if (Object.keys(p.conf).length !== 1) throw new Error('confuzia nu a fost notată');
  await page.screenshot({ path: `${SHOTS}/a04-rezultat.png` });
});

await step('Do fix la E3: tonalitatea apare în titlu, treptele au numele reale ale notelor', async () => {
  await open('trepte', { level: 3, mode: 'fix' });
  if (!/ · .+ (major|minor)$/.test((await page.locator('.az-prog').textContent()) ?? '')) throw new Error('lipsește tonalitatea');
  const labels = await page.locator('.az-opt').evaluateAll((bs) => bs.map((b) => b.firstChild?.textContent ?? ''));
  if (labels.length !== 7 || !labels.every((l) => /^(Do|Re|Mi|Fa|Sol|La|Si)[♯♭×]*$/.test(l))) throw new Error(`etichete: ${labels.join(' ')}`);
  if (!(await page.locator('.az-opt small').first().textContent())?.match(/^[IV]+$/)) throw new Error('lipsește treapta sub nume');
  await reply(true);
  await page.getByText('Cu cadență').waitFor();
});

await step('intervale la E4: 12 mărimi cu numele întreg; serii la E3: căsuțe pe note, ștergi și refaci', async () => {
  await open('intervale', { level: 4 });
  if ((await page.locator('.az-opt').count()) !== 12) throw new Error('trebuie 12 intervale');
  if (!/cvintă perfectă/.test((await page.locator('.az-opt[data-opt="n7"]').textContent()) ?? '')) throw new Error('lipsește numele întreg');
  await reply(false);
  await page.getByText('🔊 Ce ai ales').waitFor();
  await page.screenshot({ path: `${SHOTS}/a05-intervale.png` });
  await open('serii', { level: 3 });
  await page.getByText('▶ Ascultă', { exact: true }).click();
  const want = ((await answer()) ?? '').split(',');
  if (want.length < 2 || (await page.locator('.az-slot').count()) !== want.length) throw new Error('căsuțele nu se potrivesc cu seria');
  const all = await page.locator('.az-opt').evaluateAll((bs) => bs.map((b) => b.dataset.opt));
  await page.locator(`.az-opt[data-opt="${all.find((o) => o !== want[0])}"]`).click();
  await page.locator('.az-undo').click();
  if (await page.locator('.az-slot.fill').count()) throw new Error('ștergerea nu a golit căsuța');
  for (const a of want) await page.locator(`.az-opt[data-opt="${a}"]`).click();
  await page.locator('.az-fb.ok').waitFor();
  if ((await page.locator('.az-slot.ok').count()) !== want.length) throw new Error('căsuțele nu sunt marcate corect');
  await page.screenshot({ path: `${SHOTS}/a06-serii.png` });
});

await step('acorduri la E7 (17 feluri, arpegiat), cadențe la E6, game la E8', async () => {
  await open('acorduri', { level: 7 });
  if ((await page.locator('.az-opt').count()) !== 17) throw new Error('trebuie 17 acorduri');
  await reply(true);
  await page.getByText('Arpegiat').click();
  await page.screenshot({ path: `${SHOTS}/a07-acorduri.png` });
  await open('cadente', { level: 6 });
  if ((await page.locator('.az-opt').count()) !== 4) throw new Error('trebuie 4 cadențe');
  await reply(false);
  await page.getByText('🔊 Ce ai ales').click();
  await open('game', { level: 8 });
  if ((await page.locator('.az-opt').count()) !== 12) throw new Error('trebuie 12 game');
  await reply(true);
});

await step('exercițiu de la un nivel mai mare: mesaj, nu eroare', async () => {
  await page.goto(base);
  await seedEar({ level: 1 });
  await page.goto(base + '#/auz/acorduri');
  await page.getByText('apare de la un nivel mai mare decât E1').waitFor();
});

await step('testul de plasare: toate corecte duc la E6, nu mai sus', async () => {
  await open('plasare', { placed: false });
  for (let i = 0; i < 18; i++) {
    const headTxt = (await page.locator('.az-prog').textContent()) ?? '';
    if (!headTxt.startsWith(`Etapa E${Math.floor(i / 3) + 1} · întrebarea ${(i % 3) + 1} din 3`)) throw new Error(`titlu la ${i}: ${headTxt}`);
    await reply(true);
    await forward();
  }
  await page.locator('.vc-verdict', { hasText: 'Pornești la E6' }).waitFor();
  const p = await profile();
  if (p.level !== 6 || !p.placed) throw new Error(`profil ${p.level} ${p.placed}`);
  await page.screenshot({ path: `${SHOTS}/a08-plasare.png` });
});

await step('testul de plasare: două greșeli la E1 opresc testul la E1', async () => {
  await open('plasare', { placed: false, level: 4 });
  await reply(false); await forward();
  await reply(false); await forward();
  await reply(true); await forward();
  await page.locator('.vc-verdict', { hasText: 'Pornești la E1' }).waitFor();
  if ((await profile()).level !== 1) throw new Error('nivelul nu e E1');
});

await step('nivelul următor: propus când stăpânești tot, apar exercițiile noi', async () => {
  await page.goto(base);
  const yes = Array(12).fill(true);
  await seedEar({ recent: { trepte: yes, canta: yes } });
  await page.goto(base + '#/auz');
  await page.getByText('Ești gata de E2').waitFor();
  await page.getByText('Treci la E2', { exact: true }).click();
  await page.getByText('Gama majoră').first().waitFor();
  const items = await page.locator('.vc-item strong').allTextContents();
  if (items.join('|') !== 'Trepte|Cântă treapta|Intervale|Serii de note') throw new Error(`exerciții la E2: ${items.join('|')}`);
  if ((await profile()).level !== 2) throw new Error('nivelul nu s-a salvat');
});

await step('punctele slabe: lista, confuzia și seria doar din ce greșești', async () => {
  await page.goto(base);
  await seedEar({ level: 2, deck: { 'i:a:5': { box: 1, due: 0, seen: 6, correct: 1 }, 't:M:d7': { box: 1, due: 0, seen: 4, correct: 2 }, 'i:a:7': { box: 4, due: 0, seen: 8, correct: 8 } }, conf: { 'i:a:5': { n7: 4 } } });
  await page.goto(base + '#/auz');
  const weak = (await page.locator('.az-weak').textContent()) ?? '';
  if (!/4p ↑: 17% din 6/.test(weak) || !/treapta VII în major: 50% din 4/.test(weak) || /5p ↑:/.test(weak)) throw new Error(`lista: ${weak}`);
  if (!/Confunzi 4p ↑ cu 5p \(de 4 ori\)/.test(weak)) throw new Error('lipsește confuzia');
  await page.screenshot({ path: `${SHOTS}/a09-slabe.png`, fullPage: true });
  await page.getByText('Exersează ce greșești').click();
  await page.locator('.az-quiz').waitFor();
  const seen = new Set();
  for (let i = 0; i < 10; i++) {
    seen.add(await answer());
    await reply(true);
    await forward();
  }
  if ([...seen].sort().join('|') !== 'd7|n5') throw new Error(`a întrebat și altceva: ${[...seen].join('|')}`);
  await page.locator('.vc-verdict', { hasText: '10 din 10 corecte' }).waitFor();
});

await step('azi: cartonașele duc direct la următorul exercițiu nefăcut', async () => {
  await page.goto(base);
  await seedEar({ level: 2, sessions: [{ at: Date.now(), kind: 'trepte', score: 0.9, n: 10 }, { at: Date.now(), kind: 'canta', score: 0.5, n: 6 }], deck: { 't:M:d1': { box: 2, due: 0, seen: 10, correct: 9 } } });
  await page.evaluate(() => {
    const d = new Date();
    const day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    localStorage.setItem('solfegius.voce.v1', JSON.stringify({ v: 1, level: 3, placed: true, tol: 30, streak: 0, range: { low: 55, high: 67, workLow: 58, workHigh: 64, at: Date.now() }, vib: [], sessions: [{ at: Date.now(), kind: 'incalzire', score: 1 }, { at: Date.now(), kind: 'nota', score: 1 }], check: { day, health: 'bine' }, load: { day, sec: 0 } }));
  });
  await page.reload();
  const az = (await page.locator('.az-home').textContent()) ?? '';
  if (!/Gama majoră/.test(az) || !/Urmează azi: Intervale · 90% corecte/.test(az)) throw new Error(`cartonașul de auz: ${az}`);
  const vc = (await page.locator('.vc-home').textContent()) ?? '';
  if (!/Urmează azi: Vocaliza · ±30 cenți/.test(vc)) throw new Error(`cartonașul de voce: ${vc}`);
  if ((await page.locator('.vc-home').getAttribute('href')) !== '#/voce/vocaliza') throw new Error('cartonașul de voce nu duce la vocaliză');
  await page.screenshot({ path: `${SHOTS}/a11-azi-carduri.png`, fullPage: true });
  await page.locator('.az-home').click();
  await page.locator('.az-quiz').waitFor();
  if (!/Intervale/.test((await page.locator('.ex-title').textContent()) ?? '')) throw new Error('nu a deschis Intervale');
});

await step('vocea: „Cântă din auz” e în antrenamentul de azi', async () => {
  await page.goto(base + '#/voce');
  await page.locator('.vc-item[href="#/auz/canta"]').waitFor();
});

await step('progres: nivelurile de voce și de auz; resetarea le șterge și pe ele', async () => {
  await page.goto(base + '#/progres');
  const stats = (await page.locator('.stats').textContent()) ?? '';
  if (!/V3 · ±30/.test(stats) || !/E2 · 90%/.test(stats)) throw new Error(`statistici: ${stats}`);
  await page.screenshot({ path: `${SHOTS}/a12-progres.png` });
  page.once('dialog', (d) => void d.accept());
  await page.getByText('Resetează progresul').click();
  await page.waitForLoadState('load');
  const left = await page.evaluate(() => ['solfegius.voce.v1', 'solfegius.auz.v1'].filter((k) => localStorage.getItem(k)));
  if (left.length) throw new Error(`au rămas: ${left.join(', ')}`);
});

await step('cântă treapta: Do⁴ din microfon e tonica; altă treaptă cerută e recunoscută ca greșită', async () => {
  await page.goto(base);
  await seedEar();
  await page.goto(base + '#/auz/canta');
  await page.locator('.az-sing').waitFor();
  let ok = 0;
  for (let i = 0; i < 6; i++) {
    const target = Number(await page.locator('.az-quiz').getAttribute('data-target'));
    await page.getByText('🎙 Cadența, apoi cânt').click();
    await page.locator('.az-fb p').waitFor({ timeout: 15000 });
    const fb = (await page.locator('.az-fb').textContent()) ?? '';
    if (target % 12 === 0) { ok++; if (!/✓ Treapta I,/.test(fb)) throw new Error(`tonica nerecunoscută: ${fb}`); }
    else if (!/✗ Ai cântat treapta I \(Do\)\. Se cerea (III|V)\./.test(fb)) throw new Error(`greșeala nerecunoscută: ${fb}`);
    if (i === 0) await page.screenshot({ path: `${SHOTS}/a10-canta.png` });
    await page.getByText(i === 5 ? 'Vezi rezultatul ›' : 'Mai departe ›').click();
  }
  await page.locator('.vc-verdict', { hasText: `${ok} din 6 corecte` }).waitFor();
  const voce = await page.evaluate(() => JSON.parse(localStorage.getItem('solfegius.voce.v1') ?? '{}'));
  if (!(voce.load?.sec > 5)) throw new Error('minutele cântate nu s-au adunat la Vocea');
});

await step('istoricul apare în hub', async () => {
  await page.goto(base + '#/auz');
  await page.locator('.vc-sess li', { hasText: 'Cântă treapta' }).waitFor();
});

await browser.close();
server.close();
console.log(results.join('\n'));
if (errors.length) console.log('Erori în consolă:\n' + errors.join('\n'));
process.exit(results.some((r) => r.startsWith('✘')) || errors.length ? 1 : 0);
