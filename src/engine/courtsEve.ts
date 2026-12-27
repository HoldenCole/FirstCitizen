// The weeks before a trial. Once per trial, a month or three before the day, something happens out of court that
// moves the odds: the other side gets at your witness, someone offers terms to make the case go away, or the jury
// is drawn and you may strike the men who dine at your opponent's table. Every option shows how it moves your
// chance, which is carried onto the trial day.
import { imperialNames } from './factionNames';
import { tellingDeed } from './natura';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick, clamp } from './rng';
import { shortName, player, stat, addOpinion } from './util';
import { absMonth, trialChance, CHARGES } from './courts';
import { freshName } from './acquaintances';
import * as fx from './effects';
import { addBond, bonded, bonds } from './bonds';
import { courtKind, forBench } from './bench';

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
  if (!s.player.inRome && !player(s).exiled) return; // out of court is still in Rome: he hears of nothing in his province (R701b)
  const ahead = t.year * 12 + t.month - absMonth(s);
  if (ahead < 1 || ahead > 3 || !opp(s) || !chance(s, 0.45)) return;
  t.eve = 1;
  // the past comes to court: a man you wronged offers to testify against you, or a man you helped offers to stand by you
  const grudge = t.playerRole === 'defendant' ? marked(s, (v) => v <= -20) : undefined;
  // a sworn friend or a man you owe comes before anyone else
  const sworn = bonds(s).filter((b) => b.broken === undefined && b.kind !== 'gratia' && s.people[b.pid]?.alive && b.pid !== t.prosecutorId && b.pid !== t.defendantId)[0];
  const friend = sworn ? { p: s.people[sworn.pid], why: `You are bound to him: ${sworn.why}` } : marked(s, (v) => v >= 20);
  if (grudge && chance(s, 0.6)) { s.pending.push({ eventId: 'trial_grudge', ctx: { pid: grudge.p.id, why: grudge.why } }); return; }
  if (friend && t.playerRole === 'defendant' && chance(s, 0.4)) { s.pending.push({ eventId: 'trial_friend', ctx: { pid: friend.p.id, why: friend.why } }); return; }
  const kinds = ['trial_witness'];
  // a civil suit is heard by one judge: there is no urn, no album and no panel to strike from
  // nobody pays a purse to be rid of an accuser who will lose, or pays the same one twice (R848)
  const terms = t.playerRole === 'defendant' || (trialChance(s, 'self') >= 0.25 && !opp(s)!.opMods?.some((m) => m.r === DROPPED));
  if (t.charge !== 'civil') kinds.push(...(courtKind(s) === 'jury' ? ['trial_jury'] : []), ...(terms ? ['trial_terms'] : []));
  if (t.charge !== 'civil' && t.playerRole === 'defendant') kinds.push('trial_slaves');
  if (t.playerRole === 'defendant') kinds.push('trial_laudatores');
  s.pending.push({ eventId: pick(s, kinds), ctx: { witness: freshName(s) } });
}

/** The man who remembers most strongly something you did to him (or for him), not the other party to the trial. */
function marked(s: GameState, test: (v: number) => boolean): { p: Person; why: string } | undefined {
  const t = s.player.trial!;
  let best: { p: Person; why: string; v: number } | undefined;
  for (const p of Object.values(s.people)) {
    if (!p.alive || p.exiled || p.gender !== 'm' || p.familyId === s.playerFamilyId || p.id === s.playerId || p.id === t.prosecutorId || p.id === t.defendantId) continue;
    // what he feels now, and the great deeds he has kept for years, if he still feels that way about you
    const kept = tellingDeed(s, p);
    for (const m of [...(p.opMods ?? []), ...(kept ? [kept] : [])]) if (/^you /i.test(m.r) && test(m.v) && (!best || Math.abs(m.v) > Math.abs(best.v))) best = { p, why: m.r, v: m.v };
  }
  return best && { p: best.p, why: best.why };
}
const lower = (r: string) => r.charAt(0).toLowerCase() + r.slice(1);
const amendCost = (s: GameState) => Math.round(Math.max(5_000, s.player.money * 0.05) / 500) * 500;
const silenceCost = (s: GameState) => Math.round(amendCost(s) * 0.6 / 500) * 500;
export const SILENCE_RISK = 0.25;
export const MANUMIT = 3000;
export const BREAKS = 0.35;
const voice = (s: GameState, c: Record<string, unknown>, side: 'for' | 'against') => { const t = s.player.trial!; (t.voices ??= []).push({ id: String(c.pid), side }); };
const discreditOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 8);

