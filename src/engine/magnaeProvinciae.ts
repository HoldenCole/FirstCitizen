// The great posts as stories (R612): the scenes of data/magnaeProvinciae.ts, one person through a whole term, and once more a
// year or so after it. One story at a time, spread over the months he has; a house does not live the same one twice. While
// it runs, or is about to, the shorter stories of a year in a province (engine/annusProvinciae.ts) wait.
import type { GameState } from './types';
import { lateWest } from './galliae';
import { EVENTS } from './events';
import { MAGNAE, type Magna, type MagnaKind, type MagnaScene, type MagnaStory } from '../data/magnaeProvinciae';
import { PROVINCES, provinceNameIn } from '../data/world';
import { imperialNames } from './factionNames';
import { PROVINCE_TONGUES } from './linguae';
import { told, type Ctx } from './scenae';
import { player } from './util';

const now = (s: GameState): number => s.stats.monthsPlayed;
/** Fewer months than this before the end of a term, and there is no time to begin. */
const ROOM = 7;
/** Between two scenes at the least and at the most; a governor's come closer, for a story of his province follows them. */
const GAP = [2, 6] as const, GOVERNS = 3;
/** The person of the post is met again so many months after it, at home, if so many scenes were told. */
export const AFTER_MONTHS = 9, TOLD_ENOUGH = 2;
const POST_KIND: Record<string, MagnaKind> = {
  leg_legionis: 'leg', praef_aegypti: 'aeg', praef_classis: 'cla', praef_annonae: 'ann', praef_urbi: 'urb', vicarius_urbis: 'vic', corrector: 'vic', consularis_campaniae: 'vic', vigil: 'vig', optio_vigilum: 'vig',
};
interface Seat { kind: MagnaKind; prov: string; where: string; /** months of it still to come */ left: number }
/** The great post he holds now, if his days in it are his own: no war to fight, and no march on Rome. */
export function seatOf(s: GameState): Seat | undefined {
  const c = s.player.command, p = s.player.post;
  if (s.gameOver || player(s).exiled || s.sflags.purple || (s.era === 'civil_war' && s.sflags.cwRebel === s.playerId)) return undefined;
  if (c) {
    if (c.war || c.province === 'italia' || !PROVINCES[c.province] || lateWest(s, c.province)) return undefined; // R709
    const years = c.untilYear - s.year - (s.year < 0 && c.untilYear > 0 ? 1 : 0);
    return { kind: !imperialNames(s) ? 'gov' : c.legions > 0 ? 'leg' : 'pro', prov: c.province, where: `${s.playerId}:${c.province}`, left: years * 12 + 12 - s.month };
  }
  // from Constantine on the praetorian prefect has no Guard: he is a judge
  const kind = p && (p.id === 'praef_praetorio' ? (s.year < 313 ? 'gua' : 'vic') : POST_KIND[p.id]);
  return p && kind ? { kind, prov: p.province ?? '', where: `${s.playerId}:${p.id}:${p.since}`, left: p.until - (s.year * 12 + s.month) } : undefined;
}
const storyOf = (kind: unknown): MagnaStory => MAGNAE.find((x) => x.id === kind) ?? MAGNAE[0];
const words = (x: unknown): string[] => String(x ?? '').split(' ').filter(Boolean);
const lived = (s: GameState, kind: MagnaKind): boolean => words(s.sflags.magnaSeen).includes(kind);
const mayBegin = (s: GameState, at: Seat | undefined): boolean => !!at && !lived(s, at.kind) && at.left >= ROOM && !s.sflags.provStory;

/** Is this story his now, or about to be? While only his leaving is still to come, a long term has room for another. */
export const magnaHolds = (s: GameState): boolean => {
  const at = seatOf(s);
  if (!at) return false;
  if (!s.sflags.magna || s.sflags.magnaAt !== at.where) return mayBegin(s, at);
  const x = storyOf(s.sflags.magna);
  return !(x.leaves && words(s.sflags.magnaDid).length === x.scenes.length - 1 && at.left > ROOM);
};

function magnaOf(s: GameState, kind: unknown, prov: string, did: string[]): Magna {
  const x = storyOf(kind), t = PROVINCE_TONGUES[prov], tongue = !t || (t.until !== undefined && s.year > t.until) ? 'latin' : t.t[0];
  return { who: typeof x.names === 'string' ? x.names : x.names[tongue] ?? x.names.latin, prov: prov ? provinceNameIn(prov, s.year) : 'Italy', name: player(s).praenomen, year: s.year, did: (n) => did[n] ?? '' };
}

