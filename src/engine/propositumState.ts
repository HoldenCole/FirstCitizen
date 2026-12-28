// What he wants (R591): what he said, how it stands, and when it comes back to him. The words are data/proposita.ts and the
// scenes engine/propositum.ts; nothing here touches the table of events, so that the death of a man may read it.
import type { Background, GameState } from './types';
import { BY_BIRTH, VOWS, type VowKey, type Wish } from '../data/proposita';
import { BACKGROUNDS } from './newgame';
import { about } from './forma';
import { isWard } from './childState';
import { isCaptive } from './captiveState';
import { isCitizen } from './citizenState';
import { isFreedman } from './libertusState';
import { HONOUR, honourAge } from './honourAge';
import { age, honours, houseHasMasks, netWorth, ownTriumphs, player } from './util';

const now = (s: GameState): number => s.stats.monthsPlayed;
/** The months of a life before he is asked; the months between one trial of it and the next. */
export const ASK_AT = 5, TRY_EVERY = 62;
/** Asked and not answered, he is asked once more after so long. */
const AGAIN = 50;

export const birthOf = (s: GameState): Background => (s.sflags.background in BACKGROUNDS ? s.sflags.background as Background : 'novus');
/** The birth that speaks in him: a founder's own, or for those who come after, what the house has become. */
export function voiceOf(s: GameState): Background {
  const b = birthOf(s);
  if (s.player.generation <= 1) return b;
  return houseHasMasks(s) ? 'nobilis' : isFreedman(s) ? 'libertus' : !isCitizen(s) ? 'provincial' : player(s).senator || s.flags.equestrian || b === 'novus' ? 'novus' : 'plebs';
}
export function wish(s: GameState): Wish {
  const a = about(s), pc = player(s), later = s.player.generation > 1;
  return {
    name: pc.praenomen, age: age(s, pc), year: s.year, wife: a.wife, child: a.child, childF: a.childF, mother: a.mother, friend: a.friend, steward: a.steward,
    masks: houseHasMasks(s), later, rich: s.flags.vowRich !== undefined ? s.flags.vowRich === 1 : later ? netWorth(s) >= 60_000 : (BACKGROUNDS[birthOf(s)]?.money ?? 0) >= 6000,
    honour: HONOUR[honourAge(s)],
  };
}

const LAND = ['farm', 'olive', 'vineyard', 'villa', 'latifundium'];
const half = (n: number, all: number, part: number): 0 | 1 | 2 => (n >= all ? 2 : n >= part ? 1 : 0);
/** How it stands: 0 not at all, 1 some of it, 2 he has it. */
export function stands(s: GameState, key: VowKey): 0 | 1 | 2 {
  const pc = player(s), p = s.player, w = wish(s);
  const had = (...o: string[]) => pc.offices.some((x) => o.includes(x.office));
  const kids = pc.childrenIds.map((c) => s.people[c]).filter((c) => c?.alive), grown = kids.some((c) => age(s, c) >= 16);
  switch (key) {
    case 'mask': return had('consul', 'censor', 'princeps') ? 2 : had('praetor', 'aedile') ? 1 : 0;
    case 'land': {
      const n = p.properties.filter((x) => LAND.includes(x.type)).length;
      return w.rich ? half(n, 4, 2) : n ? 2 : p.money >= 15_000 ? 1 : 0;
    }
    case 'own': return half([(p.works ?? []).some((w) => w.kind !== 'shrine'), (s.flags.casesWon ?? 0) >= 15, ownTriumphs(s) + honours(s) > 0, !!s.flags[`memoir_${s.playerId}`]].filter(Boolean).length, 2, 1);
    case 'home': {
      const wife = s.people[pc.spouseId ?? ''];
      return half((wife?.alive && wife.opinion >= 40 ? 1 : 0) + (kids.some((c) => age(s, c) >= 4 && c.opinion >= 40) ? 1 : 0), 2, 1);
    }
    case 'safe': return w.rich ? half(netWorth(s), 400_000, 100_000) : half(netWorth(s), 50_000, 5000);
    case 'first': return had('consul', 'praetor') ? 2 : pc.senator ? 1 : 0;
    case 'named': return p.popularity >= 60 || p.clients >= 150 ? 2 : p.popularity >= 30 || p.clients >= 75 ? 1 : 0;
    case 'bronze': return isCitizen(s) ? 2 : s.flags.latinus ? 1 : 0;
    case 'cap': return half((grown ? 1 : 0) + (s.flags.libSevir || netWorth(s) >= 50_000 ? 1 : 0), 2, 1);
    case 'child': return half((grown ? 1 : 0) + ((w.rich ? pc.dignitas >= 100 : netWorth(s) >= 20_000) ? 1 : 0), 2, 1);
  }
}
const part = (n: number, all: number): number => Math.max(0, Math.min(1, n / all));
/** How full it is, in tenths, for his page: what he has of it, and up to three for the contests he has won towards it (R724). The
 *  tenth is only his when he has it. */
