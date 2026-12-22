// The lesser offices: the boards of the vigintisexviri, a young man's first year of public work before
// the quaestorship. The mint, the night watch and the prisons, the freedom courts, the streets: each
// has its own month-by-month work, one hard case in the middle of the year, and a name at the end.
import { comitia } from './tribus';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS, notInRome } from './actions';
import { clamp, pick, rand } from './rng';
import { age, gentes, log, player, stat } from './util';
import { absMonth } from './courts';
import { isWard } from './childState';
import * as fx from './effects';
import { ancestorsMasked } from './station';
import { inUse } from '../data/datedThings';

export interface BoardDef {
  id: string;
  name: string;
  latin: string;
  desc: string;
  /** the board's own action */
  action: string;
  /** the hard case of the year */
  event: string;
}

export const BOARDS: BoardDef[] = [
  { id: 'monetales', name: 'Master of the Mint', latin: 'Tresvir Monetalis', desc: 'Strike the Republic\'s silver, and choose what it shows: a god, Roma, or your own ancestors.', action: 'board_mint', event: 'board_coin' },
  { id: 'capitales', name: 'Keeper of the Prison', latin: 'Tresvir Capitalis', desc: 'The night watch, the prison by the Forum, and the executioner.', action: 'board_watch', event: 'board_execution' },
  { id: 'stlitibus', name: 'Judge of Freedom', latin: 'Decemvir Stlitibus Iudicandis', desc: 'Hear the suits of men who claim they were born free.', action: 'board_freedom', event: 'board_claim' },
  { id: 'viis', name: 'Warden of the Streets', latin: 'Quattuorvir Viis Purgandis', desc: 'Keep the streets of Rome clear, paved and passable.', action: 'board_streets', event: 'board_portico' },
];
export const BOARD_BY_ID: Record<string, BoardDef> = Object.fromEntries(BOARDS.map((b) => [b.id, b]));

const MIN_AGE = 18;
const MAX_AGE = 30;
const SEEK_COST = 3;
const onBoard = (s: GameState, id: string) => s.player.board?.id === id && player(s).alive;
const pct = (p: number) => `${Math.round(p * 100)}%`;

/** Odds of a place on a board: a known name and friends count. */
export function boardChance(s: GameState): number {
  const pc = player(s);
  const fam = s.families[s.playerFamilyId];
  return clamp(0.3 + pc.dignitas / 150 + fam.prestige / 250 + s.player.influence / 120 + (fam.patrician ? 0.1 : 0), 0.15, 0.9);
}

function seekBlocked(s: GameState): string | null {
  const why = notInRome(s);
  if (why) return why;
  if (player(s).currentOffice || s.player.staffPost || s.player.soldier) return 'You already have a post to serve in this year.';
  if (s.player.board) return 'You already sit on a board this year.';
  if (s.flags.boardTried === s.year) return 'You have asked once this year already.';
  if (s.player.influence < SEEK_COST) return `Needs ${SEEK_COST} influence.`;
  return null;
}

