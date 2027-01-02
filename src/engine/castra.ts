// A soldier's years (R892). He drilled until his officers thought the world of him and his tent would have died for him, and
// then there was nothing to do with it, and where there was no war there was no fight either. Now a fight always comes: in a
// war he is never three months without one that is his to fight, and at a quiet post there are robbers, pirates and villages
// that have had enough. Every other month or so there is a day on which he has to decide something, each of them once in a
// life. And what the officers and the tent think of him is worth something: asking takes nothing from it, each thing wants so much of it, and
// he may not ask for the same thing again at once. A raid that he leads himself, a place on the roll,
// double pay, the war in the next province, a tribune's place; on a night over the wall, a song, or seven men who keep by
// him in the next fight. The words are data/castra.ts.
import { CAMP_DAYS, CRY, OVER, RAID_END, RAID_HOME, RAID_IN, RAID_OUT, RAID_TITLE, RAID_WHERE, TARGETS, type CampDay, type CampPick } from '../data/castra';
import { PROVINCES } from '../data/world';
import { ACTIONS } from './actions';
import { isCaptive } from './captiveState';
import { absMonth } from './courts';
import * as fx from './effects';
import { EVENTS } from './events';
import { noteJourney } from './iterVitae';
import { isFreedman } from './libertusState';
import { COVER, edge, noteFight } from './manus';
import { lot, NAMES } from './origoState';
import type { Way } from './papilio';
import { joinStaff } from './provinces';
import { governorOf } from './provstate';
import { chance, clamp } from './rng';
import { told, type Ctx, type Pick } from './scenae';
import { atWar, decreeHolds, legionPosting, promotionBlock, raidCtx, rankIn, SKIRMISH_OF } from './soldier';
import { enemyHere, keepMates, nickOf } from './soldierState';
import { tellIndex } from './told';
import type { GameState, Person, Soldier, StatKey, War } from './types';
import { addYears, log, player, shortName, yearLabel, yearsBetween } from './util';

const warOf = (s: GameState, sol: Soldier): War | undefined => { const w = atWar(s, sol); return w && enemyHere(s, w) ? w : undefined; };
const summer = (m: number): boolean => m >= 2 && m <= 9;
const upper = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const pct = (p: number): string => `${Math.round(p * 100)}%`;

// ————————————————— The words —————————————————
/** His tentmate and his centurion, with a capital where the sentence begins. */
function put(s: GameState, c: Ctx, t: string): string {
  const sol = s.player.soldier, who: Record<string, string> = { mate: nickOf(String(c.m ?? sol?.comrades[0] ?? 'your tentmate')), cent: (sol?.rank ?? 0) >= 3 ? 'the commander of the camp' : 'the centurion' };
  return t.replace(/\{(mate|cent)\}/g, (_m, k: string, at: number) => (at === 0 || /(^|\n|[.?!:]"? |")$/.test(t.slice(0, at)) ? upper(who[k]) : who[k]));
}
/** One of his tent, always another than the last. */
const mateNow = (s: GameState): string => { const l = s.player.soldier?.comrades ?? []; if (!l.length) return 'your tentmate'; const n = s.flags.casMate = (s.flags.casMate ?? -1) + 1; return l[n % l.length]; };
const odds = (s: GameState, k: StatKey, d: number): number => clamp(fx.checkChance(s, k, d) + (k === 'martial' ? edge(s) : 0), 0.05, 0.95);

for (const d of CAMP_DAYS) {
  const opts = (s: GameState, c: Ctx): Pick[] => d.opts.map((o: CampPick) => ({
    say: put(s, c, o.say), then: put(s, c, o.then), g: o.g, also: o.up ? `${NAMES[o.up]} +1` : undefined,
    ...(o.k ? { p: odds(s, o.k, o.d ?? 6), bad: put(s, c, o.bad ?? ''), bg: o.bg } : {}),
  }));
  EVENTS[`cas_${d.id}`] = told({ id: `cas_${d.id}`, image: d.image, title: () => d.title, valid: (s) => !!s.player.soldier }, {
    beat: (s, c) => (s.player.soldier ? { text: put(s, c, d.text), opts: opts(s, c) } : undefined), acts: 1,
    then: (s, _c, i, _x, out, ok) => { const up = d.opts[i]?.up; return up && ok ? `${out.replace(/\.$/, '')}; ${fx.improve(s, up)}.` : out; },
  });
}

