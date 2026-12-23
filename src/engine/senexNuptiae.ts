// The old man's second family. Cato the Censor, a widower past seventy with a grown son and a daughter-in-law under
// his roof, walked down to the Forum one morning and asked Salonius, who had been his under-clerk, whether he had found
// a husband for his daughter; told no, he said he had found him a son-in-law, unless the man's age was against him.
// His son asked whether he had given offence, that his father brought a stepmother into the house; "Far from it," Cato
// said, "I only wish to leave more sons like you to the state." The son said nothing, and looked it (Plutarch, Cato the
// Elder 24). Past eighty, Cato had a son by her, called Salonianus after his mother (Pliny, Natural History 7.62;
// Plutarch, Cato the Elder 24, 27). Other old men chose otherwise: Vespasian, widowed, took back Antonia's freedwoman
// Caenis and kept her as all but a wife (Suetonius, Vespasian 3), and Marcus Aurelius took his late wife's steward's
// daughter as a concubine rather than put a stepmother over so many children (Historia Augusta, Marcus 29.10).
// A second son was a second share. A father could leave his estate as he liked, but a son passed over with nothing
// could ask the Hundred Men to break the will as undutiful (the querela inofficiosi testamenti, Digest 5.2); a son left
// a quarter of what the law would have given him without a will could not. A ward suing the brother who was his own
// guardian was given a guardian for the suit by the praetor (Gaius, Institutes 1.184).
//
// The marriage to a house's daughter goes through engine/family.ts#marry; a clerk's or client's daughter has no house
// in the lists for marry() to ally, so she is wed here the same way minus the alliance. Births are family.ts#birthTick's
// (a wife under 35 bears whatever the husband's age); the dowry is engine/dos.ts's, which watches every marriage of the
// head of the house and gives the widow it back from his heirs. The will clauses feed engine/decisionState.ts#applyWill
// (willDisinherit) and the will_contested suit in engine/events.ts; the legacy or share is paid here, by the heir, once
// the old man is dead. This module notices the succession itself (sflags.senexOf is the old man's id) and clears its own
// keys then: playerDies must NOT clear them, or the will is never carried out.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt } from './rng';
import { addOpinion, age, fmtMoney, fullName, gentes, log, player, shortName, stat, WED_AGE } from './util';
import { PRAENOMINA_M, femaleName } from '../data/names';
import { currentHeir, marry } from './family';
import { makePerson } from './newgame';
import { fertilityBoost } from './decisionState';
import { dowryEstimate } from './dos';
import { recordDowry } from './dowryState';
import { aetasQuiet } from './oldAgeState';
import * as fx from './effects';

type Ctx = Record<string, string | number>;

/** A widower of this age or more is an old man taking a young wife. */
export const SENEX_AGE = 55;
export const SENEX_MAX_AGE = 85;
export const HEIR_GROWN = 18;
/** Monthly chance of the offer, and months before another if he stayed alone. */
export const BRIDE_CHANCE = 0.012;
export const BRIDE_GAP = 60;
export const NOVERCA_CHANCE = 0.02;

// —— the bride ——
export const HEIR_WED = -20;
export const WED_DIGNITAS = -2;
export const WED_STRESS = -5;
/** a clerk's or client's family, and their friends, now count themselves yours */
export const KIN_CLIENTS = 3;
/** engine/dos.ts's dowry for a bride with no house in the lists (its floor), so dos.ts tracks the same sum */
export const HUMBLE_DOWRY = 2000;
/** what engine/family.ts#marry does for a house that marries its daughter into yours */
export const MARRY_HOUSE = 30;
export const MARRY_KIN = 15;
export const MARRY_HER = 20;
export const CONC_COST = 1000;
export const CONC_STRESS = -5;
export const HEIR_CONC = 5;
export const HEIR_ALONE = 5;
export const ALONE_DIGNITAS = 1;
export const ALONE_STRESS = 3;

// —— the late son and the will ——
export const LEGACY_SHARE = 1 / 8;
export const TRIENS_SHARE = 1 / 3;
export const SON_CLAUSE = { legacy: { heir: -5, mom: 15 }, triens: { heir: -15, mom: 25 }, cut: { heir: 10, mom: -25 } } as const;
/** A child cut out of the will while still a boy: his mother brings the suit for him this often, if she outlives his father. */
export const QUERELA_ODDS = 0.6;
export const WILL_PAID = { boy: 20, mom: 15, dignitas: 2 } as const;
export const PRESS_WON = { boy: -15, mom: -20 } as const;
export const PRESS_LOST = { boy: -20, mom: -25, dignitas: -3 } as const;
export const SETTLE = { boy: 20, mom: 20 } as const;
export const DEFEND_MOM = -15;

// —— the stepmother and the son ——
export const NOV_WIFE = { wife: 15, heir: -15 } as const;
export const NOV_SON = { heir: 10, wife: -20 } as const;
export const NOV_PEACE = { both: 10, stress: -3 } as const;
export const NOV_WAR = { both: -5, stress: 5 } as const;
export const NOV_HOUSE = { cost: 3000, both: 5, stress: -4 } as const;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const sg = (d: number) => (d > 0 ? `+${d}` : `−${Math.abs(d)}`);
const round100 = (x: number) => Math.round(x / 100) * 100;
const now = (s: GameState) => s.stats.monthsPlayed;
const am = (s: GameState) => s.year * 12 + s.month;

