// The daughter who takes the veil. In the fourth century the daughters of the great Roman houses began to refuse the
// husbands their fathers chose and to vow themselves to Christ. Marcella, of a consular house, widowed after seven
// months, refused the consular Cerealis and kept her vow in her own house on the Aventine, the first noblewoman of Rome
// to take up the monk's life (Jerome, Ep. 127). Ambrose's sister Marcellina received the veil from Bishop Liberius
// in Saint Peter's on Christmas Day, about AD 353 (Ambrose, On Virgins 3.1.1). A noble girl whose parents and kinsmen
// pressed a husband on her ran to the altar and asked them whether they thought a husband could be given to her who had
// Christ (On Virgins 1.11.65-66). Demetrias of the Anicii, whose house had given Rome consul after consul, took the
// veil at Carthage in 413 instead of the wedding being made ready for her; her mother and grandmother rejoiced, and
// Jerome, Pelagius and Augustine wrote to her or of her, letters copied across the Latin world (Jerome, Ep. 130;
// Pelagius, Letter to Demetrias; Augustine, Ep. 150). Melania the Younger and her husband Pinianus sold their estates
// in half the provinces for the poor and the churches; his brother set their slaves near Rome against the sale, the
// city prefect meant to have the Senate confiscate the lot, and only the empress Serena's word with Honorius let the
// sales go on (Life of Melania 10-12, 19; Palladius, Lausiac History 61). Before them Paula gave her fortune away and
// sailed for Bethlehem in 385 (Jerome, Ep. 108), and the elder Melania sold hers and sailed for Egypt (Palladius,
// Lausiac History 46). Agnes, the girl martyr of the Via Nomentana, had said that to wait for another
// suitor was a wrong to her Bridegroom (On Virgins 1.2.9); Jerome wrote Eustochium the letter on virginity that every
// Christian house read (Ep. 22, AD 384), and named Bishop Damasus among those who had written on it in prose and verse.
// The law: Constantine took away the Augustan penalties on the unmarried and the childless (Codex Theodosianus 8.16.1,
// AD 320), so a daughter who never married cost her father no fine, only the alliance her marriage would have made;
// from Jovian, a man who so much as sought a consecrated virgin in marriage faced death (CTh 9.25.2, AD 364). In 370
// Valentinian forbade clergy and monks to take gifts or legacies from the women they visited (CTh 16.2.20), a law
// Jerome said they had earned (Ep. 52.6); and a Roman under twenty-five could ask the praetor to undo a transaction
// that stripped her (restitutio in integrum: Digest 4.4.1).
//
// What it keeps: flags.virgo_<her id> records how her vow went (VEILED with your blessing, AT_HOME as Marcella kept
// hers, GAVE_WAY when forbidden, FLED to the altar against your will); flags.virgoDue_<her id> is the month a blessed
// virgin asks for her portion, dropped once it is settled, or when she dies, marries or leaves the house; flags.virgoAt
// paces the first scene. Every key is hers, not the head's, so none needs clearing at a succession: a sister veiled
// under your father asks you, his heir, for her share, as Melania's kinsmen were asked. This module marries and kills
// no one. A girl wed by another module simply drops out of the arc; a girl forbidden the veil is put on the marriage
// lists through engine/nuptiae.ts's own suitor scene, which does the asking and the wedding.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, age, fmtMoney, fullName, gentes, log, player, playerFamilyMembers, rankOf, sgn, shortName, yearLabel, WED_AGE } from './util';
import { relationLabel } from './family';
import { betrothal, suitorsFor } from './nuptiae';
import { isWard } from './childState';
import { isChristian } from './religionState';
import { christianStatus } from './faithState';
import { pietas } from './religion';
import { favour } from './faith';
import { factionName } from './factionNames';
import { AT_HOME, FLED, GAVE_WAY, VEILED, veiled, vowKey } from './virgoState';

export { AT_HOME, FLED, GAVE_WAY, VEILED, veiled };

type Ctx = Parameters<EventDef['text']>[1];

/** The years of the first scene: the first Roman noblewomen vowed to Christ, to the death of Augustine. */
export const FROM = 340;
export const UNTIL = 430;
/** Her age: old enough to be promised in marriage, young enough to be a girl her house still gives away. */
export const MIN_AGE = WED_AGE;
export const MAX_AGE = 25;
/** The youngest head of the house these scenes come to, for a girl whose father is dead. */
export const HEAD_AGE = 18;
/** A house of standing (engine/util.ts rankOf: a knight's fortune or a seat in the Senate): the houses of Marcella,
 *  Demetrias and Melania, whose daughters had silks to give up and estates to give away. */
