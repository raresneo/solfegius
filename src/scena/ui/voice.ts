// Vocea antrenorului: citește instrucțiunile cu vocea în română a telefonului (gratuit, pe dispozitiv).
// Fără voce în română, rămâne oprită și primești doar textul și semnalul sonor.
const KEY = 'solfegius.scena.voce';

const synth = (): SpeechSynthesis | null => (typeof speechSynthesis !== 'undefined' ? speechSynthesis : null);

export function roVoice(): SpeechSynthesisVoice | null {
  const s = synth();
  if (!s) return null;
  return s.getVoices().find((v) => /^ro([-_]|$)/i.test(v.lang)) ?? null;
}

export const voiceAvailable = (): boolean => !!synth();

export function voiceOn(): boolean {
  const v = localStorage.getItem(KEY);
  if (v === '1') return true;
  if (v === '0') return false;
  return !!roVoice();
}

export function setVoice(on: boolean): void {
  localStorage.setItem(KEY, on ? '1' : '0');
  if (!on) synth()?.cancel();
}

/** Încarcă lista de voci (pe unele browsere vine cu întârziere). */
export function warmVoices(): void {
  const s = synth();
  if (!s) return;
  s.getVoices();
  s.addEventListener?.('voiceschanged', () => s.getVoices());
}

/** Citește textul; cheamă done când termină (imediat dacă vocea e oprită). Întoarce oprirea. */
export function speak(text: string, done: () => void): () => void {
  const s = synth();
  if (!s || !voiceOn()) {
    const t = window.setTimeout(done, 0);
    return () => clearTimeout(t);
  }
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
