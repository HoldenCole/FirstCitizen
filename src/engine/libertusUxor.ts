// The woman whom a freedman calls his wife, while she is still another man's (R545): three scenes over three years, until
// he has bought her or she has stopped asking. The law: a slave has no marriage, only a contubernium, which her master may
// end by moving her (Ulpian, Rules 5.5; Paul, Sentences 2.19.6). The price and the buying are engine/libertus.ts.
import type { GameState } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import { buyKin, kinName, kinPrice, setUxor, stillSlave } from './libertus';
import { patronOf } from './libertusState';
import { addOpinion, shortName } from './util';
import { clamp } from './rng';
import * as fx from './effects';

const n0 = (n: number): string => Math.round(n).toLocaleString('en-US');
const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** Months after her price was first named. */
export const UXOR_FROM = [8, 20, 34] as const;
export const UXOR = { ask: -4, askOp: -5, day: 2, truth: 3, silent: 5, late: 4 } as const;
export const isHis = (s: GameState): boolean => stillSlave(s) && s.sflags.libKin === 'uxor' && !s.sflags.libOwner && !!patronOf(s);
/** The scene that is due, if one is: called in a quiet month (libertus.ts). */
export function uxorDue(s: GameState, now: number): string | undefined {
  const at = s.flags.lib_pretium, n = s.flags.libUxorN ?? 0;
  if (at === undefined || !isHis(s) || n >= UXOR_FROM.length || now - at < UXOR_FROM[n]) return undefined;
  s.flags.libUxorN = n + 1;
  return ['lib_porta', 'lib_nola', 'lib_tacet'][n];
}
setUxor(uxorDue);
const her = (s: GameState): string => kinName(s);
const buy = (label: string, line: (s: GameState) => string): EventOption => ({
  label, blocked: (s) => (s.player.money < kinPrice(s) ? `You need ${n0(kinPrice(s))} denarii.` : null),
  hint: (s) => `−${n0(isHis(s) ? kinPrice(s) : 600)} denarii: she is free, and lives under your roof`, effect: (s) => `${line(s)}\n\n${buyKin(s)}`,
});
const mercy = (s: GameState): number => clamp(0.4 + (patronOf(s)?.opinion ?? 0) / 100, 0.15, 0.9);
const scene = (d: Omit<EventDef, 'valid'>): EventDef => ({ ...d, valid: isHis });

