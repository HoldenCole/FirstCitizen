// What a person is like, and what he remembers of you (R534). A trait used to be a word on a card; here it decides how
// long he keeps a grudge or a kindness, how he speaks to you, and what he wants next. Nothing new is rolled: his nature
// is read from his traits (a man with no telling trait has a fixed nature of his own, from his id), and his memories are
// the reasons already kept with his opinion (util.ts opMods), the great ones written down with their year before they fade.
import { hourOf } from './horaMagni';
import { TONGUES } from '../data/tongues';
import type { GameState, OpinionMod, Person } from './types';
import { OFFICES } from '../data/offices';
import { magnusSays } from './magnusState';

export type Nature = 'hot' | 'sly' | 'greedy' | 'driven' | 'upright' | 'warm' | 'cool' | 'timid' | 'bold' | 'learned' | 'proud' | 'easy';
const FROM_TRAIT: [string, Nature][] = [
  ['wrathful', 'hot'], ['deceitful', 'sly'], ['greedy', 'greedy'], ['ambitious', 'driven'], ['generous', 'warm'], ['honest', 'upright'],
  ['craven', 'timid'], ['brave', 'bold'], ['scholarly', 'learned'], ['charismatic', 'warm'], ['calm', 'cool'], ['shrewd', 'sly'],
  ['cynical', 'cool'], ['pious', 'upright'], ['content', 'easy'], ['lazy', 'easy'], ['diligent', 'upright'],
];
/** The side of him you meet first. */
export function natureOf(p: Person): Nature {
  for (const [t, n] of FROM_TRAIT) if (p.traits.includes(t)) return n;
  let h = 0;
  for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (['proud', 'easy', 'cool', 'warm'] as Nature[])[h % 4];
}

/** The share of a kindness, and of a wrong, that is still felt a year later. */
export const KEEP = 0.85;
const KEEPS: Partial<Record<Nature, { good?: number; bad?: number }>> = {
  hot: { bad: 0.94 }, proud: { bad: 0.92 }, sly: { good: 0.8, bad: 0.9 }, greedy: { good: 0.78 }, warm: { good: 0.92, bad: 0.8 },
  upright: { good: 0.92 }, cool: { bad: 0.78 }, easy: { bad: 0.78 }, driven: { good: 0.82 },
};
export const keepOf = (p: Person, v: number): number => KEEPS[natureOf(p)]?.[v > 0 ? 'good' : 'bad'] ?? KEEP;
const lossPct = (k: number) => `${Math.round((1 - k) * 100)}%`;
/** How he keeps accounts with you, with the numbers. */
export function keepsText(p: Person): string {
  const good = keepOf(p, 1), bad = keepOf(p, -1);
  const word = bad > KEEP && good < KEEP ? 'Forgets a kindness sooner than a wrong' : bad > KEEP ? 'Slow to forgive' : good > KEEP && bad < KEEP ? 'Remembers a kindness, forgives a wrong' : good > KEEP ? 'Does not forget a kindness' : good < KEEP ? 'Quick to forget a kindness' : bad < KEEP ? 'Quick to forgive' : 'Forgets at the common rate';
  return `${word}: each year a kindness fades by ${lossPct(good)} and a wrong by ${lossPct(bad)}.`;
}

/** A year passes over what he remembers. Returns how much of his opinion his own nature keeps, or lets go, beyond the
 *  common rate (npc.ts applies the common rate to the whole opinion). */
export function fadeByNature(p: Person): number {
  if (!p.opMods) return 0;
  let extra = 0;
  for (const m of p.opMods) { const k = keepOf(p, m.v); extra += m.v * (k - KEEP); m.v *= k; }
  p.opMods = p.opMods.filter((m) => Math.abs(m.v) >= 1);
  if (!p.opMods.length) delete p.opMods;
  return extra;
}

