// Conquest (R740): the way from one war to the next. A commander goes to a war with what the last one left him, and comes home
// from it with a wound, a name, a gift, an enemy who got away. Then letters lie on his table: a war each, on terms that are
// drawn for this house alone; a war whose year has passed was fought without him. The wars are centuries apart, and
// so the road is a house: who goes is told by the years (dux.ts whoGoes).
import { WARS, warOf, type Gift, type War, type WarId } from '../../data/conquest';
import { ageIn, between, calledAfter, canServe, die, draw, GROWN, manOf, plus, roleIn, roll, send, SCARS, type Foe, type House, type Man, type Past, type Role, type ScarId } from './dux';
import { FOREIGN, COGNOMEN, NOMEN, PRAENOMEN } from './duxNames';
import { ALL, shown, threeWays, type Way } from './duxWays';
import { bodyOf, duxArmy, post, seat, type DuxIn, type Rival } from './duxWar';
import { armiesOf, armyAt, CAP, held, near, other, placeOf, sideOf, war, yearAt, type Conquest, type Unit, type Who } from './state';

export type Term = 'ill' | 'late' | 'friends' | 'theirs' | 'empty' | 'widow' | 'fever' | 'gate' | 'rot' | 'old' | 'spy' | 'best';
export interface Letter { war: WarId; me: Who; term: Term; at?: string }
interface TermDef { /** the word of the letter, twelve at the most */ say: (w: War, me: Who, at?: string) => string; fits?: (w: War, me: Who, m: Man) => boolean; place?: (w: War, me: Who) => string[]; do: (c: Conquest, at?: string) => void }
const own = (w: War, me: Who): string[] => Object.keys(w.places).filter((k) => w.places[k].of === me && w.places[k].rank !== 'seat' && [...w.roads, ...w.lanes].some(([a, b]) => (a === k && w.places[b].of !== me) || (b === k && w.places[a].of !== me)) && !w.sides[me].armies.some((a) => a.at === k || a.or === k));
const thirds = (w: War): string[] => Object.keys(w.places).filter((k) => w.places[k].of === 2 && w.places[k].folk);
const low = (t: string): string => t.replace(/^The /, 'the ');
const plural = (t: string): boolean => /^The /.test(t);
const band = (u: Partial<Unit>): Unit => ({ k: 'foot', men: 100, vet: 0, ...u });
const join = (c: Conquest, u: Unit): void => { const a = duxArmy(c); if (!a) return; if (a.units.length < CAP) a.units.push(u); else { const i = a.units.findIndex((x) => x.k === 'foot' && !x.title && !x.vet); if (i >= 0) a.units[i] = u; } };
export const TERMS: Record<Term, TermDef> = {
  ill: { say: (w, me) => `${w.sides[me].general.name} is ill: the command is yours.`, fits: (w, me, m) => m.role < 2 && roleIn(w, me, 2) === 2, do: () => undefined },
  late: { say: (w, _me, at) => `You come late: ${w.places[at!].name} has fallen already.`, place: own, do: (c, at) => { if (at && !armyAt(c, at)) c.towns[at] = { ...c.towns[at], owner: other(c.me), garr: placeOf(c, at).rank === 'open' ? 0 : 2 }; } },
  friends: { say: (w, _me, at) => `${w.places[at!].folk} ${plural(w.places[at!].folk!) ? 'have' : 'has'} sworn to your house already.`, place: thirds, do: (c, at) => { if (at) c.towns[at] = { owner: c.me, garr: placeOf(c, at).rank === 'open' ? 0 : 2 }; } },
  theirs: { say: (w, _me, at) => `${w.places[at!].folk} ${plural(w.places[at!].folk!) ? 'have' : 'has'} gone over to the other side.`, place: thirds, do: (c, at) => { if (at) c.towns[at] = { owner: other(c.me), garr: placeOf(c, at).rank === 'open' ? 0 : 2 }; } },
  empty: { say: () => 'There is little silver: whoever comes must bring his own.', do: (c) => { c.silver[c.me] = Math.max(2, c.silver[c.me] - 5); } },
  widow: { say: () => 'A rich widow has bought horses for you.', do: (c) => join(c, band({ k: 'horse' })) },
  fever: { say: () => 'There is fever in every camp, and in theirs.', do: (c) => { for (const a of c.armies) for (const u of a.units) u.men = Math.max(45, u.men - 28); } },
  gate: { say: () => 'A gate has been paid for. Nobody writes which.', do: (c) => { c.strat[c.me] = 'gate'; } },
  rot: { say: () => 'The ships have rotted at their moorings.', fits: (w) => w.lanes.length > 0, do: (c) => { c.ships[c.me] = Math.max(1, c.ships[c.me] - 2); } },
  old: { say: () => 'Two old bands will follow nobody but you.', do: (c) => { join(c, band({ vet: 2, men: 85 })); join(c, band({ vet: 2, men: 80 })); } },
  spy: { say: () => 'Somebody in your camp writes to the other side.', do: (c) => { c.strat[other(c.me)] = 'ambush'; } },
  best: { say: (w, me) => `${w.sides[me].general.name} has kept the best men for himself.`, fits: (w, me, m) => roleIn(w, me, m.role) === 1, do: (c) => { const a = duxArmy(c), g = armiesOf(c, c.me).find((x) => x.chief.general && x !== a); if (!a || !g) return; const i = a.units.findIndex((u) => u.k === 'foot'); if (i >= 0 && a.units.length > 2) { const [u] = a.units.splice(i, 1); if (g.units.length < CAP) g.units.push({ ...u, vet: 1 }); } } },
};
export const letterSay = (l: Letter): string => TERMS[l.term].say(warOf(l.war), l.me, l.at);

