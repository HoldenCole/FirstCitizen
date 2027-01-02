// The household: skilled slaves and freedmen, Vestal daughters, the matrons' network, and the coming
// of age of sons. (Pure helpers live in householdState.ts.)
import { orphan } from './solusState';
import { imperialNames } from './factionNames';
import type { GameState, Person, Servant, ServantRole, StatKey } from './types';
import { isChristian } from './religionState';
import { isWard } from './childState';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick, randInt } from './rng';
import { addOpinion, addRelation, aOrAn, age, fullName, log, newId, player, playerFamilyMembers, shortName, stat, STAT_NAMES, yearLabel, gentes } from './util';
import { chooseRoad, follow, lessons, roadHint, yoursToRaise } from './via';
import { roadOf } from './viaState';
import { VIAE } from '../data/viae';
import { ROLES, SERVANT_NAMES, household, namesTaken, isVestal, servant } from './householdState';
import { absMonth } from './courts';
import { nemesis } from './houses';
import { pax, pietas } from './religion';
import { killPerson } from './family';
import { bonds } from './bonds';
import { PROVINCES } from '../data/world';
import { startAthens } from './athens';
import { abroadShut } from './education';
import { tellIndex } from './told';
import * as fx from './effects';

const daughters = (s: GameState, fam = playerFamilyMembers(s)) => fam.filter((p) => p.gender === 'f' && p.fatherId === s.playerId && p.alive);
/** What a steward with two sets of books has taken. */
const stolen = (s: GameState, c: Record<string, string | number>): string => Math.round(3000 + (household(s).find((x) => x.id === c.id)?.skill ?? 0) * 600).toLocaleString('en-US');
const vestalOf = (s: GameState, fam = playerFamilyMembers(s)) => fam.find((p) => isVestal(s, p));
const wife = (s: GameState): Person | undefined => { const id = player(s).spouseId; const w = id ? s.people[id] : undefined; return w?.alive ? w : undefined; };

