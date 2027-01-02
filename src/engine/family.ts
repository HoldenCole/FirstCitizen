import { birthCtx } from './partus';
import { lastLines, lastWords } from './vitaeState';
import { passWish } from './propositumState';
import { imperialNames } from './factionNames';
import { dropPersonal } from './successionKeys';
import { dowryOfWife, recordDowry } from './dowryState';
import { dropDeadTrial } from './courts';
import { addBond, breach, inheritBonds } from './bonds';
import { eveOf } from './mortesState';
import { houseLine, houseTurn } from './domusMemoria';
import { deedsPass } from './deedsPass';
import { illnessFactor, inheritSchooling } from './education';
import { inheritVia, nameOn, roadOf, viaLessons } from './viaState';
import { beginWardship, heirsElder, isWard, settleHeirFather, TOGA_AGE } from './childState';
import { CALLINGS } from '../data/trades';
import type { GameState, Person, StatKey } from './types';
import { PRAENOMINA_M, femaleName } from '../data/names';
import { TRAITS } from '../data/traits';
import { clericHouse, fameMortality } from '../data/contemporaries';
import { lockedMortality } from './historyLock';
import { arcScripted } from './arcs';
import { medicusFactor, tutorBonus } from './householdState';
import { teacherBonus } from './commerce';
import { holdOutcome } from './sceneDate';
import { applyWill, dropWill, fertilityBoost, isEmancipated } from './decisionState';
import { chance, clamp, pick, rand, randInt } from './rng';
import { makePerson } from './newgame';
import { addOpinion, addRelation, addYears, age, fullName, gentes, log, nextOrdinal, player, playerFamilyMembers, rankOf, shortName, STAT_KEYS, yearLabel, yearsBetween, diesHow, houseHasMasks, inRomeWords, WED_AGE } from './util';
import { inheritDynast } from './dynastState';
import { inheritFollowing } from './followingState';
import { veiled } from './virgoState';
import { friendDeath, isFriend } from './intima';
import { markDeath } from './exitusState';
import { lifeDeeds } from './highPoints';
import { ruleScale } from './rules';
import { abroadSuccession } from './abroadState';
import { newTongues } from './linguae';
import { andList, bedside, deathPlace, placedByCause, slowDeath } from './valetudoState';
import { clearOldHead, oldHead } from './oldAgeState';
import { matchHouse, houseOfBirth } from './gensName';
import { betrothed, clearAmor, herOf } from './amorState';
import { ownMatches } from './ownClass';
import { captiveBar, exileAt, exileSeat, exileTerm, exileTown, wifeAtHome } from './exsiliumState';
import { inheritFaith } from './faithState';
import { atDeath } from './atDeath';
import { FREED_KIN_ODDS, isFreedman, isFreedSon, takePatronShare, wasSlave } from './libertusState';
import { deathScene as kinDeathScene } from './contuberniumState'; // which deaths in the house are scenes of their own (R529)

export interface Match {
  person: Person;
  dowry: number;
  acceptChance: number;
  familyName: string;
  /** the house that gives her (or him): a widow's house of birth, not her late husband's (engine/gensName.ts) */
  houseId?: string;
  /** why the house would or would not accept, in numbers */
  why?: string;
  /** a bride of the house's own station (engine/ownClass.ts): her father's trade; she stands in no list of houses */
  station?: string;
  /** she has buried a husband */
  widow?: boolean;
}


/** Social weight of a house, for matchmaking */
function housePrestige(s: GameState, familyId: string): number {
  const f = s.families[familyId];
  // the house of the man on the throne has his standing too, as yours has your own (R834)
  return f.prestige + Math.log10(1 + f.wealth) * 5 + (f.id === s.people[s.princepsId ?? '']?.familyId ? 60 : 0);
}

export function playerHouseStanding(s: GameState): number {
  const pc = player(s);
  const fam = s.families[s.playerFamilyId];
  return fam.prestige + rankOf(s, pc) * 12 + Math.log10(1 + Math.max(0, s.player.money)) * 5 + pc.dignitas / 15;
}

/** Eligible brides/grooms for a member of the player's house. */
/** Roman law forbade marriage with a parent, a child, a brother or a sister (half-blood too): a son adopted into
 *  another house, or a foundling taken back, is still kin by blood (expositio.ts, adoptioRogata.ts). */
export function bloodKin(a: Person, b: Person): boolean {
  return (!!a.fatherId && a.fatherId === b.fatherId) || (!!a.motherId && a.motherId === b.motherId)
    || a.fatherId === b.id || a.motherId === b.id || b.fatherId === a.id || b.motherId === a.id;
}

/** Months after a wife's or a husband's death in which no match is made. */
const MOURNED = 3;
/** Why no match can be made for this one now, whoever is asked: a prisoner arranges nothing, and no father gives his
 *  daughter to a man under sentence, nor to one who is not there to lead her home. Nobody marries before eighteen. An exile still settles his children's matches by letter. */
/** No wedding torches in February, for the dead, nor in May (Ovid, Fasti 2.557-62, 5.487-90), while Rome keeps the old days. */
export const noWeddings = (s: GameState): boolean => (s.month === 1 || s.month === 4) && s.year < 380;
export function matchBar(s: GameState, forId: string): string | null {
  // a man with a ring on somebody's finger asks nobody else (engine/amor.ts, R874)
  if (forId === s.playerId && betrothed(s) && herOf(s)) return `You are betrothed to ${shortName(herOf(s)!)}.`;
  return dayBar(s, forId) ?? (noWeddings(s) ? (s.month === 1 ? 'February belongs to the dead, and nobody marries in it. Ask again in March.' : 'It is unlucky to marry in May. Ask again in June.') : null);
}
/** The same, whatever the month is: a woman may be called upon in February. */
export function dayBar(s: GameState, forId: string): string | null {
  if (captiveBar(s)) return captiveBar(s);
  if (isWard(s)) return 'You are not of age. Weddings in your house are your guardian\'s to arrange.';
  const who = s.people[forId];
  const lost = Object.values(s.people).find((p) => !p.alive && p.spouseId === forId && p.deathYear !== undefined && yearsBetween(p.deathYear, s.year) * 12 + s.month - (p.diedMonth ?? 0) < MOURNED);
  if (who && lost && !who.spouseId) return `${shortName(lost)} is hardly buried. Nobody will talk about a wedding with ${forId === s.playerId ? 'you' : shortName(who)} for another month or two.`;
  if (s.flags.heresAt !== undefined && s.stats.monthsPlayed - s.flags.heresAt < 2) return 'The house is in black for the man who was its head. Nobody will talk about a wedding for another month or two.';
  // his own wedding wants him there: the groom leads her home from her father's door
  if (forId === s.playerId && !who?.exiled && !s.player.inRome) return s.player.soldier ? 'You are with the legion. A wedding must wait until you are home.' : 'You are away from Rome. A wedding must wait until you are home.';
  if (who && !who.exiled && age(s, who) < WED_AGE) return `${forId === s.playerId ? 'You are' : `${shortName(who)} is`} too young to marry.`;
  return who?.exiled ? `${forId === s.playerId ? 'You are' : `${shortName(who)} is`} in exile: no house gives its daughter to a man under sentence.` : null;
}

