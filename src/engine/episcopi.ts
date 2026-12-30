// The bishop of Rome (R860): who sits in the chair of Peter this month (data/pontifices.ts), the news of one and the next, the
// election when it falls empty, and what a man can go and ask of him. When the head of the house is himself bishop of Rome the
// list waits until he is dead. The bishop's own works are on record: captives bought back (Cyprian, Letter 62; Basil, Letter
// 70, of Dionysius), foundlings and fifteen hundred widows on the roll (Eusebius, Church History 6.43.11), letters to emperors
// for men in trouble (Ambrose, Letters; Leo, Letters).
import type { GameState } from './types';
import { PAPAE, type Papa } from '../data/pontifices';
import { ACTIONS } from './actions';
import { churchRank, christianEmperor } from './christianEmpire';
import { absMonth } from './courts';
import { reigningPrinceps } from './court';
import * as fx from './effects';
import { favour } from './faith';
import { christianStatus, hunted, merit, meritGain, withMerit } from './faithState';
import { isChristian, rel } from './religionState';
import { addOpinion, age, log, player, sgn, shortName, yearLabel } from './util';
import { isWard } from './childState';

const at = (t: [number, number]): number => t[0] * 12 + t[1];
export const papaAt = (y: number, m: number): Papa | undefined => { const n = y * 12 + m; return PAPAE.find((p, i) => n >= at(p.from) && (n < at(p.to) || (n === at(p.to) && (!PAPAE[i + 1] || at(PAPAE[i + 1].from) > n)))); };
/** The bishop of Rome as this game has it: you, or history's man, or nobody. */
export function bishopOfRome(s: GameState): { name: string; who: string; you?: true } | undefined {
  if (churchRank(s) === 5) return { name: shortName(player(s)), who: 'You sit in the chair of Peter.', you: true };
  const p = s.year > 0 ? papaAt(s.year, s.month) : undefined;
  return p && { name: p.name, who: `${p.who}${p.later && s.year >= p.later[0] ? ` ${p.later[1]}` : ''}` };
}
/** The last bishop, when the chair is empty. */
export const lastBishop = (s: GameState): Papa | undefined => { const n = s.year * 12 + s.month; return [...PAPAE].reverse().find((p) => at(p.to) <= n); };

/** Does the news of the brethren reach him: he is one of them, or the whole city knows it. */
const hears = (s: GameState): boolean => isChristian(s) || !!s.flags.catechumen || christianStatus(s) >= 3 || (rel(s).favour ?? 0) >= 30;
/** Of the clergy of Rome, or a bishop of a town near by, and of an age for it; never a man who has done public penance. */
export const mayBePope = (s: GameState): boolean => { const r = churchRank(s); return isChristian(s) && r >= 2 && r <= 4 && !s.flags.penitent && age(s, player(s)) >= 35 && s.player.inRome && !player(s).exiled && !s.player.soldier && (s.flags.churchMerit ?? 0) >= 40; };

/** Months in which something else tells it: the two elections of 366 and 418 (data/historyLock.ts, engine/deorumFinis.ts). */
const TOLD_ELSE = new Set(['damasus', 'boniface']);
export function episcopiMonthly(s: GameState): void {
  if (s.gameOver || s.year < 64 || churchRank(s) === 5) return;
  const n = s.year * 12 + s.month, dead = PAPAE.find((p) => at(p.to) === n && p.end), next = PAPAE.find((p, i) => i > 0 && at(p.from) === n);
  if (dead?.end && (hears(s) || christianStatus(s) >= 2)) log(s, `${dead.name}, bishop of Rome, ${dead.end}.`, 'event');
  if (!next) return;
  if (mayBePope(s) && !s.pending.some((e) => e.eventId === 'papal_election')) { s.pending.push({ eventId: 'papal_election', ctx: { next: next.name, last: PAPAE[PAPAE.indexOf(next) - 1].name } }); return; }
  if (hears(s) && !TOLD_ELSE.has(next.id)) log(s, `${next.name} is bishop of Rome, after ${PAPAE[PAPAE.indexOf(next) - 1].name}.`, 'event');
}

