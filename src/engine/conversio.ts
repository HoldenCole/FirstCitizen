// The faith in a man's own house (R863): who of yours is baptised, who is being taught, and what you can do about it either way.
// A creed is kept only where it is known (Person.creed); nobody's is guessed. The Christian side: speak of the faith, stand
// sponsor at Easter, open the dining room to the brethren, send priests to the provinces. The other side: go with your wife to
// see what it is, or bring one of yours back to the gods. And in a persecution somebody's name is on the list.
// Sources: Paul to the Corinthians 1.7.12–16 (the unbelieving husband); Acts of Paul and Thecla; Passion of Perpetua 3–6 (the
// father who begs); Tertullian, To His Wife 2.4 (the wife who gets up at night); Minucius Felix, Octavius 9 (what was said of
// them); Romans 16.5 and Justin's Acts 3 (the house where they meet); Augustine, Confessions 9.8–13 (Monica);
// Gregory of Tours, Histories 1.30 (seven bishops sent to Gaul under Decius); Prosper, Chronicle 431 (Palladius).
import type { GameState, Person } from './types';
import { PROVINCES } from '../data/world';
import { ACTIONS } from './actions';
import { churchRank } from './christianEmpire';
import { absMonth } from './courts';
import * as fx from './effects';
import { EVENTS, type EventDef } from './events';
import { favour } from './faith';
import { REGION, christianStatus, hunted, merit, meritNote, regionalShare, shareText, withMerit } from './faithState';
import { killPerson } from './family';
import { childrenNow, friendsNow, isFriend, motherNow, wifeNow } from './intima';
import { isChristian, rel } from './religionState';
import { chance, clamp, pick, rand } from './rng';
import { addOpinion, age, fullName, log, player, shortName, stat, yearLabel } from './util';
import { isWard } from './childState';

const pct = (n: number): string => `${Math.round(n * 100)}%`;
const he = (p: Person): string => (p.gender === 'f' ? 'she' : 'he');
const him = (p: Person): string => (p.gender === 'f' ? 'her' : 'him');
const his = (p: Person): string => (p.gender === 'f' ? 'her' : 'his');
const He = (p: Person): string => (p.gender === 'f' ? 'She' : 'He');
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** The people near him who are old enough to have a mind of their own about it. */
const mine = (s: GameState): Person[] => [wifeNow(s), motherNow(s), ...childrenNow(s).filter((k) => age(s, k) >= 7), ...friendsNow(s)].filter((p): p is Person => !!p && p.alive && !p.exiled);
const tie = (s: GameState, p: Person): string => (wifeNow(s)?.id === p.id ? 'your wife' : player(s).motherId === p.id ? 'your mother' : player(s).childrenIds.includes(p.id) ? (p.gender === 'f' ? 'your daughter' : 'your son') : isFriend(s, p) ? 'your friend' : 'of your house');
/** Those near him who are known to be of the faith. */
export const faithfulNear = (s: GameState): Person[] => [...mine(s), ...childrenNow(s).filter((k) => age(s, k) < 7)].filter((p) => p.creed);
/** The line on a person's own page. */
export const creedLine = (s: GameState, p: Person): string | undefined => (p.id === s.playerId || !p.alive ? undefined : p.creed === 'christ' ? 'A Christian' : p.creed === 'hearer' ? 'Being taught by the Christians, to be baptised at Easter' : undefined);

