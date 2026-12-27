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
import { holdAir, isBattleChapter, stageAsk, stageView } from './stage';
import { VERSES } from './triumph';
import { comrade, fightScene, isWall as wallScene } from './soldier';
import { isChristian } from './religionState';
import { age, houseHasMasks, player, shortName, inRomeWords } from './util';
import * as T from '../data/battleTexts';
import { fieldOf, fieldTags } from './stageField';
import { tellIndex, untold } from './told';
import { openPrima } from './primaComitia';
import { fellAt } from './mortesState';
import { homeward } from './exReditus';
import { hasTurn, surprise } from './trialTurn';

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
  if (id === 'trial_speech' && hasTurn(s)) return ['trial_turn'];
  if (id === 'exile_ends' && homeward(s, c)) return ['ex_home'];
  if (id === 'triumph') return ['stage_gate', 'stage_way'];
  if (id === 'death_in_family') return s.player.inRome && Number(c.age ?? 99) >= 12 ? ['stage_atrium'] : [];
  if (id === 'succession') return fellAt(String(c.cause ?? '')) ? [] : !c.where || inRomeWords(c.where) || /in his house/.test(String(c.where)) ? ['stage_heir'] : []; // a man who died in Gaul does not lie in his hall that night (R835)
  if (id === 'rival_funeral' || id === 'tiro_funeral') return ['stage_bier'];
  return [];
}

/** Put the first steps before the scene that is about to be shown. Asking twice changes nothing. */
export function openStages(s: GameState): void {
  openPrima(s);
  openLeads(s);
  holdAir(s);
}
function openLeads(s: GameState): void {
  const pe = s.pending[0];
  if (!pe || pe.ctx.led || pe.ctx.main || !stageAsk(s, pe)) return;
  const leads = leadsOf(s, pe);
  if (!leads.length) return;
  const of = leads.length + 1;
  const { edge: _edge, rt: _rt, ...ctx } = pe.ctx;
  pe.ctx = { ...pe.ctx, led: 1, step: of, of };
  s.pending.unshift(...leads.map((eventId, i) => ({ eventId, ctx: { ...ctx, main: pe.eventId, step: i + 1, of } })));
  if (leads[0] === 'trial_turn') Object.assign(s.pending[0].ctx, surprise(s));
  // the words are chosen now, once, from those that this life has not heard and that suit the field (data/battleTexts.ts)
  for (const p of s.pending.slice(0, leads.length)) { const list = OPENS[p.eventId]?.(p.ctx); if (list) p.ctx.line = pickLine(s, list[0], list[1], tagsOf(s, p)); }
  retell(s, s.pending[0], EVENTS[s.pending[0].eventId]);
}
/** A wall that he must climb, and not one that he stands on. */
const isWall = (c: Ctx): boolean => wallScene(c) && fieldOf(c, '')?.ground !== 'rampart';
type Pool = [key: string, list: T.FieldLine[]];
/** What each first step of a battle opens with. */
const OPENS: Record<string, (c: Ctx) => Pool> = {
  stage_stand: (c) => (isWall(c) ? ['standWall', T.STAND_WALL] : ['stand', T.STAND]),
  stage_shock: (c) => (isWall(c) ? ['shockWall', T.SHOCK_WALL] : ['shock', T.SHOCK]),
  stage_wing: (c) => (c.walls ? ['wingWall', T.WING_WALL] : ['wing', T.WING]),
  stage_road: () => ['road', T.ROAD],
  stage_dawn: () => ['dawn', T.DAWN],
};
const tagsOf = (s: GameState, p: PendingEvent | undefined): string[] => { const v = p && stageView(s, p); return v?.kind === 'battle' ? fieldTags(v.look) : []; };
/** A line that belongs to this field and has not been told, else one of the general ones, else the longest unheard. */
function pickLine(s: GameState, key: string, list: T.FieldLine[], tags: string[]): number {
  for (const t of tags) { const own = untold(s, `st_${key}`, list.map((l, i) => (l.at === t ? i : -1)).filter((i) => i >= 0)); if (own.length) return tellIndex(s, `st_${key}`, own); }
  return tellIndex(s, `st_${key}`, list.map((l, i) => (l.at ? -1 : i)).filter((i) => i >= 0));
}
/** The words chosen for a scene, or the first of the list where none were (a scene looked at on its own). */
const lineOf = (c: Ctx, list: T.FieldLine[]): string => list[Number(c.line ?? 0)]?.t ?? list[0].t;
const say = (s: GameState, c: Ctx, key: string, list: T.FieldLine[]): string => list[pickLine(s, key, list, tagsOf(s, mainOf(s, c)))].t;


