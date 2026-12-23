// The last days. Romans watched how a man died and wrote it down: Augustus asked his friends whether he had played
// his part in the comedy of life well, and if so to applaud (Suetonius, Augustus 99); Vespasian joked "I think I am
// becoming a god" (Vespasian 23); the dying called their sons to the bedside to give their last counsel, and the
// nearest kinsman caught the last breath with a kiss. When an old man's strength fails, he has one more choice.
import type { GameState, StatKey } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, age, player, shortName } from './util';
import { currentHeir } from './family';
import { headOf, rivals } from './rivalState';

export const HEIR_DIG = 5;
const best = (s: GameState): StatKey => (['oratory', 'martial', 'intrigue', 'stewardship', 'learning'] as StatKey[]).sort((a, b) => player(s).stats[b] - player(s).stats[a])[0];
const worstRival = (s: GameState) => rivals(s)[0];

export function supremiMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || s.flags.lastDays || pc.exiled || age(s, pc) < 60 || pc.health >= 25 || !chance(s, 0.25)) return;
  s.flags.lastDays = 1;
  s.pending.push({ eventId: 'last_days', ctx: {} });
}

const heir = (s: GameState) => currentHeir(s);
const EV: Record<string, EventDef> = {
  last_days: {
    id: 'last_days', image: '🕯', title: () => 'The Last Days',
    text: (s) => `The physicians have stopped arguing with each other, which is how you know. You are ${age(s, player(s))}, and your strength is going out like a tide. The house is quiet; the clients in the atrium speak in whispers. There may be weeks, or days. There is time for one thing done well.`,
    options: [
      { label: 'Call your heir and give him your counsel.', hint: (s) => (heir(s) ? `${shortName(heir(s)!)}'s ${best(s)} +2 (what you knew best); his opinion of you +15` : 'You have no heir to call'),
        blocked: (s) => (heir(s) ? null : 'You have no heir'),
        effect: (s) => { const h = heir(s)!; const k = best(s); h.stats[k] = Math.min(25, h.stats[k] + 2); addOpinion(h, 15, 'His last counsel to me'); return fx.join(`You talk with ${shortName(h)} through a long afternoon, about men and money and the Senate, and the things you got wrong`, `${shortName(h)}'s ${k} +2`, 'his opinion of you +15'); } },
      { label: 'Send for your old enemy and make peace.', hint: (s) => (worstRival(s) ? `The feud with ${headOf(s, s.families[worstRival(s)!.famId]) ? shortName(headOf(s, s.families[worstRival(s)!.famId])!) + '\'s house' : 'his house'} ends (relation +25, his opinion +20); your heir inherits no war` : 'You have no rival house'),
        blocked: (s) => (worstRival(s) ? null : 'You have no rival house'),
        effect: (s) => { const r = worstRival(s)!; const h = headOf(s, s.families[r.famId]); addRelation(s, r.famId, 25); if (h) addOpinion(h, 20, 'He made peace with me as he died'); s.rivals = (s.rivals ?? []).filter((x) => x.famId !== r.famId); return fx.join(`${h ? shortName(h) : 'He'} comes, stiff and wary, and leaves with wet eyes. The feud dies before you do`, 'his house +25'); } },
      { label: 'Dictate letters to your friends and clients, commending your heir.', hint: () => `Your heir begins with dignitas +${HEIR_DIG}`,
        effect: (s) => { s.flags.memoirHeirDig = (s.flags.memoirHeirDig ?? 0) + HEIR_DIG; return fx.join('Your secretary writes until his hand cramps: forty letters, each in your own words', `your heir will begin with dignitas +${HEIR_DIG}`); } },
      { label: '"Have I played my part well? Then applaud."', hint: () => 'Stress −30; dignitas +2 (Rome will repeat it)', effect: (s) => fx.join('Your friends applaud, laughing and weeping', fx.stress(s, -30), fx.dignitas(s, 2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