export function marriageCandidates(s: GameState, forId: string, /** she is on the list, wherever she stands on it */ keep?: string): Match[] {
  const who = s.people[forId];
  const wantGender = who.gender === 'm' ? 'f' : 'm';
  const myAge = age(s, who);
  const standing = playerHouseStanding(s);
  const out: Match[] = [];
  if (matchBar(s, forId)) return out;
  if (wasSlave(s, forId)) return out; // no house of the lists marries a freed slave (libertusState.ts noMatch)
  for (const p of Object.values(s.people)) {
    if (!p.alive || p.gender !== wantGender || p.spouseId || p.betrothedTo || p.exiled || p.vestal !== undefined || bloodKin(p, who)) continue;
    if (s.families[p.familyId].isPlayer || clericHouse(s.families[p.familyId])) continue;
    if (putAway(s, who, p)) continue; // a divorced wife is not offered to the same man again
    // Antonia is offered by the Antonii, not by the house of the husband she buried (engine/gensName.ts)
    const { fam, label } = matchHouse(s, p);
    const a = age(s, p);
    if (wantGender === 'f' && (a < WED_AGE || a > 38)) continue;
    if (wantGender === 'm' && (a < WED_AGE || a > 60)) continue;
    if (Math.abs(a - myAge) > 25) continue;
    const theirs = housePrestige(s, fam.id);
    const gap = (theirs - standing) / 40;
    let accept = 0.6 - gap * 0.5 + fam.relation / 200;
    const why = [`their house ${Math.round(theirs)} against yours ${Math.round(standing)} (${gap > 0 ? '−' : '+'}${Math.round(Math.abs(gap * 50))}%)`];
    if (fam.relation) why.push(`relation ${fam.relation > 0 ? '+' : '−'}${Math.round(Math.abs(fam.relation / 2))}%`);
    if (fam.faction === who.faction) { accept += 0.05; why.push('same faction +5%'); }
    if (forId !== s.playerId && nameOn(who) >= 20) { const x = nameOn(who) >= 75 ? 0.1 : nameOn(who) >= 45 ? 0.07 : 0.04; accept += x; why.push(`${who.gender === 'f' ? 'her' : 'his'} own name +${Math.round(x * 100)}%`); }
    if (s.families[s.playerFamilyId].patrician && fam.patrician) { accept += 0.08; why.push('both patrician +8%'); }
    if (isFreedman(s) || isFreedSon(s)) { accept -= FREED_KIN_ODDS; why.push(`${isFreedman(s) ? 'you were a slave' : 'your father was a slave'} −${Math.round(FREED_KIN_ODDS * 100)}%`); }
    const dowry = wantGender === 'f' ? Math.round(Math.max(2000, fam.wealth * 0.04) / 100) * 100 : 0;
    out.push({ person: p, dowry, acceptChance: clamp(accept, 0.03, 0.97), familyName: label, houseId: fam.id, why: `60% base; ${why.join('; ')}. Your house's standing rises with office, dignitas and wealth; banquets raise the relation.` });
  }
  // to a young man the young women first (R728)
  const late = (m: Match): number => (wantGender === 'f' && myAge <= 30 && age(s, m.person) > 24 ? 1 : 0);
  out.sort((a, b) => late(a) - late(b) || housePrestige(s, b.houseId ?? b.person.familyId) - housePrestige(s, a.houseId ?? a.person.familyId));
  // two girls of one house can share a name and an age (cousins of different branches): list one
  const seen = new Set<string>(), kept = keep ? out.find((m) => m.person.id === keep) : undefined;
  if (kept) return [kept];
  return out.filter((m) => { const k = `${fullName(m.person)}|${age(s, m.person)}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 18);
}

const REFUSED_FOR = 6; // months a house's no stands before it will hear the question again
const refusals = (s: GameState): [string, number][] => (s.sflags.matchNo ? s.sflags.matchNo.split('|').map((x) => { const i = x.lastIndexOf(':'); return [x.slice(0, i), Number(x.slice(i + 1))]; }) : []);
export function noteRefusal(s: GameState, id: string): void {
  const now = s.year * 12 + s.month;
  s.sflags.matchNo = [...refusals(s).filter(([k, at]) => k !== id && now - at < REFUSED_FOR), [id, now]].map(([k, at]) => `${k}:${at}`).join('|');
}
/** Why this one cannot be asked for now: the house has said no, and has not had time to change its mind. */
export function refusedLately(s: GameState, id: string): string | null {
  const at = refusals(s).find(([k]) => k === id)?.[1];
  const left = at === undefined ? 0 : REFUSED_FOR - (s.year * 12 + s.month - at);
  return left > 0 && left <= REFUSED_FOR ? `They have said no. Ask again in ${left === 1 ? 'a month' : `${left} months`}.` : null;
}

/** Why a great house said no, in the words that come back to you; the sum behind it stands with the match itself (`why`). */
export function matchNoWords(s: GameState, m: Match): string {
  const f = s.families[m.houseId ?? m.person.familyId], gap = housePrestige(s, f.id) - playerHouseStanding(s);
  if (isFreedman(s) || isFreedSon(s)) return `Nobody says why. The steward who sees you to the door remarks that ${isFreedman(s) ? 'you speak very good Latin, considering' : 'he knew your father, when your father was in service'}.`;
  if (f.relation <= -15) return 'There is old ill feeling between the two houses, and it was in the room before you were.';
  if (gap >= 25) return 'They are too kind to say that they had been hoping for more. They say that it is early yet.';
  if (gap >= 8) return 'Their house stands a little higher than yours, and they have noticed. Office would mend it, or a few good dinners.';
  const no = ['There was no reason against it. There was another name on the table, and it had been there longer.', 'The father was for it. The grandmother was not, and it is her house.', 'They thank you. They had as good as promised a cousin, they say, and they look as if they wished that they had not.',
    'They would like to wait for a year. Nobody says for what.', 'It was going well until somebody asked what you meant to do with your life, and you told them.', 'They talked about the weather for an hour, and then a slave brought your cloak. You had not asked for it.'];
  return no[(refusals(s).length + s.year * 12 + s.month + 12_000) % no.length];
}
export const ownNo = (s: GameState, m: Match): string => (s.player.money < 0 ? 'He has heard what you owe, and to whom, and he names the sum.'
  : s.flags.peregrinus ? '"You are no citizen," he says, "and her children would be none. I am sorry. It is a good cup of wine."'
    : age(s, player(s)) - age(s, m.person) > 12 ? 'He looks at your hair, and then at the door of the room where she is, and asks how old you are.' : 'He has nothing against you. He would like to wait a year, and see.');

/** How a father's own search for his daughter goes on when the other house has said yes: she may be asked, the day is set,
 *  and the wedding is lived through (engine/nuptiae.ts, which reads this file and so gives itself in here; R873). */
let herDay: ((s: GameState, d: Person, g: Person) => string | undefined) | undefined;
export const bringToTheDay = (f: NonNullable<typeof herDay>): void => { herDay = f; };

export function proposeMarriage(s: GameState, forId: string, targetId: string, /** they said yes: a ring first, and the wedding some months from now (engine/amor.ts) */ ring?: (m: Match) => string): { ok: boolean; text: string; /** they say yes, and nothing is sworn yet */ open?: true } {
  if (s.people[forId] && veiled(s, s.people[forId])) return { ok: false, text: `${shortName(s.people[forId])} has taken the veil, and will never marry.` };
  const bar = matchBar(s, forId);
  if (bar) return { ok: false, text: bar };
  const wait = refusedLately(s, targetId);
  if (wait) return { ok: false, text: wait };
  const own = ownMatches(s, forId).find((x) => x.person.id === targetId);
  if (own) {
    if (rand(s) >= own.acceptChance) return noteRefusal(s, targetId), { ok: false, text: `Her father, ${own.station}, hears you out over a cup of wine and says no. ${ownNo(s, own)}` };
    if (ring) return { ok: true, open: true, text: ring(own) };
    return { ok: true, text: `Agreed! ${marryOwnClass(s, forId, own)}` };
  }
  const m = marriageCandidates(s, forId).find((x) => x.person.id === targetId);
  if (!m) {
    const [a, b] = [s.people[forId], s.people[targetId]];
    return { ok: false, text: a && b && putAway(s, a, b) ? `The marriage of ${shortName(a)} and ${shortName(b)} ended in divorce, and her house will not give her to him a second time.` : 'That match is no longer possible.' };
  }
  const who = s.people[forId];
  const target = m.person;
  // a widow goes back to the house of her birth, which gives her again (engine/gensName.ts)
  if (m.houseId && m.houseId !== target.familyId && s.families[m.houseId]) { target.familyId = m.houseId; s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1; }
  if (rand(s) >= m.acceptChance) {
    addRelation(s, target.familyId, -3);
    noteRefusal(s, targetId);
    return { ok: false, text: `The house of ${m.familyName} politely declines. ${matchNoWords(s, m)}` };
  }
  const day = who.gender === 'f' && who.fatherId === s.playerId ? herDay?.(s, who, target) : undefined;
  if (day) return { ok: true, open: true, text: day };
  if (ring) return { ok: true, open: true, text: ring(m) };
  marry(s, who, target, m.dowry);
  return { ok: true, text: `Agreed! ${fullName(who)} will marry ${fullName(target)}.${m.dowry ? ` The dowry brings ${m.dowry.toLocaleString()} denarii.` : ''}` };
}

/** These two were married and divorced (flags divorced_<husband>_<wife>). */
const putAway = (s: GameState, a: Person, b: Person): boolean => !!s.flags[`divorced_${a.gender === 'm' ? `${a.id}_${b.id}` : `${b.id}_${a.id}`}`];

/** A wedding of the street: no house is allied by it, and nobody's votes come with her. */
export function marryOwnClass(s: GameState, forId: string, m: Match): string {
  const who = s.people[forId];
  const bride = m.person;
  s.people[bride.id] = bride;
  bride.familyId = who.familyId;
  who.spouseId = bride.id;
  bride.spouseId = who.id;
  bride.opinion = Math.max(bride.opinion, 40);
  s.flags[`wed_${bride.id}`] = s.year * 12 + s.month; // no child before nine months are out
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
  s.player.money += m.dowry;
  recordDowry(s, bride.id, m.dowry);
  log(s, `Wedding: ${fullName(who)} and ${fullName(bride)}, whose father is ${m.station}.`, 'family');
  // a wedding of the street is lived through like any other (engine/coniunx.ts)
  if (forId === s.playerId) s.pending.push({ eventId: 'sponsa_loquitur', ctx: { pid: bride.id } });
  return `${forId === s.playerId ? 'You marry' : `${fullName(who)} will marry`} ${fullName(bride)}, whose father is ${m.station}. She brings ${m.dowry.toLocaleString()} denarii, which is most of what he had.`;
}

export function marry(s: GameState, a: Person, b: Person, dowry: number): void {
  a.spouseId = b.id;
  b.spouseId = a.id;
  s.flags[`wed_${a.gender === 'f' ? a.id : b.id}`] = s.year * 12 + s.month; // no child before nine months are out
  const playerSide = s.families[a.familyId].isPlayer ? a : b;
  const other = playerSide === a ? b : a;
  const otherFam = s.families[other.familyId];
  addRelation(s, otherFam.id, 30);
  otherFam.alliance = true;
  // the bride's (or groom's) kin are your kin now
  for (const k of Object.values(s.people)) if (k.alive && k.familyId === otherFam.id && k.id !== other.id) addOpinion(k, 15, 'Your houses are joined by marriage');
  addOpinion(other, 20, 'Married into your house');
  // the head of her (or his) house is bound to yours: divorcing her later breaks faith with him (engine/bonds.ts)
  if (otherFam.headId && otherFam.headId !== other.id) addBond(s, 'amicitia', otherFam.headId, `the marriage of ${fullName(a)} and ${fullName(b)}`);
  // Bride moves into the husband's household (in practice — marriage sine manu kept her legally in her father's family)
  if (playerSide.gender === 'm') {
    other.bornIn = otherFam.id;
    other.familyId = playerSide.familyId;
    s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
    other.opinion = Math.max(other.opinion, 40);
    s.player.money += dowry;
    recordDowry(s, other.id, dowry); // what she brought is what she takes home (dowryBack below, engine/dos.ts)
    s.flags[`alliance_${otherFam.id}`] = 1;
  } else {
    // a daughter of the house marries out
    playerSide.familyId = other.familyId;
    s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
    s.flags[`alliance_${otherFam.id}`] = 1;
    const paid = Math.round(Math.max(1000, s.player.money * 0.05));
    s.player.money -= paid;
    log(s, `Wedding: ${fullName(a)} and ${fullName(b)}. The houses are joined; her dowry costs ${paid.toLocaleString()} denarii.`, 'family');
    return;
  }
  log(s, `Wedding: ${fullName(a)} and ${fullName(b)}. The houses are joined.`, 'family');
  // your own wedding is lived through: she asks to speak before the day (engine/coniunx.ts)
  if (playerSide.id === s.playerId) s.pending.push({ eventId: 'sponsa_loquitur', ctx: { pid: other.id } });
}

/** The dowry a divorced wife takes home: the dowry she brought, whatever you have made or lost since. */
export const dowryBack = (s: GameState): number => { const w = s.people[player(s).spouseId ?? '']; return w ? dowryOfWife(s, w) : 0; };

/** End a marriage. 'pay': you repay her dowry here; 'returned': the caller has settled the money; 'kept': you keep it. */
export function divorce(s: GameState, personId: string, dowry: 'pay' | 'returned' | 'kept' = 'pay'): string {
  const a = s.people[personId];
  const b = a.spouseId ? s.people[a.spouseId] : undefined;
  if (!b) return 'Not married.';
  // what goes back is reckoned while she is still his wife (dowryBack reads the marriage)
  const back = personId === s.playerId && dowry === 'pay' ? dowryBack(s) : 0;
  a.spouseId = undefined;
  b.spouseId = undefined;
  s.flags[`divorced_${a.gender === 'm' ? `${a.id}_${b.id}` : `${b.id}_${a.id}`}`] = 1;
  // she returns to her birth family: find a family with her nomen
  const fam = b.familyId === a.familyId || b.gender === 'f' ? houseOfBirth(s, b) : undefined;
  if (fam) {
    b.familyId = fam.id;
    s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
    fam.alliance = false;
    addRelation(s, fam.id, -35);
    delete s.flags[`alliance_${fam.id}`];
  }
  // the man bound to you by this marriage (engine/bonds.ts), whoever heads her house now
  const parts: string[] = [];
  if (personId === s.playerId) {
    const pids = new Set((s.player.bonds ?? []).filter((x) => x.broken === undefined && x.why.startsWith('the marriage of') && x.why.includes(fullName(b))).map((x) => x.pid));
    for (const pid of pids) { const br = breach(s, pid, 'you divorced his kinswoman'); if (br) parts.push(br); }
    if (dowry === 'pay') { s.player.money -= back; parts.unshift(`her dowry goes back with her (−${back.toLocaleString()} denarii)`); }
  }
  log(s, `${fullName(a)} divorces ${fullName(b)}. ${dowry === 'kept' ? 'The dowry stays with your house.' : dowry === 'pay' ? 'The dowry is returned.' : 'Her dowry is to go back.'}`, 'family');
  return ['The marriage is dissolved. Her family is offended (−35)', ...parts].join('; ') + '.';
}

/** Away from his wife: abroad on any errand, with the legions, or in exile. */
const fromHome = (s: GameState): boolean => !s.player.inRome || !!s.player.soldier || !!s.player.command || !!player(s).exiled;
/** Was the head of the house away in the month a child born now was got? His last absence is kept as two dates (absFrom, absTo). */
function gotWhileAway(s: GameState, now: number): boolean {
  if (fromHome(s)) { if (s.flags.absFrom === undefined || s.flags.absTo !== undefined) { s.flags.absFrom = now; delete s.flags.absTo; } }
  else if (s.flags.absFrom !== undefined && s.flags.absTo === undefined) s.flags.absTo = now;
  // and every one of the last twelve months, a bit each (the lowest is this one): two absences close together, and the second
  // date alone would have forgotten the first
  s.flags.absBits = (((s.flags.absBits ?? 0) << Math.min(12, Math.max(0, now - (s.flags.absBitsAt ?? now)))) | (fromHome(s) ? 1 : 0)) & 0xfff;
  s.flags.absBitsAt = now;
  if (s.flags.absBits & (1 << 9)) return true;
  const from = s.flags.absFrom, got = now - 9;
  return from !== undefined && got >= from && (s.flags.absTo === undefined || got < s.flags.absTo);
}

/** Monthly chance of births in the player's house */
export function birthTick(s: GameState): void {
  const away = gotWhileAway(s, s.year * 12 + s.month);
  for (const w of playerFamilyMembers(s)) {
    if (w.gender !== 'f' || !w.spouseId) continue;
    const h = s.people[w.spouseId];
    if (!h?.alive || (away && h.id === s.playerId)) continue;
    const apart = h.id === s.playerId && wifeAtHome(s, w); // she kept the house: a child got before he went is born there
    const a = age(s, w);
    if (a < 15 || a > 44) continue;
    const kids = w.childrenIds.length;
    // a mother needs a year between children
    const now = s.year * 12 + s.month;
    if (w.childrenIds.some((id) => { const c = s.people[id]; return c && now - (c.birthYear * 12 + (c.birthMonth ?? 0)) < 12; })) continue;
    const bore = s.flags[`bore_${w.id}`]; // of a child the house gave up, whose record is gone (engine/expositio.ts)
    if (bore !== undefined && now - bore < 12) continue;
    const wed = s.flags[`wed_${w.id}`];
    if (wed !== undefined && now - wed < 9) continue;
    const p = (a < 35 ? 0.045 : 0.02) * Math.pow(0.82, kids) * (h.health / 100) * (h.id === s.playerId ? fertilityBoost(s) : 1);
    if (rand(s) >= p) continue;
    const male = chance(s, 0.5);
    const fam = s.families[h.familyId];
    const female = femaleName(fam.nomen);
    const usedPraen = new Set(h.childrenIds.map((id) => s.people[id]?.praenomen));
    const praen = male ? (usedPraen.has(h.praenomen) ? pick(s, PRAENOMINA_M.filter((x) => !usedPraen.has(x))) : h.praenomen) : undefined;
    const kid = makePerson(s, {
      familyId: h.familyId, gender: male ? 'm' : 'f', birthYear: s.year, birthMonth: s.month,
      nomen: male ? fam.nomen : femaleName(fam.nomen), cognomen: male ? fam.cognomen : nextOrdinal(s, h.familyId, female),
      praenomen: praen, fatherId: h.id, motherId: w.id, opinion: 70, faction: h.faction,
      stats: inheritStats(s, h, w),
    });
    h.childrenIds.push(kid.id);
    w.childrenIds.push(kid.id);
    // childbirth was dangerous
    const mine = h.id === s.playerId;
    // whose child: yours, or your son's (a grandchild is news too)
    const parents = mine ? 'your house' : `your ${relationLabel(s, h)} ${h.praenomen ?? shortName(h)} and his wife ${w.nomen}`;
    if (chance(s, 0.03)) {
      const rel = relationLabel(s, w); // before the marriage is dissolved: your wife, or your son's
      w.alive = false;
      w.deathYear = s.year; w.diedMonth = s.month;
      h.spouseId = undefined;
      log(s, `${fullName(w)} dies giving birth to ${male ? 'a son' : 'a daughter'}, ${fullName(kid)}. The house mourns.`, 'family');
      // a wife of the head of the house is a scene of her own (engine/contubernium.ts, R529); a son's wife the plain Mourning
      s.pending.push(kinDeathScene(s, w, rel, { name: fullName(w), rel, note: `${male ? 'Her son' : 'Her daughter'}, ${fullName(kid)}, lives: the nurse holds the child up to ${mine ? 'you' : `${h.praenomen ?? 'his father'}`}.`, how: 'childbirth', kid: kid.id }));
    } else {
      log(s, `A ${male ? 'son' : 'daughter'} is born to ${parents}: ${fullName(kid)}.${mine && h.exiled && !apart ? ` ${w.nomen} had followed you into exile, and the child is born there.` : ''}`, 'family');
      if (h.id === s.playerId) { s.pending.push({ eventId: 'birth', ctx: birthCtx(s, kid) }); if (chance(s, 0.4)) s.pending.push({ eventId: 'birth_nurse', ctx: { childId: kid.id } }); }
    }
  }
}

function inheritStats(s: GameState, a: Person, b: Person): Person['stats'] {
  const st = {} as Person['stats'];
  for (const k of STAT_KEYS) st[k] = clamp(Math.round((a.stats[k] + b.stats[k]) / 4 + randInt(s, 0, 3)), 0, 12);
  return st;
}

/** The most a child can come to by practice at home: more with each year, and more with a good teacher in the house.
 *  Beyond it he learns from schools, from the men he follows, and from his own life. */
export const homeCeiling = (years: number, teacher: number): number => 4 + Math.floor(years / 2) + teacher;

/** Yearly education growth for children of the house with a chosen focus */
export function educationTick(s: GameState): void {
  for (const c of playerFamilyMembers(s)) {
    const a = age(s, c);
    if (a < 6 || a > 17 || c.id === s.playerId) continue;
    const focus: StatKey = c.education ?? roadOf(c)?.main ?? pick(s, STAT_KEYS); // left to itself, the house teaches what his road asks for
    const teacher = a >= 7 ? Math.max(tutorBonus(s), teacherBonus(s)) : 0;
    const gain = randInt(s, 1, 2) + teacher, top = homeCeiling(a, teacher), got = clamp(top - c.stats[focus], 0, gain);
    c.stats[focus] += got;
    // what he has no more room for in it goes into whatever he is weakest at
    if (gain > got) { const weak = STAT_KEYS.reduce((x, k) => (c.stats[k] < c.stats[x] ? k : x)); c.stats[weak] += clamp(top - c.stats[weak], 0, gain - got); }
    viaLessons(s, c, (teacher) => homeCeiling(a, teacher)); // a teacher of his own (R872)
    // the grammaticus and the rhetor are courses now (engine/education.ts schoolingMonthly)
    if (chance(s, 0.3)) {
      const other = pick(s, STAT_KEYS);
      c.stats[other] = clamp(c.stats[other] + 1, 0, 25);
    }
  }
}

/** Real men the game knows only as names on its houses' lists, and the year they died: Hortensius the orator in 50 BC
 *  (Cicero, Brutus 1-6). */
const LIVED_TO: Record<string, number> = { 'Quintus|Hortensius|Hortalus': -50 };

export function mortality(s: GameState, p: Person): number {
  const a = age(s, p);
  let base = a < 5 ? 0.06 : a < 16 ? 0.008 : a < 40 ? 0.008 : a < 55 ? 0.018 : a < 65 ? 0.04 : a < 75 ? 0.09 : 0.18;
  base *= 1 + (60 - p.health) / 60;
  for (const t of p.traits) base *= 1 - (TRAITS[t]?.health ?? 0) / 20;
  // in the Year of the Four Emperors each reign ends as history tells it (engine/imperialBeats.ts), not by the death clock
  if (s.flags.fourEmperors === 1 && p.id === s.princepsId) return 0;
  // a man whose death an arc under way will tell on its date does not die in bed before it
  if (arcScripted(s, p.hist)) return 0;
  // nor does a real man of the day who bears his full name and has no entry of his own (LIVED_TO)
  if (s.year < (LIVED_TO[`${p.praenomen}|${p.nomen}|${p.cognomen ?? ''}`] ?? -Infinity)) return 0;
  const fame = lockedMortality(s, p) ?? fameMortality(s, p); // on history's rails he lives to his year (engine/historyLock.ts)
  if (fame === 0) return 0; // a famous man with history still ahead of him lives to see it (violence can still take him)
  base *= fame;
  if (s.families[p.familyId]?.isPlayer) base *= medicusFactor(s) * illnessFactor(s);
  base *= ruleScale(s, 'mortality'); // the Mortality dial (engine/rules.ts)
  return clamp(base, 0.001, 0.6);
}

/** Yearly aging/health check for everyone; returns ids who died. */
export function yearlyHealth(s: GameState): string[] {
  const dead: string[] = [];
  for (const p of Object.values(s.people)) {
    if (!p.alive) { delete p.currentOffice; continue; } // a dead man holds no office (games saved before killPerson took it from him)
    const a = age(s, p);
    if (p.id === s.playerId) continue; // the player's health is simulated monthly
    let hd = a > 50 ? -randInt(s, 1, 4) : a > 35 ? -randInt(s, 0, 2) : randInt(s, -1, 2);
    for (const t of p.traits) hd += TRAITS[t]?.health ?? 0;
    p.health = clamp(p.health + hd, 1, 100);
    if (rand(s) < mortality(s, p)) {
      killPerson(s, p);
      dead.push(p.id);
    }
  }
  return dead;
}

/** `quiet`: the caller tells the death itself (no separate Mourning scene, which would hide its text). */
/** Whose death is always a scene, whatever house they died in. */
const NEAR_KIN = new Set(['wife', 'husband', 'daughter', 'son', 'mother', 'father', 'adoptive father', 'brother', 'sister']);
export function killPerson(s: GameState, p: Person, cause = '', quiet = false): void {
  const rel = relationLabel(s, p); // before the marriage is dissolved: a wife is still a wife on the day she dies
  const widower = s.people[p.spouseId ?? ''];
  p.alive = false;
  p.deathYear = s.year; p.diedMonth = s.month;
  if (p.spouseId) {
    const sp = s.people[p.spouseId];
    if (sp) sp.spouseId = undefined;
  }
  // every seat he held, including a life priesthood hidden under a yearly magistracy (Nasica was consul and Pontifex Maximus)
  for (const [o, ids] of Object.entries(s.magistrates)) if (ids.includes(p.id)) s.magistrates[o] = ids.filter((x) => x !== p.id);
  delete p.currentOffice;
  if (s.player.heirId === p.id) delete s.player.heirId; // the will names a living man
  const fam = s.families[p.familyId];
  const leads = fam.headId === p.id && !fam.isPlayer;
  // his son leads after him; a boy only when the house has no grown man left
  const grown = (c?: Person): boolean => !!c?.alive && c.gender === 'm' && c.familyId === fam.id && age(s, c) >= 17;
  const heir = leads
    ? p.childrenIds.map((id) => s.people[id]).find(grown)
      ?? Object.values(s.people).filter((c) => c.id !== p.id && grown(c)).sort((x, y) => y.dignitas - x.dignitas)[0]
      ?? p.childrenIds.map((id) => s.people[id]).find((c) => c?.alive && c.gender === 'm' && c.familyId === fam.id)
      ?? Object.values(s.people).find((x) => x.alive && x.familyId === fam.id && x.gender === 'm')
    : undefined;
  if (fam.isPlayer && p.id !== s.playerId) {
    log(s, `${fullName(p)} has died${cause}.`, 'family');
    // near kin are a scene of their own, with how it happened (engine/contubernium.ts, R529); the rest the plain Mourning
    if (p.id === s.sflags.oldHead) {
      // the old head of the house: his name counts for the house now, and his deathbed is a scene (engine/oldAge.ts)
      fam.prestige += Math.round(p.dignitas / 40) + (s.flags[`tomb_${p.id}`] ? 6 : 0);
      delete s.flags[`tomb_${p.id}`];
      s.player.houseHistory.push(`${yearLabel(s.year)}: death of ${fullName(p)}, who had handed the house to ${shortName(player(s))}, aged ${age(s, p)}.`);
    }
    if (p.id === s.sflags.oldHead && p.exiled) s.pending.push({ eventId: 'pater_procul', ctx: { pid: p.id, name: shortName(p), rel: s.sflags.paterRel ?? rel, where: s.sflags.paterWhere ?? 'abroad', age: age(s, p) } });
    else if (p.id === s.sflags.oldHead && !quiet && !cause) s.pending.push({ eventId: 'pater_lectus', ctx: { pid: p.id, name: shortName(p), rel, age: age(s, p) } });
    else if (!quiet) s.pending.push(kinDeathScene(s, p, rel, { name: fullName(p), rel, age: age(s, p), ...(/^, killed /.test(cause) ? { fell: cause.slice(2) } : {}) }));
  } else if (p.id !== s.playerId && !quiet && NEAR_KIN.has(rel)) {
    // a sister or a daughter married into another house, a mother married again: hers is a death in his family too (R545e)
    log(s, `${shortName(p)}, your ${rel}, has died${cause}.`, 'family');
    s.pending.push(kinDeathScene(s, p, rel, { name: fullName(p), rel, age: age(s, p), ...(widower?.alive ? { house: shortName(widower) } : {}) }));
  } else if (!fam.isPlayer && !quiet && isFriend(s, p)) {
    // a sworn friend is a scene, never one name among the month's deaths (engine/coniunx.ts amicus_mortuus)
    log(s, `${shortName(p)}, your friend, has died${cause}.`, 'family');
    friendDeath(s, p, cause);
  } else if (!fam.isPlayer && ((!quiet && markDeath(s, p, cause, leads)) || p.dignitas > 150 || leads || (!quiet && p.hist && cause))) { // a famous man's end is told whatever his rank
    // a Roman house names its eldest son for his father: say so, or the son's next deed reads like a dead man's
    const namesake = heir && shortName(heir) === shortName(p)
      ? ` His ${heir.fatherId === p.id ? 'son' : 'kinsman'} of the same name, ${age(s, heir)} years old, now leads the ${gentes(fam.nomen)}.`
      : '';
    log(s, `${shortName(p)} has died${/^\w/.test(cause) ? ' ' : ''}${cause}.${namesake}`, 'info');
  }
  if (leads) fam.headId = heir?.id;
  if (s.senate.princepsSenatus === p.id) delete s.senate.princepsSenatus; // his place is empty until the next censors fill it
  dropDeadTrial(s);
}

/** Brothers by adoption: one was adopted by the other's father, or the same man adopted both. */
const sameHouseFather = (a: Person, b: Person): boolean =>
  (!!a.adoptedBy && (a.adoptedBy === b.fatherId || a.adoptedBy === b.adoptedBy)) || (!!b.adoptedBy && b.adoptedBy === a.fatherId);

export function relationLabel(s: GameState, p: Person): string {
  const pc = player(s);
  if (p.id === pc.spouseId) return p.gender === 'f' ? 'wife' : 'husband';
  if (pc.childrenIds.includes(p.id)) return p.gender === 'f' ? 'daughter' : 'son';
  if (p.id === pc.motherId) return 'mother';
  if (p.id === pc.fatherId) return 'father';
  if (p.id === pc.adoptedBy) return 'adoptive father';
  // brothers by blood, or by the father who adopted one of them
  const sib = (x?: Person) => !!x && x.id !== pc.id && ((!!x.motherId && x.motherId === pc.motherId) || (!!x.fatherId && x.fatherId === pc.fatherId) || sameHouseFather(x, pc));
  const f = (id?: string) => (id ? s.people[id] : undefined);
  const m = p.gender === 'm';
  if (sib(p)) return m ? 'brother' : 'sister';
  if (pc.childrenIds.some((c) => f(c)?.childrenIds.includes(p.id))) return m ? 'grandson' : 'granddaughter';
  if (sib(f(p.fatherId)) || sib(f(p.motherId))) return m ? 'nephew' : 'niece';
  const parents = [f(pc.fatherId), f(pc.motherId)];
  if (p.id === parents[0]?.fatherId || p.id === parents[1]?.fatherId) return 'grandfather';
  if (p.id === parents[0]?.motherId || p.id === parents[1]?.motherId) return 'grandmother';
  if (parents.some((x) => x && ((x.fatherId && x.fatherId === p.fatherId) || (x.motherId && x.motherId === p.motherId)) && x.id !== p.id)) return m ? 'uncle' : 'aunt';
  if (pc.childrenIds.some((c) => f(c)?.spouseId === p.id)) return m ? 'son-in-law' : 'daughter-in-law';
  if (parents.some((x) => x && p.childrenIds.some((c) => f(c)?.fatherId === x.fatherId && x.fatherId && f(c)?.id !== x.id))) return m ? 'uncle' : 'aunt';
  if (p.spouseId && sib(f(p.spouseId))) return m ? 'brother-in-law' : 'sister-in-law';
  if (p.childrenIds.some((c) => sib(f(c))) || p.childrenIds.includes(pc.id)) return m ? 'stepfather' : 'stepmother';
  if (putAway(s, pc, p)) return m ? 'former husband' : 'former wife';
  return m ? 'kinsman' : 'kinswoman';
}

/** Possible heirs: sons first (eldest), then brothers, then adopted. */
export function heirCandidates(s: GameState): Person[] {
  const pc = player(s);
  // a living father of the heir start does not inherit from his son
  const fam = playerFamilyMembers(s).filter((p) => p.gender === 'm' && p.id !== pc.id && p.id !== s.sflags.heirFather && p.id !== s.sflags.heirElder && p.id !== s.sflags.oldHead && !isEmancipated(s, p.id));
  const sons = fam.filter((p) => pc.childrenIds.includes(p.id)).sort((a, b) => a.birthYear - b.birthYear || a.birthMonth - b.birthMonth);
  // then the nearest agnates, as Roman law had it: a dead son's sons, then brothers, then nephews, then uncles and cousins
  const isBrother = (p: Person) => (!!pc.fatherId && p.fatherId === pc.fatherId) || sameHouseFather(p, pc);
  const kin = (p: Person) => (p.fatherId && pc.childrenIds.includes(p.fatherId) ? 0 : isBrother(p) ? 1 : p.fatherId && s.people[p.fatherId] && isBrother(s.people[p.fatherId]) ? 2 : 3);
  const others = fam.filter((p) => !pc.childrenIds.includes(p.id)).sort((a, b) => kin(a) - kin(b) || a.birthYear - b.birthYear);
  return [...sons, ...others];
}

/** A son freed from your power (emancipatio) is not your heir by law, but a will may name him (Gaius, Institutes 2.135), and the
 * praetor gave emancipated children their share: when no one is left in your power, your will names the eldest of them. */
export function willHeir(s: GameState): Person | undefined {
  const pc = player(s);
  return playerFamilyMembers(s)
    .filter((p) => p.gender === 'm' && p.id !== pc.id && pc.childrenIds.includes(p.id) && isEmancipated(s, p.id))
    .sort((a, b) => a.birthYear - b.birthYear || a.birthMonth - b.birthMonth)[0];
}

/** Whether emancipating this son would leave the house with no heir in your power (he could inherit then only by your will). */
export const lastHeirInPower = (s: GameState, id: string): boolean => {
  const c = heirCandidates(s);
  return c.length === 1 && c[0].id === id;
};

export function currentHeir(s: GameState): Person | undefined {
  const designated = s.player.heirId ? s.people[s.player.heirId] : undefined;
  if (designated?.alive && designated.familyId === s.playerFamilyId && !isEmancipated(s, designated.id)) return designated;
  // an old man who gave up the house takes the keys back when no one else is left (engine/oldAge.ts)
  return heirCandidates(s)[0] ?? willHeir(s) ?? oldHead(s);
}

/** Player dies: pass to heir or end the game. */
/** the scenes still waiting when the head of the house dies that his heir should see (the rest were his own business) */
const SURVIVES_HIM = new Set(['death_in_family', 'succession']);

/** What a public enemy's house pays the treasury: the quarter an emperor takes of a dead usurper's estate (engine/purple.ts). */
export const HOSTIS_SHARE = 0.25;

/** `hostis`: he dies a public enemy, beaten in arms against the state or executed for it. No procession, no speech from the
 *  Rostra, no kings in mourning, and the treasury takes its share of what he had. */
export function playerDies(s: GameState, cause: string, hostis = false): void {
  const pc = player(s);
  const heir = currentHeir(s);
  const exsul = !!pc.exiled && !s.flags.withdrawn; // under sentence: Rome gives him no procession (R834)
  const deadRank = rankOf(s, pc); // before anything changes: the world mourns a great man (engine/luctusGentium.ts, R516)
  pc.alive = false;
  pc.deathYear = s.year; pc.diedMonth = s.month;
  const a = age(s, pc);
  // the scene of his death (engine/valetudo.ts, R528): where he is, who stands at the bed, what the house held, read now
  const heirRel = heir ? relationLabel(s, heir) : '';
  const scene = heir ? deathScene(s, pc, heir, heirRel, cause) : undefined, diedAt = deathPlace(s);
  const said = lastWords(s, heir?.id); // and what those he helped and hurt will say at the grave (engine/vitae.ts)
  passWish(s); // what he wanted and never had may be the next man's wish (engine/propositum.ts)
  const high = lifeDeeds(s).join('|'); // what the speaker at the bier will tell, while his friends are still his
  const before = { cliB: s.player.clients, infB: Math.round(s.player.influence), popB: Math.round(s.player.popularity), optimatesB: Math.round(s.player.standing.optimates), moderatesB: Math.round(s.player.standing.moderates), popularesB: Math.round(s.player.standing.populares), digDead: Math.round(pc.dignitas) };
  log(s, `${fullName(pc)} ${diesHow(cause)}, aged ${a}.`, 'bad');
  s.player.gloryTotal += pc.dignitas;
  s.player.houseHistory.push(`${yearLabel(s.year)}: death of ${fullName(pc)}, ${highestTitle(s, pc)}, aged ${a}.`);
  for (const f of atDeath) f(s); // the one whom a freedman never bought; the years of an exile (engine/atDeath.ts)
  // his memoirs are read at the funeral (engine/memoirs.ts); the Senate's favour from a Res Gestae counts below
  if (s.flags.memoirPrestige) {
    s.families[s.playerFamilyId].prestige += s.flags.memoirPrestige;
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(pc)} left ${s.sflags.memoirKind ?? 'his memoirs'} (house prestige +${s.flags.memoirPrestige}).`);
    delete s.flags.memoirPrestige; delete s.sflags.memoirKind;
  }
  s.families[s.playerFamilyId].prestige += Math.round(pc.dignitas / 40);
  // a Princeps is judged by the Senate he leaves behind: a god, or a name chiselled from every stone
  if (imperialNames(s) && s.princepsId === pc.id) {
    const favour = s.flags.senateFavour ?? 40;
    if (favour >= 55) { s.families[s.playerFamilyId].prestige += 20; s.player.houseHistory.push(`${yearLabel(s.year)}: the Senate declared ${fullName(pc)} a god, Divus.`); log(s, `The Senate votes ${fullName(pc)} among the gods. A witness swears he saw his spirit rise from the pyre.`, 'good'); }
    else if (favour <= 20) { s.families[s.playerFamilyId].prestige -= 15; s.player.houseHistory.push(`${yearLabel(s.year)}: the Senate condemned the memory of ${fullName(pc)}.`); log(s, `The Senate condemns the memory of ${fullName(pc)}. His statues are thrown down and his name chiselled from the stones.`, 'bad'); }
  }
  if (pc.spouseId) {
    const sp = s.people[pc.spouseId];
    if (sp) sp.spouseId = undefined;
  }
  // every seat he held, a life priesthood beside his office too, as for any man (killPerson)
  for (const [o, ids] of Object.entries(s.magistrates)) if (ids.includes(pc.id)) s.magistrates[o] = ids.filter((x) => x !== pc.id);
  if (pc.currentOffice) {
    delete pc.currentOffice; // read above for his rank and his scene
  }
  if (s.senate.princepsSenatus === pc.id) delete s.senate.princepsSenatus;
  if (!heir) {
    lastLines(s, said, shortName(pc));
    const elder = heirsElder(s); // the consul whose son he was, or his grandson, is still alive (engine/heir.ts)
    s.gameOver = { reason: elder ? `${fullName(pc)} died without an heir, in the lifetime of ${shortName(elder)}. The old man buries him, and there is no one left of the house to come after either of them.` : hostis ? `${fullName(pc)} died without an heir, ${cause}. The bronze with his name on it went to the melter before the week was out, and the house to the man next door, who had always wanted the garden.` : `${fullName(pc)} died without an heir. The house falls silent${isFreedman(s) ? '. There was no one before him, and there is no one after' + (s.flags.libTomb ? '; the stone by the road has his name on it' : '') : houseHasMasks(s) ? '; its masks gather dust in the atrium' : '; somebody else has the key by summer'}.`, score: legacyScore(s), cause };
    return;
  }
  if (heir.id === s.sflags.oldHead) clearOldHead(s); // the old man takes back what he gave
  else if (oldHead(s)) s.sflags.oldHeadMemo = 'outlived'; // he has buried the man he gave it to
  if (isEmancipated(s, heir.id)) {
    // no one was left in his power: his will names the son he set free
    delete s.flags[`emancipated_${heir.id}`];
    log(s, `No son was left in ${shortName(pc)}'s power, so his will names ${shortName(heir)}, the son he emancipated, heir to the house.`, 'family');
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(heir)}, emancipated in his father's lifetime, was named heir by his will.`);
  }
  takePatronShare(s, pc.id); // a freedman's patron comes first (engine/libertusState.ts)
  delete s.flags.latinus;
  const fine = hostis ? Math.round(Math.max(0, s.player.money) * HOSTIS_SHARE) : 0;
  if (fine) { s.player.money -= fine; log(s, `${shortName(pc)} died an enemy of the state, and the treasury takes a quarter of his estate (${fine.toLocaleString()} denarii).`, 'bad'); }
  const estateBefore = s.player.money;
  const funeral = hostis ? 0 : Math.round(Math.max(0, s.player.money) * 0.1);
  const widow = pc.spouseId;
  const { crowns, after } = passHouse(s, pc, heir, deadRank, { estateBefore, funeral });
  s.flags.heresAt = s.stats.monthsPlayed; s.flags.heresN = 0; s.sflags.heresOf = pc.id; if (widow && s.people[widow]?.gender === 'f') s.sflags.heresWidow = widow; // the first years of an heir (engine/heres.ts)
  if (hostis) delete s.sflags.luctusGentium; // no court orders mourning for a man Rome has killed
  s.pending.unshift({ eventId: 'succession', ctx: { heirId: heir.id, funeral, deceased: fullName(pc), age: a, deadId: pc.id, cause, crowns, where: diedAt, ...(hostis ? { hostis: 1, fine } : {}), ...(exsul && !hostis ? { exsul: 1 } : {}), ...(high ? { high } : {}), ...said, ...before, ...after } });
  // his last scene comes before his funeral: a deathbed if death came slowly, a few lines if it came at once (engine/valetudo.ts)
  if (scene) { s.pending.unshift(scene); holdOutcome(s, [s.year, s.month], scene.eventId, WILL_READ); } // his will is read when he is dead, and not before (R835)
}

