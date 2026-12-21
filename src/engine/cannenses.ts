// The legions of Cannae (R469). Rome did not forgive the men who lived through Cannae. A soldier who cut his way out of
// the ring, or slipped away among the dead (engine/captivitas.ts), has the Senate's judgement still to face; an officer
// of the general's staff who reached Canusium is there the night Scipio drew his sword. From the record:
// - At Canusium the command of the survivors fell to two young tribunes, Appius Claudius and Publius Scipio, nineteen.
//   When Furius Philus brought word that Lucius Caecilius Metellus and other young nobles meant to take ship and serve
//   some king abroad, Scipio went to Metellus' lodging with drawn sword and made every man there swear not to desert
//   the Republic (Livy 22.53).
// - The Senate sent the remnant of the army of Cannae to Sicily, to serve there until the war in Italy was over
//   (Livy 23.25.7); the censors of 214 BC took the public horse from its horsemen (Livy 24.18.9).
// - Marcellus besieged Syracuse by land and sea against Archimedes' engines: stones of a quarter of a ton, and iron
//   hands that lifted ships by the prow and dropped them (Polybius 8.5–7; Plutarch, Marcellus 14–17). In the end his
//   soldiers would run if a rope or a beam showed over the wall (Marcellus 17.3).
// - In 212 BC the men of Cannae sent their best horsemen and centurions to Marcellus to beg for a battle in which to
//   wash off their shame. The Senate answered that it would not trust the Republic to them, but Marcellus might use
//   them, so long as none was excused his service, given a gift for courage, or brought back to Italy while the enemy
//   was there (Livy 25.5.10–25.7.4).
// - While envoys talked at the Galeagra tower over the ransom of a Spartan, a Roman counted the courses of its stones
//   and found the wall lower than anyone had thought; during the three-day feast of Artemis a thousand men went up it
//   on ladders by night (Livy 25.23–24; Plutarch, Marcellus 18). Marcellus wept over the city from Epipolae
//   (Livy 25.24.11), ordered that Archimedes be brought to him alive, and turned away from the soldier who killed him
//   at his figures (Livy 25.31.9–10; Plutarch, Marcellus 19).
// - In 204 BC Scipio took the two legions of Cannae to Africa: the oldest soldiers in the Republic, who had not been
//   beaten at Cannae through any fault of their own (Livy 29.24.10–14). Laelius and Masinissa fired the reed huts of
//   Syphax's camp by night, and the Carthaginians who ran out to fight the fire were cut down (Polybius 14.4–5;
//   Livy 30.5–6). At Zama the elephants went down lanes left open in the line, and Hannibal's third line was his own
//   veterans of Italy (Polybius 15.9–14; Livy 30.32–35).
// - Hannibal sailed from Croton in 203 BC (Livy 30.20). The Senate gave Scipio's veterans land in Samnium and Apulia,
//   two iugera for every year a man had served in Spain or Africa (Livy 31.4.1–3, 31.49.5).
// Every man of Cannae (R489; consultant review 36, K12). The decree took the whole remnant of the army, its horsemen with
// its foot: the censors of 214 BC took the public horse from the horsemen of Cannae then serving in Sicily, and the
// Senate sent the young men they struck off for four years without service to serve on foot in Sicily among the men of
// Cannae, under the same terms (Livy 24.18.7–9). So the decree also finds, once he is home and it has passed (March
// 215 BC), while the war lasts and before Scipio takes the legions to Africa: the young noble who rode out with the
// eight legions and lived (engine/arcCannae.ts han_field), and the man home from Hannibal's camp by ransom or escape
// (arcCannae.ts han_captive; engine/captivitas.ts comeHome); both set flags.cannHome (1 a horseman, 2 a captive). A
// soldier whose legion lies in Sicily in those years may go over to the legions of Cannae to fill their ranks.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { clamp } from './rng';
import * as fx from './effects';
import { addOpinion, fullName, log, player, yearLabel } from './util';
import { living } from './arcs';
import { dischargeHint, endService } from './soldier';
import { enlist } from './soldierState';
import { noteJourney } from './iterVitae';
import { HIST_BY_ID } from '../data/histwars';

/** The numbers of the round, in one place. */
export const CANN = {
  shipDig: -4, shipStress: 6, shipBond: 5,
  desertDiff: 10, desertDig: -10, desertPop: -4, desertStress: -4, caughtHealth: -15, caughtDig: -6,
  centBond: 10, centRegard: 6, centStress: 3,
  assaultDiff: 12, assaultRenown: 6, assaultRegard: 4, assaultHealth: -20, assaultStress: 4,
  watchDiff: 10, watchRegard: 5, watchStress: 2, digStress: -3,
  speakDiff: 11, speakMarcellus: 10, speakDig: 3, speakBond: 5, speakStress: 3, quietBond: 2,
  ladderDiff: 12, rangeBonus: 0.1, ladderRenown: 10, ladderDig: 5, ladderRegard: 6, ladderMarcellus: 10, ladderHealth: -15, ladderStress: 4,
  footRenown: 3, footBond: 4, campStress: -2, campRegard: -4,
  geoLearnStress: 4, geoMarcellus: 5, loot: 1200, lootStress: -2, guardRegard: 4, guardDig: 2,
  africaStress: 3, africaScipio: 5, stayStress: -3,
  fireDiff: 11, fireRenown: 6, fireSpoil: 600, fireHealth: -12, gateRenown: 4, gateStress: 6, slaves: 800, slavesStress: 2,
  lineDiff: 11, lineRenown: 8, lineDig: 6, lineHealth: -15, lineDigHurt: 3,
  gapDiff: 14, gapRenown: 12, gapDig: 8, gapHealth: -25,
  backDiff: 10, backRenown: 4, backHealth: -10, backStress: 4,
  homeDig: 6, homePop: 3, againRegard: 5,
  oathScipio: 15, oathDig: 4, oathStress: 3, talkDiff: 11, talkDig: 3, talkInfluence: 4, talkScipio: -8, talkDigFail: -3, tentStress: -2,
  // R489: the decree at home, and the legion in Sicily that fills their ranks
  reditDig: -2, reditStress: 6, stayDiff: 10, stayDig: -2, markDig: -10, markPop: -4, suppRegard: 4, suppRenown: 2, suppBond: 2,
};

