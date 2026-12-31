// Where a man was born, and of what people (R870; the towns are in data/origines.ts, the days that came to them in
// data/patriaDays.ts, what his father left him in data/origoScenes.ts). Chosen on the new-game pages (ui/patria.tsx); a game
// begun without a word of it goes on exactly as it did, and nothing here touches the dice until a choice with odds is taken.
//
// What it does: two gifts, more from over the sea than from Italy; a street of friends for a man of the city; the votes of his
// own town, which grow with what the town thinks of him, against what Rome thinks of people from there; his home on the map,
// his tongue, and the odds that he was brought up a Christian; a town to go back to, and to give things to, until it asks him
// to be its patron; and the news from there, as history had it.
import { BOYS, FATHERS, familyThere, KIN_OF, PATRIA_BY_ID, type HomePick, type Left, type Patria } from '../data/origines';
import { CAMP, COMES_BACK, GOVERNS, KNEW_HIM, PATRON, WAR_AT_HOME } from '../data/origoScenes';
import { PATRIA_DAYS, type PatriaDay } from '../data/patriaDays';
import { ACTIONS } from './actions';
import { absMonth } from './courts';
import * as fx from './effects';
import { EVENTS } from './events';
import { isWard } from './childState';
import { isCaptive } from './captiveState';
import { foeName } from './foeName';
import { clamp } from './rng';
import { told, type Beat } from './scenae';
import type { Background, GameState, StatKey } from './types';
import { age, fullName, log, player } from './util';
import { homeRegard, lot, NAMES, patria } from './origoState';
import { orphan, tookOf, whyOf } from './solusState';
import { TOOK, WHY } from '../data/solus';

