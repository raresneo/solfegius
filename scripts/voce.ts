// Generează instrucțiunile din „Începe aici” și din încălzirea vocală cu vocea ElevenLabs a lui Rareș („Rareș Pantis povestitor”).
// Rulează doar în GitHub Actions, cu secretul ELEVENLABS_API_KEY: cheia nu ajunge niciodată în aplicație.
// Face doar clipurile care lipsesc (text schimbat = clip nou) și șterge clipurile rămase fără text.
// Opțional: ELEVENLABS_VOICE_ID (sare peste căutarea după nume), ELEVENLABS_MODEL, REFA=1 (le reface pe toate).
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { GUIDED } from '../src/scena/guided.ts';
import { sayHash } from '../src/scena/media.ts';
import { WARM_SAYS } from '../src/voce/incalzire.ts';

const API = 'https://api.elevenlabs.io/v1';
const OUT = 'public/voce';
const key = process.env.ELEVENLABS_API_KEY ?? '';
const wantName = process.env.ELEVENLABS_VOICE_NAME || 'Rareș Pantis povestitor';
const model = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
const settings = { stability: 0.55, similarity_boost: 0.85, style: 0.15, use_speaker_boost: true, speed: 0.95 };

const norm = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const sleep = (ms: number): Promise<void> => new Promise((ok) => setTimeout(ok, ms));

interface Manifest { voice: string; voiceId: string; model: string; clips: string[] }

async function findVoice(): Promise<{ id: string; name: string }> {
  const fixed = process.env.ELEVENLABS_VOICE_ID;
  if (fixed) return { id: fixed, name: wantName };
  const r = await fetch(`${API}/voices`, { headers: { 'xi-api-key': key } });
  if (!r.ok) {
    throw new Error(`Nu pot citi vocile din cont (${r.status}). Dă cheii permisiunea „Voices: Read” sau pune secretul ELEVENLABS_VOICE_ID. ${await r.text()}`);
  }
  const { voices } = (await r.json()) as { voices: { voice_id: string; name: string }[] };
  const want = norm(wantName);
  const words = want.split(' ');
  const hit = voices.find((v) => norm(v.name) === want) ?? voices.find((v) => words.every((w) => norm(v.name).includes(w)));
  if (!hit) throw new Error(`Nu găsesc vocea „${wantName}”. Vocile din cont: ${voices.map((v) => v.name).join(', ')}`);
  return { id: hit.voice_id, name: hit.name };
}

async function tts(voiceId: string, text: string): Promise<Uint8Array> {
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(`${API}/text-to-speech/${voiceId}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: model, voice_settings: settings }),
    });
    if (r.ok) return new Uint8Array(await r.arrayBuffer());
    const body = await r.text();
    if ((r.status === 429 || r.status >= 500) && attempt < 5) {
      await sleep(2500 * attempt);
      continue;
    }
    throw new Error(`ElevenLabs ${r.status}: ${body}`);
  }
}

if (!key) {
  console.error('Lipsește secretul ELEVENLABS_API_KEY (Settings › Secrets and variables › Actions).');
  process.exit(1);
}
const lines = new Map<string, string>();
for (const g of GUIDED) for (const s of g.steps) lines.set(sayHash(s.say), s.say);
// ghidul de încălzire vocală din tab-ul Voce
for (const t of WARM_SAYS) lines.set(sayHash(t), t);
mkdirSync(OUT, { recursive: true });

const voice = await findVoice();
const old: Manifest | null = existsSync(`${OUT}/index.json`) ? (JSON.parse(readFileSync(`${OUT}/index.json`, 'utf8')) as Manifest) : null;
const redo = process.env.REFA === '1' || !old || old.voiceId !== voice.id || old.model !== model;
let made = 0;
let chars = 0;
for (const [h, text] of lines) {
  const file = `${OUT}/${h}.mp3`;
  if (!redo && existsSync(file)) continue;
  writeFileSync(file, await tts(voice.id, text));
  made++;
  chars += text.length;
  console.log(`✓ ${h}  ${text.slice(0, 70)}`);
}
for (const f of readdirSync(OUT)) {
  if (f.endsWith('.mp3') && !lines.has(f.slice(0, -4))) {
    rmSync(`${OUT}/${f}`);
    console.log(`− ${f} (textul nu mai există)`);
  }
}
const manifest: Manifest = { voice: voice.name, voiceId: voice.id, model, clips: [...lines.keys()].sort() };
writeFileSync(`${OUT}/index.json`, JSON.stringify(manifest, null, 1) + '\n');
console.log(`Gata: ${made} clipuri noi (${chars} caractere), ${lines.size} în total, vocea „${voice.name}”.`);
