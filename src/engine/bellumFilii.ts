// The day a great war begins, by who he is (R538b). The scene (engine/histwars.ts hw_begins) had answers for the general,
// the senator, the soldier of that army and the poor man who can enlist. These are for the rest: the father of a grown son,
// the knight, the young man of family who serves as an officer, and the officer already on the ground.
// Sources: the knights' companies bidding for the armies' clothing and corn: Livy 23.48.9–49.3, 25.3.9–11 (and the frauds in
// it); Polybius 6.17. Fathers and sons: Livy 2.36 and 44.3; a father's leave for service, and his power to refuse it: Digest
// 49.16.4.10–11 (the levy takes a son whether or not). The tribune's place asked of the commander by letter: Cicero, Letters
// to his Friends 7.5, 7.8. Reading the enemy's ground: Polybius 9.12–15.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import './histwars'; // hw_begins, whose options these join
import { chain, inCity, optionOf, scene, type Choice, type Ctx } from './hingeDays';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, age, hasHeld, log, player, shortName, yearLabel, isPrinceps } from './util';
import { absMonth } from './courts';
import { killPerson } from './family';
import { governorOf } from './provstate';
import { joinStaff } from './provinces';
import { HIST_BY_ID } from '../data/histwars';
import { provinceNameIn } from '../data/world';
import { birthOf } from './station';
import { noEnlisting } from './soldierState';
import { didAsBoy } from './childState';

/** The odds and effects (the hints read these). */
export const FILIUS = { from: 17, to: 30, death: 0.12, months: 14, like: 10, keepLike: -12, stress: 6, martial: 2, dig: 2, fallenDig: 2, fallenStress: 20 } as const;

/** His grown sons at home who could go to a war: free men of the levy's age, in no office, not in the House. */
export function sonsOfAge(s: GameState): Person[] {
  const pc = player(s);
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.familyId === pc.familyId && (p.fatherId === pc.id) && !p.senator && !p.currentOffice && age(s, p) >= FILIUS.from && age(s, p) <= FILIUS.to)
    .sort((a, b) => a.birthYear - b.birthYear || (a.id < b.id ? -1 : 1));
}
const place = (s: GameState, hw: unknown): string => { const p = HIST_BY_ID[String(hw)]?.province; return p ? provinceNameIn(p, s.year) : 'the war'; };
const son = (s: GameState): Person | undefined => (s.sflags.filiusAt === undefined && inCity(s) ? sonsOfAge(s)[0] : undefined);
const noSon = (s: GameState): string | null => (son(s) ? null : 'You have no son at home of an age to go.');

// ————— the officer's place —————
const warProvince = (c: Ctx): string => HIST_BY_ID[String(c.hw)]?.province ?? '';
const general = (s: GameState, c: Ctx): Person | undefined => { const g = governorOf(s, warProvince(c)); return g?.alive && g.id !== s.playerId ? g : undefined; };
/** a young man of family who has no post: he goes as an officer, if the general will have him */
function noTribune(s: GameState, c: Ctx): string | null {
  const pc = player(s), a = age(s, pc);
  if (!inCity(s) || pc.gender !== 'm' || pc.senator || !['patrician', 'noble', 'eques', 'newman'].includes(birthOf(s)) && !s.flags.equestrian) return 'A tribune\'s place goes to a young man of family.';
  if (noEnlisting(s) === null) return 'You may give your name to the levy.';
  if (a < 17 || a > 30) return 'A tribune\'s place goes to a young man.';
  if (pc.currentOffice || s.player.candidacy || s.player.post || s.player.trial || s.player.board || hasHeld(pc, 'quaestor')) return 'You have business in Rome that will not wait.';
  if (!general(s, c)) return 'There is no general there yet to ask.';
  return null;
}
const knight = (s: GameState): string | null => (inCity(s) && !player(s).senator && (!!s.flags.equestrian || ['eques', 'newman'].includes(birthOf(s))) ? null : 'The companies of knights bid for the army\'s contracts.');
const onTheGround = (s: GameState, c: Ctx): string | null => (!s.player.command && !s.player.soldier && (s.player.staffPost?.province === warProvince(c) || s.player.post?.province === warProvince(c)) ? null : 'You are not on that army\'s staff.');

