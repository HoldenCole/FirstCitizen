// The months in which nothing at Rome was ordinary (R709): the city shut in, or taken, or full of soldiers, or with lists of
// names nailed up in the Forum. `dark` is the whole of the bad time: no kings' envoys, no dinners, no word of roads and drains.
// `shut` is the worst of it, when a man could do a few things only. Dates: Plutarch, Marius 43-44 and Sulla 31 (the lists
// ran from November 82 to 1 June 81: Cicero, For Roscius 128); Appian, Civil Wars 1.71-74 and 4.5-51; Tacitus, Histories 1.27-49,
// 2.89, 3.69-86; Herodian 7.11-12; Zosimus 5.39-42, 6.6 and 6.13; Prosper 1375 (455). Months run from 0.
export type Mala = 'siege' | 'sack' | 'lists' | 'soldiers';
type At = [year: number, month: number];
export interface Bad { id: string; kind: Mala; dark: [At, At]; shut: [At, At] }
export const BAD: Bad[] = [
  { id: 'hannibal', kind: 'siege', dark: [[-211, 3], [-211, 5]], shut: [[-211, 4], [-211, 4]] },
  { id: 'cinna', kind: 'soldiers', dark: [[-87, 7], [-86, 0]], shut: [[-87, 10], [-87, 11]] },
  { id: 'sulla', kind: 'lists', dark: [[-82, 10], [-81, 5]], shut: [[-82, 10], [-81, 1]] },
  { id: 'three', kind: 'lists', dark: [[-43, 10], [-42, 4]], shut: [[-43, 11], [-42, 1]] },
  { id: 'galba', kind: 'soldiers', dark: [[69, 0], [69, 5]], shut: [[69, 0], [69, 0]] },
  { id: 'vitellius', kind: 'soldiers', dark: [[69, 6], [70, 0]], shut: [[69, 11], [69, 11]] },
  { id: 'pupienus', kind: 'soldiers', dark: [[238, 3], [238, 6]], shut: [[238, 4], [238, 5]] },
  { id: 'alaric', kind: 'siege', dark: [[408, 9], [409, 9]], shut: [[408, 10], [408, 11]] },
  { id: 'attalus', kind: 'siege', dark: [[409, 10], [410, 6]], shut: [[409, 10], [409, 11]] },
  { id: 'capta', kind: 'sack', dark: [[410, 7], [411, 1]], shut: [[410, 7], [410, 8]] },
  { id: 'gaiseric', kind: 'sack', dark: [[455, 2], [455, 10]], shut: [[455, 5], [455, 6]] },
];

/** Scenes for a quiet year, which are not offered while it is dark. A star: every scene whose name begins so. */
export const NOT_NOW = `abroad_legatio_offer libera_legatio allied_envoys dinner_invitation convivium court_dinner caes_dinner caes_theatre caes_statue caes_poet poet philosopher rhodes
 chariot_races merchant_venture treasure mother_marriage post_embassy post_fiscal post_service post_city theatre_verdict wife_salon_move cotidie fama_name
 vis_* comes_* publicani king_offer hospitium_offer hospitium_visit fest_* salutatio games_hitch`.split(/\s+/);

/** What a man may still do in the worst of it, besides the four of its own. */
export const STILL = `rest borrow repay_debt call_loan call_favour call_in_favour post_duty post_resign free_servant near_letter near_talk near_counsel near_gift near_promise near_peace serve_church aid_christians
 sacrifice exs_recall_letter lib_redime feud_terms feud_reconcile befriend attend_instruction study_philosophy lay_down_command write_memoirs seek_staff_post`.split(/\s+/);

/** Why the Actions page is so short. */
export const WHY_SHORT: Record<Mala, string> = {
  siege: 'The gates are shut and the corn is not coming up the river. There are not many things that a man can do this month.',
  sack: 'They are in the city. Nothing is open, and nobody is at his place. There are not many things that a man can do this month.',
  lists: 'There are lists on the wall in the Forum, and nobody goes out who can stay in. There are not many things that a man can do this month.',
  soldiers: 'The streets belong to the soldiers. There are not many things that a man can do this month.',
};

