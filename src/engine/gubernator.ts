// The governor of a western province from 407 (R709; the words are data/gubernator.ts). His scenes come in place of the older
// ones of market, circuit and silver (engine/limes.ts, conventus.ts, provinces.ts, annusProvinciae.ts, magnaeProvinciae.ts),
// which are over there: a chain through his term with one man of the place in all of it, and in Gaul the three months of
// history that he would have lived: Narbo hungry (436), Litorius' relief (437), and the peace after Litorius (439).
import type { GameState } from './types';
import { EVENTS } from './events';
import { GUB, GUB_ORDER, type Gub, type GubPick, type Weight } from '../data/gubernator';
import { capitalIn } from '../data/mapRegions';
import { provinceNameIn } from '../data/world';
import { day } from './hingeDays';
import { fastiOnRails } from './fasti';
import { lateWest, westHolder } from './galliae';
import { provState } from './provstate';
import { clamp } from './rng';
import { told, type Ctx } from './scenae';
import { addOpinion, player, sgn, shortName } from './util';

const FIRST = 1, GAP = 4;
const now = (s: GameState): number => s.stats.monthsPlayed;
/** He governs in the late West, and has his days to himself. */
export const governsLate = (s: GameState): boolean => !!s.player.command && !s.gameOver && !player(s).exiled && !s.sflags.purple && s.era !== 'civil_war' && lateWest(s, s.player.command.province);

/** The people across the line, by the province and the year. */
function across(s: GameState, prov: string): Pick<Gub, 'folk' | 'one' | 'far'> | undefined {
  const y = s.year;
  if (prov === 'gallia_transalpina') return y >= 419 ? { folk: 'the Goths', one: 'a Goth', far: 'Tolosa' } : y >= 414 ? { folk: 'the Goths', one: 'a Goth', far: 'the other side of the Garonne' } : undefined;
  if (prov === 'hispania_citerior' && y >= 412) return { folk: 'the Sueves', one: y < 418 ? 'a Vandal' : 'a Goth', far: 'Bracara' };
  if (prov === 'africa' && y >= 431) return { folk: 'the Vandals', one: 'a Goth', far: 'Hippo' };
  if ((prov === 'sicilia' || prov === 'sardinia') && y >= 440) return { folk: 'the Vandals', one: 'a Goth', far: 'Carthage' };
  return undefined;
}
const did = (s: GameState): Record<string, string> => Object.fromEntries((s.sflags.gubDid ?? '').split(' ').filter(Boolean).map((x) => x.split(':') as [string, string]));
const seen = (s: GameState): string[] => (s.sflags.gubSeen ?? '').split(' ').filter(Boolean);
const where = (s: GameState): string => `${s.playerId}:${s.player.command!.province}`;

function known(s: GameState): Gub {
  const prov = s.player.command?.province ?? 'gallia_transalpina', a = across(s, prov) ?? { folk: 'the barbarians', one: 'a barbarian', far: 'the frontier' };
  const d = did(s);
  return { ...a, prov: provinceNameIn(prov, s.year), seat: capitalIn(prov, s.year)?.[0] ?? 'the town', year: s.year, did: (k) => d[k] ?? '' };
}
/** Does this scene fit the land and the year? */
function fits(s: GameState, id: string): boolean {
  const prov = s.player.command?.province ?? '';
  if (id === 'gub_guest') return (prov === 'gallia_transalpina' || prov === 'hispania_citerior') && !!across(s, prov);
  if (id === 'gub_bagaudae') return prov === 'gallia_transalpina' || prov === 'hispania_citerior';
  if (id === 'gub_letter') return !!across(s, prov) && !(prov === 'gallia_transalpina' && s.year >= 436 && s.year <= 439);
  return true;
}
const last = (s: GameState): boolean => { const u = s.player.command!.untilYear; return s.year > u || (s.year === u && s.month >= 9); };

