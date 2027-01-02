// Settings: the look and the size of the letters, sound, and how the outcome of what you do is shown.
import { DEFAULT_PREFS, TEXT_SIZES, store, useStore, type Prefs, type ShowMode } from './store';
import { canFill, toggleFull } from './keys';
import { Modal, Portrait } from './common';
import { castReady } from './castArt';
import { useEffect, useState } from 'preact/hooks';
import { getMusic, onSoundChange, play, setMusic } from './sound';
import { SCENE_KEYS, SCENE_LEVELS, sceneLevel, setSceneLevel } from '../engine/sceneRules';
import { DEFAULT_RULES, growthOf, rulesOf } from '../engine/rules';
import { GROWTHS, GROWTH_SAY, growthTip, type Growth } from '../engine/usus';
import type { GameState, RuleLevel } from '../engine/types';
import { SCENE_TEXT } from './sceneText';
import { GROWTH_NAME, RULE_TEXT } from './rulesText';
import { PlayTable } from './playTable';

const MODES: { v: ShowMode; label: string; desc: string }[] = [
  { v: 'window', label: 'Window', desc: 'A window you close with Continue.' },
  { v: 'note', label: 'Note', desc: 'A note in the corner that fades. Click it to dismiss.' },
  { v: 'quiet', label: 'None', desc: 'Nothing pops up. Your stats change and the Chronicle records it.' },
];
const TIMES: { v: number; label: string }[] = [{ v: 3, label: 'Short' }, { v: 6, label: 'Normal' }, { v: 12, label: 'Long' }, { v: 0, label: 'Until clicked' }];
const PLACES: { v: Prefs['notePlace']; label: string }[] = [{ v: 'bottom-right', label: 'Bottom right' }, { v: 'top-right', label: 'Top right' }, { v: 'bottom-left', label: 'Bottom left' }, { v: 'top-center', label: 'Top centre' }];
const PRESETS: { label: string; desc: string; p: Partial<Prefs> }[] = [
  { label: 'Every result in a window', desc: 'Read everything, close each one.', p: { results: 'window', events: 'window', notices: true } },
  { label: 'Short ones as notes', desc: 'The short result of an action is a note that fades; a long one, and what comes of an event, is told in a window. This is how the game begins.', p: { results: 'note', events: 'window', longAsWindow: true, notices: true } },
  { label: 'All notes', desc: 'Nothing to close, everything in notes.', p: { results: 'note', events: 'note', longAsWindow: false, notices: true } },
  { label: 'Silent', desc: 'No pop-ups at all; read the Chronicle when you like.', p: { results: 'quiet', events: 'quiet', notices: false } },
];

// the speaker's slider can set any volume: light the nearest of the three buttons
const nearestVolume = (v: number): number => [0.3, 0.6, 1].reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));

