// The Compitalia. Every January the neighbourhoods of Rome honoured the Lares of the crossroads at their little
// shrines: the street clubs (collegia) that kept them held games and a feast, and freedmen and slaves wore the
// magistrates' purple for a day. The clubs were also the street gangs' recruiting halls: the Senate banned them in
// 64 BC, Clodius restored them in 58, Caesar dissolved them again about 46 (Suetonius, Julius 42), and Augustus at last
// made them his own in 7 BC, with the Lares Augusti at every corner.
// The feast comes every year: a scene the first time a man keeps it, and again every few years or when something is
// at stake (the ban, the clubs restored, a street war, a candidacy); the other years it is a line in the log.
import { toPolls } from './romanYear';
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { isWard } from './childState';
import { hasSlaves } from './house';
import { age, player } from './util';
import { ofStanding } from './station';
import { churchAge, isChristian, queueRite, riteDue, riteLine, riteLog, riteOpening, riteYears, standing, type Opening } from './religionState';
import * as fx from './effects';
import { festGap, festOff } from './sceneRules';
import { waits } from './primordiaState';

export const GAMES = 300;
export const CLUB = 1000;
/** Years after a scene of the Compitalia before it is a scene again (even odds that year, certain the next). */
export const COMPITALIA_GAP = 10; // and the keep_compitalia action of engine/festa.ts when you choose (R531)

/** The Senate's ban, from the decree of 64 BC to Clodius' law of 58. */
const senateBan = (s: GameState) => s.year >= -64 && s.year < -58;
/** Caesar's law dissolving the clubs (about 46 BC), kept by Augustus until his street shrines of 7 BC. */
const caesarBan = (s: GameState) => s.year >= -46 && s.year < -7;
/** The clubs were banned between the decree of 64 BC and Clodius' law of 58, and again from about 46 BC to 7 BC. */
export const clubsBanned = (s: GameState) => senateBan(s) || caesarBan(s);
const gangWar = (s: GameState) => !!s.sflags.gangLead;
/** The Lares of Augustus stand beside the old Lares at every crossroads from 7 BC. */
const augustan = (s: GameState) => s.year >= -7 && s.era !== 'republic' && s.era !== 'crisis' && !churchAge(s);

/** Something at stake this January: the ban falls or is lifted, a street war, or a candidacy (not two years running). */
export const compitaliaAtStake = (s: GameState): boolean => s.year === -64 || s.year === -58 || s.year === -46 || gangWar(s) || (standing(s) && riteYears(s, 'compitalia') >= 2);

