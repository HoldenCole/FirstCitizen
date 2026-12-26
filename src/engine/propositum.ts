// The question of a life (R591): in his first year a man is asked what he wants. What he says stands at the head of his page;
// three times in his life something is offered him that is easier; if he comes to have it there is an evening for that; and at
// the ninth-day meal the steward says how it went (engine/vitae.ts). A son may take up what his father wanted and never had.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { VOWS, againAsked, asked, type VowKey } from '../data/proposita';
import { hisWish, offered, stands, voiceOf, vowOf, wish } from './propositumState';
import { told } from './scenae';
import * as fx from './effects';
import { houseHasMasks, log, player, yearLabel } from './util';

const TITLES: Record<VowKey, [string, string, string]> = {
  mask: ['Eleven Farms and a Ham', 'The Man About the Masks', 'Which One Is You?'],
  land: ['A Field With a Pear Tree', 'Mud', 'A Vine in a Pot'],
  own: ['The Man Who Was There', 'One Line for Each Man', 'Two Heaps'],
  home: ['A Story About You', 'Asked Out', 'The Middle of the Morning'],
  safe: ['A Knock Before Light', 'It Cannot Lose', 'Enough'],
  first: ['Holding the String', 'And Your People?', 'The Example'],
  named: ['Two Carters and a Whip', 'Another Man of the Same Name', 'Granddad'],
  bronze: ['The Edge of the Table', 'The Wall Behind the Temple', 'What They Will Call You'],
  cap: ['Twice With the Fingers', 'The Ear', 'Leaves'],
  child: ['The Master Who Takes Six', 'What the Boys Sang', 'Whose He Is'],
};
const MET: Record<VowKey, string> = { mask: 'The End of the Wall', land: 'Before Anyone Is Up', own: 'Two Men With a Ladder', home: 'An Ordinary Day', safe: 'A Knock at Supper', first: 'Eleven Steps', named: 'A Lamp-Wick', bronze: 'The Fourth Row', cap: 'Not Asked', child: 'A Chair' };

/** What is on offer when he is asked: the wishes, and "I do not know". */
const row = (s: GameState): (VowKey | 'none')[] => [...offered(s), 'none'];

/** Each man is asked in his own place: the title says which (and ui/places.ts draws it). */
function askTitle(s: GameState, again: boolean): string {
  if (s.player.soldier) return 'The Bigger Half';
  if (again) return 'A Lamp to Mend';
  if (hisWish(s)) return 'A Dead Man\'s Sandals';
  const v = voiceOf(s);
  return v === 'libertus' ? 'Caps of Liberty' : v === 'plebs' ? 'Out on the Tiles' : v === 'novus' ? 'Out of the Rain' : houseHasMasks(s) ? 'The Day for the Masks' : 'A Clay Horse';
}
/** He has said it: it stands at the head of his page, and in the book of the house. True if it was the last head's wish too. */
export function swear(s: GameState, k: VowKey): boolean {
  const pc = player(s), his = k === hisWish(s);
  s.flags.vowRich = wish(s).rich ? 1 : 0; // what he meant by it is fixed on the day he says it
  s.sflags.vow = k; s.flags.vowAt = s.stats.monthsPlayed; delete s.flags.vowSteps;
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${pc.praenomen} ${pc.nomen} was asked what he wanted. He said ${VOWS[k].want}${his ? ', and so had the last head of the house' : ''}.`);
  log(s, `Asked what you want, you say: ${VOWS[k].head(wish(s))}`, 'info');
  return his;
}
const ask: EventDef = {
  id: 'propos_ask', image: '🕯', title: (s, c) => askTitle(s, Number(c.again ?? 0) > 0),
  valid: (s) => !vowOf(s) && offered(s).length > 0,
  text: (s, c) => { const w = wish(s), his = hisWish(s); return Number(c.again ?? 0) && !s.player.soldier ? againAsked(w) : asked(w, voiceOf(s), !!s.player.soldier, his && !s.player.soldier ? VOWS[his].want : '', s.month >= 4 && s.month <= 8); },
  options: Array.from({ length: 4 }, (_x, i) => ({
    label: `Choice ${i + 1}`,
    labelFn: (s: GameState) => { const k = row(s)[i]; return !k ? '' : k === 'none' ? '"I shall tell you when I know."' : k === hisWish(s) ? `${VOWS[k].say(wish(s)).slice(0, -1)} As he did."` : VOWS[k].say(wish(s)); },
    hint: (s: GameState) => { const k = row(s)[i]; return !k ? '' : k === 'none' ? 'Stress 0; you will be asked once more, in some years' : `You will have it with ${VOWS[k].means(wish(s)).replace(/; /g, ', ')}; stress −3`; },
    hidden: (s: GameState) => !row(s)[i],
    blocked: (s: GameState) => (row(s)[i] ? null : 'There is no such choice now.'),
    effect: (s: GameState) => {
      const k = row(s)[i];
      if (!k || k === 'none') return 'It is taken quite well. "That is an answer too," you are told. "It is the one that my father gave." Nothing more is said about it. But you notice, for some days afterwards, that you are going about with the question, like a man with something in his shoe';
      const his = swear(s, k);
      return fx.join(his ? 'Nobody speaks for a time. "He would have laughed," you are told. "He would have gone out of the room, and laughed, and come in again and been very short with you"' : 'You had not known it until you said it. You hear it go out of your mouth, and there it is, and somebody else has heard it. Nobody laughs', fx.stress(s, -3));
    },
  })),
};

