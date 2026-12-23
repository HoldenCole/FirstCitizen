// The heir's first morning (R710), the month after the funeral, and what comes of it: who he is, the people at his door, one
// of his own who asks him for something, and what he wants himself. Later what the dead man left undone comes to him, and
// what he said to the one who asked. The words are data/heresMane.ts and data/mortes.ts (REST). Two heads of a house do not
// have the same morning (engine/domusMemoria.ts).
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { ASK, DOOR, MANE_TITLES, POST, WAKE, WAKE_BOY, WAKE_POOR, WANT, WANT_POOR, type AskRel, type Mane } from '../data/heresMane';
import { REST, REST_AWAY, REST_TITLES, type RestKey } from '../data/mortes';
import { VOWS, type VowKey } from '../data/proposita';
import type { Beat, Ctx, Pick } from './scenae';
import { told } from './scenae';
import { chain } from './vitae';
import { swear } from './propositum';
import { hisWish, offered, vowOf, wish } from './propositumState';
import { houseLine, houseTurn } from './domusMemoria';
import { about } from './forma';
import { hasAtrium, inWords } from './house';
import { household } from './householdState';
import { nameOf } from './intima';
import { isWard } from './childState';
import { isCaptive } from './captiveState';
import { age, fullName, player, shortName } from './util';
import { onThrone } from './whoNow';

const now = (s: GameState): number => s.stats.monthsPlayed;
/** The months of his headship in which the first morning may come; when what was left undone does, and what he answered. */
export const MANE = [1, 4] as const, REST_FROM = 4, POST_FROM = 9, POST_UNTIL = 40;
const RELS: AskRel[] = ['mater', 'noverca', 'sib', 'steward'];
/** Every request in one row, for the house's memory: which of them has been put to a head of it already. */
const ASKS = RELS.flatMap((rel) => ASK[rel].map((_b, v) => ({ rel, v })));

/** Who of his house may ask him. A mother who was put away has her own house, and does not turn out his cupboards. */
export function askers(s: GameState): Partial<Record<AskRel, Person>> {
  const me = player(s), d = s.people[s.sflags.heresOf ?? ''], here = (p?: Person): p is Person => !!p?.alive && !p.exiled;
  const mum = s.people[me.motherId ?? ''], son = !!d && (me.fatherId === d.id || me.adoptedBy === d.id);
  const free = (p: Person) => !p.spouseId || !s.people[p.spouseId]?.alive || p.spouseId === d?.id;
  const step = d && me.fatherId === d.id ? Object.values(s.people).find((p) => here(p) && p.gender === 'f' && p.id !== me.motherId && p.id === s.sflags.heresWidow && free(p)) : undefined;
  const sib = (d?.childrenIds ?? []).map((id) => s.people[id]).filter((p) => here(p) && p.id !== me.id && age(s, p) >= 15).sort((a, b) => a.birthYear - b.birthYear)[0];
  return {
    ...(d && here(mum) && mum.id === s.sflags.heresWidow && free(mum) ? { mater: mum } : {}), ...(step ? { noverca: step } : {}), ...(son && sib ? { sib } : {}),
  };
}
/** What he may want: the wishes that are open to him, without the dead man's. */
const wants = (s: GameState): VowKey[] => { const his = hisWish(s); return offered(s).filter((k) => k !== his); };
/** The steps of this heir's morning: a boy has the one, a man without a hall two, the master of a house all four. */
type Step = 'wake' | 'door' | 'ask' | 'want';
const steps = (c: Ctx): Step[] => String(c.steps ?? 'wake').split(',') as Step[];
const stepOf = (c: Ctx): Step => steps(c)[Number(c.n ?? 0)] ?? 'wake';

