import { consulship, indiction } from '../engine/fasti';
import { placeLine } from '../engine/place';
import { imperialNames } from '../engine/factionNames';
import { upcoming, whenText } from '../engine/calendar';
import { useEffect, useRef, useState } from 'preact/hooks';

/** Keys typed into a text field or with a modifier are not shortcuts. */
const typing = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof HTMLElement && (e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)));
import { World } from './world';
import { store, useStore, type Tab } from './store';
import type { Background, GameState } from '../engine/game';
import type { Look, Person } from '../engine/types';
import { LookEditor } from './lookEditor';
import { setLook } from './looks';
import { castReady } from './castArt';
import { eraFactionWords } from '../engine/factionNames';
import { rulerWords } from '../engine/rulerWords';
import { hintLine } from '../engine/effects';
import { headOf } from '../engine/rivalState';
import { pledgeOf } from '../engine/bonds';
import { courtier, type CourtRole } from '../engine/courtiers';
import { focusAction } from '../engine/focus';
import { createNewGame, endMonth, loadFromStorage, clearSave } from '../engine/game';
import { EVENTS, cleanPending, resolveEvent, optionLabel } from '../engine/events';
import { BACKGROUNDS, CHILD_START_OK, backgroundDesc, playerPraenomen } from '../engine/newgame';
import { SCENARIOS, scenarioOf, DEFAULT_SCENARIO } from '../data/scenarios';
import { PRAENOMINA_M, PLAYER_NOMINA, COGNOMINA_NEW } from '../data/names';
import { monthsFor } from '../data/world';
import { TRAITS, BIRTH_TRAITS } from '../data/traits';
import { festivalOf } from '../engine/religionState';
import { auc, fmtMoney, player, yearLabel, rankOf, fullName, influenceCap, dignitasFloor, popularityRest, shortName, age } from '../engine/util';
import { MONTHS } from '../data/world';
import { ARCS } from '../engine/arcs';
import { RANKS } from '../data/offices';
import { Modal, Portrait, Marked, EventText } from './common';
import { AskWindow, SavesWindow, overAutosave } from './windows';
import { Lexed, LexiconPanel } from './lexicon';
import { vignetteFor } from './vignettes';
import { Actions, Annals, AnnalsView, Career, Chronicle, Estates, Overview, SideLog } from './panels';
import { Senate } from './senate';
import { Gods } from './gods';
import { Family, Help, People, Republic } from './family';
import { legacyScore } from '../engine/family';
import { birthChristianChance } from '../engine/faithState';
import { ElectionBoard, Procession, TriumphScene } from './scenes';
import { Decisions, newDecisions } from './decisions';
import { TooltipLayer } from './floating';
import { CheatMenu } from './cheats';
import { SettingsWindow } from './settings';
import { Tutorial, startTutorial, tutorialActive, tutorialSeen } from './tutorial';
import { cheatsUsed } from '../engine/cheats';
import { CharacterWindow } from './character';
import { MapWindow } from './provinceMap';
import { kindFor, kindForEvent, moodFor, play, setMood } from './sound';
import { SoundToggle } from './soundToggle';
import { legacyLines } from '../engine/legacyLines';
import { abroadLegacy } from '../engine/famaExterna';
import { DEFAULT_RULES, RULE_KEYS, RULE_LEVELS } from '../engine/rules';
import type { GameRules } from '../engine/types';
import { RULE_TEXT, rulesLine, rulesTip } from './rulesText';

const NAV: { id: Tab; name: string }[] = [
  { id: 'overview', name: 'Overview' },
  { id: 'actions', name: 'Actions' },
  { id: 'decisions', name: 'Decisions' },
  { id: 'career', name: 'Career' },
  { id: 'senate', name: 'Senate' },
  { id: 'family', name: 'Family' },
  { id: 'estates', name: 'Estates' },
  { id: 'people', name: 'Houses' },
  { id: 'republic', name: 'Republic' },
  { id: 'world', name: 'World' },
  { id: 'gods', name: 'Gods' },
  { id: 'chronicle', name: 'Chronicle' },
  { id: 'annals', name: 'Annals' },
  { id: 'help', name: 'Guide' },
];

export function App() {
  const st = useStore();
  const g = st.game;
  useEffect(() => { setMood(g ? moodFor(g) : 'peace'); }); // the music follows the house: war, mourning, a triumph
  return (
    <>
      {g ? <GameScreen s={g} key={st.gameNo} /> : <TitleScreen key={st.gameNo} />}
      <AskWindow />
      <TooltipLayer />
      <div class={`toasts at-${st.prefs.notePlace}`}>{st.toasts.map((t) => (
        <div class={`toast ${t.tablet ? 'tablet' : t.title ? 'note' : ''}`} key={t.id} onClick={() => st.dismiss(t.id)} title="Click to dismiss">
          {t.title && <b class="toast-title">{t.title}</b>}
          <Marked text={t.text} />
        </div>
      ))}</div>
    </>
  );
}

