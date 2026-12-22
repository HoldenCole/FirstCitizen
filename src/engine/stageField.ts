// What a field of battle looked like: its ground and sky, whether the enemy brought elephants, who held the command and
// when. The great days are told here one by one; the small fights by their scene (data/histwars.ts SKIRMISH_SCENES); the
// rest by the province, the enemy and the season. engine/stage.ts puts it in the picture, engine/stageBeats.ts in words.
//
// The days, from the ancient accounts: Trebia, December 218 BC, breast-high water, sleet, elephants on Hannibal's side
// (Polybius 3.71-74, Livy 21.54-56). All but one of these were dead by the spring (Polybius 3.74, 3.79): none at Trasimene, June
// 217, in the mist between hills and lake (Polybius 3.83-84, Livy 22.4-6), and none at Cannae, where the wind blew dust in
// Roman faces (Livy 22.46). Hasdrubal had some at the Metaurus (Polybius 11.1), Hannibal eighty at Zama (Polybius 15.11),
// Jugurtha forty-four at the Muthul (Sallust, Jugurtha 53). Storms: Noreia (Appian, Celtica 13), the Teutoburg forest (Dio
// 56.20-21), Tapae (Dio 68.8). Dust at Vercellae (Plutarch, Marius 26) and Carrhae (Plutarch, Crassus 25).
import type { GameState, Person } from './types';
import type { BattleGround, FoeLook, StageView } from './stage';
import { lostChair } from './fastiPassed';
import { HIST_BY_ID, HIST_GENERALS } from '../data/histwars';

export type Sky = 'clear' | 'fog' | 'sleet' | 'snow' | 'dust' | 'storm' | 'night' | 'dusk';
/** how far the day has gone: nobody lies dead before the shock, and an ambush is not seen before it falls */
export type Moment = 'hidden' | 'before' | 'shock' | 'press' | 'won' | 'lost';
/** the people behind a way of fighting, where the picture tells them apart */
export type Folk = 'gauls' | 'germans' | 'goths' | 'britons' | 'parthians' | 'persians' | 'sarmatians' | 'numidians' | 'iberians';
export interface Field { ground: BattleGround; sky?: Sky; elephants?: boolean; dry?: boolean; foe?: FoeLook; folk?: Folk; who?: string }
type Ctx = Record<string, string | number>;

