// The emergency magistracies of the Republic: the dictator (six months of absolute command, named by a
// consul on the Senate's advice), his master of the horse, and the interrex who holds elections when
// both consulships fall vacant (one empty seat is filled by the surviving consul's election of a suffect).
import { consulsAwaited } from './consulesSeri';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp } from './rng';
import { addOpinion, addYears, age, hasHeld, log, player, shortName, stat, yearLabel } from './util';
import { highestTitle } from './family';
import { absMonth } from './courts';
import { giveCommand } from './military';
import { beginCivilWar } from './era';
import { collegeBarred, eligibility, runElection, winChance } from './elections';
import { figureOf, fateOf } from '../data/contemporaries';
import { contemporaries } from './contemporaries';
import { inRomeNow } from './presence';
import * as fx from './effects';
import { happens, suffectsLocked } from './historyLock';
import { SUFFECTS } from '../data/historyLock';

const republic = (s: GameState) => s.era === 'republic' || s.era === 'crisis';
/** No dictator was named between C. Servilius Geminus in 202 BC and Sulla in 82 BC, and the office was abolished after
 *  Caesar's death in 44 BC (Appian, Civil Wars 1.98, 3.25): a crisis in those years is met by the consuls. */
export const dictatorOpen = (s: GameState) => s.year < -201 || (s.year >= -82 && s.year <= -44);
const dictator = (s: GameState): Person | undefined => (s.sflags.dictator ? s.people[s.sflags.dictator] : undefined);
const worstWar = (s: GameState) => s.world.wars.filter((w) => w.progress <= -35 && w.severity >= 2).sort((a, b) => a.progress - b.progress)[0];

/** The man the Senate would name: the ablest living consular, or the one history named this year. */
export function bestDictator(s: GameState): Person | undefined {
  const pool = Object.values(s.people).filter(
    (p) => p.alive && !p.exiled && p.gender === 'm' && p.id !== s.playerId && !s.families[p.familyId]?.isPlayer && hasHeld(p, 'consul') && !notHisYear(s, p),
  );
  const fated = contemporaries(s).filter((p) => p.alive && !p.exiled && hasHeld(p, 'consul')).find((p) => fateOf(s, figureOf(p)).some(([o, y]) => o === 'dictator' && y === s.year));
  if (fated) return fated;
  return pool.sort((a, b) => stat(b, 'martial') * 3 + b.dignitas / 40 - (stat(a, 'martial') * 3 + a.dignitas / 40))[0];
}

/** The player's chance of being named dictator, if he puts himself forward. */
export function selfDictatorOdds(s: GameState): number {
  const pc = player(s);
  return clamp(0.1 + pc.dignitas / 2500 + s.player.standing.optimates / 250 + stat(pc, 'martial') / 70, 0.05, 0.75);
}

