import { natureVignette } from './vignettes';
import { FREED_AGES, freedAge, SERVILE } from '../engine/libertusState';
import { dated } from '../data/datedThings';
// The title screen, and the making of a new life in six pages: the age, the town he is born in, his family, the person, his nature, and what it comes to.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { commandStart, IN_COMMAND, IN_OFFICE, IN_STAFF, legateStart, officeStart, type OfficeStart } from '../engine/inOffice';
import { autosaveDamaged, autosaveText, createNewGame, describeSave, loadFromStorage, type Background, type GameState } from '../engine/game';
import { BACKGROUNDS, CHILD_START_OK, backgroundDesc, playerPraenomen } from '../engine/newgame';
import { birthChristianChance } from '../engine/faithState';
import { DEFAULT_RULES, RULE_KEYS, RULE_LEVELS } from '../engine/rules';
import { Pace } from './pace';
import type { GameRules, Look, Person } from '../engine/types';
import { fmtMoney, yearLabel } from '../engine/util';
import { COGNOMINA_NEW, PLAYER_NOMINA, PRAENOMINA_M } from '../data/names';
import { boyhoodOf, DEFAULT_SCENARIO, SCENARIOS, scenarioOf } from '../data/scenarios';
import { BIRTH_TRAITS, TRAITS } from '../data/traits';
import { castReady } from './castArt';
import { moveFocus, typing } from './keys';
import { bloodOf, faceIndex, setLook, wallOf } from './looks';
import { LookEditor } from './lookEditor';
import { RULE_TEXT } from './rulesText';
import { Portrait } from './common';
import { SettingsWindow } from './settings';
import { loadHeard, store, useStore } from './store';
import { titleScene } from './titleScene';
import { SAMPLES } from '../engine/samples';
import { trySample } from './sample';
import { ConquestPage } from './conquest';
import { PracticePage } from './practice';
import { doorOf, type Door } from '../engine/conquest/door';
import type { HomeDoor } from '../engine/conquest/domum';
import { HEIRS } from '../engine/avitumState';
import { warLine } from './conquestKeep';
import { startTutorial, tutorialSeen } from './tutorial';
import { aloneWords, familyWords, FamilyQuestions, giftLine, placeFor, PlacePage } from './patria';
import { PATRIA_BY_ID } from '../data/origines';
import { comesOf, mayBeAlone, wasLeft, type Origin } from '../engine/origoState';
import { placePlate, type Land, type PlaceId, type PlaceView } from './placeArt';
import { tallPlate } from './placeTall';
import { SavesWindow, overAutosave, saveDate } from './windows';

