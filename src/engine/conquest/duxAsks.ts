// Conquest (R740): what only the player's own commander is asked in his tent: by the man who ran from him, by his son, by the
// great man whom he serves, by the doctor. They are put like the news of the war (ask.ts, one answer or the other, the price
// beside it), each once in a war, on mornings when there is no other news. Which come is drawn, and depends on who he is.
import type { Gift } from '../../data/conquest';
import { rand } from '../rng';
import type { Def } from './ask';
import { between, GROWN, plus } from './dux';
import { take } from './rules';
import { bodyOf, duxArmy, partedLine, SON } from './duxWar';
import { armyAt, CAP, dice, held, near, other, placeOf, sideOf, yearAt, type Army, type Ask, type Conquest } from './state';

const last = (t: string): string => (/^(The|A) /.test(t) ? t : t.split(',')[0].replace(/ the (Great|Frank)$/, '').split(' ').pop()!);
const say = (c: Conquest, at: string, text: string, good: boolean): void => { c.news.push({ at, by: c.me, kind: 'word', text, good }); if (c.news.length > 24) c.news.shift(); };
const he = (c: Conquest): string => last(c.dux!.name);
const mine = (c: Conquest): Army => duxArmy(c)!;
const roll = (c: Conquest, p: number): boolean => rand(dice(c)) < p;
const pay = (c: Conquest, n: number): string | undefined => (c.silver[c.me] < n ? `${n} silver, and you have ${c.silver[c.me]}` : undefined);
const rivals = (c: Conquest): Army | undefined => { const r = c.dux?.rival; return r && c.armies.find((a) => a.side !== c.me && (a.chief.name === r.name || a.aide?.name === r.name)); };
/** a walled town of theirs, the one nearest to a man */
const wallNear = (c: Conquest, a: Army): string | undefined => [a.at, ...near(c, a.at).map((n) => n.to)].find((k) => c.towns[k].owner === a.side && placeOf(c, k).rank === 'walls' && c.towns[k].garr > 0 && (!armyAt(c, k) || k === a.at));
/** what the great man would have: a place of theirs beside an army that he is with, or two steps off */
const wanted = (c: Conquest): string | undefined => { const a = mine(c), l = near(c, a.at).map((n) => n.to), far = l.flatMap((k) => near(c, k).map((n) => n.to)); return [...l, ...far].find((k) => c.towns[k].owner === other(c.me) && placeOf(c, k).rank !== 'seat'); };
export const VOW = 4;

