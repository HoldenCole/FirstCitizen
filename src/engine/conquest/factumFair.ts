// Conquest: how a country is cut in two for a made war (R741). Each number is a throw of the dice of factum.ts: which half is
// whose, where the two capitals are, and where the armies lie. A machine has fought every one of them out with itself, three
// dozen times and more, from both sides, and kept only those that neither side won much oftener than the other. The lists
// belong to the codes that people have sent each other: numbers are never changed, never put in another order, and none is added.
// -1: where the towns of a country stand, no fair cut goes between them, and the two halves are dealt.
export const FAIR: { stood: number[]; dealt: number[][] } = {
  stood: [1, 3, 2, -1, 12, 1, 13, 1, 4, 10, 1, 2, 3, 2, 1, 3, 1, 2, 5, 1, 11, 1],
  dealt: [
    [1, 2, 5, 8, 10, 18, 19, 23, 24],
    [1, 6, 7, 8, 19, 21, 22, 24, 29],
    [2, 3, 4, 5, 7, 13, 16, 18, 23],
    [1, 4, 9, 14, 15, 23, 27, 31, 34],
    [2, 5, 6, 7, 8, 9, 10, 12, 14],
    [5, 9, 12, 13, 14, 15, 22, 27, 28],
    [1, 2, 3, 4, 6, 8, 9, 12, 17],
    [1, 2, 6, 8, 9, 10, 12, 15, 17],
    [2, 3, 5, 9, 10, 14, 20, 21, 29],
    [6, 14, 41, 48, 65, 72, 111, 134],
    [5, 6, 16, 18, 19, 21, 24, 26, 29],
    [5, 7, 8, 9, 13, 14, 17, 18, 20],
    [2, 4, 5, 6, 7, 8, 9, 10, 12],
    [1, 4, 5, 6, 9, 10, 12, 14, 15],
    [1, 2, 4, 5, 6, 7, 9, 11, 12],
    [2, 4, 6, 7, 9, 12, 14, 16, 18],
    [3, 5, 7, 15, 16, 17, 20, 21, 22],
    [2, 3, 10, 25, 29, 32, 38, 46, 49],
    [3, 8, 14, 16, 17, 21, 22, 28, 31],
    [2, 5, 14, 18, 25, 26, 34, 46, 48],
    [1, 2, 4, 5, 7, 8, 9, 10, 11],
    [5, 13, 34, 41, 53, 60, 61, 75, 77],
  ],
};
