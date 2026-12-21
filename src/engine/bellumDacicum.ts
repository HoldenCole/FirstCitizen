// Trajan's Dacian wars for a young man (Round 473). Hadrian, Trajan's ward, served his first commands as a military
// tribune of the second legion Adiutrix and then, at the end of Domitian's reign, in Lower Moesia: both on the Danube
// (Historia Augusta, Hadrian 2.2–3). A young man of a senatorial or equestrian house, eighteen to twenty-six and free,
// is offered a tribune's place under the legate of Moesia in the first months of each of Trajan's two wars (AD 101 to
// 102 and 105 to 106), once each, as Vespasian's officers were chosen for Judaea (engine/postings.ts, R451); he can
// also ask Caesar for a broad-stripe tribunate himself (engine/imperial.ts petition_post), which sends him to a war
// province. A man who serves there, as an officer or in the ranks of a legion posted to Moesia (engine/histwars.ts
// routSeat), lives four days of the war as Dio tells them, each once in a game:
// - Tapae, AD 101: before the battle a great mushroom was brought to Trajan with a message written on it in Latin: the
//   Buri and the other allies advised him to turn back and keep the peace. He fought, and saw many wounded; when the
//   bandages ran out he cut up his own clothing for them, and ordered an altar raised for the dead, with rites every
//   year (Dio 68.8.1–2).
// - The bridge, AD 105: Apollodorus' bridge over the Danube, twenty piers of squared stone a hundred and fifty feet high
//   above their foundations and sixty wide, a hundred and seventy feet apart, joined by arches, built where the river
//   narrows and runs deep and fast over a muddy bed (Dio 68.13.1–5).
// - The king's death, AD 106: with his capital and his country taken, Decebalus killed himself rather than be caught,
//   and his head was carried to Rome (Dio 68.14.3); the decurion of horse who reached him, Tiberius Claudius Maximus,
//   brought the head to Trajan, as his tombstone at Philippi says (AE 1969/70, 583).
// - The treasure, AD 106: Decebalus had turned the river Sargetia aside below his palace with the labour of captives,
//   buried silver, gold and precious things in its bed under stones and earth, let the river back over them, hidden his
//   robes in caves, and killed the captives; his companion Bicilis, who knew, was taken and showed where (Dio 68.14.4–5).
//   A house that made Bicilis its guest-friend when the king's envoys stood before the Senate in AD 102
//   (engine/romeVisitors.ts vis_dacians) is known to him, and he trusts it; so is one that knows him by any other road.
// The commander of the war has its own chapters (engine/histwars.ts) and sees none of these.
import type { GameState, Person, War } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { chapterFought, routSeat } from './histwars';
import { governorOf } from './provstate';
import { joinStaff } from './provinces';
import { reigningPrinceps } from './court';
import { absMonth } from './courts';
import { exterus, knowExterus } from './exteri';
import { addOpinion, age, player, sgn, shortName } from './util';
import { clamp } from './rng';
import * as fx from './effects';

const pct = (p: number): string => `${Math.round(p * 100)}%`;
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;

/** The odds and effects (the hints read these). */
export const DAC = {
  minAge: 18, maxAge: 26,
  /** the offer comes in the first months of each war's first year (January to April), before its battles */
  offerTo: 3,
  /** the two wars: the year the offer comes, and the year the tribune's service ends */
  wars: [{ year: 101, until: 102 }, { year: 105, until: 106 }],
  /** what the legate adds to his opinion of a man who comes out to his war, beside joinStaff's 5 */
  favour: 5,
  // after Tapae
  tapCloakCaesar: 5, tapCloakDig: 1, tapCloakRenown: 3,
  tapCarryHealth: -5, tapCarryStress: 4, tapCarryDig: 2, tapCarryBond: 5,
  tapSleepStress: -3,
  // the bridge
  ponsDc: 9, ponsHealth: -5, ponsCaesar: 4, ponsRenown: 3, ponsFailStress: 3,
  ponsAskDc: 10, ponsAskFailStress: 1,
  ponsBankStress: -2,
  // the king's death
  rexDc: 10, rexDig: 4, rexCaesar: 3, rexRenown: 5, rexFall: -10,
  rexHoldStress: 2, rexHoldDig: 1, rexHoldRegard: 3,
  // the treasure
  thesDc: 10, thesFriend: 0.2, thesCaesar: 5, thesDig: 3, thesFailStress: 4, thesFailCaesar: -2,
  thesHandCaesar: 2, thesHandStress: 2,
  thesTake: 5_000, thesCaught: 0.25, thesCaughtCaesar: -15,
  /** a beat is lived by a man who is there within this many months of it */
  near: 2,
} as const;