/** A child within a year by a wife under 35, as engine/family.ts#birthTick rolls it each month (4.5% × your health). */
export const yearlyChildOdds = (s: GameState) => 1 - Math.pow(1 - clamp(0.045 * (player(s).health / 100) * fertilityBoost(s), 0, 1), 12);
/** A share of what the heir holds now (the estate, once the old man is dead), in round hundreds. */
export const shareSum = (s: GameState, share: number) => round100(Math.max(0, s.player.money) * share);
/** Pressing the widow to take less: your intrigue. */
export const pressOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 10);
/** Making the stepmother and the son keep the peace: your stewardship of the house. */
export const peaceOdds = (s: GameState) => fx.checkChance(s, 'stewardship', 9);
/** Your chance before the Hundred Men, reckoned as engine/events.ts will_contested reckons it (tests/senexNuptiae.test.ts keeps them equal). */
export const courtOdds = (s: GameState) => clamp(0.45 + stat(player(s), 'oratory') * 0.025, 0.1, 0.9);

/** The grown son who expects to inherit: your own son, of age, not the boy `except`. */
export function grownHeir(s: GameState, except?: string): Person | undefined {
  const h = currentHeir(s);
  return h && h.alive && h.id !== except && player(s).childrenIds.includes(h.id) && age(s, h) >= HEIR_GROWN ? h : undefined;
}

/** He buried the mother of his children, and has not married again. */
function widower(s: GameState): boolean {
  const pc = player(s);
  if (pc.spouseId) return false;
  return pc.childrenIds.some((id) => { const m = s.people[s.people[id]?.motherId ?? '']; return !!m && !m.alive && m.familyId === s.playerFamilyId; });
}

export function brideEligible(s: GameState): boolean {
  const pc = player(s);
  const a = age(s, pc);
  return pc.gender === 'm' && a >= SENEX_AGE && a <= SENEX_MAX_AGE && s.player.inRome && !s.sflags.senexWife && !s.sflags.senexConc && widower(s) && !!grownHeir(s);
}

/** Daughters of lesser houses, young, unpromised, whose fathers would like a seat at your table. */
function lesserBrides(s: GameState): Person[] {
  const mine = s.families[s.playerFamilyId].prestige;
  return Object.values(s.people).filter((p) => {
    if (!p.alive || p.gender !== 'f' || p.spouseId || p.betrothedTo || p.vestal !== undefined || p.hist || p.exiled) return false;
    const f = s.families[p.familyId];
    if (!f || f.isPlayer || f.prestige >= mine || f.relation < -20 || s.sflags.nemesis === f.id) return false;
    const a = age(s, p);
    return a >= WED_AGE && a <= 25;
  });
}

const HUMBLE_NOMINA = ['Salonius', 'Titinius', 'Vettius', 'Fannius', 'Aufidius', 'Seius', 'Herennius', 'Numisius', 'Otacilius', 'Saufeius', 'Tettius', 'Rubrius'];
/** A clerk's or client's name that no house in the lists bears (so engine/dos.ts finds no great house behind her dowry). */
function humbleNomina(s: GameState): string[] {
  const taken = new Set(Object.values(s.families).map((f) => femaleName(f.nomen)));
  for (const p of Object.values(s.people)) if (p.alive && p.gender === 'f' && p.familyId === s.playerFamilyId) taken.add(p.nomen);
  return HUMBLE_NOMINA.filter((n) => !taken.has(femaleName(n)));
}

const wifeNow = (s: GameState): Person | undefined => { const w = s.sflags.senexWife ? s.people[s.sflags.senexWife] : undefined; return w?.alive && player(s).spouseId === w.id ? w : undefined; };
const agnomen = (mother: Person) => (mother.nomen.endsWith('ia') ? mother.nomen.slice(0, -1) + 'anus' : mother.nomen.replace(/a$/, '') + 'ianus');
const listOf = (x?: string) => (x ?? '').split(',').filter(Boolean);

function clearKeys(s: GameState): void {
  for (const k of ['senexOf', 'senexWife', 'senexConc', 'senexSon', 'senexClause']) delete s.sflags[k];
  for (const k of ['senexAt', 'novercaSeen']) delete s.flags[k];
}