function Seg<T extends string | number>({ value, opts, onPick, disabled }: { value: T; opts: { v: T; label: string; desc?: string }[]; onPick: (v: T) => void; disabled?: boolean }) {
  return (
    <div class={`seg ${disabled ? 'off' : ''}`}>
      {opts.map((o) => (
        <button class={`btn small ${o.v === value ? 'primary' : ''}`} key={String(o.v)} disabled={disabled} aria-pressed={o.v === value} data-tip={o.desc} onClick={() => onPick(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

/** The player and those nearest him in both styles, one above the other, to compare. */
function CompareRow({ s }: { s: GameState }) {
  const me = s.people[s.playerId];
  const near = [me.id, me.spouseId, me.fatherId, me.motherId, ...me.childrenIds, ...Object.values(s.families).map((f) => f.headId)];
  const shown = [...new Set(near)].map((id) => (id ? s.people[id] : undefined)).filter((x) => x?.alive).slice(0, 4);
  return <>{(['cast', 'paint', 'coin'] as const).map((k) => <div class="portrait-row" key={k}>{shown.map((x) => <Portrait key={x!.id} p={x!} s={s} style={k} />)}</div>)}</>;
}

export function SettingsWindow({ onClose }: { onClose: () => void }) {
  const st = useStore();
  const p = st.prefs;
  const set = (x: Partial<Prefs>) => store.setPrefs(x);
  const anyNotes = p.results === 'note' || p.events === 'note' || p.notices;
  const [music, setMusicShown] = useState(getMusic);
  const [full, setFull] = useState(() => !!document.fullscreenElement);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  useEffect(() => onSoundChange(() => setMusicShown(getMusic())), []);
  return (
    <Modal onClose={onClose}>
      <h2>Settings</h2>
      <p class="small muted">These hold for every life you play on this machine.</p>

      <h3>The look</h3>
      <table class="set-table"><tbody>
          <tr>
            <th>Colours<div class="small muted">Pale stone by daylight, or a dark room by lamplight.</div></th>
            <td><Seg value={p.theme} opts={[{ v: 'light', label: 'Light' }, { v: 'dark', label: 'Dark' }]} onPick={(v) => set({ theme: v })} /></td>
          </tr>
          <tr>
            <th>Letters<div class="small muted">The size of the text everywhere.</div></th>
            <td><Seg value={p.textSize} opts={TEXT_SIZES.map((v) => ({ v, label: `${v}%` }))} onPick={(v) => set({ textSize: v })} /></td>
          </tr>
          <tr>
            <th>Movement<div class="small muted">Drifting clouds, sliding windows, flying votes.</div></th>
            <td><Seg value={p.still ? 1 : 0} opts={[{ v: 0, label: 'Moving' }, { v: 1, label: 'Still' }]} onPick={(v) => set({ still: v === 1 })} /></td>
          </tr>
          <tr>
            <th>Good and bad<div class="small muted">For eyes that do not part red from green: blue and orange, with a mark beside them.</div></th>
            <td><Seg value={p.marks ? 1 : 0} opts={[{ v: 0, label: 'Green and red' }, { v: 1, label: 'Blue and orange' }]} onPick={(v) => set({ marks: v === 1 })} /></td>
          </tr>
          {canFill() && <tr>
            <th>Full screen<div class="small muted set-key">The key F does the same.</div></th>
            <td><Seg value={full ? 1 : 0} opts={[{ v: 1, label: 'Full screen' }, { v: 0, label: 'Window' }]} onPick={(v) => { if ((v === 1) !== full) void toggleFull(); }} /></td>
          </tr>}
          {castReady && <tr>
            <th>Portraits<div class="small muted">How the people of the game are shown.</div></th>
            <td>
              <Seg value={p.portraits} opts={[{ v: 'cast', label: 'Engraved', desc: 'As they look, at their age and in the fashion of the year, cut on a plate like the scenes.' }, { v: 'paint', label: 'Painted', desc: 'The same faces, smooth and in full colour.' }, { v: 'coin', label: 'Coins', desc: 'In profile, struck in bronze, silver or gold.' }]} onPick={(v) => set({ portraits: v })} />
              {st.game && <CompareRow s={st.game} />}
            </td>
          </tr>}
      </tbody></table>

      <h3>Sound</h3>
      <table class="set-table"><tbody>
          <tr>
            <th>Sound<div class="small muted">A lyre for events, a page turned for the month, a horn for battles and triumphs.</div></th>
            <td><Seg value={p.sound ? 1 : 0} opts={[{ v: 1, label: 'On' }, { v: 0, label: 'Off' }]} onPick={(v) => { set({ sound: v === 1 }); if (v === 1) play('event'); }} /></td>
          </tr>
          <tr>
            <th>Volume</th>
            <td><Seg value={nearestVolume(p.volume)} opts={[{ v: 0.3, label: 'Soft' }, { v: 0.6, label: 'Normal' }, { v: 1, label: 'Loud' }]} onPick={(v) => { set({ volume: v }); play('coin'); }} disabled={!p.sound} /></td>
          </tr>
          <tr>
            <th>Music<div class="small muted">Quiet music beneath the game: a drum in war, a lament in mourning, a tune for each people.</div></th>
            <td><Seg value={music ? 1 : 0} opts={[{ v: 1, label: 'On' }, { v: 0, label: 'Off' }]} onPick={(v) => setMusic(v === 1)} disabled={!p.sound} /></td>
          </tr>
      </tbody></table>

      <h3>What you play yourself</h3>
      <p class="small muted">Whatever you do not play is settled at once, at the same odds. Each thing can still be settled while you play it.</p>
      <PlayTable />
      <table class="set-table"><tbody>
          <tr>
            <th>The pointing hand<div class="small muted">Shows each thing of war once, when it first turns up.</div></th>
            <td><Seg value={p.showHow ? 1 : 0} opts={[{ v: 1, label: 'On' }, { v: 0, label: 'Off' }]} onPick={(v) => set({ showHow: v === 1 })} /></td>
          </tr>
      </tbody></table>

      <h3>What you are told, and how</h3>
      <div class="set-presets">
        {PRESETS.map((x) => (
          <button class="btn small" key={x.label} data-tip={x.desc} onClick={() => set(x.p)}>{x.label}</button>
        ))}
      </div>
      <table class="set-table"><tbody>
          <tr>
            <th>Windows<div class="small muted">Few: your household sees to small things, and tells you in a line.</div></th>
            <td><Seg value={p.fewWindows ? 1 : 0} opts={[{ v: 1, label: 'Few' }, { v: 0, label: 'As they come' }]} onPick={(v) => set({ fewWindows: v === 1 })} /></td>
          </tr>
          <tr>
            <th>Pages in the list<div class="small muted">A few: four to begin with, and one more each month of a first life.</div></th>
            <td><Seg value={p.pages === 'few' ? 1 : 0} opts={[{ v: 1, label: 'A few' }, { v: 0, label: 'All' }]} onPick={(v) => set({ pages: v === 1 ? 'few' : 'all' })} /></td>
          </tr>
          <tr>
            <th>Long tellings<div class="small muted">Every window with all its words. Otherwise the rest stands behind “More”.</div></th>
            <td><Seg value={p.longTellings ? 1 : 0} opts={[{ v: 0, label: 'Off' }, { v: 1, label: 'On' }]} onPick={(v) => set({ longTellings: v === 1 })} /></td>
          </tr>
          <tr>
            <th>Actions, decisions and the Senate<div class="small muted">Training, pleading a case, a speech, a betrothal… What you do on the page of actions is answered there, under its own line, where a note is asked for.</div></th>
            <td><Seg value={p.results} opts={MODES} onPick={(v) => set({ results: v })} /></td>
          </tr>
          <tr>
            <th>Event outcomes<div class="small muted">What came of your choice, told in the same window, or in a note at the edge of the page. The event itself always asks.</div></th>
            <td><Seg value={p.events} opts={MODES} onPick={(v) => set({ events: v })} /></td>
          </tr>
          <tr>
            <th>What a choice will do<div class="small muted">In words, a choice says how much it changes, and keeps what the other will think of it for when you point at it. In figures, all of it stands in the line. Chances and money keep their figures either way, and what happened is always counted afterwards.</div></th>
            <td><Seg value={p.effects} opts={[{ v: 'words', label: 'In words' }, { v: 'figures', label: 'In figures' }]} onPick={(v) => set({ effects: v })} /></td>
          </tr>
          <tr>
            <th>Long results in a window<div class="small muted">In note mode, a result of several sentences still opens a window.</div></th>
            <td><Seg value={p.longAsWindow ? 1 : 0} opts={[{ v: 1, label: 'Yes' }, { v: 0, label: 'No' }]} onPick={(v) => set({ longAsWindow: v === 1 })} disabled={p.results !== 'note' && p.events !== 'note'} /></td>
          </tr>
          <tr>
            <th>Small notices<div class="small muted">Purchases, repairs, amendments. Warnings (a failed save) always show.</div></th>
            <td><Seg value={p.notices ? 1 : 0} opts={[{ v: 1, label: 'Show' }, { v: 0, label: 'Hide' }]} onPick={(v) => set({ notices: v === 1 })} /></td>
          </tr>
          <tr>
            <th>The turn of the month<div class="small muted">A page with the month's name when it brought news. Any key or click goes on.</div></th>
            <td><Seg value={p.monthPage ? 1 : 0} opts={[{ v: 1, label: 'Show' }, { v: 0, label: 'Hide' }]} onPick={(v) => set({ monthPage: v === 1 })} /></td>
          </tr>
          <tr>
            <th>Notes on the sources<div class="small muted">A line under a scene that names the ancient writer it comes from.</div></th>
            <td><Seg value={p.sources ? 1 : 0} opts={[{ v: 1, label: 'Show' }, { v: 0, label: 'Hide' }]} onPick={(v) => set({ sources: v === 1 })} /></td>
          </tr>
          <tr>
            <th>Notes stay<div class="small muted">Longer notes stay a little longer.</div></th>
            <td><Seg value={p.noteSecs} opts={TIMES} onPick={(v) => set({ noteSecs: v })} disabled={!anyNotes} /></td>
          </tr>
          <tr class="set-place">
            <th>Notes appear</th>
            <td><Seg value={p.notePlace} opts={PLACES} onPick={(v) => set({ notePlace: v })} disabled={!anyNotes} /></td>
          </tr>
          <tr>
            <th>Notes at once</th>
            <td><Seg value={p.noteStack} opts={[{ v: 1, label: '1' }, { v: 3, label: '3' }, { v: 5, label: '5' }]} onPick={(v) => set({ noteStack: v })} disabled={!anyNotes} /></td>
          </tr>
      </tbody></table>

      {st.game && <SceneSettings />}

      <div class="row" style={{ justifyContent: 'space-between', marginTop: 12 }}>
        <div class="row">
          <button class="btn small" onClick={() => { store.report('Train at Arms', 'You are harder and quicker than last month. +1 Martial.'); store.toast('Bought a vineyard for 12,000 denarii.'); store.emit(); }}>Show an example</button>
          <button class="btn small ghost" onClick={() => set(DEFAULT_PREFS)}>Restore defaults</button>
        </div>
        <button class="btn primary" onClick={onClose}>Done</button>
      </div>
    </Modal>
  );
}

/** How often the routine scenes come on their own, for this game (engine/sceneRules.ts; saved with the game). */
function SceneSettings() {
  const st = useStore();
  const g = st.game!;
  const pace = rulesOf(g).pace, luck = rulesOf(g).chance ?? 'normal';
  const setPace = (v: RuleLevel) => { g.rules = { ...(g.rules ?? DEFAULT_RULES), pace: v }; store.commit(); };
  return (
    <>
      <h3 style={{ marginTop: 16 }}>Scenes that come on their own</h3>
      <p class="small muted">For this game, saved with it. The routine scenes marked with an action can always be opened by choice.</p>
      <table class="set-table">
        <tbody>
          <tr>
            <th>Chance scenes<div class="small muted">{RULE_TEXT.pace.desc(pace)}</div></th>
            <td><Seg value={pace} opts={[{ v: 'low' as RuleLevel, label: 'Fewer' }, { v: 'normal' as RuleLevel, label: 'Normal' }, { v: 'high' as RuleLevel, label: 'More' }]} onPick={setPace} /></td>
          </tr>
          <tr>
            <th>Chance<div class="small muted">{RULE_TEXT.chance.desc(luck)}</div></th>
            <td><Seg value={luck} opts={[{ v: 'low' as RuleLevel, label: 'Few' }, { v: 'normal' as RuleLevel, label: 'Usual' }, { v: 'high' as RuleLevel, label: 'Many' }]} onPick={(v) => { g.rules = { ...(g.rules ?? DEFAULT_RULES), chance: v }; store.commit(); }} /></td>
          </tr>
          <tr>
            <th>{GROWTH_NAME}<div class="small muted">{growthTip(growthOf(g))}</div></th>
            <td><Seg value={String(growthOf(g))} opts={GROWTHS.map((x) => ({ v: String(x), label: GROWTH_SAY[x] }))} onPick={(v) => { g.rules = { ...(g.rules ?? DEFAULT_RULES), usus: Number(v) as Growth }; store.commit(); }} /></td>
          </tr>
          <tr>
            <th>When you are young<div class="small muted">{g.flags.stagesOn ? 'From sixteen to twenty the list opens a few things at a time, as you meet the people for them.' : 'Everything that a grown man can do is on the list from sixteen.'}</div></th>
            <td><Seg value={g.flags.stagesOn ? 'on' : 'off'} opts={[{ v: 'on', label: 'By stages' }, { v: 'off', label: 'All at once' }]} onPick={(v) => { if (v === 'on') g.flags.stagesOn = 1; else delete g.flags.stagesOn; store.commit(); }} /></td>
          </tr>
          {SCENE_KEYS.map((k) => {
            const row = SCENE_TEXT[k];
            return (
              <tr key={k}>
                <th>{row.name}<div class="small muted">{row.desc}</div></th>
                <td><Seg value={sceneLevel(g, k)} opts={SCENE_LEVELS.map((v) => ({ v, label: row.levels[v].label, desc: row.levels[v].tip }))} onPick={(v) => { setSceneLevel(g, k, v); store.commit(); }} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
