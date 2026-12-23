// The ninth day. A Roman child was not yet fully of the house when it was born: on the dies lustricus, the eighth day
// for a girl and the ninth for a boy, it was purified, given its name and, if freeborn, the bulla or the girl's crescent
// (Plutarch, Roman Questions 102; Macrobius, Saturnalia 1.16.36; a golden bulla for a rich boy, a knot of leather for a
// poor one, Juvenal 5.164-165). Until then the father could still refuse to raise it, and the child was exposed: left
// at the "milk column" in the vegetable market, where infants were brought (Festus p. 105 L), or on the rubbish heaps,
// for whoever would take it up. Romulus, men said, had bound the Romans to raise every son and the first-born of their
// daughters (Dionysius of Halicarnassus 2.15.2); the Twelve Tables let a father put away a deformed child (Cicero, De
// Legibus 3.19); and a man in Alexandria wrote home to his pregnant wife, between greetings and a promise of money, "if
// it is a boy, let it be; if it is a girl, cast it out" (P.Oxy. IV 744, 1 BC). Polybius blamed the Greeks of his day
// for raising only one or two children to leave them rich (36.17). A child might instead be given to a childless
// freedman or freedwoman to be reared as an alumnus, a word that fills the epitaphs of Rome.
//
// The Christians said from the first that exposure was murder (Didache 2.2; Justin, First Apology 27-29, on the girls
// taken up for the brothels; Lactantius, Divine Institutes 6.20). Constantine let whoever took up a child exposed with
// its father's knowledge keep it as slave or as son, and the father could never claim it back (Codex Theodosianus
// 5.9.1, AD 331); Valentinian, Valens and Gratian forbade it: "let every man nourish his own offspring" (Codex Iustinianus
// 8.51.2, AD 374). Before that a child born free stayed free in law: when Pliny asked about the threptoi of Bithynia,
// foundlings born free and raised as slaves, Trajan ruled that they could claim their freedom without repaying the cost
// of their keep (Pliny, Letters 10.65-66). Foundlings carried tokens for that day, the crepundia of the comedies
// (Plautus, Rudens 1154-1171; Cistellaria); in Egypt they were named for the dung-heap they were taken from, Kopreus and
// Kopria (Pomeroy, "Copronyms and the exposure of infants in Egypt", 1986).
//
// What it keeps: flags.expositioAt paces the scene (the head's own, and harmless to keep or clear at a succession).
// A child exposed and taken up, or given to a freedman to raise, leaves the register of people; the house keeps what it
// knew of the child in sflags.expositus_<child id> (kind|sex|birth year|birth month|father|mother|name|where), and
// flags.expositusAt_<child id> is the month of the scene still to come: the foundling with the tokens (12 to 20 years
// on), the alumnus grown (16 to 19), or the denied child at the family tomb (2 to 5 years after the denial). These
// belong to the house, not to the man: a girl exposed by your father comes back to you, her brother. None is cleared at
// a succession.
//
// The birth scene (engine/events.ts 'birth') shows the child laid before the household gods and leaves the naming day
// ahead; this scene is the naming day, and comes only when a hard reason stands behind the question: a frail child, a
// poor house, a second daughter, a crowded nursery. Raising the child is always the first choice offered.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, fmtMoney, fullName, log, netWorth, nextOrdinal, player, rankOf, sgn, shortName, yearLabel, yearsBetween, houseHasMasks } from './util';
import { isWard } from './childState';
import { homeRitesBanned } from './riteLaw';
import { isChristian } from './religionState';
import { christianStatus } from './faithState';
import { favour, merit } from './faith';
import { churchGain } from './episcopus';
import { dowryOf } from './rivalDeals';
import { household } from './householdState';
import { makePerson } from './newgame';
import { PRAENOMINA_M, femaleName } from '../data/names';

type Ctx = Parameters<EventDef['text']>[1];

/** The scene comes in the first months after the birth (the next month or the one after). */
export const WINDOW = 2;
/** Monthly chance, while a newborn with a hard reason behind the question is in the house. */
export const ASK_ODDS = 0.25;
/** Months between two such scenes. */
export const COOLDOWN = 48;
/** A child born this frail (health under it) is the midwife's worry. */
export const WEAK = 75;
/** A house worth less than this is poor. */
export const POOR = 5000;
/** The fourth living child, or more, makes a crowded nursery. */
export const CROWDED = 4;
/** An exposed child taken up alive and raised as a slave: the rest die at the column. */
export const FOUND_ODDS = 0.35;
/** The Church's condemnation in public (Constantine's bishops), Constantine's law on finders, Valentinian's ban. */
export const CHURCH_YEAR = 318;
export const FINDER_YEAR = 331;
/** Trajan's answer to Pliny on the foundlings of Bithynia (Pliny, Letters 10.66). */
const TRAJAN_RULED = 111;
export const LAW_YEAR = 374;
/** Months until the later scenes. */
export const BACK_MIN = 12 * 12;
export const BACK_MAX = 20 * 12;
export const GROWN_MIN = 16 * 12;
export const GROWN_MAX = 19 * 12;
export const MEMORY_MIN = 24;
export const MEMORY_MAX = 60;

