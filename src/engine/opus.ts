// A great work, built (R844). He chooses what and where; then month by month he puts his gangs on the parts of it, from the
// ground up. What was laid lately has not set: whoever loads it too soon may crack it, and the odds of that stand on every
// part before he does it. Across the way another man is building the same thing, and wants the same stone, the same men and
// the same public money; the one who opens first is the one who is talked of. What the other does is only guessed at from
// a sign. The gangs cost money and no action; what he does himself is one of the month's actions. "Let the builder see to it"
// is always there, and then nothing is asked of him. A life without a great work throws no dice here.
import { KINDS, SIGNS, SITES, type HisPlan, type OpusKind, type OpusSite } from '../data/opera';
import { ACTIONS, notInRome } from './actions';
import { rivalsOf, streetFoe } from './certamen';
import { isCaptive } from './captiveState';
import { isWard } from './childState';
import { contractorDiscount } from './commerce';
import { reigningPrinceps } from './court';
import * as fx from './effects';
import { opusOf, type Opus, type OpusPart } from './opusState';
import { pietas } from './religion';
import { chance, clamp, rand } from './rng';
import { GODS } from './templeVow';
import { inRomeNow } from './presence';
import type { GameState, Person } from './types';
import { addOpinion, fmtMoney, log, player, rankOf, shortName, yearLabel, yearsBetween } from './util';
import { onThrone } from './whoNow';

export { opusOf } from './opusState';
const now = (s: GameState): number => s.stats.monthsPlayed;
export const needOf = (o: Opus, i: number): number => KINDS[o.kind].parts[i][1];
export const allNeed = (o: Opus): number => KINDS[o.kind].parts.reduce((n, p) => n + p[1], 0);
export const laid = (o: Opus): number => o.parts.reduce((n, p) => n + p.done, 0);
export const partDone = (o: Opus, i: number): boolean => o.parts[i].done >= needOf(o, i) - 0.01;
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
const both = (l: string[]): string => l.filter(Boolean).map((x) => `${cap(x)}.`).join(' ');

// ————— what it costs —————
const par = (s: GameState, k: OpusKind): number => KINDS[k].cost * (1 - contractorDiscount(s));
export const groundCost = (s: GameState, k: OpusKind, w: OpusSite): number => Math.round(par(s, k) * 0.25 * SITES[w].price);
/** A gang for a month. More than four of them must be fetched from the towns, and know it. */
export const wage = (s: GameState, o: Opus, nth = 1): number => Math.round((par(s, o.kind) * 0.35 / allNeed(o)) * (nth > 4 ? 1.5 : 1));
export const wages = (s: GameState, o: Opus, crew = o.crew): number => (partDone(o, 3) ? 0 : Array.from({ length: crew }, (_, i) => wage(s, o, i + 1)).reduce((a, b) => a + b, 0));
/** A load of stone, at what it goes for this month. */
export const loadCost = (s: GameState, o: Opus): number => Math.round((par(s, o.kind) * 0.4 / allNeed(o)) * o.price);
/** one share of the public money */
export const shareOf = (s: GameState, o: Opus): number => Math.round(par(s, o.kind) * 0.07);
/** What this month will cost him as the gangs stand: their pay, and the stone he has not laid in. */
export const monthCost = (s: GameState, o: Opus): number => wages(s, o) + Math.max(0, Math.ceil(o.at.reduce((a, b) => a + b, 0) - o.stone)) * loadCost(s, o);

// ————— what holds and what does not —————
export const frost = (s: GameState): boolean => s.month >= 11 || s.month <= 1;
/** A part can be begun when the one under it is more than half laid. */
export const canWork = (o: Opus, i: number): boolean => o.crack === undefined && !partDone(o, i) && (i === 0 || o.parts[i - 1].done >= needOf(o, i - 1) * 0.6);
/** What the gangs will lay on this part this month. */
export const willLay = (o: Opus, i: number): number => (canWork(o, i) ? Math.min(o.at[i], needOf(o, i) - o.parts[i].done) : 0);
/** The chance that a part gives way under what is put on it this month. The last part carries nothing. */
export function crackOdds(o: Opus, i: number): number {
  const load = o.parts.reduce((n, _p, k) => n + (k > i ? willLay(o, k) * (o.kind === 'baths' && k === 2 ? 1.4 : 1) : 0), 0), p = o.parts[i];
  if (!load || !o.site) return 0;
  return clamp((p.green / needOf(o, i)) * load * 0.13 * SITES[o.site].soft + (p.flaw ? 0.03 : 0), 0, 0.8);
}
/** The chance that it comes down on the day it is opened, under the crowd. */
export const openRisk = (o: Opus): number => clamp(o.parts.reduce((n, p, i) => n + (p.flaw ? 0.15 : 0) + (p.green / needOf(o, i)) * (i < 3 ? 0.1 : 0.02), 0), 0, 0.7);
export const canOpen = (o: Opus): boolean => !!o.site && o.crack === undefined && partDone(o, 2);

