// Creating a soldier's service record. Kept free of event imports so newgame.ts can use it.
import type { GameState, Soldier, War } from './types';
import { PRAENOMINA_M } from '../data/names';
import { pick } from './rng';
import { noteJourney } from './iterVitae';
import { age, log, player } from './util';
import { isFreedman, NO_LEGION } from './libertusState';
import { PROVINCES } from '../data/world';
import { peopledName, peopleTheMess } from './castellumState';
import { ALL_NICKS } from './papilioState';

/** The enemy of this war stands in its province. Hannibal's war is on from the start of 218 BC, and he came down from the Alps
 *  in the last days of that autumn: nobody fights him in Italy before November. */
export const enemyHere = (s: GameState, w: War): boolean => !(w.hist === 'hannibal' && w.province === 'italia' && (s.year < -218 || (s.year === -218 && s.month < 10)));

/** Those of the camp's first stories (data/primordiaCastra.ts, data/aeviCastra.ts) whose second part is with the men of the
 *  same camp: the Roman at the next fire, the centurion with the burial money, the old man up the valley. The others follow
 *  a man wherever he is sent: a letter, or Gavius on his mule. */
const NEIGHBOURS = new Set(['gladius', 'vacatio', 'interpres', 'equus', 'ager', 'horreum', 'lingua',
  'elephas', 'sexennis', 'furnus', 'mel', 'altera', 'imagines', 'tuba', 'aes', 'quattuor', 'capita']);
/** He goes from his legion to another, with the men of his tent: what had begun with the rest of that camp goes on without
 *  him (R601). The rows are engine/primordia.ts's: "id:step:due:did", with step "r" for a second part that is waiting. */
export function leaveCamp(s: GameState): void {
  for (const row of ['prim', 'aevi']) {
    const all = (s.sflags[row] ?? '').split('|').filter(Boolean), left = all.filter((x) => { const [id, step] = x.split(':'); return step !== 'r' || !NEIGHBOURS.has(id); });
    if (left.length) s.sflags[row] = left.join('|'); else delete s.sflags[row];
  }
}

const COMRADE_NOMINA = ['Vibius', 'Petronius', 'Allienus', 'Titurius', 'Vettius', 'Herennius', 'Pupius', 'Trebonius', 'Lucilius', 'Seius', 'Afranius', 'Numisius', 'Ofonius', 'Pacuvius'];
const NICKNAMES = ['the Mule', 'Sparrow', 'Bald', 'the Greek', 'Squint', 'Bigfoot', 'the Priest', 'Lucky', 'Sour Wine', 'Old Shield'];

/** a new tentmate, with a nickname nobody else in the tent has */
export function makeComrade(s: GameState): string {
  const taken = s.player.soldier?.comrades ?? [];
  // a dead man's nickname dies with him: no other man in the tent is ever called by it (R725)
  const sol = s.player.soldier, had = new Set([...(sol?.nicks ?? []), ...taken.map(nickOf), ...(s.player.mates ?? []).map((m) => nickOf(m.n))]);
  const first = (sol?.tent ? ALL_NICKS : NICKNAMES).filter((n) => !had.has(n)), more = first.length ? first : ALL_NICKS.filter((n) => !had.has(n));
  const free = more.length ? more : ALL_NICKS.map((n) => `Little ${n.replace(/^the /, '')}`).filter((n) => !had.has(n));
  const own = s.people[s.playerId]?.nomen;
  const nomina = COMRADE_NOMINA.filter((n) => n !== own);
  const name = `${pick(s, PRAENOMINA_M)} ${pick(s, nomina)}, called ${pick(s, free.length ? free : NICKNAMES)}`;
  if (sol) sol.nicks = [...new Set([...(sol.nicks ?? []), ...taken.map(nickOf), nickOf(name)])];
  const his = sol?.unit === 'auxilia' ? peopledName(s, name, taken) : name;
  if (sol) sol.came = { ...Object.fromEntries(Object.entries(sol.came ?? {}).filter(([n]) => taken.includes(n))), [his]: s.stats.monthsPlayed };
  return his;
}

