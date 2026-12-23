// Pure helpers for decisions (engine/decisions.ts): safe to import from elections, family and actions.
import type { GameState, Person, StatKey } from './types';
import { OFFICES } from '../data/offices';
import { shortName } from './util';

const am = (s: GameState) => s.year * 12 + s.month;

/** Is this man legally a patrician? (A player who went over to the plebs is not.) */
export const isPatrician = (s: GameState, p: Person): boolean => !!s.families[p.familyId]?.patrician && !(p.id === s.playerId && s.flags.transitio);

/** A son released from his father's power (emancipatio): he no longer inherits the house. */
export const isEmancipated = (s: GameState, id: string): boolean => !!s.flags[`emancipated_${id}`];

/** A vow for a child (Juno Lucina or the saints): births likelier for two years. */
export const fertilityBoost = (s: GameState): number => (s.flags.fertilityUntil !== undefined && s.flags.fertilityUntil > am(s) ? 1.6 : 1);

export const pactActive = (s: GameState): boolean => s.flags.pactUntil !== undefined && s.flags.pactUntil > am(s);

export const PHILOSOPHIES: Record<string, { name: string; text: string }> = {
  stoa: { name: 'The Stoa', text: 'Virtue is the only good. Stress −0.5 a month.' },
  garden: { name: 'The Garden of Epicurus', text: 'A quiet life among friends. Health +0.15 and stress −0.3 a month; influence −0.2 a month (Epicureans keep out of politics).' },
  academy: { name: 'The Academy', text: 'Argue every side. Better chances to improve oratory and learning (+5%).' },
  porch: { name: 'Roman tradition (mos maiorum)', text: 'The ways of the ancestors. Dignitas +0.15 a month.' },
};

export function decisionGrowth(s: GameState, k: StatKey): number {
  return s.sflags.philosophy === 'academy' && (k === 'oratory' || k === 'learning') ? 0.05 : 0;
}

/** Election parts that come from decisions taken. */
export function decisionElectionParts(s: GameState, office: string): [string, number][] {
  const out: [string, number][] = [];
  const centuriate = OFFICES[office]?.assembly === 'centuriate';
  if (pactActive(s) && centuriate) out.push(['The pact of three: your partners\' clients and money', 8]);
  if (s.flags.houseMemoirs) out.push(['Your house\'s memoirs are read', Math.min(4, s.flags.houseMemoirs * 2)]);
  if (s.flags.latusClavus && office === 'quaestor') out.push(['The broad stripe, by the Princeps\' grant', 3]);
  if (s.sflags.divineAncestor && s.flags.divineBelieved) out.push([`Descended from ${s.sflags.divineAncestor}`, 2]);
  return out;
}

