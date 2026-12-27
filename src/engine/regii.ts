// Kings' sons in Rome. Rome kept the sons of kings as pledges and raised them in its great houses, and some went home
// to reign with Roman friends and Roman habits: Demetrius, a hostage for his father Seleucus IV, slipped away down the
// Tiber with Polybius' help and took the Seleucid throne (Polybius 31.2, 31.11–15; Appian, Syrian Wars 45–47); Juba II,
// carried as a child in Caesar's triumph, grew up in Rome a scholar and was given Mauretania (Plutarch, Caesar 55; Dio
// 53.26); Phraates IV sent all his sons to Augustus, "not because he was beaten in war, but seeking our friendship"
// (Res Gestae 32; Strabo 16.1.28), and the Parthians later asked for Vonones as their king (Tacitus, Annals 2.1–2);
// Agrippa, Herod's grandson, was raised in Rome with Drusus, Tiberius' son, and ran up debts past paying before he
// was a king (Josephus, Antiquities 18.143–147, 19.274). A senator of standing in Rome in those years may find the
// boy lodged in his own house, by the Senate's decree or by Caesar's word; when the prince reigns at home he remembers
// it (his court's regard and attitude, engine/foreignState.ts). Wire regiiMonthly into turn.ts.
// Round 407 added three princes so that more start dates reach one: Antiochus, Antiochus the Great's younger son, a
// hostage of the peace of Apamea until his nephew Demetrius replaced him (Appian, Syrian Wars 39, 45; Polybius 21.42),
// king of Syria 175–164 BC, for the 218 BC start; Antigonus, son of Aristobulus II, kept in Rome after Pompey's triumph
// until he escaped with his father in 56 BC (Josephus, Antiquities 14.79, 14.92–97; Jewish War 1.171–174), king in
// Jerusalem 40–37 BC, for the 91 BC start; and Tiridates, son of King Khosrov of Armenia, raised in the Roman empire
// after his father's murder and restored by Diocletian in AD 287 (Agathangelos 34–46; Movses Khorenatsi 2.76–82), for
// the AD 250 start. Juba already serves the 63 BC start.
// Round 484 added two more, and the day the Senate decided a prince's going home. Demetrius, Philip V's younger son,
// given as a hostage at the truce after Cynoscephalae and kept by the peace of 196 BC (Polybius 18.39.5; Livy 33.13.14,
// 33.30.10), sent home in 191 BC for his father's help against Antiochus (Livy 36.35.12–13), back in Rome as Philip's
// envoy in 184–183 BC (Polybius 23.1–3; Livy 39.47), and put to death by his father on Perseus' word in 180 BC (Livy
// 40.5–16, 40.20–24): he never reigned, so his father's court remembers your house when he goes home, and his death is
// told in its year. And Tigranes, son of Artavasdes of Armenia, whom Octavian would not send home to his brother
// Artaxias, who had killed the Romans left in Armenia (Cassius Dio 51.16.2), until the Armenians asked for him in 20 BC
// and Tiberius set the diadem on his head (Dio 54.9.4–5; Res Gestae 27; Suetonius, Tiberius 9.1). In the year a
// prince's going home came before the House (ask), his host may speak for it or against it; the House decides as it
// did: it let Demetrius of Macedon go in 191 BC and took young Demetrius of Syria in his uncle Antiochus' place in
// 178 BC (Appian, Syrian Wars 45), and refused Demetrius' own plea after Antiochus IV died (Polybius 31.2).
import type { GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { chance, clamp } from './rng';
import { age, isPrinceps, log, player, playerFamilyMembers, rankOf, whoseName } from './util';
import { caesarsWar } from './timeline';
import { foreignOf, powersNow, rulerNow } from './foreignState';
import { POWER_DEFS } from '../data/powers';
import * as fx from './effects';
import { knowExterus } from './exteri';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;

export interface RegiusDef {
  id: string;
  name: string;
  /** the power he will rule (data/powers.ts), and his name among its rulers there */
  power: string;
  ruler: string;
  /** the years he lives in a Roman house: the first, and the year he leaves */
  from: number;
  to: number;
  /** born about this year (only to find a son of your house near his age) */
  born: number;
  /** whose word lodges him with you */
  by: 'senate' | 'caesar';
  /** his countrymen's plot to take him home (Demetrius) */
  plot?: boolean;
  /** how the plot comes to your study, for a prince other than Demetrius (whose is Polybius') */
  escape?: string;
  /** who he is, as the scene that brings him says it */
  came: string;
  /** how he goes, for the log */
  leaves: string;
  /** the same when you are Caesar yourself; and when Rome has no Caesar to send him */
  leavesYou?: string;
  leavesHouse?: string;
  /** he never reigns (Demetrius of Macedon): his father's court remembers your house the day he goes home, not the day
   *  he would reign, and `end` tells what became of him; `ruler` is then only his name */
  never?: boolean;
  /** a prince who never reigns: the year he came back to Rome as his father's envoy, told when he went home your house's
   *  friend; and the year and the manner of his death (`warm`: the words added when he was your house's friend) */
  visit?: { year: number; line: string };
  end?: { year: number; line: string; warm: string };
  /** the year his going home came before the Senate, and whether the House let him go: his host's scene in the House */
  ask?: { year: number; granted: boolean; plea: string; why?: string };
}

export const REGII: RegiusDef[] = [
  // one of the twenty hostages of the peace of Apamea, 188 BC (Polybius 21.42; Appian, Syrian Wars 39); replaced by his
  // nephew Demetrius (Appian, Syrian Wars 45), he was at Athens when his brother Seleucus IV was murdered and took the
  // throne; Antiochus IV reigned 175–164 BC (data/powers.ts)
  { id: 'antiochus', name: 'Antiochus', power: 'seleucids', ruler: 'Antiochus IV', from: -188, to: -178, born: -215, by: 'senate',
    ask: { year: -178, granted: true, plea: 'King Seleucus\' envoys are before the House with his son Demetrius, a boy of eight, whom they offer as Rome\'s pledge in his uncle Antiochus\' place' },
    came: 'the younger son of King Antiochus the Great of Syria, given to Rome as a pledge of the peace his father made after Magnesia',
    leaves: 'his nephew Demetrius has come from Syria to take his place as Rome\'s pledge, and he sails east by way of Athens' },
  // sent by Seleucus IV in place of his brother Antiochus (Appian, Syrian Wars 45), a hostage of the peace of Apamea
  // (Polybius 21.42); refused leave to go home after
  // Antiochus IV died, he fled in 162 BC on a Carthaginian ship bound for Tyre, the plan Polybius' (Polybius 31.2,
  // 31.11–15); Demetrius I reigned 162–150 BC (data/powers.ts)
  { id: 'demetrius', name: 'Demetrius', power: 'seleucids', ruler: 'Demetrius I', from: -178, to: -162, born: -186, by: 'senate', plot: true,
    ask: { year: -163, granted: false, plea: 'Demetrius himself stands before the House: his uncle Antiochus is dead in Persis, a boy of nine sits on the throne of Syria, and he asks the fathers to send him home to take what was his father\'s',
      why: 'a boy on the throne of Syria suits Rome better than a grown man' },
    came: 'the son of King Seleucus IV of Syria, sent to Rome in place of his uncle Antiochus as a pledge of the peace his grandfather made with Rome',
    leaves: 'he is gone down the Tiber by night on a Carthaginian ship bound for Tyre, and the Senate learns it four days later' },
  // given at the truce after Cynoscephalae, 197 BC (Polybius 18.39.5; Livy 33.13.14) and kept by the peace of 196 BC
  // (Livy 33.30.10); sent home in 191 BC (Livy 36.35.12–13); his embassy of 184–183 BC (Polybius 23.1–3; Livy 39.47);
  // Perseus' charge, the letter said to be Flamininus', and his death in 180 BC (Livy 40.5–16, 40.20–24). He never reigned.
  { id: 'demetrius_mac', name: 'Demetrius', power: 'macedon', ruler: 'Demetrius', from: -196, to: -191, born: -207, by: 'senate', never: true,
    came: 'the younger son of King Philip of Macedon, given to Rome as a pledge of the peace his father made after Cynoscephalae',
    leaves: 'the Senate has sent him home to his father, for Philip\'s help against Antiochus, and he sails for Macedon',
    ask: { year: -191, granted: true, plea: 'King Philip\'s envoys are before the House to rejoice with it over the victory at Thermopylae, and they ask a favour for the help their king gave against Antiochus: his son Demetrius, sent home to him' },
    visit: { year: -183, line: 'Demetrius is in Rome again, a young man now and his father\'s envoy, to answer before the Senate for the towns Philip holds in Thrace. The fathers hear him kindly for the years he spent among them, and he dines at your house as a son of it' },
    end: { year: -180, line: 'Word comes from Macedon that King Philip has had his son Demetrius put to death. Perseus told their father that his brother meant to flee to Rome and take the crown from Roman hands, and showed him a letter said to be from Titus Quinctius Flamininus', warm: ' Your house has lost its friend at Philip\'s court' } },
  // led with his father Aristobulus II in Pompey's triumph of 61 BC and kept in Rome; father and son escaped in 56 BC
  // (Josephus, Antiquities 14.79, 14.92–97; Jewish War 1.171–174); Antigonus reigned in Jerusalem 40–37 BC (data/powers.ts)
  { id: 'antigonus', name: 'Antigonus', power: 'judaea', ruler: 'Antigonus', from: -61, to: -56, born: -80, by: 'senate', plot: true,
    came: 'the son of Aristobulus, once king and high priest in Jerusalem, who walked with his father in Pompey\'s triumph',
    escape: 'Aristobulus, his father, kept in Rome since Pompey\'s triumph, means to slip away to Judaea with his son, and tonight a freedman of the father\'s comes to your study: horses are wanted at the Capena gate, and a word to a ship\'s master at Brundisium.',
    leaves: 'he is gone with his father on the road to Brundisium, bound for Judaea, and the Senate learns it too late' },
  // led as a child in Caesar's triumph of 46 BC (Plutarch, Caesar 55); given Mauretania in 25 BC (Dio 53.26); Juba II
  // reigned 25 BC–AD 23 (data/powers.ts)
  { id: 'juba', name: 'Juba', power: 'mauri', ruler: 'Juba II', from: -46, to: -26, born: -50, by: 'caesar',
    came: 'the son of King Juba of Numidia, who killed himself after Thapsus; the boy was carried in Caesar\'s triumph, too small to know what it was',
    leaves: 'Caesar gives him a kingdom in Mauretania, and he sails with more books than soldiers',
    leavesYou: 'you give him a kingdom in Mauretania, and he sails with more books than soldiers',
    leavesHouse: 'the Senate gives him a kingdom in Mauretania, and he sails with more books than soldiers' },
  // a son of Artavasdes II, whom Antony led to Alexandria in chains (Plutarch, Antony 50); Octavian kept Artaxias'
  // brothers because Artaxias had killed the Romans left in Armenia (Dio 51.16.2); asked for by the Armenians in 20 BC
  // and crowned by Tiberius from the tribunal (Dio 54.9.4–5; Res Gestae 27; Tacitus, Annals 2.3; Velleius 2.94.4;
  // Suetonius, Tiberius 9.1); Tigranes III reigned 20–8 BC (data/powersEast.ts)
  { id: 'tigranes', name: 'Tigranes', power: 'armenia', ruler: 'Tigranes III', from: -30, to: -20, born: -50, by: 'caesar',
    came: 'a son of King Artavasdes of Armenia, whom Antony led in chains to Alexandria; Caesar will not send him home to his brother Artaxias, who killed the Romans left in Armenia',
    leaves: 'the Armenians have sent to Caesar for him, and Tiberius takes him east with an army to set him on his father\'s throne',
    leavesYou: 'the Armenians have sent to you for him, and you send him east with an army to be set on his father\'s throne',
    leavesHouse: 'the Armenians have sent to the Senate for him, and he goes east with an army to be set on his father\'s throne' },
  // one of the four sons Phraates IV sent to Augustus about 10 BC (Strabo 16.1.28; Res Gestae 32); asked for as king by
  // the Parthian nobles and sent by Augustus (Tacitus, Annals 2.1–2); Vonones I reigned AD 8–12 (data/powers.ts)
  { id: 'vonones', name: 'Vonones', power: 'parthia', ruler: 'Vonones I', from: -10, to: 7, born: -22, by: 'caesar',
    came: 'the eldest son of Phraates IV, King of Kings of Parthia, who sent all his sons to Augustus, not because he was beaten in war but to seek Rome\'s friendship',
    leaves: 'the Parthian nobles have sent to Caesar for him, and he goes east to be their king',
    leavesYou: 'the Parthian nobles have sent to you for him, and he goes east to be their king',
    leavesHouse: 'the Parthian nobles have sent to the Senate for him, and he goes east to be their king' },
  // brought to Rome by his mother Berenice before Herod's death, raised with Drusus; after Drusus died (AD 23) he left
  // Rome deep in debt (Josephus, Antiquities 18.143–147); king of Judaea AD 41–44 (Antiquities 19.274; data/powers.ts)
  { id: 'agrippa', name: 'Agrippa', power: 'judaea', ruler: 'Agrippa I', from: -5, to: 22, born: -11, by: 'caesar',
    came: 'the grandson of King Herod, whose father Herod put to death; his mother has brought him to Rome, and Caesar\'s house has taken him up',
    leaves: 'his friend Drusus is dead, his debts are past paying, and he sails home poor to Idumaea' },
  // carried as a baby into the Roman empire when his father Khosrov was murdered, raised there, and restored to Armenia
  // by Diocletian (Agathangelos 34–46; Movses Khorenatsi 2.76–82); Tiridates III reigned AD 287–330 (data/powers.ts)
  { id: 'tiridates', name: 'Tiridates', power: 'armenia', ruler: 'Tiridates III', from: 271, to: 286, born: 250, by: 'caesar',
    came: 'the son of King Khosrov of Armenia, who was murdered at the Persian king\'s bidding; his father\'s friends carried him into the empire as a baby, and he has grown up speaking Greek and Latin',
    leaves: 'Caesar gives him an army, and he rides east to take back his father\'s throne from the Persians',
    leavesYou: 'you give him an army, and he rides east to take back his father\'s throne from the Persians',
    leavesHouse: 'the Senate gives him an army, and he rides east to take back his father\'s throne from the Persians' },
];
const defOf = (id: unknown) => REGII.find((r) => r.id === id);

/** The kings your house raised who reign now (engine/exteri.ts records with role 'prince', at home, ruling their
 *  court that stands): each writes to the heir once when the head of the house changes (engine/memoria.ts, the heir's
 *  letter scene; sflags.memRexHeir lists the kings who have). Pure. */
export function raisedKings(s: GameState): { power: string; name: string; key: string }[] {
  const done = (s.sflags.memRexHeir ?? '').split(',');
  return Object.entries(s.exteri ?? {})
    .filter(([k, x]) => x.role === 'prince' && !x.at && !done.includes(k) && stands(s, x.power) && rulerNow(s, x.power) === x.name)
    .map(([key, x]) => ({ power: x.power, name: x.name, key }));
}

/** What the prince's years in your house leave behind, when he reigns at home: his memory of your house at 0 or more
 *  makes his court's regard for you rise and his people warmer to Rome, and him your guest-friend if you have none
 *  there; below 0 he remembers who would have kept him. */
export const REMEMBER = { regard: 30, attitude: 5, badRegard: -20, badAttitude: -5 } as const;
/** The cost of taking him in as a son, and of paying his debts. */
export const KEEP_COST = 3_000;
export const DEBTS = 8_000;
/** A month's chance, in the window, that the prince is lodged with you; and of each scene of his years with you. */
export const LODGE_CHANCE = 0.03;
const SCENE_CHANCE = 0.1;
/** A prince who never reigns, going home: his father's court's regard for you with his memory of your house at 0 or
 *  more (and he your guest-friend there if you have none), and below 0. */
export const PRINCE_HOME = { regard: 20, badRegard: -10 } as const;
/** What a host's word in the House does to the prince's memory of your house, when his going home is decided there. */
export const ASK_MEMORY = 2;
/** The youngest a prince may be to run up debts on the strength of a crown (a boy of six borrows nothing). */
const DEBT_AGE = 16;

const stands = (s: GameState, id: string) => powersNow(s).some((d) => d.id === id);
/** A senator in his seat, who can speak when the House decides a prince's going home. */
const inHouse = (s: GameState) => { const pc = player(s); return !!pc?.alive && pc.senator && !pc.exiled && s.player.inRome && !s.player.command; };
const caesarRules = (s: GameState) => s.year >= -27 && !!s.princepsId && s.princepsId !== s.playerId && !!s.people[s.princepsId]?.alive;
/** "the Senate" or "Caesar": who lodged him with you (Caesar before 27 BC is the dictator, then Octavian). */
const lodger = (_s: GameState, d: RegiusDef) => (d.by === 'caesar' ? 'Caesar' : 'the Senate');
/** A son of yours within five years of the prince's age, alive and still a boy or little more: a man of thirty does not
 *  come home late with a torn tunic (R701b). And you are at home to see it. */
const sonNear = (s: GameState, d: RegiusDef) => (!s.player.inRome ? undefined : playerFamilyMembers(s).find((p) => p.gender === 'm' && player(s).childrenIds.includes(p.id) && age(s, p) >= 8 && age(s, p) <= 20 && s.year - d.born <= 22 && Math.abs(p.birthYear - d.born) <= 5));
const bond = (s: GameState) => s.flags.regiusBond ?? 0;
const memory = (s: GameState, d: number) => { s.flags.regiusBond = bond(s) + d; return `his memory of your house ${sg(d)} (now ${num(bond(s))})`; };
const court = (d: RegiusDef) => POWER_DEFS[d.power]?.people ?? d.power;
/** The hint's last words: what his memory of your house is worth when he reigns (or, one who never reigns, when he
 *  goes home to his father's court). */
const worth = (d: RegiusDef) => (d.never
  ? `when he goes home, a memory of 0 or more: ${court(d)}' regard for you ${sg(PRINCE_HOME.regard)}, and he your guest-friend at his father's court; below 0: regard ${sg(PRINCE_HOME.badRegard)}`
  : `when he reigns, a memory of 0 or more: ${court(d)}' regard for you ${sg(REMEMBER.regard)}, their attitude to Rome ${sg(REMEMBER.attitude)}, and he your guest-friend; below 0: regard ${sg(REMEMBER.badRegard)}, attitude ${sg(REMEMBER.badAttitude)}`);
const mem = (d: number) => `his memory of your house ${sg(d)}`;
/** ": their regard for you +30 (now 45), their attitude to Rome +5 (now 20)", leaving out a number that did not move
 *  (already at its bound), and nothing at all when neither did. */
const moved = (dy: number, y: number, da: number, a: number) => {
  const parts = [dy ? `their regard for you ${sg(dy)} (now ${num(y)})` : '', da ? `their attitude to Rome ${sg(da)} (now ${num(a)})` : ''].filter(Boolean);
  return parts.length ? `: ${parts.join(', ')}` : '';
};

/** May a prince be lodged with you this year: a senator of praetorian rank or higher, at home in Rome, in his window. */
function lodgeable(s: GameState): RegiusDef | undefined {
  const pc = player(s);
  if (!pc.senator || pc.exiled || rankOf(s, pc) < 3 || !s.player.inRome || s.player.command) return undefined;
  const done = (s.sflags.regiiDone ?? '').split(',');
  // Caesar lodges his princes himself: before 27 BC the dictator and then Octavian, after it a living princeps not you
  return REGII.find((d) => !done.includes(d.id) && s.year >= d.from && s.year <= d.to - 2 && stands(s, d.power) && (d.by === 'senate' || (s.year < -27 ? caesarsWar(s) || (!!s.princepsId && s.princepsId !== s.playerId) : caesarRules(s))));
}

/** A boy, or a grown prince (Antiochus came to Rome at about 27). */
const boy = (s: GameState, d: RegiusDef) => s.year - d.born < 18;
const OPEN: Opening[] = [
  { text: (s, c) => { const d = defOf(c.id)!; return `${lodger(s, d) === 'Caesar' ? 'A freedman of Caesar\'s house' : 'A lictor of the consul'} brings ${boy(s, d) ? 'a boy' : 'a young man'} to your door with a letter and a chest of clothes: ${d.name}, ${d.came}. ${lodger(s, d) === 'Caesar' ? 'Caesar asks' : 'The Senate has decreed'} that he live in your house.` } },
  { text: (s, c) => { const d = defOf(c.id)!; return `${lodger(s, d) === 'Caesar' ? 'Caesar has chosen' : 'The Senate has voted, without a division, to choose'} your house for a royal guest: ${d.name}, ${d.came}. He arrives at dusk with two slaves and ${boy(s, d) ? 'a tutor' : 'a secretary'} who speaks no Latin.` } },
  // mid-sentence, only the first clause of his story (R458: a semicolon in `came` broke the sentence)
  { text: (s, c) => { const d = defOf(c.id)!; return `It is an honour, the letter says, and it is not a request. ${d.name}, ${d.came.split(';')[0]}, is to be lodged with a senator whose house is fit for a king's son, and ${lodger(s, d) === 'Caesar' ? 'Caesar has' : 'the fathers have'} named yours.` } },
];

export function regiiMonthly(s: GameState): void {
  if (s.gameOver) return;
  // a prince who has gone home and now reigns remembers your house, in any age and wherever you are
  const gone = defOf(s.sflags.regiusGone);
  if (gone && stands(s, gone.power) && rulerNow(s, gone.power) === gone.ruler) {
    delete s.sflags.regiusGone;
    const b = bond(s);
    delete s.flags.regiusBond;
    // his first letter as king comes to you as a scene, warm or cold (engine/memoria.ts); the court's memory below is
    // its premise, told once here, and the letter adds only its own choices
    s.sflags.memRex = `${gone.id}|${b >= 0 ? 'good' : 'bad'}`;
    s.flags.memRexAt = s.stats.monthsPlayed;
    const f = foreignOf(s, gone.power);
    const y0 = f.you ?? 0, a0 = f.attitude;
    knowExterus(s, gone.power, gone.ruler, 'prince', { at: 'home', note: b >= 0 ? 'took his throne, and remembers your house warmly' : 'took his throne, and remembers who would have kept him' });
    if (b >= 0) {
      f.you = clamp(y0 + REMEMBER.regard, -100, 100);
      f.attitude = clamp(a0 + REMEMBER.attitude, -100, 100);
      let tie = '';
      if (!f.friend) { f.friend = `King ${gone.ruler}`; tie = f.friend; }
      log(s, `${gone.ruler}, who grew up in your house, reigns over ${court(gone)} now, and remembers it${moved(f.you - y0, f.you, f.attitude - a0, f.attitude)}${tie ? `; ${tie} is your guest-friend` : ''}.`, 'good');
    } else {
      f.you = clamp(y0 + REMEMBER.badRegard, -100, 100);
      f.attitude = clamp(a0 + REMEMBER.badAttitude, -100, 100);
      log(s, `${gone.ruler}, who grew up in your house, reigns over ${court(gone)} now, and remembers who would have kept him${moved(f.you - y0, f.you, f.attitude - a0, f.attitude)}.`, 'bad');
    }
    return;
  }
  if (gone && (!stands(s, gone.power) || s.year > gone.to + 30)) { delete s.sflags.regiusGone; delete s.flags.regiusBond; } // the throne never came to him in your lifetime
  fateOf(s);
  if (s.pending.length) return;
  const d = defOf(s.sflags.regius);
  if (d) {
    // the year his going home comes before the House: his host speaks in it, or hears what it decided
    if (d.ask && s.year === d.ask.year && s.flags.regiusAsked === undefined) {
      s.flags.regiusAsked = s.year;
      if (inHouse(s)) { s.pending.push({ eventId: 'regius_release', ctx: { id: d.id } }); return; }
      log(s, d.ask.granted ? `The Senate has voted to send ${d.name} home, while you were away from the House.` : `The Senate has refused ${d.name}'s plea to go home, while you were away from the House.`, 'politics');
      if (d.ask.granted) { leave(s, d); return; }
    }
    // his years in your house: the plot or the day he leaves, and two scenes before it
    if (s.year >= d.to) {
      if (d.plot) { s.pending.push({ eventId: 'regius_plot', ctx: { id: d.id } }); s.flags.regiusStage = 9; return; }
      leave(s, d);
      return;
    }
    const stage = s.flags.regiusStage ?? 0;
    if (stage < 2 && s.year - (s.flags.regiusFrom ?? s.year) >= stage + 1 && chance(s, SCENE_CHANCE)) {
      s.flags.regiusStage = stage + 1;
      const son = sonNear(s, d);
      const ev = stage === 0 && son ? 'regius_son' : s.flags.regiusDebts || s.year - d.born < DEBT_AGE ? '' : 'regius_debts';
      if (ev) s.pending.push({ eventId: ev, ctx: { id: d.id, ...(ev === 'regius_son' && son ? { son: son.id } : {}) } });
    }
    return;
  }
  if (s.sflags.regiusGone) return; // one prince's memory at a time
  const next = lodgeable(s);
  if (next && chance(s, LODGE_CHANCE)) {
    s.sflags.regiiDone = [...(s.sflags.regiiDone ?? '').split(',').filter(Boolean), next.id].join(',');
    const ctx: Ctx = { id: next.id };
    ctx.o = rollOpening(s, 'regius_arrives', OPEN, ctx);
    s.pending.push({ eventId: 'regius_arrives', ctx });
  }
}

/** How he goes, by whose word: Caesar's, yours when you are Caesar, or the Senate's while Rome has none. */
const goes = (s: GameState, d: RegiusDef): string => (isPrinceps(s) ? d.leavesYou : !s.princepsId && s.sflags.triumviri === undefined ? d.leavesHouse : undefined) ?? d.leaves;
/** He leaves your house for home; his memory waits for the day he reigns (or, one who never reigns, is spent now). */
function leave(s: GameState, d: RegiusDef): void {
  log(s, `${d.name} leaves your house: ${goes(s, d)}.`, 'politics');
  delete s.sflags.regius; delete s.flags.regiusFrom; delete s.flags.regiusStage; delete s.flags.regiusDebts; delete s.flags.regiusAsked;
  if (d.never) { homeMemory(s, d); return; }
  knowExterus(s, d.power, d.ruler, 'prince', { born: d.born, at: 'home', note: 'left your house for home' });
  s.sflags.regiusGone = d.id;
}
/** A prince who will never reign goes home: his father's court remembers now how your house treated him, and his later
 *  days wait in sflags.regiusFate ("id|good|0", the last figure 1 once his visit to Rome has been told). */
function homeMemory(s: GameState, d: RegiusDef): void {
  const b = bond(s);
  delete s.flags.regiusBond;
  const f = foreignOf(s, d.power);
  const y0 = f.you ?? 0;
  knowExterus(s, d.power, d.ruler, 'prince', { born: d.born, at: 'home', note: b >= 0 ? 'went home from your house Rome\'s friend' : 'went home from your house glad to be gone' });
  if (b >= 0) {
    f.you = clamp(y0 + PRINCE_HOME.regard, -100, 100);
    let tie = '';
    if (!f.friend) { f.friend = d.ruler; tie = `; ${d.ruler} is your guest-friend at his father's court`; }
    log(s, `${d.name}, who grew up in your house, is home at his father's court, and remembers it${f.you !== y0 ? `: ${court(d)}' regard for you ${sg(f.you - y0)} (now ${num(f.you)})` : ''}${tie}.`, 'good');
  } else {
    f.you = clamp(y0 + PRINCE_HOME.badRegard, -100, 100);
    log(s, `${d.name}, who grew up in your house, is home at his father's court, and does not speak of it${f.you !== y0 ? `: ${court(d)}' regard for you ${sg(f.you - y0)} (now ${num(f.you)})` : ''}.`, 'bad');
  }
  if (d.end) s.sflags.regiusFate = `${d.id}|${b >= 0 ? 'good' : 'bad'}|0`;
}
/** The later days of a prince who never reigned (sflags.regiusFate): his embassy to Rome, told if he went home your
 *  house's friend, and his death in history's year, which takes him from your house's records and from its friendship. */
function fateOf(s: GameState): void {
  const [id, mood, seen] = (s.sflags.regiusFate ?? '').split('|');
  const d = defOf(id);
  if (!d?.end) { delete s.sflags.regiusFate; return; }
  if (!stands(s, d.power)) { delete s.sflags.regiusFate; return; }
  if (d.visit && seen !== '1' && s.year >= d.visit.year && s.year < d.end.year) {
    s.sflags.regiusFate = `${id}|${mood}|1`;
    if (mood === 'good') {
      log(s, `${d.visit.line}.`, 'politics');
      knowExterus(s, d.power, d.ruler, 'prince', { note: 'came to Rome as his father\'s envoy, and dined at your house' });
    }
    return;
  }
  if (s.year < d.end.year) return;
  delete s.sflags.regiusFate;
  const f = foreignOf(s, d.power);
  const friend = !!f.friend && f.friend === d.ruler;
  if (friend) delete f.friend;
  knowExterus(s, d.power, d.ruler, 'prince', { at: 'dead', note: 'was put to death at his father\'s court' });
  log(s, `${d.end.line}.${friend ? `${d.end.warm}: he was your guest-friend there.` : mood === 'good' ? `${d.end.warm}.` : ''}`, mood === 'good' ? 'bad' : 'world');
}
const here = (s: GameState, c: Ctx) => s.sflags.regius === c.id && !!defOf(c.id);
/** He comes to live in your house: his record (engine/exteri.ts), under the name he will reign by. */
function lodged(s: GameState, id: string): void {
  const d = defOf(id);
  if (d) knowExterus(s, d.power, d.ruler, 'prince', { born: d.born, at: 'house', note: 'came to live in your house' });
}

const EV: Record<string, EventDef> = {
  regius_arrives: {
    id: 'regius_arrives', image: '👑', title: () => 'A King’s Son in Your House',
    valid: (_s, c) => !!defOf(c.id),
    text: (s, c) => `${openingText(OPEN, s, c)} He will live under your roof until his own people want him, and kings remember the houses they grew up in.`,
    options: [
      { label: 'Take him in as a son of the house: your table, your tutors, your sons.', hint: (_s, c) => { const d = defOf(c.id); return `−${den(KEEP_COST)}; dignitas +3, for the honour; ${mem(1)}${d ? `; ${worth(d)}` : ''}`; },
        blocked: (s) => (s.player.money < KEEP_COST ? `You need ${den(KEEP_COST)}.` : null),
        effect: (s, c) => { s.sflags.regius = String(c.id); s.flags.regiusFrom = s.year; s.flags.regiusBond = 0; lodged(s, String(c.id)); return fx.join(`${defOf(c.id)!.name} eats at your table that night, and asks the name of every god in your shrine`, fx.money(s, -KEEP_COST), fx.dignitas(s, 3), memory(s, 1)); } },
      { label: 'House him as you are asked, correctly and no more.', hint: (_s, c) => { const d = defOf(c.id); return `Dignitas +3, for the honour${d ? `; ${worth(d)}` : ''}`; },
        effect: (s, c) => { s.sflags.regius = String(c.id); s.flags.regiusFrom = s.year; s.flags.regiusBond = 0; lodged(s, String(c.id)); return fx.join(`${defOf(c.id)!.name} is given rooms off the second courtyard, and a slave to see he wants for nothing`, fx.dignitas(s, 3)); } },
    ],
  },
  // R484: the House decides his going home as it did (granted or refused); his host's word moves only his memory of the
  // house and the host's own standing
  regius_release: {
    id: 'regius_release', image: '🏛️', title: (_s, c) => `Shall ${defOf(c.id)?.name ?? 'the Prince'} Go Home?`,
    valid: (s, c) => here(s, c) && !!defOf(c.id)?.ask,
    text: (s, c) => { const d = defOf(c.id)!; const n = Math.max(1, s.year - (s.flags.regiusFrom ?? s.year)); return `${d.ask!.plea}. ${d.name} has lived under your roof for ${n === 1 ? 'a year' : `${n} years`}, and the fathers look to his host to see which way he leans.`; },
    options: [
      { label: 'Speak for letting him go.',
        hint: (_s, c) => { const d = defOf(c.id); const ok = !!d?.ask?.granted; return `The House ${ok ? 'lets him go' : 'keeps him'} whatever is said. ${ok ? 'Dignitas +1, for a speech on the winning side' : 'Standing with the Optimates −2, for the fathers mean to keep him'}; ${mem(ASK_MEMORY)}${d ? `; ${worth(d)}` : ''}`; },
        effect: (s, c) => {
          const d = defOf(c.id)!;
          if (d.ask!.granted) { const t = fx.join(`You speak for sending ${d.name} home, and the House votes it. He hears who spoke for him`, fx.dignitas(s, 1), memory(s, ASK_MEMORY)); leave(s, d); return t; }
          return fx.join(`You speak for him. The House refuses all the same${d.ask!.why ? `: ${d.ask!.why}` : ''}. ${d.name} hears who spoke for him`, fx.standing(s, 'optimates', -2), memory(s, ASK_MEMORY));
        } },
      { label: 'Speak for keeping him, as Rome\'s pledge.',
        hint: (_s, c) => { const d = defOf(c.id); const ok = !!d?.ask?.granted; return `The House ${ok ? 'lets him go' : 'keeps him'} whatever is said. Standing with the Optimates ${ok ? '+1' : '+2'}, for the hard men like it; ${mem(-ASK_MEMORY)}${d ? `; ${worth(d)}` : ''}`; },
        effect: (s, c) => {
          const d = defOf(c.id)!;
          if (d.ask!.granted) { const t = fx.join(`You speak for keeping ${d.name} as Rome's pledge, and the House votes to send him home all the same. He knows which way his host spoke`, fx.standing(s, 'optimates', 1), memory(s, -ASK_MEMORY)); leave(s, d); return t; }
          return fx.join(`You speak for keeping him, and the House keeps him. ${d.name} knows which way his host spoke`, fx.standing(s, 'optimates', 2), memory(s, -ASK_MEMORY));
        } },
      { label: 'Say nothing: a host has no vote on his guest.',
        hint: (_s, c) => { const d = defOf(c.id); return `The House ${d?.ask?.granted ? 'lets him go' : 'keeps him'} whatever is said. Nothing else changes${d ? `; ${worth(d)}` : ''}`; },
        effect: (s, c) => {
          const d = defOf(c.id)!;
          if (d.ask!.granted) { leave(s, d); return `You keep your seat and your counsel, and the House votes to send ${d.name} home`; }
          return `You keep your seat and your counsel, and the House refuses ${d.name}`;
        } },
    ],
  },
  regius_son: {
    id: 'regius_son', image: '🏹', title: (_s, c) => `${defOf(c.id)?.name ?? 'The Prince'} and Your Son`,
    valid: (s, c) => here(s, c) && !!s.people[String(c.son)]?.alive,
    text: (s, c) => { const d = defOf(c.id)!; const son = s.people[String(c.son)]; return `${d.name} and your son ${son?.praenomen ?? ''} have become inseparable: they ride out to hunt at dawn, quarrel over Homer, and come home late with torn tunics. Your steward says a king's son is no fit friend for a Roman boy; your son says ${d.name} is the only one who understands him.`; },
    options: [
      { label: 'Let them be friends. Kings need Roman friends.', hint: (_s, c) => { const d = defOf(c.id); return `Stress −3, for a house at ease; ${mem(1)}${d ? `; ${worth(d)}` : ''}`; },
        effect: (s, c) => fx.join(`${defOf(c.id)!.name} and your son swear friendship over a hare they killed together`, fx.stress(s, -3), memory(s, 1)) },
      { label: 'Keep your son to his own studies.', hint: (_s, c) => { const d = defOf(c.id); return `Dignitas +1, for a strict father; ${mem(-1)}${d ? `; ${worth(d)}` : ''}`; },
        effect: (s, c) => fx.join(`Your son obeys. ${defOf(c.id)!.name} eats alone after that`, fx.dignitas(s, 1), memory(s, -1)) },
    ],
  },
  regius_debts: {
    id: 'regius_debts', image: '💰', title: (_s, c) => `${whoseName(defOf(c.id)?.name ?? 'The Prince')} Debts`,
    valid: (s, c) => here(s, c),
    text: (_s, c) => { const d = defOf(c.id)!; return `A banker from the arches of Janus in the Forum waits in your atrium with tablets: ${d.name} has borrowed ${den(DEBTS)} on the strength of a crown he does not yet wear, for horses, a racing team and the friends who come with them. The banker would rather be paid by you than complain to ${d.by === 'caesar' ? 'Caesar' : 'the Senate'}.`; },
    options: [
      { label: 'Pay his debts, quietly.', hint: (_s, c) => { const d = defOf(c.id); return `−${den(DEBTS)}; ${mem(2)}${d ? `; ${worth(d)}` : ''}`; },
        blocked: (s) => (s.player.money < DEBTS ? `You need ${den(DEBTS)}.` : null),
        effect: (s, c) => { s.flags.regiusDebts = 1; return fx.join(`The banker goes away paid. ${defOf(c.id)!.name} says nothing, and does not forget`, fx.money(s, -DEBTS), memory(s, 2)); } },
      { label: 'Let the banker wait, and tell the boy to live on his allowance.', hint: (_s, c) => { const d = defOf(c.id); return `${mem(-1)}${d ? `; ${worth(d)}` : ''}`; },
        effect: (s, c) => { s.flags.regiusDebts = 1; return fx.join(`${defOf(c.id)!.name} sells a horse and sulks for a month`, memory(s, -1)); } },
      { label: 'Report it, as a guardian should.', hint: (s, c) => { const d = defOf(c.id); return `${d?.by === 'caesar' && caesarRules(s) ? 'Caesar\'s opinion of you +3' : 'Standing with the Optimates +2'}; ${mem(-2)}${d ? `; ${worth(d)}` : ''}`; },
        effect: (s, c) => {
          s.flags.regiusDebts = 1;
          const d = defOf(c.id)!;
          const e = d.by === 'caesar' && caesarRules(s) ? s.people[s.princepsId!] : undefined;
          if (e) { e.opinion = clamp(e.opinion + 3, -100, 100); return fx.join(`Caesar's people settle the banker, and ${d.name} is spoken to`, 'Caesar\'s opinion of you +3', memory(s, -2)); }
          return fx.join(`The consul settles the banker, and ${d.name} is spoken to before the fathers`, fx.standing(s, 'optimates', 2), memory(s, -2));
        } },
    ],
  },
  regius_plot: {
    id: 'regius_plot', image: '⛵', title: (_s, c) => `${defOf(c.id)?.name ?? 'The Prince'} Wants to Go Home`,
    valid: (s, c) => here(s, c),
    text: (_s, c) => { const d = defOf(c.id)!; if (d.escape) return `${d.escape} Or you could tell the Senate.`; return `${d.name}'s uncle is dead, and a boy sits on his father's throne. The Senate has refused to let him go home: a child king in Syria suits Rome better than a grown one. Tonight Polybius, the Achaean held in Rome since the war with Perseus, comes to your study with ${d.name}'s foster-brother: a Carthaginian ship lies at Ostia bound for Tyre, and they need horses and a word to its master. Or you could tell the Senate.`; },
    options: [
      { label: 'Help him: the horses, and a word to the ship\'s master.', hint: (_s, c) => { const d = defOf(c.id); return `Standing with the Optimates −8, for the Senate learns whose horses they were; ${mem(3)}${d ? `; ${worth(d)}` : ''}`; },
        effect: (s, c) => { const d = defOf(c.id)!; const t = fx.join('The horses are at the gate at midnight', fx.standing(s, 'optimates', -8), memory(s, 3)); leave(s, d); return t; } },
      { label: 'Tell the Senate of the plot.', hint: (_s, c) => { const d = defOf(c.id); return `Standing with the Optimates +5; ${mem(-3)}; he goes all the same, with other men's help${d ? `; ${worth(d)}` : ''}`; },
        effect: (s, c) => { const d = defOf(c.id)!; const t = fx.join('You go to the consul before dawn. The guard on the house is doubled, and five nights later he is gone anyway, by another door', fx.standing(s, 'optimates', 5), memory(s, -3)); leave(s, d); return t; } },
    ],
  },
};
Object.assign(EVENTS, EV);
