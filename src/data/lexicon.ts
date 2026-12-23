// The lexicon: Roman words the game prints, explained in place (hover a dotted word) and listed in the Lexicon panel.
// Each entry gives a short plain definition, true for the year on screen (`era` swaps in another definition for a
// later period), and one primary source a player could look up. Definitions never mention anything that happens
// after the start of the period they cover. `markTerms` finds the first use of each entry in a text.

export type LexCat = 'office' | 'politics' | 'law' | 'money' | 'family' | 'life' | 'religion' | 'church' | 'army' | 'games' | 'calendar' | 'late';

/** A definition that replaces the entry's own for part of its span. */
export interface LexEra {
  from?: number;
  to?: number;
  title?: string;
  def: string;
  source?: string;
}

export interface LexEntry {
  key: string;
  cat: LexCat;
  /** spellings matched in text, lower case: singular, plural, Latin and English forms */
  terms: string[];
  title: string;
  /** 1–3 plain sentences, under 280 characters, ending with a full stop */
  def: string;
  /** a primary source the player could look up */
  source: string;
  /** first and last year (negative = BC) in which the word belongs */
  from?: number;
  to?: number;
  era?: LexEra[];
  /** a word right before the match that shows another sense ("hill tribes" are not voting tribes) */
  notAfter?: string[];
}

/** An entry as it reads in one year. */
export interface LexItem {
  key: string;
  cat: LexCat;
  title: string;
  def: string;
  source: string;
  terms: string[];
}

export type LexSegment = { text: string } | { text: string; key: string; tip: string };

export const LEX_CATS: Record<LexCat, string> = {
  office: 'Offices & honours',
  politics: 'Politics & society',
  law: 'Law & courts',
  money: 'Money & land',
  family: 'Family & household',
  life: 'Daily life & the city',
  religion: 'Gods & rites',
  church: 'The Church',
  army: 'Army & war',
  games: 'Games & stage',
  calendar: 'Calendar & festivals',
  late: 'The late empire',
};

const BARBARIAN = ['hill', 'hills', 'mountain', 'mountains', 'desert', 'wild', 'savage', 'barbarian', 'barbarous', 'frontier', 'border', 'nomad', 'nomadic', 'alpine', 'moorish', 'german', 'germanic', 'gallic', 'celtic', 'spanish', 'iberian', 'thracian', 'dacian', 'sardinian', 'corsican', 'ligurian', 'illyrian', 'numidian', 'libyan', 'arab', 'berber', 'british', 'gothic', 'frankish', 'saxon', 'isaurian', 'sarmatian', 'scythian', 'pictish', 'warlike', 'forest', 'northern', 'neighbouring', 'subject', 'allied', 'local', 'native'];