const mainOf = (s: GameState, c: Ctx): PendingEvent | undefined => s.pending.find((p) => p.eventId === c.main && !!p.ctx.led);
/** The decisive scene is still to come, and still has its reason. */
const holds = (s: GameState, c: Ctx): boolean => {
  const m = mainOf(s, c), ev = m && EVENTS[m.eventId];
  return !!m && !!ev && (!ev.valid || ev.valid(s, m.ctx));
};
const WHAT = 'what follows';
/** Write the way the first steps went on the decisive scene; `press` is what it opens with for a man in the ranks. */
function carry(s: GameState, c: Ctx, d: number, press = '', of = WHAT): string {
  const m = mainOf(s, c);
  if (!m) return '';
  if (d) m.ctx.edge = Number(m.ctx.edge ?? 0) + d;
  if (press) m.ctx.press = press;
  return d ? `the odds of ${of} ${d > 0 ? '+' : '−'}${Math.abs(d)}%` : '';
}
const STAT: Record<StatKey, string> = { oratory: 'Oratory', martial: 'Martial', intrigue: 'Intrigue', stewardship: 'Stewardship', learning: 'Learning' };
type Say = string | ((s: GameState, c: Ctx) => string);
const sayOf = (t: Say, s: GameState, c: Ctx) => (typeof t === 'string' ? t : t(s, c));
/** An answer that tries something: a check, and the odds of what follows go up or down by the same amount. */
const tries = (label: string, stat: StatKey, difficulty: number, good: Say, bad: Say, press: [Say, Say] = ['', ''], of = WHAT): EventOption => ({
  label,
  hint: (s) => `${STAT[stat]} check ${pct(fx.checkChance(s, stat, difficulty))}: the odds of ${of} +${EDGE}%; otherwise −${EDGE}%`,
  effect: (s, c) => (fx.roll(s, fx.checkChance(s, stat, difficulty)) ? fx.join(sayOf(good, s, c), carry(s, c, EDGE, sayOf(press[0], s, c), of)) : fx.join(sayOf(bad, s, c), carry(s, c, -EDGE, sayOf(press[1], s, c), of))),
});
/** An answer that leaves the odds alone. */
const plain = (label: string, hint: string, text: Say, gain: (s: GameState) => string[] = () => [], press: Say = '', of = WHAT): EventOption => ({
  label, hint: () => `${hint}; it does not change the odds of ${of}`,
  effect: (s, c) => { carry(s, c, 0, sayOf(press, s, c)); return fx.join(sayOf(text, s, c), ...gain(s)); },
});
const stage = (kind: 'battle' | 'triumph' | 'funeral') => (_s: GameState, c: Ctx) => ({ kind, step: Number(c.step ?? 1), of: Number(c.of ?? 1) });

/** What the press opens with, for a man in the ranks; and with what his own first throw did to it. */
const pressOf = (s: GameState, c: Ctx): string => (isWall(c) ? say(s, c, 'pressWall', T.PRESS_WALL) : say(s, c, 'press', T.PRESS));
const from = (key: string, list: T.FieldLine[]): Say => (s, c) => say(s, c, key, list);
const general = (_s: GameState, c: Ctx): string => {
  const id = String(c.main), hist = /^hwc_/.test(id) ? HIST_BY_ID[id.split('_')[1]] : undefined;
  const day = hist?.chapters.find((x) => id.endsWith(`_${x.id}`));
  return `${day ? `${hist!.title}: ${day.title}.\n\n` : ''}${lineOf(c, T.DAWN)}`;
};

const mate = (s: GameState): string => comrade(s).split(',')[0];
const who = (c: Ctx, s: GameState): string => { const p = s.people[String(c.dead ?? c.pid ?? '')]; return p ? shortName(p) : 'the dead man'; };
/** what a funeral's first step can help or harm: words over the dead, not a fight */
const PRAISE = 'speaking well of him';
const childToRide = (s: GameState) => player(s).childrenIds.map((id) => s.people[id]).find((k) => k?.alive && age(s, k) >= 4 && age(s, k) < 17);