// ————————————————— Title —————————————————
function TitleScreen() {
  const saved = loadFromStorage();
  const [mode, setMode] = useState<'menu' | 'new'>(saved ? 'menu' : 'new');
  const [saves, setSaves] = useState(false);
  if (mode === 'menu' && saved) {
    return (
      <div class="title-screen">
        <div class="title-card">
          <h1>FIRST CITIZEN</h1>
          <div class="sub">{saved.era === 'principate' ? 'A life in the Roman Empire' : 'A life in the Roman Republic'}</div>
          <div class="card" style={{ textAlign: 'center' }}>
            <p>Continue as <b>{fullName(player(saved))}</b>, {RANKS[rankOf(saved, player(saved))].name}, {monthsFor(saved.year)[saved.month]} {yearLabel(saved.year)}?</p>
            <div class="row" style={{ justifyContent: 'center' }}>
              <button class="btn primary" onClick={() => store.setGame(saved)}>Continue</button>
              <button class="btn" onClick={() => setMode('new')}>New Game</button>
              <button class="btn" onClick={() => setSaves(true)}>Saved games</button>
            </div>
          </div>
        </div>
        {saves && <SavesWindow onClose={() => setSaves(false)} />}
      </div>
    );
  }
  return <>
    <NewGame onBack={saved ? () => setMode('menu') : undefined} onSaves={() => setSaves(true)} />
    {saves && <SavesWindow onClose={() => setSaves(false)} />}
  </>;
}

/** the player before the game exists: a man of the chosen year and age, only to be looked at */
function sitter(year: number, a: number, look: Look): { s: GameState; p: Person } {
  const p = { id: 'sitter', praenomen: 'Marcus', nomen: 'Tullius', gender: 'm', birthYear: year - a - (year > 0 && year - a <= 0 ? 1 : 0), birthMonth: 0, familyId: 'house', alive: true, traits: [], health: 80, offices: [], childrenIds: [], look } as unknown as Person;
  return { p, s: { year, month: 6, people: { sitter: p }, families: {}, playerId: 'sitter', playerFamilyId: 'house', magistrates: {}, player: { houseHistory: [] }, flags: {}, sflags: {} } as unknown as GameState };
}

/** the longest name the lists and cards have room for */
const NAME_MAX = 18;

