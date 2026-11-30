// Profilul de auz: nivelul, repetiția spațiată pe fiecare element, confuziile și istoricul. Separat de restul stării.
import { freshEar } from './core.ts';
import type { EarProfile, EarSession } from './core.ts';

export const EAR_KEY = 'solfegius.auz.v1';

export function loadEar(): EarProfile {
  try {
    const raw = localStorage.getItem(EAR_KEY);
    if (!raw) return freshEar();
    return { ...freshEar(), ...(JSON.parse(raw) as Partial<EarProfile>), v: 1 };
  } catch {
    return freshEar();
  }
}

export function saveEar(p: EarProfile): void {
  try {
    localStorage.setItem(EAR_KEY, JSON.stringify(p));
  } catch {
    /* stocare plină */
  }
}

export function logEar(p: EarProfile, s: EarSession): void {
  p.sessions = [...p.sessions, s].slice(-200);
}
