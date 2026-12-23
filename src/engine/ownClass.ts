// Brides of his own street. The great houses of the lists would hardly give a daughter to a shopkeeper's son, and he would
// hardly have asked: a man married the girl whose father kept the next shop. Tomb after tomb at Rome names such couples,
// with their trades. While the house is humble and under the emperors, these girls are offered beside the daughters of the
// great, with the odds a neighbour would give. They are reckoned from the year, without dice and without being written into
// the world: the one who marries into the house is written in then (engine/family.ts proposeMarriage).
import { captiveBar } from './exsiliumState';
import { imperialNames } from './factionNames';
import type { GameState, Person, Stats } from './types';
import { addYears, age, player, STAT_KEYS, WED_AGE } from './util';
import { humbleBorn } from './station';
import { freedHouse } from './libertusState';
import type { Match } from './family';

/** Nomina of small people, none of them a house in the lists: so no great house is ever taken for her father's. */
const NOMINA = ['Vibia', 'Herennia', 'Titinia', 'Naevia', 'Tuccia', 'Mevia', 'Oppia', 'Seia', 'Lollia', 'Trebonia', 'Numisia', 'Pupia'];
/** Her father's trade, and what he can put by for her. */
const FATHERS: [string, number][] = [
  ['a fuller in the Subura', 300], ['a baker by the Porta Esquilina', 500], ['a cobbler in the Argiletum', 200], ['a carpenter on the Clivus Suburanus', 300],
  ['a wool-seller in the Vicus Tuscus', 600], ['a retired centurion with a house at Aricia', 900], ['a ropemaker by the river wharves', 250], ['a coppersmith on the Caelian', 400],
  ['a wine-seller by the Circus', 500], ['a stonecutter on the Via Lata', 350],
];
const TRAIT_PAIRS = [['diligent', 'calm'], ['pious', 'generous'], ['shrewd', 'robust'], ['wrathful', 'brave'], ['content', 'pious'], ['diligent', 'sickly'], ['shrewd', 'calm'], ['generous', 'robust']];
const COUNT = 4;

function hash(x: string): number {
  let h = 2166136261;
  for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619);
  return (h ^ (h >>> 13)) >>> 0;
}

/** He is a man of the street: humble by birth, neither knight nor senator, under an emperor. */
export const streetMan = (s: GameState): boolean => imperialNames(s) && s.princepsId !== s.playerId && humbleBorn(s) && !s.flags.equestrian && !player(s).senator;

/** Brides of the house's own station for a man of it: a few neighbours' daughters, and widows for an older man. Pure. */
export function ownClassMatches(s: GameState, forId: string): Match[] {
  const who = s.people[forId];
  if (!who?.alive || who.gender !== 'm' || who.familyId !== s.playerFamilyId || who.spouseId || who.betrothedTo || who.exiled || captiveBar(s)) return [];
  // a freedman's house marries in its own street under the Republic too
  const freedStreet = freedHouse(s) && s.player.generation <= 2 && !s.flags.equestrian && !player(s).senator;
  if ((!streetMan(s) && !freedStreet) || (forId === s.playerId && (s.player.soldier || !s.player.inRome))) return [];
  const mine = age(s, who);
  if (mine < WED_AGE || mine > 65) return [];
  const out: Match[] = [];
  for (let i = 0; i < COUNT; i++) {
    const id = `own_${s.year}_${i}_${forId}`;
    if (s.people[id]) continue;
    const h = hash(`${id}|${s.playerFamilyId}|${player(s).nomen}`);
    const n = (k: number, m: number) => Math.floor(h / k) % m;
    const a = Math.min(38, Math.max(WED_AGE + n(3, 5), mine - 5 - n(5, 9)));
    // one name a year for each of the four
    const nomen = NOMINA[(hash(`${s.year}|${forId}`) + i * 5) % NOMINA.length];
    // no baker kept shop at Rome before the war with Perseus (Pliny, Natural History 18.107)
    const [trade, sum] = ((t) => (/baker/.test(t[0]) && s.year < -171 ? ['a corn-dealer by the river wharves', t[1]] as const : t))(FATHERS[(hash(`t${s.year}|${forId}`) + i * 3) % FATHERS.length]);
    const stats = Object.fromEntries(STAT_KEYS.map((k, j) => [k, 2 + n(7 + j * 11, 5)])) as unknown as Stats;
    const person: Person = {
      id, praenomen: '', nomen, gender: 'f', birthYear: addYears(s.year, -a), birthMonth: s.month, familyId: s.playerFamilyId, alive: true,
      stats, traits: [...TRAIT_PAIRS[n(13, TRAIT_PAIRS.length)]], faction: who.faction, dignitas: 0, health: 75 + n(17, 25), childrenIds: [], opinion: 20,
      offices: [], senator: false, ambition: 0.3,
    };
    const why: string[] = [];
    let accept = 0.85;
    const over = Math.max(0, mine - a - 12);
    if (over) { accept -= over * 0.02; why.push(`the years between you −${over * 2}%`); }
    if (s.player.money < 0) { accept -= 0.2; why.push('your debts −20%'); }
    if (s.flags.peregrinus) { accept -= 0.15; why.push('you are no citizen −15%'); }
    if (s.player.calling || s.player.post) { accept += 0.05; why.push('you have steady work +5%'); }
    out.push({ person, dowry: sum, acceptChance: Math.min(0.92, Math.max(0.4, accept)), familyName: nomen, station: trade, widow: a > 26,
      why: `85% base for a neighbour${why.length ? `; ${why.join('; ')}` : ''}. No great house is joined to yours by it.` });
  }
  return out;
}