// ————————————————— The raid that he leads —————————————————
const SHARE = [0.2, 0.55, 1], RAID_REGARD = [0, 4, 10];
function raidBeat(s: GameState, c: Ctx): { text: string; opts: Pick[] } | undefined {
  const sol = s.player.soldier; if (!sol) return undefined;
  const step = Number(c.step ?? 0), t = TARGETS[Number(c.t ?? 0)] ?? TARGETS[0], say = (x: string): string => put(s, c, x);
  if (step === 0) return { text: say(RAID_WHERE(!!warOf(s, sol), Number(c.w ?? 0))), opts: TARGETS.map((x, i) => ({ say: x.say, then: say(x.then), also: `if both halves of the night go well, ${x.loot} denarii and renown +${x.renown}; if only one does, about half of it${x.hard ? `; the odds are ${x.hard > 1 ? 'a good deal ' : ''}harder` : ''}`, k: String(i) })) };
  if (step === 1) { const r = RAID_IN[Number(c.v ?? 0) % RAID_IN.length]; return { text: say(r.text), opts: r.opts.map((o) => ({ say: say(o.say), p: odds(s, o.k, 5 + t.hard), then: say(o.then), bad: say(o.bad), also: `half the night is won (${NAMES[o.k]})`, alsoBad: 'you must do it the hard way, health −4', bg: { health: -4 } })) }; }
  return { text: say(RAID_OUT(Number(c.sc) > 0, Number(c.o ?? 0))), opts: RAID_HOME.map((o) => ({ say: o.say, p: odds(s, o.k, 6 + t.hard), then: o.then, bad: o.bad, also: `you bring it home (${NAMES[o.k]})`, alsoBad: 'you lose much of it, health −6', bg: { health: -6 } })) };
}
EVENTS.cas_raid = told({ id: 'cas_raid', image: '🗡', title: (_s, c) => RAID_TITLE[Number(c.step ?? 0)] ?? RAID_TITLE[0], valid: (s) => !!s.player.soldier }, {
  beat: raidBeat, acts: 1,
  then: (s, c, i, _x, out, ok) => {
    const sol = s.player.soldier!, step = Number(c.step ?? 0);
    if (step === 0) { s.pending.unshift({ eventId: 'cas_raid', ctx: { ...c, step: 1, t: i, sc: 0 } }); return; }
    const sc = Number(c.sc ?? 0) + (ok ? 1 : 0);
    if (step === 1) { s.pending.unshift({ eventId: 'cas_raid', ctx: { ...c, step: 2, sc } }); return; }
    const t = TARGETS[Number(c.t ?? 0)] ?? TARGETS[0], renown = Math.round(t.renown * SHARE[sc]), regard = RAID_REGARD[sc];
    sol.renown += renown; sol.regard = clamp(sol.regard + regard, 0, 100); sol.lastFight = absMonth(s); s.flags.casSaw = absMonth(s);
    const got = [fx.money(s, Math.round(t.loot * SHARE[sc])), `renown +${renown}`, regard ? `officers' regard +${regard}` : '', noteFight(s, sc > 0)].filter(Boolean).join('; ');
    return `${out}\n\n${put(s, c, RAID_END(sc))} ${upper(got)}${/[.!]$/.test(got) ? '' : '.'}`;
  },
});

