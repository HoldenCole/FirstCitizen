// The bridge of boats (R538b): October 312, seen from the walls of Rome by a man shut in with Maxentius, from
// Constantine's camp by a man who has gone over to him or whose legion marches with him, and on the Danube, the next
// spring, by a soldier of Licinius. The sign in the sky and the Sibyl's answer are engine/christianEmpire.ts
// milvian_vision; the battle itself, and its place in the war, are there too.
// Sources:
// - the corn from Africa stored for a siege, Maxentius not leaving the city: Panegyrici Latini 12(9).16; Lactantius, On
//   the Deaths of the Persecutors 44.1–4. The bridge of boats with its fastenings: Zosimus 2.15.3–4; Eusebius, Life of
//   Constantine 1.38. The owls that settled on the wall: Zosimus 2.16.2.
// - the games for the day of his accession, the people calling out with one voice that Constantine could not be beaten, the
//   Senate's men sent to the Books: Lactantius 44.7–8. The line with the river at its back, the horse breaking first, the
//   guards who stood till they covered the ground they stood on: Panegyrici 12(9).16–17; Zosimus 2.16.
// - the head on a spear through the city, and sent to Africa: Panegyrici 12(9).18.3, 4(10).31–32; Zosimus 2.17.1; the entry,
//   the people pressing up: Panegyrici 12(9).19. The Senate's vote of the first name in the college: Lactantius 44.11. The
//   Praetorians and the horse-guard broken up, their camp pulled down: Zosimus 2.17.2; Aurelius Victor 40.25.
// - the sign on the shields: Lactantius 44.5.
// - Licinius and Constantia at Milan, his army on the Danube frontier, Maximinus Daia crossing in the winter through Bithynia:
//   Lactantius 45; the prayer an angel gave in the night, written out and passed to the tribunes, said three times with
//   helmets off; seventy thousand against thirty thousand; the first of May was Daia's day, so he was met on the last of
//   April; Daia in a slave's clothes: Lactantius 46–47.
import type { GameState } from './types';
import { figure } from './timeline';
import { legionSide } from './civilwar';
import { chain, day, inCity, inRanks, scene } from './hingeDays';
import { isChristian } from './religionState';
import { player } from './util';

chain('pons', 'The Bridge of Boats', 'hg_pons_corn');
const war = (s: GameState): boolean => s.era === 'civil_war' && s.people[s.sflags.cwRebel]?.hist === 'constantine' && s.sflags.cwRebel !== s.playerId && s.sflags.throneClaim !== s.playerId;
const withConstantine = (s: GameState): boolean => (s.player.soldier ? legionSide(s) === 'rebel' : s.sflags.cwSide === 'rebel');
/** with Constantine's army on the road to Rome: his soldier, or a man of the city who went over to him */
const camp = (s: GameState): boolean => player(s).alive && !player(s).exiled && (s.flags.hgx_labarum === 1 || (war(s) && withConstantine(s) && (!!s.player.soldier || inCity(s))));
const walls = (s: GameState): boolean => inCity(s) && !withConstantine(s) && !s.flags.hgx_labarum;
const constantineRules = (s: GameState): boolean => s.people[s.princepsId ?? '']?.hist === 'constantine';

