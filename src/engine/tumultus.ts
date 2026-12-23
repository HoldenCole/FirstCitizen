// Local trouble under the emperors (Round 500, consultant review 37, L1 and proposal 2). From 27 BC the wars on the map
// come from the record of attested wars (data/limesRecord.ts, engine/military.ts); a province no longer rolls a war of
// its own. What it rolls instead is a local incident, played in a scene or two by the man on the spot: the governor, an
// officer posted there, or a soldier serving there. An incident is never a war: it goes on no map, it is fought by no
// legion, and nothing that answers wars (the veterans' return, the hostages, the neighbours' courts, the river posts)
// hears of it. It names its village, its road and its culprit.
// - brigands on a road (tumultus_latrones, then tumultus_index for the informer): Augustus put posts of soldiers where
//   brigands were thickest (Suetonius, Augustus 32.1), and Tiberius more (Tiberius 37.1); Strabo saw the brigand chief
//   Selurus, "son of Etna", who had overrun the country round Etna, given to the beasts in the Forum (6.2.6); Apuleius'
//   robbers keep their plunder in a cave in the hills (Metamorphoses 4.6); a governor's mandate told him to clear his
//   province of brigands, and to hunt down those who harboured them (Digest 1.18.13 pr.); the robbers' victims were
//   remembered on their tombs as "killed by brigands" (interfectus a latronibus, ILS 8505–8509).
// - a town riot (tumultus_seditio): the bread riot at Aspendus, where the crowd would have burned the magistrate alive
//   because the rich were hoarding grain for export (Philostratus, Life of Apollonius 1.15); the riot at Pompeii's games
//   of AD 59 (Tacitus, Annals 14.17); the townsmen of Prusa who meant to burn Dio's house over the price of grain (Dio
//   Chrysostom, Oration 46); Pliny's quarrels over aqueducts left unfinished (Pliny, Letters 10.37).
// - a mutinous cohort (tumultus_milites): the mutinies of AD 14, when the soldier Percennius told the Pannonian legions
//   that ten asses a day was what their body and soul were worth (Tacitus, Annals 1.16–17); pay was raised by a third
//   under Domitian (Suetonius, Domitian 7.3), so the grievance after him is pay that does not come.
// - a raid on the villages from the hills (tumultus_incursio), in the provinces with hill peoples inside them: the Balari
//   and the mountain peoples of Sardinia, who did not sow but plundered the farms of the plain (Strabo 5.2.7), the
//   Isaurians of the Taurus behind Cilicia (Strabo 12.6.2; Ammianus 14.2), the Bessi of the Haemus behind Macedonia,
//   "called brigands even by the brigands" (Strabo 7.5.12).
// The roads, villages, towns and forts are each province's own (data/world.ts), the culprits' names are names of their
// peoples (inscriptions; Livy; Tacitus). Odds: the province's old odds of a war (data/world.ts warRisk, lower as Rome's
// armies are stronger, times the Frontiers dial) over a floor for the brigands and riots every province had. State:
// flags.tumultusAt (stats.monthsPlayed of the last incident), flags.tumultusDue (the month one fell due, while it waits
// for a quiet month), sflags.tumultusLast (the last kind, to vary them).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { obeysRome, lateWest } from './galliae';
import { PROVINCES, isRomanIn, provinceNameIn } from '../data/world';
import { onLocalRoll, underEmperors } from './military';
import { provState } from './provstate';
import { ruleScale } from './rules';
import { chance, clamp, pick, randInt, weightedPick } from './rng';
import { log, player, sgn } from './util';
import { taxFarmers } from './factionNames';
import * as fx from './effects';

type Ctx = Record<string, string | number>;

export const TUMULTUS_KINDS = ['latrones', 'seditio', 'milites', 'incursio'] as const;
export type TumultusKind = (typeof TUMULTUS_KINDS)[number];
export type Spot = 'gov' | 'officer' | 'soldier';
/** Months between two incidents for one man, and the months an incident waits for a quiet month before it passes. */
export const TUMULTUS_GAP = 12;
export const TUMULTUS_WAIT = 6;
/** The yearly odds: a floor every province had, then its old odds of a war, at most this much. */
export const TUMULTUS_FLOOR = 0.12;
export const TUMULTUS_MAX = 0.6;
/** Each answer's numbers: the reward the informer asks, the pay owed a month, the hill chiefs' price. */
export const T = {
  huntDc: 9, gov: { rep: 5, unrest: -6, dignitas: 3, failStress: 4, failUnrest: 3 }, officer: { dignitas: 4, hurt: 10 }, soldier: { renown: 5, regard: 3, hurt: 10, lost: -2 },
  reward: { gov: 1000, officer: 300 }, nightDc: 9, night: { rep: 6, unrest: -5, dignitas: 5, hurt: 10, stress: 5 }, day: 0.5, dayRep: 3, dayUnrest: -3, refuse: 3,
  riotDc: 8, speakDc: 10, riot: { unrest: -8, rep: -4, failUnrest: 4, failRep: -10, failDignitas: -4 }, speak: { unrest: -10, rep: 8, dignitas: 3, hurt: 8, failUnrest: 5, failRep: -3 },
  lineDc: 7, line: { renown: 3, regard: 3, hurt: 8, lost: -1 }, boy: { bond: 4, regard: -2 },
  payMonth: { gov: 5000, officer: 1000 }, pay: { loyalty: 6, dignitas: 2 }, arrestDc: 10, arrest: { loyalty: 3, dignitas: 3, failLoyalty: -8, failStress: 6 },
  flog: { dignitas: 3, failDignitas: -3, failStress: 6 }, cheer: { bond: 5, regard: -4 }, tell: { regard: 5, bond: -8 },
  chaseDc: 10, chase: { rep: 6, unrest: -5, dignitas: 4, failLoyalty: -4, failStress: 5 }, chiefs: 5000, chiefsUnrest: -3, guard: { dignitas: 1 }, rebuild: { bond: 4 },
} as const;

