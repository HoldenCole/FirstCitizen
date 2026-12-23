// The Ides of March, 44–43 BC: the crown at the Lupercalia, the daggers, Antony and the boy Octavius,
// and the triumvirs' lists. Below 0 is the side of the Liberators; above 0, Caesar's.
import { noteIdes } from './versuraeState';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { CAMPS, inCampOf, settleExile, setExileTerm } from './exsiliumState';
import { struckOnIdes } from './idesHand';
import { ARCS, arcState, inTheCity, living, reachable, takeSide, whereAway, withdraw } from './arcs';
import { applyWorldDeltas, hasWife, player } from './util';
import { killPerson, playerDies } from './family';
import { rand } from './rng';
import { absMonth } from './courts';
import { heirNote } from './heirNote';
import * as fx from './effects';
import { gateEvents } from './timeline';
import { heirsAct, idesFallen } from './triumviri';
import { marked } from './hingeMarks';

/** What he did beside the pyre (engine/finisRei.ts hg_fin_pyre), told again when the month's other matter comes to him. */
const PYRE: Record<number, string> = {
  1: 'You told a small man to go home and to give nobody his name, and he gave it at the first corner.',
  2: 'Your own stool is somewhere in the ashes.',
  3: 'You spent it with your back against a baker\'s door.',
  4: 'You stayed until there was nobody left but old soldiers and foreigners.',
};

const ARC = 'ides';
const OF = 4;
const tag = (stage: number) => ({ id: ARC, stage, of: OF });
// the names Rome used for them, not the formal ones
const caesar = (_s: GameState) => 'Caesar';
const brutus = (_s: GameState) => 'Brutus';
const antony = (_s: GameState) => 'Antony';
/** "the consul Antony", as he was in 44 BC, if this game's elections made him consul (his fate: data/contemporaries.ts) */
const antonyNow = (s: GameState): string => {
  const a = living(s, 'antony');
  return a && (s.magistrates.consul ?? []).includes(a.id) ? `the consul ${antony(s)}` : antony(s);
};
const tally = (s: GameState) => arcState(s, ARC)?.tally ?? 0;
const pct = (p: number) => `${Math.round(p * 100)}%`;
/** Caesar's dictatorship as it stands now: 'life' if the civil war made him master of Rome (the Senate votes him the
 *  dictatorship for life: era.ts, endCivilWar), 'term' within a six months' dictatorship (dictator.ts). A dictatorship
 *  laid down years before is no tyranny to kill him for, and without one there is no Ides of March. */
export function caesarDictatorship(s: GameState): 'life' | 'term' | undefined {
  const c = living(s, 'caesar');
  if (!c) return undefined;
  if (s.princepsId === c.id) return 'life';
  if (s.sflags.dictator === c.id && (s.era === 'republic' || s.era === 'crisis') && absMonth(s) < (s.flags.dictatorUntil ?? 0)) return 'term';
  return undefined;
}

const MOB_HURT = 0.2;
const PROSCRIBED_FOUND = 0.3;
/** After Philippi: that Antony, who let many of them go, lets this one go home; how long the sea holds out against the
 *  heirs of Caesar (the peace of Misenum, 39 BC, brought the proscribed home, but not the men of the Ides: Appian, Civil
 *  Wars 5.72); and how long those stay away (the last of them was killed at Athens after Actium). */
const PARDON = 0.75;
const LISTS_OPEN = -40, MISENUM = -39, NO_AMNESTY = -29;

function killCaesar(s: GameState): void {
  const c = living(s, 'caesar');
  if (!c) return;
  const from = s.log.length;
  killPerson(s, c, ', stabbed twenty-three times at the foot of Pompey\'s statue, on the Ides of March');
  // told as February closes to a man who is away: the line is dated in March, as arcs.ts dates its news
  if (s.year === -44 && s.month === 1) for (const e of s.log.slice(from)) if (e.text.includes('Ides of March')) e.month = 2;
  noteIdes(s, c); // the evening of it, for a man who was his (engine/versurae.ts, R542)
  idesFallen(s, c.id);
  applyWorldDeltas(s, { stability: -12, plebUnrest: 12 });
}
const daggers = (s: GameState): string => { killCaesar(s); return ''; };
/** The yearly Lupercalia (religion.ts, februaryRites) is decided as January closes, in the same hook just before this
 *  arc's first stage. When the arc's own Lupercalia is shown, the yearly scene stands aside for it, and so does the
 *  line riteLog keeps for February (religionState.ts), which would tell the same festival twice. */
