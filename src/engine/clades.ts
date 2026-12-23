// Disasters lived from the line (R529). When a man of the ranks stands in one of Rome's great dated defeats, the day is
// not the four-button fight of a skirmish but a set piece in beats, each with its own words and choices, shown as a
// crisis scene. engine/histwars.ts queues the soldier's fight for a lost chapter (soldier_fight, with hw/ch/good); this
// module, called from engine/soldier.ts soldierMonthly the same month (after captivitasMonthly), takes that fight over,
// and the rout scene with it (engine/captivitas.ts capt_rout), since the set piece tells its own rout. A day Rome won
// in this game (good = 1), or one fought out of its year, keeps the ordinary fight. Teutoburg has no war of its own in
// data/histwars.ts: it comes on its date to a soldier of the Rhine army.
// Every other named battle the player fights in the ranks (Into the Line), the rout, and the commander's chapters are
// given the crisis-scene head too (their own heading, "The Battle"), and the end of a war he served in or commanded, won
// or lost, is a scene of its own (clades_war_end).
// Sources:
// - Mancinus, 137 BC: on a false rumour that the Cantabri and Vaccaei were coming he put out the fires and fled by
//   night to the old camp of Nobilior, a place without defences, and was surrounded at dawn (Appian, Iberica 80); the
//   Numantines would treat only with his quaestor Tiberius Gracchus, for his father's sake; twenty thousand citizens
//   were saved, besides slaves and followers; the Numantines plundered the camp, and Gracchus rode back for his
//   account books, was feasted and took only incense (Plutarch, Tiberius Gracchus 5–6). Mancinus was handed over
//   naked, his hands bound, and the Numantines would not take him: "a public breach of faith is not washed out with
//   one man's blood" (Velleius 2.1.5; Appian, Iberica 83; Cicero, de officiis 3.109); the soldiers' kin loved Gracchus
//   for it (Tiberius Gracchus 7).
// - Arausio, 6 October 105 BC, "the day before the Nones of October" (Plutarch, Lucullus 27.7): the proconsul Caepio
//   would not join the consul Mallius, a new man, camped apart and attacked alone; both armies were destroyed, 80,000
//   soldiers and 40,000 followers (Livy, Periochae 67; Dio fr. 91; Orosius 5.16.1–4). Sertorius swam the Rhône wounded,
//   in his breastplate and with his shield (Plutarch, Sertorius 3.1). The Cimbri tore the clothes, threw the gold and
//   silver into the river, hacked the armour, drowned the horses and hanged the prisoners (Orosius 5.16.5–6).
// - Carrhae, 53 BC: Crassus came out in a black cloak, the standards would hardly come out of the ground, and he marched
//   on from the Balissus without rest (Plutarch, Crassus 23); the drums, the armour under the cloaks, the arrows through
//   shields, the camels with more arrows, Publius' charge with 1,300 horse, 500 archers and 8 cohorts and his head on a
//   spear (23–26); the night retreat leaving 4,000 wounded, Cassius riding off with 500 horse, the parley and the death
//   (27–31).
// - Teutoburg, AD 9: Varus held court like a praetor in a quiet province (Velleius 2.117.4; Dio 56.18); Segestes warned
//   him at dinner to put Arminius in chains (Velleius 2.118.4; Tacitus, Annals 1.55); the march through forest, rain and
//   wind, the burned wagons, the third day (Dio 56.20–21); Numonius Vala fled with the horse and was cut down; Varus
//   killed himself; the camp prefect Ceionius surrendered (Velleius 2.119); an eagle-bearer hid his eagle in his belt
//   and sank into the marsh (Florus 2.30.38); Caedicius brought the garrison of Aliso out by night (Dio 56.22.2a;
//   Velleius 2.120.4); the tribunes and first centurions died at altars in the groves (Tacitus, Annals 1.61); "Quinctilius
//   Varus, give me back my legions" (Suetonius, Augustus 23).
// - Cannae, 216 BC: the red tunic over the consul's tent (Livy 22.45.5), the wind Volturnus blowing dust into Roman faces
//   (22.46.9), the crescent, the Africans turning in, the five hundred Numidians who feigned surrender (22.47–48;
//   Polybius 3.115–116); Tuditanus leading the men of the lesser camp through to Canusium, and the dead found the next
//   day with their heads in the earth (Livy 22.50–51); a soldier's will made in the battle line (testamentum in
//   procinctu: Gaius, Institutes 2.101).
// - Abritus, AD 251: an arrow killed Decius' son before the battle, and Decius told the soldiers the loss of one soldier
//   was a small thing (Jordanes, Getica 103; Aurelius Victor 29.5); Gallus advised the attack across the marsh, Decius'
//   body was never found, Gallus let the Goths go with their plunder and prisoners and promised them gold (Zosimus
//   1.23–24; Lactantius, On the Deaths of the Persecutors 4.3).
import { falls } from './vitaeState';
import type { GameState, Person } from './types';
import { PROVINCES, provinceNameIn } from '../data/world';
import { HIST_BY_ID } from '../data/histwars';
import { EVENTS, type EventDef, type EventOption } from './events';
import { ARCS } from './arcs';
import { CAPTORS, captive, takeCaptive } from './captivitas';
import { chance, clamp, rand } from './rng';
import * as fx from './effects';
import { addOpinion, applyWorldDeltas, log, player, shortName, yearLabel } from './util';
import { absMonth } from './courts';
import { playerDies } from './family';
import { heirNote } from './heirNote';
import { loseComrade } from './contubernium';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;

// —— the disasters ——
export interface CladesDef { key: string; title: string; hw?: string; ch?: string; year: number; month?: number; prov: string; first: string; beats: number }
export const CLADES: Record<string, CladesDef> = {
  mancinus: { key: 'mancinus', title: 'The Treaty of Mancinus', hw: 'numantia', ch: 'treaty', year: -137, prov: 'hispania_citerior', first: 'clades_mancinus_1', beats: 3 },
  cannae: { key: 'cannae', title: 'Cannae', hw: 'hannibal', ch: 'cannae', year: -216, prov: 'italia', first: 'clades_cannae_1', beats: 3 },
  arausio: { key: 'arausio', title: 'Arausio', hw: 'cimbri', ch: 'arausio', year: -105, prov: 'gallia_transalpina', first: 'clades_arausio_1', beats: 3 },
  carrhae: { key: 'carrhae', title: 'Carrhae', hw: 'carrhae', ch: 'carrhae', year: -53, prov: 'syria', first: 'clades_carrhae_1', beats: 3 },
  varus: { key: 'varus', title: 'The Teutoburg Forest', year: 9, month: 8, prov: 'gallia_transalpina', first: 'clades_varus_1', beats: 3 },
  abritus: { key: 'abritus', title: 'The Marsh at Abritus', hw: 'goths', ch: 'abritus', year: 251, prov: 'moesia', first: 'clades_abritus_1', beats: 3 },
};
const BY_CHAPTER: Record<string, string> = Object.fromEntries(Object.values(CLADES).filter((d) => d.hw).map((d) => [`${d.hw}.${d.ch}`, d.key]));

// The crisis-scene head (ui/App.tsx SceneHead) reads its small heading from ARCS. These entries never start on their
// own (start is false; their one stage is never due): they only name the heading.
const NEVER = { year: 99_999, month: 0, present: () => false, absent: () => '' };
for (const d of Object.values(CLADES)) ARCS[`clades_${d.key}`] = { id: `clades_${d.key}`, title: d.title, start: () => false, stages: [{ ...NEVER, eventId: d.first }] };
ARCS.clades_battle = { id: 'clades_battle', title: 'The Battle', start: () => false, stages: [{ ...NEVER, eventId: 'soldier_battle' }] };
ARCS.clades_war = { id: 'clades_war', title: 'The War Is Over', start: () => false, stages: [{ ...NEVER, eventId: 'clades_war_end' }] };
const tag = (key: string, stage: number, of = 3) => ({ id: `clades_${key}`, stage, of });

// Teutoburg's captors: Augustus forbade the men ransomed by their kin to come back into Italy (Dio 56.22.4); others were
// freed forty years on (Tacitus, Annals 12.27). Added to the captors' table (engine/captivitas.ts) from here.
CAPTORS.varus ??= {
  who: 'the Cherusci', camp: 'a village of the Cherusci beyond the Visurgis', held: 'gallia_transalpina', ransom: 'house', price: 600, escape: 10, peace: false, maxYears: 7,
};

