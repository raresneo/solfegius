// Test cap-coadă pentru al doilea val de exerciții ghidate din carte (imaginația, linia, supratema, mercurul,
// vocalele, perspectiva), în Chromium headless, cu microfon simulat: un Do⁴ cântat cu vibrato, în buclă.
// Rulare: npm run build && node tests/e2e/carte.mjs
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
const GHID = 'solfegius.scena.ghid';
const next = () => page.locator('.g-controls .btn.primary').click();
/** Deschide un exercițiu ghidat, fără vocea povestitorului, și merge la pasul cerut. */
const open = async (id, stepNo) => {
  await page.goto(base + '#/scena/ghid');
  await page.locator('.g-row').first().waitFor();
  await page.goto(base + `#/scena/ghid/${id}`);
  await page.getByText('Acest exercițiu te ajută').waitFor();
  await page.getByText('Începe ghidat').click();
  for (let k = 1; k < stepNo; k++) await next();
  await page.getByText(`Pasul ${stepNo} din`).waitFor();
};
const toReflect = async () => {
  for (let k = 0; k < 12 && !(await page.locator('.st-check').count()); k++) await next();
  await page.locator('.st-check').waitFor();
};
const text = async (sel) => (await page.locator(sel).first().textContent()) ?? '';

await step('începe aici: 24 de exerciții, 18 din carte; cele noi sunt legate de exercițiul din catalog', async () => {
  await page.goto(base);
  await page.evaluate(([k]) => {
    localStorage.setItem('solfegius.scena.voce', '0');
    localStorage.setItem(k, JSON.stringify({ bucati: [{ at: Date.now() - 864e5, data: { verbs: ['vreau să o opresc', 'vreau să o conving', 'vreau să plec'] } }] }));
  }, [GHID]);
  await page.goto(base + '#/scena/ghid');
  await page.locator('.g-row').first().waitFor();
  if ((await page.locator('.g-row').count()) !== 24) throw new Error('nu sunt 24 de exerciții ghidate');
  if (!/18 exerciții din carte și 6 din cercetarea/.test(await text('#app'))) throw new Error('numărătoarea din titlu');
  for (const t of ['Imaginația: din privitor devii participant', 'Linia neîntreruptă', 'Supratema', 'Mercurul', 'Vocalele', 'Perspectiva']) await page.locator('.g-row', { hasText: t }).waitFor();
  await page.goto(base + '#/scena/ex/P2-V-06');
  await page.locator('a.g-link').waitFor();
});

await step('imaginația: alegi „Sunt înăuntru”, notezi ce ai făcut, apare în rezumat', async () => {
  await open('privitor', 6);
  await page.locator('.do-lens .seg-b', { hasText: 'Mă văd pe mine' }).click();
  await page.locator('.do-lens .g-do-note', { hasText: 'spectatorul tău' }).waitFor();
  await page.locator('.do-lens .seg-b', { hasText: 'Sunt înăuntru' }).click();
  await page.locator('.do-lens .g-do-note', { hasText: 'eu sunt' }).waitFor();
  await page.locator('.do-lens input').fill('am deschis fereastra');
  await page.screenshot({ path: `${SHOTS}/c01-privitor.png`, fullPage: true });
  await toReflect();
  await page.getByText('Imaginația: sunt înăuntru. Ai făcut: am deschis fereastra.').waitFor();
});

