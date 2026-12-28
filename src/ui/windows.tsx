// The game's own windows for a question, and for keeping, opening and carrying games: never the browser's prompt or confirm.
import { useState } from 'preact/hooks';
import { autosaveDamaged, autosaveText, deleteSlot, describeSave, exportSave, importSave, loadFromStorage, saveToSlot, SAVE_SLOTS, slotInfo, type GameState, type SlotInfo } from '../engine/game';
import { monthsFor } from '../data/world';
import { yearLabel } from '../engine/util';
import { Modal } from './common';
import { store, useStore } from './store';

/** A question the player must answer before something is done (store.ask). */
export function AskWindow() {
  const a = useStore().question;
  if (!a) return null;
  const shut = () => store.answer();
  return (
    <Modal onClose={shut} key={a.title}>
      <h2>{a.title}</h2>
      <div class="text">{a.text}</div>
      <div class="ask-foot">
        <button class="btn" onClick={shut}>{a.no ?? 'Not now'}</button>
        {a.alt && <button class="btn" onClick={() => { shut(); a.alt!.run(); }}>{a.alt.label}</button>}
        <button class={`btn ${a.grave ? 'grave' : 'primary'}`} onClick={() => { shut(); a.run(); }}>{a.yes}</button>
      </div>
    </Modal>
  );
}

const KEYS: [string, string, string][] = [
  ['End the month', 'Enter', 'X'],
  ['Answer an event', '1 to 9', 'the cross, then A'],
  ['Open a page', 'the number or letter beside its name', ''],
  ['The page before, the page after', '[ and ]', 'L1 and R1'],
  ['Move from one thing to the next', 'Tab', 'the cross or left stick'],
  ['Walk down a list, or along a row', 'the arrow keys', 'the cross or left stick'],
  ['Work what you stand on', 'Enter or Space', 'A'],
  ['Shut the window, go back', 'Escape', 'B'],
  ['Open the menu', 'Escape', 'Menu'],
  ['Read on down the page', 'Page Down', 'the right stick, L2 and R2'],
  ['Full screen', 'F', ''],
];
/** What each key and button does. */
export function KeysWindow({ onClose }: { onClose: () => void }) {
  return (
    <Modal onClose={onClose}>
      <h2>Keys and controller</h2>
      <table class="keys-table">
        <thead><tr><th></th><th>Keyboard</th><th>Controller</th></tr></thead>
        <tbody>{KEYS.map(([what, k, c]) => <tr key={what}><td>{what}</td><td>{k}</td><td>{c || <span class="muted">none</span>}</td></tr>)}</tbody>
      </table>
      <p class="small muted">A list or a slider under the controller turns with left and right.</p>
    </Modal>
  );
}

export const saveDate = (x: { year: number; month: number }): string => `${monthsFor(x.year)[x.month]} ${yearLabel(x.year)}`;
const lifeOf = (x: SlotInfo): string => `${x.name}, ${x.rank}, ${saveDate(x)}`;
export const freeSlot = (): string | undefined => SAVE_SLOTS.find((n) => !slotInfo(n));

/** Take up a game in place of the one in the autosave, saying whose it is. */
function takeUp(s: GameState) {
  store.setGame(s);
  store.toast(`You take up the life of ${lifeOf(describeSave(s))}.`, true);
}

/** Put a text on the clipboard, or into a file where there is none; then go on. */
function copyOut(text: string, then: () => void) {
  const file = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    a.download = 'first-citizen-damaged-save.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    then();
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => { store.toast('The damaged game is copied: paste it into a file to keep it.', true); then(); }, file); else file();
}

/** Do something that writes over the autosave, asking first if a life would be lost by it. */
export function overAutosave(what: string, yes: string, run: () => void) {
  if (store.game) store.saveNow();
  const old = loadFromStorage();
  if (!old && autosaveDamaged()) {
    store.ask({
      title: what,
      text: 'There is a game in the autosave that cannot be read: it is damaged, or a newer version of First Citizen made it. The other game takes its place there. Copy it first if you want to keep it for later.',
      yes, run,
      alt: { label: 'Copy it first', run: () => { copyOut(autosaveText(), run); } },
    });
    return;
  }
  if (!old || old.gameOver) { run(); return; }
  const free = freeSlot();
  store.ask({
    title: what,
    text: `${lifeOf(describeSave(old))} is in the autosave, and the other game takes its place there.${free ? '' : ' All six places are full: clear one first if you want to keep him.'}`,
    yes, run,
    alt: free ? { label: 'Keep him, and begin', run: () => { if (saveToSlot(old, free)) run(); else store.toast('This game could not be kept: the storage is full. Clear a place first, or copy its code.', true); } } : undefined,
  });
}

