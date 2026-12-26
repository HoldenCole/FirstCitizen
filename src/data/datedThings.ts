// Dated things: a word that names something with a first or a last year (a coin, a party, an author, a law, a court, a
// cult rule, a colour of the Circus, a building), and what a Roman says instead before it exists or after it is gone.
// `inUse` answers for a scene that must be gated; `dated` turns the words of a finished text (engine/rulerWords.ts and
// the interface pass every shown text through it); tests/anachronism.test.ts plays lives in every age and fails when a
// thing is named outside its years. A leaf module: no imports, so anything may use it.

/** Words to put in place of others. The regular expressions are global. */
import { coinWords } from './coinage';
export type Swap = [RegExp, string];
export interface DatedThing {
  id: string;
  kind: 'coin' | 'party' | 'author' | 'law' | 'court' | 'title' | 'games' | 'rite' | 'town' | 'building' | 'table';
  /** first and last year in use (negative = BC) */
  from?: number;
  to?: number;
  /** how it is named in a text */
  re: RegExp;
  /** what is said before the first year, and after the last (a thing without them must not be named at all) */
  before?: Swap[];
  after?: Swap[];
  /** the evidence for the years */
  source: string;
}

// The plebs' courts of the early years and the prefects' courts of the late empire had judges, but no bench drawn by lot.
const BENCH: Swap[] = [
  [/\b(N|n)o jury\b/g, '$1o bench of judges'],
  [/\b(S|s)it on (?:your |the )?juries\b/g, '$1it as judges'],
  [/\bJury\b(?= [−+])/g, 'Court'],
  [/\bjury(?= [−+])/g, 'court'],
  [/\bjury-/g, 'court-'],
  [/\bJury\b/g, 'Court'], [/\bjury\b/g, 'court'], [/\bJuries\b/g, 'Courts'], [/\bjuries\b/g, 'courts'],
  [/\bJuror(s?)\b/g, 'Judge$1'], [/\bjuror(s?)\b/g, 'judge$1'],
];

/** One sentence of the game's that is true to a year, and the sentence that takes its place after it (or before it). */
const lit = (t: string) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
const spot = (t: string) => new RegExp(lit(t).source);
const until = (id: string, kind: DatedThing['kind'], to: number, was: string, now: string, source: string): DatedThing => ({ id, kind, to, re: spot(was), after: [[lit(was), now]], source });
const since = (id: string, kind: DatedThing['kind'], from: number, now: string, was: string, source: string): DatedThing => ({ id, kind, from, re: spot(now), before: [[lit(now), was]], source });

