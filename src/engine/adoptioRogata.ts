// A son given away. A great house with no son of its own did not have to die with its head: it could take a son from
// another house by adoption. A son still in his father's power passed by an old and strange rite. The Twelve Tables
// freed a son whom his father had sold three times, so the father sold him three times, before five witnesses and a
// man holding the scales, and the adopter then claimed him before the praetor as his own son while the father kept
// silent (Gaius, Institutes 1.132, 1.134; Digest 1.7). A man who was his own master could be adopted only by a vote of
// the people (Gaius 1.99-102). The son took his new father's names and kept his old house's only as a last name in
// -ianus. Lucius Aemilius Paullus, conqueror of Macedon, gave the two sons of his first marriage away: one to the
// Fabii, who made him Quintus Fabius Maximus Aemilianus, and one to the son of Scipio Africanus, who had no son of his
// own, and made him Publius Cornelius Scipio Aemilianus. He kept the two younger boys at home as his heirs (Plutarch,
// Aemilius 5). In 167 BC both died in the days of his triumph, one five days before it, aged fourteen, the other three
// days after, aged twelve. Paullus told the people he had prayed that if fortune meant to turn she would turn on his
// house and spare the state, and she had (Plutarch, Aemilius 35-36; Livy 45.40-41). His house ended with him. The son
// he had given to the Scipios took Carthage, and did not forget his blood: he gave his natural mother Papiria the
// fortune of his adoptive grandmother, and gave his brother Fabius his share of their father's estate (Polybius
// 31.26-28). A new name could also carry a man a long way from his blood: Clodius passed by adoption into a plebeian
// house so that he could be tribune (Cicero, De Domo Sua 34-38).
//
// What it keeps: flags.adoptioAt paces the asking (the head's own, and harmless to keep or clear at a succession).
// For each young man the house gives away, sflags.adoptio_<his id> holds house|giver|kin|praenomen|nomen|cognomen:
// the house he went to, the head who gave him, 's' son or 'n' nephew, and the name he was born with.
// flags.adoptioEcho_<id> is the month news of him is due, and flags.adoptioVacua_<id> marks that the giver's house
// was left with no son while this one lived. These belong to the house, not to the man: the heir hears of his brother
// in his new house, and the record lapses by itself when the son dies or comes home. None is cleared at a succession.
// The adopted son leaves his father's list of children (he is out of his power in law) but keeps his father and
// mother by blood (fatherId, motherId); his mother keeps him in hers. As family.ts#adopt does in the other direction,
// he takes the house, its names and its party; the eldest son, or the designated heir, is never asked for.
import { onThrone } from './whoNow';
import type { Family, GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, age, fullName, gentes, highestOffice, log, player, playerFamilyMembers, sgn, shortName, yearLabel } from './util';
import { heirsElder, isWard } from './childState';
import { isEmancipated } from './decisionState';
import { currentHeir, relationLabel } from './family';
import { remember } from './rivalState';
import { addBond } from './bonds';
import { factionName } from './factionNames';
import { OFFICES } from '../data/offices';

type Ctx = Parameters<EventDef['text']>[1];

/** A boy past his infant years, up to a young man not yet settled in a house of his own. */
export const MIN_AGE = 5;
export const MAX_AGE = 29;
/** A house with this much nobilitas asks; one that has fallen out with yours (relation under MIN_RELATION) does not. */
export const GREAT = 50;
export const MIN_RELATION = -10;
/** The head who asks: old enough to know no son will come, young enough to see the boy grown. */
export const HEAD_MIN = 35;
export const HEAD_MAX = 75;
/** Your house must be worth asking: this much nobilitas, or a seat in the Senate. */
export const HOUSE_MIN = 30;
/** Monthly chance while a son can be asked for and a great house has none; months between two asks. */
export const ASK_ODDS = 0.005;
export const COOLDOWN = 120;
/** Months until news of the son you gave, and the age he must have reached first. */
export const ECHO_MIN = 60;
export const ECHO_MAX = 180;
export const ECHO_AGE = 20;
/** A great house expects its son to stand for office. */
export const AMBITION = 0.7;

// what each choice does, named once so that the hints and the effects cannot drift apart
export const GIVE = { head: 25, house: 20, standing: 3, influence: 5, son: 10, mother: -10 } as const;
export const REFUSE = { head: -20, house: -15, mother: 5 } as const;
export const NEPHEW = { odds: 0.5, head: 15, house: 10, influence: 3, nephew: 10, declined: -5 } as const;
export const RISE = { dignitas: 3, son: 10, letter: 5, house: 5, stress: -2 } as const;
export const TURN = { won: 20, wonHouse: 10, lost: -10, lostHouse: -10, stress: 5, letGo: -10 } as const;
export const VACUA = { house: -10, refused: -15, stress: 5, dignitas: 4, grief: 8 } as const;

