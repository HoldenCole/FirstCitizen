// The short tellings, part two (R717): the long matter of a life's first two years (engine/lis.ts), told in seven windows, and
// more of the scenes met most. The same form as data/brevis.ts, which holds them all together. A leaf module.
type Way = [RegExp, string];
export const BREVIS_MORE: Record<string, Way[]> = {
  lis_test_1: [
    [/^A man gets up from the edge of the fountain[\s\S]*?He is ((?:[A-Z]\S* )*[A-Z][\w-]*)\./, 'A man crosses the street with both hands out, and takes one of yours. He is $1, of a house that has not spoken to yours for twenty years. "It\'s only about the will. Your father\'s. The other one, the later one." His face falls. "Oh dear. He didn\'t tell you."'],
  ],
  lis_test_2: [
    [/^You ride out to (\S+) to see the hay in\.[\s\S]*?"It\'s ((?:[A-Z]\S* )*[A-Z][\w-]*)\'s now,"/, 'You ride out to $1 to see the hay in. There is a chain on the gate, and a man behind it, eating your cheese. "It\'s $2\'s now," he says. He has a paper. The five families of tenants will not look at you: yesterday they paid him the rent.'],
  ],
  lis_test_3: [
    [/There had been a brother, ((?:[A-Z]\S* )*[A-Z][\w-]*)\'s, fourteen/, 'Your father\'s steward lays an old account book before you. $1 had a brother, an orphan, and your father was his guardian. He sold the boy\'s farm to a freedman, for a third of its worth, and bought it back himself. "The boy died in a hired room," says the steward. "I wrote it in. That\'s my hand."'],
  ],
  lis_test_4: [
    [/^They are all at your table, and they all talk at once\./, 'They all talk at once at your table. The will is false, but he has the farm. Your cousin wants you to send ten men. The advocate wants a charge of forgery. "And there are the witnesses," he says. "Poor men, all of them. Somebody has been good to them. Somebody might be good to them again."'],
  ],
  lis_test_5: [
    [/^It is after midnight when they knock\.[\s\S]*?"I put the seal on,"[\s\S]*?They were not ((?:[A-Z]\S* )*[A-Z][\w-]*)'s own people/, 'A little man knocks after midnight, his arm in a cloth. "I put the seal on," he says. "I\'m the fifth one. I used the dead man\'s ring." Last night two men waited for him at his door: somebody in $1\'s house is getting frightened. "I\'ll say it. I\'ll say it to anyone. But I\'m not going home."'],
  ],
  lis_test_6: [
    [/^((?:[A-Z]\S* )*[A-Z][\w-]*) has asked you to meet him in the temple of Castor[\s\S]*?He names the sum: ([^.]+)\./, '$1 meets you in the temple of Castor, because nobody can shout there. He wants a stone on his brother\'s grave, to say that he was robbed, and by whom; and $2 for the rent that he owed. "And then I\'d have made a mistake about the will. Old men make mistakes."'],
  ],
  lis_test_7: [
    [/The will lies on the table with its seven seals\. ((?:[A-Z]\S* )*[A-Z][\w-]*) speaks first\./, 'The will lies before the judge with its seven seals. $1 speaks first, for a very long time. He loses his place, and tells them about his brother\'s cough, and you see a man wipe his eyes. He has said nothing about the seals. "Well, young man?" says the judge.'],
  ],
  lis_limes_1: [
    [/He is ((?:[A-Z]\S* )*[A-Z][\w-]*), and your two houses/, 'A square red man with mud to the knees sees you in the cattle market. "You\'re his boy! By Hercules, you\'ve got his ears!" He is $1, and your houses have not spoken for twenty years. "From the big oak to the stone! Forty paces, it was! Now it\'s twenty-nine! Do trees walk, boy?"'],
  ],
  lis_limes_2: [
    [/^The barn burned on the night after the harvest was in\./, 'The barn has burned, with the corn and both the oxen. The bailiff\'s little girl was asleep in it. A big man who smelled of onions carried her out, she says, and he was crying. He left her wrapped in his cloak. The villages will want to know whose it is. The barn stood on the eleven paces.'],
  ],
  lis_limes_3: [
    [/The third is the old ploughman/, 'Three men moved the boundary stone. The old ploughman is the last of them. "Your father had the crowbar," he says. "He\'d had a bad year, and there was a spring on that side. I held the lamp." He looks at you. "You drank out of it. All summer long, when you were little."'],
  ],
  lis_limes_4: [
    [/^The surveyor has come from Rome[\s\S]*?((?:[A-Z]\S* )*[A-Z][\w-]*) has asked me something else/, 'The surveyor has walked the line, and told nobody what he has seen. "I answer the question I am asked," he tells you. "One may ask me where the stone is. One may ask me where it was. $1 has asked me something else, at the top of his voice. What would you like to ask?"'],
  ],
  lis_limes_5: [
    [/^He is waiting for you on the road, a big slow boy/, 'A big slow boy stops you on the road: your neighbour\'s youngest. It was he who burned the barn, not his father. "I didn\'t know she was in there," he says. "He\'s told everyone it was him. They could send me to the mines for it, couldn\'t they? But I can\'t sleep."'],
  ],
  lis_limes_6: [
    [/^((?:[A-Z]\S* )*[A-Z][\w-]*) has come to town to see you\.[\s\S]*?I\'d want ([\d,]+) for/, '$1 has come to see you, washed, and he does not shout. "The stone goes back. You can have the water. I\'d want $2 for nine years\' barley. And I\'ll build you a barn, with my own hands." He looks at you for the first time. "I\'ll not say it again, mind."'],
  ],
  lis_limes_7: [
    [/They have brought the stone\.[\s\S]*?((?:[A-Z]\S* )*[A-Z][\w-]*) has been told by his advocate not to say a word/, 'They have brought the stone to court, with grass still on it. $1 holds on to his bench, for he has been told not to say a word. The surveyor has sworn, and answered exactly what he was asked. "Now I\'d like to hear from the boy," says the judge.'],
  ],
  aevi_sabbata: [
    [/^Jason has the lamp stall\./, 'Jason, who has the lamp stall, is a Jew. One evening of the week he lights a lamp and does not work. Now there is a man at the fountain with a list: he wants four thousand of them for the army in Sardinia. Jason is nineteen. It is that evening, and his lamp is lit.'],
  ],
  lis_servus_1: [
    [/"Show me your left hand,"[\s\S]*?"I am ([^.]+)\. You are (\S+)\. You were born[\s\S]*?lost you at dice to ([^.]+)\./, '"Show me your left hand," says a tall, grey, tidy man in the street. You have held it out before you think. "Yes. I am $1. You are $2. My father lost you at dice to $3, and the dice were loaded. So he did not own you, and could not free you. You are still on the list."'],
    [/"I am ((?:[A-Z]\S* )*[A-Z][\w-]*)\. Your mother was called (\w+)/, '"Show me your left hand," says a tall, grey, tidy man in the street. You have held it out before you think. "Burn, base of the thumb. Yes," he says, and his boy makes a mark. "I am $1. Your mother, $2, ran from my father\'s house, seven months gone. The child of a slave is a slave. You are still on the list."'],
  ],
  lis_servus_2: [
    [/^They take you in broad daylight\./, 'Four men take you, outside the baths, and put you in a cellar under a number. "He gives you soup," says the old man on the next shelf. He had run away once, and had a shop at Ostia for thirty years. There is a grating at the level of the street. You can see feet.'],
  ],
  lis_servus_3: [
    [/^Your mother puts down the beans\./, 'Your mother puts down the beans. Your father brought the charcoal to that house, and took her out under the sacks, with you kicking. She had her new name off a tombstone. So it is all true, and it is in the list. "They\'ll want me as well," she says.'],
  ],
  lis_servus_4: [
    [/And ((?:[A-Z]\S* )*[A-Z][\w-]*) dines alone/, 'You may not speak in court, for you may be a slave. Some citizen must lay his hand on you and call you free, and if he is wrong, he pays. There is the baker. There is an advocate who takes such cases, and loses most. And $1 dines alone every evening, with the lists beside his plate.'],
  ],
  lis_servus_5: [
    [/^(\w+) has come across the city by herself, at seventy/, 'Old $1, who held you when you were born, will swear that she never saw you before. But a slave is believed only under torture. "I\'m quite tough," she says. "I shouldn\'t mind so much, for you. Only I don\'t know what I\'d say, you see, by the end."'],
  ],
  lis_servus_6: [
    [/"I have entered you," says ((?:[A-Z]\S* )*[A-Z][\w-]*)\.[\s\S]*?under the line it says ([^.]+)\./, '"I have entered you," says $1. "Male, grown. Reads. Sound teeth." At the foot of the sheet it says $2. "If that were paid, you would have been sold to yourself, and I should free you in the proper form. I should prefer it. I do not know under what heading to put that."'],
  ],
  lis_servus_7: [
    [/nobody has asked you to sit\. ((?:[A-Z]\S* )*[A-Z][\w-]*) has laid the list/, 'The whole street stands at the back of the court. $1 reads out one line of his list, and stops. Then he lays his hand on your shoulder. "I say that this one is mine." The praetor looks round the room. "Does anybody say otherwise?" he asks.'],
  ],
  lis_nomen_7: [
    [/\/?\s*((?:[A-Z]\S* )*[A-Z][\w-]*) has done his own accounts, and has them on a board/, '$1 has his accounts on a board where everyone can see, in very neat columns, with the papers beside it, in order. He makes no speech. He reads out the total, and sits down. "Is that what was owed?" you are asked. "Yes or no?"'],
  ],
  lis_fama_7: [
    [/((?:[A-Z]\S* )*[A-Z][\w-]*) has said it now, in front of everybody/, '$1 has said it now, in front of everybody: that there was a basket at that door, one night in the winter, and a child in it. He lets them look at you. The judge leans forward. "It\'s a simple enough question," he says. "Who are you?"'],
  ],
  lis_adfinis: [
    [/^((?:[A-Z]\S* )*[A-Z][\w-]*) has come to see you[\s\S]*?"There\'s my niece," he says\. "(\w+)\. She\'s (\d+)\./, '"There\'s my niece," says $1. "$2. She\'s $3. Nobody could start it again if we had the same grandchildren." She has come in behind him, and is reading the labels on your books. "He\'s asked me to say that I don\'t mind," she says. "I said that I would come and look first."'],
  ],
  lis_mors: [
    [/^((?:[A-Z]\S* )*[A-Z][\w-]*) is dead\. You hear it from the barber\./, '$1 is dead. His nephew puts down a box on your table, with everything in it that has to do with the quarrel, as one puts down something that has been leaking. "I never understood it," he says. "What does one do with it?"'],
  ],
  lis_vici: [
    [/When it was known that ((?:[A-Z]\S* )*[A-Z][\w-]*) could be beaten[\s\S]*?They have come to ([^,]+?)(?:, [\s\S]*?)?, and nobody wants to begin/, 'Once $1 could be beaten, everybody came who had been waiting. What was in his house is sold in the street, and they have come to $2. He is there, looking at the ground. Then somebody sees you, and they make a way for you to the front.'],
  ],
  lis_victus: [
    [/As for ((?:[A-Z]\S* )*[A-Z][\w-]*), he has gone up in the world\./, 'There is a small rest now after your name, when people say it. $1 is asked to dinners, and followed by men with petitions. Today you turn a corner, and there he is, with a dozen people behind him. The street is not wide. Everybody has stopped talking.'],
  ],
  civil_war: [
    [/^((?:[A-Z]\S* )*[A-Z][\w-]*) has crossed into Italy at the head of his legions, declaring he comes to "([^"]+)"[\s\S]*?Then there is ((?:[A-Z]\S* )*[A-Z][\w-]*)\.[\s\S]*You are a long way off/, '$1 has crossed into Italy with his legions, to "$2". The consuls raise troops in panic, and half the Senate is packing. On the other side stands $3. You are a long way off, and every man who writes wants to know which of them you are for.'],
    [/^((?:[A-Z]\S* )*[A-Z][\w-]*) has crossed into Italy at the head of his legions, declaring he comes to "([^"]+)"[\s\S]*Every man in Rome must choose\./, '$1 has crossed into Italy with his legions, to "$2". The consuls raise troops in panic, and half the Senate is packing. Every man in Rome must choose.'],
  ],
  foreign_door: [
    [/((?:[A-Z]\S* )*[A-Z][\w-]*), one of the envoys of ([^.]+)\.[\s\S]*?The company that farms the customs/, '$1, an envoy of $2, stands among your clients at first light. The toll-collectors on the frontier open every bale of his merchants, and take their toll twice over. He asks you to carry the complaint to the men who keep Caesar\'s accounts.'],
    [/What ((?:[A-Z]\S* )*[A-Z][\w-]*) asks is a word from you to a friend/, 'A foreign envoy stands among your clients at first light. His embassy has been heard once, and told to wait. What $1 asks is a word from you to a friend in Caesar\'s council, so that somebody in the room will speak for it.'],
    [/((?:[A-Z]\S* )*[A-Z][\w-]*) asks for a loan of ([^.]+?) until the revenues[\s\S]*?offers ([^.]+?)\./, 'A foreign envoy stands among your clients at first light. The embassy has been in Rome longer than anyone expected, and its money is gone. $1 asks for a loan of $2, and offers $3.'],
  ],
  familia_offer: [
    [/^A lanista from (\w+), ((?:[A-Z]\S* )*[A-Z][\w-]*), has heard that you have money\.[\s\S]*?and one of them, (\w+),[\s\S]*?the crowd already knows by name/, '$2, a lanista from $1, has a troupe of gladiators to sell, and the crowd already knows one of them, $3, by name. They would do for your own games, and be hired out for other men\'s funerals. He would keep and train them for a share of every fee.'],
  ],
  balneae_sermo: [
    [/((?:[A-Z]\S* )*[A-Z][\w-]*) of the (\w+) (?:sends the masseur off|sits down on the bench)[\s\S]*?He offers an alliance (for the elections|in the Senate)[\s\S]*?(?:sits|in the steam,) ((?:[A-Z]\S* )*[A-Z][\w-]*) of the/, 'In the steam of the warm room $1 of the $2 speaks low. He offers an alliance $3: his friends\' votes for yours. "Not a word of this," he says. Across the room, close enough to be told, is $4, the enemy of his house.'],
  ],
  balneae_strepitus: [
    [/you live inside its noise\./, 'There is a bath under your windows, and all day you live inside its noise: men with weights, the slap of the masseur\'s hand, the shriek of the hair-plucker. The philosophers say that the noise is all outside you. There is room for a bath of your own at your farm in Latium.'],
  ],
  balneae_cenipeta: [
    [/^(?:There is one bath[^.]*?\. (?=(\S+) is always in it)|You cannot shake off (?=(\S+) at the baths))/, '$1$2 is always at the baths before you. He fetches your ball out of the dust, and tells you that you wear your hair as Achilles did. He has not dined since the day before yesterday. He does not mention it. He asks what your cook is called.'],
  ],
  centumviri_brief: [
    [/^(\w+), a daughter of the (\w+), comes to your morning door/, '$1, of the $2, comes to your door with her husband. Her father married again in his last year, and left everything to the young wife, and to his daughter nothing, not even a reason. She wants to break the will before the Hundred Men, and asks you to speak for her.'],
    [/^(\w+) of the (\w+), widow of old ((?:[A-Z]\S* )*[A-Z][\w-]*),/, '$1 of the $2, widow of old $3, was left half of his estate, and his son has gone to the Hundred Men to break the will. She needs an advocate, and the whole Forum has already cast her as the wicked stepmother.'],
  ],
  decuma_offer: [
    [/the reckoning (?:of your accounts )?shows ([\s\S]+?) more than/, 'Your accounts show $1 more than at the last reckoning. Hercules takes a tenth of good fortune at his Greatest Altar, and people have begun to ask, politely, whether you will bring it.'],
  ],
  soror_sponsalia: [
    [/^(\w+(?: \w+)?), your sister, is (\d+)\.[\s\S]*?her dowry, ([\d,]+ \w+),[\s\S]*?This month two houses[^.]*\. ((?:[A-Z]\S* )*[A-Z][\w-]*), (\d+), is of the[^.]*\. ((?:[A-Z]\S* )*[A-Z][\w-]*), (\d+), has been consul[\s\S]*?And there is ((?:[A-Z]\S* )*[A-Z][\w-]*), (\d+),/, '$1, your sister, is $2, and it is for you to see her married, with a dowry of $3. $4, $5, is rich. $6, $7, has been consul. And there is $8, $9, who has sent nobody; but she met him at a wedding, and has talked of him ever since.'],
    [/^(\w+(?: \w+)?), your sister, is (\d+)\.[\s\S]*?her dowry, ([\d,]+ \w+),[\s\S]*?This month three houses[^.]*\. ((?:[A-Z]\S* )*[A-Z][\w-]*), \d+, is of the[^.]*\. ((?:[A-Z]\S* )*[A-Z][\w-]*), \d+, is of the (\w+), who have no love[\s\S]*?\. ((?:[A-Z]\S* )*[A-Z][\w-]*), \d+, has been consul[\s\S]*?And there is ((?:[A-Z]\S* )*[A-Z][\w-]*), \d+,/, '$1, your sister, is $2, and it is for you to see her married, with a dowry of $3. $4 is rich. $5 would make a peace with the $6. $7 has been consul. And there is $8, who has sent nobody; but she has talked of him ever since a wedding.'],
  ],
  season_muster: [
    [/for a season against ([^.]+)\./, 'The legion leaves its winter quarters to fight $1. The centurions are filling the posts. Where will you serve?'],
  ],
  pue_tut1: [
    [/((?:[A-Z]\S* )*[A-Z][\w-]*) has laid out eleven tablets, in a row/, 'Your guardian has laid out eleven tablets on your father\'s table, and you stand on a box. "You are the owner," says $1. "I am merely the voice. Without your hand my voice has no force. You press the ring here. And here. And there are nine more." The ring is too big for you.'],
  ],
  pue_pal4: [
    [/^There are strangers in (\w+)\'s yard/, 'Strangers are carrying the furniture out of $1\'s house, and one of them writes. $1 gets hold of you behind the gate, and pushes a cloth at you. "It\'s my mother\'s. The earrings, and a chain. It\'s all she\'s got. Put it in your house." The man who writes has turned round.'],
  ],
  tutor_lanx: [
    [/^Your old guardian ((?:[A-Z]\S* )*[A-Z][\w-]*) has sent round a slave/, 'Your old guardian $1 has sent a slave with a purse, and three denarii in it. Every year he goes over the accounts of your boyhood, and every year he finds something. It appears that he has not been sleeping. The slave has orders to wait for a receipt.'],
    [/He had it from ((?:[A-Z]\S* )*[A-Z][\w-]*)\."/, 'You are at dinner in a strange house, and the fish comes in on a silver dish. The Triton on it has a dent in his nose. You made it yourself, with a wooden sword, when you were four. "I had it from a dealer," says your host. "He had it from $1." That was your guardian.'],
  ],
  youth_love_after: [
    [/^Years have passed since (\w+) [\s\S]*?among ((?:[A-Z]\S* )*[A-Z][\w-]*)\'s attendants[\s\S]*?A note in her own hand asks/, 'Years ago $1 preferred you. Now she rides through Rome among the people of $2. A note in her own hand asks, for old times\' sake, that you speak to the praetor for a freedman of hers. $2 need not know; or he may hear of it from her, and think well of you.'],
    [/^Years have passed since (\w+) [\s\S]*?among ((?:[A-Z]\S* )*[A-Z][\w-]*)\'s attendants[\s\S]*?has heard of your elegies/, 'Years ago $1 preferred you. Now she rides through Rome among the people of $2, and he has heard your old verses to her, sung at a dinner. Great men do not like to share even the past. His friends have begun to speak of you coolly.'],
  ],
  aevi_corinthus: [
    [/^When they burned Corinth/, 'From a dead man\'s sale you have a bronze out of Corinth: a boy tying his sandal, with a hand missing. In the morning Lysis, the Greek who does your letters, stands in front of it, and has not lit the lamps. "It used to stand at the corner by the baths," he says. "We hung our cloaks on it."'],
  ],
  aevi_corinthus_2: [
    [/^A dealer has come to the house\./, 'A dealer unwraps a small bronze hand, out of a well at Corinth, with the end of a strap in it. It is yours for two hundred denarii. Or he will buy your boy with the sandal, and put the two together, for fifteen hundred. Lysis, behind you, has stopped writing.'],
  ],
  prim_paries: [
    [/^You own a house of five floors, with sixty people/, 'You own a house of five floors, with sixty people in it. A woman from the fourth puts down a child\'s ball in the middle of her floor, and you both watch it roll to the corner by the street. "It was the middle of the wall last year," she says. Your agent says that it is only plaster.'],
  ],
  prim_verbum: [
    [/^He is the first in the hall every morning/, 'The oldest of your clients once carried your grandfather\'s chair. "Priscus," your grandfather told him, at breakfast, forty years ago, "you shall lie next to me." There is one place left in the consul\'s tomb by the great road, and your cousins had thought of it for an aunt. He would like to know.'],
  ],
  hg_pons_corn: [
    [/^October\. Constantine has taken Turin and Verona[\s\S]*Senators have been invited/, 'Constantine has taken Turin and Verona, and is on the Flaminian road. Maxentius stays behind his walls, and beyond the Milvian Bridge his men are making a bridge of boats, held by iron pins. A prefect\'s clerk comes with a list: senators are invited to lend the emperor gold for the guard, for the third time this year.'],
    [/^October\. Constantine has taken Turin and Verona/, 'Constantine has taken Turin and Verona, and is on the Flaminian road. Maxentius stays behind his walls, and beyond the Milvian Bridge his men are making a bridge of boats, held by iron pins. A clerk with two guardsmen goes down your street: every free man is to give three days\' work on the ditch, or the price of three days.'],
  ],
  hg_pons_wall: [
    [/^The same day\. He has gone out\./, 'Maxentius has gone out to fight, and you watch from the wall. A brown cloud comes nearer, and then the bridge of boats opens in the middle, and men are in the water. Below you men are beating on the Flaminian Gate to be let in. The officer has gone, and the men at the windlass look up at you.'],
  ],
  hg_tab_aloud: [
    [/^This is how Rome votes\.[\s\S]*Your clients have come down/, 'At the top of a plank a clerk asks each man how he votes, and he says it out loud. A tribune called Gabinius wants it done in writing, on a slip of wood, which nobody else may read. His law is voted on today, aloud, and your clients are looking at you.'],
    [/^This is how Rome votes\./, 'At the top of a plank a clerk asks each man how he votes, and he says it out loud. A tribune called Gabinius wants it done in writing, on a slip of wood, which nobody else may read. His law is voted on today, aloud, and the man who owns your stairs stands at the foot of your plank.'],
  ],
  hg_tab_wax: [
    [/^The Field of Mars, an hour after dawn[\s\S]*The man who owns your stairs/, 'For the first time Rome votes in secret, on a slip of wood with wax on it. The man who owns your stairs is at the end of the gangway, where he always is. He will not be able to hear you today. He has put out his hand, with the palm up, and he is smiling.'],
    [/^The Field of Mars, an hour after dawn[\s\S]*Your (\S+(?: \S+){0,4}) are coming along/, 'For the first time Rome votes in secret, on a slip of wood with wax on it. Your $1 clients come along the gangway, each with his tablet flat against his chest. Nobody can make them show it, says the law. It does not say that nobody may stand here with his hand out.'],
  ],
  scaena_star: [
    [/^([^,]+), (?:the great tragedian|the tragic actor)/, '$1, the tragic actor, comes with a gift. The law shuts actors out of office, and they may plead for nobody: every one of them needs a great man behind him, to get his company hired and speak for him when he is sued. He asks you to be his.'],
  ],
  day_court_urn: [
    [/^They write, and get up one after another[\s\S]*?([A-Z]\w+ for (?:her|him), and \w+ for (?:her|him)\.)\s+She is his\./, 'Each of them drops a tablet into the jar, and the clerk reads them aloud. $1 She is his. It takes a moment to reach her. Then she asks whether she may go back and see to the fire first, and is told no.'],
    [/She is free\. She was free this morning, the law says/, 'The praetor reads it out in the voice in which he read out everything else. She is free. She was free this morning, the law says; it had only not been noticed. She asks what she has to do now, and is told nothing, and it seems to frighten her.'],
  ],
  prim_incendium: [
    [/^Two men have come into the shop/, 'Two men have come into the shop, and look up at the beams. "It is old wood," says one, sadly. "It is a bad street for fires, this." For two denarii a month they would keep an eye on it. They had kept an eye on it for your father.'],
  ],
  hg_soc_sagum: [
    [/^January\. It was at Asculum, at the games\./, 'At Asculum they have killed a praetor, and every Roman in the town. The allies are in arms, and today all Rome puts on the soldier\'s cloak. The men who did this wear the same cloak. They have the same drill, and the same oaths. In the Campus men are being written down by tribes.'],
  ],
  arcanum: [
    [/"To the man, 10\."/, 'On every Kalends, as far back as there are books, your house has paid: "To the man, 10." Nobody knows why. Your father used to say, "It is what my father did," and look round the room. This morning the man comes by the side door, in a grey cloak, and takes his money.'],
  ],
  prim_vocales_2: [
    [/^He has come to you by himself, on foot[\s\S]*?It is ([\w ,]+?), and it is by the end of the month/, 'The young man with the nose, who laughed at your accent, comes on foot when nobody is about. It all comes out in one breath: $1, by the end of the month, or it goes to his father. And he says "please" exactly like his nurse, who cannot have been from Rome either.'],
  ],
  comes_contubernium: [
    [/Your kinsman ((?:[A-Z]\S* )*[A-Z][\w-]*), who rides among (\w+)\'s friends[\s\S]*?away from Rome about (\d+) months, until ([^.]+)\./, 'Your kinsman $1 rides among $2\'s friends, and could ask him to take you to the war in his own tent, to learn it at his side. You would go at your own cost, and be away from Rome about $3 months, until $4.'],
  ],
  exsequiae: [
    [/^([\s\S]*? is his daughter), and nobody has asked her to speak/, '$1, and nobody has asked her to speak. "I used to cut his toenails," she says. "He gave me a coin for each foot." She holds out her hand, to see if it is steady. "I could have done the accounts. I used to see them lying there, wrong."'],
  ],
  contub_kin: [
    [/^(\w+(?: \w+)?), your (mother|wife), is dead\.(?=[\s\S]*The letter finds you)/, '$1, your $2, is dead. The letter finds you a month late. Someone else closed the eyes, and called the name three times.'],
    [/^(\w+(?: \w+)?), your mother, is dead\.(?=[\s\S]*You catch the last breath)/, '$1, your mother, is dead. She knew you, almost to the end. You close her eyes, and call her three times by a name that nobody else used. They carry her down to the atrium, and somebody stops the water-clock.'],
    [/^(\w+(?: \w+)?), your (wife), is dead\.(?=[\s\S]*You catch the last breath)/, '$1, your $2, is dead. It was very quick. You catch the last breath with a kiss, as the next of kin must, and call her by name three times. The body lies in the atrium with its feet to the door, and the house is quiet.'],
  ],
};
/** Sentences that say what a page says too, or what was said the last time: the rule leaves them out first. */
export const DROP = new RegExp([
  '^As (?:her|his) nearest kinsman',
  '^Your post decides how often',
  '^Small fights will be fought',
  '^Serve with the legions\\.',
  '^Gain martial experience',
  '^You have not slept, and look',
  '^He hardly knows your name',
  '^He is \\d+\\.$',
  '^The rider who brought it',
  '^You had the speech of thanks',
  '^The old portraits are',
].join('|'));
