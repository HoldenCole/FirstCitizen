// How the commanders of Conquest make war (R735): what each was known for in his own time, told in one line and seen in what
// he does (engine/conquest/mind.ts). A man who is not here takes his manner from his gift.
import type { Gift } from './shape';

/** lies in wait; will not fight; trusts to ships; marches day and night; storms at once; burns and drives off; buys friends; digs; goes straight for the heart */
export type Manner = 'snare' | 'shadow' | 'ships' | 'speed' | 'storm' | 'raid' | 'gold' | 'rock' | 'bold';
export const BY_GIFT: Record<Gift, Manner> = { horse: 'raid', foot: 'bold', walls: 'storm', march: 'speed', store: 'shadow', voice: 'bold' };
/** the line for a man who has none of his own; # is his name */
export const LINES: Record<Manner, string> = {
  snare: '# lies in wait where the road is narrow', shadow: '# likes hunger better than a battle', ships: '# trusts to his ships before his men', speed: '# marches day and night',
  storm: '# does not sit before a wall: he storms it', raid: '# burns the country and is gone', gold: '# buys what he cannot take', rock: '# fights with the spade first', bold: '# goes for whatever stands in front of him',
};
export const MANNERS: Record<string, [Manner, string?]> = {
  'Hannibal': ['snare', 'Hannibal hides an army as other men hide a knife'], 'Mago Barca': ['snare'], 'Maharbal': ['raid'], 'Hasdrubal Barca': ['speed'], 'Hanno': ['bold'], 'Himilco': ['ships'],
  'Fabius Maximus': ['shadow', 'Fabius will not fight. He follows, and waits'], 'Marcellus': ['storm', 'Marcellus does not sit before a wall: he storms it'], 'Claudius Nero': ['speed', 'Nero will march the length of Italy to catch you'], 'Sempronius Longus': ['bold', 'Sempronius wants his battle before the year is out'], 'Gaius Laelius': ['ships'], 'Gnaeus Scipio': ['bold'], 'Publius Scipio': ['rock'],
  'Julius Caesar': ['speed', 'Caesar is always nearer than you think'], 'Labienus': ['snare', 'Labienus plays the frightened man until you come close'], 'Titus Labienus': ['raid'], 'Decimus Brutus': ['ships'], 'Gaius Trebonius': ['rock'], 'Mark Antony': ['bold'], 'Quintus Cicero': ['rock'], 'Publius Crassus': ['speed'],
  'Vercingetorix': ['raid', 'Vercingetorix burns the corn before you reach it'], 'Ambiorix': ['snare', 'Ambiorix gives good advice, and waits in the woods'], 'Commius': ['raid'], 'Boduognatus': ['bold', 'Boduognatus comes out of the trees at a run'], 'Lucterius': ['raid'], 'Divico': ['bold', 'Divico once sent a Roman army under the yoke'], 'Viridovix': ['bold'],
  'Pompey the Great': ['ships', 'Pompey builds ships, and lets hunger fight for him'], 'Lucius Afranius': ['rock'], 'Marcus Petreius': ['shadow'], 'Gaius Curio': ['bold'], 'Domitius Ahenobarbus': ['rock'], 'Attius Varus': ['raid'], 'Metellus Scipio': ['gold'],
  'Mithridates': ['gold', 'Mithridates buys whole peoples. Ask them first'], 'Archelaus': ['rock', 'Archelaus holds a wall longer than any man alive'], 'Metrophanes': ['ships'], 'Neoptolemus': ['raid'], 'Arcathias': ['speed'], 'Dorylaus': ['bold'],
  'Cornelius Sulla': ['rock', 'Sulla digs first, and fights where he has dug'], 'Bruttius Sura': ['bold'], 'Lucius Lucullus': ['ships'], 'Licinius Murena': ['raid'], 'Lucius Hortensius': ['speed'],
  // the wars of a life (duces.ts)
  'Viriathus': ['snare', 'Viriathus runs, and there is a wood where he stops running'], 'Rhetogenes': ['speed'], 'Megaravicus': ['rock'], 'Jugurtha': ['gold', 'Jugurtha has bought better men than you. Ask in Rome'], 'Tacfarinas': ['raid', 'Tacfarinas is never where the smoke is'], 'Arminius': ['snare', 'Arminius knows how a legion marches: he has marched in one'], 'Calgacus': ['bold'], 'Eunus': ['bold'], 'Athenion': ['storm'], 'Corocotta': ['raid'], 'Zenicetes': ['ships'], 'Cniva': ['snare', 'Cniva lets you catch him, once, where the ground is soft'],
  'Aurelian': ['bold', 'Aurelian goes for the heart: they call him Hand on Hilt'], 'Probus': ['speed'], 'Zabdas': ['raid', 'Zabdas wears you out with horse, and rides away'], 'Zabbai': ['raid'], 'Timagenes': ['gold'],
};