/** the lines of engine/decisionState.ts applyWill */
const WILL_READ = /^(?:By his will,|His will frees|His silver plate|He named the Princeps co-heir|He left something to|The will is read:|He is laid in his tomb)/;
/** What the new head keeps of the old one's: a dead man's friends drift, a living man's word still holds some of them. */
const KEEPS = { dead: { influence: 0.4, popularity: 0.5, clients: 0.7, standing: 0.5 }, living: { influence: 0.6, popularity: 0.6, clients: 0.9, standing: 0.7 } } as const;
/** With the seal kept back, the old man's letters still go out in his own name. */
export const SEAL_KEPT = 0.75;

/** The term of an exile who now speaks for the house, on the record that the courts, the petitions and the turn all read. */
export function ownExile(s: GameState, p: Person): void {
  s.flags.exileUntil = p.exiledUntil ?? addYears(s.year, 1);
  delete p.exiledUntil;
}

/** The house passes from one man to the next: at a death (`death`), or while the old man lives (handHouse below). */
function passHouse(s: GameState, pc: Person, heir: Person, deadRank: number, death?: { estateBefore: number; funeral: number }): { crowns: string; after: Record<string, number> } {
  const keep = death ? KEEPS.dead : KEEPS.living;
  // the dead man's business dies with him: what was waiting for him (his triumph, his lawsuits, his creditors' letters) is
  // not his heir's, and a boy of ten is not asked to petition for his father's triumph. News of the family stays.
  s.pending = s.pending.filter((pe) => SURVIVES_HIM.has(pe.eventId));
  delete s.held; // what waited in Rome waited for him
  clearAmor(s); delete s.player.amorPast; delete s.player.amorOut; // nobody inherits a courtship (engine/amor.ts, R874)
  // Inheritance: Roman law allowed testamentary freedom; we keep the estate whole, minus funeral costs and legacies.
  if (death) s.player.money -= death.funeral;
  s.playerId = heir.id;
  s.families[s.playerFamilyId].headId = heir.id;
  s.player.generation++;
  s.player.heirId = undefined;
  // threads that belonged to the dead man end with him (a son at Athens, a gang war, a young heir, pledges); his heir earns his own mask
  for (const k of ['athensSon', 'athensSeen', 'gangLead', 'gangPatron', 'heirOf', 'heirStance', 'promises', 'promiseAsked', 'epitaph', 'portrait', 'tutelaOf', 'laudBy', 'boyRival', 'foster', 'fosterName', 'suretyFor', 'avusTaught', 'famaDone', 'burialChoice', 'burialEnemy', 'burialProv', 'burialPrinceps', 'urbsMem', 'suffPid', 'suffOffice', 'maiestasWalkoutBy', 'maiestasWalkoutOn', 'maiestasWalkoutOf', 'maiestasCited', 'reditusDock', 'reditusExiles', 'reditusSale', 'reditusEstate', 'reditusFoe', 'witnessBought', 'witnessBoughtBy', 'defixioVictim', 'defixioBy', 'youthLoveName', 'youthLoveWay', 'suretyOwed', 'suretyWay', 'youthBy', 'follisGrade', 'pvTerm', 'pvDue', 'pvDone', 'pvOwed', 'scaenaStar', 'scaenaOf', 'caristiaKid', 'circusColour', 'circusOf', 'circusStar', 'decumaBook', 'qpFalseGov', 'qpHonestGov', 'qpDesertGov', 'qpDesertFam', 'qpEchoTrial', 'sellaUnder', 'abroadMission', 'fenvWait', 'bellumProv', 'protCharge', 'vicProv', 'vicPower', 'vicName', 'vicWho', 'vicTie', 'vicOf', 'vicTown', 'finProv', 'memHostage', 'brMine', 'brMineKey', 'brObses', 'brDux', 'hostageHome']) delete s.sflags[k];
  for (const k of ['athensLetters', 'athensNext', 'gangBeat', 'gangAt', 'gangFoe', 'gang', 'heirYear', 'maskTitulus', 'maskFuneral', 'promiseAsks', 'promisesBroken', 'spoliaSeen', 'lastCaseSeen', 'papiriusSeen', 'lemuriaSeen', 'epitaphSeen', 'devotioSeen', 'devotusVivit', 'childEulogy', 'tablesSeen', 'testamentSeen', 'eclipseSeen', 'caecusSeen', 'portraitSeen', 'maidenDone', 'tutorNamed', 'tutelaSkim', 'tutelaEstate', 'tutelaSince', 'libraryAsked', 'libraryGiven', 'dynastRefused', 'muneraFree', 'annSnap', 'suretyAt', 'burialDue', 'lastDays', 'filibusterAt', 'obstructAt', 'gout', 'goutUntil', 'fosterMet', 'fosterFreed', 'fosterLent', 'curiaMissed', 'curiaAt', 'curiaTally', 'youthLove', 'youthSurety', 'sejFriend', 'suffYear', 'suffOdds', 'suffHow', 'maiestasWalkoutYear', 'maiestasEcho', 'reditusSaleBy', 'reditusFoeAt', 'witnessBackAt', 'witnessPaid', 'defixioTrialAt', 'youthLoveAfterAt', 'suretyBackAt', 'follisCensusAt', 'pvSq', 'pvExt', 'pvDueAt', 'pvAt', 'churchRank', 'confessor', 'traditor', 'persecutor', 'churchMerit', 'libellaticus', 'lapsed', 'lapsedAsked', 'traditorAsked', 'catechumen', 'instruction', 'instructAt', 'churchAt', 'heardGospel', 'metChristian', 'persecActs', 'persecSon', 'persecBook', 'persecCourt', 'persecAt', 'persecForgiven', 'scaenaSince', 'caristiaEnd', 'caristiaOp', 'circusAt', 'circusStarAge', 'circusStarWins', 'circusStarSince', 'circusStarPatron', 'circusCursed', 'circusFallAt', 'circusNoStar', 'circusMastersYr', 'circusChantYr', 'circusBishop', 'decumaGain', 'decumaGainAt', 'decumaSrc', 'decumaAt', 'decumaKept', 'decumaTaint', 'decumaTaintBy', 'infraSilver', 'infraAccAt', 'infraNobAt', 'infraLectioFor', 'qpAt', 'qpTerm', 'qpBooks', 'qpChest', 'qpFalse', 'qpExposeEnd', 'qpExposeTrial', 'qpHonestYear', 'qpOldDone', 'qpDeserted', 'honorGifts', 'honorTaken', 'honorAccuseAt', 'honorAt', 'sellaDefy', 'sellaAway', 'sellaChargeAt', 'sellaCharged', 'sellaWatch', 'sellaOffered', 'sellaHelv', 'abroadFrom', 'abroadImp', 'abroadAudienceAt', 'abroadReturnAt', 'abroadQueued', 'abroadDone', 'abroadWaited', 'abroadAtt', 'abroadYou', 'abroadDig', 'abroadRefuge', 'fenvWaitAt', 'jugMet', 'jugGold', 'jugSpoke', 'jugDenounced', 'jugOffered', 'jugCourtDue', 'bellumYear', 'tieReplyAt', 'tieAns', 'tieGiftSent', 'vicStart', 'vicAt', 'finStart', 'finAt', 'finDone', 'limesDone', 'limesAt', 'vicBeats', 'vicHostage', 'vicEndAt', 'memHostageAt', 'memHostageGen', 'brObsesGen', 'brDuxGen', 'brDuxAt', 'hostageHomeGen', 'acSalutV', 'amicitiaYear', 'fdoorYear', 'ftermsN', 'ftermsTribes', 'ftermsTribesAt', 'tieGuestAt', 'tieGuestWay', 'tieGuestWarm', 'tieDoorAt', 'piratesSeen', 'valetudoH', 'valetudoS', 'valetudoDrink', 'valetudoSeen', 'valetudoAt']) delete s.flags[k]; // the heir's first annal starts from his own year
  inheritFaith(s, pc, heir); // before his flags are swept: whom he was raised to pray to (engine/faithState.ts)
  dropPersonal(s, pc.id, heir); // his record in the courts and at the polls, his seats and his word (engine/successionKeys.ts)
  s.player.candidacy = undefined;
  s.player.command = undefined;
  s.player.trial = undefined;
  // the heir is where he was: the father's posting, army service or exile died with him
  delete s.player.soldier;
  delete s.player.post;
  delete s.player.staffPost;
  delete s.milites; // the men who served under him (engine/commilitones.ts, R808)
  // an heir who is himself in exile has his own term, not the dead man's: his January comes by it (turn.ts, R715d)
  if (heir.exiled) ownExile(s, heir); else delete s.flags.exileUntil;
  s.player.inRome = !heir.exiled;
  // the father's place of exile, his condemner and his letters from exile die with him (engine/exsilium.ts, R449)
  for (const k of ['exsAt', 'exsBy']) delete s.sflags[k];
  for (const k of ['exsScene', 'exsRome', 'exsFoe', 'exsExileAt', 'exsExileTo']) delete s.flags[k];
  // the letters he sent to kings and the wars that cost him his name at a court die with him; the courts think half as
  // well of his heir, and a guest-friend stays with the house (engine/abroadState.ts)
  if (death) abroadSuccession(s, { id: pc.id, rank: deadRank });
  else {
    abroadSuccession(s); // no one mourns a living man: the courts only think again of who speaks for the house
    delete s.sflags.memHeir; delete s.flags.memHeirAt; delete s.sflags.memHeirOf;
    s.sflags.memHead = heir.id;
  }
  // a trade dies with the man (a business is sold into the estate); the heir has his own schooling
  if (s.player.calling) {
    const cap = CALLINGS[s.player.calling.id]?.capital ?? 0;
    if (cap) s.player.money += Math.round(cap * 0.8);
    delete s.player.calling;
  }
  inheritSchooling(s, heir);
  inheritVia(s, heir); // the road he was brought up on, his master and the man who minded (engine/viaState.ts, R872)
  // the father's tongues die with him: the heir has Latin and the Greek his own schooling gave him (engine/linguae.ts, R472)
  s.player.tongues = newTongues(s);
  // the father's friends are not the son's; a boy under sixteen gets a guardian
  delete s.player.friends;
  // bonds pass down as Romans held they did (engine/bonds.ts): a father's friendships become the house's (amicitia
  // paterna), his debts of gratia fall on the son, his broken faith is remembered; only his personal word dies with him
  { const tie = relationLabel(s, pc); deedsPass(s, tie); inheritBonds(s, /father|kin|\(/.test(tie) ? undefined : tie); }
  s.flags.battlesBefore = s.stats.battlesWon; // the house's count goes on; a name for battles is for the man who won them
  delete s.flags.oathSworn; delete s.flags.lastAccounts; delete s.sflags.aemulus; delete s.flags.aemulusSworn; delete s.flags.aemulusAt;
  delete s.sflags.captatioOf; delete s.sflags.captatioPid; delete s.flags.captatioDue; delete s.flags.captatioSum; delete s.sflags.captatioRival; delete s.flags.captatioOdds;
  delete s.sflags.ward;
  delete s.sflags.guardian;
  settleHeirFather(s); // before his guardian is chosen: his grandfather, if the old consular lives
  if (age(s, heir) < TOGA_AGE) beginWardship(s);
  // a boy has no side in a civil war: his guardian keeps the house out of it, whatever his father chose (R528, ck_vet 4)
  if (age(s, heir) < TOGA_AGE && s.era === 'civil_war' && s.sflags.cwSide && s.sflags.cwRebel !== heir.id) s.sflags.cwSide = 'neutral';
  delete s.sflags.namedTutor; // the clause in the old will is spent either way
  s.player.stress = 20;
  s.player.influence = Math.round(s.player.influence * (death ? keep.influence : s.flags.oldHeadSeal ? SEAL_KEPT : keep.influence));
  if (s.flags.memoirHeirDig) { heir.dignitas += s.flags.memoirHeirDig; delete s.flags.memoirHeirDig; } // a father's name defended in his memoirs
  { const t1 = inheritDynast(s); if (t1) log(s, t1, 'event'); const t2 = inheritFollowing(s, () => rand(s)); if (t2) log(s, t2, 'event'); } // the great man's account and the father's following (engine/dynastState.ts, followingState.ts)
  s.player.popularity = Math.round(s.player.popularity * keep.popularity + 5);
  s.player.clients = Math.round(s.player.clients * keep.clients);
  for (const f of ['optimates', 'moderates', 'populares'] as const) s.player.standing[f] = Math.round(s.player.standing[f] * keep.standing);
  heir.ambition = 1;
  heir.opinion = 100;
  if (death) for (const line of applyWill(s, pc.id, death.estateBefore)) log(s, line, 'family');
  else dropWill(s); // there is nothing left to leave: the estate has a master already
  // his crowns were his own: they hang in the atrium now (the house's prestige has them), and the heir must win his own
  const crowns = (s.player.decorations ?? []).join(',');
  s.player.decorations = [];
  // so was his career in Caesar's service: the posts he held and the first spear's rank do not pass to a son
  s.player.postsHeld = [];
  delete s.flags.primipilaris;
  const after = { cliA: s.player.clients, infA: Math.round(s.player.influence), popA: Math.round(s.player.popularity), optimatesA: Math.round(s.player.standing.optimates), moderatesA: Math.round(s.player.standing.moderates), popularesA: Math.round(s.player.standing.populares), digHeir: Math.round(heir.dignitas), inherit: Math.round(s.player.money), prestige: Math.round(s.families[s.playerFamilyId].prestige) };
  return { crowns, after };
}

/** Why the house cannot be handed over today, or null. In law the father is head until he dies: what he can give is the
 *  management of everything as his son's own, the morning hall, and his word to the clients. */
export function handBar(s: GameState, byLetter = false): string | null {
  const pc = player(s);
  if (isFreedman(s)) return 'The law may give your patron a share of what you leave, and whatever a freedman hands over in his lifetime to get round it is void.';
  const h = currentHeir(s);
  if (!h || h.id === s.sflags.oldHead) return 'You have no one to hand it to.';
  if (age(s, h) < HAND_HEIR_AGE) return `${shortName(h)} is ${age(s, h)}: wait until he is ${HAND_HEIR_AGE}.`;
  const away = byLetter && !!pc.exiled; // an exile gives it up by letter (engine/parvusOrbis.ts, R555)
  if (h.exiled || (pc.exiled && !away)) return 'Not while one of you is in exile.';
  if (isEmancipated(s, h.id)) return `${shortName(h)} was freed from your power: the house is not his in your lifetime.`;
  if (s.princepsId === pc.id || s.sflags.dictator === pc.id || s.sflags.cwRebel === pc.id) return 'What you hold cannot be handed to a son across a table.';
  if (pc.currentOffice || s.player.command || s.player.post || s.player.staffPost || s.player.soldier) return 'Lay down what you hold for Rome first.';
  if (s.player.trial) return 'You have a trial to answer first.';
  if (!s.player.inRome && !away) return 'It is done at home, before the household. Come home first.';
  return null;
}
export const HAND_AGE = 58;
export const HAND_HEIR_AGE = 22;

/** The old man gives the house to his heir and lives on in it (engine/oldAge.ts has his scenes, and his death). `seal`: he
 *  keeps the signet back. The player is his heir from here. */
export function handHouse(s: GameState, seal = false, byLetter = false): string {
  const why = handBar(s, byLetter);
  if (why) return why;
  const pc = player(s);
  const heir = currentHeir(s)!;
  const rank = rankOf(s, pc);
  const old = oldHead(s); // a house with two old men in it: the elder is the grandfather now, and his part is over
  if (old) clearOldHead(s);
  const before = { cliB: s.player.clients, infB: Math.round(s.player.influence), popB: Math.round(s.player.popularity) };
  if (seal) s.flags.oldHeadSeal = 1;
  // his glory is the house's from today; his name weighs on its prestige when he dies (killPerson)
  s.player.gloryTotal += pc.dignitas;
  if (s.flags.memoirPrestige) {
    s.families[s.playerFamilyId].prestige += s.flags.memoirPrestige;
    delete s.flags.memoirPrestige; delete s.sflags.memoirKind;
  }
  // from exile it goes by letter: he stays where he is, and his sentence with him
  const where = pc.exiled ? exileAt(s) || 'abroad' : '', term = pc.exiled ? exileTerm(s) ?? addYears(s.year, 40) : undefined;
  const gr = !!exileTown(s) && exileSeat(s)?.island !== 'tyrrhenian';
  for (const f of atDeath) f(s);
  log(s, `${fullName(pc)}, aged ${age(s, pc)}, hands the house to ${shortName(heir)} ${where ? `by letter, and stays ${where}` : 'and lives on in it'}.`, 'family');
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(pc)}, aged ${age(s, pc)}, handed the house to ${shortName(heir)} ${where ? `by letter from exile` : 'in his lifetime'}.`);
  const memo = s.sflags.aetMemo;
  const between = Math.round(heir.opinion); // before he becomes you
  const { after } = passHouse(s, pc, heir, rank);
  s.sflags.oldHead = pc.id;
  s.sflags.oldHeadMemo = [...(memo ?? '').split(',').filter(Boolean), seal ? 'seal' : 'ring'].join(',');
  pc.ambition = 0.1; // he stands for nothing more
  pc.opinion = clamp(30 + Math.round(between / 4) + (seal ? 0 : 10), -20, 80);
  if (where) {
    pc.exiledUntil = term;
    s.flags.paterEpistAt = s.year * 12 + s.month; s.flags.paterEpistN = 0; s.flags.paterGraece = gr ? 1 : 0; s.sflags.paterRel = relationLabel(s, pc); s.sflags.paterWhere = where;
    s.pending.unshift({ eventId: 'pater_sigillum', ctx: { pid: pc.id, name: shortName(pc), rel: relationLabel(s, pc), where, seal: seal ? 1 : 0, ...before, ...after } });
    return `You put the ring into the letter, and seal the letter with something else.`;
  }
  s.pending.unshift({ eventId: 'pater_claves', ctx: { pid: pc.id, name: shortName(pc), rel: relationLabel(s, pc), seal: seal ? 1 : 0, ...before, ...after } });
  return `You take the ${seal ? 'keys' : 'keys and the ring'} off and put them in ${shortName(heir)}'s hand, in front of the household.`;
}