// what each choice does, named once so that the hints and the effects cannot drift apart
export const RAISE = { mother: 5, stress: -3 } as const;
export const FOSTER = { cost: 800, mother: -10, stress: 4, clients: 1, loyalty: 20 } as const;
export const EXPOSE = { mother: -25, stress: 10 } as const;
export const CHURCH = { favour: -10, merit: -15 } as const;
export const LAW = { odds: 0.2, dignitas: -8, fine: 3000 } as const;
export const ACK = { mother: 20, stress: -5, opinion: 30, merit: 5 } as const;
export const PAYOFF = { purse: 500, mother: 5, stress: -2 } as const;
export const DENY = { mother: -20, stress: 6 } as const;
export const GROWN = { cost: 1500, clients: 2, stress: -3 } as const;
export const MEMORY = { leave: -2, scrape: 3 } as const;

/** What the man who raised a foundling asks before he lets her go: his costs while the law is on her side; under
 *  Constantine's law, his price for a slave he lawfully owns. */
export const ransom = (s: GameState) => (s.year >= FINDER_YEAR ? 4000 : 1500);

const pct = (x: number) => `${Math.round(x * 100)}%`;
const now = (s: GameState) => s.stats.monthsPlayed;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** hint fragments, joined with semicolons */
const semi = (...parts: string[]) => parts.filter(Boolean).join('; ');
const he = (f: boolean) => (f ? 'she' : 'he');
const him = (f: boolean) => (f ? 'her' : 'him');
const his = (f: boolean) => (f ? 'her' : 'his');
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];

const PLACES = ['a fuller\'s house on the Aventine', 'a grain merchant\'s household at Ostia', 'a wool-dealer\'s house in the Subura', 'a farm in the Sabine hills', 'the house of a slave-dealer by the Saepta'];
const SLAVE_F = ['Threpte', 'Fortunata', 'Kopria', 'Eutychia', 'Tyche'];
const SLAVE_M = ['Threptus', 'Fortunatus', 'Kopreus', 'Eutychus', 'Inventus'];
const FREEDWOMEN = ['Iucunda', 'Helpis', 'Thallusa', 'Prima', 'Hilara', 'Tyche'];
const ALUMNA = ['Fortunata', 'Felicula', 'Hilara', 'Prima', 'Restituta'];
const ALUMNUS = ['Felix', 'Hilarus', 'Fortunatus', 'Successus', 'Faustus'];

// ————————————————— the child, and what the house keeps of a child it gave up —————————————————

const monthsOld = (s: GameState, p: Person) => yearsBetween(p.birthYear, s.year) * 12 + s.month - p.birthMonth;
const livingKids = (s: GameState) => player(s).childrenIds.map((id) => s.people[id]).filter((p): p is Person => !!p?.alive);
/** Still your newborn: alive, of your house, yours, and not yet past the naming day. */
const stillYours = (s: GameState, k: Person) => k.alive && k.familyId === s.playerFamilyId && k.fatherId === s.playerId && player(s).childrenIds.includes(k.id) && monthsOld(s, k) <= WINDOW + 1;
const K = (s: GameState, c: Ctx): Person | undefined => (c.kid ? s.people[String(c.kid)] : undefined);
/** The child's mother, if she lives. */
const motherOf = (s: GameState, k?: Person): Person | undefined => { const m = k?.motherId ? s.people[k.motherId] : undefined; return m?.alive ? m : undefined; };

/** Your child born this month, not yet named, if one is in the house. */
export function newborn(s: GameState): Person | undefined {
  return livingKids(s).find((k) => stillYours(s, k) && monthsOld(s, k) === 0);
}

export type Why = 'weak' | 'poor' | 'daughter' | 'crowded';
/** The hard reason behind the question, if there is one: a frail child, a poor house, a second daughter (Romulus'
 *  law asked only the first), a crowded nursery. A healthy son or first daughter of a house that can feed them: none. */
export function pressureOf(s: GameState, k: Person): Why | undefined {
  if (k.health < WEAK) return 'weak';
  if (netWorth(s) < POOR) return 'poor';
  const kids = livingKids(s);
  if (k.gender === 'f' && kids.some((p) => p.id !== k.id && p.gender === 'f')) return 'daughter';
  if (kids.length >= CROWDED) return 'crowded';
  return undefined;
}