const pct = (p: number) => `${Math.round(p * 100)}%`;
const sgn = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n)}`;
const at = (s: GameState, y: number, m: number) => s.year > y || (s.year === y && s.month >= m);
const done = (s: GameState, id: string) => !!s.flags[`cd_${id}`];
const mark = (s: GameState, id: string) => { s.flags[`cd_${id}`] = 1; };
const warOn = (s: GameState) => s.world.wars.some((w) => w.hist === 'hannibal');
const SCENES = ['decree', 'engines', 'petition', 'artemis', 'archimedes', 'scipio', 'camps', 'zama', 'home', 'release'];
/** The round's own flags, cleared when the decree no longer has a man to hold. */
export const CANN_FLAGS = ['cannRanks', 'cannensis', 'cannAfrica', 'cannAfricaFrom', 'cannHeard', 'cannRange', ...SCENES.map((x) => `cd_${x}`)];
export function clearCann(s: GameState): void { for (const k of CANN_FLAGS) delete s.flags[k]; }

/** A man of the legions of Cannae, still under the decree, alive and in the ranks. */
export const cannensis = (s: GameState): boolean => !!s.flags.cannensis && !!s.player.soldier && !!player(s)?.alive;
/** Where the decree holds him (Round 503): Sicily, or Africa once he has crossed with Scipio. */
const decreePlace = (s: GameState): string => (s.flags.cannAfrica ? 'africa' : 'sicilia');
/** A man of Cannae on the island: the scenes of Syracuse, Scipio's choosing and the release are Sicily's alone. */
const onIsland = (s: GameState): boolean => cannensis(s) && !s.flags.cannAfrica && s.player.soldier?.province === 'sicilia';

/** What to say of a man who is moved with his legion. */
function moveLegion(s: GameState, prov: string): void {
  const sol = s.player.soldier;
  if (!sol) return;
  sol.province = prov;
  noteJourney(s, prov, 'ranks');
}

function renown(s: GameState, n: number): string {
  const sol = s.player.soldier;
  if (!sol) return '';
  sol.renown += n;
  return `Renown ${sgn(n)}`;
}
function regard(s: GameState, n: number): string {
  const sol = s.player.soldier;
  if (!sol) return '';
  sol.regard = clamp(sol.regard + n, 0, 100);
  return `officers' regard ${sgn(n)}`;
}
function bond(s: GameState, n: number): string {
  const sol = s.player.soldier;
  if (!sol) return '';
  sol.bond = clamp(sol.bond + n, 0, 100);
  return `bond ${sgn(n)}`;
}
/** A famous man's opinion of the player, if he is alive and not of the house. */
function opinion(s: GameState, key: string, n: number, why: string): string {
  const p = living(s, key);
  if (!p) return '';
  addOpinion(p, n, why);
  return `${p.cognomen ?? p.nomen}'s opinion ${sgn(n)}`;
}
const opinionHint = (s: GameState, key: string, n: number): string => {
  const p = living(s, key);
  return p ? `; ${p.cognomen ?? p.nomen}'s opinion ${sgn(n)}` : '';
};
const history = (s: GameState, text: string) => s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(player(s))} ${text}`);

// —— which scene is due ——
function nextScene(s: GameState): string | undefined {
  // the Senate's judgement on the men who ran: the decree comes with the new consuls of 215 BC
  if (s.flags.cannRanks && !s.flags.cannensis) {
    if (done(s, 'decree')) return undefined;
    return at(s, -215, 3) ? 'cann_decree' : undefined;
  }
  if (!s.flags.cannensis) return undefined;
  if (s.flags.cannAfrica) {
    if (!done(s, 'zama') && s.sflags.hwc_hannibal_zama) return 'cann_zama';
    if (!warOn(s)) return done(s, 'home') ? undefined : 'cann_home';
    if (!done(s, 'camps') && at(s, -203, 3) && s.year <= -203) return 'cann_camps';
    return undefined;
  }
  if (!warOn(s)) return done(s, 'home') ? undefined : 'cann_home';
  if (!onIsland(s)) return undefined; // the scenes below are Sicily's alone (Round 503)
  if (s.year <= -212 && !done(s, 'engines') && at(s, -213, 4)) return 'cann_engines';
  if (s.year <= -212 && !done(s, 'petition') && at(s, -212, 2)) return 'cann_petition';
  if (s.year <= -211 && !done(s, 'artemis') && at(s, -212, 5)) return 'cann_artemis';
  if (s.year <= -211 && done(s, 'artemis') && !done(s, 'archimedes') && at(s, -212, 9)) return 'cann_archimedes';
  if (!done(s, 'scipio') && at(s, -204, 3)) return 'cann_scipio';
  if (done(s, 'scipio') && !done(s, 'release') && at(s, -203, 10)) return 'cann_release';
  return undefined;
}

export function cannensesMonthly(s: GameState): void {
  if (!player(s)?.alive) return;
  if (reditusDue(s)) return; // a man of Cannae at home, and the decree (R489)
  if (!s.player.soldier) { if (s.flags.cannRanks || s.flags.cannensis) clearCann(s); return; } // his service ended some other way
  if (supplementumDue(s)) return; // a soldier in Sicily, and the legions of Cannae short of men (R489)
  if (!s.flags.cannRanks && !s.flags.cannensis) return;
  if (s.pending.some((e) => e.eventId.startsWith('cann_'))) return;
  if (s.flags.cannRanks && !s.flags.cannensis && !warOn(s)) { clearCann(s); return; } // the war ended before the Senate judged them
  // the decree holds him where it sent him (Round 503; engine/season.ts, engine/soldier.ts decreeHolds): a man of Cannae
  // taken off the island by an order or an offer that came before the decree could stop it (a game saved before this
  // round: one followed a general into Italy in 214 BC and watched Syracuse from there) goes back to the legions of Cannae
  const where = decreePlace(s);
  if (s.flags.cannensis && s.player.soldier.province !== where) {
    moveLegion(s, where);
    log(s, `The Senate's decree sends you back to ${where === 'africa' ? 'Africa' : 'Sicily'} with the legions of Cannae.`, 'bad');
  }
  const next = nextScene(s);
  if (next) s.pending.push({ eventId: next, ctx: {} });
}

