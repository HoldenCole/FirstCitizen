// The troupe (familia gladiatoria). A rich Roman could own gladiators as other men owned a block of flats: Atticus
// bought a troupe, and Cicero heard that it fought splendidly and teased him that had he hired it out, two shows would
// have paid for it (Cicero, ad Atticum 4.4a, 4.8). A lanista kept and trained the men; other houses hired them for
// funeral games, on terms the jurists said made the living a hire and the dead a sale (Gaius, Institutes 3.146).
// Great men kept them for politics. Caesar, aedile in 65 BC, gathered so many for his father's funeral games that the
// frightened Senate limited how many any man might keep in Rome, and he showed fewer than he meant: 320 pairs, in
// silver (Suetonius, Iulius 10; Plutarch, Caesar 5; Pliny, Natural History 33.53). He had famous gladiators rescued
// from a hostile crowd and kept for himself, and kept a school at Capua whose men were shared out two to a household
// when the civil war came in 49 (Suetonius, Iulius 26; Caesar, Civil War 1.14; Cicero, ad Atticum 7.14). Cicero's law
// on bribery of 63 BC forbade a man to give gladiators within two years of standing for office, unless a will had
// fixed the day (Cicero, in Vatinium 37; pro Sestio 133). In the fifties Milo's gladiators fought Clodius's gangs in
// the streets (Cassius Dio 39.8). And everyone remembered 73 BC, when seventy-eight of Lentulus Batiatus' gladiators,
// Gauls and Thracians, broke out of his school at Capua with kitchen knives and spits and followed Spartacus
// (Plutarch, Crassus 8; Appian, Civil Wars 1.116). Under the emperors the shows at Rome were Caesar's, given with his
// own schools; private troupes worked the towns of Italy and the provinces, where a senator gave games in memory of
// his wife (Pliny, Letters 6.34). Constantine's edict from Berytus in AD 325 called bloody shows unfit for a time of
// peace (Theodosian Code 15.12.1); the bishops preached against them, and they ended under Honorius about AD 404,
// after the monk Telemachus was killed stopping a fight (Theodoret, Church History 5.26).
// A man who owns the ludus property (data/world.ts) already has its income, its breakouts (turn.ts) and, as a
// senator, the yearly loss of face for it (commerce.ts sordidYearly): this module gives his school a star and a part
// in politics, nothing more. A man who buys a troupe here gets the whole business. A troupe lives in flags, which
// sordidYearly cannot see, and this module adds no yearly loss of its own: a senator loses face when he hires his
// men out for money, a lanista's trade.
import { onThrone } from './whoNow';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick, weightedPick } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, age, fmtMoney, gentes, hasHeld, log, player, sgn, shortName, wearsPurple } from './util';
import { isWard } from './childState';
import { addBond } from './bonds';
import { inRomeNow, stateEnemy } from './presence';
import { scheduleTrial, trialIs, canBeTried } from './courts';
import { enemyOf } from './rivalState';

type Ctx = Record<string, string | number>;

/** From AD 390 nothing stirs: the shows were dying, and Honorius ended them about 404. */
export const END_YEAR = 390;
/** A lanista calls on a man with this much in his strongbox. */
export const OFFER_MIN = 20_000;
export const TROUPES = { small: { men: 20, cost: 20_000, cond: 65 }, large: { men: 40, cost: 36_000, cond: 80 } } as const;
export type TroupeSize = keyof typeof TROUPES;
/** What a lanista pays back for a man in perfect condition. */
export const MAN_VALUE = 900;
/** A show's fee for each man sent, and the price of each man killed or crippled (that part is a sale: Gaius 3.146). */
export const HIRE_PER_MAN = 400;
export const BLOOD_PRICE = 1_000;
/** If every beaten man is to be spared the editor pays less, and a man may die of his wounds all the same. */
export const MISSIO_PAY = 0.6;
export const MISSIO_DEATH = 0.1;
/** Caesar pays half as much again, for men to fight in silver. */
export const CAESAR_PAY = 1.5;
export const STREET_PER_MAN = 250;
/** A school (the ludus property) keeps some sixty men and buys recruits for the dead: each costs it 2 condition. */
export const SCHOOL_MEN = 60;
export const SCHOOL_LOSS = 2;
export const STAR_PRICE = 6_000;
export const RUDIS_WINS = 5;
/** Each month 6% your best man fights somewhere; each fight 10% he falls. */
export const NEWS_CHANCE = 0.06;
export const STAR_FALLS = 0.1;
/** A freed gladiator riding with you when you hunt runaways. */
export const GUARD_BONUS = 0.15;
export const TULLIA_RISK = 0.35;
export const PROSECUTE = 0.5;
export const EVENT_GAP = 12;
export const OFFER_GAP = 60;
const EVENT_CHANCE = 0.05;
const OFFER_CHANCE = 0.01;

const LANISTAE = ['Aulus Numisius Hilarus of Capua', 'Gnaeus Pupius Celer of Capua', 'Titus Vettius Niger of Capua', 'Marcus Ampliatus of Capua', 'Publius Caesius Felix of Ravenna', 'Quintus Satrius Rufus of Praeneste'];
/** Real armatures: Samnites and Gauls in the Republic; Thracians, murmillones and net-men under the emperors. */
const STARS_REPUBLIC: [string, string][] = [['Aeserninus', 'Samnite'], ['Pacius', 'Samnite'], ['Herius', 'Samnite'], ['Segovax', 'Gaul'], ['Viducus', 'Gaul'], ['Atepomarus', 'Gaul'],
  ['Statius', 'Samnite'], ['Minatus', 'Samnite'], ['Novius', 'Samnite'], ['Ovius', 'Samnite'], ['Trebius', 'Samnite'], ['Cavarillus', 'Gaul'], ['Litaviccus', 'Gaul'], ['Epasnactus', 'Gaul'], ['Drappes', 'Gaul']];