/** The scene of the head of the house's death (its events live in engine/valetudo.ts, which registers them). */
function deathScene(s: GameState, pc: Person, heir: Person, heirRel: string, cause: string): { eventId: string; ctx: Record<string, string | number> } {
  const slow = slowDeath(cause);
  const ctx: Record<string, string | number> = { deceased: fullName(pc), deadId: pc.id, short: shortName(pc), age: age(s, pc), cause, where: placedByCause(cause, deathPlace(s)) ? '' : deathPlace(s), heirName: shortName(heir), heirRel, heirId: heir.id };
  if (!slow) { const eve = eveOf(s, heir, heirRel, cause); Object.assign(ctx, eve); if (!eve.ev) ctx.o = houseTurn(s, 'subita', 4); return { eventId: 'mors_subita', ctx }; }
  // no two heads of a house are told their end in the same words (engine/domusMemoria.ts, R710)
  ctx.o = houseLine(s, 'lectus', [0, 1, ...(houseHasMasks(s) && inRomeWords(ctx.where) ? [2] : []), 3, 4, 5, 6]); ctx.wv = houseTurn(s, 'will', 4);
  ctx.at = andList(bedside(s, heir, heirRel));
  ctx.warnedAt = s.flags.valetudoAt ?? '';
  ctx.warned = s.flags.valetudoSeen ? 1 : 0;
  // what he and his heir had left unsaid about the house (engine/oldAge.ts)
  ctx.unsaid = (s.sflags.aetMemo ?? '').split(',').filter((k) => k === 'refused' || k === 'broke').pop() ?? '';
  // a twentieth of the estate for the people, if there is an estate
  ctx.bequest = s.player.money >= 4_000 ? Math.round(s.player.money / 20) : 0;
  ctx.willed = `${s.flags.will_people ? 'people ' : ''}${s.flags.will_freedom ? 'freedom' : ''}`; // what stands in his will already
  const slave = (s.player.household ?? []).filter((x) => !x.freed).sort((a, b) => b.loyalty - a.loyalty)[0];
  ctx.slaveId = slave?.id ?? '';
  ctx.slaveName = slave?.name ?? '';
  return { eventId: 'mors_lectus', ctx };
}