/** Attending to his post, in the worst of it. */
export const DUTY_IN: Record<Mala, string[]> = {
  siege: ['Of your thirty clerks nine come in, for the soup. You sign what there is, and it is all about corn', 'You are at your desk. There is nobody to write to, since nothing goes out by the gates, and you spend the day on who is to have the oil', 'The records have been moved so that there is room for people to sleep. You work round their feet'],
  sack: ['The office has no door. You sit in it all the same, and people come in off the street and ask you where somebody is. You start a list', 'You find the seal in the ashes, and the end of the table that does not wobble. By the evening you have a hundred and nine names, and you know where eleven of them are'],
  lists: ['Every man who comes in reads the wall first, and then he says good morning. You get through the business of a week in two hours, as nobody wants to be noticed asking for anything', 'Two of your clerks are not here, and nobody says why. You do their work yourself and write their names under it'],
  soldiers: ['There are soldiers asleep on the files. They are quite civil. You step over them, and seal what has to be sealed, and leave the name of the emperor blank until the evening', 'Nobody can say whose orders you are carrying out. You carry them out'],
};
/** And in the months after. */
export const DUTY_AFTER: Record<Mala, string[]> = {
  siege: ['The first letters for months are in a sack by the door, and half of them are about people who are dead. You answer the others', 'You go over the corn accounts. Somebody has sold the same barge three times. You leave him in his place, since he is the only one who knows where the barges are'],
  sack: ['Everything that you ask for was burned, or somebody says so. You begin the registers again out of what people remember, and it is surprising how much land they remember', 'A man has come for his tax receipt. The street that it was for is not there. You write him another', 'All month they come in to say who is missing. You write to every harbour from Ostia to Carthage, and in the last week you get two answers'],
  lists: ['Half the houses on your papers belong to somebody new. You change the names, and you do not look up', 'A widow has come to ask who owns her now. You find her a form of words'],
  soldiers: ['You put back the name of the emperor on eleven hundred papers', 'The soldiers have gone, and the ink with them. You send out for ink'],
};

