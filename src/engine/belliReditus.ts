// The war you voted comes home (R419). A Roman's own acts beyond the frontier came back to him within his life:
// - The war breaks your guest-friend's house. A Roman's friend at an enemy court was a man both sides watched: Jugurtha
//   kept his man Aspar at Bocchus' court to spy on the king's dealings with Sulla, which went by Dabar, of Masinissa's
//   line (Sallust, Jugurtha 102–113, 108); Jugurtha put Bomilcar and his fellow plotters to death and trusted no one
//   after (70–72); Antiochus stopped trusting Hannibal once he had talked with the Roman envoy Villius at Ephesus (Livy
//   35.14, 35.19); and Mithridates, as the cities of Asia fell away from him, sent informers among them and put to death
//   the men they named (Appian, Mithridatic Wars 48). A Roman could bring such a man out: Germanicus took Segestes,
//   Rome's friend among the Cherusci, out of his own people's siege and gave him a home in the old province (Tacitus,
//   Annals 1.57–58), and kings driven from their peoples came to Augustus as suppliants (Res Gestae 32). Or he could ask
//   that the man be spared: Caesar spared Dumnorix for the sake of his brother Diviciacus (Caesar, Gallic War 1.18–20).
//   When Rome is at war with a court where you have a guest-friend, a few months later his letter is smuggled out, or
//   his son is brought to you: bring him out to Rome at your cost, have the legions spare his estates, or leave him to
//   his own people. A war you moved yourself as consul (engine/bellum.ts, sflags.bellumProv) has harder words and costs.
// - The hostages of your hard peace sit at your table. Polybius, one of the thousand Achaeans held in Italy, was kept at
//   Rome at the wish of Aemilius Paullus' sons (Polybius 31.23–24); the peace of Apamea took twenty hostages from
//   Antiochus (Livy 38.38). A peace on hard terms you granted yourself (engine/foreign.ts markPeace) sends one of its
//   hostages to your house 6–18 months later, through engine/hostage.ts (offerHostage), unless one lives there already.
// - The chief's son you took leads the next war. Arminius had served with the legions and held Roman citizenship and
//   equestrian rank before he destroyed Varus (Velleius 2.118); Tacfarinas had served in the auxilia before he led the
//   Musulamii (Tacitus, Annals 2.52), and Tiberius took it as an insult that a deserter should treat with Rome like an
//   enemy (Annals 3.73); Arminius called across the Weser to his brother Flavus, who served Rome (Annals 2.9–10). A
//   hostage who went home and turned (hostage.ts sflags.hostageHome) leads his people's next war with Rome within the
//   life of the man who raised him: one line, the enemy stronger, and, if you command in that province, a parley or a
//   fight. The mirror: Maroboduus, who had spent his youth in Rome (Strabo 7.1.3), stayed out of Arminius' war and sent
//   Varus' head on to Augustus (Velleius 2.119), though Segestes could not hold the Cherusci back (Annals 1.55): a
//   hostage who went home Rome's friend holds his people back, at a stated chance, when they go to war with Rome.
// R501 (consultant review 37, L3): the friendship's end is the man's fate, and the house's record of him keeps it
// (engine/exteri.ts fateExterus): the refugee who reaches Rome lives under your roof (at 'house', and engine/profugi.ts
// takes up his life there), the man taken on the road or put to death by his own people is dead, and the man driven
// out is gone. Every reader of the record respects it: engine/senectus.ts lets no dead man die again of old age and
// buries the refugee in Rome, and engine/bellumDacicum.ts asks the record where Bicilis is before he can be taken in
// the mountains. The scene's title and lines name him by his own name (bareName), not by the label a scene in Rome
// gave him ("Bicilis, the king's companion").
// Wire belliReditusMonthly into turn.ts right after foreignMonthly; game.ts imports this module for its scenes.
import type { GameState, War } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { chance, clamp, randInt } from './rng';
import { age, log, player, shortName, stat, yearLabel } from './util';
import * as fx from './effects';
import { foreignOf, foreignView, powersNow, rulerNow, warPower } from './foreignState';
import { peaceOf } from './foreign';
import { rulerMid } from './abroad';
import { hostTown } from './hospites';
import { offerHostage } from './hostage';
import { atSeat, POWER_DEFS } from '../data/powers';
import { provinceNameIn } from '../data/world';
import { bareName, fateExterus, recordsNamed } from './exteri';
import { bornOf } from './senectus';
import { REFUGE_NOTE, friendFell, refugeeCame } from './profugi';

type Ctx = Record<string, string | number>;

/** The guest-friend's scene comes this many months after the war on his court is first seen (from–to), in a month with
 *  no other scene; WAIT months past its time it comes beside one other scene. */
