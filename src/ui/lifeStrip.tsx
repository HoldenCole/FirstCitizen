// The faces of one life in a row, from the toga of manhood to the last year, and beside them the one who comes after:
// shown when the house passes to an heir, and on the last page of all.
import type { GameState, Person } from '../engine/types';
import { addYears, age, shortName } from '../engine/util';
import { Portrait } from './common';

/** the ages a finished life is shown at: as a youth, in his strength, in middle age, and at the end */
export function agesOf(last: number): number[] {
  if (last < 16) return [last];
  return [...[16, 30, 45, 60].filter((a) => a <= last - 6), last];
}

/** the same man as he was at that age, with what he had held by then; the laurel belongs to his last picture */
function asHeWas(s: GameState, p: Person, a: number, last: number): { s: GameState; p: Person } {
  const year = addYears(p.birthYear, a);
  return a === last ? { s, p } : { s: { ...s, year, flags: { ...s.flags, [`triumphs_${p.id}`]: 0 } }, p: { ...p, alive: true, deathYear: undefined, offices: p.offices.filter((o) => o.year <= year), currentOffice: undefined } as Person };
}

export function LifeStrip({ s, dead, last, heir }: { s: GameState; dead: Person; last: number; heir?: Person }) {
  return (
    <div class="life-strip" role="img" aria-label={`${shortName(dead)} through his life${heir ? `, and ${shortName(heir)}, who follows him` : ''}`}><div>
      {agesOf(last).map((a) => {
        const x = asHeWas(s, dead, a, last);
        return <figure key={a}><Portrait p={x.p} s={x.s} /><figcaption>{a === last ? `died at ${a}` : a}</figcaption></figure>;
      })}
      {heir && <figure class="heir"><Portrait p={heir} s={s} /><figcaption>you, {age(s, heir)}</figcaption></figure>}
    </div></div>
  );
}
