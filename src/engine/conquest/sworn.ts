// Conquest, war after war (R776): the man on the other side who comes again, and the letters between two wars. In the first war
// somebody stands against the commander; from then on he is there in every war, under whatever flag it is, and he counts what
// has passed between them. After a war that was won one letter lies on the table, from him or from somebody else: two answers
// (or three), each with its price or its odds, and what comes of it is in the next war. No letter comes twice on one road before
// all of them have come. Nothing here says what he will do next: only what he has done, and what an answer buys.
import type { Gift } from '../../data/conquest';
import { clamp, rand } from '../rng';
import { ageIn, die, draw, manOf, plus, type Face, type Foe, type People } from './dux';
import type { DuxIn } from './duxWar';
import type { Run } from './iter';
import type { Unit } from './state';

export interface Sworn { name: string; people: People; gift: Gift; born: number; face: Face; /** how often he ran from him, and how often it was the other way */ us: number; him: number; how: Foe['how'] | 'none'; at: string; /** he has been dared to come */ dare?: true; /** what he is to the one before him */ kin?: string }
/** What the answers have done to the war that comes: silver on either side, bands more or fewer, a stratagem for him, what comes back if it is won, how he is on the first day. */
export interface Next { mine?: number; foot?: number; horse?: number; foe?: number; lair?: 'ambush' | 'gate'; due?: number; health?: number; thin?: true; hunts?: true; away?: true }
export type LetterId = 'vow' | 'again' | 'kept' | 'owed' | 'purse' | 'single' | 'fewer' | 'captain' | 'farm' | 'old' | 'pay' | 'builder' | 'talk' | 'valley' | 'dealer' | 'hungry';
export interface Note { id: LetterId; /** his face, where it is not the enemy */ face?: Face }
interface Reply { name: string; say: string; /** what comes of it, in a line; true if it went well */ do: (r: Run) => [string, boolean] }
interface NoteDef { from: (r: Run) => string; foe?: true; lines: (r: Run) => string[]; when?: (r: Run) => boolean; ways: (r: Run) => Reply[] }

const pct = (p: number): string => `${Math.round(p * 100)}%`;
const he = (r: Run): Sworn => r.foe!, next = (r: Run): Next => (r.next ??= {}), add = (r: Run, k: 'mine' | 'foot' | 'horse' | 'foe', n: number): void => { const x = next(r); x[k] = (x[k] ?? 0) + n; };
const luck = (r: Run, p: number): boolean => rand(die(r)) < p, at = (r: Run): string => he(r).at.replace(/^The /, 'the '), free = (r: Run): boolean => !r.with.some((x) => ['ambush', 'night', 'gate'].includes(x));
const raw = (r: Run): Unit[] => r.units.filter((u) => u.vet < 2 && u.k !== 'beasts'), old = (r: Run): Unit | undefined => r.units.find((u) => u.vet > 1 && !u.title), n = (x: number, one: string): string => `${x} ${one}${x === 1 ? '' : 's'}`;
/** How he stands against him, man to man. */
export function hisChance(r: Run): number { const m = manOf(r.house), a = ageIn(m, r.house.wars[r.house.wars.length - 1]?.year ?? 0); return clamp(0.55 + (m.ways.includes('duel') ? 0.15 : 0) - (a > 45 ? 0.1 : 0) - (m.scars.some((x) => x.k === 'hand' || x.k === 'eye') ? 0.1 : 0), 0.3, 0.75); }
const dare = (r: Run): [string, boolean] => { he(r).dare = true; next(r).hunts = true; return [`${he(r).name} is coming for you.`, true]; };
const DARE = 'he hunts you. Beat him, and take one thing more';