const F = (ground: BattleGround, sky: Sky = 'clear', x: Omit<Field, 'ground' | 'sky'> = {}): Field => ({ ground, sky, ...x });
// ('walls' is a town that Rome attacks; 'rampart' is a wall with Romans on it: Scipio's lines round Numantia, Cotta shut up in
// Chalcedon, Caesar's lines at Alesia, the camp at Vetera)
export const FIELDS: Record<string, Field> = {
  'numantia.treaty': F('hills', 'fog', { who: 'C. Hostilius Mancinus' }), 'numantia.wall': F('rampart'), 'numantia.fall': F('walls'),
  'servile.king': F('plain'), 'servile.tauromenium': F('walls', 'clear', { who: 'P. Rupilius' }), 'servile.enna': F('walls', 'clear', { who: 'P. Rupilius' }),
  'aristonicus.leucae': F('hills', 'clear', { who: 'P. Licinius Crassus Mucianus' }), 'aristonicus.stratonicea': F('walls', 'clear', { who: 'M. Perperna' }), 'aristonicus.springs': F('walls', 'clear', { dry: true, who: "M'. Aquillius" }),
  'jugurtha.gold': F('desert', 'dust', { folk: 'numidians' }), 'jugurtha.yoke': F('plain', 'night', { folk: 'numidians' }), 'jugurtha.muthul': F('desert', 'dust', { elephants: true, folk: 'numidians' }),
  'jugurtha.thala': F('walls', 'clear', { dry: true, folk: 'numidians' }), 'jugurtha.bocchus': F('desert', 'dust', { folk: 'numidians' }),
  'cimbri.noreia': F('forest', 'storm', { folk: 'germans' }), 'cimbri.arausio': F('river', 'clear', { folk: 'germans' }), 'cimbri.aquae': F('hills', 'clear', { folk: 'germans' }), 'cimbri.vercellae': F('plain', 'dust', { folk: 'germans' }),
  'mithridates.athens': F('walls'), 'mithridates.chaeronea': F('plain'),
  'lucullus.chalcedon': F('rampart'), 'lucullus.cyzicus': F('hills', 'snow'), 'lucullus.cabira': F('hills'), 'lucullus.tigranocerta': F('plain', 'clear', { foe: 'mailed', folk: 'persians' }), 'lucullus.lycus': F('hills', 'night'),
  'gaul.helvetii': F('hills'), 'gaul.sambre': F('river'), 'gaul.britannia': F('sea', 'clear', { folk: 'britons' }), 'gaul.revolt': F('plain'), 'gaul.alesia': F('rampart'),
  'hannibal.trebia': F('river', 'sleet', { elephants: true }), 'hannibal.trasimene': F('lake', 'fog', { elephants: false }), 'hannibal.cannae': F('plain', 'dust', { elephants: false }),
  'hannibal.delay': F('hills', 'clear', { elephants: false }), 'hannibal.metaurus': F('river', 'clear', { elephants: true }), 'hannibal.zama': F('plain', 'clear', { elephants: true, dry: true }),
  'social.asculum': F('walls'), 'social.consul_dead': F('river'), 'social.samnium': F('hills'),
  'spartacus.vesuvius': F('hills', 'night'), 'spartacus.consuls_beaten': F('hills'), 'spartacus.silarus': F('plain'),
  'sertorius.fawn': F('pass'), 'sertorius.lauro': F('plain'), 'sertorius.sucro': F('river', 'dusk'),
  'jewish.towns': F('walls', 'clear', { dry: true }), 'jewish.jerusalem': F('walls', 'clear', { dry: true }), 'jewish.masada': F('walls', 'clear', { dry: true }),
  'batavi.vetera': F('rampart'), 'batavi.cerialis': F('marsh'),
  'carrhae.desert': F('desert', 'dust', { folk: 'parthians' }), 'carrhae.carrhae': F('desert', 'dust', { folk: 'parthians' }),
  'dacia.tapae': F('pass', 'storm'), 'dacia.winter_raid': F('river', 'snow', { foe: 'mailed', folk: 'sarmatians' }), 'dacia.sarmizegetusa': F('walls'),
  'parthia2.armenia': F('pass', 'snow', { folk: 'parthians' }), 'parthia2.ctesiphon': F('walls', 'clear', { dry: true, folk: 'parthians' }), 'parthia2.revolt': F('desert', 'dust', { folk: 'parthians' }),
  'goths.beroe': F('hills', 'night', { folk: 'goths' }), 'goths.abritus': F('marsh', 'clear', { folk: 'goths' }),
  // Varus and his three legions, September AD 9 (engine/clades.ts)
  'varus': F('forest', 'storm', { folk: 'germans', who: 'P. Quinctilius Varus' }),
};
/** The small fights, as data/histwars.ts SKIRMISH_SCENES tells them, in its order. */
const SMALL: Field[] = [F('plain'), F('plain', 'fog'), F('plain', 'night'), F('forest'), F('pass'), F('plain'), F('walls'), F('river')];

/** The great day a scene belongs to ("hannibal.trebia"), if any. */
export function dayKey(c: Ctx, id: string): string | undefined {
  if (/^clades_varus/.test(id)) return 'varus';
  if (c.hw && c.ch) return `${c.hw}.${c.ch}`;
  const m = /^hwc_([^_]+)_(.+)$/.exec(id);
  return m ? `${m[1]}.${m[2]}` : undefined;
}
/** The field the scene itself tells of; undefined where only the province and the enemy can say. */
export function fieldOf(c: Ctx, id: string): Field | undefined {
  const k = dayKey(c, id);
  if (k && FIELDS[k]) return c.again ? { ground: FIELDS[k].ground, elephants: FIELDS[k].elephants, folk: FIELDS[k].folk } : FIELDS[k];
  return !k && c.scene !== undefined ? SMALL[Number(c.scene)] : undefined;
}

