// The Year of Four Emperors and the Flavians, AD 68–81: history's emperors rise and fall on their dates,
// whichever side the player takes, unless the player has taken the purple and history has left its course.
import type { GameState, Person } from './types';
import { log, shortName } from './util';
import { killPerson } from './family';
import { endCivilWar } from './era';
import { makePerson } from './newgame';

const byHist = (s: GameState, key: string): Person | undefined => Object.values(s.people).find((p) => p.alive && p.hist === key);
/** Servius Sulpicius Galba, consul in 33 and an old man by 68: not a young cousin of the same house (R587). */
export const oldGalba = (s: GameState): Person | undefined => Object.values(s.people)
  .find((p) => p.alive && p.gender === 'm' && p.praenomen === 'Servius' && p.nomen === 'Sulpicius' && p.cognomen === 'Galba' && p.birthYear < 5 && p.id !== s.playerId);

/** Keys whose deaths these beats tell; the ordinary death clock leaves them alone while the beats run. */
export const FLAVIAN_SCRIPTED = new Set(['nero_f', 'otho', 'vitellius', 'vespasian', 'titus', 'pliny_e']);
export const flavianScriptActive = (s: GameState): boolean => s.flags.fourEmperors === 1;

function crown(s: GameState, p: Person): void {
  const old = s.princepsId ? s.people[s.princepsId] : undefined;
  if (old && old.id !== p.id && old.currentOffice === 'princeps') old.currentOffice = undefined;
  s.princepsId = p.id;
  p.currentOffice = 'princeps';
  if (!p.offices.some((o) => o.office === 'princeps')) p.offices.push({ office: 'princeps', year: s.year });
}

const at = (s: GameState, year: number, month: number) => s.year > year || (s.year === year && s.month >= month);

