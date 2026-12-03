// Vocea: antrenorul de voce adaptiv. Test de plasare, 8 niveluri, toleranță care se strânge singură,
// ambitus, notă ținută (centru, alunecare, atac, vibrato), vocalize pe metronom, messa di voce, agilitate.
import { h } from '../ui/dom.ts';
import { markPracticed, recordBest } from '../ui/store.ts';
import type { State } from '../ui/store.ts';
import { haptic, toast } from '../scena/ui/fx.ts';
import { seg } from '../scena/ui/modes.ts';
import { LEVELS, adapt, levelOf, median, midiName, placeLevel, roots, toFrames, vibrato } from './analysis.ts';
import type { Vibrato } from './analysis.ts';
import { Live } from './live.ts';
import { messaRunner, noteRunner, rangeRunner, scaleRunner } from './run.ts';
import type { Runner } from './run.ts';
import { helpCard, takeRunner } from './tech.ts';
import type { TakeResult } from './tech.ts';
import { VIB_TITLE, breath, breathVerdict, glide, glideVerdict, helpFor, release, releaseVerdict, shortNotes, staccatoVerdict, vibKind, vibText } from './tehnici.ts';
import { VOICE_KEY, addLoad, addVibrato, dayKey, loadVoice, logSession, minTolFor, saveVoice, setLevel, todayHealth } from './store.ts';
import type { Health, Session, VoiceProfile } from './store.ts';
import { warmScreen } from './warm.ts';

export interface VoceCtx {
  app: HTMLElement;
  state: State;
  save(): void;
}

const noop = (): void => undefined;
/** După atâtea minute de cântat azi, recomandăm pauză. */
const LOAD_MIN = 10;
const EXERCISES = ['plasare', 'ambitus', 'nota', 'vocaliza', 'messa', 'agilitate', 'vibrato', 'sirena', 'staccato', 'suflu', 'incalzire'];

/** Exercițiile ascund bara de jos (mod concentrat). */
export const voceFocus = (parts: string[]): boolean => EXERCISES.includes(parts[0] ?? '');

const done = (p: VoiceProfile, kind: Session['kind']): boolean => p.sessions.some((s) => s.kind === kind && dayKey(new Date(s.at)) === dayKey());
const workLow = (p: VoiceProfile): number => p.range?.workLow ?? 57;
const workHigh = (p: VoiceProfile): number => p.range?.workHigh ?? 69;
const mid = (p: VoiceProfile): number => Math.round((workLow(p) + workHigh(p)) / 2);

/** Următorul exercițiu nefăcut azi. Fără întrebarea despre voce de azi mergem întâi în hub, unde e pusă. */
function nextUp(p: VoiceProfile): { href: string; label: string } | null {
  if (!p.placed || todayHealth(p) === null || todayHealth(p) === 'raguseala') return null;
  const L = levelOf(p.level);
  const steps: [Session['kind'], string, boolean][] = [
    ['incalzire', 'Încălzire ghidată', true],
    ['ambitus', 'Ambitusul', !p.range || Date.now() - p.range.at > 14 * 86_400_000],
    ['nota', 'Nota ținută', true],
    ['vocaliza', 'Vocaliza', true],
    ['messa', 'Messa di voce', !!L.messa],
    ['agilitate', 'Agilitate', !!L.agility],
  ];
  const s = steps.find(([k, , on]) => on && !done(p, k));
  return s ? { href: `#/voce/${s[0]}`, label: s[1] } : null;
}

/** Cartonașul de pe ecranul Azi: nivelul și, dacă se poate, direct următorul exercițiu. */
export function voceHomeCard(): HTMLElement {
  const p = loadVoice();
  const L = levelOf(p.level);
  const hl = todayHealth(p);
  const next = nextUp(p);
  const sub = !p.placed ? 'Test de plasare de 4 minute, apoi exerciții pe măsura ta'
    : hl === 'raguseala' ? 'Azi vocea se odihnește'
      : next ? `Urmează azi: ${next.label} · ±${p.tol} cenți`
        : hl === null ? `Spune cum îți simți vocea, apoi începi · ±${p.tol} cenți` : `Gata pe azi ✓ · ±${p.tol} cenți`;
  return h('a', { class: 'vc-home', href: next?.href ?? '#/voce' },
    h('span', { class: 'vc-lvl' }, `V${L.n}`),
    h('span', { class: 'lt' }, h('strong', {}, p.placed ? L.name : 'Află-ți nivelul vocal'), h('small', { class: 'muted' }, sub)),
    h('span', { class: 'chev' }, '›'));
}