/** How a person is related to you, by blood or marriage, or undefined for a stranger. */
export function kinTie(s: GameState, p: Person): string | undefined {
  const pc = player(s);
  if (p.id === pc.id) return undefined;
  const f = (id?: string) => (id ? s.people[id] : undefined);
  const m = p.gender === 'm';
  if (pc.spouseId !== p.id && pc.gender !== p.gender && pc.childrenIds.some((c) => p.childrenIds.includes(c))) return m ? 'former husband' : 'former wife';
  if (p.familyId === s.playerFamilyId || p.id === pc.motherId || p.id === pc.fatherId || pc.childrenIds.includes(p.id) || p.id === pc.spouseId) return relationLabel(s, p);
  const sp = f(pc.spouseId);
  if (sp) {
    if (p.id === sp.fatherId) return 'father-in-law';
    if (p.id === sp.motherId) return 'mother-in-law';
    if ((sp.fatherId && p.fatherId === sp.fatherId) || (sp.motherId && p.motherId === sp.motherId)) return m ? 'brother-in-law' : 'sister-in-law';
  }
  if (pc.childrenIds.some((c) => f(c)?.spouseId === p.id)) return m ? 'son-in-law' : 'daughter-in-law';
  const mum = f(pc.motherId);
  if (mum) {
    if (p.id === mum.fatherId) return 'grandfather';
    if (p.id === mum.motherId) return 'grandmother';
    if ((mum.fatherId && p.fatherId === mum.fatherId) || (mum.motherId && p.motherId === mum.motherId)) return m ? 'uncle (your mother\'s brother)' : 'aunt';
  }
  return undefined;
}

