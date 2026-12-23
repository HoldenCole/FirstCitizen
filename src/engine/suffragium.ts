// Elections under the emperors. From AD 14 the magistrates were chosen in the Senate, not on the Campus (Tacitus,
// Annals 1.15), and the emperor's own candidates, the candidati Caesaris, went through without canvass or defeat
// (Annals 1.81). The rest still had to be won, senator by senator: Pliny went round the houses and the meeting-places
// for his protégé Sextus Erucius, "anxious and troubled" as he never was for himself (Letters 2.9). Under Trajan the
// Senate tried the secret ballot to stop the shouting (Letters 3.20), and at the next elections found jokes and
// obscenities on the tablets, and on one the names of a candidate's backers in place of his own; the House called down
// Caesar's anger on the writer, who was never found (Letters 4.25). And Trajan made every candidate put a third of his
// fortune into Italian land, so that men who sought Rome's honours would not treat Italy as an inn; the price of land
// near the city went up (Letters 6.19). Registered into EVENTS on import.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ELECTION_MONTH, OFFICES } from '../data/offices';
import { PROPERTY_TYPES } from '../data/world';
import { collegeBarred, eligibility, npcWinChance, projectRace } from './elections';
import { reigningPrinceps } from './court';
import { addBond, bonded } from './bonds';
import { enemyOf, remember } from './rivalState';
import { chance, clamp, pick } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, fmtMoney, log, netWorth, newId, player, propertyValue, estateValue, rankOf, shortName } from './util';

type Ctx = Record<string, unknown>;
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** From AD 14 the Senate elects the magistrates. */
export const senateElects = (s: GameState) => imperialNames(s) && s.year >= 14;
/** Trajan on the throne (not the player, not another man of a changed history). */
const underTrajan = (s: GameState) => reigningPrinceps(s)?.hist === 'trajan_f';
const officeName = (o: string) => (o === 'tribune_plebs' ? 'tribune of the plebs' : OFFICES[o]?.name.toLowerCase() ?? o);

// ——— 1. Canvassing for a friend (Letters 2.9) ———

/** The rungs a younger friend may seek in the Senate's election, highest first (Erucius sought the tribunate). */
const RUNGS = ['praetor', 'aedile', 'tribune_plebs', 'quaestor'];
/** What going round the houses adds to his score: about a week of a candidate's own canvass (6), and up to 4 more
 *  from your own weight (1 per 150 dignitas). */
export const canvassBoost = (s: GameState) => 6 + Math.min(4, Math.floor(player(s).dignitas / 150));
/** A letter to a few friends in the House. */
export const LETTER_BOOST = 3;
export const CANVASS_INFLUENCE = 6;
export const CANVASS_STRESS = 5;
export const LETTER_INFLUENCE = 2;
export const DECLINE_OPINION = -12;
/** What the result brings, by how you backed him. */
export const WIN = { canvass: { opinion: 15, house: 6, dignitas: 2 }, letter: { opinion: 6, house: 3 } };
export const LOSS = { canvass: { stress: 5, dignitas: -2, opinion: 5 }, letter: { stress: 1 } };

/** His chance in the Senate's election with your backing: the election's own maths, with your effort on his score. */
export function friendOdds(s: GameState, p: Person, office: string, how: 'canvass' | 'letter' | 'none'): number {
  return npcWinChance(s, p, office, how === 'canvass' ? canvassBoost(s) : how === 'letter' ? LETTER_BOOST : 0);
}

/** Younger men of other houses, well disposed or bound to you, who could stand this year, with the office each would seek. */
export function canvassFriends(s: GameState): { p: Person; office: string }[] {
  const pc = player(s);
  const out: { p: Person; office: string }[] = [];
  for (const p of Object.values(s.people)) {
    if (!p.alive || p.exiled || p.gender !== 'm' || p.familyId === s.playerFamilyId || p.hist || p.currentOffice || p.id === s.princepsId) continue;
    if (p.birthYear <= pc.birthYear) continue;
    if (!(p.opinion >= 25 || bonded(s, p.id, 'amicitia') || bonded(s, p.id, 'beneficium') || (s.player.friends ?? []).includes(p.id))) continue;
    const office = RUNGS.find((o) => eligibility(s, p, o, s.year).ok && !(o !== 'praetor' && p.offices.some((x) => x.office === o)));
    if (!office) continue;
    // the emperor's own candidate needs no canvass (Annals 1.81)
    if (s.sflags[`commend_${office}`] === p.id && s.flags.commendYear === s.year) continue;
    out.push({ p, office });
  }
  return out;
}

