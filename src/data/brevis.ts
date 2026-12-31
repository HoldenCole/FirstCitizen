// The short tellings (R717), written by hand for the scenes a player meets most: who wants what of him, and what hangs on it.
// Each has what it is known by in the long telling (names and sums caught there come back as $1, $2) and what is said in its
// place; a scene whose words are not found here is shortened by the rule (engine/brevis.ts). 
type Way = [RegExp, string];
export const BREVIS: Record<string, Way[]> = {
  // —— a life that begins on a general's staff (R802) ——
  column_offer: [
    [/^You have come out to Spain[\s\S]*\n\n(.+?) looks at you[\s\S]*?You can have (\S+) bands/, 'You have been shown Numantia, which is on the top of a hill, and has beaten four generals.\n\n$1 looks at you across the map. "You can have $2 bands," he says, "and nobody to tell you what to do with them, except me, and I shall be somewhere else."'],
    [/^In Africa a man called Tacfarinas[\s\S]*\n\n(.+?) looks at you[\s\S]*?You can have (\S+) bands/, 'In Africa a man called Tacfarinas has burned forty farms. He used to be a soldier of ours.\n\n$1 looks at you across the map. "You can have $2 bands," he says, "and nobody to tell you what to do with them, except me, and I shall be somewhere else."'],
    [/^The Goths came over[\s\S]*\n\n(.+?) looks at you[\s\S]*?You can have (\S+) bands/, 'The Goths came over the ice in January, and the bridge at Novae is still there.\n\n$1 looks at you across the map. "You can have $2 bands," he says, "and nobody to tell you what to do with them, except me, and I shall be somewhere else."'],
  ],
  // —— a man comes out before their line (R791) ——
  prov_call: [
    [/Then a man comes out of theirs, (.+?)\. He walks[\s\S]*?He is called (.+?), says[\s\S]*?He wears (.+?)\. ([\s\S]+?) He laughs/, 'A man comes out of their line, $1, and shouts something. He is called $2, and he would like to know whether Rome has anybody. He wears $3.\n\n$4 He laughs, and puts his tongue out.'],
  ],
  // —— the men who served under him (R808) ——
  com_box: [
    [/^(\S+ (\S+)) is at your door[\s\S]*the war with (.+?), and you have[\s\S]*?It is silver, (\S+) denarii/, '$1 is at your door with a box under a blanket. He had the first of your bands in the war with $3.\n\n"The lads found it under a floor," he says. "It ought to have gone on the list." It is silver, $4 denarii of it. "They voted," says $2. "They want you to say."'],
  ],
  com_land: [
    [/^(\S+) is in your hall again[\s\S]*with you against (.+?), and they are/, '$1 is in your hall again, with a hat in his hand. It is somebody else\'s hat. In the street stand forty men who were with you against $2.\n\n"They were promised land," he says. "Then the man who promised it went home." They have slept in a dyer\'s yard since the spring, and some of them have gone blue.'],
  ],
  com_oath: [
    [/^(.+?) has to answer[\s\S]*the war with (.+?)\. He has read[\s\S]*?looking at his sandals\. (.+?) At the back, between two pillars, stands (\S+) in/, '$1 has to answer for his command. The accuser has a list of what was handed in after the war with $2, and would like to hear a man who was there. That is you.\n\n$1 is looking at his sandals. $3 At the back stands your centurion $4, in his good cloak.'],
  ],
  com_accused: [
    [/the war with (.+?)\. He has read[\s\S]*?he says\. (.+?) At the back, between two pillars, stands (\S+) in/, 'You are to answer for your command. The accuser is a young man with a list of what was handed in after the war with $1. He has read it out twice.\n\n"And was there nothing else?" he says. $2 At the back stands your centurion $3, in his good cloak.'],
  ],
  com_street: [
    [/In the war with (.+?) you had a whistle[\s\S]*?everybody who heard it came\. (.+?) You wonder/, 'You are coming home late, and at the narrow end of the street there are nine or ten men who are not talking. One of them is putting something round his hand.\n\nIn the war with $1 you had a whistle for this, three short and one long. $2 You wonder what they remember.'],
  ],
  com_whistle: [
    [/He is (.+?)'s son\./, 'There is a young man at your door who stands as if somebody had put him there. He is $1\'s son. His father died in October.\n\nHe has brought a whistle on a string, because you would have lost yours, and a list of the twenty-three who are left. Against each name stands how long he would need to get to you.'],
    [/going to say," says (.+?)\. "But[\s\S]*bands against (.+?)\. He asks/, 'An old man sits on the steps of the temple with a bowl between his feet. You know him by his having no hair.\n\n"Don\'t get up, I was going to say," says $1. "But that\'s me, isn\'t it?" He was in the first of your bands against $2. There is one coin in the bowl.'],
  ],
  // —— a war that the house won (R790) ——
  av_shield: [
    [/nail holes: (.+)\n\n(.+)\n/, 'An old man is at your door with a shield that is bigger than he is. On the back of it, in nail holes: $1\n\n$2'],
  ],
  av_picture: [
    [/^(.+?) has had a picture[\s\S]*?It is (.+?), with every tower[\s\S]*Your own (\S+) is/, '$1 has hung a picture in the Forum, as high as three men. It is $2, and in the gate, by himself, is a man in a very red cloak: his $3. A slave with a stick explains it to the crowd.\n\nYour own $3 is in it too. "There," says the slave. "Holding the horse."'],
  ],
  av_other: [
    [/^(.+?) has asked the way to your house\. (His name is .+?\.) (\S+(?: people)? kept the gate at .+?, on the inside\.)/, '$1 has asked the way to your house. $2 $3\n\nHe has brought a Roman ring. "The man who came in first put it on a ledge, to have it safe," he says. "Then he was busy. We thought that he would come back."'],
  ],
  av_book: [
    [/It is your (\S+)'s pay book from (.+?)\. He was[\s\S]*?day of (.+?) he has[\s\S]*?"(First in: .+?)"/, 'In a damp corner of your archive your steward has found your $1\'s pay book from $2. On the day of $3 it says: "$4" And under it, smaller: "Told the general it was both of us. He was tired."\n\nYour steward says that he cannot make out the hand. He says it before you have asked him.'],
  ],
  av_answer: [
    [/funeral of (.+?)'s uncle[\s\S]*?"(His .+?)" he says to everybody\. "(.+?)"\n\nThe flute players stop\. (.+)$/, 'It is the funeral of $1\'s uncle, and half of Rome is in the Forum. "$2" he says to everybody, and looks at you. "$3"\n\nThe flute players stop. $4'],
  ],
  av_after: [
    [/picture is for sale\. (.+?)'s steward/, '$1\'s picture is for sale. His steward has brought it to your side door on a cart, under a sheet, because yours is the only house in Rome that might want it. The rain has got at it, and the man in the gate is pink.'],
    [/^(.+?) has written to you[\s\S]*your (\S+) and his, side/, '$1 has written to you, mostly about drains. At the end he comes to it. When either of you next has to bury somebody, might the two masks not walk together, your $2 and his? They would have to be the same height. He has measured his.'],
    [/picture still hangs/, 'The picture still hangs in the Forum. The slave with the stick is nearly blind, and tells it from memory, and it has begun to change: the man in the red cloak is slower, and the other one has let go of the horse.\n\n"And who is that?" a child asks. The slave turns his face about.'],
  ],
  // —— the first day, and the house ——
  // the age that he stands in is told with it, and the present is the one that was sent (R828)
  intro: [
    [/You are ([^,]+), you are sixteen, and since he died[\s\S]*?He left you (\S+ \S+), (\S+) clients,[\s\S]*?They are talking (about [^.]+)\.[\s\S]*?The (\S+) hated your father for twenty years\. This morning they have sent a present\. It is ([^.]+)\./, 'You are $1, sixteen, and since your father died the head of the house, with $2 and $3 clients. They stand in the hall and talk $4.\n\nThe $5, who hated him, have sent a present: $6. The man who brought it waits for your answer.'],
    [/You are ([^,]+), you are sixteen, and since he died[\s\S]*?He left you (\S+ \S+), (\S+) clients,[\s\S]*?They are talking (about [^.]+)\.[\s\S]*?"They will want you to say something," says ([^,.]+)[,.]/, 'You are $1, sixteen, and since your father died the head of the house, with $2 and $3 clients. They stand in the hall and talk $4. Nobody has sat in his chair since.\n\n"They will want you to say something," says $5.'],
    [/You are ([^,]+), you are sixteen, and since he died[\s\S]*?up four flights\. He left (\S+ \S+), in a jar[\s\S]*?They are talking (about [^.]+)\./, 'You are $1, sixteen, and since your father died the head of the house: one room, up four flights, and $2 in a jar. The neighbours have come up to see you in his toga. They are talking $3.\n\n"Well, say something," says the baker. "What\'s it to be?"'],
  ],
  intro_child: [
    [/left to a boy of (\d+)\.[\s\S]*?a guardian manages everything: ([^,]+),[\s\S]*?The estate stands at ([^.]+)\./, 'Your father is dead, and his house is left to you, a boy of $1. Until you take the toga of manhood your guardian $2 manages everything. The estate stands at $3. Guardians have been known to help themselves: learn to read the accounts.'],
  ],
  child_toga: [
    [/You are (\d+), and a man\. Your guardian ([\s\S]+?) hands back the estate: ([^.]+)\./, 'You put off the boy\'s toga, and your bulla with it. You are $1, and a man. Your guardian $2 hands back the estate: $3.'],
  ],
  inim_mater: [
    [/The head of the (\S+) is ([^,]+), who is \d+[\s\S]*?And there is ([^,]+), who is \d+\. It is s?he who has been asking about you\./, 'Your mother is folding your father\'s toga. "You had better know who they are," she says. The $1 hated him, and now it is $3 who asks about you. "They will not come with sticks. They will wait until there is something that you want."'],
    [/The head of the (\S+) is ([^,]+), who is \d+/, 'Your mother is folding your father\'s toga. "You had better know who they are," she says. The $1 hated him, and the head of them is $2. "They will not come with sticks. They will wait until there is something that you want."'],
  ],
  inim_balneum: [
    [/to a man (.+?)\. He is funny[\s\S]*It is ([^.]+)\. He has just been told yours\.[\s\S]*None of them had come/, 'In the hot room a man $1 has been telling you his theory about the attendant, and you like him. Then his slave says his name. It is $2, of the house that hated your father, and stayed away from his funeral. He has just been told yours.'],
    [/to a man (.+?)\. He is funny[\s\S]*It is ([^.]+)\. He has just been told yours\./, 'In the hot room a man $1 has been telling you his theory about the attendant, and you like him. Then his slave says his name. It is $2, of the house that has been at war with yours for twenty years. He has just been told yours.'],
  ],
  propos_ask: [
    [/"You said that you would tell me when you knew," says (\S+)\./, '"You said that you would tell me when you knew," says $1, over a lamp that he is mending. "I only thought that I would ask again." What do you want of your life?'],
    [/It is the day for doing the masks\. (\S+) has them/, '$1 is dusting the masks of your forefathers. "I have been in this house for forty years," he says, "and I have never known one of you to be asked what he wanted. They were all told. So I am asking."'],
  ],
  propos_try: [
    [/a man of about fifty on the middle couch who has been talking since the eggs/, 'At somebody\'s dinner a man has been talking since the eggs of all the great events that he stood near. "And what are you going to do?" he asks you, with his mouth full. You begin to tell him. He is no longer listening.'],
  ],
  mater_basket: [
    [/^On the first of every month[\s\S]*?ill, and (\S+) takes it[\s\S]*?His name is (\S+?),/, 'Every month your mother sends out three baskets, and you never asked about the third. Today you follow her. It goes to a dyer called $2, a man of your own age, with your father\'s ears. He was born in the second year of her marriage, to the woman who did the mending.'],
  ],
  mater_name: [
    [/(\S+) the dyer has borrowed ([\d,]+ \w+) for[\s\S]*?"He did not say that he was the heir," says (\S+),/, 'A moneylender is in your hall with a tablet. $1 the dyer has borrowed $2 and not paid, and asked whose son he was, he gave your father\'s name.\n\n"He did not say that he was the heir," says $3. "He said that he was the son. Which of those is the lie?"'],
  ],
  mater_fever: [
    [/^(\S+) has the winter cough/, '$1 has the winter cough, and it has gone to her chest. By her bed a man with blue hands is asleep in a chair. He has been here every night, the girl says, and goes from here to the vats.\n\n"Do not wake him," says your mother. "He has to work."'],
  ],
  educatio: [
    [/It is the middle of the night, and somebody is standing beside your bed, breathing\. It is ([^.]+)\. There is something in the corner, (he|she) says\./, 'In the middle of the night $1 is standing beside your bed. There is something in the corner, $2 says. It has a lot of legs, and it has asked for somebody by name. A small hand has got hold of your blanket.'],
  ],
  sponsa_loquitur: [
    [/gets? out of it by herself[\s\S]*?(\w+) is (\d+)\./, '$1 has come by herself, in a closed litter, the day before the wedding. She is $2. "Our houses have talked of nothing but a dowry, and nobody has told either of us anything of use," she says. "Is there something you wish to ask me, or to say?"'],
  ],
  nuptiae_meae: [
    [/You ask her what she hopes for\.\s*("[^"]+")/, 'The guests have gone, and the two of you sit by the hearth. You ask her what she hopes for.\n\n$1'],
  ],
  near_quarrel: [
    [/^It begins with the salt\. (\S+) asks who moved it[\s\S]*?what it is really about: ([^.]+)\./, 'It begins with the salt, and by the end of the meal $1 has said what it is really about: $2. "You remember every vote you ever lost," she says. "I thought that you might remember this."'],
  ],
  birth: [
    [/^It is over before it is light\.[\s\S]*?\n\n(\S+) is sitting up\.[\s\S]*?The midwife puts (.+?) down on a cloth/, 'It is over before it is light. $1 is sitting up, grey, like somebody home from a war. The midwife puts $2 down on a cloth on the floor in front of you, as it has always been done. It is for you to pick the child up.'],
    [/^The man has ridden for (\w+) days to find you in ([^.]+)\.[\s\S]*?The name was given on the ninth day: ([^.]+)\./, 'A man has ridden for $1 days to find you in $2. "Mother well," he says. "Child well. He makes a noise." The name was given on the ninth day: $3. She has left the bottom of the letter empty, for what you say back.'],
  ],
  arcanum: [
    [/"To the man, (\d+)\."/, 'It is in the books on every Kalends, as far back as there are books: "To the man, $1." No steward knows why. Your father only said, "It is what my father did." The man comes by the side door, a small man in a grey cloak, takes the money, and goes.'],
    [/^(\S+) is not wearing the ring\./, '$1 is not wearing the ring. It is being made larger, she says. Four days later you see it in the window of a shop that lends on pledges. The household books are right to the last coin, on the last day of each month, and that makes the clerk uneasy.'],
  ],
  // —— the freedman Diodotus, and the like of him ——
  servus_chreste: [
    [/^(\S+), who keeps your books,[\s\S]*?There is a woman called (\S+?)\.[\s\S]*?He has ([\d,]+ \w+) put by\. Her mistress wants ([\d,]+)\./, '$1, who keeps your books, has never asked for anything. Now he shows you a tablet. There is a woman called $2, a slave on the Aventine, whom he calls his wife. He has saved $3. Her mistress wants $4. He has worked out how old she will be.'],
  ],
  servus_widow: [
    [/you told (\S+) to put a widow out/, 'You told $1 to put a widow out of two rooms by the river. He has entered it as his mistake. "She had the key ready," he says, "and three children sitting on the wall, with their shoes on. If the master would like to give me the order again, I will write it down this time."'],
  ],
  servus_offer: [
    [/^(\S+) puts three bags on your desk[\s\S]*?There are ([\d,]+ \w+)\./, '$1 puts three bags on your desk: $2. An enemy of yours offers them to him, and a ship, for one night with your account books. "I said yes," he says, "because if I had said no they would have asked somebody else in the house."'],
  ],
  servus_shop: [
    [/"I have made up the last account between us," says (\S+?)\./, '$1, your freedman, has a shop now in the street of the scribes, and your name on the sign before his own. "I have made up the last account between us," he says. "I make it that neither of us owes anything. But I have been wrong before."'],
  ],
  servus_sold: [
    [/by a friend of ([\s\S]+?), in a funny voice\.[\s\S]*?(\S+) is at his desk/, 'Two pages of your accounts have been read out in the Forum by a friend of $1. Only one man could have had them copied, and he has not run away. $2 is at his desk. "They gave me five hundred," he says. "It was not for the money." There is a rope-maker now in the widow\'s two rooms.'],
  ],
  // —— a wife with a kiln ——
  uxor_clay: [
    [/^An uncle of (\S+)'s has died/, '$1 has been left a clay pit up the Tiber, with a kiln and nine men who make roof tiles. Everybody asks what it might fetch. She has been to see it, and has clay to the elbow. "They fire them too fast," she says. "The foreman told me that ladies feel the heat."'],
  ],
  uxor_enemy: [
    [/"I hear that ([\s\S]+?) has a new roof,"[\s\S]*?\n\n(\S+) has gone on peeling an egg/, '"I hear that $1 has a new roof," says a man at dinner, down the length of the table. "Eleven thousand tiles. From your wife. She came herself." Somebody laughs. They call her the tile-wife. $2 goes on peeling an egg, and waits to see what you do.'],
  ],
  uxor_bad: [
    [/\n\n(\S+) has\. She has had the kiln book[\s\S]*?what it would cost: ([\d,]+ \w+)\./, 'One of $1\'s tiles, gone soft in the middle, has fallen and broken a porter\'s collarbone. Nobody has read the stamp yet. She has had the kiln book out all night. "They are on eleven roofs," she says. She wants to buy them all back, and say why. It would cost $2.'],
  ],
  // —— a great man's heels, and the courts ——
  day_court: [
    // under the emperors one judge hears it
    [/^Your first errand for ([\s\S]+?) is to carry a box\.[\s\S]*?The case is a woman called (\S+?),[\s\S]*?A man called ([^.]+?) says that she is his slave, and ran\. She says that she was born free at (\w+)\.[\s\S]*?The praetor will decide[\s\S]*?"Where is ([^?]+)\?" he says/, 'You carry the box for $1. $3 says that a woman called $2 is his slave, and ran. She says that she was born free at $4. The praetor will decide by noon, and her witness has not come. "Where is $5?" he says, and looks at you.'],
    [/^Your first errand for ([\s\S]+?) is to carry a box\.[\s\S]*?The case is a woman called (\S+?),[\s\S]*?A man called ([^.]+?) says that she is his slave, and ran\. She says that she was born free at (\w+)\.[\s\S]*?"Where is ([^?]+)\?" he says/, 'You carry the box for $1. $3 says that a woman called $2 is his slave, and ran. She says that she was born free at $4. Ten men will vote by noon, and her witness has not come. "Where is $5?" he says, and looks at you.'],
  ],
  day_court_claim: [
    [/He says that (she ran from him at the Saturnalia, in the snow)\. (His own steward has just said that it was the week of the vintage\.)[\s\S]*?her chance is (\d+%)/, 'He speaks well, and he has a bill of sale. Then he says that $1. $2 Nobody else has noticed. As it stands, her chance is $3.'],
    [/He says that (he would know her anywhere by the scar on her left hand)\. (She holds up her left hand, and then, after a moment, the other\.)[\s\S]*?her chance is (\d+%)/, 'He speaks well, and he has a bill of sale. Then he says that $1. $2 There is no scar. Nobody else has noticed. As it stands, her chance is $3.'],
    [/He says that (she was born in his kitchen in the year of the great flood)\. ([^.]+\.)[\s\S]*?her chance is (\d+%)/, 'He speaks well, and he has a bill of sale. Then he says that $1. $2 Nobody else has noticed. As it stands, her chance is $3.'],
  ],
  day_court_urn: [
    [/(Four|Three|Two|One|None) for her, and (\w+) for him\./, 'They drop their tablets into the jar, and the clerk reads them aloud. $1 for her, and $2 for him. She is his. It takes a moment to reach her. Then she asks whether she may go back and see to the fire first, and he says no.'],
    [/(\w+) for her, and (\w+) for him\.\s+She is free\./, 'They drop their tablets into the jar, and the clerk reads them aloud. $1 for her, and $2 for him. She is free. She asks what she has to do now. She does not have to do anything, and it seems to frighten her.'],
  ],
  day_court_after: [
    [/It is (\S+?), with ([\s\S]+?)\.\s[\s\S]*?sells to the whole street now/, '$1 is at your back door, with $2, and will not come in. She sells to the whole street now, and one hears things. A man comes in the mornings and asks which way you walk, and with whom. She could tell you what he looks like.'],
    [/It is (\S+?), with ([\s\S]+?)\.\s[\s\S]*?holds out ([^,.]+ \w+) in a cloth[\s\S]*?There is a man who comes/, 'At the back door is $1, whom you helped in court, with $2. She has begun to pay you back: $3, in a cloth. And she has something to tell you. A man comes in the mornings and asks which way you walk, and with whom.'],
  ],
  tiro_graduate: [
    [/([A-Z][^,"]*?) says you have stood at his heels long enough/, '$1 says that you have stood at his heels long enough, and has written a letter about you to his friends. "You had better go," he says, "or I shall never do another thing for myself."'],
  ],
  tiro_funeral: [
    [/^The house of ([\s\S]+?) has hung cypress at its door\./, 'The house of $1 has hung cypress at its door. He took you to the Forum when you were young. At the pyre his friends will say their last words to him, and his family asks whether you will be one of them.'],
  ],
  trial_speech: [
    [/Now the speeches\. Your chance now: (\d+%)/, 'The witnesses have been heard. Now the speeches. Your chance now: $1.'],
  ],
  trial_verdict: [
    [/Your chance: (\d+%)\.?$/, 'The speeches are over, and it remains to be decided. Your chance: $1.'],
  ],
  ver_accusator: [
    [/^You have won\.[\s\S]*?([A-Z][^.]*?\.?[^.]*?) comes out with a small box/, 'You have won, and people ask for copies of the speech. Your way home goes past his house. There is a cart at the open door. $1 comes out with a small box that he will not give to anyone to carry. He sees you.'],
  ],
  centumviri_brief: [
    [/^(\S+), a daughter of the (\S+), comes to your morning door/, '$1, a daughter of the $2, comes to your door with her husband. Her father married again, and his new will leaves his wife everything and his daughter nothing, without a reason. She wants to bring it before the Hundred Men, and asks you to speak.'],
  ],
  youth_case: [
    [/envoys of the ([^.]+)\. Their governor, ([\s\S]+?), stripped/, 'Envoys of the $1 wait at your door at dawn. Their governor, $2, stripped their temples and sold their magistracies, and every great advocate in Rome dines with him. "They say you are young, and not afraid of him."'],
  ],
  youth_love_after: [
    [/^Years have passed since (\S+) danced[\s\S]*?among ([\s\S]+?)'s attendants/, '$1, who once danced and preferred you, rides now in an open litter among $2\'s attendants. For old times\' sake she asks you to speak to the praetor for a freedman of hers. $2 need not know, or he may hear of it from her.'],
  ],
  youth_surety: [
    [/^([\s\S]+?) owes the moneylenders on the Sacred Way more than his father knows/, '$1 owes the moneylenders more than his father knows. They will wait, if a friend of good family puts his name to the bond as surety. He asks you, with the charm that got him into debt.'],
  ],
  tutor_lanx: [
    [/^Your old guardian ([\s\S]+?) has sent round a slave with a purse\. There are ([\w ]+?) in it\./, 'Your old guardian $1 sends round a purse with $2 in it. He has been over the accounts of your boyhood again, and found a mule sold twice. He has not been sleeping. The slave has orders to wait for a receipt.'],
  ],
  // —— the vote and the House ——
  polling_day: [
    [/the lot falls on ([\s\S]+?),? to vote first\. (They vote (?:for|against) you)\.[\s\S]*?Your chance now: (\d+%)/, 'Dawn on the Campus Martius. The lot falls on $1 to vote first. $2, and the others usually follow the first. Your chance now: $3.'],
  ],
  lis_comitia: [
    [/here comes ([\s\S]+?), with forty of the/, 'You are asking for votes for the first time. Up the street comes $1, with whom your house was at law, and forty of his people behind him. "This is the one," he tells the butcher. "I suppose that I know him better than you do."'],
  ],
  promise_ask: [
    [/they want only one thing: ([^.]+)\./, 'The leading men of a country tribe wait in your atrium in their best togas. They can bring you support, and they want only one thing: $1. The old hands say to promise everything. Your father said that a Roman\'s word is his whole estate.'],
  ],
  magnus_repulsa: [
    [/\n\n([\s\S]+?) is at your door before it is light\. "How many did you lose\?"/, 'The people who came to your door while you stood for office have stopped coming. $1 comes. "How many of your own did you lose?" he says. None, you say. "Then you have been beaten," he says, "and that is all."'],
  ],
  maiden_speech: [
    [/astonishingly, he says your name[\s\S]*?((?:Three|Six|Nine) hundred) men are waiting/, 'The consul has gone down the benches all morning, and the consulars have all said the same thing at length. Then he says your name. The back benches turn to look. $1 men wait to see what kind of senator you are going to be.'],
  ],
  senate_enrolled: [
    [/You are a senator now — ([^.]+)\./, 'You are a senator now: $1. Every month you may attend the House, speak in debate and cast your vote.'],
  ],
  casus_contio: [
    [/^Only a magistrate may call the people together, and a tribune has done it, about the levy\./, 'A tribune has called the people together about the levy, and points at you. "Let him say! Is it the poor man\'s sons they are taking for the third time, or is it not?" Quite a number of those who stand there are fathers.'],
  ],
  casus_causa: [
    [/there are two neighbours and an ox\./, 'Two neighbours, an ox, and a praetor with an hour to spare. Your man says that it was sound when he lent it to the army\'s carter. The carter says that it was the army\'s ox by then. Your man has got one of the old words of the law wrong.'],
  ],
  casus_opus: [
    [/^The knights who farm the taxes of (\w+) have a runner in every port/, 'A man of the company that farms the taxes of $1 is buying up everything of your sort in the street, at the price asked. He will not say why. The company knows what a thing will cost before anyone else does.'],
  ],
  trib_levy: [
    [/^The next tribe is called\. A farmer has walked in/, 'A farmer has walked in from the hills with two sons. You may have either, he says, but he would like one left for the ploughing. Next in the line is a banker\'s boy, whose man has asked what it would cost to be short-sighted.'],
  ],
  farmer_hands: [
    [/you take the next hand in the line/, 'You take the next hand in the line. It is hard as a hoof, the hand of a man who has held a plough since he could walk. He waits to hear what a candidate says to a man like him, and so do the dozen behind him.'],
  ],
  // —— the long quarrel at law ——
  // who holds the papers may be a man or a woman, and who brought him up need not be his mother: both are read from the long telling (R805)
  lis_nomen_1: [
    [/"I'm (.+?)\. Of the [\s\S]*?I know you, my dear\.[\s\S]*?(He|She) lays them out/, 'In a cookshop somebody small and quick pats the bench. "Sit down, have an olive." It is $1. "I know you, my dear. I\'ve been buying you." $2 lays out nineteen papers, every one with your father\'s name on it. "It took me three years!" $2 tells you the number.'],
    [/"I'm (.+?)\. Yes, one of those[\s\S]*?(He|She) lays them out/, 'In a cookshop somebody small and quick pats the bench. "Sit down, have an olive." It is $1. "I\'ve been buying you." $2 lays out nineteen papers, every one with your father\'s name on it: all that he ever owed. "It took me three years!" $2 tells you the number.'],
  ],
  lis_nomen_2: [
    [/^They are very polite\. There are four[\s\S]*?\n\n([\s\S]+?) has come along to see that nothing gets broken/, 'Four men and a clerk are taking the table, the good pot, the blanket and the box of tools. The bed will not go round the corner of the stairs, and the whole house comes out to give advice. $1 is there to see that nothing gets broken. "Four for the pot, put five, it\'s a good pot."'],
    [/\n\n([\s\S]+?) has come along to see that nothing gets broken[\s\S]*?" (he|she) says to the clerk/, 'Eight men with two carts are taking the silver, the stove, the mule, and the couch that your father died on. $1 is there to see that nothing gets broken. "It all goes against the number, my dear," $2 says. "That\'s six already that you needn\'t worry about."'],
  ],
  lis_nomen_3: [
    [/^([\s\S]+?) tells you, because[\s\S]*?they had been friends once, ([\s\S]+?) and ([\s\S]+?), (?:whatever|when)[\s\S]*?It was (his|her) sister's dowry/, '$1 tells you the rest in the dark. $2 once lent $3 $4 sister\'s dowry, for a month, without a paper. "And when the month was up, he said, what money? Before four people." The girl was sent back. She is still in that house.'],
  ],
  lis_nomen_4: [
    [/what you owe\. On the right is what you have[\s\S]*? And ([\s\S]+?) says that somebody/, 'On one tablet you have what you owe and what you have. Go to law, says the baker: some of that interest is more than any judge allows. Whoever carries nineteen papers must walk home at night, says the porter. Somebody ought to talk to the sister, says $1.'],
  ],
  lis_nomen_5: [
    [/^A slave of ([\s\S]+?)'s has come to you[\s\S]*?there are (\w+) left[\s\S]*?blood on (his|her) ear/, 'Somebody has broken into $1\'s house. Of nineteen papers there are $2 left. "Eight gone! They thought they were doing you a kindness," says $1, from the floor, with blood on $3 ear. "You could say it was never so. Everyone would believe you. They did last time."'],
  ],
  lis_nomen_6: [
    [/((?:[A-Z]\S* )*[A-Z][\w-]*) has ordered olives\. (He|She)[\s\S]*?"([\d,]+ \w+), my dear\./, '"I could have you sold up by the summer," says $1, in the same cookshop. "I\'d get back seven in ten. And then I\'d be finished." $2 wants $3: the dowry, for the sister, and no interest. "And you to come and say it was so, what he did, in front of four people."'],
  ],
  lis_fama_1: [
    [/He is ([^.]+)\. You had been told that they were all monsters\./, 'A sad, clean old man stops you on the steps of a temple. He is $1. "Forgive me," he says. "I thought that it would be kinder if you heard it from me." He looks at your nose with real pity. "They never said why there was no midwife?"'],
  ],
  lis_fama_2: [
    [/Your mother has a day in every month when the women come/, 'Your mother baked twelve cakes for the women, and nobody has come but a deaf aunt. Somebody has drawn a basket on your door, with two little feet sticking out of it. "I had you in that room," she says. "It took two days." In the hall there were six men fewer than yesterday.'],
  ],
  lis_fama_3: [
    [/She was ([\s\S]+?)'s sister\. He sent her home/, '"There was a basket," says the old midwife. "But you weren\'t in it, my lamb." Your father had a wife before, $1\'s sister, and sent her home for having no child. She was three months gone. When it was born she had it put at his door. He said that it was not his.'],
  ],
  lis_fama_4: [
    [/\band says that ([\s\S]+?) has a past like everybody else/, 'One cannot hit a whisper. Sue $1 for insult, says the advocate, and he must prove it. Your father\'s oldest friend says that what counts is who stands next to you. And the cook\'s boy knows a man who writes on walls.'],
  ],
  lis_fama_5: [
    [/"I'm (\S+?)," he says\. "A gentleman's been to see my mam\./, 'At the door is a porter with a sack of charcoal, two years older than you, and he has your father\'s nose. "I\'m $1," he says. "A gentleman says you\'re the one that was in the basket. I thought, well, that can\'t be right. That was me."'],
  ],
  lis_fama_6: [
    [/\b([A-Z][^.]*?\.? ?\w+) is on his knees there[\s\S]*?He wants ([\d,]+ \w+) for the lamp/, '$1 is on his knees at his sister\'s tomb. "I don\'t care whose son you are," he says. "I wanted people to look at you for a year. She\'d had eleven days of it, and it killed her." He wants her name put with your family\'s, as wife, and $2 for a lamp. Then there was never any basket.'],
  ],
  lis_pax: [
    [/\n\n([\s\S]+?) has put you in the best place/, 'You are at dinner in the enemy\'s house. $1 has put you in the best place, and does not know what to say to you there. His nephew looks at you over his cup. Somebody drops a spoon. "Well," says your host, at last. "It\'s cheaper than lawyers."'],
  ],
  lis_liberi: [
    [/^(\S+) has heard it from somebody\.[\s\S]*?"(Is it true about [^"]+)"/, '$1 has heard it from somebody, and stands on one leg until you look up. "$2" You were not much more than a child yourself, and you made it up between you in the end. "Were you frightened?"'],
  ],
  lis_funus: [
    [/^([\s\S]+?) is dead\.[\s\S]*?The nephew has come to tell you himself\.[\s\S]*?"He said, '([^']+(?:'[a-z]+ [^']+)*)'"/, '$1, your old enemy, is dead, in a hired room on the third floor. The nephew has come to tell you himself. "He said something about you, near the end. I thought that I had better bring it. He said, \'$2\'"'],
  ],
  // —— the wide world ——
  comes_contubernium: [
    [/Your kinsman ([\s\S]+?), who rides among (\S+)'s friends, writes that he could ask[\s\S]*?away from Rome about (\d+ months), until ([^.]+)\./, 'Your kinsman $1 could ask $2 to take you in his train, to learn war and the world at his side. You would go at your own cost, and be away from Rome about $3, until $4.'],
  ],
  familia_offer: [
    [/^A lanista from Capua, ([^,]+),[\s\S]*?one of them, (\w+),/, '$1, a lanista from Capua, has a troupe of gladiators to sell. One of them, $2, the crowd already knows by name. A troupe hired out to other men\'s funerals pays for itself, he says, and he would keep and train them for a share of every fee.'],
  ],
  sea_loan: [
    [/A captain needs money to fit out for the ([^;]+);/, 'A captain at Puteoli needs money to fit out for the $1. A sea loan pays well, because the lender loses all if the ship goes down. Or do as old Cato did, says your freedman: take one share in each of fifty ships.'],
  ],
  regis_mors: [
    [/^A letter from (\S+) at (\w+),[\s\S]*?: (King [^,]+?) is failing[\s\S]*?asks whether your house will stand with ([^,]+),/, '$1 writes in secret from $2: $3 is dying, and no one in Rome has the news yet. He asks whether your house will stand with $4, who means to rule after him.'],
  ],
  plague_abroad: [
    [/two of your slaves have begun to cough/, 'There is a fever in the province, and the pyres outside the gates burn day and night. It is in your own quarters too: two of your slaves have begun to cough, and the men under you watch to see what you will do.'],
  ],
  staff_battle: [
    [/^([\s\S]+?) gives battle against ([^.]+?) and puts you in command of ([^.]+)\.[\s\S]*\n\n([\s\S]+)$/, '$1 gives battle against $2 and puts you in command of $3. $4'],
  ],
  milvian_vision: [
    [/bridge of boats built beside it\./, 'Constantine is a few miles from Rome. They say that he saw a cross of light in the sky, and will put the sign on every shield. In Rome Maxentius has cut the Milvian Bridge and built one of boats. Will he stay behind the walls, or go out?'],
  ],
  edict_milan: [
    [/"every man may worship as he pleases"/, 'Constantine and Licinius have declared that "every man may worship as he pleases". The Christians are to have back their churches and lands, at the treasury\'s expense. The Senate still sacrifices, but everyone at court has noticed who has the emperor\'s ear.'],
  ],
  annus_prov: [
    [/^They have been told to give you a room[\s\S]*?He says something, not loudly\. "He says that you are welcome," says (\S+?)\./, 'They have given you the best room, and the family of seven sleeps in the kitchen. Old Father, in the corner, says something, not loudly. "He says that you are welcome," says $1. She has gone red.'],
    [/^(\w+) is fifteen, and he is always in the door\.[\s\S]*?Tonight Old (\w+) has said more/, '$1 is fifteen, wants to hold your sword, and walks up and down the yard with a rake. Tonight old $2 has told you of his brother, who stood in that yard, with a rake, the year when your people came. He was fifteen. "It was only a rake."'],
  ],
  contubernalis: [
    [/^(\S+) has had a letter\. He brings it to you/, '$1 brings you a letter behind the horse lines, folded very small. He has got smoke in his eyes, he says, as he always has. He cannot read. It is from his wife. The roof is mended, the goat is dead, and she has a pain in her side.'],
  ],
  // —— the feasts, the street and the river ——
  october_horse: [
    [/The men of the Sacred Way, where the great houses are, want it nailed/, 'The horse of the winning chariot is killed for Mars, and two quarters fight for its head. The men of the Sacred Way want it for the Regia, and the men of the Subura for their tower. Both have come to ask you for wine.'],
  ],
  compitalia: [
    [/The officers have come to ask whether the great house/, 'It is the feast of the crossroads. The officers of the street club, freedmen and shopkeepers, walk about in purple for a day, and have come to ask whether the great house will help with the games.'],
    [/president of the street club is one of your own freedmen/, 'At the feast of the crossroads one of your own freedmen is president of the street club, in purple for a day. He has come to ask his patron to help with the games, and the whole street is watching to see what the great house gives.'],
  ],
  robigalia: [
    [/^Your bailiff rides in from the country with a stalk of wheat/, 'Your bailiff rides in with a stalk of wheat in his fist. The rust is in it, and if the weather stays warm and wet it will take the whole crop. It is the week when the priest kills a red dog for the god of the rust.'],
  ],
  decuma_offer: [
    [/shows ([\d,]+ \w+) more than/, 'You are $1 richer than at the last reckoning. A man home rich from the sea or the harvest still gives a tenth of it to Hercules, who keeps a lucky man lucky. Your neighbours have begun to ask, politely, whether you will.'],
  ],
  balneae_fur: [
    [/^A scuffle breaks out at the door of the changing room/, 'A scuffle at the baths, and the attendant whom you paid to mind your things turns to watch. When he turns back your toga and tunic are gone. The man who has them under his arm is halfway across the yard.'],
  ],
  rc_endorse: [
    [/They have come out for him[\s\S]*?He saw ([\s\S]+?) come down the Sacred Way with the head of the (\w+)/, 'Your rival $1 came down the Sacred Way arm in arm with the head of the $2, at the hour when everybody is there to see. The clients of the $2 in the tribes will know what to do about that.'],
  ],
  rc_slander: [
    [/He's with ([^"]+?)\. We've got to do it till dinner/, 'Two boys on the wall opposite your door are singing it at the tops of their voices. "A man gave us an as each," says one. "He\'s with $1." He asks if you would like the second verse.'],
  ],
  // —— a boy's days ——
  pue_tooth: [[/^Your front tooth has come out\./, 'Your front tooth has come out, and never touched the ground. That keeps off pain, and you wear it in a bracelet. The big worried woman from across the way wants it for her hip. "I\'d give you five for it," she says. "Denarii. You\'ll get others."']],
  pue_shoulders: [[/^There is something to see, and you cannot see it\./, 'There is something to see, and there are only legs. Then two hands lift you up onto a man\'s neck. "What can you see?" says the voice from under you. "I can\'t see a thing. You\'ll have to tell me." It is only some men in white, walking behind an ox. But he wants to know.']],
  pue_mat1: [[/^You have had a bad dream, and you go to find your mother\./, 'You have had a bad dream, and go to find your mother. She is sitting on the floor in the dark, putting grease on your father\'s other shoes. Every now and then she puts her hand inside one, right up to the toe. She does not know that you are there.']],
  pue_mat2: [[/^Your mother has a pair of earrings/, 'Your mother has worn her garnet earrings every day of your life. Today there is only one. "I lost it. It will be in the bedding," she says, with her back to you. But your teacher, whose fees were owing, was counting money this morning, and says that you may sit in the front.']],
  pue_mat3: [[/^It is the third night\./, 'It is the third night of your mother\'s fever, and she takes you for her brother, who died before you were born. Everybody has gone to bed. You can hear her breathing through the door. There are gaps in it, and you have begun to count them.']],
  pue_cat: [[/^The honey jar is in four pieces\.[\s\S]*?\n\n(\w[^\n]*?) looks at you, and looks at the stool/, 'The honey jar is in four pieces, and there is honey in your hair. "The cat did it," you say. $1 looks at the cat, which is asleep, and has three legs. "Then the cat will have to go," she says. "The boy from the tannery has a sack." Nobody is smiling.']],
  pue_crow: [[/^You found it under a wall with its wing hanging down/, 'The crow that you found in the spring rides on your shoulder, and has learned to speak. It says one thing, in a deep, tired voice: "How much?" It has said it to a widow. This morning it said it to a priest, at the altar. There have been complaints.']],
  pue_nuts: [[/^You are the best at nuts/, 'You are the best at nuts in your street, and a new girl with scabs on her knees has won all of yours. "It\'s the angle," says Secunda. "Are you going to cry? You can have some back. What else have you got?" You have a knife with a bone handle.']],
  pue_tomb: [[/^You have come out along the road to where your father is/, 'You have come out to your father\'s stone with violets. There are weeds growing out of the letters. You find that you cannot remember his voice. You had it last year. An old couple at the next stone are having their lunch.']],
  pue_master: [[/there is your schoolmaster\./, 'From behind a pillar you see your schoolmaster, at the stall where they sell yesterday\'s bread. "And if I took two?" he is saying. He laughs, and puts one back. Then he turns round with the loaf under his cloak, and sees you. Last week he broke a cane on you.']],
  pue_snow: [[/^It is snowing\./, 'It is snowing, for the first time since you were born. "What does one do with it?" says old Trebius the moneylender, who has never been known to speak to a child. He has some on his sleeve. "You\'re the right age. Is there something that one does?"']],
  pue_scar: [[/^The old man at the furnace door has only three fingers/, 'The old man at the furnace tells a new story every week of how he lost two fingers. You laughed at the crocodile, and at the Spaniard. "It was a DOOR!" he shouts, shaking with rage. "Thirty years, and not a scratch, and then a door!" Two little boys come up. "Tell us about the finger," they say.']],
  pue_bride: [[/^Your cousin is to be married tomorrow\./, 'Your cousin, nineteen, who taught you to dig for worms, is to be married tomorrow. She is sitting on the edge of the well in a dress that nobody may touch. "He\'s nice," she says. "It\'s only that I don\'t know where they keep things. I shall have to ask where the spoons are." Then she says, "Say something."']],
  pue_swim: [[/^The man who is teaching you to swim/, '"Kick!" says the old boatman. You are in the Tiber up to your neck, and his hand is under your stomach, like a board. "Head up. There\'s nothing down there that wants you. I\'m not going to let go." He has let go.']],
  pue_wine: [[/^There were three of you, and a jar/, 'There were three of you, and a jar. You are explaining something to a wall, and the floor comes up like a ship. "Look," says a voice. "He\'s going green." The others want to go on, to where there is dancing. There is also a door behind you, and beyond it the air.']],
  pue_liar: [[/^"I knew your father," says the man at the cookshop\.[\s\S]*?We were in (\S+) together/, '"I knew your father," says the man at the cookshop. "We were in $1 together. He carried me two miles on his back! I don\'t suppose that you could manage another of these?" He wipes the bowl. Your father was never in $1.']],
  pue_measure: [[/^The tailor has a mouth full of pins\.[\s\S]*Nobody else is in the room/, 'The tailor has come about your first man\'s toga. "Do you want it heavy, or do you want it cheap?" he says through the pins. "The cheap one looks as if you had got out of bed in it." Nobody else is in the room. He is asking you.'], [/^The tailor has a mouth full of pins\./, 'The tailor has come about your first man\'s toga. "Do you want it heavy, or do you want it cheap?" he says through the pins. "The cheap one looks as if you had got out of bed in it." Your mother is asking about the price, for the third time.']],
  pue_pal1: [[/^There is a boy on your garden wall\.[\s\S]*?I'm (\w+)\./, 'There is a boy on your garden wall, one leg on each side. "Is this yours? All of it? We\'ve come next door, my father does hides. I\'m $1. Is that a fish? Why is it so quiet here? Can I come down?" He comes down, and brings a good part of the wall with him.']],
  pue_foe1: [[/He is (\w+), he is bigger than you/, 'Your guardian has visitors, with a boy called $1, bigger than you. He goes straight to the wooden sword that was your father\'s when he was small. "Your father\'s dead," he says. "So it isn\'t anybody\'s." And he puts it under his arm.']],
  pue_pal2: [[/^You have been asked next door\.[\s\S]*?(\w+)'s father is a huge red man/, 'You are at table next door, where there are ten of them. "EAT!" roars $1\'s father, the tanner. "So your father\'s dead. My father\'s dead too. We\'ll drink to them. Well? What are you going to be?" They have all stopped chewing, to hear.']],
  pue_foe2: [[/\. (\w+) is sharpening a pen\./, 'There is a story going round at school that your father fell drunk into a ditch, and was found by a pig. The little ones on the front bench look at you with their hands over their mouths. $1 is sharpening a pen, and gives it all his attention.']],
  pue_tut2: [[/^They are loading a cart at your door\./, 'They are loading your father\'s carriage, his couch and his lamps on a cart. "There was a debt," says your guardian, in the rain. "It was this, or the farm. A farm grows again every year. A couch does not." He holds out the list. "You may check it. I wish you would."']],
  pue_pal3: [[/^It was (\w+)'s idea to sit in the hide cart/, 'It was $1\'s idea to sit in the hide cart, and yours to take the stone from under the wheel. You both jumped. It went on down the hill, through a stall of pots, and into a lamp shop. "WHOSE IS THAT?" It has the tanner\'s mark on it. Nobody is looking at you.']],
  pue_crane: [[/^They are building by the river, and the builders have gone home\./, 'The builders have gone home, and the crane stands there, as high as the temple. Nobody would dare, says somebody. Ruga would, but he has his good sandals on. Now they are all looking at you. There is a wind. Right at the top a rope\'s end is knocking on the wood.']],
  pue_letter: [[/^The old soldier on the corner has one hand/, 'The old soldier has one hand, and asks you to write to his daughter. "Put that I am well. Put that I have a very nice room, with a window. Put that I eat meat." He looks at it. "It\'s short, isn\'t it," he says. His room is under the stairs. It has no window.']],
  pue_stone: [[/^There is a stone outside the smith's/, 'There is a stone outside the smith\'s, with a handle cut in it, and men lift it on their way home. You have gone past it every day of your life. Today the smith has come to his door. He looks at you, and then he looks at the stone.']],
  pue_poem: [[/^You have written a poem\./, 'You have written a poem about the sea, which you have not seen, and you have lost it. A boy with a loud voice is reading it out at the fountain. "\'O thou wet plain, that hast no gate!\' There\'s nine more!" They are all asking who it was. You are laughing too.']],
  // —— the nine years before Hannibal (data/anteBellum.ts) ——
  pue_ab_rower: [[/^He sits by the river with his hands on his knees/, 'An old man sits by the river with his palms up. They are like the soles of feet: he rowed at the Aegates Islands, on the day Rome beat the fleet of Carthage. "We never beat their general," he says. "Hamilcar. He\'s drowned now, in Spain. He had boys, though."']],
  pue_ab_buried: [[/^There are no cattle in the cattle market/, 'The Gauls are arming, and the priests have read in the Sibyl\'s books that Gauls and Greeks will have a piece of Rome. So they have been given one. Four of them, a man and a woman of each, went down a ladder into a hole in the cattle market. The men are putting the last stones across.']],
  pue_ab_gauls: [[/^The Gauls are at Clusium/, 'Seventy thousand Gauls have beaten a praetor, and they are three days\' march from where you are standing. The clerks are writing down every man who can hold a spear, and the queue goes twice round the temple. An old soldier is carrying stones up to the wall by himself. "You," he says. "Have you got arms? I don\'t mean weapons."']],
  pue_ab_letter: [[/^It is the only game there is this autumn/, 'The consul Flaminius had a letter from the Senate: the birds were against the battle. He guessed, left it on the table, won, and then opened it. It is the only game in your street this autumn. You need a Flaminius, a Senate and somebody to be the birds, and there are Gauls enough.']],
  pue_ab_spoils: [[/^Only two Romans have ever done it/, 'Marcellus killed a king of the Gauls with his own hand, as only two Romans had before him, and one was Romulus. He is carrying the king\'s armour through Rome on a trimmed oak, and the captured Gauls walk behind. You are a long way from the front, and can only see a man made of light, above the people\'s heads.']],
  pue_ab_road: [[/^There was a gate, and outside it there was mud/, 'Outside the gate there was mud, and now there is a line of men as far as you can see, and a road. It goes to Ariminum, on the other sea. Flaminius the censor has said so. A man with a pole is shutting one eye at it. "Straight," he says, to nobody.']],
  pue_ab_doctor: [[/^You have put a nail through your hand/, 'You have put a nail through your hand, and there is a line going up your arm. At home they have cabbage for it, and some words to say. But there is a doctor in Rome now, a Greek called Archagathus, the first there has ever been. In the winter everybody loved him. This spring they call him the Butcher.']],
  hw_begins: [[/^Saguntum is a heap of stones/, 'Saguntum is a heap of stones. An envoy stood up in the Senate at Carthage, and said that he had peace in his toga and war, and which would they like? "Whichever you please," they said. So he let go of it, and it was war. Their general is called Hannibal. He is twenty-nine years old, and a very long way off.']],
  pue_ab_saguntum: [[/^They stand outside the Senate House every day/, 'Four men stand outside the Senate House every day. They are from Saguntum in Spain, a friend of Rome, and there is an army round it. The Senate is going to send somebody to ask what is meant by it. "He will not stop to be asked," the oldest says to you. "He is twenty-eight. His name is Hannibal."']],
  pue_eels: [[/^You cannot sleep\. It is your legs/, 'Your legs ache, and you cannot sleep, and you go down to the river. An old man in a flat boat is looking into the water by a lamp. "Eels," he says. "They come up to see what it is." He moves over a little. There is just about room.']],
  pue_guest: [[/^He is from the hills behind Reate\./, 'He has walked for three days from the hills behind Reate, and he has got as far as the gate. "I want to see it," he says. "All of it. Is that the Capitol?" He holds out his cheese to you, the whole of it. What he is looking at is a warehouse.']],
  pue_hen: [[/^A cart has run over a hen\./, 'A cart has run over a hen, and forty people are shouting. "HE saw it!" says the woman, and gets you by the arm. "He\'s got an honest face!" You did see it. The carter was not asleep. He was looking at you, because you had put out your tongue at him.']],
  clients_adrift: [[/^(.+?) is to go into exile/, '$1 is to go into exile, and a dozen men who stood at his door for years are standing at yours. They have lost their patron, they say, through no fault of their own. What is left of his house is watching.']],
};
