// The frontier as people, for a man in the ranks or the auxilia, and for a provincial veteran who has gone home to his
// frontier province without the citizenship (R416). A governor meets the peoples across the river at his tribunal
// (engine/vicinus.ts); a soldier meets them at the water's edge, at the fort's gate and on market day. Six scenes, each
// at most once a life, each tied to the power across his province's border in that year (data/powers*.ts):
// - kin across the river (limes_kin): a man of his mother's people, in the enemy's war-band, calls to him across the
//   water, as Arminius asked leave to speak with his brother Flavus across the Weser in AD 16 and mocked his scar, his
//   torque and his crown as the cheap wages of slavery, until Stertinius had to hold Flavus back (Tacitus, Annals
//   2.9–10). Only for a provincial whose house has kin among a people across his frontier (engine/tieAbroad.ts: a
//   Batavian mother's cousin among the free Germans, a mother's people among the Dacians), while they are at war with
//   Rome or hostile to it.
// - market day (limes_market): the Hermunduri alone of the Germans traded deep inside the province, in the splendid
//   colony of Raetia, without a guard (Tacitus, Germania 41); on the Rhine the Germans came over by day, unarmed, under
//   guard and paying a fee (Histories 4.64–65); Marcus Aurelius refused the Quadi the markets lest Marcomanni and Iazyges
//   pass for Quadi and spy out the Roman posts (Dio 72.11.3), then fixed the places and days of the Marcomanni's markets
//   (72.15), and Commodus allowed them one market a month, in one place, before a centurion (73.2.4); Valens cut the
//   Goths' trade in his war (Ammianus 27.5.7) and after the peace of AD 369 let them trade at two towns on the river
//   (Themistius, Oration 10); the Gauls gave a slave for a jar of Italian wine (Diodorus
//   5.26.3). A small venture with its stake and odds.
// - the deserter who knows the paths (limes_deserter): Decebalus took Roman deserters into his service, and Trajan's
//   peace of AD 102 bound him to give them up and take no more (Dio 68.9.5), which he broke (68.10.3); Germanicus,
//   across the Weser, learned from a deserter where Arminius meant to fight (Tacitus, Annals 2.12).
// - letters at Vindolanda (limes_tablets), the turf and timber fort on the road across northern Britain, from about
//   AD 85: a parcel of socks, two pairs of sandals and two pairs of underpants (Tab. Vindol. II 346), Claudia Severa's
//   invitation to Sulpicia Lepidina for her birthday on 11 September (291, c. AD 97–105), the report on the "wretched
//   little Britons" who do not mount to throw their javelins (164), Octavius writing to Candidus about cash for grain
//   and hides left at Cataractonium because the roads are bad (343).
// - a chief's son in the cohort (limes_noble): Arminius, son of Sigimer, had served in Rome's earlier campaigns and won
//   the citizenship and an eques's rank (Velleius 2.118; Tacitus, Annals 2.10). How the player treats him decides
//   whether his people's court thinks better of the player, or whether, five years later, a world line tells that he
//   has led his people's war-bands against Rome (a dated follow-up kept here).
// - raiders (limes_raid): young men across the border driving off the cattle of the fort or the villages; among the
//   Germans a raid beyond their own borders was no disgrace (Caesar, Gallic War 6.23); the Chatti raided Upper Germany
//   in AD 50 and the auxiliaries caught them laden with plunder and freed men taken with Varus forty years before
//   (Tacitus, Annals 12.27–28); the Lusitanians raided Rome's subjects in Spain (Appian, Iberica 56–58), and the war
//   with the Celtiberians was called the fiery war, because night alone ended its battles (Polybius 35.1).
// Scenes come one at a time, never while another scene waits (the soldier's own campaign beats run before the story
// hooks in turn.ts, so a month with a muster, a fight or an offer waiting has no frontier scene), and at least LIMES_GAP
// months apart. State: flags.limesDone (a bit for each scene this life) and flags.limesAt (months played at the last
// one), cleared in the heir's reset; the chief's son's follow-up keeps sflags.limesNoble ("power|name|path"),
// sflags.limesNobleWho and flags.limesNobleDue (the year), which outlive the man who met him.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { lateWest } from './galliae';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, bordersIn, footingIn } from '../data/powers';
import { atWarWithRome, foreignOf, foreignView, powersNow, rulerNow, warPower } from './foreignState';
import { hostNames } from './hospites';
import { inheritedTie } from './tieAbroad';
import { isCitizen } from './citizenState';
import { scenarioOf } from '../data/scenarios';
import { PROVINCES, isRomanIn, provinceNameIn } from '../data/world';
import { chance, clamp, pick } from './rng';
import { log, player, sgn, stat } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;

export const LIMES_SCENES = ['deserter', 'kin', 'noble', 'tablets', 'market', 'raid'] as const;
export type LimesScene = (typeof LIMES_SCENES)[number];
export const LIMES_BIT: Record<LimesScene, number> = { kin: 1, market: 2, deserter: 4, tablets: 8, noble: 16, raid: 32 };
/** Months between two frontier scenes. */
export const LIMES_GAP = 9;
/** The monthly chance of each scene once its frontier, its people and its years fit (the deserter and the kinsman come
 *  in a war, which does not last, so sooner). */