interface Street { ok?: (s: GameState) => boolean; stake?: boolean; body: (s: GameState) => string; ask: (s: GameState) => string }
const officersAsk = () => 'The officers have come to ask whether the great house on the street will help with the games.';
const STREETS: Street[] = [
  { ok: (s) => !augustan(s) && !churchAge(s) && !clubsBanned(s),
    body: () => 'It is the feast of the crossroads. At the little shrine where your street meets the next, the street club hangs a woollen doll for every free person in the houses around it and a woollen ball for every slave, and its officers, freedmen and shopkeepers, walk about in purple for a day.',
    ask: officersAsk },
  { ok: augustan,
    body: (s) => `It is the feast of the crossroads. At the shrine on your corner the street's officers, freedmen in borrowed purple, have set up ${s.year < 5 ? 'the new Lares of Augustus' : 'the Lares of Augustus'} beside the old ones, and hung a woollen doll for every free person in the street and a woollen ball for every slave.`,
    ask: officersAsk },
  // the night of the dolls
  { body: () => 'The night before the Compitalia every house in the street hangs its wool at the crossroads shrine: a doll for each free person, a ball for each slave, so that whatever walks the crossroads after dark will take the wool and spare the people. Your steward has counted the household twice, and found a ball short.',
    ask: (s) => (clubsBanned(s) ? 'In the morning the old men who keep the shrine, now there is no club to keep it, come to ask whether the great house will help with a feast.' : 'In the morning the street club\'s officers are at your door, in purple: the games at the shrine want a sponsor.') },
  // the Senate's ban
  { ok: senateBan, stake: true,
    body: (s) => `${s.year === -64 ? 'The Senate has banned the street clubs this winter as nurseries of riot' : 'The street clubs are still banned by decree of the Senate'}, and the Compitalia is kept quietly: no officers in purple, no games, only a few old men at the shrine on your corner who say they are neighbours, not a club, and hang the dolls and balls as their fathers did.`,
    ask: () => 'They have come, carefully, to ask whether the great house will pay for a little wine for the Lares.' },
  // Clodius gives the clubs back
  { ok: (s) => s.year === -58 || s.year === -57, stake: true,
    body: (s) => (s.year === -58
      ? 'Clodius, tribune since December, has a law before the people to give the street clubs back to the city, and the Subura has not waited for the vote. This Compitalia it makes up for six quiet years: games at every crossroads, officers in purple again, and new clubs nobody has heard of, full of young men with nothing to do between festivals.'
      : 'The second Compitalia since Clodius gave the clubs back, and the clubs have grown: new ones at every crossroads, with more young men than shrines, and officers who take their orders from the tribune\'s house.'),
    ask: () => 'Your street\'s club has a new president, a freedman with a broken nose, and he wants to know whether the great house will help with the games.' },
  // dissolved again by law
  { ok: caesarBan, stake: true,
    body: (s) => `${s.year === -46 ? 'The clubs are dissolved by law again this year' : 'The street clubs are dissolved by law'}, all but the guilds of ancient foundation, and the shrine on your corner has no officers in purple and no games: the neighbours keep it themselves. They hang the woollen dolls and balls as they always have, and pour the wine, and keep an eye out for informers.`,
    ask: () => 'An old cobbler from the end of the street has come to ask whether the great house will stand the neighbours their wine.' },
  // the clubs are the gangs' recruiting halls
  { ok: gangWar, stake: true,
    body: (s) => `The Compitalia, in a year when the street clubs are also the street gangs. At the shrine on your corner the club's young men have been seen drinking with ${s.sflags.gangLead ?? 'the gang leader'}'s people, and nobody on the street asks who paid for the wine. He pays better than the Lares.`,
    ask: () => 'The club\'s officers have come to ask whether the great house will help with the games, and both of you know what they are really asking.' },
  // a candidate
  { ok: (s) => standing(s) && !clubsBanned(s),
    body: (s) => `You are standing for office this year, and every candidate in Rome knows what the street clubs are worth: a club is a hundred votes that walk together, and a club that feasts at your expense in January remembers it ${toPolls(s) === 0 ? 'when the vote is called at the end of the month' : 'in the summer'}.`,
    ask: () => 'The officers of your own street are at your door before dawn, in their purple, with the president\'s little speech prepared: the games want a sponsor, and they have heard you are generous.' },
  // your freedman in purple
  { ok: (s) => !clubsBanned(s) && ofStanding(s),
    body: () => 'This year the president of the street club is one of your own freedmen, the cloth-dealer who rents the shop under your house. For one day he walks the street in a purple-bordered toga, the Lares\' magistrate, and the neighbours who buy their tunics from him bow as he passes.',
    ask: () => 'He has come, in his purple, to ask his patron to help with the games, and the whole street is watching to see what the great house gives.' },
  // the Church's age
  { ok: churchAge,
    body: () => 'The Compitalia still comes round in January, though the crossroads shrines are shabbier every year and the priest of the new church on the corner calls the Lares demons. The street club hangs its woollen dolls and balls all the same, and its officers, freedmen and shopkeepers, still walk about in purple for a day.',
    ask: () => 'They have come to ask, as their fathers asked yours, whether the great house will help with the games.' },
];
const GANG = STREETS.findIndex((o) => o.ok === gangWar);
const OPENINGS: Opening[] = STREETS.map((o, i) => ({
  ok: o.ok, stake: o.stake,
  // in a street war every opening says whose men the club's young men have been seen with
  text: (s) => `${o.body(s)}${gangWar(s) && i !== GANG ? ` The club's young men have been seen with ${s.sflags.gangLead}'s people. He pays better than the Lares.` : ''} ${ofStanding(s) ? o.ask(s) : o.ask(s).replace(/the great house on the street|the great house/g, 'your house')}`,
}));

