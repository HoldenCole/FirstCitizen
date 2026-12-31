// What a man does with his months changes with his years (R877). Four ages: the games of seven to eleven; the work of twelve to
// fifteen, beside the man who answers for him; sixteen to twenty, when the city opens to him a door at a time; and from
// fifty-five an old man's days. Where a thing has an older or a younger form it keeps its place in the list and changes its
// name, so that the list grows no longer. The words are data/gradus.ts; what is on the list at all, engine/gradusState.ts.
import { ACTIONS, study, type ActionDef } from './actions';
import { friendsOf, guardianOf, heirsElder, isWard } from './childState';
import { hasAtrium } from './house';
import { EVENTS } from './events';
import { playmates } from './childhood';
import { AT, APER, AVIS, BIRD, BIRD_LINES, CARCER, COURT, COURT_ALONE, DINNER, DOOR_QUARRELS, ERRANDS, HOUSE_WORDS, HUNT, JUDGES, NIGHT, NOCTU, ORDER, PARTS, REST, RIDE, SIGILLUM, STABLES, STAGES, SWIM, SWIM_OF, SWUM, TEACH, VERBUM, WORDS, type Lines, type Part, type Scene, type SceneOpt } from '../data/gradus';
import { inStages, partGiven, partSon, stageOpen } from './gradusState';
import { NAMES } from './origoState';
import { chance, clamp, rand, randInt } from './rng';
import { told, type Ctx, type Gain, type Pick } from './scenae';
import { askRank } from './senateVoice';
import { orphanBoy } from './solusState';
import type { GameState, Person, StatKey } from './types';
import { addOpinion, age, log, player, shortName, stat } from './util';
import * as fx from './effects';

const me = (s: GameState): number => age(s, player(s));
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const absMonth = (s: GameState): number => s.year * 12 + s.month;
const upper = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const act = (id: string): ActionDef => { const a = ACTIONS.find((x) => x.id === id); if (!a) throw new Error(`gradus: no action ${id}`); return a; };
/** The next of a list, in order, begun at another place in each game. */
function next(s: GameState, key: string, list: readonly string[]): string { const k = `gra_l_${key}`, n = s.flags[k] ?? Math.abs(s.seed + key.length) % list.length; s.flags[k] = n + 1; return list[n % list.length]; }
/** What it did, in numbers; a thing that could not change says nothing. */
const sum = (...parts: string[]): string => { const l = parts.filter((x) => x && !/can rise no higher|can fall no lower/.test(x)); return l.length ? ` ${upper(l.join('; '))}.` : ''; };
const times = (s: GameState, id: string): number => (s.flags[`gra_n_${id}`] = (s.flags[`gra_n_${id}`] ?? 0) + 1);

