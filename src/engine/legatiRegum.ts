// Kings' wars, and Rome's legates between them (Round 452): three dated days on which a Roman stood between two kings
// at war (engine/foreignWars.ts, data/rivalries.ts), each told once, to a man who is there as a scene and to anyone
// else in a line.
// - 183 BC: the Senate sends Titus Quinctius Flamininus to King Prusias of Bithynia, who has been at war with Eumenes of
//   Pergamon and keeps Hannibal at his court (Livy 39.51.1; Nepos, Hannibal 10–12; Justin 32.4.8). Flamininus asks for
//   Hannibal; Prusias will not hand over a guest himself but lets his soldiers surround the house at Libyssa, which has
//   seven ways out, some hidden; the boy sent to look finds every one held, and Hannibal drinks the poison he has long
//   kept ready: "Let us free the Roman people from their long anxiety, since they think it too long to wait for an old
//   man's death", calling on the gods of hospitality against the king (Livy 39.51.3–12; Plutarch, Flamininus 20.3–21.1;
//   Nepos, Hannibal 12). Many at Rome thought the deed beneath the Roman people, hounding an old exile to his death
//   (Plutarch, Flamininus 21.1). Hannibal was born in 247 BC (Polybius 3.11; Nepos, Hannibal 2–3): sixty-four in 183.
//   The war ends in June with the Senate's peace (data/rivalries.ts pergamon_bithynia).
// - 182 BC: Pharnaces of Pontus has taken Sinope and overrun Galatia and Paphlagonia, and Eumenes and Ariarathes are
//   fighting him (Strabo 12.3.11; data/rivalries.ts pontus_pergamon); the kings' envoys have accused each other before
//   the Senate, which sends envoys of its own to look into the war (Polybius 23.9.1–3, 24.1.1–3). They come back with
//   nothing settled, and the war goes on until the peace of 179 BC (Polybius 24.5, 24.14–15, 25.2).
// - AD 37: King Aretas IV has destroyed the army of Herod Antipas, and Tiberius has ordered the governor of Syria to
//   make war on him and bring him in chains or send his head (Josephus, Antiquities 18.109–115; data/foreignNews.ts
//   aretas_antipas). Vitellius marches with two legions and the allied kings' light troops and horse; at Ptolemais the
//   leading men of the Jews beg him not to march through their land with the images on the standards, so he sends the
//   army round by the Great Plain and goes up to Jerusalem with Antipas for the feast; on its fourth day letters tell him
//   Tiberius is dead (16 March AD 37), and he makes the people swear to Gaius and sends the army to winter quarters, for
//   the war cannot go on without the new Caesar's word. Aretas, they said, had read in the flight of birds that the army
//   would never reach Petra (Antiquities 18.120–125).
// Each comes once in a game, in its year: the first two to a senator in Rome free of any post (the Senate's envoys
// were senators), the third to the man who governs Syria. What the house did goes into its chronicle (sflags
// "choice|personId|year"), and the march on Petra echoes when Tiberius dies.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists, rulerIn } from '../data/powers';
import { foreignOf } from './foreignState';
import { reigningPrinceps } from './court';
import { caesarName } from './convivaCaesar';
import { living } from './arcs';
import { addOpinion, age, fmtMoney, log, player, shortName, yearLabel } from './util';
import { clamp } from './rng';
import * as fx from './effects';
import { noteJourney } from './iterVitae';

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const poss = (n: string): string => (n.endsWith('s') ? `${n}'` : `${n}'s`);
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

export interface LegateDay {
  id: string;
  year: number;
  /** the month it happens (0 January … 11 December) */
  month: number;
  /** sflags key of what the house did there */
  key: string;
}

export const LEGATE_DAYS: LegateDay[] = [
  // Livy 39.51; Plutarch, Flamininus 20–21; Nepos, Hannibal 12
  { id: 'lr_libyssa', year: -183, month: 3, key: 'lrLibyssa' },
  // Polybius 23.9.1–3, 24.1.1–3
  { id: 'lr_pharnaces', year: -182, month: 3, key: 'lrPharnaces' },
  // Josephus, Antiquities 18.115, 18.120–122
  { id: 'lr_petra', year: 37, month: 1, key: 'lrPetra' },
];

