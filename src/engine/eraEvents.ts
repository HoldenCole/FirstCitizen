import { isCaptive } from './captiveState';
import { onThrone } from './whoNow';
import { CIVIL, throneStage, sceneryReady } from './throneRoad';
import { owesEither } from './owing';
import { stageEdge } from './stageEdge';
import { isWard } from './childState';
import type { GameState, Person } from './types';
import { tooYoung, tooYoungWhy } from './heirAge';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, rand } from './rng';
import { edge, noteFight } from './manus'; // what fighting has taught him (R885)
import { minus, player, shortName, stat, addOpinion, gentes } from './util';
import * as fx from './effects';
import { exilePlayer, sentenceWords } from './courts';
import { playerDies } from './family';
import { civilBattleOdds, civilWarOdds, cwTheatre } from './era';
import { TACTICS, type Tactic } from './military';
import { dynastCivilHint, dynastCivilWar } from './dynastState';
import { imperialNames } from './factionNames';
import { heirNote, hostisNote } from './heirNote';
import { SPARED, beneathNotice, beneathWhy, campCaesar, legionSide } from './civilwar';
import { STOOD_THIRD, THIRD_CENTURY } from '../data/imperium';
import { livesAt } from './place';
import { RISINGS, figure, playerProvinces, risingWho, ruler } from './timeline';
import { provinceNameIn } from '../data/world';
import { age, rankOf } from './util';
import { caesarInRome } from './presence';
import { sharedWith } from './una';
import { streetMan } from './ownClass';
import { whose as poss } from '../data/whose';

const pct = (p: number) => `${Math.round(p * 100)}%`;

/** The edge of a province, as his legions go over it (R570). Only Cisalpine Gaul ended at the Rubicon: from the lands beyond
 *  the Alps the road comes down into Italy, and from the rest it is a sea. '' is a man who was at Rome already. */
const BY_ROAD = new Set(['gallia_transalpina', 'pannonia', 'hispania_citerior', 'hispania_ulterior']);
const crossing = (from: string): string => (from === 'gallia_cisalpina' ? 'At dawn your legions wade across the little river that marks the edge of your province.'
  : from === '' || from === 'italia' ? 'At dawn your legions turn round, and take the road to Rome. No army may come to the city under arms, and the first milestone where that begins to matter is an ordinary one, with a goat on it.'
    : BY_ROAD.has(from) ? 'At dawn your legions break camp and take the road for the Alps. A governor may lead his army as far as the edge of his province. There is a stone there, by the road, and by noon the whole column has gone past it.'
      : 'At dawn your legions go down to the ships. A governor may lead his army as far as the edge of his province, and the edge of yours is the beach. It takes until dark to get the mules aboard.');

// ————— a civil war's first hour and its end, for the men it was not theirs to choose (Round 503; engine/civilwar.ts) —————
// A soldier in the ranks is on his legion's side (legionSide): what he does in the first hour is only his own part in
// it, a small thing either way. A man under 25, outside the Senate or in the ranks (beneathNotice) is neither relegated
// nor fined when his side loses, nor made rich when it wins: a small mark (SPARED).

/** What a soldier's legion does in the war's first hour, for the scene. */
function legionLine(s: GameState): string | undefined {
  const side = legionSide(s);
  if (!side) return undefined;
  const rebel = shortName(s.people[s.sflags.cwRebel]);
  if (side === 'rebel') return `Your legion has chosen already: it is ${rebel}'s, and it marches with him. A man in the ranks goes where its eagle goes.`;
  if (side === 'loyalist') return 'Your legion is in Italy, and stands with those who hold Rome. A man in the ranks goes where its eagle goes.';
  const own = campCaesar(s);
  if (own) return `Your legion is far from all this, and has its own emperor. It has sworn to ${own}, who watches the two of them from the ${own === 'Licinius' ? 'Danube' : 'East'} and has not moved.`;
  return 'Your legion is far from all this. Its commander waits to see which way the news runs, and when it comes the legion will swear to the winner, and you will swear with it.';
}
/** The side a soldier's legion takes, for a hint: "you march with Galba". */
function legionWords(s: GameState): string {
  const side = legionSide(s);
  return side === 'rebel' ? `you march with ${shortName(s.people[s.sflags.cwRebel])}` : side === 'loyalist' ? 'you stand with those who hold Rome' : campCaesar(s) ? `you keep your oath to ${campCaesar(s)}` : 'you wait with your legion, and swear to the winner';
}
/** A soldier's own part in the first hour: his legion's side, and a small thing of his own. */
const RANKS = { cheerBond: 3, askRegard: 2, quietStress: -3 } as const;
function ranksHour(s: GameState, part: 'cheer' | 'ask' | 'quiet'): string {
  const side = legionSide(s) ?? 'neutral';
  const dl = dynastCivilWar(s, side);
  s.sflags.cwSide = side;
  const sol = s.player.soldier!;
  const rebel = shortName(s.people[s.sflags.cwRebel]);
  const mine = side === 'rebel' ? `Your legion is ${rebel}'s, and so are you.` : side === 'loyalist' ? 'Your legion stands with those who hold Rome, and so do you.' : campCaesar(s) ? `Your legion is ${campCaesar(s)}'s, and so are you, and this is not ${campCaesar(s)}'s war.` : 'Your legion waits on the news, and so do you.';
  if (part === 'cheer') {
    sol.bond = clamp(sol.bond + RANKS.cheerBond, 0, 100);
    return fx.join(`${mine} You shout with the rest of the century until your throat is raw`, `Bond +${RANKS.cheerBond}`, dl);
  }
  if (part === 'ask') {
    sol.regard = clamp(sol.regard + RANKS.askRegard, 0, 100);
    return fx.join(`${mine} Your centurion tells you what centurions always tell the men: the pay, and the road`, `Officers' regard +${RANKS.askRegard}`, dl);
  }
  return fx.join(`${mine} You keep your head down and your kit packed`, fx.stress(s, RANKS.quietStress), dl);
}
/** How the new Princeps takes your part in the war he won (npc_princeps): a soldier by his legion's, a man beneath his
 *  notice with a word, and a man of rank as before. An answer the war ended before ('undecided') sat it out. */
