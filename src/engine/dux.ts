// The general at home (R907). When a man came back from a staff the general whom he had served was nobody to him again. Now he is
// kept: what they are to each other is one number, 0 to 100, which starts from how he served and does not wear away. He can go to
// him once a month, in one press, or do an errand for him; and ask him for things, each of which wants so much of it: a word in the
// Forum, with a house that is cold, money, his vote and his friends', a seat beside him when he is accused, a place under the next
// man who goes out. And the old man has a life of his own: he sends for him on the first evening, and, by the dice, writes from the
// province, is accused over it, has an enemy with a long fish, a son, and something that he has never told; if he is given a
// province again he comes for him, and when he dies there is a day for that. The words are data/dux.ts.
import { CENA, DOMI, ERRAND, FILIUS, HOSTIS, ITERUM, LITTERAE, MORS, REUS, VISITS, type DuxPick, type DuxScene, type T } from '../data/dux';
import { provinceNameIn } from '../data/world';
import { ACTIONS, notInRome } from './actions';
import { isWard } from './childState';
import { absMonth } from './courts';
import * as fx from './effects';
import { EVENTS } from './events';
import { isFreedman } from './libertusState';
import { staffBar } from './oldAgeState';
import { duxOf, oldGeneral, staffOf, stepIn, type Dux } from './officiumState';
import { lot, NAMES } from './origoState';
import type { Way } from './papilio';
import { awayFromRome, inRomeNow } from './presence';
import { joinStaff } from './provinces';
import { npcGovernors } from './provstate';
import { clamp } from './rng';
import { told } from './scenae';
import { staffWord } from './station';
import { armyName } from './tabernaculumState';
import type { GameState, Person, StatKey } from './types';
import { addOpinion, addRelation, age, designateBar, hasHeld, log, player, shortName } from './util';
import { onThrone } from './whoNow';

const now = absMonth;
const me = (s: GameState): number => age(s, player(s));
const upper = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const minus = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
const whose = (n: string): string => (n.endsWith('s') ? `${n}'` : `${n}'s`);

// ————————————————— Who he is —————————————————
/** What they are to each other goes up or down, and his opinion with it. */
function nearer(s: GameState, n: number): string {
  const d = duxOf(s), g = oldGeneral(s); if (!d || !n) return '';
  const was = d.b; d.b = clamp(d.b + n, 0, 100); if (g) addOpinion(g, Math.round((d.b - was) / 3));
  return d.b === was ? '' : `${g ? shortName(g) : 'he'} and you ${minus(d.b - was)} (${d.b} of 100)`;
}
function make(s: GameState, g: Person, prov: string, months: number, more: Partial<Dux>): void {
  const old = duxOf(s), b = Math.round(clamp(12 + armyName(s) * 0.25 + Math.max(0, g.opinion) * 0.25 + (more.lv ?? 0) * 8 + Math.min(10, months / 2), 10, 75));
  if (old && old.id !== g.id && oldGeneral(s) && old.b >= 60 && old.b > b) return; // the other one is dearer to him
  const same = old?.id === g.id ? old : undefined;
  s.dux = { who: s.playerId, id: g.id, prov, from: now(s), b: Math.max(b, same?.b ?? 0), did: same?.did ?? [], last: now(s), ask: same?.ask ?? {}, ...more };
}
/** He has left the staff: the general is kept, and his place there is over. In a save from before there is the last whom he served. */
export function duxSync(s: GameState): void {
  if (s.dux && s.dux.who !== s.playerId) delete s.dux;
  const pc = player(s); if (!pc.alive || staffOf(s)) return;
  const o = s.player.officium;
  if (o) {
    const g = s.people[o.g]; delete s.player.officium;
    if (g?.alive && !g.exiled && g.id !== s.playerId) make(s, g, o.prov, now(s) - o.since, { role: o.role, lv: stepIn(s, o.role), ...(o.officer ? { officer: 1 as const } : {}) });
  } else if (!s.dux && !s.flags.tab_was) {
    const g = (s.sflags[`served_${s.playerId}`] ?? '').split(',').map((id) => s.people[id]).filter((p) => p?.alive && !p.exiled && p.id !== s.playerId).pop();
    if (g) make(s, g, '', 6, {});
  }
  if (!staffOf(s)) s.flags.tab_was = 1;
}
/** Why there is nothing to be had from him now. */
export const duxAway = (s: GameState): string | undefined => { const g = oldGeneral(s); return !g ? 'He is dead' : g.exiled ? 'He is in exile' : g.id === s.princepsId ? 'He is the emperor now, and his door is another door' : !inRomeNow(s, g) ? `He is not in Rome: ${awayFromRome(s, g) ?? 'he is away'}` : undefined; };
const nearSays = (b: number): string => (b >= 80 ? 'he would do anything for you' : b >= 60 ? 'you are as a son to him' : b >= 40 ? 'he is fond of you' : b >= 20 ? 'he has not forgotten you' : 'he knows your face');
/** One line on him, for his page. */
export function duxSays(s: GameState): string {
  const d = duxOf(s)!, at = d.prov ? ` in ${provinceNameIn(d.prov, s.year)}` : '';
  return `You served ${d.officer ? 'on his staff' : 'in his tent'}${at}. ${upper(nearSays(d.b))}.`;
}