function NewGame({ onBack, onSaves }: { onBack?: () => void; onSaves: () => void }) {
  const [praenomen, setPraenomen] = useState('Marcus');
  const [nomen, setNomen] = useState(PLAYER_NOMINA[Math.floor(Math.random() * PLAYER_NOMINA.length)]);
  const [cognomen, setCognomen] = useState('');
  const [bg, setBg] = useState<Background>('nobilis');
  const [scen, setScen] = useState(DEFAULT_SCENARIO);
  const sc = scenarioOf(scen);
  const pickScen = (id: string) => { setScen(id); if (!scenarioOf(id).backgrounds.includes(bg)) setBg('nobilis'); };
  const [diff, setDiff] = useState<GameState['difficulty']>('normal');
  const [rules, setRules] = useState<GameRules>({ ...DEFAULT_RULES });
  const [traits, setTraits] = useState<string[]>([]);
  const [faith, setFaith] = useState<'pagan' | 'christian' | 'fate'>('fate');
  const [startAge, setStartAge] = useState(16);
  const [look, setLookState] = useState<Look>({});
  const [lookAge, setLookAge] = useState(0);
  const empire = sc.era === 'principate' && sc.year >= 50;
  const origin = bg === 'provincial' || bg === 'socius' ? sc.auxLevy ?? sc.levy : 'italia';
  const odds = empire ? birthChristianChance(sc.year, origin) : 0;
  const toggleTrait = (t: string) => {
    if (traits.includes(t)) setTraits(traits.filter((x) => x !== t));
    else if (traits.length < 2) {
      const opp = TRAITS[t].opposite;
      setTraits([...traits.filter((x) => x !== opp), t]);
    }
  };
  return (
    <div class="title-screen">
      <div class="title-card">
        <h1>FIRST CITIZEN</h1>
        <div class="sub">{sc.tagline}</div>
        <TitleVignette id={sc.id} year={sc.year} />
        <h2>When</h2>
        <div class="scenarios">
          {SCENARIOS.map((x) => (
            <button class={`btn scen-option ${scen === x.id ? 'sel' : ''}`} key={x.id} onClick={() => pickScen(x.id)}>
              <b>{x.name}</b>
              <div class="small muted">{x.year < 0 ? `${-x.year} BC` : `AD ${x.year}`}{x.id === DEFAULT_SCENARIO ? ' · best first game' : ''}</div>
            </button>
          ))}
        </div>
        <div class="small scen-intro">{sc.intro}</div>
        <h2 style={{ marginTop: 16 }}>Your name</h2>
        <div class="row">
          <select aria-label="Praenomen (first name)" value={praenomen} onChange={(e) => setPraenomen((e.target as HTMLSelectElement).value)}>
            {PRAENOMINA_M.map((p) => <option key={p}>{p}</option>)}
          </select>
          <input maxLength={NAME_MAX} aria-label="Nomen (family name)" value={nomen} onInput={(e) => setNomen((e.target as HTMLInputElement).value)} placeholder="Nomen (family name)" style={{ width: 150 }} />
          <input maxLength={NAME_MAX} aria-label="Cognomen (optional)" value={cognomen} onInput={(e) => setCognomen((e.target as HTMLInputElement).value)} placeholder="Cognomen (optional)" style={{ width: 190 }} list="cogs" />
          <datalist id="cogs">{COGNOMINA_NEW.map((c) => <option value={c} key={c} />)}</datalist>
        </div>
        {(() => {
          // a famous Roman of these years keeps his name: say so before the game begins (engine/newgame.ts, playerPraenomen)
          const nm = nomen.trim().replace(/^./, (c) => c.toUpperCase());
          const cog = cognomen.trim() || undefined;
          const real = nm ? playerPraenomen({ praenomen, nomen: nm, cognomen: cog, scenario: scen }) : praenomen;
          return real !== praenomen && <div class="small muted">{[praenomen, nm, cog].filter(Boolean).join(' ')} is the name of a famous Roman of these years: you will be {[real, nm, cog].filter(Boolean).join(' ')}.</div>;
        })()}
        <h2 style={{ marginTop: 16 }}>Your birth</h2>
        <div class="grid2">
          {sc.backgrounds.map((k) => {
            const b = BACKGROUNDS[k];
            return (
              <button class={`btn bg-option ${bg === k ? 'sel' : ''}`} onClick={() => setBg(k)} key={k}>
                <b>{b.name}</b>
                <div class="small">{backgroundDesc(k, scen)}</div>
                <div class="small muted">{fmtMoney(b.money)} denarii · ancestry {b.prestige} · {b.clients} clients</div>
              </button>
            );
          })}
        </div>
        <h2 style={{ marginTop: 16 }}>Your nature <span class="small muted">(choose up to 2, or leave to fate)</span></h2>
        <div class="traits">
          {BIRTH_TRAITS.map((t) => (
            <button class={`btn small ${traits.includes(t) ? 'primary' : ''}`} key={t} onClick={() => toggleTrait(t)} data-tip={TRAITS[t].desc}>{TRAITS[t].name}</button>
          ))}
        </div>
        {empire && <>
          <h2 style={{ marginTop: 16 }}>Your faith <span class="small muted">(the house you were raised in)</span></h2>
          <div class="row">
            <button class={`btn ${faith === 'pagan' ? 'primary' : ''}`} onClick={() => setFaith('pagan')}>The gods of Rome</button>
            <button class={`btn ${faith === 'christian' ? 'primary' : ''}`} onClick={() => setFaith('christian')}>Christian, baptised as a child</button>
            <button class={`btn ${faith === 'fate' ? 'primary' : ''}`} onClick={() => setFaith('fate')}>As fate wills ({odds < 0.01 ? '<1' : Math.round(odds * 100)}% Christian)</button>
          </div>
          <div class="small muted" style={{ marginTop: 4 }}>{odds < 0.01 ? 'The Christians are a tiny, illegal sect; a Christian upbringing would be rare and secret.' : `Born ${origin === 'italia' ? 'in Italy' : `in ${origin.replace(/_/g, ' ')}`} in ${sc.year - 16 > 0 ? `AD ${sc.year - 16}` : 'these years'}: about ${Math.round(odds * 100)} in 100 boys like you were raised Christian${sc.persecution ? ', and the persecution has just begun' : ''}. The Christians are thicker in the Greek East and Africa than in the West.`} You can convert later, through instruction and baptism.</div>
        </>}
        <h2 style={{ marginTop: 16 }}>Begin as <span class="small muted">(a boy is a ward: a guardian runs the estate until he comes of age at 16, or at 14–15 if he is a prodigy)</span></h2>
        <div class="row">
          {[16, 13, 10, 7, 3].map((a) => (
            <button class={`btn ${startAge === a ? 'primary' : ''}`} key={a} disabled={a < 16 && !CHILD_START_OK(bg)} onClick={() => setStartAge(a)}>
              {a === 16 ? 'A man of sixteen' : a === 13 ? 'A boy of thirteen' : a === 10 ? 'A boy of ten' : a === 7 ? 'A boy of seven' : 'A child of three'}
            </button>
          ))}
        </div>
        {startAge < 16 && !CHILD_START_OK(bg) && <div class="small muted" style={{ marginTop: 4 }}>This background begins at sixteen.</div>}
        {castReady && <><h2 style={{ marginTop: 16 }}>Your face</h2>
        <div class="small muted" style={{ marginBottom: 8 }}>Your children will take after you. You can change your appearance at any time during the game, from your own card.</div>
        {(() => {
          const now = CHILD_START_OK(bg) ? startAge : 16, a = lookAge || now;
          return <>
            <LookEditor {...sitter(sc.year, a, look)} preview="new" change={(x) => setLookState((l) => { const p = { look: l } as Person; setLook(p, x); return p.look ?? {}; })} />
            <div class="row"><span class="small muted">See yourself at</span>{[now, 30, 45, 57, 70].map((n, i) => <button class={`btn small ${a === n ? 'primary' : ''}`} key={n} onClick={() => setLookAge(i ? n : 0)}>{n}</button>)}</div>
          </>;
        })()}</>}
        <h2 style={{ marginTop: 16 }}>Difficulty</h2>
        <div class="row">
          {(['easy', 'normal', 'hard'] as const).map((d) => (
            <button class={`btn ${diff === d ? 'primary' : ''}`} key={d} onClick={() => setDiff(d)}>{d === 'easy' ? 'Easy — Fortuna smiles' : d === 'normal' ? 'Normal' : 'Hard — Rome is cruel'}</button>
          ))}
        </div>
        {/* the rules of the world (engine/rules.ts): each dial moves one thing by the factor its line states */}
        <h2 style={{ marginTop: 16 }}>The world's rules</h2>
        <div class="small muted" style={{ marginBottom: 8 }}>The middle choice of each is the ordinary world. They hold for you and your heirs; the menu shows them during the game.</div>
        <div class="rule-dials">
          {RULE_KEYS.map((k) => (
            <div class="rule-dial" key={k}>
              <div class="rule-name">{RULE_TEXT[k].name}</div>
              <div>
                <div class="seg" role="group" aria-label={RULE_TEXT[k].name}>
                  {RULE_LEVELS.map((lv) => (
                    <button class={`btn small ${rules[k] === lv ? 'primary' : ''}`} key={lv} aria-pressed={rules[k] === lv} data-tip={RULE_TEXT[k].desc(lv)} onClick={() => setRules((r) => ({ ...r, [k]: lv }))}>{RULE_TEXT[k].label[lv]}</button>
                  ))}
                </div>
                <div class="small muted rule-desc">{RULE_TEXT[k].desc(rules[k])}</div>
              </div>
            </div>
          ))}
        </div>
        <div class="row begin-bar" style={{ marginTop: 20, justifyContent: 'center' }}>
          {onBack ? <button class="btn" onClick={onBack}>Back</button> : <button class="btn" onClick={onSaves}>Saved games</button>}
          <button class="btn primary" style={{ fontSize: 18, padding: '10px 28px' }} disabled={!nomen.trim()} onClick={() => {
            const nm = nomen.trim().replace(/^./, (c) => c.toUpperCase());
            const firstGame = !tutorialSeen();
            overAutosave('Begin a new life?', 'Begin', () => {
            store.setGame(createNewGame({ praenomen, nomen: nm, cognomen: cognomen.trim() || undefined, background: bg, difficulty: diff, rules, traits, scenario: scen, faith: empire ? faith : undefined, startAge: CHILD_START_OK(bg) ? startAge : 16, look }));
            if (firstGame) startTutorial();
            });
          }}>Begin</button>
        </div>
        <p class="small muted" style={{ textAlign: 'center', marginTop: 14 }}>An original game inspired by Roman life-sims and grand strategy. Historical families; fictional individuals.</p>
      </div>
    </div>
  );
}

