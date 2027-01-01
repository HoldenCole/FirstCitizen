// What the people of a boyhood are up to (R887): one small thing each, answered with one press where it stands. The young ones come
// first, then the ones for a boy of ten or so, then a big boy's. `after` is a thing that comes back to him. Names in braces are
// filled in by engine/noti.ts: {me}, {foe}, {pal} (one of his band), {boy} (the friend of good house), {g} (his guardian), {copa}, {miles} and the rest.
import type { Dies } from './noti';
import { MENSES } from './notiMenses';

const COPA: Dies[] = [
  { id: 'c_pie', who: 'copa', ages: [7, 9], text: 'She turns her back to stir the lentils. There is a pie on the counter, by itself, and it is looking at you.', ways: [
    { say: 'Take it and run', p: 0.55, then: 'You are round two corners before you find out that it is leek.', g: { stress: -4 }, k: 'took', bad: 'She does not even turn round. "Put it back," she says, "and wash your hands."', bg: { b: -1 }, kBad: 'caught' },
    { say: 'Tell her it is going cold', then: '"So it is," she says, and cuts it in two, and has the other half herself.', g: { b: 2, health: 1 } } ] },
  { id: 'c_pie2', who: 'copa', ages: [7, 11], after: 'c_pie:took', text: '"Somebody had a pie of mine," she says, to nobody. "Leek. I hope he was hungry, whoever he was."', ways: [
    { say: 'Say that it was you', then: 'She knew. She wanted to see how long you would stand there.', g: { b: 2, stress: -2 } },
    { say: 'Say it was {foe}', p: ['intrigue', 6], then: 'She looks up the street with her ladle. He will be wondering for weeks what he did.', g: { up: 'intrigue' }, bad: '"{foe} can\'t abide leek," she says. She goes on looking at you.', bg: { b: -2 } } ] },
  { id: 'c_pot', who: 'copa', ages: [7, 10], text: 'Her big pot has gone over, and there are beans as far as the fountain. Two dogs have heard.', ways: [
    { say: 'Hold off the dogs', then: 'You stand in the beans with a broom like a man at a bridge. Nothing gets by.', g: { b: 2, popularity: 1 } },
    { say: 'Help the dogs', then: 'It is the best day those dogs have had.', g: { stress: -6, b: -1 } } ] },
  { id: 'c_drunk', who: 'copa', ages: [8, 12], text: 'A man has eaten, and drunk, and says that he has paid. He is a big man. Everybody in the shop is looking at his soup.', ways: [
    { say: 'Say loudly that he has not', p: ['oratory', 6], then: 'Once it has been said the whole bench saw it. He pays. He even leaves something over.', g: { b: 3, up: 'oratory' }, bad: 'He picks you up, sets you down outside, and goes. It was quite a gentle kick.', bg: { b: 2, health: -2 } },
    { say: 'Cut the string of his purse', p: ['intrigue', 7], then: 'You find it on the floor and hand it to her. He pays out of it, and never stops talking.', g: { b: 2, up: 'intrigue' }, bad: 'He feels it. You are quicker than he is, but not by much.', bg: { stress: 4 } },
    { say: 'Look at your soup', then: 'It is good soup. She does not charge you, and does not look at you either.', g: { b: -1 } } ] },
  { id: 'c_cat', who: 'copa', ages: [7, 11], text: 'The cat has had five behind the oven, and she has room for one. She has filled a bucket.', ways: [
    { say: 'Find homes for four', p: ['oratory', 5], then: 'By dark you have talked four households into a cat. One of them is the baker, who hates you now.', g: { b: 2, popularity: 2 }, bad: 'You find homes for two. The other two live under your bed until they are noticed.', bg: { b: 1, stress: -3 } },
    { say: 'Carry the bucket for her', then: 'You do not look, and she does not talk. Afterwards she gives you bread with honey.', g: { b: 1, stress: 5 } } ] },
  { id: 'c_taste', who: 'copa', ages: [10, 13], text: 'The cook-shop across the way sells the same stew for less. She wants to know what is in it, and she cannot very well go herself.', ways: [
    { say: 'Eat there, and remember', p: ['learning', 6], then: 'Hyssop, old wine, and no meat at all. She laughs so much that she has to sit down.', g: { b: 2, up: 'learning' }, bad: 'You eat two bowls and can only tell her that it was hot.', bg: { b: 1, health: 1 } },
    { say: 'Tell them over there that she asked', then: 'They give you a bowl for it. It is not worth a bowl.', g: { b: -2, money: 3 } } ] },
  { id: 'c_rent', who: 'copa', ages: [10, 14], text: 'The rent is up again, and she cannot read the tablet the man has left. She has been holding it the right way up, in case anybody looks.', ways: [
    { say: 'Read it to her', p: ['learning', 6], then: 'It says the old rent. It has said the old rent for three years. She goes to put her shawl on.', g: { b: 3, up: 'stewardship' }, bad: 'You read her the words. Neither of you knows what "hereinafter" is, but she is glad of the company.', bg: { b: 1 } },
    { say: 'Say that you cannot read it either', then: 'She nods and puts it behind the jar. She pays.', g: { b: -1 } } ] },
  { id: 'c_fire', who: 'copa', ages: [8, 15], in: [2], text: 'There is smoke under her door and she is at the market. There is no wind, yet.', ways: [
    { say: 'Kick the door in', p: ['martial', 6], then: 'It is a cloth on the hearth. You carry it out on a stick, and the whole street sees you do it.', g: { b: 3, popularity: 3 }, bad: 'The door wins. But you have shouted so much that there are ten men with buckets.', bg: { b: 2, health: -3 } },
    { say: 'Make a line from the fountain', then: 'You have never told grown men what to do before. They do it.', g: { b: 2, up: 'oratory' } } ] },
  { id: 'c_serve', who: 'copa', ages: [11, 15], text: 'Market day, thirty men shouting for stew, and the girl who carries the bowls has run off with a sailor.', ways: [
    { say: 'Carry the bowls', then: 'You learn what a man will say in front of a boy with a tray. It is everything.', g: { b: 2, money: 8, up: 'intrigue' } },
    { say: 'Send {pal} in', then: 'He drops two, eats one, and is asked back.', g: { b: 1, o: { comes: 1 } } } ] },
  { id: 'c_wed', who: 'copa', ages: [12, 15], text: 'The man with the mule cart has asked her to marry him. She wants to know what you think, since you have known her the longest.', ways: [
    { say: 'Ask what he is like with the mule', then: 'She thinks about it. "Patient," she says. That is that, then.', g: { b: 2, popularity: 1 } },
    { say: 'Say that he owes money', p: ['intrigue', 7], then: 'He did, to three people, and she had not known. She cries, and then she cooks.', g: { b: 2, up: 'intrigue' }, bad: 'He did not. He hears who said so.', bg: { b: -2, stress: 3 } } ] },
  { id: 'c_gone', who: 'copa', ages: [13, 15], after: 'c_rent', text: 'The landlord wants her out by the end of the month. He has sent two men to stand in the doorway, so that nobody will come in and eat.', ways: [
    { say: 'Bring the whole band to eat', then: 'You sit there from dawn till dark and eat very slowly. On the third day the men go home.', g: { b: 3, popularity: 3, money: -6 } },
    { say: 'Ask {g} for a word with him', p: ['oratory', 6], then: 'He has a word. It is a short one, and the landlord remembers that there is a lease.', g: { b: 3, o: { tutor: 1 } }, bad: '"I do not have words with landlords," he is told to tell you.', bg: { b: 1, o: { tutor: -1 } } } ] },
];

