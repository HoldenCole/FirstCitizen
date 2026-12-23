// All the events of chance, file by file. A file is one kind of man or matter: each life draws some of the sets of each file
// (engine/fortuna.ts), so that a soldier's sets and a senator's are both there whichever he becomes.
import type { Fors } from './types';
import { COMMON } from './common';
import { DOMUS } from './domus';
import { PECUNIA } from './pecunia';
import { SENATOR } from './senator';
import { URBS } from './urbs';
import { DUX, RIPA, SOLDIER } from './soldier';
import { LIBERTUS, MUNICEPS, POOR, SOCIUS } from './poor';
import { EXILE, PROVINCE, STUDENT, VIATOR } from './abroad';
import { AULA, THRONE } from './throne';
import { PUER, WARD } from './ward';
import { CAESARS, CRISIS, EMPIRE, HANNIBAL, LATE_REPUBLIC } from './ages';

export const FILES: Record<string, Fors[]> = {
  common: COMMON,
  senator: SENATOR,
  pecunia: PECUNIA,
  domus: DOMUS,
  urbs: URBS,
  soldier: SOLDIER, ripa: RIPA, dux: DUX, poor: POOR, libertus: LIBERTUS, socius: SOCIUS, municeps: MUNICEPS, province: PROVINCE, exile: EXILE, student: STUDENT,
  viator: VIATOR, throne: THRONE, aula: AULA, ward: WARD, puer: PUER, hannibal: HANNIBAL, republic: LATE_REPUBLIC, caesars: CAESARS, crisis: CRISIS, empire: EMPIRE,
};
export const FORTUNA: Fors[] = Object.values(FILES).flat();
export const FORS: Record<string, Fors> = Object.fromEntries(FORTUNA.map((f) => [f.id, f]));