/** Pentru ecranul Progres. */
export function voceStats(): { level: number; tol: number; placed: boolean; sessions: number } {
  const p = loadVoice();
  return { level: p.level, tol: p.tol, placed: p.placed, sessions: p.sessions.length };
}

export function clearVoce(): void {
  localStorage.removeItem(VOICE_KEY);
}

function checkIn(p: VoiceProfile, again: () => void): HTMLElement {
  const pick = (hl: Health) => {
    p.check = { day: dayKey(), health: hl };
    saveVoice(p);
    haptic(12);
    again();
  };
  return h('section', { class: 'vc-check' },
    h('p', { class: 'eyebrow' }, 'Înainte să cânți'),
    h('h2', {}, 'Cum îți simți vocea azi?'),
    h('div', { class: 'vc-row' },
      h('button', { class: 'btn', onclick: () => pick('bine') }, '🙂 Bine'),
      h('button', { class: 'btn', onclick: () => pick('obosita') }, '😐 Obosită'),
      h('button', { class: 'btn', onclick: () => pick('raguseala') }, '😣 Răgușită sau doare')));
}

function healthNote(hl: Health | null): HTMLElement | null {
  if (hl === 'raguseala') {
    return h('div', { class: 'vc-warn' }, h('b', {}, 'Azi lași vocea să se odihnească.'),
      ' Cu răgușeală sau durere nu cânți: bei apă, vorbești puțin, poți face respirația de scenă. Dacă ține mai mult de două săptămâni sau apare brusc, mergi la un medic ORL sau foniatru.',
      h('p', {}, h('a', { class: 'link', href: '#/scena/ghid/respiratie' }, 'Respirația de scenă ›')));
  }
  if (hl === 'obosita') return h('div', { class: 'vc-tip' }, 'Vocea obosită: azi doar 5 minute, în zona comodă, fără extreme și fără forte.');
  return null;
}

