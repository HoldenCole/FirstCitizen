// Your wife (review, change 4): the clay field she is left, and what she makes of it. A Roman wife whose father was dead
// owned what was left to her, and women's names stand on Roman tiles and bricks. Whether you let her have it decides what
// is stamped on the roof over your head.
import { humbleBorn } from './station';
import { hasSlaves } from './house';
import { wasSlave } from './libertusState';
import type { GameState } from './types';
import { EVENTS } from './events';
import { ARC_DEFS, chose, finish, needs, onward, scenes, whose } from './sui';
import { headOf, rivals } from './rivalState';
import { addRelation, age, player, shortName } from './util';
import { keepInMind, nameOf, wifeNow } from './intima';
import * as fx from './effects';

const K = 'uxor';
const wife = (s: GameState): string => { const w = whose(s, K); return w ? nameOf(w) : 'your wife'; };
const mind = (s: GameState, text: string, v: number): string => { const w = whose(s, K); if (!w) return ''; keepInMind(s, w, text, v); return `her opinion ${v < 0 ? '−' : '+'}${Math.abs(v)}`; };
/** The house she has been selling to: the one that likes you least, if you have an enemy at all. */
const foe = (s: GameState) => rivals(s).map((r) => s.families[r.famId]).filter((f) => f && !f.isPlayer).sort((a, b) => a.relation - b.relation)[0];
const foeName = (s: GameState): string => { const f = foe(s), h = f && headOf(s, f); return h ? shortName(h) : 'a man who has never had a good word for you'; };
const BACK = 6000, HALF = 1200;
const senator = (s: GameState) => player(s).senator;
/** Bought out of slavery: she has no uncle in law, and nobody but a master to leave her anything. */
const freedWife = (s: GameState): boolean => { const w = wifeNow(s); return !!w && wasSlave(s, w.id); };

ARC_DEFS.push({
  key: K, place: 'rome',
  start: (s) => { const w = wifeNow(s); return w && age(s, w) >= 20 && age(s, w) <= 45 ? { w: w.id, ev: 'uxor_clay' } : undefined; },
  holds: (s, a) => wifeNow(s)?.id === a.w,
});

