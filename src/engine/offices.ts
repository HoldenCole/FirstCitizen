import { ritesUnpaid } from './riteLaw';
import { exileNpc } from './courts';
import { strike } from './iraState';
// Duties of office: each magistracy has its own decisions, so holding office is something
// you play rather than a rank you wear.
import { arcAwaits } from './arcs';
import type { GameState, Person } from './types';
import { ACTIONS } from './actions';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt } from './rng';
import { factionName, imperialNames } from './factionNames';
import { graveMonth } from './curiaDay';
import { JURIES_FROM, lateCourt } from './bench';
import { addOpinion, addRelation, addStanding, fmtMoney, log, player, rankOf, shortName, gentes, wearsPurple } from './util';
import { makeDecreeMotion, openDebate } from './senate';
import { termsParams, termsWar } from './paxSenatus';
import { commandTitle, giveCommand, legionWord, legionsFor, provinceLabel, swapChance } from './military';
import { joinStaff } from './provinces';
import { npcGovernors } from './provstate';
import * as fx from './effects';
import { freeMen } from './historyLock';
import { HITCH_CHANCE, maybeHitch } from './games';

/** An equitable edict needs a learned praetor to be thought just rather than indecisive. */
const edictEquityOdds = (s: GameState) => fx.checkChance(s, 'learning', 10);

/** A fellow holder of the office the player held last year (or holds now). */
function colleagueOf(s: GameState, office: string): Person | undefined {
  return Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.offices.some((o) => o.office === office && o.year >= s.year - 1));
}

const holds = (s: GameState, o: string) => player(s).currentOffice === o;
const inRome = (s: GameState) => (s.player.inRome && !player(s).exiled ? null : 'You must be in Rome.');
// the quaestor's books: once a month, each hole harder to hide than the last, and none after a clerk has noticed
const skimsThisYear = (s: GameState): number => (s.flags.skimYear === s.year ? s.flags.skimN ?? 0 : 0);
const skimOdds = (s: GameState): number => clamp(fx.checkChance(s, 'intrigue', 8) - 0.1 * skimsThisYear(s), 0.05, 0.95);
const skimBlock = (s: GameState): string | null =>
  s.flags.skimSeen === s.year ? 'A clerk has noticed the last sum, and keeps the keys of the strongroom himself.'
    : s.flags.skimAt === s.stats.monthsPlayed ? 'You have already been at this month\'s books. They are made up once a month.' : null;
const onceAYear = (s: GameState, key: string) => (s.flags[`${key}_${s.year}`] ? 'Already done this year.' : null);
const markYear = (s: GameState, key: string) => {
  s.flags[`${key}_${s.year}`] = 1;
};


function exGovernors(s: GameState): Person[] {
  // a man of history is not condemned by the lot of a trial he never stood (engine/historyLock.ts)
  return freeMen(s, Object.values(s.people)).filter((p) => p.alive && !p.exiled && p.id !== s.playerId && p.gender === 'm' && !arcAwaits(s, p.hist) && p.offices.some((o) => (o.office === 'praetor' || o.office === 'consul') && s.year - o.year <= 8 && s.year - o.year >= 1));
}

export const CONSUL_DECREES: { id: string; title: (s: GameState) => string; ok: (s: GameState) => boolean; params: (s: GameState) => Record<string, string | number> }[] = [
  {
    id: 'raise_legions', ok: (s) => s.world.wars.length > 0 && s.world.treasury > 1_200_000,
    title: (s) => `Raise Legions for the War Against ${worstWar(s)?.name ?? 'the enemy'}`,
    params: (s) => ({ war: worstWar(s)?.id ?? '', effects: 'Treasury −1,200,000; military strength +12; the war goes better (+15).' }),
  },
  { id: 'buy_grain', ok: (s) => s.world.grain < 60 && s.world.treasury > 900_000, title: () => 'Buy Corn for the City', params: () => ({ effects: 'Treasury −900,000; grain +30; plebeian unrest −6.' }) },
  { id: 'colony', ok: (s) => s.world.treasury > 600_000, title: () => 'Found a Colony', params: () => ({ effects: 'Plebeian unrest −6; allies’ discontent −2; treasury −600,000.' }) },
  { id: 'games', ok: (s) => s.world.treasury > 300_000 && !graveMonth(s), title: (s) => (ritesUnpaid(s) ? 'Games for the Emperors\' Health' : 'Votive Games for Jupiter Optimus Maximus'), params: () => ({ effects: 'Treasury −300,000; plebeian unrest −4.' }) },
  // terms only from a foreign people whose war has reached its own end (engine/paxSenatus.ts: never Hannibal, whose war
  // history won; not Sertorius or the slaves), the worst such war first
  {
    id: 'peace', ok: (s) => !!termsWar(s, true),
    title: (s) => `Accept Terms from ${termsWar(s, true)?.name ?? 'the enemy'}`,
    params: (s) => { const w = termsWar(s, true); return w ? termsParams(s, w) : { war: '', effects: 'Ends the war.' }; },
  },
  { id: 'scu', ok: (s) => s.world.plebUnrest > 60, title: () => 'Senatus Consultum Ultimum', params: () => ({ effects: 'Martial law: stability +6, plebeian unrest −12, popular power −10. The Populares will never forgive it.' }) },
];

