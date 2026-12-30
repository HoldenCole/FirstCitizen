// The Christian centuries (AD 250–337). The Church comes out of the shadows in two generations: from
// the Decian certificates, through the Great Persecution, to an emperor who paints Christ's monogram
// on his soldiers' shields and a council of bishops called by him to settle what Christians believe.
// You may live it as a pagan senator choosing how hard to look the other way, or as a Christian who
// must decide what to do when the commission puts the incense in your hand, and who may rise from
// reader to bishop of a great city.
import { ABDICATION, edictHere, MAXIMINUS_RENEWS } from './edictLand';
export { edictHere, edictLand, type EdictLand } from './edictLand';
import { passio } from './martyr';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick, rand } from './rng';
import { onRomanSoil } from './place';
import { streetMan } from './ownClass';
import { addOpinion, age, log, player, shortName, stat } from './util';
import { absMonth, exilePlayer } from './courts';
import { reigningPrinceps } from './court';
import { beginCivilWar, endCivilWar } from './era';
import { campCaesarMonthly } from './civilwar';
import { killPerson, playerDies } from './family';
import { isChristian } from './religionState';
import { christianStatus, enterChurch, hunted, leaveChurch, merit, meritGain, meritNote, readmit, readmitHint, setStatus, withMerit } from './faithState';
import { pietas } from './religion';
import { heirNote } from './heirNote';
import * as fx from './effects';

export const CHURCH_RANKS = ['', 'Lector', 'Deacon', 'Priest', 'Bishop', 'Bishop of Rome'] as const;
/** merit needed to be ordained to each rank */
export const CHURCH_MERIT = [0, 6, 25, 60, 120];
/** the canons: a deacon at 25, a presbyter at 30, a bishop at 35 or so */
export const CHURCH_AGE = [0, 16, 25, 30, 35];
const RANK_DESC = [
  '',
  'a reader, who reads the scriptures aloud to the congregation',
  'a deacon, who keeps the church\'s money and cares for its widows, orphans and prisoners',
  'a priest (presbyter), who says Mass, hears the confessions of penitents and teaches',
  'the bishop, who rules the church of the city, judges its quarrels and speaks for it to the governor',
  'the bishop of Rome, successor of Peter',
];

const pending = (s: GameState, id: string) => s.pending.some((e) => e.eventId === id);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const yl = (s: GameState) => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);
export const churchRank = (s: GameState) => (isChristian(s) ? s.flags.churchRank ?? 0 : 0);
const princepsHist = (s: GameState) => reigningPrinceps(s)?.hist;
/** an emperor who favours the Church (Constantine after Milan, or any Princeps under that policy, but Julian, who left the law and hated what it was for) */
export const christianEmperor = (s: GameState) => christianStatus(s) >= 3 && !!reigningPrinceps(s) && princepsHist(s) !== 'julian';

