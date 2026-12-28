// The conspiracy of Catiline, 63–62 BC, and its echo in 58, when Clodius drives Cicero out for the
// Nones of December. Below 0 is Cicero's side (the Senate's); above 0, Catiline's.
import { noteVerdict } from './versuraeState';
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ARCS, arcState, inTheCity, living, reachable, takeSide, whereAway, withdraw } from './arcs';
import { applyWorldDeltas, player } from './util';
import { killPerson } from './family';
import { exilePlayer } from './courts';
import { rand } from './rng';
import * as fx from './effects';
import { gateEvents } from './timeline';
import { atPistoria, seesCatiline } from './catilineDays';
import { marked } from './hingeMarks';

const ARC = 'catiline';
const OF = 5;
const tag = (stage: number) => ({ id: ARC, stage, of: OF });
// the names Rome used for them, not the formal ones
const cat = (_s: GameState) => 'Catiline';
const cic = (_s: GameState) => 'Cicero';
/** Did he learn the Forum at this man's side (engine/tiroPatronus.ts)? Then the man does not meet him as a stranger. */
const pupilOf = (s: GameState, key: 'catiline' | 'cicero'): boolean => {
  const m = living(s, key);
  return (!!m && s.sflags.tiroPatron === m.id) || (key === 'catiline' && !m && /Catilin/.test(s.sflags.tiroLost ?? ''));
};
const senator = (s: GameState) => player(s).senator;
const tally = (s: GameState) => arcState(s, ARC)?.tally ?? 0;
const pct = (p: number) => `${Math.round(p * 100)}%`;

const LAECA_CAUGHT = 0.25;
const TRIAL_DIFF = 12;
const CLODIUS_DIFF = 13;

/** What there is to swear to: the last thing he did on Catiline's side in this game, and how he takes the end of him. */
const followed = (s: GameState): string => {
  const st = arcState(s, ARC);
  const did = (st?.stances ?? []).filter((_, i) => (st!.sides?.[i] ?? 0) > 0).slice(-1)[0];
  return `\n\n${did ? `There are men who will swear to it: "${did.replace(/[.:]$/, '')}." It is written like that, without your name in front, as if there could be no question whose it was. ` : ''}The people who dined with him have begun to say that they never liked his eyes. You seem to be the only one left who remembers that he was good company.`;
};

function killCatiline(s: GameState): void {
  const c = living(s, 'catiline');
  if (c) killPerson(s, c, ', killed at Pistoria at the head of his men, far in front of them among the enemy');
}

ARCS[ARC] = {
  id: ARC, title: 'The Conspiracy of Catiline',
  start: (s) => !!living(s, 'catiline') && !imperialNames(s),
  scripted: ['catiline'],
  stages: [
    { year: -63, month: 6, eventId: 'cat_election', present: inTheCity,
      absent: (s) => `News from Rome: ${cat(s)} has stood for the consulship again, promising to wipe out all debts, and lost again. The consul Cicero held the elections with a breastplate showing under his toga.` },
    // the night of 6 to 7 November, the day before the Senate met (Cicero, For Sulla 52; Catiline 1.1, 1.9)
    { year: -63, month: 10, eventId: 'cat_laeca', present: inTheCity,
      after: (s) => applyWorldDeltas(s, { stability: -4 }),
      absent: () => 'News from Rome: in October Crassus brought the consul a bundle of anonymous letters warning of a massacre, and the Senate passed its ultimate decree: let the consuls see that the Republic comes to no harm.' },
    { year: -63, month: 10, sameDays: true, eventId: 'cat_oration', present: (s) => inTheCity(s) && senator(s),
      absent: (s) => seesCatiline(s) ? '' : `The consul Cicero denounces ${cat(s)} before the Senate: "How long, Catiline, will you abuse our patience?" ${cat(s)} leaves Rome that night for the army gathering in Etruria. His friends stay in the city.` },
    { year: -63, month: 11, eventId: 'catiline_debate', present: (s) => inTheCity(s) && senator(s),
      // a man in the city sees those days for himself (engine/catilineDays.ts, R538b)
      absent: (s) => seesCatiline(s) ? '' : 'On the third of December five of Catiline\'s friends are arrested in Rome, betrayed by their own letters to the Allobroges. On the Nones the Senate votes them death. They are strangled in the Tullianum that night, without trial.',
      absentStance: (s) => (inTheCity(s) ? undefined : `${whereAway(s)} when Catiline's men were strangled`) },
    { year: -62, month: 1, eventId: (s) => (tally(s) > 0 ? 'cat_friends' : 'cat_pater'),
      // both scenes are the city's: a man on the service of Rome abroad cannot be charged until he comes home
      present: (s) => inTheCity(s) && tally(s) !== 0,
      absent: (s) => atPistoria(s) ? '' : 'News from Etruria: at Pistoria, Catiline\'s army is destroyed. He is found far in front of his men among the enemy dead, still breathing, with the look on his face he had in life.',
      after: killCatiline },
  ],
};

