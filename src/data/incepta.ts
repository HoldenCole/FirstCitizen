// What a boy sets out to do (R891): things that take five goes, one in a month, and are worth having done. Two are open to him at a
// time; each go costs action points, and some can go wrong and have to be tried again. What comes of it is his to keep. The young
// ones come first, then a boy of ten or so, then a big boy's. Names in braces are filled in by engine/noti.ts.
import type { StatKey } from '../engine/types';
import type { Gain, Role } from './noti';
import type { Spot } from './vicus';

export interface Go { say: string; then: string; /** a risk: a plain chance, or a check of a skill */ p?: number | [StatKey, number]; bad?: string }
export interface Inceptum { id: string; name: string; why: string; at: Spot; ages: [number, number]; /** in action points, each time */ cost: 2 | 3; /** nothing without him */ who?: Role; goes: readonly [Go, Go, Go, Go, Go]; g: Gain }

export const INCEPTA: readonly Inceptum[] = [
  // ——— seven to ten ———
  { id: 'swim', name: 'Learn to swim', why: 'Everybody can but you. {foe} has mentioned it.', at: 'bridge', ages: [7, 10], cost: 2, g: { health: 6, popularity: 1 }, goes: [
    { say: 'Stand in it up to your neck', then: 'It is a good deal colder than it looks, and it pulls. You stand there until your teeth hurt.' },
    { say: 'Put your head under', p: 0.7, then: 'There is a whole other noise down there. You come up laughing.', bad: 'You come up with half the river in your nose, and go home.' },
    { say: 'Kick, with a plank', then: 'The plank swims well. You go where the plank goes.' },
    { say: 'Let go of the plank', p: ['martial', 4], then: 'Four strokes. You counted them. Nobody was holding anything.', bad: 'You and the plank part, and then you are very glad to meet again.' },
    { say: 'Swim to the second pier and back', then: 'You touch it, and turn round, and {pal} is on the bank with his mouth open.' } ] },
  { id: 'dog', name: 'Win the yellow dog', why: 'It bites everybody. It has a good face.', at: 'yard', ages: [7, 10], cost: 2, g: { stress: -10, popularity: 2, x: 'calm' }, goes: [
    { say: 'Sit down a long way off', then: 'It looks at you until dark, and then it goes home, wherever that is.' },
    { say: 'Leave it your crusts', then: 'They are gone in the morning. It may have been the dog.' },
    { say: 'Sit a little nearer', p: 0.65, then: 'It growls, but as people do who are thinking of something else.', bad: 'It has your sandal. You will not be getting that back.' },
    { say: 'Hold out your hand', p: 0.65, then: 'It smells every finger, one after another, like a man counting.', bad: 'It was not the day for it. You have four small holes in your thumb.' },
    { say: 'Call it', then: 'It comes as if it had been waiting for you to think of it. It sleeps across your door from now on.' } ] },
  { id: 'raft', name: 'Build a raft', why: 'The river goes somewhere. You have never seen where.', at: 'bridge', ages: [7, 11], cost: 2, g: { up: 'stewardship', stress: -4 }, goes: [
    { say: 'Find the wood', then: 'Two doors, a shutter and most of a bed. You do not ask the shutter where it comes from.' },
    { say: 'Talk the ropemaker out of some rope', p: ['oratory', 4], then: 'He gives you the end of a coil, to see the back of you.', bad: 'He gives you a broom instead, and a whole floor.' },
    { say: 'Tie it together', then: '{pal} knows one knot. It is on there thirty times.' },
    { say: 'See whether it floats', p: 0.6, then: 'It floats, a little on one side, like a man listening.', bad: 'It goes down by the corner, with great dignity. You will need a better bed.' },
    { say: 'Go down the river on it', then: 'You go under two bridges, singing, and come home on a cart of cabbages. You know where the river goes now: it goes on.' } ] },
  { id: 'walls', name: 'Read every wall in the quarter', why: 'They are all covered with writing, and nobody will tell you what it says.', at: 'lane', ages: [7, 10], cost: 2, g: { up: 'learning' }, goes: [
    { say: 'Begin at your own door', then: 'It says that somebody loves somebody. The second name has been changed.' },
    { say: 'Do the shop fronts', then: 'Oil, bread, and a word that the baker says you are not to read out.' },
    { say: 'Do the tombstones by the gate', p: ['learning', 4], then: 'It is a dead man, talking to whoever goes by. He says good day. You say it back.', bad: 'The letters lean on one another like drunks. You get as far as how old he was.' },
    { say: 'Ask what the short ones mean', then: 'They are all first letters. Once you have that, the whole city begins to talk at once.' },
    { say: 'Read a notice out to the crowd', then: 'They had stood in front of it for an hour, each waiting for the next man to say. It is about drains.' } ] },
  { id: 'nuts', name: 'Win every nut in the street', why: 'You have one nut. Everybody has to begin somewhere.', at: 'shop', ages: [7, 10], cost: 2, g: { money: 30, popularity: 2 }, goes: [
    { say: 'Play with the one you have', then: 'One nut, one flat stone, one afternoon. You have six.' },
    { say: 'Play the baker\'s boy', p: 0.65, then: 'He throws as his father bakes: too hard. You have thirty.', bad: 'He cleans you out, and lends you one to start again, which is worse.' },
    { say: 'Play the twins', p: ['intrigue', 4], then: 'One of them nods to the other before he throws. After that it is easy. A hundred and four.', bad: 'They nod to each other. You see it when you are halfway home.' },
    { say: 'Play {foe}', p: 0.6, then: 'He plays well, and then he plays angry. You need a sack.', bad: 'He plays well. He lets you keep the sack.' },
    { say: 'Sell them to the man with the sweets', then: 'He counts them into his jar like a banker. You have real money, and one nut.' } ] },
  { id: 'roofs', name: 'Cross the quarter over the roofs', why: '{puella} says that it can be done. She says that you cannot.', at: 'hill', ages: [8, 11], cost: 2, who: 'puella', g: { b: 2, health: 4, x: 'luck' }, goes: [
    { say: 'Learn the first three', then: 'The second has a loose tile, the third has a goose, and you are to step on neither.' },
    { say: 'Find a plank for the gap', then: 'It is somebody\'s bench. It will be back before he wants to sit down.' },
    { say: 'Walk the ridge', p: 0.65, then: 'You do not look down until you are over, and then you look for a long time.', bad: 'You do it sitting, backwards. She says that it does not count.' },
    { say: 'Do it with the wind blowing', p: ['martial', 5], then: 'You lean on it as you would on a friend. It is rather like flying.', bad: 'The wind has other plans. You spend the evening behind a stack of tiles.' },
    { say: 'Go from one end to the other', then: 'She is there before you, eating a fig. "Well," she says, "it took you long enough." She gives you half.' } ] },
  { id: 'bird', name: 'Teach a jackdaw to talk', why: 'It fell out of the fig tree, and it is very ugly, and it looked at you.', at: 'fig', ages: [7, 11], cost: 2, g: { popularity: 4, stress: -6 }, goes: [
    { say: 'Feed it until it can fly', then: 'It eats more than {pal}. It can fly now, and does not see why it should.' },
    { say: 'Say one word to it all day', then: 'You say "Hail" four hundred times. It looks at you as your grandmother does.' },
    { say: 'Try it with cheese', p: 0.6, then: '"Hail," it says, quite clearly, to the cheese.', bad: 'It eats the cheese, and says nothing, and looks pleased.' },
    { say: 'Teach it {foe}\'s name', then: 'It has the name in two days. What it says after the name it has picked up by itself.' },
    { say: 'Sit it on the shop counter', then: 'People come from the next quarter to be greeted by it. One old man comes every day, and says good day back.' } ] },
  { id: 'den', name: 'Dig out a place of your own', why: 'A hole behind the old storehouse, and steps in it, going down.', at: 'store', ages: [7, 11], cost: 2, g: { o: { comes: 2 }, stress: -6, x: 'place' }, goes: [
    { say: 'Go down with a lamp', then: 'Eleven steps, a room, and a great many jars with nothing in them. Nobody has been here since before you were born.' },
    { say: 'Clear it out', then: 'You carry up earth in your tunics for days. They think at home that it is a new way of being dirty.' },
    { say: 'Prop up the roof', p: ['stewardship', 4], then: 'You put the beam where the crack is, and the crack stops. You feel like an engineer.', bad: 'It comes down in the night, by itself, with nobody in it. You begin again, and a little to the left.' },
    { say: 'Make a door that nobody will see', then: 'It is a broken cart with a broken wheel. You have to lift it by the axle, and only you know that.' },
    { say: 'Spend a night in it', then: 'All of you, one lamp, and a story that goes wrong. {pal} holds somebody\'s hand, and will not say whose.' } ] },
  // ——— nine to thirteen ———
  { id: 'cart', name: 'Build a cart, and carry for people', why: 'Everybody in the quarter has something heavy and a bad back.', at: 'bricks', ages: [9, 13], cost: 2, g: { money: 70, popularity: 1 }, goes: [
    { say: 'Find two wheels', then: 'They are from two different carts. They have agreed to disagree.' },
    { say: 'Make the box', then: 'You hit your thumb four times, and the nail nine. It holds.' },
    { say: 'Get a load up the hill', p: ['martial', 5], then: 'Somebody pulls, somebody pushes, and somebody walks behind with a stone for the wheel. It gets there.', bad: 'The cart goes down again without you. It goes through a wedding.' },
    { say: 'Carry for the oil shop', then: 'Twelve jars, and twelve jars arrive. He counts them as if he were sorry.' },
    { say: 'Carry for the whole quarter', then: '{pal} shouts the prices, and you do the sums. By the new moon you have six customers, and a bad back.' } ] },
  { id: 'war', name: 'Learn a whole battle by heart', why: '{miles} has one. He has never told anybody the end of it.', at: 'rampart', ages: [9, 13], cost: 2, who: 'miles', g: { b: 2, up: 'martial' }, goes: [
    { say: 'Ask who stood where', then: 'He puts a nut for every hundred men. There are a great many nuts.' },
    { say: 'Learn what the horns say', then: 'There is one for "on", and one for "stand", and one that he does not blow for you.' },
    { say: 'Tell him the first half back', p: ['learning', 5], then: 'You have it all, and the weather. He nods at each thing as if you were paying him.', bad: 'You have the cavalry in the river. He says that it would have been better if they had been.' },
    { say: 'Ask how it was lost', then: '"Nobody lost it," he says. "Everybody stepped back one step. That was all it was."' },
    { say: 'Ask for the end', then: 'He tells you, looking at the wall. Then he puts the nuts away, one at a time, and lets you eat the last.' } ] },
  { id: 'tongue', name: 'Learn what {hospes} says to his mule', why: 'He says things in his own language, and laughs, and will not tell you.', at: 'shop', ages: [9, 13], cost: 2, who: 'hospes', g: { b: 2, up: 'learning' }, goes: [
    { say: 'Learn to count in it', then: 'Up to ten. He says that with ten words you can buy anything, and be cheated by anybody.' },
    { say: 'Learn the letters', then: 'They go the other way. You walk into your own street backwards for a day, in your head.' },
    { say: 'Say a whole sentence', p: ['learning', 5], then: 'He puts down the lamp. Nobody has said that to him since his mother.', bad: 'He has to hold on to the mule. You have asked him to marry you.' },
    { say: 'Buy figs in it at the docks', then: 'You get them at his price, and not at yours. That is when you see what it is for.' },
    { say: 'Talk to the mule', then: 'You understand it now. He has been asking the mule for advice, all these years, and the mule was against it.' } ] },
  { id: 'play', name: 'Put on a play in the yard', why: 'There is a wall, and a good echo, and nobody has said that you may not.', at: 'yard', ages: [9, 13], cost: 2, g: { up: 'oratory', popularity: 3 }, goes: [
    { say: 'Choose who is who', then: 'Everybody wants to be the king. You have four kings, and a slave who is you.' },
    { say: 'Make the masks', then: 'Bran and glue. {pal} looks so much better in his that he will not take it off.' },
    { say: 'Learn the words', p: ['learning', 5], then: 'You know your own, and everybody else\'s, and say them along without a sound.', bad: 'You know the first word of every line. It is mostly "O".' },
    { say: 'Go round the doors and tell people', then: 'You say that there will be a murder in it. There was not, but there will be now.' },
    { say: 'Play it', then: 'Forty people, two dogs and a magistrate\'s nurse. They laugh at the murder, and they cry at the slave, and you did that.' } ] },
  { id: 'loaves', name: 'Find out who is taking the bread', why: 'Nine loaves in a week, from nine doorsteps. They are saying that it is you.', at: 'stair', ages: [9, 13], cost: 2, g: { up: 'intrigue', popularity: 2 }, goes: [
    { say: 'Ask at every door', then: 'It is always before light, and always the door with the lamp out. Nobody else had asked.' },
    { say: 'Lie in wait', p: 0.6, then: 'You see a cloak go by, and a hand. It is a small hand.', bad: 'You wake up on the step with a cat on you, and the loaf is gone.' },
    { say: 'Look for crumbs', then: 'They go along the lane, and round the corner, and stop at the one house where nobody has been ill, they say.' },
    { say: 'Talk to the children there', p: ['oratory', 5], then: 'There are four, and the eldest is eight, and there has been no grown person in there since the new moon.', bad: 'The door shuts on your foot. You will have to come with something in your hand.' },
    { say: 'Go and tell the street', then: 'You say it on the fountain, and it gets very quiet. By night there is more bread on that step than they can carry in.' } ] },
  { id: 'nail', name: 'Turn a nail into a mule', why: 'They say that a boy did it once. It took him three swaps and a year.', at: 'lane', ages: [9, 13], cost: 2, g: { up: 'stewardship', money: 20 }, goes: [
    { say: 'Swap the nail', then: 'For a strap. The man needed a nail that minute, and will not need one again.' },
    { say: 'Swap the strap', then: 'For a lamp with a crack in it. You do not hide the crack. You say that it lets the light out.' },
    { say: 'Swap the lamp', p: ['stewardship', 5], then: 'For a goose. It was a bad bargain for somebody, and it was not you.', bad: 'You had a goose in your arms. You ought not to have said how much you liked it.' },
    { say: 'Swap the goose', p: 0.6, then: 'For a kid, to a woman who wanted eggs. You are sorry about the goose.', bad: 'The goose has laid, and now nobody will give you less than you ask, and you do not know what to ask.' },
    { say: 'Go to the mule market', then: 'He is old, and he has one ear. You ride him home through the whole quarter, and sell him to the miller for what he weighs.' } ] },
  { id: 'round', name: 'Run round the whole city', why: 'Outside the wall, all the way, without stopping. {foe} got as far as the third gate.', at: 'rampart', ages: [10, 14], cost: 2, g: { health: 8, popularity: 2 }, goes: [
    { say: 'Run to the first gate', then: 'You are sick behind a tomb, and say that you were reading it.' },
    { say: 'Run every morning', then: 'The bakers know you by now. One of them throws you a crust as you go by, and you catch it.' },
    { say: 'Get past the third gate', p: ['martial', 5], then: 'You do not see it go by. You were thinking about something else, and that is how it is done.', bad: 'Something takes hold of your side and does not let go. You walk home past everybody.' },
    { say: 'Run it in the heat', p: 0.65, then: 'You find the shady side of everything. You could draw the wall with your eyes shut.', bad: 'A carter brings you home between two pigs. They are kind about it.' },
    { say: 'Go all the way round', then: 'You touch the gate that you left from. A guard asks what you are running from. You say, "Nothing," and it is true.' } ] },
  { id: 'board', name: 'Beat {magister} at the board', why: 'Sixty squares and some pebbles. He has not lost since he came to Rome.', at: 'steps', ages: [10, 14], cost: 2, who: 'magister', g: { b: 2, up: 'intrigue' }, goes: [
    { say: 'Lose to him', then: 'It takes him nine moves. He says thank you, which is the worst of it.' },
    { say: 'Lose to him more slowly', then: 'You see it coming this time, from a long way off, like a cart on a straight road.' },
    { say: 'Watch him play the barber', then: 'He does not look at the pebbles. He looks at the barber. You had been looking at the wrong thing.' },
    { say: 'Make him angry', p: ['intrigue', 6], then: 'You give him a pebble for nothing. He cannot let it alone. He thinks about it all through your next six moves.', bad: 'He takes the pebble, and then he takes the rest.' },
    { say: 'Play him before the whole class', then: 'He puts out his hand to move, and there is nowhere to move. He looks at it, and at you. "At last," he says.' } ] },
  // ——— twelve to fifteen ———
  { id: 'ride', name: 'Learn to ride', why: 'There is a man on the Campus who lets boys fall off his horses, if they clean them first.', at: 'campus', ages: [12, 15], cost: 3, g: { up: 'martial', health: 3 }, goes: [
    { say: 'Clean out the stalls', then: 'Three days, and nobody has let you near a horse from the front. You know them all from the other side.' },
    { say: 'Sit on one', then: 'It is higher than a house, and it is alive, and it knows that you do not know.' },
    { say: 'Stay on', p: ['martial', 6], then: 'You stop holding on, and it stops trying. Nobody had told you that it was the same thing.', bad: 'You see the sky, and then the grass, and then a large kind face, looking down.' },
    { say: 'Jump the ditch', p: 0.6, then: 'For as long as you can hold a breath there is nothing under either of you.', bad: 'The horse thinks better of it. You do not have time to.' },
    { say: 'Ride out with the young men', then: 'They had put you at the back. At the river you are at the front, and somebody asks whose son you are.' } ] },
  { id: 'case', name: 'Win a case for {copa}', why: 'The wine merchant says that she owes him for forty jars. She had thirty, and ten of them were vinegar.', at: 'forum', ages: [12, 15], cost: 3, who: 'copa', g: { b: 3, influence: 5, popularity: 3 }, goes: [
    { say: 'Count the jars', then: 'Thirty. You scratch a mark in each of them, and have two neighbours watch you do it.' },
    { say: 'Find out what he did to others', then: 'The barber, the fuller, and a widow in the next street. They had each thought that it was only them.' },
    { say: 'Get a real advocate to listen', p: ['oratory', 6], then: 'You walk beside his litter for a mile, talking. He stops it. He says that he will do it for the fun of it.', bad: 'You walk beside his litter for a mile, talking. He had been asleep.' },
    { say: 'Teach her what to say', then: 'She is to say what happened and then stop. The stopping takes all evening.' },
    { say: 'Bring one of the jars into court', then: 'The judge asks the merchant to drink from it. He looks at the jar, and at the judge, and remembers that it was thirty.' } ] },
  { id: 'boat', name: 'Work for a share in a boat', why: 'She is called the Duck. She goes down to the sea with hides and comes back with fish, most times.', at: 'bridge', ages: [12, 15], cost: 3, g: { money: 130, influence: 1 }, goes: [
    { say: 'Scrape her bottom', then: 'You are under her for two days. You know more about her than the man who owns her.' },
    { say: 'Keep his tally', then: 'He has been doing it with knots. You find a whole bale of hides in the knots that he had forgotten about.' },
    { say: 'Talk him into a share', p: ['stewardship', 6], then: 'One part in twelve, for your work. He spits on his hand. You spit on yours.', bad: 'He says that the last boy wanted a share as well. He does not say what became of him.' },
    { say: 'Send down a load of lamps', p: 0.65, then: 'She comes back with the lamps gone, and money in the jar where the lamps had been.', bad: 'She has sat on a sandbank for eight days, with all your lamps lit, the man says, so that somebody would see.' },
    { say: 'Sell your part', then: 'He buys it back himself. He counts it out twice, and says that you may always come and scrape her.' } ] },
  { id: 'book', name: 'Write the book of your street', why: 'The great men have all got books. Nobody has written down who lived here.', at: 'steps', ages: [12, 15], cost: 3, g: { up: 'learning', dignitas: 1 }, goes: [
    { say: 'Ask the oldest woman in it', then: 'She has been waiting for somebody to ask for sixty years. You fill four tablets, and have got as far as her wedding.' },
    { say: 'Write down who is who', then: 'You find out that the baker and the fuller are cousins, and why they do not speak.' },
    { say: 'Put it in order', p: ['learning', 6], then: 'You begin with the fire, because that is where everybody else begins when they talk.', bad: 'You have it in an order. In the morning it is a different order, and you cannot think what you meant.' },
    { say: 'Copy it out fair', then: 'Your hand hurts to the elbow. You have put in {pal}, and made him a little taller.' },
    { say: 'Read it to them', then: 'They correct you on every page, and shout, and will not go home. Somebody asks whether you could do the next street.' } ] },
  { id: 'places', name: 'Find a place for every one of your band', why: 'You will be a man soon. So will they, and nobody is giving them a toga and a welcome.', at: 'store', ages: [13, 15], cost: 3, g: { popularity: 5, influence: 4, o: { comes: 2 } }, goes: [
    { say: 'Ask each of them what he wants', then: 'None of them had been asked before. One wants to be a cook, and had been ashamed of it.' },
    { say: 'Ask at the docks', then: 'They can use two who do not steal. You think about it honestly, and send them one.' },
    { say: 'Ask a great man\'s steward', p: ['oratory', 6], then: 'He needs a boy who can keep his mouth shut. You say that you have one, and that he has never told you so.', bad: 'He hears you out with his eyes shut. He says that there is a list. There is always a list.' },
    { say: 'Speak for the worst of them', p: 0.6, then: 'You say exactly what is wrong with him. The smith says that he was the same, and that he can start on market day.', bad: 'You say that he is honest. He had been to that shop before.' },
    { say: 'Walk the last one there', then: 'It is {pal}. He goes in without looking back, and then he looks back.' } ] },
  { id: 'name', name: 'Clear a dead man\'s name', why: 'They say that the widow\'s son ran away from his cohort. She has stopped coming to the fountain.', at: 'fountain', ages: [12, 15], cost: 3, g: { up: 'intrigue', popularity: 4 }, goes: [
    { say: 'Ask who said so first', then: 'It goes from mouth to mouth, back and back, and ends with a man who owes her money.' },
    { say: 'Find somebody who was there', then: 'There is one, by the south gate, selling cups. He was in the next tent. He goes on polishing the same cup.' },
    { say: 'Get him to talk', p: ['intrigue', 6], then: 'You say that you suppose he ran too. Then he tells you. He tells you all of it, and he is shouting.', bad: 'He says that he does not remember. His hands do.' },
    { say: 'Bring him to her', then: 'He tells her how her son held the gate of the camp, and that there were five of them, and that he is one of the other four.' },
    { say: 'Have it said aloud', then: 'He says it at the fountain, at the hour when they all come for water. The next morning she is there with her jug, and they make room.' } ] },
  { id: 'voice', name: 'Get your voice under you', why: 'It goes up like a bird in the middle of a word. They wait for it.', at: 'bridge', ages: [12, 15], cost: 3, g: { up: 'oratory' }, goes: [
    { say: 'Shout at the river', then: 'The river does not mind. It is the first who has not laughed.' },
    { say: 'Speak with a pebble in your mouth', then: 'You sound like an uncle of yours. You swallow the second pebble.' },
    { say: 'Speak walking uphill', p: ['oratory', 6], then: 'You get to the top and to the end of the sentence together, and there is breath over.', bad: 'You get to the verb, and have to sit down.' },
    { say: 'Talk down a fishwife', p: 0.55, then: 'She gives you back every word, louder, and then she gives you a fish.', bad: 'You had not known that there were so many words for a boy with long arms.' },
    { say: 'Say a great man\'s speech from the steps', then: 'It is dusk, and there is nobody there but a sweeper. He has stopped sweeping. Your voice stays where you put it.' } ] },
  { id: 'throw', name: 'Throw the champion of the Campus', why: 'He is nineteen, and he oils himself. He has never learned anybody\'s name.', at: 'campus', ages: [13, 15], cost: 3, g: { popularity: 5, health: 4, dignitas: 1 }, goes: [
    { say: 'Let him throw you', then: 'It is over before you have your feet down. You lie there, and think about his left knee.' },
    { say: 'Carry a calf up the steps every day', then: 'It is heavier every day, and so are you. By the end it is a bullock, and it likes it.' },
    { say: 'Learn one hold', then: 'Only one. You do it until you could do it asleep, and then you do it asleep, to {pal}.' },
    { say: 'Try him again', p: ['martial', 7], then: 'He has to use both hands. Somebody in the crowd says so, aloud.', bad: 'He uses one hand, and talks to a friend while he does it.' },
    { say: 'Go for the left knee', then: 'He goes over slowly, like a tree, and looks surprised all the way down. He asks you what your name is.' } ] },
];
