// The young man who calls you father. In 44 BC Caesar's nineteen-year-old heir came to Cicero, called him father,
// and asked for his support. Cicero gave it, thinking he could use the boy against Antony: "praise him, honour him,
// raise him up" (laudandum, ornandum, tollendum), with the pun that tollendum also meant "get rid of". The boy heard
// of the joke. Eighteen months later he sat with Antony and Lepidus on an island near Bononia drawing up the lists of
// the proscribed, and gave up Cicero's name in exchange for his own enemies'. When the heir of a fallen great man
// comes to your door, he may be the future; and he may remember what you said about him.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { scheduleTrial, trialWhen } from './courts';
import { chance, clamp, pick } from './rng';
import { imperialNames } from './factionNames';
import { addOpinion, age, log, player, shortName } from './util';
import * as fx from './effects';

type Stance = 'name' | 'steer' | 'refuse';
export const PAYOFF_YEARS = 5;
const pct = (p: number) => `${Math.round(p * 100)}%`;
/** Chance he protects you when he has risen: your stance and his opinion of you. */
export const protectChance = (s: GameState, h: Person, stance = s.sflags.heirStance) => clamp((stance === 'name' ? 0.45 : 0.2) + h.opinion / 200, 0.05, 0.9);
export const steerChance = (s: GameState) => fx.checkChance(s, 'intrigue', 13);

/** A young man of another house, 18 to 22, whose father was a great man and died in the last two years. */
function orphanOfGreatness(s: GameState): Person | undefined {
  return Object.values(s.people).filter((p) => {
    if (!p.alive || p.exiled || p.gender !== 'm' || p.familyId === s.playerFamilyId) return false;
    const a = age(s, p); if (a < 18 || a > 22) return false;
    const f = p.fatherId ? s.people[p.fatherId] : undefined;
    return !!f && !f.alive && f.dignitas >= 300 && (f.deathYear ?? -1e9) >= s.year - 2;
  })[0];
}

export function youngHeirMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.pending.length) return;
  const hid = s.sflags.heirOf;
  if (hid) {
    const h = s.people[hid];
    if (!h?.alive || h.exiled) { delete s.sflags.heirOf; delete s.sflags.heirStance; return; }
    const yrs = s.year - (s.flags.heirYear ?? s.year);
    // the reckoning comes only if he has really risen; a boy who came to nothing simply fades from your life
    const risen = h.dignitas >= 150 || h.offices.some((o) => o.office === 'praetor' || o.office === 'consul');
    if (!risen) { if (yrs >= 15) done(s); return; }
    if (yrs >= PAYOFF_YEARS && chance(s, 0.05)) s.pending.push({ eventId: s.sflags.heirStance === 'refuse' ? 'heir_passed' : 'heir_table', ctx: { hid } });
    return;
  }
  if (s.flags.heirSeen || !pc.senator || age(s, pc) < 45 || pc.dignitas < 200 || !chance(s, 0.03)) return;
  const h = orphanOfGreatness(s);
  if (!h) return;
  s.flags.heirSeen = 1;
  s.pending.push({ eventId: 'heir_calls', ctx: { hid: h.id, line: pick(s, [0, 1]) } });
}

const set = (s: GameState, h: Person, st: Stance) => { s.sflags.heirOf = h.id; s.sflags.heirStance = st; s.flags.heirYear = s.year; };
const done = (s: GameState) => { delete s.sflags.heirOf; delete s.sflags.heirStance; delete s.flags.heirYear; };

