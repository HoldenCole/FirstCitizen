// The small words of the chance events of the camp, the poor man's street, the road, the palace, boyhood and the ages
// (R727), beside those of types.ts: the effects by short names, who may meet what, the names of small men, and what a
// day leaves behind him: a man in the list of acquaintances, a slave in the house, a dog, a wound, a name with the men.
import { fx, inRome, sum, yrs, type Ctx } from './types';
import { meet as meetHim, type AcqKind } from '../../engine/acquaintances';
import { isCaptive } from '../../engine/captiveState';
import { friendsOf, guardianOf, isWard } from '../../engine/childState';
import { confined, inExileCamp } from '../../engine/exsiliumState';
import { hasAtrium, houseKind } from '../../engine/house';
import { household, namesTaken } from '../../engine/householdState';
import { isFreedman } from '../../engine/libertusState';
import { placeOf, type PlaceKind } from '../../engine/place';
import { provState } from '../../engine/provstate';
import { isChristian, rel } from '../../engine/religionState';
import { ritesBanned } from '../../engine/riteLaw';
import { clamp } from '../../engine/rng';
import { comradeMid, makeComrade, nickOf } from '../../engine/soldierState';
import { birthOf } from '../../engine/station';
import type { GameState, ServantRole } from '../../engine/types';
import { addOpinion, adjustWorld, newId, player, sgn } from '../../engine/util';
import { onThrone } from '../../engine/whoNow';

type S = GameState;
type C = Ctx;

// ——— the effects, by short names ———
export const J = fx.join;
export const coin = fx.money, pop = fx.popularity, dig = fx.dignitas, inf = fx.influence, nerves = fx.stress, body = fx.health, folk = fx.clients, skill = fx.improve, gains = fx.addTrait;
/** a sum in keeping with his fortune, paid or taken */
export const pay = (s: S, c: C, base: number): string => fx.money(s, Math.sign(base) * sum(c, Math.abs(base)));
/** the same, as the price of an answer */
export const price = (base: number) => (_s: S, c: C): number => sum(c, base);

// ——— who he is ———
const hale = (s: S): boolean => !isCaptive(s) && !!player(s)?.alive;
/** A grown man at large in Rome or in his own town, on nobody's orders. */
export const atHome = (s: S): boolean => hale(s) && s.player.inRome && !player(s).exiled && !isWard(s) && !onThrone(s) && !s.player.soldier && !s.player.command && !s.player.staffPost && yrs(s) >= 16;
export const ranks = (s: S): boolean => hale(s) && !!s.player.soldier && !player(s).exiled;
/** Under a centurion. */
export const low = (s: S): boolean => ranks(s) && s.player.soldier!.rank < 3;
/** A tribune or a legate on a governor's staff. */
export const staff = (s: S): boolean => hale(s) && !!s.player.staffPost && s.player.staffPost.role !== 'quaestor';
export const general = (s: S): boolean => governs(s) && s.player.command!.legions > 0;
/** A governor, with soldiers or (from Gallienus' day on) without them (R835). */
const governs = (s: S): boolean => hale(s) && !!s.player.command && !player(s).exiled;
/** There is a war where he stands: no dead lie in the field in a year of peace. */
export const atWar = (s: S): boolean => { const at = s.player.command?.province ?? s.player.soldier?.province ?? s.player.staffPost?.province; return s.world.wars.some((w) => w.province === at); };
/** With soldiers under him. */
export const officer = (s: S): boolean => staff(s) || general(s) || (ranks(s) && s.player.soldier!.rank >= 3);
/** He governs a province: not Italy, and not a rebel on the march. */
export const governor = (s: S): boolean => governs(s) && s.player.command!.province !== 'italia';
/** One room up the stair of a Roman tenement. */
export const poor = (s: S): boolean => atHome(s) && inRome(s) && houseKind(s) === 'tenement' && !player(s).senator;
export const freed = (s: S): boolean => atHome(s) && inRome(s) && isFreedman(s);
/** Born an ally of Rome or a provincial. */
export const stranger = (s: S): boolean => atHome(s) && ['ally', 'provincial'].includes(birthOf(s));
export const exile = (s: S): boolean => hale(s) && !!player(s).exiled && !isWard(s) && !inExileCamp(s) && !s.sflags.refugeCourt;
export const at = (s: S, ...k: PlaceKind[]): boolean => hale(s) && !isWard(s) && k.includes(placeOf(s).kind);
/** Sent to a place by the sea, or gone to one. */
export const shore = (s: S): boolean => exile(s) && (confined(s) || ['massilia', 'rhodes', 'smyrna', 'athens', 'mytilene', 'thessalonica'].includes(s.sflags.exsAt ?? ''));
export const student = (s: S): boolean => at(s, 'school');
/** On a journey of his own, or in another man's train. */
export const traveller = (s: S): boolean => at(s, 'season', 'embassy', 'wedding', 'road');
/** On the throne, a grown man, and in Rome. */
export const palace = (s: S): boolean => hale(s) && onThrone(s) && !isWard(s) && s.year >= -27 && s.player.inRome && !player(s).exiled;
export const boy = (from: number, to = 15) => (s: S): boolean => hale(s) && isWard(s) && !onThrone(s) && s.player.inRome && yrs(s) >= from && yrs(s) <= to;
/** A man with a house of his own, porter and hall. */
export const hall = (s: S): boolean => atHome(s) && hasAtrium(s);
/** The old gods are his, and the law lets him serve them. */
export const oldGods = (s: S): boolean => !isChristian(s) && !ritesBanned(s);
export { isChristian };

