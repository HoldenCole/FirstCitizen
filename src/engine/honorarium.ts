// The advocate's fee. The lex Cincia of 204 BC forbade an advocate to take money or a gift for pleading a case
// (Tacitus, Annals 11.5). Grateful clients paid all the same, in legacies, loans and presents: Cicero borrowed two
// million sesterces from P. Sulla, whom he was then defending, to buy his house on the Palatine (Gellius 12.12). In
// AD 47 the Senate moved to enforce the law against Suillius and other greedy pleaders; Claudius instead allowed a
// fee of up to 10,000 sesterces (2,500 denarii) a case, and made any advocate who took more answerable under the law
// of extortion (Annals 11.5-7). Nero's Senate restated the ban on payment in AD 54 (Annals 13.5); Suillius was
// condemned in AD 58 and sent to the Balearic islands (Annals 13.42-43). Pliny took nothing from his clients, not
// even gifts (Letters 5.13), and welcomed the praetor's edict that revived the rule (Letters 5.9). By the late
// empire advocates were paid professionals with fees allowed, so the offers stop at AD 284.
// Scene 1: after a case won, the grateful client offers a gift. Scene 2: years later, an accuser comes for the gifts.
import { waits } from './primordiaState';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt } from './rng';
import * as fx from './effects';
import { age, fmtMoney, player, rankOf, sgn, stat } from './util';

export const LAW_YEAR = -204;
export const CAP_YEAR = 47;
export const END_YEAR = 284;
/** Claudius' limit: 10,000 sesterces a case. */
export const FEE_CAP = 2500;
export const MIN_ORATORY = 6;
export const MIN_AGE = 17;
/** Months between two offers, and the chance of one in a month when you have just won a case. */
export const COOLDOWN = 24;
export const OFFER_CHANCE = 0.2;
export const REFUSE_DIG = 2;
export const REFUSE_CLIENTS = 1;
export const COURT_STRESS = 4;
export const WIN_DIG = 1;
export const LOSS_DIG = -4;
export const RETURN_DIG = 1;

const gifts = (s: GameState) => s.flags.honorGifts ?? 0;
const taken = (s: GameState) => s.flags.honorTaken ?? 0;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const ord = (n: number) => (['first', 'second', 'third', 'fourth', 'fifth'][n - 1] ?? `${n}th`);

/** The chance that taking this gift sets an accuser on you some years later: 15%, and 10% more for each gift
 *  already taken, at most 60%. */
export const giftRisk = (s: GameState) => Math.min(0.6, 0.15 + 0.1 * gifts(s));
/** Your defence in court: oratory against the accuser's list, 5% worse for each gift on it after the first. */
export const defenceOdds = (s: GameState) => clamp(fx.checkChance(s, 'oratory', 8) - 0.05 * Math.max(0, gifts(s) - 1), 0.1, 0.85);
/** What the accuser wants to go away: half of what you took, at least 1,000. */
export const settleCost = (s: GameState) => Math.max(1000, Math.round(taken(s) / 2));
/** A conviction: the gifts and half as much again, at least 1,500. */
export const lossCost = (s: GameState) => Math.max(1500, Math.round(taken(s) * 1.5));
/** Handing the gifts back: what you took. */
export const returnCost = (s: GameState) => taken(s);
/** From AD 47 an advocate may take the fee Claudius allowed, up to 2,500 denarii. */
export const feeOf = (amt: number) => Math.min(FEE_CAP, amt);

/** A different opening from last time, chosen when the scene is queued. */
function nextOpening(s: GameState, key: string, n: number): number {
  const last = s.flags[key];
  const i = pick(s, [...Array(n).keys()].filter((k) => k !== last));
  s.flags[key] = i;
  return i;
}

type Form = 'legacy' | 'loan' | 'silver' | 'farm';
const formsFor = (s: GameState): Form[] => (s.year >= -100 ? ['legacy', 'loan', 'silver', 'farm'] : ['legacy', 'silver', 'farm']);

