// The foster-brother (collactaneus): the nurse's son, a slave of the house, who shared your milk and your games.
// Freed at your coming of age he became, as such men often did, the most trusted of your freedmen (the law itself
// counted a foster-brother a just cause to free a slave early: Gaius, Institutes 1.39); and when you were ruined he
// could be the one man who brought you his savings unasked.
// His life then runs beside yours. He marries a freedwoman and wants his patron to seal the marriage tablets as a
// witness (signatae tabulae, Juvenal 2.119). His son is born free and puts off the leather amulet of a poor man's boy
// (Juvenal 5.164-165); a freedman of Venusia took such a son to Rome to be schooled like a knight's (Horace, Satires
// 1.6.71-88), and the son bought a clerk's place at the Treasury (Suetonius, Life of Horace). When the foster-brother
// dies, the tomb he built in his lifetime names you: freedmen's epitaphs made room for the patron, and some read
// "conlactaneo et patrono", to his foster-brother and patron. A patron's rights over his freedmen passed to his heirs
// (Digest 38.2), so an old foster-brother comes to the son of the house; Cato told a farmer to sell an old slave as he
// sold a worn-out ox (On Agriculture 2.7).
import { imperialNames } from './factionNames';
import { hasAtrium } from './house';
import type { GameState, Servant } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import * as fx from './effects';
import { age, fullName, player } from './util';
import { TOGA_AGE, isWard } from './childState';
import { ROLES, household, servant } from './householdState';

const NAMES = ['Eutychus', 'Hilarus', 'Felix', 'Phileros', 'Anteros', 'Primus', 'Zosimus', 'Faustus'];
const WIVES = ['Fortunata', 'Prima', 'Helpis', 'Tyche', 'Euhodia', 'Daphne', 'Musa', 'Successa'];
const SONS = ['Rufus', 'Celer', 'Severus', 'Proculus', 'Fuscus', 'Secundus', 'Gemellus', 'Verus'];
export const LOAN = 3000;
export const SALE = 800;
export const TAX = Math.round(ROLES.scriba.price * 0.05);
export const DOWRY = 1000;
export const WED_GIFT = 200;
export const SCHOOL = 2000;
export const PLACE = 3000;
export const WORD = 5;
export const READING = 300;
/** The chance that a senator learns how you knew what he owes the Treasury. */
export const LEAK = 0.2;
export const TOMB = 1500;
export const PYRE = 200;
export const OLD_SALE = 300;
const GAP = 36; // months between the scenes of his life
export const foster = (s: GameState): Servant | undefined => household(s).find((x) => x.id === s.sflags.foster);
const name = (s: GameState) => s.sflags.fosterName ?? 'the boy';
const short = (x: Servant) => x.name.split(' ').pop() ?? x.name;
const byId = (s: GameState, c: Record<string, unknown>) => household(s).find((x) => x.id === String(c.id));
/** His age: he was born the month you were (or your father was), and came to the desk at the coming of age. */
export const fosterAge = (s: GameState, x: Servant) => TOGA_AGE + Math.floor((s.stats.monthsPlayed - x.since) / 12);
/** The monthly chance that he dies, once he has served 25 years: a point in a thousand for every year past forty. */
export const deathOdds = (s: GameState, x: Servant) => clamp(0.003 + (fosterAge(s, x) - 40) * 0.001, 0.003, 0.04);
/** Whose foster-brother he was: the master who freed or kept him at the coming of age. */
const patronId = (s: GameState, x: Servant) => s.sflags[`fosterOf_${x.id}`] ?? s.playerId;
const isInherited = (s: GameState, x: Servant) => patronId(s, x) !== s.playerId;
const patronOf = (s: GameState, x: Servant) => { const p = s.people[patronId(s, x)]; return p ? fullName(p) : 'his old master'; };
/** The old master as the heir knows him: "your father" when he was. */
const fathers = (s: GameState, x: Servant) => player(s).fatherId === patronId(s, x);
const patronLabel = (s: GameState, x: Servant) => (fathers(s, x) ? `your father, ${patronOf(s, x)}` : patronOf(s, x));
/** A foster-brother this master inherited: the old man who shared a nurse with a father (or grandfather) of the house. */
const inheritedFosters = (s: GameState) => household(s).filter((x) => x.id.startsWith('foster_') && x.id !== s.sflags.foster);
const met = (s: GameState, x: Servant) => s.sflags[`fosterHeir_${x.id}`] === s.playerId;
const noble = (s: GameState) => (imperialNames(s) ? 'Traditionalists' : 'Optimates');
const pct = (x: number) => `${Math.round(x * 100)}%`;
const loyal = (x: Servant | undefined, d: number) => { if (!x) return ''; x.loyalty = clamp(x.loyalty + d, 0, 100); return `${short(x)}'s loyalty ${d > 0 ? '+' : '−'}${Math.abs(d)}`; };
const sonName = (s: GameState) => s.sflags.fosterSonName ?? 'the boy';
const sonShort = (s: GameState) => sonName(s).split(' ').pop() ?? 'the boy';
const wife = (s: GameState) => s.sflags.fosterWife ?? 'his wife';