export const NOTES: Record<LetterId, NoteDef> = {
  vow: { foe: true, from: (r) => he(r).name, lines: (r) => [he(r).how === 'fled' ? `You drove me from ${at(r)}. I have learnt your name.` : he(r).how === 'beat' ? `I saw your back at ${at(r)}. I want the rest.` : 'We were in one war and never met. That can be mended.', 'Wherever you go next, look for me on the other side.'],
    ways: () => [{ name: 'Dare him to come', say: DARE, do: dare }, { name: 'Do not answer', say: 'he goes where he is sent', do: (r) => [`${he(r).name} has no answer from you.`, true] }] },
  again: { foe: true, from: (r) => he(r).name, when: (r) => he(r).us + he(r).him > 1 && he(r).how !== 'none', lines: (r) => [he(r).him > he(r).us ? 'Again. Shall I send a horse, so that you run faster?' : he(r).him === he(r).us ? 'You once and I once. Nobody sings about that.' : 'I have run from you often enough to know the road.', 'Come where I am, and we will end it.'],
    ways: () => [{ name: 'Say that you will be there', say: DARE, do: dare }, { name: 'Let him wait', say: 'he goes where he is sent', do: (r) => [`${he(r).name} waits for an answer.`, true] }] },
  kept: { foe: true, from: (r) => he(r).name, when: (r) => he(r).how === 'kept', lines: (r) => [`Your men took me at ${at(r)}. The chains are well made.`, 'What is a man like me worth to you?'],
    ways: (r) => [{ name: 'Sell him to his own', say: '8 silver, and he comes back to look for you', do: () => { add(r, 'mine', 8); next(r).hunts = true; he(r).how = 'fled'; return [`${he(r).name} goes home, and you have 8 silver.`, true]; } },
      { name: 'Let him go', say: 'he owes you one, and he will pay', do: () => { he(r).how = 'freed'; return [`${he(r).name} rides away, and does not look back.`, true]; } },
      { name: 'Keep him', say: 'one band fewer for them; his brother takes his place', do: () => { const was = he(r).name; add(r, 'foe', -1); r.foe = brother(r); return [`${r.foe.name} has sworn it: ${was} was his brother.`, true]; } }] },
  owed: { foe: true, from: (r) => he(r).name, when: (r) => he(r).how === 'freed', lines: () => ['You let me go when you did not have to.', 'I pay what I owe. Once.'],
    ways: (r) => [...(free(r) ? [{ name: 'Ask him for a gate', say: 'you hold a bribed gate when the war begins', do: (): [string, boolean] => { r.with.push('gate'); he(r).how = 'none'; return ['A gate will stand open. He owes you nothing now.', true]; } }] : []),
      { name: 'Ask him to stay at home', say: 'he is not in the next war, nor are 2 of their bands', do: () => { next(r).away = true; add(r, 'foe', -2); he(r).how = 'none'; return [`${he(r).name} will be ill all summer.`, true]; } }, { name: 'Ask him for silver', say: '7 silver', do: () => { add(r, 'mine', 7); he(r).how = 'none'; return ['The silver came by night. He owes you nothing now.', true]; } }] },
  purse: { foe: true, from: (r) => he(r).name, when: (r) => raw(r).length > 0, lines: () => ['My masters pay 8 silver to any man who comes late.', 'You need not say yes. Only be slow.'],
    ways: (r) => [{ name: 'Take it', say: '8 silver, and they muster 2 bands more', do: () => { add(r, 'mine', 8); add(r, 'foe', 2); return ['You were slow, and you were paid for it.', true]; } },
      { name: 'Show it to your men', say: 'a raw band of yours will fight like old soldiers', do: () => { raw(r).sort((a, b) => a.vet - b.vet)[0].vet = 2; return ['They laughed for a week, and drilled for a month.', true]; } }] },
  single: { foe: true, from: (r) => he(r).name, lines: () => ['Before the armies, between the lines, you and I.', 'Or are you only brave with others in front?'],
    ways: (r) => [{ name: 'Go out to him', say: `${pct(hisChance(r))}: they lose 2 bands. If not, you begin the war wounded`, do: () => { if (luck(r, hisChance(r))) { add(r, 'foe', -2); he(r).us++; return [`${he(r).name} was carried off, and men went home.`, true]; } next(r).health = 55; he(r).him++; return [`${he(r).name} left you in the dust, and lets you live.`, false]; } },
      { name: 'Let him shout', say: 'he tells everyone: they have one band more', do: () => { add(r, 'foe', 1); return [`${he(r).name} shouted until evening, and men listened.`, false]; } }] },
  fewer: { foe: true, from: (r) => he(r).name, when: (r) => r.units.length > 5 && he(r).us + he(r).him > 0, lines: () => ['There is nobody left in these villages to bury the dead.', 'Come with fewer men, and so will I.'],
    ways: (r) => [{ name: 'Agree', say: '3 bands fewer for them, 2 fewer for you', do: () => { add(r, 'foe', -3); const l = [...r.units].filter((u) => !u.title).sort((a, b) => a.vet - b.vet || a.men - b.men).slice(0, 2); r.units = r.units.filter((u) => !l.includes(u)); return [`${he(r).name} kept his word, and so did you.`, true]; } }, { name: 'Refuse', say: 'both come with all they have', do: () => ['Then the villages must dig.', true] }] },
  captain: { from: () => 'A captain of theirs', when: free, lines: () => ['I hold a gate. He struck me before my own men.', 'Say one word, and it opens.'],
    ways: (r) => [{ name: 'Say it', say: '60%: a gate is bought for you. If not, they hold an ambush', do: () => { if (luck(r, 0.6)) { r.with.push('gate'); return ['He meant it. A gate will stand open.', true]; } next(r).lair = 'ambush'; return ['It was a snare. They know which road you take.', false]; } },
      { name: 'Sell the letter to them', say: '4 silver', do: () => { add(r, 'mine', 4); return ['They paid at once. Nobody asked about the captain.', true]; } }] },
  farm: { from: () => 'Your brother', lines: () => ['The storm took the roof, and the steward took the mules.', 'Send something, or there is no farm to come home to.'],
    ways: (r) => [{ name: 'Send 4 silver', say: '10 come back to you, if you win the next war', do: () => { add(r, 'mine', -4); next(r).due = 10; return ['He writes that there is a roof again.', true]; } }, { name: 'Let it wait', say: 'you keep your silver', do: () => ['Your brother does not write a second time.', true] }] },
  old: { from: () => 'The oldest of your men', when: (r) => !!old(r) && r.units.length > 3, lines: () => ['We have been with you longer than with our wives.', 'Give us land. Some of us still have both hands.'],
    ways: (r) => [{ name: 'Give them land', say: 'a veteran band goes home; free towns lean to you', do: () => { const u = old(r); r.units = r.units.filter((x) => x !== u); if (!r.with.includes('friends')) r.with.push('friends'); return ['They cried, and then they sang. It is talked about.', true]; } },
      { name: 'One war more', say: '35% that they go in the night all the same', do: () => { if (!luck(r, 0.35)) return ['They grumbled, and stayed.', true]; const u = old(r); r.units = r.units.filter((x) => x !== u); return ['In the morning their fires were cold.', false]; } }] },
  pay: { from: () => 'Your paymaster', when: (r) => raw(r).length > 1, lines: () => ['They have had no pay since autumn, and they can count.', 'I have hidden the chest twice this week.'],
    ways: (r) => [{ name: 'Pay them 5 silver', say: 'two of your bands will fight like old soldiers', do: () => { add(r, 'mine', -5); for (const u of raw(r).sort((a, b) => b.vet - a.vet).slice(0, 2)) u.vet = 2; return ['They were paid, and they remember who paid.', true]; } },
      { name: 'Promise them his silver', say: '50% that a band goes home', do: () => { if (luck(r, 0.5)) return ['They have believed you once more.', true]; const u = raw(r).sort((a, b) => a.vet - b.vet)[0]; r.units = r.units.filter((x) => x !== u); return ['One band did not believe you, and went home.', false]; } }] },
  builder: { from: () => 'A master builder', lines: () => ['I built their walls, and was paid with a beating.', 'I know where there is only rubble behind the stone.'],
    ways: (r) => [{ name: 'Buy the drawings', say: '5 silver: one band fewer on each of their walls', do: () => { add(r, 'mine', -5); next(r).thin = true; return ['The drawings are good. He even marked the drains.', true]; } }, { name: 'Give him bread, no more', say: 'you keep your silver', do: () => ['He ate, and went to look for another general.', true] }] },
  talk: { from: () => 'A friend at home', lines: () => ['They ask at dinner where your silver goes.', 'Somebody is paid to ask it. I do not know by whom.'],
    ways: (r) => [{ name: 'Send 5 silver home', say: 'the talk stops', do: () => { add(r, 'mine', -5); return ['Now they ask where theirs goes.', true]; } }, { name: 'Let them talk', say: '50% that you are given 2 bands fewer', do: () => { if (luck(r, 0.5)) return ['By spring they talked about somebody else.', true]; add(r, 'foot', -2); return ['Two of your bands were sent to another man.', false]; } }] },
  valley: { from: () => 'The old men of your valley', lines: () => ['Our young men will go with somebody. Better with you.', 'They have never seen a town. Feed them.'],
    ways: (r) => [{ name: 'Take them', say: '2 raw bands more, and 4 silver for bread', do: () => { add(r, 'foot', 2); add(r, 'mine', -4); return ['They came singing, and in the wrong step.', true]; } }, { name: 'Send them home', say: 'free towns lean to you', do: () => { if (!r.with.includes('friends')) r.with.push('friends'); return ['Their mothers have told everyone.', true]; } }] },
  dealer: { from: () => 'A horse dealer', lines: () => ['Good horses, and I ask nothing about your war.', 'Your enemy asks nothing either, and he is on his way.'],
    ways: (r) => [{ name: 'Buy them', say: '4 silver: a band of horse', do: () => { add(r, 'mine', -4); add(r, 'horse', 1); return ['You looked in their mouths. He told the truth.', true]; } }, { name: 'Offer him half', say: '2 silver. 45% that they go to the enemy', do: () => { if (luck(r, 0.45)) { add(r, 'foe', 1); return ['The horses are across the river, with other men on them.', false]; } add(r, 'mine', -2); add(r, 'horse', 1); return ['He cursed, and took it.', true]; } }] },
  hungry: { from: () => 'Men from their camp', when: free, lines: () => ['No bread for a month, and he feeds his dogs.', 'We are two bands, and we know how to fight.'],
    ways: (r) => [{ name: 'Take them in', say: '65%: 2 bands more. If not, they buy one of your gates', do: () => { if (luck(r, 0.65)) { add(r, 'foot', 2); return ['They ate for two days, and then asked for swords.', true]; } next(r).lair = 'gate'; return ['They were gone in a week. One gate was counted.', false]; } }, { name: 'Tell them to go home', say: 'one band fewer for them', do: () => { add(r, 'foe', -1); return ['They went, by the back roads.', true]; } }] },
};
const LINES = [0, 1, 2, 3, 5, 6, 7, 9, 10, 11];
/** a face that is not of his own blood, nor under the same hair (ui/conquestDux.tsx picks it by this number) */
const faceFor = (r: Run, not: readonly number[]): Face => { const hair = (f: readonly number[]): number => (f[0] * 7 + f[1]) % 4, m = hair(manOf(r.house).face), l = LINES.filter((x) => !not.includes(x)).flatMap((x) => [0, 1, 2].map((i): Face => [x, i])).filter((f) => hair(f) !== m); return draw(r, l); };
const own = (r: Run): number[] => r.house.men.map((m) => m.face[0]);
const FIRSTS = ['Gaius', 'Lucius', 'Marcus', 'Publius', 'Quintus', 'Titus'], AFTER: Partial<Record<People, readonly string[]>> = { punic: ['Adherbal', 'Bostar', 'Gisgo'], pikes: ['Lysandros', 'Kleon', 'Nikias'], slaves: ['Oenomaus', 'Castus', 'Gannicus'], tribes: ['Catuvolcus', 'Dumnacus', 'Lucterius'], dacians: ['Bicilis', 'Diegis', 'Vezinas'], mailed: ['Vaballus', 'Septimius', 'Haeranes'] };
function brother(r: Run): Sworn {
  const f = he(r), w = f.name.split(' '), l = f.people === 'romans' ? FIRSTS.filter((x) => x !== w[0]).map((x) => [x, ...w.slice(1)].join(' ')) : (AFTER[f.people] ?? AFTER.pikes!).filter((x) => x !== f.name);
  return { name: draw(r, l), people: f.people, gift: f.gift, born: plus(f.born, 2), face: [f.face[0], (f.face[1] + 1) % 3], us: 0, him: 0, how: 'none', at: f.at, kin: f.name };
}