export const HOUSE_RANK = 1;
/** Monthly chance, in a month when a girl is of age; a pagan house meets it this much less often. */
export const VOW_CHANCE = 0.006;
export const PAGAN_SHARE = 0.35;
/** Months between two girls' scenes. */
export const COOLDOWN = 48;
/** Months from the veil to the day she asks for her portion. */
export const DUE_MIN = 12;
export const DUE_MAX = 48;
/** Her portion: a tenth of what the house holds. Below MIN_PORTION she waits for the house to have something to give. */
export const PORTION = 0.1;
export const MIN_PORTION = 2000;
/** Under this age the praetor will undo a gift that strips her (Digest 4.4.1): your case is this much better, or worse. */
export const MINOR_AGE = 25;
export const MINOR_EDGE = 0.1;
/** How far the court leans to the Church, by the Christians' standing in law (engine/faithState.ts). */
export const CHURCH_COURT = [0, 0, 0, 0.1, 0.2] as const;
/** engine/nuptiae.ts sends a suitor only to a house with this much (a dowry is owed), and only for a girl this old. */
const NUPT_MONEY = 3000;
const NUPT_AGE = WED_AGE;

// how her vow went (flags.virgo_<her id>)

// what each choice does, named once so that the hints and the effects cannot drift apart
export const BLESS = { her: 25, pietas: 4, favour: 10, trad: -3 } as const;
export const LETTER = { dignitas: 8, prestige: 3 } as const;
export const FORBID = { her: -20, stress: 6 } as const;
export const FLIGHT = { her: -10, dignitas: -4, favour: -8 } as const;
export const HOME = { her: 10, pietas: 2, favour: 4 } as const;
export const GIVE = { popularity: 4, pietas: 5, favour: 12, her: 20 } as const;
export const SUE = { her: -30, favour: -10, trad: 3, stress: 5, lostDignitas: -3 } as const;
export const HALF = { popularity: 2, pietas: 2, favour: 5, her: 5 } as const;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const now = (s: GameState) => s.stats.monthsPlayed;
const round100 = (x: number) => Math.round(x / 100) * 100;
const DUE = 'virgoDue_';
const dueKey = (id: string) => `${DUE}${id}`;
const D = (s: GameState, c: Ctx): Person | undefined => (c.d ? s.people[String(c.d)] : undefined);
const Trad = (s: GameState) => factionName(s, 'optimates');
const her = (s: GameState, c: Ctx) => { const d = D(s, c); return d ? shortName(d) : 'She'; };

/** A house of the faith: baptised, or a hearer under instruction. */
const christianHouse = (s: GameState) => isChristian(s) || !!s.flags.catechumen;
/** You are a bishop yourself (engine/christianEmpire.ts ranks: 4 a bishop, 5 the bishop of Rome). */
const bishop = (s: GameState) => (isChristian(s) ? s.flags.churchRank ?? 0 : 0);

/** The house is yours to rule: your father is dead (or of another house), and you are no boy under a guardian. */
function headOfHouse(s: GameState): boolean {
  const pc = player(s);
  const f = pc.fatherId ? s.people[pc.fatherId] : undefined;
  return !(f?.alive && f.familyId === s.playerFamilyId) && !isWard(s) && age(s, pc) >= HEAD_AGE;
}
/** She is yours to give in marriage: your daughter, or a girl of your house whose father is dead. */
function inCharge(s: GameState, p: Person): boolean {
  if (p.fatherId === s.playerId) return true;
  const f = p.fatherId ? s.people[p.fatherId] : undefined;
  return !f?.alive && headOfHouse(s);
}
/** Free to vow herself: alive, of your house, never married, not promised (engine/nuptiae.ts), not a Vestal. */
const free = (s: GameState, p: Person) => p.alive && p.gender === 'f' && p.familyId === s.playerFamilyId && p.id !== s.playerId && !p.spouseId && !p.betrothedTo && p.vestal === undefined && !p.exiled;

