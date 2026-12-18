// The weeks before a trial. Once per trial, a month or three before the day, something happens out of court that
// moves the odds: the other side gets at your witness, someone offers terms to make the case go away, or the jury
// is drawn and you may strike the men who dine at your opponent's table. Every option shows how it moves your
// chance, which is carried onto the trial day.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick, clamp } from './rng';
import { shortName, player, stat, addOpinion } from './util';
import { absMonth, trialChance, CHARGES } from './courts';
import { freshName } from './acquaintances';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const opp = (s: GameState) => { const t = s.player.trial!; return s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId]; };
const edge = (s: GameState, d: number) => { const t = s.player.trial!; t.edge = (t.edge ?? 0) + d; return `your chance at trial ${d >= 0 ? '+' : '−'}${Math.round(Math.abs(d) * 100)}%, now ${pct(trialChance(s, 'self'))}`; };
const outbid = (s: GameState) => Math.round(Math.max(4_000, s.player.money * 0.04) / 500) * 500;
const leanOdds = (s: GameState) => clamp(0.4 + s.player.clients / 400, 0.4, 0.8);
const settleSum = (s: GameState) => Math.round(Math.max(10_000, s.player.money * 0.15) / 1000) * 1000;
const theirSum = (s: GameState) => { const o = opp(s); return Math.round(Math.max(15_000, (s.families[o?.familyId ?? '']?.wealth ?? 100_000) * 0.05) / 1000) * 1000; };
const strikeOdds = (s: GameState) => fx.checkChance(s, 'learning', 8);

export function courtsEveMonthly(s: GameState): void {
  const t = s.player.trial;
  if (!t || t.eve || s.pending.some((e) => e.eventId.startsWith('trial_'))) return;
  const ahead = t.year * 12 + t.month - absMonth(s);
  if (ahead < 1 || ahead > 3 || !opp(s) || !chance(s, 0.45)) return;
  t.eve = 1;
  const kinds = ['trial_witness', 'trial_jury'];
  if (t.charge !== 'civil') kinds.push('trial_terms');
  s.pending.push({ eventId: pick(s, kinds), ctx: { witness: freshName(s) } });
}

