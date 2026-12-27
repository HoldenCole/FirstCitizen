// His own place in the line (R843). An officer who stood at Cannae, at Zama or at Pharsalus read about it: a page, and three
// answers. He may take his place on the field now. It is the field of Conquest's great battle (engine/conquest/pugnae.ts), with
// the same ground, the same men on both sides and the same enemy; but only one body of the line is his to order, the general has
// the rest of it (engine/acies.ts underHim), and whose the day is was settled before the first trumpet, by history or by this
// game's own dice (Acies.fate). What he decides is what becomes of his own men, and of him.
//
// Nothing here changes a scene for whoever answers it: no bot and no older save stands here, and the written answers keep their
// odds. The place is taken only when the window asks for it (beginPost in engine/pugna.ts).
// Sources, for what is his to order:
// - Cannae: Paullus was struck by a sling stone at the first onset, at the head of the Roman horse by the river: Livy 22.49.1.
// - Zama: the lanes between the maniples, and the horn and trumpet that turned the beasts on the left: Polybius 15.9, 15.12.
// - Pharsalus: six cohorts out of the third line, set behind the horse on the right wing, who were told that the day hung on
//   them: Caesar, Civil War 3.89, 3.93.
// - The Metaurus: Nero took part of his men from the right, round behind the whole line: Livy 27.48.
// - Carrhae: Cassius had one wing: Plutarch, Crassus 23; Publius and his Gauls, 25.
import type { Acies } from './acies';
import type { BattleId } from '../data/conquest/battles';
import { give, type Gain } from './hingeDays';
import type { Ctx } from './hingeDays';
import type { GameState, PendingEvent } from './types';
import type { Aim, Ordo, Rival } from './ordo';
import { mark } from './hingeMarks';
import { captive } from './captivitas';
import { playerDies } from './family';
import { chance, clamp, randInt } from './rng';
import { age, player, shortName, yearLabel } from './util';
import * as fx from './effects';

/** how it went for his own men: they beat those before them; they stood; they were still standing; they ran */
export type Stood = 'turned' | 'held' | 'long' | 'thrown';
export interface Post {
  /** the field; none for a man who stands in the rank */ id?: BattleId; me: 0 | 1; lane: number; fate: 'won' | 'lost';
  /** what the button says of the place, and the first line on the field: twelve words at the most */
  place: string; line: string;
  /** what the general does in any case */
  does?: NonNullable<Acies['post']>['does'];
  /** ...and that nobody else may order: Marcellus' men in the wood wait for Marius */
  his?: true;
}
export type RankPost = Post & { rank?: Rank };
interface Told { /** a line for the house's record */ record?: Partial<Record<Stood, string>>; say: Record<Stood, string>; gain: Record<Stood, Gain>; how: string; first?: (s: GameState) => void; then?: string; /** nothing comes after it: what the written answers put away is put away here too */ ends?: true }