function name(s: GameState, p: Person, warId?: string): string {
  s.sflags.dictator = p.id;
  s.flags.dictatorUntil = absMonth(s) + 6;
  s.flags.dictatorAt = absMonth(s);
  p.offices.push({ office: 'dictator', year: s.year });
  if (p.id !== s.playerId) p.currentOffice ??= 'dictator';
  const war = s.world.wars.find((w) => w.id === warId);
  const parts: string[] = [];
  if (p.id === s.playerId) parts.push(fx.dignitas(s, 80)); else p.dignitas += 80;
  if (p.id !== s.playerId) {
    if (war) { war.progress += 20; parts.push(`The war against ${war.name} turns (+20)`); }
    s.world.stability = clamp(s.world.stability + 5, 0, 100);
    s.world.plebUnrest = clamp(s.world.plebUnrest - 5, 0, 100);
    parts.push('Stability +5', 'Plebeian unrest −5');
    log(s, `${shortName(p)} is named dictator for six months. Twenty-four lictors walk before him.`, 'politics');
    // a dictator names his master of the horse
    const pc = player(s);
    if (pc.senator && hasHeld(pc, 'praetor') && p.opinion >= 20 && chance(s, 0.5) && !s.player.command && !s.player.post) s.pending.push({ eventId: 'magister_offer', ctx: {} });
  } else {
    log(s, 'You are named dictator for six months.', 'good');
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(p)} was named dictator${war ? ` in the war against ${war.name}` : ''}.`);
    if (war && !s.player.command && !s.player.post && !s.player.soldier) parts.push(giveCommand(s, 'consul', war.province, { legions: 4, years: 0 }));
  }
  return fx.join(...parts);
}

/** The dictator history named, on his day (engine/onTheDay.ts): the office and its six months, and nothing on the scales,
 *  since the war's own chapters already tell what he did. */
export function nameDictatorOnTheDay(s: GameState, p: Person): void {
  s.sflags.dictator = p.id;
  s.flags.dictatorUntil = absMonth(s) + 6;
  s.flags.dictatorAt = absMonth(s);
  p.offices.push({ office: 'dictator', year: s.year });
  p.currentOffice ??= 'dictator';
  log(s, `${shortName(p)} is named dictator for six months. Twenty-four lictors walk before him.`, 'politics');
}

/** A sitting consul names the dictator and is not named himself, and a man whom history made dictator in another year
 *  (Caesar, first in 49 BC) is not made one before it, nor is a man away with an army in the East. */
const notHisYear = (s: GameState, p: Person): boolean => p.currentOffice === 'consul' || !inRomeNow(s, p) || !!fateOf(s, figureOf(p)).some(([o, y]) => o === 'dictator' && y > s.year);

export function dictatorMonthly(s: GameState): void {
  if (!republic(s) || s.gameOver) return;
  const now = absMonth(s);
  const pc = player(s);
  const d = dictator(s);
  if (d && now >= (s.flags.dictatorUntil ?? 0)) {
    if (d.id === s.playerId && d.alive) { if (!s.pending.some((e) => e.eventId === 'dictator_term_ends')) s.pending.push({ eventId: 'dictator_term_ends', ctx: {} }); }
    else { if (d.alive) log(s, `${shortName(d)} lays down the dictatorship after six months.`, 'politics'); if (d.currentOffice === 'dictator') d.currentOffice = undefined; delete s.sflags.dictator; }
  }
  // on history's rails the dictators are history's (data/historyLock.ts DICTATORS): a crisis asks only a consular, who may be named himself
  const locked = suffectsLocked(s);
  if (!s.sflags.dictator && !(locked && !hasHeld(pc, 'consul')) && now - (s.flags.dictatorAt ?? -1e6) >= 36) {
    const war = worstWar(s);
    const fatedNow = contemporaries(s).some((p) => p.alive && fateOf(s, figureOf(p)).some(([o, y]) => o === 'dictator' && y === s.year));
    const crisis = !!war || s.world.stability < 22;
    const p = (crisis ? 0.1 : 0) + (fatedNow && war ? 0.25 : 0);
    if (p > 0 && (dictatorOpen(s) || fatedNow) && chance(s, p)) {
      if (pc.senator && s.player.inRome && !s.pending.some((e) => e.eventId === 'dictator_crisis')) s.pending.push({ eventId: 'dictator_crisis', ctx: { war: war?.id ?? '' } });
      // between Sulla and Caesar the Senate met its crises without one (none was named from 81 to 49 BC)
      else if (!locked && (fatedNow || s.year < -80 || s.year >= -49)) { const b = bestDictator(s); if (b) name(s, b, war?.id); }
    }
  }
  // a consulship falls vacant: the surviving consul holds the election for a suffect colleague. Only when both seats are
  // empty do the auspices return to the patrician senators, and an interrex holds it.
  const seated = s.magistrates.consul?.length ?? 0;
  const coming = locked && (consulsAwaited(s) || SUFFECTS[s.year]?.some((x) => x.month > s.month && happens(s, x))); // the seat waits for the man history chose
  if (!coming && s.month >= 1 && s.month <= 10 && s.month !== 6 && seated < 2 && !s.pending.some((e) => e.eventId === 'interregnum')) {
    // on the rails history's suffect has come already, or the seat stood empty (data/historyLock.ts SUFFECTS)
    if (locked && !(seated === 0 && pc.senator && !s.player.soldier)) { /* the year ends with the consuls it has */ }
    else if (seated === 1) electSuffect(s, false);
    // a man outside the Senate only hears of it afterwards
    else if (pc.senator && !s.player.soldier) s.pending.push({ eventId: 'interregnum', ctx: {} });
    else electSuffect(s, false);
  }
}

/** Fill the empty consulships for the rest of the year: the surviving consul presides over the election for one seat, an
 *  interrex over the election for both. The poll is for this year's seats, so the laws and the fasti are counted against
 *  this year: a man whom history gave next year's consulship waits for it, and no colleague comes from the same gens. */
function electSuffect(s: GameState, withPlayer: boolean): string {
  const have = [...(s.magistrates.consul ?? [])];
  const chair = have.length === 1 ? s.people[have[0]] : undefined;
  const year = addYears(s.year, -1);
  const ranked = runElection(s, 'consul', year, withPlayer).ranking.map((r) => r.id);
  const parts: string[] = [], others: string[] = [];
  while (have.length < 2) {
    const free = (id: string) => !have.includes(id) && !s.people[id].currentOffice;
    const w = ranked.find((id) => free(id) && !collegeBarred(s, 'consul', year, id, have)) ?? ranked.find(free) ?? ranked.find((id) => !have.includes(id));
    if (!w) break;
    const p = s.people[w];
    p.offices.push({ office: 'consul', year: s.year });
    p.currentOffice = 'consul';
    if (w !== s.playerId) p.dignitas += 60;
    have.push(w);
    s.magistrates.consul = [...have];
    log(s, !chair ? `${shortName(p)} is elected suffect consul under an interrex.` : chair.id === s.playerId ? `You hold the election for your colleague: ${shortName(p)} is elected suffect consul.` : `${shortName(p)} is elected suffect consul at an election held by his colleague ${shortName(chair)}.`, 'politics');
    if (w === s.playerId) { s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(p)} was suffect consul.`); parts.push(fx.join('You are consul (suffect) for the rest of the year', fx.dignitas(s, 100))); }
    else others.push(shortName(p));
  }
  if (others.length) parts.push(`${others.join(' and ')} ${others.length > 1 ? 'are the new consuls' : 'is the new consul'}.`);
  return parts.length ? fx.join(...parts) : 'No candidate could be found.';
}