// —— what he will not forget ——
/** A deed at least this heavy is remembered for life, with its year; a person keeps the five heaviest. */
export const DEED = 12;
export const DEEDS_KEPT = 5;
const isDeed = (m: OpinionMod) => Math.abs(m.v) >= DEED && /^you /i.test(m.r);
const capital = (r: string) => r.charAt(0).toUpperCase() + r.slice(1);
/** Each month, before anything fades: the great things you did to a man or for him are written down with the year. */
export function rememberDeeds(s: GameState): void {
  for (const p of Object.values(s.people)) {
    if (!p.alive || !p.opMods || p.id === s.playerId) continue;
    for (const m of p.opMods) {
      if (!isDeed(m)) continue;
      const r = capital(m.r), old = p.deeds?.find((d) => d.r === r && d.to === s.playerId);
      const v = Math.round(m.v);
      if (old) { if (Math.abs(v) > Math.abs(old.v)) { old.v = v; old.y = s.year; old.to = s.playerId; } } else (p.deeds ??= []).push({ y: s.year, r, v, to: s.playerId });
    }
    if (p.deeds && p.deeds.length > DEEDS_KEPT) p.deeds = [...p.deeds].sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, DEEDS_KEPT);
  }
}
export interface Deed { y: number; r: string; v: number; to: string }
/** What stands between him and you, in order of years. Deeds of the head before you are his memory of your house. */
export const deedsOf = (p: Person): Deed[] => [...(p.deeds ?? [])].sort((a, b) => a.y - b.y);
/** The deed that explains how he feels about you now: the heaviest that agrees with his opinion, if you did it yourself. */
export function tellingDeed(s: GameState, p: Person): Deed | undefined {
  return (p.deeds ?? []).filter((d) => d.to === s.playerId && d.v * p.opinion > 0).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
}

// —— what he is like, in words ——
const LIKE: Record<string, string> = {
  wrathful: 'quick to anger, and loud in it', calm: 'hard to rattle', deceitful: 'never quite says what he means', honest: 'says what he thinks and keeps his word',
  greedy: 'knows the price of everything', generous: 'free with his money', ambitious: 'always looking at the next rung', content: 'satisfied with what he has',
  brave: 'steady when others run', craven: 'careful of his own skin', diligent: 'at his accounts before dawn', lazy: 'fond of his couch',
  pious: 'never misses a sacrifice', cynical: 'smiles at omens', charismatic: 'easy to like', scholarly: 'happier with books than with company', shrewd: 'a good judge of men and money',
  robust: 'never ill', sickly: 'often ill',
  blind: 'blind now, and led by the arm', dim_eyes: 'holds a letter at arm\'s length, and then hands it to someone else', deaf: 'hard of hearing, and tired of being asked if he heard', tremor: 'keeps his hands under his cloak, because they shake', short_breath: 'stops for breath on the stairs', forgetful: 'losing names', gouty: 'a martyr to his foot', stoic: 'a follower of the Porch', epicurean: 'a man of the Garden', veteran: 'has stood in the line', scarred: 'scarred in front', famed_orator: 'worth crossing the Forum to hear', drunkard: 'too fond of wine', depressed: 'low in spirits',
};
const BARE: Record<string, string> = { proud: 'proud of his name, and quick to feel a slight', easy: 'easy company, and slow to take offence', cool: 'reserved, and gives little away', warm: 'open-handed with his affections' };
const her = (t: string) => t.replace(/\bhe\b/g, 'she').replace(/\bhis\b/g, 'her').replace(/\bhim\b/g, 'her').replace(/\ba man of\b/g, 'a lady of').replace(/\bhimself\b/g, 'herself');
export const forSex = (p: Person, t: string): string => (p.gender === 'f' ? her(t) : t);
/** A sentence on what he is like. */
export function likeText(p: Person): string {
  const known = p.traits.map((t) => LIKE[t]).filter(Boolean).slice(0, 3);
  const parts = known.length ? known : [BARE[natureOf(p)]];
  const t = parts.length > 1 ? `${parts.slice(0, -1).join('; ')}; and ${parts[parts.length - 1]}` : parts[0];
  return `${capital(forSex(p, t))}.`;
}

/** What a man in public life wants next, from the offices he has held and the hunger that decides whether he stands. */
export function wantText(s: GameState, p: Person): string | undefined {
  if (!p.alive || p.gender !== 'm' || p.exiled || p.familyId === s.playerFamilyId || p.id === s.princepsId || s.year - p.birthYear < 20) return undefined;
  const has = (o: string) => p.offices.some((x) => x.office === o) || p.currentOffice === o;
  if (!p.senator && !has('quaestor')) return p.ambition >= 0.5 ? 'Wants a seat in the Senate.' : undefined;
  if (has('censor') || has('dictator')) return 'Has had everything the city can give, and guards it.';
  const next = has('consul') ? undefined : has('praetor') ? 'consul' : 'praetor';
  if (p.currentOffice === 'consul') return 'Has the consulship, and does not mean it to be the last thing that is said of him.';
  if (!next) return p.ambition >= 0.6 ? 'Has been consul, and still wants to be first in every room.' : 'Has been consul, and wants his name respected.';
  const title = OFFICES[next].name.toLowerCase();
  if (p.ambition >= 0.65) return `Means to be ${title}, and counts every man as a help or a hindrance.`;
  if (p.ambition >= 0.35) return `Would like to be ${title}, if the year is right.`;
  return `Could stand for ${title}, and does not much care to.`;
}