// ————————————————— Month by month —————————————————
/** In a war he is not longer than this without a fight of his own, and at a quiet post not longer than that. */
const IN_WAR = 3, IN_PEACE = 4, OLD_HAND = 5, ONCE = 8, REST = 2, LATER = 3, MANY = 9;
export function ranksMonthly(s: GameState): void {
  const sol = s.player.soldier;
  if (!sol) { for (const k of ['casIn', 'casSaw', 'casPay', 'casCover', 'casRoll', 'casRaid', 'casCry', 'casRaids']) delete s.flags[k]; return; }
  if (s.gameOver || !player(s).alive || isCaptive(s)) return;
  const at = absMonth(s), first = (s.flags.casIn ??= at);
  if (s.flags.soldierWarYear !== s.year && sol.lastFight === at) s.flags.casRaids = (s.flags.casRaids ?? 0) + 1;
  if (s.flags.casPay) s.player.money += rankIn(sol).pay;
  if (s.pending.length) return;
  const war = warOf(s, sol), last = Math.max(first, s.flags.casSaw ?? first, s.flags.pugnaAt ?? first, s.flags.casSaw === undefined && sol.lastFight > -1e5 ? sol.lastFight : first), since = at - last, years = yearsBetween(sol.enlistedYear, s.year), least = war ? IN_WAR : years > OLD_HAND ? ONCE : IN_PEACE; // after five years of a quiet post there is one in a summer
  if (summer(s.month) && since >= least && (since > least || chance(s, 0.6))) {
    s.flags.casSaw = at;
    s.pending.push({ eventId: 'soldier_fight', ctx: war ? { ...SKIRMISH_OF(s, war), mine: 1 } : raidCtx(s) }); return;
  }
  // the days on which he has to decide something, and nothing in the month after one of them
  const done = s.flags.casN ?? 0;
  if (at - (s.flags.casAt ?? first) < (done < MANY ? REST : LATER)) return;
  const cold = s.month >= 10 || s.month <= 1;
  const fits = (d: CampDay): boolean => !s.flags[`cas_did_${d.id}`] && (!d.when || (d.when === 'war') === !!war) && (!d.at || (d.at === 'winter') === cold) && (d.month === undefined || d.month === s.month) && years >= (d.from ?? 0);
  const next = CAMP_DAYS.filter(fits).sort((a, b) => Number(b.month !== undefined) - Number(a.month !== undefined) || lot(s.seed, `cas_${a.id}`) - lot(s.seed, `cas_${b.id}`))[0];
  if (!next) return;
  s.flags.casAt = at; s.flags.casN = done + 1; s.flags[`cas_did_${next.id}`] = 1;
  s.pending.push({ eventId: `cas_${next.id}`, ctx: { m: mateNow(s) } });
}