const becomeChristian = enterChurch;
/** prison for the faith: the edict may lapse before the jailers lose patience */
function confess(s: GameState, deathChance: number): string {
  if (rand(s) < deathChance) {
    s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} died in prison, a confessor of the Christian faith.`);
    const dead = player(s);
    playerDies(s, 'in prison, a confessor of the faith of Christ');
    return passio(s, dead, 'prison');
  }
  s.flags.confessor = 1;
  const pc = player(s);
  delete pc.currentOffice;
  return fx.join('Months in chains, and then the guards simply open the door', fx.health(s, -15), fx.stress(s, 15), fx.dignitas(s, -20), merit(s, 40), 'The brethren call you a confessor and kiss your hands');
}

// ————————————————— Monthly —————————————————

/** Maxentius dies the day his line breaks, not a month after it. */
function drownMaxentius(s: GameState): void {
  for (const p of Object.values(s.people)) if (p.alive && p.hist === 'maxentius') killPerson(s, p, ', drowned in the Tiber at the Milvian Bridge');
}

/** The commissioners call him to the altar in his turn: a grown man on Roman ground, where an edict runs. Not a boy, whose
 *  father answers for him, nor a prisoner beyond the frontier (R701b). */
const mustSacrifice = (s: GameState): boolean => age(s, player(s)) >= 14 && onRomanSoil(s);

export function christianMonthly(s: GameState): void {
  if (s.year < 200 || s.gameOver) return;
  const pc = player(s);
  const youRule = s.princepsId === s.playerId;
  // history, when another man rules
  if (!youRule) { historyBeats(s); tetrarchyBeats(s); }

  // Constantine's victory: Maxentius drowns, and next spring the edict at Milan (agreed in February 313, published in June)
  if (princepsHist(s) === 'constantine') {
    drownMaxentius(s);
    if (!s.flags.edictMilan && (s.year > 313 || (s.year === 313 && s.month >= 1))) {
      s.flags.edictMilan = 1;
      if (christianStatus(s) < 3) setStatus(s, 3);
      log(s, `At Milan, ${shortName(reigningPrinceps(s)!)} and his colleague Licinius agree that every man may worship as he chooses, and that the Christians shall have back what was taken from them.`, 'politics');
      if (!pc.exiled) s.pending.push({ eventId: 'edict_milan', ctx: {} });
    }
  }
  // AD 251: Decius asks the Senate to revive the censorship, and it names Valerian
  if (!s.flags.deciusCensor && s.year === 251 && princepsHist(s) === 'decius' && !youRule) {
    s.flags.deciusCensor = 1;
    const val = Object.values(s.people).find((p) => p.alive && p.hist === 'valerian');
    if (val && pc.senator && !pc.exiled && s.player.inRome) s.pending.push({ eventId: 'decius_censor', ctx: { pid: val.id } });
    else if (val) log(s, `Decius asks the Senate to choose a censor, the first in generations. The fathers shout one name: ${shortName(val)}. He thanks them and declines: the censorship, he says, belongs to the emperor.`, 'politics');
  }
  campCaesarMonthly(s);
  // Constantine's veterans of the Rhine are the best army in the Empire
  if (s.era === 'civil_war' && s.people[s.sflags.cwRebel]?.hist === 'constantine') s.flags.cwProgress = (s.flags.cwProgress ?? 0) + 8;
  // the Milvian Bridge: the sign before the battle
  // (seen in October, with his army on the Flaminian road)
  if (s.era === 'civil_war' && !s.flags.milvian && (s.flags.cwMonths ?? 0) >= 1 && (s.year !== 312 || s.month >= 8) && s.people[s.sflags.cwRebel]?.hist === 'constantine') {
    s.flags.milvian = 1;
    s.pending.push({ eventId: 'milvian_vision', ctx: {} });
  }
  // 28 October 312: the battle at the Milvian Bridge decides it, whatever the war's slow arithmetic says
  // (unless you lead one of the armies yourself)
  if (s.era === 'civil_war' && s.flags.milvian && !s.flags.milvianDone && (s.year > 312 || s.month >= 9) && s.people[s.sflags.cwRebel]?.hist === 'constantine' && s.sflags.cwRebel !== s.playerId && s.sflags.throneClaim !== s.playerId) {
    s.flags.milvianDone = 1;
    log(s, 'At the Milvian Bridge, north of Rome, Maxentius gives battle with the Tiber at his back. His line breaks; the bridge of boats gives way under the fleeing Praetorians.', 'war');
    endCivilWar(s, true);
    if (princepsHist(s) === 'constantine') drownMaxentius(s);
  }
  if (s.era !== 'principate' && s.era !== 'civil_war') return;

  // the Decian commission comes to your town
  if (s.flags.persecution && princepsHist(s) === 'decius' && !s.flags.libellus && s.month >= 1 && s.month <= 8 && chance(s, 0.3) && !pc.exiled && mustSacrifice(s)) {
    s.flags.libellus = 1;
    s.pending.push({ eventId: 'decian_libellus', ctx: {} });
  }
  // the fourth edict: everyone sacrifices (where it is still enforced: edictHere)
  if (edictHere(s, 'fourth') && !s.flags.libellus && chance(s, 0.15) && !pc.exiled && mustSacrifice(s)) {
    s.flags.libellus = 1;
    s.pending.push({ eventId: 'great_sacrifice', ctx: {} });
  }
  // the first edict of 303: the scriptures and the church's plate
  if (edictHere(s, 'first') && churchRank(s) >= 1 && !s.flags.traditorAsked && chance(s, 0.12) && onRomanSoil(s)) {
    s.flags.traditorAsked = 1;
    s.pending.push({ eventId: 'traditor', ctx: {} });
  }
  // the lapsed ask to come back once the storm has passed
  if (s.flags.lapsed && !s.flags.persecution && !isChristian(s) && !s.flags.lapsedAsked && s.player.inRome && chance(s, 0.05)) {
    s.flags.lapsedAsked = 1;
    s.pending.push({ eventId: 'lapsed_return', ctx: {} });
  }

  if (!isChristian(s)) return;
  const rank = churchRank(s);
  // the Church notices the faithful: ordination
  // (his own church, so he is at home; and a man who has said that he is not worthy is not asked again)
  if (rank < 4 && !s.flags.penitent && s.player.inRome && !s.flags[`noOrders_${s.playerId}`] && (s.flags.churchMerit ?? 0) >= CHURCH_MERIT[rank + 1] && age(s, pc) >= CHURCH_AGE[rank + 1] && !pending(s, 'ordination') && !pending(s, 'bishop_election') && chance(s, rank === 3 ? 0.04 : 0.12)) {
    s.pending.push({ eventId: rank === 3 ? 'bishop_election' : 'ordination', ctx: { rank: rank + 1, ...(rank === 3 ? { see: pick(s, SEES) } : {}) } });
  }
  // clergy are the first to be arrested
  if (hunted(s) && rank >= 2 && chance(s, 0.004 * rank) && !pending(s, 'christian_denounced')) s.pending.push({ eventId: 'christian_denounced', ctx: {} });
  // a bishop is a great man in his city
  if (rank >= 4) {
    if (s.month % 2 === 0) s.player.influence = clamp(s.player.influence + 1, 0, 9999);
    if (s.flags.toleration && s.year >= 318 && chance(s, 0.035) && !pending(s, 'bishop_court')) s.pending.push({ eventId: 'bishop_court', ctx: {} });
  }
  // a Christian emperor remembers his own
  const pr = reigningPrinceps(s);
  if (pr && christianEmperor(s)) { // a little every month, added when it comes to a whole point
    const warm = (s.flags.caesarWarm ?? 0) + 3 + rank, n = Math.floor(warm / 10); // in tenths
    s.flags.caesarWarm = warm - n * 10;
    if (n) addOpinion(pr, n);
  }
  // the councils
  if (christianEmperor(s) && s.year === 314 && s.month <= 5 && !s.flags.donatists && (rank >= 3 || pc.senator) && chance(s, 0.25)) {
    s.flags.donatists = 1;
    s.pending.push({ eventId: 'donatists', ctx: {} });
  }
  if (christianEmperor(s) && s.year === 325 && s.month >= (rank >= 4 ? 4 : 6) && !s.flags.nicaea) {
    s.flags.nicaea = 1;
    s.pending.push({ eventId: rank === 5 ? 'nicaea_legates' : rank === 4 ? 'nicaea' : 'nicaea_news', ctx: {} });
  }
}

const BEATS: { key: string; year: [number, number]; month: number; on: boolean; when?: (s: GameState) => boolean; /** a harsher edict in a persecution that runs already */ more?: boolean; text: string }[] = [
  { key: 'decianEnd', year: [251, 256], month: 6, on: false, when: (s) => princepsHist(s) !== 'decius',
    text: 'With Decius dead, no one enforces his edict any longer. The commissions stop sitting, and the Christians come out of hiding to count who stood and who fell.' },
  { key: 'valerian', year: [257, 259], month: 7, on: true,
    text: 'A new edict: the clergy must sacrifice or be exiled, and the Christians may not meet or visit their cemeteries. Bishop Cyprian of Carthage has been sent into exile at Curubis.' },
  { key: 'valerian2', year: [258, 259], month: 8, on: true, more: true, when: (s) => !!s.flags.hb_valerian,
    text: 'The emperor has written again to the Senate about the Christians: bishops and priests are to be put to death at once, and Christian senators and knights stripped of rank. Bishop Cyprian of Carthage is beheaded.' },
  { key: 'gallienus', year: [260, 270], month: 6, on: false,
    text: 'The Princeps writes to the bishops: their churches and cemeteries are theirs again. The Christians come back to their meeting places, and church buildings go up in the open in every city.' },
  { key: 'greatPersecution', year: [303, 304], month: 1, on: true, when: (s) => !s.flags.edictMilan,
    text: 'The Great Persecution begins. On the feast of the Terminalia the church at Nicomedia is torn down, and the edicts follow: scriptures burned, churches destroyed, and Christians of rank stripped of it. Within the year the clergy are to be arrested.' },
  { key: 'galerius', year: [311, 320], month: 3, on: false,
    text: 'From his deathbed, the emperor Galerius, who began the persecution, ends it: the Christians may exist again, and hold their meetings, and are asked to pray for him. Eight years of burning have not worked.' },
];

/** The fall of Diocletian's order (the AD 303 start): his abdication, Maxentius in Rome, Constantine's march. */
function tetrarchyBeats(s: GameState): void {
  if (s.era !== 'principate') return;
  const find = (...keys: string[]) => Object.values(s.people).find((p) => p.alive && !!p.hist && keys.includes(p.hist));
  const crown = (id: string) => {
    const p = s.people[id];
    s.princepsId = id;
    p.currentOffice = 'princeps';
    if (!p.offices.some((o) => o.office === 'princeps')) p.offices.push({ office: 'princeps', year: s.year });
  };
  // 1 May 305: Diocletian lays down the purple at Nicomedia and goes home to Dalmatia
  if (!s.flags.hb_abdication && (s.year > 305 || (s.year === 305 && s.month >= 4))) {
    s.flags.hb_abdication = 1;
    const dio = find('diocletian', 'diocletian_r');
    if (dio && s.princepsId === dio.id) {
      dio.currentOffice = undefined;
      s.sflags.retiredPrinceps = dio.id;
      const next = find('galerius') ?? find('constantius');
      if (next) { crown(next.id); s.sflags.toldPrinceps = next.id; if (s.magistrates.pontifex_maximus?.[0] === dio.id) { s.magistrates.pontifex_maximus = [next.id]; next.offices.push({ office: 'pontifex_maximus', year: s.year }); } } // the line below says it: engine/senate.ts does not say it again
      log(s, `On the first of May, before the army on a hill outside Nicomedia, Diocletian takes off the purple and goes home to his palace at Spalatum, by the sea in Dalmatia. ${next ? `${shortName(next)} is Augustus now.` : 'His Caesars rule in his place.'}`, 'politics');
    }
  }
  // September 352: Magnentius has lost Italy, and Rome has a prefect of Constantius' own, Neratius Cerealis, from the 26th
  // (Chronographer of 354). He holds Gaul until August 353, and is no longer Rome's emperor (Ammianus 14.10-11; Zosimus 2.53)
  if (!s.flags.hb_italia352 && s.year === 352 && s.month >= 8) {
    s.flags.hb_italia352 = 1;
    const mg = find('magnentius'), cs = find('constantius_ii');
    if (mg && cs && s.princepsId === mg.id) {
      mg.currentOffice = undefined;
      crown(cs.id); s.sflags.toldPrinceps = cs.id;
      log(s, `Magnentius has given up Italy and gone back over the Alps into Gaul. ${shortName(cs)} is Rome's emperor now: a prefect of his own sits in the city, and the Senate has sworn to him in the words it used for the other man.`, 'politics');
    }
  }
  // 28 October 306: the Praetorians and the people of Rome hail Maxentius
  if (!s.flags.hb_maxentius && (s.year > 306 || (s.year === 306 && s.month >= 9))) {
    s.flags.hb_maxentius = 1;
    const mx = find('maxentius_y', 'maxentius');
    // (a game that opens with him on the throne, AD 312, has known him as emperor for six years)
    if (mx && s.princepsId === mx.id) mx.hist = 'maxentius';
    else if (mx && s.princepsId !== s.playerId) {
      mx.hist = 'maxentius';
      crown(mx.id);
      if (s.year === 306) log(s, `Rome will not be taxed like a province. The Praetorian Guard and the people hail ${shortName(mx)}, son of the old emperor Maximian, as their emperor. The city, the Senate and Italy are his.`, 'politics');
    }
  }
  // 312: Constantine crosses the Alps against Maxentius, to be met at the Milvian Bridge in October (R538b: the war is on
  // by September, the sign comes in October, and the battle is dated October, not November)
  if (!s.flags.hb_constantineMarch && s.year >= 312 && s.month >= 7) {
    s.flags.hb_constantineMarch = 1;
    const co = find('constantine_y', 'constantine');
    if (co && s.princepsId && s.people[s.princepsId]?.hist === 'maxentius') {
      co.hist = 'constantine';
      s.sflags.cwFromPrincipate = '1';
      beginCivilWar(s, co.id, 'senate');
    }
  }
}

