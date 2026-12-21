// The great wars of the age, in chapters (data/histwars.ts). They break out somewhere inside their
// window of years and unfold chapter by chapter. A commander decides each chapter himself, with the
// odds shown; otherwise Fortuna and the NPC general's talent decide. A soldier in the ranks lives
// it from the line. The war cannot be won before its last chapter; it can be lost at any time.
//
// A war ends by its date (Round 437): one that runs late is ended in October of its last year (data/peaces.ts
// WAR_ENDS) with its own last chapter, fought as history fought it, so that no life sees Spartacus in arms after the
// Silarus (Appian, Civil Wars 1.116–120). The chapters it skips stay unfought, and what waited on them never comes
// (beatDue below). A last battle that history lost (Carrhae, Abritus) ends its war with it, as its news says.
//
// A battle the sources date to its month keeps it (Round 451; data/histwars.ts `month`): Cannae is fought in August
// 216 BC and Carrhae in June 53 BC, whatever the gap since the last chapter or the dice, never earlier, and the war
// fights each chapter still before it in time, one a month, so that nothing it waits on is skipped (Tigranes is in his
// son-in-law's war after Cabira before Lucullus meets him at Tigranocerta). A war held back from its chapters (no
// chapter at all in a month after the last) still waits, and ends by its date as above.
import type { GameState, War } from './types';
import { EVENTS, type EventDef } from './events';
import { HIST_BY_ID, HIST_GENERALS, HIST_WARS, type HistChapter, type HistWarDef, type WarBeat } from '../data/histwars';
import { END_MONTH, WAR_ENDS, type WarEnd } from '../data/peaces';
import { PROVINCES, isRomanIn, provinceNameIn } from '../data/world';
import { chance, clamp } from './rng';
import { addYears, applyWorldDeltas, log, newId, player, sgn, shortName, stat, STAT_NAMES, yearsBetween } from './util';
import { absMonth } from './courts';
import { governorOf } from './provstate';
import { endWar } from './military';
import { HIST_WAR_POWER } from './foreignState';
import { endure } from './paxSenatus';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const CAMPAIGN_MONTHS = new Set([2, 3, 4, 5, 6, 7, 8, 9]);
/** What a lost war takes from the dignitas of the man who commanded it (military.ts endWar), for the hints. */
export const WAR_LOST_DIGNITAS = 30;

export function histWarOf(war: War): HistWarDef | undefined {
  return war.hist ? HIST_BY_ID[war.hist] : undefined;
}

export function currentChapter(war: War): HistChapter | undefined {
  return war.hist ? HIST_BY_ID[war.hist]?.chapters[war.chapter ?? 0] : undefined;
}

// ————— one clock: the dated items that tell a war's beats wait for them —————
// A great war breaks out somewhere in its window and its chapters can run late, so a visit to Rome, a line of the
// world's news or a power's end that history dates by the war waits for the war in this game (Round 417): Decebalus'
// envoys before the Senate after the first war's last battle (Dio 68.9–10), "Dacia is a kingdom no longer" after
// Sarmizegetusa (Dio 68.14). The war's state is what this module keeps: sflags hw_<war> (the year it broke out, or
// 'missed'), hwc_<war>_<chapter> ('won' or 'lost'), and the War itself (war.hist) while it burns.

/** The chapter has been fought in this game, won or lost. */
export function chapterFought(s: GameState, warId: string, chapterId: string): boolean {
  return s.sflags[`hwc_${warId}_${chapterId}`] !== undefined;
}

/** A great war against the power (foreignState.ts HIST_WAR_POWER) burns now, its last chapter not yet won: the power is
 *  not yet gone (engine/foreign.ts foreignYearly), whatever the calendar says. */
export function warOpen(s: GameState, powerId: string): boolean {
  return s.world.wars.some((w) => !!w.hist && HIST_WAR_POWER[w.hist] === powerId);
}

/** Where a dated item that tells a war's beat stands in this game: 'wait' while the war burns and the beat has not come
 *  (its chapter not yet fought; the last chapter not yet won, for a lost assault is fought again); 'never' once the war
 *  has ended without it (lost, or given up for terms), so the item's premise is gone; else 'due': the beat has come, or
 *  the war never broke out (it missed its window, or the game began after it) and the item keeps its own date. */
