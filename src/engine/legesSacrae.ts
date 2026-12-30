// The laws on religion (R862): history's emperors make theirs in the month they did (data/leges.ts), an emperor of the player's
// house makes and unmakes his own, and a senator, a bishop or a friend of the Christians may ask the emperor for one. What
// stands is kept in religion.laws; while it stands it quickens or slows the Church and weighs on the peace of the Empire. A law
// falls when the standing of the Christians leaves the ground that it rests on (nobody burns books under a Christian emperor).
import type { GameState } from './types';
import { LEGES, lexById, type LexSacra } from '../data/leges';
import { ACTIONS } from './actions';
import { christianEmperor, churchRank } from './christianEmpire';
import { absMonth } from './courts';
import { reigningPrinceps } from './court';
import * as fx from './effects';
import { favour } from './faith';
import { christianStatus } from './faithState';
import { isChristian, rel } from './religionState';
import { clamp, rand } from './rng';
import { addOpinion, log, player, sgn, shortName, stat, yearLabel } from './util';
import { isWard } from './childState';

const now = (s: GameState): number => s.year * 12 + s.month;
const fits = (s: GameState, l: LexSacra): boolean => { const st = christianStatus(s); return st >= l.need[0] && st <= l.need[1]; };
/** The laws that stand this month. */
export const lawsInForce = (s: GameState): LexSacra[] => Object.keys(rel(s).laws ?? {}).map((id) => lexById(id)).filter((l): l is LexSacra => !!l && fits(s, l));
export const lawMaker = (s: GameState, id: string): { y: number; by: string } | undefined => rel(s).laws?.[id];

function put(s: GameState, l: LexSacra, by: string, y = s.year): void {
  const laws = (rel(s).laws ??= {});
  for (const x of l.ends ?? []) delete laws[x];
  laws[l.id] = { y, by };
}
const byKey = (key: string): string => ({ decius: 'Decius', valerian: 'Valerian', gallienus: 'Gallienus', diocletian: 'Diocletian', constantine: 'Constantine', constantius_ii: 'Constantius', julian: 'Julian', valentinian: 'Valentinian' }[key] ?? 'the emperor');
/** An old save, or a game that opens in the middle of things: what history had made by then, and had not taken back. */
function seed(s: GameState): void {
  rel(s).laws = {};
  for (const l of [...LEGES].filter((x) => x.hist).sort((a, b) => a.hist![0] * 12 + a.hist![1] - b.hist![0] * 12 - b.hist![1])) {
    if (l.hist![0] * 12 + l.hist![1] < now(s) && (!l.until || l.until[0] * 12 + l.until[1] > now(s)) && fits(s, l) && l.need[1] > 0 && (s.princepsId !== s.playerId)) put(s, l, byKey(l.hist![2]), l.hist![0]);
  }
}
export function legesMonthly(s: GameState): void {
  if (s.gameOver || s.year < 100) return;
  if (!rel(s).laws) seed(s);
  const laws = rel(s).laws!, pr = reigningPrinceps(s), you = s.princepsId === s.playerId;
  for (const id of Object.keys(laws)) { const l = lexById(id); if (!l || !fits(s, l)) delete laws[id]; else if (!you && l.until && l.until[0] * 12 + l.until[1] === now(s)) { delete laws[id]; log(s, `${l.name}: the law is taken back.`, 'politics'); } }
  if (you || !pr) return;
  for (const l of LEGES) {
    if (!l.hist || laws[l.id]) continue;
    const n = now(s) - (l.hist[0] * 12 + l.hist[1]);
    // his own man on the throne, in his own month; a little late if the Christians' standing changes in the same season
    if (n < 0 || n > 3 || !fits(s, l) || !(pr.hist === l.hist[2] || (pr.hist ?? '').startsWith(`${l.hist[2]}_`))) continue;
    put(s, l, shortName(pr));
    if (l.line) log(s, l.line, 'politics');
  }
}
/** How much faster or slower the Church grows for the laws that stand. */
export const lawGrowth = (s: GameState): number => lawsInForce(s).reduce((a, l) => a * (l.grows ?? 1), 1);
/** What they are worth to the peace of the Empire, in points of the stability that it tends to. */
export const lawPeace = (s: GameState): number => clamp(lawsInForce(s).reduce((a, l) => a + (l.peace ?? 0), 0), -6, 4);