ARCS.catiline_echo = {
  id: 'catiline_echo', title: 'The Exile of Cicero',
  start: (s) => !!arcState(s, ARC) && (s.flags.catilineVote === 1 || tally(s) > 0) && !!living(s, 'clodius'),
  stages: [{ year: -58, month: 2, eventId: (s) => (s.flags.catilineVote === 1 ? 'cat_clodius_enemy' : 'cat_clodius_friend'), present: inTheCity, absent: () => '' }],
};

const EV: Record<string, EventDef> = {
  cat_election: {
    id: 'cat_election', image: '🗳', arc: tag(1), title: () => 'New Accounts',
    valid: inTheCity,
    text: (s) => `The consular elections on the Campus Martius. ${cat(s)} is standing for the third time, a patrician with nothing left but his name, and he has found a cause: new accounts, every debt in Italy wiped clean. Half the young nobles in Rome owe more than they will ever pay, and so do the veterans Sulla settled on land they never learned to farm.\n\nThe consul ${cic(s)} presides with a breastplate showing under his toga, so that everyone can see he fears for his life.${pupilOf(s, 'catiline') ? '\n\nYou walked behind Catiline for years, and he taught you how to shake a hand so that it stayed shaken. He has seen you. He does not wave; he waits to see where you will stand.' : pupilOf(s, 'cicero') ? '\n\nYou learned the Forum at Cicero\'s side. He looks for you in the crowd, and lets you see the edge of the breastplate.' : ''}`,
    options: [
      { label: 'Vote and canvass for Catiline.', hint: () => '+6 standing with the Populares, −8 with the Optimates; your creditors will hear of it', effect: (s) => fx.join(`You march to the Campus with ${cat(s)}'s men. He loses all the same, and his face, as the last century votes, is something you will remember`, fx.standing(s, 'populares', 6), fx.standing(s, 'optimates', -8), takeSide(s, ARC, 2, 'Canvassed for Catiline and new accounts')) },
      { label: 'Stand with the consul.', hint: () => '+6 standing with the Optimates, −4 with the Populares; the consul\'s regard', effect: (s) => { const c = living(s, 'cicero'); if (c) c.opinion = Math.min(100, (c.opinion ?? 0) + 8); return fx.join(`You walk beside ${cic(s)} to the voting pens. Catiline loses again`, fx.standing(s, 'optimates', 6), fx.standing(s, 'populares', -4), takeSide(s, ARC, -2, 'Stood beside Cicero against Catiline at the elections')); } },
      { label: 'Vote quietly, and go home.', hint: () => 'No change', effect: () => 'You drop your tablet in the basket and keep your opinion to yourself.' },
    ],
  },
  cat_laeca: {
    id: 'cat_laeca', image: '🍷', arc: tag(2), title: () => 'A Dinner in the Street of the Scythe-Makers',
    valid: inTheCity,
    text: (s) => `A friend, deep in debt and drinking too much, takes your arm in the Forum. It is the sixth of November. There is to be a dinner tonight at the house of Marcus Laeca, in the Street of the Scythe-Makers. "${cat(s)} will be there. Men who mean to change things. Men who have nothing to lose." He looks at you as though he knows exactly how much you owe.${pupilOf(s, 'catiline') ? ' "He asked for you himself. He said that he had not taught you all that for nothing."' : ''}`,
    options: [
      { label: 'Go to the dinner.', hint: () => `+8 standing with the Populares; ${pct(LAECA_CAUGHT)} a slave of Cicero's sees you there (dignitas −6); stress +6. Your name will be on a list`, effect: (s) => fx.join(`They talk of fires in twelve quarters of the city and the consul killed in his bed. You say very little and leave early`, fx.standing(s, 'populares', 8), rand(s) < LAECA_CAUGHT ? fx.join('A slave at the door knew your face', fx.dignitas(s, -6)) : '', fx.stress(s, 6), takeSide(s, ARC, 2, 'Sat at Laeca\'s table with Catiline\'s men')) },
      { label: 'Refuse, and say nothing to anyone.', hint: () => 'No change', effect: (s) => `You tell him you are dining with ${s.people[player(s).spouseId ?? '']?.alive ? 'your wife\'s people' : 'an aunt'}. He laughs, and does not ask again.` },
      { label: 'Take it to the consul.', hint: () => '+8 standing with the Optimates; influence +4; your friend will not forgive you', effect: (s) => { const c = living(s, 'cicero'); if (c) c.opinion = Math.min(100, (c.opinion ?? 0) + 12); return fx.join(`${cic(s)} thanks you warmly, and writes your friend's name on a wax tablet`, fx.standing(s, 'optimates', 8), fx.influence(s, 4), takeSide(s, ARC, -2, 'Informed the consul of the meeting at Laeca\'s house')); } },
    ],
  },
  cat_oration: {
    id: 'cat_oration', image: '🗣', arc: tag(3), title: () => 'How Long, Catiline?',
    valid: (s) => inTheCity(s) && senator(s),
    text: (s) => `The Senate meets in the temple of Jupiter the Stayer, under guard. ${cat(s)} comes in and takes his usual seat, and the senators around him get up one by one and move away, until he sits alone on an empty bench.\n\nThen ${cic(s)} rises: "How long, Catiline, will you abuse our patience? How long will this madness of yours mock us? O the times! O the customs! The Senate knows these things, the consul sees them; and yet this man lives."${pupilOf(s, 'catiline') ? '\n\nHe taught you to speak in this house, and he is looking along the benches at the men he taught.' : ''}`,
    options: [
      { label: 'Get up and move away from him.', hint: () => '+4 standing with the Optimates', effect: (s) => fx.join('You move along the bench with the others. He watches you go', fx.standing(s, 'optimates', 4), takeSide(s, ARC, -1)) },
      { label: 'Stay in your seat beside him.', hint: () => '+8 standing with the Populares, −10 with the Optimates, dignitas −4. Everyone sees it', effect: (s) => fx.join(`You do not move. While ${cic(s)} is still speaking, ${cat(s)} touches your arm, without looking at you, and then he gets up to answer`, fx.standing(s, 'populares', 8), fx.standing(s, 'optimates', -10), fx.dignitas(s, -4), takeSide(s, ARC, 2, 'Kept his seat beside Catiline when the Senate moved away')) },
    ],
  },
  cat_friends: {
    id: 'cat_friends', image: '⚖', arc: tag(5), title: () => 'The Friends of Catiline',
    valid: (s) => reachable(s) && tally(s) > 0,
    text: (s) => `${marked(s, 'pist') ? `You saw ${cat(s)} dead at Pistoria. His head has got to Rome before you` : `${cat(s)} is dead at Pistoria, and his head has been sent to Rome`}. Now the courts are busy under the law on violence. An informer named Vettius is selling lists of names to anyone who will pay, and yours, he says, is on one of them.${pupilOf(s, 'catiline') ? ' Nobody will find it hard to believe. All Rome saw you at his heels when you were young.' : followed(s)}`,
    options: [
      { label: 'Leave Rome for a year.', blocked: (s) => (s.player.trial ? 'You have a case before the courts already: it will not wait for you' : null), hint: () => 'A year away; dignitas −4', effect: (s) => { withdraw(s, 1); return fx.join('You find you have pressing business at your estates', fx.dignitas(s, -4), takeSide(s, ARC, 0, 'Left Rome when the friends of Catiline were tried')); } },
      { label: 'Face the court.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', TRIAL_DIFF))}: acquitted (dignitas +5). Failure: exile for three years (a fine of 35% of your money, dignitas −40%, popularity −15, any office lost)`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', TRIAL_DIFF))) return fx.join('You make Vettius contradict himself three times before the jury. Acquitted', fx.dignitas(s, 5), takeSide(s, ARC, 0, 'Was acquitted of conspiring with Catiline'), (noteVerdict(s, 'ver_absolvo', 'vis'), ''));
        takeSide(s, ARC, 0, 'Was condemned as a friend of Catiline');
        const here = s.player.inRome && !player(s).exiled, out = exilePlayer(s, 3);
        if (here) noteVerdict(s, 'ver_damno', 'vis');
        return fx.join('The jury has heard enough about Catiline to last a lifetime.', out);
      } },
      { label: 'Buy Vettius off.', hint: () => '−15,000 denarii; the word of an informer, for what it is worth', blocked: (s) => (s.player.money < 15_000 ? 'You need 15,000 denarii.' : null), effect: (s) => fx.join('Your name falls off the list', fx.money(s, -15_000), takeSide(s, ARC, 0)) },
    ],
  },
  cat_pater: {
    id: 'cat_pater', image: '🏛', arc: tag(5), title: () => 'Father of His Country',
    valid: (s) => reachable(s) && tally(s) < 0,
    text: (s) => `${marked(s, 'pist') ? 'You are asked about Pistoria at every corner, and nobody waits for the end of it.' : 'Catiline is dead at Pistoria.'} ${cic(s)} has been hailed in the Senate as father of his country, the first civilian ever so called, and he tells everyone so. He remembers his friends of the dark autumn, and so does the Senate. So, in the alleys of the Subura, do the friends of the men strangled in the Tullianum.`,
    options: [
      { label: 'Share in the glory.', hint: () => 'Dignitas +6, influence +4, popularity −4', effect: (s) => fx.join('Your name is spoken with the consul\'s at dinners all over the Palatine', fx.dignitas(s, 6), fx.influence(s, 4), fx.popularity(s, -4)) },
      { label: 'Say little about it.', hint: () => 'Dignitas +2', effect: (s) => fx.join('You let the consul have the glory. It will be safer to have less of it', fx.dignitas(s, 2)) },
    ],
  },
  cat_clodius_enemy: {
    id: 'cat_clodius_enemy', image: '🔥', arc: { id: 'catiline_echo', stage: 1, of: 1 }, title: () => 'The Law of Clodius',
    valid: reachable,
    text: (s) => `Five years after the Nones of December, the tribune Clodius has carried a law: whoever put a Roman citizen to death without trial is to be denied fire and water. Everyone knows whom it means. ${s.flags.hgx_cicExile ? 'Pompey will not see him, and the gangs throw mud at anyone who walks with him.' : 'Cicero has put on mourning and goes about the Forum begging; Clodius\' gangs pelt him with mud.'} Your speech for death was in the record, and Clodius has read it.`,
    options: [
      { label: 'Go into exile with Cicero.', hint: () => 'A year away from Rome; your house is safe', effect: (s) => { withdraw(s, 1, 'thessalonica'); return fx.join('You leave by night on the Appian Way. That evening Clodius\' men burn Cicero\'s house on the Palatine', takeSide(s, 'catiline_echo', -1, 'Went into exile with Cicero')); } },
      { label: 'Stand your ground in the Forum.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', CLODIUS_DIFF))}: you face down the gangs (dignitas +6). Failure: Clodius' gangs beat you (health −20, dignitas −8)`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', CLODIUS_DIFF))
        ? fx.join('You face down the gangs on the Rostra steps; the law, you say, cannot reach back five years. Enough men agree to leave you alone', fx.dignitas(s, 6), takeSide(s, 'catiline_echo', -1, 'Faced down Clodius\' gangs in the Forum'))
        : fx.join('They catch you on the Sacred Way', fx.health(s, -20), fx.dignitas(s, -8), takeSide(s, 'catiline_echo', -1, 'Was beaten by Clodius\' gangs for the Nones of December'))) },
      { label: 'Pay Clodius\' men to look elsewhere.', hint: () => '−25,000 denarii', blocked: (s) => (s.player.money < 25_000 ? 'You need 25,000 denarii.' : null), effect: (s) => fx.join('The gangs find other houses to besiege', fx.money(s, -25_000)) },
    ],
  },
  cat_clodius_friend: {
    id: 'cat_clodius_friend', image: '🔥', arc: { id: 'catiline_echo', stage: 1, of: 1 }, title: () => 'The Law of Clodius',
    valid: reachable,
    text: (s) => `Five years after the Nones of December, the tribune Clodius has carried a law against any man who put a citizen to death without trial, and ${s.flags.hgx_cicExile ? 'you have seen what it did to Cicero' : 'Cicero has fled Rome'}. Clodius' street captains remember who stood with Catiline. They come to your door with an offer: the gangs of the Subura could use a friend in your class.`,
    options: [
      { label: 'Take Clodius\' friendship.', hint: () => 'Popularity +8, clients +10, +6 standing with the Populares; −8 with the Optimates', effect: (s) => fx.join('Your litter is never stopped in the Subura again', fx.popularity(s, 8), fx.clients(s, 10), fx.standing(s, 'populares', 6), fx.standing(s, 'optimates', -8), takeSide(s, 'catiline_echo', 1, 'Took the friendship of Clodius\' gangs')) },
      { label: 'Keep your distance.', hint: () => 'No change', effect: () => 'You send them away with a jar of wine and nothing else.' },
    ],
  },
};
Object.assign(EVENTS, EV);

// The premises of the conspiracy (R526, engine/timeline.ts): Catiline alive and free, and the Republic standing.
gateEvents(EVENTS, ['cat_election', 'cat_laeca', 'cat_oration', 'catiline_debate'], { present: ['catiline'], republic: true });