const MILES: Dies[] = [
  { id: 'm_arm', who: 'miles', ages: [7, 9], text: 'He sits outside the wine shop with his sleeve pinned up. {pal} has dared you to ask him where it is.', ways: [
    { say: 'Ask him where it is', then: '"Africa," he says. "If you see it, tell it I\'m all right." Then he shows you where it came off.', g: { b: 2, popularity: 1 } },
    { say: 'Ask whether it hurts', then: '"Only the hand," he says. You think about that for days.', g: { b: 2, stress: -1 } },
    { say: 'Leave him alone', then: 'He watches you not asking.', g: { o: { comes: -1 } } } ] },
  { id: 'm_stone', who: 'miles', ages: [7, 11], text: 'He has been watching you lot throw stones at a jar. "You throw," he says, "like people trying to get rid of something."', ways: [
    { say: 'Ask how, then', then: 'Look at the jar, not the stone. You hit it at the ninth throw, and then you hit it again.', g: { b: 2, up: 'martial' } },
    { say: 'Tell him to do better', then: 'He does better. He does it with the wrong arm, because it is the one he has.', g: { b: 1, stress: -4 } } ] },
  { id: 'm_wall', who: 'miles', ages: [8, 12], text: 'He has laid out the whole battle on the pavement in nutshells. You are the cavalry. You have been waiting for an hour.', ways: [
    { say: 'Charge', then: 'You go through the nutshells from one end to the other. "That," he says, "is exactly what they did, the fools."', g: { b: 1, stress: -5 } },
    { say: 'Wait to be told', then: 'At last he puts his finger on you, and moves you round the side, and you see it.', g: { b: 2, up: 'martial' } } ] },
  { id: 'm_shout', who: 'miles', ages: [8, 12], text: 'He shouts in his sleep. The boys have begun to shout it back at him from under the window, and {foe} does it best.', ways: [
    { say: 'Make them stop', p: ['martial', 6], then: 'It costs you a lip. In the morning there is an apple on your step, and nobody says who put it there.', g: { b: 3, o: { hostis: -1 } }, bad: 'There are six of them. He hears it all through the shutter, and who it was that came.', bg: { b: 3, health: -4 } },
    { say: 'Ask him what he dreams', then: 'He tells you. You are not sorry you asked, but you do not sleep either.', g: { b: 2, stress: 4 } },
    { say: 'Shout with them', then: 'It is very funny until the shutter opens, and he just stands there.', g: { b: -3, popularity: 1 } } ] },
  { id: 'm_medal', who: 'miles', ages: [9, 13], text: 'His medals are on the moneylender\'s table. He walks past it every day on the other side of the road.', ways: [
    { say: 'Buy back the smallest', then: 'You say you found it. He says he must have dropped it, then. You both look at the sky.', g: { b: 3, money: -25 } },
    { say: 'Shame the moneylender', p: ['oratory', 7], then: 'You do it at noon with the street full. He takes them off the table, all of them, and hands them over.', g: { b: 4, up: 'oratory' }, bad: 'He has been shamed by better than you. He puts the price up.', bg: { b: 1, stress: 3 } },
    { say: 'Say nothing', then: 'You start to walk on the other side as well.', g: { stress: 2 } } ] },
  { id: 'm_wood', who: 'miles', ages: [10, 13], text: 'He has cut two swords out of a broken bed. The heavy one is for you. "You don\'t get the light one until you don\'t need it."', ways: [
    { say: 'Hit the post till dark', then: 'You cannot lift your bread afterwards. He cuts it up for you, with one hand.', g: { b: 2, up: 'martial', health: -1 } },
    { say: 'Take him on', p: ['martial', 8], then: 'You touch him, once, on the sleeve that has nothing in it. He says that counts.', g: { b: 2, up: 'martial', popularity: 1 }, bad: 'He never seems to move. You have eleven bruises, and can show exactly where each mistake was.', bg: { b: 2, health: -3 } } ] },
  { id: 'm_lie', who: 'miles', ages: [10, 14], text: 'A man at the wine shop says there never was such a cohort, and that he lost the arm under a cart. Nobody is laughing. They are all waiting to see.', ways: [
    { say: 'Say the names he taught you', then: 'The whole tent, eight names, in order, and who died first. It is very quiet. Somebody buys him a cup.', g: { b: 3, up: 'oratory' } },
    { say: 'Ask him afterwards if it was a cart', then: '"Would you mind, if it was?" he says. You find that you would not.', g: { b: 2, stress: -3 } } ] },
  { id: 'm_son', who: 'miles', ages: [11, 15], text: 'He has had a letter. He has been carrying it about since the market, and he asks you, as if it did not matter, whether you have your reading yet.', ways: [
    { say: 'Read it to him', then: 'It is from a son, and there is a grandson, and he has his name. You read it four times, and he can say it by then.', g: { b: 4, stress: -4 } },
    { say: 'Write his answer too', p: ['learning', 6], then: 'He says it all at once, and you get it down. He wants to hear it back. He takes out the part about the arm.', g: { b: 4, up: 'learning' }, bad: 'You run out of wax before he runs out of things to say. He signs it with a drawing of a horse.', bg: { b: 3 } } ] },
  { id: 'm_march', who: 'miles', ages: [12, 15], text: '"Twenty miles," he says, "with that on your back." It is a sack with a millstone in it. He has brought bread, so he means it.', ways: [
    { say: 'Carry it', p: ['martial', 7], then: 'He does not say well done. He takes the sack from you at the gate, and carries it home himself.', g: { b: 2, up: 'martial', health: 3 }, bad: 'You get as far as the ninth stone. He sits down beside you as if he had meant to stop there.', bg: { b: 2, health: -2 } },
    { say: 'Ask what it is for', then: '"So that you know," he says. He tells you about a man who did not know.', g: { b: 1, up: 'learning' } } ] },
  { id: 'm_cough', who: 'miles', ages: [13, 15], in: [2], text: 'He has not been on his bench for nine days. His door is not locked. There is a cough in there, and no fire.', ways: [
    { say: 'Light it, and stay', then: 'You are there eleven nights. He gives orders in his sleep, and you carry them out.', g: { b: 4, health: -2 } },
    { say: 'Send {copa} with broth', then: 'She feeds him like a goose. He complains so much that you know he is better.', g: { b: 2, o: { copa: 1 }, money: -4 } } ] },
  { id: 'm_truth', who: 'miles', ages: [13, 15], text: '{pal} wants to go for a soldier, and he is not old enough. He has asked the old man to swear that he is. The old man asks you what he ought to do.', ways: [
    { say: 'Swear to it. He will go anyway', then: 'He goes. He looks very small beside the mule. You have a friend in a legion now.', g: { b: 1, influence: 4, gone: 1 } },
    { say: 'Tell him about the nights', then: 'You make him sit under that window until the shouting starts. He stays.', g: { b: 3, o: { comes: 1 } } } ] },
];

const PUELLA: Dies[] = [
  { id: 'p_climb', who: 'puella', ages: [7, 9], text: 'She is up the fig tree, a good deal higher than you have ever been, eating. "You can have one," she says, "if you come and get it."', ways: [
    { say: 'Climb up', p: 0.6, then: 'It is not hard, once you have seen where she put her feet. You can see the river from there.', g: { b: 2, stress: -4 }, bad: 'You come down a good deal faster. She throws you one anyway.', bg: { b: 1, health: -2 } },
    { say: 'Say that figs are for babies', then: 'A fig hits you behind the ear. It was a ripe one.', g: { b: -1 } } ] },
  { id: 'p_band', who: 'puella', ages: [7, 11], text: 'She wants to run with you. {pal} says that girls cannot. She asks him what it is, exactly, that they cannot do.', ways: [
    { say: 'Let her come', then: 'She has the best throwing arm in the street, and she knows every roof. {pal} says that he always said so.', g: { b: 3, x: 'luck' } },
    { say: 'Say that {pal} decides', then: 'She looks at you, and not at him. You would rather she had thrown something.', g: { b: -2, o: { comes: 1 } } } ] },
  { id: 'p_tooth', who: 'puella', ages: [7, 8], text: 'Her front tooth is out, and she has a plan for it. It needs a boy who can scream.', ways: [
    { say: 'Scream', then: 'You scream, she spits it into her hand, and the baker gives you both a bun and sends for somebody.', g: { b: 2, stress: -5 } },
    { say: 'Ask to keep the tooth', then: 'She thinks it over, and lets you have it for two nuts.', g: { b: 1 } } ] },
  { id: 'p_read', who: 'puella', ages: [8, 12], text: 'Her brother goes to school, and she does not. She has got as far as M, from outside the window. She wants the rest.', ways: [
    { say: 'Teach her N to Z', then: 'It takes four afternoons. She corrects your spelling on the fifth.', g: { b: 3, up: 'learning' } },
    { say: 'Ask what she will give for it', then: 'She tells you where {foe} keeps his stones. It is a fair price.', g: { b: 1, x: 'luck' } },
    { say: 'Say that she has no use for it', then: 'She writes something on your door that night. It is spelled right.', g: { b: -2, stress: 2 } } ] },
  { id: 'p_goose', who: 'puella', ages: [7, 11], text: 'The neighbour\'s goose has got on to her roof and will not come down, and she has been told that it is her fault.', ways: [
    { say: 'Go up after it', p: ['martial', 5], then: 'You come down with the goose under your arm, and the goose comes down with some of your ear.', g: { b: 2, popularity: 2 }, bad: 'It takes you for a friend, and settles down. Now there are two of you up there.', bg: { b: 2, stress: -3 } },
    { say: 'Talk like a goose', then: 'It works. Neither of you will ever tell anybody how.', g: { b: 2, stress: -4 } } ] },
  { id: 'p_blame', who: 'puella', ages: [9, 12], text: 'The big jar at the oil shop is broken. It was you. They have got her by the arm, because she was nearest, and she has not said a word.', ways: [
    { say: 'Say that it was you', then: 'You sweep that shop for a month. She comes and sits on the step and tells you where you have missed a bit.', g: { b: 4, stress: 2, money: -10 }, k: 'own' },
    { say: 'Start a fight, so that she can run', p: 0.65, then: 'By the time they have sorted out who hit whom she is three streets off. They never did ask about the jar.', g: { b: 2, popularity: 1 }, bad: 'She gets away. You do not.', bg: { b: 3, health: -3 } },
    { say: 'Keep quiet', then: 'She pays for it out of what she had put by. She never says so. That is the worst of it.', g: { b: -3, stress: 6 }, k: 'hid' } ] },
  { id: 'p_blame2', who: 'puella', ages: [10, 14], after: 'p_blame:hid', text: 'She is counting what she has left. She sees you, and puts it away. "I knew it was you," she says. "I was waiting for you to say."', ways: [
    { say: 'Pay her back, all of it', then: 'She counts that as well. Then she gives you one of the coins, for coming.', g: { b: 4, money: -20, stress: -5 } },
    { say: 'Say that you are sorry', then: '"Good," she says. She moves up a little on the step.', g: { b: 2, stress: -3 } } ] },
  { id: 'p_map', who: 'puella', ages: [10, 13], text: 'She has drawn the whole quarter on a board, from above. Every roof, every ladder. There is a way from your stair to {foe}\'s without once touching the ground.', ways: [
    { say: 'Go tonight, over the top', p: 0.6, then: 'You leave a dead fish in his shoe. He never finds out how. It is the best night of the year.', g: { b: 2, stress: -7, o: { hostis: -1 } }, bad: 'A tile goes, and a dog, and a light. You both get home, by the ground.', bg: { b: 1, health: -2 } },
    { say: 'Learn it by heart', then: 'She asks you the streets in any order, and you have them all.', g: { b: 2, x: 'luck' } } ] },
  { id: 'p_sick', who: 'puella', ages: [9, 14], in: [1], text: 'There is fever in the next stair. They have hung a cloth on the door. Nobody will carry water up.', ways: [
    { say: 'Carry it up', p: 0.75, then: 'You leave it at the top and knock. On the eighth day it is she who opens the door, and she wants to know why there was no honey.', g: { b: 4, popularity: 2 }, bad: 'On the sixth day your own head aches. It is a week you do not remember. She brings you water.', bg: { b: 4, health: -8 } },
    { say: 'Send it up on a rope', then: 'You invent a thing with a hook and a pulley. By the second day the whole street is using it.', g: { b: 2, up: 'stewardship' } } ] },
  { id: 'p_loom', who: 'puella', ages: [11, 14], text: 'She is at the loom now, mornings, and is not to run about any more. She can talk while she does it. She says it is like being a goose on a string.', ways: [
    { say: 'Come by, mornings', then: 'You bring the news of the street up to the window, and she tells you what it means.', g: { b: 2, up: 'intrigue' } },
    { say: 'Ask her mother for one afternoon', p: ['oratory', 6], then: 'You say "with respect" three times. She has the afternoon, and she is up the fig tree before you are.', g: { b: 3, stress: -4 }, bad: 'Her mother says that you have grown, and that you should think about what that means. You do not know what it means.', bg: { b: 1 } } ] },
  { id: 'p_shop', who: 'puella', ages: [13, 15], text: 'She keeps the books for her uncle, and the books do not come out. She has found who it is. It is her uncle.', ways: [
    { say: 'Help her prove it', p: ['stewardship', 7], then: 'You go through it line by line by one lamp. She puts it in front of him at supper, and says nothing at all.', g: { b: 3, up: 'stewardship' }, bad: 'You find a second thing that does not come out. It is a small one, and it is hers.', bg: { b: 2 } },
    { say: 'Tell her to keep the page', then: 'She keeps it. He is very civil to her from then on.', g: { b: 2, up: 'intrigue' } } ] },
  { id: 'p_last', who: 'puella', ages: [14, 15], text: '"Race you," she says, "once round, over the top, like before." She has her hair up now. She has tied up the rest with string.', ways: [
    { say: 'Run as hard as you can', p: ['martial', 8], then: 'You beat her, by a tile. It took you seven years.', g: { b: 2, health: 2, up: 'martial' }, bad: 'She is sitting on the fountain when you get there, and she is not even out of breath.', bg: { b: 2, stress: -6 } },
    { say: 'Let her win', then: 'She knows at once. She does not speak to you for a month.', g: { b: -1 } } ] },
];

