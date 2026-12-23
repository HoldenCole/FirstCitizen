// The battles of the years after Cannae, one by one (R562). A tribune or legate on the staff in Italy fought the same
// battle in 214, 210, 209, 208 and 207 BC. Each year has its own field now, its own enemy and its own turn of the day.
// Livy 23.44-46 (Nola, 215), 24.14-16 (Beneventum, 214: the slaves who were promised freedom for a head), 24.46-47 (Arpi
// by night in the rain, 213), 25.21 (Herdonea, 212), 26.5-6 (the lines of Capua, 211), 27.2 (Numistro, 210), 27.12-14
// (Canusium, three days, 209), 27.26-27 (the hill near Venusia, 208), 27.43-49 (the Metaurus, 207).
export interface StaffDay { /** the day is this man's (his key), whoever you serve */ under?: string; title: string; text: string; turned: string; thrown: string; held: string; long: string }
/** HE is the general on whose staff you serve; MINE your command. */
export const STAFF_DAYS: Record<number, StaffDay> = {
  [-215]: {
    under: 'marcellus',
    title: 'Under the Walls of Nola',
    text: 'HE has let Hannibal come right up to Nola before he opens the gates, all three of them at once, and you go out by the middle one with MINE. It begins to rain. It rains so hard that nobody can see the end of his own spear, and both armies stand in it for an hour, like cattle, and then somebody starts.\n\nThey have spent a winter in Capua. You can smell it on them, HE says; he has been telling the men so all week. But these are the same Africans who were at Cannae, in the mail that they took off our dead, and in front of you they are not going back at all.',
    turned: 'You take them where the ground has gone soft. They cannot turn in our mail; it was made for other men. Twelve hundred Spanish and Numidian horse ride over to us that night, which has never happened before.',
    thrown: 'You go in up to the knee in mud, and then up to the thigh, and somebody in a dead legionary\'s helmet hits you from above.',
    held: 'Your men find out in the course of an hour that they can be stood in front of. It is a small thing to have found out. They talk about it for the rest of the war.',
    long: 'It is too dark to see who won. You hear the next morning that it was us.',
  },
  [-214]: {
    title: 'A Head for a Cap',
    text: 'The legions at Beneventum were bought. The state paid for them, man by man, and they were asked if they were willing; they have served two years, and they are still slaves. Last night HE told them that whoever brings him the head of an enemy tomorrow goes home a free man. MINE are full of them.\n\nIt has gone wrong in a way that nobody had thought of. They are fighting like wolves, but each of them stops to cut off his head, and then he has it in his right hand and cannot hold a sword. All along your line there are men standing quite still, holding on to what they have got. Hanno\'s horse is coming round.',
    turned: '"Drop them!" you shout. "You are free, all of you, only drop them!" You have no right to say it. HE hears of it, and says that you had it from him. Four thousand men put on the white cap that evening, and dine at tables in the streets of Beneventum. He has it painted afterwards, and hung in the temple of Liberty.',
    thrown: 'You get as far as the first of them, and try to take it out of his hand, and he looks at you as if you had come to sell him again. Then the horse is there.',
    held: 'You go along the line and make them put the heads behind them, in a row, each with its own man\'s mark. Then they fight. In the evening they go and find them.',
    long: 'A good many who had their heads by noon are dead by the evening, still holding them.',
  },
  [-213]: {
    title: 'Arpi, in the Rain',
    text: 'The fourth watch, and rain, which is what HE was waiting for. The sentries of Arpi have gone in under the towers. Six hundred men with ladders have gone over the wall where it is lowest and farthest from any house, and broken a gate from the inside, and you go in through it with MINE.\n\nIt is a narrow street, and black. There are three thousand townsmen in front of you, whom Hannibal has put there because he does not trust them, and five thousand of his own behind them, for the same reason. Tiles are coming off the roofs. Somebody ahead is calling out in Latin.',
    turned: 'You call back. It turns out to be the chief magistrate of the town. What have they to do with Carthage, you ask him, or Carthage with them? He takes a long time to think about it, in the rain. Then they all turn round, and face the other way.',
    thrown: 'It is a chamber-pot, in fact, from a third floor. The surgeon tells you that it is the commonest wound of the night.',
    held: 'You hold the gate, and the street behind it, till it gets light enough for both sides to see how few of them wanted this.',
    long: 'You stand in a doorway for four hours with the water running down your neck. There was a cat in it.',
  },
  [-212]: {
    title: 'The Field at Herdonea',
    text: 'HE has not wanted this battle, and the men have. They have been taking small towns all summer, and they have loot in their packs, and when the word went round that Hannibal was here they pulled up the standards by themselves. They formed the line without being told where. It is much too long. You have MINE, or as many of them as could be found.\n\nThere are three thousand light troops lying in the farms and the brambles on either side; you know that now, because they have just stood up. Behind you there is a road, and Hannibal\'s brother has every mile of it.',
    turned: 'You get them into a square, by hitting them, and take it back up the road one step at a time. It is not a victory. But men come to it across the fields from both sides, and by dark there are two thousand of them inside it who would otherwise be dead.',
    thrown: 'The line goes in the first minute, from the left, like a curtain. You are carried off by people who are running.',
    held: 'You keep one end of it standing until the horse have gone past. It is what there is to be proud of, that day.',
    long: 'Hardly two thousand get away. You are one, and nobody in the camp at Venusia looks at anybody else.',
  },
  [-211]: {
    title: 'Elephants on the Rampart',
    text: 'There are two walls round Capua, both ours, with the army between them. One looks in, and one looks out. This morning everybody in the city has got up on the roofs and is beating on pots, and the garrison has come out of the gates in front of you, and at the same moment Hannibal has come, behind. HE takes the inner wall. You have MINE, on the outer one.\n\nA cohort of Spaniards has got over it, with three elephants. One of them is dead already, in the ditch, and the rest are using it as a bridge.',
    turned: 'A centurion, Quintus Navius, takes the standard from its bearer and says that he will throw it at them if nobody is coming. He is a very big man. You go with him. Someone sets light to the next elephant, and it goes home the way it came. Hannibal looks at it for a while from the hill. In five days he will be outside Rome, and it will not help him.',
    thrown: 'The dead elephant moves. It is only the weight of the men on it, but you had not expected it, and you are under it.',
    held: 'You close the gap with carts, and then with the dead, and then with a shield-wall. All day they beat the pots. By evening they have stopped.',
    long: 'You do not see Hannibal. Everybody asks you afterwards if you saw him.',
  },
  [-210]: {
    under: 'marcellus',
    title: 'All Day at Numistro',
    text: 'HE has come looking for Hannibal, which is not a thing that people do. He has camped on the flat, in plain sight of him, and led the army out first. They have been at it since nine in the morning, one legion against the Spaniards and the slingers, then the next legion against the Africans, and it is getting dark, and nobody has moved more than the length of a street.\n\nNow the elephants are coming up, and it is MINE they are coming at, with the sun behind them, very low, so that they have no colour at all.',
    turned: 'You tell the men to throw at the one in front, all of them, at the one, and it stops, and those behind walk into it. By then you cannot see your own hand. HE goes back in the morning to finish it. There is nobody there. Hannibal has gone in the night. "He has gone," the men say to each other, trying it out.',
    thrown: 'It picks up the man next to you quite carefully. That is what you see when you close your eyes, afterwards.',
    held: 'They are still there when it is too dark to go on, and so are you. The two armies walk off, talking.',
    long: 'Both sides say that they would have won if there had been another hour in it.',
  },
  [-209]: {
    under: 'marcellus',
    title: 'The Third Day at Canusium',
    text: 'Yesterday they ran. Last night HE had them out, all of them, and spoke to them until some of them were crying. He said that he saw Roman bodies in front of him and Roman arms, and not one Roman. Those who had lost their standards have barley today instead of wheat, and stand outside the rampart without belts. MINE were among them. You are to have them in the front.\n\nIt is the third day running. Hannibal, who has slept no more than you, is heard to say that this man cannot bear either good luck or bad. Then he sends in the elephants, and they are coming straight at the men who ate barley.',
    turned: 'A tribune called Decimius Flavus takes a standard and shouts for its company to come after it, and yours go too. Every one that has a spear in it turns, and does more harm going back than it did coming. They bring you a loaf that evening, the whole cohort, wheat. They have written on it.',
    thrown: 'They do not run today. They stay with you, where you are lying, until there are not many of them.',
    held: 'Nobody goes back a yard. "Is that better?" one of them says to you, over his shoulder, in the middle of it.',
    long: 'It is won somewhere, by somebody. There are so many wounded that HE cannot follow, and Hannibal goes off south in the dark.',
  },
  [-208]: {
    under: 'marcellus',
    title: 'The Hill With the Trees on It',
    text: 'There is a hill between the two camps, with trees on it, and nobody holds it. HE wants to look at it himself. He takes two hundred and twenty horsemen, most of them Etruscans, and both the consuls\' staffs, and the liver this morning had no head to it, and he goes anyway. He is over sixty. You are to bring MINE up after him.\n\nThe Numidians have been in the trees since yesterday. They had a man at the top, lying down, to give the word. When you come round the bend they are on the road above him and below him, and the Etruscans have gone.',
    turned: 'You cannot get him back as he went up. You get him back. HE is quite angry about it. "I had very nearly seen what I wanted to see," he says, and then he sits down on the ground. He says that he will come back and look again.',
    thrown: 'A spear goes in at the side, over the hip. It is a long way down that hill, and you have to do it on your own legs.',
    held: 'You hold the bend in the road until those who can still ride have come through it. You count them. It does not take long.',
    long: 'By the time that you have your men up the hill, it belongs to nobody again. There are the trees.',
  },
  [-207]: {
    title: 'The Metaurus',
    text: 'It is a secret, and seven thousand men are keeping it. They have come the whole length of Italy in seven days, from the camp in front of Hannibal, and the farm women stood along the road with bread, and he does not know that they have gone. They were put into our tents after dark, two men in each bed. But this morning two trumpets sounded in the camp and not one. Hasdrubal can count. He has been trying to get back over the river all night, and has not found the ford.\n\nHE gives you MINE, across from the Gauls, who are on a hill, and cannot get at you, or you at them. On the left it is very bad. You can hear it. The man who commands on the right has been staring at the same hill, and now he throws down his stick and says, "What did we march all that way for?"',
    turned: 'You go round. Behind the whole army, along the back of the line, at a run, with him, and in at the far end where nobody could possibly be. Hasdrubal sees it, and understands it. He spurs his horse into the middle of a cohort, and dies there as Hamilcar\'s son and Hannibal\'s brother should. They throw his head in front of Hannibal\'s outposts, six days later. He says that he sees there the fortune of Carthage.',
    thrown: 'You go up the hill at the Gauls instead. It is just as steep as it looked. Most of them, when somebody does get up there later, are found asleep.',
    held: 'You keep the Gauls looking at you all the morning. They are drunk, and do not need much keeping. It is why there was nobody to send when the left went.',
    long: 'You see none of it. You hear a noise, on the other side of a hill, that is the end of the war.',
  },
};