// ————— the places —————
interface Local {
  /** a road of the province, "the road from A to B" */
  road: string;
  /** villages and small towns along it */
  villages: string[];
  /** the town where trouble comes to a head, and the governor's seat for a petitioner */
  city: string;
  /** the camp of its soldiers, where it had any */
  fort?: string;
  /** the hill people inside the province, where it had one */
  hills?: string;
  /** the names its brigands bear */
  names: string[];
}
const GREEK = ['Diodotus', 'Hermogenes', 'Lysimachus', 'Nicanor', 'Philostratus', 'Zenodotus', 'Artemon', 'Hierax', 'Theophilus', 'Dionysodorus', 'Menecles', 'Aristocles', 'Eutychus', 'Callistratus'];
const LATIN = ['Sextus Aufidius', 'Gaius Vibius', 'Quintus Annius', 'Lucius Pompullius', 'Marcus Herennius', 'Titus Sabidius', 'Gnaeus Otacilius', 'Aulus Caecina', 'Publius Vettius', 'Decimus Laelius', 'Lucius Statilius', 'Gaius Fundanius', 'Marcus Varenus', 'Quintus Axius'];
/** A province's roads, villages, towns, forts, hill people and names, in the year (the forts and roads that came later).
 *  The villages are stations on the road it names, in its order, from the itineraries (Itinerarium Antonini; the
 *  Bordeaux pilgrim for Cilicia; the Coptos–Berenice stations of the ostraca), so that brigands near Osca are not on the
 *  coast road (R524, consultant review 38 L11); each province's names are its own people's, enough that none comes
 *  twice in a life (freshCulprit). */
export function localOf(prov: string, year: number): Local | undefined {
  switch (prov) {
    case 'sicilia': return { road: 'the road from Catina to Enna', villages: ['Aetna', 'Centuripae', 'Agyrium', 'Assorus'], city: 'Syracuse', names: ['Philemon', 'Sosias', 'Damas', 'Nicon', 'Zopyrus', 'Heracleon', 'Theogenes', 'Ariston', 'Menophilus'] };
    case 'sardinia': return { road: 'the road from Karales to Turris Libisonis', villages: ['Biora', 'Valentia', 'Uselis', 'Molaria'], city: 'Karales', fort: 'the cohort\'s camp at Luguido', hills: 'The Balari of the mountains', names: ['Mago', 'Himilco', 'Bodmilcar', 'Arisus', 'Abdeshmun', 'Baliton', 'Muttumbal', 'Gerashtart'] };
    case 'cilicia': return { road: 'the coast road from Tarsus to Corycus', villages: ['Zephyrium', 'Pompeiopolis', 'Sebaste', 'Corycus'], city: 'Tarsus', hills: 'Isaurian hillmen from the Taurus', names: ['Trokondas', 'Kidramuas', 'Moas', 'Rhondbemis', 'Tarkuaris', 'Mamas', 'Nannas', 'Ketes'] };
    case 'asia': return { road: 'the road from Ephesus up the Maeander to Laodicea', villages: ['Magnesia on the Maeander', 'Tralles', 'Nysa', 'Antiochia on the Maeander'], city: 'Ephesus', names: ['Hermias', 'Glaucus', 'Apollonius', 'Diophantus', 'Papias', 'Hierocles', 'Moschion', 'Menophantus'] };
    case 'hispania_citerior': return { road: 'the coast road from Tarraco to Valentia', villages: ['Oleastrum', 'Dertosa', 'Intibili', 'Saguntum'], city: 'Tarraco', fort: year >= 74 ? 'the camp of the Seventh Legion at Legio' : 'the legions\' camp in the Asturian hills', names: ['Ambatus', 'Tancinus', 'Reburrus', 'Boutius', 'Pintamus', 'Arquius', 'Medugenus', 'Turaius', 'Celtius'] };
    case 'hispania_ulterior': return { road: 'the road from Gades to Corduba', villages: ['Hasta Regia', 'Orippo', 'Carmo', 'Astigi'], city: 'Corduba', names: ['Urchail', 'Himilco', 'Caturo', 'Bodilcos', 'Abdmelqart', 'Tongius', 'Turaius', 'Sicinius'] };
    case 'gallia_transalpina': return { road: 'the road from Lugdunum north to the Rhine', villages: ['Matisco', 'Cabillonum', 'Andemantunnum', 'Divodurum'], city: 'Lugdunum', fort: year >= -12 ? 'the legion\'s camp at Mogontiacum' : 'the legion\'s camp on the Rhine', names: ['Cintugnatus', 'Togirix', 'Cobnertus', 'Atepomarus', 'Senovir', 'Divixtus', 'Litugenus', 'Smertullus', 'Matugenus'] };
    case 'gallia_cisalpina': return { road: 'the road from Verona up the Adige to the Alpine passes', villages: ['Ad Palatium', 'Tridentum', 'Endidae', 'Pons Drusi'], city: 'Verona', names: ['Masuco', 'Esdragassus', 'Clutamus', 'Quartio', 'Esunertus', 'Rextugenus', 'Matucenus', 'Tritanus'] };
    case 'macedonia': return { road: 'the Via Egnatia', villages: ['Heraclea Lyncestis', 'Edessa', 'Pella', 'Amphipolis'], city: 'Thessalonica', hills: 'The Bessi from the Haemus', names: ['Dizalas', 'Mucapor', 'Bithus', 'Tarsas', 'Daizus', 'Mucasius', 'Auluzanus', 'Eptacenthus'] };
    case 'africa': return { road: 'the road from Carthage to Theveste', villages: ['Membressa', 'Thignica', 'Musti', 'Ammaedara'], city: 'Carthage', fort: 'the camp of the Third Legion', names: ['Nampamo', 'Iasucthan', 'Miggin', 'Namgedde', 'Iddibal', 'Masul', 'Bariga', 'Gudul'] };
    case 'syria': return { road: 'the road from Antioch up the Orontes to Emesa', villages: ['Apamea', 'Larissa', 'Epiphania', 'Arethusa'], city: 'Antioch', fort: 'the legion\'s camp at Zeugma', names: ['Malchus', 'Iarhai', 'Moqimu', 'Barates', 'Haddudan', 'Shalman', 'Taimarsu', 'Barnaba'] };
    case 'aegyptus': return { road: 'the desert road from Coptos to Berenice', villages: ['Phoenicon', 'Didymoi', 'Aphrodito', 'Compasi'], city: 'Alexandria', fort: 'the legions\' camp at Nicopolis', names: ['Petosiris', 'Onnophris', 'Pakebkis', 'Horion', 'Psenamounis', 'Harpocration', 'Tithoes', 'Paniscus'] };
    case 'pannonia': return { road: 'the road from Carnuntum south by Savaria to Poetovio', villages: ['Scarbantia', 'Savaria', 'Salla', 'Halicanum'], city: 'Carnuntum', fort: 'the legion\'s camp at Carnuntum', names: ['Liccaius', 'Dasas', 'Scenobarbus', 'Iantumarus', 'Busturo', 'Andes', 'Breucus', 'Teutomus'] };
    case 'moesia': return { road: 'the river road from Viminacium down to Novae', villages: ['Taliata', 'Egeta', 'Ratiaria', 'Oescus'], city: 'Viminacium', fort: year >= 45 ? 'the legion\'s camp at Novae' : 'the legion\'s camp at Oescus', names: ['Mucatralis', 'Dolens', 'Aulupor', 'Zipas', 'Brasus', 'Dizzas', 'Eptapor', 'Sudius'] };
    case 'dacia': return { road: 'the road from Apulum to Porolissum', villages: ['Brucla', 'Potaissa', 'Napoca', 'Optatiana'], city: 'Apulum', fort: 'the legion\'s camp at Apulum', names: ['Dotus', 'Mucapuis', 'Dida', 'Buricus', 'Natoporus', 'Thiaper', 'Sinna', 'Bricena'] };
    case 'britannia': return year >= 85
      ? { road: 'the road north from Eboracum', villages: ['Isurium', 'Cataractonium', 'Coria', 'Vindolanda'], city: 'Eboracum', fort: 'the fort at Vindolanda', names: ['Catuarus', 'Vepogenus', 'Tagomas', 'Senicianus', 'Bodvogenus', 'Cunovindus', 'Brigomaglos', 'Senovara'] }
      : { road: 'the road from Londinium to Camulodunum', villages: ['Durolitum', 'Caesaromagus', 'Canonium'], city: 'Londinium', fort: year >= 49 ? 'the legion\'s camp at Glevum' : 'the legion\'s camp at Camulodunum', names: ['Catuarus', 'Vepogenus', 'Tagomas', 'Senicianus', 'Bodvogenus', 'Cunovindus', 'Brigomaglos', 'Senovara'] };
    default: return undefined;
  }
}
/** A culprit's name, met once in a life (R524): the names this head of the house has met are kept in sflags.tumNames
 *  ("<player id>|name,name"), and a pool that has run dry starts again. */