export const LIMES_CHANCE: Record<LimesScene, number> = { deserter: 1 / 4, kin: 1 / 4, noble: 1 / 12, tablets: 1 / 6, market: 1 / 10, raid: 1 / 12 };
/** A people at or below this attitude to Rome counts as the enemy for the kinsman's scene (or one at war with Rome). */
export const KIN_HOSTILE = -20;
/** What each answer does. Money is small: a legionary starts with a hundred and twenty denarii. */
export const KIN = { talkOk: 0.6, talkYou: 8, talkStress: -6, seenRegard: -8, seenFine: 40, winDc: 10, winRenown: 5, winRegard: 5, winReward: 60, winYou: -6, mockStress: 6, mockYou: -4, reportRegard: 5, reportYou: -8, reportStress: 3 } as const;
export const MARKET = { stake: 50, gain: 75, ok: 0.55, spyOk: 0.4, spyRenown: 3, spyRegard: 4, spyStress: 2, drink: 10, drinkYou: 5 } as const;
export const DESERTER = { ok: 0.55, winRenown: 6, winRegard: 4, hurt: 12, lostRegard: -4, legateRegard: 4 } as const;
export const TABLETS = { homeOk: 0.6, home: 40, homeStress: 3, shareBond: 6, shareStress: -4, copyRegard: 5, copyStress: 3, copyLearning: 4 } as const;
export const NOBLE = { friendYou: 10, friendAtt: 2, scornBond: 4, scornYou: -6, turnAtt: -6, years: 5 } as const;
/** The chance that the chief's son leads his people's war-bands against Rome when his follow-up comes, by how he was treated. */
export const NOBLE_TURN = { friend: 0, cool: 0.3, scorn: 0.6 } as const;
export const RAID = { dc: 9, winRenown: 5, winRegard: 3, winClients: 3, hurt: 10, lostRegard: -2, holdRegard: 2, loss: 30 } as const;
/** The peoples whose chiefs' sons held Roman rank in the cohorts, and the years: Arminius and the Germans (Velleius
 *  2.118), the Thracian kings' men, who fought for Rome in the Pannonian revolt, until the kingdom became a province
 *  (Velleius 2.112; Tacitus, Annals 4.47), the Sarmatian horse
 *  Marcus took into his service in AD 175 (Dio 72.16), the Goths after Constantine's treaty of AD 332, when Ariaric gave
 *  his own son as a hostage (Origo Constantini 31). */
export const NOBLE_PEOPLES: Record<string, [number, number]> = { germans: [1, 410], thracians: [1, 46], sarmatians: [175, 410], goths: [332, 410] };
/** The years of the Vindolanda scene: the fort was built about AD 85, and its writing tablets run to about AD 130. */
export const TABLETS_YEARS: [number, number] = [85, 130];
/** War names whose people are one of the powers, where the power's own war name is another (Tacitus, Germania 42 on the
 *  Marcomanni and Quadi; the Iazyges and Roxolani are Sarmatians, Strabo 7.3.17; the Celtiberians, Vaccaei, Cantabri and
 *  Astures are peoples of Iberia, Strabo 3.4.12–13, 3.3.7; the Alamanni, Iuthungi, Franks and Vandals Germans, Ammianus
 *  16.12, 17.6, 17.8 and Tacitus, Germania 2; "the Caledonians and other Picts", Panegyrici Latini 6(7).7.2). */
export const WAR_PEOPLE: Record<string, string> = {
  'the Marcomanni': 'germans', 'the Quadi': 'germans', 'the Alamanni': 'germans', 'the Iuthungi': 'germans', 'the Franks': 'germans', 'the Vandals': 'germans',
  'the Iazyges': 'sarmatians', 'the Roxolani': 'sarmatians',
  'the Celtiberians': 'iberians', 'the Vaccaei': 'iberians', 'the Cantabri': 'iberians', 'the Astures': 'iberians',
  'the Picts': 'caledonians',
};

const pct = (p: number): string => `${Math.round(p * 100)}%`;
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;
const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const now = (s: GameState): number => s.stats.monthsPlayed;
const pid = (c: Ctx): string => String(c.power);
const people = (c: Ctx): string => POWER_DEFS[pid(c)]?.people ?? 'the people across the frontier';
const serving = (s: GameState): boolean => !!s.player.soldier;

/** Where the frontier is his: the province he serves in, or, for a provincial who left the auxilia without the
 *  citizenship and went home to his own people, the province he was levied in. */
export function limesProv(s: GameState): string | undefined {
  if (s.player.soldier) return s.player.soldier.province;
  if (s.sflags.origin === 'provincial' && s.flags.veteran && !isCitizen(s) && !s.player.command && !s.player.staffPost) {
    const sc = scenarioOf(s.sflags.scenario);
    return sc.auxLevy ?? sc.levy;
  }
  return undefined;
}

/** The powers across a province's frontier this year: standing, and bordering it while it is Rome's. */
export function acrossFrom(s: GameState, prov: string): string[] {
  const p = PROVINCES[prov];
  if (!p || !isRomanIn(p, s.year)) return [];
  return powersNow(s).filter((d) => bordersIn(d, s.year).includes(prov)).map((d) => d.id);
}
const stands = (s: GameState, c: Ctx): boolean => acrossFrom(s, String(c.prov)).includes(pid(c));
const atPeace = (s: GameState, id: string): boolean => !atWarWithRome(s, id) && footingIn(POWER_DEFS[id], s.year) !== 'war';
const warIn = (s: GameState, prov: string): boolean => s.world.wars.some((w) => w.province === prov);

/** The war in a province against one of the powers across its frontier, and that power. */
export function warFoe(s: GameState, prov: string): { war: string; power: string } | undefined {
  const across = acrossFrom(s, prov);
  for (const w of s.world.wars.filter((x) => x.province === prov)) {
    const id = warPower(s, w) ?? WAR_PEOPLE[w.name];
    if (id && across.includes(id)) return { war: w.id, power: id };
  }
  return undefined;
}

/** The river that is the frontier there in that year, where one is (else none): the Rhine from Caesar's conquest, the
 *  Danube from the Pannonian province (AD 9) and Moesia (AD 6: Dio 55.29.3), the Euphrates from Pompey's Syria. */
