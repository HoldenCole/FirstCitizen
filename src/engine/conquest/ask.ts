// Conquest: what comes to a commander's tent and wants an answer (R735). News from the war itself, at most one in three turns and
// none twice in a war; a lesson after a victory; a prisoner and his price; an offer of peace. Each has two answers, with the
// price or the chance beside it, and nobody has to answer: when the turn ends, the second is taken for him. The words are
// short, and what they say is what is rolled.
import { rand } from '../rng';
import { shutRoad } from './boons';
import { GENERAL, learn, likes, release } from './honours';
import { bearing } from './orders';
import { power } from './proelium';
import { DUX, duxMorning } from './duxAsks';
import { TWISTS } from './twists';
import { end, FIRM, FULL, say, take, toWin } from './rules';
import { armiesOf, armyAt, CAP, dice, did, held, near, other, placeOf, sideOf, war, shortOf, type Army, type Ask, type Conquest, type Lesson, type Unit, type Who } from './state';

export interface Answer { name: string; say: string; /** why it cannot be given */ why?: string }
export interface Def { /** whom it helps: the one behind gets help, the one ahead gets trouble */ tone?: 1 | -1; find?: (c: Conquest) => Partial<Ask> | undefined; line: (c: Conquest, k: Ask) => string; a: (c: Conquest, k: Ask) => Answer; b: (c: Conquest, k: Ask) => Answer; yes: (c: Conquest, k: Ask) => void; no?: (c: Conquest, k: Ask) => void; /** what a sound general says: for the scripts */ wise: (c: Conquest, k: Ask) => boolean }

const mine = (c: Conquest): Army[] => armiesOf(c, c.me);
const his = (c: Conquest): Army[] => armiesOf(c, other(c.me));
const of = (c: Conquest, k: Ask): Army => c.armies.find((a) => a.id === k.army)!;
const at = (c: Conquest, k: string): string => placeOf(c, k).name;
const pay = (c: Conquest, n: number): string | undefined => (c.silver[c.me] < n ? `${n} silver, and you have ${c.silver[c.me]}` : undefined);
const roll = (c: Conquest, p: number): boolean => rand(dice(c)) < p;
const add = (a: Army | undefined, u: Unit): boolean => { if (!a || a.units.length >= CAP) return false; a.units.push(u); return true; };
const roomy = (c: Conquest, side: Who): Army | undefined => armiesOf(c, side).filter((a) => a.units.length < CAP).sort((x, y) => x.units.length - y.units.length)[0];
const tell = (c: Conquest, k: Ask, text: string, good: boolean): void => say(c, { at: k.at ?? mine(c)[0]?.at ?? held(c, c.me)[0], by: c.me, kind: 'word', text, good });
export const might = (c: Conquest, side: Who): number => armiesOf(c, side).reduce((n, a) => n + a.units.reduce((m, u) => m + power(u), 0) * bearing(a, false), 0);
const short = (n: string): string => shortOf(n);
/** By his last name, unless another general of yours has the same one. */
const called = (c: Conquest, k: Ask): string => { const a = of(c, k), n = a.chief.name; return c.armies.some((x) => x !== a && x.side === a.side && shortOf(x.chief.name) === shortOf(n)) ? n : shortOf(n); };

