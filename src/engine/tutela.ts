// The guardianship. When a friend died leaving a young son, his will might name you tutor: you held the boy's estate
// until he came of age, managed it, and answered for it. At the end the ward could sue his guardian for the account
// (actio tutelae), and a guardian found to have stolen was infamis for life. It was a duty of friendship and a
// famous temptation: the Twelve Tables already allowed a suit against a guardian "suspected" of plunder, and Roman
// literature is full of wicked tutors. The boy who grew up rich remembered who had kept him so.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { addOpinion, age, player, shortName } from './util';
import { addBond } from './bonds';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const COMES_OF_AGE = 14; // tutela ended at puberty; a curator served from 14 to 25 (lex Plaetoria)
export const ward = (s: GameState): Person | undefined => { const p = s.people[s.sflags.tutelaOf ?? '']; return p?.alive ? p : undefined; };
const wardEstate = (s: GameState, b: Person) => Math.max(10_000, Math.min(60_000, Math.round((s.families[b.familyId]?.wealth ?? 200_000) * 0.1 / 1000) * 1000));
const estate = (s: GameState) => s.flags.tutelaEstate ?? 20_000;
export const skimSum = (s: GameState) => Math.round(estate(s) * 0.06 / 100) * 100;
export const auditOdds = (s: GameState) => clamp(((s.flags.tutelaSkim ?? 0) / estate(s)) * 3, 0, 0.9);

export function tutelaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled) return;
  const w = ward(s);
  if (s.sflags.tutelaOf && !w) { delete s.sflags.tutelaOf; delete s.flags.tutelaSkim; delete s.flags.tutelaEstate; return; }
  if (w) {
    if (s.pending.length) return;
    if (age(s, w) >= COMES_OF_AGE) { s.pending.push({ eventId: 'tutela_account', ctx: {} }); return; }
    if (s.month === 0 && s.flags.tutelaYear !== s.year && (s.year - (s.flags.tutelaSince ?? s.year)) % 2 === 1) { s.flags.tutelaYear = s.year; s.pending.push({ eventId: 'tutela_year', ctx: {} }); }
    return;
  }
  if (s.pending.length || age(s, pc) < 30 || (s.flags.tutelaOffered && s.year - s.flags.tutelaOffered < 15)) return;
  // a friend died this year, leaving a boy
  const dead = Object.values(s.people).find((p) => !p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && (p.deathYear ?? -1e9) === s.year && p.opinion >= 40
    // a Princeps' sons and the great men of the histories have their guardians named by history, not by you
    && !p.hist && p.id !== s.princepsId && (!s.princepsId || p.familyId !== s.people[s.princepsId]?.familyId));
  if (!dead) return;
  const boy = Object.values(s.people).find((p) => p.alive && p.fatherId === dead.id && p.gender === 'm' && age(s, p) >= 3 && age(s, p) <= 10 && !p.hist);
  if (!boy || !chance(s, 0.5)) return;
  s.flags.tutelaOffered = s.year;
  s.pending.push({ eventId: 'tutela_named', ctx: { dead: dead.id, boy: boy.id } });
}