function riverOf(s: GameState, c: Ctx): string | undefined {
  const id = pid(c), prov = String(c.prov);
  if (id === 'germans' && prov === 'gallia_transalpina' && s.year >= -51) return 'the Rhine';
  if (['germans', 'dacians', 'sarmatians'].includes(id) && prov === 'pannonia' && s.year >= 9) return 'the Danube';
  if (['dacians', 'sarmatians', 'goths'].includes(id) && prov === 'moesia' && s.year >= 6) return 'the Danube';
  if (id === 'parthia' && prov === 'syria' && s.year >= -64) return 'the Euphrates';
  return undefined;
}
const across = (s: GameState, c: Ctx): string => { const r = riverOf(s, c); return r ? `across ${r}` : 'across the frontier'; };
/** Whom his people follow this year: "King Decebalus", "the King of Kings", a chief by his name, or their chiefs. */
const theirLord = (s: GameState, c: Ctx): string => {
  const d = POWER_DEFS[pid(c)];
  const r = rulerNow(s, pid(c));
  if (!r || !d) return 'their chiefs';
  if (d.title === 'King of Kings') return 'the King of Kings';
  if (d.title === 'king') return `${d.rulers.find((x) => x.name === r)?.queen ? 'Queen' : 'King'} ${r}`;
  return r;
};

// —— who may see which scene ——
/** The kinsman's people: the house's kin across the frontier (its inherited tie), bordering his province, at war with
 *  Rome or hostile to it. */
export function kinPower(s: GameState, prov: string): string | undefined {
  if (s.sflags.origin !== 'provincial') return undefined;
  const id = inheritedTie(s)?.power;
  if (!id || !acrossFrom(s, prov).includes(id)) return undefined;
  return atWarWithRome(s, id) || (foreignView(s, id)?.attitude ?? 0) <= KIN_HOSTILE ? id : undefined;
}
export type MarketPlace = 'raetia' | 'rhine' | 'danube' | 'goths' | 'gaul';
/** The market of his frontier, where history gives one in that year, with a people at peace with Rome. */
export function marketOf(s: GameState, prov: string): { power: string; v: MarketPlace } | undefined {
  const ids = acrossFrom(s, prov).filter((id) => atPeace(s, id));
  const y = s.year;
  if (prov === 'gallia_cisalpina' && ids.includes('germans') && y >= 20 && y <= 165) return { power: 'germans', v: 'raetia' };
  if (prov === 'gallia_transalpina' && ids.includes('germans') && y >= 17) return { power: 'germans', v: 'rhine' };
  if (prov === 'pannonia' && y >= 175) { const id = ids.find((x) => x === 'germans' || x === 'sarmatians'); if (id) return { power: id, v: 'danube' }; }
  if (prov === 'moesia' && ids.includes('goths') && y >= 370) return { power: 'goths', v: 'goths' };
  if ((prov === 'gallia_transalpina' || prov === 'gallia_cisalpina') && ids.includes('gauls') && y <= -52) return { power: 'gauls', v: 'gaul' };
  return undefined;
}
/** A war in his province against a people across its frontier: a man may come over from them. */
export function deserterOf(s: GameState, prov: string): { power: string; war: string } | undefined {
  return serving(s) ? warFoe(s, prov) : undefined;
}
/** Vindolanda: a soldier in Britain in the fort's years, with the Caledonians beyond, and no war in the province. */
export function tabletsOf(s: GameState, prov: string): string | undefined {
  if (!serving(s) || prov !== 'britannia' || s.year < TABLETS_YEARS[0] || s.year > TABLETS_YEARS[1] || warIn(s, prov)) return undefined;
  return acrossFrom(s, prov).includes('caledonians') ? 'caledonians' : undefined;
}
/** A people across his frontier whose chiefs' sons serve in the cohorts in this year, at peace with Rome (the Empire only). */
export function noblePowers(s: GameState, prov: string): string[] {
  if (!serving(s) || !imperialNames(s) || s.year < 1) return [];
  return acrossFrom(s, prov).filter((id) => { const r = NOBLE_PEOPLES[id]; return !!r && s.year >= r[0] && s.year <= r[1] && atPeace(s, id); });
}
export type RaidKind = 'iberia' | 'rhine' | 'plain';
/** Raiders: a people across his frontier with war-bands of its own, not at war with Rome but no friend of it, and no
 *  war in the province. */
export function raidOf(s: GameState, prov: string): { power: string; v: RaidKind } | undefined {
  if (warIn(s, prov)) return undefined;
  const ids = acrossFrom(s, prov).filter((id) => !!POWER_DEFS[id].warName && atPeace(s, id) && (foreignView(s, id)?.attitude ?? 0) < 0);
  if (!ids.length) return undefined;
  if (ids.includes('iberians') && (prov === 'hispania_citerior' || prov === 'hispania_ulterior')) return { power: 'iberians', v: 'iberia' };
  if (ids.includes('germans') && prov === 'gallia_transalpina' && s.year >= 17) return { power: 'germans', v: 'rhine' };
  return { power: ids[0], v: 'plain' };
}

/** The scenes that fit him this month, in the order they are tried, with their context (pure: no dice). */
export function limesScenes(s: GameState, prov: string): [LimesScene, Ctx][] {
  const out: [LimesScene, Ctx][] = [];
  const d = deserterOf(s, prov);
  if (d) out.push(['deserter', { power: d.power, prov, war: d.war, v: d.power === 'dacians' && s.year >= 101 && s.year <= 106 ? 'dacia' : 'perfuga' }]);
  const k = kinPower(s, prov);
  if (k) out.push(['kin', { power: k, prov }]);
  const n = noblePowers(s, prov);
  if (n.length) out.push(['noble', { power: n[0], prov }]);
  const t = tabletsOf(s, prov);
  if (t) out.push(['tablets', { power: t, prov }]);
  const m = marketOf(s, prov);
  if (m) out.push(['market', { power: m.power, prov, v: m.v }]);
  const r = raidOf(s, prov);
  if (r) out.push(['raid', { power: r.power, prov, v: r.v }]);
  return out;
}