/** The provinces of the Danube war: Moesia, where the war is fought, and Dacia once it is a province. */
const DANUBE = ['moesia', 'dacia'];
const dacianWar = (s: GameState): War | undefined => s.world.wars.find((w) => w.hist === 'dacia');
/** Trajan, reigning: the war is his, and the scenes are of what he did. */
const trajan = (s: GameState): Person | undefined => { const pr = reigningPrinceps(s); return pr?.hist === 'trajan_f' ? pr : undefined; };
const alive = (s: GameState, key: string): boolean => Object.values(s.people).some((p) => p.hist === key && p.alive);
const stands = (s: GameState, id: string): boolean => !!POWER_DEFS[id] && powerExists(POWER_DEFS[id], s.year) && !s.foreign?.[id]?.gone;

type Seat = 'staff' | 'ranks';
/** Where the player serves in the Dacian war: its officers or its ranks (engine/histwars.ts routSeat) while it burns,
 *  and after its last battle while he is still posted on the Danube. Not its commander, nor Caesar himself. */
export function seatOf(s: GameState): Seat | undefined {
  const pc = player(s);
  if (!pc?.alive || pc.exiled || s.princepsId === s.playerId || s.player.command) return undefined;
  const war = dacianWar(s);
  if (war) return routSeat(s, war);
  if (DANUBE.includes(s.player.soldier?.province ?? '')) return 'ranks';
  if (DANUBE.includes(s.player.staffPost?.province ?? '') || DANUBE.includes(s.player.post?.province ?? '')) return 'staff';
  return undefined;
}

// —— the offer ——

/** The offer stands: Trajan's Dacian war burns with Trajan reigning and a legate of Moesia to serve under, and the
 *  player is a young man of eighteen to twenty-six of a senatorial or equestrian house, not yet a senator, free, in no
 *  other service. */
export function dacianMayAsk(s: GameState): boolean {
  const pc = player(s);
  if (!pc.alive || pc.exiled || pc.senator || s.princepsId === s.playerId || age(s, pc) < DAC.minAge || age(s, pc) > DAC.maxAge) return false;
  if (s.player.staffPost || s.player.command || s.player.soldier || s.player.post || pc.currentOffice || s.player.candidacy) return false;
  if (s.sflags.studyAt) return false; // at his studies abroad until the course is done (engine/education.ts, R483)
  if (s.families[s.playerFamilyId].prestige < 25 && !s.flags.equestrian) return false;
  return !!trajan(s) && !!dacianWar(s) && !!governorOf(s, 'moesia');
}

/** January to April of AD 101 and of AD 105: the legate of Moesia's offer, once for each war (flags dacTrib<year>). */
function offer(s: GameState): void {
  const w = DAC.wars.find((x) => x.year === s.year);
  if (!w || s.month > DAC.offerTo || s.flags[`dacTrib${w.year}`] !== undefined || !dacianMayAsk(s)) return;
  s.flags[`dacTrib${w.year}`] = s.year;
  s.pending.push({ eventId: 'dac_tribunus', ctx: { gov: governorOf(s, 'moesia')!.id, until: w.until } });
}

// —— the four days ——

