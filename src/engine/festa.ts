// Keeping a festival by choice (R531). The year's festivals come as scenes only every tenth year or so (RITE_GAP in
// engine/religion.ts, GAP in engine/octoberHorse.ts, COMPITALIA_GAP in engine/compitalia.ts); in the years between
// the log has a line, and in the festival's own month a man may take part when he chooses: the scene the year would
// have given, with its choices. A festival already seen as a scene this year offers nothing more.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { ACTIONS, type ActionDef } from './actions';
import { isWard } from './childState';
import { age, player } from './util';
import { isChristian, MEGALESIA_FROM, riteYears } from './religionState';
import { februaryKey, keepRite } from './religion';
import { keepOctober } from './octoberHorse';
import { keepCompitalia } from './compitalia';

interface Festa {
  id: string; key: string; name: string; desc: string;
  /** the month the festival is kept (0 = January) */
  month: number;
  ok: (s: GameState) => boolean;
  keep: (s: GameState) => void;
}

const pagan = (s: GameState) => !isChristian(s) && s.year < 390;
const emperor = (s: GameState) => imperialNames(s) && s.princepsId === s.playerId;

export const FESTA: Festa[] = [
  { id: 'keep_parentalia', key: 'parentalia', name: 'Keep the Parentalia', month: 1,
    desc: 'The nine days of the dead: take wine, milk and violets out to the family tomb, and remember your house\'s dead.',
    ok: (s) => pagan(s) && februaryKey(s) === 'parentalia', keep: (s) => keepRite(s, 'parentalia') },
  { id: 'keep_lupercalia', key: 'lupercalia', name: 'Run at the Lupercalia', month: 1,
    desc: 'The fifteenth of February: the young men of good birth run round the Palatine in goatskins. You have been asked.',
    ok: (s) => pagan(s) && februaryKey(s) === 'lupercalia', keep: (s) => keepRite(s, 'lupercalia') },
  { id: 'keep_megalesia', key: 'megalesia', name: 'Go to the Megalesia', month: 3,
    desc: 'The Great Mother\'s week in April: her priests dance through the streets, there are shows below the Palatine, and the first families dine one another in turn.',
    ok: (s) => pagan(s) && s.year >= MEGALESIA_FROM, keep: (s) => keepRite(s, 'megalesia') },
  { id: 'keep_october', key: 'october', name: 'Watch the October Horse', month: 9,
    desc: 'The Ides of October: the right-hand horse of the winning chariot is sacrificed to Mars, and the Sacred Way and the Subura fight for its head.',
    ok: (s) => s.year < 390 && !emperor(s), keep: keepOctober },
  { id: 'keep_saturnalia', key: 'saturnalia', name: 'Keep the Saturnalia', month: 11,
    desc: 'A week of dice, felt caps and candles: the courts shut, the slaves at your table, and gifts going round the city.',
    ok: (s) => pagan(s), keep: (s) => keepRite(s, 'saturnalia') },
  { id: 'keep_compitalia', key: 'compitalia', name: 'Keep the Compitalia', month: 0,
    desc: 'The feast of the crossroads shrines: the street\'s households and its freedmen and slaves hang up their woollen dolls and feast the Lares of the neighbourhood.',
    ok: (s) => s.year < 390 && age(s, player(s)) >= 20 && !emperor(s), keep: keepCompitalia },
];

const ACTS: ActionDef[] = FESTA.map((f) => ({
  id: f.id, name: f.name, category: 'religion' as const, desc: f.desc,
  // only in its month, and only while this year has not already given it as a scene
  visible: (s: GameState) => s.month === f.month && !isWard(s) && age(s, player(s)) >= 16 && !s.player.soldier && f.ok(s) && riteYears(s, f.key) !== 0,
  blocked: (s: GameState) => (s.player.inRome ? null : 'The festival is kept in Rome.'),
  gain: () => 'The festival as a scene, with its choices',
  run: (s: GameState) => { f.keep(s); return `You keep the ${f.name.replace(/^(Keep|Run at|Go to|Watch) the /, '')}.`; },
}));
ACTIONS.push(...ACTS);
