// What is said in the House about the laws and the standing decrees of data/laws.ts (R543): lines about the thing
// debated, for it, against it, and by the man who will not say. engine/curiaDay.ts hands them out.
export interface Words { yes: string[]; no: string[]; dodge: string[] }
const w = (yes: string[], no: string[], dodge: string[]): Words => ({ yes, no, dodge });

export const LAW_WORDS: Record<string, Words> = {
  lex_agraria: w(
    ['The beasts of Italy have a den to lie down in. The men who fight for her have not.', 'It is public land. I only ask that the public should see some of it.', 'A man with ten acres can be called to the legions. A man with none can only be called to a riot.'],
    ['My family has drained that land, planted it, and buried its dead in it. Which commissioner is going to dig them up?', 'He gives away what is not his, and will be thanked for it as if it had been.', 'They will sell the plots within three years, and be back in the Subura with the money drunk.'],
    ['Some of the land in question is, I believe, next to mine. On which side I should have to ask.']),
  lex_frumentaria: w(
    ['The rich man buys in the harvest, and sells in the spring. Let the state do for once what he does.', 'Six asses and a third for the measure. That is a price, not a gift.', 'You cannot ask a hungry man to vote slowly.'],
    ['It will drain the treasury, and it will drain the fields too, for who will plough if Rome will feed him?', 'A people who are fed by a man will remember which man.', 'I shall be in the line with my sack, with the rest of them. If you are dividing up my property, I should like my share.'],
    ['I am for bread. I am not sure that I am for a law about it.']),
  lex_frumentaria_gratis: w(
    ['They pay six asses now for what they grew the empire to have. Strike off the six asses.', 'The clerk who collects the price costs nearly as much as the price.'],
    ['A fifth of the whole revenue, Fathers, for corn. Read the figure again, slowly.', 'Every slave in Italy will be freed by the Ides, so that somebody else may feed him.', 'You have found the one thing cheaper than cheap corn, and it will cost us everything.'],
    ['I shall not say what I think with that window open.']),
  lex_civitate: w(
    ['Half of every army is theirs, and the dead lie in the same ditch. I cannot find the line between them, on the field.', 'Give it to them while it is still a gift.', 'An Italian may be flogged by a consul because the consul\'s wife found the baths dirty. That happened, at Teanum.'],
    ['When you have given the Latins the vote, do you suppose that there will be room for you at the assembly, or at the games?', 'They will vote as they are told, and in one block, for whichever man brought them in.', 'A thing which everybody has is worth what everybody pays for it.'],
    ['I have clients at Arpinum and clients in the Subura. I shall sit down between them.']),
  lex_repetundae: w(
    ['At present a province that has been robbed must ask the robber\'s dinner guests for justice.', 'If a governor has clean hands he need fear no court. If he has not, I do not see that we need fear for him.', 'Let the money go back to those from whom it was taken. It has been tried everywhere except here.'],
    ['Put a senator before a bench of tax-farmers, and they will convict whichever governor kept them honest.', 'Every man who has ever governed has made enemies, and you are building them a house to meet in.', 'He will need to steal three fortunes now: one for himself, one for his advocate, and one for the jury.'],
    ['I have been a governor, and I may be one again. You will understand if I listen.']),
  lex_tabellaria: w(
    ['A man whose patron is watching has not got a vote. He has a message to deliver.', 'Narrow the gangways, give him a tablet, and let him walk over by himself.', 'If your clients love you, they will write your name just as readily as say it.'],
    ['I have never been ashamed of my vote. I am suspicious of a man who wants his kept a secret.', 'Take away the good man\'s influence, and you do not leave the people free. You leave them to whoever pays next.', 'They will take money from both sides, and nobody will be able to complain.'],
    ['I shall vote on this aloud, since that is still the rule.']),
  lex_sumptuaria: w(
    ['A jar of smoked fish from the Black Sea costs more than a ploughman. Cato said it, and it has gone up since.', 'We are ruining one another out of politeness. Let the law be rude for us.', 'One hen, and not fattened for the purpose. Our fathers beat Pyrrhus on less.'],
    ['Will the lictor come and count my oysters?', 'You may forbid the dinner. You will not be able to forbid the appetite, and it will move to somewhere worse.', 'It will be kept for a month, by those of us with bad cooks.'],
    ['I am dining out tonight, and should prefer to vote on this tomorrow.']),
  lex_ambitus: w(
    ['The office is bought in the street, and paid for by a province. Stop it at the street.', 'I lost to money. I do not complain of it; I only offer it as evidence.', 'Ten years out of public life. That will frighten those whom shame does not.'],
    ['Where does a gift end? I give my tribe a dinner every year, as my father did.', 'The bribe will go up, to cover the danger. You will only have made it a better business.', 'Make the penalty too heavy, and no jury will ever convict.'],
    ['I trust that nobody will read anything into the fact that I am standing this summer.']),
  lex_militaris: w(
    ['The farms are empty of men, and the streets are full of them. Enrol the streets.', 'If he brings no shield because he cannot buy one, buy him one. It is a shield, not a principle.', 'The enemy does not ask to see his census rating.'],
    ['A man with land goes home when the war is over. A man with nothing goes wherever his general goes.', 'You are giving them arms today. In sixteen years they will be asking us for farms, and they will still have the arms.', 'It was never written down that the poor should not serve. It was only thought wise.'],
    ['It has been done already, I understand. We are discussing whether it happened.']),
  lex_coloniae: w(
    ['There is good empty land over the sea, and here there are nine to a room.', 'A colony is a garrison that feeds itself.', 'Let them go with a plough, and a charter, and their names on the tribe\'s roll. They will be more Roman there than here.'],
    ['We cursed the ground at Carthage, with all the old words. Now we are to put children on it.', 'A colony in Italy is a wall. A colony beyond the sea is a rival, in two hundred years.', 'The wolves have pulled up the boundary stones already, they say. I do not insist upon the wolves.'],
    ['I should be happy for as many to go as wish to. I should like to see the list of those who do not come back.']),
  lex_cornelia_magistratibus: w(
    ['We have the world to govern, and we are doing it with the staff of a market town.', 'Twenty quaestors, and each of them a senator. In ten years the House will be full without anybody\'s favour.', 'It is not glorious. It is only that the work will be done.'],
    ['The more praetors there are the less it is to be one.', 'Twenty young men every year, each of whom must be made rich by somebody.', 'You are doubling the candidates, and there will still be two consuls. Do the sum, and then think of the street.'],
    ['I have two sons. I find that I can see both sides.']),
  lex_judiciaria_senatus: w(
    ['Rutilius governed Asia honestly, and the knights condemned him for theft. Give the courts back to men who have governed something.', 'He who has never been a magistrate judges one as a tenant judges his landlord.', 'We were judges for as long as there were courts. Name the scandal that was as bad as what came after.'],
    ['We shall be judging each other. I know what I should do, and I know what I should expect in return.', 'The people already say that no rich man can be convicted. You wish to save them the trouble of a trial.', 'Share the bench. One order can be bought all at once; it takes longer to buy three.'],
    ['I have served on juries. The seats are hard. That is my evidence.']),
  novae_tabulae: w(
    ['There are men in chains in private houses for a debt they have paid twice over in interest.', 'The money is not there. You may have the debtor, or you may have the city. I do not think that you can have both.', 'Let the lender lose something. He has been paid for the risk for years.'],
    ['He has bought a farm with my money, and now he is to keep the farm, and I am to have a law.', 'Good faith is what holds this state together, and it is held together by men paying what they owe.', 'Do it once, and nobody in Italy will ever lend a sack of seed again.'],
    ['I owe, and I am owed. I have been trying to work it out on my fingers.']),
  lex_publicani: w(
    ['The companies pay in advance, in coin, in this city, at the start of the year. No governor ever did that.', 'Sell it at auction, in front of the people, and we shall at least know what a province is worth.'],
    ['Where there is a tax-farmer, there is either no law or there are no allies left. My father used to say it, and he had been in Asia.', 'They will bid for it at a million, and squeeze out three. The province will hate us for all of the three.', 'Then the men who collect the tax will sit upon the jury that tries the governor who stopped them.'],
    ['Several of my friends hold shares. So do several of yours. I propose that we do not look at one another.']),
  lex_tribunicia_limit: w(
    ['One boy with a bench in the Forum can stop two consuls and three hundred senators. It was a good weapon once. It has been left lying about.', 'Let them protect a citizen from the rod. That is what they are for. They were not made to govern.', 'Four of them have set this city on fire in one lifetime.'],
    ['The people went out to a hill to get that office. They know where the hill is.', 'Shut the one door that they have, and they will find out how many windows there are.', 'You are not curing the sickness. You are taking away the patient\'s voice.'],
    ['I was a tribune once. I did nothing whatever, and I recommend it.']),
  lex_aqua: w(
    ['There is a street behind the Circus where they share a well with a tannery. Build it.', 'It will run in the night, when we are asleep, for five hundred years. What else have we voted this year which will do that?', 'At that price? I would sooner spend it on water than on putting out the fires.'],
    ['Whose name will be on the arches? There is the bill, and there is the reason for the bill.', 'There is water. It is stolen between here and the hills. Hire some honest men before you hire masons.', 'All that silver this year, and then the pipes, and the pools, and the men with brushes, for ever.'],
    ['The line of it goes past a cousin\'s farm. He asked me to be sure that it did.']),
  lex_viae: w(
    ['A legion walks twenty miles upon a road, and eight in a field. That is my whole speech.', 'The farmer at the end of a road can sell his oil in Rome. Without it he can only bathe in it.', 'It is a thing that everybody uses, and nobody thanks us for. There are not many of those, and we should do more.'],
    ['It will go very straight, except where it passes the consul\'s estate.', 'A road leads both ways. I have in mind what came down the last one.', 'Mend the old ones. There is a hole at the ninth milestone that I could name after the last man who promised me a road.'],
    ['I hate travelling. I should be glad to do it faster.']),
  lex_maiestas: w(
    ['An army was lost through a general\'s pride, and there was no court to try him in. Let there be one.', 'The majesty of the Roman people is in their magistrates. He who insults the one has insulted the other.'],
    ['Diminishing majesty. What is that? I could be convicted under it for yawning.', 'A crime that nobody can define is a crime that anybody can commit. Think who will be doing the defining.', 'It is meant for traitors today. Look at who is smiling, and you will see whom it is meant for tomorrow.'],
    ['I think it a very majestic proposal. I should like that taken down exactly.']),
  lex_vectigalia: w(
    ['A small toll on what comes over the quay. The man with a ship can bear it better than the man with a field.', 'It comes in every day, wet or fine, and it needs no legions to collect it.'],
    ['The merchant will not pay it. He will add it to the price of a sack, and the widow will pay it.', 'We took no tolls from Italy when we were poor. Must we begin when we are rich?', 'It is not the toll that they hate. It is the man at the gate, with his hands in the women\'s baggage.'],
    ['I bring in a little wine. I mention it before somebody else does.']),
  lex_manumissio: w(
    ['They were good enough to be freed by the best houses in Rome. Let them be good enough to vote in the tribes of those houses.', 'You have put them all in four tribes, like the lame in one bed. It is no vote at all.'],
    ['The freedman votes as his patron says. You are giving a man with a thousand slaves a thousand votes, and he need only learn to be generous.', 'A farmer from the Sabine hills will walk two days to vote, and will be drowned by the Aventine.', 'Our fathers moved them out of the country tribes, and saved the state by it. They were not fools.'],
    ['My father\'s father was a very respectable man, and I would sooner not discuss him.']),
  lex_gabinia: w(
    ['They took two praetors on the Appian Way, with their lictors. Send one man with enough ships, and stop voting for committees.', 'The price of corn will drop on the day that you name him. That is what a name is for.', 'The sea is all one, and we have been dividing it among twelve commanders who have not met.'],
    ['If one man is to have everything, then let it be this one, but I tell you that no man ought to.', 'Fifty miles inland from every shore. I should like to see on a map what is left.', 'You will not get it back. I have never known a man hand back the sea.'],
    ['I think very highly of him. I should think more highly still if there were two of him.']),
  lex_claudia: w(
    ['A senator with a fleet will have opinions upon every war, according to where his ships are.', 'Three hundred jars is enough to bring home his own oil. He is a farmer; let him have a farmer\'s boat.'],
    ['We are forbidden to earn, and expected to spend. I should be glad to be told how it is done.', 'You will not stop it. You will only teach senators to have trusted freedmen.', 'It is not the ship that offends him. It is the men who own them.'],
    ['I have only the one ship. It leaks.']),
  lex_oppia: w(
    ['The treasury is empty, and the temples have given their gold. Half an ounce is enough to be buried in.', 'It is for the war, and when the war is over they shall have their purple back. I give my word to my own wife, in public.'],
    ['It is not the gold that will win. If it were, he would have run out by now, since he has all of ours.', 'They have lost their sons, and now you want their earrings. I should let them keep something.', 'You will be asked for them back in one voice, one morning, on the steps of the Forum. I hope that I am ill.'],
    ['I said something about this at home, and I am not going to say it again here.']),
  lex_aurelia: w(
    ['A third to us, a third to the knights, and a third to the men who used to pay the soldiers. Nobody is pleased, and so I think that it is just.', 'After what has come out in those courts we cannot look the provinces in the face. Share the benches, and look them in the face.'],
    ['Three orders on one jury. He will have to be bribed in three different ways, that is all.', 'We have only just been given the courts back. We have hardly had time to be corrupt.', 'It is a present to the crowd, and it is paid for out of our cupboard.'],
    ['I shall go with the majority, as soon as it has sat down.']),
  lex_papia: w(
    ['They vote, and they are not on the roll. They do not even trouble to pretend that they are.', 'Citizenship is a thing with an edge. Let us find out where the edge is.'],
    ['You will turn a poet out of the city because the record office at Heraclea burned down.', 'It is aimed at men beyond the Po, who filled your legions last year. They will remember who aimed it.', 'It is a cruel thing to keep strangers from the use of a city. Nobody has ever yet been proud of it.'],
    ['My cook is from Tarentum, and my doctor from Cos. I shall be sorry for my dinner.']),
  lex_julia_maritandis: w(
    ['There are eleven names on this bench that will be gone in thirty years, for want of a cradle.', 'If we could do without wives we should all be spared the trouble. Metellus said that, and then he told them to marry.', 'Let the father of three go before the father of none. He has given the state more than advice.'],
    ['He may tell me whom to thank. I will not be told whom to sleep beside.', 'The knights stood up in the theatre and shouted about this. I notice that nobody has mentioned it.', 'It fines a man because his wife is barren. She will be told so, every day, by the heirs.'],
    ['I am a bachelor, and so is the consul. We have agreed to look straight ahead.']),
  lex_de_imperio: w(
    ['It was allowed to the others, and it has been used by all of them. Let us at least have it in writing.', 'Whatever he judges to be for the good of the state. It is a short clause. It saves a great deal of paper.'],
    ['When we have passed this we may go home. I do not mean today.'],
    ['I am heartily for it. I do not think that I am the only one here who is heartily for it.']),
};