const MAGISTER: Dies[] = [
  { id: 'g_draw', who: 'magister', ages: [7, 10], text: 'There is a drawing of him on the wall behind the awning. It is very like, and it has donkey\'s ears. He is asking, pleasantly, whose it is.', ways: [
    { say: 'Say it is yours', p: 0.5, then: '"The ears are good," he says. "The nose is a slander." You draw the map for the class from now on.', g: { b: 3, popularity: 1 }, bad: 'He has a cane, and a good wrist. But he does not rub the drawing out.', bg: { b: 1, health: -2, popularity: 2 } },
    { say: 'Look at the ceiling', then: 'There is no ceiling. It is an awning. He sighs.', g: { b: -1 } } ] },
  { id: 'g_sum', who: 'magister', ages: [7, 10], text: 'He has asked you what is left of five if you take two from it, and the whole bench is holding up fingers behind his back. They are not all holding up the same.', ways: [
    { say: 'Work it out', then: 'Three. He looks at you for a moment longer than he needs to.', g: { b: 1, up: 'stewardship' } },
    { say: 'Ask, two what?', then: '"Ah," he says, and sits down on the edge of the table. Nobody has any more sums that day.', g: { b: 2, stress: -3 } } ] },
  { id: 'g_wind', who: 'magister', ages: [8, 12], in: [0, 2], text: 'The wind has got under the awning, and the school is going down the street. He is running after Homer.', ways: [
    { say: 'Save the books', then: 'You sit on the Iliad until it stops. He counts the sheets twice, and then he counts you.', g: { b: 3 } },
    { say: 'Save the awning', then: 'It takes four of you, and for a moment you are all off the ground. Nobody forgets it.', g: { b: 1, popularity: 2, stress: -4 } },
    { say: 'Go home. School is over', then: 'It is. It is a wonderful afternoon.', g: { stress: -6, b: -1 } } ] },
  { id: 'g_fee', who: 'magister', ages: [9, 13], text: 'You see him at the baker\'s, turning over a coin. Half the fathers have not paid him since the winter. He buys the small loaf.', ways: [
    { say: 'Read the list of who owes, aloud', p: ['oratory', 6], then: 'You do it as a lesson in declamation, in the street, at the top of your voice. He is paid by evening.', g: { b: 4, up: 'oratory' }, bad: 'One of the fathers is standing behind you. You are taught some new words.', bg: { b: 2, stress: 4 } },
    { say: 'Leave a loaf on his table', then: 'He eats it with his back to you. Then he goes over your verbs for an hour, and there is nobody else there.', g: { b: 2, money: -3, up: 'learning' } } ] },
  { id: 'g_play', who: 'magister', ages: [9, 13], text: 'You are to do a scene before the parents. He needs an Achilles, and he needs somebody to be the horse.', ways: [
    { say: 'Be Achilles', p: ['oratory', 6], then: 'You sulk magnificently. A woman in the second row has to be taken out.', g: { b: 1, up: 'oratory', popularity: 2 }, bad: 'You sulk so well that you forget to come back in.', bg: { b: 1, popularity: -1 } },
    { say: 'Be the horse', then: 'The horse gets every laugh there is. They talk about the horse for weeks.', g: { b: 2, popularity: 3 } } ] },
  { id: 'g_cheat', who: 'magister', ages: [10, 13], text: '{boy} has copied your whole exercise, down to the mistake. He has asked the two of you which one is the thief.', ways: [
    { say: 'Say that you worked together', then: 'He does not believe a word of it. He makes you both do it again, together, and it is better.', g: { b: 1, o: { puer: 2 } } },
    { say: 'Explain the mistake', then: 'Only the one who made it could. He nods. {boy} goes red to the ears.', g: { b: 2, up: 'learning', o: { puer: -1 } } } ] },
  { id: 'g_slave', who: 'magister', ages: [11, 15], text: 'It comes out by accident. He was sold, once, in a market by the sea, with a card round his neck that said what he could teach. He goes on with the lesson.', ways: [
    { say: 'Ask what was on the card', then: '"Grammar, a little geometry, sound teeth," he says. Then he laughs, and you have never heard him do that.', g: { b: 3, up: 'learning' } },
    { say: 'Hit the boy who giggled', then: 'He canes you for it. He does it so gently that the whole class understands.', g: { b: 2, popularity: 1 } } ] },
  { id: 'g_side', who: 'magister', ages: [12, 15], text: '"Speak for the tyrant," he says. "Any fool can speak against him." The class has sat up.', ways: [
    { say: 'Speak for him', p: ['oratory', 7], then: 'You frighten yourself a little. So do they. He says, "And now you know how it is done to you."', g: { b: 2, up: 'oratory' }, bad: 'By the third sentence you have killed him yourself.', bg: { b: 1, stress: 2 } },
    { say: 'Speak for the man who cleans his floor', then: 'It was not what he asked for. He writes it down.', g: { b: 3, up: 'learning' } } ] },
  { id: 'g_rival', who: 'magister', ages: [11, 15], text: 'A new school has opened with a painted sign and two assistants. By the end of the month there are five of you left under the awning.', ways: [
    { say: 'Stay, and bring a friend', then: 'You bring {pal}, who has never held a pen, and who turns out to be good at it. He is furious.', g: { b: 3, o: { comes: 1 } } },
    { say: 'Challenge the new school', p: ['learning', 7], then: 'Five against forty, question and answer, on the temple steps. The painted sign is down by the summer.', g: { b: 4, popularity: 3 }, bad: 'They have all learned the same answers. So had you, it turns out, but fewer.', bg: { b: 2, popularity: -1 } },
    { say: 'Go and look at the new one', then: 'They have cushions. He sees you coming out.', g: { b: -2, stress: -2 } } ] },
  { id: 'g_eyes', who: 'magister', ages: [13, 15], text: 'He holds the page nearer every week. Today he had it upside down, and recited it, perfectly, from memory.', ways: [
    { say: 'Say nothing, and read for him', then: 'You read aloud, "for practice". He corrects your breathing. You do it until you are a man.', g: { b: 4, up: 'oratory' } },
    { say: 'Turn the page round for him', then: 'He puts his hand on yours for a moment. Then he asks who is talking at the back.', g: { b: 3 } } ] },
];

const FABER: Dies[] = [
  { id: 'f_shoe', who: 'faber', ages: [7, 9], text: 'Your sandal has come apart again. He holds it up by one strap, as you would hold up a fish. "What did you do? Kick a temple?"', ways: [
    { say: 'Tell him what you did', then: 'It takes some time, and there is a wall in it, and a pig. He mends it for nothing.', g: { b: 2, stress: -2 } },
    { say: 'Ask to mend it yourself', p: ['stewardship', 5], then: 'It holds. It is the ugliest sandal in the street, and you would not change it for boots.', g: { b: 2, up: 'stewardship' }, bad: 'You have sewn it to your tunic. He has to cut you free.', bg: { b: 2 } } ] },
  { id: 'f_glue', who: 'faber', ages: [7, 11], text: 'The glue is hot, he has gone in for his dinner, and {foe} has just sat down on the bench outside to take a stone out of his shoe.', ways: [
    { say: 'Use the glue', p: 0.6, then: 'They have to carry him home with the bench. It is talked of for a year.', g: { popularity: 3, stress: -6, b: -1, o: { hostis: -1 } }, k: 'glue', bad: 'He gets up. You have glued yourself to the pot.', bg: { b: -1, popularity: -1 } },
    { say: 'Put the lid on it', then: 'He comes out wiping his mouth, and looks at the bench, and at {foe}, and at you. He gives you an olive.', g: { b: 2 } } ] },
  { id: 'f_last', who: 'faber', ages: [8, 12], text: 'He has a wooden foot for everybody in the street, on nails along the wall. He can tell you who has gout and who is going up in the world.', ways: [
    { say: 'Ask whose the small one is', then: 'He takes it down and dusts it. It was his boy\'s. He hangs it up again where it was.', g: { b: 3, stress: 1 } },
    { say: 'Guess whose feet they are', p: ['intrigue', 6], then: 'You get nine out of ten. The tenth was a duck\'s, and he says that he only did that to see.', g: { b: 1, up: 'intrigue' }, bad: 'You get two. He says that you look at people too high up.', bg: { b: 1 } } ] },
  { id: 'f_boots', who: 'faber', ages: [9, 13], text: 'Forty pairs of army boots by the new moon, and his eyes are not what they were. He has not said that he needs help. He has said it three times.', ways: [
    { say: 'Knock in the nails', then: 'Ninety to a boot. You dream of them. Some man will walk to the end of the world on your nails.', g: { b: 3, money: 12 } },
    { say: 'Bring the whole band', p: 0.7, then: 'Five boys, five hammers, one song. He has them done with a day to spare, and a headache.', g: { b: 3, popularity: 1, o: { comes: 1 } }, bad: 'You finish thirty-nine and a half pairs. Nobody can explain the half.', bg: { b: 1, stress: -3 } } ] },
  { id: 'f_cheat', who: 'faber', ages: [10, 14], text: 'The man from the tannery has sold him bad hide. It is horse, painted. He has paid for it already, and he does not like a quarrel.', ways: [
    { say: 'Take it back yourself', p: ['oratory', 7], then: 'You ask the tanner, in front of his customers, whether it was a fast horse. You come home with the money.', g: { b: 4, up: 'oratory' }, bad: 'You come home with the horse.', bg: { b: 2, stress: 3 } },
    { say: 'Work out how he did it', then: 'You rub, and smell, and hold it to the light. Nobody will ever sell you painted horse.', g: { b: 1, up: 'stewardship' } } ] },
  { id: 'f_play', who: 'faber', ages: [10, 15], text: 'He has written a play. He has been writing it for eleven years. He would not mind, he says to the boot, if somebody were to hear a bit of it.', ways: [
    { say: 'Hear all of it', then: 'It has eleven acts, and everybody in it is a cobbler. In the ninth you find that you are crying.', g: { b: 4, stress: 1 } },
    { say: 'Act it in the street', p: ['oratory', 6], then: 'You cut it to three acts, and do the widow yourself. They want it again on market day.', g: { b: 4, popularity: 3 }, bad: 'They throw things. He picks up a cabbage, and says that it is a good one.', bg: { b: 3, health: -1 } } ] },
  { id: 'f_son', who: 'faber', ages: [12, 15], text: '"You have hands," he says, not looking up. "I have no one for the shop." He has thought about how to say it, and that is all he is going to say.', ways: [
    { say: 'Say that you are not for shoes', then: '"No," he says. "I didn\'t think so." He goes on sewing. He is not angry. He measures your feet.', g: { b: 2, stress: 2 } },
    { say: 'Tell him about {pal}', then: '{pal} has hands too, and nobody at home who would miss him. They argue all day. You can hear how happy they are from the corner.', g: { b: 3, o: { comes: 2 }, popularity: 1 } } ] },
  { id: 'f_senator', who: 'faber', ages: [12, 15], text: 'A senator\'s man has come for red shoes, and will not pay before the feast. They never pay before the feast. They never pay after it, either.', ways: [
    { say: 'Make two left shoes', then: 'The right one is ready, you tell him, when the money is. He pays on the spot. He limps a little.', g: { b: 3, up: 'intrigue' } },
    { say: 'Carry them to the house yourself', p: ['oratory', 7], then: 'You say the sum in the hall, in front of guests, with a bow. It is paid. Somebody asks whose boy you are.', g: { b: 2, influence: 3 }, bad: 'You are shown out by the back. You have seen the back of a great house now.', bg: { b: 1, up: 'learning' } } ] },
];