// ————————————————— Making one —————————————————
const den = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n).toLocaleString('en-US')}`;
const NAMES = { treasury: 'treasury', stability: 'stability', popularity: 'popularity', favour: 'the Christians\' regard', pax: 'peace with the gods', senate: 'the Senate\'s favour', legions: 'the legions\' loyalty' } as const;
type Now = keyof typeof NAMES;
const costs = (s: GameState, l: LexSacra, own: boolean): string => {
  const out = (Object.keys(NAMES) as Now[]).filter((k) => l.now[k] && (own || (k !== 'senate' && k !== 'popularity' && k !== 'legions'))).map((k) => `${NAMES[k]} ${k === 'treasury' ? den(l.now[k]!) : sgn(k === 'favour' && !own ? Math.round(l.now[k]! / 2) : l.now[k]!)}`);
  if (l.grows && l.grows !== 1) out.push(`while it stands the Church grows ${l.grows > 1 ? `${Math.round((l.grows - 1) * 100)}% faster` : `${Math.round((1 - l.grows) * 100)}% slower`}`);
  if (l.peace) out.push(`stability tends ${sgn(l.peace)}`);
  const ends = (l.ends ?? []).filter((x) => rel(s).laws?.[x]).map((x) => lexById(x)!.name.toLowerCase());
  if (ends.length) out.push(`it does away with "${ends.join('" and "')}"`);
  return out.join('; ').replace(/^./, (x) => x.toUpperCase());
};
/** What it does the day it is posted up; `own`, when the player is the man who made it. */
function pay(s: GameState, l: LexSacra, own: boolean): string {
  const w = s.world, n = l.now, out: string[] = [];
  if (n.treasury) { w.treasury += n.treasury; out.push(`Treasury ${den(n.treasury)}`); }
  if (n.stability) { w.stability = clamp(w.stability + n.stability, 0, 100); out.push(`stability ${sgn(n.stability)}`); }
  if (n.pax) { const r = rel(s); r.pax = clamp(r.pax + n.pax, 0, 100); out.push(`peace with the gods ${sgn(n.pax)}`); }
  if (n.favour) out.push(favour(s, own ? n.favour : Math.round(n.favour / 2)));
  if (own) {
    if (n.popularity) out.push(fx.popularity(s, n.popularity));
    if (n.senate) { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + n.senate, 0, 100); out.push(`the Senate's favour ${sgn(n.senate)}`); }
    if (n.legions) { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + n.legions, 0, 100); out.push(`the legions' loyalty ${sgn(n.legions)}`); }
  }
  return fx.join(...out);
}
const STAND = ['while they are hunted', 'while they are outside the law', 'when they are tolerated', 'when they have the emperor\'s favour', 'when theirs is the religion of the state'];
const unfit = (s: GameState, l: LexSacra): string | undefined => (fits(s, l) ? undefined : l.need[0] === l.need[1] ? `Only ${STAND[l.need[0]]}.` : christianStatus(s) < l.need[0] ? `Only ${STAND[l.need[0]]}.` : 'Not with the Christians standing as they do.');
const known = (s: GameState): LexSacra[] => LEGES.filter((l) => s.year >= l.from);