const STARS_EMPIRE: [string, string][] = [['Celadus', 'Thracian'], ['Hermes', 'Thracian'], ['Petraites', 'Thracian'], ['Priscus', 'murmillo'], ['Astyanax', 'murmillo'], ['Crescens', 'retiarius'], ['Calendio', 'retiarius']];
const ARMS: Record<string, string> = {
  Samnite: 'a Samnite, with the tall shield, the crested helmet and a greave on his left leg',
  Gaul: 'a Gaul, with the long flat shield of his people',
  Thracian: 'a Thracian, with the little square shield and the curved sword',
  murmillo: 'a murmillo, with the fish on his helmet',
  retiarius: 'a retiarius, net and trident and no helmet, so that the crowd knows his face',
};
const PLACES_REPUBLIC = ['Capua', 'Puteoli', 'Nola', 'Cumae', 'a funeral in the Forum'];
const PLACES_EMPIRE = ['Puteoli', 'Nola', 'Beneventum', 'Capua', 'Verona'];
const HIRE_TOWNS = ['Verona', 'Capua', 'Puteoli', 'Beneventum', 'Ariminum'];

const pct = (p: number) => `${Math.round(p * 100)}%`;
const fmt = (n: number) => fmtMoney(n);
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const empire = (s: GameState) => s.year >= -27;
const christianAge = (s: GameState) => s.year >= 325;

// ————— the troupe, or the school's men —————
export const school = (s: GameState) => s.player.properties.find((p) => p.type === 'ludus');
export const hasTroupe = (s: GameState) => (s.flags.familia ?? 0) > 0;
export const owns = (s: GameState) => hasTroupe(s) || !!school(s);
export const men = (s: GameState) => (hasTroupe(s) ? s.flags.familia ?? 0 : school(s) ? SCHOOL_MEN : 0);
export const condition = (s: GameState) => Math.round(hasTroupe(s) ? s.flags.familiaCond ?? 70 : school(s)?.condition ?? 0);
/** What a lanista pays for the troupe today: its men, and the shape they are in. */
export const saleValue = (s: GameState) => (hasTroupe(s) ? Math.round((men(s) * MAN_VALUE * condition(s)) / 100) : 0);
/** Twenty pairs at most go to a show. */
export const fighters = (s: GameState) => Math.min(men(s), 40);
export const hireFee = (s: GameState) => fighters(s) * HIRE_PER_MAN;
export const missioFee = (s: GameState) => Math.round(hireFee(s) * MISSIO_PAY);
export const caesarFee = (s: GameState) => Math.round(hireFee(s) * CAESAR_PAY);
export const streetFee = (s: GameState) => fighters(s) * STREET_PER_MAN;
/** The beaten man's life is the editor's to give: a worn troupe loses more. */
export const deathOdds = (s: GameState) => clamp(0.25 + ((100 - condition(s)) / 100) * 0.3, 0.25, 0.55);
export const deaths = (s: GameState) => Math.max(1, Math.round(fighters(s) / 10));
/** A month's chance the men break out: men who are badly kept break out more (Plutarch blames Batiatus' cruelty). */
export const breakoutOdds = (cond: number) => 0.0008 + ((100 - clamp(cond, 0, 100)) / 100) * 0.003;
export const yearly = (monthly: number) => 1 - (1 - monthly) ** 12;
export const escapees = (s: GameState) => Math.min(men(s), Math.max(3, Math.round(men(s) / 4)));
export const killed = (s: GameState) => Math.max(1, Math.round(escapees(s) / 3));
export const payoff = (s: GameState) => 2_000 + 200 * escapees(s);
export const huntOdds = (s: GameState) => Math.min(0.95, fx.checkChance(s, 'martial', 10) + (s.sflags.familiaFreed ? GUARD_BONUS : 0));
export const muscle = (s: GameState) => (men(s) >= 30 ? 2 : 1);
export const wins = (s: GameState) => s.flags.familiaWins ?? 0;
export const rudisDue = (s: GameState) => !!s.sflags.familiaStar && wins(s) >= (s.flags.familiaNext ?? RUDIS_WINS);

const townOf = (l?: string) => (l?.includes(' of ') ? l.split(' of ').pop()! : 'Capua');
const lanista = (s: GameState) => (s.sflags.familiaLanista ?? 'the lanista').split(' of ')[0];
/** Capua was Hannibal's from the autumn of 216 BC until it fell in 211 (Livy 23.7, 26.14), and he fought for Nola in 216,
 *  215 and 214 (Livy 23.14-16, 23.44, 24.17): no Roman's gladiators were lodged in the one or shown in the other. */
