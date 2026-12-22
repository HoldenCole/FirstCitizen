// The great news of Rome that no scene tells (data/homeNews.ts), a line in the log in its month. No dice, and nothing but
// a line: it is told only while the men it names are where history had them, and never where the player has taken a part.
import { HOME_NEWS, type HomeNews } from '../data/homeNews';
import { figure, hasFled, isAlive, isFree, onThrone, recordFlight, recordReturn, republicStands } from './timeline';
import type { GameState } from './types';
import { log } from './util';

const month = (y: number, m: number) => (y < 0 ? y + 1 : y) * 12 + m;
const key = (id: string) => `hn_${id}`;

/** What the player's own game says against a line that history would tell. */
const NOT: Record<string, (s: GameState) => boolean> = {
  // only after the treaty, and not to the man who stands on the guard at the gate that year (engine/clades.ts)
  mancinus_handed_over: (s) => s.sflags.hwc_numantia_treaty !== 'lost' || s.sflags.hwy_numantia_treaty === '1' || s.flags.cladesMancinusAt !== undefined
    // the consul himself is in this game: he is handed over by name a month later (engine/onTheDay.ts)
    || Object.values(s.people).some((p) => p.alive && p.nomen === 'Hostilius' && p.cognomen === 'Mancinus' && s.flags[`handedOver_${p.id}`] !== undefined),
  // the war still burns in the East, so there is no triumph
  pompey_triumph: (s) => s.world.wars.some((w) => /Mithridates/.test(w.name)),
  // the player has a pact of three of his own
  pact_of_three: (s) => s.flags.pactUntil !== undefined,
  // the arc of Catiline tells it to a man who took a side (engine/arcCatiline.ts catiline_echo)
  cicero_exile: (s) => s.arcs?.catiline_echo !== undefined || !!figure(s, 'cicero')?.exiled,
  aemilian_dead: (s) => s.flags[key('aemilian_hailed')] === undefined,
};

function holds(s: GameState, n: HomeNews): boolean {
  if (n.throne === null ? !republicStands(s) : !n.throne.some((k) => onThrone(s, k))) return false;
  if (n.after && s.flags[key(n.after)] === undefined) return false;
  if (!n.men.every((ks) => ks.split('|').some((k) => (n.id === 'cicero_return' ? isAlive(s, k) : isFree(s, k))))) return false;
  if (n.held && !figure(s, n.held[0])?.offices.some((o) => o.office === n.held![1] && o.year === n.held![2])) return false;
  return !NOT[n.id]?.(s);
}

/** Each month, after the famous men's deaths. */
export function homeNewsMonthly(s: GameState): void {
  const now = month(s.year, s.month);
  const cicero = figure(s, 'cicero');
  // he is home from his exile in September 57 BC, whoever rules Rome by then
  if (cicero && s.flags[key('cicero_exile')] !== undefined && hasFled(s, 'cicero') && now >= month(-57, 8)) recordReturn(s, cicero);
  for (const n of HOME_NEWS) {
    if (now < month(...n.at) || now > month(...n.until) || s.flags[key(n.id)] !== undefined || !holds(s, n)) continue;
    s.flags[key(n.id)] = s.year;
    // a man who was in the Circus that day has seen it (engine/tetrarchia.ts, R538b)
    if (n.id !== 'vicennalia' || !s.flags.hgx_vicennalia) log(s, n.text, 'politics');
    if (n.id === 'cicero_exile' && cicero) recordFlight(s, cicero, -56, true); // out of Rome until he is called back
  }
}
