// Pompey's third triumph, 28 and 29 September 61 BC, and what came after it: the placards and the pearls, the birthday and
// the prisoners, and in June 60 BC the consul Metellus in prison with the Senate climbing in to him through the wall,
// because of the land for Pompey's soldiers. A man who served in the East in those years may march. A prisoner who was
// given water that day knows the man who gave it, when Clodius lets him out (engine/romeVisitors.ts vis_tigranes, 58 BC).
// A man who is elsewhere hears of the two days once (data/homeNews.ts pompey_triumph).
// Sources:
// - two days, and not time enough; the names of the nations on boards; a thousand strongholds, nine hundred cities, eight
//   hundred pirate ships, thirty-nine cities founded; the revenue raised from fifty millions to eighty-five; no soldier
//   with less than fifteen hundred drachmas; the captives: Plutarch, Pompey 45; Appian, Mithridatic Wars 116–117.
// - the day, his birthday; the gaming board of two stones, three feet by four, the moon of thirty pounds of gold, the square
//   mountain of gold with deer and lions and fruit, thirty-three crowns of pearls, the sundial, his own head in pearls:
//   Pliny, Natural History 37.12–16. The balsam tree: 12.111.
// - the chariot set with stones, the cloak of Alexander, "if anyone can believe it", the kings' children, nobody put to
//   death in the prison, all of them sent home at the public cost, except the princes: Appian 117 (who has Aristobulus
//   killed all the same: he was not, Josephus, Antiquities 14.79, 14.92; so nobody here says how many).
// - Metellus Creticus' two Cretan chiefs, taken from his triumph by Pompey: Velleius 2.34, 2.40; Dio 36.19.
// - Pompey glad that his army was dismissed, and got nothing by it: Dio 37.49–50; the tribune Flavius' land bill, the
//   consul Metellus Celer put in prison, the tribune's bench across the door, the hole in the wall, Pompey ashamed: Dio
//   37.50.1–4; Cicero, To Atticus 1.18.6, 1.19.4, 2.1.8. The embroidered toga: To Atticus 1.18.6.
import type { GameState, Person } from './types';
import { fastiOnRails } from './fasti';
import { chain, day, inCity, scene } from './hingeDays';
import { lived, servedIn } from './hingeMarks';
import { isFreedman } from './libertusState';
import { figure, isFree, republicStands } from './timeline';
import { player } from './util';

chain('triumph61', 'The Third Triumph of Pompey', 'hg_tri_boards');
const KEYS = ['pompey_m', 'pompey'];
const pompey = (s: GameState): Person | undefined => KEYS.filter((k) => isFree(s, k)).map((k) => figure(s, k))[0];
const track = (s: GameState): boolean => republicStands(s) && fastiOnRails(s) && !!pompey(s) && !s.families[pompey(s)!.familyId]?.isPlayer && !s.world.wars.some((w) => /Mithridates/.test(w.name));
const here = (s: GameState): boolean => track(s) && inCity(s);
const hisMan = (s: GameState): string | null => (servedIn(s, ['asia', 'cilicia', 'syria'], -67, -62) ? null : 'You did not serve under him in the East.');
const both = (n: number, why: string): [string, number, string][] => KEYS.map((k) => [k, n, why]);