/** The odds and effects (the hints read these). */
export const LEGATI_REGUM = {
  minAge: 25,
  // 183 BC, Hannibal at Libyssa
  liBackFlam: 6, liBackDig: 2,
  liSpareFlam: -5, liSpareDc: 12, liSpareDig: 3, liSpareFailDig: -2,
  liTermsDc: 12, liTermsPerg: 6, liTermsBith: 3, liTermsDig: 1, liTermsFailStress: 2, liTermsFailBith: -2,
  // 182 BC, Pharnaces and Eumenes
  phBlameDig: 2, phBlamePerg: 6, phBlamePontus: -6,
  phGift: 15_000, phGiftRisk: 0.25, phGiftFailDig: -4, phGiftFailPerg: -8,
  phPressDc: 12, phPressDig: 2, phPressRegard: 3, phPressFailStress: 3, phPressFailDig: -1,
  // AD 37, the march on Petra
  peFastCaesar: 3, peFastDc: 12, peFastDig: 2, peFastFailDig: -1, peFastFailStress: 3, peFastNab: -8,
  pePlainDig: 1, pePlainStress: -2, pePlainNab: -4,
  peSlowDc: 12, peSlowNab: 6, peSlowDig: 1, peSlowFailCaesar: -4,
} as const;
const L = LEGATI_REGUM;

const dayOf = (id: string): LegateDay => LEGATE_DAYS.find((d) => d.id === id)!;
const standing = (s: GameState, id: string): boolean => {
  const def = POWER_DEFS[id];
  return !!def && powerExists(def, s.year) && !s.foreign?.[id]?.gone;
};

/** The day happens: at Libyssa, Bithynia stands under Prusias I; in 182 BC, Pharnaces and Eumenes are at war; in AD
 *  37, Tiberius reigns, the Nabataeans stand, and his order to make war on Aretas has been told. */
export function holds(s: GameState, d: LegateDay): boolean {
  if (d.id === 'lr_libyssa') return standing(s, 'bithynia') && rulerIn(POWER_DEFS.bithynia, s.year, s.month)?.name === 'Prusias I';
  if (d.id === 'lr_pharnaces') return standing(s, 'pontus') && standing(s, 'pergamon') && (s.foreignWars ?? []).some((w) => w.id === 'pontus_pergamon');
  return reigningPrinceps(s)?.hist === 'tiberius_c' && standing(s, 'nabataeans') && s.flags.fn_aretas_antipas !== undefined;
}

/** The player is there: alive, free, not Caesar himself; for the two embassies a senator in Rome of age, with no post,
 *  staff or command to keep him; for the march on Petra, the governor of Syria. */
export function there(s: GameState, d: LegateDay): boolean {
  const pc = player(s);
  if (!pc.alive || pc.exiled || s.princepsId === s.playerId) return false;
  if (d.id === 'lr_petra') return s.player.command?.province === 'syria';
  return !!pc.senator && s.player.inRome && !s.player.command && !s.player.post && !s.player.staffPost && age(s, pc) >= L.minAge;
}

/** The scene needs its man: at Libyssa, Flamininus alive and not of your house (without him the day is a line). */
const sceneMan = (s: GameState, d: LegateDay): boolean => d.id !== 'lr_libyssa' || !!living(s, 'flamininus');
const stillOn = (id: string) => (s: GameState): boolean => holds(s, dayOf(id)) && there(s, dayOf(id)) && sceneMan(s, dayOf(id));

/** A people's regard for you, while it stands: "the Pergamenes' regard for you +6 (0 → 6)". */
function regard(s: GameState, id: string, d: number): string {
  if (!standing(s, id)) return '';
  const f = foreignOf(s, id);
  const before = Math.round(f.you ?? 0);
  f.you = clamp(before + d, -100, 100);
  return `${poss(POWER_DEFS[id].people)} regard for you ${sg(f.you - before)} (${num(before)} → ${num(f.you)})`;
}
const regardLabel = (id: string): string => `${poss(POWER_DEFS[id].people)} regard for you`;