// ——— names: the same man all through a life, without dice ———
const hash = (t: string): number => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h ^ (h >>> 15)) >>> 0; };
/** One of a list, settled by the life and the key. */
export const always = <T,>(s: S, k: string, l: readonly T[]): T => l[hash(`${s.seed}|${s.playerId}|${k}`) % l.length];
const PRAE = ['Gaius', 'Lucius', 'Marcus', 'Publius', 'Quintus', 'Titus', 'Sextus', 'Aulus'];
const NOMEN = ['Vibidius', 'Tossius', 'Nerfinius', 'Mevius', 'Turpilius', 'Satrius', 'Orbius', 'Paccius', 'Rullius', 'Tampius', 'Caesellius', 'Bruttius'];
const LATE = ['Ursus', 'Januarius', 'Florentius', 'Marcellus', 'Paulinus', 'Sabinus', 'Severinus', 'Leontius', 'Gaudentius', 'Victorinus'];
const GREEK = ['Stephanus', 'Nicias', 'Zosimus', 'Hermogenes', 'Trophimus', 'Callistus', 'Euphemus', 'Moschus', 'Onesimus', 'Theron'];
const late = (s: S): boolean => player(s).birthYear >= 220;
/** A free man of the people. */
export const vir = (s: S, k: string): string => (late(s) ? always(s, k, LATE) : `${always(s, `${k}p`, PRAE)} ${always(s, k, NOMEN)}`);
/** A woman of the people. */
export const femina = (s: S, k: string): string => always(s, k, late(s) ? ['Marcella', 'Sabina', 'Florentia', 'Ursa', 'Paulina', 'Proba'] : ['Vibidia', 'Tossia', 'Nerfinia', 'Mevia', 'Satria', 'Rullia', 'Paccia', 'Bruttia']);
/** A slave, a freedman or a Greek. */
export const servus = (s: S, k: string): string => always(s, k, GREEK);
/** A man of his tent; and none if it is empty. */
export const mate = (s: S): { mate: string } | undefined => { const l = s.player.soldier?.comrades ?? []; return l.length ? { mate: l[s.stats.monthsPlayed % l.length] } : undefined; };
/** The name the tent calls him: "Sparrow"; and his name in full, set in a sentence. */
export const nick = (c: C): string => nickOf(String(c.mate ?? 'Sparrow'));
/** the same, at the head of a sentence: "The Greek" */
export const Nick = (c: C): string => { const n = nick(c); return n[0].toUpperCase() + n.slice(1); };
export const full = (c: C): string => comradeMid(String(c.mate ?? 'Sparrow'));

