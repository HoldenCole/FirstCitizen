// What a man sees and does in a battle on the stage (engine/stageBeats.ts), in many sets of words, so that two battles of
// one life do not share a paragraph. A line may belong to a ground, a sky or an enemy (`at`, the tags of engine/stageField.ts
// fieldTags): when one that fits has not been told, it is told before the general ones. MATE is the man beside you.
// engine/told.ts remembers what this life has heard; a list may hold thirty lines at most.
export interface FieldLine { at?: string; t: string }
const g = (t: string): FieldLine => ({ t });
const a = (at: string, t: string): FieldLine => ({ at, t });

/** before the shock, in the ranks */
export const STAND: FieldLine[] = [
  g('There is a moment before it starts. MATE wipes his hand on his tunic and takes hold of his javelin again. You can hear the centurion walking along behind the line, saying the same thing to every man.'),
  g('Nobody speaks much. MATE is looking at a beetle on the rim of his shield. Behind you somebody is being sick, quietly, and nobody turns round.'),
  g('The standards have stopped moving, and so have you. MATE asks whether you can see anything. You can see the back of a helmet with a dent in it.'),
  g('Water comes along the line in a skin, a mouthful to each man. MATE takes his, and looks at the skin, and passes it on without taking a second.'),
  g('The noise from the other side comes in waves, and in between it you can hear harness creak. MATE has tied and untied his chin strap three times.'),
  g('An old soldier in the rank behind says that the waiting is the worst of it. He has said so before every fight you have stood in with him, and he has never sounded sure.'),
  a('lake', 'The mist is lying thick on the road and on the water, and thinner higher up. For a moment the slope above you stands out clear, and MATE says that there are men on it. Then it is gone. The column has not stopped.'),
  a('lake', 'On one side is the lake, which you can hear and cannot see. On the other is the hill. MATE walks with a hand on the pack of the man in front, so as not to lose him. Nobody has been told to put his helmet on.'),
  a('sleet', 'The river came up to your chest, and the wet has begun to freeze in the folds of your cloak. MATE cannot close his fingers on his javelin, and holds it in the crook of his arm. Sleet blows along the line. Across the field they have had fires all night.'),
  a('snow', 'There is snow on the shields, and nobody brushes it off. MATE stamps his feet, and the man beside him begins to do it too, and soon the whole century is stamping, and it is almost funny.'),
  a('river', 'You can hear the water better than you can hear the orders. MATE has hung his boots round his neck, thought about it, and put them on again.'),
  a('river', 'The bank has been trodden to mud by the men in front. MATE throws a stick in to see how fast it goes. It goes fast.'),
  a('forest', 'There is no line here, only men between trees. MATE is ten feet off, and you can see him when he moves. The standard has caught in a branch, and two men are getting it down.'),
  a('forest', 'Something is walking in the leaves in front of you, and then a great deal of something. MATE says it is deer. He does not lower his shield.'),
  a('pass', 'The rock goes up on both sides, and the sky is a strip with a hawk in it. MATE counts the places where he would put a man, if he were them, and stops counting.'),
  a('desert', 'The rim of your shield is too hot to touch. MATE has put a pebble in his mouth, as the old hands do. Out on the flat there is a line of dust, and it is not coming nearer. It is going round.'),
  a('horse', 'They are never still. A knot of riders comes in close enough for you to see the horses\' eyes, and turns, and is gone, and the dust stays. MATE asks what you are supposed to do about that.'),
  a('elephants', 'You smell the elephants before the mist or the dust lets you see them. The horses of your own cavalry have smelled them too. MATE, who has never been told what they look like, asks what the noise is.'),
  a('pikes', 'Their pikes go up all together, like a wood, and then the front of the wood comes down level. MATE looks at the length of them, and then at the length of his sword.'),
  a('romans', 'They have your shields, your helmets and your trumpet calls. When their centurion shouts to dress the line, some of your own men do it. MATE says he thinks he knows one of them.'),
  a('hills', 'They are above you, and the sun is behind them. MATE says that a slope is only a slope until you have to run up it, and shifts his feet to find a stone that will hold.'),
  a('night', 'There is no moon to speak of. Each man has a white rag on his arm to be known by, and MATE has tied his twice. Somebody down the line drops a shield, and the whole army holds its breath.'),
  a('fog', 'You can see your own hand, and MATE, and the man after him as a sort of stain. Everybody whispers. The mist drips off the rim of your helmet, and each drop sounds like a footstep.'),
  a('marsh', 'The reeds are higher than the standards. You are in to the ankles, and when MATE lifts a foot, the mud keeps his boot for a moment before it gives it back.'),
  a('rampart', 'You are on the rampart, two paces to a man, with a heap of stakes beside you, their points burned hard. MATE is counting the fires out there, and gives up. Every ditch and pit below was dug by somebody you know, and you are glad now of each of them.'),
  a('rampart', 'The wall is wet under your hands. Below it the ditch is dark, and beyond the ditch something large is being dragged into place, with shouting. MATE says that they learned that from us.'),
];
export const STAND_WALL: FieldLine[] = [
  g('The ladders are lying in the grass, and the century crouches beside them with shields up. MATE has been counting the rungs. The trumpet has not gone yet.'),
  g('From here the wall looks lower than it did yesterday. MATE says that this is because you are lying down. An engineer is telling the centurion something, and the centurion is not liking it.'),
  g('There are heads along the top of the wall, in no hurry. One of them is eating. MATE asks who goes up first, and nobody answers, because it is the two of you.'),
  g('The archers have begun, over your heads, to keep the parapet clear. It is not clear. MATE has put his sword on a loop round his wrist so as to have both hands for the rungs.'),
  g('They are boiling something up there. You can see the smoke of it, and when the wind turns you can smell what it is. MATE pulls his cloak over the back of his neck.'),
  g('The ram has stopped, and in the quiet you can hear people inside the town, a dog, and a woman calling somebody in. MATE looks at the ground. Then the ram begins again.'),
];
/** the shock: what the next scene opens with for a man in the ranks */
export const PRESS: FieldLine[] = [
  g('The two lines meet with a noise like a cart going over. After that there is only the man in front of you, and the shield of the man beside you, and no room to fall down.'),
  g('Both sides walk the last of it. Then they are close enough to have faces, and somebody shouts, and it is shields and breath and feet slipping.'),
  g('The javelins go over in one flight and come back in another, and in the gap the whole rank goes in at a run. You hit something with your shield, and it hits you back.'),
  g('It begins on the left, and comes along the line to you like a door slamming in one room after another.'),
  g('You had thought it would be louder. Close to, it is mostly grunting, and iron on wood, and one man who says the same word over and over.'),
  g('They come on, stop short, and then come on again, and the second time nobody stops. A shield boss takes the wind out of you. You are still standing, because there is nowhere to go.'),
  a('lake', 'The shout comes from in front, from the hill and from behind, all at once. They come down out of the mist faster than men can turn. The column has no front. Each century fights where it happened to be walking, and the lake is a few yards behind your heels.'),
  a('sleet', 'You are so cold that the first blow does not hurt. Hands that cannot feel a sword have to use one, and across from you are men with oil on their arms and breakfast in them. The sleet is in your eyes and at their backs.'),
  a('snow', 'The snow goes brown and then it goes red, and then nobody can stand up on it. Men fight on one knee. The breath hangs over the line like the smoke of a kitchen.'),
  a('river', 'You meet in the water. It takes hold of your knees while they take hold of your shield, and a man who goes down does not come up in the same place.'),
  a('river', 'The first ranks go in to the thigh, and the second push them deeper. On the far bank they are waiting with their feet dry.'),
  a('forest', 'They are among you before there is a line for them to break. It is one man against one man, forty times, each behind his own tree, and the shouting seems to come from the leaves.'),
  a('pass', 'Stones come first, and then the men who threw them. There is a wall of rock at your shoulder and a wall of shields in front, and the wounded are handed back over your heads.'),
  a('archers', 'They will not come to you, and you cannot come to them. The arrows arrive in long flat flights, and stand in the shields like straw. When the dust lifts for a moment there are more of them than before.'),
  a('horse', 'The riders come in at a gallop, throw, and wheel, and you are fighting the place where they were. When your line runs out after them it leaves a hole, and that is what they came for.'),
  a('elephants', 'The first elephant is through the skirmishers. It does not charge, exactly. It walks, and what is in front of it goes under. Your own trumpets are screaming at it, and the men have opened a lane and are praying that it will take it.'),
  a('pikes', 'You cannot reach them. Five points come at you for each man in front, and the first is through your shield before you have got near enough to see who is holding it. The line gives, one step at a time.'),
  a('romans', 'It is like fighting a mirror. You know what his next stroke will be, and he knows yours. Men shout the names of towns as they strike, to find out whom they are killing.'),
  a('host', 'They do not wait for a signal. They come all together, bawling, and the first rush carries three ranks of shields back on top of each other. If you can stand for as long as it takes to say a prayer, the worst of it is over.'),
  a('night', 'You strike at what has no white rag on it. Twice you are nearly wrong. There is a tent burning somewhere, and by the light of it you see that they are inside the ditch.'),
  a('fog', 'They are ten feet away before they are there at all. The mist goes on being white and quiet a little further off, and in the middle of it you are fighting for your life.'),
  a('marsh', 'The reeds move, and that is all the warning you have. In the mud nobody can run, forwards or back. You fight where you are stuck.'),
  a('sea', 'The ship grinds on the shingle, and you go over the side with your shield over your head. The water is deeper than it looked. They are waiting where it gets shallow.'),
  a('rampart', 'They are filling the ditch with brushwood, with hurdles, with their dead. The first ladder knocks against the palisade like a man at a door.'),
  a('rampart', 'Hooks come over the top on long poles and take hold of the stakes. Ten men are pulling at the other end. You hack at a rope, and somebody beside you hacks at a hand.'),
];
export const PRESS_WALL: FieldLine[] = [
  g('The ladders are up. The man above you stops, and the man below you pushes, and stones and roof tiles come down past both of you.'),
  g('You are on the ninth rung when the ladder shivers. Someone above has a forked pole against it. You go up faster, since down is no better.'),
  g('Your shield is over your head, and things hit it that you do not look at. The ladder bends in the middle under eight men. At the top there is a patch of sky, and it has a face in it.'),
  g('The first ladder goes over backwards, slowly, with everybody on it. Yours is the second. The centurion has a hand in the small of your back.'),
  g('Close to, the wall is full of small things, snails and a fern and somebody\'s name scratched there. Then the oil comes down, two ladders along, and you begin to climb.'),
];
/** what a javelin that went home, or did not, adds to the next scene */
export const GAP: FieldLine[] = [
  g('The man you hit has left a gap, and nobody has closed it yet.'),
  g('In front of you a shield is down with your javelin in it, and the man who held it is trying to fight without.'),
  g('Where your javelin went there is a place in their line, one man wide, and it is opposite you.'),
  g('They saw who threw it. The two in front of you are standing a little further back than the rest.'),
  g('Your man is on his face, and the next has tripped on him.'),
];
export const MARKED: FieldLine[] = [
  g('You have no javelin now, and two of them have marked you.'),
  g('Your javelin is lying in the grass between the lines, and one of them kicks it aside as he comes.'),
  g('One of them has picked up your javelin. He seems pleased with it.'),
  g('Your hand keeps closing on the javelin that is not there, and the sword comes out late.'),
  g('They laughed when it fell short, and they are coming straight for the man who threw it.'),
];
/** a paragraph in the middle of the first shock */
export const SHOCK: FieldLine[] = [
  g('Nobody in the ranks can see a battle. You see dust, and the neck of the man ahead. Then he goes down, and there is nobody ahead of you.'),
  g('Time goes oddly. You could not say if this is the beginning or the middle. The man in front of you leans back against you as if he were tired, and you understand that he is dead, and that it is your turn.'),
  g('A trumpet is calling, and nobody near you knows whose it is. The file in front has become two men, and then one. He looks round for you.'),
  g('Somebody has hold of your belt from behind, and you have hold of the belt in front, and the whole file moves like one animal. Then the belt in front comes away in your hand.'),
  g('There is a space in front of you the size of a table. Nobody on either side seems to want it. A man has just died in it.'),
  a('lake', 'Men are backing into the lake with their armour on. The water is round their thighs, and then their belts. The horsemen ride in after them. The man ahead of you has turned round to look at that, and he should not have.'),
  a('sleet', 'The man ahead of you is not wounded. He has simply sat down in the slush with his shield on his knees, blue in the face, and he does not hear you. There is nobody ahead of you now.'),
  a('river', 'Upstream a horse is floating with its feet in the air. The man ahead of you watches it go by, and is hit while he is watching.'),
  a('forest', 'The standard was on your left, and now it is behind you, or that is another standard. The man you were following steps round a tree and does not come out on the other side.'),
  a('archers', 'Nobody has struck a blow for an hour. You stand under the shields, and it rains arrows, and now and then a man lies down. The one ahead of you has just done it.'),
  a('elephants', 'There is a lane through the century, as wide as a road, and nobody is standing in it. The elephant that made it is behind you somewhere. On the other side of the lane is the enemy, and the front rank is you.'),
  a('horse', 'The horsemen have gone, and in the quiet each man looks to see who is left. The file ahead of you is lying down. You can hear the hoofs again, coming round.'),
  a('romans', 'The man ahead of you has thrown his arms round one of theirs, and you think that he is wrestling him. They are both weeping. Then somebody kills them.'),
  a('rampart', 'There is no line here, only the piece of rampart in front of each man, and what comes over it. A face comes over yours. The man who should have dealt with it is sitting against the tower with an arrow in his neck.'),
];
export const SHOCK_WALL: FieldLine[] = [
  g('You cannot see the top. You can see the heels of the man above you. Then the heels are gone, and there is nothing between you and the wall-walk but two rungs and a spear.'),
  g('The noise on the ladder is mostly breathing. The man above you gets a leg over, and is lifted off it like a cat, and the place where he was is yours.'),
  g('A tile takes the man above you on the helmet, and he goes past you without a sound. You find that you have climbed the rungs that he was standing on.'),
];
/** what the last scene opens with when the first shock has settled nothing, has gone well, or has gone ill */
export const EVEN: FieldLine[] = [
  g('The line has been standing in one place for so long that the ground under it has turned to mud. The centurion looks to his left, and then behind him, and then at you.'),
  g('Both sides have drawn off a few paces, without being told to, and stand there panting at each other like dogs. It will begin again in a moment. The centurion is deciding who begins it.'),
  g('The ranks have changed twice, and you are in front again. Nobody has won anything but a strip of ground as wide as a street. The centurion spits, and looks along what is left of his front.'),
  g('It has gone neither forward nor back since the trumpet, and men are beginning to stumble over the ones who are lying down. A rider has come from the general, and the centurion is shaking his head at him.'),
  g('The noise has moved away to the right, and here there is a kind of lull. A water carrier is running along the line, bent double. The centurion has counted his men, and does not say the number.'),
  { at: 'wall', t: 'Two ladders are still standing. Men go up them and do not come down, and the wall looks the same as it did an hour ago. The centurion is counting the ladders, and then the men.' },
  { at: 'wall', t: 'The shields over your heads are so full of arrows that they are hard to lift. You are neither up nor back. The centurion looks along the foot of the wall for somebody who is still willing.' },
  a('rampart', 'They have gone back beyond the ditch to get their breath, and left the ladders leaning. Nobody has the strength to push them down. The centurion says that they will want them again soon.'),
];
export const AHEAD: FieldLine[] = [
  g('Your file is a pace in front of the others, and holding. The centurion has seen it. The enemy in front of you are looking over their shoulders.'),
  g('Where you are, it is they who are going back. It is not a rout, only a step, and then another, but every man of your century has felt it.'),
  g('There is room to swing an arm now, which there was not before. The men in front of you have stopped shouting. The centurion is pointing with his stick at the place you have made.'),
  g('Your corner of the line has got a foot in, like a man in a doorway. The rest are leaning on it. The door is beginning to move.'),
  g('Three of them have thrown down their shields so as to go faster. The others have seen it. So has your centurion, and he is grinning.'),
  { at: 'wall', t: 'There are Romans on the walk of the wall, five or six of them, back to back. The ladder beside yours is empty. The centurion has his hand on it, and is looking at you.' },
  { at: 'wall', t: 'They have stopped throwing stones, and begun to throw roof tiles, and then a bench. The centurion says that a town that throws its furniture is nearly finished.' },
  a('rampart', 'The ladders are going over one after another, and each goes with a noise like a cart being emptied. The centurion is walking up and down behind you, rubbing his hands.'),
];
export const BEHIND: FieldLine[] = [
  g('Your ears are ringing, and your file has been pushed back a pace. The centurion looks to his left, and then behind him, and then at you.'),
  g('There is a hole in the line where half your file went forward. The centurion has seen it, and so has the enemy.'),
  g('You have given ground, and are standing where the third rank stood this morning. You know it by the packs. The centurion is walking backwards in front of nobody.'),
  g('The man on your right is no longer there, and nobody has come up. Wind comes through the place. They are gathering opposite it.'),
  g('The century has bunched, as frightened men do, and the ones in the middle cannot use their arms. The centurion is hitting shields with his stick to get them apart.'),
  { at: 'wall', t: 'Your ladder has gone over backwards with the men on it. The centurion is dragging another out from under them. Overhead someone is laughing, in a language you do not know.' },
  { at: 'wall', t: 'They have thrown a net of burning rope over the nearest shields, and the men under it are running. There is a bare place at the foot of the wall now, and everybody on top can see it.' },
  a('rampart', 'They are inside, thirty paces along, by the tower, and more are coming up behind them. Everyone on the wall has turned his head to look, which is the most dangerous thing that they could do.'),
];

