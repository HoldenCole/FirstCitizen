// The barren marriage. Every Roman took a wife, in the old formula, liberorum quaerendorum causa, "for the getting of
// children". In 231 BC Spurius Carvilius Ruga, who had been made to swear as much to the censors, put away the wife he
// loved because she bore him none: the first divorce Rome remembered, and the reason the law first had to say what
// became of a dowry (Gellius 4.3.1-2; Dionysius 2.25.7, who says the people hated him for it ever after). Rome allowed
// it and blamed him, holding that not even the wish for children should come before a wife's faith (Valerius Maximus
// 2.1.4). Two centuries later a wife who could not bear children offered her husband a divorce: she would leave the
// house to a fertile wife, find him one worthy of him herself, and treat the children as her own; he was so horrified
// he could hardly answer, and asked what wish for children could make him break faith and trade the certain for the
// uncertain (the "Laudatio Turiae", ILS 8393, II.31-51). The law's answer to an empty house was adoption: the father of
// a son in his power sold him three times and the praetor awarded him to the adopter (Gaius, Institutes 1.134), as
// Aemilius Paullus' son became Scipio Aemilianus, and the man who adopted was expected to have tried, while he could,
// for sons of his own (Cicero, On His House 34-36). The strangest answer was Cato's. In 56 BC Quintus Hortensius, who
// wanted his house joined to Cato's, asked first for Cato's daughter and then for his wife Marcia; Cato, with Marcia's
// father Philippus consenting, gave her to him, and in 49 BC took her back from Hortensius' tomb a rich widow
// (Plutarch, Cato the Younger 25, 52; Lucan 2.326-391), which Caesar's Anticato called a bargain: lent young, to be had
// back rich. Strabo calls it an old Roman custom (11.9.1). Augustus' lex Papia Poppaea of AD 9 punished the childless
// (engine/iusLiberorum.ts), and counted an adopted son, which is why the Senate in AD 62 voided adoptions made for show
// (Tacitus, Annals 15.19); Constantine in 331 let a husband put away his wife only for adultery, poisoning or
// procuring, though a divorce both wanted stayed lawful (Codex Theodosianus 3.16.1); and the bishops taught that what
// human law allowed, divine law forbade (Mark 10.9-11; Ambrose, On Luke 8.5).
//
// What it keeps: flags.sterilAt (the month of the last scene) and sflags.sterilWife (the wife it came for: once each).
// A wife given to a friend is followed in sflags.marciaWife, marciaFriend and marciaBy (the husband who gave her); the
// module notices a succession itself (marciaBy is no longer the head) and forgets her, so no key needs clearing then.
// The dowry goes back through engine/dos.ts#oweDowry (or engine/family.ts#divorce's own repayment when dos.ts cannot take
// the claim), and the adoption is engine/family.ts#adopt, as the Decisions tab's Adopt a Son and Heir does it.
import { homeRitesBanned } from './riteLaw';
import { houseOfBirth } from './gensName';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, age, fmtMoney, fullName, gentes, log, player, sgn, shortName } from './util';
import { adopt, divorce, dowryBack, givable, livingSons } from './family';
import { DOS_LAW_YEAR, birthHouse, dowryEstimate, oweDowry } from './dos';
import { BREACH, FIDES_PIETAS, FIDES_SIGN, addBond, bonded } from './bonds';
import { inheritShare, iusLiberorumPart, liberi } from './iusLiberorum';
import { NO_DIVORCE_FROM } from './soror';
import { isWard } from './childState';
import { isChristian } from './religionState';
import { merit } from './faith';
import { absMonth } from './courts';
import { ancestorsMasked } from './station';

type Ctx = Record<string, string | number>;

/** Spurius Carvilius Ruga's divorce, the first Rome remembered (Gellius 4.3.2: the year 523 of the city). */
export const CARVILIUS_YEAR = -231;
/** Years married with no living child before the house begins to talk. */
export const BARREN_YEARS = 5;
/** The husband's age for the scene. */
export const MIN_AGE = 23;
export const MAX_AGE = 60;
/** Monthly chance once the premise holds, and months between two such scenes. */
export const OFFER_CHANCE = 0.03;
export const GAP = 24;
/** The year the bishops' word against divorce reaches a Christian husband (Theodosius makes the faith the Empire's in 380). */
export const CHURCH_FROM = 380;

