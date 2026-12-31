// A daughter's wedding, from the asking to the threshold. A Roman marriage began with the sponsalia, a promise sworn
// between the two fathers at a dinner (Digest 23.1.1); the man sent the girl an iron ring "without a stone" (Pliny,
// Natural History 33.12). A daughter who did not object was taken to consent, and she could object only if the man
// was unworthy or disgraceful (Ulpian, Digest 23.1.12). The man's people came to the girl's father, or a friend wrote
// for him, praising the young man's face, his colour, his mother's family, and adding, almost ashamed, that his
// father had money (Pliny, Letters 1.14). Nobody married in May (Ovid, Fasti 5.487-90; Plutarch, Roman Questions
// 86) or in February while the dead were honoured ("put away your torches, Hymen": Fasti 2.557-62).
// The day itself: the night before, the bride slept in a tunic woven on the upright loom with her hair in a yellow
// net (Pliny, NH 8.194; Festus 342L) and gave her dolls to Venus (Persius 2.70); in the morning her hair was parted
// into six locks with a bent spear-point (Ovid, Fasti 2.560; Festus 55L, 454L; Plutarch, RQ 87), she put on the
// flame-coloured veil, and a woollen belt tied in the knot of Hercules that only her husband untied (Festus 55L). The
// auspex watched the birds, a form long emptied of meaning (Cicero, On Divination 1.28); the dowry tablets were sealed
// (Juvenal 2.119). The oldest rite, confarreatio, for patricians only, shared a spelt loaf before the Pontifex Maximus,
// the Flamen Dialis and ten witnesses, and put the bride into her husband's hand for good (Gaius, Institutes 1.112;
// Festus 65L on its undoing); by AD 23 it had grown so rare that three patricians born of it could hardly be found
// to stand for Flamen Dialis (Tacitus, Annals 4.16). Sumptuary laws capped the wedding dinner: the lex Licinia at 200
// asses, Augustus' law at 1,000 sesterces (Gellius 2.24.7, 2.24.14).
// At dusk the groom took her by pretended force "from her mother's lap, or if there is none, from her nearest
// kinswoman" (Festus 364L). Three boys with both parents living led her, one carrying a whitethorn torch (Festus 282L;
// Pliny, NH 16.75); the crowd cried "Talasio!" as at the rape of the Sabines (Livy 1.9.12; Plutarch, Romulus 15); the
// young men sang the obscene Fescennine verses and the groom threw nuts to the boys (Catullus 61.119-128). She wound
// wool round his doorposts and smeared them with fat (Pliny, NH 28.135; Plutarch, RQ 31), was lifted over the
// threshold (RQ 29; Catullus 61.159-61), was received with fire and water, and said "where you are Gaius, I am Gaia"
// (RQ 30). The girls' and boys' song told the bride that only a third of her maidenhood was hers: a third was her
// father's, a third her mother's, given with the dowry (Catullus 62.59-65). Christians kept the procession and added
// a blessing (Tertullian, To His Wife 2.8.6). A father abroad could find the wedding done without him: Cicero was
// governing Cilicia when his wife and daughter married Tullia to Dolabella (Cicero, ad Atticum 6.6).
//
// The match is held in Person.betrothedTo on both sides (which keeps them off the marriage lists and away from the
// other suitors of engine/familyVoices.ts) and in sflags.nuptBride / nuptGroom, with flags.nuptB_<bride> marking the
// promise as this module's. The module ends a betrothal itself when the father dies or the pair can no longer marry,
// so none of these keys need clearing at a succession. The wedding is engine/family.ts#marry.
import { ritesBanned } from './riteLaw';
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { isFreedman, wasSlave } from './libertusState';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, age, fmtMoney, fullName, gentes, lawEnacted, log, player, playerFamilyMembers, shortName, WED_AGE } from './util';
import { bringToTheDay, bloodKin, marry, playerHouseStanding } from './family';
import { dowryOf } from './rivalDeals';
import { isWard } from './childState';
import { isChristian } from './religionState';
import { OFFICES } from '../data/offices';
import * as fx from './effects';
import { veiled } from './virgoState';

type Ctx = Parameters<EventDef['text']>[1];