// ————— what comes of an answer in the ranks —————
export const R_KEEP: FieldLine[] = [
  g('You do what you were taught, and the man beside you does the same.'),
  g('You keep your eyes on the standard. It is a stick with a hand on it, and it is remarkable how much better you feel.'),
  g('Shield up, left foot forward, chin down. You hear yourself saying it under your breath.'),
  g('You look to the front. After a time that is all there is, the front.'),
  g('The centurion comes past behind you, stops, and goes on. It is as good as a speech.'),
  g('You stand there and are not remarkable. It is what the line is made of.'),
];
export const R_THROW: FieldLine[] = [
  g('Your javelin goes home, and a cheer goes along the line'),
  g('You run five steps, and let go, and are back in your place before it lands. It lands in somebody'),
  g('It goes through the shield and the arm behind the shield, and he stands there pinned to himself. The century howls'),
  g('You take the one with the gold on him. He sits down, looking surprised'),
  g('It is the best throw of your life, and two hundred men see it'),
];
export const R_SHORT: FieldLine[] = [
  g('You throw too soon, and it falls short; the centurion says your name'),
  g('It sticks in the ground ten paces out, quivering, and both armies look at it'),
  g('Your foot slips as you let go. It goes high and wide, and one of them ducks out of politeness'),
  g('It turns in the air and hits a shield flat. Nobody laughs on your side'),
  g('You are out in front with an empty hand, and the way back is longer than the way out'),
];
export const R_TALK: FieldLine[] = [
  g('You talk about a tavern you both know, and what it charges. It helps'),
  g('He tells you about his mother\'s goat, which could open gates. You will remember the goat long after you have forgotten the day'),
  g('You argue about the best way to cook lentils, and by the time the trumpet goes you are both quite angry about it'),
  g('You tell him the joke about the Cretan and the mule. He has heard it. He lets you finish'),
  g('He says who is to have his boots. You tell him that they would not fit anybody, and he laughs'),
  g('Neither of you says anything worth keeping. That is the use of it'),
];
export const R_LEAN: FieldLine[] = [
  g('You push, and somebody you never see pushes back. Neither of you moves.'),
  g('You put your shoulder into the shield and your cheek against the wood, and stay there. You learn the grain of it.'),
  g('For a long time you hold up a shield with a man on the other side of it. Then the weight goes away, and you are still there.'),
  g('You give nothing, and you gain nothing, and the men behind you are very glad of it.'),
];
export const R_FRONT: FieldLine[] = [
  g('You are in his place before they can take it, and the file closes up behind you'),
  g('You step over him and get your shield into the hole, and it holds. Somebody behind you says well done, in a voice you do not know'),
  g('The one who killed him is still looking down. You are in front of him when he looks up'),
  g('You fill the place. That is all it is, but there was a moment when it was empty, and nobody else had moved'),
];
export const R_LATE: FieldLine[] = [
  g('You step up a moment late, and take a blow on the helmet that you hear for the rest of the day'),
  g('You trip on him. By the time you have your feet again there are two of them in his place'),
  g('One of them gets there first, and you are driven back on the toes of the man behind'),
  g('Your shield catches on the rank beside you, and for as long as it takes to free it the hole stays open'),
];
export const R_CALL: FieldLine[] = [
  g('They take it up, twenty voices and then fifty, and the shields go forward together'),
  g('You call left, and hear eighty left feet come down. The enemy hears it too'),
  g('It is the step from the drill ground, which every man there hates, and every man there knows. The line straightens as if it had been pulled'),
  g('The centurion opens his mouth to call it himself, hears you, and shuts it again. The century moves'),
];
export const R_UNHEARD: FieldLine[] = [
  g('Nobody can hear you, and half the file goes forward without the other half'),
  g('Your voice cracks, and somebody takes it for the call to change ranks. Two files try to change'),
  g('You call right when it should be left. It would be funny on the drill ground'),
  g('Three men take it up, and the rest hear three men shouting and look round to see what is wrong'),
];

