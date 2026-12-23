// Amicus Caesaris. Under the Principate the emperor's favour is not a meter but a life lived at his door: the morning
// salutation on the Palatine, a dinner where one wrong word is remembered, an informer who reads treason into a joke,
// and at the end, perhaps, the letter that renounces your friendship (renuntiatio amicitiae). Men answered that letter
// by pleading, by vanishing to their villas, or by opening their veins before the verdict so that the estate passed
// whole to their sons. A dead man's goods could not be confiscated.
import { neededByHistory } from './historyLock';
import { caesarInRome } from './presence';
import type { GameState, Person } from './types';
import { enemyOf } from './rivalState';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, age, player, shortName } from './util';
import { currentHeir, playerDies } from './family';
import { exileNpc, exilePlayer } from './courts';
import { hasSecretary, sec } from './secretary';
import { reigningPrinceps } from './court';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const caesar = (s: GameState): Person | undefined => (s.era === 'principate' && s.princepsId !== s.playerId ? reigningPrinceps(s) : undefined);
export const isAmicus = (s: GameState): boolean => { const pr = caesar(s); return !!pr && !!s.flags.amicus && s.sflags.amicusOf === pr.id; };
const since = (s: GameState, k: string) => s.stats.monthsPlayed - (s.flags[k] ?? -999);
const mark = (s: GameState, k: string) => { s.flags[k] = s.stats.monthsPlayed; };
const op = (s: GameState, d: number): string => { const p = caesar(s); if (!p) return ''; addOpinion(p, d); return `Caesar's opinion ${d >= 0 ? '+' : '−'}${Math.abs(d)}, now ${p.opinion}.`; };
const drop = (s: GameState) => { delete s.flags.amicus; delete s.sflags.amicusOf; };

/** Who might inform against you: a senator outside your house who dislikes you. */
function delatorOf(s: GameState): Person | undefined {
  return enemyOf(s, (p) => p.id !== s.princepsId && !neededByHistory(s, p));
}
/** You kept silent through the honours of this Caesar (adulatio.ts): silence under one emperor is nothing to the next. */
export const silentThroughHonours = (s: GameState): boolean => s.sflags.adulatioSilentBy === s.playerId && !!caesar(s) && s.sflags.adulatioSilentUnder === caesar(s)!.id;
/** Each month: the chance an informer names you. Worse as Caesar cools, never zero. */
/** Informers watch a friend who has cooled; a man who walked out of the Curia rather than vote a death (maiestas.ts) is watched half as much again. */
// informers watch the man who walked out of a treason vote (maiestas.ts) and the man who kept silent through this Caesar's honours (silentThroughHonours)
/** How busy the informers are under this Caesar (1 = an ordinary reign): Tiberius once Sejanus rose (Tacitus, Annals 4.30),
 * Gaius, Nero from the treason trials of AD 62 (Annals 14.48), Domitian after Saturninus' revolt in 89, Commodus, Caracalla,
 * and Constantius II's agents (Ammianus 14.5); quiet under Titus, who had informers flogged in the arena (Suetonius,
 * Titus 8), Nerva, Trajan, who put them on ships and let the sea have them (Pliny, Panegyricus 34-35), and Antoninus,
 * under whom no senator was put to death. */
