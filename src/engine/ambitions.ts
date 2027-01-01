// Personal ambitions: a goal you choose, with visible progress, a reward at each third of the way,
// and a greater one at the end. They give the years between offices a purpose of your own.
import type { GameState } from './types';
import { clericHouse } from '../data/contemporaries';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { vowOf } from './propositumState';
import { isWard } from './childState';
import { studied } from './education';
import { orphan } from './solusState';
import { honourAge } from './honourAge';
import { age, gentes, honours, log, netWorth, ownTriumphs, player, stat, yearLabel } from './util';
import * as fx from './effects';
import { leastAge } from './elections';
/** The first age at which a man of the player's birth may be consul, by law or by custom. */
const suoAnno = (s: GameState): number => leastAge(s, player(s), 'consul', undefined, true);


export interface AmbitionState {
  id: string;
  /** the measure when you chose it (for goals counted from then) */
  base: number;
  since: number;
  /** a house, for the ambitions aimed at one */
  target?: string;
  /** thirds reached so far (0–2) */
  marks: number;
}

export interface AmbitionDef {
  id: string;
  name: string;
  desc: string;
  /** a line for this man in particular, after `desc` */
  note?: (s: GameState) => string;
  /** the same wish in the words of his own time, where the times differ (R613) */
  words?: (s: GameState) => { name: string; desc: string; unit: string };
  goal: number;
  /** the measure now (absolute); progress is measure − base where `counted`, else the measure itself */
  measure: (s: GameState, a: AmbitionState) => number;
  counted?: boolean;
  /** why it cannot be chosen now, or null */
  closed?: (s: GameState) => string | null;
  /** a lost cause: the ambition fails */
  failed?: (s: GameState, a: AmbitionState) => boolean;
  unit: string;
  reward: (s: GameState, a: AmbitionState) => string;
  rewardText: string;
}

const held = (s: GameState, o: string) => player(s).offices.some((x) => x.office === o);

