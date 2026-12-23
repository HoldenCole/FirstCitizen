// Two friends, one office. When a man you are sworn to stands for the same office, Roman custom offered a coitio
// (a joint canvass: each asks his voters for the other too, which the law of bribery viewed darkly), or one of you
// could stand aside and be owed for it. Or you could run against him, and see what the friendship was worth.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, shortName } from './util';
import { addBond, bonds } from './bonds';
import { projectRace } from './elections';
import { inRomeNow } from './presence';
import { imperialNames } from './factionNames';
import { OFFICES } from '../data/offices';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const COITIO = 4;
const askOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);

export function friendRaceMonthly(s: GameState): void {
  const c = s.player.candidacy;
  if (!c || !s.player.inRome || s.gameOver || s.pending.length || s.flags.friendRaceFor === c.year) return;
  const amici = bonds(s).filter((b) => b.kind === 'amicitia' && b.broken === undefined).map((b) => s.people[b.pid]).filter((p): p is Person => !!p?.alive);
  if (!amici.length) return;
  const racing = new Set(projectRace(s, c.office).filter((r) => !r.isPlayer).map((r) => r.id));
  const f = amici.find((p) => racing.has(p.id) && inRomeNow(s, p));
  if (!f) return;
  s.flags.friendRaceFor = c.year;
  s.pending.push({ eventId: 'friend_race', ctx: { pid: f.id, office: c.office } });
}

const him = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
const votes = (s: GameState, n: number, why: string) => { s.flags.friendVotes = n; s.flags.friendVotesYear = s.player.candidacy!.year; s.sflags.friendVotesWhy = why; return `${n >= 0 ? '+' : '−'}${Math.abs(n)} at the election`; };
/** From AD 14 the choice of magistrates went from the Campus to the Senate (Tacitus, Annals 1.15). */
const senateChooses = (s: GameState): boolean => imperialNames(s) && s.year >= 14;
const HONOUR: Record<string, string> = { quaestor: 'quaestorship', aedile: 'aedileship', tribune: 'tribunate', praetor: 'praetorship', consul: 'consulship', censor: 'censorship' };
const honour = (c: Record<string, unknown>): string => HONOUR[String(c.office)] ?? OFFICES[String(c.office)]?.name ?? 'same office';
const EV: Record<string, EventDef> = {
  friend_race: {
    id: 'friend_race', image: '🗳️', title: (s, c) => `${shortName(him(s, c))} Stands Too`,
    valid: (s, c) => !!s.player.candidacy && !!him(s, c)?.alive,
    text: (s, c) => `${shortName(him(s, c))}, your sworn friend, ${senateChooses(s) ? `has given in his name for the ${honour(c)}. It is the Senate that chooses now, on Caesar's word, and his friends in it and yours are the same men` : `has put on the whitened toga for the ${honour(c)}. His freedmen and yours will be working the same tribes`}. He comes to you before anyone else to ask what you mean to do.`,
    options: [
      { label: 'A coitio: canvass together, each for the other.', hint: () => `Votes +${COITIO}; bribery exposure +5, for the law looks hard at joint canvasses`,
        effect: (s) => { s.player.bribeRisk += 5; return fx.join(senateChooses(s) ? 'You go from house to house together, and ask every senator for the two of you in one breath' : 'Your clients and his walk the tribes together, two names on every lip', votes(s, COITIO, 'Your coitio with a sworn friend'), 'bribery exposure +5'); } },
      { label: 'Ask him to stand aside, this year, for you.', hint: (s) => `Oratory check ${pct(askOdds(s))}: he canvasses for you (votes +3; his opinion −5; you owe him: gratia). If he refuses: his opinion −10`,
        effect: (s, c) => {
          const p = him(s, c);
          if (chance(s, askOdds(s))) { addOpinion(p, -5, 'He stood aside for you'); addBond(s, 'gratia', p.id, 'he stood aside for you at an election'); s.sflags.friendWithdrew = p.id; s.flags.friendWithdrewYear = s.player.candidacy!.year; return fx.join(`${shortName(p)} ${senateChooses(s) ? 'takes back his name, and asks his friends in the House for you' : 'takes off the whitened toga, and asks his voters for you'}`, votes(s, 3, `${shortName(p)} stood aside for you`)); }
          addOpinion(p, -10, 'You asked him to stand aside'); return `${shortName(p)} hears you out, and says no. It is his year too`;
        } },
      { label: 'Stand aside yourself, and canvass for him.', hint: () => 'You withdraw your candidacy; his opinion +30; dignitas +2 for magnanimity; he owes you (beneficium)',
        effect: (s, c) => { addOpinion(him(s, c), 30, 'You stood aside for him'); addBond(s, 'beneficium', him(s, c).id, 'you stood aside for him at an election'); s.flags.stoodAsideYear = s.player.candidacy!.year; s.player.candidacy = undefined; return fx.join(`You give your ${senateChooses(s) ? 'friends in the House' : 'voters'} to ${shortName(him(s, c))}. He will not forget it`, fx.dignitas(s, 2)); } },
      { label: 'Run against him. Friendship is friendship; office is office.', hint: () => 'His opinion −10; he will not canvass for you', effect: (s, c) => { addOpinion(him(s, c), -10, 'You ran against him'); s.sflags.ranAgainst = him(s, c).id; return 'You shake hands in the Forum, smiling, and both of you mean only half of it'; } },
    ],
  },
};
Object.assign(EVENTS, EV);
