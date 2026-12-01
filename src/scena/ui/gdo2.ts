// Uneltele din al doilea val de exerciții din carte: cele trei feluri de a imagina, linia neîntreruptă (microfon),
// supratema și bucățile care o servesc, mercurul prin braț, vocalele egale (microfon) și harta dozării.
import { h } from '../../ui/dom.ts';
import { Live } from '../../voce/live.ts';
import { median } from '../../voce/analysis.ts';
import type { DoKind } from '../guided.ts';
import {
  FLOW_SEC, JOINTS, LENS, VOWELS, centi, continuity, doseVerdict, flowAt, flowVerdict, lensNote, lineVerdict, serveVerdict,
  superCheck, superText, vowelRows, vowelVerdict,
} from '../gcheck2.ts';
import type { LineFrame, LineStats, VowelRow, VowelTake } from '../gcheck2.ts';
import { haptic, replay, toast } from './fx.ts';
import { cls } from './kit.ts';
import { seg } from './modes.ts';

export const DO2: readonly DoKind[] = ['lens', 'line-a', 'line-b', 'super', 'serve', 'flow', 'vowels', 'dose'];

interface Ses {
  gid: string;
  data: Partial<Record<DoKind, unknown>>;
}
type Past = <T>(gid: string, k: DoKind) => T[];

interface Lens { pick?: number; act?: string }
interface Serve { verbs: string[]; ok: (boolean | null)[] }
interface Flow { passes: number; breaks: number }

const micError = (e: unknown): string => `Nu pot porni microfonul: ${(e as Error).message}. Poți face pasul și fără măsurătoare.`;

/** Fraza desenată: bucăți pline unde a fost sunet, goluri unde s-a oprit. */
function strip(fr: LineFrame[]): HTMLElement {
  const first = fr.findIndex((f) => f.on);
  let last = fr.length - 1;
  while (last > first && !fr[last].on) last--;
  const runs: { on: boolean; d: number }[] = [];
  for (let i = Math.max(1, first + 1); first >= 0 && i <= last; i++) {
    const d = Math.min(0.3, Math.max(0, fr[i].t - fr[i - 1].t));
    const r = runs.at(-1);
    if (r && r.on === fr[i - 1].on) r.d += d;
    else runs.push({ on: fr[i - 1].on, d });
  }
  return h('div', { class: 'g-line' }, runs.filter((r) => r.d > 0.02).map((r) => h('i', { class: cls(r.on && 'on'), style: `flex-grow:${r.d.toFixed(2)}` })));
}

const lineText = (s: LineStats): string => `sunet ${s.pct}% din timp · ${s.gaps === 0 ? 'nicio oprire' : s.gaps === 1 ? 'o oprire' : `${s.gaps} opriri`} · ${s.sec} s`;

/** Verbele bucăților din exercițiul „Bucăți și sarcini”, dacă l-ai făcut. */
const pieces = (past: Past): string[] => (past<string[]>('bucati', 'verbs').at(-1) ?? []).map((v) => v.trim()).filter(Boolean);