const TRIUMPH_WORDS = {
  triumph: { name: 'A Triumph', desc: 'Ride through Rome in a general\'s triumph.', unit: 'triumphs' },
  ornaments: { name: 'The Triumphal Ornaments', desc: 'Win a war for Caesar, and be given what a general has now in place of a triumph: the embroidered toga, the laurel, and a bronze statue in the Forum.', unit: 'honours' },
  statue: { name: 'A Statue in Trajan\'s Forum', desc: 'Stand among the great men in the Forum of Trajan, by the emperor\'s leave: for a war won, or, now that senators have no armies, for the consulship or the prefecture of the City.', unit: 'statues' },
} as const;
/** What he calls it. */
export const ambitionWords = (s: GameState, def: AmbitionDef): { name: string; desc: string; unit: string } => def.words?.(s) ?? def;
export const AMBITIONS: AmbitionDef[] = [
  { id: 'ex_nihilo', name: 'From Nothing', desc: 'Have, all at once, what you began without: a thousand denarii, a property of your own, Grammar finished, somebody to come home to (a wife or a child), and five clients or an office of the state.', goal: 5, unit: 'of the five',
    measure: (s) => [s.player.money >= 1_000, s.player.properties.length > 0, studied(s, 'grammar'), !!s.people[player(s).spouseId ?? '']?.alive || player(s).childrenIds.some((id) => s.people[id]?.alive), s.player.clients >= 5 || player(s).offices.length > 0].filter(Boolean).length,
    closed: (s) => (orphan(s) ? null : 'You did not begin with nothing.'),
    rewardText: 'Dignitas +10, influence +8, stress −20',
    reward: (s) => fx.join(fx.dignitas(s, 10), fx.influence(s, 8), fx.stress(s, -20)) },
  { id: 'advocate', name: 'Prince of the Bar', desc: 'Win fifteen cases in the courts.', goal: 15, counted: true, unit: 'cases won',
    measure: (s) => s.flags.casesWon ?? 0,
    rewardText: 'Dignitas +10, Oratory +1',
    reward: (s) => fx.join(fx.dignitas(s, 10), fx.improve(s, 'oratory')) },
  { id: 'patron', name: 'A Great Patron', desc: 'Gather a hundred more clients at your morning door.', goal: 100, counted: true, unit: 'new clients',
    measure: (s) => s.player.clients,
    rewardText: 'Influence +10, dignitas +5',
    reward: (s) => fx.join(fx.influence(s, 10), fx.dignitas(s, 5)) },
  { id: 'fortune', name: 'A Senator\'s Fortune', desc: 'Be worth a million denarii.', goal: 1_000_000, unit: 'denarii of net worth',
    measure: (s) => Math.max(0, netWorth(s)),
    closed: (s) => (netWorth(s) >= 900_000 ? 'You are nearly there already.' : null),
    rewardText: 'Dignitas +6, stress −10',
    reward: (s) => fx.join(fx.dignitas(s, 6), fx.stress(s, -10)) },
  { id: 'friend', name: 'Win Over a House', desc: 'Bring a great house to call itself your friend (relation 60).', goal: 60, unit: 'relation',
    measure: (s, a) => Math.max(0, s.families[a.target ?? '']?.relation ?? 0),
    failed: (s, a) => !s.families[a.target ?? ''],
    rewardText: 'Influence +8, dignitas +4, and an alliance with the house',
    reward: (s, a) => { if (a.target) s.flags[`alliance_${a.target}`] = 1; return fx.join(fx.influence(s, 8), fx.dignitas(s, 4)); } },
  { id: 'builder', name: 'A Name in Stone', desc: 'Raise a public building that bears your family\'s name. A shrine at the crossroads is too small to count.', goal: 1, counted: true, unit: 'buildings',
    measure: (s) => (s.player.works ?? []).filter((w) => w.kind !== 'shrine').length,
    rewardText: 'Dignitas +10, popularity +6',
    reward: (s) => fx.join(fx.dignitas(s, 10), fx.popularity(s, 6)) },
  { id: 'suo_anno', name: 'Consul in Your Year', desc: 'Hold the quaestorship, the praetorship and the consulship by the first age that the law, or custom, gives a man of your birth.', note: (s) => `For you that is ${suoAnno(s)}.`, goal: 3, unit: 'of the three offices',
    measure: (s) => ['quaestor', 'praetor', 'consul'].filter((o) => held(s, o)).length,
    closed: (s) => (age(s, player(s)) > suoAnno(s) - 4 ? `Too late: a man of your birth may be consul at ${suoAnno(s)}, and you would need to be under ${suoAnno(s) - 3} to choose it.` : held(s, 'consul') ? 'You have been consul already.' : null),
    failed: (s) => age(s, player(s)) > suoAnno(s),
    rewardText: 'Dignitas +20, influence +10',
    reward: (s) => fx.join(fx.dignitas(s, 20), fx.influence(s, 10)) },
  { id: 'triumph', name: 'A Triumph', desc: 'Ride through Rome in a general\'s triumph.', goal: 1, counted: true, unit: 'triumphs',
    // Balbus in 19 BC was the last private man to ride; the ornaments ended under Hadrian (engine/events.ts triumph_ornaments)
    words: (s) => TRIUMPH_WORDS[honourAge(s)],
    measure: (s) => ownTriumphs(s) + honours(s),
    closed: (s) => (honourAge(s) === 'statue' && s.year >= 262 && !player(s).senator ? 'Only men of the Senate are set up there.' : null),
    rewardText: 'Dignitas +10, popularity +5',
    reward: (s) => fx.join(fx.dignitas(s, 10), fx.popularity(s, 5)) },
  { id: 'scholar', name: 'A Learned Man', desc: 'Raise your Learning to 15.', goal: 15, unit: 'Learning',
    measure: (s) => stat(player(s), 'learning'),
    closed: (s) => (stat(player(s), 'learning') >= 14 ? 'You are nearly there already.' : null),
    rewardText: 'Dignitas +5, and men ask your opinion (influence +5)',
    reward: (s) => fx.join(fx.dignitas(s, 5), fx.influence(s, 5)) },
];
export const AMBITION_BY_ID: Record<string, AmbitionDef> = Object.fromEntries(AMBITIONS.map((a) => [a.id, a]));

/** Progress so far, from 0 to the goal. */
export function ambitionProgress(s: GameState, a: AmbitionState): number {
  const def = AMBITION_BY_ID[a.id];
  if (!def) return 0;
  const m = def.measure(s, a);
  return Math.max(0, Math.min(def.goal, def.counted ? m - a.base : m));
}

/** Houses worth winning over: not yet friends, not your own. */
export function friendTargets(s: GameState): string[] {
  return Object.values(s.families)
    .filter((f) => !f.isPlayer && !clericHouse(f) && f.relation < 40 && f.relation > -30 && !!f.headId && s.people[f.headId]?.alive)
    .sort((a, b) => b.prestige - a.prestige)
    .slice(0, 6)
    .map((f) => f.id);
}

export function chooseAmbition(s: GameState, id: string, target?: string): string {
  const def = AMBITION_BY_ID[id];
  if (!def) return 'No such ambition.';
  const why = def.closed?.(s);
  if (why) return why;
  const a: AmbitionState = { id, base: 0, since: s.year, target, marks: 0 };
  a.base = def.counted ? def.measure(s, a) : 0;
  // the ground already covered on the day he chose it earns nothing: only what he does from now on
  a.marks = Math.max(0, Math.min(2, Math.floor((ambitionProgress(s, a) / def.goal) * 3)));
  s.player.ambition = a;
  const house = target ? s.families[target] : undefined;
  log(s, `You set your heart on it: ${ambitionWords(s, def).name}${house ? ` (the ${gentes(house.nomen)})` : ''}. ${ambitionWords(s, def).desc}`, 'info');
  return `Your ambition: ${ambitionWords(s, def).name}${house ? `, the ${gentes(house.nomen)}` : ''}. Reward: ${def.rewardText}.`;
}

