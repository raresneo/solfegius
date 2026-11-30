// Ilustrațiile pașilor ghidați. Pozele cu Rareș arată postura și privirea (public/foto); peste ele, unde contează
// mișcarea, rămâne un desen animat (respirația, scanarea, cercurile, pendulul). Desenele SVG din cod sunt și rezerva
// când poza lipsește sau nu se încarcă. Punctul luminos rămâne desen: acolo ecranul întunecat e exercițiul.
import { h } from '../../ui/dom.ts';
import type { ArtName } from '../guided.ts';
import { OVERLAY, fotoSrc, hasFoto } from '../media.ts';

const GROUND = '<path class="gr" d="M46 150h108"/>';
const head = (x: number, y: number, r = 12): string => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const STAND = `<g class="ln a-sway">${head(100, 40)}<path d="M100 53v48M100 64l-16 32M100 64l16 32M100 101l-12 47M100 101l12 47"/></g>`;
const bubble = (t: string): string =>
  `<g class="ln">${bust(64, 100, 22)}</g><g class="soft"><circle cx="96" cy="76" r="4"/><circle cx="108" cy="62" r="6"/></g>` +
  `<g class="a-float"><ellipse class="ln" cx="146" cy="40" rx="42" ry="25"/><text class="tx" x="146" y="47">${t}</text></g>`;
const bust = (x: number, y: number, r: number): string => `${head(x, y, r)}<path d="M${x - r - 12} 152c2-${Math.round(r * 0.7)} ${r * 0.6} -${Math.round(r * 1.05)} ${r + 12} -${Math.round(r * 1.05)}s${r + 10} ${Math.round(r * 0.35)} ${r + 12} ${Math.round(r * 1.05)}"/>`;
const HANDS = '<path class="ln" d="M36 146c8-18 18-24 28-24M164 146c-8-18-18-24-28-24"/>';
const LABELS = ['cercul mic', 'cercul mijlociu', 'cercul mare'];
const circles = (k: number): string =>
  [26, 50, 76].map((r, j) => `<circle class="ring${j === k ? ' on a-pulse' : j < k ? ' in' : ''}" cx="100" cy="85" r="${r}"/>`).join('') +
  '<rect class="soft" x="92" y="60" width="16" height="10" rx="2"/><rect class="soft" x="136" y="80" width="12" height="12" rx="2"/><path class="soft" d="M28 70v30M150 22h22"/>' +
  '<ellipse class="ln" cx="100" cy="88" rx="15" ry="6"/><circle class="fillg" cx="100" cy="84" r="7"/>' +
  `<text class="tx-s" x="100" y="167" text-anchor="middle">${LABELS[k]}</text>`;