/** A tentmate named in the middle of a sentence: his nickname is set off by a comma on each side
 *  ("Aulus Pupius, called Sparrow, comes with you"). At the end of a sentence or a list, use the name as it is. */
export const comradeMid = (name: string): string => (name.includes(', called ') ? `${name},` : name);

/** The name he goes by in the tent: "Sparrow". */
export const nickOf = (name: string): string => name.split(', called ')[1] ?? name;
/** He leaves the legions: the men of his tent who are alive are kept by name (engine/contubernales.ts). A man parted from
 *  him before that is kept from the day of the parting. */
export function keepMates(s: GameState, only?: string): void {
  const sol = s.player.soldier;
  if (!sol) return;
  const list = (s.player.mates ??= []);
  for (const n of sol.comrades ?? []) if ((!only || n === only) && !list.some((m) => m.n === n)) list.push({ n, prov: sol.province, from: sol.enlistedYear, to: s.year, camps: sol.campaigns });
}

export function enlist(s: GameState, province: string): Soldier {
  const sol: Soldier = {
    rank: 0, renown: 0, regard: 30, bond: 20, province, campaigns: 0, wounds: 0, enlistedYear: s.year,
    comrades: [], lastFight: -1e6,
  };
  s.player.soldier = sol;
  noteJourney(s, province, 'ranks'); // the map of a life (engine/iterVitae.ts, R463)
  for (let i = 0; i < 3; i++) sol.comrades.push(makeComrade(s));
  // the boys who ran the street with him put their names down too (R892)
  const old = (s.sflags.vicusMen ?? '').split('|').filter(Boolean);
  if (old.length && s.year - sol.enlistedYear < 1) { sol.bond += 12; log(s, `${old.slice(0, 2).join(' and ')}, who ran the street with you, ${old.length > 1 ? 'have put their names' : 'has put his name'} down as well. The bond of your tent +12.`, 'war'); }
  s.player.inRome = false;
  return sol;
}

/** Why a free man of the city may not give his name to the legions now, or null (17 to 35, the ages of the levy). A knight
 *  or a senator serves as an officer, by other roads. */
export function noEnlisting(s: GameState): string | null {
  const pc = player(s);
  const a = age(s, pc);
  if (!pc.alive || pc.exiled || !s.player.inRome) return 'You are not in Rome.';
  if (isFreedman(s)) return NO_LEGION;
  if (pc.gender !== 'm') return 'The legions take men.';
  if (a < 17 || a > 35) return 'The legions take men from 17 to 35.';
  if (pc.senator || s.flags.equestrian || s.families[s.playerFamilyId].prestige >= 25) return 'A man of your rank serves as an officer.';
  if (s.player.soldier || s.player.command || s.player.staffPost || s.player.aide || s.player.post || pc.currentOffice || s.player.board) return 'You have a post already.';
  if (s.player.candidacy) return 'You are standing for office.';
  if (s.player.trial) return 'You have a trial to answer first.';
  // before Marius the legions enrolled only men with some property (Sallust, Jugurtha 86; Polybius 6.19: 400 drachmas)
  if (s.year < -107 && s.player.money < 400) return 'The legions take only men with property worth 400 denarii.';
  if (s.flags.veteran) return 'You have served your years.';
  return null;
}
/** He gives his name: the oath, the road, the ranks. His calling in the city lapses. */
export function giveName(s: GameState, province: string): string {
  if (s.player.calling) delete s.player.calling;
  const sol = enlist(s, province);
  if (s.flags.peregrinus) { sol.unit = 'auxilia'; peopleTheMess(s); }
  const at = PROVINCES[province]?.name ?? province;
  log(s, `You swear the soldier's oath and march for ${at}.`, 'event');
  return `You swear the soldier's oath, ${s.year >= 14 ? 'take your three gold pieces for the road, and march' : 'and march'} for ${at} with forty others. Your tentmates are ${sol.comrades.join('; ')}.`;
}
