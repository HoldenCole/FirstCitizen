// A man passed over (R545d). When the player, or a man of the game's making, sits in a consul's chair that history gave
// another, only that chair is his: sflags.fastiOut_<year> keeps who lost it and who holds it, `lost id ~ lost name ~
// holder id`, one entry to a chair, joined by ';'. The years after go back to the recorded lists (engine/fasti.ts), and a
// line written for the real consul ("the consul Fulvius") names the man who has the command here. A leaf module: types only,
// so that engine/rulerWords.ts may ask it for every line shown.
import type { GameState, Person } from './types';

export interface Passed { lost: string; name: string; holder: string }
const key = (year: number) => `fastiOut_${year}`;
const parse = (t: string | undefined): Passed[] => (t ? t.split(';').map((x) => { const [lost, name, holder] = x.split('~'); return { lost, name, holder }; }) : []);
export const passedIn = (s: Pick<GameState, 'sflags'>, year: number): Passed[] => parse(s.sflags?.[key(year)]);
export function notePassed(s: GameState, year: number, list: Passed[]): void {
  if (!list.length) return;
  s.sflags[key(year)] = list.map((x) => `${x.lost}~${x.name}~${x.holder}`).join(';');
  s.flags.fastiOutLast = year;
}
/** This man lost the consulship of `year` that history gave him. */
export const lostChair = (s: Pick<GameState, 'sflags'>, id: string, year: number): boolean => passedIn(s, year).some((x) => x.lost === id);

const ABBR: Record<string, string> = { Appius: 'Ap', Aulus: 'A', Decimus: 'D', Gaius: 'C', Gnaeus: 'Cn', Lucius: 'L', Marcus: 'M', Manius: "M'", Publius: 'P', Quintus: 'Q', Servius: 'Ser', Sextus: 'Sex', Spurius: 'Sp', Tiberius: 'Ti', Titus: 'T' };
const esc = (t: string): string => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Every way a line may write this name after "the consul": praenomen or none, nomen, cognomen, or either alone. */
function pattern(name: string): string {
  const [pr, nomen, cog] = name.split('|');
  const words = (cog ?? '').split(' ').filter(Boolean).map(esc);
  const tail = words.length ? `(?:${esc(nomen)} )?${words[0]}(?: ${words.slice(1).join(' ')})?|${esc(nomen)}` : esc(nomen);
  return `(?:(?:${esc(pr)}|${esc(ABBR[pr] ?? pr)}\\.?) )?(?:${tail})(?![a-z])`;
}
const called = (p: Pick<Person, 'praenomen' | 'nomen' | 'cognomen'>): string => (p.cognomen ? `${p.nomen} ${p.cognomen}` : `${ABBR[p.praenomen] ?? p.praenomen}${ABBR[p.praenomen]?.endsWith("'") ? '' : '.'} ${p.nomen}`);
/** The man a line about the consul's army should name: the holder, unless he is the player, whose own deeds are his to do;
 *  then the player's colleague, who has the army while he does not. */
function inCommand(s: GameState, x: Passed): Person | undefined {
  if (x.holder !== s.playerId) return s.people[x.holder];
  return (s.magistrates.consul ?? []).map((id) => s.people[id]).find((p) => p && p.id !== s.playerId);
}
/** A line that names a consul who was passed over names the consul there is. `anywhere`: the line is a despatch about the
 *  year's commanders, and his name alone is enough. */
export function asSeated(s: GameState, text: string, anywhere = false): string {
  if (!text || s.flags?.fastiOutLast === undefined || !(anywhere || /\bconsuls?\b/i.test(text))) return text;
  const back = s.year === 1 ? -1 : s.year - 1;
  for (const y of [s.year, back]) for (const x of passedIn(s, y)) {
    const p = inCommand(s, x);
    if (p && p.id === x.lost) continue;
    const name = pattern(x.name);
    text = text.replace(new RegExp(`\\b([Tt]he consul) ${name}`, 'g'), (_m, a: string) => (p ? `${a} ${called(p)}` : a));
    if (p) text = text.replace(new RegExp(`\\b([Tt]he consuls [^.;:]{0,60}?)\\b${name}`, 'g'), (_m, a: string) => `${a}${called(p)}`);
    if (anywhere && p) text = text.replace(new RegExp(`\\b${name}`, 'g'), called(p));
  }
  return text;
}