/** How he is styled today: a man out of office is a former consul, not consul for life. */
export function standingTitle(s: GameState, p: Person): string {
  const t = highestTitle(s, p);
  return p.alive && !p.currentOffice && s.princepsId !== p.id && p.offices.length > 0 && t !== 'First Citizen' ? `former ${t}` : t;
}

export function highestTitle(s: GameState, p: Person): string {
  const order = ['princeps', 'dictator', 'censor', 'consul', 'praetor', 'aedile', 'tribune_plebs', 'quaestor', 'military_tribune'];
  const names: Record<string, string> = {
    princeps: 'First Citizen', dictator: 'dictator', censor: 'censor', consul: 'consul', praetor: 'praetor', aedile: 'aedile',
    tribune_plebs: 'tribune of the plebs', quaestor: 'quaestor', military_tribune: 'military tribune',
  };
  for (const o of order) if (p.offices.some((x) => x.office === o)) return names[o];
  if (p.id === s.playerId && s.flags.peregrinus) return s.sflags.origin === 'provincial' ? 'provincial, not a citizen' : 'Italian ally, not a citizen';
  if (p.id === s.playerId && s.flags.latinus) return 'freedman, a Junian Latin';
  if (isFreedman(s) && p.id === s.playerId) return s.flags.equestrian ? 'freedman, with the gold ring of a knight' : 'freedman';
  return s.flags.equestrian ? 'Roman knight' : 'Roman citizen';
}

