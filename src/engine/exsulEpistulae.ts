// The letters that reach an exile, or a man who has withdrawn from Rome (R555): each from somebody whom this save knows,
// each once, and with the news of this save in it: the consuls of the year, who has been elected, who has died, who was
// born, where there is war. The words are data/exsulEpistulae.ts.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { LAST_LETTERS, LETTERS, REPLIES, STUDY, type LetterT, type Writer } from '../data/exsulEpistulae';
import { condemned, condemner, recallFriends } from './exsilium';
import { exileTown } from './exsiliumState';
import { absMonth } from './courts';
import { imperialNames } from './factionNames';
import { OFFICES } from '../data/offices';
import { struckOnIdes } from './idesHand';
import { age, fullName, player, shortName } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const ORDER: Writer[] = ['wife', 'friend', 'child', 'steward', 'friend', 'wife', 'foe', 'child', 'steward'];
/** Which of them can write now, and who it is. */
export function writerOf(s: GameState, w: Writer): Person | undefined {
  const pc = player(s);
  if (w === 'wife') { const p = s.people[pc.spouseId ?? '']; return p?.alive && p.gender === 'f' ? p : undefined; }
  if (w === 'child') return pc.childrenIds.map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !p.exiled && age(s, p) >= 13 && p.id !== s.playerId).sort((a, b) => age(s, b) - age(s, a))[0];
  if (w === 'friend') return recallFriends(s)[0];
  if (w === 'foe') return condemned(s) ? condemner(s) : undefined;
  return undefined;
}
/** The first of a child's letters is a lesson: set by a master, in Greek, for a boy or a girl still at home. */
const SCHOOL_ENDS = 17;
const read = (s: GameState): string[] => (s.sflags.epistLecta ?? '').split(',').filter(Boolean);
const tokens = (s: GameState): string[] => (s.sflags.epistNova ?? '').split(',').filter(Boolean);
const child = (p: Person): string => (p.gender === 'f' ? 'daughter' : 'son');

/** The news since the last letter, as `[key, words]`: the house first, then Rome. */
export function newsOf(s: GameState): [string, string][] {
  const out: [string, string][] = [], pc = player(s), mine = new Set(pc.childrenIds);
  const add = (k: string, t: string) => out.push([k, t]);
  for (const id of pc.childrenIds) {
    const p = s.people[id];
    if (!p?.alive) continue;
    const sp = s.people[p.spouseId ?? ''];
    if (sp?.alive) add(`w${id}`, `Your ${child(p)} ${shortName(p)} is married, to ${fullName(sp)}.`);
    const o = [...p.offices].reverse().find((x) => OFFICES[x.office] && s.year - x.year <= 1 && x.year <= s.year);
    if (o) add(`o${id}${o.office}`, `Your son ${shortName(p)} has been elected ${OFFICES[o.office].name.toLowerCase()}.`);
    for (const g of p.childrenIds) { const b = s.people[g]; if (b?.alive && s.year - b.birthYear <= 1 && !mine.has(g)) add(`b${g}`, `Your ${child(p)} ${shortName(p)} has a ${b.gender === 'f' ? 'girl' : 'boy'}, and ${b.gender === 'f' ? 'she' : 'he'} is called ${shortName(b)}.`); }
  }
  for (const w of s.world.wars) add(`g${w.hist ?? w.id}`, `There is war with ${w.name}.`);
  const cs = (s.magistrates.consul ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p);
  if (cs.length === 2) add(`c${s.year}`, `The consuls are ${fullName(cs[0])} and ${fullName(cs[1])}.`);
  const dead = Object.values(s.people).filter((p) => !p.alive && p.senator && p.familyId !== s.playerFamilyId && p.deathYear !== undefined && s.year - p.deathYear <= 1 && Math.abs(p.opinion) >= 15)
    .sort((a, b) => Math.abs(b.opinion) - Math.abs(a.opinion));
  // what he did himself, or saw, is no news to him, and nobody who writes to him pretends that it is (R570)
  for (const [i, p] of dead.entries()) if (!(p.hist === 'caesar' && struckOnIdes(s)) && !(s.flags.exsExileAt !== undefined && p.deathYear! < Math.floor(s.flags.exsExileAt / 12))) add(`d${p.id}`, `${shortName(p)} is dead${p.opinion >= 15 ? [', who used to ask after you', ', and had left word that you should be told', '. He had one of your books, and it has been sent back', '; there was a place kept for you behind the bier'][(s.stats.monthsPlayed + i) & 3] : [', who never forgave you', ', and it is said that he spoke of you at the end, and not well'][(s.stats.monthsPlayed + i) & 1]}.`);
  return out;
}
const HEADS = ['Under the letter, on a sheet by itself, is the news.', 'There is news on the back.', 'The news is in the other hand, the clerk\'s.', 'At the end, very small, since there was no more room, comes the news.', 'Then there is the news.'];
const CARRIERS = [
  (t: string) => `The boat has brought you one letter, and some oil that you had not ordered. It is from ${t}.`,
  (t: string) => `A soldier going to his legion has had this inside his shirt since Brundisium. It is from ${t}.`,
  (t: string) => `It is from ${t}. The seal has been lifted, and put back by somebody who took trouble over it.`,
  (t: string) => `It has been to two other towns first. It is from ${t}, and it is four months old.`,
  (t: string) => `You know the hand on the outside before the man has got it out of his bag. It is from ${t}.`,
  (t: string) => `A man you have never seen puts it into your hand at the gate, and will not take anything for it. It is from ${t}.`,
  (t: string) => `You find it under the bread. It had come in the morning, and nobody had liked to wake you. It is from ${t}.`,
];
const called = (w: Writer, p?: Person): string => (w === 'wife' ? `your wife, ${shortName(p!)}` : w === 'child' ? `your ${child(p!)}, ${shortName(p!)}` : w === 'foe' ? `${shortName(p!)}, who had you condemned` : w === 'friend' ? shortName(p!) : 'the freedman who keeps your house');