export const NEWS: Record<string, Def> = {
  horse: { tone: 1, find: (c) => { const k = Object.keys(c.towns).find((x) => c.towns[x].owner === 2 && placeOf(c, x).sends?.[0] === 'horse'), a = roomy(c, c.me); return k && a ? { at: k, army: a.id } : undefined; },
    line: (c, k) => `${placeOf(c, k.at!).folk} will lend you a band of horse.`, a: (c, k) => ({ name: 'Take them', say: `3 silver, and they ride to ${called(c, k)}`, why: pay(c, 3) }), b: () => ({ name: 'Send them away', say: '50%: they ride to him instead' }),
    yes: (c, k) => { c.silver[c.me] -= 3; add(of(c, k), { k: 'horse', men: 100, vet: 0, name: placeOf(c, k.at!).sends![1] }); tell(c, k, `${placeOf(c, k.at!).sends![1]} ride to ${of(c, k).chief.name}`, true); },
    no: (c, k) => { if (roll(c, 0.5) && add(roomy(c, other(c.me)), { k: 'horse', men: 100, vet: 0, name: placeOf(c, k.at!).sends![1] })) tell(c, k, `${placeOf(c, k.at!).folk} sent their horse to him`, false); }, wise: (c) => c.silver[c.me] >= 3 },
  pay: { tone: -1, find: (c) => { const a = mine(c).filter((x) => x.units.length >= 5).sort((x, y) => (x.chief.wins ?? 0) - (y.chief.wins ?? 0))[0]; return a ? { at: a.at, army: a.id } : undefined; },
    line: (c, k) => `${called(c, k)}'s men will not march without their pay.`, a: (c) => ({ name: 'Pay them', say: '4 silver, and every heart is higher', why: pay(c, 4) }), b: () => ({ name: 'Refuse', say: '45%: a band goes home' }),
    yes: (c, k) => { c.silver[c.me] -= 4; delete of(c, k).shaken; tell(c, k, `${of(c, k).chief.name}'s men are paid`, true); },
    no: (c, k) => { const a = of(c, k); if (roll(c, 0.45)) { const u = a.units.filter((x) => !x.title).sort((x, y) => power(x) - power(y))[0]; if (u && a.units.length > 1) a.units = a.units.filter((x) => x !== u); tell(c, k, `A band of ${a.chief.name}'s has gone home`, false); } else tell(c, k, 'They grumble, and stay', true); }, wise: (c) => c.silver[c.me] >= 6 },
  gate: { tone: 1, find: (c) => { for (const a of mine(c)) for (const n of [a.at, ...near(c, a.at).map((x) => x.to)]) if (c.towns[n].owner === other(c.me) && placeOf(c, n).rank === 'walls' && c.towns[n].garr >= 2 && !armyAt(c, n, other(c.me))) return { at: n }; return undefined; },
    line: (c, k) => `A man in ${at(c, k.at!)} will open a gate at night.`, a: (c) => ({ name: 'Pay him', say: '3 silver, 60%: the town is yours', why: pay(c, 3) }), b: () => ({ name: 'Do not trust him', say: 'the walls stay as they are' }),
    yes: (c, k) => { c.silver[c.me] -= 3; if (roll(c, 0.6)) take(c, c.me, k.at!); else { const t = c.towns[k.at!]; t.garr = Math.min(FULL.walls, t.garr + 1); tell(c, k, `He was found out: ${at(c, k.at!)} doubles its guards`, false); } }, wise: () => true },
  fever: { tone: -1, find: (c) => { const a = mine(c).filter((x) => x.units.length >= 5).sort((x, y) => y.units.length - x.units.length)[0]; return a ? { at: a.at, army: a.id } : undefined; },
    line: (c, k) => `There is fever in ${called(c, k)}'s camp.`, a: (c, k) => ({ name: 'Keep them in camp', say: `${called(c, k)} does not march this turn` }), b: () => ({ name: 'Leave the sick behind', say: 'one man in five is lost' }),
    yes: (c, k) => { of(c, k).steps = 0; tell(c, k, 'The fever burns out in the camp', true); }, no: (c, k) => { for (const u of of(c, k).units) u.men = Math.max(30, Math.round(u.men * 0.8)); tell(c, k, `${of(c, k).chief.name} leaves his sick behind`, false); }, wise: (c, k) => !his(c).some((h) => near(c, of(c, k).at).some((n) => n.to === h.at)) },
  standard: { tone: 1, find: (c) => { const l = c.lost?.find((x) => x.of === c.me), a = roomy(c, c.me); return l && a ? { who: l.title, army: a.id, at: a.at } : undefined; },
    line: (_c, k) => `A deserter has the standard of ${k.who!.replace(/^The /, 'the ')}.`, a: (c, k) => ({ name: 'Buy it back', say: `3 silver: ${called(c, k)} raises the band again`, why: pay(c, 3) }), b: () => ({ name: 'Hang him', say: '2 silver are found on him' }),
    yes: (c, k) => { c.silver[c.me] -= 3; const l = c.lost!.find((x) => x.title === k.who)!; c.lost = c.lost!.filter((x) => x !== l); add(of(c, k), { k: l.k, men: 70, vet: 1, title: l.title }); tell(c, k, `${l.title} stand in the line again`, true); }, no: (c) => { c.silver[c.me] += 2; }, wise: (c) => c.silver[c.me] >= 3 },
  corn: { find: (c) => { const k = held(c, c.me).find((x) => placeOf(c, x).port && !armyAt(c, x, other(c.me))); return k ? { at: k } : undefined; },
    line: (c, k) => `Corn ships have run into ${at(c, k.at!)}.`, a: () => ({ name: 'Send it to the camps', say: 'fifteen men in a hundred come back to every band' }), b: () => ({ name: 'Sell it', say: '4 silver' }),
    yes: (c, k) => { for (const a of mine(c)) for (const u of a.units) u.men = Math.min(100, u.men + 15); tell(c, k, 'There is bread in every camp', true); }, no: (c) => { c.silver[c.me] += 4; }, wise: (c) => mine(c).reduce((n, a) => n + a.units.reduce((m, u) => m + Math.min(15, 100 - u.men), 0), 0) > 150 },
  hulls: { tone: 1, find: (c) => { if (!war(c).lanes.length) return undefined; /* no ships in a war without a sea (R848) */ const k = held(c, c.me).find((x) => placeOf(c, x).port); return k && c.ships[c.me] <= 6 ? { at: k } : undefined; },
    line: (c, k) => `The shipowners of ${at(c, k.at!)} offer two hulls.`, a: (c) => ({ name: 'Hire them', say: '3 silver, two ships', why: pay(c, 3) }), b: () => ({ name: 'Let them trade', say: 'he hires one of them' }),
    yes: (c) => { c.silver[c.me] -= 3; c.ships[c.me] += 2; }, no: (c) => { c.ships[other(c.me)]++; }, wise: (c) => c.silver[c.me] >= 5 && c.ships[c.me] <= c.ships[other(c.me)] },
  youth: { tone: 1, find: (c) => { const a = mine(c).find((x) => x.units.length < CAP && c.towns[x.at].owner === c.me && placeOf(c, x.at).rank !== 'open' && c.towns[x.at].garr >= 2); return a ? { at: a.at, army: a.id } : undefined; },
    line: (c, k) => `The watch of ${at(c, k.at!)} asks to march with you.`, a: (c, k) => ({ name: 'Take them', say: `a band for ${called(c, k)}, and one less on the walls` }), b: () => ({ name: 'They hold the wall', say: 'one band more on it' }),
    yes: (c, k) => { c.towns[k.at!].garr--; add(of(c, k), { k: 'foot', men: 90, vet: 0 }); }, no: (c, k) => { const t = c.towns[k.at!]; t.garr = Math.min(FULL[placeOf(c, k.at!).rank], t.garr + 1); }, wise: () => true },
  call: { find: (c) => (c.turn + 3 <= c.of ? {} : undefined), line: () => 'At home they ask for a victory.', a: () => ({ name: 'Promise them one', say: 'win within 3 turns: 6 silver. If not, 4 are lost' }), b: () => ({ name: 'Promise nothing', say: 'they send 2 silver less' }),
    yes: (c) => { c.vow = { until: c.turn + 3, won: c.tally.won }; }, no: (c) => { c.silver[c.me] = Math.max(0, c.silver[c.me] - 2); }, wise: () => true },
  exchange: { find: (c) => (back(c, c.me) + back(c, other(c.me)) > 60 && back(c, c.me) > 15 ? {} : undefined), line: (c) => `${sideOf(c, other(c.me)).name} will exchange prisoners.`, a: (c) => ({ name: 'Agree', say: `${bands(back(c, c.me))} for you, ${bands(back(c, other(c.me)))} for him` }), b: () => ({ name: 'Keep his men', say: 'nobody comes home' }),
    yes: (c, k) => { for (const a of c.armies) for (const u of a.units) u.men = Math.min(100, u.men + 25); tell(c, k, 'The prisoners come home', true); }, wise: (c) => back(c, c.me) >= back(c, other(c.me)) },
  bridge: { find: (c) => { for (const a of mine(c)) for (const n of near(c, a.at)) if (!n.sea && c.towns[n.to].owner !== c.me && !shutRoad(c, a.at, n.to, false)) return { at: a.at, who: n.to }; return undefined; },
    line: (c, k) => `The bridge between ${at(c, k.at!)} and ${at(c, k.who!)} is down.`, a: (c) => ({ name: 'Mend it', say: '2 silver, and the road is open', why: pay(c, 2) }), b: () => ({ name: 'Leave it', say: 'no way over for 2 turns, for him either' }),
    yes: (c) => { c.silver[c.me] -= 2; }, no: (c, k) => { c.shut = { a: k.at!, b: k.who!, until: c.turn + 2 }; }, wise: (c, k) => { const h = armyAt(c, k.who!, other(c.me)); return c.silver[c.me] >= 4 && !h; } },
  rising: { tone: 1, find: (c) => { const k = held(c, other(c.me)).filter((x) => placeOf(c, x).rank === 'open' && !armyAt(c, x)).sort((x, y) => Number(placeOf(c, y).of === c.me) - Number(placeOf(c, x).of === c.me) || placeOf(c, y).worth - placeOf(c, x).worth)[0]; return k ? { at: k } : undefined; },
    line: (c, k) => `${at(c, k.at!)} is ready to rise against him.`, a: (c) => ({ name: 'Send them arms', say: '3 silver, 60%: the place is yours', why: pay(c, 3) }), b: () => ({ name: 'Tell them to wait', say: 'nobody is hanged' }),
    yes: (c, k) => { c.silver[c.me] -= 3; if (roll(c, 0.6)) take(c, c.me, k.at!); else { c.towns[k.at!].poor = c.turn + 3; tell(c, k, `The rising in ${at(c, k.at!)} is put down`, false); } }, wise: () => true },
  tribute: { tone: -1, find: (c) => { const k = held(c, c.me).filter((x) => placeOf(c, x).of !== c.me && !armyAt(c, x) && placeOf(c, x).rank !== 'seat')[0]; return k ? { at: k } : undefined; },
    line: (c, k) => `${at(c, k.at!)} will not bear you much longer.`, a: (c) => ({ name: 'Give back their taxes', say: '3 silver, and they stay quiet', why: pay(c, 3) }), b: () => ({ name: 'Give them nothing', say: '45%: they go back to their friends' }),
    yes: (c) => { c.silver[c.me] -= 3; }, no: (c, k) => { if (!roll(c, 0.45)) { tell(c, k, `${at(c, k.at!)} mutters, and stays`, true); return; } const p = placeOf(c, k.at!), t = c.towns[k.at!]; t.owner = p.of; t.garr = p.rank === 'open' ? (p.of === 2 ? 2 : 0) : 2; delete t.poor; say(c, { at: k.at!, by: p.of, kind: 'take', text: `${p.name} shuts its gates to you`, good: false }); }, wise: (c) => c.silver[c.me] >= 3 },
  discharge: { tone: -1, find: (c) => { for (const a of mine(c)) { const u = a.units.find((x) => x.title && x.k !== 'beasts'); if (u) return { army: a.id, at: a.at, who: u.title! }; } return undefined; },
    line: (_c, k) => `${k.who} have served their years.`, a: (c) => ({ name: 'Promise them land', say: '3 silver, and they stay', why: pay(c, 3) }), b: () => ({ name: 'Send them home', say: 'recruits come in their place' }),
    yes: (c) => { c.silver[c.me] -= 3; }, no: (c, k) => { const u = of(c, k).units.find((x) => x.title === k.who); if (u) { delete u.title; u.vet = 0; u.men = 100; } }, wise: (c) => c.silver[c.me] >= 3 },
  thunder: { find: (c) => { const a = mine(c).filter((x) => x.steps > 0)[0]; return a && !c.strat[c.me] ? { at: a.at, army: a.id } : undefined; },
    line: (c, k) => `Lightning has struck ${called(c, k)}'s standards.`, a: () => ({ name: 'Halt and sacrifice', say: 'no march this turn, and a good omen in hand' }), b: () => ({ name: 'Laugh at it', say: '40%: his men are shaken for 2 turns' }),
    yes: (c, k) => { of(c, k).steps = 0; c.strat[c.me] ??= 'omen'; }, no: (c, k) => { if (roll(c, 0.4)) { of(c, k).shaken = c.turn + 2; tell(c, k, `${of(c, k).chief.name}'s men are shaken`, false); } else tell(c, k, 'Nobody speaks of it again', true); }, wise: (c, k) => !his(c).some((h) => h.at === of(c, k).at) },
  turncoats: { tone: 1, find: (c) => { for (const a of mine(c)) for (const n of near(c, a.at)) { const h = armyAt(c, n.to, other(c.me)); if (h && a.units.length < CAP && h.units.length > 2 && h.units.some((u) => u.k === 'horse' && !u.title)) return { army: a.id, at: h.at, n: h.id }; } return undefined; },
    line: (c, k) => `Some of ${short(c.armies.find((a) => a.id === k.n)!.chief.name)}'s horse want to come over.`, a: () => ({ name: 'Let them in', say: '70%: a band of his is yours; if not, shaken men' }), b: () => ({ name: 'Send them back bound', say: 'he pays 2 silver for them' }),
    yes: (c, k) => { const h = c.armies.find((a) => a.id === k.n), u = h?.units.find((x) => x.k === 'horse' && !x.title); if (h && u && roll(c, 0.7)) { h.units = h.units.filter((x) => x !== u); add(of(c, k), { k: 'horse', men: u.men, vet: u.vet, name: u.name ?? sideOf(c, other(c.me)).units.horse }); tell(c, k, `His horse ride over to ${of(c, k).chief.name}`, true); } else { of(c, k).shaken = c.turn + 2; tell(c, k, 'They came as deserters, and stabbed the sentries', false); } }, no: (c) => { const n = Math.min(2, c.silver[other(c.me)]); c.silver[c.me] += n; c.silver[other(c.me)] -= n; }, wise: () => true },
};
const back = (c: Conquest, side: Who): number => armiesOf(c, side).reduce((n, a) => n + a.units.reduce((m, u) => m + Math.min(25, 100 - u.men), 0), 0);
const bands = (n: number): string => { const x = Math.round(n / 50) / 2; return x < 0.5 ? 'a few men' : x === 0.5 ? 'half a band' : x === 1 ? 'a band' : `${x === Math.floor(x) ? x : `${Math.floor(x)}½`} bands`; };