function worstWar(s: GameState) {
  return [...s.world.wars].sort((a, b) => a.progress - b.progress)[0];
}

ACTIONS.push(
  // ——— Aedile ———
  {
    id: 'aedile_games', name: 'Give Your Games as Aedile', category: 'office',
    desc: 'The aedile’s great test: the people will judge your games, and vote accordingly for years. The state gives a pittance; the rest comes from your purse.',
    visible: (s) => holds(s, 'aedile'), blocked: (s) => inRome(s) ?? onceAYear(s, 'ludi'),
    gain: () => `${Math.round(HITCH_CHANCE.ludi * 100)}% something goes wrong (a flaw in the rite, or the beasts do not come), and you must decide what to do.`,
    arg: {
      kind: 'amount', label: 'How lavish will your games be?',
      options: (s) => [
        { v: 30_000, l: s.year < -185 ? 'Respectable: chariot races and two days of plays' : 'Respectable: chariot races and a few beast hunts' },
        { v: 120_000, l: s.year < -185 ? 'Splendid: boxers from Etruria, a week of plays, a week of races' : 'Splendid: panthers from Africa, Greek actors, a week of races' },
        { v: 400_000, l: s.year < -185 ? 'Unforgettable: ten days of races, and oil and wine for every ward' : 'Unforgettable: gladiators by the hundred, the Forum roofed with awnings' },
      ].map((o) => ({ value: String(o.v), label: `${o.l} — ${fmtMoney(o.v)} denarii`, disabled: s.player.money < o.v ? 'Not enough money' : undefined })),
    },
    run: (s, amt) => {
      const v = Number(amt);
      markYear(s, 'ludi');
      const k = Math.sqrt(v / 30_000);
      const fresh = s.flags.gamesYear === undefined || s.year - s.flags.gamesYear > 6;
      s.flags.gamesScale = fresh ? Math.round(3 * k) : Math.max(s.flags.gamesScale ?? 0, Math.round(3 * k));
      s.flags.gamesYear = s.year;
      s.world.plebUnrest = clamp(s.world.plebUnrest - 2 * k, 0, 100);
      maybeHitch(s, 'ludi', v);
      return `${fx.money(s, -v)}. ${v >= 400_000 ? 'Rome has never seen the like.' : v >= 120_000 ? 'The crowds will talk of nothing else for a month.' : 'Decent games. Nobody complains.'} ${fx.join(fx.popularity(s, Math.round(5 * k)), fx.dignitas(s, Math.round(4 * k)))}. The people will remember at the polls (election score +${Math.round(Math.min(10, 3 * k))} for six years).`;
    },
  },
  {
    id: 'aedile_works', name: 'Care of the City', category: 'office',
    desc: 'Repair the streets, clear the sewers, fine the usurers and the grazers of public land. Unrest −1.5, dignitas +2, popularity +2, stress +3; the fines bring the treasury 20,000 to 80,000 denarii.',
    visible: (s) => holds(s, 'aedile'), blocked: inRome,
    run: (s) => {
      s.world.plebUnrest = clamp(s.world.plebUnrest - 1.5, 0, 100);
      const fines = randInt(s, 2, 8) * 1000;
      s.world.treasury += fines * 10;
      return `The city is a little cleaner and the fines go to the treasury, ${fmtMoney(fines * 10)} denarii of them. ${fx.join(fx.dignitas(s, 2), fx.popularity(s, 2), fx.stress(s, 3))}`;
    },
  },
  // ——— Quaestor ———
  {
    id: 'quaestor_skim', name: 'Skim the Accounts', category: 'office',
    desc: 'Who will notice a few thousand denarii in the treasury’s books? Possibly the next quaestor. The books are made up once a month, and every hole you leave in them makes the next harder to hide (−10% each time in your year of office). If a clerk notices, you are shut out for the rest of it.',
    visible: (s) => holds(s, 'quaestor'), blocked: (s) => inRome(s) ?? (s.sflags.quaestorPost && s.sflags.quaestorPost !== 'urbanus' ? 'Only the urban quaestor keeps the treasury’s books.' : skimBlock(s)),
    odds: skimOdds,
    run: (s) => {
      const take = randInt(s, 8, 30) * 1000;
      const p = skimOdds(s);
      s.flags.skimN = skimsThisYear(s) + 1;
      s.flags.skimYear = s.year;
      s.flags.skimAt = s.stats.monthsPlayed;
      if (fx.roll(s, p)) {
        s.player.repetundaeRisk += 6;
        return `The figures balance, more or less. ${fx.money(s, take)}.`;
      }
      s.player.repetundaeRisk += 20;
      s.flags.skimSeen = s.year;
      return `${fx.money(s, take)}, but a clerk has noticed. Your enemies will hear of it (prosecution risk +20), and he keeps the keys of the strongroom himself for the rest of your year.`;
    },
  },
  {
    id: 'quaestor_grain', name: 'Hasten the Grain Ships', category: 'office',
    desc: 'As quaestor at Ostia you see the grain of Sicily and Africa into Rome’s granaries. Bully the shippers, inspect the scales.',
    visible: (s) => holds(s, 'quaestor') && s.sflags.quaestorPost === 'ostiensis',
    blocked: (s) => (s.flags.grainMonth === s.stats.monthsPlayed ? 'Once a month.' : null),
    odds: (s) => fx.checkChance(s, 'stewardship', 7),
    gain: () => 'Stewardship check: Rome\'s grain +4, popularity +2; failure: nothing',
    run: (s) => {
      s.flags.grainMonth = s.stats.monthsPlayed;
      if (fx.roll(s, fx.checkChance(s, 'stewardship', 7))) {
        s.world.grain = clamp(s.world.grain + 4, 0, 100);
        return fx.join('The convoys come in on time', 'grain +4', fx.popularity(s, 2));
      }
      return 'Storms, sharp shippers and short measures. Nothing you do helps this month.';
    },
  },
  // ——— Praetor ———
  {
    id: 'praetor_edict', name: 'Issue the Praetor’s Edict', category: 'office',
    desc: 'Each praetor publishes the rules by which he will judge. Debt is the great question: whom will your edict protect?',
    // Hadrian had Salvius Julianus write the edict down once for all, and no praetor after him wrote his own (R613: about AD 131)
    visible: (s) => holds(s, 'praetor') && !(imperialNames(s) && s.year > 131), blocked: (s) => inRome(s) ?? onceAYear(s, 'edict'),
    arg: {
      kind: 'route', label: 'Your edict on debts',
      options: (s) => [
        { value: 'creditors', label: 'Strict: contracts are sacred, debtors pay in full', detail: 'Optimates and Silent Benches +; Populares −; grateful lenders send gifts' },
        { value: 'debtors', label: 'Merciful: interest capped, no seizure of the debtor’s person', detail: 'Populares and the plebs +; Optimates −; unrest falls' },
        { value: 'equity', label: 'Equitable: judge each case on its merits', detail: `Learning check, ${Math.round(edictEquityOdds(s) * 100)}%: dignitas +8 and influence +4 for a reputation for justice; otherwise dignitas −2 for dithering` },
      ],
    },
    run: (s, choice) => {
      markYear(s, 'edict');
      if (choice === 'creditors') return fx.join(fx.standing(s, 'optimates', 5), fx.standing(s, 'moderates', 6), fx.standing(s, 'populares', -6), fx.money(s, 15_000), fx.popularity(s, -3));
      if (choice === 'debtors') {
        s.world.plebUnrest = clamp(s.world.plebUnrest - 4, 0, 100);
        return fx.join(fx.standing(s, 'populares', 8), fx.standing(s, 'optimates', -6), fx.popularity(s, 6));
      }
      if (fx.roll(s, edictEquityOdds(s))) return `Jurists will cite your edict for a century. ${fx.join(fx.dignitas(s, 8), fx.influence(s, 4))}`;
      return `Everyone finds something to dislike. ${fx.dignitas(s, -2)}`;
    },
  },
  {
    id: 'praetor_quaestio', name: 'Preside over the Extortion Court', category: 'office',
    desc: 'A former governor stands accused by his provincials. The verdict is in your hands — and so, perhaps, is his purse.',
    // there was no standing court for it before 149 BC: the Senate had the praetor give the provincials a board of recoverers (Livy 43.2)
    nameNow: (s) => (s.year < JURIES_FROM ? 'Give the Provincials Recoverers' : 'Preside over the Extortion Court'),
    descNow: (s) => (s.year < JURIES_FROM ? 'A province has complained to the Senate of its governor, and the Senate tells you to name senators to hear the case and recover what he took. You choose them, and you preside. So the verdict is in your hands, and so, perhaps, is his purse.' : 'A former governor stands accused by his provincials. The verdict is in your hands — and so, perhaps, is his purse.'),
    visible: (s) => holds(s, 'praetor') && !lateCourt(s),
    // a governor is accused when the provincials have gathered their case: one every few months, not one a month
    blocked: (s) => inRome(s) ?? (s.stats.monthsPlayed - (s.flags.quaestioAt ?? -99) < 3 ? 'The next case is not ready: the provincials need months to gather witnesses (one every three months).' : exGovernors(s).length ? null : 'No governor stands accused at present.'),
    run: (s) => {
      s.flags.quaestioAt = s.stats.monthsPlayed;
      const d = pick(s, exGovernors(s));
      s.pending.push({ eventId: 'praetor_trial', ctx: { def: d.id, bribe: randInt(s, 3, 9) * 10_000 } });
      return `The case of the provincials against ${shortName(d)} comes before your tribunal.`;
    },
  },
  // ——— Consul ———
  {
    id: 'consul_agenda', name: 'Set the Senate’s Agenda', category: 'office',
    desc: 'The presiding consul decides what the Senate debates. Put a decree before the House.',
    // from Diocletian the prefect of the City calls the House, and it votes on no state affairs (engine/senate.ts)
    visible: (s) => holds(s, 'consul') && !(imperialNames(s) && s.year > 283), blocked: (s) => inRome(s) ?? (s.senate.motion ? 'A motion is already before the House this month.' : null),
    arg: {
      kind: 'law', label: 'Which decree will you put to the House?',
      options: (s) => CONSUL_DECREES.map((d) => ({ value: d.id, label: d.title(s), detail: String(d.params(s).effects), disabled: d.ok(s) ? undefined : 'Circumstances do not call for it.' })),
    },
    run: (s, id) => {
      const d = CONSUL_DECREES.find((x) => x.id === id)!;
      const m = makeDecreeMotion(s, d.id, player(s), d.params(s), d.title(s));
      m.support[player(s).faction] = clamp(m.support[player(s).faction] + 0.06, 0, 1);
      s.senate.motion = m;
      openDebate(s, m);
      m.playerStance = 'for';
      return `You lay "${m.title}" before the Senate. The vote is taken at the end of the month — speak and lobby on the Senate page.`;
    },
  },
  {
    id: 'consul_levy', name: 'Hold a Levy', category: 'office',
    desc: 'Summon the citizens of military age to the Capitol and enrol new legions. Necessary in war, hated in peace.',
    // the legions are Caesar's under the emperors: no consul raises them (Dio 53.17)
    visible: (s) => holds(s, 'consul') && !imperialNames(s), blocked: (s) => inRome(s) ?? onceAYear(s, 'levy'),
    run: (s) => {
      markYear(s, 'levy');
      s.world.militaryStrength = clamp(s.world.militaryStrength + 8, 0, 100);
      const war = s.world.wars.length > 0;
      s.world.plebUnrest = clamp(s.world.plebUnrest + (war ? 1 : 4), 0, 100);
      return `Four new legions take the oath. Military strength +8. ${war ? fx.join(fx.dignitas(s, 4), fx.standing(s, 'optimates', 3)) : fx.join(fx.popularity(s, -6), fx.standing(s, 'populares', -4))}`;
    },
  },
  // ——— Censor ———
  {
    id: 'censor_lectio', name: 'Revise the Senate Roll', category: 'office',
    desc: 'The censors may strike a man from the Senate for disgrace: debts, luxury, cowardice — or for being your enemy.',
    visible: (s) => holds(s, 'censor'), blocked: (s) => inRome(s) ?? ((s.flags.lectioCount ?? 0) >= 3 && (s.flags.lectioYear ?? -9999) >= s.year - 1 ? 'You have already purged three senators.' : null),
    arg: {
      kind: 'person', label: 'Whose name will you strike?',
      options: (s) => Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && p.id !== s.playerId && p.gender === 'm' && rankOf(s, p) <= 3)
        .sort((a, b) => a.opinion - b.opinion).slice(0, 25)
        .map((p) => ({ value: p.id, label: shortName(p), detail: `${factionName(s, p.faction)} · opinion of you ${p.opinion}${s.sflags.nemesis === p.familyId ? ' · YOUR FEUD' : ''}${p.traits.includes('greedy') ? ' · notoriously greedy' : ''}` })),
    },
    run: (s, pid) => {
      const p = s.people[pid!];
      if ((s.flags.lectioYear ?? -9999) < s.year - 1) s.flags.lectioCount = 0;
      s.flags.lectioCount = (s.flags.lectioCount ?? 0) + 1;
      s.flags.lectioYear = s.year;
      p.senator = false;
      p.dignitas = Math.round(p.dignitas * 0.5);
      addOpinion(p, -60);
      addRelation(s, p.familyId, -30);
      const just = p.traits.includes('greedy') || p.traits.includes('drunkard') || p.opinion > -10;
      addStanding(s, p.faction, -6);
      return `You place the censor’s mark against the name of ${shortName(p)}. He is no longer a senator. ${just ? fx.dignitas(s, 6) : `Everyone knows it was personal. ${fx.dignitas(s, -2)}`}`;
    },
  },
  {
    id: 'censor_contracts', name: 'Let the Public Contracts', category: 'office',
    desc: 'Taxes, mines, roads and temples are auctioned to the companies of publicani for five years. Strict terms fill the treasury; generous ones fill pockets.',
    visible: (s) => holds(s, 'censor'), blocked: (s) => inRome(s) ?? (s.flags.contractsLet === s.year || s.flags.contractsLet === s.year - 1 ? 'The contracts are let for this lustrum.' : null),
    arg: {
      kind: 'route', label: 'Terms for the publicani',
      options: () => [
        { value: 'strict', label: 'Strict terms: the state takes its full share', detail: 'Treasury +2,000,000; the equites and Silent Benches resent you' },
        { value: 'generous', label: 'Generous terms, and a quiet share for yourself', detail: '+60,000 denarii; Silent Benches +8; corruption rises; prosecution risk' },
      ],
    },
    run: (s, c) => {
      s.flags.contractsLet = s.year;
      if (c === 'strict') {
        s.world.treasury += 2_000_000;
        return `The publicani howl, but sign. ${fx.join(fx.standing(s, 'moderates', -8), fx.dignitas(s, 6))}`;
      }
      s.world.corruption = clamp(s.world.corruption + 3, 0, 100);
      s.player.bribeRisk += 12;
      return fx.join(fx.money(s, 60_000), fx.standing(s, 'moderates', 8));
    },
  },
  {
    id: 'censor_princeps', name: 'Name the Princeps Senatus', category: 'office',
    desc: 'The censors choose the senator who speaks first in every debate — the highest honour of the Republic.',
    visible: (s) => holds(s, 'censor'), blocked: (s) => inRome(s) ?? (s.flags.psNamedBy === s.year || s.flags.psNamedBy === s.year - 1 ? 'You have already named the Princeps Senatus.' : null),
    arg: {
      kind: 'person', label: 'Whom will you name first man of the Senate?',
      options: (s) => Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && p.gender === 'm' && !wearsPurple(s, p) && (p.offices.some((o) => o.office === 'consul' || o.office === 'censor')))
        .sort((a, b) => b.dignitas - a.dignitas).slice(0, 15)
        .map((p) => ({ value: p.id, label: p.id === s.playerId ? `${shortName(p)} (yourself!)` : shortName(p), detail: `${factionName(s, p.faction)} · dignitas ${p.dignitas}${p.id !== s.playerId ? ` · opinion ${p.opinion}` : ''}` })),
    },
    run: (s, pid) => {
      const p = s.people[pid!];
      s.flags.psNamedBy = s.year;
      s.senate.princepsSenatus = p.id;
      if (p.id === s.playerId) {
        s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(p)} was named Princeps Senatus.`);
        return `You name yourself. Your colleague raises an eyebrow but does not object. ${fx.join(fx.dignitas(s, 30), fx.influence(s, 10))}`;
      }
      addOpinion(p, 35);
      addRelation(s, p.familyId, 15);
      log(s, `You name ${shortName(p)} Princeps Senatus.`, 'politics');
      return `${shortName(p)} will remember this honour all his life, and so will his house. ${fx.dignitas(s, 4)}`;
    },
  },
);

// ————————————————— Lots: quaestorian posts and provinces —————————————————
const Q_POSTS: Record<string, { name: string; desc: string }> = {
  urbanus: { name: 'Urban quaestor', desc: 'Keeper of the treasury in the Temple of Saturn: the public accounts pass through your hands.' },
  ostiensis: { name: 'Quaestor at Ostia', desc: 'Guardian of the grain supply. If Rome eats, the people will remember who fed them.' },
  militaris: { name: 'Quaestor to a consul', desc: 'Paymaster of a consular army: you learn war at a general’s side and share his glory.' },
  provincialis: { name: 'Quaestor of a province', desc: 'Keeper of a governor’s accounts abroad: help him plunder, or keep honest books — and copies.' },
};

/** What the same lots were called, and were worth, once there was an emperor: his own quaestor read his letters to the Senate
 *  (Tacitus, Annals 16.27; Digest 1.13.1); the treasury went to prefects for good in AD 56 (Annals 13.29), and Ostia and the
 *  other Italian posts were abolished in 44 (Dio 60.24). From Diocletian on no province had a quaestor. */
export function quaestorLot(s: GameState, post: string): { name: string; desc: string } {
  if (s.year < -27) return Q_POSTS[post];
  if (post === 'militaris') return s.year < 285
    ? { name: 'Quaestor to Caesar', desc: 'When the emperor writes to the Senate, it is you who stand up and read it. You are not asked what you think of it.' }
    : { name: 'Quaestor on the emperor\'s list', desc: 'Your name came down from the palace. You read his letters to the Senate when there are any, and you pay for the December games yourself.' };
  if (post === 'urbanus' && !(s.year >= 44 && s.year < 56)) return { name: 'Quaestor of the city', desc: 'The treasury is in other hands now. You keep the decrees of the Senate, and see that every copy says the same.' };
  return Q_POSTS[post];
}
export const quaestorLotsNow = (s: GameState): string[] => Object.keys(Q_POSTS).filter((p) => !(p === 'ostiensis' && s.year >= 44) && !(p === 'provincialis' && s.year >= 285));
/** Called when the player takes up the quaestorship. */
export function quaestorLots(s: GameState): void {
  // a man elected in his absence, already at the head of an army or on a governor's staff, draws no other lot
  if (s.player.command) { log(s, 'You are quaestor in your absence. Your command stands in the place of a lot, and you keep your army.', 'politics'); return; }
  if (s.player.staffPost) { s.sflags.quaestorPost = 'provincialis'; log(s, 'You are quaestor in your absence. You draw no lot, and keep the accounts of the governor you are already serving.', 'politics'); return; }
  const posts = quaestorLotsNow(s);
  const drawn = pick(s, posts);
  const alt = pick(s, posts.filter((p) => p !== drawn));
  s.pending.push({ eventId: 'quaestor_lots', ctx: { drawn, alt } });
}

/** Under the emperors only the Senate's provinces had a quaestor. The emperor's had his own procurators, Egypt a knight whom no
 *  senator might visit, and from Diocletian no province had one. */
const SENATES = new Set(['sicilia', 'asia', 'africa', 'macedonia', 'hispania_ulterior', 'gallia_transalpina']);
export const hasQuaestor = (s: GameState, prov: string): boolean => s.year < -27 || (s.year < 285 && SENATES.has(prov));

function takePost(s: GameState, post: string): string {
  if (post === 'provincialis') {
    const govs = Object.entries(npcGovernors(s)).filter(([prov]) => hasQuaestor(s, prov));
    if (govs.length) {
      const [prov, gov] = pick(s, govs);
      s.sflags.quaestorPost = post;
      return fx.join(`You are ${Q_POSTS[post].name}.`, joinStaff(s, gov, prov, 'quaestor'));
    }
    post = 'urbanus';
  }
  s.sflags.quaestorPost = post;
  if (post === 'militaris') return fx.join(`You are ${quaestorLot(s, post).name}.`, fx.improve(s, s.year < -27 ? 'martial' : 'oratory'), fx.dignitas(s, 8));
  if (post === 'ostiensis') return `You are ${Q_POSTS[post].name}. (New duty: Hasten the Grain Ships)`;
  return fx.join(`You are ${quaestorLot(s, post).name}.`, fx.influence(s, 5), s.year < -27 ? '(The accounts are yours to keep — or to skim.)' : '');
}

const OFFICE_EVENTS: Record<string, EventDef> = {
  quaestor_lots: {
    id: 'quaestor_lots', image: '🎲', title: () => 'The Lot of the Quaestors',
    text: (s, c) => `The new quaestors draw lots for their duties. Yours: ${quaestorLot(s, String(c.drawn)).name} — ${quaestorLot(s, String(c.drawn)).desc}\n\nA colleague drew ${quaestorLot(s, String(c.alt)).name}: ${quaestorLot(s, String(c.alt)).desc}`,
    options: [
      { label: 'Accept the lot.', hint: (s, c) => { const p = String(c.drawn); return `${quaestorLot(s, p).name}: ${p === 'militaris' ? `${s.year < -27 ? 'martial' : 'oratory'} +1, dignitas +8` : p === 'ostiensis' ? 'a new duty, Hasten the Grain Ships' : p === 'provincialis' ? 'you join a governor\'s staff abroad (the city treasury if none needs you)' : 'influence +5'}`; }, effect: (s, c) => takePost(s, String(c.drawn)) },
      {
        label: 'Arrange a swap with your colleague.', hint: (s, c) => `For ${quaestorLot(s, String(c.alt)).name}: intrigue check ${Math.round(swapChance(s) * 100)}%; you will owe him a favour; otherwise you keep the lot you drew`,
        effect: (s, c) => {
          if (fx.roll(s, swapChance(s))) {
            const col = colleagueOf(s, 'quaestor');
            if (col) s.player.favours.push({ personId: col.id, dir: 'owed', year: s.year, reason: 'swapped quaestorian posts with you' });
            return fx.join('Lots, like everything in Rome, can be renegotiated.', takePost(s, String(c.alt)));
          }
          return fx.join('Your colleague will not trade.', takePost(s, String(c.drawn)));
        },
      },
    ],
  },
  province_lots: {
    id: 'province_lots', image: '🎲', title: () => 'The Allotment of Provinces',
    text: (s, c) => `Your year of office is over; the provinces are drawn by lot. The urn gives you ${provinceLabel(s, String(c.drawn))}.${c.alt ? `\n\nA colleague drew ${provinceLabel(s, String(c.alt))}.` : ''}\n\nSome men refuse a province altogether, preferring to stay at the centre of affairs in Rome.`,
    options: [
      { label: 'Accept the lot.', hint: (s, c) => `Govern ${provinceLabel(s, String(c.drawn))} as ${commandTitle(s, c.rank === 'consul' ? 'consul' : 'praetor', String(c.drawn))} with ${legionWord(legionsFor(s, String(c.drawn), c.rank === 'consul' ? 4 : 2))}; you leave Rome`, effect: (s, c) => giveCommand(s, c.rank === 'consul' ? 'consul' : 'praetor', String(c.drawn)) },
      {
        label: 'Arrange a swap with your colleague.', hint: (s, c) => (c.alt ? `For ${provinceLabel(s, String(c.alt))}: intrigue check ${Math.round(swapChance(s) * 100)}%; you will owe him a favour; otherwise you keep the lot you drew` : 'No other province to trade for'),
        blocked: (_s, c) => (c.alt ? null : 'No other province is available.'),
        effect: (s, c) => {
          const rank = c.rank === 'consul' ? 'consul' : 'praetor';
          if (fx.roll(s, swapChance(s))) {
            const col = colleagueOf(s, rank);
            if (col) s.player.favours.push({ personId: col.id, dir: 'owed', year: s.year, reason: 'swapped provinces with you' });
            return fx.join('The swap is arranged.', giveCommand(s, rank, String(c.alt)));
          }
          return fx.join('Your colleague will not trade.', giveCommand(s, rank, String(c.drawn)));
        },
      },
      { label: 'Decline a province and stay in Rome.', hint: () => 'Influence +10, dignitas −10: no command, no army', effect: (s) => fx.join('You stay in the city, at the heart of affairs.', fx.influence(s, 10), fx.dignitas(s, -10)) },
    ],
  },
  praetor_trial: {
    id: 'praetor_trial', image: '⚖', title: (s, c) => `The Case Against ${shortName(s.people[String(c.def)])}`,
    valid: (s, c) => !!s.people[String(c.def)]?.alive && holds(s, 'praetor'),
    text: (s, c) => {
      const d = s.people[String(c.def)];
      return `Envoys from the province weep in your court as they describe what ${shortName(d)} did to them: temples stripped, daughters taken, whole towns taxed into slavery. The evidence is strong.\n\nThat evening, a freedman of the ${gentes(s.families[d.familyId].nomen)} calls at your house with a chest of ${fmtMoney(Number(c.bribe))} denarii "for the expenses of your office". The jury will follow your lead.`;
    },
    options: [
      { label: 'Convict him. Rome’s good name matters more.', hint: () => 'He is exiled; his house −25, his opinion −50; dignitas +8, Populares +4, popularity +3; allied discontent −3, corruption −2', effect: (s, c) => {
        const d = s.people[String(c.def)];
        strike(s, d, 'exiled');
        exileNpc(s, d);
        addRelation(s, d.familyId, -25);
        addOpinion(d, -50);
        s.world.alliesDiscontent = clamp(s.world.alliesDiscontent - 3, 0, 100);
        s.world.corruption = clamp(s.world.corruption - 2, 0, 100);
        log(s, `${shortName(d)} is convicted of extortion and goes into exile.`, 'politics');
        return `Guilty. ${shortName(d)} leaves for Massilia that night. ${fx.join(fx.dignitas(s, 8), fx.standing(s, 'populares', 4), fx.popularity(s, 3))}`;
      } },
      { label: 'Take the chest and steer the jury to acquit.', hint: (s, c) => `+${fmtMoney(Number(c.bribe))} denarii, dignitas −3; the house of the accused grateful (+15, his opinion +30, and he owes you a favour); bribery exposure +${15 + 10 * (s.flags.quaestioBribes ?? 0)}${s.flags.quaestioBribes ? `, extortion exposure +${10 * s.flags.quaestioBribes}` : ''} (each chest you take is talked of more): a charge will wait for you when your year ends`, effect: (s, c) => {
        const d = s.people[String(c.def)];
        strike(s, d, 'raised');
        addRelation(s, d.familyId, 15);
        addOpinion(d, 30);
        // the provincials go home and tell everyone: every bought verdict is louder than the last
        s.player.bribeRisk += 15 + 10 * (s.flags.quaestioBribes ?? 0);
        s.player.repetundaeRisk = (s.player.repetundaeRisk ?? 0) + 10 * (s.flags.quaestioBribes ?? 0);
        s.flags.quaestioBribes = (s.flags.quaestioBribes ?? 0) + 1;
        s.world.corruption = clamp(s.world.corruption + 1, 0, 100);
        if (!s.player.favours.some((f) => f.personId === d.id)) s.player.favours.push({ personId: d.id, dir: 'due', year: s.year, reason: 'you saved him in the extortion court' });
        return `Acquitted, by a narrow vote. The provincials curse you in Greek on the steps. ${fx.join(fx.money(s, Number(c.bribe)), fx.dignitas(s, -3))}`;
      } },
      { label: 'Let the jury decide on the evidence.', hint: () => '60% the jury convicts and he goes into exile (dignitas +3, his house −8); otherwise dignitas +1', effect: (s, c) => {
        const d = s.people[String(c.def)];
        if (chance(s, 0.6)) {
          exileNpc(s, d);
          addRelation(s, d.familyId, -8);
          return `The jury convicts. ${shortName(d)} goes into exile. Nobody blames you. ${fx.dignitas(s, 3)}`;
        }
        return `The jury acquits. Senators look after their own. ${fx.dignitas(s, 1)}`;
      } },
    ],
  },
};

Object.assign(EVENTS, OFFICE_EVENTS);