/** The old man is dead and his heir holds the house: carry out what his will said of the boy. */
function settle(s: GameState): void {
  const boy = s.sflags.senexSon ? s.people[s.sflags.senexSon] : undefined;
  const mom = s.sflags.senexWife ? s.people[s.sflags.senexWife] : undefined;
  const clause = s.sflags.senexClause;
  clearKeys(s);
  if (!boy?.alive || boy.id === s.playerId || boy.familyId !== s.playerFamilyId) return;
  if (clause === 'legacy' || clause === 'triens') {
    const sum = shareSum(s, clause === 'triens' ? TRIENS_SHARE : LEGACY_SHARE);
    if (sum > 0) s.pending.push({ eventId: 'senex_will', ctx: { boy: boy.id, wid: mom?.id ?? '', clause, sum } });
    return;
  }
  // a grown son cut out sues for himself (engine/decisionState.ts#applyWill sends will_contested); a boy needs his mother
  if (clause === 'cut' && boy.birthYear > s.year - 18 && mom?.alive && chance(s, QUERELA_ODDS)) {
    s.pending.push({ eventId: 'senex_querela', ctx: { boy: boy.id, wid: mom.id, sum: shareSum(s, LEGACY_SHARE) } });
  }
}

export function senexNuptiaeMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled) return;
  if (s.sflags.senexOf && s.sflags.senexOf !== s.playerId) {
    if (s.sflags.oldHead !== s.sflags.senexOf || !s.people[s.sflags.senexOf]?.alive) settle(s); // he may have handed the house over and be living in it still
    return;
  }
  // a later will overrides an earlier: a boy disinherited by the will action (engine/decisions.ts) is cut out
  if ((s.sflags.senexClause === 'legacy' || s.sflags.senexClause === 'triens') && listOf(s.sflags.willDisinherit).includes(s.sflags.senexSon ?? '')) s.sflags.senexClause = 'cut';

  // the late son
  if (s.sflags.senexWife && !s.sflags.senexSon) {
    const kid = player(s).childrenIds.map((id) => s.people[id]).find((k) => k?.alive && k.gender === 'm' && k.motherId === s.sflags.senexWife);
    if (kid) {
      const heir = grownHeir(s, kid.id);
      if (heir && !s.player.inRome && age(s, kid) <= 5) return; // the scene waits for his father to come home
      s.sflags.senexSon = kid.id;
      const mom = s.people[s.sflags.senexWife];
      const ag = mom ? agnomen(mom) : '';
      if (ag && !(kid.cognomen ?? '').includes(ag)) kid.cognomen = kid.cognomen ? `${kid.cognomen} ${ag}` : ag;
      if (heir && age(s, kid) <= 5) s.pending.push({ eventId: 'senex_son', ctx: { kid: kid.id, heir: heir.id, ag } });
      return;
    }
  }

  // the stepmother and the son
  const w = wifeNow(s);
  if (w && !s.flags.novercaSeen && s.player.inRome) {
    const heir = grownHeir(s);
    if (heir && am(s) - (s.flags[`wed_${w.id}`] ?? am(s)) >= 12 && chance(s, NOVERCA_CHANCE)) {
      s.flags.novercaSeen = 1;
      s.pending.push({ eventId: 'noverca', ctx: { wid: w.id, heir: heir.id } });
      return;
    }
  }

  // the bride
  if (!aetasQuiet(s) || !brideEligible(s) || now(s) - (s.flags.senexAt ?? -9999) < BRIDE_GAP || !chance(s, BRIDE_CHANCE)) return;
  const heir = grownHeir(s)!;
  const houses = lesserBrides(s);
  const names = humbleNomina(s);
  const kinds = [...(names.length ? ['clerk', 'client'] : []), ...(houses.length ? ['house'] : [])];
  if (!kinds.length) return;
  s.flags.senexAt = now(s);
  s.sflags.senexOf = s.playerId;
  const kind = pick(s, kinds);
  if (kind === 'house') { s.pending.push({ eventId: 'senex_bride', ctx: { kind, heir: heir.id, bid: pick(s, houses).id } }); return; }
  const nomen = pick(s, names);
  s.pending.push({ eventId: 'senex_bride', ctx: { kind, heir: heir.id, nomen, father: `${pick(s, PRAENOMINA_M.slice(0, 8))} ${nomen}`, bage: randInt(s, WED_AGE, 22) } });
}