/** The flags of one foster-brother's adult life. They belong to the man in sflags.foster, and start afresh when that
 *  changes (a new heir's own foster-brother, or the father's taken on by his son). */
const THREAD = ['fosterWed', 'fosterWedAt', 'fosterSon', 'fosterSonAt', 'fosterRose', 'fosterDead'];
function ownThread(s: GameState): void {
  if (s.sflags.fosterLife === s.sflags.foster) return;
  for (const k of THREAD) delete s.flags[k];
  delete s.sflags.fosterWife; delete s.sflags.fosterSonName;
  if (s.sflags.foster) s.sflags.fosterLife = s.sflags.foster; else delete s.sflags.fosterLife;
}

export function collactaneusMonthly(s: GameState): void {
  const pc = player(s); const a = age(s, pc);
  if (s.gameOver || s.pending.length || pc.exiled) return;
  if (!s.flags.fosterMet && a >= 5 && a <= 9 && !['plebs', 'libertus'].includes(s.sflags.background) && hasAtrium(s) && chance(s, 0.04)) {
    s.flags.fosterMet = 1; s.sflags.fosterName = pick(s, NAMES);
    s.pending.push({ eventId: 'foster_brother', ctx: {} });
    return;
  }
  if (s.flags.fosterMet === 2 && a >= TOGA_AGE && !isWard(s) && !s.flags.fosterFreed) {
    s.flags.fosterFreed = 1;
    s.pending.push({ eventId: 'foster_freedom', ctx: {} });
    return;
  }
  const f = foster(s);
  if (f?.freed && !s.flags.fosterLent && a >= 25 && s.player.money < 0 && chance(s, 0.08)) {
    s.flags.fosterLent = 1;
    s.pending.push({ eventId: 'foster_savings', ctx: {} });
    return;
  }
  ownThread(s);
  const t = s.stats.monthsPlayed;
  if (a < TOGA_AGE || !s.player.inRome || t - (s.flags.fosterAt ?? -1e9) < GAP) return;
  const push = (eventId: string, ctx: Record<string, string | number> = {}) => { s.flags.fosterAt = t; s.pending.push({ eventId, ctx }); };
  // (1) he marries, and wants you at the sealing of the tablets
  if (f && !s.flags.fosterWed && fosterAge(s, f) >= 20 && fosterAge(s, f) <= 40 && chance(s, 0.025)) {
    s.sflags.fosterWife = pick(s, WIVES);
    return push('foster_wedding');
  }
  // (2) his son, born free, comes of age and needs a patron (his father may be dead by then)
  const wed = s.flags.fosterWed;
  if ((wed === 1 || wed === 2) && !s.flags.fosterSon && t - (s.flags.fosterWedAt ?? t) >= 17 * 12 && (f || s.flags.fosterDead) && chance(s, 0.02)) {
    const words = f && f.name.split(' ').length >= 3 ? f.name.split(' ') : [pc.praenomen, pc.nomen]; // a freedman bears his patron's names
    s.sflags.fosterSonName = `${words[0]} ${words[1] ?? pc.nomen} ${pick(s, SONS)}`;
    return push('foster_son');
  }
  // (2b) what the son made of the start you gave him
  const son = s.flags.fosterSon ?? 0;
  if (son >= 2 && !s.flags.fosterRose && t - (s.flags.fosterSonAt ?? t) >= 6 * 12 && chance(s, 0.02)) return push('foster_son_rise');
  // (3) his death, after a long life at your side
  if (f && (fosterAge(s, f) - TOGA_AGE >= 25 || a >= 60) && chance(s, deathOdds(s, f))) return push('foster_death', { id: f.id });
  // (4) a father's foster-brother comes to the heir; and in time he dies too
  for (const x of inheritedFosters(s)) {
    if (!met(s, x)) {
      if (!chance(s, 0.05)) return;
      s.sflags[`fosterHeir_${x.id}`] = s.playerId;
      s.sflags[`fosterOf_${x.id}`] ??= pc.fatherId ?? '?'; // an old save never recorded whose he was
      return push('foster_heir', { id: x.id });
    }
    if (fosterAge(s, x) - TOGA_AGE >= 25 && chance(s, deathOdds(s, x))) return push('foster_death', { id: x.id });
  }
}

