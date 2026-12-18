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
const KINGS = [
  { name: 'Ariobarzanes', realm: 'Cappadocia' }, { name: 'Deiotarus', realm: 'Galatia' }, { name: 'Hiempsal', realm: 'Numidia' },
  { name: 'Antiochus', realm: 'Commagene' }, { name: 'Bocchus', realm: 'Mauretania' }, { name: 'Tigranes', realm: 'Sophene' },
];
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
  if (s.gameOver || !republican(s) || player(s).exiled) return;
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
  const fresh = KINGS.filter((x) => !used.includes(x.name));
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
