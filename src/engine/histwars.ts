// The great wars of the age, in chapters (data/histwars.ts). They break out somewhere inside their
// window of years and unfold chapter by chapter. A commander decides each chapter himself, with the
// odds shown; otherwise Fortuna and the NPC general's talent decide. A soldier in the ranks lives
// it from the line. The war cannot be won before its last chapter; it can be lost at any time.
import type { GameState, War } from './types';
import { EVENTS, type EventDef } from './events';
import { HIST_BY_ID, HIST_GENERALS, HIST_WARS, type HistChapter, type HistWarDef, type WarBeat } from '../data/histwars';
import { PROVINCES, isRomanIn, provinceNameIn } from '../data/world';
import { chance, clamp } from './rng';
import { addYears, applyWorldDeltas, log, newId, player, shortName, stat, STAT_NAMES, yearsBetween } from './util';
import { absMonth } from './courts';
import { governorOf } from './provstate';
import { endWar } from './military';
import { HIST_WAR_POWER } from './foreignState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const CAMPAIGN_MONTHS = new Set([2, 3, 4, 5, 6, 7, 8, 9]);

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

export function npcChapterOdds(s: GameState, war: War, ch: HistChapter): number {
  const gov = governorOf(s, war.province);
  return clamp(ch.odds + (s.world.militaryStrength - 55) / 150 + (gov ? (stat(gov, 'martial') - 8) * 0.02 : 0), 0.1, 0.9);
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
  if (!ch.final) war.chapter = (war.chapter ?? 0) + 1;
  if (war.progress <= -100) endWar(s, war, false);
  return news;
}

function chapterDue(s: GameState, war: War, ch: HistChapter, mine: boolean): boolean {
  // a battle keeps to its year in history: never earlier, and a commander who drives the war on brings it a year early at most
  if (ch.year !== undefined && s.year < (mine ? addYears(ch.year, -1) : ch.year)) return false;
  const since = absMonth(s) - (war.chapterAt ?? -1e6);
  const yrs = yearsBetween(war.startedYear, s.year);
  // a commander who drives the war forward brings its turning points on quickly
  // but a season apart at least, and the last turning point waits until you have won battles of your own
  if (mine) {
    if (ch.final && (s.player.command?.campaign?.wins ?? 0) < 2) return false;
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
    if (s.pending.some((p) => p.ctx.war === war.id && p.eventId.startsWith('hwc_'))) continue;
    const cmd = s.player.command;
    const mine = !!cmd && cmd.province === war.province && cmd.war === war.id;
    if (!chapterDue(s, war, ch, mine) || !chance(s, mine ? 0.6 : 0.35)) continue;
    const def = histWarOf(war)!;
    if (mine) {
      war.chapterAt = absMonth(s);
      s.pending.push({ eventId: `hwc_${def.id}_${ch.id}`, ctx: { war: war.id } });
      continue;
    }
    const gov = governorOf(s, war.province);
    const good = chance(s, npcChapterOdds(s, war, ch));
    // the man history gave this battle, if he is alive and in the game; otherwise whoever governs the province
    const hg = (HIST_GENERALS[`${def.id}.${ch.id}`] ?? []).map((k) => Object.values(s.people).find((p) => p.alive && p.hist === k)).find(Boolean);
    const general = hg ? shortName(hg) : ch.npcGeneral ?? (gov ? shortName(gov) : 'the consul');
    applyChapter(s, war, ch, good, general, true);
    const sol = s.player.soldier;
    if (sol && sol.province === war.province) {
      s.pending.push({ eventId: 'soldier_fight', ctx: { war: war.id, hw: def.id, ch: ch.id, good: good ? 1 : 0 } });
    }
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
for (const def of HIST_WARS) {
  for (const ch of def.chapters) {
    const id = `hwc_${def.id}_${ch.id}`;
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
          return `${money}${STAT_NAMES[o.stat]} check ${pct(fx.checkChance(s, o.stat, o.diff))}: ${win}, loyalty +4; otherwise dignitas −4, ${sw(ch.swing[1])}, loyalty −4${o.money && o.stat === 'intrigue' ? ', bribery risk +20' : ''}`;
        },
        effect: (s: GameState, c) => {
          const war = s.world.wars.find((x) => x.id === c.war)!;
          const good = fx.roll(s, fx.checkChance(s, o.stat, o.diff));
          const parts: string[] = [good ? o.good : o.bad];
          if (o.money) parts.push(fx.money(s, o.money));
          if (o.money && o.stat === 'intrigue' && !good) s.player.bribeRisk += 20;
          parts.push(fx.dignitas(s, good ? (ch.final ? 10 : 4) : -4));
          if (good && ch.swing[1] <= -20) parts.push(fx.decorate(s, 'graminea', `when the army he led was saved from disaster (${ch.title})`));
          applyChapter(s, war, ch, good, shortName(player(s)));
          if (s.player.command) s.player.command.loyalty = clamp(s.player.command.loyalty + (good ? 4 : -4), 0, 100);
          return fx.join(...parts);
        },
      })),
    };
  }
}

Object.assign(EVENTS, { hw_begins: begins }, chapterEvents);