export function legacyScore(s: GameState): number {
  const pc = player(s);
  return Math.round(s.player.gloryTotal + (pc.alive ? pc.dignitas : 0) + s.families[s.playerFamilyId].prestige * 10 + s.player.triumphs * 200 + s.stats.lawsPassed * 50);
}

/** Whether a house could give this man in adoption: not a man history has other plans for, nor one married or promised, nor
 *  a father, nor a magistrate in office, nor a living father's only son. */
export function givable(s: GameState, p: Person, sons?: Map<string, number>): boolean {
  if (p.hist || p.spouseId || p.betrothedTo || p.currentOffice || p.childrenIds.some((id) => s.people[id]?.alive)) return false;
  const father = p.fatherId ? s.people[p.fatherId] : undefined;
  if (!father?.alive) return true;
  if (sons) return (sons.get(`${father.id}|${p.familyId}`) ?? 0) > (p.alive && p.gender === 'm' ? 1 : 0);
  return Object.values(s.people).some((x) => x.alive && x.gender === 'm' && x.id !== p.id && x.fatherId === father.id && x.familyId === p.familyId);
}

/** Living sons by father and house, counted once: asking it man by man reads the whole of Rome for each (half of every month in a long game). */
export function livingSons(s: GameState): Map<string, number> {
  const sons = new Map<string, number>();
  for (const x of Object.values(s.people)) if (x.alive && x.gender === 'm' && x.fatherId) { const k = `${x.fatherId}|${x.familyId}`; sons.set(k, (sons.get(k) ?? 0) + 1); }
  return sons;
}