// ————————————————— Game —————————————————
/** The colours of the age: the Republic's red, the Caesars' purple, the late empire's blue and gold. */
function eraDress(s: GameState): 'republic' | 'empire' | 'late' {
  return !imperialNames(s) ? 'republic' : s.year >= 284 ? 'late' : 'empire';
}

function GameScreen({ s }: { s: GameState }) {
  const st = store;
  const p = s.player;
  const pc = player(s);
  const [menu, setMenu] = useState(false);
  const [resultPrefs, setResultPrefs] = useState(false);
  cleanPending(s);
  const pending = s.pending[0];
  // with actions left, the first click asks (on the button itself) and the second ends the month
  const [armed, setArmed] = useState(false);
  const doEnd = () => {
    if (s.pending.length) return;
    if (p.actionsLeft > 0 && !(p.focus && focusAction(s, p.focus)) && !tutorialActive() && !armed) { setArmed(true); setTimeout(() => setArmed(false), 4000); return; }
    setArmed(false);
    const before = p.money;
    const focusName = p.focus && p.actionsLeft > 0 ? focusAction(s, p.focus) : undefined;
    const rep = endMonth(s, st.vote === 'unset' ? pledgeOf(s)?.stance ?? 'abstain' : st.vote); // a promised vote is cast unless you choose otherwise
    st.vote = 'unset';
    play(s.gameOver ? 'death' : 'turn');
    if (!s.gameOver) st.tablet(`${monthsFor(s.year)[s.month]} ${yearLabel(s.year)}. Income +${fmtMoney(rep.income)}, upkeep −${fmtMoney(rep.upkeep)} (net ${p.money > before ? '+' : ''}${fmtMoney(p.money - before)}).${focusName ? ' Your unused actions went to your focus: see the log.' : ''}`);
    st.commit();
  };
  // Enter ends the month (twice with actions left, as the button does) when no window is open
  const endRef = useRef(doEnd); endRef.current = doEnd;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || typing(e)) return;
      const on = e.target as HTMLElement | null;
      if (on?.closest?.('button, a, summary, select, label, [role=button], [tabindex]:not([tabindex="-1"])')) return; // Enter works the thing it stands on
      if (st.lastResult && !st.game?.pending.length) { e.preventDefault(); st.lastResult = undefined; st.emit(); return; } // Enter dismisses a result window
      if (document.querySelector('.modal')) return;
      e.preventDefault(); endRef.current();
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  const badges: Partial<Record<Tab, number>> = {
    senate: s.senate.motion && pc.senator && p.inRome && !s.senate.motion.playerSpoke ? 1 : 0,
    actions: p.actionsLeft,
    decisions: newDecisions(s),
  };
  return (
    <div class="app" data-era={eraDress(s)}>
      <div class="topbar">
        <span class="brand" onClick={() => setMenu(true)} title="Menu">First Citizen</span>
        <span class="date">{monthsFor(s.year)[s.month]} {yearLabel(s.year)} <span class="auc">{indiction(s) ? `indiction ${indiction(s)}` : `AUC ${auc(s.year)}`}</span>{(() => { const l = placeLine(s); return l ? <span class="place" title={`Where you are: ${l}`}>{l}</span> : null; })()}{consulship(s) ? <span class="cos" title={`Romans named each year after its two consuls: ${consulship(s)}`}>{cap(consulship(s))}</span> : null}<Ahead s={s} /></span>
        <div class="res">
          <Res lbl="Denarii" val={fmtMoney(p.money)} tip="Your cash. Income and upkeep are settled at the end of each month." bad={p.money < 0} />
          <Res lbl="Dignitas" val={String(pc.dignitas)} tip={`Prestige: your standing among the Roman elite. Your offices and triumphs guarantee ${dignitasFloor(s)}; anything above that fades by about 1% of the excess each month${pc.dignitas > dignitasFloor(s) ? ` (about −${Math.max(1, Math.round((pc.dignitas - dignitasFloor(s)) * 0.01))} a month now)` : ''}. Hold office to raise the floor.`} />
          <Res lbl="Influence" val={String(p.influence)} tip={`Political capital to spend on lobbying, laws and favours. The most you can hold now is ${influenceCap(s)}: it rises with your rank (office) and your dignitas.`} />
          <Res lbl="Popularity" val={String(Math.round(p.popularity))} tip={`Favour of the common people. Left alone it drifts back towards ${popularityRest(s)} (a little each month); higher office raises that level.`} />
          <Res lbl="Health" val={String(Math.round(pc.health))} tip="If it reaches zero, you die." bad={pc.health < 30} />
          <Res lbl="Stress" val={String(Math.round(p.stress))} tip="High stress harms health and costs actions." bad={p.stress > 70} />
        </div>
        <div class="pips" title="Actions left this month">{Array.from({ length: Math.max(3, p.actionsLeft) }, (_, i) => <span class={`pip ${i < p.actionsLeft ? 'on' : ''}`} key={i} />)}</div>
        <SoundToggle />
        <button class={`end-btn ${armed ? 'armed' : ''}`} onClick={doEnd} disabled={!!s.pending.length || !!s.gameOver}>{armed ? `${p.actionsLeft} action${p.actionsLeft > 1 ? 's' : ''} unused. End anyway?` : 'End Month'}<kbd class="key">Enter</kbd></button>
      </div>
      <div class="body">
        <nav class="nav">
          {NAV.map((n) => (
            <button class={st.tab === n.id ? 'active' : ''} data-tab={n.id} onClick={() => st.setTab(n.id)} key={n.id}>
              <span class="nav-name">{n.id === 'republic' && imperialNames(s) ? 'Empire' : n.name}</span>
              {badges[n.id] ? <span class="badge">{badges[n.id]}</span> : null}
            </button>
          ))}
        </nav>
        <main class="main">
          {st.tab === 'overview' && <Overview s={s} />}
          {st.tab === 'actions' && <Actions s={s} />}
          {st.tab === 'decisions' && <Decisions s={s} />}
          {st.tab === 'career' && <Career s={s} />}
          {st.tab === 'senate' && <Senate s={s} />}
          {st.tab === 'family' && <Family s={s} />}
          {st.tab === 'estates' && <Estates s={s} />}
          {st.tab === 'people' && <People s={s} />}
          {st.tab === 'republic' && <Republic s={s} />}
          {st.tab === 'world' && <World s={s} />}
          {st.tab === 'gods' && <Gods s={s} />}
          {st.tab === 'chronicle' && <Chronicle s={s} />}
          {st.tab === 'annals' && <AnnalsView s={s} />}
          {st.tab === 'help' && <Help />}
        </main>
        <aside class="side"><SideLog s={s} /></aside>
      </div>
      {/* the map stays open under events and results, so an order given from it keeps your place */}
      {!st.personId && st.mapView && !s.gameOver && <MapWindow s={s} v={st.mapView} />}
      {pending && !s.gameOver && <EventModal s={s} />}
      {!pending && !st.lastResult && st.personId && !s.gameOver && <CharacterWindow s={s} id={st.personId} />}
      {!pending && st.lastResult && !s.gameOver && (
        <Modal onClose={() => { st.lastResult = undefined; st.emit(); }}>
          <h2>{st.lastResult.title}</h2>
          <div class="result"><Lexed text={st.lastResult.text} year={s.year} marked /></div>
          <div style={{ textAlign: 'center' }}><button class="btn primary" onClick={() => { st.lastResult = undefined; st.emit(); }}>Continue</button></div>
          <div class="result-foot"><button class="linkish small" onClick={() => { st.lastResult = undefined; setResultPrefs(true); st.emit(); }}>Show results as notes, or not at all</button></div>
        </Modal>
      )}
      {s.gameOver && <GameOver s={s} />}
      {menu && <GameMenu s={s} onClose={() => setMenu(false)} />}
      {resultPrefs && <SettingsWindow onClose={() => setResultPrefs(false)} />}
      <Tutorial s={s} />
    </div>
  );
}