function yieldYearlyLupercalia(s: GameState): void {
  if (!s.pending.some((e) => e.eventId === 'id_lupercalia')) return;
  for (let i = s.pending.length - 1; i >= 0; i--) if (s.pending[i].eventId === 'fest_lupercalia') s.pending.splice(i, 1);
  delete s.sflags.riteLater_lupercalia;
  delete s.flags.riteLaterAt_lupercalia;
}

ARCS[ARC] = {
  id: ARC, title: 'The Ides of March',
  start: (s) => !!caesarDictatorship(s) && s.princepsId !== s.playerId,
  scripted: ['caesar'],
  stages: [
    { year: -44, month: 1, eventId: 'id_lupercalia', present: inTheCity,
      absent: (s) => `News from Rome: at the Lupercalia ${antonyNow(s)} offered ${caesar(s)} a diadem from the Rostra, three times. Three times he pushed it away, and the crowd cheered each time he refused it, louder than when it was offered.`,
      after: yieldYearlyLupercalia },
    { year: -44, month: 2, eventId: 'id_ides', present: inTheCity,
      absent: (s) => `News from Rome: on the Ides of March ${caesar(s)} was stabbed to death in the Senate, in the hall of Pompey's theatre, by more than sixty senators led by ${brutus(s)} and Gaius Cassius. He fell at the foot of Pompey's statue.`,
      absentStance: (s) => `${whereAway(s)} on the Ides of March`,
      after: (s) => { if (!s.pending.some((e) => e.eventId === 'id_ides')) killCaesar(s); } },
    { year: -44, month: 3, eventId: (s) => (tally(s) < 0 ? 'id_flight' : 'id_heirs'), present: (s) => inTheCity(s) && heirsAct(s),
      after: killCaesar,
      absent: (s) => !heirsAct(s) ? '' : `News from Rome: after ${antony(s)}'s speech at Caesar's funeral the crowd burned the body in the Forum and went looking for the murderers with torches. ${brutus(s)} and Cassius have left the city. Caesar's heir, a boy of eighteen named Octavius, has landed in Italy.` },
    { year: -43, month: 11, eventId: (s) => (tally(s) < 0 ? 'id_proscribed' : 'id_spoils'), present: (s) => reachable(s) && tally(s) !== 0 && heirsAct(s),
      // the law of Pedius had already condemned the men of the Ides, and the lists take in those who went with them:
      // whoever left with Brutus stays with his army until the thing is settled (id_philippi)
      after: (s) => { if (inCampOf(s, 'brutus') && heirsAct(s) && s.flags.exileUntil !== undefined) setExileTerm(s, Math.max(s.flags.exileUntil, LISTS_OPEN)); },
      absent: (s) => !heirsAct(s) ? '' : 'News from Rome: Antony, Lepidus and young Caesar have divided the world between them and posted lists in the Forum, as Sulla did.' + (living(s, 'cicero') ? ' Cicero is caught on the road at Formiae; his head and his right hand are nailed to the Rostra.' : ' The first names on them are Lepidus\' own brother and Antony\'s uncle.')
        + (inCampOf(s, 'brutus') ? ' Your own name is there too. Nobody who left with Brutus can go home now, unless Brutus wins.' : '') },
  ],
};

