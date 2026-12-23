// Tolls on the road: a venture through a foreign people's lands (data/trades.ts `route`) may be held halfway by that
// people's own toll-men, a moment of the venture (engine/fortune.ts venture_moment, kind 'tolls'; Round 426). The
// Aeduan chief who bought the river tolls of the Arar from his council and doubled them (Caesar, Gallic War 1.18), where
// Roman traders lived at Cabillonum (7.42, 7.90); the Veneti, who held the few harbours of the Ocean coast and took a
// toll from every ship that used that sea (3.8), and after their fall the Britons' own heavy duties on what crossed to
// Gaul (Strabo 4.5.3); the pepper of Muziris in the kingdom of Caelobothras (Pliny, Natural History 6.104–106); the
// traders who lived at a German king's court beyond the Danube for the right to trade there (Tacitus, Annals 2.62). The
// player can pay what they ask, write to the court (its regard for him counts, and a guest-friend there more), or, a
// senator, have Rome remind them who it is, which they do not forget. A people at war with Rome shuts the road
// outright (commerce.ts routeOdds), so its toll-men are not met.
import type { GameState } from './types';
import { POWER_DEFS, powerExists } from '../data/powers';
import { atWarWithRome, foreignOf, foreignView } from './foreignState';
import { clamp } from './rng';
import { partnerVerb } from './commerce';

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);

/** The effects (the hints read these): the toll is a tenth of the stake. */
export const TOLLS = {
  pay: 0.1, payOdds: 0.1,
  write: 0.35, writeFriend: 0.25, writeWin: 0.12, writeLose: -0.1, writeDelay: 2, writeRegard: 2,
  senInf: -3, senOdds: 0.15, senAtt: -3,
} as const;

/** The people a venture's road crosses stand this year and are not at war with Rome. */
export function tollsOn(s: GameState, id: string | undefined): boolean {
  const def = id ? POWER_DEFS[id] : undefined;
  return !!def && !!id && powerExists(def, s.year) && !s.foreign?.[id]?.gone && !atWarWithRome(s, id);
}

/** The chance a letter to their court frees the cargo: 35%, their regard for you ÷ 200, +25% with a guest-friend
 *  there; between 10% and 85%. */
export function writeOdds(s: GameState, id: string | undefined): number {
  const f = id ? foreignView(s, id) : undefined;
  return clamp(TOLLS.write + (f?.you ?? 0) / 200 + (f?.friend ? TOLLS.writeFriend : 0), 0.1, 0.85);
}

/** "the Gauls" for a road's people. */
export const tollPeople = (id: string | undefined): string => (id && POWER_DEFS[id]?.people) || 'the road\'s keepers';

/** Their regard for you, or their attitude to Rome, moves (while they stand): the words. */
export function tollNudge(s: GameState, id: string | undefined, field: 'you' | 'attitude', d: number): string {
  if (!id || !tollsOn(s, id)) return '';
  const f = foreignOf(s, id);
  const before = field === 'you' ? (f.you ?? 0) : f.attitude;
  const after = clamp(before + d, -100, 100);
  if (field === 'you') f.you = after;
  else f.attitude = after;
  const who = tollPeople(id).replace(/^the /, 'The ');
  return `${who}' ${field === 'you' ? 'regard for you' : 'attitude to Rome'} ${sg(after - before)}`;
}

const cap = (t: string) => t.replace(/^./, (x) => x.toUpperCase());

/** What the partner writes, by the road and the age. */
export function tollText(s: GameState, id: string | undefined, partner: string, carrier: string): string {
  const P = cap(partner), w = partnerVerb(partner, 'writes', 'write');
  switch (id) {
    case 'gauls':
      return `${P} ${w} from Cabillonum on the Arar, where the Roman traders live among the Aedui: the chief who bought the river tolls from his council has doubled them for Roman wine, and his men have chained ${carrier} to the bank until he is paid.`;
    case 'britons':
      return s.year < -56
        ? `${P} ${w} from the mouth of the Liger: the Veneti, who hold the few harbours of the Ocean coast, take a toll from every ship that uses that sea, and they have brought ${carrier} into their harbour until it pays.`
        : `${P} ${w} from the British shore: the king who holds the harbour will not let the tin go across to Gaul until his duty is paid, and he names the duty himself.`;
    case 'india':
      return `${P} ${w} from Muziris: the king's officers have sealed the pepper in the warehouse until the king's share is weighed out, and the monsoon that is to bring ${carrier} home will not wait for them.`;
    case 'germans':
      return `${P} ${w} from beyond the Danube: a king's men have stopped the amber at a river crossing, and the king wants his present before the wagons go on. The Roman traders who live at his court say he always does.`;
    default:
      return `${P} ${w} that ${tollPeople(id)} on the road have stopped ${carrier} until a toll is paid.`;
  }
}
