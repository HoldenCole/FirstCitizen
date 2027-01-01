// A day at the Circus, played (engine/quadrigae.ts, R723). Above, the track from your seat: between two laps the teams stand
// before you in their order, and in a lap they really go round. Under it a line for each team, with what can be seen of it
// and what the crowd pays; under that, what you can do with the team you have chosen. One thing a lap.
import { apOf } from '../engine/puncta';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { ACTIONS, actionBlocked } from '../engine/actions';
import { caesarNow } from '../engine/circus';
import { barAct, before, closeCircus, coName, companies, driver, fallOf, foeMan, handNow, held, known, KNOWN, LAPS, lapWith, MARKS, myTeam, offers, openCircus, orderOf, pays, planWord, saleOf, SAY_WAY, settleRace, staleDay, wear, windWord, type Act, type Day, type Sign } from '../engine/quadrigae';
import { caesarInRome } from '../engine/presence';
import { shortName, wearsPurple } from '../engine/util';
import { barrierArt, carArt, cloth, coShort, crowdArt, farArt, gateX, nearArt, place, sheetOf, waitX, wreckArt, where, type Lap } from './circusArt';
import { Face, facesShown, Modal } from './common';
import { coins } from './coins';
import { Facts } from './factList';
import { readResult } from './facts';
import { lastBy, typing } from './keys';
import { trySample } from './sample';
import { play } from './sound';
import { store } from './store';
import { plays } from './playing';

