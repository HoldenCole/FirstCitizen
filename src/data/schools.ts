// The education ladder (engine/education.ts): letters, then grammar, then rhetoric, and after them the
// specialisations a Roman could follow for years: the law, philosophy in one of the four schools of Athens,
// the masters of Rhodes, the art of war, agronomy, medicine, sacred law. Each course is a run of months of
// study; finishing it raises skills for good and leaves a lasting effect (a "diploma", in game terms).
import type { StatKey } from '../engine/types';

export interface CourseDef {
  id: string;
  name: string;
  latin: string;
  desc: string;
  /** the rung: 0 letters, 1 grammar, 2 rhetoric, 3 a specialisation */
  tier: number;
  /** courses that must be finished first (any one of them, if `anyOf`) */
  needs: string[];
  anyOf?: boolean;
  /** months of study (one Attend action each) */
  months: number;
  /** fee per month of study */
  fee: number;
  /** skills gained on finishing */
  gains: Partial<Record<StatKey, number>>;
  /** a trait gained on finishing */
  trait?: string;
  /** what it does for good, for the UI */
  perk: string;
  /** study abroad: in Athens or Rhodes, far from the Forum (it cannot be done while holding office, a command or a candidacy) */
  abroad?: string;
  /** study abroad: the year young Romans first went there to learn (R458); none goes before it */
  from?: number;
  /** the last year in which the sources still have young Romans going there for it */
  to?: number;
  /** one of the four schools of Athens: a man belongs to only one */
  school?: boolean;
}

