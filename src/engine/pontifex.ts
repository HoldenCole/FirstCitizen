// Pontifex Maximus: the chief priest of Rome, for life. When the office falls vacant the tribes elect a successor,
// and a bold man may stake everything on it, as Caesar did in 63 BC against two consulars ("Today, mother, you will
// see your son Pontifex Maximus or an exile"). The chief priest keeps the calendar: each February he may insert an
// intercalary month, stretching an ally's year of office or cutting short an enemy's. Neglect it and the calendar
// drifts from the seasons, until a great man reforms it.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp } from './rng';
import { addRelation, gentes, log, player, shortName } from './util';
import { rel } from './religionState';
import { heldElsewhere } from './presence';
import { chiefPriestOf } from './historyLock';
import { fastiOnRails } from './fasti';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const isPM = (s: GameState) => !!s.magistrates.pontifex_maximus?.includes(s.playerId);
const republican = (s: GameState) => s.era === 'republic' || s.era === 'crisis';
const STAKE = 60_000;

/** The two great consulars who stand against you. */
export function pmRivals(s: GameState): Person[] {
  // while history runs on its rails the first of them is the man the tribes chose (data/historyLock.ts CHIEF_PRIESTS)
  const his = chiefPriestOf(s);
  const stand = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.id !== s.playerId && p.familyId !== s.playerFamilyId && p.offices.some((o) => o.office === 'consul'))
    .sort((a, b) => b.dignitas - a.dignitas);
  return [...(his && his.familyId !== s.playerFamilyId ? [his] : []), ...stand.filter((p) => p !== his)].slice(0, 2);
}
/** Your chance before the tribes: popularity and fame, priesthood and piety, against their dignitas. */
export function pmChance(s: GameState, staked: boolean): number {
  const pc = player(s);
  const best = Math.max(50, ...pmRivals(s).map((p) => p.dignitas));
  const p = 0.2 + (pc.dignitas - best) / 600 + s.player.popularity / 250 + rel(s).pietas / 400 + (pc.traits.includes('pontifex') ? 0.08 : 0) + (staked ? 0.25 : 0);
  return clamp(p, 0.05, 0.9);
}

const mayStand = (s: GameState): boolean => { const pc = player(s); return !!pc.senator && pc.traits.includes('pontifex') && !s.flags.rexSacrorum && !s.flags.devotusVivit; };
/** Monthly: a vacant chief priesthood is a race the player may enter (once per vacancy). */
export function pontifexMonthly(s: GameState): void {
  if (s.gameOver || !republican(s)) return;
  const cur = s.magistrates.pontifex_maximus?.filter((id) => s.people[id]?.alive) ?? [];
  if (cur.length) { s.magistrates.pontifex_maximus = cur; return; }
  if (heldElsewhere(s)) return;
  if (fastiOnRails(s) && !chiefPriestOf(s)) return; // the robe waits for the man history gave it to (Metellus Pius, after Scaevola's murder in 82 BC)
  const pc = player(s);
  if (s.pending.some((e) => e.eventId === 'pm_race')) return;
  // a man abroad, outside the Senate or of no account does not stand: the tribes choose among the consulars without him
  // …and only among the pontiffs (Livy 25.5; Cicero, On the Agrarian Law 2.18); the King of the Rites holds no other place (Livy 40.42), and a man who devoted himself and lived may not sacrifice (Livy 8.10)
  if (!mayStand(s) || pc.exiled || pc.dignitas < 80 || !s.player.inRome) { if (pmRivals(s)[0]) log(s, `The chief priest is dead. ${lose(s)}`, 'politics'); return; }
  if (s.flags.pmRaceYear === s.year) return;
  s.flags.pmRaceYear = s.year;
  s.pending.push({ eventId: 'pm_race', ctx: {} });
}

