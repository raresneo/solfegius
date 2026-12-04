// Test cap-coadă pentru „Instrumentele orchestrei”, în Chromium headless: galeria, fișa unui instrument, testul
// „Cine cântă?” și sunetul real (se măsoară ce iese din difuzor). Răspunsul corect se citește din data-answer.
// Rulare: npm run build && node tests/e2e/instrumente.mjs
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';

const DIST = new URL('../../dist/', import.meta.url).pathname;
const SHOTS = process.env.SHOTS_DIR ?? 'test-results';
mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json',
  '.map': 'application/json', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png' };
const IDS = ['vioara', 'violoncel', 'contrabas', 'harpa', 'flaut', 'oboi', 'clarinet', 'fagot', 'corn', 'trompeta', 'trombon', 'tuba', 'timpani'];
const FAMILY = { coarde: IDS.slice(0, 4), lemne: IDS.slice(4, 8), alamuri: IDS.slice(8, 12), percutie: IDS.slice(12) };
const familyOf = (id) => Object.keys(FAMILY).find((f) => FAMILY[f].includes(id));

const server = createServer((req, res) => {
  let p = decodeURIComponent((req.url ?? '/').split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = join(DIST, p);
  if (!existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
// Tot ce pleacă spre difuzor trece și printr-un analizor, ca testul să poată măsura că se aude ceva.
await ctx.addInitScript(() => {
  const AC = window.AudioContext;
  const taps = [];
  window.__level = () => {
    let peak = 0;
    for (const a of taps) {
      const buf = new Float32Array(a.fftSize);
      a.getFloatTimeDomainData(buf);
      for (const v of buf) peak = Math.max(peak, Math.abs(v));
    }
    return peak;
  };
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    if (dest instanceof AudioDestinationNode) {
      let a = dest.context.__tap;
      if (!a) {
        a = dest.context.createAnalyser();
        a.fftSize = 2048;
        dest.context.__tap = a;
        taps.push(a);
      }
      connect.call(this, a);
    }
    return connect.call(this, dest, ...rest);
  };
  void AC;
});
const page = await ctx.newPage();
const errors = [];
const requested = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' && !/\/(voce|foto)\//.test(m.location()?.url ?? '')) errors.push(m.text()); });
page.on('response', (r) => { if (/\/instrumente\//.test(r.url())) requested.push(`${r.status()} ${r.url().split('/instrumente/')[1]}`); });
const results = [];
const step = async (name, fn) => {
  try { await fn(); results.push(`✔ ${name}`); } catch (e) { results.push(`✘ ${name}: ${e.message.split('\n')[0]}`); }
};
const KEY = 'solfegius.instrumente.v1';
const stats = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
/** Cel mai tare vârf auzit în următoarele `ms` milisecunde. */
const loudest = async (ms) => {
  let peak = 0;
  const end = Date.now() + ms;
  while (Date.now() < end) {
    peak = Math.max(peak, await page.evaluate(() => window.__level()));
    await page.waitForTimeout(40);
  }
  return peak;
};
const imagesLoaded = (sel) => page.locator(sel).evaluateAll((xs) => Promise.all(xs.map((x) => x.decode().then(() => x.naturalWidth, () => 0))));
const openQuiz = async (stage) => {
  await page.goto(base);
  await page.evaluate(([k]) => { localStorage.setItem('solfegius.auz.seed', '11'); localStorage.removeItem(k); }, [KEY]);
  await page.goto(base + '#/auz/instrumente/' + stage);
  await page.getByText('▶ Ascultă primul instrument').click();
  await page.locator('.iq-grid').waitFor();
};
const target = () => page.locator('.iq-grid').getAttribute('data-answer');
const options = () => page.locator('.iq-card').evaluateAll((bs) => bs.map((b) => b.dataset.id));

await step('Auz: cartonașul „Cine cântă?” duce la galerie', async () => {
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem('solfegius.auz.v1', JSON.stringify({ v: 1, level: 1, placed: true, mode: 'trepte', deck: {}, conf: {}, recent: {}, sessions: [] })));
  await page.goto(base + '#/auz');
  await page.locator('.ig-card', { hasText: '13 instrumente, cu fotografii și sunete reale' }).waitFor();
  await page.locator('.ig-card').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/i00-auz.png` });
  await page.locator('.ig-card').click();
  await page.getByRole('heading', { name: 'Instrumentele orchestrei' }).waitFor();
  if (!(await page.locator('.tabbar').isVisible())) throw new Error('galeria trebuie să păstreze bara de jos');
});

await step('galeria: 13 fotografii reale încărcate, pe familii, 5 etape, creditul surselor, nimic nu iese din ecran', async () => {
  await page.goto(base + '#/auz/instrumente');
  const ids = await page.locator('.ig-tile').evaluateAll((xs) => xs.map((x) => x.dataset.id));
  if (ids.join() !== IDS.join()) throw new Error(`instrumente: ${ids.join()}`);
  const widths = await imagesLoaded('.ig-tile img');
  if (widths.some((w) => w !== 480)) throw new Error(`fotografii neîncărcate: ${widths.join()}`);
  const fams = await page.locator('.ig-fam').allTextContents();
  if (fams.join('|') !== 'Coarde|Suflători de lemn|Alămuri|Percuție') throw new Error(`familii: ${fams.join('|')}`);
  if ((await page.locator('.vc-item[data-stage]').count()) !== 5) throw new Error('trebuie 5 etape');
  if (!/Wikimedia Commons.*VSCO 2 Community Edition/.test((await page.locator('.credits').textContent()) ?? '')) throw new Error('lipsește creditul surselor');
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) throw new Error('pagina iese din ecran pe lățime');
  await page.screenshot({ path: `${SHOTS}/i01-galerie.png`, fullPage: true });
});

await step('fișa oboiului: fotografie, cum îl recunoști, unde îl întâlnești, autorul și licența fotografiei', async () => {
  await page.locator('.ig-tile[data-id="oboi"]').click();
  await page.getByRole('heading', { name: 'Oboi' }).waitFor();
  if (await page.locator('.tabbar').isVisible()) throw new Error('bara de jos e vizibilă în fișă');
  if ((await imagesLoaded('.ig-hero img'))[0] !== 480) throw new Error('fotografia mare nu s-a încărcat');
  const text = (await page.locator('.vc-card').textContent()) ?? '';
  if (!/Cum îl recunoști.*ancie dublă.*Unde îl întâlnești.*La-ul/.test(text)) throw new Error('lipsesc explicațiile');
  await page.locator('.ig-credit a').waitFor();
  const credit = (await page.locator('.ig-credit').textContent()) ?? '';
  if (!/^Foto: .+, CC (BY|BY-SA) \d\.\d, decupată și micșorată\. Sunet: VSCO 2 Community Edition, CC0\.$/.test(credit)) throw new Error(`credit: ${credit}`);
  const href = await page.locator('.ig-credit a').getAttribute('href');
  if (!/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(href ?? '')) throw new Error(`legătura fotografiei: ${href}`);
  await page.screenshot({ path: `${SHOTS}/i02-fisa.png`, fullPage: true });
});

await step('fișa: „Ascultă” și cele trei registre scot sunet real, apoi se face liniște', async () => {
  await page.locator('[data-play="motiv"]').click();
  const motif = await loudest(1200);
  if (motif < 0.02) throw new Error(`motivul nu se aude (vârf ${motif.toFixed(4)})`);
  if (motif > 0.95) throw new Error(`motivul e prea tare (vârf ${motif.toFixed(2)})`);
  for (const k of ['0', '1', '2']) {
    await page.locator(`[data-play="${k}"]`).click();
    const peak = await loudest(500);
    if (peak < 0.02) throw new Error(`registrul ${k} nu se aude (vârf ${peak.toFixed(4)})`);
  }
  await page.waitForTimeout(2300);
  const after = await loudest(300);
  if (after > 0.01) throw new Error(`după note nu se face liniște (vârf ${after.toFixed(4)})`);
  if ((await page.locator('.ig-fb').textContent())?.trim()) throw new Error('a apărut un mesaj de eroare');
});

await step('fișa timpanilor: butoanele se numesc după tobe, nu după registre', async () => {
  await page.goto(base + '#/auz/instrumente/vezi/timpani');
  const labels = await page.locator('.ig-play .btn.ghost').allTextContents();
  if (labels.join('|') !== 'Toba 1|Toba 2|Toba 3') throw new Error(`etichete: ${labels.join('|')}`);
  await page.goto(base + '#/auz/instrumente/vezi/violoncel');
  await page.getByText('Aici auzi partida de violoncele, nu un singur instrument.').waitFor();
});

await step('„De departe”: 4 fotografii din familii diferite, sunetul pornește, răspuns corect și răspuns greșit', async () => {
  await openQuiz('departe');
  if (await page.locator('.tabbar').isVisible()) throw new Error('bara de jos e vizibilă în test');
  const heard = await loudest(900);
  if (heard < 0.02) throw new Error(`întrebarea nu se aude (vârf ${heard.toFixed(4)})`);
  const want = await target();
  const opts = await options();
  if (opts.length !== 4 || new Set(opts).size !== 4 || !opts.includes(want)) throw new Error(`variante: ${opts.join()} pentru ${want}`);
  if (opts.filter((o) => familyOf(o) === familyOf(want)).length !== 1) throw new Error(`variante din aceeași familie cu ${want}: ${opts.join()}`);
  if ((await imagesLoaded('.iq-card img')).some((w) => w !== 480)) throw new Error('fotografiile variantelor nu s-au încărcat');
  if (await page.locator('.iq-next').isVisible()) throw new Error('„Următorul” apare înainte de răspuns');
  await page.screenshot({ path: `${SHOTS}/i03-intrebare.png` });
  await page.locator(`.iq-card[data-id="${want}"]`).click();
  await page.locator('.az-fb.ok', { hasText: /^Da, / }).waitFor();
  if ((await page.locator('.iq-card.ok').count()) !== 1 || (await page.locator('.iq-card.bad').count()) !== 0) throw new Error('marcajul răspunsului corect');
  await page.screenshot({ path: `${SHOTS}/i04-corect.png` });
  await page.locator('.iq-next').click();
  const want2 = await target();
  const wrong = (await options()).find((o) => o !== want2);
  await page.waitForTimeout(2700);
  await page.locator(`.iq-card[data-id="${wrong}"]`).click();
  await page.locator('.az-fb.bad', { hasText: /^Era .+, nu .+\./ }).waitFor();
  if ((await page.locator('.iq-card.ok').count()) !== 1 || (await page.locator('.iq-card.bad').count()) !== 1) throw new Error('marcajele de corect și greșit');
  const replay = await loudest(900);
  if (replay < 0.02) throw new Error('după o greșeală instrumentul corect nu se mai aude o dată');
  await page.screenshot({ path: `${SHOTS}/i05-gresit.png` });
  await page.locator(`.iq-card[data-id="${want2}"]`).click({ force: true }).catch(() => undefined);
  const s = await stats();
  if (s.seen[want].ok !== 1 || s.seen[want2].n !== 1 || s.seen[want2].ok !== 0) throw new Error('răspunsurile nu au ajuns în statistici');
  if (s.conf[`${want2}>${wrong}`] !== 1) throw new Error('confuzia nu a fost notată');
});

await step('„De departe” până la capăt: 7 din 8, lista confuziilor, cel mai bun scor în galerie', async () => {
  for (let i = 2; i < 8; i++) {
    await page.locator('.iq-next').click();
    await page.locator(`.iq-card[data-id="${await target()}"]`).click();
    await page.locator('.az-fb.ok').waitFor();
  }
  if ((await page.locator('.iq-next').textContent()) !== 'Vezi rezultatul ›') throw new Error('ultimul buton nu anunță rezultatul');
  await page.locator('.iq-next').click();
  await page.locator('.score', { hasText: '7 / 8' }).waitFor();
  await page.locator('.iq-wrong li', { hasText: 'luat drept' }).waitFor();
  await page.screenshot({ path: `${SHOTS}/i06-rezultat.png` });
  await page.waitForTimeout(1500);
  const silent = await loudest(300);
  if (silent > 0.01) throw new Error('încă se aude ceva pe ecranul de rezultat');
  await page.getByRole('link', { name: 'Galeria' }).click();
  await page.locator('.vc-item[data-stage="departe"] .badge', { hasText: '88%' }).waitFor();
});

await step('„Lemnele”: mereu aceleași 4 în aceeași ordine, 8 din 8 dă stea', async () => {
  await openQuiz('lemne');
  for (let i = 0; i < 8; i++) {
    const opts = await options();
    if (opts.join() !== FAMILY.lemne.join()) throw new Error(`variante la lemne: ${opts.join()}`);
    await page.locator(`.iq-card[data-id="${await target()}"]`).click();
    await page.locator('.az-fb.ok').waitFor();
    await page.locator('.iq-next').click();
  }
  await page.locator('.score', { hasText: '8 / 8' }).waitFor();
  await page.getByText('Toate recunoscute.').waitFor();
  await page.goto(base + '#/auz/instrumente');
  await page.locator('.vc-item[data-stage="lemne"] .badge', { hasText: '★' }).waitFor();
});

await step('„Toată orchestra”: variantele includ rude din aceeași familie', async () => {
  await openQuiz('toate');
  let kin = 0;
  for (let i = 0; i < 8; i++) {
    const want = await target();
    const opts = await options();
    if (opts.length !== 4 || new Set(opts).size !== 4 || !opts.includes(want)) throw new Error(`variante: ${opts.join()} pentru ${want}`);
    kin += opts.filter((o) => o !== want && familyOf(o) === familyOf(want)).length;
    if (familyOf(want) !== 'percutie' && !opts.some((o) => o !== want && familyOf(o) === familyOf(want))) throw new Error(`fără rude pentru ${want}: ${opts.join()}`);
    await page.locator(`.iq-card[data-id="${want}"]`).click();
    await page.locator('.iq-next').click();
  }
  if (kin < 8) throw new Error(`prea puține variante din aceeași familie: ${kin}`);
});

await step('plecarea din test oprește sunetul; cartonașul din Auz arată procentul', async () => {
  await openQuiz('alamuri');
  await page.locator(`.iq-card[data-id="${await target()}"]`).click();
  await page.locator('.az-fb.ok').waitFor();
  if ((await loudest(200)) < 0.02) throw new Error('motivul ar trebui să se audă încă');
  await page.goBack();
  await page.waitForTimeout(250);
  const peak = await loudest(400);
  if (peak > 0.01) throw new Error(`sunetul continuă după ieșire (vârf ${peak.toFixed(3)})`);
  await page.goto(base + '#/auz');
  await page.locator('.ig-card', { hasText: /% recunoscute din \d+/ }).waitFor();
});

await step('fișierele cerute au venit toate (niciun 404), instrument necunoscut duce la galerie', async () => {
  const bad = requested.filter((r) => !r.startsWith('200') && !r.startsWith('206') && !r.startsWith('304'));
  if (bad.length) throw new Error(`cereri eșuate: ${bad.join(', ')}`);
  if (!requested.some((r) => r.endsWith('index.json'))) throw new Error('manifestul cu autori nu a fost cerut');
  await page.goto(base + '#/auz/instrumente/vezi/nimic');
  await page.getByRole('heading', { name: 'Instrumentele orchestrei' }).waitFor();
});

await browser.close();
server.close();
console.log(results.join('\n'));
if (errors.length) console.log('Erori în consolă:\n' + errors.join('\n'));
process.exit(results.some((r) => r.startsWith('✘')) || errors.length ? 1 : 0);
