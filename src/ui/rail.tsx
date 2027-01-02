// The column beside every page: the faces that matter to you now, what the calendar brings, and what this month has done.
// The whole day-book is on the Chronicle page.
import { useRef } from 'preact/hooks';
import type { GameState, Person } from '../engine/types';
import { age, player, shortName } from '../engine/util';
import { aemulus } from '../engine/aemulus';
import { upcoming, whenComing } from '../engine/calendar';
import { festivalOf } from '../engine/religionState';
import { currentHeir } from '../engine/family';
import { myDynast } from '../engine/dynastState';
import { patron } from '../engine/tiroPatronus';
import { nemesisHead } from '../engine/houses';
import { honosOf } from '../engine/honosState';
import { Portrait } from './common';
import { LogItem } from './logItem';
import { sideItems, type SideItem } from './logFold';
import { store } from './store';

/** how one of them stands to you, in a word or two */
export const warmth = (v: number): string => (v >= 60 ? 'devoted' : v >= 30 ? 'warm' : v >= 10 ? 'well disposed' : v > -10 ? 'cool' : v > -40 ? 'cold' : 'hostile');

export interface Near { p: Person; tie: string }
/** The people round the man of the house, closest first: no one twice. */
export function circle(s: GameState, max = 5): Near[] {
  const pc = player(s), out: Near[] = [];
  const add = (p: Person | undefined, tie: string) => { if (p?.alive && p.id !== s.playerId && !out.some((x) => x.p.id === p.id)) out.push({ p, tie }); };
  add(pc.spouseId ? s.people[pc.spouseId] : undefined, pc.gender === 'f' ? 'husband' : 'wife');
  add(patron(s), 'patron');
  const heir = currentHeir(s);
  add(heir, heir && heir.fatherId === s.playerId ? (heir.gender === 'f' ? 'daughter and heir' : 'son and heir') : 'heir');
  if (age(s, pc) < 30) add(pc.motherId ? s.people[pc.motherId] : undefined, 'mother');
  add(myDynast(s), 'your great man');
  add(s.player.friends?.map((id) => s.people[id]).find((p) => p?.alive), 'friend from boyhood');
  add(aemulus(s), 'rival');
  const mine = s.player.generation === 1 ? honosOf(s) : undefined; // in his first year in office, the man on the other side of the count
  const suitor = mine && mine.phase !== 'over' ? s.people[mine.foe] : undefined, head = nemesisHead(s);
  if (!s.pending.some((e) => e.eventId === 'intro_honos')) add([suitor, head].find((p) => p?.alive && !p.exiled), 'your enemy'); // one whom you have driven out of Rome is not at your door (R805)
  // a rival always has a place: he is why the rest matter
  if (out.length > max) { const foe = out.find((x) => x.tie === 'rival' || x.tie === 'your enemy'); return foe ? [...out.filter((x) => x !== foe).slice(0, max - 1), foe] : out.slice(0, max); }
  return out;
}

/** In the column a scene is its name and what was chosen; what it brought, with every number, is in the day-book (R904). */
const LONG = 150;
const short = (it: SideItem): SideItem => {
  if (it.fold) return it; const t = it.l.text, i = t.indexOf(' — '), head = i > 12 && t.slice(0, i).includes(': ') ? t.slice(0, i) : t;
  return { ...it, l: { ...it.l, text: head.length > LONG ? `${head.slice(0, head.lastIndexOf(' ', LONG)).replace(/[,;:(]$/, '')}…` : head } };
};
export function MonthLog({ s, title }: { s: GameState; title?: string }) {
  const seen = new Set<string>(), now = s.year * 12 + s.month;
  // this month and the one before it, or the last few things that happened in a quiet time
  const all = sideItems(s.log, 24).filter(({ l }) => !store.readAlready(l) && !/: your household (answered|saw to it)/.test(l.text)).slice(0, 14), fresh = all.filter(({ l }) => now - (l.year * 12 + l.month) <= 1);
  const list = (fresh.length ? fresh : all.slice(0, 4)).slice(0, 6).map(short);
  if (!list.length) return null;
  return (
    <section class="rail-part">
      <h3>{title ?? (fresh.length ? 'Of late' : 'Last recorded')}</h3>
      {list.map((it) => <LogItem it={it} seen={seen} key={it.key} />)}
      <p class="small rail-more"><button class="linkish" onClick={() => store.setTab('chronicle')}>The whole day-book</button></p>
    </section>
  );
}

/** The next festival of the year, and how many months off it is. */
export function nextFeast(s: GameState): { text: string; months: number } | undefined {
  for (let d = 0; d < 12; d++) { const f = festivalOf(s.year, (s.month + d) % 12); if (f) return { text: f, months: d }; }
  return undefined;
}

export function Rail({ s }: { s: GameState }) {
  const near = circle(s), feast = nextFeast(s), ahead = [...upcoming(s).slice(0, 4), ...(feast && !upcoming(s).some((c) => c.text.endsWith(feast.text)) ? [feast] : [])].sort((a, b) => a.months - b.months);
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box}>
      {near.length > 0 && (
        <section class="rail-part">
          <h3>Around you</h3>
          <ul class="rail-near">
            {near.map(({ p, tie }) => (
              <li key={p.id}><Portrait p={p} s={s} tiny />
                <button class="linkish" onClick={() => store.showPerson(p.id)}>{shortName(p)}</button>
                <span class="small muted">{tie}, {age(s, p)}{age(s, p) >= 7 ? `; ${warmth(p.opinion)}` : ''}</span></li>
            ))}
          </ul>
        </section>
      )}
      {ahead.length > 0 && (
        <section class="rail-part">
          <h3>Ahead</h3>
          <dl class="rail-ahead">{ahead.map((c, i) => <div key={i}><dt>{c.text.charAt(0).toUpperCase() + c.text.slice(1)}</dt><dd>{whenComing(c)}</dd></div>)}</dl>
        </section>
      )}
      <MonthLog s={s} />
    </div>
  );
}
