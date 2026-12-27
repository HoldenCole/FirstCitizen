// Creditors as people. A rising man borrows from the rich, as Caesar borrowed from Crassus, and a debt to a great
// man is a lien on your career: when it falls due he wants his money, or your vote, or your help for his kin; and
// a man in debt may not leave for his province until someone stands surety for him.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { absMonth, scheduleTrial, canBeTried, TRIAL_SCENES } from './courts';
import { addOpinion, age, log, minus, player, shortName, wearsPurple, isPrinceps } from './util';
import { fathersTime, isWard } from './childState';
import { imperialNames } from './factionNames';
import * as fx from './effects';

type Debt = NonNullable<GameState['player']['debts']>[number];
const debts = (s: GameState) => (s.player.debts ??= []);
export const owed = (s: GameState) => debts(s).reduce((a, d) => a + d.amount, 0);
/** The rich men who would lend to you: senators of other houses, the richest first, who do not hate you (Caesar is no
 *  moneylender to a private man, and does not call in his loans with a freedman and the tablets). */
export function lenders(s: GameState): Person[] {
  if (isPrinceps(s)) return []; // the treasury is Caesar's: he borrows from no senator
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && p.opinion > -10 && age(s, p) >= 35 && !debts(s).some((d) => d.personId === p.id))
    .sort((a, b) => (s.families[b.familyId]?.wealth ?? 0) - (s.families[a.familyId]?.wealth ?? 0)).slice(0, 4);
}
/** his clients can be promised to one man at a time, and a consular election or two is what the promise lasts */
const votesPledged = (s: GameState): boolean => Object.keys(s.flags).some((k) => k.startsWith('rivalConsul_') && s.year - s.flags[k] <= 2);
const SIZES = [50_000, 150_000, 400_000];
/** What such a man could lend: up to two fifths of what his house is worth, and from a smaller man one smaller sum (R729). */
export function sizesOf(s: GameState, p: Person): number[] {
  const w = s.families[p.familyId]?.wealth ?? 0, l = SIZES.filter((n) => n <= w * 0.4), k = w * 0.3, step = k >= 20_000 ? 5_000 : 1_000;
  return l.length ? l : [Math.max(1_000, Math.floor(k / step) * step)];
}
/** A loan he may call in before its day: a year old, from a man who has turned against you, in a month when it hurts. */
const EARLY = 12;
function badTime(s: GameState, d: Debt): Debt['early'] {
  const p = s.people[d.personId];
  if (d.at === undefined || d.early || d.sued || absMonth(s) - d.at < EARLY || !p?.alive || p.opinion >= 0 || !s.player.inRome) return undefined;
  return s.player.trial?.playerRole === 'defendant' ? 'trial' : s.player.candidacy ? 'canvass' : undefined;
}
/** What a man's votes are worth to a lender: nobody writes off a great fortune for one election. */
const VOTES_WORTH = 210_000;
/** The years before votes will pay another debt: the whole city knows whose man you were the last time. */
const VOTES_AGAIN = 10;
/** A third more after three years: Roman interest at a "friendly" 12%, compounded by the lender's patience. */
const dueAmount = (n: number) => Math.round(n * 1.36);

/** Who asks for a dead man's money: the head of his house, or its eldest man (never Caesar, and never your own house). */
function heirOfCreditor(s: GameState, dead: Person): Person | undefined {
  const men = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.familyId === dead.familyId && p.familyId !== s.playerFamilyId && age(s, p) >= 18 && !wearsPurple(s, p));
  return men.find((p) => p.id === s.families[dead.familyId]?.headId) ?? men.sort((a, b) => age(s, b) - age(s, a))[0];
}
/** A man who thinks this badly of you has no more patience to give: ask him again, and he goes to law. */
const PATIENCE = -10;
const patient = (s: GameState, pid: string): boolean => (s.people[pid]?.opinion ?? 0) >= PATIENCE;