// ————— what he may do himself —————
export const hisPart = (s: GameState): string | null => (!s.player.inRome || player(s).exiled || s.player.command ? 'You are not in Rome: the builder sees to it.' : isWard(s) ? 'Your guardian sees to it.' : isCaptive(s) || s.player.soldier ? 'The builder sees to it.' : null);
export interface OpusStroke { id: string; name: string; p: number; does: string; why?: string }
const DID = 'Done this month.';
export function opusStrokes(s: GameState, i: number): OpusStroke[] {
  const o = opusOf(s); if (!o?.site || o.crack !== undefined) return [];
  const bar = hisPart(s), acts = s.player.actionsLeft < 1 ? 'No action left this month.' : null, done = (id: string) => (o.did.m === now(s) && o.did.l.includes(id) ? DID : null);
  const f = foeOf(s, o), part = KINDS[o.kind].parts[i]?.[0].toLowerCase() ?? '', green = o.parts[i]?.green ?? 0, poor = (n: number) => (s.player.money < n ? `You need ${fmtMoney(n)} denarii.` : null);
  const shore = Math.round(par(s, o.kind) * 0.015), feed = Math.round(wages(s, o) * 0.4), lure = Math.round(wage(s, o) * 1.2), buy = 5 * loadCost(s, o), house = player(s).senator;
  const l: (OpusStroke | false)[] = [
    { id: 'walk', name: 'Stand over the work', p: fx.checkChance(s, 'stewardship', 8), does: `As much more on the ${part} as one gang lays in a month. Nobody can say that you do not look after it.`, why: canWork(o, i) ? undefined : `Nothing can be laid on the ${part} now.` },
    { id: 'shore', name: `Shore up the ${part}`, p: 1, does: `−${fmtMoney(shore)}. It is far likelier to hold: what is wet there counts for less than half.`, why: (o.parts[i]?.done ?? 0) <= 0 ? 'Nothing of it is up yet.' : green < 0.2 ? 'It has set.' : poor(shore) ?? undefined },
    { id: 'buy', name: 'Lay in stone', p: 1, does: `−${fmtMoney(buy)} for 5 loads. Stone is ${o.price > 1.15 ? 'dear' : o.price < 0.9 ? 'cheap' : 'at its usual price'}.`, why: o.stone >= 12 ? 'The yard is full.' : poor(buy) ?? undefined },
    !onThrone(s) && { id: 'ask', name: house ? 'Ask the Senate for money' : 'Go round with the box', p: askOdds(s), does: `+${fmtMoney(shareOf(s, o))}, ${o.purse === 1 ? 'the last share' : `one of the ${o.purse} shares`} left this year. The people will count it as theirs.`, why: o.purse < 1 ? 'It is all given out till January.' : o.mine > (laid(o) / allNeed(o)) * 4 ? 'They want to see more of it standing first.' : undefined },
    !!f && !gone(f) && !o.his!.open && { id: 'lure', name: 'Win a gang from him', p: lureOdds(s, f), does: `−${fmtMoney(lure)}. He has ${o.his!.crew}; otherwise ${shortName(f)} hears of it.`, why: o.crew >= 6 ? 'You have no room for more.' : partDone(o, 3) ? 'There is nothing left for them to do.' : o.his!.crew < 2 ? 'He has only one left.' : poor(lure) ?? undefined },
    !!f && !gone(f) && !o.his!.open && { id: 'feed', name: 'Feed your men well', p: 1, does: `−${fmtMoney(feed)}. No gang goes over to him this month.`, why: poor(feed) ?? undefined },
  ];
  return l.filter((x): x is OpusStroke => !!x).map((x) => ({ ...x, why: bar ?? done(x.id) ?? x.why ?? acts ?? undefined }));
}
const askOdds = (s: GameState): number => fx.checkChance(s, 'oratory', 9);
const lureOdds = (s: GameState, f: Person): number => clamp(fx.checkChance(s, 'intrigue', 7) - f.stats.intrigue * 0.012, 0.1, 0.9);
export const foeOf = (s: GameState, o: Opus): Person | undefined => o.his?.foeP ?? s.people[o.his?.foe ?? ''];
/** Does one of them. True if it went well. */
export function opusStrike(s: GameState, id: string, i: number): boolean {
  const o = opusOf(s), x = opusStrokes(s, i).find((k) => k.id === id); if (!o || !x || x.why) return false;
  s.player.actionsLeft--; if (o.did.m !== now(s)) o.did = { m: now(s), l: [] }; o.did.l.push(id);
  const ok = x.p >= 1 || fx.roll(s, x.p), pay = (n: number): string => { o.spent += n; return fx.money(s, -n); }, f = foeOf(s, o), part = KINDS[o.kind].parts[i]?.[0].toLowerCase() ?? '', p = o.parts[i];
  let t = '';
  if (id === 'walk') { if (ok) { const n = Math.min(1, needOf(o, i) - p.done); p.done += n; p.green += n * 0.5; t = `They work while you look at them, and as much goes into the ${part} as one gang lays in a month`; } else t = ['They stop to look at you, and somebody makes a speech', 'They were quicker before you came. Everyone moves the same stone twice', 'The foreman shows you round, and while he does it nobody lays anything'][s.month % 3]; }
  if (id === 'shore') { t = both([pay(Math.round(par(s, o.kind) * 0.015)), `There is timber under the ${part}, and it may take its time`]).replace(/\.$/, ''); p.green *= 0.4; }
  if (id === 'buy') { t = both([pay(5 * loadCost(s, o)), 'Five loads are in the yard']).replace(/\.$/, ''); o.stone += 5; }
  if (id === 'ask') { if (ok) { o.purse--; o.mine++; o.spent -= shareOf(s, o); t = `${player(s).senator ? 'The House gives you a share' : 'The box comes back heavy'}. ${fx.money(s, shareOf(s, o))}`; } else t = player(s).senator ? 'They talk until it is dark, and give nothing' : 'They admire the box'; }
  if (id === 'lure') { const c = pay(Math.round(wage(s, o) * 1.2)); if (ok) { o.crew++; o.his!.crew--; t = `A gang comes over the street with its ladders. ${c}`; } else { if (f) addOpinion(f, -5); t = `They took your money, and told him. ${c}`; } }
  if (id === 'feed') t = `${pay(Math.round(wages(s, o) * 0.4))}. Pork, and wine that is only half water. Nobody looks across the street`;
  o.last = `${cap(t)}.`; return ok;
}
/** Another gang on a part, or one fewer. It costs no action: they are paid by the month. */
export function setGang(s: GameState, i: number, by: 1 | -1): void {
  const o = opusOf(s); if (!o || o.auto || hisPart(s)) return;
  if (by < 0 ? o.at[i] > 0 : idle(o) > 0 && canWork(o, i)) o.at[i] += by;
}
export const idle = (o: Opus): number => o.crew - o.at.reduce((a, b) => a + b, 0);
export function setCrew(s: GameState, by: 1 | -1): void {
  const o = opusOf(s); if (!o || o.auto || hisPart(s)) return;
  o.crew = clamp(o.crew + by, 1, 6); while (idle(o) < 0) { const i = [3, 2, 1, 0].find((k) => o.at[k] > 0)!; o.at[i]--; }
}
/** What to do with a part that has cracked. It costs no action, and nothing goes on till it is said. */
export const ironCost = (s: GameState, o: Opus): number => Math.round(par(s, o.kind) * 0.03);
export function mendCrack(s: GameState, how: 'lay' | 'iron'): void {
  const o = opusOf(s), i = o?.crack; if (!o || i === undefined) return;
  delete o.crack; const part = KINDS[o.kind].parts[i][0].toLowerCase();
  if (how === 'iron' && s.player.money >= ironCost(s, o)) { const c = ironCost(s, o); o.spent += c; o.parts[i].flaw = 1; o.last = both([fx.money(s, -c), `Iron through the ${part}, and plaster over the iron`]); return; }
  o.parts.forEach((p, k) => { if (k === i) { p.done -= Math.min(p.done, needOf(o, k) * 0.4); p.green = Math.min(p.green, p.done) * 0.5; delete p.flaw; } else if (k > i) { p.done *= 0.45; p.green = Math.min(p.green, p.done); } });
  o.last = `They take it down to the ${part} and lay it again.`;
}