// —— helpers ——
const sol = (s: GameState) => s.player.soldier;
const inLine = (s: GameState) => !!player(s)?.alive && !!sol(s) && !captive(s);
const living = (s: GameState, key: string): Person | undefined => Object.values(s.people).find((p) => p.alive && p.hist === key);
function renown(s: GameState, n: number): string { const x = sol(s); if (!x) return ''; x.renown += n; return `renown +${n}`; }
function regard(s: GameState, n: number): string { const x = sol(s); if (!x) return ''; x.regard = clamp(x.regard + n, 0, 100); return `officers' regard ${n > 0 ? '+' : '−'}${Math.abs(n)}`; }
function bond(s: GameState, n: number): string { const x = sol(s); if (!x) return ''; x.bond = clamp(x.bond + n, 0, 100); return `bond with your tentmates ${n > 0 ? '+' : '−'}${Math.abs(n)}`; }
/** the next beat comes straight after this one */
function next(s: GameState, c: Ctx, id: string, extra: Ctx = {}): void { s.pending.unshift({ eventId: id, ctx: { ...c, ...extra } }); }
function remember(s: GameState, line: string): void { s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} ${line}`); }
/** a beat whose title and text are its own, shown as a stage of its disaster */
function beat(id: string, key: string, stage: number, title: string, text: (s: GameState, c: Ctx) => string, options: EventOption[], image = '⚔'): EventDef {
  return { id, image, arc: tag(key, stage, CLADES[key].beats), title: () => title, valid: inLine, text, options };
}
const rankLine = (s: GameState) => { const r = sol(s)?.rank ?? 0; return r >= 3 ? 'Your century is looking to you.' : 'The men of your tent are around you.'; };
const money = (s: GameState, n: number) => fx.money(s, -Math.min(Math.max(0, Math.round(s.player.money)), n));

// —— taking the day over ——
/** Run each month from soldierMonthly (after histwars and captivitas have queued the day): a lost dated chapter the
 *  soldier stands in becomes its set piece; any other named battle gets the battle head; Teutoburg comes on its date. */
/** The news of the day goes round when the day is over, not before the man in the line has lived it: its line waits a month. */
function holdNews(s: GameState, d: CladesDef): void {
  const title = CLADES_TITLES[d.key] ?? '';
  let i = s.log.length - 1;
  while (i >= 0 && !(s.log[i].year === s.year && s.log[i].month === s.month && s.log[i].kind === 'bad' && s.log[i].text.startsWith(`${title}: `))) i--;
  if (title && i >= 0) s.sflags.cladesNews = s.log.splice(i, 1)[0].text;
}
function tellNews(s: GameState): void {
  if (!s.sflags.cladesNews || s.pending.some((e) => e.eventId.startsWith('clades_'))) return;
  log(s, s.sflags.cladesNews, 'bad');
  delete s.sflags.cladesNews;
}
/** the title each disaster's day bears in its war (data/histwars.ts), as its news begins */
const CLADES_TITLES: Record<string, string> = Object.fromEntries(Object.values(CLADES).filter((d) => d.hw).map((d) => [d.key, HIST_BY_ID[d.hw!]?.chapters.find((c) => c.id === d.ch)?.title ?? '']));
let tagged = false;
export function cladesMonthly(s: GameState): void {
  if (!tagged) { tagged = true; tagBattles(); } // the commander's chapters register in engine/histwars.ts, which may load after this file
  warEnds(s);
  tellNews(s);
  const x = sol(s);
  if (!x || !player(s).alive || captive(s)) return;
  for (let i = 0; i < s.pending.length; i++) {
    const p = s.pending[i];
    if (p.eventId !== 'soldier_fight' || !p.ctx.hw) continue;
    const key = BY_CHAPTER[`${p.ctx.hw}.${p.ctx.ch}`];
    const d = key ? CLADES[key] : undefined;
    const ok = d && Number(p.ctx.good) === 0 && !p.ctx.again && s.year === d.year && x.province === d.prov && !s.flags[`clades_${key}`]
      && !(key === 'cannae' && s.flags.cannaeArmy); // the officer at Cannae has the arc's own field scene (engine/arcCannae.ts)
    if (d && ok) {
      s.flags[`clades_${key}`] = 1;
      s.flags.campLost = s.year; // engine/season.ts: nothing to share out this autumn
      holdNews(s, d);
      s.pending[i] = { eventId: d.first, ctx: { war: String(p.ctx.war ?? ''), hw: String(p.ctx.hw), ch: String(p.ctx.ch), ...Object.fromEntries(['day', 'gen', 'genId'].filter((k) => p.ctx[k] !== undefined).map((k) => [k, p.ctx[k]])) } };
      s.pending = s.pending.filter((e) => !(e.eventId === 'capt_rout' && e.ctx.hw === p.ctx.hw && e.ctx.ch === p.ctx.ch));
    } else s.pending[i] = { eventId: 'soldier_battle', ctx: p.ctx }; // a named day: the same fight, as a scene
  }
  // Teutoburg, September AD 9, for a man of the Rhine army
  const v = CLADES.varus;
  if (s.year === v.year && s.month === v.month && x.province === v.prov && !s.flags.clades_varus) {
    s.flags.clades_varus = 1;
    s.pending.unshift({ eventId: v.first, ctx: { day: absMonth(s) } });
  }
  // a year after the treaty, Mancinus is brought to the gates
  if (s.flags.cladesMancinusAt !== undefined && absMonth(s) >= s.flags.cladesMancinusAt) {
    delete s.flags.cladesMancinusAt;
    if (x.province === 'hispania_citerior') s.pending.push({ eventId: 'clades_mancinus_3', ctx: {} });
  }
}

// ═══ Mancinus, 137 BC ═══
const MANC = { keepDc: 9, keepRenown: 3, keepRegard: 3, keepLost: 80, keepHurt: -6, carryBond: 8, carryHealth: -6, carryStress: 4, dropMoney: 40, dropRegard: -2,
  swearStress: -8, baggage: 50, escortDig: 2, escortTib: 15, conquerRegard: 4, conquerBond: -4, conquerStress: 4,
  incenseDig: 3, incenseTib: 10, purse: 50, swordMartial: 1,
  cloakStress: -6, cloakRegard: -3, watchStress: 3, sayBond: 4, sayTib: 10 } as const;
const tibName = (s: GameState) => (living(s, 'tiberius') ? 'Tiberius Gracchus' : 'the quaestor');
const mancinusDone = (s: GameState, line: string) => { s.flags.cladesMancinusAt = absMonth(s) + 12; remember(s, line); };
const EV: Record<string, EventDef> = {};
EV.clades_mancinus_1 = beat('clades_mancinus_1', 'mancinus', 1, 'Fires Out',
  (s) => `The rumour came at dusk: the Cantabri and the Vaccaei are marching to help Numantia. The consul Mancinus believes it. There is no trumpet. The order goes from tent to tent in whispers: put out the fires, leave the tents standing, march.\n\nAll night the army stumbles through the hills without a light. At dawn it is in the old camp where Nobilior wintered years ago, a hollow with a broken rampart and no spring, and the Numantines are on every ridge around it. ${rankLine(s)}`,
  [
    { label: 'Keep your men together in the dark.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', MANC.keepDc))}: renown +${MANC.keepRenown}, officers' regard +${MANC.keepRegard}; otherwise you lose your pack in a ravine (up to −${MANC.keepLost} denarii) and are hurt (health ${MANC.keepHurt})`,
      effect: (s, c) => { next(s, c, 'clades_mancinus_2'); return fx.roll(s, fx.checkChance(s, 'martial', MANC.keepDc))
        ? fx.join('You go down the line all night with a hand on each man\'s shoulder, and not one of yours is missing at dawn', renown(s, MANC.keepRenown), regard(s, MANC.keepRegard))
        : fx.join('Your pack goes over the edge of a ravine with your savings in it, and you nearly follow it', money(s, MANC.keepLost), fx.health(s, MANC.keepHurt)); } },
    { label: 'Carry a lame tentmate on your back.', hint: () => `Bond +${MANC.carryBond}; health ${MANC.carryHealth}, stress +${MANC.carryStress}`,
      effect: (s, c) => { next(s, c, 'clades_mancinus_2'); return fx.join('He weighs more than your pack and your shield together. You do not put him down', bond(s, MANC.carryBond), fx.health(s, MANC.carryHealth), fx.stress(s, MANC.carryStress)); } },
    { label: 'Throw away your pack and keep up.', hint: () => `−${MANC.dropMoney} denarii of kit; officers' regard ${MANC.dropRegard}`,
      effect: (s, c) => { next(s, c, 'clades_mancinus_2'); return fx.join('The spade, the stakes and the cooking pot go into the dark. The centurion sees', money(s, MANC.dropMoney), regard(s, MANC.dropRegard)); } },
  ]);