/** A man's name among his people for the scene: the house's guest-friend among them for the kinsman, else one of
 *  their nobles who is neither the man who reigns nor the guest-friend. */
function nameFor(s: GameState, k: LimesScene, id: string): string {
  const friend = s.foreign?.[id]?.friend;
  if (k === 'kin' && friend && friend !== rulerNow(s, id)) return friend;
  const names = hostNames(s, id).filter((n) => n !== friend);
  return names.length ? pick(s, names) : 'Cotuatus';
}

/** Monthly (turn.ts story hook): the chief's son's follow-up when its year comes, then at most one frontier scene. */
export function limesMonthly(s: GameState): void {
  if (s.gameOver || !s.people[s.playerId]) return;
  nobleFollowUp(s);
  const pc = player(s);
  if (!pc.alive || pc.exiled || s.pending.length) return;
  const prov = limesProv(s);
  if (prov && lateWest(s, prov)) return; // no market days on the Rhine after 407 (R709)
  if (!prov) return;
  const t = now(s);
  if (s.flags.limesAt !== undefined && t - s.flags.limesAt < LIMES_GAP) return;
  const done = s.flags.limesDone ?? 0;
  for (const [k, c] of limesScenes(s, prov)) {
    if (done & LIMES_BIT[k]) continue;
    if (!chance(s, LIMES_CHANCE[k])) continue;
    if (k === 'kin' || k === 'noble') c.name = nameFor(s, k, pid(c));
    s.flags.limesDone = done | LIMES_BIT[k];
    s.flags.limesAt = t;
    s.pending.push({ eventId: `limes_${k}`, ctx: c });
    return;
  }
}

/** The chief's son, five years on: a world line on how he stands with Rome (and his people's temper, if he turned). */
export function nobleFollowUp(s: GameState): void {
  const due = s.flags.limesNobleDue;
  const rec = s.sflags.limesNoble;
  if (due === undefined || !rec) return;
  if (s.year < due) return;
  const [id, name, path] = rec.split('|');
  const who = s.sflags.limesNobleWho;
  delete s.flags.limesNobleDue;
  delete s.sflags.limesNoble;
  delete s.sflags.limesNobleWho;
  const d = POWER_DEFS[id];
  if (!d || !powersNow(s).some((x) => x.id === id)) return;
  const beside = who === s.playerId ? 'who served beside you in the cohort' : 'who served beside your father in the cohort';
  const turn = NOBLE_TURN[path as keyof typeof NOBLE_TURN] ?? 0;
  if (turn > 0 && chance(s, turn)) {
    const f = foreignOf(s, id);
    f.attitude = clamp(f.attitude + NOBLE.turnAtt, -100, 100);
    log(s, `${name}, the chief's son of ${d.people} ${beside}, has gone home and leads his people's war-bands against Rome (their attitude to Rome ${sgn(NOBLE.turnAtt)}).`, 'world');
    return;
  }
  if (path === 'friend') log(s, `${name}, the chief's son of ${d.people} ${beside}, sits in his people's council now, and speaks there for peace with Rome.`, 'world');
  else log(s, `${name}, the chief's son of ${d.people} ${beside}, has gone home to his people and keeps his own counsel.`, 'world');
}

// —— effects ——
/** The soldier's standing in the camp; the text gives the change that really happened ('' for a man not under arms). */
function camp(s: GameState, d: { renown?: number; regard?: number; bond?: number }): string {
  const sol = s.player.soldier;
  if (!sol) return '';
  const parts: string[] = [];
  if (d.renown) { const b = sol.renown; sol.renown = Math.max(0, b + d.renown); parts.push(`renown ${sgn(sol.renown - b)}`); }
  if (d.regard) { const b = sol.regard; sol.regard = clamp(b + d.regard, 0, 100); parts.push(`officers' regard ${sgn(sol.regard - b)}`); }
  if (d.bond) { const b = sol.bond; sol.bond = clamp(b + d.bond, 0, 100); parts.push(`bond with your tentmates ${sgn(sol.bond - b)}`); }
  return fx.join(...parts);
}
const campHint = (s: GameState, d: { renown?: number; regard?: number; bond?: number }): string =>
  !serving(s) ? '' : fx.join(d.renown ? `renown ${sgn(d.renown)}` : '', d.regard ? `officers' regard ${sgn(d.regard)}` : '', d.bond ? `bond with your tentmates ${sgn(d.bond)}` : '');
/** Move his people's regard for you and their attitude to Rome; the text gives the change that really happened. */
function court(s: GameState, c: Ctx, you: number, att = 0): string {
  const f = foreignOf(s, pid(c));
  const y0 = f.you ?? 0, a0 = f.attitude;
  f.you = clamp(y0 + you, -100, 100);
  if (att) f.attitude = clamp(a0 + att, -100, 100);
  return fx.join(`their regard for you ${sgn(f.you - y0)}`, att ? `their attitude to Rome ${sgn(f.attitude - a0)}` : '');
}
const courtHint = (you: number, att = 0): string => fx.join(`their regard for you ${sgn(you)}`, att ? `their attitude to Rome ${sgn(att)}` : '');
/** A wound that never takes him below 15 health: the text gives what it took. */
function hurt(s: GameState, n: number): string {
  const d = Math.min(n, Math.max(0, player(s).health - 15));
  return d ? fx.health(s, -d) : 'You come out of it with bruises';
}