// what each choice does, named once so that the hints and the effects cannot drift apart
// —— refusing her offer (the Laudatio Turiae) ——
export const REFUSE_HER = 25;
export const REFUSE_DIGNITAS = 2;
export const REFUSE_STRESS = 5;
/** The adoption that follows: from the age the Decisions tab's Adopt a Son and Heir opens, and a son young enough to
 *  be his (adoption imitates nature: Justinian, Institutes 1.11.4, asks eighteen years). */
export const ADOPT_MIN_AGE = 35;
export const ADOPT_GAP = 18;
export const ADOPT_SLOTS = 3;
const ADOPT_AGES = [14, 30];
const ADOPT_MIN_RELATION = 25;
/** engine/family.ts#adopt: the new son's opinion of you, and his father's house. */
const ADOPTED_OPINION = 70;
const ADOPTED_HOUSE = 15;
// —— the divorce (Carvilius) ——
export const DIVORCE_DIGNITAS = -2;
export const DIVORCE_STRESS = 5;
export const CHURCH_MERIT = -5;
/** engine/family.ts#divorce: the house whose name she bears. */
const DIVORCE_HOUSE = -35;
// —— giving her to a friend (Cato and Hortensius) ——
/** The late Republic, from the Gracchi to the Principate. */
export const MARCIA_FROM = -133;
export const MARCIA_UNTIL = -27;
export const FRIEND_MIN_AGE = 50;
export const FRIEND_MAX_AGE = 65;
export const FRIEND_GAP = 10;
export const FRIEND_OPINION = 30;
export const GIVE_FRIEND = 30;
export const GIVE_HOUSE = 20;
export const GIVE_INFLUENCE = 5;
export const GIVE_DIGNITAS = -2;
// —— her return, a rich widow ——
export const RETURN_SHARE = 0.12;
export const RETURN_MIN = 20_000;
export const RETURN_MAX = 250_000;
export const TAKE_HER = 20;
export const TAKE_DIGNITAS = -3;
export const LEAVE_DIGNITAS = 2;

const now = (s: GameState) => s.stats.monthsPlayed;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** hint fragments, joined with semicolons */
const semi = (...parts: string[]) => parts.filter(Boolean).join('; ');
const round100 = (x: number) => Math.round(x / 100) * 100;
const P = (s: GameState, id: unknown): Person | undefined => (id ? s.people[String(id)] : undefined);
const W = (s: GameState, c: Ctx) => P(s, c.wid);
const F = (s: GameState, c: Ctx) => P(s, c.fid);

/** The head of the house's living wife. */
export const wifeOf = (s: GameState): Person | undefined => {
  const w = P(s, player(s).spouseId);
  return w?.alive && w.gender === 'f' ? w : undefined;
};

/** Whole years married to her: from the wedding engine/family.ts#marry noted, else (a marriage older than the records) as
 *  if she married at eighteen. */
export function marriedYears(s: GameState, w: Person): number {
  const wed = s.flags[`wed_${w.id}`];
  return wed !== undefined ? Math.floor((absMonth(s) - wed) / 12) : Math.max(0, age(s, w) - 18);
}

/** Married long enough, and no living child of his own body or by adoption. */
export const barren = (s: GameState, w: Person): boolean => liberi(s) === 0 && marriedYears(s, w) >= BARREN_YEARS;

/** The house engine/family.ts#divorce sends her back to (and offends): the one whose name she bears. */
const nameHouse = (s: GameState, w: Person) => houseOfBirth(s, w);
/** The men bound to you by this marriage (engine/bonds.ts), with whom engine/family.ts#divorce breaks faith. */
const marriageBonds = (s: GameState, w: Person) =>
  [...new Set((s.player.bonds ?? []).filter((b) => b.broken === undefined && b.why.startsWith('the marriage of') && b.why.includes(fullName(w))).map((b) => b.pid))];
