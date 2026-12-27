// Named contemporaries at runtime: deaths that history recorded come with high odds, not certainty.
// (Lookups and the election and mortality hooks live in data/contemporaries.ts, to avoid import cycles.)
import { ARCS, arcScripted } from './arcs';
import { figureOf } from '../data/contemporaries';
import { HIST_WARS } from '../data/histwars';
import { FOREIGN_NEWS } from '../data/foreignNews';
import { FLAVIAN_SCRIPTED, flavianScriptActive } from './imperialBeats';
import type { GameState, Person } from './types';
import { chance } from './rng';
import { CALLED_CAESAR } from '../data/imperium';
import { addYears, deathTold, log, shortName } from './util';
import { thisMove } from './memo';
import { killPerson } from './family';
import { idesCame, toldDeathHolds } from './timeline';
import { fastiOnRails } from './fasti';

export { figureOf };

/** Valerian's capture by Shapur (data/foreignNews.ts): his death as a captive waits until the month after it. */
const VALERIAN_TAKEN = (() => { const n = FOREIGN_NEWS.find((x) => x.id === 'valerian_taken'); return { year: n?.year ?? 260, month: n?.month ?? 5 }; })();

const KILLED_IN: Record<string, string> = Object.fromEntries(HIST_WARS.flatMap((w) => w.chapters.filter((c) => c.kills).map((c) => [c.kills!, w.id])));

/** The famous men of the current game, living and dead. */
const histIndex = new WeakMap<object, { gen: string; ids: string[] }>();
export function contemporaries(s: GameState): Person[] {
  // famous men are seated only at the start of a game, so their ids can be cached per game
  // (flags.figGen moves on when a later era's famous men are seated: see seatLaterFigures)
  const gen = `${thisMove()}:${s.flags.figGen ?? 0}`;
  let hit = histIndex.get(s.people);
  if (!hit || hit.gen !== gen) { hit = { gen, ids: Object.values(s.people).filter((p) => p.hist).map((p) => p.id) }; histIndex.set(s.people, hit); }
  const ids = hit.ids;
  return ids.map((id) => s.people[id]).filter((p) => p && !s.families[p.familyId]?.isPlayer);
}

/** How he died, as far as this game bears it out: Marius dies seventeen days into a seventh consulship only if he had one. */
const endOf = (s: GameState, p: Person, death: string): string =>
  p.hist === 'marius' && !p.offices.some((o) => o.office === 'consul' && o.year === -86) ? 'in his bed, after seven days of fever'
    : p.hist === 'etruscus' && !s.people[p.fatherId ?? '']?.alive && !contemporaries(s).some((x) => x.hist === 'decius' && (x.alive || (x.deathYear === s.year && x.diedMonth === s.month))) ? 'killed by a Gothic arrow at Abritus' : death;
/** Gaius Octavius was Caesar's son and heir by his will from 44 BC, and Augustus by the Senate's vote of 16 January
 *  27 BC (Dio 53.16); if another man holds the state that year, there is no Augustus. */
function styleOctavian(s: GameState): void {
  const p = contemporaries(s).find((x) => x.hist === 'octavian');
  if (!p?.alive || p.styled === 'Augustus') return;
  if (s.year >= -27 && s.princepsId === p.id) p.styled = 'Augustus';
  else if (s.year >= -44 && idesCame(s) && (s.year > -44 || s.month >= 3)) p.styled = 'Caesar Octavianus';
}

