// The high points of a life (review, change 4): the wars, the triumph, the exile, the captivity and the great friends, for
// the funeral speech and the last screen, which used to tell offices and whatever the house had written down last.
// Read from what the game already keeps: the chronicle of the house, the map of his life (journeys), the battles fought in
// the provinces he held, and his bonds. Pure: no dice and no log.
import type { GameState } from './types';
import { PROVINCES, provinceNameIn } from '../data/world';
import { friendsNow, swornBond } from './intima';
import { inWords } from './house';
import { headSinceOf } from './iterVitae';
import { throneDeed } from './throneRoad';
import { player, shortName, yearLabel } from './util';

const yearOf = (line: string): number | undefined => { const m = /^(?:(\d+) BC|AD (\d+)): /.exec(line); return m ? (m[1] ? -Number(m[1]) : Number(m[2])) : undefined; };
const list = (xs: string[]): string => (xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** What the speaker at the bier has to tell besides the offices, in the order of his years. Taken while he is still the
 *  head of the house (engine/family.ts playerDies), before his friendships pass to the heir. */
export function lifeDeeds(s: GameState): string[] {
  const pc = player(s), since = headSinceOf(s), out: { y: number; t: string }[] = [];
  // the wars: the battles he won, by enemy, with the first year of each
  const wars = new Map<string, { y: number; won: number; lost: number; where: string }>();
  for (const [prov, ps] of Object.entries(s.provinces ?? {})) for (const b of ps.battles ?? []) {
    if (b.year < since || b.year < pc.birthYear + 16) continue;
    const k = b.enemy, w = wars.get(k) ?? { y: b.year, won: 0, lost: 0, where: PROVINCES[prov] ? provinceNameIn(prov, b.year) : '' };
    if (b.won) w.won++; else w.lost++;
    wars.set(k, w);
  }
  for (const [enemy, w] of [...wars].sort((a, b) => b[1].won - a[1].won).slice(0, 3)) {
    const place = w.where ? ` in ${w.where}` : '';
    out.push({ y: w.y, t: w.won ? `he beat ${enemy}${place}${w.won > 1 ? `, ${w.won === 2 ? 'twice' : `${w.won} times`}` : ''}${w.lost ? ', and had been beaten by them, and went back' : ''}` : `he stood against ${enemy}${place}, and lost, and brought home the men he could` });
  }
  const mine = (s.player.journeys ?? []).filter((j) => (j.by ?? s.playerId) === s.playerId);
  for (const j of mine) {
    if (j.what === 'exile') out.push({ y: j.y, t: pc.exiled && !mine.some((k) => k.what === 'exile' && k.y > j.y) ? `he was driven from Rome in ${yearLabel(j.y)}, and did not come home` : `he was driven from Rome in ${yearLabel(j.y)}, and came back` });
    if (j.what === 'captive') out.push({ y: j.y, t: `he was a captive among strangers in ${yearLabel(j.y)}, and did not forget his name` });
    if (j.what === 'ranks') out.push({ y: j.y, t: 'he had carried a shield in the ranks before anyone carried anything for him' });
    if (j.what === 'embassy') out.push({ y: j.y, t: `he spoke for Rome before foreign kings in ${yearLabel(j.y)}` });
  }
  const staff = mine.filter((j) => j.what === 'staff');
  if (staff.length > 1) out.push({ y: staff[0].y, t: `he served ${inWords(staff.length)} campaigns on the staffs of other men` });
  const seen = new Set<string>();
  const told = out.sort((a, b) => a.y - b.y).filter((x) => { const k = x.t.replace(/\d+/g, '').slice(0, 28); return !seen.has(k) && !!seen.add(k); }).slice(0, 5).map((x) => x.t);
  // the throne is not one deed among five: it is told whatever else is left out, and last of them (R554)
  const crown = throneDeed(s);
  if (crown) { if (told.length > 4) told.pop(); told.push(crown); }
  const friends = friendsNow(s).filter((p) => swornBond(s, p.id)).sort((a, b) => (b.hist ? 1 : 0) - (a.hist ? 1 : 0) || b.dignitas - a.dignitas).slice(0, 2);
  if (friends.length) told.push(`${list(friends.map(shortName))} called him friend, and ${friends.length > 1 ? 'are' : 'is'} standing here`);
  return told;
}

/** How much a line of the chronicle weighs on the last screen. */
const WEIGHT: [RegExp, number][] = [
  [/^[^:]+: Said at the grave/, 92], [/At forty .* asked what he still wanted/, 74], [/sold up in the Forum|in brown shoes|by the gate, before it was light/, 86],
  [/returned from service|was elected|set up a stone/, 24], [/taken at sea|by pirates/, 78],
  [/triumph|ovation/i, 100], [/Princeps|emperor|purple|dictator/i, 95], [/death of|died/i, 40], [/exile|banished|driven from|recalled/i, 85], [/captive|captured|ransom/i, 80],
  [/consul(?!ar)/i, 75], [/censor|pontifex maximus/i, 72], [/won the|crown|wreath/i, 70], [/defeat|beat|conquer|took|victory|war\b|battle/i, 65], [/founded|adopted|citizen of Rome|came of age/i, 60],
  [/friend/i, 55], [/temple|dedicated|built/i, 50], [/law\b|carried/i, 48], [/praetor/i, 45], [/married|wedding/i, 38], [/aedile|tribune/i, 30], [/quaestor/i, 22],
];
export const weightOf = (line: string): number => WEIGHT.find(([re]) => re.test(line))?.[1] ?? 15;
/** The best of the house's chronicle, in order of years: the founding of it and the end of it are always kept. */
export function highPoints(s: GameState, n = 14): string[] {
  const hh = s.player.houseHistory;
  if (hh.length <= n) return hh.slice();
  const keep = new Set<number>([0, hh.length - 1]);
  // of two alike in one year (an office entered twice) the first is told; the same office later in life weighs less
  const kinds = new Map<string, number>();
  const rows = hh.map((t, i) => { const k = WEIGHT.find(([re]) => re.test(t))?.[0].source ?? ''; const c = (kinds.get(k) ?? 0) + 1; kinds.set(k, c); return { i, w: weightOf(t) - 6 * (c - 1) }; });
  for (const r of rows.sort((a, b) => b.w - a.w || a.i - b.i)) { if (keep.size >= n) break; keep.add(r.i); }
  return [...keep].sort((a, b) => (yearOf(hh[a]) ?? 0) - (yearOf(hh[b]) ?? 0) || a - b).map((i) => hh[i]);
}