/** Flamininus' opinion of you, while he lives. */
function flamininus(s: GameState, d: number): string {
  const p = living(s, 'flamininus');
  if (!p) return '';
  addOpinion(p, d, 'what you said at King Prusias\' court');
  return `Flamininus' opinion of you ${sg(d)}`;
}
/** Caesar by his name, and his opinion of you. */
const caesarCalled = (s: GameState): string => caesarName(s, reigningPrinceps(s));
const caesarLabel = (s: GameState): string => `${poss(caesarCalled(s))} opinion of you`;
function caesar(s: GameState, d: number): string {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  addOpinion(pr, d, 'how you marched on King Aretas');
  return `${caesarLabel(s)} ${sg(d)}`;
}

/** The courts a legate rode to, for the map of a life (engine/iterVitae.ts): the day's power and the king he saw.
 *  The march on Aretas is a governor's command, already on the map. */
const WENT: Record<string, [string, string]> = { lr_libyssa: ['bithynia', 'King Prusias'], lr_pharnaces: ['pontus', 'King Pharnaces'] };
/** What the house did, kept as "choice|personId|year", and written into its chronicle. */
function did(s: GameState, id: string, choice: string, chronicle: string): void {
  s.sflags[dayOf(id).key] = `${choice}|${s.playerId}|${s.year}`;
  if (WENT[id]) noteJourney(s, WENT[id][0], 'embassy', WENT[id][1]);
  const pc = player(s);
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${pc.praenomen} ${pc.nomen} ${chronicle}.`);
}
/** The one who did it: "You", or "Gaius Vibius Pansa of your house". */
export function doer(s: GameState, key: string): { choice: string; who: string; year: number } | undefined {
  const [choice, id, y] = (s.sflags[key] ?? '').split('|');
  if (!choice || !id) return undefined;
  const year = Number(y);
  if (id === s.playerId) return { choice, who: 'You', year };
  const p = s.people[id];
  return p && p.familyId === player(s).familyId ? { choice, who: `${shortName(p)} of your house`, year } : undefined;
}

// ————— the lines for everyone else —————

const LAST_WORDS = '"Let us free the Roman people from their long fear," he says, "since they cannot wait for an old man to die."';
/** "Titus Quinctius Flamininus", while he lives. */
const flamName = (s: GameState): string | undefined => { const f = living(s, 'flamininus'); return f ? [f.praenomen, f.nomen, f.cognomen].filter(Boolean).join(' ') : undefined; };
/** The day told to a man who was not there. */
function away(s: GameState, d: LegateDay): string {
  if (d.id === 'lr_libyssa') {
    const f = flamName(s);
    return `${f ?? 'The Senate\'s envoys'} ${f ? 'has' : 'have'} gone to King Prusias of Bithynia and asked for Hannibal. Prusias' soldiers surrounded the old man's house at Libyssa, and he drank the poison he had long kept ready. ${LAST_WORDS.replace('he says', 'he said')}`;
  }
  if (d.id === 'lr_pharnaces') return 'The Senate\'s envoys have gone out to King Pharnaces of Pontus and King Eumenes of Pergamon, to look into their war and bid them keep the peace. The kings have received them with honour, and the war goes on.';
  return '';
}

// ————— the scenes —————

/** Hannibal's end at Libyssa, as each choice tells it. */
const LIBYSSA = `Prusias will not hand over a guest with his own hands, but he does not stand in the way. His soldiers surround Hannibal's house at Libyssa, by the Gulf of Nicomedia. It has seven ways out, some of them hidden, and the boy Hannibal sends to look comes back to say that every one is held. Hannibal calls for the poison he has long kept ready. ${LAST_WORDS} He calls on the gods of hospitality to punish the king who has broken faith with his guest, and drinks.`;

const EV: Record<string, EventDef> = {
  lr_libyssa: {
    id: 'lr_libyssa', image: '🐍', title: () => 'Hannibal at Libyssa', valid: stillOn('lr_libyssa'),
    text: (s) => { const F = flamName(s) ?? 'Titus Quinctius Flamininus'; return `The Senate is sending ${F}, who beat King Philip at Cynoscephalae and proclaimed the freedom of the Greeks, to King Prusias of Bithynia, and you are one of the envoys who go with him. Prusias has been at war with King Eumenes of Pergamon, Rome's friend, and the Senate wants the war ended. Everyone knows what else is at Prusias' court: Hannibal, sixty-four years old, who fled to him when Antiochus made peace with Rome, and who has been winning his battles for him.\n\nAt Nicomedia the king receives you with every honour. At dinner someone speaks of Hannibal, and Prusias goes quiet. Afterwards, in the envoys' rooms, Flamininus says he means to ask the king for the old man. He looks at you.`; },
    options: [
      { label: 'Back Flamininus: tell the king Rome wants Hannibal.',
        hint: () => `Flamininus' opinion of you +${L.liBackFlam}; Dignitas +${L.liBackDig}`,
        effect: (s) => {
          did(s, 'lr_libyssa', 'back', 'rode with Flamininus to King Prusias of Bithynia and asked for Hannibal');
          return fx.join(`You say it to the king's face in his hall at Nicomedia: Rome's friendship is not for a king who keeps Rome's oldest enemy at his table. ${LIBYSSA}`,
            flamininus(s, L.liBackFlam), fx.dignitas(s, L.liBackDig));
        } },
      { label: 'Tell Flamininus an old man in exile is no danger to Rome.',
        hint: (s) => `Flamininus' opinion of you ${sg(L.liSpareFlam)}. Oratory check (${pct(fx.checkChance(s, 'oratory', L.liSpareDc))}): Dignitas +${L.liSpareDig}, for many at Rome will think as you do; otherwise Dignitas ${sg(L.liSpareFailDig)}, as soft on Rome's oldest enemy`,
        effect: (s) => {
          did(s, 'lr_libyssa', 'spare', 'rode with Flamininus to King Prusias of Bithynia, and spoke against hounding Hannibal to his death');
          const ok = fx.roll(s, fx.checkChance(s, 'oratory', L.liSpareDc));
          return fx.join(`Hannibal is old, you tell Flamininus, and a king's guest; it is beneath the Roman people to hunt an exile to his death. He hears you out, and goes to the king all the same. ${LIBYSSA}`,
            flamininus(s, L.liSpareFlam),
            // Cannae as history had it, unless this game's went the other way (Round 481: engine/histwars.ts)
            ok ? 'At Rome many of the elders say what you said, that the deed was beneath the Roman people' : `At Rome they say you were soft on ${s.sflags.hwc_hannibal_cannae === 'won' ? 'the man who burned Italy for fifteen years' : 'the man who destroyed the legions at Cannae'}`,
            fx.dignitas(s, ok ? L.liSpareDig : L.liSpareFailDig));
        } },
      { label: 'Leave Hannibal to Flamininus, and work out with Prusias\' ministers the terms Eumenes will take.',
        hint: (s) => `Stewardship check (${pct(fx.checkChance(s, 'stewardship', L.liTermsDc))}): ${regardLabel('pergamon')} +${L.liTermsPerg}, ${regardLabel('bithynia')} +${L.liTermsBith} and Dignitas +${L.liTermsDig}; otherwise Stress +${L.liTermsFailStress} and ${regardLabel('bithynia')} ${sg(L.liTermsFailBith)}`,
        effect: (s) => {
          did(s, 'lr_libyssa', 'terms', 'went with Flamininus to King Prusias of Bithynia and worked out the terms of his peace with King Eumenes');
          if (fx.roll(s, fx.checkChance(s, 'stewardship', L.liTermsDc))) {
            return fx.join(`For three days you go over the frontier along the Hellespont, town by town, with the king's ministers, until they have terms Eumenes will take and Prusias can swallow. The peace is as much your work as anyone's. ${LIBYSSA}`,
              regard(s, 'pergamon', L.liTermsPerg), regard(s, 'bithynia', L.liTermsBith), fx.dignitas(s, L.liTermsDig));
          }
          return fx.join(`The king's ministers argue over every town along the Hellespont and give way on none, and you leave the terms for the Senate to settle. ${LIBYSSA}`,
            fx.stress(s, L.liTermsFailStress), regard(s, 'bithynia', L.liTermsFailBith));
        } },
    ],
  },
  lr_pharnaces: {
    id: 'lr_pharnaces', image: '🤝', title: () => 'Envoys to Two Kings', valid: stillOn('lr_pharnaces'),
    text: () => 'The envoys of King Pharnaces of Pontus and King Eumenes of Pergamon have been accusing each other before the House, and the Senate is sending envoys of its own to look into their war. You are one of them. Pharnaces has seized the Greek city of Sinope for his capital and sent his army into Galatia and Paphlagonia; Eumenes and his father-in-law, King Ariarathes of Cappadocia, are fighting him. The Senate wants to know who began it, and to bid them both keep the peace.\n\nAt Pergamon, Eumenes\' brother Attalus shows you a list of the Galatian villages Pharnaces\' men have burned. At Sinope, Pharnaces gives you a feast and an account of Eumenes\' wrongs. On your last night there, the king\'s chamberlain asks to see you alone, and brings a chest with him.',
    options: [
      { label: 'Report to the Senate that Pharnaces began the war.',
        hint: () => `Dignitas +${L.phBlameDig}; ${regardLabel('pergamon')} +${L.phBlamePerg}; ${regardLabel('pontus')} ${sg(L.phBlamePontus)}`,
        effect: (s) => {
          did(s, 'lr_pharnaces', 'blame', 'went out for the Senate to King Pharnaces of Pontus and King Eumenes of Pergamon, and laid their war at Pharnaces\' door');
          return fx.join('You send the chest back unopened and tell the House what you saw: Sinope taken, Galatia burned, and Pharnaces\' army on land that was never his. The Senate thanks you and sends no army. The war goes on',
            fx.dignitas(s, L.phBlameDig), regard(s, 'pergamon', L.phBlamePerg), regard(s, 'pontus', L.phBlamePontus));
        } },
      { label: 'Take the chest, and write a report that blames neither king.',
        hint: () => `+${fmtMoney(L.phGift)} denarii; ${pct(L.phGiftRisk)} that Attalus hears of it: Dignitas ${sg(L.phGiftFailDig)} and ${regardLabel('pergamon')} ${sg(L.phGiftFailPerg)}`,
        effect: (s) => {
          did(s, 'lr_pharnaces', 'gift', 'went out for the Senate to King Pharnaces of Pontus and King Eumenes of Pergamon, and took Pharnaces\' gift');
          const found = fx.roll(s, L.phGiftRisk);
          return fx.join('The chest is full of Pontic silver. Your report says that both kings have their grievances and both should keep the peace, which no one in the House can quarrel with. The war goes on',
            fx.money(s, L.phGift),
            found ? 'But Attalus has friends among Pharnaces\' servants, and the story of the chest is all over the Forum by the autumn' : '',
            found ? fx.dignitas(s, L.phGiftFailDig) : '', found ? regard(s, 'pergamon', L.phGiftFailPerg) : '');
        } },
      { label: 'Press both kings to hold their lines and send envoys to Rome.',
        hint: (s) => `Oratory check (${pct(fx.checkChance(s, 'oratory', L.phPressDc))}): Dignitas +${L.phPressDig}, and ${regardLabel('pontus')} and ${regardLabel('pergamon')} +${L.phPressRegard} each; otherwise Stress +${L.phPressFailStress} and Dignitas ${sg(L.phPressFailDig)}`,
        effect: (s) => {
          did(s, 'lr_pharnaces', 'press', 'went out for the Senate to King Pharnaces of Pontus and King Eumenes of Pergamon, and pressed them to keep the peace');
          if (fx.roll(s, fx.checkChance(s, 'oratory', L.phPressDc))) {
            return fx.join('You send the chest back and speak to each king as a friend of the Roman people: let him hold what he holds and send his envoys to Rome, and the Senate will judge between them. Both promise. Neither keeps the promise long, but both remember the envoy who spoke to them as kings. The war goes on',
              fx.dignitas(s, L.phPressDig), regard(s, 'pontus', L.phPressRegard), regard(s, 'pergamon', L.phPressRegard));
          }
          return fx.join('You send the chest back and talk peace to each king in turn. Pharnaces smiles and talks of Eumenes\' wrongs; Attalus says his brother will hear of no peace while Sinope is held. You come home with nothing to report but the war, which goes on',
            fx.stress(s, L.phPressFailStress), fx.dignitas(s, L.phPressFailDig));
        } },
    ],
  },
  lr_petra: {
    id: 'lr_petra', image: '🦅', title: () => 'The March on Petra', valid: stillOn('lr_petra'),
    text: (s) => { const C = caesarCalled(s); return `${poss(C)} letter has come from Capri. King Aretas of the Nabataeans has destroyed the army of Herod Antipas, and ${C} orders you to make war on him and bring him back in chains, or send his head. You have two legions, with the light troops and the horse of the kings who serve Rome, and Petra lies beyond Judaea and the desert.\n\nAt Ptolemais the leading men of the Jews come out to meet you. The straight road south runs through Judaea, and they beg you not to march through their land with the images on the standards, which their law forbids. Antipas, who wants Aretas punished, would have you march at once. Your officers wait for your word.`; },
    options: [
      { label: 'March at once, by the straight road through Judaea, standards and all.',
        hint: (s) => `${caesarLabel(s)} +${L.peFastCaesar}. Martial check (${pct(fx.checkChance(s, 'martial', L.peFastDc))}): Dignitas +${L.peFastDig}; otherwise Dignitas ${sg(L.peFastFailDig)} and Stress +${L.peFastFailStress}. ${cap(regardLabel('nabataeans'))} ${sg(L.peFastNab)}`,
        effect: (s) => {
          did(s, 'lr_petra', 'fast', 'was ordered by Tiberius to make war on King Aretas of the Nabataeans, and marched at once');
          const ok = fx.roll(s, fx.checkChance(s, 'martial', L.peFastDc));
          return fx.join('Caesar\'s order does not wait on the customs of the Jews, you tell them. The legions march south with their standards',
            ok ? 'and the march goes well: the army is past the Jordan in good order, and the desert road to Petra lies open'
              : 'and the march goes badly: crowds lie down in the road before the standards, the baggage falls behind, and the army crawls south',
            caesar(s, L.peFastCaesar), fx.dignitas(s, ok ? L.peFastDig : L.peFastFailDig), ok ? '' : fx.stress(s, L.peFastFailStress), regard(s, 'nabataeans', L.peFastNab));
        } },
      { label: 'Send the army round by the Great Plain, and go up to Jerusalem yourself for their feast.',
        hint: () => `Dignitas +${L.pePlainDig}; Stress ${sg(L.pePlainStress)}; ${regardLabel('nabataeans')} ${sg(L.pePlainNab)}`,
        effect: (s) => {
          did(s, 'lr_petra', 'plain', 'was ordered by Tiberius to make war on King Aretas of the Nabataeans, and sent the army round by the Great Plain');
          return fx.join('The legions take the long road round by the Great Plain, and you go up to Jerusalem with Antipas and your friends to sacrifice at the feast the Jews are keeping. The people line the streets to see the Roman who spared their law, and the war will wait a few days',
            fx.dignitas(s, L.pePlainDig), fx.stress(s, L.pePlainStress), regard(s, 'nabataeans', L.pePlainNab));
        } },
      { label: 'Write to Aretas first, and march slowly.',
        hint: (s) => `Oratory check (${pct(fx.checkChance(s, 'oratory', L.peSlowDc))}): ${regardLabel('nabataeans')} +${L.peSlowNab} and Dignitas +${L.peSlowDig}; otherwise ${caesarLabel(s)} ${sg(L.peSlowFailCaesar)}`,
        effect: (s) => {
          did(s, 'lr_petra', 'slow', 'was ordered by Tiberius to make war on King Aretas of the Nabataeans, and wrote to the king before he marched');
          if (fx.roll(s, fx.checkChance(s, 'oratory', L.peSlowDc))) {
            return fx.join('Your letter goes ahead of the army: Caesar wants satisfaction for Antipas, not a war in the desert. Aretas answers courteously and asks for time, and the legions move south a stage at a time',
              regard(s, 'nabataeans', L.peSlowNab), fx.dignitas(s, L.peSlowDig));
          }
          return fx.join('Aretas answers with compliments and nothing else, and Antipas writes to Capri that the governor of Syria is in no hurry to obey Caesar', caesar(s, L.peSlowFailCaesar));
        } },
    ],
  },
};

// ————— the echo —————

const diedSince = (s: GameState, keys: string[], year: number): boolean =>
  Object.values(s.people).some((p) => !!p.hist && keys.includes(p.hist) && !p.alive && (p.deathYear ?? -9999) >= year);

/** Tiberius dies in March AD 37, and the war on Aretas ends before it begins: told once, after his death, to everyone,
 *  in the words of the man who marched (yours, or your kinsman's) or else of Vitellius. */
const PETRA_ECHO = { id: 'lrEchoPetra', year: 37, month: 3, until: 38 };
function petraEcho(s: GameState): string {
  const pr = reigningPrinceps(s);
  const C = pr && pr.hist !== 'tiberius_c' ? caesarName(s, pr) : 'the new Caesar';
  const birds = 'In Petra, they say, King Aretas had read in the flight of birds that the army would never reach his city.';
  const d = doer(s, 'lrPetra');
  if (!d) return `Lucius Vitellius, the governor of Syria, was marching on King Aretas of the Nabataeans at Tiberius' orders when he heard at Jerusalem that Tiberius was dead. He has made the people swear to ${C} and sent his legions back to winter quarters, for the war cannot go on without the new Caesar's word. ${birds}`;
  if (d.choice === 'fast') return `Tiberius is dead. ${d.who} heard of it on the road to Petra, with the army already past the Jordan, made the soldiers swear to ${C}, and sent the legions back to winter quarters, for the war cannot go on without the new Caesar's word. ${birds}`;
  if (d.choice === 'plain') return `Tiberius is dead. ${d.who} heard of it at Jerusalem on the fourth day of the feast, made the people swear to ${C}, and sent the legions on the Great Plain back to winter quarters, for the war cannot go on without the new Caesar's word. ${birds}`;
  return `Tiberius is dead. ${d.who} heard of it with the legions still a few stages south of Antioch and King Aretas' letter asking for time still unanswered, made the province swear to ${C}, and sent the army back to winter quarters, for the war cannot go on without the new Caesar's word. ${birds}`;
}

/** Each month: a day due this month comes to a player who is there as a scene, or is told in a line; and the echo of
 *  the march on Petra comes once Tiberius is dead. */
export function legatiRegumMonthly(s: GameState): void {
  if (s.gameOver) return;
  for (const d of LEGATE_DAYS) {
    if (d.year !== s.year || s.month < d.month || s.flags[d.id] !== undefined) continue;
    s.flags[d.id] = s.year;
    if (!holds(s, d)) continue;
    s.flags[`${d.id}_held`] = s.year;
    if (there(s, d) && sceneMan(s, d)) s.pending.push({ eventId: d.id, ctx: {} });
    else if (player(s).alive) { const line = away(s, d); if (line) log(s, line, 'world'); }
  }
  const e = PETRA_ECHO;
  if (s.flags[e.id] === undefined && s.year * 12 + s.month >= e.year * 12 + e.month) {
    if (s.year > e.until || s.flags.lr_petra_held === undefined) s.flags[e.id] = s.year;
    else if (diedSince(s, ['tiberius_c'], e.year)) {
      s.flags[e.id] = s.year;
      if (player(s).alive) log(s, petraEcho(s), 'world');
    }
  }
}

Object.assign(EVENTS, EV);
