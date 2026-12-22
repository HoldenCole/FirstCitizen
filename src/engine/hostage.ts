// The hostage. Beaten peoples gave Rome their chiefs' sons, who were raised in Roman houses and sent home as friends
// of Rome: Juba II grew up in Octavia's household and went home a scholar-king. Arminius served in the legions,
// learned Roman war, and destroyed three of them in the Teutoburg forest. How you raise the boy decides which.
// The boy belongs to the people your province's war is fought against (data/hostages.ts names them and their sons),
// and that people's court remembers what became of him: a friend of Rome going home is your guest-friend there, a
// hostage who turns sets his court against you and against Rome (engine/foreignState.ts).
// A governor's officer on a frontier post may be given one too (R484): a chief of a free people at peace beyond the
// province seals the peace with his son, and the governor puts the boy in the officer's charge. Only a land frontier of
// a province Rome holds that year, with a people of chiefs beyond it that still stands (postPeoples): none beyond Asia,
// which never had a frontier, or Italy, and none beyond Spain after the Cantabrian wars ended the fighting there in
// 19 BC (Cassius Dio 54.11; Florus 2.33). He is offered by the same scene as a war's boy and lives the same life after.
import type { GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { chance, pick, randInt } from './rng';
import { log, shortName } from './util';
import { makeClientKing, TRIBUTE } from './kings';
import { HIST_WAR_POWER, atWarWithRome, foreignOf, foreignView, powersNow } from './foreignState';
import { POWER_DEFS, bordersIn, footingIn } from '../data/powers';
import { obeysRome } from './galliae';
import { PROVINCES, isRomanIn, provinceNameIn } from '../data/world';
import { ENEMY_PEOPLE, NAME_POOLS, NAME_SPAN, NAME_TRIBE, NAME_YEARS, POOL_YEARS, POWER_PEOPLE, type HostagePeople } from '../data/hostages';
import * as fx from './effects';
import { knowExterus, recordsNamed } from './exteri';
import { foeOf } from './paxSenatus';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
/** How likely the grown hostage is to stay Rome's friend, by how he was raised. */
export const LOYAL: Record<string, number> = { son: 0.8, guard: 0.45 };
export const RAISE_COST = 5_000;
/** His court's regard for you when he goes home Rome's friend (and becomes your guest-friend there, if you have none). */
export const HOME_REGARD = 20;
/** When he turns on Rome: his court's regard for you, and its attitude to Rome. */
export const TURN = { regard: -20, attitude: -5 } as const;

const stands = (s: GameState, id: string) => !!id && powersNow(s).some((d) => d.id === id);
const fits = (s: GameState, hp: HostagePeople): HostagePeople => (hp.power && !stands(s, hp.power) ? { ...hp, power: undefined } : hp);

/** The people your province's war is fought against: its enemy's own name (data/hostages.ts), else the power a great
 *  war is fought against (HIST_WAR_POWER) or whose armies bear the war's name, else a power on your province's border
 *  that is no friend of Rome. Undefined: men with no people to name (rebels, pirates). Several on the border: all of
 *  them, for the caller to choose among. */
export function warPeoples(s: GameState): HostagePeople[] {
  const cmd = s.player.command;
  if (!cmd) return [];
  const war = s.world.wars.find((w) => w.id === cmd.war);
  if (war) {
    const e = ENEMY_PEOPLE[war.name];
    if (e) {
      // a name two powers have borne in turn (the Pontic armies of Mithridates, then of Pharnaces' Bosporan kingdom)
      const alt = e.power && !stands(s, e.power) ? powersNow(s).find((d) => d.warName === war.name && POWER_PEOPLE[d.id]) : undefined;
      return [alt ? { ...e, power: alt.id } : fits(s, e)];
    }
    const hp = war.hist ? HIST_WAR_POWER[war.hist] : undefined;
    if (hp && POWER_PEOPLE[hp]) return [fits(s, POWER_PEOPLE[hp])];
    const byName = powersNow(s).find((d) => d.warName === war.name && POWER_PEOPLE[d.id]);
    if (byName) return [POWER_PEOPLE[byName.id]];
  }
  const foes = powersNow(s).filter((d) => bordersIn(d, s.year).includes(cmd.province) && POWER_PEOPLE[d.id] && (d.kind === 'tribes' || d.kind === 'kingdom')
    && (['wary', 'hostile', 'war'].includes(footingIn(d, s.year)) || (foreignView(s, d.id)?.attitude ?? 0) < 0));
  return foes.map((d) => POWER_PEOPLE[d.id]);
}

/** The people whose names fit this year: the one asked for, or another people of the same power whose pool's years fit
 *  (data/hostages.ts POOL_YEARS), or none. Pure. */
function peopleFor(s: GameState, hp: HostagePeople): HostagePeople | undefined {
  const fit = (p: HostagePeople) => { const y = POOL_YEARS[p.pool]; return !y || (s.year >= y[0] && s.year <= y[1]); };
  return fit(hp) ? hp : hp.power ? [...Object.values(ENEMY_PEOPLE), ...Object.values(POWER_PEOPLE)].find((p) => p.power === hp.power && fit(p)) : undefined;
}

/** A month's chance, for a governor's officer on a frontier post, that a chief beyond it gives him a son (once a post). */
export const POST_CHANCE = 0.02;
/** Peoples that lie across the sea from a province, not over a land frontier (engine/vicinus.ts tells the same crossings):
 *  no chief sends his son across the straits or the Ocean to a governor's officer. */
const BY_SEA: Record<string, string[]> = { mauri: ['hispania_ulterior'], britons: ['gallia_transalpina'], goths: ['asia'] };
/** The peoples beyond a frontier province who might give a governor's officer a chief's son for the peace: a land
 *  frontier of a province Rome holds this year, no war in it, and beyond it a people of chiefs (data/hostages.ts
 *  POWER_PEOPLE with no lord: kings' sons are engine/regii.ts') that stands this year, is at peace with Rome and has a
 *  boy's name for the year. Never Asia, which never had a frontier, or Italy; and never Spain after 19 BC, when the
 *  Cantabrian wars were over (Cassius Dio 54.11; Florus 2.33) and no free people lay beyond Tarraconensis any more
 *  (data/powers.ts ends the Iberians that year). Pure. */
export function postPeoples(s: GameState, prov: string): string[] {
  const p = PROVINCES[prov];
  if (!p || prov === 'asia' || prov === 'italia' || !isRomanIn(p, s.year) || !obeysRome(s, prov) || s.world.wars.some((w) => w.province === prov)) return [];
  return powersNow(s).filter((d) => bordersIn(d, s.year).includes(prov) && !BY_SEA[d.id]?.includes(prov) && !!POWER_PEOPLE[d.id] && !POWER_PEOPLE[d.id].lord
    && !atWarWithRome(s, d.id) && footingIn(d, s.year) !== 'war' && !!peopleFor(s, POWER_PEOPLE[d.id])).map((d) => d.id);
}

/** The tribes of a land of many tribes (data/hostages.ts POWER_PEOPLE `tribes`) that lie beyond a frontier, for a boy
 *  given there: the Province's own neighbours among the Gauls (Caesar, Gallic War 1.2–11 the Helvetii, Sequani and
 *  Aedui; 7.7 the Arverni); none of the named tribes beyond the Pyrenees, the Alps or the Danube, where the Germans were
 *  Suebi (Tacitus, Germania 42) and a boy is called by his people's plain name. A frontier not listed takes them all. */
const POST_TRIBES: Record<string, Record<string, string[]>> = {
  gallia_transalpina: { gauls: ['Aeduan', 'Sequanian', 'Arvernian', 'Helvetian'] },
  gallia_cisalpina: { gauls: [], germans: [] },
  hispania_citerior: { gauls: [] },
  pannonia: { germans: [] },
};
/** A pool's names that fit this year: a man the writers date only within a generation of his own years
 *  (data/hostages.ts NAME_YEARS), the rest in every age; the whole pool if none fits. Given the boy's people, a name
 *  your house already knows among them (a guest-friend, a go-between, another hostage) is left out while another
 *  will do, so the boy never becomes that man's record. */
export function poolNow(s: GameState, pool: keyof typeof NAME_POOLS, pid?: string): readonly string[] {
  const all = NAME_POOLS[pool];
  const fit = all.filter((n) => { const y = NAME_YEARS[n]; return !y || (s.year >= y[0] - NAME_SPAN && s.year <= y[1] + NAME_SPAN); });
  const now = fit.length ? fit : all;
  if (!pid) return now;
  const fresh = (xs: readonly string[]) => xs.filter((n) => !recordsNamed(s, pid, n).length);
  const a = fresh(now);
  if (a.length) return a;
  const b = fresh(all);
  return b.length ? b : now;
}
/** The boy a chief beyond a frontier gives for the peace: as a war's boy is drawn, but of a tribe that lies beyond that
 *  frontier, or of his people with no tribe named (a name of the pool, the people's own word). */
function postBoy(s: GameState, prov: string, id: string): Ctx | undefined {
  const hp = POWER_PEOPLE[id];
  const near = POST_TRIBES[prov]?.[id];
  if (!hp?.tribes || !near || peopleFor(s, hp) !== hp) return hp ? drawHostage(s, hp) : undefined;
  const pool = poolNow(s, hp.pool, hp.power);
  const own = pool.filter((n) => near.includes(NAME_TRIBE[n] ?? ''));
  const name = pick(s, own.length ? own : pool);
  return { pid: hp.power ?? '', lord: hp.lord ?? '', name, adj: own.length ? NAME_TRIBE[name] : hp.adj };
}

/** The boy for a war this year: his name, his people's power, the word for his people and what his father is called.
 *  A pool outside its years (data/hostages.ts POOL_YEARS) gives way to another people of the same power whose years
 *  fit, or to none; in a land of many tribes the boy keeps his own name's tribe (NAME_TRIBE). */
export function drawHostage(s: GameState, hp: HostagePeople): Ctx | undefined {
  const use = peopleFor(s, hp);
  if (!use) return undefined;
  const base = { pid: use.power ?? '', lord: use.lord ?? '' };
  if (use.tribes) {
    const pool = poolNow(s, use.pool, use.power);
    const own = pool.filter((n) => use.tribes!.includes(NAME_TRIBE[n] ?? ''));
    if (own.length) { const name = pick(s, own); return { ...base, name, adj: NAME_TRIBE[name] }; }
    return { ...base, name: pick(s, pool), adj: pick(s, use.tribes) };
  }
  return { ...base, name: pick(s, poolNow(s, use.pool, use.power)), adj: use.adj };
}

const an = (w: string) => (/^[AEIOU]/.test(w) ? 'an' : 'a');
/** "a Nervian chief", or "" for a boy of no people we can name (an old save, a war against rebels). */
const fatherOf = (c: Ctx) => (c.adj ? `${an(String(c.adj))} ${String(c.adj)} ${String(c.lord || 'chief')}` : '');
const people = (c: Ctx) => (c.pid ? POWER_DEFS[String(c.pid)]?.people ?? '' : '');
/** His people's court, if it still stands: the power whose regard for you his life moves. */
const court = (s: GameState, c: Ctx) => (c.pid && stands(s, String(c.pid)) ? String(c.pid) : '');

/** The boy's people kept in the hostage's ctx (from the scene that offered him, or the flags while he is in your house). */
const boyCtx = (s: GameState): Ctx => ({ name: s.sflags.hostage ?? '', pid: s.sflags.hostagePid ?? '', adj: s.sflags.hostageGens ?? '', lord: s.sflags.hostageLord ?? '', why: s.sflags.hostageWhy ?? '' });

/** A boy offered in your camp, or (ctx.why 'peace', offerHostage) one of the hostages of a peace you made, come to Rome,
 *  or (ctx.why 'post') a chief's son given for the peace on the frontier of the province where you serve. */
const inCamp = (c: Ctx) => c.why !== 'peace' && c.why !== 'post';
const onPost = (c: Ctx) => c.why === 'post';
const provOf = (s: GameState, c: Ctx) => provinceNameIn(String(c.prov ?? ''), s.year);
/** The frontier the peace was sworn on. After Drusus and Tiberius took the Alps, 15 BC (Dio 54.22), a post in the north
 *  of Italy faced the Germans across Raetia, where the Hermunduri came to market (engine/limes.ts): no chief gave a son
 *  "for the peace on the frontier of northern Italy" (consultant review 37). */
const frontierOf = (s: GameState, c: Ctx) => (String(c.prov) === 'gallia_cisalpina' && s.year >= -15 ? 'Raetia' : provOf(s, c));
const govOf = (c: Ctx) => String(c.gov || 'the governor');
const capF = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const chiefsOf = (c: Ctx) => (c.adj ? `the ${String(c.adj)} chiefs` : 'the chiefs');
const OFFER_OPEN: Opening[] = [
  { ok: (_s, c) => inCamp(c), text: (_s, c) => `The beaten chiefs come to your tent to give hostages for their good faith. Among them is ${String(c.name)}, ${c.adj ? `son of the greatest of the ${String(c.adj)} ${String(c.lord || 'chief')}s` : 'the paramount chief’s son'}, perhaps nine years old, who looks at your lictors without blinking.` },
  // the fetials' pig in the Republic (Livy 1.24.7–9); under the emperors a peace is written down for Caesar (battle.ts
  // oathLine, consultant review 37)
  { ok: (s, c) => inCamp(c) && s.year < -27, text: (_s, c) => `The peace is sworn over a slaughtered pig, and the hostages are brought out to be counted. The last is the smallest: ${String(c.name)}, ${c.adj ? `the son of ${fatherOf(c)} who held out longest` : 'the son of the chief who held out longest'}, nine or ten years old, holding his father’s hand until he is told to let it go.` },
  { ok: (s, c) => inCamp(c) && s.year >= -27, text: (_s, c) => `The terms of the peace are written out to be sent to Caesar, and the hostages are brought out to be counted. The last is the smallest: ${String(c.name)}, ${c.adj ? `the son of ${fatherOf(c)} who held out longest` : 'the son of the chief who held out longest'}, nine or ten years old, holding his father’s hand until he is told to let it go.` },
  { ok: (_s, c) => inCamp(c), text: (_s, c) => `Your quaestor reads out the list of hostages the beaten ${c.adj ? `${String(c.adj)} ${String(c.lord || 'chief')}s` : 'chiefs'} have sent. One name he reads twice, because the interpreter insists: ${String(c.name)}, the son of the man who led them, a boy of about nine who has never seen a city.` },
  // the hostages of a peace were lodged about Italy and in Roman houses: Polybius, one of the thousand Achaeans, was kept
  // at Rome by the wish of Aemilius Paullus' sons (Polybius 31.23–24); Carthage's were held in the towns of Latium (Livy 32.26)
  { ok: (_s, c) => !inCamp(c) && !onPost(c), text: (_s, c) => `The hostages of the peace you made with ${people(c) || 'the beaten'} reach Rome under a centurion’s escort, to be lodged with men who will answer for them. One is brought to your house, because your terms named them: ${String(c.name)}, ${c.adj ? `the son of ${fatherOf(c)}` : 'a chief’s son'}, nine or ten years old, who has never seen a city.` },
  { ok: (_s, c) => !inCamp(c) && !onPost(c), text: (_s, c) => `A centurion is at your door with a boy in a cloak too big for him: ${String(c.name)}, ${c.adj ? `son of ${fatherOf(c)}` : 'a chief’s son'}, one of the hostages your own terms took from ${people(c) || 'the beaten'}. The others are lodged with other houses; this one, the centurion says, should live with the man who asked for him.` },
  // a frontier post (R484): chiefs beyond the province renewed their peace with the governor and left sons as pledges,
  // as the Treveran Indutiomarus gave his son among two hundred hostages (Caesar, Gallic War 5.4)
  { ok: (_s, c) => onPost(c), text: (s, c) => `${capF(govOf(c))} has sworn the peace again with ${chiefsOf(c)} beyond ${frontierOf(s, c)}, and the oaths are sealed with sons. He keeps the older boys at his headquarters and sends the youngest to your quarters: ${String(c.name)}, ${c.adj ? `the son of ${fatherOf(c)}` : 'a chief’s son'}, nine or ten years old, who stares at the standards as though they might move.` },
  { ok: (_s, c) => onPost(c), text: (s, c) => `${capF(chiefsOf(c))} come down from beyond ${frontierOf(s, c)} to renew the peace at the governor’s tribunal, and each leaves a son behind as his pledge. ${capF(govOf(c))} has more boys than rooms, and one is brought to yours: ${String(c.name)}, ${c.adj ? `son of ${fatherOf(c)}` : 'a chief’s son'}, about ten years old, with a bronze ring on his arm and not a word of Latin.` },
  { ok: (_s, c) => onPost(c), text: (s, c) => `Two of ${govOf(c)}’s guards bring a boy to your quarters: ${String(c.name)}, ${c.adj ? `son of ${fatherOf(c)}` : 'a chief’s son'}, one of the sons ${people(c) || 'the chiefs'} gave for the peace on the frontier of ${frontierOf(s, c)}. He is about ten, and has already bitten one of the guards.` },
];

export function hostageMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length) return;
  const cmd = s.player.command;
  // a war in your province: the beaten tribe offers a chief's son, once per command
  if (cmd?.war && !s.sflags.hostage && !s.flags.hostageCmd && chance(s, 0.02)) {
    s.flags.hostageCmd = 1;
    // no hostage from men with no people to swear for him, and none from a people the war cannot name (R458): Rome took
    // none from the pirates. Caesar crucified his captors (Suetonius, Julius 74; Plutarch, Caesar 2), and Pompey settled
    // the pirates he took as farmers at Soli and Dyme (Plutarch, Pompey 28)
    const war = s.world.wars.find((w) => w.id === cmd.war);
    if (!war || !foeOf(s, war)) return;
    const peoples = warPeoples(s);
    const hp = peoples.length ? pick(s, peoples) : undefined;
    const ctx = hp ? drawHostage(s, hp) : undefined;
    if (!ctx) return;
    ctx.o = rollOpening(s, 'war_hostage', OFFER_OPEN, ctx);
    s.pending.push({ eventId: 'war_hostage', ctx });
    return;
  }
  if (!cmd) delete s.flags.hostageCmd;
  // a frontier post: a chief beyond the province gives a son for the peace, once a post (R484; it replaces the old
  // posting scene that named "the tribes beyond" any province in any age, and gave the boy no name and no life after)
  const post = s.player.staffPost;
  if (post && !s.sflags.hostage && !s.flags.hostagePost && chance(s, POST_CHANCE)) {
    s.flags.hostagePost = 1;
    const ids = postPeoples(s, post.province);
    const id = ids.length ? pick(s, ids) : undefined;
    const ctx = id ? postBoy(s, post.province, id) : undefined;
    if (!ctx) return;
    const g = s.people[post.governorId];
    Object.assign(ctx, { why: 'post', prov: post.province, gov: g && g.id !== s.playerId ? shortName(g) : 'the governor' });
    ctx.o = rollOpening(s, 'war_hostage', OFFER_OPEN, ctx);
    s.pending.push({ eventId: 'war_hostage', ctx });
    return;
  }
  if (!post) delete s.flags.hostagePost;
  // the years in your house: two moments that move him toward Rome or away
  const stage = s.flags.hostageStage ?? 0;
  if (s.sflags.hostage && stage < 2 && s.year - (s.flags.hostageFrom ?? s.year) >= (stage === 0 ? 2 : 5) && s.year < (s.flags.hostageDue ?? 1e9) && chance(s, 0.08)) {
    s.flags.hostageStage = stage + 1;
    s.pending.push({ eventId: stage === 0 ? 'hostage_letter' : s.sflags.hostageWay === 'son' ? 'hostage_toga' : 'hostage_plea', ctx: boyCtx(s) });
    return;
  }
  if (s.sflags.hostage && s.year >= (s.flags.hostageDue ?? 1e9)) {
    const loyal = chance(s, loyalty(s));
    const ctx = boyCtx(s);
    s.sflags.hostageWas = s.sflags.hostageWay ?? 'guard';
    s.pending.push({ eventId: loyal ? 'hostage_friend' : 'hostage_turns', ctx });
    delete s.sflags.hostage; delete s.sflags.hostageWay; delete s.flags.hostageDue; delete s.flags.hostageLoyal; delete s.flags.hostageStage; delete s.flags.hostageFrom;
    delete s.sflags.hostagePid; delete s.sflags.hostageGens; delete s.sflags.hostageLord; delete s.sflags.hostageWhy;
  }
}

