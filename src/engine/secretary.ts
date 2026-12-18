// The secretary. Cicero's Tiro was a slave born in his house who invented a shorthand, nursed through fevers by
// letters from his master, freed at last, and who outlived him to publish his letters and jokes. A Roman's words
// passed through such a man's hands, so his loyalty could be bought. The arc: a learned slave in the house; his
// fever on a journey; his freedom; an enemy's purse for your letters; and, after your death, the letters published.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, age, log, player, shortName } from './util';
import * as fx from './effects';

const NAMES = ['Tiro', 'Philotimus', 'Dionysius', 'Alexis', 'Laurea', 'Eros', 'Hilarus', 'Acastus'];
export const loyal = (s: GameState): number => s.flags.secLoyal ?? 60;
const shift = (s: GameState, d: number): string => { const b = loyal(s); s.flags.secLoyal = clamp(b + d, 0, 100); const g = Math.round(loyal(s) - b); return g ? `${sec(s)}'s loyalty ${g > 0 ? '+' : '−'}${Math.abs(g)} → ${Math.round(loyal(s))}%.` : ''; };
export const sec = (s: GameState): string => s.sflags.secretary ?? 'your secretary';
export const hasSecretary = (s: GameState): boolean => !!s.sflags.secretary;
/** the desk is empty: a new secretary may be offered in time */
function vacate(s: GameState): void {
  delete s.sflags.secretary; delete s.sflags.secMaster;
  for (const k of ['secFreed', 'secWill', 'secLoyal', 'secAsked', 'secFever', 'secOffered', 'secSince'] as const) delete s.flags[k];
}
const freed = (s: GameState) => s.flags.secFreed === 1;
const since = (s: GameState) => s.stats.monthsPlayed - (s.flags.secAt ?? 0);
const pend = (s: GameState, id: string, ctx: Record<string, string | number> = {}) => { s.flags.secAt = s.stats.monthsPlayed; s.pending.push({ eventId: id, ctx }); };
export const SELL = 8_000;
export const REWARD = 2_000;

function enemy(s: GameState): Person | undefined {
  const pool = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.opinion <= -15);
  return pool.length ? pick(s, pool) : undefined;
}

