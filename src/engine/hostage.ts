// The hostage. Beaten peoples gave Rome their chiefs' sons, who were raised in Roman houses and sent home as friends
// of Rome: Juba II grew up in Octavia's household and went home a scholar-king. Arminius served in the legions,
// learned Roman war, and destroyed three of them in the Teutoburg forest. How you raise the boy decides which.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick, randInt } from './rng';
import { log, player } from './util';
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
  if (s.sflags.hostage && s.year >= (s.flags.hostageDue ?? Infinity) && !player(s).exiled) {
    const loyal = chance(s, LOYAL[s.sflags.hostageWay ?? 'guard'] ?? 0.45);
    s.sflags.hostageWas = s.sflags.hostageWay ?? 'guard';
    s.pending.push({ eventId: loyal ? 'hostage_friend' : 'hostage_turns', ctx: { name: s.sflags.hostage } });
    delete s.sflags.hostage; delete s.sflags.hostageWay; delete s.flags.hostageDue;
  }
}

function keep(s: GameState, c: Record<string, unknown>, way: 'son' | 'guard'): void {
  s.sflags.hostage = String(c.name);
  s.sflags.hostageWay = way;
  s.flags.hostageDue = s.year + randInt(s, 8, 12);
}

const EV: Record<string, EventDef> = {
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
      { label: 'Send him home to rule as Rome’s friend.', hint: () => 'Clients +8; dignitas +4', effect: (s, c) => { log(s, `${String(c.name)}, raised in your house, rules his people as a friend of Rome.`, 'good'); return fx.join('He rules his people as a friend of the Roman people, and of you', fx.clients(s, 8), fx.dignitas(s, 4)); } },
      { label: 'Keep him in Rome, in your following.', hint: () => 'Clients +3; influence +5', effect: (s) => { s.player.influence += 5; return fx.join('He stays, and his people send gifts to your house each year', fx.clients(s, 3), 'influence +5'); } },
    ],
  },
  hostage_turns: {
    id: 'hostage_turns', image: '🔥', title: (_s, c) => `${String(c.name)}’s Revenge`,
    text: (_s, c) => `${String(c.name)}, the hostage you brought home, went back to his people last spring. This winter he led them over the frontier. He knows how a legion marches, because he learned it in Rome; two cohorts were caught in a forest and none came back. In the Forum they ask who raised him.`,
    options: [
      { label: 'Say nothing, and let it pass.', hint: () => 'Dignitas −8; popularity −4', effect: (s, c) => { log(s, `${String(c.name)}, raised in your house, has turned on Rome.`, 'bad'); return fx.join('Your name is spoken alongside his for a season', fx.dignitas(s, -8), fx.popularity(s, -4)); } },
      { label: 'Denounce him in the Senate as a traitor to the house that raised him.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 9))}: dignitas −2 only. If it fails: dignitas −10`,
        effect: (s) => (chance(s, fx.checkChance(s, 'oratory', 9)) ? fx.join('Your fury wins the House: the shame is his, not yours', fx.dignitas(s, -2)) : fx.join('The fathers hear a man excusing himself', fx.dignitas(s, -10))) },
    ],
  },
};
Object.assign(EVENTS, EV);
