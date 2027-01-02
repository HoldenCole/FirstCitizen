// Faith and the state. Where you stand on the Christians is a choice at every level of Roman life:
// a private man can give alms or hide a priest; a senator can petition the Princeps; a governor
// decides how hard to enforce the emperor's edict in his province, and a soldier whether to burn the
// incense before the standards; an emperor can change the law of the Empire, a century before
// history did, and live with what follows. A pagan finds his way to the Church by meeting it: a
// physician, a slave's courage, martyrs in the arena. The Church itself is the Church of the Mass,
// the Easter vigil, the relics of the martyrs and the bishop of Rome.
import { RITES_SHUT, ritesShut } from './riteLaw';
import { huntedHere } from './edictLand';
import { passio } from './martyr';
import { imperialNames } from './factionNames';
import { isWard } from './childState';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick, rand } from './rng';
import { addOpinion, age, log, player, rankOf, sgn, shortName, stat } from './util';
import { absMonth } from './courts';
import { reigningPrinceps } from './court';
import { playerDies } from './family';
import { heirNote } from './heirNote';
import { provState } from './provstate';
import { PROVINCES } from '../data/world';
import { isChristian, rel } from './religionState';
import { pietas, pax } from './religion';
import { churchRank } from './christianEmpire';
import { PATRONS, STATUS_NAMES, STATUS_SAID, christianStatus, patron, patronsFor, readmit, readmitHint, regionalShare, setStatus, shareText, type ChristianStatus, enterChurch, hunted, leaveChurch, merit, meritGain, meritNote, withMerit } from './faithState';
export { merit, meritGain } from './faithState';
import * as fx from './effects';

const pending = (s: GameState, id: string) => s.pending.some((e) => e.eventId === id);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const yl = (s: GameState) => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);
const imperial = (s: GameState) => imperialNames(s) && s.year >= 40;