export function vowMarks(s: GameState): number {
  const k = vowOf(s);
  if (!k) return 0;
  if (s.flags.vowDone || stands(s, k) === 2) return 10;
  const pc = player(s), p = s.player, w = wish(s), kids = pc.childrenIds.map((c) => s.people[c]).filter((c) => c?.alive);
  const rung = ['consul', 'praetor', 'aedile', 'tribune', 'quaestor'].findIndex((o) => pc.offices.some((x) => x.office === o)), step = rung < 0 ? (pc.senator ? 0.2 : 0) : [1, 0.8, 0.6, 0.5, 0.35][rung];
  const wife = s.people[pc.spouseId ?? ''], boy = Math.max(0, ...kids.map((c) => age(s, c))), money = Math.max(0, netWorth(s));
  const has: Record<VowKey, () => number> = {
    mask: () => step, first: () => part(step, 0.8),
    land: () => (w.rich ? part(p.properties.filter((x) => LAND.includes(x.type)).length, 4) : part(p.money, 30_000)),
    own: () => (part(s.flags.casesWon ?? 0, 15) + ((p.works ?? []).some((w) => w.kind !== 'shrine') ? 1 : 0) + (ownTriumphs(s) + honours(s) > 0 ? 1 : 0) + (s.flags[`memoir_${s.playerId}`] ? 1 : 0)) / 2,
    home: () => ((wife?.alive ? 0.4 + part(wife.opinion, 40) * 0.6 : 0) + (kids.length ? 0.3 + part(boy, 4) * 0.4 : 0)) / 2,
    safe: () => part(money, w.rich ? 400_000 : 50_000), named: () => Math.max(part(p.popularity, 60), part(p.clients, 150)),
    bronze: () => (s.flags.latinus ? 0.5 : 0), cap: () => (part(boy, 16) + part(money, 50_000)) / 2, child: () => (part(boy, 16) + (w.rich ? part(pc.dignitas, 100) : part(money, 20_000))) / 2,
  };
  return Math.min(9, Math.round(has[k]() * 8) + (s.flags.vowSteps ?? 0));
}
export const vowOf = (s: GameState): VowKey | undefined => (s.sflags.vow && s.sflags.vow in VOWS ? s.sflags.vow as VowKey : undefined);
/** What the last head of the house wanted and did not have, if this one may still say it for him. */
export const hisWish = (s: GameState): VowKey | undefined => (s.player.generation > 1 && s.sflags.vowHis && s.sflags.vowHis in VOWS ? s.sflags.vowHis as VowKey : undefined);

/** The three that come to his mind; one that he has already is not wanted. The dead man's wish is the first of them. */
export function offered(s: GameState): VowKey[] {
  const his = hisWish(s), row = BY_BIRTH[voiceOf(s)].filter((k) => stands(s, k) < 2 && !(k === 'mask' && !houseHasMasks(s)) && !(k === 'first' && player(s).senator) /* he sits there already (R854) */ && k !== his);
  const at = (s.seed >>> 3) % Math.max(1, row.length); // not always the same three from one life to the next
  const turned = row.length > 3 ? [...row.slice(at), ...row.slice(0, at)] : row;
  return [...(his && stands(s, his) < 2 ? [his] : []), ...turned].slice(0, 3);
}

const free = (s: GameState): boolean => !s.gameOver && !isWard(s) && !isCaptive(s) && !player(s).exiled && age(s, player(s)) >= 16 && s.princepsId !== s.playerId;
const camp = (s: GameState): boolean => !!s.player.soldier;
/** The trials that can be met in a camp as well as in a street. */
const ANYWHERE: Partial<Record<VowKey, number[]>> = { bronze: [0, 2] };