function hub(c: VoceCtx): () => void {
  const p = loadVoice();
  const again = () => hub(c);
  const hl = todayHealth(p);
  const L = levelOf(p.level);
  const loadMin = p.load.day === dayKey() ? Math.round(p.load.sec / 60) : 0;
  const item = (href: string, title: string, sub: string, kind: Session['kind'] | null, locked = false) =>
    h('li', {}, h('a', { class: `vc-item${locked ? ' locked' : ''}`, href: hl === 'raguseala' ? '#/voce' : href },
      h('span', { class: 'lt' }, h('strong', {}, title), h('small', { class: 'muted' }, sub)),
      h('span', { class: 'badge' }, kind && done(p, kind) ? '✓ azi' : locked ? `V${kind === 'messa' ? 5 : 6}+` : '›')));
  const levels = seg(LEVELS.map((l) => `V${l.n}`), p.level - 1, (i) => {
    setLevel(p, i + 1);
    saveVoice(p);
    toast(`Nivel V${i + 1}: ${LEVELS[i].name}`, 'ok');
    again();
  });
  c.app.replaceChildren(...[
    h('h1', { class: 'display' }, 'Vocea'),
    h('p', { class: 'muted' }, 'Antrenor adaptiv: aplicația măsoară centrul notei, alunecarea, atacul și vibrato-ul, apoi îți dă exerciții pe care le reușești în jur de 80% din încercări.'),
    hl ? null : checkIn(p, again),
    healthNote(hl),
    loadMin >= LOAD_MIN ? h('div', { class: 'vc-warn' }, `Ai cântat ${loadMin} minute azi aici. Fă o pauză de 3–5 minute înainte să continui.`) : null,
    h('section', { class: 'vc-prof' },
      h('div', { class: 'vc-prof-top' }, h('span', { class: 'vc-lvl big' }, `V${L.n}`), h('div', {}, h('strong', {}, L.name), h('small', { class: 'muted' }, L.what))),
      h('div', { class: 'vc-stats' },
        h('span', {}, h('b', {}, `±${p.tol}`), h('small', {}, 'cenți acum')),
        h('span', {}, h('b', {}, p.range ? `${midiName(p.range.low)}–${midiName(p.range.high)}` : '–'), h('small', {}, 'ambitus stabil')),
        h('span', {}, h('b', {}, String(p.sessions.length)), h('small', {}, 'exerciții'))),
      h('details', { class: 'vc-lv' }, h('summary', {}, 'Schimbă nivelul'), levels, h('p', { class: 'muted small' }, 'V7 și V8 le alegi tu sau cu profesorul: testul de plasare propune cel mult V6.'))),
    !p.placed ? h('a', { class: 'btn primary big block', href: '#/voce/plasare' }, '🎯 Test de plasare (~4 min)') : null,
    h('h2', { class: 'vc-h2' }, 'Antrenamentul de azi'),
    h('ol', { class: 'vc-list' },
      item('#/voce/incalzire', 'Încălzire ghidată', 'Ghid vocal pas cu pas: corp, aer, buze vibrate, mormăit, sirenă, vocală. 4 sau 6 minute.', 'incalzire'),
      !p.range || Date.now() - p.range.at > 14 * 86_400_000 ? item('#/voce/ambitus', 'Ambitusul', 'Unde ții curat nota, sus și jos. O dată la două săptămâni.', 'ambitus') : null,
      item('#/voce/nota', 'Nota ținută', `3 note, ${L.sustain} s: centru, alunecare, atac, vibrato.`, 'nota'),
      item('#/voce/vocaliza', 'Vocaliza', `Scări și arpegii pe metronom, ${L.bpm} pe minut, urcând pe semiton.`, 'vocaliza'),
      item('#/voce/messa', 'Messa di voce', 'Piano, crescendo, decrescendo pe aceeași notă, fără să muți intonația.', 'messa', !L.messa),
      item('#/voce/agilitate', 'Agilitate', 'Note rapide, legate, cromatic și arpegii largi.', 'agilitate', !L.agility),
      item('#/auz/canta', 'Cântă din auz', 'Cadență, apoi treapta cerută, fără notă de referință. Din antrenorul de auz.', null)),
    h('h2', { class: 'vc-h2' }, 'Tehnică vocală'),
    h('ol', { class: 'vc-list' },
      item('#/voce/vibrato', 'Vibrato natural', 'Cât de repede și cât de larg oscilează nota ta. Îl lași să apară, nu îl fabrici.', 'vibrato'),
      item('#/voce/sirena', 'Sirena', 'Aluneci de jos în sus și înapoi: leagă registrele și arată unde sare vocea.', 'sirena'),
      item('#/voce/staccato', 'Atacul curat', 'Cinci note scurte pe aceeași înălțime: pornești nota direct, fără lovitură din gât.', 'staccato'),
      item('#/voce/suflu', 'Suflul lung', 'O notă ținută cât e comod: aer egal, volum egal, câte secunde.', 'suflu')),
    h('p', { class: 'vc-safe small' }, `Sesiuni scurte, 5–10 minute. Te oprești la durere, zgâriere sau răgușeală. Încheie cu un minut de „mmm” sau pe pai. Azi: ${loadMin} min.`),
    p.placed ? h('p', { class: 'small' }, h('a', { class: 'link', href: '#/voce/plasare' }, 'Refă testul de plasare ›')) : null,
    ...(hl === 'raguseala' ? [] : [
      h('h2', { class: 'vc-h2' }, 'Din carte, pentru voce'),
      h('div', { class: 'vc-book' },
        h('a', { class: 'btn', href: '#/scena/ghid/vocale' }, 'Vocalele: aceeași notă, cinci culori ›'),
        h('a', { class: 'btn', href: '#/scena/ghid/linie' }, 'Linia neîntreruptă: din note faci o frază ›')),
    ]),
    h('h2', { class: 'vc-h2' }, 'Istoric'),
    history(p),
  ].filter((x): x is HTMLElement => !!x));
  return noop;
}

function history(p: VoiceProfile): HTMLElement {
  const notes = p.sessions.filter((s) => s.kind === 'nota' && s.stats?.mae !== undefined);
  if (!p.sessions.length) return h('p', { class: 'muted small' }, 'Încă nimic. După primele exerciții vezi aici cum evoluează intonația și vibrato-ul.');
  const half = Math.floor(notes.length / 2);
  const early = median(notes.slice(0, half).map((s) => s.stats!.mae as number));
  const late = median(notes.slice(half).map((s) => s.stats!.mae as number));
  const vib = p.vib.slice(-10);
  return h('div', { class: 'vc-hist' },
    notes.length >= 4 ? h('p', {}, `Abaterea tipică pe nota ținută: la început ${Math.round(early)} cenți, acum ${Math.round(late)}${late < early ? ' ✓' : ''}.`) : null,
    vib.length >= 3 ? h('p', {}, `Vibrato-ul tău de obicei: ${median(vib.map((v) => v.rate)).toFixed(1)} oscilații pe secundă, ±${Math.round(median(vib.map((v) => v.extent)))} cenți.`) : null,
    h('ul', { class: 'vc-sess' }, p.sessions.slice(-6).reverse().map((s) => h('li', {},
      h('span', {}, `${new Date(s.at).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' })} · ${({ nota: 'Nota ținută', vocaliza: 'Vocaliza', messa: 'Messa di voce', agilitate: 'Agilitate', ambitus: 'Ambitus', plasare: 'Plasare', incalzire: 'Încălzire ghidată', vibrato: 'Vibrato natural', sirena: 'Sirena', staccato: 'Atacul curat', suflu: 'Suflul lung' } as Record<string, string>)[s.kind]}`),
      h('b', {}, `${Math.round(s.score * 100)}%`)))));
}

