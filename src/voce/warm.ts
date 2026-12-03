// Încălzirea vocală ghidată: fiecare pas e rostit, are „la ce ajută”, apoi îl faci cu cercul de respirație,
// cu tiparul cântat de pian sau cu microfonul. Refolosește exercițiile antrenorului (vocaliza, nota ținută, sirena).
import { h } from '../ui/dom.ts';
import { markPracticed, recordBest } from '../ui/store.ts';
import { audioCtx, newVoice, tone } from '../audio/audio.ts';
import { blip, haptic, toast } from '../scena/ui/fx.ts';
import { seg } from '../scena/ui/modes.ts';
import { hasClip, recordedVoice, roVoice, setVoice, speak, voiceOn, warmVoices } from '../scena/ui/voice.ts';
import { midiName, slots } from './analysis.ts';
import { WARM_BASES, WARM_DONE, WARM_SAYS, breathPhase, glideLines, sung, warmBase, warmHold, warmMinutes, warmRoots, warmSteps, warmSummary, warmTol } from './incalzire.ts';
import type { WarmMode, WarmResult, WarmStep } from './incalzire.ts';
import type { VoceCtx } from './index.ts';
import { Live } from './live.ts';
import { noteRunner, scaleRunner } from './run.ts';
import type { Runner } from './run.ts';
import { addLoad, loadVoice, logSession, saveVoice, todayHealth } from './store.ts';
import type { Health, VoiceProfile } from './store.ts';
import { takeRunner } from './tech.ts';
import { glide } from './tehnici.ts';

export interface WarmDeps {
  healthNote(hl: Health | null): HTMLElement | null;
  checkIn(p: VoiceProfile, again: () => void): HTMLElement;
  /** următorul exercițiu din antrenamentul de azi */
  next(p: VoiceProfile): { href: string; label: string } | null;
}

const NEXT = 'Pasul următor ›';
const btn = (label: string, on: () => void, cls = 'btn'): HTMLButtonElement => h('button', { class: cls, onclick: on }, label);
const back = (): HTMLElement => h('a', { href: '#/voce', class: 'back' }, '← Vocea');
const secLabel = (s: number): string => (s >= 60 ? `${Math.round(s / 60)} min` : `${s} s`);
/** Ghidul vorbește cu vocea înregistrată sau cu vocea în română a telefonului. Fără niciuna tace: o voce străină ar citi greșit. */
const guide = (text: string, done: () => void): (() => void) => {
  if (hasClip(text) || roVoice()) return speak(text, done);
  const t = window.setTimeout(done, 0);
  return () => clearTimeout(t);
};