scene({
  id: 'hg_tri_boards', key: 'triumph61', n: [1, 3], image: '🏆', title: 'Fourteen Nations', who: here,
  text: (s) => `The twenty-eighth of September. It takes two days, and they have had to leave things out. First come the boards, and a man beside you who can read is doing it for the street. Pontus, Armenia, Paphlagonia, Cappadocia, Media, Colchis. The Iberians. The Albanians. "Where is that?" says somebody. Nobody knows. A thousand forts, nine hundred cities, eight hundred pirate ships. The taxes were fifty millions a year and he has made it eighty-five. No man in his army got less than fifteen hundred.\n\nAfter the boards it is things. There is a gaming board four feet long made of two single stones, with a gold moon on it that weighs thirty pounds. There is a mountain, a square one, of gold, with deer and lions on it, and a vine growing round it. There is a small tree in a tub, that weeps something worth twice its weight in silver. Thirty-three crowns of pearls. Then, by itself on a litter, comes the head of Pompey, larger than life, with the hair swept back from the forehead as he wears it, all done in pearls.\n\nIt goes by at the height of your own. ${player(s).senator ? 'You are on the senators\' stand, and the row is silent. "On a woman, I understand it," says someone at last. "What is a man to do with that?"' : 'The street has cheered everything so far, down to the mules. It is not sure about this one.'}`,
  choices: [
    { label: 'March. You were there.', only: hisMan, say: 'You go behind the wagons in a clean tunic with a branch of laurel, between a man who lost his teeth at the Euphrates and one who never stops singing. The songs are about the general, and are not respectful. A child in the front row shouts your name, and you never find out whose child it was', gain: { dig: 2, stress: -6, pop: 2, like: both(6, 'you marched in my triumph') }, record: 'marched in the third triumph of Pompey.' },
    { label: 'Cheer the head too.', say: 'Somebody has to begin. It goes up the street ahead of the litter like fire in stubble, and by the Circus they are all sure that it is the finest thing in the whole show', gain: { pop: 2, like: both(3, 'you cheered at my triumph') } },
    { label: 'Add up the numbers on the boards.', say: 'You do it twice. It is more than the treasury has had in it since there was a treasury. He could have come up from Brundisium with the whole of that army behind him, and he sent them home to their mothers and is walking in with some wagons', gain: { up: 'stewardship' } },
    { label: 'Say that it is a poor thing to lose your head in Asia.', risk: { p: 0.3, what: 'his friends are in the row behind', say: 'They ask you to say it again a little louder. By evening he has heard it, and has not laughed', gain: { stress: 3, like: both(-8, 'you made a joke about the pearls') } }, say: 'It is not much of a joke, but it is the first anyone has made all day, and you hear it again before dark, from three people, each of whom had thought of it himself', gain: { dig: 1, stress: -3 } },
  ],
});
scene({
  id: 'hg_tri_birthday', key: 'triumph61', n: [2, 3], image: '⛓', title: 'His Birthday', who: here,
  text: (s) => `The twenty-ninth. He is forty-five today. The captives come before him, and they are not in chains; each is wearing what he wears at home. There are the pirate captains, who look like prosperous grocers. Five sons of Mithridates are walking in a row, and two of his daughters. The king of the Jews has come, and the wife of the king of Armenia, and the king of Armenia's son, Tigranes, who dined with Pompey as his friend one evening and was put under guard the next day. He is about thirty. He is keeping his eyes on the back of the man in front.${player(s).senator ? ' Two Cretans are not here, though Metellus on your left had been counting on them for his own triumph. Pompey took them away from him, and then did not use them.' : ''}\n\nThen comes the chariot, with stones set in it, and Pompey. He has a cloak round him that belonged to Alexander the Great. It was found among the old king's things, and it has a mark on it to say so, and you may believe it if you can. His is a broad, fresh, sleepy sort of face. He has triumphed over Africa, and over Europe, and now over Asia, and there is no more of the world. It is a hot day. The line of the captives has stopped in front of you, because of something ahead with a mule.`,
  choices: [
    { label: 'Hand the Armenian your water.', say: 'He takes it without looking round, and drinks half, and passes it to the woman beside him. Then he does look round. He says a word that you do not know, very exactly, as one gives a receipt. The mule has been got to its feet. They all go on', gain: { stress: -2, dig: 1, clients: 1 }, mark: ['tigranes', 1] },
    { label: 'Walk along beside them as far as the Forum.', only: (s) => (isFreedman(s) ? null : 'You have never been brought to Rome.'), say: 'There is no rope between you, only a kind of space, and you keep on the edge of it. You came in by this gate yourself once, behind something. Where the road goes up to the Capitol there used to be a place for turning prisoners off to the left, to be killed. Today nobody is turned off', gain: { stress: 3, up: 'learning', pop: 2 } },
    { label: 'Look at Pompey, and at nothing else.', say: 'He is looking for somebody in the crowd. He goes on doing it all down the street, with his hand up, smiling at the wrong people. Afterwards they said that it would have been a good day for him to die, and it was meant as a compliment', gain: { up: 'intrigue', stress: 1 } },
    { label: 'Shout that his soldiers want their land.', say: 'It is taken up at once by some men behind you with brown faces. He hears it. He turns his head and nods, several times, a man who has never yet asked for a thing and not been given it', gain: { by: [['populares', 4], ['optimates', -2]], like: both(5, 'you spoke up for my soldiers at the triumph') } },
  ],
});
const celer = (s: GameState): boolean => (s.magistrates.consul ?? []).some((id) => { const p = s.people[id]; return !!p?.alive && !p.exiled && p.id !== s.playerId && p.nomen === 'Caecilius' && (p.cognomen ?? '').startsWith('Metellus'); });
scene({
  id: 'hg_tri_wall', key: 'triumph61', n: [3, 3], image: '🧱', title: 'A Hole in the Wall', who: (s) => here(s) && celer(s),
  text: (s) => `June. Pompey has no army now, and has found out what that means. He has asked the Senate for two things, land for his soldiers, and a vote that everything he did in the East shall stand; and for nine months they have been going through it with him clause by clause${isFree(s, 'cato') ? ', Lucullus from one side and Cato from the other' : ', with Lucullus at the head of them'}. He sits there in his embroidered toga, that he was voted for the triumph, and says nothing.\n\nSo a tribune named Flavius brought a bill for the land, and the consul Metellus fought it until Flavius had him put in prison. Metellus thanked him, and summoned the Senate to meet him there. Flavius has set his bench down across the prison door and is sitting on it. No one may lay a hand on a tribune, or climb over one. A voice from inside is now telling some workmen, quite calmly, which part of the wall to take out.\n\n${player(s).senator ? 'The hole is about two feet across. An old consular goes in on his hands and knees, with his toga over his arm. The next in the line is you.' : 'There is a crowd, and people are selling things to it. The hole is about two feet across. An old man with a purple stripe is going in on his hands and knees, and the crowd is giving him advice.'}`,
  choices: [
    { label: 'Go in.', only: (s) => (player(s).senator ? null : 'You are not a senator.'), say: 'There are eighty of you in there by noon, sitting on the floor in the order of your rank. Metellus asks for opinions on the corn supply. You have been in the House for years, and have never known it so attentive', gain: { dig: 3, by: [['optimates', 5], ['populares', -2]], like: both(-3, 'you crawled in to Metellus') }, record: 'climbed into the prison to sit in the Senate with the consul Metellus.' },
    { label: 'Go and tell Pompey what it looks like from here.', check: { stat: 'oratory', dc: 11, say: 'He thinks that you have come to laugh at him, and he has had a good deal of that. He says that Flavius is a free man, and turns over some papers', gain: { stress: 3, like: both(-2, 'you came to me about Flavius') } }, say: 'He goes red, slowly, from the neck up. "With a pick-axe?" he says. Within the hour he has sent to Flavius to get up and go home, and says that it was Metellus who asked it of him. Metellus says that he did not. In the winter Pompey will begin to be seen with Caesar', gain: { dig: 3, inf: 3, like: both(6, 'you told me the truth about Flavius') } },
    { label: 'Bring Flavius a cushion.', say: 'It is a wooden bench, and he has been on it since dawn. He says that he would be obliged. He tells you, low, that he had not at all thought of the wall', gain: { stress: -4, by: [['populares', 3]], pop: 1 } },
    { label: 'Cheer the bricks as they come out.', only: (s) => (player(s).senator ? 'It would not do, in a senator.' : null), say: 'You cheer each one. When a praetor with a large behind sticks fast there is a silence of pure happiness from one side of the Forum to the other', gain: { stress: -6, pop: 1 } },
  ],
});

day({ id: 'tri_days', at: [-61, 8], ready: track, scenes: (s) => (inCity(s) ? ['hg_tri_boards', 'hg_tri_birthday'] : []), after: lived('triumph61') });
day({ id: 'tri_wall', at: [-60, 5], ready: (s) => track(s) && celer(s), scenes: (s) => (inCity(s) ? ['hg_tri_wall'] : []) });
