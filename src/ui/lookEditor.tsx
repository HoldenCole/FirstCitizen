// The face editor: one panel for the new-game screen and for any time during the game. Every part can be chosen or given
// back to blood and fashion ("As fashion has it"), which then changes with age, rank and the year.
import { useState } from 'preact/hooks';
import type { GameState, Look, Person } from '../engine/types';
import { Face, Modal } from './common';
import { castReady } from './castArt';
import { hash } from './coinSvg';
import { BEARDS, bloodOf, CLOTHS, DRESSES, EYES, faceIndex, fashion, HAIRS, HUES, MEN, setLook, SKINS, WALLS, WOMEN, yearsOld, type Swatch } from './looks';
import { store } from './store';

const any = <T,>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];

function Swatches({ list, value, onPick, over = [255, 255, 255] }: { over?: number[]; list: Swatch[]; value: string | number; onPick: (i: number, id: string) => void }) {
  return <div class="row">{list.map((x, i) => (
    <button type="button" key={x.id} class={`look-swatch ${value === x.id || value === i ? 'sel' : ''}`} style={{ background: `rgb(${x.rgb.map((v, k) => Math.round(v * over[k] / 255)).join(',')})` }} aria-label={x.name} aria-pressed={value === x.id || value === i} tabIndex={(value === x.id || value === i) || (!i && !list.some((y, k) => value === y.id || value === k)) ? 0 : -1} data-tip={x.name} onClick={() => onPick(i, x.id)} />
  ))}</div>;
}
function Choices({ list, value, auto, onPick }: { list: readonly (readonly [string, string])[]; value?: string; auto?: string; onPick: (v: string | undefined) => void }) {
  const now = list.find((x) => x[0] === auto)?.[1];
  return <div class="row">
    {auto && <button type="button" class={`btn small ${value ? '' : 'primary'}`} aria-pressed={!value} tabIndex={value ? -1 : 0} data-tip={now ? `Changes with age, rank and the year. Now: ${now.toLowerCase()}.` : undefined} onClick={() => onPick(undefined)}>As fashion has it</button>}
    {list.map(([id, name]) => <button type="button" key={id} class={`btn small ${value === id ? 'primary' : ''}`} aria-pressed={value === id} tabIndex={value === id || (!auto && !value && id === list[0][0]) ? 0 : -1} onClick={() => onPick(id)}>{name}</button>)}
  </div>;
}