/** What lies on the table after a war: two letters, the first of them from a war that is near. */
export function deal(h: House): Letter[] {
  const m = manOf(h), told = (h.told ??= []), side = (w: War): Who | undefined => { const l = ([0, 1] as const).filter((k) => canServe(h, w, k)); return l.length ? draw(h, l) : undefined; };
  const l = WARS.filter((w) => !h.wars.some((x) => x.war === w.id)).map((w) => ({ w, me: side(w) })).filter((x): x is { w: War; me: Who } => x.me !== undefined).sort((x, y) => x.w.year - y.w.year); if (!l.length) return [];
  const i = l.length > 1 && roll(h) < 0.3 ? 1 : 0, a = l[i], later = l.slice(i + 1, i + 4), out = [a, ...(later.length ? [draw(h, later)] : [])];
  return out.map(({ w, me }) => {
    const all = (Object.keys(TERMS) as Term[]).filter((t) => (TERMS[t].fits?.(w, me, m) ?? true) && (!TERMS[t].place || TERMS[t].place!(w, me).length)), fresh = all.filter((t) => !told.includes(t)), term = draw(h, fresh.length ? fresh : all); told.push(term); if (told.length > 9) told.shift();
    const p = TERMS[term].place?.(w, me); return { war: w.id, me, term, ...(p ? { at: draw(h, p) } : {}) };
  });
}