const SVG: Record<ArtName, string> = {
  stand: STAND + GROUND,
  sit: `<path class="soft" d="M70 70v80M70 112h46v38"/><g class="ln">${head(90, 52)}<path d="M90 65v43h38v40M90 76l24 26"/></g>${GROUND}`,
  fist: '<g class="ln a-shake"><path d="M34 112h64"/><rect x="96" y="92" width="40" height="40" rx="12"/><path d="M106 104h20M106 114h20M106 124h20"/></g>' +
    '<g class="ln hot a-blink"><path d="M146 86l10-9M150 112h16M146 138l10 9"/></g>',
  release: '<circle class="glow a-pulse" cx="118" cy="112" r="38"/><g class="ln"><path d="M34 112h66"/><circle cx="116" cy="112" r="15"/>' +
    '<path d="M127 101l13-12M131 110h18M128 121l13 11M116 97V80M104 100l-9-12"/></g>',
  shoulders: `<g class="ln">${head(100, 44)}<path d="M100 57v46M78 54l22 8 22-8M78 54l-6 36M122 54l6 36M100 103l-12 45M100 103l12 45"/></g>` +
    `<g class="ln a-bob"><path d="M64 46V26M57 33l7-7 7 7M136 46V26M129 33l7-7 7 7"/></g>${GROUND}`,
  breath: `<g class="ln">${head(100, 30, 11)}<path d="M100 41v8M68 58q32-12 64 0v66q-32 12-64 0z"/></g>` +
    '<g class="lung a-breathe"><ellipse cx="86" cy="90" rx="11" ry="22"/><ellipse cx="114" cy="90" rx="11" ry="22"/></g><g class="soft a-blink"><path d="M116 28h18M120 36h12"/></g>',
  scan: `${STAND}${GROUND}<path class="scanline a-scan" d="M62 30h76"/>`,
  walk: `<g class="ln a-walk">${head(100, 38)}<path d="M100 51l-2 48M99 62l-18 26M99 62l18 28M98 99l-18 47M98 99l16 47"/></g><path class="gr a-road" d="M30 150h140"/>`,
  push: `<path class="wall" d="M152 26v124"/><g class="ln a-strain">${head(112, 50)}<path d="M108 62L80 104M106 68l42-2M102 80l46 4M80 104l-20 44M80 104l14 44"/></g>` +
    `<g class="ln hot a-blink"><path d="M124 34l6-9M136 42l9-5"/></g>${GROUND}`,
  calc: bubble('17 × 3'),
  think: bubble('?'),
  dot: '<defs><radialGradient id="gglow"><stop offset="0" stop-color="#fff3c4" stop-opacity=".95"/><stop offset=".35" stop-color="#d4af37" stop-opacity=".45"/>' +
    '<stop offset="1" stop-color="#d4af37" stop-opacity="0"/></radialGradient></defs><rect class="dark" width="200" height="170" rx="18"/>' +
    '<circle class="a-pulse" cx="100" cy="85" r="44" fill="url(#gglow)"/><circle cx="100" cy="85" r="5" fill="#fff6d6"/>',
  'circle-s': circles(0),
  'circle-m': circles(1),
  'circle-l': circles(2),
  papers: '<g class="ln"><rect x="60" y="76" width="80" height="48" rx="4"/><path class="band" d="M100 76v48"/></g>' +
    `<rect class="ln a-sheet" x="64" y="70" width="80" height="48" rx="4"/>${HANDS}`,
  mime: `<g class="ln ghost"><rect x="60" y="76" width="80" height="48" rx="4"/><rect x="64" y="70" width="80" height="48" rx="4"/></g>${HANDS}` +
    '<text class="tx-s" x="100" y="164" text-anchor="middle">cu mâinile goale</text>',
  door: `<path class="ln" d="M122 28h48v122h-48z"/><circle class="fillg" cx="131" cy="92" r="4"/><g class="ln">${head(80, 50)}` +
    `<path d="M80 63v42M80 74l30 8M80 74l-14 28M80 105l-12 43M80 105l12 43"/></g><g class="soft a-blink"><path d="M180 72q8 14 0 28M190 64q12 22 0 44"/></g>${GROUND}`,
  barricade: `<path class="ln" d="M132 28h44v122h-44z"/><path class="soft" d="M108 96v54M108 120h22v30"/><g class="ln a-strain">${head(70, 54)}` +
    `<path d="M72 66L60 106M70 74l36 22M66 84l40 18M60 106l-14 42M60 106l12 42"/></g>${GROUND}`,
  note: '<rect class="ln" x="44" y="26" width="96" height="122" rx="8"/><text class="tx-s" x="56" y="56">cine</text><text class="tx-s" x="56" y="80">unde</text>' +
    '<text class="tx-s" x="56" y="104">când</text><text class="tx-s" x="56" y="128">ce vreau</text><path class="soft" d="M92 52h36M92 76h36M92 100h36M108 124h20"/>' +
    '<g class="ln a-write"><path d="M150 128l24-58 10 4-24 58-12 7z"/></g>',
  film: `<g class="ln">${bust(52, 100, 22)}</g><circle class="fillg" cx="62" cy="100" r="3"/><g class="soft a-blink"><path d="M78 96l18-8M78 106l18 6"/></g>` +
    '<rect class="ln" x="100" y="34" width="84" height="66" rx="6"/><path class="soft" d="M100 46h84M100 88h84"/>' +
    '<path class="ln a-float" d="M122 78a10 10 0 0 1 9-13a14 14 0 0 1 26 1a9 9 0 0 1 7 12z"/>',
  speak: `<g class="ln">${bust(70, 78, 26)}<path d="M94 86h-8"/></g><path class="ln a-wave" d="M114 70q12 14 0 28"/>` +
    '<path class="ln a-wave d2" d="M128 60q20 24 0 48"/><path class="ln a-wave d3" d="M142 50q28 34 0 68"/>',
  memory: `<g class="ln">${bust(64, 100, 22)}</g><g class="soft"><circle cx="94" cy="80" r="4"/><circle cx="106" cy="66" r="6"/></g>` +
    '<g class="a-float"><circle class="ln" cx="146" cy="44" r="34"/><circle class="sun a-pulse" cx="134" cy="36" r="9"/>' +
    '<path class="ln" d="M156 66V52M156 52c-6-4-6-10 0-12 6 2 6 8 0 12z"/></g>',
  pair: `<g class="ln">${head(46, 70, 16)}<path d="M46 86v58"/></g><g class="ln cool">${head(154, 70, 16)}<path d="M154 86v58"/></g>` +
    `<path class="ln a-ray" d="M66 66h68M66 76h68"/>${GROUND}`,
  score: '<rect class="ln" x="40" y="22" width="104" height="128" rx="6"/><path class="soft" d="M54 40h76M54 52h70M54 72h76M54 84h64M54 104h76M54 116h70M54 128h50"/>' +
    '<path class="ln cool" d="M152 34v26M152 66v26M152 98v34"/><text class="tx-s" x="160" y="51">1</text><text class="tx-s" x="160" y="83">2</text>' +
    '<text class="tx-s" x="160" y="119">3</text><text class="tx-s" x="54" y="165">vreau să…</text>',
  metro: '<path class="ln" d="M76 150l16-112h16l16 112z"/><path class="soft" d="M66 150h68"/>' +
    '<g class="a-swing"><path class="ln" d="M100 132V54"/><rect class="fillg" x="94" y="72" width="12" height="10" rx="2"/></g>',
  bag: '<rect class="ln" x="40" y="80" width="92" height="64" rx="8"/><path class="ln" d="M70 80V68h32v12M40 104h92"/>' +
    '<g class="ln"><circle cx="158" cy="52" r="24"/><path d="M158 52l10 6"/><path class="a-hand" d="M158 52V36"/></g><g class="soft a-bob"><path d="M58 70l6-14M80 66l2-14"/></g>',
  write: '<rect class="ln" x="52" y="30" width="86" height="114" rx="8"/><path class="soft" d="M66 56h58M66 76h58M66 96h40"/>' +
    '<path class="ln ok a-pop" d="M74 118l12 12 26-28"/><g class="ln a-write"><path d="M146 120l22-54 10 4-22 54-12 7z"/></g>',
};

