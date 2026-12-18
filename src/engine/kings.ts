// Kings for clients. A great Roman had kings in his clientela: the rulers of Cappadocia, Galatia, Numidia and
// Judaea sent gifts to Pompey and Caesar and expected their patron to speak for them in the Senate when their
// thrones were questioned. A king pays every year and brings troops if you march; but he needs you at the worst
// moments, and to abandon him costs your name in every court of the East.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { isGreat } from './greatness';
import { chance, pick } from './rng';
import { log, player } from './util';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** Kings who sought a Roman patron, with the years they reigned (BC negative): only a living king can ask, and a
 *  client king's gifts end with his reign. `province`: the kingdom passed to Rome when his reign ended (Attalus left
 *  Pergamum to the Roman people in 133 BC, Nicomedes Bithynia in 74; Syracuse fell to Marcellus in 212 and became part
 *  of the province of Sicily; Numidia became Africa Nova after Thapsus, 46 BC). */
export const KINGS: { name: string; realm: string; from: number; to: number; province?: string }[] = [
  { name: 'Hiero', realm: 'Syracuse', from: -270, to: -215, province: 'part of the province of Sicily' }, { name: 'Attalus', realm: 'Pergamum', from: -241, to: -133, province: 'the province of Asia' },
  { name: 'Prusias', realm: 'Bithynia', from: -228, to: -149 }, { name: 'Masinissa', realm: 'Numidia', from: -206, to: -148 },
  { name: 'Ptolemy', realm: 'Egypt', from: -205, to: -51 }, { name: 'Ariarathes', realm: 'Cappadocia', from: -163, to: -96 },
  { name: 'Micipsa', realm: 'Numidia', from: -148, to: -118 }, { name: 'Nicomedes', realm: 'Bithynia', from: -149, to: -74, province: 'a Roman province' },
  { name: 'Bocchus', realm: 'Mauretania', from: -118, to: -80 }, { name: 'Ariobarzanes', realm: 'Cappadocia', from: -95, to: -42 },
  { name: 'Tigranes', realm: 'Sophene', from: -95, to: -55 }, { name: 'Hiempsal', realm: 'Numidia', from: -88, to: -60 },
  { name: 'Antiochus', realm: 'Commagene', from: -70, to: -38 }, { name: 'Deiotarus', realm: 'Galatia', from: -63, to: -41 },
  { name: 'Juba', realm: 'Numidia', from: -60, to: -46, province: 'the province of Africa Nova' },
];
/** The king of history whose reign is over by this year (a king of your own making, the hostage you raised, has no
 *  end written for him). */
const reignOver = (s: GameState, name: string): (typeof KINGS)[number] | undefined => { const k = KINGS.find((x) => x.name === name); return k && s.year > k.to ? k : undefined; };
/** A client king's reign has ended (or his kingdom has become a province): the clientship ends, and with it the gifts
 *  and the cavalry. Returns the line for the log, or ''. */
export function endedReign(s: GameState): string {
  const name = s.sflags.kingClient;
  const k = name && !s.sflags.kingRealm ? reignOver(s, name) : undefined; // kingRealm marks a king of your own making
  if (!k) return '';
  delete s.sflags.kingClient; delete s.sflags.kingRealm;
  return k.province
    ? `King ${k.name} of ${k.realm} is dead, and ${k.realm} is ${k.province} now: its gifts go to the treasury, not to you, and its cavalry rides for the governor.`
    : `King ${k.name} of ${k.realm} is dead. The man who holds his throne owes you nothing: no more gifts each January, and no cavalry.`;
}
export const TRIBUTE = 15_000;
const republican = (s: GameState) => s.era === 'republic' || s.era === 'crisis';
const king = (s: GameState) => (s.sflags.kingClient ? KINGS.find((k) => k.name === s.sflags.kingClient) ?? (s.sflags.kingRealm ? { name: s.sflags.kingClient, realm: s.sflags.kingRealm } : undefined) : undefined);
/** A king of your own making (the hostage you raised, engine/hostage.ts): he becomes your client if you have none. */
export function makeClientKing(s: GameState, name: string, realm: string): boolean {
  if (s.sflags.kingClient || !republican(s)) return false;
  s.sflags.kingClient = name; s.sflags.kingRealm = realm; s.flags.kingNeedAt = s.stats.monthsPlayed;
  return true;
}
const speakOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);

