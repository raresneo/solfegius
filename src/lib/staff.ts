// Randare SVG a unui portativ în cheia sol, fără biblioteci externe.
// Semnele (cheie, note, alterații, pauze, cifre) sunt contururi de gravură muzicală: vezi glyphs.ts.
import type { MNote } from './notation.ts';
import { parseNote, roName } from './theory.ts';
import { ENGRAVING, GLYPHS, UNITS_PER_SPACE } from './glyphs.ts';
import type { Glyph, GlyphName } from './glyphs.ts';

export type NoteState = 'current' | 'ok' | 'bad' | 'hint';

export interface StaffOptions {
  notes: MNote[];
  time?: [number, number] | null;
  width?: number;
  showNames?: boolean;
  states?: Record<number, NoteState>;
  /** fără bară finală dublă (ex. o singură notă de citit) */
  noFinalBar?: boolean;
  /** text liber sub fiecare notă (ex. silabe ritmice); are prioritate față de nume */
  labels?: Record<number, string>;
  scale?: number;
}

export interface StaffLayout {
  svg: string;
  width: number;
  height: number;
  /** poziția x,y pe fiecare notă (pentru teste și animații) */
  positions: { x: number; y: number; system: number }[];
}

const GAP = 10;
const HALF = GAP / 2;
const E4 = 4 * 7 + 2; // indicele diatonic al liniei de jos
const B4 = 4 * 7 + 6; // linia din mijloc
const COLORS: Record<NoteState | 'default', string> = {
  default: 'var(--ink, #ece8df)',
  current: 'var(--gold, #D4AF37)',
  ok: 'var(--ok, #4ade80)',
  bad: 'var(--bad, #f87171)',
  hint: 'var(--muted, #9a958a)',
};

const UNIT = GAP / UNITS_PER_SPACE;
/** grosimi și distanțe de gravură, în pixeli la GAP = 10 */
const STEM_W = ENGRAVING.stemThickness * GAP;
const BEAM_H = ENGRAVING.beamThickness * GAP;
const STEM_LEN = 3.5 * GAP;
const LEDGER_EXT = ENGRAVING.legerLineExtension * GAP;
const ACC_GAP = 0.25 * GAP;
/** loc în plus înaintea unei note cu alterație */
const ACC_ROOM = 13;

/** Un semn gravat, cu originea lui (stânga, linia de bază) la x, y. */
function glyph(name: GlyphName, x: number, y: number, fill: string, extra = ''): string {
  return `<path d="${GLYPHS[name].d}" transform="translate(${r2(x)} ${r2(y)}) scale(${UNIT})" fill="${fill}"${extra}/>`;
}

const r2 = (v: number): number => Math.round(v * 100) / 100;
const widthOf = (name: GlyphName): number => GLYPHS[name].box[2] * GAP;

function headOf(n: MNote): GlyphName {
  return n.type === 'w' ? 'noteheadWhole' : n.type === 'h' ? 'noteheadHalf' : 'noteheadBlack';
}

function accOf(acc: number): GlyphName | null {
  return acc === 0 ? null : acc >= 2 ? 'accidentalDoubleSharp' : acc === 1 ? 'accidentalSharp' : acc === -1 ? 'accidentalFlat' : 'accidentalDoubleFlat';
}

/** Cifrele unei măsuri, centrate pe lățimea `w`, cu mijlocul la y. */
function timeDigits(value: number, x: number, w: number, y: number): string {
  const names = String(value).split('').map((d) => `timeSig${d}` as GlyphName);
  const total = names.reduce((a, g) => a + GLYPHS[g].w * GAP, 0);
  let cx = x + (w - total) / 2;
  return names
    .map((g) => {
      const out = glyph(g, cx, y, 'currentColor');
      cx += GLYPHS[g].w * GAP;
      return out;
    })
    .join('');
}

const digitsWidth = (value: number): number => String(value).split('').reduce((a, d) => a + GLYPHS[`timeSig${d}` as GlyphName].w * GAP, 0);