// ————————————————— What the town thinks of him —————————————————
export function regard(s: GameState, n: number): string {
  if (!n || !patria(s) || patria(s)!.kind === 'city') return '';
  const was = homeRegard(s);
  s.flags.homeRegard = clamp(was + n, 0, 100);
  const d = s.flags.homeRegard - was;
  return d ? `the town's opinion of you ${d > 0 ? '+' : '−'}${Math.abs(d)}` : '';
}
// ————————————————— The scenes —————————————————
const withHome = (o: HomePick[]): Beat['opts'] => o.map((x) => ({ ...x, also: [x.also, x.home ? `the town's opinion of you ${x.home > 0 ? '+' : '−'}${Math.abs(x.home)}` : '', x.up ? `${NAMES[x.up]} +1` : ''].filter(Boolean).join(', ') || undefined }));
function paid(s: GameState, x: HomePick | undefined, out: string, ok: boolean): string {
  if (!x || !ok) return out;
  const more = [x.home ? regard(s, x.home) : '', x.up ? fx.improve(s, x.up) : ''].filter(Boolean).join('; ');
  return more ? `${out}\n\n${more.charAt(0).toUpperCase()}${more.slice(1)}.` : out;
}
/** A man who was born a slave has no uncle to write to him: it is the people of the house that sold him who do. */
const FREED: [RegExp, string][] = [[/\b(y)our (?:father's|uncle's)(?= )/gi, "$1our old master's"], [/\bin the time of your grandfather\b/g, 'before anybody was born'], [/\b(y)our (?:uncle|brother-in-law)\b/gi, '$1our old master'], [/\b(y)our (?:aunt|sister)\b/gi, '$1our old mistress'], [/\b(y)our (?:cousin|mother)(s?)\b(?!')/gi, '$1our old friend$2'], [/\byour mother's\b/g, "your old master's"]];
const freed = (t: string): string => FREED.reduce((o, [re, to]) => o.replace(re, to), t);
const asFreed = (b: { text: string; opts: HomePick[] }): typeof b => ({ text: freed(b.text), opts: b.opts.map((o) => ({ ...o, say: freed(o.say), then: freed(o.then), ...(o.bad ? { bad: freed(o.bad) } : {}) })) });
/** Everything here is his own: an heir was born in Rome, and is told of the town in a line. */
const his = (s: GameState): boolean => s.player.generation === 1 && !!patria(s);
const here = (s: GameState): boolean => s.player.inRome && !player(s).exiled && !isWard(s);
type Scene = { title: string; image: string; beat: { text: string; opts: HomePick[] } };
function scene(id: string, get: (s: GameState, c: Record<string, string | number>) => Scene | undefined, more?: (s: GameState, i: number) => void): void {
  const got = get; get = (s, c) => { const x = got(s, c); return x && s.sflags.background === 'libertus' ? { ...x, beat: asFreed(x.beat) } : x; };
  EVENTS[id] = { ...told({ id, image: '🏠', title: (s, c) => get(s, c)?.title ?? '' }, {
    beat: (s, c) => { const x = get(s, c); return x && { text: x.beat.text, opts: withHome(x.beat.opts) }; },
    acts: 1, most: 3,
    then: (s, c, i, _x, out, ok) => { const r = paid(s, get(s, c)?.beat.opts[i], out, ok); more?.(s, i); return r; },
  }) };
}
/** Before its own year a town asks the question of a neighbour (data/origines.ts `before`). */
const firstOf = (p: Patria, year: number): Scene => { const q = p.before && year < p.before[0] ? PATRIA_BY_ID[p.before[1]] : p; return { ...q.first, image: '🏠' }; };
scene('ori_first', (s) => { const p = patria(s); return p && p.kind !== 'city' ? firstOf(p, s.year) : undefined; });
scene('ori_camp', (s) => { const p = patria(s); return p && (p.kind === 'city' ? CAMP('Rome', 'nobody ever comes from Rome, they only go there') : CAMP(p.name, p.known)); });
scene('ori_father', (s) => KNEW_HIM[s.sflags.oriFather as StatKey]);
const debt = (s: GameState): number => (!orphan(s) && KIN_OF[s.sflags.background as Background] === 'house' ? 6_000 : 400);
scene('ori_left', (s, c) => { const x = COMES_BACK[c.what as Left]; return x && { title: x.title, image: x.image, beat: x.beat(debt(s)) }; }, (s) => { delete s.sflags.oriLeft; });
scene('ori_war', (s, c) => { const p = patria(s); return p && WAR_AT_HOME(p.name, String(c.foe ?? 'the enemy')); });
scene('ori_governor', (s) => { const p = patria(s); return p && GOVERNS(p.name); });
scene('ori_patron', (s) => { const p = patria(s); return p && PATRON(p.name); });
for (const d of PATRIA_DAYS) scene(d.id, () => d);
/** The same news, to a man who is in a camp or a province when it comes: he cannot stand in the Forum, or meet them at the gate. */
const NEWS = new Map(PATRIA_DAYS.map((d) => [d.id, d]));
scene('ori_news', (s, c) => {
  const p = patria(s), d = NEWS.get(String(c.day)); if (!p || !d) return undefined;
  const sum = s.player.soldier ? 20 : 300;
  return { title: d.title, image: '✉', beat: { text: `A letter has found you, a good while after it was written.\n\n${d.beat.text.split('\n\n')[0]}`, opts: [
    { say: d.gone ? 'Send something to whoever is left.' : 'Send home what you can spare.', then: 'It goes with a man whose cousin is going that way. It gets there, which is not usual, and it is written down who had sent it', g: { money: -sum }, home: d.gone ? undefined : 8 },
    { say: 'Write back, and ask after everybody by name.', then: 'It takes three sheets. You had not known that you remembered so many of them', g: { stress: 1 }, home: d.gone ? undefined : 3 },
    { say: 'Read it out to the people you are with.', then: 'They are quiet, for them. Then they each tell you what happened to theirs', g: { stress: -4 } }] } };
});
for (const [id, image] of [['ori_camp', '⛺'], ['ori_war', '🔥'], ['ori_governor', '🏛'], ['ori_patron', '📜'], ['ori_news', '✉'], ...PATRIA_DAYS.map((d) => [d.id, d.image])]) EVENTS[id].image = image;

/** A day that the general telling of the age would tell him too: his own town's is the one that he hears. */
const TWICE: Record<string, string[]> = {
  ori_pom_end: ['ver_vesuvius'], ori_med_peace: ['edict_milan'], ori_uti_cato: ['hg_fin_utica'], ori_lug_claudius: ['adulatio_gauls'], ori_tar_rock: ['hg_pun_tarentum'], ori_tar_sack: ['hg_pun_slaves'],
};
const due = (d: PatriaDay, s: GameState): boolean => d.town === s.sflags.patria && d.y === s.year && d.m === s.month;
const say = (s: GameState, eventId: string, ctx: Record<string, string | number> = {}): void => { s.pending.push({ eventId, ctx }); };
/** He is having a bad time of it: ill with care, or poor who was not, or before a court. */
const inTrouble = (s: GameState): boolean => s.player.stress >= 65 || !!s.player.trial || (s.player.money < 100 && !s.player.soldier);
const somebody = (s: GameState): boolean => { const o = player(s).offices.map((x) => x.office); return o.some((x) => ['quaestor', 'aedile', 'praetor', 'consul'].includes(x)) && s.stats.monthsPlayed > 18 || age(s, player(s)) >= 45; };

export function origoMonthly(s: GameState): void {
  const p = patria(s);
  if (!p || s.gameOver) return;
  const n = s.stats.monthsPlayed, pc = player(s), free = here(s) && s.pending.length < 2, first = his(s);
  // the days that history brought to the town
  for (const d of PATRIA_DAYS) {
    if (!due(d, s) || s.flags[`ori_day_${d.id}`]) continue;
    s.flags[`ori_day_${d.id}`] = 1;
    if (d.gone) s.flags.patriaGone = s.year;
    if (first && !isWard(s) && !isCaptive(s)) { if (here(s)) say(s, d.id); else say(s, 'ori_news', { day: d.id }); const twin = TWICE[d.id]; if (twin) s.pending = s.pending.filter((e) => !twin.includes(e.eventId)); }
    else log(s, `News from ${p.name}, where ${first ? 'you were born' : 'your house comes from'}: ${d.title.charAt(0).toLowerCase() === d.title.charAt(0) ? d.title : `"${d.title}"`}.`, 'family');
  }
  for (const d of PATRIA_DAYS) if (d.town === p.id && first && d.y === s.year && TWICE[d.id]) s.pending = s.pending.filter((e) => !TWICE[d.id].includes(e.eventId));
  // a war at home, once in ten years
  const war = p.kind === 'province' && first && free && !s.flags.patriaGone && s.year - (s.flags.oriWarAt ?? -1e4) >= 10 ? s.world.wars.find((w) => w.province === p.prov && w.startedYear >= s.year - 1) : undefined;
  if (war) { s.flags.oriWarAt = s.year; say(s, 'ori_war', { foe: foeName(war.name) }); return; }
  // governor of his own people
  if (first && p.kind === 'province' && s.player.command?.province === p.prov && !s.flags.oriGoverned) { s.flags.oriGoverned = 1; say(s, 'ori_governor'); return; }
  // the tablet of a patron
  if (p.kind !== 'city' && !s.flags.patriaGone && !s.flags.patriaPatron && homeRegard(s) >= 60 && free) { s.flags.patriaPatron = s.year; say(s, 'ori_patron'); return; }
  if (!first) return;
  if (s.player.soldier && n >= 2 && !s.flags.oriCamp && s.pending.length < 2) { s.flags.oriCamp = 1; say(s, 'ori_camp'); return; }
  if (!free) return;
  const at = (word: string, from: number, span: number): boolean => n >= from + (lot(s.seed, word) % span);
  if (p.kind !== 'city' && !s.flags.oriFirst && at('first', 4, 5)) { s.flags.oriFirst = 1; say(s, 'ori_first'); return; }
  const kin = KIN_OF[s.sflags.background as Background];
  if (kin !== 'slave' && s.sflags.background !== 'heir' && !s.flags.oriFather && at('father', 16, 14)) { s.flags.oriFather = 1; say(s, 'ori_father'); return; }
  const what = s.sflags.oriLeft as Left | undefined;
  if (!what || s.flags.oriLeft || (what === 'note' && !at('note', 9, 8)) || (what === 'key' && !at('key', 40, 40)) || (what === 'sword' && !at('sword', 34, 30)) || (what === 'letter' && !somebody(s)) || (what === 'friend' && !(n > 8 && inTrouble(s)) && n < 150)) return;
  if (!pc.alive) return;
  s.flags.oriLeft = 1;
  say(s, 'ori_left', { what });
}

// ————————————————— Going home, and doing something for it —————————————————
interface Gift { id: string; name: string; cost: number; home: number; dignitas: number; then: (t: string) => string; again?: true }
export const GIFTS: Gift[] = [
  { id: 'master', name: 'Pay for a schoolmaster', cost: 2_000, home: 10, dignitas: 1, then: (t) => `They had been sending their boys away to learn to read, and the boys at ${t} had not been coming back. You pay one third, and make the fathers find the rest, so that they shall care who it is` },
  { id: 'library', name: 'Give a library', cost: 20_000, home: 20, dignitas: 5, then: (t) => `There are six hundred rolls in it, and a bench. On the day that it opens the whole council of ${t} goes in, with clean hands, and looks at the outsides` },
  { id: 'baths', name: 'Build baths', cost: 60_000, home: 35, dignitas: 10, then: (t) => `They have hot water at ${t}. It is all that anybody talks about for a year. Your name is over the door in letters a foot high, and the steam gets at the last two of them` },
];
const gave = (s: GameState, id: string): boolean => (s.sflags.patriaGave ?? '').split(' ').includes(id);
const PLEAD_WAIT = 36, VISIT_WAIT = 12;
const since = (s: GameState, k: string): number => absMonth(s) - (s.flags[k] ?? -1e6);
const waiting = (s: GameState, k: string, months: number): string | undefined => { const n = months - since(s, k); return n > 0 ? `In ${n} month${n > 1 ? 's' : ''}` : undefined; };
const fare = (p: Patria): number => (p.kind === 'province' ? 300 : 40);
const pleads = (s: GameState): number => fx.checkChance(s, 'oratory', 8);
ACTIONS.push({
  id: 'home_town', name: 'The Town You Come From', category: 'self',
  desc: 'Go home, or do something for it. A town remembers who did: its people come to vote, and in time it may ask you to be its patron.',
  visible: (s) => { const p = patria(s); return !!p && p.kind !== 'city' && !s.flags.patriaGone && !isWard(s); },
  blocked: (s) => (s.player.soldier ? 'You are not given leave for that.' : !s.player.inRome ? 'You are too far away.' : null),
  arg: { kind: 'route', label: 'What will you do for it?', options: (s) => {
    const p = patria(s); if (!p) return [];
    const now = `Their opinion of you is ${homeRegard(s)} of 100.`, poor = (c: number) => (s.player.money < c ? `You need ${c.toLocaleString('en-US')} denarii` : undefined);
    return [
      { value: 'visit', label: `Go back to ${p.name}`, detail: `${now} ${fare(p)} denarii, stress −8, the town's opinion of you +6`, disabled: waiting(s, 'patriaVisit', VISIT_WAIT) ?? poor(fare(p)) },
      ...(player(s).senator ? [{ value: 'plead', label: 'Speak for the town in the Senate', detail: `${Math.round(pleads(s) * 100)}%: the town's opinion of you +14, influence −1; otherwise +3, influence −3`, disabled: waiting(s, 'patriaPlead', PLEAD_WAIT) }] : []),
      ...GIFTS.filter((g) => !gave(s, g.id)).map((g) => ({ value: g.id, label: g.name, detail: `${g.cost.toLocaleString('en-US')} denarii: the town's opinion of you +${g.home}, dignitas +${g.dignitas}`, disabled: poor(g.cost) })),
    ];
  } },
  run: (s, arg) => {
    const p = patria(s); if (!p) return 'There is nowhere to go back to.';
    if (arg === 'visit') {
      const k = (s.flags.patriaVisits ?? 0) % p.visits.length;
      s.flags.patriaVisit = absMonth(s); s.flags.patriaVisits = (s.flags.patriaVisits ?? 0) + 1;
      return fx.join(p.visits[k], fx.money(s, -fare(p)), fx.stress(s, -8), regard(s, 6));
    }
    if (arg === 'plead') {
      s.flags.patriaPlead = absMonth(s);
      return fx.roll(s, pleads(s))
        ? fx.join(`It is about water, and a boundary. You had meant to be brief. By the end they can all see the place, and the men from ${p.name} at the back have stopped pretending that they are not crying`, fx.influence(s, -1), regard(s, 14))
        : fx.join(`It is about water, and a boundary, and it is the last thing before dinner. "We heard you," say the men from ${p.name}, afterwards. "You were quite right"`, fx.influence(s, -3), regard(s, 3));
    }
    const g = GIFTS.find((x) => x.id === arg);
    if (!g || gave(s, g.id)) return 'It has that already.';
    s.sflags.patriaGave = `${s.sflags.patriaGave ?? ''} ${g.id}`.trim();
    s.player.houseHistory.push(`${s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`}: ${fullName(player(s))} gave ${p.name} ${g.id === 'master' ? 'a schoolmaster' : g.id === 'library' ? 'a library' : 'its baths'}.`);
    return fx.join(g.then(p.name), fx.money(s, -g.cost), fx.dignitas(s, g.dignitas), regard(s, g.home));
  },
});

/** The line on his own card. */
export function originLine(s: GameState): string | undefined {
  const p = patria(s);
  if (!p) return undefined;
  const gen = s.player.generation > 1;
  if (p.kind === 'city') return gen ? undefined : 'Born in Rome.';
  if (s.flags.patriaGone) return `${gen ? 'The house comes from' : 'Born at'} ${p.name}, which is no more.`;
  return `${gen ? 'The house comes from' : 'Born at'} ${p.name}${s.flags.patriaPatron ? ', and is its patron' : ''}. Their opinion of ${gen ? 'the house' : 'you'} there is ${homeRegard(s)} of 100.`;
}
/** His people, for the reader who asks. */
export function peopleLine(s: GameState): string | undefined {
  const bg = s.sflags.background as Background, kin = KIN_OF[bg], f = s.sflags.oriFather as StatKey, b = s.sflags.oriBoy as StatKey;
  if (s.player.generation > 1 || !patria(s) || !f || !b || !kin) return undefined;
  const x = FATHERS[kin][f];
  return `${familyThere(patria(s)!, bg, s.year)} ${kin === 'slave' ? `In his house ${x.say.charAt(0).toLowerCase()}${x.say.slice(1)}.` : `Your father ${bg === 'heir' ? 'is well known' : x.was}.`} You were ${BOYS[b].say.charAt(0).toLowerCase()}${BOYS[b].say.slice(1)}.${orphan(s) ? ` When you were a boy ${WHY[whyOf(s)].was}, and ${TOOK[tookOf(s)].done}.` : ''}`.trim();
}
