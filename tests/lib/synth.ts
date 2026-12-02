// Voce sintetică apropiată de un microfon de telefon: armonice trecute prin formanții unei vocale, respirație în sunet,
// tremur mic al înălțimii și al volumului, zgomot de cameră și brum de rețea. Nu înlocuiește o înregistrare reală:
// verifică doar că lanțul de analiză rezistă la ce are o voce adevărată și un ton curat nu are.

export interface Seg {
  sec: number;
  /** MIDI zecimal, fix sau în funcție de timpul din segment; null = pauză */
  midi: number | ((t: number) => number) | null;
  /** tăria față de cea obișnuită (1), fixă sau în funcție de timp */
  amp?: number | ((t: number) => number);
  vib?: { rate: number; extent: number; from?: number };
}

export interface SingOpts {
  sr?: number;
  /** RMS-ul vocii la tărie 1. Fără control automat al câștigului, telefoanele dau niveluri mici. */
  level?: number;
  /** RMS-ul zgomotului de cameră */
  room?: number;
  /** RMS-ul brumului de 50 Hz */
  hum?: number;
  /** respirația din sunet, față de voce */
  breath?: number;
  /** tremurul înălțimii, în cenți */
  jitter?: number;
  /** tremurul volumului (0..1) */
  shimmer?: number;
  vowel?: 'a' | 'i' | 'u';
  seed?: number;
}

const FORMANTS: Record<string, [number, number, number][]> = {
  a: [[730, 90, 1], [1090, 110, 0.7], [2440, 170, 0.35]],
  i: [[270, 60, 1], [2290, 150, 0.5], [3010, 200, 0.3]],
  u: [[300, 70, 1], [870, 100, 0.45], [2240, 170, 0.12]],
};

/** Câștigul vocalei la o frecvență: suma a trei rezonanțe. La „i” și „u” fundamentala e tare, la „a” armonicele o întrec. */
function formant(f: number, v: [number, number, number][]): number {
  let g = 0.06;
  for (const [fc, bw, a] of v) g += a / (1 + ((f - fc) / bw) ** 2);
  return g;
}

export function sing(segs: Seg[], o: SingOpts = {}): Float32Array {
  const sr = o.sr ?? 48000;
  const level = o.level ?? 0.05;
  const jitter = o.jitter ?? 5;
  const shimmer = o.shimmer ?? 0.06;
  const breath = o.breath ?? 0.08;
  const vowel = FORMANTS[o.vowel ?? 'a'];
  let seed = o.seed ?? 12345;
  const rnd = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647 - 0.5;
  };
  const total = Math.round(segs.reduce((a, s) => a + s.sec, 0) * sr);
  const out = new Float32Array(total);
  let i0 = 0;
  let phase = 0;
  let jit = 0;
  let shim = 0;
  const gain = new Float64Array(25);
  const step = Math.round(sr * 0.005);
  let harmonics = 0;
  let norm = 1;
  for (const s of segs) {
    const n = Math.round(s.sec * sr);
    if (s.midi !== null) {
      const ramp = Math.min(0.04, s.sec / 4) * sr;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        // tremurul: mers aleator trecut printr-un filtru lent, cum e la o voce, nu zgomot alb pe fiecare eșantion
        jit += (rnd() * 2 * jitter - jit) * 0.002;
        shim += (rnd() * 2 * shimmer - shim) * 0.002;
        const base = typeof s.midi === 'function' ? s.midi(t) : s.midi;
        const v = s.vib && t >= (s.vib.from ?? 0) ? s.vib.extent * Math.sin(2 * Math.PI * s.vib.rate * (t - (s.vib.from ?? 0))) : 0;
        const f = 440 * 2 ** ((base - 69) / 12 + (v + jit * 55) / 1200);
        phase += (2 * Math.PI * f) / sr;
        // câștigul fiecărei armonice se schimbă lent: îl recalculăm la 5 ms, nu la fiecare eșantion
        if (i % step === 0) {
          harmonics = 0;
          norm = 0;
          for (let k = 1; k <= 24 && k * f < sr * 0.45; k++) {
            gain[k] = formant(k * f, vowel) / k ** 0.6;
            norm += gain[k] * gain[k];
            harmonics = k;
          }
        }
        let x = 0;
        for (let k = 1; k <= harmonics; k++) x += gain[k] * Math.sin(k * phase);
        const a = (typeof s.amp === 'function' ? s.amp(t) : s.amp ?? 1) * (1 + shim * 55) * Math.min(1, i / ramp, (n - i) / ramp);
        out[i0 + i] = level * a * ((x / Math.sqrt(norm / 2)) + breath * rnd() * 3.46);
      }
    }
    i0 += n;
  }
  const room = o.room ?? 0.0012;
  const hum = o.hum ?? 0.0006;
  for (let i = 0; i < total; i++) out[i] += room * rnd() * 3.46 + hum * 1.414 * Math.sin((2 * Math.PI * 50 * i) / sr) + hum * 0.5 * Math.sin((2 * Math.PI * 150 * i) / sr);
  return out;
}

/** Doar camera: zgomot și brum, fără voce. */
export const room = (sec: number, o: SingOpts = {}): Float32Array => sing([{ sec, midi: null }], o);