function win(s: GameState): string {
  const pc = player(s);
  s.magistrates.pontifex_maximus = [pc.id];
  pc.offices.push({ office: 'pontifex_maximus', year: s.year });
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(pc)} was elected Pontifex Maximus.`);
  log(s, 'You are Pontifex Maximus, chief priest of Rome, for life. You move into the Domus Publica on the Sacred Way.', 'good');
  return fx.join('The tribes choose you. You will live in the Domus Publica, beside the Vestals, for the rest of your life', fx.dignitas(s, 25));
}
function lose(s: GameState): string {
  const r = pmRivals(s)[0];
  if (r) { s.magistrates.pontifex_maximus = [r.id]; r.offices.push({ office: 'pontifex_maximus', year: s.year }); }
  return `The tribes choose ${r ? shortName(r) : 'another man'}.`;
}

/** Sosigenes was Caesar's man (Pliny, Natural History 18.211) */
const sunYear = (s: GameState): boolean => s.year >= -50;
const EV: Record<string, EventDef> = {
  pm_race: {
    id: 'pm_race', image: '🏛', title: () => 'The Chief Priesthood Is Vacant',
    valid: (s) => !s.magistrates.pontifex_maximus?.some((id) => s.people[id]?.alive) && mayStand(s) && !player(s).exiled && s.player.inRome, // the tribes may have chosen in the meantime
    text: (s) => {
      const rv = pmRivals(s);
      return `The Pontifex Maximus is dead. The chief priesthood of Rome, held for life, goes to whoever the tribes choose. ${rv.length ? `${rv.map((p) => `${shortName(p)} (dignitas ${p.dignitas})`).join(' and ')} have already declared.` : ''} Your own chance as things stand: ${pct(pmChance(s, false))}. If you stake everything on it, buying every tribe that can be bought: ${pct(pmChance(s, true))}.`;
    },
    options: [
      { label: 'Stand, and spend whatever it takes.', hint: (s) => `−${STAKE.toLocaleString()} denarii (even into debt); bribery exposure +10; chance ${pct(pmChance(s, true))}: Pontifex Maximus for life (dignitas +25). Lose and you are ruined in the Forum's eyes: dignitas −15`,
        effect: (s) => { const p = pmChance(s, true); s.player.money -= STAKE; s.player.bribeRisk += 10; const out = `−${STAKE.toLocaleString()} denarii`; return chance(s, p) ? fx.join(win(s), out) : fx.join(lose(s), out, fx.dignitas(s, -15)); } },
      { label: 'Stand on your name alone.', hint: (s) => `Chance ${pct(pmChance(s, false))}: Pontifex Maximus for life (dignitas +25). Lose and dignitas −4`,
        effect: (s) => (chance(s, pmChance(s, false)) ? win(s) : fx.join(lose(s), fx.dignitas(s, -4))) },
      { label: 'Do not stand.', hint: () => 'The greatest consular takes it', effect: (s) => lose(s) },
    ],
  },
  calendar_reform: {
    id: 'calendar_reform', image: '☀', title: () => 'The Calendar Has Lost the Sun',
    text: (s) => `The calendar has drifted ${s.flags.calendarDrift} months from the seasons. The harvest festival falls in spring; the generals cannot say what month it truly is. ${sunYear(s) ? 'An astronomer from Alexandria, Sosigenes, says a year of 365 days and a quarter, with a day added every fourth year, would hold the calendar to the sun for ever.' : 'The farmers have stopped asking the priests, and go by the Pleiades. It is your college that has done it, a month at a time, for its friends. It could be put right in the same way.'}`,
    options: [
      { label: 'Put back every month that is owed.', hidden: (s) => sunYear(s), blocked: (s) => (sunYear(s) ? 'There is a better way now.' : null), hint: () => 'The calendar is true again; dignitas +8, peace with the gods +8; Optimates −4: some men had plans for a short year', effect: (s) => { delete s.flags.calendarDrift; rel(s).pax = clamp(rel(s).pax + 8, 0, 100); return fx.join('It is a long year. By the end of it the vintage falls in the month of the vintage, and an old farmer at the market lifts his hat to you', fx.dignitas(s, 8), 'peace with the gods +8', fx.standing(s, 'optimates', -4)); } },
      { label: 'Reform the calendar. Let Rome count the year by the sun.', hidden: (s) => !sunYear(s), blocked: (s) => (sunYear(s) ? null : 'Nobody in Rome can do the sum.'), hint: () => 'A year of 445 days to catch up, then the new calendar: dignitas +40, house prestige +10, peace with the gods +10. Every man who dates a letter will care',
        effect: (s) => { delete s.flags.calendarDrift; s.flags.calendarReformed = 1; s.families[s.playerFamilyId].prestige += 10; rel(s).pax = clamp(rel(s).pax + 10, 0, 100); s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} reformed the calendar.`); return fx.join('The "year of confusion" runs 445 days. After it, the seasons stay where they belong', fx.dignitas(s, 40), 'house prestige +10', 'peace with the gods +10'); } },
      { label: 'Not yet.', hint: () => 'The drift goes on', effect: () => 'The calendar can wait. It has waited this long.' },
    ],
  },
};
Object.assign(EVENTS, EV);

/** The candidates for an intercalation: a magistrate of this year from another house. */
const magistratesNow = (s: GameState) => ['consul', 'praetor'].flatMap((o) => s.magistrates[o] ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && p.familyId !== s.playerFamilyId);

ACTIONS.push({
  id: 'intercalate', name: 'Keep the Calendar', category: 'religion',
  desc: 'As Pontifex Maximus you decide each February whether to insert an intercalary month. A longer year stretches every magistrate\'s term; a shorter one cuts it. Use it for a friend, against an enemy, or keep the calendar honestly.',
  visible: (s) => isPM(s) && s.year <= -46 && !s.flags.calendarReformed, // Caesar's calendar needs nobody to keep it
  blocked: (s) => (s.month !== 1 ? 'The intercalary month is decided in February.' : s.flags.intercalatedYear === s.year ? 'You have already decided this year.' : null),
  arg: { kind: 'route', label: 'Your decision', options: (s) => [
    { value: 'honest', label: 'Keep the calendar honestly', detail: 'Peace with the gods +3. The calendar stays true.' },
    ...magistratesNow(s).slice(0, 4).map((p) => ({ value: `for:${p.id}`, label: `Lengthen the year for ${shortName(p)}`, detail: `His house +12; a year in office stretched. The calendar drifts a month (peace with the gods −2).` })),
    ...magistratesNow(s).slice(0, 4).map((p) => ({ value: `against:${p.id}`, label: `Cut short the year of ${shortName(p)}`, detail: `His house −12; the Senate's men approve (Optimates +3). The calendar drifts a month (peace with the gods −2).` })),
  ] },
  run: (s, arg) => {
    s.flags.intercalatedYear = s.year;
    if (!arg || arg === 'honest') { rel(s).pax = clamp(rel(s).pax + 3, 0, 100); return fx.join('You insert the month the sun requires, no more and no less', 'peace with the gods +3'); }
    const [how, id] = arg.split(':');
    const p = s.people[id];
    s.flags.calendarDrift = (s.flags.calendarDrift ?? 0) + 1;
    rel(s).pax = clamp(rel(s).pax - 2, 0, 100);
    if ((s.flags.calendarDrift ?? 0) >= 3 && !s.flags.calendarReformed && !s.pending.some((e) => e.eventId === 'calendar_reform')) s.pending.push({ eventId: 'calendar_reform', ctx: {} });
    if (how === 'for') { addRelation(s, p.familyId, 12); return fx.join(`A month is added to the year. ${shortName(p)} of the ${gentes(s.families[p.familyId].nomen)} has longer to make his name`, 'his house +12', 'peace with the gods −2', `the calendar drifts (${s.flags.calendarDrift})`); }
    addRelation(s, p.familyId, -12);
    return fx.join(`No month is added. ${shortName(p)}'s year ends before his work is done`, fx.standing(s, 'optimates', 3), 'his house −12', 'peace with the gods −2', `the calendar drifts (${s.flags.calendarDrift})`);
  },
});