/** Ecran de exercițiu: titlu, explicație, runner; oprește microfonul la ieșire și numără minutele. */
function page(c: VoceCtx, title: string, why: string, body: (live: Live, p: VoiceProfile, finish: (content: HTMLElement[]) => void) => Runner): () => void {
  const p = loadVoice();
  const live = new Live();
  if (todayHealth(p) === 'raguseala') {
    c.app.replaceChildren(h('a', { href: '#/voce', class: 'back' }, '← Vocea'), h('h1', { class: 'ex-title' }, title), healthNote('raguseala') as HTMLElement);
    return noop;
  }
  let run: Runner | null = null;
  const stopMic = () => {
    const sec = live.stop();
    if (sec > 0) {
      const p2 = loadVoice();
      const total = addLoad(p2, sec);
      saveVoice(p2);
      if (total >= LOAD_MIN * 60 && total - sec < LOAD_MIN * 60) toast(`Ai cântat ${LOAD_MIN} minute azi. Pauză de 3–5 minute.`, 'warn');
    }
  };
  const finish = (content: HTMLElement[]) => {
    stopMic();
    run?.stop();
    markPracticed(c.state);
    c.save();
    c.app.replaceChildren(h('a', { href: '#/voce', class: 'back' }, '← Vocea'), h('h1', { class: 'ex-title' }, title), ...content,
      h('div', { class: 'vc-row' }, h('a', { class: 'btn', href: location.hash, onclick: () => setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 0) }, '↻ Încă o dată'), h('a', { class: 'btn primary', href: '#/voce' }, 'Înapoi la Vocea')));
  };
  run = body(live, p, finish);
  const help = helpFor(title);
  c.app.replaceChildren(h('a', { href: '#/voce', class: 'back' }, '← Vocea'), h('h1', { class: 'ex-title' }, title), h('p', { class: 'vc-why' }, why),
    ...(help ? [helpCard(help, !p.sessions.some((s) => s.kind === help.kind))] : []),
    h('p', { class: 'muted small' }, 'Telefonul la 30–50 cm, fără căști pe difuzor cât cânți. Cântă pe „a” sau pe numele notei; orice octavă e bună.'), run.el);
  return () => {
    run?.stop();
    stopMic();
  };
}

const sumCard = (title: string, lines: string[], extra: HTMLElement[] = []): HTMLElement =>
  h('div', { class: 'vc-card' }, h('p', { class: 'vc-verdict' }, title), h('ul', {}, lines.map((l) => h('li', {}, l))), ...extra);

/** Toleranța și nivelul după o reușită sau o greșeală; întoarce mesajul de schimbare, dacă există. */
function step(p: VoiceProfile, ok: boolean): string | null {
  const before = p.tol;
  const a = adapt({ tol: p.tol, streak: p.streak }, ok, minTolFor(p.level));
  p.tol = a.tol;
  p.streak = a.streak;
  if (p.tol < before) return `Toleranța s-a strâns la ±${p.tol} cenți.`;
  if (p.tol > before) return `Toleranța s-a lărgit la ±${p.tol} cenți, ca să consolidezi.`;
  return null;
}

function levelUpOffer(p: VoiceProfile, again: () => void): HTMLElement | null {
  if (p.level >= 8 || p.tol > minTolFor(p.level)) return null;
  const lv = levelOf(p.level + 1);
  return h('div', { class: 'vc-up' }, h('p', {}, `Ai ajuns la toleranța nivelului următor. Treci la V${lv.n}: ${lv.name}?`),
    h('button', { class: 'btn primary', onclick: () => { setLevel(p, lv.n); saveVoice(p); toast(`Nivel V${lv.n}`, 'ok'); again(); } }, `Urcă la V${lv.n}`));
}

