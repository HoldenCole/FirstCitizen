// Scenes that only a man with an empty purse meets (R545e). Six are of the poor man's room, stair and street: the rent on
// the first of July, one cloak between two, the baker's slate, the patron's basket, the ticket for the corn. Three are of
// any man in debt, whatever he once was: the lender at the baths, the porter who has been told, the silver that goes out by
// the back. They come by lot in place of the scenes of men with something in hand (data/ranks.ts).
import type { GameState } from './types';
import { hasAtrium } from './house';
import { EVENTS, type EventDef, type EventOption } from './events';
import { humbleBorn } from './station';
import { whoNow } from './whoNow';
import * as fx from './effects';
import { age, player } from './util';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** What he can still put his hand on: a man in debt has the coins in his fist and owes the rest. */
const coins = (n: number) => (s: GameState): string | null => (s.player.money < n ? `You have not got ${n} denarii.` : null);
/** Poor, and not a great house that has run out of silver. */
const low = (s: GameState): boolean => { const w = whoNow(s); return w.pauper && !player(s).senator && !s.flags.equestrian && humbleBorn(s) && !s.player.properties.length; };
const owing = (s: GameState): boolean => whoNow(s).pauper && s.player.money < 0;

const readOdds = (s: GameState): number => Math.min(0.3, fx.checkChance(s, 'learning', 8));

function scene(id: string, image: string, title: string, who: (s: GameState) => boolean, text: (s: GameState) => string, options: EventOption[], more: Partial<EventDef> = {}): void {
  EVENTS[id] = {
    id, image, title: () => title, text, options, cooldown: 48, ...more,
    weight: (s) => (who(s) && s.player.inRome && age(s, player(s)) >= 16 ? 3 : 0),
    valid: (s) => s.player.inRome && (who !== low || !hasAtrium(s)), // money came in while it waited: he has a house of his own now
  };
}

scene('egen_rent', '🏚', 'The Leases Run Out', low,
  (s) => `The leases of Rome run out on the first of ${s.year < -44 ? 'Quintilis' : 'July'}, and the street is full of beds. The agent is on your stair with his list. He goes up the house from the bottom, because the bottom pays, and you can hear him getting nearer and more out of breath.\n\nHe is not a hard man. He has told you that himself. He has eight daughters and an owner.`,
  [
    { label: 'Pay him what you have.', hint: () => '−30 denarii; stress −4', blocked: coins(30), effect: (s) => fx.join('He counts it on the top step, and gives you back one that he does not like the look of. "Till the winter, then," he says', fx.money(s, -30), fx.stress(s, -4)) },
    { label: 'Ask him for a month, and carry his ladder down for him.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 7))}: stress +2; otherwise 40 denarii more on what you owe, stress +6`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 7))
      ? fx.join('He says yes at the third landing and is sorry by the first. A month. He has written it on his hand', fx.stress(s, 2))
      : fx.join('He lets you carry it the whole way to the street. Then he tells you what the owner said about you in particular', fx.money(s, -40), fx.stress(s, 6))) },
    { label: 'Move out in the night, with the bed.', hint: () => 'Popularity −2, stress +5; a worse room, for nothing', effect: (s) => fx.join('A bed makes more noise on a stair than you would think. Doors open all the way down, and nobody says a word, and one of them holds the lamp for you. The new room is under the tiles, over a dyer', fx.popularity(s, -2), fx.stress(s, 5)) },
  ], { cooldown: 30 });
{ const w = EVENTS.egen_rent.weight!; EVENTS.egen_rent.weight = (s) => (s.month === 6 ? w(s) * 4 : 0); }