/** Into the two legions of Cannae, and over the strait. */
function ship(s: GameState): void {
  s.flags.cannensis = 1;
  delete s.flags.cannRanks;
  moveLegion(s, 'sicilia');
  history(s, 'was sent to Sicily with the legions of Cannae, to serve until Hannibal was out of Italy.');
  log(s, 'You are sent to Sicily with the legions of Cannae.', 'bad');
}

/** Where the war was won: at Zama, or on the second battle's ground if Zama was lost and fought again (engine/histwars.ts
 *  asFought, R524). */
function wonAt(s: GameState): string {
  const again = s.sflags.hwa_hannibal_zama ? HIST_BY_ID.hannibal?.chapters.find((c) => c.id === 'zama')?.again?.title : undefined;
  return again ? (again.startsWith('The ') ? `on the ${again.slice(4)}` : `at ${again}`) : 'at Zama';
}
/** The decree lifted: home with the bounty and land, the shame washed off. */
function goHome(s: GameState): string {
  const africa = !!s.flags.cannAfrica;
  clearCann(s);
  history(s, africa ? `came home from Africa with the legions of Cannae, the shame of Cannae washed off ${wonAt(s)}.` : 'came home from Sicily with the legions of Cannae when the decree that held them was ended.');
  return fx.join(endService(s), fx.dignitas(s, CANN.homeDig), fx.popularity(s, CANN.homePop));
}
function signOn(s: GameState): string {
  clearCann(s);
  return fx.join('The decree is ended, and you stay in the legions because you choose to', regard(s, CANN.againRegard));
}
const homeHint = (s: GameState) => `${dischargeHint(s)}; dignitas ${sgn(CANN.homeDig)}, popularity ${sgn(CANN.homePop)}`;

const ev: Record<string, EventDef> = {};

ev.cann_decree = {
  id: 'cann_decree', image: '⛓', title: () => 'The Legions of Cannae',
  valid: (s) => !!s.flags.cannRanks && !!s.player.soldier && player(s).alive,
  text: () => 'The Senate has decided what is to be done with the men who lived through Cannae. They are to be made into two legions and shipped to Sicily, and they will serve there until Hannibal is out of Italy: no leave, no discharge, and no winter quarters in any town. The fathers would not ransom the men who laid down their arms. They will not forgive the men who ran.\n\nYour comrades stand in the rain and hear the decree read out. No one says anything.',
  options: [
    {
      label: 'Go to Sicily with your comrades.',
      hint: () => `Your legion is sent to Sicily, and you cannot take your discharge until Hannibal is out of Italy (dignitas ${sgn(CANN.shipDig)}, stress ${sgn(CANN.shipStress)}, bond ${sgn(CANN.shipBond)})`,
      effect: (s) => { mark(s, 'decree'); ship(s); return fx.join('You go over the strait with the rest. In Sicily the legions of Cannae camp where the Senate tells them, and dig', fx.dignitas(s, CANN.shipDig), fx.stress(s, CANN.shipStress), bond(s, CANN.shipBond)); },
    },
    {
      label: 'Slip away home before the ships sail.',
      hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', CANN.desertDiff))}: you are home and out of the army, a deserter (dignitas ${sgn(CANN.desertDig)}, popularity ${sgn(CANN.desertPop)}, stress ${sgn(CANN.desertStress)}); otherwise you are caught and flogged (health ${sgn(CANN.caughtHealth)}, dignitas ${sgn(CANN.caughtDig)}) and shipped with the rest`,
      effect: (s) => {
        mark(s, 'decree');
        if (fx.roll(s, fx.checkChance(s, 'intrigue', CANN.desertDiff))) {
          const pc = player(s);
          clearCann(s);
          delete s.player.soldier;
          delete s.flags.soldierIdle;
          s.player.inRome = true;
          history(s, 'deserted rather than go to Sicily with the legions of Cannae.');
          log(s, `${pc.praenomen} ${pc.nomen} deserted the legions of Cannae.`, 'bad');
          return fx.join('You walk out of the camp at night in a farmhand\'s tunic and are home before the ships sail. Your neighbours know where you were in the summer, and where you are not now', fx.dignitas(s, CANN.desertDig), fx.popularity(s, CANN.desertPop), fx.stress(s, CANN.desertStress));
        }
        ship(s);
        return fx.join('The patrol finds you on the road the next morning. You are flogged in front of the legion and put on the first ship', fx.health(s, CANN.caughtHealth), fx.dignitas(s, CANN.caughtDig));
      },
    },
    {
      label: 'Keep your century together, and make them soldiers again.',
      hidden: (s) => (s.player.soldier?.rank ?? 0) < 3,
      blocked: (s) => ((s.player.soldier?.rank ?? 0) < 3 ? 'Only a centurion has a century to keep.' : null),
      hint: () => `You go to Sicily with them (bond ${sgn(CANN.centBond)}, officers' regard ${sgn(CANN.centRegard)}, stress ${sgn(CANN.centStress)})`,
      effect: (s) => { mark(s, 'decree'); ship(s); return fx.join('You drill them on the beach the day they land, as if Cannae had never happened, and they hate you for it and drill', bond(s, CANN.centBond), regard(s, CANN.centRegard), fx.stress(s, CANN.centStress)); },
    },
  ],
};

