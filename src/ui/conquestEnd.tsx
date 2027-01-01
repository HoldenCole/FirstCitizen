// Conquest: the menu of a war, and its end.
import { nextSkill, skilled } from '../engine/conquest/usus';
import { nameOf, worthOf } from '../engine/usus';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { doorOf } from '../engine/conquest/door';
import { homeDoor, type HomeDoor } from '../engine/conquest/domum';
import { isFirst } from '../engine/conquest/first';
import { noOther, seatOf, toWin } from '../engine/conquest/rules';
import { praises, unpack } from '../engine/conquest/save';
import { held, other, placeOf, shortOf, sideOf, war, type Conquest } from '../engine/conquest/state';
import { twistOf } from '../engine/conquest/twists';
import { Modal } from './common';
import { toFile } from './conquestKeep';
import { colours, PRAISE } from './conquestKit';
import { WarMap } from './conquestMap';
import { AsItWas, EndScene, Story } from './warEnd';
import { deedsOf } from './warStory';
import { nextWar } from './conquestDeeds';
import type { Letter } from '../engine/conquest/duxRoad';
import { DuxEnd } from './conquestDux';
import { Earned } from './conquestPraemia';
import { KeepPicture } from './conquestDuxPicture';
import { fromFile } from './conquestDuxKeep';
import { meant } from '../engine/conquest/strategy';
import { factumOf, codeOf, homeOf, isMade } from '../engine/conquest/factum';