function vNota(c: VoceCtx): () => void {
  return page(c, 'Nota ținută', 'Ține nota cât cere nivelul. Aplicația ia centrul notei, nu fiecare oscilație: vibrato-ul nu e greșeală.', (live, p, finish) => {
    const L = levelOf(p.level);
    const lo = workLow(p);
    const hi = workHigh(p);
    const targets = [Math.round(lo + (hi - lo) * 0.25), Math.round((lo + hi) / 2), Math.round(lo + (hi - lo) * 0.75)];
    const msgs: string[] = [];
    return noteRunner({
      live, targets, sustain: L.sustain, tol: () => p.tol, hist: () => p.vib,
      onNote: (ok, s) => {
        const m = step(p, ok);
        if (m) msgs.push(m);
        addVibrato(p, s?.vibrato ?? null);
        logSession(p, { at: Date.now(), kind: 'nota', score: ok ? 1 : s ? s.inTol : 0, stats: s ? { center: s.center, mae: s.mae, drift: s.drift, inTol: s.inTol } : undefined });
        saveVoice(p);
      },
      onDone: (all) => {
        const okN = all.filter((s) => s && s.inTol >= 0.8).length;
        recordBest(c.state, 'voce/nota', okN / all.length);
        const lines = [`${okN} din ${all.length} note reușite.`, ...msgs];
        const errs = all.filter((s) => s).map((s) => s!.mae);
        if (errs.length) lines.push(`Abaterea tipică azi: ${Math.round(median(errs))} cenți.`);
        finish([sumCard('Rezumat', lines), levelUpOffer(p, () => vNota(c)) ?? h('span')]);
      },
    });
  });
}

function vVocaliza(c: VoceCtx, agility = false): () => void {
  return page(c, agility ? 'Agilitate' : 'Vocaliza', agility
    ? 'Note rapide, legate. Fiecare notă se judecă pe mijlocul ei; tranziția dintre note nu se pune la socoteală.'
    : 'Scară sau arpegiu pe metronom, urcând câte un semiton. Întâi auzi nota de pornire și patru bătăi.', (live, p, finish) => {
    const L = levelOf(p.level);
    const pats = agility ? [[0, 2, 4, 5, 7, 5, 4, 2, 0], [0, 1, 2, 3, 4, 3, 2, 1, 0], [0, 4, 7, 12, 7, 4, 0]] : L.patterns;
    const pattern = pats[Math.floor(Date.now() / 86_400_000) % pats.length];
    const bpm = agility ? (L.agility ? L.bpm : 72) : L.bpm;
    const perBeat = agility ? Math.max(2, L.perBeat) : L.perBeat;
    const rs = roots(pattern, workLow(p), workHigh(p), 3);
    const msgs: string[] = [];
    const kind: Session['kind'] = agility ? 'agilitate' : 'vocaliza';
    return scaleRunner({
      live, pattern, roots: rs, bpm, perBeat, tol: () => p.tol,
      onRep: (score) => {
        const m = step(p, score >= 0.8);
        if (m) msgs.push(m);
        logSession(p, { at: Date.now(), kind, score });
        saveVoice(p);
      },
      onDone: (scores) => {
        const avg = scores.reduce((a, b) => a + b, 0) / (scores.length || 1);
        recordBest(c.state, `voce/${kind}`, avg);
        finish([sumCard('Rezumat', [`În medie ${Math.round(avg * 100)}% din note în toleranță, pe ${scores.length} tonici.`, ...msgs]), levelUpOffer(p, () => vVocaliza(c, agility)) ?? h('span')]);
      },
    });
  });
}

function vMessa(c: VoceCtx): () => void {
  return page(c, 'Messa di voce', 'Pe aceeași notă: piano, crescendo până la forte la jumătate, apoi înapoi la piano. Măsor volumul relativ și dacă intonația rămâne pe loc.', (live, p, finish) => {
    const L = levelOf(p.level);
    return messaRunner({
      live, target: mid(p), dur: L.messa ? 8 : 6, tol: () => p.tol,
      onDone: (m, s) => {
        const score = m ? [m.rise >= 6, m.fall >= 6, m.peakAt >= 0.35 && m.peakAt <= 0.65, Math.abs(m.pitchShift) <= 15].filter(Boolean).length / 4 : 0;
        logSession(p, { at: Date.now(), kind: 'messa', score, stats: m ? { rise: m.rise, fall: m.fall, center: s?.center } : undefined });
        saveVoice(p);
        recordBest(c.state, 'voce/messa', score);
        setTimeout(() => finish([sumCard('Rezumat', [`Scor: ${Math.round(score * 100)}%.`, 'Volumul e relativ: telefonul nu măsoară decibeli reali, doar cât crești față de început.'])]), 2500);
      },
    });
  });
}

