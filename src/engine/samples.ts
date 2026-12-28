// One great scene by itself, from the title: a senator of forty-two, a real opponent, and nothing kept afterwards.
import { createNewGame } from './newgame';
import { scheduleTrial, trialChance } from './courts';
import { openContio, openCourt, openCuria } from './oratio';
import { openDay, openPetitio } from './comitia';
import { pollYear, toPolls } from './romanYear';
import type { GameState } from './types';
import { beginBattle } from './battle';
import { setColour } from './circus';
import { KNOWN, openCircus, stable } from './quadrigae';
import { addBond } from './bonds';
import { hold } from './indicia';
import { beginPlot } from './machinae';
import { newOpus } from './opus';
import { inRomeNow } from './presence';
import { giveCommand } from './military';
import { fastiMen, mintConsul, prepareFasti } from './fasti';
import { HIST_BY_ID } from '../data/histwars';
import { age, player, seatsFor } from './util';

export type SampleId = 'acies' | 'ranks' | 'siege' | 'wall' | 'sea' | 'curia' | 'court' | 'contio' | 'circus' | 'plot' | 'poll' | 'opus';
export const SAMPLES: readonly { id: SampleId; name: string; say: string }[] = [
  { id: 'acies', name: 'The battle', say: 'command two legions against Hannibal' },
  { id: 'ranks', name: 'The front rank', say: 'one shield in the line, in Spain' },
  { id: 'siege', name: 'The siege', say: 'take Athens before your corn is gone' },
  { id: 'wall', name: 'The rampart', say: 'hold the lines at Alesia against all Gaul' },
  { id: 'sea', name: 'The sea battle', say: 'your light ships against Antony\'s tall ones, at Actium' },
  { id: 'curia', name: 'The Senate', say: 'win three hundred men for the land law' },
  { id: 'court', name: 'The court', say: 'fifty jurors, and your name at stake' },
  { id: 'circus', name: 'The Circus', say: 'four teams, seven laps, and your money' },
  { id: 'plot', name: 'A plot of yours', say: 'four months to ruin a man, or be found out' },
  { id: 'opus', name: 'A great work', say: 'build a portico, and open it before your rival' },
  { id: 'contio', name: 'The Rostra', say: 'ask the crowd for the praetorship' },
  { id: 'poll', name: 'The election', say: 'watch the centuries vote, and move them' },
];

/** A battle, from the general's horse or from the front rank. */
function battle(id: 'acies' | 'ranks', seed: number): GameState {
  const common = { praenomen: 'Marcus', nomen: 'Volumnius', seed, scenario: 'gracchi' };
  if (id === 'ranks') {
    const s = createNewGame({ ...common, background: 'miles', startAge: 19 });
    s.world.wars = [{ id: 'sample', name: 'the Celtiberians', province: s.player.soldier!.province, enemyStrength: 50, progress: 10, severity: 2, startedYear: s.year }];
    s.pending = [{ eventId: 'soldier_fight', ctx: { war: 'sample', scene: 5, say: 0 } }];
    return s;
  }
  const s = createNewGame({ ...common, scenario: 'hannibal', background: 'nobilis', startAge: 16 }), pc = player(s);
  pc.birthYear = s.year - 40;
  pc.stats.martial = 12;
  career(s);
  s.world.wars = [{ id: 'sample', name: 'Hannibal of Carthage', province: 'gallia_cisalpina', enemyStrength: 60, startedYear: s.year, progress: 0, severity: 2 }];
  giveCommand(s, 'consul', 'gallia_cisalpina', { years: 3 });
  s.pending = [];
  const cmd = s.player.command!;
  cmd.war = 'sample';
  cmd.campaign!.advance = 60;
  cmd.loyalty = 55;
  cmd.staff = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && age(s, p) >= 25 && age(s, p) < 60).slice(0, 2).map((p) => p.id);
  beginBattle(s);
  return s;
}

/** The offices that a man has held who stands where these scenes put him: he governed Macedonia, and had never been quaestor. */
function career(s: GameState, upTo: 'aedile' | 'praetor' = 'praetor'): void { const pc = player(s); pc.senator = true; pc.offices = [{ office: 'quaestor', year: s.year - 11 }, { office: 'aedile', year: s.year - 6 }, ...(upTo === 'praetor' ? [{ office: 'praetor' as const, year: s.year - 3 }] : [])]; }
/** A new Rome set to a later year: everybody is as old as he was, and the year is named after its own two consuls. */
function atYear(s: GameState, year: number): void {
  const on = year - s.year;
  for (const p of Object.values(s.people)) { p.birthYear += on; for (const o of p.offices) o.year += on; }
  s.year = year; prepareFasti(s, year);
  const men = fastiMen(s, year).map((p) => p.id); if (men.length === 2) s.magistrates.consul = men;
}
/** A great day out of a war's chapters, for the man who has the command. */
function chapter(hw: string, ch: string, foe: string, prov: string, seed: number): GameState {
  const day = HIST_BY_ID[hw].chapters.find((x) => x.id === ch)!, year = day.year!; // the page said June 87 BC over the siege of March 86 (R852)
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', seed, scenario: 'gracchi', background: 'nobilis', startAge: 16 }), pc = player(s);
  atYear(s, year); s.month = day.month ?? 5; pc.birthYear = year - 44; pc.stats.martial = 12; career(s);
  s.world.wars = [{ id: 'sample', name: foe, province: prov, enemyStrength: 60, startedYear: year - 1, progress: 30, severity: 2, hist: hw, chapter: 0 }];
  s.pending = []; giveCommand(s, 'consul', prov, { years: 3 }); s.player.command!.war = 'sample';
  s.pending = [{ eventId: `hwc_${hw}_${ch}`, ctx: { war: 'sample' } }];
  return s;
}

