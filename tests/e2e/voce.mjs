// Test cap-coadă pentru Vocea (antrenorul adaptiv), în Chromium headless, cu microfon simulat:
// un Do⁴ cântat cu vibrato de 5,5 Hz și ±40 de cenți, cu armonice, în buclă.
// Rulare: npm run build && node tests/e2e/voce.mjs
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
const KEY = 'solfegius.voce.v1';
/** Profil cu zona de lucru pe Do⁴, ca toate țintele să cadă pe nota microfonului simulat. */
const seedProfile = (extra = {}) => page.evaluate(([k, x]) => {
  const d = new Date();
  const day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  localStorage.setItem(k, JSON.stringify({ v: 1, level: 1, placed: true, tol: 50, streak: 0, range: { low: 55, high: 67, workLow: 60, workHigh: 60, at: Date.now() }, vib: [], sessions: [], check: { day, health: 'bine' }, load: { day, sec: 0 }, ...x }));
}, [KEY, extra]);

await step('azi: cardul Vocii și tab-ul Voce', async () => {
  await page.goto(base);
  await page.getByText('Vocea · antrenor adaptiv').waitFor();
  await page.locator('.vc-home').waitFor();
  if (!/Află-ți nivelul vocal/.test((await page.locator('.vc-home').textContent()) ?? '')) throw new Error('cardul nu propune testul de plasare');
  if (!(await page.locator('.tabbar a[data-tab="voce"]').count())) throw new Error('lipsește tab-ul Voce');
});

await step('hub: întrebarea despre voce, profilul V1, testul de plasare, exercițiile de azi', async () => {
  await page.goto(base + '#/voce');
  await page.getByText('Cum îți simți vocea azi?').waitFor();
  if (!(await page.locator('.tabbar a[data-tab="voce"].active').count())) throw new Error('tab-ul Voce nu e activ');
  await page.getByText('🙂 Bine').click();
  await page.locator('.vc-prof').waitFor();
  if (await page.locator('.vc-check').count()) throw new Error('întrebarea a rămas după răspuns');
  await page.getByText('🎯 Test de plasare (~4 min)').waitFor();
  const items = await page.locator('.vc-item').count();
  if (items !== 11) throw new Error(`${items} exerciții, nu 11 (încălzire, ambitus, notă, vocaliză, messa, agilitate, cântă din auz, plus patru de tehnică)`);
  if (!/Încălzire ghidată/.test((await page.locator('.vc-item').first().textContent()) ?? '')) throw new Error('încălzirea nu e prima în antrenamentul de azi');
  if ((await page.locator('.vc-item.locked').count()) !== 2) throw new Error('messa și agilitatea nu sunt marcate pentru V5+ și V6+');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOTS}/v01-hub.png` });
});

await step('răgușeala oprește exercițiile și trimite la respirație', async () => {
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await page.reload();
  await page.getByText('😣 Răgușită sau doare').click();
  await page.getByText('Azi lași vocea să se odihnească.').waitFor();
  await page.goto(base + '#/voce/nota');
  await page.getByText('Azi lași vocea să se odihnească.').waitFor();
  if (await page.getByText('🎙 Cânt').count()) throw new Error('exercițiul pornește cu vocea răgușită');
});

await step('nota ținută: Do⁴ cu vibrato e reușit, vibrato-ul se măsoară la ~5,5 Hz, mod concentrat', async () => {
  await page.goto(base);
  await seedProfile();
  await page.goto(base + '#/voce/nota');
  if (await page.locator('.tabbar').isVisible()) throw new Error('bara de jos e vizibilă în exercițiu');
  await page.getByText('🎙 Cânt').click();
  await page.locator('.vc-status', { hasText: 'Ține nota' }).waitFor({ timeout: 6000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SHOTS}/v02-nota-live.png` });
  await page.locator('.vc-card').waitFor({ timeout: 8000 });
  const card = (await page.locator('.vc-card').textContent()) ?? '';
  if (!/Notă reușită/.test(card)) throw new Error(`nota nu e reușită: ${card.slice(0, 160)}`);
  const m = card.match(/Vibrato: (\d+\.\d) oscilații pe secundă, ±(\d+) cenți/);
  if (!m) throw new Error(`vibrato nemăsurat: ${card.slice(0, 200)}`);
  if (Math.abs(Number(m[1]) - 5.5) > 0.6) throw new Error(`rata ${m[1]}`);
  if (Number(m[2]) < 20 || Number(m[2]) > 60) throw new Error(`amplitudinea ±${m[2]}`);
  await page.screenshot({ path: `${SHOTS}/v03-nota-rezultat.png` });
  for (let i = 0; i < 2; i++) {
    await page.getByText('Nota următoare ›').click();
    await page.getByText('🎙 Cânt').click();
    await page.locator('.vc-card').waitFor({ timeout: 8000 });
  }
  await page.getByText('Vezi rezumatul ›').click();
  await page.getByText('3 din 3 note reușite.').waitFor();
  if (!(await page.getByText('Toleranța s-a strâns la ±40 cenți.').count())) throw new Error('toleranța nu s-a strâns după 3 reușite');
});

