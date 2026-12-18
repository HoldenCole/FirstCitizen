// The hostage. Beaten peoples gave Rome their chiefs' sons, who were raised in Roman houses and sent home as friends
// of Rome: Juba II grew up in Octavia's household and went home a scholar-king. Arminius served in the legions,
// learned Roman war, and destroyed three of them in the Teutoburg forest. How you raise the boy decides which.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick, randInt } from './rng';
import { log } from './util';
import { makeClientKing, TRIBUTE } from './kings';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const NAMES = ['Segimer', 'Adherbal', 'Tincomarus', 'Cotys', 'Masintha', 'Brigomaglos', 'Indutiomarus', 'Ariobarzanes'];
/** How likely the grown hostage is to stay Rome's friend, by how he was raised. */
export const LOYAL: Record<string, number> = { son: 0.8, guard: 0.45 };
export const RAISE_COST = 5_000;

export function hostageMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length) return;
  const cmd = s.player.command;
  // a war in your province: the beaten tribe offers a chief's son, once per command
  if (cmd?.war && !s.sflags.hostage && !s.flags.hostageCmd && chance(s, 0.02)) {
    s.flags.hostageCmd = 1;
    s.pending.push({ eventId: 'war_hostage', ctx: { name: pick(s, NAMES) } });
    return;
  }
  if (!cmd) delete s.flags.hostageCmd;
  // the years in your house: two moments that move him toward Rome or away
  const stage = s.flags.hostageStage ?? 0;
  if (s.sflags.hostage && stage < 2 && s.year - (s.flags.hostageFrom ?? s.year) >= (stage === 0 ? 2 : 5) && s.year < (s.flags.hostageDue ?? 1e9) && chance(s, 0.08)) {
    s.flags.hostageStage = stage + 1;
    s.pending.push({ eventId: stage === 0 ? 'hostage_letter' : s.sflags.hostageWay === 'son' ? 'hostage_toga' : 'hostage_plea', ctx: { name: s.sflags.hostage } });
    return;
  }
  if (s.sflags.hostage && s.year >= (s.flags.hostageDue ?? 1e9)) {
    const loyal = chance(s, loyalty(s));
    s.sflags.hostageWas = s.sflags.hostageWay ?? 'guard';
    s.pending.push({ eventId: loyal ? 'hostage_friend' : 'hostage_turns', ctx: { name: s.sflags.hostage } });
    delete s.sflags.hostage; delete s.sflags.hostageWay; delete s.flags.hostageDue; delete s.flags.hostageLoyal; delete s.flags.hostageStage; delete s.flags.hostageFrom;
  }
}

function keep(s: GameState, c: Record<string, unknown>, way: 'son' | 'guard'): void {
  s.sflags.hostage = String(c.name);
  s.sflags.hostageWay = way;
  s.flags.hostageDue = s.year + randInt(s, 8, 12);
  s.flags.hostageFrom = s.year;
  s.flags.hostageLoyal = LOYAL[way];
}
/** His chance of going home Rome's friend: set by how he was raised, then moved by the years in your house. */
export const loyalty = (s: GameState) => Math.min(0.95, Math.max(0.1, s.flags.hostageLoyal ?? LOYAL[s.sflags.hostageWay ?? 'guard'] ?? 0.45));
/** "45% → 55%"; at the bounds it says the chance stays where it is rather than printing "95% → 95%" */
const change = (from: number, to: number) => (pct(from) === pct(to) ? `stays ${pct(from)}` : `${pct(from)} → ${pct(to)}`);
const shift = (s: GameState, d: number) => { const a = loyalty(s); s.flags.hostageLoyal = Math.min(0.95, Math.max(0.1, a + d)); return `his chance of going home Rome's friend ${change(a, loyalty(s))}`; };
const moved = (s: GameState, d: number) => `his chance of going home Rome's friend ${change(loyalty(s), Math.min(0.95, Math.max(0.1, loyalty(s) + d)))}`;