function princepsLine(s: GameState, c: Record<string, unknown>): string {
  const won = !!Number(c.won);
  const against = !won && c.side === 'loyalist';
  if (s.player.soldier) {
    return won ? 'Your legion marched with him, and you marched with it. He thanks the legions; a man in the ranks is not one of the friends he remembers by name.'
      : against ? 'Your legion stood against him, and you stood with it. He does not punish the men in the ranks for their legion\'s oath: the legion swears to him now, and you swear with it.'
        : campCaesar(s) ? `He is master of the West. Here your legion keeps its oath to ${campCaesar(s)}, and you keep it with the rest.` : 'Your legion swore to him when the news came, and you swore with it.';
  }
  if (beneathNotice(s) && (won || against)) {
    return won ? `You chose the winning side. He has friends of higher rank to reward, and ${beneathWhy(s)} is thanked, and no more.`
      : `You declared for the other side. But his anger is for men of rank, and ${beneathWhy(s)} is beneath it.`;
  }
  return won ? 'You chose the winning side, and he does not forget his friends.' : against ? 'You declared for the other side, and he has the letters. He has offered clemency, this time.' : player(s).birthYear > s.year - 17 ? 'Nobody asks a child which side he was on.' : 'You sat out the war. He is coolly polite.';
}
/** How the Senate takes your part in the war it won (republic_saved). */
function savedLine(s: GameState, c: Record<string, unknown>): string {
  const won = !!Number(c.won);
  const lost = !won && c.side === 'rebel';
  if (s.player.soldier && (won || lost)) {
    return won ? 'Your legion stood for the Republic, and you with it. The Senate thanks the legions.'
      : 'Your legion marched with the rebel, and you with it. The Senate punishes the men who led it, not the men in its ranks: the legion swears to the consuls again, and you swear with it.';
  }
  if (beneathNotice(s) && (won || lost)) {
    return won ? `Your side has won. The Senate thanks the men who led it by name; ${beneathWhy(s)} is thanked with the rest.`
      : `You backed the losing side. The lists being drawn up are for men of rank, and ${beneathWhy(s)} is not on them.`;
  }
  return won ? 'Your loyalty is rewarded: the Senate thanks you by name.' : lost ? 'You backed the losing side. There are lists being drawn up...' : 'You kept out of it.';
}

CIVIL.war = (s) => ({ odds: s.player.command ? cwBattleOdds(s, 'steady') : undefined });
/** What a battle of the civil war comes to. */
export function cwFought(s: GameState, t: Tactic, won: boolean, loyalty = 0): string {
  const swing = Math.round((won ? 20 : -18) * TACTICS[t].spread);
  s.flags.cwProgress = (s.flags.cwProgress ?? 0) + swing;
  if (s.player.command) s.player.command.loyalty = clamp(s.player.command.loyalty + (won ? 2 : -8) + loyalty, 0, 100);
  const step = noteFight(s, won), more = step && ` ${step}`;
  return won ? `The enemy breaks. Their survivors come over to you in droves. (War +${swing})${more}` : `A bloody check. Your men fall back. (War ${swing})${more}`;
}
export const cwBattleOdds = (s: GameState, t: Tactic): number => clamp(civilBattleOdds(s, TACTICS[t].bonus, TACTICS[t].spread) + stageEdge(s) + edge(s), 0.05, 0.95);

// ————— a new First Citizen, and a rising in your own province (R526) —————

/** He can be called on: both of them are in Rome, and he is not still on the road home from the war that made him. */
const nearHim = (s: GameState, c: Record<string, unknown>): boolean => { const p = s.people[String(c.pid)]; return s.player.inRome && !tooYoung(s) && c.how !== 'victory' && !!p && caesarInRome(s, p); };
/** He lived in Alexandria on the day that Caesar walked into it, beside Areius (Dio 51.16; Plutarch, Antony 80). */
const sawItFall = (s: GameState): boolean => s.year === -30 && livesAt(s, 'Alexandria');
/** What is said of a new reign, near him and far from him: each in its turn, so that no life hears one twice running. */
const SUCC_SAID = {
  court: ['The courtiers are already rearranging themselves around him.', 'The masons have been told to leave room on the bases for another name.', 'By evening the shops by the Forum have his portrait, or somebody\'s.', 'Men who had not been seen for years are out in clean togas, all going the same way.'],
  news: ['The rider who brought it has gone on to the next town, with the same words.', 'His portrait will be here in a month or two. Until then nobody can say what he looks like.', 'The old portraits are being taken down with great care, by men who have done it before.', 'It is already an old story where it happened, and here it is the only one.'],
  respect: ['You are among the first at his door.', 'You wait from dawn in a room full of men who have all come early by chance. He has a word for each, and gives you yours.', 'He is still being measured for the clothes. He holds out a hand to you over the tailor\'s head.', 'You are nineteenth on the steward\'s list, and there are four hundred names on it.'],
  respectFar: ['You take the oath to him in the open, with as many as will come to hear it, and the letter that says so goes the same night.', 'You swear by his name, and the men with you swear after you, not quite together. You send a list of those who were there.', 'You write before you have slept, and put the hour on it. A clerk will read it, and clerks notice hours.', 'You repeat the oath from a copy that still has the last name scratched out. Then you write to tell him that it was done, and on what day.'],
  serve: ['He thanks you, and a secretary writes your name down.', 'He asks what you can do, and seems to listen to the answer. The secretary asks how you spell it.', '"I shall need men," he says. He says it to all of them, but he has looked at you.', 'You are given a chair to wait in, and then a better chair, and then a quarter of an hour.'],
  serveFar: ['You write that you are his to use, here or anywhere. An answer comes in the end, in a secretary\'s hand, with a line at the foot in another.', 'You tell him what you know of the place where you are, in one page, and that you would be glad to be asked for more. You are asked for more.', 'You offer him your services by the first rider. A month later his office writes to know what they are.', 'Your letter goes with forty others in one bag. Yours has figures in it, and it is kept.'],
  letter: ['A polite letter, and no more.', 'You write four lines, and cross out one of them.', 'You send good wishes by a freedman, who is given wine and sent home.', 'Your secretary has the form of it from the last time. You change the name yourself, to be sure.'],
} as const;
const pickTurn = (s: GameState, xs: readonly string[]): string => xs[(s.flags.succN ?? 0) % xs.length];
/** The answer in its turn; the count goes on once for each reign. */
function inTurn(s: GameState, c: Record<string, unknown>, what: 'respect' | 'serve' | 'letter'): string {
  const said = pickTurn(s, what === 'letter' ? SUCC_SAID.letter : nearHim(s, c) ? SUCC_SAID[what] : SUCC_SAID[`${what}Far`]);
  s.flags.succN = (s.flags.succN ?? 0) + 1;
  return said;
}
const SUCC = { respect: 10, serve: 5, serveInf: 3, letter: 2, letterStress: 2 } as const;
/** What history's man was already when the throne came to him, where the game's list of magistracies does not say it: the
 *  Caesars and colleagues of a reigning emperor, and the two officers the army chose in 363 and 364 (Suetonius, Domitian
 *  1-2; Dio 80.17; Ammianus 15.8, 25.5.4, 26.1.5). */
/** After Carus (282) the Senate votes an emperor nothing: it is told (engine/senate.ts powersLine). */
const late = (s: GameState): boolean => s.year >= 282;
const STOOD: Record<string, string> = {
  ...STOOD_THIRD,
  domitian: 'Caesar since AD 69 and seven times consul', caracalla: 'Augustus since AD 198 and three times consul', severus_a: 'Caesar since AD 221',
  gallienus: 'Augustus beside his father since AD 253', carinus: 'Caesar since AD 282', constantius_ii: 'Caesar since AD 324 and consul in AD 326, and Augustus in the East since AD 337',
  constans: 'Caesar since AD 333', magnentius: 'the commander of the emperor\'s guard legions', tacitus_e: 'an old man of the Senate, consul in AD 273', florian: 'the dead man\'s half-brother and prefect of his guard', probus: 'commander of the armies of the East',
  julian: 'Caesar since AD 355 and three times consul', jovian: 'the first officer of the household guard', valentinian: 'a tribune of the imperial guard',
};
/** The thrones nobody had been naming a man for: how each came to its man, told only where he follows the man history had
 *  him follow (Aurelius Victor 35.9-37.1; Zosimus 1.63-64, 2.39-54; Zonaras 12.28; Eutropius 9.16, 10.9-12). */