// ————— the ground, the first day, and the other man —————
export const kindBar = (s: GameState, k: OpusKind): string | null => {
  const c = s.era === 'principate' && !onThrone(s) ? reigningPrinceps(s) : undefined, y = (s.player.works ?? []).filter((w) => w.name === nameOf(s, k)).map((w) => w.year).pop();
  if (k !== 'shrine' && rankOf(s, player(s)) < 2) return 'Only a senator builds on that scale.';
  if (k === 'temple' && !player(s).offices.some((x) => x.office === 'praetor' || x.office === 'consul') && !onThrone(s)) return 'Only a man who has been praetor vows a temple.';
  if (k !== 'shrine' && c && c.opinion < 50) return `Caesar must give you leave (his opinion of you is ${c.opinion}; 50 needed).`;
  if (y !== undefined && yearsBetween(y, s.year) < 20) return `Yours was raised in ${yearLabel(y)}, and still stands.`;
  const first = Math.min(...(Object.keys(SITES) as OpusSite[]).map((w) => groundCost(s, k, w))) + Math.round(par(s, k) * 0.12);
  return s.player.money < first ? `You need ${fmtMoney(first)} denarii to begin.` : null;
};
export const kindsNow = (s: GameState): OpusKind[] => (Object.keys(KINDS) as OpusKind[]).filter((k) => s.year >= (KINDS[k].from ?? -999));
const nextGod = (s: GameState): string => GODS.find((g) => !(s.player.works ?? []).some((w) => w.name === `Temple of ${g}`)) ?? GODS[0];
export function nameOf(s: GameState, k: OpusKind): string {
  const nomen = s.families[s.playerFamilyId].nomen, a = nomen.replace(/us$/, 'a');
  return { shrine: 'Shrine of the Crossroads', market: `Macellum of ${nomen}`, portico: `Porticus ${a}`, temple: `Temple of ${nextGod(s)}`, library: `Library of ${nomen}`, baths: `Baths of ${nomen}`, basilica: `Basilica ${a}`, theatre: `Theatre of ${nomen}` }[k];
}
export function newOpus(s: GameState, kind: OpusKind): Opus {
  return { kind, name: nameOf(s, kind), ...(kind === 'temple' ? { god: nextGod(s) } : {}), since: now(s), parts: KINDS[kind].parts.map((): OpusPart => ({ done: 0, green: 0 })), crew: 3, at: [0, 0, 0, 0], stone: 0, price: 1, purse: 4, mine: 0, theirs: 0, did: { m: -1, l: [] }, talk: 0, spent: 0, dead: 0, last: '' };
}
/** He buys the ground, and the first gangs are on it. */
export function chooseSite(s: GameState, w: OpusSite): string {
  const o = opusOf(s), c = o && groundCost(s, o.kind, w); if (!o || o.site || c === undefined || s.player.money < c || hisPart(s)) return '';
  o.site = w; o.since = now(s); o.spent += c; o.at = [3, 0, 0, 0];
  const f = onThrone(s) ? undefined : rankOf(s, player(s)) >= 2 ? rivalsOf(s).find((p) => p.senator && inRomeNow(s, p)) : streetFoe(s, 'opus');
  if (f) { o.his = { ...(s.people[f.id] ? { foe: f.id } : { foeP: f }), done: (o.kind === 'shrine' ? 0.3 : 1) * (1 + rand(s) * 3), crew: o.kind === 'shrine' ? 1 : 3, plan: 'haste', sign: 0 }; plan(s, o); }
  o.last = both([fx.money(s, -c), SITES[w].clear ? `Forty families are moved out, and stand across the street looking. ${fx.popularity(s, -SITES[w].clear!)}` : 'The ground is yours, and a rope is round it', f ? `${shortName(f)} has begun one too, across the way` : '']);
  log(s, `You buy ground ${SITES[w].name.toLowerCase().replace('forum', 'Forum').replace('field of mars', 'Field of Mars').replace('aventine', 'Aventine').replace('subura', 'Subura').replace('tiber', 'Tiber')} for the ${o.name}: ${fmtMoney(c)} denarii.`, 'info');
  return o.last;
}
/** He changes his mind before the ground is bought. */
export const leaveOpus = (s: GameState): void => { if (s.player.opus && !s.player.opus.site) delete s.player.opus; };
/** What the other means to do next month, and what is seen of it: the likelier meaning is the true one two times in three. */
function plan(s: GameState, o: Opus): void {
  const h = o.his!, w: [HisPlan, number][] = [['haste', 3], ['buy', 2], ['lure', h.crew < 5 ? 2 : 0], ['ask', o.purse > 0 ? 2.2 : 0], ['talk', 1.4]], sum = w.reduce((n, x) => n + x[1], 0);
  let r = rand(s) * sum; h.plan = (w.find((x) => (r -= x[1]) < 0) ?? w[0])[0];
  const first = rand(s) < 0.67 ? 0 : 1, fit = SIGNS.map((x, i) => (x.plans[first] === h.plan && (i !== h.sign || SIGNS.filter((y) => y.plans[first] === h.plan).length < 2) ? i : -1)).filter((i) => i >= 0);
  h.sign = fit[Math.floor(rand(s) * fit.length)];
}
/** Dead or in exile: he plans nothing more, and there are no signs to read. */
export const gone = (f: Person | undefined): boolean => !f?.alive || !!f.exiled;
function hisMonth(s: GameState, o: Opus): string {
  const h = o.his!, f = foeOf(s, o); if (h.open !== undefined) return '';
  if (!f || gone(f)) { // a man in exile builds nothing in Rome; a dead man's heirs finish what he began, without his tricks
    if (f?.alive /* in exile */) return `${shortName(f)} is in exile, and nobody has been on his scaffold since`;
    h.done = Math.min(allNeed(o), h.done + 0.8); if (h.done < allNeed(o) - 0.01) return 'Over there his heirs go on with it, slowly';
    h.open = now(s); return 'His heirs have opened it, in his name';
  }
  const fed = o.did.m === now(s) && o.did.l.includes('feed'), seen = o.did.m === now(s) && o.did.l.includes('walk'), n = shortName(f);
  let t = '', step = h.crew * (0.62 + rand(s) * 0.26);
  if (h.plan === 'haste') { if (chance(s, 0.16) && h.done > 1.5 /* there is a wall to fall (R848) */) { step = -Math.min(h.done, 4); t = `${n} hurried, and a wall of his came down`; } else { step += 1.4; t = `${n} worked by night as well`; } }
  if (h.plan === 'buy') { o.price = clamp(o.price + 0.3, 0.7, 1.7); t = `${n} has bought up the stone: it is dearer`; }
  if (h.plan === 'lure') { if (!o.auto && o.crew > 1 && !fed && chance(s, 0.55)) { o.crew--; h.crew++; while (idle(o) < 0) { const i = [3, 2, 1, 0].find((k) => o.at[k] > 0)!; o.at[i]--; } t = `A gang of yours has gone over to ${n}`; } else t = fed ? `${n} offered your men money, and they asked him what was for dinner` : `${n} offered your men money, and they stayed`; }
  if (h.plan === 'ask') { if (o.purse > 0 && chance(s, 0.65)) { o.purse--; o.theirs++; step += 0.6; t = `${n} asked for public money, and was given it`; } else t = `${n} asked for public money, and got none`; }
  if (h.plan === 'talk') { if (seen) t = `${n} said that you never go near it. You had been there that morning`; else { o.talk++; t = `${n} says that your lime is half sand. ${fx.popularity(s, -1)}`; } }
  h.done = clamp(h.done + step, 0, allNeed(o));
  if (h.done >= allNeed(o) - 0.01) { h.open = now(s); f.dignitas += 6; t = `${n} has opened his before yours`; log(s, `${n} opens his own across from the ${o.name}, before you.`, 'politics'); }
  return t;
}

