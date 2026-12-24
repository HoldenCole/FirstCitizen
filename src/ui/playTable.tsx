// The page of settings where each kind of game is played or settled, in a life and in Conquest (ui/playing.ts): two columns of
// plain words, the chosen one underlined.
import { store } from './store';
import { BATTLES, choose, chooseAll, chooseWar, CITY, groupWay, WARS, wayIn, wayInWar, type Way } from './playing';
import './playTable.css';

const Pick = ({ of, now, set }: { of: string; now?: Way; set: (v: Way) => void }) => <span class="pw-two" role="group" aria-label={of}>
  {([['play', 'Play'], ['settle', 'Settle']] as const).map(([v, t]) => <button key={v} class={now === v ? 'on' : ''} aria-pressed={now === v} onClick={() => set(v)}>{t}</button>)}
</span>;
const inWar = (k: string): k is (typeof WARS)[number][0] => WARS.some(([w]) => w === k);

export function PlayTable() {
  const p = store.prefs, set = (x: Parameters<typeof store.setPrefs>[0]) => store.setPrefs(x);
  return <div class="pw">
    <div class="pw-row pw-head" aria-hidden="true"><span /><b>In a life</b><b>In Conquest</b></div>
    <div class="pw-row pw-all pw-war"><b>All battles</b><Pick of="All battles, in a life" now={groupWay(p, 'battles')} set={(v) => set(chooseAll(p, 'battles', v))} /><Pick of="All battles, in Conquest" now={groupWay(p, 'war')} set={(v) => set(chooseAll(p, 'war', v))} /></div>
    {BATTLES.map(([k, t]) => <div class="pw-row pw-war" key={k}><span>{t}</span><Pick of={`${t}, in a life`} now={wayIn(p, k)} set={(v) => set(choose(p, k, v))} />
      {inWar(k) ? <Pick of={`${t}, in Conquest`} now={wayInWar(p, k)} set={(v) => set(chooseWar(p, k, v))} /> : <i>when you go down into it</i>}</div>)}
    <div class="pw-row pw-wars"><span>Wars you command</span><span class="pw-two" role="group" aria-label="Wars you command">
      {([['months', 'Month by month'], ['ask', 'Ask me'], ['map', 'On the map']] as const).map(([v, t]) => <button key={v} class={(p.wars ?? 'months') === v ? 'on' : ''} aria-pressed={(p.wars ?? 'months') === v} onClick={() => set({ wars: v })}>{t}</button>)}</span></div>
    <div class="pw-row pw-wars"><span>Show the enemy's next move</span><span class="pw-two" role="group" aria-label="Show the enemy's next move">
      {([[false, 'No'], [true, 'Yes']] as const).map(([v, t]) => <button key={t} class={(p.foeShown ?? false) === v ? 'on' : ''} aria-pressed={(p.foeShown ?? false) === v} onClick={() => set({ foeShown: v })}>{t}</button>)}</span></div>
    <div class="pw-row pw-all"><b>All of the city</b><Pick of="All of the city" now={groupWay(p, 'city')} set={(v) => set(chooseAll(p, 'city', v))} /></div>
    {CITY.map(([k, t]) => <div class="pw-row" key={k}><span>{t}</span><Pick of={t} now={wayIn(p, k)} set={(v) => set(choose(p, k, v))} /></div>)}
  </div>;
}