/** how the Christians regard you */
export function favour(s: GameState, d: number): string {
  if (s.year < 33) return ''; // there are no Christians to care yet
  const r = rel(s);
  const before = r.favour ?? 0;
  r.favour = clamp(before + d, -100, 100);
  const got = Math.round(r.favour - before);
  return got ? `The Christians' regard for you ${sgn(got)}` : '';
}
/** Isis as the high god of Rome (state_cult): the city's freedmen, women and sailors love her, the old houses do not. */
export const ISIS_POP = 6;
export const ISIS_OPT = 4;
export const ISIS_PIETAS = 2;
function baptise(s: GameState): string {
  const left = enterChurch(s);
  s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} was baptised at the Easter vigil.`);
  return left;
}
const lapse = leaveChurch;

// ————————————————— Monthly —————————————————

export function faithMonthly(s: GameState): void {
  if (s.gameOver) return;
  const r = rel(s);
  const pc = player(s);
  // patrons
  const pt = patron(s);
  if (pt === 'apollo' || pt === 'mary') pc.health = clamp(pc.health + 0.17, 0, 100);
  if (pt === 'mary' || pt === 'agnes') s.player.stress = clamp(s.player.stress - 0.3, 0, 100);
  if (pt === 'ceres') s.player.popularity = clamp(s.player.popularity + 0.09, 0, 100);
  if (pt === 'laurence') s.player.popularity = clamp(s.player.popularity + 0.17, 0, 100);
  if (pt === 'agnes' && s.month === 0) merit(s, 2);
  if (!imperial(s) || r.christians <= 0) return;

  // history the emperor does not write: Aurelian's Unconquered Sun; Theodosius' Church of the Empire
  if (s.princepsId !== s.playerId) {
    if (s.year >= 274 && s.year < 290 && !s.flags.hbSol && (r.stateCult ?? 'gods') === 'gods') { s.flags.hbSol = 1; r.stateCult = 'sol'; log(s, 'The Princeps dedicates a vast temple to Sol Invictus, the Unconquered Sun, and makes him the high god of the Empire, with a college of pontiffs of his own.', 'politics'); }
    // neither Constantine alone in power nor those after him left the churches outside the law, whatever a senator had once talked one of them into (R715d)
    if (s.year >= 325 && christianStatus(s) < 3 && christianRuler(s) && reigningPrinceps(s)?.hist) { setStatus(s, s.flags.hbThessalonica ? 4 : 3); log(s, `${shortName(reigningPrinceps(s)!)} gives the churches back what the law had taken from them.`, 'politics'); }
    if (s.year >= 380 && christianStatus(s) === 3 && !s.flags.hbThessalonica) { s.flags.hbThessalonica = 1; setStatus(s, 4); log(s, 'By the edict of Thessalonica, all peoples of the Empire are to hold the faith of the bishops of Rome and Alexandria. The Christian religion is the religion of the Roman state.', 'politics'); }
  }

  const st = christianStatus(s);
  const cmd = s.player.command;
  // a governor receives the edict
  const inForce = huntedHere(s); // not in Gaul, nor in the West once Diocletian was gone (engine/edictLand.ts)
  if (st === 0 && inForce && cmd && cmd.enforce === undefined && regionalShare(s, cmd.province) >= 0.5 && !pending(s, 'persecution_orders')) s.pending.push({ eventId: 'persecution_orders', ctx: { province: cmd.province } });
  if ((st !== 0 || !inForce) && cmd) delete cmd.enforce;
  if (st === 0 && cmd?.enforce !== undefined) {
    const e = cmd.enforce;
    const ps = provState(s, cmd.province);
    if (e === 3) ps.unrest = clamp(ps.unrest + 0.6, 0, 100);
    if (e >= 2 && chance(s, e === 3 ? 0.06 : 0.025) && !pending(s, 'martyrs_arena')) s.pending.push({ eventId: 'martyrs_arena', ctx: { province: cmd.province } });
    if (e <= 1 && chance(s, e === 0 ? 0.04 : 0.02) && reigningPrinceps(s) && !pending(s, 'governor_denounced')) s.pending.push({ eventId: 'governor_denounced', ctx: {} });
  }
  // the army is purged first
  const sol = s.player.soldier;
  if (st === 0 && inForce && sol && !s.flags.armySacrifice && chance(s, 0.05)) { s.flags.armySacrifice = 1; s.pending.push({ eventId: 'army_sacrifice', ctx: {} }); }
  if (st === 0 && inForce && cmd && cmd.legions > 0 && !s.flags.legionChristians && chance(s, 0.03)) { s.flags.legionChristians = 1; s.pending.push({ eventId: 'christian_soldiers', ctx: {} }); }
  if (st !== 0) { delete s.flags.armySacrifice; delete s.flags.legionChristians; }

  // the way into the Church: meeting it
  const where = cmd?.province ?? sol?.province ?? 'italia';
  if (!isChristian(s) && !s.flags.catechumen && !s.flags.metChristian && chance(s, 0.002 + regionalShare(s, where) / 2500 + (s.flags.sawMartyrs ? 0.01 : 0))) {
    s.flags.metChristian = 1;
    // only meetings whose premise holds: a young son to fall ill, a house in Rome with neighbours
    const sonAtHome = pc.childrenIds.some((id) => { const k = s.people[id]; return !!k?.alive && k.gender === 'm' && age(s, k) < 16; });
    const kinds = isWard(s) ? ['boy'] : [...(sonAtHome ? ['physician'] : []), 'slave', s.flags.sawMartyrs ? 'martyrs' : 'plague', ...(s.player.inRome ? ['neighbour'] : [])];
    s.pending.push({ eventId: 'meet_christian', ctx: { kind: pick(s, kinds) } });
  }
  if (s.flags.catechumen && !isChristian(s) && s.month === 2 && (s.flags.instruction ?? 0) >= 4 && !pending(s, 'easter_baptism') && absMonth(s) - (s.flags.easterWait ?? -1e9) >= 60) s.pending.push({ eventId: 'easter_baptism', ctx: {} });

  if (!isChristian(s)) return;
  // the Christian year: Easter in April (asked before the calendar turns)
  if (s.month === 2 && s.player.inRome && !sol && chance(s, 0.5) && !pending(s, 'easter_baptism')) s.pending.push({ eventId: 'christian_easter', ctx: {} });
  if (st >= 2 && s.year > 230 && r.christians >= 3 && chance(s, 0.006) && absMonth(s) - (s.flags.relicsAt ?? -1e6) > 120) { s.flags.relicsAt = absMonth(s); s.pending.push({ eventId: 'martyr_relics', ctx: { saint: pick(s, ([['Hippolytus', 235], ['Cecilia', 230], ['Laurence', 258], ['Sebastian', 288], ['Agnes', 304], ['Pancras', 304], ['Marcellinus and Peter', 304]] as [string, number][]).filter(([, d]) => s.year > d).map(([n]) => n)) } }); }
  // the see of Peter
  const rank = churchRank(s);
  // (the election itself comes when history's bishop dies: engine/episcopi.ts)
  if (rank === 5) {
    if (s.month % 2 === 1) s.player.influence = clamp(s.player.influence + 2, 0, 9999);
    if (hunted(s) && chance(s, 0.03) && !pending(s, 'christian_denounced')) s.pending.push({ eventId: 'christian_denounced', ctx: {} });
  }
}

// ————————————————— Events —————————————————

const where = (c: Record<string, string | number>) => PROVINCES[String(c.province)]?.name ?? 'your province';

/** What the edict of the day orders: Decius, 250 (every inhabitant to sacrifice before a commission and be given a
 *  certificate: the papyrus libelli; Cyprian, De lapsis); Valerian, 257 and 258 (the clergy to sacrifice or be exiled,
 *  meetings and cemeteries closed: Acta proconsularia Cypriani 1; then clergy put to death, senators and knights
 *  stripped: Cyprian, Letter 80); Diocletian, 303-304 (Lactantius, On the Deaths of the Persecutors 13; Eusebius,
 *  Church History 8.2). Any other emperor's edict takes Diocletian's form. */
export function edictTerms(s: GameState): string {
  if (s.year < 257) return 'every inhabitant is to sacrifice to the gods before a commission of his town, taste the meat, and be given a paper to say that he has done it, and whoever will not is to be held until he does';
  if (s.year < 258 || (s.year === 258 && s.month < 7)) return 'the Christians\' clergy are to sacrifice to the gods of Rome or go into exile, and no Christian is to hold a meeting or set foot in their cemeteries, on pain of death';
  if (s.year < 270) return 'the Christians\' clergy are to be put to death, and senators and knights who hold to the sect are to lose their rank and their property, and their lives if they persist; no Christian is to hold a meeting or set foot in their cemeteries';
  return 'the Christians\' meeting-houses are to be pulled down, their books burned, their clergy arrested, and every inhabitant is to sacrifice to the gods';
}

/** Marcellinus and Peter lie in one tomb */
const two = (c: Record<string, unknown>): boolean => String(c.saint).includes(' and ');
const FAITH_EVENTS: Record<string, EventDef> = {
  persecution_orders: {
    id: 'persecution_orders', image: '📜', title: () => 'The Emperor\'s Edict',
    valid: (s) => !!s.player.command && christianStatus(s) === 0,
    text: (s, c) => `A courier brings the edict, sealed with the emperor's image, to be posted in every city of ${where(c)}: ${edictTerms(s)}.\n\nPerhaps ${Math.max(1, Math.round(regionalShare(s, String(c.province))))} in every hundred of your provincials are Christians: weavers and dockers, a town councillor or two, your own secretary's wife. How hard you enforce it is, in practice, up to you.${isChristian(s) ? '\n\nYou are one of them.' : ''}`,
    options: [
      { label: 'Enforce it by the letter: arrest the clergy, ask no questions.', hint: () => 'The Princeps\' opinion +2; some martyrs; the Christians resent you (−10)', effect: (s) => { s.player.command!.enforce = 2; const pr = reigningPrinceps(s); if (pr) addOpinion(pr, 2); return fx.join('The edict goes up in every forum', favour(s, -10), pr ? 'The Princeps\' opinion +2' : ''); } },
      { label: 'Enforce it with zeal. The arena will have its victims.', hint: () => 'The Princeps\' opinion +6; pietas +4; unrest grows in the province; the Christians will remember your name (−30)', blocked: (s) => (isChristian(s) ? 'You could not.' : null), effect: (s) => { s.player.command!.enforce = 3; s.flags.persecutor = 1; const pr = reigningPrinceps(s); if (pr) addOpinion(pr, 6); return fx.join('Informers are paid by the head', pietas(s, 4), favour(s, -30), pr ? 'The Princeps\' opinion +6' : ''); } },
      { label: 'Post the edict, and look the other way.', hint: () => 'The Christians are grateful (+10); 2% a month: an informer writes to the emperor', effect: (s) => { s.player.command!.enforce = 1; return fx.join('The edict is posted where no one reads it', favour(s, 10)); } },
      { label: 'Warn the bishop, and shield them.', hint: (s) => `The Christians' regard +25${withMerit(s, 10)}; 4% a month: you are denounced to the emperor`, effect: (s) => { s.player.command!.enforce = 0; return fx.join('A slave carries a message to the bishop the night before the edict is posted', favour(s, 25), merit(s, 10)); } },
    ],
  },
  martyrs_arena: {
    id: 'martyrs_arena', image: '🦁', title: () => 'The Martyrs',
    valid: (s) => !!s.player.command && christianStatus(s) === 0,
    text: (s, c) => `They bring them to your tribunal in ${where(c)}: a young mother of good family, still nursing; her slave girl; three men. Your officer reads the charge. You ask the question the law requires: "Are you a Christian?" Each answers "Christiana sum", "Christianus sum." Their families weep at the back of the hall. The crowd outside wants the games.${isChristian(s) ? '\n\nYou share their faith. You also sit in the governor\'s chair.' : ''}`,
    options: [
      { label: 'Let the sentence be carried out.', hint: () => 'Pietas +2; stress +8; the crowd is satisfied; the Christians remember (their regard −8); the blood of martyrs is the seed of the Church', effect: (s) => { s.flags.sawMartyrs = 1; rel(s).christians *= 1.004; return fx.join('They go into the arena singing, and the crowd falls strangely quiet', pietas(s, 2), fx.stress(s, 8), favour(s, -8)); } },
      { label: 'Plead with them to burn a little incense and live.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 10))}: the men recant, the mother will not (stress +5); otherwise they all go to their deaths (stress +10)`, effect: (s) => { s.flags.sawMartyrs = 1; return fx.roll(s, fx.checkChance(s, 'oratory', 10)) ? fx.join('The men burn the incense, weeping. The mother will not', fx.stress(s, 5)) : fx.join('They thank you for your kindness and go to their deaths', fx.stress(s, 10)); } },
      { label: 'Commute it: hard labour in the mines.', hint: () => 'The Christians\' regard +12; the Princeps\' opinion −3; the crowd is cheated (popularity −2)', effect: (s) => { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, -3); return fx.join(s.year >= 306 && s.year < 324 ? 'They are sent to the copper mines with their right eyes put out, as the edict allows. It is mercy, of a sort' : 'They are sent to the copper mines in chains. It is mercy, of a sort', favour(s, 12), fx.popularity(s, -2), pr ? 'The Princeps\' opinion −3' : ''); } },
    ],
  },
  governor_denounced: {
    id: 'governor_denounced', image: '✉', title: () => 'An Informer Writes to the Emperor',
    valid: (s) => !!reigningPrinceps(s),
    text: () => 'Your freedman has intercepted a copy of a letter to the palace: the governor, it says, protects the Christians, dines with their bishop and lets their churches stand while loyal provinces burn them. The writer is a local priest of the emperor\'s cult with an estate dispute in your court.',
    options: [
      { label: 'Make a show: arrest a few and send them to the arena.', hint: () => 'The danger passes; the Christians\' regard −15; stress +10', effect: (s) => { if (s.player.command) s.player.command.enforce = 2; s.flags.sawMartyrs = 1; return fx.join('A few poor men die to keep you safe', favour(s, -15), fx.stress(s, 10)); } },
      { label: 'Settle his estate dispute in his favour.', hint: () => '50%: he withdraws the letter; otherwise the Princeps\' opinion −8', effect: (s) => { if (rand(s) < 0.5) return 'The letter is never sent.'; const pr = reigningPrinceps(s); if (pr) addOpinion(pr, -8); return 'He takes the estate and sends the letter anyway. The Princeps\' opinion −8.'; } },
      { label: 'Let him write.', hint: () => 'The Princeps\' opinion −12; dignitas −10; the Christians\' regard +5', effect: (s) => { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, -12); return fx.join('A cold letter comes back from the palace', fx.dignitas(s, -10), favour(s, 5), 'The Princeps\' opinion −12'); } },
    ],
  },
  army_sacrifice: {
    id: 'army_sacrifice', image: '🦅', title: () => 'Sacrifice Before the Standards',
    valid: (s) => !!s.player.soldier,
    text: (s) => `On the emperor's birthday the whole legion parades before the standards, and the order has come: every man is to sacrifice, from the legate down to the last recruit. Those who refuse are to be stripped of their belts and thrown out of the army, or worse. Two men in your century are Christians; everyone knows it.${isChristian(s) ? ' So are you.' : ''}\n\n(${s.year >= 299 ? `A centurion named Marcellus once threw down his belt before the standards at Tingis and said he served only Christ. They cut off his head.` : 'In other years the officers have looked the other way.'})`,
    options: [
      { label: 'Sacrifice with the rest.', hint: (s) => (isChristian(s) ? 'You have lapsed and leave the Church; stress +20' : 'Nothing happens to you (a Christian would lapse: stress +20)'), effect: (s) => { if (isChristian(s)) { lapse(s); return fx.join('You burn the incense with your eyes shut', fx.stress(s, 20)); } return 'You pour the wine and step back into line.'; } },
      { label: 'Report sick that day.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 8))}: the surgeon writes you down with a fever (the Christians' regard +3); if caught, the officers' regard −15`, effect: (s) => { if (fx.roll(s, fx.checkChance(s, 'intrigue', 8))) return fx.join('The surgeon, a quiet man, writes you down with a fever', favour(s, 3)); s.player.soldier!.regard = clamp(s.player.soldier!.regard - 15, 0, 100); return 'The centurion has you dragged from your bunk. The officers\' regard −15.'; } },
      { label: 'Report the Christians in your century.', hint: () => 'The officers\' regard +6; your tentmates\' bond −10; the Christians\' regard −10', blocked: (s) => (isChristian(s) ? 'You could not.' : null), effect: (s) => { const sol = s.player.soldier!; sol.regard = clamp(sol.regard + 6, 0, 100); sol.bond = clamp(sol.bond - 10, 0, 100); return fx.join('Two men are flogged and thrown out of the camp', favour(s, -10), 'The officers\' regard +6', 'Bond −10'); } },
      { label: 'Throw down your belt: "I serve Christ the King."', hint: (s) => `Christians only. 35%: you are executed, a martyr${heirNote(s)}; otherwise flogged and disgraced (regard −30, bond +8), and the Church honours you${meritNote(s, 30) ? ` (${meritNote(s, 30)})` : ''}`, blocked: (s) => (isChristian(s) ? null : 'You are not a Christian.'), effect: (s) => {
        if (rand(s) < 0.35) { s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} was executed before the standards for refusing to sacrifice, a soldier-martyr.`); const dead = player(s); playerDies(s, 'beheaded before the standards, a soldier-martyr of Christ'); return passio(s, dead, 'standards'); }
        const sol = s.player.soldier!; sol.regard = clamp(sol.regard - 30, 0, 100); sol.bond = clamp(sol.bond + 8, 0, 100);
        return fx.join('They flog you before the legion and leave you in the stockade, and then, unaccountably, let you go', merit(s, 30), 'Regard −30', 'Bond +8');
      } },
    ],
  },
  christian_soldiers: {
    id: 'christian_soldiers', image: '🛡', title: () => 'Christians in the Legion',
    valid: (s) => !!s.player.command,
    text: (s) => `Your tribunes report that a whole cohort will not sacrifice: Christians, recruited from the eastern towns, good soldiers every one. The edict says they are to be discharged in disgrace, or executed if they persist.${s.year > 286 ? ' There are stories of a legion from Egypt decimated in the Alps for the same refusal.' : ''}`,
    options: [
      { label: 'Discharge the refusers quietly, with their savings.', hint: () => 'Loyalty −3; the Christians\' regard +8', effect: (s) => { const c = s.player.command!; c.loyalty = clamp(c.loyalty - 3, 0, 100); return fx.join('Three hundred veterans walk out of the camp in silence', favour(s, 8), 'Loyalty −3'); } },
      { label: 'Make an example of the ringleaders.', hint: () => 'The Princeps\' opinion +5; loyalty −8; the Christians\' regard −25', blocked: (s) => (isChristian(s) ? 'You could not.' : null), effect: (s) => { const c = s.player.command!; c.loyalty = clamp(c.loyalty - 8, 0, 100); const pr = reigningPrinceps(s); if (pr) addOpinion(pr, 5); s.flags.sawMartyrs = 1; return fx.join('Ten men are beheaded before the eagle', favour(s, -25), 'Loyalty −8', pr ? 'The Princeps\' opinion +5' : ''); } },
      { label: 'Keep them, and report that the legion has sacrificed.', hint: () => 'Loyalty +4; the Christians\' regard +15; 15%: someone talks (the Princeps\' opinion −15)', effect: (s) => { const c = s.player.command!; c.loyalty = clamp(c.loyalty + 4, 0, 100); const parts = [favour(s, 15), 'Loyalty +4']; if (rand(s) < 0.15) { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, -15); parts.push('A tribune writes to the palace. The Princeps\' opinion −15'); } return fx.join('The report goes to the palace; the cohort stays', ...parts); } },
    ],
  },
  meet_christian: {
    id: 'meet_christian', image: '🕊', title: () => 'An Encounter',
    valid: (s) => !isChristian(s),
    text: (s, c) => ({
      boy: 'There is a house by the market where bread is given out, once a week, at a side door. You have asked whose it is, and people look at you, and tell you to eat it and be quiet. Today the old woman with the basket has saved you the end with the seeds on. "What do you want for it?" you ask her. "I want you to have it," she says. They are Christians, it turns out.',
      physician: 'Your son burns with fever for six days, and the physicians you pay give up. A Greek doctor from the Esquiline, a Christian, sits with the boy through the night, asks nothing for it, and the fever breaks at dawn. Before he goes he makes a small sign over the child: a cross.',
      slave: 'A slave of your household is caught at a Christian meeting before dawn. Brought before you, she does not deny it or beg. She says she will serve you faithfully in everything but this, and that she prays for you every morning. You have never seen anyone so calm.',
      plague: 'Plague in the city. The rich flee to the hills, the shops are shut, and the bodies lie in the streets. The only people moving among the dying with water and bread are the Christians, who nurse their own and everyone else\'s, and bury the dead.',
      martyrs: 'You cannot stop thinking about the martyrs: the way they went to their deaths, the young woman who forgave her executioner. A man who saw it too, a decurion of the town, comes to you quietly. He has begun to go to their meetings. Would you come and hear what their bishop says?',
      neighbour: `Your neighbour, a senator's widow of impeccable family, invites you to a reading in her house. It turns out to be a Christian gathering: ${s.year < 58 ? 'an old man tells what he saw in Judaea' : 'a priest reads letters of Paul'}, there is bread and wine, and a collection for widows and prisoners. Half the guests are people you know.`,
    }[String(c.kind)] ?? 'You meet a Christian.'),
    options: [
      { label: 'Thank them, and think no more of it.', hint: () => 'Nothing', effect: (_s, c) => (c.kind === 'boy' ? 'You eat it on the corner. It is very good bread.' : 'Life goes on.') },
      // a man baptised once who lapsed is not made a catechumen again: baptism is given once, and the lapsed come back by penance
      { label: 'Ask to learn what they believe.', labelFn: (s) => (s.flags.lapsed ? 'Ask the bishop to take you back.' : 'Ask to learn what they believe.'),
        hint: (s) => (s.flags.lapsed ? readmitHint(s) : `You become a catechumen: instruction (Actions: The Gods), then baptism at Easter; the Christians' regard +10${christianStatus(s) <= 1 ? '. It is illegal and must be secret' : ''}`),
        effect: (s) => {
          if (s.flags.lapsed) { readmit(s); return fx.join('Through Lent you stand at the church door in sackcloth among the penitents; on the Thursday before Easter the bishop lays his hands on you and gives you back communion', fx.stress(s, 10), fx.dignitas(s, -5)); }
          s.flags.heardGospel = 1; s.flags.catechumen = 1; s.flags.instruction = 0; return fx.join('A priest signs your forehead with the cross and enrols you among the catechumens, the hearers who are taught before baptism', favour(s, 10));
        } },
      { label: 'Report them to the magistrates.', hidden: isWard, hint: () => 'The Christians\' regard −20; pietas +2', blocked: (s) => (christianStatus(s) >= 2 ? 'There is no law against them now.' : null), effect: (s) => fx.join('The magistrate thanks you, without enthusiasm', favour(s, -20), pietas(s, 2)) },
    ],
  },
  easter_baptism: {
    id: 'easter_baptism', image: '💧', title: () => 'The Easter Vigil',
    valid: (s) => !isChristian(s) && !!s.flags.catechumen,
    text: (s) => s.flags.easterWait !== undefined ? `It is the night before Easter again. You have stood at the back of it for years now, and gone out with the other hearers when the doors were shut. The bishop has more grey in his beard. He stops in front of you, with his hand wet, and does not say anything. The water is there, and the white robe, and it is the same robe; they have kept it for you.${christianStatus(s) === 0 ? '\n\nThe Church is being hunted. To be baptised now may be to die.' : ''}` : `The night before Easter. ${s.year >= 325 ? 'Since Lent you have' : 'These last days you have'} fasted, been examined, exorcised, and taught the Creed and the Our Father. Now, in the dark, the bishop blesses the water. You will renounce Satan and all his works, go down naked into the font, be anointed with chrism, put on a white robe, and for the first time stay for the whole Mass and receive the Body of Christ.${christianStatus(s) === 0 ? '\n\nThe Church is being hunted. To be baptised now is to put your life in danger.' : christianStatus(s) === 1 ? '\n\nIt is still illegal. Your name will be in the church\'s book.' : ''}`,
    options: [
      { label: 'Go down into the water.', hint: (s) => `You become a Christian: no more sacrifices, priesthoods or emperor-worship${christianStatus(s) <= 1 ? '; anyone may denounce you' : ''}; stress −25, clients +8, the Christians\' regard +20`, effect: (s) => { const left = baptise(s); return fx.join('You come up out of the water into the light of the Easter candles, and the congregation sings', left, fx.stress(s, -25), fx.clients(s, 8), favour(s, 20)); } },
      { label: 'Ask to wait until you are older, as many do.', hint: () => 'You stay a catechumen (the emperor Constantine was baptised on his deathbed)', effect: (s) => { s.flags.easterWait = absMonth(s); return 'The bishop sighs and blesses you. He will not ask again for some years.'; } },
      { label: 'Turn back.', hint: () => 'You are no longer a catechumen', effect: (s) => { delete s.flags.catechumen; return 'You leave before the vigil.'; } },
    ],
  },
  christian_easter: {
    id: 'christian_easter', image: '🕯', title: () => 'Easter',
    valid: (s) => isChristian(s),
    text: (s) => {
      const open = `You have not eaten since yesterday, and you have been standing since dark. ${s.year >= 325 ? 'After the fast of Lent and the long vigil' : 'After the fast and the long vigil'} there is one candle, and then there are a great many. Those who were baptised tonight come in wearing white. One of them is a fishmonger whom you know, with his hair wet, and he cannot stop smiling.`;
      // no hall was built for them in Rome before Constantine gave the Lateran, after 312
      const place = s.year < 313 ? (christianStatus(s) <= 1 ? 'You are in an upstairs room behind the baths, with a boy at the door to listen for the watch. When the Alleluia is sung, it is sung in whispers.' : 'You are in a house by the river, with the wall between two rooms knocked out. The neighbours are Christians or have learned to sleep through it, and the Alleluia is sung out loud.')
        : s.year < 325 ? 'The bishop has the Lateran now, the emperor\'s gift, and there are still masons\' ladders against the wall. The Alleluia goes up past the ladders. Nobody has sung it so loud before, and people laugh from surprise.'
        : 'The basilica is packed to the doors, and beyond the doors. When the Alleluia is sung, those in the street sing it too, a little late.';
      return `${open}\n\n${place}`;
    },
    options: [
      { label: 'Keep the vigil and receive the Eucharist.', hint: (s) => `Stress −12${withMerit(s, 3)}`, effect: (s) => fx.join(fx.stress(s, -12), merit(s, 3)) },
      { label: 'Feed the poor of the congregation at your house.', hint: (s) => `−2,000 denarii; popularity +3${withMerit(s, 5)}; the Christians' regard +5`, blocked: (s) => (s.player.money < 2000 ? 'You need 2,000 denarii.' : null), effect: (s) => fx.join(fx.money(s, -2000), fx.popularity(s, 3), merit(s, 5), favour(s, 5)) },
      { label: 'Host the bishop and the clergy at dinner.', hint: (s) => `−1,000 denarii; influence +3${withMerit(s, 2)}`, blocked: (s) => (s.player.money < 1000 ? 'You need 1,000 denarii.' : null), effect: (s) => fx.join(fx.money(s, -1000), fx.influence(s, 3), merit(s, 2)) },
    ],
  },
  martyr_relics: {
    id: 'martyr_relics', image: '⛪', title: (_s, c) => `The Tomb of ${two(c) ? 'Saints' : 'Saint'} ${c.saint}`,
    valid: (s) => isChristian(s),
    text: (_s, c) => `In the catacombs outside the walls, where the Christians bury their dead in galleries cut into the rock, pilgrims crowd around the tomb of the ${two(c) ? 'martyrs' : 'martyr'} ${c.saint}. They scratch prayers on the walls and lower cloths to touch the bones. The bishop says the ${two(c) ? 'saints deserve' : 'saint deserves'} better: a church over the tomb, where the Mass can be said above the ${two(c) ? "martyrs' bodies" : "martyr's body"}.`,
    options: [
      { label: 'Build a basilica over the tomb.', hint: (s) => `−100,000 denarii${withMerit(s, 20)}; the Christians' regard +15; dignitas +10; your name over the door`, blocked: (s, c) => (s.player.works?.some((w) => w.name === `Basilica of Saint ${c.saint}`) ? 'Your house has built it already.' : s.player.money < 100_000 ? 'You need 100,000 denarii.' : null), effect: (s, c) => { (s.player.works ??= []).push({ kind: 'basilica', name: `Basilica of Saint ${c.saint}`, year: s.year }); s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} built a basilica over the tomb of Saint ${c.saint}.`); return fx.join(fx.money(s, -100_000), merit(s, 20), favour(s, 15), fx.dignitas(s, 10)); } },
      { label: 'Ask for a relic for your house chapel.', hint: (s) => `−3,000 denarii; stress −10${withMerit(s, 4)}`, blocked: (s) => (s.player.money < 3000 ? 'You need 3,000 denarii.' : null), effect: (s, c) => fx.join(fx.money(s, -3000), `A fragment of cloth that touched the bones of Saint ${c.saint} goes into a silver box in your house`, fx.stress(s, -10), merit(s, 4)) },
      { label: 'Leave it to the bishop.', hint: () => 'Nothing', effect: () => 'Others will build it.' },
    ],
  },
  papal_election: {
    id: 'papal_election', image: '🗝', title: () => 'The See of Peter',
    valid: (s) => churchRank(s) >= 2 && churchRank(s) <= 4,
    text: (s, c) => `${c.last ? `${c.last}, the bishop of Rome, is dead` : 'The bishop of Rome is dead'}. The clergy and people of the city must choose his successor: the heir of Peter, to whom Christ gave the keys, first among the bishops of the world. The bishops of Italy have come to consecrate him. Your name is shouted in the streets, with two others${churchRank(s) === 4 ? s.year >= 325 ? '. There are some who say that a bishop is married to his own town, and that the council at Nicaea forbade him to leave her for a richer one' : '' : ', as the name of a man of the city\'s own clergy, whom they know'}${christianStatus(s) === 0 ? ' (and in a persecution the bishop of Rome is the first man the police look for)' : ''}.`,
    options: [
      { label: 'Let your name go forward.', hint: (s) => `${pct(papalOdds(s))}: you are chosen bishop of Rome (influence +25, dignitas +40, clients +50); otherwise the people choose another`, effect: (s, c) => {
        if (rand(s) < papalOdds(s)) { s.flags.churchRank = 5; delete s.sflags.see; s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} was chosen bishop of Rome, successor of Saint Peter.`); log(s, `${shortName(player(s))} is consecrated bishop of Rome.`, 'event'); return fx.join('Holy Father, they call you: papa. You take your seat in the cathedra of Peter', fx.influence(s, 25), fx.dignitas(s, 40), fx.clients(s, 50)); }
        return `The people choose ${c.next ?? 'another'}. You kneel to him with the rest, and he raises you up quickly, as though he would sooner that you had won.`;
      } },
      { label: 'Decline: your own church needs you.', labelFn: (s) => (churchRank(s) === 4 ? 'Decline: your own church needs you.' : 'Decline: you are not the man for it.'), hint: (s) => `Standing in the Church ${sgn(meritGain(s, 5))}`, effect: (s) => merit(s, 5) },
    ],
  },
};

