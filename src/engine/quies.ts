// The pace of the windows (R717). A month is for doing things in, and a window is for what matters: at most one ordinary
// scene knocks in a month and most months none does. The great things (history, deaths, trials, elections, battles, what
// he has begun) always come. A small thing that finds no room is seen to by the household in the way that costs him
// nothing, and leaves one short line; it is not kept back to come in a heap. No scene opens twice with the same words.
// On in every game the page opens (ui/store.ts), unless the player asks for the scenes as they come: `s.quies` is there
// or it is not, and the engine alone (its tests, the bots) plays as it always did. No dice of its own.
import type { GameState, PendingEvent } from './types';
import { EVENTS, optionLabel, reading, resolveEvent } from './events';
import { stageAsk } from './stage';
import { absMonth } from './courts';
import { rulerWords } from './rulerWords';
import { player } from './util';
import { ROLES as SEASON_ROLES } from './season';
import { homeMonths } from './homeScenes';
import { heartOf, knownShare, resultLine, sentenceKeys, sentences, SHORT, wordCount } from './brevis';
import { BREVIS } from '../data/brevis';
import { BREVIS_MORE } from '../data/brevisMore';
import { BREVIS_TERTIA } from '../data/brevisTertia';

export type Weight = 'great' | 'kept' | 'small';
/** Never kept from him: a day that will not come again, or that he must answer himself. */
const GREAT = /^(soc_(g_|done$)|fo_|ian_|hg_|hwc_|clades_|cann_(?!club)|id_|cat_|gg_|fe_|su_|hist|cw_|civil_war|rubicon|purple_|throne_|troops_|proscri|trial_|ftrial_|dom_|persec_|exile_|exs_|mors_|morbus_|burial_|succession|death_in_|cert_finis$|contub_(kin|patron)$|amicus_mortuus$|pater_(lectus|procul)$|ex_(magister|alumnus|patronus|uxor)$|heres_|mask_funeral|rival_funeral|tiro_(funeral|graduate)|child_(eulogy|lost|toga)|own_toga|intro|birth$|partus|nuptiae_meae|nuptiae_dies|honos_|debt_due$|propos_(ask|met)$|soldier_(battle|promotion|discharge)|season_muster|battle|staff_battle$|capt_|captive|decimatio|town_falls|mutiny|triumph|ovation|polling_day|prima_|election_(won|lost)|senate_eve|quaestor_lots|province_lots|governor_arrival|imperial_(succession|legate_offer)|extraordinary_offer|bankruptcy|sold_small|valetudo|decian_libellus|milvian_vision|assassination|dictator|equestrian_status|senate_enrolled|day_court|puer_(ring|curia|order|night|regent|toga)|seianus_|urbs_|ruina$|tribune_vespasian|testamentum|sterilitas_adopt)/;
/** Small things: the day's work, callers, letters, feasts, talk. The household can see to them. */
const SMALL = /^(casus_|cotidie|honorarium_gift|nundinae$|salutatio|acq_|tribules$|robigalia|october_horse|compitalia|caristia|imperial_vows|fest_|christian_(easter|household)|balneae_(?!hadrian)|circus_|scaena_|ripa_(?!raid|bride|son|games)|tie_|letter$|inst_(letter|gift|fellow|chance)|xenia$|omen$|dream$|prodigy|near_|quoted$|sermo$|discessio$|favour_|officium_|operae$|propos_try$|annus_prov$|magna_|post_|staff_extortion$|trib_|tribune_(general|posting)|venture_moment$|birth_nurse$|rc_|decuma_offer$|deus_hospitis$|hw_begins$|youth_surety|canvass_escort$|election_eve$|polling_baskets$|quaestor_|qp_|matrons_|grain_|plague_|captatio_|library_|morning_crowd$|friend_|client|mores_|canis_|water_theft$|sumptuary|insula_cracks$|hospitium_|games_hitch$|promise_ask$|lustrum$|mask_titulus$|feud_(rumour|informer|dinner)|iter_|kin_|abroad_visit|abroad_court|foreign_(envoys|consilium)|conventus_|ext_|npc_princeps|young_crown|ver_|witness|sessio$|curia_lacessit$|memoria_|aemulus_|rival_(terms|invective|letters|smear)|wife_(rumour|counsel|quarrel)|freedman_fortune$|drink$|earthquake$|tumultus_|egen_|walls_|usura_|sec_|tiro_(t_|commend$)|familia_(hire|lend|streets)|tst_|pg_|cg_|vis_|horoscope_|defixio_offer|day_(told|court_after))/;

