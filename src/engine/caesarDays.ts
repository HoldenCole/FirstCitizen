// Scenes that only the man on the throne meets (R545e): the petition held out as if to an elephant, the guard's birthday
// wishes, the freedman who has read every letter, the guest who eats nothing, the friend who no longer jokes. They come by
// lot in the months in which a private man would have met his own (data/ranks.ts gives them to Caesar alone), each at long
// intervals. After things told of the emperors: Augustus to the man who trembled with his petition (Suetonius, Augustus 53),
// and on the benches when a friend was tried (56); Agrippina refusing the apples at Tiberius' table (Tacitus, Annals 4.54);
// the knight charged over a garden sold with the emperor's statue in it (1.73); the men who left the emperor a share so
// that the rest of the will would stand.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import { onThrone } from './whoNow';
import { inRomeNow } from './presence';
import { clamp, pick, rand } from './rng';
import * as fx from './effects';
import { addOpinion, age, sgn, shortName } from './util';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const senate = (s: GameState, d: number): string => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + d, 0, 100); return `The Senate's favour ${sgn(d)}`; };
const guard = (s: GameState, d: number): string => { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + d, 0, 100); return `The soldiers' loyalty ${sgn(d)}`; };
const him = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid ?? '')];
const his = (s: GameState, c: Ctx, d: number, why: string): string => { const p = him(s, c); if (!p) return ''; addOpinion(p, d, why); return `${shortName(p)}'s opinion ${sgn(d)}`; };
const short = (n: number) => (s: GameState): string | null => (s.player.money < n ? `You need ${n.toLocaleString('en-US')} denarii in the privy purse.` : null);

/** Senators at hand in Rome, by how they think of him. */
const men = (s: GameState, ok: (p: Person) => boolean): Person[] => Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.senator && !p.exiled && !s.families[p.familyId]?.isPlayer && age(s, p) >= 28 && inRomeNow(s, p) && ok(p));
const guest = (ok: (p: Person) => boolean, most: boolean) => (s: GameState): Ctx | undefined => {
  const l = men(s, ok).sort((a, b) => (most ? b.opinion - a.opinion : a.opinion - b.opinion)).slice(0, 3);
  return l.length ? { pid: pick(s, l).id } : undefined;
};
const near = (s: GameState, c: Ctx): boolean => { const p = him(s, c); return !!p?.alive && !p.exiled && inRomeNow(s, p); };
const wary = (p: Person) => p.opinion < 5;
const fond = (p: Person) => p.opinion >= 10;

/** A scene of his: in Rome, on the throne, and not again for years. */
function day(id: string, image: string, title: string, text: (s: GameState, c: Ctx) => string, options: EventOption[], more: Partial<EventDef> = {}): void {
  const { weight, valid, ...rest } = more;
  EVENTS[id] = {
    id, image, title: () => title, text, options, cooldown: 60, ...rest,
    weight: (s) => (onThrone(s) && s.player.inRome ? weight?.(s) ?? 2 : 0),
    valid: (s, c) => onThrone(s) && s.player.inRome && (valid?.(s, c) ?? true),
  };
}

day('caes_petitioner', '📜', 'A Man With a Petition',
  () => 'He has stood on the steps since before light, and now that you are in front of him he cannot let go of the paper. He puts it out, and draws it back, and puts it out again. The guard have their eyes on his other hand.\n\nIt is about a well.',
  [
    { label: '"You look like a man giving a coin to an elephant."', hint: () => 'Popularity +2, stress −2', effect: (s) => fx.join('He laughs because everyone else does, and then he finds that he is really laughing, and tells you about the well. It is a dull case, and he is in the right', fx.popularity(s, 2), fx.stress(s, -2)) },
    { label: 'Take it, and pass it to the secretary behind you.', hint: () => 'Nothing changes', effect: () => 'The paper goes back over three shoulders into a basket. He bows to your back. In the spring somebody writes "granted" on it, in a hand that is not yours' },
    { label: 'Have the steps kept clear from now on.', hint: () => 'The soldiers\' loyalty +2, popularity −3', effect: (s) => fx.join('After that there is a rope, and a man at the end of the rope. The mornings are very quiet', guard(s, 2), fx.popularity(s, -3)) },
  ]);

