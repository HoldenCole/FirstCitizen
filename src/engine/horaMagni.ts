// What a great man says of his own month, when you call on him or press his face (R729): the office he has won or laid
// down, the wife he has sent away, the war he is going to. The dated lines come first; the rest is read from his record.
// Rolls no dice, and changes nothing.
//
// Sources: Caesar's divorce: Plutarch, Caesar 10. "First in a village": 11. Pompey's divorce of Mucia, late 62: Plutarch, Pompey 42;
// his third triumph, September 61: Pliny 37.12-14. Cicero's house on the Palatine, bought in 62: To his Friends 5.6; Terentia divorced
// 46, Publilia, and Tullia's death in February 45: Letters to Atticus 12. Crassus' dinner for the city, 70: Plutarch, Crassus 12. Lucretia's
// slander of Fabius: Livy 22.23. Paullus loses two sons, 167: Livy 45.40. Pliny's third marriage: Letters 7.5.
import type { GameState, Person } from './types';
import { figure } from './timeline';

type When = [number, number];
interface Hour { key: string[]; from: When; to: When; say: string }
const HOURS: Hour[] = [
  { key: ['fabius'], from: [-217, 11], to: [-216, 6], say: 'They call me Hannibal\'s schoolmaster. He has burnt every farm round mine, and left mine alone. That was clever of him.' },
  { key: ['africanus'], from: [-205, 0], to: [-205, 3], say: 'They will let me have Sicily, and nobody to take there. I shall take nobody, then, and see how many come.' },
  { key: ['paullus_m'], from: [-167, 9], to: [-166, 5], say: 'I buried one son five days before my triumph, and another three days after it. I had asked the gods to send it to me and not to Rome.' },
  { key: ['crassus'], from: [-70, 0], to: [-70, 11], say: 'Ten thousand tables, and corn for three months for whoever came. Pompey says that it was too much. Pompey may well say so.' },
  { key: ['cicero'], from: [-63, 0], to: [-63, 11], say: 'Consul, and not one ancestor in wax. I have looked at my hall, and I think it needs a fig tree.' },
  { key: ['cicero'], from: [-62, 6], to: [-61, 3], say: 'I have bought a house on the Palatine for three and a half million, so I am in debt enough to join a conspiracy myself.' },
  { key: ['pompey_m', 'pompey'], from: [-62, 11], to: [-61, 2], say: 'I am home, and I have no wife. I sent Mucia the letter from the road. Do not ask me; everybody else knows why.' },
  { key: ['pompey_m', 'pompey'], from: [-61, 8], to: [-60, 1], say: 'Three triumphs, from three parts of the world. I wore the cloak of Alexander. It smelled of a cupboard.' },
  { key: ['caesar'], from: [-61, 0], to: [-61, 1], say: 'I have divorced Pompeia. No, I know nothing against her. My wife ought not even to be suspected.' },
  { key: ['clodius'], from: [-61, 0], to: [-61, 4], say: 'A lute-girl\'s dress. It was saffron. If I am to be banished for it, I should like it known that it fitted.' },
  { key: ['cicero'], from: [-46, 8], to: [-46, 11], say: 'I have divorced Terentia after thirty years and married a girl. They ask me how I can. "She will be a woman tomorrow," I tell them.' },
  { key: ['cicero'], from: [-45, 1], to: [-45, 7], say: 'My daughter is dead. I have gone through the whole of philosophy, and there is nothing in it.' },
  { key: ['sejanus'], from: [31, 0], to: [31, 8], say: 'Consul, with Caesar himself for colleague. They have voted that my birthday be kept. I cannot walk down my own street for altars.' },
  { key: ['verginius'], from: [68, 9], to: [69, 0], say: 'They offered it to me twice. I am sleeping very well, thank you.' },
  { key: ['otho'], from: [68, 9], to: [68, 11], say: 'Galba is choosing an heir. I have been so charming to him that my face hurts.' },
  { key: ['pliny'], from: [100, 8], to: [100, 9], say: 'I am consul, for two months, and have thanked the emperor for three hours. I have made it longer since, for the book.' },
];
const ord = ([y, m]: When) => y * 12 + m;
const OFFICE: Record<string, [now: string, just: string]> = {
  consul: ['Consul. I had thought that one would feel taller. The man behind me with the axes has a cough.', 'It is over. I went home from the Forum yesterday, and nobody walked in front of me.'],
  praetor: ['I sit in court from the first hour, and by the sixth they all look guilty.', 'I have laid down the praetorship. I judged four hundred cases, and I remember the one with the goat.'],
  censor: ['I am drawing up the list of the Senate. You would be surprised who is polite to me.', 'The census is done. There are more of us than we had thought, and fewer that one would ask to dinner.'],
  aedile: ['Aedile. I have been offered nineteen bears, and I can afford four.', 'My games are over. The people liked them, and the bankers liked them better.'],
  curule_aedile: ['Aedile. I have been offered nineteen bears, and I can afford four.', 'My games are over. The people liked them, and the bankers liked them better.'],
  tribune_plebs: ['My door is open day and night this year. It is the law. My wife has moved to her sister.', 'I have shut my door. I slept until the third hour, and nobody died of it.'],
};
/** His own month, if there is something in it. `lately` only the three months in which it is news. */
export function hourOf(s: GameState, p: Person): string | undefined {
  if (p.gender !== 'm' || p.opinion <= -25) return undefined; // he does not tell it to a man he cannot stand
  const t = ord([s.year, s.month]), h = p.hist && figure(s, p.hist) === p ? HOURS.find((x) => x.key.includes(p.hist!) && t >= ord(x.from) && t <= ord(x.to)) : undefined;
  if (h) return h.say;
  const o = p.currentOffice;
  if (o && s.month <= 2) return OFFICE[o]?.[0];
  const last = p.offices[p.offices.length - 1];
  return !o && s.month <= 1 && last && last.year === (s.year === 1 ? -1 : s.year - 1) ? OFFICE[last.office]?.[1] : undefined;
}