/** The clergy of the city are chosen before a bishop from outside it. */
export function papalOdds(s: GameState): number {
  const pc = player(s);
  const from = churchRank(s) === 4 ? (s.year >= 325 ? -0.15 : -0.05) : 0; // Nicaea, canon 15: no bishop is to move from town to town
  return clamp(0.15 + from + stat(pc, 'oratory') * 0.012 + stat(pc, 'intrigue') * 0.008 + s.player.influence / 1500 + (s.flags.confessor ? 0.15 : 0) - (s.flags.traditor ? 0.3 : 0), 0.05, 0.7);
}

Object.assign(EVENTS, FAITH_EVENTS);

// ————————————————— Policy —————————————————

/** What a change of the law does to the Empire, at once. */
export function policyShock(s: GameState, from: ChristianStatus, to: ChristianStatus): string {
  const share = rel(s).christians;
  const parts: string[] = [];
  const d = to - from;
  if (d > 0) {
    // the old Rome resents it, more the fewer the Christians are
    const weak = Math.max(0, 1 - share / 40);
    s.world.stability = clamp(s.world.stability - Math.round(d * 4 * weak), 0, 100);
    parts.push(`Stability −${Math.round(d * 4 * weak)}`, pax(s, -Math.round(d * 4 * weak)), fx.standing(s, 'optimates', -d * 4), favour(s, d * 15));
    s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) - Math.round(d * 3 * weak), 0, 100);
    s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - d * 3, 0, 100);
    if (weak > 0) parts.push(`The legions' loyalty −${Math.round(d * 3 * weak)}`);
    parts.push(`The Senate's favour −${d * 3}`);
  } else {
    const strong = share / 10;
    s.world.stability = clamp(s.world.stability - Math.round(-d * 2 * strong), 0, 100);
    parts.push(`Stability −${Math.round(-d * 2 * strong)}`, pax(s, 3), favour(s, d * 20), fx.standing(s, 'optimates', 2));
  }
  return fx.join(...parts);
}