/** One of the hostages of a peace you made, lodged in your house (engine/belliReditus.ts): a boy of the power's people
 *  (data/hostages.ts POWER_PEOPLE, drawn as a war's boy is), offered by the war_hostage scene with an opening that says
 *  he came with the hostages of your own peace. False, and nothing queued, while a hostage lives in your house or one
 *  is offered already, or when the power has no people to draw a boy from in this year. */
export function offerHostage(s: GameState, powerId: string, why: 'peace'): boolean {
  if (s.sflags.hostage || s.pending.some((p) => p.eventId === 'war_hostage')) return false;
  const hp = POWER_PEOPLE[powerId];
  const ctx = hp ? drawHostage(s, hp) : undefined;
  if (!ctx) return false;
  ctx.why = why;
  ctx.o = rollOpening(s, 'war_hostage', OFFER_OPEN, ctx);
  s.pending.push({ eventId: 'war_hostage', ctx });
  return true;
}

function keep(s: GameState, c: Ctx, way: 'son' | 'guard'): void {
  // the boy is a record of the people your house knows abroad (engine/exteri.ts) while he lives in your house
  if (c.pid && stands(s, String(c.pid))) knowExterus(s, String(c.pid), String(c.name), 'hostage', { born: s.year - 9, at: 'house', note: onPost(c) ? (way === 'son' ? `was given for the peace on the frontier of ${frontierOf(s, c)}, and taken into your house to be raised as a son of it` : `was given for the peace on the frontier of ${frontierOf(s, c)}, and kept under guard`) : way === 'son' ? 'came to your house as a hostage, to be raised as a son of it' : 'came to Rome as a hostage, and was kept under guard' });
  s.sflags.hostage = String(c.name);
  s.sflags.hostageWay = way;
  s.flags.hostageDue = s.year + randInt(s, 8, 12);
  s.flags.hostageFrom = s.year;
  s.flags.hostageLoyal = LOYAL[way];
  if (c.pid) s.sflags.hostagePid = String(c.pid); else delete s.sflags.hostagePid;
  if (c.adj) s.sflags.hostageGens = String(c.adj); else delete s.sflags.hostageGens;
  if (c.lord) s.sflags.hostageLord = String(c.lord); else delete s.sflags.hostageLord;
  if (c.why) s.sflags.hostageWhy = String(c.why); else delete s.sflags.hostageWhy;
}
/** His chance of going home Rome's friend: set by how he was raised, then moved by the years in your house. */
export const loyalty = (s: GameState) => Math.min(0.95, Math.max(0.1, s.flags.hostageLoyal ?? LOYAL[s.sflags.hostageWay ?? 'guard'] ?? 0.45));
/** "45% → 55%"; at the bounds it says the chance stays where it is rather than printing "95% → 95%" */
const change = (from: number, to: number) => (pct(from) === pct(to) ? `stays ${pct(from)}` : `${pct(from)} → ${pct(to)}`);
const shift = (s: GameState, d: number) => { const a = loyalty(s); s.flags.hostageLoyal = Math.min(0.95, Math.max(0.1, a + d)); return `his chance of going home Rome's friend ${change(a, loyalty(s))}`; };
const moved = (s: GameState, d: number) => `his chance of going home Rome's friend ${change(loyalty(s), Math.min(0.95, Math.max(0.1, loyalty(s) + d)))}`;

