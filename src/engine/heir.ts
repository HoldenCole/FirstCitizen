// Heir of a great house: you start as the son of a sitting consul. His name opens doors, his allowance
// pays your way, and he has plans for you: a marriage, a political line, debts of his own. While he
// lives you are his son; when he dies you inherit his fortune, his clients, and his enemies.
import { matchHouse } from './gensName';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, rand } from './rng';
import { addOpinion, addRelation, age, log, player, shortName, gentes } from './util';
import { absMonth } from './courts';
import { marriageCandidates, marry, relationLabel } from './family';
import { heirsElder, settleHeirFather } from './childState';
import { factionName } from './senate';
import * as fx from './effects';

export const fatherOf = (s: GameState): Person | undefined => {
  const id = s.sflags.heirFather;
  const f = id ? s.people[id] : undefined;
  return f?.alive ? f : undefined;
};
/** He was condemned and has gone into exile: no friend of his answers a letter, and he is at no dinner in Rome. */
const banished = (s: GameState): boolean => !!fatherOf(s)?.exiled;
const pending = (s: GameState, id: string) => s.pending.some((e) => e.eventId === id);

/** Who pays it, for the finances: "Your father's allowance", or the grandfather's once you are his grandson. */
export const allowanceLabel = (s: GameState): string => { const f = heirsElder(s); return `Your ${f ? relationLabel(s, f) : 'father'}'s allowance`; };
/** Monthly allowance from your father (or the grandfather who holds the estate), shown in the finances. */
export const allowance = (s: GameState): number => {
  const f = heirsElder(s);
  if (!f) return 0;
  return f.opinion >= 40 ? 400 : f.opinion >= 0 ? 250 : 60;
};

export function heirMonthly(s: GameState): void {
  if (s.sflags.heirInherited) return;
  settleHeirFather(s); // a save made when the grandfather still passed for the father
  const fid = s.sflags.heirFather ?? s.sflags.heirElder;
  if (!fid) return;
  const f = s.people[fid];
  const pc = player(s);
  if (!f || !f.alive) {
    s.sflags.heirInherited = '1';
    s.pending.push({ eventId: 'heir_inherits', ctx: { fid, ...(f && s.log.slice(-60).some((e) => e.text.startsWith('Your Father: ')) ? { told: 1 } : {}) } });
    return;
  }
  if (!s.sflags.heirFather) return; // a grandfather pays the allowance and leaves the estate; the scenes below are a father's
  if (f.exiled) return; // from exile he makes no match for you, sits at no table with his friends, and owes nothing here
  if (!s.player.inRome) return; // he calls you into his study, or puts you up to speak at his dinner: not while you are abroad
  const a = age(s, pc);
  if (a >= 18 && !pc.spouseId && !s.flags.fatherMatch && s.month === 3 && !pending(s, 'father_match')) {
    const m = marriageCandidates(s, pc.id).find((x) => x.acceptChance >= 0.45 && x.person.nomen !== pc.nomen); // a match brings the house another house
    if (m) { s.flags.fatherMatch = 1; s.pending.push({ eventId: 'father_match', ctx: { pid: m.person.id, dowry: m.dowry } }); }
  }
  if (a >= 19 && s.month === 8 && (s.flags.fatherLineYear ?? -1e6) <= s.year - 3 && (s.flags[`fatherLineN_${pc.id}`] ?? 0) < 3 && chance(s, 0.5) && !pending(s, 'father_line')) {
    s.flags.fatherLineYear = s.year;
    s.flags[`fatherLineN_${pc.id}`] = (s.flags[`fatherLineN_${pc.id}`] ?? 0) + 1; // three talks in a life, not seven
    s.pending.push({ eventId: 'father_line', ctx: {} });
  }
  if (a >= 21 && !s.flags.fatherDebts && chance(s, 0.02) && !pending(s, 'father_debts')) {
    s.flags.fatherDebts = 1;
    s.pending.push({ eventId: 'father_debts', ctx: {} });
  }
}

