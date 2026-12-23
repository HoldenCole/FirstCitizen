// Hortensia's speech, 42 BC. To pay for the war against Brutus and Cassius the triumvirs posted an edict: the 1,400
// richest women of Rome were to value their property and give whatever part of it the triumvirs required, with fines
// for anything hidden and rewards for informers, slave or free. The women went first to the triumvirs' womenfolk:
// Octavia, the young Caesar's sister, and Julia, Antony's mother, received them; Fulvia, Antony's wife, turned them
// from her door. Then they made their way to the triumvirs' tribunal in the Forum, and Hortensia, daughter of the
// orator Q. Hortensius, spoke for them: they had lost fathers, sons, husbands and brothers already; why should women
// pay taxes, who had no share in the honours, the commands or the government the men fought each other for? The
// triumvirs had the lictors drive them off until the crowd cried out, and put the matter off to the next day; then they
// cut the list to 400 women, and ordered every man worth more than 100,000 denarii (Appian's drachmae), citizen or
// stranger, freedman or priest, to lend them a fiftieth of his property at interest and give a year's income to the
// war (Appian, Civil Wars 4.32-34; Valerius Maximus 8.3.3, who says she won the remission of the greater part of the
// sum; Quintilian 1.1.6, who says her speech was still read in his day).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef, type Opening, openingText, rollOpening } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, age, log, netWorth, player, sgn, shortName, WED_AGE } from './util';
import { factionName, imperialNames } from './factionNames';
import { idesCame } from './timeline';
import { PROPERTY_TYPES } from '../data/world';

type C = Record<string, string | number>;

/** The edict's mark, for her and then for the men: a fortune of 100,000 denarii. */
export const MARK = 100_000;
const r500 = (x: number) => Math.round(x / 500) * 500;
const r100 = (x: number) => Math.round(x / 100) * 100;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const money = (n: number) => n.toLocaleString('en-US');

/** Her share as the triumvirs assess it: a twenty-fifth of the house's worth, never under 5,000 denarii. */
export const herShare = (s: GameState) => Math.max(5_000, r500(netWorth(s) * 0.04));
/** The chance her name comes off the list when it is cut (a thousand of the fourteen hundred came off it). */
export const STRUCK_ODDS = 0.7;
/** Her property hidden with a friend: the chance it stays hidden from the informers (an intrigue check). */
export const hideOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 5);
/** The men's levy (Appian 4.34): a fiftieth of his property lent at interest, and a year's income given. */
export const levyLoan = (s: GameState) => r100(netWorth(s) / 50);
export const levyIncome = (s: GameState) => r100(s.player.properties.reduce((a, pr) => a + (PROPERTY_TYPES[pr.type]?.income ?? 0) * (pr.condition / 100), 0) * 12);
export const levy = (s: GameState) => levyLoan(s) + levyIncome(s);
/** Declaring less than he is worth: the chance the informers miss it (a harder intrigue check). */
export const declareOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 8);

const FORUM_POP = 4, FORUM_REGARD = 5, FORUM_TRI = -6;
const FORBID_REGARD = -10, FORBID_TRI = 3;
const HIDE_STRESS = 3, CAUGHT_DIGNITAS = -4, CAUGHT_TRI = -4;

/** The woman of the house whose name is on the list: his wife, else his widowed mother, else a grown daughter at home. */
export function listedWoman(s: GameState): { p: Person; who: 'wife' | 'mother' | 'daughter' } | undefined {
  const pc = player(s);
  const widowed = (p: Person) => { const h = p.spouseId ? s.people[p.spouseId] : undefined; return !h || !h.alive; };
  const w = pc.spouseId ? s.people[pc.spouseId] : undefined;
  if (w?.alive && w.gender === 'f') return { p: w, who: 'wife' };
  const m = pc.motherId ? s.people[pc.motherId] : undefined;
  if (m?.alive && m.gender === 'f' && widowed(m)) return { p: m, who: 'mother' };
  const d = pc.childrenIds.map((id) => s.people[id]).find((x) => x?.alive && x.gender === 'f' && x.familyId === s.playerFamilyId && age(s, x) >= WED_AGE && widowed(x));
  return d ? { p: d, who: 'daughter' } : undefined;
}