/** A race under Nero, for a man of the Greens who has been there often enough to know half of the drivers. */
function circus(seed: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', background: 'nobilis', seed, scenario: 'nero' });
  s.pending = []; s.player.money = 20000; s.month = 5; s.plays = 1;
  setColour(s, 'green');
  stable(s).men.forEach((d, i) => { if (i % 2) d.sure = KNOWN; });
  openCircus(s);
  return s;
}

/** The scene, already begun; undefined when no opponent could be found in this Rome. */
export function sampleGame(id: SampleId, seed: number): GameState | undefined {
  if (id === 'acies' || id === 'ranks') return battle(id, seed);
  if (id === 'siege') return chapter('mithridates', 'athens', 'Mithridates of Pontus', 'macedonia', seed);
  if (id === 'wall') return chapter('gaul', 'alesia', 'Vercingetorix and the Gauls', 'gallia_transalpina', seed);
  if (id === 'sea') { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', seed, scenario: 'gracchi', background: 'nobilis', startAge: 16 }); atYear(s, -31); s.magistrates.consul = [mintConsul(s, { praenomen: 'Gaius', nomen: 'Julius', cognomen: 'Caesar' }, -31).id, mintConsul(s, { praenomen: 'Marcus', nomen: 'Valerius', cognomen: 'Messalla Corvinus' }, -31).id]; s.month = 8; player(s).birthYear = -73; player(s).stats.martial = 5; s.pending = [{ eventId: 'classis_pugna', ctx: { day: 'actium' } }]; return s; }
  if (id === 'circus') return circus(seed);
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', background: 'nobilis', seed, scenario: 'gracchi', startAge: 16 });
  const pc = player(s);
  s.pending = [];
  pc.birthYear = s.year - 42;
  Object.assign(pc.stats, { oratory: 11, learning: 9, intrigue: 8 });
  career(s, 'aedile');
  Object.assign(s.player, { inRome: true, influence: 40, money: 60000, actionsLeft: 3 });
  s.stats.monthsPlayed = 60;
  const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId);
  if (!foe) return undefined;
  if (id === 'plot') {
    foe.opinion = -40; pc.traits = ['deceitful']; hold(s, foe, 2);
    const f = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== foe.familyId && p.familyId !== s.playerFamilyId && inRomeNow(s, p));
    if (f) { f.opinion = 50; addBond(s, 'amicitia', f.id, 'the year you served together'); }
    return beginPlot(s, foe, 'client') ? s : undefined;
  }
  if (id === 'opus') { s.player.money = 1_100_000; s.player.opus = newOpus(s, 'portico'); return s; }
  if (id === 'court') {
    scheduleTrial(s, { charge: 'repetundae', prosecutorId: foe.id, defendantId: s.playerId, playerRole: 'defendant', strength: 0.5 });
    const t = s.player.trial!;
    t.prepared = 2;
    t.edge = 0.5 - trialChance(s, 'self');
    s.pending = [{ eventId: 'trial_day', ctx: {} }];
    return openCourt(s) && s;
  }
  if (id === 'curia') {
    s.senate.motion = { id: 'sample', lawId: 'lex_agraria', title: 'Lex Agraria', proposerId: foe.id, support: { optimates: 0.3, moderates: 0.48, populares: 0.65 }, route: 'senate', kind: 'law', debateRound: 0, playerSpoke: false, playerLobbied: 0 };
    return openCuria(s, 'for') && s;
  }
  if (id === 'poll') {
    while (toPolls(s) !== 0) s.month = (s.month + 1) % 12;
    pc.offices = [{ office: 'military_tribune', year: s.year - 14 }, { office: 'quaestor', year: s.year - 10 }, { office: 'aedile', year: s.year - 5 }];
    s.player.candidacy = { office: 'praetor', year: pollYear(s), effort: 8, spent: 0, endorsements: [] };
    if (!openPetitio(s) || !openDay(s)) return undefined;
    // he stands level with the last man in
    const d = s.player.candidacy.play!.day!, line = [...d.b.slice(1)].sort((a, b) => b - a)[seatsFor(s, 'praetor') - 1];
    d.b[0] = line ?? d.b[0];
    return s;
  }
  s.player.candidacy = { office: 'praetor', year: s.year, effort: 5, spent: 0, endorsements: [] };
  return openContio(s) && s;
}