/** Called each month: milestones, success and failure. */
export function ambitionsMonthly(s: GameState): void {
  const a = s.player.ambition;
  if (!a || s.gameOver) return;
  const def = AMBITION_BY_ID[a.id];
  if (!def) { delete s.player.ambition; return; }
  const prog = ambitionProgress(s, a);
  if (prog >= def.goal) {
    if (!s.pending.some((e) => e.eventId === 'ambition_done')) s.pending.push({ eventId: 'ambition_done', ctx: { id: a.id, target: a.target ?? '' } });
    return;
  }
  if (def.failed?.(s, a)) {
    log(s, `Your ambition has slipped away: ${ambitionWords(s, def).name}. ${fx.stress(s, 8)}.`, 'bad');
    delete s.player.ambition;
    return;
  }
  const thirds = Math.floor((prog / def.goal) * 3);
  if (thirds > a.marks && thirds < 3) {
    a.marks = thirds;
    log(s, `${ambitionWords(s, def).name}: ${thirds === 1 ? 'a third' : 'two thirds'} of the way. ${fx.join(fx.dignitas(s, 2), fx.stress(s, -3))}.`, 'good');
  }
}

const done: EventDef = {
  id: 'ambition_done', image: '🏆',
  title: (s, c) => { const def = AMBITION_BY_ID[String(c.id)]; return def ? ambitionWords(s, def).name : 'Ambition'; },
  valid: (s, c) => s.player.ambition?.id === String(c.id),
  text: (s, c) => {
    const def = AMBITION_BY_ID[String(c.id)];
    const house = c.target ? s.families[String(c.target)] : undefined;
    return `What you set out to do ${s.player.ambition ? `in ${yearLabel(s.player.ambition.since)}` : ''} is done: ${ambitionWords(s, def).desc.charAt(0).toLowerCase()}${ambitionWords(s, def).desc.slice(1)}${house ? ` The ${gentes(house.nomen)} count you a friend.` : ''}\n\nMen notice a man who does what he says he will. Choose another ambition when you are ready.`;
  },
  options: [{ label: 'Well done.', hint: (_s, c) => AMBITION_BY_ID[String(c.id)]?.rewardText ?? '', effect: (s, c) => {
    const def = AMBITION_BY_ID[String(c.id)];
    const a = s.player.ambition!;
    const pc = player(s);
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${pc.praenomen} ${pc.nomen} achieved an ambition: ${ambitionWords(s, def).name}.`);
    (s.player.ambitionsDone ??= []).push(def.id);
    const text = def.reward(s, a);
    delete s.player.ambition;
    return text;
  } }],
};
Object.assign(EVENTS, { ambition_done: done });

ACTIONS.push({
  id: 'choose_ambition', name: 'Set Your Heart on Something', category: 'self', ap: 0,
  desc: 'Choose a personal ambition: a goal of your own, with its progress shown on your character page, a reward at each third of the way and a greater one at the end. Costs no points. Choosing anew abandons the old one.',
  visible: (s) => !isWard(s) && !s.player.soldier && !(s.quies && vowOf(s)), // a man who is played has said what he wants, and wants one thing (R724)
  gain: (s) => {
    const a = s.player.ambition;
    if (!a) return 'You have no ambition yet.';
    const def = AMBITION_BY_ID[a.id];
    return `Now: ${ambitionWords(s, def).name}, ${ambitionProgress(s, a).toLocaleString()} of ${def.goal.toLocaleString()} ${ambitionWords(s, def).unit}. Choosing anew abandons it.`;
  },
  arg: {
    kind: 'family', label: 'Which ambition?',
    options: (s) => AMBITIONS.flatMap((def) => {
      const done = s.player.ambitionsDone?.includes(def.id) && def.id !== 'friend';
      const now = s.player.ambition?.id === def.id && def.id !== 'friend';
      const why = done ? 'Already achieved.' : now ? 'Your ambition now.' : def.closed?.(s) ?? null;
      if (def.id === 'friend') {
        const fams = friendTargets(s).filter((f) => s.player.ambition?.target !== f);
        if (!fams.length) return [{ value: 'friend', label: def.name, detail: def.desc, disabled: 'No house worth winning over just now.' }];
        // two branches of one gens (the Cornelii Scipiones and Lentuli) are told apart by their cognomen
        const twin = (f: string) => fams.filter((g) => s.families[g].nomen === s.families[f].nomen).length > 1;
        return fams.map((f) => ({ value: `friend:${f}`, label: `${def.name}: the ${gentes(s.families[f].nomen)}${twin(f) && s.families[f].cognomen ? ` (the ${s.families[f].cognomen} branch)` : ''}`, detail: `Relation now ${s.families[f].relation}. Reward: ${def.rewardText}.` }));
      }
      return [{ value: def.id, label: ambitionWords(s, def).name, detail: `${ambitionWords(s, def).desc}${def.note ? ` ${def.note(s)}` : ''} Reward: ${def.rewardText}.`, disabled: why ?? undefined }];
    }),
  },
  run: (s, arg) => {
    const [id, target] = String(arg ?? '').split(':');
    return chooseAmbition(s, id, target);
  },
});
