// The rulers of the World tab struck on coins (R486). Where a king struck his own likeness, the coin follows his mint:
// the plain diadem of the Greek kings, tied at the nape; the Parthian kings' diadem, hair bunched behind and long beard;
// the five-pointed Armenian tiara with its star, as on Tigranes' tetradrachms and Antiochus of Commagene's reliefs at
// Nemrud Dagh; the Persian crown with the silk-wrapped ball of hair (korymbos) over it, as on Shapur's drachms; the broad
// Macedonian felt hat (kausia) of Genthius' bronzes; the laurel of the Barcid shekels of Spain. Where his people struck
// none, it follows the way Rome's own coins and monuments showed them: the long-haired, moustached Gaul with his torc
// (the denarius of L. Hostilius Saserna, 48 BC; the Dying Gaul), the Dacian nobles' felt cap (the pileati of Trajan's
// Column; Dio 68.9.1), the hair tied in a knot by the Suebi (Tacitus, Germania 38), the long hair of the Goths, the
// steppe riders' pointed caps. The kings of Judaea struck no likeness of themselves, and the coin follows them in that.
// Metal: the kingdoms silver, gold where the realm struck gold (the Ptolemies' octadrachms, the Gaulish and British
// staters, the Dacian Koson staters) or was famed for it (Kush, India), the tribes bronze. Wrinkles come with the years
// he has reigned, which is all Rome knows of his age.
import type { CoinSpec, Garb, Metal } from './coinSvg';
import { hash } from './coinSvg';
import { civicPower, rulerIn, type PowerDef } from '../data/powers';

const GARB: Record<string, Garb> = {
  macedon: 'diadem', seleucids: 'diadem', ptolemies: 'diadem', pergamon: 'diadem', bithynia: 'diadem', cappadocia: 'diadem',
  pontus: 'diadem', bosporus: 'diadem', numidia: 'diadem', mauri: 'diadem', nabataeans: 'diadem', thracians: 'diadem',
  caucasus: 'diadem', albania: 'diadem', palmyra: 'diadem', kush: 'diadem', arabia_felix: 'diadem', syracuse: 'diadem',
  parthia: 'parthian', persia: 'korymbos', armenia: 'tiara', commagene: 'tiara',
  dacians: 'pileus', sarmatians: 'pointed', gauls: 'celt', britons: 'celt', celts: 'celt', caledonians: 'celt', galatians: 'celt',
  germans: 'suebian', goths: 'goth', iberians: 'iberian', illyrians: 'kausia', india: 'turban',
};
/** what his people wear in a year: Armenia's kings took the Parthian fashion with the Arsacids (AD 53) and the Persian with
 *  Shapur's conquest (AD 253–297); Commagene's restored kings (AD 38) wore the plain diadem; Pompey's Galatian kings
 *  (from 63 BC) were Greek kings in all but blood; Tigranes ruled Syria in the tiara (83–69 BC) */
function garbOf(id: string, name: string, year: number): Garb | undefined {
  if (/^Tigranes/.test(name)) return 'tiara';
  if (id === 'armenia') return year < 53 ? 'tiara' : year >= 253 && year < 298 ? 'korymbos' : 'parthian';
  if (id === 'commagene') return year < 17 ? 'tiara' : 'diadem';
  if (id === 'galatians') return year < -63 ? 'celt' : 'diadem';
  return GARB[id];
}
/** the peoples whose kings went bearded: Philip V and Perseus, Massinissa and Juba, the Parthian and Persian kings, the
 *  Dacians and the northern peoples, the kings of the Caucasus (Iberia and Albania), Odaenathus */
const BEARDED = new Set(['macedon', 'numidia', 'parthia', 'persia', 'dacians', 'sarmatians', 'germans', 'goths', 'caucasus', 'albania', 'palmyra', 'iberians']);
const GOLD = new Set(['ptolemies', 'gauls', 'britons', 'dacians', 'kush', 'india']);
const BRONZE = new Set(['germans', 'goths', 'sarmatians', 'caledonians', 'celts', 'illyrians']);
/** the peoples who struck their own ruler's head (or a head of their own) on their coins */
const OWN_MINT = new Set(['macedon', 'seleucids', 'ptolemies', 'pergamon', 'bithynia', 'cappadocia', 'pontus', 'bosporus', 'numidia',
  'mauri', 'nabataeans', 'thracians', 'palmyra', 'arabia_felix', 'syracuse', 'parthia', 'persia', 'armenia', 'commagene', 'gauls',
  'britons', 'celts', 'iberians', 'illyrians', 'india', 'carthage']);

