// The Princeps' court as people. Five figures stand around the throne, each with an agenda: the freedman who
// keeps your accounts (a Narcissus, a Pallas), the prefect of the Guard, your wife, your heir, and the Stoic who
// speaks for the old Senate. Each month one may petition you. Granting raises his power and offends his rival at
// court; a courtier whose power passes 80 makes a move of his own.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, age, log, player, shortName, wearsPurple } from './util';
import { inRomeNow, stateEnemy } from './presence';
import { currentHeir, killPerson } from './family';
import * as fx from './effects';
import { pietas } from './religion';
import { isWard } from './childState';
import { christianStatus } from './faithState';

export type CourtRole = 'freedman' | 'prefect' | 'wife' | 'heir' | 'stoic';
export const ROLES: CourtRole[] = ['freedman', 'prefect', 'wife', 'heir', 'stoic'];
export const ROLE_NAME: Record<CourtRole, string> = { freedman: 'Freedman secretary', prefect: 'Praetorian prefect', wife: 'Your wife', heir: 'Your heir', stoic: 'Voice of the Senate' };
/** Who resents whom: what one gains, the other loses. */
export const RIVAL_OF: Record<CourtRole, CourtRole> = { freedman: 'stoic', stoic: 'freedman', prefect: 'freedman', wife: 'heir', heir: 'wife' };
const FREEDMEN = ['Narcissus', 'Pallas', 'Callistus', 'Polybius', 'Epaphroditus', 'Helius', 'Cleander', 'Parthenius'];

const isPrinceps = (s: GameState) => imperialNames(s) && s.princepsId === s.playerId && !s.gameOver;
export const power = (s: GameState, r: CourtRole): number => s.flags[`cp_${r}`] ?? 40;
const addPower = (s: GameState, r: CourtRole, d: number) => { s.flags[`cp_${r}`] = clamp(power(s, r) + d, 0, 100); };
/** Your heir as a man at court: a boy at his lessons asks for no command and argues no case. */
const HEIR_AT_COURT = 17;
const live = (s: GameState, id?: string): Person | undefined => (id && s.people[id]?.alive ? s.people[id] : undefined);

/** The person in a court role, if there is one. The freedman is a name, not a person. */
export function courtier(s: GameState, r: CourtRole): Person | undefined {
  const pc = player(s);
  if (r === 'prefect') return live(s, s.sflags.prefect);
  if (r === 'wife') { const w = live(s, pc.spouseId); return w?.gender === 'f' ? w : undefined; }
  if (r === 'heir') { const h = currentHeir(s); return h && h.id !== pc.id && age(s, h) >= HEIR_AT_COURT ? h : undefined; }
  if (r === 'stoic') return live(s, s.sflags.courtStoic);
  return undefined;
}
export const freedmanName = (s: GameState) => s.sflags.courtFreedman ?? 'your freedman';
export const courtierName = (s: GameState, r: CourtRole) => (r === 'freedman' ? freedmanName(s) : courtier(s, r) ? shortName(courtier(s, r)!) : '—');
export const presentRoles = (s: GameState): CourtRole[] => ROLES.filter((r) => r === 'freedman' || !!courtier(s, r));