// ————————————————— The man he goes with —————————————————
/** His father, if he is the heir of a living man; else his guardian; a boy with nobody has nobody. */
const over = (s: GameState): Person | undefined => heirsElder(s) ?? (orphanBoy(s) ? undefined : guardianOf(s));
const tie = (s: GameState): string => { const p = over(s); return !p ? '' : p.id === player(s).fatherId ? 'father' : heirsElder(s)?.id === p.id ? 'grandfather' : 'guardian'; };
const overName = (s: GameState): string => { const p = over(s), t = tie(s); return !p ? '' : t === 'guardian' ? shortName(p) : `your ${t}`; };
const Tie = (s: GameState): string => upper(tie(s));
const named = (t: string, who: string): string => t.replace(/\{(who|n)\}'s/g, who.endsWith('s') ? `${who}'` : `${who}'s`).replace(/\{(who|n)\}/g, who).replace(/(^|[.?!]"? |\n\n)your (father|grandfather)/g, (_m, a: string, b: string) => `${a}Your ${b}`);
const of = (who: string): string => `${who}${who.endsWith('s') ? '\'' : '\'s'}`;
const big = (s: GameState): boolean => isWard(s) && me(s) >= AT.big;

/** A boy's lesson: the words are the age's own, the odds and the point are those of any study. */
const lesson = (s: GameState, k: StatKey, key: string, l: Lines, who = ''): string => study(s, k, [named(next(s, `${key}_y`, l.yes), who), named(next(s, `${key}_n`, l.no), who)], [named(l.no[(s.flags[`gra_l_${key}_n`] ?? 0) % l.no.length], who)]).replace(/([^.!?")]|[^.]\))$/, '$1.');

/** One scene for each, once, on the day that he has done it often enough. */
function due(s: GameState, id: string, n: number, at: number, c: Ctx = {}): void {
  if (n < at || s.flags[`gra_did_${id}`] || s.pending.length) return;
  s.flags[`gra_did_${id}`] = 1;
  s.pending.push({ eventId: `gra_${id}`, ctx: c });
}
/** The friend whom a scene is about: one he has, or one whom he might have. */
const mate = (s: GameState, small = false): Ctx => { const l = small ? playmates(s).sort((a, b) => age(s, a) - age(s, b)) : [...friendsOf(s).filter((p) => p.alive && !p.exiled), ...playmates(s)]; return l[0] ? { pid: l[0].id } : {}; };
const mateName = (s: GameState, c: Ctx): string => { const p = s.people[String(c.pid ?? '')]; return p ? shortName(p) : 'Rufus'; };

// ————————————————— The boy's list, by age —————————————————
interface Older { name?: (s: GameState) => string | undefined; desc?: (s: GameState) => string | undefined; gain?: (s: GameState) => string | undefined; odds?: (s: GameState) => number | undefined; visible?: (s: GameState, was: boolean) => boolean; run?: (s: GameState, arg?: string) => string | undefined }
/** The same place in the list, in the form that his age gives it. */
function byAge(id: string, o: Older): void {
  const a = act(id), { nameNow, descNow, gain, odds, visible, run } = a;
  a.nameNow = (s) => o.name?.(s) ?? nameNow?.(s) ?? a.name;
  a.descNow = (s) => o.desc?.(s) ?? descNow?.(s) ?? a.desc;
  if (gain || o.gain) a.gain = (s) => o.gain?.(s) ?? gain?.(s) ?? '';
  if (o.odds) a.odds = (s) => o.odds!(s) ?? odds?.(s) ?? 1;
  if (o.visible) a.visible = (s) => o.visible!(s, visible?.(s) ?? true);
  if (o.run) a.run = (s, arg) => o.run!(s, arg) ?? run(s, arg);
}
byAge('rest', {
  name: (s) => (isWard(s) && s.player.inRome ? (me(s) < 5 ? REST.baby.name : me(s) < AT.big ? REST.small.name : hasAtrium(s) ? REST.big.name : REST.bigStreet.name) : undefined),
  desc: (s) => (isWard(s) && s.player.inRome ? `${(me(s) < 5 ? REST.baby : me(s) < AT.big ? REST.small : hasAtrium(s) ? REST.big : REST.bigStreet).desc} Reduces stress and restores health.` : undefined),
  run: (s) => (isWard(s) && s.player.inRome ? `${next(s, 'rest', (me(s) < 5 ? REST.baby : me(s) < AT.big ? REST.small : hasAtrium(s) ? REST.big : REST.bigStreet).lines)}` + sum(fx.stress(s, -18), fx.health(s, 3)) : undefined),
});
byAge('child_play', {
  name: (s) => (big(s) ? 'Go About with a Friend' : undefined),
  desc: (s) => (big(s) ? 'You are too old for knucklebones, or say so. Walk about the city with him and find out what he thinks. The men you know now will sit beside you later.' : undefined),
});
byAge('child_forum', {
  name: (s) => (!isWard(s) ? undefined : big(s) ? (over(s) ? `Sit Beside Your ${Tie(s)} in Court` : 'Get to the Front of the Court') : 'Play at Judges'),
  desc: (s) => (!isWard(s) ? undefined : big(s) ? (over(s) ? 'Carry the tablets, keep quiet, and see how a case is won. It is not always won by the better speech.' : 'Nobody will bring you, so be there first. An advocate wants somebody to laugh at the right place.')
    : 'A stool for the praetor, two boys with brooms for his lictors, and somebody who has taken a pear. You learn to speak by shouting at your friends.'),
  gain: (s) => (big(s) ? '25% chance you also learn intrigue, from what is said behind the columns' : ''),
  run: (s) => {
    if (!isWard(s)) return undefined;
    if (!big(s)) { const out = lesson(s, 'oratory', 'judges', JUDGES); due(s, 'carcer', times(s, 'judges'), 4, mate(s, true)); return out; }
    const who = overName(s), out = lesson(s, 'oratory', who ? 'court' : 'alone', who ? COURT : COURT_ALONE, who);
    return chance(s, 0.25) ? `${out} Behind the columns two men are agreeing on a price: ${fx.improve(s, 'intrigue')}.` : out;
  },
});
byAge('child_campus', {
  name: (s) => (!isWard(s) ? undefined : big(s) ? (hasAtrium(s) ? 'Ride and Hunt' : 'Ride the Young Horses') : s.flags.gra_swim ? 'Ride, and Fight with Wooden Swords' : 'Learn to Swim and Ride'),
  desc: (s) => (!isWard(s) ? undefined : big(s) ? (hasAtrium(s) ? 'Out before it is light, with dogs and nets, and somebody else\'s horse. One time in ten you come home hurt.' : 'The stables by the Circus want somebody light to take the young ones out. They do not ask whose son you are. One time in ten you are thrown.')
    : s.flags.gra_swim ? 'On the Field of Mars, with a pony and a post to hit. A boy is expected to be hard.' : `The Tiber, with a rope round you, and after that a pony. Swimming: ${s.flags.gra_n_swim ?? 0} of ${SWIM_OF} days in the water, and at the last of them you can swim (health +5).`),
  run: (s) => {
    if (!isWard(s)) return undefined;
    if (big(s)) {
      const hall = hasAtrium(s), out = lesson(s, 'martial', hall ? 'hunt' : 'stables', hall ? HUNT : STABLES), hurt = chance(s, 0.1);
      if (hall) due(s, 'aper', times(s, 'hunt'), 4);
      return `${out}${hurt ? ` You are thrown on the way home: ${fx.health(s, -6)}.` : sum(fx.health(s, 1))}`;
    }
    const out = lesson(s, 'martial', s.flags.gra_swim ? 'ride' : 'swim', s.flags.gra_swim ? RIDE : SWIM);
    if (s.flags.gra_swim) return `${out}${chance(s, 0.06) ? ` A fall from the horse: ${fx.health(s, -5)}.` : sum(fx.health(s, 1))}`;
    const n = times(s, 'swim');
    if (n < SWIM_OF) return `${out}${sum(`Swimming: ${n} of ${SWIM_OF} days in the water`, fx.health(s, 1))}`;
    s.flags.gra_swim = 1; log(s, 'You can swim.', 'family');
    return `${out} ${SWUM}${sum('You can swim', fx.health(s, 5))}`;
  },
});
byAge('child_salutatio', {
  name: (s) => (big(s) ? `Carry Your ${Tie(s)}'s Messages` : undefined),
  desc: (s) => (big(s) ? `By heart or in wax, to the right man, and home again with what he said and how he looked when he said it. If it goes well ${overName(s)} thinks better of you (opinion +1).` : undefined),
  gain: (s) => (big(s) ? 'One time in five there is a coin in it as well' : ''),
  visible: (s, was) => (big(s) ? !!over(s) : was),
  run: (s) => {
    if (!big(s)) return undefined;
    const k: StatKey = (s.flags.gra_n_errand ?? 0) % 2 ? 'oratory' : 'intrigue', was = player(s).stats[k], out = lesson(s, k, 'errand', ERRANDS), g = over(s), ok = player(s).stats[k] > was;
    if (ok && g) addOpinion(g, 1);
    const coin = chance(s, 0.2) ? ` He gives you something for your trouble: ${fx.money(s, randInt(s, 1, 8))}.` : '';
    due(s, 'sigillum', times(s, 'errand'), 4);
    return `${out}${ok && g ? ` ${upper(overName(s))}: opinion +1.` : ''}${coin}`;
  },
});
byAge('child_mother', {
  name: (s) => (big(s) && hasAtrium(s) ? 'Serve at Dinner, and Listen' : undefined),
  desc: (s) => (big(s) && hasAtrium(s) ? 'Carry the water and the bread, and be nobody. Men say things over a boy\'s head that they would not say before his guardian.' : undefined),
  visible: (s, was) => (big(s) && hasAtrium(s) ? !!over(s) || was : was),
  run: (s) => {
    if (!big(s) || !hasAtrium(s)) return undefined;
    const m = s.people[player(s).motherId ?? ''], out = lesson(s, 'intrigue', 'dinner', DINNER);
    if (!m?.alive) return `${out}${sum(fx.stress(s, -3))}`;
    addOpinion(m, 4);
    return `${out} Afterwards your mother asks you who said what, and tells you why.${sum(fx.stress(s, -4), 'your mother\'s opinion +4')}`;
  },
});
/** A night out goes well this often; caught, and hurt, share the rest. */
const NIGHT_WELL = 0.6;
byAge('child_mischief', {
  name: (s) => (big(s) ? 'Go Out at Night with Your Friends' : undefined),
  desc: (s) => (!isWard(s) ? undefined : big(s) ? `Over the wall when the house is asleep. ${pct(NIGHT_WELL)} it goes well (stress −15, and a friend likes you better); 20% you are caught${over(s) ? ' (opinion −8)' : ' (a fine)'}; 20% there is a fight (health −6, and half the time a point of martial skill).`
    : 'Slip away and see Rome: the markets, the river, the wrong streets. 70% it goes well (stress −15); you may be caught, or hurt.'),
  odds: (s) => (big(s) ? NIGHT_WELL : undefined),
  run: (s) => {
    if (!isWard(s)) return undefined;
    if (!big(s)) return undefined;
    const r = rand(s), c = mate(s), p = s.people[String(c.pid ?? '')], g = over(s), calm = fx.stress(s, r >= NIGHT_WELL && r < 0.8 ? -9 : -15); // caught, it was not worth so much
    due(s, 'noctu', times(s, 'night'), 3, c);
    if (r < NIGHT_WELL) { if (p) addOpinion(p, 4); return `${next(s, 'night', NIGHT)}${sum(calm, p ? `${shortName(p)} likes you better (opinion +4)` : '')}`; }
    if (r < 0.8) { if (g) addOpinion(g, -8); return `You come home between two men with lanterns.${sum(calm, g ? `${of(overName(s))} opinion −8` : s.player.money > 0 ? fx.money(s, -Math.min(8, s.player.money)) : '')}`; }
    return `There are five of them in the lane as well, and they were there first.${sum(calm, fx.health(s, -6), chance(s, 0.5) ? `you find out how to hit somebody, ${fx.improve(s, 'martial')}` : '')}`;
  },
});

// ————————————————— The bird —————————————————
const birdOdds = (s: GameState): number => clamp(0.4 + stat(player(s), 'learning') * 0.03, 0.4, 0.8);
ACTIONS.push({
  id: 'child_bird', name: 'Teach a Bird to Talk', category: 'boyhood',
  desc: `The bird-seller by the bridge has one that will talk, he says. It costs ${BIRD.cost} denarii, and then a great deal of patience.`,
  descNow: (s) => (s.sflags.gra_word ? `The same words, the same way, every day. It knows ${s.flags.gra_n_bird ?? 0} of ${BIRD.of} parts of them.` : `The bird-seller by the bridge has one that will talk, he says. It costs ${BIRD.cost} denarii, and then a great deal of patience.`),
  visible: (s) => isWard(s) && !s.flags.gra_did_avis && (me(s) < AT.big || !!s.sflags.gra_word),
  cost: (s) => (s.sflags.gra_word ? 0 : BIRD.cost), odds: (s) => (s.sflags.gra_word ? birdOdds(s) : 1),
  run: (s) => {
    if (!s.sflags.gra_word) { fx.money(s, -BIRD.cost); s.sflags.gra_word = 'salve'; s.pending.push({ eventId: 'gra_verbum', ctx: {} }); return `You have two denarii in your hand when you go out, and a bird in it when you come back.${sum(fx.stress(s, -3))}`; }
    const ok = fx.roll(s, birdOdds(s));
    if (!ok) return `${next(s, 'bird_n', BIRD_LINES.no)}${sum(`${s.flags.gra_n_bird ?? 0} of ${BIRD.of}`, fx.stress(s, -2))}`;
    const n = times(s, 'bird');
    due(s, 'avis', n, BIRD.of);
    return `${next(s, 'bird_y', BIRD_LINES.yes)}${sum(`${Math.min(n, BIRD.of)} of ${BIRD.of}`, fx.stress(s, -4))}`;
  },
});

// ————————————————— The scenes of a boyhood —————————————————
function scene(id: string, image: string, get: (s: GameState, c: Ctx) => Scene, more?: (s: GameState, k: string) => void): void {
  const full = (s: GameState, c: Ctx): Scene => { const x = get(s, c), fix = (t: string): string => named(t, overName(s)); return { ...x, text: fix(x.text), opts: x.opts.map((o) => ({ ...o, then: fix(o.then), ...(o.bad ? { bad: fix(o.bad) } : {}) })) }; };
  const extra = (s: GameState, c: Ctx, o: SceneOpt, ok: boolean, tell: boolean): string => {
    const g = over(s), n = ok ? o.tut : o.btut, p = s.people[String(c.pid ?? '')], out: string[] = [];
    if (ok && o.up) out.push(tell ? `${NAMES[o.up]} +1` : fx.improve(s, o.up));
    if (g && n) { if (!tell) addOpinion(g, n); out.push(`${of(overName(s))} opinion ${n < 0 ? '−' : '+'}${Math.abs(n)}`); }
    if (ok && o.pal && p) { if (!tell) { addOpinion(p, 12, 'What you did for him as a boy'); if (!friendsOf(s).includes(p)) s.flags[`fr_${p.id}`] = Math.min(2, (s.flags[`fr_${p.id}`] ?? 0) + 1); } out.push(`${of(shortName(p))} opinion +12`); }
    if (tell && ok && o.also) out.push(o.also);
    return out.join(', ');
  };
  EVENTS[id] = told({ id, image, title: (s, c) => full(s, c).title, valid: (s) => isWard(s) && s.player.inRome }, {
    beat: (s, c) => { const x = full(s, c); return { text: x.text, opts: x.opts.map((o): Pick => ({ k: o.k, say: o.say, then: o.then, g: o.g as Gain, p: o.p, bad: o.bad, bg: o.bg as Gain, also: extra(s, c, o, true, true) || undefined, alsoBad: o.bad ? extra(s, c, o, false, true) || undefined : undefined })) }; },
    acts: 1,
    then: (s, c, i, x, out, went) => {
      const o = full(s, c).opts[i], plus = extra(s, c, o, went, false);
      if (x.k) more?.(s, x.k);
      return plus ? (/\n\n[^\n]*\.$/.test(out) ? `${out.slice(0, -1)}; ${plus}.` : `${out}\n\n${upper(plus)}.`) : out;
    },
  });
}
scene('gra_carcer', '⚖', (s, c) => CARCER(fx.checkChance(s, 'martial', 4), fx.checkChance(s, 'oratory', 4), mateName(s, c)));
scene('gra_verbum', '🕊', (s) => ({ ...VERBUM, opts: WORDS.map((w): SceneOpt => ({ k: w.id, say: w.id === 'nomen' ? `Your own name: "${player(s).praenomen}."` : w.say, then: 'It listens with its head on one side. It is not going to be quick', also: `${w.why}; ${BIRD.of} good months, and it will say it` })) }), (s, k) => { s.sflags.gra_word = k; });
scene('gra_avis', '🕊', (s) => AVIS(s.sflags.gra_word ?? 'salve', player(s).praenomen, hasAtrium(s)));
scene('gra_aper', '🏹', (s) => APER(fx.checkChance(s, 'martial', 7)));
scene('gra_sigillum', '🚪', (s) => SIGILLUM(overName(s) || 'Your guardian', fx.checkChance(s, 'intrigue', 6)));
scene('gra_noctu', '🌙', (s, c) => NOCTU(mateName(s, c), fx.checkChance(s, 'martial', 6), overName(s)));

// ————————————————— Sixteen to twenty: what he has done opens the next door —————————————————
const opened = (s: GameState): string[] => STAGES.filter((x) => stageOpen(s, x)).map((x) => x.id);
const seen = (s: GameState): string[] => (s.sflags.gra_open ?? '').split(' ').filter(Boolean);
/** What has come open since he last looked, said once; '' if nothing has. */
function newDoors(s: GameState): string {
  if (!inStages(s)) return '';
  const first = s.sflags.gra_open === undefined, was = seen(s), now = opened(s);
  s.sflags.gra_open = now.join(' ') || '-';
  const l = STAGES.filter((x) => now.includes(x.id) && !was.includes(x.id)).map((x) => x.name);
  return first || !l.length ? '' : `New on your list: ${l.join('; ')}.`;
}
for (const id of ['tirocinium', 'befriend', 'sacrifice', 'manage_estates', 'take_calling', 'abroad_season', 'plead_case']) {
  const a = act(id), run = a.run;
  a.run = (s, arg) => {
    if (!inStages(s)) return run(s, arg);
    if (s.sflags.gra_open === undefined) newDoors(s);
    const out = run(s, arg); times(s, id);
    const say = newDoors(s);
    return say ? `${out}${/[.!?")]$/.test(out) ? '' : '.'} ${say}` : out;
  };
}

// ————————————————— From fifty-five —————————————————
const old = (s: GameState): boolean => !isWard(s) && me(s) >= AT.old;
const KEYS: StatKey[] = ['oratory', 'martial', 'intrigue', 'stewardship', 'learning'];
const away = (s: GameState): string | null => (s.player.inRome && !player(s).exiled ? null : 'You are away from Rome.');
const once = (s: GameState, k: string, why: string): string | null => (s.flags[`gra_at_${k}`] === absMonth(s) ? why : null);

/** The young of his own house, and those whom he took on (engine/elder.ts). */
export function pupils(s: GameState): Person[] {
  const pc = player(s), kids = pc.childrenIds.map((id) => s.people[id]).filter(Boolean), theirs = kids.flatMap((c) => c.childrenIds.map((id) => s.people[id])).filter(Boolean);
  const all = [...new Set([...theirs, ...kids, ...Object.values(s.people).filter((p) => p.familyId === s.playerFamilyId || s.flags[`pupil_${p.id}`] !== undefined)])];
  return all.filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.id !== s.playerId && age(s, p) >= 8 && age(s, p) <= 25).slice(0, 8);
}
/** What he can learn from this old man: the thing in which there is most between them. */
const gap = (s: GameState, p: Person): [StatKey, number] => KEYS.map((k): [StatKey, number] => [k, player(s).stats[k] - p.stats[k]]).sort((a, b) => b[1] - a[1])[0];
export const teachOdds = (d: number): number => clamp(0.15 + d * 0.035, 0.1, 0.7);
ACTIONS.push(
  {
    id: 'senex_docet', name: 'Teach a Young Man', category: 'social',
    desc: 'You have done with the wooden sword and the cold river. Sit on the bench, and tell somebody what he is doing wrong. He learns what you know best and he does not.',
    visible: old, blocked: away,
    arg: { kind: 'person', label: 'Whom will you teach?', options: (s) => [
      ...pupils(s).map((p) => { const [k, d] = gap(s, p); return { value: p.id, label: `${shortName(p)} · ${age(s, p)}`, detail: `${NAMES[k]}: his ${p.stats[k]}, yours ${player(s).stats[k]}. ${pct(teachOdds(d))}: his ${k} +1. His opinion +2 and your stress −2 in any case.`, disabled: d < 2 ? 'He knows what you know.' : s.flags[`gra_t_${p.id}`] === absMonth(s) ? 'He has had enough of you for one month.' : undefined }; }),
      { value: 'street', label: 'Whoever stops to listen', detail: `The benches by the temple of Castor, in the sun. ${pct(fx.checkChance(s, 'oratory', 7))}: popularity +2; otherwise nothing. Your stress −2 in any case.` },
    ] },
    run: (s, id) => {
      const p = s.people[id ?? ''], calm = fx.stress(s, -2);
      if (!p) return fx.roll(s, fx.checkChance(s, 'oratory', 7)) ? `There are four of them, and then there are thirty.${sum(fx.popularity(s, 2), calm)}` : `Two of them were waiting for somebody else.${sum(calm)}`;
      const [k, d] = gap(s, p), ok = fx.roll(s, teachOdds(d)), l = TEACH[k];
      s.flags[`gra_t_${p.id}`] = absMonth(s);
      if (ok) p.stats[k] = Math.min(25, p.stats[k] + 1);
      addOpinion(p, 2, 'You taught him');
      return `${named(next(s, `t_${k}_${ok ? 'y' : 'n'}`, ok ? l.yes : l.no), p.praenomen || shortName(p))}${sum(ok ? `${of(shortName(p))} ${k} +1` : 'No improvement this time', 'his opinion +2', calm)}`;
    },
  },
  {
    id: 'senex_iudex', name: 'Settle a Quarrel', category: 'law',
    desc: 'They come to your door with it now, because you are old and want nothing from either of them, and because the praetor costs money.',
    gain: () => 'Well: popularity +2, clients +1. Badly: popularity −1, stress +1.',
    visible: old, blocked: (s) => away(s) ?? once(s, 'iudex', 'There are no more of them this month.'),
    odds: (s) => settleOdds(s),
    run: (s) => {
      const i = s.flags.gra_l_door ?? Math.abs(s.seed) % DOOR_QUARRELS.length, q = DOOR_QUARRELS[i % DOOR_QUARRELS.length], ok = fx.roll(s, settleOdds(s));
      s.flags.gra_l_door = i + 1; s.flags.gra_at_iudex = absMonth(s);
      return `${q.q} ${ok ? q.yes : q.no}${ok ? sum(fx.popularity(s, 2), fx.clients(s, 1)) : sum(fx.popularity(s, -1), fx.stress(s, 1))}`;
    },
  },
  {
    id: 'senex_sententia', name: 'Speak Early in the Senate', category: 'politics',
    desc: 'The old are asked before the young. Say what you think while there is still somebody left to be persuaded.',
    descNow: (s) => (toFrame(s) ? `The House has a motion before it: "${s.senate.motion!.title}". You will be asked before the others, and what you say first they must all answer.` : `There is nothing before the House that will be remembered. Say something that will. ${upper(place(s))}.`),
    gain: (s) => (toFrame(s) ? 'You choose which side to take, and see the odds, before you speak' : 'Well: influence +3, dignitas +1. Badly: dignitas −1.'),
    visible: (s) => old(s) && !!player(s).senator, blocked: (s) => away(s) ?? (player(s).currentOffice === 'consul' ? 'You are in the chair: it is you who asks.' : null) ?? once(s, 'sententia', 'You have been heard this month.'),
    odds: (s) => (toFrame(s) ? 1 : fx.checkChance(s, 'oratory', 8)),
    run: (s) => {
      s.flags.gra_at_sententia = absMonth(s);
      if (toFrame(s)) { const m = s.senate.motion!; m.asked = 1; s.pending.push({ eventId: 'sententia_first', ctx: { mid: m.id } }); return 'You catch the consul\'s eye, and get to your feet. It takes some time, and he waits.'; }
      const ok = fx.roll(s, fx.checkChance(s, 'oratory', 8));
      return `${next(s, `curia_${ok ? 'y' : 'n'}`, ok ? HOUSE_WORDS.yes : HOUSE_WORDS.no)}${ok ? sum(fx.influence(s, 3), fx.dignitas(s, 1)) : sum(fx.dignitas(s, -1))}`;
    },
  },
  {
    id: 'senex_tradit', name: 'Give Your Son Part of the House', category: 'self',
    desc: 'You are the head of it still. But there are things that he could be doing, and you need not get up for them.',
    descNow: (s) => { const p = partSon(s), l = PARTS.filter((x) => partGiven(s, x.id)); return p && l.length ? `${shortName(p)} has ${l.map((x) => x.name.toLowerCase()).join(' and ')}. For each of them your stress falls by 1 a month, and once a year he is better at it. You can take one back.` : 'You are the head of it still. But there are things that he could be doing, and you need not get up for them. What you give him leaves your list, and he learns by it.'; },
    visible: (s) => old(s) && !!theSon(s), blocked: (s) => (player(s).exiled ? null : away(s)),
    arg: { kind: 'route', label: 'What will he have?', options: (s) => { const p = theSon(s); return PARTS.map((x) => (partGiven(s, x.id)
      ? { value: `-${x.id}`, label: `Take back ${lower(x.name)}`, detail: `It is yours again, and on your list. His opinion −15, your stress +2.` }
      : { value: x.id, label: x.name, detail: p ? `${shortName(p)} has it from now on: ${x.does}. It leaves your list. His opinion +12; ${x.stat} +1 now and once a year, up to ${LEARNS_TO}; your stress −1 a month.` : '' })); } },
    run: (s, arg) => {
      const p = theSon(s), back = !!arg?.startsWith('-'), x = PARTS.find((y) => y.id === arg?.replace(/^-/, ''));
      if (!p || !x) return 'You think about it, and leave it as it is.';
      const n = p.praenomen || shortName(p);
      if (back) { delete s.flags[`gra_p_${x.id}`]; addOpinion(p, -15, 'You took it back'); return `You ask ${n} for it. He gives it to you at once, and goes out, and does not shut the door.${sum(`${of(shortName(p))} opinion −15`, fx.stress(s, 2))}`; }
      s.sflags.gra_son = p.id; s.flags[`gra_p_${x.id}`] = absMonth(s);
      addOpinion(p, 12, 'You trusted him with it');
      if (p.stats[x.stat] < LEARNS_TO) p.stats[x.stat]++;
      log(s, `${shortName(p)} has ${lower(x.name)} from now on.`, 'family');
      return `${named(x.give, n)} ${of(shortName(p))} opinion +12, ${x.stat} ${p.stats[x.stat]}.`;
    },
  },
  {
    id: 'senex_ordinat', name: 'Put Your Affairs in Order', category: 'self',
    desc: 'Nobody has asked you to. One thing a year.',
    descNow: (s) => `Nobody has asked you to. One thing a year. This year: ${ORDER[Math.min(ORDER.length - 1, s.flags.gra_order ?? 0)].name}.`,
    gain: (s) => { const x = ORDER[Math.min(ORDER.length - 1, s.flags.gra_order ?? 0)]; return `Your stress −5; the man who has the house after you begins with dignitas +${x.heir}${x.prestige ? `; house prestige +${x.prestige}` : ''}`; },
    visible: (s) => old(s) && (s.flags.gra_order ?? 0) < ORDER.length,
    blocked: (s) => (s.flags.gra_orderYear === s.year ? 'You have done enough of that for one year.' : null),
    run: (s) => {
      const x = ORDER[s.flags.gra_order ?? 0];
      s.flags.gra_order = (s.flags.gra_order ?? 0) + 1; s.flags.gra_orderYear = s.year;
      s.flags.memoirHeirDig = (s.flags.memoirHeirDig ?? 0) + x.heir;
      if (x.prestige) s.families[s.playerFamilyId].prestige += x.prestige;
      return `${x.text}${sum(fx.stress(s, -5), `your heir will begin with dignitas +${x.heir}`, x.prestige ? `house prestige +${x.prestige}` : '')}`;
    },
  },
);
const lower = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
const settleOdds = (s: GameState): number => clamp(0.35 + stat(player(s), 'oratory') * 0.02 + stat(player(s), 'learning') * 0.015, 0.15, 0.9);
/** A motion on which nobody has yet had his word from him. */
const toFrame = (s: GameState): boolean => { const m = s.senate.motion; return !!m && !m.asked && !m.playerSpoke && m.proposerId !== s.playerId && m.route === 'senate'; };
const place = (s: GameState): string => { const n = askRank(s); return n <= 1 ? 'you are asked first of all' : n <= 12 ? `${n - 1} ${n === 2 ? 'man is' : 'men are'} asked before you` : 'there are a good many before you, still'; };
/** He learns by doing it until he is as good as this. */
export const LEARNS_TO = 14;
/** The son who would have it: the one who has something already, or the heir, or the eldest who is grown. */
export function theSon(s: GameState): Person | undefined {
  const now = partSon(s);
  if (now && PARTS.some((x) => partGiven(s, x.id))) return now;
  const l = player(s).childrenIds.map((id) => s.people[id]).filter((c): c is Person => !!c?.alive && !c.exiled && c.gender === 'm' && c.familyId === s.playerFamilyId && age(s, c) >= 17);
  return l.find((c) => c.id === s.player.heirId) ?? l.sort((a, b) => a.birthYear - b.birthYear)[0];
}
const KEEPS = 90;
export function gradusMonthly(s: GameState): void {
  if (s.gameOver) return;
  const say = newDoors(s);
  if (say) log(s, say, 'info');
  const has = PARTS.filter((x) => s.flags[`gra_p_${x.id}`]);
  if (!has.length) return;
  const p = partSon(s);
  if (!p) { // he is dead, or gone: it all comes back
    for (const x of has) delete s.flags[`gra_p_${x.id}`];
    delete s.sflags.gra_son;
    log(s, `${has.map((x) => x.name).join(', ')}: they are yours again. There is nobody to do it for you.`, 'family');
    return;
  }
  s.player.stress = Math.max(0, s.player.stress - has.length);
  if (has.some((x) => x.id === 'accounts')) for (const pr of s.player.properties) if (pr.condition < KEEPS) pr.condition = Math.min(KEEPS, pr.condition + 2);
  if (s.month === 0) { const up = has.filter((x: Part) => p.stats[x.stat] < LEARNS_TO); for (const x of up) p.stats[x.stat]++; if (up.length) log(s, `${shortName(p)} has had it for another year: ${up.map((x) => `${x.stat} ${p.stats[x.stat]}`).join(', ')}.`, 'family'); }
}