export function book2(kind: DoKind, ses: Ses, box: HTMLElement, note: HTMLElement, title: (t: string) => HTMLElement, past: Past): () => void {
  const d = ses.data;
  let stop = (): void => undefined;

  if (kind === 'lens') {
    const v: Lens = { ...((d.lens as Lens | undefined) ?? {}) };
    const tally = past<Lens>(ses.gid, 'lens').filter((x) => typeof x.pick === 'number');
    const input = h('input', { class: 'g-input', placeholder: 'de exemplu: am deschis fereastra', value: v.act ?? '' });
    input.addEventListener('input', () => {
      v.act = input.value;
      d.lens = { ...v };
    });
    const pick = seg([...LENS], v.pick ?? -1, (i) => {
      v.pick = i;
      d.lens = { ...v };
      note.textContent = lensNote(i);
      replay(note, 'pop');
      haptic(i === 2 ? [20, 30, 20] : 12);
    });
    pick.classList.add('g-ladder');
    note.textContent = typeof v.pick === 'number' ? lensNote(v.pick)
      : tally.length ? `Până acum ai ajuns înăuntru de ${tally.filter((x) => x.pick === 2).length} din ${tally.length} ori.` : '';
    box.append(title('În care fel ai simțit că poți face ceva?'), pick, h('label', { class: 'g-field' }, h('span', {}, 'Ce ai făcut acolo?'), input), note);
  } else if (kind === 'line-a' || kind === 'line-b') {
    const legato = kind === 'line-b';
    const live = new Live();
    let on = false;
    const out = h('div', { class: 'g-lines' });
    const dot = h('i', { class: 'g-mic' });
    const paint = () => {
      const a = d['line-a'] as (LineStats & { fr?: LineFrame[] }) | undefined;
      const b = d['line-b'] as (LineStats & { fr?: LineFrame[] }) | undefined;
      const row = (label: string, s: (LineStats & { fr?: LineFrame[] }) | undefined): HTMLElement[] => (s
        ? [h('div', { class: 'g-line-row' }, h('span', {}, label), s.fr ? strip(s.fr) : h('div', { class: 'g-line' }), h('small', {}, lineText(s)))]
        : []);
      out.replaceChildren(...row('Separat', a), ...(legato ? row('Legat', b) : []));
      if (legato && b) {
        const v = lineVerdict(a ?? null, b);
        note.textContent = v.text;
        note.classList.toggle('ok', v.ok);
        replay(note, 'pop');
      } else if (!legato && a) {
        note.textContent = a.gaps === 0 ? 'Nu am prins nicio oprire. Lasă o pauză clară după fiecare notă, ca să ai cu ce compara.' : `Am numărat ${a.gaps} ${a.gaps === 1 ? 'oprire' : 'opriri'}. Așa sună notele puse una după alta.`;
      }
    };
    const finish = () => {
      live.stop();
      on = false;
      dot.classList.remove('on');
      btn.textContent = '● Cântă din nou';
      btn.classList.remove('primary');
      const fr = live.raw.map((r) => ({ t: r.t, on: r.midi !== null }));
      const st = continuity(fr);
      if (!st) {
        note.textContent = lineVerdict(null, null).text;
        return;
      }
      // cadrele se țin doar în sesiune, pentru desen; în istoric rămân cifrele
      d[kind] = Object.defineProperty({ ...st }, 'fr', { value: fr, enumerable: false });
      haptic(20);
      paint();
    };
    const btn = h('button', { class: 'btn big g-tap', onclick: async () => {
      if (on) {
        finish();
        return;
      }
      try {
        live.raw = [];
        live.listener = (r) => dot.classList.toggle('on', r.midi !== null);
        await live.start();
        on = true;
        btn.textContent = '■ Gata';
        btn.classList.add('primary');
        note.classList.remove('ok');
        note.textContent = legato ? 'Ascult… cântă notele legat, apoi apasă Gata.' : 'Ascult… cântă notele separat, apoi apasă Gata.';
      } catch (e) {
        note.textContent = micError(e);
      }
    } }, '● Pornește și cântă');
    stop = () => {
      if (on) live.stop();
      on = false;
    };
    box.append(title(legato ? 'Aceleași note, legat:' : 'Cinci note, separat:'), h('div', { class: 'g-row2' }, dot, btn), out, note);
    paint();
  } else if (kind === 'super') {
    const prev = past<string>(ses.gid, 'super').filter((x) => x.trim()).at(-1);
    if (d.super === undefined && prev) d.super = prev;
    const input = h('input', { class: 'g-input', placeholder: 'vreau să…', value: (d.super as string | undefined) ?? '' });
    const check = () => {
      d.super = input.value;
      const c = superCheck(input.value);
      input.classList.toggle('bad', c.kind === 'state');
      note.classList.toggle('ok', c.kind === 'ok');
      note.textContent = c.kind === 'state'
        ? `„${c.word}” e o stare, iar o stare nu se poate juca. Ce faci ca să ajungi acolo? De exemplu: vreau să-l recâștig.`
        : c.kind === 'ok' ? 'E o acțiune: o poți face cuiva. La pasul următor verifici dacă ține toată aria.' : prev ? '' : 'Un verb pe care îl faci cuiva: conving, opresc, cuceresc, iert, mă despart.';
    };
    input.addEventListener('input', check);
    check();
    box.append(title('Supratema ariei tale:'), input, note);
  } else if (kind === 'serve') {
    const sup = superText((d.super as string | undefined) ?? '');
    const fromBuc = pieces(past);
    const v: Serve = (d.serve as Serve | undefined) ?? { verbs: fromBuc.length >= 2 ? fromBuc.slice(0, 5) : ['', '', ''], ok: [] };
    const paint = () => {
      d.serve = { verbs: [...v.verbs], ok: v.verbs.map((_, k) => v.ok[k] ?? null) };
      note.textContent = serveVerdict(v.verbs.map((_, k) => v.ok[k] ?? null));
    };
    const rows = v.verbs.map((verb, k) => {
      const input = h('input', { class: 'g-input', placeholder: 'vreau să…', value: verb });
      input.addEventListener('input', () => {
        v.verbs[k] = input.value;
        paint();
      });
      const pick = seg(['→ Duce', '✕ Nu duce'], v.ok[k] === true ? 0 : v.ok[k] === false ? 1 : -1, (i) => {
        v.ok[k] = i === 0;
        haptic(10);
        paint();
        replay(note, 'pop');
      });
      return h('div', { class: 'g-serve' }, h('label', { class: 'g-field' }, h('span', {}, `Bucata ${k + 1}`), input), pick);
    });
    box.append(
      title('Bucățile ariei și supratema:'),
      h('p', { class: 'g-super' }, sup ? `Supratema: ${sup}` : 'Scrie întâi supratema, la pasul 2.'),
      ...(fromBuc.length >= 2 ? [h('p', { class: 'g-do-note small' }, 'Verbele vin din „Bucăți și sarcini pe aria ta”. Le poți schimba.')] : []),
      ...rows, note);
    paint();
  } else if (kind === 'flow') {
    const last = past<Flow>(ses.gid, 'flow').at(-1);
    let breaks = (d.flow as Flow | undefined)?.breaks ?? 0;
    let passes = (d.flow as Flow | undefined)?.passes ?? 0;
    let timer = 0;
    let t0 = 0;
    const ball = h('i', { class: 'g-flow-ball' });
    const joints = JOINTS.map((j) => h('span', {}, j));
    const count = h('small', { class: 'g-flow-n' });
    const paintCount = () => { count.textContent = `Treceri: ${passes} · Întreruperi: ${breaks}`; };
    const halt = () => {
      if (!timer) return;
      clearInterval(timer);
      timer = 0;
      go.textContent = '▶ Pornește din nou';
      go.classList.remove('primary');
      d.flow = { passes, breaks };
      note.textContent = flowVerdict(passes, breaks, last);
      replay(note, 'pop');
    };
    const go = h('button', { class: 'btn big g-tap', onclick: () => {
      if (timer) {
        halt();
        return;
      }
      passes = 0;
      breaks = 0;
      paintCount();
      t0 = performance.now();
      go.textContent = '■ Oprește';
      go.classList.add('primary');
      note.textContent = `Un drum ține ${FLOW_SEC} secunde. Brațul urmează picătura.`;
      timer = window.setInterval(() => {
        const f = flowAt((performance.now() - t0) / 1000);
        ball.style.left = `${(f.pos * 100).toFixed(1)}%`;
        joints.forEach((j, k) => j.classList.toggle('on', k === f.joint));
        if (f.passes !== passes) {
          passes = f.passes;
          paintCount();
          haptic(10);
          if (passes >= 6) {
            toast('Șase treceri ✓', 'ok');
            halt();
          }
        }
      }, 50);
    } }, '▶ Pornește mercurul');
    const cut = h('button', { class: 'btn g-tap', onclick: () => {
      if (!timer) return;
      breaks++;
      paintCount();
      haptic(12);
    } }, '✂ S-a rupt');
    stop = () => {
      if (timer) clearInterval(timer);
      timer = 0;
    };
    paintCount();
    if (last) note.textContent = `Data trecută: ${last.passes} treceri, ${last.breaks} întreruperi.`;
    box.append(title('Urmărește picătura cu brațul:'), h('div', { class: 'g-flow' }, h('div', { class: 'g-flow-track' }, ball), h('div', { class: 'g-flow-joints' }, joints)),
      count, h('div', { class: 'g-row2' }, go, cut), note);
  } else if (kind === 'vowels') {
    const WIN = 2.6;
    const TRIM = 0.5;
    const live = new Live();
    let on = false;
    let t0 = -1;
    const big = h('b', { class: 'g-vowel' }, VOWELS[0]);
    const bar = h('i', {});
    const table = h('div', { class: 'g-vtable' });
    const paintTable = (rows: VowelRow[]) => {
      const v = vowelVerdict(rows);
      table.replaceChildren(...rows.map((r) => {
        const bad = r.cents !== null && r.db !== null && (Math.abs(r.cents) > 15 || r.db < -4);
        return h('div', { class: cls('g-vrow', bad && 'bad', r.cents === null && 'miss') },
          h('b', {}, r.v),
          h('span', {}, r.cents === null ? 'neauzită' : `${r.cents > 0 ? '+' : r.cents < 0 ? '−' : ''}${centi(Math.abs(r.cents))}`),
          h('span', {}, r.db === null ? '' : `${r.db > 0 ? '+' : r.db < 0 ? '−' : ''}${Math.abs(Math.round(r.db))} dB`));
      }));
      note.replaceChildren(...v.lines.map((l) => h('span', { class: 'g-vline' }, l)));
      note.classList.toggle('ok', v.ok);
      replay(note, 'pop');
    };
    const finish = () => {
      live.stop();
      on = false;
      btn.textContent = '● Încă o dată';
      btn.classList.remove('primary');
      big.textContent = '✓';
      bar.style.width = '100%';
      const takes: VowelTake[] = VOWELS.map((v, k) => {
        const fr = live.raw.filter((r) => r.midi !== null && r.t >= t0 + k * WIN + TRIM && r.t <= t0 + (k + 1) * WIN - 0.2);
        if (fr.length < 12) return { v, midi: null, db: null };
        return { v, midi: median(fr.map((r) => r.midi as number)), db: fr.reduce((a, r) => a + r.db, 0) / fr.length };
      });
      const rows = vowelRows(takes);
      d.vowels = rows;
      haptic(20);
      paintTable(rows);
    };
    const btn = h('button', { class: 'btn big g-tap', onclick: async () => {
      if (on) {
        finish();
        return;
      }
      try {
        live.raw = [];
        t0 = -1;
        let shown = -1;
        live.listener = (r) => {
          if (t0 < 0) t0 = r.t;
          const e = r.t - t0;
          const k = Math.floor(e / WIN);
          if (k >= VOWELS.length) {
            if (on) finish();
            return;
          }
          if (k !== shown) {
            shown = k;
            big.textContent = VOWELS[k];
            replay(big, 'pop');
            haptic(15);
          }
          bar.style.width = `${Math.round((e / (VOWELS.length * WIN)) * 100)}%`;
        };
        await live.start();
        on = true;
        btn.textContent = '■ Oprește';
        btn.classList.add('primary');
        note.classList.remove('ok');
        note.textContent = 'Aceeași notă, fără pauză între vocale. Schimbă vocala când se schimbă litera.';
      } catch (e) {
        note.textContent = micError(e);
      }
    } }, '● Pornește și cântă');
    stop = () => {
      if (on) live.stop();
      on = false;
    };
    const prev = d.vowels as VowelRow[] | undefined;
    box.append(title('Aceeași notă pe cinci vocale:'), h('div', { class: 'g-vowel-box' }, big, h('div', { class: 'g-vbar' }, bar)), btn, table, note);
    if (prev) paintTable(prev);
    else {
      const lastWorst = past<VowelRow[]>(ses.gid, 'vowels').at(-1);
      const v = lastWorst ? vowelVerdict(lastWorst) : null;
      if (v) note.textContent = `Data trecută: ${v.lines[0]}`;
    }
  } else if (kind === 'dose') {
    const names = pieces(past);
    let levels: number[] = (d.dose as number[] | undefined) ?? Array.from({ length: Math.max(3, Math.min(5, names.length || 4)) }, () => 0);
    const body = h('div', {});
    const paint = () => {
      d.dose = [...levels];
      const v = doseVerdict(levels);
      const peak = Math.max(...levels);
      body.replaceChildren(
        h('div', { class: 'g-dose' }, levels.map((l, k) => h('i', { class: cls(l > 0 && l === peak && v.kind !== 'todo' && 'peak'), style: `height:${8 + l * 17}%` }, h('small', {}, String(k + 1))))),
        ...levels.map((l, k) => h('div', { class: 'g-dose-row' }, h('span', {}, names[k] ? `${k + 1}. ${names[k]}` : `Bucata ${k + 1}`),
          seg(['1', '2', '3', '4', '5'], l - 1, (i) => {
            levels[k] = i + 1;
            haptic(8);
            paint();
          }))),
        h('div', { class: 'g-row2' },
          h('button', { class: 'btn small', disabled: levels.length >= 6, onclick: () => { levels = [...levels, 0]; paint(); } }, '＋ bucată'),
          h('button', { class: 'btn small', disabled: levels.length <= 2, onclick: () => { levels = levels.slice(0, -1); paint(); } }, '− bucată')));
      note.textContent = v.text;
      note.classList.toggle('ok', v.kind === 'good');
    };
    paint();
    box.append(title('Cât dai în fiecare bucată, de la 1 la 5:'), body, note);
  }
  return () => stop();
}