export function freshCulprit(s: GameState, pool: string[]): string {
  const [who, list] = (s.sflags.tumNames ?? '').split('|');
  const used = who === s.playerId && list ? list.split(',') : [];
  const free = pool.filter((n) => !used.includes(n));
  const n = pick(s, free.length ? free : pool);
  s.sflags.tumNames = `${s.playerId}|${[...used.filter((u) => u !== n), n].slice(-40).join(',')}`;
  return n;
}
const townsmen = (prov: string): string[] => (['asia', 'macedonia', 'syria', 'aegyptus', 'cilicia', 'sicilia'].includes(prov) ? GREEK : LATIN);

// ————— who is on the spot, and the odds —————
/** The man on the spot and his province: the governor (or the prefect of Egypt), an officer on a governor's staff or in an
 *  imperial post abroad, a soldier in his province. */
export function spotOf(s: GameState): { prov: string; who: Spot } | undefined {
  const cmd = s.player.command;
  if (cmd) return { prov: cmd.province, who: 'gov' };
  const post = s.player.post;
  if (post?.province) return { prov: post.province, who: post.id === 'praef_aegypti' ? 'gov' : 'officer' };
  if (s.player.staffPost) return { prov: s.player.staffPost.province, who: 'officer' };
  if (s.player.soldier) return { prov: s.player.soldier.province, who: 'soldier' };
  return undefined;
}
const warIn = (s: GameState, prov: string): boolean => s.world.wars.some((w) => w.province === prov);

/** The chance a year that a province under the emperors has a local incident (0 before them, at war, or outside Rome):
 *  a floor of 12%, and its old odds of a war, lower as Rome's armies are stronger, times the Frontiers dial; at most 60%. */
export function tumultusOdds(s: GameState, prov: string): number {
  const p = PROVINCES[prov];
  if (!p || p.theatre || !underEmperors(s) || !isRomanIn(p, s.year) || !obeysRome(s, prov) || !localOf(prov, s.year) || warIn(s, prov)) return 0;
  return clamp(TUMULTUS_FLOOR + p.warRisk * (1.5 - s.world.militaryStrength / 100) * ruleScale(s, 'frontiers'), 0, TUMULTUS_MAX);
}
const monthly = (yearly: number): number => 1 - Math.pow(1 - yearly, 1 / 12);

/** The kinds of incident a province has for this man: brigands and riots everywhere; a mutinous cohort where soldiers are
 *  quartered, for the governor who commands them, an officer on his staff or a soldier; raiders from the hills where a
 *  hill people lives inside the province. */
export function kindsFor(s: GameState, prov: string, who: Spot): TumultusKind[] {
  const l = localOf(prov, s.year);
  if (!l) return [];
  const out: TumultusKind[] = ['latrones', 'seditio'];
  if (l.fort && ((who === 'gov' && s.player.command) || s.player.staffPost || who === 'soldier')) out.push('milites');
  if (l.hills) out.push('incursio');
  return out;
}