EV.clades_mancinus_2 = beat('clades_mancinus_2', 'mancinus', 2, 'The Quaestor\'s Word',
  (s) => `Three days in the hollow. The water is gone, and men lick the dew off their shields at dawn. Mancinus sends envoys to the Numantines, and the Numantines send them back: they will treat with no Roman but one. ${living(s, 'tiberius') ? 'His quaestor, Tiberius Gracchus, not yet thirty, whose father made the one treaty with the Celtiberians that they say Rome ever kept.' : 'His quaestor, the son of a man whose word the Celtiberians once trusted.'}\n\nThe quaestor goes down the hill alone and comes back up it at dusk with terms. The army marches out with its lives, twenty thousand citizens and all the slaves and followers besides. The camp and everything in it stays. The Numantines are already at the baggage, and ${tibName(s) === 'the quaestor' ? 'his' : 'Gracchus\''} account books with it.`,
  [
    { label: 'Swear to the treaty with the rest.', hint: () => `Stress ${MANC.swearStress}; your savings stay with the baggage (up to −${MANC.baggage} denarii)`,
      effect: (s) => { mancinusDone(s, 'marched out of the hollow before Numantia under the treaty of Mancinus.'); return fx.join('You raise your hand with twenty thousand others and swear by gods the Numantines do not know. Then you walk out between their spears, alive', fx.stress(s, MANC.swearStress), money(s, MANC.baggage)); } },
    { label: 'Ride with the quaestor when he goes back for his books.', hint: (s) => `Dignitas +${MANC.escortDig}${living(s, 'tiberius') ? `; Tiberius Gracchus' opinion +${MANC.escortTib}` : ''}; a night in Numantia`,
      effect: (s, c) => { const t = living(s, 'tiberius'); if (t) addOpinion(t, MANC.escortTib, 'you rode with me into Numantia'); next(s, c, 'clades_mancinus_feast'); return fx.join(`Four of you ride down after ${tibName(s)} to the gates of the town that has just beaten you`, fx.dignitas(s, MANC.escortDig), t ? `Gracchus' opinion +${MANC.escortTib}` : ''); } },
    { label: 'Say aloud that a Roman conquers or dies.', hint: () => `Officers' regard +${MANC.conquerRegard}; bond ${MANC.conquerBond}; stress +${MANC.conquerStress}; your savings stay with the baggage (up to −${MANC.baggage} denarii)`,
      effect: (s) => { mancinusDone(s, 'marched out under the treaty of Mancinus, and said aloud that it shamed Rome.'); return fx.join('The old centurions nod. Your tentmates, who want to see their mothers, do not. You march out with the rest', regard(s, MANC.conquerRegard), bond(s, MANC.conquerBond), fx.stress(s, MANC.conquerStress), money(s, MANC.baggage)); } },
  ]);
EV.clades_mancinus_feast = beat('clades_mancinus_feast', 'mancinus', 2, 'Dinner in Numantia',
  (s) => `The Numantines open the gate to ${tibName(s)} as if he were a guest-friend. They set out a dinner, give him back his tablets, and beg him to take anything he likes from the spoil of the Roman camp. It is piled in the square: armour, silver cups, mules, your own army's baggage.\n\nThe quaestor takes only a little incense, for the public sacrifices. They are looking at you.`,
  [
    { label: 'Take nothing but incense, as he did.', hint: (s) => `Dignitas +${MANC.incenseDig}${living(s, 'tiberius') ? `; Gracchus' opinion +${MANC.incenseTib}` : ''}`,
      effect: (s) => { const t = living(s, 'tiberius'); if (t) addOpinion(t, MANC.incenseTib, 'he took nothing at Numantia'); mancinusDone(s, `rode into Numantia with ${tibName(s)} after the treaty of Mancinus, and took nothing.`); return fx.join('The Numantine elders say something to each other. The interpreter will not translate it, but they are smiling', fx.dignitas(s, MANC.incenseDig), t ? `Gracchus' opinion +${MANC.incenseTib}` : ''); } },
    { label: 'Take back your own savings from the pile.', hint: () => `+${MANC.purse} denarii`,
      effect: (s) => { mancinusDone(s, 'rode into Numantia after the treaty of Mancinus.'); return fx.join('Your purse is there, with your name scratched on it. A Numantine hands it to you with a bow', fx.money(s, MANC.purse)); } },
    { label: 'Take a Celtiberian sword, to learn from it.', hint: () => `Martial +${MANC.swordMartial}`,
      effect: (s) => { mancinusDone(s, 'rode into Numantia after the treaty of Mancinus, and came out with a Celtiberian sword.'); return fx.join('Their smiths fold the iron and bury it a year in the earth, they say, until only the hardest is left. You spend the winter learning its balance', fx.improve(s, 'martial', MANC.swordMartial)); } },
  ]);
EV.clades_mancinus_3 = beat('clades_mancinus_3', 'mancinus', 3, 'Before the Gates',
  (s) => `A year on. The Senate would not keep the treaty, and to free Rome of the oath it has sent Mancinus back to be handed over. You are on the guard that takes him to Numantia. At dawn the fetial priest leads him to the gate stripped to his tunic, his hands bound behind him.\n\nThe Numantines will not take him. "A breach of faith by a whole people," their herald calls down, "is not washed out with one man's blood." All day the old consul stands before the gate, and no one comes for him.${living(s, 'tiberius') ? ' In Rome, they say, the kin of the men he brought home bless the name of Tiberius Gracchus.' : ''}`,
  [
    { label: 'At dusk, take him your cloak.', hint: () => `Stress ${MANC.cloakStress}; officers' regard ${MANC.cloakRegard}`,
      effect: (s) => fx.join('He takes it without a word. In the morning the tribune leads him back to the camp, and someone has told the tribune whose cloak it is', fx.stress(s, MANC.cloakStress), regard(s, MANC.cloakRegard)) },
    { label: 'Stand your watch and say nothing.', hint: () => `Stress +${MANC.watchStress}`,
      effect: (s) => fx.join('You watch the sun go across the sky over him. It is a long day', fx.stress(s, MANC.watchStress)) },
    { label: 'Say among the men that the quaestor saved twenty thousand of you.', hint: (s) => `Bond +${MANC.sayBond}${living(s, 'tiberius') ? `; Gracchus' opinion +${MANC.sayTib}` : ''}`,
      effect: (s) => { const t = living(s, 'tiberius'); if (t) addOpinion(t, MANC.sayTib, 'he spoke for my treaty among the soldiers'); return fx.join('By night every fire in the camp is saying it', bond(s, MANC.sayBond), t ? `Gracchus' opinion +${MANC.sayTib}` : ''); } },
  ]);

// ═══ Cannae, 216 BC (the ranks; the officer's field is engine/arcCannae.ts) ═══
const CANN = { strapsStress: -2, besideBond: 5, willStress: -6, pushDeath: 0.35, pushRenown: 6, pushHurt: -18, turnDc: 11, turnRenown: 5, turnHurt: -10, turnBad: -22, dragBond: 6, dragHurt: -8,
  breakDc: 10, breakRenown: 5, breakHurt: -8, hideDc: 10, hideStress: 15, straps: 0.1 } as const;
EV.clades_cannae_1 = beat('clades_cannae_1', 'cannae', 1, 'The Red Tunic',
  (s) => `At first light a red tunic hangs over the consul's tent: the signal for battle. It is ${living(s, 'varro') ? 'Varro\'s' : 'the other consul\'s'} day to command, and he means to use it. Eight legions cross the Aufidus and form on the plain, deeper than any line Rome has ever drawn up, the maniples packed so close that the men can hardly turn.\n\nThe wind they call Volturnus is getting up, and it is blowing dust into your faces. Across the plain Hannibal's Gauls and Spaniards are bare to the waist. ${rankLine(s)}`,
  [
    { label: 'Check your straps and fill your water-skin.', hint: () => `Stress ${CANN.strapsStress}; later, ${pct(CANN.straps)} better odds of getting out`, effect: (s, c) => { next(s, c, 'clades_cannae_2', { prep: 1 }); return fx.join('Small things, done well. Your hands stop shaking', fx.stress(s, CANN.strapsStress)); } },
    { label: 'Trade places to stand beside your tentmates.', hint: () => `Bond +${CANN.besideBond}`, effect: (s, c) => { next(s, c, 'clades_cannae_2'); return fx.join('The optio lets it pass. Whatever happens now, it happens to the eight of you together', bond(s, CANN.besideBond)); } },
    { label: 'Make your will before witnesses in the line.', hint: () => `Stress ${CANN.willStress}`, effect: (s, c) => { next(s, c, 'clades_cannae_2'); return fx.join('You say it aloud to the three men beside you, as soldiers may before a battle: the farm to your brother, the cloak to the man on your left. They say theirs to you', fx.stress(s, CANN.willStress)); } },
  ]);