export function beatDue(s: GameState, beat: WarBeat | undefined): 'due' | 'wait' | 'never' {
  if (!beat) return 'due';
  const ch = HIST_BY_ID[beat.war]?.chapters.find((c) => c.id === beat.chapter);
  const began = s.sflags[`hw_${beat.war}`];
  if (!ch || began === undefined || began === 'missed') return 'due';
  if (ch.final ? s.sflags[`hwc_${beat.war}_${ch.id}`] === 'won' : chapterFought(s, beat.war, ch.id)) return 'due';
  return s.world.wars.some((w) => w.hist === beat.war) ? 'wait' : 'never';
}

/** A historical war breaks out somewhere in its window; a generic war in the same province becomes it. */
function startHistWars(s: GameState): void {
  if (s.era === 'civil_war') return;
  for (const def of HIST_WARS) {
    const key = `hw_${def.id}`;
    if (s.sflags[key]) continue;
    if (s.year > def.to) { s.sflags[key] = 'missed'; continue; }
    if (s.year < def.from || (PROVINCES[def.province] && !isRomanIn(PROVINCES[def.province], s.year))) continue;
    if (def.when && !def.when(s)) { if (s.year >= def.to) s.sflags[key] = 'missed'; continue; }
    const first = def.chapters[0]?.year;
    if (first !== undefined && s.year < first) continue; // a war does not break out before its first battle's year
    if (s.year < def.to && !chance(s, def.chance)) continue;
    let war = s.world.wars.find((w) => w.province === def.province);
    if (war && war.hist) continue; // another great war already burns there; try again next year
    if (war) {
      war.name = def.name;
      war.enemyStrength = Math.max(war.enemyStrength, def.strength);
      war.severity = Math.max(war.severity, def.severity);
    } else {
      war = { id: newId(s, 'w'), name: def.name, province: def.province, enemyStrength: def.strength, startedYear: s.year, progress: 0, severity: def.severity };
      s.world.wars.push(war);
    }
    war.hist = def.id;
    war.chapter = 0;
    war.startedYear = s.year;
    s.sflags[key] = String(s.year);
    log(s, `WAR: ${def.title} begins in ${provinceNameIn(def.province, s.year)}.`, 'war');
    s.pending.push({ eventId: 'hw_begins', ctx: { hw: def.id } });
  }
}

/** Where the player stands in the army of a war he does not command: its ranks, or its general's staff (a staff post,
 *  a post of Caesar's or a military tribune's year in its province). Read by the rout of a lost chapter
 *  (engine/captivitas.ts). */
export function routSeat(s: GameState, war: War): 'ranks' | 'staff' | undefined {
  const pc = player(s);
  if (!pc?.alive || pc.exiled || s.player.command?.war === war.id) return undefined;
  if (s.player.soldier?.province === war.province) return 'ranks';
  if (s.player.staffPost?.province === war.province || s.player.post?.province === war.province || s.sflags.tribuneProv === war.province) return 'staff';
  return undefined;
}

/** What a friendly king's counsel, taken before it, did to Rome's odds in a chapter (engine/regesComites.ts): a flag per
 *  war and chapter, −0.3…0.3, kept for the game. */
export const counselKey = (hw: string, ch: string): string => `rcs_${hw}_${ch}`;
export const counselShift = (s: GameState, hw: string | undefined, ch: string): number => (hw ? s.flags[counselKey(hw, ch)] ?? 0 : 0);

export function npcChapterOdds(s: GameState, war: War, ch: HistChapter): number {
  const gov = governorOf(s, war.province);
  return clamp(ch.odds + (s.world.militaryStrength - 55) / 150 + (gov ? (stat(gov, 'martial') - 8) * 0.02 : 0) + counselShift(s, war.hist, ch.id), 0.1, 0.9);
}

/** History lost this war's last battle (data/peaces.ts WAR_ENDS): Carrhae, Abritus. */
const lostInHistory = (warId: string | undefined): boolean => !!warId && WAR_ENDS[warId]?.won === false;

/** The war has run past its date: October of its last year (data/peaces.ts WAR_ENDS), or any month after. */
function overdue(s: GameState, war: War): WarEnd | undefined {
  const end = war.hist ? WAR_ENDS[war.hist] : undefined;
  return end && (s.year > end.by || (s.year === end.by && s.month >= END_MONTH)) ? end : undefined;
}

