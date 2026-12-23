// The lustrum. Once in each censorship the censors sit on the Campus and every senator comes before them to declare
// his fortune and answer for his life: his debts, his luxury, his bribes. Against a man they find unworthy they set
// the nota, the censor's mark, and strike him from the Senate roll until the people elect him again. One censor is
// stricter than the other, and may be your enemy.
import { falls } from './vitaeState';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { addOpinion, player, shortName } from './util';
import { chance, clamp } from './rng';
import { OFFICES } from '../data/offices';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const DINNER = 15_000;
const censors = (s: GameState): Person[] => (s.magistrates.censor ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && p.id !== s.playerId);
/** The stricter censor: the one who likes you least. */
const strict = (s: GameState) => censors(s).sort((a, b) => a.opinion - b.opinion)[0];
const colleague = (s: GameState) => censors(s).sort((a, b) => a.opinion - b.opinion)[1];

/** What counts against you, each with its weight, so the event can say why. */
export function notaReasons(s: GameState): [string, number][] {
  const out: [string, number][] = [['Every senator runs some risk', 0.04]];
  const debts = s.player.debts?.length ?? 0;
  if (debts) out.push([`${debts} debt${debts > 1 ? 's' : ''} to great men`, debts * 0.07]);
  if (s.player.money < 0) out.push(['You are insolvent', 0.15]);
  if (s.player.style === 'splendid') out.push(['Your splendid household', 0.1]);
  if (s.player.bribeRisk >= 20) out.push(['Talk of bought votes', Math.min(0.15, s.player.bribeRisk / 200)]);
  const c = strict(s);
  if (c && c.opinion <= -20) out.push([`${shortName(c)} is your enemy`, 0.15]);
  if (c && c.opinion >= 20) out.push([`${shortName(c)} is your friend`, -0.08]);
  if (s.flags.censorDined === s.year) out.push(['You dined the censor', -0.1]);
  return out;
}
export const notaRisk = (s: GameState) => clamp(notaReasons(s).reduce((a, [, n]) => a + n, 0), 0.02, 0.85);
const hideFound = (s: GameState) => ((strict(s)?.opinion ?? 0) < 0 ? 0.4 : 0.25);
const appealOdds = (s: GameState) => clamp(0.3 + (colleague(s)?.opinion ?? 0) / 150, 0.1, 0.8);

export function censusMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.month !== 3 || !pc.senator || pc.exiled || !s.player.inRome || s.pending.length || !strict(s)) return; // the roll is read in Rome
  const key = s.flags.lastCensorElection ?? s.year;
  if (s.flags.lustrumFor === key) return;
  s.flags.lustrumFor = key;
  s.pending.push({ eventId: 'lustrum', ctx: { cid: strict(s)!.id } });
}

function judge(s: GameState, risk: number, what: string): string {
  if (!chance(s, risk)) return fx.join(`${what} The censor reads your name and passes on. You remain on the roll of the Senate`, fx.dignitas(s, 1));
  s.pending.unshift({ eventId: 'nota_given', ctx: {} });
  return `${what} The censor pauses, and writes a mark beside your name.`;
}

