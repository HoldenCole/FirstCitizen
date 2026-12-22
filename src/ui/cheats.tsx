import { useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { CHEATS, CHEAT_OFFICES, cheatsUsed, grantOffice, grantOfficeBlocked, runCheat, type Cheat } from '../engine/cheats';
import { OFFICES } from '../data/offices';
import { leastAge } from '../engine/elections';
import { player } from '../engine/util';
import { Modal } from './common';
import { store } from './store';
import { vignetteFor } from './vignettes';

const GROUPS: Cheat['group'][] = ['Purse and name', 'Body and mind', 'Career', 'The Republic', 'Time'];

export function CheatMenu({ s, onClose }: { s: GameState; onClose: () => void }) {
  const [last, setLast] = useState<string>('');
  const [armed, setArmed] = useState(cheatsUsed(s) > 0);
  const act = (text: string) => { setLast(text); store.commit(); };
  if (!armed) {
    return (
      <Modal onClose={onClose}>
        <div class="vignette" aria-hidden="true" dangerouslySetInnerHTML={{ __html: vignetteFor('🎲', s.year) ?? '' }} />
        <h2>Cheats</h2>
        <div class="text">Cheats let you try the late game, test an idea, or rescue a house fortune has abandoned. A save that uses them is marked as cheated for good, in the menu and on its final legacy.</div>
        <div class="opts">
          <button class="btn primary" onClick={() => setArmed(true)}>Open the cheats</button>
          <button class="btn" onClick={onClose}>Back</button>
        </div>
      </Modal>
    );
  }
  return (
    <Modal onClose={onClose} wide>
      <h2>Cheats</h2>
      <p class="small muted">Used {cheatsUsed(s)} time{cheatsUsed(s) === 1 ? '' : 's'} in this game. Each one is noted in the Chronicle.</p>
      {last && <div class="result cheat-result">{last}</div>}
      {GROUPS.map((g) => (
        <div key={g} class="cheat-group">
          <h3>{g}</h3>
          <div class="cheat-grid">
            {CHEATS.filter((c) => c.group === g).map((c) => {
              const why = c.blocked?.(s) ?? null;
              return (
                <button key={c.id} class="btn cheat" disabled={!!why} data-tip={why ?? c.desc} onClick={() => act(runCheat(s, c.id))}>
                  {c.name}
                </button>
              );
            })}
            {g === 'Career' && CHEAT_OFFICES.map((o) => (
              <button key={o} class="btn cheat" disabled={!!grantOfficeBlocked(s, o)} data-tip={grantOfficeBlocked(s, o) ?? `Enter ${OFFICES[o].name} in your record as if you had held it, so the next step is open (you are made at least ${leastAge(s, player(s), o, undefined, true) + 1} if younger).`} onClick={() => act(grantOffice(s, o))}>
                Former {OFFICES[o].name.toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div style={{ textAlign: 'center', marginTop: 12 }}><button class="btn primary" onClick={onClose}>Return to Rome</button></div>
    </Modal>
  );
}