const POSTS: Record<string, Post & Told> = {
  hg_cann_horse: {
    id: 'cannae', me: 0, lane: 4, fate: 'lost', place: 'Lead the Roman horse by the river', line: 'A sling stone has hit Paullus. The Roman horse looks to you.',
    does: [[2, 'press']], how: 'killed at Cannae, by the river, at the head of the Roman horse', first: (s) => { delete s.flags.cannaeArmy; },
    say: {
      turned: 'The Spaniards broke before you. For as long as it takes to breathe, the river bank was Roman. Then the shouting began behind you',
      held: 'You did not give them the bank. When there was no more army to cover, you brought your men in to the foot',
      long: 'A few score of you were still in the saddle at the end of it, and nobody knew who was leading whom',
      thrown: 'The wing went, all at once, as a bank goes in a flood. You came to the infantry on somebody else\'s horse',
    },
    gain: { turned: { dig: 7, up: 'martial', health: -4 }, held: { dig: 5, health: -5 }, long: { dig: 2, health: -8, stress: 4 }, thrown: { dig: -1, health: -10, stress: 6 } },
  },
  // the day went the other way in this life: the consul did not walk into the ring, and the bank had to be held (R850)
  han_field_won: {
    id: 'cannae', me: 0, lane: 4, fate: 'won', place: 'Lead the Roman horse by the river', line: 'The legions have stopped. The bank is yours to hold.',
    does: [[2, 'own', 1]], ends: true, how: 'killed at Cannae, by the river, on the day that Hannibal was sent back over it', first: (s) => { delete s.flags.cannaeArmy; },
    say: {
      turned: 'The Spaniards broke before you, and there was nobody left to ride round behind the legions. By evening Hannibal was going back across the river',
      held: 'You did not give them the bank. His wings closed on empty ground, and by evening he was going back across the river',
      long: 'A few score of you were still in the saddle at the end of it. It was enough. By evening Hannibal was going back across the river',
      thrown: 'The wing went, all at once, as a bank goes in a flood. The rear ranks faced about and shut the gap, and by evening Hannibal was going back across the river without you',
    },
    gain: { turned: { dig: 8, up: 'martial' }, held: { dig: 6, health: -3 }, long: { dig: 3, health: -6, stress: 3 }, thrown: { dig: -2, health: -8, stress: 5 } },
  },
  hg_zam_lanes: {
    id: 'zama', me: 0, lane: 1, fate: 'won', place: 'Lead the left, by the lanes', line: 'Scipio has the middle. The left is yours, lanes and all.',
    does: [[2, 'own', 1]], how: 'killed at Zama, on the left of the line', then: 'hg_zam_line',
    say: {
      turned: 'The hired men in front of you had enough of it first. Pacuvius counted your companies after it, and then counted them again, because he liked the number',
      held: 'They came at you three times, and the left was where Scipio had put it',
      long: 'You held, more or less. Half the lanes were shut by the dead',
      thrown: 'The left gave way. Others came up through your men and closed the gap, and were very polite about it',
    },
    gain: { turned: { dig: 7, up: 'martial', like: [['africanus', 8, 'you broke their right at Zama']] }, held: { dig: 5, like: [['africanus', 4, 'you held the left at Zama']] }, long: { dig: 2, stress: 3, health: -5 }, thrown: { dig: -2, stress: 6, health: -8 } },
  },
  hg_bed_field: {
    id: 'bedriacum', me: 0, lane: 1, fate: 'lost', place: 'Lead the sailors by the river', line: 'The First have never been in a battle. They are laughing.',
    how: 'killed at Bedriacum, among the sailors of the First', then: 'hg_bed_brixellum',
    say: {
      turned: 'You had the eagle of the Twenty-First, and passed it back from hand to hand like a prize goose. Then you saw that there was nobody else of yours on the field',
      held: 'They had never been in a battle, and they stood in this one until the road behind you was full of the Guard, running',
      long: 'You are with the last of them who go back along the bank, still in some sort of order',
      thrown: 'The old soldiers of the Rhine came on again, slowly, not laughing. The sailors went into the river, which they at least understood',
    },
    gain: { turned: { dig: 6, up: 'martial', health: -4 }, held: { dig: 4, health: -5 }, long: { dig: 2, health: -8, stress: 4 }, thrown: { health: -10, stress: 6 } },
  },
  hg_fin_fourth: {
    id: 'pharsalus', me: 0, lane: 4, fate: 'won', place: 'Lead the few horse, and the fourth line behind them', line: 'Six cohorts lie behind your horse. You say when they rise.',
    how: 'killed at Pharsalus, in the fourth line', 
    say: {
      turned: 'They had silver on their bridles, and they had never seen foot run at horses. Then there was nobody in front of you at all, and you were looking at the bare side of Pompey\'s army',
      held: 'Seven thousand of them did not get round you. In the evening Caesar asks what your name was, and then says that he knew it',
      long: 'They got round you, some of them, and not far. The Tenth turned a few files about, and it was enough',
      thrown: 'They rode over you. It cost Caesar an hour, and two legions their dinner. He says nothing about it, which is noticed',
    },
    gain: { turned: { dig: 8, up: 'martial', like: [['caesar', 10, 'you broke Pompey\'s horse at Pharsalus']] }, held: { dig: 5, like: [['caesar', 6, 'you held the wing at Pharsalus']] }, long: { dig: 2, stress: 4, health: -5 }, thrown: { dig: -2, stress: 6, health: -8, like: [['caesar', -3, 'your wing was ridden down at Pharsalus']] } },
  },
};
/** Where he has no body of men to order, he stands in the front rank himself (engine/ordo.ts): who is beside him, who comes for him, and how the day leans. */
interface Rank { names: string[]; tide: number; rival?: Rival; aim?: Aim; /** what he stands on, where the scene's own picture shows more than that */ ground?: 'plain' }
const pistoria = (names: string[]): Post & Told & { rank: Rank } => ({
  me: 0, lane: 0, fate: 'won', place: 'Fight it in the front rank', line: '', rank: { names, tide: 0.15, aim: 'hold',
    rival: { k: 'captain', on: 2, name: 'Catiline', comes: 'Catiline himself comes through to you, on foot, sword out', falls: 'Catiline goes down among his own dead' } },
  how: 'killed at Pistoria, in the line against Catiline', first: (s) => { mark(s, 'pist', 1); }, then: 'hg_pist_after',
  say: {
    turned: 'Not one of them had turned round. When the space opened in front of you there was nobody in it who was standing',
    held: 'It went on far longer than it should. They had to be killed where they were, each on the ground that he had been given',
    long: 'You came out of it by the back of the rank, and somebody else had your place. The horses looked at you',
    thrown: 'They pushed the whole rank back up the slope, stakes and all. Then the guard went in at the middle, and it was finished without you',
  },
  gain: { turned: { dig: 7, up: 'martial' }, held: { dig: 4 }, long: { dig: 0, stress: 4 }, thrown: { dig: 1, stress: 5 } },
});
const praetorians: Post & Told & { rank: Rank } = {
  me: 0, lane: 0, fate: 'won', place: 'Go at the Praetorians, in the front rank', line: '', rank: { names: ['the old Gaul', 'a Frank', 'a boy from Verona', 'the file-closer'], tide: 0.1, aim: 'break', ground: 'plain',
    rival: { k: 'bearer', on: 3, name: 'the bearer', comes: 'Their standard is in front of you, with Maxentius\' face on it', falls: 'The standard goes down, and Maxentius with it' } },
  how: 'killed at the Milvian Bridge, in Constantine\'s line',
  record: { turned: 'broke the Praetorians at the Milvian Bridge under Constantine.' },
  say: {
    turned: 'They have to be taken one at a time, and they are. When it is over they are lying in their ranks, each on his own piece of ground',
    held: 'You could not move them, and they could not move you. Behind them the bridge went, and after that there was nothing for them to stand in front of',
    long: 'Somebody has your place. You sit on the bank and watch the river, which is full of helmets and will not take them down',
    thrown: 'They pushed you back as far as the red rocks, with nobody on their right or their left. It took the horse to finish them',
  },
  gain: { turned: { dig: 6, renown: 6, up: 'martial', like: [['constantine', 6, 'you broke the Praetorians at the bridge']] }, held: { dig: 4, renown: 3 }, long: { dig: 1, stress: 3 }, thrown: { dig: -1, stress: 5 } },
};
Object.assign(POSTS, { hg_pons_charge: praetorians, hg_pist_field: pistoria(['the Cyzicus veteran', 'a man of Pompey\'s', 'a grey centurion', 'a boy from Faesulae']), hg_pist_field2: pistoria(['a guardsman', 'the trumpeter', 'a one-eared guard', 'the legate\'s groom']) });
/** An officer's battle that is one of Conquest's: his place in it, by the war and its chapter (engine/histwars.ts). */
const STAFF: Record<string, Pick<Post, 'id' | 'lane' | 'line' | 'does' | 'his'>> = {
  'hannibal.metaurus': { id: 'metaurus', lane: 3, line: 'The right is yours. Beside you, Nero is staring at a hill.', does: [[4, 'own', 3]] },
  'cimbri.aquae': { id: 'aquae', lane: 3, line: 'The right is yours, on the slope, by the wood.', does: [[2, 'own', 4]], his: true },
  'carrhae.carrhae': { id: 'carrhae', lane: 3, line: 'The right is yours, under Cassius. There is no shade.', does: [[0, 'own', 3]] },
};
/** Nobody leads men in battle before this. */
export const OLD_ENOUGH = 18;
/** The place that is his in the scene that is asked, if it has one. */
export function postFor(s: GameState, pe: PendingEvent | undefined = s.pending[0]): RankPost | undefined {
  if (!pe || s.gameOver || s.player.command || !player(s).alive || age(s, player(s)) < OLD_ENOUGH || captive(s)) return undefined;
  if (POSTS[pe.eventId]) return POSTS[pe.eventId];
  if (pe.eventId !== 'staff_battle' || pe.ctx.walls || !pe.ctx.hw || !s.player.staffPost) return undefined;
  const at = STAFF[`${pe.ctx.hw}.${pe.ctx.ch}`];
  return at && { ...at, me: 0, fate: Number(pe.ctx.good) ? 'won' : 'lost', place: '' };
}
/** Whether a general has men to spare for him: they know a name when they hear it. */
export const askOdds = (s: GameState): number => clamp(0.3 + player(s).dignitas / 500, 0.3, 0.6);
/** What became of his own men. */
export function stoodAt(a: Acies): Stood {
  const i = a.post!.lane, b = a.mine[i];
  return !b.up ? 'thrown' : !a.foe[i].up ? 'turned' : b.nerve >= 34 ? 'held' : 'long';
}
/** The chance that he does not come back when his men have run, and when they are just standing at the end; and what each wound adds to it. The written answers at Cannae cost a man in ten his life. */
export const RUN = { won: 0.08, lost: 0.2 }, SPENT = { won: 0.02, lost: 0.08 }, WOUND = { won: 0.03, lost: 0.07 };
export const deathAt = (a: Acies): number => { const f = a.fate ?? 'won', how = stoodAt(a); return WOUND[f] * a.hits + (how === 'thrown' ? RUN[f] : how === 'long' ? SPENT[f] : 0); };
/** The end of it, for a scene that has its own words. */
export function endPost(s: GameState, id: string, c: Ctx, a: Acies | undefined, o?: Ordo): string {
  const p = POSTS[id], how = o ? stoodIn(o) : stoodAt(a!);
  if (o ? o.dead : chance(s, deathAt(a!))) { p.first?.(s); playerDies(s, p.how); return ''; }
  if (o || p.ends) p.first?.(s); // what the written answers note of him
  if (p.record?.[how]) s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} ${p.record[how]}`);
  const g = p.gain[how], text = fx.join(p.say[how], give(s, o ? { ...g, ...(o.hurt >= 1 ? { health: -Math.round(o.hurt) } : {}) } : a!.hits ? { ...g, health: (g.health ?? 0) - randInt(s, 6, 12) } : g, true));
  if (p.then && !s.gameOver) s.pending.unshift({ eventId: p.then, ctx: { ...c } });
  return text;
}
/** What became of him, where he stood in the rank; and then of his men, in the scene's own words. */
export const stoodIn = (o: Ordo): Stood => (o.over === 'broke' ? 'turned' : o.over === 'driven' || o.dead ? 'thrown' : o.over === 'out' ? 'long' : 'held');
export const saidOf = (id: string, how: Stood): string | undefined => POSTS[id] && `${POSTS[id].say[how]}.`;
export const HEADS: Record<Stood, string> = { turned: 'They broke before you', held: 'Your men stood', long: 'You are still standing', thrown: 'Your men have run' };