export const DATED: DatedThing[] = [
  // ——— coins ———
  { id: 'denarius', kind: 'coin', from: -211, re: /\bdenari(?:us|i)\b(?! of account)|(?:^|[\d\u2060½kM]) ?den\.(?![a-z])/i, source: 'Livy 22.52, 22.58 (quadrigati in 216 BC); the first denarii are from the sack of Morgantina in 211 BC',
    before: [[/\bdenarius\b/g, 'quadrigatus'], [/\bDenarius\b/g, 'Quadrigatus'], [/\bdenarii\b/g, 'quadrigati'], [/\bDenarii\b/g, 'Quadrigati'], [/(^|[\d\u2060½kM])( ?)den\.(?![a-z])/g, '$1$2quadr.']],
    // the silvered bronze coin of Diocletian's reform; prices in his edict are still written in denarii, a unit no longer struck
    to: 293, after: [[/\bdenarius\b(?! of account)/g, 'nummus'], [/\bDenarius\b/g, 'Nummus'], [/\bdenarii\b(?! of account)/g, 'nummi'], [/\bDenarii\b/g, 'Nummi'], [/(^|[\d\u2060½kM])( ?)den\.(?![a-z])/g, '$1$2nummi']] },
  { id: 'sestertius', kind: 'coin', from: -211, re: /\bsesterces?\b|\bsesterti(?:us|i)\b/i, source: 'struck with the first denarii; sums before it are told in asses (Livy 22.10)',
    before: [[/\bsesterces\b/g, 'asses'], [/\bsesterce\b/g, 'as'], [/\bsestertii\b/g, 'asses'], [/\bsestertius\b/g, 'as']] },
  { id: 'aureus', kind: 'coin', from: -83, re: /\baure(?:us|i)\b/i, source: 'gold struck by Sulla, then in quantity from Caesar\'s triumph of 46 BC' },

  // ——— parties: the names go with the Gracchi (engine/factionNames.ts has the same words for a single name) ———
  { id: 'optimates', kind: 'party', from: -133, re: /\boptimates?\b/i, source: 'Cicero, Pro Sestio 96–103',
    before: [
      [/\b(the|The|an old|An old) Optimates\b/g, '$1 nobles'], [/\b(A|a)n Optimate\b(?!s)/g, '$1 noble'],
      [/\bOptimate (?=standing|houses?|senators?|leaders?|friends?|opinion)/g, 'noble '],
      [/\bOptimates\b/g, 'Nobles'], [/\bOptimate\b/g, 'Noble'], [/\boptimates\b/g, 'nobles'], [/\boptimate\b/g, 'noble'],
    ] },
  { id: 'populares', kind: 'party', from: -133, re: /\bpopularis\b|\bpopulares\b/i, source: 'Cicero, Pro Sestio 96–103',
    before: [
      [/\bthe Populares' (\w+)/g, 'the $1 of the people\'s men'], [/\b(the|The) Populares\b/g, '$1 people\'s men'], [/\bPopulares\b/g, 'People\'s men'], [/\bpopulares\b/g, 'people\'s men'],
      [/\b(a|A) popularis\b/gi, '$1 people\'s man'], [/\bpopularis\b/gi, 'people\'s man'],
    ] },

  // ——— authors ———
  { id: 'ennius', kind: 'author', from: -203, re: /\bEnnius\b/, source: 'Cato brought him to Rome from Sardinia in 204 BC (Nepos, Cato 1.4)',
    before: [[/\bEnnius\b/g, 'Livius Andronicus']] },
  // the schoolboy's poet is Virgil from Caecilius Epirota's lessons on (Suetonius, On Grammarians 16)
  { id: 'ennius_school', kind: 'author', to: -26, re: /\bHomer and Ennius\b|\bparse Ennius\b|\brecite Ennius\b|\ba book of Ennius\b/, source: 'Suetonius, On Grammarians 16; Quintilian 1.8.5–8',
    after: [[/\bHomer and Ennius\b/g, 'Homer and Virgil'], [/\b(parse|recite) Ennius\b/g, '$1 Virgil'], [/\ba book of Ennius\b/g, 'a book of Virgil']] },
  { id: 'cato_origines', kind: 'author', from: -168, re: /\bCato's Origins\b/, source: 'begun in his old age (Nepos, Cato 3.3)',
    before: [[/\bCato's Origins\b/g, 'the Twelve Tables']] },
  { id: 'virgil', kind: 'author', from: -38, re: /\bV[ie]rgil\b/, source: 'the Eclogues, about 39 to 38 BC',
    before: [[/\bV[ie]rgil\b(?!, (?:Aeneid|Georgics|Eclogues))/g, 'Ennius']] },
  { id: 'horace', kind: 'author', from: -35, re: /\bHorace\b/, source: 'Satires 1' },
  { id: 'ovid', kind: 'author', from: -20, re: /\bOvid\b/, source: 'the first Amores' },
  { id: 'livy', kind: 'author', from: -30, re: /\bLivy\b/, source: 'the first books, about 27 BC' },
  { id: 'cytheris', kind: 'author', from: -50, re: /\bCytheris\b/, source: 'Cicero, Philippics 2.58; Letters to his Friends 9.26' },
  { id: 'martial_poet', kind: 'author', from: 80, re: /\bMartial's (?:poems?|verses?|epigrams?|book)\b/, source: 'On the Spectacles' },
  { id: 'juvenal', kind: 'author', from: 100, re: /\bJuvenal\b/, source: 'Satires 1' },

  // ——— schools: Crates of Mallos, about 168 BC, began the study of grammar at Rome, where Livius and Ennius had only read Greek
  // with their pupils; the Senate's decree against the rhetors is of 161 BC (Suetonius, On Grammarians 1-2 and 25) ———
  { id: 'grammaticus', kind: 'author', from: -168, re: /\bgrammatic(?:us|i)\b|\bgrammarians?\b/i, source: 'Suetonius, On Grammarians 2',
    before: [[/\ba grammaticus\b/g, 'a half-Greek tutor'], [/\bGrammaticus\b/g, 'Litterae Graecae'], [/\bgrammaticus\b/g, 'Greek tutor'], [/\bgrammatici\b/g, 'Greek tutors'], [/\ba grammarian\b/g, 'a Greek tutor'], [/\bGrammarian(s?)\b/g, 'Greek tutor$1'], [/\bgrammarian(s?)\b/g, 'Greek tutor$1']] },
  { id: 'rhetor', kind: 'author', from: -165, re: /\brhetors?\b|\brhetoric(?:al|ians?)?\b/i, source: 'Suetonius, On Grammarians 25; Gellius 15.11',
    before: [[/\bwith the rhetor, declaiming\b/g, 'in the Forum with an old friend of the house, learning to speak'], [/\bfrom the grammaticus and the rhetors\b/g, 'from Greek tutors'], [/\ba Greek rhetor\b/g, 'a Greek tutor'], [/\bGreek rhetor(s|icians)\b/g, 'Greek teachers'], [/\bGreek Rhetoricians\b/g, 'Greek Teachers'], [/\brhetor's\b/g, 'teacher\'s'], [/\bRhetor(s|icians)\b/g, 'Teachers of speaking'], [/\brhetor(s|icians)\b/g, 'teachers of speaking'], [/\bRhetor(ician)?\b/g, 'Ars dicendi'], [/\brhetor(ician)?\b/g, 'teacher of speaking'], [/\bRhetorical\b/g, 'Spoken'], [/\brhetorical\b/g, 'spoken'], [/\bRhetoric\b/g, 'Speaking'], [/\brhetoric\b/g, 'speaking']] },
  // nor had a boy at Rome heard how Demosthenes learned to speak, before there were Greeks to tell him (R545d)
  { id: 'demosthenes', kind: 'author', from: -165, re: /\b(?:like|as) Demosthenes\b/, source: 'the rhetors expelled in 161 BC (Suetonius, On Grammarians 25)',
    before: [[/, like Demosthenes, and\b/g, ', as an old actor told you to, and'], [/, as Demosthenes did, and\b/g, ', and']] },
  // the port is given up in the third century, and the pepper ships use Berenice (the Periplus names both)
  { id: 'myos_hormos', kind: 'town', to: 230, re: /\bMyos Hormos\b/, source: 'the last datable finds at Quseir al-Qadim are of the early third century',
    after: [[/\bMyos Hormos\b/g, 'Berenice']] },

  // ——— laws ———
  { id: 'lex_oppia', kind: 'law', from: -215, re: /\bLex Oppia\b|\bOppian law\b/i, source: 'Livy 34.1' },
  { id: 'lex_cincia', kind: 'law', from: -204, re: /\bLex Cincia\b|\bCincian law\b/i, source: 'Cicero, On Old Age 10' },
  { id: 'lex_voconia', kind: 'law', from: -169, re: /\bLex Voconia\b|\bVoconian law\b/i, source: 'Livy, Periochae 41' },
  { id: 'lex_villia', kind: 'law', from: -180, re: /\bLex Villia\b|\bVillian law\b/i, source: 'Livy 40.44' },
  { id: 'lex_calpurnia', kind: 'law', from: -149, re: /\bLex Calpurnia\b|\bCalpurnian law\b/i, source: 'Cicero, Brutus 106' },
  { id: 'lex_papia', kind: 'law', from: -65, re: /\bLex Papia\b(?! Poppaea)|\bPapian law\b/i, source: 'Cassius Dio 37.9' },
  { id: 'lex_julia', kind: 'law', from: -90, re: /\bLex Julia\b|\bJulian law\b/i, source: 'the law of 90 BC on citizenship is the first' },
  { id: 'lex_papia_poppaea', kind: 'law', from: 9, re: /\bPapia Poppaea\b/i, source: 'Cassius Dio 56.10' },

  // ——— courts: standing benches of jurors from the lex Calpurnia to the prefects' courts of the third century ———
  { id: 'jury', kind: 'court', from: -149, to: 235, re: /\bjur(?:y|ies|ors?)\b/i, source: 'Cicero, Brutus 106; Cassius Dio 52.20–21 for the prefect\'s court taking their place',
    before: BENCH, after: BENCH },
  { id: 'repetundae', kind: 'court', from: -149, re: /\bde repetundis\b|\bextortion court\b/i, source: 'Livy 43.2 for the special judges of 171 BC; Cicero, Brutus 106',
    before: [[/\bde repetundis\b/g, 'de pecuniis captis'], [/\b(the|The) extortion court\b/g, '$1 recoverers'], [/\bExtortion Court\b/g, 'Recoverers'], [/\bextortion court\b/g, 'recoverers']] },
  { id: 'diploma', kind: 'title', from: 52, re: /\bbronze diplomas?\b/i, source: 'the oldest known, of AD 52 (CIL XVI 1)',
    before: [[/\ba bronze diploma\b/g, 'your general\'s word'], [/\b(the )?bronze diplomas?\b/g, 'the general\'s word']] },
  { id: 'certificate', kind: 'title', from: 249, to: 259, re: /\bcertificates? (?:of|from a clerk without) sacrific/i, source: 'the forty-odd papyri of June and July 250' },

  // ——— the games ———
  { id: 'reds', kind: 'games', from: -77, re: /\b(?:the|The) (?:Reds|Whites)\b/, source: 'Pliny, Natural History 7.186; Tertullian, On the Shows 9' },
  { id: 'greens', kind: 'games', from: 14, re: /\b(?:the|The) (?:Greens|Blues)\b/, source: 'Tertullian, On the Shows 9; Suetonius, Gaius 55' },
  { id: 'vigiles', kind: 'title', from: 6, re: /\bvigiles\b/i, source: 'Cassius Dio 55.26' },

  // ——— the table ———
  { id: 'gades_dancers', kind: 'table', from: -110, re: /\bdanc(?:er|ers|ing girl|ing girls) from Gades\b/, source: 'Strabo 2.3.4 (Eudoxus takes singing girls aboard at Gades); Martial 5.78; Juvenal 11.162',
    before: [[/\bfrom Gades\b/g, 'from Sicily']] },
  { id: 'spanish_garum', kind: 'table', from: -205, re: /\bfish sauce from (?:Spain|Gades)\b|\bSpanish fish sauce\b/i, source: 'Gades came over to Rome in 206 BC (Livy 28.37)',
    before: [[/\bSpanish fish sauce from Gades\b/g, 'fish sauce from the Greek towns of the south'], [/\b(F|f)ish sauce from Spain\b/g, '$1ish sauce from Tarentum']] },
  { id: 'peacock', kind: 'table', from: -75, re: /\bpeacock\b/i, source: 'Hortensius served the first (Varro, On Agriculture 3.6.6; Pliny, Natural History 10.45)',
    before: [[/\bPeacock\b/g, 'Crane'], [/\bpeacock\b/g, 'crane']] },
  { id: 'lucrine', kind: 'table', from: -95, re: /\bLucrine\b/, source: 'Sergius Orata\'s oyster beds (Pliny, Natural History 9.168)',
    before: [[/\bthe Lucrine lake\b/g, 'the bay at Tarentum']] },

  // ——— rites ———
  { id: 'io_saturnalia', kind: 'rite', from: -217, re: /\bIo Saturnalia\b/, source: 'Livy 22.1.20: the cry and the public banquet, December 217 BC' },
  // one day by the calendar until Caesar's reform; the week of common use is first in the farces of Novius and Mummius (Macrobius, Saturnalia 1.10.1-3)
  { id: 'saturnalia_week', kind: 'rite', from: -90, re: /\bDice are legal for a week\b|\ba week of dice\b|"Io Saturnalia!" for a week\b|\bgives the orders for a week\b/, source: 'Macrobius, Saturnalia 1.10',
    before: [[/\bDice are legal for a week\b/g, 'Dice are legal for the day'], [/\ba week of dice\b/g, 'a day of dice'], [/"Io Saturnalia!" for a week\b/g, '"Io Saturnalia!" until dark'], [/\bgives the orders for a week\b/g, 'gives the orders for a day']] },
  { id: 'misrule', kind: 'rite', from: 54, re: /\b(?:king|queen) of misrule\b/, source: 'Tacitus, Annals 13.15: the lot at Nero\'s Saturnalia' },
  since('bacchus_hunt', 'rite', -185, 'The Senate fears the cult. In 186 BC it was hunted down; thousands died.', 'Oaths sworn at night, and nobody will say to whom. The old men of the Senate do not like it.', 'Livy 39.8-19'),
  // the forty days are first named in the fifth canon of Nicaea; in Dionysius' day some fasted two days before Easter and some six
  { id: 'lent', kind: 'rite', from: 325, re: /\bfast of Lent\b|, the Alleluia sung again,|\b(?:Through|Since) Lent\b/, source: 'Council of Nicaea, canon 5; Dionysius of Alexandria, To Basilides 1',
    before: [[/\bAfter the fast of Lent and the vigil\b/g, 'After two days without food, and a night without sleep'], [/, the Alleluia sung again,/g, ', a psalm that everybody knows,'], [/\bThrough Lent you stand\b/g, 'Week after week you stand'], [/\bSince Lent you have\b/g, 'These last days you have']] },
  { id: 'cross', kind: 'law', to: 324, re: /\bcrucif(?:y|ies|ied)\b(?! under)|\bThe crosses stand along\b/, source: 'Constantine ended it (Aurelius Victor 41.4; Sozomen 1.8), in what year is not known: some time after he ruled alone; the fork took its place',
    after: [[/\bcrucified\b(?! under)/g, 'hanged on the fork'], [/\bcrucify\b/g, 'hang'], [/\bcrucifies\b/g, 'hangs'], [/\bThe crosses stand along\b/g, 'The gallows stand along']] },
  { id: 'isis_rome', kind: 'rite', from: -100, re: /\bthe worshippers of Isis\b/, source: 'the college of her priests at Rome claimed to go back to Sulla (Apuleius, Metamorphoses 11.30)',
    before: [[/\bthe worshippers of Isis\b/g, 'the men who carry the corn sacks']] },
  { id: 'mass', kind: 'rite', from: 385, re: /\bMass\b(?! of people)/, source: 'Ambrose, Letters 20.4 is the first to use missa of the service',
    before: [[/\b(the|The) (whole )?Mass\b/g, '$1 $2Eucharist'], [/\b(say|sing|celebrate)(s?) Mass\b/g, 'celebrate$2 the Eucharist'], [/\bMass\b/g, 'the Eucharist']] },

  // ——— offices: what they were under the Republic, under the emperors, and when only the name was left ———
  until('tribunes_elected', 'title', -28, 'A junior officer of the legions, elected by the tribes.', 'A junior officer of the legions, with a commission from the emperor.', 'Suetonius, Augustus 38; Statius, Silvae 5.1.94-98'),
  until('quaestor_republic', 'title', -28, 'Financial officer of the Republic.', 'Financial officer of the Senate and the people.', 'Tacitus, Annals 13.29'),
  until('senator_republic', 'title', -28, 'a voice in the counsels of the Republic', 'a place on the benches, and a voice when the consul comes to your name', 'Pliny, Letters 8.14; Tacitus, Annals 13.49'),
  until('quaestor_games', 'title', 319, 'Financial officer of the Senate and the people.', 'A young senator\'s first burden: he pays for the games in December.', 'the calendar of AD 354; Theodosian Code 6.4.1'),
  until('tribune_veto', 'title', 14, 'Sacrosanct protector of the plebs. May veto any act of a magistrate or the Senate and carry laws straight to the Plebeian Council.', 'Sacrosanct protector of the plebs, in name. The veto is still his, and he uses it with care: the emperor holds a tribune\'s power himself.', 'Tacitus, Annals 1.2, 3.56; Pliny, Letters 1.23'),
  until('tribune_name', 'title', 250, 'Sacrosanct protector of the plebs, in name. The veto is still his, and he uses it with care: the emperor holds a tribune\'s power himself.', 'A title from the old days. The plebs no longer look to it for anything; it is a step in a senator\'s life.', 'Pliny, Letters 1.23 asks already whether it is an empty name'),
  until('aedile_voters', 'title', 14, 'the public games that win the hearts of voters.', 'a share in the public games.', 'Tacitus, Annals 1.15'),
  until('aedile_name', 'title', 250, 'Overseer of the city: temples, markets, the grain supply — and a share in the public games.', 'An old office, little more than a name now: the city prefect\'s men see to the streets, the markets and the grain.', 'the last aediles on stone are of the 230s and 240s'),
  until('praetor_judge', 'title', 300, 'Judge and commander, holder of imperium.', 'An old and costly honour: the praetor pays for games, and tries few cases.', 'Theodosian Code 6.4; Symmachus, Letters 4.8'),
  until('consul_republic', 'title', -28, 'Supreme magistrate of the Republic.', 'The highest magistrate after the emperor.', 'Tacitus, Annals 1.3'),
  until('prefect_guard', 'title', 312, 'Commander of the Guard, the Princeps\' right hand, judge of appeals.', 'Constantine broke up the Guard, and left its prefect everything else: the taxes, the post, the corn of the armies, and the last word in a lawsuit.', 'Zosimus 2.17, 2.33'),
  until('mine_company', 'title', 283, 'A share in the Spanish silver mines, through a company of publicani.', 'A working in the hills of Spain, held from the emperor\'s steward. He has half of what comes up, and sends a man to watch it come.', 'the mining law of Vipasca, FIRA I 105, gives the treasury half'),
  until('steward_accounts', 'title', 283, 'The Princeps\' own steward in a province: his taxes, his estates, his mines, and a quiet eye on the governor.', 'He keeps the emperor\'s purse in a province: the estates, the mines, the mint, and whatever has been taken from somebody. The governor bows to him first.', 'Lactantius, On the Deaths of the Persecutors 7.4'),
  until('board_tribes', 'title', 14, 'The tribes give you your place:', 'The Senate gives you your place:', 'Tacitus, Annals 1.15'),
  until('board_twenty_six', 'title', -20, 'The twenty-six:', 'The twenty:', 'Cassius Dio 54.26'),
  // R556. From Diocletian the ruler is dominus noster, "our lord", in every law and on every milestone, and no one calls
  // him first among the citizens. The Senate's own first man (Princeps Senatus) and the camp's centurion keep their names.
  { id: 'princeps', kind: 'title', to: 283, re: /\b(?:P|p)rinceps\b(?! (?:Senatus|Civitatis|iuventutis|Iuventutis|prior))|\bprincipes\b|\bPrincipate\b|(?<!version of |This |Not a )\bFirst Citizens?\b(?! save)/, source: 'dominus noster on the laws and milestones from Diocletian (A. Chastagnol, L\'évolution politique, sociale et économique du monde romain, 1982); Aurelius Victor 39.4',
    after: [
      [/\b(the|The|your|Your|his|His|new|last|old) Princeps(['’])(?![a-z])/g, '$1 emperor$2s'], [/\bPrinceps(['’])(?![a-z])/g, 'Emperor$1s'],
      [/\b(a|A) (?:[Pp]rinceps\b(?! (?:Senatus|prior))|First Citizen\b)/g, '$1n emperor'],
      [/(?<=\b(?:[a-z]+,?|The|His|Your|Every|No|Rome's) )[Pp]rinceps\b(?! (?:Senatus|Civitatis|iuventutis|Iuventutis|prior))/g, 'emperor'],
      [/\b[Pp]rinceps\b(?! (?:Senatus|Civitatis|iuventutis|Iuventutis|prior))/g, 'Emperor'],
      [/\bprincipes\b/g, 'emperors'], [/\bPrincipate\b/g, 'Empire'],
      [/(?<!version of |This |Not a )\bFirst Citizens\b/g, 'emperors'],
      [/(?<=\b(?!version of|This|Not a)(?:the|The|last|every|as|new|became|his|himself) )First Citizen\b/g, 'emperor'],
      [/(?<!version of |This |Not a )\bFirst Citizen\b(?= of Rome)/g, 'emperor'],
      [/(?<!version of |This |Not a )\bFirst Citizen\b(?! save)/g, 'Emperor'],
    ] },
  // no one buys the right to a province's taxes under Diocletian: the town councils bring them in, and answer for what is missing
  { id: 'tax_farmers', kind: 'title', to: 283, re: /\btax-farm(?:ers?|ing)\b/i, source: 'Digest 50.4; Theodosian Code 12.6',
    after: [[/\btax-farmer\b/g, 'tax-collector'], [/\btax-farmers\b/g, 'tax-collectors'], [/\bTax-farmers\b/g, 'Tax-collectors'], [/\bTax-Farmers\b/g, 'Tax-Collectors'], [/\bTax-farmer\b/g, 'Tax-collector'], [/\btax-farming\b/g, 'tax-gathering'], [/\bTax-[Ff]arming\b/g, 'Tax-Gathering']] },
  // R613. After Diocletian nobody is voted into anything that matters: the emperor's letter names the man, and what helped
  // him with the voters helps him with those who write to the emperor.
  { id: 'elections', kind: 'title', to: 283, source: 'Ausonius, Thanksgiving for His Consulship 3; Theodosian Code 6.4',
    re: /\bin elections\b|\b(?:in|at) every election\b|\bat elections\b|\bin the election\b|\bat the election\b|\bat (?:the )?(?:next )?(?:consular )?elections?\b|\bat election time\b|\bworth votes\b/,
    after: [
      [/\bat the next consular elections?\b/g, 'when the next consuls are named'], [/\bat consular elections\b/g, 'when consuls are named'],
      [/\bat the next elections?\b/g, 'when the next offices are given out'], [/\b(?:in|at) every election\b/g, 'whenever an office is given out'],
      [/\b(?:in|at) (?:the )?(?:consular )?elections\b/g, 'when offices are given out'], [/\b(?:in|at) the (?:consular )?election\b/g, 'when the office is given out'],
      [/\bat election time\b/g, 'when there is shouting to be done'], [/\bworth votes\b/g, 'worth having'],
    ] },
  { id: 'vigintivirate', kind: 'title', from: -289, to: 250, re: /\b(?:Tresvir Monetalis|Tresvir Capitalis|Decemvir Stlitibus Iudicandis)\b/, source: 'Cassius Dio 54.26; no holder is known after the middle of the third century' },
  since('mint_types', 'coin', -137, 'and choose what it shows: a god, Roma, or your own ancestors.', 'and see that it weighs true.', 'the denarius of Sextus Pompeius Fostlus, 137 BC, is among the first with a family\'s story'),
  until('mint_names', 'coin', -4, 'Strike the Republic\'s silver, and choose what it shows: a god, Roma, or your own ancestors.', 'See to the striking of the coin, with the emperor\'s head on it, and propose what stands on the other side.', 'the last moneyers to sign their coins are of about 4 BC'),
  until('mint_horses', 'coin', -4, 'A new issue goes out with your name in tiny letters under the horses.', 'A new issue goes out, and the palace finds nothing wrong with it.', 'the same'),
  until('mint_capitol', 'building', 80, 'the mint on the Capitol', 'the mint', 'moved below the Caelian after the fire of AD 80'),

  // ——— towns ———
  until('wine_chiefs', 'town', -51, 'up the Rhône to Gallic chiefs who will pay almost anything for it.', 'up the Rhône to Lugdunum, and on to the camps on the Rhine, where a man on watch will pay almost anything for it.', 'Diodorus 5.26 for the chiefs; the later jars lie along the Rhine'),
  until('lugdunum_new', 'town', 14, 'The new colony where the Saône', 'The colony where the Saône', 'founded in 43 BC (Cassius Dio 46.50)'),
  until('london_new', 'town', 80, 'The new town by the bridge over the Tamesis, all timber and traders', 'The great town by the bridge over the Tamesis, where the governor sits', 'Tacitus, Annals 14.33; the forum and the governor\'s staff from the Flavian years'),
  until('cirta_royal', 'town', -47, 'The royal town of the Numidian kings', 'The old royal town of the Numidian kings', 'Appian, Civil Wars 4.54'),
  until('palmyra_parthia', 'town', 224, 'between Rome and Parthia', 'between Rome and Persia', 'Cassius Dio 80.3'),
  { id: 'rhodes_free', kind: 'town', to: 73, re: /\bisland republic\b/, source: 'Suetonius, Vespasian 8.4', after: [[/\bisland republic\b/g, 'island city']] },
  // the provinces of Spain as Augustus named them (Pliny, Natural History 3.6; Dio 53.12): Baetica is not a word before
  // that, and Citerior and Ulterior are not the provinces' names after it (data/world.ts provinceNameIn)
  { id: 'baetica', kind: 'town', from: -27, re: /\bBaetica(n)?\b/, source: 'Pliny, Natural History 3.6; Cassius Dio 53.12',
    before: [[/\bBaetican\b/g, 'Spanish'], [/\bBaetica\b/g, 'Further Spain']] },
  { id: 'hispania_citerior', kind: 'town', to: -28, re: /\bHispania Citerior\b/, source: 'Pliny, Natural History 3.6; Cassius Dio 53.12', after: [[/\bHispania Citerior\b/g, 'Hispania Tarraconensis']] },
  { id: 'hispania_ulterior', kind: 'town', to: -28, re: /\bHispania Ulterior\b/, source: 'Pliny, Natural History 3.6; Cassius Dio 53.12', after: [[/\bHispania Ulterior\b/g, 'Baetica']] },
  // Augustus gave the old province the name Narbonensis, and the camps were on the Rhine (Pliny, Natural History 3.31; the
  // Verona List has Viennensis, the Narbonenses and the Germanies): the game's one Gaul is Gaul from then on (R545d)
  { id: 'gallia_transalpina', kind: 'town', to: -28, re: /\bGallia Transalpina\b/, source: 'Pliny, Natural History 3.31; the Verona List', after: [[/\bGallia Transalpina\b/g, 'Gaul']] },
  { id: 'corinth_new', kind: 'town', from: -44, to: 14, re: /\bCaesar's new colony\b/, source: 'Strabo 8.6.23', after: [[/\bCaesar's new colony\b/g, 'Caesar\'s colony']] },
  { id: 'constantinople_new', kind: 'town', from: 324, re: /\bNew Rome\b/, source: 'Socrates, Church History 1.16' },

  // ——— buildings ———
  { id: 'basilica', kind: 'building', from: -184, re: /\bBasilica Porcia\b/, source: 'Livy 39.44' },
  { id: 'basilica_aemilia', kind: 'building', from: -179, re: /\bBasilica (?:Aemilia|Fulvia)\b/, source: 'Livy 40.51' },
  { id: 'tabularium', kind: 'building', from: -78, re: /\bTabularium\b/, source: 'CIL VI 1314' },
  { id: 'aqua_marcia', kind: 'building', from: -144, re: /\bAqua Marcia\b/, source: 'Frontinus, On Aqueducts 1.7' },
  { id: 'aqua_virgo', kind: 'building', from: -19, re: /\bAqua Virgo\b/, source: 'Frontinus, On Aqueducts 1.10' },
  { id: 'aqua_claudia', kind: 'building', from: 38, re: /\bAqua Claudia\b/, source: 'Frontinus, On Aqueducts 1.13' },
  { id: 'temple_peace', kind: 'building', from: 71, re: /\bTemple of Peace\b/i, source: 'Josephus, Jewish War 7.158' },
  { id: 'venus_rome', kind: 'building', from: 121, re: /\btemple of Venus and Rome\b/i, source: 'Cassius Dio 69.4' },
  { id: 'basilica_ulpia', kind: 'building', from: 106, re: /\bBasilica Ulpia\b/, source: 'dedicated in 112' },
];

const BY_ID: Record<string, DatedThing> = Object.fromEntries(DATED.map((d) => [d.id, d]));
const early = (d: DatedThing, year: number) => d.from !== undefined && year < d.from;
const late = (d: DatedThing, year: number) => d.to !== undefined && year > d.to;

/** Whether a thing of the table is in use in a year. */
export function inUse(id: string, year: number): boolean {
  const d = BY_ID[id];
  if (!d) throw new Error(`Unknown dated thing ${id}`);
  return !early(d, year) && !late(d, year);
}

let cacheYear = NaN;
let cacheOut: { re: RegExp; swaps: Swap[] }[] = [];
/** the things out of use in a year that have other words for it, kept for the year last asked */
function outOf(year: number): { re: RegExp; swaps: Swap[] }[] {
  if (year !== cacheYear) {
    cacheYear = year;
    cacheOut = DATED.flatMap((d) => {
      const swaps = early(d, year) ? d.before : late(d, year) ? d.after : undefined;
      return swaps ? [{ re: d.re, swaps }] : [];
    });
  }
  return cacheOut;
}

/** A text as it is said in this year: the coin, the party and the court by the names they had then. */
export function dated(text: string, year: number): string {
  if (!text) return text;
  let out = coinWords(text, year); // the sums first: gold from 371, and the state's on its own scale (data/coinage.ts, R709)
  for (const { re, swaps } of outOf(year)) if (re.test(out)) for (const [from, to] of swaps) out = out.replace(from, to);
  return tidied(out);
}
/** One way of writing whose it is ("Metellus' house", as in every line written by hand), and one coin is one coin. */
const tidied = (t: string): string => (/s's|1 (?:denari|quadrigat|numm)i\b/.test(t) ? t.replace(/(\p{Lu}[\p{L}]*s)'s(?![\p{L}])/gu, "$1'").replace(/(?<![\d.,×])1 (denari|quadrigat|numm)i\b/g, '1 $1us') : t);

/** The things a text names outside their years. */
export const outOfYear = (text: string, year: number): DatedThing[] => DATED.filter((d) => (early(d, year) || late(d, year)) && d.re.test(text));
