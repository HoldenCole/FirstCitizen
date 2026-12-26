/** Whose it is, as the whole game writes it: "Cato's house", "Metellus' house". */
export const whose = (n: string): string => (n.endsWith('s') ? `${n}'` : `${n}'s`);