export function kingsMonthly(s: GameState): void {
  if (s.gameOver) return;
  // a reign that has ended ends the clientship, in any age and wherever you are
  const ended = endedReign(s);
  if (ended) log(s, ended, 'politics');
  if (!republican(s) || player(s).exiled) return;
  const k = king(s);
  if (k && s.month === 0 && s.flags.kingPaidYear !== s.year) { s.flags.kingPaidYear = s.year; log(s, fx.join(`Gifts arrive from King ${k.name} of ${k.realm}`, fx.money(s, TRIBUTE)), 'good'); } // the tribute comes whatever else the month holds
  if (s.pending.length) return;
  if (k) {
    if (s.stats.monthsPlayed - (s.flags.kingNeedAt ?? s.stats.monthsPlayed) >= 30 && chance(s, 0.05)) {
      s.flags.kingNeedAt = s.stats.monthsPlayed;
      s.pending.push({ eventId: 'king_needs', ctx: { kind: pick(s, ['brother', 'debt', 'border']) } });
    }
    return;
  }
  if (!isGreat(s) || s.flags.kingOffered !== undefined && s.year - s.flags.kingOffered < 10 || !chance(s, 0.02)) return;
  s.flags.kingOffered = s.year;
  const used = (s.sflags.kingsLost ?? '').split(',');
  const fresh = KINGS.filter((x) => !used.includes(x.name) && s.year >= x.from && s.year <= x.to);
  if (fresh.length) s.pending.push({ eventId: 'king_offer', ctx: { king: pick(s, fresh).name } });
}

const NEEDS: Record<string, string> = {
  brother: 'his brother has come to Rome with a rival claim to the throne, and a purse for the senators who will hear it',
  debt: 'the Roman bankers he owes have asked the Senate to send a legate to collect, with soldiers',
  border: 'his neighbour accuses him before the Senate of seizing three frontier towns, and wants Rome to judge',
};
const kOf = (c: Record<string, unknown>) => KINGS.find((k) => k.name === c.king)!;

const EV: Record<string, EventDef> = {
  king_offer: {
    id: 'king_offer', image: '👑', title: (_s, c) => `Envoys from ${kOf(c).realm}`,
    text: (_s, c) => `Envoys in purple and gold wait in your atrium with gifts: a cup of rock crystal, horses from his own herds, a chest of coin. King ${kOf(c).name} of ${kOf(c).realm} has heard of your victories. He asks to be counted among your clients. He will remember you every year, and if you ever need men he has cavalry. In return, when the Senate debates his throne, he will expect his patron to speak.`,
    options: [
      { label: 'Accept him as your client.', hint: () => `+${TRIBUTE.toLocaleString()} denarii every January; his cavalry adds to your army’s strength if you march; every few years he will need you in the Senate`,
        effect: (s, c) => { s.sflags.kingClient = kOf(c).name; s.flags.kingSince = s.year; s.flags.kingNeedAt = s.stats.monthsPlayed; return fx.join(`King ${kOf(c).name} is your client now. The Senate notices the horses in your stable`, fx.dignitas(s, 4), fx.standing(s, 'optimates', -3)); } },
      { label: 'Decline, politely. A Roman takes no gifts from kings.', hint: () => 'Dignitas +2; Optimates +3',
        effect: (s) => fx.join('You send the gifts back with your thanks. Cato hears of it and nods', fx.dignitas(s, 2), fx.standing(s, 'optimates', 3)) },
    ],
  },
  king_needs: {
    id: 'king_needs', image: '👑', title: (s) => `King ${king(s)?.name ?? ''} Needs You`,
    valid: (s) => !!king(s),
    text: (s, c) => { const k = king(s)!; return `An urgent letter from ${k.realm}: ${NEEDS[String(c.kind)]}. King ${k.name} reminds you, delicately, of ${Math.max(1, s.year - (s.flags.kingSince ?? s.year))} year${s.year - (s.flags.kingSince ?? s.year) > 1 ? 's' : ''} of horses and gold.`; },
    options: [
      { label: 'Speak for him in the Senate.', hint: (s) => `Oratory check ${pct(speakOdds(s))}: he keeps his throne and dignitas +3; if you fail, dignitas −3 and Optimates −5, and he wonders what he paid for`,
        effect: (s) => (chance(s, speakOdds(s)) ? fx.join('You speak for an hour of Rome’s friends and Rome’s honour. The Senate confirms him', fx.dignitas(s, 3)) : fx.join('Your speech is heard in silence and voted down. He keeps his throne by luck, not by you', fx.dignitas(s, -3), fx.standing(s, 'optimates', -5))) },
      { label: 'Buy the senators who matter.', hint: () => 'Costs 25,000 denarii. Certain: he keeps his throne. Bribery exposure +5',
        blocked: (s) => (s.player.money < 25_000 ? 'You need 25,000 denarii.' : null),
        effect: (s) => { s.player.bribeRisk += 5; return fx.join('Twenty senators find the king’s cause just', fx.money(s, -25_000), 'bribery exposure +5'); } },
      { label: 'Abandon him. Kings come and go.', hint: () => 'He is no longer your client: no more gifts, no cavalry. Dignitas −5: the East hears what your friendship is worth',
        effect: (s) => { const k = king(s)!; s.sflags.kingsLost = [...(s.sflags.kingsLost ?? '').split(',').filter(Boolean), k.name].join(','); delete s.sflags.kingClient; delete s.sflags.kingRealm; return fx.join(`King ${k.name} loses his case and his throne. Every king from the Euphrates to the Ocean takes note`, fx.dignitas(s, -5)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