ev.cann_engines = {
  id: 'cann_engines', image: '⚔', title: () => 'The Engines of Archimedes',
  valid: onIsland,
  text: () => 'Syracuse has gone over to Carthage, and Marcellus has brought the army of Sicily against it by land and sea. The legions of Cannae dig his siege lines and are not let near the fighting.\n\nFrom the lines you see what the Syracusans have: an old geometer called Archimedes. Stones of a quarter of a ton come over the wall from engines nobody can see. Iron hands on great beams reach down from the sea wall, catch the ships by their prows, lift them on end and let them drop. By the end of the summer the men of the line will not go near the wall if a rope or a beam shows over it.',
  options: [
    {
      label: 'Volunteer for a storming party that is short of men.',
      hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', CANN.assaultDiff))}: you go up against the Hexapylon and come back (renown ${sgn(CANN.assaultRenown)}, officers' regard ${sgn(CANN.assaultRegard)}); otherwise a stone from the wall (health ${sgn(CANN.assaultHealth)}, stress ${sgn(CANN.assaultStress)})`,
      effect: (s) => {
        mark(s, 'engines');
        if (fx.roll(s, fx.checkChance(s, 'martial', CANN.assaultDiff))) return fx.join('You get to the foot of the wall under the shields, and back again when the trumpets call the men off. The centurions of the line take your name', renown(s, CANN.assaultRenown), regard(s, CANN.assaultRegard));
        return fx.join('A stone the size of a calf comes over the wall, and the man beside you is gone. You are carried back with a broken arm', fx.health(s, CANN.assaultHealth), fx.stress(s, CANN.assaultStress));
      },
    },
    {
      label: 'Watch the engines from the lines, and work out where their stones fall short.',
      hint: (s) => `Learning check ${pct(fx.checkChance(s, 'learning', CANN.watchDiff))}: you find the ground under the wall the engines cannot reach (officers' regard ${sgn(CANN.watchRegard)}, and ${pct(CANN.rangeBonus)} better odds if you ever go up that wall); otherwise nothing comes of it (stress ${sgn(CANN.watchStress)})`,
      effect: (s) => {
        mark(s, 'engines');
        if (fx.roll(s, fx.checkChance(s, 'learning', CANN.watchDiff))) { s.flags.cannRange = 1; return fx.join('The big engines throw long. Close under the wall there is a strip of ground they cannot touch, and you draw it for your centurion in the dust', regard(s, CANN.watchRegard)); }
        return fx.join('You watch all summer, and learn only that the old man is cleverer than you', fx.stress(s, CANN.watchStress));
      },
    },
    {
      label: 'Dig, and keep your head down.',
      hint: () => `Stress ${sgn(CANN.digStress)}`,
      effect: (s) => { mark(s, 'engines'); return fx.join('The Senate wanted the men of Cannae to dig, and you dig', fx.stress(s, CANN.digStress)); },
    },
  ],
};

ev.cann_petition = {
  id: 'cann_petition', image: '📜', title: () => 'The Petition to Marcellus',
  valid: onIsland,
  text: (s) => `The men of Cannae have had enough of digging. They choose the best of their horsemen and centurions to go to ${living(s, 'marcellus') ? 'Marcellus' : 'the general'} in his winter quarters and beg him to let them fight. They did not choose the ground at Cannae, they will say, nor the consul who chose it. They ask only for a battle in which to wash off the shame.\n\n${(s.player.soldier?.rank ?? 0) >= 3 ? 'You are one of the centurions chosen to go.' : 'Your comrades want you among the speakers: you do not stammer, and you were there.'}`,
  options: [
    {
      label: 'Speak for them before the general.',
      hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', CANN.speakDiff))}: he writes to the Senate for you (dignitas ${sgn(CANN.speakDig)}, bond ${sgn(CANN.speakBond)}${opinionHint(s, 'marcellus', CANN.speakMarcellus)}); otherwise the words will not come (stress ${sgn(CANN.speakStress)})`,
      effect: (s) => {
        mark(s, 'petition');
        if (fx.roll(s, fx.checkChance(s, 'oratory', CANN.speakDiff))) {
          s.flags.cannHeard = 1;
          return fx.join('He hears you out, says he has no power to undo a decree of the Senate, and writes to the fathers that night', fx.dignitas(s, CANN.speakDig), bond(s, CANN.speakBond), opinion(s, 'marcellus', CANN.speakMarcellus, 'Spoke for the men of Cannae'));
        }
        return fx.join('You have it all by heart in the tent, and none of it in front of him. An old centurion of the third line says it for you', fx.stress(s, CANN.speakStress));
      },
    },
    {
      label: 'Leave the speaking to the senior centurions.',
      hint: () => `Bond ${sgn(CANN.quietBond)}`,
      effect: (s) => { mark(s, 'petition'); return fx.join('The old centurions go, and come back saying the general will write to the Senate', bond(s, CANN.quietBond)); },
    },
  ],
};

ev.cann_artemis = {
  id: 'cann_artemis', image: '🌙', title: () => 'The Feast of Artemis',
  valid: onIsland,
  text: () => 'The Senate\'s answer came back with the spring. The fathers would not trust the Republic to men who had left their comrades at Cannae. But the general might use them as he saw fit, so long as none of them was excused his service, given any gift for courage, or brought back to Italy while the enemy was there.\n\nNow Syracuse is keeping its three-day feast of Artemis, and the wine is going round on the walls. While envoys talked at the Galeagra tower over the ransom of a Spartan, one of the general\'s men counted the courses of its stones and worked out the height of the wall: lower than anyone thought, and thinly held. Tonight a thousand men will go up it on ladders, and there is room among them for men of Cannae.',
  options: [
    {
      label: 'Carry a ladder in the first thousand.',
      hint: (s) => `Martial check ${pct(ladderOdds(s))}${s.flags.cannRange ? ` (${sgn(Math.round(CANN.rangeBonus * 100))}% for what you learned of the engines)` : ''}: over the wall before the alarm (renown ${sgn(CANN.ladderRenown)}, dignitas ${sgn(CANN.ladderDig)}, officers' regard ${sgn(CANN.ladderRegard)}${opinionHint(s, 'marcellus', CANN.ladderMarcellus)}); otherwise a fall from the ladder (health ${sgn(CANN.ladderHealth)}, stress ${sgn(CANN.ladderStress)})`,
      effect: (s) => {
        mark(s, 'artemis');
        if (fx.roll(s, ladderOdds(s))) {
          history(s, 'went over the wall of Syracuse with the first thousand on the night of the feast of Artemis.');
          return fx.join('You are over the wall before the sentries have put their cups down, and at dawn Epipolae is Roman. The general names you before the army. A mural crown is for the first man on a wall. The Senate\'s decree keeps it from the head of a man of Cannae, and everyone knows it', renown(s, CANN.ladderRenown), fx.dignitas(s, CANN.ladderDig), regard(s, CANN.ladderRegard), opinion(s, 'marcellus', CANN.ladderMarcellus, 'Went over the wall of Syracuse on the night of Artemis'));
        }
        return fx.join('A rung breaks under you halfway up, and you come down on the men below', fx.health(s, CANN.ladderHealth), fx.stress(s, CANN.ladderStress));
      },
    },
    {
      label: 'Hold the foot of the ladders for the men going up.',
      hint: () => `Renown ${sgn(CANN.footRenown)}, bond ${sgn(CANN.footBond)}`,
      effect: (s) => { mark(s, 'artemis'); return fx.join('You hold the ladders steady in the dark while a thousand men go up past you, and nobody falls off yours', renown(s, CANN.footRenown), bond(s, CANN.footBond)); },
    },
    {
      label: 'Stay in the camp. The Senate has said the men of Cannae are not to be trusted.',
      hint: () => `Stress ${sgn(CANN.campStress)}, officers' regard ${sgn(CANN.campRegard)}`,
      effect: (s) => { mark(s, 'artemis'); return fx.join('You sleep through the night Syracuse fell. Your centurion does not say anything about it, and does not have to', fx.stress(s, CANN.campStress), regard(s, CANN.campRegard)); },
    },
  ],
};
/** The ladder at the Galeagra tower: martial, and the engines' blind ground if he learned it. */
export function ladderOdds(s: GameState): number {
  return clamp(fx.checkChance(s, 'martial', CANN.ladderDiff) + (s.flags.cannRange ? CANN.rangeBonus : 0), 0.05, 0.95);
}