const valid = (s: GameState) => !!s.player.trial && !!opp(s);
const EV: Record<string, EventDef> = {
  trial_witness: {
    id: 'trial_witness', image: '🤫', title: () => 'A Witness Wavers', valid,
    text: (s, c) => `${String(c.witness)}, who was to swear to the facts for you, has had visitors at night: men from ${shortName(opp(s))}'s house. Your freedman says he is frightened, or he has been paid, or both. The trial is weeks away. Your chance now: ${pct(trialChance(s, 'self'))}.`,
    options: [
      { label: 'Pay him more than they did.', labelFn: (s) => `Pay him more than they did (${outbid(s).toLocaleString()} denarii).`, hint: (s) => `Certain: he stays yours. −${outbid(s).toLocaleString()} denarii`,
        blocked: (s) => (s.player.money >= outbid(s) ? null : 'You cannot outbid them.'),
        effect: (s, c) => fx.join(`${String(c.witness)} counts the coins and remembers what he saw`, fx.money(s, -outbid(s))) },
      { label: 'Send your clients to remind him where his loyalty lies.', hint: (s) => `${pct(leanOdds(s))}, better with more clients: he swears more firmly than before (+4%); otherwise the jurors hear he was threatened (−6%, popularity −2)`,
        effect: (s, c) => (chance(s, leanOdds(s)) ? fx.join(`${String(c.witness)} is suddenly very sure of everything`, edge(s, 0.04)) : fx.join(`${String(c.witness)} runs to the praetor and says he was threatened`, edge(s, -0.06), fx.popularity(s, -2))) },
      { label: 'Let him go, and build the case without him.', hint: () => 'Your chance at trial −5%',
        effect: (s, c) => fx.join(`${String(c.witness)} will not be coming`, edge(s, -0.05)) },
    ],
  },
  trial_terms: {
    id: 'trial_terms', image: '🤝', title: () => 'Terms Before Trial', valid,
    text: (s) => {
      const t = s.player.trial!;
      return t.playerRole === 'defendant'
        ? `A friend of ${shortName(opp(s))} finds you at the baths. The charge of ${CHARGES[t.charge]?.name.toLowerCase() ?? 'misconduct'} could be withdrawn, he says, if your accuser's expenses were met: ${settleSum(s).toLocaleString()} denarii. Your chance at trial now: ${pct(trialChance(s, 'self'))}.`
        : `A friend of ${shortName(opp(s))} calls at your house with a sealed purse: ${theirSum(s).toLocaleString()} denarii, if you find the evidence weaker than you thought and withdraw the charge. Your chance of a conviction now: ${pct(trialChance(s, 'self'))}.`;
    },
    options: [
      { label: 'Take the terms.', labelFn: (s) => (s.player.trial!.playerRole === 'defendant' ? `Pay ${settleSum(s).toLocaleString()} denarii and the charge is dropped.` : `Take the ${theirSum(s).toLocaleString()} denarii and drop the charge.`),
        hint: (s) => (s.player.trial!.playerRole === 'defendant' ? `Certain: no trial. −${settleSum(s).toLocaleString()} denarii; dignitas −3, for people will say you bought him off` : `Certain: no trial. +${theirSum(s).toLocaleString()} denarii; dignitas −4; his house thinks better of you (+10)`),
        blocked: (s) => (s.player.trial!.playerRole === 'defendant' && s.player.money < settleSum(s) ? 'You cannot raise the sum.' : null),
        effect: (s) => {
          const t = s.player.trial!; const o = opp(s);
          const out = t.playerRole === 'defendant'
            ? fx.join('The charge is quietly withdrawn', fx.money(s, -settleSum(s)), fx.dignitas(s, -3))
            : fx.join('You tell the praetor your witnesses have failed you', fx.money(s, theirSum(s)), fx.dignitas(s, -4), o ? `${shortName(o)}'s opinion +10` : '');
          if (o && t.playerRole === 'prosecutor') addOpinion(o, 10, 'You dropped the charge against him');
          delete s.player.trial;
          return out;
        } },
      { label: 'Refuse, and let it be known you refused.', hint: () => 'The jurors hear of it: your chance at trial +3%; your opponent’s opinion −10',
        effect: (s) => { const o = opp(s); if (o) addOpinion(o, -10, 'You refused his terms and told the Forum'); return fx.join('You repeat the offer, loudly, in the Forum', edge(s, 0.03), o ? `${shortName(o)}'s opinion −10` : ''); } },
      { label: 'Refuse quietly.', hint: () => 'Nothing changes', effect: () => 'You send the man away. The trial will go ahead' },
    ],
  },
  trial_jury: {
    id: 'trial_jury', image: '🏺', title: () => 'The Jury Is Drawn', valid,
    text: (s) => `The urn is shaken and the names of the jurors are drawn from the album. Each side may strike some of them. ${shortName(opp(s))}'s people already know which jurors owe him money; you know fewer. Your chance now: ${pct(trialChance(s, 'self'))}.`,
    options: [
      { label: 'Study the list and strike his friends.', hint: (s) => `Learning check ${pct(strikeOdds(s))}: your chance +5%, or −2% if you strike the wrong men and offend the order`,
        effect: (s) => (chance(s, strikeOdds(s)) ? fx.join('You strike five men who have dined at his table this year', edge(s, 0.05)) : fx.join('You strike the wrong men, and their friends on the benches resent it', edge(s, -0.02))) },
      { label: 'Ask your patrons and kinsmen who is safe.', hint: (s) => `Certain: your chance +${2 + Math.min(4, Math.floor(stat(player(s), 'intrigue') / 4))}%, from intrigue`,
        effect: (s) => fx.join('Your friends name the jurors to keep and the ones to strike', edge(s, (2 + Math.min(4, Math.floor(stat(player(s), 'intrigue') / 4))) / 100)) },
      { label: 'Accept the panel as drawn.', hint: () => 'Certain: your chance +1%, for the jurors like a man who trusts them', effect: (s) => fx.join('You let the urn decide', edge(s, 0.01)) },
    ],
  },
};
Object.assign(EVENTS, EV);
