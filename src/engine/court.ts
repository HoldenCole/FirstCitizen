// The imperial court: ruling as Princeps (prefect, heir, commendation, crises), or living under one
// (salutatio, suspicion, plots, posts at court) — and the succession that decides whether a dynasty lasts.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, grainWar, openingText, rollOpening, type EventDef, type Opening } from './events';
import { ACTIONS, notInRome, type ActionDef } from './actions';
import { isChristian } from './religionState';
import { chance, clamp, rand } from './rng';
import { addOpinion, addRelation, age, hasHeld, log, player, isPrinceps, rankOf, shortName, stat, wearsPurple, yearLabel, alliedFamilies, gentes, vary } from './util';
import { currentHeir, killPerson, playerDies } from './family';
import { heirNote } from './heirNote';
import { beginCivilWar, strongmanCandidates, throneClaimant } from './era';
import { absMonth } from './courts';
import { ELECTION_MONTH } from '../data/offices';
import { strike } from './iraState';
import * as fx from './effects';
import { caesarAwayNow } from './presence';
import { leavePrivateLife } from './palatium';
import { afterTheDead, beginThrone, throneScenes, sceneryReady } from './throneRoad';
import { boyScenes } from './puerState';
import { isWard } from './childState';
import { notBroughtYet } from './libertusState';

const pct = (p: number) => `${Math.round(p * 100)}%`;

export { isPrinceps };
export function reigningPrinceps(s: GameState): Person | undefined {
  if (s.era !== 'principate' || !s.princepsId || s.princepsId === s.playerId) return undefined;
  const p = s.people[s.princepsId];
  return p?.alive ? p : undefined;
}
/** where the reigning Princeps is, if he is not in Rome */
const courtAway = (s: GameState): string | undefined => { const pr = reigningPrinceps(s); return pr ? caesarAwayNow(s, pr) : undefined; };
const underPrinceps = (s: GameState) => !!reigningPrinceps(s) && !player(s).exiled;

export function prefect(s: GameState): Person | undefined {
  const p = s.sflags.prefect ? s.people[s.sflags.prefect] : undefined;
  return p?.alive ? p : undefined;
}

/** Auctoritas your heir has gathered (shared powers, commands) — only counts for the heir it was given to. */
export function heirAuctoritas(s: GameState): number {
  const h = currentHeir(s);
  return h && s.sflags.groomedHeir === h.id ? s.flags.heirAuct ?? 0 : 0;
}

/** Chance that, on your death, the legions and Senate accept your heir as Princeps without a fight. */
export function successionChance(s: GameState, heir = currentHeir(s), auct = heirAuctoritas(s)): number {
  if (!heir) return 0;
  const a = age(s, heir);
  let p = 0.3 + auct / 150 + ((s.flags.legionLoyalty ?? 60) - 50) / 150 + ((s.flags.senateFavour ?? 40) - 40) / 300;
  p += a >= 25 ? 0.1 : a < 18 ? -0.25 : 0;
  if (prefect(s) && prefect(s)!.opinion > 20) p += 0.08;
  return clamp(p, 0.05, 0.95);
}

/** Share of plots the guard catches early (used by the conspiracy roll in era.ts). */
function plotGuard(s: GameState): number {
  let g = 0;
  const pf = prefect(s);
  if (pf) g += pf.opinion > 0 ? 0.35 : 0.1;
  if (s.flags.delatores) g += 0.2;
  if ((s.flags.plotSuppressed ?? -99) >= s.year - 1) g += 0.15;
  return Math.min(0.7, g);
}

/** Runs before checkEra each month. */
export function courtMonthly(s: GameState): void {
  if (s.era !== 'principate' || s.gameOver) return;
  const pr = s.princepsId ? s.people[s.princepsId] : undefined;
  // The Princeps of your house has died: your heir (now you) must claim the purple.
  if (pr && !pr.alive && pr.familyId === s.playerFamilyId && player(s).alive) {
    const pc = player(s);
    const auct = s.sflags.groomedHeir === pc.id ? s.flags.heirAuct ?? 0 : 0;
    const p = successionChance(s, pc, auct);
    s.princepsId = undefined;
    delete s.flags.heirAuct;
    delete s.sflags.groomedHeir;
    // the dead man's last hour and his funeral come first: only then is it told who reigns (R554)
    const rival = rand(s) < p ? undefined : throneClaimant(s, false); // the man history made emperor about now if he lives, else the first general of the day (era.ts)
    if (rival && isWard(s)) { npcTakesPurple(s, rival, `${shortName(rival)} is acclaimed Princeps. Nobody asked the boy ${shortName(pc)}, and nobody hurt him.`); if (s.princepsId === rival.id) afterTheDead(s, [{ eventId: 'throne_passed', ctx: { rival: rival.id } }]); } // no child leads a war for it
    else if (rival) afterTheDead(s, [{ eventId: 'purple_contested', ctx: { rival: rival.id, p: Math.round(p * 100), dead: pr.id } }]);
    else { claimPurple(s); inherits(s, pr, Math.round(p * 100)); }
    return;
  }
  if (isPrinceps(s)) {
    s.flags.plotGuard = plotGuard(s);
    const pf = prefect(s);
    if (s.sflags.prefect && !pf) delete s.sflags.prefect;
    if (pf) {
      // a loyal, capable prefect holds the guard and the camps together
      s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 0.1 + stat(pf, 'martial') * 0.02, 0, 100);
      if (pf.opinion < -5 && chance(s, s.flags.prefectTrusted ? 0.04 : 0.02) && !s.pending.some((e) => e.eventId === 'prefect_ambition' || e.eventId === 'guard_coup')) {
        s.pending.push({ eventId: s.flags.prefectTrusted ? 'guard_coup' : 'prefect_ambition', ctx: { pid: pf.id } });
      }
    }
  }
  // Under another man's rule, his mood toward you sets the tone of your life.
  const rp = reigningPrinceps(s);
  if (rp && rankOf(s, player(s)) >= 3 && rp.opinion < -15 && chance(s, 0.015) && !s.pending.some((e) => e.eventId.startsWith('court_'))) {
    s.pending.push({ eventId: rp.opinion < -40 && chance(s, 0.4) && s.flags.coniStep === undefined ? 'court_plot' : 'court_suspicion', ctx: {} });
  }
}