EV.clades_cannae_2 = beat('clades_cannae_2', 'cannae', 2, 'The Ring',
  () => 'Hannibal\'s centre bows back before the legions like a sail filling, and the legions press into it, deeper and deeper, cheering. Then the cheering stops. On both flanks the African infantry, in Roman armour taken at the Trebia, have turned inward. Five hundred Numidians who gave themselves up an hour ago have drawn swords from under their tunics behind you. Then their horse comes in behind the whole army.\n\nThere is no front any more. The men are packed too tight to lift a sword.',
  [
    { label: 'Push on into the centre.', hint: (s) => `${pct(CANN.pushDeath)} you die${heirNote(s)}; otherwise renown +${CANN.pushRenown}, health ${CANN.pushHurt}`,
      effect: (s, c) => { if (rand(s) < CANN.pushDeath) { playerDies(s, 'killed at Cannae, in the ring of Hannibal\'s army'); return ''; } loseComrade(s, 'battle', undefined, 'among the dead of Cannae'); next(s, c, 'clades_cannae_3'); return fx.join('You get further into Hannibal\'s army than any Roman will again for fourteen years, and then the press carries you back', renown(s, CANN.pushRenown), fx.health(s, CANN.pushHurt)); } },
    { label: 'Turn your shield to the Africans on the flank.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', CANN.turnDc))}: renown +${CANN.turnRenown}, health ${CANN.turnHurt}; otherwise health ${CANN.turnBad}`,
      effect: (s, c) => { const ok = fx.roll(s, fx.checkChance(s, 'martial', CANN.turnDc)); loseComrade(s, 'battle', undefined, 'among the dead of Cannae'); next(s, c, 'clades_cannae_3'); return ok ? fx.join('For an hour your corner of the ring holds', renown(s, CANN.turnRenown), fx.health(s, CANN.turnHurt)) : fx.join('A Libyan spear goes through your shield and into your arm', fx.health(s, CANN.turnBad)); } },
    { label: 'Drag the wounded into the middle of the press.', hint: () => `Bond +${CANN.dragBond}; health ${CANN.dragHurt}`,
      effect: (s, c) => { loseComrade(s, 'battle', undefined, 'among the dead of Cannae'); next(s, c, 'clades_cannae_3'); return fx.join('There is nowhere safe to drag them to. You do it anyway', bond(s, CANN.dragBond), fx.health(s, CANN.dragHurt)); } },
  ]);
const cannOut = (s: GameState) => { s.flags.cannRanks = 1; remember(s, 'came alive out of the ring at Cannae.'); }; // the Senate's decree will find him (engine/cannenses.ts)
EV.clades_cannae_3 = beat('clades_cannae_3', 'cannae', 3, 'The Lesser Camp',
  () => 'Night. Some thousands of you have got back to the smaller camp across the river. The army is gone: a consul dead, eighty senators, men in heaps where the lines stood. In the camp the tribune Sempronius Tuditanus is saying that he would rather die than be taken, that the enemy is tired and drunk with victory, and that he will cut his way through to Canusium before dawn. Who will follow him? Most of the men are waiting for Hannibal\'s terms.',
  [
    { label: 'Follow Tuditanus through the enemy before dawn.', hint: (s, c) => `Martial check ${pct(Math.min(0.95, fx.checkChance(s, 'martial', CANN.breakDc) + (c.prep ? CANN.straps : 0)))}: you reach Canusium (renown +${CANN.breakRenown}, health ${CANN.breakHurt}); otherwise you are taken by Hannibal`,
      effect: (s, c) => { if (fx.roll(s, Math.min(0.95, fx.checkChance(s, 'martial', CANN.breakDc) + (c.prep ? CANN.straps : 0)))) { cannOut(s); return fx.join('Six hundred of you go out in a wedge through the Numidian pickets, and at sunrise you see the walls of Canusium', renown(s, CANN.breakRenown), fx.health(s, CANN.breakHurt)); } return fx.join('The wedge breaks on the pickets. You are pulled down in the dark', takeCaptive(s, 'hannibal', 'ranks', 'cannae')); } },
    { label: 'Wait in the camp for Hannibal\'s terms.', hint: () => 'You are taken by Hannibal; the Senate will not ransom you',
      effect: (s) => { remember(s, 'was taken at Cannae.'); return takeCaptive(s, 'hannibal', 'ranks', 'cannae'); } },
    { label: 'Lie among the dead until the next night.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', CANN.hideDc))}: you reach Venusia (stress +${CANN.hideStress}); otherwise you are found and taken`,
      effect: (s) => { if (fx.roll(s, fx.checkChance(s, 'intrigue', CANN.hideDc))) { cannOut(s); return fx.join('All the next day the enemy strips the field. Beside you a man has dug a hole with his hands and put his face in it, so as to die. At dark you crawl away and walk to Venusia', fx.stress(s, CANN.hideStress)); } return fx.join('A Numidian turning the dead over finds you breathing', takeCaptive(s, 'hannibal', 'ranks', 'cannae')); } },
  ]);

// ═══ Arausio, 105 BC ═══
const ARAU = { runDc: 9, runRegard: 4, runHurt: -6, digStress: 3, dig: 0.1, purse: 100, standDeath: 0.35, standRenown: 6, standHurt: -20, swimDc: 10, swimHurt: -10, swimRenown: 3, hideDc: 10, hideStress: 10,
  marchRegard: 5, marchStress: 4, vowStress: -10, truthPop: 3, truthStand: 3, truthRegard: -3 } as const;
// Q. Servilius Caepio, consul 106 BC, is not among the game's famous men: history names him (Livy, Periochae 67)
const caepio = (_s: GameState) => 'Caepio';
EV.clades_arausio_1 = beat('clades_arausio_1', 'arausio', 1, 'Two Camps on the River',
  (s) => `Two Roman armies on the Rhône by Arausio, the biggest since Cannae, and two camps a long way apart. The consul Mallius is a new man, and ${caepio(s)}, the proconsul, a Servilius, will not take orders from him or camp beside him. When the Cimbri send envoys to the consul asking for land, ${caepio(s)} is afraid the consul will have the glory of a peace, and moves his army closer to the enemy on his own.\n\nThe Cimbri have already taken a consular legate this year and killed him for telling them they could never beat Rome. ${rankLine(s)}`,
  [
    { label: 'Volunteer to carry dispatches between the camps.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', ARAU.runDc))}: officers' regard +${ARAU.runRegard}; otherwise the proconsul's guards beat you (health ${ARAU.runHurt})`,
      effect: (s, c) => { next(s, c, 'clades_arausio_2'); return fx.roll(s, fx.checkChance(s, 'intrigue', ARAU.runDc)) ? fx.join('You run the dispatches for three days. Neither general reads the other\'s', regard(s, ARAU.runRegard)) : fx.join('The proconsul\'s guards do not like the consul\'s letters, or the man carrying them', fx.health(s, ARAU.runHurt)); } },
    { label: 'Dig the ditch deeper with your century.', hint: () => `Stress +${ARAU.digStress}; later, ${pct(ARAU.dig)} less chance of death if you stand`, effect: (s, c) => { next(s, c, 'clades_arausio_2', { prep: 1 }); return fx.join('The centurion thinks you are mad. You dig', fx.stress(s, ARAU.digStress)); } },
    { label: 'Send your savings home with a trader while you can.', hint: () => `Your savings are safe; otherwise up to −${ARAU.purse} denarii are lost with the camp`, effect: (s, c) => { next(s, c, 'clades_arausio_2', { sent: 1 }); return 'A trader from Massilia takes your purse and your letter, for a tenth. He looks at the two camps and leaves that night.'; } },
  ]);
EV.clades_arausio_2 = beat('clades_arausio_2', 'arausio', 2, 'The Day Before the Nones of October',
  (s) => `${cap1(caepio(s))} attacks alone, and his camp is overrun before noon. Then the Cimbri come on against the consul's army, a sea of men, with the Rhône at its back. The line holds for an hour. Then it does not.`,
  [
    { label: 'Hold the line with your century.', hint: (s, c) => `${pct(ARAU.standDeath - (c.prep ? ARAU.dig : 0))} you die${heirNote(s)}; otherwise renown +${ARAU.standRenown}, health ${ARAU.standHurt}`,
      effect: (s, c) => { if (rand(s) < ARAU.standDeath - (c.prep ? ARAU.dig : 0)) { playerDies(s, 'killed at Arausio'); return ''; } loseComrade(s, 'battle', undefined, 'on the river bank at Arausio'); next(s, c, 'clades_arausio_3'); return fx.join('Your century dies around you in its ranks. You are the last of it standing when the dark comes', renown(s, ARAU.standRenown), fx.health(s, ARAU.standHurt)); } },
    { label: 'Swim the Rhône in your armour.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', ARAU.swimDc))}: you reach the far bank (health ${ARAU.swimHurt}, renown +${ARAU.swimRenown}); otherwise half the time you drown${heirNote(s)} and half the time you are washed up and taken by the Cimbri`,
      effect: (s, c) => {
        if (fx.roll(s, fx.checkChance(s, 'martial', ARAU.swimDc))) { loseComrade(s, 'battle', undefined, 'on the river bank at Arausio'); next(s, c, 'clades_arausio_3'); return fx.join('You keep your shield and your breastplate and swim, as a young officer named Sertorius is swimming a little way upstream. The current takes you a mile, and gives you back', fx.health(s, ARAU.swimHurt), renown(s, ARAU.swimRenown)); }
        if (chance(s, 0.5)) { playerDies(s, 'drowned in the Rhône at Arausio'); return ''; }
        return fx.join('The river throws you up on a sandbank among the Cimbri', takeCaptive(s, 'cimbri', 'ranks', 'arausio'));
      } },
    { label: 'Hide among the wagons of the baggage.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', ARAU.hideDc))}: you live till dark (stress +${ARAU.hideStress}); otherwise you are taken by the Cimbri`,
      effect: (s, c) => { if (fx.roll(s, fx.checkChance(s, 'intrigue', ARAU.hideDc))) { loseComrade(s, 'battle', undefined, 'on the river bank at Arausio'); next(s, c, 'clades_arausio_3'); return fx.join('You lie under a cart of tent-leather and listen to it all', fx.stress(s, ARAU.hideStress)); } return fx.join('A boy of the Cimbri finds you, and shouts for the men', takeCaptive(s, 'cimbri', 'ranks', 'arausio')); } },
  ]);