export const LEXICON: LexEntry[] = [
  // ——— Offices and honours ———
  {
    key: 'consul', cat: 'office', title: 'Consul',
    terms: ['consul', 'consuls', 'consulship', 'consulships', 'consular', 'consulars', 'consulate'],
    def: "The highest annual office: two consuls elected by the centuries, each able to block the other. They commanded the armies, presided over the Senate and assemblies, and gave their names to the year. An ex-consul was a consular.",
    source: 'Polybius 6.12',
    era: [
      { from: -27, to: 283, def: "Still the summit of a senator's career, but the emperor decided who stood, and the pair who opened the year often stepped down after a few months for replacements. A consul presided in the Senate and gave his name to the year.", source: 'Tacitus, Annals 1.81' },
      { from: 284, def: "An honour rather than a post: one or two men a year, often the emperors themselves, gave their names to the year and spent a fortune on games and gifts at the New Year. A consulship crowned a lifetime of service.", source: 'Ausonius, Thanksgiving for his Consulship' },
    ],
  },
  {
    key: 'praetor', cat: 'office', title: 'Praetor',
    terms: ['praetor', 'praetors', 'praetorship', 'praetorships'],
    def: "The magistrate of the courts, ranking below the consuls and holding imperium: the urban praetor heard citizens' lawsuits, the peregrine praetor those involving foreigners, and others governed provinces or led armies.",
    source: 'Livy 6.42',
    era: [
      { from: -27, to: 319, def: "Still the magistrates of the courts and of some of the games, a dozen or more each year; a praetorship qualified a senator to command a legion or govern a province.", source: 'Tacitus, Annals 1.14' },
      { from: 320, def: "By now a praetorship is mostly a bill: young senators are named years ahead to pay for games in Rome, and those who fail to appear are fined.", source: 'CTh 6.4.13' },
    ],
  },
  {
    key: 'quaestor', cat: 'office', title: 'Quaestor',
    terms: ['quaestor', 'quaestors', 'quaestorship', 'quaestorships'],
    def: "The first rung of a public career, held at about thirty: quaestors kept the treasury's accounts in Rome or managed a governor's money and supplies in his province, and the office opened the way into the Senate.",
    source: 'Tacitus, Annals 11.22',
    era: [
      { to: -180, def: "The first office of a public career, commonly held in the later twenties after ten campaigns: quaestors kept the treasury's accounts in Rome or went out with a general to manage his money and his supplies.", source: 'Polybius 6.19' },
      { from: -27, to: 299, def: "The first office of a senator, held at about twenty-five, twenty of them a year: some kept a governor's money in his province, some served the consuls, and two carried the emperor's messages to the Senate. It gave a seat in the Senate for life.", source: 'Cassius Dio 52.20' },
      { from: 300, def: "The first of the senator's burdens: a youth of a senatorial house, often in his teens, who gave games in December at his father's cost.", source: 'CTh 6.4.1' },
    ],
  },
  {
    key: 'aedile', cat: 'office', title: 'Aedile',
    terms: ['aedile', 'aediles', 'aedileship', 'aedileships', 'aedilician'],
    def: "Four a year, two plebeian and two curule, in charge of the city: streets, temples, markets, the grain supply and the public games. Spending lavishly on the games as aedile was a known road to the praetorship.",
    source: 'Cicero, On the Laws 3.7',
  },
  {
    key: 'tribune', cat: 'office', title: 'Tribune of the plebs',
    terms: ['tribune of the plebs', 'tribunes of the plebs', 'tribune', 'tribunes', 'tribunate', 'tribunates', 'tribuneship', 'plebeian tribune', 'plebeian tribunes'],
    def: "Ten officers elected each year by the plebs alone to protect commoners against magistrates. A tribune's person was sacrosanct; he could veto any magistrate, Senate decree or bill, and propose laws to the plebeian assembly.",
    source: 'Livy 2.33',
    era: [
      { from: -27, to: 283, def: "Still elected and sacrosanct, but the emperor held the tribune's power himself, so the office lost its bite; it survived as a step between quaestor and praetor for plebeian senators.", source: 'Tacitus, Annals 13.28' },
      { from: 284, title: 'Tribune', def: "In the late empire a tribune is usually an army officer commanding a regiment or a unit of the palace guard; the old tribunes of the plebs survive only as a title in Rome.", source: 'Vegetius 2.12' },
    ],
  },
  {
    key: 'military-tribune', cat: 'army', title: 'Military tribune',
    terms: ['military tribune', 'military tribunes', 'military tribunate', 'military tribuneship', 'tribunus militum', 'tribuni militum', 'broad-stripe tribune', 'broad stripe tribune', 'tribunus laticlavius', 'narrow-stripe tribune', 'tribunus angusticlavius'],
    def: "Six senior officers in each legion, young men of good family; some were elected by the people, the rest chosen by the general. It was the usual first taste of command for a future senator.",
    source: 'Polybius 6.19',
    era: [{ from: -27, def: "Six senior officers in each legion: one 'broad-stripe' tribune, a young senator serving a year or two before his quaestorship and second only to the legate, and five 'narrow-stripe' tribunes from the knights.", source: 'Suetonius, Augustus 38' }],
  },
  {
    key: 'censor', cat: 'office', title: 'Censor',
    terms: ['censor', 'censors', 'censorship', 'censorial'],
    def: "Two senior statesmen elected every five years for eighteen months to take the census, rank citizens by wealth, let public contracts and revise the roll of the Senate, striking off men for disgrace.",
    source: 'Livy 4.8',
    era: [{ from: -21, def: "The emperors took over the censors' work: a few held the office itself, some made themselves censor for life, and in time the emperor alone revised the roll of the Senate.", source: 'Suetonius, Domitian 8' }],
  },
  {
    key: 'dictator', cat: 'office', title: 'Dictator',
    terms: ['dictator', 'dictators', 'dictatorship', 'dictatorships', 'dictatorial'],
    def: "An emergency magistrate named by a consul when the state was in danger: one man with supreme command for at most six months, served by a Master of Horse, with no colleague to check him.",
    source: 'Polybius 3.87',
    era: [
      { from: -82, to: -45, def: "Revived by Sulla in 82 BC with no time limit, 'for writing laws and settling the state': whoever holds it stands above every law and magistrate.", source: 'Appian, Civil Wars 1.98' },
      { from: -44, to: -23, def: "Abolished by law in 44 BC, after Caesar was murdered while dictator for life.", source: 'Cicero, Philippics 1.3' },
      { from: -22, def: "Abolished after Caesar's murder in 44 BC; when the people pressed it on Augustus in 22 BC he refused it on his knees, and no emperor ever held it.", source: 'Suetonius, Augustus 52' },
    ],
  },
  {
    key: 'master-of-horse', cat: 'office', title: 'Master of Horse',
    terms: ['master of horse', 'master of the horse', 'masters of horse', 'masters of the horse', 'magister equitum'],
    def: "The dictator's deputy and commander of the cavalry, chosen by the dictator himself, who could overrule him at any time.",
    source: 'Livy 22.8',
    era: [{ from: 312, def: "Under Constantine and his heirs the Master of Horse is one of the two top generals of the field army, beside the Master of Foot.", source: 'Zosimus 2.33' }],
  },
  {
    key: 'proconsul', cat: 'office', title: 'Proconsul',
    terms: ['proconsul', 'proconsuls', 'proconsulship', 'proconsular', 'propraetor', 'propraetors', 'propraetorian', 'promagistrate', 'promagistrates', 'promagistracy'],
    def: "A man acting 'in place of a consul': a magistrate whose command was extended beyond his year, or given to a private man, to govern a province or finish a war; a propraetor held the lesser rank of a praetor.",
    source: 'Livy 8.23',
    era: [
      { from: -27, to: 283, def: "Governors of the peaceful 'public' provinces, chosen by lot from former consuls and praetors, all bore the title proconsul; the emperor's own provinces went to his legates.", source: 'Strabo 17.3.25' },
      { from: 284, def: "Only a few great provinces keep a proconsul, among them Africa, Asia and Achaea, answering directly to the emperor; the others have humbler governors.", source: 'CTh 1.12' },
    ],
  },
  {
    key: 'legate', cat: 'army', title: 'Legate',
    terms: ['legate', 'legates', 'legatus', 'legati', 'legateship'],
    def: "A senator on a general's staff, often given command of a legion or a wing in battle; the Senate's envoys to kings and peoples were also called legates.",
    source: 'Caesar, Gallic War 1.52',
    era: [{ from: -27, def: "A senator on a general's staff or the Senate's envoy. Under the emperors each legion had a senatorial legate, and the governors of the armed provinces were the emperor's own legates.", source: 'Strabo 17.3.25' }],
  },
  {
    key: 'cursus-honorum', cat: 'office', title: 'Cursus honorum',
    terms: ['cursus honorum', 'ladder of offices', 'ladder of office'],
    def: "The ladder of offices in fixed order: quaestor, then aedile or tribune if wished, praetor, consul. Laws set minimum ages and a two-year gap between one office and the next.",
    source: 'Livy 40.44',
    era: [
      { to: -181, def: "The ladder of offices: quaestor, aedile, praetor, consul. Custom set the order and no law the ages, so a man whom the people wanted could be aedile or even general in his twenties.", source: 'Livy 25.2' },
      { from: -27, to: 299, def: "The ladder of offices: quaestor at twenty-five, then aedile or tribune of the plebs unless he was a patrician, praetor at thirty, and the consulship at an age that went by his birth.", source: 'Cassius Dio 52.20' },
      { from: 300, def: "The old ladder of offices, of which three rungs were left: quaestor and praetor, held by boys and young men of senatorial houses who paid for the games, and consul, named by the emperor.", source: 'CTh 6.4' },
    ],
  },
  {
    key: 'imperium', cat: 'office', title: 'Imperium',
    terms: ['imperium'],
    def: "The power to command an army and to enforce the law by force, held by consuls, praetors, dictators and governors; the lictors' rods and axes made it visible.",
    source: 'Cicero, On the Laws 3.8',
  },
  {
    key: 'fasces', cat: 'office', title: 'Fasces',
    terms: ['fasces'],
    def: "Bundles of elm or birch rods tied with red thongs, carried by lictors before a magistrate with imperium; outside the city an axe was bound in. A consul had twelve, a praetor six.",
    source: 'Plutarch, Publicola 10',
  },
  {
    key: 'lictor', cat: 'office', title: 'Lictor',
    terms: ['lictor', 'lictors'],
    def: "Attendants who walked in single file before a magistrate carrying the fasces, cleared his way through crowds, and carried out arrests, floggings and executions on his order.",
    source: 'Livy 1.8',
  },
  {
    key: 'curule', cat: 'office', title: 'Curule chair',
    terms: ['curule chair', 'curule chairs', 'curule', 'ivory chair', 'ivory chairs', 'sella curulis'],
    def: "The folding ivory stool on which senior magistrates — consuls, praetors and curule aediles — sat in office. Holding a curule office gave a man's descendants the right to display his ancestor mask.",
    source: 'Livy 1.20',
  },
  {
    key: 'toga', cat: 'life', title: 'Toga',
    terms: ['toga', 'togas', 'togate', 'toga praetexta', 'praetexta'],
    def: "The heavy woollen mantle only Roman citizens might wear: plain white for men, bordered with purple (the praetexta) for magistrates and freeborn boys, dark for mourning.",
    source: 'Suetonius, Augustus 40',
  },
  {
    key: 'toga-virilis', cat: 'family', title: 'Toga of manhood',
    terms: ['toga of manhood', 'toga virilis', "man's toga", 'toga of a man', 'toga libera', 'plain white toga'],
    def: "The plain white toga a boy put on at about fifteen or sixteen, often at the Liberalia on 17 March, after dedicating his bulla to the household gods; friends then escorted him to the Forum.",
    source: 'Ovid, Fasti 3.771',
  },
  {
    key: 'candidate', cat: 'politics', title: 'Candidate',
    terms: ['candidate', 'candidates', 'candidacy', 'candidature', 'toga candida', 'whitened toga'],
    def: "A candidate (candidatus) for office wore a toga rubbed with chalk to a brilliant white and walked the Forum greeting voters; an old law already forbade whitening it, to no effect.",
    source: 'Livy 4.25',
  },
  {
    key: 'princeps', cat: 'office', title: 'Princeps',
    terms: ['princeps', 'principate', 'first citizen'],
    def: "'First man': the Republic's leading statesmen were called its principes, men whose word carried the Senate. A single princeps standing above all the rest would mean the end of the free Republic.",
    source: 'Tacitus, Annals 1.1',
    era: [
      { from: -27, to: 283, def: "The emperor's own modest title, 'first citizen': in theory the Senate's leading member and a magistrate among peers, in practice master of the armies, the treasury and the law.", source: 'Tacitus, Annals 1.2' },
      { from: 284, def: "Still a polite name for the emperor, though the court now calls him lord (dominus), and those admitted to his presence kneel and kiss the hem of his purple robe.", source: 'Aurelius Victor 39.4' },
    ],
  },
  {
    key: 'princeps-senatus', cat: 'office', title: 'Princeps senatus',
    terms: ['princeps senatus', 'leader of the senate', 'first man of the senate', 'first man in the senate'],
    def: "The senator placed first on the Senate's roll by the censors, normally a patrician ex-censor. He spoke first in debate, which often set the course of the vote: an honour, not a power.",
    source: 'Livy 27.11',
  },
  {
    key: 'imperator', cat: 'office', title: 'Imperator',
    terms: ['imperator', 'imperators', 'imperatores'],
    def: "'Commander': the title soldiers shouted for their general after a victory. He kept it until he entered the city, and it was the first step towards a triumph.",
    source: 'Cicero, Letters to Atticus 5.20',
    era: [{ from: -27, def: "Only the emperor and his family may now be hailed imperator; he counts his acclamations, and Imperator has become the first word of his name.", source: 'Tacitus, Annals 3.74' }],
  },
  {
    key: 'tribunician-power', cat: 'office', title: 'Tribunician power', from: -23,
    terms: ['tribunician power', 'tribunicia potestas', 'tribunician powers'],
    def: "The powers of a tribune without the office: sacrosanctity, the veto and the right to call the Senate and propose laws. Augustus took it in 23 BC, and emperors count their years by it.",
    source: 'Tacitus, Annals 3.56',
  },
  {
    key: 'pater-patriae', cat: 'office', title: 'Father of his Country',
    terms: ['pater patriae', 'father of his country', 'father of the country', 'father of the fatherland', 'parens patriae'],
    def: "'Father of his Country': the highest honour the Senate could voice, a title Romans said Camillus earned by saving Rome from the Gauls. It made its holder a parent to every citizen.",
    source: 'Livy 5.49',
    era: [{ from: -2, def: "The highest honour the Senate could voice: Augustus received it in 2 BC as the crown of his honours, and later emperors took it too, some only after years of rule.", source: 'Augustus, Res Gestae 35' }],
  },
  {
    key: 'pontifex-maximus', cat: 'religion', title: 'Pontifex maximus',
    terms: ['pontifex maximus', 'chief priest', 'chief pontiff', 'supreme pontiff'],
    def: "Head of the college of pontiffs and so of Rome's state religion, elected for life by a special assembly of seventeen tribes; he oversaw the calendar and the Vestals from his office in the Regia.",
    source: 'Livy 25.5',
    era: [
      { from: -12, to: 311, def: "Since 12 BC the emperor himself is always pontifex maximus, head of the state cult and of its colleges of priests.", source: 'Augustus, Res Gestae 10' },
      { from: 312, to: 382, def: "The Christian emperors still bear the old title of chief priest of the state cult, and with it charge of temples, tombs and the old priesthoods.", source: 'Zosimus 4.36' },
      { from: 383, def: "Gratian refused the title and robe of pontifex maximus, and no emperor since has borne it.", source: 'Zosimus 4.36' },
    ],
  },
  {
    key: 'pontiffs', cat: 'religion', title: 'Pontiffs',
    terms: ['pontiff', 'pontiffs', 'pontifex', 'pontifices', 'college of pontiffs', 'pontifical'],
    def: "Rome's senior priests, a college of senators who advised on sacred law, the calendar, burials, adoptions and wills; their rulings were treated almost as law.",
    source: 'Livy 1.20',
  },
  {
    key: 'augur', cat: 'religion', title: 'Augur',
    terms: ['augur', 'augurs', 'augury', 'auguries', 'augurate', 'augural'],
    def: "A college of priests expert in reading the will of the gods from signs — birds, lightning, the feeding of the sacred chickens; an augur could halt an assembly by announcing a bad omen.",
    source: 'Cicero, On the Laws 2.21',
  },
  {
    key: 'auspices', cat: 'religion', title: 'Auspices',
    terms: ['auspices', 'auspicia', 'auspicium'],
    def: "Signs from the gods sought before any public act: the magistrate watched the sky or the sacred chickens, and bad auspices or a report of lightning could postpone an election or a battle.",
    source: 'Cicero, On the Nature of the Gods 2.7',
  },
  {
    key: 'sacred-chickens', cat: 'religion', title: 'Sacred chickens',
    terms: ['sacred chickens', 'sacred chicken', 'sacred hens', 'pullarius', 'pullarii', 'tripudium'],
    def: "Hens kept by magistrates and armies for divination: if they ate so greedily that grain fell from their beaks, the omen was good. A consul who drowned them for refusing their food lost his fleet.",
    source: 'Cicero, On Divination 2.72',
  },
  {
    key: 'flamen', cat: 'religion', title: 'Flamen',
    terms: ['flamen', 'flamens', 'flamines', 'flamen dialis', 'flamen of jupiter'],
    def: "A priest of a single god. The flamen of Jupiter wore a spiked cap and might not ride a horse, see an army under arms, touch a goat or raw meat, or sleep away from his own bed three nights running.",
    source: 'Aulus Gellius 10.15',
  },
  {
    key: 'rex-sacrorum', cat: 'religion', title: 'King of the sacred rites',
    terms: ['rex sacrorum', 'king of the sacred rites', 'king of sacrifices'],
    def: "The rex sacrorum, a patrician priest who performed the sacrifices once made by Rome's kings; he was barred from every other office, so few ambitious men wanted it.",
    source: 'Livy 2.2',
  },
  {
    key: 'salii', cat: 'religion', title: 'Salii',
    terms: ['salii', 'salian priests', 'leaping priests', 'dancing priests'],
    def: "The 'leaping priests' of Mars, young patricians who danced through the city each March in archaic armour, beating sacred shields and singing a hymn so old that no one understood it.",
    source: 'Quintilian 1.6.40',
  },
  {
    key: 'fetials', cat: 'religion', title: 'Fetial priests',
    terms: ['fetial', 'fetials', 'fetiales', 'fetial priests'],
    def: "Priests who handled war and treaties: they demanded redress from an enemy and, if it was refused, declared war by hurling a spear into his territory.",
    source: 'Livy 1.32',
  },
  {
    key: 'vestals', cat: 'religion', title: 'Vestal Virgins',
    terms: ['vestal', 'vestals', 'vestal virgin', 'vestal virgins'],
    def: "Six priestesses of Vesta, chosen as girls and bound to chastity for thirty years, who kept the sacred fire of Rome burning; a Vestal who broke her vow was buried alive.",
    source: 'Plutarch, Numa 10',
  },
  {
    key: 'haruspex', cat: 'religion', title: 'Haruspex',
    terms: ['haruspex', 'haruspices', 'haruspicy'],
    def: "An Etruscan diviner who read the entrails of sacrificed animals, above all the liver, and interpreted prodigies and lightning; the Senate summoned them from Etruria in a crisis.",
    source: 'Cicero, On Divination 1.92',
  },
  {
    key: 'sibylline-books', cat: 'religion', title: 'Sibylline Books',
    terms: ['sibylline books', 'sibylline oracles', 'sibylline verses', 'sibylline oracle'],
    def: "Books of Greek oracles kept on the Capitol and consulted only on the Senate's order in a crisis, by a board of priests; they prescribed rites, sacrifices and even new gods.",
    source: 'Livy 22.9',
  },
  {
    key: 'triumph', cat: 'office', title: 'Triumph',
    terms: ['triumph', 'triumphs', 'triumphal', 'triumphed', 'triumphator', 'triumphal ornaments'],
    def: "A victorious general's parade through Rome, voted by the Senate: captives and spoils carried before him, the general in purple and gold in a four-horse chariot, his army behind, up to Jupiter's temple on the Capitol.",
    source: 'Plutarch, Aemilius Paullus 32',
    era: [{ from: -19, def: "Only the emperor and his family triumph now; a victorious general receives the triumphal ornaments instead: the costume, a statue and the honour, without the parade.", source: 'Cassius Dio 54.24' }],
  },
  {
    key: 'ovation', cat: 'office', title: 'Ovation',
    terms: ['ovation', 'ovations', 'ovatio'],
    def: "A lesser triumph for a lesser victory: the general entered Rome on foot or on horseback, crowned with myrtle instead of laurel, to the sound of flutes instead of trumpets.",
    source: 'Aulus Gellius 5.6',
  },
  {
    key: 'spolia-opima', cat: 'army', title: 'Spolia opima',
    terms: ['spolia opima', 'richest spoils'],
    def: "The 'richest spoils': armour a Roman commander stripped from an enemy king or general he had killed with his own hand, dedicated to Jupiter Feretrius. Only three men had ever won them.",
    source: 'Plutarch, Marcellus 8',
  },
  {
    key: 'civic-crown', cat: 'army', title: 'Civic crown',
    terms: ['civic crown', 'corona civica', 'oak crown', 'oak wreath', 'crown of oak', 'oak-leaf crown', 'crown of oak leaves'],
    def: "A wreath of oak leaves given to a soldier who saved a fellow citizen's life in battle; he wore it for life, and even senators rose when he entered the games.",
    source: 'Pliny the Elder, Natural History 16.13',
  },
  {
    key: 'imagines', cat: 'family', title: 'Ancestor masks',
    terms: ['wax masks', 'wax mask', 'imagines', 'ancestor masks', 'ancestor mask', 'ancestral masks', 'masks of the ancestors', 'death masks'],
    def: "Wax portrait masks of ancestors who had held high office, kept in cupboards in the atrium with their titles beneath; at a funeral, actors wore them to walk as the dead man's forebears.",
    source: 'Polybius 6.53',
  },
  {
    key: 'laudatio', cat: 'family', title: 'Funeral speech',
    terms: ['funeral speech', 'funeral speeches', 'funeral oration', 'funeral orations', 'laudatio', 'laudatio funebris', 'eulogy'],
    def: "At a great man's funeral his son or nearest kinsman spoke from the Rostra, praising the dead man's deeds and then those of every ancestor whose mask stood by.",
    source: 'Polybius 6.54',
  },
  {
    key: 'nobiles', cat: 'politics', title: 'Nobles',
    terms: ['nobles', 'nobility', 'nobiles', 'nobilis'],
    def: "The nobiles: families, patrician or plebeian, with a consul among their ancestors. They passed the consulship among themselves and closed ranks against outsiders.",
    source: 'Sallust, Jugurthine War 63',
  },
  {
    key: 'novus-homo', cat: 'politics', title: 'New man',
    terms: ['new man', 'new men', 'novus homo', 'homo novus', 'novi homines'],
    notAfter: ['the', 'this'],
    def: "A man who was the first of his family to reach the Senate or, above all, the consulship. The nobles despised such upstarts, and only a handful broke through in each generation.",
    source: 'Cicero, On the Agrarian Law 2.3',
  },
  {
    key: 'patrician', cat: 'politics', title: 'Patrician',
    terms: ['patrician', 'patricians', 'patriciate'],
    def: "Members of Rome's oldest aristocratic clans, a closed caste by birth. Once they held every office and priesthood; by now plebeians share almost all of them, but a patrician still cannot be tribune of the plebs.",
    source: 'Livy 4.4',
    era: [{ from: 312, def: "Constantine revived 'patrician' as a personal honour for his greatest servants, ranking them above almost everyone at court; it no longer means old blood.", source: 'Zosimus 2.40' }],
  },
  {
    key: 'plebs', cat: 'politics', title: 'Plebs',
    terms: ['plebs', 'plebeian', 'plebeians', 'plebes'],
    def: "All citizens who were not patricians, rich and poor alike; in the Struggle of the Orders they won their own assembly, tribunes and aediles. In common speech 'the plebs' meant the city's poor.",
    source: 'Livy 2.32',
  },
  {
    key: 'equites', cat: 'politics', title: 'Knights (equites)',
    terms: ['knights', 'knight', 'equites', 'eques', 'equestrian', 'equestrians', 'equestrian order', 'knighthood'],
    def: "The equestrian order: the richest citizens outside the Senate, once Rome's cavalry, who did business and took state contracts, as senators could not.",
    source: 'Livy 21.63',
    era: [
      { from: -123, to: -28, def: "The equestrian order: the richest citizens outside the Senate, businessmen, tax-farmers and bankers. Since Gaius Gracchus they have fought the senators for control of the jury courts.", source: 'Cicero, Letters to Atticus 1.17' },
      { from: -27, def: "Under the emperors the knights, with fortunes of 400,000 sesterces or more, staff much of the state: procurators, army officers and prefects, up to the prefects of Egypt and the guard.", source: 'Horace, Epistles 1.1' },
    ],
  },
  {
    key: 'senate', cat: 'politics', title: 'Senate',
    terms: ['senate', 'senatus'],
    def: "Rome's council of several hundred former magistrates, members for life. It passed no laws, but its advice steered the magistrates, finance, war and foreign affairs, and few dared defy it.",
    source: 'Polybius 6.13',
    era: [
      { from: -27, to: 13, def: "Augustus has purged the Senate to about 600 members and fixed a minimum fortune; it still advises and judges, but the decisions that matter are his.", source: 'Suetonius, Augustus 35' },
      { from: 14, to: 283, def: "Some 600 senators who now elect the magistrates and judge their peers, but debate under the emperor's eye; its decrees have the force of law, and the emperor chooses many of its members.", source: 'Tacitus, Annals 1.15' },
      { from: 284, to: 329, def: "Rome's grandest body, honoured, rich and largely powerless now that emperors rarely visit Rome; its members fill the great governorships and the prefecture of the city.", source: 'Aurelius Victor 33.34' },
      { from: 330, def: "Rome's grandest body, now thousands strong, with a second Senate at Constantinople: honoured, rich and largely powerless, since the real decisions are made at court.", source: 'Symmachus, Relatio 3' },
    ],
  },
  {
    key: 'senator', cat: 'politics', title: 'Senator',
    terms: ['senator', 'senators', 'senatorial', 'senatorial order', 'senatorial rank'],
    def: "A member of the Senate, enrolled by the censors, chiefly ex-magistrates. Senators wore a broad purple stripe and, by a law of 218 BC, could not own seagoing ships, so their wealth was in land.",
    source: 'Livy 21.63',
    era: [
      { from: -27, to: 259, def: "Augustus raised a senator's minimum fortune to 1,200,000 sesterces and let senators' sons wear the broad stripe; senators govern provinces and command legions for the emperor.", source: 'Suetonius, Augustus 41' },
      { from: 260, to: 319, def: "Since Gallienus barred senators from army commands, a senator's career is civil: governorships, the prefecture of the city, the consulship.", source: 'Aurelius Victor 33.34' },
      { from: 320, def: "A senator is now a man of rank more than a councillor: thousands hold the title, pay the follis tax on their land, and owe games when their sons reach the praetorship.", source: 'Zosimus 2.38' },
    ],
  },
  {
    key: 'curia', cat: 'politics', title: 'Curia',
    terms: ['curia', 'senate house', 'senate-house', 'curia julia', 'curia hostilia'],
    def: "The Senate house on the Forum, though the Senate could meet in any temple. The word also meant the council of a provincial town, whose members were decurions.",
    source: 'Livy 1.30',
  },
  {
    key: 'comitium', cat: 'politics', title: 'Comitium',
    terms: ['comitium'],
    def: "The open meeting place before the Senate house where the earliest assemblies met and early courts sat; speakers on the Rostra faced it.",
    source: 'Varro, On the Latin Language 5.155',
  },
  {
    key: 'senatus-consultum', cat: 'politics', title: 'Decree of the Senate',
    terms: ['senatus consultum', 'senatus consulta', 'decree of the senate', 'decrees of the senate', 'senate decree', 'senate decrees', "senate's decree"],
    def: "A senatus consultum: formally only advice to the magistrates, but seldom ignored, since the Senate controlled money, provinces and commands.",
    source: 'Cicero, On the Laws 3.10',
    era: [{ from: -27, def: "A senatus consultum. Under the emperors the Senate's decrees have the force of law, though they usually put the emperor's wishes into words.", source: 'Gaius, Institutes 1.4' }],
  },
  {
    key: 'scu', cat: 'politics', title: 'Final decree', from: -121, to: -27,
    terms: ['senatus consultum ultimum', 'final decree', 'ultimate decree', 'last decree'],
    def: "The 'final decree' urging the consuls to see that the state came to no harm; it was first used against Gaius Gracchus in 121 BC, and its supporters said it licensed killing citizens without trial.",
    source: 'Sallust, Catiline 29',
  },
  {
    key: 'rostra', cat: 'politics', title: 'Rostra',
    terms: ['rostra'],
    def: "The speakers' platform in the Forum, named after the bronze rams (rostra) of warships taken at Antium in 338 BC that decorated it; magistrates addressed the people from it.",
    source: 'Livy 8.14',
  },
  {
    key: 'comitia', cat: 'politics', title: 'Assembly (comitia)', to: 283,
    terms: ['assembly', 'assemblies', 'comitia', 'popular assembly', 'centuriate assembly', 'comitia centuriata', 'tribal assembly', 'comitia tributa', 'plebeian assembly', 'concilium plebis', 'assembly of the plebs', 'assembly of the people'],
    def: "The Roman people voting in organised groups: by centuries weighted towards the rich, to elect consuls, praetors and censors, or by tribes, to elect lesser officials and pass most laws. Voters could only say yes or no.",
    source: 'Polybius 6.14',
    era: [{ from: 14, def: "Since AD 14 the elections are made in the Senate, and the people's assemblies meet only to hear the results; laws come from the emperor and the Senate.", source: 'Tacitus, Annals 1.15' }],
  },
  {
    key: 'century', cat: 'politics', title: 'Century', notAfter: ['a'],
    terms: ['century', 'centuries', 'centuria'],
    def: "A 'hundred': in the army a company of about eighty under a centurion; in the voting assembly one of 193 groups graded by wealth, so the richest centuries voted first and often settled the result.",
    source: 'Livy 1.43',
  },
  {
    key: 'prerogative-century', cat: 'politics', title: 'Prerogative century',
    terms: ['prerogative century', 'centuria praerogativa', 'praerogativa'],
    def: "The century chosen by lot to vote first in the consular elections; its choice was announced at once and taken as an omen, so the other centuries often followed it.",
    source: 'Cicero, For Murena 38',
  },
  {
    key: 'contio', cat: 'politics', title: 'Contio',
    terms: ['contio', 'contiones', 'public meeting', 'public meetings'],
    def: "A public meeting called by a magistrate or tribune to address the people; no vote was taken, but laws were argued, crowds won or lost, and reputations made there.",
    source: 'Cicero, For Flaccus 15',
  },
  {
    key: 'tribe', cat: 'politics', title: 'Tribe', to: 283, notAfter: BARBARIAN,
    terms: ['tribe', 'tribes', 'tribesmen', 'tribesman'],
    def: "One of the 35 voting districts every citizen belonged to by birth or registration, 4 urban and 31 rural. Each tribe cast one vote, so a rural tribe with few voters in Rome counted as much as a crowded one.",
    source: 'Dionysius of Halicarnassus 4.14',
  },
  {
    key: 'veto', cat: 'politics', title: 'Veto',
    terms: ['veto', 'vetoes', 'vetoed', 'vetoing', 'intercessio'],
    def: "A tribune's power to block any act of a magistrate, any bill or any Senate decree simply by saying 'veto', 'I forbid'; a magistrate could also block a colleague of equal or lower rank.",
    source: 'Polybius 6.16',
  },
  {
    key: 'interrex', cat: 'office', title: 'Interrex',
    terms: ['interrex', 'interreges', 'interregnum', 'interregna'],
    def: "When both consuls were gone before new ones were elected, the patrician senators named an interrex for five days at a time to hold the elections; a chain of them could run for months.",
    source: 'Livy 1.17',
  },
  {
    key: 'suffect', cat: 'office', title: 'Suffect consul',
    terms: ['suffect', 'suffects', 'suffect consul', 'suffect consuls', 'suffect consulship'],
    def: "A consul chosen to fill a vacancy when one died or resigned during his year, serving out the remaining months.",
    source: 'Cicero, Letters to Friends 7.30',
    era: [{ from: -27, def: "A replacement consul. Under the emperors suffects are routine: the pair who open the year step down after a few months so that more men can hold the honour.", source: 'Cassius Dio 43.46' }],
  },
  {
    key: 'fasti', cat: 'calendar', title: 'Fasti',
    terms: ['fasti', 'consular fasti', 'fasti consulares', 'fasti triumphales'],
    def: "The official lists of consuls and other magistrates year by year, and of triumphs; also the calendar marking the days on which law and public business were allowed.",
    source: 'Livy 9.46',
  },

  // ——— Politics and society ———
  {
    key: 'dignitas', cat: 'politics', title: 'Dignitas',
    terms: ['dignitas'],
    def: "A man's public worth: the standing won by office, deeds and ancestry, which he was bound to defend against any slight; to lose it was worse than death for a Roman noble.",
    source: 'Caesar, Civil War 1.9',
  },
  {
    key: 'auctoritas', cat: 'politics', title: 'Auctoritas',
    terms: ['auctoritas'],
    def: "Influence that commands obedience without legal force: the weight of an elder statesman's word or of the Senate's advice. A man with auctoritas did not need to give orders.",
    source: 'Augustus, Res Gestae 34',
  },
  {
    key: 'pietas', cat: 'politics', title: 'Pietas',
    terms: ['pietas', 'piety'],
    def: "Dutiful devotion to the gods, to parents and kin, and to Rome; Aeneas carrying his father out of burning Troy was its emblem.",
    source: 'Virgil, Aeneid 1.378',
  },
  {
    key: 'virtus', cat: 'politics', title: 'Virtus',
    terms: ['virtus'],
    def: "Manliness (vir, 'man'): above all courage in war, then excellence in public service, proven by deeds; its temple stood beside that of Honour.",
    source: 'Livy 27.25',
  },
  {
    key: 'fides', cat: 'politics', title: 'Fides',
    terms: ['fides', 'good faith'],
    def: "Good faith: keeping one's word to gods, friends, clients and even enemies. Fides had an ancient temple on the Capitol, and Romans prided themselves on it against 'Punic faith'.",
    source: 'Cicero, On Duties 1.23',
  },
  {
    key: 'mos-maiorum', cat: 'politics', title: 'Mos maiorum',
    terms: ['mos maiorum', 'custom of the ancestors', 'way of the ancestors', 'ancestral custom', 'ancestral customs', 'customs of the ancestors'],
    def: "'The custom of the ancestors': the unwritten code that governed Roman public life alongside the laws; to call something contrary to it was the strongest charge a conservative could make.",
    source: 'Cicero, On the Republic 5.1',
  },
  {
    key: 'amicitia', cat: 'politics', title: 'Amicitia',
    terms: ['amicitia'],
    def: "Political friendship: an alliance of favours between men of standing, as binding as kinship and as easily broken; 'friends' in Roman politics meant allies.",
    source: 'Cicero, On Friendship 20',
  },
  {
    key: 'client', cat: 'politics', title: 'Client',
    terms: ['client', 'clients', 'clientela', 'clientelae', 'clientage', 'clientele'],
    def: "A free man attached to a patron: he greeted him at dawn, escorted him in public and voted as asked; in return the patron gave protection, legal help, gifts and dinners. The bond passed from father to son.",
    source: 'Plutarch, Romulus 13',
  },
  {
    key: 'patron', cat: 'politics', title: 'Patron',
    terms: ['patron', 'patrons', 'patronus', 'patroni', 'patronage', 'patroness', 'patrona'],
    def: "The protector of clients and of his own former slaves, who owed him loyalty and services; great men were also patrons of whole towns and provinces, speaking for them in Rome.",
    source: 'Dionysius of Halicarnassus 2.10',
  },
  {
    key: 'salutatio', cat: 'politics', title: 'Salutatio',
    terms: ['salutatio', 'salutationes', 'morning salutation', 'morning salutations', 'morning greeting', 'morning call', 'morning calls'],
    def: "The morning greeting: from dawn, clients and friends queued in a great man's atrium to wish him good day, admitted by rank, and then escorted him to the Forum. A crowded hall was proof of standing.",
    source: 'Seneca, On Benefits 6.34',
  },
  {
    key: 'sportula', cat: 'politics', title: 'Sportula',
    terms: ['sportula', 'sportulae'],
    def: "The 'little basket': a dole of food, later of cash, handed to clients who attended their patron's morning greeting.",
    source: 'Juvenal, Satires 1.95',
  },
  {
    key: 'nomenclator', cat: 'politics', title: 'Nomenclator',
    terms: ['nomenclator', 'nomenclators', 'nomenclatores'],
    def: "A slave who walked beside his master whispering the names of the people they met, so that he could greet every voter by name, the first rule of canvassing; strict men thought it a cheat.",
    source: 'Plutarch, Cato the Younger 8',
  },
  {
    key: 'ambitus', cat: 'politics', title: 'Bribery (ambitus)',
    terms: ['bribery', 'ambitus', 'electoral bribery'],
    def: "Ambitus, 'going around' for votes, came to mean electoral bribery: cash and gifts to voters through agents in each tribe. Law after law forbade it, with exile as the penalty, and it never stopped.",
    source: 'Polybius 6.56',
  },
  {
    key: 'divisores', cat: 'politics', title: 'Divisores',
    terms: ['divisores', 'divisor'],
    def: "'Distributors': men who handed out a candidate's money to the voters of their tribe; in name officials for lawful gifts, in practice the bribery agents of every election.",
    source: 'Cicero, Against Verres 1.22',
  },
  {
    key: 'hospitium', cat: 'politics', title: 'Guest-friendship (hospitium)',
    terms: ['hospitium', 'guest-friend', 'guest-friends', 'guest-friendship', 'guest friend', 'guest friends', 'guest friendship'],
    def: "A hereditary bond between families of different cities: each housed and protected the other's members when travelling, and the tie, sealed with a token broken in two, passed to sons.",
    source: 'Plautus, The Little Carthaginian 1047',
  },
  {
    key: 'beneficium', cat: 'politics', title: 'Beneficium',
    terms: ['beneficium', 'beneficia'],
    def: "A favour freely given that put the receiver in the giver's debt; the endless exchange of favours and the gratitude they demanded held Roman society together.",
    source: 'Seneca, On Benefits 1.4',
  },
  {
    key: 'gratia', cat: 'politics', title: 'Gratia',
    terms: ['gratia'],
    def: "Goodwill and gratitude: the credit a man built by doing favours, which he could call in as votes, loans or support; repaying it was the most binding of duties.",
    source: 'Cicero, On Duties 1.47',
  },
  {
    key: 'infamia', cat: 'law', title: 'Infamia',
    terms: ['infamia', 'infames', 'infamis'],
    def: "Legal disgrace: actors, gladiators, pimps, soldiers dishonourably discharged and men convicted of fraud lost the right to hold office or to plead for others in court.",
    source: 'Digest 3.2.1',
  },
  {
    key: 'otium', cat: 'politics', title: 'Otium',
    terms: ['otium'],
    def: "Leisure away from public business, spent on country estates, books and philosophy; honourable when earned by service, suspect when it meant shirking duty.",
    source: 'Cicero, For Sestius 98',
  },
  {
    key: 'optimates', cat: 'politics', title: 'Optimates', from: -133,
    terms: ['optimates', 'optimate', 'optimas'],
    def: "'The best men': senators and their allies who defended the Senate's authority and property against reformers. Not a party but a stance, with no membership and no programme beyond resistance.",
    source: 'Cicero, For Sestius 96',
  },
  {
    key: 'populares', cat: 'politics', title: 'Populares', from: -133,
    terms: ['populares', 'popularis'],
    def: "Politicians who worked through the people and the tribunes rather than the Senate, proposing land, grain and debt laws. Like the optimates, a method rather than a party.",
    source: 'Sallust, Catiline 38',
  },
  {
    key: 'boni', cat: 'politics', title: 'Boni',
    terms: ['boni'],
    def: "'The good men': what conservatives called the respectable propertied classes who stood with the Senate against agitators and debtors.",
    source: 'Cicero, For Sestius 97',
  },
  {
    key: 'socii', cat: 'politics', title: 'Italian allies (socii)', to: -88,
    terms: ['socii', 'italian allies', 'latin allies', 'allied contingents'],
    def: "Rome's Italian allies, bound by treaty to send troops to every war, often half of a Roman army, without the vote or an equal share of the spoils.",
    source: 'Velleius Paterculus 2.15',
  },
  {
    key: 'citizenship', cat: 'law', title: 'Roman citizenship',
    terms: ['citizenship', 'roman citizenship', 'civis romanus', 'roman citizen', 'roman citizens', 'citizen rights'],
    def: "Membership of the Roman people: the right to vote, to marry a Roman and make a valid will, to appeal against a magistrate, and to be spared flogging and crucifixion.",
    source: 'Acts 22.25',
    era: [{ from: 212, def: "In 212 Caracalla's edict made almost every free inhabitant of the empire a citizen; what matters now is the line between the 'honourable' and the 'humble'.", source: 'Digest 1.5.17' }],
  },
  {
    key: 'latin-rights', cat: 'law', title: 'Latin rights',
    terms: ['latin rights', 'latin right', 'ius latii', 'latin status', 'latin colony', 'latin colonies'],
    def: "A halfway status between ally and citizen: Latins could trade and marry with Romans, and might gain citizenship by moving to Rome or by holding office in their own town.",
    source: 'Pliny the Elder, Natural History 3.30',
  },
  {
    key: 'colony', cat: 'law', title: 'Colony',
    terms: ['colony', 'colonies', 'colonia', 'coloniae', 'colonist', 'colonists'],
    def: "A town of Roman or Latin settlers planted on conquered land, often veterans, each given a fixed plot: a little Rome with its own magistrates, guarding the countryside around it.",
    source: 'Aulus Gellius 16.13',
  },
  {
    key: 'municipium', cat: 'law', title: 'Municipium',
    terms: ['municipium', 'municipia', 'municipality', 'municipalities'],
    def: "A town whose people held Roman or Latin rights but kept their own local government; its leading men could rise to the Senate in Rome.",
    source: 'Aulus Gellius 16.13',
  },

  // ——— Law and courts ———
  {
    key: 'twelve-tables', cat: 'law', title: 'Twelve Tables',
    terms: ['twelve tables', 'xii tables'],
    def: "Rome's first written laws, drawn up by a board of ten in 451–450 BC and set up in the Forum; boys learned them by heart, and they still governed debt, family, property and procedure.",
    source: 'Livy 3.34',
  },
  {
    key: 'lex', cat: 'law', title: 'Lex (statute)',
    terms: ['lex', 'leges'],
    def: "A statute passed by a Roman assembly on a magistrate's proposal and named after him and his clan, such as the lex Claudia; it bound everyone, the Senate included.",
    source: 'Gaius, Institutes 1.3',
    era: [{ from: 100, def: "A statute. The assemblies have long stopped voting laws: law now means decrees of the Senate and, above all, the emperor's constitutions.", source: 'Gaius, Institutes 1.5' }],
  },
  {
    key: 'edict', cat: 'law', title: 'Edict',
    terms: ['edict', 'edicts', 'edictum'],
    def: "A magistrate's public announcement. Each new praetor posted an edict listing the remedies he would grant in his court, and these edicts grew into a body of law.",
    source: 'Gaius, Institutes 1.6',
    era: [{ from: -27, def: "A public order with the force of law, above all the emperor's, posted in Rome and the provinces on anything from citizenship to prices and religion.", source: 'Gaius, Institutes 1.5' }],
  },
  {
    key: 'repetundae', cat: 'law', title: 'Extortion (repetundae)',
    terms: ['extortion', 'repetundae', 'res repetundae', 'extortion court', 'extortion law', 'extortion trial', 'extortion trials', 'extortion charge', 'extortion charges', 'extortion case'],
    def: "Money a Roman official squeezed from provincials or allies; the victims could petition the Senate, which might appoint judges to hear their case.",
    source: 'Livy 43.2',
    era: [
      { from: -149, to: 13, def: "Repetundae, 'money to be recovered': since 149 BC a standing jury court hears provincials' claims against governors, and conviction means repayment and disgrace, later exile.", source: 'Cicero, Brutus 106' },
      { from: 14, def: "Governors accused of extortion are tried in the Senate, which can order repayment and exile; provinces send embassies to Rome to prosecute.", source: 'Pliny, Letters 2.11' },
    ],
  },
  {
    key: 'maiestas', cat: 'law', title: 'Treason (maiestas)',
    terms: ['treason', 'maiestas', 'lex maiestatis', 'perduellio'],
    def: "Perduellio, hostility to the Roman people, tried before the assembly; the penalty was death, by flogging or from the Tarpeian Rock.",
    source: 'Livy 1.26',
    era: [
      { from: -103, to: 13, def: "Maiestas, 'diminishing the majesty of the Roman people': a vague crime covering failure in command, sedition or insult to the state, tried in a standing court.", source: 'Cicero, On Invention 2.53' },
      { from: 14, def: "Maiestas now covers any word or act against the emperor, even a joke; informers grow rich on it, and conviction means death or exile with the loss of all property.", source: 'Tacitus, Annals 1.72' },
    ],
  },
  {
    key: 'jury', cat: 'law', title: 'Jury', from: -149, to: 235,
    terms: ['jury', 'juries', 'juror', 'jurors', 'juryman', 'jurymen', 'iudex', 'iudices', 'jury court', 'jury courts'],
    def: "A panel of jurors, often fifty or more, drawn from a list of propertied men, heard the advocates and voted by tablet: A (absolvo) to acquit, C (condemno) to convict.",
    source: "Asconius, On Cicero's For Milo 53",
  },
  {
    key: 'delator', cat: 'law', title: 'Informer (delator)',
    terms: ['informer', 'informers', 'delator', 'delatores', 'delators'],
    def: "A private accuser: Rome had no public prosecutor, so anyone could bring a criminal charge, and a successful accuser might be rewarded from the condemned man's property.",
    source: 'Cicero, For Sextus Roscius 56',
    era: [{ from: 14, def: "Rome has no public prosecutor, and under the emperors professional informers make fortunes from treason charges, taking a quarter of the condemned man's estate.", source: 'Tacitus, Annals 4.30' }],
  },
  {
    key: 'centumviri', cat: 'law', title: 'The Hundred Men', notAfter: ['a', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'twelve', 'few', 'several', 'some', 'many'],
    terms: ['hundred men', 'centumviri', 'centumviral court', 'centumviral'],
    def: "The centumviral court: a large panel of judges, sitting in up to four chambers, that heard disputes over inheritances and property; star advocates pleaded there before packed galleries.",
    source: 'Pliny, Letters 6.33',
  },
  {
    key: 'exile', cat: 'law', title: 'Exile',
    terms: ['exile', 'exiles', 'exiled', 'exsilium', 'interdiction', 'fire and water'],
    def: "A Roman facing a capital verdict could leave before the vote and live in a free allied city; the people then 'forbade him fire and water', outlawing him in Italy.",
    source: 'Polybius 6.14',
    era: [{ from: 14, def: "Emperors grade exile: relegation to a set place, keeping property and citizenship, or deportation to an island with the loss of both.", source: 'Ovid, Tristia 2.137' }],
  },
  {
    key: 'proscription', cat: 'law', title: 'Proscription', from: -82,
    terms: ['proscription', 'proscriptions', 'proscribed', 'proscribe'],
    def: "Lists of citizens declared outlaws, posted in the Forum: anyone could kill them for a reward, their property was auctioned and their sons were barred from office. Sulla began it in 82 BC.",
    source: 'Appian, Civil Wars 1.95',
  },
  {
    key: 'damnatio', cat: 'law', title: 'Damnatio memoriae',
    terms: ['damnatio memoriae', 'condemnation of memory', 'condemnation of his memory'],
    def: "Condemnation of a disgraced man's memory: his statues were thrown down, his name chiselled off inscriptions, and his family forbidden to display his mask or use his first name.",
    source: 'Suetonius, Domitian 23',
  },
  {
    key: 'tullianum', cat: 'law', title: 'Tullianum',
    terms: ['tullianum', 'carcer', 'mamertine'],
    def: "Rome's prison below the Capitol, a dank underground chamber where captured kings and condemned conspirators were strangled; Romans rarely kept anyone in prison for long.",
    source: 'Sallust, Catiline 55',
  },
  {
    key: 'tarpeian-rock', cat: 'law', title: 'Tarpeian Rock',
    terms: ['tarpeian rock'],
    def: "A cliff of the Capitol from which traitors and murderers were thrown to their deaths; tribunes could threaten even nobles with it.",
    source: 'Livy 6.20',
  },
  {
    key: 'provocatio', cat: 'law', title: 'Provocatio',
    terms: ['provocatio', 'appeal to the people', 'right of appeal'],
    def: "A citizen's right to appeal to the people against a magistrate's sentence of death or flogging; to say 'I am a Roman citizen' was to claim it.",
    source: 'Cicero, Against Verres 2.5.162',
  },
  {
    key: 'libellus', cat: 'law', title: 'Libellus',
    terms: ['libellus', 'libelli'],
    def: "A short written document: a petition to the emperor or a governor, a pamphlet, or an accusation; emperors answered petitions in writing.",
    source: 'Pliny, Letters 10.96',
  },
  {
    key: 'sacrifice-certificate', cat: 'church', title: 'Certificate of sacrifice', from: 250, to: 312,
    terms: ['certificate of sacrifice', 'certificates of sacrifice', 'certificate', 'certificates', 'libellatici'],
    def: "In 250 Decius ordered every inhabitant of the empire to sacrifice before local commissioners and take a signed certificate as proof; Christians who bought one without sacrificing were called libellatici.",
    source: 'Eusebius, Church History 6.41',
  },
  {
    key: 'rescript', cat: 'law', title: 'Rescript', from: -27,
    terms: ['rescript', 'rescripts', 'rescriptum'],
    def: "The emperor's written reply to a petition or to a governor's question; it settled that case and served as law for others like it, so lawyers collected them.",
    source: 'Pliny, Letters 10.97',
  },
  {
    key: 'assizes', cat: 'law', title: 'Assizes (conventus)',
    terms: ['assizes', 'assize', 'conventus', 'assize town', 'assize towns', 'assize circuit', 'assize court'],
    def: "The circuit court of a province: the governor travelled a fixed round of assize towns, hearing lawsuits and petitions; each judicial district was called a conventus.",
    source: 'Pliny the Elder, Natural History 3.7',
  },
  {
    key: 'tutela', cat: 'family', title: 'Guardianship (tutela)',
    terms: ['guardian', 'guardians', 'guardianship', 'tutela', 'ward', 'wards'],
    def: "A fatherless child below puberty, and in old law a woman of any age, needed a guardian (tutor) to manage property and approve legal acts; a guardian could be sued for mismanaging his ward's estate.",
    source: 'Gaius, Institutes 1.144',
  },
  {
    key: 'patria-potestas', cat: 'family', title: 'Patria potestas',
    terms: ['patria potestas', 'paternal power', 'power of the father', "father's power"],
    def: "The power of a Roman father over his children and their descendants for as long as he lived: in law he owned all their property and could disown or sell them, even put them to death.",
    source: 'Gaius, Institutes 1.55',
  },
  {
    key: 'paterfamilias', cat: 'family', title: 'Paterfamilias',
    terms: ['paterfamilias', 'pater familias', 'patres familias', 'head of the house', 'head of the household', 'head of the family', 'head of household', 'head of a household'],
    def: "The head of a household: its eldest living male, the only member who could own property. His sons, even grown men and consuls, stayed in his power until he died.",
    source: 'Digest 50.16.195',
  },
  {
    key: 'dowry', cat: 'family', title: 'Dowry',
    terms: ['dowry', 'dowries', 'dotal'],
    def: "Property a bride's family gave her husband at marriage to help bear its costs; on divorce or his death most of it had to be returned, which gave a wife's family leverage.",
    source: 'Digest 23.3.2',
  },
  {
    key: 'emancipation', cat: 'family', title: 'Emancipation',
    terms: ['emancipation', 'emancipate', 'emancipated', 'emancipating'],
    def: "Release of a son from his father's power by three fictitious sales, one for a daughter, after which he headed his own household and could own property.",
    source: 'Gaius, Institutes 1.132',
  },
  {
    key: 'adoption', cat: 'family', title: 'Adoption',
    terms: ['adoption', 'adoptions', 'adoptive', 'adopted son', 'adopted heir', 'adoptive father', 'adoptive son'],
    def: "A man without sons often adopted an adult heir, who took his name, property and family rites, keeping a trace of his birth family in an extra name ending in -ianus.",
    source: 'Gaius, Institutes 1.99',
  },
  {
    key: 'ius-liberorum', cat: 'family', title: 'Right of three children', from: -18,
    terms: ['ius liberorum', 'right of three children', 'three-children privilege', 'privilege of three children', 'right of children'],
    def: "Under Augustus' marriage laws, parents of three children won privileges: men rose faster in their careers, women were freed from guardianship. Emperors also granted it as a favour.",
    source: 'Pliny, Letters 10.2',
  },
  {
    key: 'marriage-laws', cat: 'family', title: 'Augustan marriage laws', from: -18,
    terms: ['marriage laws', 'marriage law', 'augustan marriage laws', 'lex julia de maritandis ordinibus', 'lex papia poppaea', 'lex papia'],
    def: "Augustus' laws, from 18 BC, required citizens to marry and raise children: the unmarried could not inherit from outside the family, and the childless only half.",
    source: 'Gaius, Institutes 2.286',
  },
  {
    key: 'freedman', cat: 'family', title: 'Freedman',
    terms: ['freedman', 'freedmen', 'freedwoman', 'freedwomen', 'libertus', 'liberti', 'liberta', 'libertinus', 'freed slave', 'freed slaves', 'ex-slave', 'ex-slaves'],
    def: "A slave formally freed by a citizen became a citizen himself, though he could not hold office and owed his former master, now his patron, respect and services; his sons were freeborn.",
    source: 'Gaius, Institutes 1.11',
  },
  {
    key: 'manumission', cat: 'family', title: 'Manumission',
    terms: ['manumission', 'manumissions', 'manumit', 'manumitted', 'manumitting', 'cap of liberty', 'felt cap of liberty'],
    def: "Freeing a slave: by a touch of the rod before a magistrate, by enrolment in the census, or by will. The freed man shaved his head and put on the felt cap of liberty.",
    source: 'Gaius, Institutes 1.17',
  },
  {
    key: 'peculium', cat: 'family', title: 'Peculium',
    terms: ['peculium'],
    def: "Money or property a master let a slave, or a father a son, manage as his own; slaves saved from it to buy their freedom, though in law it still belonged to the master.",
    source: 'Digest 15.1.5',
  },
  {
    key: 'advocate', cat: 'law', title: 'Advocate',
    terms: ['advocate', 'advocates', 'advocacy', 'patronus causarum', 'pleader', 'pleaders'],
    def: "A speaker who pleaded another's case in court. By law and custom he took no fee, but was repaid in gratitude, votes and legacies.",
    source: 'Tacitus, Annals 11.5',
    era: [{ from: 47, def: "A speaker who pleaded another's case in court. Fees were long forbidden, but Claudius allowed up to 10,000 sesterces a case; an advocate was also repaid in gratitude and legacies.", source: 'Tacitus, Annals 11.7' }],
  },
  {
    key: 'sacrosanct', cat: 'politics', title: 'Sacrosanct',
    terms: ['sacrosanct', 'sacrosanctity'],
    def: "Inviolable under a sacred oath: the plebs swore to kill anyone who harmed a tribune, so laying hands on one was sacrilege as well as crime.",
    source: 'Livy 3.55',
  },

  // ——— Money and land ———
  {
    key: 'denarius', cat: 'money', title: 'Denarius',
    terms: ['denarius', 'denarii', 'quadrigatus', 'quadrigati', 'nummus', 'nummi'],
    def: "Rome's standard silver coin, worth ten bronze asses, later sixteen, with four sesterces to the denarius; a labourer earned about one a day. The game keeps every account in denarii.",
    source: 'Tacitus, Annals 1.17',
    era: [
      { to: -212, title: 'Quadrigatus', def: "Rome's silver coin in these years, struck like a Greek drachma, with a two-faced young god on one side and Jupiter in a four-horse chariot (quadriga) on the other. The game keeps every account in it.", source: 'Livy 22.52' },
      { from: 284, to: 293, def: "Inflation has made the denarius a tiny unit of account, the old silver coin long gone, and real wealth is reckoned in gold. The game still keeps its accounts in denarii.", source: 'Lactantius, On the Deaths of the Persecutors 7' },
      { from: 371, title: 'Nummus', def: 'The small bronze coin of the late Empire. It went by the sealed bag, and nobody counted it out. By a law of 445 a money-changer sold a gold solidus for 7,200 of them, and bought it for 7,000. The game keeps every account in solidi, and tells in nummi only what is worth less than one.', source: 'Novels of Valentinian III 16' },
      { from: 294, to: 370, title: 'Nummus', def: "The big bronze coin with a skin of silver that Diocletian's reform put in every purse. It shrank with each new emperor. The old denarius was no longer struck and lived on only as a unit for prices, and great fortunes were reckoned in gold. The game keeps every account in nummi.", source: 'Diocletian, Edict on Maximum Prices' },
    ],
  },
  {
    key: 'sesterces', cat: 'money', title: 'Sesterces', from: -211,
    terms: ['sesterce', 'sesterces', 'sestertius', 'sestertii'],
    def: "The sestertius, a quarter of a denarius, was the unit Romans used to count large sums: fortunes, dowries, estates and bribes were reckoned in thousands of sesterces.",
    source: 'Pliny, Letters 3.19',
  },
  {
    key: 'aureus', cat: 'money', title: 'Aureus', from: -46, to: 311,
    terms: ['aureus', 'aurei'],
    def: "The gold coin, worth 25 silver denarii or 100 sesterces, struck in quantity from Caesar's time; it paid the armies and stored fortunes.",
    source: 'Cassius Dio 55.12',
  },
  {
    key: 'solidus', cat: 'late', title: 'Solidus', from: 309,
    terms: ['solidus', 'solidi'],
    def: "Constantine's gold coin, struck at 72 to the Roman pound from about AD 309. Unlike the debased silver and bronze it kept its weight, so taxes, salaries and fines came to be reckoned in it.",
    source: 'Anonymous, On Matters of War 2',
  },
  {
    key: 'follis', cat: 'late', title: 'Follis (senators\' tax)', from: 320,
    terms: ['follis', 'folles'],
    def: "Constantine's yearly tax on senators, graded by their land in three bands of 8, 4 or 2 folles, a follis being a sealed purse of coin; every man of senatorial rank paid it.",
    source: 'Zosimus 2.38',
  },
  {
    key: 'aerarium', cat: 'money', title: 'Treasury (aerarium)', notAfter: ['their', 'its'],
    terms: ['treasury', 'aerarium', 'aerarium saturni', 'temple of saturn', 'fiscus', 'state treasury', 'public treasury'],
    def: "The state treasury in the temple of Saturn below the Capitol, run by the quaestors under the Senate's control; the laws and the army's standards were kept there too.",
    source: 'Plutarch, Roman Questions 42',
    era: [{ from: -27, def: "The old treasury in the temple of Saturn still exists, but the emperor's own fiscus and the soldiers' treasury handle more and more of the empire's money.", source: 'Tacitus, Annals 6.2' }],
  },
  {
    key: 'publicani', cat: 'money', title: 'Tax-farmers (publicani)',
    terms: ['publicani', 'publicanus', 'tax-farmer', 'tax-farmers', 'tax farmer', 'tax farmers', 'tax-farming', 'tax farming', 'publican', 'publicans', 'tax company', 'tax companies'],
    def: "Companies of businessmen, mostly knights, who bid at the censors' auctions for state contracts — public works, mines and above all the right to collect provincial taxes, keeping what they took beyond their bid.",
    source: 'Polybius 6.17',
  },
  {
    key: 'usury', cat: 'money', title: 'Usury',
    terms: ['usury', 'usurer', 'usurers', 'usurious', 'moneylender', 'moneylenders', 'money-lender', 'money-lenders'],
    def: "Lending at interest was legal but despised. The usual legal maximum was twelve per cent a year, one per cent a month, yet lenders in the provinces charged four times that.",
    source: 'Cicero, Letters to Atticus 5.21',
  },
  {
    key: 'tabulae-novae', cat: 'money', title: 'Cancellation of debts',
    terms: ['tabulae novae', 'new account books', 'cancellation of debts', 'debt cancellation', 'abolition of debts'],
    def: "'New account books': a law cancelling debts in whole or in part, the debtor's dream; demagogues promised it, and men of property called it theft.",
    source: 'Cicero, On Duties 2.84',
  },
  {
    key: 'iugera', cat: 'money', title: 'Iugerum',
    terms: ['iugera', 'iugerum', 'jugera', 'jugerum'],
    def: "The Roman measure of land: a iugerum, about a quarter of a hectare, was what a yoke of oxen could plough in a day; a smallholding was 7 to 10 iugera.",
    source: 'Varro, On Agriculture 1.10',
  },
  {
    key: 'ager-publicus', cat: 'money', title: 'Public land (ager publicus)',
    terms: ['public land', 'public lands', 'ager publicus', 'state land'],
    def: "Land confiscated from defeated enemies and owned by the Roman people, leased out or simply occupied by the rich, despite a legal limit of 500 iugera a man.",
    source: 'Appian, Civil Wars 1.7',
    era: [{ from: -133, def: "Land confiscated from defeated enemies and owned by the Roman people, much of it occupied by the rich; Tiberius Gracchus' law of 133 BC reclaimed holdings over 500 iugera for the poor.", source: 'Appian, Civil Wars 1.9' }],
  },
  {
    key: 'annona', cat: 'money', title: 'Grain supply (annona)',
    terms: ['annona', 'grain dole', 'grain law', 'grain laws', 'corn dole', 'grain distribution', 'grain distributions', 'free grain', 'grain ration', 'grain supply', 'corn supply', 'lex frumentaria'],
    def: "Rome's grain supply, a constant worry: when prices soared the aediles bought grain abroad and sold it cheap, and shortages brought riots.",
    source: 'Livy 31.4',
    era: [
      { from: -123, to: -28, def: "Since Gaius Gracchus' law of 123 BC citizens can buy a monthly grain ration at a fixed low price; every popular politician since has promised to make it cheaper.", source: 'Appian, Civil Wars 1.21' },
      { from: -27, def: "About 200,000 citizens of Rome receive free grain each month, five modii a head, at state expense; the emperor's care for the grain supply is a pillar of his popularity.", source: 'Augustus, Res Gestae 15' },
    ],
  },
  {
    key: 'indiction', cat: 'late', title: 'Indiction', from: 312,
    terms: ['indiction', 'indictions', 'indiction year'],
    def: "The fifteen-year tax cycle counted from 1 September 312: each year the prefects proclaimed the land tax due, and years were dated by their number in the cycle.",
    source: 'Ammianus Marcellinus 17.3',
  },
  {
    key: 'alimenta', cat: 'money', title: 'Alimenta', from: 98,
    terms: ['alimenta', 'alimentary', 'alimentary scheme', 'alimentary schemes', 'alimentary fund'],
    def: "Trajan's scheme for poor children in Italian towns: the state lent money to landowners at low interest, and the interest paid monthly allowances for boys and girls.",
    source: 'Pliny, Panegyricus 28',
  },
  {
    key: 'sea-loan', cat: 'money', title: 'Sea loan',
    terms: ['sea loan', 'sea loans', 'maritime loan', 'maritime loans', 'bottomry'],
    def: "A loan on a ship or its cargo, repaid only if the voyage ended safely; the risk was so high that interest far above the usual limit was allowed, and lenders spread their money across many ships.",
    source: 'Plutarch, Cato the Elder 21',
  },
  {
    key: 'argentarius', cat: 'money', title: 'Banker (argentarius)',
    terms: ['banker', 'bankers', 'argentarius', 'argentarii', 'money-changer', 'money-changers', 'moneychanger', 'moneychangers'],
    def: "Bankers kept stalls on the Forum where they changed coin, took deposits, made loans and ran auctions for a fee, keeping account books that courts accepted as evidence.",
    source: 'Livy 9.40',
  },
  {
    key: 'census', cat: 'money', title: 'Census',
    terms: ['census', 'census roll', 'census rolls', 'census declaration', 'census list'],
    def: "Every five years each head of household declared his family, slaves and property to the censors under oath; the result fixed his class, his taxes, his army service and the weight of his vote.",
    source: 'Livy 1.44',
    era: [
      { from: -27, to: 283, def: "Besides Rome's own count of citizens, the emperors take censuses of the provinces, counting people and property district by district so that taxes can be assessed.", source: 'Luke 2.1' },
      { from: 284, def: "Diocletian's taxes rest on regular censuses of land and people, reassessed on a fixed cycle; surveyors measure the fields clod by clod, and the poor flee them.", source: 'Lactantius, On the Deaths of the Persecutors 23' },
    ],
  },
  {
    key: 'horrea', cat: 'life', title: 'Granaries (horrea)',
    terms: ['granary', 'granaries', 'horrea'],
    def: "Great warehouses (horrea) by the Tiber wharves and at Ostia, holding the imported grain that fed Rome; their stocks were watched anxiously every winter, when ships could not sail.",
    source: 'Suetonius, Claudius 18',
  },

  // ——— Army and war ———
  {
    key: 'legion', cat: 'army', title: 'Legion',
    terms: ['legion', 'legions', 'legio', 'legionary', 'legionaries'],
    def: "Rome's army unit: about 4,200 citizen infantry with property, levied for each war and drawn up in three lines of maniples, with 300 cavalry; each consul usually commanded two.",
    source: 'Polybius 6.20',
    era: [
      { from: -107, to: -28, def: "About 5,000 heavy infantry in ten cohorts. Since Marius, volunteers without property have joined for pay and plunder, loyal to the general who will give them land.", source: 'Plutarch, Marius 9' },
      { from: -27, to: 283, def: "About 5,000 heavy infantry in ten cohorts, long-service citizen soldiers serving twenty years or more; some 25 to 33 legions hold the frontiers, each with its own number, name and eagle.", source: 'Tacitus, Annals 4.5' },
      { from: 284, def: "Legions are now smaller and more numerous, often about a thousand men; the striking power lies with the mobile field armies around the emperors.", source: 'Vegetius 2.3' },
    ],
  },
  {
    key: 'cohort', cat: 'army', title: 'Cohort',
    terms: ['cohort', 'cohorts', 'cohors', 'cohortes'],
    def: "A tenth of a legion, about 480 men in six centuries, able to manoeuvre on its own; allied and other units were organised in cohorts too.",
    source: 'Caesar, Gallic War 2.25',
  },
  {
    key: 'centurion', cat: 'army', title: 'Centurion',
    terms: ['centurion', 'centurions', 'chief centurion', 'primus pilus', 'primipilus', 'first spear'],
    def: "The professional officer of the legion, commanding a century of about eighty; promoted for courage, centurions were the army's backbone and its harshest disciplinarians. The chief centurion advised the general.",
    source: 'Polybius 6.24',
  },
  {
    key: 'maniple', cat: 'army', title: 'Maniples', to: -100,
    terms: ['maniple', 'maniples', 'manipular', 'hastati', 'principes', 'triarii', 'velites'],
    def: "The legion's battle order: light skirmishers (velites), then three lines — young hastati, prime-age principes and veteran triarii — in maniples spaced like a chessboard, so lines could pass through each other.",
    source: 'Livy 8.8',
  },
  {
    key: 'aquila', cat: 'army', title: 'Eagle standard',
    terms: ['aquila', 'aquilae', 'aquilifer', 'eagle-bearer', 'eagle standard', 'legionary eagle'],
    def: "The legion's eagle standard, silver or gilded, carried into battle by the aquilifer and kept in a shrine in camp; to lose it was the deepest disgrace.",
    source: 'Pliny the Elder, Natural History 10.16',
  },
  {
    key: 'sacramentum', cat: 'army', title: 'Military oath',
    terms: ['sacramentum', 'military oath', "soldiers' oath", "soldier's oath"],
    def: "The oath a recruit swore to obey his commander and never desert or leave the ranks; breaking it was sacrilege as well as crime.",
    source: 'Livy 22.38',
    era: [{ from: -27, def: "The oath a recruit swore to obey his commander and never desert; under the emperors it is sworn to the emperor and renewed by every unit each 1 January.", source: 'Tacitus, Histories 1.55' }],
  },
  {
    key: 'donative', cat: 'army', title: 'Donative',
    terms: ['donative', 'donatives', 'donativum'],
    def: "A cash gift to the soldiers from their commander or ruler, at an accession, a victory or an anniversary; troops came to expect it as their price.",
    source: 'Herodian 2.6',
  },
  {
    key: 'praetorians', cat: 'army', title: 'Praetorian Guard', from: -27, to: 312,
    terms: ['praetorians', 'praetorian guard', 'praetorian cohorts', 'praetorian camp', 'praetorian guards'],
    def: "The emperor's guard: cohorts of picked soldiers on higher pay and shorter service, based in Rome under their prefects. Whoever held their loyalty held the emperor's person.",
    source: 'Tacitus, Annals 4.2',
  },
  {
    key: 'praetorian-prefect', cat: 'office', title: 'Praetorian prefect', from: -2,
    terms: ['praetorian prefect', 'praetorian prefects', 'praetorian prefecture', 'praetorian prefectures', 'prefect of the guard', 'prefects of the guard', 'prefect of the praetorians'],
    def: "Commander of the Praetorian Guard, one of a pair of knights chosen by the emperor; close to his person, a prefect could become the most powerful man in Rome.",
    source: 'Cassius Dio 55.10',
    era: [{ from: 312, def: "Since Constantine disbanded the Guard, the praetorian prefects are civilian super-governors, each running the taxes, courts and governors of a vast region.", source: 'Zosimus 2.33' }],
  },
  {
    key: 'prefect', cat: 'office', title: 'Prefect',
    terms: ['prefect', 'prefects', 'prefecture', 'prefectures', 'praefectus'],
    def: "An official appointed rather than elected: to command allied troops, a cavalry wing or a fleet, or to judge in an Italian town on the praetor's behalf.",
    source: "Festus, 'praefecturae'",
    era: [{ from: -27, def: "An official appointed rather than elected. Under the emperors knights serve as prefects of cavalry wings and fleets and, at the top, of Egypt, the grain supply, the watch and the guard.", source: 'Strabo 17.1.12' }],
  },
  {
    key: 'urban-prefect', cat: 'office', title: 'Prefect of the City', from: -26,
    terms: ['prefect of the city', 'city prefect', 'urban prefect', 'praefectus urbi', 'prefecture of the city', 'prefect of rome', 'city prefecture'],
    def: "A senior senator appointed by the emperor to keep order in Rome with the urban cohorts and to judge crimes there; the post crowned a senatorial career.",
    source: 'Tacitus, Annals 6.11',
  },
  {
    key: 'procurator', cat: 'office', title: 'Procurator',
    terms: ['procurator', 'procurators', 'procuratorship', 'procuratorial'],
    def: "An agent who managed another man's property. Under the emperors, procurators were the emperor's agents, usually knights or freedmen, running his estates and revenues in the provinces and governing some small ones.",
    source: 'Tacitus, Annals 15.44',
  },
  {
    key: 'auxilia', cat: 'army', title: 'Auxiliaries',
    terms: ['auxilia', 'auxiliaries', 'auxiliary', 'auxiliary cohort', 'auxiliary cohorts'],
    def: "Troops from allied and subject peoples — archers, slingers, light infantry and cavalry — who fought beside the legions.",
    source: 'Caesar, Gallic War 2.7',
    era: [{ from: -27, def: "Regular units of non-citizens, infantry cohorts and cavalry wings, serving beside the legions for 25 years; on discharge a man receives Roman citizenship.", source: 'Tacitus, Agricola 35' }],
  },
  {
    key: 'diploma', cat: 'army', title: 'Diploma', from: -27,
    terms: ['diploma', 'diplomas', 'diplomata'],
    def: "A folded pair of bronze tablets: the discharge certificate granting citizenship and the right to marry to a veteran, or the warrant entitling an official to use the imperial post.",
    source: 'Pliny, Letters 10.45',
  },
  {
    key: 'torques', cat: 'army', title: 'Military decorations',
    terms: ['torques', 'torc', 'torcs', 'phalerae', 'military decorations', 'military decoration'],
    def: "Twisted neck-rings (torques) and embossed discs (phalerae) worn on the chest, awarded for valour along with crowns and silver spears.",
    source: 'Polybius 6.39',
  },
  {
    key: 'hiberna', cat: 'army', title: 'Winter quarters',
    terms: ['winter quarters', 'hiberna'],
    def: "Fortified camps where an army waited out the winter, when campaigning stopped; a commander was judged by how well he fed and disciplined men cooped up for months.",
    source: 'Caesar, Gallic War 5.24',
  },
  {
    key: 'decimation', cat: 'army', title: 'Decimation',
    terms: ['decimation'],
    def: "Punishment for a unit that fled or mutinied: one man in ten, chosen by lot, was beaten to death by his comrades, and the rest were fed barley instead of wheat.",
    source: 'Polybius 6.38',
  },
  {
    key: 'comitatenses', cat: 'late', title: 'Field army (comitatenses)', from: 284,
    terms: ['comitatenses', 'comitatensis', 'field army', 'field armies'],
    def: "The mobile field armies of the late empire, kept near the emperors to meet invasions; better paid and ranked above the frontier troops.",
    source: 'CTh 7.20.4',
  },
  {
    key: 'limitanei', cat: 'late', title: 'Frontier troops (limitanei)', from: 284,
    terms: ['limitanei', 'ripenses', 'frontier troops', 'border troops', 'frontier army'],
    def: "The frontier garrisons of the late empire, stationed along the borders, often with land of their own; lower in pay and prestige than the field armies.",
    source: 'CTh 7.20.4',
  },
  {
    key: 'magister-militum', cat: 'late', title: 'Master of Soldiers', from: 312,
    terms: ['magister militum', 'magistri militum', 'master of soldiers', 'masters of soldiers', 'master of the soldiers', 'master of foot', 'masters of foot', 'magister peditum'],
    def: "The top generals of the late empire: Constantine created a Master of Foot and a Master of Horse to command the field armies, taking military power away from the praetorian prefects.",
    source: 'Zosimus 2.33',
  },
  {
    key: 'deditio', cat: 'army', title: 'Deditio',
    terms: ['deditio', 'unconditional surrender', 'surrender at discretion'],
    def: "Surrender at discretion: a defeated people handed over themselves, their city, land, temples and goods 'into the faith of the Roman people', which then decided what to give back.",
    source: 'Livy 1.38',
  },

  // ——— Games, baths and stage ———
  {
    key: 'munus', cat: 'games', title: 'Munus',
    terms: ['munus', 'munera'],
    def: "A 'duty' owed to the dead: gladiator fights began as gifts at the funerals of great men, and remained a private gift (munus) rather than official games.",
    source: 'Valerius Maximus 2.4.7',
  },
  {
    key: 'gladiator', cat: 'games', title: 'Gladiator',
    terms: ['gladiator', 'gladiators', 'gladiatorial'],
    def: "Armed fighters — mostly slaves, prisoners of war and condemned men, but some free volunteers — trained in schools to fight in pairs before crowds; the giver of the games decided a beaten man's fate.",
    source: 'Seneca, Letters 7',
  },
  {
    key: 'lanista', cat: 'games', title: 'Lanista',
    terms: ['lanista', 'lanistae', 'gladiator school', 'gladiator schools', 'gladiatorial school', 'gladiatorial schools'],
    def: "The owner and trainer of a troupe of gladiators, who sold or hired them out to givers of games; a despised trade that carried legal disgrace.",
    source: 'Suetonius, Vitellius 12',
  },
  {
    key: 'retiarius', cat: 'games', title: 'Gladiator types',
    terms: ['retiarius', 'retiarii', 'net-fighter', 'net-fighters', 'net-man', 'secutor', 'secutores', 'murmillo', 'murmillones', 'myrmillo', 'thraex'],
    def: "Gladiators fought in set pairings: the net-man (retiarius), with net, trident and no helmet, against the heavily armed chaser (secutor) or the fish-crested murmillo.",
    source: 'Juvenal, Satires 8.203',
  },
  {
    key: 'editor', cat: 'games', title: 'Giver of the games',
    terms: ['editor', 'editors', 'giver of the games', 'giver of games', 'givers of games', 'editor of the games'],
    def: "The editor: the magistrate or rich man who paid for and presided over games; he decided whether a beaten gladiator lived or died, usually by reading the crowd.",
    source: 'Suetonius, Claudius 34',
  },
  {
    key: 'circus', cat: 'games', title: 'Circus',
    terms: ['circus', 'circuses', 'circus maximus'],
    def: "A long racecourse for chariot races; Rome's greatest, the Circus Maximus in the valley below the Palatine, seated some 150,000 spectators around its central barrier.",
    source: 'Dionysius of Halicarnassus 3.68',
  },
  {
    key: 'factions', cat: 'games', title: 'Circus factions', from: -77,
    terms: ['blues', 'greens', 'reds', 'whites', 'racing factions', 'circus factions'],
    def: "The four racing companies, Reds, Whites, Greens and Blues, which owned the horses, chariots and drivers; fans backed their colour with a passion that could end in riots.",
    source: 'Pliny, Letters 9.6',
    era: [{ to: 13, def: "The racing companies, the Reds and the Whites, which own the horses, chariots and drivers and hire them to the magistrates who give the games; their partisans back a colour with a passion.", source: 'Pliny the Elder, Natural History 7.186' }],
  },
  {
    key: 'venatio', cat: 'games', title: 'Beast hunt (venatio)',
    terms: ['venatio', 'venationes', 'beast hunt', 'beast hunts', 'wild beast hunt', 'wild beast hunts', 'animal hunt', 'animal hunts', 'beast fight', 'beast fights'],
    def: "A 'hunt' staged in the circus or arena: exotic beasts — lions, leopards, bears, elephants — fought each other or armed hunters, and sometimes condemned criminals.",
    source: 'Cicero, Letters to Friends 7.1',
  },
  {
    key: 'amphitheatre', cat: 'games', title: 'Amphitheatre',
    terms: ['amphitheatre', 'amphitheatres', 'amphitheater', 'amphitheaters'],
    def: "An oval arena ringed by banked seating, built for gladiators and beast hunts; Rome's early shows were held in the Forum or on temporary wooden stands.",
    source: 'Pliny the Elder, Natural History 36.117',
  },
  {
    key: 'colosseum', cat: 'games', title: 'Colosseum', from: 80,
    terms: ['colosseum', 'coliseum', 'flavian amphitheatre', 'flavian amphitheater'],
    def: "The Flavian Amphitheatre, opened by Titus in AD 80 on the site of Nero's palace lake: some 50,000 spectators seated by rank for gladiators and beast hunts.",
    source: 'Suetonius, Titus 7',
  },
  {
    key: 'theatre', cat: 'games', title: 'Theatre',
    terms: ['theatre', 'theatres', 'theater', 'theaters'],
    def: "Plays were staged on temporary wooden stages at festivals; the Senate long refused Rome a permanent theatre, thinking it bred idleness and Greek vice.",
    source: 'Livy, Periochae 48',
    era: [{ from: -55, def: "Pompey opened Rome's first stone theatre in 55 BC, with a temple of Venus at the top of its seats to answer the old objection; seats were assigned by rank.", source: 'Tertullian, On the Spectacles 10' }],
  },
  {
    key: 'mime', cat: 'games', title: 'Mime and pantomime',
    terms: ['mime', 'mimes', 'pantomime', 'pantomimes', 'pantomimus', 'mime actress', 'mime actresses'],
    def: "Coarse comic sketches played without masks, by actresses as well as actors, at festivals and dinners; the plots were adultery, trickery and slapstick.",
    source: 'Macrobius, Saturnalia 2.7',
    era: [{ from: -22, def: "Mime: coarse, unmasked comic sketches with actresses. Pantomime, the rage of Rome since 22 BC, is a masked solo dancer acting out myths to music and a chorus.", source: 'Macrobius, Saturnalia 2.7' }],
  },
  {
    key: 'baths', cat: 'life', title: 'Baths',
    terms: ['baths', 'public baths', 'thermae', 'balneae', 'bath-house', 'bath-houses', 'bathhouse', 'bathhouses', 'bath house'],
    def: "Public bath-houses, cheap enough for almost everyone: an exercise yard, then warm, hot and cold rooms. Romans went in the afternoon to wash, gossip and do business.",
    source: 'Seneca, Letters 56',
  },
  {
    key: 'strigil', cat: 'life', title: 'Strigil',
    terms: ['strigil', 'strigils'],
    def: "A curved metal scraper used at the baths to scrape off oil, sweat and dirt after exercise; slaves or attendants did it for those who could pay.",
    source: 'Suetonius, Augustus 80',
  },

  // ——— Calendar and festivals ———
  {
    key: 'kalends', cat: 'calendar', title: 'Kalends',
    terms: ['kalends', 'calends', 'kalendae'],
    def: "The first day of each Roman month, when interest fell due and accounts were settled; dates were counted backwards from the Kalends, the Nones and the Ides.",
    source: 'Macrobius, Saturnalia 1.15',
  },
  {
    key: 'nones', cat: 'calendar', title: 'Nones',
    terms: ['nones'],
    def: "The fifth day of most months, the seventh in March, May, July and October: nine days, counted inclusively, before the Ides.",
    source: 'Varro, On the Latin Language 6.28',
  },
  {
    key: 'ides', cat: 'calendar', title: 'Ides',
    terms: ['ides'],
    def: "The middle of the Roman month: the 15th of March, May, July and October, the 13th of the others. Debts, rents and loans often fell due on the Ides.",
    source: 'Ovid, Fasti 1.55',
  },
  {
    key: 'nundinae', cat: 'calendar', title: 'Market day',
    terms: ['market day', 'market days', 'market-day', 'nundinae', 'nundinal', 'nundinum'],
    def: "Every eighth day country people came to Rome to sell produce and do legal business; a bill had to be posted for three market days before it could be voted on.",
    source: 'Macrobius, Saturnalia 1.16.34',
  },
  {
    key: 'auc', cat: 'calendar', title: 'Ab urbe condita',
    terms: ['ab urbe condita', 'auc', 'a.u.c.', 'from the founding of the city', 'since the founding of the city', 'founding of the city'],
    def: "'From the founding of the City': Romans usually named a year after its consuls, but antiquarians counted years from Rome's founding, later fixed at 753 BC.",
    source: 'Censorinus, On the Birthday 21',
  },
  {
    key: 'intercalary', cat: 'calendar', title: 'Intercalary month', to: -46,
    terms: ['intercalary month', 'intercalation', 'intercalary', 'intercalate', 'intercalated', 'mercedonius'],
    def: "To keep the 355-day calendar in step with the seasons, the pontiffs could add an extra month of 22 or 23 days every other year, or, when politics suited, leave it out.",
    source: 'Censorinus, On the Birthday 20',
  },
  {
    key: 'julian-calendar', cat: 'calendar', title: 'Julian calendar', from: -45,
    terms: ['julian calendar', 'leap year', 'leap day'],
    def: "Caesar's reform, in force from 45 BC: a year of 365 days with an extra day every fourth year, ending the pontiffs' juggling with intercalary months.",
    source: 'Suetonius, Julius 40',
  },
  {
    key: 'saturnalia', cat: 'calendar', title: 'Saturnalia',
    terms: ['saturnalia', 'io saturnalia', 'saturnalian'],
    def: "The festival of Saturn from 17 December: a public banquet, gambling allowed, gifts of candles and clay figurines, felt caps for all and slaves served by their masters, to the cry of 'Io Saturnalia'.",
    source: 'Seneca, Letters 18',
  },
  {
    key: 'lupercalia', cat: 'calendar', title: 'Lupercalia',
    terms: ['lupercalia', 'luperci', 'lupercus'],
    def: "On 15 February young men called Luperci, naked but for goatskins, ran round the Palatine striking women with thongs of goat hide, which was thought to bring fertility.",
    source: 'Plutarch, Romulus 21',
  },
  {
    key: 'parentalia', cat: 'calendar', title: 'Parentalia',
    terms: ['parentalia', 'dies parentales', 'feralia'],
    def: "Nine days in February, the 13th to the 21st, for honouring dead parents: families took flowers, wine and bread to the tombs, temples were shut and no weddings were held. The Feralia closed it.",
    source: 'Ovid, Fasti 2.533',
  },
  {
    key: 'caristia', cat: 'calendar', title: 'Caristia',
    terms: ['caristia', 'cara cognatio'],
    def: "22 February, the day after the Parentalia: a family dinner for living relatives, to settle quarrels and share food with the household gods; anyone who had wronged his kin stayed away.",
    source: 'Ovid, Fasti 2.617',
  },
  {
    key: 'lemuria', cat: 'calendar', title: 'Lemuria',
    terms: ['lemuria', 'lemures'],
    def: "On three nights in May the head of the house rose at midnight and walked barefoot through the house, throwing black beans behind him to buy off the restless dead.",
    source: 'Ovid, Fasti 5.429',
  },
  {
    key: 'compitalia', cat: 'calendar', title: 'Compitalia',
    terms: ['compitalia', 'crossroads festival', 'crossroads shrine', 'crossroads shrines', 'lares compitales'],
    def: "The winter festival of the crossroads shrines: neighbours hung woollen dolls for the free and balls of wool for the slaves, and local associations held games and feasts.",
    source: 'Macrobius, Saturnalia 1.7.34',
  },
  {
    key: 'robigalia', cat: 'calendar', title: 'Robigalia',
    terms: ['robigalia'],
    def: "25 April: the priest of Quirinus sacrificed a rust-red dog and a sheep in a grove outside the city to keep rust (robigo) off the growing wheat.",
    source: 'Ovid, Fasti 4.905',
  },
  {
    key: 'floralia', cat: 'calendar', title: 'Floralia',
    terms: ['floralia', 'games of flora', 'ludi florales'],
    def: "Games for Flora, goddess of flowers, from 28 April: bawdy farces with actresses who stripped on demand, hares and goats let loose in the circus, and beans and lupins scattered to the crowd.",
    source: 'Ovid, Fasti 5.183',
  },
  {
    key: 'megalesia', cat: 'calendar', title: 'Megalesia', from: -204,
    terms: ['megalesia', 'megalensia', 'megalensian games', 'ludi megalenses'],
    def: "Games from 4 April for the Great Mother, whose sacred stone was brought from Asia Minor in 204 BC: plays, a procession of her eunuch priests, and banquets exchanged among the nobility.",
    source: 'Livy 29.14',
  },
  {
    key: 'liberalia', cat: 'calendar', title: 'Liberalia',
    terms: ['liberalia'],
    def: "17 March, the feast of Liber: old women sold honey cakes in the streets, and many boys came of age that day, putting on the toga of manhood.",
    source: 'Ovid, Fasti 3.713',
  },
  {
    key: 'ludi-romani', cat: 'calendar', title: 'Roman Games',
    terms: ['roman games', 'ludi romani', 'ludi magni'],
    def: "Rome's oldest annual games, held in September in honour of Jupiter, with chariot races, plays and a feast, run by the curule aediles.",
    source: 'Livy 1.35',
  },
  {
    key: 'ludi-plebeii', cat: 'calendar', title: 'Plebeian Games',
    terms: ['plebeian games', 'ludi plebeii'],
    def: "Games held each November in the Circus Flaminius, run by the plebeian aediles, with races, plays and a feast for Jupiter.",
    source: 'Livy 23.30',
  },
  {
    key: 'cerialia', cat: 'calendar', title: 'Cerialia',
    terms: ['cerialia', 'cerealia', 'games of ceres', 'ludi ceriales'],
    def: "Games for Ceres, goddess of grain, from 12 to 19 April, run by the plebeian aediles; foxes with burning torches tied to their tails were let loose in the Circus.",
    source: 'Ovid, Fasti 4.681',
  },
  {
    key: 'ludi-apollinares', cat: 'calendar', title: 'Games of Apollo', from: -212,
    terms: ['ludi apollinares', 'games of apollo', 'apollinarian games'],
    def: "Games for Apollo held each July, first vowed in 212 BC during the war with Hannibal, with plays and races paid for by the urban praetor.",
    source: 'Livy 25.12',
  },
  {
    key: 'parilia', cat: 'calendar', title: 'Parilia',
    terms: ['parilia', 'palilia'],
    def: "21 April, the feast of Pales and the birthday of Rome: shepherds purified their flocks with sulphur smoke and leapt through bonfires of straw.",
    source: 'Ovid, Fasti 4.721',
  },
  {
    key: 'matronalia', cat: 'calendar', title: 'Matronalia',
    terms: ['matronalia'],
    def: "1 March, the matrons' festival of Juno Lucina: husbands gave their wives presents and prayed for their health, and mistresses served their slaves a meal.",
    source: 'Macrobius, Saturnalia 1.12.7',
  },
  {
    key: 'october-horse', cat: 'calendar', title: 'October Horse',
    terms: ['october horse', 'equus october'],
    def: "On 15 October a chariot race was run on the Campus Martius, and the right-hand horse of the winning team was speared to Mars; two city districts fought for its head.",
    source: "Festus, 'October equus'",
  },
  {
    key: 'lectisternium', cat: 'religion', title: 'Lectisternium',
    terms: ['lectisternium', 'lectisternia'],
    def: "A banquet for the gods: images of deities were laid on couches in public and served meals for days, a rite to win divine favour in a crisis.",
    source: 'Livy 22.10',
  },
  {
    key: 'supplicatio', cat: 'religion', title: 'Supplication',
    terms: ['supplication', 'supplications', 'supplicatio'],
    def: "Days of public prayer at every temple, decreed by the Senate to thank the gods for a victory or to beg their help; a general's success was measured by the number of days voted.",
    source: 'Caesar, Gallic War 2.35',
  },
  {
    key: 'secular-games', cat: 'calendar', title: 'Secular Games',
    terms: ['secular games', 'ludi saeculares', 'saecular games'],
    def: "Games held once in a saeculum, the longest human lifetime of about a hundred years or more, to mark a new age: three nights of sacrifices and a hymn sung by choirs of children.",
    source: 'Zosimus 2.5',
  },

  // ——— Gods and rites ———
  {
    key: 'prodigies', cat: 'religion', title: 'Prodigies',
    terms: ['prodigies', 'prodigium', 'prodigia', 'portents'],
    def: "Unnatural events — lightning strikes, talking oxen, showers of stones, monstrous births — reported to the Senate as signs of divine anger and expiated on the advice of the pontiffs or haruspices.",
    source: 'Livy 21.62',
  },
  {
    key: 'vow', cat: 'religion', title: 'Vow',
    terms: ['vow', 'vows', 'votum', 'vota', 'vowed'],
    def: "A bargain with a god: a magistrate or general promised a temple, games or a sacrifice if the god granted his prayer, and once it was granted the vow had to be paid.",
    source: 'Livy 10.19',
    era: [{ from: -27, def: "A bargain with a god, paid once the prayer was granted. Every 3 January officials across the empire pay last year's vows for the emperor's safety and take new ones.", source: 'Pliny, Letters 10.35' }],
  },
  {
    key: 'devotio', cat: 'religion', title: 'Devotio',
    terms: ['devotio', 'devoted himself', 'self-devotion'],
    def: "A general's vow of his own life: he offered himself and the enemy army to the gods of the dead and rode to his death among the enemy, as Decius Mus did in 340 BC.",
    source: 'Livy 8.9',
  },
  {
    key: 'evocatio', cat: 'religion', title: 'Evocatio',
    terms: ['evocatio'],
    def: "A ritual summons to an enemy city's god to abandon it for Rome, with the promise of a temple there, performed before an assault, as at Veii.",
    source: 'Livy 5.21',
  },
  {
    key: 'defixio', cat: 'religion', title: 'Curse tablet',
    terms: ['curse tablet', 'curse tablets', 'defixio', 'defixiones', 'lead curse', 'lead curses'],
    def: "A thin sheet of lead scratched with a curse on a rival — at law, in love or at the races — folded, pierced with a nail and buried in a grave or dropped in a well.",
    source: 'Tacitus, Annals 2.69',
  },
  {
    key: 'magna-mater', cat: 'religion', title: 'Great Mother', from: -204,
    terms: ['magna mater', 'great mother', 'cybele'],
    def: "Cybele, the Great Mother of the gods, brought from Phrygia as a black stone in 204 BC on the advice of the Sibylline Books; her eunuch priests and wild rites kept citizens out of her priesthood.",
    source: 'Lucretius 2.600',
  },
  {
    key: 'isis', cat: 'religion', title: 'Isis', notAfter: ['the'],
    terms: ['isis', 'isiac'],
    def: "An Egyptian goddess whose mystery cult, with shaven priests in linen, processions and secret initiations, spread across the Roman world despite repeated bans in Rome.",
    source: 'Apuleius, The Golden Ass 11',
  },
  {
    key: 'mithras', cat: 'religion', title: 'Mithras', from: 70,
    terms: ['mithras', 'mithraeum', 'mithraea', 'mithraic', 'mithraism'],
    def: "A Persian-style god worshipped by men only, above all soldiers and officials, in small cave-like temples where initiates rose through seven grades and feasted below an image of Mithras killing a bull.",
    source: 'Tertullian, On the Military Crown 15',
  },
  {
    key: 'sol-invictus', cat: 'religion', title: 'Sol Invictus', from: 218,
    terms: ['sol invictus', 'unconquered sun', 'invincible sun'],
    def: "The Unconquered Sun, a god of soldiers and of emperors from the East, honoured by many as the chief of the gods.",
    source: 'Herodian 5.3',
    era: [{ from: 274, def: "The Unconquered Sun, made chief god of the empire by Aurelian, who built him a great temple in Rome in AD 274 with a college of senatorial priests.", source: 'Zosimus 1.61' }],
  },
  {
    key: 'regia', cat: 'religion', title: 'Regia',
    terms: ['regia'],
    def: "The ancient 'king's house' in the Forum, office of the pontifex maximus, where the sacred spears of Mars were kept; if they moved by themselves, it was a portent.",
    source: 'Aulus Gellius 4.6',
  },
  {
    key: 'vesta', cat: 'religion', title: 'Vesta',
    terms: ['vesta', 'temple of vesta', 'atrium vestae'],
    def: "Goddess of the hearth. Her round temple in the Forum held the eternal flame of Rome and sacred objects said to have come from Troy, guarded by the Vestals.",
    source: 'Ovid, Fasti 6.249',
  },
  {
    key: 'manes', cat: 'religion', title: 'Manes',
    terms: ['manes', 'di manes', 'spirits of the dead', 'shades of the dead'],
    def: "The spirits of the dead, honoured as gods: tombstones were dedicated 'to the Manes', and families fed them with offerings at the Parentalia.",
    source: 'Cicero, On the Laws 2.22',
  },
  {
    key: 'divus', cat: 'religion', title: 'Divus (deified)', from: -42,
    terms: ['divus', 'diva', 'divi', 'deified', 'deification', 'apotheosis'],
    def: "A dead ruler declared a god by vote of the Senate, with a temple, priests and the title Divus; Julius Caesar was the first, in 42 BC.",
    source: 'Suetonius, Julius 88',
  },
  {
    key: 'lares', cat: 'religion', title: 'Household gods',
    terms: ['lares', 'lar', 'lararium', 'household gods', 'household god', 'penates', 'household shrine'],
    def: "The Lares, guardian spirits of the house, and the Penates of the store-cupboard: their shrine stood in the atrium, and the family offered them food, wine and garlands at meals and festivals.",
    source: 'Plautus, The Pot of Gold 1',
  },
  {
    key: 'collegium', cat: 'life', title: 'Guild (collegium)',
    terms: ['collegium', 'collegia', 'guild', 'guilds', 'burial club', 'burial clubs'],
    def: "An association of men of one trade, cult or neighbourhood, with a patron, officers, dinners and a burial fund; the authorities suspected them as political clubs and often banned them.",
    source: 'Pliny, Letters 10.34',
  },

  // ——— The Church ———
  {
    key: 'bishop', cat: 'church', title: 'Bishop', from: 60,
    terms: ['bishop', 'bishops', 'episcopus', 'episcopi', 'episcopal', 'episcopate', 'bishopric', 'bishoprics'],
    def: "The overseer (episkopos) of a city's Christians, chosen by clergy and people and consecrated by neighbouring bishops; he controlled the church's funds, charity and discipline.",
    source: 'Ignatius, To the Smyrnaeans 8',
    era: [{ from: 318, def: "Under Christian emperors a bishop is a city magnate: Constantine let his court settle civil suits by consent, and freed the clergy from many public burdens.", source: 'CTh 1.27.1' }],
  },
  {
    key: 'presbyter', cat: 'church', title: 'Presbyter', from: 60,
    terms: ['presbyter', 'presbyters', 'presbyterate'],
    def: "An elder of the Christian community: presbyters advised the bishop, taught, and celebrated the eucharist in his place in the city's smaller churches.",
    source: '1 Timothy 5.17',
  },
  {
    key: 'deacon', cat: 'church', title: 'Deacon', from: 40,
    terms: ['deacon', 'deacons', 'deaconess', 'deaconesses', 'diaconate', 'archdeacon'],
    def: "The bishop's assistants, who managed the church's charity, alms and records and served at the eucharist; the senior deacon was often the bishop's right hand and his successor.",
    source: 'Acts 6.1-6',
  },
  {
    key: 'catechumen', cat: 'church', title: 'Catechumen', from: 100,
    terms: ['catechumen', 'catechumens', 'catechumenate'],
    def: "A convert under instruction, not yet baptised, who left the service before the eucharist; instruction could last years, and many put off baptism to die cleansed of sin.",
    source: 'Hippolytus, Apostolic Tradition 17',
  },
  {
    key: 'martyr', cat: 'church', title: 'Martyr', from: 40,
    terms: ['martyr', 'martyrs', 'martyrdom', 'martyrdoms', 'martyred'],
    def: "'Witness': a Christian who died rather than sacrifice or deny Christ. Martyrs' tombs became shrines, and the day of their death was kept as their birthday.",
    source: 'Martyrdom of Polycarp 18',
  },
  {
    key: 'confessor', cat: 'church', title: 'Confessor', from: 64,
    terms: ['confessor', 'confessors'],
    def: "A Christian who confessed the faith under persecution and suffered prison, torture or the mines but survived; confessors held great authority and could vouch for the lapsed.",
    source: 'Cyprian, On the Lapsed 2',
  },
  {
    key: 'lapsi', cat: 'church', title: 'The lapsed', from: 250,
    terms: ['lapsi', 'the lapsed'],
    def: "Christians who sacrificed or bought certificates during persecution. Whether and on what terms to take them back split the churches of Carthage and Rome.",
    source: 'Eusebius, Church History 6.43',
  },
  {
    key: 'chi-rho', cat: 'church', title: 'Chi-rho', from: 312,
    terms: ['chi-rho', 'chi rho', 'labarum', 'christogram'],
    def: "The monogram of Christ's name, the Greek letters chi and rho, which Constantine put on his soldiers' shields before the battle of the Milvian Bridge in 312 and on his standard, the labarum.",
    source: 'Lactantius, On the Deaths of the Persecutors 44',
  },
  {
    key: 'basilica', cat: 'life', title: 'Basilica',
    terms: ['basilica', 'basilicas', 'basilica julia', 'basilica aemilia'],
    def: "A great roofed hall on the Forum for law courts and business, with a high central nave and side aisles; advocates pleaded there before crowds.",
    source: 'Vitruvius 5.1',
    era: [{ from: 313, def: "A great roofed hall for courts and business; Constantine used the same plan for the churches he built, so 'basilica' now also means a great church.", source: 'Eusebius, Life of Constantine 3.31' }],
  },
  {
    key: 'pagan', cat: 'church', title: 'Pagan',
    terms: ['pagan', 'pagans', 'paganism', 'pagani'],
    def: "The Christians' word for followers of the old gods, from paganus, a villager or civilian, an outsider to the 'army of Christ'; the laws adopted it in the later fourth century.",
    source: 'Orosius, Histories 1 preface 9',
  },
  {
    key: 'edict-of-milan', cat: 'church', title: 'Edict of Milan', from: 313,
    terms: ['edict of milan'],
    def: "The agreement of Constantine and Licinius at Milan in 313 granting Christians, and everyone else, freedom of worship and ordering confiscated churches returned.",
    source: 'Lactantius, On the Deaths of the Persecutors 48',
  },
  {
    key: 'baptism', cat: 'church', title: 'Baptism', from: 40,
    terms: ['baptism', 'baptisms', 'baptised', 'baptized', 'baptise', 'baptize', 'baptismal'],
    def: "The rite of entry into the church: immersion in water after instruction and a profession of faith, usually at the Easter vigil; it washed away all past sins, so many put it off.",
    source: 'Tertullian, On Baptism 18',
  },
  {
    key: 'eucharist', cat: 'church', title: 'Eucharist', from: 40,
    terms: ['eucharist', 'eucharistic', "lord's supper"],
    def: "The Christian thanksgiving meal of bread and wine, celebrated each Sunday by the baptised; outsiders whispered that Christians ate human flesh.",
    source: 'Justin Martyr, First Apology 67',
  },
  {
    key: 'monk', cat: 'church', title: 'Monk', from: 270,
    terms: ['monk', 'monks', 'monastery', 'monasteries', 'monastic', 'hermit', 'hermits', 'anchorite', 'anchorites'],
    def: "Christians who withdrew from the world to live in poverty, chastity and prayer, alone as hermits in the Egyptian desert, like Antony, or in communities under a rule.",
    source: 'Athanasius, Life of Antony',
  },
  {
    key: 'synod', cat: 'church', title: 'Synod', from: 190,
    terms: ['synod', 'synods', 'church council', 'church councils', 'council of bishops', 'council of nicaea', 'nicene'],
    def: "A meeting of the bishops of a region to settle doctrine, discipline and disputed elections; its decisions bound the churches that accepted them.",
    source: 'Eusebius, Church History 5.23',
    era: [{ from: 325, def: "A meeting of bishops to settle doctrine and discipline. Constantine called the first council of the whole church to Nicaea in 325, which issued a creed and condemned Arius.", source: 'Eusebius, Life of Constantine 3.6' }],
  },
  {
    key: 'arian', cat: 'church', title: 'Arians', from: 325,
    terms: ['arian', 'arians', 'arianism'],
    def: "Followers of the Alexandrian priest Arius, who taught that the Son was created by the Father and lesser than him; condemned at Nicaea in 325, they still had bishops and emperors on their side.",
    source: 'Socrates Scholasticus, Church History 1.5',
  },

  // ——— The late empire ———
  {
    key: 'tetrarchy', cat: 'late', title: 'Tetrarchy', from: 293,
    terms: ['tetrarchy', 'tetrarchs', 'tetrarch', 'tetrarchic'],
    def: "Diocletian's 'rule of four' from 293: two senior emperors (Augusti) and two junior Caesars, each with an army and a capital, the Caesars meant to succeed in turn.",
    source: 'Lactantius, On the Deaths of the Persecutors 7',
  },
  {
    key: 'diocese', cat: 'late', title: 'Diocese', from: 297,
    terms: ['diocese', 'dioceses'],
    def: "One of the twelve groups of provinces created under Diocletian, each under a vicar who answered to a praetorian prefect.",
    source: 'Verona List',
  },
  {
    key: 'vicar', cat: 'late', title: 'Vicar', from: 297,
    terms: ['vicar', 'vicars', 'vicarius', 'vicarii'],
    def: "The governor of a diocese, standing in (vicarius) for the praetorian prefect over a dozen or so provinces; appeals from provincial governors went to him.",
    source: 'CTh 1.15',
  },
  {
    key: 'decurion', cat: 'late', title: 'Decurion',
    terms: ['decurion', 'decurions', 'curial', 'curials', 'curiales', 'town council', 'town councils', 'town councillor', 'town councillors', 'city council', 'city councils', 'city councillor', 'city councillors', 'local council', 'ordo decurionum'],
    def: "A member of a town council, a local man of property who held the town's offices and paid for its buildings, feasts and games from his own pocket: an honour and an expense.",
    source: 'Pliny, Letters 10.79',
    era: [{ from: 284, def: "Decurions are now bound to their councils by birth and answer with their own property for the town's taxes; many try to escape into the army, the church or the Senate, and the laws drag them back.", source: 'CTh 12.1' }],
  },
  {
    key: 'eunuch', cat: 'late', title: 'Eunuch',
    terms: ['eunuch', 'eunuchs'],
    def: "Castrated men. The Galli, priests of the Great Mother, castrated themselves in her service; other eunuchs were slaves bought from beyond the frontier, and under the later emperors they ran the imperial bedchamber.",
    source: 'Ammianus Marcellinus 18.4',
  },
  {
    key: 'coloni', cat: 'late', title: 'Coloni (tenant farmers)',
    terms: ['coloni', 'colonus', 'colonate', 'tied tenants', 'tenant farmers', 'tenant farmer'],
    def: "Tenant farmers who leased plots on great estates for a rent in cash, a share of the crop or labour.",
    source: 'Pliny, Letters 9.37',
    era: [{ from: 332, def: "Tenant farmers on the great estates; since a law of 332, coloni who run away are brought back in chains, bound with their children to the land they work.", source: 'CTh 5.17.1' }],
  },
  {
    key: 'imperial-post', cat: 'late', title: 'Imperial post', from: -27,
    terms: ['imperial post', 'cursus publicus', 'public post', 'state post', 'post-horses', 'posting station', 'posting stations'],
    def: "The state relay service set up by Augustus: inns and changes of horses along the main roads for officials carrying a warrant; local communities bore the crushing cost.",
    source: 'Suetonius, Augustus 49',
  },
  {
    key: 'agentes-in-rebus', cat: 'late', title: 'Agentes in rebus', from: 319,
    terms: ['agentes in rebus', 'agens in rebus', 'curiosi'],
    def: "The emperor's couriers and inspectors, who carried dispatches, checked the use of the imperial post and reported on officials; they were feared as spies.",
    source: 'CTh 6.27',
  },
  {
    key: 'clarissimus', cat: 'late', title: 'Clarissimus', from: 100,
    terms: ['clarissimus', 'clarissimi', 'clarissima', 'vir clarissimus', 'perfectissimus', 'egregius'],
    def: "'Most distinguished': the formal title of senators and their families; knights ranked below as 'most perfect' (perfectissimus) or 'outstanding' (egregius).",
    source: 'Digest 1.9.8',
  },
  {
    key: 'amicus-caesaris', cat: 'office', title: 'Friend of Caesar', from: -27,
    terms: ['friend of caesar', 'friends of caesar', 'amicus caesaris', 'amici caesaris', 'friend of the emperor', 'friends of the emperor', 'amici principis'],
    def: "An informal but real rank: men admitted to the emperor's morning reception and his council. Losing the emperor's friendship was the first step to ruin.",
    source: 'Gospel of John 19.12',
  },

  // ——— Family, household and daily life ———
  {
    key: 'atrium', cat: 'life', title: 'Atrium',
    terms: ['atrium', 'atria'],
    def: "The great hall of a Roman house, open to the sky above a rain pool; here the master received callers, the ancestor masks were kept and the household shrine stood.",
    source: 'Vitruvius 6.3',
  },
  {
    key: 'tablinum', cat: 'life', title: 'Tablinum',
    terms: ['tablinum'],
    def: "The room at the far end of the atrium, open to it, where the master sat to receive clients and kept the family's records and accounts.",
    source: 'Pliny the Elder, Natural History 35.7',
  },
  {
    key: 'domus', cat: 'life', title: 'Domus',
    terms: ['domus', 'town house', 'town houses', 'townhouse'],
    def: "The town house of a well-off family, built round an atrium and often a colonnaded garden; for a politician, a house on a busy street was a public stage.",
    source: 'Cicero, On Duties 1.138',
  },
  {
    key: 'insula', cat: 'life', title: 'Insula (tenement)',
    terms: ['insula', 'insulae', 'tenement', 'tenements', 'apartment block', 'apartment blocks', 'block of flats'],
    def: "A block of rented flats several storeys high, with shops at street level and the poorest tenants in the attics; cheaply built, they often collapsed or burned.",
    source: 'Juvenal, Satires 3.193',
  },
  {
    key: 'domus-publica', cat: 'religion', title: 'Domus Publica',
    terms: ['domus publica'],
    def: "The official residence of the Pontifex Maximus on the Sacred Way, beside the House of the Vestals and the Regia: a house owned by the state, in which the chief priest of Rome was expected to live.",
    source: 'Suetonius, Julius 46',
  },
  {
    key: 'villa-publica', cat: 'politics', title: 'Villa Publica',
    terms: ['villa publica'],
    def: "A walled public hall and park on the Campus Martius, where the censors took the census, recruits gathered for the levy, and candidates waited while the votes were counted.",
    source: 'Varro, On Agriculture 3.2',
  },
  {
    key: 'villa', cat: 'life', title: 'Villa',
    terms: ['villa', 'villas', 'country estate', 'country estates'],
    def: "A country estate with its house: a working farm run by a bailiff and slaves, often with a comfortable residence where the owner spent his summers and his leisure.",
    source: 'Cato, On Agriculture 1',
  },
  {
    key: 'latifundia', cat: 'money', title: 'Latifundia',
    terms: ['latifundia', 'latifundium', 'great estates', 'great estate'],
    def: "Vast estates worked by slave gangs or tenants, built up by the rich from public land and bought-out smallholdings; Pliny thought they had ruined Italy.",
    source: 'Pliny the Elder, Natural History 18.35',
  },
  {
    key: 'vilicus', cat: 'life', title: 'Bailiff (vilicus)',
    terms: ['vilicus', 'vilica', 'bailiff', 'bailiffs'],
    def: "The manager of a farm, usually a trusted slave, who ran the estate for an absent owner, kept the accounts and drove the work gangs; his partner, the vilica, ran the household.",
    source: 'Cato, On Agriculture 5',
  },
  {
    key: 'dies-lustricus', cat: 'family', title: 'Naming day',
    terms: ['naming day', 'naming-day', 'dies lustricus', 'day of purification'],
    def: "The ninth day after a boy's birth, the eighth for a girl: the child was purified, given a name and hung with a bulla against the evil eye.",
    source: 'Macrobius, Saturnalia 1.16.36',
  },
  {
    key: 'bulla', cat: 'family', title: 'Bulla',
    terms: ['bulla', 'bullae', 'lunula', 'lunulae'],
    def: "A locket amulet worn by freeborn boys, of gold for the rich and leather for the poor, laid aside at manhood; girls wore a crescent-shaped lunula until marriage.",
    source: 'Plutarch, Roman Questions 101',
  },
  {
    key: 'paedagogus', cat: 'family', title: 'Paedagogus',
    terms: ['paedagogus', 'paedagogi', 'pedagogue', 'pedagogues'],
    def: "The slave, usually a Greek, who walked a boy to school and back, carried his books, taught him manners and Greek, and kept him out of trouble.",
    source: 'Quintilian 1.1.8',
  },
  {
    key: 'ludus-litterarius', cat: 'family', title: 'Elementary school',
    terms: ['ludus litterarius', 'primary school', 'elementary school', 'litterator', 'litteratores'],
    def: "The ludus litterarius, from about seven: children learned reading, writing and arithmetic from a poorly paid master, often in a shop front or colonnade, with the cane always at hand.",
    source: 'Horace, Satires 1.6.72',
  },
  {
    key: 'grammaticus', cat: 'family', title: 'Grammaticus',
    terms: ['grammaticus', 'grammatici', 'grammarian', 'grammarians'],
    def: "The second stage of schooling, from about eleven: a teacher of language and literature who drilled boys in the Greek and Latin poets through close reading and recitation.",
    source: 'Quintilian 1.4',
  },
  {
    key: 'rhetor', cat: 'family', title: 'Rhetor',
    terms: ['rhetor', 'rhetors', 'rhetores', 'school of rhetoric', 'rhetoric school', 'declamation', 'declamations'],
    def: "The teacher of public speaking, the last stage of education from about fifteen: pupils declaimed on invented law cases and historical dilemmas to train for the courts and the Senate.",
    source: 'Seneca the Elder, Controversiae 1 preface',
  },
  {
    key: 'tirocinium', cat: 'family', title: 'Tirocinium fori',
    terms: ['tirocinium fori', 'tirocinium', 'apprenticeship in the forum'],
    def: "A young man's apprenticeship in public life after taking the toga of manhood: attached to an elder statesman, he followed him to the Forum, the courts and the Senate to learn by watching.",
    source: 'Cicero, On Friendship 1',
  },
  {
    key: 'matron', cat: 'family', title: 'Matron',
    terms: ['matron', 'matrons', 'matrona', 'matronae'],
    def: "A married Roman woman of good standing, entitled to wear the stola; matrons had their own cults and could act together in public, petitioning magistrates or raising money for the state.",
    source: 'Livy 34.1',
  },
  {
    key: 'stola', cat: 'family', title: 'Stola',
    terms: ['stola', 'stolae'],
    def: "The long sleeveless dress worn over the tunic by married women of good standing, the mark of a matron; a woman convicted of adultery lost the right to wear it.",
    source: 'Ovid, Art of Love 1.31',
  },
  {
    key: 'litter', cat: 'life', title: 'Litter',
    terms: ['litter', 'litters', 'lectica', 'sedan chair', 'sedan chairs', 'litter-bearers', 'litter bearers'],
    def: "A curtained couch carried on poles by four to eight slave bearers; riding through Rome in one was a mark of wealth, rank or ill health.",
    source: 'Suetonius, Julius 43',
  },
  {
    key: 'triclinium', cat: 'life', title: 'Triclinium',
    terms: ['triclinium', 'triclinia', 'dining couch', 'dining couches', 'dining room', 'dining-room'],
    def: "The dining room, with three couches set round a low table, each for three diners reclining on the left elbow; the places of honour were fixed by rank.",
    source: 'Horace, Satires 2.8',
  },
  {
    key: 'amphora', cat: 'life', title: 'Amphora',
    terms: ['amphora', 'amphorae', 'amphoras'],
    def: "The tall two-handled clay jar in which wine, oil and fish sauce travelled by sea, its pointed foot wedged in sand or racks; the standard amphora held about 26 litres.",
    source: "Festus, 'quadrantal'",
  },
  {
    key: 'garum', cat: 'life', title: 'Garum',
    terms: ['garum', 'fish sauce', 'liquamen'],
    def: "Fermented fish sauce, salted and left in the sun for months, used to season almost everything; the best, from Spain, sold at luxury prices.",
    source: 'Pliny the Elder, Natural History 31.93',
  },
  {
    key: 'purple-stripe', cat: 'life', title: 'Purple stripe',
    terms: ['broad stripe', 'latus clavus', 'narrow stripe', 'angustus clavus', 'purple stripe', 'broad purple stripe'],
    def: "Senators wore a tunic with a broad purple stripe running down from each shoulder, knights a narrow one, so that rank could be read at a glance.",
    source: 'Suetonius, Augustus 38',
  },
  {
    key: 'forum', cat: 'life', title: 'Forum',
    terms: ['forum', 'roman forum', 'forum romanum'],
    def: "The Forum Romanum, the valley between the Palatine and the Capitol: Rome's public square, with the Senate house, the Rostra, temples, shops and bankers' stalls, and the stage of public life.",
    source: 'Plautus, Curculio 467',
  },
  {
    key: 'campus-martius', cat: 'life', title: 'Campus Martius',
    terms: ['campus martius', 'campus', 'field of mars'],
    def: "The 'Field of Mars', the flat land in the Tiber bend outside the old walls, where the centuries assembled to vote, armies mustered and young men exercised.",
    source: 'Strabo 5.3.8',
  },
  {
    key: 'capitol', cat: 'life', title: 'Capitol',
    terms: ['capitol', 'capitoline', 'capitoline hill', 'capitolium'],
    def: "The smallest and holiest of Rome's hills, crowned by the temple of Jupiter Best and Greatest, where consuls made their vows and triumphs ended; the citadel stood on its other summit.",
    source: 'Livy 1.55',
  },
  {
    key: 'palatine', cat: 'life', title: 'Palatine',
    terms: ['palatine', 'palatine hill', 'palatium'],
    def: "The hill above the Forum where Rome was founded, and the most fashionable address for senators, close to the business of the Forum.",
    source: 'Velleius Paterculus 2.14',
    era: [{ from: -27, def: "The hill above the Forum where the emperors live; their palace has spread over it, so that 'palatium' has come to mean a palace.", source: 'Cassius Dio 53.16' }],
  },
  {
    key: 'subura', cat: 'life', title: 'Subura',
    terms: ['subura', 'suburra'],
    def: "A crowded, noisy valley quarter between the Esquiline and the Viminal: tenements, workshops, taverns and brothels.",
    source: 'Martial, Epigrams 12.18',
  },
  {
    key: 'argiletum', cat: 'life', title: 'Argiletum',
    terms: ['argiletum'],
    def: "The street running from the Forum towards the Subura, lined with booksellers' and cobblers' shops.",
    source: 'Martial, Epigrams 1.3',
  },
  {
    key: 'via-appia', cat: 'life', title: 'Appian Way',
    terms: ['appian way', 'via appia'],
    def: "The 'queen of roads', built in 312 BC by the censor Appius Claudius from Rome to Capua and later extended to Brundisium; tombs of great families lined it outside the city.",
    source: 'Livy 9.29',
  },
  {
    key: 'milestone', cat: 'life', title: 'Milestone',
    terms: ['milestone', 'milestones', 'golden milestone'],
    def: "Stone columns set every Roman mile (1,000 paces, about 1.48 km) along the main roads, carved with the distance and the name of the man who built or repaired the road.",
    source: 'Plutarch, Gaius Gracchus 7',
  },
  {
    key: 'curator-viae', cat: 'office', title: 'Curator of a road', from: -20,
    terms: ['curator viae', 'curator viarum', 'curatores viarum', 'curator of a great road', 'curator of the roads', 'curator of roads', 'curators of roads', 'road curator'],
    def: "A senator appointed to look after one of Italy's great roads, its repairs and its contracts; Augustus created the posts in 20 BC.",
    source: 'Suetonius, Augustus 37',
  },
  {
    key: 'aqueduct', cat: 'life', title: 'Aqueduct',
    terms: ['aqueduct', 'aqueducts'],
    def: "Channels carrying spring water to Rome by gravity, mostly underground and on arches only near the city; the water ran day and night into public fountains, baths and the houses of those with a grant.",
    source: 'Frontinus, On the Aqueducts 4',
  },
  {
    key: 'vigiles', cat: 'life', title: 'Vigiles (the watch)', from: 6,
    terms: ['vigiles', 'prefect of the watch', 'cohorts of the watch', 'city watch', 'fire brigade'],
    def: "Rome's fire brigade and night police: seven cohorts of freedmen created by Augustus in AD 6, each covering two of the city's fourteen regions.",
    source: 'Suetonius, Augustus 30',
  },
];