await step('vocaliza: Do, pas în sus, Do pe metronom; Do-urile trec, nota de sus cântată ca Do nu', async () => {
  await page.goto(base);
  await seedProfile();
  await page.goto(base + '#/voce/vocaliza');
  const chips = await page.locator('.vc-chip').count();
  if (chips !== 3) throw new Error(`${chips} note în vocaliză`);
  await page.getByText('🎙 Cânt').click();
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${SHOTS}/v04-vocaliza.png` });
  await page.locator('.vc-status', { hasText: 'note în toleranță' }).waitFor({ timeout: 12000 });
  const cls = await page.locator('.vc-chip').evaluateAll((els) => els.map((e) => e.className));
  if (!/ok/.test(cls[0]) || !/bad/.test(cls[1]) || !/ok/.test(cls[2])) throw new Error(`note: ${cls.join(' | ')}`);
  if (!/altă notă/.test((await page.locator('.vc-status').textContent()) ?? '')) throw new Error('nota greșită nu e numită „altă notă”');
  await page.screenshot({ path: `${SHOTS}/v05-vocaliza-rezultat.png` });
});

await step('messa di voce: volum constant dă „crescendo mic”, intonația rămâne pe loc', async () => {
  await page.goto(base);
  await seedProfile({ level: 5, tol: 20 });
  await page.goto(base + '#/voce/messa');
  await page.locator('.vc-mdv').waitFor();
  await page.getByText('🎙 Cânt').click();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${SHOTS}/v06-messa.png` });
  await page.locator('.vc-card', { hasText: 'Crescendo' }).waitFor({ timeout: 12000 });
  const card = (await page.locator('.vc-card').first().textContent()) ?? '';
  if (!/Crescendo mic/.test(card)) throw new Error(card.slice(0, 160));
  if (!/Intonația a rămas pe loc/.test(card)) throw new Error(card.slice(0, 240));
});

await step('ambitusul: pornește de la nota ta, te oprești când vrei, zona de lucru fără clasificare de voce', async () => {
  await page.goto(base);
  await seedProfile({ range: null });
  await page.goto(base + '#/voce/ambitus');
  await page.getByText('🎙 Încep').click();
  await page.locator('.vc-target', { hasText: 'Urcăm' }).waitFor({ timeout: 8000 });
  await page.screenshot({ path: `${SHOTS}/v07-ambitus.png` });
  await page.getByText('✋ Mă opresc aici').click();
  await page.locator('.vc-target', { hasText: 'Coborâm' }).waitFor({ timeout: 4000 });
  await page.getByText('✋ Mă opresc aici').click();
  await page.getByText('Ambitusul de azi').waitFor({ timeout: 6000 });
  const prof = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
  if (prof.range?.low !== 60 || prof.range?.high !== 60) throw new Error(`ambitus ${JSON.stringify(prof.range)}`);
});

