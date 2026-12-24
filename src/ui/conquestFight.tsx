// A battle of Conquest (R731): the two armies before it, with the staff's odds and what may be used; the field or the front
// rank, which are the life's own (ui/fieldGame.tsx); and what was left. A siege and a sea fight are drawn by modules of their
// own where there are any (R732): FIGHTS says which.
import type { ComponentType } from 'preact';
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { takeTurn } from '../engine/acies';
import { doDeed } from '../engine/ordo';
import { canGoDown, comeUp, foeOf, garrisonMen, goDown, usable } from '../engine/conquest/proelium';
import { MODULES } from '../engine/conquest/seam';
import { canYield, chanceNow, closeFight, openFight, playStrat, refuge, settleFight, yieldGround, type Result } from '../engine/conquest/rules';
import { dice, other, placeOf, sideOf, war, wintry, type Conquest, type Fight as FightState, type Unit } from '../engine/conquest/state';
import type { StageView } from '../engine/stage';
import type { Pugna } from '../engine/pugna';
import { Facts } from './factList';
import type { Fact } from './facts';
import { chiefArt, manArt } from './conquestArt';
import { colours, GIFTS, wideKind, ON, pct, surname, TRICKS, Verb } from './conquestKit';
import { Field, Rank } from './fieldGame';
import { moveFocus, typing } from './keys';
import { ranked, type Ranked } from './warField';
import { chiefFace, Muster, rgbOf, type Host } from './warScene';
import { remember } from './warStory';
import { farTown, wallKind } from './warWalls';
import { bandName, VET } from './conquestKit';
import { play } from './sound';
import { playsWar } from './playing';

/** The windows of the battles that are not fields (engine/conquest/seam.ts MODULES): each draws `f.x`, and calls `done` at its end. */
export const FIGHTS: Partial<Record<'siege' | 'sea', ComponentType<{ c: Conquest; f: FightState; commit: () => void; done: () => void }>>> = {};

export const lookOf = (c: Conquest, f: FightState): Pugna['look'] => { const p = placeOf(c, f.at), dry = !!p.dry; return { ground: f.kind === 'siege' ? 'walls' : f.kind === 'sea' && f.x ? 'sea' : p.ground, foe: foeOf(c, f).look, us: sideOf(c, c.me).look, year: war(c).year, ...(wintry(c) && !dry ? { winter: true } : {}), ...(dry ? { dry: true } : {}) }; };
/** The scene behind the front rank. */
function viewOf(c: Conquest, f: FightState): StageView {
  const l = lookOf(c, f), s = sideOf(c, c.me);
  return { kind: 'battle', step: 2, of: 3, title: '', place: '', us: [], them: [], against: '', tide: 0.5, unit: 'line', groups: [], says: '', look: { ground: l.ground, foe: l.foe, us: s.look, ...(s.folk ? { usFolk: s.folk } : {}), age: war(c).age, set: 'forum', rite: 'plain', winter: !!l.winter, elephants: false, horse: true, woman: false, burns: false, year: l.year, ...(l.dry ? { dry: true } : {}), ...(l.winter ? { sky: 'snow' as const } : {}) } } as StageView;
}
const bandsOf = (n: number): string => `${n} ${n === 1 ? 'band' : 'bands'}`;
const titleOf = (c: Conquest, f: FightState): string => `${f.kind === 'siege' ? 'The walls of' : f.kind === 'sea' ? 'The sea off' : ''} ${placeOf(c, f.at).name}`.trim();