/** A house sends to ask for a daughter this often, in a month when one is of age and no match is under way. */
export const ASK = 0.02;
/** Months between two houses asking. */
export const COOLDOWN = 36;
/** Months from the betrothal to the wedding, before the months nobody marries in are skipped. */
export const WAIT = 6;
/** Months past the day before a father away from Rome finds his daughter married without him. */
export const PROXY = 6;
/** February (the Parentalia) and May: no wedding torches (Ovid, Fasti 2.557-62, 5.487-90). Months count from 0. */
export const NO_WEDDING_MONTHS = [1, 4];
/** The sacrifice and the witnesses' dinner of the spelt-bread rite. */
export const FARREUM = 800;
/** Under a sumptuary law, the chance an enemy cites a lavish wedding feast against you. */
export const INFORMER = 0.25;
export const MIN_AGE = WED_AGE;
const MAX_AGE = 24;
/** A man with less than this does not get asked for his daughter (a dowry of at least 1,000 is owed). */
const MIN_MONEY = 3000;

// what each choice does, named once so the hints and the effects cannot drift apart
const BETROTH_HOUSE = 10;
const BETROTH_HIM = 10;
const UNASKED = -5;
const ASKED = 10;
const SHE_REFUSED_HOUSE = -5;
const DECLINED_HOUSE = -5;
const DECLINED_HER = 5;
const FEAST_POP = 3;
const FEAST_DIG = 2;
const FEAST_HER = 10;
const FEAST_MOTHER = 5;
const FEAST_HOUSE = 10;
const INFORMED_DIG = -3;
const FARR_STANDING = 3;
const FARR_DIG = 3;
const FARR_HOUSE = 10;
const FARR_HER = -5;
const PLAIN_HER = -5;
const SING_POP = 2;
const SING_DIG = -1;
const SING_STRESS = -3;
const SING_HIM = 5;
const SING_HER = 5;
const DOOR_HER = 15;
const DOOR_MOTHER = 5;
const DOOR_HIM = -5;
const THIRD_HIM = 10;
const THIRD_HOUSE = 5;
const THIRD_DIG = 1;
const THIRD_HER = -10;
const BROKEN_HOUSE = -10;
const BROKEN_HIM = -15;
// what engine/family.ts#marry itself gives: the in-laws' house, the groom, and each of his kin
const WED_HOUSE = 30;
const WED_HIM = 20;
const WED_KIN = 15;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const sgn = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const now = (s: GameState) => s.stats.monthsPlayed;
const D = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.d)];
const G = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.g)];
const house = (s: GameState, g: Person) => `the ${gentes(s.families[g.familyId]?.nomen ?? g.nomen)}`;
const Cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const motherOf = (s: GameState, d: Person): Person | undefined => { const m = d.motherId ? s.people[d.motherId] : undefined; return m?.alive ? m : undefined; };
const optName = (s: GameState) => (imperialNames(s) ? 'Traditionalists' : 'Optimates');

/** The wedding feast: 3% of your money, at least 1,500. */
export const feastCost = (s: GameState) => Math.round(Math.max(1500, s.player.money * 0.03) / 100) * 100;
/** How likely she is to have him, when you ask her: worse the further he is past ten years older than she is. */
export function consentChance(s: GameState, d: Person, g: Person): number {
  return clamp(0.8 - Math.max(0, age(s, g) - age(s, d) - 10) * 0.03, 0.25, 0.8);
}
/** Months to the wedding from now: WAIT, then on past any February or May. */
export function weddingDelay(s: GameState): number {
  let k = WAIT;
  while (NO_WEDDING_MONTHS.includes((s.month + k) % 12)) k++;
  return k;
}
/** A sumptuary law is being enforced (as engine/sumptuary.ts has it: the lex sumptuaria, or Caesar's dictatorship). */
export const sumptuaryWatch = (s: GameState) => !imperialNames(s) && ((s.year >= -46 && s.year <= -44 && s.people[s.sflags.dictator ?? '']?.hist === 'caesar') || lawEnacted(s, 'lex_sumptuaria'));
/** The spelt-bread rite: both houses patrician, a pagan father, and before the old priesthoods fade. */
export const farreumOpen = (s: GameState, g: Person) => !!s.families[s.playerFamilyId]?.patrician && !!s.families[g.familyId]?.patrician && !isChristian(s) && s.year < 300;

/** Your unmarried daughters still under your roof, of an age to be asked for. */
export function brides(s: GameState): Person[] {
  return playerFamilyMembers(s).filter((p) => p.gender === 'f' && p.fatherId === s.playerId && !p.spouseId && !p.betrothedTo && p.vestal === undefined && !veiled(s, p) && !p.exiled && age(s, p) >= MIN_AGE && age(s, p) <= MAX_AGE);
}
/** How far above your house's weight a house will still come asking for your daughter. */
export const REACH = 20;
/** A house's weight as engine/family.ts weighs it for a match: its prestige, and its wealth. */
const weightOf = (s: GameState, famId: string) => { const f = s.families[famId]; return f.prestige + Math.log10(1 + Math.max(0, f.wealth)) * 5; };
/** Men whose houses would come asking for her: unmarried, 18 to 40, of a house no more than REACH above yours, or a
 *  friendly or allied one, and not one of history's named men. */