/** The next letter: who writes, which of his letters it is, and the news. No dice. */
export function letterCtx(s: GameState): Ctx {
  const done = read(s), n = done.length;
  const can = (w: Writer): number => (w !== 'steward' && !writerOf(s, w) ? -1 : LETTERS[w].findIndex((_x, i) => !done.includes(`${w}${i}`) && !(w === 'friend' && i === 0 && absMonth(s) - (s.flags.exsExileAt ?? -1e6) < 24) && !(w === 'child' && i === 0 && age(s, writerOf(s, w)!) >= SCHOOL_ENDS)));
  const w = ORDER.map((_x, i) => ORDER[(n + i) % ORDER.length]).find((x) => can(x) >= 0) ?? ORDER.map((_x, i) => ORDER[(n + i) % ORDER.length]).find((x) => x === 'steward' || writerOf(s, x))!;
  const i = can(w), p = w === 'steward' ? undefined : writerOf(s, w), had = tokens(s), first = s.sflags.epistNova === undefined;
  // on the day he left he knew who was married to whom, and where there was war
  const news = newsOf(s), fresh = news.filter(([k]) => !had.includes(k) && !(first && /^[wg]/.test(k))).slice(0, 4);
  s.sflags.epistNova = [...had, ...(first ? news.filter(([k]) => /^[wg]/.test(k)) : []).map(([k]) => k), ...fresh.map(([k]) => k)].slice(-60).join(',');
  s.sflags.epistLecta = [...done, `${w}${i < 0 ? `z${n}` : i}`].join(',');
  return { w, i, n, from: called(w, p), news: fresh.map(([, t]) => t).join(' '), f: p?.gender === 'f' ? 1 : 0 };
}
const letterT = (s: GameState, c: Ctx): LetterT => ({ w: String(c.from), me: player(s).praenomen, f: !!Number(c.f), town: exileTown(s) ?? '', exile: condemned(s) });
function letterText(s: GameState, c: Ctx): string {
  const w = (c.w as Writer) ?? 'steward', i = Number(c.i ?? 0), n = Number(c.n ?? 0), t = letterT(s, c);
  const body = i >= 0 && LETTERS[w][i] ? LETTERS[w][i](t) : LAST_LETTERS[w](t);
  const left = s.flags.exileUntil !== undefined ? Math.max(0, s.flags.exileUntil - s.year) : 0;
  return [`${CARRIERS[n % CARRIERS.length](String(c.from ?? 'the freedman who keeps your house'))}`, body,
    [c.news ? `${HEADS[n % HEADS.length]} ${c.news}` : 'There is no news in it. You turn it over, to be sure.', left && condemned(s) ? `Your exile has ${left} year${left === 1 ? '' : 's'} left to run.` : ''].filter(Boolean).join(' ')].join('\n\n');
}