/** in Rome, no senator: he can at least go down to the gate */
const inTheStreet = (s: GameState): string | null => (inCity(s) && !player(s).senator ? null : 'You are not in the street with them.');
/** serving, governing or living somewhere else in the empire while the war is made */
const elsewhere = (s: GameState, c: Ctx): string | null => {
  const at = s.player.soldier?.province ?? s.player.staffPost?.province ?? s.player.command?.province ?? s.player.post?.province;
  return !s.player.inRome && at !== warProvince(c) ? null : 'You are not away from both.';
};
const LASTS = { p: 0.3, stake: 25, win: 50 } as const;

const TRIBUNE_DC = 9, BID = 2_000;
const extra: Choice[] = [
  { label: 'Go down to the gate and see them off.', only: inTheStreet, say: 'They come by for most of the morning. After the first cohort people stop cheering, because it is hot, and simply stand there. You hold a man\'s shield for him while he ties his boot. He says thank you, and has to run to catch up', gain: { pop: 1, stress: 1 } },
  { label: 'Write to a man you know in that army.', only: elsewhere, say: 'You write that you are well, that the wine is worse here, and that he owes you for a cloak. The letter goes off in the bag with the reports. Nobody can tell you how long it will take', gain: { stress: -3 } },
  { label: 'Lay money that it is over by the winter.', only: elsewhere, need: (s) => (s.player.money < LASTS.stake ? `You need ${LASTS.stake} denarii.` : null),
    risk: { p: 1 - LASTS.p, what: 'it is not', say: 'You pay up at the Saturnalia. The man who takes the money was at the last war that was to be over by the winter', gain: { money: -LASTS.stake } },
    say: 'You turn out to be right, or near enough for the man who holds the stakes. He pays in small change, slowly', gain: { money: LASTS.win } },
  { label: 'Bid for the army\'s boots and corn.', only: knight, need: (s) => (s.player.money < BID ? `You need ${BID.toLocaleString('en-US')} denarii.` : null),
    check: { stat: 'stewardship', dc: 10, say: 'You get the contract, because you were the lowest, and by the third shipment you know why nobody else was lower', gain: { money: -BID, stress: 4 } },
    say: 'You have the corn at a price that you can live with, and the boots from a man at Capua who can sew. The quartermaster writes that they have come, and that they are boots', gain: { money: 2_500, by: [['moderates', 2]] } },
  { label: 'Go over the ground with the engineers before the general asks.', only: onTheGround,
    check: { stat: 'learning', dc: 9, say: 'You draw it all out very neatly. There is a river on it that turns out to be a road', gain: { dig: -1, stress: 2 } },
    say: 'You measure the fords, and pace the pass, and draw it on a hide. When the general calls for a guide, there is a drawing on the table before he has finished asking', gain: { dig: 3, up: 'martial' } },
];
const FILIUS_KEY = 'filiusAt';
/** What a boy of the years before Hannibal has to go back to on the day the war comes (data/anteBellum.ts, R879). */
const boyOf = (s: GameState, c: Ctx, id: string, k: string): boolean => String(c.hw) === 'hannibal' && !c.again && !!s.flags.boyhood && s.player.generation === 1 && s.player.inRome && didAsBoy(s, id) === k;
const SEVEN_YEARS = 'You were not in the queue that year.', NOT_ASKED = 'You never asked him.';
const REMEMBERED: { label: string; id: string; k: string; not: string; hint: string; effect: (s: GameState) => string }[] = [
  { label: 'Go back to the clerk who told you to wait.', id: 'ab_gauls', k: 'name', not: SEVEN_YEARS, hint: 'Popularity +5, dignitas +2, stress −4',
    effect: (s) => fx.join('It is the same table, and the same man, with less hair. You tell him that you are seventeen, and this time it is nearly true. He looks up, and then he goes away for a long time and comes back with a tablet that has been under other tablets for seven years. He rubs out "Wait" with his thumb. The whole queue wants to know what it said', fx.popularity(s, 5), fx.dignitas(s, 2), fx.stress(s, -4)) },
  { label: 'Find the old man from Saguntum, and ask him again.', id: 'ab_saguntum', k: 'asked', not: NOT_ASKED, hint: 'Martial +1, learning +1',
    effect: (s) => fx.join('He is still in Rome, because there is nowhere else. He gets down on his knees on the floor and does it all again with bits of gravel: the river, the men in front who fall back, and the horsemen, who come round behind. "They will tell you that he is lucky," he says. "Watch behind you"', fx.improve(s, 'martial'), fx.improve(s, 'learning')) },
];
EVENTS.hw_begins?.options.push(
  // the father
  { label: 'Let your son go, as he asks.', labelFn: (s) => { const p = son(s); return p ? `Let ${p.praenomen} go, as he asks.` : 'Let your son go, as he asks.'; },
    hidden: (s) => noSon(s) !== null, blocked: noSon,
    hint: () => `He is away for about a year; ${Math.round(FILIUS.death * 100)}% he is killed there; otherwise he comes home with Martial +${FILIUS.martial}. His opinion +${FILIUS.like}, stress +${FILIUS.stress}`,
    effect: (s, c) => {
      const p = son(s)!;
      s.sflags[FILIUS_KEY] = `${p.id}|${String(c.hw)}|${absMonth(s) + FILIUS.months}`;
      addOpinion(p, FILIUS.like, 'you let me go to the war');
      s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(p)} went out to ${HIST_BY_ID[String(c.hw)]?.title ?? 'the war'}.`);
      return fx.join(`He has asked at breakfast, and in the bath, and now he is asking again with his cloak on. You say yes. He goes quite white, and then he goes to tell the whole house before you can. You give him your own sword. It is too long for him: you had it made when you were thirty`, `${p.praenomen}'s opinion +${FILIUS.like}`, fx.stress(s, FILIUS.stress));
    } },
  { label: 'Keep your son at home.', labelFn: (s) => { const p = son(s); return p ? `Keep ${p.praenomen} at home.` : 'Keep your son at home.'; },
    hidden: (s) => noSon(s) !== null, blocked: noSon,
    hint: () => `His opinion −${-FILIUS.keepLike}, stress −2`,
    effect: (s) => { const p = son(s)!; addOpinion(p, FILIUS.keepLike, 'you kept me from the war'); return fx.join('You tell him that you need him here. He says that he understands. He is very polite to you for some months, and he knows, before anyone else in the street does, the name of every man who has gone', `${p.praenomen}'s opinion −${-FILIUS.keepLike}`, fx.stress(s, -2)); } },
  // the young man of family
  { label: 'Write to the general, and ask for a tribune\'s place.', hidden: (s, c) => isPrinceps(s) || noTribune(s, c) !== null, blocked: noTribune,
    hint: (s, c) => `Oratory check ${Math.round(fx.checkChance(s, 'oratory', TRIBUNE_DC) * 100)}%: you leave Rome for ${place(s, c.hw)} on the general's staff, with its battles, and Rome's actions close until you come home; otherwise dignitas −1`,
    effect: (s, c) => {
      const g = general(s, c)!;
      if (!fx.roll(s, fx.checkChance(s, 'oratory', TRIBUNE_DC))) return fx.join(`${shortName(g)} answers in his own hand, very kindly. He has eleven tribunes for six places, and nine of them are his wife's cousins`, fx.dignitas(s, -1));
      return fx.join('The answer is two lines long. It says when the ship goes, and to bring a warm cloak', joinStaff(s, g, warProvince(c), 'tribune'));
    } },
  ...extra.map(optionOf),
  ...REMEMBERED.map((x) => ({ label: x.label, hidden: (s: GameState, c: Ctx) => !boyOf(s, c, x.id, x.k), blocked: (s: GameState, c: Ctx) => (boyOf(s, c, x.id, x.k) ? null : x.not), hint: () => x.hint, effect: x.effect })),
);