await step('testul de plasare: trei note, apoi scara; scara cântată pe o singură notă plafonează nivelul', async () => {
  await page.goto(base);
  await seedProfile({ placed: false });
  await page.goto(base + '#/voce/plasare');
  await page.getByText('Pasul 1 din 2: trei note ținute').waitFor();
  for (let i = 0; i < 3; i++) {
    await page.getByText('🎙 Cânt').click();
    await page.locator('.vc-card').waitFor({ timeout: 8000 });
    await page.getByText(i < 2 ? 'Nota următoare ›' : 'Vezi rezumatul ›').click();
  }
  await page.getByText('Pasul 2 din 2: scara').waitFor();
  await page.getByText('🎙 Cânt').click();
  await page.locator('.vc-status', { hasText: 'note în toleranță' }).waitFor({ timeout: 20000 });
  await page.getByText('Vezi rezumatul ›').click();
  await page.locator('.vc-verdict', { hasText: 'Pornești la V' }).waitFor({ timeout: 5000 });
  const v = (await page.locator('.vc-verdict').first().textContent()) ?? '';
  const lvl = Number(v.match(/V(\d)/)?.[1]);
  if (!(lvl >= 1 && lvl <= 2)) throw new Error(`nivel propus ${v}`);
  const card = (await page.locator('.vc-card').first().textContent()) ?? '';
  if (!/Vibrato prezent/.test(card)) throw new Error('vibrato-ul nu a fost recunoscut la plasare');
  const prof = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
  if (!prof.placed || prof.level !== lvl) throw new Error(`profil ${prof.placed} ${prof.level}`);
  await page.screenshot({ path: `${SHOTS}/v09-plasare.png` });
});

await step('la ce te ajută: cardul e deschis prima dată la fiecare exercițiu, cu „pe scenă”, semn și ce eviți', async () => {
  await page.goto(base);
  await seedProfile();
  for (const [route, word] of [['nota', 'fără să cobori spre final'], ['vocaliza', 'un singur aer'], ['messa', 'fără să muți nota'], ['agilitate', 'note repezi'], ['ambitus', 'zona ta'], ['vibrato', 'fără să-l fabrici'], ['sirena', 'fără ruptură'], ['staccato', 'fără lovitură din gât'], ['suflu', 'fără să rămâi fără aer']]) {
    await page.goto(base + `#/voce/${route}`);
    await page.locator('.vc-help[open]').waitFor();
    const t = (await page.locator('.vc-help').textContent()) ?? '';
    for (const need of ['Acest exercițiu te ajută:', 'Pe scenă:', 'Semn că a mers:', 'Evită:', word]) if (!t.includes(need)) throw new Error(`${route}: lipsește „${need}”`);
  }
  await page.screenshot({ path: `${SHOTS}/v10-ajuta.png`, fullPage: true });
});