export function suitorsFor(s: GameState, d: Person): Person[] {
  const mine = playerHouseStanding(s) - (isFreedman(s) ? REACH : 0); // no house above his own comes asking a freedman for his daughter
  const da = age(s, d);
  if (wasSlave(s, d.id)) return [];
  return Object.values(s.people).filter((p) => {
    if (!p.alive || p.gender !== 'm' || p.spouseId || p.betrothedTo || p.exiled || p.hist || bloodKin(p, d)) return false;
    const f = s.families[p.familyId];
    if (!f || f.isPlayer || s.sflags.nemesis === f.id || f.relation < -20) return false;
    const a = age(s, p);
    if (a < 18 || a > 40 || a - da > 25) return false;
    return weightOf(s, f.id) <= mine + REACH || f.relation >= 25 || !!f.alliance;
  });
}
/** Who comes to ask: his father, or the head of his house, or (with neither) the young man himself. */
function askerFor(s: GameState, g: Person): Person | undefined {
  const f = g.fatherId ? s.people[g.fatherId] : undefined;
  if (f?.alive && f.familyId === g.familyId && !f.exiled) return f;
  const hid = s.families[g.familyId]?.headId;
  const h = hid && hid !== g.id ? s.people[hid] : undefined;
  return h?.alive && !h.exiled ? h : undefined;
}

/** The betrothal under way, if any. */
export function betrothal(s: GameState): [Person | undefined, Person | undefined] | undefined {
  if (!s.sflags.nuptBride) return undefined;
  return [s.people[s.sflags.nuptBride], s.people[s.sflags.nuptGroom ?? '']];
}
function betroth(s: GameState, d: Person, g: Person): number {
  const k = weddingDelay(s);
  d.betrothedTo = g.id; g.betrothedTo = d.id;
  s.sflags.nuptBride = d.id; s.sflags.nuptGroom = g.id;
  s.flags.nuptDay = now(s) + k;
  s.flags[`nuptB_${d.id}`] = 1; // marks the promise as this module's, so a lost record can still be undone
  return k;
}
/** Undo a promise on both sides: the one under way, or (given her) an orphan this module made. */
function release(s: GameState, did: string | undefined, gid: string | undefined): void {
  const d = did ? s.people[did] : undefined; const g = gid ? s.people[gid] : undefined;
  if (d && d.betrothedTo === gid) delete d.betrothedTo;
  if (g && g.betrothedTo === did) delete g.betrothedTo;
  if (did) delete s.flags[`nuptB_${did}`];
}
function unbetroth(s: GameState): void {
  release(s, s.sflags.nuptBride, s.sflags.nuptGroom);
  delete s.sflags.nuptBride; delete s.sflags.nuptGroom; delete s.flags.nuptDay;
}
/** The wedding: engine/family.ts#marry, which takes her into his house and charges her dowry. Returns the dowry paid. */
function wed(s: GameState, d: Person, g: Person): number {
  unbetroth(s);
  const before = s.player.money;
  marry(s, d, g, 0);
  return before - s.player.money;
}
const terms = (s: GameState, g: Person) => `dowry −${fmtMoney(dowryOf(s))} denarii; the marriage: ${house(s, g)} +${WED_HOUSE} and allied, his opinion +${WED_HIM}, his kin +${WED_KIN}`;

/** A match that can no longer be kept is ended, and the house that broke it pays for it. */
function tidyBetrothal(s: GameState): void {
  const b = betrothal(s);
  if (!b) {
    // no betrothal under way, so none of this module's promises should still be standing (if its record was cleared)
    for (const p of playerFamilyMembers(s)) if (p.betrothedTo && s.flags[`nuptB_${p.id}`]) release(s, p.id, p.betrothedTo);
    return;
  }
  const [d, g] = b;
  if (!d || !g || !d.alive || d.spouseId === g.id) { unbetroth(s); return; }
  if (d.fatherId !== s.playerId) { unbetroth(s); log(s, `The betrothal of ${fullName(d)} to ${fullName(g)} lapses with her father's death.`, 'family'); return; }
  if (d.spouseId) {
    unbetroth(s);
    addRelation(s, g.familyId, BROKEN_HOUSE);
    if (g.alive) addOpinion(g, BROKEN_HIM, 'You gave his promised bride to another man');
    log(s, `You have given ${fullName(d)} to another man while she was promised to ${fullName(g)}. ${Cap(house(s, g))} take the broken betrothal as an insult (${BROKEN_HOUSE}; his opinion ${BROKEN_HIM}).`, 'family');
    return;
  }
  if (!g.alive) { unbetroth(s); log(s, `${fullName(g)}, who was to marry ${fullName(d)}, is dead. His iron ring goes back into its box.`, 'family'); return; }
  if (g.spouseId || g.exiled) { unbetroth(s); log(s, `${Cap(house(s, g))} send word that ${fullName(g)} will not marry ${fullName(d)} after all. The betrothal is ended.`, 'family'); }
}