/** The four things of such a month: what he does, how it goes well, and how it does not. HOUSE and CHILD are filled in. */
export const FIND: Record<Mala, [string, string]> = {
  siege: ['Your cook knows a baker\'s widow, who knows a door. You come home with half a sack of something, and it is mostly flour. You have all of them eat it while you watch', 'You stand from dark until noon in a line that does not move, and then it is told that there was never any bread at the end of it. A man behind you is eating a candle'],
  sack: ['There is a cellar under the fuller\'s, and there are eleven loaves in it, and the fuller. He takes silver. He gives you one for the road, for nothing', 'You find the cellar. Somebody has been before you, and he has left the baskets'],
  lists: ['The market is open, and nobody is in it. The women sell to you without looking up. You go home by the back, with bread and a cabbage, and nobody has said your name', 'There is a crowd by the bread stalls, and it is reading something. You turn round and go home without any'],
  soldiers: ['You give a corporal from the Danube a very good cloak, and he brings you a ham. He would like to know if you are for his emperor. You say that you have always been for hams', 'They have eaten the street. You find an onion'],
};
export const HIDE: Record<Mala, [string, string]> = {
  siege: ['They want somebody to blame, and they are looking for one of HOUSE, who is said to have corn. He is behind your oil jars for nine days. He had no corn. He has a cough, and you cough as well, whenever anybody comes', 'They are looking for one of HOUSE, who is said to have corn. You have him in the bath-house. A kitchen boy tells them for a piece of bread, and nobody has the heart to beat him for it'],
  sack: ['One of HOUSE has come over your wall in his shirt. You put him in the kitchen, in an apron. A Goth has him peel turnips, and shows him how it ought to be done', 'One of HOUSE comes over your wall, and they come after him, by the same way. They take him, and the silver, and the wall'],
  lists: ['One of HOUSE is on the wall in the Forum, and there is a price beside his name. He goes out of the city as one of your dead, under a sheet, and at the third milestone he sits up and asks for water', 'One of HOUSE is on the wall. You have him in the grain pit. Your own doorkeeper reads the price twice over, and goes for a walk. They do not take you, that day, but they write down where you live'],
  soldiers: ['They have been told that one of HOUSE is for the other emperor. You have him in the stable, in a groom\'s cap. The sergeant asks him about a horse with a cough, and by great good luck he knows', 'They find one of HOUSE under your stairs. It costs you a great deal to have them think that he is a cousin, and rather simple'],
};
export const BURY: Record<Mala, string> = {
  siege: 'You and the steward dig under the fig tree at night, and put down the plate, the good lamps and your mother\'s mirror. He counts the steps from the wall aloud, so that one of you will know',
  sack: 'There is no time for a hole. You put the plate down the kitchen drain, piece by piece, and a dead cat on top of it',
  lists: 'You bury the plate in the bed where the cabbages were, and put back the cabbages. They look unhappy. You hope that nobody will ask them',
  soldiers: 'You leave out six ugly silver cups, where a soldier would look, and put everything else down the dry well',
};
export const SEND: Record<Mala, [string, string]> = {
  siege: ['CHILD goes out by the river, in a barge that came in with salt fish and is going home empty. She smells of it, or he does, you are told, for a month. The barge gets through', 'The barge is turned back at the bridge. CHILD comes home in the morning, asleep on the bargeman\'s shoulder'],
  sack: ['There is a line of people going to Saint Peter\'s with their hands up, singing, and nobody touches them. CHILD goes with it, holding on to a very large nun, and sings too', 'You get as far as the corner with CHILD. Then you go back, and you sit in the cellar, and tell all the stories that you know'],
  lists: ['Your freedwoman takes CHILD to her sister\'s at Tibur, as her own. "And what is your name?" says the man at the gate. CHILD tells him, quite calmly, a name that nobody had thought to teach', 'The man at the gate knows your freedwoman, and he knows that she has no children. He says so, and looks the other way, and says that they had better go home'],
  soldiers: ['CHILD goes out in a cart of straw. The guard puts his spear in the straw, and then his head, and says "Good evening." He has some at home. The cart is at Tibur by the morning', 'They have taken the horses for the war, and then they have taken the cart. CHILD stays'],
};
/** The looters of such a month, and what they find when it is under the fig tree. */
export const TAKEN: Record<Exclude<Mala, 'lists'>, [string, string]> = {
  siege: ['A crowd comes to the door, for bread. There is little of it, and they take what there is instead', 'A crowd comes to the door, for bread. They look into every room, see that there is nothing on the shelves, and go on to the next house'],
  sack: ['They come at noon, four of them, and go through the house with a sack', 'They come at noon, four of them, and go through the house with a sack. It is hardly worth the sack'],
  soldiers: ['Some soldiers are to be lodged with you for one night. In the morning a good many things have gone with them', 'Some soldiers are to be lodged with you for one night. They steal the ugly cups'],
};
/** When it is over. */
export const DUG = 'You dig up what you buried. The steward had counted eleven steps, and you had counted twelve, and both of you were wrong, but it is all there.';
export const HOME_AGAIN = 'CHILD is home. You had sent away a small person who did as you said. This one has learned to whistle.';

/** The soldiers of 87 BC were Marius' and Cinna's, and there was no emperor for them to be for. */
export const CINNA = {
  in: ['There are soldiers asleep on the tablets. They are quite civil. You step over them, and seal what has to be sealed, and leave the name of the consul blank until the evening', DUTY_IN.soldiers[1]],
  after: ['You put back the name of the consul on eleven hundred papers', DUTY_AFTER.soldiers[1]],
  find: ['You give a corporal of Marius\' a very good cloak, and he brings you a ham. He would like to know if you are for Marius. You say that you have always been for hams', FIND.soldiers[1]] as [string, string],
  hide: [HIDE.soldiers[0].replace('is for the other emperor', 'is for Sulla'), HIDE.soldiers[1]] as [string, string],
};