await step('vibrato natural: trei încercări; 5,5 pe secundă e „regulat”, iar vibrato-ul continuu nu trece drept „ton drept, apoi liber”', async () => {
  await page.goto(base + '#/voce');
  await page.locator('.vc-item', { hasText: 'Vibrato natural' }).click();
  await page.locator('.vc-help-what', { hasText: 'Apare singur' }).waitFor();
  await page.getByText('🎙 Cânt').click();
  await page.locator('.vc-card.ok', { hasText: 'Vibrato regulat' }).waitFor({ timeout: 12000 });
  if (!/5,[4-6] oscilații pe secundă, ±\d+ cenți\. E în zona obișnuită/.test((await page.locator('.vc-card').textContent()) ?? '')) throw new Error(`vibrato: ${await page.locator('.vc-card').textContent()}`);
  await page.screenshot({ path: `${SHOTS}/v11-vibrato.png`, fullPage: true });
  await page.getByText('Mai departe ›').click();
  await page.getByText('2 din 3 · Drept, apoi liber').waitFor();
  await page.getByText('🎙 Cânt').click();
  await page.locator('.vc-card.bad', { hasText: 'Vibrato de la început' }).waitFor({ timeout: 12000 });
  await page.getByText('Mai departe ›').click();
  await page.getByText('🎙 Cânt').click();
  await page.locator('.vc-card.ok', { hasText: 'Vibrato regulat' }).waitFor({ timeout: 12000 });
  await page.getByText('Vezi rezumatul ›').click();
  await page.locator('.vc-card', { hasText: 'Viteza rămâne aceeași la volum mediu și la piano' }).waitFor();
  await page.getByText('Repere, nu note de trecere').waitFor();
  await page.screenshot({ path: `${SHOTS}/v12-vibrato-rezumat.png`, fullPage: true });
  const prof = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
  const ses = prof.sessions.at(-1);
  if (ses.kind !== 'vibrato' || Math.abs(ses.score - 2 / 3) > 0.01 || Math.abs(ses.stats.rate - 5.5) > 0.2) throw new Error(`sesiune: ${JSON.stringify(ses)}`);
  if (prof.vib.length < 2) throw new Error('vibrato-ul nu a intrat în istoricul tău');
  await page.goto(base + '#/voce');
  await page.locator('.vc-item').first().waitFor();
  await page.goto(base + '#/voce/vibrato');
  await page.locator('.vc-help').waitFor();
  if (await page.locator('.vc-help[open]').count()) throw new Error('cardul ar trebui strâns după prima sesiune');
});

await step('sirena, atacul curat, suflul lung: nota fixă a microfonului dă verdictele potrivite', async () => {
  await page.goto(base + '#/voce/sirena');
  await page.locator('.vc-live-box').waitFor();
  if (await page.getByText('▶ Ascultă nota').count()) throw new Error('sirena nu are notă de referință');
  await page.getByText('🎙 Cânt').click();
  await page.locator('.vc-live', { hasText: 'Do' }).waitFor({ timeout: 6000 });
  await page.waitForTimeout(2200);
  await page.getByText('■ Gata').click();
  await page.locator('.vc-card.bad', { hasText: 'Ai rămas în jurul notei Do⁴.' }).waitFor({ timeout: 5000 });
  await page.screenshot({ path: `${SHOTS}/v13-sirena.png`, fullPage: true });

  await page.goto(base + '#/voce/staccato');
  await page.getByText('🎙 Cânt').click();
  await page.locator('.vc-card.bad', { hasText: 'o singură notă lungă' }).waitFor({ timeout: 12000 });

  await page.goto(base + '#/voce/suflu');
  await page.getByText('🎙 Cânt').click();
  await page.getByText('■ Gata').waitFor({ timeout: 6000 });
  await page.waitForTimeout(4600);
  await page.getByText('■ Gata').click();
  await page.locator('.vc-card.ok', { hasText: 'Volumul a rămas egal până la capăt.' }).waitFor({ timeout: 5000 });
  if (!/Ai ținut \d,\d secunde\./.test((await page.locator('.vc-card').textContent()) ?? '')) throw new Error('durata lipsește');
  await page.screenshot({ path: `${SHOTS}/v14-suflu.png`, fullPage: true });
  await page.getByText('Mai departe ›').click();
  await page.getByText('🎙 Cânt').click();
  await page.getByText('■ Gata').waitFor({ timeout: 6000 });
  await page.waitForTimeout(4300);
  await page.getByText('■ Gata').click();
  await page.locator('.vc-card.ok').waitFor({ timeout: 5000 });
  await page.getByText('Vezi rezumatul ›').click();
  await page.getByText(/Cea mai lungă notă azi: \d,\d secunde\./).waitFor();
  const prof = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
  if (!(prof.sessions.at(-1).kind === 'suflu' && prof.sessions.at(-1).stats.sec >= 4)) throw new Error('suflul nu s-a salvat');
  await page.goto(base + '#/voce');
  if ((await page.locator('.vc-item', { hasText: 'Suflul lung' }).locator('.badge').textContent()) !== '✓ azi') throw new Error('suflul nu e bifat azi');
});

