// The last pagan senators. On 11 May AD 330 Constantine dedicated his new city on the Bosporus, gave its settlers
// houses and a daily bread ration, and filled a second Senate there (Socrates, Hist. Eccl. 1.16; Sozomen 2.3;
// Anonymus Valesianus 30). In AD 357 his son Constantius II came to Rome for the first time, stood amazed in the
// Forum of Trajan (Ammianus 16.10.15) and had the Altar of Victory carried out of the Senate house (Symmachus,
// Relatio 3.4-6; Ambrose, Ep. 18.32). In 362 Julian reopened the temples, made anyone who had taken temple stones
// give them back (Libanius, Or. 18.126; Sozomen 5.5) and barred Christians from teaching the classics unless they
// honoured the gods they taught (Codex Theodosianus 13.3.5; Julian, Ep. 36). On 26 June 363 he died of a spear wound
// on the retreat from Persia (Ammianus 25.3); the Christian story is that he cried "You have won, Galilean"
// (Theodoret 3.20).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import * as fx from './effects';
import { addOpinion, log, player, shortName, yearLabel } from './util';
import { reigningPrinceps } from './court';
import { isChristian } from './religionState';
import { pietas } from './religion';
import { favour, merit } from './faith';
import { killPerson } from './family';

/** what a house in the new city costs a senator who keeps his house in Rome */
export const NOVA_HOUSE = 5000;
/** what restoring a temple's columns costs: 4% of your money, at least 2,000 */
export const templeCost = (s: GameState) => Math.max(2000, Math.round(Math.max(0, s.player.money) * 0.04 / 100) * 100);
/** the chance an oration for the old altar moves the emperor to courtesy, not anger */
export const altarOdds = (s: GameState) => fx.checkChance(s, 'oratory', 12);
/** the gold a senator pays in place of recruits after Adrianople: 3% of your money, at least 1,500 */
export const recruitGold = (s: GameState) => Math.max(1500, Math.round(Math.max(0, s.player.money) * 0.03 / 100) * 100);
/** what Theodosius made Eugenius' men repay: 4% of your money, at least 2,000 */
export const repayCost = (s: GameState) => Math.max(2000, Math.round(Math.max(0, s.player.money) * 0.04 / 100) * 100);
/** the chance of a hand in Symmachus' plea: learning */
export const pleaOdds = (s: GameState) => fx.checkChance(s, 'learning', 12);
/** the chance a Christian who will not return temple stones is reported to the governor */
export const STONES_RISK = 0.35;

const emperor = (s: GameState, key: string): Person | undefined => {
  const e = reigningPrinceps(s);
  return e && e.hist === key ? e : undefined;
};
const op = (e: Person | undefined, d: number, why: string) => {
  if (!e) return '';
  addOpinion(e, d, why);
  return `${shortName(e)} ${d > 0 ? '+' : '−'}${Math.abs(d)}`;
};
const ok = (s: GameState) => !s.gameOver && !s.pending.length && !player(s).exiled && s.era === 'principate';