/** He takes the secretary's desk: a weaker secretary is sold on to make room, and the household stays within its 8. */
const join = (s: GameState, freed: boolean, skill: number) => {
  const pc = s.people[s.playerId];
  const x: Servant = { id: `foster_${s.stats.monthsPlayed}`, name: freed ? `${pc.praenomen} ${pc.nomen} ${name(s)}` : name(s), role: 'scriba', skill, loyalty: freed ? 95 : 70, freed, since: s.stats.monthsPlayed };
  let rest = household(s).filter((y) => !(y.role === 'scriba' && y.skill <= skill));
  if (rest.length >= 8) rest = rest.slice(rest.length - 7);
  s.player.household = [...rest, x]; s.sflags.foster = x.id; s.sflags[`fosterOf_${x.id}`] = s.playerId;
};

/** Freed by the master he serves now: he takes that man's names, as every freedman did. */
const manumit = (s: GameState, x: Servant) => { const pc = player(s); x.freed = true; x.name = `${pc.praenomen} ${pc.nomen} ${short(x)}`; x.loyalty = 95; s.sflags[`fosterManu_${x.id}`] = s.playerId; };
/** The heir keeps his father's foster-brother: if he has none of his own, the old man's life becomes his thread. */
const adopt = (s: GameState, x: Servant) => { if (!foster(s)) { s.sflags.foster = x.id; s.sflags.fosterName = short(x); } };
const wed = (s: GameState, how: number) => { s.flags.fosterWed = how; s.flags.fosterWedAt = s.stats.monthsPlayed; };
const freedNow = (s: GameState) => !!foster(s)?.freed;
const notFree = (s: GameState) => (freedNow(s) ? null : 'He is still your slave: a slave cannot marry');
const fatherAlive = (s: GameState) => !!foster(s) && !s.flags.fosterDead;
const fatherLoyal = (s: GameState, d: number) => (fatherAlive(s) ? `; ${name(s)}'s loyalty ${d > 0 ? '+' : '−'}${Math.abs(d)}` : '');
const setSon = (s: GameState, k: number) => { s.flags.fosterSon = k; s.flags.fosterSonAt = s.stats.monthsPlayed; };
const wordCost = (s: GameState) => (player(s).currentOffice ? 0 : WORD);

/** The words he ordered for his tomb, or the plaque in the household's burial vault for a man who died a slave. */
function stone(s: GameState, x: Servant): string {
  const P = patronOf(s, x);
  if (!x.freed) return `"${short(x)}, slave of ${P}, his foster-brother. He lived ${fosterAge(s, x)} years."`;
  const w = !isInherited(s, x) && (s.flags.fosterWed === 1 || s.flags.fosterWed === 2) ? `for ${wife(s)}, his wife, ` : '';
  const me = fullName(player(s));
  // freed by the heir, not by the boy he grew up with: the two men share the line
  if (isInherited(s, x) && s.sflags[`fosterManu_${x.id}`] === s.playerId) return `"To the spirits of the dead. ${x.name}, freedman, made this in his last years for himself, ${w}for ${P}, his foster-brother (conlactaneo), and for ${me}, his patron (patrono)."`;
  const heir = isInherited(s, x) ? `, and for ${me}, his patron's heir` : '';
  return `"To the spirits of the dead. ${x.name}, freedman, made this in his lifetime for himself, ${w}and for ${P}, his foster-brother and patron (conlactaneo et patrono)${heir}."`;
}

/** He is carried out: gone from the household, and from your desk. */
function bury(s: GameState, x: Servant): string {
  s.player.household = household(s).filter((y) => y.id !== x.id);
  if (x.id === s.sflags.foster) s.flags.fosterDead = 1;
  return x.role === 'scriba' && !servant(s, 'scriba') ? 'your household has no secretary now' : '';
}