/** What it is worth to him that this comes to his door. */
export function weightOf(s: GameState, pe: PendingEvent): Weight {
  const ev = EVENTS[pe.eventId];
  if (!ev) return 'small';
  if (ev.arc || pe.at || pe.then?.length || GREAT.test(pe.eventId) || pe.eventId === 'rival_invective' || pe.eventId === 'ac_delator' || pe.ctx.chosen) return 'great';
  if (SMALL.test(pe.eventId) || ev.weight) return 'small';
  return stageAsk(s, pe) ? 'great' : 'kept';
}

/** The months between what came last and the next small thing, or the next step of a story; and the most in a year. */
const REST = { small: 2, kept: 1 }, YEAR = { small: 7, kept: 10 }, WITH_CHANCE = { small: 6, kept: 10 }; // where chance has its own events (engine/fortuna.ts), the old small ones make room
const KEEP = 6, KEEP_FOR = 14;
/** The story a scene belongs to: the first word of its name, or the first two where one word covers many. */
const storyOf = (id: string): string => id.split('_').slice(0, /^(hg|hwc|clades|aevi|prim|child|servus|uxor|novicius|comes)_/.test(id) ? 2 : 1).join('_');

const read = (s: GameState) => s.quies!.read;
/** Were the words of this scene read before, in this life? */
export function wordsKnown(s: GameState, pe: PendingEvent): boolean {
  const ev = EVENTS[pe.eventId], had = s.quies?.read[pe.eventId];
  return !!ev && !!had && knownShare(rulerWords(s, ev.text(s, pe.ctx)), new Set(had.keys)) >= 0.6;
}
/** He has read it: its sentences are kept, so that they are not told him again. */
export function noteRead(s: GameState, pe: PendingEvent): void {
  if (!s.quies) return;
  if (s.quies.man !== s.playerId) { s.quies.man = s.playerId; s.quies.read = {}; }
  const ev = EVENTS[pe.eventId], had = read(s)[pe.eventId];
  if (!ev) return;
  read(s)[pe.eventId] = { at: absMonth(s), keys: [...new Set([...(had?.keys ?? []), ...sentenceKeys(rulerWords(s, ev.text(s, pe.ctx)))])].slice(-120) };
}
reading.push(noteRead);
/** …and a story he is in: some of it was read within three years. */
const inStory = (s: GameState, id: string): boolean => Object.entries(read(s)).some(([k, r]) => k !== id && storyOf(k) === storyOf(id) && absMonth(s) - r.at <= 36);

/** What a choice costs or brings, read from its hint: above nought is good. Undefined: it is a risk, or it costs money, and
 *  nobody takes it for him. */
function worth(hint: string): number | undefined {
  if (/%|check|\btrial\b|quarrel|swear|sworn|marr|divorc|enem|adopt|exile|die\b|death|feud/i.test(hint)) return undefined;
  if (/[−-]\s?[\d,]+\s*(denarii|quadrigati|solidi)|costs \d|money −/i.test(hint)) return undefined;
  let v = 0;
  for (const m of hint.matchAll(/([^,;.()]*?)([+−-])(\d[\d,]*)([^,;.]*)/g)) {
    const n = Number(m[3].replace(/,/g, '')) * (m[2] === '+' ? 1 : -1), of = `${m[1]} ${m[4]}`;
    if (Math.abs(n) > 12) { if (!/denarii|→/.test(of)) return undefined; continue; }
    v += /stress|risk|exposure|unrest/i.test(of) ? -n : n;
  }
  return v;
}
/** The answer his household gives for him: the one that risks nothing and costs no money. Undefined: there is none. */
export function usualAnswer(s: GameState, pe: PendingEvent): number | undefined {
  const ev = EVENTS[pe.eventId]; if (!ev) return undefined;
  const open = ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
  if (open.length === 1 && ev.options.length === 1) return open[0].i;
  const at = open.map(({ o, i }) => ({ i, v: worth(o.hint?.(s, pe.ctx) ?? '') })).filter((x): x is { i: number; v: number } => x.v !== undefined && x.v >= -4);
  return at.sort((a, b) => b.v - a.v || a.i - b.i)[0]?.i;
}