/** The man who leads a chapter without you: the man history gave the battle, if he is alive and in the game; otherwise
 *  the chapter's own general, or whoever governs the province. */
function npcGeneral(s: GameState, war: War, def: HistWarDef, ch: HistChapter): string {
  const hg = (HIST_GENERALS[`${def.id}.${ch.id}`] ?? []).map((k) => Object.values(s.people).find((p) => p.alive && p.hist === k)).find(Boolean);
  const gov = governorOf(s, war.province);
  return hg ? shortName(hg) : ch.npcGeneral ?? (gov ? shortName(gov) : 'the consul');
}

/** Apply a chapter's outcome to the war and the Republic, and move the story on. Returns the news. */
export function applyChapter(s: GameState, war: War, ch: HistChapter, good: boolean, general: string, npc = false): string {
  // an NPC-led chapter with a known history tells it with history's names, not the governor's
  const src = npc && ch.npcNews ? ch.npcNews : ch.news;
  const news = (good ? src[0] : src[1]).replace(/\{gov\}/g, general);
  war.chapterAt = absMonth(s);
  if (war.hist) s.sflags[`hwc_${war.hist}_${ch.id}`] = good ? 'won' : 'lost';
  if (war.hist && !npc) s.sflags[`hwy_${war.hist}_${ch.id}`] = '1'; // you fought it: a man history has leading it was not there
  const deltas = ch.world?.[good ? 0 : 1];
  if (deltas) applyWorldDeltas(s, deltas);
  log(s, `${ch.title}: ${news}`, good ? 'war' : 'bad');
  if (ch.final && good) {
    war.chapter = (war.chapter ?? 0) + 1;
    endWar(s, war, true);
    return news;
  }
  war.progress = clamp(war.progress + ch.swing[good ? 0 : 1], -100, 90);
  endure(s, war); // not lost before its last battle or its year (engine/paxSenatus.ts, R459)
  if (!ch.final) war.chapter = (war.chapter ?? 0) + 1;
  // a last battle that history lost is not fought again: its news has ended the war (Plutarch, Crassus 31; Zosimus 1.24)
  if (war.progress <= -100 || (ch.final && lostInHistory(war.hist))) endWar(s, war, false);
  return news;
}

/** A war that has run past its date (data/peaces.ts WAR_ENDS) ends with its last chapter, fought as history fought it:
 *  by the man history gave it, or by you if it is your war. The chapters between stay unfought. */
function endByDate(s: GameState, war: War, def: HistWarDef, end: WarEnd, mine: boolean): void {
  const i = def.chapters.length - 1;
  const fin = def.chapters[i];
  war.chapter = i;
  applyChapter(s, war, fin, end.won, mine ? shortName(player(s)) : npcGeneral(s, war, def, fin), !mine);
  if (s.world.wars.includes(war)) endWar(s, war, end.won); // a war whose last chapter is not marked final still ends
  const sol = s.player.soldier;
  if (!mine && sol && sol.province === war.province) {
    s.pending.push({ eventId: 'soldier_fight', ctx: { war: war.id, hw: def.id, ch: fin.id, good: end.won ? 1 : 0 } });
  }
}

/** The month a chapter's day in history comes (year × 12 + month, as courts.ts absMonth), if the sources give one. */
export function datedAt(ch: HistChapter): number | undefined {
  return ch.year !== undefined && ch.month !== undefined ? ch.year * 12 + ch.month : undefined;
}

/** The war must fight its chapter now to keep the day of its next dated battle (data/histwars.ts `month`): the battle
 *  itself in its month, and each chapter still before it one month earlier for each chapter between (never before
 *  that chapter's own year). A dated battle already fought, and to be fought again (a last assault that failed), keeps
 *  the ordinary pace. */
export function dueByDate(s: GameState, war: War, def: HistWarDef): boolean {
  const i = war.chapter ?? 0;
  const ch = def.chapters[i];
  if (!ch || (ch.year !== undefined && s.year < ch.year)) return false;
  for (let j = i; j < def.chapters.length; j++) {
    const at = datedAt(def.chapters[j]);
    if (at === undefined) continue;
    if (chapterFought(s, def.id, def.chapters[j].id)) return false;
    return absMonth(s) >= at - (j - i);
  }
  return false;
}