export function householdMonthly(s: GameState): void {
  if (s.gameOver || s.player.soldier) return;
  const pc = player(s);
  const now = absMonth(s);
  const members = playerFamilyMembers(s);
  // loyalty drifts toward what the master deserves
  for (const x of household(s)) x.loyalty = clamp(x.loyalty + ((x.freed ? 70 : 55) - x.loyalty) * 0.03, 0, 100);
  const doc = servant(s, 'medicus');
  if (doc) pc.health = clamp(pc.health + doc.skill * 0.025, 0, 100);
  const sec = servant(s, 'scriba');
  if (sec && (sec.skill >= 7 || s.month % 2 === 0)) s.player.influence += 1;
  const stew = servant(s, 'dispensator');
  if (stew && stew.loyalty < 40 && chance(s, 0.04) && !s.pending.some((e) => e.eventId === 'steward_theft')) s.pending.push({ eventId: 'steward_theft', ctx: { id: stew.id } });
  const rich = household(s).find((x) => x.freed && x.skill >= 6);
  if (rich && chance(s, 0.015) && absMonth(s) - (s.flags.fortuneAt ?? -1e9) >= 36) { s.flags.fortuneAt = absMonth(s); s.pending.push({ eventId: 'freedman_fortune', ctx: { id: rich.id, t: tellIndex(s, 'fortune', [0, 1, 2, 3, 4]) } }); }
  const slave = household(s).find((x) => !x.freed && x.loyalty < 30);
  if (slave && chance(s, 0.03)) s.pending.push({ eventId: 'slave_runs', ctx: { id: slave.id } });
  // the Pontifex Maximus takes a Vestal by lot, from the daughters of good houses
  const fam = s.families[s.playerFamilyId];
  // the lot falls on pagan houses only, never on the emperor's or the chief priest's own daughter, and Theodosius put out Vesta's fire in 394
  const lotFalls = !isChristian(s) && s.year < 394 && !(imperialNames(s) && s.princepsId === s.playerId) && !s.magistrates.pontifex_maximus?.includes(s.playerId);
  if (lotFalls && !vestalOf(s, members) && (fam.patrician || fam.prestige >= 30) && s.player.inRome && chance(s, 0.012)) {
    const girl = daughters(s, members).find((d) => { const a = age(s, d); return a >= 6 && a <= 10 && !d.betrothedTo && d.vestal === undefined; });
    if (girl) s.pending.push({ eventId: 'vestal_lot', ctx: { id: girl.id } });
  }
  const v = vestalOf(s, members);
  // a Vestal is tried for her chastity once in a lifetime, if ever, and only a grown priestess, never a child
  if (v && age(s, v) >= 16 && !s.flags[`vestalTried_${v.id}`] && chance(s, 0.0015)) { s.flags[`vestalTried_${v.id}`] = 1; s.pending.push({ eventId: 'vestal_accused', ctx: { id: v.id } }); }
  if (v && s.year - v.vestal! === 29 && s.month === 11) log(s, `${fullName(v)} completes thirty years in the service of Vesta. She is free to leave the House of the Vestals, and to marry.`, 'family');
  // the matrons
  const w = wife(s);
  if (w && s.player.inRome && chance(s, 0.02) && now - (s.flags.matronAt ?? -1e6) > 30) {
    s.flags.matronAt = now;
    s.pending.push({ eventId: pick(s, ['matrons_intelligence', s.year > 312 || isChristian(s) ? 'matrons_intelligence' : 'matrons_appeal']), ctx: { id: w.id } });
  }
  // a boy who inherited the house comes of age himself, with his guardians and his father's friends around him
  const me = player(s);
  if (s.player.generation > 1 && !isWard(s) && age(s, me) >= 16 && age(s, me) <= 17 && s.month === 1 && !s.flags[`toga_${me.id}`]) {
    s.flags[`toga_${me.id}`] = 1;
    s.pending.push({ eventId: 'own_toga', ctx: {} });
  }
  // sons come of age, and the grandsons and nephews who are yours to bring up (R872)
  for (const son of members) {
    if (son.gender !== 'm' || son.id === s.playerId || !(son.fatherId === s.playerId || yoursToRaise(s, son)) || !son.alive) continue;
    // at the Liberalia (17 March) after his sixteenth birthday; this runs before the calendar turns to March
    if (age(s, son) >= 16 && age(s, son) <= 17 && s.month === 1 && !s.flags[`toga_${son.id}`] && !s.flags[`coa_${son.id}`]) {
      s.flags[`toga_${son.id}`] = 1;
      // a father abroad hears of it by letter: someone else led the boy down to the Forum, and the letter says who
      s.flags.workN_toga = (s.flags.workN_toga ?? 0) + 1;
      s.pending.push({ eventId: 'son_toga', ctx: s.player.inRome ? { id: son.id } : { id: son.id, away: farFrom(s), by: standIn(s, son) } });
    }
  }
}

/** Where a letter from Rome finds you. */
function farFrom(s: GameState): string {
  if (player(s).exiled) return 'in exile';
  const prov = s.player.command?.province ?? s.player.staffPost?.province ?? s.player.post?.province;
  return prov ? `in ${PROVINCES[prov]?.name ?? prov}` : 'far from Rome';
}
/** Who leads a boy down to the Forum when his father is away: his grandfather, an uncle, a grown brother or kinsman,
 *  a sworn friend of yours, or else your steward with your clients. */
function standIn(s: GameState, son: Person): string {
  const pc = player(s);
  const here = (p?: Person): p is Person => !!p && p.alive && !p.exiled && p.gender === 'm' && p.id !== son.id && p.id !== s.playerId && age(s, p) >= 20;
  const grandfather = pc.fatherId ? s.people[pc.fatherId] : undefined;
  if (here(grandfather)) return `his grandfather ${shortName(grandfather)}`;
  const men = playerFamilyMembers(s).filter(here);
  const uncle = men.find((p) => !!pc.fatherId && p.fatherId === pc.fatherId);
  if (uncle) return `his uncle ${shortName(uncle)}`;
  const brother = men.find((p) => p.fatherId === s.playerId);
  if (brother) return `his brother ${shortName(brother)}`;
  if (men[0]) return `your kinsman ${shortName(men[0])}`;
  const friend = bonds(s).filter((b) => b.kind === 'amicitia' && b.broken === undefined).map((b) => s.people[b.pid]).find(here);
  return friend ? `your sworn friend ${shortName(friend)}` : 'your steward';
}