function manner(s: GameState, c: Ctx): Mane {
  const me = player(s), d = s.people[s.sflags.heresOf ?? ''], son = !!d && (me.fatherId === d.id || me.adoptedBy === d.id), old = son ? 'your father' : d ? shortName(d) : 'the old master';
  const p = s.people[String(c.pid ?? '')], his = hisWish(s), st = String(c.st ?? about(s).steward);
  return {
    me: me.praenomen, full: fullName(me), age: age(s, me), year: s.year, old, Old: old.charAt(0).toUpperCase() + old.slice(1), son, raised: !!d && me.fatherId === d.id && !me.adoptedBy, adopted: !!d && me.adoptedBy === d.id, steward: st, callers: s.player.clients >= 12 ? inWords(Math.min(80, s.player.clients)) : 'a dozen',
    rel: String(c.rel ?? 'steward') as AskRel, name: p ? nameOf(p) : st, f: p?.gender === 'f', his: his ? VOWS[his].want : '',
  };
}
const SAID = [
  'You say it, aloud, to nobody. It does not sound foolish. You say it again, to be sure of that',
  'It is out before you have looked at it, and it has been there for years; it even has dust on it. So that is what you want. Nobody ever told you',
  'There. It is said. You feel like a man who has been carrying a parcel for somebody else, and turns it over, and finds his own name on it',
];
function beat(s: GameState, c: Ctx): Beat | undefined {
  const t = manner(s, c), v = Number(c.v ?? 0), at = stepOf(c);
  if (at === 'wake') return (c.boy ? WAKE_BOY : c.poor ? WAKE_POOR : WAKE)[v]?.(t);
  if (at === 'door') return DOOR[Number(c.dv ?? 0)]?.(t);
  if (at === 'ask') return ASK[t.rel][Number(c.av ?? 0)]?.(t);
  const w = wish(s), opts: Pick[] = wants(s).map((k, i) => ({ say: VOWS[k].say(w), then: SAID[i % 3], g: { stress: -3 }, also: `you will have it with ${VOWS[k].means(w).replace(/; /g, ', ')}`, k }));
  return { text: (c.poor ? WANT_POOR : WANT)[Number(c.wv ?? 0)]?.(t) ?? '', opts: [...opts, { say: 'Say that you do not know yet.', then: 'It is quite true. There is a kind of lightness in it. You go down again, and you are not in a hurry', g: { stress: -1 }, also: 'you will be asked again', k: 'none' }] };
}
Object.assign(EVENTS, {
  heres_mane: chain({
    id: 'heres_mane', image: '🌅', title: (_s, c) => MANE_TITLES[['wake', 'door', 'ask', 'want'].indexOf(stepOf(c))],
    valid: (s) => !onThrone(s) && s.sflags.heresOf !== undefined,
  }, {
    beat, who: (s, c) => (stepOf(c) === 'ask' ? s.people[String(c.pid ?? '')] : undefined), most: 4,
    more: (_s, c) => (Number(c.n ?? 0) + 1 < steps(c).length ? Number(c.n ?? 0) + 1 : undefined),
    picked: (s, c, x) => {
      const at = stepOf(c), k = x.k ?? '';
      if (at === 'wake') s.sflags.heresThought = k;
      else if (at === 'door') s.sflags.heresWay = k;
      else if (at === 'ask') s.sflags.heresHome = [c.rel, k, c.pid ?? ''].join('|');
      else if (k in VOWS) swear(s, k as VowKey);
    },
  }),
});

/** The first morning, when it is due. It is asked for once; a man in camp or in exile has had to begin without one. */
export function maneScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const at = s.flags.heresAt, me = player(s);
  if (at === undefined || s.sflags.heresOf === undefined || s.flags.heresMane || !s.player.inRome || me.exiled || s.player.soldier || isCaptive(s) || onThrone(s) || s.gameOver) return undefined;
  const m = now(s) - at, a = age(s, me), boy = isWard(s) || a < 16;
  if (m < MANE[0] || m > MANE[1] || a < 5) return undefined;
  s.flags.heresMane = 1; s.flags.nearAt = now(s);
  const poor = !hasAtrium(s), st = about(s).steward;
  if (boy) return poor ? undefined : { eventId: 'heres_mane', ctx: { n: 0, boy: 1, steps: 'wake', v: houseTurn(s, 'mane_boy', WAKE_BOY.length), st } };
  const want = !vowOf(s) && wants(s).length >= 2 ? ',want' : '';
  if (poor) return { eventId: 'heres_mane', ctx: { n: 0, poor: 1, steps: `wake${want}`, v: houseTurn(s, 'mane_poor', WAKE_POOR.length), wv: 0, st } };
  const who = askers(s), fits = ASKS.map((x, i) => (x.rel === 'steward' || who[x.rel] ? i : -1)).filter((i) => i >= 0), one = ASKS[houseLine(s, 'mane_ask', fits)];
  return { eventId: 'heres_mane', ctx: { n: 0, steps: `wake,door,ask${want}`, v: houseTurn(s, 'mane', WAKE.length), dv: houseTurn(s, 'mane_door', DOOR.length), rel: one.rel, av: one.v, wv: houseTurn(s, 'mane_want', WANT.length), st, ...(who[one.rel] ? { pid: who[one.rel]!.id } : {}) } };
}