const breachHint = (s: GameState, w: Person) => {
  const pids = marriageBonds(s, w).filter((id) => s.people[id]);
  if (!pids.length) return '';
  return `you break faith with ${pids.map((id) => shortName(s.people[id])).join(' and ')}, bound to you by the marriage (his opinion ${sgn(BREACH.opinion)}, his house ${sgn(BREACH.house)}, dignitas ${sgn(BREACH.dignitas)}, your other sworn friends ${sgn(BREACH.others)}; sworn before the gods: pietas −${FIDES_PIETAS}, and ${FIDES_SIGN}% that Fides sends a sign)`;
};

/** engine/dos.ts can take the claim: the law of dowries exists, and no other claim is in hand. Otherwise family.ts repays at once. */
export const claimable = (s: GameState) => s.year >= DOS_LAW_YEAR && !s.sflags.dosClaim;
/** The dowry dos.ts would claim back. */
export const dosSum = (s: GameState, w: Person) => dowryEstimate(s, w);
/** Who asks for it: her father if he lives (she was in his power), else she herself (engine/dos.ts#oweDowry). */
const claimant = (s: GameState, w: Person) => { const f = P(s, w.fatherId); return f?.alive ? `her father ${shortName(f)}` : 'she'; };

/** What the lex Papia costs a childless husband now (AD 9-319, engine/iusLiberorum.ts), or ''. */
export function papiaText(s: GameState): string {
  const part = iusLiberorumPart(s);
  const bits: string[] = [];
  if (inheritShare(s) < 1) bits.push('you take only half of any legacy from outside your kin, and the treasury the rest');
  if (part && part[1] < 0) bits.push(`it counts against you in every election (${sgn(part[1])})`);
  return bits.length ? `The lex Papia Poppaea punishes the childless: ${bits.join(', and ')}.` : '';
}
/** And once divorced: an unmarried man takes nothing of such a legacy, and the tally counts −2, not −1 (iusLiberorum.ts). */
function papiaDivorce(s: GameState): string {
  const part = iusLiberorumPart(s);
  const bits: string[] = [];
  if (inheritShare(s) < 1) bits.push('nothing of any legacy from outside your kin (now half)');
  if (part && part[1] < 0) bits.push(`−2 against you in every election (now ${sgn(part[1])})`);
  return bits.length ? `until you marry again, the lex Papia leaves you ${bits.join(' and ')}` : '';
}
const churchHint = (s: GameState) =>
  (isChristian(s) && s.year >= CHURCH_FROM ? `the bishop preaches that a man who puts away his wife and marries another commits adultery: standing in the Church ${sgn(CHURCH_MERIT)}` : '');

/** A friend who might ask for her, as Hortensius asked Cato: an older man of your own rank, a friend, with no wife and
 *  at most one son, in the late Republic. Not a man of history (he would change it). */
export function marciaFriend(s: GameState, w: Person): Person | undefined {
  if (s.year < MARCIA_FROM || s.year >= MARCIA_UNTIL) return undefined;
  const pc = player(s);
  const homes = new Set([birthHouse(s, w)?.id, nameHouse(s, w)?.id]);
  const old = Math.max(FRIEND_MIN_AGE, age(s, pc) + FRIEND_GAP);
  return Object.values(s.people).filter((p) => {
    if (!p.alive || p.exiled || p.hist || p.gender !== 'm' || p.spouseId || p.betrothedTo || p.senator !== pc.senator) return false;
    if (p.familyId === s.playerFamilyId || homes.has(p.familyId) || p.id === w.fatherId) return false;
    const a = age(s, p);
    if (a < old || a > FRIEND_MAX_AGE) return false;
    if (p.opinion < FRIEND_OPINION && !bonded(s, p.id, 'amicitia')) return false;
    return p.childrenIds.filter((id) => s.people[id]?.alive && s.people[id].gender === 'm').length <= 1;
  }).sort((a, b) => b.opinion - a.opinion)[0];
}

/** engine/family.ts#adoptionCandidates' test for one man (a younger son, 14 to 30, of a house whose regard for yours is
 *  25 or more), and young enough to be your son. */