export interface Kept { kind: 'x' | 'a' | 'd'; sex: 'm' | 'f'; by: number; bm: number; father: string; mother: string; name: string; where: string }
const KEY = 'expositus_';
const AT = 'expositusAt_';
/** What the house keeps of a child it gave up: 'x' exposed and taken up, 'a' given to a freedman, 'd' found and denied. */
export function kept(s: GameState, id: string): Kept | undefined {
  const v = s.sflags[KEY + id];
  if (!v) return undefined;
  const [kind, sex, by, bm, father, mother, name, where] = v.split('|');
  return { kind: kind === 'a' ? 'a' : kind === 'd' ? 'd' : 'x', sex: sex === 'm' ? 'm' : 'f', by: Number(by), bm: Number(bm), father, mother, name, where };
}
function keep(s: GameState, id: string, r: Kept, inMonths: number): void {
  s.sflags[KEY + id] = [r.kind, r.sex, r.by, r.bm, r.father, r.mother, r.name, r.where].join('|');
  s.flags[AT + id] = now(s) + inMonths;
}
function forget(s: GameState, id: string): void {
  delete s.sflags[KEY + id];
  delete s.flags[AT + id];
}
/** The month the scene for this child comes due. */
export const dueAt = (s: GameState, id: string): number | undefined => s.flags[AT + id];

/** The child leaves the house and the register: no longer in either parent's list, nor your heir. */
function removeChild(s: GameState, k: Person): void {
  for (const pid of [k.fatherId, k.motherId]) { const p = pid ? s.people[pid] : undefined; if (p) p.childrenIds = p.childrenIds.filter((x) => x !== k.id); }
  if (s.player.heirId === k.id) s.player.heirId = undefined;
  if (k.motherId) s.flags[`bore_${k.motherId}`] = k.birthYear * 12 + (k.birthMonth ?? 0); // she still needs her year between children (family.ts birthTick)
  k.alive = false; // a stale list that still holds the old record passes over it
  delete s.people[k.id];
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
}

const Rk = (s: GameState, c: Ctx) => (c.id ? kept(s, String(c.id)) : undefined);
const keptAge = (s: GameState, r: Kept) => yearsBetween(r.by, s.year) - (s.month < r.bm ? 1 : 0);
const keptMother = (s: GameState, r?: Kept): Person | undefined => { const m = r?.mother ? s.people[r.mother] : undefined; return m?.alive ? m : undefined; };
/** Who the child is to you now: your own child, or your father's. */
function kinWord(s: GameState, r: Kept): string {
  const f = r.sex === 'f';
  if (r.father === s.playerId) return f ? 'daughter' : 'son';
  if (player(s).fatherId === r.father) return f ? 'sister' : 'brother';
  return f ? 'kinswoman' : 'kinsman';
}

/** Bring a child the house gave up back into it, under the house's name. */
function bringHome(s: GameState, r: Kept): Person {
  const fam = s.families[s.playerFamilyId];
  const father = s.people[r.father];
  const mother = s.people[r.mother];
  const male = r.sex === 'm';
  let cognomen = fam.cognomen;
  let praenomen: string | undefined;
  if (male) {
    const used = new Set((father?.childrenIds ?? []).map((id) => s.people[id]?.praenomen));
    const free = PRAENOMINA_M.filter((x) => !used.has(x));
    praenomen = pick(s, free.length ? free : PRAENOMINA_M);
  } else {
    // the ordinal after the last living daughter of the house (engine/util.ts), as a child born now would have
    cognomen = nextOrdinal(s, fam.id, femaleName(fam.nomen));
  }
  const k = makePerson(s, {
    familyId: fam.id, gender: r.sex, birthYear: r.by, birthMonth: r.bm, nomen: male ? fam.nomen : femaleName(fam.nomen), cognomen, praenomen,
    fatherId: father ? father.id : undefined, motherId: mother ? mother.id : undefined, opinion: ACK.opinion, faction: player(s).faction,
  });
  father?.childrenIds.push(k.id);
  mother?.childrenIds.push(k.id);
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
  return k;
}

// ————————————————— the words —————————————————

/** The Church speaks: to a Christian, always; to everyone once the bishops preach in public under Constantine. */
const churchSpeaks = (s: GameState) => isChristian(s) || (s.year >= CHURCH_YEAR && christianStatus(s) >= 3);
const amulet = (s: GameState, f: boolean) => (f ? 'the little crescent, the lunula,' : rankOf(s, player(s)) >= 1 ? 'the golden bulla' : 'a bulla of knotted leather, as the poor wear it,');