/** The triumvirs who are men of this game (Lepidus has no entry yet, but would count if he gains one). */
const TRIUMVIRS: [string, string][] = [['antony', 'Antony'], ['octavian', 'the young Caesar'], ['lepidus', 'Lepidus']];
export function triumvirs(s: GameState): [Person, string][] {
  const out: [Person, string][] = [];
  for (const [key, name] of TRIUMVIRS) {
    const p = Object.values(s.people).find((x) => x.alive && !x.exiled && x.hist === key && x.familyId !== s.playerFamilyId);
    if (p) out.push([p, name]);
  }
  return out;
}
/** Without a triumvir in the game, their party's standing moves instead, by half. */
const half = (d: number) => Math.round(d / 2);
const triHint = (s: GameState, d: number): string => {
  const t = triumvirs(s);
  if (!t.length) return `standing with the ${factionName(s, 'populares')}, the triumvirs' party, ${sgn(half(d))}`;
  return `${t.map(([, n]) => n).join(' and ')}: opinion of you ${sgn(d)}${t.length > 1 ? ' each' : ''}`;
};
function triOpinion(s: GameState, d: number, why: string): string {
  const t = triumvirs(s);
  if (!t.length) return fx.standing(s, 'populares', half(d));
  for (const [p] of t) addOpinion(p, d, why);
  return t.map(([, n]) => `${n}'s opinion of you ${sgn(d)}`).join(', ');
}

const nm = (c: C) => String(c.name ?? 'she');
const tie = (c: C) => String(c.who ?? 'wife');
const theWoman = (c: C) => `your ${tie(c)} ${nm(c)}`;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** a woman of the Hortensii shares the speaker's name: the text keeps the two apart */
const sameName = (c: C) => /^Hortensia\b/.test(nm(c));
function regard(s: GameState, c: C, d: number, why: string): string {
  const w = s.people[String(c.wid)];
  if (!w?.alive) return '';
  addOpinion(w, d, why);
  return `${nm(c)}'s regard for you ${sgn(d)}`;
}

/** The next day: the list is cut, and the men pay. A scene if he is still over the mark, else a line in the log. */
function nextDay(s: GameState): void {
  if (netWorth(s) >= MARK) { s.pending.push({ eventId: 'hortensia_levy', ctx: {} }); return; }
  log(s, `The day after Hortensia spoke, the triumvirs cut the list to four hundred women and laid a levy on every man worth more than ${money(MARK)} denarii instead. After what your house has paid, you are under the mark.`);
}

export function hortensiaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled) return;
  if (s.flags.hortensiaAt !== undefined) return;
  const when = s.year === -42 || (s.year === -41 && s.month <= 2); // the first months of 41 if 42 had no room for it
  if (!when || age(s, pc) < 16 || imperialNames(s) || s.princepsId === s.playerId || s.sflags.dictator === s.playerId) return;
  if (!idesCame(s)) return; // Caesar alive, or beaten in his war: no triumvirs, no edict
  if (s.flags.trv_philippi !== undefined) return; // the war the edict was to pay for is won (engine/triumviri.ts)
  if (netWorth(s) < MARK) return;
  const her = listedWoman(s);
  if (!her || !chance(s, s.year === -42 ? 0.2 : 0.5)) return;
  s.flags.hortensiaAt = s.stats.monthsPlayed;
  const ctx: C = { wid: her.p.id, who: her.who, name: shortName(her.p) };
  ctx.o = rollOpening(s, 'hortensia', OPENINGS, ctx);
  s.pending.push({ eventId: 'hortensia_list', ctx });
}