/** the morning salutation's openings, taken in turn */
const SALUT_OPENINGS = 4;
export function informerAge(s: GameState): number {
  const c = caesar(s);
  const key = c?.hist ?? (c?.praenomen === 'Nero' && c?.nomen === 'Claudius' ? 'nero_f' : '');
  switch (key) {
    case 'tiberius_c': return s.year >= 23 ? 1.6 : 1;
    case 'caligula': case 'commodus': case 'caracalla': return 1.5;
    case 'nero_f': return s.year >= 62 ? 1.5 : 0.7;
    case 'domitian': return s.year >= 89 ? 1.8 : 1.1;
    case 'constantius_ii': return 1.5;
    case 'claudius_e': case 'severus': case 'maximinus': case 'valentinian': return 1.3;
    case 'vespasian': return 0.7;
    case 'titus': case 'trajan_f': return 0.3;
    case 'nerva': case 'antoninus': case 'pertinax': return 0.4;
    case 'marcus': case 'severus_a': case 'gratian': case 'johannes': return 0.5;
    case 'julian': return 0.6;
    default: return 1;
  }
}
/** You walked out of the Curia rather than vote a death under this Caesar (maiestas.ts): the next one did not see it. */
export const walkedOutOnCaesar = (s: GameState): boolean => s.sflags.maiestasWalkoutBy === s.playerId && !!caesar(s) && s.sflags.maiestasWalkoutOn === caesar(s)!.id;
export const delatorChance = (s: GameState): number => { const age = informerAge(s); return clamp(((40 - (caesar(s)?.opinion ?? 0)) / 1500) * age * (walkedOutOnCaesar(s) ? 1.5 : 1) * (silentThroughHonours(s) ? 1.25 : 1), 0.005 * Math.min(1, age), 0.05 * Math.max(1, age)); };
export const pleaChance = (s: GameState): number => clamp(0.25 + (caesar(s)?.opinion ?? 0) / 200 + fx.checkChance(s, 'oratory', 10) * 0.3, 0.1, 0.75);
export const appealChance = (s: GameState): number => clamp(0.2 + (caesar(s)?.opinion ?? 0) / 100, 0.1, 0.9);
const tip = (s: GameState) => Math.round(bribe(s) / 5 / 100) * 100;
const bribe = (s: GameState) => Math.max(10_000, Math.round(Math.max(0, s.player.money) * 0.05));
export const FORGOTTEN = 0.75;
/** Condemned for maiestas: exile, and the treasury takes three quarters of what you own (exile's fine included). */
function condemned(s: GameState): string {
  const ex = exilePlayer(s, 10);
  const more = Math.round(Math.max(0, s.player.money) * 0.6);
  s.player.money -= more;
  return fx.join(ex, more > 0 ? `The treasury confiscates a further ${more.toLocaleString()} denarii, and a quarter of it goes to the informer.` : 'There is nothing left for the treasury to confiscate, and nothing for the informer.');
}
const courtGift = (s: GameState) => Math.max(20_000, Math.round(Math.max(0, s.player.money) * 0.05));

export function amicusMonthly(s: GameState): void {
  const pc = player(s);
  if (s.princepsId === s.playerId && s.flags.amicus) drop(s); // you are Caesar now: you have no Caesar to befriend
  const pr = caesar(s);
  if (s.gameOver || !pr || pc.exiled || s.pending.some((e) => e.eventId.startsWith('ac_'))) return;
  // the old Caesar is dead: his friends are the first men the new one watches
  if (s.flags.amicus && s.sflags.amicusOf !== pr.id) {
    if (s.sflags.acReign !== pr.id) { s.sflags.acReign = pr.id; s.pending.push({ eventId: 'ac_new_reign', ctx: { pid: pr.id } }); }
    else drop(s);
    return;
  }
  if (!isAmicus(s)) return;
  if (pr.opinion < -10) { s.pending.push({ eventId: 'ac_renuntiatio', ctx: { pid: pr.id } }); return; }
  if (since(s, 'acDelatorAt') >= 24 && !s.pending.length && chance(s, delatorChance(s))) {
    const d = delatorOf(s);
    if (d) { mark(s, 'acDelatorAt'); s.pending.push({ eventId: 'ac_delator', ctx: { pid: pr.id, did: d.id } }); return; }
  }
  if (!s.player.inRome || s.pending.length || !caesarInRome(s, pr)) return;
  if (since(s, 'acSalutAt') >= 12 && chance(s, 0.06)) { mark(s, 'acSalutAt'); const v = ((s.flags.acSalutV ?? -1) + 1) % SALUT_OPENINGS; s.flags.acSalutV = v; s.pending.push({ eventId: 'ac_salutatio', ctx: { pid: pr.id, v } }); return; }
  if (since(s, 'acTestAt') >= 18 && chance(s, 0.04)) { mark(s, 'acTestAt'); s.pending.push({ eventId: 'ac_test', ctx: { pid: pr.id, kind: pick(s, ['poem', 'condemned', 'omen']) } }); }
}