export function Fight({ c, f, commit, close }: { c: Conquest; f: FightState; commit: () => void; close: (say?: string) => void }) {
  const [, tick] = useReducer((n: number) => n + 1, 0), [end, setEnd] = useState<Result & { art?: string }>(), top = useRef<HTMLDivElement>(null), view = useMemo(() => viewOf(c, f), [f]), look = useMemo(() => lookOf(c, f), [f]), w = war(c);
  const names = useMemo(() => { const me = c.armies.find((a) => a.id === f.mine), him = c.armies.find((a) => a.id === f.foe), p = placeOf(c, f.at); return { me: me?.chief, meAide: me?.aide, him: him?.chief, himAide: him?.aide, mineUnits: me ? me.units.map((u) => ({ ...u })) : garrisonMen(c.towns[f.at].garr), hisUnits: him ? him.units.map((u) => ({ ...u })) : garrisonMen(f.garr ?? 0), hisName: f.kind === 'sea' && f.attack ? `the ships of ${sideOf(c, other(c.me)).name.replace(/^The /, 'the ')}` : him?.chief.name ?? (c.towns[f.at].owner === 2 ? p.folk ?? p.name : `The men of ${p.name}`), myName: f.kind === 'sea' && !f.attack ? 'Your ships' : me?.chief.name ?? `The men of ${p.name}` }; }, [f]);
  const redraw = () => { commit(); tick(0); };
  const armies = useMemo(() => hosts(c, f, names), [names]), turnNow = useRef(c.turn).current;
  /** the day goes into the story of the war (ui/warStory.ts) */
  const tell = (r: Result) => remember(c, f, r, turnNow, names.me?.name, names.him?.name, [names.mineUnits.length, names.hisUnits.length]);
  const bands = useMemo((): [Ranked, Ranked] | undefined => (f.a ? [ranked(names.mineUnits.map((u) => ({ ...u, name: bandName(c, c.me, u) })), f.a.mine.length, f.a.reserve, f.kind === 'field'), ranked(names.hisUnits.map((u) => ({ ...u, name: bandName(c, other(c.me), u) })), f.a.foe.length, f.a.foeReserve, f.kind === 'field')] : undefined), [f.a?.mine.length, names]);
  const horizon = useMemo(() => { const p = placeOf(c, f.at), dx = f.at.length % 2 ? 330 : -360; return { far: `<g transform="translate(${1100 + dx} 130)">${farTown(wallKind({ name: p.name, look: p.look ?? (p.of < 2 ? sideOf(c, p.of as 0 | 1).look : 'romans') }), p.name)}</g>` }; }, [f]);
  const scene = (e?: Result) => ({ look: { ground: look.ground === 'walls' ? 'plain' : look.ground, foe: look.foe, age: w.age, year: w.year, winter: !!look.winter, ...(look.dry ? { dry: true } : {}) } as never, us: { ...armies[0], ...(e ? { left: e.men } : {}) }, them: { ...armies[1], ...(e ? { left: e.his } : {}) }, town: placeOf(c, f.at).name, ...(f.kind === 'siege' ? { wall: f.attack ? 'them' as const : 'us' as const } : {}), ...(e ? { end: e.won ? 'won' as const : 'lost' as const } : {}) });
  const faces = (e?: Result): [ReturnType<typeof chiefFace> | undefined, ReturnType<typeof chiefFace> | undefined] => [names.me && chiefFace(names.me.name, sideOf(c, c.me).look, w.year, rgbOf(sideOf(c, c.me).colour), e ? (e.won ? 1 : -1) : undefined), names.him && chiefFace(names.him.name, sideOf(c, other(c.me)).look, w.year, rgbOf(sideOf(c, other(c.me)).colour), e ? (e.won ? -1 : 1) : undefined)];
  const eve = useMemo(() => scene(), [f]), shut = useMemo(() => (end ? scene(end) : undefined), [end]), eveFaces = useMemo(() => faces(), [f]), endFaces = useMemo(() => (end ? faces(end) : undefined), [end]);
  useEffect(() => { play('battle'); }, []);
  const step = end ? 'end' : f.o ? 'rank' : f.a || f.x ? 'field' : 'eve';
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, [step]);
  const settle = () => { const r = settleFight(c); if (r) { tell(r); setEnd(r); play(r.won ? 'victory' : 'defeat'); } commit(); };
  const finish = () => { const art = [...(top.current?.querySelectorAll('.fg-svg, .fg-back svg, .fg-front svg') ?? [])].map((x) => x.outerHTML).join(''), r = closeFight(c); if (r) { tell(r); setEnd({ ...r, art }); } commit(); };
  const leave = () => close();
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.defaultPrevented || typing(e) || e.repeat || document.querySelector('.modal')) return; if (step === 'eve' && /^[1-9]$/.test(e.key)) { const b = top.current?.querySelectorAll<HTMLButtonElement>('.cq-verbs button')[Number(e.key) - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } } else if ((step === 'eve' || step === 'end') && e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } else if (step === 'end' && e.key === 'Enter' && !(e.target as HTMLElement | null)?.closest?.('button')) { e.preventDefault(); leave(); } };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [step]);
  // whoever settles this kind of fight in Conquest is offered that first (ui/playing.ts); the field stays open to him
  const quick = !playsWar(f.kind), X = f.x && f.kind !== 'field' ? FIGHTS[f.kind] : undefined;
  if (end) {
    const p = placeOf(c, end.at), facts: Fact[] = [{ label: 'Your men still in the line', value: pct(end.men), cls: end.men > 0.75 ? 'up' : 'down' }, ...(f.kind === 'sea' ? [{ label: end.won ? 'His ships lost' : 'Your ships lost', value: String(end.sunk ?? 0), cls: end.won ? 'up' as const : 'down' as const }] : [{ label: 'His', value: pct(end.his), cls: end.his < 0.6 ? 'up' as const : 'down' as const }]), ...(end.bands ? [{ label: 'Bands lost', value: String(end.bands), cls: 'down' as const }] : []), ...(end.hisBands ? [{ label: 'Bands destroyed', value: String(end.hisBands), cls: 'up' as const }] : []), ...(end.silver ? [{ label: 'Silver', value: `+${end.silver}`, cls: 'up' as const }] : []), ...(end.taken ? [{ label: end.won ? `${p.name} is yours` : `${p.name} is lost`, value: '', cls: end.won ? 'up' as const : 'down' as const }] : []), ...(!end.taken && end.won && f.attack && placeOf(c, end.at).rank !== 'open' && c.towns[end.at].owner !== c.me && c.towns[end.at].garr > 0 ? [{ label: `The walls of ${p.name} still hold`, value: bandsOf(c.towns[end.at].garr) }] : []), ...(end.destroyed ? [{ label: end.destroyed === 'his' ? 'His army is no more' : 'Your army is no more', value: '', cls: end.destroyed === 'his' ? 'up' as const : 'down' as const }] : []), ...(end.fell ? [{ label: `${end.fell} fell in the line`, value: '', cls: 'down' as const }] : [])];
    return <div class="cq cq-fight" style={colours(w, c.me)} ref={top}><div class={`fg fg-over fg-on-${look.ground} ${look.winter ? 'fg-winter' : ''} ${look.dry ? 'fg-dry' : ''}`} data-end={end.won ? 'won' : 'lost'}>{f.kind === 'sea' ? end.art ? <div class="fg-last" aria-hidden="true" dangerouslySetInnerHTML={{ __html: end.art }} /> : <Lines c={c} sea mine={names.mineUnits} his={names.hisUnits} own={1} after={end} /> : shut && <Muster m={shut} faces={endFaces} />}<h2>{end.won ? 'Victory' : 'Defeat'}</h2><p class="fg-title">{titleOf(c, f)}</p><div class="fg-facts"><Facts facts={facts} /></div><button class="btn primary" data-first onClick={leave}>Back to the map</button></div></div>;
  }
  const mod = f.x && f.kind !== 'field' ? MODULES[f.kind] : undefined, turn: { turn: number; of: number; over?: unknown } | undefined = f.o ?? f.a ?? (mod && { ...mod.at(f.x), over: mod.over(f.x) }), trick = c.strat[c.me], can = usable(trick, f.kind, f.attack), me = c.armies.find((a) => a.id === f.mine), yieldTo = canYield(c) && me ? refuge(c, me, f.from) : undefined;
  return (
    <div class="cq cq-fight" style={colours(w, c.me)} ref={top}>
      <div class={`fg fg-on-${look.ground} ${look.winter ? 'fg-winter' : ''} ${look.dry ? 'fg-dry' : ''}`}>
        <div class="fg-head"><h2>{titleOf(c, f)}</h2><span class="fg-place">{names.myName} against {names.hisName.replace(/^The /, 'the ')}</span>
          {turn && <span class="fg-turns" aria-label={`Turn ${turn.turn} of ${turn.of}`}>{Array.from({ length: turn.of }, (_, i) => <i class={i + 1 < turn.turn ? 'past' : i + 1 === turn.turn ? 'on' : ''} key={i} />)}<span>{turn.over ? '' : turn.turn === turn.of ? 'last turn' : `turn ${turn.turn} of ${turn.of}`}</span></span>}
          {step === 'field' && !turn?.over && <button class="linkish fg-quick" onClick={settle}>Settle it, {pct(chanceNow(c))}</button>}
        </div>
        {step === 'eve' && <div class="cq-eve ws-eve">
          {f.kind === 'sea' ? <Lines c={c} sea mine={names.mineUnits} his={names.hisUnits} own={f.foe !== undefined || !f.attack ? 1 : 0} /> : <Muster m={eve} faces={eveFaces} />}
          <div class="ws-foot"><Muster2 c={c} side={c.me} name={names.myName} units={names.mineUnits} cls="mine" /><div class="ws-mid">
          <p class="cq-odds"><b>{pct(f.p)}</b> <span>your chance, as the staff see it</span></p>
          <p class="cq-hint">{[f.kind === 'sea' ? `${c.ships[c.me]} ${c.ships[c.me] === 1 ? 'ship' : 'ships'} against ${c.ships[other(c.me)]}. The beaten side loses two` : `${bandsOf(names.mineUnits.length)} against ${names.hisUnits.length}, ${f.kind === 'field' ? `${ON[placeOf(c, f.at).ground]}${wintry(c) && !placeOf(c, f.at).dry ? ', in winter' : ''}` : f.kind === 'siege' ? f.attack ? 'and they have the wall' : 'and you have the wall' : ''}`, names.meAide && `${names.meAide.name} is with you: ${GIFTS[names.meAide.gift]}`, names.himAide && `He has ${names.himAide.name}: ${GIFTS[names.himAide.gift]}`, f.hisUsed.length ? `He has ${TRICKS[f.hisUsed[0]][0].toLowerCase()}: ${TRICKS[f.hisUsed[0]][1]}` : '', f.kind === 'sea' ? f.attack ? 'Win, and your army lands' : 'Win, and he cannot land' : ''].filter(Boolean).map((x) => `${String(x).replace(/\.$/, '')}.`).join(' ')}</p>
          <div class="cq-verbs">
            <Verb name={quick ? 'Settle it' : 'Fight it yourself'} say={quick ? pct(f.p) : 'one to three minutes'} onClick={() => { if (quick) settle(); else { openFight(c); redraw(); } }} />
            <Verb name={quick ? 'Fight it yourself' : 'Settle it'} say={quick ? 'one to three minutes' : `at these odds, ${pct(f.p)}`} onClick={() => { if (!quick) settle(); else { openFight(c); redraw(); } }} />
            {trick && trick !== 'night' && <Verb on={f.used.length > 0} name={`Use ${TRICKS[trick][0].toLowerCase()}`} say={TRICKS[trick][1]} why={can ? undefined : 'Not in a fight like this'} onClick={() => { playStrat(c); play('click'); redraw(); }} />}
            {yieldTo && <Verb name={`Fall back to ${placeOf(c, yieldTo).name}`} say="nobody is lost but the ground" onClick={() => { yieldGround(c); commit(); close(); }} />}
          </div>
          </div><Muster2 c={c} side={other(c.me)} name={names.hisName} units={names.hisUnits} cls="his" /></div>
        </div>}
        {step === 'field' && (X ? <X c={c} f={f} commit={redraw} done={finish} /> : f.a && <Field key="field" a={f.a} look={look} far={horizon} bands={bands} send={(o) => { takeTurn(dice(c), f.a!, o); redraw(); }} done={finish} down={canGoDown(c, f) ? (lane) => { if (goDown(c, f, lane)) { play('battle'); redraw(); } } : undefined} />)}
        {step === 'rank' && f.o && <Rank key="rank" o={f.o} v={view} send={(d) => { doDeed(dice(c), f.o!, d); redraw(); }} done={() => { comeUp(c, f); redraw(); }} />}
      </div>
    </div>
  );
}