const EV: Record<string, EventDef> = {
  hostage_letter: {
    id: 'hostage_letter', image: '✉️', title: () => 'A Letter from Home',
    valid: (s) => !!s.sflags.hostage,
    text: (_s, c) => `A trader from the north brings a letter in a rough hand, for ${String(c.name)}, from his father the chief. Your steward has already opened it. The father asks whether the Romans beat him, whether he still remembers his gods, and whether he still remembers his father.`,
    options: [
      { label: 'Give it to the boy, and let him answer as he likes.', hint: (s) => moved(s, 0.08), effect: (s, c) => fx.join(`${String(c.name)} reads it three times, and writes back for a week`, shift(s, 0.08)) },
      { label: 'Give it to him, and write to the chief yourself beside his answer.', hint: (s) => `${moved(s, 0.05)}; dignitas +2, for a Roman who writes to kings`, effect: (s) => fx.join('You tell a chief in his own forests that his son is well, and learning, and safe. It is the kind of letter a patron of kings writes', shift(s, 0.05), fx.dignitas(s, 2)) },
      { label: 'Burn it. He is Roman now, or should be.', hint: (s) => moved(s, -0.12), effect: (s, c) => fx.join(`The letter goes into the brazier. ${String(c.name)} never learns his father wrote, or perhaps he does`, shift(s, -0.12)) },
    ],
  },
  hostage_toga: {
    id: 'hostage_toga', image: '🧥', title: (_s, c) => `${String(c.name)} and the Toga`,
    valid: (s) => !!s.sflags.hostage,
    text: (_s, c) => `${String(c.name)} is nearly a man. At the Liberalia the boys of his age put on the toga of manhood, and he asks if he may too: go up to the Capitol with them, his name written in the roll. Old men at your table say a chief's son in a toga is a joke, or a danger.`,
    options: [
      { label: 'Let him put on the toga with the Roman boys.', hint: (s) => `−1,000 denarii for the feast; ${moved(s, 0.12)}; dignitas −1, for the old men mutter`, effect: (s, c) => fx.join(`${String(c.name)} walks up the Capitol in white, and does not look at anyone, and is happier than you have seen him`, fx.money(s, -1_000), shift(s, 0.12), fx.dignitas(s, -1)) },
      { label: 'Refuse him, kindly. Some things are for Romans.', hint: (s) => moved(s, -0.15), effect: (s, c) => fx.join(`${String(c.name)} says he understands. He is quieter after that`, shift(s, -0.15)) },
    ],
  },
  hostage_plea: {
    id: 'hostage_plea', image: '🚪', title: (_s, c) => `${String(c.name)} Asks for Your Door`,
    valid: (s) => !!s.sflags.hostage,
    text: (_s, c) => `${String(c.name)} has grown up behind a guarded door on the Aventine. Your freedman says he has taught himself to read Latin from the street-signs, and asks, through him, to study in your house with proper tutors.`,
    options: [
      { label: 'Bring him into your house, with tutors.', hint: (s) => `−2,000 denarii; ${moved(s, 0.2)}`, effect: (s, c) => { s.sflags.hostageWay = 'son'; return fx.join(`${String(c.name)} arrives with everything he owns in one bag`, fx.money(s, -2_000), shift(s, 0.2)); } },
      { label: 'Keep the guard on the door.', hint: (s) => moved(s, -0.05), effect: (s, c) => fx.join(`${String(c.name)} is told no. The guard reports that he has stopped asking for books`, shift(s, -0.05)) },
    ],
  },
  war_hostage: {
    id: 'war_hostage', image: '🧒', title: () => 'A Chief’s Son',
    text: (_s, c) => `The beaten chiefs come to your tent to give hostages for their good faith. Among them is ${String(c.name)}, the paramount chief’s son, perhaps nine years old, who looks at your lictors without blinking. By custom he goes to Rome, and to your house.`,
    options: [
      { label: 'Raise him as a son of your house: tutors, the toga, the Greek poets.', hint: () => `−${RAISE_COST.toLocaleString()} denarii; in 8–12 years he goes home, ${pct(LOYAL.son)} a friend of Rome`,
        blocked: (s) => (s.player.money < RAISE_COST ? `You need ${RAISE_COST.toLocaleString()} denarii` : null),
        effect: (s, c) => { keep(s, c, 'son'); return fx.join(`${String(c.name)} rides south with your baggage, asking the names of everything`, fx.money(s, -RAISE_COST)); } },
      { label: 'Keep him under guard, as a hostage should be kept.', hint: () => `Free; in 8–12 years he goes home, ${pct(LOYAL.guard)} a friend of Rome`,
        effect: (s, c) => { keep(s, c, 'guard'); return `${String(c.name)} is lodged with a freedman on the Aventine, with a guard at the door`; } },
      { label: 'Refuse him. Rome trusts its legions, not boys.', hint: () => 'Dignitas +1; no hostage', effect: (s) => fx.join('The chiefs take the boy home, puzzled', fx.dignitas(s, 1)) },
    ],
  },
  hostage_friend: {
    id: 'hostage_friend', image: '👑', title: (_s, c) => `${String(c.name)} Goes Home`,
    text: (s, c) => `${String(c.name)}, the boy from the war, is a man now. ${s.sflags.hostageWas === 'son' ? 'He quotes Menander and wears the toga better than your nephews, and when he comes to say goodbye he calls you father' : 'He grew up behind a guarded door, and speaks Latin with care; but he remembers who fed him and taught him, and comes to say goodbye'}. His father is dead, and his people want him.`,
    options: [
      { label: 'Send him home to rule as Rome’s friend.', hint: (s) => `Clients +8; dignitas +4${!s.sflags.kingClient && (s.era === 'republic' || s.era === 'crisis') ? `; he becomes your client king: ${TRIBUTE.toLocaleString()} denarii in gifts each January, and he will need you to speak for him in the Senate` : ''}`, effect: (s, c) => { log(s, `${String(c.name)}, raised in your house, rules his people as a friend of Rome.`, 'good'); const k = makeClientKing(s, String(c.name), 'the tribes beyond the frontier'); return fx.join('He rules his people as a friend of the Roman people, and of you', fx.clients(s, 8), fx.dignitas(s, 4), k ? 'he is your client king now: gifts each January, and a claim on your voice in the Senate' : ''); } },
      { label: 'Keep him in Rome, in your following.', hint: () => 'Clients +3; influence +5', effect: (s) => { s.player.influence += 5; return fx.join('He stays, and his people send gifts to your house each year', fx.clients(s, 3), 'influence +5'); } },
    ],
  },
  hostage_turns: {
    id: 'hostage_turns', image: '🔥', title: (_s, c) => `${String(c.name)}’s Revenge`,
    text: (_s, c) => `${String(c.name)}, the hostage you brought home, went back to his people last spring. This winter he led them over the frontier. He knows how a legion marches, because he learned it in Rome; two cohorts were caught in a forest and none came back. In the Forum they ask who raised him.`,
    options: [
      { label: 'Say nothing, and let it pass.', hint: () => 'Dignitas −8; popularity −4', effect: (s, c) => { log(s, `${String(c.name)}, raised in your house, has turned on Rome.`, 'bad'); return fx.join('Your name is spoken alongside his for a season', fx.dignitas(s, -8), fx.popularity(s, -4)); } },
      { label: 'Denounce him in the Senate as a traitor to the house that raised him.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 9))}: the shame is his, not yours (dignitas −2 only). If it fails: dignitas −10`,
        effect: (s) => (chance(s, fx.checkChance(s, 'oratory', 9)) ? fx.join('Your fury wins the House: the shame is his, not yours', fx.dignitas(s, -2)) : fx.join('The fathers hear a man excusing himself', fx.dignitas(s, -10))) },
    ],
  },
};
Object.assign(EVENTS, EV);
