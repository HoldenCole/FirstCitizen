// The last scene of a long contest (engine/certFinis.ts, R814): what is seen of it on the day that it is over, and what he
// does then. One for each contest won and each lost, where the game has no scene of its own for it already (a wedding,
// a command and the citizenship are told elsewhere when they are won). Every answer is sure: the fight is over.
import type { CertKey } from './certamina';

/** what an answer does. `foe` and `aim` are what the beaten man (or the winner), and the great man it was about, think of him */
export interface Dues { dig?: number; pop?: number; inf?: number; str?: number; cl?: number; hp?: number; loy?: number; foe?: number; aim?: number; /** a part of what he owns, paid or got */ pay?: number; get?: number }
export interface FineOpt { say: string; dues: Dues; then: string }
export interface Fine { title: string; /** the ground of its picture: a PlaceId of ui/placeArt.ts */ place: string; /** where he must be for it: in the city, with his army, or away from Rome */ at: 'rome' | 'camp' | 'away'; /** the other man is only spoken of: no face of his in the picture */ gone?: true; text: (foe: string, about: string) => string; opts: (foe: string, about: string) => FineOpt[] }

export const FINES: Partial<Record<CertKey, { won?: Fine; lost?: Fine }>> = {
  ruin: {
    won: { title: 'The Cart at the Side Door', place: 'doorstep', at: 'rome',
      text: (f) => `It is hardly light. Two mules stand in the lane behind the house that was ${f}'s. He comes out last, with a box under his arm. He looks along the wall, and sees who is standing at the corner.`,
      opts: (f) => [
        { say: `Uncover your head as ${f} goes by.`, dues: { foe: 15, dig: 3 }, then: 'He stops, and uncovers his own, and gets up behind the mules. Nobody else was in the lane. By noon all Rome can describe it' },
        { say: 'Buy what is left in the house. It is going cheap.', dues: { pay: 0.05, inf: 6, foe: -10 }, then: `The cook stays on with you. On a doorpost, one above another, you find knife-marks with a year beside each: how tall ${f} was, up to twelve` },
        { say: 'Have the boys sing him to the gate.', dues: { pop: 5, dig: -2, foe: -15 }, then: 'It is a good song, and they sing it all the way to the first milestone. One of the mules sits down. He waits beside it until it is ready, and does not turn round' },
      ] },
    lost: { title: 'A Basket of Figs', place: 'doorstep', at: 'rome', gone: true,
      text: (f) => `A boy of ${f}'s is at your door, with figs. His master has slept well, he says, and hopes that you have too. He looks at the ceiling to remember the rest. He has been told to wait for an answer.`,
      opts: (f) => [
        { say: 'Eat one, and say that they are good.', dues: { str: -4, dig: 1 }, then: 'The boy takes that back word for word. Nobody at the other end can do anything with it' },
        { say: 'Send the basket back with stones in it.', dues: { pop: 2, foe: -10 }, then: 'He gets it as far as the corner, and there he has to be helped by two porters, who ask him what it is, and tell everybody' },
        { say: `Ask ${f} to dinner.`, dues: { foe: 20, dig: -1 }, then: 'He comes, and eats everything, and neither of you says a word about it. At the door he takes hold of your arm. "You very nearly did it," he says' },
      ] },
  },
  avenge: {
    won: { title: 'It Takes Four Words', place: 'tomb', at: 'rome', gone: true,
      text: () => 'There is nobody else on the road. You have brought wine, and a lamp, and the news. You say it aloud, and it takes four words. Your father\'s name is on the stone, and under it there is room.',
      opts: () => [
        { say: 'Pour out the wine, and go home.', dues: { str: -6 }, then: 'It goes into the ground quite fast. You had thought that there would be more to it, and there is not, and that is all right' },
        { say: 'Have a line cut under his name.', dues: { pay: 0.02, dig: 4 }, then: 'The mason asks what it should say, and you tell him, and he counts it on his fingers. "They\'ll stop for that," he says' },
        { say: 'Stay until the lamp goes out.', dues: { str: -10, hp: -2 }, then: 'You tell him the rest of it as well, the parts that you are not proud of. It is a cold night, and a longer lamp than you had thought' },
      ] },
    lost: { title: 'He Nods to the Stone', place: 'tomb', at: 'rome',
      text: (f) => `You are at the tomb, with the wine, on your father's day. ${f} comes along the road in a litter with the curtain drawn back. He has the bearers stop. He nods, quite gravely, to the stone.`,
      opts: () => [
        { say: 'Nod back.', dues: { dig: 3, str: 3 }, then: 'It is the hardest thing that you have done this year. He draws the curtain himself, and the bearers walk on' },
        { say: 'Stand in the road, and let nobody past.', dues: { pop: 4, foe: -15 }, then: 'A cart has to stop behind him, and then nine more. The carters are told what it is about. They take your side, loudly, as long as it lasts' },
        { say: 'Tell your father that there is time.', dues: { str: -4 }, then: 'You say it to the stone, in a low voice, when the road is empty. He never did like to be hurried' },
      ] },
  },
  throne: {
    won: { title: 'An Island With Two Wells', place: 'desk', at: 'rome', gone: true,
      text: (f) => `${f} has written from his island. It is eleven lines. There are goats there, and two wells, and one of them is good. He asks for books, and for nothing else. The officer who brought it waits to hear what more is wanted.`,
      opts: (f) => [
        { say: 'Send him the books.', dues: { foe: 20, dig: 3 }, then: 'You choose them yourself. It takes most of a morning, and you find that you know what he has read' },
        { say: 'Send the books, and four more guards.', dues: { str: -4, inf: 3 }, then: '"The same boat, sir?" says the officer. The same boat, you tell him. It saves a journey' },
        { say: 'Say that there is no answer.', dues: { str: 4, inf: 6, foe: -20 }, then: `The officer waits a little longer than he need. Then he understands you, or thinks that he does, and nobody writes to you about ${f} again` },
      ] },
    lost: { title: 'Three Rows Stand Up', place: 'circus', at: 'rome',
      text: (f) => `At the games ${f} comes up to your chair to pay his respects, and three rows of men get to their feet for him. They see your face, and sit down again. He has not turned round. "How kind of them," he says.`,
      opts: () => [
        { say: 'Make room for him beside you.', dues: { foe: 15, str: 4 }, then: 'He knows a great deal about horses. Everybody watches the two of you, and nobody can tell you afterwards who won' },
        { say: 'Laugh, and wave the three rows up again.', dues: { pop: 4, dig: -1 }, then: 'They do not know what to do with their hands. The people opposite see only that Caesar is in a good mood, and cheer' },
        { say: 'Say nothing, and have the names by night.', dues: { inf: 6, str: 3, pop: -2 }, then: 'There are sixty-one. It is a longer list than you had hoped, and you know the first name on it' },
      ] },
  },
  command: {
    lost: { title: 'The Red Cloak', place: 'street', at: 'rome',
      text: (f) => `${f} rides out by the gate in the red cloak, to the war that you asked for. The crowd is three deep. He reins in where you are standing. "You would have done it well," he says, so that they all hear.`,
      opts: () => [
        { say: 'Wish him victory.', dues: { foe: 12, dig: 3 }, then: 'You say the old words, and get them right. He bends down from the horse and gives you his hand' },
        { say: 'Give him the map that you had made.', dues: { foe: 25, inf: 6, str: 3 }, then: 'He opens it across the horse\'s neck, there in the gate, and forgets the crowd. "Who marked the wells?" he says. You did' },
        { say: 'Tell him to bring the men home again.', dues: { pop: 6, foe: -8 }, then: 'It goes back along the line, from mouth to mouth. There are a great many mothers in it' },
      ] },
  },
  college: {
    won: { title: 'More Courses Than Priests', place: 'dinner', at: 'rome', gone: true,
      text: (f) => `The college dines in your honour, and there are more courses than priests. The oldest of them leans over. There is a thing that they do not tell people, he says. ${f} had it, until the fish. Then he talked about himself.`,
      opts: () => [
        { say: 'Laugh with him.', dues: { inf: 5, foe: -5 }, then: 'He tells you about the others as well. By the fruit you know what each man at the table wants, and which of them will die of it' },
        { say: 'Say that he would have made a good priest.', dues: { dig: 3, foe: 12 }, then: 'The old man looks at you for some time. "So he would," he says. It gets round, as things do that are said to priests' },
        { say: 'Ask him about the rite instead.', dues: { str: -5, dig: 1 }, then: 'Nobody has asked him in thirty years. He shows you with a knife and a bread roll how it was done when he was young, and he does it beautifully' },
      ] },
    lost: { title: 'The Robe Is Too Long for Him', place: 'temple', at: 'rome',
      text: (f) => `${f} is at the altar in the new robe, and it is too long for him. He gets through the prayer. Then he looks along the front row until he finds you. He wants to see what your face will do.`,
      opts: () => [
        { say: 'Smile at him.', dues: { foe: 12, dig: 1 }, then: 'He had not expected that. He loses his place in the next prayer, and the flute-player covers it' },
        { say: 'Look at the hem of the robe.', dues: { pop: 3, foe: -10 }, then: 'He looks too. So does the row behind you, and the one behind that. He goes down the steps holding it up in both hands' },
        { say: 'Ask your neighbour who is next to die.', dues: { inf: 5, dig: -1 }, then: 'He is a priest himself. He thinks it over, without being offended, and gives you two names' },
      ] },
  },
  ear: {
    won: { title: 'Ask Me for One Thing', place: 'dinner', at: 'rome',
      text: (f, x) => `${x} sends the others home and keeps you. ${f} is the last to go: he takes a long time over his shoes. "Now," says ${x}. "Ask me for one thing tonight. I am tired, and it was a good fish."`,
      opts: (f) => [
        { say: 'Ask for nothing.', dues: { aim: 12, dig: 1 }, then: '"Nobody has ever done that," he says. He is not sure that he likes it. But he sees you to the door himself' },
        { say: 'Ask for money.', dues: { get: 0.06, aim: -5 }, then: 'He gives it to you at once, out of a drawer. He seems relieved, and a little sorry' },
        { say: `Ask for something for ${f}.`, dues: { foe: 30, dig: 4 }, then: 'He begins to laugh, and stops. "I shall tell him who asked," he says. He tells him that same night, by a runner' },
      ] },
    lost: { title: 'There Were Always Two Cushions', place: 'dinner', at: 'rome',
      text: (f, x) => `There were always two places at ${x}'s right hand. Tonight there is one, and ${f} is in it. You are shown to a couch by the door, beside a poet. He is glad of the company, and has brought his work.`,
      opts: (f) => [
        { say: 'Listen to the poet.', dues: { str: -3, inf: 2 }, then: 'It is about bees, and it is not bad. You are the only man in the room who heard it, and he tells people so for years' },
        { say: 'Go home early.', dues: { dig: 2, aim: -5 }, then: 'You are missed, but not until the nuts' },
        { say: `Send ${f} the best piece from your plate.`, dues: { foe: 15, dig: -1 }, then: 'He holds it up, and looks round for you, and finds you by the door. He eats it standing' },
      ] },
  },
  recall: {
    won: { title: 'The Landlord Reads It Too', place: 'town', at: 'away', gone: true,
      text: () => 'The answer is here, with a seal that you know. Two years are off. Your landlord reads it over your shoulder, moving his lips. He goes out, and comes back with the good wine, and with the bill.',
      opts: () => [
        { say: 'Drink it with him, and pay the bill.', dues: { pay: 0.01, str: -7 }, then: 'He is sorry, he says, in a way. It has been something to have a Roman in the house. He used to tell the ships' },
        { say: 'Write to the man who did it for you.', dues: { inf: 6 }, then: 'You write four pages, and send one. He will know what is in the other three' },
        { say: 'Go up to the wall, and look at the road.', dues: { str: -4, dig: 1 }, then: 'It goes down through the olives and round the hill. You have looked at it every day, and today it is a road' },
      ] },
    lost: { title: 'Not Known Here', place: 'town', at: 'away', gone: true,
      text: (f) => `Your letter has come back, with its seal whole. On the outside somebody has written: Not known here. It is ${f}'s own hand. He always did take trouble with his capitals.`,
      opts: () => [
        { say: 'Send it again, by another man.', dues: { pay: 0.01, inf: 4 }, then: 'The second man is slower, and stupider, and nobody thinks of stopping him' },
        { say: 'Write him a funny answer.', dues: { foe: 12, str: -4 }, then: 'You do it well, and you laugh aloud, by yourself, in a rented room. You hear later that he laughed too, and was annoyed' },
        { say: 'Keep it.', dues: { str: 2, dig: 2 }, then: 'You put it with the others. You will want to be able to show it to somebody' },
      ] },
  },
  citizen: {
    lost: { title: 'The Next Line', place: 'basilica', at: 'rome', gone: true,
      text: (f) => `The clerk shows you the roll, since you have come so often. ${f}'s name is on it, and the ink still shines. Under it there is an empty line. The clerk puts his thumb on that. "I'm not saying anything," he says.`,
      opts: (f) => [
        { say: 'Leave a coin beside his thumb.', dues: { pay: 0.01, inf: 5 }, then: 'When you look again, the thumb has moved, and there is no coin. "Come in the autumn," he says' },
        { say: `Ask him how ${f} did it.`, dues: { inf: 3, str: 1 }, then: 'He tells you, as one tells a man how a trick is done. It is very simple. It is a cousin' },
        { say: `Go and drink ${f}'s health.`, dues: { foe: 18, str: -2 }, then: 'He has put on a toga, and does not know how to sit in it. He is so glad to see you that he spills the wine down the whole front' },
      ] },
  },
  match: {
    lost: { title: 'The Shortest Way', place: 'wedding', at: 'rome',
      text: (f) => `The wedding torches come down your street, because it is the shortest way. The boys are shouting, and throwing nuts. ${f} is in the middle of it, in a wreath. He sees you at your door, and goes red, and holds out a handful.`,
      opts: () => [
        { say: 'Take the nuts.', dues: { foe: 12, dig: 1 }, then: 'You eat one. It is a good year for walnuts, you say, and he says yes, it is. Then the flutes start, and he is pushed on' },
        { say: 'Send them a silver cup in the morning.', dues: { pay: 0.02, inf: 5, foe: 8 }, then: 'It stands in the front of the shelf, for as long as there is a shelf. People ask who gave it' },
        { say: 'Go in, and shut the door.', dues: { str: -3, foe: -5 }, then: 'You can hear them as far as the fountain. Somebody has thrown nuts at the shutters. It was only boys' },
      ] },
  },
  fortune: {
    won: { title: 'The Names of the Mules', place: 'yard', at: 'rome',
      text: (f) => `${f} is selling up: two carts, a pair of scales, and six mules. The auctioneer is making jokes. ${f} stands at the back, and tells each man who buys a mule what it is called. Nobody has asked him to.`,
      opts: (f) => [
        { say: 'Buy the mules, and give them back to him.', dues: { pay: 0.04, foe: 40, pop: 4 }, then: 'He does not thank you. He goes round behind the biggest, where he cannot be seen, and stays there' },
        { say: `Buy the carts, and hire ${f} to run them.`, dues: { pay: 0.02, inf: 4, cl: 2 }, then: 'He knows every inn on three roads, and who waters what. He is worth two of anybody that you have' },
        { say: 'Go home before the end.', dues: { str: -3 }, then: 'You walk quite fast. The last thing that you hear is a name, and then the hammer' },
      ] },
    lost: { title: 'A Door in the Wall', place: 'yard', at: 'rome',
      text: (f) => `${f} has bought the place next to yours. This morning he is having a door made in the wall between, from his side. He puts his head through. "It'll save going round," he says, "when you come to sell."`,
      opts: () => [
        { say: 'Ask him what he would give for it now.', dues: { get: 0.05, dig: -2, str: 3 }, then: 'He names a sum so quickly that he must have had it ready. It is not even a bad one. You shake hands through the hole' },
        { say: 'Have it bricked up again by night.', dues: { pay: 0.01, pop: 4, foe: -15 }, then: 'Your man does it from your side, and does it well, and leaves the head of a small stone lion looking through. The whole street comes to see' },
        { say: 'Hand him a cup of wine through it.', dues: { foe: 18, str: -3 }, then: 'He drinks it with his elbows on the bricks. "I nearly had to stop in the spring," he says. "You didn\'t know that, did you?"' },
      ] },
  },
  street: {
    won: { title: 'Two Hundred People Look at Him', place: 'street', at: 'rome',
      text: (f) => `They have got you up on a wine-cart, and are pulling it themselves. At the corner ${f} is standing by himself in his doorway. The cart slows down. Two hundred people look at him, and then at you.`,
      opts: () => [
        { say: 'Give him your hand, and pull him up beside you.', dues: { foe: 30, dig: 3 }, then: 'There is not much room. He holds on to your belt. "They did this for me in the spring," he says in your ear. "Mind the corner by the baker"' },
        { say: 'Wave to him.', dues: { pop: 5, foe: -12 }, then: 'They roar. It was only a wave. He goes in, and you hear the bar go across, a small sound for so large a man' },
        { say: 'Have them take the cart round another way.', dues: { dig: 2, pop: -1, str: -2 }, then: 'They do not understand it, and grumble, and turn the thing round. One or two of the older ones do understand' },
      ] },
    lost: { title: 'An Egg', place: 'forum', at: 'rome',
      text: (f) => `They are carrying ${f} round the Forum, and the way goes past you. Somebody throws an egg. It is not a fresh one. Then it is quiet, and they all wait, ${f} too, to see what kind of man you are.`,
      opts: () => [
        { say: 'Ask who threw it, and offer him a place as a slinger.', dues: { pop: 6, str: 1 }, then: 'It takes them a moment. Then they laugh, and it is your laugh, not his. A boy at the back is pushed forward, and denies everything' },
        { say: 'Wipe it off, and bow to him.', dues: { dig: 2, foe: 12 }, then: 'From up there he can do nothing but bow back, and he nearly falls off. They put him down soon after' },
        { say: 'Walk home as you are.', dues: { str: 4, inf: 3 }, then: 'It is a long way, through the middle of the street, at an even pace. Several people will not be able to forget it' },
      ] },
  },
  army: {
    won: { title: 'The Song Has Nine Verses', place: 'tent', at: 'camp',
      text: (f) => `The song about you has nine verses by now, and the last two are not respectful. ${f} has come to your tent to say so. He feels that somebody ought to write down names. Outside they are beginning it again.`,
      opts: () => [
        { say: 'Go out, and sing the last verse with them.', dues: { loy: 5, dig: -2 }, then: 'You get a word wrong, and nine hundred men put you right. It is a good deal worse than you had been told' },
        { say: 'Let him write the names, and lose the list.', dues: { foe: 8, loy: 2 }, then: 'He brings it in the morning, ruled, with the centuries down the side. You thank him, and light a lamp with it' },
        { say: 'Have it stopped.', dues: { dig: 4, loy: -4 }, then: 'It stops. The camp is very quiet that night, and you lie and listen to it being quiet' },
      ] },
    lost: { title: 'As Long as a Breath', place: 'camp', at: 'camp',
      text: (f) => `You give the order, and for as long as it takes to draw a breath nobody moves. Nine hundred men are looking at ${f}. He looks at his boots. Then he nods, only just, and they march.`,
      opts: () => [
        { say: 'Thank him, in front of them all.', dues: { foe: 20, dig: -2, loy: 3 }, then: 'He goes as red as a recruit. He had been ready for anything except that' },
        { say: 'Halt them, and give the order again.', dues: { dig: 4, loy: -3, str: 2 }, then: 'This time they are looking at you. It is not comfortable, for anybody, and it lasts for half a mile' },
        { say: 'Give him the dog watch for a month.', dues: { foe: -20, str: -2 }, then: 'He does it without a word, every night, properly. The men count the nights for him' },
      ] },
  },
  debt: {
    won: { title: 'She Had Promised the Couch', place: 'study', at: 'rome', gone: true,
      text: () => 'The banker has signed, and the wine-dealer, and the old widow last. She blows on the wax until it is hard. "I never thought that you would do it," she says. "I had promised your couch to my niece."',
      opts: () => [
        { say: 'Send the niece the couch.', dues: { pay: 0.01, pop: 4, str: -3 }, then: 'Four men carry it through the streets with the widow walking in front. You eat sitting up for a week, and rather like it' },
        { say: 'Burn the old papers, with the three of them there.', dues: { str: -8 }, then: 'They burn badly, being good paper. The banker has to look away' },
        { say: 'Ask the banker what he would lend you now.', dues: { inf: 5, str: 2 }, then: 'He laughs until he has to hold the table. Then he tells you, and it is more than it was before' },
      ] },
    lost: { title: 'He Reads It Out', place: 'atrium', at: 'rome', gone: true,
      text: (f) => `${f}'s men are carrying out the table, and then the couches. They are quite careful. The one in charge reads each thing aloud from a list, and the whole street has come to hear what you have got.`,
      opts: () => [
        { say: 'Stand beside him, and correct the list.', dues: { dig: 3, str: 1 }, then: '"Two lamps, bronze." Three, you tell him, there is one behind the door. After that they stop laughing, and one of them takes the other end of the chest' },
        { say: 'Open a jar for the street before that goes too.', dues: { pop: 6, inf: 1 }, then: 'It was down on the list. The man in charge looks at the jar, and at the street, and turns over two leaves at once' },
        { say: 'Shut the door behind them, and sit on the floor.', dues: { str: -4, dig: -1 }, then: 'You had not known that the room was so large, or that there was a picture on that wall. It has a boat in it' },
      ] },
  },
};