export function canAdopt(s: GameState, p: Person, sons?: Map<string, number>): boolean {
  const f = s.families[p.familyId];
  const a = age(s, p);
  return p.alive && p.gender === 'm' && !p.exiled && !!f && !f.isPlayer && f.headId !== p.id && a >= ADOPT_AGES[0] && a <= ADOPT_AGES[1]
    && f.relation >= ADOPT_MIN_RELATION && age(s, player(s)) - a >= ADOPT_GAP && givable(s, p, sons);
}
/** The young men a friendly house would give you, the friendliest houses first. */
export function adoptable(s: GameState): Person[] {
  if (age(s, player(s)) < ADOPT_MIN_AGE) return [];
  const sons = livingSons(s);
  return Object.values(s.people).filter((p) => canAdopt(s, p, sons))
    .sort((a, b) => s.families[b.familyId].relation - s.families[a.familyId].relation || age(s, a) - age(s, b)).slice(0, ADOPT_SLOTS);
}
const adoptLater = (s: GameState) => (age(s, player(s)) < ADOPT_MIN_AGE
  ? `at ${ADOPT_MIN_AGE} you may adopt a son (Adopt a Son and Heir, on the Decisions tab)`
  : 'no friendly house has a young son to give you now (Adopt a Son and Heir, on the Decisions tab, shows when one does)');

// —— her return ——
function clearMarcia(s: GameState): void { delete s.sflags.marciaWife; delete s.sflags.marciaFriend; delete s.sflags.marciaBy; }
/** Follow the wife you gave away: true when her husband is dead and she is free to come back. Forgets her if she dies,
 *  marries again, or the man who gave her is no longer the head of the house. */
function marciaDue(s: GameState): boolean {
  if (!s.sflags.marciaWife) return false;
  const w = P(s, s.sflags.marciaWife);
  const f = P(s, s.sflags.marciaFriend);
  if (s.sflags.marciaBy !== s.playerId || !w?.alive || !f || (f.alive ? w.spouseId !== f.id : !!w.spouseId)) { clearMarcia(s); return false; }
  return !f.alive;
}
/** What his will leaves her: a share of his house's fortune (Plutarch: he left her his heir). */
export const fortune = (s: GameState, f: Person): number => {
  const wealth = s.families[f.familyId]?.wealth ?? 0;
  return Math.min(wealth, round100(Math.min(RETURN_MAX, Math.max(RETURN_MIN, wealth * RETURN_SHARE))));
};

export function sterilitasMonthly(s: GameState): void {
  if (s.gameOver) return;
  const due = marciaDue(s);
  const pc = player(s);
  if (s.pending.length || pc.exiled || isWard(s)) return;
  if (due) {
    const w = P(s, s.sflags.marciaWife)!;
    const f = P(s, s.sflags.marciaFriend)!;
    clearMarcia(s);
    s.pending.push({ eventId: 'sterilitas_marcia', ctx: { wid: w.id, fid: f.id, sum: fortune(s, f), by: s.playerId } });
    return;
  }
  const w = wifeOf(s);
  if (!w || pc.gender !== 'm' || s.sflags.sterilWife === w.id || !barren(s, w) || !s.player.inRome || s.player.soldier) return;
  const a = age(s, pc);
  if (a < MIN_AGE || a > MAX_AGE) return;
  if (s.flags.sterilAt !== undefined && now(s) - s.flags.sterilAt < GAP) return;
  if (!chance(s, OFFER_CHANCE)) return;
  s.flags.sterilAt = now(s);
  s.sflags.sterilWife = w.id;
  s.pending.push({ eventId: 'sterilitas_offer', ctx: { wid: w.id, fid: marciaFriend(s, w)?.id ?? '', years: marriedYears(s, w) } });
}