const kinOdds = (s: GameState): number => fx.checkChance(s, 'oratory', KIN.winDc);
const raidOdds = (s: GameState): number => fx.checkChance(s, 'martial', RAID.dc);
const noStake = (s: GameState, n: number): string | null => (s.player.money < n ? 'You have not the money.' : null);

/** Is the scene's frontier still his: the same province, the people still standing across it. */
const live = (s: GameState, c: Ctx): boolean => limesProv(s) === String(c.prov) && stands(s, c);

// —— texts ——
const kinText = (s: GameState, c: Ctx): string => {
  const r = riverOf(s, c);
  const name = String(c.name);
  const head = serving(s)
    ? `The war-band of ${people(c)} has its fires on the far side of ${r ?? 'the valley'}, and in the morning a man comes down to the ${r ? 'water' : 'edge of the trees'} and calls a name: yours, in your mother's tongue. It is ${name}, of your mother's kin, who follows ${theirLord(s, c)} with a spear in his hand. He asks whether you will speak with him.`
    : `${atWarWithRome(s, pid(c)) ? `War has come to the frontier, and ${people(c)} are Rome's enemies again` : `The frontier is uneasy, and ${people(c)} are no friends of Rome`}. At dusk a rider comes down to the ford below your farm and calls your name in your mother's tongue: ${name}, of your mother's kin, who rides with the war-band of ${theirLord(s, c)}. He asks whether you will speak with him.`;
  // Tacitus, Annals 2.9–10 (the summer of AD 16)
  const old = s.year >= 17 ? ' Men still tell how Arminius asked leave to speak with his brother Flavus across the Weser, asked him what he had been paid for the scar on his face, and called his torque and his crown the cheap wages of slavery, until Flavus was shouting for his horse and his weapons and had to be held back, and Arminius on the far bank was daring him to fight.' : '';
  return `${head}${old}\n\nThe officers on ${serving(s) ? 'your' : 'the Roman'} side of the ${r ? 'river' : 'lines'} are watching.`;
};

const MARKET_HEAD: Record<MarketPlace, (s: GameState, c: Ctx) => string> = {
  // Tacitus, Germania 41
  raetia: () => 'The Hermunduri are the one people of the Germans who trade not only on the bank of the Danube but deep inside the province, in the great colony of Raetia at Augusta Vindelicum. They cross where they like and without a guard: to the other peoples Rome shows only its arms and its camps, but to these it has opened its houses and villas, and they look at them without envy. Today their wagons are in the market.',
  // Tacitus, Histories 4.64–65 (the Tencteri's complaint of the old terms, AD 70, and the Ubii's answer)
  rhine: () => 'Traders from across the Rhine may come over by day, unarmed and under guard, and pay their fee at the gate before they may sell a thing. Today is their market day, and the gate guard is yours.',
  // Dio 72.15 (the Marcomanni's places and days fixed), 72.19 (the Iazyges' trading still restricted), 73.2.4 (Commodus: once
  // a month, in one place, before a centurion)
  danube: (s, c) => `Since the peace, the treaty fixes where and when ${people(c)} may trade across the Danube${s.year >= 180 ? ': once a month, in one place, before a Roman centurion' : ', and the market is watched'}. Today is the day, and your century has the watch.`,
  // trade cut off in Valens' war (Ammianus 27.5.7); after the peace of AD 369, two towns on the river (Themistius, Oration 10)
  goths: () => 'Since the last peace the Goths may trade with Rome at two towns on the Danube and nowhere else, and the soldiers keep the market. Today is the day.',
  // Diodorus 5.26.3; Caesar, Gallic War 1.1
  gaul: (_s, c) => `Italian traders come up the rivers to ${people(c)} with wine, which the Gauls love beyond reason: they will give a slave for a jar. The traders' wagons stop at the camp on their way north, and today the market is outside the gate.`,
};
const marketText = (s: GameState, c: Ctx): string => {
  const d = POWER_DEFS[pid(c)];
  const v = (String(c.v) in MARKET_HEAD ? String(c.v) : 'rhine') as MarketPlace;
  const goods = d?.goods.slice(0, 2).join(' and ') ?? 'hides and cattle';
  const who = serving(s) ? 'He has heard that a soldier draws his pay in silver.' : 'He has heard that a veteran has his bounty in silver.';
  return `${MARKET_HEAD[v](s, c)}\n\nA trader of ${people(c)} with ${goods} to sell wants a partner on our side for his next load: Roman wine and iron going out, his goods coming back. ${who} Among the strangers in the market, too, are faces no one knows.`;
};

const deserterText = (s: GameState, c: Ctx): string => {
  if (String(c.v) === 'dacia') {
    return `A man comes in to the outposts at dawn with empty hands and a Dacian cloak over a Roman tunic. He is one of the Roman deserters King Decebalus has taken into his service${s.year >= 103 ? ', against the treaty' : ''}, and he wants to come home: he knows the paths through the mountains to the king's forts, he says, and will show them to the man who speaks for his pardon.\n\nHe may be what he says. He may be the king's bait.`;
  }
  return `A man of ${people(c)} comes in to the outposts at dawn with empty hands. He has quarrelled with his chief, he says, or his chief with him, and he knows the paths ${across(s, c).replace('across', 'beyond')} to where the war-band waits; he will show them to Rome for his life and a little silver.\n\nHe may be what he says. He may be the bait.`;
};