function vAmbitus(c: VoceCtx): () => void {
  return page(c, 'Ambitusul', 'Urcăm și coborâm pe semiton de la nota ta de vorbire. Contează notele pe care le ții curat o secundă.', (live, p, finish) => rangeRunner(live, (r) => {
    p.range = { ...r, at: Date.now() };
    logSession(p, { at: Date.now(), kind: 'ambitus', score: 1 });
    saveVoice(p);
    setTimeout(() => finish([sumCard('Ambitusul de azi', [
      `Stabil: ${midiName(r.low)} – ${midiName(r.high)} (${r.high - r.low} semitonuri).`,
      `Zona de lucru: ${midiName(r.workLow)} – ${midiName(r.workHigh)}. Acolo pun vocalizele și notele ținute.`,
      'Ambitusul se schimbă cu încălzirea, ora și oboseala. Îl refaci o dată la două săptămâni.',
    ])]), 2500);
  }));
}

/** Testul de plasare: trei note ținute la ±50, apoi o scară de cinci sunete. */
function vPlasare(c: VoceCtx): () => void {
  return page(c, 'Test de plasare', 'Trei note ținute și o scară. Din ele propun nivelul de pornire; apoi toleranța se ajustează singură.', (live, p, finish) => {
    const wrap = h('div');
    const errs: number[] = [];
    let vib = false;
    let cur: Runner | null = null;
    const lo = workLow(p);
    const hi = workHigh(p);
    const phase2 = () => {
      cur?.stop();
      cur = scaleRunner({
        live, pattern: [0, 2, 4, 5, 7, 5, 4, 2, 0], roots: [Math.round(lo + (hi - lo) * 0.3)], bpm: 72, perBeat: 1, tol: () => 25,
        onDone: (scores) => {
          const lvl = placeLevel(errs.length ? errs : [50], scores[0] ?? 0, vib);
          setLevel(p, lvl);
          p.placed = true;
          logSession(p, { at: Date.now(), kind: 'plasare', score: lvl / 8 });
          saveVoice(p);
          const L = levelOf(lvl);
          finish([sumCard(`Pornești la V${L.n}: ${L.name}`, [
            `Abaterea tipică pe notele ținute: ${errs.length ? Math.round(median(errs)) : '–'} cenți.`,
            `Scara: ${Math.round((scores[0] ?? 0) * 100)}% din note la ±25 cenți.`,
            vib ? 'Vibrato prezent și regulat: voce antrenată.' : 'Vibrato puțin sau deloc pe aceste note.',
            L.what,
            'Toleranța pornește de la a nivelului și se strânge după trei reușite la rând.',
          ])]);
        },
      });
      wrap.replaceChildren(h('p', { class: 'eyebrow' }, 'Pasul 2 din 2: scara'), cur.el);
    };
    cur = noteRunner({
      live, targets: [Math.round(lo + (hi - lo) * 0.3), Math.round((lo + hi) / 2), Math.round(lo + (hi - lo) * 0.7)], sustain: 3, tol: () => 50, hist: () => p.vib,
      onNote: (_ok, s) => {
        if (s) errs.push(s.mae + Math.abs(s.center) / 2);
        if (s?.vibrato && s.vibrato.rate >= 4.5 && s.vibrato.rate <= 7.5 && s.vibrato.extent >= 20) vib = true;
        addVibrato(p, s?.vibrato ?? null);
      },
      onDone: () => phase2(),
    });
    wrap.replaceChildren(h('p', { class: 'eyebrow' }, 'Pasul 1 din 2: trei note ținute'), cur.el);
    return { el: wrap, stop: () => cur?.stop() };
  });
}

/** Intrarea în modul Vocea: #/voce, #/voce/<exercițiu>. */
// ---------- Tehnică vocală ----------

const scoreOf = (rs: TakeResult[]): number => rs.filter((r) => r?.ok).length / (rs.length || 1);
const dec = (x: number): string => x.toFixed(1).replace('.', ',');