/** labels that fit a sixth of a phone's width */
const SHORT_LBL: Record<string, string> = { Influence: 'Influ.', Popularity: 'Popul.', Dignitas: 'Dignit.' };

function Res({ lbl, val, tip, bad }: { lbl: string; val: string; tip: string; bad?: boolean }) {
  return (
    <div class="res-item" data-tip={tip}>
      <span class="lbl"><span class="lbl-long">{lbl}</span><span class="lbl-short">{SHORT_LBL[lbl] ?? lbl}</span></span>
      <span class="val" style={bad ? { color: '#ff9b84' } : undefined}>{val}</span>
    </div>
  );
}

/** The head of a crisis scene: the sky over the city, the arc and its stages, the date. */
function SceneHead({ s, arc, title }: { s: GameState; arc: { id: string; stage: number; of: number }; title: string }) {
  return (
    <div class="scene-head">
      <div class="scene-sky" aria-hidden="true"><i class="scene-temple" /></div>
      <div class="scene-words">
        <div class="scene-arc">{ARCS[arc.id]?.title ?? ''}</div>
        <h2 class="scene-title">{title}</h2>
        <div class="scene-date">{MONTHS[s.month]} {yearLabel(s.year)}</div>
        {arc.of > 1 && (
          <ol class="scene-steps" aria-label={`Stage ${arc.stage} of ${arc.of}`}>
            {Array.from({ length: arc.of }, (_, i) => <li key={i} class={i + 1 < arc.stage ? 'past' : i + 1 === arc.stage ? 'now' : ''} />)}
          </ol>
        )}
      </div>
    </div>
  );
}

