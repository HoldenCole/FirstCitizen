// The small maps for a war in a life (R742): where a governor's own war was fought, for a province and an enemy that the great
// wars of Conquest do not tell. Six to nine real places each, in the years when they stood; what the engine makes of them (the
// armies, the officers, the enemy) is in engine/conquest/vita.ts. Read by a life only when its man chooses the map.
import type { Field, Rank } from './shape';

/** name, longitude, latitude, whose (0 yours, 1 the enemy's, 2 nobody's), rank, worth, ground, and the rest: p a port, d no water,
 *  l r t b where the name stands. */
export type Spot = readonly [name: string, lon: number, lat: number, of: 0 | 1 | 2, rank: Rank, worth: number, ground: Field, more?: string, folk?: string];
export interface Theatre {
  province: string; foe: RegExp; from: number; to: number;
  /** the seat of each side is its first place of rank 'seat' */
  spots: Spot[];
  /** pairs of places, by their order in the list */
  roads: [number, number][]; lanes?: [number, number][];
  /** the enemy's country, for his men's names and the map */ people: string;
  /** country that nobody holds */ bare: [number, number][];
}
export const THEATRES: readonly Theatre[] = [
  { province: 'hispania_citerior', foe: /celtiber|vaccae|numantin/i, from: -200, to: -133, people: 'Celtiberian',
    spots: [['Tarraco', 1.25, 41.12, 0, 'seat', 3, 'plain', 'pb'], ['Ilerda', 0.62, 41.62, 0, 'open', 1, 'river', 't'], ['Saguntum', -0.27, 39.68, 0, 'walls', 2, 'plain', 'pr'], ['Salduie', -0.88, 41.65, 0, 'open', 1, 'river', 't'],
      ['Segontia', -2.64, 41.07, 2, 'open', 1, 'hills', 'b', 'The Arevaci of Segontia'], ['Segeda', -1.53, 41.28, 1, 'open', 1, 'hills', 'b'], ['Numantia', -2.44, 41.81, 1, 'seat', 3, 'hills', 't'], ['Termes', -3.15, 41.37, 1, 'walls', 2, 'hills', 'l'], ['Pallantia', -4.53, 42.01, 1, 'walls', 2, 'plain', 't']],
    roads: [[0, 1], [1, 3], [0, 2], [2, 5], [3, 5], [3, 6], [5, 4], [5, 6], [4, 6], [4, 7], [6, 7], [6, 8], [7, 8]], bare: [[-5, 40], [-3.4, 39.5], [-3, 43.2], [1.5, 42.8]] },
  { province: 'hispania_citerior', foe: /cantabri|astur/i, from: -30, to: -19, people: 'Cantabrian',
    spots: [['Tarraco', 1.25, 41.12, 0, 'seat', 3, 'plain', 'pb'], ['Salduie', -0.88, 41.65, 0, 'open', 1, 'river', 'b'], ['Segisama', -4.04, 42.42, 0, 'walls', 2, 'plain', 'b'], ['Pallantia', -4.53, 42.01, 0, 'open', 1, 'plain', 'b'],
      ['Portus Blendium', -4.03, 43.42, 2, 'open', 1, 'hills', 'pt', 'The people of the coast'], ['Aracillum', -4.05, 43.0, 1, 'walls', 2, 'hills', 'r'], ['Vellica', -4.4, 42.75, 1, 'open', 1, 'hills', 'l'], ['Lancia', -5.43, 42.53, 1, 'seat', 3, 'hills', 'b'], ['Bergidum', -6.72, 42.6, 1, 'open', 1, 'forest', 'b']],
    roads: [[0, 1], [1, 2], [2, 3], [2, 6], [6, 5], [5, 4], [3, 7], [6, 7], [7, 8]], lanes: [[0, 4]], bare: [[-2, 43.2], [-3, 40.5], [-7, 41.2]] },
  { province: 'hispania_ulterior', foe: /lusitan/i, from: -200, to: -60, people: 'Lusitanian',
    spots: [['Corduba', -4.78, 37.88, 0, 'seat', 3, 'plain', 'b'], ['Hispalis', -5.98, 37.39, 0, 'walls', 2, 'river', 'b'], ['Gades', -6.29, 36.53, 0, 'walls', 2, 'plain', 'pb'], ['Castulo', -3.62, 38.03, 0, 'open', 1, 'hills', 't'],
      ['Conistorgis', -7.9, 38.02, 2, 'open', 1, 'plain', 'b', 'The Conii'], ['Ebora', -7.91, 38.57, 1, 'open', 1, 'hills', 't'], ['Olisipo', -9.14, 38.72, 1, 'walls', 2, 'river', 'pt'], ['Mons Herminius', -7.55, 40.35, 1, 'seat', 3, 'hills', 'r'], ['Talabriga', -8.5, 40.65, 1, 'open', 1, 'hills', 't']],
    roads: [[0, 1], [0, 3], [1, 2], [1, 4], [0, 5], [4, 5], [5, 6], [5, 7], [6, 8], [7, 8]], lanes: [[2, 6]], bare: [[-4, 40], [-5.5, 41], [-7, 41.6]] },
  { province: 'gallia_transalpina', foe: /arvern|allobrog/i, from: -125, to: -61, people: 'Gallic',
    spots: [['Massilia', 5.37, 43.3, 0, 'seat', 3, 'plain', 'pb'], ['Aquae Sextiae', 5.45, 43.53, 0, 'walls', 1, 'plain', 'r'], ['Nemausus', 4.36, 43.84, 0, 'open', 1, 'plain', 'l'], ['Narbo', 3.0, 43.18, 0, 'open', 2, 'plain', 'pb'],
      ['Arausio', 4.81, 44.14, 2, 'open', 1, 'river', 'r', 'The Cavares'], ['Vienna', 4.87, 45.52, 1, 'walls', 2, 'river', 'r'], ['Genava', 6.14, 46.2, 1, 'open', 1, 'hills', 't'], ['Gergovia', 3.12, 45.71, 1, 'seat', 3, 'hills', 'l'], ['Segodunum', 2.57, 44.35, 1, 'open', 1, 'hills', 'l']],
    roads: [[0, 1], [1, 2], [2, 3], [2, 4], [1, 4], [4, 5], [5, 6], [5, 7], [7, 8], [8, 3], [4, 7]], lanes: [[0, 3]], bare: [[1.2, 45.5], [7, 44.6], [2.2, 46.8], [5.4, 47]] },
  { province: 'gallia_transalpina', foe: /germans|chatti|franks|alamanni/i, from: -16, to: 378, people: 'German',
    spots: [['Mogontiacum', 8.27, 50.0, 0, 'seat', 3, 'river', 'b'], ['Ara Ubiorum', 6.96, 50.94, 0, 'walls', 2, 'river', 'l'], ['Vetera', 6.47, 51.64, 0, 'walls', 2, 'river', 'l'], ['Argentorate', 7.75, 48.58, 0, 'open', 1, 'river', 'l'],
      ['Aquae Mattiacae', 8.24, 50.3, 2, 'open', 1, 'hills', 'l', 'The Mattiaci'], ['Aliso', 7.18, 51.74, 1, 'open', 1, 'forest', 't'], ['Mattium', 9.25, 51.18, 1, 'seat', 3, 'hills', 't'], ['the Amisia', 8.3, 51.9, 1, 'open', 1, 'forest', 't'], ['the Moenus', 9.6, 50.0, 1, 'open', 1, 'forest', 'b']],
    roads: [[0, 1], [1, 2], [0, 3], [0, 4], [4, 6], [1, 4], [2, 5], [5, 7], [7, 6], [6, 8], [8, 0]], bare: [[5.2, 49.6], [10.4, 51.9], [9.6, 48.7]] },
  { province: 'macedonia', foe: /scordisc|thrac|dardan|maedi|bessi/i, from: -146, to: 46, people: 'Thracian',
    spots: [['Thessalonica', 22.94, 40.64, 0, 'seat', 3, 'plain', 'pb'], ['Amphipolis', 23.85, 40.82, 0, 'walls', 2, 'river', 'pb'], ['Philippi', 24.29, 41.01, 0, 'open', 1, 'plain', 'r'], ['Stobi', 21.97, 41.55, 0, 'open', 1, 'river', 'l'],
      ['Desudaba', 23.0, 41.75, 2, 'open', 1, 'hills', 'r', 'The people of Desudaba'], ['Scupi', 21.4, 42.0, 1, 'open', 1, 'plain', 'l'], ['Naissus', 21.9, 43.32, 1, 'walls', 2, 'river', 't'], ['Serdica', 23.32, 42.7, 1, 'seat', 3, 'plain', 't'], ['Philippopolis', 24.75, 42.15, 1, 'walls', 2, 'plain', 'r']],
    roads: [[0, 1], [1, 2], [0, 3], [3, 4], [1, 4], [3, 5], [5, 6], [6, 7], [4, 7], [7, 8], [2, 8]], bare: [[20.2, 41.2], [26, 41.6], [25.6, 43.4], [20.4, 43.4]] },
  { province: 'africa', foe: /numid|gaetul|jugurth|tacfarin/i, from: -150, to: 24, people: 'Numidian',
    spots: [['Utica', 10.06, 37.06, 0, 'seat', 3, 'plain', 'pt'], ['Hadrumetum', 10.64, 35.83, 0, 'walls', 2, 'plain', 'pr'], ['Vaga', 9.18, 36.73, 0, 'open', 2, 'plain', 'l'], ['Thapsus', 11.04, 35.62, 0, 'open', 1, 'plain', 'pb'],
      ['Sicca', 8.7, 36.18, 2, 'open', 1, 'hills', 't', 'The people of Sicca'], ['Zama Regia', 9.45, 35.9, 1, 'walls', 2, 'hills', 'b'], ['Thala', 8.67, 35.57, 1, 'open', 1, 'hills', 'r'], ['Theveste', 8.12, 35.4, 1, 'walls', 2, 'plain', 'l'], ['Capsa', 8.78, 34.42, 1, 'seat', 3, 'plain', 'db']],
    roads: [[0, 2], [0, 1], [1, 3], [2, 4], [4, 5], [1, 5], [4, 6], [5, 6], [6, 7], [7, 8], [6, 8], [3, 8]], bare: [[7.4, 36.5], [9.9, 34], [7.4, 34.2]] },
  { province: 'syria', foe: /parthia|persia/i, from: -64, to: 400, people: 'Parthian',
    spots: [['Antioch', 36.16, 36.2, 0, 'seat', 3, 'river', 'b'], ['Zeugma', 37.88, 37.06, 0, 'walls', 2, 'river', 't'], ['Beroea', 37.16, 36.2, 0, 'open', 1, 'plain', 'b'], ['Apamea', 36.4, 35.42, 0, 'open', 1, 'plain', 'l'],
      ['Edessa', 38.79, 37.16, 2, 'open', 1, 'hills', 't', 'The people of Osrhoene'], ['Carrhae', 39.03, 36.86, 1, 'walls', 2, 'plain', 'dr'], ['Nicephorium', 39.0, 35.95, 1, 'open', 1, 'plain', 'b'], ['Resaina', 40.07, 36.85, 1, 'open', 1, 'plain', 'b'], ['Nisibis', 41.22, 37.07, 1, 'seat', 3, 'plain', 't']],
    roads: [[0, 2], [2, 1], [0, 3], [2, 3], [1, 4], [4, 5], [2, 6], [5, 6], [5, 7], [6, 7], [7, 8], [4, 8]], bare: [[36.6, 38], [38.6, 34.9], [41, 35.6]] },
  { province: 'cilicia', foe: /isaur|pirate|cietae/i, from: -102, to: 368, people: 'Isaurian',
    spots: [['Tarsus', 34.9, 36.92, 0, 'seat', 3, 'plain', 'pt'], ['Mopsuestia', 35.62, 36.96, 0, 'open', 1, 'river', 't'], ['Corycus', 34.15, 36.46, 0, 'walls', 2, 'hills', 'pr'], ['Seleucia', 33.93, 36.38, 0, 'open', 1, 'river', 'pb'],
      ['Iconium', 32.48, 37.87, 2, 'open', 1, 'plain', 't', 'The people of Iconium'], ['Laranda', 33.22, 37.18, 1, 'open', 1, 'plain', 'r'], ['Isaura', 32.35, 37.2, 1, 'seat', 3, 'hills', 'l'], ['Coracesium', 32.0, 36.54, 1, 'walls', 2, 'hills', 'pl'], ['Anemurium', 32.8, 36.02, 1, 'open', 1, 'hills', 'pb']],
    roads: [[0, 1], [0, 2], [2, 3], [3, 5], [5, 6], [5, 4], [4, 6], [6, 7], [7, 8], [8, 3]], lanes: [[2, 8], [2, 7]], bare: [[34.2, 37.9], [31.4, 37.5]] },
  { province: 'sicilia', foe: /slave/i, from: -140, to: -70, people: 'Rebel',
    spots: [['Syracuse', 15.29, 37.08, 0, 'seat', 3, 'plain', 'pr'], ['Messana', 15.55, 38.19, 0, 'walls', 2, 'hills', 'pt'], ['Agrigentum', 13.58, 37.31, 0, 'open', 1, 'hills', 'pb'], ['Lilybaeum', 12.44, 37.8, 0, 'walls', 2, 'plain', 'pl'], ['Panormus', 13.36, 38.12, 0, 'open', 1, 'plain', 'pt'],
      ['Catana', 15.09, 37.5, 2, 'open', 1, 'plain', 'pr', 'The people of Catana'], ['Tauromenium', 15.29, 37.85, 1, 'walls', 2, 'hills', 'pr'], ['Morgantina', 14.48, 37.43, 1, 'open', 1, 'hills', 'b'], ['Enna', 14.28, 37.57, 1, 'seat', 3, 'hills', 't']],
    roads: [[0, 5], [5, 6], [6, 1], [0, 7], [5, 7], [7, 8], [8, 2], [2, 3], [3, 4], [4, 8], [1, 4]], lanes: [[0, 1], [0, 2]], bare: [] },
  { province: 'britannia', foe: /brigant|caledon|pict/i, from: 71, to: 400, people: 'Caledonian',
    spots: [['Eboracum', -1.08, 53.96, 0, 'seat', 3, 'plain', 'r'], ['Deva', -2.89, 53.19, 0, 'walls', 2, 'river', 'pb'], ['Isurium', -1.38, 54.09, 0, 'open', 1, 'plain', 'l'], ['Luguvalium', -2.94, 54.9, 0, 'open', 1, 'river', 'pl'],
      ['Corstopitum', -2.02, 54.97, 2, 'open', 1, 'river', 'r', 'The Textoverdi'], ['Trimontium', -2.7, 55.6, 1, 'open', 1, 'hills', 'r'], ['the Bodotria', -3.8, 56.05, 1, 'open', 1, 'river', 'pl'], ['the Tavus', -3.4, 56.5, 1, 'walls', 2, 'river', 'l'], ['Mons Graupius', -2.55, 57.25, 1, 'seat', 3, 'hills', 't']],
    roads: [[0, 2], [0, 1], [2, 4], [1, 3], [3, 4], [4, 5], [3, 5], [5, 6], [6, 7], [7, 8]], lanes: [[1, 3], [3, 6]], bare: [[-4.6, 57.4], [-5, 55.2], [-0.4, 53.2]] },
  { province: 'pannonia', foe: /marcoman|quadi|iazyg|sarmat|vandal/i, from: 9, to: 400, people: 'Marcomannic',
    spots: [['Carnuntum', 16.92, 48.11, 0, 'seat', 3, 'river', 'l'], ['Savaria', 16.62, 47.23, 0, 'open', 1, 'plain', 'b'], ['Brigetio', 18.12, 47.73, 0, 'walls', 2, 'river', 'b'], ['Aquincum', 19.04, 47.5, 0, 'walls', 2, 'river', 'b'],
      ['Vindobona', 16.37, 48.3, 0, 'open', 1, 'river', 'l'], ['Celemantia', 18.2, 47.95, 1, 'open', 1, 'plain', 'r'], ['Laugaricio', 18.04, 48.89, 1, 'walls', 2, 'forest', 't'], ['Eburodunum', 16.6, 49.2, 1, 'seat', 3, 'hills', 't'], ['the Marus', 17.0, 48.65, 2, 'open', 1, 'plain', 'r', 'The Quadi of the Marus']],
    roads: [[0, 1], [0, 4], [1, 2], [0, 2], [2, 3], [2, 5], [3, 5], [5, 6], [0, 8], [4, 7], [8, 7], [8, 6], [6, 7]], bare: [[15.2, 47.4], [19.8, 48.6], [15.2, 48.9]] },
  { province: 'moesia', foe: /dacian|goth|carpi|bastarn|roxolan|sarmat|costoboc/i, from: 6, to: 400, people: 'Transdanubian',
    spots: [['Novae', 25.38, 43.61, 0, 'seat', 3, 'river', 'b'], ['Oescus', 24.48, 43.7, 0, 'walls', 1, 'river', 'b'], ['Ratiaria', 22.9, 43.82, 0, 'open', 1, 'river', 'b'], ['Durostorum', 27.27, 44.12, 0, 'walls', 2, 'river', 'b'], ['Tomis', 28.65, 44.17, 0, 'open', 1, 'plain', 'pb'],
      ['Drobeta', 22.66, 44.63, 2, 'open', 1, 'river', 'l', 'The people of the Iron Gates'], ['Buridava', 24.3, 44.95, 1, 'open', 1, 'river', 'l'], ['Piroboridava', 27.35, 45.85, 1, 'seat', 3, 'river', 't'], ['the Hierasus', 27.3, 45.2, 1, 'open', 1, 'plain', 'l'], ['Cumidava', 25.5, 45.65, 1, 'walls', 2, 'forest', 't']],
    roads: [[0, 1], [1, 2], [0, 3], [3, 4], [2, 5], [5, 6], [1, 6], [6, 9], [9, 7], [3, 8], [8, 7], [0, 6]], bare: [[23, 46.3], [29, 46], [21.8, 42.9]] },
  { province: 'aegyptus', foe: /blemmy|ethiop/i, from: -30, to: 400, people: 'Nubian',
    spots: [['Ptolemais', 31.8, 26.48, 0, 'seat', 3, 'river', 'l'], ['Coptos', 32.8, 26.0, 0, 'walls', 2, 'river', 'r'], ['Diospolis', 32.64, 25.7, 0, 'open', 1, 'river', 'l'], ['Syene', 32.9, 24.09, 0, 'open', 1, 'river', 'r'],
      ['Berenice', 35.47, 23.91, 2, 'open', 1, 'plain', 'pt', 'The people of Berenice'], ['Talmis', 32.77, 23.55, 1, 'walls', 2, 'river', 'l'], ['Pselchis', 32.75, 23.18, 1, 'open', 1, 'river', 'l'], ['Premnis', 32.0, 22.66, 1, 'seat', 3, 'hills', 'l']],
    roads: [[0, 1], [1, 2], [2, 3], [1, 4], [3, 4], [3, 5], [5, 6], [6, 7]], bare: [[30.4, 24.5], [34, 22.6], [30.4, 26.4]] },
  // Josephus, Jewish War 4.410-450, 486-490 (Gadara, Antipatris, Jericho, the ring about Jerusalem, in the spring of 68), 4.529 (Hebron), 4.399 (Masada), 3.9-28 (Ascalon)
  { province: 'syria', foe: /jewish/i, from: 66, to: 73, people: 'Judaean',
    spots: [['Caesarea', 34.89, 32.5, 0, 'seat', 3, 'plain', 'pl'], ['Ptolemais', 35.07, 32.92, 0, 'walls', 2, 'plain', 'pt'], ['Scythopolis', 35.5, 32.5, 0, 'open', 1, 'river', 'r'], ['Antipatris', 34.93, 32.1, 1, 'open', 1, 'plain', 'l'],
      ['Ascalon', 34.55, 31.66, 2, 'walls', 1, 'plain', 'pl', 'The people of Ascalon'], ['Gadara', 35.73, 32.04, 1, 'walls', 2, 'hills', 'r'], ['Jericho', 35.44, 31.87, 1, 'open', 1, 'plain', 'r'], ['Jerusalem', 35.23, 31.78, 1, 'seat', 3, 'hills', 'l'], ['Hebron', 35.1, 31.53, 1, 'open', 1, 'hills', 'l'], ['Masada', 35.35, 31.32, 1, 'walls', 1, 'hills', 'dr']],
    roads: [[0, 1], [0, 2], [1, 2], [0, 3], [2, 5], [2, 6], [5, 6], [3, 7], [3, 4], [4, 8], [6, 7], [7, 8], [8, 9]], lanes: [[0, 4]], bare: [[35.95, 31.4], [34.5, 31.2]] },
];
export const theatreFor = (province: string, foe: string, year: number): Theatre | undefined => THEATRES.find((t) => t.province === province && t.foe.test(foe) && year >= t.from && year <= t.to);
/** The actions of a campaign that is fought month by month: they wait while the war is on the map (engine/actions.ts). Here, in a leaf. */
export const ON_MAP = new Set(['give_battle', 'campaign_march', 'campaign_siege', 'campaign_storm', 'campaign_forage', 'winter_quarters', 'levy_auxiliaries']);