function vVibrato(c: VoceCtx): () => void {
  return page(c, 'Vibrato natural', 'Trei note ținute pe aceeași înălțime. Aplicația măsoară cât de repede și cât de larg oscilează nota. Vibrato-ul nu se fabrică: apare când aerul curge și gâtul e liber.', (live, p, finish) => {
    const target = mid(p);
    const before = p.vib.slice(-10);
    const found: (Vibrato | null)[] = [null, null, null];
    const free = (slot: number) => (raw: Parameters<typeof toFrames>[0], t0: number, t1: number): TakeResult => {
      const v = vibrato(toFrames(raw, target, t0 + 0.3, t1 - 0.15));
      found[slot] = v;
      const k = vibKind(v);
      return { ok: k === 'natural' || k === 'narrow', title: VIB_TITLE[k], lines: [vibText(v)] };
    };
    return takeRunner({
      live, target, tol: p.tol,
      takes: [
        { head: 'Liber: ține nota cinci secunde, la volum mediu. Nu face nimic cu ea.', hint: 'Maxilarul moale, umerii jos. Lasă aerul să curgă egal.', max: 5, quiet: 0.8, analyze: free(0) },
        { head: 'Drept, apoi liber: două secunde ton drept, apoi dă-i drumul.', hint: 'Când îi dai drumul nu adăuga nimic. Doar nu o mai ține.', max: 6, quiet: 0.8, analyze: (raw, t0, t1) => {
          const v = releaseVerdict(release(toFrames(raw, target, t0, t1 - 0.15)));
          return { ok: v.ok, title: v.title, lines: [v.text] };
        } },
        { head: 'Piano: aceeași notă, încet, ca după un oftat ușor.', hint: 'La volum mic se vede dacă vibrato-ul vine din aer liber sau din presiune.', max: 5, quiet: 0.8, analyze: free(2) },
      ],
      onDone: (rs) => {
        const score = scoreOf(rs);
        const best = found[0] ?? found[2];
        for (const v of [found[0], found[2]]) addVibrato(p, v);
        logSession(p, { at: Date.now(), kind: 'vibrato', score, stats: best ? { rate: best.rate, extent: best.extent } : undefined });
        saveVoice(p);
        recordBest(c.state, 'voce/vibrato', score);
        const say = (v: Vibrato | null) => (v ? `${dec(v.rate)} pe secundă, ±${v.extent} cenți` : 'ton drept');
        const lines = [`Liber: ${say(found[0])}. Piano: ${say(found[2])}.`];
        if (found[0] && found[2]) {
          lines.push(Math.abs(found[0].rate - found[2].rate) <= 0.7 ? 'Viteza rămâne aceeași la volum mediu și la piano: vibrato-ul vine din echilibru, nu din presiune.' : 'Viteza se schimbă mult între volum mediu și piano. Caută același aer liber la ambele.');
        } else if (!found[0] && !found[2]) {
          lines.push('Azi nota a rămas dreaptă. Nu forța: lucrează Sirena și Suflul lung, iar vibrato-ul apare când aerul și gâtul se echilibrează.');
        }
        if (before.length >= 3 && best) lines.push(`De obicei: ${dec(median(before.map((v) => v.rate)))} pe secundă, ±${Math.round(median(before.map((v) => v.extent)))} cenți.`);
        lines.push('Repere, nu note de trecere: la cântul clasic vibrato-ul are de obicei 4,5–7 oscilații pe secundă.');
        finish([sumCard('Rezumat', lines)]);
      },
    });
  });
}

function vSirena(c: VoceCtx): () => void {
  return page(c, 'Sirena', 'Aluneci cu vocea de jos în sus și înapoi, fără trepte. Aplicația urmărește dacă alunecarea e continuă și unde se rupe.', (live, p, finish) => {
    let span = 0;
    const analyze = (raw: Parameters<typeof glide>[0]): TakeResult => {
      const g = glide(raw);
      if (g) span = Math.max(span, g.span);
      return glideVerdict(g);
    };
    return takeRunner({
      live, target: null, tol: p.tol,
      takes: [
        { head: 'Pe „ng” sau cu buzele vibrând: urcă încet din zona de vorbire, apoi coboară.', hint: 'Încet și fără efort. Apasă „Gata” când ai coborât.', max: 10, quiet: 0.8, analyze },
        { head: 'Pe „u”: aceeași alunecare, un pic mai sus decât prima dată.', hint: 'Prin locul unde sare vocea treci mai încet și mai piano.', max: 10, quiet: 0.8, analyze },
      ],
      onDone: (rs) => {
        const score = scoreOf(rs);
        logSession(p, { at: Date.now(), kind: 'sirena', score, stats: { span } });
        saveVoice(p);
        recordBest(c.state, 'voce/sirena', score);
        finish([sumCard('Rezumat', [`${rs.filter((r) => r?.ok).length} din ${rs.length} alunecări legate.`, span ? `Cea mai largă: ${span} semitonuri.` : 'Nu am prins o alunecare întreagă.', 'Sirena e și încălzire: fă două, trei înainte de vocalize.'])]);
      },
    });
  });
}