// ————————————————— Going to him —————————————————
const shut = (s: GameState): string | undefined => { const d = duxOf(s), no = duxAway(s); return no ?? (d?.went === now(s) ? 'You have been there this month' : undefined); };
const errandOdds = (s: GameState): number => Math.max(...(['oratory', 'intrigue', 'stewardship'] as const).map((k) => fx.checkChance(s, k, 6)));
export function visitWays(s: GameState): Way[] {
  const d = duxOf(s); if (!d) return [];
  const why = shut(s);
  return [...VISITS.map((v) => ({ id: v.id, name: v.say, p: 1, gives: `${v.gives}; you and he +${v.b}`, cost: '', why })), { id: 'opera', name: 'Do an errand for him', p: errandOdds(s), gives: `your best of ${NAMES.oratory}, ${NAMES.intrigue} or ${NAMES.stewardship}: you and he +${ERRAND.b}; otherwise ${minus(ERRAND.bb)}`, cost: '', why }];
}
const line = (s: GameState, key: string, l: readonly string[]): string => { const n = s.flags[`tab_d_${key}`] ?? lot(s.seed, `dx${key}`) % l.length; s.flags[`tab_d_${key}`] = n + 1; return l[n % l.length]; };
function visit(s: GameState, id: string | undefined): string {
  const d = duxOf(s)!; d.went = now(s);
  if (id === 'opera') { const ok = fx.roll(s, errandOdds(s)); return `${line(s, ok ? 'yes' : 'no', ok ? ERRAND.yes : ERRAND.no)} ${upper(nearer(s, ok ? ERRAND.b : ERRAND.bb) || 'nothing is changed by it')}.`; }
  const v = VISITS.find((x) => x.id === id) ?? VISITS[0], got = v.id === 'mane' ? [fx.influence(s, 1)] : v.id === 'forum' ? [fx.dignitas(s, 1), fx.popularity(s, 1)] : [fx.stress(s, -8)];
  return `${line(s, v.id, v.lines)} ${upper([...got, nearer(s, v.b)].filter(Boolean).join('; '))}.`;
}