// —— he goes ——
const GIFTS: Gift[] = ['horse', 'foot', 'walls', 'march', 'store', 'voice'];
/** Men of history can be met twice; and one was the other's son. */
const SAME = 30, SONS = ['Domitius Ahenobarbus'];
/** Who stands against him: somebody from an earlier war if the years allow it, or a man whom he does not know yet. */
/** Where a man goes on fighting, or his sons do, when his own people are beaten: to whoever fights Rome next; Gauls rode for both sides in the wars of the Romans, and Decebalus and Zenobia both had Romans in their pay. */
const SERVES: Partial<Record<Foe['people'], Foe['people'][]>> = { punic: ['pikes'], pikes: ['slaves'], slaves: ['tribes'], tribes: ['romans'], romans: ['dacians', 'mailed'] };
export function rivalFor(h: House, w: War, me: Who): Rival {
  const q = h.sworn; if (q) return { name: q.name, gift: q.gift, face: q.face, people: q.people, born: q.born, ...(q.how ? { was: { how: q.how, at: q.at, him: 'self' as const, me: 'self' as const } } : {}), ...(q.hunts ? { hunts: true as const } : {}) };
  const he = w.sides[me === 0 ? 1 : 0], m = manOf(h), names = [he.general.name, ...he.chiefs.map((x) => x.name), ...w.sides[me].chiefs.map((x) => x.name), w.sides[me].general.name, ...h.men.map((x) => x.name)];
  const mine = (f: Foe): 'self' | 'father' | 'blood' | 'chief' => (f.man === h.now ? 'self' : m.kin === 'son' && f.man === h.now - 1 ? 'father' : m.kin === 'officer' ? 'chief' : 'blood');
  const known = [...h.foes].reverse().filter((f) => f.name !== h.absent), real = known.find((f) => f.real && [he.general.name, ...he.chiefs.map((x) => x.name)].includes(f.name) && between(f.year, w.year) <= SAME);
  if (real && real.how !== 'kept') return { name: real.name, gift: real.gift, real: true, was: { how: real.how, at: real.at, him: SONS.includes(real.name) ? 'son' : 'self', me: mine(real) } };
  // who was his general, or stood in the line with him, may stand on the other side by now: Labienus did
  const before = h.wars[h.wars.length - 1], w0 = before && warOf(before.war), then = before && w0 && before.man === h.now && between(before.year, w.year) <= 15 ? [w0.sides[before.me].general, ...w0.sides[before.me].chiefs].find((x) => x.gift && [he.general.name, ...he.chiefs.map((q) => q.name)].includes(x.name)) : undefined;
  if (then && w0) return { name: then.name, gift: then.gift!, real: true, was: { how: 'served', at: w0.name, him: 'self', me: 'self' } };
  const name = (p: Foe['people']): string => { for (let i = 0; i < 30; i++) { const n = p === 'romans' ? `${draw(h, PRAENOMEN)} ${draw(h, NOMEN)} ${draw(h, COGNOMEN)}` : draw(h, FOREIGN[p]); if (!names.includes(n) && !h.foes.some((f) => f.name === n) && !(p === 'romans' && h.men.some((x) => x.name.split(' ')[2] === n.split(' ')[2])) /* two men called Falto (R776) */) return n; } return p === 'romans' ? 'Spurius Oppius Tappo' : FOREIGN[p][1]; };
  for (const f of known.filter((x) => !x.real && (x.people === he.look || SERVES[x.people]?.includes(he.look)))) {
    const gone = between(f.year, w.year); if (gone > 175) continue; const old = ageIn(f, w.year), him = old <= 60 && f.how !== 'kept' ? 'self' as const : gone <= 50 ? 'son' as const : 'blood' as const; if (roll(h) >= (him === 'self' ? 0.9 : him === 'son' ? 0.75 : 0.45)) continue;
    return { name: him === 'self' ? f.name : name(f.people), gift: him === 'self' ? f.gift : draw(h, GIFTS), was: { how: f.how, at: f.at, him, me: mine(f) }, ...(him !== 'self' || f.how !== 'fled' ? {} : roll(h) < 0.4 ? { hunts: true as const } : {}) };
  }
  return { name: name(he.look), gift: draw(h, GIFTS), ...(roll(h) < 0.45 ? { hunts: true as const } : {}) };
}
/** Into the war with him: his rank, his old bands, his silver, the man on the other side, and the terms of the letter. */
export function enlist(c: Conquest, h: House, letter?: Letter): Man {
  if (h.pick?.length) choose(h, h.shown?.find((x) => h.pick!.includes(x)) ?? h.pick[0]); /* nobody has said it: then it is what he has truly done, and not nothing (R833) */
  const { before: _b, ...as } = h; h.before = JSON.parse(JSON.stringify({ seed: c.seed, rng: as.rng, silver: as.silver, old: as.old, letters: as.letters, passed: as.passed, now: as.now, men: as.men })) as House['before'];
  const w = war(c), m = send(h, w, c.me), n = h.wars.length, role = letter?.term === 'ill' ? 2 : roleIn(w, c.me, m.role) as Role, before = h.wars[n - 1], soon = !!before && before.man === h.now && between(before.year, w.year) <= 18;
  const d: DuxIn = { house: h.seed, name: m.name, gift: m.gift, face: m.face, people: m.people, born: m.born, role, body: { name: m.name, gift: m.gift, health: 100, ...(m.knows?.length ? { knows: [...m.knows] } : {}) }, ways: [...m.ways], scars: m.scars.map((x) => x.k), took: [], fought: [], downs: 0, won: 0, lost: 0, starved: 0, stood: 0, hurts: [], favour: 0, silver: 0, ...(m.son && !m.son.fell ? { son: { name: m.son.name, gift: m.son.gift, born: m.son.born } } : {}), ...(before ? { past: h.wars.slice(-2).flatMap((x) => x.took.slice(-1)).filter((_x, _i, l) => between(before.year, w.year) <= 40 && l.length > 0) } : {}), ...(letter ? { terms: letterSay(letter), road: true as const } : {}), ...(h.asked ? { had: h.asked } : {}) };
  const old = h.wars.filter((x) => x.man === h.now).reduce((q, x) => [q[0] + (x.battles?.[0] ?? 0), q[1] + (x.battles?.[1] ?? 0)] as [number, number], [0, 0] as [number, number]); if (old[0] + old[1]) d.battles = old; // what they taught him (R885)
  seat(c, d, soon ? h.old : []); if (soon) c.silver[c.me] += h.silver; h.silver = 0; h.old = [];
  const r = rivalFor(h, w, c.me); post(c, r); if (m.scars.some((x) => x.k === 'face') || (r.real && r.was?.how !== 'served')) r.hunts = true;
  // whoever has met him knows how he draws up his men, and each war is harder than the one before
  if (r.was && r.was.how !== 'kept' && r.was.me === 'self' && h.habit) c.habit = [...h.habit];
  if (letter) { const he = other(c.me); c.silver[he] += Math.min(6, 2 * n); if (n >= 2) for (const a of armiesOf(c, he).slice(0, n - 1)) { const u = a.units.find((x) => !x.vet); if (u) u.vet = 1; } TERMS[letter.term].do(c, letter.at); (h.passed ??= []).push(...(h.letters ?? []).filter((x) => x.war !== letter.war).map((x) => x.war)); }
  delete h.letters; delete h.pick; delete h.shown; h.away = c.seed; return m;
}
/** The war that he was sent to is given up before anything was done in it: his silver, his old bands and his letters are where they were (R833). */
export function callBack(h: House): void {
  const b = h.before; delete h.before; if (h.away === undefined) return;
  if (b?.seed === h.away && !h.wars.some((x) => x.seed === b.seed)) { h.rng = b.rng; h.silver = b.silver; h.old = b.old; h.now = b.now; h.men = b.men; if (b.letters) h.letters = b.letters; else delete h.letters; if (b.passed) h.passed = b.passed; else delete h.passed; }
  delete h.away;
}