const EV: Record<string, EventDef> = {
  intro_heir: {
    id: 'intro_heir', image: '🏛', title: () => 'The Consul\'s Son',
    text: (s) => {
      const pc = player(s);
      const f = fatherOf(s)!;
      const fam = s.families[s.playerFamilyId];
      const yl = s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`;
      return `${yl}. Today you put on the plain white toga of a man, in the atrium of the house of the ${gentes(fam.nomen)}, under the wax masks of four consuls. Your father watches from beside the household shrine: ${shortName(f)}, ${f.currentOffice === 'consul' ? 'consul of Rome this very year, with twelve lictors waiting at the door' : 'a consular, one of the first men of Rome'}.\n\nYou are ${pc.praenomen} ${pc.nomen}, sixteen, and the heir to all of it: the name, the clients who crowd the hall each morning, the alliances, and the feuds. Your father keeps the fortune and pays you an allowance. He has plans for you: a marriage, a career, a political line. Fathers in Rome have the power of life and death over their sons, in law if no longer in practice.\n\nWhile he lives, you are his son. When he dies, you will be the head of the house, and everything he built, and everyone he wronged, will be yours.`;
    },
    options: [
      { label: 'I will be worthy of the masks in this hall.', hint: () => 'Dignitas +3; your father\'s opinion +10', effect: (s) => { const f = fatherOf(s)!; addOpinion(f, 10); return fx.join(fx.dignitas(s, 3), 'Your father\'s opinion +10'); } },
      { label: 'I will go further than any of them.', hint: () => 'Influence +5; stress +5', effect: (s) => fx.join(fx.influence(s, 5), fx.stress(s, 5)) },
      { label: 'I will make my own friends, not just inherit his.', hint: () => 'Popularity +4; clients +5', effect: (s) => fx.join(fx.popularity(s, 4), fx.clients(s, 5)) },
    ],
  },
  father_match: {
    id: 'father_match', image: '💍', title: () => 'Your Father Has Chosen a Bride',
    valid: (s, c) => !!fatherOf(s) && !player(s).spouseId && !!s.people[String(c.pid)]?.alive && !s.people[String(c.pid)].spouseId,
    text: (s, c) => {
      const f = fatherOf(s)!;
      const b = s.people[String(c.pid)];
      const bf = matchHouse(s, b).fam; // her father's house, not a late husband's (engine/gensName.ts)
      return `${shortName(f)} calls you into his study. The matter is settled, he says: you will marry ${b.nomen}${b.cognomen ? ' ' + b.cognomen : ''}, daughter of the house of the ${gentes(bf.nomen)}. The dowry is ${Number(c.dowry).toLocaleString()} denarii, the alliance is worth far more, and he has already shaken hands on it.\n\nHe is not asking.`;
    },
    options: [
      {
        label: 'Obey your father.', hint: (_s, c) => `Marriage now; dowry ${Number(c.dowry).toLocaleString()} denarii; alliance with her house; your father's opinion +15`,
        effect: (s, c) => { const f = fatherOf(s)!; const b = s.people[String(c.pid)]; const home = matchHouse(s, b); if (home.moves) b.familyId = home.fam.id; const house = gentes(home.fam.nomen); const bride = shortName(b); marry(s, player(s), b, Number(c.dowry)); addOpinion(f, 15); return fx.join(`You marry ${bride}`, `Dowry +${Number(c.dowry).toLocaleString()} denarii`, `Alliance with the ${house}`, 'Your father\'s opinion +15'); },
      },
      {
        label: 'Refuse. You will choose your own wife.', hint: () => 'Your father\'s opinion −25 (your allowance shrinks); her house: relation −10; stress +8',
        effect: (s, c) => { const f = fatherOf(s)!; addOpinion(f, -25); const b = s.people[String(c.pid)]; const home = matchHouse(s, b).fam; addRelation(s, home.id, -10); return fx.join('Your father\'s opinion −25', `The ${gentes(home.nomen)}: relation −10`, fx.stress(s, 8)); },
      },
    ],
  },
  father_line: {
    id: 'father_line', image: '📜', title: () => 'Your Father\'s Politics',
    valid: (s) => !!fatherOf(s),
    text: (s) => {
      const f = fatherOf(s)!;
      return `${shortName(f)} has made his career among the ${factionName(s, f.faction)}, and men are asking whether the son thinks like the father. At dinner, in front of his friends, he asks you to speak for his cause in the Forum this month.\n\nYour own view may differ. In Rome, a son who contradicts his father in public is remembered, for good or ill.`;
    },
    options: [
      { label: 'Speak for your father\'s cause.', hint: (s) => `Standing with the ${factionName(s, fatherOf(s)!.faction)} +6; father's opinion +8`, effect: (s) => { const f = fatherOf(s)!; addOpinion(f, 8); return fx.join(fx.standing(s, f.faction, 6), 'Your father\'s opinion +8'); } },
      {
        label: 'Speak your own mind.', hint: () => 'Popularity +3 and influence +3; father\'s opinion −12',
        effect: (s) => { const f = fatherOf(s)!; addOpinion(f, -12); return fx.join(fx.popularity(s, 3), fx.influence(s, 3), 'Your father\'s opinion −12'); },
      },
      { label: 'Plead your youth and stay silent.', hint: () => 'Stress −3', effect: (s) => fx.join('You say that you are young, and have come to listen. Your father looks at you a moment too long, and passes the wine', fx.stress(s, -3)) },
    ],
  },
  father_debts: {
    id: 'father_debts', image: '💰', title: () => 'The House Is in Debt',
    valid: (s) => !!fatherOf(s),
    text: (s) => `A banker you have never met asks to see you privately. Your father's elections, games and dinners have cost more than anyone knew: the house owes 60,000 denarii, and the notes are falling due. ${shortName(fatherOf(s)!)} is too proud to speak of it. If the debt is called in, he will have to sell land, and all Rome will know.`,
    options: [
      { label: 'Pay part of it from your own purse, quietly.', hint: () => '−15,000 denarii; father\'s opinion +20; the house\'s name is safe, and the rest is paid off slowly (your inheritance −45,000 denarii)', blocked: (s) => (s.player.money < 15_000 ? 'You need 15,000 denarii.' : null), effect: (s) => { addOpinion(fatherOf(s)!, 20); s.flags.heirDebt = 45_000; return fx.join(fx.money(s, -15_000), 'Your father\'s opinion +20', 'The rest will come out of your inheritance (−45,000 denarii)'); } },
      { label: 'Let him sell the land.', hint: () => 'Prestige of the house −5; your inheritance will be smaller (−60,000 denarii)', effect: (s) => { s.families[s.playerFamilyId].prestige -= 5; s.flags.heirDebt = 60_000; return 'Prestige of the house −5. The sale is the talk of the Forum for a week.'; } },
      { label: 'Tell your father you know.', hint: () => '50%: he is grateful and economises (opinion +10; your inheritance −30,000 denarii); 50%: he is humiliated (opinion −15; your inheritance −60,000 denarii)', effect: (s) => { const f = fatherOf(s)!; if (rand(s) < 0.5) { addOpinion(f, 10); s.flags.heirDebt = 30_000; return 'He is silent for a long time, then thanks you. Opinion +10. He cuts back.'; } addOpinion(f, -15); s.flags.heirDebt = 60_000; return 'He goes white with anger. Opinion −15.'; } },
    ],
  },
  heir_inherits: {
    id: 'heir_inherits', image: '⚱', title: () => 'The Head of the House',
    text: (s, c) => {
      const f = s.people[String(c.fid)];
      if (!s.player.inRome && !f?.exiled) return `${c.told ? 'A second letter comes from home, from the men who read the will.' : `A letter from home has taken weeks to find you: ${f ? shortName(f) : 'your father'} is dead.`} The funeral procession has already wound through the Forum behind actors wearing the wax masks of your ancestors, and a kinsman gave the eulogy from the Rostra in your place, listing the offices and the victories of every one of them, ending with his.\n\nNow you are the head of the house of the ${gentes(s.families[s.playerFamilyId].nomen)}. His fortune is yours, after his debts. So are his clients, who will be at your door the morning you come home. So are his friends. And so are his enemies.`;
      return `${f ? shortName(f) : 'Your father'} ${f?.exiled ? 'is dead in exile. There is no procession through the Forum for a condemned man. His ashes come home in a jar, and you put them in the family tomb with the household watching and nobody else.' : (c.told ? 'is carried out on the eighth day. ' : 'is dead. ') + 'The funeral procession winds through the Forum behind actors wearing the wax masks of your ancestors, and from the Rostra you give the eulogy, listing the offices and the victories of every one of them, ending with his.'}\n\nNow you are the head of the house of the ${gentes(s.families[s.playerFamilyId].nomen)}. His fortune is yours, after his debts. So are his clients, who come to your door the next morning. So are his friends. And so are his enemies.`;
    },
    options: [
      {
        label: 'Take up his inheritance.',
        effect: (s, c) => {
          const f = s.people[String(c.fid)];
          const estate = Math.max(20_000, 180_000 - (s.flags.heirDebt ?? 0));
          const parts = [fx.money(s, estate), fx.clients(s, 45), fx.dignitas(s, 15)];
          if (f && f.offices.some((o) => o.office === 'consul')) parts.push(fx.influence(s, 10));
          s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} became head of the house on the death of his ${f ? relationLabel(s, f) : 'father'}${f ? ', ' + shortName(f) : ''}.`);
          log(s, 'You are head of your house.', 'family');
          return fx.join(...parts);
        },
      },
    ],
  },
};
Object.assign(EVENTS, EV);

ACTIONS.push({
  id: 'father_help', name: 'Ask Your Father\'s Help', category: 'social',
  desc: 'Your father\'s friends, clients and debtors are a network built over thirty years. Once a year he can put it to work for you, if he thinks well of you.',
  visible: (s) => !!fatherOf(s),
  blocked: (s) => {
    const f = fatherOf(s);
    if (!f) return 'Your father is dead.';
    if (banished(s)) return 'Your father is in exile: the men who owed him favours do not open his letters.';
    if (absMonth(s) - (s.flags.fatherHelpAt ?? -1e6) < 12) return 'You asked this year already.';
    if (f.opinion < 0) return 'Your father is too displeased with you.';
    return null;
  },
  odds: (s) => clamp(0.4 + (fatherOf(s)?.opinion ?? 0) / 150, 0.1, 0.95),
  run: (s) => {
    const f = fatherOf(s)!;
    s.flags.fatherHelpAt = absMonth(s);
    const p = clamp(0.4 + f.opinion / 150, 0.1, 0.95);
    if (rand(s) < p) return fx.join(`${shortName(f)} writes letters and calls in favours`, fx.influence(s, 12), fx.clients(s, 8), fx.dignitas(s, 3));
    addOpinion(f, -3);
    return `${shortName(f)} hears you out and says you must learn to stand on your own feet. His opinion −3.`;
  },
});