// ————————————————— Speaking of it —————————————————
const PAGAN_PRIEST = ['pontifex', 'augur', 'xvvir', 'epulo'];
/** What the chance is that one of yours will hear you: how fond they are, how well you speak, what they are, and what the law makes of it. */
export function speakOdds(s: GameState, p: Person): number {
  const st = christianStatus(s), kid = age(s, p) < 16;
  return clamp(0.22 + clamp(p.opinion, -50, 100) / 260 + stat(player(s), 'oratory') * 0.012 + (kid ? 0.2 : 0) + (st >= 3 ? 0.15 : st === 0 ? -0.1 : 0) + rel(s).christians / 400
    - (p.traits.includes('pious') ? 0.12 : 0) - (p.traits.includes('cynical') ? 0.08 : 0) - (p.traits.some((t) => PAGAN_PRIEST.includes(t)) ? 0.25 : 0) - (s.flags[`oldGods_${p.id}`] ? 0.15 : 0), 0.05, 0.85);
}
/** …and to bring one of them back. It is harder: they have been told that somebody would try. */
export function recallOdds(s: GameState, p: Person): number {
  const st = christianStatus(s);
  return clamp(0.16 + clamp(p.opinion, -50, 100) / 300 + stat(player(s), 'oratory') * 0.01 + (p.creed === 'hearer' ? 0.15 : 0) + (age(s, p) < 16 ? 0.15 : 0) + (st === 0 ? 0.12 : st >= 3 ? -0.12 : 0), 0.04, 0.75);
}
const AGAIN = 12;
const wait = (s: GameState, p: Person): string | undefined => { const n = AGAIN - (absMonth(s) - (s.flags[`creed_${p.id}`] ?? -1e6)); return n > 0 ? `You have spoken of it. Give ${him(p)} time: ${n} month${n > 1 ? 's' : ''}.` : undefined; };
const unbaptised = (s: GameState): Person[] => mine(s).filter((p) => !p.creed);
const believers = (s: GameState): Person[] => mine(s).filter((p) => p.creed);
const open = (s: GameState): boolean => s.year >= 50 && !isWard(s) && !s.player.soldier;
const near = (s: GameState): string | null => (player(s).exiled || !s.player.inRome ? 'You are far from home.' : null);
const optsOf = (s: GameState, list: Person[], detail: (p: Person) => string, why: (p: Person) => string | undefined = () => undefined) => list.map((p) => ({ value: p.id, label: shortName(p), detail: `${cap(tie(s, p))}. ${detail(p)}`, disabled: why(p) }));

const HEARD: ((p: Person) => string)[] = [
  (p) => `${He(p)} listens to the end, and asks one question, and it is the one that you once asked yourself. A week later ${he(p)} comes with you`,
  (p) => `${He(p)} says that ${he(p)} has known for months, from the way you say good night. ${He(p)} would like to come and see`,
  (p) => `It is not what you say. It is that you came home, ${he(p)} tells you, the night after the quarrel, and asked ${him(p)} to forgive you, in front of the cook`,
  (p) => `${He(p)} wants to know whether the slaves really drink out of the same cup. When you say yes ${he(p)} is quiet for a long time. Then ${he(p)} asks what day it is`,
];
const DEAF: ((p: Person) => string)[] = [
  (p) => `"And what am I to say to the ancestors?" ${he(p)} asks, and looks along the wall at them. You do not have it ready`,
  (p) => `${He(p)} has heard that there is a baby in it somewhere, covered in flour. You say that there is not. "They would say that," says ${shortName(p)}`,
  (p) => `${He(p)} is kind about it. Everyone should have something, ${he(p)} says, and asks you to pass the olives`,
  (p) => `${He(p)} hears you out. Gods are not nailed up like slaves, ${he(p)} says. ${He(p)} is sorry, but ${he(p)} cannot get past it`,
];
const BACK: ((p: Person) => string)[] = [
  (p) => `You talk about ${his(p)} grandfather, and the lamp that he used to light. You do not say a word against the brethren. On the Kalends the lamp is lit, and it was not you who did it`,
  (p) => `${He(p)} has been unhappy with them for some time, it turns out. There was something about a seat. ${He(p)} is glad to be asked`,
];
const FIRM: ((p: Person) => string)[] = [
  (p) => `"I would do anything else that you asked," ${he(p)} says, and you see that it is true`,
  (p) => `${He(p)} says that ${he(p)} prays for you. ${He(p)} says it as one says that dinner is ready, and you find that you cannot be angry about it until the next day`,
];
const SAME_ROOM: ((p: Person) => string)[] = [
  (p) => `The same people are in the same places. Somebody has kept one for you, next to ${shortName(p)}`,
  (p) => `It rains, and it comes through the roof on to the reader, who moves the book and not himself. ${shortName(p)} is trying not to laugh, and so are you`,
  (p) => `There is a basket for the widows, and you put something in it without thinking. ${shortName(p)} has seen, and says nothing about it until the two of you are home, and then only good night`,
  (p) => `The sermon is long. A child goes to sleep against your arm, and it is not anybody's that you know. ${shortName(p)} says afterwards that they all do that`,
];
const HOUSED = [
  'The couches go into the stable, and there is a table where the couches were. On the first Sunday the baker\'s slave sits down next to your steward, who has twice had him beaten. Neither of them knows where to look. Then somebody starts the psalm',
  'They come by twos and threes before it is light, and leave their shoes in a row by the fountain. You had not thought about shoes. Some of them have clearly walked a long way, and one of the pairs is only cloth',
  'An old woman asks which was your place, when it was a dining room. You show her. She sits down in it, for the light, she says, and she has it every Sunday until she dies',
];
const pickLine = <T,>(s: GameState, list: T[]): T => { const i = (s.flags.creedSaid = (s.flags.creedSaid ?? Math.floor(rand(s) * 4)) + 1); return list[i % list.length]; };