/** Mișcarea care rămâne peste poză (viewBox pătrat, ca poza): ritmul respirației, scanarea, cercurile, pendulul. */
const ring3 = (k: number): string =>
  [34, 62, 92].map((r, j) => `<circle class="ring${j === k ? ' on a-pulse' : j < k ? ' in' : ''}" cx="100" cy="124" r="${r}"/>`).join('') +
  `<text class="tx-s ov-cap" x="100" y="193" text-anchor="middle">${LABELS[k]}</text>`;
const OVER: Partial<Record<ArtName, string>> = {
  breath: '<circle class="ov-ring a-breathe-c" cx="100" cy="112" r="42"/>' +
    '<text class="tx-s ov-cap" x="100" y="193" text-anchor="middle">cercul crește: inspiri · scade: expiri</text>',
  scan: '<path class="scanline a-scan-f" d="M22 16h156"/><text class="tx-s ov-cap" x="100" y="193" text-anchor="middle">atenția coboară odată cu linia</text>',
  'circle-s': ring3(0),
  'circle-m': ring3(1),
  'circle-l': ring3(2),
};

/** Ilustrația unui pas: poza (a pasului sau a desenului), dacă există, altfel desenul; bpm dă viteza pendulului. */
export function art(name: ArtName, bpm?: number, pic?: string): HTMLElement {
  const el = h('div', {
    class: `g-art art-${name}`,
    style: bpm ? `--beat:${(60 / bpm).toFixed(3)}s` : null,
    html: `<svg viewBox="0 0 200 170" aria-hidden="true">${SVG[name]}</svg>`,
  });
  const key = pic && hasFoto(pic) ? pic : name;
  if (!hasFoto(key)) return el;
  const img = h('img', { src: fotoSrc(key), alt: '', decoding: 'async', draggable: 'false' });
  const extra: Element[] = [];
  if (OVERLAY.includes(name)) {
    const ov = name === 'metro'
      ? h('div', { class: 'ov ov-badge', html: `<svg viewBox="0 0 200 170" aria-hidden="true">${SVG.metro}</svg>` })
      : h('div', { class: 'ov', html: `<svg viewBox="0 0 200 200" aria-hidden="true">${OVER[name] ?? ''}</svg>` });
    extra.push(ov);
  }
  img.addEventListener('error', () => {
    el.classList.remove('has-foto');
    img.remove();
    for (const x of extra) x.remove();
  });
  el.classList.add('has-foto');
  el.prepend(img, ...extra);
  return el;
}