const EV: Record<string, EventDef> = {
  id_lupercalia: {
    id: 'id_lupercalia', image: '👑', arc: tag(1), title: () => 'The Lupercalia',
    valid: inTheCity,
    text: (s) => `The Lupercalia. Young nobles run naked round the Palatine, striking the women they pass with strips of goatskin. ${caesar(s)}${caesarDictatorship(s) === 'life' ? ', dictator for life,' : caesarDictatorship(s) === 'term' ? ', dictator,' : ''} watches from a golden chair on the Rostra, in purple. Then ${antonyNow(s)}, naked and oiled from the run, climbs up and holds out a diadem wound with laurel.\n\nThe crowd goes quiet. ${caesar(s)} pushes it away. ${antony(s)} offers it again.`,
    options: [
      { label: 'Shout for him to take it.', hint: () => '+8 standing with the Populares, −10 with the Optimates; Caesar\'s friends will remember', effect: (s) => fx.join(`A few voices around you take up the shout, but not enough. ${caesar(s)} refuses a third time and has the crown sent to the temple of Jupiter: "Jupiter alone is king of the Romans"`, fx.standing(s, 'populares', 8), fx.standing(s, 'optimates', -10), takeSide(s, ARC, 2, 'Shouted for Caesar to take the crown at the Lupercalia')) },
      { label: 'Cheer when he refuses.', hint: () => 'No change in standing', effect: (s) => fx.join('The whole Forum cheers his refusal, louder each time. Everyone understands what that means, including him', takeSide(s, ARC, 0)) },
      { label: 'Stand silent, and watch who cheers.', hint: () => '+6 standing with the Optimates; someone in the crowd marks you', effect: (s) => fx.join(`On your way home a man you hardly know falls into step beside you. "${brutus(s)} would like to dine with you," he says`, fx.standing(s, 'optimates', 6), takeSide(s, ARC, -1)) },
    ],
  },
  id_ides: {
    id: 'id_ides', image: '🗡', arc: tag(2), title: () => 'The Ides of March',
    valid: inTheCity,
    text: (s) => `${tally(s) < 0 ? `For a month there have been dinners at the house of ${brutus(s)}, and you have been at them. Tonight they told you the day.` : `You have heard the whispers: the dinners at the house of ${brutus(s)}, the soothsayer who told ${caesar(s)} to beware the Ides of March. Tonight, at last, someone tells you the day.`}\n\nThe Senate meets tomorrow in the hall of Pompey's theatre. ${caesar(s)} leaves for Parthia in three days, with sixteen legions. He has dismissed his Spanish bodyguard. ${player(s).senator ? 'There will be daggers under the togas.' : 'Decimus Brutus\' gladiators will be waiting in the theatre next door.'}`,
    options: [
      { label: 'Join them.', hint: () => '+12 standing with the Optimates, −15 with the Populares, stress +15; your name will be on every list Caesar\'s friends ever draw up', effect: (s) => fx.join(daggers(s), `${caesar(s)} reads a petition at the foot of Pompey's statue. Casca strikes first, at the neck, and misses. Then they are all on him. ${player(s).senator ? 'Your dagger is one of twenty-three.' : 'You hold the doors.'} He pulls his toga over his face, and falls`, fx.standing(s, 'optimates', 12), fx.standing(s, 'populares', -15), fx.stress(s, 15), takeSide(s, ARC, -3, player(s).senator ? 'Struck at Caesar on the Ides of March' : 'Held the doors for the Liberators on the Ides of March')) },
      { label: 'Warn Caesar.', hint: () => '+10 standing with the Populares, −6 with the Optimates; Caesar\'s friends will owe you. Whether he reads it is another matter', effect: (s) => fx.join(daggers(s), `Your note is pressed into ${caesar(s)}'s hand on the steps of the theatre. He holds it, unread, with the other petitions, and goes in. It is found in his hand afterwards`, fx.standing(s, 'populares', 10), fx.standing(s, 'optimates', -6), takeSide(s, ARC, 2, 'Sent Caesar a warning on the Ides of March, which he never read')) },
      { label: 'Stay home tomorrow.', hint: () => 'Stress +6', effect: (s) => fx.join(daggers(s), 'By noon the city is running. The conspirators march up the Capitol with their daggers held high, shouting "Liberty!", and the people shut their doors', fx.stress(s, 6), takeSide(s, ARC, 0, 'Stayed home on the Ides of March')) },
    ],
  },
  id_flight: {
    id: 'id_flight', image: '🔥', arc: tag(3), title: () => 'The Funeral and After',
    valid: inTheCity,
    text: (s) => `The Senate voted an amnesty, and for three days it looked as if the Liberators had won. Then ${antony(s)} spoke at the funeral. ${marked(s, 'pyre') ? `You were there. ${PYRE[marked(s, 'pyre')]} Afterwards they took torches from the pyre and went looking for the murderers, and got as far as the doors` : 'He read the will: gardens across the Tiber to the people, three hundred sesterces to every citizen. He held up the bloody toga. The crowd burned the body in the Forum on a pyre of benches and went looking for the murderers with torches. They tore a poet called Cinna to pieces for having the wrong name'}.\n\n${brutus(s)} and Cassius have left the city. Your name is known.`,
    options: [
      { label: 'Leave Rome with the Liberators.', hint: () => 'Two years away at the least, longer if Caesar\'s friends win; +6 standing with the Optimates', effect: (s) => { withdraw(s, 2, `town:${CAMPS.brutus}`); return fx.join(`You ride out by night to ${brutus(s)}'s villa at Lanuvium`, fx.standing(s, 'optimates', 6), takeSide(s, ARC, -1, 'Left Rome with Brutus and Cassius')); } },
      { label: 'Stay, and face the street.', hint: () => `${pct(MOB_HURT)} the mob catches you (health −25); dignitas +4`, effect: (s) => fx.join('You walk to the Forum with your clients around you', rand(s) < MOB_HURT ? fx.join('A stone opens your scalp before your freedmen drag you home', fx.health(s, -25)) : 'No one dares', fx.dignitas(s, 4), takeSide(s, ARC, 0, 'Stayed in Rome after the Ides and faced the mob')) },
      { label: `Make your peace with Antony.`, hint: () => 'Dignitas −8; +8 standing with the Populares', effect: (s) => fx.join(`${antony(s)} accepts your submission with a smile you do not like`, fx.dignitas(s, -8), fx.standing(s, 'populares', 8), takeSide(s, ARC, 2, 'Made his peace with Antony after the Ides')) },
    ],
  },
  id_heirs: {
    id: 'id_heirs', image: '📜', arc: tag(3), title: () => 'Caesar\'s Heirs',
    valid: inTheCity,
    text: (s) => `${marked(s, 'pyre') ? `The Forum still smells of it. ${PYRE[marked(s, 'pyre')]} It took ${antony(s)} one afternoon to turn the city` : `${antony(s)} spoke at Caesar's funeral and turned the city in an afternoon: the will, the bloody toga, the body burned in the Forum`}. ${brutus(s)} and Cassius have left Rome. Now ${antony(s)} holds Caesar's papers and keeps finding laws in them that Caesar somehow never mentioned.\n\nAnd a boy of eighteen has landed in Italy calling himself Gaius Julius Caesar: the dead man's great-nephew, and in his will, his son.`,
    options: [
      { label: `Attach yourself to Antony.`, hint: () => '+8 standing with the Populares, +6,000 denarii from "Caesar\'s papers"', effect: (s) => fx.join(`${antony(s)} finds your name in Caesar's papers, with a sum beside it`, fx.standing(s, 'populares', 8), fx.money(s, 6000), takeSide(s, ARC, 2, 'Joined Antony after the Ides')) },
      { label: 'Go to meet the boy Caesar.', hint: () => 'Influence +4; a gamble on an eighteen-year-old', effect: (s) => fx.join('He is pale, quiet, and asks very good questions. He has his great-uncle\'s name, and the veterans are already coming to him for it', fx.influence(s, 4), takeSide(s, ARC, 1, 'Went to meet the young Caesar Octavianus')) },
      { label: 'Stand with Cicero and the Senate.', hint: () => '+8 standing with the Optimates, −6 with the Populares', effect: (s) => fx.join('Cicero is writing speeches against Antony, and needs men to hear them', fx.standing(s, 'optimates', 8), fx.standing(s, 'populares', -6), takeSide(s, ARC, -1, 'Stood with Cicero against Antony')) },
    ],
  },
  id_proscribed: {
    id: 'id_proscribed', image: '📜', arc: tag(4), title: () => 'The Triumvirs\' Lists',
    valid: (s) => reachable(s) && tally(s) < 0,
    text: (s) => `Antony, Lepidus and the young Caesar have met on an island in a river near Bononia and divided the world. Their price was each other's enemies. The lists are up in the Forum, as in Sulla's day, with a reward for every head. ${living(s, 'cicero') ? 'Cicero is on them. So are you.' : 'You read down as far as your own name, and then there is no need to read further.'}`,
    options: [
      { label: 'Sail to Brutus in Macedonia.', hint: () => 'Three years away; your house survives', effect: (s) => { withdraw(s, 3, `town:${CAMPS.brutus}`); return fx.join(`You reach ${brutus(s)}'s army in Asia by the spring, and march with it to Philippi in the autumn`, takeSide(s, ARC, -1, 'Fled the triumvirs\' lists to Brutus\' army')); } },
      { label: 'Buy your name off the list.', hint: (s) => `Half your money (${Math.max(0, Math.round(s.player.money / 2)).toLocaleString()} denarii)`, blocked: (s) => (s.player.money < 20_000 ? 'You need at least 20,000 denarii to make it worth their while.' : null), effect: (s) => fx.join('Fulvia, Antony\'s wife, has a price for everything', fx.money(s, -Math.round(s.player.money / 2)), takeSide(s, ARC, 0, 'Bought his name off the triumvirs\' lists')) },
      { label: 'Hide in Rome.', blocked: (s) => (s.player.inRome ? null : 'You are not in Rome.'), hint: (s) => `${pct(PROSCRIBED_FOUND)} you are found and killed${heirNote(s)}; otherwise you hide in a tomb until the lists close (stress +15)`, effect: (s) => {
        if (rand(s) < PROSCRIBED_FOUND) { playerDies(s, 'betrayed by a slave to the triumvirs\' soldiers, and beheaded'); return ''; }
        return fx.join(`${hasWife(s) ? 'Your wife' : 'An old freedman of your house'} hides you in the roof of a tomb on the Appian Way until the lists are closed`, fx.stress(s, 15), takeSide(s, ARC, 0, 'Hid from the triumvirs\' lists'));
      } },
    ],
  },
  id_philippi: {
    id: 'id_philippi', image: '🌘', arc: tag(4), title: () => 'After Philippi',
    valid: (s) => inCampOf(s, 'brutus'),
    text: (s) => `${brutus(s)} had not wanted to fight again. His officers had, and he let them. By dark it was over, and he sat among some rocks with four or five friends, and gave each of them his hand, and asked one of them to hold the sword.\n\nWhat is left of the army is selling itself to Antony by the cohort. The stores are on Thasos, and there is a ship there for anybody who can pay. ${struckOnIdes(s) ? 'Antony has let a good many go home. He asks each of them first where he was on the Ides of March.' : 'Antony has let a good many go home. He says to them that he never had anything against Brutus.'}`,
    options: [
      { label: 'Give yourself up to Antony.', hint: () => `${pct(PARDON)} he lets you go home; otherwise his colleague wants you kept away five years more. Dignitas −6`,
        blocked: (s) => (struckOnIdes(s) ? 'He spares other men, but not the men of the Ides.' : null),
        effect: (s) => {
          takeSide(s, ARC, 1, 'Surrendered to Antony after Philippi');
          if (rand(s) < PARDON) { s.pending.push({ eventId: 'exile_ends', ctx: {} }); return fx.join('He is sitting on a pack-saddle, eating. He looks at you for some time. "Go home," he says, "and stay in it"', fx.dignitas(s, -6)); }
          settleExile(s, 'athens');
          setExileTerm(s, s.year + 5);
          return fx.join('Antony would have done it. It is the young one who shakes his head: he has a list of his own, and he is ill, and in no mood. You may live, at Athens, and you may not come home for five years', fx.dignitas(s, -6));
        } },
      { label: 'Take the ship from Thasos.', hint: (s) => (struckOnIdes(s) ? 'No amnesty will ever name you: away for thirteen years; stress +8' : 'Away for three years, until the war at sea is settled; stress +4'),
        effect: (s) => {
          const his = struckOnIdes(s);
          settleExile(s, 'athens');
          setExileTerm(s, his ? NO_AMNESTY : MISENUM);
          return fx.join(his ? 'It puts you ashore at the Piraeus. The Athenians had voted Brutus a bronze, beside the two who killed their own tyrant, and nobody has yet liked to ask what is to be done with it. You let your beard grow, and give another name' : 'It puts you ashore at the Piraeus. There are a good many of you there that winter, and you sit in the lectures, at the back, and none of you hears a word', fx.stress(s, his ? 8 : 4), takeSide(s, ARC, 0, 'Fled by sea after Philippi'));
        } },
      { label: 'Stay among the rocks, and do as he did.', hint: (s) => `You die by your own hand, as Brutus did${heirNote(s)}`, effect: (s) => { playerDies(s, 'by his own hand, on the night after Philippi'); return ''; } },
    ],
  },
  id_spoils: {
    id: 'id_spoils', image: '🔨', arc: tag(4), title: () => 'The Triumvirs\' Lists',
    valid: (s) => reachable(s) && tally(s) > 0,
    text: () => 'Antony, Lepidus and the young Caesar have divided the world, and posted lists in the Forum as Sulla did. Three hundred senators and two thousand knights. The goods of the dead are being sold, and the triumvirs\' friends are offered first choice.',
    options: [
      { label: 'Take your share.', hint: () => '+30,000 denarii; popularity −8', effect: (s) => fx.join('A villa at Tusculum, its owner\'s head on the Rostra', fx.money(s, 30_000), fx.popularity(s, -8), takeSide(s, ARC, 1, 'Took a share of the goods of the triumvirs\' proscribed')) },
      { label: 'Refuse it.', hint: () => 'Dignitas +3', effect: (s) => fx.join('You want nothing from the lists. It is safer not to say so too loudly', fx.dignitas(s, 3)) },
    ],
  },
};
Object.assign(EVENTS, EV);

// The premises of the Ides (R526, engine/timeline.ts): the diadem and the daggers are for Caesar alive and master of
// Rome as dictator or First Citizen, and no other man on a throne.
gateEvents(EVENTS, ['id_lupercalia', 'id_ides'], { present: ['caesar'], test: (s) => !!caesarDictatorship(s) });
// What follows is his heirs' story: none of it while another man holds the state, or without the men who divide it.
gateEvents(EVENTS, ['id_flight', 'id_heirs', 'id_proscribed', 'id_spoils', 'id_philippi'], { test: heirsAct });