export function honorariumMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled) return;
  const now = s.stats.monthsPlayed;
  // years after a gift was taken, the accuser it set moving
  if (s.flags.honorAccuseAt !== undefined && now >= s.flags.honorAccuseAt) {
    if (!s.player.inRome) return; // he waits until you are back in Rome
    delete s.flags.honorAccuseAt;
    if (s.year >= END_YEAR || s.princepsId === s.playerId || !taken(s)) return;
    s.pending.push({ eventId: 'honorarium_accuser', ctx: { open: nextOpening(s, 'honorAccOpen', ACC_OPEN.length) } });
    return;
  }
  // a case won since last month?
  const won = s.flags.casesWon ?? 0;
  const fresh = won > (s.flags.honorSeen ?? 0);
  s.flags.honorSeen = won;
  if (!fresh || s.year < LAW_YEAR || s.year >= END_YEAR || !s.player.inRome) return;
  const p = player(s);
  if (age(s, p) < MIN_AGE || stat(p, 'oratory') < MIN_ORATORY || s.princepsId === s.playerId) return;
  if (s.flags.honorAt !== undefined && now - s.flags.honorAt < COOLDOWN) return;
  if (waits(s, 'honorarium') || !chance(s, OFFER_CHANCE)) return;
  s.flags.honorAt = now;
  // from AD 47 the gift is always more than the lawful fee, or there would be nothing to hide
  const amt = randInt(s, s.year >= CAP_YEAR ? 30 : 15, 40) * 100 * (1 + 0.5 * Math.min(4, rankOf(s, p)));
  s.pending.push({ eventId: 'honorarium_gift', ctx: { form: pick(s, formsFor(s)), amt: Math.round(amt), open: nextOpening(s, 'honorOpen', GIFT_OPEN.length) } });
}

const AMT = (c: Record<string, unknown>) => Number(c.amt) || 0;
const FORM = (c: Record<string, unknown>) => (String(c.form) in OFFER ? (String(c.form) as Form) : 'silver');

const GIFT_OPEN = [
  'The man you defended, acquitted and still pale from it, comes among the morning callers and asks to see you alone.',
  'A note comes from the man you defended: he would be honoured if you dined with him. After the second course he sends the slaves out.',
  'The man you got off is waiting in your atrium with his brother and two freedmen. He makes a little speech of thanks, and then comes to the point.',
  'In the Forum the man you defended falls into step beside you, and talks of everything except what he has come to say, until he says it.',
];
const OFFER: Record<Form, (s: GameState, m: string) => string> = {
  legacy: (_s, m) => `a legacy: he has had his will rewritten to leave you ${m} denarii, "to my advocate, in friendship", and he is not a young man`,
  loan: (s, m) => `a loan of ${m} denarii at no interest, which you both understand will never be called in${s.year >= -62 ? ', much like the money Publius Sulla lent Cicero for his house on the Palatine while Cicero was defending him' : ''}`,
  silver: (_s, m) => `a silver dinner service, cups, dishes and a great salver, worth about ${m} denarii`,
  farm: (_s, m) => `a small farm in the hills outside the city, worth about ${m} denarii, made over to you as a "sale" at a token price`,
};
const TAKEN: Record<Form, string> = {
  legacy: 'Within the year he is dead, and his heirs pay the legacy without a word',
  loan: 'The money is counted out in his steward\'s office, and no date of repayment is written down',
  silver: 'The silver arrives in a covered cart after dark',
  farm: 'The deed of sale is witnessed, and the price is never asked for',
};
const lawLine = (s: GameState) => (s.year >= CAP_YEAR
  ? `Since Claudius an advocate may take a fee of up to ${fmtMoney(FEE_CAP)} denarii (ten thousand sesterces) a case; whoever takes more can be called to account under the law of extortion.`
  : 'The lex Cincia forbids an advocate to take any fee or gift for pleading. Half the Forum takes them anyway.');

const ACC_OPEN = [
  'A young man you barely know stops you in the Forum. He has a list of the gifts you took from clients, and he means to make his name with it.',
  'A freedman of one of your rivals calls with a polite message from his patron: the gifts you took for your pleading are known, and a trial would be tiresome for everyone.',
  'The heir of a man you once defended has gone through his father\'s accounts and found what was paid to you. Now he is talking to an informer, and the informer comes to you.',
];
const accLaw = (s: GameState) => (s.year >= 58
  ? ' Men still remember Suillius, the great pleader, condemned and sent to the Balearic islands.'
  : s.year >= CAP_YEAR ? ' Since Claudius, whoever takes more than the fee allowed answers under the law of extortion.' : ' The lex Cincia is old, but it is still the law.');

const closed = (s: GameState) => { s.flags.honorTaken = 0; };