/** After a war: who he is from now on, and how it went between the two this time. */
export function meetSworn(r: Run, d: DuxIn | undefined): 'ran' | 'beat' | undefined {
  const x = d?.rival; if (!x) return undefined; const seen = r.house.foes.find((f) => f.name === x.name), met = d.met?.find((q) => q.name === x.name);
  if (!r.foe) { if (x.real) return undefined; r.foe = { name: x.name, people: seen?.people ?? 'tribes', gift: x.gift, born: seen?.born ?? 0, face: faceFor(r, own(r)), us: 0, him: 0, how: 'none', at: '' }; } if (r.foe.name !== x.name) return undefined;
  const f = r.foe; if (seen?.how === 'kept' || (seen?.how === 'freed' && d.freed?.includes(x.name))) { f.how = seen.how; f.at = seen.at; f.us++; return 'ran'; } if (!met) return undefined;
  f.how = met.how; f.at = met.at; if (met.how === 'fled') { f.us++; return 'ran'; } f.him++; return 'beat';
}
/** The letter that lies there after a war that was won. */
export function writeNote(r: Run): void {
  const l = Object.keys(NOTES) as LetterId[], read = (r.read ??= []), fits = (k: LetterId): boolean => (!NOTES[k].foe || !!r.foe) && k !== 'vow' && k !== 'kept' && k !== 'owed' && (NOTES[k].when?.(r) ?? true);
  const must = !r.foe ? undefined : r.foe.how === 'kept' ? 'kept' : r.foe.how === 'freed' ? 'owed' : !read.includes('vow') ? 'vow' : undefined, all = l.filter(fits), fresh = all.filter((k) => !read.includes(k)), some = fresh.length ? fresh : all, his = some.filter((k) => NOTES[k].foe), rest = some.filter((k) => !NOTES[k].foe), pool = !rest.length || (his.length && luck(r, 0.45)) ? his : rest;
  const id = must ?? (pool.length ? draw(r, pool) : undefined); if (!id) return; r.note = { id, ...(NOTES[id].foe ? {} : { face: faceFor(r, [...own(r), ...(r.foe ? [r.foe.face[0]] : [])]) }) }; if (!read.includes(id)) read.push(id);
}
export const noteOf = (r: Run): { from: string; foe: boolean; lines: string[]; ways: Reply[] } | undefined => { const d = r.note && NOTES[r.note.id]; return d && { from: d.from(r), foe: !!d.foe, lines: d.lines(r), ways: d.ways(r) }; };
export function answerNote(r: Run, i: number): boolean { const w = noteOf(r)?.ways[i]; if (!w || r.spoils || r.house.pick?.length) return false; delete r.note; const [text, good] = w.do(r); r.said = { text, ...(good ? { good: true as const } : {}) }; return true; }
/** What has passed between the two of them, in a line. */
export function between2(f: Sworn): string {
  if (!f.us && !f.him) return f.kin ? `He is the brother of ${f.kin}` : 'You have not met yet';
  return [f.us ? `You beat him ${times(f.us)}` : '', f.him ? `${f.us ? 'he beat you' : 'He beat you'} ${times(f.him)}` : ''].filter(Boolean).join(', ');
}
const times = (x: number): string => (x === 1 ? 'once' : x === 2 ? 'twice' : n(x, 'time'));
/** What he writes when the road is over. */
export const lastWord = (f: Sworn): string => (f.him > f.us ? 'I have your sword. It hangs where my sons can see it.' : f.him === f.us ? 'Nobody will ever know which of us was better.' : 'They beat you without me. I would have liked to be there.');
/** For set() in iter.ts: the bands and the silver of the answers. */
export function carry(r: Run, x: { silver: (n: number) => void; mine: (k: 'foot' | 'horse', n: number) => void; theirs: (n: number) => void; thin: () => void; health: (n: number) => void; lair: (s: 'ambush' | 'gate') => void }): void {
  const q = r.next; if (!q) return; if (q.mine) x.silver(q.mine); if (q.foot) x.mine('foot', q.foot); if (q.horse) x.mine('horse', q.horse); if (q.foe) x.theirs(q.foe); if (q.thin) x.thin(); if (q.health) x.health(q.health); if (q.lair) x.lair(q.lair); if (q.due) r.due = q.due; delete r.next;
}