const prName = (s: GameState, c: Record<string, unknown>) => { const p = s.people[String(c.pid)]; return p ? shortName(p) : 'Caesar'; };
const stillCaesar = (s: GameState, c: Record<string, unknown>) => caesar(s)?.id === String(c.pid);
const TEST: Record<string, string> = {
  poem: 'After the dessert he reads you his own verses: an epic on the Trojan War, in a great many books. The couches fall silent. When he finishes he turns to you. "Well? You have an ear, they tell me."',
  condemned: 'Over the wine he mentions, lightly, a senator the court condemned last month. "Some say I was too harsh. You knew him. Was I?" Every guest finds his cup very interesting.',
  omen: 'A slave drops a silver dish; it rings like a bell. "An omen," says Caesar, smiling at you. "They say it means a friend at this table wishes me dead. Which of you?"',
};

const EV: Record<string, EventDef> = {
  ac_salutatio: {
    id: 'ac_salutatio', image: '🌅', title: () => 'The Morning Salutation',
    // the mornings take turns, so a long life at court does not hear the same words every year
    text: (s, c) => [
      `Before dawn the friends of ${prName(s, c)} climb the Palatine in their best togas. The first rank is let in to greet him by name; the second waits in the hall; the third is told to come back tomorrow. A freedman with a list decides who stands where.`,
      `The doors of the Palace open at first light, and the hall fills with senators who have been awake since long before dawn. ${prName(s, c)} greets the consuls with a kiss and the rest with a nod; the freedman of the admissions reads out the names, and the order of the names is the news of the day.`,
      `Another morning at the Palace. The guard at the door knows your face now, or pretends not to; in the hall a man who was consul last year waits behind a prefect of equestrian birth, and nobody says a word about it. ${prName(s, c)} is said to be in a good temper today.`,
      `The salutation again, in the grey light: litters jammed in the lane below the Palace, clients keeping their masters' places in the line, and at the inner door the freedman with the list, grown rich on knowing who matters. ${prName(s, c)} will see only the first rank today.`,
    ][Number(c.v ?? 0) % SALUT_OPENINGS],
    valid: stillCaesar,
    options: [
      { label: 'Climb the hill and wait your turn.', hint: () => "Caesar's opinion +4; stress +2", effect: (s) => fx.join(op(s, 4), fx.stress(s, 2)) },
      { label: 'Tip the freedman with the list.', hint: (s) => `−${tip(s).toLocaleString()} denarii; Caesar's opinion +8, dignitas −2`, blocked: (s) => (s.player.money < tip(s) ? 'Not enough money' : null),
        effect: (s) => fx.join(fx.money(s, -tip(s)), 'You are greeted by name, first after the consuls.', op(s, 8), fx.dignitas(s, -2)) },
      { label: 'Send your heir in your place.', hint: () => "Caesar's opinion −2; your heir is seen at court (his dignitas +5)",
        blocked: (s) => { const h = currentHeir(s); return h && h.id !== s.playerId && age(s, h) >= 16 ? null : 'You have no grown heir to send'; },
        effect: (s) => { const h = currentHeir(s)!; h.dignitas += 5; return fx.join(`${shortName(h)} stands where you would have stood. His dignitas +5.`, op(s, -2)); } },
      { label: 'Stay in bed.', hint: () => "Caesar's opinion −6", effect: (s) => fx.join('The freedman with the list notes the empty place.', op(s, -6)) },
    ],
  },
  ac_test: {
    id: 'ac_test', image: '🍷', title: () => 'A Question at Dinner',
    text: (_s, c) => TEST[String(c.kind)] ?? TEST.poem,
    valid: stillCaesar,
    options: [
      { label: 'Praise him without reserve.', hint: () => "Caesar's opinion +5; dignitas −3; the optimates −3",
        effect: (s) => fx.join('The other guests let out their breath.', op(s, 5), fx.dignitas(s, -3), fx.standing(s, 'optimates', -3)) },
      { label: 'Answer honestly, and wittily.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 11))}: Caesar's opinion +10 and dignitas +4, or opinion −15`,
        effect: (s) => fx.roll(s, fx.checkChance(s, 'oratory', 11))
          ? fx.join('He laughs aloud and repeats your line to the table. Tomorrow all Rome will.', op(s, 10), fx.dignitas(s, 4))
          : fx.join('Nobody laughs. Caesar says nothing at all for the rest of the meal.', op(s, -15)) },
      { label: 'Turn it aside with a story about your farm.', hint: () => "Caesar's opinion −2", effect: (s) => fx.join('He lets it go. He does not forget that you did.', op(s, -2)) },
    ],
  },
  ac_delator: {
    id: 'ac_delator', image: '👁', title: () => 'An Informer Names You',
    text: (s, c) => {
      const d = s.people[String(c.did)];
      return `${d ? shortName(d) : 'A senator'} rises in the Senate to lay a charge of treason (maiestas) against you. A slave has sworn you consulted an astrologer about the death of ${prName(s, c)}. It is a lie, or near enough. Under the law of treason a lie is enough. If you are condemned, your goods go to the treasury and a quarter to the informer.`;
    },
    valid: (s, c) => stillCaesar(s, c) && !!s.people[String(c.did)]?.alive,
    options: [
      { label: 'Answer him in the Senate.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 10))}: dignitas +8 and he is disgraced (his dignitas −40%, popularity −15, his opinion −20, his house −10), or Caesar's opinion −20 and dignitas −10`,
        effect: (s, c) => {
          const d = s.people[String(c.did)];
          if (fx.roll(s, fx.checkChance(s, 'oratory', 10))) {
            d.dignitas = Math.round(d.dignitas * 0.6); addOpinion(d, -20, 'you shamed him in the Senate'); addRelation(s, d.familyId, -10);
            return fx.join(`You take the slave's story apart before the Fathers. ${shortName(d)} sits alone on his bench afterwards.`, fx.dignitas(s, 8), `His opinion −20; the ${s.families[d.familyId].nomen} −10.`);
          }
          return fx.join('The vote is put off. That is worse than an acquittal: the charge hangs over you, and over Caesar\'s table.', op(s, -20), fx.dignitas(s, -10));
        } },
      { label: 'Appeal to Caesar as his friend.', hint: (s) => `${pct(appealChance(s))}: the informer is exiled and Caesar's opinion +3; otherwise Caesar's opinion −15`,
        effect: (s, c) => {
          const d = s.people[String(c.did)];
          if (chance(s, appealChance(s))) { exileNpc(s, d, 10); addRelation(s, d.familyId, -15); return fx.join(`Caesar has the slave questioned. By evening ${shortName(d)} is on his way to an island.`, op(s, 3)); }
          return fx.join('"The courts must take their course," he says, and does not meet your eye.', op(s, -15));
        } },
      { label: 'Buy the informer off.', hint: (s) => `−${bribe(s).toLocaleString()} denarii; Caesar's opinion −3 (he hears of it)`, blocked: (s) => (s.player.money < bribe(s) ? 'Not enough money' : null),
        effect: (s, c) => { const d = s.people[String(c.did)]; addOpinion(d, 10, 'you paid him'); return fx.join(fx.money(s, -bribe(s)), `${shortName(d)} finds the slave was mistaken.`, op(s, -3)); } },
    ],
  },
  ac_renuntiatio: {
    id: 'ac_renuntiatio', image: '📜', title: () => 'Renuntiatio Amicitiae',
    text: (s, c) => `A letter comes from the Palatine, in ${prName(s, c)}'s own hand. He renounces your friendship. You are forbidden his house and his provinces.\n\nEveryone in Rome knows what follows such a letter: an informer, a trial before the Senate, and the confiscation of most of what you own. Some men plead. Some vanish to their villas and hope to be forgotten. Some open their veins in a warm bath before the verdict, because a dead man's will stands and his son keeps the estate.`,
    valid: (s, c) => stillCaesar(s, c) && isAmicus(s),
    options: [
      { label: 'Go to his door and plead.', hint: (s) => `${pct(pleaChance(s))}: forgiven (Caesar's opinion at least 5), but humbled (dignitas −10); otherwise condemned: exile for 10 years (dignitas −40%, popularity −15), and the treasury takes three quarters of your estate`,
        effect: (s, c) => {
          const pr = s.people[String(c.pid)];
          if (chance(s, pleaChance(s))) { pr.opinion = Math.max(pr.opinion, 5); return fx.join(`You wait three days at the door. On the fourth he lets you in, and weeps, and calls you his friend again. Caesar's opinion is now ${pr.opinion}.`, fx.dignitas(s, -10)); }
          drop(s); return condemned(s);
        } },
      { label: 'Withdraw to your villa and be forgotten.', hint: (s) => `You are no longer his friend; ${pct(FORGOTTEN)} he lets you be (influence −${Math.round(s.player.influence / 2)}, dignitas −15, stress −5); otherwise an informer finds you anyway: condemned (exile for 10 years, dignitas −40%, popularity −15, and the treasury takes three quarters of your estate)`,
        effect: (s, c) => {
          const pr = s.people[String(c.pid)]; drop(s);
          if (!chance(s, FORGOTTEN)) return fx.join('You leave Rome by night. It is not far enough: within the month an informer lays the charge.', condemned(s));
          pr.opinion = Math.max(pr.opinion, -5);
          return fx.join('You leave Rome by night and write to no one.', fx.influence(s, -Math.round(s.player.influence / 2)), fx.dignitas(s, -15), fx.stress(s, -5));
        } },
      { label: 'Open your veins before the verdict.', hint: (s) => (currentHeir(s) ? 'You die; the estate passes whole to your heir, and Rome remembers how you died (house prestige +10)' : 'You die, with no heir to keep the estate'),
        effect: (s) => {
          drop(s);
          s.families[s.playerFamilyId].prestige += 10;
          s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} died by his own hand when Caesar renounced his friendship, and saved his house.`);
          playerDies(s, `by his own hand, in a warm bath, ${hasSecretary(s) ? `dictating to ${sec(s)} to the end` : 'talking with his friends to the end'}`);
          return 'He speaks of the soul with his friends while the water clouds. The will stands. (House prestige +10)';
        } },
    ],
  },
  ac_new_reign: {
    id: 'ac_new_reign', image: '👑', title: (s, c) => `${prName(s, c)} Counts His Friends`,
    text: (s, c) => `The Caesar whose friend you were is dead. ${prName(s, c)} now holds the Palatine, and the friends of the last reign are the first men he watches. Some will be kept; some will be quietly let go; one or two will be made examples.`,
    valid: stillCaesar,
    options: [
      { label: 'Retire from court gracefully.', hint: () => "You are no longer a friend of Caesar; his opinion +5", effect: (s) => { drop(s); return fx.join('You thank the gods for the old reign and keep to your gardens.', op(s, 5)); } },
      { label: 'Court the new man with a gift.', hint: (s) => `−${courtGift(s).toLocaleString()} denarii; ${pct(appealChance(s) + 0.15 > 0.9 ? 0.9 : appealChance(s) + 0.15)} he takes you among his friends (his opinion +5); otherwise his opinion −5`,
        blocked: (s) => (s.player.money < courtGift(s) ? 'Not enough money' : null),
        effect: (s, c) => {
          const p = Math.min(0.9, appealChance(s) + 0.15);
          const money = fx.money(s, -courtGift(s));
          if (chance(s, p)) { s.flags.amicus = 1; s.sflags.amicusOf = String(c.pid); return fx.join(money, 'Your name is read out among the friends of the new reign.', op(s, 5)); }
          drop(s); return fx.join(money, 'The gift is accepted. The invitation does not come.', op(s, -5));
        } },
      { label: 'Stand on the old friendship.', hint: () => "Dignitas +5; his opinion −10; you are no longer a friend of Caesar", effect: (s) => { drop(s); return fx.join('You will not crawl to a new master.', fx.dignitas(s, 5), op(s, -10)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
