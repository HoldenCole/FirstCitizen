// The crowded morning. A great man's atrium at dawn held everyone with a claim on him at once: clients, freedmen,
// tribesmen, a guest-friend's son up from the provinces, the mother of a ward. Who was received first, and who was
// left waiting in the vestibule, was noticed by all of them (Seneca, On Benefits 6.33-34). This scene draws its
// callers from the systems you have built, and the ones you leave waiting lose a little in their own ledger.
import type { GameState, Servant } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { addOpinion, age, player, shortName } from './util';
import { TOGA_AGE } from './childState';
import { household } from './householdState';
import { bump, comitia, tribesLive, tribus } from './tribus';
import { bond, hasHospes } from './hospitium';

type Key = 'tribe' | 'freed' | 'hospes' | 'ward' | 'client';
const freedman = (s: GameState): Servant | undefined => household(s).filter((x) => x.freed).sort((a, b) => a.loyalty - b.loyalty)[0];
const ward = (s: GameState) => { const w = s.people[s.sflags.tutelaOf ?? '']; return w?.alive ? w : undefined; };

/** The callers your house can draw this morning. */
export function callers(s: GameState): Key[] {
  const k: Key[] = ['client'];
  if (!s.flags.peregrinus && !s.flags.latinus && tribesLive(s) && (comitia(s) || s.flags.tribeFavor !== undefined)) k.push('tribe');
  if (freedman(s)) k.push('freed');
  if (hasHospes(s)) k.push('hospes');
  if (ward(s)) k.push('ward');
  return k;
}

const WHO: Record<Key, (s: GameState) => string> = {
  tribe: (s) => `the elders of your tribe, the ${tribus(s)}`,
  freed: (s) => `your freedman ${freedman(s)?.name ?? ''}`,
  hospes: (s) => `the son of your guest-friend ${s.sflags.hospes ?? ''} of ${s.sflags.hospesAt ?? ''}`,
  ward: (s) => `the mother of your ward ${ward(s) ? shortName(ward(s)!) : ''}`,
  client: () => 'a knot of your oldest clients',
};
const GRANT: Record<Key, string> = { tribe: "tribe's goodwill +1", freed: 'his loyalty +8', hospes: 'guest-friendship +1', ward: "your ward's opinion +5", client: 'clients +2' };
const SLIGHT: Record<Key, string> = { tribe: "tribe's goodwill −1", freed: 'his loyalty −4', hospes: 'nothing lost, but he notices', ward: "your ward's opinion −5", client: 'clients −1' };

function grant(s: GameState, k: Key): string {
  if (k === 'tribe') return bump(s, 1);
  if (k === 'freed') { const f = freedman(s); if (f) f.loyalty = Math.min(100, f.loyalty + 8); return `${f?.name ?? 'he'}: loyalty +8`; }
  if (k === 'hospes') return bond(s, 1);
  if (k === 'ward') { const w = ward(s); if (w) addOpinion(w, 5, 'You received my mother first'); return w ? `${shortName(w)} +5` : ''; }
  return fx.clients(s, 2);
}
function slight(s: GameState, k: Key): string {
  if (k === 'tribe') return bump(s, -1);
  if (k === 'freed') { const f = freedman(s); if (f) f.loyalty = Math.max(0, f.loyalty - 4); return `${f?.name ?? 'he'}: loyalty −4`; }
  if (k === 'hospes') return '';
  if (k === 'ward') { const w = ward(s); if (w) addOpinion(w, -5, 'You kept my mother waiting'); return w ? `${shortName(w)} −5` : ''; }
  return fx.clients(s, -1);
}

export function morningCrowdMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || !s.player.inRome || age(s, pc) < TOGA_AGE) return;
  if (s.flags.crowdAt !== undefined && s.stats.monthsPlayed - s.flags.crowdAt < 18) return;
  const k = callers(s);
  if (k.length < 3 || !chance(s, 0.04)) return;
  s.flags.crowdAt = s.stats.monthsPlayed;
  const pool = [...k]; const three: Key[] = [];
  while (three.length < 3) { const x = pick(s, pool); three.push(x); pool.splice(pool.indexOf(x), 1); }
  s.pending.push({ eventId: 'morning_crowd', ctx: { keys: three.join(',') } });
}

const keysOf = (c: Record<string, unknown>) => String(c.keys).split(',') as Key[];
const pickOpt = (i: number) => ({
  label: `Receive ${i + 1} first.`,
  labelFn: (s: GameState, c: Record<string, unknown>) => { const k = keysOf(c)[i]; const w = WHO[k](s); return `Receive ${w} first.`; },
  hint: (_s: GameState, c: Record<string, unknown>) => { const ks = keysOf(c); return `${GRANT[ks[i]]}; left waiting: ${ks.filter((_, j) => j !== i).map((k) => SLIGHT[k]).join('; ')}`; },
  effect: (s: GameState, c: Record<string, unknown>) => { const ks = keysOf(c); return fx.join(`You take ${WHO[ks[i]](s)} into the tablinum, and the others watch the curtain fall behind them`, grant(s, ks[i]), ...ks.filter((_, j) => j !== i).map((k) => slight(s, k))); },
});

const EV: Record<string, EventDef> = {
  morning_crowd: {
    id: 'morning_crowd', image: '🚪', title: () => 'Everyone at Once',
    valid: (s, c) => keysOf(c).every((k) => callers(s).includes(k)),
    text: (s, c) => `Your porter comes in before it is light: the atrium is full, and three parties all expect to be received first. ${keysOf(c).map((k) => WHO[k](s)).join('; ').replace(/^./, (m) => m.toUpperCase())}. Whoever you see first, the others will know it.`,
    options: [
      pickOpt(0), pickOpt(1), pickOpt(2),
      { label: 'Give up the whole morning and see them all.', hint: () => 'Every party is received; stress +6; influence −2, for the business you miss in the Forum',
        effect: (s, c) => fx.join('You do not reach the Forum until noon, and every one of them goes home satisfied', ...keysOf(c).map((k) => grant(s, k)), fx.stress(s, 6), fx.influence(s, -2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