/** The month's roll (engine/military.ts monthlyWars runs it under the emperors): an incident falls due by the odds, waits
 *  for a month with no scene waiting, and passes after TUMULTUS_WAIT months; one a year at most for one man. */
export function tumultusMonthly(s: GameState): void {
  if (s.gameOver || !s.people[s.playerId]) return;
  const pc = player(s);
  const spot = spotOf(s);
  if (!pc.alive || pc.exiled || !spot || (s.player.command && lateWest(s, spot.prov))) { delete s.flags.tumultusDue; return; }
  const t = s.stats.monthsPlayed;
  if (s.flags.tumultusAt !== undefined && t - s.flags.tumultusAt < TUMULTUS_GAP) return;
  const odds = tumultusOdds(s, spot.prov);
  if (s.flags.tumultusDue === undefined) {
    if (odds <= 0 || !chance(s, monthly(odds))) return;
    s.flags.tumultusDue = t;
  }
  if (t - s.flags.tumultusDue > TUMULTUS_WAIT || odds <= 0) { delete s.flags.tumultusDue; return; }
  if (s.pending.length) return;
  const kinds = kindsFor(s, spot.prov, spot.who);
  const kind = weightedPick(s, kinds, (k) => (k === s.sflags.tumultusLast ? 0.3 : k === 'latrones' ? 1.5 : 1));
  if (!kind) return;
  const l = localOf(spot.prov, s.year)!;
  const c: Ctx = { prov: spot.prov, who: spot.who, kind, road: l.road, village: pick(s, l.villages), city: l.city, fort: l.fort ?? l.city, hills: l.hills ?? '' };
  c.culprit = freshCulprit(s, kind === 'seditio' ? townsmen(spot.prov) : l.names);
  if (kind === 'seditio') c.v = randInt(s, 0, CAUSES.length - 1);
  if (kind === 'milites') c.months = randInt(s, 4, 7);
  delete s.flags.tumultusDue;
  s.flags.tumultusAt = t;
  s.sflags.tumultusLast = kind;
  s.pending.push({ eventId: `tumultus_${kind}`, ctx: c });
}
onLocalRoll(tumultusMonthly);

// ————— the helpers of the scenes —————
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;
const who = (c: Ctx): Spot => (c.who === 'officer' || c.who === 'soldier' ? c.who : 'gov');
const str = (c: Ctx, k: string, d: string): string => (c[k] === undefined || c[k] === '' ? d : String(c[k]));
const village = (c: Ctx): string => str(c, 'village', 'the village');
const culprit = (c: Ctx): string => str(c, 'culprit', 'a man nobody will name');
const road = (c: Ctx): string => str(c, 'road', 'the high road');
const city = (c: Ctx): string => str(c, 'city', 'the chief town');
const fort = (c: Ctx): string => str(c, 'fort', 'the camp');
const provName = (s: GameState, c: Ctx): string => provinceNameIn(str(c, 'prov', ''), s.year) || 'the province';
/** The scene still fits: the same man on the spot in the same province, still under the emperors, no war there. */
const live = (s: GameState, c: Ctx): boolean => { const sp = spotOf(s); return !!sp && sp.prov === String(c.prov) && sp.who === who(c) && underEmperors(s) && !warIn(s, String(c.prov)); };

/** The province's regard for your house and its unrest; the text gives what really changed. */
function province(s: GameState, c: Ctx, d: { rep?: number; unrest?: number }): string {
  const prov = String(c.prov ?? '');
  if (!PROVINCES[prov]) return '';
  const ps = provState(s, prov);
  const parts: string[] = [];
  if (d.rep) { const b = ps.rep; ps.rep = clamp(b + d.rep, -100, 100); parts.push(`the province's regard for your house ${sgn(Math.round(ps.rep - b))}`); }
  if (d.unrest) { const b = ps.unrest; ps.unrest = clamp(b + d.unrest, 0, 100); parts.push(`unrest ${sgn(Math.round(ps.unrest - b))}`); }
  return parts.join(', ');
}
const provinceHint = (d: { rep?: number; unrest?: number }): string => fx.join(d.rep ? `the province's regard for your house ${sgn(d.rep)}` : '', d.unrest ? `unrest ${sgn(d.unrest)}` : '');
/** Your soldiers' loyalty, for a governor with a command. */
function loyalty(s: GameState, d: number): string {
  const cmd = s.player.command;
  if (!cmd || !d) return '';
  const b = cmd.loyalty;
  cmd.loyalty = clamp(b + d, 0, 100);
  return `your soldiers' loyalty ${sgn(Math.round(cmd.loyalty - b))}`;
}
/** The soldier's standing in the camp; the text gives what really changed ('' for a man not under arms). */
function camp(s: GameState, d: { renown?: number; regard?: number; bond?: number }): string {
  const sol = s.player.soldier;
  if (!sol) return '';
  const parts: string[] = [];
  if (d.renown) { const b = sol.renown; sol.renown = Math.max(0, b + d.renown); parts.push(`renown ${sgn(sol.renown - b)}`); }
  if (d.regard) { const b = sol.regard; sol.regard = clamp(b + d.regard, 0, 100); parts.push(`officers' regard ${sgn(sol.regard - b)}`); }
  if (d.bond) { const b = sol.bond; sol.bond = clamp(b + d.bond, 0, 100); parts.push(`bond with your tentmates ${sgn(sol.bond - b)}`); }
  return parts.join(', ');
}
const campHint = (d: { renown?: number; regard?: number; bond?: number }): string =>
  fx.join(d.renown ? `renown ${sgn(d.renown)}` : '', d.regard ? `officers' regard ${sgn(d.regard)}` : '', d.bond ? `bond with your tentmates ${sgn(d.bond)}` : '');
