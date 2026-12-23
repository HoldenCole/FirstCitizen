// Where a soldier under the emperors lives, and what his messmates are called (R586). Kept free of event imports, so that
// the first page of a life and the roll of the ranks can ask it.
import type { GameState } from './types';
import { steady } from './intima';

/** The years of the standing forts: from Augustus to the crossing of the Rhine. */
export const FORT_YEARS: [number, number] = [-27, 406];
export const fortAge = (s: GameState): boolean => s.year >= FORT_YEARS[0] && s.year <= FORT_YEARS[1];
/** Under canvas: a war in his province, between spring and autumn. */
export const onCampaign = (s: GameState): boolean => { const p = s.player.soldier?.province; return !!p && s.month >= 3 && s.month <= 8 && s.world.wars.some((w) => w.province === p); };
/** A soldier at home in his fort this month. */
export const inFort = (s: GameState): boolean => !!s.player.soldier && fortAge(s) && !onCampaign(s);
/** He serves in a cohort or a wing, and in no legion. */
export const inCohort = (s: GameState): boolean => s.player.soldier?.unit === 'auxilia' || s.player.soldier?.unit === 'ala';

/** Twenty years, and five more with the veterans; the men of the cohorts serve twenty-five (R586). */
export const FULL_TERM = 25;
export const served = (s: GameState): number => { const e = s.player.soldier?.enlistedYear; return e === undefined ? 0 : s.year - e - (e < 0 && s.year > 0 ? 1 : 0); };
/** Claudius' grant on bronze, from about AD 52: the citizenship for the men of the cohorts who have served their time. */
export const BRONZE_FROM = 52;

// ——— names ———
// A man of the cohorts is called what his mother called him, and what the clerk made of it, and his people. The names are of
// men on record: Spaniards of the horse that Pompeius Strabo made citizens before Asculum (ILS 8888, 89 BC) and of the
// diplomas; Batavians and Tungrians from the tablets of Vindolanda; Thracians, Dacians, Britons and Syrians from the
// diplomas, the ostraca of the Egyptian desert and the rolls of Dura.
interface People { called: string; from?: number; to?: number; names: string[] }
const PEOPLES: People[] = [
  { called: 'the Spaniard', to: -28, names: ['Beles', 'Illurtibas', 'Torsinno', 'Atullo', 'Turtumelis', 'Belennes'] },
  { called: 'the Spaniard', from: -27, names: ['Reburrus', 'Pintaius', 'Ambatus', 'Elaesus'] },
  { called: 'the Gaul', from: -120, names: ['Cattaus', 'Dagovassus', 'Cintusmus'] },
  { called: 'the Thracian', names: ['Bithus', 'Mucatralis', 'Dizala', 'Mucapor', 'Tarsa', 'Seuthes'] },
  { called: 'the Batavian', from: -12, names: ['Chrauttius', 'Veldedeius', 'Vatto', 'Huete', 'Gambax'] },
  { called: 'the Syrian', from: -64, names: ['Barsemis', 'Malchus', 'Iamlichus', 'Abgarus', 'Zabdas'] },
  { called: 'the Briton', from: 61, names: ['Novanticus', 'Lucco', 'Catuarus'] },
  { called: 'the Dacian', from: 106, names: ['Dida', 'Scorilo', 'Damanais', 'Decibalus'] },
  { called: 'the Numidian', to: -28, names: ['Masinta', 'Iader', 'Gulussa'] },
];
const PEOPLE_WORD = /^\S+(?: \S+)? the [A-Z][a-z]+(?:, called |$)/;
/** A name out of the cohorts for one that was drawn out of the city: no dice, and the nickname he has is kept. */
export function peopledName(s: GameState, roman: string, taken: string[]): string {
  if (PEOPLE_WORD.test(roman)) return roman;
  const nick = roman.split(', called ')[1];
  const all = PEOPLES.filter((p) => s.year >= (p.from ?? -9e9) && s.year <= (p.to ?? 9e9)).flatMap((p) => p.names.map((n) => ({ n, p })));
  const free = all.filter((x) => !taken.some((t) => t.split(' ').includes(x.n)));
  // three beds, three peoples, while there are enough of them
  const others = free.filter((x) => !taken.some((t) => t.includes(x.p.called)));
  const pool = others.length ? others : free.length ? free : all;
  const { n, p } = pool[Math.floor(steady(s.seed, roman, 'cohort') * pool.length)];
  // after the edict of 212 they are Aurelii, every one (Dio 78.9)
  return `${s.year > 212 ? 'Aurelius ' : ''}${n} ${p.called}${nick ? `, called ${nick}` : ''}`;
}
/** The men he finds in his mess when he has been put down for a cohort of the provinces. */
export function peopleTheMess(s: GameState): void {
  const sol = s.player.soldier;
  if (sol?.unit !== 'auxilia') return;
  sol.comrades = sol.comrades.reduce<string[]>((out, n) => [...out, peopledName(s, n, out)], []);
}
