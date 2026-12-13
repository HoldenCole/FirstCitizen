import type { GameState } from '../engine/types';
import { rumours } from '../engine/rumours';
import { contemporaries, figureOf } from '../engine/contemporaries';
import { OFFICES } from '../data/offices';
import { age, shortName, yearLabel } from '../engine/util';

/** What men are saying in the Forum this month. */
export function ForumTalk({ s }: { s: GameState }) {
  return (
    <div class="card rumours">
      <h3>Talk in the Forum <span class="latin small">rumores</span></h3>
      <ul>
        {rumours(s).map((r, i) => <li key={i}>{r}</li>)}
      </ul>
    </div>
  );
}

const RANK = ['military_tribune', 'quaestor', 'tribune_plebs', 'aedile', 'praetor', 'consul', 'censor', 'pontifex_maximus', 'dictator', 'princeps'];

/** The famous men of the age, with what they have done and what history expects of them. */
export function Contemporaries({ s }: { s: GameState }) {
  const men = contemporaries(s).sort((a, b) => Number(b.alive) - Number(a.alive) || a.birthYear - b.birthYear);
  if (!men.length) return null;
  return (
    <div class="card contemporaries">
      <h3>Men of the Age <span class="latin small">viri illustres</span></h3>
      <div class="small muted">Real men of this time. History gave them careers, and they will try to have them; you may get in the way.</div>
      <table class="ladder-table">
        <tbody>
          {men.map((p) => {
            const f = figureOf(p)!;
            const best = p.offices.reduce<string | undefined>((b, o) => (RANK.indexOf(o.office) > RANK.indexOf(b ?? '') ? o.office : b), undefined);
            const status = !p.alive ? `died ${p.deathYear !== undefined ? yearLabel(p.deathYear) : ''}` : p.currentOffice && OFFICES[p.currentOffice] ? `${OFFICES[p.currentOffice].name} now` : best ? `ex-${OFFICES[best]?.name.toLowerCase() ?? best}` : 'no office yet';
            return (
              <tr key={p.id} class={p.alive ? '' : 'muted'} data-tip={f.bio}>
                <td><b>{shortName(p)}</b>{p.alive && <span class="muted"> · {age(s, p)}</span>}</td>
                <td>{status}</td>
                <td class="small">{f.bio.split('. ')[0].replace(/\.$/, '')}.</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
