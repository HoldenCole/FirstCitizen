// The stock scenes in the dress of their age (R538c). A pending scene whose context carries `day` is told and answered from
// data/dailyLife.ts in place of its older words: the event keeps its id, its place in the queue and its gate, so nothing
// that waits for it has to know. The baths, the races when you go yourself, the tax, the poor man's street and the farm
// have no older scene to stand in, and come as `cotidie`. The words of the standing actions by age are here too
// (data/periodWords.ts). Loaded last: it wraps what the others have registered.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import { ACTIONS } from './actions';
import { FREED_WORDS, type DayGain, type DayReply, type DayScene, type Place } from '../data/dailyLife';
import { isFreedman } from './libertusState';
import { DECISIONS } from './decisions';
import { ACTION_WORDS, DECISION_WORDS, type Words } from '../data/periodWords';
import { PROPERTY_TYPES } from '../data/world';
import { ageOfDay, dayInstead, dayOf, hasDay, takeDay } from './cotidieState';
import { houseManInRome } from './presence';
import { humbleBorn } from './station';
import { addOpinion, addRelation, age, player, sgn, shortName, STAT_NAMES } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const ORDER = ['money', 'dignitas', 'popularity', 'clients', 'influence', 'stress', 'health'] as const;
const WORD = { money: 'denarii', dignitas: 'dignitas', popularity: 'popularity', clients: 'clients', influence: 'influence', stress: 'stress', health: 'health' };
/** What an answer does, in numbers. */
export function gainWords(g: DayGain): string {
  const out = ORDER.filter((k) => g[k]).map((k) => (k === 'money' ? `${g.money! > 0 ? '+' : '−'}${Math.abs(g.money!).toLocaleString('en-US')} denarii` : `${WORD[k]} ${sgn(g[k]!)}`));
  if (g.op) out.unshift(`his opinion ${sgn(g.op)}`);
  if (g.house) out.unshift(`their house ${sgn(g.house)}`);
  return out.join(', ') || 'nothing changes';
}
function give(s: GameState, c: Ctx, g: DayGain): string[] {
  const out = ORDER.filter((k) => g[k]).map((k) => fx[k](s, g[k]!));
  const p = s.people[String(c.pid ?? '')];
  if (g.op && p) { addOpinion(p, g.op, 'A day at his side'); out.unshift(`his opinion ${sgn(g.op)}`); }
  if (g.house && s.families[String(c.fam)]) { addRelation(s, String(c.fam), g.house); out.unshift(`their house ${sgn(g.house)}`); }
  return out;
}
const names = (s: GameState, c: Ctx, t0: string): string => {
  const t = isFreedman(s) ? FREED_WORDS.reduce((a, [x, y]) => a.replace(x, y), t0) : t0;
  const p = s.people[String(c.pid ?? '')], h = c.fam ? houseManInRome(s, String(c.fam)) : undefined;
  return t.replace(/\bPATRON\b/g, p ? shortName(p) : 'the great man').replace(/(^|[.!?"] )?\bHOST\b/g, (_m, a?: string) => (a ?? '') + (h ? shortName(h) : a === undefined ? 'your host' : 'Your host'));
};
const reply = (d: DayScene, i: number): DayReply => d.replies[i];
const hint = (s: GameState, r: DayReply): string => {
  if (!r.k) { const t = gainWords(r.d); return t.charAt(0).toUpperCase() + t.slice(1); }
  return `${STAT_NAMES[r.k]} check ${Math.round(fx.checkChance(s, r.k, r.n ?? 7) * 100)}%: ${gainWords(r.d)}; otherwise ${gainWords(r.bad ?? {})}`;
};
/** What he must have in hand: the most the answer can cost him, well or badly. */
const costOf = (r: DayReply): number => Math.max(0, -(r.d.money ?? 0), -(r.bad?.money ?? 0));
/** A man who can afford none of the answers may still give the cheapest: he owes it. */
const cheapest = (d: DayScene): DayReply => d.replies.reduce((a, b) => (costOf(b) < costOf(a) ? b : a));
const blocked = (s: GameState, d: DayScene, r: DayReply): string | null => (costOf(r) > 0 && s.player.money < costOf(r) && !(r === cheapest(d)) ? `You need ${costOf(r).toLocaleString('en-US')} denarii.` : null);
function answer(s: GameState, c: Ctx, r: DayReply): string {
  const ok = !r.k || fx.roll(s, fx.checkChance(s, r.k, r.n ?? 7));
  return fx.join(names(s, c, ok ? r.say : r.sad ?? 'It goes badly'), ...give(s, c, ok ? r.d : r.bad ?? {}));
}

/** An option of an older scene, which becomes the answer of the day when the scene carries one. */
const option = (i: number, o: EventOption): EventOption => ({
  ...o,
  labelFn: (s, c) => { const d = dayOf(c.day); return d ? names(s, c, reply(d, i)?.label ?? o.label) : o.labelFn?.(s, c) ?? o.label; },
  hint: (s, c) => { const d = dayOf(c.day); return d ? (reply(d, i) ? hint(s, reply(d, i)) : '') : o.hint?.(s, c) ?? ''; },
  hidden: (s, c) => { const d = dayOf(c.day); return d ? !reply(d, i) : o.hidden?.(s, c) ?? false; },
  blocked: (s, c) => { const d = dayOf(c.day); return d ? (reply(d, i) ? blocked(s, d, reply(d, i)) : 'Not today') : o.blocked?.(s, c) ?? null; },
  effect: (s, c) => { const d = dayOf(c.day); return d ? answer(s, c, reply(d, i)) : o.effect(s, c); },
});
/** An answer that only the day has. */
const extra: EventOption = { label: 'Let it be.', hint: () => 'Nothing changes', hidden: () => true, blocked: () => 'Not today', effect: () => '' };
function dressed(ev: EventDef): EventDef {
  const opts = [...ev.options, ...Array.from({ length: Math.max(0, 3 - ev.options.length) }, () => extra)];
  return {
    ...ev,
    title: (s, c) => dayOf(c.day)?.title ?? ev.title(s, c),
    text: (s, c) => { const d = dayOf(c.day); return d ? names(s, c, d.text) : ev.text(s, c); },
    valid: (s, c) => (c.day ? !!dayOf(c.day) && s.player.inRome : ev.valid?.(s, c) ?? true),
    options: opts.map((o, i) => option(i, o)),
  };
}

// ——— the scenes that had no older one ———
const MORE: Place[] = ['tax', 'street', 'farm', 'games'];
const poor = (s: GameState): boolean => humbleBorn(s) && !player(s).senator && !s.flags.equestrian && s.player.money < 5_000;
const farmer = (s: GameState): boolean => s.player.properties.some((p) => PROPERTY_TYPES[p.type]?.rural);
const lives = (s: GameState, p: Place): boolean => (p === 'street' ? poor(s) : p === 'farm' ? farmer(s) : true) && hasDay(s, p);
const open = (s: GameState): Place[] => MORE.filter((p) => lives(s, p));
const grown = (s: GameState): boolean => age(s, player(s)) >= 16 && !(imperialNames(s) && s.princepsId === s.playerId);
EVENTS.cotidie = {
  ...dressed({
    id: 'cotidie', image: '🏛', title: () => 'A Day in Rome', text: () => 'The street is as it was yesterday.',
    options: [0, 1, 2].map((): EventOption => ({ label: 'Go on.', hint: () => 'Nothing changes', effect: () => '' })),
  }),
  weight: (s) => (s.player.inRome && grown(s) && open(s).length ? 14 : 0), cooldown: 9,
  ctx: (s) => { const l = open(s); return l.length ? { day: takeDay(s, l[(s.seed + s.stats.monthsPlayed) % l.length]) } : undefined; },
  valid: (s, c) => !!dayOf(c.day) && s.player.inRome,
};
/** The same with a man in it: a day at the side of the great man followed. */
EVENTS.cotidie_magister = { ...EVENTS.cotidie, id: 'cotidie_magister', weight: undefined, cooldown: undefined, ctx: undefined, valid: (s, c) => !!dayOf(c.day) && s.player.inRome && !!s.people[String(c.pid)]?.alive };

// ——— the older scenes ———
for (const id of ['salutatio', 'nundinae', 'chariot_races', 'dinner_invitation', 'casus_causa', 'casus_cliens', 'casus_contio', 'casus_opus']) EVENTS[id] = dressed(EVENTS[id]);
/** The scenes the month draws by lot take the age's version as they are drawn. */
for (const [id, places] of [['chariot_races', ['races', 'games']], ['dinner_invitation', ['dinner']]] as [string, Place[]][]) {
  const ev = EVENTS[id];
  const ctx = ev.ctx;
  ev.ctx = (s) => {
    const c = ctx ? ctx(s) : {};
    if (!c) return undefined;
    const p = places.find((x) => hasDay(s, x));
    const d = p ? dayInstead(s, p) : '';
    return d ? { ...c, day: d } : c;
  };
}

// ——— going yourself: the baths, the races, a great man's side ———
/** Months between two of these at one place. */
export const DAY_GAP = 5;
function goes(id: string, p: Place): void {
  const a = ACTIONS.find((x) => x.id === id);
  if (!a) return;
  const run = a.run;
  a.run = (s, arg) => {
    const out = run(s, arg);
    const now = s.stats.monthsPlayed, k = `told_dayAt_${p}`;
    // a man with nothing on the race has the day to look about him; one who has bet watches it run (engine/race.ts)
    const idle = p === 'races' && s.pending.length === 1 && s.pending[0].eventId === 'race_laps' && !Number(s.pending[0].ctx.stake);
    if ((!s.pending.length || idle) && s.player.inRome && now - (s.flags[k] ?? -99) >= DAY_GAP && hasDay(s, p)) {
      s.flags[k] = now;
      if (idle) s.pending.pop();
      s.pending.push({ eventId: p === 'mentor' ? 'cotidie_magister' : 'cotidie', ctx: p === 'mentor' ? { pid: arg ?? '', day: takeDay(s, p) } : { day: takeDay(s, p) } });
    }
    return out;
  };
}
goes('go_baths', 'baths');
goes('go_races', 'races');
goes('tirocinium', 'mentor');

// ——— the standing actions, decisions and their hints, in the words of the age ———
const now = (s: GameState, w: Words) => { const a = ageOfDay(s); return a && w[a]; };
for (const a of ACTIONS) {
  const w = ACTION_WORDS[a.id];
  if (!w) continue;
  const name = a.nameNow, desc = a.descNow, gain = a.gain;
  a.nameNow = (s) => now(s, w)?.name ?? name?.(s) ?? a.name;
  a.descNow = (s) => now(s, w)?.desc ?? desc?.(s) ?? a.desc;
  if (gain) a.gain = (s) => { const swap = now(s, w)?.gain; const g = gain(s); return swap ? swap.reduce((t, [x, y]) => t.split(x).join(y), g) : g; };
}
// a tribune does not wait for a tribune to call the people together (R809)
{
  const a = ACTIONS.find((x) => x.id === 'speech_rostra')!, name = a.nameNow!, desc = a.descNow!, his = (s: GameState): boolean => player(s).currentOffice === 'tribune_plebs' && !!now(s, ACTION_WORDS.speech_rostra) && /Tribune Calls/.test(name(s));
  a.nameNow = (s) => (his(s) ? 'Call the People Together' : name(s)); a.descNow = (s) => (his(s) ? 'You are tribune, and your herald may call them whenever you like. Be short: they have come about the levy, or the price of corn. Wins popularity, if it goes well.' : desc(s));
}
for (const d of DECISIONS) {
  const w = DECISION_WORDS[d.id];
  if (!w) continue;
  d.nameNow = (s) => now(s, w)?.name ?? d.name;
  d.descNow = (s) => now(s, w)?.desc ?? d.desc;
}
