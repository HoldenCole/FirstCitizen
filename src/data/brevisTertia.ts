// The short tellings, part three (R728): scenes whose answers speak of so much that no choice of their own sentences would
// name it all in sixty words. Each names who speaks, the thing, and the question. The same form as data/brevis.ts. A leaf.
type Way = [RegExp, string];
export const BREVIS_TERTIA: Record<string, Way[]> = {
  hg_tri_boards: [
    [/comes the head of Pompey, larger than life/, 'Pompey\'s third triumph, the first day. A thousand forts, nine hundred cities, a mountain of gold. After the boards, on a litter by itself, comes the head of Pompey, larger than life, the hair swept back as he wears it, all in pearls. It goes by at the height of your own. Nobody is sure about this one.'],
  ],
  gub_shoe: [
    [/^Domnulus went down to Narbo/, 'King Theodoric has shut up Narbo for half a year, with Domnulus in it. A boy brings his letter out through the salt marshes, in a shoe. "There is no price for wheat, sir, as there is no wheat. They say that Litorius is coming with the Huns. I would ask that he bring something with him."'],
  ],
  hg_act_door: [
    [/^Both of this year's consuls are Antony's men\.[\s\S]*?Numerius Orbius has you by the arm/, 'The consuls have gone over to Antony, and Caesar lets anybody follow who likes. "LET!" says old Numerius Orbius. "No man alive is going to give me leave to go to Brundisium! So I\'m going. Antony drinks. But he has sworn to give us the whole thing back when he has won. There\'s a ship on the ninth. Well? Are you coming?"'],
  ],
  pax_bellona: [
    [/hears them in the temple of Bellona[\s\S]*?Marcus Valerius Laevinus/, 'Envoys of Carthage ask for the peace that Lutatius made with their fathers. What did the treaty of Lutatius say? They are too young to remember. Laevinus calls them spies, and would march them to their ships under guard. Metellus answers that the man at the gates of Carthage can best judge whether they mean it.'],
  ],
  pue_greek1: [
    [/^On the fourth floor, under the tiles, there lives a Greek\.[\s\S]*?O child, I, (\w+),/, 'On the fourth floor lives a Greek, and he puts his head out as you go by with the soup. "Stay! I, $1, crowned twice at Pergamum, have eaten nothing since the day before yesterday. Bring me a bowl of that, and I shall give you the letters, all of them! What is a bowl? Gone by evening. But alpha is for ever."'],
  ],
  comes_indi: [
    [/strangest embassy Augustus' companions have ever seen/, 'Near Antioch an embassy from an Indian king is resting on its way to Caesar. The king writes in Greek that he rules six hundred others and wishes to be Caesar\'s friend. Three envoys are left of many, with tigers, which no Roman has ever seen. One of them, the holy man Zarmarus, sits and watches the fires.'],
  ],
  pax_fetiales: [
    [/Their spokesman is Hasdrubal, whom the Carthaginians call the Kid/, 'Hannibal is beaten at Zama, and Carthage asks Rome to ratify the peace. Hasdrubal speaks for her: a few men led his city astray, he says, and mercy will be Rome\'s glory. The consul Lentulus wants Africa and the end of the war for himself. Two tribunes would put the question to the people.'],
  ],
  gr_massilia_218: [
    [/^The envoys the Senate sent to Carthage after Saguntum fell/, 'The envoys are back from Spain and Gaul. Only at Massilia did the council receive them as friends. The Massiliots told them that Hannibal has bought the tribes with gold as far as the Rhône and the Alps. Publius Scipio is putting his legions on ships for Spain, where the House expects the war to be fought.'],
  ],
  lib_kin_caupona: [
    [/^It is a bill\. It is on the back of one[\s\S]*?"(\S+) to you, greeting\./, 'A letter from $1, on the back of an inn\'s bill: "The innkeeper lets me keep what I make on the cakes, and I have it in the wall. Forty-one denarii. A woman of my age costs two hundred, if she buys herself. So I am a fifth part mine. I thought that you would like to know which part. It is the feet."'],
  ],
  pax_isthmia: [
    [/^The proconsul in Greece has beaten King Philip/, 'King Philip of Macedon is beaten, and asks for peace. The decree would make every Greek free, and send Philip\'s garrisons home. The consul Marcellus wants to go on with the war. And the Aetolians say that Rome only means to keep the fetters of Greece for herself: Corinth, Chalcis and Demetrias.'],
  ],
  afr_frumentum: [
    [/Atilius is a friend of your family, and there is room on his ship/, 'Italy is starving, and only Egypt has grain. Rome is sending envoys to Alexandria with an ivory chair for King Ptolemy, to renew the friendship and to ask him for it. Atilius, one of the envoys, is a friend of your family. There is room on his ship for a young man.'],
  ],
  hg_syr_sand: [
    [/there is a tray of sand on the floor, as large as a table/, 'Syracuse has fallen, and Marcellus sends you to find Archimedes alive. A soldier comes out of a house, wiping his hand. "I told him to come along, and he said to wait, he had not finished." Inside, somebody has walked through a tray of sand with a figure in it. By the wall is a box of brass things.'],
  ],
  pue_lip: [
    [/^You have nine hairs on your upper lip\./, 'You have nine hairs on your upper lip. "A Jove, sir," says the barber. "I had your father in that chair. I had his chin in this hand. Do you want them off? Because once I have begun, sir, there\'s no end to it, it\'s every day until you die." The whole shop has turned round on its bench.'],
  ],
  colq_nisibis: [
    [/five provinces beyond the Tigris, the river for a frontier/, 'King Narseh of Persia is beaten. His envoy Apharban has called Rome and Persia the two eyes of the world, which ought not to put each other out. You ride with Caesar\'s secretary to bring the king the terms: five provinces, the river Tigris for a frontier, and Nisibis as the only market between the two empires.'],
  ],
  hg_aug_musa: [
    [/a freedman, called Antonius Musa, and he is talking/, 'Augustus is dying, and a doctor called Musa comes running down from the Palatine. "Cold water! And lettuces! They\'ve been boiling him for a month. I\'m going to put him in cold. If he dies then I\'ve killed him; I know that. How deep is your well?" It is forty feet. You have eleven lettuces, and you had plans for them.'],
  ],
  hg_as_bound: [
    [/I'm off Volusius' land, at Fundi/, 'A girl stands in your doorway with a child. "I\'m Quieta, off Volusius\' land, at Fundi. There\'s a law now, we\'re tied to it, like the cows. My husband would sooner be dead, he said, so they put irons on him. So I have run. If you take me in and he finds out, you have to give me back and pay for me."'],
  ],
  gr_hiero_216: [
    [/a Victory of gold weighing two hundred and twenty pounds/, 'King Hiero of Syracuse, Rome\'s friend for forty-seven years, has heard of the army lost by the lake. He sends wheat and barley, a thousand archers and slingers for the consuls, and a Victory of gold that weighs two hundred and twenty pounds. Let the Romans keep her for ever, his envoys tell the House.'],
  ],
  rr_agrippa: [
    [/a Cynic called Diogenes has stood up before the full benches/, 'King Agrippa is in Rome again, and Caesar is giving him the rank of a praetor. His sister, Queen Berenice, lives on the Palatine with Titus as if she were his wife. Rome talks of nothing else. In the theatre a Cynic has stood up before the full benches and denounced the pair of them.'],
  ],
  hg_bib_land: [
    [/^May\. There is a second law now/, 'Caesar\'s second law gives land in Campania to twenty thousand fathers of three. The other consul is watching the sky, so that no vote is lawful; the queue goes twice round the Basilica all the same. Your neighbour has washed his two children. His wife expects the third next week. Do you happen to know of a third, for the morning?'],
  ],
  comes_herodes: [
    [/Men of Gadara have come too/, 'In Syria Augustus hears the men of Gadara, a Greek city that he gave to King Herod of the Jews. They accuse the king of violence and plunder, and of pulling down their temples. Herod does not answer them. He sits beside Caesar while they speak, and his friends watch who is listening.'],
  ],
  comes_nilus: [
    [/Antinous is gone, and his body is found in the river/, 'On the Nile, one morning, young Antinous is gone, and his body is found in the river. He fell in, Hadrian writes; others say that he gave his life to lengthen Caesar\'s. Hadrian weeps, and does not hide it. He means to found a city in the young man\'s name, and at night he looks for a new star.'],
  ],
  comes_vallum: [
    [/^Hadrian has crossed to Britain/, 'In Britain you ride with Hadrian and his surveyors along the line of a wall, eighty miles from sea to sea. To the north are the Caledonians, who have never been beaten for long. At dinner there is other talk: his secretary Suetonius has been too familiar with the Empress, and Hadrian has heard of it.'],
  ],
  idom_son_charged: [
    [/^Envoys from Macedonia have come to Rome with a complaint against your son ((?:[A-Z]\S* )*[A-Z][\w-]*)\./, 'Envoys from Macedonia accuse your son $1, and heir, of taking money from their cities. They want judges named by the Senate. But he is in your power, and by the oldest custom a father may hear such a charge himself, at home, before kinsmen and friends. Whom will you call to sit with you?'],
  ],
  urbs_capta: [
    [/open(?:s|ed) its gates\. Its elders come out bareheaded[\s\S]*?put the people at ([\d,]+) head, at (\d+) \w+ a head/, 'A stronghold has opened its gates, and its elders wait before you with olive branches. A town that yields before the ram is spared, by custom; your soldiers think that they have earned it. The dealers offer cash for $1 people, at $2 a head. Marcellus wept on the walls of Syracuse before he let his men in.'],
  ],
  pue_tut5: [
    [/^It is late\. ((?:[A-Z]\S* )*[A-Z][\w-]*) has fallen asleep over your accounts/, 'Your guardian $1 has fallen asleep over your accounts, and has a column of ink on his face, backwards. "They will be yours soon," he says. "I ought to be glad. I find that I shall not know what to do with my evenings. That is a ridiculous thing to say to a boy. Did you want something?"'],
  ],
  edge_thule: [
    [/^The battle at the Graupian mountain is won/, 'The Caledonians are beaten. Agricola marches the army south through the land of the Boresti to take hostages, and sends the fleet round the north of Britain, where no Roman ship has been, to learn whether it is an island, and what other islands there are. The prefect needs officers with steady heads. Will you come?'],
  ],
  gr_fides_191: [
    [/Glabrio sent for a chain and an iron collar/, 'The Aetolians, who brought King Antiochus into Greece, have given themselves "into the faith of the Roman people", and thought that it meant mercy. The consul Glabrio told them that it meant surrender, and sent for a chain and an iron collar for their envoy. The fathers are asked to approve what he has done.'],
  ],
  stone_theatre: [
    [/An architect from Greece has brought you drawings/, 'An architect from Greece brings you drawings of a stone theatre for forty thousand. The ancestors allowed Rome none, for fear that it would make the people soft, and the last one was pulled down half built. He has a suggestion about the Fathers: put a temple at the top of the seats, and the seats become its steps.'],
  ],
  episc_hearing: [
    [/^((?:[A-Z]\S* )*[A-Z][\w-]*), who has the land next to yours, says[\s\S]*?wants ([\d,]+ \w+) for it\.[\s\S]*?He is your own bishop/, '$1, your neighbour, says that your men moved the boundary stones and cut his wood. He wants $2. He has not gone to the city prefect but to the bishop, as Constantine\'s law allows, and after that hearing there is no other. He is your own bishop: you take the bread from his hand every Sunday.'],
  ],
  pue_greek3: [
    [/^The nail where his Homer hangs[\s\S]*?says (\w+)\./, 'The nail where $1 hangs his Homer is empty. "He is visiting a man called Hylas, at the Three Purses, until I have eighteen denarii. It does not matter! I have it here," and he taps his forehead. He starts on the ships there and then, gets as far as Crete, and cannot find the next one. He is frightened.'],
  ],
  mig_refugium: [
    [/They are Aedui, whom the Senate has called brothers/, 'A Gallic noble, mud to the knees, stands at your tribunal. Behind him are families of the Aedui, whom the Senate calls brothers, with their carts and cattle. The Germans of Ariovistus have taken their land. They have nowhere to turn but Rome. The Province is yours to open or to close.'],
  ],
  comes_sucro: [
    [/in the camp on the river Sucro eight thousand Roman soldiers/, 'While Scipio lay ill, eight thousand unpaid soldiers drove out their tribunes, and Indibilis took up arms. Now the mutineers have come in for their pay. Tonight Scipio tells his friends what will happen: in the morning the army that is to march against Indibilis will close round them, and thirty-five men, the ringleaders, will die.'],
  ],
  comes_longinus: [
    [/^Decebalus has played an old trick\./, 'King Decebalus of Dacia asked Longinus, a consular, to come and talk terms, and seized him. Longinus has told him nothing. Now the king\'s envoy names his price for the life: all the country back to the Danube, and every denarius that the war has cost him. Trajan asks his friends what he should answer.'],
  ],
  belli_hospes: [
    [/unpicks the lining of his cloak: a letter from (\S+), your guest-friend among the ([^,]+),/, 'A trader unpicks a letter from the lining of his cloak. It is from $1, your guest-friend among the $2. His own people watch his house because of you, and the legions are burning the villages round it. Silver and a ship could bring him out to Rome. A letter to the general could spare his estates.'],
  ],
  pue_r_pal: [
    [/^There is somebody to see you\.[\s\S]*?It is (\S+)\. (?:His|Her) hands are blue/, 'It is $1, come from Ariminum in somebody else\'s good cloak, with hands blue to the wrist. "You said you\'d send for me. I used to tell them, at the pits. They\'d say, has he sent yet? Every day, it was quite a good joke. And I thought, well, perhaps he sent, and it got lost. Did it get lost?"'],
  ],
  comes_caledonia: [
    [/^Severus has taken the army north of the wall/, 'Severus is carried through Caledonia in a litter, for his gout is bad. The enemy does not stand and fight. They leave cattle in the open, and fall on the foragers from the woods. Today a herd is grazing below the line of march, and the quartermaster is calling for volunteers.'],
  ],
  dr_diviciacus: [
    [/^A Gaul with a gold torque at his neck is in Rome/, 'Diviciacus is in Rome, first man of the Aedui, and a druid. The German king Ariovistus has beaten his people and taken their children as hostages. He alone has sworn no oath, and he begs for help, though Gauls once burned Rome. Cicero, with whom he lodges, says that he reads the flight of birds.'],
  ],
  hg_act_shore: [
    [/^He went after her\. That was a week ago\./, 'Antony has sailed after his queen to Egypt, and left nineteen legions on the shore. This morning their general was gone too, and the centurions are at the gate, asking Caesar\'s heralds for land. There is one ship left. Old Orbius sits on your chest of clothes. "I was to be praetor," he says. "I don\'t know what I shall tell my wife."'],
  ],
  hier_aelia: [
    [/^Jerusalem has been a ruin since Titus burned it/, 'Hadrian is building Jerusalem again, as a Roman city. On the hill where the Jews\' Temple stood there is to be a temple of Jupiter. This morning they plough the furrow for the walls. The Jews watch from the slopes and say nothing. Their smiths were ordered to make arms for the legion, and the first carts have come in.'],
  ],
  vis_ptolemy6: [
    [/^King Ptolemy of Egypt, whom the Greeks call Philometor/, 'King Ptolemy of Egypt, driven out by his brother, has come into Rome on foot, in a shabby cloak, with three slaves. He would not take the horse and the diadem that a friend brought him. He has a room under the roof in a painter\'s house, and no officer of Rome has come to greet him.'],
  ],
  expositio_dies: [
    [/^A letter from ((?:[A-Z]\S* )*[A-Z][\w-]*) reaches you far from Rome\. The child, ((?:[A-Z]\S* )*[A-Z][\w-]*), was born[\s\S]*?It is a second daughter[\s\S]*?Your freedwoman Tyche/, 'A letter from $1 reaches you far from Rome. The child is born, a second daughter, and the naming day is at hand. What is to be done? A father may refuse a child; a slave carries it before dawn to the milk column. Your freedwoman Tyche, a widow without children, would take her as her own.'],
  ],
  comes_thalamegos: [
    [/he is sailing up the Nile with the queen in her great state barge/, 'The war in Egypt is over. Instead of going home, Caesar is sailing up the Nile in the queen\'s great barge, with four hundred ships behind, past temple after temple. There is feasting every night. The soldiers have begun to grumble: there is talk of going on to Ethiopia, and they will not.'],
  ],
  comes_signum: [
    [/^Trajan is taking the strongholds of Decebalus/, 'In a mountain fort of King Decebalus the soldiers have found a lost Roman standard, prisoners in chains, and the engineers whom Domitian once lent the king, who built his engines for him. And a rider comes: the governor of Moesia has taken a stronghold with the king\'s own sister in it.'],
  ],
  comes_iazyges: [
    [/^The Iazyges, whose king Zanticus came into the Roman camp/, 'The Iazyges, beaten four years ago, ask to be freed from some of the clauses of their peace with Rome. They want above all the road through Dacia, to trade with the Roxolani. Marcus needs them against the Quadi, and is minded to grant it. Their envoys look round the council for a friend.'],
  ],
  comes_tiara: [
    [/^The war is over\. Tigranes II, King of Kings/, 'Tigranes, King of Kings, has come to Pompey\'s camp to give himself up. He had to leave his horse at the gate. Now, before the whole army, the old king takes off his tiara, to lay it at Pompey\'s feet and throw himself down after it. His son, who went over to Rome this summer, is watching.'],
  ],
  rr_pharasmanes: [
    [/^King Pharasmanes of Iberia, who would not come/, 'King Pharasmanes of Iberia, whose gift of gold cloaks Hadrian put on criminals in the arena, has come to Rome after all. Antoninus will let him sacrifice on the Capitol and set up his statue on horseback. Today Caesar and the Senate watch the Iberian lords at their exercises.'],
  ],
  libera_legatio: [
    [/^the city of (\S+) owes you ([\d,]+ \w+) on the loan/i, 'The city of $1 owes you $2, and its council sends letters instead of money. A friend offers to have the Senate make you a legate, with lictors, an escort and free mules, and no duty but your own business. Half the House has done it. The old men say that a legate should serve the Republic.'],
  ],
  hg_cap_hill: [
    [/^They come up the slope at mid-morning without a general/, 'Vitellius\' men storm the Capitol. Sabinus has had the old bronze statues piled in the gateway for a wall, but they get in over the roofs, and the temple burns. Sabinus stands in the court with his sword on, and does not fight, and does not go. Round you people are taking off anything with a purple stripe on it.'],
  ],
  aevi_vilicus: [
    [/^Opiter has run the farm for (\w+) years\.[\s\S]*?forty-one of them/, 'Opiter has run your farm for $1 years, and everybody took him for a slave. But a clerk at the levy has found him on the roll: born free, never served, and well on in age. "I had thought that they would have stopped looking," says Opiter. The officer gives him two days. He brings you the keys, forty-one of them.'],
  ],
  pue_bro3: [
    [/^There is a man at the back door with a gold tooth\.[\s\S]*?He gives (\S+) a push/, 'A dealer in boys is at the back door. "Nine hundred," he says to the steward. "I\'ve got a lady at Cumae who wants one to read to her." He gives $1 a push under the chin, to make him look up. "What do you say, my dear?" Nine hundred is a lot of money. Your guardian has been sent for.'],
  ],
  comes_battarius: [
    [/^At Carnuntum Marcus sits from morning to night/, 'You sit in Marcus\' council at Carnuntum. The Quadi ask for peace: they will give back thirteen thousand captives, and want to trade. A boy of twelve, Battarius, a chief\'s son, promises alliance and asks for money. A chief named Tarbus asks for money too, and threatens war if he does not get it.'],
  ],
  tst_gabinia: [
    [/^The pirates have burned the fleet at Ostia/, 'The pirates have stopped the grain ships, and bread is dear. The tribune Gabinius proposes a law to give one man the whole sea for three years, with every ship that he asks for. Everyone knows that he means Pompey. The House is against it almost to a man, and Catulus will speak. The people will vote it all the same.'],
  ],
  edge_philae: [
    [/^Alexandria has fallen after a siege of eight months/, 'Above the First Cataract Rome holds a strip of fields that pays little and costs a great garrison. At Philae, on the terrace of Isis, Diocletian lays out his plan: give up the strip, settle the Nobatae there against the Blemmyes, and pay both peoples in gold to leave the Romans alone. He asks what his officers think.'],
  ],
  afr_syphax: [
    [/^A letter from the Scipios in Spain is read to the House\./, 'The Scipios write from Spain: King Syphax of the Numidians has quarrelled with Carthage, and they have promised him Rome\'s friendship. He asked for one centurion, to teach his men Roman drill, and Statorius has stayed with him. The consul asks the House whether it will stand by the Scipios\' promise.'],
  ],
  hg_cap_dagger: [
    [/^The eighteenth of December\./, 'Vitellius has come down from the palace, weeping, to give up the empire, and the crowd shuts the road and sends him back. Vespasian\'s brother Sabinus has gone up the Capitol with whoever was near him, his children too. There has been fighting. It is raining so hard that anyone can walk up, and people are doing it.'],
  ],
  cst_club: [
    [/^Festus from the next room is dead\./, 'Festus from the next room is dead, the cook\'s mate, and he has made you his heir: a cloak, a set of dice, and the business of his stone. The burial club has paid for it. The mason has a horseman ready, riding down a hairy man. "How many years had he?" he says. "I put thirty-five, if they don\'t know."'],
  ],
  hg_fin_fourth: [
    [/^You were to march this morning\./, 'Pharsalus. Pompey has seven thousand horse on one wing, and you have one thousand. Caesar hides a fourth line, three thousand men, and wants officers behind the horsemen who will not lose their heads. In front an old centurion, Crastinus, steps out of the ranks. "General," he calls, "you\'ll thank me today, alive or dead."'],
  ],
  colq_bridge: [
    [/^Lucius Vitellius, legate of Syria/, 'On a bridge of boats over the Euphrates the King of Kings has made his peace with Vitellius, legate of Syria, and handed over his son Darius as a hostage. Herod Antipas feasts them both. You stand among the legate\'s companions, and see that Antipas\' courier is already saddling a horse for Rome.'],
  ],
  gr_achaios_plea: [
    [/^A letter comes from Tritaea, from Stratius/, 'A letter from Stratius, the Greek who lived in your house as a hostage. The League has gone to war with Rome, and two armies are marching on it. Half the cities never wanted the war, he writes. By the salt you ate together he asks you to speak for the cities that will be left when it is over.'],
  ],
  regcons_jugurtha_numantia: [
    [/^Jugurtha, the nephew of King Micipsa/, 'Jugurtha, a prince of Numidia, serves with you before Numantia: young, handsome, the first to every danger. Tonight he asks you plainly about what the young nobles in the camp keep telling him: that at Rome everything is for sale, and that his uncle\'s kingdom will go to the man who pays the right Romans for it.'],
  ],
  comes_semnones: [
    [/^Twenty thousand Roman soldiers are quartered in forts/, 'With twenty thousand Romans quartered on them, the Quadi can neither pasture their herds nor work their fields. Now the whole people means to slip away north by night, with wives and carts. Marcus means to shut the roads: he wants to punish the men, not to take an empty country. His officers would rather fall on them on the march.'],
  ],
  gg_stands: [
    [/A family from Tibur has come in on a cart[\s\S]*?((?:[A-Z]\S* )*[A-Z][\w-]*) looks tired\. It was his law/, 'The allies are citizens, by $1\'s law. A family from Tibur has come in on a cart to see it cut in bronze. The consul Fannius only asks questions: will there be a place for you at the games now? How long is the queue for corn? And Drusus, the Senate\'s own tribune, has twelve colonies to give away.'],
  ],
  dr_anguinum: [
    [/^Caesar is hearing cases himself in the Forum/, 'You stand at Claudius\' tribunal in the Forum. A Gaul, a Roman knight, has been searched, and in his toga is a thing like a small apple, pitted with cups: a druid\'s egg, the charm that wins lawsuits. Claudius has forbidden the druids\' religion. The knight goes grey. Caesar looks at the egg with great interest.'],
  ],
  comes_rex: [
    [/^Hasdrubal, Hannibal's brother, has been beaten at Baecula/, 'After the victory at Baecula the chiefs of Spain crowd round Scipio\'s tent and hail him as their king, again and again. He has the herald call for silence. Among the prisoners stands a Numidian boy, Massiva, a prince\'s nephew, who rode into his first battle against his uncle\'s wishes. He is not afraid.'],
  ],
  comes_limes: [
    [/^On the German frontier Hadrian lives as his soldiers live\./, 'On the German frontier Hadrian marches twenty miles in full armour, eats bacon and sour wine, and has the officers\' gardens and dining rooms pulled down. He is building a palisade, mile after mile through the forest. Today envoys of the Germans come to ask Caesar to recognise the king whom they have chosen.'],
  ],
  limes_kin: [
    [/calls your name in your mother's tongue: (\S+), of your mother's kin/, 'The Dacians are Rome\'s enemies again. At dusk a rider comes to the ford below your farm and calls your name in your mother\'s tongue: $1, of your mother\'s kin, who rides with King Decebalus. Will you speak with him? The officers on your bank of the river are watching.'],
  ],
  colq_ganna: [
    [/^Two strangers have come to Domitian/, 'From beyond the Rhine King Masyus has come to Domitian, and with him Ganna, a virgin to whom the Germans say the gods have given the gift of seeing what is to come. At the reception the seer is looking at you. Domitian has killed a senator over a horoscope, and he fears the hour that was once foretold him.'],
  ],
  colq_persae: [
    [/^Envoys of Shapur, King of Kings/, 'Envoys of the King of Persia have come with gifts and words of friendship. Constantine means to outdo them, and to send a letter in his own hand. You have heard it read: at the end he commends to the king\'s care the Christians who live in Persia, as if they were his own people.'],
  ],
  comes_isthmus: [
    [/^At the Isthmian Games Nero stands up/, 'At the Isthmian Games Nero proclaims that all Greece is free, and shall pay no tribute. The Greeks weep, and shout his name. The next day he breaks the ground for a canal through the Isthmus with a golden mattock, and carries the first basket of earth away on his own shoulders. The council of Corinth looks on.'],
  ],
  comes_edessa: [
    [/^Trajan comes down into Mesopotamia, and at Edessa/, 'At Edessa King Abgar meets Trajan at last, and begs pardon for coming late. He was afraid. He brings two hundred and fifty horses, armour, and sixty thousand arrows. It was his son Arbandes, a favourite of Trajan\'s, who talked him round. At the king\'s dinner Arbandes dances one of his country\'s dances.'],
  ],
  vis_zenobia: [
    [/^Aurelian's triumph fills the city/, 'Aurelian\'s triumph fills the city: elephants, Goths with their hands bound, envoys of the Persians with their gifts. On foot before her own chariot comes Zenobia, Queen of Palmyra, who took Egypt from Rome. She is so loaded with jewels that she can hardly walk, and her chains are of gold.'],
  ],
  damnatio: [
    [/^Geta is dead, and the Senate has voted that he never was/, 'Geta is dead, and the Senate has voted that he never was. Senators who praised him a month ago go up ladders to pull his shields down. Masons cut his name out of every stone. Over the door of the shrine that your family restored stands an inscription that thanks him for his help.'],
  ],
  centumviri_claque: [
    [/^In the middle of the Basilica, as openly/, 'In the Basilica a contractor is signing up young men at three denarii a head, to applaud whatever speech they are told to. For your next case he will fill the benches behind you with a hundred voices. The older advocates say that oratory is dead. The younger ones all hire him.'],
  ],
  nuptiae_deductio: [
    [/^At dusk ((?:[A-Z]\S* )*[A-Z][\w-]*) comes for her and, in memory of the Sabine women/, 'At dusk $1 comes for her, and takes her from her mother\'s lap with a show of force, as the custom is. Boys walk before her with torches, and the young men sing the verses, which are filthy. He offers her fire and water. "Where you are Gaius, I am Gaia." Before the door shuts you have one moment with her.'],
  ],
  scaena_riot: [
    [/the men of (\S+) and the men of (\S+)\. /, 'You preside at the games. Two dancers have come on, $1 and $2, each with a block of seats that chants for him. One is applauded too long, and the others begin to whistle. Then the cushions fly, then fists, then the benches come up. There are soldiers at the doors. The whole theatre is looking at your chair.'],
  ],
  adoptio_rogata: [
    [/^((?:[A-Z]\S* )*[A-Z][\w-]*) writes to you in his own hand[\s\S]*?head of the (\S+) and[\s\S]*?He asks for ((?:[A-Z]\S* )*[A-Z][\w-]*), your (\w+) son, aged (\d+)/, '$1, head of the $2, has no son, and writes to you in his own hand. He asks for yours: $3, your $4 son, aged $5. By the old rite you sell the boy three times before five witnesses, and he is out of his father\'s power, a $2 in law, and no longer yours.'],
  ],
  adoptio_vacua: [
    [/^No son of yours is left in your house\. ((?:[A-Z]\S* )*[A-Z][\w-]*) lives, but[\s\S]*?if ((?:[A-Z]\S* )*[A-Z][\w-]*) will part with the heir/, 'No son of yours is left in your house. $1 lives, but you gave him away, and in law he is the son of $2. The rite that took him could give him back. Paullus once gave away two sons and lost the other two, and told the people that he bore it; and his house ended with him.'],
  ],
  imper_foundling: [
    [/the children the Greeks call threptoi[\s\S]*?a young woman named (\S+), has proved/, 'A governor asks for a ruling. In his province children who are left out to die are picked up, and raised as slaves. A young woman named $1 has proved that she was born free. The man who raised her will let her go only if she repays the cost of her keep for twenty years.'],
  ],
  cann_reditus: [
    [/^The Senate has decided what is to be done with the men who lived through Cannae/, 'The fathers have decided. The men who lived through Cannae go to Sicily, and serve there until Hannibal is out of Italy, with no leave and no discharge. The young horsemen go with the foot, and nobody has asked whose sons they are. A slave of the consul\'s brings the summons to your door.'],
  ],
  comes_stagnum: [
    [/^New Carthage has fallen in a single day/, 'New Carthage fell in a day. Neptune promised his help in a dream, Scipio told the men, and five hundred of them waded through the lagoon to the wall. Now two men claim the crown for being first over it: a centurion of the legion, and a marine of the fleet. The two camps are close to blows. Scipio asks his friends.'],
  ],
  comes_carthago: [
    [/^Zama has been fought and won/, 'Hannibal is beaten, and envoys of Carthage are in Scipio\'s camp to ask for terms. In his council everyone\'s blood is up: raze the city, they say. But the siege would last for years, and the consul hopes to be sent out to take the war over. Scipio looks round the tent for an answer.'],
  ],
  comes_caucasus: [
    [/^Pompey has followed Mithridates into the Caucasus/, 'Pompey has broken the Iberians of the Caucasus, and then the Albanians, sixty thousand of them, dressed in skins. Among the spoils are shields such as the Amazons are said to carry. Now Albanian envoys are coming to ask for peace, and the soldiers march on toward the Caspian. The guides talk of nothing but snakes.'],
  ],
  comes_amisus: [
    [/^At Amisus gifts have come in from Pharnaces/, 'At Amisus King Pharnaces has sent Pompey the body of his father, Mithridates, to show that he is really dead. Pompey will not look at it. He admires the armour instead. You have heard what he has not: that the dead king\'s sword-belt has been stolen and sold, and his tiara given away in secret.'],
  ],
  dac_thesaurus: [
    [/^A Dacian noble taken in the mountains/, 'Bicilis, once the companion of King Decebalus, is a prisoner, and knows you. He says that he knows where the king\'s gold is: in a pit under the bed of the river Sargetia, with the river let back over it. The men who dug it were killed. He will show the place, and wants his life for it.'],
  ],
  gr_bill: [
    [/^The new tribune ((?:[A-Z]\S* )*[A-Z][\w-]*) speaks from the Rostra/, '"The men who fight and die for Italy have nothing but the air and the light," the new tribune $1 tells a packed Forum. His bill would take back public land held above 500 iugera and share it among the poor. Half the Senate holds such land. Your friends are watching to see where you stand.'],
  ],
  han_election: [
    [/they have made Gaius Terentius Varro consul/, 'The people have made Varro consul, a butcher\'s son who promises to finish Hannibal the day he sees him. To hold him back the nobles have given him Paullus for a colleague, a careful man of the old school. They are to have eight legions, the largest army Rome has ever raised, and the young men of every great house are going.'],
  ],
  hg_tem_wall: [
    [/^May\. Four legions sit before Jerusalem/, 'Four legions sit before Jerusalem. The engines of the Tenth throw stones of a talent\'s weight, and the ram is at the first wall. Below the towers a man in a Jewish cloak and Roman boots calls up to the defenders to think of the Temple. It is Josephus, who came over to us. They are throwing things at him.'],
  ],
  hg_tem_triumph: [
    [/^June\. The emperor and his elder son slept last night by the temple of Isis/, 'The triumph over the Jews. Men carry past a table of gold, a lampstand with seven branches, and last of all a roll, which is their law. Now the procession has halted. In a corner of the Forum they are putting a rope on a man called Simon, and everyone waits for word that he is dead.'],
  ],
  hg_tem_upper: [
    [/^September\. The last of the city was the upper town/, 'Jerusalem has fallen, and its walls are coming down. From a platform in the old camp Titus thanks the army. A list is read out, and as each man\'s name is called he comes up, and Titus gives him a crown of gold, or a little spear, and speaks to him as if he knew him. They are getting near your letter.'],
  ],
  hg_gal_narbo: [
    [/^August, at Narbo, on the road to Rome/, 'The Senate has sent Galba wagons from Nero\'s palace, with gold plate and silver beds. He has put it all in a barn, and gives the senators their dinner off camp plates. Somebody promised the soldiers money in his name. This evening the new emperor\'s answer goes round the fires: "I choose my soldiers. I do not buy them."'],
  ],
  hg_pons_gate: [
    [/^The twenty-ninth of October\. Maxentius has been got out of the mud/, 'You march into Rome behind the head of Maxentius, on a spear. They shout for Constantine from the windows. At the slope of the Capitol, where every victor has gone up to thank Jupiter, there is a moment, and a muttering, and he goes on past. An old man by the road has seen it. "Where is he going?" he says to you.'],
  ],
  hg_mar_tolenus: [
    [/^Early summer, on the Tolenus[\s\S]*in the lower camp, with the legate/, 'You are in the lower camp with the legate. The consul has the upper one, and would not listen to him. In the morning a shield comes down the river, and then men, so many that they catch on the piles of your bridge. If the enemy is up there killing these, says the legate, he is not at home. The trumpets blow for crossing.'],
    [/^Early summer, on the Tolenus/, 'You are in the lower camp with old Marius. The consul has the upper one, and would not listen to him. In the morning a shield comes down the river, and then men, so many that they catch on the piles of your bridge. If the enemy is up there killing these, says Marius, he is not at home. The trumpets blow for crossing.'],
  ],
  hg_mar_asculum: [
    [/^November, a year later\. Asculum/, 'Asculum has opened its gates to Pompeius Strabo. In a temple the enemy\'s general had dined with his friends on top of his own pyre, and had them light it. The cups are still there. Outside the people are driven on to the road with what they have on. All the rest is for sale, for the general\'s profit.'],
  ],
  hg_med_numantia: [
    [/^There is a wall round the town now\. It is ours/, 'You are a prisoner in Numantia, on a roof, and round the town is Scipio\'s wall. They boil hides now; the old woman who guards you gives you as much as she has herself. This morning their envoys came back from Scipio and said that he wanted everything, and the people killed them. "You know him," she says. "Is it true?"'],
  ],
  mates_door: [
    [/((?:[A-Z]\S* )*[A-Z][\w-]*), called (\w+), and you did (\w+) years in the same tent[\s\S]*?He is ([\w ]+?) short of the ([\d,]+)/, 'At your door, cap in hand, is $1, called $2, who did $3 years with you in the same tent. "I was not going to come. Then I thought, who else is there that I could tell?" He has found the place for the cookshop. It has the two benches. He is $4 short of the $5.'],
  ],
  hg_bed_field: [
    [/^His generals told him to wait\. His brother told him to fight/, 'Otho has stayed behind, and his army has met the army of Vitellius on a road built up above the fields. The baggage carts are in among the companies. Nobody can see twenty yards for the vines. On open ground by the river our First, made up of sailors out of the fleet, has just taken an eagle.'],
  ],
  hg_bed_night: [
    [/^The Danube has declared for Vespasian/, 'You fight the army of the Rhine in the dark, for Vespasian. About midnight it stopped, and one of them gave you half a loaf across a ditch. Now it has begun again. They have an engine on the road that opens up your line from end to end. Then the moon comes up behind you, and they throw at your shadows.'],
  ],
  hg_as_prices: [
    [/^Your barber is called (\S+), and he talks/, '$1 the barber has done half your chin. "Two nummi! It\'s on the emperor\'s list. If I ask for three they cut off my head. My head! For a beard! And oil is on the list as well, and there\'s none to be had at that!" You have always paid him four. He looks at the door, and waits for you to say something.'],
  ],
  hg_as_chisel: [
    [/^The stone stands at the corner of the market/, 'Constantine has had his son Crispus killed, and no one is told why. The names are to come off the stones. The mason is up a ladder. "You," he says. "Can you read? I can\'t. I do leaves. If I take off the wrong one, that\'s the emperor\'s, and then it\'s me. It\'s this long one, isn\'t it? Only tell me where he starts."'],
  ],
  hg_arc_face: [
    [/^July, and Constantine has come to keep his twentieth year in Rome[\s\S]*You were on the ladder/, 'Constantine would not go up to the Capitol today, and the people shouted at him, and boys hit his statue in the face with stones. The whole forehead is broken, say his people, very angry; they tell him what ought to be done to Rome. Then he catches sight of you. "You were on the ladder," he says.'],
    [/^July, and Constantine has come to keep his twentieth year in Rome/, 'Constantine would not go up to the Capitol today, and the people shouted at him, and boys hit his statue in the face with stones. The whole forehead is broken, say his people, very angry; they tell him what ought to be done to Rome. Then he catches sight of you.'],
  ],
  hg_tib_masks: [
    [/^September\. Drusus is dead, Caesar's only son/, 'The funeral of Caesar\'s son Drusus. The forefathers are lining up in their wax faces, but Romulus has sat down and cannot get up. The undertaker holds out the mask to you. "You would only have to walk, and sit down in front. And you don\'t speak. Please."'],
  ],
  hg_tib_ropes: [
    [/^The eighteenth of October, in the afternoon\. There was a letter from Caesar/, 'Sejanus fell this morning, and there is not a man in the street who ever liked him. They pull his statues past on a rope, the cobbler too. Your baker is on a stool before his shop, The Prefect, with Sejanus painted over the door. He has a pot of paint and does not know where to begin.'],
  ],
  hg_tib_book: [
    [/^March\. Cremutius Cordus wrote a history/, 'Cremutius Cordus praised Brutus in his history, and it was found to be treason. He is dead, and now his books are to be burned. Two public slaves are at your door with a handcart. Their list is right: you have all eleven rolls. "It\'s only the Cordus," says one. "You can keep the others."'],
  ],
  throne_gate: [
    [/^(\S+) legions have stopped in the road behind you/, '$1 legions have stopped in the road behind you, because you have stopped, and you have stopped because of a line. No man may cross it at the head of soldiers with swords on. Under the arch wait the consuls in their togas, the priests and the Senate. They are not looking at your face. They are looking at your cloak.'],
  ],
  cst_strength: [
    [/^Every so often the legate has to tell the governor how many men he has/, 'You help the clerk to count the men on the wall for the governor. Of seven hundred and fifty-two, two hundred and sixty-five are fit to fight; ten have eye trouble. And there is one over. A man called Ianuarius draws his barley every month, and signs for it with a cross, and nobody can remember him.'],
  ],
  hora_cicero: [
    [/^There is a silver dish on the table by the window/, 'Cicero has seen you looking at a silver dish. It says Marcus Tullius, and then there is a chick-pea, with the cleft in it. "All my friends had told me to be called something else. One does not elect a vegetable. I said that I would make them forget Scaurus and Catulus for it." He is waiting. What do you say?'],
  ],
  hg_act_water: [
    [/^Antony is gone\. He went after the queen/, 'Antony has fled from Actium, and it is getting dark. You stand in the bows with a lamp; the sea is full of people. "I can\'t swim! I told them!" It is old Orbius, on a hen-coop, without his shoes. "Oh, good gods. It\'s you." Behind him are nine or ten others. Beyond them an empty ship is afloat, with a gilded stern.'],
  ],
  hg_res_name: [
    [/^The sixteenth of January\. It has all been arranged/, 'The House wants a new name for Caesar. He would like Romulus; but Romulus was a king. Then Plancus is up, who once danced for Antony as a sea-god, painted blue. "Augustus! Oh, what a WORD! We say it of everything holy! Has anyone, anywhere, got a better?"'],
  ],
  hg_res_door: [
    [/^They gave him the name yesterday, and in the night the river came up/, 'The river is over the low streets, with boats on it, and a woman with two goats on a roof. What are they to call him now, your callers ask? "I said Caesar to a fellow, and he looked at me as if I\'d spat." And a tribune wades past, making everybody swear to die with Augustus. He has got old Orbius against a wall.'],
  ],
  hg_aug_ring: [
    [/^June\. He is dying\./, 'Augustus is dying, and you are in the room. Everybody tries not to look at young Marcellus, his daughter\'s husband. He works the ring off his finger and holds it out, past Marcellus, to Agrippa. The doctors wait in the passage. Then his eyes come to you. "You said, Let him," he says. "You see that I am coming to it."'],
  ],
  hg_tri_wall: [
    [/^June\. Pompey has no army now[\s\S]*There is a crowd, and people are selling/, 'For the land of Pompey\'s soldiers the tribune Flavius has put the consul Metellus in prison, and Metellus has summoned the Senate to him there. Flavius sits across the door. So they have made a hole in the wall. An old man with a purple stripe goes in on his hands and knees, and the crowd gives him advice.'],
    [/^June\. Pompey has no army now/, 'Pompey sits and says nothing. For his soldiers\' land the tribune Flavius has put the consul Metellus in prison, and Metellus has summoned the Senate to him there. Flavius sits across the door. So they have made a hole in the wall. An old consular goes in on his hands and knees. The next in line is you.'],
  ],
  altar_victory: [
    [/^The emperor has come to Rome for the first time in his life/, 'The emperor is in Rome for the first time in his life. In the Forum of Trajan he stopped and stared. Then he gave an order: the Altar of Victory, where senators have burned incense for nearly four hundred years, is to be carried out of the Senate house. The old senators look at one another.'],
  ],
  adulatio_gauls: [
    [/^The Princeps is censor, and the chiefs of Gallia Comata/, 'The chiefs of Gaul ask for seats in this House. The old houses are against it: Italy, they say, can fill her own Senate. Claudius rises and reads a long speech. His own forefather was a Sabine. "Everything, Fathers, that is now held most ancient was once new." The consul asks for opinions.'],
  ],
  hg_act_music: [
    [/^The last night of July, at Alexandria/, 'The last night at Alexandria. Caesar\'s tents are outside the eastern gate. Past midnight you all hear music in the street, pipes and laughing, as of the god at his feast. It goes toward that gate, and then it is not there. Nobody has seen a soul. "That\'s for me," says Antony. "He\'s gone over too."'],
  ],
  tutor_testamentum: [
    [/^((?:[A-Z]\S* )*[A-Z][\w-]*), who was your guardian, is dead\.[\s\S]*?it comes to ([\d,]+ \w+), and he had added[\s\S]*?That has been struck out/, 'Your guardian $1 is dead, and his heir brings you a list in the old man\'s hand. "Taken from the boy: two lamps. Taken from the boy: the rent from the lower farm, half." It goes on for four pages, and it comes to $2, correctly added. "He never asked me," it said under the line, and that is struck out. "He asked me once."'],
    [/^((?:[A-Z]\S* )*[A-Z][\w-]*), who was your guardian, is dead\.[\s\S]*?it comes to ([\d,]+ \w+), and he had added/, 'Your guardian $1 is dead, and his heir brings you a list in the old man\'s hand. "Taken from the boy: two lamps. Taken from the boy: the rent from the lower farm, half." It goes on for four pages, and it comes to $2, correctly added. Under the line it says: "He never asked me."'],
  ],
  lib_nola: [
    [/There is a groom on the farm at Nola[\s\S]*?; and (\S+) is strong, and by herself/, 'Your patron\'s steward likes the women to be settled. There is a groom on the farm at Nola who has buried one wife, and $1 is by herself. A cart goes down on the Nones. "She says that you are not to do anything foolish," says the boy, looking at the bread. In law there is no such thing as a slave\'s husband.'],
  ],
  soror_sponsalia: [
    [/^((?:[A-Z]\S* )*[A-Z][\w-]*), your sister, is (\d+)\.[\s\S]*?And there is ((?:[A-Z]\S* )*[A-Z][\w-]*), (\d+), of/, 'Your sister $1 is $2, and no dowry can be promised for her without your word. Several houses have sent friends to your door, and each has something to give you. And there is $3, $4, who has sent nobody, but whom she has talked of ever since a cousin\'s wedding. She is listening behind the curtain.'],
  ],
  comes_mytilene: [
    [/^Pompey has come to Mytilene on his way home/, 'Pompey has given Mytilene its freedom, for the sake of his friend Theophanes, who is writing the history of his wars. In the theatre, whose plan he admires, the city holds its contest of poets. This year there is only one subject: Pompey\'s own deeds.'],
  ],
  hg_as_gold: [
    [/^Anyone who sells must pay the emperor this year[\s\S]*?(\w+) sells herbs, off a tray\./, 'Anyone who sells must pay the emperor in gold this year. $1 sells herbs, off a tray, and has never seen a gold piece. The clerk is tired. She is on his list, and if she does not pay by the Ides they will take her brother, who is nine. Somebody could stand surety for her, he says. She has sold you mint, once or twice.'],
  ],
  novicius_tent: [
    [/^The tent is leather, and ten feet across[\s\S]*?\n\n(\w+) has the dry place/, 'The tent is ten feet across, and has eight men in it. The mule sleeps outside, and is thought to have the best of it. $1 has the dry place, because he was there first. You have the wet one. It has rained for three nights, and a stream comes in under your shoulder and goes out by your knee.'],
  ],
  election_won: [
    [/reads out[\s\S]*?among the victors — ([^.]+)\.[\s\S]*?(You will take office [^.]+\.)[\s\S]*?\n\n([^\n]+ will also enrol you in the Senate of Rome, for life\.)/, 'Your name is among the victors, $1. Your clients carry you home on their shoulders. $2 $3'],
    [/reads out[\s\S]*?among the victors — ([^.]+)\.[\s\S]*?(You will take office [^.]+\.)/, 'Your name is among the victors, $1. Your clients carry you home on their shoulders. $2'],
    [/You hear your own name read out[^:]*: ([^.]+)\.[\s\S]*?(You will take office [^.]+\.)[\s\S]*?\n\n([^\n]+ will also enrol you in the Senate of Rome, for life\.)/, 'The tribes are counted by torchlight at the end. You hear your own name read out, and it sounds like somebody else\'s: $1. $2 $3'],
    [/You hear your own name read out[^:]*: ([^.]+)\.[\s\S]*?(You will take office [^.]+\.)/, 'The tribes are counted by torchlight at the end. You hear your own name read out, and it sounds like somebody else\'s: $1. $2'],
  ],
  // who stands across the valley, and what is going wrong, are what the answers speak of (R828)
  staff_battle: [
    [/(You are given|"You will have) (two cohorts of the left|the whole left wing)[\s\S]*?(?:The enemy is already forming up|Across the valley the enemy is drawn up): ([^.]+)\.[\s\S]*\n\n([^\n]+)$/, 'The general gives you $2. The enemy is drawn up across the valley: $3.\n\n$4'],
  ],
  hg_pun_gates: [
    [/Hannibal is at the gates\./, 'Hannibal is at the Colline Gate, looking at the wall. The consuls send our own Numidians against him, right through the town. Your street sees black horses without bridles: "They\'re in!" A woman upstairs has a roof tile in both hands.'],
  ],
  prim_signum: [
    [/^Your workshop makes jars\.[\s\S]*?the anchor belongs to (\w+), across the river[\s\S]*?There are (.+?) with the anchor/, 'Your workshop makes jars. Today, behind it, you find that most of them have a small anchor on them, and the anchor belongs to $1, across the river, whose jars do not leak. "It was your father\'s idea," says the foreman. Is he to go on? There are $2 with the anchor on them, and a ship is waiting.'],
  ],
  episc_manumit: [
    [/^(.+?), (.+?), has served your house (\d+) years, and has become a Christian\.[\s\S]*?would cost about ([\d,]+ \w+)\./, '$1, $2, has served your house $3 years, and has become a Christian. A deacon asks you to free him before the altar, where a slave becomes a Roman citizen at once. Your fathers did it before a magistrate, with a touch of the rod. Another man to do his work would cost about $4.'],
  ],
  familia_hire: [
    [/^([\s\S]+?) \(the jurists say that makes the living a hire and the dead a sale\)\. (.+? would fight in the last pair, the one the crowd comes for\.)/, '$1. $2'],
    [/^([\s\S]+?) \(the jurists say that makes the living a hire and the dead a sale\)\./, '$1.'],
  ],
};