// —— he comes home ——
/** What a war has made of him: his house is written up once, however often it is asked, and again when the war is over. */
export function comeHome(h: House, c: Conquest): Past | undefined {
  const d = c.dux; if (!d || d.house !== h.seed) return undefined;
  const have = h.wars.findIndex((x) => x.seed === c.seed), m = h.men.find((x) => x.name === d.name && x.born === d.born) ?? manOf(h), w = war(c), over = c.phase === 'over', won = over && c.won === c.me, year = yearAt(c);
  if (over && h.away === c.seed) delete h.away;
  if (have >= 0 && !(over && h.wars[have].how === 'left')) return h.wars[have];
  if (!over && !d.fell) return undefined;
  const p: Past = { seed: c.seed, war: c.war, me: c.me, level: c.level, man: h.men.indexOf(m), role: d.role, year: w.year, age: ageIn(m, year), how: !over ? 'left' : won ? 'won' : 'lost', ...(d.fell ? { fell: placeOf(c, d.fell.at).name } : {}), turns: c.turn, bands: c.tally.bands, hisBands: c.tally.hisBands, battles: [c.tally.won, c.tally.lost], took: d.took, downs: d.downs, standards: (c.lost ?? []).filter((x) => x.of !== c.me).map((x) => x.title), fought: d.fought, gone: (c.lost ?? []).filter((x) => x.of === c.me).length, gates: d.gates ?? 0, duels: d.duels ?? 0, ...(d.rival?.was?.me === 'father' && d.rival.was.how === 'beat' && d.met?.some((x) => x.name === d.rival!.name && x.how === 'fled') ? { paid: true as const } : {}) };
  if (have >= 0) { h.wars[have] = { ...h.wars[have], how: p.how, turns: p.turns, bands: p.bands, hisBands: p.hisBands, battles: p.battles, standards: p.standards, gone: p.gone }; return h.wars[have]; }
  h.wars.push(p); delete h.before;
  // whom he met
  const he = sideOf(c, other(c.me)), list = [...(d.met ?? [])]; if (d.rival && !list.some((x) => x.name === d.rival!.name) && d.rival.was) list.push({ name: d.rival.name, gift: d.rival.gift, how: d.rival.was.how === 'beat' ? 'beat' : 'fled', at: d.rival.was.at });
  const his = d.rival && c.armies.find((a) => a.side !== c.me && a.chief.name === d.rival!.name); if (his && won && d.rival && !list.some((x) => x.name === d.rival!.name)) list.push({ name: d.rival.name, gift: d.rival.gift, how: 'fled', at: placeOf(c, his.at).name });
  for (const x of list) {
    const real = [he.general.name, ...he.chiefs.map((q) => q.name)].includes(x.name), kept = c.held?.some((q) => q.name === x.name && q.of !== c.me), how: Foe['how'] = kept ? 'kept' : d.freed?.includes(x.name) ? 'freed' : x.how, was = h.foes.find((f) => f.name === x.name);
    h.foes = h.foes.filter((f) => f !== was); h.foes.push({ name: x.name, people: was?.people ?? he.look, gift: x.gift, born: was?.born ?? plus(year, -(24 + Math.floor(roll(h) * 14))), how, at: x.at, year, man: p.man, ...(real ? { real: true as const } : {}) });
  }
  h.asked = (c.heard ?? []).filter((x) => x.startsWith('*')); h.foes = h.foes.slice(-10); if (c.habit?.length) h.habit = c.habit.slice(-6);
  if (m.son && d.son) { m.son.gift = d.son.gift; if (d.son.fell) m.son.fell = d.son.fell; }
  if (d.fell) { m.died = { at: placeOf(c, d.fell.at).name, war: c.war, year }; if (m.son && between(m.son.born, year) < 0) delete m.son; }
  else {
    // a legate has an army of his own in the next, unless the great man speaks against him; the command goes to one who has won
    m.role = (d.favour < 0 && !won ? Math.max(0, m.role - 1) : m.role === 0 ? 1 : won || d.won >= 3 ? 2 : 1) as Role;
    // what his battles taught him he knows in the next war too; there is room in one head for three such things
    const taught = bodyOf(c)?.knows; if (taught?.length) m.knows = taught.slice(-3);
    // a wound that was bad enough stays
    if (d.hurts.length && (d.hurts.length > 1 || roll(h) < 0.6) && m.scars.length < 3) { const l = (Object.keys(SCARS) as ScarId[]).filter((k) => !m.scars.some((x) => x.k === k)); m.scars.push({ k: draw(h, l), at: d.hurts[d.hurts.length - 1] }); }
    const keys = won ? Object.keys(c.towns).filter((k) => c.towns[k].owner === c.me && w.places[k].of !== c.me && d.took.includes(w.places[k].name)).sort((x, y) => Number(!!calledAfter(w, c.me, w.places[y].name)) - Number(!!calledAfter(w, c.me, w.places[x].name)) || w.places[y].worth - w.places[x].worth) : [], at = keys[0] && w.places[keys[0]], name = at && calledAfter(w, c.me, at.name);
    if (at && !m.names.some((x) => x.at === at.name || (name && x.name === name))) { m.names.push({ at: at.name, ...(name ? { name } : {}) }); if (name) p.name = name; }
    h.silver = d.silver + (won ? Math.min(3, Math.floor(c.silver[c.me] / 6)) : 0); const a = duxArmy(c); h.old = (a?.units ?? []).filter((u) => u.title && u.k !== 'beasts').map((u) => u.title!).slice(0, 2);
    const l = threeWays(c, m.ways, h); /* after ten wars there is nothing left that he is not known for, and nothing to choose (R765) */ if (l.length) { h.pick = l; h.shown = shown(c); }
  }
  h.letters = deal(h); return p;
}
/** He is known for this one from now on. */
export function choose(h: House, w: Way): void { if (!h.pick?.includes(w)) return; manOf(h).ways.push(w); const p = h.wars[h.wars.length - 1]; if (p) p.way = w; delete h.pick; delete h.shown; }
export { ALL, die, GROWN, held, low, near };