const cap1 = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const arausioEnd = (s: GameState, c: Ctx): string => { remember(s, 'lived through Arausio.'); return c.sent || s.player.money <= 0 ? '' : `your savings went into the river with the camp: ${money(s, ARAU.purse)}`; };
/** What of his savings was lost with the camp, for the hints. */
const arausioLoss = (s: GameState, c: Ctx): string => { const n = Math.min(Math.max(0, Math.round(s.player.money)), ARAU.purse); return c.sent || !n ? '' : `; −${n} denarii, your savings, lost with the camp whatever you do`; };
EV.clades_arausio_3 = beat('clades_arausio_3', 'arausio', 3, 'What the Cimbri Did with the Spoil',
  () => 'From the reeds you watch them. They do not loot the camps. They tear the clothes to rags, hack the breastplates apart, throw the gold and silver into the Rhône, and drive the horses into the river to drown. The prisoners they hang from the trees along the bank. All of it was vowed to their gods.\n\nWhen the news reaches Rome, the city closes its gates. The people say only one man can save it, and he is in Africa.',
  [
    { label: 'Walk to the new army and sign on again.', hint: (s, c) => `Officers' regard +${ARAU.marchRegard}; stress +${ARAU.marchStress}${arausioLoss(s, c)}`, effect: (s, c) => fx.join('They are glad of any man who stood at Arausio and will stand again', regard(s, ARAU.marchRegard), fx.stress(s, ARAU.marchStress), arausioEnd(s, c)) },
    { label: 'Make a vow at the first altar for the men of your tent.', hint: (s, c) => `Stress ${ARAU.vowStress}${arausioLoss(s, c)}`, effect: (s, c) => fx.join('You name them all to the god, one by one', fx.stress(s, ARAU.vowStress), arausioEnd(s, c)) },
    { label: 'Tell everyone who will listen what the proconsul did.', hint: (s, c) => `Popularity +${ARAU.truthPop}; standing with the Populares +${ARAU.truthStand}; officers' regard ${ARAU.truthRegard}${arausioLoss(s, c)}`, effect: (s, c) => fx.join('The tribunes of the plebs will want to hear it. So do the wine shops', fx.popularity(s, ARAU.truthPop), fx.standing(s, 'populares', ARAU.truthStand), regard(s, ARAU.truthRegard), arausioEnd(s, c)) },
  ]);

// ═══ Carrhae, 53 BC ═══
const CARR = { waterRegard: -2, water: 0.15, eagleRenown: 2, eagleStress: 4, quietStress: -2, publiusDeath: 0.45, publiusRenown: 8, publiusHurt: -20, squareWound: 0.6, squareHurt: -12, squareRenown: 2, deadStress: 8, deadRegard: -3,
  marchDc: 11, marchHurt: -10, marchStress: 10, woundedBond: 10, parleyDeath: 0.5, parleyRenown: 5, parleyRegard: 6 } as const;
const crassus = (s: GameState) => (living(s, 'crassus') ? 'Crassus' : 'the proconsul');
EV.clades_carrhae_1 = beat('clades_carrhae_1', 'carrhae', 1, 'The Black Cloak',
  (s) => `The Arab chief who guided the army away from the Euphrates has ridden off to "raise allies", and has not come back. This morning ${crassus(s)} came out of his tent in a black cloak instead of the general's purple, and changed it when men stared. The standard-bearers had to wrench the eagles out of the ground. At the little river Balissus the officers want to camp; ${crassus(s)} marches on.\n\nThe plain ahead is bare to the horizon, and the scouts say the enemy is close. ${rankLine(s)}`,
  [
    { label: 'Fall out and fill every water-skin at the Balissus.', hint: () => `Officers' regard ${CARR.waterRegard}; later, ${pct(CARR.water)} better odds of reaching Syria`, effect: (s, c) => { next(s, c, 'clades_carrhae_2', { water: 1 }); return fx.join('The centurion shouts at you. You fill them anyway', regard(s, CARR.waterRegard)); } },
    { label: 'Help the standard-bearer pull the eagle out of the ground.', hint: () => `Renown +${CARR.eagleRenown}; stress +${CARR.eagleStress}`, effect: (s, c) => { next(s, c, 'clades_carrhae_2'); return fx.join('It comes up at last with a lump of earth on the spike. No one says what everyone is thinking', renown(s, CARR.eagleRenown), fx.stress(s, CARR.eagleStress)); } },
    { label: 'Keep your mouth shut and your eyes on the horizon.', hint: () => `Stress ${CARR.quietStress}`, effect: (s, c) => { next(s, c, 'clades_carrhae_2'); return fx.join('Omens are for generals', fx.stress(s, CARR.quietStress)); } },
  ]);
EV.clades_carrhae_2 = beat('clades_carrhae_2', 'carrhae', 2, 'The Drums',
  (s) => `First the drums: great hollow drums hung with bronze bells, a noise like a beast roaring. Then the Parthians throw off their cloaks, and they are steel from head to foot, men and horses both. The horse archers ride round the square shooting, and the arrows go through shields, through feet, through a man's hand and into his thigh. When their quivers are empty they ride to a train of camels and fill them again.\n\n${living(s, 'crassus') ? 'Young Publius, the general\'s son,' : 'The general\'s young legate'} is sent out with thirteen hundred horse, five hundred archers and eight cohorts to drive them off.`,
  [
    { label: 'Go out with the eight cohorts.', hint: (s) => `${pct(CARR.publiusDeath)} you die${heirNote(s)}; otherwise renown +${CARR.publiusRenown}, health ${CARR.publiusHurt}`,
      effect: (s, c) => { if (rand(s) < CARR.publiusDeath) { playerDies(s, 'killed at Carrhae, with the young Crassus\' cohorts'); return ''; } loseComrade(s, 'battle', undefined, 'on the plain before Carrhae'); next(s, c, 'clades_carrhae_3'); return fx.join('The enemy falls back, and back, and then closes round you on a sandhill. You are one of the few who get back to the square. An hour later the Parthians ride past it with the young commander\'s head on a spear', renown(s, CARR.publiusRenown), fx.health(s, CARR.publiusHurt)); } },
    { label: 'Lock shields in the square and endure.', hint: () => `${pct(CARR.squareWound)} an arrow finds you (health ${CARR.squareHurt}); renown +${CARR.squareRenown}`,
      effect: (s, c) => { const hit = chance(s, CARR.squareWound); loseComrade(s, 'battle', undefined, 'on the plain before Carrhae'); next(s, c, 'clades_carrhae_3'); return fx.join('All afternoon you stand and are shot at', hit ? fx.health(s, CARR.squareHurt) : '', renown(s, CARR.squareRenown)); } },
    { label: 'Get under the shields of the dead and wait for dark.', hint: () => `Stress +${CARR.deadStress}; officers' regard ${CARR.deadRegard}`,
      effect: (s, c) => { loseComrade(s, 'battle', undefined, 'on the plain before Carrhae'); next(s, c, 'clades_carrhae_3'); return fx.join('You lie still under two dead men while the arrows go into them', fx.stress(s, CARR.deadStress), regard(s, CARR.deadRegard)); } },
  ]);
const carrhaeOut = (s: GameState) => remember(s, 'came back from Carrhae.');
EV.clades_carrhae_3 = beat('clades_carrhae_3', 'carrhae', 3, 'The Night at Carrhae',
  (s) => `The army falls back by night to the town of Carrhae and leaves four thousand wounded behind on the plain, calling after it. ${cap1(crassus(s))} lies with his head covered. In the morning the Parthian general sends to offer a parley, and the men shout ${crassus(s) === 'Crassus' ? 'Crassus' : 'the general'} down until he goes. Cassius, the quaestor, has already ridden off for Syria with five hundred horse.`,
  [
    { label: 'March for Syria in the dark.', hint: (s, c) => `Martial check ${pct(Math.min(0.95, fx.checkChance(s, 'martial', CARR.marchDc) + (c.water ? CARR.water : 0)))}: you reach Syria (health ${CARR.marchHurt}, stress +${CARR.marchStress}); otherwise you are taken by the Parthians`,
      effect: (s, c) => { if (fx.roll(s, Math.min(0.95, fx.checkChance(s, 'martial', CARR.marchDc) + (c.water ? CARR.water : 0)))) { carrhaeOut(s); return fx.join(c.water ? 'The water you carried lasts four nights, and you share it' : 'Four nights across the desert', fx.health(s, CARR.marchHurt), fx.stress(s, CARR.marchStress)); } return fx.join('The Arab guides lead your party in circles until dawn, and the horsemen find you', takeCaptive(s, 'carrhae', 'ranks', 'carrhae')); } },
    { label: 'Stay with the wounded who cannot walk.', hint: () => `Bond +${CARR.woundedBond}; you are taken by the Parthians with them`,
      effect: (s) => { bond(s, CARR.woundedBond); remember(s, 'stayed with the wounded after Carrhae, and was taken.'); return fx.join('You give them water until the horsemen come', takeCaptive(s, 'carrhae', 'ranks', 'carrhae')); } },
    { label: 'Go down with the general\'s escort to the parley.', hint: (s) => `${pct(CARR.parleyDeath)} you die at his side${heirNote(s)}; otherwise you bring the news to Syria (renown +${CARR.parleyRenown}, officers' regard +${CARR.parleyRegard})`,
      effect: (s) => { if (rand(s) < CARR.parleyDeath) { playerDies(s, 'killed at the parley after Carrhae'); return ''; } carrhaeOut(s); return fx.join('At the parley there is a scuffle over a horse, and then swords. You see the general fall. You run, and somehow you are not caught', renown(s, CARR.parleyRenown), regard(s, CARR.parleyRegard)); } },
  ]);