const shut = (s: Pick<GameState, 'year' | 'month'>, place: string): boolean => {
  const at = s.year * 12 + s.month;
  return (place === 'Capua' && at >= -216 * 12 + 8 && s.year <= -211) || (place === 'Nola' && at >= -216 * 12 + 8 && s.year <= -214);
};
const town = (s: GameState) => { const t = townOf(s.sflags.familiaLanista); return shut(s, t) ? 'Puteoli' : t; };
const home = (s: GameState) => (hasTroupe(s) ? `${lanista(s)}'s school at ${town(s)}` : 'your school');
const from = (s: GameState) => (hasTroupe(s) ? town(s) : 'your school');
const star = (s: GameState) => s.sflags.familiaStar ?? 'your best man';
const starFull = (s: GameState) => (s.sflags.familiaStar ? `${s.sflags.familiaStar} the ${s.sflags.familiaArm ?? 'gladiator'}` : 'your best man');
/** The men the house has not had yet: one who fell, or was sold or freed, does not come again (R570). */
const starsFor = (s: GameState) => {
  const all = (empire(s) ? STARS_EMPIRE : STARS_REPUBLIC).filter(([n]) => n !== s.sflags.familiaFreed && n !== s.sflags.familiaStar), had = (s.sflags.familiaHad ?? '').split(',');
  const fresh = all.filter(([n]) => !had.includes(n));
  return fresh.length ? fresh : all;
};
const placesFor = (s: GameState) => (empire(s) ? PLACES_EMPIRE : PLACES_REPUBLIC).filter((p) => !shut(s, p));
const what = (s: GameState) => (hasTroupe(s) ? 'troupe' : 'school');
const lossHint = (s: GameState, n: number) => (hasTroupe(s) ? `troupe −${n}` : `school condition −${n * SCHOOL_LOSS}`);
const wearHint = (s: GameState, d: number) => `${what(s)} condition ${sgn(d)}`;
const shameHint = (s: GameState) => (player(s).senator ? '; you are a senator, and this is a lanista\'s trade: dignitas −1' : '');
const shame = (s: GameState) => (player(s).senator ? fx.join('Men say a senator has turned lanista', fx.dignitas(s, -1)) : '');
const famOf = (s: GameState, c: Ctx) => { const f = s.families[String(c.fam)]; return f && !f.isPlayer ? f : undefined; };
/** "; the Cornelii +5" for a hint, or nothing when no house is named (relText then changes nothing). */
const houseHint = (s: GameState, c: Ctx, d: number) => { const f = famOf(s, c); return f ? `; the ${gentes(f.nomen)} ${sgn(d)}` : ''; };
const friendOf = (s: GameState, c: Ctx): Person | undefined => { const p = s.people[String(c.pid)]; return p?.alive && !p.exiled ? p : undefined; };
const caesarMan = (s: GameState) => Object.values(s.people).find((p) => p.hist === 'caesar' && p.alive);
const streetKind = (s: GameState) => (s.sflags.gangLead ? 'war' : s.year >= -57 && s.year <= -53 ? 'hire' : undefined);

/** A man who likes you and is of an age to stand for office: he asks to borrow your men for his games. */
export function candidateFriend(s: GameState): Person | undefined {
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.opinion >= 15 && age(s, p) >= 30 && age(s, p) <= 60
    // he comes to the door himself, and has an office still to stand for (R601)
    && !hasHeld(p, 'consul') && !p.currentOffice && !wearsPurple(s, p) && inRomeNow(s, p) && !stateEnemy(s, p))
    .sort((a, b) => b.opinion - a.opinion)[0];
}

/** The whole troupe is gone, sold or dead. A freedman you made stays with you. */
function endTroupe(s: GameState): void {
  for (const k of ['familia', 'familiaCond', 'familiaWins', 'familiaNext']) delete s.flags[k];
  for (const k of ['familiaLanista', 'familiaStar', 'familiaArm']) delete s.sflags[k];
  s.flags.familiaOfferAt = s.stats.monthsPlayed;
}
function clearStar(s: GameState): void {
  if (s.sflags.familiaStar) s.sflags.familiaHad = [s.sflags.familiaHad, s.sflags.familiaStar].filter(Boolean).join(',');
  delete s.sflags.familiaStar; delete s.sflags.familiaArm; delete s.flags.familiaWins; delete s.flags.familiaNext; delete s.flags.familiaRudisSaid;
}
/** The men's condition: a troupe's own, or the school property's (which its income follows). */
function wear(s: GameState, d: number): string {
  if (hasTroupe(s)) {
    const b = condition(s);
    s.flags.familiaCond = clamp(b + d, 0, 100);
    const r = s.flags.familiaCond - b;
    return r ? `troupe condition ${sgn(r)}` : '';
  }
  const pr = school(s);
  if (!pr) return '';
  const b = pr.condition;
  pr.condition = clamp(pr.condition + d, 0, 100);
  const r = Math.round(pr.condition - b);
  return r ? `school condition ${sgn(r)}` : '';
}
/** Men killed or gone: a troupe shrinks (and is no more at none); a school buys recruits, and its condition pays. */
function lose(s: GameState, n: number): string {
  if (n <= 0) return '';
  if (hasTroupe(s)) {
    const left = Math.max(0, (s.flags.familia ?? 0) - n);
    if (!left) { endTroupe(s); return 'your troupe is no more'; }
    s.flags.familia = left;
    return `troupe −${n} (${left} men left)`;
  }
  return wear(s, -n * SCHOOL_LOSS);
}
function relText(s: GameState, c: Ctx, d: number): string {
  const f = famOf(s, c);
  if (!f) return '';
  addRelation(s, f.id, d);
  return `the ${gentes(f.nomen)} ${sgn(d)}`;
}

function newStar(s: GameState): void {
  const [n, a] = pick(s, starsFor(s));
  s.sflags.familiaStar = n; s.sflags.familiaArm = a; s.flags.familiaWins = 0; delete s.flags.familiaNext;
  log(s, `A new favourite at ${home(s)}: ${n}, ${ARMS[a]}. The crowds are learning his name.`, 'info');
}
/** Your best man fights somewhere, and you hear of it. */
function starFights(s: GameState): void {
  const where = pick(s, placesFor(s));
  const n = star(s);
  if (chance(s, STAR_FALLS)) {
    clearStar(s);
    log(s, fx.join(`News from ${from(s)}: ${n} has fallen at ${where}. The crowd turned its thumbs, and the editor did as it asked`, lose(s, 1)), 'bad');
    return;
  }
  s.flags.familiaWins = wins(s) + 1;
  // the first of them is news, and every fifth, and the call for the wooden sword: not each one, beside a death in the house (R545e)
  if (wins(s) !== 1 && wins(s) % 5 !== 0 && !(rudisDue(s) && !s.flags.familiaRudisSaid)) return;
  if (rudisDue(s)) s.flags.familiaRudisSaid = 1;
  log(s, `News from ${from(s)}: ${n} has won${wins(s) > 1 ? ' again' : ''} at ${where}, his ${nth(wins(s))} victory. They chant his name in the taverns.${rudisDue(s) ? ' The crowd has begun to call for the wooden sword.' : ''}`, 'good');
}