export function constantinopolisMonthly(s: GameState): void {
  // whatever kept the news of the Frigidus from him, he is home with the new year
  if (s.year > 394 && s.sflags.fledWho === s.playerId) { delete s.sflags.fledWho; delete s.sflags.eugenius; if (!s.player.inRome && !player(s).exiled) { s.player.inRome = true; log(s, 'You are home from Thessalonica, and the emperor is Theodosius.', 'info'); } }
  // 26 June 363: a cavalry spear on the retreat from Ctesiphon, whatever else the month holds
  if (s.year === 363 && s.month >= 5) { const j = emperor(s, 'julian'); if (j) {
    killPerson(s, j, ', of a spear wound in a skirmish on the retreat from Ctesiphon');
    // the news of it is told now, before the Senate hears of a new emperor and votes this one a god
    if (s.flags.julianTemples && !s.flags.julianDead && !s.gameOver && !player(s).exiled) { s.flags.julianDead = 1; s.pending.unshift({ eventId: 'julian_dead', ctx: {} }); }
  } }
  if (!ok(s)) return;
  const pc = player(s);
  if (s.year === 330 && s.month >= 4 && !s.flags.novaRoma && pc.senator && s.player.inRome && emperor(s, 'constantine')) {
    s.flags.novaRoma = 1;
    s.pending.push({ eventId: 'nova_roma', ctx: {} });
    return;
  }
  if (s.year === 357 && s.month >= 4 && !s.flags.altarVictory && pc.senator && s.player.inRome && emperor(s, 'constantius_ii')) {
    s.flags.altarVictory = 1;
    s.pending.push({ eventId: 'altar_victory', ctx: {} });
    return;
  }
  if (s.year === 362 && s.month >= 5 && !s.flags.julianTemples && emperor(s, 'julian')) {
    s.flags.julianTemples = 1;
    s.pending.push({ eventId: 'julian_temples', ctx: {} });
    return;
  }
  const princeps = reigningPrinceps(s);
  if (s.year === 378 && s.month >= 8 && !s.flags.adrianople && pc.senator && princeps) {
    s.flags.adrianople = 1;
    s.pending.push({ eventId: 'adrianople', ctx: {} });
    return;
  }
  if (s.year === 384 && s.month >= 7 && !s.flags.altar384 && pc.senator && s.player.inRome && princeps) {
    s.flags.altar384 = 1;
    s.pending.push({ eventId: 'altar_symmachus', ctx: {} });
    return;
  }
  if (s.year === 393 && s.month >= 6 && !s.flags.eugenius && pc.senator && s.player.inRome && princeps) {
    s.flags.eugenius = 1;
    s.pending.push({ eventId: 'eugenius_rome', ctx: {} });
    return;
  }
  if (s.year === 394 && s.month >= 9 && !s.flags.frigidus && s.flags.eugenius) {
    s.flags.frigidus = 1;
    if (s.sflags.eugenius === 'joined' || s.sflags.eugenius === 'fled') s.pending.push({ eventId: 'frigidus', ctx: {} });
    else log(s, 'At the Frigidus river, below the Julian Alps, Theodosius destroys the army of Eugenius and Arbogast; a gale blows the western arrows back into their faces. Nicomachus Flavianus falls on his sword. The last emperor of the gods is dead.', 'war');
  }
}