/** The scenes of a man, or a boy, who comes to the throne by the bed of the last one. */
function inherits(s: GameState, dead: Person | undefined, p: number): void {
  beginThrone(s, 'heir', { foe: dead });
  afterTheDead(s, isWard(s) ? boyScenes(s) : throneScenes('heir').map((e) => ({ ...e, ctx: { ...e.ctx, p } })));
}

/** The dignitas of a man acclaimed Princeps, or who keeps his inheritance by war (engine/era.ts gives the same). */
export const CROWN = 150;
/** killed: the man he helped to kill, if that is how the throne came to him; without it, he is the dead man's heir. */
export function claimPurple(s: GameState, killed?: Person): void {
  const pc = player(s);
  leavePrivateLife(s);
  s.princepsId = pc.id;
  pc.currentOffice = 'princeps';
  pc.offices.push({ office: 'princeps', year: s.year });
  pc.dignitas += CROWN;
  s.flags.legionLoyalty = Math.max(45, (s.flags.legionLoyalty ?? 60) * 0.85);
  s.flags.senateFavour = s.flags.senateFavour ?? 40;
  delete s.sflags.throneClaim;
  if (killed) {
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)} was one of the men who killed ${shortName(killed)}, and was hailed emperor by the guard the same day.`);
    log(s, `${shortName(killed)} is stabbed at the games, and the guard hails ${shortName(pc)}, one of the men who did it. ${s.year >= 282 ? 'The Senate has been told.' : 'The Senate votes him the dead man\'s powers.'}`, 'politics');
    return;
  }
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)} succeeded as First Citizen.`);
  if (!s.player.achievements.includes('dynasty')) s.player.achievements.push('dynasty');
  log(s, `${shortName(pc)} is acclaimed Princeps. The dynasty endures.`, 'politics');
}

/** A war of succession: the pretender marches; you hold Rome. Win and you are Princeps. */
function throneWar(s: GameState, rivalId: string): void {
  beginCivilWar(s, rivalId, 'senate');
  s.pending = s.pending.filter((e) => e.eventId !== 'civil_war');
  s.sflags.throneClaim = s.playerId;
  s.sflags.cwSide = 'loyalist';
}

export function npcTakesPurple(s: GameState, rival: Person, how = `${shortName(rival)} is acclaimed Princeps. Your house's hour has passed.`): void {
  s.princepsId = rival.id;
  rival.currentOffice = 'princeps';
  rival.offices.push({ office: 'princeps', year: s.year });
  rival.dignitas += 200;
  log(s, how, 'politics');
}

/** Augustus named the first praetorian prefects in 2 BC. A ruler before them (one who won the Republic's civil war)
 *  has a guard too, Sulla's veterans or Caesar's Spanish horsemen, under a captain: the same office in older words. */
const PREFECTS_FROM = -2;
const prefectWord = (s: GameState) => (s.year < PREFECTS_FROM ? 'captain' : 'prefect');
const GUARD_CHIEF: NonNullable<ActionDef['arg']> = {
  kind: 'person', label: 'Who will command the guard?',
  options: (s) => Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.id !== s.playerId && p.familyId !== s.playerFamilyId && age(s, p) >= 28 && age(s, p) <= 65 && p.id !== s.sflags.prefect)
    .sort((a, b) => b.opinion + stat(b, 'martial') * 4 - (a.opinion + stat(a, 'martial') * 4)).slice(0, 12)
    .map((p) => ({ value: p.id, label: shortName(p), detail: `loyalty ${p.opinion} · martial ${stat(p, 'martial')}${p.opinion < 0 ? ' · resentful' : ''}` })),
};
function appointGuardChief(s: GameState, pid?: string): string {
  const p = s.people[pid!];
  const old = prefect(s);
  if (old) addOpinion(old, -20);
  s.sflags.prefect = p.id;
  delete s.flags.prefectTrusted;
  addOpinion(p, 15);
  s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 3, 0, 100);
  return `${shortName(p)} takes command of ${s.year < PREFECTS_FROM ? 'your guard' : 'the Praetorian Guard'}.${old ? ` ${shortName(old)} is dismissed, and does not forget it.` : ''} (His loyalty ${p.opinion}; legion loyalty +3)`;
}

