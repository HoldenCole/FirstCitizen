// The empire of the third and fourth centuries as it stood (R545d): who held which provinces when Rome did not, how each
// emperor of 251 to 285 came by the purple, what Rome called him, and the summer of 337. Data and texts only; engine/
// galliae.ts reads the provinces and engine/eraEvents.ts and era.ts the accessions.

import { LATE_NOTICE, LATE_STOOD, LATE_WAY } from './lateEmperors';

type When = [year: number, month: number];

// ————— provinces that obeyed another master —————

/** Postumus rose after Valerian was taken in the summer of 260 and held Gaul, the Rhine, Britain and before long Spain
 *  (Eutropius 9.9-11; Aurelius Victor 33; the altar of Augsburg names him in September 260; Spanish milestones name him).
 *  Spain swore to Claudius in 268 or 269 (inscriptions of Claudius there); Tetricus gave up the rest to Aurelian at
 *  Catalauni early in 274 (Eutropius 9.13; Zosimus 1.61). Zenobia's generals took Egypt late in 270 (Zosimus 1.44) and
 *  held the East as far as Ancyra (1.50); Aurelian had it all back by the late summer of 272. `told`: the flag of the news that must
 *  have been told in this game. */
export interface Apart { by: 'galliae' | 'palmyra'; provinces: string[]; from: When; to: When; told: string }
export const APART: Apart[] = [
  { by: 'galliae', provinces: ['gallia_transalpina', 'britannia'], from: [260, 8], to: [274, 2], told: 'tl_rising_postumus' },
  { by: 'galliae', provinces: ['hispania_citerior', 'hispania_ulterior'], from: [260, 8], to: [269, 0], told: 'tl_rising_postumus' },
  { by: 'palmyra', provinces: ['syria', 'aegyptus', 'cilicia'], from: [270, 0], to: [272, 8], told: 'fn_zenobia_egypt' },
];

/** The emperors in Gaul, by the month each began (Eutropius 9.9-10; Aurelius Victor 33; the coins of Cologne and Trier). */
export const GALLIC: { name: string; from: When }[] = [
  { name: 'Postumus', from: [260, 8] }, { name: 'Marius', from: [269, 5] }, { name: 'Victorinus', from: [269, 8] }, { name: 'Tetricus', from: [271, 2] },
];