const DROPPED = 'You dropped the charge against him';
const valid = (s: GameState) => !!s.player.trial && !!opp(s);
const EV: Record<string, EventDef> = {
  trial_grudge: {
    id: 'trial_grudge', image: '🐍', title: (s, c) => `${shortName(s.people[String(c.pid)])} Remembers`,
    valid: (s, c) => valid(s) && !!s.people[String(c.pid)]?.alive,
    text: (s, c) => `Your freedman brings bad news. ${shortName(s.people[String(c.pid)])} has gone to your accuser and offered to testify against you. He has not forgotten: ${lower(String(c.why))}. Your chance now: ${pct(trialChance(s, 'self'))}.`,
    options: [
      { label: 'Go to him yourself and make amends.', hint: (s) => `−${amendCost(s).toLocaleString()} denarii; dignitas −3; his opinion +30; he stays home`,
        blocked: (s) => (s.player.money < amendCost(s) ? 'You cannot make amends you cannot pay for.' : null),
        effect: (s, c) => { const p = s.people[String(c.pid)]; addOpinion(p, 30, 'You came to him and made amends'); return fx.join(`You sit in ${shortName(p)}'s atrium like a client until he sees you. In the end he takes your hand`, fx.money(s, -amendCost(s)), fx.dignitas(s, -3)); } },
      { label: 'Send a freedman with a purse to buy his silence.', hint: (s) => `−${silenceCost(s).toLocaleString()} denarii; bribery exposure +6; ${pct(SILENCE_RISK)} he takes it and speaks anyway (−8%)`,
        blocked: (s) => (s.player.money < silenceCost(s) ? 'You cannot afford his price.' : null),
        effect: (s, c) => {
          const cost = fx.money(s, -silenceCost(s));
          s.player.bribeRisk += 6;
          if (chance(s, SILENCE_RISK)) { voice(s, c, 'against'); return fx.join(`${shortName(s.people[String(c.pid)])} keeps the purse, and tells the court who sent it`, cost, 'bribery exposure +6', edge(s, -0.08)); }
          return fx.join(`The purse comes back empty and ${shortName(s.people[String(c.pid)])} discovers business in Campania`, cost, 'bribery exposure +6');
        } },
      { label: 'Discredit him before he speaks.', hint: (s) => `Intrigue check ${pct(discreditOdds(s))}: his testimony is worthless (his opinion −15). If it fails, the jurors see a man with something to hide (your chance −8%)`,
        effect: (s, c) => (chance(s, discreditOdds(s)) ? (addOpinion(s.people[String(c.pid)], -15, 'You slandered him before your trial'), fx.join(`By the trial, every juror has heard about ${shortName(s.people[String(c.pid)])}'s debts and his grudge`, 'his opinion −15')) : (voice(s, c, 'against'), fx.join('Your agents are clumsy, and he tells the court about them too', edge(s, -0.08)))) },
      { label: 'Let him say what he likes.', hint: () => 'His testimony weighs against you: −5%', effect: (s, c) => { voice(s, c, 'against'); return fx.join(`${shortName(s.people[String(c.pid)])} will speak against you`, edge(s, -0.05)); } },
    ],
  },
  trial_friend: {
    id: 'trial_friend', image: '🤝', title: (s, c) => `${shortName(s.people[String(c.pid)])} Stands by You`,
    valid: (s, c) => valid(s) && !!s.people[String(c.pid)]?.alive,
    text: (s, c) => `${shortName(s.people[String(c.pid)])} calls at your house. He has heard about the trial, and he has not forgotten either: ${lower(String(c.why))}. He offers to sit on your benches in mourning grey and speak to your character, whatever it costs him with your opponents. Your chance now: ${pct(trialChance(s, 'self'))}.`,
    options: [
      { label: 'Accept, gratefully.', hint: (s, c) => `Certain: your chance +5%; ${bonded(s, String(c.pid), 'beneficium') ? 'he owed you, and this repays it' : 'you owe him (gratia)'}`,
        effect: (s, c) => { voice(s, c, 'for'); const pid = String(c.pid); if (bonded(s, pid, 'beneficium')) { s.player.bonds = (s.player.bonds ?? []).filter((b) => !(b.pid === pid && b.kind === 'beneficium' && b.broken === undefined)); return fx.join(`${shortName(s.people[pid])} will stand by you. "Now we are quits," he says`, edge(s, 0.05), 'his debt to you is repaid'); } addBond(s, 'gratia', pid, 'he stood by you at your trial'); return fx.join(`${shortName(s.people[pid])} will stand by you`, edge(s, 0.05), 'you owe him (gratia)'); } },
      { label: 'Spare him: this is your quarrel, not his.', hint: () => 'His opinion +15; dignitas +2, for a man who fights alone; nothing changes at trial', effect: (s, c) => { addOpinion(s.people[String(c.pid)], 15, 'You spared him your quarrel'); return fx.join('He argues, and then embraces you', 'his opinion +15', fx.dignitas(s, 2)); } },
    ],
  },
  trial_witness: {
    id: 'trial_witness', image: '🤫', title: () => 'A Witness Wavers', valid,
    text: (s, c) => `${String(c.witness)}, who was to swear to the facts for you, has had visitors at night: men from ${shortName(opp(s))}'s house. Your freedman says he is frightened, or he has been paid, or both. The trial is close. Your chance now: ${pct(trialChance(s, 'self'))}.`,
    options: [
      { label: 'Pay him more than they did.', labelFn: (s) => `Pay him more than they did (${outbid(s).toLocaleString()} denarii).`, hint: (s) => `Certain: he stays yours. −${outbid(s).toLocaleString()} denarii`,
        blocked: (s) => (s.player.money >= outbid(s) ? null : 'You cannot outbid them.'),
        effect: (s, c) => fx.join(`${String(c.witness)} counts the coins and remembers what he saw`, fx.money(s, -outbid(s))) },
      { label: 'Send your clients to remind him where his loyalty lies.', hint: (s) => `${pct(leanOdds(s))}, better with more clients: he swears more firmly than before (your chance +4%); otherwise the jurors hear he was threatened (your chance −6%, popularity −2)`,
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
          if (o && t.playerRole === 'prosecutor') addOpinion(o, 10, DROPPED);
          delete s.player.trial;
          return out;
        } },
      { label: 'Refuse, and let it be known you refused.', hint: () => 'The jurors hear of it: your chance at trial +3%; your opponent’s opinion −10',
        effect: (s) => { const o = opp(s); if (o) addOpinion(o, -10, 'You refused his terms and told the Forum'); return fx.join('You repeat the offer, loudly, in the Forum', edge(s, 0.03), o ? `${shortName(o)}'s opinion −10` : ''); } },
      { label: 'Refuse quietly.', hint: () => 'Nothing changes', effect: () => 'You send the man away. The trial will go ahead' },
    ],
  },
  // A slave could testify against his master only under torture, and the prosecution could demand it; a master who
  // would not hand them over looked guilty. Milo freed the slaves who had been with him at Bovillae, so that no one
  // could put them to the question: as freedmen, they were beyond it (Cicero, pro Milone 57).
  trial_slaves: {
    id: 'trial_slaves', image: '⛓', title: () => 'The Prosecution Demands Your Slaves', valid,
    text: (s) => `${imperialNames(s)
      ? `${shortName(opp(s))} has asked for the slaves of your household who were with you at the time. The old law forbids torturing a slave against his own master, so the prosecution has found the new way round it: the slaves are to be sold to the public treasury, and as public property put to the question.`
      : `${shortName(opp(s))} has called on you to offer the slaves of your household who were with you at the time for questioning under torture. The law will not let a slave be tortured against his master unless the master offers him; so the prosecutor does not ask the praetor, he asks you, in front of the jury, and lets them think about what a refusal would mean.`} What a slave says on the rack is evidence, the jurists say, because he cannot be lying for his master. What he says to make it stop is another matter. Your chance now: ${pct(trialChance(s, 'self'))}.`,
    options: [
      { label: 'Free them first, so that no one can put them to the question.', hint: () => `−${MANUMIT.toLocaleString()} denarii (the manumission tax, and their peculium); your chance +4%; dignitas −2 (everyone asks why you were afraid of what they would say)`,
        blocked: (s) => (s.player.money < MANUMIT ? 'Not enough money' : null),
        effect: (s) => fx.join('You stand them before the praetor and touch each with the rod. As freedmen they cannot be tortured. The prosecutor tells the jury what that means.', fx.money(s, -MANUMIT), edge(s, 0.04), fx.dignitas(s, -2)) },
      { label: 'Hand them over: they have nothing to hide.', hint: () => `${pct(1 - BREAKS)} they say nothing against you, and that is strong evidence for you (your chance +6%); ${pct(BREAKS)} one of them says what the torturer wants (your chance −10%)`,
        effect: (s) => (chance(s, BREAKS) ? fx.join('On the second day your steward\'s boy screams out whatever he thinks they want to hear. The prosecution writes it all down.', edge(s, -0.1)) : fx.join('They say the same thing on the rack that they said at home, and the jurors notice.', edge(s, 0.06))) },
      { label: 'Refuse: no Roman hands his household to the torturer.', hint: () => 'Your chance −5% (the jury takes refusal as a confession)', effect: (s) => fx.join('You refuse. The prosecutor turns to the jury and says nothing at all, for a long time.', edge(s, -0.05)) },
    ],
  },
  trial_jury: {
    id: 'trial_jury', image: '🗳', title: () => 'The Jury Is Drawn', valid,
    text: (s) => `The urn is shaken and the names of the jurors are drawn from the album. Each side may strike some of them. ${shortName(opp(s))}'s people already know which jurors owe him money; you know fewer. Your chance now: ${pct(trialChance(s, 'self'))}.`,
    options: [
      { label: 'Study the list and strike his friends.', hint: (s) => `Learning check ${pct(strikeOdds(s))}: your chance +5%, or −2% if you strike the wrong men and offend the order`,
        effect: (s) => (chance(s, strikeOdds(s)) ? fx.join('You strike five men who have dined at his table this year', edge(s, 0.05)) : fx.join('You strike the wrong men, and their friends on the benches resent it', edge(s, -0.02))) },
      { label: 'Ask your patrons and kinsmen who is safe.', hint: (s) => `Influence −4; certain: your chance +${2 + Math.min(4, Math.floor(stat(player(s), 'intrigue') / 4))}%, from intrigue`,
        effect: (s) => fx.join('Your friends name the jurors to keep and the ones to strike', (s.player.influence = Math.max(0, s.player.influence - 4), 'influence −4'), edge(s, (2 + Math.min(4, Math.floor(stat(player(s), 'intrigue') / 4))) / 100)) },
      { label: 'Accept the panel as drawn.', hint: () => 'Certain: your chance +2% and dignitas +1, for the jurors like a man who trusts them', effect: (s) => fx.join('You let the urn decide', edge(s, 0.02), fx.dignitas(s, 1)) },
    ],
  },
};
forBench(EV); // a civil suit has a judge, not a jury
Object.assign(EVENTS, EV);