/** Whom each side has brought, kind by kind, and the bands that have won battles by themselves. */
function Muster2({ c, side, name, units, cls }: { c: Conquest; side: 0 | 1; name: string; units: Unit[]; cls: string }) {
  const rows = new Map<string, { n: number; vet: number; name: string }>(); for (const u of units) { const v = Math.min(2, u.vet), b = bandName(c, side, u), k = `${b}.${v}`, r = rows.get(k) ?? { n: 0, vet: v, name: b }; r.n++; rows.set(k, r); }
  return <div class={`ws-who ${cls}`}><b>{name}</b><ul>{[...rows.values()].sort((a, b) => b.vet - a.vet || b.n - a.n).map((r) => <li key={r.name + r.vet} class={r.vet ? 'old' : ''}><i>{r.n}</i> {r.name}{r.vet > 0 && <em>, {r.vet > 1 ? VET[2] : 'won a battle'}</em>}</li>)}</ul></div>;
}
const hosts = (c: Conquest, f: FightState, names: { me?: unknown; him?: unknown; mineUnits: Unit[]; hisUnits: Unit[] }): [Host, Host] => ([[c.me, names.mineUnits, names.me], [other(c.me), names.hisUnits, names.him]] as const).map(([side, units, chief]): Host => ({ look: side === c.me ? sideOf(c, side).look : foeOf(c, f).look, ...(sideOf(c, side).folk ? { folk: sideOf(c, side).folk } : {}), bands: units, man: (k, n) => manArt(c, side, k, n), ...(chief ? { chief: () => chiefArt(c, side) } : {}) })) as [Host, Host];