const HOSPES: Dies[] = [
  { id: 'h_lamp', who: 'hospes', ages: [7, 10], text: 'He has a lamp in the shape of a foot, and one in the shape of a duck. He will tell you about one of them, if you choose the right one.', ways: [
    { say: 'The foot', then: 'It belonged to a giant. You know that it did not. You ask how big he was.', g: { b: 2, stress: -3 } },
    { say: 'The duck', then: '"Ah," he says. "The duck." He looks both ways along the street. It is the best story you have ever heard, and you can\'t tell anyone.', g: { b: 2, stress: -4 } } ] },
  { id: 'h_word', who: 'hospes', ages: [7, 11], text: 'He talks to his mule in a language with a lot of spitting in it. The mule understands. You would like to.', ways: [
    { say: 'Learn ten words of it', then: 'Nine of them are about the mule. You say the tenth at table, and are sent out.', g: { b: 2, up: 'learning' } },
    { say: 'Teach the mule Latin', then: 'It learns "no". It had known it all along.', g: { b: 1, stress: -5 } } ] },
  { id: 'h_mock', who: 'hospes', ages: [8, 12], text: '{foe} walks behind him down the street, talking in a funny voice, with a pot on his head. People are laughing. He keeps walking, very straight.', ways: [
    { say: 'Walk beside him', then: 'You do not say anything, and nor does he. At the corner the laughing stops by itself.', g: { b: 3, o: { hostis: -1 } } },
    { say: 'Knock the pot off', p: 0.6, then: 'It was a good pot. It was his mother\'s. You can hear her from here.', g: { b: 2, popularity: 2, o: { hostis: -1 } }, bad: 'He ducks. You have hit a priest.', bg: { b: 2, popularity: -2 } },
    { say: 'Laugh', then: 'It was funny. He looks round once, and he looks at you.', g: { b: -3 } } ] },
  { id: 'h_scale', who: 'hospes', ages: [9, 13], text: 'The market inspector says his weights are short, and is holding out a hand that is not for the weights.', ways: [
    { say: 'Weigh the inspector\'s own', p: ['stewardship', 7], then: 'They are lead, and hollow. There is a silence. He finds that he is wanted elsewhere.', g: { b: 4, up: 'stewardship' }, bad: 'His are perfect. He makes you hold them, to feel how perfect they are.', bg: { b: 1, stress: 3 } },
    { say: 'Cry on his leg', then: 'You howl that he is your uncle, and has nine children. A crowd comes. The hand goes away.', g: { b: 3, popularity: 1, stress: -2 } } ] },
  { id: 'h_sea', who: 'hospes', ages: [9, 13], text: '"The world is round," he says, wrapping a lamp. "You see it from a ship. The land goes under like a man going downstairs."', ways: [
    { say: 'Ask for more', then: 'He has you hold a lamp, and an apple, and walk round it until you have got it. You do not sleep for thinking of it.', g: { b: 2, up: 'learning' } },
    { say: 'Tell the whole school', p: 0.5, then: 'Your teacher says that it is so. You are, for one day, a great philosopher.', g: { b: 2, popularity: 2, o: { magister: 1 } }, bad: 'They call you Apple until the summer.', bg: { b: 1, popularity: -1 } } ] },
  { id: 'h_sell', who: 'hospes', ages: [10, 14], text: 'He has to see a man about a debt. Will you mind the stall? One price for friends, one for strangers, and one for people who say "my good man".', ways: [
    { say: 'Mind it, by the rules', p: ['stewardship', 6], then: 'You sell eleven lamps. Four of them were to people who only wanted to know the way.', g: { b: 2, money: 14, up: 'stewardship' }, bad: 'You sell eleven lamps, and then you find the one that was his own, and had his supper in it.', bg: { b: 1, money: 6 } },
    { say: 'Sell them all at one price', then: 'They go in an hour. He comes back, looks at the empty stall, and tears his hair quite quietly.', g: { b: -1, popularity: 3 } } ] },
  { id: 'h_news', who: 'hospes', ages: [11, 15], text: 'He knows something. He had it from a sailor, who had it from a clerk. Corn will be dear by the autumn. He tells it to the mule, so that you can hear.', ways: [
    { say: 'Tell {g}', p: 0.7, then: 'He buys in time. He does not say where he had it from, but he looks at you differently at supper.', g: { b: 1, o: { tutor: 2 }, money: 20 }, bad: 'It was wrong, or it was last year\'s. He does not say anything. He has a way of not saying it.', bg: { o: { tutor: -1 } } },
    { say: 'Tell the whole street', then: 'They fill every jar they own. When it does go up, they remember who told them.', g: { b: 1, popularity: 4 } } ] },
  { id: 'h_home', who: 'hospes', ages: [12, 15], text: 'A ship is going where he comes from. He has not been back for twenty years. He has packed twice, and unpacked twice, and he asks you what you would do.', ways: [
    { say: 'Go. They will be older', then: 'He goes, and the corner is very empty. In the spring he is back. "They were older," he says. He has brought you a knife with a fish on it.', g: { b: 4, stress: 1 } },
    { say: 'Stay. This is home too', then: 'He looks along the street, as if somebody had just put it there. He unpacks the duck.', g: { b: 3, stress: -2 } } ] },
  { id: 'h_watch', who: 'hospes', ages: [13, 15], text: 'Somebody has been asking about him. Two men, no lamps wanted, and one of them was writing. He is not frightened. He has moved his bed away from the door.', ways: [
    { say: 'Follow them', p: ['intrigue', 7], then: 'They go in at the back of a moneylender\'s. It is only money, then. He laughs till he has to hold on to the mule.', g: { b: 3, up: 'intrigue' }, bad: 'They stop at the corner, and wait for you, and ask you your name.', bg: { b: 2, stress: 5 } },
    { say: 'Swear that he was with you', then: 'You do it well. You do not ask what it was that he was with you instead of.', g: { b: 4, up: 'oratory' } } ] },
];