/** Adopt a young man from an allied or friendly house as heir */
export function adoptionCandidates(s: GameState, minRelation = 25): Person[] {
  let sons: Map<string, number> | undefined; const out: Person[] = [];
  if (isFreedman(s)) return out; // nobody gives a freeborn son to a man who was a slave
  for (const p of Object.values(s.people)) {
    if (!p.alive || p.gender !== 'm' || p.exiled) continue;
    const f = s.families[p.familyId];
    if (f.isPlayer || f.relation < minRelation || clericHouse(f) || f.headId === p.id) continue;
    const a = age(s, p);
    if (a < 14 || a > 30 || !givable(s, p, (sons ??= livingSons(s)))) continue;
    if (out.push(p) === 12) break;
  }
  return out;
}

export function adopt(s: GameState, id: string): string {
  const p = s.people[id];
  const old = s.families[p.familyId];
  const fam = s.families[s.playerFamilyId];
  const oldNomen = p.nomen;
  p.familyId = fam.id;
  p.adoptedBy = s.playerId; // fatherId stays: he may still marry no kin of his own blood
  // a wife comes with her husband, and his children pass with him under the new father's power (Gaius, Institutes 1.107)
  const wife = p.spouseId ? s.people[p.spouseId] : undefined;
  if (wife?.alive) wife.familyId = fam.id;
  for (const id of p.childrenIds) { const k = s.people[id]; if (k?.alive && k.familyId === old.id && !k.spouseId) k.familyId = fam.id; }
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
  p.nomen = fam.nomen;
  p.cognomen = (fam.cognomen ? fam.cognomen + ' ' : '') + oldNomen.replace(/ius$/, 'ianus');
  p.opinion = 70;
  player(s).childrenIds.push(p.id);
  s.player.heirId = p.id;
  addRelation(s, old.id, 15);
  log(s, `By the ancient rite of adoption, ${fullName(p)} becomes your son and heir.`, 'family');
  return `${fullName(p)} is now your son and heir.`;
}