function noteSpace(n: MNote): number {
  const acc = n.pitch && parseNote(n.pitch).acc !== 0 ? ACC_ROOM : 0;
  return 20 + 14 * Math.sqrt(n.dur) + acc;
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

export function renderStaff(o: StaffOptions): StaffLayout {
  const width = o.width ?? 360;
  const states = o.states ?? {};
  const showLabels = !!o.showNames || !!o.labels;
  const sysH = showLabels ? 128 : 112;
  const topPad = 34;

  // grupare pe măsuri
  const measures: number[][] = [];
  o.notes.forEach((n, i) => {
    (measures[n.measure] ??= []).push(i);
  });
  const clefW = 38;
  const timeW = o.time ? Math.max(digitsWidth(o.time[0]), digitsWidth(o.time[1])) + 7 : 0;

  // împărțire pe rânduri (sisteme)
  const systems: { measures: number[][]; natural: number[] }[] = [];
  let cur: { measures: number[][]; natural: number[] } = { measures: [], natural: [] };
  let x = clefW + timeW + 8;
  for (const m of measures) {
    if (!m) continue;
    const mw = m.reduce((a, i) => a + noteSpace(o.notes[i]), 0) + 10;
    if (cur.measures.length && x + mw > width - 4) {
      systems.push(cur);
      cur = { measures: [], natural: [] };
      x = clefW + 8;
    }
    cur.measures.push(m);
    cur.natural.push(mw);
    x += mw;
  }
  if (cur.measures.length) systems.push(cur);

  const positions: StaffLayout['positions'] = [];
  const parts: string[] = [];
  const height = systems.length * sysH + 6;

  systems.forEach((sys, si) => {
    const top = topPad + si * sysH;
    const bottom = top + 4 * GAP;
    const mid = top + 2 * GAP;
    const yFor = (dIdx: number) => bottom - (dIdx - E4) * HALF;
    const start = clefW + (si === 0 ? timeW : 0) + 8;
    const naturalTotal = sys.natural.reduce((a, b) => a + b, 0);
    const isLastSys = si === systems.length - 1;
    const avail = width - 4 - start;
    // justificăm rândurile pline; ultimul rând doar dacă e aproape plin
    const stretch = !isLastSys || naturalTotal > avail * 0.7 ? avail / naturalTotal : 1;
    const lineEnd = isLastSys && stretch === 1 ? start + naturalTotal : width - 4;

    for (let l = 0; l < 5; l++) {
      const y = top + l * GAP;
      parts.push(`<line x1="2" y1="${y}" x2="${lineEnd}" y2="${y}" class="st-line"/>`);
    }
    parts.push(clef(4, top));
    if (si === 0 && o.time) {
      parts.push(
        `<g class="st-time">${timeDigits(o.time[0], clefW + 1, timeW - 7, top + GAP)}${timeDigits(o.time[1], clefW + 1, timeW - 7, top + 3 * GAP)}</g>`,
      );
    }

    let mx = start;
    sys.measures.forEach((m, mi) => {
      const mw = sys.natural[mi] * stretch;
      const inner = mw - 10;
      const naturalInner = m.reduce((a, i) => a + noteSpace(o.notes[i]), 0);
      let nx = mx + 8;
      // poziții
      const local: { i: number; x: number; y: number; d: number }[] = [];
      for (const i of m) {
        const n = o.notes[i];
        const w = (noteSpace(n) * inner) / naturalInner;
        const cx = nx + (n.pitch && parseNote(n.pitch).acc !== 0 ? ACC_ROOM : 0) + 4;
        const dIdx = n.pitch ? parseNote(n.pitch).diatonic : B4;
        const y = yFor(dIdx);
        local.push({ i, x: cx, y, d: dIdx });
        positions[i] = { x: cx, y, system: si };
        nx += w;
      }
      // grupuri de optimi pe același timp (pentru bare de legătură)
      const beamOf = new Map<number, number[]>();
      for (let k = 0; k < local.length; k++) {
        const n = o.notes[local[k].i];
        if (n.type !== 'e' || !n.pitch) continue;
        const beatIdx = Math.floor(n.beat + 1e-9);
        const group = [k];
        while (k + 1 < local.length) {
          const nn = o.notes[local[k + 1].i];
          if (nn.type === 'e' && nn.pitch && Math.floor(nn.beat + 1e-9) === beatIdx) {
            group.push(++k);
          } else break;
        }
        if (group.length > 1) for (const g of group) beamOf.set(g, group);
      }
      const drawnBeams = new Set<number[]>();

      local.forEach((p, k) => {
        const n = o.notes[p.i];
        const color = COLORS[states[p.i] ?? 'default'];
        if (!n.pitch) {
          parts.push(restGlyph(n.type, p.x, mid, color));
        } else {
          const pn = parseNote(n.pitch);
          const head = headOf(n);
          const hw = widthOf(head);
          const left = p.x - hw / 2;
          // linii suplimentare
          for (let ld = E4 - 2; ld >= p.d; ld -= 2) parts.push(ledger(left, hw, yFor(ld)));
          for (let ld = E4 + 10; ld <= p.d; ld += 2) parts.push(ledger(left, hw, yFor(ld)));
          const acc = accOf(pn.acc);
          if (acc) parts.push(glyph(acc, left - ACC_GAP - widthOf(acc), p.y, color));
          parts.push(glyph(head, left, p.y, color, ` data-i="${p.i}"`));
          if (n.dotted) {
            // punctul stă în spațiu: dacă nota e pe linie, urcă în spațiul de deasupra
            const onLine = (p.d - E4) % 2 === 0;
            parts.push(glyph('augmentationDot', left + hw + 0.45 * GAP, onLine ? p.y - HALF : p.y, color));
          }
          if (n.type !== 'w') {
            const group = beamOf.get(k);
            if (group) {
              if (!drawnBeams.has(group)) {
                drawnBeams.add(group);
                const pts = group.map((g) => local[g]);
                const avg = pts.reduce((a, q) => a + q.d, 0) / pts.length;
                const up = avg < B4;
                const tip = up ? Math.min(...pts.map((q) => q.y)) - STEM_LEN + 3 : Math.max(...pts.map((q) => q.y)) + STEM_LEN - 3;
                const gColor = COLORS[states[pts[0].i] ?? 'default'];
                pts.forEach((q) => {
                  parts.push(stem(q.x, q.y, tip, up, COLORS[states[q.i] ?? 'default']));
                });
                const x1 = stemX(pts[0].x, up) - STEM_W / 2;
                const x2 = stemX(pts[pts.length - 1].x, up) + STEM_W / 2;
                parts.push(`<rect x="${r2(x1)}" y="${r2(up ? tip : tip - BEAM_H)}" width="${r2(x2 - x1)}" height="${BEAM_H}" fill="${gColor}"/>`);
              }
            } else {
              const up = p.d < B4;
              const tip = up ? p.y - STEM_LEN : p.y + STEM_LEN;
              parts.push(stem(p.x, p.y, tip, up, color));
              if (n.type === 'e' || n.type === 's') {
                const flag = (n.type === 'e' ? (up ? 'flag8thUp' : 'flag8thDown') : up ? 'flag16thUp' : 'flag16thDown') as GlyphName;
                // ancora steagului se așază pe vârful codiței
                const anchor = (GLYPHS[flag] as Glyph).a?.[up ? 'stemUpNW' : 'stemDownSW'] ?? [0, 0];
                parts.push(glyph(flag, stemX(p.x, up) - STEM_W / 2 - anchor[0] * GAP, tip + anchor[1] * GAP, color));
              }
            }
          }
        }
        const label = o.labels?.[p.i] ?? (o.showNames && n.pitch ? roName(n.pitch) : null);
        if (label) {
          parts.push(`<text x="${p.x}" y="${bottom + 36}" class="st-name" fill="${color}">${esc(label)}</text>`);
        }
      });

      mx += mw;
      const isFinal = isLastSys && mi === sys.measures.length - 1 && !o.noFinalBar;
      const bx = Math.min(mx, width - 4);
      if (isFinal) {
        const thick = ENGRAVING.thickBarlineThickness * GAP;
        parts.push(`<line x1="${r2(bx - thick - 4.8)}" y1="${top}" x2="${r2(bx - thick - 4.8)}" y2="${bottom}" class="st-bar"/>`);
        parts.push(`<rect x="${r2(bx - thick)}" y="${top}" width="${thick}" height="${4 * GAP}" class="st-final"/>`);
      } else if (!o.noFinalBar || mi < sys.measures.length - 1) {
        parts.push(`<line x1="${bx}" y1="${top}" x2="${bx}" y2="${bottom}" class="st-bar"/>`);
      }
    });
  });

  const scale = o.scale ?? 1;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" class="staff" viewBox="0 0 ${width} ${height}" ` +
    `width="${width * scale}" height="${height * scale}" role="img" aria-label="portativ">` +
    parts.join('') +
    `</svg>`;
  return { svg, width, height, positions };
}

/** Cheia sol: originea semnului stă pe linia lui Sol (a doua de jos). */
function clef(x: number, top: number): string {
  return `<g class="st-clef">${glyph('gClef', x + 1, top + 3 * GAP, 'currentColor')}</g>`;
}

/** Linia suplimentară: iese puțin în afara capului de notă, de o parte și de alta. */
function ledger(left: number, headWidth: number, y: number): string {
  return `<line x1="${r2(left - LEDGER_EXT)}" y1="${y}" x2="${r2(left + headWidth + LEDGER_EXT)}" y2="${y}" class="st-ledger"/>`;
}

/** Mijlocul codiței: lipită de marginea dreaptă a capului când urcă, de cea stângă când coboară. */
function stemX(cx: number, up: boolean): number {
  const half = widthOf('noteheadBlack') / 2 - STEM_W / 2;
  return up ? cx + half : cx - half;
}

function stem(cx: number, y: number, tip: number, up: boolean, color: string): string {
  const x = r2(stemX(cx, up));
  // codița pornește din locul unde capul de notă o primește, nu din mijlocul lui
  const a = GLYPHS.noteheadBlack.a;
  const y0 = r2(y - (up ? a.stemUpSE[1] : a.stemDownNW[1]) * GAP);
  return `<line x1="${x}" y1="${y0}" x2="${x}" y2="${r2(tip)}" stroke="${color}" stroke-width="${STEM_W}"/>`;
}

function restGlyph(type: string, x: number, mid: number, color: string): string {
  // pauza de notă întreagă atârnă de linia a patra; celelalte se raportează la linia din mijloc
  const name: GlyphName = type === 'w' ? 'restWhole' : type === 'h' ? 'restHalf' : type === 'e' ? 'rest8th' : type === 's' ? 'rest16th' : 'restQuarter';
  return glyph(name, x - widthOf(name) / 2, type === 'w' ? mid - GAP : mid, color);
}