export function nuptiaeMonthly(s: GameState): void {
  if (s.gameOver) return;
  tidyBetrothal(s);
  const pc = player(s);
  if (pc.exiled) return;
  const b = betrothal(s);
  // the day was set months ago and the guests are asked: it does not give way to whatever else the month brings, or in a
  // busy year she was never married at all (R873)
  if (b) {
    const [d, g] = b as [Person, Person];
    const day = s.flags.nuptDay ?? 0;
    if (now(s) < day || s.pending.some((e) => /^nuptiae_/.test(e.eventId))) return;
    if (!s.player.inRome) {
      // the house does not wait for ever: her mother (or your kinsmen) marry her in your absence, as Terentia did Tullia
      if (now(s) < day + PROXY) return;
      const m = motherOf(s, d);
      const paid = wed(s, d, g);
      log(s, `You are away from Rome, and the wedding would not wait: ${m ? `${shortName(m)}, her mother,` : 'your kinsmen'} married ${fullName(d)} to ${fullName(g)} without you. The dowry, ${fmtMoney(paid)} denarii, was paid from your strongbox.`, 'family');
      return;
    }
    if (NO_WEDDING_MONTHS.includes(s.month)) return;
    s.pending.push({ eventId: 'nuptiae_dies', ctx: { d: d.id, g: g.id } });
    return;
  }
  if (s.pending.length || !s.player.inRome || isWard(s) || age(s, pc) < 30 || s.player.money < MIN_MONEY) return;
  if (now(s) - (s.flags.nuptAt ?? -1e9) < COOLDOWN) return;
  const ds = brides(s);
  if (!ds.length || !chance(s, ASK)) return;
  const d = pick(s, ds);
  const gs = suitorsFor(s, d);
  if (!gs.length) return;
  const g = pick(s, gs);
  s.flags.nuptAt = now(s);
  s.pending.push({ eventId: 'nuptiae_petitio', ctx: { d: d.id, g: g.id, by: askerFor(s, g)?.id ?? '' } });
}

/** The young man as his people present him. */
function praise(s: GameState, g: Person): string {
  const fam = s.families[g.familyId];
  const last = g.offices[g.offices.length - 1];
  const office = g.senator ? 'a seat in the Senate already' : last && OFFICES[last.office] ? `a year as ${OFFICES[last.office].name.toLowerCase()}` : 'no office yet, but every prospect of one';
  const ours = playerHouseStanding(s); const theirs = weightOf(s, fam.id);
  const weight = theirs > ours + 10 ? `${Cap(house(s, g))} are a greater house than yours, and know it.` : theirs < ours - 10 ? `${Cap(house(s, g))} are a lesser house than yours: the match would raise them, and they would not forget it.` : `${Cap(house(s, g))} are a house of your own weight.`;
  return `They praise him as such men always do: a frank face and a good colour, an honest mother's family, ${office}.${fam.wealth >= 1_000_000 ? ' Then, almost apologising, they add that the family has money.' : ''} ${weight}`;
}

/** You went to them, and they said yes: the word is still yours to give, and hers to be asked (R873). */
bringToTheDay((s, d, g) => {
  if (!s.player.inRome || player(s).exiled || betrothal(s) || g.familyId === d.familyId) return undefined;
  s.pending.push({ eventId: 'nuptiae_petitio', ctx: { d: d.id, g: g.id, by: '', mine: 1 } });
  return `${Cap(house(s, g))} will have ${shortName(d)} for ${shortName(g)}. Nothing is sworn yet.`;
});

