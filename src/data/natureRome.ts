// The same rules as natureRules.ts for the scenes of the city: the hall in the morning, the court, the market, the feasts,
// the table; and for the lives of those nearest to you. The camp had marks on its choices, and Rome had few; and five
// tempers (Charismatic, Scholarly, Shrewd, Robust, Sickly) had no choice of theirs anywhere.
import type { Act } from './natureRules';

/** The acts that only the city asks of a man, and what they cost or save. */
export type CityAct = 'charm' | 'page' | 'reckon' | 'folly' | 'strain' | 'rest' | 'corrupt' | 'books' | 'noBooks';
export const CITY_STANCE: Record<CityAct, Record<string, number>> = {
  /** to stand up and be liked */
  charm: { charismatic: -3, scholarly: 3 },
  /** to prove it from the page */
  page: { scholarly: -3, charismatic: 3 },
  /** to count what it is worth, and say so */
  reckon: { shrewd: -3, generous: 3 },
  /** to pay without counting */
  folly: { shrewd: 4 },
  /** to use the body hard */
  strain: { sickly: 5, robust: -3 },
  /** to lie down */
  rest: { sickly: -3, robust: 3 },
  /** to buy what is not for sale */
  corrupt: { honest: 6, deceitful: -2 },
  books: { scholarly: -3 },
  noBooks: { scholarly: 4 },
};
export const CITY_NOTE: Record<CityAct, [against: string, along: string]> = {
  charm: ['You had rather have sent them a letter', 'You could feel them lean toward you'],
  page: ['You heard your own voice go flat, and went on to the end of the clause', 'You had the place by heart, and the line'],
  reckon: ['You got the better of it, and did not much like the man who had', 'You knew the figure before anyone had finished speaking'],
  folly: ['You know what it was worth, and what it cost, and you cannot stop taking the one from the other', 'It was only money'],
  strain: ['You are in bed by the tenth hour, with a wet cloth on your head', 'Your blood is moving, and you could do it again'],
  rest: ['You walk about the house like a dog in a yard', 'You sleep, and nothing hurts'],
  corrupt: ['You had thought that you were another sort of man', 'It is how it is done, and you do it well'],
  books: ['You will never read them', 'You read until the lamp gives out'],
  noBooks: ['You remember two of the titles, at night, for a month', 'You have enough to dust'],
};