/** The people an event is about, from its context: named persons, the heads of named houses, a courtier. */
function castOf(s: GameState, ctx: Record<string, string | number>): Person[] {
  const out: Person[] = [];
  const add = (p?: Person) => { if (p && p.alive && p.id !== s.playerId && !out.some((q) => q.id === p.id)) out.push(p); };
  for (const [k, v] of Object.entries(ctx)) {
    if (typeof v !== 'string' || !v) continue;
    if (s.people[v]) add(s.people[v]);
    else if (s.families[v] && !s.families[v].isPlayer && /^(fam|second|a|b|house)$/.test(k)) add(headOf(s, s.families[v]));
    else if (k === 'role') add(courtier(s, v as CourtRole));
  }
  return out.slice(0, 3);
}

/** The emblem of each starting age, carved: Hannibal's war, the Gracchi's grain, the allies' shields, Catiline's dagger, the contested crown of AD 68, Trajan's eagles, the altar of Decius' certificates, Diocletian's edict, and Constantine's labarum. */
const SCEN_EMBLEM: Record<string, string> = { hannibal: '⚔', gracchi: '🌾', social: '🛡', catiline: '🗡', nero: '👑', trajan: '🦅', decius: '🔥', diocletian: '📜', constantine: '🦅' };
function TitleVignette({ id, year }: { id: string; year: number }) {
  const art = vignetteFor(SCEN_EMBLEM[id] ?? '🏛', year);
  return art ? <div class="title-vignette" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} /> : null;
}