export function familiaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled) return;
  if (s.year >= END_YEAR || isWard(s) || !s.player.inRome || age(s, pc) < 18) return;
  const now = s.stats.monthsPlayed;
  if (!owns(s)) {
    if (s.player.money < OFFER_MIN || now - (s.flags.familiaOfferAt ?? -999) < OFFER_GAP || !chance(s, OFFER_CHANCE)) return;
    s.flags.familiaOfferAt = now;
    const [n, a] = pick(s, starsFor(s));
    s.pending.push({ eventId: 'familia_offer', ctx: { lanista: pick(s, LANISTAE), star: n, arm: a } });
    return;
  }
  if (!s.sflags.familiaStar) newStar(s);
  if (hasTroupe(s) && chance(s, breakoutOdds(condition(s)))) {
    s.flags.familiaAt = now;
    s.pending.push({ eventId: 'familia_breakout', ctx: {} });
    return;
  }
  if (chance(s, NEWS_CHANCE)) starFights(s);
  if (!owns(s)) return; // the last man fell
  // 65 BC: Caesar, aedile, hires gladiators from every school in Italy
  if (s.year === -65 && !s.flags.familiaCaesar && chance(s, 0.3)) {
    s.flags.familiaCaesar = 1; s.flags.familiaAt = now;
    const cz = caesarMan(s);
    s.pending.push({ eventId: 'familia_lend', ctx: cz ? { kind: 'caesar', pid: cz.id } : { kind: 'caesar' } });
    return;
  }
  if (now - (s.flags.familiaAt ?? -999) < EVENT_GAP || !chance(s, EVENT_CHANCE)) return;
  const street = streetKind(s);
  const friend = s.year < 14 ? candidateFriend(s) : undefined;
  const kinds: string[] = [];
  if (rudisDue(s)) kinds.push('rudis');
  if (street) kinds.push('streets');
  if (friend) kinds.push('lend');
  if (hasTroupe(s)) kinds.push('hire'); // a school's income is its hiring out (data/world.ts): no second fee here
  const k = weightedPick(s, kinds, (x) => ({ rudis: 3, streets: 2, lend: 1, hire: 2 } as Record<string, number>)[x] ?? 1);
  if (!k) return;
  s.flags.familiaAt = now;
  // the victory that called for the sword is told already (starFights): this is the next one
  if (k === 'rudis' && s.flags.familiaRudisSaid) s.flags.familiaWins = wins(s) + 1;
  if (k === 'rudis') s.pending.push({ eventId: 'familia_rudis', ctx: { where: pick(s, placesFor(s)) } });
  else if (k === 'streets') s.pending.push({ eventId: 'familia_streets', ctx: { kind: street! } });
  else if (k === 'lend') s.pending.push({ eventId: 'familia_lend', ctx: { kind: 'friend', pid: friend!.id } });
  else {
    const fams = Object.values(s.families).filter((f) => !f.isPlayer && f.id !== s.playerFamilyId);
    s.pending.push({ eventId: 'familia_hire', ctx: { fam: fams.length ? pick(s, fams).id : '', town: pick(s, HIRE_TOWNS.filter((p) => !shut(s, p))), n: (s.flags.familiaHireN = (s.flags.familiaHireN ?? 0) + 1) } });
  }
}

/** Sell the troupe back to a lanista: always open (the Self & Household action). */
export function sellTroupe(s: GameState): string {
  if (!hasTroupe(s)) return 'You have no troupe to sell.';
  const v = saleValue(s), n = men(s), who = lanista(s), st = s.sflags.familiaStar;
  endTroupe(s);
  return fx.join(`${cap(who)} sends wagons for all ${n} men${st ? `, ${st} among them,` : ''} counts the scars and pays`, fx.money(s, v));
}

// ————— scenes —————
function offerText(s: GameState, c: Ctx): string {
  const l = String(c.lanista || LANISTAE[0]);
  const name = l.split(' of ')[0], t = townOf(l);
  const a = String(c.arm || 'Samnite');
  const peers = ['patrician', 'nobilis', 'heir'].includes(s.sflags.background) ? 'Men of your rank keep gladiators' : 'Great men keep gladiators';
  const out = [`A lanista from ${t}, ${name}, has heard that you have money. He has a troupe to sell, a familia gladiatoria: men he has bought, fed and trained, ${empire(s) ? 'Thracians and murmillones and a net-man or two' : 'Samnites and Gauls'}, and one of them, ${c.star || 'his best man'}, ${ARMS[a] ?? 'a gladiator'}, the crowd already knows by name. ${peers}, he says: for their own games, for their friends' funerals, for the look of the thing. And a troupe hired out to other men's funerals pays for itself. He would keep and train them at his school for a share of every fee.`];
  if (empire(s)) out.push('The shows at Rome are the emperor\'s now, given with his own schools; a private troupe works the towns of Italy and the provinces, where magistrates and the priests of the emperor\'s cult must give games and pay well for men.');
  else if (s.year > -65) out.push(`Since Caesar's games as aedile the Senate has limited how many gladiators a man may keep in Rome, so yours would stay at ${t}.`);
  if (s.year >= -63 && s.year < 14) out.push('And mind Cicero\'s law of 63: no man may give gladiators within two years of standing for office, unless a dead man\'s will has fixed the day.');
  if (christianAge(s)) out.push(`Constantine's edict from Berytus calls bloody shows unfit for a time of peace, and the bishops preach against the arena; but the towns still want their games, and men like ${name} still sell.`);
  return out.join(' ');
}
const buyHint = (c: Ctx, k: TroupeSize) => {
  const t = TROUPES[k];
  return `−${fmt(t.cost)} denarii; a troupe of ${t.men} men at condition ${t.cond}%, kept at ${townOf(c.lanista ? String(c.lanista) : undefined)}; sold back at once they would fetch ${fmt(Math.round((t.men * MAN_VALUE * t.cond) / 100))}; about ${pct(yearly(breakoutOdds(t.cond)))} a year they break out`;
};
function buy(s: GameState, c: Ctx, k: TroupeSize): string {
  const t = TROUPES[k];
  const [n, a]: [string, string] = c.star ? [String(c.star), String(c.arm || 'Samnite')] : pick(s, starsFor(s));
  s.flags.familia = t.men; s.flags.familiaCond = t.cond; s.flags.familiaWins = 0; delete s.flags.familiaNext;
  s.flags.familiaAt = s.stats.monthsPlayed;
  s.sflags.familiaLanista = String(c.lanista || pick(s, LANISTAE));
  s.sflags.familiaStar = n; s.sflags.familiaArm = a;
  return fx.join(`You buy ${k === 'small' ? 'twenty men' : 'forty of his best'} from ${lanista(s)}. They will live and train at his school at ${town(s)}, and he takes his share of every fee. ${n} the ${a} is yours`, fx.money(s, -t.cost));
}

