// What the tables of data/historyLock.ts date to a month, told and done in it while the game keeps to history (round 541):
// the deaths of real consuls, the suffects and dictators of the Republic, a censorship broken off, the laws, and news the
// chronicle has nowhere else. No dice. Which of it holds in this game: engine/historyLock.ts.
import type { GameState, Person } from './types';
import { applyWorldDeltas, log, shortName } from './util';
import { LAWS } from '../data/laws';
import { honosMine, honosOf } from './honosState';
import { CENSORS, CENSOR_ENDS, DATED_LAWS, DATED_NEWS, DEATHS, DICTATORS, SUFFECTS } from '../data/historyLock';
import { COME_FORWARD, figureByKey, figureOf, sameMan } from '../data/contemporaries';
import { aside, fastiOnRails } from './fasti';
import { seatFigure } from './newgame';
import { nameDictatorOnTheDay } from './dictator';
import { killPerson } from './family';
import { npcGovernors } from './provstate';
import { PROVINCES } from '../data/world';
import { lostChair } from './fastiPassed';
import { heldElsewhere } from './presence';
import { consulsLateMonthly } from './consulesSeri';
import { asItWent, censorsOf, chiefPriestOf, deathOf, happens, lookUp, read, seat, toldAs } from './historyLock';

/** An empty consulship of the Republic, filled as history filled it. */
function suffects(s: GameState): void {
  for (const x of SUFFECTS[s.year] ?? []) {
    const k = `hl_suf_${s.year}_${read(x.name).nomen}`;
    if (s.month < x.month || s.flags[k] || !happens(s, x)) continue;
    const before = lookUp(s, read(x.instead), s.year);
    const yielding = x.yields && before && before.id !== s.playerId && s.magistrates.consul?.includes(before.id) ? before : undefined;
    if ((s.magistrates.consul?.length ?? 0) >= 2 && !yielding) continue;
    s.flags[k] = 1;
    const p = seat(s, x.name, s.year);
    if (!p || p.currentOffice === 'consul') continue;
    if (yielding) {
      s.magistrates.consul = s.magistrates.consul!.filter((id) => id !== yielding.id);
      if (yielding.currentOffice === 'consul') yielding.currentOffice = undefined;
    }
    p.offices.push({ office: 'consul', year: s.year });
    p.currentOffice = 'consul';
    p.dignitas += 60;
    s.magistrates.consul = [...(s.magistrates.consul ?? []), p.id];
    log(s, `${shortName(p)} is consul for the rest of the year in the place of ${shortName(before ?? ({ ...read(x.instead), gender: 'm' } as unknown as Person))}${yielding ? ', who lays the office down' : ''}.`, 'politics');
  }
}

/** The chief priests the tribes chose in the years the game holds no race of its own for the robe (presence.ts heldElsewhere). */
function chiefPriest(s: GameState): void {
  if (!heldElsewhere(s) || s.magistrates.pontifex_maximus?.some((id) => s.people[id]?.alive)) return;
  const p = chiefPriestOf(s);
  if (!p) return;
  s.magistrates.pontifex_maximus = [p.id];
  p.offices.push({ office: 'pontifex_maximus', year: s.year });
  log(s, `The tribes elect ${shortName(p)} Pontifex Maximus, chief priest of Rome for life.`, 'politics');
}

function deaths(s: GameState): void {
  if (!DEATHS.some((d) => d.dies === s.year)) return;
  for (const p of Object.values(s.people)) {
    if (!p.alive || p.id === s.playerId) continue;
    const d = deathOf(s, p);
    if (!d || d.dies !== s.year || s.month < (d.month ?? 7) || !happens(s, d)) continue;
    // a battle's dead fall with it: the day may still be to come this month
    if (d.battle && !s.sflags[`hwc_${d.battle}`] && s.world.wars.some((w) => w.hist === d.battle!.split('_')[0])) continue;
    if (d.battle && lostChair(s, p.id, d.of)) continue; // another man led that army (R545d)
    const last = s.log[s.log.length - 1];
    const gov = d.at && Object.entries(npcGovernors(s)).find(([, g]) => g.id === p.id)?.[0];
    const how = gov && !d.at!.includes(gov) ? `, in his province of ${PROVINCES[gov].name}` : d.how;
    killPerson(s, p, how, d.quiet);
    if (d.quiet) while (s.log.length && s.log[s.log.length - 1] !== last) s.log.pop(); // told once, by the news
    else if (s.log[s.log.length - 1] === last) log(s, `${shortName(p)} has died${how}.`, 'politics');
  }
}

