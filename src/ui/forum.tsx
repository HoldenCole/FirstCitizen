import { Fold } from './common';
import type { GameState, Person } from '../engine/types';
import { Who } from './character';
import { shownRuler } from '../engine/throneNews';
import { bioIn, figureByKey, interludeYear } from '../data/contemporaries';
import { SCENARIO_BY_ID } from '../data/scenarios';
import { factionName } from '../engine/senate';
import { rumours } from '../engine/rumours';
import { contemporaries, figureOf } from '../engine/contemporaries';
import { OFFICES } from '../data/offices';
import { age, yearLabel } from '../engine/util';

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
const times = (n: number): string => (n === 2 ? 'twice' : n === 3 ? 'three times' : n === 4 ? 'four times' : `${n} times`);
/** a man who has worn the purple is an emperor, not an "ex-first citizen" */
const officeWord = (o: string): string => (o === 'princeps' ? 'emperor' : OFFICES[o]?.name.toLowerCase() ?? o);

/** A bio is written for its scenario's year: within three years it still holds. */
function bioFresh(s: GameState, sc: string): boolean {
  const y = SCENARIO_BY_ID[sc]?.year ?? interludeYear(sc);
  return y !== undefined && Math.abs(s.year - y) <= 3 && !(s.flags.boyhood && s.year < y); // (his bio tells of what he has not done yet)
}
/** The bio's first sentence, or undefined once it is old news: "Consul this year" holds for that year alone, and so does what he or another man was planning then (R542). */
export function bioLine(s: GameState, key: string, bio: string): string | undefined {
  const f = figureByKey(key), sc = f ? bioIn(s, f).list : '';
  if (!bioFresh(s, sc)) return undefined;
  const past = s.year !== (SCENARIO_BY_ID[sc]?.year ?? interludeYear(sc));
  const line = bio.split(/(?<=[a-z\d)])\. /).find((x) => !past || !/\b(this|last|next) year\b|\bnow\b|\bis planning\b|\bmeans to\b/i.test(x));
  return line && `${line.replace(/\.$/, '')}.`;
}

/** Later on, say what the man has actually done in this game. */
function lateLine(s: GameState, p: Person): string {
  const held = [...new Set(p.offices.map((o) => o.office))].filter((o) => OFFICES[o]).sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b));
  const consulships = p.offices.filter((o) => o.office === 'consul').length;
  // the date of death is in the column beside: say what he did
  if (!p.alive && p.hist === 'caesar') return 'Was dictator for life.';
  if (!p.alive) return held.length ? `Was ${consulships > 1 && held[held.length - 1] !== 'princeps' ? `${times(consulships)} consul` : officeWord(held[held.length - 1])}.` : 'Held no office.';
  if (shownRuler(s)?.id === p.id) return `Rules the empire${consulships > 1 ? `; ${times(consulships)} consul` : ''}.`;
  // his highest office is in the column beside
  return `${factionName(s, p.faction)}${consulships > 1 ? `; ${times(consulships)} consul` : ''}${p.exiled ? '; in exile' : ''}.`;
}

/** The famous men of the age, with what they have done and what history expects of them. */
export function Contemporaries({ s }: { s: GameState }) {
  // the dead of a generation ago drop out of the list
  const men = contemporaries(s).filter((p) => p.alive || (p.deathYear ?? s.year) >= s.year - 15).sort((a, b) => Number(b.alive) - Number(a.alive) || a.birthYear - b.birthYear);
  if (!men.length) return null;
  return (
    <Fold id="men" name="Men of the age" note={`${men.filter((p) => p.alive).length} living`}><div class="card contemporaries">
      <div class="small muted">Real men of this time. History gave them careers, and they will try to have them; you may get in the way.</div>
      <table class="ladder-table">
        <tbody>
          {men.map((p) => {
            const f = { ...figureOf(p)!, bio: bioIn(s, figureOf(p)!).bio };
            const best = p.offices.reduce<string | undefined>((b, o) => (RANK.indexOf(o.office) > RANK.indexOf(b ?? '') ? o.office : b), undefined);
            const status = !p.alive ? `died ${p.deathYear !== undefined ? yearLabel(p.deathYear) : ''}` : shownRuler(s)?.id === p.id ? 'Emperor' : s.magistrates.pontifex_maximus?.includes(p.id) && (!p.currentOffice || p.currentOffice === 'pontifex_maximus') ? 'Pontifex Maximus' : p.currentOffice && OFFICES[p.currentOffice] ? `${OFFICES[p.currentOffice].name} now` : best ? (best === 'princeps' ? 'once emperor' : `ex-${officeWord(best)}`) : 'no office yet';
            return (
              <tr key={p.id} class={p.alive ? '' : 'muted'} data-tip={bioLine(s, f.key, f.bio) ? f.bio.split(/(?<=[a-z\d)])\. /).filter((x) => bioLine(s, f.key, x)).join('. ') : undefined}>
                <td><b><Who s={s} p={p} /></b>{p.alive && <span class="muted"> · {age(s, p)}</span>}</td>
                <td>{status}</td>
                <td class="small">{bioLine(s, f.key, f.bio) ?? lateLine(s, p)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div></Fold>
  );
}
