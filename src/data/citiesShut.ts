// The years in which a city of the schools was shut to a Roman, and why: for the traveller (engine/abroad.ts, where the
// sources stand) and for the student (engine/education.ts).
export const CITY_SHUT: Record<'athens' | 'rhodes', (y: number) => string | undefined> = {
  athens: (y) => (y === -88 || y === -87 ? 'Athens holds for King Mithridates, and Sulla\'s army is coming to besiege it.' : y === -86 ? 'Sulla has sacked Athens, and the war with King Mithridates goes on in Greece.' : undefined),
  rhodes: (y) => (y === -88 ? 'King Mithridates\' fleet is besieging Rhodes.' : y === -42 ? 'Cassius has taken Rhodes by storm, and is stripping it of everything it has.' : undefined),
};