export const CITY_ACTS: Record<string, Record<number, Act>> = {
  // the morning, and those who ask
  salutatio: { 0: 'toil', 1: 'gift', 2: 'stingy' },
  morning_crowd: { 3: 'toil' },
  favour_asked: { 0: 'gift', 1: 'stingy' },
  officium_loan: { 0: 'faithful', 1: 'stingy', 3: 'faithless' },
  tribules: { 0: 'gift', 2: 'stingy' },
  elder_pupil: { 0: 'toil', 1: 'idle' },
  protege_asks: { 1: 'idle' },
  debt_due: { 0: 'faithful', 2: 'reckon' },
  debtor_default: { 0: 'mercy', 1: 'gift', 2: 'cruel' },
  freedman_fortune: { 1: 'reckon' },
  operae: { 0: 'stingy', 2: 'gift' },
  acq_meet_poet: { 0: 'gift', 1: 'stingy' },
  acq_meet_centurion: { 0: 'gift' },
  acq_back_informer: { 0: 'corrupt' },
  acq_back_centurion: { 1: 'strain' },
  scaena_star: { 0: 'gift', 2: 'stingy' },
  // the courts
  trial_day: { 0: 'toil', 1: 'cruel', 3: 'charm' },
  trial_speech: { 0: 'page', 1: 'charm', 2: 'idle' },
  trial_witness: { 0: 'corrupt', 1: 'cruel' },
  trial_terms: { 0: 'yield', 1: 'anger', 2: 'swallow' },
  witness_theirs: { 0: 'toil', 1: 'corrupt', 2: 'cruel', 4: 'truth' },
  casus_causa: { 0: 'charm', 2: 'page' },
  // the canvass
  promise_ask: { 0: 'climb', 1: 'lie', 2: 'truth' },
  election_eve: { 0: 'rest', 1: 'corrupt', 2: 'strain', 3: 'lie' },
  canvass_escort: { 0: 'toil', 2: 'lie' },
  kin_stands: { 0: 'faithful', 2: 'corrupt', 4: 'stingy' },
  sodalitas: { 0: 'corrupt', 1: 'charm', 2: 'truth' },
  rc_endorse: { 0: 'toil', 1: 'idle' },
  rc_slander: { 0: 'anger', 1: 'swallow' },
  lustrum: { 0: 'truth', 1: 'lie', 2: 'corrupt' },
  // enemies
  feud_begins: { 0: 'brave', 1: 'swallow' },
  feud_dinner: { 0: 'charm', 1: 'page' },
  feud_informer: { 0: 'lie', 1: 'cruel' },
  rival_terms: { 0: 'swallow', 1: 'brave', 2: 'lie' },
  rival_invective: { 0: 'anger', 2: 'swallow' },
  altercatio: { 0: 'charm', 1: 'page', 2: 'anger', 3: 'swallow' },
  reditus_sale: { 0: 'gold', 1: 'refuseGold' },
  reditus_home: { 0: 'mercy', 1: 'cruel', 3: 'flight' },
  contio_called: { 0: 'charm', 1: 'charm', 2: 'flight' },
  // the market and the baths
  grain_famine: { 1: 'gold', 2: 'gift' },
  library_offer: { 0: 'books', 1: 'reckon', 2: 'noBooks' },
  letter: { 1: 'idle' },
  balneae_fur: { 0: 'strain', 1: 'stingy', 2: 'mercy' },
  balneae_veteranus: { 0: 'gift', 2: 'stingy' },
  balneae_cenipeta: { 1: 'swallow', 2: 'charm' },
  balneae_sermo: { 2: 'faithless' },
  casus_contio: { 0: 'charm' },
  familia_hire: { 1: 'mercy' },
  // the gods and the year
  prodigy: { 0: 'devout', 3: 'lie', 4: 'impious' },
  dream: { 1: 'devout', 2: 'impious' },
  fest_parentalia: { 0: 'devout' },
  parentalia_friends: { 0: 'devout', 2: 'impious' },
  fest_lupercalia: { 0: 'strain', 1: 'rest' },
  fest_megalesia: { 0: 'gift', 1: 'rest' },
  fest_saturnalia: { 0: 'gift', 1: 'folly', 2: 'rest' },
  compitalia: { 0: 'gift', 2: 'stingy' },
  october_horse: { 0: 'gift', 1: 'gift', 2: 'stingy' },
  elder_arbiter: { 2: 'toil' },
  matrons_intelligence: { 1: 'gift' },
  // those nearest to you (engine/sui.ts)
  near_asks: { 1: 'faithful', 2: 'truth', 3: 'cruel' },
  near_quarrel: { 0: 'swallow', 2: 'anger' },
  mater_basket: { 0: 'truth', 1: 'swallow', 2: 'cruel' },
  mater_name: { 0: 'gift', 1: 'reckon', 2: 'stingy' },
  mater_fever: { 0: 'mercy', 1: 'cruel', 2: 'folly' },
  mater_letter: { 0: 'faithful', 1: 'lie', 2: 'anger' },
  mater_end: { 0: 'charm', 1: 'gift', 2: 'cruel' },
  uxor_clay: { 0: 'yield', 1: 'reckon', 2: 'gold' },
  uxor_enemy: { 0: 'brave', 1: 'lie', 2: 'anger' },
  uxor_sold: { 0: 'folly', 1: 'truth', 2: 'reckon' },
  uxor_bad: { 0: 'truth', 1: 'stingy', 2: 'lie' },
  uxor_stamp: { 1: 'yield', 2: 'climb' },
  uxor_pit: { 0: 'charm', 2: 'anger' },
  filius_rooms: { 0: 'gift', 1: 'reckon', 2: 'stingy' },
  filius_mimic: { 0: 'charm', 1: 'stingy', 2: 'anger' },
  filius_offer: { 0: 'truth', 1: 'lie', 2: 'anger' },
  filius_rostra: { 0: 'charm', 1: 'lie', 2: 'page' },
  filius_clue: { 0: 'lie', 2: 'truth', 3: 'idle' },
  filius_table: { 0: 'brave', 1: 'swallow', 2: 'mercy', 3: 'anger', 4: 'flight' },
  filia_letters: { 0: 'faithful', 1: 'gift', 2: 'idle' },
  filia_box: { 0: 'faithful', 1: 'toil', 2: 'cruel' },
  filia_answer: { 0: 'faithful', 1: 'reckon', 2: 'yield' },
  filia_visit: { 0: 'toil', 1: 'reckon', 2: 'idle' },
  filia_bundle: { 0: 'truth', 1: 'page', 2: 'lie' },
  servus_chreste: { 0: 'gift', 1: 'reckon', 2: 'stingy' },
  servus_widow: { 0: 'mercy', 2: 'cruel' },
  servus_offer: { 0: 'gift', 1: 'lie', 2: 'gold' },
  servus_sold: { 0: 'mercy', 1: 'anger', 2: 'cruel' },
  servus_shop: { 0: 'faithful', 2: 'climb' },
  servus_chreste_comes: { 0: 'truth', 1: 'faithful', 2: 'flight' },
  tent_saving: { 0: 'gift', 1: 'truth', 2: 'charm' },
  tent_silver: { 0: 'brave', 1: 'gold', 2: 'faithless' },
  tent_wound: { 0: 'strain', 1: 'gift', 2: 'faithless' },
  mates_door: { 0: 'gift', 2: 'stingy' },
  mates_letter: { 0: 'faithful', 1: 'brave', 2: 'idle' },
  mates_story: { 0: 'lie', 1: 'truth', 2: 'swallow' },
  mates_last: { 0: 'faithful', 1: 'lie', 2: 'flight' },
};

/** How you talk, and how it sits with you: the tones of an answer in another man's house (engine/sermo.ts). */
export const TONE_STANCE: Record<string, Record<string, number>> = {
  kind: { generous: -2, wrathful: 2 }, firm: { calm: -2, craven: 2 }, frank: { honest: -2, deceitful: 2 },
  bold: { brave: -2, ambitious: -1, craven: 3 }, sly: { deceitful: -2, shrewd: -1, honest: 3 }, wry: { charismatic: -2, cynical: -2, pious: 1 },
};
