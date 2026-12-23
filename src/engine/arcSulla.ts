// Sulla, 88–82 BC: the command against Mithridates, the first march on Rome, Marius' terror, and the
// proscriptions. History is told in republicBeats (sullanBeats); this is where the player stands in it.
// Below 0 is Sulla's side; above 0, Marius'.
import './republicBeats';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { CAMPS } from './exsiliumState';
import { ARCS, arcState, inTheCity, living, reachable, takeSide, whereAway, withdraw } from './arcs';
import { shortName } from './util';
import { killPerson, playerDies } from './family';
import { heirNote } from './heirNote';
import { rand } from './rng';
import * as fx from './effects';
import { gateEvents } from './timeline';
import { neededByHistory } from './historyLock';

const ARC = 'sulla';
const OF = 4;
const tag = (stage: number) => ({ id: ARC, stage, of: OF });
// the names Rome used for them, not the formal ones
const sulla = (_s: GameState) => 'Sulla';
const marius = (_s: GameState) => 'Marius';
const tally = (s: GameState) => arcState(s, ARC)?.tally ?? 0;
const pct = (p: number) => `${Math.round(p * 100)}%`;

const WALL_DEATH = 0.06;
const WALL_WOUND = 0.25;
const SHELTER_FOUND = 0.15;
const HIDE_FOUND = 0.15;
const ESTATE_COST = 20_000;
const ESTATE_RESALE = 45_000;
const BOUNTY = 12_000;

/** A house that hates yours, whose head could be put on the list. */
function hatedHead(s: GameState): Person | undefined {
  return Object.values(s.families)
    .filter((f) => !f.isPlayer && f.relation <= -30)
    .sort((a, b) => a.relation - b.relation)
    .map((f) => (f.headId ? s.people[f.headId] : undefined))
    .find((p) => p?.alive && !p.hist && p.gender === 'm' && !neededByHistory(s, p));
}

/** In this game old Marius has raised a civil war of his own: no tribune gives him Sulla's command in the Forum meanwhile,
 *  nobody marches on Rome to undo it, and he does not come back from Africa. */
const mariusWar = (s: GameState) => s.era === 'civil_war' && s.people[s.sflags.cwRebel ?? '']?.hist === 'marius';
const inPeace = (s: GameState) => inTheCity(s) && !mariusWar(s);

ARCS[ARC] = {
  id: ARC, title: 'Sulla',
  start: (s) => !!living(s, 'sulla') && s.era !== 'principate' && !mariusWar(s),
  stages: [
    { year: -88, month: 4, eventId: 'su_sulpicius', present: inPeace,
      absent: (s) => (living(s, 'marius') && !mariusWar(s) ? `News from Rome: the tribune Sulpicius means to take the war against Mithridates from the consul ${sulla(s)} and give it to old ${marius(s)}.` : '') },
    // the scene comes as he marches; sullanBeats tells the outcome at the end of the month
    { year: -88, month: 9, eventId: 'su_march', present: inPeace, absent: () => '', absentStance: (s) => mariusWar(s) ? undefined : `${whereAway(s)} when Sulla first marched on Rome` },
    { year: -87, month: 11, eventId: (s) => (tally(s) < 0 ? 'su_terror_sullan' : 'su_terror'), present: inPeace, absent: () => '' },
    { year: -82, month: 11, eventId: (s) => (tally(s) > 0 ? 'sulla_proscription' : 'su_auction'),
      present: (s) => (tally(s) > 0 ? reachable(s) && !s.pending.some((e) => e.eventId === 'sulla_proscription') : inTheCity(s)),
      absent: () => '' },
  ],
};

EVENTS.sulla_proscription.arc = tag(4);