// —— how he speaks to you ——
type Band = 'friend' | 'plain' | 'foe';
const SAYS: Record<Nature, Record<Band, string[]>> = {
  hot: { friend: ['Who has wronged you? Give me the name and I will go there now.', 'At last, a man I do not want to hit.'], plain: ['Well? Say it. I have no patience today.', 'If this is about money, say so and be quick.'], foe: ['You have a hard face, to come to my door.', 'Get out of my light before I forget where we are.'] },
  sly: { friend: ['I heard something about you yesterday. Sit, and I will tell you who said it.', 'For you, the true version.'], plain: ['How interesting that you should come today.', 'I am sure we both mean exactly what we say.'], foe: ['My dear friend. I was speaking of you only last night.', 'I bear no grudge at all. Ask anyone.'] },
  greedy: { friend: ['Good, you are here. There is a cargo, and room in it for two.', 'For anyone else there would be a fee.'], plain: ['And what is it worth to you?', 'Talk is free. That is all that is.'], foe: ['You have cost me money. I keep the tablets.', 'Whatever you are selling, the price has gone up.'] },
  driven: { friend: ['When I stand, I want you beside me where they can all see.', 'We should rise together. It is quicker.'], plain: ['How do you mean to vote? I ask everyone.', 'I have little time. Walk with me.'], foe: ['There is one place at the top, and you are standing in my way to it.', 'Remember that you came here. I shall.'] },
  upright: { friend: ['You have dealt fairly with me. Ask, and if it is right I will do it.', 'I told them you were an honest man. Do not make me a liar.'], plain: ['Say plainly what you want and I will say plainly whether you can have it.', 'I have nothing against you. I have nothing for you, either.'], foe: ['I will not pretend to be glad to see you.', 'You know what you did. So do I.'] },
  warm: { friend: ['Come in, come in! You will eat something first.', 'My house is yours. I mean the good wine, too.'], plain: ['Any man is welcome here once. Sit down.', 'I do not know you well enough. Let us mend that.'], foe: ['I wanted to like you. You made it hard.', 'There was a place for you at my table once.'] },
  cool: { friend: ['I am glad you came. I will not say it twice.', 'Sit. There is no one else I would rather say nothing with.'], plain: ['Well. It is you.', 'I will think about it.'], foe: ['I had not expected you. I had not hoped, either.', 'We have nothing to say to each other, and I would like to go on not saying it.'] },
  timid: { friend: ['Thank the gods it is you. I thought it was somebody.', 'You will be there too, will you not? I am braver when you are.'], plain: ['Is there trouble? You would tell me if there were trouble.', 'I would rather not take a side, if it is all the same.'], foe: ['I want no quarrel. Please. I never wanted one.', 'There are people in the next room, you know.'] },
  bold: { friend: ['Whatever it is, I am coming with you.', 'I would have you on my left in any line.'], plain: ['Speak up. I do not bite, whatever they say.', 'You have come yourself. I like that better than a letter.'], foe: ['If you want a fight, name the day. If not, move.', 'I say it to your face, which is more than you did for me.'] },
  learned: { friend: ['I marked a passage for you. It is about friendship, but there is a good battle in it.', 'Stay. No one else in this street has read anything.'], plain: ['Forgive the scrolls. Move Homer and sit down.', 'There is a line for this, and I shall remember it when you have gone.'], foe: ['The Greeks have a word for you. Several.', 'I had reached the end of a chapter, and now you.'] },
  proud: { friend: ['My family does not give its hand often. You have it.', 'I let few men come in without waiting. Notice it.'], plain: ['You know who my grandfather was, I suppose.', 'You may speak.'], foe: ['My house does not forget a slight, and I am my house.', 'I receive you because it is the custom. It is the only reason.'] },
  easy: { friend: ['There you are. Nothing is urgent. Have some figs.', 'Tell me everything, slowly.'], plain: ['Is it about something? It usually is.', 'I am sure it will all come right without us.'], foe: ['Must we? It was a pleasant day.', 'I find I dislike you. It is very tiring.'] },
};
/** All that one of his nature may say (data/tongues.ts), without the lines that only a man could say. */
const HIS_ONLY = /worse barber|broken, ask me/;
const TO_HIM = /make him come|\ba man\b/;
const said = (n: Nature, b: Band, she: boolean, toHer: boolean): string[] => [...SAYS[n][b], ...TONGUES[n][b]].filter((l) => !(she && HIS_ONLY.test(l)) && !(toHer && TO_HIM.test(l)));
/** The driven man at the top of the ladder: he does not stand any more, and still counts. */
const RISEN = ['I have been where I was going. Sit down, and tell me where you are going.', 'They all come to ask me how it is done. You never asked. I noticed that.', 'I still count the room when I come in. Then I remember that I need not.', 'Nobody has asked me for anything since the ninth hour. Ask me for something.', 'It was better from below. One could see all of it. Come, look, you still can.', 'I wake before it is light, and there is nobody at the door who can stop me. It is very dull.', 'They stand up when I come in. You did, too. Do not do it again.', 'Ten years I wanted that chair. It has a draught at the back.'];
export const bandOf = (p: Person): Band => (p.opinion >= 25 ? 'friend' : p.opinion <= -25 ? 'foe' : 'plain');
/** The greetings he has been given: the line, by whom, and when. */
interface Greeting { k: string; pid: string; at: number }
const AGAIN = 25, GREETED_MAX = 120;
function lineKey(l: string): string { let h = 7; for (const ch of l) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h.toString(36); }
const greeted = (s: GameState): Greeting[] => (s.sflags.greeted ?? '').split('|').filter(Boolean).map((x) => { const [k, pid, at] = x.split(','); return { k, pid, at: Number(at) }; });
/** He has greeted you in these words: they are his from now on. */
export function greet(s: GameState, p: Person): string | undefined {
  const line = saysText(s, p, true); if (!line) return undefined;
  const k = lineKey(line), rest = greeted(s).filter((g) => g.k !== k);
  s.sflags.greeted = [...rest, { k, pid: p.id, at: s.stats.monthsPlayed }].slice(-GREETED_MAX).map((g) => `${g.k},${g.pid},${g.at}`).join('|');
  return line;
}
/** What he says when he sees you: by his nature and how he feels. The line stays the same through a year. Rolls no dice.
 *  Nothing for the player's own house, whose voices are their own (familyVoices.ts), a child, an exile or Caesar. */