export function LookEditor({ s, p, change, preview }: { s: GameState; p: Person; change: (x: Partial<Look>) => void; preview?: string }) {
  const female = p.gender === 'f', a = yearsOld(s, p), child = a < 14, l = p.look ?? {}, b = bloodOf(s, p), auto = fashion(s, p), face = faceIndex(s, p);
  const who = child ? (female ? 'g' : 'b') : female ? 'f' : 'm', dresses = DRESSES[female ? 'f' : 'm'], dress = l.dress ?? auto.dress, h = hash(p.id);
  const chance = () => change({ face: Math.floor(Math.random() * (female ? WOMEN : MEN)), skin: any([0, 1, 1, 1, 2, 2, 3, 4, 5]), eyes: any(EYES).id, hue: any(HUES.slice(0, 7)).id, hair: any(HAIRS[who])[0], beard: undefined, cloth: Math.floor(Math.random() * CLOTHS.length), wrap: Math.floor(Math.random() * CLOTHS.length), wall: Math.floor(Math.random() * WALLS.length) });
  const clear = () => change({ face: undefined, skin: undefined, eyes: undefined, hue: undefined, hair: undefined, beard: undefined, dress: undefined, cloth: undefined, wrap: undefined, wall: undefined, dyed: undefined });
  return (
    <div class="look-editor">
      <div class="look-side">
        <div class="portrait face big"><Face s={s} p={p} w={preview ? 170 : 190} /></div>
        <div class="row" style={{ justifyContent: 'center' }}>
          <button type="button" class="btn small" onClick={chance}>Surprise me</button>
          <button type="button" class="btn small" onClick={clear}>Leave to fate</button>
        </div>
      </div>
      <div>
        <div class="look-row"><h4>Face</h4>
          <div class="look-faces">{Array.from({ length: female ? WOMEN : MEN }, (_, i) => (
            <button type="button" key={i} class={i === face ? 'sel' : ''} aria-label={`Face ${i + 1}`} aria-pressed={i === face} onClick={() => change({ face: i })}><Face s={s} p={{ ...p, look: { ...l, skin: l.skin ?? b.skin, eyes: l.eyes ?? b.eyes, hue: l.hue ?? b.hue, face: i } }} w={56} close /></button>
          ))}</div>
        </div>
        <div class="look-row"><h4>Skin</h4><Swatches over={[232, 184, 154]} list={SKINS} value={l.skin ?? b.skin} onPick={(i) => change({ skin: i })} /></div>
        <div class="look-row"><h4>Eyes</h4><Choices list={EYES.map((x) => [x.id, x.name] as const)} value={l.eyes ?? b.eyes} onPick={(v) => change({ eyes: v })} /></div>
        {a >= 4 && <div class="look-row"><h4>Hair</h4><Choices list={HAIRS[who]} value={HAIRS[who].some((x) => x[0] === l.hair) ? l.hair : undefined} auto={auto.hair} onPick={(v) => change({ hair: v })} /></div>}
        <div class="look-row"><h4>Hair colour</h4><Swatches list={HUES} value={l.hue ?? b.hue} onPick={(_, id) => change({ hue: id })} />
          {a >= 38 && <label class="small look-dye"><input type="checkbox" checked={!!l.dyed} onChange={() => change({ dyed: !l.dyed })} /> Dye it, so the grey does not show</label>}
        </div>
        {who === 'm' && a >= 16 && <div class="look-row"><h4>Beard</h4><Choices list={BEARDS} value={l.beard} auto={auto.beard} onPick={(v) => change({ beard: v })} /></div>}
        {!child && <div class="look-row"><h4>Dress</h4><Choices list={dresses} value={l.dress} auto={auto.dress} onPick={(v) => change({ dress: v })} />
          {!female && dress === 'toga' && <div class="small muted" style={{ marginTop: 4 }}>The purple border comes with a praetorship, the wreath with a triumph.</div>}
        </div>}
        {(female || child || dress !== 'toga') && <div class="look-row"><h4>{female ? 'Stola' : 'Tunic'} colour</h4><Swatches list={CLOTHS} value={l.cloth ?? (female ? 1 + (h % 9) : h % 3 ? 0 : 7)} onPick={(i) => change({ cloth: i })} /></div>}
        {!child && (dress === 'palla' || dress === 'cloak') && <div class="look-row"><h4>{female ? 'Palla' : 'Cloak'} colour</h4><Swatches list={CLOTHS} value={l.wrap ?? (female ? 1 + ((h >>> 4) % 9) : 1)} onPick={(i) => change({ wrap: i })} /></div>}
        <div class="look-row"><h4>Background</h4><Swatches list={WALLS} value={l.wall ?? (h >>> 7) % 6} onPick={(i) => change({ wall: i })} /></div>
      </div>
    </div>
  );
}

/** the button on a person's card, for you and those of your house */
export function ChangeLook({ s, p }: { s: GameState; p: Person }) {
  const [open, setOpen] = useState(false);
  if (!castReady || !p.alive || !(p.familyId === s.playerFamilyId || p.id === s.people[s.playerId].spouseId)) return null;
  return <>
    <button class="btn small" onClick={() => setOpen(true)}>Change appearance</button>
    {open && <Modal wide onClose={() => setOpen(false)}>
      <h2 style={{ marginTop: 0 }}>{p.id === s.playerId ? 'Your appearance' : `How ${p.praenomen || p.nomen} looks`}</h2>
      <LookEditor s={s} p={p} change={(x) => { setLook(p, x); store.commit(); }} />
      <div class="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}><button class="btn primary" onClick={() => setOpen(false)}>Done</button></div>
    </Modal>}
  </>;
}