interface Rise { title: string; text: (s: GameState) => string; a: [string, (s: GameState) => string, (s: GameState) => string]; b: [string, (s: GameState) => string, (s: GameState) => string] }
const RISE: Record<number, Rise> = {
  2: { title: 'A book with your name in it',
    text: (s) => `${sonName(s)} is back from his schooling with a book of verses, and the booksellers of the Argiletum have it in their doorways. The first page names you: to ${player(s).praenomen} ${player(s).nomen}, ${s.flags.fosterDead ? 'his late father\'s' : 'his father\'s'} foster-brother and his own patron. He asks whether he may give the first reading in your house.`,
    a: ['Hold the reading in your house.', () => `−${READING} denarii for the hall and the wine; dignitas +1, popularity +2`, (s) => fx.join(`Half the young men of letters in Rome come to hear ${sonShort(s)}, and they leave knowing whose house it was`, fx.money(s, -READING), fx.dignitas(s, 1), fx.popularity(s, 2))],
    b: ['Thank him with a letter.', () => 'Dignitas +1', (s) => fx.join(`Your letter is copied into the front of the second edition`, fx.dignitas(s, 1))] },
  3: { title: 'A clerk of the Treasury',
    text: (s) => `${sonName(s)} keeps the Treasury's ledgers now, in the temple of Saturn, in the place you bought him. He comes after dark with a wax tablet: the names of the senators who owe the Treasury money, and how much. "Patron," he says, "you might find this useful."`,
    a: ['Take the tablet.', () => `Influence +4; ${pct(LEAK)} a senator learns how you knew (dignitas −3)`, (s) => { const i = fx.influence(s, 4); return chance(s, LEAK) ? fx.join(`You use it once too often. A senator works out where you heard it`, i, fx.dignitas(s, -3)) : fx.join(`A word here and there, and men who owe the Treasury listen to you`, i); }],
    b: ['Send him back to his ledgers: his oath is to the Treasury.', () => 'Dignitas +2', (s) => fx.join(`He goes red, and then proud. The story of the clerk and his patron gets about`, fx.dignitas(s, 2))] },
  4: { title: 'A man at the tribunal',
    text: (s) => `${sonName(s)} walks before a praetor now, a summoner on the magistrates' staff, and he hears everything said at the tribunal before it is said in the Forum. He comes to your morning greeting with news of who will be charged next month.`,
    a: ['Listen, and use it.', () => 'Influence +3', (s) => fx.join(`You are always a day ahead of the courts`, fx.influence(s, 3))],
    b: ['Tell him to keep his magistrate\'s counsel.', () => 'Dignitas +1', (s) => fx.join(`He serves his praetor faithfully, and the praetor knows whose man he is`, fx.dignitas(s, 1))] },
};
const rise = (s: GameState) => RISE[s.flags.fosterSon ?? 2] ?? RISE[2];