ACTIONS.push(
  {
    id: 'seek_board', name: 'Seek a Lesser Office', category: 'politics',
    desc: 'The twenty-six: the young men who mint the coin, keep the prison, judge the freedom suits and sweep the streets. A year\'s work before the quaestorship, and the first time your name is spoken as a magistrate\'s.',
    visible: (s) => inUse('vigintivirate', s.year) && !isWard(s) && !s.flags.boardHeld && !s.player.board && age(s, player(s)) >= MIN_AGE && age(s, player(s)) <= MAX_AGE && !player(s).offices.some((o) => o.office === 'quaestor'),
    blocked: seekBlocked,
    odds: boardChance,
    gain: () => `Influence −${SEEK_COST} to ask. Win a place: a year on the board, its own work each month, and dignitas +5 at the end. One try a year.`,
    arg: {
      kind: 'stat', label: 'Which board?',
      options: () => BOARDS.map((b) => ({ value: b.id, label: `${b.name} (${b.latin})`, detail: b.desc })),
    },
    run: (s, arg) => {
      const b = BOARD_BY_ID[String(arg)];
      if (!b) return 'No such board.';
      s.flags.boardTried = s.year;
      const p = boardChance(s); // the odds he was shown, before the favours are spent
      s.player.influence -= SEEK_COST;
      if (rand(s) < p) {
        s.player.board = { id: b.id, until: absMonth(s) + 12, since: absMonth(s) };
        log(s, `You take your seat as ${b.name} (${b.latin}).`, 'politics');
        return fx.join(`${comitia(s) ? 'The tribes give you your place' : 'The Senate gives you your place'}: ${b.name}, for a year`, `Influence −${SEEK_COST}`);
      }
      return fx.join('Other men had more friends this year. Try again next year', `Influence −${SEEK_COST}`);
    },
  },
  {
    id: 'board_mint', name: 'Strike the Silver', category: 'office', desc: 'A month at the mint on the Capitol, overseeing the dies and the weighing.',
    visible: (s) => onBoard(s, 'monetales'), blocked: notInRome,
    gain: () => 'Stewardship check: dignitas +1 and the Treasury\'s thanks; at worst short weight and a reprimand (dignitas −1)',
    odds: (s) => fx.checkChance(s, 'stewardship', 7),
    run: (s) => (fx.roll(s, fx.checkChance(s, 'stewardship', 7))
      ? fx.join(pick(s, ['Every coin of the month weighs true.', 'You catch a die-cutter shaving the silver, and the Treasury is grateful.', 'A new issue goes out with your name in tiny letters under the horses.']), fx.dignitas(s, 1))
      : fx.join(pick(s, ['A bag of denarii comes back from the Treasury short weight.', 'The moneyers have been mixing in copper. It happened on your watch.']), fx.dignitas(s, -1))),
  },
  {
    id: 'board_watch', name: 'Keep the Night Watch', category: 'office', desc: 'Walk the streets after dark with the watchmen and the lictors\' slaves: fires, thieves and drunk young nobles.',
    visible: (s) => onBoard(s, 'capitales'), blocked: notInRome,
    gain: () => 'Intrigue check: popularity +2, and 30% of the time influence +2 as well; failure: stress +4',
    odds: (s) => fx.checkChance(s, 'intrigue', 8),
    run: (s) => (fx.roll(s, fx.checkChance(s, 'intrigue', 8))
      ? fx.join(pick(s, ['You put out a fire in the Subura before it takes the block.', 'You catch a gang of housebreakers with the silver still on them.', 'You find a senator\'s son face down in a gutter, and send him home quietly. His father will remember.']), fx.popularity(s, 2), rand(s) < 0.3 ? fx.influence(s, 2) : '')
      : fx.join(pick(s, ['A night of shouting and smoke, and nothing caught.', 'The thieves know the alleys better than your watchmen.']), fx.stress(s, 4))),
  },
  {
    id: 'board_freedom', name: 'Hear a Freedom Suit', category: 'office', desc: 'A man held as a slave says he was born free. His master says otherwise. You and your nine colleagues decide.',
    visible: (s) => onBoard(s, 'stlitibus'), blocked: notInRome,
    gain: () => 'Learning check: clients +2 and dignitas +1; failure: dignitas −1',
    odds: (s) => fx.checkChance(s, 'learning', 8),
    run: (s) => (fx.roll(s, fx.checkChance(s, 'learning', 8))
      ? fx.join(pick(s, ['The birth register from his town settles it. He walks out a citizen, and his whole street comes to your door.', 'You find the forged bill of sale. The man is free.', 'The man is a slave after all; you say so plainly, and even his friends respect it.']), fx.clients(s, 2), fx.dignitas(s, 1))
      : fx.join(pick(s, ['The witnesses contradict each other until no one can tell. Your colleagues outvote you.', 'You rule, and the next day the evidence turns out to have been bought.']), fx.dignitas(s, -1))),
  },
  {
    id: 'board_streets', name: 'Clear the Streets', category: 'office', desc: 'Carts, stalls, rubbish, sagging balconies and potholes: Rome\'s streets, and the men who block them.',
    visible: (s) => onBoard(s, 'viis'), blocked: notInRome,
    gain: () => 'Stewardship check: popularity +2; failure: popularity −1',
    odds: (s) => fx.checkChance(s, 'stewardship', 7),
    run: (s) => (fx.roll(s, fx.checkChance(s, 'stewardship', 7))
      ? fx.join(pick(s, ['The Clivus Argentarius is passable again for the first time in a year.', 'You have the stalls cleared from the Vicus Tuscus, and the shopkeepers grumble and then thank you.', 'New paving on the Sacred Way, and the drains under it cleaned.']), fx.popularity(s, 2))
      : fx.join(pick(s, ['The stallholders are back the morning after you clear them.', 'A builder\'s cart overturns and blocks the Argiletum for three days.']), fx.popularity(s, -1))),
  },
);