const was = EVENTS.exile_letters, asked = was.options[1];
/** How a motion for his recall went, one after another: carried, or lost; and the same under the emperors. */
const MOTION = {
  won: ['The bill passes the Plebeian Council, on a wet day, with not many there', 'It is carried by three tribes. Your friend had gone round to each of them with a ham', 'Nobody speaks against it. That is the thing you go back to, afterwards: that nobody troubled to', 'It is put in at the end of a bill about drains, and goes through with the drains'],
  lost: ['Your enemies talk the bill out. One of them spoke until dark, about his grandfather', 'A tribune forbids it. He gives no reason, and he is not asked for one', 'Thunder was heard on the left, by one man, and the assembly was sent home', 'It comes to a vote, and it is lost, by so little that you would rather have been told that it was much', 'It was put off till after the games, and after the games there was a war', 'The herald got your name wrong, and there was some laughter, and it never got over it'],
  wonC: ['Caesar\'s answer comes by the imperial post: he does not say yes, but he takes something off', 'It comes back with one word in the margin, in red, and the word is a kind one', 'He had been reading petitions since dawn, says your friend, and yours was the only short one'],
  lostC: ['Your petition lies unanswered on Caesar\'s desk, under a dish', 'It comes back with the seal unbroken. Somebody has noted on it the day on which it was not read', 'He read it, says your friend, right to the end, and then he asked what there was for dinner', 'You are told that it has been put with the others of its kind, and that there is a room for them', 'You have an answer. It thanks you for your good wishes, and there had been no good wishes in it'],
};
const recall: EventDef['options'][number] = {
  ...asked,
  effect: (s, c) => {
    const n = s.flags.epistRogatio ?? 0, t0 = s.flags.exileUntil, out = asked.effect(s, c), won = s.flags.exileUntil !== t0, imp = imperialNames(s);
    s.flags.epistRogatio = n + 1;
    const l = MOTION[`${won ? 'won' : 'lost'}${imp ? 'C' : ''}` as keyof typeof MOTION];
    return [won ? `${l[n % l.length]}: a year off your exile` : l[n % l.length], out.slice(out.indexOf('Influence −15'))].join('. ');
  },
};
Object.assign(EVENTS, {
  exile_letters: {
    ...was, title: (_s, c) => (c.w === 'foe' ? 'From the Man Who Did It' : c.w === 'steward' ? 'From the House' : 'A Letter from Rome'),
    ctx: letterCtx, text: letterText,
    options: [
      { label: 'Write back.', labelFn: (_s, c) => ({ wife: 'Write back to her.', child: 'Write back, by the same man.', friend: 'Write back to him, and to the others.', foe: 'Answer him.', steward: 'Send him his orders.' })[(c.w as Writer) ?? 'steward'], hint: () => 'Influence +3, stress −4',
        effect: (s, c) => { const l = REPLIES[(c.w as Writer) ?? 'steward']; const k = read(s).filter((x) => x.startsWith(String(c.w ?? 'steward'))).length - 1; return fx.join(l[Math.max(0, k) % l.length], fx.influence(s, 3), fx.stress(s, -4)); } },
      recall,
      { label: 'Put it with the others, and read the philosophers.', hint: () => '+1 Learning (or the chance of it), stress −6',
        effect: (s) => { const k = s.flags.epistStudia ?? 0; s.flags.epistStudia = k + 1; return fx.join(STUDY[k % STUDY.length], fx.improve(s, 'learning'), fx.stress(s, -6)); } },
    ],
  },
} satisfies Record<string, EventDef>);