const EV: Record<string, EventDef> = {
  su_sulpicius: {
    id: 'su_sulpicius', image: '📜', arc: tag(1), title: () => 'The Eastern Command',
    valid: inPeace,
    text: (s) => `King Mithridates has killed eighty thousand Romans and Italians in a single day in Asia, and the Senate has given the war to the consul ${sulla(s)}. Now the tribune Publius Sulpicius, with a bodyguard of six hundred young knights he calls his anti-senate, proposes to take it from him and give it to ${marius(s)}: seventy years old, six times consul, and desperate for one more war.\n\nThe Forum is full of Sulpicius' men, and some of them have swords under their cloaks.`,
    options: [
      { label: 'Vote for the law.', hint: () => '+6 standing with the Populares, −6 with the Optimates', effect: (s) => fx.join(`The tribes give the command to ${marius(s)}. ${sulla(s)} is not in Rome to hear it; he is with his legions at Nola`, fx.standing(s, 'populares', 6), fx.standing(s, 'optimates', -6), takeSide(s, ARC, 2, 'Voted to give Sulla\'s command to Marius')) },
      { label: 'Speak against it.', hint: () => '+6 standing with the Optimates, −6 with the Populares, stress +4; Sulpicius\' men will know your face', effect: (s) => fx.join('You get three sentences out before the shouting drowns you', fx.standing(s, 'optimates', 6), fx.standing(s, 'populares', -6), fx.stress(s, 4), takeSide(s, ARC, -2, 'Spoke against the law of Sulpicius')) },
      { label: 'Keep away from the Forum.', hint: () => 'No change', effect: () => 'You hear the result from your doorkeeper.' },
    ],
  },
  su_march: {
    id: 'su_march', image: '⚔', arc: tag(2), title: () => 'Legions in the City',
    valid: inPeace,
    text: (s) => `${sulla(s)} has done what no Roman has ever done: he has marched a Roman army on Rome. All his officers but one resigned rather than follow him; his soldiers did not. They are coming in by the Esquiline Gate. The people on the roofs are throwing tiles at them, and ${sulla(s)} has called for fire arrows.\n\n${marius(s)} is offering freedom to any slave who will fight for him.`,
    options: [
      { label: 'Fight at the Esquiline with Marius\' men.', hint: (s) => `${pct(WALL_DEATH)} you are killed${heirNote(s)}; ${pct(WALL_WOUND)} you are wounded (health −20). +10 standing with the Populares, −12 with the Optimates, stress +10`, effect: (s) => {
        takeSide(s, ARC, 2, 'Fought Sulla\'s legions at the Esquiline Gate');
        const r = rand(s);
        if (r < WALL_DEATH) { playerDies(s, 'killed fighting Sulla\'s legions at the Esquiline Gate'); return ''; }
        return fx.join('The legionaries come on in close order through the burning street. You fall back with the rest, and the city is his by nightfall', r < WALL_DEATH + WALL_WOUND ? fx.health(s, -20) : '', fx.standing(s, 'populares', 10), fx.standing(s, 'optimates', -12), fx.stress(s, 10));
      } },
      { label: 'Open your door to Sulla\'s officers.', hint: () => '+10 standing with the Optimates, −10 with the Populares, popularity −4', effect: (s) => fx.join(`A tribune of ${sulla(s)}'s legion is billeted in your atrium, and is very polite`, fx.standing(s, 'optimates', 10), fx.standing(s, 'populares', -10), fx.popularity(s, -4), takeSide(s, ARC, -2, 'Opened his door to Sulla\'s army')) },
      { label: 'Bar your door.', hint: () => 'Stress +5', effect: (s) => fx.join(`By morning ${sulla(s)}'s men hold the Forum. Sulpicius is betrayed by a slave and killed; ${marius(s)} escapes to Africa`, fx.stress(s, 5), takeSide(s, ARC, 0, 'Barred his door when Sulla took Rome')) },
    ],
  },
  su_terror: {
    id: 'su_terror', image: '🗡', arc: tag(3), title: () => 'Marius Returns',
    valid: inPeace,
    text: (s) => `${marius(s)} is back from Africa, and Cinna is master of Rome while ${sulla(s)} fights in Greece. Marius walks the streets with a guard of freed slaves, the Bardyaei. When a man greets him and Marius does not answer, they cut the man down where he stands. ${tally(s) > 0 ? 'He greets you, by name.' : 'He has not yet looked your way.'}\n\nA neighbour of yours, a friend of Sulla's, is hammering on your back door.`,
    options: [
      { label: 'Hide your neighbour.', hint: () => `${pct(SHELTER_FOUND)} the Bardyaei find him (dignitas −6, −8 with the Populares, stress +10); otherwise his house owes you a debt (dignitas +4)`, effect: (s) => (rand(s) < SHELTER_FOUND
        ? fx.join('They search the house and drag him out of the bath-furnace. You are lucky they leave you alive', fx.dignitas(s, -6), fx.standing(s, 'populares', -8), fx.stress(s, 10), takeSide(s, ARC, -1, 'Hid a friend of Sulla\'s from Marius\' guard, and was found out'))
        : fx.join('He hides under your bath-furnace for five days and gets out of Rome in a cart of manure. He will not forget it', fx.dignitas(s, 4), takeSide(s, ARC, -1, 'Hid a friend of Sulla\'s from Marius\' guard'))) },
      { label: 'Walk in Marius\' train.', hint: () => '+8 standing with the Populares, −8 with the Optimates, popularity −4, stress +6', effect: (s) => fx.join('You walk behind the old man for a morning. You see what his guards do to a man who greets him and is not greeted back', fx.standing(s, 'populares', 8), fx.standing(s, 'optimates', -8), fx.popularity(s, -4), fx.stress(s, 6), takeSide(s, ARC, 1, 'Walked in Marius\' train in the days of terror')) },
      { label: 'Keep your door shut.', hint: () => 'Stress +4', effect: (s) => fx.join('The hammering stops after a while', fx.stress(s, 4)) },
    ],
  },
  su_terror_sullan: {
    id: 'su_terror_sullan', image: '🗡', arc: tag(3), title: () => 'Marius Returns',
    valid: inPeace,
    text: (s) => `${marius(s)} is back from Africa, and Cinna is master of Rome while ${sulla(s)} fights in Greece. Marius walks the streets with a guard of freed slaves; a man he does not greet is cut down where he stands. The heads of consulars are nailed to the Rostra.\n\nEveryone knows which side you took last year.`,
    options: [
      { label: 'Get out of Rome and join Sulla in Greece.', hint: () => 'Four years away; +10 standing with the Optimates; martial practice in his camp', effect: (s) => { withdraw(s, 4, `town:${CAMPS.sulla}`); return fx.join(`You reach ${sulla(s)}'s camp before Athens in the spring`, fx.standing(s, 'optimates', 10), fx.improve(s, 'martial'), takeSide(s, ARC, -1, 'Fled to Sulla\'s camp in Greece')); } },
      { label: 'Hide with a client.', hint: (s) => `${pct(HIDE_FOUND)} they find you and kill you${heirNote(s)}; otherwise a month in a fuller's vats (stress +12)`, effect: (s) => {
        if (rand(s) < HIDE_FOUND) { playerDies(s, 'found in hiding by Marius\' guard and killed'); return ''; }
        return fx.join('A fuller hides you in his vats for a month, until Marius dies, raving, in his seventh consulship', fx.stress(s, 12), takeSide(s, ARC, 0, 'Hid from Marius\' guard until the old man died'));
      } },
      { label: 'Go to Marius and beg.', hint: () => 'Dignitas −10, +4 standing with the Populares; you live', effect: (s) => fx.join('You kneel in the street. He looks at you for a long time, and then he nods', fx.dignitas(s, -10), fx.standing(s, 'populares', 4), takeSide(s, ARC, 1, 'Begged Marius for his life')) },
    ],
  },
  su_auction: {
    id: 'su_auction', image: '🔨', arc: tag(4), title: () => 'The Lists',
    valid: inTheCity,
    text: (s) => `${sulla(s)} is master of Rome. Every morning a new list goes up in the Forum. Whoever kills a man on it is paid two talents, and his goods are sold at auction to whoever bids. The dictator's freedman Chrysogonus buys whole estates for the price of a mule.\n\nYour friends are bidding. Some of them are also suggesting names.`,
    options: [
      // bought and sold on within the month, while the lists still run: the hint and the result show both sums
      { label: 'Buy an estate of the proscribed.', hint: () => `−${ESTATE_COST.toLocaleString()} denarii to buy it, +${ESTATE_RESALE.toLocaleString()} when you sell it on within the month (+${(ESTATE_RESALE - ESTATE_COST).toLocaleString()} in all); popularity −6`, blocked: (s) => (s.player.money < ESTATE_COST ? `You need ${ESTATE_COST.toLocaleString()} denarii.` : null), effect: (s) => fx.join('A dead man\'s vineyards, at a fifth of their worth', fx.money(s, -ESTATE_COST), 'Sold on within the month to a man who asks no questions', fx.money(s, ESTATE_RESALE), fx.popularity(s, -6), takeSide(s, ARC, -1, 'Bought the goods of the proscribed')) },
      { label: 'Put your enemy\'s name on the list.', labelFn: (s) => { const h = hatedHead(s); return h ? `Put ${shortName(h)}'s name on the list.` : 'Put your enemy\'s name on the list.'; },
        hint: () => `He dies; +${BOUNTY.toLocaleString()} denarii; popularity −8, stress +8; his house becomes your mortal enemy (relation −100)`,
        blocked: (s) => (hatedHead(s) ? null : 'No house hates yours enough for this.'),
        effect: (s) => {
          const h = hatedHead(s)!;
          const fam = s.families[h.familyId];
          killPerson(s, h, ', proscribed by Sulla; his head was nailed up in the Forum');
          fam.relation = -100;
          return fx.join(`You whisper a name to Chrysogonus. Next morning it is on the list; by evening its owner is dead`, fx.money(s, BOUNTY), fx.popularity(s, -8), fx.stress(s, 8), takeSide(s, ARC, -2, `Put ${shortName(h)} on Sulla's list`));
        } },
      { label: 'Have no part in it.', hint: () => 'Dignitas +3', effect: (s) => fx.join('You do not bid, and you do not whisper. It is noticed, by the few who notice such things', fx.dignitas(s, 3), takeSide(s, ARC, 0, 'Took no part in the proscriptions')) },
    ],
  },
};
Object.assign(EVENTS, EV);

// The premises of the stages (R526, engine/timeline.ts): the command is taken from Sulla for Marius only while Marius is
// alive and in Rome; Marius' terror only once he is back from Africa, alive; and none of it under a First Citizen.
gateEvents(EVENTS, ['su_sulpicius'], { present: ['sulla', 'marius'], republic: true });
gateEvents(EVENTS, ['su_march'], { alive: ['sulla'], republic: true });
gateEvents(EVENTS, ['su_terror', 'su_terror_sullan'], { present: ['marius'], republic: true });
gateEvents(EVENTS, ['su_auction', 'sulla_proscription'], { alive: ['sulla'] });