// —— What comes of it ——
const restOf = (s: GameState): { key: RestKey; k: string; pid: string; name: string } | undefined => { const [key, k, pid, name] = (s.sflags.heresRest ?? '').split('|'); return key in REST ? { key: key as RestKey, k, pid, name } : undefined; };
const POST_TITLES: Record<AskRel, string> = { mater: 'Your Mother\'s House', noverca: 'Beans', sib: 'The Two of You', steward: 'What the Old Man Does Now' };
Object.assign(EVENTS, {
  heres_post: told({
    id: 'heres_post', image: '🗝', title: (_s, c) => (c.k === 'rest' ? REST_TITLES[String(c.key) as RestKey] : POST_TITLES[String(c.rel) as AskRel]) ?? 'What Was Left',
    valid: (s, c) => !onThrone(s) && (!c.pid || !s.people[String(c.pid)] || s.people[String(c.pid)].alive),
  }, {
    beat: (s, c) => {
      const t = manner(s, c);
      if (c.k !== 'rest') return POST[t.rel]?.({ ...t, k: String(c.did) });
      const w = s.people[s.sflags.heresWidow ?? ''];
      return REST[String(c.key) as RestKey]?.({ k: String(c.did), old: t.old, Old: t.Old, name: String(c.name || t.steward), steward: t.steward, wife: w?.alive ? nameOf(w) : '', son: t.son, young: t.age < 17 });
    },
    who: (s, c) => s.people[String(c.pid ?? '')], most: 3, acts: 1,
    then: (s, c, _i, x) => {
      if (c.key !== 'slave' || x.k !== 'free') return;
      const him = household(s).find((h) => !h.freed && (h.id === c.pid || h.name.split(' ').pop() === c.name)), pc = player(s);
      if (him) { him.freed = true; him.name = `${pc.praenomen} ${pc.nomen} ${String(c.name)}`; him.loyalty = 95; }
    },
  }),
});
/** What the dead man left undone, and what the one who asked him has made of the answer: each once, months apart. */
export function heresPost(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const at = s.flags.heresAt;
  if (at === undefined || !s.player.inRome || player(s).exiled || s.player.soldier || isWard(s) || isCaptive(s) || age(s, player(s)) < 16 || onThrone(s) || s.gameOver) return undefined;
  const m = now(s) - at, st = about(s).steward, r = restOf(s), alive = (id: string) => !s.people[id] || !!s.people[id].alive;
  if (m > POST_UNTIL) { delete s.sflags.heresRest; delete s.sflags.heresHome; return undefined; }
  if (r && m >= REST_FROM && (hasAtrium(s) || REST_AWAY.includes(r.key))) {
    delete s.sflags.heresRest;
    if (alive(r.pid) && (r.key !== 'slave' || household(s).some((h) => h.id === r.pid && !h.freed))) { s.flags.nearAt = now(s); return { eventId: 'heres_post', ctx: { k: 'rest', key: r.key, did: r.k, pid: r.pid, name: r.name, st } }; }
  }
  const [rel, did, pid] = (s.sflags.heresHome ?? '').split('|');
  if (did && m >= POST_FROM) {
    delete s.sflags.heresHome;
    if (rel in POST && alive(pid)) { s.flags.nearAt = now(s); return { eventId: 'heres_post', ctx: { k: 'home', rel, did, pid, st } }; }
  }
  return undefined;
}
