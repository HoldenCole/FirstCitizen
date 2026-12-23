// The kings' wills and Pompey's commands: the Republican House decides about the world beyond Italy. Round 415 gave a
// senator in Rome the days on which the fathers took a kingdom left to the Roman people, or gave one man the sea and
// then the East: the will of Ptolemy Apion, king of Cyrene, who left his kingdom to the Roman people, and the Senate
// declared its cities free and kept the king's lands (96 BC: Livy, Periochae 70; Tacitus, Annals 14.18); the will of
// Nicomedes IV of Bithynia (74: Livy, Periochae 93; Appian, Mithridatic Wars 71), with the claimant Rome passed over,
// the son of his queen Nysa (Sallust, Histories 4.69.9, the Letter of Mithridates); the Gabinian law that gave Pompey
// the sea against the pirates, carried over the Senate's head while Catulus asked the people whom they would have if
// Pompey fell, and they shouted back "You!" (67: Plutarch, Pompey 25–26; Dio 36.23–37; Cicero, On the Command of Gnaeus
// Pompeius 59; Velleius 2.32.1), and the price of grain fell the day it passed (Plutarch, Pompey 26.2); the Manilian law
// that gave him the war with Mithridates and Tigranes, Cicero speaking for it as praetor (66: Cicero, On the Command of
// Gnaeus Pompeius; Plutarch, Pompey 30, Lucullus 35; Dio 36.42–44); and Clodius' law that took Cyprus from its king and
// sent Cato to take it, to be rid of him (58: Plutarch, Cato the Younger 34–38; Cicero, For Sestius 57–63; Velleius
// 2.45.4; the two talents the king sent for Clodius' ransom from the pirates, Strabo 14.6.6, Appian, Civil Wars 2.23).
// Each comes once, in its year and month, to a senator in Rome, while its people stand and the men it needs live, and
// not in a civil war; anyone else hears it in a line of the world's news. The Bithynian will is the House's scene for a
// senator and the world's dated line (data/foreignNews.ts 'nicomedes_will') for anyone else, never both. The war the
// will started is data/histwars.ts 'lucullus', which the Manilian law hands to Pompey (its last chapter is his); Cato's
// return from Cyprus is data/foreignNews.ts 'cato_cyprus'. The will is read in December 75 BC, the month before the
// war can break out (histwars starts its wars in January), so the will comes before the war it starts (R428).
// R428: a senator away on a post hears each day by a friend's letter (engine/litteraeCuriae.ts) instead of the line;
// the loosely dated days (Cyrene, the Gabinian and Manilian laws, Cyprus) wait for a senator out of his seat until
// their `until` month; and an ending is told only after its start (no Cato's return after a silenced Cyprus law).
import { offScriptRuler } from './timeline';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { foreignOf } from './foreignState';
import { living } from './arcs';
import { headSinceOf } from './iterVitae';
import { addOpinion, log, player, shortName } from './util';
import { clamp } from './rng';
import * as fx from './effects';
import { held, houseDay, litteraeMonthly, registerDays, type LetterDay } from './litteraeCuriae';

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);

export interface Causa {
  id: string;
  year: number;
  /** the month the House hears it (0 January … 11 December) */
  month: number;
  /** the last month of the same year the day may wait for a senator out of his seat, where the sources date it only
   *  loosely (R428); none when they date it exactly */
  until?: number;
  /** a people (a key of POWER_DEFS) that must stand: no scene and no line once it has fallen */
  power?: string;
  /** famous men (`hist` keys) the scene needs: for each group, one of its keys alive (Pompey is 'pompey' or 'pompey_m') */
  needs?: string[][];
  /** the line a man not in the House hears ('' when the world's dated news tells it: `news`) */
  away: string;
  /** a data/foreignNews.ts line telling the same thing: the scene takes its place for a senator in the House */
  news?: string;
  /** a historical war (data/histwars.ts id) that must be burning */
  war?: string;
}

