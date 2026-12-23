// The scenes of the great man's ledger (state and vote tally in engine/dynastState.ts).
import { listOf, monthsBehind } from './exitusState';
import { sharedLines, sharedWith } from './una';
import { inWords } from './house';
import { imperialNames } from './factionNames';
import type { Faction, GameState } from './types';
import { sullaInTheEast } from './sullaAway';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { addOpinion, age, gentes, log, player, shortName } from './util';
import { TOGA_AGE } from './childState';
import { dynastNow, dynastsNow, ledger, moveLedger, myDynast, rivalDynast, turns } from './dynastState';
import { rivals } from './rivalState';
import { inRomeNow } from './presence';

/** The faction his law offends. */
const other = (s: GameState): Faction => (myDynast(s)?.faction === 'optimates' ? 'populares' : 'optimates');

const CALLS = [
  { key: 'law', ask: 'wants your voice and your clients for his law in the assembly', cost: (s: GameState) => `${other(s)} −3`, pay: (s: GameState) => fx.standing(s, other(s), -3) },
  { key: 'loan', ask: 'is short of ready money for his games and asks for a loan of 10,000, on his word', cost: () => '−10,000 denarii', pay: (s: GameState) => fx.money(s, -10_000) },
  { key: 'accuse', ask: 'wants a man of his enemies charged in the courts, and wants your name on the charge', cost: () => 'stress +6; dignitas −2', pay: (s: GameState) => fx.join(fx.stress(s, 6), fx.dignitas(s, -2)) },
];

export function dynastMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || age(s, pc) < Math.max(TOGA_AGE, 22) || imperialNames(s) || s.princepsId === s.playerId || (s.era === 'civil_war' && s.sflags.cwRebel === s.playerId)) return;
  const mine = s.people[s.sflags.dynastOf ?? ''];
  if (mine && !myDynast(s)) { log(s, `${shortName(mine)} is gone, and with him the account you kept.`, 'event'); delete s.sflags.dynastOf; delete s.flags.dynastLedger; return; }
  // a rival house goes to a great man of its own
  if (!rivalDynast(s) && chance(s, 0.01)) {
    const r = rivals(s)[0]; const other = dynastsNow(s).filter((p) => p.id !== myDynast(s)?.id);
    if (r && other.length) { const g = pick(s, other); s.sflags.rivalDynastFam = r.famId; s.sflags.rivalDynastOf = g.id; log(s, `The ${gentes(s.families[r.famId].nomen)} have gone over to ${shortName(g)}. His men will canvass against you (votes −2) while they stand with him.`, 'bad'); }
  }
  if (s.flags.dynastAt !== undefined && s.stats.monthsPlayed - s.flags.dynastAt < 14) return;
  if (!chance(s, 0.05)) return;
  const d = myDynast(s);
  if (!d) {
    const g = dynastNow(s);
    if (!g || (s.flags.dynastRefused && s.year - s.flags.dynastRefused < 6)) return;
    s.flags.dynastAt = s.stats.monthsPlayed;
    s.pending.push({ eventId: 'dynast_offer', ctx: { pid: g.id } });
    return;
  }
  if (sullaInTheEast(s, d)) return; // he is with his army in Greece, and asks nothing of a man in Rome
  s.flags.dynastAt = s.stats.monthsPlayed;
  if (ledger(s) >= 1 && chance(s, 0.4)) { s.pending.push({ eventId: 'dynast_ask', ctx: {} }); return; }
  const c = pick(s, CALLS);
  s.pending.push({ eventId: 'dynast_call', ctx: { key: c.key } });
}

/** The offer to a man he knows already, his pupil for years or his friend (R542): '' for a stranger. */
function known(s: GameState, c: Record<string, string | number>): string {
  const p = s.people[String(c.pid)];
  if (!p || p.opinion < 0) return '';
  const n = monthsBehind(s, p.id), young = listOf(s, 'exi_mag').includes(p.id) || s.sflags.tiroPatron === p.id;
  if (!young && n < 6 && p.opinion < 40 && !(p.opinion >= 20 && sharedWith(s, p).some((x) => x.v >= 8))) return '';
  const old = young ? 'You were the young man at his heels when he went down to the Forum.' : n >= 6 ? `You have walked behind him to the Forum on more mornings than either of you has counted${n >= 24 ? `, ${inWords(Math.min(30, Math.round(n / 12)))} years of them` : ''}.` : '';
  const asks = inRomeNow(s, p) ? 'Tonight, when the others are being helped into their cloaks, he keeps you by the door.' : 'Now there is a letter from him, and it is in his own hand to the end.';
  return `${shortName(p)} is the greatest man in Rome, and he does not need to be told who you are. ${[old, sharedLines(s, p, 1)].filter(Boolean).join(' ')}\n\n${asks} He has never asked it before, he says, because he had supposed that it was understood: he would like you to be known as his man. You both know what it means. His men canvass for you and his favour opens doors, and when he calls, you come.`;
}

