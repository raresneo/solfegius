// Media pentru „Începe aici”: instrucțiunile citite cu vocea lui Rareș (public/voce) și pozele cu Rareș (public/foto).
// Le generează o singură dată .github/workflows/media.yml; aplicația doar le citește.
import type { ArtName } from './guided.ts';

/** Pașii care au poză cu Rareș. Restul rămân desene animate: respirația, metronomul, cercurile, scanarea. */
export const FOTO: readonly ArtName[] = [
  'stand', 'sit', 'fist', 'release', 'shoulders', 'walk', 'push', 'calc', 'think',
  'papers', 'mime', 'door', 'barricade', 'film', 'speak', 'memory', 'pair', 'bag',
];

export const hasFoto = (name: ArtName): boolean => FOTO.includes(name);
export const fotoSrc = (name: ArtName): string => `foto/${name}.webp`;

/** Cheia unui clip de voce: FNV-1a pe 32 de biți peste text. Text schimbat = clip nou. */
export function sayHash(text: string): string {
  const t = text.normalize('NFC').trim();
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export const clipSrc = (hash: string): string => `voce/${hash}.mp3`;