const EV: Record<string, EventDef> = {
  honorarium_gift: {
    id: 'honorarium_gift', image: '🎁', title: () => 'A Grateful Client',
    text: (s, c) => `${GIFT_OPEN[Number(c.open)] ?? GIFT_OPEN[0]} He wants you to have ${OFFER[FORM(c)](s, fmtMoney(AMT(c)))}. ${lawLine(s)}`,
    options: [
      { label: 'Refuse it: an advocate pleads for honour.',
        labelFn: (s) => (s.year >= 100 ? `Refuse it, as Pliny ${s.year <= 112 ? 'does' : 'did'}: not even a gift.` : 'Refuse it: an advocate pleads for honour.'),
        hint: () => `Dignitas +${REFUSE_DIG}, clients +${REFUSE_CLIENTS}; nothing taken, nothing to answer for`,
        effect: (s) => fx.join(s.year >= 100 ? 'Like Pliny, you take nothing from clients, not even presents; he goes away and tells everyone'
          : s.year >= CAP_YEAR ? 'You will not take even the fee the law allows; he goes away and tells everyone'
          : 'You tell him the lex Cincia forbids it, and that you spoke for him as a friend; he goes away and tells everyone', fx.dignitas(s, REFUSE_DIG), fx.clients(s, REFUSE_CLIENTS)) },
      { label: 'Accept it quietly.',
        labelFn: (s) => (s.year >= CAP_YEAR ? 'Accept all of it quietly, past what the law allows.' : 'Accept it quietly.'),
        hint: (s, c) => (s.flags.honorAccuseAt !== undefined
          ? `+${fmtMoney(AMT(c))} denarii; an accuser is already gathering your gifts, and this one joins his list (raising what he would ask to settle and what a conviction would cost)`
          : `+${fmtMoney(AMT(c))} denarii; ${pct(giftRisk(s))} that an accuser takes it up some years from now (the chance grows with each gift taken; this would be your ${ord(gifts(s) + 1)})`),
        effect: (s, c) => {
          const armed = s.flags.honorAccuseAt !== undefined;
          const risky = !armed && chance(s, giftRisk(s));
          s.flags.honorGifts = gifts(s) + 1;
          s.flags.honorTaken = taken(s) + AMT(c);
          if (risky) s.flags.honorAccuseAt = s.stats.monthsPlayed + randInt(s, 24, 60);
          return fx.join(TAKEN[FORM(c)], fx.money(s, AMT(c)), `gifts taken: ${gifts(s)}`);
        } },
      { label: 'Take only the fee Claudius allowed.',
        hidden: (s) => s.year < CAP_YEAR,
        blocked: (s) => (s.year < CAP_YEAR ? 'The law allows an advocate no fee at all.' : null),
        hint: (_s, c) => `+${fmtMoney(feeOf(AMT(c)))} denarii (the fee Claudius allowed, up to ${fmtMoney(FEE_CAP)} denarii a case); no risk`,
        effect: (s, c) => fx.join('You name the lawful fee and not a coin more; he pays it after the verdict, gladly', fx.money(s, feeOf(AMT(c)))) },
    ],
  },
  honorarium_accuser: {
    id: 'honorarium_accuser', image: '📜', title: () => 'The Gifts Are Remembered',
    valid: (s) => taken(s) > 0 && !player(s).exiled,
    text: (s, c) => `${ACC_OPEN[Number(c.open)] ?? ACC_OPEN[0]} Over the years you have taken ${fmtMoney(taken(s))} denarii in "gifts" for your pleading, and he threatens to prosecute you for it.${accLaw(s)}`,
    options: [
      { label: 'Settle with him.',
        hint: (s) => `−${fmtMoney(settleCost(s))} denarii; he lets the matter drop`,
        blocked: (s) => (s.player.money < settleCost(s) ? `You need ${fmtMoney(settleCost(s))} denarii` : null),
        effect: (s) => { const m = fx.money(s, -settleCost(s)); closed(s); return fx.join('The money changes hands in a back room, and the list is burned in front of you', m); } },
      { label: 'Face him in court.',
        hint: (s) => `Stress +${COURT_STRESS}; ${pct(defenceOdds(s))} you are acquitted (dignitas +${WIN_DIG}); otherwise −${fmtMoney(lossCost(s))} denarii and dignitas ${sgn(LOSS_DIG)}`,
        effect: (s) => {
          const st = fx.stress(s, COURT_STRESS);
          const cost = lossCost(s);
          if (chance(s, defenceOdds(s))) { closed(s); return fx.join('You turn his list into a joke: a silver cup from a friend, a dinner, a farm bought fairly. The jurors acquit you', st, fx.dignitas(s, WIN_DIG)); }
          closed(s);
          return fx.join('His witnesses are the men you defended, and they tell the truth. You are condemned to pay', st, fx.money(s, -cost), fx.dignitas(s, LOSS_DIG));
        } },
      { label: 'Return the gifts, openly.',
        hint: (s) => `−${fmtMoney(returnCost(s))} denarii (all you took); dignitas +${RETURN_DIG}; he has nothing left to prosecute`,
        blocked: (s) => (s.player.money < returnCost(s) ? `You need ${fmtMoney(returnCost(s))} denarii` : null),
        effect: (s) => { const m = fx.money(s, -returnCost(s)); closed(s); return fx.join('You send every gift back with a letter, and let the letters be read. The accuser has no case, and the Forum has a story', m, fx.dignitas(s, RETURN_DIG)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