/** News out of Gaul. `throne`: told only while one of these men reigns in Rome (as the line names him). */
export const GALLIC_NEWS: { id: string; at: When; until: When; throne: string[]; text: string; source: string }[] = [
  { id: 'consuls', at: [261, 1], until: [261, 8], throne: ['gallienus'], source: 'Aurelius Victor 33.8; coins and inscriptions of Postumus as consul',
    text: 'Postumus has named consuls of his own at Cologne, and has a guard of his own, and strikes gold that merchants say is better than ours. He has sworn to keep the Rhine, and that he will not cross the Alps. Spain and Britain have gone over to him without a blow.' },
  { id: 'arrow', at: [265, 6], until: [265, 10], throne: ['gallienus'], source: 'Historia Augusta, Gallienus 4.4-6; Zonaras 12.24',
    text: 'Gallienus has been over the Alps against Postumus, and beat him, and shut him up in a town in Gaul. Then he rode round the walls to look at them and was hit by an arrow in the back. The siege is given up, the army is coming home, and Gaul is as it was.' },
  { id: 'aureolus', at: [268, 6], until: [268, 7], throne: ['gallienus'], source: 'Zosimus 1.40; Zonaras 12.25; coins struck at Milan for Postumus',
    text: 'Aureolus, whom Gallienus left at Milan with the cavalry to watch Postumus, has gone over to him and strikes coins with his name. Gallienus has left the Goths to his generals and is marching on Milan.' },
  { id: 'spain', at: [269, 0], until: [269, 5], throne: ['claudius_g'], source: 'inscriptions of Claudius II in Spain; CIL XII 2228 (Grenoble)',
    text: 'The governors in Spain have sent their oaths to Claudius. They had sworn to Postumus for eight years, and the letter does not mention it. A general of Claudius holds the valley of the Rhone as far as Cularo.' },
  { id: 'laelian', at: [269, 1], until: [269, 3], throne: ['claudius_g'], source: 'Eutropius 9.9.1; Aurelius Victor 33.8; coins of Laelianus',
    text: 'Now Postumus has a usurper of his own. The troops at Mogontiacum have hailed their commander, Laelianus, and Postumus is marching on the town.' },
  { id: 'marius', at: [269, 5], until: [269, 7], throne: ['claudius_g'], source: 'Eutropius 9.9; Aurelius Victor 33.8-12; the number of coins of Marius',
    text: 'Postumus took Mogontiacum and killed Laelianus, and then would not let his soldiers sack the town, because it was his. They killed him for it. He had held the Gauls for nine years. In his place they have put one Marius, who is said to have been a smith. In Rome they say that he reigned for two days. The merchants have brought back too much of his money for that to be true.' },
  { id: 'victorinus', at: [269, 8], until: [269, 11], throne: ['claudius_g'], source: 'Eutropius 9.9; Aurelius Victor 33.12',
    text: 'The smith is dead, with a sword in him that he might have made himself, as the joke goes. The armies of the Rhine have hailed Victorinus, who was consul with Postumus. He is a real soldier. The other thing said of him is that officers\' wives are sent to the country when he visits.' },
  { id: 'autun', at: [270, 4], until: [270, 6], throne: ['claudius_g'], source: 'Latin Panegyrics 5.4, 8.4: the siege of Autun, seven months',
    text: 'Augustodunum of the Aedui, which used to call itself Rome\'s sister, shut its gates on Victorinus last year and wrote to Claudius for help. He had the Goths to think of. After seven months the town has been taken and sacked. The rhetors\' school is a shell, and those who can walk are on the roads.' },
  { id: 'tetricus', at: [271, 2], until: [271, 6], throne: ['aurelian'], source: 'Aurelius Victor 33.12-14; Eutropius 9.9-10',
    text: 'Victorinus is dead at Cologne: a paymaster\'s clerk, whose wife he had taken, saw to it. His mother Victoria had the money to pay the soldiers and has chosen the next man for them. He is Tetricus, governor of Aquitania, a senator and of a good family, who was not in the camp when they hailed him and is said to have looked ill when they told him.' },
  { id: 'catalauni', at: [274, 2], until: [274, 3], throne: ['aurelian'], source: 'Eutropius 9.13; Aurelius Victor 35.3-5; Historia Augusta, Thirty Tyrants 24',
    text: 'It is over in Gaul. Tetricus drew up his army at Catalauni and crossed the field himself to Aurelian before it began. He had written first, with half a line of Virgil: "Unconquered, take me out of these evils." His soldiers, whom nobody had told, fought on and were cut to pieces. Gaul and Britain have one emperor again, the same as everybody else.' },
  { id: 'lucania', at: [274, 8], until: [275, 2], throne: ['aurelian'], source: 'Aurelius Victor 35.5; Eutropius 9.13; Epitome 35.7',
    text: 'Aurelian has made Tetricus governor of Lucania. He walked in the triumph in the spring, in his Gallic trousers, and is a senator again. The emperor told him, it is said, that it was finer to rule a piece of Italy than to be king beyond the Alps.' },
];

const of = (n: string) => (n.endsWith('s') ? `${n}'` : `${n}'s`);
// ————— how each man came to the purple —————

/** What Rome called the emperor once he was emperor. The full style stays in the notice of his accession. */
export const CALLED_CAESAR: Record<string, string> = {
  macrinus: 'Macrinus', elagabal: 'Antoninus', gordian: 'Gordian', philip_e: 'Philip',
  decius: 'Decius', gallus: 'Gallus', aemilian: 'Aemilianus', valerian: 'Valerian', gallienus: 'Gallienus', claudius_g: 'Claudius', aurelian: 'Aurelian', tacitus_e: 'Tacitus',
  florian: 'Florianus', probus: 'Probus', carus: 'Carus', carinus: 'Carinus', diocletian_r: 'Diocletian', diocletian: 'Diocletian', constantine: 'Constantine', constantine_y: 'Constantine', constans: 'Constans', magnentius: 'Magnentius',
  constantius_ii: 'Constantius', julian: 'Julian', jovian: 'Jovian', valentinian: 'Valentinian',
  gratian: 'Gratian', valentinian_ii: 'Valentinian', maximus_e: 'Maximus', eugenius: 'Eugenius', theodosius: 'Theodosius', honorius: 'Honorius', johannes: 'John', valentinian_iii: 'Valentinian', petronius_maximus: 'Maximus',
};

/** The same for the first Caesars, in the start that lives under them (AD 19). */
export const CALLED_JULIAN: Record<string, string> = { tiberius_c: 'Tiberius', caligula: 'Gaius Caesar', claudius_e: 'Claudius', nero_f: 'Nero' };