function historyBeats(s: GameState): void {
  for (const b of BEATS) {
    if (s.flags[`hb_${b.key}`] || s.year < b.year[0] || s.year > b.year[1] || (s.year === b.year[0] && s.month < b.month)) continue;
    if (b.when && !b.when(s)) continue;
    if (!b.on && !s.flags.persecution) continue; // nothing to end
    if (b.more) { s.flags[`hb_${b.key}`] = 1; if (s.flags.persecution) log(s, b.text, 'politics'); continue; }
    if (b.on && (s.flags.persecution || christianStatus(s) >= 3)) continue;
    s.flags[`hb_${b.key}`] = 1;
    setStatus(s, b.on ? 0 : b.key === 'decianEnd' ? 1 : 2);
    if (b.on) delete s.flags.libellus;
    log(s, b.text, 'politics');
  }
}

// ————————————————— Events —————————————————

/** with the army: on a staff, in the ranks, or in command */
const serving = (s: GameState): boolean => !!(s.player.staffPost || s.player.soldier || s.player.command);
/** the choice every man must make before the commission. Decius' commissioners wrote each man a certificate (papers: the
 *  libelli of 250); none is known from 304, when the officials called the names from a list (Eusebius, Martyrs of
 *  Palestine 3.1, 4.8) */