export const HOSPES_FROM = 2;
export const HOSPES_TO = 5;
export const WAIT = 3;
/** Bringing him out: the ship and the guards' silver; the odds (50% to start, their regard for you ÷ 250, −10% for each
 *  degree of the war's severity past the first, the war's progress ÷ 400; between 15% and 85%); the clients he brings to
 *  your house; and the regard his court loses for you with him (more when the war was your own motion). */
export const OUT = { cost: 4_000, base: 0.5, perRegard: 250, perSeverity: 0.1, perProgress: 400, min: 0.15, max: 0.85, clients: 3, regard: -10, regardMine: -15 } as const;
/** Sparing his estates: a letter to the general costs influence and carries by your dignitas (35% + dignitas ÷ 400;
 *  between 25% and 85%); in your own command it is your order, and the men lose a valley's plunder (legion loyalty).
 *  When the peace comes, and he is still your guest-friend, his court's regard for you rises. */
export const SPARE = { influence: 8, base: 0.35, perDignitas: 400, min: 0.25, max: 0.85, loyalty: -5, peaceRegard: 15 } as const;
/** Leaving him to his own people: the regard his court loses for you with him (more when the war was your own motion),
 *  and your dignitas when it was. */
export const LEAVE = { regard: -10, regardMine: -15, dignitasMine: -3 } as const;
/** The hostages of your peace reach Rome this many months after it (from–to). */
export const OBSES = { from: 6, to: 18 } as const;
/** The turned hostage at the head of his people's next war: their strength rises; the parley's odds (25% to start, +20%
 *  if you raised him as a son, +3% for each point of your oratory above 8 (−3% below); between 10% and 75%) and what it
 *  does or costs; the fight's certain gains. */
export const DUX = { strength: 10, base: 0.25, son: 0.2, oratory: 0.03, min: 0.1, max: 0.75, parleyStrength: -15, parleyWar: 15, parleyDignitas: -3, fightStrength: -5, fightLoyalty: 5 } as const;
/** The friend's mirror: his chance to hold his people back from a new war with Rome, the war's progress it gives Rome
 *  (it ends sooner), and their attitude to Rome. */
export const HOLD = { chance: 0.5, war: 20, attitude: 10 } as const;
/** The scenes of this module (the hostages of your peace come by hostage.ts's war_hostage, ctx.why 'peace'). */
export const SCENES = ['belli_hospes', 'belli_dux'] as const;

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const now = (s: GameState) => s.stats.monthsPlayed;
const gen = (s: GameState) => s.player.generation;
const alive = (s: GameState) => !!s.people[s.playerId]?.alive;
const pidOf = (c: Ctx) => String(c.pid ?? '');
/** The guest-friend by his own name, for a title or a sentence ("Bicilis", not "Bicilis, the king's companion"). */
const nm = (c: Ctx) => bareName(String(c.name ?? ''));
const mineOf = (c: Ctx) => Number(c.mine) === 1;
const standsNow = (s: GameState, id: string) => !!id && powersNow(s).some((d) => d.id === id);
const peopleOf = (id: string) => POWER_DEFS[id]?.people ?? 'his people';
/** Named men whose end the sources tell, and the year it comes (consultant review 38, L13): until then the war on their
 *  people does not kill them. Bicilis, Decebalus' companion, was taken alive in AD 106 and showed Trajan where the king's
 *  gold lay under the river Sargetia (Dio 68.14.4–5). Until that year the king keeps him: the road out ends in the king's
 *  hands, and a friend left to his people stays at the king's side. Either way no letter reaches him and his record says
 *  'gone', and engine/bellumDacicum.ts dac_thesaurus finds him in the mountains when the treasure's day comes. */
const TOLD_END: Record<string, Record<string, number>> = { dacians: { Bicilis: 106 } };
const toldEnd = (s: GameState, c: Ctx): boolean => { const y = TOLD_END[pidOf(c)]?.[nm(c)]; return y !== undefined && s.year <= y; };
const warById = (s: GameState, id: unknown): War | undefined => s.world.wars.find((w) => w.id === String(id ?? ''));
const townOf = (s: GameState, c: Ctx) => hostTown(pidOf(c), String(c.name || '') || undefined, s.year);
/** Where he lives: "at Ctesiphon", or "among the Germans" for a people with no city of its own to name. */
const atHome = (s: GameState, c: Ctx) => (POWER_DEFS[pidOf(c)]?.kind === 'tribes' ? `among ${peopleOf(pidOf(c))}` : atSeat(townOf(s, c)));

/** A short list kept in one sflag, comma-separated, newest last. */
const listOf = (s: GameState, k: string): string[] => (s.sflags[k] ?? '').split(',').filter(Boolean);
function addTo(s: GameState, k: string, v: string, max = 12): void {
  s.sflags[k] = [...listOf(s, k).filter((x) => x !== v), v].slice(-max).join(',');
}

