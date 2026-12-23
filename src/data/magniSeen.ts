// What one sees of a great man from the steps (R621). Each of the eight sorts (data/magni.ts) had one sight of it, and it was
// told of a man of 218 BC and of a man of AD 250 alike. These are three more for each; and a man of whom his own time had
// something to say is seen as they saw him.
import type { MagnusId } from './magni';

export const SEEN_MORE: Record<MagnusId, [string, string, string]> = {
  castra: ['He counts whatever is standing in a row: columns, clients, the pears on a stall', 'He has eaten his dinner before anybody else has found the salt', 'When it rains he looks up, and is seen to be happy'],
  iuris: ['He has never been heard to promise anything; he says that he sees no obstacle', 'He will stop in the middle of the street to finish a sentence, and carts wait for it', 'Two men once asked him the way, and each of them came away believing that he had been told he was right'],
  nummi: ['He knows what everything on you cost, and is sorry for you', 'He carries his own purse, and one hand is always there', 'He never buys a thing on the day that he has first seen it'],
  maiores: ['When he passes the house of a family with more consuls in it than his own he walks on the other side', 'He is not a tall man, and he has his chair put on a step', 'He calls people by their grandfathers\' names, and it is not always a mistake'],
  populus: ['He knows the name of every baker between here and the river, and shouts it', 'He is late everywhere, since nobody has ever seen him pass a beggar without a talk', 'His hand is red by noon from the hands that he has shaken'],
  graeca: ['There is ink on his thumb, and he keeps it folded in', 'He hums, and it is never anything that one has heard in Rome', 'Something square is always to be seen in the fold of his toga, and he says that it is accounts'],
  timidus: ['He laughs a moment before the end of any joke, to be on the right side of it', 'He asks who else is coming, and then he asks who told you', 'He agrees with you before you have finished, and again, with somebody else, when you have'],
  fessus: ['He has himself carried up the hill, and walks down it, and says that this is all he has learned', 'He asks every young man how old he is, and then does a sum, and shakes his head', 'He has stood at so many funerals that the flute-players nod to him'],
};
/** As his own time saw him: only what an ancient writer says, in our words. */
export const SEEN_OF: Record<string, string> = {
  fabius: 'He has a small wart on his upper lip, and he is slow to speak, and slower if you hurry him', // Plutarch, Fabius 1
  scipio_p: 'He goes up to the Capitol before it is light and sits there by himself; the dogs do not bark at him, or so the watchman says', // Livy 26.19; Gellius 6.1
  marcellus: 'He is made for the use of his hands, and does not seem to know what to do with them in the Forum', // Plutarch, Marcellus 1
  paullus: 'He salutes nobody by name and shakes nobody\'s hand, and tells them that he is too busy', // Plutarch, Aemilius Paullus 2 (of the family's stiffness)
  cato_e: 'He has red hair and grey eyes, and has walked in from his farm with one slave, carrying his own bundle', // Plutarch, Cato 1; Valerius Maximus 4.3.11
  laelius: 'He has the same face on a bad day as on a good one, and it is a cheerful face, and people have tried to catch him without it', // Cicero, On Duties 1.90
  aemilianus: 'He is shaved every day of his life, which nobody in Rome had been before him', // Pliny 7.211
  macedonicus: 'He has four sons, and is seldom seen without one of them; the street makes way for them as it would for a cart', // Velleius 1.11
  scaevola: 'Anybody may ask him the law, in the street or at his own door, and he answers as he goes', // Cicero, On the Orator 3.133, of the lawyers of that age
  scaurus: 'He nods slowly, and the Senate has been known to change its mind while he was doing it', // Cicero, For Fonteius 24
  crassus_o: 'He turns pale whenever he has to get up and speak, and nobody would know it afterwards', // Cicero, On the Orator 1.121
  marius: 'He has veins like ropes in one leg; he let the surgeon cut them in the other, and has said that the cure was not worth the pain', // Plutarch, Marius 6
  sulla: 'His face is red with white in it, like a mulberry with flour on it, and men look at his eyes sooner than at that', // Plutarch, Sulla 2
  crassus: 'He greets every man in the street by name, down to the smallest, and then they look round to see whether it is their roof', // Plutarch, Crassus 2-3
  pompey_m: 'His hair stands up a little from his forehead, and he goes red whenever he has to speak in front of people', // Plutarch, Pompey 2; Seneca, Letters 11.4
  cicero: 'He is thin, with a long neck, and he looks along the street as he comes down it to see who has seen him', // Plutarch, Cicero 3; For Plancius 66
  caesar: 'He wears his belt loose, and scratches his head with one finger, so as not to disturb what hair there is', // Suetonius 45; Plutarch, Caesar 4
  cato: 'He goes about in the Forum without shoes and without a tunic under his toga, in the winter as well, and seems not to notice that he is looked at', // Plutarch, Cato the Younger 6 and 44
  brutus: 'He says little, and when he is asked for something that is not right he looks more unhappy than the man who asked', // Plutarch, Brutus 6
  antony: 'He has a thick beard and a broad forehead, and eats standing up among the soldiers, out of what they have', // Plutarch, Antony 4
  agrippa: 'He has the look of a man who would rather be on a building site, and he has generally come from one', // Pliny 35.26
  maecenas: 'His tunic is not belted, and trails, and he has two eunuchs behind him, and the most serious men in Rome wait to be spoken to', // Seneca, Letters 114.4-6
  arruntius: 'He is rich and quick, and people say of him that he could do it, and then look round to see who has heard', // Tacitus, Annals 1.13
  seneca: 'He is thin as a rake; he has a cold bath and dry bread in the morning, and he will tell you so', // Letters 83.5-6, 87.3
  corbulo: 'He is so large that he has won half an argument when he stands up', // Tacitus, Annals 13.8
  vespasian: 'He has the face of a man who is straining at something, and he makes the joke about it before you can', // Suetonius, Vespasian 20
  pliny_e: 'He has himself read to in the bath, at dinner and in his litter, and once told a man off for walking, since it was time thrown away', // Pliny, Letters 3.5
  frontinus: 'He goes out and looks at a thing himself before he will hear a word about it', // On the Aqueducts pref. 1-2
  spurinna: 'He walks three miles every morning and then sits down with a book, and has never been seen to alter the order of it', // Pliny, Letters 3.1
  pliny: 'He has something in his sleeve that he has written, and he would so much like to know what you think of it', // Letters 5.3, 7.17
  tacitus: 'He is known to be the best speaker in Rome, and he says very little, and one goes over it afterwards', // Pliny, Letters 2.1, 2.11
};