export const NATURES = [...BIRTH_TRAITS].sort((a, b) => Number(!TRAITS[a].opposite) - Number(!TRAITS[b].opposite));
export function TitleScreen() {
  useStore(); // another tab may play on while the title stands here (ui/store.ts)
  const text = autosaveText();
  const saved = useMemo(() => loadFromStorage(), [text]);
  const damaged = useMemo(() => autosaveDamaged(), [text]);
  const [mode, setMode] = useState<'menu' | 'new' | 'try' | 'war' | 'day' | 'drill'>(store.wantsNew ? 'new' : 'menu');
  const [win, setWin] = useState<'saves' | 'settings'>(), [door, setDoor] = useState<Door & Partial<HomeDoor>>();
  const menu = useRef<HTMLElement>(null);
  useEffect(() => { store.wantsNew = false; }, []);
  useEffect(() => { if (mode !== 'new') menu.current?.querySelector('button')?.focus({ preventScroll: true }); }, [mode]);
  const life = saved && describeSave(saved);
  const [name] = useState(anyName);
  if (mode === 'war' || mode === 'day') return <ConquestPage onBack={() => setMode('menu')} battles={mode === 'day'} onLive={(w, home) => { setDoor({ ...doorOf(w), ...home }); setMode('new'); }} />;
  if (mode === 'drill') return <PracticePage back={() => setMode('menu')} war={() => setMode('war')} />;
  return (
    <div class={`title-scene ${mode === 'new' ? 'under' : ''}`}>
      <div class="ts" dangerouslySetInnerHTML={{ __html: titleScene() }} />
      {mode === 'new' ? <NewGame first={name} door={door} onBack={() => { setDoor(undefined); setMode('menu'); }} /> : (
        <div class={`title-words ${mode === 'try' ? 'brief' : ''}`}>
          <h1><span>First</span> <span>Citizen</span></h1>
          <p class="title-hook">One family. Five centuries of Rome.</p>
          {mode === 'try' ? (
            <nav class="title-menu" aria-label="Try a scene" ref={menu}>
              <button onClick={() => setMode('day')}><b>A great battle</b><span>Cannae, Alesia, Actium and more, from either side</span></button>
              {SAMPLES.filter((x) => !['acies', 'wall', 'sea'].includes(x.id)).map((x) => <button key={x.id} onClick={() => trySample(x.id)}><b>{x.name}</b><span>{x.say}</span></button>)}
              <button data-back onClick={() => setMode('menu')}><b>Back</b></button>
            </nav>
          ) : <nav class="title-menu" aria-label="Title" ref={menu}>
            {saved && life && <button onClick={() => store.setGame(loadFromStorage() ?? saved)}><b>Continue</b><span>{saved.gameOver ? `${life.name}. The house has ended: read what it left.` : `${life.name}, ${life.age}, ${life.rank}. ${saveDate(life)}`}</span></button>}
            {!saved && damaged && <p class="title-note">The last game cannot be read. It is still in the autosave: starting another takes its place.</p>}
            {!saved && <button onClick={() => begin({ ...plainLife(name) })}><b>Begin at once</b><span>{`${name.praenomen} ${name.nomen}, tribune: a vote to win in three months`}</span></button>}
            {!saved && <button onClick={() => begin({ ...plainLife(name), startAge: IN_COMMAND })}><b>Begin with an army</b><span>the same man at forty: four legions in Spain, and a war of your own</span></button>}
            <button onClick={() => setMode('new')}><b>New life</b><span>choose the age, the town you are born in, your family and your face</span></button>
            <button onClick={() => setMode('war')}><b>Conquest</b><span>{warLine()}</span></button>
            <button onClick={() => setMode('drill')}><b>Practice</b><span>learn to read a battle, a siege, a fight at sea</span></button>
            <button onClick={() => setMode('try')}><b>Try a scene</b><span>a battle, a trial or a debate, at once</span></button>
            <div class="title-foot"><button onClick={() => setWin('saves')}><b>Saved games</b></button><button onClick={() => setWin('settings')}><b>Settings</b></button></div>
          </nav>}
        </div>
      )}
      {win === 'saves' && <SavesWindow onClose={() => setWin(undefined)} />}
      {win === 'settings' && <SettingsWindow onClose={() => setWin(undefined)} />}
    </div>
  );
}

interface Name { praenomen: string; nomen: string }
const anyName = (): Name => ({ praenomen: 'Marcus', nomen: PLAYER_NOMINA[Math.floor(Math.random() * PLAYER_NOMINA.length)] });
type Life = Parameters<typeof createNewGame>[0];
/** the life of a newcomer who asks nothing: the best first game, from a house that has held the consulship */
const plainLife = (n: Name): Life => ({ ...n, background: 'nobilis', difficulty: 'normal', rules: { ...DEFAULT_RULES }, traits: [], scenario: DEFAULT_SCENARIO, startAge: IN_OFFICE, look: {}, origin: { patria: 'roma' } });
function begin(life: Life) {
  const firstGame = !tutorialSeen();
  overAutosave('Begin a new life?', 'Begin', () => {
    store.setGame(createNewGame({ ...life, heard: loadHeard() }));
    if (firstGame) { store.setPrefs({ pages: 'few', opened: [], called: [] }); startTutorial(); }
  });
}

/** the player before the game exists: a man of the chosen year and age, only to be looked at */
function sitter(year: number, a: number, look: Look, id: string, bg?: Background): { s: GameState; p: Person } {
  const p = { id, praenomen: 'Marcus', nomen: 'Tullius', gender: 'm', birthYear: year - a - (year > 0 && year - a <= 0 ? 1 : 0), birthMonth: 0, familyId: 'house', alive: true, traits: [], health: 80, offices: [], childrenIds: [], look } as unknown as Person;
  return { p, s: { year, month: 6, people: { [id]: p }, families: {}, playerId: id, playerFamilyId: 'house', magistrates: {}, player: { houseHistory: [] }, flags: bg === 'provincial' && year < 212 ? { peregrinus: 1 } : {}, sflags: { background: bg } } as unknown as GameState };
}

/** The face on the page is the face he will have: what was left to blood is written down as it was shown. */
function asShown(year: number, a: number, look: Look, id: string): Look {
  const { s, p } = sitter(year, a, look, id), b = bloodOf(s, p);
  return { ...look, face: faceIndex(s, p), skin: look.skin ?? b.skin, eyes: look.eyes ?? b.eyes, hue: look.hue ?? b.hue, wall: look.wall ?? wallOf(p) };
}

