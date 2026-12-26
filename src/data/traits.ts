import type { StatKey } from '../engine/types';

export interface TraitDef {
  id: string;
  name: string;
  desc: string;
  stats?: Partial<Record<StatKey, number>>;
  opposite?: string;
  /** Modifies monthly stress gain from activity */
  stress?: number;
  /** Health modifier per year */
  health?: number;
  /** Visible only, gained during life rather than at birth */
  acquired?: boolean;
}

export const TRAITS: Record<string, TraitDef> = {
  ambitious: { id: 'ambitious', name: 'Ambitious', desc: 'Gains 1 influence every month. After 25, a month without office costs 1 stress until he has been high in the state. To give way or be beaten costs stress; to reach for more eases it.', opposite: 'content' },
  content: { id: 'content', name: 'Content', desc: 'Loses 2 stress every month. To give way or to do without eases him; to reach for a prize he does not need costs 4 stress.', opposite: 'ambitious', stress: -0.2 },
  honest: { id: 'honest', name: 'Honest', desc: 'Intrigue −2. To lie, to take a bribe or to break faith costs 6 or 7 stress, and some tricks are closed to him. A judge believes him a little sooner when he is accused.', stats: { intrigue: -2 }, opposite: 'deceitful' },
  deceitful: { id: 'deceitful', name: 'Deceitful', desc: 'Intrigue +3. To lie or to buy a man costs him nothing and eases him; to tell the plain truth or keep a hard promise costs stress.', stats: { intrigue: 3 }, opposite: 'honest' },
  brave: { id: 'brave', name: 'Brave', desc: 'Martial +2. To face danger eases him; to run, or to stand aside, costs 6 stress.', stats: { martial: 2 }, opposite: 'craven' },
  craven: { id: 'craven', name: 'Craven', desc: 'Martial −2, intrigue +1. To face danger costs 8 stress, and the most dangerous choices are closed to him; to slip away eases him.', stats: { martial: -2, intrigue: 1 }, opposite: 'brave' },
  diligent: { id: 'diligent', name: 'Diligent', desc: 'Stewardship +2, and a better chance to learn from every month of study. Long work eases him; to sit still costs 4 stress.', stats: { stewardship: 2 }, opposite: 'lazy' },
  lazy: { id: 'lazy', name: 'Lazy', desc: 'Stewardship −2, and a worse chance to learn from study. Loses 2 stress every month. Long work costs 4 stress; to let a thing be eases him.', stats: { stewardship: -2 }, opposite: 'diligent', stress: -0.2 },
  pious: { id: 'pious', name: 'Pious', desc: 'Learning +1. A better chance of a priesthood, and more comfort from sacrifice. To slight the gods costs 8 stress; to honour them eases him.', stats: { learning: 1 }, opposite: 'cynical' },
  cynical: { id: 'cynical', name: 'Cynical', desc: 'Intrigue +1. Starts in less favour with the gods. To call an omen nonsense eases him; to cover his head and pray costs stress.', stats: { intrigue: 1 }, opposite: 'pious' },
  greedy: { id: 'greedy', name: 'Greedy', desc: 'Stewardship +1. To take money eases him; to give it away, or to refuse it, costs 4 stress.', stats: { stewardship: 1 }, opposite: 'generous' },
  generous: { id: 'generous', name: 'Generous', desc: 'A feast wins him 3 more goodwill, and he gains 3 more clients whenever he takes some on. To give eases him; to refuse a man, to be hard, or to desert a friend costs 4 or 5 stress.', opposite: 'greedy' },
  wrathful: { id: 'wrathful', name: 'Wrathful', desc: 'Martial +1, oratory −1. To answer back, or to be hard, eases him; to swallow an insult costs 5 stress, and to forgive one costs 4.', stats: { martial: 1, oratory: -1 }, opposite: 'calm' },
  calm: { id: 'calm', name: 'Calm', desc: 'Intrigue +1. Loses 1.5 stress every month. To let an insult pass eases him; to shout or to be cruel costs 3 or 4 stress.', stats: { intrigue: 1 }, opposite: 'wrathful', stress: -0.15 },
  charismatic: { id: 'charismatic', name: 'Charismatic', desc: 'Oratory +3. Each day of canvassing counts for one more, and enemies at his table are reconciled 10% oftener. To stand up and win people over eases him; to prove a case from the page costs 3 stress.', stats: { oratory: 3 } },
  scholarly: { id: 'scholarly', name: 'Scholarly', desc: 'Learning +3. Books and proofs ease him; to play to a crowd, or to send a bookseller away, costs stress.', stats: { learning: 3 } },
  shrewd: { id: 'shrewd', name: 'Shrewd', desc: 'Stewardship +2, intrigue +1. To bargain eases him; to pay without counting costs 4 stress.', stats: { stewardship: 2, intrigue: 1 } },
  robust: { id: 'robust', name: 'Robust', desc: 'His risk of death each year is a tenth lower. Hard use of the body eases him; to lie in bed costs 3 stress.', opposite: 'sickly', health: 2 },
  sickly: { id: 'sickly', name: 'Sickly', desc: 'His risk of death each year is a fifth higher, and fevers find him about twice as often. Hard use of the body costs 5 stress; rest eases him.', opposite: 'robust', health: -4 },
  // acquired
  blind: { id: 'blind', name: 'Blind', desc: 'Has lost his sight in old age. Others read to him and lead him. Cannot seek a war command.', stats: { martial: -4, stewardship: -2 }, acquired: true },
  // what age takes (engine/oldAge.ts): each says what it stops and why
  dim_eyes: { id: 'dim_eyes', name: 'Failing Eyes', desc: 'Cannot make out a page. No reading without a secretary or a slave to read aloud.', stats: { learning: -2 }, acquired: true },
  deaf: { id: 'deaf', name: 'Hard of Hearing', desc: 'Misses what is said behind a hand, and most of what is said to his left.', stats: { intrigue: -2, oratory: -1 }, acquired: true },
  tremor: { id: 'tremor', name: 'Shaking Hands', desc: 'Cannot hold a pen or a rein steady. Not sent to an army or a province once it is known.', stats: { martial: -2, stewardship: -1 }, health: -1, acquired: true },
  short_breath: { id: 'short_breath', name: 'Short of Breath', desc: 'Stops on every stair. Cannot be heard from the Rostra or train at arms, and is not sent to an army or a province once it is known.', stats: { oratory: -2, martial: -2 }, health: -2, acquired: true },
  forgetful: { id: 'forgetful', name: 'Failing Memory', desc: 'Loses names, and the thread of a speech.', stats: { oratory: -1, intrigue: -1, learning: -1 }, health: -1, acquired: true },
  gouty: { id: 'gouty', name: 'Gouty', desc: 'Cannot bear a shoe on a bad day. Cannot train at arms, and is not sent to an army or a province once it is known.', stats: { martial: -2 }, health: -1, acquired: true },
  stoic: { id: 'stoic', name: 'Stoic', desc: 'Follower of the Porch. Stress weighs lightly.', stats: { learning: 1 }, stress: -0.25, acquired: true },
  epicurean: { id: 'epicurean', name: 'Epicurean', desc: 'Seeks tranquil pleasure, avoids politics.', stats: { learning: 1 }, stress: -0.15, acquired: true },
  veteran: { id: 'veteran', name: 'Veteran', desc: 'Has seen the battle line.', stats: { martial: 2 }, acquired: true },
  scarred: { id: 'scarred', name: 'Battle-scarred', desc: 'Wounds in front — a mark of honour in the Forum.', stats: { oratory: 1 }, acquired: true },
  famed_orator: { id: 'famed_orator', name: 'Famed Orator', desc: 'Crowds gather when they speak.', stats: { oratory: 2 }, acquired: true },
  drunkard: { id: 'drunkard', name: 'Drunkard', desc: 'Wine first, duty later.', stats: { stewardship: -2, intrigue: -1 }, health: -2, acquired: true },
  depressed: { id: 'depressed', name: 'Melancholic', desc: 'Black bile clouds the mind.', stats: { oratory: -2, stewardship: -1 }, acquired: true },
  imperator: { id: 'imperator', name: 'Imperator', desc: 'Hailed as Imperator by their legions.', stats: { martial: 1 }, acquired: true },
  augur: { id: 'augur', name: 'Augur', desc: 'Member of the college of augurs.', acquired: true },
  pontifex: { id: 'pontifex', name: 'Pontifex', desc: 'Member of the college of pontiffs.', acquired: true },
  xvvir: { id: 'xvvir', name: 'Quindecimvir', desc: 'One of the priests who keep the Sibylline Books.', acquired: true },
  epulo: { id: 'epulo', name: 'Epulo', desc: 'Member of the college that lays the sacred feast of Jupiter.', acquired: true },
};

/** A trait as it was called in this year: the keepers of the Sibylline Books were ten men until Sulla made them fifteen. */
export const traitWord = (t: string, year?: number): string => (t === 'xvvir' && year !== undefined && year < -81 ? 'Decemvir' : TRAITS[t]?.name ?? t);

export const BIRTH_TRAITS = Object.values(TRAITS).filter((t) => !t.acquired).map((t) => t.id);
