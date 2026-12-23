// The vowed temple: a purpose for the years after the consulship. A Roman of consular rank could vow a temple to a
// god and spend a decade and a fortune keeping the vow: choose the contractor and the stone, survive the overruns
// and the cracked column, and at last hold the doorpost while the pontiff dictates the words of dedication. When
// Horatius Pulvillus dedicated Jupiter's temple, his enemies sent word that his son was dead; he kept his hand on
// the post and finished the prayer. The temple keeps your name over its door, and its birthday, for centuries.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS, notInRome } from './actions';
import { chance, pick } from './rng';
import { age, fmtMoney, isPrinceps, log, player } from './util';
import { pietas } from './religion';
import { reigningPrinceps } from './court';
const caesarSaysNo = (s: GameState) => { const c = s.era === 'principate' && s.princepsId !== s.playerId ? reigningPrinceps(s) : undefined; return !!c && c.opinion < 50; };
import * as fx from './effects';

// gods who had no temple of this kind in Rome yet, or (like Jupiter Stator) were vowed a second one by a general
export const GODS = ['Venus Victrix', 'the Fortune of This Day', 'Hercules the Victor', 'the Lares of the Sea', 'Jupiter Stator', 'Diana of the Crossroads'] as const;
export const VOW_COST = 100_000;
export const BIDS = [
  { id: 'greek', label: 'A Greek architect, in Pentelic marble from Athens', cost: 150_000, q: 2, risk: 0.05 },
  { id: 'roman', label: 'A Roman contractor, in travertine from Tibur', cost: 70_000, q: 1, risk: 0.15 },
  { id: 'cheap', label: 'The lowest bid, in tufa faced with stucco', cost: 30_000, q: 0, risk: 0.5 },
] as const;
const stage = (s: GameState) => s.flags.templeStage ?? 0;
const since = (s: GameState) => s.stats.monthsPlayed - (s.flags.templeAt ?? 0);
const next = (s: GameState, st: number) => { s.flags.templeStage = st; s.flags.templeAt = s.stats.monthsPlayed; };
export const god = (s: GameState) => s.sflags.templeGod ?? 'the god';
const held = (s: GameState, o: string) => player(s).offices.some((x) => x.office === o);
const quality = (s: GameState) => s.flags.templeQ ?? 0;
const cheapen = (s: GameState) => { const q = quality(s); if (q <= 0) return ''; s.flags.templeQ = q - 1; return 'The temple will be plainer than you planned.'; };
/** Who dictates the words at the doorpost: the Pontifex Maximus, or, when you are he, another of the college. Under the
 *  emperors the office is Caesar's (Augustus took it in 12 BC), and he sends one of the pontiffs to a private man. */
function pontiffHere(s: GameState): string {
  const mine = !!s.magistrates.pontifex_maximus?.includes(s.playerId) || (isPrinceps(s) && s.year >= -12);
  const rest = `You lay your hand on the doorpost and repeat after him, word by word, the ancient formula that gives the house to ${god(s)}.`;
  if (mine) return `You are Pontifex Maximus yourself, so one of the college stands beside you to say the words first. ${rest}`;
  return `${imperialNames(s) && s.year >= -12 ? 'One of the pontiffs, sent by Caesar,' : 'The Pontifex Maximus'} stands beside you. ${rest}`;
}
const hasSon = (s: GameState) => Object.values(s.people).some((p) => p.fatherId === s.playerId && p.alive && p.gender === 'm');

ACTIONS.push({
  id: 'raise_temple', name: 'Raise a Temple', category: 'politics',
  desc: 'A consular’s great work: vow a temple to a god, and spend years and a fortune building it. Your name goes over the door.',
  visible: (s) => age(s, player(s)) >= 40 && (held(s, 'praetor') || held(s, 'consul')),
  // under the Principate the temples of Rome are Caesar's to build: a private man needs his leave
  blocked: (s) => notInRome(s) ?? (caesarSaysNo(s) ? `Under Caesar, temples in Rome are his to raise. He would have to give you leave (his opinion of you is ${reigningPrinceps(s)!.opinion}; 50 needed).` : null) ?? (s.sflags.templeGod ? `You are already building the temple of ${god(s)}.` : s.player.money < VOW_COST + 30_000 ? `The vow and the site cost ${fmtMoney(VOW_COST)} denarii, and the cheapest builder ${fmtMoney(30_000)} denarii more.` : null),
  arg: { kind: 'route', label: 'To which god?', options: () => GODS.map((g) => ({ value: g, label: g, detail: `${fmtMoney(VOW_COST)} denarii now for the site and the vow; the building costs 30,000–150,000 more`, disabled: undefined })) },
  run: (s, g) => {
    s.sflags.templeGod = String(g); next(s, 1);
    return fx.join(fx.money(s, -VOW_COST), `Before the pontiffs you vow a temple to ${g}, and buy a site on the slope of the Capitol. Contractors will come to bid.`, fx.dignitas(s, 3));
  },
});