const sv = (s: GameState, c: Record<string, unknown>) => household(s).find((x) => x.id === c.id);
const kin = (s: GameState, c: Record<string, unknown>) => s.people[String(c.id)];

/** The great man a son is placed with: the best speaker, or the best soldier, among the consulars outside your house who
 *  would have him. No enemy of yours takes your son into his house. */
function mentor(s: GameState, k: 'oratory' | 'martial', any = false): Person | undefined {
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && (any || p.opinion > -20) && age(s, p) <= 70 && p.offices.some((o) => o.office === 'consul' || o.office === 'praetor'))
    .sort((a, b) => stat(b, k) - stat(a, k))[0];
}
/** The best speaker in Rome, or the best who is no enemy of yours. */
const advocateTitle = (s: GameState, m: Person): string => (m === mentor(s, 'oratory', true) ? 'the greatest advocate in Rome' : 'the best advocate who would have him');
/** A boy's skill after his time abroad, by what it could still rise. */
const rise = (p: Person, k: StatKey, n: number): void => { p.stats[k] = Math.max(p.stats[k], Math.min(25, p.stats[k] + n)); };
/** He follows the man for a year and a half or two years, and is changed when he comes home (engine/via.ts, R872). */
const goesBar = (p: Person): string | null => (p?.via?.with ? 'He is away with a master already.' : p?.via?.job ? 'He has work to do.' : null);
function goesHint(s: GameState, p: Person, k: 'forum' | 'castra', m: Person | undefined): string {
  const r = VIAE[k], x = p.via?.k === k ? '' : roadHint(s, p, k), n = lessons(m ? stat(m, r.main) : 8);
  return `${k === 'castra' ? 'He is away for 24 months' : 'For 18 months'}; then ${STAT_NAMES[r.main].toLowerCase()} +${n}, ${STAT_NAMES[r.second].toLowerCase()} +1${m ? `; ${shortName(m)}'s opinion +5, and you owe him (gratia)` : ''}${x ? `; ${x}` : ''}`;
}
function goes(s: GameState, p: Person, k: 'forum' | 'castra', m: Person | undefined, where: string): string {
  const set = p.via?.k === k ? '' : chooseRoad(s, p, k), t = follow(s, p, m?.id, true);
  return `${p.praenomen} follows ${m ? shortName(m) : 'him'} ${where}. ${t}${set ? ` ${set}` : ''}`;
}
/** How a freedman's luck is told, each way once before any comes again (R893). */
const FORTUNES: ((n: string) => string)[] = [
  (n) => `${n}, whom you freed, has done well: a share in a grain ship, a bakery on the Aventine, a warehouse at Ostia. By law and custom he owes you respect and service, and he has come to pay it.`,
  (n) => `${n} comes to your door in a litter. He gets down from it round the corner, so that you shall not see, but the boy has seen. He has brought you something, he says, and it is only what is right.`,
  (n) => `There is a house going up on the Caelian, with a fish-pond. It is ${n}'s. He used to carry your lantern. He has come this morning to ask whether you would like to see the fish, and he has a purse with him that he does not know how to mention.`,
  (n) => `${n} has buried a wife, and married a better one, and bought out his partner. He tells you all of it standing up, although you have asked him twice to sit. Then he puts a bag on the table and looks at the ceiling.`,
  (n) => `You hear of ${n} from other people now: who owes him money, and who would like to. But on the first of the year he is in your hall with the rest of them, in the same old cloak, and this time there is something under it.`,
];
const EV: Record<string, EventDef> = {
  vestal_lot: {
    id: 'vestal_lot', image: '🔥', title: () => 'The Lot of Vesta',
    valid: (s, c) => !!kin(s, c)?.alive && !vestalOf(s),
    text: (s, c) => `A Vestal has died, and the Pontifex Maximus has drawn the lots among twenty girls of good family. He comes to your house himself, takes ${kin(s, c).nomen} by the hand, and says the old words: "I take you, Amata." She is ${age(s, kin(s, c))}. She will serve the goddess thirty years, keep the sacred fire, and be the most honoured woman in Rome — and she will not marry while she serves.`,
    options: [
      { label: 'Give her to the goddess.', hint: () => 'Family prestige +6, peace with the gods +4, pietas +5. She can intercede for you once every five years',
        effect: (s, c) => { const d = kin(s, c); d.vestal = s.year; s.families[s.playerFamilyId].prestige += 6; s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(d)} was taken as a Vestal Virgin.`); log(s, `${fullName(d)} enters the House of the Vestals.`, 'family'); return fx.join('Family prestige +6', pax(s, 4), pietas(s, 5)); } },
      { label: 'Plead that she is promised, or sickly. Find a way out.', hint: () => 'Pietas −6; the Pontifex Maximus is not pleased (if he is a man, his opinion −10)',
        effect: (s) => { const pm = s.magistrates.pontifex_maximus?.[0]; if (pm && s.people[pm] && pm !== s.playerId) addOpinion(s.people[pm], -10); return fx.join('Another girl is taken', pietas(s, -6)); } },
    ],
  },
  vestal_accused: {
    id: 'vestal_accused', image: '⚖️', title: () => 'A Vestal Accused',
    valid: (s, c) => !!kin(s, c) && isVestal(s, kin(s, c)),
    text: (s, c) => `The sacred fire went out in the temple of Vesta, and the city wants to know why. A slave has sworn that ${kin(s, c).nomen} broke her vow of chastity. If the pontiffs find her guilty, she will be walled up alive in a chamber under the Colline Gate, with a lamp and a loaf of bread. Her lover will be flogged to death in the Comitium.`,
    options: [
      { label: 'Defend her before the pontiffs yourself.', hint: (s) => `${Math.round(clamp(0.45 + stat(player(s), 'oratory') / 50, 0, 0.9) * 100)}% to clear her, from your oratory (dignitas +10, pietas +2); if she is condemned she is buried alive (house prestige −15, stress +25, dignitas −20)`,
        effect: (s, c) => {
          const d = kin(s, c);
          if (chance(s, clamp(0.45 + stat(player(s), 'oratory') / 50, 0, 0.9))) return fx.join(`${d.nomen} is acquitted; the slave is crucified for perjury`, fx.dignitas(s, 10), pietas(s, 2));
          killPerson(s, d, ', buried alive under the Colline Gate', true);
          s.families[s.playerFamilyId].prestige -= 15;
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(d)}, a Vestal, was condemned and buried alive.`);
          return fx.join('The pontiffs condemn her. The procession to the Colline Gate passes in silence', 'Family prestige −15', fx.stress(s, 25), fx.dignitas(s, -20));
        } },
      { label: 'Hire the best advocate in Rome.', hint: (s) => `75% to clear her; if she is condemned she is buried alive (house prestige −15, stress +25). Costs 10,000${s.player.money < 10_000 ? ' (you cannot afford it)' : ''}`,
        blocked: (s) => (s.player.money < 10_000 ? 'You cannot afford it.' : null),
        effect: (s, c) => {
          const d = kin(s, c);
          const m = fx.money(s, -10_000);
          if (chance(s, 0.75)) return fx.join(m, `${d.nomen} is acquitted`);
          killPerson(s, d, ', buried alive under the Colline Gate', true);
          s.families[s.playerFamilyId].prestige -= 15;
          return fx.join(m, 'The pontiffs condemn her despite everything', 'Family prestige −15', fx.stress(s, 25));
        } },
    ],
  },
  steward_theft: {
    id: 'steward_theft', image: '🧾', title: () => 'The Accounts Do Not Add Up',
    valid: (s, c) => !!sv(s, c),
    text: (s, c) => `Your steward ${sv(s, c)!.name} has been keeping two sets of books. The difference, as far as you can tell, comes to about ${stolen(s, c)} denarii.`,
    options: [
      { label: 'Sell him to the mines.', hint: (s, c) => `He is gone, and the money with him (−${stolen(s, c)} denarii); the household is frightened (loyalty −10)`,
        effect: (s, c) => { const x = sv(s, c)!; s.player.household = household(s).filter((y) => y !== x); for (const y of household(s)) y.loyalty -= 10; return fx.join(`${x.name} goes to the silver mines of Spain`, fx.money(s, -Math.round(3000 + x.skill * 600)), 'Household loyalty −10'); } },
      { label: 'Forgive him, and watch him.', hint: (s, c) => `The money is gone (−${stolen(s, c)} denarii); his loyalty +25`,
        effect: (s, c) => { const x = sv(s, c)!; x.loyalty += 25; return fx.join(`${x.name} weeps and swears by every god`, fx.money(s, -Math.round(3000 + x.skill * 600)), 'his loyalty +25'); } },
    ],
  },
  freedman_fortune: {
    id: 'freedman_fortune', image: '💰', title: () => 'Your Freedman Prospers',
    valid: (s, c) => !!sv(s, c),
    text: (s, c) => FORTUNES[Number(c.t ?? 0) % FORTUNES.length](sv(s, c)!.name),
    options: [
      { label: 'Accept his gift graciously.', hint: (s, c) => `+${(1500 + (sv(s, c)?.skill ?? 0) * 400).toLocaleString()} denarii; clients +3`, effect: (s, c) => fx.join(fx.money(s, 1500 + sv(s, c)!.skill * 400), fx.clients(s, 3)) },
      { label: 'Ask him to invest it in your name instead.', hint: (s, c) => `A risk: 66% it doubles (+${((1500 + (sv(s, c)?.skill ?? 0) * 400) * 2).toLocaleString()} denarii); otherwise nothing`, effect: (s, c) => (chance(s, 0.66) ? fx.money(s, (1500 + sv(s, c)!.skill * 400) * 2) : 'The ship goes down off Sardinia. Nothing comes of it.') },
    ],
  },
  slave_runs: {
    id: 'slave_runs', image: '🏃', title: () => 'A Runaway',
    valid: (s, c) => !!sv(s, c),
    text: (s, c) => `${sv(s, c)!.name} has run away in the night with a purse and your second-best cloak. The slave-catchers (fugitivarii) say they can find him, for a price.`,
    options: [
      { label: 'Pay the slave-catchers.', hint: () => '−800 denarii; 70% he is brought back in chains (his loyalty 35); otherwise he is never found', effect: (s, c) => { const x = sv(s, c)!; const m = fx.money(s, -800); if (chance(s, 0.7)) { x.loyalty = 35; return fx.join(m, `${x.name} is brought back in chains`); } s.player.household = household(s).filter((y) => y !== x); return fx.join(m, 'He is never found'); } },
      { label: 'Let him go.', hint: (s, c) => `${sv(s, c)?.name ?? 'He'} is gone from your household`, effect: (s, c) => { const x = sv(s, c)!; s.player.household = household(s).filter((y) => y !== x); return `${x.name} is gone.`; } },
    ],
  },
  matrons_intelligence: {
    id: 'matrons_intelligence', image: '🏺', title: () => 'What the Matrons Know',
    valid: (s, c) => !!kin(s, c)?.alive,
    text: (s, c) => { const f = nemesis(s); return `${kin(s, c).nomen} comes back from ${player(s).senator || s.flags.equestrian ? 'a dinner of senators\' wives' : 'the baths, where the maids of senators\' wives sit and talk,'} with news. ${f ? `The wife of a senator of the ${gentes(f.nomen)} let slip that her husband's house is short of money and means to borrow from the moneylenders by the arch of Janus.` : 'Two of the great houses are quietly arranging a marriage, and a third is furious about it.'}`; },
    options: [
      { label: 'Use it.', hint: (s) => (nemesis(s) ? 'Your rivals\' relation −5 (they feel it), your influence +6' : 'Influence +6'),
        effect: (s) => { const f = nemesis(s); if (f) addRelation(s, f.id, -5); return fx.join(fx.influence(s, 6), f ? `You let the moneylenders know. The ${gentes(f.nomen)}: relation −5` : ''); } },
      { label: 'Thank her, and send her rival a gift.', hint: () => 'Wife\'s opinion +10; influence +2', effect: (s, c) => { addOpinion(kin(s, c), 10); return fx.join(fx.influence(s, 2), `${kin(s, c).nomen}'s opinion +10`); } },
    ],
  },
  matrons_appeal: {
    id: 'matrons_appeal', image: '🏺', title: () => 'The Matrons Want Something',
    valid: (s, c) => !!kin(s, c)?.alive,
    text: (s, c) => `The matrons of Rome, ${kin(s, c).nomen} among them, are raising money for a new temple of Pudicitia (Chastity) and a shrine for the women's goddess, Bona Dea. They expect the husbands of the committee to pay.`,
    options: [
      { label: 'Pay handsomely.', hint: () => 'Costs 3,000; popularity +3, pietas +3, wife\'s opinion +10', effect: (s, c) => { addOpinion(kin(s, c), 10); return fx.join(fx.money(s, -3000), fx.popularity(s, 3), pietas(s, 3)); } },
      { label: 'Give the minimum.', hint: () => 'Costs 500; wife\'s opinion −10', effect: (s, c) => { addOpinion(kin(s, c), -10); return fx.join(fx.money(s, -500), `${kin(s, c).nomen} is embarrassed before her friends. Opinion −10`); } },
    ],
  },
  own_toga: {
    id: 'own_toga', image: '👦', title: (_s, c) => (c?.after ? 'A Year to Learn' : 'You Come of Age'),
    // after the boyhood toga (engine/childhood.ts) this is only the choice of how to spend the first year as a man
    text: (s, c) => c?.after ? orphan(s) ? 'A Roman learns by following somebody for a year, and it is generally an uncle who sees to it. You will have to see to it yourself. How will you spend your first year as a man?' : `A Roman learns by following a great man for a year. Now that the estate is yours, how will you spend your first year as a man?` : `At the Liberalia in March you put on the plain white toga of a man. There is no father to lead you down to the Forum: ${s.player.clients ? 'your father\'s clients walk with you instead, and his oldest friend' : 'your guardian'} enrols you in your tribe. You have been head of the house for some time already; now the law agrees.`,
    options: [
      { label: 'Ask the greatest advocate in Rome to let you follow him.', hint: () => 'Oratory +2, learning +1', effect: (s) => fx.join(fx.improve(s, 'oratory', 2), fx.improve(s, 'learning', 1)) },
      { label: 'Ride with a general\'s staff for a season.', hint: () => 'Martial +2, stewardship +1', effect: (s) => fx.join(fx.improve(s, 'martial', 2), fx.improve(s, 'stewardship', 1)) },
      { label: 'Keep the house: there is too much to do.', labelFn: (s) => (orphan(s) ? 'Find work, and keep at it, and get to know people.' : 'Keep the house: there is too much to do.'), hint: () => 'Stewardship +2, +2 clients', effect: (s) => fx.join(fx.improve(s, 'stewardship', 2), fx.clients(s, 2)) },
    ],
  },
  son_toga: {
    id: 'son_toga', image: '👦', title: (s, c) => `${kin(s, c)?.praenomen ?? 'Your son'} Comes of Age`,
    valid: (s, c) => !!kin(s, c)?.alive,
    text: (s, c) => (c.away
      ? `A letter from Rome finds you ${String(c.away)}. At the Liberalia this March ${fullName(kin(s, c))} is to put on the plain white toga of a man, and since you cannot be there, ${String(c.by)} will lead him down to the Forum in your place, with your clients, and enrol him in his tribe. Then his real education begins. A Roman learns by following a great man for a year, and the choice of the man is still yours: you send it home by the next courier.`
      : (s.flags.workN_toga ?? 0) > 1 ? `${kin(s, c)?.praenomen ?? 'Your son'} has been waiting for this since he saw it done before him. On the day of the Liberalia he comes down in his own white toga, a little too long, and you walk beside him to the Forum with your clients, and see his name put on the list of his tribe. Somebody must teach him now what no schoolmaster can, and it is for you to say who.` // the house has seen the day before: not in the same words (R897)
      : `At the Liberalia in March, ${fullName(kin(s, c))} puts on the plain white toga of a man, and you lead him to the Forum with your clients and enrol him in his tribe. Now his real education begins. A Roman learns by following a great man for a year.`),
    options: [
      { label: 'Apprentice him to the greatest advocate in Rome (tirocinium fori).', labelFn: (s) => { const m = mentor(s, 'oratory'); return m ? `Apprentice him to ${shortName(m)}, ${advocateTitle(s, m)} (tirocinium fori).` : 'Apprentice him to the greatest advocate in Rome (tirocinium fori).'; },
        hint: (s, c) => goesHint(s, kin(s, c), 'forum', mentor(s, 'oratory')), blocked: (s, c) => goesBar(kin(s, c)),
        effect: (s, c) => goes(s, kin(s, c), 'forum', mentor(s, 'oratory'), 'to every trial and every meeting of the Senate') },
      { label: 'Send him to a general\'s staff, to learn war as his tent-companion.', labelFn: (s) => { const m = mentor(s, 'martial'); return m ? `Send him to ${shortName(m)}'s staff, to learn war as his tent-companion (contubernium).` : 'Send him to a general\'s staff, to learn war as his tent-companion.'; },
        hint: (s, c) => goesHint(s, kin(s, c), 'castra', mentor(s, 'martial')), blocked: (s, c) => goesBar(kin(s, c)),
        effect: (s, c) => goes(s, kin(s, c), 'castra', mentor(s, 'martial'), 'wherever the eagles go') },
      { label: 'Send him to study in Athens and Rhodes.', labelFn: (s) => (abroadShut(s, 'rhodes') ? 'Send him to study in Athens.' : 'Send him to study in Athens and Rhodes.'), hint: (s) => `Learning +2, oratory +2. Costs 6,000${s.player.money < 6000 ? ' (you cannot afford it)' : ''}`, blocked: (s) => abroadShut(s, 'philosophy_academy') ?? (s.player.money < 6000 ? 'You cannot afford it.' : null),
        effect: (s, c) => {
          const k = kin(s, c), toRhodes = !abroadShut(s, 'rhodes'); rise(k, 'learning', 2); rise(k, 'oratory', 2);
          // a young man who has done his rhetoric comes home a graduate of the Rhodian school (engine/education.ts)
          const rhodian = toRhodes && (k.diplomas ?? []).includes('rhetoric') && !(k.diplomas ?? []).includes('rhodes');
          if (rhodian) { k.diplomas!.push('rhodes'); if (k.studying?.course === 'rhodes') delete k.studying; }
          startAthens(s, k); // letters home follow (engine/athens.ts)
          return fx.join(fx.money(s, -6000), `${k.praenomen} sails for Athens, to hear the philosophers and declaim before the ${toRhodes ? 'old masters of Rhodes' : 'professors there'}. Learning +2, oratory +2${rhodian ? '; he will come home a graduate of the Masters of Rhodes' : ''}. He promises to write`);
        } },
      { label: 'Leave it for now, and think about it.', hint: (s, c) => { const r = roadOf(kin(s, c)); return r ? `${r.name} is his road: you can find him a master, or work, on his page at any time` : 'you can choose a road, a master or work for him on his page at any time'; },
        effect: (s, c) => `${kin(s, c).praenomen} goes home in his new toga, and falls over it on the step. There is time.` },
    ],
  },
};
Object.assign(EVENTS, EV);