const MATER: Dies[] = [
  { id: 'a_bath', who: 'mater', ages: [7, 9], text: 'She has you by the ear, and there is hot water, and a great-aunt is coming. It is the good tunic.', ways: [
    { say: 'Be good until they have gone', then: 'You are so good that the great-aunt asks whether you are ill. You get a coin for it.', g: { b: 1, money: 2, stress: 3 } },
    { say: 'Go out of the window', p: 0.5, then: 'You are seen again at dusk, and so is the tunic.', g: { b: -1, stress: -7 }, bad: 'The great-aunt is just coming up the street. She waves.', bg: { b: -1, popularity: 1 } } ] },
  { id: 'a_dark', who: 'mater', ages: [7, 9], in: [2], text: 'She is sitting up with the lamp, and there is no sewing in her lap. She has not heard you come in.', ways: [
    { say: 'Get under her shawl', then: 'She smells of smoke and wool. Neither of you says what it is.', g: { b: 2, stress: -5 } },
    { say: 'Ask what he was like', then: 'She tells you something about your father that is not on any list of what he did. He was afraid of geese.', g: { b: 2, stress: -3 } } ] },
  { id: 'a_egg', who: 'mater', ages: [7, 11], text: 'There is one egg. She says that she is not hungry. She said it yesterday as well.', home: 'stair', ways: [
    { say: 'Cut it in two', then: 'She says that you have your father\'s way of cutting. She eats it.', g: { b: 3 } },
    { say: 'Eat it. You are hungry', then: 'She watches you, and looks as though she had eaten it herself.', g: { health: 2, stress: 1 } },
    { say: 'Go and find another', p: 0.6, then: 'You do not say where it came from, and she does not ask, and somewhere a hen is surprised.', g: { b: 2, health: 1 }, bad: 'The hen objects, and so does its owner.', bg: { b: 1, stress: 3 } } ] },
  { id: 'a_loom', who: 'mater', ages: [7, 11], text: 'She has been at the loom since it was light, and the wool is in a knot the size of a cat.', ways: [
    { say: 'Undo it', then: 'It takes you until supper. She says that you have more patience than anyone in the family, living or dead.', g: { b: 2, up: 'stewardship' } },
    { say: 'Show it to the cat', then: 'The cat makes it worse, and she laughs, which she has not done since the spring.', g: { b: 2, stress: -4 } } ] },
  { id: 'a_lie', who: 'mater', ages: [9, 12], text: '"And where were you," she says, "while they were fishing {pal} out of the river?" She has a wet tunic in her hand. It is yours.', ways: [
    { say: 'In the river', then: 'She shouts for a good long time. Then she dries your hair so hard that it hurts.', g: { b: 2, stress: 2 } },
    { say: 'At the shrine, praying', p: ['intrigue', 7], then: 'You have seaweed on your ear. She takes it off and says nothing. You have been let off, and you both know it.', g: { b: 0, up: 'intrigue' }, bad: '"In your tunic?" she says.', bg: { b: -2, stress: 3 } } ] },
  { id: 'a_visit', who: 'mater', ages: [9, 13], text: 'There are women to see her, all rings, and all very sorry for her. They have brought a cake, and a list of things that she might sell.', ways: [
    { say: 'Carry their cloaks to the door', then: 'You have them in your arms before the cake is cut. She does not say a word. She is biting her lip.', g: { b: 3, popularity: -1, stress: -3 } },
    { say: 'Hand round the cake, and listen', then: 'You find out what each of them owes, and to whom. You tell her at bedtime, as a story.', g: { b: 2, up: 'intrigue' } } ] },
  { id: 'a_ring', who: 'mater', ages: [10, 14], text: 'Her ring is not on her hand. She says that it was getting loose. There is oil in the jar again.', ways: [
    { say: 'Buy it back', then: 'It takes all you have, and two days at the docks. She puts it on and tells you that you are a fool.', g: { b: 4, money: -40 } },
    { say: 'Eat the oil with respect', then: 'You do not ask for more. She sees that, too.', g: { b: 2, stress: 2 } } ] },
  { id: 'a_voice', who: 'mater', ages: [12, 15], text: 'You answer her, and it comes out in two voices, and the second one is a man\'s. She has put down the jug.', ways: [
    { say: 'Say it again, lower', then: '"There he is," she says. She does not mean you. She is pleased, and has to go and see to something.', g: { b: 2, stress: -2 } },
    { say: 'Carry the jug for her', then: 'It is not heavy. It used to be.', g: { b: 2 } } ] },
  { id: 'a_way', who: 'mater', ages: [13, 15], text: 'She has been asked what you are going to be. She told them that she would ask you. She is asking you.', ways: [
    { say: 'Somebody they have heard of', then: '"They will hear of you," she says. "See that it\'s for something I can say at the fountain."', g: { b: 1, influence: 2 } },
    { say: 'Somebody who pays for the oil', then: 'She does not laugh. She holds your face for a moment, as if you were small.', g: { b: 4, up: 'stewardship' } },
    { say: 'I do not know yet', then: '"Good," she says. "The ones who know are generally wrong."', g: { b: 2, stress: -4 } } ] },
];

const TUTOR: Dies[] = [
  { id: 't_seal', who: 'tutor', ages: [7, 11], text: 'He needs your mark on a tablet. It is nothing, he says, and holds the place for you with his thumb. His thumb is over some of the writing.', ways: [
    { say: 'Ask him to move his thumb', then: 'He moves it. It is a field, and it was yours, and it still is. He puts the tablet away as if he had thought of it himself.', g: { b: -1, up: 'stewardship' } },
    { say: 'Make your mark', then: 'He pats your head. He is in a very good mood at supper.', g: { b: 2, stress: 1 } } ] },
  { id: 't_dog', who: 'tutor', ages: [7, 10], text: 'He does not like dogs in the house. There is a dog in the house. It is under the couch on which he has just sat down.', ways: [
    { say: 'Cough whenever it scratches', p: ['intrigue', 5], then: 'You cough for an hour. He sends for a doctor. The dog eats the doctor\'s lunch.', g: { stress: -6, b: 1 }, bad: 'It comes out to see what is wrong with you.', bg: { b: -1, stress: -3 } },
    { say: 'Introduce them', then: 'He looks at the dog for a long time. It is called Consul now, and it sleeps on his feet.', g: { b: 2 } } ] },
  { id: 't_walk', who: 'tutor', ages: [8, 13], text: 'You are to walk with him to the Forum, two steps behind, and say nothing. A man stops, and asks you straight out what you want to be.', ways: [
    { say: 'Look at him, and wait', then: 'He answers for you, and it is a good answer. He is pleased that you left it to him.', g: { b: 2, influence: 1 } },
    { say: 'Say: consul', p: ['oratory', 6], then: 'The man laughs, and then he does not. "See that he is taught to speak," he says over your head.', g: { dignitas: 1, popularity: 1 }, bad: 'It comes out as a squeak. They both look at something on the other side of the road.', bg: { b: -1, stress: 3 } } ] },
  { id: 't_bill', who: 'tutor', ages: [10, 14], text: 'He is adding up what you cost. Shoes, oil, a teacher, a window. "Two windows," says the steward. You had hoped that the second had not been noticed.', ways: [
    { say: 'Offer to pay for the windows', then: 'He writes that down, too. At the bottom he draws a line, and under the line he writes nothing.', g: { b: 3, money: -12 } },
    { say: 'Ask to see the other side of the book', p: ['stewardship', 6], then: 'What comes in is on the other side. He had not thought that you knew there was one. There are no more remarks about shoes.', g: { up: 'stewardship', b: 0 }, bad: '"When you are older," he says, and shuts it on your finger.', bg: { b: -1 } } ] },
  { id: 't_guest', who: 'tutor', ages: [11, 15], text: 'Eight at table, and you are to pour the wine. They talk over your head about a vote as if you were a lamp.', ways: [
    { say: 'Be a lamp', then: 'You have three names by the fruit, and a sum by the nuts. You do not know yet what they are for.', g: { b: 1, up: 'intrigue' } },
    { say: 'Spill it on the loudest', p: 0.6, then: 'It is an accident. He has to change, and the vote is settled by the time he is back. {g} does not look at you. He passes you a fig.', g: { b: 3 }, bad: 'It goes over {g}.', bg: { b: -2 } } ] },
  { id: 't_age', who: 'tutor', ages: [13, 15], text: '"In a year or two," he says, "you will look over what I have done with your money. I should like you to ask me now, while I am not being asked."', ways: [
    { say: 'Ask him, then', p: ['stewardship', 7], then: 'You go through it together. There is one thing that he is ashamed of, and he puts it right that week.', g: { b: 3, money: 60 }, bad: 'You do not follow it all. He sees where you stopped, and remembers it.', bg: { b: 1, up: 'stewardship' } },
    { say: 'Say that you trust him', then: 'He is silent for a while. It is not a comfortable thing to be told.', g: { b: 4 } } ] },
];

const HOSTIS: Dies[] = [
  { id: 'o_stuck', who: 'hostis', ages: [7, 10], text: 'He is stuck in the railings by the head. He has been there for some time, and he has been careful not to shout.', ways: [
    { say: 'Get him out with oil', then: 'He comes out like a cork. He goes off without a word. He does not come near you that month.', g: { b: 3, x: 'calm' } },
    { say: 'Fetch everybody', then: 'They come from as far as the bridge. Somebody brings food.', g: { b: -2, popularity: 3, stress: -6 } } ] },
  { id: 'o_nose', who: 'hostis', ages: [7, 11], text: 'He says that your mother takes in washing. He says it slowly, in front of everyone, and with a tune.', ways: [
    { say: 'Hit him', p: ['martial', 6], then: 'He sits down in the road and looks surprised. It is the last time anybody uses that tune.', g: { b: 0, popularity: 2, stress: -4 }, bad: 'He has done this before. You go home with your head back.', bg: { health: -3, popularity: 1 } },
    { say: 'Sing the second verse', p: ['oratory', 6], then: 'You make it up as you go, and it is about him, and it rhymes. They are singing it at the fountain by evening.', g: { b: -1, up: 'oratory', popularity: 2 }, bad: 'You cannot find a rhyme. There is one, and he finds it.', bg: { popularity: -2 } } ] },
  { id: 'o_father', who: 'hostis', ages: [8, 13], text: 'You see him at the back of the wine shop, trying to get his father to stand up. He has seen that you have seen.', ways: [
    { say: 'Take the other arm', then: 'It is a long way, and he weighs as much as a horse. At the door he says, "If you tell." You say, "Tell what?"', g: { b: 4, stress: 1 }, k: 'held' },
    { say: 'Look away', then: 'He knows that you could have. He thinks about that.', g: { b: 2 } },
    { say: 'Tell the others', then: 'It is round the street by dark. He fights differently after that. He does not stop when you fall down.', g: { b: -4, popularity: 1, stress: 3 }, k: 'told' } ] },
  { id: 'o_father2', who: 'hostis', ages: [9, 15], after: 'o_father:held', text: 'He comes up your stair by himself, with his hands open. "My lot are at your place on the corner tonight," he says. "I\'m not. I thought you\'d want to know."', ways: [
    { say: 'Thank him, and be there', then: 'They come round the corner, and there are twelve of you, sitting down. They say that they were only passing.', g: { b: 1, x: 'calm' } },
    { say: 'Ask him to change sides', then: 'He laughs. "And who would you fight?" he says. He has a point. He lets you have one place, though.', g: { b: 1, x: 'place' } } ] },
  { id: 'o_truce', who: 'hostis', ages: [8, 12], in: [1], text: 'Too hot to fight. Both bands are lying in the shade of the same wall. He has a melon.', ways: [
    { say: 'You have a knife', then: 'You eat it between you, all eleven. Nobody mentions anything. It is war again on the first cool day.', g: { b: 2, stress: -6 } },
    { say: 'Take the melon', p: 0.5, then: 'You get it as far as the fountain. It is the finest melon there has ever been.', g: { b: -2, popularity: 2, stress: -5 }, bad: 'It breaks. Everybody looks at it, and then at you.', bg: { b: -2 } } ] },
  { id: 'o_dare', who: 'hostis', ages: [9, 13], text: '"You would not," he says, "go through the tomb by the gate at night. Not for the long lane. Not for anything."', ways: [
    { say: 'Go through it', p: 0.65, then: 'There is somebody in there, and he is asleep, and he says good evening. You come out at a walk. It is a great effort to walk.', g: { b: 1, x: 'place', stress: 3 }, bad: 'There is somebody in there. Your feet decide it for you.', bg: { popularity: -2, stress: 5 } },
    { say: 'You first', then: 'He goes as white as a cheese. You both agree that it is probably locked.', g: { b: 1, stress: -3 } } ] },
  { id: 'o_dead', who: 'hostis', ages: [10, 15], text: 'His brother is dead, in the war or of it. He is out on the corner all the same, with a stone in his hand, waiting for somebody to start.', ways: [
    { say: 'Start', then: 'You let him win. It takes a long time, and it hurts. At the end he helps you up.', g: { b: 4, health: -4 } },
    { say: 'Sit down beside him', then: 'After a while he puts the stone down. He says what his brother was called.', g: { b: 3, stress: 2 } },
    { say: 'Take the corner while he is at the burial', then: 'It is yours, and nobody fights you for it. Nobody in your own band will look at you, either.', g: { b: -4, x: 'place', popularity: -3, o: { comes: -1 } } } ] },
  { id: 'o_join', who: 'hostis', ages: [12, 15], text: 'Boys from over the river have thrown his little cousin in it. He has come to ask for a thing that he has never asked for.', ways: [
    { say: 'Both bands. Tonight', p: 0.7, then: 'They had never seen both of you on one side of a bridge. Nobody had. It is told for years.', g: { b: 3, popularity: 4 }, bad: 'There were more of them than he had said. But you went home across that bridge together.', bg: { b: 3, health: -5, popularity: 2 } },
    { say: 'It is his river', then: 'He nods, as if he had expected it. You had rather he had not expected it.', g: { b: -2 } } ] },
  { id: 'o_man', who: 'hostis', ages: [14, 15], text: 'He is growing a moustache, or has not washed. "We\'re getting old for this," he says. It is the first thing that you have ever agreed about.', ways: [
    { say: 'One last one, then', then: 'No stones, no bands. You wrestle on the Campus until neither of you can stand, and nobody ever finds out who won.', g: { b: 3, up: 'martial' } },
    { say: 'Ask what he will do', then: 'He has not told anyone. He tells you. It is a good plan, and it has you in it.', g: { b: 3, influence: 3 } } ] },
];

