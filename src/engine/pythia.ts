// Apollo answers at Delphi (review, change 4). The answer cuts both ways: you hear one thing in it, and years afterwards
// something happens and you hear the other. The verses here are of the game's own making and are never passed off as
// attested; what the temple servant tells the visitor about Croesus is (Herodotus 1.53 and 1.91: he would destroy a great
// empire, and it was his own), and that Philip's garlanded bull was thought to be the Persian king (Diodorus 16.91).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { childrenNow, steady, wifeNow } from './intima';
import { hasHeld, log, player, yearLabel } from './util';
import { rel } from './religionState';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
interface Turn { when: (s: GameState, at: Snap) => boolean; says: string }
/** What stood on the day of the answer, so that what comes after can be told from it. */
interface Snap { won: number; lost: number; battles: number; kids: number; wife: number; triumphs: number }
interface Oracle { line: string; fair: string; dark: string; fits: (s: GameState) => boolean; good: Turn; ill: Turn }
const isConsul = (s: GameState) => hasHeld(player(s), 'consul');
export const ORACLES: Record<string, Oracle> = {
  door: { line: 'The door you have knocked at will open; count those who go out by it.', fits: (s) => !!wifeNow(s) || childrenNow(s).length > 0,
    fair: 'an office, or a house that has been shut to you', dark: 'a coffin goes out by a door',
    good: { when: (s, a) => s.stats.electionsWon > a.won, says: 'The door opened: the people gave you what you had asked them for. You thought of the second half of the line, and counted your household at dinner, and they were all there.' },
    ill: { when: (s, a) => childrenNow(s).length < a.kids || (a.wife === 1 && !wifeNow(s)), says: 'You stood in your own hall and watched the bearers go out by the door. The god had told you to count.' } },
  crowd: { line: 'Many voices shall speak your name on one day. Be glad if you are there to hear them.', fits: (s) => s.player.inRome && !player(s).exiled,
    fair: 'an election, or a triumph', dark: 'the crowd at a trial shouts names too, and so does the crowd at a funeral',
    good: { when: (s, a) => s.stats.electionsWon > a.won || s.player.triumphs > a.triumphs, says: 'They shouted your name across the Field of Mars, and you were there to hear it. You had been so sure that it would be the other thing.' },
    ill: { when: (s, a) => !!player(s).exiled || s.stats.electionsLost > a.lost, says: 'Many voices spoke it, and were laughing, or were reading it from a list. You had been glad of that line for years.' } },
  eagle: { line: 'Follow the birds of bronze. They will bring you to the place where a great name ends.', fits: (s) => !player(s).exiled,
    fair: 'the eagles of the legions, and the end of some king', dark: 'it does not say whose name',
    good: { when: (s, a) => s.stats.battlesWon > a.battles, says: 'The eagles went forward, and the other side broke, and on that field a great name came to an end. It was not yours. You looked at your hands for some time.' },
    ill: { when: (s) => !!player(s).exiled || (s.player.trial?.playerRole === 'defendant'), says: 'You had looked for the birds of bronze on a battlefield. They sit on the roof of the court as well, and it was your name that the crier called.' } },
  high: { line: 'He shall sit in the highest seat who has learned to get down from it.', fits: (s) => !isConsul(s),
    fair: 'a consulship', dark: 'every man gets down from it, and some are helped',
    good: { when: isConsul, says: 'You sat down in the ivory chair, and heard the line again, the first half and the second. A consulship is counted in months. You began to count them.' },
    ill: { when: (s, a) => s.stats.electionsLost > a.lost, says: 'The god had said nothing about when. You were given, first, the learning to get down.' } },
};
const PATIENCE = 120;
const snap = (s: GameState): Snap => ({ won: s.stats.electionsWon, lost: s.stats.electionsLost, battles: s.stats.battlesWon, kids: childrenNow(s).length, wife: wifeNow(s) ? 1 : 0, triumphs: s.player.triumphs });

