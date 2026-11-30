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

// ---------- Exercițiile din cercetare (docs/CERCETARE.md) ----------

/** Zilele dintre recapitulări: după prima învățare revii peste 1, 3, 7, 14, apoi la 30 de zile. */
export const REVIEW_DAYS = [1, 3, 7, 14, 30] as const;
const DAY = 86_400_000;

/** Următoarea recapitulare a libretului, după recapitulările reușite de până acum (timpi în ms). */
export function nextReview(done: number[]): { n: number; days: number; at: number } | null {
  if (!done.length) return null;
  const n = done.length;
  const days = REVIEW_DAYS[Math.min(n - 1, REVIEW_DAYS.length - 1)];
  return { n, days, at: done[n - 1] + days * DAY };
}

/** Versurile textului: rândurile nevide, fără spații în plus. */
export const verses = (text: string): string[] => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/** Indiciul pentru un vers: primele cuvinte (unul la versurile scurte, două la cele lungi), restul ascuns. */
export function cue(verse: string): string {
  const w = verse.split(/\s+/);
  return w.slice(0, w.length > 5 ? 2 : 1).join(' ') + ' …';
}

/** Ordinea întrebărilor: versuri diferite, amestecate, cel mult n. */
export function quizOrder(count: number, n: number, rnd: () => number = Math.random): number[] {
  const idx = Array.from({ length: count }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, Math.min(n, count));
}

/** Cum s-a schimbat tracul (0–10) de la început la final. */
export function tracVerdict(before: number, after: number): string {
  const d = before - after;
  if (d >= 3) return `A scăzut cu ${d} puncte. Rutina lucrează pentru tine.`;
  if (d > 0) return `A scăzut cu ${d} ${d === 1 ? 'punct' : 'puncte'}. Repetă și o să scadă tot mai repede.`;
  if (d === 0) return 'A rămas la fel. E normal la început: rămâi pe aceeași treaptă și repetă.';
  return 'A crescut. Se întâmplă când treapta e prea mare: data viitoare coboară una.';
}

/** Scara expunerii, de la cel mai ușor la cel mai greu. */
export const LADDER = [
  'Cânt singur, fără să mă înregistrez',
  'Mă înregistrez audio și mă ascult',
  'Mă filmez și mă privesc',
  'Trimit filmarea unui om de încredere',
  'Cânt în fața unui om de încredere',
  'Cânt în fața a doi, trei oameni',
  'Simulare: intrare, salut, aria întreagă, fără oprire',
  'Audiție sau concert mic',
] as const;

/** Treapta propusă: ultima pe care ai lucrat, sau următoarea dacă acolo tracul de după a fost de cel mult 4 de două ori. */
export function suggestStep(sessions: { step: number; after?: number }[]): number {
  if (!sessions.length) return 0;
  const last = sessions[sessions.length - 1].step;
  const calm = sessions.filter((s) => s.step === last && s.after !== undefined && s.after <= 4).length;
  return calm >= 2 ? Math.min(last + 1, LADDER.length - 1) : last;
}