const pct = (x: number): string => `${Math.round(x * 100)}%`, num = (n: number): string => Math.round(n).toLocaleString('en-US');
const still = (): boolean => document.documentElement.hasAttribute('data-still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const LAP_MS = 2900;

/** Whether the window belongs to the Circus. */
export function atCircus(s: GameState): boolean {
  if (s.gameOver) return false;
  if (staleDay(s)) closeCircus(s);
  return !!s.circus?.day;
}
/** The action opens the day itself, if he is to play it. */
export function toCircus(s: GameState): boolean {
  const a = ACTIONS.find((x) => x.id === 'go_races')!;
  if (!plays('race') || s.circus?.day || actionBlocked(s, a)) return false;
  s.player.actionsLeft -= apOf(s, a); openCircus(s); play('horn'); store.commit(); return true;
}

function useTall(): boolean { const q = '(max-width: 720px)', [t, set] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return t; }

/** what anybody can see of him now, the most telling first: two things at most */
function seen(s: GameState, d: Day, i: number, few: boolean): string {
  const t = d.teams[i], out: string[] = []; if (t.out !== undefined) return 'down';
  if (d.phase === 'over') return ''; if (!d.lap) return i === myTeam(s, d) ? 'yours' : '';
  if (t.wheel === 2) out.push('wheel shaking');
  if (t.next.post === 'foul' && t.next.at !== undefined) out.push(`eyes on ${driver(s, d.teams[t.next.at]).name}`);
  if (t.hit === 'fouled') out.push('driven wide');
  if (t.hit === 'spent') out.push('blown'); else if (foaming(d, i)) out.push('foaming');
  if (t.did?.go === 'whip') out.push('whip out'); else if (t.did?.go === 'hold') out.push('reins tight');
  if (t.did?.post === 'cut') out.push('hugs the post'); else if (t.did?.post === 'wide') out.push('swings wide');
  return out.slice(0, few ? 1 : 2).join(', ') || 'steady';
}
const foaming = (d: Day, i: number): boolean => d.lap > 0 && d.teams[i].wind < 100 - 12 * d.lap - 9;

function Track({ s, d, tall, pick, on, run }: { s: GameState; d: Day; tall: boolean; pick: number; on: (i: number) => void; run: { n: number; from: number[]; done: () => void } | undefined }) {
  const g = useMemo(() => sheetOf(tall, d.teams.length), [tall, d.teams.length]), box = useRef<SVGSVGElement>(null), of = d.teams.length, pr = s.princepsId ? s.people[s.princepsId] : undefined, cz = pr && pr.id !== s.playerId && wearsPurple(s, pr) && caesarInRome(s, pr);
  const cos = d.teams.map((t) => driver(s, t).co), names = d.teams.map((t) => driver(s, t).name), key = names.join();
  const back = useMemo(() => farArt(g, d.y, !!cz), [g]), mid = useMemo(() => barrierArt(g, d.y), [g]), front = useMemo(() => crowdArt(g), [g]), sand = useMemo(() => nearArt(g), [g]);
  const cars = useMemo(() => d.teams.map((_, i) => carArt(cos[i], i)), [key]);
  const top = Math.max(...d.teams.filter((t) => t.out === undefined).map((t) => t.x)), xs = d.teams.map((t, i) => (d.lap ? waitX(g, top - t.x) : gateX(g, i, of)));
  const car = useRef<(SVGGElement | null)[]>([]), tags = useRef<(SVGTextElement | null)[]>([]), far = useRef<SVGGElement>(null), near = useRef<SVGGElement>(null);
  /** the light things of a team follow it: its name does not turn over with it */
  const put = (i: number, x: number, y: number, k: number, f: number, isNear: boolean, fell = false) => {
    const el = car.current[i]; if (!el) return;
    el.querySelector('.cg-car')!.setAttribute('transform', place({ x, y, k, f, near: isNear })); el.querySelector('.cg-wreck')?.setAttribute('transform', `translate(${Math.round(x)} ${Math.round(y)}) scale(${k.toFixed(3)})`); el.classList.toggle('fell', fell); const tag = tags.current[i]; if (tag) { tag.style.display = isNear && !fell ? '' : 'none'; tag.setAttribute('transform', `translate(${Math.round(x - 30 * k)} ${Math.round(y - 58 * k)})`); }
    el.classList.toggle('far', !isNear);
    const home = isNear ? near.current! : far.current!; if (el.parentNode !== home) { const after = isNear ? [...home.children].find((c) => Number((c as SVGGElement).dataset.i) > i) : undefined; home.insertBefore(el, after ?? null); }
  };
  const rest = () => d.teams.forEach((t, i) => { const el = car.current[i]; if (!el) return; const down = t.out !== undefined; el.style.display = down && t.out !== d.lap ? 'none' : ''; if (down) tags.current[i]!.style.display = 'none'; if (down) { const p = where(g, i, of, { from: xs[i], to: xs[i], turn: 'even', falls: true }, 1); put(i, p.x, p.y, p.k, 1, true, true); } else put(i, xs[i], where(g, i, of, { from: xs[i], to: xs[i], turn: 'even' }, 0).y, g.k, 1, true); });
  useLayoutEffect(() => {
    if (!run) { rest(); return; }
    const laps: Lap[] = d.teams.map((t, i) => ({ from: run.from[i] ?? xs[i], to: xs[i], turn: t.did?.post === 'cut' ? 'cut' : t.did?.post === 'wide' ? 'wide' : 'even', falls: t.out === d.lap }));
    let id = 0, t0 = 0, dead = false; box.current!.dataset.run = '1';
    const step = (now: number) => {
      if (dead) return; if (!t0) t0 = now; const t = Math.min(1, (now - t0) / LAP_MS);
      d.teams.forEach((x, i) => { if (x.out !== undefined && x.out !== d.lap) return; const p = where(g, i, of, laps[i], t), q = laps[i].falls ? where(g, i, of, laps[i], 1) : undefined, there = q && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) < 1; put(i, p.x, p.y, p.k, p.f, p.near, !!there); });
      if (t < 1) id = requestAnimationFrame(step); else run.done();
    };
    id = requestAnimationFrame(step);
    return () => { dead = true; cancelAnimationFrame(id); if (box.current) delete box.current.dataset.run; };
  }, [run?.n, d.lap, g, key]);
  return (
    <div class="cg-track"><svg ref={box} viewBox={`0 0 ${g.W} ${g.H}`} preserveAspectRatio="xMidYMax slice" data-laps={d.lap} data-wait={d.lap ? undefined : 'gate'} role="group" aria-label="The track" style={{ '--cg-type': `${g.type}px` }}>
      <g dangerouslySetInnerHTML={{ __html: back }} /><g ref={far} /><g dangerouslySetInnerHTML={{ __html: mid }} /><g dangerouslySetInnerHTML={{ __html: sand }} />
      <g ref={near}>
        {d.teams.map((t, i) => <g key={i} data-i={i} ref={(el) => { car.current[i] = el as SVGGElement | null; }} class={`cg-team${i === pick ? ' on' : ''}${t.did?.go === 'whip' ? ' whip' : t.did?.go === 'hold' ? ' tight' : ''}${foaming(d, i) ? ' foam' : ''}${t.wheel === 2 ? ' crack' : ''}${t.out !== undefined && !run ? ' down' : ''}`} onClick={() => on(i)}>
          <g class="cg-car" dangerouslySetInnerHTML={{ __html: cars[i] }} />{t.out === d.lap && <g class="cg-wreck" dangerouslySetInnerHTML={{ __html: wreckArt(cos[i]) }} />}</g>)}
      </g>
      {names.map((x, i) => <text key={i} ref={(el) => { tags.current[i] = el; }} class={`cg-name${i === pick ? ' on' : ''}`} onClick={() => on(i)}>{x}</text>)}
      <g dangerouslySetInnerHTML={{ __html: front }} />
    </svg></div>
  );
}