/** The emperor who reigns is a Christian himself: Constantine, and every one after him but Julian. */
const christianRuler = (s: GameState): boolean => { const pr = reigningPrinceps(s); return !!pr && pr.id !== s.playerId && (pr.hist === 'constantine' || christianStatus(s) >= 3 || (s.year >= 324 && !!pr.hist && pr.hist !== 'licinius')) && pr.hist !== 'julian'; };

export function petitionOdds(s: GameState, toward: 'tolerate' | 'persecute'): number {
  const pr = reigningPrinceps(s);
  if (!pr) return 0;
  if (toward === 'persecute' && christianRuler(s)) return 0; // he will not outlaw his own faith
  const pc = player(s);
  const share = rel(s).christians;
  let p = 0.04 + pr.opinion / 300 + stat(pc, 'oratory') * 0.012 + s.player.influence / 2500 + (pc.currentOffice === 'consul' ? 0.15 : 0) + (rankOf(s, pc) >= 4 ? 0.05 : 0);
  if (toward === 'tolerate') p += share / 80 + (pr.traits.includes('pious') ? -0.1 : 0) + (pr.traits.includes('generous') || pr.traits.includes('scholarly') || pr.traits.includes('epicurean') ? 0.06 : 0) + (pr.hist === 'constantine' ? 0.4 : 0);
  else p += (pr.traits.includes('pious') ? 0.15 : 0) + (pr.traits.includes('wrathful') ? 0.08 : 0) - share / 100 + (rel(s).pax < 40 ? 0.1 : 0);
  return clamp(p, 0.02, 0.8);
}