export function templeMonthly(s: GameState): void {
  if (s.gameOver || player(s).exiled) return;
  // the temple's birthday (dies natalis): every year in its month, a sacrifice in your name
  if (s.flags.templeYear !== undefined && s.month === (s.flags.templeMonth ?? 0) && s.year > s.flags.templeYear && s.flags.templeNatalis !== s.year) {
    s.flags.templeNatalis = s.year;
    log(s, `The birthday of your temple of ${s.sflags.templeDone ?? 'the god'}: the priests sacrifice in your house's name. ${fx.dignitas(s, 1)}`, 'good');
  }
  // the work waits for him: he sits with the builders, and lays his own hand on the doorpost
  if (!s.sflags.templeGod || s.pending.length || !s.player.inRome) return;
  const st = stage(s), put = (id: string) => !!s.held?.some((h) => h.eventId === id);
  if (st === 2 && !s.sflags.templeBid && !put('temple_bids')) { s.pending.push({ eventId: 'temple_bids', ctx: {} }); return; } // put by while he was abroad, and lapsed
  if (st === 2 && put('temple_bids')) return;
  if (st === 4) { if (!put('temple_dedication')) s.pending.push({ eventId: 'temple_dedication', ctx: { omen: 0 } }); return; }
  if (st === 1 && since(s) >= 3) { next(s, 2); s.pending.push({ eventId: 'temple_bids', ctx: {} }); return; }
  if (st === 2 && since(s) >= 18) {
    next(s, 3);
    const bid = BIDS.find((b) => b.id === s.sflags.templeBid) ?? BIDS[1];
    if (chance(s, bid.risk)) { s.pending.push({ eventId: 'temple_trouble', ctx: { kind: 'collapse' } }); return; }
    s.pending.push({ eventId: 'temple_trouble', ctx: { kind: bid.id === 'greek' ? pick(s, ['marble', 'overrun']) : 'overrun' } }); // only marble comes by sea
    return;
  }
  if (st === 3 && since(s) >= 12) { next(s, 4); s.pending.push({ eventId: 'temple_dedication', ctx: { omen: chance(s, 0.4) ? 1 : 0 } }); }
}

const TROUBLE: Record<string, string> = {
  collapse: 'A column of the new pronaos cracks from top to bottom in the night, and takes part of the pediment with it. Nobody was killed. The contractor says the STONE was bad; the quarry says the contractor was cheap. Everyone in the Forum says the god is displeased.',
  marble: 'The ship carrying the column drums is held at Puteoli by a customs dispute, and the work stands still. Your foreman says the masons will drift away if they are not paid to wait.',
  overrun: 'The contractor comes with his accounts: the foundations went deeper than the survey, the scaffolding burned, the price of lime has doubled. He wants another third or he will walk off the site.',
};
const fixCost = (k: string) => (k === 'collapse' ? 60_000 : k === 'marble' ? 15_000 : 40_000);