/** Monthly: a debt that falls due is called in, by its creditor in person. */
export function creditorsMonthly(s: GameState): void {
  // a boy's guardian answers for the estate: the creditors wait until he takes the toga
  if (s.gameOver || isWard(s)) return;
  // a man who fled his debt by night is sued when he comes home
  if (s.player.inRome && !s.player.command && canBeTried(s)) {
    const k = Object.keys(s.flags).find((x) => x.startsWith('debtFled_') && s.people[x.slice(9)]?.alive);
    if (k) { delete s.flags[k]; suitOver(s, k.slice(9)); }
  }
  if (!s.player.debts?.length || s.pending.some((e) => e.eventId === 'debt_due')) return;
  // a dead creditor's heir finds the paper; only where no man is left of the house is it lost (R834)
  for (const d of [...s.player.debts]) {
    const dead = s.people[d.personId], heir = dead && !dead.alive ? heirOfCreditor(s, dead) : undefined;
    if (!heir) continue;
    log(s, `${shortName(dead)} is dead. ${shortName(heir)} has found the paper among his things: the ${d.amount.toLocaleString('en-US')} denarii that you owed him are owed to ${shortName(heir)} now.`, 'info');
    const same = s.player.debts.find((x) => x !== d && x.personId === heir.id);
    if (same) { same.amount += d.amount; same.due = Math.min(same.due, d.due); s.player.debts = s.player.debts.filter((x) => x !== d); } else d.personId = heir.id;
  }
  for (const d of s.player.debts) if (!s.people[d.personId]?.alive) log(s, `${s.people[d.personId] ? shortName(s.people[d.personId]) : 'Your creditor'} is dead, and his heirs cannot find the paper: the ${d.amount.toLocaleString('en-US')} denarii you owed him will not be asked for.`, 'good');
  s.player.debts = s.player.debts.filter((d) => s.people[d.personId]?.alive);
  for (const x of s.player.debts) {
    const why = x.due > absMonth(s) + 1 ? badTime(s, x) : undefined;
    // the interest is only for the time he has had it
    if (why) { x.amount = Math.round(x.amount * (1 + 0.12 * (absMonth(s) - x.at!) / 12) / 1.36); x.early = why; x.due = absMonth(s); }
  }
  // this is the end of a month: he comes on the first of the one that the tablets name, and not a month after it
  const d = s.player.debts.find((x) => x.due <= absMonth(s) + 1);
  if (d) s.pending.push({ eventId: 'debt_due', ctx: { pid: d.personId } });
}

const debtOf = (s: GameState, pid: string) => debts(s).find((d) => d.personId === pid);
/** What is paid is gone, and the suit that he brought over it goes with it (R835). */
const clear = (s: GameState, pid: string) => { s.player.debts = debts(s).filter((d) => d.personId !== pid); dropSuit(s, pid); };
const dropSuit = (s: GameState, pid: string) => {
  const t = s.player.trial;
  if (t?.debt && t.prosecutorId === pid) { s.player.trial = undefined; s.pending = s.pending.filter((e) => !TRIAL_SCENES.has(e.eventId)); log(s, `${shortName(s.people[pid])} has his money, and lets the suit drop.`, 'info'); }
};
/** He goes to law over his own money, and over nothing else. */
const suitOver = (s: GameState, pid: string): string => {
  const d = debtOf(s, pid);
  return scheduleTrial(s, { charge: 'civil', prosecutorId: pid, defendantId: s.playerId, playerRole: 'defendant', strength: 55, ...(d ? { debt: 1, claim: `over the ${d.amount.toLocaleString('en-US')} denarii that he lent you, and that you have not paid` } : {}) });
};
/** A friend great enough to stand surety for you: a living senator of another house, in Rome (not in exile), who is not
 *  Caesar and does not already hold a debt of yours. */
export const surety = (s: GameState, not: string) => Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.id !== not && !wearsPurple(s, p) && p.familyId !== s.playerFamilyId && p.opinion >= 40 && !debts(s).some((d) => d.personId === p.id)).sort((a, b) => b.dignitas - a.dignitas)[0];

