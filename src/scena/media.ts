// Media pentru „Începe aici”: instrucțiunile citite cu vocea lui Rareș (public/voce) și pozele cu Rareș (public/foto).
// Le generează o singură dată .github/workflows/media.yml; aplicația doar le citește.
import type { ArtName } from './guided.ts';

/** Ilustrațiile care au poză cu Rareș. Doar punctul luminos rămâne desen: acolo ecranul întunecat e exercițiul. */
export const FOTO_ARTS: readonly ArtName[] = [
  'stand', 'sit', 'fist', 'release', 'shoulders', 'walk', 'push', 'calc', 'think',
  'papers', 'mime', 'door', 'barricade', 'film', 'speak', 'memory', 'pair', 'bag',
  'breath', 'scan', 'circle-s', 'circle-m', 'circle-l', 'note', 'score', 'metro', 'write',
];

/** Poze proprii pentru câțiva pași (câmpul pic din pas): privirea pentru fiecare gând, graba, bucuria, nota în efort. */
export const FOTO_PICS = [
  'pair-vino', 'pair-pleaca', 'pair-iarta', 'bag-rush', 'door-friend', 'push-sing',
  // exercițiile din cercetare
  'straw', 'sing-start', 'interlude', 'circle1', 'circle2', 'circle3', 'playback', 'recall', 'audience', 'shake', 'derole',
] as const;

export const FOTO: readonly string[] = [...FOTO_ARTS, ...FOTO_PICS];

/** Peste aceste poze rămâne și desenul animat, ca să vezi mișcarea: respirația, scanarea, cercurile, pendulul. */
export const OVERLAY: readonly ArtName[] = ['breath', 'scan', 'circle-s', 'circle-m', 'circle-l', 'metro'];

export const hasFoto = (key: string): boolean => FOTO.includes(key);
export const fotoSrc = (key: string): string => `foto/${key}.webp`;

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