day('caes_donative', '🛡', 'The Guard Remembers the Day',
  (s) => `The tribune of the guard has come to wish you joy of your birthday. He has polished himself for it. The men have all been wishing you joy too, he says; they have been talking of nothing else in the barracks. They have been remembering other birthdays, under other men, and what was given.\n\nHe is not asking for anything. He says so ${s.flags.senateFavour !== undefined && s.flags.senateFavour < 35 ? 'three times' : 'twice'}.`,
  [
    { label: 'Give them what was given before.', hint: () => '−40,000 denarii; the soldiers\' loyalty +8', blocked: short(40_000), effect: (s) => fx.join('The chests go down the hill that afternoon, and the cheering comes up it. You are a much loved man until the summer', fx.money(s, -40_000), guard(s, 8)) },
    { label: 'Go down yourself, and eat what they eat.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 9))}: the soldiers' loyalty +5; otherwise −3`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'martial', 9))
      ? fx.join('You drink out of a helmet, and it is remembered that you did not wipe the rim. They would still rather have had the money', guard(s, 5))
      : fx.join('They stand up when you come in and stay standing, and the lentils get cold. You ask a man his name, and he tells you, and there you both are', guard(s, -3))) },
    { label: 'Thank him, and say nothing about money.', hint: () => 'The soldiers\' loyalty −6, dignitas +3', effect: (s) => fx.join('He salutes very correctly. For some weeks the men on your door look at the wall opposite, and not at you', guard(s, -6), fx.dignitas(s, 3)) },
  ], { weight: (s) => ((s.flags.legionLoyalty ?? 60) < 70 ? 3 : 1), cooldown: 36 });

day('caes_secretary', '✒', 'The Man Who Reads Your Letters',
  () => 'He was bought to copy, and freed because he copied well, and for years every letter that has come to you has gone through his hands first. He knows which governor drinks. He knows what you wrote home in your worst winter, and what you did not send.\n\nThis morning he mentions, while he sands a page, that he is thinking of buying a house. It is a large house. He mentions the price, and goes on sanding.',
  [
    { label: 'Give him the house.', hint: () => '−30,000 denarii; stress −3; nobles sneer: the Senate\'s favour −3', blocked: short(30_000), effect: (s) => fx.join('He is so moved that he has to sit down, which nobody does in that room. By the end of the month there are senators waiting in his hall, and he is civil to all of them', fx.money(s, -30_000), fx.stress(s, -3), senate(s, -3)) },
    { label: '"You have a good memory. It would be a pity to tire it."', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 9))}: influence +3; otherwise stress +6`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'intrigue', 9))
      ? fx.join('He stops sanding. Then he says that on reflection it is a damp house. He has not been so careful with his commas for years', fx.influence(s, 3))
      : fx.join('"It is all in order, Caesar," he says. "I have it all written down, in case I should fall ill." He wishes you a good morning', fx.stress(s, 6))) },
    { label: 'Send him to keep the accounts of a mine in Spain.', hint: () => 'Stress +3; the letters go slowly: the Senate\'s favour +2, influence −3', effect: (s) => fx.join('He takes one box. For half a year nobody can find anything, and you learn how much of governing was knowing which basket', senate(s, 2), fx.influence(s, -3), fx.stress(s, 3)) },
  ]);

day('caes_cousin', '🍇', 'A Guest Who Eats Nothing',
  (s, c) => { const p = him(s, c); return `${p ? shortName(p) : 'Your guest'} is dining with you, on the couch next to yours. He has praised the fish and moved it about. He has broken his bread into small pieces and made a wall of them. He has held the same cup since you sat down, and it is still full.\n\nThe apples come round. You notice that the whole table is watching to see what he will do about the apples.`; },
  [
    { label: 'Choose one for him with your own hand.', hint: () => 'Stress +3; everyone sees what he does', effect: (s, c) => (rand(s) < 0.5
      ? fx.join('He thanks you, and looks at it from all sides, and gives it to the slave behind him to keep for later. Nobody says anything at all. The slave is holding it as if it were hot', his(s, c, -6, 'You offered him an apple'), fx.stress(s, 3))
      : fx.join('He looks at you, and then he eats it, all of it, with the core. Tears stand in his eyes. Then nothing happens, and he begins to laugh, and cannot stop', his(s, c, 10, 'He ate your apple, and lived'), fx.stress(s, 3))) },
    { label: 'Eat from his dish, and pass it back.', hint: () => 'His opinion +8, dignitas −1', effect: (s, c) => fx.join('You take a piece of his fish, off his plate, and tell him that the cook has been too free with the pepper. After a time he tries it himself, and agrees', his(s, c, 8, 'You ate from his dish'), fx.dignitas(s, -1)) },
    { label: 'Say nothing. Remember it.', hint: () => 'Influence +2; his opinion −4', effect: (s, c) => fx.join('You talk about his estates. He goes home early, and hungry, and by morning everyone knows that he did both', fx.influence(s, 2), his(s, c, -4, 'He was afraid of your table')) },
  ], { ctx: guest(wary, false), valid: near });