export const COURSES: Record<string, CourseDef> = {
  letters: {
    id: 'letters', name: 'Letters', latin: 'Ludus litterarius', tier: 0, needs: [], months: 4, fee: 15,
    desc: 'Reading, writing and sums with a schoolmaster under an awning in the Forum, and his cane.',
    gains: { learning: 2 }, perk: 'You can read: the ladder of learning is open, and so are the clerk\'s and the teacher\'s trades.',
  },
  grammar: {
    id: 'grammar', name: 'Grammar', latin: 'Grammaticus', tier: 1, needs: ['letters'], months: 10, fee: 60,
    desc: 'Homer and Ennius, Greek and Latin, line by line, until you can quote them at dinner.',
    gains: { learning: 1, oratory: 1 }, perk: 'Educated men take you for one of themselves: +2 opinion whenever you pay a call.',
  },
  rhetoric: {
    id: 'rhetoric', name: 'Rhetoric', latin: 'Rhetor', tier: 2, needs: ['grammar'], months: 12, fee: 120,
    desc: 'Declamation: speeches for and against, on cases real and absurd. "Should the Spartans retreat from Thermopylae?"',
    gains: { oratory: 1 }, perk: 'Speeches in the Senate are 3% likelier to move the House, and the cases you plead go 4% better.',
  },
  law: {
    id: 'law', name: 'The Civil Law', latin: 'Ius civile', tier: 3, needs: ['grammar'], months: 14, fee: 80,
    desc: 'Sit at the feet of a great jurist as he gives his opinions at dawn, and learn the Twelve Tables by heart.',
    gains: { learning: 1, intrigue: 1 }, perk: 'Your own trials go 8% better and the cases you plead for others 5%, and the jurist\'s calling needs only learning 6.',
  },
  philosophy_stoa: {
    id: 'philosophy_stoa', name: 'The Stoa', latin: 'Stoici', tier: 3, needs: ['rhetoric'], months: 10, fee: 150, school: true, abroad: 'Athens', from: -150,
    desc: 'Virtue is the only good; the wise man is free even in chains. Men quote it when they are about to be brave.',
    gains: { learning: 2 }, trait: 'stoic', perk: 'Stress rises a quarter more slowly.',
  },
  philosophy_garden: {
    id: 'philosophy_garden', name: 'The Garden', latin: 'Epicurei', tier: 3, needs: ['rhetoric'], months: 10, fee: 150, school: true, abroad: 'Athens', from: -150,
    desc: 'Pleasure is the absence of pain; live quietly, among friends, and do not fear the gods or death.',
    gains: { learning: 2 }, trait: 'epicurean', perk: 'Rest restores twice as much.',
  },
  philosophy_academy: {
    id: 'philosophy_academy', name: 'The Academy', latin: 'Academici', tier: 3, needs: ['rhetoric'], months: 10, fee: 150, school: true, abroad: 'Athens', from: -150,
    desc: 'Plato\'s school, now sceptical: nothing is certain, so argue every side. Advocates like it.',
    gains: { learning: 1, oratory: 1 }, perk: 'Speeches in the Senate are 4% likelier still, and invective draws on oratory alone.',
  },
  philosophy_lyceum: {
    id: 'philosophy_lyceum', name: 'The Lyceum', latin: 'Peripatetici', tier: 3, needs: ['rhetoric'], months: 10, fee: 150, school: true, abroad: 'Athens', from: -150,
    desc: 'Aristotle\'s school: walk, observe, classify. Politics, ethics, natural history, the management of a household.',
    gains: { learning: 1, stewardship: 1 }, perk: 'You can manage one more property.',
  },
  // The courses abroad are dated (R458). In 161 BC the Senate expelled the philosophers and rhetors from Rome (Suetonius,
  // On Rhetoricians 1; Gellius 15.11.1), and in 155 BC the young men crowded to hear the Athenian embassy of philosophers
  // until Cato had them sent home (Plutarch, Cato the Elder 22). Romans went to Athens to study from the next generation:
  // Albucius as a young man (Cicero, Brutus 131), Lucius Crassus as quaestor about 109 BC (On the Orator 1.45). The first
  // Romans known at Rhodes came later still: Marcus Antonius on his way to Cilicia in 102 BC (On the Orator 1.82), then
  // Cicero in 78 BC and Caesar in 75 BC (Brutus 316; Suetonius, Julius 4). By the third century the chairs of rhetoric that
  // drew students were at Athens (Philostratus, Lives of the Sophists; Eunapius), and nobody is heard of going to Rhodes.
  rhodes: {
    id: 'rhodes', name: 'The Masters of Rhodes', latin: 'Schola Rhodia', tier: 3, needs: ['rhetoric'], months: 6, fee: 300, abroad: 'Rhodes', from: -120, to: 200,
    desc: 'The finest teachers of oratory alive, between the florid Asian style and the plain Attic. Young Romans who mean to be heard come home from here.',
    gains: { oratory: 1 }, perk: 'Your own trials go 5% better, the cases you plead for others 4%, and speeches are 3% likelier to persuade.',
  },
  war: {
    id: 'war', name: 'The Art of War', latin: 'Res militaris', tier: 3, needs: ['letters'], months: 10, fee: 60,
    desc: 'Xenophon and the Greek tacticians, castrametation, the order of march, and long afternoons with a one-eyed veteran.',
    gains: { martial: 2 }, perk: 'Battles you command go 4% better.',
  },
  agronomy: {
    id: 'agronomy', name: 'Agronomy and Accounts', latin: 'Res rustica', tier: 3, needs: ['letters'], months: 8, fee: 40,
    desc: 'Cato\'s handbook and the twenty-eight books of Mago the Carthaginian: soils, vines, olives, slaves and ledgers.',
    gains: { stewardship: 2 }, perk: 'You can manage one more property, and your estates earn 5% more.',
  },
  // R897: what comes after the law, after rhetoric and after medicine, and the measuring that an architect begins with (data/professio.ts)
  edict: {
    id: 'edict', name: 'The Praetor\'s Edict', latin: 'Edictum praetoris', tier: 3, needs: ['law'], months: 10, fee: 120,
    desc: 'The rules by which the courts are really run, line by line, with a teacher who asks "and if he does not pay?" The old law is what men learn by heart. This is what they live by.',
    gains: { learning: 1 }, perk: 'Your trials go 4% better. An advocate and a jurist need it for the best work there is.',
  },
  actio: {
    id: 'actio', name: 'Voice and Delivery', latin: 'Actio', tier: 3, needs: ['rhetoric'], months: 6, fee: 150,
    desc: 'Half a year with an actor: how to breathe, where to stand, what the left hand is for. Ask what matters most in speaking, said one great orator, and the answer is delivery; and the second thing, and the third.',
    gains: { oratory: 1 }, perk: 'Cases that you plead go 4% better, and speeches in the Senate 2%.',
  },
  geometry: {
    id: 'geometry', name: 'Measuring and Building', latin: 'Geometria', tier: 3, needs: ['letters'], months: 10, fee: 70,
    desc: 'The line, the square and the groma; lime, sand and stone; how much a beam will carry, and how one knows before it is up.',
    gains: { learning: 1, stewardship: 1 }, perk: 'Opens the calling of architect, and buildings that you endow cost 5% less.',
  },
  surgery: {
    id: 'surgery', name: 'Surgery', latin: 'Chirurgia', tier: 3, needs: ['medicine'], months: 8, fee: 110,
    desc: 'Setting, stitching and cutting, beside a man who learnt it in the army. The books say that a surgeon should be young, with a steady hand, and not be moved by the noise.',
    gains: { learning: 1 }, perk: 'Illness and wounds trouble your house a tenth less, and a physician does far better with it.',
  },
  medicine: {
    id: 'medicine', name: 'Medicine', latin: 'Medicina', tier: 3, needs: ['grammar'], months: 12, fee: 90,
    desc: 'Hippocrates and the Alexandrians: the four humours, diet, the pulse. Romans think it Greek, and slightly shameful.',
    gains: { learning: 1 }, perk: 'Illness strikes your house a fifth less often.',
  },
  sacred_law: {
    id: 'sacred_law', name: 'Sacred Law', latin: 'Ius pontificium', tier: 3, needs: ['grammar'], months: 10, fee: 70,
    desc: 'The books of the pontiffs and the augurs: the calendar, the rites, the forms of words that must not be got wrong.',
    gains: { learning: 1 }, perk: 'The priestly colleges are 10% likelier to co-opt you.',
  },
};

export const TIER_NAMES = ['Letters', 'Grammar', 'Rhetoric', 'Specialisation'];