/** How likely the news is bad: his new house is cold to yours, or of another party. */
export const turnOdds = (s: GameState, f: Family) => (f.relation < 0 ? 0.6 : f.faction !== player(s).faction ? 0.35 : 0.15);
/** Reminding him whose blood he is: an oratory check. */
export const remindOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);
/** His new house gives him back: likelier the warmer it is to yours. */
export const backOdds = (_s: GameState, f: Family) => clamp(0.15 + f.relation / 200, 0.05, 0.6);

const pct = (x: number) => `${Math.round(x * 100)}%`;
const now = (s: GameState) => s.stats.monthsPlayed;
/** hint fragments, joined with semicolons */
const semi = (...parts: string[]) => parts.filter(Boolean).join('; ');
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];

// ————————————————— who may be asked for, and who asks —————————————————

/** The sons of your house and in your power, eldest first. */
export function sonsAtHome(s: GameState): Person[] {
  return player(s).childrenIds.map((id) => s.people[id])
    .filter((p): p is Person => !!p?.alive && p.gender === 'm' && p.familyId === s.playerFamilyId && !isEmancipated(s, p.id))
    .sort((a, b) => a.birthYear - b.birthYear || a.birthMonth - b.birthMonth);
}

/** A young man of your house who could take a new name: unmarried, unpromised, childless, at home, in his father's power. */
function youngMan(s: GameState, p: Person): boolean {
  const a = age(s, p);
  return p.alive && p.gender === 'm' && p.familyId === s.playerFamilyId && p.id !== s.playerId && !p.spouseId && !p.betrothedTo
    && !p.exiled && !p.hist && !p.childrenIds.length && !isEmancipated(s, p.id) && a >= MIN_AGE && a <= MAX_AGE;
}

/** Still a son they may ask for: you have two at least, and he is neither the eldest nor your heir. */
function askable(s: GameState, p: Person): boolean {
  const sons = sonsAtHome(s);
  return sons.length >= 2 && sons.findIndex((x) => x.id === p.id) > 0 && p.id !== currentHeir(s)?.id && youngMan(s, p);
}

/** The son a great house would ask for: the next after the eldest who is not your heir. */
export function sonToAsk(s: GameState): Person | undefined {
  return sonsAtHome(s).find((p) => askable(s, p));
}

/** Your house is worth asking, and its sons are yours to give (in the heir's start a living father holds them). */
export function worthAsking(s: GameState): boolean {
  if (heirsElder(s) || onThrone(s)) return false; // nobody asks Caesar for his son
  return s.families[s.playerFamilyId].prestige >= HOUSE_MIN || player(s).senator;
}

/** The head of a great house, of an age to adopt, with no living son of his own in his house. (A famous man's house
 *  goes as history had it, and the Princeps' heir is another story.) */
function sonless(s: GameState, f: Family, h: Person): boolean {
  if (!h.alive || h.gender !== 'm' || h.exiled || h.hist || h.familyId !== f.id || h.id === s.princepsId) return false;
  const a = age(s, h);
  if (a < HEAD_MIN || a > HEAD_MAX) return false;
  return !h.childrenIds.some((id) => { const k = s.people[id]; return !!k?.alive && k.gender === 'm' && k.familyId === f.id; });
}

/** Great houses not hostile to yours whose head has no son (a house of your own name would make him his new father's
 *  double, with no old name to keep). */
export function askingHouses(s: GameState): Family[] {
  const nomen = s.families[s.playerFamilyId].nomen;
  return Object.values(s.families).filter((f) => {
    if (f.isPlayer || f.nomen === nomen || f.prestige < GREAT || f.relation < MIN_RELATION || s.sflags.nemesis === f.id) return false;
    const h = f.headId ? s.people[f.headId] : undefined;
    return !!h && sonless(s, f, h);
  });
}

/** A nephew of your house the asking house might take instead of your son. */
function nephew(s: GameState): Person | undefined {
  const heir = currentHeir(s);
  return playerFamilyMembers(s).filter((p) => p.id !== heir?.id && youngMan(s, p) && relationLabel(s, p) === 'nephew')
    .sort((a, b) => a.birthYear - b.birthYear || a.birthMonth - b.birthMonth)[0];
}

/** The last name an adopted son kept from his old house: Aemilius, Aemilianus. */
export function agnomenOf(nomen: string): string {
  const w = nomen.split(' ')[0];
  if (/ius$/.test(w)) return w.replace(/ius$/, 'ianus');
  if (/eus$/.test(w)) return w.replace(/eus$/, 'eanus');
  if (/us$/.test(w)) return w.replace(/us$/, 'ianus');
  if (/a$/.test(w)) return w.replace(/a$/, 'anus');
  return `${w}ianus`;
}

