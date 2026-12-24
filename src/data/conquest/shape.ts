// The wars of Conquest (R731): the military game beside the life. Each war is a map of real places joined by roads and sea
// lanes, two sides that can both be played, and one or more places that belong to neither and may be won over. The rules are
// in engine/conquest/; nothing here is ever read by a life.
import type { Style } from '../../engine/acies';
import type { FoeLook } from '../../engine/stage';
import type { Folk } from '../../engine/stageField';

export type WarId = 'scipio' | 'hannibal' | 'gaul' | 'pharsalus' | 'mithridates' | 'aurelian' | 'sicily' | 'spartacus' | 'actium' | 'four' | 'dacia';
/** What a place gives to the side that holds it, beside its silver: horse country, men who shoot, mines, shipyards, workshops
 *  that fill the ranks, corn that feeds an army in the field, builders of engines, or many young men. The rules read it; a
 *  place without one gives only silver. */
export type Boon = 'stud' | 'archers' | 'mines' | 'docks' | 'arms' | 'corn' | 'engineers' | 'recruits';
/** an open town falls to whoever marches in; walls must be stormed or starved; with the seat of a side the war is over */
export type Rank = 'open' | 'walls' | 'seat';
export type Field = 'plain' | 'hills' | 'river' | 'forest';
export interface Place { name: string; at: [number, number]; rank: Rank; worth: number; ground: Field; port?: true; dry?: true;
  /** whose it is when the war begins: a side, or nobody's */ of: 0 | 1 | 2;
  /** a side is fed from here as from its own seat */ feeds?: 0 | 1;
  gives?: Boon;
  /** the men on its walls, where they are fewer than such a place has: at the beginning, and at most */ men?: number;
  /** a camp, and no town */ camp?: true;
  /** where its name stands: left, right, above or below the town */ tag?: 'l' | 'r' | 't' | 'b';
  /** a place of neither side: whose people they are, what men it sends to whoever wins it over */ folk?: string; sends?: [Kind, string]; look?: FoeLook; style?: Style }
/** heavy foot, picked foot, horse, men who shoot, elephants */
export type Kind = 'foot' | 'guard' | 'horse' | 'light' | 'beasts';
/** What a man brings to an army he leads or serves in: better horse, better foot, less trouble with walls, a longer march, no hunger, a feared voice. */
export type Gift = 'horse' | 'foot' | 'walls' | 'march' | 'store' | 'voice';
export interface Chief { name: string; gift: Gift; /** not before this year */ from?: number }
export interface Start { at: string; /** he may begin here instead */ or?: string; chief: string; units: [Kind, number][] }
export interface Side { name: string; /** who leads an army when no man of a name is left */ minor?: string; /** short, for the map */ people: string; colour: string; dark: string; look: FoeLook; folk?: Folk; style: Style; general: Chief; chiefs: Chief[]; armies: Start[]; silver: number; ships: number;
  units: Partial<Record<Kind, string>>; /** one line on the page of choosing */ say: string }
export interface War { id: WarId; name: string; year: number; /** the first season: 0 spring, 1 summer, 2 autumn, 3 winter */ season: number; of: number; frame: [number, number, number, number]; age: 'manipular' | 'cohort' | 'late'; sides: [Side, Side]; places: Record<string, Place>; roads: [string, string][]; lanes: [string, string][]; third: string; /** the side that has the harder war of it */ weaker: 0 | 1;
  /** country that nobody in this war holds: it stays bare on the map */ bare: [number, number][];
  /** roads that lie under snow in winter (R735): without it passes.ts says which */ passes?: [string, string][];
  /** turns in a year, where it is not four */ pace?: number;
  /** the calendar of a war in a life (R742): the month in which a turn begins, counted without a gap at the year 1, and how many months a turn takes */ months?: { at: number; turn: number; per: number };
  /** ...and the last day of a great one, which is not fought on the map */ finale?: string;
  /** roads that a great river cuts: twists.ts says when they can be used */ crossings?: [string, string][];
  /** a war that was made (R741): both sides see everything; and the side that moves first */ clear?: true; first?: 0 | 1 }

export const c = (name: string, gift: Gift, from?: number): Chief => ({ name, gift, ...(from !== undefined ? { from } : {}) });