/** A framed band of portraits for the people in the scene (their coins say who they are: no emoji beside them); with nobody
 * to show, the carved relief of the scene's emblem, or nothing where none is drawn. */
function CastStrip({ s, glyph, ctx }: { s: GameState; glyph: string; ctx: Record<string, string | number> }) {
  const cast = castOf(s, ctx);
  if (!cast.length) {
    const art = vignetteFor(glyph, s.year);
    return art ? <div class="vignette" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} /> : null;
  }
  return (
    <div class="cast-strip">
      {cast.map((p) => <div class="cast-member" key={p.id}><Portrait p={p} s={s} /><div class="cast-name">{shortName(p)}<span>{age(s, p)}</span></div></div>)}
    </div>
  );
}

function EventModal({ s }: { s: GameState }) {
  const pe = s.pending[0];
  const ev = EVENTS[pe.eventId];
  const [result, setResult] = useState<{ id: string; text: string } | null>(null);
  // number keys choose among the options shown (1 is the first visible option)
  const choose = (i: number) => {
    const title = ev.title(s, pe.ctx);
    const text = resolveEvent(s, i);
    play(kindFor(text));
    store.report(title, text, 'event');
    setResult(null);
    store.commit();
  };
  const chooseRef = useRef(choose); chooseRef.current = choose;
  useEffect(() => { play(kindForEvent(pe.eventId, ev?.image)); }, [pe]); // a lyre as each event opens; a horn for a battle, the crowd for an election
  const shown = ev ? ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx)) : [];
  const shownRef = useRef(shown); shownRef.current = shown;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || !/^[1-9]$/.test(e.key) || document.querySelectorAll('.modal').length > 1) return;
      const pick = shownRef.current[Number(e.key) - 1];
      if (!pick || pick.o.blocked?.(s, pe.ctx)) return;
      e.preventDefault(); chooseRef.current(pick.i);
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [pe]);
  if (!ev) {
    s.pending.shift();
    return null;
  }
  return (
    <Modal size={ev.arc ? 'scene' : undefined}>
      {ev.arc ? <SceneHead s={s} arc={ev.arc} title={rulerWords(s, ev.title(s, pe.ctx))} /> : <>
        <CastStrip s={s} glyph={ev.image ?? '🏛'} ctx={pe.ctx} />
        <h2>{rulerWords(s, ev.title(s, pe.ctx))}</h2>
      </>}
      {(pe.eventId === 'election_won' || pe.eventId === 'election_lost') && s.player.lastElection?.office === pe.ctx.office && <ElectionBoard s={s} />}
      {pe.eventId === 'triumph' && <TriumphScene s={s} />}
      {ev.image === '✉' ? <div class="letter-sheet"><EventText text={rulerWords(s, ev.text(s, pe.ctx))} year={s.year} /></div> : <EventText text={rulerWords(s, ev.text(s, pe.ctx))} year={s.year} />}
      <div class="opts">
        {shown.map(({ o, i }, n) => {
          const why = o.blocked?.(s, pe.ctx);
          return (
            <button class="btn opt" disabled={!!why} key={i} onClick={() => choose(i)}>
              {n < 9 && <kbd class="key">{n + 1}</kbd>}{optionLabel(s, o, pe.ctx)}
              {(o.hint || why) && <span class="hint">{why ?? rulerWords(s, eraFactionWords(s, hintLine(o.hint?.(s, pe.ctx) ?? '')))}</span>}
            </button>
          );
        })}
      </div>
      {result && <div class="result"><Lexed text={result.text} year={s.year} marked /></div>}
    </Modal>
  );
}