function laws(s: GameState): void {
  DATED_LAWS.forEach((d, i) => {
    if (d.year !== s.year || s.month < d.month || s.flags[`hl_law_${i}`]) return;
    // the player has it before the tribes himself: history waits for their answer, and takes it (R810)
    const h = d.act === 'law' ? honosOf(s) : undefined, his = h?.bill === `l:${d.id}` && honosMine(s, h);
    if (his && h.phase === 'count') return;
    if (his && h.won === 0) { s.flags[`hl_law_${i}`] = 1; return; }
    s.flags[`hl_law_${i}`] = 1;
    const by = d.by ? Object.values(s.people).find((p) => p.hist === d.by) : undefined;
    if (d.by && !(by?.alive && !by.exiled)) return;
    const l = s.laws.find((x) => x.id === d.id);
    if (d.act === 'law') {
      if (l || s.flags[`repealed_${d.id}`]) return; // the player has carried it, or his Rome has thrown it out
      if (s.senate.motion?.lawId === d.id) return; // the House is voting on it now
      s.laws.push({ id: d.id, enactedYear: s.year, proposerId: by?.id ?? '' });
      applyWorldDeltas(s, LAWS[d.id].onEnact);
    } else {
      if (!l || l.proposerId === s.playerId) return; // the player's own law stands
      s.laws = s.laws.filter((x) => x !== l);
      applyWorldDeltas(s, LAWS[d.id].onEnact, -0.6); // as engine/senate.ts takes a repealed law off the scales
    }
    log(s, toldAs(s, d) ?? d.text, 'politics');
  });
}

/** A famous man whose great command comes before his own list is seated is brought forward for it, with the career behind
 *  him, on dice of his own. It is only his coming: what he does then is the game's. */
function comeForward(s: GameState): void {
  for (const c of COME_FORWARD) {
    const f = figureByKey(c.key), k = `hl_fwd_${c.key}`;
    if (s.year !== c.year || s.flags[k] || !f) continue;
    s.flags[k] = 1;
    if (Object.values(s.people).some((p) => p.hist && sameMan(figureOf(p), f))) continue;
    aside(s, s.year * 31 + c.key.length, () => { seatFigure(s, f); });
    s.flags.figGen = (s.flags.figGen ?? 0) + 1;
  }
}

export function historyDaysMonthly(s: GameState): void {
  if (s.gameOver) return;
  comeForward(s);
  consulsLateMonthly(s); // the men of 53 and 52 BC, in the months they took office (R610)
  if (!fastiOnRails(s)) return;
  const republic = s.era === 'republic' || s.era === 'crisis' || (s.era === 'principate' && s.year < -27); // Caesar's years too
  deaths(s);
  if (s.month <= 6) censorsOf(s, s.year); // the summer's censors are met before the polls open
  if (republic && s.year < -27) {
    suffects(s);
    chiefPriest(s);
    for (const d of DICTATORS) {
      const k = `hl_dict_${d.year}_${d.month}`;
      if (d.year !== s.year || s.month < d.month || s.flags[k] || (d.rules && s.sflags.dictator)) continue;
      const went = asItWent(s, d);
      if (went === 'wait') continue;
      s.flags[k] = 1;
      const text = toldAs(s, d);
      if (text === undefined) continue; // the day went another way, and no dictator was wanted
      const p = seat(s, d.name, s.year);
      if (!p) continue;
      if (d.rules) nameDictatorOnTheDay(s, p); else p.offices.push({ office: 'dictator', year: s.year });
      log(s, text, 'politics');
    }
    for (const c of CENSOR_ENDS) {
      const k = `hl_cens_${c.office}`;
      if (c.year !== s.year || s.month < c.month || s.flags[k]) continue;
      s.flags[k] = 1;
      const ids = s.magistrates.censor ?? [];
      if (ids.includes(s.playerId) || !CENSORS[c.office].some((e) => { const p = lookUp(s, read(e), c.office); return !!p?.offices.some((o) => o.office === 'censor' && o.year === c.office); })) continue;
      for (const id of ids) if (s.people[id]?.currentOffice === 'censor') delete s.people[id].currentOffice;
      delete s.magistrates.censor;
      delete s.flags.censorUntil;
      log(s, c.text, 'politics');
    }
  }
  if (republic || s.year >= -27) laws(s);
  for (const n of DATED_NEWS) {
    const k = `hl_news_${n.id}`;
    if (n.year !== s.year || s.month < n.month || s.flags[k] || (n.early && !s.flags.boyhood)) continue;
    if (asItWent(s, n) === 'wait') continue;
    s.flags[k] = 1;
    const text = toldAs(s, n);
    if (text) log(s, text, n.kind);
  }
}