const notChristianYet = (s: GameState) => (!imperial(s) || rel(s).christians < 0.2 ? 'There are hardly any Christians yet.' : null);

/** While the Christians are hunted: the chance someone sees you at instruction, at alms-giving, or at Peter's tomb. */
const INSTRUCTION_RISK = 0.05;
const ALMS_RISK = 0.05;
const PILGRIM_RISK = 0.08;

/** The high god of the state: a Christian on the throne does not sacrifice, and a gift pays once. */
const XN = (s: GameState): string | undefined => (isChristian(s) ? 'You are a Christian yourself: you could not.' : undefined);
const renew = (s: GameState): boolean => !s.flags.cultRenewed;
const st4 = (s: GameState): string => (christianStatus(s) === 4 ? ' The Church is then no longer the religion of the state, only tolerated.' : '');

/** The shrine of Peter once a Christian may go there openly: Constantine's basilica was begun over it some years after
 *  he won Rome, and was finished only under his sons. */
export const peterShrine = (y: number): string => (y >= 350 ? 'You kneel in the vast basilica of Saint Peter, among pilgrims from Gaul and Syria'
  : y >= 326 ? 'You kneel at the shrine of Peter, among pilgrims from Gaul and Syria, with the walls of a great basilica going up around you'
    : 'You kneel at the little shrine among the tombs in open day, among pilgrims from Gaul and Syria, and nobody writes down your name');
