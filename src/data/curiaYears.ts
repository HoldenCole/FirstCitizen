// The Senate's own days, year by year (R557): matters that are recorded, each put to the House in the month it was, before
// any business of the dice, while the game keeps to history (engine/curiaDay.ts dayMatter). A matter is worded so that
// what the House really decided is the vote carried. Where the sources name a man who spoke, he speaks if he is alive, in
// the House and in the game; his words are written for this game after what is told of his opinion. Months are 0 to 11;
// where only the season is known, the month is the likeliest.
//
// And the months of the great days, in which the House is not asked about games and drains (GRAVE).
import { M, type Matter } from './curiaMatters';

export type Said = [who: string, stance: 'for' | 'against', line: string];
interface Day { m: Matter; at: [year: number, month: number]; said?: Said[] }
const D = (at: [number, number], key: string, title: string, desc: string, stance: [number, number, number], fx: Matter['fx'], yes: string[], no: string[], dodge: string[], said?: Said[], x: Parameters<typeof M>[9] = {}): Day =>
  ({ m: M(key, [[at[0], at[0]]], title, desc, stance, fx, yes, no, dodge, { months: [at[1]], draw: 1, ...x }), at, said });

export const CURIA_YEARS: Day[] = [
  // ————— Livy —————
  // Livy 22.9.7-10.6
  D([-217, 6], 'y_spring', 'Vow Jupiter a sacred spring', 'The Sibyl\'s books have been opened. They ask for great games, for temples to Venus of Eryx and to Mind, and for a sacred spring: if the Republic is still standing in five years, everything that the swine, sheep, goats and cattle bear in one spring shall be given to Jupiter. The chief priest says that the people must be asked too.',
    [0.7, 0.7, 0.6], { stability: 2, plebUnrest: -3 },
    ['We lost a consul and fifteen thousand men by a lake. I will give the god a lamb, and I will not count the lambs.', 'The books have not been asked for this in any man\'s memory. Nor have we ever needed it so much.', 'Vow it, and let it be cried in every market. People who are owing something to Jupiter do not run away.'],
    ['Five years from now is a long credit. Let us first see who is alive to pay.', 'The farmers have lost their sons to Hannibal, and now we take their calves.'], ['I should like to know who is to do the counting.'],
    [['fabius', 'for', 'Flaminius did not lose for want of courage. He lost because he laughed at the birds. Pay the gods first. Then I will see to Hannibal.']]),
  // Livy 22.58-61
  D([-216, 8], 'y_captives', 'Refuse to ransom the men of Cannae', 'Ten of the prisoners have come from Hannibal\'s camp on their oath to go back. He will sell us eight thousand Romans at a fixed price a head. Their fathers and wives are at the door of the House, holding out their hands. Titus Manlius Torquatus has asked that not one of them be bought.',
    [0.6, 0.35, 0.05], { plebUnrest: 3, militaryStrength: 2, stability: 2 },
    ['They had a night in which to cut their way out, and six hundred of them did it. The rest had a night too.', 'If we buy these, we teach the next army what surrender costs, and that we will pay it.', 'Hannibal wants silver more than he wants prisoners. Then let him want it.'],
    ['We are arming slaves, and paying their masters for them. For less money we could have citizens.', 'My sister\'s boy is one of them. I do not say that he was brave. I say that he is nineteen.', 'Eight thousand men who owe us their lives would fight better than eight thousand who owe us nothing.'], ['I have a son there. I had better not be asked.']),
  // Livy 23.22-23
  D([-216, 10], 'y_empty', 'Name a dictator to fill the empty benches', 'Eighty senators fell at Cannae, and nobody has been enrolled for four years. Spurius Carvilius has said that we should take in two men from every Latin people. There was such a noise that it was agreed he had not said it. It is moved instead that the oldest of the former censors be named dictator, for this one task.',
    [0.6, 0.6, 0.3], { stability: 3 },
    ['Let us have the man who was censor first, and let him do it in a day, and go home.', 'I look along this bench and I can see the wall. Fill it.', 'Take the men who have held office, and then those who have an enemy\'s arms on their doors. That will be enough of them.'],
    ['Two dictators at once, and one without a master of horse. Our fathers would have asked what it was.', 'A year ago Carvilius would have been thrown out for less. We should at least write down his reasons.'], ['I heard nothing about any Latins, and I shall say so if I am asked.'],
    [['fabius', 'for', 'Never was anything said in this House at a worse time. Let it be buried, and let every man here forget that he heard it. Now to the list.']]),
  // Livy 26.33-34
  D([-210, 4], 'y_capua', 'Settle what becomes of the Capuans', 'Capua went over to Hannibal, and we have it back. Its senators are dead. Now the Capuans who are left ask for their lives, their goods and their wives, whom many of them have among our own kin. It is moved to sell some, to move others beyond the Tiber, and to leave the city without a council, a magistrate or a name.',
    [0.6, 0.45, 0.1], { treasury: 300_000, alliesDiscontent: 2, stability: 1 },
    ['Leave the houses and the fields, and take away the town. The farmers will have somewhere to sleep, and nobody will have anywhere to plot.', 'When we were beaten they asked us to give them a consulship. I am still thinking about my answer.', 'Every town in Italy is waiting to hear how much it costs.'],
    ['Two women of the place prayed for us and fed our prisoners. I should like to hear the names of the others before I sell them.', 'An example has been made. Seventy of them were beheaded. How many examples does one need?'], ['I have a cousin married there. I would rather not vote.']),
  // Livy 27.9-10
  D([-209, 3], 'y_eighteen', 'Thank the eighteen colonies', 'Twelve of the thirty Latin colonies have told the consuls that they have no more men and no more money. The other eighteen have sent to say that they will give what is asked, and more if it is wanted. It is moved that they be thanked here, and before the people, by name. Of the twelve nothing is to be said at all.',
    [0.7, 0.75, 0.6], { alliesDiscontent: -4, militaryStrength: 3 },
    ['Read the names out slowly. Signia, Norba, Saticula. If they had gone too, we should be talking Punic by the autumn.', 'Say nothing to the twelve. A man who is shouted at knows that he is needed.', 'Marcus Sextilius of Fregellae spoke for them. I want it written down that I heard him.'],
    ['Thanks are cheap. I would rather have hostages of the twelve, and tell them so.'], ['I agree, and I am ashamed that it wants a decree.']),
  // Livy 28.40-45
  D([-205, 2], 'y_sicily', 'Give Scipio Sicily, with leave to cross to Africa', 'The consul Publius Scipio wants to end the war in Africa. It is said that if the House refuses him he will go to the people. The motion is that he have Sicily, and thirty ships of war, and that he may cross to Africa if he thinks it to be for the good of the Republic. He is not to be given a levy.',
    [0.15, 0.35, 0.7], { militaryStrength: 3, plebUnrest: -2, stability: 1 },
    ['For thirteen years we have been chasing him round our own farms. Let him go home and look for his.', 'He asks for no levy, and will take men who offer themselves. We risk thirty ships and a young man.', 'Regulus failed there. He was also winning until the end.'],
    ['Hannibal is still in Italy. When he is not, I shall be glad to talk about Africa.', 'A consul is made for the Republic, and not for his own household and his own glory.', 'If he had meant to ask us he would not have told us first what he will do if we say no.'], ['Let him swear to abide by our vote, and then I will tell him what it is.'],
    [['fabius', 'against', 'I am too old to be jealous of a man who is younger than my son. Peace here first, and then war there. Beat Hannibal where he is.'],
      ['africanus', 'for', 'Quintus Fabius has told you all that can go wrong, and he has left out nothing, except that it is their fields which will burn. I shall find Hannibal where I wish to find him.']]),
  // Livy 38.54-55
  D([-187, 9], 'y_antiochus', 'Inquire into King Antiochus\'s money', 'A bill has been carried to ask what became of the money that King Antiochus paid Lucius Scipio and his staff, and did not reach the treasury. The House has now to say which praetor shall hold the inquiry. The Scipios have been asked for their accounts before, in this room, and it did not go well.',
    [0.3, 0.45, 0.6], { corruption: -4, stability: -2 },
    ['He has fifteen thousand talents in the treasury to his credit, and people ask about three thousand. Very well. Three thousand are three thousand.', 'A name is not a receipt.', 'If nothing is missing it will be a short inquiry, and I shall be the first to walk home with him.'],
    ['You are asking for an account of four million from the men who brought in two hundred million.', 'I should be ashamed to live in a city where his brother must bring his own ledgers to prove that he is honest.'], ['Terentius Culleo is a good choice. He walked in Scipio\'s triumph with a freedman\'s cap on. Nobody will say that he is an enemy.'],
    [['cato_e', 'for', 'Four million sesterces. I have asked where they are, and I have been told about Hannibal. I know about Hannibal. I was there.'],
      ['africanus', 'against', 'Here is the ledger. I shall not read it to you, and I shall not lay it down for you to read. Look for it in pieces, if you like.']]),
  // Livy 42.11-14; Plutarch, Cato the Elder 8
  D([-172, 3], 'y_eumenes', 'Hear King Eumenes against Perseus', 'The king of Pergamum has come himself, with a written list. Perseus of Macedon has thirty thousand foot, corn for ten years, and money for as long, and his picture is hanging in Greek houses where ours is not. It is moved that the House take note of it, that nothing be said outside, and that Eumenes be given a curule chair.',
    [0.5, 0.45, 0.35], { militaryStrength: 3, stability: 1 },
    ['He has counted another man\'s spears for us, and at his own expense. We can at least give him a chair.', 'Keep the doors shut. If it is known what he said, we shall have the war before we have the ships.', 'I did not like Philip\'s son before breakfast, and I like him less now.'],
    ['He is afraid of his neighbour, and wants us to be afraid for him.', 'Every king in the East has come to that door with a list. It is always of somebody else\'s soldiers.'], ['Let us hear the envoys of Perseus as well, and see whether they shout.'],
    [['cato_e', 'against', 'They tell me that he is a good king and a friend of Rome. Certainly. But the animal called a king lives on flesh.']]),
  // Livy 45.20-25; Gellius, Attic Nights 6.3
  D([-167, 4], 'y_rhodes', 'Leave the Rhodians in peace', 'The Rhodians tried to make peace between us and Perseus, and came to say so on the very day we heard that he was beaten. A praetor wishes to have war declared on them. Their envoys lie on the floor of the House in mourning, with olive branches. It is moved that they be neither enemies nor allies.',
    [0.35, 0.45, 0.3], { stability: 1, alliesDiscontent: -1 },
    ['They wished that we should lose. If that is a crime, I know some kings who should be on that floor beside them.', 'Nobody ever paid a fine for having wanted a bigger farm than the law allows.', 'They are proud. I have heard it said four times this morning. What is it to us?'],
    ['A friend who waits to see who is winning is a friend whom I can spare.', 'They are rich, and they were wrong. I have known wars begin with less.'], ['Neither friends nor enemies: it is what I would say of most of this bench.'],
    [['cato_e', 'for', 'When things go well men\'s hearts swell, and they decide badly. I ask you to wait until we have stopped being pleased with ourselves. The Rhodians did not help Perseus. They thought about it. Shall we punish them for what they thought?']]),
  // Polybius 35.6; Plutarch, Cato the Elder 9
  D([-150, 4], 'y_achaeans', 'Let the Achaean exiles go home', 'Seventeen years ago a thousand of the chief men of Achaea were brought to Italy to be tried. Nobody ever tried them. There are about three hundred left, and their friends ask again that they may go home. The debate has now lasted for most of the day.',
    [0.25, 0.4, 0.3], { alliesDiscontent: -2 },
    ['They were young and dangerous. Now they are old, and they cough.', 'We never found out what they had done. It is late to begin.', 'Polybius has taught half our sons. Let him go, before he teaches the other half.'],
    ['Three hundred men with seventeen years of grudges, and we are to pay their passage?', 'If they go home they will tell everybody that we were wrong to bring them.'], ['I had forgotten that they were here.'],
    [['cato_e', 'for', 'We sit here all day as if we had nothing to do, and dispute whether some old Greeks shall be buried by our undertakers or by their own.'],
      ['aemilianus', 'for', 'I ask it for the sake of one of them, whom I have known since I was eighteen. The others may thank him.']]),

  // ————— Cicero —————
  // Cicero, Letters to Atticus 1.13.3, 1.14, 1.16
  D([-61, 1], 'y_bona_dea', 'Bring Clodius before chosen jurors', 'In December a man in woman\'s dress was found in Caesar\'s house at the rites of the Good Goddess, which no man may see. The Vestals have done the rite again, and the priests call it sacrilege. It is moved that the consuls bring in a bill to try Publius Clodius, with the jurors picked by the praetor and not drawn by lot.',
    [0.75, 0.5, -0.4], { stability: 1, plebUnrest: 2 },
    ['It was done in the house of the chief priest, by a man with a lute. If that is not a matter for the House, I do not know what is.', 'Pick the jurors. If they are drawn by lot, half of them will be drawn by Crassus.', 'He says that he was at Interamna. A good many people saw him not being there.'],
    ['The young man was looking for somebody\'s wife. It has been known to happen without a decree.', 'Try him before a common jury, like anybody else, and nobody can say afterwards that it was packed.'], ['Caesar has divorced his wife and says that he knows nothing. I know as much as Caesar.'],
    [['cicero', 'for', 'He says that he was ninety miles away. He called on me in Rome that same day. I should not like to have to say so in court. I expect that I shall have to.'],
      ['cato', 'for', 'I have heard it called a joke. Let the man who thinks so tell it to the Vestals.'],
      ['pompey_m', 'for', 'I have always held the authority of this House to be the highest thing, in this matter and in all matters. I think that is an answer.'],
      ['clodius', 'against', 'I went down on my knees to each of you, one after another. I shall remember who looked at the ceiling.']]),
  // Cassius Dio 37.49; Plutarch, Lucullus 42; Cicero, Letters to Atticus 1.19
  D([-60, 2], 'y_acta', 'Take Pompey\'s settlement of the East piece by piece', 'Pompey has given away kingdoms, founded cities and made provinces from the Black Sea to Egypt, and he wants all of it confirmed by one vote. Lucius Lucullus, whose own arrangements he undid, moves that every item be read out and voted upon by itself. There are a great many items.',
    [0.75, 0.3, -0.5], { stability: -1 },
    ['He dealt with kings as a master does with tenants, and never wrote to us. I should like at least to hear their names.', 'A man who has nothing to hide will not mind if we read slowly.', 'Lucullus settled Pontus once already. I am curious to see what was wrong with it.'],
    ['He won the war, and he sent his army home from Brundisium. What more is he to do to be trusted?', 'If we go through it item by item our grandsons will be voting on Armenia.'], ['I have an estate to visit about the time when we should reach Cilicia.'],
    [['cato', 'for', 'Read all of it. I am in no hurry. I can speak until sunset upon Galatia alone.'],
      ['pompey_m', 'against', 'I ask for nothing for myself. I gave my word to certain kings, and to my soldiers. It is your word that I gave them.'],
      ['crassus', 'for', 'By all means let us look at the accounts. One always finds something.']]),
  // Cicero, Letters to Atticus 4.1.6-7; Dio 39.9
  D([-57, 8], 'y_corn_care', 'Give Pompey the care of the corn for five years', 'There is no bread, and there have been stones thrown at the door of the House. It is moved that Gnaeus Pompeius have charge of the corn supply through the whole world for five years, with fifteen legates of his own choosing. A tribune would give him a fleet and an army with it. Pompey says that he prefers the first bill. His friends say that he prefers the second.',
    [0.2, 0.5, 0.6], { grain: 20, plebUnrest: -8, treasury: -400_000 },
    ['He cleared the sea of pirates in forty days. Perhaps he can find us some wheat.', 'The bakers have shut. I will vote for any man who can open them.', 'Give it to him, and give him the thanks with it, and let us go home by a back way.'],
    ['Every time that we are hungry or frightened we make Pompey a little larger.', 'Five years. It does not take five years to unload a ship.'], ['I should like to know which of the two bills he wants, and I should like to hear it from him.'],
    [['cicero', 'for', 'I have been home for four days, and the crowd was calling for me by name to do something. I move that it be Pompey. He has already told me whom he would like as his first legate. I was touched.'],
      ['pompey_m', 'for', 'I shall do whatever the House wishes. It is a heavy charge, and I did not ask for it.']]),
  // Cicero, Letters to Atticus 4.2.2-5
  D([-57, 9], 'y_cicero_house', 'Give Cicero back his ground on the Palatine', 'When Cicero was in exile Clodius pulled down his house, and set up a shrine to Liberty on a part of the ground. The pontiffs have given their opinion: if the man who dedicated it had no order from the people by name, the place may be restored without offence to religion. It is moved that it be restored, and that the consuls let a contract for the building.',
    [0.7, 0.6, -0.4], { treasury: -200_000, stability: 1 },
    ['The statue in it is a Greek courtesan from Tanagra. Somebody\'s tomb is missing her.', 'The pontiffs have judged the religion of it. We have only to judge the wall.', 'If a tribune may make a temple of my dining-room whenever I am out of town, I shall never travel.'],
    ['A god has been let in. It is no light thing to turn one out, whatever was there before.', 'He was a senator for the poor, he says, and he wants two million for the house.'], ['Who is to say how much it was worth? I ask because I have been in the dining-room.'],
    [['cicero', 'for', 'I shall be short. I have already spoken about it to the pontiffs, and I have never spoken better in my life. It is being copied.'],
      ['clodius', 'against', 'I can speak for three hours without sitting down. Let anybody who does not like it go to dinner.']]),
  // Cicero, On the Consular Provinces
  D([-56, 5], 'y_two_gauls', 'Leave Caesar his two Gauls', 'The House must name the provinces for the consuls who are not yet elected. Some want to take one of the Gauls from Caesar, and some both. It is moved to leave him where he is until the war is finished, and to bring Piso home from Macedonia and Gabinius from Syria.',
    [-0.1, 0.45, 0.7], { militaryStrength: 3, stability: 1 },
    ['He has beaten tribes whose names we cannot spell. Let him go on until he has finished with the alphabet.', 'If you must have somebody back, I can give you Piso and Gabinius, and nobody will weep in either province.', 'Nature gave Italy the Alps for a wall, and he has made it so that we could do without them. Two summers more.'],
    ['He got those provinces from the people, over our heads. Let us at least see what they look like with somebody else in them.', 'He will have an army for ten years that knows no other face. Think about it when you cannot sleep.'], ['I voted against him in his consulship, and I have since had a letter from him. It was a charming letter.'],
    [['cicero', 'for', 'People ask how I can speak for a man who is no friend of mine. I am a friend of the Republic, and he is adding to it. My own quarrel can wait. It is used to waiting.'],
      ['cato', 'against', 'You are putting the guard into the citadel yourselves, and paying him to sit there.']]),
  // Cicero, Letters to Friends 8.8 (29 September 51)
  D([-51, 8], 'y_march', 'Take up the Gallic provinces on the first of March', 'The House meets in the temple of Apollo. The consul Marcus Marcellus has been trying all the year to bring Caesar home. It is moved that from the first of March the consuls lay the matter of the consular provinces before the House, and that nothing else be taken with it. Three other motions go with this one, and there are tribunes on the bench who will use their veto.',
    [0.8, 0.45, -0.5], { stability: -3 },
    ['The war is over, he says so himself, and still he has ten legions. What are they for?', 'We are not saying yes, and we are not saying no. We are naming a day. It is the least we can do, and we have generally done it.', 'One man may have an army, or a consulship. He is asking for both.'],
    ['The law gave him his years. You passed it, some of you, with your own hands up.', 'If you send for him in this tone, do not be surprised at how he comes.'], ['On the first of March, then. I shall be in Cilicia, or ill.'],
    [['pompey_m', 'for', 'Before the first of March I could not decide on Caesar\'s provinces without injustice. After it I shall not hesitate. And if he wants to be consul and keep his army? What if my son wanted to take a stick to me?'],
      ['cato', 'for', 'I have been saying it for eight years. I am glad that somebody has found a calendar.']]),
  // Appian, Civil Wars 2.30; Plutarch, Pompey 58
  D([-50, 11], 'y_both', 'Let Caesar and Pompey both lay down their armies', 'The tribune Gaius Curio has put it so that nobody can get round it. The consul asked whether Caesar should have a successor, and most said yes. He asked whether Pompey should give up his army, and most said no. Now Curio asks whether both of them should do it together.',
    [0.25, 0.8, 0.75], { stability: 3 },
    ['I have waited two years for somebody to ask that. Both of them.', 'Let the two of them come home and walk about the Forum like other people. I will bow to each of them.', 'If only one does it we have a master. If neither does it we have a war.'],
    ['Pompey\'s army is the Republic\'s. Caesar\'s is Caesar\'s. They are not a pair.', 'It is a pretty question, and Caesar has paid for it.'], ['I shall go over to that side of the room, and I shall not be alone.'],
    [['cato', 'against', 'You are voting for quiet. You will have it for a month.'],
      ['antony', 'for', 'I take office as tribune in ten days. I can tell you now that this is what he wants too: both, or neither.']]),
  // Cicero, Letters to Friends 4.4 (46 BC)
  D([-46, 8], 'y_marcellus', 'Ask Caesar to let Marcus Marcellus come home', 'Marcellus was consul five years ago, did all he could against Caesar, and has lived at Mytilene since Pharsalus. Lucius Piso has spoken his name, and his cousin Gaius has thrown himself at Caesar\'s feet. The whole House has stood up. It is moved that Caesar be asked for him.',
    [0.7, 0.8, 0.4], { stability: 3 },
    ['Bring him home. I should like to see one man here who was wrong at the same time as I was.', 'It is the first time for years that we have all got up at once, except to leave.', 'He never flattered anybody. It will be interesting to have it back.'],
    ['He flogged a citizen of Comum to show what he thought of Caesar. Has everybody forgotten the man\'s back?'], ['I stood up because the others did. I am still up.'],
    [['cicero', 'for', 'I had made up my mind never to speak here again. I find that I have broken my word, and that I am glad of it. This day seems to me so fair that I thought I saw the Republic, as it were, coming to life.']], { power: 'asks' }),
  // Cicero, Philippics 1.1; Appian, Civil Wars 2.126-135; Dio 44.22-34 (17 March 44)
  D([-44, 2], 'y_amnesty', 'Vote an amnesty, and let Caesar\'s acts stand', 'The House meets in the temple of Tellus, with soldiers in the street. The men who killed Caesar are on the Capitol. If he was a tyrant his acts are void, and then so are half the offices held in this room. It is moved that nobody be charged with his death, and that everything he did shall stand.',
    [0.55, 0.85, 0.35], { stability: 8, plebUnrest: -4 },
    ['I do not ask you to think it out. If you think it out, it does not hold. Vote for it.', 'I am praetor by his gift, and his killers are my friends. I should like to be able to go on saying both.', 'The Athenians did it once, and had a word for it. Let us borrow the word.'],
    ['Either he was a tyrant or they are murderers. You cannot vote for both in one breath.', 'His veterans are standing outside. Which of you is going to read them this?'], ['Whatever we do, let us do it before dark.'],
    [['cicero', 'for', 'I have laid the foundation of peace, as far as it is in me, and used the old Greek word. Let all memory of our quarrels be blotted out, and for ever.'],
      ['antony', 'for', 'I have sent my small son up to the Capitol as a hostage. Tonight I give one of them dinner. But let nobody here touch what Caesar wrote. A great many of you are in it.']]),
  // Cicero, Philippics 5; Augustus, Res Gestae 1 (1 to 4 January 43)
  D([-43, 0], 'y_young_caesar', 'Give the young Caesar a praetor\'s command', 'Antony is besieging Decimus Brutus in Mutina. Caesar\'s heir is nineteen, and has raised an army of his father\'s veterans with his own money, which no law allows. It is moved that he be made a senator, that he give his opinion among the consulars, and that he have a praetor\'s command. Then what he has done will have been legal.',
    [0.45, 0.6, 0.5], { militaryStrength: 5, stability: -1 },
    ['He has an army. We have not. I am in favour of him.', 'Praise the young man, honour him, and let us think about the rest when Antony is beaten.', 'Alexander was not much older. I admit that it did not end quietly.'],
    ['He is nineteen, and he has the name. Has anyone here ever been able to take back something that he gave to a Caesar?', 'Send envoys to Antony first. A war can always be had later.'], ['I am told that he is very respectful. He writes to Cicero every day.'],
    [['cicero', 'for', 'I know the whole mind of the young man. I promise you, I pledge myself, conscript fathers, that Gaius Caesar will always be such a citizen as he is today, and such as we should most wish him to be.']]),
  // Cicero, Philippics 14 (21 April 43)
  D([-43, 3], 'y_mutina', 'Decree fifty days of thanksgiving for Mutina', 'A despatch from the consuls has been read out. Antony has been beaten near Mutina, and yesterday the crowd carried Cicero up to the Capitol. It is moved that there be fifty days of thanksgiving in the names of both consuls and of the young Caesar, the longest ever voted, and a monument to the men of the Martian legion who fell.',
    [0.7, 0.6, 0.1], { stability: 3, plebUnrest: -3 },
    ['Fifty days. He was given twenty for all Gaul, and that was thought a good deal.', 'Let their fathers have the pay which the sons would have had. And let the names be cut deep.', 'I will vote for it, and then I will ask when the second despatch is expected.'],
    ['A thanksgiving is for a victory over enemies. If Antony is an enemy, somebody should move that first.', 'We have not heard whether the siege is raised. Put back your cloaks, by all means, and keep them near you.'], ['There is a story that one of the consuls is hurt. I should wait for the next horseman.'],
    [['cicero', 'for', 'You that fell for your country shall not be called dead, but have gone up to where the good are. And I ask you, call the man by the name which he deserves. He is no consul. He is an enemy.']]),
  // Cassius Dio 47.18 (1 January 42)
  D([-42, 0], 'y_divus', 'Swear to Caesar\'s acts, and make him a god', 'The Three have taken the oath themselves on the first day of the year, and now the House takes it after them: everything that Caesar did shall stand. He is to have a temple in the Forum, where he was burned. No image of him shall be carried at the funerals of his house, for he is a god, and gods do not die.',
    [0.3, 0.6, 0.8], { stability: 1 },
    ['I swore to his acts while he was alive. It is not harder now.', 'I am for it. I should like it to be noticed that I am for it.', 'A temple on that spot will at least cover the marks of the fire.'],
    [], ['I shall say the words. Is somebody writing down who says them loudest?'], undefined, { power: 'form', mute: true }),

  // ————— Tacitus and Pliny —————
  // Tacitus, Histories 4.4, 4.9, 4.53
  D([69, 11], 'y_capitol', 'Build the Capitol again', 'The temple of Jupiter Best and Greatest burned down on the nineteenth of December, with its doors shut, while Romans fought on the steps. Helvidius Priscus moves that the state build it again, and that Vespasian be asked to help. The more careful members heard the last word, let it pass, and forgot it. There were some who remembered it.',
    [0.5, 0.6, 0.4], { treasury: -400_000, stability: 3 },
    ['Porsenna did not burn it, nor did the Gauls. We did it ourselves. We can pay for the roof.', 'Build it upon the old lines. The gods do not wish the plan to be changed.', 'I am for building. As to who helps whom, I should like the clerk to be careful with his verbs.'],
    ['There is nothing in the treasury but the men who are looking into it.', 'Wait until Caesar has landed. He may have an opinion about who is to do the asking.'], ['I did not quite hear the end of the motion, and I should prefer not to have it repeated.'], undefined, { power: 'house' }),
  // Tacitus, Histories 4.40-44
  D([70, 0], 'y_informers', 'Have the senators swear that they ruined nobody under Nero', 'Domitian sits in the House for the first time, and blushes, and it is taken for modesty. Junius Mauricus asks for the emperors\' notebooks, to see who accused whom. It is moved that each senator call the gods to witness that he helped in nothing by which any man was harmed, and that he took no reward from the ruin of a citizen.',
    [0.7, 0.55, 0.3], { corruption: -3, stability: -1 },
    ['I will swear. I should like to go early, and then sit and listen to the others.', 'Watch the men who change the words of it as they go along. I have counted two already.', 'If we let them sit here among us, they will do for the next one what they did for the last.'],
    ['These things should be forgotten. Those were the times, and we were all in them.', 'You will empty the front bench, and some of the second.'], ['I had a cold for most of that reign.'], undefined, { power: 'house' }),
  // Pliny, Letters 2.11 (January 100)
  D([100, 0], 'y_priscus', 'Condemn Marius Priscus for his sale of justice in Africa', 'The proconsul of Africa has admitted that he took money. Now there are men who say that he took it to have innocent people banished, flogged and strangled: three hundred thousand sesterces for one knight. The House has sat for three days with Trajan in the consul\'s chair. It is moved that he pay the seven hundred thousand into the treasury, and be banished from Rome and Italy.',
    [0.45, 0.6, 0.5], { corruption: -5, treasury: 200_000, stability: 1 },
    ['He had a man strangled in prison for a fee. I have looked for a kinder word, and there is none.', 'If he only pays it back, we have fixed the price for the next man.', 'All the province is standing behind that rope. It has come a long way to see what we are.'],
    ['He was tried under the extortion law and has confessed to it. Let him pay back what the law says, and no more.', 'A man of consular rank stands there, one of the Seven for the sacred feasts. Or he was one, until yesterday.'], ['The water-clock ran for five hours. I agree with whichever of them spoke last.'],
    [['pliny', 'for', 'I spoke for almost five hours, and Caesar sent my freedman to me more than once to say that I should spare my voice and my chest. I now spare yours. Let him be banished.'],
      ['tacitus', 'for', 'It has been said that he was ill advised. By whom? He had them strangled, and they gave him no advice at all.']], { power: 'house' }),
];