function chapterDue(s: GameState, war: War, ch: HistChapter, mine: boolean): boolean {
  // a battle keeps to its year in history: never earlier, and a commander who drives the war on brings it a year early at most
  if (ch.year !== undefined && s.year < (mine ? addYears(ch.year, -1) : ch.year)) return false;
  // ...and to its month, where the sources give it, for anyone (its first fighting: dueByDate brings it then)
  const at = datedAt(ch);
  if (at !== undefined && absMonth(s) < at) return false;
  const since = absMonth(s) - (war.chapterAt ?? -1e6);
  const yrs = yearsBetween(war.startedYear, s.year);
  // a commander who drives the war forward brings its turning points on quickly
  // but a season apart at least, and the last turning point waits until you have won battles of your own
  if (mine) {
    // ...except in the war's last year (data/peaces.ts WAR_ENDS), when the last battle comes to you without them
    const last = !!war.hist && WAR_ENDS[war.hist] !== undefined && s.year >= WAR_ENDS[war.hist].by;
    if (ch.final && !last && (s.player.command?.campaign?.wins ?? 0) < 2) return false;
    return since >= 4 && (yrs >= ch.at || war.progress >= (ch.gate ?? 40) || war.progress >= 85);
  }
  if (since < 8 || !CAMPAIGN_MONTHS.has(s.month)) return false;
  return yrs >= ch.at || (ch.gate !== undefined && war.progress >= ch.gate);
}

export function histWarsMonthly(s: GameState): void {
  if (s.flags.hwYear !== s.year) {
    s.flags.hwYear = s.year;
    startHistWars(s);
  }
  for (const war of [...s.world.wars]) {
    const ch = currentChapter(war);
    if (!ch || !s.world.wars.includes(war)) continue;
    // the chapter waits on its own scene, and on a king's counsel before it (regesComites.ts)
    if (s.pending.some((p) => p.ctx.war === war.id && (p.eventId.startsWith('hwc_') || p.eventId.startsWith('regcons_')))) continue;
    const cmd = s.player.command;
    const mine = !!cmd && cmd.province === war.province && cmd.war === war.id;
    const def = histWarOf(war)!;
    const end = overdue(s, war);
    if (end) { endByDate(s, war, def, end, mine); continue; }
    // a battle's day in history (and the chapters it waits on) comes without the dice, a month after the last at least
    if (dueByDate(s, war, def)) {
      if (absMonth(s) - (war.chapterAt ?? -1e6) >= 1) fight(s, war, def, ch, mine);
      continue;
    }
    if (!chapterDue(s, war, ch, mine) || !chance(s, mine ? 0.6 : 0.35)) continue;
    fight(s, war, def, ch, mine);
  }
}

/** The chapter is fought now: put to the commander as his decision, or decided by Fortuna and the NPC general, with
 *  the soldier in the ranks there living it from the line. */
function fight(s: GameState, war: War, def: HistWarDef, ch: HistChapter, mine: boolean): void {
  if (mine) {
    war.chapterAt = absMonth(s);
    s.pending.push({ eventId: `hwc_${def.id}_${ch.id}`, ctx: { war: war.id } });
    return;
  }
  const seat = routSeat(s, war); // read before the chapter moves the war on (a last battle lost ends it)
  const good = chance(s, npcChapterOdds(s, war, ch));
  applyChapter(s, war, ch, good, npcGeneral(s, war, def, ch), true);
  // a man of the army that lost the day may be caught in its rout: engine/captivitas.ts reads this the same month
  if (!good && seat) s.sflags.hwLost = [war.id, def.id, ch.id, seat].join('|');
  const sol = s.player.soldier;
  if (sol && sol.province === war.province) {
    s.pending.push({ eventId: 'soldier_fight', ctx: { war: war.id, hw: def.id, ch: ch.id, good: good ? 1 : 0 } });
  }
}