function sacrificeEvent(id: string, title: string, intro: string | ((s: GameState) => string), prison: number, bribe: number, papers = true): EventDef {
  /** whose certificate lies in the box at home (annusDecii.ts hg_dec_news) */
  const paper = (s: GameState): void => { if (papers) s.sflags.decianPaper = s.playerId; };
  return {
    id, image: '🔥', title: () => title, valid: mustSacrifice,
    text: (s) => `${typeof intro === 'string' ? intro : intro(s)}${isChristian(s) ? '\n\nYou are a Christian. To sacrifice is to deny Christ. The bishops are clear: those who do have lapsed, and may be refused communion for years, perhaps forever.' : ''}`,
    options: [
      {
        label: papers ? 'Sacrifice and take the certificate.' : 'Sacrifice when your name is called.',
        hint: (s) => (isChristian(s) ? 'You go free; you have lapsed and leave the Church; stress +25' : 'Pietas +3; the Princeps notes your loyalty (his opinion +2)'),
        effect: (s) => {
          paper(s);
          if (isChristian(s)) { leaveChurch(s); return fx.join(papers ? 'The incense smokes. You walk out with the paper in your hand and cannot look at anyone' : 'The incense smokes. The clerk makes a mark beside your name, and you walk out and cannot look at anyone', fx.stress(s, 25)); }
          const pr = reigningPrinceps(s);
          if (pr) addOpinion(pr, 2);
          return fx.join('You pour the wine and burn the incense, and the clerk writes your name', pietas(s, 3), pr ? 'The Princeps\' opinion +2' : '');
        },
      },
      {
        label: 'Sit on the commission yourself.',
        hint: () => 'Senators only. The Princeps\' opinion +6; dignitas +5, stress +5; the Christians will remember your name',
        blocked: (s) => (!player(s).senator ? 'Only a senator is asked.' : isChristian(s) ? 'You cannot.' : null),
        effect: (s) => {
          paper(s);
          s.flags.persecutor = 1;
          const pr = reigningPrinceps(s);
          if (pr) addOpinion(pr, 6);
          return fx.join('For weeks you watch your neighbours burn their pinch of incense; a few refuse, and you send them to the governor', fx.dignitas(s, 5), pr ? 'The Princeps\' opinion +6' : '', fx.stress(s, 5));
        },
      },
      {
        label: papers ? 'Buy a certificate from a clerk without sacrificing.' : 'Pay the clerk to mark your name without sacrificing.',
        hint: (s) => `−${bribe.toLocaleString()} denarii; 80%: no one checks${isChristian(s) ? '; the Church calls it a lesser sin (standing −10)' : ''}; otherwise ${isChristian(s) ? 'the clerk names you and you are denounced' : 'the fraud comes out (dignitas −10)'}`,
        blocked: (s) => (s.player.money < bribe ? `You need ${bribe.toLocaleString()} denarii.` : null),
        effect: (s) => {
          const parts = [fx.money(s, -bribe)];
          if (isChristian(s)) { s.flags.libellaticus = 1; parts.push(merit(s, -10)); }
          if (rand(s) < 0.8) { paper(s); return fx.join(...parts, papers ? 'The paper is in your strongbox. You never went near the altar' : 'There is a mark beside your name on the list. You never went near the altar'); }
          if (isChristian(s)) s.pending.unshift({ eventId: 'christian_denounced', ctx: {} });
          return fx.join(...parts, isChristian(s) ? 'The clerk is arrested and names everyone who paid him' : fx.dignitas(s, -10), isChristian(s) ? '' : 'The fraud comes out. Your neighbours wonder what you have to hide');
        },
      },
      {
        label: 'Refuse. "I am a Christian."',
        hint: (s) => `Prison; ${pct(prison)}: you die there${heirNote(s)}. Otherwise you come out a confessor (standing in the Church +${meritGain(s, 40) || 40}; health −15, stress +15, dignitas −20) and lose any office`,
        blocked: (s) => (isChristian(s) ? null : 'You are not a Christian.'),
        effect: (s) => confess(s, prison),
      },
    ],
  };
}