/** The emblem of each starting age, carved: Hannibal's war, the Gracchi's grain, the allies' shields, Catiline's dagger, the jar of ashes of AD 19, the contested crown of AD 68, Trajan's eagles, the altar of Decius' certificates, Diocletian's edict, and Constantine's labarum. */
/** Each age in one picture: [place, country, season, by night]. */
const AGE_SCENE: Record<string, [PlaceId, Land, PlaceView['season'], boolean]> = {
  hannibal: ['watchfires', 'italy', 'winter', true], gracchi: ['rostra', 'italy', 'summer', false], social: ['siege', 'italy', 'autumn', false], catiline: ['curia', 'italy', 'winter', false],
  tiberius: ['harbour', 'italy', 'winter', false], nero: ['street', 'italy', 'winter', true], trajan: ['river', 'north', 'spring', false], decius: ['temple', 'italy', 'winter', false],
  diocletian: ['palace', 'east', 'winter', false], constantine: ['field', 'italy', 'autumn', false],
};
function AgeScene({ id, year }: { id: string; year: number }) {
  const [place, land, season, night] = AGE_SCENE[id] ?? ['forum', 'italy', 'summer', false];
  return <div class={`age-scene ${night ? 'pl-night' : ''}`} data-age={id} aria-hidden="true" dangerouslySetInnerHTML={{ __html: placePlate({ place, land, season, night, home: 2, border: true, year }) }} />;
}

/** the longest name the lists and cards have room for */
const NAME_MAX = 18;
/** Where each birth begins: the hall of the masks, the morning's callers, the estate in the country, the street, the quay,
 *  the camp, the marching column, the frontier. Down the side of the page on a wide screen, across its head on a phone. */
export const BIRTH_AT: Record<Background, Pick<PlaceView, 'place' | 'land' | 'season' | 'home' | 'border'> & Partial<PlaceView>> = {
  heir: { place: 'curia', land: 'italy', season: 'winter', home: 3, border: true },
  patrician: { place: 'atrium', land: 'italy', season: 'autumn', home: 2, border: false },
  nobilis: { place: 'morning', land: 'italy', season: 'spring', home: 2, border: false },
  novus: { place: 'farm', land: 'italy', season: 'summer', home: 1, border: false },
  plebs: { place: 'street', land: 'italy', season: 'summer', home: 0, border: false },
  libertus: { place: 'docks', land: 'italy', season: 'autumn', home: 0, border: false },
  miles: { place: 'camp', land: 'italy', season: 'spring', home: 0, border: false },
  socius: { place: 'field', land: 'italy', season: 'autumn', home: 0, border: false },
  provincial: { place: 'river', land: 'north', season: 'winter', home: 0, border: false },
};
function BirthScene({ bg, year }: { bg: Background; year: number }) {
  const v: PlaceView = { night: false, year, ...BIRTH_AT[bg] };
  return <div class="birth-scene" data-birth={bg} aria-hidden="true"><div class="birth-tall" dangerouslySetInnerHTML={{ __html: tallPlate(v) }} /><div class="birth-wide" dangerouslySetInnerHTML={{ __html: placePlate(v) }} /></div>;
}
/** A knight of the city is not from a country town, whatever is usual (R870). */
const birthWords = (t: string, bg: Background, patria: string): string => (bg === 'novus' && patria === 'roma' ? t.replace('A wealthy knight from a country town.', 'A wealthy knight. Your grandfather made it in hides, by the river, and it is not mentioned.') : t);
export const naturePlate = (id: string, year: number): string => (natureVignette(id, year) ?? '').replace('viewBox="0 0 320 110"', 'viewBox="56 4 208 102"');
const SOLDIER_BIRTHS = new Set<Background>(['miles', 'socius', 'provincial']);
const PAGES = ['The age', 'The birthplace', 'The family', 'The person', 'The nature', 'The life'] as const, LAST = PAGES.length - 1;
/** a boy who begins in the years before the start's own (data/scenarios.ts `boyhood`), and one who begins in it */
const BEFORE = 107;
const BEFORE_THE_WAR: [string, string][] = [['Seven, nine years before Hannibal', 'It is 227 BC. You grow up, and go to school, and are sixteen when the war comes.'], ['Seven, and nobody\'s, nine years before Hannibal', 'It is 227 BC. Somebody has to take you in. You are sixteen when the war comes.']];
const AS_IT_BEGINS: [string, string][] = [['Seven, as the war begins', 'It is 218 BC. You are nine when they bring the news from Cannae.'], ['Seven, and nobody\'s, as the war begins', 'It is 218 BC. There is a war on, and somebody has to take you in.']];
const AGES: Record<number, string> = { 16: 'A man of sixteen', 7: 'A boy of seven', 22: 'Freed at twenty-two', 30: 'Freed at thirty' };
/** Each start with what it is like to play (R716). In office the true age is the table's (engine/inOffice.ts). */
const OFFICE_IS: Record<OfficeStart['office'], [string, string]> = {
  tribune_plebs: ['tribune of the plebs', 'A vote that you can lose in three months, an enemy, and a lawsuit.'], aedile: ['aedile', 'A vote that you can lose in three months, the games, and an enemy.'],
  praetor: ['praetor', 'A day before all Rome in three months, an enemy, and a lawsuit.'], centurion: ['a centurion', 'Eighty men of your own, and a legion round them.'], army: ['a general', 'Four legions and a war, on the map or by the month.'], staff: ['a legate', 'Five bands of another man\'s army, and nobody to tell you what to do.'],
};
const NUM = ['twenty-nine', 'thirty', 'thirty-one', 'thirty-two', 'thirty-three', 'thirty-four'];
const spelled = (n: number): string => (n === IN_COMMAND ? 'forty' : NUM[n - 29]) ?? String(n);
const SEEN: Record<number, string> = { 3: 'three', 7: 'seven', 16: 'sixteen', 22: 'twenty-two', 29: 'twenty-nine', 31: 'thirty-one', 32: 'thirty-two', 34: 'thirty-four', 30: 'thirty', 40: 'forty', 45: 'forty-five', 57: 'fifty-seven', 70: 'seventy' };
const HARD: Record<GameState['difficulty'], string> = { easy: 'Easy: Fortuna smiles', normal: 'Normal', hard: 'Hard: Rome is cruel' };