ACTIONS.push(
  {
    id: 'speak_faith', name: 'Speak of the Faith to One of Yours', category: 'religion',
    desc: 'Your wife, your mother, a child of seven or more, a sworn friend. Whoever hears you is taught through the winter, and goes down into the water at Easter.',
    visible: (s) => open(s) && isChristian(s) && unbaptised(s).length > 0, blocked: near,
    odds: (s, arg) => { const p = s.people[String(arg)]; return p ? speakOdds(s, p) : undefined; },
    arg: { kind: 'person', label: 'To whom?', options: (s) => optsOf(s, unbaptised(s), (p) => `${pct(speakOdds(s, p))}: ${he(p)} asks to be taught (${[meritNote(s, 4), 'opinion +4'].filter(Boolean).join('; ')}). If not, opinion −3${hunted(s) && isFriend(s, p) ? '; and in a persecution, 5% that it gets about' : ''}.`, (p) => wait(s, p)) },
    run: (s, arg) => {
      const p = s.people[String(arg)];
      if (!p) return 'Nobody hears you.';
      s.flags[`creed_${p.id}`] = absMonth(s);
      if (chance(s, speakOdds(s, p))) { p.creed = 'hearer'; delete s.flags[`oldGods_${p.id}`]; addOpinion(p, 4, 'You spoke to me of the faith'); return fx.join(pickLine(s, HEARD)(p), `${his(p)} opinion +4`, merit(s, 4), `${shortName(p)} will be baptised at Easter`); }
      addOpinion(p, -3, 'You would not leave my gods alone');
      const told = hunted(s) && isFriend(s, p) && rand(s) < 0.05;
      if (told) s.pending.push({ eventId: 'christian_denounced', ctx: {} });
      return fx.join(pickLine(s, DEAF)(p), `${his(p)} opinion −3`, told ? 'And somebody at the next table was listening' : '');
    },
  },
  {
    id: 'go_with_them', name: 'Go With One of Yours to the Brethren', category: 'religion',
    desc: 'It is before dawn, on the day of the Sun, in somebody\'s dining room. They will ask you to leave when the sermon is over: the rest is not for strangers.',
    descNow: (s) => `It is before dawn, on the day of the Sun, in ${christianStatus(s) >= 3 ? 'the basilica' : 'somebody\'s dining room'}. They will ask you to leave when the sermon is over: the rest is not for strangers.`,
    visible: (s) => open(s) && !isChristian(s) && !s.flags.catechumen && believers(s).length > 0, blocked: near,
    arg: { kind: 'person', label: 'With whom?', options: (s) => optsOf(s, believers(s), () => `Opinion +8; stress −3; the Christians' regard +4.${s.flags.heardGospel ? '' : ' You could then ask to be taught.'}${hunted(s) ? ' In a persecution, 5% that you are seen.' : ''}`, (p) => { const n = 6 - (absMonth(s) - (s.flags.wentWith ?? -1e6)); return n > 0 ? `You have been with one of them lately. ${n} month${n > 1 ? 's' : ''}.` : p.creed ? undefined : 'Not one of them.'; }) },
    run: (s, arg) => {
      const p = s.people[String(arg)];
      if (!p) return 'Nobody goes.';
      s.flags.wentWith = absMonth(s);
      const first = !s.flags.heardGospel;
      s.flags.heardGospel = 1;
      addOpinion(p, 8, 'You came with me to the brethren');
      const seen = hunted(s) && rand(s) < 0.05;
      if (seen) s.pending.push({ eventId: 'court_suspicion', ctx: {} });
      return fx.join(first ? `They sing, not very well. A man reads out a letter that is addressed to Romans, and the porter of the house next to yours explains it. ${shortName(p)} does not look at you once, and you can see what it costs ${him(p)}` : pickLine(s, SAME_ROOM)(p), `${his(p)} opinion +8`, fx.stress(s, -3), favour(s, 4), seen ? 'There was a man across the street, not doing anything' : '');
    },
  },
  {
    id: 'recall_kin', name: 'Bring One of Yours Back to the Gods', category: 'religion',
    desc: 'One of yours has gone over to the Christians. You can talk about it, once a year, and it may even help.',
    visible: (s) => open(s) && !isChristian(s) && believers(s).length > 0, blocked: near,
    odds: (s, arg) => { const p = s.people[String(arg)]; return p ? recallOdds(s, p) : undefined; },
    arg: { kind: 'person', label: 'Whom?', options: (s) => optsOf(s, believers(s), (p) => `${pct(recallOdds(s, p))}: ${he(p)} leaves them (your pietas +4; the Christians' regard −5; ${his(p)} opinion −5). If not, opinion −8.`, (p) => wait(s, p)) },
    run: (s, arg) => {
      const p = s.people[String(arg)];
      if (!p) return 'Nobody hears you.';
      s.flags[`creed_${p.id}`] = absMonth(s);
      if (chance(s, recallOdds(s, p))) {
        delete p.creed; s.flags[`oldGods_${p.id}`] = 1; addOpinion(p, -5, 'You talked me out of it');
        const r = rel(s); r.pietas = clamp(r.pietas + 4, 0, 100);
        return fx.join(pickLine(s, BACK)(p), 'pietas +4', favour(s, -5), `${his(p)} opinion −5`);
      }
      addOpinion(p, -8, 'You wanted me to deny my faith');
      return fx.join(pickLine(s, FIRM)(p), `${his(p)} opinion −8`);
    },
  },
  {
    id: 'house_church', name: 'Open Your House to the Brethren', category: 'religion',
    desc: 'They have no building of their own, or not enough of them. Your dining room holds fifty if the couches go out.',
    visible: (s) => open(s) && isChristian(s) && s.year < 380 && !s.flags.houseChurch && s.princepsId !== s.playerId, blocked: (s) => near(s) ?? (s.player.money < HOUSE ? `You need ${HOUSE.toLocaleString('en-US')} denarii.` : null),
    cost: () => HOUSE,
    gain: (s) => `The Christians' regard +12${withMerit(s, 8)}; clients +4; then standing +1 every three months${christianStatus(s) < 2 ? '. An informer is half as likely again to find you' : ''}`,
    run: (s) => { s.flags.houseChurch = absMonth(s); s.player.houseHistory.push(`${yearLabel(s.year)}: the brethren began to meet in the house of ${shortName(player(s))}.`); return fx.join(HOUSED[s.player.generation % HOUSED.length], fx.money(s, -HOUSE), favour(s, 12), fx.clients(s, 4), merit(s, 8)); },
  },
  {
    id: 'send_mission', name: 'Send Priests to a Province', category: 'religion',
    desc: 'As a bishop you may lay hands on a man and send him where there are few or none of the faith. It takes a mule, a book, and somebody who does not mind.',
    visible: (s) => open(s) && churchRank(s) >= 4, blocked: (s) => (absMonth(s) - (s.flags.missionAt ?? -1e6) < 12 ? 'You sent men out within the year.' : s.player.money < MISSION ? `You need ${MISSION.toLocaleString('en-US')} denarii.` : null),
    cost: () => MISSION,
    arg: { kind: 'route', label: 'Where?', options: (s) => Object.keys(REGION).filter((k) => PROVINCES[k] && k !== 'italia' && regionalShare(s, k) < 60).sort((a, b) => regionalShare(s, a) - regionalShare(s, b)).map((k) => ({ value: k, label: PROVINCES[k].name, detail: `About ${shareText(regionalShare(s, k))} Christian now. ${pct(missionOdds(s, k))}: a church takes root (its share +${ROOT} points${withMerit(s, 8)}). If not, standing +2.`, disabled: (rel(s).missions?.[k] ?? 0) >= 3 ? 'There are bishops enough there now.' : undefined })) },
    odds: (s, arg) => (arg ? missionOdds(s, arg) : undefined),
    run: (s, arg) => {
      const k = arg ?? '';
      if (!PROVINCES[k]) return 'Nobody goes.';
      s.flags.missionAt = absMonth(s);
      const name = PROVINCES[k].name, out = fx.money(s, -MISSION);
      if (!chance(s, missionOdds(s, k))) return fx.join(pick(s, [`They come back from ${name} in the autumn, thinner. Nobody hurt them, they say. Nobody did anything at all`, `Word comes from ${name} by a wine merchant. They were heard politely for a month, and then it was the harvest`, `The letters from ${name} stop in the spring. A sailor thinks that he has seen one of them, keeping bees`]), out, merit(s, 2));
      const m = (rel(s).missions ??= {}); m[k] = (m[k] ?? 0) + 1;
      s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} sent out the men who planted a church in ${name}.`);
      return fx.join(pick(s, [`There is a letter from ${name} in bad Latin. They have a room over a tannery, and forty people, and could you send another book`, `In ${name} they had begun with the women at the washing place. The headman's mother was one of them, and that was that`]), out, merit(s, 8), `${name}: +${ROOT} points of its people`);
    },
  },
);
const HOUSE = 2_000, MISSION = 4_000, ROOT = 2;
const missionOdds = (s: GameState, k: string): number => clamp(0.35 + stat(player(s), 'oratory') * 0.01 + (christianStatus(s) - 1) * 0.08 + (rel(s).missions?.[k] ?? 0) * 0.08, 0.2, 0.8);