const EV: Record<string, EventDef> = {
  temple_bids: {
    id: 'temple_bids', image: '🏛', title: (s) => `Bids for the Temple of ${god(s)}`,
    text: () => 'Three contractors spread their plans across your table. The censors\' clerks will hold whichever you choose to his price, more or less.',
    options: BIDS.map((b) => ({
      label: b.label + '.',
      hint: () => `−${b.cost.toLocaleString()} denarii; ${['a plain temple', 'a handsome temple', 'a temple men will travel to see'][b.q]}; ${Math.round(b.risk * 100)}% the work fails badly`,
      blocked: (s: GameState) => (s.player.money < b.cost ? 'Not enough money' : null),
      effect: (s: GameState) => { s.sflags.templeBid = b.id; s.flags.templeQ = b.q; return fx.join(fx.money(s, -b.cost), 'The contract is signed and sealed before witnesses. The first carts of stone arrive within the month.'); },
    })).concat([{
      label: 'Put off the contract until you can pay.', hint: () => 'The bidders come back in half a year; popularity −1',
      blocked: () => null,
      effect: (s: GameState) => { s.flags.templeStage = 1; s.flags.templeAt = s.stats.monthsPlayed + 3; return fx.join('The site stays a field with a fence round it.', fx.popularity(s, -1)); },
    }]),
  },
  temple_trouble: {
    id: 'temple_trouble', image: '🧱', title: (_s, c) => (c.kind === 'collapse' ? 'The Column Cracks' : c.kind === 'marble' ? 'The Marble Is Late' : 'The Contractor Wants More'),
    text: (s, c) => (TROUBLE[String(c.kind)] ?? TROUBLE.overrun).replace('STONE', { greek: 'marble', roman: 'travertine', cheap: 'tufa' }[s.sflags.templeBid as 'greek'] ?? 'stone'),
    options: [
      { label: 'Pay, and keep the work going.', hint: (_s, c) => `−${fixCost(String(c.kind)).toLocaleString()} denarii${c.kind === 'collapse' ? '; pietas +2 (an expiation)' : ''}`,
        blocked: (s, c) => (s.player.money < fixCost(String(c.kind)) ? 'Not enough money' : null),
        effect: (s, c) => fx.join(fx.money(s, -fixCost(String(c.kind))), 'The work goes on.', c.kind === 'collapse' ? pietas(s, 2) : '') },
      { label: 'Take the contractor to court.', hint: (s) => `Oratory check ${Math.round(fx.checkChance(s, 'oratory', 9) * 100)}%: the praetor makes him pay for it (dignitas +2); otherwise a year's delay, dignitas −3 and a meaner temple`,
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'oratory', 9))) return fx.join('The praetor finds for you: the contractor makes it good at his own cost.', fx.dignitas(s, 2));
          s.flags.templeAt = (s.flags.templeAt ?? s.stats.monthsPlayed) + 12;
          return fx.join('The case drags on for a year while the site stands empty, and the work, when it resumes, is hurried.', fx.dignitas(s, -3), cheapen(s));
        } },
      { label: 'Let it stand until there is money.', hint: (_s, c) => `A year and a half's delay; popularity −2; a meaner temple${c.kind === 'collapse' ? '; pietas −3 (the god is left unappeased)' : ''}`, effect: (s, c) => { s.flags.templeAt = (s.flags.templeAt ?? s.stats.monthsPlayed) + 18; return fx.join('Grass grows between the column drums.', fx.popularity(s, -2), cheapen(s), c.kind === 'collapse' ? pietas(s, -3) : ''); } },
    ],
  },
  temple_dedication: {
    id: 'temple_dedication', image: '🔱', title: (s) => `The Dedication of the Temple of ${god(s)}`,
    text: (s, c) => `The temple stands, white and new, with your name cut over the door. ${pontiffHere(s)}${c.omen ? `\n\nHalfway through, a man pushes through the crowd shouting that ${hasSon(s) ? 'your son has been killed in the street' : 'your house is on fire'}. The pontiff stops. Every eye is on your hand. To let go of the post is to spoil the rite.` : ''}`,
    options: [
      { label: 'Keep your hand on the post and finish the words.', hint: (s) => `Dignitas +${15 + 5 * quality(s)}; pietas +5; house prestige +${5 + 2 * quality(s)}`,
        effect: (s, c) => finish(s, Number(c.omen) ? `You do not move. "${hasSon(s) ? 'Then let them carry out the body' : 'Then let it burn'}," you say, and finish the prayer. (The report was a lie your enemies had paid for.)` : 'The words are said without a slip. The god has his house.') },
      { label: 'Let go of the post and run.', hidden: (_s, c) => !c.omen, blocked: (_s, c) => (c.omen ? null : 'No one has interrupted'),
        hint: () => 'The rite is spoiled: dedicate again in a year; dignitas −5. Men will say you are a father before you are a Roman',
        effect: (s) => { s.flags.templeStage = 3; s.flags.templeAt = s.stats.monthsPlayed; return fx.join('You run all the way home. Everything is as you left it: the report was a lie your enemies paid for, and it worked. The pontiff will not finish a broken rite; the dedication must wait a year.', fx.dignitas(s, -5)); } },
      { label: 'Finish the words, and feast the whole city.', hint: () => `−20,000 denarii; as above, and popularity +8`, blocked: (s) => (s.player.money < 20_000 ? 'Not enough money' : null),
        effect: (s) => fx.join(fx.money(s, -20_000), finish(s, 'The words are said; then the tables are set out in every street from the Capitol to the river.'), fx.popularity(s, 8)) },
    ],
  },
};
Object.assign(EVENTS, EV);

function finish(s: GameState, how: string): string {
  const g = god(s); const q = quality(s);
  (s.player.works ??= []).push({ kind: 'temple', name: `Temple of ${g}`, year: s.year });
  s.families[s.playerFamilyId].prestige += 5 + 2 * q;
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: dedication of the Temple of ${g}, vowed and built by ${player(s).praenomen} ${player(s).nomen}.`);
  if (!s.sflags.templeDone) { s.sflags.templeDone = g; s.flags.templeYear = s.year; s.flags.templeMonth = s.month; } // the first temple keeps its birthday
  delete s.sflags.templeGod; delete s.sflags.templeBid; delete s.flags.templeStage; delete s.flags.templeAt; delete s.flags.templeQ;
  return fx.join(how, fx.dignitas(s, 15 + 5 * q), pietas(s, 5), `House prestige +${5 + 2 * q}.`);
}