const POMPEY = ['pompey', 'pompey_m'];
export const CAUSAE: Causa[] = [
  // Livy, Periochae 70; Tacitus, Annals 14.18. Livy gives the year only: the day waits for a senator through December.
  { id: 'tst_cyrene', year: -96, month: 3, until: 11, power: 'ptolemies',
    away: 'King Ptolemy Apion of Cyrene is dead and has left his kingdom to the Roman people. The Senate has declared its cities free and kept only the king\'s own lands for the Roman people.' },
  // Livy, Periochae 93; Appian, Mithridatic Wars 71; Sallust, Histories 4.69.9. Nicomedes died late in 75 BC, and the
  // will is read in the House in December, before Mithridates moves on Bithynia in the spring of 74 or 73 (R428: the
  // war's line, data/histwars.ts 'lucullus', breaks out in a January, so the will must come in the year before it).
  { id: 'tst_bithynia', year: -75, month: 11, power: 'bithynia', news: 'nicomedes_will', away: '' },
  // Plutarch, Pompey 25–26; Dio 36.23–37; Cicero, On the Command of Gnaeus Pompeius 59. Gabinius took office in
  // December 68 and the law passed early in 67, the sea cleared by midsummer: the day waits through April.
  { id: 'tst_gabinia', year: -67, month: 0, until: 3, needs: [POMPEY],
    away: 'The people have passed the tribune Gabinius\' law over the Senate\'s head: Pompey is to have the whole sea against the pirates for three years, with fifty miles inland from every shore, five hundred ships and twenty-four legates. The price of grain fell the same day.' },
  // Cicero, On the Command of Gnaeus Pompeius; Plutarch, Pompey 30; Dio 36.42–44. Early in 66, while Pompey wintered in
  // Cilicia: the day waits through April.
  { id: 'tst_manilia', year: -66, month: 0, until: 3, power: 'pontus', needs: [POMPEY], war: 'lucullus',
    away: 'The people have passed the tribune Manilius\' law: the war with Mithridates and Tigranes goes to Pompey, with all the East to command, and Lucullus is to come home.' },
  // Plutarch, Cato the Younger 34–38; Cicero, For Sestius 57–63; Velleius 2.45.4. Early in 58, about the time of
  // Cicero's exile in March; Cato sailed later that year: the day waits through June.
  { id: 'tst_cyprus', year: -58, month: 2, until: 5, power: 'ptolemies', needs: [['clodius'], ['cato']],
    away: 'The tribune Clodius has carried a law that takes Cyprus from its king, a friend and ally of the Roman people, and sends Cato to take it. All Rome knows why: Cato is honest, and Clodius wants him a long way off.' },
];
/** An ending told only after its start (R428, G5): Cato's return from Cyprus (data/foreignNews.ts 'cato_cyprus') is
 *  silent when Clodius' law was silenced; the Manilian law tells the pirates' war as its own start when the Gabinian
 *  law was silenced. */
const ENDINGS: Record<string, string> = { tst_cyprus: 'cato_cyprus' };

/** The effects of each choice (the hints read these). */
export const WILLS = {
  cyrFreeDig: 1, cyrFreeAtt: 3,
  cyrProvInf: 2, cyrProvOpt: -2,
  cyrLands: 300_000, cyrLandsOpt: 1,
  bitTakeOpt: 2, bitTakeAtt: -10,
  bitBoyDig: -1, bitBoyRegard: 10,
  bitAskInf: 3,
  gabFor: 12, gabForOpt: -3, gabForPop: 2, gabForGrain: 4,
  gabAgainst: -10, gabAgainstOpt: 3,
  manFor: 10, manForOpt: -2,
  manLucDig: 2, manLucPompey: -8, manLucOpt: 2,
  cypAgainstDig: 1, cypAgainstOpt: 2, cypAgainstClodius: -10,
  cypCatoClodius: 6, cypCato: -4,
} as const;
const W = WILLS;