const EV: Record<string, EventDef> = {
  stage_stand: {
    id: 'stage_stand', image: '🛡', title: (_s, c) => (isWall(c) ? 'Under the Wall' : 'Before the Shock'), valid: holds, stage: stage('battle'),
    text: (s, c) => `${fightScene(c)}\n\n${lineOf(c, isWall(c) ? T.STAND_WALL : T.STAND).replace(/\bMATE\b/g, mate(s))}`,
    options: [
      plain('Keep your shield up and watch the standard.', 'Safe', from('keep', T.R_KEEP), undefined, pressOf),
      tries('Step out of the rank and throw first.', 'martial', 7, from('throw', T.R_THROW), from('short', T.R_SHORT),
        [(s, c) => `${pressOf(s, c)} ${say(s, c, 'gap', T.GAP)}`, (s, c) => `${pressOf(s, c)} ${say(s, c, 'marked', T.MARKED)}`]),
      plain('Talk to the man beside you until it starts.', 'Stress −2', from('talk', T.R_TALK), (s) => [fx.stress(s, -2)], pressOf),
    ],
  },
  stage_shock: {
    id: 'stage_shock', image: '⚔', title: () => 'The First Shock', valid: holds, stage: stage('battle'),
    text: (s, c) => `${String(mainOf(s, c)?.ctx.press ?? (isWall(c) ? T.PRESS_WALL : T.PRESS)[0].t)}\n\n${lineOf(c, isWall(c) ? T.SHOCK_WALL : T.SHOCK)}`,
    options: [
      plain('Lean on your shield and give no ground.', 'Safe', from('lean', T.R_LEAN), undefined, from('even', T.EVEN)),
      tries('Step over him into the front rank.', 'martial', 8, from('front', T.R_FRONT), from('late', T.R_LATE), [from('ahead', T.AHEAD), from('behind', T.BEHIND)]),
      tries('Call the step, so that the file moves together.', 'oratory', 7, from('call', T.R_CALL), from('unheard', T.R_UNHEARD), [from('ahead', T.AHEAD), from('behind', T.BEHIND)]),
    ],
  },
  stage_wing: {
    id: 'stage_wing', image: '⛺', title: (_s, c) => (c.walls ? 'The Night Before the Assault' : 'The Night Before'), valid: holds, stage: stage('battle'),
    text: (s, c) => {
      const g = s.people[s.player.staffPost?.governorId ?? ''], who = g ? shortName(g) : 'the general';
      const you = s.player.staffPost?.role === 'tribune' ? 'two cohorts' : 'the left wing';
      return lineOf(c, c.walls ? T.WING_WALL : T.WING).replace(/\bWHO\b/g, who).replace(/\bYOU\b/g, you).replace(/(^|[.!?]["”]? |\n\n)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
    },
    options: [
      plain('Go to bed, as the old centurions do.', 'Stress −2', 'You sleep, to your own surprise', (s) => [fx.stress(s, -2)]),
      tries('Walk over the ground while you can see it.', 'martial', 8, 'You find the ditch that is on nobody\'s tablet, and move your men twenty paces to the left of it', 'You are out until dark, learn nothing, and put your men where the ground is worst'),
      tries('Go round the fires and talk to your men.', 'oratory', 7, 'You find something to say at each fire, and they laugh in the right place', 'You say too much, and they look at each other: an officer who talks like that expects to lose'),
    ],
  },
  stage_road: {
    id: 'stage_road', image: '🌲', title: () => 'The Birds Have Stopped', valid: holds, stage: stage('battle'),
    text: (_s, c) => {
      const many = c.main === 'ambush';
      return lineOf(c, T.ROAD).replace(/\bCOLUMN\b/g, many ? 'the column' : 'your escort').replace(/\bHEAD\b/g, many ? 'the head of the column' : 'the advance party').replace(/(^|[.!?] )([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
    },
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
      plain('Give your orders, and send them to their places.', 'Safe', from('orders', T.R_ORDERS)),
      tries('Ride out and see the ground for yourself.', 'martial', 9, from('ride', T.R_RIDE), from('seen', T.R_SEEN)),
      tries('Speak to the soldiers before they march out.', 'oratory', 8, from('speech', T.R_SPEECH), from('wind', T.R_WIND)),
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
      plain('Take your place in the line, and wait.', 'Safe', (s) => (s.princepsId === s.playerId ? 'The man with the list bows, and moves the whole line back a step. You wait for the bier as anyone would' : 'It is not a bad place. You wait for the bier with the rest'), undefined, '', PRAISE),
      tries('Go in and say a word to the family.', 'oratory', 7, 'You say it simply, and it is taken simply', 'You have hardly begun when they turn to the next man', undefined, PRAISE),
      tries('Listen to what the old men are saying about him.', 'learning', 7, 'You hear a story that nobody has written down, and you will know where to use it', 'You hear four stories, and in each of them he did the same thing in a different war', undefined, PRAISE),
    ],
  },
};
Object.assign(EVENTS, EV);
