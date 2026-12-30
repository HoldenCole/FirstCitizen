// Seers, prophets, holy men and teachers (R861): whom he can go and hear, where he is, in the year he is there (data/vates.ts).
// One action, a scene the first time and a line after it. Some of them tell him what is to come. What they said is kept, and in
// time it comes out or it does not; the game holds no thumb on the scale. (Every saying is of a kind that ancient seers did
// give: Cicero laughs at most of them in On Divination 2.)
import type { GameState } from './types';
import { VATES, vatesById, type Pious, type Vates, type Way } from '../data/vates';
import { ACTIONS } from './actions';
import { absMonth } from './courts';
import * as fx from './effects';
import { EVENTS } from './events';
import { favour } from './faith';
import { hunted, merit, meritNote } from './faithState';
import { placeOf } from './place';
import { isChristian, rel } from './religionState';
import { clamp, rand } from './rng';
import { told, type Ctx } from './scenae';
import { log, player, sgn, yearLabel } from './util';
import { isWard } from './childState';

const STAT = { learning: 'Learning', oratory: 'Oratory', intrigue: 'Intrigue', martial: 'Martial' } as const;
const hereNow = (s: GameState): string => { const p = placeOf(s); return s.player.inRome && !player(s).exiled ? 'rome' : p.prov ?? ''; };
/** Whom he could go and hear this month. */
export const vatesHere = (s: GameState): Vates[] => { const at = hereNow(s); return VATES.filter((v) => v.years.some(([a, b]) => s.year >= a && s.year <= b) && (v.at === 'rome' ? at === 'rome' : v.at.includes(at))); };
const waysFor = (s: GameState, v: Vates): Way[] => v.ways.filter((x) => !x.for || (x.for === 'xn' ? isChristian(s) : x.for === 'gods' ? !isChristian(s) : !!s.player.soldier || player(s).traits.includes('veteran')));
const met = (s: GameState, id: string): boolean => (s.sflags.vatesMet ?? '').split(' ').includes(id);

/** The part of a choice that is a matter of religion, in the hint's words, exactly as it will be paid. */
function piousWords(s: GameState, x: Pious | undefined): string {
  if (!x) return '';
  return [x.pietas && !isChristian(s) ? `pietas ${sgn(x.pietas)}` : '', x.fav && s.year >= 33 ? `the Christians' regard ${sgn(x.fav)}` : '', x.merit ? meritNote(s, x.merit) : '', x.up ? `${STAT[x.up]} may grow` : '', x.gospel && !s.flags.heardGospel && !isChristian(s) ? 'you could then ask to be taught' : '', x.foretold ? 'you are told something that is to come' : ''].filter(Boolean).join(', ');
}
function payPious(s: GameState, x: Pious | undefined, by: string): string {
  if (!x) return '';
  const out: string[] = [];
  if (x.pietas && !isChristian(s)) { const r = rel(s); r.pietas = clamp(r.pietas + x.pietas, 0, 100); out.push(`pietas ${sgn(x.pietas)}`); }
  if (x.fav) out.push(favour(s, x.fav));
  if (x.merit) out.push(merit(s, x.merit));
  if (x.up) out.push(fx.improve(s, x.up));
  if (x.gospel) s.flags.heardGospel = 1;
  const line = x.foretold ? foretell(s, by) : '';
  return [out.filter(Boolean).join('; ').replace(/^./, (c) => c.toUpperCase()), line].filter(Boolean).join('.\n\n');
}