function whyWords(s: GameState, c: Ctx, k: Person): string {
  const f = k.gender === 'f';
  switch (String(c.why)) {
    case 'weak': return `${cap(he(f))} is small and weak and will hardly take the breast, and the midwife ${s.player.inRome ? 'does not meet your eye' : 'has little hope'}. The Twelve Tables let a father put away a child born deformed. This one is not deformed, only frail, and frail children often die before their naming day anyway.`;
    case 'poor': return `There are ${fmtMoney(Math.max(0, s.player.money))} denarii in the strongbox. Another child is another mouth${f ? ', and one day a dowry' : ''}, and the poor of Rome do not raise every child they are given.`;
    case 'daughter': return `It is a ${ORD[Math.max(1, livingKids(s).filter((p) => p.gender === 'f').length - 1)] ?? 'second'} daughter. Romulus, they say, bound the Romans to raise every son and the first-born of their daughters, and no more. Men write such things plainly only in letters home: a man in Alexandria once wrote to his wife, between his greetings and a promise to send money, "if it is a boy, let it be; if it is a girl, cast it out."`;
    default: { const n = livingKids(s).length; return `This is your ${ORD[n - 1] ?? `${n}th`} living child. Polybius blamed the Greeks of his day for raising one child or two, to leave them rich; the fathers of the great houses of Rome do the same sums, and say less.`; }
  }
}
function lawWords(s: GameState): string {
  const parts: string[] = [];
  if (isChristian(s)) parts.push('Your bishop says what the Church has said since the apostles: to expose a child is to kill it, and the girls taken up at the column are raised for the brothels.');
  else if (churchSpeaks(s)) parts.push('The bishops now say from every pulpit in Rome that to expose a child is murder.');
  if (s.year >= LAW_YEAR) parts.push(`Since ${LAW_YEAR} the emperors' law forbids it: "let every man nourish his own offspring," and a father who exposes his child must answer for it.`);
  else if (s.year >= FINDER_YEAR) parts.push('By Constantine\'s law, whoever takes up a child exposed with its father\'s knowledge may keep it as slave or as son, as he pleases, and the father can never claim it back.');
  else if (!parts.length) parts.push('No law forbids it, and nobody speaks of it. A slave carries the child before dawn to the milk column in the vegetable market, where infants are left to be found, and someone takes it up, or no one does.');
  return parts.join(' ');
}
const fosterWho = (c: Ctx) => (String(c.fsex) === 'm' ? `your freedman ${c.foster}` : `your freedwoman ${c.foster}`);
const fosterWords = (c: Ctx, f: boolean) => (String(c.fsex) === 'm'
  ? `${cap(fosterWho(c))} and his wife have never had a child of their own, and would take ${him(f)} and raise ${him(f)} as theirs.`
  : `${cap(fosterWho(c))}, a widow without children, would take ${him(f)} and raise ${him(f)} as her own.`);
const churchHint = (s: GameState) => semi(churchSpeaks(s) ? `the Christians' regard ${sgn(CHURCH.favour)}` : '', isChristian(s) ? `standing in the Church ${sgn(churchGain(s, CHURCH.merit))}` : '');
const lawHint = (s: GameState) => (s.year >= LAW_YEAR ? `${pct(LAW.odds)} it comes out, and you answer for it under the law of ${LAW_YEAR}: dignitas ${sgn(LAW.dignitas)}, a fine of ${fmtMoney(LAW.fine)} denarii` : '');
const motherHint = (m: Person | undefined, d: number) => (m ? `${shortName(m)}'s opinion ${sgn(d)}` : '');

// ————————————————— Monthly —————————————————

export function expositioMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled || isWard(s)) return;
  // a child the house gave up, whose day has come (the oldest first); the scene's choice settles or moves the date
  const due = Object.keys(s.flags).filter((k) => k.startsWith(AT) && s.flags[k] <= now(s) && (s.month === 1 || kept(s, k.slice(AT.length))?.kind !== 'd')).sort((a, b) => s.flags[a] - s.flags[b])[0];
  if (due) {
    const id = due.slice(AT.length);
    const r = kept(s, id);
    if (!r) { delete s.flags[due]; return; }
    if (!s.player.inRome) return; // they come to his house, and his house is in Rome: they come when he is there
    s.pending.push({ eventId: r.kind === 'x' ? 'expositio_reditus' : r.kind === 'a' ? 'expositio_alumnus' : 'expositio_memoria', ctx: { id } });
    return;
  }
  if (s.flags.expositioAt !== undefined && now(s) - s.flags.expositioAt < COOLDOWN) return;
}

/** The naming day of a child born this month. Wired in turn.ts straight after the births, so the question comes with
 *  the news of the birth, before anyone has been named: at home after the child is lifted from the floor, and far from
 *  Rome before the letter that says who lifted it and what it was called. */
export function namingDay(s: GameState): void {
  if (s.gameOver || player(s).exiled || isWard(s)) return;
  if (s.flags.expositioAt !== undefined && now(s) - s.flags.expositioAt < COOLDOWN) return;
  const k = newborn(s);
  if (!k) return;
  const why = pressureOf(s, k);
  if (!why || !chance(s, ASK_ODDS)) return;
  s.flags.expositioAt = now(s);
  const freed = household(s).filter((x) => x.freed && !x.id.startsWith('foster_'));
  const x = freed.length ? pick(s, freed) : undefined;
  const told = s.pending.findIndex((e) => e.eventId === 'birth' && e.ctx.childId === k.id);
  s.pending.splice(told < 0 ? s.pending.length : s.player.inRome ? told + 1 : told, 0, { eventId: 'expositio_dies', ctx: { kid: k.id, why, fid: x?.id ?? '', foster: x?.name ?? pick(s, FREEDWOMEN), fsex: x ? 'm' : 'f' } });
}