/** A senator in his seat: in Rome, not in exile, not away with an army or on a post. */
const inHouse = (s: GameState): boolean => {
  const pc = player(s);
  return pc.alive && !pc.exiled && pc.senator && s.player.inRome && !s.player.command && !s.player.post && !s.player.staffPost;
};
/** The first of these famous men alive (not the player's kin). */
const manOf = (s: GameState, keys: string[]): Person | undefined => keys.map((k) => living(s, k)).find((p): p is Person => !!p);
/** A famous man the scene needs is known to be dead (a man the game never brought on stops it too: he has no part to play). */
const missing = (s: GameState, c: Causa): boolean => (c.needs ?? []).some((keys) => !manOf(s, keys));
/** A people stands this year and has not been absorbed or destroyed. */
const stands = (s: GameState, id: string): boolean => !!POWER_DEFS[id] && powerExists(POWER_DEFS[id], s.year) && !s.foreign?.[id]?.gone;
export const holds = (s: GameState, c: Causa): boolean => {
  if ((c.power && !stands(s, c.power)) || missing(s, c) || s.era === 'civil_war' || offScriptRuler(s)) return false; // one man rules, and the people pass no Gabinius' law (R542)
  return !c.war || s.world.wars.some((w) => w.hist === c.war);
};
const causaOf = (id: string): Causa => CAUSAE.find((c) => c.id === id)!;
const stillHolds = (id: string) => (s: GameState): boolean => holds(s, causaOf(id)) && inHouse(s);

/** Each month: a cause due this month comes to a senator in the House as a scene (a crowded month waits, on a loosely
 *  dated day), to a senator away on a post as a friend's letter (engine/litteraeCuriae.ts), or is told in a line to
 *  anyone else. A day the sources date loosely waits for a senator out of Rome until its `until` month. A scene or
 *  letter that takes the place of the world's dated line marks that line heard; a cause silenced marks its ending
 *  silent too. */
export function testamentaMonthly(s: GameState): void {
  if (s.gameOver) return;
  litteraeMonthly(s); // the answers to the House's letters (engine/litteraeCuriae.ts), once a month
  for (const c of CAUSAE) {
    const due = held(s, c.id) || (c.year === s.year && s.month >= c.month);
    if (!due || s.flags[c.id] !== undefined) continue;
    if (c.news && s.flags[`fn_${c.news}`] !== undefined) { s.flags[c.id] = s.year; continue; } // the world's line was heard already
    if (!holds(s, c)) {
      s.flags[c.id] = s.year;
      s.flags[`tstHush_${c.id}`] = s.year;
      delete s.flags[`lcWait_${c.id}`];
      if (ENDINGS[c.id]) s.flags[`fn_${ENDINGS[c.id]}`] ??= s.year;
      continue;
    }
    const way = houseDay(s, c.id, inHouse(s), c.year * 12 + (c.until ?? c.month));
    if (way === 'wait') continue;
    s.flags[c.id] = s.year;
    if (way === 'scene') {
      s.pending.push({ eventId: c.id, ctx: {} });
      if (c.news) s.flags[`fn_${c.news}`] = s.year;
    } else if (way === 'line' && c.away) log(s, c.away, 'world');
  }
}

// ————— effects —————

/** A famous man's opinion of you moves: the words ('' when none of these men is alive). */
function opinion(s: GameState, keys: string[], d: number): string {
  const p = manOf(s, keys);
  if (!p) return '';
  addOpinion(p, d, 'what you said in the House');
  return `${shortName(p)}'s opinion of you ${sg(d)}`;
}
/** A people's attitude to Rome, or its regard for you, moves (while it stands). */
function court(s: GameState, id: string, label: string, field: 'attitude' | 'you', d: number): string {
  if (!stands(s, id)) return '';
  const f = foreignOf(s, id);
  const before = field === 'you' ? (f.you ?? 0) : f.attitude;
  const after = clamp(before + d, -100, 100);
  if (field === 'you') f.you = after;
  else f.attitude = after;
  return `${label} ${field === 'you' ? 'regard for you' : 'attitude to Rome'} ${sg(after - before)}`;
}
const pompeyHint = (s: GameState, d: number) => (manOf(s, POMPEY) ? `Pompey's opinion of you ${sg(d)}` : '');
const joinHint = (...parts: string[]) => parts.filter(Boolean).join('; ') || 'Nothing changes';