// ————————————————— Asking him —————————————————
interface Ask { id: string; need: number; name: string; gives: (s: GameState) => string; p?: (s: GameState) => number; shown?: (s: GameState) => boolean; why?: (s: GameState) => string | undefined; again?: number; run: (s: GameState, g: Person) => string }
const cold = (s: GameState) => Object.values(s.families).filter((f) => !f.isPlayer && f.id !== oldGeneral(s)?.familyId && f.id !== s.sflags.nemesis && Object.values(s.people).some((p) => p.alive && p.familyId === f.id && p.senator)).sort((a, b) => a.relation - b.relation || (a.id < b.id ? -1 : 1))[0];
const purse = (s: GameState): number => Math.round((200 + duxOf(s)!.b * (s.player.money < 2_000 ? 8 : 20)) / 50) * 50;
/** He has nothing to do, and could go out. */
const free = (s: GameState): boolean => !notInRome(s) && !staffBar(s) && !designateBar(s) && !s.player.soldier && !s.player.command && !s.player.staffPost && !s.player.post && !s.player.aide && !player(s).currentOffice && !s.player.board && !s.player.candidacy && !s.player.trial && me(s) >= 17 && !isWard(s) && !isFreedman(s) && !s.flags.peregrinus && player(s).gender === 'm' && !onThrone(s) && s.era !== 'civil_war';
const rankThere = (s: GameState): 'legate' | 'tribune' => (me(s) >= 24 || player(s).senator || hasHeld(player(s), 'military_tribune') ? 'legate' : 'tribune');
const nextOut = (s: GameState): [string, Person] | undefined => Object.entries(npcGovernors(s)).filter(([, g]) => g.alive && !g.exiled && g.id !== duxOf(s)?.id && g.id !== s.princepsId && g.id !== s.playerId).sort((a, b) => Number(s.world.wars.some((w) => w.province === b[0])) - Number(s.world.wars.some((w) => w.province === a[0])) || b[1].opinion - a[1].opinion)[0];
const placeOdds = (s: GameState): number => clamp(0.3 + duxOf(s)!.b / 160, 0.3, 0.92);
function goOut(s: GameState, g: Person, prov: string): string {
  const role = rankThere(s), t = joinStaff(s, g, prov, role);
  if (role === 'tribune' && !hasHeld(player(s), 'military_tribune')) player(s).offices.push({ office: 'military_tribune', year: s.year });
  return t;
}
export const ASKS: readonly Ask[] = [
  { id: 'forum', need: 20, again: 6, name: 'Have him say your name in the Forum', gives: () => 'influence +3, popularity +2', run: (s, g) => fx.join(`${shortName(g)} does it from the steps, to nobody in particular, and there are two hundred people there`, fx.influence(s, 3), fx.popularity(s, 2)) },
  { id: 'house', need: 30, again: 8, name: 'Have him speak to a house that is cold to you', gives: (s) => `the ${cold(s)?.nomen ?? 'coldest'} family +12 (${Math.round(cold(s)?.relation ?? 0)} now)`.replace(/\(-/, '(−'), shown: (s) => !!cold(s) && cold(s).relation < 30,
    run: (s, g) => { const f = cold(s); addRelation(s, f.id, 12); return `${shortName(g)} goes there to dinner, and he cannot bear their cook. "I told them that you were with me," says he. The ${f.nomen} family +12`; } },
  { id: 'money', need: 35, again: 12, name: 'Have him help you with money', gives: (s) => `${purse(s).toLocaleString('en-US')} denarii, and he does not want it back`, run: (s, g) => fx.join(`${shortName(g)} says that he had owed it to you since the winter quarters. He had not`, fx.money(s, purse(s))) },
  { id: 'court', need: 35, name: 'Have him sit beside you in court', gives: () => 'the case against you is weaker by 12', shown: (s) => s.player.trial?.playerRole === 'defendant', why: (s) => (s.sflags.tab_sat === s.player.trial?.id ? 'He will be there' : undefined),
    run: (s, g) => { const t = s.player.trial!; s.sflags.tab_sat = t.id; t.strength = Math.max(5, t.strength - 12); return `${shortName(g)} has had his old cloak brushed. He will sit on your side, and look at them, one after the other, as he used to look at cohorts. The case against you is weaker by 12`; } },
  { id: 'polls', need: 45, name: 'Have him bring his friends to the vote', gives: () => 'his house stands behind you, and your canvass +3', shown: (s) => !!s.player.candidacy, why: (s) => (s.player.candidacy!.endorsements.includes(oldGeneral(s)?.familyId ?? '') ? 'His house is with you already' : undefined),
    run: (s, g) => { const c = s.player.candidacy!; c.endorsements.push(g.familyId); c.effort += 3; return `${shortName(g)} walks in front of you, all down the Sacred Way. There are old soldiers behind, in step, and they have told everybody what to do with their votes. His house is behind you; your canvass +3`; } },
  { id: 'place', need: 40, again: 12, name: 'Ask him for a place under the next man who goes out', gives: (s) => { const n = nextOut(s); return n ? `you are ${staffWord(s, rankThere(s)).replace(/^(?=[aeiou])/i, 'an ').replace(/^(?!an )/, 'a ')} to ${shortName(n[1])}, in ${provinceNameIn(n[0], s.year)}` : 'a place on a staff'; }, p: placeOdds, shown: (s) => free(s) && !!nextOut(s),
    run: (s, g) => { const [prov, to] = nextOut(s)!; if (!fx.roll(s, placeOdds(s))) return `${shortName(g)} writes it, and has an answer the same day. They have eleven already. "He says eleven," says he. "He could not count when he was with me either"`; return `${shortName(g)} writes four lines. You are not shown them, but ${shortName(to)} looks at you for some time when he has read them. ${goOut(s, to, prov)}`; } },
  { id: 'his', need: 65, name: 'Be known as his man', gives: () => 'once in your life: dignitas +8, 5 clients, and his house +20', shown: (s) => !s.flags.tab_his,
    run: (s, g) => { s.flags.tab_his = 1; addRelation(s, g.familyId, 20); return fx.join(`${shortName(g)} has you lie beside him at dinner, in the place where his brother used to be. There are consuls there, and they look at the place, and then at you`, fx.dignitas(s, 8), fx.clients(s, 5), 'his house +20'); } },
];
export function askWays(s: GameState): Way[] {
  const d = duxOf(s), g = oldGeneral(s); if (!d || !g) return [];
  const no = duxAway(s);
  return ASKS.filter((x) => (x.shown?.(s) ?? true) && !(isWard(s) && x.id !== 'money')).map((x) => { const left = x.again ? x.again - (now(s) - (d.ask[x.id] ?? -1e9)) : 0;
    return { id: x.id, name: x.name, p: x.p?.(s) ?? 1, gives: x.gives(s), cost: '', why: no ?? (d.b < x.need ? `It wants ${x.need} between you: it is ${d.b}` : left > 0 ? `Not for another ${left} month${left === 1 ? '' : 's'}` : x.why?.(s)) }; });
}
const options = (l: Way[]) => l.map((w) => ({ value: w.id, label: w.name, detail: `${w.p < 1 ? `${Math.round(w.p * 100)}%: ` : ''}${upper(w.gives)}`, disabled: w.why }));
const here = (s: GameState): boolean => !!oldGeneral(s) && s.player.inRome && !player(s).exiled && !s.player.soldier;
const nameNow = (t: string) => (s: GameState): string => { const g = oldGeneral(s); return g ? t.replace('{g}', shortName(g)) : t.replace('{g}', 'Your Old General'); };
ACTIONS.push(
  { id: 'dux_visit', name: 'Go to Your Old General', nameNow: nameNow('Go to {g}'), category: 'social', desc: 'The general whom you served under is at home, and so are you.', descNow: (s) => (duxOf(s) ? duxSays(s) : 'The general whom you served under is at home, and so are you.'), visible: here, blocked: (s) => shut(s) ?? null,
    arg: { kind: 'route', label: 'What will you do there?', options: (s) => options(visitWays(s)) }, run: visit },
  { id: 'dux_ask', name: 'Ask Your Old General', nameNow: nameNow('Ask {g} for Something'), category: 'social', desc: 'He had you in his tent. That is worth something, if you ask.', descNow: (s) => `You and he are at ${duxOf(s)?.b ?? 0} of 100. The more you are to him, the more you may ask, and asking takes nothing from it.`, visible: here, blocked: (s) => duxAway(s) ?? (askWays(s).some((w) => !w.why) ? null : 'There is nothing that you could ask him for now.'),
    arg: { kind: 'route', label: 'What will you ask him for?', options: (s) => options(askWays(s)) },
    odds: (s, id) => (id === 'place' ? placeOdds(s) : undefined),
    run: (s, id) => { const d = duxOf(s)!, x = ASKS.find((y) => y.id === (id ?? askWays(s).find((w) => !w.why)?.id)); if (!x) return 'There is nothing to ask for.'; d.ask[x.id] = now(s); return x.run(s, oldGeneral(s)!).replace(/([^.!?"])$/, '$1.').replace(/([^.!?])"$/, '$1."'); } },
);

// ————————————————— His own life —————————————————
type Ctx = Record<string, string | number>;
const facts = (s: GameState, c: Ctx): T => {
  const d = duxOf(s)!, g = s.people[d.id], foe = s.people[String(c.foe)], son = s.people[String(c.son)];
  return { g: shortName(g), gs: whose(shortName(g)), prov: d.prov ? provinceNameIn(d.prov, s.year) : 'the province', officer: !!d.officer, war: d.prov ? s.world.wars.some((w) => w.province === d.prov) : false, role: d.role, son: son ? son.praenomen : 'his son', foe: foe ? shortName(foe) : 'somebody', boy: isWard(s), odds: (k: StatKey, n: number) => fx.checkChance(s, k, n) };
};
function scene(id: string, image: string, get: (s: GameState, t: T, c: Ctx) => DuxScene, more?: (s: GameState, k: string, ok: boolean, c: Ctx) => string | void, ok?: (s: GameState, c: Ctx) => boolean): void {
  const full = (s: GameState, c: Ctx): DuxScene => { const x = get(s, facts(s, c), c); return { ...x, opts: x.opts.map((o: DuxPick) => ({ ...o, also: [o.b && o.b > -100 ? `you and he ${minus(o.b)}` : o.b ? 'it is over between you and him' : '', o.also, o.up ? `${NAMES[o.up]} +1` : ''].filter(Boolean).join(', ') || undefined, alsoBad: [o.bb ? `you and he ${minus(o.bb)}` : '', o.alsoBad].filter(Boolean).join(', ') || undefined })) }; };
  const good = (s: GameState, c: Ctx): boolean => { const d = duxOf(s); return !!d && !!s.people[d.id] && (id === 'dux_mors' || !!oldGeneral(s)) && (ok?.(s, c) ?? true); };
  EVENTS[id] = told({ id, image, title: (s, c) => (good(s, c) ? full(s, c).title : 'Your Old General'), valid: good }, {
    beat: (s, c) => (good(s, c) ? full(s, c) : undefined), who: (s, c) => (id === 'dux_hostis' ? s.people[String(c.foe)] : s.people[duxOf(s)?.id ?? '']), acts: 1, most: 4,
    then: (s, c, i, _x, out, went) => {
      const o = full(s, c).opts[i], got = [nearer(s, (went ? o.b : o.bb) ?? 0), o.up && went ? fx.improve(s, o.up) : ''].filter(Boolean).join('; '), d = duxOf(s);
      if (d) d.did.push(`${id.slice(4)}:${o.k ?? i}`);
      return [out, got ? `${upper(got)}.` : '', more?.(s, o.k ?? '', went, c) ?? ''].filter(Boolean).join('\n\n');
    },
  });
}
const rel = (s: GameState, c: Ctx, n: number): void => { const f = s.people[String(c.foe)]; if (f) addRelation(s, f.familyId, n); };
const his = (s: GameState, n: number): void => { const g = s.people[duxOf(s)?.id ?? '']; if (g) addRelation(s, g.familyId, n); };
const foeThere = (s: GameState, c: Ctx): boolean => !!s.people[String(c.foe)]?.alive;
scene('dux_domi', '🏠', (_s, t) => DOMI(t));
scene('dux_litterae', '📜', (_s, t) => LITTERAE(t));
scene('dux_reus', '⚖', (_s, t) => REUS(t), (s, k, ok, c) => { if (k === 'stand') { if (ok) his(s, 10); else rel(s, c, -8); } if (k === 'sold') { rel(s, c, 15); his(s, -25); } }, foeThere);
scene('dux_hostis', '🍷', (_s, t) => HOSTIS(t), (s, k, ok, c) => { if (k === 'no') rel(s, c, -5); if (k === 'yes') rel(s, c, 15); if (k === 'spy' && !ok) rel(s, c, -20); }, foeThere);
scene('dux_filius', '👦', (_s, t) => FILIUS(t), (s, k, ok) => { if (k === 'ride') his(s, 15); if (k === 'map') his(s, ok ? 20 : 10); }, (s, c) => !!s.people[String(c.son)]?.alive);
scene('dux_cena', '🕯', (_s, t) => CENA(t));
const outAgain = (s: GameState): string | undefined => Object.entries(npcGovernors(s)).find(([, g]) => g.id === duxOf(s)?.id)?.[0];
scene('dux_iterum', '🐎', (s, t) => { const prov = outAgain(s)!; return ITERUM(t, provinceNameIn(prov, s.year), s.world.wars.find((w) => w.province === prov)?.name, staffWord(s, rankThere(s)).replace(/^(?=[aeiou])/i, 'an ').replace(/^(?!an )/, 'a ')); }, (s, k) => { const prov = outAgain(s), g = oldGeneral(s); if (k === 'go' && prov && g) return goOut(s, g, prov); }, (s) => !!outAgain(s) && free(s));
const legacy = (s: GameState): number => { const b = duxOf(s)?.b ?? 0; return b >= 45 ? Math.round(b * 30 / 100) * 100 : 0; };
scene('dux_mors', '⚱', (s, t) => MORS(t, legacy(s), (duxOf(s)?.b ?? 0) >= 45), (s, k) => { const n = legacy(s); if (k === 'sit') his(s, 15); log(s, `${shortName(s.people[duxOf(s)!.id])}, whom you served under, is dead.`, 'info'); delete s.dux; return n ? `${upper(fx.money(s, n))}.` : undefined; });

/** Between one of his days and the next. */
const REST = 7;
/** Would it happen in this life at all? Settled by the life, so that loading it again does not change it. */
const falls = (s: GameState, id: string, of100: number): boolean => lot(s.seed, `dux${id}${duxOf(s)!.id}`) % 100 < of100;
export function duxMonthly(s: GameState): void {
  if (s.gameOver) return;
  duxSync(s);
  const d = duxOf(s); if (!d || s.pending.length || !player(s).alive || player(s).exiled || !s.player.inRome || s.player.soldier || staffOf(s) || onThrone(s)) return;
  const g = s.people[d.id], at = now(s); if (!g || g.exiled || g.id === s.princepsId) return;
  const done = (id: string): boolean => d.did.some((x) => x.startsWith(`${id}:`)), say = (id: string, ctx: Ctx = {}): void => { d.last = at; s.pending.push({ eventId: `dux_${id}`, ctx }); };
  if (!g.alive) { if (d.b >= 25 && s.year - (g.deathYear ?? s.year) <= 2) say('mors'); else delete s.dux; return; }
  const home = inRomeNow(s, g), since = at - d.from;
  if (home && !done('domi')) { if (since <= 60) say('domi'); else d.did.push('domi:late'); return; }
  // he has a province again: he comes for him at once, and no more than twice
  if (!isWard(s) && d.b >= 30 && since >= 4 && s.month <= 3 && d.did.filter((x) => x.startsWith('iterum')).length < 2 && at - (d.ask.iterum ?? -1e9) > 12 && outAgain(s) && free(s)) { d.ask.iterum = at; say('iterum'); return; }
  if (isWard(s) || at - d.last < REST) return;
  const own = !g.hist, foe = Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && !p.hist && p.id !== s.playerId && p.id !== s.princepsId && p.familyId !== g.familyId && p.familyId !== player(s).familyId && inRomeNow(s, p)).sort((a, b) => lot(s.seed, `df${a.id}`) - lot(s.seed, `df${b.id}`))[0];
  if (!home) { if (!done('litterae') && !done('domi') && since >= 3 && d.prov && falls(s, 'litterae', 65)) say('litterae'); return; }
  const son = g.childrenIds.map((x) => s.people[x]).find((p) => p?.alive && p.gender === 'm' && !p.hist && age(s, p) >= 11 && age(s, p) <= 16);
  if (own && foe && since >= 8 && since <= 72 && d.prov && !done('reus') && falls(s, 'reus', 40)) { say('reus', { foe: foe.id }); return; }
  if (foe && d.b >= 25 && since >= 16 && !done('hostis') && falls(s, 'hostis', 40)) { say('hostis', { foe: foe.id }); return; }
  if (own && d.b >= 60 && since >= 14 && !done('cena') && falls(s, 'cena', 70)) { say('cena'); return; }
  if (son && since >= 30 && me(s) >= 24 && d.b >= 25 && !done('filius')) { say('filius', { son: son.id }); return; }
}