/** The next scene of his term, one at a time and months apart, when nothing else is asked of him. */
export function gubernatorMonthly(s: GameState): void {
  if (!governsLate(s)) return;
  if (s.sflags.gubAt !== where(s)) {
    // the people of one province do not follow him to the next, and nobody there is met twice: what he has had, he has had
    if (s.sflags.gubAt?.startsWith(`${s.playerId}:`)) s.sflags.gubSeen = [...new Set([...seen(s), ...Object.keys(did(s))])].join(' ');
    else delete s.sflags.gubSeen;
    s.sflags.gubAt = where(s); s.sflags.gubDid = ''; s.flags.gubNext = now(s) + FIRST;
  }
  // his man is shut up in Narbo, or on his way back from it, until the spring of 437
  const shut = s.player.command!.province === 'gallia_transalpina' && ((s.year === 436 && s.month >= 3) || (s.year === 437 && s.month < 3)) && fastiOnRails(s);
  if (s.pending.length || now(s) < (s.flags.gubNext ?? 0) || shut) return;
  const d = did(s), told = (id: string): boolean => d[id.slice(4)] !== undefined;
  const next = last(s) ? (told('gub_book') && !told('gub_leave') ? 'gub_leave' : undefined) : GUB_ORDER.find((id) => id !== 'gub_leave' && !told(id) && !seen(s).includes(id.slice(4)) && fits(s, id));
  if (!next) return;
  s.flags.gubNext = now(s) + GAP;
  s.pending.push({ eventId: next, ctx: {} });
}

const weigh = (w: Weight | undefined): string => (!w ? '' : [w.rep ? `the province's regard ${sgn(w.rep)}` : '', w.unrest ? `unrest ${sgn(w.unrest)}` : '', w.caesar ? `the emperor's opinion ${sgn(w.caesar)}` : '', w.docket ? 'no cases left on your roll' : '', w.edict ? { publicani: 'gifts every month, and the province pays for them', provincials: 'the province\'s regard rises every month', balanced: 'as it was under the last man' }[w.edict] : ''].filter(Boolean).join(', '));
function lay(s: GameState, w: Weight | undefined): string {
  const c = s.player.command;
  if (!w || !c) return '';
  const ps = provState(s, c.province);
  if (w.rep) ps.rep = clamp(ps.rep + w.rep, -100, 100);
  if (w.unrest) ps.unrest = clamp(ps.unrest + w.unrest, 0, 100);
  if (w.docket) c.docket = 0;
  if (w.edict) c.edict = w.edict;
  const pr = s.princepsId && s.princepsId !== s.playerId ? s.people[s.princepsId] : undefined;
  if (w.caesar && pr?.alive) addOpinion(pr, w.caesar, 'How you governed in the West');
  const t = weigh(w.caesar && !pr?.alive ? { ...w, caesar: undefined } : w);
  return t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}.` : '';
}
for (const g of Object.values(GUB)) {
  const beat = (s: GameState): { text: string; opts: GubPick[] } => {
    const b = g.beat(known(s));
    return { ...b, opts: b.opts.map((x) => ({ ...x, also: weigh(x.w), alsoBad: weigh(x.bw) })) };
  };
  EVENTS[g.id] = told({ id: g.id, image: g.image, title: () => g.title, valid: (s) => !!s.player.command }, {
    beat, acts: 1,
    then: (s, _c: Ctx, _i, x, out, ok) => {
      s.sflags.gubDid = [s.sflags.gubDid, `${g.id.slice(4)}:${x.k}${ok ? '' : 'No'}`].filter(Boolean).join(' ');
      const t = lay(s, ok ? (x as GubPick).w : (x as GubPick).bw);
      return t ? `${out}${out.includes('\n\n') ? ' ' : '\n\n'}${t}` : out;
    },
  });
}

// ————— Gaul, 436 to 439 —————
const inGaul = (s: GameState): boolean => governsLate(s) && s.player.command?.province === 'gallia_transalpina';
const rails = (s: GameState): boolean => fastiOnRails(s) && s.princepsId !== s.playerId && westHolder(s, 'w_aquitania') !== undefined;
day({ id: 'narbo_shut', at: [436, 9], ready: rails, scenes: (s) => (inGaul(s) ? ['gub_shoe'] : []),
  news: () => 'The Goths have broken their treaty. King Theodoric has been before Narbo since the spring, and nobody goes in or out. It is said that there is nothing left there to eat but the harness.' });
day({ id: 'narbo_fed', at: [437, 1], ready: rails, scenes: (s) => (inGaul(s) ? ['gub_wheat'] : []),
  news: () => 'Narbo is saved. The general Litorius rode in through the Gothic camp at dawn with his Huns, and every one of them had two measures of wheat on his saddle.' });
day({ id: 'narbo_peace', at: [439, 8], ready: rails, scenes: (s) => (inGaul(s) ? ['gub_peace'] : []),
  news: (s) => `The general Litorius asked the soothsayers about Tolosa, and they told him that he would enter it. He did, as a prisoner, and is dead. Avitus, a rich man of the Arverni, has talked King Theodoric into a peace.${s.princepsId ? ` ${shortName(s.people[s.princepsId])} has signed it.` : ''}` });