/** The names he takes: his new father's praenomen, the house's nomen, his new father's cognomen and the agnomen. */
export function adoptedName(p: Person, f: Family, h: Person): { praenomen: string; nomen: string; cognomen: string } {
  // (an agnomen the new father took in his own adoption is not passed on)
  const cog = (h.cognomen ?? f.cognomen ?? '').replace(/\s+\S+ianus$/, '');
  return { praenomen: h.praenomen, nomen: f.nomen, cognomen: [cog, agnomenOf(p.nomen)].filter(Boolean).join(' ') };
}
const nameAfter = (p: Person, f: Family, h: Person) => { const n = adoptedName(p, f, h); return [n.praenomen, n.nomen, n.cognomen].filter(Boolean).join(' '); };

// ————————————————— what the house keeps of a son it gave away —————————————————

export interface Given { house: string; by: string; kin: 's' | 'n'; praenomen: string; nomen: string; cognomen: string }
const KEY = 'adoptio_';
const ECHO = 'adoptioEcho_';
const VAC = 'adoptioVacua_';

export function given(s: GameState, id: string): Given | undefined {
  const v = s.sflags[KEY + id];
  if (!v) return undefined;
  const [house, by, kin, praenomen, nomen, cognomen] = v.split('|');
  return { house, by, kin: kin === 'n' ? 'n' : 's', praenomen, nomen, cognomen };
}
const givenIds = (s: GameState) => Object.keys(s.sflags).filter((k) => k.startsWith(KEY)).map((k) => k.slice(KEY.length));
function forget(s: GameState, id: string): void {
  delete s.sflags[KEY + id];
  delete s.flags[ECHO + id];
  delete s.flags[VAC + id];
}
/** The month news of him is due. */
export const echoAt = (s: GameState, id: string): number | undefined => s.flags[ECHO + id];
const birthName = (r: Given) => [r.praenomen, r.nomen, r.cognomen].filter(Boolean).join(' ');

/** Who he is to you now: the son or nephew you gave, or your father's, given before your time. */
function kinOf(s: GameState, r: Given): string {
  if (r.by === s.playerId) return r.kin === 's' ? 'son' : 'nephew';
  if (player(s).fatherId === r.by) return r.kin === 's' ? 'brother' : 'cousin';
  return 'kinsman';
}

/** He passes out of his father's power into the house that asked: its names, its party, its head's list of sons. */
function transfer(s: GameState, p: Person, f: Family, h: Person, kin: 's' | 'n'): void {
  s.sflags[KEY + p.id] = [f.id, s.playerId, kin, p.praenomen, p.nomen, p.cognomen ?? ''].join('|');
  const father = p.fatherId ? s.people[p.fatherId] : undefined;
  if (father) father.childrenIds = father.childrenIds.filter((x) => x !== p.id); // (his mother is his mother still)
  const n = adoptedName(p, f, h);
  p.familyId = f.id;
  p.praenomen = n.praenomen;
  p.nomen = n.nomen;
  p.cognomen = n.cognomen || undefined;
  p.faction = f.faction;
  p.ambition = Math.max(p.ambition, AMBITION);
  delete p.studying; // his new father sees to his schooling
  delete p.schoolPlan;
  if (!h.childrenIds.includes(p.id)) h.childrenIds.push(p.id);
  if (s.player.heirId === p.id) s.player.heirId = undefined;
  if (age(s, p) < 25) s.flags[`beard_${p.id}`] = 1; // his first beard is his new father's feast (engine/firstBeard.ts)
  s.flags[ECHO + p.id] = now(s) + randInt(s, ECHO_MIN, ECHO_MAX);
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
}

/** He comes home by the same rite, under the name he was born with, as your son and heir. */
function bringBack(s: GameState, p: Person, r: Given): void {
  for (const x of Object.values(s.people)) if (x.id !== p.motherId && x.familyId === r.house && x.childrenIds.includes(p.id)) x.childrenIds = x.childrenIds.filter((id) => id !== p.id);
  p.familyId = s.playerFamilyId;
  p.praenomen = r.praenomen;
  p.nomen = r.nomen;
  p.cognomen = r.cognomen || undefined;
  p.faction = player(s).faction;
  const pc = player(s);
  if (!pc.childrenIds.includes(p.id)) pc.childrenIds.push(p.id);
  s.player.heirId = p.id;
  forget(s, p.id);
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
}

// ————————————————— Monthly —————————————————