/** Carry out the dead man's will. Called from playerDies once the heir has taken over. Returns lines for the log. */
export function applyWill(s: GameState, deceasedId: string, estateBefore: number): string[] {
  const lines: string[] = [];
  const heir = s.people[s.playerId];
  if (s.flags.will_people) {
    const legacy = Math.round(Math.max(0, estateBefore) * 0.15);
    s.player.money -= legacy;
    s.player.popularity = Math.min(100, s.player.popularity + 15);
    lines.push(`By his will, ${legacy.toLocaleString()} denarii go to the Roman people, a gift for every citizen. The crowd loves his heir (popularity +15).`);
  }
  if (s.flags.will_tribe) {
    const legacy = Math.round(Math.max(0, estateBefore) * 0.05);
    s.player.money -= legacy;
    s.flags.tribeFavor = Math.min(10, (s.flags.tribeFavor ?? 3) + 3);
    lines.push(`By his will, ${legacy.toLocaleString()} denarii go to the men of his tribe. ${s.year < 14 ? 'They will remember it at the next election' : 'They will remember the house'} (tribe's goodwill +3, now ${s.flags.tribeFavor}/10).`);
  }
  if (s.flags.will_hospes && s.sflags.hospes) {
    const gift = Math.min(2000, Math.max(0, s.player.money));
    s.player.money -= gift;
    s.flags.hospesBond = Math.min(5, (s.flags.hospesBond ?? 1) + 2);
    lines.push(`His silver plate and ${gift.toLocaleString()} denarii go to ${s.sflags.hospes} of ${s.sflags.hospesAt}, who writes to the heir as to a son (guest-friendship +2, now ${s.flags.hospesBond}/5).`);
  }
  if (s.flags.will_freedom) {
    const hh = s.player.household ?? [];
    const slaves = hh.filter((x) => !x.freed);
    for (const x of slaves) { x.freed = true; x.loyalty = Math.min(100, x.loyalty + 30); }
    if (slaves.length) { s.player.clients += slaves.length * 3; lines.push(`His will frees ${slaves.length} of the household; as freedmen they become clients of the house (+${slaves.length * 3} clients).`); }
  }
  // (a man who took the throne after he made that will left nothing to himself)
  if (s.flags.will_princeps && s.princepsId && s.princepsId !== s.playerId && s.princepsId !== deceasedId && !s.people[deceasedId]?.offices.some((o) => o.office === 'princeps')) {
    const pr = s.people[s.princepsId];
    const legacy = Math.round(Math.max(0, estateBefore) * 0.1);
    s.player.money -= legacy;
    if (pr) pr.opinion = Math.max(pr.opinion, 25);
    lines.push(`He named the Princeps co-heir: ${legacy.toLocaleString()} denarii go to the palace, and the Princeps looks kindly on his heir.`);
  }
  for (const entry of (s.sflags.willLegacies ?? '').split(',').filter(Boolean)) {
    const [id, amt] = entry.split(':');
    const f = s.people[id];
    if (!f?.alive) continue;
    const sum = Math.min(Number(amt) || 0, Math.max(0, s.player.money));
    if (!sum) { lines.push(`He left something to ${shortName(f)}, his friend, and there is nothing left to pay it with.`); continue; }
    s.player.money -= sum;
    const fam = s.families[f.familyId];
    if (fam) fam.relation = Math.max(-100, Math.min(100, (fam.relation ?? 0) + 10));
    lines.push(`By his will, ${sum.toLocaleString()} denarii go to ${shortName(f)}, his friend. His house remembers it (+10).`);
  }
  for (const id of (s.sflags.willDisinherit ?? '').split(',').filter(Boolean)) {
    const son = s.people[id];
    if (!son?.alive || son.id === s.playerId) continue;
    son.opinion = Math.min(son.opinion, -40);
    lines.push(`The will is read: ${son.praenomen} is left nothing. He walks out of the atrium without a word.`);
    if (son.birthYear <= s.year - 18 && !s.pending.some((e) => e.eventId === 'will_contested')) s.pending.push({ eventId: 'will_contested', ctx: { pid: son.id, estate: Math.max(0, s.player.money) } });
  }
  if (s.flags[`tomb_${deceasedId}`]) {
    s.families[s.playerFamilyId].prestige += 6;
    lines.push('He is laid in his tomb on the Appian Way, where every traveller to Rome reads his name (house prestige +6).');
  }
  dropWill(s, deceasedId);
  if (heir) heir.opinion = 100;
  return lines;
}
/** The will is spent, or there is nothing left to leave; and what was the testator's own ends with it. */
export function dropWill(s: GameState, deceasedId?: string): void {
  delete s.sflags.willLegacies; delete s.sflags.willDisinherit;
  for (const k of ['will_people', 'will_freedom', 'will_princeps', 'will_tribe', 'will_hospes', 'transitio', 'vowUntil', 'vowPrestige', 'otium', 'rexSacrorum', 'fertilityUntil', 'pactUntil', 'divineLife', 'dictatorLife', 'signaSavings', 'sportulaAcc', ...(deceasedId ? [`tomb_${deceasedId}`] : [])]) delete s.flags[k];
  delete s.sflags.vowFam; delete s.sflags.vowHead; delete s.sflags.pactWith; delete s.sflags.philosophy; delete s.sflags.sportula;
}
