// The truth gate (round 537): every scene that sets a named man in front of you in Rome is listed here with the places in
// its context that name him, and is not told while he is dead, in exile, in arms against the state, governing, at war,
// or an emperor at his court far off (engine/presence.ts answers). events.ts asks it wherever it asks a scene's own
// `valid`: when the queue is cleaned (cleanPending) and when a held scene comes back (heldScenesMonthly).
//
// Put a new scene here if its text has a named man speak, stand, dine or be seen in the city. Leave it out if he can be
// anywhere: a letter, an agent or a freedman at the door, a name in the news, an army on the march. The scenes that need
// the player himself in Rome are engine/homeScenes.ts's list; a man of the player's own house is his own affair (his
// kin's scenes have their own wording for a man abroad).
import type { GameState, PendingEvent, Person } from './types';
import { shutToFreed } from './libertusState';
import { houseHolds } from './house';
import { caesarInRome, houseManInRome, inRomeNow, stateEnemy } from './presence';

/** scene → the keys of its context that hold the id of a man who must be in Rome */
export const MEETS: Record<string, readonly string[]> = {
  // the great man and his pupil (engine/tiroPatronus.ts)
  tiro_pick: ['m0', 'm1', 'm2'], tiro_commend: ['pid'], tiro_graduate: ['pid'], magnus_iudicium: ['pid'], magnus_repulsa: ['pid'],
  tiro_t_notes: ['pid'], tiro_t_letter: ['pid'], tiro_t_names: ['pid'], tiro_t_dinner: ['pid'], tiro_t_law: ['pid'], tiro_t_accounts: ['pid'], tiro_t_quarrel: ['pid'],
  cotidie_magister: ['pid'], tiro_t_reading: ['pid'], tiro_t_canvass: ['pid', 'cand'], tiro_t_office: ['pid'], tiro_t_sick: ['pid'], tiro_t_son: ['pid', 'son'],
  hora_fabius: ['pid'], hora_cato_e: ['pid'], hora_aemilianus: ['pid'], hora_laelius: ['pid'], hora_scaevola: ['pid'], hora_nasica: ['pid'], hora_macedonicus: ['pid'], hora_scaurus: ['pid'], hora_crassus_o: ['pid'], hora_sulla: ['pid'], hora_cicero: ['pid'], hora_crassus: ['pid'], hora_cato: ['pid'], hora_pompey: ['pid'], hora_cremutius: ['pid'], hora_afer: ['pid'], hora_verginius: ['pid'], hora_frontinus: ['pid'], hora_spurinna: ['pid'], hora_pliny: ['pid'], hora_tacitus: ['pid'],
  prodigy_noticed: ['pid'], elder_pupil: ['pid'], protege_asks: ['pid', 'father'],
  // callers, dinners and the baths
  balneae_comitatus: ['pid'], balneae_sermo: ['pid', 'foe'], old_friend: ['fid'], youth_surety: ['pid'], youth_surety_repaid: ['pid'], youth_surety_grudge: ['pid'], friend_loan: ['pid'], friend_race: ['pid'],
  favour_called: ['person'], officium_son: ['pid', 'son'], captatio_offer: ['pid'], aemulus_offer: ['pid'], feud_dinner: ['head'], feud_clients: ['head'], feud_bill: ['head'], follower_poached: ['rid'], poet_verses: ['pid'], theatre_verdict: ['rid'],
  pact_offer: ['a', 'b'],
  // the Forum, the courts and the House
  trial_friend: ['pid'], trial_grudge: ['pid'], jury_duty: ['def', 'pros'], youth_case: ['did'], defend_enemy: ['cid', 'eid'], divinatio: ['gid'], last_case: ['aid'], laud_return: ['pid'], calumnia: ['oid'],
  lex_julia: ['aid'], ftrial_charge: ['aid'], maiestas_sententia: ['aid'], idom_woman_charged: ['aid'], idom_council: ['aid'], idom_public: ['aid'],
  altercatio: ['oid'], rival_invective: ['pid'], curia_lacessit: ['aid'], filibuster_day: ['aid'], filibuster_against: ['aid'], pedarius_walk: ['forId', 'againstId'], haruspices: ['rid'], mask_exposed: ['eid'], triumph_veto: ['tid'],
  collega_start: ['cid'], collega_oath: ['cid'], collega_sky: ['cid'], rc_slander: ['rival'], rc_endorse: ['rival'],
  // a man whom an old choice of yours brings back (engine/echo.ts)
  echo_against: ['pid'], echo_kept: ['pid'], echo_verse: ['pid'], echo_pupil: ['pid'],
  // a house in mourning: the heir walks behind the bier
  rival_funeral: ['heir'],
};

/** scene → the keys that hold a house whose man must be in Rome (engine/presence.ts houseManInRome) */
export const HOUSES: Record<string, readonly string[]> = { convivium: ['fam', 'second'], dinner_invitation: ['fam'] };

/** Scenes in which the reigning Caesar receives, dines, presides or listens in Rome. */
export const CAESAR_THERE: ReadonlySet<string> = new Set(['ac_salutatio', 'ac_test', 'consilium', 'court_dinner', 'court_plot', 'coni_day', 'coni_thanks', 'black_banquet', 'circus_caesar_dine', 'circus_caesar_ask', 'maiestas_sententia']);

/** Why the scene cannot be told now, naming the man (for the tests); undefined when it can. */
export function untrue(s: GameState, pe: Pick<PendingEvent, 'eventId' | 'ctx'>): string | undefined {
  const own = (p: Person) => p.id === s.playerId || !!s.families[p.familyId]?.isPlayer;
  for (const k of MEETS[pe.eventId] ?? []) {
    const p = s.people[String(pe.ctx[k] ?? '')];
    if (!p || own(p)) continue;
    if (!inRomeNow(s, p) || stateEnemy(s, p)) return `${pe.eventId}: ${p.praenomen} ${p.nomen} ${p.cognomen ?? ''} (${k}) cannot be there`;
  }
  for (const k of HOUSES[pe.eventId] ?? []) if (!houseManInRome(s, String(pe.ctx[k] ?? ''))) return `${pe.eventId}: no man of the house (${k}) is in Rome`;
  if (CAESAR_THERE.has(pe.eventId)) {
    const pr = s.princepsId && s.princepsId !== s.playerId ? s.people[s.princepsId] : undefined;
    if (pr && !caesarInRome(s, pr)) return `${pe.eventId}: ${pr.nomen} ${pr.cognomen ?? ''} is not in Rome`;
  }
  return undefined;
}
export const truthHolds = (s: GameState, pe: Pick<PendingEvent, 'eventId' | 'ctx'>): boolean => untrue(s, pe) === undefined && !shutToFreed(s, pe.eventId) && houseHolds(s, pe);