function vStaccato(c: VoceCtx): () => void {
  return page(c, 'Atacul curat', 'Cinci note scurte pe aceeași înălțime. Aplicația numără notele și arată dacă toate cad în același loc.', (live, p, finish) => {
    const target = mid(p);
    const analyze = (raw: Parameters<typeof shortNotes>[0]): TakeResult => staccatoVerdict(shortNotes(raw, target), p.tol);
    return takeRunner({
      live, target, tol: p.tol,
      takes: [
        { head: 'Pe „ha”: cinci note scurte, cu o clipă de liniște între ele.', hint: 'Impulsul vine din abdomen. Gâtul rămâne liber.', max: 7, quiet: 1.2, analyze },
        { head: 'Pe „a”, fără h: aceleași cinci note, pornite direct.', hint: 'Gândește nota înainte de fiecare atac, apoi pornește fix pe ea.', max: 7, quiet: 1.2, analyze },
      ],
      onDone: (rs) => {
        const score = scoreOf(rs);
        logSession(p, { at: Date.now(), kind: 'staccato', score });
        saveVoice(p);
        recordBest(c.state, 'voce/staccato', score);
        finish([sumCard('Rezumat', [`${rs.filter((r) => r?.ok).length} din ${rs.length} serii cu atac curat.`, 'Dacă simți zgârietură la atac, oprește și revino la „ha” moale.'])]);
      },
    });
  });
}

function vSuflu(c: VoceCtx): () => void {
  return page(c, 'Suflul lung', 'O singură notă comodă, ținută cât e plăcut. Aplicația măsoară câte secunde ții, dacă volumul scade și dacă nota se mută.', (live, p, finish) => {
    const target = mid(p);
    const past = p.sessions.filter((s) => s.kind === 'suflu' && s.stats?.sec).map((s) => s.stats!.sec as number);
    const best = past.length ? Math.max(...past) : null;
    let top = 0;
    const analyze = (raw: Parameters<typeof breath>[0]): TakeResult => {
      const b = breath(raw, target);
      if (b) top = Math.max(top, b.sec);
      return breathVerdict(b, best);
    };
    return takeRunner({
      live, target, tol: p.tol,
      takes: [
        { head: 'Ia aer liniștit și ține nota la volum mediu, cât e comod.', hint: 'Te oprești cât nota mai e frumoasă, nu când nu mai ai aer.', max: 40, quiet: 0.6, analyze },
        { head: 'Încă o dată, cu aerul împărțit egal de la început.', hint: 'Primele secunde sunt cele în care se pierde aerul. Pornește economic.', max: 40, quiet: 0.6, analyze },
      ],
      onDone: (rs) => {
        const score = scoreOf(rs);
        logSession(p, { at: Date.now(), kind: 'suflu', score, stats: top ? { sec: top } : undefined });
        saveVoice(p);
        recordBest(c.state, 'voce/suflu', score);
        finish([sumCard('Rezumat', [top ? `Cea mai lungă notă azi: ${dec(top)} secunde.` : 'Nu am prins o notă destul de lungă.', best !== null ? `Cel mai bun timp de până acum: ${dec(best)} s.` : 'De data viitoare îți arăt și cel mai bun timp al tău.', 'Durata crește cu aer egal, nu cu forță. Două încercări pe zi ajung.'])]);
      },
    });
  });
}

export function renderVoce(c: VoceCtx, parts: string[]): () => void {
  const r = parts[0] ?? '';
  if (r === 'nota') return vNota(c);
  if (r === 'vocaliza') return vVocaliza(c);
  if (r === 'agilitate') return vVocaliza(c, true);
  if (r === 'messa') return vMessa(c);
  if (r === 'ambitus') return vAmbitus(c);
  if (r === 'plasare') return vPlasare(c);
  if (r === 'vibrato') return vVibrato(c);
  if (r === 'sirena') return vSirena(c);
  if (r === 'staccato') return vStaccato(c);
  if (r === 'suflu') return vSuflu(c);
  if (r === 'incalzire') return warmScreen(c, { healthNote, checkIn, next: nextUp });
  return hub(c);
}