/** What he leaves off the list, and the paper that gives him away: something that he owns. */
const leftOff = (s: GameState): [string, string] => {
  const has = (t: string) => s.player.properties.some((p) => p.type === t);
  return has('villa') ? ['the villa', 'the deed to your villa'] : has('insula') ? ['a tenement', 'the rent-roll of your tenement'] : s.player.properties.length ? ['a farm', 'the deed to the land that you left out'] : ['the money at the banker\'s', 'your banker\'s book'];
};
const EV: Record<string, EventDef> = {
  lustrum: {
    id: 'lustrum', image: '📜', title: () => 'Before the Censors',
    valid: (s) => !!strict(s) && player(s).senator,
    text: (s) => {
      const c = strict(s)!;
      return `The censors sit on their ivory chairs on the Campus, and the senators come before them one by one. The stricter of the two, ${shortName(c)}, is reading the roll. You must declare your fortune, on oath, and answer for your life.\n\nWhat counts against you: ${notaReasons(s).map(([w, n]) => `${w} (${n >= 0 ? '+' : '−'}${Math.round(Math.abs(n) * 100)}%)`).join('; ')}. The chance of the censor's mark: ${pct(notaRisk(s))}.`;
    },
    options: [
      { label: 'Declare your fortune honestly, and answer plainly.', hint: (s) => `${pct(notaRisk(s))} the censor sets his mark against you: unless his colleague voids it, struck from the Senate until you are elected again (dignitas −12); otherwise dignitas +1`,
        effect: (s) => judge(s, notaRisk(s), 'You swear to your fortune, to the last field.') },
      { label: 'Understate your fortune.', labelFn: (s) => `Understate your fortune: leave ${leftOff(s)[0]} off the list.`, hint: (s) => `The risk is halved (${pct(notaRisk(s) / 2)}), but ${pct(hideFound(s))} the lie is found: then the mark is certain. Passed over: dignitas +1`,
        effect: (s) => (chance(s, hideFound(s)) ? judge(s, 1, `A clerk produces ${leftOff(s)[1]}.`) : judge(s, notaRisk(s) / 2, 'Your declaration is modest, and believed.')) },
      { label: 'Dine the censor first.', labelFn: () => `Dine the censor first (${DINNER.toLocaleString()} denarii), then declare.`, hint: (s) => `−${DINNER.toLocaleString()} denarii; his opinion +10; the risk falls by 10% or more (now ${pct(notaRisk(s))}); passed over: dignitas +1`,
        blocked: (s) => (s.player.money < DINNER ? `You need ${DINNER.toLocaleString()} denarii.` : null),
        effect: (s) => { const c = strict(s)!; addOpinion(c, 10, 'You dined him before the census'); s.flags.censorDined = s.year; const out = fx.money(s, -DINNER); return fx.join(out, judge(s, notaRisk(s), `${shortName(c)} is a guest at your table. The next morning he is a censor again.`)); } },
    ],
  },
  nota_given: {
    id: 'nota_given', image: '✒', title: () => 'The Censor\'s Mark',
    text: (s) => `${shortName(strict(s) ?? player(s))} has set the nota against your name. Unless it is undone, you are struck from the roll of the Senate: you may not sit, speak or vote there until the people elect you to a magistracy again. ${colleague(s) ? `His colleague ${shortName(colleague(s)!)} could refuse to countersign.` : ''}`,
    options: [
      { label: 'Appeal to the other censor.', hint: (s) => `${pct(appealOdds(s))}, from his opinion of you: the mark is void (dignitas −2 for the quarrel). Otherwise it stands, and dignitas −3 more for the scene`,
        hidden: (s) => !colleague(s), blocked: (s) => (colleague(s) ? null : 'There is no other censor.'),
        effect: (s) => (chance(s, appealOdds(s)) ? fx.join(`${shortName(colleague(s)!)} refuses to countersign. The mark is void, and two censors no longer speak to each other`, fx.dignitas(s, -2)) : fx.join(notaFalls(s), fx.dignitas(s, -3))) },
      { label: 'Accept it, and go to the people.', hint: () => 'Struck from the Senate; dignitas −12; popularity +3, for the crowd likes a man the censors hate',
        effect: (s) => fx.join(notaFalls(s), fx.popularity(s, 3)) },
    ],
  },
};
function notaFalls(s: GameState): string {
  const pc = player(s);
  pc.senator = false;
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(pc)} was struck from the Senate by the censors.`);
  // the censors strike a name from the roll; they cannot take back an office the people gave
  const o = pc.currentOffice ? OFFICES[pc.currentOffice]?.name.toLowerCase() : undefined;
  falls(s, 'nota');
  return fx.join(`Your name is struck from the roll of the Senate${o ? `. You serve out your year as ${o}, for the people gave you that and the censors cannot take it back` : ''}`, fx.dignitas(s, -12));
}
Object.assign(EVENTS, EV);