ev.cann_archimedes = {
  id: 'cann_archimedes', image: '⚱', title: () => 'The Geometer',
  valid: onIsland,
  text: (s) => `The last quarter of Syracuse has fallen. ${living(s, 'marcellus') ? 'Marcellus' : 'The general'} wept on the heights over the city he was about to give to his soldiers, and then gave it to them: the houses are theirs, but not the free people or the temples. One more order went round the legions: the old man Archimedes is to be brought to the general alive.\n\nYou are in the streets by the market when the sack begins.`,
  options: [
    {
      label: 'Look for Archimedes, to bring him to the general alive.',
      hint: (s) => `Learning +1, stress ${sgn(CANN.geoLearnStress)}${opinionHint(s, 'marcellus', CANN.geoMarcellus)}`,
      effect: (s) => {
        mark(s, 'archimedes');
        return fx.join('You find the house by the circles drawn on the doorstep. A soldier of another legion is coming out, wiping his sword. Inside, an old man lies across a tray of sand with figures drawn in it; he had told the soldier to wait until his problem was finished. The general turns away from the man who killed him as from something unclean, and sends for Archimedes\' kinsmen to give them his protection. You keep the figures in your head for the rest of your life', fx.improve(s, 'learning'), fx.stress(s, CANN.geoLearnStress), opinion(s, 'marcellus', CANN.geoMarcellus, 'Went to save Archimedes'));
      },
    },
    {
      label: 'Take your share of the houses.',
      hint: () => `${sgn(CANN.loot)} denarii, stress ${sgn(CANN.lootStress)}`,
      effect: (s) => { mark(s, 'archimedes'); return fx.join('The houses are yours, the general said, and a rich man\'s house near the harbour gives up its silver to you', fx.money(s, CANN.loot), fx.stress(s, CANN.lootStress)); },
    },
    {
      label: 'Stand guard over a temple, as the general ordered.',
      hint: () => `Officers' regard ${sgn(CANN.guardRegard)}, dignitas ${sgn(CANN.guardDig)}`,
      effect: (s) => { mark(s, 'archimedes'); return fx.join('You stand in the porch of a temple of Athena with your shield up while the city is stripped around you, and nothing inside is touched', regard(s, CANN.guardRegard), fx.dignitas(s, CANN.guardDig)); },
    },
  ],
};

ev.cann_scipio = {
  id: 'cann_scipio', image: '🛡️', title: () => 'Scipio Chooses His Men',
  valid: onIsland,
  text: (s) => {
    const sc = living(s, 'africanus');
    const who = sc ? `Scipio, who made the young nobles at Canusium swear not to leave Italy,` : 'The proconsul';
    return `Twelve years in Sicily. ${who} has come to the island to take an army across to Africa, and he is choosing his men. He wants the two legions of Cannae: they are the oldest soldiers in the Republic, he says, and they were not beaten at Cannae through any cowardice of their own. The men who are fit and know their trade may cross with him; the rest will stay to hold Sicily.`;
  },
  options: [
    {
      label: 'Cross to Africa with him.',
      hint: (s) => `Your legion goes to Africa, where the war will be decided (stress ${sgn(CANN.africaStress)}${opinionHint(s, 'africanus', CANN.africaScipio)})`,
      effect: (s) => {
        mark(s, 'scipio');
        s.flags.cannAfrica = 1;
        s.flags.cannAfricaFrom = s.year;
        moveLegion(s, 'africa');
        history(s, 'crossed to Africa with Scipio and the legions of Cannae.');
        return fx.join('The fleet sails from Lilybaeum, and three days later you are on the beach near Utica with the rest of the men of Cannae, looking at Africa', fx.stress(s, CANN.africaStress), opinion(s, 'africanus', CANN.africaScipio, 'Crossed to Africa with the legions of Cannae'));
      },
    },
    {
      label: 'Stay with the garrison of Sicily.',
      hint: () => `You stay in Sicily until Hannibal is out of Italy (stress ${sgn(CANN.stayStress)})`,
      effect: (s) => { mark(s, 'scipio'); return fx.join('You watch the sails go down over the sea from the walls of Lilybaeum', fx.stress(s, CANN.stayStress)); },
    },
  ],
};

