// One great scene by itself, from the title: a senator of forty-two, a real opponent, and nothing kept afterwards.
import { createNewGame } from './newgame';
import { scheduleTrial, trialChance } from './courts';
import { openContio, openCourt, openCuria } from './oratio';
import type { GameState } from './types';
import { player } from './util';

export type SampleId = 'curia' | 'court' | 'contio';
export const SAMPLES: readonly { id: SampleId; name: string; say: string }[] = [
  { id: 'curia', name: 'The Senate', say: 'win three hundred men for the land law' },
  { id: 'court', name: 'The court', say: 'fifty jurors, and your name at stake' },
  { id: 'contio', name: 'The Rostra', say: 'ask the crowd for the praetorship' },
];

/** The scene, already begun; undefined when no opponent could be found in this Rome. */
export function sampleGame(id: SampleId, seed: number): GameState | undefined {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', background: 'nobilis', seed, scenario: 'gracchi', startAge: 16 });
  const pc = player(s);
  s.pending = [];
  pc.birthYear = s.year - 42;
  Object.assign(pc.stats, { oratory: 11, learning: 9, intrigue: 8 });
  pc.senator = true;
  Object.assign(s.player, { inRome: true, influence: 40, money: 60000, actionsLeft: 3 });
  s.stats.monthsPlayed = 60;
  const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId);
  if (!foe) return undefined;
  if (id === 'court') {
    scheduleTrial(s, { charge: 'repetundae', prosecutorId: foe.id, defendantId: s.playerId, playerRole: 'defendant', strength: 0.5 });
    const t = s.player.trial!;
    t.prepared = 2;
    t.edge = 0.5 - trialChance(s, 'self');
    s.pending = [{ eventId: 'trial_day', ctx: {} }];
    return openCourt(s) && s;
  }
  if (id === 'curia') {
    s.senate.motion = { id: 'sample', lawId: 'lex_agraria', title: 'Lex Agraria', proposerId: foe.id, support: { optimates: 0.3, moderates: 0.48, populares: 0.65 }, route: 'senate', kind: 'law', debateRound: 0, playerSpoke: false, playerLobbied: 0 };
    return openCuria(s, 'for') && s;
  }
  s.player.candidacy = { office: 'praetor', year: s.year, effort: 5, spent: 0, endorsements: [] };
  return openContio(s) && s;
}