// —— the scenes ——
function lawText(s: GameState): string {
  const parts: string[] = [];
  if (s.year < CARVILIUS_YEAR) parts.push('No Roman has ever put away a wife who did no wrong: in five hundred years the city has not seen a divorce.');
  else {
    parts.push('Every Roman takes his wife, in the old words, liberorum quaerendorum causa: for the getting of children. Spurius Carvilius Ruga, who had sworn as much at the census, put away the wife he loved because she gave him none, the first divorce Rome remembers; and Rome, which allowed it, never stopped blaming him.');
    if (s.year >= NO_DIVORCE_FROM) parts.push('But Constantine\'s law lets a husband send away his wife only for adultery, poisoning or procuring: a wife who has done no wrong may go only if she consents.');
  }
  const papia = papiaText(s);
  if (papia) parts.push(papia);
  if (isChristian(s) && s.year >= CHURCH_FROM) parts.push('And the bishop preaches that what God has joined no man may put asunder: what human law allows, divine law forbids.');
  return parts.join(' ');
}
function friendText(s: GameState, c: Ctx): string {
  const f = F(s, c);
  const w = W(s, c);
  if (!f || !w) return '';
  const sons = f.childrenIds.filter((id) => s.people[id]?.alive && s.people[id].gender === 'm').length;
  const past = s.year >= -56 ? ' Hortensius asked as much of Cato, and Cato, with her father\'s consent, gave him Marcia.' : '';
  return `And ${shortName(f)}, an old friend of your own rank with no wife in his house and ${sons ? 'one son' : 'no son'} to carry his name, has asked you something strange over dinner: give him ${shortName(w)}. He wants your houses joined, and he says gently that a field which bears nothing for one man has borne for another. It is an old Roman custom, men say, though few have ever seen it done.${past}`;
}
const consentText = (s: GameState, w: Person) => { const f = P(s, w.fatherId); return f?.alive ? `her father ${shortName(f)}'s consent` : 'her consent'; };

const kidsBy = (s: GameState, w: Person, f: Person) => w.childrenIds.filter((id) => s.people[id]?.alive && s.people[id].fatherId === f.id).length;