// ═══ The Teutoburg Forest, AD 9 ═══
const VAR = { tellRegard: 2, guideCost: 30, guide: 0.15, quietStress: -2, eagleDeath: 0.25, warned: 0.1, eagleRenown: 5, eagleHurt: -12, valaDeath: 0.6, valaStress: 15, valaRegard: -10, burnBond: 8, burnWound: 0.5, burnHurt: -10,
  alisoDc: 11, alisoHurt: -10, alisoStress: 12, marshDeath: 0.5, marshRenown: 10, yieldDeath: 0.5 } as const;
const varusNews = (s: GameState): string => {
  if (s.flags.cladesVarusNews) return '';
  s.flags.cladesVarusNews = 1;
  applyWorldDeltas(s, { militaryStrength: -8, stability: -3 });
  log(s, 'In the Teutoburg forest three legions under Quinctilius Varus are destroyed by Arminius and the Germans. In Rome, they say, Augustus beats his head against a door, crying "Quinctilius Varus, give me back my legions!"', 'bad');
  return '';
};
EV.clades_varus_1 = beat('clades_varus_1', 'varus', 1, 'Segestes at Dinner',
  () => 'The summer camp by the Visurgis. Quinctilius Varus hears lawsuits from a tribunal as if this were a quiet province of Gaul, and the Germans bring him their quarrels, and laugh among themselves. Arminius the Cheruscan, who has the citizenship and a knight\'s rank, dines at his table most nights.\n\nYou are on guard at the general\'s tent the night another chief, Segestes, tells Varus to put Arminius in chains, and Segestes too, until the truth is known. Varus laughs. Next day Arminius rides off to bring in his people, and word comes of a rising far off. Varus orders the march: through the forest, with the wagons, the women and the children.',
  [
    { label: 'Tell your centurion what you heard.', hint: () => `Officers' regard +${VAR.tellRegard}; later, ${pct(VAR.warned)} less chance of death beside the eagle`, effect: (s, c) => { next(s, c, 'clades_varus_2', { warned: 1 }); return fx.join('He hears you out. He tells you to keep your armour on, and he keeps his on too', regard(s, VAR.tellRegard)); } },
    { label: 'Buy a guide from the camp market.', hint: () => `−${VAR.guideCost} denarii; later, ${pct(VAR.guide)} better odds of slipping away`, effect: (s, c) => { next(s, c, 'clades_varus_2', { guide: 1 }); return fx.join('An old Chaucian trader sells you the paths west to the fort at Aliso, drawn in the dirt', money(s, VAR.guideCost)); } },
    { label: 'Say nothing. Generals know their business.', hint: () => `Stress ${VAR.quietStress}`, effect: (s, c) => { next(s, c, 'clades_varus_2'); return fx.join('You stand your watch', fx.stress(s, VAR.quietStress)); } },
  ], '🦅');
EV.clades_varus_2 = beat('clades_varus_2', 'varus', 2, 'The Forest',
  () => 'Trees to fell, roads to cut, ravines to bridge, and the wagons strung out for miles among them. Then the rain comes, and a wind that brings branches down on the column, and out of the thickets come the Germans, the same men who sold you bread a week ago. The first night you build a camp of sorts on a hill and burn most of the wagons. The second day there is open country, and then forest again.',
  [
    { label: 'Stay by the eagle.', hint: (s, c) => `${pct(VAR.eagleDeath - (c.warned ? VAR.warned : 0))} you die${heirNote(s)}; otherwise renown +${VAR.eagleRenown}, health ${VAR.eagleHurt}`,
      effect: (s, c) => { if (rand(s) < VAR.eagleDeath - (c.warned ? VAR.warned : 0)) { playerDies(s, 'killed in the Teutoburg forest, by the eagle of his legion'); return ''; } loseComrade(s, 'battle', undefined, 'in the forest'); next(s, c, 'clades_varus_3'); return fx.join('The eagle goes on, and you with it', renown(s, VAR.eagleRenown), fx.health(s, VAR.eagleHurt)); } },
    { label: 'Ride off with Numonius Vala\'s horse.', hint: (s) => `${pct(VAR.valaDeath)} the Germans cut you down in the flight${heirNote(s)}; otherwise you reach the Rhine (stress +${VAR.valaStress}, officers' regard ${VAR.valaRegard})`,
      effect: (s) => { if (rand(s) < VAR.valaDeath) { playerDies(s, 'cut down with Numonius Vala\'s horse, fleeing the Teutoburg forest'); return ''; } remember(s, 'came out of the Teutoburg forest with the horse that fled.'); return fx.join('The legate leaves the foot to die and rides for the Rhine. You hang on his horse\'s tail. Of those who ride, few get there', fx.stress(s, VAR.valaStress), regard(s, VAR.valaRegard), varusNews(s)); } },
    { label: 'Burn the wagons, and fight on foot with your tent.', hint: () => `Bond +${VAR.burnBond}; ${pct(VAR.burnWound)} a wound (health ${VAR.burnHurt})`,
      effect: (s, c) => { const hit = chance(s, VAR.burnWound); loseComrade(s, 'battle', undefined, 'in the forest'); next(s, c, 'clades_varus_3'); return fx.join('The fires go up in the rain. Whatever comes, you have nothing left to lose but each other', bond(s, VAR.burnBond), hit ? fx.health(s, VAR.burnHurt) : ''); } },
  ], '🦅');
EV.clades_varus_3 = beat('clades_varus_3', 'varus', 3, 'The Last Camp',
  () => 'The third day. Varus has fallen on his sword, as his father did, and the senior officers with him. The camp prefect Ceionius is talking of surrender. An eagle-bearer has torn the eagle from its staff, hidden it in his belt, and is walking into the marsh.\n\nThe fort at Aliso still holds, somewhere to the west, under a man named Caedicius.',
  [
    { label: 'Slip away by night towards Aliso.', hint: (s, c) => `Intrigue check ${pct(Math.min(0.95, fx.checkChance(s, 'intrigue', VAR.alisoDc) + (c.guide ? VAR.guide : 0)))}: you reach Aliso and the Rhine (health ${VAR.alisoHurt}, stress +${VAR.alisoStress}); otherwise the Cherusci take you`,
      effect: (s, c) => { if (fx.roll(s, Math.min(0.95, fx.checkChance(s, 'intrigue', VAR.alisoDc) + (c.guide ? VAR.guide : 0)))) { remember(s, 'came out of the Teutoburg forest alive.'); return fx.join(c.guide ? 'The trader\'s paths are true. You reach Aliso, and go out with Caedicius\' garrison the night it breaks for the Rhine' : 'You reach Aliso, and go out with Caedicius\' garrison the night it breaks for the Rhine', fx.health(s, VAR.alisoHurt), fx.stress(s, VAR.alisoStress), varusNews(s)); } return fx.join('A Cheruscan dog finds you in the bracken', varusNews(s), takeCaptive(s, 'varus', 'ranks')); } },
    { label: 'Go into the marsh with the eagle-bearer.', hint: (s) => `${pct(VAR.marshDeath)} you die with him${heirNote(s)}; otherwise renown +${VAR.marshRenown}, and you know where the eagle lies`,
      effect: (s) => { if (rand(s) < VAR.marshDeath) { playerDies(s, 'in the marsh of the Teutoburg forest, keeping his legion\'s eagle from the enemy'); return ''; } s.flags.cladesAquila = 1; remember(s, 'saw the eagle of his legion sink into a German marsh, and lived to tell where.'); return fx.join('He goes under with the eagle. You do not. You come out of the forest a week later knowing a place no German knows', renown(s, VAR.marshRenown), varusNews(s)); } },
    { label: 'Lay down your arms with Ceionius.', hint: (s) => `${(s.player.soldier?.rank ?? 0) >= 3 ? `As a centurion, ${pct(VAR.yieldDeath)} you die at the altars in the groves${heirNote(s)}; otherwise you` : 'You'} are taken by the Cherusci`,
      effect: (s) => { if ((sol(s)?.rank ?? 0) >= 3 && rand(s) < VAR.yieldDeath) { varusNews(s); playerDies(s, 'at the altars of the Germans in the Teutoburg forest'); return ''; } return fx.join('Ceionius surrenders, and you with him', varusNews(s), takeCaptive(s, 'varus', 'ranks')); } },
  ], '🦅');

// ═══ Abritus, AD 251 ═══
const ABR = { cheerRegard: 3, watch: 0.15, prayStress: -4, followDeath: 0.4, followRenown: 6, followHurt: -15, holdWound: 0.2, holdHurt: -8, holdStress: 6, pullDc: 9, pullBond: 8, pullRenown: 3, pullBad: -12,
  hailRegard: 4, hailStress: 4, searchHurt: -8, searchStress: -6, searchDig: 2, ransom: 300, ransomClients: 1, ransomStress: -6 } as const;
