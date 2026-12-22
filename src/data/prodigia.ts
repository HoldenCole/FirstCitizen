// Prodigies in their years: what was reported to the Senate, as Livy, Julius Obsequens, Cicero, Tacitus, Cassius Dio
// and Ammianus give it. A line belongs to its year only and is told once in a life (engine/told.ts); in a year for
// which nothing is recorded one of the common kinds is told, which some town reported in most years. Livy complains
// (43.13) that by his own day nobody announced prodigies in public any more: under the emperors they are few.
import type { Line } from '../engine/told';

const at = (y: number, t: string): Line => [y, y, t];

/** 218 to 134 BC (Livy, books 21 to 45; Obsequens 14 to 27). */
export const PRODIGIA_LIVY: Line[] = [
  at(-218, 'In the cattle market an ox climbed to the third floor of a house of its own accord and threw itself down. In the vegetable market a child of six months cried "Triumph!" In Picenum it rained stones.'),
  at(-217, 'At Antium the reapers found the ears of corn bloody in the basket. At Capena two moons rose in daylight. On the Appian Way the statue of Mars and the images of the wolves were seen to sweat.'),
  at(-216, 'It has rained stones on the Aventine and at Aricia, and in the Sabine country the statues have sweated blood.'),
  at(-214, 'Crows have built a nest inside the temple of Juno at Lanuvium. At Mantua the water left by the Mincius looked like blood, and at Cales it rained chalk.'),
  at(-213, 'Lightning has struck the wall and gates at Caieta, and at Aricia the temple of Jupiter. In the river at Tarracina men saw warships that were not there.'),
  at(-212, 'On the Alban Mount it rained stones for two days. At Reate a great rock was seen to fly, and the sun was redder than it should be, like blood.'),
  at(-211, 'The Victory on the roof of the temple of Concord was struck by lightning and hung caught among the Victories below her. At Reate a mule has foaled.'),
  at(-210, 'At Tarquinii a pig was born with a man\'s face. At Anagnia the ground burned for a day and a night with nothing to feed it, and in the grove of Feronia four statues sweated blood.'),
  at(-209, 'At Privernum an ox spoke, and a vulture flew down into a shop in a crowded forum. At Sinuessa a boy was born with the head of an elephant, and it rained milk.'),
  at(-208, 'At Cumae mice have gnawed the gold in the temple of Jupiter. At Casinum a great swarm of bees settled in the forum, and the lake at Volsinii ran with blood.'),
  at(-207, 'At Frusino a child was born as big as one of four years, and nobody could say whether it was a boy or a girl. The diviners from Etruria want it put living into a chest and dropped in the sea, out of sight of land.'),
  at(-206, 'In the temple of Vesta the fire has gone out. At Alba two suns were seen, at Caere a pig was born with two heads, and the altar of Neptune in the Circus Flaminius ran with sweat.'),
  at(-204, 'Two suns were seen, and daylight broke in the night. At Lanuvium there was a dreadful noise in the temple of Juno.'),
  at(-203, 'On the Capitol the crows have torn the gold with their beaks, and eaten it. At Antium mice gnawed a golden crown, and the fields round Capua are covered with locusts.'),
  at(-202, 'At Velitrae the earth sank into great holes and swallowed the trees. At Cumae a part of the sun was missing, and it rained stones.'),
  at(-200, 'At Frusino a lamb was born with the head of a pig, at Sinuessa a pig with the head of a man, and in Lucania a foal with five feet.'),
  at(-193, 'The earth has shaken so often that people are tired of the holidays to atone for it. The consuls want it forbidden to report an earthquake on a day set aside for another earthquake.'),
  at(-192, 'An ox belonging to the consul Domitius has said, "Rome, beware." In Picenum a goat bore six kids at a birth, and at Arretium a boy was born with one hand.'),
  at(-191, 'In the Carinae two tame oxen climbed the stairs and came out on the roof of the house. The diviners have had them burned alive, and the ash thrown into the Tiber.'),
  at(-190, 'Lightning has struck the temple of Juno Lucina and broken the pediment and the doors. At Tusculum it rained earth, and at Reate a mule has foaled.'),
  at(-183, 'For two days it has rained blood in the precinct of Vulcan.'),
  at(-181, 'It has rained blood in the precincts of Vulcan and of Concord. The spears of Mars moved by themselves, and at Lanuvium the image of Juno wept.'),
  at(-174, 'At Veii a boy was born with two heads, and at Auximum a girl with teeth. In a clear sky a rainbow stood over the temple of Saturn, and three suns shone together.'),
  at(-173, 'At Lanuvium a great fleet was seen in the sky. At Privernum grey wool grew out of the ground, and in Gaul the plough turned up fish under the clods.'),
  at(-172, 'The column of ships\' beaks on the Capitol has been split from top to bottom in a storm. At Saturnia it rained blood in the town for three days.'),
  at(-169, 'At Cumae the Apollo on the citadel wept for three days and three nights. At Anagnia a cow has spoken, and is being fed at the public cost.'),
  at(-163, 'At Formiae two suns were seen by day, and at Gabii it rained milk.'),
  at(-152, 'A whirlwind has thrown down the column with the gilded statue before the temple of Jupiter on the Field of Mars. The diviners say it means the death of priests and magistrates.'),
  at(-136, 'Rhegium has burned down almost to the last house, and nobody can find how it began. At Puteoli hot springs broke out of the ground.'),
  at(-134, 'At Amiternum the sun was seen at night. A cow has spoken, and is being fed at the public cost.'),
];