/** The people who stand behind an enemy's name, where the picture has one for them. */
export function folkOf(name: string): Folk | undefined {
  if (/parthian/i.test(name)) return 'parthians';
  if (/persian|palmyren/i.test(name)) return 'persians';
  if (/sarmat|roxolan|iazyg|\balan(s|i)?\b/i.test(name)) return 'sarmatians';
  if (/goth|cniva|vandal|carpi/i.test(name)) return 'goths';
  if (/cimbri|teuton|german|marcoman|quadi|iuthung|alaman|frank|saxon|cherusc|batav/i.test(name)) return 'germans';
  if (/brigant|caledon|silur|iceni|pict|catuvell|ordovic/i.test(name)) return 'britons';
  if (/numid|jugurth|moor|gaetul|garamant|nasamon|quinquegent/i.test(name)) return 'numidians';
  if (/celtiber|lusitan|cantabri|astur|vaccae|numantin/i.test(name)) return 'iberians';
  return /gaul|gallic|arvern|allobrog|scordisc|helvet|alpine|galat/i.test(name) ? 'gauls' : undefined;
}
const HOT = new Set(['africa', 'syria', 'aegyptus', 'cyrene', 'numidia', 'mauretania', 'arabia', 'mesopotamia', 'judaea', 'creta']);
export const hotLand = (prov: string | undefined): boolean => HOT.has(prov ?? '');

/** The month in which a scene's day was fought: written on it when it was queued (engine/histwars.ts), or from the sources;
 *  the scene itself is seen when the month has turned. */
export function dayOf(c: Ctx, id: string): { year: number; month: number } | undefined {
  if (c.day !== undefined) { const d = Number(c.day); return { year: Math.floor(d / 12), month: ((d % 12) + 12) % 12 }; }
  const k = dayKey(c, id), [w, ch] = (k ?? '').split('.');
  const x = ch && !c.again ? HIST_BY_ID[w]?.chapters.find((q) => q.id === ch) : undefined;
  return x?.year !== undefined && x.month !== undefined ? { year: x.year, month: x.month } : undefined;
}
/** Who held the command that day: the man named when it was fought, else the man history gave it, dead or alive. */
export function generalOf(s: GameState, c: Ctx, id: string): { id?: string; name?: string } | undefined {
  if (c.genId && s.people[String(c.genId)]) return { id: String(c.genId) };
  const plain = (n: string) => n.replace(/^the (consuls?|praetors?) /i, '');
  if (c.gen) return { name: plain(String(c.gen)) };
  const k = dayKey(c, id), day = k ? dayOf(c, id) : undefined;
  if (!k) return undefined;
  const lived = (p: Person) => p.alive || (!!day && p.deathYear !== undefined && p.deathYear >= day.year);
  const p = (HIST_GENERALS[k] ?? []).map((h) => Object.values(s.people).find((q) => q.hist === h && lived(q) && !(day && lostChair(s, q.id, day.year)))).find(Boolean);
  if (p) return { id: p.id };
  const [w, ch] = k.split('.'), npc = HIST_BY_ID[w]?.chapters.find((x) => x.id === ch)?.npcGeneral ?? FIELDS[k]?.who;
  return npc ? { name: plain(npc) } : undefined;
}

/** The words of data/battleTexts.ts that belong to this picture. */
export function fieldTags(l: StageView['look']): string[] {
  const t: string[] = [l.ground === 'walls' ? 'wall' : l.ground];
  // the cold and the dark say more than the ground they fall on; the mist says less
  if (l.sky === 'fog') t.push('fog'); else if (l.sky && l.sky !== 'clear') t.unshift(l.sky);
  if (l.elephants) t.push('elephants');
  if (l.foe === 'riders' || l.foe === 'mailed') t.push('horse');
  if (l.folk === 'parthians' || l.folk === 'persians') t.push('archers');
  if (l.foe === 'pikes' || l.foe === 'romans') t.push(l.foe);
  if (l.foe === 'tribes' || l.foe === 'dacians') t.push('host');
  return t;
}