/** A day of the war: whether it has come (the month it was first seen is kept in flags dacAt_<id>), whether only an
 *  officer lives it, and whether a man who comes later still can (`late`: the bridge stands all summer). */
interface Day { id: string; staffOnly?: boolean; late?: boolean; due: (s: GameState) => boolean }
const won = (s: GameState, ch: string): boolean => s.sflags[`hwc_dacia_${ch}`] === 'won';
const DAYS: Day[] = [
  // the month Tapae is fought, and a month or two after
  { id: 'dac_tapae', due: (s) => chapterFought(s, 'dacia', 'tapae') && s.year <= 102 },
  // the year of the bridge, in the building season
  { id: 'dac_pons', late: true, due: (s) => s.year === 105 && s.month >= 2 && s.month <= 9 },
  // the fall of Sarmizegetusa
  { id: 'dac_rex', due: (s) => won(s, 'sarmizegetusa') },
  // the month after the king's death
  { id: 'dac_thesaurus', staffOnly: true, due: (s) => won(s, 'sarmizegetusa') && s.flags.dacAt_dac_rex !== undefined && absMonth(s) > s.flags.dacAt_dac_rex },
];

/** The player can live the day now: he serves in the war (an officer for the treasure), Trajan reigns, and the day
 *  came no more than DAC.near months ago (any time in its season for the bridge). */
function canLive(s: GameState, d: Day): boolean {
  const seat = seatOf(s);
  if (!seat || (d.staffOnly && seat !== 'staff') || !trajan(s)) return false;
  const at = s.flags[`dacAt_${d.id}`];
  return at !== undefined && (!!d.late || absMonth(s) - at <= DAC.near);
}
const stillOn = (id: string) => (s: GameState): boolean => !!seatOf(s) && !!trajan(s) && (id !== 'dac_thesaurus' || seatOf(s) === 'staff');

function days(s: GameState): void {
  for (const d of DAYS) {
    if (s.flags[d.id] !== undefined || !d.due(s)) continue;
    s.flags[`dacAt_${d.id}`] ??= absMonth(s);
    if (!canLive(s, d) || s.pending.some((p) => p.eventId.startsWith('dac_'))) continue;
    s.flags[d.id] = s.year;
    s.pending.push({ eventId: d.id, ctx: {} });
    return; // one day of the war a month
  }
}

export function bellumDacicumMonthly(s: GameState): void {
  if (s.gameOver || s.year < 101 || s.year > 107) return;
  offer(s);
  days(s);
}

// —— helpers for the scenes ——

/** Caesar's opinion of an officer: "Caesar's opinion +5". */
function caesar(s: GameState, d: number, why?: string): string {
  const pr = trajan(s);
  if (!pr) return '';
  addOpinion(pr, d, why);
  return `Caesar's opinion ${sgn(d)}`;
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
  return `your tentmates' bond ${sgn(n)}`;
}
const officer = (s: GameState): boolean => seatOf(s) !== 'ranks';
/** Bicilis is the house's guest-friend (made when the king's envoys came to Rome, or by any other road), or in its
 *  record of the world. */
const knowsBicilis = (s: GameState): boolean => (s.foreign?.dacians?.friend ?? '').startsWith('Bicilis') || !!exterus(s, 'dacians', 'Bicilis');
const thesOdds = (s: GameState): number => clamp(fx.checkChance(s, 'intrigue', DAC.thesDc) + (knowsBicilis(s) ? DAC.thesFriend : 0), 0.05, 0.95);