/** Why a rich man gives his town a show under the emperors, in turn (ctx.n counts the hirings). */
const HIRE_WHY = ['in memory of his wife, as senators do in their home towns', 'to thank the town for a statue that it has voted him', 'for the opening of the baths that he has paid for', 'because he promised them when he was made patron of the place, and has been reminded of it', 'in memory of his father, who left the money for it in his will'];
function hireText(s: GameState, c: Ctx): string {
  const f = famOf(s, c);
  const lead = empire(s)
    ? `${f ? `One of the ${gentes(f.nomen)}` : 'A senator'} is giving games at ${c.town || 'Capua'} ${HIRE_WHY[((Number(c.n) || 1) - 1) % HIRE_WHY.length]}, and his freedman has come to hire your men`
    : `${f ? `The ${gentes(f.nomen)} are burying their father` : 'A great house is burying its father'}, a consular, and will give gladiators in the Forum in his honour, as the great houses do. The steward has come to hire your men`;
  const st = s.sflags.familiaStar ? ` ${starFull(s)} would fight in the last pair, the one the crowd comes for.` : '';
  const late = christianAge(s) ? ' Constantine\'s edict from Berytus calls such shows bloody and unfit for a time of peace, and the bishop preaches against them; but the town wants its games, and the seats are sold.' : '';
  return `${lead}: ${fighters(s)} of them from ${home(s)}, on the usual terms, a fee for the show and ${fmt(BLOOD_PRICE)} denarii for every man killed or crippled (the jurists say that makes the living a hire and the dead a sale).${st}${late}`;
}
const hireHint = (s: GameState, c: Ctx, spare: boolean) => {
  const n = spare ? 1 : deaths(s);
  const risk = spare ? `${pct(MISSIO_DEATH)} a man dies of his wounds all the same` : `${pct(deathOdds(s))} the editor lets the beaten die: ${n} ${n === 1 ? 'man' : 'men'} killed`;
  const won = s.sflags.familiaStar ? `; ${star(s)} fights (his victories +1)` : '';
  return `+${fmt(spare ? missioFee(s) : hireFee(s))} denarii${spare ? '' : ` (${HIRE_PER_MAN} a man)`}; ${risk} (troupe −${n}, and ${n === 1 ? 'his' : 'their'} price paid: +${fmt(n * BLOOD_PRICE)})${won}${houseHint(s, c, spare ? 2 : 5)}${shameHint(s)}`;
};
function hire(s: GameState, c: Ctx, spare: boolean): string {
  const fee = spare ? missioFee(s) : hireFee(s);
  const n = spare ? 1 : deaths(s);
  const died = chance(s, spare ? MISSIO_DEATH : deathOdds(s));
  const lead = died ? (spare ? 'One man dies of his wounds all the same' : `The crowd wants blood and the editor gives it: ${n === 1 ? 'one of your men dies' : `${n} of your men die`} on the sand`)
    : spare ? 'Every beaten man is spared, as agreed, and the crowd grumbles' : 'The editor is generous with mercy, and all your men walk out';
  const out = [fx.money(s, fee)];
  if (s.sflags.familiaStar) { s.flags.familiaWins = wins(s) + 1; out.push(`${star(s)} wins his bout (his ${nth(wins(s))} victory)`); }
  if (died) out.push(`${fx.money(s, n * BLOOD_PRICE)} for the dead`, lose(s, n));
  return fx.join(lead, ...out, relText(s, c, spare ? 2 : 5), shame(s));
}

const caesarText = (s: GameState) => `Gaius Julius Caesar, curule aedile, is giving funeral games for his father, twenty years dead, and his agents are buying and hiring gladiators from every school in Italy: so many that the Senate is frightened, and there is talk of a decree to limit how many any man may keep in Rome. Caesar's freedman is in your atrium. He wants your men from ${home(s)}, to fight in silver armour in the greatest show Rome has seen.`;
function lendText(s: GameState, c: Ctx): string {
  const f = friendOf(s, c);
  const law = s.year >= -63
    ? ' But Cicero\'s law of 63 BC forbids a man to give gladiators within two years of standing for office, unless a dead man\'s will has fixed the day. An uncle of his died last spring, and the will, he says, could be read as asking for games.'
    : ' There is no law against it: half the Senate got there with a show.';
  return `${f ? shortName(f) : 'A friend'} is standing for office next summer and wants to give the people a show before the vote. He has come to ask if he may borrow your men from ${home(s)}.${law}`;
}
const lent = (s: GameState, c: Ctx, op: number, why: string): string[] => {
  const f = friendOf(s, c);
  if (!f) return [wear(s, -5)];
  addBond(s, 'beneficium', f.id, why);
  addOpinion(f, op, 'You lent him your gladiators');
  return ['He owes you (beneficium)', `his opinion ${sgn(op)}`, wear(s, -5)];
};
const notCaesar = (_s: GameState, c: Ctx) => c.kind !== 'caesar';
const isCaesar = (_s: GameState, c: Ctx) => c.kind === 'caesar';