function clearCanvass(s: GameState): void {
  delete s.sflags.suffPid; delete s.sflags.suffOffice; delete s.flags.suffYear; delete s.flags.suffOdds; delete s.flags.suffHow;
}

/** Put the result in the list of men elected (as engine/kinAmbitions.ts does): returns whether he holds a seat. */
function seat(s: GameState, p: Person, office: string, won: boolean): boolean {
  const seats = s.electedNext[office];
  const has = seats.includes(p.id);
  if (won && !has) {
    // he takes the last seat from a man of no history (never from you), if the college rules let him sit with the rest (collegeBarred)
    const i = [...seats].reverse().findIndex((id, k) => id !== s.playerId && !s.people[id]?.hist
      && !collegeBarred(s, office, s.year, p.id, seats.filter((_, j) => j !== seats.length - 1 - k)));
    if (i < 0) return false;
    for (const [o, ids] of Object.entries(s.electedNext)) if (o !== office && ids.includes(p.id)) s.electedNext[o] = ids.filter((id) => id !== p.id);
    seats[seats.length - 1 - i] = p.id;
    return true;
  }
  if (!won && has) {
    // the best of the men who stood and were not chosen takes his place
    const taken = new Set(Object.values(s.electedNext).flat());
    const free = (q: Person | undefined): q is Person => !!q?.alive && !q.exiled && q.gender === 'm' && q.id !== s.playerId && q.id !== p.id && !taken.has(q.id)
      && eligibility(s, q, office, s.year).ok && !collegeBarred(s, office, s.year, q.id, seats.filter((id) => id !== p.id));
    // a thin field (every man who stood already has a seat somewhere) falls back to any senator the rules allow
    const next = projectRace(s, office).map((r) => s.people[r.id]).find(free)
      ?? Object.values(s.people).filter((q) => !q.hist && !s.families[q.familyId]?.isPlayer).sort((a, b) => b.dignitas - a.dignitas).find(free);
    if (!next) return true;
    seats[seats.indexOf(p.id)] = next.id;
    return false;
  }
  return has;
}

/** The month after the Senate's election: did your man get in? (Upkeep of an earlier choice, so it does not wait.) */
function resolveCanvass(s: GameState): void {
  const pid = s.sflags.suffPid;
  const office = s.sflags.suffOffice;
  if (!pid || !office) return;
  if (s.flags.suffYear !== s.year) { clearCanvass(s); return; }
  if (s.month <= ELECTION_MONTH) return;
  const p = s.people[pid];
  const how = s.flags.suffHow === 2 ? 'canvass' : 'letter';
  const odds = s.flags.suffOdds ?? 0;
  clearCanvass(s);
  if (!p?.alive || p.exiled || !s.electedNext?.[office]?.length) return;
  const won = seat(s, p, office, chance(s, odds));
  s.pending.push({ eventId: 'suff_canvass_result', ctx: { pid, office, won: won ? 1 : 0, how } });
}

// ——— 2. The secret ballot defaced (Letters 3.20, 4.25) ———

/** The Senate voted by tablet from about AD 103. */
export const TABELLA_FROM = 103;
export const inquiryOdds = (s: GameState) => fx.checkChance(s, 'oratory', 10);
export const handOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 11);
export const TABELLA = { laughStress: -3, laughDignitas: -1, inquiryStress: 3, inquiryWin: { dignitas: 4, standing: 3 }, inquiryLoss: { dignitas: -2 },
  hand: { opinion: -15, house: -8, hisDignitas: -10, dignitas: 3 }, handFail: { dignitas: -2, stress: 3 } };