// ————————————————— What was foretold —————————————————
interface Dictum { id: string; months: number; ok: (s: GameState) => boolean; say: string; snap: (s: GameState) => number; true: (s: GameState, was: number) => boolean; came: string; not: string }
const kin = (s: GameState): number => Object.values(s.people).filter((p) => p.alive && p.familyId === s.playerFamilyId && p.id !== s.playerId).length;
const DICTA: Dictum[] = [
  { id: 'mourning', months: 24, ok: (s) => kin(s) >= 2, say: '"There will be cypress at your door before the second harvest."', snap: (s) => Object.values(s.people).filter((p) => !p.alive && p.familyId === s.playerFamilyId).length, true: (s, w) => Object.values(s.people).filter((p) => !p.alive && p.familyId === s.playerFamilyId).length > w,
    came: 'There is cypress at your door', not: 'There has been no cypress at your door' },
  { id: 'cradle', months: 30, ok: (s) => !!player(s).spouseId, say: '"You will hear a child cry in your house that has not cried there yet."', snap: (s) => player(s).childrenIds.length, true: (s, w) => player(s).childrenIds.length > w, came: 'There is a child crying in the next room', not: 'It has been quiet in the nursery' },
  { id: 'face', months: 48, ok: (s) => !!s.princepsId && s.princepsId !== s.playerId, say: '"The next purse you are given will have another face on it."', snap: () => 0, true: (s) => s.sflags.foretoldWho !== (s.princepsId ?? ''), came: 'The new coins have a new face on them', not: 'It is still the same face on the coins' },
  { id: 'war', months: 24, ok: () => true, say: '"I see men sharpening things, and it is not for the vintage."', snap: (s) => s.world.wars.length, true: (s, w) => s.world.wars.length > w, came: 'The gates of the camp are open, and there is a new war', not: 'Nobody has sharpened anything, beyond what is usual' },
  { id: 'purse', months: 24, ok: (s) => s.player.money > 2_000, say: '"You will look for your money, and there will be a hole where it was."', snap: (s) => Math.round(s.player.money), true: (s, w) => s.player.money < w / 2, came: 'You have been through the accounts twice. More than half of it is gone', not: 'The money is where you left it' },
  { id: 'gold', months: 36, ok: (s) => s.player.money >= 0, say: '"You will be richer by as much again, and you will not sleep any better."', snap: (s) => Math.round(Math.max(1_000, s.player.money)), true: (s, w) => s.player.money >= w * 2, came: 'You have twice what you had. You are lying awake, thinking about it', not: 'You are no richer, and you sleep as you always did' },
  { id: 'road', months: 36, ok: (s) => s.player.inRome, say: '"You will wake up in a place where they do not say your name properly."', snap: () => 0, true: (s) => !s.player.inRome, came: 'The boy who brings the water gets your name wrong, and you remember', not: 'Everyone still says your name as your mother did' },
  { id: 'sick', months: 30, ok: (s) => player(s).health > 55, say: '"Look after your chest."', snap: () => 0, true: (s) => player(s).health < 45, came: 'You are lying down and looking at the ceiling, and it comes back to you', not: 'There has been nothing the matter with your chest' },
];
export function foretell(s: GameState, by: string): string {
  if (s.sflags.foretold) return 'As to what is to come, you are told that you have been told already.';
  const list = DICTA.filter((d) => d.ok(s) && !d.true(s, d.snap(s)));
  const d = list[Math.floor(rand(s) * list.length)];
  if (!d) return '';
  s.sflags.foretold = d.id; s.sflags.foretoldBy = by; s.sflags.foretoldWho = s.princepsId ?? '';
  s.flags.foretoldAt = absMonth(s); s.flags.foretoldYear = s.year; s.flags.foretoldWas = d.snap(s);
  return `${d.say} That is all, and it is not explained.`;
}
/** For the page of the gods: what he was told, by whom, and until when it may come. */
export function foretoldLine(s: GameState): string | undefined {
  const d = DICTA.find((x) => x.id === s.sflags.foretold);
  return d && `${s.sflags.foretoldBy}, ${yearLabel(s.flags.foretoldYear ?? s.year)}: ${d.say}`;
}
const forget = (s: GameState): void => { for (const k of ['foretold', 'foretoldBy', 'foretoldWho']) delete s.sflags[k]; for (const k of ['foretoldAt', 'foretoldWas', 'foretoldYear']) delete s.flags[k]; };
export function vatesMonthly(s: GameState): void {
  const id = s.sflags.foretold;
  if (!id || s.gameOver) return;
  const d = DICTA.find((x) => x.id === id), by = s.sflags.foretoldBy;
  if (!d) { forget(s); return; }
  if (d.true(s, s.flags.foretoldWas ?? 0)) {
    const r = rel(s);
    log(s, `${d.came}. ${d.say} You were told, by ${by}.${isChristian(s) ? '' : ' Pietas +2.'}`, 'family');
    if (!isChristian(s)) r.pietas = clamp(r.pietas + 2, 0, 100);
    s.flags.foretoldTrue = (s.flags.foretoldTrue ?? 0) + 1;
    forget(s);
  } else if (absMonth(s) - (s.flags.foretoldAt ?? 0) > d.months) {
    log(s, `${d.not}. ${d.say} The time for it has gone by, and ${by} was wrong, or was talking to somebody else.`, 'family');
    forget(s);
  }
}