const COMES: Dies[] = [
  { id: 'd_spit', who: 'comes', ages: [7, 9], text: 'He can spit across the gutter, and he has found out that you cannot. He has told the others that you have not been trying.', ways: [
    { say: 'Practise, by yourself', then: 'On the fifth day you clear the gutter and hit the baker. {pal} is as proud as a father.', g: { b: 2, stress: -4, popularity: 1 } },
    { say: 'Say that leaders do not spit', then: 'He thinks it over. He stops doing it in front of you.', g: { b: 1, dignitas: 1 } } ] },
  { id: 'd_bread', who: 'comes', ages: [7, 11], text: 'He says that he is not hungry. He has said it very quickly. He was not hungry yesterday, either, and he watched you eat.', ways: [
    { say: 'Drop yours, by accident', then: 'He says it would be a shame to waste it. You drop a good deal, after that.', g: { b: 3 } },
    { say: 'Bring him home with you', then: 'He eats like a fire. On the way out he looks at where everything is, so as to remember it.', g: { b: 3, o: { mater: 1 } } },
    { say: 'Ask him what is wrong', then: '"Nothing," he says, and his ears go red. You should have dropped it.', g: { b: -1 } } ] },
  { id: 'd_hit', who: 'comes', ages: [8, 13], text: 'He has come out with a black eye. Nobody in the street gave it to him. He says that he walked into a door, and that it was nobody\'s fault.', ways: [
    { say: 'Let him sleep at yours', then: 'He sleeps across your threshold like a dog, and is gone before it is light. He comes again when he has to.', g: { b: 4 } },
    { say: 'Tell {miles}', then: 'The old man goes round there with his one arm, and talks to the father, quietly, for as long as it takes to drink a cup. There are no more doors.', g: { b: 3, o: { miles: 1 } } } ] },
  { id: 'd_steal', who: 'comes', ages: [9, 13], text: 'There is a silver spoon in his tunic. He wants you to keep it until they have stopped looking.', ways: [
    { say: 'Put it back, with him', p: ['intrigue', 6], then: 'In over the wall, on to the sideboard, out by the kitchen. It is a good deal harder than stealing it.', g: { b: 2, up: 'intrigue' }, bad: 'You are caught with it, going the wrong way. You try to explain that you were bringing it back.', bg: { b: 2, popularity: -2, stress: 4 } },
    { say: 'Keep it for him', then: 'You keep it. He sells it in the summer, and gives you half. It had a name on it.', g: { b: 2, money: 20, stress: 4 } },
    { say: 'Say no', then: 'He goes off with it. You hear about it later. You would rather not have.', g: { b: -2 } } ] },
  { id: 'd_new', who: 'comes', ages: [8, 15], text: 'He has found somebody. "He can pick any lock in the quarter," he says, "and he is nine." The somebody is picking his nose.', ways: [
    { say: 'Give him a try', then: 'He has your door open, your box open, and your figs eaten, all before you have finished asking his name.', g: { b: 1, x: 'mate' } },
    { say: 'You have enough', then: '"He\'ll go to {foe}," says {pal}. He does.', g: { b: -1 } } ] },
  { id: 'd_lead', who: 'comes', ages: [9, 14], text: 'He thinks that he would do it better. He has said so to two of the others. They have told you, each of them separately, and each told you not to say.', ways: [
    { say: 'Let him lead for a day', then: 'He leads you into a dead end with {foe} at the other side of it. He hands it back that evening, and is the best second you could have.', g: { b: 3, health: -1 } },
    { say: 'Fight him for it', p: ['martial', 6], then: 'It is short. You help him up, and it is over, and you both know where you are.', g: { b: 1, popularity: 2 }, bad: 'It is short. He helps you up. He says that you can go on doing it, if you want to so much.', bg: { b: 1, popularity: -2 } } ] },
  { id: 'd_bet', who: 'comes', ages: [10, 14], text: 'He has put everything you all own on a cockfight. He says that he knows the cock. He says that the cock knows him.', ways: [
    { say: 'Let it stand', p: 0.5, then: 'The cock does know him. You eat sausages for three days.', g: { b: 2, money: 24, stress: -4 }, bad: 'The cock sits down. It was a very old cock. He is the only one who did not see.', bg: { b: 1, money: -12 } },
    { say: 'Get it back from the man', p: ['oratory', 6], then: 'You tell him that it is the temple\'s money. He has never given back a bet so fast.', g: { b: 1, up: 'oratory' }, bad: '"A bet is a bet," says the man, and so it is.', bg: { money: -12 } } ] },
  { id: 'd_song', who: 'comes', ages: [7, 12], text: 'He has made a song about you. It has nine verses. In the seventh you kill a lion.', ways: [
    { say: 'Have the whole band learn it', then: 'They sing it at the fountain. An old woman asks where you got the lion.', g: { b: 2, popularity: 3 } },
    { say: 'Put him into it', then: 'In the new eighth verse he holds the lion. He goes about for a week as if he could still feel it.', g: { b: 4 } } ] },
  { id: 'd_away', who: 'comes', ages: [12, 15], text: 'They are moving, out past the gate, to an uncle with pigs. He has known for a week. He tells you while he is looking at something else.', ways: [
    { say: 'Carry the bed with them', then: 'It is nine miles with the bed. You walk back in the dark. He is at your door on the next market day, and every one after that.', g: { b: 4, health: 2 } },
    { say: 'Ask the uncle if he can stay', p: ['oratory', 7], then: 'You say that he eats very little. {pal} looks at his feet. The uncle says, "One winter, then."', g: { b: 4, up: 'oratory' }, bad: 'The uncle says that the pigs need him. {pal} says it is all right. It is not.', bg: { b: 3, stress: 4 } } ] },
  { id: 'd_work', who: 'comes', ages: [13, 15], text: 'He has work. Real work, at the docks, from before light. He fell asleep standing up today, in the middle of a fight, and {foe}\'s boys went round him.', ways: [
    { say: 'Carry half of it for him', then: 'You do his mornings for a month. You had no idea that a sack could be that heavy, or a man that poor.', g: { b: 4, up: 'martial', money: 6 } },
    { say: 'Find him something better', p: ['intrigue', 7], then: 'There is a clerk who owes {hospes} a favour. {pal} counts sacks now. He counts them very well.', g: { b: 4, influence: 2 }, bad: 'There is nothing better. You had thought that there always was.', bg: { b: 2, stress: 3 } } ] },
];

