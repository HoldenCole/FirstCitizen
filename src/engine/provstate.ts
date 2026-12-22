// Province state helpers with no heavy imports, so saves and the UI can use them freely.
import type { Command, GameState, Person, ProvinceState } from './types';
import { clamp } from './rng';
import { log, yearsBetween } from './util';
import { sullaTakesNoProvince } from './sullaAway';
import { PROVINCES, isRomanIn, joinedToItaly, type ProvinceDef } from '../data/world';

export function provState(s: GameState, id: string): ProvinceState {
  if (!s.provinces) s.provinces = {};
  let p = s.provinces[id];
  if (!p) {
    const w = PROVINCES[id]?.wealth ?? 8000;
    p = { prosperity: Math.round(35 + w / 500), unrest: Math.round(20 + (PROVINCES[id]?.warRisk ?? 0.1) * 100), publicani: 40, rep: 0, works: [], governed: [] };
    s.provinces[id] = p;
  }
  return p;
}

/** Last year's praetors and consuls go out to the provinces; this pairs them up deterministically. */
const govCache = new WeakMap<GameState, { key: string; value: Record<string, Person> }>();

export function npcGovernors(s: GameState): Record<string, Person> {
  const key = `${s.year}:${s.princepsId ?? ''}:${s.player.command?.province ?? ''}:${s.world.wars.some((w) => PROVINCES[w.province]?.theatre) ? 'T' : ''}`;
  const hit = govCache.get(s);
  if (hit && hit.key === key && Object.values(hit.value).every((p) => p.alive)) return hit.value;
  const value = computeGovernors(s);
  govCache.set(s, { key, value });
  return value;
}

/** Years a general handed over to the enemy for his treaty is given no army or province. (Mancinus of 137 BC came home
 *  with his citizenship in question, and held no magistracy until long after.) */
export const HANDED_OVER_YEARS = 10;
export const handOver = (s: GameState, id: string): void => { s.flags[`handedOver_${id}`] = s.year; };
const noCommand = (s: GameState, id: string): boolean => { const y = s.flags[`handedOver_${id}`]; return y !== undefined && yearsBetween(y, s.year) < HANDED_OVER_YEARS; };

function computeGovernors(s: GameState): Record<string, Person> {
  const active = Object.values(PROVINCES).filter((p) => provinceActive(s, p) && !joinedToItaly(p.id, s.year) && p.id !== s.player.command?.province);
  const men = Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.id !== s.playerId && p.id !== s.princepsId && p.currentOffice !== 'censor' && !noCommand(s, p.id) && !sullaTakesNoProvince(s, p) && p.offices.some((o) => (o.office === 'consul' || o.office === 'praetor') && o.year === s.year - 1)) // a sitting censor stays in Rome to take the census
    .sort((a, b) => Number(b.offices.some((o) => o.office === 'consul' && o.year === s.year - 1)) - Number(a.offices.some((o) => o.office === 'consul' && o.year === s.year - 1)) || (a.id < b.id ? -1 : 1));
  const consular = active.filter((p) => p.consular);
  const rest = active.filter((p) => !p.consular);
  const order = [...consular, ...rest];
  const out: Record<string, Person> = {};
  order.forEach((p, i) => { if (men[i]) out[p.id] = men[i]; });
  return out;
}

/** Roman this year, and for a theatre of war (Italy), only while a war is fought there. */
export function provinceActive(s: GameState, p: ProvinceDef): boolean {
  return isRomanIn(p, s.year) && (!p.theatre || s.world.wars.some((w) => w.province === p.id));
}

export function governorOf(s: GameState, provId: string): Person | undefined {
  return npcGovernors(s)[provId];
}

/** Away from Rome on service this year: a governor, a general in the field, or one of your own legates. */
export function inTheField(s: GameState, id: string): boolean {
  return Object.values(npcGovernors(s)).some((p) => p.id === id) || s.world.wars.some((w) => w.commanderId === id)
    || !!s.player.command?.staff?.includes(id) || s.player.staffPost?.governorId === id;
}

const PROSPERITY_WORDS = ['ruined', 'impoverished', 'struggling', 'steady', 'prosperous', 'flourishing'];
export function prosperityWord(v: number): string {
  return PROSPERITY_WORDS[Math.max(0, Math.min(5, Math.floor(v / 17)))];
}

/** When a command ends: the province remembers you. Patronage for the good, accusers for the bad. */
export function recordHomecoming(s: GameState, cmd: Command): void {
  const ps = provState(s, cmd.province);
  const name = PROVINCES[cmd.province]?.name ?? cmd.province;
  if (ps.rep >= 45 && !ps.patron) {
    ps.patron = true;
    s.pending.push({ eventId: 'province_patron', ctx: { province: cmd.province } });
  } else if (ps.rep <= -30) {
    s.player.repetundaeRisk += Math.round(-ps.rep / 2);
    log(s, `An embassy from ${name} follows you to Rome, carrying complaints against your government.`, 'bad');
  }
  if (ps.rep >= 45 || ps.rep <= -30) s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: the province of ${name} remembered its governor ${ps.rep >= 45 ? 'as its patron' : 'with hatred'}.`);
  ps.rep = clamp(Math.round(ps.rep * 0.8), -100, 100);
}