/** Deaths that history recorded: a told death or a ruler's always comes in its year; others about three times in four. */
/** From 250 on, the man on the throne goes by the one name Rome used for him (R545d; engine/era.ts gives it at an accession). */
function styleRuler(s: GameState): void {
  const p = s.year >= 250 && s.princepsId && s.princepsId !== s.playerId ? s.people[s.princepsId] : undefined;
  if (p?.alive && p.hist && CALLED_CAESAR[p.hist]) p.styled ??= CALLED_CAESAR[p.hist];
}
export function contemporariesMonthly(s: GameState): void {
  styleOctavian(s);
  styleRuler(s);
  for (const p of contemporaries(s)) {
    if (!p.alive) continue;
    const f = figureOf(p)!;
    if (flavianScriptActive(s) && FLAVIAN_SCRIPTED.has(p.hist!)) continue; // their ends are told in imperialBeats
    if (arcScripted(s, p.hist)) continue; // so are the deaths an arc tells (engine/arcs.ts)
    if (p.hist === 'sejanus' && (s.year < 31 || (s.year === 31 && s.month < 9))) continue; // his fall is told in engine/seianus.ts, in October 31
    if (p.hist === 'germanicus' && s.year === 19 && s.month < 11 && s.sflags.scenario === 'tiberius') continue; // he died on 10 October; Rome had it for certain in December (the fasti of Ostia; engine/tiberiana.ts)
    if (p.hist === 'julian' && s.year === 363 && s.month < 5) continue; // the spear in Persia comes on 26 June (engine/constantinopolis.ts)
    // Drusus was stabbed in the autumn of 91 BC, and the allies rose after (Appian, Civil Wars 1.36–38; Velleius 2.14)
    if (p.hist === 'drusus' && s.year === -91 && s.month < 8) continue;
    // a man the game has put on a throne history never gave him has left history's course: his told death (Pompey's
    // beach in Egypt) is not his, and no year of history's forces it; he dies as other men do (R526, engine/timeline.ts)
    if (!toldDeathHolds(s, p)) continue;
    // a man whose murder ends a great war is alive while it burns, and dies when its last chapter is won (Sertorius at Osca)
    if (f.falls) {
      if (s.sflags[`hwc_${f.falls}`] === 'won') { killPerson(s, p, f.death ? `, ${f.death}` : '', true); continue; } // told by the news of the war
      if (f.dies !== undefined && s.year <= addYears(f.dies, 2) && s.world.wars.some((w) => w.hist === f.falls!.split('_')[0])) continue;
    }
    // Valerian is taken at Edessa in June 260 (data/foreignNews.ts valerian_taken): an emperor dies a captive after it, not before
    if (p.hist === 'valerian' && s.year === VALERIAN_TAKEN.year && s.month <= VALERIAN_TAKEN.month && s.princepsId === p.id) continue;
    // a ruler's death is a hinge of history: it comes in its year, by December at the latest
    // so is a death history tells in detail (murdered on the Capitol, killed at Carrhae): those come in their year too
    // an emperor's told death belongs to his reign: a man the throne passed by dies an ordinary death
    // a man history kills in a battle waits for the battle, and lives on if Rome wins it
    // a man his own side kills in a war's last chapter (Sertorius) lives while that war burns: the day tells it (engine/histwars.ts)
    if (KILLED_IN[p.hist!] && s.world.wars.some((w) => w.hist === KILLED_IN[p.hist!])) continue;
    const battle = f.diesIn ? s.sflags[`hwc_${f.diesIn}`] : undefined;
    const warOn = f.diesIn ? s.world.wars.some((w) => w.hist === f.diesIn!.split('_')[0]) : false;
    if (f.diesIn && !battle && warOn && f.dies !== undefined && s.year <= addYears(f.dies, 2)) continue;
    // a man who led the battle himself was not there if you fought it in his place: he lives on as if it were won
    const spared = battle === 'won' || (!!battle && !!f.diesLed && !!s.sflags[`hwy_${f.diesIn}`]);
    // a man history kills in a battle that is lost dies with it, though the battle came a year or two late (Cannae in 215)
    const dies = spared && f.dies !== undefined ? addYears(f.dies, 8) : battle === 'lost' && f.dies !== undefined && f.dies < s.year ? s.year : f.dies;
    // a death an arc tells is told only by the arc. It waits for an arc that is still to begin and will (the Ides begin as
    // January 44 closes, in the hook after this one); if the arc never began (no dictatorship in 44 BC, so no Ides), he
    // dies an ordinary death
    const unbegun = Object.values(ARCS).filter((a) => a.scripted?.includes(p.hist!) && !s.arcs?.[a.id]);
    if (unbegun.some((a) => s.year * 12 + s.month < a.stages[0].year * 12 + a.stages[0].month && a.start(s))) continue;
    const arcUntold = unbegun.length > 0;
    // ...unless the news has already told his fate (Valerian taken at Edessa: engine/foreign.ts keeps a heard line as fn_<id>)
    const heard = !!f.toldAfter && s.flags[`fn_${f.toldAfter}`] !== undefined;
    // a death history dates to a month does not come before it in his year (one an arc never told is his own, in any month)
    // (a told one comes in it)
    const dated = f.deathMonth !== undefined && !spared && !arcUntold && f.dies === s.year;
    if (dated && s.month < f.deathMonth!) continue;
    const told = f.death && !spared && !arcUntold && (f.reign === undefined || heard || p.offices.some((o) => o.office === 'princeps')) ? endOf(s, p, f.death) : undefined;
    // a captive the news has told of leaves the throne at once: no emperor holds his receptions from a Persian prison
    // while history runs on its rails a recorded year is kept: he is gone by its December, or in his month if that is known
    const rails = fastiOnRails(s) && dies === s.year && (s.month === 11 || dated);
    const odds = rails ? 1 : (battle === 'lost' && !spared) || (heard && told) ? 1 : dated ? (f.ruler || told ? 1 : s.month === f.deathMonth ? 0.6 : 0.11) : f.ruler || told ? (s.month === 11 ? 1 : s.month >= 4 ? 0.2 : 0.04) : 0.11;
    // a man who outlives his year by a few months is not spared: history catches up with him the next year
    const overdue = dies !== undefined && dies < s.year;
    if ((dies === s.year && chance(s, odds)) || (overdue && chance(s, 0.3))) {
      const logged = !!told || p.dignitas > 150 || s.families[p.familyId].headId === p.id;
      killPerson(s, p, told ? `, ${told}` : '');
      if (!logged && !deathTold(s, p)) log(s, `${shortName(p)} has died.`, 'politics');
    }
  }
}
