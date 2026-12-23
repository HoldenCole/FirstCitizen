// Curse tablets (defixiones). Thin sheets of lead, scratched with a name and the gods asked to bind his tongue, his
// limbs or his luck, rolled up, pierced with a nail and dropped in a grave or a well. Thousands survive. Cicero tells
// how the orator Curio forgot his whole speech in court and blamed the spells of Titinia (Brutus 217); when Germanicus
// died, lead tablets with his name were found under the floor (Tacitus, Annals 2.69). Magic that harmed was a crime
// under the Twelve Tables and, from Sulla, under the law on poisoners (lex Cornelia de sicariis et veneficis, 81 BC),
// which punished the man who bought a poison as well as the one who made or sold it (Marcian, Digest 48.8.3). Before
// Sulla the Senate gave a praetor a special inquiry: in 331 BC a hundred and seventy matrons were condemned (Livy 8.18),
// and in 184 BC one praetor condemned some two thousand for poisoning (Livy 39.41). Under the emperors magicians were
// driven from Italy and one was put to death outside the Esquiline Gate in the old way (Tacitus, Annals 2.32), and the
// jurists' rule was the beasts or the cross for the low-born who knew the art, and the fire for the magician himself
// (Paul, Sententiae 5.23.17). So the charm-seller you paid, if she was not caught at once, is taken up a year to four
// years later ('defixio_trial') and asked for the names of her clients.
import { ofStanding } from './station';
import { ritesBanned } from './riteLaw';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, player, shortName } from './util';
import { enemyOf, remember, rivals } from './rivalState';
import { pietas } from './religion';
import { isChristian } from './religionState';

export const WITCH = 800;
export const BIND_ODDS = 0.3;
export const EXPOSE_ODDS = 0.15;
export const PURIFY = 500;
export const huntOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 7);
/** If she is not caught at once, she is taken up between one and four years later (months). */
export const TRIAL_MIN = 12;
export const TRIAL_MAX = 48;
/** Sulla's law on assassins and poisoners; before it, a praetor's special inquiry. */
export const CORNELIAN_YEAR = -81;
/** Her silence, through her gaoler: and the chance she names you anyway. */
export const SILENCE = 3000;
export const NAME_IF_PAID = 0.1;
/** Speak for her: men wonder why (dignitas), and your oratory decides the verdict. */
export const DEFEND_DIG = 2;
export const defendOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);
/** Condemned after you spoke for her: the chance she names you on the way out. */
export const NAME_IF_CONDEMNED = 0.3;
/** Left to the law: the chance she names you to save herself. */
export const NAME_IF_LEFT = 0.4;
/** Named before the court: not charged (your word against a witch's), but believed. */
export const NAMED_DIG = 6;
export const NAMED_POP = 4;
export const NAMED_OPINION = 25;
const pct = (x: number) => `${Math.round(x * 100)}%`;

function armTrial(s: GameState, victimId: string): void {
  s.sflags.defixioVictim = victimId; s.sflags.defixioBy = s.playerId;
  s.flags.defixioTrialAt = s.stats.monthsPlayed + randInt(s, TRIAL_MIN, TRIAL_MAX);
}
function clearTrial(s: GameState): void { delete s.sflags.defixioVictim; delete s.sflags.defixioBy; delete s.flags.defixioTrialAt; }
/** The charm-seller taken up, once her time comes (never to an heir: the tablet was his father's). */
function trialMonthly(s: GameState): boolean {
  if (s.flags.defixioTrialAt === undefined) return false;
  if (s.sflags.defixioBy !== s.playerId) { clearTrial(s); return false; }
  if (s.stats.monthsPlayed < s.flags.defixioTrialAt) return false;
  s.pending.push({ eventId: 'defixio_trial', ctx: { pid: s.sflags.defixioVictim ?? '' } });
  clearTrial(s);
  return true;
}