const PUER: Dies[] = [
  { id: 'n_litter', who: 'puer', ages: [7, 10], text: 'His litter has stopped in your street because of a pig. He has put his head out. He has a gold thing round his neck and nobody to play with.', ways: [
    { say: 'Show him the pig', then: 'He rides it for the length of a house. He says that it is the best thing he has ever done. You believe him.', g: { b: 2, stress: -3 } },
    { say: 'Put the pig in the litter', p: 0.6, then: 'The pig likes it. He laughs until the bearers have to put the whole thing down.', g: { b: 3, popularity: 2, stress: -5 }, bad: 'The pig does not like it. Nor does the man with the stick.', bg: { b: 1, health: -2 } } ] },
  { id: 'n_ball', who: 'puer', ages: [7, 10], text: 'He has a real leather ball, and a slave to fetch it. He asks, as if he were not asking, how many it takes.', ways: [
    { say: 'Tell the slave to play too', then: 'The slave is brilliant. Nobody had known, and least of all his master.', g: { b: 2, popularity: 1 } },
    { say: 'Show him how you cheat', then: 'He is shocked. Then he is better at it than you are.', g: { b: 2, stress: -4 } } ] },
  { id: 'n_stairs', who: 'puer', ages: [7, 11], home: 'stair', text: 'He wants to see where you live. He has never been up a stair with other people on it. "All of you," he says, "in there?"', ways: [
    { say: 'Show him the whole house', then: 'The man who coughs, the twins, the woman with the parrot. He says that his own house is very quiet.', g: { b: 3 } },
    { say: 'Say that there is fever', then: 'He goes. You find that you are angry, and that it is not with him.', g: { b: -1, stress: 3 } } ] },
  { id: 'n_hall', who: 'puer', ages: [7, 11], home: 'hall', text: 'You have both been told to be polite, and left with a bowl of nuts. He has eaten none, and you have eaten none. It has been a long time.', ways: [
    { say: 'Throw one at him', then: 'By the time they come back the masks have nuts in them, and you have sworn to be brothers.', g: { b: 3, stress: -5 } },
    { say: 'Ask what he hates most', then: '"This," he says. You have that in common, and it turns out to be a great deal.', g: { b: 2 } } ] },
  { id: 'n_sword', who: 'puer', ages: [8, 12], text: 'He has taken his grandfather\'s sword off the wall to show you. It is much heavier than either of you had thought. It has gone into the table.', ways: [
    { say: 'Say that you did it', then: 'You are not asked to that house for a month. He sends you something every day of it, by the cook.', g: { b: 4, stress: 2 } },
    { say: 'Put a cloth over the table', p: 0.55, then: 'It is there to this day. Nobody has ever asked about the cloth.', g: { b: 2, stress: -4 }, bad: 'The grandfather puts his cup on it. The cup goes in, too.', bg: { b: 2 } } ] },
  { id: 'n_boast', who: 'puer', ages: [9, 13], text: 'His father has been praised in the Senate. His uncle has been praised in the Senate. It is a hot day, and he has an aunt as well.', ways: [
    { say: 'Hear about the aunt', then: 'The aunt once threw a shoe at a consul. You are glad that you waited.', g: { b: 2, influence: 1 } },
    { say: 'Ask what he has done', then: 'He stops. He thinks. "Nothing yet," he says. You like him much better after that, and so does he.', g: { b: 2, stress: -2 } } ] },
  { id: 'n_lost', who: 'puer', ages: [9, 13], text: 'He is at the wrong end of the quarter, in a white tunic, and {foe}\'s boys have begun to walk in the same direction.', ways: [
    { say: 'Walk him home by the roofs', then: 'He tears the tunic in four places. He has never been so happy.', g: { b: 3, stress: -3 } },
    { say: 'Stand in the way', p: ['martial', 6], then: 'You hold the mouth of the lane for as long as it takes. He tells it at his father\'s table, and it gets better.', g: { b: 3, influence: 2 }, bad: 'You both get it. He shows off the bruise to senators.', bg: { b: 3, health: -3 } },
    { say: 'Sell him to {foe}', then: 'They only wanted the shoes. You get one.', g: { b: -4, money: 6, o: { hostis: 1 } } } ] },
  { id: 'n_money', who: 'puer', ages: [10, 14], text: 'He needs money. He cannot say what for, and he cannot ask at home. He has turned a very dark red.', ways: [
    { say: 'Lend it, and do not ask', then: 'He brings it back, to the coin, on the day. He tells you then. It was for his nurse.', g: { b: 4, money: -5 } },
    { say: 'Ask him what for', then: 'He tells you, and wishes that he had not. But he has your money, and you have his secret.', g: { b: 1, money: -5, up: 'intrigue' } },
    { say: 'You have none either', then: 'It is true. He looks at your shoes, and then goes redder.', g: { b: 0 } } ] },
  { id: 'n_poem', who: 'puer', ages: [11, 15], text: 'He has written a poem about a shepherd, and he has given it to you to read. He is standing there while you read it. He is watching your mouth.', ways: [
    { say: 'Say that it is good', then: 'It is not, and he knows. But he knows now that you will lie for him.', g: { b: 1, stress: 1 } },
    { say: 'Say which line is good', then: 'There is one. He throws away the rest, and begins again from there.', g: { b: 3, up: 'learning' } } ] },
  { id: 'n_horse', who: 'puer', ages: [11, 15], text: 'His father has given him a horse, and it has thrown him every day for a week. He asks whether you would just walk it round. He says it lightly.', ways: [
    { say: 'Get on', p: ['martial', 7], then: 'It tries everything that it knows. Then it sighs, and walks. You make him get on while it is still thinking.', g: { b: 3, up: 'martial' }, bad: 'You go off over its ears. He feels very much better.', bg: { b: 3, health: -4 } },
    { say: 'Talk to it first', then: 'You tell it about your day. It puts its nose down your neck. He had not known that one could.', g: { b: 2, stress: -4 } } ] },
  { id: 'n_hide', who: 'puer', ages: [12, 15], text: 'There has been a quarrel at his house, the kind with friends of the other side waiting outside. He is at your door with a cloak over his head.', ways: [
    { say: 'Put him under your bed', then: 'Three days. He learns to eat lentils. Somebody from his house comes to thank you, and looks round the room, and remembers it.', g: { b: 5, influence: 4 } },
    { say: 'Send him to {copa}', then: 'He washes pots for three days and nobody looks at him twice. He says it was the only holiday he ever had.', g: { b: 3, o: { copa: 1 } } },
    { say: 'You can\'t. They will come here', then: 'He says that he understands. He does, too. That is what is wrong with it.', g: { b: -4, stress: 4 } } ] },
  { id: 'n_swear', who: 'puer', ages: [13, 15], text: '"When we are men," he says, "and you want something, and I can give it." He has taken out a knife, for the thumb. He has gone a little green.', ways: [
    { say: 'Give him your hand', then: 'It bleeds more than it does in stories. You have the mark still, when you are men, and so has he.', g: { b: 4, influence: 3, health: -1 } },
    { say: 'Your word is enough', then: 'He puts the knife away very fast. "Yes," he says. "That\'s better. That\'s what they\'d say."', g: { b: 3, dignitas: 1 } } ] },
];