/** Called each month after the famous men's deaths. */
export function flavianBeats(s: GameState): void {
  // in any game that comes to Nero's last year with history on its rails and the men it needs alive. (Until R587 the
  // question was put once, in a game's first month, and every start before 68 was told no for good: such a game had an
  // invented emperor after Nero. A game saved with that answer is asked again.)
  if (s.year < 68) return;
  if (s.flags.fourEmperors === undefined || (s.flags.fourEmperors === 0 && s.year === 68 && s.month < 5 && s.flags.feStep === undefined)) {
    const nero = s.princepsId ? s.people[s.princepsId] : undefined;
    s.flags.fourEmperors = s.year <= 69 && byHist(s, 'otho') && (s.sflags.scenario === 'nero' || (nero?.hist === 'nero_f' && oldGalba(s))) ? 1 : 0;
    const g = oldGalba(s);
    if (s.flags.fourEmperors === 1 && g && s.sflags.scenario !== 'nero') g.birthYear = -3; // 24 December 3 BC (Suetonius, Galba 4); the consul of 33 was made an older man
  }
  if (s.flags.fourEmperors !== 1) return;
  if (s.princepsId === s.playerId || s.sflags.cwRebel === s.playerId) { s.flags.fourEmperors = 2; return; } // you have changed history
  const step = s.flags.feStep ?? 0;
  // June 68: the Senate declares Nero a public enemy; he dies in a freedman's villa. Galba is hailed.
  if (step === 0 && at(s, 68, 5)) {
    s.flags.feStep = 1;
    const atWar = s.era === 'civil_war';
    const nero = Object.values(s.people).find((p) => p.alive && (p.praenomen === 'Nero' || p.cognomen === 'Nero') && p.offices.some((o) => o.office === 'princeps'));
    const galba = oldGalba(s);
    log(s, `The Senate declares Nero a public enemy. He flees the city and dies by his own hand. ${galba ? `${shortName(galba)}, sixty-nine, hears of it in Spain, takes the name of Caesar and sets out for Rome.` : 'The legions will choose his successor.'} The line of Augustus is ended.`, 'politics');
    if (atWar) endCivilWar(s, true);
    if (nero?.alive) killPerson(s, nero, ', by his own hand in a freedman\'s villa outside the city, crying "What an artist dies in me!"');
    if (galba) crown(s, galba);
    delete s.sflags.pretender;
    return;
  }
  // 15 January 69: the Praetorians cut Galba down in the Forum and hail Otho.
  if (step === 1 && at(s, 69, 0)) {
    s.flags.feStep = 2;
    const galba = oldGalba(s);
    const otho = byHist(s, 'otho');
    if (galba) killPerson(s, galba, ', cut down by the Praetorians beside the Lacus Curtius in the Forum');
    if (otho) crown(s, otho);
    log(s, `On the fifteenth of January the Praetorians murder Galba in the Forum and carry ${otho ? shortName(otho) : 'his rival'} to their camp as emperor. In Germany the legions have already hailed their own man, Aulus Vitellius.`, 'politics');
    return;
  }
  // April 69: Otho's army loses at Bedriacum; he kills himself. Vitellius rules.
  if (step === 2 && at(s, 69, 3)) {
    s.flags.feStep = 3;
    const otho = byHist(s, 'otho'), vit = byHist(s, 'vitellius');
    if (otho) killPerson(s, otho, ', by his own hand after the defeat at Bedriacum, to spare Rome a longer war');
    if (vit) crown(s, vit);
    log(s, `${s.flags.hgx_bedriacum ? 'Otho is dead, and the war for Italy is over in a month.' : 'The Vitellian legions beat Otho\'s army at Bedriacum, near Cremona. Otho, who could have fought on, kills himself the next morning.'} ${vit ? `${shortName(vit)} is emperor, and his soldiers loot Italy on the road to Rome.` : ''} In the East, Vespasian, who is fighting the Jews, watches and waits.`, 'politics');
    return;
  }
  // December 69: the Flavian army storms Rome; Vitellius is dragged through the Forum. Vespasian rules.
  if (step === 3 && at(s, 69, 11)) {
    s.flags.feStep = 4;
    const vit = byHist(s, 'vitellius'), vesp = byHist(s, 'vespasian');
    if (vit) killPerson(s, vit, ', dragged through the Forum by a rope round his neck and thrown into the Tiber');
    if (vesp) crown(s, vesp);
    // a man who was in the city has seen it (engine/capitoliumArdens.ts, R543b)
    log(s, `${s.flags.hgx_capitol ? 'Vitellius is dead, and the Flavian legions hold Rome.' : 'The Flavian legions fight their way into Rome street by street; the temple of Jupiter on the Capitol burns. Vitellius is found hiding in the palace and killed.'} ${vesp ? `The Senate confers every power on ${shortName(vesp)} by a single law.` : ''} The year of four emperors is over.`, 'politics');
    return;
  }
  if (step === 4 && at(s, 70, 8)) {
    s.flags.feStep = 5;
    // the Jewish War (data/histwars.ts) tells Jerusalem's fall in its own chapter once it has begun (or been lost)
    const jewishWar = s.sflags.hw_jewish !== undefined && s.sflags.hw_jewish !== 'missed';
    if (!jewishWar) log(s, 'Jerusalem falls to Titus after a siege of five months. The Temple burns. Its treasures will be carried in his triumph, and the spoils will build an amphitheatre in Rome.', 'war');
    return;
  }
  // June 79: Vespasian dies at Aquae Cutiliae. Titus succeeds.
  if (step === 5 && at(s, 79, 5)) {
    s.flags.feStep = 6;
    const vesp = byHist(s, 'vespasian'), titus = byHist(s, 'titus');
    if (vesp) killPerson(s, vesp, ', of a fever at Aquae Cutiliae, on his feet: "An emperor ought to die standing"');
    if (titus) crown(s, titus);
    log(s, `Vespasian is dead. "Alas, I think I am becoming a god," he joked at the end. ${titus ? `${shortName(titus)} succeeds his father.` : ''}`, 'politics');
    return;
  }
  if (step === 6 && at(s, 79, 7)) {
    s.flags.feStep = 7;
    // the mountain itself is told as the month comes in (engine/versurae.ts), and the admiral's end once, by his death
    if (s.flags.ver_ash === undefined) log(s, 'Vesuvius erupts. Pompeii and Herculaneum vanish under ash and fire.', 'politics');
    const pliny = byHist(s, 'pliny_e');
    if (pliny) killPerson(s, pliny, ', admiral of the fleet at Misenum: he sailed into the cloud under Vesuvius to take the people off the shore, and died on the beach at Stabiae');
    return;
  }
  // September 81: Titus dies of a fever; his brother Domitian is hailed.
  if (step === 7 && at(s, 81, 8)) {
    s.flags.feStep = 8;
    const titus = byHist(s, 'titus');
    let dom = Object.values(s.people).find((p) => p.alive && p.cognomen === 'Domitianus');
    if (!dom && titus) {
      dom = makePerson(s, { familyId: titus.familyId, gender: 'm', birthYear: 51, birthMonth: 9, nomen: 'Flavius', cognomen: 'Domitianus', praenomen: 'Titus', faction: 'moderates', dignitas: 400 });
      dom.senator = true;
    }
    if (dom) dom.hist = 'domitian';
    if (titus) killPerson(s, titus, ', of a fever at the family villa near Reate, after two years in which he lost, he said, only one day');
    if (dom) crown(s, dom);
    log(s, `Titus is dead, after two years of a reign everyone loved. ${dom ? `His brother ${shortName(dom)} is hailed by the Praetorians before the body is cold.` : ''}`, 'politics');
    s.flags.fourEmperors = 3; // the script ends with the Flavians in place
  }
}