export function defixioMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || !s.player.inRome) return;
  if (trialMonthly(s)) return; // what you bought before you were baptised still has your name in it
  if (isChristian(s)) return;
  if (s.flags.defixioAt !== undefined && s.stats.monthsPlayed - s.flags.defixioAt < 48) return;
  const contest = !!s.player.candidacy || !!s.player.trial;
  if (!chance(s, contest ? 0.03 : 0.006)) return;
  // a man with a grievance worth a crime: the head of a rival house, or one who truly dislikes you
  const e = enemyOf(s, (p) => p.opinion <= -20 || rivals(s).some((r) => r.famId === p.familyId));
  if (!e) return;
  s.flags.defixioAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: chance(s, 0.5) ? 'defixio_offer' : 'defixio_found', ctx: { pid: e.id } });
}

/** The women who sell this. One who is condemned, or whipped out of the city, does not come back: the next has her own trade
 *  and her own place (flag defixioGone counts those who are gone). */
const SELLERS = [
  { who: 'An old woman who sells charms by the tombs outside the Esquiline Gate', her: 'The old woman who sold charms by the tombs outside the Esquiline Gate', way: 'write {name}\'s name on lead, give him to the gods below, and drop him in a fresh grave. His tongue will stick, his feet will stumble', back: 'goes back to her tombs', end: 'outside the Esquiline Gate, near the tombs where she sold her charms', title: 'The woman by the tombs', goods: 'a basket of lead sheets and a jar of something no one will taste' },
  { who: 'A Marsian woman who keeps snakes in a yard behind the Circus Maximus', her: 'The Marsian woman who kept snakes behind the Circus Maximus', way: 'bury a wax man with {name}\'s name on his chest under the turning post, where the wheels go over him. He will not sleep, she says, and then he will not get up', back: 'goes back to her snakes', end: 'and her snakes are killed the same day by boys with sticks', title: 'The woman with the snakes', goods: 'a sack of wax men and a box nobody will open' },
  { who: 'A widow from Thessaly, who tells fortunes over a dyer\'s shop in the Subura,', her: 'The Thessalian widow who told fortunes over a dyer\'s shop in the Subura', way: 'sew {name}\'s name into the mouth of a dead cockerel and put it down a well. He will open his own mouth in the Senate, and nothing will come out', back: 'goes back to her room over the dyer\'s', end: 'and the dyer lets her room within the week', title: 'The widow over the dyer\'s', goods: 'a bundle of needles, feathers and names' },
];
const seller = (s: GameState) => SELLERS[(s.flags.defixioGone ?? 0) % SELLERS.length];
const gone = (s: GameState) => { s.flags.defixioGone = (s.flags.defixioGone ?? 0) + 1; };
const E = (s: GameState, c: Record<string, unknown>): Person => s.people[String(c.pid)];
const exposed = (s: GameState, c: Record<string, unknown>) => {
  remember(s, E(s, c).familyId, 'you had a witch curse him', 'insult');
  addOpinion(E(s, c), -25, 'You tried to curse me');
  gone(s);
  return fx.join('The witch is taken up by the aediles and names you to save herself', fx.dignitas(s, -5), fx.popularity(s, -3), `${shortName(E(s, c))} −25`);
};
/** She names you before the court. */
const named = (s: GameState, c: Record<string, unknown>, how: string) => {
  const v = E(s, c);
  const out = [how, fx.dignitas(s, -NAMED_DIG), fx.popularity(s, -NAMED_POP)];
  if (v?.alive) { addOpinion(v, -NAMED_OPINION, 'You paid a witch to curse me'); remember(s, v.familyId, 'you paid a witch to curse him', 'insult'); out.push(`${shortName(v)} −${NAMED_OPINION}`); }
  return fx.join(...out);
};
const namedHint = (s: GameState, c: Record<string, unknown>) => `dignitas −${NAMED_DIG}, popularity −${NAMED_POP}${E(s, c)?.alive ? `, ${shortName(E(s, c))} −${NAMED_OPINION} and his house remembers` : ''}`;
const court = (s: GameState) => (s.year >= CORNELIAN_YEAR
  ? 'She is to be tried under Sulla\'s Cornelian law on assassins and poisoners, which counts a curse that kills as a poison'
  : `The Senate has given a praetor a special inquiry into poisonings, ${s.year < -184 ? 'as there was in the plague year when a hundred and seventy matrons were condemned' : 'as it did in the year one praetor condemned two thousand'}`);