const EV: Record<string, EventDef> = {
  foster_brother: {
    id: 'foster_brother', image: '👦', title: () => 'Your Foster-brother',
    text: (s) => `${name(s)} is the nurse's son, born the same month as you, a slave of the house. You were fed at the same breast and slept in the same nursery. Now your father's steward wants him in the kitchens, and your tutor says a free boy should not spend his days with a slave's son.`,
    options: [
      { label: 'Keep him at your side.', hint: () => 'He shares your lessons and games; at your coming of age you decide his future (freed, he would be your most loyal freedman)',
        effect: (s) => { s.flags.fosterMet = 2; return `${name(s)} carries your satchel to school and sits on the floor behind you. He learns the letters faster than you do, and says nothing about it.`; } },
      { label: 'Send him to the kitchens.', hint: () => 'He goes where your steward wants him; nothing more comes of it',
        effect: (s) => `${name(s)} goes to the kitchens. You see him sometimes across the yard, carrying wood, and he does not look up.` },
    ],
  },
  foster_freedom: {
    id: 'foster_freedom', image: '🎓', title: () => 'The Toga, and the Foster-brother',
    valid: (s) => s.flags.fosterMet === 2,
    text: (s) => `You put on the toga of manhood this year. ${name(s)}, who has followed you everywhere since the nursery, stands at the back of the atrium while the household gods are given your boyhood amulet. By old custom a master may free a slave on a day like this, before the magistrate, with a touch of the rod.`,
    options: [
      { label: 'Free him before the praetor.', hint: () => `He becomes your freed secretary (skill 4, loyalty 95), replacing any weaker one; the 5% manumission tax (−${TAX} denarii); clients +4`,
        effect: (s) => { join(s, true, 4); return fx.join(`The lictor's rod touches ${name(s)}'s head; he walks out of the tribunal a citizen, ${s.people[s.playerId].praenomen} ${s.people[s.playerId].nomen} ${name(s)}, wearing the cap of freedom`, 'a freed secretary joins your household', fx.money(s, -TAX), fx.clients(s, 4)); } },
      { label: 'Keep him as your slave secretary.', hint: () => 'He becomes your secretary (skill 4, loyalty 70), replacing any weaker one; you can free him later',
        effect: (s) => { join(s, false, 4); return `${name(s)} takes over your letters. He does not ask about the rod, and you do not mention it.`; } },
      { label: `Sell him (+${SALE.toLocaleString('en-US')} denarii).`, hint: () => `+${SALE.toLocaleString('en-US')} denarii; the household sees it (loyalty −5)`,
        effect: (s) => { for (const y of household(s)) y.loyalty = Math.max(0, y.loyalty - 5); return fx.join(`${name(s)} is sold to a dealer for a house in Capua`, fx.money(s, SALE), 'household loyalty −5'); } },
    ],
  },
  foster_savings: {
    id: 'foster_savings', image: '👛', title: () => 'Your Freedman\'s Savings',
    valid: (s) => !!foster(s)?.freed && s.player.money < 0,
    text: (s) => (isInherited(s, foster(s)!)
      ? `${name(s)}, foster-brother to ${patronLabel(s, foster(s)!)}, and now your freedman, comes to you after dark with a leather bag. It holds ${LOAN.toLocaleString('en-US')} denarii, everything he has saved in a lifetime of service to your house. He has heard what the money-lenders are saying about you, and he will not take interest from the ${fathers(s, foster(s)!) ? 'son' : 'heir'} of the boy he grew up with.`
      : `${name(s)}, your foster-brother and freedman, comes to you after dark with a leather bag. It holds ${LOAN.toLocaleString('en-US')} denarii, everything he has saved since the day you freed him. He has heard what the money-lenders are saying about you, and he will not take interest from the boy he grew up with.`),
    options: [
      { label: 'Take it.', hint: () => `+${LOAN.toLocaleString('en-US')} denarii; he will never ask for it back; his loyalty +5`,
        effect: (s) => { const f = foster(s)!; f.loyalty = Math.min(100, f.loyalty + 5); return fx.join(`You take the bag. Neither of you can speak for a moment`, fx.money(s, LOAN)); } },
      { label: 'Refuse it. Not from him.', hint: () => 'Dignitas +1; stress −3',
        effect: (s) => fx.join(`You close his hands over the bag and send him home. It is the best thing anyone has done for you in a year`, fx.dignitas(s, 1), fx.stress(s, -3)) },
    ],
  },
  foster_wedding: {
    id: 'foster_wedding', image: '💍', title: (s) => `${name(s)} Wants to Marry`,
    valid: (s) => !!foster(s) && !s.flags.fosterWed,
    text: (s) => `${name(s)}, your foster-brother, comes to you in a new tunic with his hair cut. He wants to marry ${wife(s)}, a freedwoman who sells incense and perfume in the Vicus Tuscus${s.flags.fosterLent ? ', though he has nothing saved: he gave you every coin he had' : ''}. ${freedNow(s)
      ? 'A freedman needs no man\'s leave to marry, but he asks for yours, and for more: that his patron seal the marriage tablets as a witness, where the whole street can see who stands behind him.'
      : 'But he is still your slave, and a slave cannot marry: without the rod on his head he can only live with her as slaves live, and the law will not call it a marriage. He does not ask for his freedom. He looks at you and waits.'}`,
    options: [
      { label: 'Seal the tablets, and give the bride her dowry.', hint: () => `−${DOWRY.toLocaleString('en-US')} denarii; his loyalty +10; clients +2`,
        hidden: (s) => !freedNow(s), blocked: (s) => notFree(s) ?? (s.player.money < DOWRY ? `You need ${DOWRY.toLocaleString('en-US')} denarii` : null),
        effect: (s) => { wed(s, 1); return fx.join(`You press your seal into the wax under his, and give ${wife(s)} a dowry fit for a citizen's bride. The street cheers the patron`, fx.money(s, -DOWRY), loyal(foster(s), 10), fx.clients(s, 2)); } },
      { label: 'Seal the tablets as his witness.', hint: () => 'His loyalty +5; clients +1',
        hidden: (s) => !freedNow(s), blocked: notFree,
        effect: (s) => { wed(s, 1); return fx.join(`Your seal is the first on the tablets, and the guests shout "Feliciter!"`, loyal(foster(s), 5), fx.clients(s, 1)); } },
      { label: 'Free him, so that he can marry her.', hint: () => `The 5% manumission tax (−${TAX} denarii); he is freed (loyalty 95) and marries with your seal on the tablets; clients +4`,
        hidden: freedNow, blocked: (s) => (freedNow(s) ? 'He is already free' : s.player.money < TAX ? `You need ${TAX} denarii` : null),
        effect: (s) => { const x = foster(s)!; manumit(s, x); wed(s, 1); return fx.join(`The praetor's lictor touches him with the rod in the morning; in the afternoon ${x.name}, citizen, marries ${wife(s)}, and your seal is on the tablets`, fx.money(s, -TAX), fx.clients(s, 4)); } },
      { label: 'Let them live together, but keep him your slave.', hint: () => 'His loyalty −10; their children will be free, like their mother',
        hidden: freedNow, blocked: (s) => (freedNow(s) ? 'He is already free' : null),
        effect: (s) => { wed(s, 1); return fx.join(`${wife(s)} moves into his room off the kitchens. There are no tablets and no witnesses`, loyal(foster(s), -10)); } },
      { label: 'Send a gift, but do not go.', hint: () => `−${WED_GIFT} denarii; his loyalty −5`,
        blocked: (s) => (s.player.money < WED_GIFT ? `You need ${WED_GIFT} denarii` : null),
        effect: (s) => { wed(s, 1); return fx.join(`Your gift is the richest at the feast, and your empty seat the most noticed`, fx.money(s, -WED_GIFT), loyal(foster(s), -5)); } },
      { label: 'Forbid it.', hint: () => 'His loyalty −15',
        effect: (s) => { const free = freedNow(s); wed(s, free ? 2 : 3); return fx.join(free ? `He bows and goes. He marries ${wife(s)} in the spring all the same, with no one from your house at the sealing` : `He bows and goes back to your letters. He does not mention ${wife(s)} again`, loyal(foster(s), -15)); } },
    ],
  },
  foster_son: {
    id: 'foster_son', image: '📜', title: (s) => `${name(s)}'s son`,
    valid: (s) => !!foster(s) || !!s.flags.fosterDead,
    text: (s) => `${sonName(s)}, the son of ${name(s)} and ${wife(s)}, is sixteen. Born of a free mother, he was born free: this year he put away the leather amulet of a poor man's boy and took the plain toga of a citizen, which his father never wore. He is quick, and the schoolmaster at the corner says he is wasted on a shop. ${fatherAlive(s)
      ? `${name(s)} brings him to your morning greeting, and for once in his life asks you for something for himself.`
      : `${name(s)} is dead, so ${wife(s)} brings the boy to your morning greeting: you are his patron now.`}${s.flags.fosterWed === 2 ? ' Neither of them mentions the wedding you forbade.' : ''}`,
    options: [
      { label: 'Pay for his schooling, as a knight\'s son is schooled.', hint: (s) => `−${SCHOOL.toLocaleString('en-US')} denarii for the rhetor and a year at Athens; he becomes your client (clients +2)${fatherLoyal(s, 10)}`,
        blocked: (s) => (s.player.money < SCHOOL ? `You need ${SCHOOL.toLocaleString('en-US')} denarii` : null),
        effect: (s) => { const l = fatherAlive(s) ? loyal(foster(s), 10) : ''; setSon(s, 2); return fx.join(`${sonShort(s)} goes to the rhetor's school with the sons of senators, and then to Athens`, fx.money(s, -SCHOOL), fx.clients(s, 2), l); } },
      { label: 'Buy him a clerk\'s place at the Treasury.', hint: (s) => `−${PLACE.toLocaleString('en-US')} denarii; a man of yours among the Treasury clerks: influence +2, clients +2${fatherLoyal(s, 10)}`,
        blocked: (s) => (s.player.money < PLACE ? `You need ${PLACE.toLocaleString('en-US')} denarii` : null),
        effect: (s) => { const l = fatherAlive(s) ? loyal(foster(s), 10) : ''; setSon(s, 3); return fx.join(`You buy ${sonShort(s)} a place in the guild of the quaestors' clerks, and he takes his seat in the temple of Saturn`, fx.money(s, -PLACE), fx.influence(s, 2), fx.clients(s, 2), l); } },
      { label: 'Put in a word with a magistrate.', labelFn: (s) => (player(s).currentOffice ? 'Take him onto your own staff.' : 'Put in a word with a magistrate.'),
        hint: (s) => `${wordCost(s) ? `Influence −${wordCost(s)}; a` : 'A'} place on a magistrate's staff: clients +2${fatherLoyal(s, 5)}`,
        blocked: (s) => (s.player.influence < wordCost(s) ? `You need ${wordCost(s)} influence` : null),
        effect: (s) => { const c = wordCost(s); const l = fatherAlive(s) ? loyal(foster(s), 5) : ''; setSon(s, 4); return fx.join(c ? `A word to a praetor, and ${sonShort(s)} walks before him as a summoner` : `${sonShort(s)} joins your own attendants, and walks before you in the Forum`, c ? fx.influence(s, -c) : '', fx.clients(s, 2), l); } },
      { label: 'Send him home with your good wishes.', hint: (s) => (fatherAlive(s) ? `${name(s)}'s loyalty −5` : 'Nothing more comes of it'),
        effect: (s) => { const l = fatherAlive(s) ? loyal(foster(s), -5) : ''; setSon(s, 1); return fx.join(`${sonShort(s)} thanks you very correctly, and goes back to the shop`, l); } },
    ],
  },
  foster_son_rise: {
    id: 'foster_son_rise', image: '🪶', title: (s) => rise(s).title,
    text: (s) => rise(s).text(s),
    options: [
      { label: 'Accept.', labelFn: (s) => rise(s).a[0], hint: (s) => rise(s).a[1](s), effect: (s) => { s.flags.fosterRose = 1; return rise(s).a[2](s); } },
      { label: 'Decline.', labelFn: (s) => rise(s).b[0], hint: (s) => rise(s).b[1](s), effect: (s) => { s.flags.fosterRose = 1; return rise(s).b[2](s); } },
    ],
  },
  foster_death: {
    id: 'foster_death', image: '⚱', title: (s, c) => `${byId(s, c) ? short(byId(s, c)!) : 'Your foster-brother'} Is Dead`,
    valid: (s, c) => !!byId(s, c),
    text: (s, c) => {
      const x = byId(s, c); if (!x) return '';
      const life = isInherited(s, x)
        ? `${short(x)} has died in the night, at ${fosterAge(s, x)}. He shared a nurse with ${patronLabel(s, x)}, and served this house for ${fosterAge(s, x) - TOGA_AGE} years.`
        : `${short(x)} has died in the night, at ${fosterAge(s, x)}. You were born in the same month and fed at the same breast, and he was at your side for ${fosterAge(s, x) - TOGA_AGE} years after that.`;
      const son = !isInherited(s, x) && (s.flags.fosterSon ?? 0) >= 2 ? ` His son ${sonName(s)}, whom you set on his way, has come to stand by the bier.` : '';
      const tomb = x.freed
        ? `Years ago he bought a plot beside the road out of the city and ordered his tomb. The stonecutter brings you the words, already cut: ${stone(s, x)}`
        : `He died a slave, so he goes into a niche in the household's burial vault, and the plaque is the master's to word. The stonecutter suggests: ${stone(s, x)}`;
      return `${life}${son} ${tomb}`;
    },
    options: [
      { label: 'Pay for his funeral and his stone.', hint: () => `−${TOMB.toLocaleString('en-US')} denarii; clients +3, dignitas +1, stress −3`,
        blocked: (s) => (s.player.money < TOMB ? `You need ${TOMB.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => { const x = byId(s, c)!; return fx.join(`You pay for the pipers, the bier and the marble, and walk behind him with the freedmen of the house`, fx.money(s, -TOMB), fx.clients(s, 3), fx.dignitas(s, 1), fx.stress(s, -3), bury(s, x)); } },
      { label: 'Speak at his pyre yourself.', hint: (s, c) => `Popularity +3, stress −5; standing with the ${noble(s)} −2 (a ${byId(s, c)?.freed === false ? 'slave' : 'freedman'}'s eulogy is beneath a man of your rank)`,
        effect: (s, c) => { const x = byId(s, c)!; return fx.join(`You tell the mourners about two boys in one nursery. The street weeps; the old families smile behind their hands`, fx.popularity(s, 3), fx.stress(s, -5), fx.standing(s, 'optimates', -2), bury(s, x)); } },
      { label: 'Send money for the pyre, and stay away.', hint: () => `−${PYRE} denarii; stress +5`,
        blocked: (s) => (s.player.money < PYRE ? `You need ${PYRE} denarii` : null),
        effect: (s, c) => { const x = byId(s, c)!; return fx.join(`Your purse goes to the pyre, and you do not. You think about it more than you expected`, fx.money(s, -PYRE), fx.stress(s, 5), bury(s, x)); } },
    ],
  },
  foster_heir: {
    id: 'foster_heir', image: '🗝', title: (s, c) => `${byId(s, c) ? short(byId(s, c)!) : 'An old freedman'}, of the Old Master's Nursery`,
    valid: (s, c) => !!byId(s, c),
    text: (s, c) => {
      const x = byId(s, c); if (!x) return '';
      return `${short(x)} shared a nurse with ${patronLabel(s, x)}, who ${x.freed ? 'freed him the year he put on the toga' : 'kept him a slave all his life'}, and for ${fosterAge(s, x) - TOGA_AGE} years he has kept the letters of this house. He is ${fosterAge(s, x)} now and white-haired. He stands in the atrium with his stylus case, as he once stood before the old master, and waits to hear whether the new master wants him.`;
    },
    options: [
      { label: 'Keep him at your desk, and take his oath.', hint: () => 'He stays as your secretary; his loyalty +20',
        effect: (s, c) => { const x = byId(s, c)!; adopt(s, x); return fx.join(`He swears by your Genius as he swore by ${fathers(s, x) ? 'your father' : patronOf(s, x)}'s, and goes back to the desk`, loyal(x, 20)); } },
      { label: 'Free him at last.', labelFn: (s, c) => `Free him, as ${byId(s, c) ? patronOf(s, byId(s, c)!) : 'the old master'} never did.`,
        hint: () => `The 5% manumission tax (−${TAX} denarii); he is freed (loyalty 95); clients +4`,
        hidden: (s, c) => !!byId(s, c)?.freed, blocked: (s, c) => (byId(s, c)?.freed ? 'He is already free' : s.player.money < TAX ? `You need ${TAX} denarii` : null),
        effect: (s, c) => { const x = byId(s, c)!; manumit(s, x); adopt(s, x); return fx.join(`An old man walks out of the praetor's tribunal a citizen, ${x.name}, and weeps in the street`, fx.money(s, -TAX), fx.clients(s, 4)); } },
      { label: 'Let him retire to the farm he has saved for.', hint: () => 'He leaves your household and stays your client: clients +1',
        hidden: (s, c) => !byId(s, c)?.freed, blocked: (s, c) => (byId(s, c)?.freed ? null : 'Only a freedman can leave your house'),
        effect: (s, c) => { const x = byId(s, c)!; s.player.household = household(s).filter((y) => y.id !== x.id); return fx.join(`${short(x)} goes to his vines in the Sabine hills, and sends you a jar of his wine every autumn`, fx.clients(s, 1)); } },
      { label: 'Sell him, as Cato advised for an old slave.', labelFn: (s) => (s.year >= -159 ? 'Sell him, as Cato advised for an old slave.' : 'Sell him before he is past selling.'), hint: () => `+${OLD_SALE} denarii; the household sees it (loyalty −5)`,
        hidden: (s, c) => !!byId(s, c)?.freed, blocked: (s, c) => (byId(s, c)?.freed ? 'He is a freedman' : null),
        effect: (s, c) => { const x = byId(s, c)!; s.player.household = household(s).filter((y) => y.id !== x.id); for (const y of household(s)) y.loyalty = Math.max(0, y.loyalty - 5); return fx.join(`${short(x)} is sold with the worn-out tools. The household does not look at you for a week`, fx.money(s, OLD_SALE), 'household loyalty −5'); } },
    ],
  },
};
Object.assign(EVENTS, EV);
