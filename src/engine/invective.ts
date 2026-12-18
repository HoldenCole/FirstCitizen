// Invective. A rival rises in the Senate and attacks you by name: your birth, your money, your morals, your
// friends. Romans expected an answer in kind (Cicero against Catiline, against Piso, against Antony), and the
// house listened to see who would win. Answer him, read out the letters you hold, keep a dignified silence, or
// walk out and take the quarrel to the people.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { gentes, hasWife, player, shortName, stat } from './util';
import { rivals, headOf, remember } from './rivalState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const TAUNTS = ['your grandfather, who sold fish', 'the money you made in your province', 'your wife\'s friends', 'the bribes at your last election', 'the way you ran at the first charge'];
const him = (s: GameState, c: Record<string, unknown>): Person | undefined => { const f = s.families[String(c.fam)]; return f ? headOf(s, f) : undefined; };
export const answerOdds = (s: GameState, p: Person) => clamp(0.5 + (stat(player(s), 'oratory') - stat(p, 'oratory')) * 0.05, 0.1, 0.9);
const rival = (s: GameState, c: Record<string, unknown>) => (s.rivals ?? []).find((r) => r.famId === c.fam);

export function invectiveMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || !pc.senator || pc.exiled || !s.player.inRome || s.pending.length) return;
  if (s.stats.monthsPlayed - (s.flags.invectiveAt ?? -99) < 24 || !chance(s, 0.03)) return;
  const rs = rivals(s).filter((r) => headOf(s, s.families[r.famId])?.senator);
  if (!rs.length) return;
  s.flags.invectiveAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'rival_invective', ctx: { fam: pick(s, rs).famId, taunt: pick(s, TAUNTS.filter((x) => hasWife(s) || !x.includes('wife'))) } });
}

const EV: Record<string, EventDef> = {
  rival_invective: {
    id: 'rival_invective', image: '🗣', title: (s, c) => `${shortName(him(s, c)!)} Attacks You in the Senate`,
    valid: (s, c) => !!him(s, c)?.alive && player(s).senator,
    text: (s, c) => `The Senate is half asleep over a debate on the water supply when ${shortName(him(s, c)!)} of the ${gentes(s.families[String(c.fam)].nomen)} asks leave to speak, and turns to face you. For an hour he speaks of ${String(c.taunt)}. The benches are awake now, and looking at you.`,
    options: [
      { label: 'Rise and answer him in kind.', hint: (s, c) => `Oratory against his: ${pct(answerOdds(s, him(s, c)!))}. Win: dignitas +5 and his house's plan against you set back (−30). Lose: dignitas −5 and his plan advances (+10)`,
        effect: (s, c) => {
          const p = him(s, c)!; const r = rival(s, c);
          if (chance(s, answerOdds(s, p))) { if (r) r.progress = Math.max(0, r.progress - 30); remember(s, p.familyId, 'humiliated our head in the Senate', 'insult'); return fx.join(`You answer for two hours. By the end the benches are laughing at ${shortName(p)}, not at you`, fx.dignitas(s, 5), r ? 'their plan −30' : ''); }
          if (r) r.progress = Math.min(100, r.progress + 10);
          return fx.join(`You stumble for words, and ${shortName(p)} smiles. The story is all over the Forum by evening`, fx.dignitas(s, -5), r ? 'their plan +10' : '');
        } },
      { label: 'Read out the letters you hold against him.', hint: () => 'Certain: his dignitas −15 and his house\'s plan against you is ruined (to 0). The letters are spent',
        hidden: (s, c) => s.sflags.dirtOn !== c.fam, blocked: (s, c) => (s.sflags.dirtOn === c.fam ? null : 'You hold nothing against him.'),
        effect: (s, c) => { const p = him(s, c)!; const r = rival(s, c); p.dignitas = Math.max(0, p.dignitas - 15); if (r) r.progress = 0; delete s.sflags.dirtOn; return fx.join(`You do not answer. You read, in a level voice, a letter in ${shortName(p)}'s own hand. He leaves the Curia before you finish`, `${shortName(p)}'s dignitas −15`, r ? 'their plan ruined' : ''); } },
      { label: 'Keep a dignified silence.', hint: () => 'Dignitas −1; the moderates admire your restraint (+4)',
        effect: (s) => fx.join('You let him talk himself out, and then ask the consul to return to the water supply', fx.dignitas(s, -1), fx.standing(s, 'moderates', 4)) },
      { label: 'Walk out, and take the quarrel to the Forum.', hint: () => 'Popularity +3; Optimates −4',
        effect: (s) => fx.join('You walk out in the middle of his speech, and give your answer from the Rostra to a crowd that likes it better', fx.popularity(s, 3), fx.standing(s, 'optimates', -4)) },
    ],
  },
};
Object.assign(EVENTS, EV);