// ————— the month —————
/** Where a careful builder puts his men: as high as it can be done with little risk, and the rest in the yard. */
export function builderPuts(o: Opus): number[] {
  const keep = o.at; let left = o.crew; o.at = [0, 0, 0, 0];
  for (let i = 0; i < 4 && left; i++) while (left && canWork(o, i) && o.at[i] < needOf(o, i) - o.parts[i].done) { o.at[i]++; if ([0, 1, 2].some((k) => crackOdds(o, k) > 0.07)) { o.at[i]--; break; } left--; }
  const at = o.at; o.at = keep; return at;
}
export function opusTurn(s: GameState): void {
  const o = opusOf(s); if (!o?.site || s.gameOver) return;
  const auto = !!o.auto || !!hisPart(s), said: string[] = [];
  if (s.month === 0) o.purse = 4;
  if (o.crack !== undefined) { if (auto) mendCrack(s, 'lay'); else { o.last = 'Nobody has worked: they wait to hear what you want done about the crack.'; if (o.his) { const t = hisMonth(s, o); o.his.last = t ? `${cap(t)}.` : ''; if (o.his.open === undefined) plan(s, o); } return; } }
  if (auto) { o.at = builderPuts(o); if (partDone(o, 3)) { openOpus(s, 'own'); return; } }
  const free = Math.max(0, idle(o)); let pay = wages(s, o), buy = Math.max(0, Math.ceil(o.at.reduce((n, _g, i) => n + willLay(o, i), 0) - o.stone));
  const cost = pay + buy * loadCost(s, o);
  if (s.player.money < cost) { said.push('there is no money for the gangs, and they have gone home till there is'); pay = 0; buy = 0; o.last = both(said); }
  else {
    s.player.money -= cost; o.spent += cost; o.stone += buy;
    const odds = [0, 1, 2].map((i) => crackOdds(o, i)), lay = o.parts.map((_p, i) => willLay(o, i));
    // the dice are thrown from the ground up, and one crack is enough for a month
    const bad = odds.findIndex((p) => p > 0 && chance(s, p));
    o.parts.forEach((p, i) => { p.done += lay[i]; p.green += lay[i]; o.stone = Math.max(0, o.stone - lay[i]); });
    o.stone = Math.min(14, o.stone + free); // the men in the yard cut a load each
    if (bad >= 0) {
      const dead = Math.floor(rand(s) * 3); o.dead += dead; o.crack = bad; const part = KINDS[o.kind].parts[bad][0].toLowerCase();
      said.push(`the ${part} cracked under the load${dead ? `, and ${dead === 1 ? 'a man was' : 'two men were'} killed. ${fx.popularity(s, -2 * dead)}` : ''}`);
      log(s, `At the ${o.name} the ${part} has cracked${dead ? `; ${dead === 1 ? 'one man is' : 'two men are'} dead` : ''}.`, 'bad');
      if (auto) mendCrack(s, 'lay');
    } else {
      const up = o.parts.map((p, i) => (lay[i] > 0 && p.done >= needOf(o, i) - 0.01 ? KINDS[o.kind].parts[i][0].toLowerCase() : '')).filter(Boolean);
      if (up.length) { said.push(`the ${up.join(' and the ')} ${/s$/.test(up[up.length - 1]) || up.length > 1 ? 'are' : 'is'} up`); if (canOpen(o) && lay[2] > 0) log(s, `The ${o.name} has its roof on, and could be opened.`, 'good'); }
      else if (partDone(o, 3)) said.push('it stands finished, with a rope round it, and waits for you to open it');
      else if (!lay.some((x) => x > 0)) said.push('nothing was laid this month; it has had time to set');
      else said.push(`${Math.round((laid(o) / allNeed(o)) * 100)}% of it stands`);
    }
    o.last = both(said);
  }
  const f = frost(s); o.parts.forEach((p) => { p.green = p.green < 0.06 ? 0 : p.green * (f ? 0.75 : 0.5); });
  o.price = clamp(o.price + (1 - o.price) * 0.35 + (rand(s) - 0.5) * 0.36, 0.7, 1.7);
  // whoever has finished goes up to the next part, and nobody stands on what cannot be worked
  let spare = 0; o.at = o.at.map((g, i) => { const most = canWork(o, i) || o.crack !== undefined ? Math.ceil(needOf(o, i) - o.parts[i].done) : 0; const k = Math.min(g, most); spare += g - k; return k; });
  if (spare && !auto) { const i = [0, 1, 2, 3].find((k) => canWork(o, k)); if (i !== undefined) o.at[i] += Math.min(spare, Math.max(0, Math.ceil(needOf(o, i) - o.parts[i].done) - o.at[i])); }
  if (o.his) { const t = hisMonth(s, o); o.his.last = t ? `${cap(t)}.` : ''; if (o.his.open === undefined) plan(s, o); }
}

