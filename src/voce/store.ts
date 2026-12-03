// Profilul vocal: nivelul, toleranța adaptivă, ambitusul și istoricul. Doar pe dispozitiv (localStorage).
import type { NoteStats, Vibrato } from './analysis.ts';
import { levelOf } from './analysis.ts';

export type Health = 'bine' | 'obosita' | 'raguseala';

export interface Session {
  at: number;
  kind: 'nota' | 'vocaliza' | 'messa' | 'agilitate' | 'ambitus' | 'plasare' | 'vibrato' | 'sirena' | 'staccato' | 'suflu' | 'incalzire';
  /** scor 0..1 */
  score: number;
  /** pe scurt, ce s-a măsurat */
  stats?: Partial<NoteStats> & { rise?: number; fall?: number; rate?: number; extent?: number; span?: number; sec?: number };
}

export interface VoiceProfile {
  v: 1;
  level: number;
  placed: boolean;
  tol: number;
  streak: number;
  /** ambitusul stabil de azi și zona de lucru, în MIDI */
  range: { low: number; high: number; workLow: number; workHigh: number; at: number } | null;
  vib: Vibrato[];
  sessions: Session[];
  /** starea vocii azi: cheia zilei și răspunsul */
  check: { day: string; health: Health } | null;
  /** secunde cu microfonul pornit, pe zi */
  load: { day: string; sec: number };
  /** încălzirea: nota de pornire aleasă (fără ambitus măsurat) și mutarea „mai jos / mai sus”, în semitonuri */
  warm: { base: number | null; shift: number };
}

export const VOICE_KEY = 'solfegius.voce.v1';
export const dayKey = (d = new Date()): string => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export function freshVoice(): VoiceProfile {
  return { v: 1, level: 1, placed: false, tol: 50, streak: 0, range: null, vib: [], sessions: [], check: null, load: { day: dayKey(), sec: 0 }, warm: { base: null, shift: 0 } };
}

export function loadVoice(): VoiceProfile {
  try {
    const raw = localStorage.getItem(VOICE_KEY);
    if (!raw) return freshVoice();
    return { ...freshVoice(), ...(JSON.parse(raw) as Partial<VoiceProfile>), v: 1 };
  } catch {
    return freshVoice();
  }
}

export function saveVoice(p: VoiceProfile): void {
  try {
    localStorage.setItem(VOICE_KEY, JSON.stringify(p));
  } catch {
    /* stocare plină */
  }
}

/** Nivel nou: toleranța pornește de la cea a nivelului. */
export function setLevel(p: VoiceProfile, n: number): void {
  p.level = levelOf(n).n;
  p.tol = levelOf(n).tol;
  p.streak = 0;
}

export function logSession(p: VoiceProfile, s: Session): void {
  p.sessions = [...p.sessions, s].slice(-200);
}

export function addVibrato(p: VoiceProfile, v: Vibrato | null): void {
  if (v) p.vib = [...p.vib, v].slice(-60);
}

/** Câte secunde ai cântat azi în antrenor. */
export function addLoad(p: VoiceProfile, sec: number): number {
  const day = dayKey();
  if (p.load.day !== day) p.load = { day, sec: 0 };
  p.load.sec += sec;
  return p.load.sec;
}

export const todayHealth = (p: VoiceProfile): Health | null => (p.check && p.check.day === dayKey() ? p.check.health : null);

/** Toleranța minimă la un nivel: nu strângi sub ce cere nivelul următor, ca să nu sari etapele. */
export const minTolFor = (level: number): number => (level >= 8 ? 10 : levelOf(level + 1).tol);