const EV: Record<string, EventDef> = {
  tst_cyrene: {
    id: 'tst_cyrene', image: '📜', title: () => 'The Will of King Apion', valid: stillHolds('tst_cyrene'),
    text: () => 'A letter with the royal seal of Cyrene is read in the House. King Ptolemy Apion is dead, a bastard of the Ptolemies who ruled the five cities of Cyrene for twenty years, and in his will he leaves his kingdom to the Roman people.\n\nThe fathers do not want it. It is far away, it grows silphium and horses and quarrels, and no one is eager to govern it. But the king\'s own estates are rich, and the tax-farmers are already at the door of the House.',
    options: [
      { label: 'Move that the cities be left free.', hint: () => `Dignitas +${W.cyrFreeDig}; Egypt's attitude to Rome +${W.cyrFreeAtt}`,
        effect: (s) => fx.join('The House decrees it: the cities of Cyrene are free, and only the king\'s own lands pass to the Roman people. In Alexandria they hear that Rome took nothing of the Ptolemies\' that it was not given', fx.dignitas(s, W.cyrFreeDig), court(s, 'ptolemies', 'Egypt\'s', 'attitude', W.cyrFreeAtt)) },
      { label: 'Move that a praetor be sent to govern it.', hint: () => `Influence +${W.cyrProvInf}; standing with the Optimates ${sg(W.cyrProvOpt)}`,
        effect: (s) => fx.join('Too far, too poor, too Greek, the consulars say, and the cities are declared free all the same. But the tax-farmers at the door remember who spoke for them', fx.influence(s, W.cyrProvInf), fx.standing(s, 'optimates', W.cyrProvOpt)) },
      { label: 'Ask only that the king\'s lands be let for the treasury.', hint: () => `The treasury +${W.cyrLands.toLocaleString('en-US')} denarii; standing with the Optimates +${W.cyrLandsOpt}`,
        effect: (s) => { s.world.treasury += W.cyrLands; return fx.join('The censors will let the royal estates, and their rents will come to the treasury every year, if the neighbours can be kept from moving the boundary stones', `the treasury +${W.cyrLands.toLocaleString('en-US')} denarii`, fx.standing(s, 'optimates', W.cyrLandsOpt)); } },
    ],
  },
  tst_bithynia: {
    id: 'tst_bithynia', image: '📜', title: () => 'The Will of King Nicomedes', valid: stillHolds('tst_bithynia'),
    text: () => 'King Nicomedes of Bithynia is dead, the old friend of Rome whom Mithridates twice drove from his throne and Rome twice put back, and his will is read in the House. He leaves his kingdom to the Roman people: the straits, the timber, the royal treasury, the cities of Nicomedia and Nicaea.\n\nThere is a boy, the son of his queen Nysa, whom some at the Bithynian court call the heir. The consuls say Nicomedes had no lawful son. In Pontus, men say, Mithridates is listening.',
    options: [
      { label: 'Move that the kingdom be taken as he willed it.', hint: (s) => joinHint(`Standing with the Optimates +${W.bitTakeOpt}`, stands(s, 'pontus') ? `Pontus's attitude to Rome ${sg(W.bitTakeAtt)}` : ''),
        effect: (s) => fx.join('The House accepts the inheritance, and Bithynia is a province now. Mithridates, men say, has spent ten years drilling an army in the Roman manner, and he will not let Rome have the straits', fx.standing(s, 'optimates', W.bitTakeOpt), court(s, 'pontus', 'Pontus\'s', 'attitude', W.bitTakeAtt)) },
      { label: 'Speak for the queen\'s son.', hint: (s) => joinHint(`Dignitas ${sg(W.bitBoyDig)}`, stands(s, 'pontus') ? `Pontus's regard for you +${W.bitBoyRegard}` : ''),
        effect: (s) => fx.join('A king\'s son is a king\'s son, you say, and Rome should not inherit from a man who has an heir. The House votes against you, and the will stands. In Pontus your name is written down: Mithridates says the same, and will say it with an army', fx.dignitas(s, W.bitBoyDig), court(s, 'pontus', 'Pontus\'s', 'you', W.bitBoyRegard)) },
      { label: 'Ask what the king left in his treasury.', hint: () => `Influence +${W.bitAskInf}`,
        effect: (s) => fx.join('The royal treasury, the estates, the ships in the harbour of Nicomedia: the clerks read the list, and the tax-farmers at the door of the House take note of the senator who asked. Bithynia is a province now', fx.influence(s, W.bitAskInf)) },
    ],
  },
  tst_gabinia: {
    id: 'tst_gabinia', image: '⚓', title: () => 'The Sea for Pompey', valid: stillHolds('tst_gabinia'),
    text: () => 'The pirates have burned the fleet at Ostia, carried off two praetors with their lictors, and stopped the grain ships; bread is dear in Rome. The tribune Gabinius proposes that one man, unnamed but everyone knows who, be given the whole sea for three years, and every coast fifty miles inland, with as many ships, men and legates of senatorial rank as he asks.\n\nThe House is against it almost to a man: no one has ever held such power. Catulus will speak against it in the Assembly. The people will vote it whatever the fathers say.',
    options: [
      { label: 'Speak for the law: give Pompey the sea.', hint: (s) => joinHint(pompeyHint(s, W.gabFor), `standing with the Optimates ${sg(W.gabForOpt)}`, `standing with the Populares +${W.gabForPop}`, `grain +${W.gabForGrain}`),
        effect: (s) => { s.world.grain = clamp(s.world.grain + W.gabForGrain, 0, 100); return fx.join('You are nearly alone among the fathers; the other is a young man of the Julii. The law passes in the Assembly with a roar, and the price of grain falls the same day', opinion(s, POMPEY, W.gabFor), fx.standing(s, 'optimates', W.gabForOpt), fx.standing(s, 'populares', W.gabForPop), `grain +${W.gabForGrain}`); } },
      { label: 'Stand with Catulus against it.', hint: (s) => joinHint(`Standing with the Optimates +${W.gabAgainstOpt}`, pompeyHint(s, W.gabAgainst)),
        effect: (s) => fx.join('Catulus asks the people whom they will turn to if they put everything on Pompey and Pompey falls, and they shout back: "You!" The law passes all the same. The House remembers who stood with it, and so does Pompey', fx.standing(s, 'optimates', W.gabAgainstOpt), opinion(s, POMPEY, W.gabAgainst)) },
      { label: 'Vote with the House, and say nothing.', hint: () => 'Nothing changes',
        effect: () => 'You vote with the fathers, and the people vote the other way. In three months, men say, the sea will be clear.' },
    ],
  },
  tst_manilia: {
    id: 'tst_manilia', image: '🦅', title: () => 'The East for Pompey', valid: stillHolds('tst_manilia'),
    text: (s) => `${s.log.some((l) => l.year >= -68 && l.year > headSinceOf(s) && /VICTORY: the war against (?:the )?Cilician pirates/.test(l.text)) ? 'You broke the pirates in Cilicia yourself; Pompey has swept up what was left of them, all round the sea, in a single summer' : s.flags.tstHush_tst_gabinia !== undefined ? 'Pompey has cleared the sea of pirates in a single summer, under a law the people carried last year over the fathers\' heads' : 'The pirates are gone from the sea, as Pompey promised'}, and he is still in Cilicia with his ships and his legates. Now the tribune Manilius proposes that he take the war with Mithridates and Tigranes too, and all the East with it. Lucullus, who has beaten both kings with a few legions, is to come home.\n\nThe tax-farmers want Lucullus gone: he made the cities of Asia solvent at their expense. ${manOf(s, ['cicero', 'cicero_y']) ? 'The praetor Cicero will speak for the law in the Assembly, in his finest Latin. ' : ''}Catulus and Hortensius will speak against it.`,
    options: [
      { label: 'Speak for giving Pompey the war.', hint: (s) => joinHint(pompeyHint(s, W.manFor), `standing with the Optimates ${sg(W.manForOpt)}`),
        effect: (s) => fx.join('One general, one war, you say, and the man who cleared the sea in three months can finish the kings in one. The law passes. Lucullus will come home to his gardens and his fishponds', opinion(s, POMPEY, W.manFor), fx.standing(s, 'optimates', W.manForOpt)) },
      { label: 'Speak for Lucullus, who has nearly won it.', hint: (s) => joinHint(`Dignitas +${W.manLucDig}`, pompeyHint(s, W.manLucPompey), `standing with the Optimates +${W.manLucOpt}`),
        effect: (s) => fx.join('Lucullus beat two kings with a tenth of their numbers, you say, and the men who want him gone are the men whose loans he cut. The law passes all the same; but the House heard you, and so did Pompey', fx.dignitas(s, W.manLucDig), opinion(s, POMPEY, W.manLucPompey), fx.standing(s, 'optimates', W.manLucOpt)) },
      { label: 'Say nothing.', hint: () => 'Nothing changes',
        effect: () => 'The law passes in the Assembly. The East belongs to Pompey now.' },
    ],
  },
  tst_cyprus: {
    id: 'tst_cyprus', image: '🏝', title: () => 'Cyprus and Cato', valid: stillHolds('tst_cyprus'),
    text: () => 'The tribune Clodius has a law before the people: Cyprus is to be taken from its king, Ptolemy, the brother of the Piper of Egypt, though he is a friend and ally of the Roman people, and his treasure brought to Rome. Cato is to go and take it.\n\nClodius has never forgiven the king, men say: when the pirates held him for ransom years ago, Ptolemy sent two talents. And the law takes the most honest man in Rome a long way off, the same month Clodius means to deal with Cicero.',
    options: [
      { label: 'Speak against robbing a friendly king.', hint: () => `Dignitas +${W.cypAgainstDig}; standing with the Optimates +${W.cypAgainstOpt}; Clodius' opinion of you ${sg(W.cypAgainstClodius)}`,
        effect: (s) => fx.join('A king who is a friend and ally of the Roman people, robbed by a tribune\'s law because he was mean with a ransom: you say it plainly. The law passes all the same, and Clodius\' gangs know your house now', fx.dignitas(s, W.cypAgainstDig), fx.standing(s, 'optimates', W.cypAgainstOpt), opinion(s, ['clodius'], W.cypAgainstClodius)) },
      { label: 'Say that Cato is the very man for it.', hint: () => `Clodius' opinion of you +${W.cypCatoClodius}; Cato's opinion of you ${sg(W.cypCato)}`,
        effect: (s) => fx.join('Clodius grins: that was the point. Cato goes, because it is the law, and he does not thank you for the compliment', opinion(s, ['clodius'], W.cypCatoClodius), opinion(s, ['cato'], W.cypCato)) },
      { label: 'Say nothing.', hint: () => 'Nothing changes',
        effect: () => 'The law passes. Cato sails for Cyprus, and the king, men say, will not wait for him.' },
    ],
  },
};