// ————— officers —————
export const DAWN: FieldLine[] = [
  g('The tribunes are at your tent before it is light. The scouts have been out all night, and they do not agree. Somebody has lit a second lamp and put the wax tablets under it, and everyone is waiting for you to speak.'),
  g('You have slept in your boots. Outside, the men are eating standing up, which they do when they know. One of the tribunes reports that the bread has gone round, and your officers would like their orders.'),
  g('The trumpet for the second watch woke you, and you have not slept since. Now it is grey enough to see the other camp, and the smoke over it is thicker than it was yesterday. Your officers come in one after another, and nobody sits.'),
  g('A prisoner was brought in during the night, and has told three different officers three different things. You have had them write all three down. The lamp smokes. The officers look at the tablets, and then at you.'),
  g('Your bodyservant has laid out the red cloak, without being told to. When you come out in it a sort of sigh goes across the camp. The legates are already standing round the table with the sand on it.'),
  g('There is a cock crowing in somebody\'s baggage, and nobody has had the heart to kill it. The gates of the camp are open. The first cohorts are standing in the street between the tents, and the officers would like to know in what order they go out.'),
  g('You dreamed that you had overslept. It is still dark. The sentry at your door says that the enemy\'s fires have been burning too brightly for an hour, and that the tribunes think the same as he does.'),
  g('One of your officers has made a joke, and the others have laughed longer than it deserved. They stop when you come in. On the table somebody has put a cup for the river and a dagger for the road.'),
  a('river', 'You can hear the water from your tent. The engineers have been down to it with poles, and it is higher than it was, or their poles are shorter. The officers are waiting to be told who gets wet.'),
  a('forest', 'The trees begin two hundred paces from the ditch, and all night there has been something moving in them. The guides swear that there is a way through. The officers are looking at the guides.'),
  a('hills', 'They have lit fires all along the ridge, more than they can have men for. One of the tribunes has counted them. The light is coming up behind the hill, and you would rather it came up behind you.'),
  a('desert', 'The water has been given out by the cup, and an officer stands by the skins with a drawn sword. It is the one cool hour of the day. Your officers want to use it, and they want to be told how.'),
  a('wall', 'All night there has been hammering inside the walls, where they are mending what you broke yesterday. The engineers have the ladders ready, and a list of the men who asked to go first. It is not a long list.'),
  a('romans', 'Their trumpets blow the watches at the same moment as yours. Last night the pickets were talking across the ditch, and two men have changed sides, one each way. Your officers have come for their orders, and none of them looks at the others.'),
];
/** WHO is the general on whose staff you are, YOU your command */
export const WING: FieldLine[] = [
  g('WHO has called his officers together after the evening meal. He goes round the tent and tells each man his place, and asks if there is anything he has not understood. You are to have YOU tomorrow.\n\nThere are perhaps two hours of light left.'),
  g('There is wine at the council of war, and nobody drinks it. WHO draws the enemy\'s line in the sand with his finger, and his own with a stick. "Here," he says, and puts the stick down in front of you. That is YOU.\n\nWhen you come out the sun is a hand\'s breadth over the hill.'),
  g('WHO does not hold a council. He walks through the camp at supper time, stops beside each of his officers, and says a sentence. Yours is that you have YOU in the morning, and that he hopes you slept well last night.\n\nIt will not be dark for some time.'),
  g('The orders come round on a tablet, and against YOU somebody has scratched out a name and put yours. You go to ask WHO whether it is a mistake. He looks at it for some time. "No," he says.\n\nOutside they are lighting the cooking fires.'),
];
export const WING_WALL: FieldLine[] = [
  g('WHO has called his officers together after the evening meal. He goes round the tent and tells each man his place, and asks if there is anything he has not understood. You are to have YOU tomorrow, close under the wall.\n\nThere are perhaps two hours of light left.'),
  g('An engineer has built the town in clay on the table in front of WHO, with the breach marked by a thumb. He moves a row of beans up to the thumb mark. The beans, he explains, are YOU, and they are yours.\n\nThere is still some daylight on the towers.'),
  g('WHO wants the wall tomorrow, and has said so three times. YOU will go in on the left, and you will go in with them. Someone asks about the second wall. WHO says that it is a good question.\n\nThe evening is quiet, and rather fine.'),
];
/** COLUMN the men with you ("the column", "your escort"); HEAD the ones in front */
export const ROAD: FieldLine[] = [
  g('The road goes in between two hills, and COLUMN has closed up without being told to. The two men sent ahead should have been back by now. It is very quiet.'),
  g('There were herdsmen on the slope an hour ago, and now there are none. HEAD slowed some time back, and a centurion is looking up at the trees with his mouth a little open, listening.'),
  g('The mules will not go on. The driver hits the first of them, and it puts its ears back and looks up at the rocks. COLUMN stands in the road behind it, bunching.'),
  g('Somebody has left a cooking fire by the road, with a pot on it, and the pot is still warm. HEAD went by without remarking on it. It is a good pot. Nobody leaves a pot like that.'),
  g('A pebble comes down the slope and stops in the road. COLUMN goes past it, each man looking at it as he goes. Then there is another.'),
];

