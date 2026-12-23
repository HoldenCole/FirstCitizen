// The boyhood oath. The boys you swore brotherhood with on the Aventine steps come back as men, each once, with the
// memory of that oath and something to ask of it: a ruined friend's plea for money, a place on your staff, or (for
// a man grown too great) the one friend left who will tell him the truth.
import { isWard } from './childState';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { remembered } from './amiciPueri';
import { addOpinion, addRelation, age, log, player, shortName } from './util';
import { isGreat } from './greatness';
import { andList } from './valetudoState';
import * as fx from './effects';
import { addBond, bondsWith, breach, dissolve } from './bonds';

/** For a friend of a game saved before each had a way of his own (engine/amiciPueri.ts). */
const MEMORIES = [
  'the fig you stole together from the priest\'s garden, and the oath you swore on it',
  'the day you both fell in the Tiber and pulled each other out',
  'the dog-cart chariot race down the Clivus that broke his arm and your nose',
  'the night you hid together from his father\'s beating in the temple of Saturn',
];
const friends = (s: GameState): Person[] => (s.player.friends ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !p.exiled);
const loan = (s: GameState) => Math.round(Math.max(5_000, s.player.money * 0.08) / 500) * 500;

export function boyhoodMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver) return;
  if (s.flags.oathLoanBack !== undefined && s.flags.oathLoanBack < s.year) {
    const sum = s.flags.oathLoanSum ?? 0; const who = s.sflags.oathLoanTo ? s.people[s.sflags.oathLoanTo] : undefined;
    delete s.flags.oathLoanBack; delete s.flags.oathLoanSum; delete s.sflags.oathLoanTo;
    if (who && !who.alive) log(s, `The bond your boyhood friend signed dies with him. His heirs do not acknowledge it, and you would look a vulture to press them.`, 'event');
    else if (chance(s, 0.25)) log(s, `January comes and your boyhood friend does not. The bond is worth what a ruined man's word is worth. You lose the ${sum.toLocaleString()} denarii you were owed.`, 'bad');
    else log(s, fx.join('Your boyhood friend repays his bond, to the day', fx.money(s, sum)), 'good');
  }
  // at the toga of manhood the boys swear the oath: from now on it is a bond (engine/bonds.ts)
  if (!s.flags.oathSworn && age(s, pc) >= 16 && !isWard(s) && friends(s).length) {
    s.flags.oathSworn = 1;
    for (const f of friends(s)) addBond(s, 'amicitia', f.id, 'the oath you swore as boys');
    log(s, `On the day you put on the toga of manhood, ${andList(['you', ...friends(s).map(shortName)])} swear the old oath on the altar of the household gods: to stand by each other, whatever comes.`, 'family');
  }
  if (pc.exiled || age(s, pc) < 25 || s.pending.length) return;
  const fresh = friends(s).filter((f) => !s.flags[`oath_${f.id}`]);
  if (!fresh.length || s.stats.monthsPlayed - (s.flags.oathAt ?? -99) < 36 || !chance(s, 0.03)) return;
  const f = pick(s, fresh);
  s.flags[`oath_${f.id}`] = 1;
  s.flags.oathAt = s.stats.monthsPlayed;
  const kind = isGreat(s) ? 'truth' : s.player.command && !(s.player.command.staff ?? []).includes(f.id) ? 'staff' : 'ruin';
  s.pending.push({ eventId: `oath_${kind}`, ctx: { fid: f.id, memory: remembered(s, f.id) ?? pick(s, MEMORIES) } });
}

const fr = (s: GameState, c: Record<string, unknown>) => s.people[String(c.fid)];
const valid = (s: GameState, c: Record<string, unknown>) => !!fr(s, c)?.alive;
const opening = (s: GameState, c: Record<string, unknown>) => {
  const f = fr(s, c), a = Math.min(age(s, f), age(s, player(s)));
  const now = a >= 45 ? 'He is grey at the temples now, as you are, but when he smiles' : a >= 34 ? 'He has a line on each side of his mouth now, and so have you, but when he smiles' : 'He has a man\'s jaw now, and a man\'s beard to shave, but when he smiles';
  return `${shortName(f)} comes in the evening, when your callers have gone. ${now} you remember ${String(c.memory)}.`;
};

