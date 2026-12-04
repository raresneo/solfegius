// Pianul real: ce notă înregistrată se folosește pentru fiecare înălțime, unde începe atacul, cum sună sala.
// Fără Web Audio aici, ca să poată fi testat în Node. Redarea e în src/audio/audio.ts.

/** Notele înregistrate (MIDI), o notă la terță mică: La¹ … Re♯⁶. Fișierele sunt public/pian/<midi>.mp3. */
export const PIANO_NOTES = [33, 36, 39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84, 87] as const;

/** Cât de departe (în semitonuri) are voie o notă să fie de înregistrarea ei; mai departe sună a bandă accelerată. */
export const MAX_SHIFT = 7;

/** Din ce au fost făcute fișierele (public/pian/index.json). Măsurătorile de mai jos sunt valabile doar pentru ele. */
export const PIANO_SOURCE = { layer: 10, gainDb: 4.1 } as const;

/**
 * Măsurat pe fișierele din public/pian cu `node tests/diag/pian.ts`:
 * [cenți ai fundamentalei față de La = 440, tăria primei secunde în LUFS].
 * Pianul înregistrat e acordat ca orice pian bun, „întins”: basul puțin mai jos (până la −11 cenți), acutul
 * puțin mai sus (până la +8). Aplicația măsoară vocea față de La = 440 fără întindere, deci fiecare notă e
 * adusă exact acolo: cine cântă după pian trebuie să fie măsurat față de aceeași înălțime pe care a auzit-o.
 * Nici tăria nu e egală între note (7 dB între cea mai tare și cea mai slabă), așa că se egalizează.
 */
const MEASURED: Record<number, readonly [cents: number, lufs: number]> = {
  33: [-8.7, -16.2], 36: [-11.5, -17.5], 39: [-11.2, -17.6], 42: [-5.3, -14.9], 45: [-6, -18.3], 48: [-7.4, -16.9], 51: [-1.9, -16.6],
  54: [-6.7, -18.9], 57: [0.7, -20.2], 60: [-1.4, -15.5], 63: [1.3, -19.2], 66: [-3.8, -19.8], 69: [0.8, -17.1], 72: [1.8, -17.9],
  75: [3, -19], 78: [3.8, -17.8], 81: [4.6, -22.1], 84: [6, -20.1], 87: [8.5, -16.8],
};
/** Tăria la care sunt aduse toate notele. */
const LEVEL_LUFS = -18;

export interface SamplePick {
  /** nota înregistrată folosită */
  midi: number;
  /** viteza de redare care o duce la înălțimea cerută, cu acordajul corectat */
  rate: number;
  /** câștigul care o aduce la tăria comună */
  gain: number;
}

/** Cea mai apropiată notă înregistrată dintre cele încărcate; null dacă niciuna nu e destul de aproape. */
export function pickSample(midi: number, have: Iterable<number>): SamplePick | null {
  let best: number | null = null;
  for (const m of have) {
    if (best === null || Math.abs(m - midi) < Math.abs(best - midi)) best = m;
  }
  if (best === null || Math.abs(best - midi) > MAX_SHIFT) return null;
  const [cents, lufs] = MEASURED[best] ?? [0, LEVEL_LUFS];
  return { midi: best, rate: 2 ** ((midi - best) / 12 - cents / 1200), gain: 10 ** ((LEVEL_LUFS - lufs) / 20) };
}

/** Unde stă nota între difuzoare, de la −1 (stânga) la 1 (dreapta): ca de pe scaunul pianistului, dar discret. */
export function panFor(midi: number): number {
  return Math.max(-0.3, Math.min(0.3, (midi - 62) / 80));
}

/**
 * Indexul primului eșantion al atacului. MP3 adaugă câteva zeci de milisecunde de liniște la început,
 * diferit de la un browser la altul; fără tăierea asta pianul ar intra târziu față de metronom.
 */
export function onsetIndex(data: Float32Array, rate: number): number {
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    const a = Math.abs(data[i]);
    if (a > peak) peak = a;
  }
  if (peak <= 0) return 0;
  const thr = peak * 0.02;
  let first = 0;
  while (first < data.length && Math.abs(data[first]) < thr) first++;
  return Math.max(0, first - Math.round(rate * 0.001));
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Răspunsul unei săli mici de studiu: zgomot care se stinge și se întunecă, stânga diferită de dreapta.
 * Fiecare canal are energia 1, deci nivelul sălii îl dă doar câștigul trimiterii.
 */
export function roomImpulse(rate: number, seconds = 1.1): [Float32Array, Float32Array] {
  const n = Math.max(1, Math.round(rate * seconds));
  const pre = Math.round(rate * 0.012);
  const out: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
  out.forEach((ch, c) => {
    const rnd = rng(c ? 0x51ed270b : 0x2545f491);
    let lp = 0;
    let energy = 0;
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / rate;
      // filtrul se închide pe măsură ce sunetul se stinge: înaltele mor primele, ca într-o sală reală
      const k = 0.55 * Math.exp(-t * 2.2) + 0.06;
      lp += k * (rnd() * 2 - 1 - lp);
      const v = lp * Math.exp((-6.9 * t) / seconds);
      ch[i] = v;
      energy += v * v;
    }
    const g = energy > 0 ? 1 / Math.sqrt(energy) : 0;
    for (let i = pre; i < n; i++) ch[i] *= g;
  });
  return out;
}