/** Monthly while you are Princeps: fill the court, let power settle, and bring petitions and moves. */
export function courtiersMonthly(s: GameState): void {
  if (!isPrinceps(s) || isWard(s)) return; // a boy has a regent, and no court of his own yet (puerAugustus.ts)
  if (!s.sflags.courtFreedman) s.sflags.courtFreedman = pick(s, FREEDMEN);
  // a man who has worn the purple, or has gone away for good, is nobody's voice of the Senate
  const speaks = live(s, s.sflags.courtStoic);
  if (!speaks || wearsPurple(s, speaks) || speaks.exiled) {
    const st = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && age(s, p) >= 40 && !wearsPurple(s, p) && inRomeNow(s, p) && !stateEnemy(s, p))
      .sort((a, b) => b.dignitas - a.dignitas)[0];
    if (st) s.sflags.courtStoic = st.id; else delete s.sflags.courtStoic;
  }
  for (const r of ROLES) s.flags[`cp_${r}`] = power(s, r) + (40 - power(s, r)) * 0.02; // influence ebbs without favour
  if (s.flags.badAqueduct === 1 && chance(s, 1 / 12)) {
    s.flags.badAqueduct = 0;
    log(s, fx.join('The new aqueduct cracks, and a street in the Subura floods. The freedman’s contractor has left Rome', fx.popularity(s, -6)), 'politics');
  }
  if (s.pending.some((e) => e.eventId.startsWith('ct_'))) return;
  const roles = presentRoles(s);
  const strong = roles.find((r) => power(s, r) >= 80);
  if (strong && s.stats.monthsPlayed - (s.flags.ctMoveAt ?? -99) >= 24 && chance(s, 0.06)) {
    s.flags.ctMoveAt = s.stats.monthsPlayed;
    s.flags[`cp_${strong}`] = Math.min(power(s, strong), 60); // having made his move, he must build his power again
    s.pending.push({ eventId: `ct_move_${strong}`, ctx: { role: strong } });
    return;
  }
  if (s.month % 3 === 0 && s.stats.monthsPlayed - (s.flags.ctIssueAt ?? -99) >= ISSUE_GAP && chance(s, 0.35)) {
    const issues = ISSUES.filter((x) => roles.includes(x.a) && roles.includes(x.b) && (!x.can || x.can(s)) && !(s.sflags.lastIssues ?? '').split(',').includes(x.id));
    if (issues.length) {
      const x = pick(s, issues);
      s.sflags.lastIssues = [x.id, ...(s.sflags.lastIssues ?? '').split(',').filter(Boolean)].slice(0, 4).join(',');
      const k = `issueTold_${x.id}`; // each matter's news comes round in turn (no dice)
      const v = s.flags[k] ?? 0;
      s.flags[k] = v + 1; s.flags.ctIssueAt = s.stats.monthsPlayed;
      s.pending.push({ eventId: 'ct_consilium', ctx: { issue: x.id, v, o: v + (s.flags.ctIssueN ?? 0) } });
      s.flags.ctIssueN = (s.flags.ctIssueN ?? 0) + 1; return;
    }
  }
  // a petition sets one courtier against another: both must be at court (no petition from the heir with no wife to lose by it)
  const paired = roles.filter((r) => roles.includes(RIVAL_OF[r]));
  // a petition every nine months at most, and never one you have heard among the last four
  const seen = (s.sflags.ctPetSeen ?? '').split(',').filter(Boolean);
  const asks = paired.flatMap((r) => PETITIONS[r].filter((p) => !seen.includes(`${r}.${p.id}`)).map((p) => ({ r, p })));
  if (asks.length && s.stats.monthsPlayed - (s.flags.ctPetAt ?? -99) >= 9 && chance(s, 0.2)) {
    const { r, p } = pick(s, asks);
    s.flags.ctPetAt = s.stats.monthsPlayed;
    s.sflags.ctPetSeen = [`${r}.${p.id}`, ...seen].slice(0, 4).join(',');
    s.pending.push({ eventId: 'ct_petition', ctx: { role: r, kind: p.id } });
  }
}

interface Petition { id: string; ask: string; grant: (s: GameState) => string; grantHint: string }
const sf = (s: GameState, d: number) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + d, 0, 100); return `Senate's favour ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };
const ll = (s: GameState, d: number) => { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + d, 0, 100); return `legions' loyalty ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };

export const PETITIONS: Record<CourtRole, Petition[]> = {
  freedman: [
    { id: 'sell_post', ask: 'leave to sell the governorship of a quiet province to the highest bidder, with a share for the treasury of your house', grantHint: '+50,000 denarii; Senate\'s favour −4',
      grant: (s) => fx.join(fx.money(s, 50_000), sf(s, -4)) },
    { id: 'audit', ask: 'leave to audit the tax returns of the senators\' great estates, which pay less than their own tenants do', grantHint: '+30,000 denarii; Senate\'s favour −3; Stoic −8',
      grant: (s) => { const st = courtier(s, 'stoic'); if (st) addOpinion(st, -8, 'Your freedman audited his friends'); return fx.join(fx.money(s, 30_000), sf(s, -3)); } },
    { id: 'statue', ask: 'leave to raise a bronze statue of himself in the Forum, "at his own expense", with the insignia of a praetor', grantHint: 'Senate\'s favour −3; popularity −1',
      grant: (s) => fx.join('The bronze goes up beside the consuls\' statues, and the senators walk the long way round it.', sf(s, -3), fx.popularity(s, -1)) },
  ],
  prefect: [
    { id: 'donative', ask: 'a donative for the Guard: 500 denarii a man, to remind them whom they serve', grantHint: '−60,000 denarii; legions\' loyalty +6',
      grant: (s) => fx.join(fx.money(s, -60_000), ll(s, 6)) },
    { id: 'police', ask: 'leave for the Guard to patrol the city and arrest whom it pleases', grantHint: 'Plots caught more often for about 3 years; popularity −3',
      grant: (s) => { s.flags.plotSuppressed = s.year + 1; return fx.join('The cohorts march through the Forum by day.', fx.popularity(s, -3)); } },
    { id: 'frontier', ask: 'a frontier legion for his cousin, a Guard tribune who has never seen a battle', grantHint: 'Legions\' loyalty −3; Senate\'s favour −2',
      grant: (s) => fx.join('The cousin rides north with a new cloak and no idea what to do with it.', ll(s, -3), sf(s, -2)) },
  ],
  wife: [
    { id: 'kin_consul', ask: 'a consulship for her brother', grantHint: 'Her house +15; Senate\'s favour −3',
      grant: (s) => { const w = courtier(s, 'wife'); if (w) addRelation(s, w.familyId, 15); return fx.join('Her brother takes the fasces.', sf(s, -3)); } },
    { id: 'banish', ask: 'the banishment of a senator\'s wife who mocked her at the games', grantHint: 'Senate\'s favour −4; stress −3',
      grant: (s) => fx.join('The woman sails for an island.', sf(s, -4), fx.stress(s, -3)) },
    { id: 'shrine', ask: 'a shrine in her name, built from the treasury, to the power she most honours', grantHint: '−40,000 denarii; popularity +2',
      grant: (s) => fx.join(fx.money(s, -40_000), 'Her name goes up over the door in letters a foot high.', fx.popularity(s, 2)) },
  ],
  heir: [
    { id: 'command', ask: 'a command on the frontier, to make his name with the legions', grantHint: 'Your heir gains auctoritas (+12); legions\' loyalty +2',
      grant: (s) => { const h = courtier(s, 'heir'); if (h && s.sflags.groomedHeir !== h.id) { s.sflags.groomedHeir = h.id; s.flags.heirAuct = 0; } s.flags.heirAuct = (s.flags.heirAuct ?? 0) + 12; return fx.join('He rides north with your blessing.', ll(s, 2)); } },
    { id: 'games', ask: 'games in his name, so the people learn to cheer him', grantHint: '−40,000 denarii; heir auctoritas +6; popularity +3',
      grant: (s) => { const h = courtier(s, 'heir'); if (h && s.sflags.groomedHeir !== h.id) { s.sflags.groomedHeir = h.id; s.flags.heirAuct = 0; } s.flags.heirAuct = (s.flags.heirAuct ?? 0) + 6; return fx.join(fx.money(s, -40_000), fx.popularity(s, 3)); } },
  ],
  stoic: [
    { id: 'trials', ask: 'that the Senate again try its own members, not your freedmen', grantHint: 'Senate\'s favour +8; any police powers you gave the Guard end',
      grant: (s) => { s.flags.plotSuppressed = s.year - 5; return fx.join('The Curia rings with something like the old voice.', sf(s, 8)); } },
    { id: 'recall', ask: 'the recall of the exiles you banished', grantHint: 'Senate\'s favour +6; dignitas +3',
      grant: (s) => fx.join('Old men come home to Rome and weep at the gates.', sf(s, 6), fx.dignitas(s, 3)) },
    { id: 'informers', ask: 'that informers who bring a charge and lose it pay the penalty the accused would have paid', grantHint: 'Senate\'s favour +5; dignitas +2',
      grant: (s) => fx.join('The informers go quiet. So, for a while, does everyone else.', sf(s, 5), fx.dignitas(s, 2)) },
  ],
};