/** "their regard for you −10 (now 5)", or that it can move no further. */
function moveRegard(s: GameState, id: string, d: number): string {
  if (!POWER_DEFS[id]) return '';
  const f = foreignOf(s, id);
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return said('their regard for you', f.you - y0, d, f.you);
}
function said(what: string, real: number, asked: number, after: number): string {
  if (real === 0 && asked !== 0) return `${what} can ${asked > 0 ? 'rise no higher' : 'fall no lower'}`;
  return `${what} ${sg(real)} (now ${num(after)})`;
}
/** The enemy's strength moved (never below 10, as a battle leaves it), with its numbers. */
function cutStrength(war: War, d: number): string {
  const was = war.enemyStrength;
  war.enemyStrength = clamp(was + d, 10, 100);
  return said('the enemy\'s strength', war.enemyStrength - was, d, war.enemyStrength);
}

// ————— the war the consul moved himself —————
/** bellum.ts keeps "province|year" in sflags.bellumProv until the consul draws his province: the war it names is kept by
 *  its id with the generation (sflags.brMine "war:generation,…"), so the heir is never told the war was his. */
function noteMyWars(s: GameState): void {
  const bp = s.sflags.bellumProv;
  if (!bp || s.sflags.brMineKey === bp) return;
  const [prov, y] = bp.split('|');
  // the war under a power's name, not a revolt that broke out in the same province that year
  const war = s.world.wars.find((w) => w.province === prov && w.startedYear === Number(y) && !!warPower(s, w));
  if (!war) return;
  s.sflags.brMineKey = bp;
  addTo(s, 'brMine', `${war.id}:${gen(s)}`, 6);
}
/** Was this war your own motion (yours, not your father's)? */
export const myWar = (s: GameState, wid: string): boolean => listOf(s, 'brMine').includes(`${wid}:${gen(s)}`);

// ————— the hostage gone home (hostage.ts sflags.hostageHome "friend|name|pid|adj|lord|son or guard") —————
interface Home { way: 'friend' | 'turned'; name: string; pid: string; adj: string; lord: string; raised: string }
/** The boy you raised who went home, while you live: he was the dead man's ward, not the heir's. */
function homeOf(s: GameState): Home | undefined {
  const v = s.sflags.hostageHome;
  if (!v || (s.flags.hostageHomeGen ?? gen(s)) !== gen(s)) return undefined;
  const [way, name = '', pid = '', adj = '', lord = '', raised = ''] = v.split('|');
  return (way === 'friend' || way === 'turned') && name ? { way, name, pid, adj, lord, raised } : undefined;
}
/** The guest-friend at this court is the boy you raised, gone home Rome's friend: his people's war is his own beat. */
const hostageFriend = (s: GameState, pid: string, name: string) => { const h = homeOf(s); return !!h && h.way === 'friend' && h.pid === pid && h.name === name; };

/** He turned: he leads his people's next war with Rome (once), and they are stronger for it. */
function leads(s: GameState, war: War, h: Home): void {
  const was = war.enemyStrength;
  war.enemyStrength = Math.min(100, was + DUX.strength);
  const d = war.enemyStrength - was;
  const def = POWER_DEFS[h.pid];
  const where = provinceNameIn(war.province, s.year);
  // a people of chiefs with no one man over them follows him; a king's army, or a great war's, has him among its captains
  const head = def?.kind === 'tribes' && !war.hist && !rulerNow(s, h.pid) ? `leads ${def.people} against Rome in ${where}` : `commands the army of ${peopleOf(h.pid)} in ${where}`;
  log(s, `${h.name}, who grew up in your house, ${head}: he knows how a legion marches, because he learned it in Rome (their strength ${d ? `${sg(d)}, now ${war.enemyStrength}` : `stays ${war.enemyStrength}`}).`, 'war');
  s.sflags.brDux = [war.id, h.name, h.pid, h.adj, h.lord, h.raised, ''].join('|');
  s.flags.brDuxGen = gen(s);
  delete s.flags.brDuxAt;
  delete s.sflags.hostageHome;
  delete s.flags.hostageHomeGen;
}
/** He went home Rome's friend: each new war his people make on Rome, he may hold them back (one line either way). */
function holds(s: GameState, war: War, h: Home): void {
  addTo(s, 'brHeld', war.id, 8);
  const where = provinceNameIn(war.province, s.year);
  if (!chance(s, HOLD.chance)) {
    log(s, `${h.name}, who grew up in your house, could not hold ${peopleOf(h.pid)} back from the war in ${where}: the young men would not listen to a chief raised in a Roman house.`, 'world');
    return;
  }
  war.progress += HOLD.war;
  const f = foreignOf(s, h.pid);
  const a0 = f.attitude;
  f.attitude = clamp(a0 + HOLD.attitude, -100, 100);
  log(s, `${h.name}, who grew up in your house, holds his own people back from the war in ${where}: he will not draw his sword on the house that raised him. The war ${sg(HOLD.war)} for Rome; ${said('their attitude to Rome', f.attitude - a0, HOLD.attitude, f.attitude)}.`, 'good');
}
/** A war his people began this year finds him at its head, or holding them back. */
function hostageWars(s: GameState): void {
  const h = homeOf(s);
  if (!h?.pid) return;
  for (const war of s.world.wars) {
    if (war.startedYear !== s.year || warPower(s, war) !== h.pid) continue;
    if (h.way === 'turned') { leads(s, war, h); return; }
    if (!listOf(s, 'brHeld').includes(war.id)) holds(s, war, h);
  }
}