const NOTE: Record<Garb | 'laurel', string> = {
  diadem: 'the plain band of the Greek kings, tied at the nape',
  parthian: 'the diadem, the hair bunched behind and the long beard of the Parthian kings',
  tiara: 'the tall Armenian tiara with its five points and its star',
  korymbos: 'the Persian crown, with the great silk-wrapped ball of hair above it',
  pileus: 'the felt cap of the Dacian nobles',
  pointed: 'the pointed cap of the riders of the steppe',
  celt: 'the long hair, the moustache and the gold torc',
  suebian: 'the hair tied in a knot over the temple, the Suebian way',
  goth: 'long hair and a full beard',
  iberian: 'curled hair, a beard and a torc',
  kausia: 'the broad Macedonian felt hat, the diadem tied round it',
  turban: 'a jewelled turban',
  laurel: 'the laurel of the Barcid coins of Spain',
};

export interface ForeignCoin { spec: CoinSpec; title: string }

/** The coin of a power's ruler in a year, with its hover text; undefined for a council (a free city, a league), a realm
 *  with no ruler Rome can name, and the kings of Judaea. `queen` and `from` come from the dated list when he is in it. */
export function foreignCoin(def: PowerDef, name: string | undefined, year: number, reign?: { from: number; queen?: boolean }): ForeignCoin | undefined {
  if (!name || def.id === 'judaea') return undefined;
  if (civicPower(def) && def.id !== 'carthage') return undefined;
  const garb = def.id === 'carthage' ? undefined : garbOf(def.id, name, year);
  if (!garb && def.id !== 'carthage') return undefined;
  const female = !!reign?.queen;
  const h = hash(`${def.id}|${name}`);
  const reigned = reign ? year - reign.from : 12;
  const wrinkles = (reigned >= 30 ? 3 : reigned >= 20 ? 2 : reigned >= 10 ? 1 : 0) as CoinSpec['wrinkles'];
  const metal: Metal = GOLD.has(def.id) ? 'gold' : BRONZE.has(def.id) ? 'bronze' : 'silver';
  const bearded = !female && (BEARDED.has(def.id) || garb === 'parthian' || garb === 'korymbos' || garb === 'goth');
  const spec: CoinSpec = {
    metal, female, child: false,
    hair: female ? 'bun' : wrinkles >= 3 && garb === 'diadem' && h % 3 === 0 ? 'receding' : 'curls',
    beard: bearded, stubble: false,
    wrinkles: female ? (Math.min(wrinkles, 2) as CoinSpec['wrinkles']) : wrinkles,
    nose: (female ? h % 3 : h % 4) as CoinSpec['nose'],
    chin: ((h >> 3) % 3) as CoinSpec['chin'],
    brow: ((h >> 6) % 3) as CoinSpec['brow'],
    lips: ((h >> 9) & 1) === 1,
    thickNeck: !female && ((h >> 11) & 1) === 1,
    fat: false, gaunt: false,
    crown: def.id === 'carthage' ? 'laurel' : 'none',
    veiled: false, amulet: 'none', armour: false,
    legend: name.toUpperCase().replace(/U/g, 'V').replace(/J/g, 'I').replace(/\s+/g, '·'),
    garb,
  };
  const own = OWN_MINT.has(def.id) && !(def.id === 'galatians');
  const note = garb === 'celt' && female ? 'the long hair and the gold torc' : NOTE[garb ?? 'laurel'];
  const title = own
    ? `${name}, as ${female ? 'her' : 'his'} own coins show ${female ? 'her' : 'him'}: ${note}.`
    : `${name}, as Rome's coins and monuments show ${def.people}: ${note}.`;
  return { spec, title };
}

/** The coin of the ruler a power has this year, from the dated list or the name the game has given him. */
export function rulerCoin(def: PowerDef, name: string | undefined, year: number): ForeignCoin | undefined {
  const r = rulerIn(def, year);
  return foreignCoin(def, name, year, r && r.name === name ? r : undefined);
}