// —— ctx readers (safe on an empty ctx, as the hint tests render them) ——
const P = (s: GameState, id: unknown): Person | undefined => s.people[String(id)];
const live = (s: GameState, id: unknown): Person | undefined => { const p = P(s, id); return p?.alive ? p : undefined; };
const nm = (p: Person | undefined, fallback: string) => (p ? shortName(p) : fallback);
const heirName = (s: GameState, c: Ctx) => nm(P(s, c.heir), 'your son');
const isHouse = (c: Ctx) => c.kind === 'house';
const brideOf = (s: GameState, c: Ctx) => (isHouse(c) ? P(s, c.bid) : undefined);
const brideName = (s: GameState, c: Ctx) => (isHouse(c) ? nm(brideOf(s, c), 'their daughter') : femaleName(String(c.nomen ?? 'Salonius')));
/** The dowry she brings: engine/dos.ts's estimate for a house's daughter, its floor for a clerk's. */
export const brideDowry = (s: GameState, c: Ctx) => { const b = brideOf(s, c); return b ? dowryEstimate(s, b) : HUMBLE_DOWRY; };
const brideFree = (s: GameState, c: Ctx) => { const b = brideOf(s, c); return !!b?.alive && !b.spouseId && !b.betrothedTo && !s.families[b.familyId]?.isPlayer; };
const headOf = (s: GameState, c: Ctx) => { const b = brideOf(s, c); const f = b ? s.families[b.familyId] : undefined; const h = f?.headId ? s.people[f.headId] : undefined; return h?.alive && h.id !== b?.id ? h : undefined; };
const houseName = (s: GameState, c: Ctx) => { const b = brideOf(s, c); return b ? `the ${gentes(s.families[b.familyId].nomen)}` : 'her house'; };
const childText = (s: GameState) => `a young wife may give you a child (about ${pct(yearlyChildOdds(s))} a year at your health, half of them sons)`;
const momOf = (s: GameState, c: Ctx) => live(s, c.wid) ?? live(s, P(s, c.kid)?.motherId);
const momName = (s: GameState, c: Ctx) => nm(momOf(s, c), 'his mother');
const boyName = (s: GameState, c: Ctx) => nm(P(s, c.boy), 'the boy');
const sum = (c: Ctx) => Number(c.sum) || 0;
const half = (c: Ctx) => round100(sum(c) / 2);
const kidAge = (s: GameState, k?: Person) => { const a = k ? age(s, k) : 0; return a < 1 ? 'a few months old' : a === 1 ? 'a year old' : `${a} years old`; };

function wedHumble(s: GameState, pc: Person, c: Ctx): Person {
  // a clerk's daughter has no house in the lists: she is wed as engine/family.ts#marry weds a bride, without the alliance
  const w = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - (Number(c.bage) || 19), nomen: femaleName(String(c.nomen ?? 'Salonius')), opinion: 50, faction: pc.faction });
  if (age(s, w) < WED_AGE) w.birthYear -= 1; // her birthday is still to come this year
  pc.spouseId = w.id;
  w.spouseId = pc.id;
  s.flags[`wed_${w.id}`] = am(s); // no child before nine months are out (family.ts#birthTick)
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
  log(s, `Wedding: ${fullName(pc)}, aged ${age(s, pc)}, and ${fullName(w)}, aged ${age(s, w)}, the daughter of ${String(c.father)}.`, 'family');
  return w;
}

const wedHint = (s: GameState, c: Ctx) => {
  const h = heirName(s, c);
  const common = `${h} ${sg(HEIR_WED)}; dignitas ${sg(WED_DIGNITAS)}; stress ${sg(WED_STRESS)}; ${childText(s)}`;
  if (!isHouse(c)) return `Dowry +${fmtMoney(brideDowry(s, c))} denarii (hers again from your heirs if you die first); her family rises with her (clients +${KIN_CLIENTS}); ${common}`;
  const head = headOf(s, c);
  return `Dowry +${fmtMoney(brideDowry(s, c))} denarii (hers again from your heirs if you die first); ${houseName(s, c)} +${MARRY_HOUSE} and allied to your house; her kin +${MARRY_KIN}; she +${MARRY_HER}${head ? `; ${shortName(head)}, head of her house, is bound to you by the marriage (divorce her and you break faith with him)` : ''}; ${common}`;
};

/** What the marriage means to the sons of the house: one who was always the only son, one who is the last, or several. */
export function sonsLine(s: GameState, heir: Person): string {
  const others = player(s).childrenIds.map((id) => s.people[id]).filter((p) => p && p.id !== heir.id && p.gender === 'm' && p.familyId === s.playerFamilyId);
  const name = `${shortName(heir)}, ${age(s, heir)},`;
  if (others.some((p) => p.alive)) return `Your sons, ${name} the first of them, have every reason to think that what you have will be theirs to divide.`;
  if (others.length) return `Your son ${name} is the only son left to this house, and has every reason to think he will stay so.`;
  return `Your son ${name} has been the only son of this house all his life, and has every reason to think he will stay so.`;
}