/** The two armies face to face, man for band. */
function Lines({ c, sea, wall, mine, his, own, after }: { c: Conquest; /** a battle of ships */ sea?: boolean; /** whose the wall is, in a siege */ wall?: 'mine' | 'his'; mine: Unit[]; his: Unit[]; /** his men are his side's own, and not a people of neither */ own: 0 | 1; after?: Result }) {
  const he = other(c.me), ships = useRef<[number, number]>([c.ships[c.me] + (after && !after.won ? after.sunk ?? 0 : 0), c.ships[he] + (after?.won ? after.sunk ?? 0 : 0)]).current, art = useMemo(() => {
    const row = (l: Unit[], side: 0 | 1, x: number, d: 1 | -1, kept: number) => l.slice().sort((p, q) => +(q.k === 'beasts') - +(p.k === 'beasts')).map((u, i) => { const col = Math.floor(i / 2), r = 1 - (i % 2), gone = after ? (i + 0.5) / l.length > kept : false; return gone ? '' : `<g transform="translate(${x - d * (col * 70 + r * 30)} ${r ? 224 : 190}) scale(${d * (r ? 1.12 : 0.98)} ${r ? 1.12 : 0.98})">${manArt(c, side, u.k, u.name)}</g>`; }).join('');
    const lead = (side: 0 | 1, x: number, d: 1 | -1) => `<g transform="translate(${x} 232) scale(${d * 1.14} 1.14)">${chiefArt(c, side)}</g>`;
    const hills = (y: number, k: number, fill: string) => { let d = `M-900 ${y}`; for (let x = -900; x < 1900; x += 230) d += `q${60 + (x % 3) * 9} ${-k - (x % 7) * 4} ${115} ${-k * 0.7}t115 ${k * 0.7}`; return `<path d="${d}V300H-900Z" fill="${fill}" stroke="var(--cq-ink)" stroke-width="1.2" stroke-opacity=".5"/>`; };
    /** a wall to the edge of the picture, its tower at the near end, and the men who hold it on top */
    const walled = (l: Unit[], side: 0 | 1, d: 1 | -1, kept: number) => {
      const p = (s: string, c1: string) => `<path d="${s}" fill="var(--cq-${c1})" stroke="var(--cq-ink)" stroke-width="2" stroke-linejoin="round"/>`, men = l.map((u, i) => ((i + 0.5) / l.length > kept ? '' : `<g transform="translate(${118 + i * 62} 136) scale(-.92 .92)">${manArt(c, side, wideKind(u.k) ? 'foot' : u.k, u.name)}</g>`)).join('');
      let top = 'M60 236V130'; for (let x = 60; x < 1300; x += 40) top += `h20v-14h20v14`; const rows = Array.from({ length: 5 }, (_, r) => Array.from({ length: 21 }, (_v, i) => `M${78 + i * 58 + (r % 2) * 26} ${148 + r * 18}h26`).join('')).join('');
      return `<g transform="translate(${d === 1 ? 1000 - 380 : 380} 0) scale(${d} 1)">${men}${p(`${top}V236Z`, 'wall')}<path d="${rows}" fill="none" stroke="var(--cq-ink)" stroke-width="1.4" opacity=".28"/>${p('M196 236v-44a24 24 0 0 1 48 0V236Z', 'gate')}${p('M0 238V92h-7V68h16v10h16V68h20v10h16V68h16v24h-7V238Z', 'wall')}<path d="M34 118v26M34 170v20" stroke="var(--cq-ink)" stroke-width="5" opacity=".7"/><path d="M34 68V22" stroke="var(--cq-ink)" stroke-width="3"/>${p('M34 22l44 11l-44 13Z', (after ? after.won : side === c.me) ? 'mine' : 'his')}</g>`;
    };
    /** the ships of a side, seen from the shore: the ram, the oars, the shields along the rail; the masts are left on land */
    const fleet = (n: number, d: 1 | -1, lost: number) => { const p = (s: string, fill: string) => `<path d="${s}" fill="${fill}" stroke="var(--cq-ink)" stroke-width="2.2" stroke-linejoin="round"/>`, ours = d === 1 ? 'mine' : 'his'; return Array.from({ length: Math.min(5, n) }, (_, i) => { const near = i % 2 === 0, col = Math.floor(i / 2); return i >= Math.min(5, n) - lost ? '' : { near, s: `<g transform="translate(${d === 1 ? 465 - col * 196 - (near ? 0 : 104) : 535 + col * 196 + (near ? 0 : 104)} ${near ? 184 : 134}) scale(${d * (near ? 0.86 : 0.7)} ${near ? 0.86 : 0.7})"><path d="${Array.from({ length: 14 }, (_v, k) => `M${-172 + k * 10} 36l-13 27`).join('')}" stroke="var(--cq-ink)" stroke-width="3.6" fill="none"/>${p('M-186 14V-26', 'none')}${p('M-186 -26h-34v22h34Z', `var(--cq-${ours})`)}${p('M-196 10C-214 -8 -206 -30 -190 -34C-200 -18 -192 -4 -176 8H-34C-24 6 -20 -6 -24 -20C-10 -14 -8 4 -14 20L16 33L-14 42H-170C-186 40 -194 26 -196 10Z', 'var(--cq-roof)')}${p('M-14 30L16 33L-12 40Z', 'var(--cq-road)')}<path d="M-184 26H-18" stroke="var(--cq-ink)" stroke-width="1.6"/>${Array.from({ length: 9 }, (_v, k) => `<circle cx="${-160 + k * 14}" cy="7" r="7" fill="var(--cq-${ours})" stroke="var(--cq-ink)" stroke-width="1.8"/>`).join('')}<circle cx="-24" cy="20" r="4" fill="var(--cq-paper)" stroke="var(--cq-ink)" stroke-width="1.5"/></g>` }; }).filter((x): x is { near: boolean; s: string } => !!x).sort((x, y) => +x.near - +y.near).map((x) => x.s).join(''); };
    const water = `<path d="M-900 140H1900V300H-900Z" fill="var(--cq-sea)" stroke="var(--cq-paper)" stroke-width="4"/>`, waves = `<path d="${Array.from({ length: 64 }, (_, i) => `M${-860 + (i * 211) % 2700} ${156 + (i * 17) % 86}q8 -5 16 0t16 0`).join('')}" fill="none" stroke="var(--cq-paper)" stroke-width="1.8" opacity=".8"/>`;
    const m = after?.men ?? 1, h = after?.his ?? 1;
    if (sea) return `<rect x="-900" y="-400" width="2800" height="800" fill="var(--fg-far)"/>${hills(136, 30, 'var(--fg-ground)')}${water}${waves}${fleet(ships[0], 1, after && !after.won ? after.sunk ?? 0 : 0)}${fleet(ships[1], -1, after?.won ? after.sunk ?? 0 : 0)}`;
    return `<rect x="-900" y="-400" width="2800" height="800" fill="var(--fg-far)"/>${hills(128, 34, 'color-mix(in srgb, var(--fg-ground) 55%, var(--fg-far))')}${hills(158, 20, 'var(--fg-ground)')}${wall === 'mine' ? walled(mine, c.me, -1, m) : `${row(mine, c.me, 330, 1, m)}${lead(c.me, 420, 1)}`}${wall === 'his' ? walled(his, he, 1, h) : `${row(his, he, 670, -1, h)}${own ? lead(he, 580, -1) : ''}`}`;
  }, [c, after]);
  return <svg class="cq-lines" viewBox="0 20 1000 236" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: art }} />;
}
export { surname };