function memory(s: GameState): string {
  if (s.year >= -70) return 'Every farmer in Italy remembers Spartacus, who broke out of Lentulus Batiatus\' school at Capua with seventy-eight men and the cook\'s spits, and took three years to kill.';
  if (s.year >= -73) return 'And Spartacus, who broke out of Lentulus Batiatus\' school at Capua with seventy-eight men and the cook\'s spits, is loose in Italy beating consular armies: every farmer who hears of your runaways thinks of him.';
  if (s.year >= -131) return 'Everyone remembers the slave wars in Sicily, where the slaves of the great estates made a king of their own.';
  if (s.year >= -135) return 'In Sicily the slaves of the great estates have made a king of their own, and the consuls cannot put them down.';
  return 'A slave with a sword is every Roman\'s nightmare.';
}
const warText = (s: GameState) => `${cap(s.sflags.gangLead ?? 'the gang leader')} and his clubs are winning the streets (your men ${s.flags.gang ?? 0}, his ${s.flags.gangFoe ?? 0}). And ${men(s)} trained fighters of yours sit idle at ${home(s)}, a few days down the road.${s.year > -65 ? ' The Senate limits how many gladiators a man may keep in Rome; this year nobody is counting.' : ''}`;
const brawlText = (s: GameState) => `Rome has no police, and this year the quarrels of the Forum are fought in the streets: Publius Clodius with the street clubs of the Subura, and Titus Annius Milo, who has bought gladiators to meet them. Both have sent a man to ask what your men at ${home(s)} would cost by the month.`;
const brawl = (s: GameState, side: 'optimates' | 'populares', who: string): string => {
  const other = side === 'optimates' ? 'populares' : 'optimates';
  return fx.join(`Your men march into Rome by night and take ${who}'s pay. They break heads in the Forum and two of them are carried home on doors`, fx.money(s, streetFee(s)), fx.standing(s, side, 3), fx.standing(s, other, -3), lose(s, 2), shame(s));
};