export function compitaliaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.month !== 0 || s.flags.compitaliaYear === s.year || s.gameOver || pc.exiled || !s.player.inRome || isWard(s) || age(s, pc) < 20) return;
  if (imperialNames(s) && s.princepsId === s.playerId) return; // the street shrines are not the emperor's business
  const scene = !isChristian(s) && !festOff(s) && (compitaliaAtStake(s) || !waits(s, 'compitalia')) && riteDue(s, 'compitalia', festGap(s, COMPITALIA_GAP), compitaliaAtStake(s));
  s.flags.compitaliaYear = s.year;
  // the feast is in January and does not wait for February: beside one other scene it is still a scene, in a fuller month a line
  if (scene && s.pending.length < 2) { queueRite(s, 'compitalia', 'compitalia', OPENINGS); return; }
  const lead = s.sflags.gangLead;
  riteLog(s, 'compitalia', riteLine(s, 'compitalia', isChristian(s) ? [
    'The Compitalia: there is wool at every crossroads, and your door is the only one in the street without a doll. The street club leaves you a cake on the step all the same.',
    'The Compitalia: the street sits out of doors in the cold with its wine. You go by to the brethren, and wish them all a good evening, and they move their feet for you.',
  ] : [
    clubsBanned(s) ? `The Compitalia: with the clubs banned, a few old neighbours keep the shrine on your corner, quietly, and ${hasSlaves(s) ? 'your steward hangs the household\'s wool' : 'you hang your own wool'} there.` : 'The Compitalia: the street club\'s games at the shrine on your corner, boxers and a feast on trestles, and freedmen in purple for a day.',
    !hasSlaves(s) ? 'The Compitalia: you hang a woollen doll for each of your household at the crossroads shrine, among all the others.' : 'The Compitalia: your steward hangs a woollen doll for each free person of the household and a woollen ball for each slave at the crossroads shrine.',
    'The Compitalia: wool at every crossroads, wine at every shrine, and the whole street out of doors in the January cold.',
    augustan(s) ? 'The Compitalia: the officers of your street, freedmen in borrowed purple, sacrifice to the Lares of Augustus at the corner shrine.' : null,
    lead ? `The Compitalia: ${lead}'s young men drink at the crossroads shrine, and nobody on your street asks who paid for the wine.` : null,
    churchAge(s) ? 'The Compitalia: the crossroads shrines are shabbier every year, but the dolls still hang on your corner.' : null,
  ]));
}

const EV: Record<string, EventDef> = {
  compitalia: {
    id: 'compitalia', image: '🏮', title: () => 'The Compitalia',
    text: (s, c) => riteOpening(s, OPENINGS, c),
    options: [
      { label: 'Pay for the street\'s games and feast.', labelFn: (s) => (clubsBanned(s) ? 'Pay for the neighbours\' feast.' : 'Pay for the street\'s games and feast.'),
        hint: () => `Money −${GAMES}; popularity +1, clients +1`, blocked: (s) => (s.player.money < GAMES ? 'Not enough money' : null),
        effect: (s) => fx.join(clubsBanned(s) ? 'The neighbours feast at the shrine on your bread and wine, quietly, and bless your name to the Lares.' : 'There are boxers at the crossroads, a feast laid on trestles, and your name on everyone\'s lips until the wine runs out.', fx.money(s, -GAMES), fx.popularity(s, 1), fx.clients(s, 1)) },
      { label: 'Take the club under your wing, and its young men with it.', hint: () => `Money −${CLUB.toLocaleString()} denarii; clients +3; the gang leader's men −1`,
        hidden: (s) => !gangWar(s), blocked: (s) => (!gangWar(s) ? 'There is no street war' : s.player.money < CLUB ? 'Not enough money' : null),
        effect: (s) => { s.flags.gangFoe = Math.max(0, (s.flags.gangFoe ?? 0) - 1); return fx.join('You pay the club\'s debts, roof its hall and see that its young men eat at your kitchen door. They stop going to the other side of the hill.', fx.money(s, -CLUB), fx.clients(s, 3), 'His men −1'); } },
      { label: 'Send a jar of wine, and your good wishes.', hint: () => 'Nothing gained or lost', effect: (s) => (clubsBanned(s) ? 'The old men drink your health, with moderate enthusiasm.' : 'The officers drink your health, with moderate enthusiasm.') },
    ],
  },
};
Object.assign(EVENTS, EV);

/** The Compitalia kept by choice (engine/festa.ts, R531). */
export function keepCompitalia(s: GameState): void {
  s.flags.compitaliaYear = s.year;
  queueRite(s, 'compitalia', 'compitalia', OPENINGS);
}
