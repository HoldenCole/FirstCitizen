// The Brother: Gaius Gracchus, 123–121 BC. Ten years after the Capitol, the younger Gracchus is tribune:
// cheap grain, the juries for the knights, the Asian taxes, colonies, citizenship for the Latins; then the
// Senate's tribune Drusus outbids him, the consul Opimius gets the first "last decree", and the Aventine.
// History keeps its course; the player chooses where he stands. The first scene (gr_gaius) is in arcGracchi.ts.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ARCS, inTheCity, living, nameOf, reachable, takeSide, whereAway, withdraw } from './arcs';
import { age, applyWorldDeltas, log, player } from './util';
import { LAWS } from '../data/laws';
import { killPerson, playerDies } from './family';
import { heirNote } from './heirNote';
import { chance, rand } from './rng';
import * as fx from './effects';
import { gateEvents } from './timeline';

const ARC = 'gracchi_echo';
const OF = 6;
const tag = (stage: number) => ({ id: ARC, stage, of: OF });
const g = (s: GameState) => nameOf(s, 'gaius_g', 'Gaius Gracchus');

/** The Asian tax contracts: what a share costs, and the odds it pays. */
export const ASIA_STAKE = 10_000;
export const ASIA_RETURN = 16_000;
export const ASIA_ODDS = 0.8;
/** On the Aventine, beside Gracchus */
export const AVENTINE_DEATH = 0.25;
/** As go-between to the consul: the odds he hears you */
const ENVOY_DIFF = 13;

/** How it ended, for every man who was in the city that day (Plutarch, Gaius Gracchus 16-17). */
const GAIUS_END = 'Gaius Gracchus gets over the bridge with one slave, and in the grove of Furrina has the slave kill him. His head is brought to Opimius and paid for in gold';

/** History's part of the Aventine: Gaius dies, and the city with him a little. Safe to call twice. */
function killGaius(s: GameState): void {
  const gg = living(s, 'gaius_g');
  if (!gg) return;
  killPerson(s, gg, ', in the grove of Furrina across the Tiber, by his own slave at his order, as the consul\'s men closed in');
  applyWorldDeltas(s, { stability: -6, plebUnrest: 8, popularPower: -6 });
}

function enact(s: GameState, id: string, line: string): void {
  if (s.laws.some((l) => l.id === id) || s.flags[`repealed_${id}`] || !LAWS[id]) return;
  s.laws.push({ id, enactedYear: s.year, proposerId: living(s, 'gaius_g')?.id ?? '' });
  applyWorldDeltas(s, LAWS[id].onEnact);
  log(s, line, 'politics');
}

/** The tax contracts pay, or they do not, at the province's next harvest (the stage after the share was bought). */
function asiaPays(s: GameState): void {
  if (!s.flags.asiaStake) return;
  s.flags.asiaStake = 0;
  if (chance(s, ASIA_ODDS)) { s.player.money += ASIA_RETURN; log(s, `The Asian tax company pays its first dividend: your share returns ${ASIA_RETURN.toLocaleString()} denarii.`, 'good'); }
  else log(s, 'The Asian tax company has quarrelled with the cities of the province and pays nothing this year. Your share is gone.', 'bad');
}

/** The allies were given the citizenship already, by a bill in this game (the House or the tribes may carry it before 90 BC). */
const lawStands = (s: GameState) => s.laws.some((l) => l.id === 'lex_civitate');
const adult = (s: GameState) => player(s).alive && age(s, player(s)) >= 16 && !player(s).exiled;