const EV: Record<string, EventDef> = {
  debt_due: {
    id: 'debt_due', image: '📜', title: (s, c) => `${shortName(s.people[String(c.pid)])} Calls In His Loan`,
    valid: (s, c) => !isWard(s) && !!debtOf(s, String(c.pid)) && !!s.people[String(c.pid)]?.alive,
    // the loan was made three years before it fell due: in your father's time, if he held the house then
    text: (s, c) => { const d = debtOf(s, String(c.pid))!; return `${shortName(s.people[d.personId])} sends his freedman with the tablets${fathersTime(s, Math.floor((d.at ?? d.due - 36) / 12)) ? ' of the loan he made your father' : d.seat ? ' of the loan that paid for your first canvass' : ''}: ${d.amount.toLocaleString()} denarii, due today. ${d.early ? `It is before the day, and in the middle of your ${d.early}. "He knows that," the freedman says.` : `He is a reasonable man, the freedman says.${imperialNames(s) ? '' : ' There are other ways a friend can be repaid.'}`}`; },
    options: [
      { label: 'Pay him in full.', hint: (s, c) => `−${debtOf(s, String(c.pid))!.amount.toLocaleString()} denarii; his opinion +10`, blocked: (s, c) => (s.player.money < debtOf(s, String(c.pid))!.amount ? 'You do not have it.' : null),
        effect: (s, c) => { const d = debtOf(s, String(c.pid))!; clear(s, d.personId); addOpinion(s.people[d.personId], 10, 'You repaid him on the day'); return fx.join('The tablets are broken in front of witnesses', fx.money(s, -d.amount)); } },
      { label: 'Repay him in votes: back his kin at the next consular elections.', hint: () => 'The debt is forgiven; he gains +12 at consular elections for 2 years; Optimates and Populares alike see you as his man (influence −8)',
        blocked: (s, c) => (imperialNames(s) ? s.year < -26 ? 'One man names the consuls now, and nobody votes against him: your votes are worth nothing to your creditor.' : wearsPurple(s, s.people[String(c.pid)]) ? 'He names the consuls himself: your votes are worth nothing to him.' : 'The consuls are the emperor\'s to name: your votes are worth nothing to him.' : votesPledged(s) ? 'Your votes at these elections are promised already.'
          : debtOf(s, String(c.pid))!.amount > VOTES_WORTH ? `He would take votes for ${VOTES_WORTH.toLocaleString('en-US')} denarii at the most. This is too much money.`
            : s.flags.debtVotes !== undefined && s.year - s.flags.debtVotes < VOTES_AGAIN ? 'You paid a debt this way not long ago, and men still talk of it.' : null),
        effect: (s, c) => { const d = debtOf(s, String(c.pid))!; clear(s, d.personId); s.flags[`rivalConsul_${d.personId}`] = s.year; s.flags.debtVotes = s.year; return fx.join('Your clients will vote as he tells them. The debt is gone, and so is a little of your independence', fx.influence(s, -8)); } },
      { label: 'Ask for three more years.', labelFn: (s, c) => (patient(s, String(c.pid)) ? 'Ask for three more years.' : 'Send word that you cannot pay.'),
        hint: (s, c) => (patient(s, String(c.pid)) ? 'A third more is added; his opinion −15' : debtOf(s, String(c.pid))!.sued ? `He has been to law once, and the praetor lets him take it: −${debtOf(s, String(c.pid))!.amount.toLocaleString()} denarii, and what is not in the house you owe to the moneylenders; dignitas −3` : `He has no more patience with you. ${canBeTried(s) ? 'He goes to law over it: win, and you have a year to pay; lose, and you pay it all' : 'You are before a judge already'}; dignitas −3, and he asks again in a year`),
        effect: (s, c) => { const d = debtOf(s, String(c.pid))!;
          if (!patient(s, d.personId)) {
            // he has been to law already: the debt is taken out of the house, and is not asked for every year for ever (R834)
            if (d.sued) { clear(s, d.personId); return fx.join('The praetor\'s men come with a list, and write down what they see. He is paid; what was not there you owe to the moneylenders', fx.money(s, -d.amount), fx.dignitas(s, -3)); }
            d.due = absMonth(s) + 12; d.sued = 1;
            const suit = canBeTried(s) ? suitOver(s, d.personId) : '';
            return fx.join('The freedman puts the tablets back in their case. He had been told to expect it', fx.dignitas(s, -3), suit);
          }
          d.amount = dueAmount(d.amount); d.due = absMonth(s) + 36; d.at = absMonth(s); delete d.early; delete d.sued; addOpinion(s.people[d.personId], -15, 'You asked for more time'); return `${['He agrees, with a smile that does not reach his eyes.', 'He writes the new sum under the old one, turns the tablet round, and gives you the pen.', '"Of course," he says, and adds it up aloud, twice.'][Math.abs(absMonth(s)) % 3]} You now owe ${d.amount.toLocaleString()} denarii.`; } },
    ],
  },
  debt_gate: {
    id: 'debt_gate', image: '🚪', title: (s, c) => `${shortName(s.people[String(c.pid)])}'s Men at the Gate`,
    valid: (s, c) => !!debtOf(s, String(c.pid)),
    text: (s, c) => { const d = debtOf(s, String(c.pid))!; return `As your baggage is loaded for the province, ${shortName(s.people[d.personId])}'s agents appear with a magistrate's order: a man who owes ${d.amount.toLocaleString()} denarii does not leave Italy until he pays or finds surety.`; },
    options: [
      { label: 'Find a great friend to stand surety.', labelFn: (s, c) => { const f = surety(s, String(c.pid)); return f ? `Ask ${shortName(f)} to stand surety.` : 'Find a great friend to stand surety.'; },
        hint: () => 'The debt passes to him; you owe him instead, and he will remember he saved you (his opinion +5)', blocked: (s, c) => (!surety(s, String(c.pid)) ? 'No friend of yours (opinion 40+) is great enough.' : null),
        effect: (s, c) => { const d = debtOf(s, String(c.pid))!; const f = surety(s, d.personId)!; dropSuit(s, d.personId); d.personId = f.id; d.due = absMonth(s) + 36; d.at = absMonth(s); delete d.early; delete d.sued; addOpinion(f, 5, 'He stood surety for you'); return `${shortName(f)} puts his name to your debt${s.year >= -60 ? ', as Crassus did for Caesar' : ''}. You may go.`; } },
      { label: 'Pay what you can and go.', hint: (s, c) => (s.player.money > 0 ? `−${Math.min(s.player.money, debtOf(s, String(c.pid))!.amount).toLocaleString()} denarii toward the debt` : 'You have nothing to pay: they let you go, and the whole debt stands'),
        effect: (s, c) => { const d = debtOf(s, String(c.pid))!; const pay = Math.max(0, Math.min(s.player.money, d.amount)); d.amount -= pay; if (d.amount <= 0) clear(s, d.personId); return pay ? fx.join('You empty your strongboxes, and the agents step aside', fx.money(s, -pay)) : 'You open your strongboxes for them, one after another. The agents look into each, and step aside. The debt stands.'; } },
      { label: 'Leave anyway, by night.', hint: () => 'He will sue you on your return (a civil suit) and is your enemy (opinion −30); dignitas −3',
        effect: (s, c) => { const d = debtOf(s, String(c.pid))!; addOpinion(s.people[d.personId], -30, 'You fled his debt'); s.flags[`debtFled_${d.personId}`] = s.year; return fx.join('You ride out of the Porta Capena before dawn', fx.dignitas(s, -3)); } },
    ],
  },
};
Object.assign(EVENTS, EV);