// ——— what is left behind ———
/** "Pietas +4"; and nothing, if nothing has moved. */
const moved = (what: string, d: number): string => (d ? `${what} ${sgn(d)}` : '');
/** A small man kept by name: he comes to the door some years later (engine/acquaintances.ts). `how`: "the man you ..." */
export const meet = (s: S, kind: AcqKind, how: string, owed: number, name: string): string => { meetHim(s, kind, how, owed, name.replace(/, called .*/, '')); return ''; };
/** Someone skilled comes into the house, if there is room and nobody has his name. */
export const roomFor = (s: S, role: ServantRole): boolean => household(s).length < 8 && !household(s).some((x) => x.role === role);
export const joins = (s: S, role: ServantRole, name: string, skill: number, loyalty: number, freedman = false): string => {
  const n = namesTaken(s).has(name) ? GREEK.find((x) => !namesTaken(s).has(x)) ?? name : name;
  (s.player.household ??= []).push({ id: newId(s, 'sv'), name: n, role, skill, loyalty, freed: freedman, since: s.stats.monthsPlayed });
  return '';
};
/** He has a slave or a freedman of his own at home. */
export const slaves = (s: S): boolean => household(s).length > 0;
export const loyalHouse = (s: S, d: number): string => { const l = household(s); for (const x of l) x.loyalty = clamp(x.loyalty + d, 0, 100); return l.length ? `Household loyalty ${sgn(d)}` : ''; };
/** A dog of his own (engine/canis.ts): she lives and grows old with him. */
export const dogless = (s: S): boolean => !s.sflags.dogName;
export const dog = (s: S, name: string): string => { s.sflags.dogName = name; s.flags.dogBorn = s.stats.monthsPlayed - 12; s.flags.dogLife = 11; delete s.flags.dogThief; return ''; };
/** A wound: health, and in the ranks one more to his record; the third leaves its scar. */
export const wound = (s: S, d: number): string => {
  const sol = s.player.soldier;
  if (sol) sol.wounds++;
  return J(body(s, -Math.min(d, Math.max(1, Math.round(player(s).health) - 8))), sol && sol.wounds >= 3 ? gains(s, 'scarred') : '');
};
export const renown = (s: S, d: number): string => { const x = s.player.soldier; if (!x) return dig(s, Math.sign(d)); const b = x.renown; x.renown = Math.max(0, b + d); return moved('Renown', x.renown - b); };
export const regard = (s: S, d: number): string => { const x = s.player.soldier; if (!x) return dig(s, Math.sign(d)); const b = x.regard; x.regard = clamp(b + d, 0, 100); return moved('Officers', Math.round(x.regard - b)); };
export const tent = (s: S, d: number): string => { const x = s.player.soldier; if (!x) return nerves(s, -Math.sign(d)); const b = x.bond; x.bond = clamp(b + d, 0, 100); return moved('Tentmates', Math.round(x.bond - b)); };
/** He is gone from the tent, and a new man has his place. */
export const loseMate = (s: S, c: C): string => { const x = s.player.soldier, i = x?.comrades.indexOf(String(c.mate)) ?? -1; if (x && i >= 0) { x.comrades.splice(i, 1); x.comrades.push(makeComrade(s)); } return ''; };
/** The soldiers' loyalty to their general; for a staff officer it is his name that gains. */
export const men = (s: S, d: number): string => { const x = s.player.command; if (!x) return dig(s, Math.sign(d) * Math.max(1, Math.round(Math.abs(d) / 3))); const b = x.loyalty; x.loyalty = clamp(b + d, 0, 100); return moved('Soldiers\' loyalty', Math.round(x.loyalty - b)); };
const prov = (s: S): string | undefined => s.player.command?.province;
export const provincials = (s: S, d: number): string => { const p = prov(s); if (!p) return ''; const x = provState(s, p), b = x.rep; x.rep = clamp(b + d, -100, 100); return moved('Provincials', Math.round(x.rep - b)); };
export const unrest = (s: S, d: number): string => { const p = prov(s); if (!p) return ''; const x = provState(s, p), b = x.unrest; x.unrest = clamp(b + d, 0, 100); return moved('Unrest', Math.round(x.unrest - b)); };
/** What could be charged against him when he comes home. */
export const extortion = (s: S, d: number): string => { const b = s.player.repetundaeRisk; s.player.repetundaeRisk = Math.max(0, b + d); return moved('Extortion exposure', Math.round(s.player.repetundaeRisk - b)); };
export const bribery = (s: S, d: number): string => { const b = s.player.bribeRisk; s.player.bribeRisk = Math.max(0, b + d); return moved('Bribery exposure', Math.round(s.player.bribeRisk - b)); };
export const pietas = (s: S, d: number): string => { const r = rel(s), b = r.pietas; r.pietas = clamp(b + d, 0, 100); return moved('Pietas', Math.round(r.pietas - b)); };
const WORLD = { stability: 'Stability', plebUnrest: 'Unrest in Rome', corruption: 'Corruption', militaryStrength: 'The legions' } as const;
export const state = (s: S, k: keyof typeof WORLD, d: number): string => { const b = s.world[k]; adjustWorld(s, k, d); return moved(WORLD[k], Math.round(s.world[k] - b)); };
/** What his guardian, or a friend of his boyhood, thinks of him. */
const feels = (p: ReturnType<typeof guardianOf>, d: number, whose: string): string => { if (!p?.alive) return ''; const b = p.opinion; addOpinion(p, d, 'What you did as a boy'); return moved(whose, Math.round(p.opinion - b)); };
export const guardian = (s: S, d: number): string => feels(guardianOf(s), d, 'Guardian');
export const pal = (s: S, d: number): string => feels(friendsOf(s)[0], d, friendsOf(s)[0]?.praenomen ?? 'Your friend');
/** The whole Senate, of its emperor: the men of the great houses who are not his own. */
export const senate = (s: S, d: number): string => { for (const p of Object.values(s.people)) if (p.alive && p.senator && p.id !== s.playerId && p.familyId !== s.playerFamilyId) addOpinion(p, d, 'What is told of you'); return moved('Senators', d); };