// ————————————————— Actions —————————————————
ACTIONS.push(
  {
    id: 'appoint_prefect', name: 'Appoint a Praetorian Prefect', category: 'office',
    desc: 'Choose the man who commands your guard. A loyal prefect catches plots and steadies the legions; a resentful one is the most dangerous man in Rome.',
    visible: (s) => isPrinceps(s) && s.year >= PREFECTS_FROM,
    arg: GUARD_CHIEF,
    run: appointGuardChief,
  },
  {
    id: 'appoint_guard_captain', name: 'Choose the Captain of Your Guard', category: 'office',
    desc: 'Choose the man who commands your bodyguard: veterans sworn to your person. A loyal captain catches plots and steadies the legions; a resentful one is the most dangerous man in Rome.',
    visible: (s) => isPrinceps(s) && s.year < PREFECTS_FROM,
    arg: GUARD_CHIEF,
    run: appointGuardChief,
  },
  {
    id: 'groom_heir', name: 'Raise Your Heir to Power', category: 'office',
    desc: 'Share the tribunician power with your heir, give him a command, put his face on the coins. The surest way to pass on the purple.',
    visible: isPrinceps, cost: () => 100_000,
    blocked: (s) => {
      const h = currentHeir(s);
      if (!h) return 'You have no heir. Marry, have sons — or adopt.';
      if (age(s, h) < 14) return `${shortName(h)} is still a boy.`;
      if ((s.flags.heirGroomYear ?? -99) >= s.year) return 'Once a year.';
      return null;
    },
    odds: (s) => successionChance(s),
    run: (s) => {
      const h = currentHeir(s)!;
      fx.money(s, -100_000);
      if (s.sflags.groomedHeir !== h.id) { s.sflags.groomedHeir = h.id; s.flags.heirAuct = 0; }
      s.flags.heirAuct = Math.min(60, (s.flags.heirAuct ?? 0) + 15);
      s.flags.heirGroomYear = s.year;
      h.dignitas += 40;
      s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 2, 0, 100);
      return `${shortName(h)} is marked as your successor. (Heir's auctoritas ${s.flags.heirAuct}/60; peaceful succession now ${pct(successionChance(s))}; Senate favour −2)`;
    },
  },
  {
    id: 'commend_candidate', name: 'Commend a Candidate', category: 'office',
    desc: 'Name a man you wish to see consul this year. The electors take the hint (+20 in the election); his house is grateful.',
    visible: isPrinceps,
    blocked: (s) => ((s.flags.commendYear ?? -99) >= s.year ? 'You have already commended a candidate this year.' : s.month > ELECTION_MONTH ? 'This year\'s consuls are chosen: name your man from January.' : null),
    arg: {
      kind: 'person', label: 'Whom will you commend for the consulship?',
      options: (s) => Object.values(s.people)
        .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && hasHeld(p, 'praetor') && !hasHeld(p, 'consul') && age(s, p) < 65)
        .sort((a, b) => b.dignitas - a.dignitas).slice(0, 12)
        .map((p) => ({ value: p.id, label: shortName(p), detail: `opinion ${p.opinion} · ${s.families[p.familyId].nomen}` })),
    },
    run: (s, pid) => {
      const p = s.people[pid!];
      s.sflags.commend_consul = p.id;
      s.flags.commendYear = s.year;
      addOpinion(p, 20);
      strike(s, p, 'raised');
      addRelation(s, p.familyId, 10);
      s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + 2, 0, 100);
      return `You let it be known that ${shortName(p)} would make a fine consul. (+20 in the election; his opinion +20, the ${gentes(s.families[p.familyId].nomen)} +10, Senate favour +2)`;
    },
  },
  {
    id: 'imperial_forum', name: 'Build a Forum in Your Name', category: 'office',
    desc: 'Marble, colonnades, a temple, your statue. Rome remembers builders.',
    visible: isPrinceps, cost: () => 400_000,
    blocked: (s) => ((s.flags.forumYear ?? -99) > s.year - 3 ? 'Your last works are still being finished (every 3 years).' : null),
    run: (s) => {
      fx.money(s, -400_000);
      s.flags.forumYear = s.year;
      s.flags.imperialWorks = (s.flags.imperialWorks ?? 0) + 1;
      s.world.stability = clamp(s.world.stability + 2, 0, 100);
      s.world.plebUnrest = clamp(s.world.plebUnrest - 5, 0, 100);
      return fx.join(fx.dignitas(s, 40), fx.popularity(s, 8), '(Stability +2, unrest −5)');
    },
  },
  {
    id: 'imperial_tour', name: 'Tour the Provinces', category: 'office',
    desc: 'Show yourself to the legions on the frontier and the cities of the provinces. Rome grumbles at your absence.',
    visible: isPrinceps, cost: () => 120_000,
    blocked: (s) => ((s.flags.tourYear ?? -99) > s.year - 2 ? 'You toured recently (every 2 years).' : null),
    run: (s) => {
      fx.money(s, -120_000);
      s.flags.tourYear = s.year;
      s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 10, 0, 100);
      s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 4, 0, 100);
      s.world.alliesDiscontent = clamp(s.world.alliesDiscontent - 10, 0, 100);
      return fx.join('Legion loyalty +10, allies’ discontent −10, Senate favour −4.', fx.health(s, -3));
    },
  },
  {
    id: 'court_salutatio', name: 'Attend the Princeps’ Morning Reception', category: 'politics',
    desc: 'Join the crowd of senators waiting at his door at dawn. Be seen; be remembered kindly.',
    visible: underPrinceps,
    // the emperor is not in Rome (engine/presence.ts): his friends keep themselves in his mind by letter
    nameNow: (s) => (courtAway(s) ? (s.year < -27 ? 'Write to the Master of Rome' : 'Write to the Emperor') : 'Attend the Princeps’ Morning Reception'),
    descNow: (s) => (courtAway(s) ? `${shortName(reigningPrinceps(s)!)} is not in Rome: he is ${courtAway(s)}. A letter with the couriers, short and well judged, keeps a man in his mind.` : 'Join the crowd of senators waiting at his door at dawn. Be seen; be remembered kindly.'),
    // Galba was hailed in Spain and recognised in June 68, but only reached Rome in October (engine/arcFourEmperors.ts)
    blocked: (s) => notInRome(s) ?? (reigningPrinceps(s)?.cognomen === 'Galba' && s.year === 68 && s.month < 9 ? 'Galba is still on the road from Spain; he will not reach Rome before the autumn.' : null) ?? (courtAway(s) ? null : notBroughtYet(s, 'palace')) ?? ((s.flags.salutatioMonth ?? -9) === s.stats.monthsPlayed ? 'Once a month.' : null),
    odds: (s) => fx.checkChance(s, 'intrigue', 8),
    run: (s) => {
      const pr = reigningPrinceps(s)!;
      s.flags.salutatioMonth = s.stats.monthsPlayed;
      const away = courtAway(s);
      if (away) {
        const won = fx.roll(s, fx.checkChance(s, 'intrigue', 8));
        addOpinion(pr, won ? 6 : -1);
        const now = `${pr.opinion < 0 ? '−' : ''}${Math.abs(Math.round(pr.opinion))}`;
        return won
          ? `Your letter reaches ${shortName(pr)} ${away}. ${vary(s, ['The answer is in a secretary\'s hand, with a line added in his own.', 'His answer is three lines long, and you read them to your friends.', 'A courier brings his thanks, and asks what they are saying in the Senate.'], s.stats.monthsPlayed)} (His opinion +6, now ${now})`
          : `Your letter goes to ${shortName(pr)} ${away}, with several hundred others. ${vary(s, ['No answer comes.', 'A secretary acknowledges it.'], s.stats.monthsPlayed)} (His opinion −1, now ${now})`;
      }
      const op = () => `${pr.opinion < 0 ? '−' : ''}${Math.abs(Math.round(pr.opinion))}`;
      if (fx.roll(s, fx.checkChance(s, 'intrigue', 8))) {
        addOpinion(pr, 6);
        return `${shortName(pr)} ${vary(s, pr.opinion > 40 ? ['greets you by name and asks after your family.', 'takes your arm and walks a few steps with you, in front of everyone.', 'calls you over and asks your view of the news from the frontier.'] : ['greets you by name.', 'nods to you, and the crowd notices.', 'stops a moment at your place in the line.'], s.stats.monthsPlayed)} (His opinion +6, now ${op()})`;
      }
      addOpinion(pr, -1);
      return `${pr.opinion > 40 ? vary(s, [`${shortName(pr)} is closeted with ${s.year < PREFECTS_FROM ? 'his freedmen' : 'the prefects'} all morning; you are sent away with the crowd.`, `A freedman tells the waiting senators that ${shortName(pr)} is unwell today.`], s.stats.monthsPlayed) : vary(s, [`${shortName(pr)} looks through you.`, `The crowd is thick, and ${shortName(pr)} never comes near your place in the line.`, `${shortName(pr)} speaks to the men on either side of you, and not to you.`], s.stats.monthsPlayed)} (His opinion −1, now ${op()})`;
    },
  },
);

