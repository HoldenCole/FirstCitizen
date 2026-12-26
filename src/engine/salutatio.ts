// The morning salutatio: at dawn your atrium fills with clients in their togas, as many as your rank can draw.
// Each morning one of them asks for something: help with a lawsuit, a loan, a post for his son, a dowry. Grant it
// and he is yours, by name, and comes back years later (engine/acquaintances.ts) with votes, men or warnings.
// Refuse him, and he remembers that too. The faces repeat: a man you helped before may come again.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, pick } from './rng';
import { age, player, rankOf } from './util';
import { freshName, howOf, list, meet, stillAbout, tradesOf } from './acquaintances';
import { isWard } from './childState';
import { tell, tellAge, told } from './told';
import { ASK_WORDS, BASKET, TURNED_AWAY } from '../data/toldTexts';
import * as fx from './effects';
import { sceneLevel, sceneNums } from './sceneRules';
import { dayInstead } from './cotidieState';

type Ask = 'lawsuit' | 'loan' | 'post' | 'dowry' | 'creditor';
const ASKS: Record<Ask, { ask: string; cost: (s: GameState) => { money?: number; influence?: number }; grant: string }> = {
  lawsuit: { ask: 'help with a lawsuit: a richer neighbour has moved his boundary stones', cost: (s) => ({ influence: 2 + rankOf(s, player(s)) }), grant: 'You send a freedman to speak to the neighbour, and mention your name. The stones move back' },
  loan: { ask: 'a loan to see him through to the harvest', cost: (s) => ({ money: Math.round(Math.max(400 * Math.max(1, rankOf(s, player(s))), s.player.money * 0.02) / 100) * 100 }), grant: 'You lend it without interest. He kisses your hand' },
  post: { ask: 'a place for his son as a clerk to one of the magistrates', cost: (s) => ({ influence: 3 + rankOf(s, player(s)) }), grant: 'A word to a quaestor, and the boy has a desk and a salary' },
  dowry: { ask: 'help with a dowry, so his daughter can marry a decent man', cost: (s) => ({ money: Math.round(Math.max(300 * Math.max(1, rankOf(s, player(s))), s.player.money * 0.015) / 100) * 100 }), grant: 'You give the dowry. The wedding procession passes your door, and they cheer your name' },
  creditor: { ask: 'protection from a moneylender who threatens to take his shop', cost: (s) => ({ influence: 2 + rankOf(s, player(s)) }), grant: 'You let the moneylender know whose client he is pressing. The threats stop' },
};
/** The same help where it was not a boundary, a harvest or a clerk's desk that he spoke of. */
const GRANTED: Partial<Record<Ask, string>> = {
  lawsuit: 'You send a man to the other side, who mentions your name. It is settled out of court, and he comes to tell you so before he has told his wife',
  loan: 'You see that he has it, and ask no interest. He kisses your hand',
  post: 'You write three lines, and seal them. He carries them out of the house in both hands',
  creditor: 'You let the other man know whose client he is pressing. It stops',
};
const costText = (c: { money?: number; influence?: number }) => [c.money ? `−${c.money.toLocaleString()} denarii` : '', c.influence ? `influence −${c.influence}` : ''].filter(Boolean).join(', ');
const affordable = (s: GameState, c: { money?: number; influence?: number }) => (c.money ?? 0) <= s.player.money && (c.influence ?? 0) <= s.player.influence;

/** How full your atrium is at dawn. */
export function atriumCrowd(s: GameState): string {
  const n = s.player.clients;
  if (n < 1) return 'There is a man at your door at dawn';
  if (n < 2) return 'One client waits in your atrium at dawn';
  return n < 15 ? 'A handful of clients wait in your atrium at dawn' : n < 60 ? 'Your atrium is busy at dawn, a few dozen togas' : n < 200 ? 'Your atrium is crowded at dawn; the line runs out into the street' : 'At dawn the crowd before your house blocks the street; your nomenclator whispers names as fast as he can';
}

/** The first mornings come on their own, to show what the salutatio is; after that a client's ask comes when you
 *  open your doors to hear one (the action below), and only now and then unbidden (R531). */
export const SALUT_SHOWN = 2;
/** A month's chance of an unbidden ask while the salutatio is new (afterwards, the player's setting: engine/sceneRules.ts). */
export const SALUT_CHANCE = 0.14;
/** The months between asks you go looking for (the action). */
export const SALUT_ACT_GAP = 2;

const salutOk = (s: GameState): boolean => {
  const pc = player(s);
  return !s.gameOver && pc.alive && !pc.exiled && s.player.inRome && !s.player.soldier && !isWard(s) && age(s, pc) >= 18
    && !(imperialNames(s) && s.princepsId === s.playerId);
};

/** Monthly: while it is new, about one month in seven in Rome a client asks for something at the morning salutatio;
 *  later, rarely, and never within a year of the last. */
export function salutatioMonthly(s: GameState): void {
  if (!salutOk(s) || s.pending.length || sceneLevel(s, 'salutatio') === 'less') return;
  const seen = s.flags.salutatioSeen ?? 0;
  const later = sceneNums(s, 'salutatio');
  const fresh = seen < SALUT_SHOWN || sceneLevel(s, 'salutatio') === 'more';
  // the first ones come half a year apart at least, whether he opened the doors himself or not (R800)
  if (s.stats.monthsPlayed - (s.flags.salutatioAt ?? -999) < (fresh ? sceneLevel(s, 'salutatio') === 'more' ? 2 : 6 : later.gap)) return;
  if (!chance(s, fresh ? SALUT_CHANCE : later.chance)) return;
  queueSalutatio(s);
}