// ————— the guest-friend at a court Rome is at war with —————
/** A friend who is the king himself (regii.ts names a prince who reigns "King …"), or who reigns over them now, has no
 *  king of his own to fear: the war on his court is not this scene. */
const kingly = (s: GameState, pid: string, name: string) => /^King /.test(name) || name === rulerNow(s, pid);
/** The guest-friend the scene is for: at a standing court, the war on it still on, and not the hostage gone home. */
function friendAt(s: GameState, pid: string, wid: string): string | undefined {
  const war = warById(s, wid);
  if (!war || warPower(s, war) !== pid || !standsNow(s, pid)) return undefined;
  const name = s.foreign?.[pid]?.friend;
  return name && !kingly(s, pid, name) && !hostageFriend(s, pid, name) ? name : undefined;
}
/** The scenes waiting for their months (sflags.brHospes "power:war:month,…"); wars given their scene (sflags.brSeen). */
interface Due { pid: string; wid: string; due: number }
const dues = (s: GameState): Due[] => listOf(s, 'brHospes').map((e) => { const [pid, wid, due] = e.split(':'); return { pid, wid, due: Number(due) }; });
function saveDues(s: GameState, l: Due[]): void {
  if (l.length) s.sflags.brHospes = l.map((d) => `${d.pid}:${d.wid}:${d.due}`).join(',');
  else delete s.sflags.brHospes;
}
function watchFriends(s: GameState): void {
  const seen = listOf(s, 'brSeen');
  const list = dues(s).filter((d) => !!friendAt(s, d.pid, d.wid));
  for (const war of s.world.wars) {
    if (seen.includes(war.id) || list.some((d) => d.wid === war.id)) continue;
    const pid = warPower(s, war);
    if (!pid || !friendAt(s, pid, war.id)) continue;
    list.push({ pid, wid: war.id, due: now(s) + randInt(s, HOSPES_FROM, HOSPES_TO) });
  }
  saveDues(s, list);
}

/** One of these scenes waits already (the hostages of your peace included). */
const ours = (s: GameState) => s.pending.some((p) => (SCENES as readonly string[]).includes(p.eventId) || (p.eventId === 'war_hostage' && p.ctx.why === 'peace'));
/** Room for a scene: a month with no other, or, WAIT months past its time, a month with one. */
const room = (s: GameState, since: number) => !s.pending.length || (now(s) - since >= WAIT && s.pending.length <= 1);

function hospesScene(s: GameState): boolean {
  const pc = player(s);
  if (pc.exiled || age(s, pc) < 18) return false;
  const list = dues(s).sort((a, b) => a.due - b.due);
  const d = list.find((x) => x.due <= now(s));
  if (!d || !room(s, d.due)) return false;
  const name = friendAt(s, d.pid, d.wid);
  saveDues(s, list.filter((x) => x !== d));
  addTo(s, 'brSeen', d.wid);
  const war = warById(s, d.wid);
  if (!name || !war) return false;
  const c: Ctx = { pid: d.pid, wid: d.wid, name, mine: myWar(s, d.wid) ? 1 : 0 };
  c.o = rollOpening(s, 'belli_hospes', HOSPES_OPEN, c);
  s.pending.push({ eventId: 'belli_hospes', ctx: c });
  return true;
}

/** After the estates were spared (sflags.brSpared_<power> "war|friend"): when the war is over, his court's regard. */
function sparedPeace(s: GameState): void {
  for (const k of Object.keys(s.sflags)) {
    if (!k.startsWith('brSpared_')) continue;
    const pid = k.slice('brSpared_'.length);
    const [wid, name] = s.sflags[k].split('|');
    if (warById(s, wid)) continue;
    delete s.sflags[k];
    if (!standsNow(s, pid) || s.foreign?.[pid]?.friend !== name) continue;
    log(s, `The war with ${peopleOf(pid)} is over, and ${name} writes to you: his house stands, and his people know which Roman spared it. ${cap(moveRegard(s, pid, SPARE.peaceRegard))}.`, 'good');
  }
}