/** Offices the game's list of magistracies does not have. */
export const STOOD_THIRD: Record<string, string> = {
  ...LATE_STOOD,
  macrinus: 'prefect of the guard, and a knight, who has never sat in the Senate', elagabal: 'priest of the sun at Emesa, and fourteen years old', gordian: 'Caesar since the spring, and thirteen years old', philip_e: 'prefect of the guard', decius: 'an old consular, whom Philip sent to the Danube to bring the army to order',
  gallus: 'governor of Moesia, and consul before that', aemilian: 'governor of Moesia', valerian: 'an old man of the Senate, consul before most of its members were in it',
  claudius_g: 'the second man of the army, who was at Ticinum when it happened', aurelian: 'commander of the cavalry', carus: 'prefect of Probus\' guard', diocletian_r: 'commander of the emperor\'s household guard',
};

/** The notice in the annals where "X is dead. Y succeeds him" would be false or would leave out the thing that mattered. */
export const ACCESSION_NOTICE: Record<string, { after: string[]; text: (dead: string, next: string) => string }> = {
  ...LATE_NOTICE,
  macrinus: { after: ['caracalla'], text: (d, n) => `${d} has been stabbed on the road to Carrhae. The army waited three days, and then hailed ${n}, his prefect, a knight. The Senate has voted what was asked, and is pleased with itself for the first time in six years.` },
  elagabal: { after: ['macrinus'], text: (d, n) => `${d} is beaten and dead. The army of Syria has an emperor of fourteen, ${n}, who is Caracalla's son, or so his grandmother says. The Senate swears to him.` },
  gordian: { after: ['maximinus'], text: (d, n) => `${d} is dead before Aquileia. The two old men whom the Senate had set up against him, Pupienus and Balbinus, lasted ninety-nine days, and the guard killed them both. It has hailed ${n}, who is thirteen.` },
  philip_e: { after: ['gordian'], text: (d, n) => `${d} is dead by the Euphrates. The army has hailed his prefect, ${n}, who has bought a peace from the Persians and is on his way home.` },
  decius: { after: ['philip_e'], text: (d, n) => `${d} is dead near Verona. The Senate votes every title to ${n}, whom the army of the Danube hailed in the summer.` },
  gallus: { after: ['decius'], text: (d, n) => `The army on the Danube has hailed its governor, ${n}, in the place of ${d}. The Senate has voted what was asked.` },
  aemilian: { after: ['gallus'], text: (d, n) => `${d} is dead by his own soldiers' hands. The Senate, which declared ${n} an enemy last month, votes him every title.` },
  valerian: { after: ['aemilian', 'gallus'], text: (d, n) => `${d} is dead, and ${n}, with the army of the Rhine behind him, is emperor. His son Gallienus is to be Augustus beside him.` },
  gallienus: { after: ['valerian'], text: (d, n) => `${d} is King Shapur's prisoner. His son, ${n}, who has been Augustus beside him these seven years, rules alone.` },
  claudius_g: { after: ['gallienus'], text: (d, n) => `${d} has been murdered in his camp before Milan. The army has hailed ${n}.` },
  aurelian: { after: ['claudius_g'], text: (d, n) => `${d} is dead of the plague at Sirmium. The Senate hailed his brother Quintillus at once; the army on the Danube hailed ${n}; and Quintillus is dead at Aquileia.` },
  constans: { after: ['constantine', 'constantine_y'], text: (d, n) => `On the ninth of September the three sons of ${d} have taken the name of Augustus together, after a summer in which the world had none. Rome falls to the youngest, ${n}.` },
};

