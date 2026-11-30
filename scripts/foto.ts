// Aduce pozele cu Rareș generate în Higgsfield (scripts/foto-surse.json) și le face webp de 720 px în public/foto.
// Rulează în GitHub Actions (are nevoie de cwebp, pachetul webp). Reface doar pozele a căror sursă s-a schimbat.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { FOTO } from '../src/scena/media.ts';

const OUT = 'public/foto';
const surse = JSON.parse(readFileSync('scripts/foto-surse.json', 'utf8')) as Record<string, string>;
const idx = `${OUT}/index.json`;
const done: Record<string, string> = existsSync(idx) ? (JSON.parse(readFileSync(idx, 'utf8')) as Record<string, string>) : {};
mkdirSync(OUT, { recursive: true });
let made = 0;
for (const name of FOTO) {
  const url = surse[name];
  const dest = `${OUT}/${name}.webp`;
  if (!url) {
    console.log(`· ${name}: fără poză, rămâne desenul`);
    continue;
  }
  if (done[name] === url && existsSync(dest)) continue;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${name}: descărcarea a eșuat (${r.status})`);
  const tmp = `/tmp/foto-${name}.png`;
  writeFileSync(tmp, new Uint8Array(await r.arrayBuffer()));
  execFileSync('cwebp', ['-quiet', '-q', '74', '-resize', '720', '0', tmp, '-o', dest]);
  done[name] = url;
  made++;
  console.log(`✓ ${name}  ${Math.round(statSync(dest).size / 1024)} KB`);
}
writeFileSync(idx, JSON.stringify(done, null, 1) + '\n');
console.log(`Gata: ${made} poze noi, ${Object.keys(done).length} în total.`);
