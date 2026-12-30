// The bishops of Rome (R860), in the order of the Church's own list: Irenaeus, Against Heresies 3.3.3, as far as Eleutherius,
// then the Liberian Catalogue in the Chronographer of AD 354, and the Liber Pontificalis. The years before 235 are the
// traditional ones (Peter's from the second year of Claudius: Jerome, On Illustrious Men 1) and nobody can prove them to
// the year; from Pontian on there are days. Where the see stood empty (after
// Fabian, after Sixtus II, after Marcellinus) the list has a gap, and the game says that there is no bishop.
export interface Papa {
  id: string; name: string;
  /** [year, month 0-11] he began, and he ended */
  from: [number, number]; to: [number, number];
  /** one line on the man, for the page of the gods */
  who: string;
  /** …and what else is said of him, from the year it was true */
  later?: [year: number, line: string];
  /** how he ended, where that is known: "Fabian, bishop of Rome, <end>." */
  end?: string;
}
const P = (id: string, name: string, from: [number, number], to: [number, number], who: string, end?: string, later?: [number, string]): Papa => ({ id, name, from, to, who, end, later });

export const PAPAE: Papa[] = [
  P('peter', 'Peter', [42, 0], [64, 9], 'A fisherman from Galilee, whom Christ called the rock. He speaks Greek with an accent, and Mark puts it into Latin.', 'has been crucified on the Vatican, in the emperor\'s circus. They say that he asked to be hung head downward'),
  P('linus', 'Linus', [64, 10], [76, 8], 'He is the Linus who sends greetings at the end of Paul\'s letter to Timothy. Peter and Paul left the church of the city in his hands.'),
  P('anacletus', 'Anacletus', [76, 9], [88, 3], 'He has put up a small marker over Peter\'s grave, among the tombs on the Vatican.'),
  P('clement', 'Clement', [88, 4], [97, 10], 'He knew the apostles, and still has their voices in his ears.', undefined, [96, 'When the church of Corinth threw out its elders he wrote it a long and patient letter.']),
  P('evaristus', 'Evaristus', [97, 11], [105, 9], 'A Greek from Bethlehem, it is said, whose father was a Jew.'),
  P('alexander', 'Alexander', [105, 10], [115, 4], 'A Roman, and young for it.'),
  P('sixtus', 'Sixtus', [115, 5], [125, 3], 'The sixth after Peter, as his name says, and he has heard the joke.'),
  P('telesphorus', 'Telesphorus', [125, 4], [136, 0], 'A Greek, and once a hermit.', 'has died for the faith, and gloriously, the brethren say'),
  P('hyginus', 'Hyginus', [136, 1], [140, 0], 'An Athenian who taught philosophy. The teachers of strange doctrines have begun to come to Rome in his time.'),
  P('pius', 'Pius', [140, 1], [154, 11], 'His brother Hermas was a slave, and has visions, and has written them down.'),
  P('anicetus', 'Anicetus', [155, 0], [166, 3], 'A Syrian. He and old Polycarp could not agree on the date of Easter, and shared the bread all the same.'),
  P('soter', 'Soter', [166, 4], [174, 11], 'He sends money to every church that has men in the mines.'),
  P('eleutherius', 'Eleutherius', [175, 0], [189, 4], 'He was Anicetus\' deacon.', undefined, [177, 'The martyrs of Lyons wrote to him from prison.']),
  P('victor', 'Victor', [189, 5], [199, 0], 'An African, and the first to write to the churches in Latin. Marcia, the emperor Commodus\' mistress, asked him for a list of the men in the mines of Sardinia, and got them out.'),
  P('zephyrinus', 'Zephyrinus', [199, 1], [217, 7], 'A plain man with no books, who leaves the money and the graveyard to his deacon Callixtus.'),
  P('callixtus', 'Callixtus', [217, 8], [222, 9], 'He was a slave, and a banker, and a convict in Sardinia. He takes sinners back after penance, and strict men cannot forgive him for it.', 'has been killed by a mob across the Tiber, and thrown down a well'),
  P('urban', 'Urban', [222, 10], [230, 4], 'A Roman, and his years have been quiet ones.'),
  P('pontian', 'Pontian', [230, 5], [235, 8], 'He writes a good letter.', 'has been sent to the mines of Sardinia with his rival Hippolytus. He laid down his office on the twenty-eighth of September, so that the church might have a bishop, and in the mines the two men made peace'),
  P('anterus', 'Anterus', [235, 10], [236, 0], 'A Greek. He is having the acts of the martyrs collected from the court clerks.', 'is dead, after forty days'),
  P('fabian', 'Fabian', [236, 0], [250, 0], 'He was a farmer who had come in from the country to watch the election. A dove settled on his head, and the people shouted.', 'has died in prison on the twentieth of January, the first man in the city to refuse the sacrifice'),
  P('cornelius', 'Cornelius', [251, 2], [253, 5], 'He takes the fallen back after penance. The priest Novatian would not, and calls himself bishop too.', 'has died in exile at Centumcellae'),
  P('lucius', 'Lucius', [253, 5], [254, 2], 'He was exiled before he had sat down.', undefined, [253, 'He has come home to a street full of lamps.']),
  P('stephen', 'Stephen', [254, 4], [257, 7], 'He says that a man baptised by heretics is baptised, and has quarrelled with Cyprian of Carthage about it.'),
  P('sixtus2', 'Sixtus the Second', [257, 7], [258, 7], 'A good man and a peaceable one, Cyprian\'s deacon wrote.', 'was taken in the cemetery of Callixtus on the sixth of August, sitting in his chair among his people, and beheaded where he sat, with four deacons'),
  P('dionysius', 'Dionysius', [260, 6], [268, 11], 'He has the churches and the graveyards back from the emperor Gallienus, and is putting them in order. He has sent money to Cappadocia to buy back captives from the Goths.'),
  P('felix', 'Felix', [269, 0], [274, 11], 'He has written to Alexandria about who Christ is, and they keep the letter.', undefined, [272, 'The emperor Aurelian himself has ruled that the church house at Antioch goes to whoever is in letters with the bishop of Rome.']),
  P('eutychian', 'Eutychian', [275, 0], [283, 11], 'From Luna, where the marble comes from. He blesses beans and grapes at the altar.'),
  P('caius', 'Caius', [283, 11], [296, 3], 'From Dalmatia, and he keeps out of the way.', undefined, [285, 'He is a kinsman of the emperor Diocletian, people say, and it has never done him any good or harm.']),
  P('marcellinus', 'Marcellinus', [296, 5], [304, 9], 'When he was chosen the churches stood open on the street, and there were more than forty.', 'is dead in the persecution. Some say that he burned the incense and wept for it, and others that he never did; and there is nobody to put in his place'),
  P('marcellus', 'Marcellus', [308, 4], [309, 0], 'He wants penance from those who fell, and has had riots for it.', 'has died in the exile to which Maxentius sent him, to have quiet in the streets'),
  P('eusebius', 'Eusebius', [309, 3], [309, 7], 'A Greek, and a physician\'s son. The quarrel about the fallen goes on.', 'has died in exile in Sicily'),
  P('miltiades', 'Miltiades', [311, 6], [314, 0], 'An African, with grey in his beard. He was a priest all through the persecution.', undefined, [313, 'He holds his councils now in a palace, which the emperor\'s wife lent him.']),
  P('sylvester', 'Sylvester', [314, 0], [335, 11], 'Constantine has given him the Lateran, and is building there, with silver in the roof.', undefined, [326, 'He was too old to go to Nicaea, and sent two priests. The emperor is building over Peter\'s grave.']),
  P('mark', 'Mark', [336, 0], [336, 9], 'A Roman, and a short reign.'),
  P('julius', 'Julius', [337, 1], [352, 3], 'A Roman, who counts his churches and builds two more.', undefined, [340, 'He took in Athanasius of Alexandria, and told the bishops of the East that such a thing is not to be judged behind Rome\'s back.']),
  P('liberius', 'Liberius', [352, 4], [366, 8], 'A Roman, and he has been made bishop of a church with emperors in it.', undefined, [358, 'The emperor Constantius sent him into exile for Athanasius\' sake, and the ladies of Rome got him home again.']),
  P('damasus', 'Damasus', [366, 9], [384, 11], 'There was blood on the floor of a basilica on the day he was made bishop. He writes verses for the martyrs\' tombs.', undefined, [382, 'He has set the priest Jerome to put the Gospels into good Latin.']),
  P('siricius', 'Siricius', [384, 11], [399, 10], 'His letters to other churches are written like laws.'),
  P('anastasius', 'Anastasius', [399, 10], [401, 11], 'A man of very rich poverty, says Jerome, whom Rome did not deserve to have for long.'),
  P('innocent', 'Innocent', [401, 11], [417, 2], 'Great questions are to come to Rome, he writes, and they do.', undefined, [410, 'He was at Ravenna pleading with the emperor when the Goths came in.']),
  P('zosimus', 'Zosimus', [417, 2], [418, 11], 'A Greek with a temper. He has quarrelled with Africa and with Gaul.'),
  P('boniface', 'Boniface', [418, 11], [422, 8], 'An old priest whom the other priests chose, against the deacons and their Eulalius.'),
  P('celestine', 'Celestine', [422, 8], [432, 6], 'He writes to the bishops of Gaul that they are to be known by what they teach, and not by what they wear.', undefined, [431, 'He has sent Germanus to Britain and Palladius to the Irish, and his legates to Ephesus.']),
  P('sixtus3', 'Sixtus the Third', [432, 6], [440, 7], 'He is building the great church of Mary on the Esquiline, with gold in the arch.'),
  P('leo', 'Leo', [440, 8], [461, 10], 'A Tuscan, and he was in Gaul making peace between two generals when he was elected.', undefined, [451, 'Peter has spoken through Leo, the bishops at Chalcedon shouted.']),
  P('hilarius', 'Hilarius', [461, 10], [468, 1], 'He was Leo\'s legate at Ephesus, where the monks came in with clubs, and he got home by roads that nobody uses.'),
  P('simplicius', 'Simplicius', [468, 2], [483, 2], 'From Tibur.', undefined, [476, 'He has seen the last emperor of the West go, and has gone on mending roofs.']),
];