const VIA: Dies[] = [
  { id: 'v_eleph', who: 'via', at: 'circus', ages: [7, 15], text: 'Elephants, going to the Circus by night so as not to frighten the horses. The ground tells you before you see them.', ways: [
    { say: 'Touch one', p: 0.75, then: 'It is like a warm wall. It feels you all over with its nose, and finds the nut that you had forgotten.', g: { stress: -8, popularity: 1 }, bad: 'It picks you up. It puts you on a roof. Its keeper has no Latin.', bg: { stress: -5, health: -1 } },
    { say: 'Wake the whole street', then: 'They stand there in their blankets with their mouths open. They never forget who woke them.', g: { popularity: 3, stress: -4 } } ] },
  { id: 'v_flood', who: 'via', at: 'bridge', ages: [8, 15], in: [0, 2], text: 'The river is up, and it is in the low streets. There is a cradle going by, and a table with a hen on it.', ways: [
    { say: 'Go in after the cradle', p: ['martial', 6], then: 'There is nothing in it but a cat. It does not matter. They have seen you go in.', g: { popularity: 4, health: -2 }, bad: 'You have to be got out yourself. It had a cat in it, and the cat got out without help.', bg: { health: -6, popularity: 2 } },
    { say: 'Carry people\'s things upstairs', then: 'You have been in every room in the street by night. You know who owns what now, and who owns nothing.', g: { popularity: 2, up: 'stewardship' } },
    { say: 'Get the hen', then: 'It lays on the way home.', g: { health: 2, stress: -4 } } ] },
  { id: 'v_snow', who: 'via', at: 'steps', ages: [7, 13], in: [2], text: 'Snow. It has never done this before. It is on everything, and it is quiet, and nobody has walked on it yet.', ways: [
    { say: 'Build a fort with both bands', then: 'For one day there is one band. In the afternoon a consular walks by, and gets one behind the ear, and throws it back.', g: { stress: -9, popularity: 2, o: { hostis: 1 } } },
    { say: 'Sell it', p: 0.6, then: 'To the wine shop, by the bucket, for the cups. It is the easiest money that you will ever make.', g: { money: 16 }, bad: 'You had thought that it would keep.', bg: { stress: -3 } } ] },
  { id: 'v_actor', who: 'via', at: 'shop', ages: [7, 13], text: 'Actors have put up a stage at the corner, and the one who plays the slave has lost his voice. They are looking over the crowd for somebody small and loud.', ways: [
    { say: 'Put your hand up', p: ['oratory', 6], then: 'You are beaten three times with a bladder on a stick, and you get the last laugh. They ask whether your people would sell you.', g: { popularity: 4, up: 'oratory' }, bad: 'You have one line. You say the other man\'s.', bg: { popularity: 1, stress: 2 } },
    { say: 'Push {pal} forward', then: 'He is so bad that it is wonderful. He is known for it as far as the bridge.', g: { o: { comes: 2 }, stress: -5 } } ] },
  { id: 'v_purse', who: 'via', at: 'lane', ages: [7, 14], text: 'There is a purse in the gutter, and it is heavy. Nobody is looking for it. There is a seal on the string, with a little ship.', ways: [
    { say: 'Keep it', then: 'You are rich until the new moon. You see that ship again, on a door, with a wreath on it. You cross the road.', g: { money: 45, stress: 6 } },
    { say: 'Find the ship', p: 0.7, then: 'It is over a door by the docks. He counts it in front of you, and gives you a tenth, and asks your name, and writes it down.', g: { money: 6, influence: 3, dignitas: 1 }, bad: 'You ask in nine places. In the tenth a man says that it is his, and it was not.', bg: { stress: 3, popularity: 1 } } ] },
  { id: 'v_dog', who: 'via', at: 'stair', ages: [7, 12], text: 'A dog has followed you home. You have told it to go. It has sat down to think about that.', ways: [
    { say: 'Keep it', then: 'It belongs to the whole band, and sleeps with whoever had meat. It barks at {foe}, and nobody taught it to.', g: { stress: -6, x: 'luck' } },
    { say: 'Give it to {miles}', then: '"What would I do with a dog?" he says. It is on his bench the next morning, on the side where the arm was.', g: { o: { miles: 3 } } } ] },
  { id: 'v_proc', who: 'via', at: 'steps', old: 1, ages: [7, 12], text: 'A procession, and the ox with the gilded horns has lain down in the road. The priest is talking to it. The ox has heard it all before.', ways: [
    { say: 'Scratch it behind the horns', then: 'It gets up for you, and goes on, chewing. The priest calls it a sign. He asks whose boy you are.', g: { popularity: 2, dignitas: 1 } },
    { say: 'Take a flake of the gold', p: 0.5, then: 'It is real. It sticks to your thumb for a week.', g: { money: 9, stress: -2 }, bad: 'The ox sees you. So do four hundred people.', bg: { popularity: -3 } } ] },
  { id: 'v_slave', who: 'via', at: 'yard', ages: [9, 15], text: 'There is somebody behind the jars in the yard. He has no shoes, and he has a finger on his lips. There are men coming down the street with a rope.', ways: [
    { say: 'Say that he went over the wall', p: ['intrigue', 6], then: 'They go over the wall. He is gone by morning, and so is your bread. He has left you a pin, which was all he had.', g: { stress: 3, up: 'intrigue' }, bad: 'They look at you, and then at the jars. You hear it from the end of the street, and you will go on hearing it.', bg: { stress: 8 } },
    { say: 'Say nothing at all', then: 'They find him, or they do not. You have gone in, and shut the door, and you never ask.', g: { stress: 6 } },
    { say: 'Point', then: 'They give you a coin for it. You do not spend it.', g: { money: 5, stress: 9, popularity: -1 } } ] },
  { id: 'v_judge', who: 'via', at: 'forum', ages: [10, 15], text: 'You have got to the front of the crowd at a trial. The advocate has dried up. He is looking round for a word, and you know the word.', ways: [
    { say: 'Whisper it', then: 'He has it out of the air and never looks down. Afterwards a slave brings you a fig, and his name.', g: { influence: 3, up: 'oratory' } },
    { say: 'Shout it', p: 0.5, then: 'The whole court laughs, and the jury with it. He wins. You are carried out, but kindly.', g: { popularity: 4 }, bad: 'It was the wrong word.', bg: { popularity: -2, stress: 3 } } ] },
  { id: 'v_triumph', who: 'via', at: 'forum', ages: [8, 15], text: 'Everybody says that a great man is passing. You are behind a very wide woman, and you can see one horse\'s ear.', ways: [
    { say: 'Up the statue', p: 0.7, then: 'From the shoulder of a dead consul you see it all. He looks up, and looks you in the eye, and his lips move. You will always wonder.', g: { stress: -4, dignitas: 1 }, bad: 'The arm comes off. It was a good arm. You put it back as well as you can.', bg: { stress: 4, popularity: 1 } },
    { say: 'Sell your place to somebody smaller', then: 'You get two nuts for the ear. You tell it afterwards as if you had seen the lot.', g: { stress: -2, up: 'oratory' } } ] },
  { id: 'v_well', who: 'via', at: 'fountain', ages: [7, 11], text: 'The fountain has stopped. The grown men stand round it and blame each other. There is a hole at the back about the size of you.', ways: [
    { say: 'Go in', p: 0.7, then: 'It is a dead pigeon, and after it comes the whole aqueduct. You are spat out into the street, and carried shoulder high.', g: { popularity: 5, health: -1 }, bad: 'You are in there for some time. They get you out with goose fat.', bg: { health: -3, popularity: 2 } },
    { say: 'Charge them for water from the next one', then: 'A nut a bucket, and the band carries. You have four hundred nuts, and no idea what to do with them.', g: { up: 'stewardship', popularity: -1, o: { comes: 1 } } } ] },
  { id: 'v_ghost', who: 'via', at: 'store', ages: [8, 13], in: [2], text: 'There is a light in the empty house. It goes from window to window. {pal} says that it is the man who died there. He says it from behind you.', ways: [
    { say: 'Go and see', p: 0.6, then: 'It is the landlord, in his night things, looking for money that his father hid. He gives you some to forget it.', g: { money: 14, popularity: 2, up: 'intrigue' }, bad: 'You get as far as the stairs. Something says your name. You find out later that it was {pal}.', bg: { stress: 6 } },
    { say: 'Charge the others to look', then: 'One nut from the road, and two from the gate. Nobody pays for the gate.', g: { stress: -5, popularity: 1 } } ] },
  { id: 'v_bees', who: 'via', at: 'fig', ages: [7, 12], in: [1], text: 'Bees have settled on the statue at the crossing. It has a beard now, and the beard hums.', ways: [
    { say: 'Smoke them into a basket', p: 0.55, then: 'You had it from a man from the hills. There is honey by autumn. The whole stair gets some.', g: { health: 3, popularity: 2 }, bad: 'You look like somebody else for a week. The somebody else is very ugly.', bg: { health: -4, popularity: 1 } },
    { say: 'Wait for {foe} to lean on it', then: 'It is a long wait. It is worth every moment.', g: { stress: -7, o: { hostis: -1 } } } ] },
  { id: 'v_wall', who: 'via', at: 'lane', ages: [9, 15], text: 'Somebody has written on the wall that the magistrate takes bribes. It is well put. The magistrate is standing in front of it, asking who can read.', ways: [
    { say: 'Read it out', then: 'You do it in a clear voice, for those at the back. He thanks you. He does not know what else to do.', g: { popularity: 4, stress: 1 } },
    { say: 'Read him something else', p: ['intrigue', 6], then: '"It says, \'Good oysters at the Camel\'," you tell him. He looks at you for a long time. Then he goes and has oysters.', g: { up: 'intrigue', influence: 2 }, bad: 'He can read. He wanted to see who would lie.', bg: { stress: 4, influence: -1 } } ] },
  { id: 'v_race', who: 'via', at: 'circus', ages: [10, 15], text: 'A charioteer is throwing up behind the Circus. He drives in an hour. He says that if anybody asks, he is praying.', ways: [
    { say: 'Hold his head, and say so', then: 'You say it to three men with betting tablets. He wins by a neck, and throws you his whip.', g: { popularity: 2, stress: -3, x: 'luck' } },
    { say: 'Tell the men with the tablets', then: 'They pay you for it. He wins anyway. They want it back.', g: { money: 10, stress: 4 } } ] },
  { id: 'v_child', who: 'via', at: 'cook', ages: [9, 15], text: 'There is a very small girl in the middle of the road, by herself, and quite calm. She holds up her hand to you, as you would to a friend.', ways: [
    { say: 'Ask in every street till you find them', then: 'It is dark when you do. They had thought that she was dead. They cannot speak. They hold on to your tunic.', g: { popularity: 4, stress: -3 } },
    { say: 'Put her on the fountain and shout', p: 0.7, then: 'You sell her like a melon. "Who has lost one? Two teeth, hardly used!" Her mother comes out laughing and crying.', g: { popularity: 3, up: 'oratory' }, bad: 'Four different families want her. It takes {copa} to sort it out.', bg: { popularity: 2, o: { copa: 1 } } } ] },
  { id: 'v_poor', who: 'via', at: 'store', ages: [10, 15], in: [2], text: 'They are giving out corn at the old storehouse, and it is going to run out before the line does. People have begun to see it.', ways: [
    { say: 'Get the old ones to the front', p: ['oratory', 6], then: 'You shame the strong ones into it, one by one, by name. It is a strange feeling, and you like it.', g: { popularity: 5, up: 'oratory' }, bad: 'Somebody asks who you think you are. It is a fair question.', bg: { popularity: 1, health: -2 } },
    { say: 'Take yours and go', then: 'You have a sack on your shoulder, and eyes on your back all the way home.', g: { health: 2, popularity: -2 } } ] },
  { id: 'v_star', who: 'via', at: 'hill', ages: [7, 15], text: 'The moon is going out. There is a bite in it, and the bite is growing. People are beating pans.', ways: [
    { say: 'Beat a pan', then: 'You beat it until your arm drops off, and the moon comes back. You are fairly sure that it was you.', g: { stress: -4, popularity: 1 } },
    { say: 'Ask {magister} what it is', then: 'He shows you on the wall, with a lamp and two onions. You are the only ones in the street who are not afraid, and you look up at it together.', g: { o: { magister: 2 }, up: 'learning' } } ] },
  { id: 'v_wash', who: 'via', at: 'lane', ages: [7, 10], text: 'A great man\'s toga is drying on a line above the lane. It is enormous. It is so white that it hums.', ways: [
    { say: 'Try it on, all of you at once', p: 0.6, then: 'You go down the street as one very wide senator, and two people ask you for a job.', g: { stress: -8, popularity: 3 }, bad: 'You go down the street as one very wide senator, and meet him.', bg: { stress: -2, popularity: 1, health: -1 } },
    { say: 'Walk under it, slowly', then: 'The light comes through it. You think: one of these. You do not tell anybody that.', g: { dignitas: 1 } } ] },
  { id: 'v_press', who: 'via', at: 'bricks', ages: [11, 15], text: 'The wall of the new block has a crack in it that you could put your hand into. The builder is filling it with straw. He has seen you see.', ways: [
    { say: 'Tell the people who live there', p: ['oratory', 6], then: 'They are out of it by evening with their beds on their backs. It comes down in the spring, at night, and there is nobody in it.', g: { popularity: 6, stress: -2 }, bad: 'They say that the rent is low. You go past it on the other side from then on, and count the lights.', bg: { stress: 6, popularity: 1 } },
    { say: 'Take the builder\'s coin', then: 'He gives it to you without being asked. It is a good deal of money, for straw.', g: { money: 40, stress: 8 } } ] },
  { id: 'v_wrest', who: 'via', at: 'campus', ages: [12, 15], text: 'There is a ring of soldiers on the Campus, and a man in the middle of it who will wrestle anybody. Nobody is anybody, at the moment.', ways: [
    { say: 'Step in', p: ['martial', 8], then: 'You last until they have counted thirty. Nobody else had got past nine. He asks how old you are, and has to sit down.', g: { popularity: 4, up: 'martial' }, bad: 'You are on your back, and there is a great deal of sky. They cheer all the same.', bg: { health: -3, popularity: 2 } },
    { say: 'Hold the money', then: 'Everyone trusts a boy. You take a copper out of every bet, and say so, and no one minds.', g: { money: 15, up: 'stewardship' } } ] },
];

export const DIES: readonly Dies[] = [...COPA, ...MILES, ...PUELLA, ...MAGISTER, ...FABER, ...HOSPES, ...MATER, ...TUTOR, ...HOSTIS, ...COMES, ...PUER, ...VIA, ...MENSES];