scene('egen_cloak', '🧥', 'One Cloak', low,
  () => 'You and the man across the landing have one good cloak between you. You bought it together in a bad autumn. He has it on the odd days and you have it on the even, and whoever has business with somebody important may ask for a change.\n\nToday is yours. He has knocked. There is a man at the timber yard who is taking on two hands, and it is raining.',
  [
    { label: 'Give him the cloak.', hint: () => 'Clients +1, health −1', effect: (s) => fx.join('He gets the place. For a week you hear him go down in the dark, whistling. When he has it on he brings you up offcuts for your fire', fx.clients(s, 1), fx.health(s, -1)) },
    { label: 'Go with him, under it, the two of you.', hint: () => '50%: +25 denarii; stress −2 either way', effect: (s) => (fx.roll(s, 0.5)
      ? fx.join('The foreman looks up and sees one cloak with four legs. He laughs until he has to put down his list, and takes you both, you for a week', fx.money(s, 25), fx.stress(s, -2))
      : fx.join('The foreman looks up and sees one cloak with four legs. He has two hands already. He gives you each an onion', fx.stress(s, -2))) },
    { label: 'It is your day.', hint: () => 'Stress +3', effect: (s) => fx.join('He says of course, of course, it is an even day. You sit indoors in it, all day, because you cannot very well go out', fx.stress(s, 3)) },
  ]);

scene('egen_baker', '🍞', 'The Slate', low,
  () => 'The baker keeps his slate on the wall, where everyone waiting for bread can read it. You are the fourth line down. You have gone up a line since the last market day, because the third man has died.\n\nShe wants to serve you, the baker\'s wife. She has the loaf in her hand. She is looking at him.',
  [
    { label: 'Pay something on it.', hint: () => '−15 denarii; popularity +1', blocked: coins(15), effect: (s) => fx.join('He wets his thumb and takes off half your line. You feel it between your shoulders all the way home, like a load put down', fx.money(s, -15), fx.popularity(s, 1)) },
    { label: 'Offer to turn the mill for a day.', hint: () => 'Health −2, stress −3', effect: (s) => fx.join('It is a donkey\'s work, and the donkey watches you do it. By evening you are white to the eyelashes, and there is nothing at all beside your name', fx.health(s, -2), fx.stress(s, -3)) },
    { label: 'Say that you only came in to ask the time.', hint: () => 'Stress +4', effect: (s) => fx.join('"It is about the fifth hour," says the baker\'s wife. She follows you out, and stands there, and then she goes back in. You find the end of a loaf on your windowsill', fx.stress(s, 4)) },
  ]);

scene('egen_basket', '🧺', 'The Basket at the Side Door', low,
  () => 'There is a great house on the hill that gives a basket to anyone who will stand in its street before light and be counted. A steward reads out names. You have been there since the cocks. The man before you has brought a litter with the curtains drawn, and says that his wife is in it, ill, and is to have a basket too.\n\n"Put your head out, Galla," says the steward. There is a silence. "She is asleep," says the man.',
  [
    { label: 'Say that you saw her get in.', hint: () => 'Clients +1; 40%: no basket, stress +3; otherwise +8 denarii', effect: (s) => (fx.roll(s, 0.4)
      ? fx.join('The steward draws the curtain. There is a bolster in there with a scarf on. You both go home with nothing, and he insists on giving you a ride', fx.clients(s, 1), fx.stress(s, 3))
      : fx.join('The steward is cold, and wants his breakfast. Two baskets for him and one for you. Round the corner the man opens the curtains and asks if you would care to put yours in beside Galla, who is a bolster', fx.clients(s, 1), fx.money(s, 8))) },
    { label: 'Take your basket and look at the ground.', hint: () => '+8 denarii, stress +2', effect: (s) => fx.join('Bread, a piece of sausage, eight coins in a twist of cloth. The steward has your name wrong. It has been wrong since the spring, and you answer to it', fx.money(s, 8), fx.stress(s, 2)) },
    { label: 'Go home without one.', hint: () => 'Dignitas +1, health −1', effect: (s) => fx.join('Halfway down the hill it seemed a fine thing to have done. You have some cold beans', fx.dignitas(s, 1), fx.health(s, -1)) },
  ]);