// ————————————————— Calling on him —————————————————
const RANSOM = 5_000, FOUNDLING = 1_500;
const EVERY: Record<string, number> = { counsel: 6, ransom: 12, children: 12, word: 24, hear: 12 };
const wait = (s: GameState, k: string): string | undefined => { const left = (EVERY[k] ?? 0) - (absMonth(s) - (s.flags[`epi_${k}`] ?? -1e6)); return left > 0 ? `You did so lately. In ${left} month${left > 1 ? 's' : ''}.` : undefined; };
const poor = (s: GameState, n: number): string | undefined => (s.player.money < n ? `You need ${n.toLocaleString('en-US')} denarii.` : undefined);
const COUNSEL = [
  (n: string) => `${n} lets you talk until you have said it, which takes some time. Then he asks what you would tell a friend who had done the same. You tell him. "Well," he says`,
  (n: string) => `${n} is mending a lamp, and goes on mending it while you speak. At the end he lights it. "There," he says. You are not sure which of the two things he means`,
  (n: string) => `There are eleven people before you, and you hear what the first four want. When your turn comes you find that you have rather less to say. ${n} seems to be used to that`,
  (n: string) => `You had expected scripture. ${n} asks whether you are sleeping, and whether you have eaten, and only then about your soul`,
];
/** What is said to a man who comes again is not what was said to him the last time. */
const said = (s: GameState, list: ((b: string) => string)[]) => { const i = (s.flags.epiSaid = (s.flags.epiSaid ?? -1) + 1); return list[(i + s.year) % list.length]; };
const HEAR: ((b: string) => string)[] = [
  (b) => `${b} does not argue. He tells you about a man who was put to death under Tiberius, and what three women found when they went to see to the body. He has told it many times, and he stops at the same place as always, and waits`,
  (b) => `You ask ${b} why their god let himself be killed. He says that you will find it easier if you begin with why he would want to wash anybody's feet`,
  (b) => `There was a man with two sons, says ${b}, and one of them asked for his share before the old man was dead. You have sons, or have been one. You see where it is going, and then it does not go there`,
  () => 'You have brought a list of objections. He reads it with real interest, and corrects your Greek in one place, and says that the fourth is very good, and that he lies awake over it himself',
];
const RANSOMED: ((b: string) => string)[] = [
  () => 'It goes out by a deacon who knows the price of a man in three languages. In the spring there is a woman at your door with a boy of nine. She does not know what one says, she tells you',
  () => 'Two of them come home, a potter and his brother. The potter sends you a jar. It is not a good jar, because his hands are not what they were, and he says so in the letter',
  (b) => `They had asked for more, ${b} tells you, so he melted down a cup to make it up. People have complained about the cup. He would like you to know that there are three of them, and that one is singing`,
];
const FOUND: ((b: string) => string)[] = [
  () => 'There were four this month, by the wool market, one of them with a bead tied to her wrist in case somebody should be sorry later. An old widow takes that one, and keeps the bead',
  () => 'The widows have a house behind the granaries. A girl there shows you round. She was left on the same steps herself, she says, and she shows you those as well',
  () => 'One of them has your nose, says the widow who does the feeding, and laughs till she has to sit down. She says that to everybody who pays',
];
ACTIONS.push({
  id: 'call_bishop', name: 'Call on the Bishop of Rome', category: 'religion',
  desc: 'He keeps the common chest of the brethren, and a list of everyone who is fed from it. Whoever wants something of him waits on the same bench.',
  visible: (s) => s.year >= 64 && !s.player.soldier && !isWard(s) && churchRank(s) !== 5 && (isChristian(s) || !!s.flags.heardGospel || !!s.flags.catechumen || christianStatus(s) >= 3 || !!s.flags.metChristian),
  blocked: (s) => (player(s).exiled || !s.player.inRome ? 'He is in Rome, and you are not.' : !bishopOfRome(s) ? 'There is no bishop. The clergy have not dared to meet and choose one.' : hunted(s) && !isChristian(s) && (rel(s).favour ?? 0) < 20 ? 'He is in hiding, and nobody will tell you where.' : null),
  arg: { kind: 'route', label: 'What do you want of him?', options: (s) => {
    const xn = isChristian(s), st = christianStatus(s);
    return [
      ...(xn ? [{ value: 'counsel', label: 'His counsel', detail: `Stress −8${withMerit(s, 1)}.`, disabled: wait(s, 'counsel') }] : [{ value: 'hear', label: 'To hear what they believe', detail: `Stress −2; ${s.flags.epiHeard ? '' : 'learning may grow; '}the Christians' regard +3.${s.flags.heardGospel ? '' : ' You could then ask to be taught.'}`, disabled: wait(s, 'hear') }]),
      ...(s.year >= 250 ? [{ value: 'ransom', label: `To put ${RANSOM.toLocaleString('en-US')} denarii in his chest, for captives over the frontier`, detail: `Two or three people come home. The Christians' regard +8${withMerit(s, 7)}; popularity +2.`, disabled: wait(s, 'ransom') ?? poor(s, RANSOM) }] : []),
      { value: 'children', label: `To pay for the children left out at night (${FOUNDLING.toLocaleString('en-US')} denarii)`, detail: `The widows bring them up. Stress −4; the Christians' regard +5${withMerit(s, 4)}.`, disabled: wait(s, 'children') ?? poor(s, FOUNDLING) },
      ...(xn && st >= 3 ? [{ value: 'word', label: 'A letter to the emperor for you', detail: `The Princeps' opinion +8; it uses up some of your credit (standing in the Church ${sgn(meritGain(s, -5))}).`, disabled: !reigningPrinceps(s) || s.princepsId === s.playerId ? 'There is no emperor to write to.' : !christianEmperor(s) ? 'The emperor does not read his letters.' : (s.flags.churchMerit ?? 0) < 20 ? 'He hardly knows you (standing in the Church 20).' : wait(s, 'word') }] : []),
      ...(xn && !s.flags.penitent && !churchRank(s) ? [{ value: 'penance', label: 'To be put among the penitents', detail: `Something is on your conscience. You tell it to the bishop, and take your place among the penitents, where everybody sees you. It can be done once in a life. Stress −25; dignitas −8${withMerit(s, 5)}. A man who has done it can never be ordained.` }] : []),
    ];
  } },
  run: (s, arg) => {
    const b = bishopOfRome(s)?.name ?? 'The bishop', k = arg ?? '';
    s.flags[`epi_${k}`] = absMonth(s);
    if (k === 'counsel') { const i = (s.flags.epiSaid = (s.flags.epiSaid ?? -1) + 1); return fx.join(COUNSEL[(i + s.year) % COUNSEL.length](b), fx.stress(s, -8), merit(s, 1)); }
    if (k === 'hear') { s.flags.heardGospel = 1; return fx.join(said(s, HEAR)(b), fx.stress(s, -2), s.flags.epiHeard ? '' : ((s.flags.epiHeard = 1), fx.improve(s, 'learning')), favour(s, 3)); }
    if (k === 'ransom') return fx.join(said(s, RANSOMED)(b), fx.money(s, -RANSOM), fx.popularity(s, 2), favour(s, 8), merit(s, 7));
    if (k === 'children') return fx.join(said(s, FOUND)(b), fx.money(s, -FOUNDLING), fx.stress(s, -4), favour(s, 5), merit(s, 4));
    if (k === 'word') { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, 8, 'the bishop of Rome wrote for you'); return fx.join(`${b} writes it himself, and it is short. The emperor is said to have read it out at dinner`, 'The Princeps\' opinion +8', merit(s, -5)); }
    if (k === 'penance') { s.flags.penitent = 1; s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} stood among the penitents.`); return fx.join(s.year < 313 ? 'You stand by the door for some weeks, in sackcloth, between a perjurer and a woman who will not say. People you have dined with look at the floor. When the time is up the bishop lays his hand on your head before them all, and brings you back to the table' : 'You stand at the back from the first Sunday of the fast, in sackcloth, between a perjurer and a woman who will not say. People you have dined with look at the floor. On the Thursday before Easter the bishop comes down the whole length of the church, and takes you by the hand', fx.stress(s, -25), fx.dignitas(s, -8), merit(s, 5)); }
    return 'Nothing happens.';
  },
});