// ————————————————— Events —————————————————
const legate = (s: GameState) => strongmanCandidates(s).find((p) => p.familyId !== s.playerFamilyId);

// The ruler's frontier wars and famines open in words that fit the year: the opening is rolled when the scene is
// chosen (its ctx) and text() only reads it (events.ts rollOpening/openingText).
const WATCHES = 'The province cries for help, and every senator watches what you do.';
const FRONTIER_OPEN: Opening[] = [
  { text: () => `Tribes beyond the river have crossed in force, burning forts and villages. ${WATCHES}` },
  { ok: (s) => s.year >= -12 && s.year < 260, text: () => `The Germans have crossed the Rhine in force: forts burned, a legion's camp under siege, settlers fleeing west. ${WATCHES}` },
  { ok: (s) => s.year >= 85 && s.year <= 106, text: () => 'The Dacians have come over the Danube again, and their king sends insolent letters. Moesia cries for help, and every senator watches what you do.' },
  { ok: (s) => s.year >= 167 && s.year <= 180, text: () => 'The Marcomanni and the Quadi have broken through the Danube frontier and are raiding into Italy itself, as far as Aquileia. Every senator watches what you do.' },
  { ok: (s) => s.year >= 238 && s.year < 376, text: () => `The Goths have crossed the Danube on rafts and boats, burning the towns of Moesia and Thrace. ${WATCHES}` },
  { ok: (s) => s.year >= 256 && s.year < 407, text: () => `The Franks and the Alamanni are over the Rhine, sacking the cities of Gaul. ${WATCHES}` },
  { ok: (s) => s.year >= 43 && s.year < 410, text: () => 'The tribes of northern Britain have come down on the forts of the frontier, burning as they go. The governor writes for help, and every senator watches what you do.' },
  { ok: (s) => s.year >= 40 && s.year <= 300, text: () => `Moorish raiders have come down out of the Atlas and are burning the estates of Mauretania. ${WATCHES}` },
  { ok: (s) => s.year < 10, text: () => `The Illyrian tribes have risen behind the frontier and cut the roads to the coast. ${WATCHES}` },
  { text: () => 'A rider comes in on a foaming horse: the frontier is broken. Tribes beyond the river have crossed in force, and the garrisons are falling back. Every senator watches what you do.' },
];
const UGLY = 'The granaries are nearly empty and the crowds in the Forum are ugly.';
const FAMINE_OPEN: Opening[] = [
  { ok: (s) => s.year >= -30 && s.year < 332, text: () => 'Storms have held the Egyptian fleet at Alexandria. The granaries of Ostia are nearly empty and the crowds in the Forum are ugly.' },
  { ok: (s) => s.year < -30, text: () => 'The harvest has failed in Sicily and Sardinia, and the dealers have bought up what little came in. The granaries of Ostia are nearly empty and the crowds in the Forum are ugly.' },
  { ok: (s) => s.year >= -29, text: () => `The African fleet is late out of Carthage, held by contrary winds. ${UGLY}` },
  { ok: (s) => s.year >= 64 && s.year < 332, text: () => 'The great harbour at Portus is full of empty hulls, and the warehouses behind it hold more rats than grain. The fleet from Alexandria is a month late, and the crowds in the Forum are ugly.' },
  { ok: (s) => s.year >= 332, text: () => `Egypt's grain goes to the New Rome now; the old city lives on Africa's, and Africa's harvest has failed. ${UGLY}` },
  { ok: (s) => grainWar(s), text: () => `War has closed the sea lanes from the grain provinces. ${UGLY}` },
  { ok: (s) => s.year >= 8, text: () => 'The prefect of the grain supply comes to you grey-faced: the dealers are hoarding against higher prices. The granaries are nearly empty and the crowds in the Forum are ugly.' },
  { ok: (s) => s.year >= 14, text: () => 'At the races the crowd stops watching the horses, turns to your box, and chants for bread. The granaries are nearly empty.' },
  { text: () => `Storms have closed the sea for a month, and the city eats what is left in its stores. ${UGLY}` },
  { text: () => 'Bread has doubled in a week, and the lists of men owed grain are longer than the grain to fill them. The crowds in the Forum are ugly.' },
];

