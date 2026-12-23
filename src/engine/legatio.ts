// The free embassy. A senator could ask the Senate for a legatio libera: the rank and escort of an envoy, with no duty,
// so that he could travel at the state's cost on his own business, which was usually collecting debts in a province
// with the weight of a Roman legate behind him. Cicero as consul in 63 BC tried to abolish them, and got them limited
// to a year (de legibus 3.18). The provincials paid for them either way.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, age, player, shortName } from './util';
import { activeProvinces } from './military';
import { provState } from './provstate';
import { PROVINCES, joinedToItaly } from '../data/world';
import * as fx from './effects';

export const TAKE = 6000;
export const UNREST = 8;

const asker = (s: GameState): Person | undefined => {
  const pool = Object.values(s.people).filter((p) => p.alive && p.senator && !p.hist && !p.exiled && p.id !== s.playerId && p.familyId !== s.playerFamilyId && age(s, p) >= 30 && !s.world.wars.some((w) => w.commanderId === p.id));
  return pool.length ? pick(s, pool) : undefined;
};

export function legatioMonthly(s: GameState): void {
  const pc = player(s);
  if (imperialNames(s) || !pc.senator || pc.exiled || !s.player.inRome || s.gameOver || s.pending.length) return;
  if (s.stats.monthsPlayed - (s.flags.legatioAt ?? -999) < 120 || !chance(s, 0.006)) return;
  const provs = activeProvinces(s).filter((p) => p.id !== 'italia' && !joinedToItaly(p.id, s.year));
  const a = asker(s);
  if (!a || !provs.length) return;
  s.flags.legatioAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'legatio_libera', ctx: { aid: a.id, prov: pick(s, provs).id } });
}

function squeeze(s: GameState, prov: string, d: number): string {
  const ps = provState(s, prov);
  ps.unrest = clamp(ps.unrest + d, 0, 100);
  return `unrest in ${PROVINCES[prov]?.name ?? prov} +${d}`;
}

const EV: Record<string, EventDef> = {
  legatio_libera: {
    id: 'legatio_libera', image: '📜', title: () => 'A Free Embassy',
    valid: (s, c) => !!s.people[String(c.aid)]?.alive,
    text: (s, c) => `${shortName(s.people[String(c.aid)])} has asked the Senate for a free embassy to ${PROVINCES[String(c.prov)]?.name ?? 'the provinces'}: the rank of an envoy, the lictors and the escort, at the state's cost, and no duties at all. Everyone knows why. Half the cities in the province owe him money, and a legate of Rome collects debts faster than a letter does.\n\nHe has come to ask for your vote. Afterwards, a friend points out that you could ask for one too.`,
    options: [
      { label: 'Vote for his embassy.', labelFn: (s, c) => `Vote for ${shortName(s.people[String(c.aid)])}'s embassy.`, hint: () => `His opinion +15; the provincials pay (unrest +${UNREST - 3})`,
        effect: (s, c) => { const a = s.people[String(c.aid)]; addOpinion(a, 15, 'you voted for his free embassy'); return fx.join('The motion goes through, as these motions do.', `${shortName(a)}'s opinion +15`, squeeze(s, String(c.prov), UNREST - 3)); } },
      { label: 'Speak against free embassies altogether.', hint: () => 'His opinion −20; dignitas +3: the best men agree, even those who use them',
        effect: (s, c) => { const a = s.people[String(c.aid)]; addOpinion(a, -20, 'you spoke against his free embassy'); return fx.join('You ask the Senate what the provincials are to think of a Roman legate who comes with a debt-collector\'s tablets. The motion fails, for this year.', `${shortName(a)}'s opinion −20`, fx.dignitas(s, 3)); } },
      { label: 'Ask for a free embassy of your own.', blocked: (s) => (player(s).currentOffice ? 'A magistrate in office cannot leave on a free embassy' : null), hint: () => `+${TAKE.toLocaleString()} denarii from old debts collected; dignitas −2; bribery exposure +5; unrest +${UNREST}`,
        effect: (s, c) => { s.player.bribeRisk += 5; return fx.join('You travel out with six lictors and a list. The cities pay, smiling, and write to Rome about it afterwards.', fx.money(s, TAKE), fx.dignitas(s, -2), 'bribery exposure +5', squeeze(s, String(c.prov), UNREST)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