const mark = (s: GameState, k?: string) => { if (k === 'kept') s.flags.vowKept = (s.flags.vowKept ?? 0) + 1; if (k === 'let') s.flags.vowLet = (s.flags.vowLet ?? 0) + 1; };
const keyOf = (c: Record<string, string | number>): VowKey => (String(c.k) in VOWS ? String(c.k) as VowKey : 'own');
const trial: EventDef = told({
  id: 'propos_try', image: '🕯', title: (_s, c) => TITLES[keyOf(c)][Number(c.n ?? 0)] ?? 'What You Wanted',
  valid: (s, c) => vowOf(s) === undefined || vowOf(s) === c.k,
}, {
  beat: (s, c) => VOWS[keyOf(c)].tests[Number(c.n ?? 0)]?.(wish(s)),
  acts: 1,
  then: (s, c, _i, x) => { s.flags.vowTry = Number(c.n ?? 0) + 1; mark(s, x.k); },
});

const met: EventDef = {
  id: 'propos_met', image: '🌅', title: (_s, c) => MET[keyOf(c)],
  valid: (s, c) => !s.flags.vowDone && (vowOf(s) === undefined || (vowOf(s) === c.k && stands(s, keyOf(c)) === 2)),
  text: (s, c) => VOWS[keyOf(c)].done(wish(s)),
  options: [
    { label: 'Keep it to yourself.', hint: () => 'Stress −8', effect: (s, c) => fx.join('You carry it about with you for the rest of the day, like an egg', over(s, c), fx.stress(s, -8)) },
    { label: 'Tell somebody.', hint: () => 'Stress −4; dignitas +2', effect: (s, c) => fx.join(`You tell ${wish(s).wife || wish(s).friend || wish(s).steward}. It sounds smaller than it was, and you begin again, from further back, with your hands`, over(s, c), fx.stress(s, -4), fx.dignitas(s, 2)) },
    { label: 'Ask yourself what comes next.', hint: () => 'Stress +2; influence +2', effect: (s, c) => fx.join('You are asking it before you have got to the end of the street. It seems to be a thing that you do', over(s, c), fx.stress(s, 2), fx.influence(s, 2)) },
  ],
};
function over(s: GameState, c: Record<string, string | number>): string {
  const pc = player(s);
  s.flags.vowDone = 1;
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${pc.praenomen} ${pc.nomen} had wanted ${VOWS[keyOf(c)].want.replace(/^that /, '')}, and now he had it.`);
  return '';
}
Object.assign(EVENTS, { propos_ask: ask, propos_try: trial, propos_met: met });