const SIGNS: [Sign, string][] = [['hold', 'Hold them back'], ['cut', 'Take the inside'], ['foul', 'Cut him off'], ['whip', 'Drive them, now']];
interface Do { id: string; name: string; terms: string; why?: string | null; go: () => void }

export function CircusWindow({ s }: { s: GameState }) {
  const d = s.circus!.day!, tall = useTall(), [pick, setPick] = useState(() => Math.max(0, myTeam(s, d) >= 0 ? myTeam(s, d) : d.teams.findIndex((t) => driver(s, t).co === d.cheer)));
  const [run, setRun] = useState<{ n: number; from: number[]; done: () => void }>(), top = useRef<HTMLDivElement>(null), g = sheetOf(tall, d.teams.length), man = driver(s, d.teams[pick]), t = d.teams[pick], busy = !!run, coin = d.nuts ? 'nuts' : s.year < -211 ? 'quadr.' : 'den.';
  useEffect(() => { top.current?.closest<HTMLElement>('.modal')?.focus({ preventScroll: true }); }, []);
  const done = (kind?: 'coin' | 'good' | 'bad') => { if (kind) play(kind); store.commit(); };
  /** one thing, and round they go */
  const act = (a: Act) => {
    if (busy) { setRun(undefined); return; }
    const lead = Math.max(...d.teams.filter((x) => x.out === undefined).map((x) => x.x)), from = d.teams.map((x, i) => (d.lap ? waitX(g, lead - x.x) : gateX(g, i, d.teams.length))), money = d.net;
    if (!lapWith(s, a)) return;
    play(a.k === 'bet' || a.k === 'sell' ? 'coin' : 'choose');
    const end = () => { setRun(undefined); if (d.phase === 'over') play(d.net > 0 || (d.net === 0 && money === 0 && driver(s, d.teams[d.first!]).co === d.cheer) ? 'victory' : 'defeat'); };
    if (still()) end(); else setRun({ n: d.lap, from, done: end });
    store.commit();
  };
  const sum = (n: number): string => (d.nuts ? num(n) : coins(n)); // in the coin of the year, as his purse is (R835)
  const settle = () => { setRun(undefined); settleRace(s); done('good'); };
  const leave = () => { closeCircus(s); if (store.sample) store.setGame(undefined); else store.commit(); };

  const over = d.phase === 'over' && !busy, mine = myTeam(s, d), foe = foeMan(s, d), list: Do[] = [];
  if (d.phase === 'cloth') { for (const c of companies(s.year)) list.push({ id: c, name: `Wear ${c === 'white' ? 'white' : c}`, terms: `${coName(c).replace('the', 'The')}, for life`, go: () => { wear(s, c); setPick(Math.max(0, d.teams.findIndex((x) => driver(s, x).co === c))); done('good'); } }); list.push({ id: 'none', name: 'Wear no colour', terms: 'You are here for the horses', go: () => { wear(s); done(); } }); }
  else if (d.phase === 'before') for (const o of offers(s, d, pick)) list.push({ id: o.k, name: o.name, terms: `${o.odds !== undefined ? `${pct(o.odds)}${/^[a-z]/.test(o.terms) ? '' : '.'} ` : ''}${o.terms}`, why: o.why, go: () => { before(s, o.k, pick); done('coin'); } });
  else if (d.phase === 'run') {
    const add = (id: string, name: string, terms: string, a: Act) => { const why = barAct(s, d, a); list.push({ id, name, terms: why ?? terms, why, go: () => act(a) }); }, p = pays(s, d, pick), h = held(d, pick);
    if (pick !== mine) add('watch', `Watch ${man.name}`, 'His wind, his wheels, his next lap', { k: 'watch', t: pick });
    add('bet', `Put ${sum(d.unit)} on ${man.name}`, `${sum(d.unit * p)} back if he wins: ${pct(d.odds[pick])}, they say`, { k: 'bet', t: pick });
    if (h.stake && t.out === undefined) add('sell', `Sell your bet on ${man.name}`, `${sum(saleOf(d, pick))} ${coin} now, for ${sum(h.stake)} laid`, { k: 'sell', t: pick });
    if (mine >= 0 && pick === mine) { const m = d.teams[mine], hand = handNow(man, s.year), f = (post: 'even' | 'cut' | 'foul') => pct(fallOf(hand, m.wheel === 1 ? 0 : m.wheel, { go: 'run', post })), next = m.next.post === 'cut' ? f('cut') : f('even');
      const terms: Record<Sign, string> = { hold: `A length lost, wind saved. Falls ${f('even')}`, cut: `Gains at the post. Falls ${f('cut')}`, foul: `The other loses two lengths. Falls ${f('foul')}`, whip: `Two lengths, a quarter of their wind. Falls ${next}` };
      for (const [k, name] of SIGNS) add(k, name, terms[k], { k: 'sign', how: k }); }
  }
  const go: Do | undefined = d.phase === 'before' ? { id: 'sit', name: 'Take your place', terms: '', go: () => { before(s, 'sit', pick); done(); } } : d.phase === 'run' ? { id: 'shout', name: d.lap ? 'Shout for them' : 'Let the gates open', terms: d.shouts < 3 ? 'stress −1' : '', go: () => act({ k: 'shout' }) } : undefined;

  const keys = useRef({ list, go, busy, over, leave, stop: () => setRun(undefined) }); keys.current = { list, go, busy, over, leave, stop: () => setRun(undefined) };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || document.querySelectorAll('.modal').length > 1) return;
      const k = keys.current, i = /^[1-9]$/.test(e.key) ? Number(e.key) - 1 : -1, btn = !!(e.target as HTMLElement | null)?.closest?.('button');
      if (k.busy && (i >= 0 || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); k.stop(); return; }
      if (i >= 0 && k.list[i]) { e.preventDefault(); if (!k.list[i].why) k.list[i].go(); }
      else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !k.over && (!btn || (e.target as HTMLElement).closest('.cg-line'))) { e.preventDefault(); setPick((p) => { const n = d.teams.length, q = (p + (e.key === 'ArrowLeft' ? n - 1 : 1)) % n; if (lastBy() !== 'pointer') top.current?.querySelector<HTMLElement>(`.cg-line[data-i="${q}"]`)?.focus({ preventScroll: true }); return q; }); }
      else if (e.key === 'Enter' && (!btn || (e.target as HTMLElement).closest('.cg-line.on'))) { e.preventDefault(); if (k.over) k.leave(); else k.go?.go(); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [d]);

  const order = orderOf(d.teams), where1 = (i: number) => order.indexOf(i) + 1, cz = caesarNow(s), wager = d.foe?.wager;
  const about = [`${s.year - man.born}, ${num(man.wins - (busy && d.first !== undefined && driver(s, d.teams[d.first]) === man ? 1 : 0))} wins`, `${man.horse}${s.year - man.foaled > 10 ? ', past his best,' : s.year - man.foaled < 6 ? ', still young,' : ''} leads his team`];
  const way = known(man) ? `He ${SAY_WAY[man.way]}.` : man.seen ? `You are still learning how he drives (${Math.min(man.sure, KNOWN)} of ${KNOWN}).` : d.lap || busy ? 'You have not seen him drive before today.' : 'You have never seen him drive.';
  const eye = t.out !== undefined ? 'He is out of it.' : t.eye === d.lap && pick !== mine && d.phase !== 'over' ? `His horses are ${windWord(t.wind, d.lap)}. He means to ${planWord(s, d, t.next)}.` : pick === mine ? `Your horses are ${windWord(t.wind, d.lap)}.${d.phase === 'over' ? '' : ` He means to ${planWord(s, d, t.next)}.`}` : t.eye !== undefined ? `${t.eye ? `After lap ${t.eye}` : 'At the stables'} his horses were ${windWord(t.saw!, t.eye)}.` : '';
  const say = busy ? '' : d.phase === 'cloth' ? 'Every man on the benches wears a colour. Which is yours?' : d.says.length ? `${d.says.slice(-2).join('. ')}.`.replace(/\.\.$/, '.') : d.phase === 'before' ? 'There is time for one thing before the race.' : !d.lap ? 'They are at the gates.' : `${driver(s, d.teams[order[0]]).name} leads.`;
  const w = d.first !== undefined ? driver(s, d.teams[d.first]) : undefined, year = s.year;
  return (
    <Modal size="stage">
      <div class={`cg${tall ? ' cg-tall' : ''}`} ref={top} data-over={over ? '1' : undefined}>
        <div class="cg-head">
          <h2>The Circus</h2>
          <span class="cg-laps">{d.phase === 'run' || busy ? (d.lap < LAPS ? `lap ${busy ? d.lap : d.lap + 1} of ${LAPS}` : 'the last lap') : d.great ? 'Eight teams today' : ''}</span>
          {foe && d.foe && d.phase !== 'cloth' && <span class={`cg-foe${over ? (order.indexOf(d.foe.t) > 0 ? ' lost' : '') : ''}`}>{facesShown() && <Face p={foe} s={s} w={34} close />}<span>{shortName(foe)} is for <b>{driver(s, d.teams[d.foe.t]).name}</b>{wager ? `. ${num(wager)} against ${num(d.foe.wins!)}` : ''}</span></span>}
          {cz && !foe && <span class="cg-foe">Caesar is for {cz.colour === 'purple' ? 'his own Purple' : coName(cz.colour)}</span>}
          {!over && d.phase !== 'cloth' && <button class="linkish cg-quick" onClick={settle}>Settle it quickly</button>}
        </div>
        <Track s={s} d={d} tall={tall} pick={over ? d.first! : pick} on={(i) => { if (!over && !busy) setPick(i); }} run={run} />
        <div class={`cg-lines n${d.teams.length}`} role="group" aria-label="The teams">
          {d.teams.map((x, i) => { const m = driver(s, x), h = held(d, i), c = x.out !== undefined; return (
            <button class={`cg-line${i === pick && !over ? ' on' : ''}${c && !busy ? ' out' : ''}`} data-i={i} key={i} data-first={i === pick ? true : undefined} aria-pressed={i === pick} disabled={over} onClick={() => setPick(i)}>
              <i class="cg-cloth" style={{ background: cloth(m.co) }} /><b>{m.name}</b><small>{coShort(m.co, year)}</small>
              <span class="cg-see">{busy ? '\u00a0' : over ? `${where1(i)}${['st', 'nd', 'rd'][where1(i) - 1] ?? 'th'}${c ? ', fell' : ''}` : seen(s, d, i, tall && d.teams.length > 4) || (known(m) ? SAY_WAY[m.way].split(',')[0] : 'new to you')}</span>
              <span class="cg-pays">{busy || c || over || d.phase === 'cloth' ? '' : <>pays <b>{pays(s, d, i)}</b></>}{h.stake > 0 && <em> you {sum(h.stake)}</em>}</span>
            </button>); })}
        </div>
        {over ? (
          <div class="cg-end">
            <h3>{w!.name} wins{w!.co === d.cheer ? ` for ${coName(w!.co)}` : ''}</h3>
            <div class="cg-facts"><Facts facts={readResult(d.end!.text).facts} />{d.nuts && d.net !== 0 && <span class="fx">{d.net > 0 ? `You go home with ${num(d.net)} nuts` : `You lose ${num(-d.net)} nuts`}</span>}</div>
            {d.end!.learnt.length > 0 && <p class="cg-learnt">{d.end!.learnt.map((x) => `${x}.`).join(' ')}</p>}
            <div class="cg-go"><button class="btn primary" data-first onClick={leave}>{store.sample ? 'Back to the title' : 'Go home'}</button>{store.sample && <button class="btn" onClick={() => trySample(store.sample!)}>Once more</button>}</div>
          </div>
        ) : (
          <div class="cg-foot">
            <div class="cg-man">
              <p class="cg-say" aria-live="polite">{say}</p>
              {d.phase !== 'cloth' && <p class="cg-who"><b>{man.name}</b>, {about.join('. ')}. <span class={known(man) ? 'known' : ''}>{way}</span> {!busy && eye && <em>{eye}</em>}</p>}
            </div>
            <div class="cg-does" role="group" aria-label="What you can do">
              {!busy && list.map((x, i) => <button class="cg-do" key={x.id} disabled={!!x.why} onClick={x.go}><span class="v"><kbd class="key">{i + 1}</kbd>{x.name}</span><span class="n">{x.why && d.phase === 'before' ? x.why : x.terms}</span></button>)}
            </div>
            <div class="cg-go">
              {busy ? <button class="btn" onClick={() => setRun(undefined)}>Skip the lap</button> : go && <button class="btn primary" onClick={go.go}>{go.name}</button>}
              <span class="cg-left">{d.phase === 'run' && !busy ? `${MARKS - d.laid} mark${MARKS - d.laid === 1 ? '' : 's'} of ${sum(d.unit)} left` : ''}</span>
              {!busy && go?.terms && <span class="cg-left">{go.terms}</span>}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