/** Matters already in the lists of an age that have a month of their own: they take the floor in it too. */
const ALSO: [key: string, year: number, month: number][] = [
  ['a_locri', -204, 3], // Livy 29.16-22
  ['a_spaniards', -171, 2], // Livy 43.2
  ['a_bacchic', -186, 9], // the decree of 7 October (ILS 18)
  ['a_philosophers', -155, 1], // Gellius 6.14; Cicero, Academica 2.137
  ['b_egypt', -56, 0], // Cicero, Letters to Friends 1.1-2 (13 to 15 January)
  ['e_arch', 312, 10], // the arch and the first name: Lactantius 44.11
  ['d_twenty', 303, 10], // the twentieth year, 20 November 303: Lactantius 17
];
export const FLOOR: { key: string; year: number; month: number; said?: Said[] }[] = [
  ...CURIA_YEARS.map((d) => ({ key: d.m.key, year: d.at[0], month: d.at[1], said: d.said })),
  ...ALSO.map(([key, year, month]) => ({ key, year, month })),
];

/** The months of a great day and what came straight after it: no votive games, no temples and no censure of a small man. */
export const GRAVE: [year: number, from: number, to: number][] = [
  [-218, 11, 11], [-217, 5, 7], [-216, 7, 10], [-211, 3, 5], [-207, 3, 5], // the Trebia, Trasimene, Cannae, Hannibal at the gates, the Metaurus
  [-133, 5, 8], [-121, 0, 3], [-105, 9, 11], [-100, 10, 11], [-91, 8, 11], [-90, 5, 6], [-88, 5, 9], [-87, 7, 11], [-82, 9, 11],
  [-63, 9, 11], [-52, 0, 2], [-50, 11, 11], [-49, 0, 3], [-48, 7, 8], [-44, 2, 4], [-43, 0, 3], [-43, 7, 11], [-42, 9, 10], [-31, 7, 8],
  [14, 7, 8], [19, 9, 11], [31, 9, 10], [37, 2, 3], [41, 0, 1], [54, 9, 9], [64, 6, 7], [65, 3, 4], [68, 2, 6], [69, 0, 11],
  [96, 8, 9], [98, 0, 1], [117, 7, 8], [193, 0, 5], [235, 2, 3], [238, 0, 6], [251, 5, 7], [260, 6, 8],
  [306, 9, 11], [312, 8, 10], [324, 8, 8], [357, 3, 4], [378, 7, 9], [394, 7, 8], [408, 7, 11], [410, 0, 11],
];
/** Business that waits in such a month, apart from what is marked as dull (`draw: -1`). */
export const LIGHT = ['a_games_vow', 'a_games_cost', 'a_theatre', 'a_water', 'a_kings_gifts', 'a_road', 'b_games', 'b_works', 'b_free_legation', 'b_exempt', 'b_isis', 'b_tiber',
  'c_actors', 'c_luxury', 'c_market', 'c_fees', 'c_syracuse', 'c_praetor_games', 'c_town_games', 'c_colleges', 'c_leave', 'c_cyzicus', 'c_demolish', 'c_wives', 'c_bronze', 'c_honours',
  'd_games_excuse', 'd_repairs', 'd_priests', 'd_oil', 'e_statue', 'e_repairs', 'e_beasts', 'e_physicians'];