const EV: Record<string, EventDef> = {
  nova_roma: {
    id: 'nova_roma', image: '🏛', title: () => 'New Rome',
    valid: (s) => !!emperor(s, 'constantine'),
    text: (s) => `On the eleventh of May the emperor dedicated his city on the Bosporus: walls four miles out from the old Byzantium, a Senate house, a hippodrome, and statues stripped from every temple in the East. He wants senators in it. Those who come are given a house and a daily ration of bread from the Egyptian fleet, and the emperor's ear. Those who stay behind keep the Senate of Romulus, half empty.${isChristian(s) ? ' The bishops say that there is not a temple of the old gods in it. Travellers say that there are two, one for Rhea and one for the Fortune of Rome, and that the emperor put them up himself.' : ' There are two small temples in it, one for Rhea and one for the Fortune of Rome, and churches everywhere else. The bishops say that there are no temples at all.'}`,
    options: [
      { label: 'Go for the summer: take the house and the bread, sit once in the new Senate, and come home.', hint: (s) => `You keep your seat in Rome. Influence +6; ${emperor(s, 'constantine') ? `${shortName(emperor(s, 'constantine')!)} +10` : 'the emperor +10'}; standing with the optimates −4 (the old families call it desertion)`,
        effect: (s) => { s.sflags.novaRoma = 'seat'; s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} took a house in Constantine's new city, and sat in its Senate.`); return fx.join('You sail for the Bosporus with two trunks and a bronze that will be missed. You are given a house that smells of plaster and a seat with your name chalked on it, and you sit in it, and the emperor sees you there. By the autumn you are home. A freedman keeps the house, and draws the bread', fx.influence(s, 6), op(emperor(s, 'constantine'), 10, 'You came to my city'), fx.standing(s, 'optimates', -4)); } },
      { label: 'Buy a house there to show willing, and stay in Rome.', hint: (s) => `−${NOVA_HOUSE.toLocaleString('en-US')} denarii; ${emperor(s, 'constantine') ? `${shortName(emperor(s, 'constantine')!)} +4` : 'the emperor +4'}`,
        blocked: (s) => (s.player.money < NOVA_HOUSE ? `You need ${NOVA_HOUSE.toLocaleString('en-US')} denarii` : null),
        effect: (s) => { s.sflags.novaRoma = 'house'; return fx.join('A steward goes east with the deeds; your shutters there stay closed', fx.money(s, -NOVA_HOUSE), op(emperor(s, 'constantine'), 4, 'You bought a house in my city')); } },
      { label: 'Stay. Rome is where the Senate has always sat.', hint: () => 'Dignitas +2; standing with the optimates +3', effect: (s) => { s.sflags.novaRoma = 'stayed'; return fx.join('The old Senate house feels emptier, and prouder', fx.dignitas(s, 2), fx.standing(s, 'optimates', 3)); } },
    ],
  },
  altar_victory: {
    id: 'altar_victory', image: '🗽', title: () => 'The Altar of Victory',
    valid: (s) => !!emperor(s, 'constantius_ii') && s.player.inRome,
    text: (s) => `The emperor has come to Rome for the first time in his life. He rode in standing motionless in a golden carriage, looking neither right nor left; in the Forum of Trajan he stopped and stared, and said he could only hope to copy the horse. Then he gave an order: the Altar of Victory, where senators have burned incense since Augustus set it up after Actium, is to be carried out of the Senate house.${isChristian(s) ? ' The bishops call it the end of an idolatry in the heart of the state.' : ' The old senators look at one another. Victory has sat over their debates for nearly four hundred years.'}`,
    options: [
      { label: 'Speak for the altar before the emperor.', hint: (s) => `Oratory check ${Math.round(altarOdds(s) * 100)}%: he hears you out (dignitas +3, pietas +5); if not, the emperor −10 and pietas +5. The altar goes either way`,
        blocked: (s) => (isChristian(s) ? 'You are a Christian.' : null),
        effect: (s) => {
          const e = emperor(s, 'constantius_ii');
          if (fx.roll(s, altarOdds(s))) return fx.join('He hears you out with perfect courtesy, and the altar goes anyway', fx.dignitas(s, 3), pietas(s, 5));
          return fx.join('He looks at you as if you were a statue that had spoken', op(e, -10, 'You lectured me on idols'), pietas(s, 5));
        } },
      { label: 'Guide him around the Forum, and say nothing of the altar.', hint: (s) => `${emperor(s, 'constantius_ii') ? `${shortName(emperor(s, 'constantius_ii')!)} +6` : 'the emperor +6'}${isChristian(s) ? '' : '; pietas −3'}`,
        effect: (s) => fx.join('You show him the Pantheon and the Basilica of Paullus; he asks good questions', op(emperor(s, 'constantius_ii'), 6, 'You showed me Rome'), isChristian(s) ? '' : pietas(s, -3)) },
      { label: 'Thank the emperor for clearing the Senate house.', hint: (s) => `The Christians' regard +6${isChristian(s) ? '; standing in the Church +4' : ''}; standing with the optimates −3`,
        effect: (s) => fx.join('The bishop thanks you in his sermon', favour(s, 6), merit(s, 4), fx.standing(s, 'optimates', -3)) },
    ],
  },
  julian_temples: {
    id: 'julian_temples', image: '🔥', title: () => 'The Temples Reopen',
    valid: (s) => !!emperor(s, 'julian'),
    text: (s) => `From Constantinople the new emperor's edicts come one after another. The temples are to be opened and their lands given back; the sacrifices are to begin again; every man who took columns or stone from a shrine in the years of Constantine is to return them or pay for new ones; and no Christian may teach Homer and Virgil unless he honours the gods they sing of.${isChristian(s) ? ' Your steward reminds you, quietly, that the colonnade of your peristyle came from a temple of Mercury that Constantine\'s men pulled down.' : ' The smoke rises from altars that have been cold for thirty years.'}`,
    options: [
      { label: 'Pay to restore a temple.', labelFn: (s) => (isChristian(s) ? 'Return the columns.' : 'Pay to restore a temple.'), hint: (s) => `−${templeCost(s).toLocaleString('en-US')} denarii; ${emperor(s, 'julian') ? `${shortName(emperor(s, 'julian')!)} +8` : 'the emperor +8'}${isChristian(s) ? '; the Christians\' regard −6' : '; pietas +8'}`,
        blocked: (s) => (s.player.money < templeCost(s) ? `You need ${templeCost(s).toLocaleString('en-US')} denarii` : null),
        effect: (s) => { s.sflags.julianMan = isChristian(s) ? 'returned' : 'restored'; return fx.join(isChristian(s) ? 'The columns go back on carts, and your peristyle is open to the sky' : 'Masons are at work again on the old temple, with your name to go on the architrave', fx.money(s, -templeCost(s)), op(emperor(s, 'julian'), 8, isChristian(s) ? 'You gave back what was stolen' : 'You restored a temple'), isChristian(s) ? favour(s, -6) : pietas(s, 8)); } },
      { label: 'Sacrifice publicly beside the emperor\'s men.', hint: (s) => `${emperor(s, 'julian') ? `${shortName(emperor(s, 'julian')!)} +5` : 'the emperor +5'}; pietas +3; the Christians' regard −10`,
        blocked: (s) => (isChristian(s) ? 'You are a Christian.' : null),
        effect: (s) => { s.sflags.julianMan = 'sacrificed'; return fx.join('A white bull, gilded horns, and every eye in the Forum on you', op(emperor(s, 'julian'), 5, 'You sacrificed with my men'), pietas(s, 3), favour(s, -10)); } },
      { label: 'Wait and see how long this lasts.', labelFn: (s) => (isChristian(s) ? 'Keep the columns, and trust in God.' : 'Wait and see how long this lasts.'), hint: (s) => (isChristian(s) ? `${Math.round(STONES_RISK * 100)}%: you are reported (−${templeCost(s).toLocaleString('en-US')} denarii in fines, dignitas −3); either way the Christians' regard +5` : 'No cost and no risk (0%)'),
        effect: (s) => {
          if (!isChristian(s)) return 'You keep your incense for your own house, and your opinions to yourself.';
          if (fx.roll(s, STONES_RISK)) return fx.join('An informer names you to the governor; you pay for the columns twice over in fines', fx.money(s, -templeCost(s)), fx.dignitas(s, -3), favour(s, 5));
          return fx.join('No one comes for the columns', favour(s, 5));
        } },
    ],
  },
  julian_dead: {
    id: 'julian_dead', image: '⚔', title: () => 'News from Persia',
    text: (s) => `Julian is dead. He rode out without his breastplate to rally the rearguard on the retreat from Ctesiphon, and a cavalry spear went into his side; he died that night in his tent, talking with philosophers about the soul. The army has hailed a Christian officer of the household guard, Jovian, and he has bought its way home by giving up five provinces beyond the Tigris.${isChristian(s) ? ' In the churches they say he died crying "You have won, Galilean."' : ' The temples stay open for now, but the priests are already packing.'}${s.sflags.julianMan === 'sacrificed' || s.sflags.julianMan === 'restored' ? '\n\nEveryone remembers who stood beside his altars.' : ''}`,
    options: [
      { label: 'Mourn him openly: he was the last emperor of the gods.', hint: (s) => `Pietas +4; dignitas +1${s.sflags.julianMan === 'sacrificed' || s.sflags.julianMan === 'restored' ? '; the Christians\' regard −5' : ''}`,
        blocked: (s) => (isChristian(s) ? 'You are a Christian.' : null),
        effect: (s) => { const tied = s.sflags.julianMan === 'sacrificed' || s.sflags.julianMan === 'restored'; delete s.sflags.julianMan; return fx.join('You hang his portrait in your atrium with a wreath', pietas(s, 4), fx.dignitas(s, 1), tied ? favour(s, -5) : ''); } },
      { label: 'Give thanks in church.', hint: (s) => `The Christians' regard +4${isChristian(s) ? '; standing in the Church +3' : ''}`,
        blocked: (s) => (!isChristian(s) ? 'Only a Christian would.' : null),
        effect: (s) => { delete s.sflags.julianMan; return fx.join('The basilica is packed and the deacons sing the psalm of the fallen tyrant', favour(s, 4), merit(s, 3)); } },
      { label: 'Say nothing, and adjust.', hint: () => 'Stress +2', effect: (s) => { delete s.sflags.julianMan; return fx.join(isChristian(s) ? 'You put the lamp with the chi and rho on it back in the vestibule, where it used to stand' : 'You take the statue of Apollo out of the vestibule, for now', fx.stress(s, 2)); } },
    ],
  },
  adrianople: {
    id: 'adrianople', image: '⚔', title: () => 'Adrianople',
    text: () => `On the ninth of August, outside Adrianople in Thrace, the Goths destroyed the army of the East. Two-thirds of it lies dead on the plain; the emperor Valens was never found (they say he was burned alive in a farmhouse where he had been carried wounded). The Goths are at the walls of Constantinople, and the court writes to every senator: he must find recruits from his estates, or pay their price in gold.`,
    options: [
      { label: 'Pay the gold for recruits.', hint: (s) => `−${recruitGold(s).toLocaleString('en-US')} denarii; the emperor +4`,
        blocked: (s) => (s.player.money < recruitGold(s) ? `You need ${recruitGold(s).toLocaleString('en-US')} denarii` : null),
        effect: (s) => fx.join('Your gold goes east to buy Goths to fight Goths', fx.money(s, -recruitGold(s)), op(reigningPrinceps(s), 4, 'You paid for recruits')) },
      { label: 'Send young men from your estates.', hint: () => 'Clients −4 (their families will not forgive it); the emperor +4',
        effect: (s) => fx.join('The bailiffs choose the sons of your tenants, and their mothers curse your name at the gate', fx.clients(s, -4), op(reigningPrinceps(s), 4, 'You sent recruits')) },
      { label: 'Plead a senator\'s exemption.', hint: () => 'Influence −3; dignitas −1', effect: (s) => fx.join('Your petition is granted, slowly, and remembered', fx.influence(s, -3), fx.dignitas(s, -1)) },
    ],
  },
  altar_symmachus: {
    id: 'altar_symmachus', image: '🗽', title: () => 'The Plea for the Altar',
    valid: (s) => s.player.inRome,
    text: (s) => `The altar of Victory is gone from the Senate house again, and Symmachus, the prefect of the city and the finest Latin stylist alive, has written to the emperor in the Senate's name to ask for it back. One line is already on everyone's lips: "We cannot reach so great a mystery by one road alone." The bishop of Milan, Ambrose, is writing the answer, and the Christian senators are gathering names for a petition of their own.${isChristian(s) ? '' : ' Symmachus asks whether you will put your name to his.'}`,
    options: [
      { label: 'Sign Symmachus\' plea.', hint: () => 'Pietas +5; standing with the optimates +3; the Christians\' regard −8',
        blocked: (s) => (isChristian(s) ? 'You are a Christian.' : null),
        effect: (s) => { s.sflags.altar384 = 'signed'; return fx.join('Your name goes on the roll beneath Symmachus\'. Ambrose answers with a letter of his own, and the altar stays where it is: outside', pietas(s, 5), fx.standing(s, 'optimates', 3), favour(s, -8)); } },
      { label: 'Help Symmachus with the words.', hint: (s) => `Learning check ${Math.round(pleaOdds(s) * 100)}%: a sentence of yours stays in the plea (dignitas +3, pietas +3); either way the Christians\' regard −8`,
        blocked: (s) => (isChristian(s) ? 'You are a Christian.' : null),
        effect: (s) => { s.sflags.altar384 = 'signed'; return fx.roll(s, pleaOdds(s)) ? (s.player.houseHistory.push(`${yearLabel(s.year)}: a sentence of ${shortName(player(s))}'s stood in Symmachus' plea for the Altar of Victory.`), fx.join('Symmachus keeps your sentence, and copies of the plea go round every library in Rome. The altar stays outside, all the same', fx.dignitas(s, 3), pietas(s, 3), favour(s, -8))) : fx.join('He thanks you graciously and writes it all himself', favour(s, -8)); } },
      { label: 'Sign the Christians\' counter-petition.', hint: (s) => `The Christians' regard +6${isChristian(s) ? '; standing in the Church +4' : ''}; standing with the optimates −3`,
        effect: (s) => { s.sflags.altar384 = 'counter'; return fx.join('The bishop of Rome sends your names to Milan, and the emperor refuses Symmachus', favour(s, 6), merit(s, 4), fx.standing(s, 'optimates', -3)); } },
      { label: 'Keep your name off both.', hint: () => 'No cost and no risk (0%)', effect: () => 'You find you have business on your estates until the matter is settled.' },
    ],
  },
  eugenius_rome: {
    id: 'eugenius_rome', image: '🔥', title: () => 'The Last Revival',
    valid: (s) => s.player.inRome,
    text: (s) => `In the West the general Arbogast has made a rhetoric teacher named Eugenius emperor, and Eugenius has given Rome what Theodosius would not: the altar of Victory is back in the Senate house, the temples' funds restored, and the praetorian prefect Nicomachus Flavianus is purifying the city with the old rites, the Floralia, the procession of Isis, the bull's blood of the taurobolium. Theodosius is gathering an army in the East.${isChristian(s) ? ' The churches are quiet. The bishop of Milan has left the city rather than meet the new emperor.' : ' For the first time in your life the gods of your fathers are the gods of the state again.'}`,
    options: [
      { label: 'Join the revival: sacrifice with Flavianus.', hint: () => 'Pietas +8; standing with the optimates +3; if Theodosius wins, you will have to answer for it',
        blocked: (s) => (isChristian(s) ? 'You are a Christian.' : null),
        effect: (s) => { s.sflags.eugenius = 'joined'; return fx.join('You walk in the procession of the Great Mother with the old houses of Rome, and for a summer it feels like the world before Constantine', pietas(s, 8), fx.standing(s, 'optimates', 3)); } },
      { label: 'Go east to Theodosius.', hint: () => '−2,000 denarii for the journey; you are away from Rome until the war is decided, and stand for nothing there; Theodosius will care who came before the battle, and who after',
        blocked: (s) => (player(s).currentOffice || s.player.post || s.player.board ? 'You hold an office in the city, and cannot leave it.' : s.player.money < 2000 ? 'You need 2,000 denarii' : null),
        effect: (s) => { s.sflags.eugenius = 'fled'; s.sflags.fledWho = s.playerId; s.player.candidacy = undefined; s.player.inRome = false; return fx.join('You take ship for Thessalonica with your family and your silver', fx.money(s, -2000)); } },
      { label: 'Keep your head down.', hint: () => 'No cost and no risk (0%)', effect: () => 'You attend what you must and say nothing at dinner.' },
    ],
  },
  frigidus: {
    id: 'frigidus', image: '🌬', title: () => 'The Frigidus',
    valid: (s) => s.sflags.eugenius === 'joined' || s.sflags.eugenius === 'fled',
    text: (s) => `At the Frigidus river, below the Julian Alps, Theodosius has destroyed the army of Eugenius and Arbogast. On the second day a gale came down the valley and blew the western arrows back into their faces; the Christians call it the hand of God. Eugenius was beheaded at the emperor's feet; Arbogast and Nicomachus Flavianus fell on their swords. ${s.sflags.eugenius === 'joined' ? 'Theodosius has promised pardon to the senators who followed them, at the bishop of Milan\'s plea, but he wants back every salary Eugenius paid, and he wants to see who comes to church.' : 'In the emperor\'s camp men remember the senators who came east before the battle.'}`,
    options: [
      { label: 'Repay what is asked, and go to church at Easter.', hint: (s) => `−${repayCost(s).toLocaleString('en-US')} denarii; the Christians' regard +5`,
        blocked: (s) => (s.sflags.eugenius !== 'joined' ? 'You did not follow Eugenius.' : s.player.money < repayCost(s) ? `You need ${repayCost(s).toLocaleString('en-US')} denarii` : null),
        hidden: (s) => s.sflags.eugenius !== 'joined',
        effect: (s) => { delete s.sflags.eugenius; return fx.join('You stand at the back of the basilica among the other pardoned men, and are counted', fx.money(s, -repayCost(s)), favour(s, 5)); } },
      { label: 'Retire to your estates and stay there.', hint: () => 'Influence −5; stress −5',
        blocked: (s) => (s.sflags.eugenius !== 'joined' ? 'You did not follow Eugenius.' : null),
        hidden: (s) => s.sflags.eugenius !== 'joined',
        effect: (s) => { delete s.sflags.eugenius; return fx.join('You leave Rome to the Christians and write letters about farming', fx.influence(s, -5), fx.stress(s, -5)); } },
      { label: 'Come home with the victors.', hint: () => 'Dignitas +3; influence +3; the emperor +6',
        blocked: (s) => (s.sflags.eugenius !== 'fled' ? 'You stayed in Rome.' : null),
        hidden: (s) => s.sflags.eugenius !== 'fled',
        effect: (s) => { delete s.sflags.eugenius; if (s.sflags.fledWho === s.playerId && !player(s).exiled) s.player.inRome = true; delete s.sflags.fledWho; return fx.join('You ride into Rome in the emperor\'s train', fx.dignitas(s, 3), fx.influence(s, 3), op(reigningPrinceps(s), 6, 'You came to me before the battle')); } },
    ],
  },
};
Object.assign(EVENTS, EV);