// ——— 3. A third of the fortune in Italian land (Letters 6.19) ———

/** Trajan's rule came in about AD 106. */
export const TERTIA_FROM = 106;
/** Every candidate was buying near Rome at once: land sells a fifth above its worth. */
export const PREMIUM = 0.2;
export const LOBBY_INFLUENCE = 8;
export const LOBBY_FAIL = { opinion: -10, dignitas: -3 };
export const WITHDRAW_DIGNITAS = -2;
const RURAL = ['latifundium', 'vineyard', 'olive', 'farm'];
const NEW_CONDITION = 85;
export const landPrice = (type: string) => Math.round(PROPERTY_TYPES[type].cost * (1 + PREMIUM));
/** Your fortune, your Italian land, and what you lack of a third. */
export function tertia(s: GameState): { fortune: number; land: number; short: number } {
  const fortune = netWorth(s);
  const land = s.player.properties.filter((pr) => PROPERTY_TYPES[pr.type]?.rural).reduce((a, pr) => a + estateValue(pr), 0);
  return { fortune, land, short: Math.max(0, Math.ceil(fortune / 3 - land)) };
}
/** The estates that make up the shortfall: the largest first (a latifundium needs equestrian rank), farms to finish. */
export function landPlan(s: GameState): { lots: { type: string; n: number }[]; cost: number; value: number; dignitas: number } {
  let rem = tertia(s).short;
  const lots: { type: string; n: number }[] = [];
  for (const type of RURAL) {
    if (rem <= 0) break;
    const t = PROPERTY_TYPES[type];
    if (t.requiresRank && rankOf(s, player(s)) < t.requiresRank) continue;
    const v = propertyValue(type, NEW_CONDITION);
    const n = type === 'farm' ? Math.ceil(rem / v) : Math.floor(rem / v);
    if (n > 0) { lots.push({ type, n }); rem -= n * v; }
  }
  return {
    lots,
    cost: lots.reduce((a, l) => a + l.n * landPrice(l.type), 0),
    value: lots.reduce((a, l) => a + l.n * propertyValue(l.type, NEW_CONDITION), 0),
    dignitas: lots.reduce((a, l) => a + l.n * PROPERTY_TYPES[l.type].dignitas, 0),
  };
}
const lotsText = (lots: { type: string; n: number }[]) => lots.map((l) => `${l.n} ${PROPERTY_TYPES[l.type].name.toLowerCase()}${l.n > 1 ? 's' : ''}`).join(' and ');
/** The emperor's friends may excuse you: your intrigue, and more if you are a friend of Caesar. */
export function exemptOdds(s: GameState): number {
  const pr = reigningPrinceps(s);
  return clamp(fx.checkChance(s, 'intrigue', 10) + (pr && s.flags.amicus && s.sflags.amicusOf === pr.id ? 0.15 : 0), 0.05, 0.9);
}

// ——— The monthly hook ———

