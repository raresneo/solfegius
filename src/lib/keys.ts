// Claviatura: ce clape se văd și unde stau. Fără DOM, ca să poată fi testat în Node.

const BLACK = [1, 3, 6, 8, 10];
/** Clapele negre nu stau exact pe muchie: Do♯ și Fa♯ sunt trase spre stânga, Re♯ și La♯ spre dreapta. */
const NUDGE: Record<number, number> = { 1: -0.12, 3: 0.12, 6: -0.16, 8: 0, 10: 0.16 };

export const isBlackKey = (midi: number): boolean => BLACK.includes(((midi % 12) + 12) % 12);

export interface KeySpot {
  midi: number;
  black: boolean;
  /** clapă albă: al câtelea loc (0, 1, 2…); clapă neagră: muchia pe care stă, în lățimi de clapă albă */
  at: number;
}

/**
 * De la ce clapă albă până la ce clapă albă se întinde claviatura ca să cuprindă notele date.
 * Are cel puțin `minWhite` clape albe (se lărgește în sus), ca să nu trădeze răspunsul prin îngustime.
 */
export function keyboardRange(midis: number[], minWhite = 8): [number, number] {
  if (!midis.length) return [60, 72];
  let lo = Math.min(...midis);
  let hi = Math.max(...midis);
  while (isBlackKey(lo)) lo--;
  while (isBlackKey(hi)) hi++;
  const whites = (a: number, b: number) => {
    let n = 0;
    for (let m = a; m <= b; m++) if (!isBlackKey(m)) n++;
    return n;
  };
  while (whites(lo, hi) < minWhite || isBlackKey(hi)) hi++;
  return [lo, hi];
}

/** Toate clapele dintre două clape albe, cu locul fiecăreia. */
export function keySpots(from: number, to: number): KeySpot[] {
  const out: KeySpot[] = [];
  let white = 0;
  for (let m = from; m <= to; m++) {
    if (isBlackKey(m)) {
      if (m === from || m === to) continue;
      out.push({ midi: m, black: true, at: white + NUDGE[((m % 12) + 12) % 12] * 0.6 });
    } else {
      out.push({ midi: m, black: false, at: white });
      white++;
    }
  }
  return out;
}

export const whiteCount = (spots: KeySpot[]): number => spots.filter((k) => !k.black).length;