const decius = (s: GameState) => (living(s, 'decius') ? 'Decius' : 'the emperor');
const gallus = (s: GameState) => (living(s, 'gallus') ? 'Gallus' : 'the governor of Moesia');
EV.clades_abritus_1 = beat('clades_abritus_1', 'abritus', 1, 'One Soldier Less',
  (s) => `The Goths are going home with the plunder of Philippopolis, and the army has caught them at last by Abritus, in a country of reeds and standing water. Before the lines are even formed an arrow kills ${living(s, 'decius') ? 'the emperor\'s son' : 'a young officer at the emperor\'s side'}. ${cap1(decius(s))} rides along the front and tells the soldiers: "Let no one grieve. The loss of one soldier is a small thing to the state."\n\n${cap1(gallus(s))}, who commands the second line, is the man who said the Goths could be caught in the marsh. ${rankLine(s)}`,
  [
    { label: 'Cheer the emperor.', hint: () => `Officers' regard +${ABR.cheerRegard}`, effect: (s, c) => { next(s, c, 'clades_abritus_2'); return fx.join('The cheer goes down the line and comes back', regard(s, ABR.cheerRegard)); } },
    { label: 'Watch the second line.', hint: () => `Later, ${pct(ABR.watch)} less chance of a wound if you keep to the firm ground`, effect: (s, c) => { next(s, c, 'clades_abritus_2', { watch: 1 }); return `${cap1(gallus(s))}'s men are not moving up. You mark which way the ground rises.`; } },
    { label: 'Pray for the boy.', hint: () => `Stress ${ABR.prayStress}`, effect: (s, c) => { next(s, c, 'clades_abritus_2'); return fx.join('You say the words your mother taught you, to whatever god is listening in this marsh', fx.stress(s, ABR.prayStress)); } },
  ]);
EV.clades_abritus_2 = beat('clades_abritus_2', 'abritus', 2, 'The Marsh',
  (s) => `${cap1(decius(s))} leads the charge himself, straight into the reeds where the Goths are waiting. The front ranks go in to the knee, then to the waist. The arrows come from three sides. The second line does not come.`,
  [
    { label: 'Follow the emperor into the reeds.', hint: (s) => `${pct(ABR.followDeath)} you die${heirNote(s)}; otherwise renown +${ABR.followRenown}, health ${ABR.followHurt}`,
      effect: (s, c) => { if (rand(s) < ABR.followDeath) { playerDies(s, 'in the marsh at Abritus, following the emperor'); return ''; } loseComrade(s, 'battle', undefined, 'in the marsh at Abritus'); next(s, c, 'clades_abritus_3'); return fx.join('You see his horse go down in the mud, and then you do not see him again', renown(s, ABR.followRenown), fx.health(s, ABR.followHurt)); } },
    { label: 'Hold the firm ground.', hint: (_s, c) => `${pct(ABR.holdWound - (c.watch ? ABR.watch : 0))} a wound (health ${ABR.holdHurt}); stress +${ABR.holdStress}`,
      effect: (s, c) => { const hit = chance(s, ABR.holdWound - (c.watch ? ABR.watch : 0)); loseComrade(s, 'battle', undefined, 'in the marsh at Abritus'); next(s, c, 'clades_abritus_3'); return fx.join('You stand on the dry ground and watch them die in the reeds', hit ? fx.health(s, ABR.holdHurt) : '', fx.stress(s, ABR.holdStress)); } },
    { label: 'Pull men out of the mud.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', ABR.pullDc))}: bond +${ABR.pullBond}, renown +${ABR.pullRenown}; otherwise health ${ABR.pullBad}`,
      effect: (s, c) => { const ok = fx.roll(s, fx.checkChance(s, 'martial', ABR.pullDc)); loseComrade(s, 'battle', undefined, 'in the marsh at Abritus'); next(s, c, 'clades_abritus_3'); return ok ? fx.join('You haul seven men out by their belts. The eighth is already dead', bond(s, ABR.pullBond), renown(s, ABR.pullRenown)) : fx.join('An arrow takes you in the shoulder as you reach for the first', fx.health(s, ABR.pullBad)); } },
  ]);
EV.clades_abritus_3 = beat('clades_abritus_3', 'abritus', 3, 'The Treaty of the Marsh',
  (s) => `${cap1(decius(s))}'s body is never found: the marsh has it, and the birds. By evening the legions have hailed ${gallus(s)} as their emperor. He lets the Goths go home with their plunder and their prisoners, and promises them gold every year if they will stay over the Danube.\n\nThe Gothic column passes the camp for a whole day, with the captives of Philippopolis roped behind the wagons.`,
  [
    { label: 'Hail the new emperor with the rest.', hint: () => `Officers' regard +${ABR.hailRegard}; stress +${ABR.hailStress}`, effect: (s) => { remember(s, 'lived through Abritus.'); return fx.join('You raise your sword and shout the name', regard(s, ABR.hailRegard), fx.stress(s, ABR.hailStress)); } },
    { label: 'Go back into the marsh to look for the emperor\'s body.', hint: () => `Health ${ABR.searchHurt}; stress ${ABR.searchStress}; dignitas +${ABR.searchDig}`, effect: (s) => { remember(s, 'lived through Abritus, and searched the marsh for the emperor.'); return fx.join('Two days in the reeds. You find his son\'s horse, and nothing else', fx.health(s, ABR.searchHurt), fx.stress(s, ABR.searchStress), fx.dignitas(s, ABR.searchDig)); } },
    { label: 'Buy back one prisoner from the Gothic column.', hint: () => `−${ABR.ransom} denarii; clients +${ABR.ransomClients}; stress ${ABR.ransomStress}`, blocked: (s) => (s.player.money < ABR.ransom ? `You need ${ABR.ransom} denarii.` : null),
      effect: (s) => { remember(s, 'lived through Abritus.'); return fx.join('A weaver from Philippopolis, who walks behind you to the camp and will not stop thanking you', fx.money(s, -ABR.ransom), fx.clients(s, ABR.ransomClients), fx.stress(s, ABR.ransomStress)); } },
  ]);

// —— any named battle in the ranks: the same fight, as a scene ——
// (the commander's chapters and the rout get the battle head below, set on their own events)
const BATTLE_TAG = { id: 'clades_battle', stage: 1, of: 1 };

// —— the end of a war he served in or commanded ——
type Role = 'ranks' | 'staff' | 'command';
/** The war the player is in now, and how. */
function warNow(s: GameState): { id: string; role: Role } | undefined {
  const cmd = s.player.command;
  if (cmd?.war && s.world.wars.some((w) => w.id === cmd.war)) return { id: cmd.war, role: 'command' };
  const x = sol(s);
  const w1 = x ? s.world.wars.find((w) => w.province === x.province) : undefined;
  if (w1) return { id: w1.id, role: 'ranks' };
  const st = s.player.staffPost;
  const w2 = st ? s.world.wars.find((w) => w.province === st.province) : undefined;
  if (w2) return { id: w2.id, role: 'staff' };
  return undefined;
}
/** How it ended: what the war's own end wrote down (1 won, 0 lost, 2 on terms), else the war's own news this month or last, if it told any, else the way it was going. */
function endedWon(s: GameState, name: string, prog: number): boolean {
  const told = s.flags.cladesWarWon;
  if (told !== undefined && told !== 2) return told === 1;
  const now = s.year * 12 + s.month;
  for (let i = s.log.length - 1; i >= 0 && i >= s.log.length - 80; i--) {
    const e = s.log[i];
    if (now - (e.year * 12 + e.month) > 1) break;
    if (!e.text.includes(name)) continue;
    if (/DISASTER|defeated/.test(e.text)) return false;
    if (/VICTORY|victory|is won/.test(e.text)) return true;
  }
  return prog >= 0;
}
function warEnds(s: GameState): void {
  const id = s.sflags.cladesWar;
  if (id && !s.world.wars.some((w) => w.id === id)) {
    const name = s.sflags.cladesWarName ?? 'the enemy';
    const won = endedWon(s, name, s.flags.cladesWarProg ?? 0);
    const months = absMonth(s) - (s.flags.cladesWarFrom ?? absMonth(s)), years = Math.max(1, Math.round(months / 12));
    const ctx: Ctx = { name, prov: s.sflags.cladesWarProv ?? '', role: s.sflags.cladesWarRole ?? 'ranks', won: won ? 1 : 0, years, months, ...(s.flags.cladesWarWon === 2 ? { terms: 1 } : {}) };
    clearWar(s);
    if (player(s)?.alive && !captive(s) && !s.gameOver) s.pending.push({ eventId: 'clades_war_end', ctx });
  }
  const now = warNow(s);
  if (!now) { if (s.sflags.cladesWar) clearWar(s); return; }
  const w = s.world.wars.find((x) => x.id === now.id)!;
  if (s.sflags.cladesWar !== w.id) { s.sflags.cladesWar = w.id; s.flags.cladesWarFrom = absMonth(s); }
  s.sflags.cladesWarName = w.name;
  s.sflags.cladesWarProv = w.province;
  s.sflags.cladesWarRole = now.role;
  s.flags.cladesWarProg = w.progress;
}
function clearWar(s: GameState): void {
  delete s.sflags.cladesWar; delete s.sflags.cladesWarName; delete s.sflags.cladesWarProv; delete s.sflags.cladesWarRole;
  delete s.flags.cladesWarProg; delete s.flags.cladesWarWon; delete s.flags.cladesWarFrom;
}
export const WAR_END = { drinkStress: -8, drinkBond: 4, shareCost: 100, shareClients: 2, countMoney: 40, namesStress: -6, curseRegard: -4, cursePop: 2, quietStress: 4,
  dispatchInf: 3, dispatchDig: 2, freeClients: 3, freeMoney: -2000, blameDig: 5, blamePop: -2, legatesDig: 3, legatesStress: 4, payCost: 5000, payPop: 5 } as const;