/** What he says who has come again in every war, by how the two last parted (R788). */
export const CHAINS: Record<string, string> = { fled: 'You again. This time I did not run.', beat: 'Last time I saw your back.', freed: 'You let me go once. Was it worth it?', kept: 'I know your chains already.', none: 'So this is your face.' };
/** What is no news, but wants an answer. */
const OTHER: Record<string, Def> = {
  lesson: { line: (c, k) => `${of(c, k).chief.name} has learnt from this battle.`, a: (_c, k) => LESSONS[k.pick![0]], b: (_c, k) => LESSONS[k.pick![1]], yes: (c, k) => learn(of(c, k), k.pick![0]), no: (c, k) => learn(of(c, k), k.pick![1]), wise: (_c, k) => likes(k.pick!) === k.pick![0] },
  ransom: { line: (_c, k) => `They will sell you ${k.who}.`, a: (c, k) => ({ name: 'Buy him free', say: `${k.n} silver, and he can lead again`, why: pay(c, k.n!) }), b: () => ({ name: 'Leave him', say: 'his war is over' }), yes: (c, k) => { c.silver[c.me] -= k.n!; c.silver[other(c.me)] += k.n!; release(c, k.who!); }, wise: (c, k) => k.n === GENERAL && c.silver[c.me] >= 9 },
  captive: { line: (_c, k) => `They will pay for ${k.who}.`, a: (_c, k) => ({ name: 'Sell him back', say: `${k.n} silver, and he leads again` }), b: () => ({ name: 'Keep him', say: 'his war is over' }), yes: (c, k) => { const n = Math.min(k.n!, c.silver[other(c.me)]); c.silver[c.me] += n; c.silver[other(c.me)] -= n; release(c, k.who!); }, wise: (_c, k) => k.n !== GENERAL },
  chains: { line: (c, k) => `${shortOf(k.who!)}, in chains: “${CHAINS[c.dux?.rival?.was?.how ?? 'none'] ?? CHAINS.none}”`, a: () => ({ name: 'Let him go', say: 'he leads again, and he owes you his life' }), b: () => ({ name: 'Keep him', say: 'his war is over, and he will not forget' }), yes: (c, k) => release(c, k.who!), wise: () => false },
  // in a life a great war has its last day (vita.ts): there he does not ask, he comes to it
  peace: { line: (c) => { const n = sideOf(c, other(c.me)).name, one = !/^The /.test(n); return war(c).finale ? `${n} ${one ? 'gathers' : 'gather'} every man for one last battle.` : `${n} ${one ? 'asks' : 'ask'} for peace.`; }, a: (c) => (war(c).finale ? { name: 'Meet him', say: `the war comes to its last day: ${war(c).finale}` } : { name: 'Grant it', say: 'the war is won, here and now' }), b: () => ({ name: 'Fight on', say: `he will not ask again for 4 turns` }), yes: (c) => end(c, c.me, 'terms'), no: (c) => { (c.heard ??= []).push(`peace${c.turn}`); }, wise: () => true },
  yield: { line: (c) => `${sideOf(c, other(c.me)).name} ${/^The /.test(sideOf(c, other(c.me)).name) ? 'offer' : 'offers'} you terms.`, a: () => ({ name: 'Accept them', say: 'the war is lost, and your men go home' }), b: () => ({ name: 'Never', say: `every man at home takes up arms: a band for each army` }), yes: (c) => end(c, other(c.me), 'terms'), no: (c) => { for (const a of mine(c)) add(a, { k: 'foot', men: 80, vet: 0 }); (c.heard ??= []).push(`peace${c.turn}`); }, wise: () => false },
};
/** A lesson in its own words. */
export const LESSONS: Record<Lesson, Answer> = {
  foot: { name: 'The foot', say: 'his foot stands better in the line' }, horse: { name: 'The horse', say: 'his horse is worth a third more' }, walls: { name: 'Walls', say: 'a wall counts for less than half' }, march: { name: 'The road', say: 'he marches two places a turn' }, store: { name: 'Bread', say: 'his men are never hungry, nor cold' }, voice: { name: 'His voice', say: 'broken men stand again when he calls' },
  rock: { name: 'The spade', say: 'his men dig in wherever they stop' }, snare: { name: 'The ambush', say: 'he can hide an army on open ground' }, purse: { name: 'The spoils', say: '2 silver more for every victory' }, care: { name: 'The wounded', say: 'two in five of the lost come back' },
};
export const defOf = (id: string): Def => NEWS[id] ?? OTHER[id] ?? DUX[id];
/** An ask whose army or place is no longer what it was is not put. */
const stands = (c: Conquest, k: Ask): boolean => !!defOf(k.id) && (k.army === undefined || c.armies.some((a) => a.id === k.army && a.side === c.me)) && (k.id !== 'turncoats' || c.armies.some((a) => a.id === k.n));
export function asked(c: Conquest): Ask | undefined { if (c.phase !== 'mine' || c.fight) return undefined; while (c.asks?.length && !stands(c, c.asks[0])) c.asks.shift(); return c.asks?.[0]; }
export function answer(c: Conquest, yes: boolean): boolean {
  const k = asked(c); if (!k) return false; const d = defOf(k.id); if (yes && d.a(c, k).why) return false;
  c.asks!.shift(); did(c, c.me, `${yes ? 'yes' : 'no'}`); if (yes) d.yes(c, k); else d.no?.(c, k); return true;
}
/** The turn is over, and nobody has answered: the second answer. What a man has learnt is his for the whole war, and waits for a word (R752); where two play, the better one is taken. */
export function closeAsks(c: Conquest): void {
  const keep = c.two ? [] : (c.asks ?? []).filter((k) => k.id === 'lesson'); if (keep.length) c.asks = c.asks!.filter((k) => k.id !== 'lesson');
  for (let k = asked(c); k; k = asked(c)) answer(c, k.id === 'lesson' && defOf(k.id).wise(c, k));
  if (keep.length && c.phase !== 'over') c.asks = [...keep, ...(c.asks ?? [])];
}
/** What a script says. */
export function answerWell(c: Conquest): void { for (let k = asked(c), n = 0; k && n < 9; k = asked(c), n++) { const w = defOf(k.id).wise(c, k); if (!answer(c, w)) answer(c, false); } }