const EV: Record<string, EventDef> = {
  dictator_crisis: {
    id: 'dictator_crisis', image: '🪓', title: () => 'Name a Dictator?',
    valid: (s) => republic(s) && !s.sflags.dictator && (dictatorOpen(s) || contemporaries(s).some((p) => p.alive && fateOf(s, figureOf(p)).some(([o, y]) => o === 'dictator' && y === s.year))),
    text: (s, c) => {
      const war = s.world.wars.find((w) => w.id === c.war);
      const b = bestDictator(s);
      return `${war ? `The news from the war against ${war.name} is very bad: a camp lost, a legion cut up, and the survivors counted in the Forum.` : 'The city is out of hand: the courts are shut, and gangs fight in the streets.'} In the Senate, a consular rises and says the old words: the consul should name a dictator, one man with power over every magistrate and no appeal, for six months and no more.\n\nThe House is looking for its man. ${b ? `Most eyes turn to ${shortName(b)}${figureOf(b) ? ` — ${/^[aeiou]/i.test(highestTitle(s, b)) ? 'an' : 'a'} ${highestTitle(s, b)} ${age(s, b)} years old, whom everyone knows by name` : ''}.` : ''}`;
    },
    options: [
      { label: 'Back the obvious man.', labelFn: (s) => { const b = bestDictator(s); return b ? `Back ${shortName(b)} for dictator.` : 'Back the ablest consular.'; },
        hint: (_s, c) => `He is named, and will remember it (his opinion +10); Optimates +3; stability +5, plebeian unrest −5${c.war ? ', the war turns (+20)' : ''}`,
        effect: (s, c) => { const b = bestDictator(s); if (!b) return 'No one can be found.'; addOpinion(b, 10); return fx.join(name(s, b, String(c.war || '')), `${shortName(b)}'s opinion +10`, fx.standing(s, 'optimates', 3)); } },
      { label: 'Put yourself forward.', hint: (s) => `${Math.round(selfDictatorOdds(s) * 100)}% to be named dictator for six months (dignitas +100 in all, influence +20, and 4 legions against the enemy if you hold no command). Fail, and you look like a man who wanted a crown (dignitas −15)`,
        blocked: (s) => (!hasHeld(player(s), 'consul') ? 'Only a consular can be named dictator.' : null),
        effect: (s, c) => (chance(s, selfDictatorOdds(s)) ? fx.join('The consul names you dictator, at night and in silence, as the custom is', name(s, player(s), String(c.war || '')), fx.dignitas(s, 20), fx.influence(s, 20)) : fx.join(suffectsLocked(s) ? 'The House names no one, and remembers your ambition' : 'The House names another man and remembers your ambition', fx.dignitas(s, -15), (() => { const b = suffectsLocked(s) ? undefined : bestDictator(s); return b ? name(s, b, String(c.war || '')) : ''; })())) },
      { label: 'Oppose it: no Roman should hold such power.', hint: () => 'Populares +6, optimates −6; no dictator',
        effect: (s) => { s.flags.dictatorAt = absMonth(s); return fx.join('The motion fails. The consuls must manage', fx.standing(s, 'populares', 6), fx.standing(s, 'optimates', -6)); } },
    ],
  },
  magister_offer: {
    id: 'magister_offer', image: '🐎', title: () => 'Master of the Horse',
    valid: (s) => !!dictator(s) && dictator(s)!.id !== s.playerId,
    text: (s) => `${shortName(dictator(s)!)}, the new dictator, sends for you. He must name a master of the horse, his second, who commands the cavalry and keeps Rome while the dictator takes the field, and he names you.`,
    options: [
      { label: 'Accept the post.', hint: () => 'Dignitas +40, influence +8; the dictator\'s opinion +5',
        effect: (s) => { s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} was master of the horse to the dictator ${shortName(dictator(s)!)}.`); s.flags.magisterEquitum = s.year; addOpinion(dictator(s)!, 5); return fx.join(fx.dignitas(s, 40), fx.influence(s, 8)); } },
      { label: 'Decline: you would be his servant, and share his failures.', hint: () => 'His opinion −10',
        effect: (s) => { addOpinion(dictator(s)!, -10); return `${shortName(dictator(s)!)}'s opinion −10`; } },
    ],
  },
  dictator_term_ends: {
    id: 'dictator_term_ends', image: '🪓', title: () => 'Six Months',
    text: () => 'Your six months are over. The law, and every Roman since Cincinnatus went back to his plough, says you must lay down the dictatorship. Your lictors are watching you. So are the legions.',
    options: [
      { label: 'Lay down your power, as Cincinnatus did.', hint: () => 'Dignitas +40, popularity +6, stability +3',
        effect: (s) => { delete s.sflags.dictator; s.world.stability = clamp(s.world.stability + 3, 0, 100); return fx.join('You dismiss your lictors in the Forum and walk home', fx.dignitas(s, 40), fx.popularity(s, 6), 'Stability +3'); } },
      { label: 'Keep it. Rome needs you longer than six months.', hint: () => 'Civil war: you are the rebel',
        blocked: (s) => (s.era !== 'crisis' ? 'In a healthy Republic no one would follow you. (Only in an age of crisis.)' : !s.player.command ? 'You need an army behind you.' : null),
        effect: (s) => { delete s.sflags.dictator; beginCivilWar(s, s.playerId, 'senate'); return 'You keep your lictors. The Senate declares you a public enemy.'; } },
    ],
  },
  interregnum: {
    id: 'interregnum', image: '🏛️', title: () => 'An Interregnum',
    // only with both seats empty: one empty seat is filled by the surviving consul's election (dictatorMonthly)
    valid: (s) => republic(s) && (s.magistrates.consul?.length ?? 0) === 0,
    text: () => 'Both consulships are vacant, and no consul is left to hold an election. By the ancient custom the auspices return to the patrician senators, who name an interrex for five days at a time until the centuries can elect two consuls to finish the year.',
    options: [
      { label: 'Serve as interrex and hold the election.', hint: () => 'Dignitas +15. Only for patrician senators',
        blocked: (s) => (!s.families[s.playerFamilyId].patrician || !player(s).senator ? 'Only a patrician senator can be interrex.' : !s.player.inRome ? 'You are not in Rome.' : null),
        effect: (s) => { s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} was interrex.`); return fx.join(fx.dignitas(s, 15), electSuffect(s, false)); } },
      { label: 'Stand for suffect consul yourself.', hint: (s) => `${Math.round(winChance(s, 'consul') * 100)}% to win: consul (suffect) for the rest of the year, dignitas +100 in all`,
        blocked: (s) => { const e = eligibility(s, player(s), 'consul'); return !e.ok ? e.reasons[0] : !s.player.inRome ? 'You are not in Rome.' : null; },
        effect: (s) => electSuffect(s, true) },
      { label: 'Let the interrex hold the election.', hint: () => 'Nothing', effect: (s) => electSuffect(s, false) },
    ],
  },
};
Object.assign(EVENTS, EV);

ACTIONS.push({
  id: 'dictator_edict', name: 'Issue a Dictator\'s Edict', category: 'office',
  desc: 'As dictator, no tribune can veto you and no citizen can appeal. One great measure, while your six months last.',
  visible: (s) => s.sflags.dictator === s.playerId,
  blocked: (s) => (s.flags.dictatorEdict === s.flags.dictatorAt ? 'You have issued your edict.' : null),
  arg: { kind: 'route', label: 'Which measure?', options: () => [
    { value: 'levy', label: 'A general levy', detail: 'Military strength +12; every war you fight +10. Plebeian unrest +4.' },
    { value: 'grain', label: 'Requisition the grain', detail: 'Grain +25, plebeian unrest −6. Treasury −500,000.' },
    { value: 'tribunes', label: 'Silence the tribunes', detail: 'Popular power −12, stability +4. Populares −15.' },
  ] },
  run: (s, arg) => {
    s.flags.dictatorEdict = s.flags.dictatorAt ?? 0;
    const w = s.world;
    if (arg === 'levy') { w.militaryStrength = clamp(w.militaryStrength + 12, 0, 100); for (const war of w.wars) war.progress += 10; w.plebUnrest = clamp(w.plebUnrest + 4, 0, 100); return 'Every man of military age reports to the Capitol. Military strength +12; the wars +10; plebeian unrest +4.'; }
    if (arg === 'grain') { w.grain = clamp(w.grain + 25, 0, 100); w.plebUnrest = clamp(w.plebUnrest - 6, 0, 100); w.treasury -= 500_000; return 'Granaries are opened by force. Grain +25, plebeian unrest −6, treasury −500,000.'; }
    w.popularPower = clamp(w.popularPower - 12, 0, 100); w.stability = clamp(w.stability + 4, 0, 100);
    return fx.join('The tribunes are told to keep to their benches', 'Popular power −12', 'Stability +4', fx.standing(s, 'populares', -15));
  },
});