/** A matter of state argued before you by two courtiers who resent each other. */
interface Issue { id: string; title: string; a: CourtRole; b: CourtRole; what: string; caseA: string; caseB: string; hintA: string; hintB: string; doA: (s: GameState) => string; doB: (s: GameState) => string; /** the same matter come up again, in other news */ more?: string[]; /** only in the years when the matter could arise */ can?: (s: GameState) => boolean }
/** Months between two matters brought to the council. */
export const ISSUE_GAP = 9;
export const ISSUES: Issue[] = [
  { id: 'governor', title: 'The Governor of Asia', a: 'freedman', b: 'stoic', what: 'The governor of Asia is accused of extortion by the cities of his province.',
    more: ['Eleven cities of Asia have sent envoys, and every one of them has brought the same accounts: what the governor asked for, and what he took.', 'The governor of Asia is home, and very rich. A deputation from Ephesus landed the day after him and is asking everyone in Rome where to find you.', 'A letter has been found, sealed by the governor of Asia himself, naming the price of a verdict. The province has made forty copies.'],
    caseA: 'quash the charge: the governor has paid well for his post, and others are waiting to buy', caseB: 'let the Senate try him, as the law requires',
    hintA: '+30,000 denarii; Senate’s favour −5', hintB: "Senate’s favour +6; popularity +2",
    doA: (s) => fx.join(fx.money(s, 30_000), sf(s, -5)), doB: (s) => fx.join(sf(s, 6), fx.popularity(s, 2)) },
  { id: 'grain', title: 'The Grain Fleet', a: 'prefect', b: 'freedman', what: 'The grain fleet from Alexandria is late, and there is bread rioting in the Subura.',
    more: ['Contrary winds are holding the Alexandrian grain ships, and the bakers have put up their shutters. A crowd has been under your windows since dawn.', 'A storm at the mouth of the Tiber has sunk grain ships at their moorings. The clerks count fifteen days\' bread in the public barns.', 'The price of wheat has doubled in a month. The barns are not empty, the dealers say, only locked, and the people are beginning to ask who has the keys.'],
    caseA: 'send the Guard into the streets and hang the ringleaders', caseB: 'buy grain at any price from his friends the shippers, and feed the city',
    hintA: 'Popularity −4; plots caught more often for two years', hintB: '−40,000 denarii; popularity +4',
    doA: (s) => { s.flags.plotSuppressed = s.year; return fx.join('The cohorts clear the streets', fx.popularity(s, -4)); }, doB: (s) => fx.join(fx.money(s, -40_000), fx.popularity(s, 4)),
    can: (s) => s.year < 330 }, // from Constantinople's founding the Egyptian grain sails there; Rome eats Africa's
  { id: 'german', title: 'War Beyond the Rhine', a: 'heir', b: 'wife', what: 'The German tribes have crossed the Rhine and burned a fort.',
    more: ['The river froze, and a war-band walked over it. Two villages are gone, and the men of the nearest fort shut the gate and watched.', 'A tribe beyond the Rhine has refused its tribute and hanged the centurion who came to collect it.', 'Traders say the chiefs beyond the Rhine have been feasting together all winter, men who were killing each other a year ago.'],
    caseA: 'give him the legions to punish them: a war to make his name', caseB: 'buy peace with subsidies and keep him at Rome, where he is safe and watched',
    hintA: '−50,000 denarii; your heir’s auctoritas +15 (at most 60); legions’ loyalty +3', hintB: '−20,000 denarii; legions’ loyalty −3',
    doA: (s) => { const h = courtier(s, 'heir'); if (h && s.sflags.groomedHeir !== h.id) { s.sflags.groomedHeir = h.id; s.flags.heirAuct = 0; } s.flags.heirAuct = Math.min(60, (s.flags.heirAuct ?? 0) + 15); return fx.join(fx.money(s, -50_000), ll(s, 3)); },
    doB: (s) => fx.join(fx.money(s, -20_000), ll(s, -3)) },
  { id: 'delatores', title: 'The Informers', a: 'prefect', b: 'stoic', what: 'An informer has named three senators in a plot against you.',
    more: ['A slave has walked out of a great house by night and into the Guard\'s camp, with a story of what his master and two guests said about you at dinner.', 'A list has been left on your table with no name to it: three senators, the houses they meet in, and the word "Ides".', 'An astrologer, under questioning, says that three senators have asked him how long you will live.'],
    caseA: 'arrest all three and their households tonight', caseB: 'let the Senate examine the evidence: informers lie for their reward',
    hintA: 'Plots caught more often for three years; Senate’s favour −8', hintB: 'Senate’s favour +5; 20% one of them was guilty after all (legions’ loyalty −2)',
    doA: (s) => { s.flags.plotSuppressed = s.year + 1; return fx.join('Three houses are emptied before dawn', sf(s, -8)); },
    doB: (s) => (chance(s, 0.2) ? fx.join('The Senate acquits them. One of the three was guilty', sf(s, 5), ll(s, -2)) : fx.join('The informer is exposed as a liar and flogged', sf(s, 5))) },
  { id: 'christians', title: 'The New Superstition', a: 'stoic', b: 'prefect', what: 'The governor of Bithynia writes: men are accused of a foreign cult, and refuse to sacrifice to your image.',
    caseA: 'answer that they are not to be hunted, nor anonymous accusations heard', caseB: 'answer that those who refuse the sacrifice must die, as an example',
    hintA: 'Senate’s favour +3; piety −3', hintB: 'Piety +4; popularity −1; Senate’s favour −2',
    doA: (s) => fx.join(sf(s, 3), pietas(s, -3)), doB: (s) => fx.join(pietas(s, 4), fx.popularity(s, -1), sf(s, -2)),
    can: (s) => s.year >= 64 && christianStatus(s) <= 1 }, // after Nero's fire, and only while the cult is unlawful
  { id: 'aqueduct', title: 'A New Aqueduct', a: 'freedman', b: 'wife', what: 'The city needs water. Two contractors want the work.',
    more: ['The old channels leak like baskets, and on the Aventine they are carrying water up from the river again. Two contractors want the work of a new line.', 'It has been a dry summer. The basins in the poorer regions ran for two hours a day, and two contractors have each brought you a plan and a price.'],
    caseA: 'give it to his contractor, who will build cheaply and pay well for the favour', caseB: 'give it to the contractor of her family, who will build to last, and expensively',
    hintA: '+20,000 denarii; popularity +2; 30% it cracks in the next years (popularity −6)', hintB: '−30,000 denarii; popularity +5',
    doA: (s) => { s.flags.badAqueduct = chance(s, 0.3) ? 1 : 0; return fx.join(fx.money(s, 20_000), fx.popularity(s, 2)); }, doB: (s) => fx.join(fx.money(s, -30_000), fx.popularity(s, 5)) },
  { id: 'donative', title: 'The Guard’s Donative', a: 'prefect', b: 'stoic', what: 'The Praetorians remind you that a donative is customary on your anniversary.',
    more: ['The Guard cheered you this morning a little longer than it needed to, and then its tribunes stayed behind to speak about money.', 'It is the day of your accession. The cohorts are drawn up in their best armour, and none of them has yet been told what he will be given.', 'There has been grumbling in the Guard\'s camp: the last gift is spent, and somebody has been telling the men what an earlier prince used to pay.'],
    caseA: 'pay them generously, and sleep safely', caseB: 'refuse: soldiers who are paid for loyalty sell it to the next man',
    hintA: '−60,000 denarii; legions’ loyalty +6; plots caught more often for two years', hintB: 'Senate’s favour +5; legions’ loyalty −6',
    doA: (s) => { s.flags.plotSuppressed = s.year; return fx.join(fx.money(s, -60_000), ll(s, 6)); }, doB: (s) => fx.join(sf(s, 5), ll(s, -6)),
    can: (s) => s.year < 312 }, // Constantine disbanded the Guard after the Milvian Bridge
  { id: 'actors', title: 'The Theatre Riots', a: 'stoic', b: 'prefect', what: 'The followers of two pantomime dancers have fought in the theatre, and a centurion and several soldiers of the watch are dead.',
    more: ['The theatre has been closed for three days. Two dancers have divided the city between them, and men have been knifed for the colour of a ribbon.', 'At the games the crowd stopped the play and shouted for its favourite dancer until the benches came up. The magistrate giving the show had to be carried out over the stage.'],
    caseA: 'send the dancers out of Italy and leave the people their plays', caseB: 'put the cohorts back in the theatre, and let them use the flat of the sword',
    hintA: 'Senate’s favour +3; popularity −3', hintB: 'Popularity −2; legions’ loyalty +2',
    doA: (s) => fx.join('The dancers are on a ship by the end of the week, and the city sulks', sf(s, 3), fx.popularity(s, -3)), doB: (s) => fx.join('The next show is very quiet', fx.popularity(s, -2), ll(s, 2)),
    can: (s) => s.year >= 14 && s.year < 312 }, // the riots of AD 14-15 and 23 (Tacitus, Annals 1.77, 4.14); the Guard is gone after 312
  { id: 'earthquake', title: 'Cities in Ruins', a: 'freedman', b: 'stoic', what: 'An earthquake in the night has thrown down cities in Asia. Their envoys ask to be excused the tribute.',
    more: ['The envoys of a ruined city stand before you in torn clothes. The hills moved, they say, and where the market was there is a lake. They ask for five years without tribute.', 'Fire has followed an earthquake through one of the great cities of the East. Its council writes that it can bury its dead or pay its taxes.'],
    caseA: 'hold them to the tribute: every city that is excused teaches three more to ask', caseB: 'excuse them, and send money of your own to build with',
    hintA: '+20,000 denarii; dignitas −2; Senate’s favour −2', hintB: '−40,000 denarii; dignitas +4; Senate’s favour +3',
    doA: (s) => fx.join('The tax comes in, late, with stones in the bottom of the sacks', fx.money(s, 20_000), fx.dignitas(s, -2), sf(s, -2)), doB: (s) => fx.join('They put up a statue to you before they put up their own roofs', fx.money(s, -40_000), fx.dignitas(s, 4), sf(s, 3)) },
  { id: 'fire', title: 'A Quarter Burned', a: 'freedman', b: 'heir', what: 'Fire has taken a quarter of the city between the river and the Aventine. Four thousand people are sleeping in the porticoes.',
    more: ['The fire began in an oil store and burned for two nights. What is left of the street is a row of roofs and a crowd that wants to know what you will do.', 'A tenement block has burned with its stairs, and the blocks on either side of it. The dead have not all been counted.'],
    caseA: 'let his friends buy the ground cheaply and build it up again for rent, with a share for your house', caseB: 'let him go down among the people and pay for their losses in your name and his own',
    hintA: '+25,000 denarii; popularity −4', hintB: '−30,000 denarii; popularity +4; your heir’s auctoritas +5 (at most 60)',
    doA: (s) => fx.join('The new blocks are a storey higher than the old ones, and so are the rents', fx.money(s, 25_000), fx.popularity(s, -4)),
    doB: (s) => { const h = courtier(s, 'heir'); if (h && s.sflags.groomedHeir !== h.id) { s.sflags.groomedHeir = h.id; s.flags.heirAuct = 0; } s.flags.heirAuct = Math.min(60, (s.flags.heirAuct ?? 0) + 5); return fx.join('He goes from family to family with a clerk and a chest, and they remember his face', fx.money(s, -30_000), fx.popularity(s, 4)); } },
];
/** The ways a council opens, and the news as it came this time. */
const COUNCIL_ROOM = ['Your council meets in the palace.', 'You have called your council before breakfast, and some of them have not shaved.', 'The council sits late. The lamps have been filled twice.', 'Your council meets in the garden room, with the doors shut and the slaves sent out.', 'Half your council is at the coast for the heat. The half that matters is here.', 'The council has three matters before it, and the first two have been settled in the time it takes to say so. This is the third.'];
const roomOf = (s: GameState, c: Record<string, unknown>) => { const n = Number(c.o) || 0; const i = n % COUNCIL_ROOM.length; return COUNCIL_ROOM[i === 4 && (s.month < 5 || s.month > 8) ? 0 : i]; };
const newsOf = (x: Issue, c: Record<string, unknown>) => { const all = [x.what, ...(x.more ?? [])]; return all[(Number(c.v) || 0) % all.length]; };
const issueOf = (c: Record<string, unknown>) => ISSUES.find((x) => x.id === c.issue);