await step('încălzirea ghidată: prima pe cartonașul de azi; fără ambitus alegi vocea; scurtă sau completă; ghidul vocal se oprește', async () => {
  await page.goto(base);
  await seedProfile({ range: null });
  await page.reload();
  const card = page.locator('.vc-home');
  if (!/Urmează azi: Încălzire ghidată/.test((await card.textContent()) ?? '')) throw new Error(`cartonașul: ${await card.textContent()}`);
  if ((await card.getAttribute('href')) !== '#/voce/incalzire') throw new Error('cartonașul nu duce la încălzire');
  await card.click();
  await page.getByText('▶ Începe încălzirea').waitFor();
  if (await page.locator('.tabbar').isVisible()) throw new Error('bara de jos trebuie ascunsă în încălzire');
  if (!(await page.getByText('▶ Începe încălzirea').isDisabled())) throw new Error('fără ambitus și fără alegere, încălzirea nu pornește');
  if ((await page.locator('.wu-list li').count()) !== 7) throw new Error('varianta completă are 7 pași');
  await page.getByText('Voce gravă · Do³').click();
  if (await page.getByText('▶ Începe încălzirea').isDisabled()) throw new Error('după alegerea vocii, încălzirea pornește');
  await page.locator('.seg-b', { hasText: 'Scurtă' }).click();
  if ((await page.locator('.wu-list li').count()) !== 4) throw new Error('varianta scurtă are 4 pași');
  await page.getByText('4 pași, în jur de 4 minute').waitFor();
  const voice = page.locator('.wu-voice .btn');
  const before = (await voice.textContent()) ?? '';
  await voice.click();
  const after = (await voice.textContent()) ?? '';
  if (before === after || !/Ghidul vocal: (pornit|oprit)/.test(after)) throw new Error(`ghidul vocal: ${before} -> ${after}`);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/v15-incalzire-intro.png`, fullPage: true });
  const prof = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
  if (prof.warm?.base !== 48) throw new Error(`alegerea vocii nu s-a păstrat: ${JSON.stringify(prof.warm)}`);
});

await step('încălzirea scurtă cap-coadă: cercul de respirație, buzele vibrate, mormăitul după pian, nota de control, „Vocea e caldă”', async () => {
  await page.goto(base);
  await seedProfile();
  await page.evaluate(() => localStorage.setItem('solfegius.scena.voce', '0'));
  await page.goto(base + '#/voce');
  await page.locator('.vc-item').first().waitFor();
  await page.goto(base + '#/voce/incalzire');
  await page.getByText('🔇 Ghidul vocal: oprit').waitFor();
  if (await page.locator('.wu-base').count()) throw new Error('cu ambitus măsurat nu mai întrebăm de voce');
  await page.locator('.seg-b', { hasText: 'Scurtă' }).click();
  await page.getByText('▶ Începe încălzirea').click();

  // 1. Aerul: cercul numără inspirația, apoi expirația pe „sss”; îl sărim
  await page.getByText('Pasul 1 din 4').waitFor();
  await page.locator('.ex-title', { hasText: 'Aerul' }).waitFor();
  if (!/La ce ajută/.test((await page.locator('.wu-why').textContent()) ?? '')) throw new Error('lipsește „La ce ajută”');
  await page.locator('.g-pacer-word', { hasText: /^inspiră \d$/ }).waitFor({ timeout: 4000 });
  await page.locator('.g-pacer-word', { hasText: /^sss \d$/ }).waitFor({ timeout: 7000 });
  await page.screenshot({ path: `${SHOTS}/v16-incalzire-aer.png`, fullPage: true });
  await page.getByText('Sari peste ›').click();

  // 2. Buzele vibrate: două alunecări; microfonul dă o notă fixă, deci verdictul cere să o întinzi
  await page.locator('.ex-title', { hasText: 'Buzele vibrate' }).waitFor();
  for (const last of [false, true]) {
    await page.getByText('🎙 Cânt').click();
    await page.getByText('■ Gata').waitFor({ timeout: 8000 });
    await page.waitForTimeout(2200);
    await page.getByText('■ Gata').click();
    await page.locator('.vc-card', { hasText: 'Ai rămas în jurul notei Do⁴.' }).waitFor({ timeout: 5000 });
    if (!last) {
      await page.getByText('Sari restul pasului ›').waitFor();
      await page.getByText('Mai departe ›').click();
    }
  }
  if (await page.locator('.wu-skip').isVisible()) throw new Error('la pas complet rămâne doar butonul exercițiului');
  await page.locator('.wu-do').getByText('Pasul următor ›').click();

  // 3. Mormăitul: tonica se mută, apoi cânți după pian
  await page.locator('.ex-title', { hasText: 'Mormăit pe cinci note' }).waitFor();
  await page.getByText('Tonica: Do⁴').waitFor();
  await page.getByText('Mai sus +').click();
  await page.getByText('Tonica: Do#⁴').waitFor();
  await page.getByText('− Mai jos').click();
  await page.getByText('Tonica: Do⁴').waitFor();
  if ((await page.locator('.vc-chip').count()) !== 5) throw new Error('tiparul are cinci note');
  await page.getByText('🎙 Cânt').click();
  await page.locator('.vc-status', { hasText: 'note în toleranță' }).waitFor({ timeout: 25000 });
  const chips = await page.locator('.vc-chip').evaluateAll((els) => els.map((e) => e.className));
  if (!/ok/.test(chips[4]) || !/bad/.test(chips[0])) throw new Error(`doar ultima notă (Do) e cea cântată: ${chips.join(' | ')}`);
  await page.screenshot({ path: `${SHOTS}/v17-incalzire-mormait.png`, fullPage: true });
  await page.locator('.wu-do').getByText('Pasul următor ›').click();

  // 4. Nota de control
  await page.locator('.ex-title', { hasText: 'Nota de control' }).waitFor();
  await page.getByText('🎙 Cânt').click();
  await page.locator('.vc-card', { hasText: 'Notă reușită' }).waitFor({ timeout: 12000 });
  await page.locator('.wu-do').getByText('Pasul următor ›').click();

  // Rezumatul
  await page.locator('.vc-verdict', { hasText: '✓ Vocea e caldă' }).waitFor({ timeout: 5000 });
  const sum = (await page.locator('.vc-card').textContent()) ?? '';
  for (const want of [/Ai făcut 3 din 4 pași\. Sărit: Aerul\./, /Tiparele cântate: 20% din note pe loc/, /Nota de control: stabilă/, /Poți trece la antrenament/]) {
    if (!want.test(sum)) throw new Error(`rezumat fără ${want}: ${sum}`);
  }
  if (/În alunecări/.test(sum)) throw new Error('alunecarea pe loc nu se laudă');
  const nx = page.getByText('Urmează: Nota ținută ›');
  if ((await nx.getAttribute('href')) !== '#/voce/nota') throw new Error('rezumatul nu duce la următorul exercițiu');
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/v18-incalzire-rezumat.png`, fullPage: true });
  const prof = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
  const s = prof.sessions.at(-1);
  if (s.kind !== 'incalzire' || s.score !== 0.75) throw new Error(`sesiunea: ${JSON.stringify(s)}`);
  if (!(prof.load.sec > 5)) throw new Error('minutele cântate nu s-au adunat');
  await page.goto(base + '#/voce');
  if (!/✓ azi/.test((await page.locator('.vc-item').first().textContent()) ?? '')) throw new Error('încălzirea nu apare ca făcută azi');
});

await step('istoricul și minutele de azi apar în hub', async () => {
  await page.goto(base + '#/voce');
  await page.locator('.vc-hist').waitFor();
  const n = await page.locator('.vc-sess li').count();
  if (n < 1) throw new Error('istoric gol');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/v08-hub-istoric.png`, fullPage: true });
});

await browser.close();
server.close();
console.log(results.join('\n'));
if (errors.length) console.log('ERORI ÎN CONSOLĂ:\n' + errors.join('\n'));
const failed = results.some((r) => r.startsWith('✘')) || errors.length > 0;
process.exit(failed ? 1 : 0);