// ————————————————— The months —————————————————
/** Easter: the brethren's year turns on it, and the head of the house stands by whoever goes down into the water. */
function easter(s: GameState): void {
  const xn = isChristian(s), out: Person[] = [];
  for (const p of [...mine(s), ...childrenNow(s)]) {
    if (out.includes(p)) continue;
    const child = xn && !p.creed && age(s, p) < 7 && player(s).childrenIds.includes(p.id);
    if (p.creed === 'hearer' || child) { p.creed = 'christ'; out.push(p); }
  }
  if (!out.length) return;
  const names = out.map(shortName), who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  const m = xn ? merit(s, Math.min(12, 4 * out.length)) : '';
  log(s, `At the Easter vigil ${who} ${out.length > 1 ? 'are' : 'is'} baptised${xn ? ', and you stand by the water with a dry cloak over your arm' : '. You are told of it afterwards'}.${m ? ` ${m}.` : ''}`, 'family');
  for (const p of out) if (age(s, p) >= 16) s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(p)} was baptised.`);
}
export function conversioMonthly(s: GameState): void {
  if (s.gameOver || s.year < 50) return;
  if (s.month === 3) easter(s);
  if (s.flags.houseChurch && isChristian(s)) {
    if (christianStatus(s) >= 4) { delete s.flags.houseChurch; log(s, 'The brethren have a basilica of their own now, with a mosaic. Your dining room is yours again, and it seems too big.', 'family'); }
    else if ((absMonth(s) - s.flags.houseChurch) % 3 === 0) merit(s, 1);
  } else if (s.flags.houseChurch) delete s.flags.houseChurch;
  // a name on the list
  if (!hunted(s) || isWard(s) || s.player.soldier || s.princepsId === s.playerId || s.pending.length > 1 || player(s).exiled || !s.player.inRome) return;
  const list = mine(s).filter((p) => p.creed && age(s, p) >= 16 && !s.flags[`taken_${p.id}`] && p.id !== s.princepsId);
  if (!list.length || !chance(s, 0.02)) return;
  const p = pick(s, list);
  s.flags[`taken_${p.id}`] = 1;
  s.pending.push({ eventId: 'kin_taken', ctx: { pid: p.id } });
}

// ————————————————— One of yours before the prefect —————————————————
const BRIBE = 4_000;
const P = (s: GameState, c: Record<string, string | number>): Person => s.people[String(c.pid)];
const begOdds = (p: Person): number => clamp(0.3 + clamp(p.opinion, 0, 100) / 400 + (p.creed === 'hearer' ? 0.2 : 0) - (p.traits.includes('pious') || p.traits.includes('brave') ? 0.1 : 0), 0.15, 0.7);
const pleadOdds = (s: GameState): number => clamp(fx.checkChance(s, 'oratory', 12) + (player(s).senator ? 0.08 : 0), 0.1, 0.85);
function condemned(s: GameState, p: Person): string {
  const line = p.gender === 'f' ? 'She goes out with the others in the morning. She has done her hair' : 'He goes out with the others in the morning, and he is the one who starts the singing';
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(p)} died for the name of Christ.`);
  killPerson(s, p, ', put to death as a Christian', true);
  s.flags.martyrKin = s.year;
  return line;
}
const EV: Record<string, EventDef> = {
  kin_taken: {
    id: 'kin_taken', image: '⛓', title: (s, c) => `They Have Taken ${shortName(P(s, c))}`,
    valid: (s, c) => { const p = P(s, c); return !!p?.alive && !!p.creed && hunted(s); },
    text: (s, c) => { const p = P(s, c), d = age(s, p) < 25; return `A boy brings the news at a run. ${shortName(p)}, ${tie(s, p)}, was at a house by the river when the police came to it, and gave ${his(p)} name when they asked. ${He(p)} need not have done that. The prefect hears them tomorrow. There is a brazier beside his chair, and a box of incense, and it takes about as long as salting an egg.\n\n${d ? `${He(p)} is ${age(s, p)}. ` : ''}The jailer will let you in for the price of his dinner.`; },
    options: [
      { label: 'Buy a paper from the prefect\'s clerk.', hint: (s, c) => `−${BRIBE.toLocaleString('en-US')} denarii; 75%: ${he(P(s, c))} is let out (${his(P(s, c))} opinion −4: ${he(P(s, c))} did not ask you to). Otherwise ${he(P(s, c))} is condemned, and dies`, blocked: (s) => (s.player.money < BRIBE ? `You need ${BRIBE.toLocaleString('en-US')} denarii.` : null),
        effect: (s, c) => { const p = P(s, c), out = fx.money(s, -BRIBE); if (chance(s, 0.75)) { addOpinion(p, -4, 'You bought me out with a lie'); return fx.join(`There is a paper to say that ${shortName(p)} has always sacrificed. ${He(p)} reads it in the street. ${He(p)} does not tear it up, because it would be the end of the clerk`, out, `${his(p)} opinion −4`); } return fx.join('The clerk takes the money. The prefect has a new clerk by the morning', out, condemned(s, p), fx.stress(s, 20)); } },
      { label: 'Speak for them before the prefect.', labelFn: (s, c) => `Speak for ${him(P(s, c))} before the prefect.`, hint: (s, c) => `${pct(pleadOdds(s))}: ${he(P(s, c))} is sent home (${his(P(s, c))} opinion +15; dignitas +4). Otherwise ${he(P(s, c))} is condemned, and dies. Stress +5 either way`,
        effect: (s, c) => { const p = P(s, c), out = fx.stress(s, 5); if (chance(s, pleadOdds(s))) { addOpinion(p, 15, 'You stood up for me before the prefect'); return fx.join(`You say nothing about gods. You talk about ${his(p)} family, and the harm that it would do, and what people are saying in the baths. The prefect has a daughter. "Take ${him(p)} home," he says, "and keep ${him(p)} there"`, out, `${his(p)} opinion +15`, fx.dignitas(s, 4)); } return fx.join('The prefect lets you finish. He is a just man, he says, and there is a law', out, condemned(s, p), fx.stress(s, 15)); } },
      { label: 'Go down to the prison, and beg.', hint: (s, c) => `${pct(begOdds(P(s, c)))}: ${he(P(s, c))} burns the incense for your sake, and is let go, and leaves the brethren (${his(P(s, c))} opinion −12; stress +8). Otherwise ${he(P(s, c))} is condemned, and dies`,
        effect: (s, c) => { const p = P(s, c); if (chance(s, begOdds(p))) { delete p.creed; s.flags[`oldGods_${p.id}`] = 1; addOpinion(p, -12, 'You begged me to deny it, and I did'); return fx.join(`You kneel to ${him(p)}. You have never knelt to anybody. In the morning ${he(p)} drops a pinch on the coals without looking at it, and walks home in front of you, and shuts the door of ${his(p)} room`, `${his(p)} opinion −12`, fx.stress(s, 8), isChristian(s) ? merit(s, -8) : ''); } return fx.join(`${He(p)} shows you a water jar in the corner. "Can you call it by any other name than what it is?" ${he(p)} asks. "Well, nor can I." ${He(p)} is sorriest about you`, condemned(s, p), fx.stress(s, 18)); } },
      { label: 'Tell them that you are proud, and stay until they shut the door.', labelFn: (s, c) => (isChristian(s) ? `Tell ${him(P(s, c))} that you are proud, and stay until they shut the door.` : `Let ${him(P(s, c))} do what ${he(P(s, c))} has to.`), hint: (s, c) => `${cap(he(P(s, c)))} is condemned, and dies. ${isChristian(s) ? `${cap(meritNote(s, 12))}; the` : 'The'} Christians' regard +10; stress +20`,
        effect: (s, c) => { const p = P(s, c); return fx.join(`You sit in the dark with your backs to the wall and talk about the house, and a dog that you both remember. ${condemned(s, p)}`, merit(s, 12), favour(s, 10), fx.stress(s, 20)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
/** For the page of the gods: each of them, who they are to him, and how far along. */
export const nearFaith = (s: GameState): { p: Person; what: string; line: string }[] => faithfulNear(s).map((p) => ({ p, what: tie(s, p), line: p.creed === 'christ' ? 'baptised' : 'being taught' }));