const tabletsText = (s: GameState): string => {
  const y = s.year;
  const sol = s.player.soldier;
  const where = sol?.unit === 'auxilia' ? 'Your cohort holds Vindolanda' : 'Your detachment is posted to Vindolanda';
  const lines = [
    `${where}, a fort of turf and timber on the road across the north of Britannia, with the Caledonians somewhere beyond the hills. The fort runs on letters, written in ink on thin leaves of wood and folded: strength reports, accounts, requests for leave.`,
  ];
  // Tab. Vindol. II 164 and 343 (period 2, c. AD 92–97, kept into period 3); 291 (Claudia Severa, c. AD 97–105)
  if (y >= 92 && y <= 105) lines.push('On the clerk\'s table lies a report on the natives: the Britons have no armour, there are a great many horsemen, the horsemen do not use swords, and the wretched little Britons do not mount to throw their javelins. A trader named Octavius has written to Candidus that he needs cash for five thousand measures of grain, and that the hides are at Cataractonium but he will not fetch them while the roads are so bad.');
  if (y >= 97 && y <= 105) lines.push('In the prefect\'s house they talk of the invitation his wife Sulpicia Lepidina has had from Claudia Severa, at another fort, to come for her birthday on the third day before the Ides of September.');
  // Tab. Vindol. II 346
  lines.push('Today a parcel comes for you from home: socks, two pairs of sandals and two pairs of underpants, and a letter with greetings to your messmates.');
  return lines.join(' ');
};

const nobleText = (s: GameState, c: Ctx): string => {
  const name = String(c.name);
  const base = `Among the officers of the auxiliary horse who camp beside your cohort is ${name}, the son of a chief of ${people(c)}. ${s.year < 212 ? 'He holds the Roman citizenship and an eques\'s rank for his service in Rome\'s wars;' : s.year < 284 ? 'He is a citizen, as everybody is now, and has a knight\'s ring for his service in Rome\'s wars;' : 'He has gold on his belt and a post in the emperor\'s own guard, and thinks of a third thing;'} he speaks good camp Latin, rides better than any man in the legion, and asks endless questions: how the roads are laid, how the pay is counted, how a legion marches and how it builds its camp at night.`;
  // Velleius 2.118 (the Varus disaster, September AD 9)
  const after = s.year >= 10
    ? ' The old soldiers watch him and say one name: Arminius the Cheruscan, who had the citizenship and a knight\'s rank for his service in Rome\'s wars before he led Varus and three legions into the forest.'
    : ' The tribunes say he will make a fine friend of Rome when he goes home to his people.';
  return `${base}${after}\n\nHe has taken to sitting at your fire.`;
};

const raidText = (s: GameState, c: Ctx): string => {
  const what = serving(s) ? 'the fort\'s herd from its grazing below the walls' : 'the cattle of your village, yours among them';
  const v = String(c.v);
  if (v === 'iberia') {
    const fiery = s.year >= -151 ? ' Men call the wars of this country fiery, because only the night ends a battle here.' : '';
    return `Raiders come down out of the hills at first light, young men of ${people(c)} on small quick horses, and drive off ${what}.${fiery} They are already making for the passes.`;
  }
  if (v === 'rhine') {
    const chatti = s.year >= 51 ? ' The old men remember how the Chatti came over the same way and the auxiliaries caught them laden with plunder, and freed men who had been slaves among them since Varus.' : '';
    return `A war-band from ${across(s, c).replace('across', 'beyond')} has come over in the night, and at dawn it drives off ${what}. Among the Germans a raid beyond their own borders is no disgrace: it is how the young men learn.${chatti}`;
  }
  return `Young men of ${people(c)} have come ${across(s, c)} in the night, and at dawn they drive off ${what}. Their elders did not send them; among their people a raid is a young man's schooling.`;
};