day('caes_friend', '🍷', 'A Friend Who Used to Be Funny',
  (s, c) => { const p = him(s, c); return `${p ? shortName(p) : 'An old friend'} has known you since you owed him money. He did a voice, in those days, that was your voice, and he did it to your face, and you had to leave the room.\n\nHe has dined here tonight, and you have asked him for the voice. He says that he has forgotten it. He says that everything you have said this evening has been very interesting.`; },
  [
    { label: 'Do his voice, until he gives in.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: stress −8 and his opinion +8; otherwise stress +4`, effect: (s, c) => (fx.roll(s, fx.checkChance(s, 'oratory', 8))
      ? fx.join('It takes most of a jug. Then he does it, quite quietly, with his eye on the door, and it is still you: older, and rather slower at the ends of the sentences', his(s, c, 8, 'You laughed at yourself with him'), fx.stress(s, -8))
      : fx.join('He laughs at once, a little before the end. You have heard that laugh from the whole Senate', fx.stress(s, 4))) },
    { label: 'Let him go home early.', hint: () => 'Stress +3; his opinion +3', effect: (s, c) => fx.join('He is out of his chair before you have finished the sentence. In the hall you hear him say something to the doorkeeper, and the doorkeeper shout with laughter', his(s, c, 3, 'You let him go home'), fx.stress(s, 3)) },
    { label: 'Give him a province. He will write you letters from it.', hint: () => 'His opinion +12, influence −2', effect: (s, c) => fx.join('From there he is a little funny again, on paper. It seems to need about a thousand miles', his(s, c, 12, 'You gave him a province to be funny in'), fx.influence(s, -2)) },
  ], { ctx: guest(fond, true), valid: near });

day('caes_taster', '🍽', 'The Taster Is Unwell',
  () => 'Between the eggs and the fish the boy who tastes your food puts his hand to his stomach and sits down on the floor. The table stops. Twenty people look at what is in their hands.\n\nThe doctor kneels down by him. The cook has been fetched, and is standing between two soldiers in his apron. "I had some plums," the boy says. "Before."',
  [
    { label: 'Go on with your dinner.', hint: () => '95%: dignitas +4, the soldiers\' loyalty +2; 5%: health −20', effect: (s) => (fx.roll(s, 0.95)
      ? fx.join('You take up the egg and finish it, and ask for the salt. It was plums. Nobody at that table will ever forget the way you asked for the salt', fx.dignitas(s, 4), guard(s, 2))
      : fx.join('It was not plums. You are three weeks in bed, and the boy, who is young, is up in two days', fx.health(s, -20))) },
    { label: 'Send everything back, and have the cook questioned.', hint: () => 'Stress +4, popularity −2', effect: (s) => fx.join('It was plums. The new cook has a very light hand, and is afraid of the salt, and everything in the palace tastes of water from then on', fx.stress(s, 4), fx.popularity(s, -2)) },
    { label: 'Ask how many plums.', hint: () => 'Stress −3', effect: (s) => fx.join('"Forty," he says. Somebody begins to laugh, and then it is a dinner again. You have his name asked for, afterwards. You had never known it', fx.stress(s, -3)) },
  ]);

day('caes_statue', '🗿', 'A Garden Sold With You in It',
  (s, c) => { const p = him(s, c); return `${p ? shortName(p) : 'A senator'} has sold a garden, with its trees, its fishpond and its statues. One of the statues was of you. An informer has written this down and brought it in as treason: he has sold Caesar, along with some box hedges.\n\nThe man is in the anteroom. He has brought the contract with him, and somebody else's toga.`; },
  [
    { label: '"I was not made a statue in order to ruin my neighbours."', hint: () => 'The Senate\'s favour +4, his opinion +12', effect: (s, c) => fx.join('The charge is struck out. He kisses your hand, and then offers to buy the garden back, and it turns out that he had got a very good price', senate(s, 4), his(s, c, 12, 'You threw out the charge about the statue')) },
    { label: 'Let the Senate look into it.', hint: () => 'The Senate\'s favour −4, his opinion −15, influence +4', effect: (s, c) => fx.join('It takes the Fathers four days to acquit him, because nobody wants to be the first to say it is nonsense. There is a great demand, that month, for bronze polish', senate(s, -4), his(s, c, -15, 'You let him be tried over a statue'), fx.influence(s, 4)) },
    { label: 'Ask what the statue was like.', hint: () => 'Stress −3, his opinion +5', effect: (s, c) => fx.join('He says that it was very like. Then he says that it was not at all like. The informer has gone home by the time he has finished', his(s, c, 5, 'You asked about the statue'), fx.stress(s, -3)) },
  ], { ctx: guest(() => true, false), valid: near });

