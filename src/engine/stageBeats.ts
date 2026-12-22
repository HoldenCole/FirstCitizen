// The first steps of a staged affair. A soldier's fight, a wing on a general's staff, an ambush, a named battle under your
// own command, a triumph and a funeral were each one scene and one roll. When such a scene comes to the front of the queue
// and is about to be shown, openStages puts one or two short scenes before it: the wait, the ground, the first shock. What
// is won or lost there goes into the odds of the decisive scene (ctx.edge, engine/stageEdge.ts), as much up as down, so the
// chances as a whole stay where they were; one answer of each scene always leaves them alone.
// Only the window calls openStages (ui/App.tsx, beside cleanPending). The bots answer the decisive scene as before.
import type { GameState, PendingEvent, StatKey } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import { HIST_BY_ID } from '../data/histwars';
import * as fx from './effects';
import { retell } from './retold';
import { isBattleChapter, stageAsk } from './stage';
import { VERSES } from './triumph';
import { comrade, fightScene, isWall } from './soldier';
import { isChristian } from './religionState';
import { age, houseHasMasks, player, shortName, vary } from './util';

type Ctx = Record<string, string | number>;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** What a first step can add to the chance of the decisive one, or take from it, in parts of a hundred. */
export const EDGE = 5;

/** Which first steps a scene has. */
function leadsOf(s: GameState, pe: PendingEvent): string[] {
  const c = pe.ctx, id = pe.eventId;
  if (id === 'soldier_fight') return ['stage_stand'];
  if (id === 'soldier_battle') return ['stage_stand', 'stage_shock'];
  if (id === 'staff_battle') return ['stage_wing'];
  if (id === 'ambush' || id === 'tribune_skirmish' || id === 'post_ambush') return ['stage_road'];
  if (id === 'cw_battle' || id === 'purple_battle' || isBattleChapter(id)) return ['stage_dawn'];
  if (id === 'triumph') return ['stage_gate', 'stage_way'];
  if (id === 'death_in_family') return s.player.inRome && Number(c.age ?? 99) >= 12 ? ['stage_atrium'] : [];
  if (id === 'succession') return ['stage_heir'];
  if (id === 'rival_funeral' || id === 'tiro_funeral') return ['stage_bier'];
  return [];
}

/** Put the first steps before the scene that is about to be shown. Asking twice changes nothing. */
export function openStages(s: GameState): void {
  const pe = s.pending[0];
  if (!pe || pe.ctx.led || pe.ctx.main || !stageAsk(s, pe)) return;
  const leads = leadsOf(s, pe);
  if (!leads.length) return;
  const of = leads.length + 1;
  const { edge: _edge, rt: _rt, ...ctx } = pe.ctx;
  pe.ctx = { ...pe.ctx, led: 1, step: of, of };
  s.pending.unshift(...leads.map((eventId, i) => ({ eventId, ctx: { ...ctx, main: pe.eventId, step: i + 1, of } })));
  retell(s, s.pending[0], EVENTS[s.pending[0].eventId]);
}