ev.cann_camps = {
  id: 'cann_camps', image: '🔥', title: () => 'Fire in the Camps',
  valid: (s) => cannensis(s) && !!s.flags.cannAfrica,
  text: () => 'Winter in Africa. Syphax and Hasdrubal are camped near Utica, the Numidians in huts of reeds and matting packed together outside any rampart. All winter Scipio has talked peace with them, and the slaves who went with his envoys, dressed as servants, have learned the ways in and out of both camps.\n\nTonight Laelius and Masinissa will fire the Numidian huts, and Scipio will wait in the dark for the Carthaginians who run out unarmed to help put out the fire.',
  options: [
    {
      label: 'Go in with the men carrying fire.',
      hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', CANN.fireDiff))}: renown ${sgn(CANN.fireRenown)} and ${sgn(CANN.fireSpoil)} denarii of spoil; otherwise you are burned (health ${sgn(CANN.fireHealth)})`,
      effect: (s) => {
        mark(s, 'camps');
        if (fx.roll(s, fx.checkChance(s, 'martial', CANN.fireDiff))) return fx.join('The reed huts go up like a dry field. You come out of the smoke with a Numidian\'s silver arm-rings', renown(s, CANN.fireRenown), fx.money(s, CANN.fireSpoil));
        return fx.join('The wind turns, and the fire comes back on the men who set it', fx.health(s, CANN.fireHealth));
      },
    },
    {
      label: 'Hold the gate, and cut down the men who come out.',
      hint: () => `Renown ${sgn(CANN.gateRenown)}, stress ${sgn(CANN.gateStress)}`,
      effect: (s) => { mark(s, 'camps'); return fx.join('They come out of the fire half-dressed and without their swords, and you kill them in the gate until your arm will not lift', renown(s, CANN.gateRenown), fx.stress(s, CANN.gateStress)); },
    },
    {
      label: 'Take prisoners instead of killing them.',
      hint: () => `${sgn(CANN.slaves)} denarii from the slave-dealers, stress ${sgn(CANN.slavesStress)}`,
      effect: (s) => { mark(s, 'camps'); return fx.join('The dealers who follow the army pay well for Numidians. You try not to look at their faces when you sell them', fx.money(s, CANN.slaves), fx.stress(s, CANN.slavesStress)); },
    },
  ],
};

const zamaWon = (s: GameState) => s.sflags.hwc_hannibal_zama === 'won';
ev.cann_zama = {
  id: 'cann_zama', image: '⚔', title: () => 'Zama',
  valid: (s) => cannensis(s) && !!s.flags.cannAfrica && !!s.sflags.hwc_hannibal_zama,
  text: (s) => (zamaWon(s)
    ? 'The elephants come first, eighty of them. The light troops draw them down the lanes left open between the maniples, and the trumpets turn the rest back onto their own horsemen. Then come Hannibal\'s hired men, and then the levy of Carthage. Last, waiting behind the others, are his own veterans of Italy, who have been in Italy as long as you have been in Sicily.\n\nThe legions of Cannae are in the line when the veterans come on.'
    : 'The elephants come first, and the lanes do not hold. Hannibal\'s veterans of Italy come on behind them, the same men who closed the ring at Cannae, and the line gives.\n\nThe legions of Cannae are falling back on the camp.'),
  options: [
    {
      label: 'Hold your place in the line.',
      hidden: (s) => !zamaWon(s),
      blocked: (s) => (zamaWon(s) ? null : 'The line is already broken.'),
      hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', CANN.lineDiff))}: renown ${sgn(CANN.lineRenown)}, dignitas ${sgn(CANN.lineDig)}; otherwise you are wounded (health ${sgn(CANN.lineHealth)}, dignitas ${sgn(CANN.lineDigHurt)}) and the day is won all the same`,
      effect: (s) => {
        mark(s, 'zama');
        history(s, 'stood in the line at Zama with the legions of Cannae.');
        if (fx.roll(s, fx.checkChance(s, 'martial', CANN.lineDiff))) return fx.join('At Cannae the line broke. At Zama it does not. When Masinissa\'s horsemen come back and fall on the veterans from behind, it is the men of Cannae who are closing the ring', renown(s, CANN.lineRenown), fx.dignitas(s, CANN.lineDig));
        return fx.join('A veteran of Italy puts his sword through your shield and into your side, and you hold your place on your knees until the line closes over you', fx.health(s, CANN.lineHealth), fx.dignitas(s, CANN.lineDigHurt));
      },
    },
    {
      label: 'Lead the men of your tent into the gap the elephants made.',
      hidden: (s) => !zamaWon(s),
      blocked: (s) => (zamaWon(s) ? null : 'The line is already broken.'),
      hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', CANN.gapDiff))}: renown ${sgn(CANN.gapRenown)}, dignitas ${sgn(CANN.gapDig)}; otherwise you are cut down in the gap (health ${sgn(CANN.gapHealth)})`,
      effect: (s) => {
        mark(s, 'zama');
        history(s, 'closed the gap the elephants made at Zama.');
        if (fx.roll(s, fx.checkChance(s, 'martial', CANN.gapDiff))) return fx.join('You and seven men of your tent close the gap the elephants tore, and hold it while the maniples behind you re-form. Scipio\'s staff will ask your name before the night is out', renown(s, CANN.gapRenown), fx.dignitas(s, CANN.gapDig));
        return fx.join('The gap is full of Carthaginians before you reach it', fx.health(s, CANN.gapHealth));
      },
    },
    {
      label: 'Fall back on the camp in good order.',
      hidden: zamaWon,
      blocked: (s) => (zamaWon(s) ? 'The line is holding.' : null),
      hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', CANN.backDiff))}: your maniple reaches the camp together (renown ${sgn(CANN.backRenown)}); otherwise you are hurt in the crush (health ${sgn(CANN.backHealth)}, stress ${sgn(CANN.backStress)})`,
      effect: (s) => {
        mark(s, 'zama');
        if (fx.roll(s, fx.checkChance(s, 'martial', CANN.backDiff))) return fx.join('This time the men of Cannae do not run: they walk back to the rampart with their shields locked, and Hannibal lets them go', renown(s, CANN.backRenown));
        return fx.join('The retreat turns into a crush at the gate of the camp', fx.health(s, CANN.backHealth), fx.stress(s, CANN.backStress));
      },
    },
  ],
};

