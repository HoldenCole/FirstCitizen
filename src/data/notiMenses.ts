// More of what the people of a boyhood are up to (R891): with a month to a turn there are more days to fill. Written and told as those in
// data/notiDies.ts are.
import type { Dies } from './noti';

export const MENSES: readonly Dies[] = [
  // ——— the cook-shop ———
  { id: 'c_slate', who: 'copa', ages: [7, 10], text: 'She keeps what people owe her in scratches on the door post. Somebody has been at it with a file.', ways: [
    { say: 'Scratch it all in again', p: ['learning', 4], then: 'You had looked at that post every day while you waited for your bread. You have it nearly to the scratch.', g: { b: 3, up: 'learning' }, bad: 'You get most of it. The fuller owes her for eighty pies now, and says so to everybody.', bg: { b: 1, stress: 2 } },
    { say: 'Look for a man with a file', then: 'There is one. He pays what he owes, and rather more, and asks you to speak lower.', g: { b: 2, money: 4 } } ] },
  { id: 'c_salt', who: 'copa', ages: [8, 12], text: 'A great man\'s cook has sent down to borrow salt. She has a pinch left, and nine pots on.', ways: [
    { say: 'Carry it up to the great house', then: 'You see a kitchen as big as your street. They give you a honey cake, and forget about the salt for ever.', g: { health: 1, stress: -4 } },
    { say: 'Say that she sells salt now', p: ['stewardship', 5], then: 'He pays for the pinch what she pays for a sack. She kisses you on the top of the head, in front of everybody.', g: { b: 3, up: 'stewardship' }, bad: 'He looks at you as if the salt had spoken.', bg: { b: 1 } } ] },
  { id: 'c_rat', who: 'copa', ages: [9, 13], text: 'An inspector has come to look at the kitchen, and there is a rat on the top shelf, washing its face.', ways: [
    { say: 'Fall over, loudly', then: 'You take two stools and a tray with you. By the time you are on your feet again, nobody is on the shelf.', g: { b: 2, health: -1, popularity: 1 } },
    { say: 'Ask him what he is paid for it', p: ['intrigue', 6], then: 'He goes red, and writes that it is a very clean kitchen. He does not look up once.', g: { b: 3, up: 'intrigue' }, bad: 'He tells you. It is not very much, and he would like you to hold the lamp higher.', bg: { b: -2 } } ] },
  { id: 'c_old', who: 'copa', ages: [12, 15], text: 'There is an old man who has had soup here every day for thirty years. Today he did not come. His bowl is out.', ways: [
    { say: 'Take the bowl to him', then: 'He had fallen, and could not get to the door. He asks whether it is still hot. It is still hot.', g: { b: 3, popularity: 2 } },
    { say: 'Say that he will be here tomorrow', then: 'She puts a plate over it. He is not there tomorrow.', g: { b: -2, stress: 5 } } ] },
  { id: 'c_secret', who: 'copa', ages: [13, 15], text: 'She has never told anybody what is in the green sauce. She is telling you. She has sent everyone out, and shut the shutters.', ways: [
    { say: 'Swear never to tell', then: 'It is mint. You had expected more. But you are one of two people in the world who know.', g: { b: 3, stress: -3 } },
    { say: 'Say that she should sell it in jars', p: ['stewardship', 7], then: 'There is a shelf of them by the end of the month. There is a line by the end of the next.', g: { b: 2, money: 25, up: 'stewardship' }, bad: 'They go off in the heat, all at once, like a small war.', bg: { b: 1, stress: -2 } } ] },
  // ——— the old soldier ———
  { id: 'm_boots', who: 'miles', ages: [7, 9], text: 'He is teaching the small ones to march. They have got as far as the left foot.', ways: [
    { say: 'Fall in', then: 'You go to the fountain and back, in step, twenty of you. A real soldier going by salutes.', g: { b: 2, popularity: 1, stress: -3 } },
    { say: 'Call the step for them', p: ['oratory', 4], then: 'You find out that if you shout it low they do it, and if you shout it high they laugh.', g: { b: 2, up: 'oratory' }, bad: 'They march into the fountain. You had not got to "halt".', bg: { b: 2, stress: -4 } } ] },
  { id: 'm_knife', who: 'miles', ages: [8, 12], text: 'He can put a knife into a knot in a door from ten steps. He has asked who will stand beside the knot.', ways: [
    { say: 'Stand there', p: 0.9, then: 'You hear it go in, next to your ear. You did not shut your eyes. Everybody saw that you did not.', g: { b: 3, popularity: 3 }, bad: 'It takes off a very small piece of your ear. He is more upset than you are. You are proud of it for years.', bg: { b: 3, health: -3, popularity: 3 } },
    { say: 'Ask him to teach you instead', then: 'You hit the door with the handle forty times, and with the point once. He says that the once is what counts.', g: { b: 2, up: 'martial' } } ] },
  { id: 'm_dig', who: 'miles', ages: [9, 13], text: '"They think it is fighting," he says. "It is digging." He has brought two spades.', ways: [
    { say: 'Dig a ditch with him', then: 'It is as deep as you are, and straight, and when it rains the whole yard drains into it. He looks at it as other men look at a statue.', g: { b: 2, health: 2, popularity: 1 } },
    { say: 'Ask what the ditch was for', then: 'He draws you the camp, every street of it, in the dirt. You could find your tent in it in the dark.', g: { b: 2, up: 'stewardship' } } ] },
  { id: 'm_general', who: 'miles', ages: [11, 15], text: 'His old general is to pass through the street today, in a litter. He has put on his belt. He is trying to look as if he had it on by chance.', ways: [
    { say: 'Stand in front of the litter', p: 0.65, then: 'It stops. The curtain opens. "Were you at the river?" says an old voice. They talk for an hour, and the whole street waits.', g: { b: 4, popularity: 2, influence: 2 }, bad: 'It goes round you. But a hand comes out of the curtain, and it is saluting.', bg: { b: 3 } },
    { say: 'Stand with him and say nothing', then: 'It goes by. The curtain is shut. "He is a busy man," he says, after a while.', g: { b: 2, stress: 2 } } ] },
  { id: 'm_last', who: 'miles', ages: [14, 15], text: '"You will be going, then," he says. "One way or another. They all go." He is looking for something in his bag.', ways: [
    { say: 'Ask what you ought to know', then: '"Sleep when you can. Keep your feet dry. Learn their names." He thinks. "That is all of it, really."', g: { b: 3, up: 'martial' } },
    { say: 'Say that you will come back', then: '"They all say that as well," he says. He has found what he was looking for. It is a whistle, and it is for you.', g: { b: 3, stress: -4 } } ] },
  // ——— the girl from the next stair ———
  { id: 'p_snail', who: 'puella', ages: [7, 9], text: 'She has a racing snail. She says that it has never lost. It has a red spot on its shell, so that the crowd can see it.', ways: [
    { say: 'Find one to race it', p: 0.5, then: 'Yours goes straight over hers, and on. She wants to know what you feed it. You say that it is a secret.', g: { b: 1, popularity: 2, stress: -4 }, bad: 'Yours goes into its house at the start, and is still there at dinner.', bg: { b: 2, stress: -5 } },
    { say: 'Take the bets', then: 'It lasts all afternoon. You are eleven nuts up, and hoarse.', g: { b: 1, up: 'stewardship' } } ] },
  { id: 'p_map2', who: 'puella', ages: [8, 12], text: 'She has heard that there is a tunnel under the hill that comes out at the river. Her mother has said that there is not. That is how she knows.', ways: [
    { say: 'Go and look for it', p: 0.6, then: 'It is a drain, and it is as high as a house, and there is light at the end, and the light is the river.', g: { b: 3, popularity: 2, stress: -4 }, bad: 'It is a drain. It is very much a drain.', bg: { b: 2, health: -2 } },
    { say: 'Ask the old women who remember', then: 'They all remember it, and all of them in a different place. She marks every one of them down.', g: { b: 2, up: 'learning' } } ] },
  { id: 'p_cry', who: 'puella', ages: [9, 13], text: 'She is on the top step with her back to you. She says that it is the smoke. There is no smoke.', ways: [
    { say: 'Sit down and say nothing', then: 'After a time she tells you. Her brother has been sent away to work. She had not been told until he had gone.', g: { b: 3, stress: 2 } },
    { say: 'Do your goose', then: 'She hits you, and then she laughs, and then she cries properly, and then it is better.', g: { b: 3, stress: -2 } },
    { say: 'Say that you will come back later', then: 'You do not. Nor does she say anything about it.', g: { b: -2 } } ] },
  { id: 'p_bet', who: 'puella', ages: [10, 13], text: 'She has told {foe} that she can out-throw him, and he has laughed. It is at noon, by the fountain, and she is asking for your best stones.', ways: [
    { say: 'Give her all of them', then: 'She hits the spout nine times out of ten. He hits it six. He says that the sun was in his eyes. It was in hers.', g: { b: 3, popularity: 2, o: { hostis: -1 } } },
    { say: 'Show her how he throws', p: ['martial', 6], then: 'You show her where he always misses. She goes there first, and he has to follow.', g: { b: 2, up: 'martial' }, bad: 'She does it your way, and then does it her own way, which is better.', bg: { b: 1, stress: -2 } } ] },
  { id: 'p_plan', who: 'puella', ages: [13, 15], text: 'She wants a shop. Not her uncle\'s, her own. She has written down what it would cost, and she has found out that it is not as much as people say.', ways: [
    { say: 'Go over the figures with her', p: ['stewardship', 7], then: 'You find one mistake, and it is in her favour. She has the shutters painted before the year is out.', g: { b: 3, up: 'stewardship' }, bad: 'You find a mistake. She finds that it was yours.', bg: { b: 2, stress: -2 } },
    { say: 'Lend her what you have', then: 'She writes that down as well, with the day. She pays it back on the day.', g: { b: 4, money: -15, popularity: 1 } } ] },
  // ——— the schoolmaster ———
  { id: 'g_bee', who: 'magister', ages: [7, 10], in: [0, 1], text: 'There is a wasp in the class. He goes on reading. It is walking up the book.', ways: [
    { say: 'Put a cup over it', p: 0.7, then: 'He reads to the end of the page, and bows to you, and has it carried out like an ambassador.', g: { b: 2, popularity: 1 }, bad: 'You put a cup over where it was.', bg: { b: 2, health: -1 } },
    { say: 'Shout "Wasp!"', then: 'There is no more school that day. Three boys are found on the roof.', g: { stress: -6, b: -1 } } ] },
  { id: 'g_why', who: 'magister', ages: [8, 12], text: 'He has told you all that the earth hangs on nothing. He has gone on to the next thing. You are still at the last one.', ways: [
    { say: 'Ask what stops it from falling', then: '"Falling where?" he says. He looks so pleased. The rest of the class goes home, and you are still there.', g: { b: 3, up: 'learning' } },
    { say: 'Write it on the wall for {foe}', then: 'He walks about all day looking at his feet.', g: { stress: -4, b: 1 } } ] },
  { id: 'g_father', who: 'magister', ages: [9, 13], text: 'A father has come, with a stick, to say that his son is being taught rubbish. He means poetry.', ways: [
    { say: 'Say him some of it', p: ['oratory', 6], then: 'It is the part where the old man asks for his son\'s body. The stick goes down. He asks you to say it again.', g: { b: 4, up: 'oratory' }, bad: 'You begin with the part about the wine. It was not the part to begin with.', bg: { b: 1, stress: 3 } },
    { say: 'Move the ink out of his reach', then: 'He breaks a stool, and a tablet, and goes. The ink is safe. Ink is what costs.', g: { b: 2 } } ] },
  { id: 'g_letter', who: 'magister', ages: [11, 14], text: 'He has a letter from a friend in a city across the sea, and no money to answer it. The boat goes in the morning.', ways: [
    { say: 'Find somebody who will carry it', p: ['intrigue', 6], then: 'The ship\'s boy will do it for a knife. You have a knife.', g: { b: 4, influence: 1 }, bad: 'You find somebody. You find out later that he cannot read, and sells lamp wicks.', bg: { b: 1 } },
    { say: 'Pay for it', then: 'He says that it is a loan. He writes that down, in Greek, in the book where he writes such things. It is a thick book.', g: { b: 3, money: -8 } } ] },
  { id: 'g_leave', who: 'magister', ages: [14, 15], text: '"I have nothing more for you," he says. "I have been saying it a second time in other words since the summer. You had noticed. You were polite about it."', ways: [
    { say: 'Ask what you should read', then: 'He makes you a list, and crosses it out, and makes you a shorter one. There are four names on it.', g: { b: 3, up: 'learning' } },
    { say: 'Say that you will sit at the back', then: 'You do, now and then, until you have to go. He asks you the hard ones, to frighten the others.', g: { b: 3, stress: -4, dignitas: 1 } } ] },
  // ——— the cobbler ———
  { id: 'f_wax', who: 'faber', ages: [7, 10], text: 'He has lost his thumb of wax. He has had it for twenty years, he says, and it fits nobody else. He has looked everywhere but where he is sitting.', ways: [
    { say: 'Tell him', then: 'He gets up. It has the shape of him on the other side now.', g: { b: 2, stress: -3 } },
    { say: 'Help him look', then: 'You look until dark. You find eleven nails, a ring, and his father\'s awl. He has to sit down. He finds the wax.', g: { b: 3, money: 3 } } ] },
  { id: 'f_squeak', who: 'faber', ages: [8, 12], text: 'The banker\'s new shoes squeak. He has brought them back for the third time. "Everybody can hear me coming," he says. Several people look at the floor.', ways: [
    { say: 'Oil them', then: 'A drop in each seam. He walks up and down, and nobody hears a thing. He pays. By the evening four people wish that you had not.', g: { b: 2, money: 4 } },
    { say: 'Tell him that only silver shoes squeak', p: ['oratory', 6], then: 'He goes out of the shop squeaking like a cart, with his chin up. {faber} has to put his apron over his face.', g: { b: 3, up: 'oratory' }, bad: 'He asks where the silver is, then.', bg: { b: -1 } } ] },
  { id: 'f_hide', who: 'faber', ages: [9, 13], text: 'Somebody has to fetch the hides from over the river, where the tanners are. He says that one gets used to the smell. He has not been there himself since he was married.', ways: [
    { say: 'Go', then: 'One does not get used to it. Nobody sits next to you for two days. But you have seen how it is done, all of it.', g: { b: 2, money: 10, stress: 2 } },
    { say: 'Send {foe}, and say there is gold in it', p: ['intrigue', 6], then: 'There is gold in it. It is in the yellow vat, and it is not gold. He comes back with the hides, and the smell.', g: { b: 1, up: 'intrigue', o: { hostis: -1 } }, bad: 'He has been there before. His uncle works the yellow vat.', bg: { o: { hostis: -1 }, stress: 2 } } ] },
  { id: 'f_lame', who: 'faber', ages: [10, 14], text: 'There is a boy in the next street with one leg shorter than the other. {faber} has been measuring the boy\'s shadow on the wall, when he thought that no one saw.', ways: [
    { say: 'Bring the boy in', then: 'The left shoe is three fingers thick, and light as bread. The boy walks to the door. Then he runs.', g: { b: 4, popularity: 3 } },
    { say: 'Get the boy\'s foot in clay', p: ['intrigue', 6], then: 'You tell him that it is for a game. He finds the shoes on his step, and nobody ever says who.', g: { b: 4, up: 'intrigue' }, bad: 'He knows what it is for. He says no thank you. He comes back by himself after three days.', bg: { b: 2, popularity: 1 } } ] },
  { id: 'f_hands', who: 'faber', ages: [13, 15], text: 'His hands shake now. It is only in the mornings, he says. It is the afternoon.', ways: [
    { say: 'Thread his needles for him', then: 'You do a month of them, and stick them in the post where he can reach. He counts them, and there are enough.', g: { b: 3 } },
    { say: 'Find him a boy to train', p: ['oratory', 6], then: 'He says that he wants nobody. The boy sits down, and picks up a last, the right way round. Nobody says any more about it.', g: { b: 3, popularity: 2, up: 'oratory' }, bad: 'The boy sews his own sleeve to a sandal. {faber} laughs for the first time since the winter.', bg: { b: 3 } } ] },
  // ——— the man who sells lamps ———
  { id: 'h_cat', who: 'hospes', ages: [7, 10], text: 'He bows to cats. Where he comes from everybody does. {pal} has brought him the worst cat in the quarter to see what he will do.', ways: [
    { say: 'Bow to it as well', then: 'The cat looks from one of you to the other. It has never been so surprised. It lets him touch its head.', g: { b: 3, stress: -3 } },
    { say: 'Ask why', then: 'He tells you about a granary, and a thousand mice, and one cat. At the end of it you are not sure about cats either.', g: { b: 2, up: 'learning' } } ] },
  { id: 'h_fire', who: 'hospes', ages: [8, 12], in: [2], text: 'He can hold his hand in the flame of a lamp while he counts to five. He says that anybody can, if he knows one thing.', ways: [
    { say: 'Try it', p: 0.5, then: 'Wet hand, and move it. That is the thing. You win six bets with it in one week.', g: { b: 2, money: 9 }, bad: 'You had not waited for the thing.', bg: { b: 1, health: -2 } },
    { say: 'Ask for the one thing', then: '"That it is going to hurt," he says, "and that you do it all the same." You had hoped for something else.', g: { b: 2, up: 'martial' } } ] },
  { id: 'h_dream', who: 'hospes', ages: [9, 14], text: 'A woman has come to his stall for a lamp, and has asked him what her dream meant. She thinks that all foreigners know. He has looked at you.', ways: [
    { say: 'Tell her that it means a journey', p: ['intrigue', 6], then: 'She had been wondering whether to go to her sister. She buys three lamps for the road.', g: { b: 2, up: 'intrigue' }, bad: 'She has a bad leg, and is eighty. She would like her money back for the lamp.', bg: { b: -1 } },
    { say: 'Ask her what she thinks it means', then: 'She tells you, for an hour, and goes away much better. He says that you could do it for a living.', g: { b: 2, popularity: 2 } } ] },
  { id: 'h_price', who: 'hospes', ages: [10, 14], text: '"Everything has three prices," he says. "What he asks, what you pay, and what it is worth. Go and find me the third, for an onion."', ways: [
    { say: 'Go round the whole market', p: ['stewardship', 6], then: 'It is different at noon and at dusk, and if it rains, and if you are in a hurry. You come back and tell him that there is no third price. He gives you the onion.', g: { b: 2, up: 'stewardship' }, bad: 'You come back with forty prices and a headache. He says that it is a start.', bg: { b: 2 } },
    { say: 'Ask what he would pay', then: '"For an onion?" he says. "Nothing. I know a man with onions." That is a fourth price.', g: { b: 1, influence: 1 } } ] },
  { id: 'h_lost', who: 'hospes', ages: [12, 15], text: 'The ship with his whole year in it is nine days late. He goes on selling lamps, and gives everybody the wrong change.', ways: [
    { say: 'Go down to the sea and ask', p: 0.65, then: 'It is a day there and a night back. She had put in for a new mast. You are able to say it from the corner, shouting, before you get to him.', g: { b: 4, health: -1 }, bad: 'Nobody has seen her. You tell him so, and he thanks you for going. She comes in on the twentieth day.', bg: { b: 3, stress: 3 } },
    { say: 'Mind the stall, so that he need not', then: 'You give the right change. On the twelfth day there is a shout from the river, and he goes out without his shoes.', g: { b: 3, money: 6 } } ] },
  // ——— his mother ———
  { id: 'a_hair', who: 'mater', ages: [7, 9], text: 'She has found something in your hair, and it has friends. She has the comb, and the vinegar.', ways: [
    { say: 'Sit still', then: 'It takes all evening. She tells you about when she was small, to keep you there. You had not known that she could swim.', g: { b: 2, health: 2 } },
    { say: 'Climb out of the window', p: 0.5, then: 'You are free. You itch for a fortnight, and so does everybody you know.', g: { stress: -3, b: -1 }, bad: 'She has you by one foot. She has done this before.', bg: { b: 1, health: 1 } } ] },
  { id: 'a_song', who: 'mater', ages: [7, 11], text: 'She sings when she thinks that nobody is there. It is a song about a boat. She always stops at the same place.', ways: [
    { say: 'Ask how it goes on', then: 'She says that she has forgotten. Then, when you are almost asleep, she sings it, right to the end. It does not end well.', g: { b: 2, stress: -4 } },
    { say: 'Learn it, and sing it back', p: ['learning', 4], then: 'She stops with the jug in her hand. She says that you have your grandfather\'s ear. She has never said so much about him before.', g: { b: 3, popularity: 1 }, bad: 'You have the boat in the wrong sea. She laughs so much that she has to hold on to the door.', bg: { b: 2, stress: -4 } } ] },
  { id: 'a_coat', who: 'mater', ages: [8, 12], in: [2], text: 'She has made you a cloak. She has been making it at night since the harvest. It is out of her own, and it is a little long.', ways: [
    { say: 'Wear it, and say that it is warm', then: 'You trip over it twice on the stair. She stands at the top, and thinks that you do not know that she is watching.', g: { b: 3, health: 2 } },
    { say: 'Give it to {pal}, who has none', then: 'You tell her. She says nothing for a while. Then she asks how long his arms are.', g: { b: 1, o: { comes: 3 }, health: -1 } },
    { say: 'Say that the others have bought ones', then: 'She says of course, and folds it up. You would give a good deal to have that back.', g: { b: -3, stress: 5 } } ] },
  { id: 'a_suitor', who: 'mater', ages: [10, 15], text: 'There is a man who brings her fish. He does not fish. He has asked you, twice now, what you like to do.', ways: [
    { say: 'Find out who he is', p: ['intrigue', 6], then: 'He has a wife, and the wife has two brothers. You mention the brothers to him, on the stair, quite politely.', g: { b: 2, up: 'intrigue' }, bad: 'He is a man who is lonely, and likes your mother, and has a cousin with fish. You feel rather small.', bg: { b: 1, stress: 2 } },
    { say: 'Ask her whether she likes him', then: '"I like the fish," she says. You both eat it, looking at each other, and then you cannot stop laughing.', g: { b: 3, stress: -4 } } ] },
  { id: 'a_box', who: 'mater', ages: [13, 15], text: 'She has a box that you were never to open. She has put it on the table, and gone out, and left the key in it.', ways: [
    { say: 'Open it', then: 'A baby\'s sandal. A lock of hair, not yours. Some letters with a ribbon round them. You had had a brother, before you.', g: { b: 2, stress: 4 } },
    { say: 'Wait until she comes back', then: 'She sits down beside you, and you open it together. It takes until the lamp goes out.', g: { b: 4, stress: 1 } } ] },
  // ——— his guardian ———
  { id: 't_ring', who: 'tutor', ages: [7, 10], text: '{g} has lost his seal ring. The whole house is on its knees. You know where it is, because you were being a general this morning, and generals have rings.', ways: [
    { say: 'Own up', then: 'He holds out his hand for it. "And did you win?" he asks. You did. He puts it on, and looks at it, and at you.', g: { b: 2, dignitas: 1 } },
    { say: 'Find it, under the couch', p: ['intrigue', 4], then: 'You are a hero until supper. {g} gives you a coin. He gives it to you rather slowly.', g: { money: 8, up: 'intrigue' }, bad: 'They had looked under the couch. Twice.', bg: { b: -2, stress: 3 } } ] },
  { id: 't_sleep', who: 'tutor', ages: [8, 12], text: '{g} has gone to sleep in the middle of your lesson about hard work. His mouth is open. There is a fly.', ways: [
    { say: 'Keep the fly off him', then: 'He wakes up, and goes on from the same word. At the door he says, "Thank you for the fly."', g: { b: 2, stress: -2 } },
    { say: 'Go out on your toes', then: 'You have the whole afternoon. You learn at supper that he tells everybody what a good listener you are.', g: { stress: -6, b: 1 } } ] },
  { id: 't_beggar', who: 'tutor', ages: [9, 13], text: 'A man has come to the door to say that {g} ruined him. He says it well. {g} has told them to shut the door, and has gone to his books. You are in between.', ways: [
    { say: 'Ask the man what happened', then: 'It was a field, and a seal, and it was all quite legal. You think about the word "legal" for a long time.', g: { up: 'learning', stress: 3 } },
    { say: 'Ask {g} what happened', p: ['oratory', 6], then: 'He is angry, and then he is not. In the morning the man has his field back, and nobody is to speak of it.', g: { b: 1, popularity: 3, up: 'oratory' }, bad: 'He tells you that you will understand when you are older. You understand now.', bg: { b: -1, stress: 3 } },
    { say: 'Shut the door', then: 'You do it gently. You can hear him breathing on the other side of it.', g: { b: 2, stress: 5 } } ] },
  { id: 't_speech', who: 'tutor', ages: [11, 15], text: '{g} has a speech to make, and he is making it to the wall. He has seen you. He asks the wall what it thought of it.', ways: [
    { say: 'Say that the end should come first', p: ['oratory', 6], then: 'He tries it. He tries it again, louder. He takes you with him, and you stand at the back, and hear your idea go over four hundred heads.', g: { b: 3, up: 'oratory' }, bad: 'He tries it. Now it has no end at all. He says that he will keep to the wall.', bg: { b: 1, stress: -2 } },
    { say: 'Say that it was very good', then: '"The wall thought so too," he says. He is not a fool.', g: { b: -1 } } ] },
  { id: 't_will', who: 'tutor', ages: [13, 15], text: '{g} is making his will. He has sent for you, to witness the quiet, he says. He has got as far as the dog.', ways: [
    { say: 'Ask who will have the dog', then: 'You will. He had already written it. He asks whether you mind. He asks it very gruffly.', g: { b: 3, stress: -3 } },
    { say: 'Ask what he would do over again', then: 'He is quiet for so long that you think he is asleep. "Less," he says. Then he tells you which.', g: { b: 3, up: 'stewardship' } } ] },
  // ——— the boy who leads the others ———
  { id: 'o_sick', who: 'hostis', ages: [7, 11], text: 'He has not been out for eight days. His band sits on the wall and does not know what to do. Nor does yours.', ways: [
    { say: 'Shout something rude up at his window', then: 'There is a silence. Then something comes out of the window, and it is ruder. Everybody feels better.', g: { b: 2, stress: -4 } },
    { say: 'Take everything while he is in bed', then: 'It takes you one afternoon, and nobody stops you. It is not much fun.', g: { b: -3, x: 'place' } } ] },
  { id: 'o_kite', who: 'hostis', ages: [8, 12], in: [0], text: 'He has made a thing of reeds and thin hide, and it flies. It is the best thing that anybody has ever made, and it is on your roof.', ways: [
    { say: 'Give it back', then: 'He does not know what to do with his face. He lets you hold the string, once, for a moment. It pulls like a dog.', g: { b: 3, stress: -3 } },
    { say: 'See how it is made', p: ['stewardship', 5], then: 'You have one of your own by the evening, and it goes higher. You put his back on his wall, without a word.', g: { b: 1, up: 'stewardship' }, bad: 'You find out how it is made. You do not find out how it goes together again.', bg: { b: -2 } } ] },
  { id: 'o_judge', who: 'hostis', ages: [9, 14], text: 'One of his and one of yours both say that they saw the coin first. Both bands are there. He says, "You say, then. You\'re supposed to be fair."', ways: [
    { say: 'Give it to his boy, who saw it first', then: 'Your side does not speak to you until supper. His side never quite throws as hard at you again.', g: { b: 3, popularity: 2, o: { comes: -1 } } },
    { say: 'Say that it goes on a cake for all', p: ['oratory', 5], then: 'It is a small cake, and there are nineteen of you. You cut it with a tile. Nobody has ever cut anything so carefully.', g: { b: 2, up: 'oratory' }, bad: 'They cannot agree on the cake.', bg: { stress: 2 } },
    { say: 'Give it to yours', then: '"Right," he says. "Just so that we know."', g: { b: -2, o: { comes: 1 } } } ] },
  { id: 'o_letter', who: 'hostis', ages: [11, 15], text: 'He has a letter, and he is holding it as if it were hot. He wants to know what it says, and he would sooner die than ask. He has come all the way to your door not to ask.', ways: [
    { say: 'Read it out as if to yourself', then: 'It is from his father. He is not coming back, and he sends nothing. You go on looking at it for as long as he needs.', g: { b: 4, stress: 3 } },
    { say: 'Teach him to read it himself', p: ['learning', 6], then: 'It takes a month, behind the storehouse, and nobody is to know. He reads it to you in the end. His voice is quite steady.', g: { b: 4, up: 'learning' }, bad: 'He gets as far as his own name. He says that that will do.', bg: { b: 2 } } ] },
  { id: 'o_last', who: 'hostis', ages: [14, 15], text: '"One more," he says. "No bands. Just us. Round the back, where it all started." He has brought two apples, for afterwards.', ways: [
    { say: 'Fight him', p: ['martial', 7], then: 'It goes on until neither of you can lift an arm. You were a little less tired than he was. You eat the apples on your backs.', g: { b: 3, up: 'martial' }, bad: 'He wins it. He pulls you up. He gives you the bigger apple.', bg: { b: 3, health: -2 } },
    { say: 'Eat the apples first', then: 'You talk until it is dark. Neither of you remembers about the fight until you are both at home.', g: { b: 3, stress: -6 } } ] },
  // ——— one of his own ———
  { id: 'd_ghost', who: 'comes', ages: [7, 10], text: '{pal} says that he saw a dead man walking. He saw him from the knees down, he says, because of the blanket over his own head.', ways: [
    { say: 'Go and watch with him', then: 'It is the night watchman. He has been walking by there for eleven years. He is so glad of somebody to talk to.', g: { b: 2, stress: -3, money: 2 } },
    { say: 'Tell the others that it is true', then: 'By the next night nine people have seen him, and one has his hat.', g: { b: 2, popularity: 2 } } ] },
  { id: 'd_tooth', who: 'comes', ages: [8, 11], text: '{pal} has a tooth that must come out. He will let you do it, and nobody else. He has brought the string.', ways: [
    { say: 'Tie it to a goose', p: 0.6, then: 'The goose goes one way, and {pal} the other. It is over before he has thought of a word for it.', g: { b: 3, stress: -4 }, bad: 'The goose sits down.', bg: { b: 1, stress: -3 } },
    { say: 'Talk to him, and pull', p: ['oratory', 5], then: 'You are telling him about the elephant. It is in your hand before the elephant has got to the bridge.', g: { b: 3, up: 'oratory' }, bad: 'He knows that you are going to do it. He has always known you too well.', bg: { b: 1 } } ] },
  { id: 'd_lie', who: 'comes', ages: [9, 13], text: '{pal} has told everybody that his uncle is a gladiator. His uncle has just come round the corner. He sells combs.', ways: [
    { say: 'Ask the uncle about his fights', p: ['intrigue', 5], then: 'He looks at you, and at {pal}, and puts down his tray. "Which one?" he says. He is magnificent.', g: { b: 4, up: 'intrigue' }, bad: '"What fights?" says the uncle.', bg: { b: 1, popularity: -1 } },
    { say: 'Look at your feet', then: 'They laugh for a week. {pal} says that he had meant the other uncle.', g: { b: -1 } } ] },
  { id: 'd_sister', who: 'comes', ages: [11, 15], text: '{pal} has to bring his little sister everywhere, now that his mother works nights. She is four. She bites.', ways: [
    { say: 'Make her the standard-bearer', then: 'She holds the stick up through a whole battle, and does not once let it touch the ground. {foe}\'s boys go round her.', g: { b: 3, popularity: 1 } },
    { say: 'Find somebody to mind her', p: 0.7, then: '{copa} puts her on the counter, and she takes the money. Nobody has ever paid so quickly.', g: { b: 3, o: { copa: 1 } }, bad: 'She comes back in an hour, by herself, with somebody else\'s shoe.', bg: { b: 1, stress: -2 } } ] },
  { id: 'd_debt', who: 'comes', ages: [13, 15], text: '{pal} has borrowed from a man whom nobody borrows from. He has to pay by the new moon. He shows you a finger, and bends it, and does not say any more.', ways: [
    { say: 'Pay it', then: 'The man bites every coin. You and {pal} walk home without a word, and at his door he takes hold of your arm, and lets go again.', g: { b: 4, money: -30 } },
    { say: 'Go and talk to the man', p: ['intrigue', 7], then: 'You ask how his partner is, whom he has been robbing. He finds that there had been a mistake in the sum.', g: { b: 3, up: 'intrigue' }, bad: 'He is very pleasant. He says that you have nice hands too.', bg: { b: 2, money: -15, stress: 6 } } ] },
  // ——— the boy of a good house ———
  { id: 'n_frog', who: 'puer', ages: [7, 10], text: '{boy} has never caught a frog. His people have a pond with statues, and it is full of them, and nobody has ever told him that one may.', ways: [
    { say: 'Show him how', then: 'You are both in it up to the neck, behind a marble nymph, when his grandmother comes by. She says, "Further to the left."', g: { b: 3, stress: -5 } },
    { say: 'Bet him that he cannot', p: 0.6, then: 'He cannot. You are four coins up, and very wet.', g: { b: 1, money: 8 }, bad: 'He can. He has hands like a heron. He had only never been asked.', bg: { b: 3, money: -4 } } ] },
  { id: 'n_dress', who: 'puer', ages: [8, 12], text: '{boy} wants to change clothes for a day. He would like to see what people say when they do not know.', ways: [
    { say: 'Change', p: 0.7, then: 'He is sworn at by a carter, and comes back shining. You have been bowed to all day, and you did not dislike it.', g: { b: 3, up: 'intrigue' }, bad: 'They know you at the door by your feet. They know him by his feet as well.', bg: { b: 2, stress: 3 } },
    { say: 'Tell him what they say', then: 'You tell him, all of it, about his house and his father. He is very quiet. He says thank you.', g: { b: 2, influence: 1 } } ] },
  { id: 'n_ill', who: 'puer', ages: [9, 14], text: '{boy} has been in bed for a month, with three doctors. He is pale, and bored, and they have taken away everything that he likes.', ways: [
    { say: 'Bring him something alive', p: 0.7, then: 'It is a hedgehog. The doctors say that he is better because of the lettuce.', g: { b: 4, stress: -3 }, bad: 'It is a hedgehog. One of the doctors sits on it.', bg: { b: 3, stress: -4, o: { tutor: -1 } } },
    { say: 'Tell him the news, all of it', then: 'You come every day, and do all the voices. His mother listens outside the door. She has never heard of half of these people.', g: { b: 3, up: 'oratory' } } ] },
  { id: 'n_slave2', who: 'puer', ages: [10, 14], text: 'The slave who brought {boy} up is to be sold. He is old, and it was decided at dinner, between the fish and the fruit. {boy} has asked you what one does.', ways: [
    { say: 'Help him ask his father', p: ['oratory', 6], then: 'You say it over with him until he can do it without crying. The old man stays. He is to do nothing at all, by order, in the sun.', g: { b: 4, up: 'oratory' }, bad: 'His father listens to the end, and calls for the next course.', bg: { b: 2, stress: 4 } },
    { say: 'Buy him, between you', then: 'It takes everything you both have. He asks, when he understands, whether he may go on waking {boy} up in the morning.', g: { b: 4, money: -25, popularity: 2 } },
    { say: 'Say that it is his father\'s affair', then: '"Yes," he says. "That is what everybody says."', g: { b: -2 } } ] },
  { id: 'n_dinner', who: 'puer', ages: [12, 15], text: 'You are at dinner at {boy}\'s house, and a guest has made a joke about where you come from. It is quite a good joke. They are all looking at you to see whether you know.', ways: [
    { say: 'Make a better one', p: ['oratory', 7], then: 'It is about where he comes from. There is a silence, and then the old man at the head of the table begins to laugh, and cannot stop.', g: { b: 3, up: 'oratory', influence: 2 }, bad: 'Yours is longer. Somewhere in the middle you see that it has no end.', bg: { b: 1, stress: 4 } },
    { say: 'Laugh, and remember his name', then: 'You remember it. You do not know yet what you will do with it.', g: { b: 1, up: 'intrigue', stress: 2 } } ] },
  // ——— the street itself ———
  { id: 'v_egg', who: 'via', at: 'fountain', ages: [7, 10], text: 'There is an egg in the basin of the fountain. Nobody knows whose it is, or what. It is blue, and a good deal too big.', ways: [
    { say: 'Keep it warm', p: 0.5, then: 'After nine days in your bed it is a goose, and the goose thinks that you are its mother. It goes everywhere that you go.', g: { stress: -7, popularity: 2 }, bad: 'After nine days in your bed it is not anything, and you have a new bed.', bg: { stress: 1 } },
    { say: 'Sell looks at it', then: 'You say that it is a serpent\'s. A man comes from the other side of the city with his own stool.', g: { money: 12, popularity: -1 } } ] },
  { id: 'v_wed', who: 'via', at: 'stair', ages: [7, 12], text: 'There is a wedding coming up the street, with torches and a flute, and the boys who throw the nuts are short of a boy.', ways: [
    { say: 'Throw nuts', then: 'You throw them at the guests, and at {foe}, and at the moon. Everybody is singing something that you are not to know the words of.', g: { stress: -6, popularity: 1 } },
    { say: 'Carry the torch', p: 0.75, then: 'You walk in front, and the whole street is behind you, and for once nobody is telling you to slow down.', g: { dignitas: 1, popularity: 2 }, bad: 'You walk in front. You set fire to an uncle. It is put out with wine.', bg: { popularity: 2, stress: 2 } } ] },
  { id: 'v_crane', who: 'via', at: 'bricks', ages: [8, 12], text: 'They have a crane at the new block, with a wheel that men walk in. One of the men has gone for his dinner. The wheel is standing there.', ways: [
    { say: 'Get in, all of you, and walk', p: 0.55, then: 'A stone as big as a bull goes up into the air, because of you. It goes very high. Nobody breathes until it is down again.', g: { popularity: 3, stress: -6 }, bad: 'A mason goes up, who had been leaning on the stone. He is not grateful.', bg: { health: -2, stress: -2 } },
    { say: 'Ask the builder how it works', then: 'He shows you with a string and two pegs. A boy can lift an ox, if he is in no hurry.', g: { up: 'stewardship' } } ] },
  { id: 'v_blind', who: 'via', at: 'forum', ages: [8, 14], text: 'There is a blind man at the corner, who says who is coming by the step. He is never wrong. People pay him to be told what they are.', ways: [
    { say: 'Walk past him like somebody else', p: ['intrigue', 5], then: '"Senator," he says. "Bad knee." Then he says, "No. Come here, boy. Do that again." You get half of the day\'s takings.', g: { money: 8, up: 'intrigue' }, bad: '"A boy," he says, "walking like a boy who is walking like a senator."', bg: { stress: -3 } },
    { say: 'Ask how he does it', then: 'You shut your eyes, and he tells you what to listen for. Afterwards the city is twice as big as it was.', g: { up: 'learning' } } ] },
  { id: 'v_fuller', who: 'via', at: 'yard', ages: [9, 13], text: 'The fuller wants three boys to tread cloth in the vat. It is warm in there. He tells you what is in the vat after you have said yes.', ways: [
    { say: 'Tread it', then: 'You tread, and sing, for a whole day. The money is good. Your feet have never been so clean, or so lonely.', g: { money: 14, health: 1, popularity: -1 } },
    { say: 'Ask for double', p: ['stewardship', 6], then: 'He had said no to two others, and it is getting cold. He pays it. You pay your own band out of it, and keep the rest.', g: { money: 18, up: 'stewardship' }, bad: 'There are three other boys behind you. They have no noses to speak of.', bg: { stress: 1 } } ] },
  { id: 'v_quake', who: 'via', at: 'steps', ages: [9, 15], text: 'The ground has moved. It was only once, like a horse that shifts its feet. Every dog in the city is barking, and everyone has come out to stand in the road.', ways: [
    { say: 'Get them away from the walls', p: ['oratory', 6], then: 'You shout until they go. It moves again, and a cornice comes down where they had been. They look at it, and at you.', g: { popularity: 6, up: 'oratory' }, bad: 'They tell you to be quiet. It does not move again, luckily for them, and not for you.', bg: { popularity: -1, stress: 3 } },
    { say: 'Go back in for what matters', p: 0.75, then: 'You come out with the cat, and the lamp, and a very small old woman.', g: { popularity: 4 }, bad: 'You come out with half a shelf on your shoulder, and no cat. The cat had been out since before it began.', bg: { health: -5, popularity: 1 } } ] },
  { id: 'v_coin', who: 'via', at: 'shop', ages: [10, 14], text: 'You have been given a coin that is not right. It is the right size, and it has the right head on it, and it rings like a pot.', ways: [
    { say: 'Spend it, in the dark', p: 0.6, then: 'He does not look. You think about it all the same, whenever you go by there.', g: { money: 6, stress: 3 }, bad: 'He looks. He nails it to his counter, with you watching, next to eleven others.', bg: { popularity: -2, stress: 2 } },
    { say: 'Find out where they come from', p: ['intrigue', 7], then: 'There is a cellar with a light in it, by the tanners. You tell one person, and he tells one person. There are soldiers there at dawn.', g: { influence: 3, up: 'intrigue' }, bad: 'There is a cellar. There is a man at the door of it. You say that you are lost, and he says that you had better be.', bg: { stress: 6 } } ] },
  { id: 'v_night', who: 'via', at: 'hill', ages: [12, 15], in: [1], text: 'It is too hot to sleep. Half the city is up on the roofs. Somebody a long way off is playing a pipe, and somebody nearer is answering him.', ways: [
    { say: 'Lie there, and listen', then: 'You can see all of it from here. You think that it must be possible to know every single person in it. You begin to count the lamps.', g: { stress: -8 } },
    { say: 'Go from roof to roof, and talk', p: ['oratory', 6], then: 'People say things at night, lying on their backs, that they would never say standing up. You hear about a hundred lives.', g: { popularity: 3, influence: 2 }, bad: 'You fall over a magistrate. He is asleep, and then he is not.', bg: { stress: 2, popularity: 1 } } ] },
];