/** More money than this is his to spend or to refuse. */
export const TRIFLE = 60;
/** The house itself: its masks, its land, its dead and its blood. */
const OF_THE_HOUSE = /\b(?:masks?|ancest\w+|forefathers?|grandfathers?|great-uncle|dowry|heirs?|inherit\w*|your (?:father|mother|wife|husband|son|daughter|brother|sister|child|children|boy|girl|farm|land|fields?|estate|vineyard|nurse|friend|patron|guest-friend)(?:'s|s)?)\b/i;
/** The people who are his: his blood and hers, his household, whoever is his friend or his enemy. */
function hisOwn(s: GameState, id: string): boolean {
  const p = s.people[id], me = player(s);
  return !!p && id !== s.playerId && (p.familyId === s.playerFamilyId || p.id === me.spouseId || p.id === me.betrothedTo || me.childrenIds.includes(id) || Math.abs(p.opinion) >= 25 || !!s.player.bonds?.some((b) => b.pid === id) || !!s.player.friends?.includes(id));
}
const judged = new WeakMap<PendingEvent, { at: number; his: boolean }>();
/** Is it his alone to answer (R728)? It has a sequel, or costs or brings more than a trifle, or touches his family, his
 *  masks, his land or somebody who is his. Every open answer is tried on a copy of the game, and what it changed is looked at. */
export function hisToAnswer(s: GameState, pe: PendingEvent): boolean {
  const at = s.stats.monthsPlayed, had = judged.get(pe); if (had?.at === at) return had.his;
  const his = tried(s, pe); judged.set(pe, { at, his }); return his;
}
function tried(s: GameState, pe: PendingEvent): boolean {
  const ev = EVENTS[pe.eventId]; if (!ev) return false;
  if (ev.options.filter((o) => !o.hidden?.(s, pe.ctx)).length < 2) return false; // news: there is nothing to choose
  if (/^pestilence$/.test(pe.eventId) || Object.values(pe.ctx).some((v) => typeof v === 'string' && hisOwn(s, v))) return true;
  const open = ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
  if (open.length > 1 && OF_THE_HOUSE.test(`${ev.title(s, pe.ctx)} ${ev.text(s, pe.ctx)} ${open.map(({ o }) => optionLabel(s, o, pe.ctx)).join(' ')}`)) return true;
  const plain = JSON.stringify({ ...s, pending: [pe], quies: undefined, log: [], annals: undefined, noted: s.noted?.slice(-20) });
  // what is still to come of it, and what is his, as one line of text
  const his = (g: GameState): string => { const p = g.player; return JSON.stringify([g.held?.length ?? 0, g.arcs, p.arcs, p.echoes, p.properties, p.trial, p.debts, p.loans, p.bonds, p.household?.length, p.friends, p.ambition, p.candidacy, p.post, p.staffPost, p.ventures?.length, g.sflags.boundMotion]); }; // a word given for a vote in the House is his to give (R805)
  const was = his(JSON.parse(plain) as GameState);
  return open.some(({ i }) => {
    const g = JSON.parse(plain) as GameState;
    try { resolveEvent(g, i); } catch { return true; }
    const a = s.player, b = g.player;
    return g.gameOver !== s.gameOver || g.pending.length > 0 || his(g) !== was || Math.abs(b.money - a.money) > TRIFLE || Math.abs(b.clients - a.clients) > 5
      || Object.keys(g.people).length !== Object.keys(s.people).length || Object.values(g.people).some((p) => { const q = s.people[p.id]; return p.alive !== q.alive || p.spouseId !== q.spouseId || Math.abs(p.opinion - q.opinion) >= 1 && hisOwn(s, p.id); });
  });
}

const FIGURE = /(?:dignitas|popularity|influence|clients|stress|health|pietas|merit in your post|his opinion|her opinion)\s*[+−]\d+|[+−][\d,]+ (?:denarii|quadrigati|solidi)/gi;
/** The answer that was given, in a few words of its own: its first sentence, or as much of it as one breath holds. */
function givenAs(label: string): string {
  const one = (sentences(label)[0] ?? label).replace(/["“”.]/g, '').trim(), parts = one.split(/[,:;] /);
  let out = parts[0]; for (const p of parts.slice(1)) { if (wordCount(`${out} ${p}`) > 11) break; out += `, ${p}`; }
  return out.split(' ').length > 12 ? '' : out.replace(/[,;:]$/, ''); // an answer cut off in the middle says nothing (R849)
}
/** One line for the log: what it was, what the household chose for him, and what changed (R728). */
const lineOf = (title: string, chose: string, out: string, abroad = false, camp = false): string => { const f = [...new Set([...out.matchAll(FIGURE)].map((m) => m[0]))].slice(0, 3); return `${title}: ${abroad ? 'you had it from others' : camp ? 'it took its usual course' : chose ? 'your household answered' : 'your household saw to it'}${chose ? `${abroad || camp ? '. The answer was' : ''} "${chose.charAt(0).toUpperCase()}${chose.slice(1)}"` : ''}${f.length ? ` (${f.join(', ')})` : ''}.`; };

/** A story of his own (his lawsuit, his sickbed, his age, a challenge): nobody hears of it from others. */
const HIS_STORY = /^(hg_lis_|mors$|aetas$|valetudo$|provocatio$)/;
/** What is his: put back when a great day went by without him. He heard of it, so nothing is paid for it, and no side is put down to him (R831). */
function keptHis(s: GameState): () => void {
  const p = s.player, pc = player(s), w = JSON.stringify({ money: p.money, influence: p.influence, popularity: p.popularity, stress: p.stress, clients: p.clients, standing: p.standing, gloryTotal: p.gloryTotal, houseHistory: p.houseHistory });
  const { dignitas, health } = pc, sides = JSON.stringify(Object.entries(s.arcs ?? {}).map(([k, a]) => [k, a.tally, a.stances])), minds = Object.values(s.people).map((x) => [x, x.opinion] as const);
  return () => {
    Object.assign(p, JSON.parse(w)); pc.dignitas = dignitas; pc.health = health; for (const [x, o] of minds) x.opinion = o;
    const had = new Map((JSON.parse(sides) as [string, number, string[]][]).map(([k, t, l]) => [k, [t, l] as const]));
    for (const [k, a] of Object.entries(s.arcs ?? {})) { a.tally = had.get(k)?.[0] ?? 0; a.stances = had.get(k)?.[1] ?? []; }
  };
}
/** It takes its usual course, without a window. Something that can only be answered at a price is let go. */
export function settle(s: GameState, pe: PendingEvent, as?: number): void {
  const i = s.pending.indexOf(pe); if (i >= 0) s.pending.splice(i, 1);
  const ev = EVENTS[pe.eventId], stands = !!ev && (!ev.valid || ev.valid(s, pe.ctx)), opt = stands ? as ?? usualAnswer(s, pe) : undefined;
  if (opt === undefined) return;
  const title = rulerWords(s, ev.title(s, pe.ctx)), others = s.pending, lines = s.log.length, seen = s.quies;
  const heard = !!ev.arc && !HIS_STORY.test(ev.arc.id), back = heard ? keptHis(s) : undefined;
  const chose = heard ? '' : ev.options.length > 1 ? givenAs(rulerWords(s, optionLabel(s, ev.options[opt], pe.ctx))) : '';
  s.pending = [pe];
  delete s.quies; // nobody reads it
  const out = resolveEvent(s, opt);
  if (seen) s.quies = seen;
  back?.();
  // the line that the answer wrote says in full what he never saw: one short line stands for it
  const l = s.log.slice(lines).find((x) => x.text.startsWith(`${title}: `));
  if (l) { l.text = lineOf(title, chose, heard ? '' : out, heard, !!s.player.soldier); if (!chose && !l.text.includes('(') && !ev.arc) s.log = s.log.filter((x) => x !== l); }
  s.pending = [...others, ...s.pending.filter((p) => p !== pe && weightOf(s, p) !== 'small')];
}
/** It does not come up: nothing is given, sold or promised in his name, so there is nothing to tell. */
function letGo(s: GameState, pe: PendingEvent): void { const i = s.pending.indexOf(pe); if (i >= 0) s.pending.splice(i, 1); }
/** Feasts and rites with a day in the calendar: they are not kept for another month (R833). */
const DAY_OF = /^(october_horse|compitalia|caristia|fest_\w+|robigalia|imperial_vows|christian_easter|easter_baptism)$/;
/** It waits for a month with room in it. False: as many wait already as he can keep in his head, and he must be asked. */
export function keepBack(s: GameState, pe: PendingEvent): boolean {
  if (DAY_OF.test(pe.eventId)) return false;
  const mine = (s.held ?? []).filter((h) => h.quiet);
  if (mine.length >= KEEP && !mine.some((h) => h.eventId === pe.eventId)) {
    // a story takes the place of a small thing that waits: that one is not answered by anybody
    const small = weightOf(s, pe) === 'kept' ? mine.find((h) => weightOf(s, h) === 'small') : undefined;
    if (!small) { if (hisToAnswer(s, pe)) return false; settle(s, pe); return true; }
    s.held = s.held!.filter((h) => h !== small);
  }
  s.pending = s.pending.filter((p) => p !== pe);
  if (mine.some((h) => h.eventId === pe.eventId)) return true;
  s.held = [...(s.held ?? []), { ...pe, quiet: 1, until: s.stats.monthsPlayed + KEEP_FOR, men: Object.values(pe.ctx).filter((v): v is string => typeof v === 'string' && !!s.people[v]?.alive) }];
  return true;
}

/** Days that come round and ask the same thing in the same words: once he has read them they go as they went. The post he
 *  had is his again, till he asks for another (`askPost`, a button of the legion page); before a vote he sleeps. */
const AS_BEFORE: Record<string, (s: GameState) => number> = {
  season_muster: (s) => EVENTS.season_muster.options.findIndex((o) => o.label === `${SEASON_ROLES[s.player.soldier?.role ?? 'line']?.name}.`),
  senate_eve: () => 0,
};
/** He may ask for another post in the season that began without asking him. */
export const mayAskPost = (s: GameState): boolean => !!s.player.soldier && s.quies?.post === s.year && !s.pending.length;
export function askPost(s: GameState): void {
  if (!mayAskPost(s)) return;
  delete s.quies!.post;
  s.pending.push({ eventId: 'season_muster', ctx: { chosen: 1 } });
}

/** At the turn of the month: which of what has come opens a window. `passing`: he has let time go by (engine/passtime.ts),
 *  and nothing small stops it, nor a story that he is not in yet. */
export function keepPace(s: GameState): void {
  const q = s.quies;
  if (!q || s.gameOver || !player(s).alive) return;
  if (q.man !== s.playerId) { q.man = s.playerId; q.read = {}; q.at = []; }
  const now = absMonth(s), passing = !!q.passing;
  q.at = q.at.filter((m) => now - m < 12 && m <= now);
  // one window for an election: the night before it and the baskets give way to the day
  if (s.pending.some((p) => p.eventId === 'polling_day')) for (const p of s.pending.filter((x) => /^(election_eve|polling_baskets)$/.test(x.eventId))) s.pending.splice(s.pending.indexOf(p), 1);
  s.pending = s.pending.filter((p) => { const ev = EVENTS[p.eventId]; return !ev || !ev.valid || !!ev.orElse || !!p.then || ev.valid(s, p.ctx); }); // what is no longer so takes nobody's place
  // while time goes by, the great days of others are heard of, not gone to, unless he is in them already
  if (passing) for (const pe of s.pending.filter((p) => EVENTS[p.eventId]?.arc && !HIS_STORY.test(EVENTS[p.eventId].arc!.id) && !inStory(s, p.eventId) && usualAnswer(s, p) !== undefined)) settle(s, pe);
  for (const pe of s.pending.filter((p) => AS_BEFORE[p.eventId] && !p.ctx.chosen && wordsKnown(s, p))) {
    const i = AS_BEFORE[pe.eventId](s), o = EVENTS[pe.eventId].options[i];
    if (!o || o.blocked?.(s, pe.ctx) || o.hidden?.(s, pe.ctx)) continue;
    settle(s, pe, i);
    if (pe.eventId === 'season_muster') q.post = s.year;
  }
  let open = s.pending.some((p) => weightOf(s, p) === 'great');
  const last = q.at.length ? now - q.at[q.at.length - 1] : 99;
  // …and after a month in which nothing came, whatever he has not read yet may come: no second month goes by empty while something waits (R895)
  const room = (w: 'small' | 'kept'): boolean => !open && (last >= 2 || (last >= REST[w] && q.at.length < (s.fortuna ? WITH_CHANCE : YEAR)[w]));
  for (const pe of s.pending.filter((p) => weightOf(s, p) === 'kept')) {
    if (wordsKnown(s, pe) && !hisToAnswer(s, pe)) settle(s, pe);
    else if (passing ? !open && inStory(s, pe.eventId) : room('kept')) open = true;
    else if (!keepBack(s, pe)) open = true;
  }
  for (const pe of s.pending.filter((p) => weightOf(s, p) === 'small')) {
    const had = read(s)[pe.eventId], again = !!had && (now - had.at < 24 || wordsKnown(s, pe));
    if (!passing && room('small') && !again) open = true;
    else if (!hisToAnswer(s, pe)) settle(s, pe);
    else if (again) letGo(s, pe); // he has been asked it before, in these words: it is not asked again, and nobody answers for him
    else if (!passing && !open && last >= 3) open = true;
    else if (!keepBack(s, pe)) letGo(s, pe);
  }
  if (!open && !passing) release(s);
  if (s.pending.length) q.at.push(now);
}
/** A quiet month: the oldest of what was kept comes now, if it still stands. */
function release(s: GameState): void {
  for (const h of (s.held ?? []).filter((x) => x.quiet)) {
    if (s.pending.length) break;
    const away = !s.player.inRome && homeMonths(h) !== undefined; if (away) continue;
    s.held = s.held!.filter((x) => x !== h);
    const { until: _until, men, quiet: _quiet, ...pe } = h, ev = EVENTS[pe.eventId];
    if (DAY_OF.test(pe.eventId)) continue; // an older save kept it: its day is past
    if (ev && men.every((id) => s.people[id]?.alive) && (!ev.valid || ev.valid(s, pe.ctx)) && !wordsKnown(s, pe)) s.pending.push(pe);
  }
  if (!s.held?.length) delete s.held;
}
/** The scenes as they come, or few of them (Settings). */
export function setQuiet(s: GameState, on: boolean): void {
  if (on) s.quies ??= { man: s.playerId, at: [], read: {} };
  else delete s.quies;
}

/** The telling written for it (data/brevis.ts), with the names and sums of the long one. */
export function byHand(id: string, full: string): string | undefined {
  for (const [re, say] of [...(BREVIS[id] ?? []), ...(BREVIS_MORE[id] ?? []), ...(BREVIS_TERTIA[id] ?? [])]) { const m = re.exec(full); if (m) return say.replace(/\$(\d)/g, (_x, n: string) => (m[Number(n)] ?? '').trim()); }
  return undefined;
}
/** What the window says at first: the short telling written for the scene, or the heart of the long one. */
export function shortText(s: GameState, pe: PendingEvent, full: string): string {
  const ev = EVENTS[pe.eventId], known = s.quies?.read[pe.eventId], stale = !!known && wordsKnown(s, pe), own = !stale && wordCount(full) > SHORT ? byHand(pe.eventId, full) : undefined;
  const say = ev ? ev.options.filter((o) => !o.hidden?.(s, pe.ctx)).map((o) => optionLabel(s, o, pe.ctx)) : [];
  if (own) return own;
  // an evening at home that he asked for himself, three with each of them in a life: folded, it lost the line that it turns on (R849)
  if (pe.eventId === 'sessio' && wordCount(full) <= 85) return full;
  // he meets each of the seers and teachers once in his life, and the point is what they say (R861)
  if (pe.eventId === 'vates_met' && wordCount(full) <= 110) return full;
  // the first page of a life with nobody in it, which says what became of them and who took him in (R875)
  if (pe.eventId === 'intro_orbus' || pe.eventId === 'intro_solus') return full;
  // what came to the town he was born in, and is told once in a life (R870)
  if ((pe.eventId.startsWith('ori_') || pe.eventId.startsWith('sol_') || pe.eventId.startsWith('tab_') || pe.eventId.startsWith('gra_')) && !known && wordCount(full) <= 105) return full;
  // a conversation is told in full up to eighty words: shortened, it spoke of "it" and "this" when the thing itself had gone (R828). What the
  // last thing brought him stands before it, and is not a sentence of the scene
  if (pe.eventId === 'sermo') {
    const cut = full.indexOf('\n\n'), news = cut > 0 && /[+−]\d/.test(full.slice(0, cut)) ? full.slice(0, cut) : '', scene = news ? full.slice(cut + 2) : full;
    if (!known && wordCount(scene) <= 80) return full;
    if (news) return `${news}\n\n${heartOf(scene, say, known && new Set(known.keys))}`;
  }
  // the second course of a dinner: what the seating brought stands first, and then the scene by itself (R854)
  if (pe.eventId === 'convivium' && Number(pe.ctx.turn) === 2) {
    const cut = full.lastIndexOf('\n\n'), scene = full.slice(cut + 2);
    return `${resultLine(full.slice(0, cut))}\n\n${stale || wordCount(scene) <= 45 ? scene : byHand('convivium', scene) ?? heartOf(scene, say, known && new Set(known.keys))}`;
  }
  return heartOf(full, say, known && new Set(known.keys));
}