/** Girls who could come to you with the vow: free, in your charge, of an age to marry, and never asked before. */
export function candidates(s: GameState): Person[] {
  return playerFamilyMembers(s).filter((p) => free(s, p) && inCharge(s, p) && s.flags[vowKey(p.id)] === undefined && age(s, p) >= MIN_AGE && age(s, p) <= MAX_AGE);
}
/** She has vowed herself to Christ and will not marry: veiled with your blessing, at the altar against your will, or
 *  keeping the vow at home. (For any marriage scene that wants to leave her be.) */

/** A great churchman writes to her: likelier the greater your house, and a little for a Christian one. */
export const letterOdds = (s: GameState) => clamp(0.15 + (s.families[s.playerFamilyId]?.prestige ?? 0) / 300 + (christianHouse(s) ? 0.05 : 0), 0.15, 0.5);
/** Forbidden, she runs to the bishop: likelier the less she thinks of you. */
export const fleeOdds = (_s: GameState, d: Person | undefined) => clamp(0.35 - (d?.opinion ?? 0) / 250, 0.15, 0.65);
/** Your case before the city prefect: your oratory, helped while she is under twenty-five, hindered by a court that leans to the Church. */
export const contestOdds = (s: GameState, d: Person | undefined) =>
  clamp(fx.checkChance(s, 'oratory', 10) + (d && age(s, d) < MINOR_AGE ? MINOR_EDGE : -MINOR_EDGE) - CHURCH_COURT[christianStatus(s)], 0.05, 0.85);
/** Her portion: a tenth of the house's money, in round hundreds (never more than the house holds); and half of it. */
export const portionOf = (s: GameState) => round100(Math.max(0, s.player.money) * PORTION);
export const halfOf = (s: GameState) => round100(portionOf(s) / 2);

/** The bishop of Rome in a given year, Julius to Celestine. */
export function popeOf(y: number): string {
  return y < 352 ? 'Julius' : y < 366 ? 'Liberius' : y < 384 ? 'Damasus' : y < 399 ? 'Siricius' : y < 401 ? 'Anastasius' : y < 417 ? 'Innocent' : y < 418 ? 'Zosimus' : y < 422 ? 'Boniface' : 'Celestine';
}
/** The churchman of the day whose letters to noble virgins were read everywhere. */
export function churchmanOf(y: number): string {
  return y < 366 ? 'Athanasius of Alexandria' : y < 377 ? 'Damasus, bishop of Rome' : y < 382 ? 'Ambrose, bishop of Milan' : y < 420 ? 'the priest Jerome' : 'Augustine, bishop of Hippo';
}
/** The churchman as the subject of a verb: "Ambrose, bishop of Milan, writes", the title closed off by a comma. */
export const churchmanSubject = (y: number) => { const by = churchmanOf(y); return by.includes(', ') ? `${by},` : by; };
/** Whose example she follows. */
function precedent(y: number): string {
  if (y < 353) return 'like Agnes, the girl martyr of the Via Nomentana, who would wait for no bridegroom but Christ';
  if (y < 374) return 'as the prefect\'s daughter Marcellina took it from Bishop Liberius at Christmas in Saint Peter\'s';
  if (y < 385) return 'as Marcellina took it from Liberius in Saint Peter\'s, and as her brother Ambrose, bishop of Milan, urges every girl in Italy to do';
  if (y < 413) return 'as Paula\'s daughter Eustochium vowed herself, and Jerome\'s letter to her on keeping her virginity is read in every Christian house';
  return 'as Demetrias of the Anicii took it at Carthage instead of a wedding, and half the world wrote her letters';
}
/** Marcella, who kept her vow in her own house. */
function marcella(y: number): string {
  return y < 360 ? '' : y < 410 ? ', as the widow Marcella keeps hers in her house on the Aventine' : ', as Marcella kept hers on the Aventine until the Goths came';
}
/** The great givers before her. */
function giftPrecedent(y: number): string {
  if (y >= 410) return 'as Melania and Pinianus sold their estates in half the provinces of the Empire';
  if (y >= 404) return 'as Melania and Pinianus are selling their estates in half the provinces of the Empire';
  if (y >= 386) return 'as Paula gave hers away before she sailed for Bethlehem';
  if (y >= 372) return 'as the elder Melania sold hers and sailed for Egypt';
  return 'as the Gospel bids the rich young man';
}
/** The man of the house who blesses or forbids her: her father, brother, grandfather or uncle. */
function headWord(s: GameState, d: Person): string {
  const r = relationLabel(s, d);
  return r === 'daughter' ? 'father' : r === 'sister' ? 'brother' : r === 'granddaughter' ? 'grandfather' : r === 'niece' ? 'uncle' : 'kinsman';
}
const motherOf = (s: GameState, d: Person): Person | undefined => { const m = d.motherId ? s.people[d.motherId] : undefined; return m?.alive ? m : undefined; };
const lawWords = (s: GameState) => `There is no fine to fear: Constantine took away the old penalties on the unmarried, so a girl who never marries costs her house nothing in law${s.year >= 364 ? ', and since Jovian a man who so much as asks a vowed virgin to marry him risks his head' : ''}. What her vow costs is the alliance her marriage would have made, and, if the clergy have their way, her dowry.`;
function portionWords(s: GameState, d: Person): string {
  if (d.fatherId === s.playerId) return 'the dowry you would have given with her and the share of your estate she would one day inherit';
  return relationLabel(s, d) === 'sister' ? 'her share of your father\'s estate' : 'her share of the family\'s estate';
}
/** What the old senators say of the courts, in sentences of its own. */
function courtWords(s: GameState, d: Person): string {
  const a = age(s, d), young = a < MINOR_AGE;
  const minor = young ? `She is ${a}, and the praetor can undo a gift that strips a minor of her fortune` : `But she is ${a}, past the age at which the praetor saves the young from their own gifts`;
  const court = christianStatus(s) >= 3 ? `; ${young ? 'but' : 'and'} the emperor\'s court leans to the Church` : '';
  const law = s.year >= 370 ? ' Valentinian\'s law forbids the clergy to take gifts from the women they visit (Jerome says they earned it), but a gift to the poor and the churches is another matter.' : '';
  return `${minor}${court}.${law}`;
}