/** The same, for the scene. Aurelius Victor 30-39; Eutropius 9.5-20; Zosimus 1.24-73; Zonaras 12.21-31; Epitome 34-38. */
export const THIRD_CENTURY: Record<string, { after: string[]; text: (dead: string, nm: string, rec: string) => string }> = {
  ...LATE_WAY,
  macrinus: { after: ['caracalla'], text: (d, n, r) => `${d} got down from his horse on the road to Carrhae, to relieve himself, and a guardsman with a grudge went after him. For three days the army had no emperor. Then it took ${n}, ${r}. He wept over the body, and it is thought that he knew before anyone that there would be one. His letter to the House is modest and very long. No man has had the purple before him who was not first a senator, and some of the benches would mind that more if it were not ${d} who is dead.` },
  elagabal: { after: ['macrinus'], text: (d, n, r) => `Caracalla's aunt was sent home to Emesa with her money. She had two grandsons, and one night she took the elder into the camp of the Third Legion and said that he was Caracalla's son. The soldiers looked at him, and at the money. ${d} lost the battle near Antioch and shaved off his beard to run. So it is ${n}, ${r}, who wishes to be called Antoninus. He is bringing his god with him, which is a stone. He has sent a picture of himself ahead, in his robes, so that the House can get used to it.` },
  gordian: { after: ['maximinus'], text: (d, n, r) => `It has been a year of six emperors. Two were in Africa, and lasted three weeks. ${d} was killed by his own men before Aquileia, which he could not take. The Senate had chosen two of its own against him, Pupienus and Balbinus, who were afraid of each other; the guard broke in while they were arguing over whom to send for, and killed both. Then the guard looked about for somebody, and there was ${n}, ${r}. No one has anything against him. He has not had the time.` },
  philip_e: { after: ['gordian'], text: (d, n, r) => `The army was on the Euphrates and there was no grain. ${d} is dead there at nineteen, and is to have a mound that can be seen from a long way off. The letter says that it was an illness. Those who have come home say that the grain ships had been sent somewhere else, and by whom. ${n}, ${r}, writes very handsomely of the boy, and has paid the Persians half a million denarii to be let go home.` },
  decius: { after: ['philip_e'], text: (d, n, r) => `${d} had offered to resign, and one senator told him that the usurpers would fall by themselves. They did. He was so struck by it that he sent the man to the Danube to put the army in order, and the man asked twice not to go. The army put the purple on him when he got there. That is ${n}, ${r}. He wrote to ${d} that he would lay it down as soon as he reached Rome; ${d} did not believe it, and marched, and is dead by Verona.` },
  gallus: { after: ['decius'], text: (d, n, r) => `${d} is dead in a marsh at Abritus, and his elder son with him, and nobody has found the body. The army that was left could not wait for Rome. It hailed ${n}, ${r}. He has bought the Goths off: they are to go home with everything they took and everyone, and have a sum of gold every year for not coming back. He has taken the dead man's younger son, Hostilian, for his own, and that is much praised. In the Senate they praise it and look at their hands. Some of the officers say that ${n} was in no hurry on the day.` },
  aemilian: { after: ['gallus'], text: (d, n, r) => `This was a mutiny, and it has won. ${n}, ${r}, beat the Goths, and gave his men the gold that was meant for them, and the men gave him the empire. When the two armies came in sight of each other at Interamna, the soldiers of ${d} counted, and killed ${d} and his son, and went over. In the summer the Senate voted ${n} an enemy of the Roman people. This morning it has voted him Father of his Country. The same clerk read out both.` },
  valerian: { after: ['aemilian', 'gallus'], text: (d, n, r) => `${d} was emperor for less time than it takes to have the coins cut. ${n} was on his way down from the Rhine with an army meant to save Gallus; he came too late for that, and his soldiers saw no reason to go home. ${of(d)} men killed him by a bridge near Spoletium and sent their oaths across. ${n} is ${r}, and the House is happy, for once without being told: he is one of its own. He asks that his son Gallienus be Augustus beside him, for there are wars at both ends of the world.` },
  gallienus: { after: ['valerian'], text: (d, n, r) => `Nothing has been voted, for nothing was needed: ${n}, ${r}, is emperor today as he was yesterday, only that there were two. ${d} is not dead. He is in Persia, on his feet or on his knees, and no one has gone to buy him back. The son has given out no order for mourning and none for a war. The bishops' people say that it is a judgement on the father, and ${n} has let them have their burial grounds again.` },
  claudius_g: { after: ['gallienus'], text: (d, n, r) => `${d} was besieging the traitor Aureolus in Milan. At night somebody shouted that the enemy was at the gates of the camp; he ran out without his guards, and it was his own officers who were waiting. The soldiers were loud about it until they were promised twenty gold pieces each. Now they have hailed ${n}, ${r}. In Rome the Senate had the dead man's kinsmen and servants thrown down the Gemonian Stairs, and ${n} has written that it is to stop, and that ${d} is to be a god.` },
  aurelian: { after: ['claudius_g'], text: (d, n, r) => `${d} died of the plague at Sirmium. For once the Senate was quick. His brother Quintillus was at Aquileia with an army, a mild man and known in Rome, and it hailed him the same day. He was emperor for seventeen days, some say, and others a little longer. Then the army on the Danube said that ${d} had meant it for ${n}, ${r}. When Quintillus' soldiers heard that name they stopped coming for the watchword, and he had a doctor open his veins. Now the Senate is hailing ${n}. It has asked how the letter to Quintillus came to be sent, and no one drafted it.` },
  carus: { after: ['probus'], text: (d, n, r) => `The soldiers of ${d} were digging a drain in the marshes at Sirmium when they heard that the army in Raetia had hailed another man. They chased ${d} up a lookout tower of his own building and killed him there, and were sorry for it by evening. The other man is ${n}, ${r}. He has written to tell the Senate that he is emperor. He does not ask. The old men have read the letter twice, looking for the place where he does.` },
  carinus: { after: ['carus'], text: (d, n, r) => `${d} had taken Ctesiphon and gone on, farther than any emperor, and there was a storm at evening, and a cry that the emperor was dead. His tent had burned. Lightning, says the letter that a secretary has sent to Rome, and it says it three times. His sons hold what he held: Numerian, the younger, is bringing the army home from Persia with bad eyes, in a closed litter; and here in the West there is ${n}, ${r}. Rome knows ${n} already.` },
  diocletian_r: { after: ['carinus'], text: (d, n, r) => `The armies met at the river Margus, and ${d} was winning when one of his own tribunes killed him, over a wife. So it is ${n}, ${r}. The troops of the East had hailed him already at Nicomedia, after young Numerian was found dead in his litter, by the smell; ${n} swore to the Sun that he had no part in it, and then killed the prefect Aper on the platform with his own hand, before Aper could say anything. He has kept ${of(d)} ministers in their places. Nobody can remember that being done before.` },
  constans: { after: ['constantine', 'constantine_y'], text: (d, n, r) => `On the ninth of September there are Augusti again, three of them. For three months and more the laws went out in the name of ${d}, who was in his tomb. The sons met in Pannonia and divided it. Constantine, the eldest, has Gaul, Britain and Spain; Constantius has the East; and Rome, with Italy, Africa and Illyricum, has the youngest, ${n}, ${r}. There were to have been five heirs. The letter does not mention the other two, and in the Senate no one asks after them.` },
};