/** Six places to keep a game, and its code to carry elsewhere. `s` is the game in play, if there is one. */
export function SavesWindow({ s, onClose }: { s?: GameState; onClose: () => void }) {
  const [, again] = useState(0);
  const [code, setCode] = useState('');
  const [said, setSaid] = useState('');
  const [bad, setBad] = useState('');
  const refresh = () => again((n) => n + 1);
  const keep = (slot: string) => {
    setSaid(saveToSlot(s!, slot) ? `Kept in place ${slot}.` : 'This game could not be kept: the storage is full. Clear a place first, or copy the code below.');
    refresh();
  };
  const open = (slot: string) => {
    const g = loadFromStorage(slot);
    if (!g) { setSaid('What is in that place could not be read.'); return; }
    overAutosave('Open this game?', 'Open it', () => { takeUp(g); onClose(); });
  };
  const read = (text: string) => {
    let g: GameState;
    try { g = importSave(text.trim()); if (!g?.people?.[g.playerId]) throw new Error('not a game'); } catch { setBad('That code could not be read. Check that the whole of it is there, from its first letter to its last.'); return; }
    setBad('');
    overAutosave('Open this game?', 'Open it', () => { takeUp(g); onClose(); });
  };
  const toFile = () => {
    const d = describeSave(s!);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportSave(s!)], { type: 'text/plain' }));
    a.download = `first-citizen ${d.name} ${yearLabel(d.year)}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    setSaid('Saved as a file.');
  };
  const copy = () => {
    const c = exportSave(s!);
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(c).then(() => setSaid('The code is copied: paste it anywhere.'), toFile); else toFile();
  };
  return (
    <Modal onClose={onClose} wide>
      <h2>Saved games</h2>
      <p class="small muted">The game saves itself after every action, in one place. Keep a copy here before a great decision, or to have several lives in hand.</p>
      <div class="save-list">
        {SAVE_SLOTS.map((n) => {
          const x = slotInfo(n);
          return (
            <div class="save-row" key={n}>
              <span class="save-no">{n}</span>
              <span class="save-what">{x ? <><b>{x.name}</b>, {x.age}<span class="small muted">{x.rank} · {saveDate(x)}</span></> : <span class="muted">Empty</span>}</span>
              <span class="save-do">
                {s && !s.gameOver && <button class="btn small" onClick={() => (x ? store.ask({ title: 'Write over this game?', text: `${lifeOf(x)} is kept in place ${n}. He will be lost.`, yes: 'Write over it', grave: true, run: () => keep(n) }) : keep(n))}>{x ? 'Replace' : 'Save here'}</button>}
                {x && <button class="btn small primary" onClick={() => open(n)}>Open</button>}
                {x && <button class="btn small" onClick={() => store.ask({ title: 'Delete this game?', text: `${lifeOf(x)} will be lost for good.`, yes: 'Delete it', grave: true, run: () => { deleteSlot(n); setSaid(`Place ${n} is empty.`); refresh(); } })}>Delete</button>}
              </span>
            </div>
          );
        })}
      </div>
      {said && <p class="small" role="status">{said}</p>}
      <h3 style={{ marginTop: 18 }}>Carry a game elsewhere</h3>
      {s && <div class="row"><button class="btn small" onClick={copy}>Copy this game's code</button><button class="btn small" onClick={toFile}>Save it as a file</button></div>}
      <p class="small muted">Paste a code from another machine, or open the file it was saved in.</p>
      <textarea class="save-code" value={code} aria-label="Save code" onInput={(e) => { setCode((e.target as HTMLTextAreaElement).value); setBad(''); }} />
      {bad && <p class="small bad" role="alert">{bad}</p>}
      <div class="row">
        <button class="btn small primary" disabled={!code.trim()} onClick={() => read(code)}>Open the code</button>
        <label class="btn small file-btn">Open a file<input type="file" accept=".txt,text/plain" onChange={(e) => { const el = e.target as HTMLInputElement; const f = el.files?.[0]; el.value = ''; if (f) void f.text().then(read); }} /></label>
      </div>
    </Modal>
  );
}
