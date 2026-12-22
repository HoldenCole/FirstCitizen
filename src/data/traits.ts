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
  ambitious: { id: 'ambitious', name: 'Ambitious', desc: 'Hungry for glory. More influence from deeds, more stress when idle.', opposite: 'content' },
  content: { id: 'content', name: 'Content', desc: 'At peace with their lot. Less stress, less drive.', opposite: 'ambitious', stress: -0.2 },
  honest: { id: 'honest', name: 'Honest', desc: 'Their word is good. Optimates and jurors trust them; scheming is harder.', stats: { intrigue: -2 }, opposite: 'deceitful' },
  deceitful: { id: 'deceitful', name: 'Deceitful', desc: 'A practised liar.', stats: { intrigue: 3 }, opposite: 'honest' },
  brave: { id: 'brave', name: 'Brave', desc: 'Fearless in the line and the Forum.', stats: { martial: 2 }, opposite: 'craven' },
  craven: { id: 'craven', name: 'Craven', desc: 'Avoids danger at almost any cost.', stats: { martial: -2, intrigue: 1 }, opposite: 'brave' },
  diligent: { id: 'diligent', name: 'Diligent', desc: 'Works tirelessly; studies pay off more.', stats: { stewardship: 2 }, opposite: 'lazy' },
  lazy: { id: 'lazy', name: 'Lazy', desc: 'Prefers the couch to the Curia.', stats: { stewardship: -2 }, opposite: 'diligent', stress: -0.2 },
  pious: { id: 'pious', name: 'Pious', desc: 'Devoted to the gods. Priesthoods favour them.', stats: { learning: 1 }, opposite: 'cynical' },
  cynical: { id: 'cynical', name: 'Cynical', desc: 'Sees the strings behind the omens.', stats: { intrigue: 1 }, opposite: 'pious' },
  greedy: { id: 'greedy', name: 'Greedy', desc: 'Money never stays long enough.', stats: { stewardship: 1 }, opposite: 'generous' },
  generous: { id: 'generous', name: 'Generous', desc: 'Free-handed with gifts; clients adore them.', opposite: 'greedy' },
  wrathful: { id: 'wrathful', name: 'Wrathful', desc: 'Quick to anger.', stats: { martial: 1, oratory: -1 }, opposite: 'calm' },
  calm: { id: 'calm', name: 'Calm', desc: 'Unshakeable composure.', stats: { intrigue: 1 }, opposite: 'wrathful', stress: -0.15 },
  charismatic: { id: 'charismatic', name: 'Charismatic', desc: 'Commands a room without trying.', stats: { oratory: 3 } },
  scholarly: { id: 'scholarly', name: 'Scholarly', desc: 'Lives among scrolls.', stats: { learning: 3 } },
  shrewd: { id: 'shrewd', name: 'Shrewd', desc: 'A head for numbers and men.', stats: { stewardship: 2, intrigue: 1 } },
  robust: { id: 'robust', name: 'Robust', desc: 'Rarely ill.', opposite: 'sickly', health: 2 },
  sickly: { id: 'sickly', name: 'Sickly', desc: 'Prone to fevers.', opposite: 'robust', health: -4 },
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
  xvvir: { id: 'xvvir', name: 'Quindecimvir', desc: 'One of the Fifteen who keep the Sibylline Books.', acquired: true },
  epulo: { id: 'epulo', name: 'Epulo', desc: 'Member of the college that lays the sacred feast of Jupiter.', acquired: true },
};

export const BIRTH_TRAITS = Object.values(TRAITS).filter((t) => !t.acquired).map((t) => t.id);