/** A wound that never takes him below 15 health: the text gives what it took. */
function hurt(s: GameState, n: number): string {
  const d = Math.min(n, Math.max(0, player(s).health - 15));
  return d ? fx.health(s, -d) : 'You come out of it with bruises';
}
const hurtHint = (n: number): string => `health −${n}, never below 15`;
const check = (s: GameState, k: 'martial' | 'oratory', dc: number): number => fx.checkChance(s, k, dc);
const statWord = { martial: 'Martial', oratory: 'Oratory' } as const;
const odds = (s: GameState, k: 'martial' | 'oratory', dc: number): string => `${statWord[k]} check (${pct(check(s, k, dc))})`;
const noMoney = (s: GameState, n: number): string | null => (s.player.money < n ? 'You have not the money.' : null);

// ————— the riot's causes —————
const CAUSES: ((c: Ctx, s: GameState) => string)[] = [
  (c) => `the price of bread has doubled since the last market, and the crowd says the grain dealer ${culprit(c)} is hoarding his wheat for the ships`,
  (c, s) => { const who = taxFarmers(s) === 'tax-farmers' ? 'tax-farmer' : 'tax-collector'; return `a ${who}'s men took a widow's loom for her son's debt, and the crowd has turned on the ${who}, ${culprit(c)}`; },
  (c) => `the magistrate ${culprit(c)} put off the games he promised at his election, and the crowd has gone to his house with torches`,
  (c) => `the aqueduct has been dry for a week, and the crowd says the contractor ${culprit(c)} sold the water to the rich men's baths`,
];
const cause = (s: GameState, c: Ctx): string => (CAUSES[Number(c.v)] ?? CAUSES[0])(c, s);
/** Ten asses a day was the pay Percennius scorned in AD 14 (Tacitus, Annals 1.17); Domitian raised it by a third. */
const grievance = (s: GameState): string => (s.year < 84 ? 'ten asses a day is all Rome thinks a man\'s body and soul are worth' : 'the pay chests stop at every officer\'s table on the road and arrive empty');
const owed = (c: Ctx): number => Number(c.months) || 4;
const payBill = (c: Ctx): number => owed(c) * (who(c) === 'gov' ? T.payMonth.gov : T.payMonth.officer);