/** The scene that is due, once in a quiet month: he is asked, or it is tried, or he has it. */
export function vowScene(s: GameState): { eventId: string; ctx: Record<string, string | number> } | undefined {
  if (!free(s)) return undefined;
  const k = vowOf(s);
  if (!k) {
    if (s.quies && askable(s)) return undefined; // his own page asks him, and goes on asking: no scene asks the same again (R800)
    if (s.flags.vowFrom === undefined) s.flags.vowFrom = now(s) + (s.quies ? Math.max(0, 1 - now(s)) : s.player.generation > 1 ? 7 : now(s) < ASK_AT ? ASK_AT - now(s) : 0); // a man who is played says it on his own page, or is asked when his first month is over (R724)
    if (now(s) < s.flags.vowFrom || !(s.player.inRome || camp(s)) || age(s, player(s)) > 60 || offered(s).length < 2) return undefined;
    s.flags.vowFrom = now(s) + AGAIN;
    if (s.flags.vowAsked !== undefined && s.flags.vowAsked >= 2) return undefined;
    s.flags.vowAsked = (s.flags.vowAsked ?? 0) + 1;
    return { eventId: 'propos_ask', ctx: { again: s.flags.vowAsked > 1 ? 1 : 0 } };
  }
  if (stands(s, k) === 2 && !s.flags.vowDone && now(s) - (s.flags.vowAt ?? 0) >= 3 && (s.player.inRome || camp(s))) return { eventId: 'propos_met', ctx: { k } };
  const n = s.flags.vowTry ?? 0;
  if (n >= VOWS[k].tests.length || s.flags.vowDone || now(s) - (s.flags.vowLast ?? s.flags.vowAt ?? 0) < TRY_EVERY * (n === 2 && age(s, player(s)) < 46 ? 2 : 1)) return undefined;
  if (camp(s) ? !ANYWHERE[k]?.includes(n) : !s.player.inRome) return undefined;
  if (n === 2 && k === 'child' && age(s, player(s)) < 40) return undefined;
  s.flags.vowLast = now(s);
  return { eventId: 'propos_try', ctx: { k, n } };
}

/** For his grave: what he wanted, how it stood on the day he died, and what he did when it was tried. */
export function vowAtDeath(s: GameState): string {
  const k = vowOf(s);
  return k ? `${k}|${s.flags.vowDone ? 2 : stands(s, k)}|${s.flags.vowKept ?? 0}|${s.flags.vowLet ?? 0}` : '';
}
/** It can be said on his own page: he has said nothing yet, and there is a choice. */
export const askable = (s: GameState): boolean => !vowOf(s) && !s.flags.vowAsked && free(s) && !s.player.soldier && offered(s).length >= 2;
/** He does not know yet: he is asked once more, in some years. */
export function notYet(s: GameState): void { s.flags.vowAsked = 1; s.flags.vowFrom = now(s) + AGAIN; }
export interface VowEnd { want: string; score: 0 | 1 | 2; line: string; way: string }
export function vowEnd(x: unknown): VowEnd | undefined {
  const [k, sc, kept, let0] = String(x ?? '').split('|');
  if (!(k in VOWS)) return undefined;
  const v = VOWS[k as VowKey], score = Number(sc) as 0 | 1 | 2;
  return { want: v.want, score, line: v.grave[2 - score], way: score < 2 && Number(let0) >= 2 ? 'He had his hand on it, more than once, and took it off again. I never knew him to be sorry' : score && Number(kept) >= 2 ? 'It cost him a good deal, and he told me every time what it had cost' : '' };
}
/** The dead man's wish goes to the next, if he had not got it. */
export function passWish(s: GameState): void {
  const k = vowOf(s);
  if (k && !s.flags.vowDone && stands(s, k) < 2 && k !== 'bronze' && k !== 'cap' && k !== 'home') s.sflags.vowHis = k; else delete s.sflags.vowHis;
}
/** The top of his page. */
export function vowLine(s: GameState): { head: string; means: string; state: string; /** what would settle it, while it is not settled */ settle: string } | undefined {
  const k = vowOf(s);
  if (!k) return undefined;
  const w = wish(s), n = s.flags.vowDone ? 2 : stands(s, k);
  return { head: VOWS[k].head(w), means: VOWS[k].means(w), state: [s.flags.vowSteps ? 'You are a step nearer to it than you were.' : 'You have none of it yet.', 'You have some of it.', 'You have it.'][n], settle: n < 2 ? ` What would settle it: ${VOWS[k].means(w)}.` : '' };
}