/** Ce ai măsurat cu uneltele din valul 2, pentru ecranul de final. */
export function summary2(d: Partial<Record<DoKind, unknown>>): string[] {
  const out: string[] = [];
  const lens = d.lens as Lens | undefined;
  if (typeof lens?.pick === 'number') out.push(`Imaginația: ${LENS[lens.pick].toLowerCase()}${lens.act?.trim() ? `. Ai făcut: ${lens.act.trim()}` : ''}.`);
  const a = d['line-a'] as LineStats | undefined;
  const b = d['line-b'] as LineStats | undefined;
  if (b) out.push(`Linia: ${lineVerdict(a ?? null, b).text}`);
  const sup = superText((d.super as string | undefined) ?? '');
  if (sup && superCheck(sup).kind === 'ok') out.push(`Supratema: ${sup}.`);
  const serve = d.serve as Serve | undefined;
  if (serve && serve.ok.length && serve.ok.every((x) => x !== null)) out.push(serveVerdict(serve.ok));
  const flow = d.flow as Flow | undefined;
  if (flow && flow.passes >= 2) out.push(`Mercurul: ${flow.passes} treceri, ${flow.breaks} ${flow.breaks === 1 ? 'întrerupere' : 'întreruperi'}.`);
  const vow = d.vowels as VowelRow[] | undefined;
  if (vow) out.push(...vowelVerdict(vow).lines.map((l) => `Vocale: ${l}`));
  const dose = d.dose as number[] | undefined;
  if (dose && dose.every(Boolean)) out.push(`Harta ariei (${dose.join(' · ')}): ${doseVerdict(dose).text}`);
  return out;
}