/** Bringing him out: the odds the hint shows, read before anything moves. */
export function outOdds(s: GameState, c: Ctx): number {
  const war = warById(s, c.wid);
  const you = foreignView(s, pidOf(c))?.you ?? 0;
  return clamp(OUT.base + you / OUT.perRegard - OUT.perSeverity * ((war?.severity ?? 1) - 1) + (war?.progress ?? 0) / OUT.perProgress, OUT.min, OUT.max);
}
/** A letter to the general: the odds it is heeded. */
export const spareOdds = (s: GameState): number => clamp(SPARE.base + player(s).dignitas / SPARE.perDignitas, SPARE.min, SPARE.max);
/** You command in the province of the war: sparing his estates is your own order. */
const commanding = (s: GameState, c: Ctx) => { const w = warById(s, c.wid); return !!w && s.player.command?.province === w.province; };
const outLoss = (c: Ctx) => (mineOf(c) ? OUT.regardMine : OUT.regard);
const leaveLoss = (c: Ctx) => (mineOf(c) ? LEAVE.regardMine : LEAVE.regard);
const peaceNote = `when the peace comes, if he is still your guest-friend, their regard for you ${sg(SPARE.peaceRegard)}`;
function spare(s: GameState, c: Ctx): void {
  s.sflags[`brSpared_${pidOf(c)}`] = `${String(c.wid)}|${String(c.name)}`;
}
/** Who has him watched: the ruler, or the chiefs of a people with no one man over them. */
const watchers = (s: GameState, pid: string) => (rulerNow(s, pid) ? { who: rulerMid(s, pid), has: 'has' } : { who: `the chiefs of ${peopleOf(pid)}`, has: 'have' });

/** His years, from his record (engine/senectus.ts bornOf); none for a friend the house knows only by name. A man
 *  under 36 has no son old enough to be sent across a border at night (R524, consultant review 38 L6). */
const friendYears = (s: GameState, c: Ctx): number | undefined => { const x = recordsNamed(s, pidOf(c), String(c.name ?? ''))[0]; return x ? s.year - bornOf(x) : undefined; };
const SON_SENT = 36;
const HOSPES_OPEN: Opening[] = [
  { text: (s, c) => `A trader just come from ${townOf(s, c)} asks to see you alone, and unpicks the lining of his cloak: a letter from ${String(c.name)}, your guest-friend among ${peopleOf(pidOf(c))}, written small on a strip of linen.` },
  { ok: (s, c) => (friendYears(s, c) ?? SON_SENT) >= SON_SENT, text: (s, c) => `A young man in a travel-stained cloak is brought to you with half a bronze token in his hand, and it fits the half in the box by your household gods: the son of ${String(c.name)}, your guest-friend ${atHome(s, c)}, sent out of the country by night.` },
  { ok: (s, c) => (friendYears(s, c) ?? SON_SENT) < SON_SENT, text: (s, c) => `A young man in a travel-stained cloak is brought to you with half a bronze token in his hand, and it fits the half in the box by your household gods: the younger brother of ${String(c.name)}, your guest-friend ${atHome(s, c)}, sent out of the country by night by a brother who stayed behind to face what comes.` },
  { text: (s, c) => `A stranger who will speak to no one else is brought to you with a message learned by heart, from ${String(c.name)}, your guest-friend ${atHome(s, c)}.` },
];
function plight(s: GameState, c: Ctx): string {
  const pid = pidOf(c);
  const w = watchers(s, pid);
  const war = warById(s, c.wid);
  const where = war ? provinceNameIn(war.province, s.year) : 'the frontier';
  const head = `Rome's war with ${peopleOf(pid)} has come to his door. ${cap(w.who)} ${w.has} men watching his house, because all his people know whose guest-friend he is, and the legions in ${where} are burning the villages along the frontier.`;
  const why = mineOf(c)
    ? `It was your own motion that sent the legions: ${w.who} ${w.has} had your name read out in council as the Roman who asked for this war, and every man there knows that ${nm(c)} is your guest-friend.`
    : 'Both sides suspect him now: his own people for his Roman friend, and the legions for his people.';
  return `${head} ${why} Silver and a ship could bring him out to Rome; ${commanding(s, c) ? 'an order of yours' : 'a letter to the general'} could spare his estates; or you can leave him to his own people.`;
}