await step('linia: două înregistrări cu microfonul, desenul frazei și verdictul pentru varianta legată', async () => {
  await open('linie', 2);
  await page.locator('.do-line-a').getByText('● Pornește și cântă').click();
  await page.locator('.do-line-a').getByText('■ Gata').waitFor();
  await page.locator('.do-line-a .g-mic.on').waitFor({ timeout: 5000 });
  await page.waitForTimeout(1800);
  await page.locator('.do-line-a').getByText('■ Gata').click();
  await page.locator('.do-line-a .g-line-row').waitFor({ timeout: 5000 });
  if (!/Nu am prins nicio oprire/.test(await text('.do-line-a .g-do-note'))) throw new Error(`nota continuă a fost luată drept ruptă: ${await text('.do-line-a .g-do-note')}`);
  await next();
  await next();
  await page.getByText('Pasul 4 din').waitFor();
  if ((await page.locator('.do-line-b .g-line-row').count()) !== 1) throw new Error('varianta separată nu apare la pasul legat');
  await page.locator('.do-line-b').getByText('● Pornește și cântă').click();
  await page.locator('.do-line-b .g-mic.on').waitFor({ timeout: 5000 });
  await page.waitForTimeout(1800);
  await page.locator('.do-line-b').getByText('■ Gata').click();
  await page.locator('.do-line-b .g-do-note.ok', { hasText: 'nicio oprire' }).waitFor({ timeout: 5000 });
  if ((await page.locator('.do-line-b .g-line-row').count()) !== 2) throw new Error('lipsesc cele două rânduri');
  if (!(await page.locator('.do-line-b .g-line i.on').count())) throw new Error('fraza nu e desenată');
  await page.screenshot({ path: `${SHOTS}/c02-linie.png`, fullPage: true });
  await toReflect();
  await page.getByText(/Linia: Legat: sunet \d+% din timp, nicio oprire/).waitFor();
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), GHID);
  if (saved.linie) throw new Error('sesiunea se salvează abia la final');
});

await step('supratema: starea e respinsă, verbul e primit; bucățile vin din „Bucăți și sarcini”', async () => {
  await open('supratema', 2);
  await page.locator('.do-super input').fill('vreau să fiu fericită');
  await page.locator('.do-super .g-do-note', { hasText: '„fericită” e o stare' }).waitFor();
  if (!(await page.locator('.do-super input.bad').count())) throw new Error('câmpul nu e marcat');
  await page.locator('.do-super input').fill('vreau să-l conving să rămână');
  await page.locator('.do-super .g-do-note.ok', { hasText: 'E o acțiune' }).waitFor();
  await next();
  await next();
  await page.getByText('Pasul 4 din').waitFor();
  await page.locator('.do-serve .g-super', { hasText: 'Supratema: vreau să-l conving să rămână' }).waitFor();
  if ((await page.locator('.do-serve .g-serve').count()) !== 3) throw new Error('trebuie 3 bucăți');
  if ((await page.locator('.do-serve .g-serve input').first().inputValue()) !== 'vreau să o opresc') throw new Error('verbele nu vin din exercițiul cu bucățile');
  for (const [k, t] of [[0, '→ Duce'], [1, '✕ Nu duce'], [2, '→ Duce']]) await page.locator('.do-serve .g-serve').nth(k).locator('.seg-b', { hasText: t }).click();
  await page.locator('.do-serve .g-do-note', { hasText: '2 din 3 bucăți duc spre supratemă. La bucata 2' }).waitFor();
  await page.screenshot({ path: `${SHOTS}/c03-supratema.png`, fullPage: true });
  await toReflect();
  await page.getByText('Supratema: vreau să-l conving să rămână.').waitFor();
  for (let i = 0; i < 3; i++) await page.locator('.st-check .chk').nth(i).getByText('Da', { exact: true }).click();
  await page.getByText('Vezi rezultatul').click();
  await page.locator('.result .score[data-done]').waitFor({ timeout: 5000 });
  await open('supratema', 2);
  if ((await page.locator('.do-super input').inputValue()) !== 'vreau să-l conving să rămână') throw new Error('supratema nu e ținută minte');
});

await step('mercurul: picătura pornește, întreruperile se numără, se oprește', async () => {
  await open('mercur', 3);
  await page.locator('.do-flow').getByText('▶ Pornește mercurul').click();
  await page.waitForTimeout(900);
  const left = await page.locator('.g-flow-ball').evaluate((el) => parseFloat(el.style.left));
  if (!(left > 3 && left < 40)) throw new Error(`picătura la ${left}%`);
  if ((await page.locator('.g-flow-joints span.on').count()) !== 1) throw new Error('încheietura curentă nu e marcată');
  await page.locator('.do-flow').getByText('✂ S-a rupt').click();
  await page.locator('.g-flow-n', { hasText: 'Întreruperi: 1' }).waitFor();
  await page.screenshot({ path: `${SHOTS}/c04-mercur.png`, fullPage: true });
  await page.locator('.do-flow').getByText('■ Oprește').click();
  await page.locator('.do-flow .g-do-note', { hasText: 'cel puțin un drum' }).waitFor();
});