const CE_EVENTS: Record<string, EventDef> = {
  intro_faith: {
    id: 'intro_faith', image: '✝', title: () => 'What Do You Believe?',
    text: (s) => `Your father's house kept the old gods: the Lares at the hearth, the Genius of the head of the house, incense for the emperor. But by now there are Christians in every town of the Empire${s.year > 300 ? ', perhaps one Roman in ten' : ''}, and in many good houses: often the women, often the slaves, sometimes the master. Your mother's freedwoman sang their hymns to you when you were small.${s.flags.persecution ? '\n\nThis is a dangerous year to be one of them.' : ''}`,
    options: [
      { label: 'The gods of Rome, who made her great.', hint: () => 'Pietas +5', effect: (s) => fx.join('You pour a little wine for the Lares, as your father did', pietas(s, 5)) },
      { label: 'You are a Christian, baptised as a child.', hint: (s) => `You cannot sacrifice, hold a priesthood or honour the emperor's genius${s.flags.persecution ? '; under the edicts anyone may denounce you' : ''}. The Church career is open to you; standing in the Church +5, clients +5`, effect: (s) => fx.join(becomeChristian(s), 'You were baptised in your mother\'s house, and you have kept the faith', merit(s, 5), fx.clients(s, 5)) },
      { label: 'You have listened to them, and you do not know.', hint: () => 'Learning +1; you may be baptised later (Actions: The Gods)', effect: (s) => { s.flags.heardGospel = 1; return fx.join('You keep the old rites, and sometimes go to hear the Christians\' teacher', fx.improve(s, 'learning')); } },
    ],
  },
  decian_libellus: sacrificeEvent('decian_libellus', 'The Certificate of Sacrifice',
    (s) => `${s.player.inRome ? 'The commissioners have set up an altar in the forum.' : serving(s) ? 'The edict has reached the camp, and the commissioners have set up an altar before the headquarters.' : 'The edict has reached the town where you are staying, and the commissioners have set up an altar in its market place.'} One by one, the ${!s.player.inRome && serving(s) ? 'men' : 'citizens'} come forward, pour a little wine and burn a pinch of incense before the image of the gods, and taste the sacrificial meat. A clerk writes out a certificate: "I have always sacrificed to the gods, and now in your presence I have poured a libation and tasted the offerings." Two witnesses sign it. Your turn has come.`, 0.12, 3000),
  great_sacrifice: {
    ...sacrificeEvent('great_sacrifice', 'The Fourth Edict', (s) => {
      const now = s.year * 12 + s.month;
      // the wine sprinkled on the food in the markets is Maximinus' order of 309 (Eusebius, Martyrs of Palestine 9.2)
      const tail = `Altars have been set up at the city gates and in the markets${s.year >= 309 ? '; the food on sale is sprinkled with sacrificial wine so that no Christian can eat without sinning' : ''}. The officials call every man out by name from a list, house by house.`;
      if (now >= MAXIMINUS_RENEWS) return `Galerius is dead, and his edict of toleration has died with him: Maximinus Daia, who rules the East, has answered the cities' petitions against the Christians and ordered the sacrifices again, every man by name. ${tail}`;
      return `${now >= ABDICATION ? 'In the West the persecution ended when Diocletian laid down the purple; here in the East, Galerius and his Caesar Maximinus enforce it still. ' : ''}The last and harshest of the edicts: every man, woman and child in the Empire is to sacrifice, by name, or die. ${tail}`;
    }, 0.25, 6000, false),
    // the commission comes only where the edict is still enforced: gone if it lapsed there (or he moved) while it waited
    valid: (s) => edictHere(s, 'fourth') && mustSacrifice(s),
  },
  traditor: {
    id: 'traditor', image: '📜', title: () => 'Hand Over the Scriptures',
    valid: (s) => edictHere(s, 'first') && onRomanSoil(s),
    text: () => 'The first edict: the churches are to be pulled down and the holy books handed over to be burned. As a cleric, you know where your church\'s books are kept. The magistrate\'s men are at the door, with a list.',
    options: [
      { label: 'Give them the books.', hint: () => 'You are safe; the stricter brethren will call you a traditor, a betrayer (standing in the Church −30); stress +15', effect: (s) => { s.flags.traditor = 1; return fx.join('The books go into the fire in the forum', merit(s, -30), fx.stress(s, 15)); } },
      { label: 'Hand over books of medicine and heresy instead.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 8))}: the clerks cannot read Greek${meritNote(s, 10) ? ` (${meritNote(s, 10)})` : ''}; if caught, you are denounced as a Christian`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'intrigue', 8)) ? fx.join('The magistrate burns a pile of Galen and is satisfied. The Gospels are under your floor', merit(s, 10)) : (s.pending.unshift({ eventId: 'christian_denounced', ctx: {} }), 'A clerk who reads Greek opens a book and laughs.')) },
      { label: 'Refuse: "I have them, and I will not give them up."', hint: (s) => `Prison; 20%: you die there${heirNote(s)}. Otherwise a confessor (standing in the Church +${meritGain(s, 40) || 40}; health −15, stress +15, dignitas −20) and you lose any office`, effect: (s) => confess(s, 0.2) },
    ],
  },
  lapsed_return: {
    id: 'lapsed_return', image: '🕯', title: () => 'The Lapsed',
    // gone if he was taken back another way while it waited (faithState.ts readmit)
    valid: (s) => !!s.flags.lapsed && !isChristian(s),
    text: () => 'The persecution is over. The Christians who sacrificed are knocking on the doors of the churches, asking to be taken back. The bishops argue about it furiously: some say never, some say after years of penance in sackcloth at the church door, and some confessors are handing out letters of pardon to anyone who asks.',
    options: [
      { label: 'Stay away. You made your choice.', hint: () => 'Nothing', effect: () => 'You keep to the old rites.' },
      { label: 'Do penance and come back.', hint: readmitHint, effect: (s) => { readmit(s); return fx.join('You stand at the church door in sackcloth through a long winter, and then you are let in', fx.stress(s, 10), fx.dignitas(s, -5)); } },
    ],
  },
  ordination: {
    id: 'ordination', image: '✝', title: (_s, c) => `Ordained ${CHURCH_RANKS[Number(c.rank)]}`,
    text: (s, c) => `The bishop and the congregation have chosen you to be ${RANK_DESC[Number(c.rank)]}. ${player(s).senator ? 'For a man of your rank this is a strange honour, and there will be talk.' : 'It is no small thing.'}`,
    options: [
      { label: 'Accept.', hint: (s, c) => `Clients +${5 * Number(c.rank)}, stress −5; you join the clergy${s.flags.persecution ? '; clergy are the first to be arrested' : ''}`, effect: (s, c) => { s.flags.churchRank = Number(c.rank); s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} was ordained ${CHURCH_RANKS[Number(c.rank)].toLowerCase()}.`); return fx.join(`You are ordained ${CHURCH_RANKS[Number(c.rank)].toLowerCase()} with the laying on of hands`, fx.clients(s, 5 * Number(c.rank)), fx.stress(s, -5)); } },
      { label: 'Decline: you are not worthy.', hint: (s) => meritHint(s, -10), effect: (s) => { s.flags[`noOrders_${s.playerId}`] = 1; return merit(s, -10); } },
    ],
  },
  bishop_election: {
    id: 'bishop_election', image: '⛪', title: () => 'The Bishop Is Dead',
    text: (s, c) => `The old bishop of ${seeOf(c)} is dead, and his church must choose another. The clergy put forward names, the bishops of the neighbouring towns come to lay on hands, and the people shout for the man they want. Yours is one of the names. So is a rival presbyter's, ${rivalOf(s.year)}.`,
    options: [
      { label: 'Let your name go forward.', hint: (s) => `${pct(bishopOdds(s))}: you are chosen (clients +30, influence +10, dignitas +15); otherwise standing in the Church −25`, effect: (s, c) => winBishop(s, bishopOdds(s), seeOf(c)) },
      { label: 'Feed the poor of the city before the vote.', hint: (s) => `−15,000 denarii; ${pct(Math.min(0.92, bishopOdds(s) + 0.2))}: you are chosen (clients +30, influence +10, dignitas +15); otherwise standing in the Church −25`, blocked: (s) => (s.player.money < 15_000 ? 'You need 15,000 denarii.' : null), effect: (s, c) => fx.join(fx.money(s, -15_000), winBishop(s, Math.min(0.92, bishopOdds(s) + 0.2), seeOf(c))) },
      { label: 'Withdraw in his favour.', hint: (s) => meritHint(s, 5), effect: (s) => fx.join('You kiss him and step aside', merit(s, 5)) },
    ],
  },
  bishop_court: {
    id: 'bishop_court', image: '⚖', title: () => 'The Bishop\'s Hearing',
    text: () => 'Since the emperor gave bishops the right to judge civil cases, people prefer your court to the governor\'s: it is cheaper, quicker and less corrupt. This morning a widow of the congregation says a rich neighbour has moved her boundary stones. The neighbour, also a Christian, sits with his advocate and a purse he has not quite hidden.',
    options: [
      { label: 'Judge for the widow.', hint: () => 'Popularity +3, clients +5; the rich man is offended', effect: (s) => fx.join('The stones go back', fx.popularity(s, 3), fx.clients(s, 5)) },
      { label: 'Reconcile them as brothers.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: they embrace (${meritNote(s, 5)}, influence +2); otherwise they leave angrier than they came`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 8)) ? fx.join('They embrace, and he gives her a field besides', merit(s, 5), fx.influence(s, 2)) : 'They leave angrier than they came.') },
      { label: 'Judge for the rich man, who gives to the church.', hint: () => '+4,000 denarii for the church (and you); standing in the Church −8', effect: (s) => fx.join(fx.money(s, 4000), merit(s, -8), 'The widow weeps in the street') },
    ],
  },
  milvian_vision: {
    id: 'milvian_vision', image: '☧', title: () => 'In This Sign',
    text: (s) => `Constantine's army is a few miles up the Via Flaminia from Rome. In his camp they say the emperor saw a sign in the sky at noon, a cross of light with the words "in this sign, conquer", and then dreamed of Christ, who told him to put the sign on his soldiers' shields. They say that he means to have the letters chi and rho on every shield in the army before he fights.\n\nIn Rome, ${shortName(s.people[s.princepsId ?? ''] ?? player(s))} has had the Milvian Bridge cut and a bridge of boats built beside it. His accession day falls on the twenty-eighth of the month. Before then, it is given out, he will ask the Sibylline Books whether to stay behind the walls or go out.`,
    options: [
      { label: 'Urge Maxentius to stay behind the walls.', hint: (s) => `Only if you are not with Constantine. Oratory check ${pct(fx.checkChance(s, 'oratory', 10))}: he sees to the walls and the corn (the war swings 15 toward Maxentius); otherwise he means to go out and fight (20 toward Constantine)`, blocked: (s) => (s.sflags.cwSide === 'rebel' ? 'You are in Constantine\'s camp.' : !s.player.inRome ? 'You are not in Rome, and it will be settled before a letter could reach him.' : streetMan(s) ? 'He does not ask men of your station what he should do.' : null), effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 10)) ? fx.join('Maxentius listens, for now', cw(s, -15)) : fx.join('He hears you out, and says that he will do what the Books tell him to do', cw(s, 20))) },
      { label: 'Paint the sign on your own men\'s shields.', hint: () => 'Only with Constantine. The war swings 15 his way; Constantine\'s opinion +8; you have heard the name of Christ', blocked: (s) => (s.sflags.cwSide !== 'rebel' ? 'You are not with Constantine.' : !s.player.inRome && !s.player.soldier ? 'You are for Constantine, and your men are not in his camp.' : streetMan(s) && !s.player.soldier ? 'You have no men of your own.' : null), effect: (s) => { s.flags.heardGospel = 1; const c = s.people[s.sflags.cwRebel]; if (c) addOpinion(c, 8); return fx.join('Your men paint the strange letters and ask you what they mean', cw(s, 15), 'Constantine\'s opinion +8'); } },
      { label: 'Watch, and wait for the battle.', hint: () => 'Nobody holds Maxentius back: he means to go out and fight (the war swings 18 toward Constantine)', effect: (s) => fx.join('Nobody tells him to stay. The word from the Palatine is that the bridge of boats is to be ready for the guard on his accession day', cw(s, 18)) },
    ],
  },
  decius_censor: {
    id: 'decius_censor', image: '📜', title: () => 'A Censor for Rome',
    valid: (_s, c) => !!_s.people[String(c.pid)]?.alive,
    text: (s, c) => `A letter from ${shortName(reigningPrinceps(s)!)} is read out in the curia, and it is said that he means to bring back the censors, with the old virtues and the old gods. Nothing has been put to the vote. No senator has held the office in living memory; the emperors have taken it themselves since Vespasian.\n\nThe benches do not wait to be asked. "${shortName(s.people[String(c.pid)])}! His whole life has been a censorship!" they cry, over and over. All eyes turn to the old consular, and to you.`,
    options: [
      {
        label: 'Join the acclamation.', hint: () => 'Valerian\'s opinion +10; the Princeps\' opinion +3; Traditionalists +3',
        effect: (s, c) => {
          const v = s.people[String(c.pid)]; const pr = reigningPrinceps(s);
          addOpinion(v, 10); if (pr) addOpinion(pr, 3);
          return fx.join(`You shout with the rest. ${shortName(v)} rises, thanks the fathers, and declines: the census of the Roman people, he says, belongs to the emperor, and he will not take it from him. The office stays empty`, `${shortName(v)}'s opinion +10`, pr ? 'The Princeps\' opinion +3' : '', fx.standing(s, 'optimates', 3));
        },
      },
      {
        label: 'Propose that the emperor keep the census himself.', hint: () => 'The Princeps\' opinion +6; Valerian\'s opinion −5; Traditionalists −4',
        effect: (s, c) => {
          const v = s.people[String(c.pid)]; const pr = reigningPrinceps(s);
          addOpinion(v, -5); if (pr) addOpinion(pr, 6);
          return fx.join(`A flatterer's speech, and the house knows it; but ${shortName(v)} declines the office anyway, in nearly your words. The emperor hears who said them first`, pr ? 'The Princeps\' opinion +6' : '', `${shortName(v)}'s opinion −5`, fx.standing(s, 'optimates', -4));
        },
      },
      {
        label: 'Ask for a censor who will purge the Senate of the unworthy.', hint: () => 'Dignitas +4; Traditionalists −3; Courtiers +2',
        effect: (s, c) => {
          const v = s.people[String(c.pid)];
          return fx.join(`There is an uneasy silence: half the benches owe their seats to an emperor's favour. ${shortName(v)} declines the office, and the senators look at you with new dislike`, fx.dignitas(s, 4), fx.standing(s, 'optimates', -3), fx.standing(s, 'populares', 2));
        },
      },
      { label: 'Keep silent.', hint: () => 'Nothing', effect: (s, c) => `${shortName(s.people[String(c.pid)])} declines the office, and the old censorship goes back into the history books.` },
    ],
  },
  edict_milan: {
    id: 'edict_milan', image: '☧', title: () => 'The Edict of Milan',
    text: (s) => `${shortName(reigningPrinceps(s)!)} has won Rome under the sign of Christ, and now, with his colleague Licinius, has declared that "every man may worship as he pleases": the Christians' churches, cemeteries and lands are to be given back, at the treasury's expense. He has given the bishop of Rome the old Lateran palace, and is building a vast basilica beside it. The Senate still sacrifices in the curia, and the emperor still calls himself Pontifex Maximus; but everyone at court has noticed who has his ear.`,
    options: [
      { label: 'Keep to the gods of your fathers, quietly.', hint: () => 'Pietas +3', blocked: (s) => (isChristian(s) ? 'You are a Christian.' : null), effect: (s) => fx.join('The old rites go on in your house', pietas(s, 3)) },
      { label: 'Ask to be taught the faith, as a catechumen.', labelFn: (s) => (s.flags.lapsed ? 'Ask the bishop to take you back, after penance.' : 'Ask to be taught the faith, as a catechumen.'),
        hint: (s) => `The Princeps' opinion +6; ${s.flags.lapsed ? readmitHint(s) : 'you become a catechumen: instruction (Actions: The Gods), then baptism at Easter'}`, blocked: (s) => (isChristian(s) ? 'You are a Christian.' : null),
        effect: (s) => {
          const pr = reigningPrinceps(s); if (pr) addOpinion(pr, 6);
          if (s.flags.lapsed) { readmit(s); return fx.join('You go to the bishop, and stand among the penitents until he has laid his hands on you and given you back communion', fx.stress(s, 10), fx.dignitas(s, -5), 'The Princeps\' opinion +6'); }
          s.flags.heardGospel = 1; s.flags.catechumen = 1; s.flags.instruction ??= 0;
          return fx.join('A priest signs your forehead with the cross and writes your name among the catechumens. The instruction begins', 'The Princeps\' opinion +6');
        } },
      { label: 'Give thanks publicly, and give to the new churches.', hint: (s) => `−5,000 denarii; the Princeps' opinion +8${withMerit(s, 10)}`, blocked: (s) => (!isChristian(s) ? 'You are not a Christian.' : s.player.money < 5000 ? 'You need 5,000 denarii.' : null), effect: (s) => { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, 8); return fx.join(fx.money(s, -5000), 'The Princeps\' opinion +8', merit(s, 10)); } },
      { label: 'Give thanks among the brethren, in the open.', hint: () => 'Stress −6', blocked: (s) => (!isChristian(s) ? 'You are not a Christian.' : null), effect: (s) => fx.join('For the first time in your life the hymn is sung with the doors standing open. Some of the old men weep, and some keep looking at the street', fx.stress(s, -6)) },
    ],
  },
  donatists: {
    id: 'donatists', image: '⛪', title: () => 'The Schism in Africa',
    text: () => 'The Church of Africa is split. A party of rigorists says that the new bishop of Carthage was consecrated by a traditor, a man who handed over the scriptures in the persecution, and so is no bishop at all. They have chosen their own, and their party, the followers of Donatus, holds half the churches of Africa. Both sides appeal to the emperor, who wants one Church and is losing patience. You are asked to speak at the hearing.',
    options: [
      { label: 'Back Caecilian and the emperor\'s Church.', hint: () => 'The Princeps\' opinion +5', effect: (s) => { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, 5); return fx.join('The council finds for Caecilian', 'The Princeps\' opinion +5'); } },
      { label: 'Back Donatus and the Church of the martyrs.', hint: (s) => `Clients +10; the Princeps\' opinion −8${withMerit(s, 5)}`, effect: (s) => { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, -8); return fx.join('It is read out in the churches of Carthage, and the rigorists cheer your name', fx.clients(s, 10), merit(s, 5), 'The Princeps\' opinion −8'); } },
      { label: 'Plead for a council and forgiveness on both sides.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 10))}: a council at Arles (dignitas +8${meritNote(s, 8) ? `, ${meritNote(s, 8)}` : ''}); otherwise each side hears only what condemns the other`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 10)) ? fx.join('Bishops are summoned to Arles; for a moment, both sides listen', fx.dignitas(s, 8), merit(s, 8)) : 'Each side hears only the half of your speech that condemns the other.') },
    ],
  },
  nicaea: {
    id: 'nicaea', image: '☧', title: () => 'The Council of Nicaea',
    text: () => 'Some three hundred bishops have come to Nicaea at the emperor\'s expense, on the imperial post, many of them with scars from the persecution. Constantine opens the council himself, in purple and gold. The question is Arius\' teaching that the Son was created by the Father: "there was when He was not." Bishop Alexander of Alexandria and his deacon Athanasius want a creed that says the Son is "of one substance" with the Father. The emperor wants agreement, and will exile whoever refuses to sign.',
    options: [
      { label: 'Sign the creed: the Son is of one substance with the Father.', hint: (s) => `The Princeps' opinion +10${withMerit(s, 15)}; dignitas +20`, effect: (s) => { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, 10); s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} signed the creed at the Council of Nicaea.`); return fx.join('You sign with the others, and dine with the emperor', 'The Princeps\' opinion +10', merit(s, 15), fx.dignitas(s, 20)); } },
      { label: 'Sign, and tell your friends you meant it in your own sense.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 9))}: you keep your seat and your friends (influence +4); otherwise Athanasius calls you a hypocrite (standing in the Church −10)`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'intrigue', 9)) ? fx.join('You keep your seat and your friends', fx.influence(s, 4)) : fx.join('Athanasius calls you a hypocrite in front of everyone', merit(s, -10))) },
      { label: 'Stand with Arius and refuse.', hint: () => 'Exile for three years, and all that a sentence of exile costs; you lose your see; dignitas −30, stress +20', effect: (s) => { s.flags.churchRank = 3; delete s.sflags.see; const sent = exilePlayer(s, 3, { fled: true, town: { name: 'Sirmium', what: 'the emperor\'s city on the Save, where Arius is sent too' } }); return fx.join('You are deposed, and sent into Illyricum with Arius', sent, fx.dignitas(s, -30), fx.stress(s, 20)); } },
    ],
  },
  // Sylvester was too old for the road and sent two priests, Vito and Vincentius (Eusebius, Life of Constantine 3.7; Sozomen 1.17)
  nicaea_legates: {
    id: 'nicaea_legates', image: '☧', title: () => 'The Emperor Calls a Council',
    text: () => 'The post brings a letter with the emperor\'s own seal. The bishops of the whole world are to meet at Nicaea in Bithynia, on the question of Arius, who teaches that there was a time when the Son was not. The emperor would like the bishop of Rome to be there. It is seven weeks on the road, and in Rome there are the poor, and the new basilica, and nobody has ever heard of a council to which the see of Peter had to walk.',
    options: [
      { label: 'Send two priests, Vito and Vincentius, with your whole mind in a letter.', hint: (s) => `${cap(meritNote(s, 12))}; dignitas +10. They sign first, before all the bishops`, effect: (s) => { s.player.houseHistory.push(`${yl(s)}: the legates of ${shortName(player(s))}, bishop of Rome, signed the creed first at Nicaea.`); return fx.join('They are back by the autumn, brown and talkative. They signed in your name before any bishop did. "God from God, light from light," says Vincentius, who has learned it on the ship', merit(s, 12), fx.dignitas(s, 10)); } },
      { label: 'Go yourself.', hint: (s) => `The Princeps' opinion +10; ${meritNote(s, 6)}; health −8, stress +8`, effect: (s) => { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, 10); s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))}, bishop of Rome, sat at the Council of Nicaea.`); return fx.join('There are bishops there with one eye, and with burned hands, and Constantine kisses the empty sockets. You sign. You are ill at sea both ways', merit(s, 6), fx.health(s, -8), fx.stress(s, 8), 'The Princeps\' opinion +10'); } },
      { label: 'Answer that Rome has judged already, and send nobody.', hint: (s) => `Influence +5; the Princeps' opinion −10; ${meritNote(s, -8)}`, effect: (s) => { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, -10); return fx.join('It is a fine letter. The council meets without it', fx.influence(s, 5), merit(s, -8), 'The Princeps\' opinion −10'); } },
    ],
  },
  nicaea_news: {
    id: 'nicaea_news', image: '☧', title: () => 'News from Nicaea',
    text: () => 'The emperor has called the bishops of the whole world to Nicaea, in Bithynia, to settle whether the Son of God was created or begotten. Some three hundred came. All but two signed a creed declaring the Son "of one substance with the Father", and Arius, the Alexandrian presbyter whose songs the dockworkers sing, has been exiled. The council also fixed the date of Easter. In the churches the creed is read out, and must be learned.',
    options: [
      { label: 'Learn it.', hint: (s) => (isChristian(s) ? meritHint(s, 3) : 'Learning may grow'), effect: (s) => (isChristian(s) ? merit(s, 3) : fx.improve(s, 'learning')) },
      { label: 'Keep your doubts to yourself.', hint: () => 'Nothing', effect: () => 'Many do.' },
    ],
  },
};