scene({
  id: 'hg_pons_corn', key: 'pons', n: [1, 4], image: '🌾', title: 'Corn for a Siege', who: (s) => walls(s) && war(s),
  text: (s) => `October. Constantine has taken Turin and Verona, and is somewhere on the Flaminian road. Maxentius has not gone out to meet him. He has two whole years of African corn in the city, they say, and walls that Aurelian built and he has raised to twice the height, and no one has ever taken Rome from outside them. A soothsayer once told him that he would die if he went out of the gate.\n\nBeyond the Milvian Bridge his men are pinning boats together, two lines of them side by side, held in the middle with iron pins. If the bolts are pulled it comes in half. It is meant for the other side's horse. ${player(s).senator ? 'A prefect\'s clerk comes to your house with a list. Senators have been invited to lend the emperor gold for the guard. It is the third invitation this year.' : 'A clerk with two guardsmen is going down your street, house by house. Every free man is to give three days\' work on the ditch, or the price of three days.'}`,
  choices: [
    { label: 'Give the days, or the gold, as you are asked.', say: 'You are written down as having given. From the top of the wall by the Flaminian Gate you can see the boats, and somebody small walking up and down on them', gain: { stress: 2, inf: 1, dig: 1 } },
    { label: 'Buy corn yourself, now, and store it.', say: 'You are not the only one with the thought. The baker\'s boy tells you the price as you come in and a different one as you go out', gain: { money: -300, stress: -3, clients: 1 } },
    { label: 'Ask the clerk what the pins are for.', risk: { p: 0.3, what: 'he writes your name on another list', say: 'He writes it with some care. For ten nights you listen for boots on the stair', gain: { stress: 7 } }, say: 'He tells you, because he is proud of it. It was an engineer\'s idea, and there was a prize. "And if we are the ones on it?" you ask. He says that has been thought of', gain: { up: 'intrigue' } },
  ],
});
scene({
  id: 'hg_pons_circus', date: [312, 9], key: 'pons', n: [2, 4], image: '🏟', title: 'The Birthday of the Reign', who: walls,
  text: 'The twenty-eighth of October. Six years ago today Maxentius took the purple, and there is racing for it as there is every year. There are a hundred thousand people in the Circus. The guards have been going out over the boats since it was light, and they say that the two armies are already in sight of each other beyond the river. The emperor is not with his. He is in his box.\n\nThe Greens come in by a length. Nobody cheers. In the silence somebody at the top calls out, and then a block calls it, and then the whole of that side, as if they had practised: "Constantine cannot be beaten! Constantine cannot be beaten!" The emperor gets up in his box and goes out. A little later some senators are seen hurrying up toward the Palatine, where the Sibyl\'s books are.\n\nThe man next to you has his mouth open. He is waiting to see what you will do.',
  choices: [
    { label: 'Shout it.', say: 'It is extraordinary how easy it is with a hundred thousand others. Outside, the guards are standing in their files looking at the ground, and nobody is arrested, which frightens you more than anything else today', gain: { pop: 2, stress: 3 } },
    { label: 'Sit still, and see who is shouting.', say: 'It began among some men in new cloaks who do not sit there as a rule. By the third time it was everybody', gain: { up: 'intrigue', stress: 1 } },
    { label: 'Leave, and get your people indoors.', say: 'You are three streets away when you hear it start again. An owl is sitting on the wall by the gate in full daylight, and then you see that there are a great many of them, all along it', gain: { stress: -2 } },
  ],
});
scene({
  id: 'hg_pons_wall', date: [312, 9], key: 'pons', n: [3, 4], image: '🏰', title: 'From the Wall', who: walls,
  text: 'The same day. He has gone out. The Books told him that on this day the enemy of the Romans would perish, and he took it for a compliment. The guards had gone over the boats already, and the horse, and he went after them so fast that his standard was left behind at the gate.\n\nIt is two miles. From the top of the wall there is a brown cloud beyond the river, and now and then something flashes in it. Nobody up here speaks. Toward the ninth hour the cloud comes nearer, all at once, along its whole length. There is a black mass at the water, getting bigger. Then the line across the river is not there any more. It has opened in the middle. You cannot hear anything. It is only that the river, which was brown, has all at once a great many colours in it.\n\nBelow you men are beating on the Flaminian Gate to be let in. The officer of the gate has gone somewhere, and the men at the windlass are looking up at the people on the wall.',
  choices: [
    { label: 'Call down to them to open.', say: 'They open one leaf. They come in for an hour, at a run, without shields, and none of them says thank you. A boy in a guardsman\'s belt asks you where he can get another tunic', gain: { pop: 2, clients: 2, stress: 3 } },
    { label: 'Call down to them to keep it shut.', say: 'It stays shut. The beating goes on until dusk, and then there is less of it. In the morning you are told by several people that it was a wise order, and that they had been about to give it', gain: { dig: 2, stress: 6 } },
    { label: 'Go down and out by the postern, and pull men from the water.', risk: { p: 0.2, what: 'you are hurt', say: 'A horse comes down the bank on top of you. You are carried home by two of the men you had pulled out', gain: { health: -12, dig: 2, clients: 2 } }, say: 'The guards had stood where they were put until there were none of them standing. These are the others, Moors and Italians. They are heavy, in mail. You get seven', gain: { dig: 3, clients: 3, health: -3 }, record: 'pulled drowning men from the Tiber below the Milvian Bridge.' },
  ],
});
scene({
  id: 'hg_pons_entry', date: [312, 9], key: 'pons', n: [4, 4], image: '👑', title: 'The Head Comes First', who: (s) => inCity(s) && !withConstantine(s) && constantineRules(s),
  text: (s) => `The twenty-ninth of October. They dragged for him this morning, and found him in the mud under the wreck of his boats, with his armour on. So he comes back into the city by the gate he went out of. His head comes, on a spear, and people who took his money at the games of the spring are running along beside it, throwing things.\n\nBehind it rides Constantine: tall, thick in the neck, not smiling, and turning his head from side to side so that everyone may have seen him. There are letters on his soldiers' shields that you do not know. ${player(s).senator ? 'The Senate meets that day. He tells it that he has rid the city of a tyrant, and that it will have its old dignity back. It votes that his name shall stand first among the emperors. The question of who lent gold to whom is not raised, by anybody, with a good deal of care.' : 'In the evening it is given out that the Praetorian Guard, which has made and unmade emperors since Tiberius, is broken up. Their camp is to be pulled down. The men may go to the Rhine or go home.'}\n\nThat night there is a knock at your door. It is a guardsman with a bundle. You have seen him often on the Palatine steps. He would like to be nobody for a few days.`,
  choices: [
    { label: 'Take him in.', say: 'He mends the stable roof, and does not go to the window. In a month he is a carter from Ostia. He tells you once how it was: they had been told to stand, and they were not told anything else', gain: { clients: 2, stress: 4, dig: 1 } },
    { label: 'Give him a tunic and some money, and shut the door.', say: 'He puts his sword down on your step, very quietly, and goes off up the street trying to walk like someone else', gain: { money: -40, stress: 1 } },
    { label: 'Go out and see the new emperor\'s men about it.', say: 'They thank you, and ask how you came to know him. You find that you have to explain that at some length', gain: { inf: 2, stress: 3, like: [['constantine', 3, 'you gave up one of Maxentius\' guards']] } },
  ],
});
// ————— Constantine's side —————
scene({
  id: 'hg_pons_camp', key: 'pons', n: [1, 3], image: '☧', title: 'Letters on a Shield', who: camp,
  text: (s) => `The twenty-seventh of October, on the Flaminian road, with the roofs of Rome like a line of gravel in the south. ${(s.player.soldier?.enlistedYear ?? 0) < s.year ? 'You have crossed the Alps with this army and there were forty thousand of you, and there are fewer now.' : 'You came to this army late, when it was already in Italy. The others crossed the Alps with it, forty thousand of them, and there are fewer now, and they let you know it.'} The men in there have three times as many, and the corn of Africa, and walls.\n\nTonight the order has come round to paint a sign on every shield before morning, a letter X with its top bent over. The emperor dreamed it. The old hands have marched under Mithras and the Sun and Mars of the Helvetii, and they are not particular, but they like to know. ${isChristian(s) ? 'You know what it is. You have made it with your thumb, on your forehead, in the dark, for years, and here is a decurion doing it with whitewash.' : 'There is one pot of whitewash to a tent. They have asked you what it says.'}`,
  choices: [
    { label: 'Paint it, and say it is for luck.', say: 'That is good enough for them. Your shield has a wolf on it already, and the wolf looks out through the letter as if through a fence', gain: { bond: 4, stress: -2, dig: 1 } },
    { label: 'Tell them what it is.', say: 'They hear you out. One of them had an aunt. "The one that was nailed up?" says another. "And he sends dreams to our man?" They think about it. In the end they paint it rather larger than they were told to', gain: { up: 'learning', stress: 2, like: [['constantine', 4, 'you told the men whose sign it was']] } },
    { label: 'Leave your shield as it is.', say: 'The centurion holds up his lamp to it in the morning, and there is no time, and he lowers it again. All day you feel that you are the only man in the army with no clothes on', gain: { regard: -3, stress: 3, dig: 1 } },
  ],
});
scene({
  id: 'hg_pons_charge', date: [312, 9], key: 'pons', n: [2, 3], image: '⚔', title: 'Red Rocks to the River', who: camp,
  text: 'The twenty-eighth. No one had believed that he would come out, and he has come out, and drawn up his whole army with its back to the Tiber, so close that the last rank have their heels in the water. Somebody behind you begins to laugh, and cannot stop.\n\nConstantine takes the horse in himself. Theirs breaks, and rides down its own foot on the way back. After that it is not a battle, except in one place. The Praetorians stand. They have nobody on their right or on their left. They have been well paid for a long time, and they are not going to run in front of the city. Your line has come up against them. Beyond them there is a bridge made of boats, black with men, and it has begun to sag in the middle.',
  choices: [
    { label: 'Go at the Praetorians.', die: { p: 0.1, how: 'killed at the Milvian Bridge, in Constantine\'s line' }, say: 'They have to be taken one at a time. When it is over they are lying in their ranks, each on his own piece of ground, and you could draw up a new guard by setting them on their feet', gain: { dig: 5, renown: 6, health: -10, like: [['constantine', 6, 'you broke the Praetorians at the bridge']] }, record: 'broke the Praetorians at the Milvian Bridge under Constantine.' },
    { label: 'Ride round them, for the boats.', die: { p: 0.05, how: 'drowned at the Milvian Bridge in the hour of victory' }, say: 'You are at the end of the boats when the pins go. There is a crack, and the two halves swing away from each other quite slowly, and everyone on it is suddenly in the river in his armour. One of them has a purple cloak', gain: { dig: 3, renown: 3, stress: 4 } },
    { label: 'Call on them to throw down their swords.', check: { stat: 'oratory', dc: 13, say: 'One of them answers you, with a word that you had not heard since you left home', gain: { health: -5, stress: 2 } }, say: 'About sixty do. They look round at the others while they are doing it. Constantine asks you afterwards, not angrily, what he is supposed to do with sixty Praetorians', gain: { dig: 4, regard: 2, clients: 2 } },
  ],
});
scene({
  id: 'hg_pons_gate', date: [312, 9], key: 'pons', n: [3, 3], image: '👑', title: 'The First Time You See Rome', who: camp,
  text: 'The twenty-ninth of October. Maxentius has been got out of the mud. You march in behind his head. It goes in front on a spear, and they have been told to turn it now and then so that both sides of the street can see.\n\nThey are hanging out of the windows. They shout for Constantine as though they had been praying for him since they were children, and it may be that they had. He looks at everything. It is noticed in your rank that when the column comes to the slope of the Capitol, where every man who ever rode in like this has gone up to thank Jupiter, there is a moment, and a kind of muttering at the front, and then it goes on past, to the Palatine. An old man by the road has seen it also. "Where is he going?" he says to you.',
  choices: [
    { label: 'Tell him that you do not know.', say: '"Forty years I have lived on this corner," he says. He watches the rest of the army go past, waiting for someone who will turn left', gain: { stress: 1, dig: 1 } },
    { label: 'Tell him to look at the shields.', say: 'He does look, for some time. His eyes are bad. He says that it is a funny sort of eagle', gain: { up: 'learning' } },
    { label: 'Go up to Jupiter yourself, when you are dismissed.', say: 'There are a good many soldiers on the steps when you get there, all of them with their shields turned to the wall. The priest has not had such a morning in years, and does not ask you whose men you are', gain: { stress: -5, bond: 2 } },
  ],
});
// ————— Licinius' army, the winter and the spring after —————
chain('tzirallum', 'The Prayer at Tzirallum', 'hg_tzi_milan');
const danube = inRanks('pannonia', 'moesia');
const licinius = (s: GameState): boolean => !figure(s, 'licinius')?.deathYear && s.year < 324 && !s.flags.persecution;
scene({
  id: 'hg_tzi_milan', key: 'tzirallum', n: [1, 3], image: '✉', title: 'A Wedding in the West', who: danube,
  text: 'February. Rome has a new master and your army has read about it. Constantine beat Maxentius at a bridge in the autumn, and now your own emperor, Licinius, has gone off to Milan to marry his sister. The Danube is half frozen. You have the same boots that you had last year.\n\nThen a man comes in from the Bosporus who has killed two horses. Maximinus Daia, who rules the East, has not been asked to the wedding. He has marched his army through Bithynia in the snow, so fast that his mules are lying dead all along the road, and he is across the strait. Between him and here there are two towns with a garrison, and a great deal of Thrace. There are thirty thousand of you, if everybody comes. The centurion wants to know who can be ready by morning.',
  choices: [
    { label: 'Be ready by morning.', say: 'You march in the dark, and are still marching in it when it comes round again. Licinius has got back from Milan so quickly that they say he has not unpacked his bride', gain: { regard: 4, renown: 2, stress: 2, health: -3 } },
    { label: 'Ask him first about the boots.', say: 'He says that he will see. Two days out there is a wagon at the roadside, with a quartermaster and a list, and eighty pairs of boots. He has seen', gain: { bond: 5, regard: -1 } },
    { label: 'Write home before you go.', say: 'You say that you are well, that it is cold, and that there will be some marching. The man who carries it wants a coin to every hundred miles', gain: { money: -3, stress: -4 } },
  ],
});
scene({
  id: 'hg_tzi_prayer', key: 'tzirallum', n: [2, 3], image: '🙏', title: 'Words to Learn by Heart', who: danube,
  text: 'The end of April, near Tzirallum, on the Thracian plain. Daia is camped eighteen miles off with seventy thousand men. He has vowed to Jupiter that if he wins he will wipe out the Christians to the last name. Everyone in your lines knows that. The deserters bring it over with them.\n\nYour own emperor had a dream last night. A secretary has written it down, and there is a copy for every tribune and every centurion, and now you are sitting in a ring learning it by heart like boys at school. "Greatest God, we beseech thee. Holy God, we beseech thee. We commend to thee all justice." It does not say which god. The man on your left has asked, and he was told to learn it as it stands.',
  choices: [
    { label: 'Learn it, and teach the slow ones.', say: 'There are nine lines. By sunset you have all got it, and a Dardanian who cannot count beyond ten has it best of anyone, because he sings it', gain: { bond: 5, regard: 3 } },
    { label: 'Say it over, and think of your own gods.', say: 'It fits them well enough. It was plainly written by somebody who had thought of that', gain: { stress: -4 } },
    { label: 'Ask the secretary where he got it.', say: 'An angel stood by the emperor in the night, he says. He is a careful man with ink on his lip. You ask if it was dictated, and he says that the emperor knew it by heart when he woke, all but one line, and that they found him one', gain: { up: 'learning', regard: -1 } },
  ],
});
scene({
  id: 'hg_tzi_field', key: 'tzirallum', n: [3, 3], image: '⚔', title: 'Three Times, with Helmets Off', who: danube,
  text: 'The last day of April. The plain is bare; there is a name for it that means that. The two lines are close enough to see faces, and there are more than twice as many faces over there. Then an order comes, and thirty thousand of you put your shields on the ground and take off your helmets.\n\nIt is very odd, to stand bareheaded in front of an enemy with your hands up. The officers begin and you say it after them. "Greatest God, hear us. We stretch out our arms to thee." You say it three times. You can hear that they have gone quiet over there, and are listening to it. Then you put your helmets on again and pick up your shields, and it seems to you that there are fewer of them than there were.',
  choices: [
    { label: 'Go in at a run with the first line.', die: { p: 0.08, how: 'killed at Tzirallum, in Licinius\' line' }, say: 'They stand and are cut down as if they had come for that. They have forgotten how many they are. By the time it is dark half of them are on the ground, and the other half have thrown away their arms', gain: { renown: 6, dig: 3, health: -8 }, record: 'fought at Tzirallum under Licinius against Maximinus Daia.' },
    { label: 'Keep step, and keep the line straight.', die: { p: 0.03, how: 'killed at Tzirallum, in Licinius\' line' }, say: 'It is less like fighting than like reaping. Someone says that Daia threw off his purple and put on a slave\'s tunic, and that he has been seen at the strait already. A hundred and sixty miles, in a night and a day', gain: { regard: 4, renown: 2, health: -3 } },
    { label: 'Look for the man in purple.', die: { p: 0.05, how: 'killed at Tzirallum, in Licinius\' line' }, say: 'You find the purple. It is lying in a ditch, with a brooch still in it. The brooch is a good one', gain: { money: 400, renown: 2, stress: 1 } },
  ],
});