ev.cann_home = {
  id: 'cann_home', image: '🌾', title: () => 'Home from Cannae',
  valid: (s) => cannensis(s) && !warOn(s) && s.player.soldier?.province === decreePlace(s), // paid off on the island, or in Africa
  text: (s) => {
    const years = s.year - (s.flags.cannAfricaFrom ?? s.year);
    const iugera = Math.max(1, years) * 2;
    return s.flags.cannAfrica
      ? `The war with Hannibal is over, and the men of Cannae are free to go home after fourteen years. The Senate has voted Scipio's veterans land in Samnium and Apulia: two iugera for every year a man served in Spain or Africa. ${Math.max(1, years)} year${Math.max(1, years) === 1 ? '' : 's'} in Africa make ${iugera} iugera for you.\n\nIn every town on the road home there is someone who remembers where the legions of Cannae have been, and someone who knows where they went at the end.`
      : 'The war with Hannibal is over, and the decree that kept the men of Cannae in Sicily is ended. The legions are to be paid off on the island and shipped home.\n\nYou have been away from Italy since the year after Cannae.';
  },
  options: [
    { label: 'Take your discharge and go home.', hint: homeHint, effect: (s) => { mark(s, 'home'); return goHome(s); } },
    { label: 'Sign on again.', hint: () => `You stay in the legions (officers' regard ${sgn(CANN.againRegard)})`, effect: (s) => { mark(s, 'home'); return signOn(s); } },
  ],
};

ev.cann_release = {
  id: 'cann_release', image: '🏕️', title: () => 'Hannibal Sails',
  valid: (s) => onIsland(s) && warOn(s),
  text: () => 'Word comes across the strait: Hannibal has left Italy. He has sailed from Croton for Africa with the veterans who would follow him, and the decree that has kept the men of Cannae in Sicily for twelve years is ended.\n\nThose who stayed on the island may go home.',
  options: [
    { label: 'Take your discharge and go home.', hint: homeHint, effect: (s) => { mark(s, 'release'); return goHome(s); } },
    { label: 'Sign on again.', hint: () => `You stay in the legions (officers' regard ${sgn(CANN.againRegard)})`, effect: (s) => { mark(s, 'release'); return signOn(s); } },
  ],
};

// —— every man of Cannae: the decree at home, and the ranks filled in Sicily (R489) ——
/** The years the decree can still find a man: from the consuls of 215 BC who brought it, while the war lasts, until
 *  Scipio took the legions to Africa (Livy 29.24). */
const decreeYears = (s: GameState): boolean => warOn(s) && at(s, -215, 3) && s.year <= -205;
const reditusQueued = (s: GameState): boolean => s.pending.some((e) => e.eventId === 'cann_reditus');
/** A man of Cannae at home (flags.cannHome) meets the decree once it has passed and he is free to hear it: in Rome, not
 *  a soldier, out of office, not an exile or a captive. Too late (the war over, or 204 BC), the flag simply goes. */
function reditusDue(s: GameState): boolean {
  const how = s.flags.cannHome;
  if (!how) return false;
  if (s.player.soldier || !warOn(s) || s.year > -205) { delete s.flags.cannHome; return false; }
  if (reditusQueued(s)) return true;
  const pc = player(s);
  if (!at(s, -215, 3) || !s.player.inRome || pc.exiled || s.sflags.capt || (pc.currentOffice && pc.currentOffice !== 'military_tribune')) return false;
  s.pending.push({ eventId: 'cann_reditus', ctx: { how: how === 1 ? 'eques' : 'captivus' } });
  return true;
}
/** A soldier whose legion lies in Sicily in the decree's years is asked once whether he will go over to the legions of
 *  Cannae (flags.cannSuppAsked, kept when his service ends: he is asked once in his life). */
function supplementumDue(s: GameState): boolean {
  const sol = s.player.soldier;
  if (!sol || sol.province !== 'sicilia' || s.flags.cannRanks || s.flags.cannensis || s.flags.cannSuppAsked || !decreeYears(s)) return false;
  if (s.pending.some((e) => e.eventId.startsWith('cann_'))) return true;
  s.flags.cannSuppAsked = 1;
  s.pending.push({ eventId: 'cann_supplementum', ctx: {} });
  return true;
}
/** Into the legions of Cannae from home: a soldier of the legions in Sicily, under their decree. */
function enrolHome(s: GameState, eques: boolean): void {
  delete s.flags.cannHome;
  enlist(s, 'sicilia');
  s.flags.cannensis = 1;
  mark(s, 'decree');
  history(s, eques ? 'rode out with the eight legions to Cannae, lived, and was sent to Sicily with the legions of Cannae, to serve until Hannibal was out of Italy.' : 'came home from Hannibal\'s camp and was sent to Sicily with the legions of Cannae, to serve until Hannibal was out of Italy.');
  log(s, 'You are sent to Sicily with the legions of Cannae.', 'bad');
}
const stayOdds = (s: GameState): number => fx.checkChance(s, 'intrigue', CANN.stayDiff);

ev.cann_reditus = {
  id: 'cann_reditus', image: '⛓', title: () => 'The Decree Finds You',
  valid: (s) => !!s.flags.cannHome && !s.player.soldier && player(s).alive && !player(s).exiled && decreeYears(s),
  text: (_s, c) => (c.how === 'eques'
    ? 'The Senate has decided what is to be done with the men who lived through Cannae. They are to be made into two legions and shipped to Sicily, and they will serve there until Hannibal is out of Italy: no leave, no discharge, and no winter quarters in any town. The decree does not spare the horsemen. The young men who rode out with the consuls, and rode away from the ring, are to go with the foot, and the fathers have not asked whose sons they are.\n\nA slave of the consul\'s brings the summons to your door.'
    : 'You came home from Hannibal\'s camp, and the city has not forgiven you for it. The Senate would not buy back the men who laid down their arms at Cannae, and it has sent every man of that army it can find to Sicily: two legions that will serve there until Hannibal is out of Italy, with no leave and no discharge. Your name is on the list.\n\nA slave of the consul\'s brings the summons to your door.'),
  options: [
    {
      label: 'Go to Sicily with the men of Cannae.',
      hint: () => `You serve in the ranks of the legions of Cannae in Sicily, with no discharge until Hannibal is out of Italy (dignitas ${sgn(CANN.reditDig)}, stress ${sgn(CANN.reditStress)})`,
      effect: (s, c) => {
        const eques = c.how === 'eques';
        enrolHome(s, eques);
        return fx.join(eques ? 'You cross the strait with the rest, a knight among men who once marched behind your horse. In Sicily the legions of Cannae camp where the Senate tells them, and dig' : 'You cross the strait with men you last saw in Hannibal\'s stockade. Nobody asks how you got out. In Sicily the legions of Cannae camp where the Senate tells them, and dig', fx.dignitas(s, CANN.reditDig), fx.stress(s, CANN.reditStress));
      },
    },
    {
      label: 'Stay in Rome, and trust your family\'s friends among the fathers.',
      hint: (s, c) => `Intrigue check ${pct(stayOdds(s))}: the fathers look the other way (dignitas ${sgn(CANN.stayDig)}); otherwise the censors strike you from your tribe${c.how === 'eques' ? ' and take your public horse' : ''} (dignitas ${sgn(CANN.markDig)}, popularity ${sgn(CANN.markPop)})`,
      effect: (s, c) => {
        delete s.flags.cannHome;
        if (fx.roll(s, stayOdds(s))) return fx.join('An old friend of your father\'s has a word with the consul, and your name comes off the list as quietly as it went on. People notice who is still in Rome', fx.dignitas(s, CANN.stayDig));
        history(s, 'was struck from his tribe by the censors for staying at home when the decree sent the men of Cannae to Sicily.');
        log(s, `${fullName(player(s))} is struck from his tribe by the censors.`, 'bad');
        return fx.join(`Your father's friends cannot help you. The censors strike you from your tribe${c.how === 'eques' ? ' and take your public horse' : ''}, and read out your name with the men who stayed at home while Rome fought for its life`, fx.dignitas(s, CANN.markDig), fx.popularity(s, CANN.markPop));
      },
    },
  ],
};

