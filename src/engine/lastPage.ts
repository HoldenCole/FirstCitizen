// The last page of a house (review, cycle 4: "a death at sixteen at the Milvian Bridge got one stock sentence and a score").
// When nobody comes after him, his death is told, who heard of it, and then his life in a few sentences: whose son he was,
// what he held, what he did, who loved him and who did not, and what he left unfinished. Read from what the game already
// keeps, when the page is opened. Pure: no dice, no log, nothing written.
import { bentWord, calledWords } from './moresState';
import type { GameState, Person } from './types';
import { monthsFor } from '../data/world';
import { dated } from '../data/datedThings';
import { OFFICES } from '../data/offices';
import { isFreedman } from './libertusState';
import { highPoints, lifeDeeds } from './highPoints';
import { household } from './householdState';
import { inWords } from './house';
import { ageWords } from '../data/parvusOrbis';
import { DEATH_OF } from '../data/mortes';
import { TRAITS } from '../data/traits';
import { steady } from './intima';
import { rankIn } from './soldier';
import { unfinished } from './sui';
import { vowAtDeath, vowEnd } from './propositumState';
import { age, fullName, player, shortName, yearLabel } from './util';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const list = (xs: string[]): string => (xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

type Way = 'battle' | 'water' | 'state' | 'own' | 'bed' | 'other';
const wayOf = (cause: string): Way => DEATH_OF.has(cause) && !['table', 'letters', 'sleep'].includes(DEATH_OF.get(cause)!.id) ? 'other' : /drown|shipwreck|at sea/i.test(cause) ? 'water'
  : /execut|behead|condemn|proscri|guard|triumvir|public enemy|Praetorian|clubbed|lictor|strangled/i.test(cause) ? 'state'
  : /by his own hand|opening his veins/i.test(cause) ? 'own'
  : /killed (?:at|in|on|before|leading|by the)|cut down|battle|in the line|devoted|ambush|of his wounds|legions/i.test(cause) ? 'battle'
  : /illness|fever|plague|old age|bed|wasting|consumption|would not break|suddenly/i.test(cause) ? 'bed' : 'other';

/** Who is told first, and what that person does with it. */
function mourner(s: GameState, pc: Person): { who: Person | undefined; name: string; is: 'mother' | 'wife' | 'child' | 'friend' | 'servant' | 'none' } {
  const alive = (id?: string): Person | undefined => { const p = id ? s.people[id] : undefined; return p?.alive ? p : undefined; };
  const mother = alive(pc.motherId), wife = alive(pc.spouseId), girl = pc.childrenIds.map((c) => alive(c)).find((c) => !!c);
  if (mother && (age(s, pc) < 30 || !wife)) return { who: mother, name: `his mother ${shortName(mother)}`, is: 'mother' };
  if (wife) return { who: wife, name: `his wife ${shortName(wife)}`, is: 'wife' };
  if (girl) return { who: girl, name: `his ${girl.gender === 'f' ? 'daughter' : 'son'} ${shortName(girl)}`, is: 'child' };
  const friend = (s.player.bonds ?? []).filter((b) => b.kind === 'amicitia' && b.broken === undefined).map((b) => alive(b.pid)).find((p) => !!p);
  if (friend) return { who: friend, name: `his friend ${shortName(friend)}`, is: 'friend' };
  const old = [...household(s)].sort((a, b) => b.loyalty - a.loyalty)[0];
  return old ? { who: undefined, name: `${old.name}, who kept his house,`, is: 'servant' } : { who: undefined, name: '', is: 'none' };
}

const NEWS: Record<Way, (m: string, young: boolean) => string> = {
  battle: (m, young) => (young
    ? `He had been in the line for less time than it takes to tell. The men on either side of him did not know his name, and asked for it afterwards, so that somebody could be told.${m ? ` It was ${m} who was told. The man who brought the news had his ring, and had cleaned it.` : ' Nobody could think whom to tell.'}`
    : `They found him that evening, when they went over the ground with lamps. ${m ? `The letter to ${m} was written by a tribune with neat handwriting, who had written eleven others that night.` : 'Somebody closed his eyes, and wrote his name on a list.'}`),
  water: (m) => `He was not found. ${m ? `For a year afterwards ${m} asked every man who came in from the coast, and then, one day, did not ask.` : 'The sea sent back a chest with his name on the lid, and it was opened, and there was nothing in it of any use.'}`,
  state: (m) => `It was done quickly, by men who had been told to do it and had other names on the list. ${m ? `The body was given to ${m} after dark, for a price, and carried home by a back street.` : 'Nobody asked for the body, that day or the next.'}`,
  own: (m) => `He had put his papers in order first. ${m ? `There was a letter for ${m}, and it was short, and it was read many times.` : 'There was a letter, with no name on it.'}`,
  bed: (m) => (m ? `${cap(m)} was in the room. The window was opened, as people do, and they called him by his name three times, and he did not answer; and then the women began.` : 'He was found when it grew light. The boy who found him stood for some time with the water in his hands before he set it down.'),
  other: (m) => (m ? `It was ${m} who was told first, and who had to tell the rest.` : 'It was some days before anybody thought to ask after him.'),
};

/** How he died, and who heard of it. */
export function deathTold(s: GameState, cause: string): string {
  const pc = player(s), a = age(s, pc), m = mourner(s, pc), way = wayOf(cause);
  const verb = /^(?:killed|cut down|stabbed|executed|beheaded|clubbed|drowned|betrayed|caught|found|poisoned|strangled|murdered|taken|crushed)/i.test(cause) ? 'was' : 'died';
  const how = `${fullName(pc)} ${verb === 'was' && /^drowned/i.test(cause) ? '' : `${verb} `}${cause}`.replace(/\s+/g, ' ');
  return `${how}, in ${monthsFor(pc.deathYear ?? s.year)[pc.diedMonth ?? s.month]} ${yearLabel(pc.deathYear ?? s.year)}. He was ${ageWords(a)}.\n\n${NEWS[way](m.name, a < 21)}`;
}

/** The offices he held, highest last, each with the first year of it. */
function held(pc: Person): string {
  const first = new Map<string, number>();
  for (const o of [...pc.offices].sort((x, y) => x.year - y.year)) if (!first.has(o.office)) first.set(o.office, o.year);
  const top = [...first].filter(([k]) => OFFICES[k as keyof typeof OFFICES]).slice(-4);
  return list(top.map(([k, y], i) => `${OFFICES[k as keyof typeof OFFICES].name.toLowerCase()}${i === top.length - 1 || top.length < 3 ? ` in ${yearLabel(y)}` : ''}`));
}

/** What he was made that is no office of the ladder: the posts of the emperors and of the city, and his rank in the army, from the
 *  chronicle of the house (engine/imperial.ts, engine/soldier.ts), each with its year; and what he is on the day he dies. */
function posts(s: GameState, pc: Person): string[] {
  const names = [shortName(pc), `${pc.praenomen} ${pc.nomen}`, fullName(pc)], out = new Map<string, { y: number; when: string }>();
  for (const line of s.player.houseHistory) {
    const m = /^(?:(\d+) BC|AD (\d+)): (.+?) (was made|left the (?:army|legions) as) (?!a citizen\b)(.+?)(?: in [A-Z][^.]*| at Ostia by vote [^.]*| after \d+ campaigns?| before his first campaign was over)?\.$/.exec(line);
    if (!m || !names.includes(m[3])) continue;
    const y = m[1] ? -Number(m[1]) : Number(m[2]);
    if (y >= pc.birthYear + 14 && !out.has(m[5])) out.set(m[5], { y, when: `${m[4] === 'was made' ? 'in' : 'until'} ${yearLabel(y)}` });
  }
  // the provinces he governed, by the year in which he came home (engine/military.ts)
  for (const line of s.player.houseHistory) {
    const g = /^(?:(\d+) BC|AD (\d+)): (.+?) returned from governing (.+?)\.$/.exec(line);
    if (g && names.includes(g[3])) { const y = g[1] ? -Number(g[1]) : Number(g[2]); if (y >= pc.birthYear + 14) out.set(`governor of ${g[4]}`, { y, when: `until ${yearLabel(y)}` }); }
  }
  const sol = s.player.soldier;
  if (sol) { out.delete(rankIn(sol).name); out.set(rankIn(sol).name, { y: s.year, when: 'when he died' }); }
  const small = (k: string): string => (k === 'Miles' ? 'a common soldier' : k.startsWith('governor of ') ? k : k.replace(/\b(?!Egypt|Italy|Campania|Vigiles|Augustalis)[A-Z](?=[a-z])/g, (c) => c.toLowerCase()));
  return [...out].sort((a, b) => a[1].y - b[1].y).slice(-4).map(([k, x]) => `${small(k)} ${x.when}`);
}

/** the traits that are words for a man, not offices, ailments or trades */
const LIKE = /^(?:Ambitious|Content|Honest|Deceitful|Brave|Craven|Diligent|Lazy|Pious|Cynical|Greedy|Generous|Wrathful|Calm|Charismatic|Scholarly|Shrewd|Melancholic)$/;

/** His life, a few sentences to a paragraph. */
export function lifeTold(s: GameState): string[] {
  const pc = player(s), a = age(s, pc), out: string[] = [], father = s.people[pc.adoptedBy ?? pc.fatherId ?? ''], mother = s.people[pc.motherId ?? ''];
  const born = `${isFreedman(s) ? 'He had been a slave, and was a free man when he died, which was the thing he would have wished to have said first' : `He was born in ${yearLabel(pc.birthYear)}${father ? `, the son of ${shortName(father)}${mother ? ` and ${shortName(mother)}` : ''}` : mother ? `, to ${shortName(mother)}` : ''}`}.`;
  const offices = held(pc), served = list(posts(s, pc)), deeds = lifeDeeds(s).filter((d) => !/standing here/.test(d));
  const did = [offices ? `He was ${offices}.` : served ? '' : a < 25 ? 'He was too young to have held anything.' : 'He never held an office, and there were years when he minded.', ...(served ? [`He ${offices ? 'had been' : 'was'} ${served}${offices ? ' as well' : ''}.`] : []), ...(deeds.length ? [`${cap(list(deeds.slice(0, 3)))}.`] : [])];
  out.push([born, ...did].filter(Boolean).join(' '));
  // his own house, and the words men had for him
  const wife = s.people[pc.spouseId ?? ''], kids = pc.childrenIds.map((c) => s.people[c]).filter((c): c is Person => !!c), words = [...calledWords(s).filter((x) => x.n >= 4).slice(0, 1).map((x) => bentWord(x.b)), ...pc.traits.filter((t) => TRAITS[t] && LIKE.test(TRAITS[t].name)).map((t) => TRAITS[t].name.toLowerCase())].slice(0, 3);
  const home = [
    wife ? `He was married to ${shortName(wife)}${kids.length ? `, and had ${kids.length === 1 ? `one child, ${kids[0].praenomen || shortName(kids[0])}` : `${inWords(kids.length)} children`}` : ', and they had no children'}.` : a < 22 ? '' : 'He was not married when he died.',
    words.length ? `Ask people what he was like, and they used the same ${words.length > 1 ? 'words' : 'word'}: ${list(words)}.` : '',
  ].filter(Boolean).join(' ');
  if (home) out.push(home);
  // the people: who was fondest of him, and who was not
  const known = Object.values(s.people).filter((p) => p.alive && p.id !== pc.id && (p.opMods?.length || p.deeds?.length || p.id === pc.spouseId || p.id === pc.motherId || pc.childrenIds.includes(p.id)));
  const best = known.filter((p) => p.opinion >= 40).sort((x, y) => y.opinion - x.opinion || (x.id < y.id ? -1 : 1)).slice(0, 2), worst = known.filter((p) => p.opinion <= -40).sort((x, y) => x.opinion - y.opinion || (x.id < y.id ? -1 : 1))[0];
  const people = [
    best.length ? `${list(best.map(shortName))} ${best.length > 1 ? 'were' : 'was'} fond of him to the end.` : 'It would be hard to name anyone who was fond of him.',
    worst ? [`${shortName(worst)} hated him, and is said to have been quiet for the whole of that day.`, `${shortName(worst)} hated him, and did not have to any longer, and seemed not to know what to do about it.`][Math.floor(steady(s.seed, worst.id, 'last') * 2)] : '',
    pc.childrenIds.some((c) => s.people[c]?.alive) || !pc.childrenIds.length ? '' : `He had buried ${pc.childrenIds.length === 1 ? 'his only child' : `${inWords(pc.childrenIds.length)} children`}.`,
  ].filter(Boolean);
  if (home && !worst && best.length < 2) out[out.length - 1] += ` ${people.join(' ')}`; else out.push(people.join(' '));
  // what he had wanted, and whether he had it
  const vow = vowEnd(vowAtDeath(s));
  if (vow) out.push(`When he was young somebody asked him what he wanted, and he said ${vow.want}. ${['He never had it.', 'He had some of it.', 'He had it. It can be said of very few.'][vow.score]}`);
  // the last thing he had said in a matter that nobody will now finish
  const open = unfinished(s).filter((x) => /[“"][^”"]{6,90}[”"]/.test(x.last.l)).pop();
  if (open) out.push(`One matter he left open. In ${yearLabel(open.last.y)} he had said, “${/[“"]([^”"]+)[”"]/.exec(open.last.l)![1]}” ${open.w?.alive ? `${shortName(open.w)} is the only one left who knows what he meant.` : 'Nobody is left who knows what he meant.'}`);
  return out;
}

/** The page as plain text, to copy and send to somebody: his names and his years, how he died, his life, the days worth telling and
 *  the words on the stone. No score, and nothing of the game's own words. The days are those of the page, and the names of things
 *  are turned to the year as the page turns them (ui/datedWords.ts). */
export function lastPageText(s: GameState): string {
  const pc = player(s), g = s.gameOver, name = fullName(pc);
  const years = `${yearLabel(pc.birthYear)} to ${yearLabel(pc.deathYear ?? s.year)}`;
  const days = highPoints(s);
  const parts = [
    `${name.toUpperCase()}\n${years}`,
    ...(g?.cause && !g.title ? [deathTold(s, g.cause)] : [`${g?.title ? `${g.title}. ` : ''}${g?.reason ?? ''}`.trim()]),
    ...(pc.alive ? [] : lifeTold(s)),
    ...(days.length > 1 ? [`What the house remembers:\n${days.map((d) => `  ${d}`).join('\n')}`] : []),
    ...(s.sflags.epitaph ? [`On the stone by the road: “${s.sflags.epitaph}”`] : []),
    'From First Citizen, a life in Rome',
  ];
  return dated(`${parts.filter(Boolean).join('\n\n')}\n`, s.year);
}