export function suffragiumMonthly(s: GameState): void {
  if (s.gameOver) return;
  resolveCanvass(s);
  const pc = player(s);
  // the emperor is canvassed, he does not canvass; and by the late third century the old offices are gone or in the emperor's gift
  if (s.pending.length || pc.exiled || !senateElects(s) || s.princepsId === s.playerId || s.year > 284) return;
  const c = s.player.candidacy;
  // 3. a candidate under Trajan, short of his third in Italian land
  if (c && c.year === s.year && s.month < ELECTION_MONTH && underTrajan(s) && s.year >= TERTIA_FROM && s.year <= 117
    && s.flags.suffTertiaYear !== s.year && tertia(s).short > 0 && chance(s, 0.35)) {
    s.flags.suffTertiaYear = s.year;
    s.pending.push({ eventId: 'suff_tertia', ctx: { office: c.office } });
    return;
  }
  if (!pc.senator || !s.player.inRome) return;
  // 2. the tablets are counted on the day of the elections (asked the month before, as the calendar has not turned; it happened once: once a game)
  if (s.month === ELECTION_MONTH - 1 && underTrajan(s) && s.year >= TABELLA_FROM && s.year <= 117 && !s.flags.suffTabellaSeen && chance(s, 0.3)) {
    const w = enemyOf(s, (p) => p.id !== s.princepsId) ?? pickSenator(s);
    if (!w) return;
    s.flags.suffTabellaSeen = 1;
    s.pending.push({ eventId: 'suff_tabella', ctx: { aid: w.id } });
    return;
  }
  // 1. in the spring a younger friend asks you to canvass the Senate for him
  if (s.month < ELECTION_MONTH - 3 || s.month >= ELECTION_MONTH || s.sflags.suffPid || c?.year === s.year) return;
  if (s.flags.suffCanvassAt !== undefined && s.stats.monthsPlayed - s.flags.suffCanvassAt < 24) return;
  if (!chance(s, 0.1)) return;
  const fs = canvassFriends(s);
  if (!fs.length) return;
  const f = pick(s, fs);
  s.flags.suffCanvassAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'suff_canvass', ctx: { pid: f.p.id, office: f.office } });
}

function pickSenator(s: GameState): Person | undefined {
  const pool = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.princepsId);
  return pool.length ? pick(s, pool) : undefined;
}

// ——— The scenes ———

const P = (s: GameState, c: Ctx) => s.people[String(c.pid)];
const O = (c: Ctx) => String(c.office);
const A = (s: GameState, c: Ctx) => s.people[String(c.aid)];

const canvassHint = (s: GameState, c: Ctx, how: 'canvass' | 'letter') => {
  const p = P(s, c);
  const now = pct(friendOdds(s, p, O(c), 'none'));
  const odds = pct(friendOdds(s, p, O(c), how));
  if (how === 'canvass') {
    const b = canvassBoost(s);
    return `Influence −${CANVASS_INFLUENCE}, stress +${CANVASS_STRESS}; his score +${b}: his chance ${now} → ${odds}. If he is chosen: he owes you (a bond), his opinion +${WIN.canvass.opinion}, his house +${WIN.canvass.house}, dignitas +${WIN.canvass.dignitas}. If not: his defeat is yours (stress +${LOSS.canvass.stress}, dignitas ${LOSS.canvass.dignitas}), his opinion +${LOSS.canvass.opinion}`;
  }
  return `Influence −${LETTER_INFLUENCE}; his score +${LETTER_BOOST}: his chance ${now} → ${odds}. If he is chosen: his opinion +${WIN.letter.opinion}, his house +${WIN.letter.house}. If not: stress +${LOSS.letter.stress}`;
};

function backHim(s: GameState, c: Ctx, how: 'canvass' | 'letter'): number {
  const odds = friendOdds(s, P(s, c), O(c), how);
  s.sflags.suffPid = String(c.pid); s.sflags.suffOffice = O(c);
  s.flags.suffYear = s.year; s.flags.suffOdds = odds; s.flags.suffHow = how === 'canvass' ? 2 : 1;
  return odds;
}