const mainOf = (s: GameState, c: Ctx): PendingEvent | undefined => s.pending.find((p) => p.eventId === c.main && !!p.ctx.led);
/** The decisive scene is still to come, and still has its reason. */
const holds = (s: GameState, c: Ctx): boolean => {
  const m = mainOf(s, c), ev = m && EVENTS[m.eventId];
  return !!m && !!ev && (!ev.valid || ev.valid(s, m.ctx));
};
/** Write the way the first steps went on the decisive scene; `press` is what it opens with for a man in the ranks. */
function carry(s: GameState, c: Ctx, d: number, press = ''): string {
  const m = mainOf(s, c);
  if (!m) return '';
  if (d) m.ctx.edge = Number(m.ctx.edge ?? 0) + d;
  if (press) m.ctx.press = press;
  return d ? `the odds of what follows ${d > 0 ? '+' : '−'}${Math.abs(d)}%` : '';
}
const STAT: Record<StatKey, string> = { oratory: 'Oratory', martial: 'Martial', intrigue: 'Intrigue', stewardship: 'Stewardship', learning: 'Learning' };
type Say = string | ((s: GameState, c: Ctx) => string);
const sayOf = (t: Say, s: GameState, c: Ctx) => (typeof t === 'string' ? t : t(s, c));
/** An answer that tries something: a check, and the odds of what follows go up or down by the same amount. */
const tries = (label: string, stat: StatKey, difficulty: number, good: Say, bad: Say, press: [string, string] = ['', '']): EventOption => ({
  label,
  hint: (s) => `${STAT[stat]} check ${pct(fx.checkChance(s, stat, difficulty))}: the odds of what follows +${EDGE}%; otherwise −${EDGE}%`,
  effect: (s, c) => (fx.roll(s, fx.checkChance(s, stat, difficulty)) ? fx.join(sayOf(good, s, c), carry(s, c, EDGE, press[0])) : fx.join(sayOf(bad, s, c), carry(s, c, -EDGE, press[1]))),
});
/** An answer that leaves the odds alone. */
const plain = (label: string, hint: string, text: Say, gain: (s: GameState) => string[] = () => [], press = ''): EventOption => ({
  label, hint: () => `${hint}; it does not change the odds of what follows`,
  effect: (s, c) => { carry(s, c, 0, press); return fx.join(sayOf(text, s, c), ...gain(s)); },
});
const stage = (kind: 'battle' | 'triumph' | 'funeral') => (_s: GameState, c: Ctx) => ({ kind, step: Number(c.step ?? 1), of: Number(c.of ?? 1) });

const PRESS = 'The two lines meet with a noise like a cart going over. After that there is only the man in front of you, and the shield of the man beside you, and no room to fall down.';
const PRESS_WALL = 'The ladders are up. The man above you stops, and the man below you pushes, and stones and roof tiles come down past both of you.';

const general = (s: GameState, c: Ctx): string => {
  const id = String(c.main), hist = /^hwc_/.test(id) ? HIST_BY_ID[id.split('_')[1]] : undefined;
  const day = hist?.chapters.find((x) => id.endsWith(`_${x.id}`));
  const lead = day ? `${hist!.title}: ${day.title}.\n\n` : '';
  return lead + vary(s, [
    'The tribunes are at your tent before it is light. The scouts have been out all night, and they do not agree. Somebody has lit a second lamp and put the wax tablets under it, and everyone is waiting for you to speak.',
    'You have slept in your boots. Outside, the men are eating standing up, which they do when they know. The keeper of the sacred chickens reports that they have eaten too, and your officers would like their orders.',
    'The trumpet for the second watch woke you, and you have not slept since. Now it is grey enough to see the other camp, and the smoke over it is thicker than it was yesterday. Your officers come in one after another, and nobody sits.',
  ].filter((_, i) => i !== 1 || !isChristian(s) && s.year < 300), day ? day.title.length : 1);
};

const mate = (s: GameState): string => comrade(s).split(',')[0];
const who = (c: Ctx, s: GameState): string => { const p = s.people[String(c.dead ?? c.pid ?? '')]; return p ? shortName(p) : 'the dead man'; };
const childToRide = (s: GameState) => player(s).childrenIds.map((id) => s.people[id]).find((k) => k?.alive && age(s, k) >= 4 && age(s, k) < 17);