/** Called each month: the hard case in the middle of the year, and the end of the year on the board. */
export function boardsMonthly(s: GameState): void {
  const b = s.player.board;
  if (!b || s.gameOver) return;
  const def = BOARD_BY_ID[b.id];
  const now = absMonth(s);
  if (!def || !player(s).alive) { delete s.player.board; return; }
  if (!b.caseDone && now - b.since >= 5 && s.player.inRome && !s.pending.length) {
    b.caseDone = true;
    s.pending.push({ eventId: def.event, ctx: {} });
  }
  if (now >= b.until - 1) {
    delete s.player.board;
    s.flags.boardHeld = 1;
    const pc = player(s);
    s.player.houseHistory.push(`${s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`}: ${pc.praenomen} ${pc.nomen} served a year as ${def.latin}.`);
    log(s, `Your year as ${def.name} is over. ${fx.dignitas(s, 5)}.`, 'politics');
  }
}

const imperialMint = (s: GameState) => s.year > -28 && !inUse('mint_names', s.year);
const earlyMint = (s: GameState) => !inUse('mint_types', s.year);
const MINT_TEXT = 'Each year the masters of the mint choose what the Republic\'s silver shows. For a century it was always Roma in her helmet, and the Twins on horseback. Now young men put their own ancestors on it: the founder of the house, a famous victory, a pun on the family name. The die-cutter waits for your design.';
const EV: Record<string, EventDef> = {
  board_coin: {
    id: 'board_coin', image: '🪙', title: () => 'Your Coin',
    valid: (s) => !!s.player.board,
    // the emperor's head and the types of his house once the moneyers' names are gone (about 4 BC); Roma and the Twins, and no
    // more than a small mark of the moneyer's own, before about 137 BC; the two-faced god and the chariot before the denarius
    text: (s) => (imperialMint(s)
      ? 'The coin is the emperor\'s now: his head is on one side of it, and the palace has the last word on the other. But someone has to put a design before the palace, and this year it falls to your board. The die-cutter waits to hear what you will propose.'
      : earlyMint(s) ? `Rome's silver shows what it has shown since the first of it was struck: ${inUse('denarius', s.year) ? 'Roma in her helmet, and the Twins on horseback' : 'the young god with two faces, and Jupiter in his chariot'}. The masters of the mint may add no more than a small mark of their own beside the horses. The die-cutter waits to hear what yours will be.`
      : MINT_TEXT),
    options: [
      { label: 'Your ancestors.', labelFn: (s) => (imperialMint(s) ? 'The emperor\'s own ancestors.' : earlyMint(s) ? 'The first letters of your name.' : ancestorsMasked(s) ? 'Your ancestors.' : 'Your own name, and the story of how you came by it.'), hint: () => 'House prestige +2, dignitas +3; a few old senators find it vulgar', effect: (s) => { s.families[s.playerFamilyId].prestige += 2; return fx.join(imperialMint(s) ? 'The palace takes the design as it stands, and the old houses hear whose it was' : earlyMint(s) ? 'For a year every purse in Italy carries three letters of your name' : ancestorsMasked(s) ? 'For a year every purse in Italy carries your family\'s story' : 'For a year every purse in Italy carries your name, and the old houses learn it', 'House prestige +2', fx.dignitas(s, 3)); } },
      { label: 'The gods of Rome.', labelFn: (s) => (earlyMint(s) ? 'A thunderbolt, for Jupiter.' : 'The gods of Rome.'), hint: () => 'Popularity +2, and the priests approve', effect: (s) => fx.join(earlyMint(s) ? 'A thunderbolt no bigger than a grain of wheat. Nobody objects to Jupiter' : 'Jupiter in his chariot, hurling the thunderbolt. Nobody objects to Jupiter', fx.popularity(s, 2), fx.standing(s, 'optimates', 2)) },
      { label: 'A message for the times.', labelFn: (s) => (earlyMint(s) ? 'An ear of wheat, for the farmers.' : 'A message for the times.'), hint: () => '+4 standing with the Populares, −2 with the Optimates', effect: (s) => fx.join(imperialMint(s) ? 'Liberty in her cap, as emperors like to show her. Everyone who handles the coin may think what he likes' : earlyMint(s) ? 'An ear of wheat under the horses. The farmers who come in to market show it to one another' : 'Liberty in her cap, and a voting urn. Everyone who handles the coin understands it', fx.standing(s, 'populares', 4), fx.standing(s, 'optimates', -2)) },
    ],
  },
  board_execution: {
    id: 'board_execution', image: '⛓', title: () => 'In the Tullianum',
    valid: (s) => !!s.player.board,
    text: () => 'A slave is to be strangled in the prison tonight for murdering his master. Before dark, a freedman of a great house comes to you with a purse: the slave knows things his patron would rather not have said in the last hour of his life, and it would be convenient if the sentence were carried out early, and quietly.',
    options: [
      { label: 'Carry out the sentence as the law says.', hint: () => 'Dignitas +3', effect: (s) => fx.join('At the proper hour, with the proper witnesses. What the man says before the end, you keep to yourself', fx.dignitas(s, 3)) },
      { label: 'Take the purse.', hint: () => `+2,000 denarii, influence +3; ${pct(0.2)} it comes out (dignitas −8)`, effect: (s) => {
        const out = rand(s) < 0.2;
        return fx.join('It is done before the evening lamps are lit', fx.money(s, 2000), fx.influence(s, 3), out ? fx.join('A watchman talks. The story goes round the Forum', fx.dignitas(s, -8)) : '');
      } },
      { label: 'Hear what the slave has to say.', hint: (s) => `Intrigue check, ${pct(fx.checkChance(s, 'intrigue', 9))}: a secret worth influence +6; otherwise stress +6`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'intrigue', 9))
        ? fx.join('He talks for an hour. You write nothing down, and remember all of it', fx.influence(s, 6))
        : fx.join('He tells you nothing but curses. The great house learns you asked', fx.stress(s, 6))) },
    ],
  },
  board_claim: {
    id: 'board_claim', image: '⚖', title: () => 'A Claim of Free Birth',
    valid: (s) => !!s.player.board,
    text: () => 'A young woman stands before your board. She says she was stolen as a child from a free family in Campania and sold in Rome. Her master is a senator who sits three rows from the consuls. Her mother is here, old and poor, with nothing but a birthmark to describe and a neighbour to swear to it.',
    options: [
      { label: 'Find for her.', hint: () => 'Popularity +5, clients +3; the senator\'s house turns against you (relation −15)', effect: (s) => {
        const fams = Object.values(s.families).filter((f) => !f.isPlayer).sort((a, b) => b.prestige - a.prestige).slice(0, 5);
        const fam = fams.length ? fams[Math.floor(rand(s) * fams.length)] : undefined;
        if (fam) fam.relation = clamp(fam.relation - 15, -100, 100);
        return fx.join('The mother weeps in the Forum. The whole street of the Subura cheers you home', fx.popularity(s, 5), fx.clients(s, 3), fam ? `The senator was one of the ${gentes(fam.nomen)}: relation −15` : '');
      } },
      { label: 'Find for the senator.', hint: () => '+5 standing with the Optimates; popularity −3', effect: (s) => fx.join('The evidence is thin, and the law is the law. The senator sends you a fine cup', fx.standing(s, 'optimates', 5), fx.popularity(s, -3)) },
      { label: 'Ask for proof from Campania.', hint: (s) => `Learning check, ${pct(fx.checkChance(s, 'learning', 9))}: the records settle it and both sides accept your ruling (dignitas +5); otherwise the records are lost and you must decide on nothing (stress +5)`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'learning', 9))
        ? fx.join('A census record from Capua settles it beyond argument. Both sides accept your ruling', fx.dignitas(s, 5))
        : fx.join('The records burned in the war. You must decide on nothing', fx.stress(s, 5))) },
    ],
  },
  board_portico: {
    id: 'board_portico', image: '🏛', title: () => 'The Senator\'s Portico',
    valid: (s) => !!s.player.board,
    text: (s) => `A consular has built a fine new portico in front of his house. It takes up half the street, and carts can no longer pass to the market. The shopkeepers have petitioned your board. ${stat(player(s), 'oratory') >= 10 ? 'You could make a speech of it.' : 'Your colleagues look at you.'}`,
    options: [
      { label: 'Order it pulled down.', hint: () => 'Popularity +6, dignitas +2; −6 standing with the Optimates', effect: (s) => fx.join('The columns come down in a day, with the whole street watching', fx.popularity(s, 6), fx.dignitas(s, 2), fx.standing(s, 'optimates', -6)) },
      { label: 'Ask him to move it back.', hint: () => 'Influence −2, popularity +2', effect: (s) => fx.join('He agrees, graciously, and takes two years about it', fx.influence(s, -2), fx.popularity(s, 2)) },
      { label: 'Let it stand.', hint: () => '+4 standing with the Optimates, popularity −3', effect: (s) => fx.join('The carts go round. The shopkeepers know whose side you are on', fx.standing(s, 'optimates', 4), fx.popularity(s, -3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