ev.cann_supplementum = {
  id: 'cann_supplementum', image: '🏕️', title: () => 'The Legions of Cannae Are Short of Men',
  valid: (s) => !!s.player.soldier && s.player.soldier.province === 'sicilia' && !s.flags.cannensis && player(s).alive && decreeYears(s),
  text: () => 'The two legions of Cannae camp apart from the rest of the army in Sicily, and they are short of men. The Senate has sent them the young men the censors struck off for shirking their service, to serve on foot under the same decree, and the praetor is filling the rest of their ranks from the other legions on the island.\n\nYour centurion will not order any man to go. The men who go over will serve until Hannibal is out of Italy, and not a day less.',
  options: [
    {
      label: 'Go over to the legions of Cannae.',
      hint: () => `You serve under their decree, with no discharge until Hannibal is out of Italy (officers' regard ${sgn(CANN.suppRegard)}, renown ${sgn(CANN.suppRenown)})`,
      effect: (s) => {
        s.flags.cannensis = 1;
        mark(s, 'decree');
        history(s, 'went over to the legions of Cannae in Sicily, to serve under their decree.');
        log(s, 'You go over to the legions of Cannae.', 'info');
        return fx.join('You carry your kit across the camp to the men nobody else will share a fire with. They look you over and make room', regard(s, CANN.suppRegard), renown(s, CANN.suppRenown));
      },
    },
    {
      label: 'Stay with your own legion.',
      hint: () => `Nothing changes (bond ${sgn(CANN.suppBond)} with your tentmates)`,
      effect: (s) => fx.join('You stay where you are. Your tentmates are glad of it, and say so', bond(s, CANN.suppBond)),
    },
  ],
};

// —— the staff officer who reached Canusium ——
ev.cann_oath = {
  id: 'cann_oath', image: '🗡', title: () => 'The Oath at Canusium',
  valid: (s) => player(s).alive && !player(s).exiled && !s.sflags.capt,
  text: (s) => `Some ten thousand men have come into Canusium from the field, and the command has fallen on two young tribunes, Appius Claudius and ${living(s, 'africanus') ? 'Publius Scipio, who is nineteen' : 'a young Scipio'}. Then Furius Philus comes into their council with news. Lucius Caecilius Metellus and a knot of young nobles are saying the Republic is finished. They mean to take ship and go and serve some king overseas.\n\nScipio is on his feet. Whoever wants to save the Republic, he says, should take up his sword and come with him.`,
  options: [
    {
      label: 'Go with Scipio, sword drawn.',
      hint: (s) => `Dignitas ${sgn(CANN.oathDig)}, stress ${sgn(CANN.oathStress)}${opinionHint(s, 'africanus', CANN.oathScipio)}`,
      effect: (s) => {
        history(s, 'stood with Scipio in Metellus\' doorway at Canusium.');
        return fx.join('You stand behind him in Metellus\' doorway while he holds his sword over their heads. He swears by Jupiter that he will not desert the Republic nor let any other citizen desert it, and makes each of them swear the same. Nobody there forgets who stood in that doorway', fx.dignitas(s, CANN.oathDig), fx.stress(s, CANN.oathStress), opinion(s, 'africanus', CANN.oathScipio, 'Stood with him at Canusium'));
      },
    },
    {
      label: 'Go to Metellus first, and talk him out of it before Scipio comes.',
      hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', CANN.talkDiff))}: they give it up, and owe you for it (dignitas ${sgn(CANN.talkDig)}, influence ${sgn(CANN.talkInfluence)}); otherwise Scipio finds you among them, and you swear at his sword's point with the rest (dignitas ${sgn(CANN.talkDigFail)}${opinionHint(s, 'africanus', CANN.talkScipio)})`,
      effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', CANN.talkDiff))) return fx.join('Rome has lost a battle, you tell them, not a war, and a man who runs to a king now will be running all his life. By the time Scipio reaches the door they are ashamed of it, and grateful to you for not saying so', fx.dignitas(s, CANN.talkDig), fx.influence(s, CANN.talkInfluence));
        return fx.join('They are still arguing when Scipio comes through the door with his sword out, and he does not ask why you are there', fx.dignitas(s, CANN.talkDigFail), opinion(s, 'africanus', CANN.talkScipio, 'Was found among Metellus\' young men at Canusium'));
      },
    },
    {
      label: 'Stay with the men in the camp.',
      hint: () => `Stress ${sgn(CANN.tentStress)}`,
      effect: (s) => fx.join('You see to the wounded and the watch. In the morning everyone knows what Scipio did in the night', fx.stress(s, CANN.tentStress)),
    },
  ],
};

Object.assign(EVENTS, ev);