// ————— the day —————
export type OpusName = 'own' | 'father' | 'people';
export interface OpusWorth { dig: number; pop: number; prestige: number; first: boolean }
/** What it will be worth, opened as it stands, under this name. */
export function worthOf(o: Opus, who: OpusName, feast = false): OpusWorth {
  const d = KINDS[o.kind], w = SITES[o.site ?? 'forum'], r = Math.sqrt(d.cost / 100_000), bare = 0.6 + 0.4 * clamp(o.parts[3].done / needOf(o, 3), 0, 1), first = !!o.his && o.his.open === undefined, k = bare * (first ? 1.15 : o.his ? 0.9 : 1);
  return { first, dig: Math.round(20 * r * w.eyes * k * (who === 'own' ? 1 : 0.8)), prestige: Math.round(4 * r * w.eyes * k * (who === 'father' ? 2 : 1)),
    pop: Math.max(0, Math.round((5 * r + d.pop) * w.pop * k * (who === 'people' ? 1.6 : 1)) - (who === 'own' ? o.mine * 2 : 0) - o.talk + (feast ? 6 : 0)) };
}
export const feastCost = (s: GameState, o: Opus): number => Math.round(par(s, o.kind) * 0.04);
export function openOpus(s: GameState, who: OpusName, feast = false): { fell: boolean; text: string } | undefined {
  const o = opusOf(s); if (!o || !canOpen(o) || (feast && s.player.money < feastCost(s, o))) return undefined;
  const w = worthOf(o, who, feast), paid = feast ? fx.money(s, -feastCost(s, o)) : '', risk = openRisk(o), name = player(s), f = foeOf(s, o);
  if (risk > 0 && chance(s, risk)) {
    const i = o.parts.findIndex((p) => p.flaw || p.green > 0.05), dead = 4 + Math.floor(rand(s) * 9), at = Math.max(0, i); o.dead += dead; o.crack = at; delete o.auto;
    const text = both([paid, `The crowd goes in, and part of it comes down on them. ${dead} dead`, fx.dignitas(s, -Math.round(w.dig * 0.7)), fx.popularity(s, -12)]);
    log(s, `The ${o.name} falls on its opening day. ${dead} are dead.`, 'bad'); o.last = text; mendCrack(s, 'lay'); o.last = text; return { fell: true, text };
  }
  (s.player.works ??= []).push({ kind: o.kind, name: o.name, year: s.year, site: o.site, ...(partDone(o, 3) ? {} : { bare: 1 as const }) });
  s.families[s.playerFamilyId].prestige += w.prestige;
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(name)} built the ${o.name}.`);
  if (o.kind === 'temple' && !s.sflags.templeDone) { s.sflags.templeDone = o.god ?? 'the god'; s.flags.templeYear = s.year; s.flags.templeMonth = s.month; }
  const whose = who === 'own' ? 'Your name is over the door' : who === 'father' ? 'Your father\'s name is over the door, and yours is not' : 'Over the door it says that the People built it';
  if (f && w.first) addOpinion(f, -5);
  const text = both([paid, whose, f ? (w.first ? (gone(f) ? '' : `${shortName(f)} is still on his scaffold`) : `${shortName(f)} was before you`) : '', fx.dignitas(s, w.dig), fx.popularity(s, w.pop), o.kind === 'temple' ? pietas(s, 5) : '', `house prestige +${w.prestige}`]);
  log(s, `The ${o.name} is opened. ${text}`, 'good'); delete s.player.opus; return { fell: false, text };
}

ACTIONS.push({
  id: 'great_work', name: 'Raise a Great Work', category: 'politics', desc: 'Choose what and where, and run the building of it: your gangs, your stone, and a rival across the street who wants to open first. The builder can see to it all, if you would rather.',
  visible: (s) => !isWard(s) && !s.player.soldier && !isCaptive(s),
  blocked: (s) => notInRome(s) ?? hisPart(s) ?? (s.player.opus ? `The ${s.player.opus.name} is still being built.` : null),
  arg: { kind: 'route', label: 'What will you raise?', options: (s) => kindsNow(s).map((k) => ({ value: k, label: KINDS[k].name, detail: `About ${fmtMoney(Math.round(par(s, k)))} denarii, over ${k === 'shrine' ? 'three or four months' : `${Math.round(KINDS[k].parts.reduce((n, p) => n + p[1], 0) / 3)} months or so`}. ${KINDS[k].does}`, disabled: kindBar(s, k) ?? undefined })) },
  run: (s, k) => { s.player.opus = newOpus(s, k as OpusKind); return 'You send for a builder, and look for ground.'; },
});