const ROLE_IDS = Object.keys(ROLES) as ServantRole[];
/** How many bailiffs turn out to be thieves (found out only when the accounts are checked). */
const THIEF_CHANCE = 0.3;

/** The twentieth paid when a slave is freed. */
const freeTax = (x: Servant): number => Math.round(ROLES[x.role].price * 0.05);
ACTIONS.push(
  {
    id: 'buy_servant', name: 'Buy a Skilled Slave', category: 'self',
    desc: 'The dealers by the temple of Castor sell educated slaves from the East, with a placard round the neck listing their skills. Skill varies; the good ones cost more.',
    visible: (s) => !s.player.soldier && s.player.inRome,
    blocked: (s) => (household(s).length >= 8 ? 'Your household is large enough.' : null),
    arg: { kind: 'route', label: 'Which skill?', options: (s) => ROLE_IDS.map((r) => ({ value: r, label: `${ROLES[r].name} (${ROLES[r].latin}) — about ${ROLES[r].price.toLocaleString()} denarii`, detail: `${ROLES[r].desc} ${ROLES[r].effect(6)} at skill 6. Skill 3–9 when bought.${r === 'vilicus' ? ` ${Math.round(THIEF_CHANCE * 100)}% he is a thief, which you learn only when the accounts are checked.` : ''}`, disabled: s.player.money < ROLES[r].price ? 'You cannot afford it.' : servant(s, r) ? 'You have one already.' : undefined })) },
    run: (s, arg) => {
      const role = arg as ServantRole;
      const used = namesTaken(s);
      const x: Servant = { id: newId(s, 'sv'), name: pick(s, SERVANT_NAMES.filter((n) => !used.has(n))), role, skill: randInt(s, 3, 9), loyalty: 50, freed: false, since: absMonth(s) };
      // a bailiff may be honest or a thief, and nobody knows which until the accounts are checked (engine/fortune.ts)
      if (role === 'vilicus' && chance(s, THIEF_CHANCE)) x.thief = true;
      (s.player.household ??= []).push(x);
      return fx.join(`You buy ${x.name}, ${aOrAn(ROLES[role].name.toLowerCase().replace('greek', 'Greek'))} (skill ${x.skill}/10).`, fx.money(s, -ROLES[role].price), ROLES[role].effect(x.skill));
    },
  },
  {
    id: 'free_servant', name: 'Free a Slave (manumissio)', category: 'self',
    desc: 'Free a loyal slave before the praetor. He takes your name, stays in your service as a freedman, owes you lifelong duty, and his sons will be citizens.',
    visible: (s) => household(s).some((x) => !x.freed),
    arg: { kind: 'route', label: 'Whom?', options: (s) => household(s).filter((x) => !x.freed).map((x) => ({ value: x.id, label: `${x.name}, ${ROLES[x.role].name.toLowerCase().replace('greek', 'Greek')}`, detail: `Skill ${x.skill}, loyalty ${Math.round(x.loyalty)}. The tax on freedom, a twentieth of his value: −${freeTax(x)} denarii.`, disabled: s.player.money < freeTax(x) ? `You need ${freeTax(x)} denarii.` : undefined })) },
    run: (s, arg) => {
      const x = household(s).find((y) => y.id === arg)!;
      const pc = player(s);
      x.freed = true;
      x.loyalty = clamp(x.loyalty + 30, 0, 100);
      const old = x.name;
      x.name = `${pc.praenomen} ${pc.nomen} ${old}`;
      for (const y of household(s)) if (!y.freed) y.loyalty = clamp(y.loyalty + 5, 0, 100);
      return fx.join(`${old} is free: ${x.name}, your freedman. Loyalty +30; the other slaves take heart (+5)`, fx.money(s, -freeTax(x)), fx.clients(s, 4));
    },
  },
  {
    id: 'vestal_intercede', name: 'Ask the Vestal for Her Intercession', category: 'social',
    desc: 'A Vestal could ask anything of anyone: Sulla spared the young Caesar at the Vestals\' plea. Your daughter will use her influence for you, once in a while.',
    visible: (s) => !!vestalOf(s),
    blocked: (s) => (absMonth(s) - (s.flags.vestalAskedAt ?? -1e6) < 60 ? 'She cannot ask again so soon.' : null),
    arg: { kind: 'route', label: 'What will she ask?', options: (s) => {
      const f = nemesis(s);
      const pr = imperialNames(s) && s.princepsId && s.princepsId !== s.playerId ? s.people[s.princepsId] : undefined;
      return [
        { value: 'feud', label: 'Reconcile your enemies', detail: f ? `The ${gentes(f.nomen)}: relation +25.` : 'You have no feud to end.', disabled: f ? undefined : 'No feud.' },
        { value: 'princeps', label: 'Soften the Princeps', detail: pr ? `${shortName(pr)}'s opinion +20.` : 'There is no Princeps to ask.', disabled: pr ? undefined : 'No Princeps.' },
        { value: 'gods', label: 'Pray for Rome at the hearth of Vesta', detail: 'Peace with the gods +10.' },
      ];
    } },
    run: (s, arg) => {
      s.flags.vestalAskedAt = absMonth(s);
      const v = vestalOf(s)!;
      if (arg === 'feud') { const f = nemesis(s)!; addRelation(s, f.id, 25); return `${v.nomen} visits the ${gentes(f.nomen)} in her white robes and fillets. Relation +25.`; }
      if (arg === 'princeps') { const pr = s.people[s.princepsId!]; addOpinion(pr, 20); return `${v.nomen} dines on the Palatine. ${shortName(pr)}'s opinion +20.`; }
      return fx.join(`${v.nomen} keeps an all-night vigil at the sacred fire`, pax(s, 10));
    },
  },
);