// ——— Lookup ———

const inRange = (y: number, from?: number, to?: number): boolean => (from === undefined || y >= from) && (to === undefined || y <= to);

/** The entry as it reads in `year`, or null when the word does not belong to that year. */
export function resolveLex(e: LexEntry, year: number): LexItem | null {
  if (!inRange(year, e.from, e.to)) return null;
  const era = e.era?.find((x) => inRange(year, x.from, x.to));
  return { key: e.key, cat: e.cat, title: era?.title ?? e.title, def: era?.def ?? e.def, source: era?.source ?? e.source, terms: e.terms };
}

/** The text shown on hover: "Title — definition (source)". */
export function lexTip(item: LexItem): string {
  return `${item.title} — ${item.def} (${item.source})`;
}

/** The hover text for one entry as it reads in `year`, or '' when it does not belong to that year: for labels outside running text. */
export function lexTipFor(key: string, year: number): string {
  const e = LEXICON.find((x) => x.key === key);
  const it = e ? resolveLex(e, year) : null;
  return it ? lexTip(it) : '';
}

/** Every entry that belongs to `year`, with the definition for that year, in alphabetical order of title. */
export function lexiconFor(year: number): LexItem[] {
  const out: LexItem[] = [];
  for (const e of LEXICON) {
    const it = resolveLex(e, year);
    if (it) out.push(it);
  }
  return out.sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }));
}