const EV: Record<string, EventDef> = {
  senex_bride: {
    id: 'senex_bride', image: '💍', title: () => 'An Old Man\'s Wedding?',
    valid: (s, c) => !player(s).spouseId && !s.sflags.senexWife && !s.sflags.senexConc && (!isHouse(c) || brideFree(s, c)),
    text: (s, c) => {
      const pc = player(s); const heir = P(s, c.heir);
      const who = isHouse(c)
        ? (() => { const b = brideOf(s, c); return b ? `A friend of ${houseName(s, c)}, a house with more ambition than ancestors, comes to sound you out. They have a daughter, ${shortName(b)}, ${age(s, b)}; you have a name, a widower's empty rooms, and no wife at your table. The match would raise them a long way. They are not asking you to love her.` : ''; })()
        : c.kind === 'clerk'
          ? `You walk down to the Forum with your clients, as you have every morning for forty years, and stop beside ${String(c.father)}, who was your clerk when you held office and still keeps your accounts. You hear yourself ask, as if idly, whether he has found a husband for his daughter ${brideName(s, c)}, who is ${Number(c.bage) || 19}. He has not; he would not choose one without asking you. Cato the Censor once asked his old clerk Salonius the same question, and when the man said no, told him he had found him a son-in-law, unless the age was against him: himself.`
          : `${brideName(s, c)}, ${Number(c.bage) || 19}, comes with her father ${String(c.father)}, an old client of your house, to the morning greeting, and stays to read to you when his legs will not carry him home. You find you have begun to listen for her step in the atrium. Her father has noticed too, and is too careful to say so.`;
      return `${who}\n\nYou are ${age(s, pc)}, and you have buried your wife. ${heir ? sonsLine(s, heir) : ''} A young wife means young children, and young children mean a second share of everything.`;
    },
    options: [
      { label: 'Marry her. Let Rome laugh.', labelFn: (s, c) => `Marry ${brideName(s, c)}. Let Rome laugh.`, hint: wedHint,
        effect: (s, c) => {
          const pc = player(s); const heir = P(s, c.heir); const dw = brideDowry(s, c);
          let w: Person; const parts: string[] = [];
          if (isHouse(c)) {
            const b = brideOf(s, c)!; const head = headOf(s, c); const house = houseName(s, c);
            marry(s, pc, b, 0); w = b; // the dowry is paid below, where the player can read it
            parts.push(`${house} +${MARRY_HOUSE}, allied to your house`, `her kin +${MARRY_KIN}`, `${shortName(b)} +${MARRY_HER}`);
            if (head) parts.push(`${shortName(head)} is bound to you by the marriage`);
          } else {
            w = wedHumble(s, pc, c);
            parts.push(fx.clients(s, KIN_CLIENTS));
          }
          recordDowry(s, w.id, dw);
          s.sflags.senexWife = w.id; s.sflags.senexOf = s.playerId;
          if (heir) addOpinion(heir, HEIR_WED, 'His father married a girl younger than his own wife');
          return fx.join(`The wedding is small and the jokes are large. ${heir ? `${shortName(heir)} asks whether he has offended you, that you bring a stepmother into his house. "Far from it," you tell him, as Cato told his son. "I only want to leave Rome more sons like you." He says nothing, and looks it` : 'Rome says what Rome says'}`,
            `dowry ${fx.money(s, dw)}`, ...parts, heir ? `${shortName(heir)} ${sg(HEIR_WED)}` : '', fx.dignitas(s, WED_DIGNITAS), fx.stress(s, WED_STRESS));
        } },
      { label: 'Take her into your house as a concubine, not a wife.',
        labelFn: (_s, c) => (isHouse(c) ? 'Decline them, and take a freedwoman as your concubine instead.' : 'Take her into your house as a concubine, not a wife.'),
        hint: (s, c) => `No marriage and no lawful children, so ${heirName(s, c)}'s inheritance is safe (${heirName(s, c)} ${sg(HEIR_CONC)}); −${fmtMoney(CONC_COST)} denarii for her rooms and her maid; stress ${sg(CONC_STRESS)}`,
        blocked: (s) => (s.player.money < CONC_COST ? `You need ${fmtMoney(CONC_COST)} denarii.` : null),
        effect: (s, c) => {
          const heir = P(s, c.heir);
          s.sflags.senexConc = '1'; s.sflags.senexOf = s.playerId;
          if (heir) addOpinion(heir, HEIR_CONC, 'His father spared him a stepmother');
          return fx.join(`${isHouse(c) ? `You send ${houseName(s, c)} a gracious no, and take a freedwoman who has kept your house for years into your rooms instead, as Vespasian took back Caenis` : `${brideName(s, c)} comes to live in your house, not as your wife: no dowry, no wedding, and no children who could share the estate. Marcus Aurelius chose so rather than put a stepmother over his children`}`,
            fx.money(s, -CONC_COST), heir ? `${shortName(heir)} ${sg(HEIR_CONC)}` : '', fx.stress(s, CONC_STRESS));
        } },
      { label: 'Stay a widower. You have an heir.', hint: (s, c) => `${heirName(s, c)} ${sg(HEIR_ALONE)}; dignitas ${sg(ALONE_DIGNITAS)} (Rome admires an old man's restraint); stress ${sg(ALONE_STRESS)}: the house is quiet at night`,
        effect: (s, c) => {
          const heir = P(s, c.heir);
          if (heir) addOpinion(heir, HEIR_ALONE, 'His father did not marry again');
          return fx.join('You say something kind and noncommittal, and walk on. The house is very quiet that night', heir ? `${shortName(heir)} ${sg(HEIR_ALONE)}` : '', fx.dignitas(s, ALONE_DIGNITAS), fx.stress(s, ALONE_STRESS));
        } },
    ],
  },

  senex_son: {
    id: 'senex_son', image: '👶', title: () => 'A Son in Your Old Age',
    valid: (s, c) => !!live(s, c.kid) && !!live(s, c.heir) && s.sflags.senexOf === s.playerId,
    text: (s, c) => {
      const k = P(s, c.kid); const heir = P(s, c.heir);
      return `${k ? fullName(k) : 'The boy'} is ${kidAge(s, k)}.${c.ag ? ` Rome already calls him ${String(c.ag)}, after his mother, to tell him from his brother.` : ''} ${heir ? `Your son ${shortName(heir)}, ${age(s, heir)}, stood by the cradle a long while at the naming and said nothing.` : ''} Everyone in Rome is doing the same sum: a second son is a second share.\n\nA Roman may leave his estate as he likes, but a son passed over with nothing can go to the Hundred Men and call the will undutiful, the work of a father not in his right mind; a son left a quarter of what the law would give him cannot. You are ${age(s, player(s))}. It is time to say in your will what the boy gets.`;
    },
    options: [
      { label: 'Leave him a legacy: an eighth of the estate.',
        hint: (s, c) => `At your death an eighth of what you leave goes to him (about ${fmtMoney(shareSum(s, LEGACY_SHARE))} denarii as things stand), enough that no court can call the will undutiful; ${heirName(s, c)} ${sg(SON_CLAUSE.legacy.heir)}${momOf(s, c) ? `; ${momName(s, c)} ${sg(SON_CLAUSE.legacy.mom)}` : ''}`,
        effect: (s, c) => clause(s, c, 'legacy', `You add a line to the will at the Vestals': an eighth to the boy. ${heirName(s, c)} reads it, and finds he can live with it`) },
      { label: 'Make him co-heir for a third, your elder son for two.',
        hint: (s, c) => `At your death a third of what you leave goes to him (about ${fmtMoney(shareSum(s, TRIENS_SHARE))} denarii as things stand); ${heirName(s, c)} ${sg(SON_CLAUSE.triens.heir)}${momOf(s, c) ? `; ${momName(s, c)} ${sg(SON_CLAUSE.triens.mom)}` : ''}`,
        effect: (s, c) => clause(s, c, 'triens', `The new will names two heirs, in the old reckoning by twelfths: ${heirName(s, c)} for eight, the boy for four. ${heirName(s, c)} does the arithmetic in his head and leaves the room`) },
      { label: 'Leave everything to your elder son.', labelFn: (s, c) => `Leave everything to ${heirName(s, c)}.`,
        hint: (s, c) => `${heirName(s, c)} ${sg(SON_CLAUSE.cut.heir)}${momOf(s, c) ? `; ${momName(s, c)} ${sg(SON_CLAUSE.cut.mom)}` : ''}; the boy is cut out of your will (his opinion falls to −40 when it is read): if he is grown when you die he may contest it before the Hundred Men, and if he is still a child his mother, if she outlives you, brings the suit for him (${pct(QUERELA_ODDS)})`,
        effect: (s, c) => {
          const k = P(s, c.kid);
          if (k && !listOf(s.sflags.willDisinherit).includes(k.id)) s.sflags.willDisinherit = [...listOf(s.sflags.willDisinherit), k.id].join(',');
          return clause(s, c, 'cut', `The will says nothing of the boy at all, which is to say it disinherits him. ${momOf(s, c) ? `${momName(s, c)} hears of it from a slave, and does not weep where you can see` : 'His nurse hears of it, and so does the house'}`);
        } },
    ],
  },

  senex_will: {
    id: 'senex_will', image: '📜', title: () => 'Your Father\'s Will',
    valid: (s, c) => !!live(s, c.boy) && P(s, c.boy)!.id !== s.playerId,
    text: (s, c) => {
      const b = P(s, c.boy); const m = momOf(s, c);
      const what = c.clause === 'triens' ? `names him co-heir with you, for a third of the estate` : `leaves him a legacy of an eighth of the estate`;
      return `The will is read in the atrium before the household and the witnesses who sealed it. After the funeral bequests comes the clause everyone was waiting for: your father ${what}. Your half-brother ${b ? `${shortName(b)}, ${kidAge(s, b)},` : ''} is to have ${fmtMoney(sum(c))} denarii.${m ? ` ${shortName(m)}, his mother and your father's widow, holds the boy's hand and watches your face.` : ''} The will is sound, and the boy's share is his.`;
    },
    options: [
      { label: 'Carry out your father\'s will to the letter.',
        hint: (s, c) => `−${fmtMoney(sum(c))} denarii; ${boyName(s, c)} +${WILL_PAID.boy}${momOf(s, c) ? `; ${momName(s, c)} +${WILL_PAID.mom}` : ''}; dignitas +${WILL_PAID.dignitas}: Rome honours a son who keeps his father's word`,
        effect: (s, c) => {
          const b = P(s, c.boy)!; const m = momOf(s, c);
          addOpinion(b, WILL_PAID.boy, 'His brother paid what their father left him');
          if (m) addOpinion(m, WILL_PAID.mom, 'Her stepson kept her husband\'s will');
          return fx.join(`The boy's share is counted out and lodged with a banker in his name`, fx.money(s, -sum(c)), `${shortName(b)} +${WILL_PAID.boy}`, m ? `${shortName(m)} +${WILL_PAID.mom}` : '', fx.dignitas(s, WILL_PAID.dignitas));
        } },
      { label: 'Press his mother to settle for half.',
        hint: (s, c) => `Intrigue check ${pct(pressOdds(s))}: she takes half (−${fmtMoney(half(c))} denarii) and hates you for it (${momName(s, c)} ${sg(PRESS_WON.mom)}, ${boyName(s, c)} ${sg(PRESS_WON.boy)}); if you fail she goes to the praetor and you pay it all (−${fmtMoney(sum(c))} denarii), dignitas ${sg(PRESS_LOST.dignitas)}, ${momName(s, c)} ${sg(PRESS_LOST.mom)}, ${boyName(s, c)} ${sg(PRESS_LOST.boy)}`,
        blocked: (s, c) => (momOf(s, c) ? null : 'His mother is dead: there is no one to bargain with but your conscience.'),
        effect: (s, c) => {
          const b = P(s, c.boy)!; const m = momOf(s, c)!;
          if (chance(s, pressOdds(s))) {
            addOpinion(m, PRESS_WON.mom, 'Her stepson cheated her son'); addOpinion(b, PRESS_WON.boy, 'His brother cheated him of half his share');
            return fx.join(`You remind ${shortName(m)} how long a suit takes, and how much advocates cost a widow. She signs for half`, fx.money(s, -half(c)), `${shortName(m)} ${sg(PRESS_WON.mom)}`, `${shortName(b)} ${sg(PRESS_WON.boy)}`);
          }
          addOpinion(m, PRESS_LOST.mom, 'Her stepson tried to cheat her son'); addOpinion(b, PRESS_LOST.boy, 'His brother tried to cheat him');
          return fx.join(`${shortName(m)} goes straight to the praetor, who orders the legacy paid in full and says what he thinks of you in open court`, fx.money(s, -sum(c)), fx.dignitas(s, PRESS_LOST.dignitas), `${shortName(m)} ${sg(PRESS_LOST.mom)}`, `${shortName(b)} ${sg(PRESS_LOST.boy)}`);
        } },
    ],
  },

  senex_querela: {
    id: 'senex_querela', image: '⚖', title: () => 'The Widow\'s Suit',
    valid: (s, c) => !!live(s, c.boy) && !!live(s, c.wid) && P(s, c.boy)!.id !== s.playerId,
    text: (s, c) => `${momName(s, c)}, your father's widow, has not waited out her mourning. Your father's will left her son ${boyName(s, c)} nothing, and she means to break it. Since the brother the boy would sue is also his guardian, the praetor has given him another guardian for the suit, and in his name she brings the complaint of the undutiful will before the Hundred Men: no father in his right mind, she will say, cuts out a son of his own. The Forum is already taking sides, and most of it is on the side of the child.`,
    options: [
      { label: 'Settle: give him the eighth his father should have left him.',
        hint: (s, c) => `−${fmtMoney(sum(c))} denarii; ${momName(s, c)} +${SETTLE.mom}; ${boyName(s, c)} +${SETTLE.boy}`,
        effect: (s, c) => {
          const b = P(s, c.boy)!; const m = P(s, c.wid)!;
          addOpinion(b, SETTLE.boy, 'His brother gave him his share'); addOpinion(m, SETTLE.mom, 'Her stepson settled with her son');
          return fx.join(`The suit is withdrawn before it is heard. ${shortName(m)} takes her son's eighth and, for the first time, your hand`, fx.money(s, -sum(c)), `${shortName(m)} +${SETTLE.mom}`, `${shortName(b)} +${SETTLE.boy}`);
        } },
      { label: 'Defend your father\'s will before the Hundred Men.',
        hint: (s, c) => `${momName(s, c)} ${sg(DEFEND_MOM)}; the case goes to the centumviral court: your chance ${pct(courtOdds(s))}, from your oratory (win: dignitas +4; lose: a quarter of the estate, about ${fmtMoney(Math.round(Math.max(0, s.player.money) * 0.25))} denarii, goes to him, and dignitas −4), or you may still settle there for a tenth (about ${fmtMoney(Math.round(Math.max(0, s.player.money) * 0.1))} denarii)`,
        effect: (s, c) => {
          const b = P(s, c.boy)!; const m = P(s, c.wid)!;
          addOpinion(m, DEFEND_MOM, 'Her stepson fought her son in court');
          s.pending.push({ eventId: 'will_contested', ctx: { pid: b.id, estate: Math.max(0, s.player.money) } });
          return fx.join(`You will not have your father called mad before the Hundred Men without an answer. The day is set`, `${shortName(m)} ${sg(DEFEND_MOM)}`);
        } },
    ],
  },

  noverca: {
    id: 'noverca', image: '🍷', title: () => 'The Stepmother and the Son',
    valid: (s, c) => !!wifeNow(s) && wifeNow(s)!.id === String(c.wid) && !!live(s, c.heir),
    text: (s, c) => {
      const w = P(s, c.wid); const h = P(s, c.heir);
      return `${w ? `${shortName(w)}, ${age(s, w)},` : 'Your wife'} is younger than your son's wife, and the house has not been big enough for the two of them since the wedding. ${h ? shortName(h) : 'Your son'} calls her "the child" where the slaves can hear; she says he counts your silver as if it were already his, and waits for your funeral with a calendar. Every Roman knows the stepmother of the poets and the schools, cruel and scheming, with poison in the cup. She is not that. She is a young woman in an old man's house, and your son is afraid for his inheritance. Tonight both of them have come to you.`;
    },
    options: [
      { label: 'Take your wife\'s part.', hint: (s, c) => `${nm(P(s, c.wid), 'your wife')} ${sg(NOV_WIFE.wife)}; ${heirName(s, c)} ${sg(NOV_WIFE.heir)}`,
        effect: (s, c) => { const w = P(s, c.wid)!; const h = P(s, c.heir)!; addOpinion(w, NOV_WIFE.wife, 'Her husband took her part'); addOpinion(h, NOV_WIFE.heir, 'His father took his stepmother\'s part'); return fx.join(`You tell ${shortName(h)} that the lady of this house is owed his respect, and will have it`, `${shortName(w)} ${sg(NOV_WIFE.wife)}`, `${shortName(h)} ${sg(NOV_WIFE.heir)}`); } },
      { label: 'Take your son\'s part.', hint: (s, c) => `${heirName(s, c)} ${sg(NOV_SON.heir)}; ${nm(P(s, c.wid), 'your wife')} ${sg(NOV_SON.wife)}`,
        effect: (s, c) => { const w = P(s, c.wid)!; const h = P(s, c.heir)!; addOpinion(h, NOV_SON.heir, 'His father took his part'); addOpinion(w, NOV_SON.wife, 'Her husband took his son\'s part'); return fx.join(`You tell ${shortName(w)} that your son was master of this house before she came to it, and will be after`, `${shortName(h)} ${sg(NOV_SON.heir)}`, `${shortName(w)} ${sg(NOV_SON.wife)}`); } },
      { label: 'Seat them side by side at dinner until they make peace.',
        hint: (s, c) => `Stewardship check ${pct(peaceOdds(s))}: a truce (${nm(P(s, c.wid), 'your wife')} and ${heirName(s, c)} ${sg(NOV_PEACE.both)} each, stress ${sg(NOV_PEACE.stress)}); if you fail, a worse quarrel (both ${sg(NOV_WAR.both)}, stress ${sg(NOV_WAR.stress)})`,
        effect: (s, c) => {
          const w = P(s, c.wid)!; const h = P(s, c.heir)!;
          if (chance(s, peaceOdds(s))) { addOpinion(w, NOV_PEACE.both, 'A truce at dinner'); addOpinion(h, NOV_PEACE.both, 'A truce at dinner'); return fx.join('By the third night they are talking about the grandchildren, which is a start', `${shortName(w)} and ${shortName(h)} ${sg(NOV_PEACE.both)} each`, fx.stress(s, NOV_PEACE.stress)); }
          addOpinion(w, NOV_WAR.both, 'A quarrel at dinner'); addOpinion(h, NOV_WAR.both, 'A quarrel at dinner');
          return fx.join('On the second night a cup is thrown. Nobody will say by whom', `${shortName(w)} and ${shortName(h)} ${sg(NOV_WAR.both)} each`, fx.stress(s, NOV_WAR.stress));
        } },
      { label: 'Rent your son a house of his own.',
        hint: (s, c) => `−${fmtMoney(NOV_HOUSE.cost)} denarii; ${nm(P(s, c.wid), 'your wife')} and ${heirName(s, c)} ${sg(NOV_HOUSE.both)} each; stress ${sg(NOV_HOUSE.stress)}`,
        blocked: (s) => (s.player.money < NOV_HOUSE.cost ? `You need ${fmtMoney(NOV_HOUSE.cost)} denarii.` : null),
        effect: (s, c) => { const w = P(s, c.wid)!; const h = P(s, c.heir)!; addOpinion(w, NOV_HOUSE.both, 'Her stepson moved out'); addOpinion(h, NOV_HOUSE.both, 'A house of his own'); return fx.join(`${shortName(h)} moves his household to a house on the Carinae. He comes to dinner on feast days, and everyone is very polite`, fx.money(s, -NOV_HOUSE.cost), `${shortName(w)} and ${shortName(h)} ${sg(NOV_HOUSE.both)} each`, fx.stress(s, NOV_HOUSE.stress)); } },
    ],
  },
};

/** Write the boy's clause into the will and tell the house. */
function clause(s: GameState, c: Ctx, kind: keyof typeof SON_CLAUSE, story: string): string {
  const heir = P(s, c.heir); const m = momOf(s, c); const d = SON_CLAUSE[kind];
  s.sflags.senexClause = kind; s.sflags.senexOf = s.playerId;
  if (heir) addOpinion(heir, d.heir, kind === 'cut' ? 'His father kept the estate whole for him' : 'His father left his half-brother a share');
  if (m) addOpinion(m, d.mom, kind === 'cut' ? 'Her son was cut out of the will' : 'Her son was remembered in the will');
  return fx.join(story, heir ? `${shortName(heir)} ${sg(d.heir)}` : '', m ? `${shortName(m)} ${sg(d.mom)}` : '');
}

Object.assign(EVENTS, EV);
