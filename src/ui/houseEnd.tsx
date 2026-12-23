// The last page of a house, on the full stage (R588): the hall with a face on the wall for each head it had and nobody in
// it, how he died and what his life came to, what is left of it, and where to go from here. A life that ends in another
// way (a martyr, the last emperor's Rome) has its own title on the same page.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import type { StageView } from '../engine/stage';
import { armyAge } from '../engine/battle';
import { cheatsUsed } from '../engine/cheats';
import { deathTold, lastPageText, lifeTold } from '../engine/lastPage';
import { isChristian } from '../engine/religionState';
import { MONTHS, monthsFor } from '../data/world';
import { age, houseHasMasks, yearLabel } from '../engine/util';
import { abroadLegacy } from '../engine/famaExterna';
import { legacyScore } from '../engine/family';
import { highPoints } from '../engine/highPoints';
import { legacyLines } from '../engine/legacyLines';
import { Modal } from './common';
import { LifeStrip } from './lifeStrip';
import { Procession } from './scenes';
import { Plate, Words } from './stage';
import { Annals, CopyText, WhatHappened } from './panels';
import { store } from './store';

/** What the picture of the empty hall is drawn from. */
export function endView(s: GameState): StageView {
  return {
    kind: 'death', step: 1, of: 1, title: '', place: '', us: [], them: [], against: '', tide: 0.5, unit: 'none', groups: [], says: '',
    look: { ground: 'plain', foe: 'tribes', age: armyAge(s), set: 'end', rite: houseHasMasks(s) ? 'noble' : isChristian(s) ? 'christian' : 'plain', winter: false, elephants: false, horse: false, woman: false, burns: false, year: s.year, heads: s.player.generation },
  };
}

export function HouseEnd({ s }: { s: GameState }) {
  const [page, setPage] = useState<'life' | 'annals' | 'true'>('life'), annals = page === 'annals', g = s.gameOver!, told = highPoints(s), dead = s.people[s.playerId], plain = !!g.cause && !g.title;
  const body = useRef<HTMLDivElement>(null);
  // the annals open above the button that asked for them, on a narrow page far above: go to where they begin
  useEffect(() => { if (page !== 'life') body.current?.querySelector('.st-text')?.scrollIntoView({ block: 'start' }); }, [page]);
  const left = legacyLines(s), abroad = abroadLegacy(s);
  return (
    <Modal size="stage">
      <div class="st st-death st-end">
        <Plate v={endView(s)} />
        <div class="st-foot">
          <div class="st-band">
            <div class="st-mid">
              <div class="st-place">{monthsFor(s.year)[s.month] ?? MONTHS[s.month]} {yearLabel(s.year)}</div>
              <h2>{g.title ?? 'The End of a House'}</h2>
              <p class="st-says">Legacy score: {legacyScore(s).toLocaleString()}</p>
              <p class="st-figure-words">Generations: {s.player.generation} · Triumphs: {s.player.triumphs} · Laws carried: {s.stats.lawsPassed} · Years played: {Math.round(s.stats.monthsPlayed / 12)}</p>
              {cheatsUsed(s) > 0 && <p class="st-figure-words">Cheats were used in this game ({cheatsUsed(s)}).</p>}
              {s.sflags.epitaph ? <p class="st-figure-words">On the stone by the road: “{s.sflags.epitaph}”</p> : null}
              {s.sflags.portrait ? <p class="st-figure-words">In the atrium his bust stands, {s.sflags.portrait}.</p> : null}
            </div>
          </div>
          <div class="st-body" ref={body}>
            <Words key={page}>
              {annals ? <Annals s={s} /> : page === 'true' ? <WhatHappened s={s} /> : <>
                {dead && <LifeStrip s={s} dead={dead} last={age(s, dead)} />}
                {plain && deathTold(s, g.cause!).split('\n\n').map((p, i) => <p key={i}>{p}</p>)}
                {dead && !dead.alive && lifeTold(s).map((p, i) => <p key={`l${i}`}>{p}</p>)}
                <p style={{ whiteSpace: 'pre-line' }}>{plain ? g.reason.replace(/^.*? died without an heir/, 'He left no heir') : g.reason}</p>
              </>}
            </Words>
            <Words cls="st-does">
              {left.length > 0 && <><h3>What he left</h3><ul>{left.map((l, i) => <li key={i}>{l}</li>)}</ul></>}
              {abroad.length > 0 && <><h3>His name abroad</h3><ul>{abroad.map((l, i) => <li key={i}>{l}</li>)}</ul></>}
              {told.length > 1 && <><h3>What the house remembers</h3><ul>{told.map((h, i) => <li key={i}>{h}</li>)}</ul></>}
              <Procession s={s} />
              <div class="st-ways">
                <button class="btn primary" data-first onClick={() => { store.saveNow(); store.wantsNew = true; store.setGame(undefined); }}>Begin a new house</button>
                <button class="btn small" onClick={() => setPage(annals ? 'life' : 'annals')}>{annals ? 'Close the annals' : 'Read the annals of the house'}</button>
                {s.noted?.length ? <button class="btn small" onClick={() => setPage(page === 'true' ? 'life' : 'true')}>{page === 'true' ? 'Back to his life' : 'What really happened'}</button> : null}
                <button class="btn small" onClick={() => { store.saveNow(); store.wantsNew = false; store.setGame(undefined); }}>Title</button>
                {dead && <CopyText text={() => lastPageText(s)} label="Copy this page as text" file="life.txt" />}
              </div>
            </Words>
          </div>
        </div>
      </div>
    </Modal>
  );
}