const EV: Record<string, EventDef> = {
  heir_calls: {
    id: 'heir_calls', image: '🌱', title: (s, c) => `${shortName(s.people[String(c.hid)])} Calls You Father`,
    text: (s, c) => { const h = s.people[String(c.hid)]; const f = h?.fatherId ? s.people[h.fatherId] : undefined; return `${shortName(h)} is ${age(s, h)}, thin, pale, with his dead father's name and his father's ${imperialNames(s) ? 'friends and freedmen' : 'veterans'} already gathering round him. ${f ? shortName(f) : 'His father'} was ${imperialNames(s) ? 'one of the greatest men in the Senate' : 'the greatest man in Rome'}; now the boy comes to your house, sits at your feet like a pupil, and calls you father. He wants your name behind him in the Senate. ${Number(c.line) ? 'Your friends say he is a child. Your freedman says children grow.' : `${player(s).spouseId && s.people[player(s).spouseId!]?.alive ? 'Your wife' : 'Your old doorkeeper'} says he has cold eyes. Your friends say he can be managed.`}`; },
    valid: (s, c) => !!s.people[String(c.hid)]?.alive,
    options: [
      { label: 'Lend him your name, and mean it.', hint: (s, c) => `Influence −5; his opinion +25. Years from now, if he rises, about ${pct(protectChance(s, { ...s.people[String(c.hid)], opinion: Math.min(100, s.people[String(c.hid)].opinion + 25) }, 'name'))} he remembers it`,
        effect: (s, c) => { const h = s.people[String(c.hid)]; addOpinion(h, 25, 'you stood by him'); s.player.influence = Math.max(0, s.player.influence - 5); set(s, h, 'name'); return fx.join(`You speak for him in the Senate: a young man of great promise and a good Roman. ${shortName(h)} thanks you with tears in his eyes.`, 'Influence −5.', `His opinion +25, now ${h.opinion}.`); } },
      { label: 'Use him against your enemies, and drop him after.', hint: (s) => `Influence +6 now (his ${imperialNames(s) ? 'father\'s friends' : 'veterans'} are useful); intrigue check ${pct(steerChance(s))}: he never learns what you said of him; otherwise he does (his opinion −30). He is young, and will care`,
        effect: (s, c) => { const h = s.people[String(c.hid)]; set(s, h, 'steer'); s.player.influence += 6; if (fx.roll(s, steerChance(s))) { addOpinion(h, 10, 'you seemed to back him'); return fx.join('You praise him in public. In private you tell your friends he must be praised, honoured, and lifted up, and laugh at your own pun. Nobody repeats it.', 'Influence +6.', `His opinion +10, now ${h.opinion}.`); } addOpinion(h, -30, 'he heard your joke'); return fx.join('"Praised, honoured, and lifted up," you say at dinner; and lifted up means got rid of. Someone repeats it. By morning the boy has heard it too.', 'Influence +6.', `His opinion −30, now ${h.opinion}.`); } },
      { label: 'Refuse: a boy with an army is no business of yours.', labelFn: (s) => (imperialNames(s) ? 'Refuse: another man\'s son is no business of yours.' : 'Refuse: a boy with an army is no business of yours.'), hint: () => 'Dignitas +2; he will not forget, but neither will he owe you', effect: (s, c) => { const h = s.people[String(c.hid)]; addOpinion(h, -10, 'you turned him away'); set(s, h, 'refuse'); return fx.join(`He thanks you very politely and does not come again. (His opinion −10, now ${h.opinion})`, fx.dignitas(s, 2)); } },
    ],
  },
  heir_table: {
    id: 'heir_table', image: '📜', title: (s, c) => `${shortName(s.people[String(c.hid)])} Has Risen`,
    text: (s, c) => { const h = s.people[String(c.hid)]; return `The boy who sat at your feet ${imperialNames(s) ? 'stands nearer to the emperor now than any man in the House, and has friends who are not your friends. They say that he is asked which of the senators are safe.' : 'is the first man in Rome now, with legions behind him and friends who are not your friends.'} ${imperialNames(s) ? '' : s.year >= -82 ? 'They say he and his allies are drawing up lists.' : 'They say he and his allies are deciding who in the Senate is a friend and who an enemy.'} Every senator in Rome is waiting to learn what his own name is worth to ${shortName(h)}. He has asked you to dinner.`; },
    valid: (s, c) => !!s.people[String(c.hid)]?.alive,
    options: [
      { label: 'Go to dinner.', hint: (s, c) => `${pct(protectChance(s, s.people[String(c.hid)]))}: he ${!imperialNames(s) && s.year >= -82 ? 'keeps your name off the lists' : 'stands by you'}, and raises you (dignitas +8, influence +5); otherwise he charges you with ${s.year >= -103 ? 'treason' : 'violence'} (a trial ${trialWhen(s)})`,
        effect: (s, c) => {
          const h = s.people[String(c.hid)]; done(s);
          if (chance(s, protectChance(s, h))) { s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(h)}, whom ${shortName(player(s))} had raised up, protected him.`); return fx.join('He embraces you at the door and calls you father again, in front of everyone.', fx.dignitas(s, 8), fx.influence(s, 5)); }
          if (!s.player.trial) scheduleTrial(s, { charge: s.year >= -103 ? 'maiestas' : 'vis', prosecutorId: h.id, defendantId: s.playerId, playerRole: 'defendant', strength: 70 });
          log(s, `${shortName(h)} has given up your name to his allies.`, 'bad');
          return `He is gracious at dinner. The next morning he lays a charge of ${s.year >= -103 ? 'treason' : 'violence'} against you himself, in the gentlest words.`;
        } },
      { label: 'Leave for your villa by the sea, and wait.', hint: () => 'Out of his way: influence −6, dignitas −4; nothing worse', effect: (s) => { done(s); return fx.join(imperialNames(s) ? 'You take a ship to your villa, and stay there until they have stopped asking about senators. Nobody has asked about you. Nobody asks about you afterwards either.' : 'You take a ship to your villa and stay there until the lists are posted. Your name is not on them. Your career is.', fx.influence(s, -6), fx.dignitas(s, -4)); } },
    ],
  },
  heir_passed: {
    id: 'heir_passed', image: '📜', title: (s, c) => `${shortName(s.people[String(c.hid)])} Has Risen`,
    text: (s, c) => imperialNames(s) ? `${shortName(s.people[String(c.hid)])}, the boy you turned away, stands near the emperor now, and is asked who is fit for what. He neither harms you nor helps you: when the consulships and the provinces are talked of, he simply does not think of you.` : `${shortName(s.people[String(c.hid)])}, the boy you turned away, is the first man in Rome now. He neither harms you nor helps you: when he hands out the consulships and the provinces, he simply does not see you.`,
    options: [{ label: 'So be it.', hint: () => 'Influence −3', effect: (s) => { done(s); return fx.join('There are worse things than being forgotten by such a man.', fx.influence(s, -3)); } }],
  },
};
Object.assign(EVENTS, EV);
