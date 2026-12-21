// The enemy's name in a sentence. A pure helper with no events, so that military.ts (which must not import a module
// that registers events) can name a war the way battle.ts does.

/** The enemy as a plural subject: "the Cimbri", "the Numidian raiders", "Aristonicus’ rebels", "the slaves of Spartacus", and "the
 *  men of Hannibal of Carthage" for a war named for its leader (data/world.ts, data/histwars.ts names). */
export function foeOf(name: string): string {
  const slaves = /^the slave army of (.+)$/i.exec(name);
  if (slaves) return `the slaves of ${slaves[1]}`;
  // a province's own rising (engine/provinces.ts names it "Rebels of Asia"): "the rebels of Asia", not "the men of Rebels
  // of Asia" (consultant review 37)
  const rising = /^Rebels of (.+)$/.exec(name);
  if (rising) return `the rebels of ${rising[1]}`;
  if (/^the /i.test(name)) return /\b(King|army)\b/.test(name) ? `the men of ${name}` : name;
  // a man's name: "Hannibal of Carthage", "King Cniva of the Goths"; but "Sertorius and the Spanish rebels" are a plural already
  if (/^(King |[A-Z][a-z]+( [A-Z][a-z]+)? (of|and) |[A-Z][a-z]+’)/.test(name)) return / and |’/.test(name) ? name : `the men of ${name}`;
  return `the ${name.replace(/^Rebel /, 'rebel ')}`;
}
/** The enemy by name in a title or mid-sentence: "the Lusitanians", "the rebel slaves", "Hannibal of Carthage". */
export const foeName = (name: string) => foeOf(name).replace(/^the men of /, '');