/** 133 BC to the end of the Republic (Obsequens 27a to 71; Cicero; Plutarch, Sulla 7 and Caesar 69; Dio 53 and 54). */
export const PRODIGIA_OBSEQUENS: Line[] = [
  at(-133, 'At Ardea it rained earth. At Minturnae a wolf tore the sentry and got away in the confusion.'),
  at(-130, 'At Cumae the statue of Apollo wept for four days. Those who know say the god is weeping for the Greeks, who gave him to the place.'),
  at(-125, 'At Veii it rained oil and milk. Out of Africa they write of locusts so thick that when the sea drowned them the smell brought a plague.'),
  at(-124, 'On the Graecostasis, beside the Senate House, it rained milk. At Croton one bolt killed a flock, the dog and three shepherds.'),
  at(-122, 'In Gaul three suns and three moons were seen.'),
  at(-117, 'The spears of Mars moved in the Regia, and at Privernum seven acres of land sank into a hollow.'),
  at(-114, 'A knight\'s daughter, riding home to Apulia from the games, was struck dead by lightning, and her horse with her. The diviners say it touches the Vestals, and the knights.'),
  at(-104, 'Armies were seen in the sky, fighting, one out of the east and one out of the west, and the western gave way. The spears of Mars have moved in the Regia.'),
  at(-102, 'Stones rained in Etruria, and nine days of rites were kept for it. At Ameria shields and spears were seen fighting in the sky.'),
  at(-99, 'While a tribune was carrying his land bill two ravens fought in the air above the assembly, and tore each other with beak and claw.'),
  at(-98, 'A wolf came into the city and was killed in a private house. A horned owl was caught over the Capitol.'),
  at(-91, 'At Arretium, when the loaves were broken, blood ran out of the bread. Among the Vestini it rained stones and tiles for seven days, and a ball of fire crossed the sky from the north with a great noise.'),
  at(-88, 'Out of a clear sky came the sound of a trumpet, long and shrill, and the whole city stood still. The Etruscans say one age of men is ending and another is to begin.'),
  at(-65, 'Lightning has struck the Capitol. The bronze tablets of the laws have melted, and the gilded Romulus has been knocked down, with the wolf that gave him suck.'),
  at(-63, 'A beam of fire stood in the west and reached up the sky. At Spoletium there has been an earthquake.'),
  at(-56, 'In the Latin country near the city a rumbling was heard underground, and a dreadful clash of arms.'),
  at(-49, 'Blood has rained, statues have sweated, and in the city a mule has foaled. Several temples have been struck.'),
  at(-43, 'For the whole of this year the sun has been pale and has given little heat. The fruit has shrivelled on the trees without ripening.'),
  at(-42, 'About the third hour three suns were seen, which drew together into one. A mule has foaled by the temple of the Twelve Gods.'),
];

/** Under the emperors (Dio 53.20, 54.1, 73.14, 76.2, 78.25; Tacitus, Annals 12 to 15, Histories 1.86; Herodian 1.14;
 *  the Theodosian Code 16.10.1; Ammianus 23.3.3). */
export const PRODIGIA_IMPERIAL: Line[] = [
  at(-27, 'In the night after Caesar was given his new name the Tiber rose and covered all the low ground of the city, deep enough for boats. The diviners say it means that he will have the whole city under him.'),
  at(-22, 'The Tiber has flooded again. Lightning has struck the statues at the Pantheon, and the spear has fallen out of Augustus\' hand.'),
  at(51, 'Birds of ill omen have settled on the Capitol. The earth has shaken again and again and brought houses down, and the corn is short.'),
  at(54, 'Fire from the sky has burned the soldiers\' standards and tents. A swarm of bees settled on the summit of the Capitol, and a pig was born with the claws of a hawk.'),
  at(59, 'A woman has given birth to a snake, and another was killed by lightning in her husband\'s arms. The sun went dark, and all fourteen regions of the city have been struck.'),
  at(64, 'There is a comet. Things born with two heads, men and beasts, have been found thrown out in the street, and near Placentia a calf was born with its head in its leg.'),
  at(69, 'In the porch of the Capitol the reins have slipped from the hands of Victory in her chariot. The statue of Julius on the island in the Tiber turned round from west to east on a still day.'),
  at(192, 'Stars have been seen in full daylight, some of them hanging long in the middle of the air. The temple of Peace has burned to the ground with half the city\'s treasures in it.'),
  at(193, 'Three stars were seen close about the sun, so plain that the soldiers kept looking up at them and pointing them out to one another.'),
  at(204, 'Vesuvius is on fire, and roars so loud that it is heard in Capua.'),
  at(217, 'On the feast of Vulcan lightning struck the amphitheatre. The whole upper ring burned, and neither the rain nor all the water in the city could put it out.'),
  at(320, 'Lightning has struck the amphitheatre.'),
  at(363, 'In the night the temple of Apollo on the Palatine has burned down. They saved the Sibyl\'s Books, and very little else.'),
];

/** What some town reported in most years. */
export const PRODIGIA_COMMON: Line[] = [
  'At Reate a mule has foaled.',
  'A wolf ran through the city at dawn and got away by the Esquiline Gate.',
  'Lightning has struck the wall and the gate at Anagnia, and the grass burned round it.',
  'In the camp of a legion a swarm of bees has settled on the standards.',
  'At Caere a lamb was born with two heads. It did not live.',
  'An owl was seen by daylight on the roof of a temple, and would not be driven off.',
  'A gate at Fregenae has been struck by lightning, and a herdsman beside it, who is alive and cannot hear.',
  'At Lanuvium the snake in Juno\'s cave has left the cakes untouched.',
  'A spring near Falerii has turned red. The townspeople have fenced it, and written to Rome.',
  [-218, 312, 'The sacred shields of Mars were heard to clash in the night, though nobody had touched them.'],
];