const EV: Record<string, EventDef> = {
  dynast_offer: {
    id: 'dynast_offer', image: '🦅', title: (s, c) => (known(s, c) ? `${shortName(s.people[String(c.pid)])} Asks You Himself` : `The Friendship of ${shortName(s.people[String(c.pid)])}`),
    valid: (s, c) => !!s.people[String(c.pid)]?.alive && !myDynast(s),
    text: (s, c) => known(s, c) || `${shortName(s.people[String(c.pid)])} is the greatest man in Rome, and his freedman has come to say that his master would be glad to count you among his friends. Everyone knows what it means: his men canvass for you and his favour opens doors, and when he calls, you come.`,
    options: [
      { label: 'Accept. Become one of his men.', hint: (s, c) => `His friends canvass for you in every election (votes +2, +4 once he owes you 2; −2 if you fall 3 into his debt); he will call on you, and you on him. ${shortName(s.people[String(c.pid)])} +15`,
        effect: (s, c) => { const p = s.people[String(c.pid)], knew = known(s, c); s.sflags.dynastOf = p.id; s.flags.dynastLedger = 0; addOpinion(p, 15, 'You became one of my men'); return fx.join(knew ? 'His doorkeeper has known you for years, and nothing changes at the door. But his steward writes your name in another book' : inRomeNow(s, p) ? `You go to ${shortName(p)}'s morning reception, and are taken in ahead of the line` : `He is not in Rome. You write to him, and his freedman carries the letter; the answer has your name in it twice, in ${shortName(p)}'s own hand`, `${shortName(p)} +15`); } },
      { label: 'Stay your own man.', hint: (s, c) => `Dignitas +1; ${shortName(s.people[String(c.pid)])} −5`, effect: (s, c) => { const p = s.people[String(c.pid)]; s.flags.dynastRefused = s.year; addOpinion(p, -5, 'You declined my friendship'); return fx.join('You send back a courteous letter that says nothing', fx.dignitas(s, 1), `${shortName(p)} −5`); } },
    ],
  },
  dynast_call: {
    id: 'dynast_call', image: '📨', title: () => 'The Great Man Calls',
    valid: (s) => !!myDynast(s),
    text: (s, c) => `A letter under ${shortName(myDynast(s)!)}'s seal: he ${CALLS.find((x) => x.key === c.key)!.ask}. ${ledger(s) > 0 ? `He owes you ${turns(ledger(s))}; he has not forgotten.` : ledger(s) < 0 ? `You owe him ${turns(-ledger(s))}, and he knows it.` : 'Your account with him stands even.'}`,
    options: [
      { label: 'Do as he asks.', hint: (s, c) => `${CALLS.find((x) => x.key === c.key)!.cost(s)}; his ledger +1`,
        blocked: (s, c) => (c.key === 'loan' && s.player.money < 10_000 ? 'You need 10,000 denarii' : null),
        effect: (s, c) => fx.join('It is done, and his freedman writes it down', CALLS.find((x) => x.key === c.key)!.pay(s), moveLedger(s, 1)) },
      { label: 'Find an excuse.', hint: () => 'His ledger −2; at 3 in his debt his men stop canvassing for you and work against you', effect: (s) => fx.join('He reads your letter twice, and puts it aside', moveLedger(s, -2)) },
      { label: 'Break with him.', hint: (s) => `The friendship ends; ${shortName(myDynast(s)!)} −25; dignitas +2 among those who fear him`, effect: (s) => { const p = myDynast(s)!; addOpinion(p, -25, 'You broke with me'); delete s.sflags.dynastOf; delete s.flags.dynastLedger; s.flags.dynastRefused = s.year; return fx.join(`You return his letter unopened. Rome talks of nothing else for a week`, `${shortName(p)} −25`, fx.dignitas(s, 2)); } },
    ],
  },
  dynast_ask: {
    id: 'dynast_ask', image: '🤝', title: () => 'What He Owes You',
    valid: (s) => !!myDynast(s) && ledger(s) >= 1,
    text: (s) => `${shortName(myDynast(s)!)} owes you ${turns(ledger(s))}, and ${inRomeNow(s, myDynast(s)!) ? 'this morning he is in a generous temper. A word now would be heard.' : 'though he is away, the freedman who keeps his affairs in Rome has a letter from him in a generous temper. A word now would reach him.'}`,
    options: [
      { label: 'Ask for money for your next campaign.', hint: (s) => `+8,000 denarii; his ledger −1${ledger(s) === 2 ? '; his canvassers fall back from +4 to +2' : ''}`, effect: (s) => fx.join('A banker brings it in the afternoon, with no paper', fx.money(s, 8000), moveLedger(s, -1)) },
      { label: 'Ask him to speak for you in the Senate.', hint: (s) => `Influence +6; dignitas +2; his ledger −1${ledger(s) === 2 ? '; his canvassers fall back from +4 to +2' : ''}`, effect: (s) => fx.join(inRomeNow(s, myDynast(s)!) ? 'He names you in the House as a man of the future' : 'His letter is read in the House, and it names you as a man of the future', fx.influence(s, 6), fx.dignitas(s, 2), moveLedger(s, -1)) },
      { label: 'Ask nothing. Let the debt grow.', hint: (s) => `Nothing now; his men keep canvassing (votes +${ledger(s) >= 2 ? 4 : 2})`, effect: (s) => (inRomeNow(s, myDynast(s)!) ? 'You say only that you are glad to see him well' : 'You write only that you are glad to hear he is well') },
    ],
  },
};
Object.assign(EVENTS, EV);