Object.assign(EVENTS, scenes(K, {
  uxor_clay: {
    image: '🏺', title: () => 'The Clay Field',
    text: (s) => `${freedWife(s) ? `The old man who used to own ${wife(s)} has died, and he` : `An uncle of ${wife(s)}'s has died and`} ${freedWife(s) ? 'has ' : ''}left her, of all things, a clay pit. It is a day up the Tiber, with a kiln, a leaking barge and nine men, and it makes roof tiles. Everyone who calls to say how sorry he is goes on to say what it might fetch.\n\n${wife(s)} went up to see it, ${hasSlaves(s) ? 'with one maid' : 'on the empty barge'}, and told you afterwards. She has clay to the elbow, and it is not quite off yet. "They fire them too fast," she says. "Anyone can see it. They come out like biscuit. The foreman told me that ladies feel the heat." She has the look that she had when she first corrected your ${humbleBorn(s) ? 'sums' : 'Greek'}.`,
    options: [
      { label: 'Say that it is hers, and ask her what she means to do with it.', hint: () => 'Her opinion +10; what she does there will be done under her own name, and people will know it', effect: (s) => { onward(s, K, 'free', 'uxor_enemy', 20); return fx.join('It takes her until the lamps are out to tell you, and she has it all in order, down to the barge', mind(s, 'gave her a free hand with the clay field', 10)); } },
      { label: 'Let her keep it, and have her show you the accounts every quarter.', hint: () => 'Her opinion −3; +300 denarii now, as the head of the house takes his part', effect: (s) => { onward(s, K, 'watched', 'uxor_enemy', 20); return fx.join('She brings them on the day, ruled in red, with your part set out in a column by itself. The column is headed "He"', mind(s, 'asked to see her accounts every quarter', -3), fx.money(s, 300)); } },
      { label: 'Have it sold.', labelFn: (s) => (senator(s) ? 'Have it sold. A senator\'s wife does not sell tiles.' : 'Have it sold. Your wife does not sell tiles.'), hint: () => '+2,500 denarii, dignitas +1; her opinion −14; she signs, and does not forget it', effect: (s) => { onward(s, K, 'sold', 'uxor_sold', 22); return fx.join('She sets her seal to it. "He got it cheap," she says of the buyer, and goes to wash her arms', mind(s, 'sold the clay field over her head', -14), fx.money(s, 2500), fx.dignitas(s, 1)); } },
    ],
  },
  uxor_enemy: {
    image: '🍷', title: () => 'The Tile-Wife',
    text: (s) => `Her tiles are good. You know it because you have been told so tonight, at dinner, by a man who meant to be unkind. "I hear that ${foeName(s)} has a new roof," he says down the length of the table. "Eleven thousand. From your wife. She came herself, I believe, and would not take a copper less. I call that spirit. My own wife is so dull about money." Somebody laughs, and somebody else asks, very low, whether it is true that they call her the tile-wife.\n\n${wife(s)} has gone on peeling an egg. She does not look at you. She is waiting to see what you do.`,
    options: [
      { label: 'Say that they are the best tiles in Latium, and name the price.', hint: () => 'Her opinion +12, popularity +1; dignitas −2', effect: (s) => { onward(s, K, 'stood', 'uxor_bad', 24); return fx.join('You name it, and add that for him it would be more. After a moment she gives you half of the egg', mind(s, 'stood up for her tiles at dinner', 12), fx.dignitas(s, -2), fx.popularity(s, 1)); } },
      { label: 'Laugh with them, and ask her afterwards to sell through an agent.', ...needs(200), hint: () => '−200 denarii for the agent; her opinion −5; your name is kept out of it', effect: (s) => { onward(s, K, 'agent', 'uxor_bad', 24); return fx.join('"What shall he be called?" she asks. "I should like to know who I am"', mind(s, 'had her sell under another man\'s name', -5), fx.money(s, -200)); } },
      { label: 'Tell her in the litter that she will not sell to your enemies.', labelFn: () => 'Tell her on the way home that she will not sell to your enemies.', hint: () => 'Her opinion −10; that house −5; stress −2', effect: (s) => { onward(s, K, 'forbade', 'uxor_bad', 24); const f = foe(s); if (f) addRelation(s, f.id, -5); return fx.join('"He pays in thirty days," she says. "Your friends pay when they are asked for the fourth time." But she does it', mind(s, 'forbade her to sell to your enemies', -10), f ? 'that house −5' : '', fx.stress(s, -2)); } },
    ],
  },
  uxor_sold: {
    image: '🏺', title: () => 'A Tile on the Table',
    text: (s) => `${wife(s)} has said nothing about the clay field for two years. Tonight, between the fish and the fruit, she puts a roof tile on the table. It has been stamped with the name of the man who bought it from you, and it rings when she knocks on it.\n\n"He took my advice about the firing," she says. "I had told the foreman, you see, before you sold it. He has roofed the whole of the new quarter by the river. I walked down and counted a street, and did the rest in my head." She has written the sum on the bottom of the tile, in charcoal. It is not a small sum.`,
    options: [
      { label: 'Buy it back for her.', ...needs(BACK), hint: () => `−${BACK.toLocaleString('en-US')} denarii, against the 2,500 that you took; her opinion +18`, effect: (s) => { onward(s, K, 'boughtback', 'uxor_bad', 24); return fx.join('The man is very civil about it, and very slow. She has the kiln door rebuilt before the ink is dry', mind(s, 'bought the clay field back for her', 18), fx.money(s, -BACK)); } },
      { label: 'Say that you were wrong, and that you cannot mend it.', hint: () => 'Her opinion +6; stress +3', effect: (s) => { onward(s, K, 'sorry', 'uxor_pit', 24); return fx.join('"No," she agrees. She leaves the tile where it is. It is used for the bread', mind(s, 'owned that you had been wrong about the clay field', 6), fx.stress(s, 3)); } },
      { label: 'Say that it was a fair price at the time.', hint: () => 'Her opinion −8; stress −1', effect: (s) => { onward(s, K, 'fairprice', 'uxor_pit', 24); return fx.join('"I am sure that he thought so," she says', mind(s, 'said that it had been a fair price', -8), fx.stress(s, -1)); } },
    ],
  },
  uxor_bad: {
    image: '🌧', title: () => 'A Bad Firing',
    text: (s) => `A tile has come off the new colonnade by the vegetable market, in the rain, and broken a porter's collarbone. It had gone soft in the middle, like cheese. Nobody has yet thought of turning it over to read the stamp.\n\n${wife(s)} has. She has had the kiln book out all night. "The third firing in October," she says. "I was at my sister's, and they hurried it. Four thousand. They are on eleven roofs, and I know which. I want to buy back every one, and pay the porter, and say why." She has worked out what it would cost: ${(HALF * 2).toLocaleString('en-US')} denarii. ${chose(s, K, 'agent') ? 'The stamp has the agent\'s name on it. She has thought of that too, and says so, and then says that it makes no difference.' : 'She has not slept, and she has not asked you for anything.'}`,
    options: [
      { label: 'Pay the half of it, and go round the eleven roofs with her.', ...needs(HALF), hint: () => `−${HALF.toLocaleString('en-US')} denarii; her opinion +14; popularity +2`, effect: (s) => { onward(s, K, 'honest', 'uxor_stamp', 26); return fx.join('At the ninth house the owner asks if you are the tiler. You say that you are the tiler\'s husband', mind(s, 'went round the eleven roofs with her', 14), fx.money(s, -HALF), fx.popularity(s, 2)); } },
      { label: 'Tell her that it is her kiln, and that she must see to it.', hint: () => 'Costs nothing; her opinion −3', effect: (s) => { onward(s, K, 'alone', 'uxor_stamp', 26); return fx.join(`She sees to it. You notice in the winter that she no longer wears ${humbleBorn(s) ? 'her ear-rings' : 'the pearls'}, and ask, and she says that they are on a roof`, mind(s, 'left her to pay for the bad tiles alone', -3)); } },
      { label: 'Say that no one knows, and that she should put the book away.', hint: () => 'Her opinion −8; 35% another comes down, and it is traced: −1,500 denarii, dignitas −5, popularity −4', effect: (s) => { onward(s, K, 'hushed', 'uxor_stamp', 26); const out = fx.roll(s, 0.35); return fx.join(out ? 'In the next storm it is a schoolroom, before the boys had come, thanks to nobody. This time they turn the tile over' : 'She puts it away. When it rains at night she gets up, and stands at the window', mind(s, 'told her to put the kiln book away', -8), ...(out ? [fx.money(s, -1500), fx.dignitas(s, -5), fx.popularity(s, -4)] : [])); } },
    ],
  },
  uxor_stamp: {
    image: '🏺', title: () => 'What the Stamp Says',
    text: (s) => `${wife(s)} is having a new stamp cut. She has the block with her, of pear wood, and the cutter is waiting in the hall. There is room on it for one line. ${chose(s, K, 'honest') ? 'The eleven householders all came back, it turns out, and brought their brothers-in-law. She has two kilns now, and thirty men.' : chose(s, K, 'hushed') ? 'The kiln has done well. She goes up to it less than she did, and never in October.' : 'She paid for the four thousand by herself, and it took her a year, and she has two kilns now.'}\n\n"It will be on every roof from here to Ostia," she says. "It will be there when they have forgotten ${humbleBorn(s) ? 'which street we lived in' : 'whether you were ever consul'}. So I thought that I would ask." She has never asked before.`,
    options: [
      { label: 'Her name.', hint: () => 'Her opinion +12; dignitas −1', effect: (s) => { finish(s, K, 'hers'); return fx.join('She says it over to the cutter, letter by letter. A hundred years from now somebody will pick it up in a field, and wonder who she was', mind(s, 'had only her name put on the stamp', 12), fx.dignitas(s, -1)); } },
      { label: 'Both your names, if he can cut them small enough.', hint: () => 'Her opinion +7; stress −3', effect: (s) => { finish(s, K, 'both'); return fx.join('He can, if you both leave out the middle. She keeps the first one that comes out of the kiln, and sets it over the kitchen door', mind(s, 'had both your names put on the stamp', 7), fx.stress(s, -3)); } },
      { label: 'Yours. It is the name of the house.', hint: () => 'Her opinion −12; +1,000 denarii: it is a name that sells', effect: (s) => { finish(s, K, 'his'); return fx.join('"Of course," she says, and tells the cutter. That year she stops going up the river', mind(s, 'put your own name on her tiles', -12), fx.money(s, 1000)); } },
    ],
  },
  uxor_pit: {
    image: '🏠', title: () => 'A Tile From Your Own Roof',
    text: (s) => `The man who is mending your roof brings you down a broken tile, because he thinks that you will want to see it. It is a good tile. It is stamped with four letters, and it takes you a moment to see that they are the first letters of your wife's names.\n\nShe has bought a pit of her own, it turns out, half the size of the old one, on the other bank. She sold some earrings. It has been going for over a year. "I did not hide it," says ${wife(s)}. "I put it on the roof. You had only to look up." ${chose(s, K, 'fairprice') ? 'She adds that she got it at a fair price.' : ''}`,
    options: [
      { label: 'Laugh, and ask her what you owe for the roof.', hint: () => 'Her opinion +12; −300 denarii; stress −4', effect: (s) => { finish(s, K, 'laughed'); return fx.join('She has the bill ready. She has allowed you a tenth off, as a neighbour', mind(s, 'laughed, and paid her for the roof', 12), fx.money(s, -300), fx.stress(s, -4)); } },
      { label: 'Ask her why she did not tell you.', hint: () => 'Her opinion +2; stress +2', effect: (s) => { finish(s, K, 'asked'); return fx.join('"Because you would have been kind about it," she says, "and then you would have had it valued"', mind(s, 'asked her why she had not told you', 2), fx.stress(s, 2)); } },
      { label: 'Tell her that a wife does not do business behind her husband\'s back.', hint: () => 'Her opinion −12; stress −2', effect: (s) => { finish(s, K, 'angry'); return fx.join('"Above his head," she says. "Not behind his back"', mind(s, 'was angry about her second clay field', -12), fx.stress(s, -2)); } },
    ],
  },
}));