// ————————————————— What he is owed —————————————————
interface Buy { id: string; of: 'regard' | 'bond'; /** how much of it he must have: asking takes none of it away */ need: number; name: string; gives: (s: GameState, sol: Soldier) => string; p?: (s: GameState, sol: Soldier) => number; shown?: (s: GameState, sol: Soldier) => boolean; why?: (s: GameState, sol: Soldier) => string | undefined; run: (s: GameState, sol: Soldier) => string }
const again = (s: GameState, k: string, months: number): string | undefined => { const left = months - (absMonth(s) - (s.flags[k] ?? -1e9)); return left > 0 ? `Not for another ${left} month${left === 1 ? '' : 's'}` : undefined; };
const general = (s: GameState, sol: Soldier): Person | undefined => { const g = governorOf(s, sol.province); return g?.alive && !g.exiled && g.id !== s.playerId && g.id !== s.princepsId ? g : undefined; };
const NEXT = 0.15, CAUGHT = 4, TRIBUNE = { renown: 55 }, BETWEEN = 2;
const overOdds = (s: GameState): number => clamp(fx.checkChance(s, 'intrigue', 6) + NEXT, 0.1, 0.95);
const tribuneOdds = (sol: Soldier): number => clamp(0.35 + (sol.renown - TRIBUNE.renown) / 130, 0.35, 0.9);
export const BUYS: readonly Buy[] = [
  { id: 'raid', of: 'regard', need: 45, name: 'Lead a raid of your own', gives: () => `twenty men, and you choose where: up to ${TARGETS[2].loot} denarii and renown +${TARGETS[2].renown}`,
    why: (s) => (player(s).health < 40 ? 'You are too badly wounded' : !summer(s.month) ? 'Not in the winter' : again(s, 'casRaid', 4)),
    run: (s) => { s.flags.casRaid = absMonth(s); s.pending.push({ eventId: 'cas_raid', ctx: { step: 0, m: mateNow(s), v: tellIndex(s, 'raid_in', RAID_IN.map((_x, i) => i)), w: tellIndex(s, 'raid_where', s.flags.casRaided ? [1, 2, 3] : [0]), o: tellIndex(s, 'raid_out', [0, 4, 8, 1, 5, 6, 2, 3, 7]) } }); s.flags.casRaided = 1; return 'You ask him. He looks at you, and sends for the man with the map'; } },
  { id: 'roll', of: 'regard', need: 60, name: 'Be moved up the roll', gives: (s, sol) => `counts as one campaign more, and seniority is what a rank waits for: ${sol.campaigns} now${promotionBlock(s) ? `. Next rank: ${promotionBlock(s)!.replace(/^./, (c) => c.toLowerCase())}` : ''}`,
    shown: (_s, sol) => sol.rank < 5, why: (s) => again(s, 'casRoll', 12),
    run: (s, sol) => { s.flags.casRoll = absMonth(s); sol.campaigns++; return `The clerk scratches out a line, and writes you in above it, between two men with grey hair. Campaigns ${sol.campaigns}`; } },
  { id: 'pay', of: 'regard', need: 70, name: 'Be put on double pay', gives: (_s, sol) => `+${rankIn(sol).pay} denarii every month, for as long as you serve`, shown: (s) => !s.flags.casPay,
    run: (s, sol) => { s.flags.casPay = 1; return `It is read out in front of the standards: double pay, for what you have done. +${rankIn(sol).pay} denarii a month`; } },
  { id: 'war', of: 'regard', need: 35, name: 'Be sent where the fighting is', gives: (s, sol) => { const to = legionPosting({ ...s }, sol.province), w = s.world.wars.find((x) => x.province === to); return `you are moved to ${PROVINCES[to]?.name ?? to}${w ? `, to the war with ${w.name}` : ''}`; },
    shown: (s, sol) => !warOf(s, sol) && s.world.wars.some((w) => w.province !== sol.province && w.province === legionPosting({ ...s }, sol.province)), why: (s) => (decreeHolds(s) ? 'The Senate holds you here' : undefined),
    run: (s, sol) => { sol.province = legionPosting({ ...s }, sol.province); noteJourney(s, sol.province, 'ranks'); return `They are glad to have somebody who asks. You march to ${PROVINCES[sol.province]?.name ?? sol.province}, and your tent comes with you, and has something to say about it`; } },
  { id: 'rome', of: 'regard', need: 65, name: 'Be named in the letter to Rome', gives: () => 'dignitas +3, popularity +4, influence +2, for the day when you come home', why: (s) => again(s, 'casRome', 12),
    run: (s) => { s.flags.casRome = absMonth(s); return fx.join('It is one line, near the end, after the corn. They read it out in the Senate, and somebody asks who that is', fx.dignitas(s, 3), fx.popularity(s, 4), fx.influence(s, 2)); } },
  { id: 'tribune', of: 'regard', need: 80, name: 'Ask for a tribune\'s place', gives: () => 'you leave the ranks, and are an officer on the general\'s staff. If he says no you may ask again in a year', p: (_s, sol) => tribuneOdds(sol),
    shown: (s) => !isFreedman(s) && !s.flags.peregrinus, why: (s, sol) => again(s, 'casTrib', 12) ?? (sol.renown < TRIBUNE.renown ? `It wants renown ${TRIBUNE.renown}: you have ${sol.renown}` : decreeHolds(s) ? 'The Senate holds you here' : !general(s, sol) ? 'There is no general here to ask' : undefined),
    run: (s, sol) => {
      const g = general(s, sol)!; s.flags.casTrib = absMonth(s);
      if (!fx.roll(s, tribuneOdds(sol))) return `${shortName(g)} hears you out. "I have four of those," says he, "and I would give you all of them for one like you where you are"`;
      const prov = sol.province, pc = player(s);
      keepMates(s); delete s.player.soldier; delete s.flags.soldierIdle;
      joinStaff(s, g, prov, 'tribune'); s.player.staffPost!.untilYear = addYears(s.year, 1);
      if (!pc.offices.some((o) => o.office === 'military_tribune')) pc.offices.push({ office: 'military_tribune', year: s.year });
      log(s, `${shortName(g)} takes you out of the ranks, and makes you a military tribune.`, 'war');
      s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)} was made a military tribune out of the ranks.`);
      return fx.join(`${shortName(g)} takes off his own belt, and gives it to you. Your tent has come to look at it. They do not know whether to salute, and then they do, all seven, very badly`, 'you are a military tribune', fx.dignitas(s, 8));
    } },
  { id: 'cry', of: 'bond', need: 50, name: 'Let them shout your name', gives: () => 'renown +6', why: (s) => again(s, 'casCry', 6),
    run: (s, sol) => { s.flags.casCry = absMonth(s); sol.renown += 6; return `${put(s, { m: mateNow(s) }, CRY[Math.max(0, tellIndex(s, 'casCry', CRY.map((_x, i) => i)))])} Renown +6`; } },
  { id: 'cover', of: 'bond', need: 40, name: 'Have them keep by you', gives: () => `+${pct(COVER)} to everything that you try in your next fight`, shown: (s) => !s.flags.casCover, why: (s) => again(s, 'casKept', 4),
    run: (s) => { s.flags.casCover = 1; s.flags.casKept = absMonth(s); return put(s, { m: mateNow(s) }, '{mate} marks it out with pebbles: you here, and the seven of them there. Nobody is to come at you from the side'); } },
  { id: 'over', of: 'bond', need: 30, name: 'A night over the wall', gives: () => `35 to 90 denarii, and stress −14; if you are caught, officers' regard −${CAUGHT}`, p: overOdds, why: (s) => again(s, 'casOver', 2),
    run: (s, sol) => {
      s.flags.casOver = absMonth(s);
      const ok = fx.roll(s, overOdds(s)), l = ok ? OVER.yes : OVER.no, t = l[Math.max(0, tellIndex(s, ok ? 'casOverYes' : 'casOverNo', l.map((_x, i) => i)))].replace(/\.$/, '');
      if (ok) return fx.join(t, fx.money(s, 35 + lot(s.seed, `over${absMonth(s)}`) % 56), fx.stress(s, -14));
      sol.regard = clamp(sol.regard - CAUGHT, 0, 100); return fx.join(t, `officers' regard −${CAUGHT}`, fx.stress(s, -4));
    } },
];
/** What he can ask for now, for his page and for the picker. */
export function owed(s: GameState, of?: 'regard' | 'bond'): (Way & { of: 'regard' | 'bond' })[] {
  const sol = s.player.soldier; if (!sol) return [];
  const lately = BETWEEN - (absMonth(s) - (s.flags.casAsked ?? -1e9));
  return BUYS.filter((b) => (!of || b.of === of) && (b.shown?.(s, sol) ?? true)).map((b) => ({ id: b.id, of: b.of, name: b.name, p: b.p?.(s, sol) ?? 1, gives: b.gives(s, sol), cost: '',
    why: Math.round(sol[b.of]) < b.need ? `It wants ${b.of === 'regard' ? 'regard' : 'a bond of'} ${b.need}: you have ${Math.round(sol[b.of])}` : b.why?.(s, sol) ?? (b.of === 'regard' && lately > 0 ? `You have asked for something lately: ${lately === 1 ? 'next month' : `in ${lately} months`}` : undefined) }));
}
ACTIONS.push({
  id: 'camp_ask', name: 'Call In What You Are Owed', category: 'camp',
  desc: 'Your officers think well of you, and so does your tent. That is worth something, if you ask.',
  descNow: (s) => `Your officers' regard is ${Math.round(s.player.soldier?.regard ?? 0)}, and the bond of your tent ${Math.round(s.player.soldier?.bond ?? 0)}. That opens doors: a raid of your own, a place on the roll, double pay; a song about you, or seven men at your side. Asking takes nothing from it.`,
  visible: (s) => !!s.player.soldier,
  blocked: (s) => (owed(s).some((w) => !w.why) ? null : 'There is nothing that you could ask for now.'),
  arg: { kind: 'route', label: 'What will you ask for?', options: (s) => owed(s).map((w) => ({ value: w.id, label: w.name, detail: `${w.why ? `${w.why}. ` : ''}${w.p < 1 ? `${pct(w.p)}: ` : ''}${upper(w.gives)}`, disabled: w.why })) },
  run: (s, id) => {
    const sol = s.player.soldier!, b = BUYS.find((x) => x.id === id) ?? BUYS[0];
    if (b.of === 'regard') s.flags.casAsked = absMonth(s);
    return b.run(s, sol).replace(/([^.!?"])$/, '$1.');
  },
});