const DUX_OPEN: Opening[] = [
  { text: (_s, c) => `Your scouts bring in a prisoner who talks to save his life: ${peopleOf(pidOf(c))} are led by ${String(c.name)}, who drills his men by Roman numbers and makes his camp in a Roman square. He grew up in your house, and learned there how a legion marches.` },
  { text: (_s, c) => `A rider comes into your camp under a green branch with a message in good Latin: ${String(c.name)}, who grew up in your house, leads ${peopleOf(pidOf(c))} now, and asks whether the Roman who raised him would rather talk or fight.` },
];
/** Parley: the odds the hint shows. */
export function parleyOdds(s: GameState, c: Ctx): number {
  return clamp(DUX.base + (c.raised === 'son' ? DUX.son : 0) + (stat(player(s), 'oratory') - 8) * DUX.oratory, DUX.min, DUX.max);
}

/** The turned hostage leads a war in the province you command: the scene, once for that war. */
function duxScene(s: GameState): boolean {
  const v = s.sflags.brDux;
  if (!v) return false;
  const [wid, name, pid, adj, lord, raised, done] = v.split('|');
  const war = warById(s, wid);
  if (!war || (s.flags.brDuxGen ?? gen(s)) !== gen(s)) { delete s.sflags.brDux; delete s.flags.brDuxGen; delete s.flags.brDuxAt; return false; }
  const cmd = s.player.command;
  if (done || !cmd || cmd.province !== war.province) return false;
  s.flags.brDuxAt ??= now(s);
  if (!room(s, s.flags.brDuxAt)) return false;
  s.sflags.brDux = [wid, name, pid, adj, lord, raised, '1'].join('|');
  const c: Ctx = { wid, name, pid, adj, lord, raised };
  c.o = rollOpening(s, 'belli_dux', DUX_OPEN, c);
  s.pending.push({ eventId: 'belli_dux', ctx: c });
  return true;
}

// ————— the hostages of your hard peace —————
/** A peace on hard terms you granted yourself this year: its hostages are sent for (once for each peace). A peace of
 *  December is first seen in the new year's January, so last year's counts too. */
function watchPeace(s: GameState): void {
  for (const k of Object.keys(s.sflags)) {
    if (!k.startsWith('peace_')) continue;
    const pid = k.slice('peace_'.length);
    const p = peaceOf(s, pid);
    if (!p || !p.mine || p.kind !== 'hard' || s.year - p.year > 1) continue;
    const key = `${pid}:${p.year}`;
    if (listOf(s, 'brPeaces').includes(key)) continue;
    addTo(s, 'brPeaces', key, 6);
    if (s.sflags.hostage || s.sflags.brObses) continue; // a hostage lives in your house, or one is on the road already
    s.sflags.brObses = `${pid}|${now(s) + randInt(s, OBSES.from, OBSES.to)}`;
    s.flags.brObsesGen = gen(s);
  }
}
/** They reach Rome: one of them is lodged in your house (hostage.ts offerHostage), unless one lives there already. */
function peaceHostage(s: GameState): boolean {
  const v = s.sflags.brObses;
  if (!v) return false;
  const [pid, due] = v.split('|');
  const clear = () => { delete s.sflags.brObses; delete s.flags.brObsesGen; };
  if ((s.flags.brObsesGen ?? gen(s)) !== gen(s) || s.sflags.hostage) { clear(); return false; }
  if (now(s) < Number(due) || s.pending.length > 1 || s.pending.some((p) => p.eventId === 'war_hostage')) return false;
  clear();
  return offerHostage(s, pid, 'peace');
}

/** Wire into turn.ts right after foreignMonthly (so a war begun this month by a raid, a great war or the consul's motion
 *  is seen in its month). The lines and their effects come when their war does; one scene a month at most, and none
 *  while another of these waits. */
export function belliReditusMonthly(s: GameState): void {
  if (s.gameOver || !alive(s)) return;
  noteMyWars(s);
  hostageWars(s);
  sparedPeace(s);
  watchFriends(s);
  watchPeace(s);
  if (ours(s)) return;
  if (!duxScene(s)) if (!hospesScene(s)) peaceHostage(s);
}