const EDICT = 'the fourteen hundred richest women of Rome are to value their property and give whatever part of it the triumvirs require, to pay for the war against Brutus and Cassius';
const OPENINGS: Opening[] = [
  { ok: (s) => s.player.inRome, text: (_s, c) => `${cap(theWoman(c))} comes to you with a copy of an edict posted in the Forum this morning: ${EDICT}. Anything hidden will be fined, and informers, slave or free, rewarded. Her name is on the list.` },
  { ok: (s) => s.player.inRome, text: (_s, c) => `The clients at the morning greeting talk of nothing else. The triumvirs have posted an edict: ${EDICT}. When the atrium is empty, ${theWoman(c)} shows you a copy of the list. Her name is on it.` },
  { ok: (s) => !s.player.inRome, text: (_s, c) => `A letter from Rome, in the hand of ${theWoman(c)}. The triumvirs have posted an edict: ${EDICT}, with fines for anything hidden and rewards for informers. Her name is on the list.` },
];

const FORUM_DAY = 'She goes with the others. Octavia and Antony\'s mother Julia receive them kindly; Fulvia has them turned from her door. So they push on to the triumvirs\' tribunal in the Forum, the people and the guards parting to let them through, and Hortensia, the orator\'s daughter, speaks for them all: they have lost fathers, sons, husbands and brothers already, so why should women pay for a war when they have no share in the honours, the commands or the government the men are fighting over? The triumvirs order the lictors to drive them off, the crowd cries out, the lictors stop, and the matter is put off to the next day';