/** Entries whose title, spellings or definition contain every word of `query`, optionally in one subject. */
export function searchLexicon(items: LexItem[], query: string, cat?: LexCat): LexItem[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return items.filter((it) => {
    if (cat && it.cat !== cat) return false;
    if (!words.length) return true;
    const hay = fold(`${it.title} ${it.terms.join(' ')} ${it.def}`);
    return words.every((w) => hay.includes(w));
  });
}

const fold = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// ——— Marking terms in text ———

/** Capitalised words that may stand before a term without making it part of a name ("the Roman Senate", "In Sicily tax-farmers"). */
const NOT_NAMES = new Set(('the a an and or but nor of in on at to for from by with as into upon under over before after against between among within ' +
  'through during about above beyond near not no is are was were be been has have had will would shall should can could may might must ' +
  'this that these those his her its their your my our whose which what who every each all any some both either neither one two three four ' +
  'five six seven eight nine ten twelve first second third last next new old great greater lesser chief high late former future young elder ' +
  'senior junior sole own other another same such more most many few roman romans latin latins christian christians imperial italian sacred holy ' +
  'public urban plebeian patrician military civil state city rome italy sicily sardinia spain gaul africa asia greece macedonia egypt syria ' +
  'judaea britain germany carthage capua ostia antioch alexandria athens milan trier constantinople nicomedia ravenna january february march ' +
  'april may june july august september october november december dear o oh yes ah alas tomorrow today tonight yesterday then now so thus ' +
  'here there when while once if though although because since until unless where why how').split(' '));