const petitionOf = (c: Record<string, unknown>) => PETITIONS[c.role as CourtRole]?.find((p) => p.id === c.kind);
const pname = (s: GameState, c: Record<string, unknown>) => courtierName(s, c.role as CourtRole);

/** What a thing costs the privy purse, read off its own hint, so that the two cannot differ. */
const priceIn = (hint = ''): number => Number(/−([\d,]+) denarii/.exec(hint)?.[1].replace(/,/g, '') ?? 0);
/** Why it cannot be done: the purse has not got the money (next month the palace would be sold for it). */
const short = (s: GameState, hint?: string): string | null => (s.player.money < priceIn(hint) ? `You need ${priceIn(hint).toLocaleString('en-US')} denarii in the privy purse.` : null);

const EV: Record<string, EventDef> = {
  ct_consilium: {
    id: 'ct_consilium', image: '🏛', title: (_s, c) => `Council: ${issueOf(c)?.title ?? 'A Matter of State'}`,
    valid: (s, c) => { const x = issueOf(c); return isPrinceps(s) && !!x && presentRoles(s).includes(x.a) && presentRoles(s).includes(x.b); },
    text: (s, c) => { const x = issueOf(c)!; return `${roomOf(s, c)} ${newsOf(x, c)}

${courtierName(s, x.a)} (${ROLE_NAME[x.a].toLowerCase()}) urges you to ${x.caseA}.

${courtierName(s, x.b)} (${ROLE_NAME[x.b].toLowerCase()}) urges you to ${x.caseB}.

Whoever you overrule will remember it.`; },
    options: [
      { label: 'Side with the first.', labelFn: (s, c) => `Side with ${courtierName(s, issueOf(c)!.a)}.`, blocked: (s, c) => short(s, issueOf(c)?.hintA), hint: (_s, c) => { const x = issueOf(c)!; return `${x.hintA}. ${ROLE_NAME[x.a]}'s power +10; ${ROLE_NAME[x.b]}'s power −10 and opinion −8`; },
        effect: (s, c) => { const x = issueOf(c)!; addPower(s, x.a, 10); addPower(s, x.b, -10); const q = courtier(s, x.b); if (q) addOpinion(q, -8, 'You overruled him in council'); return fx.join(x.doA(s), `${courtierName(s, x.a)}'s power +10`, `${courtierName(s, x.b)}'s power −10`); } },
      { label: 'Side with the second.', labelFn: (s, c) => `Side with ${courtierName(s, issueOf(c)!.b)}.`, blocked: (s, c) => short(s, issueOf(c)?.hintB), hint: (_s, c) => { const x = issueOf(c)!; return `${x.hintB}. ${ROLE_NAME[x.b]}'s power +10; ${ROLE_NAME[x.a]}'s power −10 and opinion −8`; },
        effect: (s, c) => { const x = issueOf(c)!; addPower(s, x.b, 10); addPower(s, x.a, -10); const q = courtier(s, x.a); if (q) addOpinion(q, -8, 'You overruled him in council'); return fx.join(x.doB(s), `${courtierName(s, x.b)}'s power +10`, `${courtierName(s, x.a)}'s power −10`); } },
      { label: 'Decide nothing, and let the matter take its course.', hint: () => 'No one gains power; both think you weak (opinion −4); dignitas −2; the matter festers (popularity −2)',
        effect: (s, c) => { const x = issueOf(c)!; for (const r of [x.a, x.b]) { const q = courtier(s, r); if (q) addOpinion(q, -4); } return fx.join('The council breaks up without a decision. The matter decides itself, badly', fx.dignitas(s, -2), fx.popularity(s, -2)); } },
    ],
  },
  ct_petition: {
    id: 'ct_petition', image: '🏛', title: (s, c) => `${pname(s, c)} Asks a Favour`,
    valid: (s, c) => isPrinceps(s) && presentRoles(s).includes(c.role as CourtRole),
    text: (s, c) => {
      const r = c.role as CourtRole; const rv = RIVAL_OF[r];
      return `${pname(s, c)} (${ROLE_NAME[r].toLowerCase()}, power ${Math.round(power(s, r))}) asks ${petitionOf(c)?.ask ?? 'a favour'}.\n\nAt court nothing is given that is not taken from someone: ${courtierName(s, rv)} (${ROLE_NAME[rv].toLowerCase()}, power ${Math.round(power(s, rv))}) will see it as a defeat.`;
    },
    options: [
      { label: 'Grant it.', blocked: (s, c) => short(s, petitionOf(c)?.grantHint), hint: (s, c) => `${petitionOf(c)?.grantHint ?? ''}. Their power +15; ${ROLE_NAME[RIVAL_OF[c.role as CourtRole]]}'s power −10${power(s, c.role as CourtRole) >= 65 ? '. Past 80 power a courtier makes moves of his own' : ''}`,
        effect: (s, c) => {
          const r = c.role as CourtRole; const rv = RIVAL_OF[r];
          addPower(s, r, 15); addPower(s, rv, -10);
          const p = courtier(s, r); if (p) addOpinion(p, 10, 'You granted his petition');
          const q = courtier(s, rv); if (q) addOpinion(q, -8, `You favoured ${pname(s, c)}`);
          return fx.join(petitionOf(c)?.grant(s) ?? '', `${pname(s, c)}'s power +15`, `${courtierName(s, rv)}'s power −10`);
        } },
      { label: 'Refuse.', hint: () => 'Their power −10 and their opinion −12',
        effect: (s, c) => { const r = c.role as CourtRole; addPower(s, r, -10); const p = courtier(s, r); if (p) addOpinion(p, -12, 'You refused his petition'); return `${pname(s, c)} bows and withdraws. ${pname(s, c)}'s power −10.`; } },
      { label: 'Refer it to the Senate.', hint: () => 'Senate\'s favour +2; nobody gains power; their opinion −4',
        effect: (s, c) => { const p = courtier(s, c.role as CourtRole); if (p) addOpinion(p, -4); return fx.join('The Senate debates for a month and decides nothing, as you intended.', sf(s, 2)); } },
    ],
  },
  ct_move_freedman: {
    id: 'ct_move_freedman', image: '💰', title: (s) => `${freedmanName(s)} Sells Rome`,
    valid: (s) => isPrinceps(s),
    text: (s) => `${freedmanName(s)}, once a slave in your household, now sells consulships, citizenship and pardons from a room on the Palatine. Senators wait on him at dawn. They hate you for it, and he has grown richer than any of them.`,
    options: [
      { label: 'Let him. The money flows to you.', hint: () => '+100,000 denarii; Senate\'s favour −10', effect: (s) => fx.join('He bows lower than ever, and pays.', fx.money(s, 100_000), sf(s, -10)) },
      { label: 'Bring him down and take his fortune.', hint: () => '+40,000 denarii (most of his fortune is hidden); Senate\'s favour +8; a new freedman, who knows nothing yet, takes his place', effect: (s) => {
        const old = freedmanName(s);
        s.sflags.courtFreedman = pick(s, FREEDMEN.filter((n) => n !== old));
        s.flags.cp_freedman = 20;
        log(s, `${old} is strangled in his room on the Palatine. ${s.sflags.courtFreedman} keeps your accounts now.`, 'politics');
        return fx.join(`${old} is strangled, and his chests opened.`, fx.money(s, 40_000), sf(s, 8));
      } },
    ],
  },
  ct_move_prefect: {
    id: 'ct_move_prefect', image: '🛡', title: () => 'The Prefect Holds the Keys',
    valid: (s) => isPrinceps(s) && !!courtier(s, 'prefect'),
    text: (s) => `${courtierName(s, 'prefect')} decides who sees you and who does not. The Guard answers to him first. Men begin to say that the prefect, not the Princeps, rules Rome.`,
    options: [
      { label: 'Make him your partner in all things.', hint: () => 'Plots caught far more often; legions\' loyalty +4; he grows dangerous if he ever turns', effect: (s) => { s.flags.prefectTrusted = 1; s.flags.plotSuppressed = s.year + 2; return fx.join('You give him your seal.', ll(s, 4)); } },
      { label: 'Split the command between two prefects.', hint: () => 'His power falls to 40; his opinion −20', effect: (s) => { s.flags.cp_prefect = 40; const p = courtier(s, 'prefect'); if (p) addOpinion(p, -20, 'You halved his command'); delete s.flags.prefectTrusted; return 'You name a colleague to share his command. He smiles thinly.'; } },
    ],
  },
  ct_move_wife: {
    id: 'ct_move_wife', image: '🍷', title: () => 'The Mushrooms',
    valid: (s) => isPrinceps(s) && !!courtier(s, 'wife'),
    text: (s) => {
      const h = courtier(s, 'heir');
      return `${courtierName(s, 'wife')} has gathered half the court around her. ${h ? `She does not love ${shortName(h)}, your heir, and she has been seen with a woman named Locusta, who knows herbs.` : 'She wants the succession settled on her own kin.'} Your taster has fallen sick twice this month.`;
    },
    options: [
      { label: 'Confront her, and send her from the Palatine.', hint: () => 'Her power falls to 10; her opinion −40; stress +6', effect: (s) => { s.flags.cp_wife = 10; const w = courtier(s, 'wife'); if (w) addOpinion(w, -40, 'You sent her from court'); return fx.join('She leaves for a villa in Campania, in silence.', fx.stress(s, 6)); } },
      { label: 'Give her what she wants: her kin at the head of the succession.', hint: () => 'Your heir loses his auctoritas; heir\'s opinion −30; her power stays high', effect: (s) => { s.flags.heirAuct = 0; const h = courtier(s, 'heir'); if (h) addOpinion(h, -30, 'You set him aside'); return 'Your heir is passed over at the next games. He notices.'; } },
      { label: 'Say nothing, and eat only what your taster eats first.', hint: () => '30% chance of poison: health −25', effect: (s) => (chance(s, 0.3) ? fx.join('The mushrooms are bitter. You live, barely.', fx.health(s, -25)) : 'Your taster lives. So do you, this month.') },
    ],
  },
  ct_move_heir: {
    id: 'ct_move_heir', image: '👑', title: (s) => `${courtierName(s, 'heir')} Is Impatient`,
    valid: (s) => isPrinceps(s) && !!courtier(s, 'heir'),
    text: (s) => `${courtierName(s, 'heir')} has the legions' love and a court of his own. He asks to share your powers, the tribunicia potestas and an imperium equal to yours. Some say he is tired of waiting.`,
    options: [
      { label: 'Make him your colleague.', hint: () => 'Heir\'s auctoritas +30: the succession is much surer; Senate\'s favour −3', effect: (s) => { const h = courtier(s, 'heir')!; s.sflags.groomedHeir = h.id; s.flags.heirAuct = (s.flags.heirAuct ?? 0) + 30; addOpinion(h, 20, 'You made him your colleague'); return fx.join(`${shortName(h)} shares your powers.`, sf(s, -3)); } },
      { label: 'Remind him who rules.', hint: () => 'His power falls to 30; his opinion −30; he may plot', effect: (s) => { s.flags.cp_heir = 30; const h = courtier(s, 'heir'); if (h) addOpinion(h, -30, 'You humiliated him'); return 'You speak to him before the whole court. He goes white, and says nothing.'; } },
    ],
  },
  ct_move_stoic: {
    id: 'ct_move_stoic', image: '📜', title: (s) => `${courtierName(s, 'stoic')} Speaks of Liberty`,
    valid: (s) => isPrinceps(s) && !!courtier(s, 'stoic'),
    text: (s) => `${courtierName(s, 'stoic')} rose in the Curia and spoke of Cato and Brutus, and of the days when the Senate ruled. The young senators cheered. He has not called you a tyrant. He did not need to.`,
    options: [
      { label: 'Honour him: a second consulship.', hint: () => 'Senate\'s favour +6; your freedman loses face (power −15)', effect: (s) => { addPower(s, 'freedman', -15); return fx.join('He takes the fasces with dignity.', sf(s, 6), `${freedmanName(s)}'s power −15`); } },
      { label: 'Send him the order to open his veins.', hint: () => 'He dies; Senate\'s favour −15; plots caught more often for two years', effect: (s) => {
        const p = courtier(s, 'stoic');
        if (p) killPerson(s, p, 'by his own hand, on the order of the Princeps');
        delete s.sflags.courtStoic; s.flags.cp_stoic = 30; s.flags.plotSuppressed = s.year;
        return fx.join('He dies like Seneca, with his friends around him.', sf(s, -15));
      } },
    ],
  },
};
Object.assign(EVENTS, EV);