/** The birth of a man with nobody (R875). */
const NOBODY = 'Orphan';
const aloneSay = (bg: Background): string => bg === 'patrician' || bg === 'nobilis' ? 'There is a great name, and one person who has it. The house was sold, and the masks of your ancestors went with it, by weight, to a man who makes candles. People know the name. They would sooner that you did not bring it to the door.'
  : bg === 'novus' ? 'Your father was rich, and there were eleven people at dinner every night. You have not seen one of them since. The strongbox was carried out by four men, and you noticed that it was light.'
    : SOLDIER_BIRTHS.has(bg) ? 'There was a farm. Somebody else has the farm. When the levy came round and asked for the men of the house, it was you who put up your hand, and the clerk looked behind you for the others.'
      : 'You have no father and no mother, no brother, no house, no money, and nobody whom you could ask. You have a name. Other people have begun with less, but it is hard to think of them.';

function NewGame({ first, onBack, door }: { first: Name; onBack: () => void; /** he comes from a war of Conquest: the page stands ready on the life that leads there */ door?: Door & Partial<HomeDoor> }) {
  const [page, setPage] = useState(door ? LAST : 0);
  const [praenomen, setPraenomen] = useState(door?.praenomen ?? first.praenomen);
  const [nomen, setNomen] = useState(door?.nomen ?? first.nomen);
  const [cognomen, setCognomen] = useState(door?.cognomen ?? '');
  const [bg, setBg] = useState<Background>(door?.background ?? 'nobilis');
  const [scen, setScen] = useState(door?.scenario ?? DEFAULT_SCENARIO);
  const base = scenarioOf(scen);
  // where he was born and of what people (R870): Rome, unless he says otherwise; a birth can move him to a town, and a town can change his birth
  const [from, setFrom] = useState<Origin>({ patria: 'roma' });
  // nobody left, and nothing (R875): of any birth but the two whose father or patron is alive
  const alone = !!from.alone && mayBeAlone(bg), leave = (yes: boolean) => setFrom((o) => ({ ...o, alone: yes ? o.alone ?? 'fever' : undefined }));
  const settle = (year: number, b: Background, patria = from.patria!) => { const x = SCENARIOS.find((q) => q.year === year || q.boyhood?.year === year); setBg(b); setFrom((o) => ({ ...o, patria: placeFor(patria, b, year, x?.auxLevy ?? x?.levy) })); };
  const pickScen = (id: string) => { const x = scenarioOf(id); setScen(id); settle(x.year, x.backgrounds.includes(bg) ? bg : 'nobilis'); };
  const town = PATRIA_BY_ID[from.patria!];
  const [diff, setDiff] = useState<GameState['difficulty']>('normal');
  const [rules, setRules] = useState<GameRules>({ ...DEFAULT_RULES, usus: 1 });
  const [traits, setTraits] = useState<string[]>([]);
  const [pointed, setPointed] = useState<string>(); // the nature whose words are being read
  const [faith, setFaith] = useState<'pagan' | 'christian' | 'fate'>('fate');
  const [startAge, setStartAge] = useState<number>(door?.startAge ?? IN_OFFICE);
  // a boy may begin before the start's own year, where it has one (R879): the pages then speak of that year
  const early = startAge === BEFORE && !!base.boyhood && CHILD_START_OK(bg), sc = early ? boyhoodOf(base) : base;
  const [look, setLookState] = useState<Look>({});
  const [lookAge, setLookAge] = useState(0);
  const [sitterId] = useState(() => `sitter${Math.floor(Math.random() * 1e6)}`); // another stranger each time the page is opened
  const empire = sc.era === 'principate' && sc.year >= 50;
  const odds = empire ? birthChristianChance(sc.year, town.prov) : 0;
  const slave = bg === 'libertus';
  const startOf = (a: number): OfficeStart | undefined => (a === IN_OFFICE ? officeStart(base.year, bg) : a === IN_COMMAND ? commandStart(base.year, bg) : a === IN_STAFF ? legateStart(base.year, bg) : undefined), office = slave || alone ? undefined : startOf(startAge);
  const ageNow = slave ? freedAge(sc.era === 'principate', startAge) : office ? office.age : CHILD_START_OK(bg) && startAge === BEFORE ? 7 : CHILD_START_OK(bg) && startAge < 16 ? startAge : 16, chosen = early ? BEFORE : ageNow;
  const begun = office ? `${spelled(office.age).replace(/^./, (c) => c.toUpperCase())}, and ${OFFICE_IS[office.office][0]}` : AGES[ageNow];
  const boys = CHILD_START_OK(bg) ? [...(base.boyhood ? [BEFORE] : []), 7] : [];
  const starts = slave ? [] : alone ? [16, ...boys] : [...(officeStart(base.year, bg) ? [IN_OFFICE] : []), ...(legateStart(base.year, bg) ? [IN_STAFF] : []), ...(commandStart(base.year, bg) ? [IN_COMMAND] : []), 16, ...boys];
  const like = (a: number): [string, string] => { const o = startOf(a); return a === BEFORE ? BEFORE_THE_WAR[alone ? 1 : 0] : a === 7 && base.boyhood ? AS_IT_BEGINS[alone ? 1 : 0] : alone ? (a === 7 ? ['Seven, and nobody\'s', 'Somebody has to take you in, and somebody has to teach you. You will have to be noticed.'] : SOLDIER_BIRTHS.has(bg) ? ['Sixteen, and a recruit', 'The army feeds you. It is more than anybody else has done.'] : ['Sixteen, and nobody\'s', 'A borrowed toga, and nowhere to sleep tonight.']) : o ? [`${spelled(o.age).replace(/^./, (c) => c.toUpperCase())}, and ${OFFICE_IS[o.office][0]}`, OFFICE_IS[o.office][1]] : a === 7 ? ['Seven, and fatherless', 'A boy, his mother and a guardian. Office is twenty years off.'] : SOLDIER_BIRTHS.has(bg) ? ['Sixteen, and a recruit', 'The lowest place in the tent, and all of it to win.'] : ['Sixteen, and a man since this morning', 'The whole climb, from your first toga.']; };
  const toggleTrait = (t: string) => {
    if (traits.includes(t)) setTraits(traits.filter((x) => x !== t));
    else if (traits.length < 2) {
      const opp = TRAITS[t].opposite;
      setTraits([...traits.filter((x) => x !== opp), t]);
    }
  };
  const nm = nomen.trim().replace(/^./, (c) => c.toUpperCase());
  const cog = cognomen.trim() || undefined;
  // a famous Roman of these years keeps his name: say so before the game begins (engine/newgame.ts, playerPraenomen)
  const real = nm ? playerPraenomen({ praenomen, nomen: nm, cognomen: cog, scenario: scen }) : praenomen;
  const whole = [real, nm, cog].filter(Boolean).join(' ');
  // the war that he brought home from Conquest (R790) belongs to a house of consuls, in the years after it
  const won = door?.avitum && door.scenario === scen && (HEIRS as readonly string[]).includes(bg) ? door.avitum : undefined;
  const start = () => begin({ ...(won ? { avitum: won } : {}), praenomen, nomen: nm, cognomen: cog, background: bg, difficulty: diff, rules, traits, scenario: scen, faith: empire ? faith : undefined, startAge: office ? startAge : ageNow, ...(early ? { boyhood: true } : {}), look: castReady ? asShown(sc.year, ageNow, look, sitterId) : look, origin: { ...from, left: wasLeft(bg) && !alone ? from.left : undefined, alone: alone ? from.alone : undefined, took: alone ? from.took : undefined } });

  const sheet = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  // each page begins at its top, and with what is chosen on it in view
  useEffect(() => { body.current?.scrollTo(0, 0); sheet.current?.focus({ preventScroll: true }); if (page !== 3) body.current?.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); }, [page]);
  const back = () => (page ? setPage(page - 1) : onBack());
  const backRef = useRef(back); backRef.current = back;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('.modal')) return;
      if (e.key === 'Escape') { e.preventDefault(); backRef.current(); }
      else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !typing(e)) { e.preventDefault(); moveFocus(e.key === 'ArrowUp' ? 'up' : 'down'); }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  const b = BACKGROUNDS[bg];
  const faithText = odds < 0.01 ? 'The Christians are a tiny, illegal sect; a Christian upbringing would be rare and secret.' : `Born ${town.kind === 'city' ? 'in Rome' : `at ${town.name}`} in ${sc.year - 16 > 0 ? `AD ${sc.year - 16}` : 'these years'}: about ${Math.round(odds * 100)} in 100 boys like you were raised Christian${sc.persecution ? ', and the persecution has just begun' : ''}. The Christians are thicker in the Greek East and Africa than in the West.`;
  const faithName = { pagan: 'The gods of Rome', christian: 'Christian, baptised as a child', fate: `As fate wills (${odds < 0.01 ? '<1' : Math.round(odds * 100)}% Christian)` };

  const naming = (
    <div>
      <h3>Your name</h3>
      {slave && <p class="small muted">The first two are your master's, and yours from today. The third is what they called you as a slave.</p>}
      <div class="ng-name">
        <label><span>{slave ? 'Your master\'s first name' : 'First name'}</span><select value={praenomen} onChange={(e) => setPraenomen((e.target as HTMLSelectElement).value)}>
          {PRAENOMINA_M.map((p) => <option key={p}>{p}</option>)}
        </select></label>
        <label><span>{slave ? 'His family name' : 'Family name'}</span><input maxLength={NAME_MAX} value={nomen} onInput={(e) => setNomen((e.target as HTMLInputElement).value)} /></label>
        <label><span>{slave ? 'Your name as a slave (or leave it to fate)' : 'Third name, if any'}</span><input maxLength={NAME_MAX} value={cognomen} onInput={(e) => setCognomen((e.target as HTMLInputElement).value)} list="cogs" /></label>
        <datalist id="cogs">{(slave ? [...SERVILE] : COGNOMINA_NEW).map((c) => <option value={c} key={c} />)}</datalist>
      </div>
      {!nm && <p class="small bad" role="alert">Your house needs a name.</p>}
      {real !== praenomen && <p class="small muted">{[praenomen, nm, cog].filter(Boolean).join(' ')} is the name of a famous Roman of these years: you will be {whole}.</p>}
    </div>
  );

  return (
    <div class="ng" ref={sheet} tabIndex={-1}>
      <ol class="ng-steps" aria-label="A new life">
        {PAGES.map((x, i) => <li key={x} class={i === page ? 'now' : i < page ? 'past' : ''}><button onClick={() => setPage(i)} disabled={i > 3 && !nm} aria-current={i === page ? 'step' : undefined}><i>{['I', 'II', 'III', 'IV', 'V', 'VI'][i]}</i>{x}</button></li>)}
      </ol>
      <div class="ng-body" ref={body}>
        {page === 0 && (
          <div class="ng-two">
            <div class="ng-list">
              {SCENARIOS.map((x) => (
                <button class={scen === x.id ? 'sel' : ''} aria-pressed={scen === x.id} key={x.id} onClick={() => pickScen(x.id)}>
                  <b>{x.name}</b><span>{yearLabel(x.year)}{x.id === DEFAULT_SCENARIO ? <em>best first game</em> : null}</span>
                </button>
              ))}
            </div>
            <div class="ng-tell">
              <AgeScene id={sc.id} year={sc.year} />
              <h2>{sc.name}</h2>
              <p class="ng-lead">{sc.tagline}</p>
              <p>{sc.intro}</p>
              {base.boyhood && !early && <p>{`A boy of seven can also begin in ${yearLabel(base.boyhood.year)}, and grow up before it.`}</p>}
            </div>
          </div>
        )}
        {page === 1 && <PlacePage year={sc.year} bg={bg} id={from.patria!} offered={sc.backgrounds} set={(id, b) => settle(sc.year, b, id)} />}
        {page === 2 && (<>
          <div class="ng-two">
            <div class="ng-list">
              {sc.backgrounds.map((k) => (
                <button class={bg === k && !(alone && k === 'plebs') ? 'sel' : ''} aria-pressed={bg === k && !(alone && k === 'plebs')} onClick={() => { const orphan = alone && bg === 'plebs'; settle(sc.year, k); if (k === 'plebs' || orphan) leave(false); }} key={k}>
                  <b>{BACKGROUNDS[k].name}</b><span>{fmtMoney(alone && bg === k && k !== 'plebs' ? 0 : BACKGROUNDS[k].money)} {dated('denarii', sc.year)}</span>
                </button>
              ))}
              {sc.backgrounds.includes('plebs') && <button class={alone && bg === 'plebs' ? 'sel' : ''} aria-pressed={alone && bg === 'plebs'} onClick={() => { settle(sc.year, 'plebs'); leave(true); }}><b>{NOBODY}</b><span>{fmtMoney(0)} {dated('denarii', sc.year)}</span></button>}
            </div>
            <div class="ng-tell ng-birth">
              <BirthScene bg={bg} year={sc.year} />
              <h2>{alone && bg === 'plebs' ? NOBODY : b.name}</h2>
              <p>{alone ? aloneSay(bg) : birthWords(backgroundDesc(bg, scen, office?.office === 'centurion'), bg, from.patria!)}</p>
              <dl class="ng-facts"><div><dt>{dated('Denarii', sc.year)}</dt><dd>{fmtMoney(alone ? 0 : b.money)}</dd></div><div><dt>Ancestry</dt><dd>{b.prestige}</dd></div><div><dt>Clients</dt><dd>{alone ? 0 : b.clients}</dd></div></dl>
              {mayBeAlone(bg) && <>
                <h3>Who is left to you?</h3>
                <div class="row ng-begin">
                  <button class={`ng-start ${alone ? '' : 'on'}`} aria-pressed={!alone} onClick={() => leave(false)}><b>Your mother</b><span>And what your father left.</span></button>
                  <button class={`ng-start ${alone ? 'on' : ''}`} aria-pressed={alone} onClick={() => leave(true)}><b>Nobody</b><span>And nothing: no house, no money, no friends of the family.</span></button>
                </div>
              </>}
              <h3>How old are you when it begins?</h3>
              <div class="row ng-begin">
                {slave ? FREED_AGES.map((a) => (
                  <button class={`btn small ${ageNow === a ? 'primary' : ''}`} aria-pressed={ageNow === a} key={a} onClick={() => setStartAge(a)}>{AGES[a]}</button>
                )) : starts.map((a) => { const on = startOf(a) ? !!office && startAge === a : chosen === a && !office; return <button class={`ng-start ${on ? 'on' : ''}`} aria-pressed={on} key={a} onClick={() => setStartAge(a)}><b>{like(a)[0]}</b><span>{like(a)[1]}</span></button>; })}
              </div>
              {slave && <p class="small muted">{(sc.era === 'principate' ? 'At thirty the praetor\'s rod makes you a citizen. At twenty-two you are freed among friends, and are a Latin until you earn the citizenship: until then everything you have goes to your patron when you die.' : 'The praetor\'s rod makes you a citizen at either age.')}</p>}
            </div>
          </div>
          <FamilyQuestions year={sc.year} bg={bg} of={alone ? from : { ...from, alone: undefined }} boy={ageNow < 16} set={(o) => setFrom((f) => ({ ...f, ...o }))} />
        </>)}
        {page === 3 && (
          <div class="ng-person">
            {castReady ? <LookEditor {...sitter(sc.year, lookAge || ageNow, look, sitterId, bg)} head={naming} name={whole} change={(x) => setLookState((l) => { const p = { look: l } as Person; setLook(p, x); return p.look ?? {}; })}
              seen={{ ages: [...new Set([ageNow, 30, 45, 57, 70])], at: lookAge || ageNow, words: (a) => (a === ageNow ? `${SEEN[a]}, as you begin` : SEEN[a]), pick: (a) => setLookAge(a === ageNow ? 0 : a) }} /> : naming}
            {castReady && <p class="small muted">You play a man of the house, and after him his heir: the offices of Rome were closed to women. The women of his life have their own scenes, wants and memories. Your children will take after you. You can change your appearance at any time during the game, from your own card.</p>}
          </div>
        )}
        {page === 4 && (
          <div class="ng-nature">
            <div class="natures" role="group" aria-label="Your nature: up to two">
              {NATURES.map((x) => (
                <button class={traits.includes(x) ? 'sel' : ''} aria-pressed={traits.includes(x)} aria-label={`${TRAITS[x].name}. ${TRAITS[x].desc}`} key={x} onClick={() => { setPointed(x); toggleTrait(x); }} onMouseEnter={() => setPointed(x)} onFocus={() => setPointed(x)}>
                  <i aria-hidden="true" dangerouslySetInnerHTML={{ __html: naturePlate(x, sc.year) }} /><b>{TRAITS[x].name}</b>
                </button>
              ))}
            </div>
            <div class="ng-tell">
              <h2>Your nature</h2>
              <p class="ng-lead">Up to two, or none, and fate will choose. A temper stands beside its opposite: only one of the two can be yours.</p>
              {[...new Set([...traits, ...(pointed ? [pointed] : [])])].map((x) => <p key={x} class={traits.includes(x) ? 'ng-mine' : ''}><b>{TRAITS[x].name}</b> {TRAITS[x].desc}</p>)}
              {empire && <>
                <h3>Your faith <span class="small muted">the house you were raised in</span></h3>
                <div class="row">{(['pagan', 'christian', 'fate'] as const).map((f) => <button class={`btn small ${faith === f ? 'primary' : ''}`} aria-pressed={faith === f} key={f} onClick={() => setFaith(f)}>{faithName[f]}</button>)}</div>
                <p class="small muted">{faithText} You can convert later, through instruction and baptism.</p>
              </>}
            </div>
          </div>
        )}
        {page === 5 && (
          <div class="ng-sum">
            <div class="ng-me">
              {castReady && (() => { const x = sitter(sc.year, ageNow, look, sitterId, bg); return <Portrait p={x.p} s={x.s} style="cast" />; })()}
              <div><h2>{whole}</h2><p class="ng-lead">{begun} in {yearLabel(sc.year)}.</p>{door && door.scenario === scen && (!door.avitum || won) && <p class="ng-door">{door.say}</p>}</div>
            </div>
            <dl>
              <Line name="The age" to={() => setPage(0)}><b>{sc.name}</b> {sc.tagline}</Line>
              <Line name="The birthplace" to={() => setPage(1)}><b>{town.name}</b> {comesOf(town, bg, sc.year)}.</Line>
              <Line name="The family" to={() => setPage(2)}><b>{alone && bg === 'plebs' ? NOBODY : b.name}</b> {fmtMoney(alone ? 0 : b.money)} {dated('denarii', sc.year)}, ancestry {b.prestige + (won ? 5 : 0)}, {alone ? 0 : b.clients} clients.{alone ? aloneWords(from) : ''} {familyWords(bg, alone ? from : { ...from, alone: undefined })}{giftLine(from) && ` From your birth: ${giftLine(from)}.`}</Line>
              <Line name="Your nature" to={() => setPage(4)}><b>{traits.length ? traits.map((t) => TRAITS[t].name).join(' and ') : 'As fate wills'}</b></Line>
              {empire && <Line name="Your faith" to={() => setPage(4)}><b>{faithName[faith]}</b></Line>}
            </dl>
            <div class="ng-rules">
              <h3>Difficulty</h3>
              <div class="seg" role="group" aria-label="Difficulty">
                {(['easy', 'normal', 'hard'] as const).map((d) => <button class={`btn small ${diff === d ? 'primary' : ''}`} aria-pressed={diff === d} key={d} onClick={() => setDiff(d)}>{HARD[d]}</button>)}
              </div>
              {/* the rules of the world (engine/rules.ts): each dial moves one thing by the factor its line states */}
              <h3>The world's rules</h3>
              <p class="small muted">The middle choice of each is the ordinary world. They hold for you and your heirs; the menu shows them during the game.</p>
              <div class="rule-dials">
                {RULE_KEYS.map((k) => (
                  <div class="rule-dial" key={k}>
                    <div class="rule-name">{RULE_TEXT[k].name}</div>
                    <div>
                      <div class="seg" role="group" aria-label={RULE_TEXT[k].name}>
                        {RULE_LEVELS.map((lv) => (
                          <button class={`btn small ${(rules[k] ?? 'normal') === lv ? 'primary' : ''}`} key={lv} aria-pressed={(rules[k] ?? 'normal') === lv} data-tip={RULE_TEXT[k].desc(lv)} onClick={() => setRules((r) => ({ ...r, [k]: lv }))}>{RULE_TEXT[k].label[lv]}</button>
                        ))}
                      </div>
                      <div class="small muted rule-desc">{RULE_TEXT[k].desc(rules[k] ?? 'normal')}</div>
                    </div>
                  </div>
                ))}
                <Pace by={rules.usus ?? 1} pick={(usus) => setRules((r) => ({ ...r, usus }))} />
              </div>
            </div>
            <p class="small muted">The great families are history's; the men and women of your house are not.</p>
          </div>
        )}
      </div>
      <div class="ng-foot">
        <button class="btn" data-back onClick={back}>{page ? 'Back' : 'Title'}</button>
        <span class="ng-who">{page < LAST && nm ? <button class="linkish" onClick={start}>Leave the rest as it is, and begin</button> : null}</span>
        {page < LAST ? <button class="btn primary ng-next" disabled={page === 3 && !nm} onClick={() => setPage(page + 1)}>Next: {PAGES[page + 1].toLowerCase()}</button>
          : <button class="btn primary ng-next" disabled={!nm} onClick={start}>Begin</button>}
      </div>
    </div>
  );
}
function Line({ name, to, children }: { name: string; to: () => void; children: ComponentChildren }) {
  return <div><dt>{name}</dt><dd>{children}</dd><button class="linkish small" onClick={to} aria-label={`Change: ${name}`}>Change</button></div>;
}