export function Menu({ c, shut, leave, settings, open, more }: { /** what else can be done here (ui/conquestDuo.tsx) */ more?: ComponentChildren; c: Conquest; shut: () => void; leave: () => void; settings: () => void; /** says why, if it cannot be */ open: (c: Conquest) => string | void }) {
  const file = useRef<HTMLInputElement>(null), [code, setCode] = useState(''), [bad, setBad] = useState<string>(), take = (x: Conquest) => { const why = open(fromFile(x)); if (why) setBad(why); };
  return <Modal onClose={shut}><h2>{war(c).name}</h2><div class="cq-menu">
    {c.usus && !c.two ? <p class="cq-learned">You are {nameOf(skilled(c))}{skilled(c) ? `: ${worthOf(skilled(c), false)}` : ''}.{nextSkill(c) ? ` ${nextSkill(c)!.wins} ${nextSkill(c)!.wins === 1 ? 'victory' : 'victories'} more and you are ${nextSkill(c)!.name}.` : ''}</p> : null}<ol class="cq-rules"><li>One march a turn. An open town falls to whoever walks in.</li><li>Walls: storm them the turn after you come, or starve them.</li><li>No road of your own towns behind you: your men starve.</li>{!twistOf(c)?.watched && <li>The side with fewer ships must fight for every landing.</li>}{twistOf(c)?.say && <li>{twistOf(c)!.say}</li>}<li>Winter shuts the passes, and a march then costs one man in ten.</li><li>{c.level === 'easy' || war(c).clear ? 'You see all his armies.' : 'You see his armies a step from yours. Riders look farther.'} What he means to do, nobody shows you.</li>{twistOf(c)?.goal ? <li>{twistOf(c)!.goal!(c, c.me)}.</li> : <><li>You win with {toWin(c)} places, {placeOf(c, seatOf(c, other(c.me))).name} among them.</li><li>After turn {c.of} the side with more places wins. {c.two ? 'Even, whoever moved second.' : 'Even, he does.'}</li></>}<li>Who has no army, and no silver or walled town for another, has lost.</li></ol>
    <button class="btn primary" data-first onClick={shut}>Go on</button>
    <button class="btn" onClick={() => toFile(c, war(c).name)}>Save as a file</button>
    <button class="btn" onClick={settings}>Settings</button>
    {more}<button class="btn" onClick={leave}>Leave the war</button>
    <button class="btn" onClick={() => file.current?.click()}>Open a file</button><input ref={file} type="file" hidden accept=".txt,text/plain" onChange={(e) => { void (e.target as HTMLInputElement).files?.[0]?.text().then((t) => { const x = unpack(t); if (x) take(x); else setBad('That is not a war of Conquest.'); }); }} />
    <label class="cq-code"><span>Or paste a war</span><input value={code} placeholder="CONQUEST1:" onInput={(e) => { const t = (e.target as HTMLInputElement).value; setCode(t); const x = t.length > 40 ? unpack(t) : undefined; if (x) take(x); }} /></label>
    {bad && <p class="bad">{bad}</p>}
  </div></Modal>;
}
export function End({ c, leave, again, live, road, home, world }: { /** the known world, for whoever has just learned to make war (R795) */ world?: () => void; road?: (l: Letter, house: number) => void; c: Conquest; leave: () => void; again: () => void; /** the door into a life (engine/conquest/door.ts) */ live: () => void; /** ...and the one into the life of his house after it (domum.ts) */ home?: (d: HomeDoor) => void }) {
  const after = home && homeDoor(c), past = doorOf(homeOf(war(c))).past, won = c.won === c.me, t = c.tally, l = { war: c.war, me: c.me, level: c.level, turns: t.turns, bands: t.bands, lost: t.lost }, he = sideOf(c, other(c.me)).name;
  const top = useRef<HTMLDivElement>(null); useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  return <div class="cq cq-over" style={colours(war(c), c.me)} data-won={won ? 'yes' : 'no'} ref={top}>
    <EndScene c={c} />
    <div class="cq-last"><h1>{won ? 'The war is won' : 'The war is lost'}</h1>
      <p>{twistOf(c)?.told?.(c) ?? (c.how === 'army' ? won ? `${he} ${/^The /.test(he) ? 'have' : 'has'} no army left.` : noOther(c, c.me) : c.how === 'terms' ? won ? `${he} ${/^The /.test(he) ? 'have' : 'has'} asked for peace, and you have granted it.` : `You have taken his terms, with ${held(c, c.me).length} ${held(c, c.me).length === 1 ? 'place' : 'places'} left.` : c.how === 'end' ? `The seasons have run out: ${held(c, c.me).length} places to ${held(c, other(c.me)).length}.${held(c, c.me).length === held(c, other(c.me)).length ? ' An even count is his.' : ''}` : won ? `You hold ${placeOf(c, seatOf(c, other(c.me))).name}, and ${held(c, c.me).length} of the ${Object.keys(c.towns).length} places.` : `${placeOf(c, seatOf(c, c.me)).name} has fallen.`)}</p>
      <dl class="cq-sum">{([['Turns', t.turns], ['Battles won', t.won + t.lost ? `${t.won} of ${t.won + t.lost}` : 'none fought'], ['Places taken', t.taken], ['Bands wiped out', t.bands], ['Of theirs', t.hisBands]] as [string, string | number][]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {meant(c) && <p class="cq-hint">{meant(c)}</p>}
      {won && praises(l).length > 0 && <p class="cq-praise">Won {praises(l).map((p) => PRAISE[p]).join(', ')}.</p>}
      {won && <Earned />}
      {isMade(c.war) && <p class="cq-note">The code of this war: <b>{codeOf(factumOf(c.war)!)}</b></p>}
      <div class="row">{isFirst(c) && won ? <button class="btn primary" data-first data-back onClick={leave}>On to the great wars</button> : <button class="btn primary" data-first onClick={again}>Fight it again</button>}{after && <button class="btn" onClick={() => home(after)}>Live as your {after.as}</button>}{!(after && past) && <button class="btn" onClick={live}>{past ? 'Live in this age' : 'Live in this war'}</button>}{isFirst(c) && won ? <button class="btn" onClick={world ?? again}>{world ? 'Fight for the known world' : 'Fight it again'}</button> : <button class="btn" data-back onClick={leave}>{isMade(c.war) ? 'Make another war' : `Next: ${nextWar(c).name}`}</button>}<KeepPicture c={c} /></div>{c.dux && !c.dux.fell && !isFirst(c) && !isMade(c.war) && <p class="cq-hint">{shortOf(c.dux.name)} has fought this war. To fight it again, another man goes.</p>}</div>
    {c.dux && road && <DuxEnd c={c} go={road} />}
    <div class="ws-after"><WarMap c={c} quiet marks={deedsOf(c).map((d) => ({ at: d.at, won: d.won }))} /><Story c={c} /><AsItWas c={c} /></div>
  </div>;
}