const EV: Record<string, EventDef> = {
  familia_offer: {
    id: 'familia_offer', image: '💰', title: () => 'A Lanista Calls',
    valid: (s) => !owns(s) && s.year < END_YEAR,
    text: offerText,
    options: [
      { label: 'Buy twenty men.', hint: (_s, c) => buyHint(c, 'small'), blocked: (s) => (s.player.money < TROUPES.small.cost ? `You need ${fmt(TROUPES.small.cost)} denarii` : null), effect: (s, c) => buy(s, c, 'small') },
      { label: 'Buy forty of his best.', hint: (_s, c) => buyHint(c, 'large'), blocked: (s) => (s.player.money < TROUPES.large.cost ? `You need ${fmt(TROUPES.large.cost)} denarii` : null), effect: (s, c) => buy(s, c, 'large') },
      { label: 'Send him away.', hint: () => 'Nothing changes; another lanista may call in a few years', effect: () => 'He bows, unoffended. Men of his trade are used to it.' },
    ],
  },
  familia_hire: {
    id: 'familia_hire', image: '⚔', title: () => 'Gladiators for a Funeral',
    valid: (s) => hasTroupe(s),
    text: hireText,
    options: [
      { label: 'Hire them out on the usual terms.', hint: (s, c) => hireHint(s, c, false), effect: (s, c) => hire(s, c, false) },
      { label: 'Hire them out only if every beaten man is spared.', hint: (s, c) => hireHint(s, c, true), effect: (s, c) => hire(s, c, true) },
      { label: 'Refuse: let them train another season.', hint: (s, c) => `Troupe condition +5${houseHint(s, c, -3)}`,
        effect: (s, c) => fx.join(`${cap(lanista(s))} works them hard through the summer`, wear(s, 5), relText(s, c, -3)) },
    ],
  },
  familia_lend: {
    id: 'familia_lend', image: '🗳', title: (_s, c) => (c.kind === 'caesar' ? 'Caesar Wants Gladiators' : 'Gladiators for a Candidate'),
    valid: (s, c) => owns(s) && (c.kind === 'caesar' || (!!friendOf(s, c) && s.year < 14)),
    text: (s, c) => (c.kind === 'caesar' ? caesarText(s) : lendText(s, c)),
    options: [
      // —— Caesar's games, 65 BC ——
      { label: 'Hire them to Caesar.', hidden: notCaesar, blocked: (_s, c) => (c.kind !== 'caesar' ? 'Not this time' : null),
        hint: (s) => `+${fmt(caesarFee(s))} denarii; ${pct(deathOdds(s))}: ${deaths(s)} ${deaths(s) === 1 ? 'man dies' : 'men die'} in the arena (${lossHint(s, deaths(s))}) and their price is paid (+${fmt(deaths(s) * BLOOD_PRICE)}); the populares +2, the optimates −2${caesarMan(s) ? '; Caesar +10' : ''}${shameHint(s)}`,
        effect: (s) => {
          const fee = caesarFee(s), n = deaths(s), died = chance(s, deathOdds(s));
          const out = [fx.money(s, fee)];
          if (died) out.push(`${n === 1 ? 'One of your men dies' : `${n} of your men die`} in the arena`, fx.money(s, n * BLOOD_PRICE), lose(s, n));
          out.push(fx.standing(s, 'populares', 2), fx.standing(s, 'optimates', -2));
          const cz = caesarMan(s);
          if (cz) { addOpinion(cz, 10, 'You hired him gladiators for his games'); out.push('Caesar +10'); }
          return fx.join('The Senate, frightened by the numbers, limits how many gladiators any man may keep in Rome, and Caesar shows fewer than he meant: three hundred and twenty pairs, in silver, your men among them', ...out, shame(s));
        } },
      { label: 'Refuse him.', hidden: notCaesar, blocked: (_s, c) => (c.kind !== 'caesar' ? 'Not this time' : null),
        hint: (s) => `The optimates +1${caesarMan(s) ? '; Caesar −5' : ''}`,
        effect: (s) => {
          const cz = caesarMan(s);
          if (cz) addOpinion(cz, -5, 'You would not hire him your gladiators');
          return fx.join('Caesar finds his gladiators elsewhere. The Senate\'s men nod to you in the Forum', fx.standing(s, 'optimates', 1), cz ? 'Caesar −5' : '');
        } },
      // —— a friend's candidacy ——
      { label: 'Lend them for his father\'s funeral games, as the will directs.', hidden: (s, c) => c.kind === 'caesar' || s.year < -63,
        blocked: (s, c) => (c.kind === 'caesar' ? 'Not this time' : s.year < -63 ? 'There is no law to get round yet' : null),
        hint: (s) => `He owes you (beneficium: call it in for votes); his opinion +5; ${wearHint(s, -5)}; within the law`,
        effect: (s, c) => fx.join('His father\'s will, it turns out, asked for games. Your men fight at the tomb, the Forum is packed, and the lex Tullia is satisfied', ...lent(s, c, 5, 'your gladiators at his father\'s funeral games')) },
      { label: 'Lend them for his games.', labelFn: (s) => (s.year >= -63 ? 'Lend them openly, and never mind the law.' : 'Lend them for his games.'), hidden: isCaesar,
        blocked: (_s, c) => (c.kind === 'caesar' ? 'Not this time' : null),
        hint: (s) => `He owes you (beneficium: call it in for votes); his opinion +10; ${wearHint(s, -5)}${s.year >= -63 ? `; ${pct(TULLIA_RISK)} his rivals prosecute him under the lex Tullia and read your name out in court (dignitas −4)` : ''}`,
        effect: (s, c) => {
          const out = lent(s, c, 10, 'your gladiators at his games');
          if (s.year >= -63 && chance(s, TULLIA_RISK)) out.push('His rivals prosecute him under the lex Tullia, and your name is read out in court', fx.dignitas(s, -4));
          return fx.join('Your men fight in the Forum under his name, and the crowd cheers him all the way to the voting pens', ...out);
        } },
      { label: 'Refuse.', labelFn: (s) => (s.year >= -63 ? 'Refuse: the lex Tullia forbids it.' : 'Refuse.'), hidden: isCaesar,
        blocked: (_s, c) => (c.kind === 'caesar' ? 'Not this time' : null),
        hint: (s) => `His opinion −5${s.year >= -63 ? '; the optimates +1' : ''}`,
        effect: (s, c) => {
          const f = friendOf(s, c);
          if (f) addOpinion(f, -5, 'You would not lend him your gladiators');
          return fx.join('He takes it with a smile that does not reach his eyes', f ? 'his opinion −5' : '', s.year >= -63 ? fx.standing(s, 'optimates', 1) : '');
        } },
    ],
  },
  familia_rudis: {
    id: 'familia_rudis', image: '🏆', title: () => 'The Wooden Sword',
    valid: (s) => owns(s) && !!s.sflags.familiaStar,
    text: (s, c) => `${cap(starFull(s))} has won again, at ${c.where || town(s)}: his ${nth(wins(s))} victory. This time the crowd will not sit down until he is given the rudis, the wooden sword that means he need never fight again, and the editor turns to look for you: the man is yours to discharge.${empire(s) ? ' A procurator of the emperor\'s school at Rome has already sent to ask his price.' : ''}${christianAge(s) ? ' The bishop preaches against the arena, and half your household goes to his church; they are watching to see what you do.' : ''}`,
    options: [
      { label: 'Free him: the wooden sword, and the freedman\'s cap.', hint: (s) => `Popularity +3, clients +1; ${lossHint(s, 1)}; ${star(s)} becomes your freedman and walks behind you in the street (when you hunt runaways: +${pct(GUARD_BONUS)})`,
        effect: (s) => {
          const n = star(s);
          s.sflags.familiaFreed = n;
          clearStar(s);
          return fx.join(`You raise your hand. ${n} takes the wooden sword, and at the school they shave his head and give him the cap of a freedman. He will not leave you: from now on he walks behind your litter, and men step out of the way`, fx.popularity(s, 3), fx.clients(s, 1), lose(s, 1));
        } },
      { label: 'Keep him: one more season.', hint: (s) => `Popularity −2; ${wearHint(s, 5)} (the young men copy him); he fights on (${pct(STAR_FALLS)} he falls in each fight), and the crowd will call again after 3 more victories`,
        effect: (s) => {
          s.flags.familiaNext = wins(s) + 3;
          return fx.join('You shake your head. The crowd hisses, and the editor sends him back to the school; great men keep their best fighters, and you are a great man', fx.popularity(s, -2), wear(s, 5));
        } },
      { label: 'Sell him.', labelFn: (s) => (onThrone(s) ? 'Send him to your own school at Rome, at the school\'s price.' : empire(s) ? 'Sell him to the emperor\'s school at Rome.' : 'Sell him to the highest bidder in Rome.'),
        hint: (s) => `+${fmt(STAR_PRICE)} denarii; ${lossHint(s, 1)}`,
        effect: (s) => {
          const n = star(s);
          clearStar(s);
          return fx.join(onThrone(s) ? `Your own procurator buys him from you, with your money, and gives you a receipt. ${n} goes to Rome, and fights where you can see him` : empire(s) ? `The procurator pays in new silver, and ${n} goes to Rome to fight for the emperor` : `A great man's agent outbids the rest, and ${n} goes to fight under another man's name`, fx.money(s, STAR_PRICE), lose(s, 1));
        } },
    ],
  },
  familia_breakout: {
    id: 'familia_breakout', image: '⛓', title: (s) => `Breakout at ${town(s)}`,
    valid: (s) => hasTroupe(s),
    text: (s) => `In the night ${escapees(s)} of your men broke out of ${home(s)} with knives from the kitchen and the spits off the fire, killed a guard, and took to the hills. ${memory(s)} The town council has sent a man to ask what you mean to do about them.${christianAge(s) ? ' The bishop calls it God\'s judgement on a trade in blood.' : ''}`,
    options: [
      { label: 'Hunt them down yourself.', hint: (s) => `Martial check ${pct(huntOdds(s))}${s.sflags.familiaFreed ? ` (${s.sflags.familiaFreed}, your freedman, rides with you: +${pct(GUARD_BONUS)})` : ''}: they are taken (troupe −${killed(s)}, killed resisting; dignitas +2); otherwise they get away and burn farms before the militia catches them (troupe −${escapees(s)}, health −10, dignitas −3)`,
        effect: (s) => {
          const k = killed(s), e = escapees(s);
          if (chance(s, huntOdds(s))) return fx.join('You ride them down in the hills with your freedmen and the town\'s young men. The rest come back in chains', lose(s, k), fx.dignitas(s, 2));
          return fx.join('They are always a day ahead of you. Two villas burn before the militia corners them in a quarry', lose(s, e), fx.health(s, -10), fx.dignitas(s, -3));
        } },
      { label: 'Pay off the town and the farmers.', hint: (s) => `−${fmt(payoff(s))} denarii; the town's men hunt them down for you and nobody says a word (troupe −${escapees(s)})`,
        blocked: (s) => (s.player.money < payoff(s) ? `You need ${fmt(payoff(s))} denarii` : null),
        effect: (s) => {
          const p = payoff(s), e = escapees(s);
          return fx.join('The council takes your money, the farmers take theirs, and the runaways are dead in a week', fx.money(s, -p), lose(s, e));
        } },
      { label: 'Leave it to the magistrates.', hint: (s) => `Troupe −${escapees(s)}; dignitas −3${!canBeTried(s) ? '' : `; ${pct(PROSECUTE)} an enemy charges you with violence (de vi): the trial ${trialIs(s)}`}`,
        effect: (s) => {
          const out = [lose(s, escapees(s)), fx.dignitas(s, -3)];
          if (canBeTried(s) && chance(s, PROSECUTE)) {
            const foe = enemyOf(s);
            if (foe) {
              scheduleTrial(s, { charge: 'vis', prosecutorId: foe.id, defendantId: s.playerId, playerRole: 'defendant', strength: 55 });
              out.push(`${shortName(foe)} charges you with violence: the trial ${trialIs(s)}`);
            }
          }
          return fx.join('The praetor sends soldiers, and the soldiers take their time. Men ask in the Forum why you keep killers you cannot hold', ...out);
        } },
    ],
  },
  familia_streets: {
    id: 'familia_streets', image: '🗡', title: (_s, c) => (c.kind === 'war' ? 'Muscle for the Streets' : 'Milo or Clodius'),
    valid: (s, c) => owns(s) && (c.kind !== 'war' || !!s.sflags.gangLead),
    text: (s, c) => (c.kind === 'war' ? warText(s) : brawlText(s)),
    options: [
      { label: 'Bring your gladiators into the city.', hidden: (_s, c) => c.kind !== 'war', blocked: (_s, c) => (c.kind !== 'war' ? 'Not this time' : null),
        hint: (s) => `Your men +${muscle(s)} in the street war; ${wearHint(s, -10)}; ${lossHint(s, 2)} (killed in the streets)`,
        effect: (s) => {
          const m = muscle(s);
          s.flags.gang = (s.flags.gang ?? 0) + m;
          return fx.join(`Your gladiators come up the Appian Way by night and move into the back rooms of your house. The street clubs learn the difference between a butcher with a cleaver and a man trained to kill`, `your men +${m} (now ${s.flags.gang})`, wear(s, -10), lose(s, 2));
        } },
      { label: 'Hire them to Milo.', hidden: (_s, c) => c.kind !== 'hire', blocked: (_s, c) => (c.kind !== 'hire' ? 'Not this time' : null),
        hint: (s) => `+${fmt(streetFee(s))} denarii; the optimates +3, the populares −3; ${lossHint(s, 2)} (killed in the streets)${shameHint(s)}`,
        effect: (s) => brawl(s, 'optimates', 'Milo') },
      { label: 'Hire them to Clodius.', hidden: (_s, c) => c.kind !== 'hire', blocked: (_s, c) => (c.kind !== 'hire' ? 'Not this time' : null),
        hint: (s) => `+${fmt(streetFee(s))} denarii; the populares +3, the optimates −3; ${lossHint(s, 2)} (killed in the streets)${shameHint(s)}`,
        effect: (s) => brawl(s, 'populares', 'Clodius') },
      { label: 'Keep them out of it.', hint: () => 'Nothing changes', effect: (s) => `Your men stay at ${home(s)}. Rome settles its quarrels without them.` },
    ],
  },
};
Object.assign(EVENTS, EV);

ACTIONS.push({
  id: 'sell_familia', name: 'Sell Your Gladiators', category: 'self',
  desc: 'Sell your troupe back to a lanista, every man of it. The price follows how many men you have and the shape they are in.',
  visible: hasTroupe,
  gain: (s) => `+${fmt(saleValue(s))} denarii for ${men(s)} men at condition ${condition(s)}% (${MAN_VALUE} a man in perfect condition). Kept, about ${pct(yearly(breakoutOdds(condition(s))))} a year they break out`,
  run: sellTroupe,
});