scene('egen_cobbler', '👂', 'Below You, a Cobbler', low,
  () => 'The cobbler on the ground floor sings. He has one song. He begins it when he opens his shutters and he has not got to the end of it in the time that you have lived here, because there is a high part that he goes back from.\n\nThis morning there is no song. The shutters are open. He is sitting on his bench with a letter that he cannot read.',
  [
    { label: 'Read it to him.', hint: () => 'Clients +1, stress +2', effect: (s) => fx.join('It is from his brother\'s wife. It is four lines, and you know at the second. You read all four. He thanks you, and looks at your shoes, and says that you had better take them off and let him see to that', fx.clients(s, 1), fx.stress(s, 2)) },
    { label: 'Tell him that it says all is well.', hint: () => 'Stress +4, popularity +1', effect: (s) => fx.join('He puts it behind the lasts, for keeping. The song begins again before noon. You lie on your bed over it and listen to him come up to the high part, and go back', fx.stress(s, 4), fx.popularity(s, 1)) },
    { label: 'Send him to the letter-writer by the fountain.', hint: () => 'Nothing changes', effect: () => 'He goes in the afternoon. He does not sing the next day, nor that month. It is remarkable how much you can hear, in that house, when he does not' },
  ]);

scene('egen_dole', '🌾', 'Somebody Else\'s Ticket', (s) => low(s) && s.year >= -57 && s.year < 330,
  () => 'You do not have a ticket for the public corn. There are only so many, and a man must wait until somebody dies. Now the widow on the second floor has come up, with her hand closed. Her husband\'s ticket is in it. He died last month, in his sleep, and she has told nobody but the undertaker.\n\n"You are about his height," she says.',
  [
    { label: 'Be her husband once a month, and share the corn.', hint: () => '80%: +20 denarii of corn, clients +1; 20%: you are caught, dignitas −3, −20 denarii', effect: (s) => (fx.roll(s, 0.8)
      ? fx.join('You stand in his line and answer to his name. The man behind you asks after your knee. You say that it is a little better', fx.money(s, 20), fx.clients(s, 1))
      : fx.join('The clerk looks at the ticket, and at you, and says that he was at the funeral', fx.dignitas(s, -3), fx.money(s, -20))) },
    { label: 'Tell her to report it, and put your own name down.', hint: () => 'Dignitas +1, stress +2', effect: (s) => fx.join('She does as you say, because you can read. The ticket goes to a man in another street. She nods to you on the stairs, but she does not stop', fx.dignitas(s, 1), fx.stress(s, 2)) },
    { label: 'Find her a man of the right height.', hint: () => 'Clients +1', effect: (s) => fx.join('There is a porter at the oil wharf who will do it for a third. He puts on the dead man\'s cap to go, which is not needed. She says that it gave her a turn', fx.clients(s, 1)) },
  ], { cooldown: 120 });

scene('egen_lamp', '🕯', 'No Oil', low,
  () => 'You have come to the end of the oil, and it is not yet the end of the month. It is dark at the eleventh hour now. From your window you can see into a dining room across the street where they have, you have counted them, thirty-one lamps.\n\nBy leaning out a little, with a book, you can read by it.',
  [
    { label: 'Read by their light.', hint: (s) => `${pct(readOdds(s))}: Learning improves; health −1`, effect: (s) => (fx.roll(s, readOdds(s))
      ? fx.join('They dine late, and you finish the book. Towards midnight somebody over there comes to the window and moves a lamp a hand\'s breadth nearer to it, and goes away again', fx.improve(s, 'learning'), fx.health(s, -1))
      : fx.join('You get to the shipwreck. Then somebody over there closes a shutter, not unkindly, because of the draught', fx.health(s, -1))) },
    { label: 'Go to bed, and think.', hint: () => 'Stress +2', effect: (s) => fx.join('You think about money, in the dark, from one end to the other. There is not much of it, but it takes until morning', fx.stress(s, 2)) },
    { label: 'Go down and sit in the cookshop until they close.', hint: () => '−2 denarii, stress −3', blocked: coins(2), effect: (s) => fx.join('It is warm there, and somebody has a story about a goose. You make one cup last through all of it', fx.money(s, -2), fx.stress(s, -3)) },
  ]);

