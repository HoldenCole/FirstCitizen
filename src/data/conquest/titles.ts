// The names that bands of Conquest earn (R735): legions by the numbers and bynames they had in that war, and the peoples who
// are named in it by the writers of the age. Where nothing is known, a band is called after the place where it won.
import type { Kind, WarId } from './shape';

type List = Partial<Record<Kind, string[]>>;
export const TITLES: Partial<Record<WarId, [List, List]>> = {
  hannibal: [
    { foot: ['The First Legion', 'The Second Legion', 'The Third Legion', 'The Fourth Legion', 'The Fifth Legion'], horse: ['The Campanian horse'] },
    { guard: ['The Old Libyans'], foot: ['The Boii', 'The Insubres', 'The Lusitanians', 'The Celtiberians'], horse: ['Maharbal\'s riders'], beasts: ['Surus, the Syrian'] }],
  gaul: [
    { guard: ['The Tenth Equestris'], foot: ['The Seventh', 'The Eighth', 'The Ninth', 'The Eleventh', 'The Twelfth'] },
    { guard: ['The Soldurii'], foot: ['The Bellovaci', 'The Helvetii', 'The Arverni', 'The Carnutes', 'The Senones'], horse: ['The Treveran horse'] }],
  pharsalus: [
    { guard: ['The Tenth Equestris'], foot: ['The Larks', 'The Eighth', 'The Ninth', 'The Eleventh', 'The Twelfth', 'The Thirteenth'] },
    { guard: ['The veterans of Crete'], foot: ['The First', 'The Third', 'The Twin Legion'], horse: ['The riders of Deiotarus'] }],
  aurelian: [
    { foot: ['The Fourth Flavia', 'The Seventh Claudia', 'The First Italica', 'The Eleventh Claudia', 'The Thirteenth Gemina', 'The Fifth Macedonica'] }, {}],
};
