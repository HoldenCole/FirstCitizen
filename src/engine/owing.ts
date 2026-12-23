// The day a civil war of the Republic breaks out, for a man who owes something to one of the two sides (R542): the rebel,
// or the great man whose man he is, or the one who stands for the Senate (Pompey in 49 BC). Read from the state only.
import type { GameState, Person } from './types';
import { ledger, myDynast, turns } from './dynastState';
import { regardOf, sharedLines, sharedWith } from './una';
import { age, player, shortName } from './util';

/** The two or three men this war is between, who are known to him. */
function between(s: GameState): Person[] {
  const l = [s.people[s.sflags.cwRebel ?? ''], myDynast(s), ...Object.values(s.people).filter((p) => p.alive && !p.exiled && (p.hist === 'pompey' || p.hist === 'pompey_m') && s.year >= -52 && s.year <= -48)];
  return [...new Set(l)].filter((p): p is Person => !!p?.alive && p.familyId !== s.playerFamilyId);
}
/** A paragraph for the choice he has to make; '' for a man who owes nothing to anyone in it. */
export function owesEither(s: GameState): string {
  if (!player(s)?.alive || s.player.soldier || age(s, player(s)) < 17) return '';
  const d = myDynast(s);
  const said = between(s).map((p) => {
    const things = sharedLines(s, p, 1), his = p.id === d?.id, n = ledger(s);
    if (!his && (!things || !sharedWith(s, p).some((x) => Math.abs(x.v) >= 8))) return '';
    const account = his ? `You are one of ${shortName(p)}'s men${n > 0 ? `, and he owes you ${turns(n)}` : n < 0 ? `, and you owe him ${turns(-n)}` : ', and the account between you stands even'}.` : `Then there is ${shortName(p)}.`;
    const eye = { loved: 'He has not written. He takes it that he need not.', neglected: 'He has written, in a secretary\'s hand, and the name at the top has been put in afterwards.', wronged: 'He will be looking to see which way you go, and will not be surprised.' }[regardOf(s, p)];
    return `${account} ${things} ${eye}`;
  }).filter(Boolean).slice(0, 2);
  return said.length ? `\n\n${said.join(' ')}` : '';
}