export const DUX: Record<string, Def & { when?: (c: Conquest) => boolean }> = {
  rival: { find: (c) => { const r = c.dux!.rival, a = rivals(c); return r?.was && r.was.how !== 'freed' && !r.hunts && a && a.chief.name === r.name ? { who: r.name, at: a.at } : undefined; },
    line: (c) => partedLine(c.dux!.rival!), a: () => ({ name: 'Let him know where you are', say: 'he leaves his post, and comes for you' }), b: () => ({ name: 'Keep it from him', say: 'he stays where he was put' }),
    yes: (c, k) => { c.dux!.rival!.hunts = true; say(c, k.at!, `${k.who} knows that ${he(c)} is here`, true); }, wise: () => false },
  freed: { find: (c) => { const r = c.dux!.rival, a = rivals(c); return r?.was?.how === 'freed' && a ? { who: r.name, at: a.at, ...(wallNear(c, a) ? { army: undefined } : {}) } : undefined; },
    line: (c) => partedLine(c.dux!.rival!), a: (c) => { const a = rivals(c), k = a && wallNear(c, a); return { name: 'Remind him of it', say: k ? `55%: ${placeOf(c, k).name} opens a gate; if not, he is found out` : 'he has no town to give', ...(k ? {} : { why: 'He has no town to give' }) }; }, b: () => ({ name: 'Ask for nothing', say: 'he keeps one band out of the war' }),
    yes: (c, k) => { const a = rivals(c), t = a && wallNear(c, a); if (!a || !t) return; if (roll(c, 0.55)) { say(c, t, `${k.who} pays what he owed: a gate stands open`, true); if (armyAt(c, t, a.side)) c.towns[t].garr = Math.max(1, c.towns[t].garr - 2); else take(c, c.me, t); } else { say(c, a.at, `${k.who} was found out, and leads nobody now`, false); if (a.chief.name === k.who) { a.chief = { name: sideOf(c, a.side).minor ?? 'Another man', health: 100 }; a.units.push(...(a.units.length < CAP ? [{ k: 'foot' as const, men: 100, vet: 0 }] : [])); } else delete a.aide; } },
    no: (c, k) => { const a = rivals(c), u = a?.units.filter((x) => !x.title)[0]; if (a && u && a.units.length > 2) { a.units = a.units.filter((x) => x !== u); say(c, a.at, `A band of ${k.who}'s has not come to the muster`, true); } }, wise: (c) => { const a = rivals(c); return !!a && !!wallNear(c, a); } },
  son: { find: (c) => { const s = c.dux!.son, a = mine(c); return s && !s.here && !s.fell && between(s.born, yearAt(c)) >= GROWN && a.chief.name === c.dux!.name && !a.aide ? { who: s.name, at: a.at } : undefined; },
    line: (c, k) => `Your son ${k.who!.split(' ')[0]} is ${between(c.dux!.son!.born, yearAt(c))}, and wants to come.`, a: () => ({ name: 'Take him with you', say: `he rides beside you; in a lost battle, ${Math.round(SON * 100)}% he falls` }), b: () => ({ name: 'He stays at home', say: 'the house has somebody after you' }),
    yes: (c, k) => { const s = c.dux!.son!; s.here = true; mine(c).aide = { name: s.name, gift: s.gift }; c.hired.push(s.name); say(c, k.at!, `${k.who!.split(' ')[0]} has come with two horses and too much baggage`, true); }, wise: () => false },
  order: { find: (c) => { const a = mine(c), k = c.dux!.role === 0 && a.aide?.name === c.dux!.name && a.chief.general ? wanted(c) : undefined; return k ? { at: k } : undefined; },
    line: (c, k) => `${last(sideOf(c, c.me).general.name)} asks you for ${placeOf(c, k.at!).name}.`, a: () => ({ name: 'Promise it', say: `take it within ${VOW} turns, or he speaks against you at home` }), b: (c) => ({ name: 'Call it folly', say: canPart(c) ? '50%: he laughs; if not, he sends you off with two bands' : 'he does not ask you again' }),
    yes: (c, k) => { c.dux!.vow = { at: k.at!, until: c.turn + VOW }; },
    no: (c, k) => { const a = mine(c), to = canPart(c); if (to && roll(c, 0.5)) { const l = a.units.filter((u) => u.k === 'foot').slice(-2); a.units = a.units.filter((u) => !l.includes(u)); delete a.aide; c.armies.push({ id: c.next++, side: c.me, at: to, units: l, chief: { name: c.dux!.name, gift: c.dux!.gift, health: c.dux!.body.health }, steps: 1 }); bodyOf(c); say(c, to, `${he(c)} is alone at ${placeOf(c, to).name}, with two bands`, false); } else say(c, k.at!, `${last(sideOf(c, c.me).general.name)} laughs, and keeps you at his table`, true); }, wise: () => true },
  doctor: { when: (c) => (bodyOf(c)?.health ?? 100) < 62, find: (c) => ((bodyOf(c)?.health ?? 100) < 62 ? { at: mine(c).at } : undefined),
    line: () => 'The doctor wants you out of the saddle.', a: (c) => ({ name: 'Lie still', say: `${last(mine(c).chief.name)}'s army does not march; health +30` }), b: () => ({ name: 'Ride', say: 'the wound will never close as it should' }),
    yes: (c) => { mine(c).steps = 0; const b = bodyOf(c)!; b.health = Math.min(100, b.health + 30); }, no: (c, k) => { c.dux!.hurts.push(placeOf(c, k.at!).name, placeOf(c, k.at!).name); }, wise: () => true },
  spoils: { find: (c) => { const n = c.dux!.took[c.dux!.took.length - 1], k = n ? Object.keys(c.towns).find((x) => placeOf(c, x).name === n && placeOf(c, x).rank !== 'open') : undefined; return k ? { at: k } : undefined; },
    line: (c, k) => `The spoils of ${placeOf(c, k.at!).name}: who shall have them?`, a: () => ({ name: 'His men', say: 'twenty men in a hundred come back to every band' }), b: () => ({ name: 'His house', say: '4 silver, kept for the next war' }),
    yes: (c) => { for (const u of mine(c).units) u.men = Math.min(100, u.men + 20); }, no: (c) => { c.dux!.silver += 4; }, wise: (c) => mine(c).units.reduce((n, u) => n + 100 - u.men, 0) > 90 },
  soldier: { find: (c) => (c.dux!.past?.length ? { who: c.dux!.past[Math.floor(rand(dice(c)) * c.dux!.past.length)], at: mine(c).at } : undefined),
    line: (_c, k) => `A man with one arm says that he was at ${k.who!.replace(/^The /, 'the ')}.`, a: (c) => ({ name: 'Give him a farm', say: '2 silver: a band of his friends joins you', why: pay(c, 2) ?? (mine(c).units.length >= CAP ? 'The army is full' : undefined) }), b: () => ({ name: 'Let him teach the recruits', say: 'your greenest band has won a battle, or fights like it' }),
    yes: (c) => { c.silver[c.me] -= 2; mine(c).units.push({ k: 'foot', men: 75, vet: 1 }); }, no: (c) => { const u = mine(c).units.filter((x) => x.vet < 2).sort((x, y) => x.vet - y.vet)[0]; if (u) u.vet++; }, wise: (c) => c.silver[c.me] >= 4 && mine(c).units.length < CAP },
  crowd: { find: (c) => (c.dux!.role > 0 && c.tally.won >= 2 && c.dux!.won >= 1 ? { at: mine(c).at } : undefined),
    line: (c) => `The men have begun to sing about ${he(c)}.`, a: (c) => ({ name: 'Let them sing', say: `they stand better; ${last(sideOf(c, c.me).general.name)} hears of it` }), b: () => ({ name: 'Stop it', say: 'the great man is grateful, and pays 3 silver' }),
    yes: (c) => { const u = mine(c).units.filter((x) => !x.title && x.vet < 2); for (const x of u.slice(0, 2)) x.vet++; c.dux!.favour--; }, no: (c) => { c.silver[c.me] += 3; c.dux!.favour++; }, wise: () => true },
  teacher: { find: (c) => { const s = c.dux!.son, age = s ? between(s.born, yearAt(c)) : 0; return s && !s.here && !s.fell && age >= 7 && age < GROWN ? { who: s.name, at: mine(c).at, n: Math.floor(rand(dice(c)) * 3) } : undefined; },
    line: (c, k) => `Your son ${k.who!.split(' ')[0]} is ${between(c.dux!.son!.born, yearAt(c))}. Who shall teach him?`, a: (_c, k) => ({ name: SCHOOL[k.n! * 2][1], say: SCHOOL[k.n! * 2][2] }), b: (_c, k) => ({ name: SCHOOL[k.n! * 2 + 1][1], say: SCHOOL[k.n! * 2 + 1][2] }),
    yes: (c, k) => { c.dux!.son!.gift = SCHOOL[k.n! * 2][0]; }, no: (c, k) => { c.dux!.son!.gift = SCHOOL[k.n! * 2 + 1][0]; }, wise: () => true },
  stranger: { find: (c) => (c.dux!.favour <= 0 ? { at: mine(c).at } : undefined),
    line: () => 'A stranger puts five pieces of silver on your table.', a: (c) => ({ name: 'Be slow this season', say: `5 silver for your house; ${last(mine(c).chief.name)} stays where he is; 30%: it comes out` }), b: () => ({ name: 'Tie him up', say: 'he names a man in their camp: a stratagem for you' }),
    yes: (c) => { mine(c).steps = 0; c.dux!.silver += 5; if (roll(c, 0.3)) { c.dux!.favour -= 2; say(c, mine(c).at, `The whole camp knows what ${he(c)} was paid`, false); } }, no: (c) => { c.strat[c.me] ??= 'ambush'; }, wise: () => false },
  shepherd: { find: (c) => { const a = mine(c), f = near(c, a.at).map((n) => armyAt(c, n.to, other(c.me))).find(Boolean); return a.steps > 0 && f && c.towns[a.at].owner === c.me ? { at: a.at, army: f.id } : undefined; },
    line: () => 'A shepherd knows a path that is on no map.', a: () => ({ name: 'Go with him', say: 'one step more now; 25%: one man in ten is lost' }), b: (c, k) => ({ name: 'Send him to the others', say: `${last(c.armies.find((x) => x.id === k.army)?.chief.name ?? 'He')}'s men will walk all night, and be tired` }),
    yes: (c) => { const a = mine(c); a.steps++; if (roll(c, 0.25)) { for (const u of a.units) u.men = Math.max(20, u.men - 10); say(c, a.at, 'The path ends in a marsh', false); } }, no: (c, k) => { const f = c.armies.find((x) => x.id === k.army); if (f) f.tired = true; }, wise: (c) => mine(c).units.length > 3 },
  fires: { find: (c) => { const a = mine(c), k = near(c, a.at).find((n) => armyAt(c, n.to, other(c.me))); return k && !c.strat[c.me] && (bodyOf(c)?.health ?? 0) > 60 ? { at: k.to } : undefined; },
    line: (c, k) => `Their fires burn at ${placeOf(c, k.at!).name}, and you cannot sleep.`, a: () => ({ name: 'Ride out and count them', say: '70%: an ambush can be laid; if not, a spear, health −25' }), b: () => ({ name: 'Walk round your own', say: 'your men have seen you: your weakest band fills up' }),
    yes: (c, k) => { if (roll(c, 0.7)) { c.strat[c.me] = 'ambush'; say(c, k.at!, `${he(c)} knows where they sleep`, true); } else { const b = bodyOf(c)!; b.health = Math.max(5, b.health - 25); c.dux!.hurts.push(placeOf(c, k.at!).name); say(c, k.at!, `${he(c)} comes back across his saddle`, false); } }, no: (c) => { const u = [...mine(c).units].sort((x, y) => x.men - y.men)[0]; if (u) u.men = Math.min(100, u.men + 35); }, wise: () => false },
  van: { find: (c) => { const b = c.armies.find((x) => x.side === c.me && x !== mine(c) && x.steps > 0); return c.dux!.role > 0 && b && mine(c).steps > 0 ? { who: b.chief.name, army: b.id, at: b.at } : undefined; },
    line: (_c, k) => `${last(k.who!)} says that he should go first, and not you.`, a: (c, k) => ({ name: 'Let him', say: `${last(k.who!)} marches one step more; ${he(c)} stays` }), b: (c, k) => ({ name: 'Nobody goes before you', say: `${he(c)} marches one step more; ${last(k.who!)} stays` }),
    yes: (c, k) => { const b = c.armies.find((x) => x.id === k.army); if (b) { b.steps++; mine(c).steps = 0; } }, no: (c, k) => { const b = c.armies.find((x) => x.id === k.army); if (b) { b.steps = 0; mine(c).steps++; } }, wise: () => true },
  patron: { find: (c) => { const n = c.dux!.took.find((x) => Object.keys(c.towns).some((k) => placeOf(c, k).name === x && c.towns[k].owner === c.me && placeOf(c, k).rank === 'walls')), k = n && Object.keys(c.towns).find((x) => placeOf(c, x).name === n); return k ? { at: k } : undefined; },
    line: (c, k) => `${placeOf(c, k.at!).name} asks ${he(c)} to speak for it at home.`, a: () => ({ name: 'Speak for it', say: 'two bands more on its walls; it pays nothing for four turns' }), b: () => ({ name: 'Let it pay like the rest', say: '3 silver now' }),
    yes: (c, k) => { const t = c.towns[k.at!]; t.garr = Math.min(6, t.garr + 2); t.poor = c.turn + 4; }, no: (c) => { c.silver[c.me] += 3; }, wise: () => false },
};
/** Who teaches a boy, and what he will be good at: two and two are set against each other. */
const SCHOOL: [Gift, string, string][] = [['horse', 'An old rider', 'he will have better horse'], ['walls', 'A Greek with compasses', 'walls will count for little'], ['voice', 'A speaker', 'men will follow his voice'], ['foot', 'A drill master', 'he will have better foot'], ['march', 'A hunter', 'he will march two places'], ['store', 'A corn merchant', 'he will never be hungry']];
/** a place of your own beside him, where he could be sent */
const canPart = (c: Conquest): string | undefined => { const a = mine(c); return a.units.filter((u) => u.k === 'foot').length >= 3 && c.armies.filter((x) => x.side === c.me).length < 4 ? near(c, a.at).map((n) => n.to).find((k) => c.towns[k].owner === c.me && !armyAt(c, k)) : undefined; };
/** The mornings that belong to him: the second turn, and every third after it. True when he was asked something. */
export function duxMorning(c: Conquest): boolean {
  const d = c.dux; if (!d || d.fell || c.asks?.length || !duxArmy(c)) return false;
  const now = c.turn === 2 || c.turn % 3 === 2, l = Object.keys(DUX).filter((id) => !c.heard?.includes(`*${id}`) && (now ? true : !!DUX[id].when)).filter((id) => DUX[id].when?.(c) ?? true).map((id) => ({ id, k: DUX[id].find!(c) })).filter((x) => x.k) as { id: string; k: Partial<Ask> }[]; if (!l.length) return false;
  const rest = l.filter((x) => !d.had?.includes(`*${x.id}`)), some = rest.length ? rest : c.turn % 2 ? l : [];
  // somebody who has come a long way to see him is not kept waiting
  const got = c.turn === 2 ? l.find((x) => x.id === 'rival' || x.id === 'freed') : l.find((x) => x.id === 'doctor') ?? some[Math.floor(rand(dice(c)) * some.length)]; if (!got) return false;
  (c.heard ??= []).push(`*${got.id}`); (c.asks ??= []).push({ id: got.id, ...got.k }); return true;
}
export { held, plus };