const begins: EventDef = {
  id: 'hw_begins', image: '⚔',
  title: (_s, c) => HIST_BY_ID[String(c.hw)]?.title ?? 'War',
  text: (s, c) => {
    const def = HIST_BY_ID[String(c.hw)];
    const where = PROVINCES[def.province].name;
    const sol = s.player.soldier;
    const you = sol ? (sol.province === def.province ? '\n\nYour legion is already there.' : '\n\nYour legion may yet be sent.') : s.player.command?.province === def.province ? '\n\nThe war is in your province. It is yours to fight.' : '';
    return `${def.intro}\n\nThe war will be fought in ${where}. Whoever commands there will decide how it goes; whoever does not will read the news.${you}`;
  },
  options: [{ label: 'Rome will answer.', effect: () => 'The war is on the map. Watch it on the Wars view.' }],
};

// One event per chapter, for the player in command.
const chapterEvents: Record<string, EventDef> = {};
/** The commander's chance in a chapter: his check, moved by a king's counsel he took before it. */
const chapterCheck = (s: GameState, hw: string, ch: string, k: Parameters<typeof fx.checkChance>[1], diff: number): number =>
  clamp(fx.checkChance(s, k, diff) + counselShift(s, hw, ch), 0.05, 0.95);

for (const def of HIST_WARS) {
  for (const ch of def.chapters) {
    const id = `hwc_${def.id}_${ch.id}`;
    // a last battle history lost ends the war if it is lost, and the defeat is the commander's (military.ts endWar)
    const endsLost = !!ch.final && lostInHistory(def.id);
    chapterEvents[id] = {
      id, image: ch.wall ? '🏰' : '⚔',
      title: () => `${def.title}: ${ch.title}`,
      valid: (s, c) => { const w = s.world.wars.find((x) => x.id === c.war); return !!w && s.player.command?.war === w.id; },
      text: () => `${ch.orders}${ch.final ? '\n\nThis is the decisive moment of the war.' : ''}`,
      options: ch.choices.map((o) => ({
        label: o.label,
        hint: (s: GameState) => {
          const sw = (n: number) => `war ${n >= 0 ? '+' : '−'}${Math.abs(n)}`;
          const crown = ch.swing[1] <= -20 ? ', the grass crown' : '';
          const win = ch.final ? `the war is won, dignitas +10${crown}` : `dignitas +4, ${sw(ch.swing[0])}${crown}`;
          const money = o.money ? `${o.money > 0 ? '+' : '−'}${Math.abs(o.money).toLocaleString('en-US')} denarii either way; ` : '';
          const lose = endsLost ? `the war is lost (dignitas −${WAR_LOST_DIGNITAS} more)` : sw(ch.swing[1]);
          const counsel = counselShift(s, def.id, ch.id);
          const from = counsel ? ` (${counsel > 0 ? '+' : '−'}${Math.abs(Math.round(counsel * 100))}% from a king's counsel)` : '';
          return `${money}${STAT_NAMES[o.stat]} check ${pct(chapterCheck(s, def.id, ch.id, o.stat, o.diff))}${from}: ${win}, loyalty +4; otherwise dignitas −4, ${lose}, loyalty −4${o.money && o.stat === 'intrigue' ? ', bribery risk +20' : ''}`;
        },
        effect: (s: GameState, c) => {
          const war = s.world.wars.find((x) => x.id === c.war)!;
          const good = fx.roll(s, chapterCheck(s, def.id, ch.id, o.stat, o.diff));
          const parts: string[] = [good ? o.good : o.bad];
          if (o.money) parts.push(fx.money(s, o.money));
          if (o.money && o.stat === 'intrigue' && !good) s.player.bribeRisk += 20;
          parts.push(fx.dignitas(s, good ? (ch.final ? 10 : 4) : -4));
          if (good && ch.swing[1] <= -20) parts.push(fx.decorate(s, 'graminea', `when the army he led was saved from disaster (${ch.title})`));
          const before = player(s).dignitas;
          applyChapter(s, war, ch, good, shortName(player(s)));
          if (endsLost && !good) {
            const fell = Math.round(before - player(s).dignitas);
            parts.push(fell > 0 ? `The war is lost with the battle: ${sgn(-fell)} Dignitas` : 'The war is lost with the battle');
          }
          if (s.player.command) s.player.command.loyalty = clamp(s.player.command.loyalty + (good ? 4 : -4), 0, 100);
          return fx.join(...parts);
        },
      })),
    };
  }
}

Object.assign(EVENTS, { hw_begins: begins }, chapterEvents);