const EV: Record<string, EventDef> = {
  stage_stand: {
    id: 'stage_stand', image: '🛡', title: (_s, c) => (isWall(c) ? 'Under the Wall' : 'Before the Shock'), valid: holds, stage: stage('battle'),
    text: (s, c) => `${fightScene(c)}\n\n${isWall(c)
      ? `The ladders are lying in the grass, and the century crouches beside them with shields up. ${mate(s)} has been counting the rungs. The trumpet has not gone yet.`
      : `There is a moment before it starts. ${mate(s)} wipes his hand on his tunic and takes hold of his javelin again. You can hear the centurion walking along behind the line, saying the same thing to every man.`}`,
    options: [
      { ...plain('Keep your shield up and watch the standard.', 'Safe', 'You do what you were taught, and the man beside you does the same.'), effect: (s, c) => { carry(s, c, 0, isWall(c) ? PRESS_WALL : PRESS); return 'You do what you were taught, and the man beside you does the same.'; } },
      { ...tries('Step out of the rank and throw first.', 'martial', 7, '', ''),
        effect: (s, c) => {
          const wall = isWall(c);
          return fx.roll(s, fx.checkChance(s, 'martial', 7))
            ? fx.join('Your javelin goes home, and a cheer goes along the line', carry(s, c, EDGE, `${wall ? PRESS_WALL : PRESS} The man you hit has left a gap, and nobody has closed it yet.`))
            : fx.join('You throw too soon, and it falls short; the centurion says your name', carry(s, c, -EDGE, `${wall ? PRESS_WALL : PRESS} You have no javelin now, and two of them have marked you.`));
        } },
      { ...plain('Talk to the man beside you until it starts.', 'Stress −2', ''), effect: (s, c) => { carry(s, c, 0, isWall(c) ? PRESS_WALL : PRESS); return fx.join('You talk about a tavern you both know, and what it charges. It helps', fx.stress(s, -2)); } },
    ],
  },
  stage_shock: {
    id: 'stage_shock', image: '⚔', title: () => 'The First Shock', valid: holds, stage: stage('battle'),
    text: (s, c) => `${String(mainOf(s, c)?.ctx.press ?? PRESS)}\n\nNobody in the ranks can see a battle. You see dust, and the neck of the man ahead. Then he goes down, and there is nobody ahead of you.`,
    options: [
      plain('Lean on your shield and give no ground.', 'Safe', 'You push, and somebody you never see pushes back. Neither of you moves.', undefined, 'The line has been standing in one place for so long that the ground under it has turned to mud. The centurion looks to his left, and then behind him, and then at you.'),
      tries('Step over him into the front rank.', 'martial', 8, 'You are in his place before they can take it, and the file closes up behind you', 'You step up a moment late, and take a blow on the helmet that you hear for the rest of the day',
        ['Your file is a pace in front of the others, and holding. The centurion has seen it. The enemy in front of you are looking over their shoulders.', 'Your ears are ringing, and your file has been pushed back a pace. The centurion looks to his left, and then behind him, and then at you.']),
      tries('Call the step, so that the file moves together.', 'oratory', 7, 'They take it up, twenty voices and then fifty, and the shields go forward together', 'Nobody can hear you, and half the file goes forward without the other half',
        ['The whole century is moving to one voice now, and it began as yours. The enemy in front of you are looking over their shoulders.', 'There is a hole in the line where half your file went forward. The centurion has seen it, and so has the enemy.']),
    ],
  },
  stage_wing: {
    id: 'stage_wing', image: '⛺', title: (_s, c) => (c.walls ? 'The Night Before the Assault' : 'The Night Before'), valid: holds, stage: stage('battle'),
    text: (s, c) => {
      const g = s.people[s.player.staffPost?.governorId ?? ''];
      const you = s.player.staffPost?.role === 'tribune' ? 'two cohorts' : 'a wing';
      return `${g ? shortName(g) : 'The general'} has called his officers together after the evening meal. He goes round the tent and tells each man his place, and asks if there is anything he has not understood. You are to have ${you} tomorrow${c.walls ? ', close under the wall' : ''}.\n\nThere are perhaps two hours of light left.`;
    },
    options: [
      plain('Go to bed, as the old centurions do.', 'Stress −2', 'You sleep, to your own surprise', (s) => [fx.stress(s, -2)]),
      tries('Walk over the ground while you can see it.', 'martial', 8, 'You find the ditch that is on nobody\'s tablet, and move your men twenty paces to the left of it', 'You are out until dark, learn nothing, and put your men where the ground is worst'),
      tries('Go round the fires and talk to your men.', 'oratory', 7, 'You find something to say at each fire, and they laugh in the right place', 'You say too much, and they look at each other: an officer who talks like that expects to lose'),
    ],
  },
  stage_road: {
    id: 'stage_road', image: '🌲', title: () => 'The Birds Have Stopped', valid: holds, stage: stage('battle'),
    text: (s, c) => vary(s, [
      `The road goes in between two hills, and ${c.main === 'ambush' ? 'the column' : 'your escort'} has closed up without being told to. The two men sent ahead should have been back by now. It is very quiet.`,
      `There were herdsmen on the slope an hour ago, and now there are none. ${c.main === 'ambush' ? 'The head of the column has slowed' : 'The men in front have slowed'}, and a centurion is looking up at the trees with his mouth a little open, listening.`,
    ], Number(c.say ?? 0)),
    options: [
      plain('Keep the pace and the order of march.', 'Safe', 'Nobody says anything. The road goes on'),
      tries('Halt, and send men up both slopes.', 'martial', 7, 'They put up the enemy a little too early, and a little too far away', 'The halt leaves your men standing in the open in the worst place on the road'),
      tries('Look for the place you would choose, if it were you.', 'intrigue', 7, 'You see it: a fallen tree, a bend, and no birds. The shields are out of their covers before the first stone falls', 'You watch the bend in the road. They are behind you'),
    ],
  },
  stage_dawn: {
    id: 'stage_dawn', image: '⛺', title: () => 'The Officers Are Waiting', valid: holds, stage: stage('battle'),
    text: general,
    options: [
      plain('Give your orders, and send them to their places.', 'Safe', 'They write it down, and read it back, and go'),
      tries('Ride out and see the ground for yourself.', 'martial', 9, 'From the last rise you can see how they mean to stand, and you change one thing', 'You ride too near, are seen, and come back at a gallop in front of the whole army'),
      tries('Speak to the soldiers before they march out.', 'oratory', 8, 'You are short, and you name the men who did well last time. The shouting goes on after you have stopped', 'The wind takes most of it. The rear ranks ask each other what you said'),
    ],
  },
  stage_gate: {
    id: 'stage_gate', image: '🏛', title: () => 'At the Triumphal Gate', valid: holds, stage: stage('triumph'),
    text: () => 'You have been awake since the middle of the night. They have painted your face red, like Jupiter\'s, and put his purple on you, and the laurel. In front, as far as you can see, go the senators and the trumpets, the wagons of spoils, the painted pictures of your battles, the white oxen, and the captives in chains with their leader at their head.\n\nThe four horses are held by the bridle. It is time to get up into the chariot.',
    options: [
      { label: 'Go up alone, as most men have.', hint: () => 'Dignitas +1', effect: (s) => fx.join('You step up, and the noise begins at the gate and runs on ahead of you into the city', fx.dignitas(s, 1)) },
      { label: 'Take your child up beside you.', labelFn: (s) => { const k = childToRide(s); return k ? `Take ${k.praenomen || shortName(k)} up beside you.` : 'Take your child up beside you.'; },
        hint: () => 'Your house\'s prestige +1, stress −2', blocked: (s) => (childToRide(s) ? null : 'You have no child of an age to ride with you.'),
        effect: (s) => { s.families[s.playerFamilyId].prestige += 1; return fx.join('Small hands take hold of the rail beside yours. The women along the street see that before they see you', 'house prestige +1', fx.stress(s, -2)); } },
      { label: 'Have silver thrown to the crowd all along the way.', hint: () => '−2,000 denarii; popularity +2', blocked: (s) => (s.player.money < 2000 ? 'You need 2,000 denarii.' : null),
        effect: (s) => fx.join('The street behind the wagons is full of men on their hands and knees', fx.money(s, -2000), fx.popularity(s, 2)) },
    ],
  },
  stage_way: {
    id: 'stage_way', image: '🏆', title: () => 'Down the Sacred Way', valid: holds, stage: stage('triumph'),
    text: (_s, c) => `Behind you march the legions, and they sing the verses a triumph allows them: "${VERSES[Number(c.verse) || 0]}"\n\nThe whole street is laughing, and looking to see how you take it. A slave stands at your back in the chariot. He holds the golden crown over your head, and tells you to look behind you, and remember that you are a man.`,
    options: [
      { label: 'Laugh with them.', hint: () => 'Popularity +2', effect: (s) => fx.join('You laugh, and the paint cracks at the corners of your mouth. They will tell that to their children', fx.popularity(s, 2)) },
      { label: 'Look straight ahead, like the god you are dressed as.', hint: () => 'Dignitas +2', effect: (s) => fx.join('You do not move. By the time you reach the Forum they have stopped laughing and begun to stare', fx.dignitas(s, 2)) },
      { label: 'Do what the slave says, and look behind you.', hint: () => 'Stress −3', effect: (s) => fx.join('You see ten thousand men in step, and the empty places in the ranks. You are glad that he said it', fx.stress(s, -3)) },
    ],
  },
  stage_atrium: {
    id: 'stage_atrium', image: '🕯', title: (_s, c) => `${String(c.name)} Lies at Home`, valid: holds, stage: stage('funeral'),
    text: (s, c) => (isChristian(s)
      ? `They have washed the body and wrapped it in linen. The brothers and sisters of the church have come, without being sent for, and sit along the wall. They do not wail, as the neighbours expected. They pray, and then somebody goes to see about food.`
      : houseHasMasks(s)
        ? `Your ${c.rel} lies in the atrium on a high couch, feet to the door. The household has called the name aloud, and called it again, and has had no answer. The cupboards of the ancestors stand open along the wall, and cypress hangs outside, so that nobody shall walk in without knowing.`
        : `You have closed the eyes and washed the body, and put a coin in the mouth for the ferryman. The women have let their hair down. The neighbours come in one at a time, stand for a little, and say what people say.`) + '\n\nIt will be some hours before anything has to be decided.',
    options: [
      { label: 'Sit with the body through the night.', hint: () => 'Stress −2', effect: (s) => fx.join('The lamp burns down, and you light another. Towards morning you find that you have been talking aloud', fx.stress(s, -2)) },
      { label: 'Stand at the door and thank everyone who comes.', hint: () => 'Popularity +1, stress +1', effect: (s) => fx.join('You take each hand, and say each name', fx.popularity(s, 1), fx.stress(s, 1)) },
      { label: 'Find out what was owed, and pay it.', hint: () => '−300 denarii; dignitas +1', blocked: (s) => (s.player.money < 300 ? 'You need 300 denarii.' : null),
        effect: (s) => fx.join('A baker, a mason, and an old woman who will not say what it was for', fx.money(s, -300), fx.dignitas(s, 1)) },
    ],
  },
  stage_heir: {
    id: 'stage_heir', image: '🕯', title: () => 'The Night Before the Funeral', valid: holds, stage: stage('funeral'),
    text: (s, c) => `${c.deceased} lies in the atrium, feet to the door. ${houseHasMasks(s) ? 'The actors have come for the masks, and are being shown which ancestor walks in front of which. ' : ''}The whole house has gone quiet, and then you understand why. Everyone in it is waiting to be told what to do, and it is you they are waiting for.\n\nTomorrow the procession goes to the Forum.`,
    options: [
      { label: 'Go round the house and speak to everyone in it.', hint: () => 'Stress −2; it does not change the odds of a good speech tomorrow', effect: (s) => fx.join('The cook cries, and the old doorkeeper calls you by the dead man\'s title without noticing', fx.stress(s, -2)) },
      { label: 'Sit up with a tablet and work out what must be said.',
        hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 7))}: if you give the speech tomorrow, its odds +${EDGE}%; otherwise −${EDGE}%`,
        blocked: (s) => (age(s, player(s)) < 12 ? 'You are too young to speak in the Forum.' : null),
        effect: (s, c) => (fx.roll(s, fx.checkChance(s, 'oratory', 7))
          ? fx.join('Towards morning you cross out all of it but four lines, and those are good', carry(s, c, EDGE))
          : fx.join('By morning you have six pages, no sleep, and no beginning', carry(s, c, -EDGE))) },
      { label: 'Stand at the door and thank everyone who comes.', hint: () => 'Popularity +1, stress +1', effect: (s) => fx.join('They look at you a little longer than they used to', fx.popularity(s, 1), fx.stress(s, 1)) },
    ],
  },
  stage_bier: {
    id: 'stage_bier', image: '⚱', title: () => 'Before the Procession', valid: holds, stage: stage('funeral'),
    text: (s, c) => `The street outside the house of ${who(c, s)} is full from wall to wall. The flute-players are trying their instruments, and a man with a list is putting people in their order. You have come early. Several people have noticed that you have come at all.`,
    options: [
      plain('Take your place in the line, and wait.', 'Safe', (s) => (s.princepsId === s.playerId ? 'The man with the list bows, and moves the whole line back a step. You wait for the bier as anyone would' : 'It is not a bad place. You wait for the bier with the rest')),
      tries('Go in and say a word to the family.', 'oratory', 7, 'You say it simply, and it is taken simply', 'You have hardly begun when they turn to the next man'),
      tries('Listen to what the old men are saying about him.', 'learning', 7, 'You hear a story that nobody has written down, and you will know where to use it', 'You hear four stories, and in each of them he did the same thing in a different war'),
    ],
  },
};
Object.assign(EVENTS, EV);