const EV: Record<string, EventDef> = {
  hortensia_list: {
    id: 'hortensia_list', image: '📜', title: () => 'Fourteen Hundred Women',
    valid: (s, c) => !!s.people[String(c.wid)]?.alive,
    text: (s, c) => `${openingText(OPENINGS, s, c)} The women of the list mean to go first to the triumvirs' womenfolk, to Octavia, the young Caesar's sister, to Antony's mother Julia and to his wife Fulvia, and ask them to plead for them; and if that fails, to the Forum itself, where ${sameName(c) ? 'her namesake ' : ''}Hortensia, daughter of the orator Hortensius, will speak for them. ${sameName(c) ? 'She' : cap(nm(c))} asks what she should do.`,
    options: [
      { label: 'Let her go with the women, to Octavia, to Fulvia, and to the Forum.',
        hint: (s, c) => `Popularity +${FORUM_POP}; ${nm(c)}'s regard for you +${FORUM_REGARD}; ${triHint(s, FORUM_TRI)}. ${pct(STRUCK_ODDS)} chance her name comes off the list when it is cut and the house pays nothing for her; otherwise she is one of the 400 left on it and the house pays her share (−${money(herShare(s))} denarii)`,
        effect: (s, c) => {
          const share = herShare(s);
          const struck = chance(s, STRUCK_ODDS);
          const out = fx.join(FORUM_DAY, fx.popularity(s, FORUM_POP), regard(s, c, FORUM_REGARD, 'Let her stand with the women in the Forum'), triOpinion(s, FORUM_TRI, 'His women stood against the triumvirs in the Forum'),
            struck ? 'The next morning the list is cut to four hundred, and her name is not on it: the house pays nothing for her'
              : fx.join('The next morning the list is cut to four hundred, but her name is still on it, and the house pays her share', fx.money(s, -share)));
          nextDay(s);
          return out;
        } },
      { label: 'Pay her share quietly.',
        hint: (s) => `−${money(herShare(s))} denarii, her share as the triumvirs assess it; no one is offended`,
        blocked: (s) => (s.player.money < herShare(s) ? `You need ${money(herShare(s))} denarii in coin.` : null),
        effect: (s) => { const out = fx.join('You send what is asked without a word, and she stays at home while the others go to the Forum', fx.money(s, -herShare(s))); nextDay(s); return out; } },
      { label: 'Forbid her to go, and pay in full.',
        labelFn: (_s, c) => (c.who === 'mother' ? 'Beg her not to go, and pay in full.' : 'Forbid her to go, and pay in full.'),
        hint: (s, c) => `−${money(herShare(s))} denarii; ${nm(c)}'s regard for you ${sgn(FORBID_REGARD)}; ${triHint(s, FORBID_TRI)} (a house that keeps its women out of the Forum)`,
        blocked: (s) => (s.player.money < herShare(s) ? `You need ${money(herShare(s))} denarii in coin.` : null),
        effect: (s, c) => {
          const out = fx.join('No woman of your house will stand in the Forum, you tell her. She says nothing at dinner, which is worse. Her share is paid in full', fx.money(s, -herShare(s)),
            regard(s, c, FORBID_REGARD, 'Forbade her to go with the women'), triOpinion(s, FORBID_TRI, 'Kept his women out of the Forum'));
          nextDay(s);
          return out;
        } },
      { label: 'Hide her wealth with a friend.',
        hint: (s) => `Intrigue check ${pct(hideOdds(s))}: her valuation comes in small and the house pays nothing (stress +${HIDE_STRESS}); otherwise an informer gives you away: her share and a fine as large (−${money(herShare(s) * 2)} denarii), dignitas ${sgn(CAUGHT_DIGNITAS)}, ${triHint(s, CAUGHT_TRI)}`,
        effect: (s) => {
          const share = herShare(s);
          const out = chance(s, hideOdds(s))
            ? fx.join('Her jewels and her deeds go to a friend\'s strongroom until the danger is past, and her valuation comes in small. You sleep badly for a month', fx.stress(s, HIDE_STRESS))
            : fx.join('One of your friend\'s slaves knows what is in the strongroom, and the edict pays informers. Her share is taken, and a fine as large', fx.money(s, -share * 2), fx.dignitas(s, CAUGHT_DIGNITAS), triOpinion(s, CAUGHT_TRI, 'Hid his women\'s wealth from the edict'));
          nextDay(s);
          return out;
        } },
    ],
  },
  hortensia_levy: {
    id: 'hortensia_levy', image: '⚖', title: () => 'Four Hundred',
    valid: (s) => netWorth(s) >= MARK,
    text: (s) => `The next morning a new edict goes up. Four hundred women, not fourteen hundred, must value their property. In their place every man worth more than ${money(MARK)} denarii, citizen or stranger, freedman or priest, is to lend the triumvirs a fiftieth of his property at interest and give a year's income to the war, under the same fines and the same rewards for informers. You are worth about ${money(netWorth(s))} denarii: a fiftieth is ${money(levyLoan(s))}, and a year's income from your estates ${money(levyIncome(s))}.`,
    options: [
      { label: 'Lend the fiftieth and give the year\'s income.',
        hint: (s) => `−${money(levy(s))} denarii: a loan of ${money(levyLoan(s))} at interest (with a war to pay for, do not count on it) and ${money(levyIncome(s))} of income given outright`,
        blocked: (s) => (s.player.money < levy(s) ? `You need ${money(levy(s))} denarii in coin.` : null),
        effect: (s) => fx.join('You pay, as every man of property in Rome pays this month', fx.money(s, -levy(s))) },
      { label: 'Declare less than you are worth.',
        hint: (s) => `Intrigue check ${pct(declareOdds(s))}: you pay nothing; otherwise an informer earns his reward: the levy and a fine as large (−${money(levy(s) * 2)} denarii) and dignitas ${sgn(CAUGHT_DIGNITAS)}`,
        effect: (s) => {
          const due = levy(s);
          return chance(s, declareOdds(s))
            ? 'Your declaration is believed, or no one has time to doubt it. You pay nothing'
            : fx.join('A freedman you once dismissed knows what your estates bring in, and the edict pays informers. You pay the levy and a fine as large', fx.money(s, -due * 2), fx.dignitas(s, CAUGHT_DIGNITAS));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
