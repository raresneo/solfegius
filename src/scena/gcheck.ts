// Verificările din uneltele interactive ale pașilor ghidați. Fără DOM, ca să le poată testa node.

/** Cuvinte de stare: pe scenă nu le poți juca, le poți doar mima. Sarcina trebuie să fie o acțiune. */
const STATES = [
  'trist', 'trista', 'fericit', 'fericita', 'suparat', 'suparata', 'nervos', 'nervoasa', 'vesel', 'vesela', 'melancolic',
  'melancolica', 'indragostit', 'indragostita', 'gelos', 'geloasa', 'furios', 'furioasa', 'emotionat', 'emotionata',
  'calm', 'calma', 'linistit', 'linistita', 'disperat', 'disperata', 'speriat', 'speriata', 'nostalgic', 'nostalgica',
  'bucuros', 'bucuroasa', 'dezamagit', 'dezamagita', 'singur', 'singura', 'tristete', 'bucurie', 'dor', 'durere', 'frica',
];

const plain = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Primul cuvânt de stare din text, dacă textul nu e o acțiune („vreau să…”). */
export function stateWord(text: string): string | null {
  const t = plain(text).trim();
  if (!t) return null;
  const words = t.split(/[^a-z-]+/).filter(Boolean);
  const hit = words.find((w) => STATES.includes(w));
  if (!hit) return null;
  if (/^(vreau|sa|o sa|incerc)\b/.test(t) && !/^(vreau sa fiu|sa fiu)\b/.test(t)) return null;
  return text.trim().split(/\s+/)[words.indexOf(hit)] ?? hit;
}

/** Ritmul fără obiect față de cel real: aproape identic, prea repede (detalii sărite) sau mai încet. */
export function paceVerdict(real: number, mime: number): { kind: 'same' | 'fast' | 'slow'; pct: number } {
  if (real <= 0 || mime <= 0) return { kind: 'same', pct: 0 };
  const r = mime / real;
  const pct = Math.round(Math.abs(1 - r) * 100);
  if (pct <= 15) return { kind: 'same', pct };
  return { kind: r < 1 ? 'fast' : 'slow', pct };
}

/** Unde apare cel mai des încordarea, din sesiunile trecute: [zona, de câte ori], descrescător. */
export function topParts(sessions: string[][]): [string, number][] {
  const n = new Map<string, number>();
  for (const s of sessions) for (const p of new Set(s)) n.set(p, (n.get(p) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