/** It is over, told to the end or cut short: the person of it will be heard of again. */
function closed(s: GameState): void {
  const did = words(s.sflags.magnaDid);
  if (s.sflags.magna && did.length >= TOLD_ENOUGH && s.sflags.magnaAt?.startsWith(`${s.playerId}:`)) {
    s.sflags.magnaAft = [s.sflags.magna, s.sflags.magnaProv || '-', ...did].join(' ');
    s.flags.magnaAftAt = now(s) + AFTER_MONTHS;
  }
  delete s.sflags.magna; delete s.sflags.magnaDid; delete s.sflags.magnaProv;
}

function due(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const at = seatOf(s);
  if (s.sflags.magna && s.sflags.magnaAt !== at?.where) {
    // a war in the province, or a throne in dispute, only keeps it waiting: the same post is still his
    const holds = s.player.command ? s.sflags.magnaAt === `${s.playerId}:${s.player.command.province}` : !!s.player.post && s.sflags.magnaAt === `${s.playerId}:${s.player.post.id}:${s.player.post.since}`;
    if (holds) return undefined;
    closed(s);
  }
  if (at) {
    if (!s.sflags.magna) {
      if (!mayBegin(s, at)) return aftermath(s);
      if (s.sflags.magnaAt !== at.where) { s.sflags.magnaAt = at.where; s.flags.magnaNext = now(s) + 1; return undefined; }
      if (now(s) < (s.flags.magnaNext ?? 0)) return undefined;
      Object.assign(s.sflags, { magna: at.kind, magnaDid: '', magnaProv: at.prov, magnaSeen: [...words(s.sflags.magnaSeen), at.kind].join(' ') });
    }
    const x = storyOf(s.sflags.magna), n = words(s.sflags.magnaDid).length;
    if (n >= x.scenes.length) return undefined;
    if (now(s) < (s.flags.magnaNext ?? 0)) return undefined;
    if (x.leaves && n === x.scenes.length - 1 && at.left > 3) return undefined;
    return { eventId: 'magna_post', ctx: { k: x.id, n } };
  }
  return aftermath(s);
}
function aftermath(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  if (!s.sflags.magnaAft || now(s) < (s.flags.magnaAftAt ?? 0) || !s.player.inRome || player(s).exiled || s.player.soldier) return undefined;
  const [k, p, ...did] = words(s.sflags.magnaAft);
  if (seatOf(s)?.kind === k) return undefined; // it looks back on his time there: not while he still sits in the chair (R701b)
  return { eventId: 'magna_after', ctx: { k, p: p === '-' ? '' : p, d: did.join(' ') } };
}

/** Once a month, when everything else of the month has been asked: beside one other matter at most, and only once late. */
export function magnaMonthly(s: GameState): void {
  if (s.gameOver || !player(s)?.alive) return;
  const e = due(s);
  if (!e || s.pending.some((x) => x.eventId === 'post_ends' || x.eventId === 'post_recalled')) return;
  const since = now(s) - ((e.eventId === 'magna_after' ? s.flags.magnaAftAt : s.flags.magnaNext) ?? 0);
  if (s.pending.length > (since >= 1 ? 1 : 0)) return;
  s.pending.push(e);
  if (e.eventId === 'magna_after') { delete s.sflags.magnaAft; delete s.flags.magnaAftAt; return; }
  const left = seatOf(s)!.left, more = storyOf(e.ctx.k).scenes.length - Number(e.ctx.n) - 1;
  s.flags.magnaNext = now(s) + Math.max(GAP[0], Math.min(s.player.command ? GOVERNS : GAP[1], Math.floor((left - 1) / Math.max(1, more))));
}

const sceneOf = (c: Ctx): MagnaScene => storyOf(c.k).scenes[Number(c.n) || 0] ?? storyOf(c.k).scenes[0];
Object.assign(EVENTS, {
  magna_post: told({
    id: 'magna_post', image: '🏺', title: (_s, c) => sceneOf(c).title,
    valid: (s, c) => s.sflags.magna === c.k && (!!s.player.command || !!s.player.post),
  }, {
    beat: (s, c) => sceneOf(c).beat(magnaOf(s, c.k, s.sflags.magnaProv ?? '', words(s.sflags.magnaDid))), acts: 1,
    then: (s, c, _i, x, _out, ok) => {
      s.sflags.magnaDid = [...words(s.sflags.magnaDid), ok ? x.k ?? '-' : `${x.k}No`].join(' ');
      if (Number(c.n) >= storyOf(c.k).scenes.length - 1) closed(s);
    },
  }),
  magna_after: told({
    id: 'magna_after', image: '🏺', title: (_s, c) => storyOf(c.k).after.title, valid: (s) => s.player.inRome && !player(s).exiled,
  }, { beat: (s, c) => storyOf(c.k).after.beat(magnaOf(s, c.k, String(c.p ?? ''), words(c.d))), acts: 1 }),
});