/** He goes home Rome's friend: his court's regard for you rises, and he is your guest-friend there if you have none. */
function homeCourt(s: GameState, c: Ctx): string {
  const id = court(s, c);
  if (!id) return '';
  const f = foreignOf(s, id);
  const y0 = f.you ?? 0;
  f.you = Math.min(100, y0 + HOME_REGARD);
  let tie = '';
  if (!f.friend) { f.friend = String(c.name); tie = `${String(c.name)} is your guest-friend among ${people(c)}`; }
  knowExterus(s, id, String(c.name), 'hostage', { at: 'home', note: 'went home from your house Rome\'s friend' });
  return fx.join(tie, `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`);
}
/** He turns: his court remembers whose house raised him, and what Rome taught him. */
function turnedCourt(s: GameState, c: Ctx): string {
  const id = court(s, c);
  if (!id) return '';
  const f = foreignOf(s, id);
  const y0 = f.you ?? 0, a0 = f.attitude;
  f.you = Math.max(-100, y0 + TURN.regard);
  f.attitude = Math.max(-100, a0 + TURN.attitude);
  return fx.join(`the regard of ${people(c)} for you ${sg(f.you - y0)} (now ${num(f.you)})`, `their attitude to Rome ${sg(f.attitude - a0)} (now ${num(f.attitude)})`);
}
const homeHint = (s: GameState, c: Ctx) => (court(s, c) ? `; ${people(c)}: their regard for you +${HOME_REGARD}${foreignView(s, court(s, c))?.friend ? '' : `, and ${String(c.name)} your guest-friend at their court`}` : '');
const turnHint = (s: GameState, c: Ctx) => (court(s, c) ? `; ${people(c)}: their regard for you ${sg(TURN.regard)}, their attitude to Rome ${sg(TURN.attitude)}` : '');
/** The lands a king of your own making rules: his people's, or (a boy of no people we can name) the old words. */
const realmOf = (c: Ctx) => (c.adj ? `the ${String(c.adj)} lands` : 'the tribes beyond the frontier');
/** He can go home a client king only with a people behind him: a court that stands, or a people we can name (R458). A
 *  boy of no people (an old save's, from a war against pirates or rebels) goes home a friend of Rome and no more. */