export function adoptioRogataMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled || isWard(s)) return;
  // the young men the house gave away: a record lapses when he dies or is no longer of the house he went to
  for (const id of givenIds(s)) {
    const r = given(s, id)!;
    const p = s.people[id];
    if (p?.alive && p.familyId === r.house) continue;
    if (p && !p.alive) log(s, `${fullName(p)} has died: born ${birthName(r)}, your ${kinOf(s, r)} by blood, given in adoption to the ${gentes(s.families[r.house]?.nomen ?? p.nomen)}.`, 'family');
    forget(s, id);
  }
  // the house left with no son while one you gave away lives: Paullus' fate
  const pc = player(s);
  const empty = !pc.childrenIds.some((id) => { const k = s.people[id]; return !!k?.alive && k.gender === 'm' && k.familyId === s.playerFamilyId; });
  if (empty) {
    const id = givenIds(s).find((x) => { const r = given(s, x)!; return r.kin === 's' && r.by === s.playerId && s.flags[VAC + x] === undefined; });
    if (id) {
      s.flags[VAC + id] = now(s);
      s.pending.push({ eventId: 'adoptio_vacua', ctx: { id } });
      return;
    }
  }
  // news of one of them (the oldest due first); the scene's choice clears the date, so a scene lost at a succession comes again
  const due = Object.keys(s.flags).filter((k) => k.startsWith(ECHO) && s.flags[k] <= now(s)).sort((a, b) => s.flags[a] - s.flags[b])[0];
  if (due) {
    const id = due.slice(ECHO.length);
    const r = given(s, id);
    const p = s.people[id];
    if (!r || !p) { delete s.flags[due]; return; }
    if (age(s, p) < ECHO_AGE || p.exiled) { s.flags[due] = now(s) + 12; return; }
    s.pending.push({ eventId: chance(s, turnOdds(s, s.families[r.house])) ? 'adoptio_aversus' : 'adoptio_ortus', ctx: { id } });
    return;
  }
  // a great house with no son asks for one of yours
  if (s.flags.adoptioAt !== undefined && now(s) - s.flags.adoptioAt < COOLDOWN) return;
  if (!worthAsking(s)) return;
  const son = sonToAsk(s);
  if (!son || !chance(s, ASK_ODDS)) return;
  const houses = askingHouses(s);
  if (!houses.length) return;
  const f = pick(s, houses);
  s.flags.adoptioAt = now(s);
  s.pending.push({ eventId: 'adoptio_rogata', ctx: { son: son.id, fam: f.id, head: f.headId ?? '' } });
}

// ————————————————— the scenes —————————————————

const S = (s: GameState, c: Ctx): Person | undefined => (c.son ? s.people[String(c.son)] : undefined);
const F = (s: GameState, c: Ctx): Family | undefined => (c.fam ? s.families[String(c.fam)] : undefined);
const H = (s: GameState, c: Ctx): Person | undefined => (c.head ? s.people[String(c.head)] : undefined);
const motherOf = (s: GameState, p?: Person): Person | undefined => { const m = p?.motherId ? s.people[p.motherId] : undefined; return m?.alive ? m : undefined; };
const stillAsked = (s: GameState, c: Ctx): boolean => {
  const p = S(s, c), f = F(s, c), h = H(s, c);
  return !!p && !!f && !!h && f.headId === h.id && sonless(s, f, h) && askable(s, p);
};
const houseName = (f?: Family) => (f ? `the ${gentes(f.nomen)}` : 'his house');
const headName = (h?: Person) => (h ? shortName(h) : 'The head of the house');

const R = (s: GameState, c: Ctx) => (c.id ? given(s, String(c.id)) : undefined);
const P = (s: GameState, c: Ctx) => (c.id ? s.people[String(c.id)] : undefined);
/** He lives, and is still a son of the house he was given to. */
const live = (s: GameState, c: Ctx) => { const r = R(s, c), p = P(s, c); return !!r && !!p?.alive && p.familyId === r.house; };
const RF = (s: GameState, c: Ctx) => { const r = R(s, c); return r ? s.families[r.house] : undefined; };
/** The head of the house he was given to, if a man is at its head who is not the son himself. */
const theirHead = (s: GameState, c: Ctx) => { const f = RF(s, c); const h = f?.headId ? s.people[f.headId] : undefined; return h?.alive && h.id !== String(c.id) ? h : undefined; };

function deedOf(p: Person): string {
  const o = highestOffice(p);
  if (o) return `He has been ${OFFICES[o].name.toLowerCase()}`;
  if (p.offices.some((x) => x.office === 'military_tribune')) return 'He has come back from the legions a military tribune, and his commander\'s letter in his praise was read aloud in the Forum';
  return 'He spoke in the Forum this month for the first time, for a client of his new house, and the old men on the steps say he has a voice for the Senate';
}