/** The answer for this man in this year: steady, so that asking twice in one season gives one god one voice. */
export function pythiaAnswer(s: GameState): string {
  const open = Object.entries(ORACLES).filter(([id, o]) => o.fits(s) && id !== s.sflags.pythiaLast);
  return (open.length ? open : Object.entries(ORACLES))[Math.floor(steady(s.playerId, s.year, 'pythia') * (open.length || Object.keys(ORACLES).length))][0];
}
/** Called when he has put his question (engine/decisionsMore.ts delphi): the scene in which he makes something of it. */
export function pythiaSpeaks(s: GameState): string {
  const id = pythiaAnswer(s);
  s.pending.push({ eventId: 'pythia_answer', ctx: { o: id } });
  return ORACLES[id].line;
}
/** Each month: has the line come true, one way or the other? The first to happen is what the god meant. */
export function pythiaMonthly(s: GameState): void {
  const id = s.sflags.pythia, o = id ? ORACLES[id] : undefined;
  if (!o || s.gameOver) return;
  const a = JSON.parse(s.sflags.pythiaSnap ?? '{}') as Snap;
  const way = o.ill.when(s, a) ? 'ill' : o.good.when(s, a) ? 'good' : undefined;
  if (way) { if (!s.pending.length) s.pending.push({ eventId: 'pythia_true', ctx: { o: id, way, read: s.sflags.pythiaRead ?? 'none', y: s.flags.pythiaYear ?? s.year } }); return; }
  if (s.stats.monthsPlayed - (s.flags.pythiaAt ?? 0) > PATIENCE) { log(s, `You notice that you have not thought of the Pythia's answer for a year. "${o.line}" It may still be waiting; gods are not pressed for time.`, 'family'); close(s); }
}
function close(s: GameState): void {
  s.sflags.pythiaLast = s.sflags.pythia ?? '';
  for (const k of ['pythia', 'pythiaSnap', 'pythiaRead']) delete s.sflags[k];
  for (const k of ['pythiaAt', 'pythiaYear']) delete s.flags[k];
}
function keep(s: GameState, id: string, read: string): void {
  s.sflags.pythia = id; s.sflags.pythiaRead = read; s.sflags.pythiaSnap = JSON.stringify(snap(s));
  s.flags.pythiaAt = s.stats.monthsPlayed; s.flags.pythiaYear = s.year;
}
const O = (c: Ctx): Oracle => ORACLES[String(c.o)] ?? ORACLES.crowd;
const EV: Record<string, EventDef> = {
  pythia_answer: {
    id: 'pythia_answer', image: '🌿', title: () => 'What the Pythia Said',
    text: (_s, c) => `The mountain stands straight up behind the temple, and there is always water running somewhere. You had bought your cakes, and killed your goat, and it had shivered as it should. You did not see her. You heard a woman's voice, rather hoarse, an ordinary voice; and then a priest came out and gave you a tablet with one line on it:\n\n"${O(c).line}"\n\nYou read it on the steps, and then you read it again. The boy who holds the visitors' cloaks has seen a great many men read tablets there. "Croesus was told that if he crossed the river he would destroy a great empire," he says. "And he did. It was his." He holds out his hand for the coin.`,
    options: [
      { label: 'Take it for a promise.', hint: (_s, c) => `You hear in it ${O(c).fair}. Stress −6; dignitas +1: you let it be known`, effect: (s, c) => { keep(s, String(c.o), 'fair'); return fx.join('By the time you land at Brundisium you have told it at four dinners, and it sounds better at each', fx.stress(s, -6), fx.dignitas(s, 1)); } },
      { label: 'Take it for a warning.', hint: (_s, c) => `You hear something else: ${O(c).dark}. Stress +4; peace with the gods: pietas +3`, effect: (s, c) => { keep(s, String(c.o), 'dark'); const r = rel(s); r.pietas = Math.min(100, r.pietas + 3); return fx.join('You tell nobody. You are kinder to everyone, for a month or so, and they ask one another what is wrong with you', fx.stress(s, 4), 'pietas +3'); } },
      { label: 'Pay an interpreter to tell you what it means.', hint: () => '−300 denarii; learning +1 if there is anything to learn (50%)', blocked: (s) => (s.player.money < 300 ? 'You need 300 denarii' : null), effect: (s, c) => { keep(s, String(c.o), 'paid'); const ok = fx.roll(s, 0.5); return fx.join(`He says that it means ${O(c).fair}. He says next that it might mean this: ${O(c).dark}. That is another hundred`, fx.money(s, -300), ok ? fx.improve(s, 'learning') : ''); } },
    ],
  },
  pythia_true: {
    id: 'pythia_true', image: '🌿', title: () => 'The Line From Delphi', valid: (s, c) => s.sflags.pythia === c.o,
    text: (s, c) => { const o = O(c), way = c.way === 'ill' ? 'ill' : 'good', read = String(c.read);
      const old = s.stats.monthsPlayed - (s.flags.pythiaAt ?? 0) >= 12;
      return `${old ? 'You had not looked at the tablet for a long time. It is in the chest with the seals, and the wax has gone grey.' : 'You take out the tablet again. It is still on top in the chest with the seals, and the wax is fresh.'} ${yearLabel(Number(c.y))}: "${o.line}"\n\n${o[way].says}\n\n${read === 'paid' ? 'The interpreter had it right, both times.' : (read === 'fair') === (way === 'good') ? 'You had read it rightly, on the steps, that first day. It is not much of a comfort to have been right.' : 'You had read it wrongly. Croesus sent back to complain, they say, and was told that he should have asked a second question.'}`; },
    options: [
      { label: 'Keep the tablet.', hint: () => 'Learning +1; stress +2', effect: (s) => { close(s); return fx.join('You put it back under the seals, where your heir will find it and not know what it was', fx.improve(s, 'learning'), fx.stress(s, 2)); } },
      { label: 'Send Apollo a gift, and ask him nothing.', hint: () => '−500 denarii; pietas +4; stress −4', blocked: (s) => (s.player.money < 500 ? 'You need 500 denarii' : null), effect: (s) => { close(s); const r = rel(s); r.pietas = Math.min(100, r.pietas + 4); return fx.join('The ship\'s master asks what he should say it is for. You tell him that the god knows', fx.money(s, -500), 'pietas +4', fx.stress(s, -4)); } },
      { label: 'Melt the wax, and use the tablet for accounts.', hint: () => 'Stress −3; pietas −2', effect: (s) => { close(s); const r = rel(s); r.pietas = Math.max(0, r.pietas - 2); return fx.join('It takes the figures very well', fx.stress(s, -3), 'pietas −2'); } },
    ],
  },
};
Object.assign(EVENTS, EV);