ARCS[ARC] = {
  id: ARC, title: 'The Brother',
  start: (s) => !!living(s, 'gaius_g') && !imperialNames(s),
  scripted: ['gaius_g'],
  stages: [
    { year: -123, month: 1, eventId: 'gr_gaius', present: adult, absent: () => '' },
    { year: -123, month: 7, eventId: 'gg_grain', present: inTheCity,
      absent: (s) => `News from Rome: the tribune ${g(s)} has carried a grain law. Every citizen may buy grain from the state each month at a fixed low price. A second law takes the juries of the extortion court from the senators and gives them to the knights.`,
      after: (s) => {
        enact(s, 'lex_frumentaria', 'The Sempronian grain law is in force: grain from the state at six and a third asses the measure, every month, for every citizen who queues for it.');
      } },
    { year: -122, month: 5, eventId: (s) => (lawStands(s) ? 'gg_stands' : 'gg_drusus'), present: inTheCity,
      absent: (s) => lawStands(s) ? `News from Rome: the citizenship of the allies is law, and the consul Fannius goes about asking the people whether there is still room for them at the games. The Senate has a tribune of its own, Livius Drusus, who promises twelve colonies of three thousand each.` : `News from Rome: ${g(s)}, tribune a second time, has proposed the citizenship for the Latins. The Senate's own tribune, Livius Drusus, outbids him with twelve colonies of three thousand each, and the consul Fannius asks the people whether they mean to share their seats at the games with strangers. The bill fails.`,
      after: asiaPays },
    { year: -121, month: 0, eventId: 'gg_decree', present: (s) => inTheCity(s) && player(s).senator,
      absent: () => 'News from Rome: a quarrel on the Capitol, and the consul\'s attendant Antyllius stabbed with writing-styluses. The Senate has passed, for the first time, a decree that the consuls should "see to it that the Republic takes no harm". The consul Opimius has called out the senators and the knights in arms.' },
    { year: -121, month: 1, eventId: 'gg_aventine', present: inTheCity,
      absent: () => 'News from Rome: Gaius Gracchus and Fulvius Flaccus held the Aventine against the consul. Opimius took it with Cretan archers. Gracchus fled across the Tiber and had his slave kill him in the grove of Furrina. Three thousand of his followers have been executed without trial, and their bodies thrown into the river.',
      absentStance: (s) => `${whereAway(s)} when Gaius Gracchus died on the Aventine`,
      after: (s) => { if (!s.pending.some((e) => e.eventId === 'gg_aventine')) killGaius(s); } },
    { year: -120, month: 3, eventId: 'gg_concord', present: (s) => reachable(s) && s.player.inRome,
      after: killGaius,
      absent: () => 'Opimius has rebuilt the Temple of Concord in the Forum. Overnight someone has carved beneath the dedication: "The work of mad discord builds a temple of Concord."' },
  ],
};