/**
 * A capitalised term right after a name is a title in that name ("C. Fulvius Nobilior Pontifex Maximus", "Cato
 * Censor"): leave it. The capitalised words before it count as a name unless they open the sentence or a title-case
 * heading ("The Morning Salutatio"), or are a possessive ("Caesar's Legions").
 */
function afterName(text: string, i: number): boolean {
  if (!/\p{Lu}/u.test(text[i])) return false;
  const run: { word: string; start: number }[] = [];
  let pos = i;
  while (run.length < 6) {
    let j = pos;
    while (j > 0 && (text[j - 1] === ' ' || text[j - 1] === '\u00a0')) j--;
    if (j === pos) break;
    let k = j;
    while (k > 0 && /[\p{L}\p{M}'’-]/u.test(text[k - 1])) k--;
    while (k < j && /['’-]/.test(text[k])) k++;
    const word = text.slice(k, j);
    if (!word || !/^\p{Lu}/u.test(word)) break;
    run.unshift({ word, start: k });
    pos = k;
  }
  if (!run.length) return false;
  const last = run[run.length - 1].word;
  if (/['’]s?$/u.test(last)) return false;
  if (last.length > 1 && last === last.toUpperCase()) return false;
  if (NOT_NAMES.has(last.toLowerCase()) || NOT_NAMES.has(run[0].word.toLowerCase())) return false;
  if (run.length > 1) return true;
  let q = run[0].start;
  while (q > 0 && /\s/.test(text[q - 1])) {
    if (text[q - 1] === '\n') return false;
    q--;
  }
  return q > 0 && !/[.!?:;"“”‘’'(\[—–…]/.test(text[q - 1]);
}

function wordBefore(text: string, i: number): string {
  let j = i;
  while (j > 0 && /\s/.test(text[j - 1])) j--;
  let k = j;
  while (k > 0 && /[\p{L}\p{M}]/u.test(text[k - 1])) k--;
  return text.slice(k, j).toLowerCase();
}

const norm = (s: string): string => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[‐‑]/g, '-').replace(/[ \t\u00a0]+/g, ' ');

/** Phrases that hold a lexicon word in another sense: matched whole and left plain ("Choose a Patron" means a patron god, "Aquila" here is a puppy). */
const NOT_TERMS = ['choose a patron', 'patron of your house', 'come out a new man', 'there is a new man', 'there are two of the new men', 'new men every spring', 'exiled chief', 'calling her aquila', 'aquila sleeps', 'guardian of the grain supply'];

interface TrieNode { end: boolean; kids: Map<string, TrieNode> }

/** One pattern for all terms, built as a trie so that the longest spelling at each position wins. */
function trieSource(terms: string[]): string {
  const root: TrieNode = { end: false, kids: new Map() };
  for (const t of terms) {
    let n = root;
    for (const ch of t) {
      let kid = n.kids.get(ch);
      if (!kid) n.kids.set(ch, (kid = { end: false, kids: new Map() }));
      n = kid;
    }
    n.end = true;
  }
  const piece = (ch: string): string => (ch === ' ' ? '[ \\u00a0]+' : ch === "'" ? "['’]" : ch === '-' ? '[-‐‑]' : ch.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'));
  const emit = (n: TrieNode): string => {
    const alts = [...n.kids].map(([ch, kid]) => piece(ch) + emit(kid));
    if (!alts.length) return '';
    if (n.end) return `(?:${alts.join('|')})?`;
    return alts.length === 1 ? alts[0] : `(?:${alts.join('|')})`;
  };
  return emit(root);
}

interface Compiled {
  re: RegExp;
  byTerm: Map<string, { key: string; tip: string; notAfter?: Set<string> }>;
}

let breaks: number[] | null = null;
const compiled = new Map<number, Compiled>();

/** Years at which some entry or definition starts or stops: between two of them the lexicon is the same. */
function bucketOf(year: number): number {
  if (!breaks) {
    const set = new Set<number>();
    const add = (from?: number, to?: number) => {
      if (from !== undefined) set.add(from);
      if (to !== undefined) set.add(to + 1);
    };
    for (const e of LEXICON) {
      add(e.from, e.to);
      for (const x of e.era ?? []) add(x.from, x.to);
    }
    breaks = [...set].sort((a, b) => a - b);
  }
  let lo = 0;
  let hi = breaks.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (breaks[mid] <= year) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function compile(year: number): Compiled {
  const b = bucketOf(year);
  const hit = compiled.get(b);
  if (hit) return hit;
  const byTerm: Compiled['byTerm'] = new Map();
  for (const e of LEXICON) {
    const it = resolveLex(e, year);
    if (!it) continue;
    const info = { key: it.key, tip: lexTip(it), notAfter: e.notAfter ? new Set(e.notAfter) : undefined };
    for (const t of e.terms) byTerm.set(norm(t), info);
  }
  const src = trieSource([...byTerm.keys(), ...NOT_TERMS]);
  const c: Compiled = { re: new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${src})(?![\\p{L}\\p{M}\\p{N}])`, 'giu'), byTerm };
  compiled.set(b, c);
  return c;
}

/**
 * Split `text` into plain runs and lexicon terms. Only the first use of each entry is marked (pass the same `seen` set
 * to several calls to share that across paragraphs or log lines); whole words only, never inside a longer word or a
 * name, the longest spelling winning. The segments always join back into `text`.
 */
export function markTerms(text: string, year: number, seen?: Set<string>): LexSegment[] {
  const c = compile(year);
  const used = seen ?? new Set<string>();
  const out: LexSegment[] = [];
  let last = 0;
  const re = c.re;
  re.lastIndex = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const word = m[0];
    const info = c.byTerm.get(norm(word));
    if (!info || used.has(info.key)) continue;
    if (info.notAfter?.has(wordBefore(text, m.index))) continue;
    if (afterName(text, m.index)) continue;
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: word, key: info.key, tip: info.tip });
    used.add(info.key);
    last = m.index + word.length;
  }
  if (!out.length) return [{ text }];
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
