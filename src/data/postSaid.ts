// What comes of each answer to a trouble at a post (engine/imperial.ts SITUATIONS), in the words of that trouble:
// 'kind/situation' and its three answers. An answer that is a test has two: how it reads when it goes well, and badly.
export const POST_SAID: Record<string, (string | [string, string])[]> = {
  // ————— accounts and estates —————
  'fiscal/contractor': [
    'It goes to a small dry man, who has done the sum properly. He thanks you, and is plainly wondering what you are going to ask him for',
    'He puts it on the table and talks about something else. You will never look at that piece of work without knowing which tenth of it was yours',
    'It is written on a board and put up at your office. His friends come to see you, one after the other, and each of them says that he is not his friend',
  ],
  'fiscal/predecessor': [
    'Your clerks copy out the pages with the holes in them, and the copy goes to Rome under your seal. The answer thanks you, and is short',
    'Next year\'s receipts are written a little smaller than they were, and the hole closes. Your chief clerk rules the line under it himself, without being asked',
    ['He writes back that he is amazed, and a month later a box comes by a private carrier. The sum in it is right to the last coin', 'He answers with four pages on friendship. He keeps your letter, and says that he has kept it'],
  ],
  'fiscal/arrears': [
    'It is brought in by the councillors themselves, in small coin, some of it with earth on it. It takes your clerks two days to count, and it is all there',
    'They kiss your hand, which you had not expected, and go home to tell the others. That evening you begin the letter that explains it, and tear it up, and begin again',
    'Five lines are drawn in the ledger, one for each year. They pay the first with borrowed money, and thank you for it',
  ],
  'fiscal/freedman': [
    'The report fills both sides of the sheet. He hears of it before it has reached Rome, and sends you a basket of his master\'s peaches, with no letter',
    'He counts it out himself, quickly, like a man who has done it often. "You will find," he says, "that there was nothing to see"',
    'You tell him that you have seen a well-run estate. He bows, and asks how your family\'s name is spelled, so as to be sure to say it correctly',
  ],
  'fiscal/oxen': [
    'The oxen are led back through the gate with the headman walking in front of them. The collectors pay their fine, and write down the name of the village',
    'He hears it to the end, thanks you, and sets out on the three days home. The oxen fetch a poor price, since everyone at the sale knows whose they are',
    'You count it out on your own table, and your clerk writes the village down as paid. The headman asks him to read the line aloud, twice',
  ],
  'fiscal/tenants': [
    'It is cut on a stone and set up where the lessee has to pass it on his way to the threshing floor. Two days. On the third the tenants stay at home and he has to look at that too',
    'You write that the custom of the estate is to be kept. The tenants who bring you the petition are the same ones who carry your answer back, and they do not read it in front of you',
    'You write to them that the matter is in higher hands. For some months nothing comes from the higher hands, and the six days are worked as before',
  ],
  'fiscal/silver': [
    'The first two know nothing. The third has a brother-in-law with a new roof, and the rest of it is under the tiles',
    'You make it up from your own strongbox by lamplight, and the seals go on. In the morning the cart weighs exactly what the paper says',
    'You write a good account of the bandits, with their number and the colour of their horses. The escort, when they hear it, look at you with new respect',
  ],
  'fiscal/landowner': [
    'Your men drive off a dozen of his cattle and sell them at the roadside, and the masons are paid by the evening. He tells the story in the Senate all that winter, and the cattle become fifty',
    'The masons are paid. He sends you a boar from the villa, with his compliments, and the neighbours along the road, who have heard, begin to be late with their own shares',
    ['You read out what the road has cost, and then what he spent on his fishponds, and you stop there. Somebody at the back begins to laugh. He pays before the month is out', 'He listens with his head on one side, and then thanks you for your interest in his ditches. It is the ditches that the House remembers'],
  ],
  'fiscal/councillors': [
    'Four of the six are brought in, one of them in his uniform. They stand in the forum under the board with their names on it, and the crowd looks at the board and not at them',
    'The six lines are struck out. The rest of the council counts how many are left, and each of them does a small sum, and they thank you all the same',
    ['You have asked in the right shops. Six men are told of the honour on the same morning, before they can warn each other, and one of them sits down', 'Word has gone round before you. When you call, one is ill, one is ruined, and the richest of them has given everything to his wife'],
  ],
  'fiscal/villa_tax': [
    'The peacocks are excellent, and the surveyors come with their rods while you are still at the table with his bread and honey. It is not forty acres, and it is not pasture',
    'You walk the colonnade with him after dinner and look out over the vines. "Rough," you say. "Very rough," says your host',
    ['He writes back by the same slave: a clerk\'s mistake, as you say, and one that has distressed him. The new figure has a colonnade in it', 'He writes that he keeps no clerk, and will be sure to tell the other senators what you think of him'],
  ],
  'fiscal/bridge': [
    'It comes down in a week and goes up in a summer. The contractor stands on the bank every day in the same hat, watching his money go into the river',
    ['You go down in a boat with a lamp and put your arm into the footing up to the shoulder. There is gravel where there should be stone, and he sees your face as you come up', 'You go down in a boat, come up wet, and can say only that it is dark down there. The contractor lends you his cloak'],
    'Six beams are wedged under it, and carts go over one at a time. The ferryman, who lost his living when it was built, has his boat tarred again',
  ],
  'fiscal/milestones': [
    'They go up mile after mile with his name a foot high. Your own is underneath, at about the height that a dog can reach',
    'The towns pay, slowly, and the stones go up. One of the masons asks whether there is not another name to put, and you say that there is not',
    'His name goes on top, and yours beneath it. You ride out alone to look at the first, and find that the letters of yours are nearly as large as his',
  ],
  // ————— camps and fleet —————
  'military/pay': [
    'It is given out at a table in the open, name by name, and every man makes his mark. By noon they are drilling, not well, but all together',
    ['You walk down the front rank and stop before the biggest of them, and wait. It is quite a long time. Then somebody behind him picks up his gear', 'You tell them to fall in. Nobody moves, and nobody says anything either, and after a time it is you who has to go'],
    'The letter goes. The men sit about in the sun all day with their gear beside them, and are very polite to you when you pass',
  ],
  'military/quartermaster': [
    'He is a big man, and he counts the strokes aloud himself, out of old habit. The boots begin to come back the next morning, a few pairs at a time, left at the gate at night',
    'A thousand pairs of boots make a great heap. A man who has been in rags on his feet since the autumn sits down in the mud to put his on, and will not be hurried',
    'It is brought to you in a boot, which is his idea of a joke. That night you hear a man coughing on the wall, and then another',
  ],
  'military/raid': [
    ['You come up with them on the second evening, at their cooking fires, with the cattle they have taken standing round them. Few of them get to their horses', 'You follow the tracks into broken ground, and the tracks have been left for you. You bring back most of the men who went, some of them across saddles'],
    'The new wall stands on the burned one, and for weeks everything in it smells of smoke. The men sleep in their boots, half of them at a time',
    'The answer comes after twelve days. It tells you to use your judgement. By then there is nothing on the other side to use it on',
  ],
  'military/king': [
    'He turns every piece over to look at the maker\'s mark. Then he gives you his own belt, which is worth more than all of it, and watches to see whether you know that',
    'The boy is about ten. He does not cry until the horses are out of sight, and then he asks the interpreter whether Romans eat together or each man by himself',
    'He hears it without a word, turns his horse, and rides the length of the camp very slowly, looking at the height of the wall',
  ],
  'military/centurion': [
    'The whole cohort is drawn up to hear it. The dead man\'s tentmates give evidence, and one of them has brought the shield. It is not very dirty',
    'You tell them so on parade, with the man standing beside you. He salutes. It is so quiet that you can hear the standards creak',
    'He packs in an hour and is gone before the evening watch. You write to the other camp that he keeps his men\'s shields very clean',
  ],
  'military/fort': [
    'The last gate is hung on the day of the first snow. The governor comes to see it, and says that he had thought it would be larger',
    'They come with their own spades and their wives and their donkeys, and sing. Your men sit on the wall with their feet hanging and tell them how it ought to be done',
    'You write that it cannot be done. The governor answers that he had supposed that it could, since he asked for it',
  ],
  'military/pirates': [
    ['You find them at anchor behind a headland, with the grain still in the holds and the washing out. Two ships are burned, and you go home with the others on a rope', 'They let you come close in, where they know the rocks and you do not. You lose a ship\'s side and a good many oars, and they wave to you from the beach'],
    'All that summer you go up and down the same piece of sea at the pace of a loaded grain ship. Nothing whatever happens, which is what you were there for',
    'You wait, as you said you would. A third ship is taken in the meantime, and her captain asks you afterwards, quite civilly, what you were waiting for',
  ],
  'military/storm': [
    'Eleven captains tell you about the same wind. In the end one of them says that he saw the signal to put back, and thought that somebody else would obey it',
    'The women come up from the village one after the other. One of them brings back half, because she has heard since that hers is alive in Sicily',
    'It was a very great storm, you write, and as you write it becomes greater. The captains read the copy on the board and stop blaming each other',
  ],
  // ————— the city —————
  'city/fire': [
    ['You get the ropes and hooks to the right corner, and the old women out with their bedding, and at dawn the wind drops of its own accord. Everyone says that you did it', 'You shout until you have no voice, and there are three men giving orders in the same street, and one of them is you. It burns until it comes to the wall'],
    'The hooks go into a row of houses that is not burning, with the people standing in front of them. The fire comes to the gap and stops. They are still standing there in the morning',
    'You hear next day that it burned for two nights. The watch did what it could, with what it has, and its captain comes to tell you so with no eyebrows',
  ],
  'city/grain': [
    'You buy it off the threshing floors, at a price that the farmers will tell their grandchildren. The first carts come in at night, and people walk beside them with a hand on the sacks',
    'There is a soldier at the door of every bakery, and a line, and it moves. The loaf is smaller. The soldiers have been told not to eat theirs in the street',
    'The answer comes on the third day, and it is to do what is necessary. The crowd outside the warehouses has not been told what that is either',
  ],
  'city/factions': [
    'They go in at both ends of the street at once. Afterwards there is a great deal of coloured cloth lying about, and shoes, and both sides agree about you',
    ['They sit at your table with a jug between them and will not look at each other. Then it comes out that both have been cheated by the same corn-dealer, and by midnight they are friends', 'You have the two of them to your office. It takes your men some time to part them, and the inkstand is never found'],
    'The sand lies raked and empty. The horses are walked round and round it in the mornings, and people come to watch even that',
  ],
  'city/slaves': [
    'Soldiers line the street the whole way, and still it takes until the evening. You had to be there. You find that you have been counting',
    ['You tell the House that you have seen the list, and you read them some of it, only the names and the ages. When they divide, enough of them cross the floor', 'You speak well, and they listen, and an old man answers that a household which knew and said nothing is a household that did it. They vote. The people had heard that you were speaking for them'],
    'It goes up to the Palatine and comes down again the same day: the law is the law. It is your seal on it all the same, but a little lower down',
  ],
  'city/appeal': [
    'You read out the will yourself, and give the inheritance back. The appellant stands there after it is over, waiting for the part where it is taken away again',
    'You find that the lower courts were right. The appellant thanks you for your trouble, picks up a bag that has been to six courts, and asks the way to the harbour',
    'You write that it raises a question of some interest. The papers go up in a box with others that do the same, and the appellant takes a room by the month',
  ],
  'city/precedence': [
    'It takes a quarter of an hour. The coachman pays, the pork-dealer shows the court his ear, and he asks you which of the two offices gives him back the money for the paper',
    'You give way with a good grace, and the prefect answers with a better. The pork-dealer is moved to a third waiting room, with a bench in it',
    'You put the question, with the maps. The pork-dealer asks whether the answer will come before the winter, because of the pigs',
  ],
  'city/dole_wine': [
    'The towns pay in silver and keep their pigs. The guild buys nearer Rome, and complains, and it is noticed that the pigs have stopped growing thin on the way',
    'The towns pay for the pig that set out. They have begun, it is said, to weigh it before breakfast',
    'It comes in a very clean wooden box, with a ham on top for the look of it. You find that the pig is to be weighed when it leaves home',
  ],
  'city/astrologers': [
    'They are seen out of the gates with their charts on their backs, a long line of them. One of them told his wife last week that they would be, and is quite calm about it',
    ['One of them keeps a list, being a tidy man. You read it standing up, and then you sit down, and take it to the Palatine yourself', 'You ask too loudly, and in a day the stalls are gone and nobody has ever bought anything. A senator you hardly know asks you at dinner whether you believe in the stars'],
    'You walk past the stalls as if they sold onions. In the evening your own doorkeeper is found to have a chart, for the asking',
  ],
  'city/guard': [
    'He is taken at supper, and gets up at once, and asks whether he may finish the cup. In the morning the barracks are very quiet and very clean',
    'You tell it as you heard it, without adding anything. He listens to the end, and then asks how you came to hear it, and you are glad that you know',
    'He is given a cohort, and thanks you, and holds your eye a moment too long. You notice that he has stopped wondering aloud',
  ],
  'city/theft': [
    'The foreman does it with one blow, and there is a thump in the wall, and up on the hill a fountain stops. The whole street has come out to watch',
    'He signs, and asks whether it is always so simple. You now have him in the register, with the bore of his pipe, in ink',
    'You tell the inspector that he must have miscounted. "I must have," he says. He has been forty years in the service and has never miscounted yet',
  ],
  'city/burst': [
    'They work up to the chest in it by torchlight, in turns, and you stay. On the fifth morning a boy comes running from the city to say that the lion in his street has begun to spit',
    'The contractors bring their own lead and their own cook, and are done in half the time. They would like you to know that it was the hardest work they have ever been paid for',
    'It is mended when it is mended. In the meantime the water-carriers have put up their price, and women cross half the city with a jar, and ask each other your name',
  ],
  'city/drought': [
    'One after another the taps are closed in the great gardens. You are not asked to dinner on that hill for some time, and in the streets below nobody notices anything, which was the purpose',
    'There is a board on the door of every bath to say why it is shut, and by the second day something has been written on yours. Rome begins to smell of people',
    'Everybody has a little less, and complains a little. It is so fair that no one can find whom to be angry with',
  ],
  'city/weights': [
    'The scales are brought into court and tried before everyone, with a loaf on them. The masters of the guild look at the needle, and so does the crowd, and it hardly needs a speech',
    'The old inspectors go, and the new ones come with new scales. The loaves of Ostia put on weight in a night, and nobody can say how',
    'It comes every month, in a flour bag. You have bread from the city for your own table',
  ],
  'city/tokens': [
    'The doors are opened and it is given out by the armful, token or no token. Some people go round twice, and you see them do it',
    ['It is a clerk with a very small salary and a very good cook. The tokens are found in a jar of lentils, and the bread is given out that same evening', 'You hold the wrong man for three days, and on each of them the crowd is there in the morning, larger, asking whether you have finished'],
    'They go, and they leave behind baskets, and one old man who has been knocked down and is looking for his token. He had one',
  ],
  'city/shipowners': [
    'You sign, and a fast boat takes it to Alexandria. Six weeks later a man on the mole at Puteoli counts the topsails out loud and gets as far as thirty',
    ['You have their own books from three winters ago on the table, and you ask them to help you with the sum. They sail for less than they had, and shake your hand on it', 'They hear your offer, and thank you, and go home, and lay their ships up on the beach with straw in them'],
    'You write that they are asking for what they had. The ships ride at anchor in the harbour at Alexandria until you have an answer, and people walk out along the mole to look at them',
  ],
  // ————— Egypt —————
  'egypt/nile': [
    'The barges go down the river low in the water. On the banks there are people standing, quite still, the whole way to the sea, to see it go by',
    'They bring baskets, and water jars, and aprons, and one of them a cradle. You write to Rome that the river was low, which is true',
    'You buy in one name and sell in another. In the evening your clerk reads you both columns, in the same voice',
  ],
  'egypt/riots': [
    'They come in by the Canopic Street in step, and the noise goes out ahead of them like a lamp. By the evening there is a soldier on every corner, and behind the shutters both peoples are saying the same things about him',
    ['They speak for two hours each, and you let them, and then you ask each of them to tell you what the other one said. There is a long silence. They agree on a wall, a gate and an hour', 'They have brought their lawyers. By the second hour the embassies are shouting across you in Greek, and somebody has thrown a shoe'],
    'The gymnasium votes you a wreath, and a decree on stone, and a place in the front row. You are cheered in the theatre, and you do not ask what is still burning',
  ],
  'egypt/priests': [
    'You are shown the sacred beast at its manger, and it is given something to eat in your name. The next time you travel that way the villages come down to the bank to look at you',
    'They bow, all together, and withdraw, and pay. That month every petition that comes out of the villages near the temple begins with the health of the animals',
    'They weigh it out for you in temple silver, some of it with bits of gods still on it. The high priest asks for a receipt, and then smiles, and does not wait for it',
  ],
  'egypt/flight': [
    'They come out of the reeds by twos and threes, with their goats, when they have heard it read a second time. By evening there is smoke from most of the roofs',
    'They are in there for nine days, up to the belt. They bring out some forty people, and an old man who had been hiding from another prefect',
    'The next village hears it read, and asks which village is next to them. The clerk looks at his map, and does not answer',
  ],
  'egypt/nubia': [
    ['You come on them four days beyond the cataract, with the statues of the Princeps tied to camels, feet first. They are standing in their places again by the spring', 'The sun does most of it. You turn round at a dry well, with men holding on to the tails of the mules, and you see no enemy at all, except once, on a ridge, watching'],
    'There is a wall across the road now, and a tower, and a man on the tower who can see a dog cross the desert. He sees a great many dogs',
    'It is counted out on a carpet, in the shade. They give back the statues, all but one head, which they say has been lost',
  ],
  // ————— the small places —————
  'service/twofires': [
    'You get them down by the ropes, the last one a baby in a bucket. The storeroom has burned to the ground, and the steward knows your name',
    'You save the oil and most of the wine. The senator\'s steward gives each man a cup of it. From where you are drinking it you can see the other fire quite well',
    ['You come down with a child under each arm and your hair alight, and somebody puts you out with a bucket. By morning they are telling it in the Subura with four children', 'You are on the third landing when the stair goes. You come down by the way the stair did, and lie in the street, and see that others have got the ropes up'],
  ],
  'service/buckets': [
    'It takes you until morning to write them all down, floor by floor. When you go up that stair again every door is shut, and there is a bucket outside each of them, full to the brim',
    'You make a line of it, from the fountain to the third floor, and the old woman stands at the top and counts. Afterwards she gives you half a fish',
    'They have it ready, some of them, on the lintel. The old woman pays in very small coin, and asks whether you would like to see the bucket',
  ],
  'service/baths': [
    'The prefect turns one of them over and reads the owner\'s name, which is stitched in the hem. "It is a cold night," says the man again, but without conviction',
    'He is round the corner before you have finished the sentence. The bath-keeper hangs both of them on the hooks, and gives you a hot brick to hold',
    'He takes off the upper one without being told, and hands it to you, and wishes you a good night. It is a very good cloak, and much too warm',
  ],
  'service/notathome': [
    'You have a good voice, and you give it all of it, with the sum. Windows open. By the second reading the shouting about the fish has stopped',
    'It rains a little. Late in the afternoon the door opens and he comes out over you in his dinner clothes, and you hold it up to him',
    'You write that he is in the country. The doorkeeper holds the door for you, and from inside comes a smell of fish',
  ],
  'service/crowd': [
    'The carter takes it on his back and shows you the axle, which is broken. In the end it is he who gets it out of the way, and the street watches you walk past him',
    ['You get your shoulder under it with him, and something gives, and it is the cart. The procession goes by, and the carter salutes you with his hat', 'You push, and the wheel comes back on your foot. The magistrate goes round by another street, and you follow him, some way behind'],
    ['You tell him that they are waiting for him in the next street, and that it would be a pity. By the time he has turned the corner somebody has told them to wait', 'He says that he has never in his life gone round. You all stand and look at the column until it is dark'],
  ],
  'service/paper': [
    'He hears you out and asks for the ledger. There is your name, and nothing under it. "At least you came," he says, and does not look up again',
    ['It is in the lodging of a clerk two desks from you, under the mattress, with the contractor\'s seal on the purse beside it. You put the tablet back on its shelf yourself', 'You ask four people, and one of them is the wrong one. By the next day it is known in the whole archive that you have been asking'],
    'He says that he does not know what you are speaking of, and pushes it across the table while he says it. You go home by the river',
  ],
  'service/buyer': [
    'You turn the cup upside down on the table and thank him for it. He is not offended. He has moved to the next table before you are at the door',
    'You say that he is a promising young man. The nephew, when you meet him, has the same ring, on a string round his neck until he grows into it',
    'The nephew comes on the first of the month with a slate, and writes his name on it for you, slowly, with his tongue out. It has all its letters',
  ],
  'service/pay': [
    ['You say it in six words, as you had practised it, and the clerk looks at you, and then for the first time at the paper. The box comes on the ninth. Nobody lets you pay for your own wine that night', 'The clerk asks who sent you, and writes it down, and it is your own name that he is writing. The box comes when it would have come'],
    'It takes four men and an evening. Two of them sign with a cross, and one asks to have it read to him again, slowly, and then he signs as well',
    'After a time one of the older men gets up and puts on his cloak. He looks at you as he goes by, not for very long',
  ],
};
