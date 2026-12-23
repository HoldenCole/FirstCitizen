// The young man's first case. A Roman of good family made his name before he held any office by prosecuting a
// great man: Caesar at twenty-three against Dolabella, for the Macedonians; Crassus at nineteen against Carbo. The
// provincials came to the young man because no senior advocate would face the accused. Win or lose, Rome learned
// his name, and the accused's sons learned it too. Years later one of them may be waiting.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick, randInt } from './rng';
import { addOpinion, addRelation, age, player, shortName, wearsPurple } from './util';
import { addBond, bonded } from './bonds';
import { scheduleTrial } from './courts';
import { remember } from './rivalState';
import * as fx from './effects';
import { acquittedOn } from './courts';
import { neededByHistory } from './historyLock';

/** Provincials look for a young accuser at Rome from the first standing court, of 149 BC (Cicero, Brutus 106), to the trials
 *  before the Senate that Pliny knew (Letters 2.11, 3.9); the governors of the late empire answer to the prefects. */
const CASES_FROM = -149, CASES_TO = 200;
const PEOPLES = [{ who: 'the Macedonians', from: -146 }, { who: 'the Sicilians', from: -227 }, { who: 'the cities of Asia', from: -126 }, { who: 'the Sardinians', from: -227 }, { who: 'the Achaeans', from: -27 }, { who: 'the people of Cilicia', from: -100 }];
/** A consular or praetorian outside your house: the kind of man provincials accuse. */
function accused(s: GameState): Person | undefined {
  const pool = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.dignitas >= 150 && !wearsPurple(s, p) && !neededByHistory(s, p) && !p.currentOffice && acquittedOn(s, p, 'repetundae') === undefined && !bonded(s, p.id)); // never a man you are bound to
  return pool.length ? pick(s, pool) : undefined;
}
const sonOf = (s: GameState, id: string): Person | undefined => Object.values(s.people).filter((q) => q.fatherId === id && q.alive && q.gender === 'm' && q.familyId !== s.playerFamilyId && q.senator && age(s, q) >= 25).sort((a, b) => a.birthYear - b.birthYear)[0];

export function youthCaseMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.pending.length) return;
  const a = age(s, pc);
  if (!s.flags.youthCaseSeen && a >= 18 && a <= 25 && !pc.senator && s.player.inRome && !s.player.trial && !s.player.soldier && s.year >= CASES_FROM && s.year <= CASES_TO && chance(s, 0.02)) {
    const d = accused(s);
    if (d) { s.flags.youthCaseSeen = 1; s.pending.push({ eventId: 'youth_case', ctx: { did: d.id, who: pick(s, PEOPLES.filter((p) => s.year >= p.from).map((p) => p.who)) } }); }
    return;
  }
  // the son remembers
  const old = s.sflags.youthCaseOf;
  if (old && !s.flags.youthSonSeen && a >= 33 && chance(s, 0.02)) {
    const son = sonOf(s, old);
    if (son) { s.flags.youthSonSeen = 1; s.pending.push({ eventId: 'youth_son', ctx: { sid: son.id, fid: old } }); }
  }
}

const EV: Record<string, EventDef> = {
  youth_case: {
    id: 'youth_case', image: '⚖', title: (_s, c) => `Envoys of ${String(c.who)}`,
    text: (s, c) => { const d = s.people[String(c.did)]; return `Men in foreign cloaks wait at your door at dawn: envoys of ${c.who}. Their governor, ${shortName(d)}, stripped their temples and sold their magistracies. They have been to every great advocate in Rome, and every one of them dines with ${shortName(d)}. "They say you are young, and not afraid of him."\n\nYoung men make their names this way. ${shortName(d)}'s sons will learn it too.`; },
    valid: (s, c) => { const d = s.people[String(c.did)]; return !!d?.alive && !wearsPurple(s, d) && !s.player.trial; },
    options: [
      { label: 'Take the case.', hint: () => 'A trial for extortion next month, against a man of consular weight (the evidence is fair: case strength 55–75 of 100; the trial shows your odds). Dignitas +3 now; win and Rome knows your name; his house will remember either way',
        effect: (s, c) => {
          const d = s.people[String(c.did)];
          const broke = scheduleTrial(s, { charge: 'repetundae', prosecutorId: s.playerId, defendantId: d.id, playerRole: 'prosecutor', strength: randInt(s, 55, 75) });
          s.sflags.youthCaseOf = d.id;
          addRelation(s, d.familyId, -15); remember(s, d.familyId, 'you prosecuted the head of their house, a boy with no office', 'court');
          return fx.join(`You lay the charge before the praetor. The envoys weep and kiss your hands. All Rome is talking about the boy who is taking on ${shortName(d)}.`, fx.dignitas(s, 3), `The ${s.families[d.familyId].nomen} −15.`, broke);
        } },
      { label: 'Send them to an older advocate, with a letter.', hint: () => 'Clients +2; influence +1', effect: (s) => fx.join('You write a warm letter for them to a consular who owes your father a favour.', fx.clients(s, 2), fx.influence(s, 1)) },
      { label: 'Send them away.', hint: () => 'Nothing ventured', effect: () => 'They go on to the next door.' },
    ],
  },
  youth_son: {
    id: 'youth_son', image: '🗡', title: (s, c) => `${shortName(s.people[String(c.sid)])} Has Not Forgotten`,
    text: (s, c) => { const son = s.people[String(c.sid)]; const f = s.people[String(c.fid)]; return `${shortName(son)} is a senator now. He was a boy in a dark toga when you prosecuted his father, ${shortName(f)}, and he sat on the benches every day of the trial. Tonight he is seen leaving the house of your bitterest enemy. Men say he keeps a list.`; },
    valid: (s, c) => !!s.people[String(c.sid)]?.alive,
    options: [
      { label: 'Offer him your friendship, and mean it.', hint: () => '50%: sworn friends (amicitia), his opinion +25; otherwise his opinion −5 (he takes it as an insult)',
        effect: (s, c) => {
          const son = s.people[String(c.sid)];
          if (chance(s, 0.5)) { addBond(s, 'amicitia', son.id, 'you made peace with the son of the man you prosecuted'); addOpinion(son, 25, 'you offered friendship'); return `He hears you out in silence. Then he gives you his hand. "My father was guilty. I have always known it." You are sworn friends.`; }
          addOpinion(son, -5, 'you patronised him'); return '"Do you think I am for sale, like the juries?" He leaves before the wine.';
        } },
      { label: 'Ask his pardon in public.', hint: () => 'Dignitas −4; his opinion +20; his house +10', effect: (s, c) => { const son = s.people[String(c.sid)]; addOpinion(son, 20, 'you asked pardon'); addRelation(s, son.familyId, 10); return fx.join('Before the Senate house you say you were young, and harsh, and that his father had virtues you did not see.', fx.dignitas(s, -4), 'His opinion +20; his house +10.'); } },
      { label: 'Let him keep his list.', hint: () => 'His opinion −15; his house will act against you', effect: (s, c) => { const son = s.people[String(c.sid)]; addOpinion(son, -15, 'you scorned him'); remember(s, son.familyId, 'you scorned the son of the man you prosecuted', 'insult'); return 'You were right then and you are right now. You let him know it.'; } },
    ],
  },
};
Object.assign(EVENTS, EV);