/** Who comes to ask for her, as engine/nuptiae.ts has it: the young man's father, or the head of his house. */
function askerFor(s: GameState, g: Person): Person | undefined {
  const f = g.fatherId ? s.people[g.fatherId] : undefined;
  if (f?.alive && f.familyId === g.familyId && !f.exiled) return f;
  const hid = s.families[g.familyId]?.headId;
  const h = hid && hid !== g.id ? s.people[hid] : undefined;
  return h?.alive && !h.exiled ? h : undefined;
}
/** A suitor can be sent for her through engine/nuptiae.ts: your own daughter, of its age, a dowry in the strongbox,
 *  and no other match under way. */
const suitorOpen = (s: GameState, d: Person | undefined) => !!d && d.fatherId === s.playerId && age(s, d) >= NUPT_AGE && s.player.money >= NUPT_MONEY && !betrothal(s);
/** Forbidden the veil, a daughter of yours goes on the marriage lists at once: a suitor is sent for through
 *  engine/nuptiae.ts's own scene, if a house would have her. Returns his house. */
function sendForSuitor(s: GameState, d: Person): string | undefined {
  if (!suitorOpen(s, d)) return undefined;
  const gs = suitorsFor(s, d);
  if (!gs.length) return undefined;
  const g = pick(s, gs);
  s.pending.push({ eventId: 'nuptiae_petitio', ctx: { d: d.id, g: g.id, by: askerFor(s, g)?.id ?? '' } });
  return `the ${gentes(s.families[g.familyId]?.nomen ?? g.nomen)}`;
}

export function virgoSacraMonthly(s: GameState): void {
  if (s.gameOver) return;
  // a vow whose girl has died, married or left the house drops out of the arc
  for (const k of Object.keys(s.flags)) {
    if (!k.startsWith(DUE)) continue;
    const d = s.people[k.slice(DUE.length)];
    if (!d || !free(s, d) || s.flags[vowKey(d.id)] !== VEILED) delete s.flags[k];
  }
  if (s.pending.length || player(s).exiled || !s.player.inRome || isWard(s)) return;
  // a year to four after the veil, a blessed virgin asks for her portion, if the house has anything to give
  const due = playerFamilyMembers(s).find((p) => s.flags[dueKey(p.id)] !== undefined && now(s) >= s.flags[dueKey(p.id)]);
  if (due && portionOf(s) >= MIN_PORTION) { s.pending.push({ eventId: 'virgo_dowry', ctx: { d: due.id } }); return; }
  if (s.year < FROM || s.year > UNTIL || christianStatus(s) < 2 || rankOf(s, player(s)) < HOUSE_RANK) return;
  if (s.flags.virgoAt !== undefined && now(s) - s.flags.virgoAt < COOLDOWN) return;
  const ds = candidates(s);
  if (!ds.length || !chance(s, VOW_CHANCE * (christianHouse(s) ? 1 : PAGAN_SHARE))) return;
  const d = pick(s, ds);
  s.flags.virgoAt = now(s);
  s.pending.push({ eventId: 'virgo_vow', ctx: { d: d.id } });
}