const HISTORYS_WAY: Record<string, { after: string[]; text: (dead: string, nm: string, rec: string) => string }> = {
  ...THIRD_CENTURY, // data/imperium.ts (R545d): 251 to 285, and the summer of 337
  // the guard found him behind a curtain, and made him Caesar while the Senate debated the Republic (Suetonius, Claudius 10; Josephus, Jewish Antiquities 19.212-273)
  claudius_e: { after: ['caligula'], text: (d, n, r) => `${d} is dead, cut down in a passage of the Palace by officers of his own guard. For a day and a night the Senate talked of having no Caesar at all. The guard had found one already, behind a curtain: ${n}, ${r}, his uncle, whom nobody had ever thought of. They carried him to their camp and swore to him, for fifteen thousand sesterces a man, and the Senate has voted him what it could not refuse.` },
  // killed in his bedroom by his own household, and the Senate had its man ready the same day (Suetonius, Domitian 17; Dio 67.15-68.1)
  nerva: { after: ['domitian'], text: (d, n, r) => `${d} is dead, stabbed in his bedroom by his wife's steward. The senators ran to the House and sent for ladders, to have his shields and his statues down before their eyes. By evening they had an emperor, and had chosen him themselves: ${n}, ${r}, who is old, has no children, and has never led an army. The Guard has not cheered.` },
  tacitus_e: { after: ['aurelian'], text: (d, n, r) => `${d} is dead, murdered by his own officers on the road to Byzantium. The army would have none of the men who had a hand in it, and wrote to Rome to ask the Senate for an emperor. The Senate has given it one of its own: ${n}, ${r}. No one on the benches can remember when it was last asked.` },
  florian: { after: ['tacitus_e'], text: (d, n, r) => `${d} is dead in Asia. ${n}, ${r}, has taken the purple as if it were a family estate, and Rome and the West have sworn to him. The legions of Syria and Egypt have hailed their own general, Probus, and the two armies are marching on each other.` },
  probus: { after: ['florian', 'tacitus_e'], text: (d, n, r) => `${d} is dead by the hands of his own soldiers, who saw the other army and thought better of it. ${n}, ${r}, is the only emperor left. He has written to the Senate very politely, and the Senate votes him every power at once.` },
  magnentius: { after: ['constans'], text: (d, n, r) => `${d} is dead, hunted down under the Pyrenees. ${n}, ${r}, put on the purple at a birthday dinner in Autun, and the soldiers of the West went over to him in a night. Rome has sworn to him. Constantius still holds the East, and will not own him.` },
  constantius_ii: { after: ['magnentius'], text: (d, n, r) => `${d} is dead by his own hand in Gaul. ${n}, ${r}, is the last of Constantine's sons, and master of the whole empire from Britain to the Tigris. The Senate, which had sworn to the other man, has sent him its good wishes, and hopes he will not ask when it changed them.` },
};
/** What he has been, in a few words: his highest office and its year. */
function record(p: Person): string {
  const stood = p.hist ? STOOD[p.hist] : undefined;
  if (stood) return stood;
  const top = ['consul', 'praetor', 'aedile', 'quaestor'].map((o) => [o, p.offices.filter((x) => x.office === o).map((x) => x.year).pop()] as const).find(([, y]) => y !== undefined);
  if (!top) return p.senator ? 'a senator who has held no great office' : 'a man who has held no office in Rome';
  const [o, y] = top;
  return `${o === 'aedile' ? 'an aedile' : `${o === 'quaestor' ? 'a quaestor' : o === 'praetor' ? 'praetor' : 'consul'}`} in ${y! < 0 ? `${-y!} BC` : `AD ${y}`}`;
}
/** Galba in the spring of 68: he declared himself in Spain and set out only on the news of Nero's death (Suetonius, Galba
 *  10-11; Plutarch, Galba 4-7). */
const fromSpain = (s: GameState): boolean => { const p = s.people[s.sflags.cwRebel]; return s.year === 68 && s.month < 6 && p?.nomen === 'Sulpicius' && p.cognomen === 'Galba'; };
/** The numbers of a rising's three answers. */
export const RISE = { withBond: 3, withOpinion: 25, romeDig: 3, romeOpinion: -25, romeFailHealth: -10, romeFailStress: 6, romeStress: 3, outStress: -2, outFailStress: 3, rulerOpinion: 10 } as const;
/** The chance to get away to those who hold Rome, and to keep out of it: a quick wit counts. Pure. */
export const romeOdds = (s: GameState): number => clamp(0.25 + stat(player(s), 'intrigue') * 0.025, 0.15, 0.75);
export const outOdds = (s: GameState): number => clamp(0.35 + stat(player(s), 'intrigue') * 0.02, 0.2, 0.8);
const risingMan = (s: GameState, c: Record<string, unknown>): Person | undefined => {
  if (c.kind === 'cw') return s.people[String(c.rebel)];
  const r = RISINGS.find((x) => x.id === String(c.id));
  const p = r?.hist ? figure(s, r.hist) : undefined;
  return p?.alive ? p : undefined;
};
const risingName = (s: GameState, c: Record<string, unknown>): string => (c.kind === 'cw' ? shortName(s.people[String(c.rebel)]) : risingWho(s, String(c.id)));
function risingHint(s: GameState, c: Record<string, unknown>, a: 'with' | 'rome' | 'out'): string {
  const who = risingName(s, c);
  const man = risingMan(s, c);
  const sol = !!s.player.soldier;
  const cw = c.kind === 'cw';
  const holder = ruler(s);
  const keeper = holder && holder.id !== s.playerId && (!man || holder.id !== man.id) ? shortName(holder) : undefined;
  if (a === 'with') return [cw ? `You march with ${who}` : '', sol ? `bond +${RISE.withBond}` : '', man ? `${poss(who)} opinion of you +${RISE.withOpinion}` : '', c.kind === 'script' ? RISINGS.find((x) => x.id === String(c.id))?.withHint ?? '' : ''].filter(Boolean).join('; ').replace(/^./, (x) => x.toUpperCase()) || 'You give him your word';
  if (a === 'rome') {
    const win = [cw ? 'you stand with those who hold Rome' : '', keeper ? `${poss(keeper)} opinion of you +${RISE.rulerOpinion}` : '', man ? `${poss(who)} opinion of you ${RISE.romeOpinion < 0 ? '−' : '+'}${Math.abs(RISE.romeOpinion)}` : '', sol ? `stress +${RISE.romeStress}` : `dignitas +${RISE.romeDig}`].filter(Boolean).join(', ');
    const lose = sol ? `you are caught and kept in the column${cw ? ', and march with the legion' : ''}: health −${-RISE.romeFailHealth}, stress +${RISE.romeFailStress}` : `you are held under guard until it is over${cw ? ', and take no side' : ''}${man ? `, ${poss(who)} opinion of you −${-RISE.romeOpinion}` : ''}, stress +${RISE.romeFailStress}`;
    return `${pct(romeOdds(s))} you get away: ${win}; otherwise ${lose}`;
  }
  return `${pct(outOdds(s))} you are left out of it${cw ? ' and take no side' : ''}: stress −${-RISE.outStress}; otherwise you are carried along with the rest${cw ? ' and march with the legion' : ''}: stress +${RISE.outFailStress}`;
}
function risingAnswer(s: GameState, c: Record<string, unknown>, a: 'with' | 'rome' | 'out'): string {
  const who = risingName(s, c);
  const man = risingMan(s, c);
  const sol = s.player.soldier;
  const cw = c.kind === 'cw';
  const side = (x: 'rebel' | 'loyalist' | 'neutral'): string => { if (!cw) { s.sflags[`tl_rose_${String(c.id)}`] = x; return ''; } s.sflags.cwSide = x; s.sflags.tl_side = x; return dynastCivilWar(s, x); };
  const holder = ruler(s);
  const keeper = holder && holder.id !== s.playerId && (!man || holder.id !== man.id) ? holder : undefined;
  if (a === 'with') {
    const dl = side('rebel');
    if (sol) sol.bond = clamp(sol.bond + RISE.withBond, 0, 100);
    if (man) addOpinion(man, RISE.withOpinion, 'You stood with him when he rose');
    return fx.join(`You shout his name with the rest${sol ? ' of the century' : ''}, and swear to ${who}`, sol ? `Bond +${RISE.withBond}` : '', man ? `${poss(who)} opinion of you +${RISE.withOpinion}` : '', dl);
  }
  if (a === 'rome') {
    if (rand(s) < romeOdds(s)) {
      const dl = side('loyalist');
      if (keeper) addOpinion(keeper, RISE.rulerOpinion, 'You got away to his side when your province rose');
      if (man) addOpinion(man, RISE.romeOpinion, 'You ran from his rising');
      return fx.join(sol ? 'You slip out of the camp at night and reach a garrison that has not declared' : 'You ride out of the province before the roads are closed, and reach those who hold Rome', keeper ? `${poss(shortName(keeper))} opinion of you +${RISE.rulerOpinion}` : '', man ? `${poss(who)} opinion of you −${-RISE.romeOpinion}` : '', sol ? fx.stress(s, RISE.romeStress) : fx.dignitas(s, RISE.romeDig), dl);
    }
    if (sol) {
      const dl = side('rebel');
      return fx.join('The centurions catch you at the gate. They do not kill you; they need every man. You march in the column with the rest', fx.health(s, RISE.romeFailHealth), fx.stress(s, RISE.romeFailStress), dl);
    }
    const dl = side('neutral');
    if (man) s.sflags.risingHeld = man.id; // provinces.ts heldByRising
    if (man) addOpinion(man, RISE.romeOpinion, 'You tried to run from his rising');
    return fx.join(`${who}'s men stop you on the road and keep you under guard until it is over`, man ? `${poss(who)} opinion of you −${-RISE.romeOpinion}` : '', fx.stress(s, RISE.romeFailStress), dl);
  }
  if (rand(s) < outOdds(s)) {
    const dl = side('neutral');
    return fx.join(sol ? 'Your cohort is left behind to hold the winter camp, and you with it' : 'You keep your men in their quarters and your seal off every letter', fx.stress(s, RISE.outStress), dl);
  }
  const dl = side('rebel');
  return fx.join('Nobody is let off. You are carried along with the rest', fx.stress(s, RISE.outFailStress), dl);
}

