// A battle of Conquest (R731): the two armies before it, with the staff's odds and what may be used; the field or the front
// rank, which are the life's own (ui/fieldGame.tsx); and what was left. A siege and a sea fight are drawn by modules of their
// own where there are any (R732): FIGHTS says which.
import type { ComponentType } from 'preact';
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { cap, laneName, takeTurn } from '../engine/acies';
import { doDeed } from '../engine/ordo';
import { foeOf, garrisonMen, usable } from '../engine/conquest/proelium';
import { amid, canJoin, canStay, join, leaveRank, quitRank, stay } from '../engine/conquest/rank';
import { MODULES } from '../engine/conquest/seam';
import { canCut, canYield, chanceNow, closeFight, CUT, cutBack, openFight, playStrat, refuge, settleFight, yieldGround, type Result } from '../engine/conquest/rules';
import { adviser, weighField } from '../engine/conquest/advice';
import { isFirst, showsNext } from '../engine/conquest/first';
import { fightHelp } from '../engine/conquest/facts';
import { asSeen, didWord, forWhat, LOOKS, noteTurn, nowWord } from '../engine/conquest/read';
import { fightOpinion } from '../engine/conquest/staff';
import { Ask, AskKey } from './conquestAsk';
import { Teach } from './conquestLearn';
import { Staff } from './conquestStaff';
import { dice, other, placeOf, sideOf, war, wintry, type Conquest, type Fight as FightState, type Unit } from '../engine/conquest/state';
import type { StageView } from '../engine/stage';
import type { Pugna } from '../engine/pugna';
import { Facts } from './factList';
import type { Fact } from './facts';
import { chiefArt, manArt } from './conquestArt';
import { colours, GIFTS, wideKind, ON, pct, surname, TRICKS, Verb } from './conquestKit';
import { Evening } from './conquestEvening';
import { clueOf, Lineup } from './conquestLineup';
import { Field, Rank, type OwnWords } from './fieldGame';
import { sally } from '../engine/conquest/orders';
import { honourFacts } from './conquestDeeds';
import { moveFocus, typing } from './keys';
import { play } from './sound';
import { plays, playsWar } from './playing';

/** The windows of the battles that are not fields (engine/conquest/seam.ts MODULES): each draws `f.x`, and calls `done` at its end. */
export const FIGHTS: Partial<Record<'siege' | 'sea', ComponentType<{ c: Conquest; f: FightState; commit: () => void; done: () => void; /** he goes there himself, where he can (engine/conquest/rank.ts) */ down?: (at: number) => void }>>> = {};

/** What is said of them where their next move is not shown: what they did last, how they stand, and what each order is for (engine/conquest/read.ts). */
export const readWords = (c: Conquest, f: FightState): OwnWords | undefined => showsNext(c) ? undefined : { ...(f.a ? { line: LOOKS[f.a.style] } : {}), does: (i) => [didWord(f, i), f.a ? nowWord(f.a.foe[i]) : ''].filter(Boolean).join(', '), cost: (act) => forWhat(f, act) };
export const lookOf = (c: Conquest, f: FightState): Pugna['look'] => { const p = placeOf(c, f.at), dry = !!p.dry; return { ground: f.kind === 'siege' ? 'walls' : f.kind === 'sea' && f.x ? 'sea' : p.ground, foe: foeOf(c, f).look, us: sideOf(c, c.me).look, year: war(c).year, ...(wintry(c) && !dry ? { winter: true } : {}), ...(dry ? { dry: true } : {}) }; };
/** The scene behind the front rank. */
function viewOf(c: Conquest, f: FightState): StageView {
  const l = lookOf(c, f), s = sideOf(c, c.me);
  return { kind: 'battle', step: 2, of: 3, title: '', place: '', us: [], them: [], against: '', tide: 0.5, unit: 'line', groups: [], says: '', look: { ground: l.ground, foe: l.foe, us: s.look, ...(s.folk ? { usFolk: s.folk } : {}), age: war(c).age, set: 'forum', rite: 'plain', winter: !!l.winter, elephants: false, horse: true, woman: false, burns: false, year: l.year, ...(l.dry ? { dry: true } : {}), ...(l.winter ? { sky: 'snow' as const } : {}) } } as StageView;
}
const bandsOf = (n: number): string => `${n} ${n === 1 ? 'band' : 'bands'}`;
const titleOf = (c: Conquest, f: FightState): string => `${f.kind === 'siege' ? 'The walls of' : f.kind === 'sea' ? 'The sea off' : ''} ${placeOf(c, f.at).name}`.trim();