// ————————————————— Going to see them —————————————————
const wait = (s: GameState, v: Vates): string | undefined => { const n = 12 - (absMonth(s) - (s.flags[`vates_${v.id}`] ?? -1e6)); return n > 0 ? `You were there lately. In ${n} month${n > 1 ? 's' : ''}.` : undefined; };
const RISK = 0.05;
const risky = (s: GameState, v: Vates): boolean => v.kind === 'church' && hunted(s);
ACTIONS.push({
  id: 'seek_vates', name: 'Go and Hear a Prophet or a Teacher', category: 'religion',
  desc: 'Oracles, astrologers, holy men, philosophers, apostles: every age has its own, and people walk a long way to ask them something.',
  visible: (s) => !isWard(s) && vatesHere(s).length > 0,
  blocked: (s) => (s.player.soldier && hereNow(s) === 'rome' ? 'You are not given leave for that.' : null),
  arg: { kind: 'route', label: 'Whom?', options: (s) => vatesHere(s).map((v) => ({ value: v.id, label: v.name, detail: `${v.who}.${met(s, v.id) ? ' You have met. Stress −3.' : ''}${risky(s, v) ? ` In a persecution, ${Math.round(RISK * 100)}% that you are seen.` : ''}`, disabled: wait(s, v) })) },
  run: (s, arg) => {
    const v = vatesById(arg ?? '');
    if (!v) return 'There is nobody there.';
    s.flags[`vates_${v.id}`] = absMonth(s);
    let seen = '';
    if (risky(s, v) && rand(s) < RISK) { s.pending.push({ eventId: isChristian(s) ? 'christian_denounced' : 'court_suspicion', ctx: {} }); seen = 'Somebody wrote down who went in'; }
    if (met(s, v.id)) return fx.join(v.again ?? 'You sit at the back this time, and hear it again. It is not quite the same, or you are not', fx.stress(s, -3), seen);
    s.sflags.vatesMet = `${s.sflags.vatesMet ?? ''} ${v.id}`.trim();
    s.pending.push({ eventId: 'vates_met', ctx: { id: v.id } });
    return fx.join(`You go to find ${v.name.replace(/^(The|A|An) /, (x) => x.toLowerCase())}`, seen);
  },
});
const who = (c: Ctx): Vates => vatesById(String(c.id)) ?? VATES[0];
EVENTS.vates_met = told({ id: 'vates_met', image: '🕯', title: (_s, c) => who(c).name }, {
  beat: (s, c) => { const v = who(c); return { text: v.text, opts: waysFor(s, v).map((x) => { const w = piousWords(s, x.x); return w ? { ...x, also: [x.also, w].filter(Boolean).join(', ') } : x; }) }; },
  acts: 1, most: 4,
  then: (s, c, i, _x, out, ok) => { const v = who(c), way = waysFor(s, v)[i]; if (!ok) return out; const paid = payPious(s, way?.x, v.name.replace(/^The /, 'the ')); return paid ? `${out}\n\n${/[.!?]"?$/.test(paid) ? paid : `${paid}.`}` : out; },
});
