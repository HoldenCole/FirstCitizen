// After the Ides (R536): Caesar's heir is not master of Rome the day Caesar falls. Where the Ides of March were told in
// this game (engine/arcIdes.ts), the throne stands empty and Antony, Lepidus and the young Caesar hold the state; what
// history dates next is told here, one line each, while its men live and no one else has taken Rome:
//   Philippi, October 42 BC      Appian, Civil Wars 4.105-138; Plutarch, Brutus 41-52, Antony 22
//   Octavia put away, 32 BC      Plutarch, Antony 57; the senators who went East: Cassius Dio 50.2
//   the will and the war, 32 BC  Plutarch, Antony 58-60; Suetonius, Augustus 17; Cassius Dio 50.3-4
//   Actium, 2 September 31 BC    Plutarch, Antony 61-68; Cassius Dio 50.31-51.1
//   Alexandria, 1 August 30 BC   Plutarch, Antony 74-86; Cassius Dio 51.10-14
// At Alexandria the war ends, and engine/era.ts gives him the state.
//   sflags.triumviri  the story runs (set at the Ides, dropped at Alexandria or once history has gone another way)
//   flags.trv_<id>    the year the line was told
import type { GameState, Person } from './types';
import { figure, isAlive, isFree, ruler } from './timeline';
import { livesAt } from './place';
import { killPerson } from './family';
import { inCampOf } from './exsiliumState';
import { log } from './util';

/** Months that a man at a post abroad is on his way home, from the end of February 44 BC. */
const ROAD_HOME = 3;
/** Caesar has fallen in the Ides: if he was First Citizen the state is no one's, and the triumvirs' years begin. */
export function idesFallen(s: GameState, caesarId: string): void {
  if (s.princepsId === caesarId) {
    s.princepsId = undefined;
    s.era = 'crisis';
    delete s.sflags.prefect;
    // a post was Caesar's to give, and there is no Caesar
    if (s.player.post) {
      const abroad = !!s.player.post.province;
      delete s.player.post;
      if (abroad && !s.people[s.playerId]?.exiled) { s.player.inRome = true; s.flags.idesRoad = s.year * 12 + s.month + ROAD_HOME; }
      log(s, `Your post was Caesar's to give, and it ends with him${abroad ? '. You start for home' : ''}.`, 'info');
    }
  }
  s.sflags.triumviri = '1';
}

/** The years between the Ides and Alexandria, while history runs its course: no other man takes the state by chance. */
export const triumviriRule = (s: GameState): boolean => s.sflags.triumviri !== undefined && !ruler(s) && s.era !== 'principate';

/** The heirs can act as history has them: no other man on the throne, and Antony and the young Caesar alive and free
 *  (or never seated, so that nothing in the game contradicts them). */
export function heirsAct(s: GameState): boolean {
  const r = ruler(s);
  if (r && r.hist !== 'caesar') return false;
  return ['antony', 'octavian'].every((k) => !figure(s, k) || isFree(s, k));
}

interface Beat { id: string; year: number; month: number; ok?: (s: GameState) => boolean; text: (s: GameState) => string; after?: (s: GameState) => void }
const told = (s: GameState, id: string): boolean => s.flags[`trv_${id}`] !== undefined;
const fall = (s: GameState, key: string, how: string): void => { const p = figure(s, key); if (p?.alive) killPerson(s, p, how); };