const EV: Record<string, EventDef> = {
  nuptiae_petitio: {
    id: 'nuptiae_petitio', image: '💍', title: (s, c) => (c.mine ? `A Husband for ${shortName(D(s, c)!)}` : `A Suitor for ${shortName(D(s, c)!)}`),
    valid: (s, c) => {
      const d = D(s, c); const g = G(s, c);
      return !!d?.alive && !!g?.alive && d.familyId === s.playerFamilyId && d.fatherId === s.playerId && !d.spouseId && !d.betrothedTo && !g.spouseId && !g.betrothedTo && !g.exiled && !betrothal(s);
    },
    text: (s, c) => {
      const d = D(s, c)!; const g = G(s, c)!;
      const by = c.by ? s.people[String(c.by)] : undefined;
      const k = weddingDelay(s);
      const opener = c.mine
        ? `You went to ${house(s, g)} yourself, and came away with a yes. They offer ${shortName(g)}, who is ${age(s, g)}, for ${shortName(d)}, who is ${age(s, d)}.`
        : by && by.id === g.fatherId
        ? `${shortName(by)} stays behind when the morning callers have gone, and comes to the point as fathers do: he wants ${shortName(d)}, who is ${age(s, d)}, for his son ${shortName(g)}, who is ${age(s, g)}.`
        : by
          ? `${shortName(by)}, who heads ${house(s, g)}, stays behind when the morning callers have gone. He wants ${shortName(d)}, who is ${age(s, d)}, for his kinsman ${shortName(g)}, who is ${age(s, g)}.`
          : `${shortName(g)}, who is ${age(s, g)}, has no father living, so he comes himself with a friend to speak for him, and asks for ${shortName(d)}, who is ${age(s, d)}.`;
      return `${opener} ${praise(s, g)}\n\nIf you agree, the betrothal is sworn at a dinner in your atrium, he sends her an iron ring without a stone, and the wedding follows in ${k} months: no Roman marries in May, nor in February while the dead are honoured.\n\n${shortName(d)} is in the next room. Custom holds that a daughter who does not object consents. It does not say she must be asked.`;
    },
    options: [
      { label: 'Agree, and set the day.',
        hint: (s, c) => { const g = G(s, c)!; return `Betrothed; the wedding in ${weddingDelay(s)} months. ${Cap(house(s, g))} ${sgn(BETROTH_HOUSE)}, his opinion ${sgn(BETROTH_HIM)}; her opinion ${sgn(UNASKED)} (nobody asked her)`; },
        effect: (s, c) => {
          const d = D(s, c)!; const g = G(s, c)!;
          const k = betroth(s, d, g);
          addRelation(s, g.familyId, BETROTH_HOUSE);
          addOpinion(g, BETROTH_HIM, 'You promised him your daughter');
          addOpinion(d, UNASKED, 'You promised her without asking her');
          return `The two of you swear it over dinner, and the next morning a slave brings an iron ring, without a stone, for ${shortName(d)}'s finger. ${Cap(house(s, g))} ${sgn(BETROTH_HOUSE)}, ${shortName(g)}'s opinion ${sgn(BETROTH_HIM)}, ${shortName(d)}'s opinion ${sgn(UNASKED)}. The wedding is in ${k} months.`;
        } },
      { label: 'Send for her, and ask her first.',
        hint: (s, c) => { const d = D(s, c)!; const g = G(s, c)!; return `${pct(consentChance(s, d, g))} she will have him: betrothed, the wedding in ${weddingDelay(s)} months, ${house(s, g)} ${sgn(BETROTH_HOUSE)}, his opinion ${sgn(BETROTH_HIM)}, her opinion ${sgn(ASKED)}. If she will not: no match, her opinion ${sgn(ASKED)}, ${house(s, g)} ${sgn(SHE_REFUSED_HOUSE)}`; },
        effect: (s, c) => {
          const d = D(s, c)!; const g = G(s, c)!;
          addOpinion(d, ASKED, 'You asked her before you promised her');
          if (fx.roll(s, consentChance(s, d, g))) {
            const k = betroth(s, d, g);
            addRelation(s, g.familyId, BETROTH_HOUSE);
            addOpinion(g, BETROTH_HIM, 'You promised him your daughter');
            return `${shortName(d)} looks at the floor for a long moment, then at you, and nods. The iron ring comes the next morning. ${Cap(house(s, g))} ${sgn(BETROTH_HOUSE)}, ${shortName(g)}'s opinion ${sgn(BETROTH_HIM)}, ${shortName(d)}'s opinion ${sgn(ASKED)}. The wedding is in ${k} months.`;
          }
          addRelation(s, g.familyId, SHE_REFUSED_HOUSE);
          return `${shortName(d)} says, very quietly, that she would rather not, and gives a reason a father cannot argue with. You send ${house(s, g)} a polite refusal. ${shortName(d)}'s opinion ${sgn(ASKED)}; ${house(s, g)} ${sgn(SHE_REFUSED_HOUSE)}.`;
        } },
      { label: 'Decline: she is not ready.',
        hint: (s, c) => { const g = G(s, c)!; return `No match. ${Cap(house(s, g))} ${sgn(DECLINED_HOUSE)}; her opinion ${sgn(DECLINED_HER)}`; },
        effect: (s, c) => {
          const d = D(s, c)!; const g = G(s, c)!;
          addRelation(s, g.familyId, DECLINED_HOUSE);
          addOpinion(d, DECLINED_HER, 'You kept her at home a while longer');
          return `You say she is young yet, which everyone knows means no. ${Cap(house(s, g))} ${sgn(DECLINED_HOUSE)}; ${shortName(d)}'s opinion ${sgn(DECLINED_HER)}.`;
        } },
    ],
  },
  nuptiae_dies: {
    id: 'nuptiae_dies', image: '🌸', title: (s, c) => `${shortName(D(s, c)!)}'s Wedding Day`,
    valid: (s, c) => {
      const d = D(s, c); const g = G(s, c);
      return !!d?.alive && !!g?.alive && d.betrothedTo === g.id && g.betrothedTo === d.id && !d.spouseId && !g.spouseId && d.fatherId === s.playerId;
    },
    text: (s, c) => {
      const d = D(s, c)!; const g = G(s, c)!;
      const m = motherOf(s, d);
      const omen = isChristian(s) ? 'A priest will bless them when they have given their consent.' : 'Before dawn the auspex watched the sky from your roof and called the birds favourable. He always does.';
      const law = sumptuaryWatch(s) ? ' The sumptuary law caps a wedding dinner, and there are men in Rome who count other men\'s dishes.'
        : imperialNames(s) && s.year >= -18 && s.year < 100 ? ' Augustus\' law allows a thousand sesterces for a wedding feast. Nobody has kept to it in years.' : '';
      return `Last night ${shortName(d)} slept in the tunic woven on the upright loom, her hair in a yellow net, and this morning she ${isChristian(s) ? 'put her dolls away in a chest' : 'gave her dolls to Venus'}: she is a girl no longer. ${m ? `Her mother ${shortName(m)}` : 'The eldest matron of the house'} parts her hair into six locks with the bent point of a spear, as brides' hair has been parted since Romulus; then comes the flame-coloured veil, and round her waist a belt of wool tied in the knot of Hercules, which only her husband may untie.\n\n${omen} ${shortName(g)} and his kinsmen are at the door. On the table lie the tablets of the dowry, ${fmtMoney(dowryOf(s))} denarii, waiting for the witnesses' seals. The rest is the feast, and the feast is yours to give.${law}`;
    },
    options: [
      { label: 'A feast for half of Rome.',
        hint: (s, c) => { const d = D(s, c)!; const g = G(s, c)!; return `−${fmtMoney(feastCost(s))} denarii for the feast; ${terms(s, g)}; popularity ${sgn(FEAST_POP)}, dignitas ${sgn(FEAST_DIG)}; her opinion ${sgn(FEAST_HER)}${motherOf(s, d) ? `, her mother's ${sgn(FEAST_MOTHER)}` : ''}, ${house(s, g)} ${sgn(FEAST_HOUSE)}${sumptuaryWatch(s) ? `; ${pct(INFORMER)} an enemy cites the sumptuary law: dignitas ${sgn(INFORMED_DIG)}` : ''}`; },
        blocked: (s) => (s.player.money < feastCost(s) + dowryOf(s) ? `You need ${fmtMoney(feastCost(s) + dowryOf(s))} denarii for the feast and the dowry.` : null),
        effect: (s, c) => {
          const d = D(s, c)!; const g = G(s, c)!; const m = motherOf(s, d);
          const cost = feastCost(s); const watch = sumptuaryWatch(s);
          const paid = wed(s, d, g);
          addOpinion(d, FEAST_HER, 'You gave her a wedding Rome talked of');
          if (m) addOpinion(m, FEAST_MOTHER, 'You gave her daughter a great wedding');
          addRelation(s, g.familyId, FEAST_HOUSE);
          const informed = watch && fx.roll(s, INFORMER);
          s.pending.unshift({ eventId: 'nuptiae_deductio', ctx: { d: d.id, g: g.id, rite: 'feast' } });
          return fx.join(`The tables run out of the atrium into the street; half your tribe eats at your cost, and the cooks are still carrying in dishes at the tenth hour`, fx.money(s, -cost), `dowry −${fmtMoney(paid)} denarii`, fx.popularity(s, FEAST_POP), fx.dignitas(s, FEAST_DIG), `${shortName(d)}'s opinion ${sgn(FEAST_HER)}`, m ? `her mother's ${sgn(FEAST_MOTHER)}` : '', `${house(s, g)} ${sgn(WED_HOUSE + FEAST_HOUSE)}`,
            informed ? fx.join('A week later a man you have beaten in court reads the menu aloud in the Senate, dish by dish, against the sumptuary law', fx.dignitas(s, INFORMED_DIG)) : '');
        } },
      { label: 'The oldest rite: spelt bread before the Pontifex Maximus and the Flamen Dialis.',
        hint: (s, c) => { const g = G(s, c)!; return `−${fmtMoney(FARREUM)} denarii for the sacrifice; ${terms(s, g)}; she passes into his hand (manus) for good; standing with the ${optName(s)} ${sgn(FARR_STANDING)}, dignitas ${sgn(FARR_DIG)}, ${house(s, g)} ${sgn(FARR_HOUSE)}; her opinion ${sgn(FARR_HER)}`; },
        hidden: (s, c) => { const g = G(s, c); return !g || !farreumOpen(s, g); },
        blocked: (s, c) => {
          const g = G(s, c);
          if (!g || !farreumOpen(s, g)) return 'Only two patrician houses may marry by the spelt bread.';
          return s.player.money < FARREUM + dowryOf(s) ? `You need ${fmtMoney(FARREUM + dowryOf(s))} denarii for the sacrifice and the dowry.` : null;
        },
        effect: (s, c) => {
          const d = D(s, c)!; const g = G(s, c)!;
          const paid = wed(s, d, g);
          addOpinion(d, FARR_HER, 'You gave her into her husband\'s hand for ever');
          addRelation(s, g.familyId, FARR_HOUSE);
          s.pending.unshift({ eventId: 'nuptiae_deductio', ctx: { d: d.id, g: g.id, rite: 'farreum' } });
          return fx.join(`Ten witnesses, a sheep, and a loaf of spelt broken between the two of them on two chairs joined under one fleece, with the Flamen of Jupiter in his spiked cap reciting words older than the city. The old senators nod; there are few left who can say their daughters married so`, fx.money(s, -FARREUM), `dowry −${fmtMoney(paid)} denarii`, fx.standing(s, 'optimates', FARR_STANDING), fx.dignitas(s, FARR_DIG), `${house(s, g)} ${sgn(WED_HOUSE + FARR_HOUSE)}`, `${shortName(d)}'s opinion ${sgn(FARR_HER)}: she cannot come home now`);
        } },
      { label: 'A sacrifice and a dinner for the two houses, within the law.',
        labelFn: (s) => (isChristian(s) ? 'A blessing and a dinner for the two houses, within the law.' : ritesBanned(s) ? 'A dinner for the two houses, within the law.' : 'A sacrifice and a dinner for the two houses, within the law.'),
        hint: (s, c) => { const g = G(s, c)!; return `${Cap(terms(s, g))}; nothing more spent; her opinion ${sgn(PLAIN_HER)} (she had dreamed of more)`; },
        effect: (s, c) => {
          const d = D(s, c)!; const g = G(s, c)!;
          const paid = wed(s, d, g);
          addOpinion(d, PLAIN_HER, 'Her wedding was a small one');
          s.pending.unshift({ eventId: 'nuptiae_deductio', ctx: { d: d.id, g: g.id, rite: 'plain' } });
          return fx.join(isChristian(s) ? 'The priest\'s blessing at the door, a dinner for the two houses in your atrium, and nobody counting the dishes' : ritesBanned(s) ? 'A dinner for the two houses in your atrium, and nobody counting the dishes' : 'A pig for Tellus, a cake for Ceres, a dinner for the two houses in your atrium, and nobody counting the dishes', `dowry −${fmtMoney(paid)} denarii`, `${house(s, g)} ${sgn(WED_HOUSE)}`, `${shortName(d)}'s opinion ${sgn(PLAIN_HER)}`);
        } },
    ],
  },
  nuptiae_deductio: {
    id: 'nuptiae_deductio', image: '🔥', stage: (s, c) => ({ kind: 'honour', set: 'wedding', rite: isChristian(s) && s.year >= 313 ? 'christian' : 'noble', title: 'The road to his door', place: 'Rome', them: [String(c.d), String(c.g)] }), title: () => 'The Torches',
    valid: (s, c) => { const d = D(s, c); const g = G(s, c); return !!d?.alive && !!g?.alive && d.spouseId === g.id; },
    text: (s, c) => {
      const d = D(s, c)!; const g = G(s, c)!;
      const m = motherOf(s, d);
      const songs = isChristian(s) ? 'The young men sing the old wedding verses, which are filthy, and the priest pretends not to hear' : 'The young men sing the Fescennine verses, which are filthy, and everyone laughs';
      return `At dusk ${shortName(g)} comes for her and, in memory of the Sabine women, takes her by pretended force from ${m ? 'her mother\'s lap' : 'the arms of her nearest kinswoman, since she has no mother living'}. Three boys whose parents are both living lead her out, one with a torch of whitethorn, two holding her hands. The flutes start, the street fills, and the crowd shouts "Talasio!" as the Sabines heard it shouted. ${songs}; ${shortName(g)} throws nuts to the boys.\n\nAt his door ${shortName(d)} winds wool round the doorposts and smears them with fat; his friends lift her over the threshold so that she cannot stumble on it, and he offers her fire and water. "Where you are Gaius, I am Gaia."${c.rite === 'farreum' ? ' By the spelt bread she is in his hand now: in law she is no longer your daughter at all.' : ''}\n\nBefore the door shuts you have one moment with her.`;
    },
    options: [
      { label: 'Walk with the torches, and sing the verses with the young men.',
        hint: () => `Popularity ${sgn(SING_POP)}, dignitas ${sgn(SING_DIG)}, stress ${sgn(SING_STRESS)}; his opinion ${sgn(SING_HIM)}, her opinion ${sgn(SING_HER)}`,
        effect: (s, c) => {
          const d = D(s, c)!; const g = G(s, c)!;
          addOpinion(g, SING_HIM, 'You sang at his wedding');
          addOpinion(d, SING_HER, 'You walked with her torches');
          return fx.join(`A senator bellowing the rudest verse in Rome under a whitethorn torch: the street will talk of it for a month, and ${shortName(d)}, red under her veil, is laughing`, fx.popularity(s, SING_POP), fx.dignitas(s, SING_DIG), fx.stress(s, SING_STRESS), `${shortName(g)}'s opinion ${sgn(SING_HIM)}`, `${shortName(d)}'s ${sgn(SING_HER)}`);
        } },
      { label: '"If he ever wrongs you, this door is yours."',
        hint: (s, c) => { const d = D(s, c)!; return `Her opinion ${sgn(DOOR_HER)}${motherOf(s, d) ? `, her mother's ${sgn(DOOR_MOTHER)}` : ''}; his opinion ${sgn(DOOR_HIM)} (he heard it)`; },
        effect: (s, c) => {
          const d = D(s, c)!; const g = G(s, c)!; const m = motherOf(s, d);
          addOpinion(d, DOOR_HER, 'You told her your door was always hers');
          if (m) addOpinion(m, DOOR_MOTHER, 'You told her daughter she could always come home');
          addOpinion(g, DOOR_HIM, 'You told his bride she could leave him');
          return fx.join(`You say it low, but not low enough. ${shortName(d)} holds your hand a moment longer than the form allows; ${shortName(g)} pretends he heard nothing`, `${shortName(d)}'s opinion ${sgn(DOOR_HER)}`, m ? `her mother's ${sgn(DOOR_MOTHER)}` : '', `${shortName(g)}'s ${sgn(DOOR_HIM)}`);
        } },
      { label: '"A third of you is your father\'s and a third your mother\'s. Do not fight him."',
        hint: (s, c) => { const g = G(s, c)!; return `His opinion ${sgn(THIRD_HIM)}, ${house(s, g)} ${sgn(THIRD_HOUSE)}, dignitas ${sgn(THIRD_DIG)}; her opinion ${sgn(THIRD_HER)}`; },
        effect: (s, c) => {
          const d = D(s, c)!; const g = G(s, c)!;
          addOpinion(g, THIRD_HIM, 'You told his bride to obey him');
          addRelation(s, g.familyId, THIRD_HOUSE);
          addOpinion(d, THIRD_HER, 'You gave her away like a field');
          return fx.join(`The words of the old wedding song: only a third of her was ever her own, and her parents have given theirs with the dowry. ${shortName(g)}'s kinsmen murmur their approval. ${shortName(d)} goes in without looking back`, `${shortName(g)}'s opinion ${sgn(THIRD_HIM)}`, `${house(s, g)} ${sgn(THIRD_HOUSE)}`, fx.dignitas(s, THIRD_DIG), `${shortName(d)}'s ${sgn(THIRD_HER)}`);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