const EV: Record<string, EventDef> = {
  suff_canvass: {
    id: 'suff_canvass', image: '🗳', title: (s, c) => `${shortName(P(s, c))} Stands`,
    valid: (s, c) => !!P(s, c)?.alive && !P(s, c).exiled && !s.sflags.suffPid,
    text: (s, c) => {
      const p = P(s, c);
      const caesar = reigningPrinceps(s) ? ' Caesar has named his own candidates, who will go through without canvass or defeat; the other places are for the House to give.' : '';
      return `${shortName(p)} of the ${s.families[p.familyId]?.nomen ?? 'other'} house, younger than you and long a friend of yours, stands this year for ${officeName(O(c))}. The people no longer choose: the Senate does, and every senator has a vote and a door that opens at dawn.${caesar} He comes to your morning greeting and asks you to go round the houses for him. Pliny did as much for Sextus Erucius: "I am anxious and troubled," he wrote, "and the worry I never felt for myself I feel for him." He took friends by the hand, begged, canvassed, went round houses and meeting-places, and knew that if his man failed it would be his own defeat.`;
    },
    options: [
      { label: 'Go round the houses for him at the morning greetings.', hint: (s, c) => canvassHint(s, c, 'canvass'),
        blocked: (s) => (s.player.influence < CANVASS_INFLUENCE ? `You need ${CANVASS_INFLUENCE} influence.` : null),
        effect: (s, c) => { const odds = backHim(s, c, 'canvass'); return fx.join(`For a month you are at other men's doors before dawn, his hand in yours (his chance ${pct(odds)})`, fx.influence(s, -CANVASS_INFLUENCE), fx.stress(s, CANVASS_STRESS)); } },
      { label: 'Write a letter for him to a few friends in the House, no more.', hint: (s, c) => canvassHint(s, c, 'letter'),
        blocked: (s) => (s.player.influence < LETTER_INFLUENCE ? `You need ${LETTER_INFLUENCE} influence.` : null),
        effect: (s, c) => { const odds = backHim(s, c, 'letter'); return fx.join(`A few warm lines go out under your seal (his chance ${pct(odds)})`, fx.influence(s, -LETTER_INFLUENCE)); } },
      { label: 'Tell him you cannot.', hint: (s, c) => `His chance stays ${pct(friendOdds(s, P(s, c), O(c), 'none'))}; his opinion ${DECLINE_OPINION}`,
        effect: (s, c) => { addOpinion(P(s, c), DECLINE_OPINION, 'You would not canvass for him'); return `He thanks you for your frankness, and goes on to the next door (his opinion ${DECLINE_OPINION}).`; } },
    ],
  },
  suff_canvass_result: {
    id: 'suff_canvass_result', image: '🗳', title: (s, c) => `${shortName(P(s, c))} ${c.won ? 'Is Chosen' : 'Is Passed Over'}`,
    valid: (s, c) => !!P(s, c),
    text: (s, c) => (c.won
      ? `The consul reads out the names the Senate has chosen, and ${shortName(P(s, c))}'s is among them: he will be ${officeName(O(c))} next year. ${c.how === 'canvass' ? 'Half the senators who voted for him did it because you asked them at their own doors, and he knows it.' : 'Your letter did its part, and he knows it.'}`
      : `The consul reads out the names the Senate has chosen, and ${shortName(P(s, c))}'s is not among them. ${c.how === 'canvass' ? 'You asked every man you know, and they said yes to your face. Rome will say you were refused as well.' : 'Your letter was read, and filed.'}`),
    options: [{
      label: 'So the House has voted.',
      hint: (_s, c) => (c.won
        ? (c.how === 'canvass' ? `He owes you (a bond); his opinion +${WIN.canvass.opinion}, his house +${WIN.canvass.house}, dignitas +${WIN.canvass.dignitas}` : `His opinion +${WIN.letter.opinion}, his house +${WIN.letter.house}`)
        : (c.how === 'canvass' ? `Stress +${LOSS.canvass.stress}, dignitas ${LOSS.canvass.dignitas}; his opinion +${LOSS.canvass.opinion}` : `Stress +${LOSS.letter.stress}`)),
      effect: (s, c) => {
        const p = P(s, c);
        if (c.won) {
          log(s, `${shortName(p)}, for whom you ${c.how === 'canvass' ? 'canvassed' : 'wrote'}, is chosen ${officeName(O(c))} by the Senate.`, 'good');
          if (c.how === 'canvass') {
            addOpinion(p, WIN.canvass.opinion, 'You won him his office in the Senate'); addRelation(s, p.familyId, WIN.canvass.house);
            addBond(s, 'beneficium', p.id, `you canvassed the Senate for him when he stood for ${officeName(O(c))}`);
            return fx.join(`He comes to thank you in his new dignity`, `he owes you`, `his opinion +${WIN.canvass.opinion}, his house +${WIN.canvass.house}`, fx.dignitas(s, WIN.canvass.dignitas));
          }
          addOpinion(p, WIN.letter.opinion, 'Your letter helped him to office'); addRelation(s, p.familyId, WIN.letter.house);
          return `He writes to thank you (his opinion +${WIN.letter.opinion}, his house +${WIN.letter.house}).`;
        }
        if (c.how === 'canvass') {
          addOpinion(p, LOSS.canvass.opinion, 'You canvassed for him, in vain');
          return fx.join(`He embraces you in the Curia's porch: you did all a friend could`, fx.stress(s, LOSS.canvass.stress), fx.dignitas(s, LOSS.canvass.dignitas), `his opinion +${LOSS.canvass.opinion}`);
        }
        return fx.join('He will stand again', fx.stress(s, LOSS.letter.stress));
      },
    }],
  },
  suff_tabella: {
    id: 'suff_tabella', image: '📜', title: () => 'Jokes on the Tablets',
    valid: (s, c) => !!A(s, c),
    text: () => `This year the Senate votes by secret tablet, as it resolved after the last elections, when men shouted, shoved and ran about the House for their candidates. The tellers empty the urn and begin to read, and go red. There are jokes on the tablets, and obscenities; and on one, in place of a candidate's name, the names of the men who canvassed for him. Yours is among them, with a word beside it the presiding consul will not read aloud. "What must a man be like at home," says someone, "who plays the clown at such a moment, in such a place?"`,
    options: [
      { label: 'Laugh it off.', hint: () => `Stress ${TABELLA.laughStress}, dignitas ${TABELLA.laughDignitas} (the word goes round the dinner tables)`,
        effect: (s) => fx.join('You laugh louder than anyone, and the House laughs with you; the word goes round all the same', fx.stress(s, TABELLA.laughStress), fx.dignitas(s, TABELLA.laughDignitas)) },
      { label: 'Rise and demand an inquiry.', hint: (s) => `Stress +${TABELLA.inquiryStress}. Oratory check ${pct(inquiryOdds(s))}: the House rises with you (dignitas +${TABELLA.inquiryWin.dignitas}, standing +${TABELLA.inquiryWin.standing} with the Traditionalists); otherwise you look thin-skinned (dignitas ${TABELLA.inquiryLoss.dignitas})`,
        effect: (s) => {
          const st = fx.stress(s, TABELLA.inquiryStress);
          if (chance(s, inquiryOdds(s))) return fx.join('The House blazes up and calls down Caesar\'s anger on the writer. He is never found; perhaps he was among the angriest', st, fx.dignitas(s, TABELLA.inquiryWin.dignitas), fx.standing(s, 'optimates', TABELLA.inquiryWin.standing));
          return fx.join('A few senators murmur; most look at the ceiling. It is only a joke, they say, and now everyone has heard it twice', st, fx.dignitas(s, TABELLA.inquiryLoss.dignitas));
        } },
      { label: 'Say nothing, and find out whose hand it was.', hint: (s) => `Intrigue check ${pct(handOdds(s))}: you find the hand and let it be known (dignitas +${TABELLA.hand.dignitas}; the writer's dignitas ${TABELLA.hand.hisDignitas}, his opinion ${TABELLA.hand.opinion}, his house ${TABELLA.hand.house}, and they remember it); otherwise you are seen asking the tellers (dignitas ${TABELLA.handFail.dignitas}, stress +${TABELLA.handFail.stress})`,
        effect: (s, c) => {
          const a = A(s, c);
          if (chance(s, handOdds(s))) {
            a.dignitas = Math.max(0, a.dignitas + TABELLA.hand.hisDignitas);
            addOpinion(a, TABELLA.hand.opinion, 'You showed the House he wrote filth on the ballot');
            addRelation(s, a.familyId, TABELLA.hand.house);
            remember(s, a.familyId, `you showed the Senate that ${shortName(a)} scrawled on its ballot`, 'insult');
            return fx.join(`A teller remembers the hand, and a freedman of ${shortName(a)}'s remembers the tablet. You say nothing in the House; you do not need to`, fx.dignitas(s, TABELLA.hand.dignitas), `${shortName(a)}'s dignitas ${TABELLA.hand.hisDignitas}, his opinion ${TABELLA.hand.opinion}, his house ${TABELLA.hand.house}`);
          }
          return fx.join('The tellers will not say, and now they say you asked', fx.dignitas(s, TABELLA.handFail.dignitas), fx.stress(s, TABELLA.handFail.stress));
        } },
    ],
  },
  suff_tertia: {
    id: 'suff_tertia', image: '🌾', title: () => 'A Third in Italian Land',
    valid: (s, c) => s.player.candidacy?.year === s.year && s.player.candidacy.office === O(c) && tertia(s).short > 0,
    text: (s, c) => {
      const t = tertia(s);
      return `Caesar has ruled that every candidate for office must hold a third of his fortune in Italian land: it is unseemly, he says, for men who seek the honours of Rome to treat Rome and Italy not as their country but as an inn on the road. Every candidate is buying at once, and the price of land near the city has gone up. You stand for ${officeName(O(c))}. Your fortune is about ${fmtMoney(t.fortune)} denarii and your land in Italy is worth ${fmtMoney(t.land)} denarii: you lack ${fmtMoney(t.short)} denarii.`;
    },
    options: [
      { label: 'Buy the land.', hint: (s) => { const pl = landPlan(s); return `−${fmtMoney(pl.cost)} denarii for ${lotsText(pl.lots)} (worth ${fmtMoney(pl.value)} denarii: land sells ${Math.round(PREMIUM * 100)}% above its worth this year); dignitas +${pl.dignitas}. Your land is then a third of your fortune`; },
        blocked: (s) => { const pl = landPlan(s); return s.player.money < pl.cost ? `You need ${fmtMoney(pl.cost)} denarii in hand.` : null; },
        effect: (s) => {
          const pl = landPlan(s);
          const m = fx.money(s, -pl.cost);
          for (const l of pl.lots) for (let i = 0; i < l.n; i++) s.player.properties.push({ id: newId(s, 'pr'), type: l.type, name: '', condition: NEW_CONDITION, boughtYear: s.year });
          log(s, `To satisfy Caesar's rule for candidates you buy ${lotsText(pl.lots)} in Italy for ${fmtMoney(pl.cost)} denarii.`, 'info');
          return fx.join(`The deeds are sealed: ${lotsText(pl.lots)}`, m, fx.dignitas(s, pl.dignitas));
        } },
      { label: 'Ask Caesar\'s friends to have you excused.', hint: (s) => `Influence −${LOBBY_INFLUENCE}. ${pct(exemptOdds(s))} you are excused; otherwise Caesar's opinion ${LOBBY_FAIL.opinion}, dignitas ${LOBBY_FAIL.dignitas}, and you must still buy or stand down`,
        blocked: (s) => (s.flags.suffLobbied === s.year ? 'You have asked once this year already.' : s.player.influence < LOBBY_INFLUENCE ? `You need ${LOBBY_INFLUENCE} influence.` : null),
        effect: (s, c) => {
          s.flags.suffLobbied = s.year;
          const inf = fx.influence(s, -LOBBY_INFLUENCE);
          if (chance(s, exemptOdds(s))) return fx.join('A word at dinner on the Palatine, and the matter is not raised again', inf);
          const pr = reigningPrinceps(s);
          if (pr) addOpinion(pr, LOBBY_FAIL.opinion, 'You asked to be excused from his rule for candidates');
          s.pending.push({ eventId: 'suff_tertia', ctx: c });
          return fx.join('Caesar hears of it, and is not pleased: the rule is for everyone', inf, `Caesar's opinion ${LOBBY_FAIL.opinion}`, fx.dignitas(s, LOBBY_FAIL.dignitas));
        } },
      { label: 'Stand down this year.', hint: (_s, c) => `Your candidacy for ${officeName(O(c))} ends (what you spent on it is gone); dignitas ${WITHDRAW_DIGNITAS}`,
        effect: (s, c) => { s.player.candidacy = undefined; return fx.join(`You take off the whitened toga: no ${officeName(O(c))} this year`, fx.dignitas(s, WITHDRAW_DIGNITAS)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