// ————— the scenes —————
const EV: Record<string, EventDef> = {
  tumultus_latrones: {
    id: 'tumultus_latrones', image: '🗡',
    title: (_s, c) => `Brigands Near ${village(c)}`,
    valid: live,
    text: (_s, c) => {
      const head = `A band of brigands under a man called ${culprit(c)} is robbing travellers on ${road(c)}. Last week they stopped a carriage near ${village(c)}, took the money-box and left the driver dead in the ditch.`;
      if (who(c) === 'soldier') return `${head} The centurion wants a patrol out by morning, and he looks along the line for volunteers.`;
      if (who(c) === 'officer') return `${head} The road must be opened, and your men are the nearest.`;
      return `${head} Two councillors of ${village(c)} have walked to your tribunal to ask what Rome is for.`;
    },
    options: [
      { label: 'Send a cohort to hunt them down.',
        labelFn: (_s, c) => (who(c) === 'soldier' ? 'Volunteer for the patrol.' : who(c) === 'officer' ? 'Ride out with your men.' : 'Send a cohort to hunt them down.'),
        hint: (s, c) => {
          const o = odds(s, 'martial', T.huntDc);
          if (who(c) === 'soldier') return fx.join(`${o}: you take them at their camp (${campHint({ renown: T.soldier.renown, regard: T.soldier.regard })})`, `or they turn on you (${hurtHint(T.soldier.hurt)}; officers' regard ${sgn(T.soldier.lost)})`);
          if (who(c) === 'officer') return fx.join(`${o}: you take them at a ford (dignitas +${T.officer.dignitas})`, `or they cut up your men among the rocks (${hurtHint(T.officer.hurt)})`);
          return fx.join(`${o}: the band is taken (dignitas +${T.gov.dignitas}; ${provinceHint({ rep: T.gov.rep, unrest: T.gov.unrest })})`, `or the cohort finds nothing (stress +${T.gov.failStress}, unrest +${T.gov.failUnrest})`);
        },
        effect: (s, c) => {
          const won = fx.roll(s, check(s, 'martial', T.huntDc));
          if (won) log(s, `Near ${village(c)} in ${provName(s, c)}, the brigand ${culprit(c)} is taken and crucified by the road he robbed.`, 'world');
          if (who(c) === 'soldier') return won
            ? fx.join(`You find their fire in a gully above ${village(c)} at dawn. ${culprit(c)} fights; the rest run. You march him back roped to a mule`, camp(s, { renown: T.soldier.renown, regard: T.soldier.regard }))
            : fx.join('They hear you coming over the stones and wait for you in the rocks. You get back to the road with a slingstone\'s bruise and one man less', hurt(s, T.soldier.hurt), camp(s, { regard: T.soldier.lost }));
          if (who(c) === 'officer') return won
            ? fx.join(`You catch them watering their horses at a ford below ${village(c)}, and ${culprit(c)} is in chains by noon`, fx.dignitas(s, T.officer.dignitas))
            : fx.join('They let you come close, then rise out of the rocks on both sides. You bring your men out, but not all of them, and not unhurt', hurt(s, T.officer.hurt));
          return won
            ? fx.join(`The cohort takes ${culprit(c)} and eleven of his men in a shepherds' hut above ${village(c)}. They are crucified along ${road(c)}, where the carters can see them`, fx.dignitas(s, T.gov.dignitas), `(${province(s, c, { rep: T.gov.rep, unrest: T.gov.unrest })})`)
            : fx.join('The cohort beats the hills for a month and comes back with sore feet and nothing else. The band moves to another road', fx.stress(s, T.gov.failStress), `(${province(s, c, { unrest: T.gov.failUnrest })})`);
        } },
      { label: 'Post a reward for him.',
        labelFn: (_s, c) => (who(c) === 'soldier' ? 'Keep your place on the wall.' : `Post a reward for ${culprit(c)}.`),
        hint: (_s, c) => (who(c) === 'soldier' ? `Nothing ventured: officers' regard ${sgn(-1)}` : `A notice in every market: ${den(T.reward[who(c) === 'officer' ? 'officer' : 'gov'])} for him, paid only if someone gives him up; an informer may come forward`),
        effect: (s, c) => {
          if (who(c) === 'soldier') return fx.join('You stay on the wall and watch the road. The patrol goes without you', camp(s, { regard: -1 }));
          s.pending.push({ eventId: 'tumultus_index', ctx: { ...c } });
          return `The crier reads your notice in the market of ${village(c)}: ${den(T.reward[who(c) === 'officer' ? 'officer' : 'gov'])} for ${culprit(c)}, alive or dead.`;
        } },
    ],
  },
  tumultus_index: {
    id: 'tumultus_index', image: '🗣',
    title: () => 'The Informer',
    valid: live,
    text: (_s, c) => `A goatherd comes to ${who(c) === 'gov' ? 'your tribunal' : 'your quarters'} with his cap in his hands. He knows the cave above ${village(c)} where ${culprit(c)} sleeps, and he wants the reward. He will not look you in the eye.`,
    options: [
      { label: 'Pay him, and go there tonight with a few picked men.',
        hint: (s, c) => { const r = T.reward[who(c) === 'officer' ? 'officer' : 'gov']; return fx.join(`−${den(r)}. ${odds(s, 'martial', T.nightDc)}: you take him asleep (dignitas +${T.night.dignitas}${who(c) === 'gov' ? `; ${provinceHint({ rep: T.night.rep, unrest: T.night.unrest })}` : ''})`, `or the goatherd sold you to both sides (${hurtHint(T.night.hurt)}, stress +${T.night.stress})`); },
        blocked: (s, c) => noMoney(s, T.reward[who(c) === 'officer' ? 'officer' : 'gov']),
        effect: (s, c) => {
          const paid = fx.money(s, -T.reward[who(c) === 'officer' ? 'officer' : 'gov']);
          if (fx.roll(s, check(s, 'martial', T.nightDc))) {
            log(s, `The brigand ${culprit(c)} is taken asleep in a cave above ${village(c)} in ${provName(s, c)}.`, 'world');
            return fx.join(paid, `You climb in the dark with six men and the goatherd roped to the first of them. ${culprit(c)} wakes with a sword at his throat. He goes to the beasts at ${city(c)}`, fx.dignitas(s, T.night.dignitas), who(c) === 'gov' ? `(${province(s, c, { rep: T.night.rep, unrest: T.night.unrest })})` : '');
          }
          return fx.join(paid, 'The cave is empty, and the stones begin to fall before you are out of it. The goatherd is gone with your money', hurt(s, T.night.hurt), fx.stress(s, T.night.stress));
        } },
      { label: 'Pay him, and send the soldiers by daylight.',
        hint: (_s, c) => { const r = T.reward[who(c) === 'officer' ? 'officer' : 'gov']; return `−${den(r)}. Even odds (${pct(T.day)}): the band is taken (${provinceHint({ rep: T.dayRep, unrest: T.dayUnrest })}); or it is gone before the soldiers reach the cave`; },
        blocked: (s, c) => noMoney(s, T.reward[who(c) === 'officer' ? 'officer' : 'gov']),
        effect: (s, c) => {
          const paid = fx.money(s, -T.reward[who(c) === 'officer' ? 'officer' : 'gov']);
          return fx.roll(s, T.day)
            ? fx.join(paid, `The soldiers find them cooking a stolen sheep. ${culprit(c)} is brought down in chains`, `(${province(s, c, { rep: T.dayRep, unrest: T.dayUnrest })})`)
            : fx.join(paid, 'Someone ran ahead of the soldiers. The cave is cold, and the goatherd keeps his reward');
        } },
      { label: 'Send him away: you do not buy men from goatherds.',
        hint: () => `Nothing paid; the band keeps the road (unrest +${T.refuse})`,
        effect: (s, c) => fx.join('He goes, looking back over his shoulder. The carters still travel in bands with their own spears', `(${province(s, c, { unrest: T.refuse })})`) },
    ],
  },
  tumultus_seditio: {
    id: 'tumultus_seditio', image: '🔥',
    title: (_s, c) => `A Riot in ${city(c)}`,
    valid: live,
    text: (s, c) => {
      const head = `A riot in ${city(c)}: ${cause(s, c)}.`;
      if (who(c) === 'soldier') return `${head} Your century is marched into the forum with shields, and no order yet to draw swords.`;
      if (who(c) === 'officer') return `${head} The magistrates have locked themselves in the council house, and you are the senior officer in the town.`;
      return `${head} The crowd fills the forum and is stoning the council house, and the magistrates have sent to you.`;
    },
    options: [
      { label: 'Send in the soldiers.',
        labelFn: (_s, c) => (who(c) === 'soldier' ? 'Hold the line, shields locked.' : who(c) === 'officer' ? 'Clear the forum with your men.' : 'Send in the soldiers.'),
        hint: (s, c) => {
          if (who(c) === 'soldier') return fx.join(`${odds(s, 'martial', T.lineDc)}: the line holds and the crowd breaks (${campHint({ renown: T.line.renown, regard: T.line.regard })})`, `or a stone finds you (${hurtHint(T.line.hurt)}; officers' regard ${sgn(T.line.lost)})`);
          const o = odds(s, 'martial', T.riotDc);
          if (who(c) === 'officer') return fx.join(`${o}: the forum is cleared (dignitas +${T.flog.dignitas})`, `or your men lose their heads (dignitas ${sgn(T.flog.failDignitas)}, stress +${T.flog.failStress})`);
          return fx.join(`${o}: the forum is cleared, with three dead (${provinceHint(T.riot)})`, `or the soldiers lose their heads and twenty die in the crush (dignitas ${sgn(T.riot.failDignitas)}; ${provinceHint({ rep: T.riot.failRep, unrest: T.riot.failUnrest })})`);
        },
        effect: (s, c) => {
          if (who(c) === 'soldier') return fx.roll(s, check(s, 'martial', T.lineDc))
            ? fx.join('You lock shields and walk forward a step at a time. The crowd gives, then breaks, and runs down the side streets', camp(s, { renown: T.line.renown, regard: T.line.regard }))
            : fx.join('A roof tile comes down out of nowhere. You stay on your feet, just', hurt(s, T.line.hurt), camp(s, { regard: T.line.lost }));
          const won = fx.roll(s, check(s, 'martial', T.riotDc));
          if (who(c) === 'officer') return won
            ? fx.join('Your men come into the forum at a run, with the flats of their swords. It is empty in an hour', fx.dignitas(s, T.flog.dignitas))
            : fx.join('Your men lose their heads in the narrow streets. There are dead in the gutters, and the council writes to the governor about you', fx.dignitas(s, T.flog.failDignitas), fx.stress(s, T.flog.failStress));
          return won
            ? fx.join('The soldiers clear the forum in an hour. Three men lie dead on the steps of the council house', `(${province(s, c, T.riot)})`)
            : fx.join('The soldiers lose their heads in the crush, and twenty people die, women among them. The town will not forget whose soldiers they were', fx.dignitas(s, T.riot.failDignitas), `(${province(s, c, { rep: T.riot.failRep, unrest: T.riot.failUnrest })})`);
        } },
      { label: 'Go out to the crowd and speak to them.',
        labelFn: (_s, c) => (who(c) === 'soldier' ? 'Pull a boy out of the crush.' : 'Go out to the crowd and speak to them.'),
        hint: (s, c) => {
          if (who(c) === 'soldier') return `No danger, but you leave the line: ${campHint(T.boy)}`;
          const o = odds(s, 'oratory', T.speakDc);
          if (who(c) === 'officer') return fx.join(`${o}: they listen and go home (dignitas +${T.officer.dignitas})`, `or a stone opens your forehead (${hurtHint(T.speak.hurt)})`);
          return fx.join(`${o}: they listen and go home (dignitas +${T.speak.dignitas}; ${provinceHint({ rep: T.speak.rep, unrest: T.speak.unrest })})`, `or they stone you (${hurtHint(T.speak.hurt)}; ${provinceHint({ rep: T.speak.failRep, unrest: T.speak.failUnrest })})`);
        },
        effect: (s, c) => {
          if (who(c) === 'soldier') return fx.join('A boy has gone down under the feet of the crowd. You drag him out by his tunic and hand him to a woman screaming his name. The centurion saw you leave the line', camp(s, T.boy));
          const won = fx.roll(s, check(s, 'oratory', T.speakDc));
          if (who(c) === 'officer') return won
            ? fx.join('You stand on the fountain without your helmet and promise them a hearing before the governor. They grumble, and go home', fx.dignitas(s, T.officer.dignitas))
            : fx.join('A stone opens your forehead before you finish your first sentence, and your men drag you inside', hurt(s, T.speak.hurt));
          return won
            ? fx.join('You go out on the steps without your lictors and promise them an inquiry and grain at the old price. They hear you out, and go home', fx.dignitas(s, T.speak.dignitas), `(${province(s, c, { rep: T.speak.rep, unrest: T.speak.unrest })})`)
            : fx.join('A stone opens your forehead before you finish your first sentence. Your lictors drag you inside, and the crowd howls until dark', hurt(s, T.speak.hurt), `(${province(s, c, { rep: T.speak.failRep, unrest: T.speak.failUnrest })})`);
        } },
    ],
  },
  tumultus_milites: {
    id: 'tumultus_milites', image: '🛡',
    title: () => 'The Cohort Will Not Drill',
    valid: live,
    text: (s, c) => {
      if (who(c) === 'soldier') return `The men of your cohort have not been paid for ${owed(c)} months. This morning ${culprit(c)}, who has served twenty years, stood on a cart and told them that ${grievance(s)}. Half the cohort cheered him, and the other half is watching the officers.`;
      return `The men of a cohort at ${fort(c)} have not been paid for ${owed(c)} months. This morning they would not drill, and a soldier called ${culprit(c)}, who has served twenty years, told them that ${grievance(s)}. ${who(c) === 'gov' ? 'The tribune has sent to ask what you want done.' : 'The tribune looks to you.'}`;
    },
    options: [
      { label: 'Pay them out of your own purse.',
        labelFn: (_s, c) => (who(c) === 'soldier' ? 'Cheer with the others.' : 'Pay them out of your own purse.'),
        hint: (_s, c) => (who(c) === 'soldier' ? `No danger: ${campHint(T.cheer)}` : `−${den(payBill(c))}: dignitas +${T.pay.dignitas}${who(c) === 'gov' ? `, your soldiers' loyalty +${T.pay.loyalty}` : ''}`),
        blocked: (s, c) => (who(c) === 'soldier' ? null : noMoney(s, payBill(c))),
        effect: (s, c) => (who(c) === 'soldier'
          ? fx.join('You beat your spear on your shield with the rest. By evening the officers know every face that cheered', camp(s, T.cheer))
          : fx.join(fx.money(s, -payBill(c)), 'The pay is counted out on a table in front of the standards. The men cheer you, and drill in the afternoon', fx.dignitas(s, T.pay.dignitas), loyalty(s, T.pay.loyalty))) },
      { label: 'Arrest the man who stirred them up.',
        labelFn: (_s, c) => (who(c) === 'soldier' ? 'Tell the centurion who started it.' : who(c) === 'officer' ? 'Have him flogged in front of the cohort.' : 'Arrest the man who stirred them up.'),
        hint: (s, c) => {
          if (who(c) === 'soldier') return `No danger: ${campHint(T.tell)}`;
          const o = odds(s, 'martial', T.arrestDc);
          if (who(c) === 'officer') return fx.join(`${o}: the cohort watches and says nothing (dignitas +${T.flog.dignitas})`, `or it closes round him (dignitas ${sgn(T.flog.failDignitas)}, stress +${T.flog.failStress})`);
          return fx.join(`${o}: he is in chains by noon (dignitas +${T.arrest.dignitas}, your soldiers' loyalty +${T.arrest.loyalty})`, `or the men close round him (your soldiers' loyalty ${sgn(T.arrest.failLoyalty)}, stress +${T.arrest.failStress})`);
        },
        effect: (s, c) => {
          if (who(c) === 'soldier') return fx.join(`You tell the centurion it was ${culprit(c)}. He is flogged the next morning, and your tentmates stop talking when you come in`, camp(s, T.tell));
          const won = fx.roll(s, check(s, 'martial', T.arrestDc));
          if (who(c) === 'officer') return won
            ? fx.join(`${culprit(c)} is flogged in front of the standards. The cohort watches in silence, and drills the next morning`, fx.dignitas(s, T.flog.dignitas))
            : fx.join('The men close round him and will not give him up. You walk away from them, and everyone sees you do it', fx.dignitas(s, T.flog.failDignitas), fx.stress(s, T.flog.failStress));
          return won
            ? fx.join(`${culprit(c)} is in chains before noon, and the cohort drills in the afternoon`, fx.dignitas(s, T.arrest.dignitas), loyalty(s, T.arrest.loyalty))
            : fx.join('The men close round him, and the tribune comes back with a cut lip. The cohort drills again only when a paymaster arrives', loyalty(s, T.arrest.failLoyalty), fx.stress(s, T.arrest.failStress));
        } },
    ],
  },
  tumultus_incursio: {
    id: 'tumultus_incursio', image: '🏹',
    title: (_s, c) => `Raiders at ${village(c)}`,
    valid: live,
    text: (_s, c) => {
      const head = `${str(c, 'hills', 'Hillmen')} have come down in the night and driven off the flocks of ${village(c)}. They carried off a shepherd boy and burned the threshing floor.`;
      if (who(c) === 'soldier') return `${head} Your century is sent up the valley to see what is left.`;
      if (who(c) === 'officer') return `${head} The headman has come to your post on foot.`;
      return `${head} The headman has walked to ${city(c)} to find you, and he will not sit down.`;
    },
    options: [
      { label: 'March into the hills after them.',
        labelFn: (_s, c) => (who(c) === 'soldier' ? 'Go up the valley with the patrol.' : who(c) === 'officer' ? 'Go up after them with your men.' : 'March into the hills after them.'),
        hint: (s, c) => {
          const o = odds(s, 'martial', who(c) === 'soldier' ? T.huntDc : T.chaseDc);
          if (who(c) === 'soldier') return fx.join(`${o}: you bring the flocks back (${campHint({ renown: T.soldier.renown, regard: T.soldier.regard })})`, `or they are waiting above the path (${hurtHint(T.soldier.hurt)})`);
          if (who(c) === 'officer') return fx.join(`${o}: you bring the boy home (dignitas +${T.officer.dignitas})`, `or the hills swallow you (${hurtHint(T.officer.hurt)})`);
          return fx.join(`${o}: you burn their hill village and bring the boy home (dignitas +${T.chase.dignitas}; ${provinceHint({ rep: T.chase.rep, unrest: T.chase.unrest })})`, `or the column comes back with nothing (your soldiers' loyalty ${sgn(T.chase.failLoyalty)}, stress +${T.chase.failStress})`);
        },
        effect: (s, c) => {
          if (who(c) === 'soldier') return fx.roll(s, check(s, 'martial', T.huntDc))
            ? fx.join('You catch them at a spring two valleys over, slow with the sheep. They drop the flocks and run', camp(s, { renown: T.soldier.renown, regard: T.soldier.regard }))
            : fx.join('They are waiting above the path. The stones come down before you see a man', hurt(s, T.soldier.hurt));
          const won = fx.roll(s, check(s, 'martial', T.chaseDc));
          if (won) log(s, `Raiders from the hills are caught and punished after their raid on ${village(c)} in ${provName(s, c)}.`, 'world');
          if (who(c) === 'officer') return won
            ? fx.join('You follow the tracks of the flock for three days and find their huts. The boy is there, and you bring him home on your saddle', fx.dignitas(s, T.officer.dignitas))
            : fx.join('The tracks split, and split again. On the fourth day the stones come down on you from a ridge', hurt(s, T.officer.hurt));
          return won
            ? fx.join('Your column climbs for three days, burns their hill village and brings the boy home. The headman kisses your hand', fx.dignitas(s, T.chase.dignitas), `(${province(s, c, { rep: T.chase.rep, unrest: T.chase.unrest })})`)
            : fx.join('The hills swallow your column. It comes back after ten days with nothing, and two men short', loyalty(s, T.chase.failLoyalty), fx.stress(s, T.chase.failStress));
        } },
      { label: 'Pay the hill chiefs to keep their young men at home.',
        labelFn: (_s, c) => (who(c) === 'soldier' ? 'Stay and help rebuild the threshing floor.' : who(c) === 'officer' ? 'Guard the village through the harvest.' : 'Pay the hill chiefs to keep their young men at home.'),
        hint: (_s, c) => (who(c) === 'soldier' ? `No danger: ${campHint(T.rebuild)}` : who(c) === 'officer' ? `No danger: dignitas +${T.guard.dignitas}` : `−${den(T.chiefs)}: the raids stop for this year (unrest ${sgn(T.chiefsUnrest)})`),
        blocked: (s, c) => (who(c) === 'gov' ? noMoney(s, T.chiefs) : null),
        effect: (s, c) => {
          if (who(c) === 'soldier') return fx.join('You spend a week carrying stones with the villagers. The old men bring you cheese, and your tentmates laugh at your blisters', camp(s, T.rebuild));
          if (who(c) === 'officer') return fx.join(`You camp at ${village(c)} through the harvest. Nobody comes down from the hills while you are there`, fx.dignitas(s, T.guard.dignitas));
          return fx.join(fx.money(s, -T.chiefs), 'The chiefs take the silver and swear by their own gods. The raids stop, for this year', `(${province(s, c, { unrest: T.chiefsUnrest })})`);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