day('caes_letter', '✉', 'A Governor Jumps',
  () => 'In the winter you wrote to a governor in the East, about roads, and put at the end that you had once drunk a good wine from a village called Aphaca, and wondered if they still made it.\n\nHis answer has come. The road is not mentioned. He has moved the village. It is now nearer the harbour, with its vines, so that the wine may reach you fresh; and he begs to know whether the red or the white was meant.',
  [
    { label: 'Write that they are to be moved back.', hint: () => '−8,000 denarii; popularity +2, stress +3', blocked: short(8_000), effect: (s) => fx.join('You put it as gently as you can, and he falls ill with fright. The village goes home, with money. The vines do not like it, and there is no wine from there again', fx.money(s, -8_000), fx.popularity(s, 2), fx.stress(s, 3)) },
    { label: '"The white." Keep him in his province.', hint: () => 'Influence +2, stress −2', effect: (s) => fx.join('Two hundred jars arrive before midsummer. It is not very good. You must have been young when you drank it', fx.influence(s, 2), fx.stress(s, -2)) },
    { label: 'Recall him, and write shorter letters.', hint: () => 'The Senate\'s favour +2, influence −2', effect: (s) => fx.join('He never learns what he did. From now on your secretary reads the last line of every letter back to you, twice, before it is sealed', senate(s, 2), fx.influence(s, -2)) },
  ]);

day('caes_dinner', '🛏', 'Where Caesar Sits',
  (s, c) => { const p = him(s, c); return `${p ? shortName(p) : 'A senator'} has had you to dinner, and has borrowed for it: you know the silver, it belongs to his brother-in-law. You have the place of honour, with nobody very near you. The guard have tasted everything and moved a lamp.\n\nNobody will begin until you do, and nobody will go on when you stop. You put down your spoon to scratch your ear, and twelve spoons go down.`; },
  [
    { label: 'Eat slowly, all of it, so that they get their dinner.', hint: () => 'His opinion +8, health −1', effect: (s, c) => fx.join('Seven courses. You lie awake most of the night with your hand on your stomach. He tells it for the rest of his life: Caesar had the second helping', his(s, c, 8, 'You ate his whole dinner'), fx.health(s, -1)) },
    { label: 'Leave after the first course.', hint: () => 'His opinion −8, stress −4', effect: (s, c) => fx.join('In the street you hear the noise begin behind you, all at once, plates and voices and somebody singing. They sound like nice people', his(s, c, -8, 'You left his dinner'), fx.stress(s, -4)) },
    { label: 'Ask them what the city says of you.', hint: () => 'Influence +2, stress +3', effect: (s) => fx.join('The city says that the harvest was good, the city says that you look well, and an old man at the end, who is deaf, says loudly that he had thought you were taller', fx.influence(s, 2), fx.stress(s, 3)) },
  ], { ctx: guest((p) => p.opinion >= 0, true), valid: near });

day('caes_advocate', '⚖', 'On the Benches',
  (s, c) => { const p = him(s, c); return `${p ? shortName(p) : 'An old friend'} is to be tried in the Forum three days from now, over a dead man's will. Years ago you would have spoken for him. If you speak for him now, there is no trial, because no jury alive will vote against you; and if you stay away, there is no trial either, because then they will all know what you think.\n\nHe has not asked. He has only told you which day it is.`; },
  [
    { label: 'Go, and sit on the benches, and say nothing.', hint: () => '70%: he is acquitted, his opinion +15, the Senate\'s favour +2; 30%: he is condemned to pay, his opinion −3, the Senate\'s favour +4', effect: (s, c) => (fx.roll(s, 0.7)
      ? fx.join('You sit there for some hours like a post. The jury look at the ceiling, at the floor, and at one another. They acquit him, and it is allowed that you did not even cough', his(s, c, 15, 'You sat on the benches at his trial'), senate(s, 2))
      : fx.join('You sit there for some hours like a post, and they find against him. The foreman is the colour of wax. "Quite right," you say to him on the way out, and his knees go', his(s, c, -3, 'You sat by while he lost'), senate(s, 4))) },
    { label: 'Speak for him.', hint: () => 'He is acquitted: his opinion +20, the Senate\'s favour −6', effect: (s, c) => fx.join('It is a good speech, you think. It is hard to tell: they acquit him during the second sentence', his(s, c, 20, 'You spoke for him in court'), senate(s, -6)) },
    { label: 'Leave Rome for the week.', hint: () => 'His opinion −10, stress −3', effect: (s, c) => fx.join('You go and look at some oxen. He pays, and is polite to you ever after', his(s, c, -10, 'You left Rome the week of his trial'), fx.stress(s, -3)) },
  ], { ctx: guest(fond, true), valid: near });

