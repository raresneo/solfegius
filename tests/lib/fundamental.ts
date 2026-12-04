// Înălțimea unei note de pian, măsurată pe FUNDAMENTALĂ.
// Detectorul de voce al aplicației (YIN) nu e bun pentru pian: parțialele pianului sunt puțin mai sus decât
// multiplii exacți ai fundamentalei, iar YIN, care caută o perioadă comună tuturor, citește nota cu 5 până la
// 20 de cenți mai sus decât sună. Aici se caută direct vârful din spectru în jurul frecvenței așteptate.

export interface Fundamental {
  /** abaterea față de înălțimea așteptată, în cenți */
  cents: number;
  /** cât de lat e vârful (cenți): mare înseamnă două corzi care bat între ele */
  spread: number;
}

/**
 * @param x eșantioane mono
 * @param from indexul de la care se măsoară (după atac)
 * @param seconds cât se măsoară
 * @param want frecvența așteptată, în Hz
 */
export function fundamental(x: Float32Array, rate: number, from: number, seconds: number, want: number): Fundamental | null {
  const n = Math.min(Math.round(seconds * rate), x.length - from);
  if (n < rate * 0.4) return null;
  const win = new Float32Array(n);
  for (let i = 0; i < n; i++) win[i] = x[from + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  const STEP = 0.5;
  const RANGE = 60;
  const cents: number[] = [];
  const power: number[] = [];
  for (let c = -RANGE; c <= RANGE; c += STEP) {
    const w = (2 * Math.PI * want * 2 ** (c / 1200)) / rate;
    // Goertzel: puterea la o singură frecvență
    const k = 2 * Math.cos(w);
    let s1 = 0;
    let s2 = 0;
    for (let i = 0; i < n; i++) {
      const s0 = win[i] + k * s1 - s2;
      s2 = s1;
      s1 = s0;
    }
    cents.push(c);
    power.push(s1 * s1 + s2 * s2 - k * s1 * s2);
  }
  const top = Math.max(...power);
  if (!(top > 0)) return null;
  // centrul de greutate al părții de sus a vârfului: două corzi ușor dezacordate se aud ca o notă între ele
  let sum = 0;
  let weight = 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < power.length; i++) {
    if (power[i] < top * 0.5) continue;
    sum += cents[i] * power[i];
    weight += power[i];
    lo = Math.min(lo, cents[i]);
    hi = Math.max(hi, cents[i]);
  }
  const c = sum / weight;
  // vârful lipit de marginea benzii înseamnă că nota nu e unde o căutăm
  if (lo <= -RANGE || hi >= RANGE) return null;
  return { cents: c, spread: hi - lo };
}
