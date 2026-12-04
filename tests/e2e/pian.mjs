// Test cap-coadă pentru pianul real, claviatură și partitura gravată, în Chromium headless.
// 1) Sunetul: notele trec prin lanțul aplicației (tone) într-un context audio offline și se măsoară cu detectorul
//    pe fundamentală: pianul trebuie să fie cel înregistrat, acordat la La = 440, fără întârziere la atac.
// 2) Ecranele: răspuns pe clape la citire, cadența care aprinde clapele la auz fără să trădeze nota, dicteu pe clape.
// Rulare: npm run build && node tests/e2e/pian.mjs
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';

const DIST = new URL('../../dist/', import.meta.url).pathname;
const SHOTS = process.env.SHOTS_DIR ?? 'test-results';
mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

const harness = (await build({ entryPoints: [new URL('./pian-harness.ts', import.meta.url).pathname], bundle: true, format: 'iife', write: false, logLevel: 'silent' })).outputFiles[0].text;

const server = createServer((req, res) => {
  let p = decodeURIComponent((req.url ?? '/').split('?')[0]);
  if (p === '/__pian.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>pian</title>'); return; }
  if (p.endsWith('/')) p += 'index.html';
  const f = join(DIST, p);
  if (!existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
// spionăm ce pornește aplicația: note înregistrate (BufferSource) sau pianul sintetizat (oscilator triunghiular)
await ctx.addInitScript(() => {
  window.__audio = { samples: [], triangles: 0 };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (when, offset, ...rest) {
    window.__audio.samples.push({ rate: this.playbackRate.value, offset: offset ?? 0, seconds: this.buffer?.duration ?? 0 });
    return start.call(this, when, offset, ...rest);
  };
  const ostart = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...a) {
    if (this.type === 'triangle') window.__audio.triangles++;
    return ostart.apply(this, a);
  };
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' && !/\/(voce|foto)\//.test(m.location()?.url ?? '')) errors.push(m.text()); });
const results = [];
const step = async (name, fn) => {
  try { await fn(); results.push(`✔ ${name}`); } catch (e) { results.push(`✘ ${name}: ${e.message.split('\n')[0]}`); }
};
const NAMES = ['Do', '', 'Re', '', 'Mi', 'Fa', '', 'Sol', '', 'La', '', 'Si'];

let sound = null;
await step('pianul real se încarcă și se decodează în browser: toate cele 19 note', async () => {
  await page.goto(base + '__pian.html');
  await page.addScriptTag({ content: harness });
  sound = await page.evaluate(() => window.pianTest([45, 52, 60, 61, 64, 69, 71, 72, 79, 84], [48, 64, 67, 72]));
  if (!sound.real) throw new Error('notele de pian nu s-au încărcat');
  const used = await page.evaluate(() => ({ n: window.__audio.samples.length, tri: window.__audio.triangles }));
  if (used.n !== 14 || used.tri !== 0) throw new Error(`${used.n} note înregistrate pornite (așteptat 14), ${used.tri} sintetizate`);
});

await step('pianul e acordat la La = 440: fundamentala fiecărei note cântate e la cel mult 2 cenți de înălțimea ei', async () => {
  const bad = sound.out.filter((o) => o.cents === null || Math.abs(o.cents) > 2);
  if (bad.length) throw new Error(sound.out.map((o) => `${o.midi}:${o.cents?.toFixed(1)}`).join(' '));
});

await step('atacul pornește la timp (sub 4 ms), tăria e egală între note, acordurile nu saturează', async () => {
  const late = sound.out.filter((o) => o.attackMs > 4);
  if (late.length) throw new Error('atac întârziat: ' + late.map((o) => `${o.midi}:${o.attackMs.toFixed(1)}ms`).join(' '));
  const db = sound.out.map((o) => o.rmsDb);
  const spread = Math.max(...db) - Math.min(...db);
  if (spread > 5) throw new Error(`tăria diferă cu ${spread.toFixed(1)} dB între note: ${db.map((d) => d.toFixed(1)).join(' ')}`);
  const peaks = sound.out.map((o) => o.peak);
  if (Math.max(...peaks) > 0.6 || Math.min(...peaks) < 0.08) throw new Error('vârfuri: ' + peaks.map((p) => p.toFixed(2)).join(' '));
  if (sound.chordPeak >= 1) throw new Error(`acordul de patru note atinge ${sound.chordPeak.toFixed(2)}`);
});

await step('aplicația: pianul real e gata la scurt timp după deschidere', async () => {
  await page.goto(base);
  await page.locator('html[data-pian="real"]').waitFor({ state: 'attached', timeout: 15000 });
});

await step('citire pe clape: clapa atinsă sună cu nota înregistrată, răspunsul se vede pe clape, 10 întrebări până la rezultat', async () => {
  await page.goto(base + '#/ex/l1/citire');
  await page.locator('.ex-notes svg path[data-i]').waitFor();
  await page.locator('.kb-mode [data-mode="clape"]').click();
  await page.locator('.kb.live .kb-k[data-midi="69"]').waitFor();
  const whites = await page.locator('.kb-w').count();
  const blacks = await page.locator('.kb-b').count();
  if (whites !== 8 || blacks !== 5) throw new Error(`${whites} clape albe și ${blacks} negre, nu 8 și 5`);
  await page.screenshot({ path: `${SHOTS}/p01-citire-clape.png` });
  let good = 0;
  for (let i = 0; i < 10; i++) {
    await page.locator('.feedback', { hasText: /^\s*$/ }).waitFor({ timeout: 4000 });
    await page.evaluate(() => { window.__audio.samples.length = 0; window.__audio.triangles = 0; });
    await page.locator('.kb-k[data-midi="69"]').click();
    const fb = (await page.locator('.ex-notes .feedback').textContent()).trim();
    const ok = await page.locator('.kb-k.ok').evaluateAll((els) => els.map((e) => Number(e.dataset.midi)));
    const bad = await page.locator('.kb-k.bad').evaluateAll((els) => els.map((e) => Number(e.dataset.midi)));
    if (ok.length !== 1) throw new Error(`clape verzi: ${ok.join(',')}`);
    if (ok[0] === 69) {
      if (fb !== 'Corect!' || bad.length) throw new Error(`La corect, dar: „${fb}”, roșii ${bad.join(',')}`);
      good++;
    } else if (fb !== `Era ${NAMES[ok[0] % 12]}.` || bad.join() !== '69') throw new Error(`clapa verde ${ok[0]}, mesaj „${fb}”, roșii ${bad.join(',')}`);
    const heard = await page.evaluate(() => window.__audio);
    // La⁴ vine din înregistrarea lui, cu fundamentala adusă la 440 Hz (era cu 0,8 cenți mai sus)
    const first = heard.samples[0];
    if (!first || Math.abs(1200 * Math.log2(first.rate) + 0.8) > 0.05 || heard.triangles) throw new Error(`clapa La: ${JSON.stringify(heard).slice(0, 120)}`);
    if (i === 0) await page.screenshot({ path: `${SHOTS}/p02-citire-raspuns.png` });
    await page.waitForTimeout(ok[0] === 69 ? 800 : 1600);
  }
  await page.locator('.result .score').waitFor({ timeout: 5000 });
  await page.reload();
  await page.locator('.kb.live').waitFor({ timeout: 5000 });
  if (!(await page.locator('.kb-mode [data-mode="clape"].on').count())) throw new Error('alegerea „Clape” nu s-a ținut minte');
});

await step('auz: cadența aprinde clapele, nota de ghicit rămâne ascunsă, răspunsul o arată', async () => {
  await page.goto(base + '#/ex/l1/auz');
  await page.locator('.ex-ear .btn.primary').click();
  await page.locator('.ex-ear .kb .kb-k.on').first().waitFor({ timeout: 2000 });
  const lit = new Set();
  for (let t = 0; t < 12; t++) {
    for (const m of await page.locator('.ex-ear .kb-k.on').evaluateAll((els) => els.map((e) => Number(e.dataset.midi)))) lit.add(m);
    await page.waitForTimeout(180);
  }
  // Do, Fa, Sol în bas: cele trei acorduri ale cadenței s-au văzut pe clape
  for (const m of [48, 53, 55]) if (!lit.has(m)) throw new Error(`cadența nu a aprins clapa ${m}: ${[...lit].join(',')}`);
  await page.screenshot({ path: `${SHOTS}/p03-auz-cadenta.png` });
  await page.waitForTimeout(700);
  // acum sună nota de ghicit: nicio clapă aprinsă
  const during = await page.locator('.ex-ear .kb-k.on, .ex-ear .kb-k.ok').count();
  if (during) throw new Error(`${during} clape aprinse cât sună nota de ghicit`);
  if (await page.locator('.ex-ear .kb.live').count()) throw new Error('claviatura de la auz nu trebuie să răspundă la atingere');
  await page.locator('.ex-ear .choice').first().click();
  if ((await page.locator('.ex-ear .kb-k.ok').count()) !== 1) throw new Error('răspunsul nu arată nota pe clape');
  await page.screenshot({ path: `${SHOTS}/p04-auz-raspuns.png` });
});

await step('dicteu pe clape: răspund doar notele lecției, clapa scrie nota pe portativ', async () => {
  await page.goto(base + '#/ex/l1/dicteu');
  await page.locator('.ex-dict .kb.live').waitFor();
  const off = await page.locator('.ex-dict .kb-k.off').count();
  const on = await page.locator('.ex-dict button.kb-k').count();
  if (on !== 8 || off !== 5) throw new Error(`${on} clape active și ${off} stinse, nu 8 și 5`);
  const before = await page.locator('.ex-dict svg').innerHTML();
  await page.locator('.ex-dict .kb-k[data-midi="64"]').click();
  const after = await page.locator('.ex-dict svg').innerHTML();
  if (before === after || !after.includes('>Mi<')) throw new Error('clapa Mi nu a scris nota');
  await page.locator('.ex-dict .kb-k.off').first().click({ force: true });
  if ((await page.locator('.ex-dict svg').innerHTML()) !== after) throw new Error('o clapă stinsă a scris o notă');
  await page.screenshot({ path: `${SHOTS}/p05-dicteu-clape.png` });
  await page.locator('.kb-mode [data-mode="nume"]').click();
  await page.locator('.ex-dict .choice').first().waitFor();
});

await step('partitura: cheie, note și măsură gravate, pe foaie deschisă', async () => {
  await page.goto(base + '#/ex/l2/s1');
  await page.locator('.staff-wrap svg .st-clef path').first().waitFor();
  const info = await page.evaluate(() => {
    const svg = document.querySelector('.staff-wrap svg');
    const wrap = document.querySelector('.staff-wrap');
    const head = svg.querySelector('path[data-i]');
    return { texts: [...svg.querySelectorAll('text')].filter((t) => !t.classList.contains('st-name')).length, ellipses: svg.querySelectorAll('ellipse').length, heads: svg.querySelectorAll('path[data-i]').length, time: svg.querySelectorAll('.st-time path').length, bg: getComputedStyle(wrap).backgroundImage, ink: getComputedStyle(head).fill };
  });
  if (info.texts || info.ellipses || info.heads < 8 || info.time !== 2) throw new Error(JSON.stringify(info).slice(0, 160));
  const [r, g, b] = info.ink.match(/\d+/g).map(Number);
  if (r + g + b > 150 || !info.bg.includes('gradient')) throw new Error(`cerneală ${info.ink}, fundal ${info.bg.slice(0, 40)}`);
  await page.screenshot({ path: `${SHOTS}/p06-partitura.png` });
});

await browser.close();
server.close();
console.log(results.join('\n'));
if (sound) console.log(sound.out.map((o) => `  nota ${o.midi}: ${o.cents === null ? '?' : (o.cents >= 0 ? '+' : '') + o.cents.toFixed(1)} cenți, atac ${o.attackMs.toFixed(1)} ms, ${o.rmsDb.toFixed(1)} dB, vârf ${o.peak.toFixed(2)}`).join('\n') + `\n  acord de patru note: vârf ${sound.chordPeak.toFixed(2)}`);
if (errors.length) console.log('Erori în consolă:\n' + errors.join('\n'));
process.exit(results.some((r) => r.startsWith('✘')) || errors.length ? 1 : 0);
