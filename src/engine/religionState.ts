// Religion state and pure helpers (no event imports, so military, elections and turn can use them).
import { PATRONS, christianStatus, patronBattle } from './faithState';
import type { GameState, Religion } from './types';
import { absMonth } from './courts';

export const COLLEGES = {
  pontifex: { name: 'College of Pontiffs', member: 'Pontifex', power: 'Rule on sacred law: wills, adoptions, consecrations. Once a year, oblige a great house.' },
  augur: { name: 'College of Augurs', member: 'Augur', power: 'Watch the skies (obnuntiatio): declare unfavourable omens and stop an assembly from voting on a law.' },
  xvvir: { name: 'The Fifteen (Quindecimviri sacris faciundis)', member: 'Quindecimvir', power: 'Keep and read the Sibylline Books. After a prodigy, an oracle can swing a debate.' },
  epulo: { name: 'College of Epulones', member: 'Epulo', power: 'Lay the sacred feast of Jupiter at the games. The people remember who fed them.' },
} as const;
export type College = keyof typeof COLLEGES;
/** Sulla raised the keepers of the Sibylline Books from ten to fifteen (about 81 BC) */
export const sibylKeepers = (year: number): { few: string; member: string; college: string } =>
  year < -81 ? { few: 'the Ten', member: 'Decemvir', college: 'The Ten (Decemviri sacris faciundis)' } : { few: 'the Fifteen', member: 'Quindecimvir', college: 'The Fifteen (Quindecimviri sacris faciundis)' };
/** a college's name and member title as they were in this year */
export function collegeTitle(year: number, c: College): { name: string; member: string } {
  if (c !== 'xvvir') return COLLEGES[c];
  const k = sibylKeepers(year);
  return { name: k.college, member: k.member };
}

export interface CultDef { id: string; name: string; from: number; to?: number; desc: string; risk: string; soldier?: boolean; empire?: boolean }
export const CULTS: Record<string, CultDef> = {
  bacchus: { id: 'bacchus', name: 'The Bacchic mysteries', from: -400, desc: 'Night rites of wine and frenzy, open to men and women, slaves and free. Stress falls; the fellowship brings friends among the people.', risk: 'The Senate fears the cult. In 186 BC it was hunted down; thousands died.' },
  isis: { id: 'isis', name: 'The mysteries of Isis', from: -100, desc: 'The Egyptian mother of sorrows, who promises a life beyond death. Calm, health and a devoted community.', risk: 'Her altars on the Capitol are torn down more than once; conservative senators sneer.' },
  magna_mater: { id: 'magna_mater', name: 'The Great Mother (Cybele)', from: -204, desc: 'The goddess the Sibylline Books brought from Phrygia to save Rome from Hannibal. Her rites are a state cult, her festival the Megalesia.', risk: 'Roman citizens may honour her, but not join her eunuch priests.' },
  mithras: { id: 'mithras', name: 'The mysteries of Mithras', from: 70, desc: 'A soldiers\' god of the bull-slaying, worshipped in underground caves. Seven grades of initiation, from Raven to Father: a brotherhood that follows the army.', risk: 'Men only. Officers and men in the same cave: discipline cuts both ways.', soldier: true, empire: true },
  christ: { id: 'christ', name: 'The Christians', from: 40, desc: 'Followers of a Jew crucified under Tiberius, who meet before dawn to sing to Christ as to a god. They care for their poor and their dead. They will not sacrifice to any other god, or to the emperor.', risk: 'An exclusive faith: you can no longer sacrifice, hold a priesthood or honour the emperor\'s genius. Anyone may denounce you, and those who will not recant are executed.', empire: true },
};

export const FESTIVALS: Record<number, string> = {
  1: 'Lupercalia and Parentalia', 3: 'Megalesia (the Great Mother)', 4: 'Floralia', 8: 'Ludi Romani', 10: 'Ludi Plebeii', 11: 'Saturnalia',
};
/** The festival of a month in a given year: the Great Mother came in 204 BC, the Floralia were yearly from 173, the Plebeian Games from about 220. */
export function festivalOf(year: number, month: number): string | undefined {
  if (month === 3 && year < -204) return undefined;
  if (month === 4 && year < -173) return undefined;
  if (month === 10 && year < -220) return undefined;
  return FESTIVALS[month];
}