export const DECREE_WORDS: Record<string, Words> = {
  raise_legions: w(
    ['We have not men enough, Fathers. I say it because the despatch did not.', 'Two legions now, or four next year, and in another part of the country.', 'The recruits are already standing in the Forum. It would be a pity to send them home.'],
    ['Good men have been lost before now through a bad commander. Ask who would lead these.', 'Every plough that you stop this spring will be bread that you have not got in the winter.', 'It is not the number. Ask what the ones we have had been given to eat.'],
    ['I want what the general wants. I should be glad to know what the general wants.']),
  buy_grain: w(
    ['There are nine days\' bread in the granaries. I asked, and then I asked again.', 'Pay what they ask in Sicily. We can be angry about the price when we have eaten.', 'They are quiet out there today. I like it less than the shouting.'],
    ['Open the private barns first. Some of you know very well where they are.', 'Nine hundred thousand, to the same four dealers. I should like to see their books.', 'If we buy at any price, then that is the price we shall be asked.'],
    ['I had the shutters mended last week. Beyond that, I have no plan.']),
  triumph: w(
    ['Count the dead, and count the cities, and open the gate to him.', 'His men have walked here from the end of the world. Let them walk one mile more, with people cheering.', 'He asks for what he has earned. It is refreshing.'],
    ['He left the war for the next man to finish. Let the next man ride.', 'Five thousand of the enemy in one battle is the rule. He has added up three years of ambushes.', 'I have seen the prisoners. Half of them are Greek slaves, bought for the day.'],
    ['I should want to hear his officers. Not all together, and not in front of him.']),
  scu: w(
    ['Let the consuls see to it that the Republic takes no harm. It has been said before, and we are here because it was.', 'There are men with knives on the steps of a temple. This is not the hour for a commission.', 'If they are waiting for us to finish being fair, they need only wait a little longer.'],
    ['A citizen may not be put to death without the people. No form of words that you can find in this room will change that.', 'You will have a hundred dead by the evening, and in ten years\' time somebody will be tried for it, and rightly.', 'It means nothing in law. It means only that you will look the other way.'],
    ['I trust the consuls. I wish that I had been told what it is that I am trusting them to do.']),
  games: w(
    ['The god was promised. I should not like to explain to him about the treasury.', 'Three days of races, and a month\'s peace in the streets. I have bought peace at a worse rate.'],
    ['It was a vow, and now it is a habit.', 'Three hundred thousand for horses. The bridge has been shut since the spring.'],
    ['Will there be shade?']),
  peace: w(
    ['We cannot win it, and we can stop losing it. There is an art in that too.', 'Take the terms while they still have the politeness to call them terms.', 'I have two sons with that army, and I am ashamed of nothing in this paper.'],
    ['Pyrrhus sent us better terms than these, and a blind old man was carried in to tell us what to do with them.', 'Every people from Spain to Syria is waiting to read this. They will read it aloud.', 'A Roman peace is made by the side that is winning. If we are not winning, it is not yet time.'],
    ['I should like to know how it is to be put to the soldiers\' mothers. By somebody else.']),
  recall: w(
    ['He has lost the province\'s trust, and a good part of the province. Bring him home while there is something to hand over.', 'Let him come and explain it here. If he is right, it will not take him long.'],
    ['Change the driver in the middle of the ford, and you may lose the cart.', 'He is not here to answer. His enemies are; I can see all of them.'],
    ['I never liked the man, and so I had better not say anything.']),
  embassy: w(
    ['It costs us a title and an ivory chair. He will hold a frontier for it that would cost us a legion.', 'He sent corn when others sent regrets. Call him a friend; he has behaved like one.', 'He asks for a word on a bronze tablet. I have known allies who asked for a good deal more.'],
    ['We call him friend today, and tomorrow his brother is at the door, asking us which of them we meant.', 'I have counted the envoys, and I have counted the houses at which they have dined. Is this one next?', 'Kings are not friends. They are neighbours who have not yet had their chance.'],
    ['His envoy has a beautiful voice, and sent me a very small horse. I shall abstain from comment.']),
  temple: w(
    ['He vowed it when the line was breaking, and the line held. Whatever you think of him, pay the god.', 'It will be standing when nobody remembers which tribe it was that he beat.'],
    ['Let him build it out of the spoils. He seems to have brought home a good many that are not in the account.', 'We have more temples than priests to sweep them.', 'It will have his name over the door in letters a foot high, and the god\'s inside, where it is dark.'],
    ['I like a temple. It is somewhere to stand when it rains.']),
  censure: w(
    ['Their envoys have sold their own children\'s beds to come here. Look at them, before you look at him.', 'He went out in debt, and he came home with a villa on the bay. There is no school of arithmetic in which that is honest.', 'It will be known in every province by the spring what we did today. It will also be known if we did nothing.'],
    ['He is condemned already, I see, and has only to be heard.', 'He was hard. It is a hard country. The one before him was kind, and lost it.', 'His accusers came with an advocate, a chorus, and somebody else\'s money. Whose is it?'],
    ['He is a guest-friend of my father\'s. I have a cough, and I think that I shall go out.']),
  colony: w(
    ['There are families sleeping under the arches of the bridge. Give them a wall of their own, and something to hoe.', 'Three commissioners, a plough and a list. It is the best thing that we have ever known how to do.'],
    ['Half of them will not go, and the other half will come back.', 'Who is living there now? I ask because no land has ever yet been empty when we said that it was.', 'You are buying quiet for a year. The three commissioners are buying something else.'],
    ['It is a long way off, and I am told that the soil is good. I have no wish to verify either.']),
  expel_greeks: w(
    ['They teach a boy to argue both sides, and then we wonder that he has no side of his own.', 'My son has a tutor in how to stand, and another in how to weep. Mine was a centurion.', 'If they are gone in thirty days we may still save the ones under fifteen.'],
    ['You learned your letters from a Greek slave, and so did I, and so did the man who drafted this.', 'We are to be frightened of words now. We used to be frightened of Gauls.', 'They will go as far as Tusculum, and our sons will ride out there, and it will cost us more.'],
    ['I had a speech ready. My secretary, who wrote it, is a Greek.']),
  prorogue: w(
    ['He knows the passes by now. A new man would spend a year learning them, and we should pay for the lessons.', 'Leave him there until it is finished. The other way is to leave it unfinished with somebody else.'],
    ['A year is a year. When a command has no end it has another name.', 'If he could not do it in twelve months let another man try.'],
    ['He writes very well. I should be sorry to lose the letters.']),
  dictator: w(
    ['Two consuls can disagree. We have not got the time for that.', 'Six months, and then he goes back to his farm. It has served us well before now.'],
    ['We have managed without one for longer than anybody here can remember. I should like to go on managing.', 'Name the emergency before you name the man.'],
    ['If it is to be anybody, I am glad that it is to be somebody else.']),
};