// ————— the legions a governor had —————

/** Legions that stood in a province the Senate's proconsuls governed (Strabo 17.3.25; Tacitus, Annals 4.5, Histories 4.48;
 *  Dio 53.12): Africa's one legion was the proconsul's until Caligula gave it to a legate of his own (AD 39); Macedonia's
 *  army went to Moesia by AD 6; Baetica, Narbonensis, Sicily, Sardinia, Cilicia and Asia had none. Under the Republic Asia had none
 *  either, but for the years of Mithridates (88 to 67 BC) and any war there. Undefined: as the game has it. */
export function legionsThere(prov: string, year: number, war: boolean): number | undefined {
  if (prov === 'asia' && year < -27) return war || year < -127 || (year >= -89 && year <= -67) ? undefined : 0;
  if (year < -27) return undefined;
  if (year >= 284 && prov !== 'africa' && prov !== 'asia') return undefined; // a dux or comes, who is no senator, is sent with soldiers
  if (prov === 'africa') return year < 39 ? 1 : 0;
  if (prov === 'macedonia') return year < 6 ? undefined : 0;
  return ['asia', 'sicilia', 'sardinia', 'hispania_ulterior', 'cilicia'].includes(prov) ? 0 : undefined;
}
/** From Gallienus' day the legions went to men of the camps, and no senator led one (Aurelius Victor 33.34, 37.5-6; the
 *  last senatorial legates on stone are of about 262). */
export const SENATORS_UNARMED = 262;
/** The name a senator governed under when he had no soldiers: proconsul in Africa and Asia; elsewhere a praeses, or a
 *  corrector from Diocletian's reign (Sicily, Achaea), and a consularis from Constantine's last years. In the West that was
 *  left after 407 Gaul had its vicar (of the Seven Provinces), and Sardinia and Tarraconensis a praeses (Notitia Dignitatum, West 1). */
export const civilTitle = (prov: string, year: number): string => (prov === 'asia' || prov === 'africa' || year < 284 ? 'proconsul' : year < 320 ? (prov === 'sicilia' || prov === 'macedonia' ? 'corrector' : 'praeses') : year < 407 ? 'consularis' : prov === 'gallia_transalpina' ? 'vicar of the Seven Provinces' : prov === 'sardinia' || prov === 'hispania_citerior' ? 'praeses' : 'consularis');

/** The last year for which these magistrates are found: aediles and tribunes of the plebs are last named on stones of the 230s
 *  and 240s, and the game's own start of 250 is the end of them. */
export const OFFICE_ENDS: Record<string, number> = { aedile: 250, tribune_plebs: 250 };