function GameOver({ s }: { s: GameState }) {
  const [annals, setAnnals] = useState(false);
  return (
    <Modal>
      <Procession s={s} />
      <h2>The End of a House</h2>
      <div class="text">{s.gameOver!.reason}</div>
      {s.sflags.epitaph ? <div class="text" style={{ textAlign: 'center', fontStyle: 'italic' }}>On the stone by the road: “{s.sflags.epitaph}”</div> : null}
      {s.sflags.portrait ? <div class="text" style={{ textAlign: 'center', fontStyle: 'italic' }}>In the atrium his bust stands, {s.sflags.portrait}.</div> : null}
      <div class="card">
        <div><b>Legacy score: {legacyScore(s).toLocaleString()}</b></div>
        {cheatsUsed(s) > 0 && <div class="small muted">Cheats were used in this game ({cheatsUsed(s)}).</div>}
        <div class="small">Generations: {s.player.generation} · Triumphs: {s.player.triumphs} · Laws carried: {s.stats.lawsPassed} · Years played: {Math.round(s.stats.monthsPlayed / 12)}</div>
        {legacyLines(s).length > 0 && <div class="small" style={{ marginTop: 6 }}><b>What he left</b><ul>{legacyLines(s).map((l, i) => <li key={i}>{l}</li>)}</ul></div>}
        {abroadLegacy(s).length > 0 && <div class="small" style={{ marginTop: 6 }}><b>His name abroad</b><ul>{abroadLegacy(s).map((l, i) => <li key={i}>{l}</li>)}</ul></div>}
        <ul class="small">{s.player.houseHistory.slice(-12).map((h, i) => <li key={i}>{h}</li>)}</ul>
      </div>
      {annals ? <div class="annals-scroll"><Annals s={s} /></div> : null}
      <div style={{ textAlign: 'center', display: 'flex', gap: 8, justifyContent: 'center' }}>
        <button class="btn" onClick={() => setAnnals(!annals)}>{annals ? 'Close the annals' : 'Read the annals of the house'}</button>
        <button class="btn primary" onClick={() => { clearSave(); store.setGame(undefined); }}>Begin a new house</button>
      </div>
    </Modal>
  );
}

function GameMenu({ s, onClose }: { s: GameState; onClose: () => void }) {
  const [saves, setSaves] = useState(false);
  const [cheats, setCheats] = useState(false);
  const [settings, setSettings] = useState(false);
  const [lexicon, setLexicon] = useState(false);
  if (saves) return <SavesWindow s={s} onClose={() => setSaves(false)} />;
  if (lexicon) return <Modal onClose={() => setLexicon(false)}><LexiconPanel year={s.year} /></Modal>;
  if (cheats) return <CheatMenu s={s} onClose={() => { setCheats(false); onClose(); }} />;
  if (settings) return <SettingsWindow onClose={() => setSettings(false)} />;
  return (
    <Modal onClose={onClose}>
      <h2>Menu</h2>
      <div class="opts" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button class="btn" onClick={() => setSaves(true)}>Saved games: keep, open, carry elsewhere</button>
        <button class="btn" onClick={() => setSettings(true)}>Settings: colours, pop-ups and sound</button>
        <button class="btn" onClick={() => { store.setTab('help'); onClose(); }}>How to play</button>
        <button class="btn" onClick={() => setLexicon(true)}>Lexicon of Roman words</button>
        <button class="btn" onClick={() => { startTutorial(); onClose(); }}>Tutorial</button>
        <button class="btn" onClick={() => setCheats(true)}>Cheats{cheatsUsed(s) ? ` (used ${cheatsUsed(s)})` : ''}</button>
        <button class="btn" onClick={() => overAutosave('Leave this life and begin another?', 'Leave it', () => { clearSave(); store.setGame(undefined); })}>New game</button>
        <button class="btn primary" onClick={onClose}>Return to Rome</button>
      </div>
      <p class="small muted" style={{ marginTop: 12 }} data-tip={rulesTip(s)}>The rules of this world: {rulesLine(s)}.</p>
      <p class="small muted" style={{ marginTop: 12 }}>Seed {s.seed} · Save version {s.version}{cheatsUsed(s) ? ' · Cheats used' : ''}</p>
    </Modal>
  );
}

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** What the calendar holds next, on one line under the date: the festival, and the nearest date of your own. */
function Ahead({ s }: { s: GameState }) {
  const coming = upcoming(s);
  const own = coming[0];
  let fest = '';
  for (let d = 0; d < 12 && !fest; d++) {
    const f = festivalOf(s.year, (s.month + d) % 12);
    if (f) fest = `${f} ${whenText(d)}`;
  }
  const parts = [own && `${own.text} ${whenText(own.months)}`, fest].filter((x): x is string => !!x);
  if (!parts.length) return null;
  const tip = [...coming.map((c) => `${cap(c.text)}: ${whenText(c.months)}`), 'The festivals of the year: Lupercalia and Parentalia (Feb), Megalesia (Apr), Floralia (May), Ludi Romani (Sep), Ludi Plebeii (Nov), Saturnalia (Dec). You keep them only when in Rome.'].join('\n');
  return <span class="next-fest" data-tip={tip}>{cap(parts.join('; '))}</span>;
}