/** the answers of the lead scenes for officers: good and ill */
export const R_ORDERS: FieldLine[] = [g('They write it down, and read it back, and go.'), g('You say it once, in the order in which it has to be done. They like that, and go out talking.'), g('Each man has his place and knows who is on his left. There is nothing more to be said, and nobody says it.'), g('They salute and go, and the tent is suddenly very large.')];
export const R_RIDE: FieldLine[] = [g('From the last rise you can see how they mean to stand, and you change one thing'), g('You sit on your horse for as long as it takes to say the alphabet, and come back with their whole left wing in your head'), g('There is a sunken lane on their right that nobody had mentioned. You send four cohorts to it'), g('An old peasant is ploughing between the armies, as if it were any morning. He tells you where the ground is soft')];
export const R_SEEN: FieldLine[] = [g('You ride too near, are seen, and come back at a gallop in front of the whole army'), g('You take the mist for the ground, and place a wing by it. When the mist goes, so does the plan'), g('Your horse puts a foot in a hole within sight of both sides. Theirs cheer'), g('You look for so long that when you come back the officers have begun to give orders of their own')];
export const R_SPEECH: FieldLine[] = [g('You are short, and you name the men who did well last time. The shouting goes on after you have stopped'), g('You tell them what there is to eat in the enemy\'s camp. It is the best received speech of your life'), g('You walk along the front and talk as you go, not loudly, and the ranks lean in to hear. They go out leaning'), g('You begin with a joke against yourself. An old centurion laughs first, and then you have them all')];
export const R_WIND: FieldLine[] = [g('The wind takes most of it. The rear ranks ask each other what you said'), g('You speak of honour for too long to men who have been standing since midnight with their packs on'), g('You lose your place in the middle, and begin again further back. They have all noticed'), g('You promise them an easy day. You see the old soldiers look at each other')];