const grp = (c: Ctx): string => `${c.role === 'command' ? 'cmd' : 'man'}${Number(c.won) ? 'Won' : 'Lost'}`;
const only = (g: string) => ({ hidden: (_s: GameState, c: Ctx) => grp(c) !== g, blocked: (_s: GameState, c: Ctx) => (grp(c) !== g ? 'Not this time.' : null) });
EV.clades_war_end = {
  id: 'clades_war_end', image: '🦅', arc: { id: 'clades_war', stage: 1, of: 1 },
  // told full window, with the same pictures as the days of the war (ui/momentArt.ts)
  stage: (s, c) => ({ kind: 'honour', set: Number(c.won) ? 'trophy' : 'retreat', title: `The war against ${String(c.name)}`, place: PROVINCES[String(c.prov ?? '')] ? provinceNameIn(String(c.prov), s.year) : 'In the field' }),
  title: (_s, c) => (c.terms ? 'The War Is Over' : Number(c.won) ? 'The War Is Won' : 'The War Is Lost'),
  // a man taken in the same month's rout does not march home with the army (R570)
  valid: (s) => !!player(s)?.alive && !captive(s),
  text: (_s, c) => {
    const m = Number(c.months ?? 12), short = m < 10;
    const yrs = m <= 1 ? 'a month' : short ? `${m} months` : Number(c.years) === 1 ? 'a year' : `${Number(c.years)} years`;
    const name = String(c.name);
    if (/^Hannibal/.test(name) && Number(c.won)) return `The war with Hannibal is over. ${c.role === 'command' ? 'It was yours at the end.' : `You were in it for ${yrs}, ${c.role === 'staff' ? 'on the general\'s staff' : 'in the ranks'}.`} The envoys who came for the peace were old men, and they asked whether they might see their sons, who are prisoners in Rome. Then the ships were rowed out of the harbour of Carthage, five hundred of them, they say, and set alight. People stood along the sea wall. They cried as though it were the town that was burning.\n\nThe man next to you watched it until there was only smoke. He was born in the year of the Trebia. "What do we do now?" he said.`;
    if (c.terms) return `The war against ${name} is over. There are terms, and somebody has sworn to them. ${cap1(yrs)} of it, and neither side has broken the other, and you could not say what it was that was settled.\n\n${c.role === 'command' ? 'Your men are waiting to hear what you will say.' : 'The two camps strike their tents on the same morning. A man on the other side lifts his hand to you, and you have lifted yours before you think.'}`;
    if (c.role === 'command') return Number(c.won)
      ? `The war against ${name} is over, and it is yours. ${cap1(yrs)} of marches${short ? '' : ' and winter camps'}, and now the envoys come in with their hair unbound to ask for terms.\n\nIn Rome your name is read out in the Senate and cheered in the streets. Here your men are counting the dead, and looking to you.`
      : `The war against ${name} is lost, and it was yours to lose. ${cap1(yrs)} of it, and now the enemy's terms. In Rome your name is spoken in the Forum the way men speak of Mancinus and Caepio.\n\nYour men are waiting to hear what you will say.`;
    const where = c.role === 'staff' ? 'on the general\'s staff' : 'in the ranks';
    return Number(c.won)
      ? `The war against ${name} is over. You were there for ${yrs}, ${where}, and you are alive. The trumpets sound the end of it, and the legion is paraded to hear the general thank it.\n\nSome of the men who should be standing here are not.`
      : `The war against ${name} is lost. You were there for ${yrs}, ${where}. The enemy keeps the field, and the army goes back the way it came, past the graves it dug on the way out.\n\nIn Rome they will be asking whose fault it was.`;
  },
  options: [
    // a man of the ranks or the staff, the war won
    { label: 'Drink with your tent to the dead.', hint: () => `Stress ${WAR_END.drinkStress}, bond +${WAR_END.drinkBond}`, ...only('manWon'), effect: (s) => fx.join('You pour the first cup on the ground for them, and say their names', fx.stress(s, WAR_END.drinkStress), bond(s, WAR_END.drinkBond)) },
    { label: 'Give part of your share to the dead men\'s families.', hint: () => `−${WAR_END.shareCost} denarii; clients +${WAR_END.shareClients}`, ...only('manWon'), effect: (s) => fx.join('The silver goes home with the letters', money(s, WAR_END.shareCost), fx.clients(s, WAR_END.shareClients)) },
    { label: 'Count your plunder.', hint: () => `+${WAR_END.countMoney} denarii for each year of the war, and as much for a shorter one`, ...only('manWon'), effect: (s, c) => fx.join('It is not much, after all that. It is something', fx.money(s, WAR_END.countMoney * Number(c.years))) },
    // the war lost
    { label: 'Carry the dead men\'s names to the shrine of the standards.', hint: () => `Stress ${WAR_END.namesStress}`, ...only('manLost'), effect: (s) => fx.join('The clerk writes them on a board. There are a great many', fx.stress(s, WAR_END.namesStress)) },
    { label: 'Curse the general aloud.', hint: () => `Officers' regard ${WAR_END.curseRegard}; popularity +${WAR_END.cursePop}`, ...only('manLost'), effect: (s) => fx.join('Half the army says it with you', regard(s, WAR_END.curseRegard), fx.popularity(s, WAR_END.cursePop)) },
    { label: 'Say nothing. You lived.', hint: () => `Stress +${WAR_END.quietStress}`, ...only('manLost'), effect: (s) => fx.join('You lived', fx.stress(s, WAR_END.quietStress)) },
    // the commander, the war won
    { label: 'Name your officers and your bravest men in the dispatch.', hint: () => `Influence +${WAR_END.dispatchInf}, dignitas +${WAR_END.dispatchDig}`, ...only('cmdWon'), effect: (s) => fx.join('The Senate hears their names read before yours', fx.influence(s, WAR_END.dispatchInf), fx.dignitas(s, WAR_END.dispatchDig)) },
    { label: 'Free the prisoners of their poorest towns.', hint: () => `${WAR_END.freeMoney.toLocaleString().replace('-', '−')} denarii of slaves not sold; clients +${WAR_END.freeClients} among them`, ...only('cmdWon'), effect: (s) => fx.join('Their towns will remember the name of the Roman who sent their sons home', fx.money(s, WAR_END.freeMoney), fx.clients(s, WAR_END.freeClients)) },
    { label: 'Raise a trophy on the field and go home.', hint: () => `Dignitas +${WAR_END.dispatchDig}`, ...only('cmdWon'), effect: (s) => fx.join('The enemy\'s arms are hung on an oak at the place where they broke', fx.dignitas(s, WAR_END.dispatchDig)) },
    // the commander, the war lost
    { label: 'Take the blame in your own dispatch.', hint: () => `Dignitas +${WAR_END.blameDig} (an honest man); popularity ${WAR_END.blamePop}`, ...only('cmdLost'), effect: (s, c) => { remember(s, `took the blame for the war lost against ${String(c.name)}.`); return fx.join('"The fault was mine." Few generals have written it', fx.dignitas(s, WAR_END.blameDig), fx.popularity(s, WAR_END.blamePop)); } },
    { label: 'Blame your legates.', hint: () => `Dignitas +${WAR_END.legatesDig}; stress +${WAR_END.legatesStress} (it is not true)`, ...only('cmdLost'), effect: (s) => fx.join('It is believed, mostly', fx.dignitas(s, WAR_END.legatesDig), fx.stress(s, WAR_END.legatesStress)) },
    { label: 'Pay the dead men\'s families out of your own purse.', hint: () => `−${WAR_END.payCost.toLocaleString()} denarii; popularity +${WAR_END.payPop}`, blocked: (s, c) => (grp(c) !== 'cmdLost' ? 'Not this time.' : s.player.money < WAR_END.payCost ? `You need ${WAR_END.payCost.toLocaleString()} denarii.` : null), hidden: (_s, c) => grp(c) !== 'cmdLost',
      effect: (s) => fx.join('The money goes out to farms all over Italy', fx.money(s, -WAR_END.payCost), fx.popularity(s, WAR_END.payPop)) },
  ],
};

// a war lost does not end with the choice: the names are called, and somebody comes to ask (engine/vitae.ts)
for (const o of EV.clades_war_end.options) {
  const was = o.effect;
  o.effect = (s, c) => { const out = was(s, c); if (!Number(c.won)) falls(s, c.role === 'command' ? 'war' : 'ranks', { name: String(c.name) }); return out; };
}

Object.assign(EVENTS, EV);

// The named battle in the ranks: soldier_fight, shown as a crisis scene (engine/soldier.ts registers it with its own
// options). The rout (engine/captivitas.ts) and the commander's chapters (engine/histwars.ts hwc_*) get the same head.
export function tagBattles(): void {
  if (EVENTS.capt_rout && !EVENTS.capt_rout.arc) EVENTS.capt_rout.arc = BATTLE_TAG;
  for (const [id, ev] of Object.entries(EVENTS)) if (id.startsWith('hwc_') && !ev.arc) ev.arc = BATTLE_TAG;
}
tagBattles();