const ERA_EVENTS: Record<string, EventDef> = {
  crisis_begins: {
    id: 'crisis_begins', image: '🌩', title: () => 'The Republic in Crisis',
    text: () => 'Riots in the Forum. Tribunes murdered on the Capitol. Generals who will not lay down their commands. Old men in the Senate say the Republic has not been so close to ruin since Hannibal stood at the gates.\n\nIn times like these, men with legions behind them begin to wonder what the laws are worth. (Stability below 33: civil war becomes possible. Commanders with loyal legions may march on Rome.)',
    options: [
      { label: 'Stand for the laws and the Senate.', hint: () => 'Optimates +6; dignitas +3', effect: (s) => fx.join(player(s).senator && s.player.inRome ? '' : s.player.inRome ? 'You say so to whoever is in the shop. The man beside you has a stick under his cloak, and nods' : 'You say so aloud, a long way from the Forum. Nobody there has a better plan', fx.standing(s, 'optimates', 6), fx.dignitas(s, 3)) },
      { label: 'The people must be heard — reform or ruin.', hint: () => 'Populares +6; popularity +4', effect: (s) => fx.join(s.player.inRome ? '' : 'You say so aloud, a long way from the Forum, and it goes home in other men\'s letters', fx.standing(s, 'populares', 6), fx.popularity(s, 4)) },
      { label: 'Watch. Wait. Prepare.', hint: () => 'Influence +6', effect: (s) => fx.influence(s, 6) },
    ],
  },
  civil_war: {
    id: 'civil_war', image: '⚔', title: (s) => (fromSpain(s) ? `${shortName(s.people[s.sflags.cwRebel])} Declares Against Nero` : `${shortName(s.people[s.sflags.cwRebel])} Marches on Rome`),
    text: (s) => {
      const rebel = shortName(s.people[s.sflags.cwRebel]);
      // a soldier in the ranks: his legion has chosen for him (Round 503)
      const tail = legionLine(s) ?? (onThrone(s) ? 'Everybody in the palace is looking at you.' : s.player.inRome ? 'Every man in Rome must choose.' : 'You are a long way off, and every man who writes to you wants to know which of them you are for.');
      if (!imperialNames(s)) return `${rebel} has crossed into Italy at the head of his legions, declaring he comes to "free the Republic from a faction". The consuls are levying troops in panic; half the Senate is packing for Greece.${owesEither(s)}\n\n${tail}`;
      // a war for the throne, empty or held, in the words of its years: no purple and no Praetorians before 27 BC, and no
      // Praetorians after Constantine disbanded them (AD 312)
      const holder = onThrone(s) ? 'you' : s.princepsId && s.people[s.princepsId]?.alive ? shortName(s.people[s.princepsId]) : '';
      if (s.year < -27) return `${rebel} marches on Rome at the head of his legions ${holder ? `to take the state from ${holder}` : 'to make himself First Citizen'}. The veterans are arming; the Senate says nothing and writes letters to both sides.\n\n${tail}`;
      if (fromSpain(s)) return `In Spain ${rebel} has let his soldiers hail him, and calls himself the legate of the Senate and People of Rome. He has one legion and is raising another; ${s.flags.tl_vindexEnd ? 'in Gaul the governor Vindex, who rose before him, is beaten and dead' : `in Gaul the governor Vindex is already in arms${holder ? ` against ${holder}` : ''}`}. The Praetorians are listening to offers; the Senate says nothing and writes letters to both sides.\n\n${tail}`;
      return `${rebel} has crossed the Alps with his legions ${holder ? `to take the purple from ${holder}` : 'to claim the empty throne'}. ${s.year > 312 ? 'The palace guards' : 'The Praetorians'} are sharpening their swords; the Senate says nothing and writes letters to both sides.\n\n${tail}`;
    },
    // a soldier in the ranks: each answer keeps his legion's side (civilwar.ts legionSide), and is only his own part in it
    options: [
      { label: 'Stand with those who hold Rome.', blocked: (s) => (s.player.soldier ? null : tooYoungWhy(s)), labelFn: (s) => (s.player.soldier ? 'Shout with the rest of the legion.' : onThrone(s) ? 'Call out every legion that is still yours.' : 'Stand with those who hold Rome.'),
        hint: (s) => (s.player.soldier ? `Your legion's side is yours: ${legionWords(s)}; bond +${RANKS.cheerBond}${dynastCivilHint(s, legionSide(s) ?? 'neutral')}` : `Optimates +10; populares −5; ${shortName(s.people[s.sflags.cwRebel])} −40${dynastCivilHint(s, 'loyalist')}`),
        effect: (s) => { if (s.player.soldier) return ranksHour(s, 'cheer'); const dl = dynastCivilWar(s, 'loyalist'); s.sflags.cwSide = 'loyalist'; addOpinion(s.people[s.sflags.cwRebel], -40); return fx.join(onThrone(s) ? 'The orders go out by night, on horses that are ridden to death. In the morning you go down to the camp yourself, so that they can see whom it is for' : player(s).senator && s.player.inRome ? 'You put your name to the decree with the others, in ink, where he will be able to read it' : s.player.inRome ? 'You say it aloud in the street, and give your name when you are asked for it. Somebody is writing the names down, for one side or for the other' : 'You say it before witnesses, a long way from Rome, and it goes there in other men\'s letters', fx.standing(s, 'optimates', 10), fx.standing(s, 'populares', -5), dl); } },
      { label: `Join the march on Rome.`, hidden: (s) => onThrone(s), blocked: (s) => (s.player.soldier ? null : tooYoungWhy(s)), labelFn: (s) => (s.player.soldier ? 'Ask your centurion what it means for the men.' : 'Join the march on Rome.'),
        hint: (s) => (s.player.soldier ? `Your legion's side is yours: ${legionWords(s)}; officers' regard +${RANKS.askRegard}${dynastCivilHint(s, legionSide(s) ?? 'neutral')}` : `Optimates −12; populares +6; ${shortName(s.people[s.sflags.cwRebel])} +40${dynastCivilHint(s, 'rebel')}`),
        effect: (s) => { if (s.player.soldier) return ranksHour(s, 'ask'); const dl = dynastCivilWar(s, 'rebel'); s.sflags.cwSide = 'rebel'; addOpinion(s.people[s.sflags.cwRebel], 40); return fx.join(streetMan(s) ? 'You send word to him by a carter who goes that way, and the carter says it over twice so as to have it right. From that hour you are his man, and if he loses, his ruin is yours' : 'You send a man to him by the back roads, with a letter and your ring. From that hour you are his man, and if he loses, his ruin is yours', fx.standing(s, 'optimates', -12), fx.standing(s, 'populares', 6), dl); } },
      { label: 'Retire to your villa and wait.', labelFn: (s) => (s.player.soldier ? 'Keep your head down, and go where your legion goes.' : onThrone(s) ? 'Stay on the Palatine, and let your generals fight it.' : !s.player.inRome ? (player(s).exiled ? 'Stay where you are, and wait.' : 'Stay at your post, far from Italy, and wait.') : 'Retire to your villa and wait.'),
        hint: (s) => (s.player.soldier ? `Your legion's side is yours: ${legionWords(s)}; stress −${-RANKS.quietStress}${dynastCivilHint(s, legionSide(s) ?? 'neutral')}` : `Dignitas −5; stress −5${dynastCivilHint(s, 'neutral')}`),
        effect: (s) => { if (s.player.soldier) return ranksHour(s, 'quiet'); if (onThrone(s)) return fx.join('You read their letters by lamplight and move small pieces of wood about on a map. Nobody asks you to come', fx.dignitas(s, -5), fx.stress(s, -5)); const dl = dynastCivilWar(s, 'neutral'); s.sflags.cwSide = 'neutral'; return fx.join(s.player.inRome ? 'You have the shutters put up in the town house and go down to the country, where the news is always four days old' : 'You write to both sides, and take care that the letters say the same', fx.dignitas(s, -5), fx.stress(s, -5), dl); } },
    ],
  },
  rubicon: {
    id: 'rubicon', image: '🎲', title: (s) => (imperialNames(s) ? 'Ave Imperator' : 'Alea Iacta Est'),
    text: (s, c) => (!imperialNames(s)
      ? `${crossing(String(c.from ?? ''))} Beyond it, under the law, you are a public enemy. The Senate will declare you hostis. Only victory can make this legal now.\n\nYou must defeat the armies of the Republic in the field. If you win, Rome is yours. If you lose, there is no coming back.`
      // a usurper's words by his years: no emperor and no purple before Augustus' settlement, no shield before Julian's
      : `At dawn your legions break camp and take the road for Italy. They have ${s.year >= 360 ? 'raised you on a shield and hailed you emperor' : s.year >= -27 ? 'hailed you emperor and sworn the oath to you' : 'hailed you imperator and sworn to follow you'}; by the time the news reaches Rome the Senate will have declared you a public enemy, as it must while another man holds the city.\n\nYou must beat his armies in the field. If you win, ${s.year >= -27 ? 'the purple is yours' : 'Rome is yours'} and the Senate will discover that it always loved you. If you lose, there is no coming back.`),
    options: [{ label: 'Forward, to Rome.', hint: () => 'The civil war begins: the Optimates −40, popularity +5', effect: (s) => fx.join('The standards go forward, and no one looks back', fx.standing(s, 'optimates', -40), fx.popularity(s, 5)) }],
  },
  cw_battle: {
    valid: (s) => s.era === 'civil_war',
    id: 'cw_battle', image: '⚔', title: () => 'Battle of the Civil War',
    text: (s) => `The campaign is in ${cwTheatre(s.flags.cwProgress ?? 0)}. The loyalist army blocks your road. Your legions (loyalty ${s.player.command?.loyalty ?? '—'}) face Romans in Roman armour. War progress: ${minus(Math.round(s.flags.cwProgress ?? 0))} (100 = victory).`,
    options: (['aggressive', 'steady', 'cautious'] as Tactic[]).map((t) => ({
      label: `${TACTICS[t].name} — ${TACTICS[t].desc}`,
      hint: (s: GameState) => `Victory chance this battle: ${pct(cwBattleOdds(s, t))} (the whole war at these odds ≈ ${pct(civilWarOdds(civilBattleOdds(s, TACTICS[t].bonus, TACTICS[t].spread), TACTICS[t].spread))}): war +${Math.round(20 * TACTICS[t].spread)}, legion loyalty +2; if beaten, war −${Math.round(18 * TACTICS[t].spread)}, loyalty −8`,
      effect: (s: GameState) => {
        return cwFought(s, t, rand(s) < cwBattleOdds(s, t));
      },
    })),
  },
  rubicon_lost: {
    id: 'rubicon_lost', image: '☠', title: () => 'Defeat',
    text: (s) => `Your army is broken. The last of your men surrender, and ${!imperialNames(s) ? 'the consuls’' : s.year >= -27 ? 'the emperor’s' : 'the First Citizen’s'} cavalry close in. A slave offers you a sword.`,
    options: [
      { label: 'Die like a Roman.', hint: (s) => `You die by your own hand${hostisNote(s)}`, effect: (s) => { playerDies(s, 'by his own hand after defeat in civil war', true); return ''; } },
      { label: 'Flee to the East and beg for mercy later.', hint: (s) => `Escape: ${pct(0.3 + stat(player(s), 'intrigue') * 0.03)}: exile for 10 years (a fine of 35% of your money, dignitas −40%, popularity −15); otherwise you are cut down as you flee${hostisNote(s)}`, effect: (s) => {
        if (rand(s) < 0.3 + stat(player(s), 'intrigue') * 0.03) {
          s.player.command = undefined;
          s.flags.wasHostis = 1;
          return exilePlayer(s, 10, { east: true, fled: true }); // he fled East: a Greek city there, or an Aegean island under the emperors
        }
        playerDies(s, 'cut down while fleeing', true);
        return 'He had got as far as the harbour';
      } },
    ],
  },
  became_princeps: {
    id: 'became_princeps', image: '👑', title: () => 'First Citizen', stage: throneStage('curia', 'The Senate house'),
    text: (s) => `It is over. Your enemies are dead, fled, or kneeling. The Senate, or what remains of it, votes you every honour it can invent. ${s.year < 14 ? 'You refuse the crown, of course. You are merely Princeps: first among equals.' : s.year < 284 ? 'You take the names every emperor takes, Caesar and Augustus, and the Senate confers the powers in one decree, as it has for every emperor since Vespasian.' : 'You are Augustus now. Men kneel to kiss the hem of your purple, and the court learns your moods.'}\n\nBut the legions are yours, the treasury is yours, ${s.year > 283 ? 'and there is no office in the world that is not yours to give.' : 'and the elections will return whomever you commend.'} Now begins the harder task: to rule, and to survive. Keep the legions paid, the Senate flattered, the people fed — and choose an heir worthy of the masks of the ${gentes(s.families[s.playerFamilyId].nomen)}.`,
    options: [
      { label: 'Restore the Republic, in name.', labelFn: (s) => (s.year < 14 ? 'Restore the Republic, in name.' : 'Rule with the Senate, as the good emperors did.'), hint: () => 'Senate favour +15; Optimates +20, dignitas +20', effect: (s) => { s.flags.senateFavour = (s.flags.senateFavour ?? 40) + 15; return fx.join('You sit among the senators and ask their opinions in turn, and they thank you for it', 'the Senate\'s favour +15', fx.standing(s, 'optimates', 20), fx.dignitas(s, 20)); } },
      { label: 'Rule openly as Dictator for life.', labelFn: (s) => (s.year < 14 ? 'Rule openly as Dictator for life.' : 'Rule by the army, and let the Senate learn its place.'), hint: () => 'Legion loyalty +10, Senate favour −20; Optimates −20, popularity +6', effect: (s) => { s.flags.legionLoyalty = (s.flags.legionLoyalty ?? 60) + 10; s.flags.senateFavour = (s.flags.senateFavour ?? 40) - 20; return fx.join('The soldiers cheer. The Senate votes what it is told to vote, and hates you for it', 'legion loyalty +10', 'the Senate\'s favour −20', fx.standing(s, 'optimates', -20), fx.popularity(s, 6)); } },
    ],
  },
  npc_princeps: {
    id: 'npc_princeps', image: '👑', title: () => 'A Master for Rome',
    // R526: the scene names him as master of Rome: not once he is dead or has lost the throne before it is read
    valid: (s) => !!s.princepsId && !!s.people[s.princepsId]?.alive && s.princepsId !== s.playerId,
    text: (s, c) => `${shortName(s.people[s.princepsId!])} rules Rome now, as ${s.year < -27 ? 'dictator' : 'Princeps'}. ${princepsLine(s, c)}\n\n${s.year > 283 ? 'There are no votes to be won now. Any office worth the having comes in a letter from him, and it does not say why.' : `${s.year < 14 ? 'Under the new order, elections' : 'As under every Caesar before him, elections'} are a formality for anyone ${s.year < -27 ? 'the dictator' : 'the Princeps'} does not favour.`} ${isWard(s) ? 'The grown men talk about it on the steps in low voices, and stop when a boy comes by.' : 'Court his friendship, serve in his provinces — or wait for his successor.'}`,
    options: [{
      label: 'Adapt to the new order.', labelFn: (s) => (s.year < 14 ? 'Adapt to the new order.' : 'Adapt to the new master.'),
      // a sentence while one already runs lengthens it, and the hint says so (courts.ts sentenceWords, R449); a man beneath
      // his notice takes only a small mark either way (Round 503)
      hint: (s, c) => (beneathNotice(s)
        ? (Number(c.won) ? `Dignitas +${SPARED.winDig}; his opinion of you becomes ${SPARED.winOpinion}` : c.side === 'loyalist' ? `Dignitas −${-SPARED.loseDig}; his opinion of you becomes −${-SPARED.loseOpinion}` : 'His opinion of you becomes neutral (0); nothing else changes')
        : Number(c.won) ? 'Dignitas +25; +50,000 denarii; his opinion of you rises to 60' : c.side === 'loyalist' ? `Accept his clemency (he stays cold to you: his opinion becomes −20): dignitas −15, or 30% his friends have you sentenced instead: ${sentenceWords(s, 4)}` : 'His opinion of you becomes neutral (0); nothing else changes'),
      effect: (s, c) => {
        const pr = s.people[s.princepsId!];
        if (beneathNotice(s) && (Number(c.won) || c.side === 'loyalist')) {
          pr.opinion = Number(c.won) ? SPARED.winOpinion : SPARED.loseOpinion;
          return fx.join(Number(c.won) ? 'He has friends of higher rank to reward' : 'His anger is for men of rank', fx.dignitas(s, Number(c.won) ? SPARED.winDig : SPARED.loseDig));
        }
        if (Number(c.won)) {
          pr.opinion = 60;
          return fx.join(fx.dignitas(s, 25), fx.money(s, 50_000));
        }
        if (c.side === 'loyalist') {
          pr.opinion = -20;
          if (chance(s, 0.3)) return fx.join('His friends were not so forgiving', exilePlayer(s, 4, { by: s.princepsId })); // his sentence: Caesar's own islands, and he is the man to write to
          return fx.join('He keeps his word', fx.dignitas(s, -15));
        }
        pr.opinion = 0;
        return 'You keep your head down.';
      },
    }, {
      label: 'Retire to your estates until the storm passes.',
      hidden: (_s, c) => !(c.side === 'loyalist' && !Number(c.won)), // it is only for those who declared against him
      hint: () => 'Safe: dignitas −30, popularity −10, influence halved; he thinks you harmless, and no friend (his opinion of you becomes −5)',
      blocked: (s, c) => (c.side === 'loyalist' && !Number(c.won) ? (beneathNotice(s) ? `He has no quarrel with ${beneathWhy(s)} to retire from.` : null) : 'Only for those who fought against him'),
      effect: (s) => {
        s.people[s.princepsId!].opinion = -5;
        const inf = Math.floor(s.player.influence / 2);
        return fx.join(s.player.inRome ? 'You leave Rome quietly and write letters about agriculture' : 'You write to him that you ask for nothing more than your fields, and that you will see them when your time here is out', fx.dignitas(s, -30), fx.popularity(s, -10), fx.influence(s, -inf));
      },
    }],
  },
  republic_saved: {
    id: 'republic_saved', image: '🏛', title: () => 'The Republic Endures',
    text: (s, c) => `The rebellion is crushed. ${savedLine(s, c)}`,
    options: [{
      label: 'So be it.',
      effect: (s, c) => {
        // a man beneath the Senate's notice takes only a small mark either way (Round 503): the lists are for men of rank
        if (beneathNotice(s) && (Number(c.won) || c.side === 'rebel')) return fx.dignitas(s, Number(c.won) ? SPARED.winDig : SPARED.loseDig);
        if (Number(c.won)) return fx.join(fx.dignitas(s, 30), fx.standing(s, 'optimates', 10));
        if (c.side === 'rebel') return chance(s, 0.5) ? exilePlayer(s, 5) : fx.join(fx.dignitas(s, -20), fx.money(s, -Math.round(Math.max(0, s.player.money) * 0.3)));
        return '';
      },
    }],
  },
  usurper: {
    id: 'usurper', image: '🦅', title: () => 'Hailed Imperator',
    text: (s, c) => `Your legions have not been paid what they were promised, nor seen their emperor in years. On the frontier, ${shortName(s.people[String(c.rebel)])} has been raised on his soldiers' shields and hailed Imperator. He is marching on Rome.\n\nThe war goes on month by month (the stronger side gains); if it is lost, so is your life.`,
    options: [
      {
        label: 'Buy the army back: a donative to every legion.',
        hint: (s) => `Treasury −3,000,000${s.world.treasury < 3_000_000 ? ' (the treasury cannot pay it)' : ''}; legion loyalty +25; the war swings 30 your way`,
        blocked: (s) => (s.world.treasury < 3_000_000 ? 'The treasury cannot pay it.' : null),
        effect: (s) => { s.world.treasury -= 3_000_000; s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 0) + 25, 0, 100); s.flags.cwProgress = (s.flags.cwProgress ?? 0) - 30; return 'Gold goes north by the wagonload. Treasury −3,000,000; legion loyalty +25; the war swings 30 your way'; },
      },
      {
        label: 'Take the field yourself.',
        hint: (s) => `${pct(0.35 + stat(player(s), 'martial') * 0.025)}: the war swings 45 your way, legion loyalty +15; otherwise it swings 25 his way and you are wounded (health −20)`,
        effect: (s) => {
          if (rand(s) < 0.35 + stat(player(s), 'martial') * 0.025) { s.flags.cwProgress = (s.flags.cwProgress ?? 0) - 45; s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 0) + 15, 0, 100); return 'The legions see their emperor in armour, and remember their oath. The war swings 45 your way; legion loyalty +15'; }
          s.flags.cwProgress = (s.flags.cwProgress ?? 0) + 25;
          return fx.join('A rout on the road north. The war swings 25 his way', fx.health(s, -20));
        },
      },
      { label: 'Trust your generals and the Praetorians.', hint: () => 'No cost; the war is fought by others', effect: () => 'You stay in the palace and wait for the dispatches.' },
    ],
  },
  conspiracy: {
    id: 'conspiracy', image: '🗡', title: () => 'Conspiracy!',
    text: (_s, c) => `Your agents uncover a plot against your life. ${c.cause === 'legions' ? 'Officers of the legions, unpaid and resentful, are involved.' : c.cause === 'senate' ? 'Leading senators, nostalgic for liberty, are behind it.' : 'The people’s love has cooled, and the conspirators count on that.'}`,
    options: [
      { label: 'Strike first: arrests and executions.', hint: () => 'Safe: the Senate’s favour −12, popularity −4, stress +8', effect: (s) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 12, 0, 100); return fx.join('The plotters die. The Senate’s favour −12', fx.popularity(s, -4), fx.stress(s, 8)); } },
      { label: 'Pardon them publicly, for clemency’s sake.', hint: (s) => `Survival: ${pct(0.55 + stat(player(s), 'intrigue') * 0.02)}: the Senate's favour +15, dignitas +15, popularity +5; otherwise the men you pardoned stab you${heirNote(s)}`, effect: (s) => {
        if (rand(s) < 0.55 + stat(player(s), 'intrigue') * 0.02) { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + 15, 0, 100); return fx.join('The plotters go free, and Rome talks of nothing else. The Senate’s favour +15', fx.dignitas(s, 15), fx.popularity(s, 5)); }
        playerDies(s, 'stabbed by conspirators he had pardoned');
        return '';
      } },
      { label: 'Pay a donative to the legions.', hint: () => '−200,000 denarii; legion loyalty +25', blocked: (s) => (s.player.money < 200_000 ? 'Not enough money' : null), effect: (s) => { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 25, 0, 100); return fx.join('The donative is paid out before the standards, and the talk in the camps stops. Legion loyalty +25', fx.money(s, -200_000)); } },
    ],
  },
  // A new First Citizen is a scene, not a line (R526): how he came to it (history's man, the dead man's kin, the
  // legions' general, the Senate's choice), who he is, and what he thinks of you. ctx: pid, how, dead, kin
  // (engine/era.ts crownSuccessor).
  imperial_succession: {
    id: 'imperial_succession', image: '👑', title: () => 'A New Princeps',
    valid: (s, c) => s.princepsId === String(c.pid) && !!s.people[String(c.pid)]?.alive && !isCaptive(s), // a man on a chain swears to nobody, and the news of it is in the day-book (R835)
    text: (s, c) => {
      const p = s.people[String(c.pid)];
      const nm = shortName(p);
      const dead = c.dead ? s.people[String(c.dead)] : undefined;
      const dn = dead ? shortName(dead) : 'The last First Citizen';
      const rec = record(p);
      const camps = s.year >= -27 ? 'the legions swear to him in their camps' : 'the armies send word that they will keep the peace';
      // two emperors in eight months whom nobody had been naming: the army chose them on the road
      const first = p.hist === 'jovian' && dead?.hist === 'julian'
        ? `${dn} is dead beyond the Tigris, with the Persians on every side, and the army could not wait for Rome. At first light its officers hailed ${nm}, ${rec}, and he has led it out on King Shapur's terms. The Senate has been told. No one asked it whom it would have chosen.`
        : p.hist === 'valentinian' && dead?.hist === 'jovian'
        ? `${dn} is dead on the road to Constantinople, and the army is without an emperor for the second time in eight months. The generals and the great officers of the court met at Nicaea and chose ${nm}, ${rec}, who was not there to be asked. The soldiers have raised him on the platform and shouted for him, and a messenger has been sent to tell the Senate.`
        : HISTORYS_WAY[p.hist ?? ''] && c.how !== 'empty' && dead?.hist && HISTORYS_WAY[p.hist ?? ''].after.includes(dead.hist)
        ? HISTORYS_WAY[p.hist!].text(dn, nm, rec)
        : c.how === 'history'
        ? `${dn} is dead, and the man Rome had been naming for months takes his place: ${nm}, ${rec}. ${late(s) ? 'The Senate has been told, and' : `The Senate votes him every power ${dead ? 'the dead man' : 'his predecessor'} held in a single sitting, and`} ${camps}.`
        : c.how === 'kin'
          ? `${dn} is dead, and his house keeps what he held. ${nm} is his ${String(c.kin)}, ${rec}. ${late(s) ? 'The army has hailed him and the Senate has been told' : 'The Senate votes him his kinsman\'s powers'}, and the men who had hoped for another master swallow it and come to the house to be seen.`
          : c.how === 'general'
            ? `${dn} is dead, and left no grown son or brother to follow him. The armies settle it: ${nm}, ${rec}, the first soldier of the day and the man the legions know. ${late(s) ? 'The Senate meets in haste to hear it, and sends him its good wishes.' : `The Senate meets in haste and votes him every power ${dead ? 'the dead man' : 'his predecessor'} held.`}`
            : c.how === 'senate'
              ? `${dn} is dead, with no heir of his blood and no general to claim his place. For once the Senate chooses: ${nm}, ${rec}, the most respected man on its benches. Nobody is sure the legions will keep the Senate's choice.`
              : c.how === 'victory'
                ? `Antony is dead, Cleopatra is dead, and the war is over. ${nm}, ${rec}, left Rome one of three masters of the world and is coming home the only one. The doors of Janus are to be shut, which no man living has seen, and the armies on both sides want only land and their discharge. The Senate meets to think of honours, and finds he has most of them already.`
              : `The throne has stood empty, and the Senate and the armies settle at last on ${nm}, ${rec}.`;
      const op = p.opinion >= 30 ? 'He knows your name, and thinks well of you.' : p.opinion <= -30 ? 'He knows your name, and does not like it.' : s.sflags.dynastOf === p.id || sharedWith(s, p).length || rankOf(s, player(s)) >= 2 || s.player.post?.id.startsWith('praef') ? 'He knows very well who you are, and has said nothing about it.' : 'He hardly knows your name yet.';
      return `${first}\n\nHe is ${age(s, p)}. ${op} ${tooYoung(s) ? 'Nobody expects a boy at the palace. Your guardian has put on his good toga, and swears for the whole house, with you standing next to him.' : nearHim(s, c) ? pickTurn(s, SUCC_SAID.court) : sawItFall(s) ? 'You have seen him: he came through the streets on foot, with a Greek philosopher at his elbow and one hand on the man\'s arm, so that the town should see that it had nothing to fear.' : pickTurn(s, SUCC_SAID.news)}`;
    },
    options: [
      { label: 'Pay your respects at once.', hidden: tooYoung, blocked: (s) => (tooYoung(s) ? 'You are a boy: your guardian speaks for the house.' : null), labelFn: (s, c) => (nearHim(s, c) ? 'Pay your respects at once.' : 'Swear to him the same day, and write to say so.'), hint: () => `His opinion of you +${SUCC.respect}`, effect: (s, c) => { const p = s.people[String(c.pid)]; addOpinion(p, SUCC.respect, 'You paid your respects when he came to the throne'); return fx.join(inTurn(s, c, 'respect'), `${poss(shortName(p))} opinion of you +${SUCC.respect}`); } },
      { label: 'Offer him your services.', hidden: tooYoung, blocked: (s) => (tooYoung(s) ? 'You are a boy: your guardian speaks for the house.' : null), hint: () => `His opinion of you +${SUCC.serve}; influence +${SUCC.serveInf}`, effect: (s, c) => { const p = s.people[String(c.pid)]; addOpinion(p, SUCC.serve, 'You offered him your services'); return fx.join(inTurn(s, c, 'serve'), `${poss(shortName(p))} opinion of you +${SUCC.serve}`, fx.influence(s, SUCC.serveInf)); } },
      { label: 'Keep your distance, and send a letter.', labelFn: (s, c) => (tooYoung(s) ? 'Let your guardian write the letter, and put your name to it.' : nearHim(s, c) ? 'Keep your distance, and send a letter.' : 'Send the letter that everybody sends.'), hint: () => `His opinion of you +${SUCC.letter}; stress −${SUCC.letterStress}`, effect: (s, c) => { const p = s.people[String(c.pid)]; addOpinion(p, SUCC.letter); return fx.join(tooYoung(s) ? 'You write your name under it, and it goes uphill at the end.' : inTurn(s, c, 'letter'), `${poss(shortName(p))} opinion of you +${SUCC.letter}`, fx.stress(s, -SUCC.letterStress)); } },
    ],
  },
  // A rising in the player's own province (R526): a civil war's rebel who governs it or raised his standard there (Galba in
  // Hispania Tarraconensis, April AD 68), or a rising history dates to a province (engine/timeline.ts RISINGS: Vindex,
  // Vitellius on the Rhine, Vespasian in the East). The legion is here, and so is the choice. ctx: kind ('cw' | 'script'),
  // rebel (cw) or id (script), prov.
  tl_rising: {
    id: 'tl_rising', image: '🦅',
    // orders took him out of the province before he could answer: the war is still his to answer, as any man's
    orElse: (s, c) => (c.kind === 'cw' && s.era === 'civil_war' && s.sflags.cwRebel === String(c.rebel) && s.sflags.cwSide === 'undecided' && !player(s).exiled ? { eventId: 'civil_war', ctx: { rebel: String(c.rebel) } } : undefined), title: () => 'The Rising Comes to Your Province',
    valid: (s, c) => (c.kind === 'cw' ? s.era === 'civil_war' && s.sflags.cwRebel === String(c.rebel) : true) && !player(s).exiled && playerProvinces(s).includes(String(c.prov)),
    text: (s, c) => {
      const prov = provinceNameIn(String(c.prov), s.year);
      const sol = !!s.player.soldier;
      if (c.kind === 'cw') {
        const rebel = shortName(s.people[String(c.rebel)]);
        const holder = ruler(s);
        const against = holder ? (holder.id === s.playerId ? 'against you' : `against ${shortName(holder)}`) : 'against the men who hold Rome';
        return sol
          ? `${rebel} has risen, and he has risen here: ${prov} is his province, and its legions are his to call on, yours among them. This morning the legate had the men paraded before the eagles and read them the letter: ${rebel} marches on Rome ${against}, and every man who marches with him will have a donative when Rome is won.\n\nThe centurions are watching to see who cheers. A few men are already slipping out of the camp at night for the garrisons that have not declared. Whatever you do, you do it here, in front of your tentmates.`
          : `${rebel} has risen in ${prov}, the province where you serve. His officers are going from town to town asking every Roman of rank to swear to him before he marches on Rome ${against}, and they have come to you.\n\nYou can swear, you can try to get away to those who hold Rome, or you can try to keep the men under you out of it.`;
      }
      const r = RISINGS.find((x) => x.id === String(c.id));
      return `${r?.here ?? 'The province has risen.'}\n\nThis is ${prov}, where you serve, and nobody here will be let off choosing.${sol ? ' The centurions are watching to see who cheers.' : ''}`;
    },
    options: [
      { label: 'Stand with the rising, and the legions of the province.', hint: (s, c) => risingHint(s, c, 'with'), effect: (s, c) => risingAnswer(s, c, 'with') },
      { label: 'Stand with Rome, and get away to those who hold it.', hint: (s, c) => risingHint(s, c, 'rome'), effect: (s, c) => risingAnswer(s, c, 'rome') },
      { label: 'Keep yourself, and the men under you, out of it.', hint: (s, c) => risingHint(s, c, 'out'), effect: (s, c) => risingAnswer(s, c, 'out') },
    ],
  },
};

Object.assign(EVENTS, ERA_EVENTS);
sceneryReady(EVENTS);