/** How far your side is ahead, from -1 to 1: places, and men in the field. */
export const ahead = (c: Conquest): number => { const m = held(c, c.me).length, h = held(c, other(c.me)).length, a = might(c, c.me), b = might(c, other(c.me)); return ((m - h) / Math.max(1, m + h) + (a - b) / Math.max(1, a + b)) / 2; };
export const FIRST = 3, EVERY = 3, /** for so many turns three places in four are held, and the other side asks for peace */ GRIP = 4;
/** The morning of a turn of yours: a promise falls due, somebody asks for peace, or there is news. */
export function morning(c: Conquest): void {
  if (c.column) return; // what is asked in the camp is asked of the general (legatus.ts)
  const v = c.vow; if (v) { if (c.tally.won > v.won) { c.silver[c.me] += 6; delete c.vow; say(c, { at: held(c, c.me)[0], by: c.me, kind: 'word', text: 'You promised a victory, and kept your word: 6 silver', good: true }); } else if (c.turn >= v.until) { c.silver[c.me] = Math.max(0, c.silver[c.me] - 4); delete c.vow; say(c, { at: held(c, c.me)[0], by: c.me, kind: 'word', text: 'The victory that you promised has not come: 4 silver less', good: false }); } }
  const last = Math.max(0, ...(c.heard ?? []).filter((x) => /^peace\d/.test(x)).map((x) => Number(x.slice(5)))), x = ahead(c);
  const life = !!war(c).months, from = life ? 5 : Math.max(FIRM, Math.round(c.of * 0.375)); // Rome gave no terms to Spartacus
  if (c.turn >= from && c.turn - last >= 4 && !TWISTS[c.war]?.goal) {
    // the longer it has lasted, the sooner a beaten side has had enough
    const long = c.turn - from, lead = 0.34 - 0.012 * long, men = 1.7 - 0.045 * long, enough = toWin(c) - (long > 4 ? 3 : 2);
    const m = held(c, c.me).length, h = held(c, other(c.me)).length;
    // held down for long enough, a side gives in, whoever won the last battle (R785): twelve places of fifteen used to be ten more turns of nothing
    c.grip = (m >= Object.keys(c.towns).length * 0.75 || m >= toWin(c) - 1 && m >= h * 3 /* eleven to three (R789) */) && x > 0 ? (c.grip ?? 0) + 1 : 0; const he = sideOf(c, other(c.me)).name, many = /^The /.test(he);
    if (c.grip === GRIP - 2) say(c, { at: held(c, other(c.me))[0] ?? held(c, c.me)[0], by: c.me, kind: 'word', text: `Two turns more, and ${he.replace(/^The /, 'the ')} ${many ? 'ask' : 'asks'} for peace`, good: true });
    if (c.grip >= GRIP) { (c.asks ??= []).push({ id: 'peace' }); return; }
    if (x > lead && m >= enough && might(c, c.me) > men * might(c, other(c.me)) && c.fresh !== undefined && c.turn - c.fresh <= 2 /* nobody asks for peace of a man whom he has just beaten (R777) */) {
      // the first time he has an answer other than peace, as you have
      if (c.level !== 'easy' && !c.heard?.includes('rally')) { const w = sideOf(c, other(c.me)); (c.heard ??= []).push('rally', `peace${c.turn}`); for (const a of armiesOf(c, other(c.me))) add(a, { k: 'foot', men: 80, vet: 0 }); say(c, { at: held(c, other(c.me))[0] ?? held(c, c.me)[0], by: other(c.me), kind: 'word', text: `${w.name} ${/^The /.test(w.name) ? 'want' : 'wants'} no peace: every man takes up arms`, good: false }); }
      else { (c.asks ??= []).push({ id: 'peace' }); return; }
    } else
    if (!life && x < -lead && h >= enough && might(c, other(c.me)) > men * might(c, c.me)) { (c.asks ??= []).push({ id: 'yield' }); return; }
  }
  if (duxMorning(c) || c.turn < FIRST || c.turn % EVERY || (c.asks?.length ?? 0) > 1) return;
  const l = Object.keys(NEWS).filter((id) => !c.heard?.includes(id)).map((id) => ({ id, k: NEWS[id].find!(c), w: 1 + (NEWS[id].tone ?? 0) * -clampTo(x * 2.2) })).filter((q) => q.k && q.w > 0.05), sum = l.reduce((n, q) => n + q.w, 0);
  let r = rand(dice(c)) * sum; const got = l.find((q) => (r -= q.w) <= 0) ?? l[l.length - 1]; if (!got) return;
  (c.heard ??= []).push(got.id); (c.asks ??= []).push({ id: got.id, ...got.k });
}
const clampTo = (v: number): number => Math.max(-0.95, Math.min(0.95, v));
