// The five ages of the game's Rome, as a man's day was lived in them (R538c): the war with Hannibal and the Republic of
// the farmers' legions; the late Republic of voters and debts; the emperors' peace; the soldiers' emperors and the four;
// and the Christian empire. data/datedThings.ts dates single things (a coin, a colour, a court); this says which daily
// life a year belongs to. A leaf module: no imports, so anything may use it.

export type Period = 'hannibalic' | 'lateRepublic' | 'highEmpire' | 'tetrarchy' | 'christian';

/** First and last year of each age (negative = BC). */
export const PERIODS: Record<Period, { from: number; to: number; name: string }> = {
  hannibalic: { from: -9999, to: -134, name: 'the war with Hannibal and the middle Republic' },
  lateRepublic: { from: -133, to: -31, name: 'the late Republic' },
  highEmpire: { from: -30, to: 235, name: 'the high Empire' },
  tetrarchy: { from: 236, to: 312, name: 'the soldiers\' emperors and the Tetrarchy' },
  christian: { from: 313, to: 9999, name: 'the Christian empire' },
};
export const PERIOD_IDS = Object.keys(PERIODS) as Period[];

export const periodOf = (year: number): Period => PERIOD_IDS.find((p) => year <= PERIODS[p].to)!;