// ————— by letter, for a senator away (R428) —————

const day = (id: string, d: Omit<LetterDay, 'holds'>): LetterDay => ({ ...d, holds: (s) => holds(s, causaOf(id)) });
registerDays({
  tst_cyrene: day('tst_cyrene', {
    motion: () => 'King Ptolemy Apion of Cyrene is dead and has left his kingdom to the Roman people. The fathers will vote this month on what to do with it: the consulars want the cities declared free and only the king\'s lands kept, and the tax-farmers want a praetor sent to govern it all.',
    outcome: 'The cities of Cyrene are declared free, and only the king\'s lands pass to the Roman people.',
    pro: [{ k: 'dig', n: W.cyrFreeDig }, { k: 'att', power: 'ptolemies', label: 'Egypt\'s', n: W.cyrFreeAtt }],
    con: [{ k: 'inf', n: W.cyrProvInf }, { k: 'standing', f: 'optimates', n: W.cyrProvOpt }],
  }),
  tst_bithynia: day('tst_bithynia', {
    motion: () => 'King Nicomedes of Bithynia is dead, and his will leaves his kingdom to the Roman people. The House will vote before the month is out on taking it as he willed; some at the Bithynian court say the son of his queen Nysa is the heir, and men say Mithridates is listening.',
    outcome: 'The House accepts the inheritance, and Bithynia is a province.',
    news: 'nicomedes_will',
    pro: [{ k: 'standing', f: 'optimates', n: W.bitTakeOpt }, { k: 'att', power: 'pontus', label: 'Pontus\'s', n: W.bitTakeAtt }],
    con: [{ k: 'dig', n: W.bitBoyDig }, { k: 'regard', power: 'pontus', label: 'Pontus\'s', n: W.bitBoyRegard }],
  }),
  tst_gabinia: day('tst_gabinia', {
    plebs: true,
    motion: () => 'The pirates have burned the fleet at Ostia and bread is dear. The tribune Gabinius proposes to give one man, and everyone knows who, the whole sea for three years; the House is against it almost to a man, and the people will vote on it within the month whatever the fathers say.',
    outcome: 'The law passes in the Assembly over the Senate\'s head, and Pompey has the sea.',
    pro: [{ k: 'man', keys: POMPEY, name: 'Pompey', n: W.gabFor }, { k: 'standing', f: 'optimates', n: W.gabForOpt }, { k: 'standing', f: 'populares', n: W.gabForPop }, { k: 'grain', n: W.gabForGrain }],
    con: [{ k: 'standing', f: 'optimates', n: W.gabAgainstOpt }, { k: 'man', keys: POMPEY, name: 'Pompey', n: W.gabAgainst }],
  }),
  tst_manilia: day('tst_manilia', {
    plebs: true,
    motion: () => 'The tribune Manilius proposes that Pompey take the war with Mithridates and Tigranes as well, and all the East, and that Lucullus come home. Catulus and Hortensius will speak against it; the people will vote within the month.',
    outcome: 'The Manilian law passes, and the war in the East is Pompey\'s.',
    pro: [{ k: 'man', keys: POMPEY, name: 'Pompey', n: W.manFor }, { k: 'standing', f: 'optimates', n: W.manForOpt }],
    con: [{ k: 'dig', n: W.manLucDig }, { k: 'man', keys: POMPEY, name: 'Pompey', n: W.manLucPompey }, { k: 'standing', f: 'optimates', n: W.manLucOpt }],
  }),
  tst_cyprus: day('tst_cyprus', {
    plebs: true,
    motion: () => 'The tribune Clodius has a law before the people to take Cyprus from its king, a friend and ally of the Roman people, and to send Cato to take it. Everyone knows why: Cato is honest, and Clodius wants him far away. It will be voted this month.',
    outcome: 'The law passes, and Cato sails for Cyprus.',
    pro: [{ k: 'man', keys: ['clodius'], name: 'Clodius', n: W.cypCatoClodius }, { k: 'man', keys: ['cato'], name: 'Cato', n: W.cypCato }],
    con: [{ k: 'dig', n: W.cypAgainstDig }, { k: 'standing', f: 'optimates', n: W.cypAgainstOpt }, { k: 'man', keys: ['clodius'], name: 'Clodius', n: W.cypAgainstClodius }],
  }),
});

Object.assign(EVENTS, EV);