// —— the scenes ——
const EV: Record<string, EventDef> = {
  limes_kin: {
    id: 'limes_kin', image: '🌊',
    title: (s, c) => (riverOf(s, c) ? 'Kin Across the River' : 'Kin Across the Lines'),
    valid: (s, c) => live(s, c) && s.sflags.origin === 'provincial',
    text: (s, c) => kinText(s, c),
    options: [
      { label: 'Go down and speak with him of home.',
        hint: (s) => fx.join(courtHint(KIN.talkYou), `${pct(KIN.talkOk)}: you part in peace (stress ${sgn(KIN.talkStress)})`, `${pct(1 - KIN.talkOk)}: you are seen talking with the enemy (${serving(s) ? `officers' regard ${sgn(KIN.seenRegard)}` : `−${den(KIN.seenFine)} to quiet the fort's men`})`),
        effect: (s, c) => {
          const head = fx.join(`You talk until the light goes: of your mother, of the cattle, of who has married whom. ${String(c.name)} goes back to his fires and you to yours`, court(s, c, KIN.talkYou));
          if (fx.roll(s, KIN.talkOk)) return fx.join(head, 'No one asks you about it', fx.stress(s, KIN.talkStress));
          return fx.join(head, serving(s) ? 'A tribune saw you on the bank, talking to the enemy in a tongue he does not know, and you are questioned half the night' : 'The fort\'s men heard of it, and their silence costs you', serving(s) ? camp(s, { regard: KIN.seenRegard }) : fx.money(s, -KIN.seenFine));
        } },
      { label: 'Call on him to come over to Rome.',
        hint: (s) => fx.join(`Oratory check (${pct(kinOdds(s))}): he crosses in the night with news of the war-band (${serving(s) ? campHint(s, { renown: KIN.winRenown, regard: KIN.winRegard }) : `+${den(KIN.winReward)} from the fort for his news`}, ${courtHint(KIN.winYou)})`, `or he laughs at you as Rome's slave (stress ${sgn(KIN.mockStress)}, ${courtHint(KIN.mockYou)})`),
        effect: (s, c) => {
          if (fx.roll(s, kinOdds(s))) {
            log(s, `${String(c.name)} of ${people(c)} comes over to Rome, called across the frontier by his kinsman.`, 'world');
            return fx.join(`He hears you out in silence. In the night he crosses with two of his kinsmen and the news of where the war-band camps, and his own people curse your name`, serving(s) ? camp(s, { renown: KIN.winRenown, regard: KIN.winRegard }) : fx.money(s, KIN.winReward), court(s, c, KIN.winYou));
          }
          return fx.join('He laughs. He asks what Rome pays you for your scars, and calls it a slave\'s wage, and rides back up the bank', fx.stress(s, KIN.mockStress), court(s, c, KIN.mockYou));
        } },
      { label: 'Report him, and keep away from the bank.',
        hint: (s) => fx.join(campHint(s, { regard: KIN.reportRegard }), courtHint(KIN.reportYou), `stress ${sgn(KIN.reportStress)}`),
        effect: (s, c) => fx.join(`You give the centurion his name and turn your back on the ${riverOf(s, c) ? 'water' : 'lines'}. Your mother's people will hear of it`, camp(s, { regard: KIN.reportRegard }), court(s, c, KIN.reportYou), fx.stress(s, KIN.reportStress)) },
    ],
  },
  limes_market: {
    id: 'limes_market', image: '⚖',
    title: () => 'Market Day',
    valid: (s, c) => live(s, c) && atPeace(s, pid(c)),
    text: (s, c) => marketText(s, c),
    options: [
      { label: 'Go into partnership with him.',
        blocked: (s) => noStake(s, MARKET.stake),
        hint: () => fx.join(`Stake ${den(MARKET.stake)}: ${pct(MARKET.ok)} the load sells well (+${den(MARKET.gain)})`, `${pct(1 - MARKET.ok)} it is lost on the road (−${den(MARKET.stake)})`),
        effect: (s, c) => {
          if (fx.roll(s, MARKET.ok)) return fx.join(`The wine goes over and the trader comes back with his goods and your share, counted out on a cloak. ${cap1(people(c))} keep a bargain`, fx.money(s, MARKET.gain));
          return fx.join('The load never comes back: the trader swears it was taken on the road, and perhaps it was', fx.money(s, -MARKET.stake));
        } },
      { label: 'Watch the strangers for a spy.',
        hidden: (s) => !serving(s),
        blocked: (s) => (serving(s) ? null : 'You are no longer under arms.'),
        hint: (s) => fx.join(`${pct(MARKET.spyOk)}: you find a man counting the fort's towers (${campHint(s, { renown: MARKET.spyRenown, regard: MARKET.spyRegard })})`, `${pct(1 - MARKET.spyOk)}: a long day for nothing (stress ${sgn(MARKET.spyStress)})`),
        effect: (s) => {
          if (fx.roll(s, MARKET.spyOk)) return fx.join('One of the traders buys nothing and looks at everything, and he cannot say whose man he is. The centurion takes him away', camp(s, { renown: MARKET.spyRenown, regard: MARKET.spyRegard }));
          return fx.join('You watch every face until the market closes, and every man is what he says he is', fx.stress(s, MARKET.spyStress));
        } },
      { label: 'Buy them a drink and hear the news.',
        blocked: (s) => noStake(s, MARKET.drink),
        hint: () => fx.join(`−${den(MARKET.drink)}`, courtHint(MARKET.drinkYou)),
        effect: (s, c) => fx.join(`You buy the wine, and they tell you who is feuding with whom ${across(s, c)}, and what ${theirLord(s, c)} said at the last feast. They will remember the ${serving(s) ? 'soldier' : 'veteran'} who stood them a drink`, fx.money(s, -MARKET.drink), court(s, c, MARKET.drinkYou)) },
    ],
  },
  limes_deserter: {
    id: 'limes_deserter', image: '🏃',
    title: () => 'The Man Who Knows the Paths',
    valid: (s, c) => live(s, c) && serving(s) && warFoe(s, String(c.prov))?.power === pid(c),
    text: (s, c) => deserterText(s, c),
    options: [
      { label: 'Trust him, and follow where he leads.',
        hint: (s) => fx.join(`${pct(DESERTER.ok)}: the path brings you out above the enemy (${campHint(s, { renown: DESERTER.winRenown, regard: DESERTER.winRegard })})`, `${pct(1 - DESERTER.ok)}: it ends in an ambush (health −${DESERTER.hurt}, never below 15; ${campHint(s, { regard: DESERTER.lostRegard })})`),
        effect: (s) => {
          if (fx.roll(s, DESERTER.ok)) return fx.join('He keeps his word. The path brings your cohort out above the enemy\'s camp at dawn, and the day is short and Rome\'s', camp(s, { renown: DESERTER.winRenown, regard: DESERTER.winRegard }));
          return fx.join('The path ends in a ravine with the enemy waiting on both sides of it. You cut your way out, and the guide is not seen again', hurt(s, DESERTER.hurt), camp(s, { regard: DESERTER.lostRegard }));
        } },
      { label: 'Take him to the general\'s tent.',
        hint: (s) => campHint(s, { regard: DESERTER.legateRegard }),
        effect: (s) => fx.join('The general\'s staff question him through the night. What he knows goes into their plans, and your name goes with it', camp(s, { regard: DESERTER.legateRegard })) },
      { label: 'Send him back the way he came.',
        hint: () => 'Nothing changes',
        effect: () => 'He goes back into the dark, and whatever he knew goes with him.' },
    ],
  },
  limes_tablets: {
    id: 'limes_tablets', image: '📜',
    title: () => 'Letters at Vindolanda',
    valid: (s, c) => live(s, c) && !!tabletsOf(s, String(c.prov)),
    text: (s) => tabletsText(s),
    options: [
      { label: 'Write home for money.',
        hint: () => fx.join(`${pct(TABLETS.homeOk)}: your family sends +${den(TABLETS.home)}`, `${pct(1 - TABLETS.homeOk)}: no answer before the roads close (stress ${sgn(TABLETS.homeStress)})`),
        effect: (s) => {
          if (fx.roll(s, TABLETS.homeOk)) return fx.join('Your answer comes with the next carrier, a little purse sewn into a cloth', fx.money(s, TABLETS.home));
          return fx.join('No answer comes before the winter shuts the roads', fx.stress(s, TABLETS.homeStress));
        } },
      { label: 'Share the parcel with your messmates.',
        hint: (s) => fx.join(campHint(s, { bond: TABLETS.shareBond }), `stress ${sgn(TABLETS.shareStress)}`),
        effect: (s) => fx.join('Dry socks on the northern frontier are worth more than silver, and your messmates will not forget it', camp(s, { bond: TABLETS.shareBond }), fx.stress(s, TABLETS.shareStress)) },
      { label: 'Offer to copy reports for the prefect\'s clerks.',
        blocked: (s) => (stat(player(s), 'learning') < TABLETS.copyLearning ? `You cannot write a fair hand (Learning ${TABLETS.copyLearning}).` : null),
        hint: (s) => fx.join(campHint(s, { regard: TABLETS.copyRegard }), `stress ${sgn(TABLETS.copyStress)}`),
        effect: (s) => fx.join('You spend your evenings over the leaves of wood, copying strength reports by lamplight. The prefect learns your name', camp(s, { regard: TABLETS.copyRegard }), fx.stress(s, TABLETS.copyStress)) },
    ],
  },
  limes_noble: {
    id: 'limes_noble', image: '🐎',
    title: () => 'A Chief\'s Son in the Cohort',
    valid: (s, c) => live(s, c) && noblePowers(s, String(c.prov)).includes(pid(c)),
    text: (s, c) => nobleText(s, c),
    options: [
      { label: 'Make a friend of him.',
        hint: () => fx.join(courtHint(NOBLE.friendYou, NOBLE.friendAtt), `in ${NOBLE.years} years you will hear how he stands with Rome`),
        effect: (s, c) => { followUp(s, c, 'friend'); return fx.join(`You share your fire and your stories, and teach him the songs the legion marches to. When ${String(c.name)} goes home, he says, his people will know that Romans keep faith`, court(s, c, NOBLE.friendYou, NOBLE.friendAtt)); } },
      { label: 'Keep your distance from him.',
        hint: () => `Nothing now; a ${pct(NOBLE_TURN.cool)} chance that in ${NOBLE.years} years he leads his people's war-bands against Rome (their attitude to Rome ${sgn(NOBLE.turnAtt)} then)`,
        effect: (s, c) => { followUp(s, c, 'cool'); return `You answer his questions shortly, and he finds another fire. ${String(c.name)} is no concern of yours.`; } },
      { label: 'Laugh with the tent at the barbarian in a Roman cloak.',
        hint: (s) => fx.join(campHint(s, { bond: NOBLE.scornBond }), courtHint(NOBLE.scornYou), `and a ${pct(NOBLE_TURN.scorn)} chance that in ${NOBLE.years} years he leads his people's war-bands against Rome (their attitude to Rome ${sgn(NOBLE.turnAtt)} then)`),
        effect: (s, c) => { followUp(s, c, 'scorn'); return fx.join(`The tent laughs at his accent and his questions, and you laugh loudest. ${String(c.name)} says nothing, and remembers`, camp(s, { bond: NOBLE.scornBond }), court(s, c, NOBLE.scornYou)); } },
    ],
  },
  limes_raid: {
    id: 'limes_raid', image: '🐂',
    title: () => 'Raiders',
    valid: (s, c) => live(s, c) && !warIn(s, String(c.prov)) && atPeace(s, pid(c)),
    text: (s, c) => raidText(s, c),
    options: [
      { label: 'Ride after them.',
        hint: (s) => fx.join(`Martial check (${pct(raidOdds(s))}): you catch them at the ford with the cattle (${serving(s) ? campHint(s, { renown: RAID.winRenown, regard: RAID.winRegard }) : `clients +${RAID.winClients}`})`, `or they turn on you (health −${RAID.hurt}, never below 15${serving(s) ? `; ${campHint(s, { regard: RAID.lostRegard })}` : ''})`),
        effect: (s, c) => {
          if (fx.roll(s, raidOdds(s))) {
            log(s, `Raiders of ${people(c)} are caught at a ford in ${provinceNameIn(String(c.prov), s.year)} and the cattle driven home.`, 'world');
            return fx.join('You catch them at the ford with the cattle still lowing, and drive the herd home with three of the young men roped behind it', serving(s) ? camp(s, { renown: RAID.winRenown, regard: RAID.winRegard }) : fx.clients(s, RAID.winClients));
          }
          return fx.join('They let you come close, then turn and fight among the trees, and are gone with the cattle', hurt(s, RAID.hurt), serving(s) ? camp(s, { regard: RAID.lostRegard }) : '');
        } },
      { label: 'Hold your post and send for the horsemen.',
        hint: (s) => (serving(s) ? campHint(s, { regard: RAID.holdRegard }) : `−${den(RAID.loss)}: two of your cows go with them`),
        effect: (s) => (serving(s)
          ? fx.join('You keep the gate and send riders for the cavalry. The herd is lost, but the fort is not, and the centurion says you did right', camp(s, { regard: RAID.holdRegard }))
          : fx.join('You bar the door and send your son to the fort. The horsemen come at noon, too late for your two cows', fx.money(s, -RAID.loss))) },
    ],
  },
};
Object.assign(EVENTS, EV);

/** Remember the chief's son for his follow-up, five years on. */
function followUp(s: GameState, c: Ctx, path: keyof typeof NOBLE_TURN): void {
  s.sflags.limesNoble = `${pid(c)}|${String(c.name)}|${path}`;
  s.sflags.limesNobleWho = s.playerId;
  s.flags.limesNobleDue = s.year + NOBLE.years;
}