const EV: Record<string, EventDef> = {
  // the allies have their citizenship already in this game: what is left to fight about is the law that stands
  gg_stands: {
    id: 'gg_stands', image: '🏛', arc: tag(3), title: () => 'Room at the Games',
    valid: inTheCity,
    text: (s) => `The allies are citizens. It has been cut in bronze and put up on the Capitol, and people go to look at it. A family from Tibur has come in on a cart, all nine of them, and the grandfather puts his finger in the letters.\n\nThe consul Fannius does not say that the law is bad. He only asks questions. When you go to the games now, he says to the crowd, will there be a place for you? When the corn is given out, how long is the queue? And the Senate has a tribune of its own, Marcus Livius Drusus, who has twelve colonies to give away, and asks nothing for them. ${g(s)} looks tired. It was his law, he says, whoever carried it, and they have started to hate him for it.`,
    options: [
      { label: 'Make a place for the family from Tibur.', hint: () => '+4 standing with the Populares, −4 with the Optimates; clients +2; stress −2', effect: (s) => fx.join('You sit them in your own row, all nine. The grandfather does not look at the games much. He looks at the people looking at him, and by the third race somebody has passed him a cushion', fx.standing(s, 'populares', 4), fx.standing(s, 'optimates', -4), fx.clients(s, 2), fx.stress(s, -2), takeSide(s, ARC, 1, 'Stood by the citizenship of the allies, with Gaius Gracchus')) },
      { label: 'Back Drusus and his colonies.', hint: () => '+6 standing with the Optimates, popularity +2; Gracchus will not forget it (his opinion −20)', effect: (s) => { const gg = living(s, 'gaius_g'); if (gg) gg.opinion = Math.max(-100, gg.opinion - 20); return fx.join('Twelve colonies that will never be founded, and the crowd loves them', fx.standing(s, 'optimates', 6), fx.popularity(s, 2), takeSide(s, ARC, -1, 'Backed Livius Drusus against Gaius Gracchus')); } },
      { label: 'Ask Fannius how long he waits for his own corn.', hint: (s) => `Oratory check: ${Math.round(fx.checkChance(s, 'oratory', 12) * 100)}%, popularity +5 and dignitas +2; otherwise dignitas −2`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 12)) ? fx.join('There is a pause, in which everybody pictures the consul Fannius in a queue. Then the laugh begins at the back', fx.popularity(s, 5), fx.dignitas(s, 2)) : fx.join('"Longer than I did last year," says Fannius at once, and he gets the laugh, and not you', fx.dignitas(s, -2))) },
    ],
  },
  gg_grain: {
    id: 'gg_grain', image: '🌾', arc: tag(2), title: () => 'Grain and the Juries',
    valid: inTheCity,
    text: (s) => `${g(s)} has laws for everyone. Grain from the state, every month, at a price the poorest can pay. The juries of the extortion court taken from the senators and given to the knights. The taxes of Asia sold in Rome, to companies of knights, five years at a time.\n\nThe Senate says he is buying the people with their own treasury and setting the knights against the senators. The knights are already forming companies for the Asian contracts, and selling shares.`,
    options: [
      { label: 'Speak for the grain law.', hint: () => '+6 standing with the Populares, popularity +5, −4 with the Optimates', effect: (s) => fx.join('The crowd outside the Curia cheers your name', fx.standing(s, 'populares', 6), fx.popularity(s, 5), fx.standing(s, 'optimates', -4), takeSide(s, ARC, 1, 'Spoke for Gaius Gracchus\' grain law')) },
      { label: 'Speak against it: the treasury cannot bear it.', hint: () => '+6 standing with the Optimates, popularity −4', effect: (s) => fx.join('You read the treasury\'s accounts aloud. The Senate applauds; the street does not', fx.standing(s, 'optimates', 6), fx.popularity(s, -4), takeSide(s, ARC, -1, 'Spoke against Gaius Gracchus\' grain law')) },
      { label: `Buy a share in an Asian tax company.`, blocked: (s) => (s.player.money < ASIA_STAKE ? `You need ${ASIA_STAKE.toLocaleString()} denarii.` : null),
        hint: () => `−${ASIA_STAKE.toLocaleString()} denarii now; ${Math.round(ASIA_ODDS * 100)}% it returns ${ASIA_RETURN.toLocaleString()} within the year. The knights will count you a friend (+3 standing with the Silent Benches)`,
        effect: (s) => { s.flags.asiaStake = 1; return fx.join('Your name goes on the company\'s tablets beside the knights\'', fx.money(s, -ASIA_STAKE), fx.standing(s, 'moderates', 3)); } },
    ],
  },
  gg_drusus: {
    id: 'gg_drusus', image: '🏛', arc: tag(3), title: () => 'The Citizenship for the Latins',
    valid: inTheCity,
    text: (s) => `${g(s)}, tribune a second time, has gone further than his brother ever did: the full citizenship for the Latins, and the vote for the Italian allies. The Senate has found its answer in a tribune of its own. Marcus Livius Drusus promises twelve colonies of three thousand settlers each and asks nothing of the allies. He means none of it. The consul Fannius asks the people: "If you give the Latins the citizenship, do you think you will still have your place at the assembly and the games?"`,
    options: [
      { label: 'Speak for the Latins.', hint: () => '+8 standing with the Populares, −8 with the Optimates; the allies remember (discontent −3)', effect: (s) => { applyWorldDeltas(s, { alliesDiscontent: -3 }); return fx.join('The Latin envoys in the gallery stand to applaud you', fx.standing(s, 'populares', 8), fx.standing(s, 'optimates', -8), takeSide(s, ARC, 1, 'Spoke for the citizenship of the Latins, with Gaius Gracchus')); } },
      { label: 'Back Drusus\' colonies.', hint: () => '+6 standing with the Optimates, popularity +2; Gracchus will not forget it (his opinion −20)', effect: (s) => { const gg = living(s, 'gaius_g'); if (gg) gg.opinion = Math.max(-100, gg.opinion - 20); return fx.join('Twelve colonies that will never be founded, and the crowd loves them', fx.standing(s, 'optimates', 6), fx.popularity(s, 2), takeSide(s, ARC, -1, 'Backed Livius Drusus against Gaius Gracchus')); } },
      { label: 'Say nothing.', hint: () => 'No change', effect: () => 'The bill fails without your voice. The allies count who spoke for them.' },
    ],
  },
  gg_decree: {
    id: 'gg_decree', image: '⚖️', arc: tag(4), title: () => 'The Last Decree',
    valid: (s) => inTheCity(s) && player(s).senator,
    text: () => `Gracchus has lost his third tribunate, and the new consul Lucius Opimius means to repeal his colony at Carthage. On the Capitol, at the sacrifice, the consul's attendant Antyllius pushed through the Gracchans telling them to make way for honest men. They stabbed him with their writing-styluses.\n\nOpimius has the body carried through the Forum on a bier, and the Senate is summoned. He asks it for something it has never voted: a decree that the consuls "see to it that the Republic takes no harm". Whatever he does under it, he will say the Senate told him to.`,
    options: [
      { label: 'Vote for the decree.', hint: () => '+8 standing with the Optimates, −10 with the Populares', effect: (s) => fx.join('The decree passes. Opimius thanks the House and sends for his armour', fx.standing(s, 'optimates', 8), fx.standing(s, 'populares', -10), takeSide(s, ARC, -1, 'Voted for the Senate\'s last decree, against Gaius Gracchus')) },
      { label: 'Speak against it: no citizen dies without trial.', hint: () => '+8 standing with the Populares, −10 with the Optimates; dignitas +2', effect: (s) => fx.join('You are shouted down. Some of the young men remember it', fx.standing(s, 'populares', 8), fx.standing(s, 'optimates', -10), fx.dignitas(s, 2), takeSide(s, ARC, 1, 'Spoke against the Senate\'s last decree')) },
      { label: 'Find a reason to leave before the vote.', hint: () => 'Stress +3', effect: (s) => fx.join('A sudden fever. Nobody believes it', fx.stress(s, 3)) },
    ],
  },
  gg_aventine: {
    id: 'gg_aventine', image: '🏹', arc: tag(5), title: () => 'The Aventine',
    valid: inTheCity,
    text: (s) => `At dawn ${g(s)} and the old consular Fulvius Flaccus have taken the Aventine, the plebs' own hill, with their followers and the weapons Flaccus brought home from his Gallic war. Gaius has come unarmed, in his toga, and his wife clung to him in the doorway. Opimius holds the Forum with senators, knights and a company of Cretan archers. He has promised the weight of Gracchus' head in gold to whoever brings it.\n\nFlaccus has sent his young son down the hill with a herald's staff to ask for terms.`,
    options: [
      { label: 'Go up the Aventine, to Gracchus.', hint: (s) => `${Math.round(AVENTINE_DEATH * 100)}% you die${heirNote(s)}; if you live, you must flee Rome for four years (popularity +10, +12 standing with the Populares). Your name will be honoured by the plebs`,
        effect: (s) => {
          takeSide(s, ARC, 2, 'Stood with Gaius Gracchus on the Aventine');
          if (rand(s) < AVENTINE_DEATH) { killGaius(s); playerDies(s, 'killed on the Aventine by the Cretan archers, beside Gaius Gracchus'); return ''; }
          killGaius(s);
          withdraw(s, 4);
          return fx.join('The archers clear the hill. You get down the far side and over the Tiber, and do not stop until you are at Ostia', GAIUS_END, fx.popularity(s, 10), fx.standing(s, 'populares', 12), 'You are in exile for four years');
        } },
      { label: 'Go down to Opimius with Flaccus\' son, and plead for terms.', hint: (s) => `Oratory check: ${Math.round(fx.checkChance(s, 'oratory', ENVOY_DIFF) * 100)}% he spares the boy and the men who lay down their arms (popularity +6, dignitas +4); otherwise he kills the boy and sends in the archers (stress +8)`,
        effect: (s) => {
          killGaius(s);
          if (fx.roll(s, fx.checkChance(s, 'oratory', ENVOY_DIFF))) return fx.join('Opimius will not treat, but he lets the boy go, and spares the men you bring down the hill unarmed', GAIUS_END, fx.popularity(s, 6), fx.dignitas(s, 4), takeSide(s, ARC, 0, 'Pleaded with Opimius for terms on the Aventine'));
          return fx.join('Opimius has the boy arrested, and later killed. Then he sends in the archers', GAIUS_END, fx.stress(s, 8), takeSide(s, ARC, 0, 'Pleaded with Opimius for terms on the Aventine, in vain'));
        } },
      { label: 'Arm yourself and stand with the consul.', hint: () => '+10 standing with the Optimates, dignitas +5, popularity −8: the plebs remember the men who went up the hill', effect: (s) => { killGaius(s); return fx.join('You go up the Aventine behind the archers. By noon it is over', GAIUS_END, fx.standing(s, 'optimates', 10), fx.dignitas(s, 5), fx.popularity(s, -8), takeSide(s, ARC, -2, 'Went up the Aventine with the consul Opimius')); } },
      { label: 'Bar your doors.', hint: () => 'Stress +4', effect: (s) => { killGaius(s); return fx.join('You hear it from your roof: the trumpets, then the shouting, then nothing', GAIUS_END, fx.stress(s, 4)); } },
    ],
  },
  gg_concord: {
    id: 'gg_concord', image: '🏛', arc: tag(6), title: () => 'A Temple of Concord',
    valid: (s) => reachable(s) && s.player.inRome,
    text: () => `Opimius has rebuilt the Temple of Concord at the head of the Forum, with the Senate's blessing. Overnight someone has carved beneath the dedication: "The work of mad discord builds a temple of Concord."\n\nNow a tribune has charged Opimius with putting citizens to death without trial. He will answer that the Senate's decree told him to. The jurors are knights, Gracchus' own gift to them. Both sides are looking for senators to speak.`,
    options: [
      { label: 'Speak for the prosecution.', hint: () => '+6 standing with the Populares, −6 with the Optimates; he will be acquitted all the same', effect: (s) => fx.join('Opimius is acquitted. The decree stands, and every consul after him will ask for it', fx.standing(s, 'populares', 6), fx.standing(s, 'optimates', -6), takeSide(s, ARC, 1, 'Spoke against Opimius at his trial')) },
      { label: 'Speak for Opimius.', hint: () => '+6 standing with the Optimates, popularity −4', effect: (s) => fx.join('Opimius is acquitted, and thanks you in the Forum', fx.standing(s, 'optimates', 6), fx.popularity(s, -4), takeSide(s, ARC, -1, 'Spoke for Opimius at his trial')) },
      { label: 'Stay away.', hint: () => 'No change', effect: () => 'Opimius is acquitted. The decree stands, and every consul after him will ask for it.' },
    ],
  },
};
Object.assign(EVENTS, EV);

// The premises of Gaius' tribunates (R526, engine/timeline.ts): Gaius alive and free, and the Republic standing.
gateEvents(EVENTS, ['gr_gaius', 'gg_grain', 'gg_drusus', 'gg_stands', 'gg_decree', 'gg_aventine'], { present: ['gaius_g'], republic: true });
