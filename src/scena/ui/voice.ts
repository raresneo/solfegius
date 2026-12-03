// Vocea antrenorului. Întâi clipurile cu vocea lui Rareș (ElevenLabs, generate dinainte în public/voce),
// apoi vocea în română a telefonului (Web Speech). Fără niciuna, rămân textul și semnalul sonor.
import { clipSrc, sayHash } from '../media.ts';

const KEY = 'solfegius.scena.voce';

const synth = (): SpeechSynthesis | null => (typeof speechSynthesis !== 'undefined' ? speechSynthesis : null);

let clips: Set<string> | null = null;
let clipVoice = '';
let loading: Promise<void> | null = null;
let player: HTMLAudioElement | null = null;

/** Încarcă o singură dată lista clipurilor înregistrate. Fără listă (offline, lipsă) merge mai departe fără ele. */
export function loadClips(): Promise<void> {
  if (!loading) {
    loading = (typeof fetch === 'function' ? fetch('voce/index.json', { cache: 'no-cache' }) : Promise.reject(new Error('fără fetch')))
      .then((r) => (r.ok ? (r.json() as Promise<{ voice?: string; clips?: unknown }>) : null))
      .then((m) => {
        if (m && Array.isArray(m.clips) && m.clips.length) {
          clips = new Set(m.clips.filter((c): c is string => typeof c === 'string'));
          clipVoice = typeof m.voice === 'string' ? m.voice : '';
        }
      })
      .catch(() => undefined);
  }
  return loading;
}

/** Numele vocii înregistrate, dacă există clipuri (de exemplu „Rareș Pantis povestitor”). */
export const recordedVoice = (): string => (clips ? clipVoice || 'înregistrată' : '');

const clipFor = (text: string): string | null => {
  const h = sayHash(text);
  return clips?.has(h) ? clipSrc(h) : null;
};

/** Textul are clip cu vocea înregistrată. */
export const hasClip = (text: string): boolean => !!clipFor(text);

export function roVoice(): SpeechSynthesisVoice | null {
  const s = synth();
  if (!s) return null;
  return s.getVoices().find((v) => /^ro([-_]|$)/i.test(v.lang)) ?? null;
}

export const voiceAvailable = (): boolean => !!clips || !!synth();

export function voiceOn(): boolean {
  const v = localStorage.getItem(KEY);
  if (v === '1') return true;
  if (v === '0') return false;
  return !!clips || !!roVoice();
}

export function setVoice(on: boolean): void {
  localStorage.setItem(KEY, on ? '1' : '0');
  if (!on) {
    synth()?.cancel();
    player?.pause();
  }
}

/** Pregătește vocile (pe unele browsere vin cu întârziere) și lista clipurilor. */
export function warmVoices(): Promise<void> {
  const s = synth();
  if (s) {
    s.getVoices();
    s.addEventListener?.('voiceschanged', () => s.getVoices());
  }
  return loadClips();
}

const later = (done: () => void): (() => void) => {
  const t = window.setTimeout(done, 0);
  return () => clearTimeout(t);
};

/** Citește textul; cheamă done când termină (imediat dacă vocea e oprită). Întoarce oprirea. */
export function speak(text: string, done: () => void): () => void {
  if (!voiceOn()) return later(done);
  const src = clipFor(text);
  return src ? playClip(src, text, done) : speakSynth(text, done);
}

/** Clipul înregistrat. Același element audio la fiecare pas: pe iPhone rămâne deblocat după primul tap. */
function playClip(src: string, text: string, done: () => void): () => void {
  synth()?.cancel();
  const a = (player ??= new Audio());
  let fin = false;
  let guard = 0;
  let inner: () => void = () => undefined;
  const off = () => {
    a.onended = null;
    a.onerror = null;
    a.onloadedmetadata = null;
    clearTimeout(guard);
  };
  const end = () => {
    if (fin) return;
    fin = true;
    off();
    done();
  };
  // Clipul nu se poate reda (offline, blocat): citește vocea telefonului, ca să nu rămână pasul fără instrucțiune.
  const fail = () => {
    if (fin) return;
    fin = true;
    off();
    a.pause();
    inner = speakSynth(text, done);
  };
  a.onended = end;
  a.onerror = fail;
  a.onloadedmetadata = () => {
    if (!Number.isFinite(a.duration) || fin) return;
    clearTimeout(guard);
    guard = window.setTimeout(end, a.duration * 1000 + 1500);
  };
  a.pause();
  a.src = src;
  guard = window.setTimeout(end, 6000 + text.length * 120);
  const p = a.play();
  if (p) p.catch(fail);
  return () => {
    fin = true;
    off();
    a.pause();
    inner();
  };
}

function speakSynth(text: string, done: () => void): () => void {
  const s = synth();
  if (!s) return later(done);
  let fin = false;
  let guard = 0;
  const end = () => {
    if (fin) return;
    fin = true;
    clearTimeout(guard);
    done();
  };
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ro-RO';
  const v = roVoice();
  if (v) u.voice = v;
  u.rate = 0.95;
  u.onend = end;
  u.onerror = end;
  s.cancel();
  s.speak(u);
  guard = window.setTimeout(end, 1500 + text.length * 85);
  return () => {
    fin = true;
    clearTimeout(guard);
    s.cancel();
  };
}