export function secretaryMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  let retireAfter = false;
  // the master is dead: the freedman publishes his letters, and serves the son (a little less warmly)
  if (s.sflags.secMaster && s.sflags.secMaster !== s.playerId) {
    const old = s.people[s.sflags.secMaster];
    s.sflags.secMaster = s.playerId;
    if (old && !old.alive && hasSecretary(s)) {
      if ((freed(s) || s.flags.secWill === 1) && loyal(s) >= 50) {
        s.flags.secFreed = 1; // freed by the will, as most were
        s.families[s.playerFamilyId].prestige += 8;
        pc.dignitas += 5;
        s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${sec(s)}, freedman of ${shortName(old)}, published his letters in sixteen books.`);
        retireAfter = true; // the work of his life done, he goes to the farm his master left him
        log(s, `${sec(s)}${s.flags.secWill === 1 ? ', freed by the will,' : ''} gathers the letters of ${shortName(old)} and publishes them, and a book of his jokes besides. Rome reads ${shortName(old)} as he talked. (House prestige +8; your dignitas +5)`, 'good');
      } else if (loyal(s) < 30) {
        pc.dignitas -= 5;
        log(s, `${sec(s)} sells the private letters of ${shortName(old)} to his enemies; the worst of them are read aloud in the Forum. (Your dignitas −5)`, 'bad');
        delete s.sflags.secretary;
        return;
      }
      if (retireAfter) { log(s, `${sec(s)} retires to a farm in the Sabine hills. You will need a new hand for your letters.`, 'family'); vacate(s); return; }
      shift(s, -10);
    }
  }
  // he grows old too: after twenty years at the desk, death may take him in any month
  if (hasSecretary(s)) {
    s.flags.secSince ??= s.year;
    if (s.year - s.flags.secSince >= 20 && chance(s, 0.005)) { log(s, `${sec(s)}, who wrote your letters for ${s.year - s.flags.secSince} years, has died at his desk. You find his last draft finished, and sealed.`, 'family'); vacate(s); return; }
  }
  if (s.pending.length || pc.exiled) return;
  if (!hasSecretary(s)) {
    if (age(s, pc) >= 24 && s.player.money >= 10_000 && !s.flags.secOffered && chance(s, 0.01)) { s.flags.secOffered = 1; pend(s, 'sec_slave', { name: pick(s, NAMES) }); }
    return;
  }
  if (!s.sflags.secMaster) s.sflags.secMaster = s.playerId;
  if (!s.flags.secFever && since(s) >= 24 && !s.player.inRome && chance(s, 0.05)) { s.flags.secFever = 1; pend(s, 'sec_fever'); return; }
  if (!freed(s) && !s.flags.secAsked && since(s) >= 36 && chance(s, 0.03)) { s.flags.secAsked = 1; pend(s, 'sec_freedom'); return; }
  const busy = !!s.player.candidacy || !!s.player.trial;
  if (busy && since(s) >= 24 && chance(s, 0.04)) { const e = enemy(s); if (e) pend(s, chance(s, loyal(s) / 100) ? 'sec_bribe' : 'sec_leak', { eid: e.id }); }
}

const EV: Record<string, EventDef> = {
  sec_slave: {
    id: 'sec_slave', image: '✍', title: (_s, c) => `${c.name}, Who Writes Faster Than You Speak`,
    text: (_s, c) => `Your steward brings you a house-born slave, ${c.name}, the son of your father's cook. He reads Greek, keeps accounts, and has invented signs of his own to take down a speech as fast as it is spoken. "He is wasted on the ledgers," says the steward.`,
    options: [
      { label: 'Make him your secretary.', hint: () => 'He writes your letters and speeches; his loyalty starts at 60%', effect: (s, c) => { s.sflags.secretary = String(c.name); s.flags.secLoyal = 60; s.sflags.secMaster = s.playerId; return `${c.name} moves his stool into your study. From now on every letter you write passes through his hands.`; } },
      { label: 'Sell him to a bookseller.', hint: () => `+${SELL.toLocaleString()} denarii`, effect: (s, c) => fx.join(fx.money(s, SELL), `${c.name} goes to copy Greek novels in the Argiletum.`) },
    ],
  },
  sec_fever: {
    id: 'sec_fever', image: '🤒', title: (s) => `${sec(s)} Has a Fever`,
    text: (s) => `On the road, ${sec(s)} falls sick with a fever and cannot go on. A town physician says he may live if he rests a month. Your business will not wait a month.`,
    options: [
      { label: 'Leave him with a physician, and write to him.', hint: () => '−1,500 denarii; loyalty +10', blocked: (s) => (s.player.money < 1_500 ? 'Not enough money' : null),
        effect: (s) => fx.join(fx.money(s, -1_500), `You write to him every day: "Your services to me are beyond counting, but I count your health above them."`, shift(s, 10)) },
      { label: 'Wait with him until he is well.', hint: () => 'Loyalty +20; influence −3 (your business goes undone)', effect: (s) => fx.join('You sit by his bed and read him Menander.', shift(s, 20), fx.influence(s, -3)) },
      { label: 'Leave him and go on.', hint: () => 'Loyalty −15', effect: (s) => fx.join('He catches you up a month later, thinner, and says nothing about it.', shift(s, -15)) },
    ],
  },
  sec_freedom: {
    id: 'sec_freedom', image: '🎩', title: (s) => `${sec(s)} Asks for His Freedom`,
    text: (s) => `${sec(s)} has served you for years. Tonight he asks, very correctly, whether he might one day wear the cap of a freedman. Freed, he would take your name, owe you duties as his patron, and bring his own friends into your clientela.`,
    options: [
      { label: 'Free him before the praetor.', hint: () => 'Loyalty +20; clients +3; he can publish your letters when you die', effect: (s) => { s.flags.secFreed = 1; return fx.join(`The praetor's rod touches his shoulder. ${sec(s)} is a Roman citizen and your freedman.`, shift(s, 20), fx.clients(s, 3)); } },
      { label: '"In time." Promise it in your will.', hint: () => 'Loyalty −10; freed at your death, and he may still publish your letters if loyal (50%+)', effect: (s) => { s.flags.secWill = 1; return fx.join('He thanks you. He has heard that promise made to other men.', shift(s, -10)); } },
      { label: 'Refuse.', hint: () => 'Loyalty −25', effect: (s) => fx.join('"Of course, master."', shift(s, -25)) },
    ],
  },
  sec_bribe: {
    id: 'sec_bribe', image: '💰', title: (s) => `${sec(s)} Was Offered a Purse`,
    text: (s, c) => { const e = s.people[String(c.eid)]; return `${sec(s)} comes to you white-faced. One of ${e ? shortName(e) : 'your enemy'}'s men offered him ten thousand denarii for copies of your letters. He refused, and came straight to you.`; },
    valid: (s, c) => !!s.people[String(c.eid)]?.alive && hasSecretary(s),
    options: [
      { label: 'Reward him.', hint: () => `−${REWARD.toLocaleString()} denarii; loyalty +10`, blocked: (s) => (s.player.money < REWARD ? 'Not enough money' : null), effect: (s) => fx.join(fx.money(s, -REWARD), shift(s, 10)) },
      { label: 'Have him sell them forged letters.', hint: (s) => `Intrigue check ${Math.round(fx.checkChance(s, 'intrigue', 9) * 100)}%: your enemy reads a forgery aloud and is laughed at (his dignitas −10, your dignitas +3), or he sees through it (his opinion −10)`,
        effect: (s, c) => {
          const e = s.people[String(c.eid)];
          if (fx.roll(s, fx.checkChance(s, 'intrigue', 9))) { e.dignitas = Math.max(0, e.dignitas - 10); return fx.join(`${shortName(e)} reads your "secret letter" in the Senate. It is a recipe for fish sauce. His dignitas −10.`, fx.dignitas(s, 3)); }
          addOpinion(e, -10, 'you tried to fool him'); return `${shortName(e)} sees through it. His opinion −10.`;
        } },
      { label: 'Confront your enemy in the Forum.', hint: () => 'Dignitas +2; his opinion −10', effect: (s, c) => { const e = s.people[String(c.eid)]; addOpinion(e, -10, 'you named him a briber of slaves'); return fx.join(`You tell the Forum that ${shortName(e)} bribes other men's secretaries.`, fx.dignitas(s, 2)); } },
    ],
  },
  sec_leak: {
    id: 'sec_leak', image: '📜', title: () => 'Your Letters, Read Aloud',
    text: (s, c) => { const e = s.people[String(c.eid)]; return `${e ? shortName(e) : 'An enemy'} reads one of your private letters to a crowd in the Forum: what you really think of the voters, and of half the Senate. Only one man had copies. ${sec(s)} will not meet your eye.`; },
    valid: (s, c) => !!c.eid && hasSecretary(s),
    options: [
      { label: 'Sell him to the mines.', labelFn: (s) => (freed(s) ? 'Drive him from your house.' : 'Sell him to the mines.'), hint: () => 'You lose your secretary; dignitas −4, popularity −4', effect: (s) => { const n = sec(s); delete s.sflags.secretary; delete s.flags.secFreed; delete s.flags.secWill; return fx.join(`${n} is gone by morning.`, fx.dignitas(s, -4), fx.popularity(s, -4)); } },
      { label: 'Forgive him, and watch him.', hint: () => 'Dignitas −4, popularity −4; his loyalty +15', effect: (s) => fx.join('He weeps. Perhaps he means it.', fx.dignitas(s, -4), fx.popularity(s, -4), shift(s, 15)) },
    ],
  },
};
Object.assign(EVENTS, EV);