scene('egen_creditor', '🛁', 'A Man in the Hot Room', owing,
  (s) => `The banker's man bathes at the same hour as you. He never speaks of it. He sits down on the bench beside you with nothing on, like everyone, and says that it is hot; and then he says a number, as another man might mention the weather. Today the number was ${Math.max(1, Math.round(-s.player.money)).toLocaleString('en-US')} denarii.\n\nSeven men heard it. One of them has moved along the bench.`,
  [
    { label: '"You shall have it. And a towel, you are dripping."', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: popularity +2, stress −2; otherwise dignitas −3`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 8))
      ? fx.join('They laugh, and he laughs with them. It is harder to say a number to a man who has handed you a towel. He says it again next week, but lower', fx.popularity(s, 2), fx.stress(s, -2))
      : fx.join('Nobody laughs. He folds the towel, and lays it on the bench between you', fx.dignitas(s, -3))) },
    { label: 'Bathe at another hour, with the old men.', hint: () => 'Stress +3, influence −1', effect: (s) => fx.join('The water is cold by then, and so is the talk. On the third day he is there, on the bench, among the old men. "It is quieter," he says', fx.stress(s, 3), fx.influence(s, -1)) },
    { label: 'Ask him what he would do, in your place.', hint: () => 'Stress −3', effect: (s) => fx.join('He thinks about it honestly. Then he says that he would never have been in your place. But he tells you which of his masters gives time to a man who comes to him first, and which does not', fx.stress(s, -3)) },
  ], { cooldown: 36 });

scene('egen_porter', '🚪', 'The Porter Has Been Told', owing,
  () => 'You have dined in this house. You know which step is loose. The porter knows you too, he has known you for years, and he has come out on the step and pulled the door to behind him.\n\nThe master is not at home. Over the wall, quite near, you can hear the master telling the story about the mule.',
  [
    { label: 'Wait until he gets to the end of the story.', hint: () => 'Stress −2, dignitas −1', effect: (s) => fx.join('You and the porter stand there side by side and hear it out. It is a good story, and he tells it badly. At the end the porter opens the door a crack, for the laugh, and closes it. "Not at home," he says', fx.stress(s, -2), fx.dignitas(s, -1)) },
    { label: '"Tell him that I called, and that I was not at home either."', hint: () => 'Dignitas +2, influence −2', effect: (s) => fx.join('The porter says it over to himself, so as to have it right. He is looking forward to it. You are not asked there again, and the line is all over the street by the evening', fx.dignitas(s, 2), fx.influence(s, -2)) },
    { label: 'Ask the porter how his boy is.', hint: () => 'Clients +1', effect: (s) => fx.join('He has five now. The eldest is a groom. He walks with you to the corner, which he is not supposed to do', fx.clients(s, 1)) },
  ]);

scene('egen_silver', '🍽', 'Out by the Back', (s) => owing(s) && !low(s) && !humbleBorn(s),
  () => 'There is a man who buys silver after dark, and is discreet. He has a covered cart. He takes up your grandfather\'s big dish, turns it over, breathes on it, and names a price which is for the weight.\n\nThere is a dent in the rim. Everyone in the family knows how it came there, and he has just knocked something off for it.',
  [
    { label: 'Let it go.', hint: () => '+800 denarii, stress +5', effect: (s) => fx.join('He wraps it in sacking, like a fish. You find that you have told him about the dent. He listens until you have finished, and does not change the price', fx.money(s, 800), fx.stress(s, 5)) },
    { label: 'Keep the dish, and give him the spoons.', hint: () => '+300 denarii, stress +1', effect: (s) => fx.join('Twenty-four spoons. After that you dine off your grandfather\'s dish, when you dine, with your fingers', fx.money(s, 300), fx.stress(s, 1)) },
    { label: 'Send him away.', hint: () => 'Stress +3, dignitas +1', effect: (s) => fx.join('"I come by on the Nones," he says. He says it to everybody, and he says it kindly', fx.stress(s, 3), fx.dignitas(s, 1)) },
  ], { cooldown: 120 });

/** for the tests */
export const PAUPER_DAYS = Object.keys(EVENTS).filter((id) => id.startsWith('egen_'));