const COURT_EVENTS: Record<string, EventDef> = {
  purple_passes: {
    id: 'purple_passes', image: '👑', title: () => 'The Purple Passes',
    text: (s, c) => `The legions swear the oath to you; ${s.year >= 282 ? 'the Senate has been told, and shouts its good wishes' : 'the Senate votes you every power your predecessor held'}. You are Princeps. (Peaceful succession was ${c.p}% likely.)\n\nLegion loyalty ${Math.round(s.flags.legionLoyalty ?? 60)}, Senate favour ${Math.round(s.flags.senateFavour ?? 40)}.`,
    options: [{ label: 'Rule.', effect: () => '' }],
  },
  purple_contested: {
    id: 'purple_contested', image: '⚔', title: () => 'The Succession Is Contested',
    text: (s, c) => `${shortName(s.people[String(c.rival)])}, a consular with the legions' respect, refuses to swear to you. (Peaceful succession was only ${c.p}% likely.) Some legions waver. Rome waits to see who blinks.`,
    options: [
      {
        label: 'Buy the legions outright.', hint: (s) => `−300,000 denarii · success ${pct(0.45 + s.player.popularity / 300)}: the legions hail you (dignitas +${CROWN}) and the pretender flees; otherwise they take the silver and it is war`,
        blocked: (s) => (s.player.money < 300_000 ? 'Not enough money' : null),
        effect: (s, c) => {
          const paid = fx.money(s, -300_000);
          if (rand(s) < 0.45 + s.player.popularity / 300) { claimPurple(s); inherits(s, s.people[String(c.dead ?? '')], Number(c.p)); return fx.join('The donative is paid; the legions hail you. The pretender flees', paid, `dignitas +${CROWN}`); }
          throneWar(s, String(c.rival));
          return fx.join('The legions take your silver, and still waver. It will be war', paid);
        },
      },
      {
        label: 'Fight for your inheritance.', hint: () => `Civil war: you defend the throne; if you win it, you are Princeps (dignitas +${CROWN})`,
        effect: (s, c) => {
          throneWar(s, String(c.rival));
          return 'You summon the loyal legions. (Fund and rally your side from the Actions page.)';
        },
      },
      {
        label: 'Yield, and live as a private man.', hint: () => 'He rules; he is grateful (his opinion at least 25); dignitas −40, stress −10',
        effect: (s, c) => {
          const r = s.people[String(c.rival)];
          npcTakesPurple(s, r);
          r.opinion = Math.max(r.opinion, 25);
          return fx.join(fx.dignitas(s, -40), fx.stress(s, -10), 'You live — and your house lives.');
        },
      },
    ],
  },
  prefect_ambition: {
    id: 'prefect_ambition', image: '🛡', title: (s) => (s.year < PREFECTS_FROM ? 'An Ambitious Captain' : 'An Ambitious Prefect'),
    text: (s, c) => `${shortName(s.people[String(c.pid)])}, ${s.year < PREFECTS_FROM ? 'the captain of your guard' : 'your Praetorian Prefect'}, has filled the guard with his own men. Senators court him as if he were the heir.`,
    valid: (s, c) => s.sflags.prefect === String(c.pid) && isPrinceps(s),
    options: [
      { label: 'Dismiss him.', hint: () => 'Legion loyalty −6; he becomes an enemy (his opinion −30)', effect: (s, c) => { const p = s.people[String(c.pid)]; delete s.sflags.prefect; addOpinion(p, -30); s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) - 6, 0, 100); return `${shortName(p)} hands back his sword, and does not forgive it. Legion loyalty −6, his opinion −30`; } },
      { label: 'Have him killed before he moves.', hint: () => 'Senate favour +4, legion loyalty −10, stress +10', effect: (s, c) => { const p = s.people[String(c.pid)]; delete s.sflags.prefect; killPerson(s, p, ', killed on the Princeps’ orders'); s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) - 10, 0, 100); s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + 4, 0, 100); return fx.join(fx.stress(s, 10), 'Senate favour +4, legion loyalty −10.'); } },
      { label: 'Trust him. Loyalty is earned by trust.', hint: () => 'His opinion +10. He commands the guard, and you have only his word', effect: (s, c) => { s.flags.prefectTrusted = 1; addOpinion(s.people[String(c.pid)], 10); return 'You keep him close, and tell him why. His opinion +10'; } },
    ],
  },
  guard_coup: {
    id: 'guard_coup', image: '🗡', title: () => 'The Guard Turns',
    text: (s, c) => `At night the corridors of ${s.year < -27 ? 'your house' : 'the palace'} fill with armed men. They are your own guard, and ${shortName(s.people[String(c.pid)])} leads them.`,
    valid: (s) => isPrinceps(s),
    options: [
      { label: 'Face them and command them to their knees.', hint: (s) => `Survival ${pct(fx.checkChance(s, 'oratory', 10))}: the soldiers kill their ${prefectWord(s)} instead (dignitas +30); otherwise they murder you${heirNote(s)}`, effect: (s, c) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', 10))) { const p = s.people[String(c.pid)]; delete s.sflags.prefect; killPerson(s, p, ', cut down by his own men'); return fx.join(`The soldiers waver, then kill their ${prefectWord(s)}`, fx.dignitas(s, 30)); }
        playerDies(s, 'murdered by his own guard'); return '';
      } },
      { label: 'Flee through the gardens.', hint: (s) => `Survival ${pct(fx.checkChance(s, 'intrigue', 8))}: you escape to the legions (dignitas −30, legion loyalty −10, his opinion −50); otherwise the guard catches you and kills you${heirNote(s)}`, effect: (s, c) => {
        if (fx.roll(s, fx.checkChance(s, 'intrigue', 8))) { delete s.sflags.prefect; addOpinion(s.people[String(c.pid)], -50); s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) - 10, 0, 100); return fx.join('You escape to the legions, and the plotters scatter', fx.dignitas(s, -30), 'legion loyalty −10'); }
        playerDies(s, 'caught in flight by the guard'); return '';
      } },
    ],
  },
  imp_frontier: {
    id: 'imp_frontier', image: '🏹', title: () => 'War on the Frontier',
    weight: (s) => (isPrinceps(s) ? 3 : 0), cooldown: 36,
    ctx: (s) => { const c: Record<string, string | number> = {}; c.o = rollOpening(s, 'impFrontier', FRONTIER_OPEN, c); return c; },
    text: (s, c) => openingText(FRONTIER_OPEN, s, c),
    options: [
      { label: 'Lead the legions yourself.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 9))}: victory (dignitas +40, popularity +6, legion loyalty +10); otherwise a bloody check (popularity −6, health −10, legion loyalty −10)`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'martial', 9))) { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 10, 0, 100); return fx.join('You beat them in the open field and the army hails you on the spot', fx.dignitas(s, 40), fx.popularity(s, 6), 'legion loyalty +10'); }
        s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) - 10, 0, 100);
        return fx.join('A bloody check', fx.popularity(s, -6), fx.health(s, -10), 'legion loyalty −10');
      } },
      { label: 'Send your best general.', hint: (s) => { const l = legate(s); return `${l ? `${shortName(l)}: ` : ''}70% success: he wins and his own fame grows (his dignitas +60, his opinion +5); otherwise legion loyalty −5`; }, effect: (s) => {
        const l = legate(s);
        if (chance(s, 0.7)) { if (l) { l.dignitas += 60; addOpinion(l, 5); } return `${l ? shortName(l) : 'Your legate'} wins. The army cheers his name, not yours.`; }
        s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) - 5, 0, 100);
        return 'Your legate is beaten. (Legion loyalty −5)';
      } },
      { label: 'Pay the tribes to go home.', hint: () => '−200,000; Senate favour −3', blocked: (s) => (s.player.money < 200_000 ? 'Not enough money' : null), effect: (s) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 3, 0, 100); return fx.join(fx.money(s, -200_000), 'Gold buys quiet. Senate favour −3.'); } },
    ],
  },
  imp_fire: {
    id: 'imp_fire', image: '🔥', title: () => 'Rome Burns',
    text: () => 'A fire starts among the shops by the Circus and burns for six days. Whole districts are ash; the homeless crowd the Campus Martius.',
    weight: (s) => (isPrinceps(s) ? 1 : 0), cooldown: 120,
    options: [
      { label: 'Rebuild from your own purse.', hint: () => '−250,000 denarii; popularity +10, dignitas +15', blocked: (s) => (s.player.money < 250_000 ? 'Not enough money' : null), effect: (s) => fx.join(fx.money(s, -250_000), fx.popularity(s, 10), fx.dignitas(s, 15)) },
      { label: 'Build a great palace on the ashes.', hint: () => '−400,000 denarii; dignitas +30, popularity −8, Senate favour −6: they will say you lit it', blocked: (s) => (s.player.money < 400_000 ? 'Not enough money' : null), effect: (s) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 6, 0, 100); return fx.join(fx.money(s, -400_000), fx.dignitas(s, 30), fx.popularity(s, -8), 'Senate favour −6.'); } },
      { label: 'Blame a foreign sect.', hint: () => 'Cheap. Cruel. Popularity +2, stress +6', effect: (s) => fx.join(fx.popularity(s, 2), fx.stress(s, 6)) },
    ],
  },
  imp_informer: {
    id: 'imp_informer', image: '🐍', title: () => 'An Informer',
    text: (s, c) => `A professional accuser comes to ${s.year < -27 ? 'your house' : 'the palace'}: ${shortName(s.people[String(c.pid)])}, he swears, has spoken treason at dinner, and consulted astrologers about your death.`,
    weight: (s) => (isPrinceps(s) ? 2 : 0), cooldown: 18,
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
    options: [
      { label: 'Try him for treason (maiestas).', hint: () => 'Senate favour −6; fewer plots for a year; his house −20; 60% he is condemned and dies, otherwise the Senate acquits', effect: (s, c) => {
        const p = s.people[String(c.pid)];
        s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 6, 0, 100);
        s.flags.plotSuppressed = s.year;
        addRelation(s, p.familyId, -20);
        if (chance(s, 0.6)) { killPerson(s, p, ', condemned for treason'); return `${shortName(p)} is condemned. The Senate is quiet. (Senate favour −6)`; }
        return `The Senate, for once, acquits. (Senate favour −6; the ${gentes(s.families[p.familyId].nomen)} −20)`;
      } },
      { label: 'Throw the informer out.', hint: () => 'Senate favour +5', effect: (s) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + 5, 0, 100); return 'Senate favour +5. Word spreads that you despise delators.'; } },
      { label: 'Reward informers, publicly.', hint: () => 'Senate favour −10; far more plots caught from now on', effect: (s) => { s.flags.delatores = 1; s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 10, 0, 100); return 'Every slave and freedman now listens at doors for you. (Senate favour −10)'; } },
    ],
  },
  imp_divine: {
    id: 'imp_divine', image: '🏛', title: () => 'Divine Honours',
    text: () => 'The cities of Asia send an embassy: they wish to build a temple to you, and to offer sacrifice to your name as to a god.',
    weight: (s) => (isPrinceps(s) && !isChristian(s) && s.year < 312 ? 1 : 0), once: true,
    options: [
      { label: 'Accept. Gods are not assassinated so easily.', hint: () => 'Dignitas +40; Senate favour −8', effect: (s) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 8, 0, 100); return fx.join(fx.dignitas(s, 40), 'Senate favour −8.'); } },
      { label: 'Only together with the goddess Roma.', hint: () => 'Dignitas +20', effect: (s) => fx.dignitas(s, 20) },
      { label: 'Refuse with becoming modesty.', hint: () => 'Senate favour +8', effect: (s) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + 8, 0, 100); return 'Senate favour +8.'; } },
    ],
  },
  imp_famine: {
    id: 'imp_famine', image: '🌾', title: () => 'The Grain Ships Are Late',
    weight: (s) => (isPrinceps(s) && s.world.grain < 45 ? 3 : 0), cooldown: 36,
    ctx: (s) => { const c: Record<string, string | number> = {}; c.o = rollOpening(s, 'impFamine', FAMINE_OPEN, c); return c; },
    text: (s, c) => openingText(FAMINE_OPEN, s, c),
    options: [
      { label: 'Buy grain at any price.', hint: () => '−150,000 denarii; grain +30, popularity +5', blocked: (s) => (s.player.money < 150_000 ? 'Not enough money' : null), effect: (s) => { s.world.grain = clamp(s.world.grain + 30, 0, 100); return fx.join(fx.money(s, -150_000), fx.popularity(s, 5), 'Grain +30.'); } },
      { label: 'Blame and punish the grain dealers.', hint: () => 'Grain +10, unrest −5', effect: (s) => { s.world.grain = clamp(s.world.grain + 10, 0, 100); s.world.plebUnrest = clamp(s.world.plebUnrest - 5, 0, 100); return 'Several merchants are flogged; hidden stocks appear. (Grain +10, unrest −5)'; } },
      { label: 'Wait for the ships.', hint: () => 'Unrest +12, popularity −8', effect: (s) => { s.world.plebUnrest = clamp(s.world.plebUnrest + 12, 0, 100); return fx.join(fx.popularity(s, -8), 'Unrest +12.'); } },
    ],
  },
  court_dinner: {
    id: 'court_dinner', image: '🍷', title: () => 'Dinner on the Palatine',
    text: (s) => `${shortName(reigningPrinceps(s)!)} invites you to dine. The couches are close; the conversation is dangerous.`,
    weight: (s) => (underPrinceps(s) && rankOf(s, player(s)) >= 2 && s.player.inRome && !courtAway(s) ? 2 : 0), cooldown: 24,
    valid: (s) => !!reigningPrinceps(s) && s.player.inRome,
    options: [
      { label: 'Flatter him shamelessly.', hint: () => 'His opinion +8, your dignitas −5', effect: (s) => { const p = reigningPrinceps(s)!; addOpinion(p, 8); return fx.join(`His opinion +8, now ${p.opinion}.`, fx.dignitas(s, -5)); } },
      { label: 'Speak your mind, wittily.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 9))}: he laughs, and remembers you (his opinion +12, dignitas +5); otherwise a silence falls (his opinion −15)`, effect: (s) => {
        const p = reigningPrinceps(s)!;
        if (fx.roll(s, fx.checkChance(s, 'oratory', 9))) { addOpinion(p, 12); return fx.join(`He laughs, and remembers you. His opinion +12, now ${p.opinion}.`, fx.dignitas(s, 5)); }
        addOpinion(p, -15); return `A silence falls. His opinion −15, now ${p.opinion}.`;
      } },
      { label: 'Plead illness and stay home.', hint: () => 'His opinion −10', effect: (s) => { const p = reigningPrinceps(s)!; addOpinion(p, -10); return `His opinion −10, now ${p.opinion}.`; } },
    ],
  },
  // R613: he offers what the Career page would let the man take, and no more (engine/imperial.ts friendPost), or a place at his table
  court_post: {
    id: 'court_post', image: '🏛', title: (s) => `A Friend of ${reigningPrinceps(s)?.nomen === 'Iulius' || reigningPrinceps(s)?.nomen === 'Julius' || s.year >= -27 ? 'Caesar' : 'the Princeps'}`,
    text: (s) => `${courtAway(s) ? `A letter comes from ${shortName(reigningPrinceps(s)!)}, ${courtAway(s)}: he` : shortName(reigningPrinceps(s)!)} offers you a place among his council of friends${bestFor(s) ? `, and a post to go with it: ${courtGift.name(s, bestFor(s)!)}.` : `. There is no post in it. ${s.year >= 284 ? 'You will be asked to stand in a hall with the others, and may be asked what you think.' : 'You will be sent for when he wants to hear what somebody thinks, and it may be about a treaty, and it may be about a fish.'}`}`,
    weight: (s) => { const p = reigningPrinceps(s); return p && p.opinion > 35 && !s.flags.amicus && rankOf(s, player(s)) >= 3 && s.player.inRome && !s.player.command ? 3 : 0; }, cooldown: 36,
    valid: (s) => !!reigningPrinceps(s) && s.player.inRome && !s.player.command,
    options: [
      { label: 'Accept with gratitude.', hint: (s) => `Dignitas +30, influence +15; ${bestFor(s) ? `${courtGift.hint(s, bestFor(s)!)}; ` : ''}+5 in elections while he reigns; ${imperialNames(s) ? 'old senators' : 'old republicans'} sneer (${imperialNames(s) ? 'Traditionalists' : 'Optimates'} −5)`, effect: (s) => { s.flags.amicus = 1; s.sflags.amicusOf = s.princepsId!; const post = bestFor(s); return fx.join(fx.dignitas(s, 30), fx.influence(s, 15), fx.standing(s, 'optimates', -5), post ? courtGift.take(s, post) : ''); } },
      { label: 'Decline: you serve the Republic.', labelFn: (s) => (imperialNames(s) ? 'Decline: you serve the Senate, not the palace.' : 'Decline: you serve the Republic.'), hint: (s) => `His opinion −10; ${imperialNames(s) ? 'Traditionalists' : 'Optimates'} +8, dignitas +10`, effect: (s) => { addOpinion(reigningPrinceps(s)!, -10); return fx.join(fx.standing(s, 'optimates', 8), fx.dignitas(s, 10)); } },
    ],
  },
  court_suspicion: {
    id: 'court_suspicion', image: '👁', title: () => 'Watched',
    text: (s) => `Slaves you do not own linger by your door. Your letters arrive opened. ${shortName(reigningPrinceps(s)!)} suspects you.`,
    valid: (s) => !!reigningPrinceps(s),
    options: [
      { label: 'Retire to your villa and grow roses.', hint: () => 'His opinion +20; influence halved; stress −10', effect: (s) => { addOpinion(reigningPrinceps(s)!, 20); return fx.join('his opinion +20', fx.influence(s, -Math.round(s.player.influence / 2)), fx.stress(s, -10)); } },
      { label: 'Send him a lavish gift.', hint: () => '−50,000; his opinion +10', blocked: (s) => (s.player.money < 50_000 ? 'Not enough money' : null), effect: (s) => { addOpinion(reigningPrinceps(s)!, 10); return fx.join(fx.money(s, -50_000), 'his opinion +10'); } },
      { label: 'Let the plotters know you are listening.', hint: () => 'In two months or so somebody comes to you: leads to a conspiracy, and it can be betrayed', effect: (s) => { s.flags.coniCall = absMonth(s) + 2; return 'You say a careless thing to a careful man, and leave it there. For some weeks nothing happens at all.'; } },
    ],
  },
};

/** The post that goes with Caesar's friendship, asked of the career itself (engine/imperial.ts fills this in: it reads the throne from here). */
export const courtGift: { best: (s: GameState) => string | undefined; name: (s: GameState, id: string) => string; hint: (s: GameState, id: string) => string; take: (s: GameState, id: string) => string } = { best: () => undefined, name: () => '', hint: () => '', take: () => '' };
const bestFor = (s: GameState): string | undefined => courtGift.best(s);

export function plotChance(s: GameState): number {
  const allies = alliedFamilies(s).length;
  return clamp(0.25 + stat(player(s), 'intrigue') * 0.03 + allies * 0.03 - ((reigningPrinceps(s)?.opinion ?? 0) > 0 ? 0.1 : 0), 0.1, 0.75);
}
export function acclaimChance(s: GameState): number {
  return clamp(0.15 + (rankOf(s, player(s)) >= 4 ? 0.2 : 0) + s.player.popularity / 250 + Math.max(0, s.player.standing.optimates) / 400, 0.05, 0.8);
}

Object.assign(EVENTS, COURT_EVENTS);
sceneryReady(EVENTS);