ACTIONS.push({
  id: 'borrow', name: 'Borrow from a Great Man', category: 'social',
  desc: 'The rich lend to rising men, at a price. A third more falls due after three years, and when it does the lender may want it at a bad time. A man deep in debt may be stopped at the gate when he leaves for his province.',
  visible: (s) => player(s).senator || player(s).dignitas >= 40,
  blocked: (s) => (isPrinceps(s) ? 'You are Princeps: the treasury is yours, and no senator is your creditor.' : debts(s).length >= 3 ? 'No one lends to a man who already owes three.' : !lenders(s).length ? 'No rich man will lend to you.' : null),
  arg: { kind: 'route', label: 'From whom, and how much?', options: (s) => lenders(s).flatMap((p) => sizesOf(s, p).map((n) => ({ value: `${p.id}:${n}`, label: `${n.toLocaleString()} denarii from ${shortName(p)}`, detail: `Repay ${dueAmount(n).toLocaleString()} denarii in three years${imperialNames(s) ? '' : ', or repay in votes'}. If you fall out he may want it at a bad time. His opinion of you: ${minus(p.opinion)}.` }))) },
  run: (s, arg) => {
    const [pid, n] = String(arg).split(':');
    const amount = Number(n);
    debts(s).push({ personId: pid, amount: dueAmount(amount), due: absMonth(s) + 36, at: absMonth(s) });
    addOpinion(s.people[pid], 5, 'You came to him for money');
    return fx.join(`${shortName(s.people[pid])} lends you the money. You owe him ${dueAmount(amount).toLocaleString()} denarii in three years`, fx.money(s, amount));
  },
});