/** Living in Cleopatra's city while it is hers, and on the day it falls. */
const inAlexandria = (s: GameState): boolean => livesAt(s, 'Alexandria');
const BEATS: Beat[] = [
  { id: 'philippi', year: -42, month: 10, ok: (s) => isFree(s, 'brutus'),
    text: (s) => `${inCampOf(s, 'brutus') ? 'In' : 'News from Macedonia: in'} October Antony and the young Caesar fought Brutus and Cassius twice at Philippi. On the first day Brutus took Caesar's camp while Antony took Cassius', and Cassius, who thought all was lost, had his own freedman kill him. Three weeks later Brutus fought again and was beaten, and fell on his sword. The army of the Liberators has gone over to the victors.`,
    after: (s) => {
      fall(s, 'brutus', ', by his own hand after the second battle at Philippi');
      if (inCampOf(s, 'brutus')) s.pending.push({ eventId: 'id_philippi', ctx: {} }); // he was there (engine/arcIdes.ts)
    } },
  { id: 'breach', year: -32, month: 5,
    text: () => 'Antony has sent men to Rome to put his wife Octavia, Caesar\'s sister, out of his house, and she has gone with his children, weeping that she should be counted a cause of the war. He is in Greece with Cleopatra and a great army, and hundreds of senators have left Rome to join him.' },
  { id: 'war', year: -32, month: 9, ok: (s) => told(s, 'breach'),
    text: (s) => 'Caesar has taken Antony\'s will out of the keeping of the Vestals and read it to the Senate. If he dies in Rome his body is to go to Cleopatra in Egypt. The Senate has stripped him of his powers and declared war, on Cleopatra alone: Caesar spoke the old words himself before the temple of Bellona. No one has said the word civil.'
      + (inAlexandria(s) ? ' You read it at Alexandria, in the enemy\'s own city, and that evening the porter asks which side you are on.' : '') },
  { id: 'actium', year: -31, month: 8, ok: (s) => told(s, 'war'),
    text: (s) => `${inAlexandria(s) ? 'Cleopatra\'s ships came into the harbour with garlands on the prows, as if they had won, and by the next morning the whole city knew what had happened:' : 'News from Greece:'} on the second of September ${isFree(s, 'agrippa') ? 'Agrippa fought Antony\'s fleet for Caesar' : 'Caesar\'s fleet fought Antony\'s'} off the cape of Actium. In the middle of the battle Cleopatra's sixty ships hoisted sail and ran for Egypt, and Antony left his men fighting and went after her. His fleet was beaten by evening. His army on the shore waited seven days for him to come back, and then went over to Caesar.` },
  { id: 'alexandria', year: -30, month: 7, ok: (s) => told(s, 'actium'),
    text: (s) => (inAlexandria(s) ? 'You were there. On the first of August Caesar\'s army came in by the Canopic Gate, and you stood in the street with everybody else. Antony' : 'News from Egypt: on the first of August Caesar took Alexandria. Antony')
      + '\'s ships and horsemen had gone over to him that morning. Antony was told that Cleopatra was dead, fell on his sword, and was carried to her to die. She was taken alive, and some days later was found dead on a golden couch in her royal robes, by the bite of an asp, men say. The kings of Egypt are no more, and the country is Rome\'s.',
    after: (s) => {
      fall(s, 'antony', ', by his own hand at Alexandria');
      const egypt = s.foreign?.ptolemies;
      if (egypt) egypt.gone = true; // its end is told: the plain line of the January after is not (engine/foreign.ts)
    } },
];

/** A man whose end is told here is not taken by the death clock or a chance exile before it. */
export function triumviriAwait(s: GameState, hist: string | undefined): boolean {
  if (!hist || s.sflags.triumviri === undefined) return false;
  if (hist === 'brutus') return s.year < -42 || (s.year === -42 && !told(s, 'philippi'));
  // the lists go up in December 43 BC (engine/arcIdes.ts), and Cicero's name is on them, not before
  if (hist === 'cicero') return s.year < -43 || (s.year === -43 && s.month < 11);
  return (hist === 'antony' || hist === 'octavian') && s.year <= -30;
}

/** Each month (engine/era.ts checkEra). Returns the man who is master of Rome, in the month Alexandria falls. */
export function triumviriMonthly(s: GameState): Person | undefined {
  if (s.sflags.triumviri === undefined || s.era === 'civil_war') return undefined;
  const heir = figure(s, 'octavian');
  const gone = !!ruler(s) || s.era === 'principate' || s.sflags.dictator === s.playerId || !heir || !isFree(s, 'octavian') || s.families[heir.familyId]?.isPlayer
    || !isAlive(s, 'antony') || !isFree(s, 'antony') || s.families[figure(s, 'antony')!.familyId]?.isPlayer || s.year > -30;
  if (gone) { delete s.sflags.triumviri; return undefined; }
  for (const b of BEATS) {
    if (told(s, b.id) || s.year !== b.year || s.month < b.month || (b.ok && !b.ok(s))) continue;
    s.flags[`trv_${b.id}`] = s.year;
    log(s, b.text(s), 'war');
    b.after?.(s);
    if (b.id === 'alexandria') { delete s.sflags.triumviri; return heir; }
  }
  return undefined;
}