ACTIONS.push(
  {
    id: 'lex_sacra', name: 'Make a Law on Religion', category: 'religion',
    desc: 'You are Princeps, and what you sign is law from Britain to the Euphrates, once the weather lets it arrive. One a year is as much as the provinces can read.',
    visible: (s) => s.princepsId === s.playerId && s.year >= 100,
    blocked: (s) => (absMonth(s) - (s.flags.lexSacraAt ?? -1e6) < 12 ? 'You made or unmade such a law within the year.' : null),
    arg: { kind: 'route', label: 'Which?', options: (s) => {
      const laws = rel(s).laws ?? {};
      return [
        ...lawsInForce(s).map((l) => ({ value: `-${l.id}`, label: `Take back: ${l.name}`, detail: `The law of ${laws[l.id].by}, ${yearLabel(laws[l.id].y)}. The Senate's favour −2.` })),
        ...known(s).filter((l) => !laws[l.id] || !fits(s, l)).map((l) => ({ value: l.id, label: l.name, detail: `${l.what} ${costs(s, l, true)}.`, disabled: l.side === 'gods' && isChristian(s) ? 'You are a Christian yourself: you could not.' : unfit(s, l) })),
      ];
    } },
    run: (s, arg) => {
      const back = (arg ?? '').startsWith('-'), l = lexById(back ? arg!.slice(1) : arg ?? '');
      if (!l) return 'Nothing is signed.';
      s.flags.lexSacraAt = absMonth(s);
      if (back) { delete rel(s).laws![l.id]; s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 2, 0, 100); log(s, `${l.name}: ${shortName(player(s))} has taken the law back.`, 'politics'); return fx.join('It comes down from the walls, and leaves a clean square', 'The Senate\'s favour −2'); }
      const out = pay(s, l, true);
      put(s, l, shortName(player(s)));
      log(s, `A law of ${shortName(player(s))}: ${l.what.charAt(0).toLowerCase()}${l.what.slice(1)}`, 'politics');
      s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} made a law on religion: ${l.name.charAt(0).toLowerCase()}${l.name.slice(1)}.`);
      return fx.join('You sign it in purple ink. By the evening there are eleven copies, and somebody in the eastern office is asking what is meant by "forthwith"', out);
    },
  },
  {
    id: 'ask_lex', name: 'Ask the Emperor for a Law', category: 'religion',
    desc: 'Emperors seldom think of laws. They are asked for them, by letter, by whoever has the right to write one: a senator, or a bishop.',
    visible: (s) => s.year >= 249 && s.princepsId !== s.playerId && !isWard(s) && !s.player.soldier && (!!player(s).senator || churchRank(s) >= 4) && !!reigningPrinceps(s),
    blocked: (s) => (player(s).exiled ? 'An exile\'s letters are not opened.' : absMonth(s) - (s.flags.askLexAt ?? -1e6) < 24 ? 'You asked him for a law less than two years ago.' : s.player.influence < ASK ? `You need ${ASK} influence.` : null),
    odds: (s, arg) => { const l = lexById(arg ?? ''); return l ? askOdds(s, l) : undefined; },
    arg: { kind: 'route', label: 'For which?', options: (s) => known(s).filter((l) => !rel(s).laws?.[l.id] && fits(s, l)).map((l) => ({ value: l.id, label: l.name, detail: `${l.what} ${pct(askOdds(s, l))}: he makes it. ${costs(s, l, false)}; dignitas +5. If he will not, his opinion −4. Influence −${ASK} either way.`, disabled: l.side === 'gods' && isChristian(s) ? 'You could not ask for that.' : l.side === 'church' && !isChristian(s) && (rel(s).favour ?? 0) < 0 ? 'He would wonder what you were up to.' : undefined })) },
    run: (s, arg) => {
      const l = lexById(arg ?? ''), pr = reigningPrinceps(s);
      if (!l || !pr) return 'Nothing is written.';
      s.flags.askLexAt = absMonth(s);
      const spent = fx.influence(s, -ASK), ok = rand(s) < askOdds(s, l);
      if (!ok) { addOpinion(pr, -4, 'you asked for a law that he did not want'); return fx.join(`The answer comes after seven weeks, and thanks you for your concern`, spent, `${shortName(pr)}'s opinion −4`); }
      put(s, l, shortName(pr));
      log(s, `On the petition of ${shortName(player(s))}, ${shortName(pr)} has made a law: ${l.what.charAt(0).toLowerCase()}${l.what.slice(1)}`, 'politics');
      s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pr)} made a law at the asking of ${shortName(player(s))}: ${l.name.charAt(0).toLowerCase()}${l.name.slice(1)}.`);
      return fx.join('Your own sentences come back to you in the imperial hand, with the adjectives taken out', spent, pay(s, l, false), fx.dignitas(s, 5));
    },
  },
);
const ASK = 15;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** An emperor hears the man he likes, and what he was half minded to do already. */
export function askOdds(s: GameState, l: LexSacra): number {
  const pr = reigningPrinceps(s);
  if (!pr) return 0;
  const xn = christianEmperor(s), julian = pr.hist === 'julian';
  const bent = l.side === 'church' ? (xn ? 0.2 : -0.12) : l.side === 'gods' ? (julian ? 0.35 : xn ? -0.4 : pr.traits.includes('pious') ? 0.15 : 0.05) : 0.12;
  return clamp(0.12 + pr.opinion / 300 + stat(player(s), 'oratory') * 0.01 + s.player.influence / 2500 + bent + (churchRank(s) >= 4 && xn ? 0.1 : 0) + ((l.now.treasury ?? 0) < 0 && s.world.treasury < 1_000_000 ? -0.15 : 0), 0.02, 0.85);
}