const EV: Record<string, EventDef> = {
  oath_ruin: {
    id: 'oath_ruin', image: '🤝', title: (s, c) => `${shortName(fr(s, c))} Remembers an Oath`, valid,
    text: (s, c) => `${opening(s, c)} He is ruined: a ship lost, a bad loan, a creditor who will not wait. He would not ask anyone else. He asks for ${loan(s).toLocaleString()} denarii, and says you need never mention it again.`,
    options: [
      { label: 'Give it to him. An oath is an oath.', hint: (s) => `−${loan(s).toLocaleString()} denarii; his opinion +25; his house +10; one of his clients becomes yours (clients +3); he owes you (beneficium)`,
        blocked: (s) => (s.player.money < loan(s) ? 'You do not have it to give.' : null),
        effect: (s, c) => { const f = fr(s, c); addOpinion(f, 25, 'You kept the boyhood oath when he was ruined'); addBond(s, 'amicitia', f.id, 'the boyhood oath, kept in his ruin'); addBond(s, 'beneficium', f.id, 'you saved him from ruin'); addRelation(s, f.familyId, 10); return fx.join(`${shortName(f)} cannot speak. He grips your arm the way he did when you were nine`, fx.money(s, -loan(s)), fx.clients(s, 3)); } },
      { label: 'Lend it, at interest, with a written bond.', hint: (s) => `−${loan(s).toLocaleString()} denarii now; he repays it next January with a tenth more (25% he defaults; nothing if he dies first). His opinion −15, and he is no longer the friend who canvasses for you: you made a brother into a debtor`,
        blocked: (s) => (s.player.money < loan(s) ? 'You do not have it to lend.' : null),
        effect: (s, c) => { const f = fr(s, c); dissolve(s, f.id, 'amicitia'); addOpinion(f, -15, 'You lent him money at interest'); s.player.friends = (s.player.friends ?? []).filter((id) => id !== f.id); s.flags.oathLoanBack = s.year; s.sflags.oathLoanTo = f.id; s.flags.oathLoanSum = Math.round(loan(s) * 1.1); return fx.join(`He signs the bond without looking at it. "Of course," he says. "Of course."`, fx.money(s, -loan(s))); } },
      { label: 'Refuse him.', hint: (s, c) => (bondsWith(s, String(c.fid)).length ? 'His opinion −30: the oath is broken (his house −15, dignitas −4, pietas −6, your other sworn friends −5), and he will not be at your side again' : 'His opinion −30, and he will not be at your side again'),
        effect: (s, c) => { const f = fr(s, c); const br = breach(s, f.id, 'you refused him in his ruin'); addOpinion(f, br ? -5 : -30, 'You broke the boyhood oath'); s.player.friends = (s.player.friends ?? []).filter((id) => id !== f.id); return br ? fx.join(`You are sorry; you have expenses of your own. He goes`, br) : `You are sorry. You have expenses of your own. He goes, and you are not friends any more.`; } },
    ],
  },
  oath_staff: {
    id: 'oath_staff', image: '🤝', title: (s, c) => `${shortName(fr(s, c))} Asks to Serve`,
    text: (s, c) => `${opening(s, c)} He has heard you have an army. He has never commanded anything but a dinner, he admits, but he wants to serve under you, the way you always said you would, when you were boys and played at war.`,
    options: [
      { label: 'Take him onto your staff.', hint: () => 'He joins your legates; his opinion +20; his house +8',
        effect: (s, c) => { const f = fr(s, c); const cmd = s.player.command!; cmd.staff = [...(cmd.staff ?? []), f.id]; addOpinion(f, 20, 'You took him onto your staff'); addBond(s, 'fides', f.id, 'you took him onto your staff'); addRelation(s, f.familyId, 8); return `${shortName(f)} rides out to join you with a new sword and an old cloak`; } },
      { label: 'Tell him gently that war is not a game.', hint: () => 'His opinion −8',
        effect: (s, c) => { addOpinion(fr(s, c), -8, 'You would not take him onto your staff'); return 'He laughs, and says you were always the serious one'; } },
    ],
    valid: (s, c) => valid(s, c) && !!s.player.command,
  },
  oath_truth: {
    id: 'oath_truth', image: '🕯', title: (s, c) => `${shortName(fr(s, c))} Tells You the Truth`, valid,
    text: (s, c) => `${opening(s, c)} He has come because no one else will say it. The men around you say only what you want to hear. In the city they call you a king behind your back. He asks you, by that oath, to remember that you were once a boy like him, and that Rome has killed men for less than what they say of you.`,
    options: [
      { label: 'Listen to him, and change course.', hint: () => 'The boni stop combining against you; Optimates +6; dignitas −2; his opinion +15',
        effect: (s, c) => { addOpinion(fr(s, c), 15, 'You listened when he told you the truth'); delete s.flags.boniUntil; return fx.join('You dismiss half your flatterers the next morning, and go to the Senate as a senator', fx.standing(s, 'optimates', 6), fx.dignitas(s, -2)); } },
      { label: 'Thank him, and change nothing.', hint: () => 'His opinion −10',
        effect: (s, c) => { addOpinion(fr(s, c), -10, 'You heard him out, and changed nothing'); return 'You embrace him at the door. He looks at you as if for the last time'; } },
      { label: 'Throw him out of your house.', hint: (s, c) => `${bondsWith(s, String(c.fid)).length ? 'His opinion −40 and the oath is broken (his house −15, dignitas −4, pietas −6, your other sworn friends −5)' : 'His opinion −15'}; he leaves your friends, and 50% his house goes over to your enemies (−20)`,
        effect: (s, c) => { const f = fr(s, c); const br = breach(s, f.id, 'you threw him out for telling the truth'); addOpinion(f, -15, 'You threw him out for telling the truth'); s.player.friends = (s.player.friends ?? []).filter((id) => id !== f.id); if (chance(s, 0.5)) { addRelation(s, f.familyId, -20); return fx.join(`${shortName(f)} goes straight to the house of your enemies (his house −20)`, br); } return fx.join(`${shortName(f)} goes home, and does not come back`, br); } },
    ],
  },
};
Object.assign(EVENTS, EV);