const EV: Record<string, EventDef> = {
  dac_tribunus: {
    id: 'dac_tribunus', image: '⚔', title: (_s, c) => (Number(c.until) >= 106 ? 'Tribunes for Dacia' : 'A Tribune for the Danube'),
    valid: (s, c) => dacianMayAsk(s) && governorOf(s, 'moesia')?.id === String(c.gov),
    text: (s, c) => {
      const g = s.people[String(c.gov)];
      const gn = g ? shortName(g) : 'the legate of Moesia';
      const kin = alive(s, 'hadrian') ? ' Caesar\'s young kinsman Hadrian served two tribunates on this river, in Pannonia and in Moesia, before he was twenty-two.' : '';
      const again = s.flags.dacTribServed !== undefined ? '\n\nYou know the river, and the legate knows your name from the last war.' : '';
      if (Number(c.until) >= 106) {
        return `A letter comes from the Danube. Decebalus has broken the peace: he has been buying arms, taking in deserters and making war on his neighbours, and the Senate has declared him an enemy again. Caesar is going back to the river, where his architect is throwing a bridge of stone across it, and ${gn}, who commands the legions of Moesia under him, wants young officers.\n\nA friend of your house has put your name forward for a tribune's place in one of his legions.${again}`;
      }
      return `A letter comes from the Danube. Caesar is going to the river himself this spring to settle with Decebalus, the Dacian king whom Domitian paid to keep the peace, and ${gn}, who commands the legions of Moesia under him, is choosing young men of good family for tribunes. A friend of your house has put your name forward.\n\nA young man of a senatorial house serves his first years as a tribune of a legion.${kin}`;
    },
    options: [
      { label: 'Go out to the Danube as a tribune.',
        hint: (s, c) => `On ${s.people[String(c.gov)] ? shortName(s.people[String(c.gov)]) : 'the legate'}'s staff in Moesia until the end of AD ${Number(c.until)}, with battles in the campaigning season; his opinion +${DAC.favour + 5}. Rome's actions close until you come home`,
        effect: (s, c) => {
          const g = s.people[String(c.gov)];
          const before = g.opinion;
          joinStaff(s, g, 'moesia', 'tribune');
          s.player.staffPost!.untilYear = Number(c.until);
          addOpinion(g, DAC.favour, 'you came out to the Dacian war as a tribune');
          s.flags.dacTribServed = s.year;
          const pc = player(s);
          s.player.houseHistory.push(`AD ${s.year}: ${pc.praenomen} ${pc.nomen} went out to Trajan's Dacian war as a military tribune under ${shortName(g)}.`);
          const d = g.opinion - before;
          return `You ride for Moesia as military tribune under ${shortName(g)}, until the end of AD ${Number(c.until)}. His opinion ${sgn(d)}.`;
        } },
      { label: 'Stay in Rome.', hint: (s) => `Nothing changes: the legions fight the campaign of AD ${s.year} without you`, effect: () => 'You thank him and stay in Rome. The war will be fought without you.' },
    ],
  },

  dac_tapae: {
    id: 'dac_tapae', image: '⚔', title: () => 'After Tapae', valid: stillOn('dac_tapae'),
    text: (s) => {
      const battle = won(s, 'tapae')
        ? 'Then Caesar went on to Tapae, and the legions broke the Dacian army there in a storm of rain and hail.'
        : 'Then Caesar went on to Tapae, where the Dacians held the pass in a storm of rain and hail, and the legions fell back to their camp.';
      const you = officer(s)
        ? 'You were in the saddle from dawn to dark with the legate\'s orders, and you are not hurt.'
        : 'Your cohort stood in the front line against the long curved blades, and half your tent-party is in the surgeons\' lines.';
      return `Before the battle a great mushroom was brought into the camp and carried to Caesar's tent. Someone had scratched a message on its cap in Latin letters: the Buri and Rome's other allies beyond the river begged Caesar to turn back and keep the peace. The army laughed at it for a day.\n\n${battle} The wounded came down from the pass all night, more of them than the surgeons had bandages for, and when the linen ran out Caesar had his own clothes cut into strips. He has ordered an altar raised to the dead, with rites for them every year.\n\n${you}`;
    },
    options: [
      { label: 'Give your own cloak for bandages, as Caesar did.',
        hint: (s) => (officer(s) ? `Caesar's opinion +${DAC.tapCloakCaesar}, Dignitas +${DAC.tapCloakDig}` : `Renown +${DAC.tapCloakRenown}`),
        effect: (s) => (officer(s)
          ? fx.join('You cut your cloak into strips in front of the surgeons\' tent. Caesar, going by in his tunic, sees it, and asks your name', caesar(s, DAC.tapCloakCaesar, 'gave his cloak for bandages after Tapae'), fx.dignitas(s, DAC.tapCloakDig))
          : fx.join('You tear your cloak into strips for the men of your century. Your centurion sees it and says nothing, which from him is a great deal', renown(s, DAC.tapCloakRenown))) },
      { label: 'Carry the wounded down from the pass until dawn.',
        hint: (s) => `Health ${sgn(DAC.tapCarryHealth)}, Stress +${DAC.tapCarryStress}; ${officer(s) ? `Dignitas +${DAC.tapCarryDig}` : `your tentmates' bond +${DAC.tapCarryBond}`}`,
        effect: (s) => fx.join('All night you go up the track with a litter and come down with a man on it, until the rain stops and you cannot tell the dead from the sleeping', fx.health(s, DAC.tapCarryHealth), fx.stress(s, DAC.tapCarryStress), officer(s) ? fx.dignitas(s, DAC.tapCarryDig) : bond(s, DAC.tapCarryBond)) },
      { label: 'Sleep while you can: the war is not over.',
        hint: () => `Stress ${sgn(DAC.tapSleepStress)}`,
        effect: (s) => fx.join('You roll yourself in your cloak under a cart and sleep through the groaning. In the morning the altar is going up', fx.stress(s, DAC.tapSleepStress)) },
    ],
  },

  dac_pons: {
    id: 'dac_pons', image: '🏛', title: () => 'The Bridge at Drobeta', valid: stillOn('dac_pons'),
    text: (s) => {
      const st = s.sflags.hwc_dacia_bridge;
      const now = st === 'won'
        ? 'The bridge is finished, and Caesar has led the army over it into Dacia. The working parties are still at the timber of the last arches.'
        : st === 'lost'
          ? 'The river rose in the spring and took the scaffolding of three arches with it, and the army has crossed on boats. Apollodorus is building the arches again.'
          : 'The last arches are going up, and Caesar means to lead the army over them into Dacia this summer.';
      const you = officer(s) ? 'Caesar comes down to the works every morning, and the officers who are seen there are remembered.' : 'Your cohort has been taken off the line to haul timber.';
      return `Caesar's architect, Apollodorus of Damascus, is bridging the Danube below the gorges, where the river narrows and runs deep and fast over a bed of mud. Twenty piers of squared stone stand in the water, each sixty feet broad and a hundred and fifty high above its foundations, a hundred and seventy feet apart, and arches spring between them. Men say nothing like it has ever been built.\n\n${now} ${you}`;
    },
    options: [
      { label: 'Take a turn in the cold water with the working parties.',
        hint: (s) => `Health ${sgn(DAC.ponsHealth)}; Stewardship check (${pct(fx.checkChance(s, 'stewardship', DAC.ponsDc))}): ${officer(s) ? `Caesar's opinion +${DAC.ponsCaesar}` : `Renown +${DAC.ponsRenown}`}; else Stress +${DAC.ponsFailStress}`,
        effect: (s) => {
          const ok = fx.roll(s, fx.checkChance(s, 'stewardship', DAC.ponsDc));
          if (ok) return fx.join('Up to your chest in the river, you get a stuck caisson moving with ropes and shouting, and the engineers ask for you by name the next day', fx.health(s, DAC.ponsHealth), officer(s) ? caesar(s, DAC.ponsCaesar, 'worked in the river at the Danube bridge') : renown(s, DAC.ponsRenown));
          return fx.join('The current takes a beam out of your hands and nearly takes you with it. You are pulled out blue with cold', fx.health(s, DAC.ponsHealth), fx.stress(s, DAC.ponsFailStress));
        } },
      { label: 'Ask Apollodorus how he sets stone in running water.',
        hint: (s) => `Learning check (${pct(fx.checkChance(s, 'learning', DAC.ponsAskDc))}): Learning +1; else a short answer, Stress +${DAC.ponsAskFailStress}`,
        effect: (s) => (fx.roll(s, fx.checkChance(s, 'learning', DAC.ponsAskDc))
          ? fx.join('He draws it for you in the mud with a stick: the timber boxes sunk and pumped dry, the footings laid in them, the stone dressed on the bank to fit. He talks for an hour, a Syrian who has no time for fools and decides you are not one', fx.improve(s, 'learning'))
          : fx.join('He looks at you as if you were a mule that had spoken, and goes back to his drawings', fx.stress(s, DAC.ponsAskFailStress))) },
      { label: 'Keep to your own duties on the bank.',
        hint: () => `Stress ${sgn(DAC.ponsBankStress)}`,
        effect: (s) => fx.join('You watch it go up from the bank, a pier at a time, and write home about it', fx.stress(s, DAC.ponsBankStress)) },
    ],
  },

  dac_rex: {
    id: 'dac_rex', image: '👑', title: () => 'The King\'s Head', valid: stillOn('dac_rex'),
    text: (s) => `Sarmizegetusa has fallen, and Decebalus was not in it. He got out with a few horsemen before the end and rode for the mountains, and Caesar has sent the cavalry after him with orders to bring him in alive.\n\n${officer(s) ? 'The pursuit wants officers who can ride. So does the city, where the Dacian nobles who stayed behind are sitting in their houses waiting to learn what Rome will do with them.' : 'Your cohort is told off to guard the captives in the city, but the cavalry are short of men who can ride, and their decurions are asking for volunteers.'}`,
    options: [
      { label: 'Ride with the cavalry after the king.',
        hint: (s) => `Martial check (${pct(fx.checkChance(s, 'martial', DAC.rexDc))}): ${officer(s) ? `Dignitas +${DAC.rexDig}, Caesar's opinion +${DAC.rexCaesar}` : `Renown +${DAC.rexRenown}`}; else a fall in the mountains, Health ${sgn(DAC.rexFall)}`,
        effect: (s) => {
          if (!fx.roll(s, fx.checkChance(s, 'martial', DAC.rexDc))) return fx.join('On the third day your horse goes down on a scree slope and you with it. You hear the end of it in a shepherd\'s hut, with your leg bound to a plank: the king cut his own throat under an oak as the troopers came up', fx.health(s, DAC.rexFall));
          return fx.join('You are with the troopers when they find him in a clearing, on his knees under an oak with a curved knife in his hand. He cuts his own throat before they can reach him. A decurion of the Pannonian horse, Tiberius Claudius Maximus, carries the head to Caesar, and it goes on to Rome',
            officer(s) ? fx.dignitas(s, DAC.rexDig) : renown(s, DAC.rexRenown), officer(s) ? caesar(s, DAC.rexCaesar, 'rode in the pursuit of Decebalus') : '');
        } },
      { label: 'Stay and hold the city.',
        hint: (s) => `Stress +${DAC.rexHoldStress}; ${officer(s) ? `Dignitas +${DAC.rexHoldDig}` : `officers' regard +${DAC.rexHoldRegard}`}`,
        effect: (s) => fx.join('You spend the days among sullen men in fur caps and the nights listening for fire. When the head of their king is carried through the gate on a spear, nobody in the city makes a sound', fx.stress(s, DAC.rexHoldStress), officer(s) ? fx.dignitas(s, DAC.rexHoldDig) : regard(s, DAC.rexHoldRegard)) },
    ],
  },

  dac_thesaurus: {
    id: 'dac_thesaurus', image: '💰', title: () => 'The Gold under the River', valid: stillOn('dac_thesaurus'),
    text: (s) => {
      // the envoys' lodging in Rome (engine/romeVisitors.ts vis_dacians) is one road to him; the guest-friend lists
      // (engine/hospites.ts) are others
      const known = !knowsBicilis(s) ? ''
        : (s.foreign?.dacians?.friend ?? '').startsWith('Bicilis, the king') ? ' You know him: he drank with you in Rome when the king\'s envoys came to beg for peace, and he knows you at once.'
          : ' You know him, and he knows you at once.';
      return `A Dacian noble taken in the mountains has asked to be brought before Caesar's officers. He is Bicilis, who was the king's companion and knew his secrets.${known}\n\nHe says he knows where Decebalus hid his gold. The king turned the river Sargetia out of its bed below his palace with the labour of captives, dug a pit in the dry bed, filled it with silver and gold and other precious things, covered them with stones and earth, and let the river back over them; his robes and the rest he hid in caves. Then he killed the captives who had done the work, so that no one could tell. Bicilis knows, and wants his life.`;
    },
    options: [
      { label: 'Promise him his life, and let him lead you to the place.',
        hint: (s) => `${pct(thesOdds(s))} he leads you true (Intrigue check${knowsBicilis(s) ? `, +${pct(DAC.thesFriend)} because he knows you` : ''}): Caesar's opinion +${DAC.thesCaesar}, Dignitas +${DAC.thesDig}; else a week in the wrong valleys, Stress +${DAC.thesFailStress} and Caesar's opinion ${sgn(DAC.thesFailCaesar)}`,
        effect: (s) => {
          const ok = fx.roll(s, thesOdds(s));
          if (stands(s, 'dacians')) knowExterus(s, 'dacians', 'Bicilis', 'met', { note: ok ? 'showed you where Decebalus hid his gold under the river Sargetia in AD 106, for his life' : 'led you a week through the wrong valleys in AD 106, looking for the king\'s gold' });
          if (ok) return fx.join('He takes you up the valley to a bend where the river runs over a bed of new stones. The engineers turn it aside again, and by evening the soldiers are lifting out gold by the basketful. Caesar keeps his word to Bicilis because you gave it', caesar(s, DAC.thesCaesar, 'found Decebalus\' treasure under the Sargetia'), fx.dignitas(s, DAC.thesDig));
          return fx.join('He leads you up one valley and down another for a week, and swears at every bend that it was here. Someone else finds the place in the end, with another prisoner', fx.stress(s, DAC.thesFailStress), caesar(s, DAC.thesFailCaesar));
        } },
      { label: 'Hand him over to the questioners.',
        hint: () => `Caesar's opinion +${DAC.thesHandCaesar}, Stress +${DAC.thesHandStress}`,
        effect: (s) => fx.join('The questioners have it out of him by morning. You hear him through the tent wall half the night. The gold comes out of the river all the same, and Caesar is told who sent him the prisoner', caesar(s, DAC.thesHandCaesar), fx.stress(s, DAC.thesHandStress)) },
      { label: 'Let him lead you, and keep back a share of what comes out of the river.',
        hint: () => `+${den(DAC.thesTake)}; ${pct(DAC.thesCaught)} that Caesar hears of it (Caesar's opinion ${sgn(DAC.thesCaughtCaesar)})`,
        effect: (s) => {
          if (stands(s, 'dacians')) knowExterus(s, 'dacians', 'Bicilis', 'met', { note: 'showed you where Decebalus hid his gold under the river Sargetia in AD 106' });
          const caught = fx.roll(s, DAC.thesCaught);
          return fx.join('Gold is lifted out of the river by the basketful, and not every basket reaches the tally clerks. Some of it goes home in your baggage', fx.money(s, DAC.thesTake),
            caught ? fx.join('A clerk talks. Caesar says nothing to you about it, and never will', caesar(s, DAC.thesCaughtCaesar, 'kept back some of the Dacian king\'s gold')) : '');
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