const EV: Record<string, EventDef> = {
  sterilitas_offer: {
    id: 'sterilitas_offer', image: '🏺', title: () => 'For the Getting of Children',
    valid: (s, c) => { const w = W(s, c); return !!w?.alive && player(s).spouseId === w.id && liberi(s) === 0 && !isWard(s); },
    text: (s, c) => {
      const w = W(s, c)!;
      const she = shortName(w);
      const offer = `One evening ${she} says it herself. She will step aside and leave the house to a wife who can give you sons; she will find you one worthy of you herself, treat the children as her own, as a sister would, and keep her property joined with yours.`;
      const prayers = isChristian(s)
        ? 'The priests have had their alms, the midwives their fees, and her mother has prayed at the tomb of every martyr in the city.'
        : homeRitesBanned(s) ? 'The physicians have had their fees and the midwives theirs, and her mother has asked everybody she knows.'
        : 'The household gods have had their cakes, the midwives their fees, and her mother has worn a path to the grove of Juno Lucina on the Esquiline.';
      return [`${Number(c.years)} years married to ${she}, and no child of yours lives. ${prayers} At dinner your friends talk about their sons.`, lawText(s), offer, friendText(s, c)].filter(Boolean).join('\n\n');
    },
    options: [
      { label: 'Refuse her: you will not trade a certain wife for an uncertain hope.',
        hint: (s, c) => { const w = W(s, c)!; const n = adoptable(s).length; return semi(`${shortName(w)}'s opinion +${REFUSE_HER}`, `dignitas +${REFUSE_DIGNITAS}`, `stress +${REFUSE_STRESS}: the house still has no heir`, n ? `then you may adopt one of ${n} young m${n > 1 ? 'en' : 'an'} of friendly houses as your son and heir` : adoptLater(s)); },
        effect: (s, c) => {
          const w = W(s, c)!;
          addOpinion(w, REFUSE_HER, 'He would not put me away');
          const sons = adoptable(s);
          if (sons.length) s.pending.push({ eventId: 'sterilitas_adopt', ctx: { c1: sons[0]?.id ?? '', c2: sons[1]?.id ?? '', c3: sons[2]?.id ?? '' } });
          return fx.join('"What wish for children could be so great," you ask her, "that I should break faith for it, and trade what is certain for what is not?" She weeps, and so do you, and the matter is not raised again.',
            `${shortName(w)}'s opinion +${REFUSE_HER}`, fx.dignitas(s, REFUSE_DIGNITAS), fx.stress(s, REFUSE_STRESS), sons.length ? 'The house still needs a son, and the law has another way to give you one.' : cap(adoptLater(s)) + '.');
        } },
      { label: 'Divorce her, for the getting of children.',
        labelFn: (s) => (s.year >= NO_DIVORCE_FROM ? 'Accept her offer: a divorce by consent, for the getting of children.' : 'Divorce her, for the getting of children (liberorum quaerendorum causa).'),
        hint: (s, c) => {
          const w = W(s, c)!;
          const fam = nameHouse(s, w);
          const dowry = claimable(s)
            ? `her dowry, ${fmtMoney(dosSum(s, w))} denarii, goes back: ${claimant(s, w)} will ask for it within 3 months, and the law lets you pay it in three yearly instalments`
            : `her dowry goes back with her (−${fmtMoney(dowryBack(s))} denarii)`;
          return semi(cap(dowry), fam ? `the ${gentes(fam.nomen)} ${sgn(DIVORCE_HOUSE)}` : '', breachHint(s, w), s.year >= CARVILIUS_YEAR ? `dignitas ${sgn(DIVORCE_DIGNITAS)}: Rome blames you, as it blamed Carvilius` : '',
            `stress +${DIVORCE_STRESS}`, papiaDivorce(s), churchHint(s), 'then you are free to seek a wife who will give you sons (Family tab)');
        },
        blocked: (s) => (s.year < CARVILIUS_YEAR ? 'No Roman has yet put away a wife who did no wrong.' : null),
        effect: (s, c) => {
          const w = W(s, c)!;
          const fam = nameHouse(s, w);
          const viaClaim = claimable(s);
          const sum = dosSum(s, w);
          const by = claimant(s, w);
          const home = fam ? `the ${gentes(fam.nomen)}` : 'her family';
          let out = divorce(s, s.playerId, viaClaim ? 'returned' : 'pay');
          if (!fam) out = out.replace('. Her family is offended (−35)', '');
          if (viaClaim) oweDowry(s, w);
          return fx.join(
            s.year >= NO_DIVORCE_FROM ? `She seals the tablets of a divorce by consent, which Constantine's law does not forbid, and goes home to ${home} with her maids.` : `You send her a freedman with the old words, "tuas res tibi habeto": take what is yours. She goes home to ${home} with her maids.`,
            out, viaClaim ? `${cap(by)} will ask for her dowry, ${fmtMoney(sum)} denarii, within three months.` : '',
            s.year >= CARVILIUS_YEAR ? fx.dignitas(s, DIVORCE_DIGNITAS) : '', fx.stress(s, DIVORCE_STRESS),
            isChristian(s) && s.year >= CHURCH_FROM ? merit(s, CHURCH_MERIT) : '',
            'You are free to seek a wife who will give you sons.');
        } },
      { label: 'Give her to your friend, as the old custom allows.',
        labelFn: (s, c) => { const f = F(s, c); const w = W(s, c); return f && w ? `Give her to ${shortName(f)}, with ${consentText(s, w)}.` : 'Give her to your friend, as the old custom allows.'; },
        hidden: (s, c) => !F(s, c),
        blocked: (s, c) => {
          const f = F(s, c);
          const w = W(s, c);
          if (!f || !w) return 'No friend has asked for her.';
          if (!f.alive || f.exiled || f.spouseId || f.betrothedTo) return `${shortName(f)} can no longer take her.`;
          const father = P(s, w.fatherId);
          if (father?.alive && father.opinion < 0) return `Her father ${shortName(father)} will not consent.`;
          if (s.player.money < dosSum(s, w)) return `Her dowry goes with her: you need ${fmtMoney(dosSum(s, w))} denarii.`;
          return null;
        },
        hint: (s, c) => {
          const w = W(s, c)!;
          const f = F(s, c);
          const him = f ? shortName(f) : 'He';
          return semi(`Her dowry goes with her to his house (−${fmtMoney(dosSum(s, w))} denarii)`, `${him}'s opinion +${GIVE_FRIEND}${f && bonded(s, f.id, 'amicitia') ? '' : ', and he is bound to you as a sworn friend'}`, `his house +${GIVE_HOUSE}`,
            `influence +${GIVE_INFLUENCE}`, `dignitas ${sgn(GIVE_DIGNITAS)}: Rome talks of nothing else`, 'her family takes no offence, and you are free to marry again', 'if he dies before you, she may come back to you a rich widow');
        },
        effect: (s, c) => {
          const w = W(s, c)!;
          const f = F(s, c)!;
          const pc = player(s);
          const sum = dosSum(s, w);
          const consent = consentText(s, w);
          const home = nameHouse(s, w);
          // the marriage ends by consent: no offence to her house, no faith broken with its head (engine/family.ts#divorce does both)
          pc.spouseId = undefined;
          w.spouseId = f.id;
          f.spouseId = w.id;
          w.familyId = f.familyId;
          s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
          if (home) { home.alliance = false; delete s.flags[`alliance_${home.id}`]; }
          addOpinion(f, GIVE_FRIEND, 'He gave me his wife');
          addRelation(s, f.familyId, GIVE_HOUSE);
          const sworn = !bonded(s, f.id, 'amicitia');
          addBond(s, 'amicitia', f.id, `you gave him ${fullName(w)} in marriage`);
          s.sflags.marciaWife = w.id;
          s.sflags.marciaFriend = f.id;
          s.sflags.marciaBy = s.playerId;
          log(s, `${fullName(pc)} gives his wife ${fullName(w)} in marriage to ${fullName(f)}.`, 'family');
          return fx.join(`With ${consent}, and with you standing beside him at the betrothal, ${shortName(f)} takes ${shortName(w)} home as his wife, and her dowry with her`, fx.money(s, -sum),
            `${shortName(f)}'s opinion +${GIVE_FRIEND}, his house +${GIVE_HOUSE}`, sworn ? 'He is bound to you now as a sworn friend (amicitia)' : '', fx.influence(s, GIVE_INFLUENCE), fx.dignitas(s, GIVE_DIGNITAS),
            s.year > -56 ? 'Rome has talked of nothing so strange since Cato gave Marcia to Hortensius.' : 'Rome talks of nothing else for a month.', 'You are free to marry again.');
        } },
    ],
  },
  sterilitas_adopt: {
    id: 'sterilitas_adopt', image: '🏛', title: () => 'A Son by Adoption',
    valid: (s) => liberi(s) === 0 && !isWard(s),
    text: (s) => `If the gods will not give you a son, the law will. A young man in his father's power can pass into yours: his father sells him three times in the old form, and the praetor awards him to you as your son. He takes your name, ${ancestorsMasked(s) ? 'your ancestors\' masks' : 'your house'} and your household's rites${s.year >= -167 ? ', as Aemilius Paullus\' son became Scipio Aemilianus' : ''}. Rome expects the man who adopts to have tried, while he could, for sons of his own; you have.${papiaText(s) ? ' The lex Papia counts a son by adoption as a son.' : ''}\n\nThese houses friendly to yours have a younger son to spare:`,
    options: [
      ...[0, 1, 2].map((i) => {
        const cand = (s: GameState, c: Ctx) => P(s, c[`c${i + 1}`]);
        const ok = (s: GameState, c: Ctx) => { const p = cand(s, c); return !!p && canAdopt(s, p); };
        return {
          label: 'Adopt a son.',
          labelFn: (s: GameState, c: Ctx) => { const p = cand(s, c); return p ? `Adopt ${shortName(p)}, aged ${age(s, p)}, of the ${gentes(p.nomen)}.` : 'Adopt a son.'; },
          hint: (s: GameState, c: Ctx) => { const p = cand(s, c); return `He takes your name and becomes your son and heir (his opinion of you ${ADOPTED_OPINION}); ${p ? `the ${gentes(p.nomen)}` : 'his father\'s house'} +${ADOPTED_HOUSE}`; },
          hidden: (s: GameState, c: Ctx) => !ok(s, c),
          blocked: (s: GameState, c: Ctx) => (ok(s, c) ? null : 'No longer to be had.'),
          effect: (s: GameState, c: Ctx) => {
            const p = cand(s, c)!;
            const house = gentes(p.nomen);
            // recorded as the Decisions tab records its own Adopt a Son and Heir, which then waits its five years
            const done = (s.player.decisions ??= {});
            done.adopt_heir = absMonth(s);
            done[`${s.playerId}:adopt_heir`] = absMonth(s);
            return fx.join(`Before the praetor, his father lets him go by the old form, and he is yours.`, adopt(s, p.id), `The ${house} +${ADOPTED_HOUSE}.`);
          },
        };
      }),
      { label: 'Not yet.', hint: () => 'Nothing now: Adopt a Son and Heir stays on the Decisions tab', effect: () => 'You let it wait. Adopt a Son and Heir, on the Decisions tab, is there when you are ready.' },
    ],
  },
  sterilitas_marcia: {
    id: 'sterilitas_marcia', image: '⚱', title: () => 'The Widow Comes Back',
    valid: (s, c) => { const w = W(s, c); const f = F(s, c); return !!w?.alive && !w.spouseId && !!f && !f.alive && c.by === s.playerId; },
    text: (s, c) => {
      const w = W(s, c)!;
      const f = F(s, c)!;
      const n = kidsBy(s, w, f);
      const kids = n ? `She bore him ${n === 1 ? 'a child' : `${n} children`}, who stay in his house with his heir: the fault, the city says, was never hers.` : 'She bore him no child either.';
      const talk = s.year >= -45 ? 'Caesar wrote of Cato that he lent Marcia young to have her back rich; Rome will say the same of you.' : 'Rome will say you lent her young to have her back rich.';
      return `${shortName(f)} is dead, and his will leaves ${shortName(w)} rich: about ${fmtMoney(Number(c.sum))} denarii. ${kids}\n\nShe comes to your door in mourning, with her freedmen and her strongboxes, and asks whether this is still her house. ${talk}`;
    },
    options: [
      { label: 'Marry her again, and her fortune with her.',
        hint: (_s, c) => `+${fmtMoney(Number(c.sum))} denarii; she is your wife again (her opinion +${TAKE_HER}); dignitas ${sgn(TAKE_DIGNITAS)}: Rome says you lent her young to have her back rich`,
        blocked: (s) => (wifeOf(s) ? 'You have a wife.' : null),
        effect: (s, c) => {
          const w = W(s, c)!;
          const f = F(s, c)!;
          const pc = player(s);
          const sum = Number(c.sum);
          pc.spouseId = w.id;
          w.spouseId = pc.id;
          w.familyId = s.playerFamilyId;
          s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
          s.flags[`wed_${w.id}`] = absMonth(s); // no child before nine months are out (engine/family.ts#birthTick)
          const fam = s.families[f.familyId];
          if (fam) fam.wealth = Math.max(0, fam.wealth - sum);
          addOpinion(w, TAKE_HER, 'He took me back');
          log(s, `${fullName(pc)} marries ${fullName(w)} again, the widow of ${fullName(f)}.`, 'family');
          return fx.join(s.year >= -49 ? 'You marry her again as Cato married Marcia from Hortensius\' tomb: no garlands on the door, no torches, no feast, and one friend for a witness.' : 'You marry her again without garlands on the door, or torches, or a feast, and with one friend for a witness.',
            fx.money(s, sum), `${shortName(w)}'s opinion +${TAKE_HER}`, fx.dignitas(s, TAKE_DIGNITAS));
        } },
      { label: 'Let her keep her widowhood, and his fortune.',
        hint: (_s, c) => `Dignitas +${LEAVE_DIGNITAS}: no one can say you sold her; the ${fmtMoney(Number(c.sum))} denarii stay hers`,
        effect: (s, c) => { const w = W(s, c)!; return fx.join(`You send her home with your blessing and a freedman to carry her boxes. ${shortName(w)} sets up house on the Palatine, a rich widow, and nobody can say you sold her.`, fx.dignitas(s, LEAVE_DIGNITAS)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