export function warmScreen(c: VoceCtx, deps: WarmDeps): () => void {
  const live = new Live();
  let p = loadVoice();
  let mode: WarmMode = todayHealth(p) === 'obosita' ? 'scurta' : 'completa';
  let steps: WarmStep[] = [];
  let res: Record<string, WarmResult | undefined> = {};
  let run: Runner | null = null;
  let stopSay: () => void = () => undefined;
  let timers: number[] = [];
  let gone = false;

  const zone = () => (p.range ? { workLow: p.range.workLow, workHigh: p.range.workHigh } : null);
  const base = () => warmBase(zone(), p.warm.base, p.warm.shift);
  const stopMic = () => {
    const sec = live.stop();
    if (sec > 0) {
      const q = loadVoice();
      addLoad(q, sec);
      p.load = q.load;
      saveVoice({ ...q, warm: p.warm });
    }
  };
  /** Oprește tot ce ține de pasul curent: vocea ghidului, cronometrele, exercițiul. */
  const clear = () => {
    stopSay();
    stopSay = () => undefined;
    timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
    timers = [];
    run?.stop();
    run = null;
    live.listener = () => undefined;
  };
  const later = (ms: number, f: () => void) => { timers.push(window.setTimeout(() => { if (!gone) f(); }, ms)); };

  // ---------- Intrarea ----------
  const intro = () => {
    clear();
    p = loadVoice();
    const hl = todayHealth(p);
    if (hl === 'raguseala') {
      c.app.replaceChildren(back(), h('h1', { class: 'ex-title' }, 'Încălzire ghidată'), deps.healthNote(hl) as HTMLElement);
      return;
    }
    if (hl === null) {
      c.app.replaceChildren(back(), h('h1', { class: 'ex-title' }, 'Încălzire ghidată'), deps.checkIn(p, intro));
      return;
    }
    const list = h('ol', { class: 'wu-list' });
    const total = h('p', { class: 'muted small' });
    const paintList = () => {
      const st = warmSteps(mode);
      list.replaceChildren(...st.map((s) => h('li', {}, h('strong', {}, s.title), h('small', { class: 'muted' }, ` · ${secLabel(s.sec)}${sung(s) ? '' : ' · fără voce'}`))));
      total.textContent = `${st.length} pași, în jur de ${warmMinutes(st)} minute. Poți sări orice pas.`;
    };
    const start = btn('▶ Începe încălzirea', () => {
      steps = warmSteps(mode);
      res = {};
      audioCtx();
      void warmVoices();
      go(0);
    }, 'btn primary big block');
    const ready = () => { start.disabled = base() === null; };
    const voiceBtn = btn('', () => { setVoice(!voiceOn()); paintVoice(); });
    const voiceNote = h('small', { class: 'muted' });
    const paintVoice = () => {
      voiceBtn.textContent = voiceOn() ? '🔊 Ghidul vocal: pornit' : '🔇 Ghidul vocal: oprit';
      voiceNote.textContent = WARM_SAYS.every(hasClip) ? `Vocea: ${recordedVoice()}.` : roVoice() ? 'Vocea în română a telefonului.' : 'Telefonul nu are voce în română: pașii rămân scriși, iar pianul și metronomul se aud.';
    };
    paintList();
    paintVoice();
    void warmVoices().then(() => { if (!gone) paintVoice(); });
    ready();
    c.app.replaceChildren(...[
      back(),
      h('h1', { class: 'ex-title' }, 'Încălzire ghidată'),
      h('p', { class: 'vc-why' }, 'Un ghid îți spune fiecare pas, pianul îți dă tiparul, iar microfonul îți arată dacă vocea răspunde. De la corp și aer, prin sunete cu gura aproape închisă, până la vocala deschisă.'),
      deps.healthNote(hl),
      seg(['Scurtă', 'Completă'], mode === 'scurta' ? 0 : 1, (i) => { mode = i === 0 ? 'scurta' : 'completa'; paintList(); }),
      list,
      total,
      p.range ? null : h('div', { class: 'wu-base' },
        h('p', {}, 'Nu ți-am măsurat încă ambitusul. De unde pornesc tiparele?'),
        seg(WARM_BASES.map((b) => `${b.label} · ${midiName(b.base)}`), WARM_BASES.findIndex((b) => b.base === p.warm.base), (i) => {
          p.warm = { base: WARM_BASES[i].base, shift: 0 };
          saveVoice(p);
          ready();
        }),
        h('p', { class: 'muted small' }, 'Poți muta tonica în timpul pașilor. ', h('a', { class: 'link', href: '#/voce/ambitus' }, 'Sau măsoară ambitusul, 2 minute ›'))),
      h('div', { class: 'wu-voice' }, voiceBtn, voiceNote),
      start,
      h('p', { class: 'vc-safe small' }, 'Totul la volum mic sau mediu. Dacă zgârie sau doare, te oprești. Telefonul la 30–50 cm.'),
    ].filter((x): x is HTMLElement => !!x));
  };

  // ---------- Un pas ----------
  const go = (i: number) => {
    clear();
    if (gone) return;
    if (i >= steps.length) {
      summary();
      return;
    }
    const s = steps[i];
    const box = h('div', { class: 'wu-do' });
    const nextBtn = btn('Sari peste ›', () => go(i + 1), 'btn wu-skip');
    /** Butonul de jos sare pasul sau restul lui. Când pasul cântat e complet, exercițiul are propriul buton „Pasul următor”. */
    const mark = (r: WarmResult) => {
      res[s.id] = r;
      nextBtn.textContent = r.state === 'done' ? NEXT : 'Sari restul pasului ›';
      nextBtn.hidden = r.state === 'done' && sung(s);
    };
    // orice atingere în exercițiu oprește ghidul, ca microfonul să nu-l audă pe el
    box.addEventListener('click', () => { stopSay(); stopSay = () => undefined; }, true);

    let afterSay: () => void = () => undefined;
    if (s.kind === 'timer') afterSay = timerStep(s, box, mark, () => go(i + 1));
    else if (s.kind === 'breath') afterSay = breathStep(s, box, mark, () => go(i + 1));
    else if (s.kind === 'glide') glideStep(s, box, mark, () => go(i + 1));
    else if (s.kind === 'pattern') afterSay = patternStep(s, box, mark, () => go(i + 1));
    else holdStep(box, mark, () => go(i + 1));

    // exercițiul fără voce pornește o singură dată: după instrucțiune, chiar dacă o mai asculți o dată
    let fired = false;
    const fire = () => {
      if (fired || gone || steps[i] !== s) return;
      fired = true;
      afterSay();
    };
    const sayAgain = () => { stopSay(); stopSay = guide(s.say, fire); };
    c.app.replaceChildren(
      back(),
      h('div', { class: 'wu-dots', 'aria-label': `Pasul ${i + 1} din ${steps.length}` }, steps.map((_, k) => h('i', { class: k < i ? 'done' : k === i ? 'now' : '' }))),
      h('p', { class: 'eyebrow' }, `Pasul ${i + 1} din ${steps.length}${s.sound ? ` · pe ${s.sound}` : ''}`),
      h('h1', { class: 'ex-title' }, s.title),
      h('div', { class: 'wu-say' }, h('p', {}, s.say), btn('🔁 Mai spune o dată', sayAgain, 'btn wu-again')),
      h('p', { class: 'wu-why' }, h('b', {}, 'La ce ajută: '), s.why),
      h('p', { class: 'muted small' }, s.how),
      box,
      h('div', { class: 'vc-row' }, nextBtn));
    window.scrollTo(0, 0);
    stopSay = guide(s.say, fire);
  };

  /** Pas fără voce, pe timp. Pornește după ce ghidul a terminat de vorbit și trece singur mai departe. */
  const timerStep = (s: WarmStep, box: HTMLElement, mark: (r: WarmResult) => void, next: () => void): (() => void) => {
    const num = h('b', { class: 'wu-count' }, String(s.sec));
    const note = h('small', { class: 'muted' }, 'Pornește după ce se termină instrucțiunea.');
    box.append(h('div', { class: 'wu-timer' }, num, note));
    return () => {
      const t0 = performance.now();
      note.textContent = 'secunde';
      timers.push(window.setInterval(() => {
        const left = s.sec - (performance.now() - t0) / 1000;
        num.textContent = String(Math.max(0, Math.ceil(left)));
        if (left <= s.sec / 2 && res[s.id]?.state !== 'done') mark({ state: 'partial' });
        if (left <= 0) {
          timers.forEach((t) => clearInterval(t));
          mark({ state: 'done' });
          blip(660, 0.12);
          haptic([20, 60, 20]);
          later(1200, next);
        }
      }, 200));
    };
  };

  const breathStep = (s: WarmStep, box: HTMLElement, mark: (r: WarmResult) => void, next: () => void): (() => void) => {
    const IN = s.inSec ?? 4;
    const OUT = s.outSec ?? 8;
    const cycles = Math.max(1, Math.round(s.sec / (IN + OUT)));
    const ball = h('div', { class: 'g-pacer-ball' });
    const word = h('b', { class: 'g-pacer-word' }, 'pregătește-te');
    const count = h('small', { class: 'muted' }, `0 din ${cycles} respirații`);
    box.append(h('div', { class: 'g-pacer' }, ball, word), count);
    ball.style.transform = 'scale(0.55)';
    return () => {
      const t0 = performance.now();
      let phase = '';
      timers.push(window.setInterval(() => {
        const t = (performance.now() - t0) / 1000;
        const b = breathPhase(t, IN, OUT);
        if (b.done >= cycles) {
          timers.forEach((x) => clearInterval(x));
          word.textContent = 'gata';
          count.textContent = `${cycles} din ${cycles} respirații`;
          mark({ state: 'done' });
          blip(660, 0.12);
          later(1200, next);
          return;
        }
        ball.style.transform = `scale(${(0.55 + 0.45 * b.fill).toFixed(3)})`;
        word.textContent = b.phase === 'in' ? `inspiră ${b.left}` : `sss ${b.left}`;
        count.textContent = `${b.done} din ${cycles} respirații`;
        if (b.phase !== phase) {
          phase = b.phase;
          // un sunet scurt la fiecare schimbare, ca să poți ține ochii închiși
          blip(b.phase === 'in' ? 520 : 390, 0.08);
          haptic(b.phase === 'in' ? 25 : [10, 40, 10]);
          if (b.done >= Math.ceil(cycles / 2) && res[s.id]?.state !== 'done') mark({ state: 'partial' });
        }
      }, 50));
    };
  };

  const glideStep = (s: WarmStep, box: HTMLElement, mark: (r: WarmResult) => void, next: () => void) => {
    let best: WarmResult = { state: 'partial' };
    let n = 0;
    const analyze = (raw: Parameters<typeof glide>[0]) => {
      const g = glide(raw);
      n++;
      if (g && g.span >= (best.span ?? -1)) best = { ...best, low: g.low, high: g.high, span: g.span, gaps: g.gaps };
      mark({ ...best, state: n >= 2 ? 'done' : 'partial' });
      return glideLines(g, s.sound ?? 'acest sunet');
    };
    run = takeRunner({
      live, target: null, tol: warmTol(p.tol), doneLabel: NEXT, onDone: next,
      takes: [
        { head: 'De jos în sus și înapoi, încet.', hint: 'Apasă „Gata” când ai coborât.', max: 12, quiet: 1.2, analyze },
        { head: 'Încă o dată, puțin mai sus.', hint: 'Tot fără efort: dacă se strânge gâtul, ai urcat prea mult.', max: 12, quiet: 1.2, analyze },
      ],
    });
    box.append(run.el);
  };

  /** Tiparul cântat de pian, apoi de tine pe metronom, urcând pe semiton. Tonica se poate muta. */
  const patternStep = (s: WarmStep, box: HTMLElement, mark: (r: WarmResult) => void, next: () => void): (() => void) => {
    const pattern = s.pattern as number[];
    const bpm = s.bpm ?? 72;
    const where = h('b', {});
    let rts: number[] = [];
    let touched = false;
    const build = () => {
      run?.stop();
      const b = base() as number;
      rts = warmRoots(pattern, b, zone());
      where.textContent = `Tonica: ${midiName(rts[0])}`;
      const scores: number[] = [];
      run = scaleRunner({
        live, pattern, roots: rts, bpm, perBeat: 1, tol: () => warmTol(p.tol), doneLabel: NEXT, onDone: next,
        onRep: (sc) => {
          scores.push(sc);
          mark({ state: scores.length >= rts.length ? 'done' : 'partial', score: scores.reduce((a, x) => a + x, 0) / scores.length });
        },
      });
      slot.replaceChildren(run.el);
    };
    const move = (d: number) => {
      touched = true;
      p.warm = { ...p.warm, shift: p.warm.shift + d };
      saveVoice(p);
      build();
    };
    const slot = h('div');
    box.append(h('div', { class: 'wu-move' }, btn('− Mai jos', () => move(-1)), where, btn('Mai sus +', () => move(1))), slot);
    box.addEventListener('click', () => { touched = true; }, true);
    build();
    // după instrucțiune pianul cântă tiparul o dată, dacă n-ai apucat să apeși nimic
    return () => {
      if (touched) return;
      const v = newVoice();
      const t = v.out.context.currentTime + 0.25;
      for (const n of slots(pattern, rts[0], bpm, 1)) tone(n.midi, t + n.start, (n.end - n.start) * 0.92, v.out, 0.2);
    };
  };

  const holdStep = (box: HTMLElement, mark: (r: WarmResult) => void, next: () => void) => {
    const tol = warmTol(p.tol);
    run = noteRunner({
      live, targets: [warmHold(base() as number, zone())], tol: () => tol, sustain: 4, hist: () => p.vib, doneLabel: NEXT, onDone: next,
      onNote: (ok, st) => mark(st ? { state: 'done', center: st.center, steady: ok && Math.abs(st.drift) <= 10 } : { state: 'partial' }),
    });
    box.append(run.el);
  };

  // ---------- Rezumatul ----------
  const summary = () => {
    stopMic();
    const sum = warmSummary(steps, res, p.range);
    const q = loadVoice();
    logSession(q, { at: Date.now(), kind: 'incalzire', score: sum.score });
    saveVoice({ ...q, warm: p.warm });
    p = loadVoice();
    markPracticed(c.state);
    recordBest(c.state, 'voce/incalzire', sum.score);
    c.save();
    const nx = deps.next(p);
    c.app.replaceChildren(...[
      back(),
      h('h1', { class: 'ex-title' }, 'Încălzire ghidată'),
      h('div', { class: `vc-card ${sum.ready ? 'ok' : 'bad'}` }, h('p', { class: 'vc-verdict' }, sum.ready ? `✓ ${sum.title}` : sum.title), h('ul', {}, sum.lines.map((l) => h('li', {}, l)))),
      h('div', { class: 'vc-row' },
        nx ? h('a', { class: 'btn primary', href: nx.href }, `Urmează: ${nx.label} ›`) : h('a', { class: 'btn primary', href: '#/voce' }, 'Înapoi la Vocea'),
        btn('↻ Încă o dată', intro)),
      nx ? h('p', { class: 'small' }, h('a', { class: 'link', href: '#/voce' }, 'Înapoi la Vocea ›')) : null,
    ].filter((x): x is HTMLElement => !!x));
    window.scrollTo(0, 0);
    if (sum.ready) {
      stopSay = guide(WARM_DONE, () => undefined);
      toast('Vocea e caldă', 'ok');
    }
  };

  intro();
  return () => {
    gone = true;
    clear();
    stopMic();
  };
}