const EV: Record<string, EventDef> = {
  adoptio_rogata: {
    id: 'adoptio_rogata', image: '⚖️',
    title: (s, c) => (F(s, c) ? `The ${gentes(F(s, c)!.nomen)} Ask for a Son` : 'A Son Asked For'),
    valid: (s, c) => stillAsked(s, c),
    text: (s, c) => {
      const p = S(s, c), f = F(s, c), h = H(s, c);
      if (!p || !f || !h) return '';
      const sons = sonsAtHome(s);
      const i = sons.findIndex((x) => x.id === p.id);
      const heir = currentHeir(s);
      const left = sons.length - 1;
      const o = highestOffice(h);
      const buried = h.childrenIds.some((id) => { const k = s.people[id]; return !!k && !k.alive && k.gender === 'm'; });
      const comes = s.player.inRome ? 'comes to your house himself, early, with one slave to carry his lantern' : 'writes to you in his own hand, which great men seldom do';
      return `${fullName(h)} ${comes}. He is ${age(s, h)}, head of ${houseName(f)}${o ? ` and a man who has been ${OFFICES[o].name.toLowerCase()}` : ''}, and ${buried ? 'he has buried his sons' : 'no son was ever born to him'}. The masks of his ancestors line his atrium, and there will be no one to walk behind them at his funeral unless a son passes into his house by the old rite.\n\n`
        + `He asks for ${shortName(p)}, your ${ORD[i] ?? 'youngest'} son, aged ${age(s, p)}.\n\n`
        + `The rite is old and strange. Three times, before five witnesses and a man holding the scales, you sell your son, for the Twelve Tables free a son sold three times from his father's power; then ${shortName(h)} claims him before the praetor as his own, and you say nothing. He will be ${nameAfter(p, f, h)}, keeping your name only at the end of his, as the son of Aemilius Paullus became Publius Cornelius Scipio Aemilianus: a son of ${houseName(f)} in law and their heir, and no longer yours. `
        + `${heir ? `${shortName(heir)} stays your heir` : 'Your heir stays'}${left > 1 ? `, with ${left - 1 === 1 ? 'one more son' : `${left - 1} more sons`} at home beside him` : ', and he will be the only son left in your house'}.\n\n`
        + 'Paullus gave away the two sons of his first marriage, to the Fabii and to the Scipios, and kept the two younger boys at home as his heirs. Both died in the days of his triumph, one five days before it and one three days after, and his house ended with him.';
    },
    options: [
      {
        label: 'Give him to the house that asks.',
        labelFn: (s, c) => { const p = S(s, c); return p ? `Give ${shortName(p)} to ${houseName(F(s, c))}.` : 'Give him to the house that asks.'; },
        hint: (s, c) => {
          const p = S(s, c), f = F(s, c), h = H(s, c);
          const m = motherOf(s, p);
          const heir = currentHeir(s);
          const left = Math.max(0, sonsAtHome(s).length - 1);
          return semi(`${headName(h)}'s opinion ${sgn(GIVE.head)}`, `${houseName(f)} ${sgn(GIVE.house)}`, `standing with the ${factionName(s, f?.faction ?? 'optimates')} ${sgn(GIVE.standing)}`,
            `influence ${sgn(GIVE.influence)}`, `${h ? shortName(h) : 'he'} owes you a service (beneficium)`, `${p ? shortName(p) : 'your son'}'s opinion ${sgn(GIVE.son)}`,
            m ? `${shortName(m)}'s opinion ${sgn(GIVE.mother)}` : '',
            `${p && f && h ? `he becomes ${nameAfter(p, f, h)}, ` : ''}no longer your son or heir in law; ${heir ? shortName(heir) : 'your eldest'} stays your heir, and ${left === 1 ? 'one son stays' : `${left} sons stay`} at home: if ${left === 1 ? 'he dies' : 'they die'} without sons, your house has none`);
        },
        effect: (s, c) => {
          const p = S(s, c)!, f = F(s, c)!, h = H(s, c)!;
          const m = motherOf(s, p);
          const was = shortName(p);
          const born = fullName(p);
          addOpinion(h, GIVE.head, 'You gave him your son');
          addRelation(s, f.id, GIVE.house);
          addOpinion(p, GIVE.son, 'You gave him a great name');
          if (m) addOpinion(m, GIVE.mother, 'You gave her son away');
          addBond(s, 'beneficium', h.id, 'You gave him your son in adoption');
          transfer(s, p, f, h, 's');
          log(s, `By the old rite ${born} passes into ${houseName(f)}, and is ${fullName(p)}.`, 'family');
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${born} was given in adoption to ${fullName(h)}, and became ${fullName(p)}.`);
          return fx.join(`Three times, before five witnesses and a man holding the scales, you sell ${was}; then ${shortName(h)} claims him before the praetor, and you say nothing. Your son goes out of your door as ${fullName(p)}`,
            `${shortName(h)}'s opinion ${sgn(GIVE.head)}`, `The ${gentes(f.nomen)} ${sgn(GIVE.house)}`, fx.standing(s, f.faction, GIVE.standing), fx.influence(s, GIVE.influence),
            `${shortName(h)} owes you a service (beneficium)`, `${shortName(p)}'s opinion ${sgn(GIVE.son)}`, m ? `${shortName(m)}'s opinion ${sgn(GIVE.mother)}` : '');
        },
      },
      {
        label: 'Refuse. A father does not sell his son, even three times.',
        hint: (s, c) => { const f = F(s, c), h = H(s, c), m = motherOf(s, S(s, c)); return semi(`${headName(h)}'s opinion ${sgn(REFUSE.head)}`, `${houseName(f)} ${sgn(REFUSE.house)}, and they will remember it`, m ? `${shortName(m)}'s opinion ${sgn(REFUSE.mother)}` : ''); },
        effect: (s, c) => {
          const p = S(s, c)!, f = F(s, c)!, h = H(s, c)!;
          const m = motherOf(s, p);
          addOpinion(h, REFUSE.head, 'You refused him your son');
          addRelation(s, f.id, REFUSE.house);
          remember(s, f.id, `you refused ${shortName(h)} your son ${shortName(p)} in adoption`, 'insult');
          if (m) addOpinion(m, REFUSE.mother, 'You kept her son');
          return fx.join(`${shortName(h)} hears you out, thanks you with great politeness and goes home with nothing. His house will remember it`,
            `${shortName(h)}'s opinion ${sgn(REFUSE.head)}`, `The ${gentes(f.nomen)} ${sgn(REFUSE.house)}`, m ? `${shortName(m)}'s opinion ${sgn(REFUSE.mother)}` : '');
        },
      },
      {
        label: 'Offer your nephew instead.',
        labelFn: (s) => { const n = nephew(s); return n ? `Offer your nephew ${shortName(n)}, aged ${age(s, n)}, instead.` : 'Offer your nephew instead.'; },
        hidden: (s) => !nephew(s),
        blocked: (s) => (nephew(s) ? null : 'You have no nephew at home to offer.'),
        hint: (s, c) => {
          const n = nephew(s), f = F(s, c), h = H(s, c);
          return semi(`${pct(NEPHEW.odds)} ${headName(h)} takes ${n ? shortName(n) : 'him'} instead: ${h ? shortName(h) : 'his'}'s opinion ${sgn(NEPHEW.head)}, ${houseName(f)} ${sgn(NEPHEW.house)}, influence ${sgn(NEPHEW.influence)}, ${n ? shortName(n) : 'your nephew'}'s opinion ${sgn(NEPHEW.nephew)}`,
            `otherwise ${headName(h)}'s opinion ${sgn(NEPHEW.declined)}, and your son stays at home`);
        },
        effect: (s, c) => {
          const n = nephew(s)!, f = F(s, c)!, h = H(s, c)!;
          if (chance(s, NEPHEW.odds)) {
            const born = fullName(n);
            addOpinion(h, NEPHEW.head, 'You gave him your nephew');
            addRelation(s, f.id, NEPHEW.house);
            addOpinion(n, NEPHEW.nephew, 'You gave him a great name');
            transfer(s, n, f, h, 'n');
            log(s, `By the old rite ${born} passes into ${houseName(f)}, and is ${fullName(n)}.`, 'family');
            s.player.houseHistory.push(`${yearLabel(s.year)}: ${born} was given in adoption to ${fullName(h)}, and became ${fullName(n)}.`);
            return fx.join(`${shortName(h)} looks the young man over and takes him. Your nephew goes out of your door as ${fullName(n)}`,
              `${shortName(h)}'s opinion ${sgn(NEPHEW.head)}`, `The ${gentes(f.nomen)} ${sgn(NEPHEW.house)}`, fx.influence(s, NEPHEW.influence), `${shortName(n)}'s opinion ${sgn(NEPHEW.nephew)}`);
          }
          addOpinion(h, NEPHEW.declined, 'You offered him your nephew, not your son');
          return fx.join(`"I asked for your son," ${shortName(h)} says, and goes to find one elsewhere`, `${shortName(h)}'s opinion ${sgn(NEPHEW.declined)}`);
        },
      },
    ],
  },
  adoptio_ortus: {
    id: 'adoptio_ortus', image: '🏛️',
    title: () => 'A Name in the Forum',
    valid: (s, c) => live(s, c),
    text: (s, c) => {
      const p = P(s, c), r = R(s, c);
      if (!p || !r) return '';
      const m = motherOf(s, p);
      return `${fullName(p)}, your ${kinOf(s, r)} by blood, is spoken of everywhere. ${deedOf(p)}. He walks behind the masks of ${houseName(s.families[r.house])} now, and few remember that he was born ${birthName(r)}.`
        + (m ? `\n\nHe still goes to see his mother, ${shortName(m)}, and brings her gifts. Scipio Aemilianus gave his own mother the fortune his adoptive grandmother left him, and Rome thought the better of him for it.` : '');
    },
    options: [
      {
        label: 'Go down to the Forum and be seen among his well-wishers.',
        labelFn: (s) => (s.player.inRome ? 'Go down to the Forum and be seen among his well-wishers.' : 'Write to him, and let it be known in Rome that you did.'),
        hint: (s, c) => { const p = P(s, c); return semi(`Dignitas ${sgn(RISE.dignitas)}`, `${p ? shortName(p) : 'his'}'s opinion ${sgn(RISE.son)}`); },
        effect: (s, c) => {
          const p = P(s, c)!;
          delete s.flags[ECHO + p.id];
          addOpinion(p, RISE.son, 'You stood by him in public');
          return fx.join(`Men see you there, and remember whose son he was`, fx.dignitas(s, RISE.dignitas), `${shortName(p)}'s opinion ${sgn(RISE.son)}`);
        },
      },
      {
        label: 'Write to his new father, and leave the glory to his house.',
        hint: (s, c) => { const p = P(s, c), f = RF(s, c); return semi(`${houseName(f)} ${sgn(RISE.house)}`, `${p ? shortName(p) : 'his'}'s opinion ${sgn(RISE.letter)}`, `stress ${sgn(RISE.stress)}`); },
        effect: (s, c) => {
          const p = P(s, c)!, f = RF(s, c)!;
          delete s.flags[ECHO + p.id];
          addRelation(s, f.id, RISE.house);
          addOpinion(p, RISE.letter, 'You let him be his new father\'s son');
          return fx.join(`A short letter, generous and plain. His new house is pleased, and so, quietly, is he`, `The ${gentes(f.nomen)} ${sgn(RISE.house)}`, `${shortName(p)}'s opinion ${sgn(RISE.letter)}`, fx.stress(s, RISE.stress));
        },
      },
    ],
  },
  adoptio_aversus: {
    id: 'adoptio_aversus', image: '🗣️',
    title: () => 'Your Blood Against You',
    valid: (s, c) => live(s, c),
    text: (s, c) => {
      const p = P(s, c), r = R(s, c);
      if (!p || !r) return '';
      const f = s.families[r.house];
      const party = f.faction !== player(s).faction ? `, whose party is the ${factionName(s, f.faction)} and not yours` : '';
      const kin = kinOf(s, r);
      return `${fullName(p)}, your ${kin} by blood, ${p.senator ? 'rose in the Senate this month and spoke against you' : 'has been speaking against you in the Forum'}, in the cause of ${houseName(f)}${party}. He does it well, with the voice he learned in your house.\n\n`
        + `A new name is a new house, with its own friends and its own enemies, and you are among them now. Men are watching to see what ${kin === 'son' || kin === 'nephew' ? 'the man who gave him away' : 'his own blood'} will do.`;
    },
    options: [
      {
        label: 'Go to him and remind him whose blood he is.',
        labelFn: (s) => (s.player.inRome ? 'Go to him and remind him whose blood he is.' : 'Write to him and remind him whose blood he is.'),
        hint: (s, c) => { const p = P(s, c), f = RF(s, c); const n = p ? shortName(p) : 'his'; return semi(`${pct(remindOdds(s))} (oratory) he listens: ${n}'s opinion ${sgn(TURN.won)}, ${houseName(f)} ${sgn(TURN.wonHouse)}`, `otherwise ${n}'s opinion ${sgn(TURN.lost)}, ${houseName(f)} ${sgn(TURN.lostHouse)}, stress ${sgn(TURN.stress)}`); },
        effect: (s, c) => {
          const p = P(s, c)!, f = RF(s, c)!;
          delete s.flags[ECHO + p.id];
          if (fx.roll(s, remindOdds(s))) {
            addOpinion(p, TURN.won, 'You reminded him whose blood he is');
            addRelation(s, f.id, TURN.wonHouse);
            return fx.join(`He hears you out, and says nothing for a long time. At the next sitting he is ill, and does not speak`, `${shortName(p)}'s opinion ${sgn(TURN.won)}`, `The ${gentes(f.nomen)} ${sgn(TURN.wonHouse)}`);
          }
          addOpinion(p, TURN.lost, 'You lectured him on his blood');
          addRelation(s, f.id, TURN.lostHouse);
          return fx.join(`"You sold me," he says, "three times." He speaks against you again, and better`, `${shortName(p)}'s opinion ${sgn(TURN.lost)}`, `The ${gentes(f.nomen)} ${sgn(TURN.lostHouse)}`, fx.stress(s, TURN.stress));
        },
      },
      {
        label: 'Let him go: he is his new father\'s son.',
        hint: (s, c) => semi(`${houseName(RF(s, c))} ${sgn(TURN.letGo)}`, `stress ${sgn(TURN.stress)}`),
        effect: (s, c) => {
          const p = P(s, c)!, f = RF(s, c)!;
          delete s.flags[ECHO + p.id];
          addRelation(s, f.id, TURN.letGo);
          return fx.join(`You do not answer him. It costs you more than you let anyone see`, `The ${gentes(f.nomen)} ${sgn(TURN.letGo)}`, fx.stress(s, TURN.stress));
        },
      },
    ],
  },
  adoptio_vacua: {
    id: 'adoptio_vacua', image: '🕯️',
    title: () => 'The House Is Empty',
    valid: (s, c) => live(s, c) && R(s, c)!.by === s.playerId,
    text: (s, c) => {
      const p = P(s, c), r = R(s, c);
      if (!p || !r) return '';
      const f = s.families[r.house];
      const h = theirHead(s, c);
      return `No son of yours is left in your house. ${fullName(p)} lives, but he is a son of ${houseName(f)} now, in law and in name.\n\n`
        + 'When Aemilius Paullus lost his two younger sons in the days of his triumph, the two he had given to the Fabii and the Scipios lived, and were not his. He told the people that he had prayed, if fortune meant to turn, that she would turn on his house and spare the state. She had, he said, and he bore it; and his house ended with him.\n\n'
        + (h ? `The rite that took your son could give him back, if ${shortName(h)} will part with the heir you gave him.`
          : f.headId === p.id ? `${shortName(p)} heads his new house now: no one can give him back to you.` : 'No man stands at the head of his new house to give him back to you.');
    },
    options: [
      {
        label: 'Ask for him back.',
        labelFn: (s, c) => { const h = theirHead(s, c), p = P(s, c); return h && p ? `Ask ${shortName(h)} to give ${shortName(p)} back to you.` : 'Ask for him back.'; },
        blocked: (s, c) => (theirHead(s, c) ? null : 'No one in his new house has the power to give him back.'),
        hint: (s, c) => { const f = RF(s, c); return semi(`${pct(f ? backOdds(s, f) : 0.15)} he agrees: your son comes home under the name he was born with, as your heir, and ${houseName(f)} ${sgn(VACUA.house)}`, `otherwise ${houseName(f)} ${sgn(VACUA.refused)}, stress ${sgn(VACUA.stress)}`); },
        effect: (s, c) => {
          const p = P(s, c)!, r = R(s, c)!, f = RF(s, c)!, h = theirHead(s, c)!;
          if (chance(s, backOdds(s, f))) {
            const was = fullName(p);
            bringBack(s, p, r);
            addRelation(s, f.id, VACUA.house);
            log(s, `${was} passes back into your house by the old rite, and is ${fullName(p)} again, your son and heir.`, 'family');
            s.player.houseHistory.push(`${yearLabel(s.year)}: ${was}, given in adoption, came home as ${fullName(p)}, the heir.`);
            return fx.join(`${shortName(h)} gives him back by the same rite that took him. Your son is ${fullName(p)} again, and your heir`, `The ${gentes(f.nomen)} ${sgn(VACUA.house)}`);
          }
          addRelation(s, f.id, VACUA.refused);
          return fx.join(`"You gave him to me," ${shortName(h)} says, "and he is all I have too," and he will not hear of it`, `The ${gentes(f.nomen)} ${sgn(VACUA.refused)}`, fx.stress(s, VACUA.stress));
        },
      },
      {
        label: 'Bear it, as Paullus did.',
        hint: () => semi(`Dignitas ${sgn(VACUA.dignitas)}`, `stress ${sgn(VACUA.grief)}`),
        effect: (s) => fx.join('You say what Paullus said, and the city honours you for it, and you go home to a house without a son', fx.dignitas(s, VACUA.dignitas), fx.stress(s, VACUA.grief)),
      },
    ],
  },
};
Object.assign(EVENTS, EV);