// ————— the son's return —————
chain('filius', 'A Son at the War', 'hg_son_home');
const kept = (s: GameState): { p: Person; hw: string; at: number } | undefined => {
  const [id, hw, at] = (s.sflags[FILIUS_KEY] ?? '').split('|');
  const p = s.people[id];
  return p ? { p, hw, at: Number(at) } : undefined;
};
const sonOf = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.son)];
scene({
  id: 'hg_son_home', key: 'filius', n: [1, 1], image: '🚪', title: 'He Has Grown a Beard', who: (s) => player(s).alive,
  text: (s, c) => `There is a man in the hall, asking the doorkeeper whether the family is in, and the doorkeeper has begun to cry. It is ${sonOf(s, c)?.praenomen ?? 'your son'}. He is back from ${place(s, c.hw)}. He is very brown, and thinner, and has a beard that he has forgotten about. He stands with his back to the wall while he is talking to you, and you see that he does not know that he is doing it.\n\nHe has brought your sword back. It has been ground so often that it is now about the right length for him. The cook wants to know what it was like. "It was all right," he says.`,
  choices: [
    { label: 'Ask him nothing, and have the bath heated.', say: 'He sleeps for two days. On the third evening he comes and finds you, and tells you all of it, from the beginning, looking at the lamp', gain: { stress: -10 }, also: { hint: `his opinion +${FILIUS.like}`, act: (s, c) => { const p = sonOf(s, c); if (!p) return ''; addOpinion(p, FILIUS.like, 'you waited for me to tell it'); return `${p.praenomen}'s opinion +${FILIUS.like}`; } } },
    { label: 'Take him down to the Forum with you tomorrow.', say: 'He walks half a pace behind you, on your left, as if you had a shield there. People come up. They say what a fine thing it is, and he agrees with them', gain: { dig: FILIUS.dig, pop: 2, stress: -4 } },
    { label: 'Hang the sword up again, where it was.', say: 'You do it together. You both stand looking at it. The mark on the wall behind it, from before, is a good deal longer', gain: { stress: -7, dig: 1 } },
  ],
});
/** Each month: the son's year at the war is over. */
export function filiusMonthly(s: GameState): void {
  const k = kept(s);
  if (!k) { delete s.sflags[FILIUS_KEY]; return; }
  // he has died already of something else
  if (!k.p.alive || k.p.fatherId !== s.playerId) { delete s.sflags[FILIUS_KEY]; return; }
  if (absMonth(s) < k.at) return;
  delete s.sflags[FILIUS_KEY];
  const war = HIST_BY_ID[k.hw]?.title ?? 'the war';
  if (chance(s, FILIUS.death)) {
    killPerson(s, k.p, `, killed in ${war}`);
    fx.stress(s, FILIUS.fallenStress); fx.dignitas(s, FILIUS.fallenDig);
    log(s, `A letter comes from ${place(s, k.hw)}, in a hand that you do not know. ${k.p.praenomen} was killed there. The tribune writes that he did not run, and that he was liked. Your sword is coming with the baggage. (Stress +${FILIUS.fallenStress}, dignitas +${FILIUS.fallenDig})`, 'bad');
    return;
  }
  k.p.stats.martial = Math.min(25, k.p.stats.martial + FILIUS.martial);
  log(s, `${shortName(k.p)} has come home from ${place(s, k.hw)}, alive.`, 'family');
  if (inCity(s)) s.pending.push({ eventId: 'hg_son_home', ctx: { son: k.p.id, hw: k.hw } });
}