export function Fight({ c, f, commit, close, menu, life }: { /** it belongs to a life, whose own column of the settings it goes by (R742) */ life?: boolean; /** the war's own menu, over the battle */ menu?: () => void; c: Conquest; f: FightState; commit: () => void; close: (say?: string) => void }) {
  const [, tick] = useReducer((n: number) => n + 1, 0), [end, setEnd] = useState<Result & { art?: string; /** what is to be learnt from it (engine/conquest/advice.ts) */ say?: string }>(), [lining, setLining] = useState(false), [evening, setEve] = useState<string>(), top = useRef<HTMLDivElement>(null), view = useMemo(() => viewOf(c, f), [f]), look = useMemo(() => lookOf(c, f), [f]), w = war(c);
  const names = useMemo(() => { const me = c.armies.find((a) => a.id === f.mine), him = c.armies.find((a) => a.id === f.foe), p = placeOf(c, f.at); return { me: me?.chief, meAide: me?.aide, him: him?.chief, himAide: him?.aide, mineUnits: me ? me.units.map((u) => ({ ...u })) : garrisonMen(c.towns[f.at].garr), hisUnits: him ? him.units.map((u) => ({ ...u })) : garrisonMen(f.garr ?? 0), hisName: f.kind === 'sea' && (f.attack || f.fleet) ? `the ships of ${sideOf(c, other(c.me)).name.replace(/^The /, 'the ')}` : him?.chief.name ?? (c.towns[f.at].owner === 2 ? p.folk ?? p.name : `The men of ${p.name}`), myName: f.kind === 'sea' && (!f.attack || f.fleet) ? 'Your ships' : me?.chief.name ?? `The men of ${p.name}` }; }, [f]);
  const seen = useMemo(() => (f.a && !showsNext(c) ? asSeen(f.a) : f.a), [f.a]);
  const redraw = () => { commit(); tick(0); };
  useEffect(() => { play('battle'); }, []);
  const step = end ? 'end' : f.o ? 'rank' : f.a || f.x ? 'field' : lining && f.line ? 'line' : 'eve';
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, [step]);
  const settle = () => { const p = f.a || f.x ? chanceNow(c) : undefined; quitRank(c, f); const told = adviser(c, f), r = settleFight(c, p); if (r) { setEnd({ ...r, say: told(r.won) }); play(r.won ? 'victory' : 'defeat'); } commit(); };
  const finish = () => { const art = [...(top.current?.querySelectorAll('.fg-svg, .fg-back svg, .fg-front svg') ?? [])].map((x) => x.outerHTML).join(''), told = adviser(c, f), r = closeFight(c); if (r) setEnd({ ...r, art, say: told(r.won) }); commit(); };
  const begin = () => { if (f.line && !f.a && !isFirst(c)) { setLining(true); play('click'); } else { openFight(c); redraw(); } };
  const leave = () => close();
  // whoever settles his fights in the front rank, in a life, is not sent down there
  const down = life && !plays('ranks') ? undefined : (at: number) => { if (join(c, f, at)) { play('battle'); redraw(); } };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.defaultPrevented || typing(e) || e.repeat || document.querySelector('.modal')) return; if (e.key === 'Escape' && menu) { e.preventDefault(); menu(); } else if ((step === 'eve' || step === 'line') && /^[1-9]$/.test(e.key)) { const b = top.current?.querySelectorAll<HTMLButtonElement>('.cq-verbs button')[Number(e.key) - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } } else if ((step === 'eve' || step === 'line' || step === 'end') && e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } else if (step === 'end' && /^[1-9]$/.test(e.key)) { const b = top.current?.querySelectorAll<HTMLButtonElement>('.cq-evening button')[Number(e.key) - 1]; if (b) { e.preventDefault(); b.click(); } } else if (step === 'end' && e.key === 'Enter' && !top.current?.querySelector('.cq-evening') && !(e.target as HTMLElement | null)?.closest?.('button')) { e.preventDefault(); leave(); } };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [step]);
  // whoever settles this kind of fight in Conquest is offered that first (ui/playing.ts); the field stays open to him
  const quick = life ? !plays(f.kind) : !playsWar(f.kind), X = f.x && f.kind !== 'field' ? FIGHTS[f.kind] : undefined;
  if (end) {
    const p = placeOf(c, end.at), facts: Fact[] = [...(f.fleet ? [] : [{ label: 'Your men still in the line', value: pct(end.men), cls: end.men > 0.75 ? 'up' as const : 'down' as const }]), ...(f.kind === 'sea' ? [{ label: end.won ? 'His ships lost' : 'Your ships lost', value: String(end.sunk ?? 0), cls: end.won ? 'up' as const : 'down' as const }] : [{ label: 'His', value: pct(end.his), cls: end.his < 0.6 ? 'up' as const : 'down' as const }]), ...(end.bands ? [{ label: 'Bands lost', value: String(end.bands), cls: 'down' as const }] : []), ...(end.hisBands ? [{ label: 'Bands destroyed', value: String(end.hisBands), cls: 'up' as const }] : []), ...(end.silver ? [{ label: 'Silver', value: `+${end.silver}`, cls: 'up' as const }] : []), ...(end.taken ? [{ label: end.won ? `${p.name} is yours` : `${p.name} is lost`, value: '', cls: end.won ? 'up' as const : 'down' as const }] : []), ...(!f.fleet && !end.taken && end.won && f.attack && placeOf(c, end.at).rank !== 'open' && c.towns[end.at].owner !== c.me && c.towns[end.at].garr > 0 ? [{ label: `The walls of ${p.name} still hold`, value: bandsOf(c.towns[end.at].garr) }] : []), ...(end.destroyed ? [{ label: end.destroyed === 'his' ? 'His army is no more' : 'Your army is no more', value: '', cls: end.destroyed === 'his' ? 'up' as const : 'down' as const }] : []), ...honourFacts(end), ...(end.fell ? [{ label: `${end.fell} fell in the line`, value: '', cls: 'down' as const }] : [])];
    return <div class="cq cq-fight" style={colours(w, c.me)} ref={top}><div class={`fg fg-over fg-on-${look.ground} ${look.winter ? 'fg-winter' : ''} ${look.dry ? 'fg-dry' : ''}`} data-end={end.won ? 'won' : 'lost'} data-evening={evening}>{end.art ? <div class="fg-last" aria-hidden="true" dangerouslySetInnerHTML={{ __html: end.art }} /> : <Lines c={c} sea={f.kind === 'sea'} wall={f.kind === 'siege' ? (f.attack ? 'his' : 'mine') : undefined} mine={names.mineUnits} his={names.hisUnits} own={f.foe !== undefined || !f.attack ? 1 : 0} after={end} />}<h2>{end.won ? 'Victory' : 'Defeat'}</h2><p class="fg-title">{titleOf(c, f)}</p><div class="fg-facts"><Facts facts={facts} /></div>{end.say && (isFirst(c) ? <p class="cq-advice">{end.say}.</p> : <Staff flow say={() => end.say} />)}<Evening c={c} r={end} commit={redraw} done={(x, bad) => setEve(bad ? 'bad' : x)} next={<button class="btn primary" data-first onClick={leave}>Back to the map</button>} /></div></div>;
  }
  const mod = f.x && f.kind !== 'field' ? MODULES[f.kind] : undefined, turn: { turn: number; of: number; over?: unknown } | undefined = f.o ?? f.a ?? (mod && { ...mod.at(f.x), over: mod.over(f.x) }), trick = c.strat[c.me], can = usable(trick, f.kind, f.attack), me = c.armies.find((a) => a.id === f.mine), yieldTo = canYield(c) && me ? refuge(c, me, f.from) : undefined;
  return (
    <div class="cq cq-fight" style={colours(w, c.me)} ref={top}>
      <div class={`fg fg-on-${look.ground} ${look.winter ? 'fg-winter' : ''} ${look.dry ? 'fg-dry' : ''}`}>
        <div class={`fg-head ${titleOf(c, f).length > 9 ? 'long' : ''}`}><h2>{titleOf(c, f)}</h2><span class="fg-place">{names.myName} against {names.hisName.replace(/^The /, 'the ')}</span>
          {turn && <span class="fg-turns" aria-label={`Turn ${turn.turn} of ${turn.of}`}>{Array.from({ length: turn.of }, (_, i) => <i class={i + 1 < turn.turn ? 'past' : i + 1 === turn.turn ? 'on' : ''} key={i} />)}<span>{turn.over ? '' : turn.turn === turn.of ? 'last turn' : `turn ${turn.turn} of ${turn.of}`}</span></span>}
          {(step === 'field' || step === 'rank' && f.o?.over !== 'dead') && !(f.a ?? (mod && { over: mod.over(f.x) }))?.over && <button class="linkish fg-quick" onClick={settle}>Settle it, {pct(chanceNow(c))}</button>}{step === 'field' && !(f.a ?? (mod && { over: mod.over(f.x) }))?.over && <Staff key={turn?.turn} say={() => fightOpinion(c)} />}<AskKey />
          {menu && <button class="linkish fg-menu" data-back onClick={menu}>Menu</button>}
        </div>
        {step === 'eve' && <div class="cq-eve">
          <Lines c={c} sea={f.kind === 'sea'} wall={f.kind === 'siege' ? (f.attack ? 'his' : 'mine') : undefined} mine={names.mineUnits} his={names.hisUnits} own={f.foe !== undefined || !f.attack ? 1 : 0} />
          <p class="cq-odds"><b>{pct(f.p)}</b> <span>your chance, as the staff see it</span></p>
          <p class="cq-hint">{[f.kind === 'sea' ? `${c.ships[c.me]} ${c.ships[c.me] === 1 ? 'ship' : 'ships'} against ${c.ships[other(c.me)]}. The beaten side loses two` : `${bandsOf(names.mineUnits.length)} against ${names.hisUnits.length}, ${f.kind === 'field' ? `${ON[placeOf(c, f.at).ground]}${wintry(c) && !placeOf(c, f.at).dry ? ', in winter' : ''}` : f.kind === 'siege' ? f.attack ? 'and they have the wall' : 'and you have the wall' : ''}`, names.meAide && `${names.meAide.name} is with you: ${GIFTS[names.meAide.gift]}`, names.himAide && `He has ${names.himAide.name}: ${GIFTS[names.himAide.gift]}`, f.lair && f.attack ? 'He was lying in wait: your men begin tired and shaken' : f.hisUsed.length ? `He has ${TRICKS[f.hisUsed[0]][0].toLowerCase()}: ${TRICKS[f.hisUsed[0]][1]}` : '', f.fleet ? f.attack ? 'Win, and its harbour burns' : 'Win, and your harbour is safe' : f.kind === 'sea' ? f.attack ? 'Win, and your army lands' : 'Win, and he cannot land' : f.lair ? f.attack ? '' : 'You were lying in wait: they begin tired and shaken' : sally(c, f.attack ? c.me : other(c.me), f.at) && f.foe !== undefined && f.mine >= 0 && f.kind === 'field' ? f.attack ? 'The garrison comes out to help you' : 'The garrison comes out to help him' : ''].filter(Boolean).map((x) => `${String(x).replace(/\.$/, '')}.`).join(' ')}</p>
          <div class="cq-verbs">
            <Verb name={quick ? 'Settle it' : 'Fight it yourself'} say={quick ? pct(f.p) : f.line ? 'draw up your men, then one to three minutes' : 'one to three minutes'} onClick={() => { if (quick) settle(); else begin(); }} />
            <Verb name={quick ? 'Fight it yourself' : 'Settle it'} say={quick ? 'one to three minutes' : `at these odds, ${pct(f.p)}`} onClick={() => { if (!quick) settle(); else begin(); }} />
            {trick && trick !== 'night' && <Verb on={f.used.length > 0} name={`Use ${TRICKS[trick][0].toLowerCase()}`} say={TRICKS[trick][1]} why={can ? undefined : 'Not in a fight like this'} onClick={() => { playStrat(c); play('click'); redraw(); }} />}
            {canCut(c) && <Verb name="Cut your way back" say={`${pct(CUT)} of your men are lost`} onClick={() => { cutBack(c); commit(); close(); }} />}
            {yieldTo && <Verb name={`Fall back to ${placeOf(c, yieldTo).name}`} say="nobody is lost but the ground" onClick={() => { yieldGround(c); commit(); close(); }} />}
          </div>
        </div>}
        {step === 'line' && <Lineup c={c} f={f} look={look} commit={redraw} fight={() => { openFight(c); play('battle'); redraw(); }} settle={settle} back={() => setLining(false)} />}
        {step === 'field' && (X ? <X c={c} f={f} commit={redraw} done={finish} down={down} /> : f.a && <Field key="field" a={seen!} own={readWords(c, f)} look={look} way={f.his && clueOf(c, f, f.his)} send={(o) => { weighField(f, f.a!, o); noteTurn(f); takeTurn(dice(c), f.a!, o); redraw(); }} done={finish} downs={2 - (f.downs ?? 0)} down={[0, 1, 2, 3, 4].some((i) => canJoin(c, f, i)) ? down : undefined} />)}
        {step === 'rank' && f.o && <Rank key={`rank${f.o.war?.told === 1 && f.o.turn === 1 ? 'n' : ''}`} o={f.o} v={view} send={(d) => { doDeed(dice(c), f.o!, d); amid(c, f); redraw(); }} done={() => { leaveRank(c, f); redraw(); }} stay={canStay(c, f) ? () => { stay(c, f); play('battle'); redraw(); } : undefined} day={f.a && f.lane !== undefined ? [cap(laneName(f.a, f.lane)), f.a.mine[f.lane].nerve, f.a.foe[f.lane].nerve] : undefined} />}
      </div>
      <Teach key={step} lessons={step === 'line' ? [] : fightHelp(c, f, [0, 1, 2, 3, 4].some((i) => canJoin(c, f, i)))} turn={`${f.at} ${step} ${turn?.turn ?? 0}`} many={isFirst(c) && (step !== 'field' || !showsNext(c))} />
      <Ask c={c} f={f} />
    </div>
  );
}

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
