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
import { addOpinion, log, player, shortName } from './util';
import { reigningPrinceps } from './court';
import { isChristian } from './religionState';
import { pietas } from './religion';
import { favour, merit } from './faith';

/** what a house in the new city costs a senator who keeps his house in Rome */
export const NOVA_HOUSE = 5000;
/** what restoring a temple's columns costs: 4% of your money, at least 2,000 */
export const templeCost = (s: GameState) => Math.max(2000, Math.round(Math.max(0, s.player.money) * 0.04 / 100) * 100);
/** the chance an oration for the old altar moves the emperor to courtesy, not anger */
export const altarOdds = (s: GameState) => fx.checkChance(s, 'oratory', 12);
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
  if (!ok(s)) return;
  const pc = player(s);
  if (s.year === 330 && s.month >= 4 && !s.flags.novaRoma && pc.senator && emperor(s, 'constantine')) {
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
  if (s.year === 363 && s.month >= 7 && !s.flags.julianDead && s.flags.julianTemples) {
    s.flags.julianDead = 1;
    s.pending.push({ eventId: 'julian_dead', ctx: {} });
  }
}

const EV: Record<string, EventDef> = {
  nova_roma: {
    id: 'nova_roma', image: '🏛', title: () => 'New Rome',
    valid: (s) => !!emperor(s, 'constantine'),
    text: (s) => `On the eleventh of May the emperor dedicated his city on the Bosporus: walls four miles out from the old Byzantium, a Senate house, a hippodrome, and statues stripped from every temple in the East. He wants senators in it. Those who come are given a house and a daily ration of bread from the Egyptian fleet, and the emperor's ear. Those who stay behind keep the Senate of Romulus, half empty.${isChristian(s) ? ' The new city has no temples of the old gods, only churches.' : ' The new city has no temples of the old gods at all.'}`,
    options: [
      { label: 'Go: take the house and the bread, and sit in the new Senate.', hint: (s) => `Influence +6; ${emperor(s, 'constantine') ? `${shortName(emperor(s, 'constantine')!)} +10` : 'the emperor +10'}; standing with the optimates −4 (the old families call it desertion)`,
        effect: (s) => { s.sflags.novaRoma = 'went'; return fx.join('You sail for the Bosporus with your household and your bronzes', fx.influence(s, 6), op(emperor(s, 'constantine'), 10, 'You came to my city'), fx.standing(s, 'optimates', -4)); } },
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
    id: 'julian_temples', image: '🔥', title: () => 'The temples reopen',
    valid: (s) => !!emperor(s, 'julian'),
    text: (s) => `From Antioch the new emperor's edicts come one after another. The temples are to be opened and their lands given back; the sacrifices are to begin again; every man who took columns or stone from a shrine in the years of Constantine is to return them or pay for new ones; and no Christian may teach Homer and Virgil unless he honours the gods they sing of.${isChristian(s) ? ' Your steward reminds you, quietly, that the colonnade of your peristyle came from a temple of Mercury that Constantine\'s men pulled down.' : ' The smoke rises from altars that have been cold for thirty years.'}`,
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
    text: (s) => `Julian is dead. He rode out without his breastplate to rally the rearguard on the retreat from Ctesiphon, and a cavalry spear went into his side; he died that night in his tent, talking with philosophers about the soul. The army has chosen an officer named Jovian, a Christian, who has bought peace by giving up five provinces beyond the Tigris.${isChristian(s) ? ' In the churches they say he died crying "You have won, Galilean."' : ' The temples stay open for now, but the priests are already packing.'}${s.sflags.julianMan === 'sacrificed' || s.sflags.julianMan === 'restored' ? '\n\nEveryone remembers who stood beside his altars.' : ''}`,
    options: [
      { label: 'Mourn him openly: he was the last emperor of the gods.', hint: (s) => `Pietas +4; dignitas +1${s.sflags.julianMan === 'sacrificed' || s.sflags.julianMan === 'restored' ? '; the Christians\' regard −5' : ''}`,
        blocked: (s) => (isChristian(s) ? 'You are a Christian.' : null),
        effect: (s) => { const tied = s.sflags.julianMan === 'sacrificed' || s.sflags.julianMan === 'restored'; delete s.sflags.julianMan; log(s, 'Julian, the last pagan emperor, dies in Persia.', 'politics'); return fx.join('You hang his portrait in your atrium with a wreath', pietas(s, 4), fx.dignitas(s, 1), tied ? favour(s, -5) : ''); } },
      { label: 'Give thanks in church.', hint: (s) => `The Christians' regard +4${isChristian(s) ? '; standing in the Church +3' : ''}`,
        blocked: (s) => (!isChristian(s) ? 'Only a Christian would.' : null),
        effect: (s) => { delete s.sflags.julianMan; log(s, 'Julian, the last pagan emperor, dies in Persia.', 'politics'); return fx.join('The basilica is packed and the deacons sing the psalm of the fallen tyrant', favour(s, 4), merit(s, 3)); } },
      { label: 'Say nothing, and adjust.', hint: () => 'Stress +2', effect: (s) => { delete s.sflags.julianMan; log(s, 'Julian, the last pagan emperor, dies in Persia.', 'politics'); return fx.join('You take the statue of Apollo out of the vestibule, for now', fx.stress(s, 2)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