// ————————————————— Scenes —————————————————

const EV: Record<string, EventDef> = {
  expositio_dies: {
    id: 'expositio_dies', image: '🕯', title: (s, c) => (K(s, c)?.gender === 'f' ? 'The Eighth Day' : 'The Ninth Day'),
    valid: (s, c) => { const k = K(s, c); return !!k && stillYours(s, k); },
    text: (s, c) => {
      const k = K(s, c);
      if (!k) return '';
      const f = k.gender === 'f';
      const m = motherOf(s, k);
      const open = s.player.inRome
        ? `${shortName(k)} has lived ${f ? 'seven' : 'eight'} days. Tomorrow is the ${f ? 'eighth' : 'ninth'} day, the dies lustricus: the household gathers at the hearth, the child is purified and given ${his(f)} name, and ${amulet(s, f)} is hung round ${his(f)} neck. From that day ${he(f)} is a child of the house. Until then the old custom leaves the father one thing to decide, and nobody in the house will ask it aloud.`
        : `A letter from ${m ? shortName(m) : 'your steward'} reaches you far from Rome. The child, ${shortName(k)}, was born ${f ? 'seven' : 'eight'} days before it was written, and the naming day is at hand: ${m ? 'she asks what is to be done, as wives write to husbands who are away' : 'he asks what is to be done'}.`;
      return `${open}\n\n${whyWords(s, c, k)}\n\n${lawWords(s)}\n\n${fosterWords(c, f)}`;
    },
    options: [
      { label: 'Raise the child: hold the naming day.',
        labelFn: (s, c) => `Raise ${him(K(s, c)?.gender === 'f')}: hold the naming day.`,
        hint: (s, c) => {
          const k = K(s, c); const f = k?.gender === 'f';
          return semi(`${k ? shortName(k) : 'The child'} is named and raised as a child of the house${f ? `, with a dowry to be found for her (a twentieth of your money, at least 1,000 denarii: ${fmtMoney(dowryOf(s))} denarii today)` : ''}`,
            motherHint(motherOf(s, k), RAISE.mother), `stress ${sgn(RAISE.stress)}`);
        },
        effect: (s, c) => {
          const k = K(s, c)!; const f = k.gender === 'f'; const m = motherOf(s, k);
          if (m) addOpinion(m, RAISE.mother, 'You raised our child');
          return fx.join(`On the ${f ? 'eighth' : 'ninth'} day the household gathers at the hearth. The child is washed and named ${fullName(k)}, and ${amulet(s, f)} is hung round ${his(f)} neck${m ? `, and ${shortName(m)} holds ${him(f)} up ${homeRitesBanned(s) || isChristian(s) ? 'for all of them to see' : 'to the household gods'}` : ''}`,
            motherHint(m, RAISE.mother), fx.stress(s, RAISE.stress));
        } },
      { label: 'Give the child to a childless freedman to raise.',
        labelFn: (s, c) => `Give ${him(K(s, c)?.gender === 'f')} to ${c.foster ?? 'a freedman of the house'}, to raise as ${String(c.fsex) === 'm' ? 'theirs' : 'her own'}.`,
        hint: (s, c) => {
          const k = K(s, c); const f = k?.gender === 'f';
          const x = c.fid ? household(s).find((y) => y.id === String(c.fid)) : undefined;
          return semi(`−${fmtMoney(FOSTER.cost)} denarii for ${his(f)} keep`, `${he(f)} leaves your house and your line, and grows up free in ${c.foster ?? 'the freedman'}'s house as a client of yours; you will see ${him(f)} again when ${he(f)} is grown`,
            x ? `${x.name}'s loyalty +${FOSTER.loyalty}` : '', motherHint(motherOf(s, k), FOSTER.mother), `stress ${sgn(FOSTER.stress)}`, `clients ${sgn(FOSTER.clients)}`);
        },
        blocked: (s) => (s.player.money < FOSTER.cost ? `You need ${fmtMoney(FOSTER.cost)} denarii for the child's keep.` : null),
        effect: (s, c) => {
          const k = K(s, c)!; const f = k.gender === 'f'; const m = motherOf(s, k);
          const fam = s.families[s.playerFamilyId];
          // a freedman's household carries its patron's name: the child grows up bearing yours after all
          const name = f ? `${femaleName(fam.nomen)} ${pick(s, ALUMNA)}` : `${pick(s, PRAENOMINA_M)} ${fam.nomen} ${pick(s, ALUMNUS)}`;
          const x = c.fid ? household(s).find((y) => y.id === String(c.fid)) : undefined;
          if (x) x.loyalty = Math.min(100, x.loyalty + FOSTER.loyalty);
          if (m) addOpinion(m, FOSTER.mother, 'You gave our child away');
          keep(s, k.id, { kind: 'a', sex: k.gender, by: k.birthYear, bm: k.birthMonth, father: s.playerId, mother: k.motherId ?? '', name, where: fosterWho(c) }, randInt(s, GROWN_MIN, GROWN_MAX));
          removeChild(s, k);
          log(s, `${cap(fosterWho(c))} takes your newborn ${f ? 'daughter' : 'son'} to raise as ${name}.`, 'family');
          return fx.join(`${cap(fosterWho(c))} carries ${him(f)} away in a basket lined with ${m ? `${shortName(m)}'s shawl` : 'a good shawl'}, with a purse for ${his(f)} keep. ${cap(he(f))} will grow up as ${name}: a freedman's family carries its patron's name`,
            fx.money(s, -FOSTER.cost), x ? `${x.name}'s loyalty +${FOSTER.loyalty}` : '', motherHint(m, FOSTER.mother), fx.stress(s, FOSTER.stress), fx.clients(s, FOSTER.clients));
        } },
      { label: 'Have the child exposed at the milk column.',
        labelFn: (s, c) => `Have ${him(K(s, c)?.gender === 'f')} exposed at the milk column.`,
        hint: (s, c) => {
          const k = K(s, c); const f = k?.gender === 'f';
          return semi(`${cap(he(f))} leaves your house: ${pct(FOUND_ODDS)} someone takes ${him(f)} up and raises ${him(f)} as a slave; otherwise ${he(f)} dies there`,
            motherHint(motherOf(s, k), EXPOSE.mother), `stress ${sgn(EXPOSE.stress)}`, churchHint(s), lawHint(s));
        },
        effect: (s, c) => {
          const k = K(s, c)!; const f = k.gender === 'f'; const m = motherOf(s, k);
          if (chance(s, FOUND_ODDS)) keep(s, k.id, { kind: 'x', sex: k.gender, by: k.birthYear, bm: k.birthMonth, father: s.playerId, mother: k.motherId ?? '', name: pick(s, f ? SLAVE_F : SLAVE_M), where: String(randInt(s, 0, PLACES.length - 1)) }, randInt(s, BACK_MIN, BACK_MAX));
          if (m) addOpinion(m, EXPOSE.mother, 'You exposed our child');
          removeChild(s, k);
          log(s, `Your newborn ${f ? 'daughter' : 'son'} is exposed at the milk column.`, 'family');
          const parts = [`${s.player.inRome ? '' : 'Your answer goes back to Rome with the courier. '}Before dawn a slave carries ${him(f)} to the milk column in the vegetable market, wrapped warm, with a little rattle and a ring tied into the swaddling, as is always done, in case. By noon the basket is gone. Whether anyone took ${him(f)} up you will not know, unless one day ${he(f)} comes back`,
            motherHint(m, EXPOSE.mother), fx.stress(s, EXPOSE.stress)];
          if (churchSpeaks(s)) parts.push(favour(s, CHURCH.favour));
          if (isChristian(s)) parts.push(merit(s, CHURCH.merit));
          if (s.year >= LAW_YEAR && chance(s, LAW.odds)) parts.push('A neighbour\'s slave saw the basket go out, and the matter comes before the prefect', fx.dignitas(s, LAW.dignitas), fx.money(s, -LAW.fine));
          return fx.join(...parts);
        } },
    ],
  },
  expositio_reditus: {
    id: 'expositio_reditus', image: '💍', title: () => 'The Tokens',
    valid: (s, c) => !!Rk(s, c),
    text: (s, c) => {
      const r = Rk(s, c);
      if (!r) return '';
      const f = r.sex === 'f';
      const m = keptMother(s, r);
      const kin = kinWord(s, r);
      const by = s.people[r.father];
      const who = r.father === s.playerId ? `the child you had exposed in ${yearLabel(r.by)}, the year ${he(f)} was born` : `the child ${by ? shortName(by) : 'your father'} had exposed in ${yearLabel(r.by)}`;
      const law = s.year >= FINDER_YEAR
        ? `By Constantine's law the man who took ${him(f)} up may keep ${him(f)} as slave or as child, as he likes, and whoever exposed ${him(f)} can never claim ${him(f)} back. Only he can set ${him(f)} free, and he names his price: ${fmtMoney(ransom(s))} denarii.`
        : `In law ${he(f)} was born free, and exposure does not make a slave of a free child${s.year >= TRAJAN_RULED ? ': Trajan ruled that such foundlings may claim their freedom without paying back the cost of their keep' : ''}. But the man who raised ${him(f)} will fight the claim through every court in Rome unless he is paid for his years: ${fmtMoney(ransom(s))} denarii, the advocates say.`;
      const place = PLACES[Number(r.where)] ?? PLACES[0];
      return `${place.startsWith('a farm') ? 'On' : 'In'} ${place} there is a ${f ? 'girl' : 'young man'} of about ${keptAge(s, r)} called ${r.name}, a slave since ${he(f)} was found, who has been showing a little box of tokens to anyone who will listen, as foundlings do: a tin rattle, a silver crescent, and a ring with a chipped red stone. Your steward knows the ring. ${cap(he(f))} is your ${kin}: ${who}.${m ? ` ${shortName(m)} has held the ring in her hand, and has not spoken since.` : ''}\n\n${law}`;
    },
    options: [
      { label: 'Acknowledge the child: buy the freedom, and bring the child home.',
        labelFn: (s, c) => { const f = Rk(s, c)?.sex === 'f'; return `Acknowledge ${him(f)}: buy ${his(f)} freedom, and bring ${him(f)} home.`; },
        hint: (s, c) => {
          const r = Rk(s, c); const f = r?.sex === 'f';
          return semi(`−${fmtMoney(ransom(s))} denarii`, `${he(f)} joins your house as your ${r ? kinWord(s, r) : 'kin'}${r ? `, ${keptAge(s, r)}` : ''}${f ? ', and will need a dowry to marry (a twentieth of your money, at least 1,000 denarii)' : ', and stands in your line of heirs by his age'}`,
            `${his(f)} opinion of you starts at ${ACK.opinion}`, motherHint(keptMother(s, r), ACK.mother), `stress ${sgn(ACK.stress)}`, isChristian(s) ? `standing in the Church ${sgn(churchGain(s, ACK.merit))}` : '');
        },
        blocked: (s) => (s.player.money < ransom(s) ? `You need ${fmtMoney(ransom(s))} denarii.` : null),
        effect: (s, c) => {
          const id = String(c.id); const r = Rk(s, c)!; const f = r.sex === 'f'; const m = keptMother(s, r);
          const kin = kinWord(s, r);
          const paid = fx.money(s, -ransom(s));
          const k = bringHome(s, r);
          forget(s, id);
          if (m) addOpinion(m, ACK.mother, 'You brought our child home');
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(k)}, exposed at birth in ${yearLabel(r.by)}, was found and acknowledged.`);
          log(s, `${r.name}, the foundling with the ring, comes home as ${fullName(k)}.`, 'family');
          return fx.join(`The man who raised ${him(f)} takes the money and signs the tablets. ${r.name} walks into your atrium in a borrowed dress${f ? '' : ' and a borrowed toga'}, looks at ${houseHasMasks(s) ? 'the masks' : 'the household gods'} a long time, and is ${fullName(k)}, your ${kin}`,
            paid, `${his(f)} opinion of you ${k.opinion}`, motherHint(m, ACK.mother), fx.stress(s, ACK.stress), isChristian(s) ? merit(s, ACK.merit) : '');
        } },
      { label: 'Buy the freedom, and give a purse, but not your name.',
        labelFn: (s, c) => { const f = Rk(s, c)?.sex === 'f'; return `Buy ${his(f)} freedom and give ${him(f)} a purse, but not your name.`; },
        hint: (s, c) => {
          const r = Rk(s, c); const f = r?.sex === 'f';
          return semi(`−${fmtMoney(ransom(s) + PAYOFF.purse)} denarii (${fmtMoney(ransom(s))} denarii for ${his(f)} freedom, ${fmtMoney(PAYOFF.purse)} denarii for ${him(f)})`, `${he(f)} goes free, with no claim on your house`, motherHint(keptMother(s, r), PAYOFF.mother), `stress ${sgn(PAYOFF.stress)}`);
        },
        blocked: (s) => (s.player.money < ransom(s) + PAYOFF.purse ? `You need ${fmtMoney(ransom(s) + PAYOFF.purse)} denarii.` : null),
        effect: (s, c) => {
          const r = Rk(s, c)!; const f = r.sex === 'f'; const m = keptMother(s, r);
          forget(s, String(c.id));
          if (m) addOpinion(m, PAYOFF.mother, 'You at least set our child free');
          return fx.join(`Your steward pays for ${his(f)} freedom and puts a purse in ${his(f)} hand. ${r.name} goes out of the praetor's court free, with a cap of felt and no name but ${his(f)} own`,
            fx.money(s, -(ransom(s) + PAYOFF.purse)), motherHint(m, PAYOFF.mother), fx.stress(s, PAYOFF.stress));
        } },
      { label: 'Deny the child: a ring proves nothing.',
        labelFn: (s, c) => `Deny ${him(Rk(s, c)?.sex === 'f')}: a ring proves nothing.`,
        hint: (s, c) => { const r = Rk(s, c); const f = r?.sex === 'f'; return semi('No cost', motherHint(keptMother(s, r), DENY.mother), `stress ${sgn(DENY.stress)}`, `${he(f)} stays where ${he(f)} is, and will remember it`); },
        effect: (s, c) => {
          const id = String(c.id); const r = Rk(s, c)!; const f = r.sex === 'f'; const m = keptMother(s, r);
          keep(s, id, { ...r, kind: 'd' }, randInt(s, MEMORY_MIN, MEMORY_MAX));
          if (m) addOpinion(m, DENY.mother, 'You denied our child');
          return fx.join(`Your steward tells the man that the ring is a common sort, and that your house has lost no child. ${r.name} hears it in the street, and does not argue. ${cap(he(f))} looks once at your door, and goes`,
            motherHint(m, DENY.mother), fx.stress(s, DENY.stress));
        } },
    ],
  },
  expositio_memoria: {
    id: 'expositio_memoria', image: '💐', title: () => 'Violets on the Tomb',
    valid: (s, c) => !!Rk(s, c),
    text: (s, c) => {
      const r = Rk(s, c);
      if (!r) return '';
      const f = r.sex === 'f';
      const day = isChristian(s) ? 'On the day your house takes flowers to its dead' : 'At the Parentalia, when every house carries wine and violets out to its dead,';
      return `${day} your steward comes back from the family tomb on the road out of the city with a story. Someone had been there before him: ${r.name}, the ${f ? 'girl' : 'young man'} with the ring, free now, by the will of the man who raised ${him(f)}. ${cap(he(f))} left violets on the step, and scratched a line into the plaster by the door: TO MY PARENTS, WHO DID NOT KNOW ME.`;
    },
    options: [
      { label: 'Leave the violets where they lie.', hint: () => `Stress ${sgn(MEMORY.leave)}`,
        effect: (s, c) => { forget(s, String(c.id)); return fx.join('The violets wither on the step, and nobody sweeps them away', fx.stress(s, MEMORY.leave)); } },
      { label: 'Have the line scraped from the plaster.', hint: () => `Stress ${sgn(MEMORY.scrape)}`,
        effect: (s, c) => { forget(s, String(c.id)); return fx.join('A slave scrapes the plaster clean. You can still read it when the light is low', fx.stress(s, MEMORY.scrape)); } },
    ],
  },
  expositio_alumnus: {
    id: 'expositio_alumnus', image: '🧺', title: (s, c) => `${Rk(s, c)?.name ?? 'The Child'} Is Grown`,
    valid: (s, c) => !!Rk(s, c),
    text: (s, c) => {
      const r = Rk(s, c);
      if (!r) return '';
      const f = r.sex === 'f';
      const m = keptMother(s, r);
      const mine = r.father === s.playerId;
      const tie = mine ? '' : ` ${cap(he(f))} is your father's child, given away before ${he(f)} had a name; ${r.where} has kept the secret for your house.`;
      return `${cap(r.where)} brings ${r.name} to your morning salutation, as clients bring their children to their patron: ${keptAge(s, r)} years old${m ? `, with ${shortName(m)}'s eyes` : ''}. ${cap(he(f))} greets you as patron, and does not know ${he(f)} is anything more.${tie}\n\n${f ? 'She is of an age to marry, and a freedman\'s daughter marries as well as her dowry allows.' : 'He is of an age to be set up in a trade, and a freedman\'s son goes as far as his patron sends him.'}`;
    },
    options: [
      { label: 'Give a dowry, or set the young man up in a trade, and take the child among your clients.',
        labelFn: (s, c) => (Rk(s, c)?.sex === 'f' ? 'Give her a dowry for a good marriage, and take her husband among your clients.' : 'Set him up in a trade, and take him among your clients.'),
        hint: () => semi(`−${fmtMoney(GROWN.cost)} denarii`, `clients ${sgn(GROWN.clients)}`, `stress ${sgn(GROWN.stress)}`),
        blocked: (s) => (s.player.money < GROWN.cost ? `You need ${fmtMoney(GROWN.cost)} denarii.` : null),
        effect: (s, c) => {
          const r = Rk(s, c)!; const f = r.sex === 'f';
          forget(s, String(c.id));
          return fx.join(f ? `${r.name} marries a baker's son from the Aventine, with a chest of linen and a dowry nobody in the street can explain. You stand at the back of the wedding` : `${r.name} gets a fuller's shop by the Tiber, a stake in a grain barge, and your name to borrow on. He comes to your door every morning after`,
            fx.money(s, -GROWN.cost), fx.clients(s, GROWN.clients), fx.stress(s, GROWN.stress));
        } },
      { label: 'Greet the child kindly, and keep your secret.',
        labelFn: (s, c) => `Greet ${him(Rk(s, c)?.sex === 'f')} kindly, and keep your secret.`,
        hint: (s, c) => `No cost; ${he(Rk(s, c)?.sex === 'f')} goes on not knowing`,
        effect: (s, c) => { const r = Rk(s, c)!; forget(s, String(c.id)); return `You ask after ${r.where}'s health, and give ${r.name} a coin from the morning's purse, as you give every client's child.`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