export function saysText(s: GameState, p: Person, fresh = false): string | undefined {
  if (!p.alive || p.exiled || p.id === s.princepsId || p.familyId === s.playerFamilyId || p.id === s.people[s.playerId]?.spouseId || s.year - p.birthYear < 16) return undefined;
  const hour = hourOf(s, p); // what is new with him comes before what he is always like (R729)
  const n = natureOf(p), her = s.people[s.playerId]?.gender === 'f';
  // a lady does not stand for office or in the line
  // a man who has been consul has stood for the last time that matters (R542)
  const own = p.gender === 'm' && n === 'driven' && bandOf(p) === 'friend' && p.offices.some((o) => o.office === 'consul') ? [] : said(p.gender === 'f' ? (n === 'driven' ? 'proud' : n === 'bold' ? 'upright' : n) : n, bandOf(p), p.gender === 'f', her);
  const his = magnusSays(s, p, { friend: 0, plain: 1, foe: 2 }[bandOf(p)] as 0 | 1 | 2); // a great man whom you followed has words of his own (R576), and says them first
  const pool = own.length ? own : RISEN, lines = [...(hour ? [hour] : []), ...(his ? [his] : []), ...pool];
  // nobody says what another man has said to you, nor the same thing twice in two years (R728)
  const heard = greeted(s), now = s.stats.monthsPlayed, mine = heard.filter((g) => g.pid === p.id);
  const just = fresh ? undefined : lines.find((l) => mine.some((g) => g.k === lineKey(l) && g.at === now)); if (just) return just; // his page has what he said this month
  const free = lines.filter((l) => { const g = heard.find((x) => x.k === lineKey(l)); return !g || (g.pid === p.id && now - g.at >= AGAIN); });
  const list = free.length ? free : lines.filter((l) => !mine.some((g) => g.k === lineKey(l) && now - g.at < AGAIN));
  if (hour && free.includes(hour)) return hour;
  if (his && free.includes(his)) return his;
  let h = s.year;
  for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return list[Math.abs(h) % list.length];
}