ACTIONS.push(
  {
    id: 'choose_patron', name: 'Choose a Patron', category: 'religion',
    // one text for every age it is shown in (from 218 BC): the patrons themselves, gods or saints, come from patronsFor
    desc: 'A heavenly patron to whom your house looks first: a shrine in the atrium, a feast day kept, prayers before every venture.',
    visible: (s) => !s.gameOver,
    blocked: (s) => (!isChristian(s) && ritesShut(s) ? RITES_SHUT : absMonth(s) - (rel(s).patronAt ?? -1e6) < 60 ? 'You chose a patron less than five years ago.' : null),
    arg: { kind: 'route', label: 'Which patron?', options: (s) => patronsFor(s).map((p) => ({ value: p.id, label: `${p.name}${patron(s) === p.id ? ' (yours)' : ''}`, detail: `${p.desc} Effect: ${p.effect}.`, disabled: patron(s) === p.id ? 'Already yours' : undefined })) },
    run: (s, arg) => {
      const p = PATRONS[arg ?? ''];
      if (!p) return 'Nothing happens.';
      const r = rel(s);
      r.patron = p.id;
      r.patronAt = absMonth(s);
      return p.christian ? fx.join(`You take ${p.name} as the patron of your house and keep a lamp before the image`, `Effect: ${p.effect}`) : fx.join(`A shrine to ${p.name} in the atrium, and a white victim at the altar`, pietas(s, 3), `Effect: ${p.effect}`);
    },
  },
  {
    id: 'attend_instruction', name: 'Attend Instruction', category: 'religion',
    desc: `As a catechumen you leave the Mass after the readings and the sermon, and are taught apart: the Creed, the Our Father, the commandments, with exorcisms and anointings. At Easter, the font. Stress −3; four lessons before baptism. In a persecution, ${Math.round(INSTRUCTION_RISK * 100)}% someone sees you go in and you may be denounced.`,
    visible: (s) => !!s.flags.catechumen && !isChristian(s) && !s.player.soldier,
    blocked: (s) => (absMonth(s) - (s.flags.instructAt ?? -1e6) < 1 ? 'Once a month.' : null),
    run: (s) => {
      s.flags.instructAt = absMonth(s);
      s.flags.instruction = (s.flags.instruction ?? 0) + 1;
      const n = s.flags.instruction;
      const risk = hunted(s) && rand(s) < INSTRUCTION_RISK;
      if (risk) s.pending.push({ eventId: 'christian_denounced', ctx: {} });
      return fx.join(`Lesson ${n}: ${['the one God, maker of heaven and earth', 'Christ, born of the Virgin Mary, crucified under Pontius Pilate', 'the resurrection of the body', 'the Our Father, word by word', 'the commandments, and what you must give up', 'the sacraments of the Church'][(n - 1) % 6]}`, fx.stress(s, -3), n >= 4 ? 'You are ready for baptism at Easter (April)' : `${4 - n} more before you can be baptised`, risk ? 'Someone saw you go in' : '');
    },
  },
  {
    id: 'aid_christians', name: 'Help the Christians', category: 'religion',
    desc: 'Christian or not, you can help them: alms for their poor, a roof for a hunted priest, a word in the right ear. They remember their friends, and so do their enemies.',
    visible: (s) => imperial(s) && rel(s).christians >= 0.2 && christianStatus(s) <= 2 && !s.player.soldier,
    blocked: notChristianYet,
    arg: {
      kind: 'route', label: 'How?', options: (s) => [
        { value: 'alms', label: 'Give to their poor and their prisoners (3,000 denarii)', detail: `The Christians' regard +6${withMerit(s, 3)}; in a persecution, ${Math.round(ALMS_RISK * 100)}% someone talks.`, disabled: s.player.money < 3000 ? 'You need 3,000 denarii.' : undefined },
        { value: 'shelter', label: 'Hide a hunted priest in your house', detail: `Only in a persecution. The Christians' regard +18${withMerit(s, 8)}; 15%: you are discovered.`, disabled: !hunted(s) ? 'No one is being hunted here.' : undefined },
        { value: 'quash', label: 'Quash the charges against them in Rome (10 influence)', detail: 'Senators only, when they are illegal. The Christians\' regard +12; 20%: the Princeps hears of it (opinion −6).', disabled: !player(s).senator ? 'Senators only.' : christianStatus(s) >= 2 ? 'There are no charges to quash.' : s.player.influence < 10 ? 'You need 10 influence.' : undefined },
      ],
    },
    run: (s, arg) => {
      const watched = hunted(s);
      if (arg === 'alms') { const parts = [fx.money(s, -3000), favour(s, 6), merit(s, 3)]; if (watched && rand(s) < ALMS_RISK) { s.pending.push({ eventId: isChristian(s) ? 'christian_denounced' : 'court_suspicion', ctx: {} }); parts.push('Someone talks'); } return fx.join('The deacons distribute it at night', ...parts); }
      if (arg === 'shelter') { const parts = [favour(s, 18), merit(s, 8)]; if (rand(s) < 0.15) { s.pending.push({ eventId: isChristian(s) ? 'christian_denounced' : 'court_suspicion', ctx: {} }); parts.push('A slave sells the secret to an informer'); } return fx.join('A priest sleeps in your granary for a month, and says Mass for your household at dawn', ...parts); }
      if (arg === 'quash') { s.player.influence -= 10; const parts = ['Influence −10', favour(s, 12)]; if (rand(s) < 0.2) { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, -6); parts.push('The Princeps hears of it. His opinion −6'); } return fx.join('Three accusations die in the prefect\'s office', ...parts); }
      return 'Nothing happens.';
    },
  },
  {
    id: 'petition_religion', name: 'Move the Senate on the Christians', category: 'religion',
    desc: 'The Senate cannot make religious law under the Principate, but it can petition the Princeps, and a consul presiding can make the petition hard to refuse. Ask him to end the persecution and tolerate the Christians, or to enforce the old laws against them.',
    visible: (s) => imperial(s) && player(s).senator && !!reigningPrinceps(s) && rel(s).christians >= 0.2 && christianStatus(s) < 4, // theirs is the religion of the state: there is nothing left to ask
    blocked: (s) => (absMonth(s) - (s.flags.religionPetitionAt ?? -1e6) < 24 ? 'You petitioned the Princeps less than two years ago.' : !s.player.inRome ? 'You must be in Rome.' : null),
    odds: (s) => petitionOdds(s, christianStatus(s) <= 1 ? 'tolerate' : 'persecute'),
    arg: {
      kind: 'route', label: 'Petition for…', options: (s) => {
        const st = christianStatus(s);
        return [
          { value: 'tolerate', label: st === 0 ? 'An end to the persecution' : 'Toleration: let them worship openly', detail: `${pct(petitionOdds(s, 'tolerate'))} chance. ${player(s).currentOffice === 'consul' ? 'As consul presiding, your motion carries great weight. ' : ''}If he refuses, his opinion −8.`, disabled: st >= 2 ? 'They are already tolerated.' : undefined },
          { value: 'persecute', label: st >= 2 ? 'Revoke their toleration' : 'Enforce the laws: an edict against them', detail: `${pct(petitionOdds(s, 'persecute'))} chance. If he refuses, his opinion −6. The Christians will hate you.`, disabled: st === 0 ? 'They are already persecuted.' : christianRuler(s) ? 'The Princeps is a Christian himself.' : isChristian(s) ? 'You could not.' : undefined },
        ];
      },
    },
    run: (s, arg) => {
      s.flags.religionPetitionAt = absMonth(s);
      const pr = reigningPrinceps(s)!;
      const st = christianStatus(s);
      if (arg === 'tolerate') {
        const p = petitionOdds(s, 'tolerate');
        if (rand(s) < p) { const to: ChristianStatus = st === 0 ? 1 : 2; setStatus(s, to); s.player.houseHistory.push(`${yl(s)}: on the motion of ${shortName(player(s))}, the Princeps ${to === 1 ? 'ended the persecution' : 'granted the Christians toleration'}.`); log(s, `On a petition of the Senate, the Princeps ${to === 1 ? 'ends the persecution of the Christians' : 'grants the Christians the right to worship openly'}.`, 'politics'); return fx.join(`${shortName(pr)} agrees`, favour(s, 30), merit(s, 15), fx.dignitas(s, 15), fx.standing(s, 'optimates', -4)); }
        addOpinion(pr, -8); return fx.join(`${shortName(pr)} refuses, coldly`, 'His opinion −8', favour(s, 8));
      }
      const p = petitionOdds(s, 'persecute');
      if (rand(s) < p) { setStatus(s, st >= 2 ? 1 : 0); delete s.flags.libellus; log(s, st >= 2 ? 'The Princeps withdraws the Christians\' right to worship.' : 'The Princeps issues an edict against the Christians: every man is to sacrifice.', 'politics'); return fx.join(`${shortName(pr)} agrees`, favour(s, -40), pietas(s, 5), fx.standing(s, 'optimates', 4)); }
      addOpinion(pr, -6); return fx.join(`${shortName(pr)} will not hear of it`, 'His opinion −6', favour(s, -10));
    },
  },
  {
    id: 'religious_edict', name: 'Edict on the Christians', category: 'religion',
    // a precedent every age from AD 40 knows: the Great Mother brought to Rome by decree (204 BC), the Bacchanalia put down (186 BC)
    desc: 'You are Princeps: the law of the gods is yours to make. Hunt the Christians, ignore them, tolerate them, favour them, or make theirs the religion of Rome. The Senate brought the Great Mother to Rome by decree and put down the Bacchanalia by another: Rome has always made its gods a matter of law. But a Rome that is not ready will make you pay.',
    visible: (s) => s.princepsId === s.playerId && s.year >= 40,
    blocked: (s) => (absMonth(s) - (s.flags.edictAt ?? -1e6) < 12 ? 'You issued an edict on religion within the year.' : null),
    arg: {
      kind: 'route', label: 'The Christians shall be…', options: (s) => {
        const st = christianStatus(s);
        const share = rel(s).christians;
        return ([0, 1, 2, 3, 4] as ChristianStatus[]).map((v) => ({
          value: String(v), label: `${STATUS_NAMES[v]}${v === st ? ' (now)' : ''}`,
          detail: `${['Every man to sacrifice, the churches burned.', 'Criminal in law, not sought out.', 'Free to worship and own churches.', 'Favoured: basilicas, privileges for the clergy.', 'The religion of the state; the temples close.'][v]} ${v > st ? `With ${shareText(share)} of the Empire Christian, the old Rome will resist${share < 20 ? ' bitterly' : ''}.` : v < st ? `Turning on ${share < 1 ? 'a few' : shareText(share)} of your subjects will cost stability.` : ''}`,
          disabled: v === st ? 'Already the law.' : v === 4 && st < 3 ? 'Favour the Church first.' : v <= 1 && isChristian(s) ? 'You are a Christian yourself: you could not.' : undefined,
        }));
      },
    },
    run: (s, arg) => {
      const to = Number(arg) as ChristianStatus;
      const from = christianStatus(s);
      s.flags.edictAt = absMonth(s);
      setStatus(s, to);
      if (to === 0) { delete s.flags.libellus; s.flags.persecutor = 1; }
      s.player.houseHistory.push(`${yl(s)}: the Princeps ${shortName(player(s))} decreed that the Christians be ${STATUS_SAID[to]}.`);
      log(s, `EDICT: the Christians are now ${to < from && to >= 2 ? 'only ' : ''}${STATUS_SAID[to]}.`, 'politics');
      return fx.join(`The edict is posted in every city of the Empire: the Christians are now ${to < from && to >= 2 ? 'only ' : ''}${STATUS_SAID[to]}`, policyShock(s, from, to));
    },
  },
  {
    id: 'state_cult', name: 'The High God of Rome', category: 'religion',
    // shown from AD 40, when Gaius built Isis her temple on the Campus Martius; the Unconquered Sun is an army cult only
    // from Elagabalus (218), so the text does not name him
    desc: 'Jupiter of the Capitol, a newer god that the age has brought to Rome, or the God of the Christians: whom does the Princeps honour first, on the coins and in the processions?',
    visible: (s) => s.princepsId === s.playerId && s.year >= 40,
    blocked: (s) => (absMonth(s) - (s.flags.cultAt ?? -1e6) < 24 ? 'You changed the high god of Rome within two years.' : null),
    arg: {
      kind: 'route', label: 'The high god of Rome', options: (s) => {
        const cur = rel(s).stateCult ?? 'gods';
        return [
          { value: 'gods', label: 'Jupiter and the gods of the Capitol', detail: `The gods who made Rome great. ${renew(s) ? 'Pietas +6; peace with the gods +6; standing with the optimates +3' : 'You have done it once already, and nobody is moved a second time'}.${st4(s)}`, disabled: cur === 'gods' ? 'Already.' : XN(s) },
          { value: 'isis', label: 'Isis, Queen of Heaven', detail: `The Egyptian mother of sailors, women and freedmen, whose temple stands on the Campus Martius. Popularity +${ISIS_POP}; standing with the optimates −${ISIS_OPT}; pietas −${ISIS_PIETAS}.${st4(s)}`, disabled: cur === 'isis' ? 'Already.' : XN(s) },
          { value: 'sol', label: 'Sol Invictus, the Unconquered Sun', detail: `One high god whom every soldier and every province can honour. ${s.flags.solGiven ? 'The legions have had this from you before' : 'The legions\' loyalty +6'}; peace with the gods −2.${st4(s)}`, disabled: cur === 'sol' ? 'Already.' : s.year < 218 ? 'His cult has not yet come to Rome.' : XN(s) },
          { value: 'christ', label: 'Christ', detail: 'The God of the Christians as the God of Rome. Requires that the Christians be favoured; the old aristocracy will never forgive you.', disabled: cur === 'christ' ? 'Already.' : christianStatus(s) < 3 ? 'Favour the Church first.' : undefined },
        ];
      },
    },
    run: (s, arg) => {
      const r = rel(s);
      s.flags.cultAt = absMonth(s);
      const to = (arg ?? 'gods') as 'gods' | 'isis' | 'sol' | 'christ';
      // the old gods and the Church of the Empire cannot both be the religion of the state
      const st = christianStatus(s);
      const fall = to !== 'christ' && st === 4 ? (setStatus(s, 2), log(s, 'The Church is no longer the religion of the state. The Christians may worship as other men do.', 'politics'), policyShock(s, 4, 2)) : '';
      r.stateCult = to;
      if (to === 'gods') { const first = renew(s); s.flags.cultRenewed = 1; return fx.join('The great sacrifice on the Capitol is renewed', ...(first ? [pietas(s, 6), pax(s, 6), fx.standing(s, 'optimates', 3)] : []), fall); }
      if (to === 'isis') return fx.join('The sistrum rattles before the emperor, and the Ship of Isis is launched from the Campus Martius in March', fx.popularity(s, ISIS_POP), fx.standing(s, 'optimates', -ISIS_OPT), pietas(s, -ISIS_PIETAS), fall);
      if (to === 'sol') { const first = !s.flags.solGiven; s.flags.solGiven = 1; if (first) s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 6, 0, 100); return fx.join('The coins show the radiate Sun, "companion of the emperor"', first ? 'The legions\' loyalty +6' : '', pax(s, -2), fall); }
      if (christianStatus(s) < 4) { const from = christianStatus(s); setStatus(s, 4); return fx.join('The labarum, Christ\'s monogram on a purple banner, goes before the emperor', policyShock(s, from, 4)); }
      return 'Christ is the God of Rome.';
    },
  },
  {
    id: 'pilgrimage', name: 'Pray at the Tomb of Peter', category: 'religion',
    desc: `Walk out across the Tiber to the Vatican hill, where the apostle Peter is buried among the tombs beside Nero's circus, and pray at the shrine. Stress −12, standing in the Church +4; in a persecution, ${Math.round(PILGRIM_RISK * 100)}% you are followed and may be denounced.`,
    visible: (s) => isChristian(s) && s.year >= 68 && s.player.inRome && !s.player.soldier,
    blocked: (s) => (absMonth(s) - (s.flags.pilgrimAt ?? -1e6) < 12 ? 'Once a year.' : null),
    run: (s) => {
      s.flags.pilgrimAt = absMonth(s);
      const open = christianStatus(s) >= 3 && s.year >= 333; // Constantine's church over the grave
      const parts = [fx.stress(s, -12), merit(s, 4)];
      if (hunted(s) && rand(s) < PILGRIM_RISK) { s.pending.push({ eventId: 'christian_denounced', ctx: {} }); parts.push('You were followed'); }
      return fx.join(open ? peterShrine(s.year) : s.year < 200 ? 'You find the grave among the tombs on the hill, and pray beside it until the light goes' : 'You find the little shrine among the tombs, its wall covered with scratched prayers: "Peter, pray for us"', ...parts);
    },
  },
);