await step('vocalele: cinci vocale pe aceeași notă; nota constantă a microfonului dă „vocale egale”', async () => {
  await open('vocale', 3);
  await page.locator('.do-vowels').getByText('● Pornește și cântă').click();
  await page.locator('.g-vowel', { hasText: 'E' }).waitFor({ timeout: 8000 });
  await page.screenshot({ path: `${SHOTS}/c05-vocale-live.png`, fullPage: true });
  await page.locator('.do-vowels .g-vrow').first().waitFor({ timeout: 20000 });
  if ((await page.locator('.do-vowels .g-vrow').count()) !== 5) throw new Error('trebuie 5 rânduri');
  if (await page.locator('.do-vowels .g-vrow.miss').count()) throw new Error('o vocală nu a fost auzită');
  const note = await text('.do-vowels .g-do-note');
  if (!/Vocale egale: cel mult \d+ (de )?cenți și \d dB/.test(note)) throw new Error(`verdict: ${note}`);
  await page.screenshot({ path: `${SHOTS}/c06-vocale.png`, fullPage: true });
  await toReflect();
  await page.getByText(/Vocale: Vocale egale/).waitFor();
});

await step('perspectiva: harta pe bucăți; tot din prima bucată e respins, un singur vârf târziu e primit', async () => {
  await open('perspectiva', 2);
  if ((await page.locator('.do-dose .g-dose-row').count()) !== 3) throw new Error('trebuie 3 bucăți, câte verbe ai la „Bucăți”');
  if (!/1\. vreau să o opresc/.test(await text('.do-dose .g-dose-row'))) throw new Error('bucățile nu poartă verbele tale');
  const pick = (k, l) => page.locator('.do-dose .g-dose-row').nth(k).locator('.seg-b', { hasText: new RegExp(`^${l}$`) }).click();
  await pick(0, 5);
  await pick(1, 3);
  await pick(2, 2);
  await page.locator('.do-dose .g-do-note', { hasText: 'Dai tot din prima bucată' }).waitFor();
  await pick(0, 2);
  await pick(2, 5);
  await page.locator('.do-dose .g-do-note.ok', { hasText: 'Un singur vârf, la bucata 3 din 3' }).waitFor();
  if ((await page.locator('.do-dose .g-dose i.peak').count()) !== 1) throw new Error('vârful nu e marcat');
  await page.screenshot({ path: `${SHOTS}/c07-perspectiva.png`, fullPage: true });
  await page.locator('.do-dose').getByText('＋ bucată').click();
  await page.locator('.do-dose .g-do-note', { hasText: 'Alege un nivel' }).waitFor();
  if ((await page.locator('.do-dose .g-dose-row').count()) !== 4) throw new Error('bucata nouă nu apare');
  await page.locator('.do-dose').getByText('− bucată').click();
  await toReflect();
  await page.getByText(/Harta ariei \(2 · 3 · 5\)/).waitFor();
});

await step('vocea: exercițiile de voce din carte sunt legate din tab-ul Voce', async () => {
  await page.goto(base + '#/voce');
  await page.locator('.vc-book a').first().waitFor();
  if ((await page.locator('.vc-book a').count()) !== 2) throw new Error('trebuie două legături: vocalele și linia');
  await page.locator('.vc-book a', { hasText: 'Vocalele' }).click();
  await page.getByText('Acest exercițiu te ajută').waitFor();
  if (!/Vocalele: aceeași notă, cinci culori/.test(await text('#app'))) throw new Error('legătura nu duce la exercițiul cu vocalele');
});

await browser.close();
server.close();
console.log(results.join('\n'));
if (errors.length) console.log('ERORI ÎN CONSOLĂ:\n' + errors.join('\n'));
const failed = results.some((r) => r.startsWith('✘')) || errors.length > 0;
process.exit(failed ? 1 : 0);