const EV: Record<string, EventDef> = {
  tutela_named: {
    id: 'tutela_named', image: '📜', title: () => 'Named in a Dead Friend\'s Will',
    valid: (s, c) => !!s.people[String(c.boy)]?.alive,
    text: (s, c) => { const d = s.people[String(c.dead)]; const b = s.people[String(c.boy)]; return `${shortName(d)}'s will has been opened before witnesses, and your name is in it: guardian of his son ${shortName(b)}, who is ${age(s, b)}, until the boy comes of age. The estate is worth perhaps ${(wardEstate(s, b) / 1000).toLocaleString()} thousand denarii, all of it to pass through your hands. You may decline; most men would not dare.`; },
    options: [
      { label: 'Accept the guardianship.', hint: () => `Every second January you decide how to manage the boy's estate; at ${COMES_OF_AGE} he takes the account from you, and remembers what he finds. Dignitas +2`,
        effect: (s, c) => { const b = s.people[String(c.boy)]; s.sflags.tutelaOf = b.id; s.flags.tutelaSince = s.year; s.flags.tutelaSkim = 0; s.flags.tutelaEstate = wardEstate(s, b); addOpinion(b, 10, 'You took up his guardianship'); return fx.join(`You go to the dead man's house and take the boy's hand in front of his mother. The accounts come to your study in three chests.`, fx.dignitas(s, 2), `${shortName(b)}'s opinion +10`); } },
      { label: 'Decline: the burden is too great.', hint: () => 'The praetor names another; the dead man\'s house thinks less of you (relation −8)',
        effect: (s, c) => { const f = s.families[s.people[String(c.boy)].familyId]; if (f) f.relation = clamp(f.relation - 8, -100, 100); return 'You plead your own affairs. The praetor names a cousin of the boy\'s mother.'; } },
    ],
  },
  tutela_year: {
    id: 'tutela_year', image: '🧮', title: () => 'Your Ward\'s Accounts',
    valid: (s) => !!ward(s),
    text: (s) => { const w = ward(s)!; return `${shortName(w)} is ${age(s, w)} now. His estate, ${estate(s).toLocaleString()} denarii on the books, sits in your study in its own chests and ledgers. His steward has a proposal for the rents; a banker you know has an opportunity; and it would be very easy, and very usual, for a little of the boy's money to stay with the man doing all the work.${(s.flags.tutelaSkim ?? 0) > 0 ? ` (${(s.flags.tutelaSkim ?? 0).toLocaleString()} has already stayed.)` : ''}`; },
    options: [
      { label: 'Manage it as if it were sacred.', hint: () => 'Stress +3; the boy\'s opinion +5',
        effect: (s) => { const w = ward(s)!; addOpinion(w, 5, 'You kept his estate honestly'); return fx.join('You go through every ledger yourself and sign every lease. It takes weeks.', fx.stress(s, 3), `${shortName(w)}'s opinion +5`); } },
      { label: 'Keep a guardian\'s share for yourself.', labelFn: (s) => `Keep a guardian's share for yourself (${skimSum(s).toLocaleString()} denarii).`,
        hint: (s) => `+${skimSum(s).toLocaleString()} denarii now; at his coming of age the chance he finds it rises to ${pct(clamp(((s.flags.tutelaSkim ?? 0) + skimSum(s)) / estate(s) * 3, 0, 0.9))}`,
        effect: (s) => { const n = skimSum(s); s.flags.tutelaSkim = (s.flags.tutelaSkim ?? 0) + n; return fx.join('A few rents are entered a little lower than they were paid. Nobody will ever notice; probably.', fx.money(s, n)); } },
      { label: 'Invest it boldly with your banker.', hint: () => '50%: the estate grows by a fifth (the boy\'s opinion +8); 50%: it shrinks by a fifth, and that too will be in the account',
        effect: (s) => { const w = ward(s)!; const e = estate(s); if (chance(s, 0.5)) { s.flags.tutelaEstate = Math.round(e * 1.2); addOpinion(w, 8, 'You grew his estate'); return `The venture pays. The boy's estate stands at ${s.flags.tutelaEstate.toLocaleString()} denarii; ${shortName(w)}'s opinion +8`; } s.flags.tutelaEstate = Math.round(e * 0.8); s.flags.tutelaSkim = (s.flags.tutelaSkim ?? 0) + Math.round(e * 0.1); return `The ship goes down off Sardinia. The estate stands at ${s.flags.tutelaEstate.toLocaleString()} denarii, and the loss will look like theft in the account`; } },
    ],
  },
  tutela_account: {
    id: 'tutela_account', image: '⚖', title: () => 'The Account of the Guardianship',
    valid: (s) => !!ward(s),
    text: (s) => { const w = ward(s)!; return `${shortName(w)} has taken the toga of manhood, and with it his estate. He comes to your house with his own advocate, very correct, to receive the account of your guardianship. ${(s.flags.tutelaSkim ?? 0) > 0 ? 'You know what is in the ledgers. The question is whether his advocate will.' : 'There is nothing in the ledgers you would not show his father.'}`; },
    options: [
      { label: 'Hand over the ledgers.', hint: (s) => ((s.flags.tutelaSkim ?? 0) > 0 ? `${pct(auditOdds(s))} his advocate finds the gap: you repay double (−${((s.flags.tutelaSkim ?? 0) * 2).toLocaleString()} denarii), dignitas −10, and his opinion of you −60 for life; otherwise he thanks you as a son would (his opinion +30, and he is bound to you: beneficium)` : 'He thanks you as a son would: his opinion +30, and he is bound to you (beneficium)'),
        effect: (s) => {
          const w = ward(s)!; const skim = s.flags.tutelaSkim ?? 0; const odds = auditOdds(s);
          delete s.sflags.tutelaOf; delete s.flags.tutelaSkim; delete s.flags.tutelaEstate;
          if (skim > 0 && fx.roll(s, odds)) {
            addOpinion(w, -60, 'You robbed him as his guardian');
            return fx.join(`His advocate puts his finger on the lower rents, one after another. You repay it twice over to keep it out of court; ${shortName(w)} leaves without taking your hand.`, fx.money(s, -skim * 2), fx.dignitas(s, -10), `${shortName(w)}'s opinion −60`);
          }
          addOpinion(w, 30, 'You kept his estate as a father would'); addBond(s, 'beneficium', w.id, 'you kept his estate whole as his guardian');
          return fx.join(`${shortName(w)} signs the release, then embraces you. "My father chose well," he says.`, `${shortName(w)}'s opinion +30`, 'he owes you (beneficium)');
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