Object.assign(EVENTS, {
  lib_porta: scene({
    id: 'lib_porta', image: '🚪', title: () => 'At the Back Door',
    text: (s) => `She has leave on the Kalends until the lamps are lit. ${her(s)} comes to your back door, although you have told her that there is a front one, and she washes her feet before she will step in. She goes round the room and touches things: the table, the hook, the pan. "You have hung it on the wrong side," she says. She means the pan. She moves it to the side where her hand would go.\n\nThen she sits down with her cloak on. "I am not asking," says ${her(s)}. "I only want to know what to say, when the cook asks me."`,
    options: [
      buy('"Say that it is today."', (s) => `She does not take it in. "What is today?" says ${her(s)}. You have to go with her, and stand in the kitchen, and say it to the cook yourself`),
      { label: '"Say that it will be by the Saturnalia."', hint: () => `Stress +${UXOR.day}: you have given her a day`, effect: (s) => { s.flags.libUxorDay = 1; return fx.join('"By the Saturnalia," she says. She says it twice, to get the weight of it. She does not look at you as if she did not believe you. She looks at the pan', fx.stress(s, UXOR.day)); } },
      { label: 'Tell her how the money stands, to the last coin.', hint: () => `Stress +${UXOR.truth}`, effect: (s) => { s.flags.libUxorDay = 2; return fx.join('You put it on the table for her in heaps. She has never been shown a thing like that in her life. She counts it after you, and moves one coin from the heap for the rent to the other heap, and looks to see if you will let it stay there', fx.stress(s, UXOR.truth)); } },
    ],
  }),
  lib_nola: scene({
    id: 'lib_nola', image: '🌙', title: () => 'A Tidy House',
    text: (s) => `The cook has sent the boy round, and the boy has run. ${shortName(patronOf(s)!)}'s steward is tidying the house. He likes the women to be settled. There is a groom on the farm at Nola who has buried one wife, and works well, and is low in his mind; and ${her(s)} is strong, and by herself, as he puts it, and there is a cart going down on the Nones.\n\n${s.flags.libUxorDay === 1 ? '"She says to tell you that it has been the Saturnalia," says the boy. He has been told to say it, and he does not know what it means.' : '"She says that you are not to do anything foolish," says the boy. He is looking at the bread.'} Nobody there has done anything wrong. There is no such thing in law as a slave's husband.`,
    options: [
      buy('Take what you have, and go there now.', (s) => `The cart is standing in the yard, with her bundle on it. You are out of breath, and the steward has to have it told to him twice. ${her(s)} takes the bundle down again by herself`),
      { label: 'Go to your patron, and ask it as a kindness.', hint: (s) => `${pct(mercy(s))} (from his opinion of you) she stays where she is; otherwise he is put out: his opinion −${-UXOR.askOp}, and she goes to the farm until the winter (stress +${UXOR.silent})`,
        effect: (s) => {
          const p = patronOf(s)!;
          if (fx.roll(s, mercy(s))) return fx.join(`"Nola?" says ${shortName(p)}. He had not known a thing about it. He is annoyed with the steward, and pleased with himself, and she is back at the door by dinner-time, opening it. As you go out past her she puts a finger on your sleeve. That is all that one can do, at a door`, fx.stress(s, UXOR.ask));
          addOpinion(p, UXOR.askOp, 'You came begging about a slave');
          return fx.join('"One cannot run a house by who is fond of whom," he says. She goes on the Nones. She is back in the winter, since she and the groom had nothing to say to each other, and he told the bailiff so. She has brown arms, and she does not speak about it', `his opinion −${-UXOR.askOp}`, fx.stress(s, UXOR.silent));
        } },
      { label: 'Give the boy the bread, and send no answer.', hint: () => `Stress +${UXOR.silent}`, effect: (s) => fx.join('You watch the cart go by from the end of your own street. She is sitting on the back of it, very straight, with her feet hanging down. In the winter the groom takes up with somebody else, and they send her back, like a pot that did not fit', fx.stress(s, UXOR.silent)) },
    ],
  }),
  lib_tacet: scene({
    id: 'lib_tacet', image: '🕯', title: () => 'She Does Not Ask',
    text: (s) => `It is the Kalends, and she has leave until the lamps. ${her(s)} tells you about the cook's knee. She tells you that they have had the hall painted, and with what, and that the boy has grown, and is to be a litter-bearer. She has brought you an onion. She laughs, once, at something that you say. It is a very pleasant evening.\n\nIt is only when she is putting on her cloak that you know what it is that has been so quiet. She has been coming here for three years, and every time, at the door, with her back to you, she has said one thing, in one way or another. This time she has said: "Well, mind the step." The pan is hanging on the wrong side again. You did not move it.`,
    options: [
      buy('Do not let her go to the door. Go with her, and pay.', (s) => `"No," says ${her(s)}, quite sharply, in the street. "Do not say it if it is not so. I have got used to it." She holds on to the wall of his house, outside, all the time that you are in there`),
      { label: 'Tell her that you have not forgotten.', hint: () => `Stress +${UXOR.late}`, effect: (s) => fx.join('"I know you have not," she says, and she is so kind about it that you would give anything to have been shouted at. She pats your arm. "It is a good shop," she says. She can still be bought. She has stopped waiting for it, that is all, as one stops listening for a cart', fx.stress(s, UXOR.late)) },
      { label: 'Say nothing, and hang the pan where she had it.', hint: () => `Stress +${UXOR.silent}`, effect: (s) => fx.join('She sees you do it. She stands there with one arm in her cloak. "That is right," she says after a time, about the pan. On the next Kalends it rains, and she sends the boy to say that she will not come', fx.stress(s, UXOR.silent)) },
    ],
  }),
} satisfies Record<string, EventDef>);