/** A client's ask at dawn, queued (the unbidden scene and the action share it). */
export function queueSalutatio(s: GameState): void {
  s.flags.salutatioSeen = (s.flags.salutatioSeen ?? 0) + 1;
  s.flags.salutatioAt = s.stats.monthsPlayed;
  const ask = pick(s, (Object.keys(ASKS) as Ask[]).filter((k) => k !== s.sflags.salutAsk)); // never what the last man came for
  s.sflags.salutAsk = ask;
  const day = dayInstead(s, 'callers'); // the morning as this age had it (data/dailyLife.ts)
  if (day) { s.pending.push({ eventId: 'salutatio', ctx: { ask, acq: '', day } }); return; }
  // a face you have helped before comes back about a third of the time
  const known = list(s).filter((a) => a.kind === 'client' && a.owed > 0 && stillAbout(s, a));
  const again = known.length && chance(s, 0.35) ? pick(s, known) : undefined;
  s.pending.push({ eventId: 'salutatio', ctx: { ask, acq: again?.id ?? '', name: again?.name ?? freshName(s), trade: pick(s, tradesOf(s.year)), say: tellAge(s, `ask_${ask}`, ASK_WORDS[ask]) } });
}

const EV: Record<string, EventDef> = {
  salutatio: {
    id: 'salutatio', image: '🌅', title: () => 'The Morning Salutatio',
    text: (s, c) => {
      const a = String(c.acq) ? list(s).find((x) => x.id === String(c.acq)) : undefined;
      const who = a ? `${a.name}, ${howOf(s, a)}, is here again` : `${/^[aeiou]/.test(String(c.trade)) ? 'An' : 'A'} ${c.trade} named ${c.name} ${s.player.clients < 2 ? 'has got up early to be first' : 'pushes to the front'}`;
      return `${atriumCrowd(s)} (${s.player.clients < 1 ? 'no client yet' : s.player.clients === 1 ? 'your one client' : `${s.player.clients} clients`}). ${who}. He asks for ${told(ASKS[c.ask as Ask].ask, ASK_WORDS[c.ask as Ask], c.say)}.`;
    },
    options: [
      { label: 'Grant it. A patron looks after his own.', hint: (s, c) => `${costText(ASKS[c.ask as Ask].cost(s))}. He becomes yours by name; clients +1`,
        blocked: (s, c) => (affordable(s, ASKS[c.ask as Ask].cost(s)) ? null : `You cannot spare ${costText(ASKS[c.ask as Ask].cost(s)).replace(/influence −(\d+)/, '$1 influence').replace('−', '')}.`),
        effect: (s, c) => {
          const cost = ASKS[c.ask as Ask].cost(s);
          const parts = [Number(c.say) > 0 && GRANTED[c.ask as Ask] || ASKS[c.ask as Ask].grant];
          if (cost.money) parts.push(fx.money(s, -cost.money));
          if (cost.influence) parts.push(fx.influence(s, -cost.influence));
          const a = String(c.acq) ? list(s).find((x) => x.id === String(c.acq)) : undefined;
          if (a) { a.owed += 1; parts.push(`${a.name} owes you more than ever`); }
          else if (chance(s, 0.5)) meet(s, 'client', `the ${c.trade} you helped at the salutatio`, 2, String(c.name)); // half the men you help are remembered by name
          parts.push(fx.clients(s, 1));
          return fx.join(...parts);
        } },
      { label: 'Give him the customary basket of food and coins.', hint: () => '−20 denarii; popularity +1: a patron who keeps the custom is talked of well', effect: (s) => fx.join(tell(s, 'basket', BASKET), fx.money(s, -20), fx.popularity(s, 1)) },
      { label: 'Refuse. You cannot carry every man in Rome.', hint: (_s, c) => (String(c.acq) ? 'He owes you less; popularity −1' : 'He will care; popularity −1'),
        effect: (s, c) => {
          const a = String(c.acq) ? list(s).find((x) => x.id === String(c.acq)) : undefined;
          if (a) a.owed -= 1; else if (chance(s, 0.5)) meet(s, 'client', `the ${c.trade} you turned away at the salutatio`, -1, String(c.name));
          return fx.join(s.player.clients < 2 ? 'He goes away without looking at you, pulling his toga straight' : tell(s, 'turnedAway', TURNED_AWAY), fx.popularity(s, -1));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);

// Hearing the morning's petitions is a thing you choose to do (R531): the doors open, and one client of the crowd is
// heard. Not more than once in two months, so the scene stays an occasion.
ACTIONS.push({
  id: 'receive_callers', name: 'Hear the Morning Callers', category: 'social',
  desc: 'Open your doors at dawn and hear what one of your clients has come to ask: a lawsuit, a loan, a post for his son, a dowry. Grant it and he is yours by name; refuse, and he remembers that too.',
  visible: (s) => !isWard(s) && age(s, player(s)) >= 18 && !(imperialNames(s) && s.princepsId === s.playerId),
  blocked: (s) => {
    if (!s.player.inRome) return 'Your clients wait at your door in Rome.';
    if (s.player.soldier) return 'You are with the legion.';
    const ago = s.stats.monthsPlayed - (s.flags.salutatioAt ?? -999);
    return ago < SALUT_ACT_GAP ? 'You heard your clients\' asks last month; let the line form again.' : null;
  },
  gain: () => 'One client\'s ask: grant it for his loyalty, or refuse',
  run: (s) => { queueSalutatio(s); return 'You have the doors opened. Your nomenclator brings one of them forward.'; },
});