const EV: Record<string, EventDef> = {
  belli_hospes: {
    id: 'belli_hospes', image: '🕯️', title: (_s, c) => `${nm(c)} and the War`,
    valid: (s, c) => alive(s) && !player(s).exiled && !!warById(s, c.wid) && standsNow(s, pidOf(c)) && foreignView(s, pidOf(c))?.friend === String(c.name),
    text: (s, c) => `${openingText(HOSPES_OPEN, s, c)} ${plight(s, c)}`,
    options: [
      { label: 'Bring him out to Rome, at your own cost.',
        hint: (s, c) => { const p = outOdds(s, c); return `−${den(OUT.cost)} for the ship and the guards' silver. ${pct(p)} (the war, and their regard for you): he reaches Rome and lives there as your client (clients ${sg(OUT.clients)}). If he is taken on the road (${pct(1 - p)}), ${toldEnd(s, c) ? 'the king\'s men carry him back to the king alive, and no letter reaches him while the war lasts' : 'he is put to death'}. Either way his people lose him: he is your guest-friend no longer, and their regard for you ${sg(outLoss(c))}${mineOf(c) ? ' (the war was your own motion)' : ''}`; },
        blocked: (s) => (s.player.money < OUT.cost ? `You need ${den(OUT.cost)}.` : null),
        effect: (s, c) => {
          const pid = pidOf(c), name = String(c.name), n = nm(c);
          const p = outOdds(s, c); // the odds the player was shown, before anything moves
          const f = foreignOf(s, pid);
          if (f.friend === name) delete f.friend;
          const paid = fx.money(s, -OUT.cost);
          const r = moveRegard(s, pid, outLoss(c));
          if (chance(s, p)) {
            // he lives in Rome under your roof from now on (R501): his record says so, and engine/profugi.ts takes him up
            fateExterus(s, pid, name, 'friend', 'house', REFUGE_NOTE);
            const { son, here } = refugeeCame(s, pid, name);
            s.player.houseHistory.push(`${yearLabel(s.year)}: ${n}, a noble of ${peopleOf(pid)}, fled Rome's war on his people and lived in Rome as a client of ${shortName(player(s))}.`);
            log(s, `${n}, your guest-friend among ${peopleOf(pid)}, escapes Rome's war on his people and comes to live in Rome under your protection.`, 'good');
            const came = here ? `two slaves and the clothes he stands in, and your house takes him in beside his son ${son}, who lives under your roof already`
              : `${son ? `his son ${son}` : 'his son'}, two slaves and the clothes he stands in, and your house takes him in`;
            return fx.join(`Your silver opens a gate, and a ship is waiting. ${n} reaches Rome with ${came}`, paid, fx.clients(s, OUT.clients), r);
          }
          if (toldEnd(s, c)) {
            // the king needs what he knows (TOLD_END): held, not killed, until the year the sources give his end
            fateExterus(s, pid, name, 'friend', 'gone', 'was taken on the road out of his country by the king\'s men and carried back to the king');
            log(s, `${n}, your guest-friend among ${peopleOf(pid)}, is taken on the road out of his country by the king's men and carried back to the king alive.`, 'bad');
            return fx.join(`The men you paid were paid better by others. ${n} is taken on the road by the king's men and carried back to the king alive, for the king needs what he knows. No letter of yours will reach him while the war lasts`, paid, r);
          }
          fateExterus(s, pid, name, 'friend', 'dead', 'was taken on the road out of his country and put to death as a friend of Rome');
          friendFell(s, pid, name);
          log(s, `${n}, your guest-friend among ${peopleOf(pid)}, is taken on the road out of his country and put to death as a friend of Rome.`, 'bad');
          return fx.join(`The men you paid were paid better by others. ${n} is taken on the road out of his country and put to death as a friend of Rome`, paid, r);
        } },
      { label: 'Have the legions spare his estates.',
        hint: (s, c) => (commanding(s, c)
          ? `Certain: the order is yours to give; legion loyalty ${sg(SPARE.loyalty)} (the men lose a valley's plunder). His house stands, and ${peaceNote}`
          : `Influence ${sg(-SPARE.influence)}. ${pct(spareOdds(s))} (your dignitas): the general spares his estates, and ${peaceNote}; otherwise (${pct(1 - spareOdds(s))}) his villages burn with the rest, and nothing else changes`),
        blocked: (s, c) => (!commanding(s, c) && s.player.influence < SPARE.influence ? `You need ${SPARE.influence} influence.` : null),
        effect: (s, c) => {
          const name = nm(c);
          if (commanding(s, c)) {
            const cmd = s.player.command!;
            const l0 = cmd.loyalty;
            cmd.loyalty = clamp(l0 + SPARE.loyalty, 0, 100);
            spare(s, c);
            return fx.join(`You give the order yourself: ${name}'s villages and herds are to be passed by, and a centurion is posted at his gate. The men grumble at the plunder they will not take`, said('legion loyalty', cmd.loyalty - l0, SPARE.loyalty, cmd.loyalty), peaceNote);
          }
          const p = spareOdds(s); // read before anything moves
          const inf = fx.influence(s, -SPARE.influence);
          if (chance(s, p)) {
            spare(s, c);
            return fx.join(`The general writes back in his own hand: ${name}'s estates will be spared, and a centurion posted at his gate`, inf, peaceNote);
          }
          return fx.join(`The general does not answer. ${name}'s villages burn with the rest, though he lives`, inf);
        } },
      { label: 'Leave him to his own people.',
        hint: (s, c) => `${toldEnd(s, c) ? 'The king keeps him at his side through the war, where no letter of yours reaches him, and he' : `${rulerNow(s, pidOf(c)) ? 'He is put to death' : 'He is driven out of his country'} as a friend of Rome, and`} is your guest-friend no longer; their regard for you ${sg(leaveLoss(c))}${mineOf(c) ? `, dignitas ${sg(LEAVE.dignitasMine)} (the war was your own motion, and Rome hears what it cost your guest-friend)` : ''}`,
        effect: (s, c) => {
          const pid = pidOf(c), name = String(c.name), n = nm(c);
          const held = toldEnd(s, c); // the sources tell his end, and it has not come yet
          const killed = !held && !!rulerNow(s, pid);
          const f = foreignOf(s, pid);
          if (f.friend === name) delete f.friend;
          const r = moveRegard(s, pid, leaveLoss(c));
          // his fate in the house's record (R501): dead, or gone where no letter finds him
          if (held) {
            fateExterus(s, pid, name, 'friend', 'gone', 'stayed at the king\'s side through the war, where no letter of yours reached him');
            log(s, `${n}, your guest-friend among ${peopleOf(pid)}, stays at the king's side through the war, and your letters go unanswered.`, 'bad');
            return fx.join(`You do nothing. ${n} stays at the king's side, and your letters go unanswered`, r, mineOf(c) ? fx.dignitas(s, LEAVE.dignitasMine) : '');
          }
          if (killed) { fateExterus(s, pid, name, 'friend', 'dead', 'was put to death by his own people as a friend of Rome'); friendFell(s, pid, name); }
          else fateExterus(s, pid, name, 'friend', 'gone', 'was driven from his people as a friend of Rome, and your house heard no more of him');
          log(s, `${n}, your guest-friend among ${peopleOf(pid)}, is ${killed ? 'put to death' : 'driven out of his country'} as a friend of Rome.`, 'bad');
          return fx.join(killed ? `You do nothing. A trader who was there tells you how ${n} died` : `You do nothing. ${n} is driven from his people with nothing, and you hear no more of him`, r, mineOf(c) ? fx.dignitas(s, LEAVE.dignitasMine) : '');
        } },
    ],
  },
  belli_dux: {
    id: 'belli_dux', image: '⚔️', title: (_s, c) => `${String(c.name)} across the Lines`,
    valid: (s, c) => { const w = warById(s, c.wid); return alive(s) && !!w && s.player.command?.province === w.province && (s.sflags.brDux ?? '').startsWith(`${String(c.wid)}|`); },
    text: (s, c) => `${openingText(DUX_OPEN, s, c)} Your sentries can see his fires at night, and every man in the camp knows whose house raised him.${c.raised === 'son' ? ' He called you father once.' : c.raised === 'guard' ? ' He grew up behind a guarded door in your house, and has not forgotten the guard.' : ''}`,
    options: [
      { label: 'Send for him under truce, and talk.',
        hint: (s, c) => { const p = parleyOdds(s, c); return `${pct(p)} (${c.raised === 'son' ? 'he called you father' : 'how he was raised'}, and your oratory): he takes his own warband home, the enemy's strength ${sg(DUX.parleyStrength)} and the war ${sg(DUX.parleyWar)} for Rome. If he will not (${pct(1 - p)}): dignitas ${sg(DUX.parleyDignitas)}, for Rome hears that a Roman general asked the boy he raised for terms`; },
        effect: (s, c) => {
          const war = warById(s, c.wid)!;
          if (chance(s, parleyOdds(s, c))) {
            const st = cutStrength(war, DUX.parleyStrength);
            war.progress += DUX.parleyWar;
            log(s, `${String(c.name)}, who grew up in your house, meets you under truce, and takes his own warband home.`, 'good');
            return fx.join(`He comes to the river bank with ten men, and you with ten. You talk of the house on the hill, and of his father; at dusk he takes his own warband home`, st, `the war ${sg(DUX.parleyWar)} for Rome`);
          }
          return fx.join('He comes, and listens, and says he learned in your house what Roman promises are worth. The talk is all over the camp by morning, and in Rome soon after', fx.dignitas(s, DUX.parleyDignitas));
        } },
      { label: 'Fight him: you know how he was taught.',
        hint: () => `Certain: the enemy's strength ${sg(DUX.fightStrength)} (you know where he will wait for you), legion loyalty ${sg(DUX.fightLoyalty)} (the men trust a general who knows the enemy's mind)`,
        effect: (s, c) => {
          const war = warById(s, c.wid)!;
          const cmd = s.player.command!;
          const st = cutStrength(war, DUX.fightStrength);
          const l0 = cmd.loyalty;
          cmd.loyalty = clamp(l0 + DUX.fightLoyalty, 0, 100);
          return fx.join('He learned the legion\'s ways at your table, and you learned them before he was born. You march where a Roman would not, and his ambush waits on an empty road', st, said('legion loyalty', cmd.loyalty - l0, DUX.fightLoyalty, cmd.loyalty));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