const before312 = (s: GameState): boolean => war(s) && !s.flags.milvianDone;
day({ id: 'pons_corn', at: [312, 9], ready: before312, scenes: (s) => (walls(s) ? ['hg_pons_corn'] : camp(s) ? ['hg_pons_camp'] : []),
  after: (s, seen) => { if (seen && camp(s)) s.flags.hgx_labarum = 1; } }); // the side he was on: the war's own marks may be gone when it is over
// the day itself: the war is settled in the same month (engine/christianEmpire.ts milvianDone)
day({ id: 'pons_day', at: [312, 10], ready: (s) => !!s.flags.milvianDone && constantineRules(s),
  // the day is lived before anyone is called master of Rome, in the scene or in the news
  before: () => 'npc_princeps', tells: /Milvian Bridge|master of Rome|Maxentius|Constantine/,
  scenes: (s) => (camp(s) ? ['hg_pons_charge', 'hg_pons_gate'] : walls(s) ? ['hg_pons_circus', 'hg_pons_wall', 'hg_pons_entry'] : []) });
day({ id: 'tzi_milan', at: [313, 1], ready: licinius, scenes: (s) => (danube(s) ? ['hg_tzi_milan'] : []) });
day({ id: 'tzi_prayer', at: [313, 3], ready: licinius, scenes: (s) => (danube(s) ? ['hg_tzi_prayer', 'hg_tzi_field'] : []),
  news: () => 'News from the East: Maximinus Daia crossed into Europe with seventy thousand men, and Licinius beat him with thirty thousand on the last day of April, on a bare plain in Thrace, after his whole army had taken off its helmets and prayed. Daia got away dressed as a slave.' });