const kingdomFor = (s: GameState, c: Ctx): boolean => !!court(s, c) || !!c.adj;
/** His later word to the man who raised him, a year or more after he goes home or turns (engine/memoria.ts): kept as
 *  "friend|name|pid|adj|lord" (or "turned|…"), with the month and the generation it is for. */
function rememberHim(s: GameState, c: Ctx, way: 'friend' | 'turned'): void {
  if (way === 'turned' && court(s, c)) knowExterus(s, court(s, c), String(c.name), 'hostage', { at: 'home', note: 'went home from your house and turned on Rome' });
  s.sflags.memHostage = [way, String(c.name ?? ''), String(c.pid ?? ''), String(c.adj ?? ''), String(c.lord ?? '')].join('|');
  // how he came to your house, for his word's openings (a boy of a frontier peace came from no war)
  if (c.why) s.sflags.memHostageWhy = String(c.why); else delete s.sflags.memHostageWhy;
  s.flags.memHostageAt = s.stats.monthsPlayed;
  s.flags.memHostageGen = s.player.generation;
  // kept while the man who raised him lives (memoria.ts spends memHostage on its one message): his people's next war
  // with Rome finds him at their head, or holding them back (engine/belliReditus.ts), "…|son or guard"
  s.sflags.hostageHome = `${s.sflags.memHostage}|${s.sflags.hostageWas ?? ''}`;
  s.flags.hostageHomeGen = s.player.generation;
}