day('caes_theatre', '🎭', 'The Whole Theatre Turns Round',
  (s) => `The actor on the stage is an old miser. He counts his money, bites a coin, and says to the audience: "And they call the other one mean!" It is an old play, and an old line. But a man in the top rows laughs, and then forty laugh, and then nine thousand people turn round on their seats and look up at your box.\n\nThe actor has seen where they are looking, and stands there with the coin in his mouth.${s.player.popularity < 30 ? ' They have not laughed much this year.' : ''}`,
  [
    { label: 'Throw him a purse.', hint: () => '−1,000 denarii; popularity +5', blocked: short(1_000), effect: (s) => fx.join('It lands on the boards and bursts. He goes after the coins on his knees, still the miser, biting them, and the theatre comes down', fx.money(s, -1_000), fx.popularity(s, 5)) },
    { label: 'Laugh, a little late.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: popularity +3; otherwise popularity −2`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 8))
      ? fx.join('They have been waiting for it, and they cheer it as if you had won something', fx.popularity(s, 3))
      : fx.join('You laugh by yourself for about as long as it takes to notice', fx.popularity(s, -2))) },
    { label: 'Look at the stage until they do.', hint: () => 'Dignitas +2, popularity −3', effect: (s) => fx.join('It takes a long time. The miser takes the coin out of his mouth and goes on, in a smaller voice, with the scene about the cook', fx.dignitas(s, 2), fx.popularity(s, -3)) },
  ]);

day('caes_walk', '🌙', 'A Street You Used to Know',
  () => 'You had a mind to walk, after dark, in the street where you used to buy fried dough when you were young. You said so at noon. By dusk the guard have been through it, and the dough man has been found, washed, and put behind his pan with a soldier on each side of him.\n\nThere is nobody else in the street at all. Every shutter is closed. Behind the shutters people are holding their breath.',
  [
    { label: 'Eat the dough.', hint: () => 'Stress −4, −10 denarii', effect: (s) => fx.join('He has made it with honey, because it is for you. It never had honey. You tell him that it is just as it was, and he begins to cry', fx.money(s, -10), fx.stress(s, -4)) },
    { label: 'Go home by the other gate, in a borrowed cloak.', hint: () => '85%: stress −8, popularity +1; 15%: you are knocked down in the dark, health −8', effect: (s) => (fx.roll(s, 0.85)
      ? fx.join('For the length of an hour nobody gets out of your way. A woman calls you a clumsy ox. You think about it with pleasure for weeks', fx.stress(s, -8), fx.popularity(s, 1))
      : fx.join('Somebody who wants the cloak hits you behind the ear. He runs when he sees the shoes. The tribune of the guard does not sleep for a month', fx.health(s, -8))) },
    { label: 'Knock on a shutter.', hint: () => 'Stress +4', effect: (s) => fx.join('After a very long time a voice says that there is no one there', fx.stress(s, 4)) },
  ]);

day('caes_legacy', '⚱', 'Left to Caesar',
  () => 'A man in Capua whom you never met has died, and has left you a third of everything he had. It says in the will: "to the best of princes, whom I loved." The rest is for his two boys. A lawyer has come with the papers, and the boys have come with the lawyer.\n\nIt is quite usual. If Caesar has a share, nobody dares to upset the rest. The elder boy has learned a short speech about how glad they are.',
  [
    { label: 'Take what he left you.', hint: () => '+25,000 denarii, popularity −2', effect: (s) => fx.join('He says his speech very well. The younger one asks, on the way out, whether that was him, and is hushed', fx.money(s, 25_000), fx.popularity(s, -2)) },
    { label: 'Give it back to the boys.', hint: () => 'Popularity +3, the Senate\'s favour +2', effect: (s) => fx.join('The lawyer is alarmed. He asks for it in writing: who will respect the will if you do not want it? So you write under it, with your own hand, that you will be angry if anybody touches it', fx.popularity(s, 3), senate(s, 2)) },
    { label: 'Take it, and pay it to them when they are of age.', hint: () => 'The Senate\'s favour +3, stress +1', effect: (s) => fx.join('It goes down in the books under their names. The elder thanks you, and forgets the end of his speech, and stands there trying to find it', senate(s, 3), fx.stress(s, 1)) },
  ]);

/** for the tests: his own scenes */
export const CAESAR_DAYS = Object.keys(EVENTS).filter((id) => id.startsWith('caes_'));