/** share of the Empire that is Christian (%) for a given year */
export function christianShare(year: number): number {
  if (year < 33) return 0;
  // about 40% growth a decade: some 7,500 believers in AD 100, a tenth of the Empire by 300
  return Math.min(60, 0.0126 * Math.pow(1.034, year - 100));
}

export function initReligion(s: GameState): Religion {
  const pc = s.people[s.playerId];
  const pious = pc?.traits.includes('pious') ? 15 : pc?.traits.includes('cynical') ? -10 : 0;
  return { pax: 62, pietas: 35 + pious, cults: [], christians: christianShare(s.year), prodigyAt: -1e6 };
}

export function rel(s: GameState): Religion {
  if (!s.religion) s.religion = initReligion(s);
  return s.religion;
}

export const isChristian = (s: GameState) => rel(s).cults.includes('christ');
export const collegeOf = (s: GameState): College | undefined => (['pontifex', 'augur', 'xvvir', 'epulo'] as College[]).find((c) => s.people[s.playerId]?.traits.includes(c));

/** +/− to a commander's battle odds from auspices and vows */
export function battleReligion(s: GameState): { total: number; parts: [string, number][] } {
  const r = rel(s);
  const parts: [string, number][] = [];
  const now = absMonth(s);
  if (r.auspices && now - r.auspices.at <= 2) parts.push([r.auspices.good ? 'Favourable auspices' : 'You fought against the auspices', r.auspices.good ? 0.06 : -0.05]);
  if (r.vow && !r.vow.won) parts.push([`Your vow of a temple to ${r.vow.god}`, 0.04]);
  const pb = patronBattle(s);
  if (pb && r.patron) parts.push([`Your patron, ${PATRONS[r.patron].name}`, pb]);
  return { total: parts.reduce((a, p) => a + p[1], 0), parts };
}

/** election modifiers from piety and the haruspices */
export function electionReligion(s: GameState): [string, number][] {
  const r = rel(s);
  const out: [string, number][] = [];
  const pv = r.pietas < 20 ? -2 : r.pietas >= 50 ? Math.min(4, 1 + Math.floor((r.pietas - 50) / 15)) : 0;
  if (pv) out.push([pv > 0 ? 'Your reputation for piety' : 'Whispers that you neglect the gods', pv]);
  if (r.omen && r.omen.year === s.year) out.push([r.omen.good ? 'The haruspices read favourable omens' : 'The haruspices found the omens dark', r.omen.good ? 3 : -3]);
  if (r.patron === 'jupiter') out.push(['Jupiter, your patron', 2]);
  // when the Christians are many and the law lets them be seen, they vote for their friends
  const st = christianStatus(s), fav = r.favour ?? 0;
  if (r.christians >= 5 && st >= 2) {
    const w = Math.min(5, Math.round((r.christians / 10) * (isChristian(s) ? 1 : fav / 50) * (st >= 3 ? 1.5 : 1)));
    if (w) out.push([w > 0 ? 'The Christians are for you' : 'The Christians remember what you did', w]);
  }
  if (st >= 3 && isChristian(s) && r.christians < 30) out.push(['The old families distrust a Christian', -2]);
  return out;
}

export function paxLabel(p: number): string {
  return p >= 75 ? 'The gods are content' : p >= 55 ? 'At peace with the gods' : p >= 35 ? 'The gods are restless' : p >= 20 ? 'The gods are angry' : 'The gods have turned their faces from Rome';
}

/** Called when a war ends: a vow falls due on victory, lapses on defeat; drowned chickens are remembered. */
export function religionWarEnded(s: GameState, won: boolean): string {
  const r = rel(s);
  const parts: string[] = [];
  if (r.vow && !r.vow.won) {
    if (won) { r.vow.won = true; r.vow.dueBy = absMonth(s) + 36; parts.push(`Your vow to ${r.vow.god} falls due: build the temple within three years`); s.pending.push({ eventId: 'vow_due', ctx: {} }); }
    else { r.vow = undefined; parts.push('Your vow lapses with the war'); }
  }
  return parts.join('. ');
}

/** Called after a lost battle. */
export function religionBattleLost(s: GameState): string {
  if (s.flags.drownedChickens !== undefined && absMonth(s) - s.flags.drownedChickens <= 6) {
    delete s.flags.drownedChickens;
    return (s.people[s.playerId].dignitas -= 25, 'All Rome says it: he drowned the sacred chickens. Dignitas −25');
  }
  return '';
}