const EV: Record<string, EventDef> = {
  virgo_vow: {
    id: 'virgo_vow', image: '🕊', title: (s, c) => `${her(s, c)} Will Not Marry`,
    valid: (s, c) => { const d = D(s, c); return !!d && free(s, d) && inCharge(s, d) && s.flags[vowKey(d.id)] === undefined; },
    text: (s, c) => {
      const d = D(s, c);
      if (!d) return '';
      const who = `${shortName(d)}, your ${relationLabel(s, d)}, who is ${age(s, d)}`;
      const company = motherOf(s, d) ? 'her mother' : 'her old nurse';
      if (christianHouse(s)) return `${who}, asks to speak to you alone, and says it standing, without looking at the floor: she will not marry. She means to take the veil of a virgin vowed to Christ, ${precedent(s.year)}. For months she has eaten nothing before evening, worn coarse wool under her silk, and sung the psalms at night with ${company}. "I have a Bridegroom already," she says. "Do not ask me to take another."\n\n${lawWords(s)}`;
      return `You do not understand it, and she does not expect you to. ${who}, has been going to the Christians' basilica with ${company} for a year, and today she tells you that she will never marry. She is promised already, she says, to Christ, and means to take the veil of their virgins from the bishop's hands, ${precedent(s.year)}. She wants no wedding, no silks, no son of a consular house: she wants to fast, to sing their psalms, and to give her dowry to beggars.\n\nYour father would have locked her in her room until the wedding torches came. ${lawWords(s)}`;
    },
    options: [
      { label: 'Give her your blessing.',
        hint: (s) => `She takes the veil and will never marry: no alliance through her. Her opinion ${sgn(BLESS.her)}, pietas ${sgn(BLESS.pietas)}, the Christians' regard ${sgn(BLESS.favour)}, standing with the ${Trad(s)} ${sgn(BLESS.trad)} (the old houses think it madness). ${pct(letterOdds(s))} ${churchmanSubject(s.year)} writes to her, and the letter makes your house famous: dignitas ${sgn(LETTER.dignitas)}, family prestige ${sgn(LETTER.prestige)}. A year to four years on, she will ask for her portion`,
        effect: (s, c) => {
          const d = D(s, c)!;
          s.flags[vowKey(d.id)] = VEILED;
          s.flags[dueKey(d.id)] = now(s) + randInt(s, DUE_MIN, DUE_MAX);
          addOpinion(d, BLESS.her, 'You blessed her vow');
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(d)} took the veil of a virgin vowed to Christ, with her ${headWord(s, d)}'s blessing.`);
          log(s, `${fullName(d)} takes the veil of a virgin vowed to Christ.`, 'family');
          const r = bishop(s);
          const giver = r >= 5 ? 'in Saint Peter\'s, you lay the dark veil on her head yourself' : r === 4 ? 'in your own church, you lay the dark veil on her head yourself' : `in Saint Peter's, ${popeOf(s.year)}, bishop of Rome, lays the dark veil on her head`;
          const after = christianHouse(s) ? 'and that same day she gives her pearls to the poor' : 'and you stand at the back among the Christians, a pagan in a church, not knowing where to look';
          const parts = [`At Easter, ${giver} before the whole congregation, ${after}. She will never marry`,
            `${shortName(d)}'s opinion ${sgn(BLESS.her)}`, pietas(s, BLESS.pietas), favour(s, BLESS.favour), fx.standing(s, 'optimates', BLESS.trad)];
          if (chance(s, letterOdds(s))) {
            const by = churchmanOf(s.year);
            s.families[s.playerFamilyId].prestige += LETTER.prestige;
            const who = churchmanSubject(s.year);
            s.player.houseHistory.push(`${yearLabel(s.year)}: ${who.charAt(0).toUpperCase() + who.slice(1)} wrote to ${fullName(d)} on her virginity, and the letter was copied across the Latin world.`);
            parts.push(`Before the year is out a letter comes for her from ${by}: pages on virginity addressed to her by name, copied in every Christian house from Rome to Antioch`, fx.dignitas(s, LETTER.dignitas), `Family prestige ${sgn(LETTER.prestige)}`);
          }
          return fx.join(...parts);
        } },
      { label: 'Forbid it, and find her a husband.',
        hint: (s, c) => { const d = D(s, c); return `Her opinion ${sgn(FORBID.her)}, stress ${sgn(FORBID.stress)}. ${pct(fleeOdds(s, d))} she runs to the bishop and takes the veil at the altar anyway: her opinion ${sgn(FLIGHT.her)} more, dignitas ${sgn(FLIGHT.dignitas)}, the Christians' regard ${sgn(FLIGHT.favour)}. Otherwise she gives way and stays on the marriage lists${suitorOpen(s, d) ? ', and a house with a son is sent for at once, if one would have her' : ''}`; },
        effect: (s, c) => {
          const d = D(s, c)!;
          const odds = fleeOdds(s, d);
          addOpinion(d, FORBID.her, 'You forbade her the veil');
          const st = fx.stress(s, FORBID.stress);
          if (chance(s, odds)) {
            s.flags[vowKey(d.id)] = FLED;
            addOpinion(d, FLIGHT.her, 'You tried to keep her from the altar');
            s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(d)} fled to the altar and took the veil against her ${headWord(s, d)}'s will.`);
            log(s, `${fullName(d)} runs to the altar and takes the veil against your will.`, 'family');
            const veil = bishop(s) >= 4 ? 'Your own clergy will not give her up, and a neighbouring bishop gives her the veil' : 'The bishop gives her the veil';
            return fx.join(`Three days later she is gone. She has run to the basilica and holds the altar with both hands, and when your kinsmen come for her she asks them whether they think a husband can be given to a girl who has Christ. ${veil}, and the whole city hears how you tried to stop it`,
              `${shortName(d)}'s opinion ${sgn(FORBID.her + FLIGHT.her)}`, st, fx.dignitas(s, FLIGHT.dignitas), favour(s, FLIGHT.favour));
          }
          s.flags[vowKey(d.id)] = GAVE_WAY;
          const house = sendForSuitor(s, d);
          return fx.join(`${shortName(d)} says nothing more. She goes back to her room, and the house is very quiet for a month`, `${shortName(d)}'s opinion ${sgn(FORBID.her)}`, st,
            house ? `Word goes round the right houses that she is to be married, and ${house} send to ask for her` : 'No house has come asking yet: she stays on the marriage lists');
        } },
      { label: 'Let her keep the vow at home, and keep her dowry in the house.',
        hint: () => `She keeps her vow under your roof and will not marry; her dowry stays in your strongbox, and she will ask for no portion. Her opinion ${sgn(HOME.her)}, pietas ${sgn(HOME.pietas)}, the Christians' regard ${sgn(HOME.favour)}`,
        effect: (s, c) => {
          const d = D(s, c)!;
          s.flags[vowKey(d.id)] = AT_HOME;
          addOpinion(d, HOME.her, 'You let her keep her vow at home');
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(d)} vowed herself to Christ, and kept her vow in her ${headWord(s, d)}'s house.`);
          return fx.join(`She will keep her vow under your roof${marcella(s.year)}: a dark dress, the psalter, a room made into a cell, and no husband. Her dowry stays in your strongbox`,
            `${shortName(d)}'s opinion ${sgn(HOME.her)}`, pietas(s, HOME.pietas), favour(s, HOME.favour));
        } },
    ],
  },
  virgo_dowry: {
    id: 'virgo_dowry', image: '💰', title: (s, c) => { const d = D(s, c); return d ? `${shortName(d)}'s Portion` : 'Her Portion'; },
    valid: (s, c) => { const d = D(s, c); return !!d && free(s, d) && s.flags[vowKey(d.id)] === VEILED && s.flags[dueKey(d.id)] !== undefined && portionOf(s) >= MIN_PORTION; },
    text: (s, c) => {
      const d = D(s, c);
      if (!d) return '';
      return `${shortName(d)}, your ${relationLabel(s, d)}, has worn the veil long enough for the city to stop talking about it. She has sold her silks and her pearls already, and the beggars at the church doors know her face. Now she comes to you with a priest and a notary. Her portion, ${portionWords(s, d)}, ${fmtMoney(portionOf(s))} denarii, she wants given to the poor and the churches now, while she lives, ${giftPrecedent(s.year)}.\n\nYour kinsmen are appalled, and say so at dinner. The old senators talk of the courts. ${courtWords(s, d)}`;
    },
    options: [
      { label: 'Let her give it.',
        hint: (s) => `−${fmtMoney(portionOf(s))} denarii; popularity ${sgn(GIVE.popularity)}, pietas ${sgn(GIVE.pietas)}, the Christians' regard ${sgn(GIVE.favour)}; her opinion ${sgn(GIVE.her)}`,
        effect: (s, c) => {
          const d = D(s, c)!;
          const x = portionOf(s);
          delete s.flags[dueKey(d.id)];
          addOpinion(d, GIVE.her, 'You let her give her portion to the poor');
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(d)}, a virgin vowed to Christ, gave her portion of ${fmtMoney(x)} denarii to the poor and the churches.`);
          return fx.join('The notary reads the deed in the atrium, and she signs it with a steady hand. The deacons carry it off for the poor, the prisoners and the churches, and the beggars on the steps of the basilica bless your name',
            fx.money(s, -x), fx.popularity(s, GIVE.popularity), pietas(s, GIVE.pietas), favour(s, GIVE.favour), `${shortName(d)}'s opinion ${sgn(GIVE.her)}`);
        } },
      { label: 'Contest it in court.',
        hint: (s, c) => {
          const d = D(s, c);
          const lean = CHURCH_COURT[christianStatus(s)];
          const why = `${d && age(s, d) < MINOR_AGE ? `+${pct(MINOR_EDGE)} while she is under ${MINOR_AGE}` : `−${pct(MINOR_EDGE)}, as she is past ${MINOR_AGE}`}${lean ? `, −${pct(lean)} for a court that leans to the Church` : ''}`;
          return `Oratory, ${why}: ${pct(contestOdds(s, d))} the prefect's court undoes the gift and the money stays in the house; otherwise the gift stands (−${fmtMoney(portionOf(s))} denarii) and Rome watched you lose (dignitas ${sgn(SUE.lostDignitas)}). Either way her opinion ${sgn(SUE.her)}, the Christians' regard ${sgn(SUE.favour)}, standing with the ${Trad(s)} ${sgn(SUE.trad)}, stress ${sgn(SUE.stress)}`;
        },
        effect: (s, c) => {
          const d = D(s, c)!;
          const x = portionOf(s);
          const odds = contestOdds(s, d);
          const minor = age(s, d) < MINOR_AGE;
          delete s.flags[dueKey(d.id)];
          addOpinion(d, SUE.her, 'You took her to court over her portion');
          const both = [`${shortName(d)}'s opinion ${sgn(SUE.her)}`, favour(s, SUE.favour), fx.standing(s, 'optimates', SUE.trad), fx.stress(s, SUE.stress)];
          if (chance(s, odds)) {
            return fx.join(`Your kinsmen sit behind you on the benches and the old houses nod along: the prefect ${minor ? `rules that a girl of ${age(s, d)} cannot strip her family of its fortune` : 'finds a flaw in the notary\'s deed'}, and the gift is undone. The money stays in the house`, ...both);
          }
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(d)}, a virgin vowed to Christ, won her portion of ${fmtMoney(x)} denarii for the poor and the churches against her own house in the prefect's court.`);
          return fx.join('The bishop\'s advocate speaks of Christ\'s poor, and the prefect has had a letter from the palace. The gift stands, and the money goes', fx.money(s, -x), fx.dignitas(s, SUE.lostDignitas), ...both);
        } },
      { label: 'Offer half, and keep the rest for the house.',
        hint: (s) => `−${fmtMoney(halfOf(s))} denarii; popularity ${sgn(HALF.popularity)}, pietas ${sgn(HALF.pietas)}, the Christians' regard ${sgn(HALF.favour)}; her opinion ${sgn(HALF.her)}`,
        effect: (s, c) => {
          const d = D(s, c)!;
          const x = halfOf(s);
          delete s.flags[dueKey(d.id)];
          addOpinion(d, HALF.her, 'You gave half her portion to the poor');
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(d)}, a virgin vowed to Christ, gave half her portion, ${fmtMoney(x)} denarii, to the poor and the churches.`);
          return fx.join('You settle it at the table with the notary waiting: half to the poor and the churches, half kept for the house. She thanks you, and you can see that she thinks it too little',
            fx.money(s, -x), fx.popularity(s, HALF.popularity), pietas(s, HALF.pietas), favour(s, HALF.favour), `${shortName(d)}'s opinion ${sgn(HALF.her)}`);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
