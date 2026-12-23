// The theatre's verdict. In the late Republic the crowd at the games was the only opinion poll: it applauded or hissed
// the great men as they came to their seats. In 63 BC, when Roscius Otho came in (his law of 67 had given the knights
// the fourteen front rows), the people hissed him and the knights applauded until it nearly came to blows; Cicero
// called the crowd to the temple of Bellona and talked them round (Plutarch, Cicero 13). Cicero also wrote that a man's
// standing could be read in the theatre better than anywhere (pro Sestio 115–118).
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, age, player, shortName } from './util';
import { enemyOf } from './rivalState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const calmChance = (s: GameState) => fx.checkChance(s, 'oratory', 10);
const roscia = (s: GameState) => s.year >= -67 && s.year <= -60;

export function theatreVerdictMonthly(s: GameState): void {
  const pc = player(s);
  if (imperialNames(s) || s.year < -110 || pc.exiled || !s.player.inRome || s.gameOver || s.pending.length || age(s, pc) < 25 || pc.dignitas < 100) return;
  if (s.stats.monthsPlayed - (s.flags.theatreVerdictAt ?? -999) < 72 || !chance(s, 0.01)) return;
  const r = enemyOf(s, (p) => !s.world.wars.some((w) => w.commanderId === p.id)); // not a man away at the wars
  if (!r) return;
  s.flags.theatreVerdictAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'theatre_verdict', ctx: { rid: r.id } });
}

const EV: Record<string, EventDef> = {
  theatre_verdict: {
    id: 'theatre_verdict', image: '🎭', title: () => 'The Theatre Decides',
    valid: (s, c) => !!s.people[String(c.rid)]?.alive,
    text: (s, c) => { const r = s.people[String(c.rid)]; return `At the games, the theatre gives its verdict as the great men come to their seats. When you walk in, the benches rise and applaud. A moment later ${shortName(r)} comes in, and the same benches hiss him, and keep hissing, ${roscia(s) ? 'the people above against the knights in their fourteen front rows, whom his friends have packed with men who cheer him' : 'louder and louder, with whistles from the top rows'}. He stands at his seat, red to the ears.\n\nEveryone is watching you to see what you do.`; },
    options: [
      { label: 'Stand up and quiet the house.', labelFn: (s) => (s.year >= -63 ? 'Stand up and quiet the house, as Cicero did.' : 'Stand up and quiet the house.'), hint: (s) => `Oratory check ${pct(calmChance(s))}: they listen (dignitas +4; his opinion +10, for you spared him); if not, they shout you down too (popularity −2)`,
        effect: (s, c) => {
          const r = s.people[String(c.rid)];
          if (chance(s, calmChance(s))) { addOpinion(r, 10, 'you quieted the theatre for him'); return fx.join('You raise your hand, and say something about the games, the gods and the Roman people, and the hissing dies away into laughter. Afterwards men say the theatre has never been handled better.', fx.dignitas(s, 4), `${shortName(r)}'s opinion +10`); }
          return fx.join('The top rows have no intention of being quieted, by you or anyone.', fx.popularity(s, -2));
        } },
      { label: 'Wave to the crowd, and let them hiss.', hint: () => `Popularity +3; his dignitas −5 and opinion −15`,
        effect: (s, c) => { const r = s.people[String(c.rid)]; r.dignitas = Math.max(0, r.dignitas - 5); addOpinion(r, -15, 'you let the theatre hiss him'); return fx.join('You raise an arm to the benches, and the noise doubles: applause for you, hisses for him, all through the first play.', fx.popularity(s, 3), `${shortName(r)}'s dignitas −5, opinion −15`); } },
      { label: 'Sit down and watch the play.', hint: () => 'Nothing changes', effect: () => 'You sit, and look at the stage as if nothing were happening. After a while, nothing is.' },
    ],
  },
};
Object.assign(EVENTS, EV);