/** A Christian house, and any house once the haruspices are forbidden, sends for a priest. */
const prayed = (s: GameState) => isChristian(s) || ritesBanned(s);
const poorRoom = (s: GameState): boolean => !ofStanding(s) && s.player.money < 25_000;
const EV: Record<string, EventDef> = {
  defixio_offer: {
    id: 'defixio_offer', image: '🪨', title: (s) => seller(s).title,
    valid: (s, c) => !!E(s, c)?.alive,
    text: (s, c) => `${seller(s).who} sends word through your cook: for ${WITCH.toLocaleString('en-US')} denarii she will ${seller(s).way.replace('{name}', shortName(E(s, c)))}. It is a crime, and a thousand Romans do it every year.`,
    options: [
      { label: 'Pay her. Bind him.', hint: (s, c) => `−${WITCH.toLocaleString('en-US')} denarii; pietas −3; ${pct(BIND_ODDS)} ${shortName(E(s, c))} falls ill (his health −15); ${pct(EXPOSE_ODDS)} she is caught and names you (dignitas −5, popularity −3, he −25 and his house remembers); if not, the law takes her up in 1–4 years and asks for her clients' names`,
        blocked: (s) => (s.player.money < WITCH ? `You need ${WITCH.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => {
          const out = [fx.money(s, -WITCH), pietas(s, -3)];
          if (chance(s, BIND_ODDS)) { const e = E(s, c); e.health = Math.max(1, e.health - 15); out.push(`within the month ${shortName(e)} is in bed with a fever no doctor can name (his health −15)`); }
          else out.push('nothing seems to happen to him');
          if (chance(s, EXPOSE_ODDS)) out.push(exposed(s, c));
          else armTrial(s, E(s, c).id);
          return fx.join(...out);
        } },
      { label: 'Send her away.', hint: () => 'Pietas +1', effect: (s) => fx.join('Your cook is told never to bring you such a message again', pietas(s, 1)) },
      { label: 'Report her to the aediles, and let it be known.', hint: (s, c) => `Dignitas +1; ${shortName(E(s, c))} learns someone wanted him cursed, and suspects you anyway (−5)`,
        effect: (s, c) => { addOpinion(E(s, c), -5, 'Someone wanted me cursed'); gone(s); return fx.join('The aediles whip her out of the city', fx.dignitas(s, 1), `${shortName(E(s, c))} −5`); } },
    ],
  },
  defixio_found: {
    id: 'defixio_found', image: '📜', title: () => 'Lead under the floor',
    valid: (s, c) => !!E(s, c)?.alive,
    text: (s) => `Your steward, mending the floor of ${poorRoom(s) ? 'your room' : 'the dining room'}, finds a rolled sheet of lead pierced with a bronze nail. Unrolled, it has your name scratched on it backwards, and below it: "I give him to the gods below. Bind his tongue, his mind, his hands." The household is frightened. Someone in Rome hates you enough to pay for this, and someone in your house let them in.`,
    options: [
      { label: `Have the house purified by a haruspex (${PURIFY.toLocaleString('en-US')} denarii).`, labelFn: (s) => (prayed(s) ? `Have a priest pray through every room (${PURIFY.toLocaleString('en-US')} denarii for the poor).` : `Have the house purified by a haruspex (${PURIFY.toLocaleString('en-US')} denarii).`), hint: () => `−${PURIFY.toLocaleString('en-US')} denarii; stress −5; pietas +2`,
        blocked: (s) => (s.player.money < PURIFY ? `You need ${PURIFY.toLocaleString('en-US')} denarii` : null),
        effect: (s) => fx.join(prayed(s) ? 'He goes from room to room with a lamp, and stays a long time over the place in the floor; the household sleeps again' : 'Sulphur, laurel and a black lamb; the household sleeps again', fx.money(s, -PURIFY), fx.stress(s, -5), pietas(s, 2)) },
      { label: 'Find out who paid for it.', hint: (s, c) => `Intrigue check ${pct(huntOdds(s))}: the trail leads to ${shortName(E(s, c))} (influence +3 when you let it be known; he −10 and his house remembers); otherwise it goes cold (stress +5)`,
        effect: (s, c) => {
          if (!fx.roll(s, huntOdds(s))) return fx.join('The slave who did it has run; the trail goes cold', fx.stress(s, 5));
          const e = E(s, c); addOpinion(e, -10, 'He found out about the tablet'); remember(s, e.familyId, 'you told the Forum that he had cursed you', 'insult');
          return fx.join(`A frightened kitchen boy names ${shortName(e)}'s freedman. You make sure the Forum hears it`, fx.influence(s, 3), `${shortName(e)} −10`);
        } },
      { label: 'Laugh it off in public.', hint: () => 'Dignitas +1; stress +3 (you laugh less in private)', effect: (s) => fx.join('"If lead could kill, Rome would have no senators"', fx.dignitas(s, 1), fx.stress(s, 3)) },
    ],
  },
  defixio_trial: {
    id: 'defixio_trial', image: '⛓', title: () => 'The charm-seller is taken',
    text: (s, c) => `${seller(s).her} has been taken up, with ${seller(s).goods}. ${court(s)}. The law punishes the man who buys as surely as the woman who sells, and her clients' names are the only coin she has left.${E(s, c) ? ` Among her things they found ${shortName(E(s, c))}'s name, written backwards.` : ''} Your cook says she has asked after you.`,
    options: [
      { label: `Buy her silence (${SILENCE.toLocaleString('en-US')} denarii, through her gaoler).`,
        hint: (s, c) => `−${SILENCE.toLocaleString('en-US')} denarii; ${pct(NAME_IF_PAID)} she takes it and names you anyway (${namedHint(s, c)}); otherwise she names other men's tablets, not yours`,
        blocked: (s) => (s.player.money < SILENCE ? `You need ${SILENCE.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => {
          const m = fx.money(s, -SILENCE);
          return chance(s, NAME_IF_PAID)
            ? fx.join(m, named(s, c, 'The gaoler takes your money, and she takes her chance: before the court she names you among her clients. You are not charged, your word against a witch\'s; but the Forum believes her'))
            : fx.join(m, 'She names a freedman\'s widow, two knights and a charioteer. Your name is not among them');
        } },
      { label: 'Speak for her in court.',
        hint: (s, c) => `Dignitas −${DEFEND_DIG} (men wonder why you would); oratory check ${pct(defendOdds(s))}: she is acquitted and names no one; otherwise she is condemned, and ${pct(NAME_IF_CONDEMNED)} she names you on her way out (${namedHint(s, c)})`,
        effect: (s, c) => {
          const d = fx.dignitas(s, -DEFEND_DIG);
          if (chance(s, defendOdds(s))) return fx.join('You tell the court that a frightened old woman will say whatever the torturer wants, and that a name is only a name. She is acquitted, and ' + seller(s).back + ' without a word about anyone', d);
          gone(s);
          if (chance(s, NAME_IF_CONDEMNED)) return fx.join(d, named(s, c, 'She is condemned. As they lead her out she turns and points at her advocate: he paid her too, she says, and that is why he came'));
          return fx.join(d, 'She is condemned, and goes to her death without naming you. Men still ask why you spoke for her');
        } },
      { label: 'Let the law take her.',
        hint: (s, c) => `${pct(NAME_IF_LEFT)} she names you to save herself (${namedHint(s, c)}); otherwise she goes to her death with your name unspoken`,
        effect: (s, c) => { const end = seller(s).end; gone(s); return chance(s, NAME_IF_LEFT)
          ? named(s, c, 'She names her clients one by one, hoping each name will buy her a day, and yours is the third. You are not charged, your word against a witch\'s; but the Forum believes her')
          : `She names no one. She is put to death${end.startsWith('and') ? ',' : ''} ${end}`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