const EV: Record<string, EventDef> = {
  hostage_letter: {
    id: 'hostage_letter', image: '✉️', title: () => 'A Letter from Home',
    valid: (s) => !!s.sflags.hostage,
    text: (_s, c) => `A trader brings a letter in a rough hand, for ${String(c.name)}, from his father${c.adj ? `, ${fatherOf(c)}` : ' the chief'}. Your steward has already opened it. The father asks whether the Romans beat him, whether he still remembers his gods, and whether he still remembers his father.`,
    options: [
      { label: 'Give it to the boy, and let him answer as he likes.', hint: (s) => moved(s, 0.08), effect: (s, c) => fx.join(`${String(c.name)} reads it three times, and writes back for a week`, shift(s, 0.08)) },
      { label: 'Give it to him, and write to the chief yourself beside his answer.', hint: (s) => `${moved(s, 0.05)}; dignitas +2, for a Roman who writes to kings`, effect: (s) => fx.join('You tell a chief in his own country that his son is well, and learning, and safe. It is the kind of letter a patron of kings writes', shift(s, 0.05), fx.dignitas(s, 2)) },
      { label: 'Burn it. He is Roman now, or should be.', hint: (s) => moved(s, -0.12), effect: (s, c) => fx.join(`The letter goes into the brazier. ${String(c.name)} never learns his father wrote, or perhaps he does`, shift(s, -0.12)) },
    ],
  },
  hostage_toga: {
    id: 'hostage_toga', image: '🧥', title: (_s, c) => `${String(c.name)} and the Toga`,
    valid: (s) => !!s.sflags.hostage,
    text: (_s, c) => `${String(c.name)} is nearly a man. At the Liberalia the boys of his age put on the toga of manhood, and he asks if he may too: go up to the Capitol with them, his name written in the roll. Old men at your table say ${c.adj ? `the son of ${fatherOf(c)}` : 'a chief’s son'} in a toga is a joke, or a danger.`,
    options: [
      { label: 'Let him put on the toga with the Roman boys.', hint: (s) => `−1,000 denarii for the feast; ${moved(s, 0.12)}; dignitas −1, for the old men mutter`, effect: (s, c) => fx.join(`${String(c.name)} walks up the Capitol in white, and does not look at anyone, and is happier than you have seen him`, fx.money(s, -1_000), shift(s, 0.12), fx.dignitas(s, -1)) },
      { label: 'Refuse him, kindly. Some things are for Romans.', hint: (s) => moved(s, -0.15), effect: (s, c) => fx.join(`${String(c.name)} says he understands. He is quieter after that`, shift(s, -0.15)) },
    ],
  },
  hostage_plea: {
    id: 'hostage_plea', image: '🚪', title: (_s, c) => `${String(c.name)} Asks for Your Door`,
    valid: (s) => !!s.sflags.hostage,
    text: (_s, c) => `${String(c.name)} has grown up behind a guarded door on the Aventine. Your freedman says he has taught himself to read Latin from the street-signs, and asks, through him, to study in your house with proper tutors.`,
    options: [
      { label: 'Bring him into your house, with tutors.', hint: (s) => `−2,000 denarii; ${moved(s, 0.2)}`, effect: (s, c) => { s.sflags.hostageWay = 'son'; return fx.join(`${String(c.name)} arrives with everything he owns in one bag`, fx.money(s, -2_000), shift(s, 0.2)); } },
      { label: 'Keep the guard on the door.', hint: (s) => moved(s, -0.05), effect: (s, c) => fx.join(`${String(c.name)} is told no. The guard reports that he has stopped asking for books`, shift(s, -0.05)) },
    ],
  },
  war_hostage: {
    id: 'war_hostage', image: '🧒', title: (_s, c) => { const lord = String(c.lord || 'chief'); return c.adj ? `${an(String(c.adj)) === 'an' ? 'An' : 'A'} ${String(c.adj)} ${lord.charAt(0).toUpperCase() + lord.slice(1)}’s Son` : 'A Chief’s Son'; },
    // a frontier post's boy is offered only while the post lasts and no other hostage lives in your house
    valid: (s, c) => !onPost(c) || (s.player.staffPost?.province === String(c.prov) && !s.sflags.hostage),
    text: (s, c) => `${openingText(OFFER_OPEN, s, c)}${inCamp(c) ? ' By custom he goes to Rome, and to your house.' : onPost(c) ? ' When your post ends he goes to Rome with you, to your house.' : ''}${court(s, c) ? ` ${people(c).charAt(0).toUpperCase() + people(c).slice(1)} will hear how Rome raised him.` : ''}`,
    options: [
      { label: 'Raise him as a son of your house: tutors, the toga, the Greek poets.', hint: () => `−${RAISE_COST.toLocaleString()} denarii; in 8–12 years he goes home, ${pct(LOYAL.son)} a friend of Rome`,
        blocked: (s) => (s.player.money < RAISE_COST ? `You need ${RAISE_COST.toLocaleString()} denarii` : null),
        effect: (s, c) => { keep(s, c, 'son'); return fx.join(inCamp(c) ? `${String(c.name)} rides south with your baggage, asking the names of everything` : onPost(c) ? `${String(c.name)} is given a cot in your quarters, and a tutor, and asks the Latin names of everything` : `${String(c.name)} is given a room beside your sons’ and asks the names of everything`, fx.money(s, -RAISE_COST)); } },
      { label: 'Keep him under guard, as a hostage should be kept.', hint: () => `Free; in 8–12 years he goes home, ${pct(LOYAL.guard)} a friend of Rome`,
        effect: (s, c) => { keep(s, c, 'guard'); return onPost(c) ? `${String(c.name)} is kept under guard at the headquarters, and will be lodged with a freedman on the Aventine when you go home` : `${String(c.name)} is lodged with a freedman on the Aventine, with a guard at the door`; } },
      { label: 'Refuse him. Rome trusts its legions, not boys.', hint: () => 'Dignitas +1; no hostage', effect: (s, c) => fx.join(inCamp(c) ? 'The chiefs take the boy home, puzzled' : onPost(c) ? 'The governor takes the boy into his own household instead, and his staff wonder why you would not' : 'Another house takes the boy in, and men wonder why yours would not', fx.dignitas(s, 1)) },
    ],
  },
  hostage_friend: {
    id: 'hostage_friend', image: '👑', title: (_s, c) => `${String(c.name)} Goes Home`,
    text: (s, c) => `${String(c.name)}, ${onPost(c) ? `the boy ${people(c) || 'the chiefs'} gave for the peace` : 'the boy from the war'}, is a man now. ${s.sflags.hostageWas === 'son' ? 'He quotes Menander and wears the toga better than your nephews, and when he comes to say goodbye he calls you father' : 'He grew up behind a guarded door, and speaks Latin with care; but he remembers who fed him and taught him, and comes to say goodbye'}. His father is dead, and his people want him.${court(s, c) ? ` Among ${people(c)} a man who calls a Roman father will be listened to.` : ''}`,
    options: [
      { label: 'Send him home to rule as Rome’s friend.', hint: (s, c) => `Clients +8; dignitas +4${!s.sflags.kingClient && (s.era === 'republic' || s.era === 'crisis') && kingdomFor(s, c) ? `; he becomes your client king: ${TRIBUTE.toLocaleString()} denarii in gifts each January, and he will need you to speak for him in the Senate` : ''}${homeHint(s, c)}`,
        effect: (s, c) => {
          log(s, `${String(c.name)}, raised in your house, rules his people as a friend of Rome.`, 'good');
          rememberHim(s, c, 'friend');
          const tie = homeCourt(s, c);
          const k = kingdomFor(s, c) ? makeClientKing(s, String(c.name), realmOf(c), court(s, c) || undefined) : undefined;
          return fx.join('He rules his people as a friend of the Roman people, and of you', fx.clients(s, 8), fx.dignitas(s, 4), k ? 'he is your client king now: gifts each January, and a claim on your voice in the Senate' : '', tie);
        } },
      { label: 'Keep him in Rome, in your following.', hint: () => 'Clients +3; influence +5', effect: (s, c) => { if (court(s, c)) knowExterus(s, court(s, c), String(c.name), 'hostage', { at: 'house', note: 'stayed in Rome, in your following, when he was a man' }); s.player.influence += 5; return fx.join('He stays, and his people send gifts to your house each year', fx.clients(s, 3), 'influence +5'); } },
    ],
  },
  hostage_turns: {
    id: 'hostage_turns', image: '🔥', title: (_s, c) => `${String(c.name)}’s Revenge`,
    text: (_s, c) => `${String(c.name)}, the hostage you brought home, went back to his people last spring. This winter he led them over the frontier. He knows how a legion marches, because he learned it in Rome; two cohorts were caught on the march and none came back. In the Forum they ask who raised him.`,
    options: [
      { label: 'Say nothing, and let it pass.', hint: (s, c) => `Dignitas −8; popularity −4${turnHint(s, c)}`, effect: (s, c) => { log(s, `${String(c.name)}, raised in your house, has turned on Rome.`, 'bad'); rememberHim(s, c, 'turned'); return fx.join('Your name is spoken alongside his for a season', fx.dignitas(s, -8), fx.popularity(s, -4), turnedCourt(s, c)); } },
      { label: 'Denounce him in the Senate as a traitor to the house that raised him.', hint: (s, c) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 9))}: the shame is his, not yours (dignitas −2 only). If it fails: dignitas −10${turnHint(s, c)}`,
        effect: (s, c) => { const t = turnedCourt(s, c); rememberHim(s, c, 'turned'); return chance(s, fx.checkChance(s, 'oratory', 9)) ? fx.join('Your fury wins the House: the shame is his, not yours', fx.dignitas(s, -2), t) : fx.join('The fathers hear a man excusing himself', fx.dignitas(s, -10), t); } },
    ],
  },
};
Object.assign(EVENTS, EV);