/** The towns round Rome with bishops of their own (Optatus 1.23 names several at the council of 313). */
const SEES = ['Ostia', 'Portus', 'Praeneste', 'Tibur', 'Tres Tabernae', 'Centumcellae'] as const;
const seeOf = (c: Record<string, string | number>): string => String(c.see ?? 'Ostia');
/** the other candidate, as his age would have him */
const rivalOf = (y: number): string => (y < 260 ? 'a hard man who was in prison under Decius and has the marks of it' : y < 303 ? 'a hard man, whom everybody respects and nobody asks to dinner' : y < 345 ? 'a hard man who stood firm in the persecution'
  : y < 385 ? 'a hard man who once went into exile sooner than sign what an emperor had put before him' : 'a hard man who fasts, and tells people that they do not');
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const meritHint = (s: GameState, d: number): string => cap(meritNote(s, d)) || 'Nothing';

function cw(s: GameState, toRebel: number): string {
  s.flags.cwProgress = (s.flags.cwProgress ?? 0) + toRebel;
  return toRebel > 0 ? `The war swings toward Constantine (${toRebel})` : `The war swings toward Maxentius (${-toRebel})`;
}

export function bishopOdds(s: GameState): number {
  const pc = player(s);
  return clamp(0.25 + stat(pc, 'oratory') * 0.015 + s.player.popularity / 300 + s.player.clients / 400 + (s.flags.confessor ? 0.2 : 0) - (s.flags.libellaticus ? 0.15 : 0) - (s.flags.traditor ? 0.3 : 0), 0.05, 0.85);
}
function winBishop(s: GameState, p: number, see: string): string {
  if (rand(s) < p) {
    s.flags.churchRank = 4;
    s.sflags.see = see;
    s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} was chosen bishop by the people of ${see}.`);
    log(s, `${shortName(player(s))} is consecrated bishop of ${see}.`, 'event');
    return fx.join(`The crowd shouts your name until the bishops give way. You are consecrated bishop of ${see}`, fx.clients(s, 30), fx.influence(s, 10), fx.dignitas(s, 15));
  }
  s.flags.churchMerit = Math.max(0, (s.flags.churchMerit ?? 0) - 25);
  return 'The crowd shouts for the other man. You kneel to receive his blessing (standing in the Church −25).';
}

Object.assign(EVENTS, CE_EVENTS);

// ————————————————— Actions —————————————————

ACTIONS.push(
  {
    id: 'serve_church', name: 'Serve the Church', category: 'religion',
    desc: 'Read at the dawn meeting, visit the prisoners, bury the poor, give alms. The congregation notices who is faithful, and chooses its clergy from among them.',
    visible: (s) => isChristian(s) && !s.player.soldier,
    cost: (s) => 300 * (churchRank(s) + 1),
    blocked: (s) => (absMonth(s) - (s.flags.churchAt ?? -1e6) < 2 ? 'You served this month and last.' : s.player.money < 300 * (churchRank(s) + 1) ? 'You cannot afford the alms.' : null),
    odds: (s) => (hunted(s) ? 1 - 0.06 : 1),
    run: (s) => {
      const pc = player(s);
      s.flags.churchAt = absMonth(s);
      const gain = 2 + Math.round((stat(pc, 'learning') + stat(pc, 'oratory')) / 10);
      const parts = ['You read at the dawn meeting, carry bread to the prison and stand at a poor man\'s burial', fx.money(s, -300 * (churchRank(s) + 1)), merit(s, gain), fx.clients(s, 1), fx.stress(s, -4)];
      const next = CHURCH_MERIT[churchRank(s) + 1];
      if (next !== undefined) parts.push(`(${Math.round(s.flags.churchMerit ?? 0)}/${next} toward ${CHURCH_RANKS[churchRank(s) + 1].toLowerCase()}${age(s, pc) < CHURCH_AGE[churchRank(s) + 1] ? `, from age ${CHURCH_AGE[churchRank(s) + 1]}` : ''})`);
      if (hunted(s) && rand(s) < 0.06) { s.pending.push({ eventId: 'christian_denounced', ctx: {} }); parts.push('Someone followed you home from the meeting'); }
      return fx.join(...parts);
    },
  },
);
