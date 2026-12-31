// Decisions: big or rare choices with visible requirements, taken without spending an action.
// Three groups: major (they change the state), personal and house, and regular (small and seasonal).
import { holders, threeHold } from './elections';
import type { Background, Era, GameState, Person } from './types';
import { ACTIONS, type ActionArgSpec, type ActionDef } from './actions';
import { clamp, rand } from './rng';
import { addOpinion, addRelation, withCause, age, gentes, hasHeld, houseHasMasks, lastHeld, lawEnacted, log, ownTriumphs, player, playerFamilyMembers, rankOf, shortName, stat, yearLabel, wearsPurple, LAST_MUNUS } from './util';
import { isCaptive } from './captiveState';
import { forget } from './memo';
import { eraFactionWords, imperialNames } from './factionNames';
import { inUse } from '../data/datedThings';
import { absMonth, exilePlayer } from './courts';
import { captiveBar, exileBar, quitService } from './exsiliumState';
import { reigningPrinceps } from './court';
import { currentHeir, divorce, heirCandidates, lastHeirInPower, playerDies } from './family';
import { rivals } from './rivalState';
import { collegeOf, isChristian, rel } from './religionState';
import { churchRank } from './christianEmpire';
import { christianStatus } from './faithState';
import { pietas, pax } from './religion';
import { favour } from './faith';
import { provState } from './provstate';
import { obeysRome } from './galliae';
import { PROVINCES, isRomanIn, joinedToItaly } from '../data/world';
import { PHILOSOPHIES, isEmancipated, isPatrician, pactActive } from './decisionState';
import * as fx from './effects';
import { civilBattleOdds, civilWarOdds } from './era';
import { TACTICS } from './military';
import { councilQuarrel } from './domesticum';
import { isWard } from './childState';
import { onThrone } from './whoNow';
import { ancestorsMasked } from './station';
import { tribeFavor, tribus } from './tribus';

export type DecisionGroup = 'major' | 'personal' | 'regular';

/** Who you are: the path of your life. A decision gated on a path is hidden from everyone else. */
export type Path = 'civilian' | 'soldier' | 'senator' | 'magistrate' | 'governor' | 'equestrian' | 'imperial' | 'priest' | 'clergy' | 'princeps' | 'exile' | 'noncitizen' | 'child';
export type FamilyCond = 'married' | 'unmarried' | 'hasSon' | 'noSon' | 'hasDaughter' | 'childless' | 'patrician' | 'plebeian' | 'fatherAlive' | 'household' | 'novus' | 'noble';

/** The gate: what kind of Roman a decision is for (career path, rank, family, faith, age, era). */
export interface Gate {
  /** any of these paths */
  paths?: Path[];
  notPaths?: Path[];
  minRank?: number;
  maxRank?: number;
  faith?: 'christian' | 'pagan';
  eras?: Era[];
  /** done in the city itself: not from a camp, a province or a foreign court */
  atRome?: boolean;
  /** all of these */
  family?: FamilyCond[];
  backgrounds?: Background[];
  minAge?: number;
  maxAge?: number;
  /** years (negative = BC) */
  from?: number;
  to?: number;
}

export const PATH_NAMES: Record<Path, string> = {
  civilian: 'Civilians', soldier: 'Soldiers in the ranks', senator: 'Senators', magistrate: 'Magistrates in office', governor: 'Governors and commanders',
  equestrian: 'Knights', imperial: 'Imperial officials', priest: 'Priests of the colleges', clergy: 'Clergy of the Church', princeps: 'The Princeps',
  exile: 'Exiles', noncitizen: 'Non-citizens', child: 'Boys not yet of age',
};
export const FAMILY_NAMES: Record<FamilyCond, string> = {
  married: 'Married', unmarried: 'Unmarried', hasSon: 'Fathers of sons', noSon: 'Without a son', hasDaughter: 'Fathers of daughters', childless: 'Childless',
  patrician: 'Patricians', plebeian: 'Plebeians', fatherAlive: 'Sons with a living father', household: 'Masters of a household', novus: 'New men', noble: 'The nobility',
};
const RANK_NAMES = ['Private citizen', 'Knight or man of means', 'Senator', 'Praetorian', 'Consular', 'Censorian', 'Princeps Senatus', 'Princeps'];

const sons = (s: GameState) => player(s).childrenIds.map((id) => s.people[id]).filter((p) => p?.alive && p.gender === 'm');
const daughters = (s: GameState) => player(s).childrenIds.map((id) => s.people[id]).filter((p) => p?.alive && p.gender === 'f');

export function onPath(s: GameState, path: Path): boolean {
  const pc = player(s);
  switch (path) {
    case 'civilian': return !s.player.soldier;
    case 'soldier': return !!s.player.soldier;
    case 'senator': return pc.senator;
    case 'magistrate': return !!pc.currentOffice && pc.currentOffice !== 'princeps';
    case 'governor': return !!s.player.command;
    case 'equestrian': return !!s.flags.equestrian && !pc.senator;
    case 'imperial': return !!s.player.post;
    case 'priest': return !!collegeOf(s);
    case 'clergy': return churchRank(s) >= 1;
    case 'princeps': return imperialNames(s) && s.princepsId === s.playerId;
    case 'exile': return !!pc.exiled;
    case 'noncitizen': return !!s.flags.peregrinus;
    case 'child': return isWard(s) && !onThrone(s);
  }
}

export function familyIs(s: GameState, c: FamilyCond): boolean {
  const pc = player(s);
  const wife = pc.spouseId ? s.people[pc.spouseId] : undefined;
  const prestige = s.families[s.playerFamilyId].prestige;
  switch (c) {
    case 'married': return !!wife?.alive;
    case 'unmarried': return !wife?.alive;
    case 'hasSon': return sons(s).length > 0;
    case 'noSon': return sons(s).length === 0;
    case 'hasDaughter': return daughters(s).length > 0;
    case 'childless': return sons(s).length + daughters(s).length === 0;
    case 'patrician': return isPatrician(s, pc);
    case 'plebeian': return !isPatrician(s, pc);
    case 'fatherAlive': { const f = s.sflags.heirFather ? s.people[s.sflags.heirFather] : undefined; return !!f?.alive && !s.sflags.heirInherited; }
    case 'household': return (s.player.household?.length ?? 0) > 0;
    case 'novus': return prestige < 25;
    case 'noble': return prestige >= 40;
  }
}

/** Why the gate is shut (empty if open). */
export function gateFails(s: GameState, g: Gate | undefined): string[] {
  if (!g) return [];
  const out: string[] = [];
  const pc = player(s);
  const rk = rankOf(s, pc);
  const a = age(s, pc);
  if (g.paths && !g.paths.some((p) => onPath(s, p))) out.push(`For ${g.paths.map((p) => PATH_NAMES[p].toLowerCase()).join(' or ')}`);
  if (g.notPaths?.some((p) => onPath(s, p))) out.push(`Not for ${g.notPaths.filter((p) => onPath(s, p)).map((p) => PATH_NAMES[p].toLowerCase()).join(' or ')}`);
  if (g.atRome && !s.player.inRome && !pc.exiled) out.push('In Rome'); // (an exile is told so by decisionBlocked)
  if (g.minRank !== undefined && rk < g.minRank) out.push(`Rank: ${RANK_NAMES[g.minRank].toLowerCase()} or higher`);
  if (g.maxRank !== undefined && rk > g.maxRank) out.push(`Rank: no higher than ${RANK_NAMES[g.maxRank].toLowerCase()}`);
  if (g.faith === 'christian' && !isChristian(s)) out.push('For Christians');
  if (g.faith === 'pagan' && isChristian(s)) out.push('For worshippers of the gods');
  if (g.eras && !g.eras.includes(s.era)) out.push(`In ${g.eras.map((e) => ({ republic: 'the Republic', crisis: 'the Republic in crisis', civil_war: 'civil war', principate: 'the Principate' })[e]).join(' or ')}`);
  for (const c of g.family ?? []) if (!familyIs(s, c)) out.push(`For ${FAMILY_NAMES[c].toLowerCase()}`);
  if (g.backgrounds && !g.backgrounds.includes(s.sflags.background as Background)) out.push(`For men born ${g.backgrounds.join(' or ')}`);
  if (g.minAge !== undefined && a < g.minAge) out.push(`From age ${g.minAge}`);
  if (g.maxAge !== undefined && a > g.maxAge) out.push(`Until age ${g.maxAge}`);
  if (g.from !== undefined && s.year < g.from) out.push(`From ${yearLabel(g.from)}`);
  if (g.to !== undefined && s.year > g.to) out.push(`Until ${yearLabel(g.to)}`);
  return out;
}

/** Labels for the card: who this decision is for. */
export function gateTags(g: Gate | undefined): string[] {
  if (!g) return [];
  const out: string[] = [];
  for (const p of g.paths ?? []) out.push(PATH_NAMES[p]);
  if (g.minRank !== undefined && g.minRank > 0) out.push(`${RANK_NAMES[g.minRank]}+`);
  if (g.faith === 'christian') out.push('Christians');
  if (g.faith === 'pagan') out.push('The old gods');
  for (const c of g.family ?? []) out.push(FAMILY_NAMES[c]);
  return out;
}

/** The kind of decision, for the tab's filter. */
export function decisionKind(d: DecisionDef): 'career' | 'family' | 'religion' | 'state' | 'life' {
  const g = d.gate;
  if (g?.faith || g?.paths?.some((p) => p === 'priest' || p === 'clergy') || /religious_edict|lex_sacra|state_cult|choose_patron|divine_|parentalia|sick_vow|dedicate_spoils|pilgrim/.test(d.id)) return 'religion';
  if (g?.family?.length || /will|emancipate|hand_over|divorce|family_council|tomb|agnomen|saturnalia|birthday/.test(d.id)) return 'family';
  if (d.group === 'major') return 'state';
  if (g?.paths?.length || g?.minRank) return 'career';
  return 'life';
}
export interface Req { label: string; ok: boolean }
export interface DecisionCost { money?: number; influence?: number; treasury?: number }

export interface DecisionDef {
  id: string;
  name: string;
  group: DecisionGroup;
  desc: string;
  /** the name and the words where the age has its own (engine/cotidie.ts; read by decisionName and decisionDesc) */
  nameNow?: (s: GameState) => string;
  descNow?: (s: GameState) => string;
  /** who it is for; decisions for other kinds of Roman are hidden (or shown under "other lives") */
  gate?: Gate;
  /** a further condition for appearing at all (locked or not) */
  shown?: (s: GameState) => boolean;
  /** the requirements, each shown with a tick or a cross */
  reqs?: (s: GameState) => Req[];
  cost?: (s: GameState) => DecisionCost;
  /** once per lifetime of the head of the house, or once ever for the house */
  once?: 'life' | 'house';
  /** months before it can be taken again */
  cooldown?: number;
  odds?: (s: GameState, arg?: string) => number;
  arg?: ActionArgSpec;
  run: (s: GameState, arg?: string) => string;
  /** an action that was moved here: its own `blocked` check is shown as a requirement */
  action?: string;
}

export const decisionName = (s: GameState, d: DecisionDef): string => d.nameNow?.(s) ?? d.name;
export const decisionDesc = (s: GameState, d: DecisionDef): string => d.descNow?.(s) ?? d.desc;

const DONE = (s: GameState) => (s.player.decisions ??= {});
const lifeKey = (s: GameState, id: string) => `${s.playerId}:${id}`;
const req = (label: string, ok: boolean): Req => ({ label, ok });
const reignYears = (s: GameState) => (s.princepsId === s.playerId ? s.year - (lastHeld(player(s), 'princeps') ?? s.year) : 0);
const isPrinceps = (s: GameState) => imperialNames(s) && s.princepsId === s.playerId;
const fmt = (n: number) => n.toLocaleString();
const yl = (s: GameState) => yearLabel(s.year);
const sen = (s: GameState, d: number) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + d, 0, 100); return `Senate favour ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };
const legions = (s: GameState, d: number) => { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + d, 0, 100); return `Legion loyalty ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };
const world = (s: GameState, k: 'stability' | 'plebUnrest' | 'alliesDiscontent' | 'militaryStrength', d: number, name: string) => { s.world[k] = clamp(s.world[k] + d, 0, 100); return `${name} ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };
const prestige = (s: GameState, d: number) => { s.families[s.playerFamilyId].prestige += d; return `House prestige +${d}`; };
const history = (s: GameState, text: string) => s.player.houseHistory.push(`${yl(s)}: ${text}`);

/** Living consulars who might share power with you. */
export function pactPartners(s: GameState): Person[] {
  const rivalFams = new Set(rivals(s).map((r) => r.famId));
  return Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && hasHeld(p, 'consul') && !wearsPurple(s, p) && !rivalFams.has(p.familyId) && p.opinion >= 10 && age(s, p) < 70)
    .sort((a, b) => b.dignitas - a.dignitas)
    // two great men of two different houses
    .filter((p, i, all) => all.findIndex((q) => q.familyId === p.familyId) === i)
    .slice(0, 2);
}

const AGNOMEN_BY_PROVINCE: Record<string, string> = {
  africa: 'Africanus', asia: 'Asiaticus', macedonia: 'Macedonicus', hispania_citerior: 'Hispanicus', hispania_ulterior: 'Hispanicus',
  gallia_transalpina: 'Gallicus', gallia_cisalpina: 'Gallicus', syria: 'Parthicus', britannia: 'Britannicus', dacia: 'Dacicus',
  pannonia: 'Pannonicus', cilicia: 'Isauricus', sicilia: 'Siculus', sardinia: 'Sardus', aegyptus: 'Aegyptiacus', italia: 'Italicus',
};

function agnomenOptions(s: GameState): { value: string; label: string; detail: string; disabled?: string }[] {
  const pc = player(s);
  const won = s.sflags.lastWonWar;
  const geo = won ? AGNOMEN_BY_PROVINCE[won] : undefined;
  return [
    { value: geo ?? 'geo', label: geo ?? 'A name from a conquered land', detail: geo ? `For your victory in ${PROVINCES[won!]?.name ?? won}, as Scipio was named Africanus.` : 'Win a war in command, and celebrate a triumph.', disabled: !geo ? 'Win a war in command first.' : ownTriumphs(s) < 1 ? 'You need a triumph for it.' : undefined },
    { value: 'Magnus', label: 'Magnus, the Great', detail: 'As Pompey was hailed by Sulla\'s troops.', disabled: ownTriumphs(s) < 2 || pc.dignitas < 400 ? 'Two triumphs and dignitas 400.' : undefined },
    { value: 'Pius', label: 'Pius, the Dutiful', detail: 'For duty to the gods and to your father.', disabled: rel(s).pietas < 70 ? 'Piety 70.' : undefined },
    { value: 'Felix', label: 'Felix, the Fortunate', detail: 'As Sulla named himself: the gods\' favourite.', disabled: s.stats.battlesWon - (s.flags.battlesBefore ?? 0) < 6 ? 'Six battles won.' : undefined },
    { value: 'Sapiens', label: 'Sapiens, the Wise', detail: 'As Laelius was called, the friend of Scipio.', disabled: stat(pc, 'learning') < 8 ? 'Learning 8.' : undefined },
  ];
}

const WILL_OPTIONS = (s: GameState) => {
  const heirs = heirCandidates(s).slice(0, 4);
  const opts: { value: string; label: string; detail: string; disabled?: string }[] = heirs.map((h) => ({
    value: `heir:${h.id}`, label: `Name ${shortName(h)} your heir`, detail: `Aged ${age(s, h)}. ${s.player.heirId === h.id ? 'Already named.' : ''}`,
    disabled: s.player.heirId === h.id ? 'Already your heir.' : undefined,
  }));
  // cut a son out: he will hate you now, and may contest the will in the centumviral court when you are dead
  const heirNow = currentHeir(s)?.id;
  const cut = (s.sflags.willDisinherit ?? '').split(',').filter(Boolean);
  for (const h of heirs.filter((h) => h.id !== heirNow && !cut.includes(h.id) && age(s, h) >= 14).slice(0, 2)) {
    opts.push({ value: `disinherit:${h.id}`, label: `Disinherit ${shortName(h)}`, detail: `He learns of it at once (his opinion −40). At your death, if he is grown, he may contest the will in court.` });
  }
  // legacies to friends outside the house: goodwill now, a debt paid at your death
  const left = (s.sflags.willLegacies ?? '').split(',').filter(Boolean).map((x) => x.split(':')[0]);
  const size = 5000 * Math.max(1, rankOf(s, player(s)));
  const friends = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.familyId !== s.playerFamilyId && p.gender === 'm' && p.opinion >= 30 && !left.includes(p.id))
    .sort((a, b) => b.dignitas - a.dignitas).slice(0, 3);
  for (const f of friends) opts.push({ value: `legacy:${f.id}`, label: `A legacy to ${shortName(f)}`, detail: `${size.toLocaleString()} denarii at your death. His opinion +10 now; at your death his house thinks better of yours (+10).` });
  opts.push({ value: 'people', label: 'A legacy to the Roman people', detail: '15% of your estate to every citizen at your death; your heir starts with popularity +15.', disabled: s.flags.will_people ? 'Already in your will.' : undefined });
  if (s.player.household?.some((x) => !x.freed)) opts.push({ value: 'freedom', label: 'Free your household at your death', detail: 'Your slaves go free and become clients of the house (+3 clients each).', disabled: s.flags.will_freedom ? 'Already in your will.' : undefined });
  if (!s.flags.peregrinus && s.year < 14) opts.push({ value: 'tribe', label: `A legacy to your tribe, the ${tribus(s)}`, detail: "Tribe's goodwill +1 now (" + tribeFavor(s) + '/10); at your death 5% of your estate goes to your tribesmen, and your heir gets goodwill +3 more.', disabled: s.flags.will_tribe ? 'Already in your will.' : undefined });
  if (s.sflags.hospes) opts.push({ value: 'hospes', label: `A gift to your guest-friend ${s.sflags.hospes} of ${s.sflags.hospesAt}`, detail: '2,000 denarii and your silver at your death; the token is renewed with your heir (guest-friendship +2).', disabled: s.flags.will_hospes ? 'Already in your will.' : undefined });
  if (imperialNames(s) && s.princepsId && s.princepsId !== s.playerId && s.people[s.princepsId]?.alive) opts.push({ value: 'princeps', label: 'Name the Princeps co-heir', detail: '10% of your estate to the palace; the Princeps will think well of your heir. Prudent under a jealous emperor.', disabled: s.flags.will_princeps ? 'Already in your will.' : undefined });
  return opts;
};

/** Under the emperors nobody but Caesar founds a town (R613). */
const notCaesars = (s: GameState): boolean => imperialNames(s) && !isPrinceps(s);
const COLONY_SITES = (s: GameState) => {
  if (notCaesars(s)) return [];
  const cmd = s.player.command?.province;
  const base = ['gallia_transalpina', 'africa', 'hispania_ulterior', 'macedonia', 'gallia_cisalpina', 'asia'];
  // only land Rome holds this year: no colony in Asia before the kingdom is willed to Rome
  const list = (cmd && !base.includes(cmd) ? [cmd, ...base] : base).filter((p) => (!PROVINCES[p] || (isRomanIn(PROVINCES[p], s.year) && obeysRome(s, p))) && !joinedToItaly(p, s.year));
  return list.map((p) => ({ value: p, label: `${PROVINCES[p]?.name ?? p}${p === cmd ? ' (your province)' : ''}`, detail: p === cmd ? 'Your veterans are already here; the province will look to your house as patron.' : 'Land for your veterans and the city poor; the province will look to your house as patron.' }));
};

// (named as a man of the year would name them: no 'Diocletian's city' before Diocletian, no Augusta before Augustus;
// and offered only once the city is Rome's to build in: `from` is the year it came to Rome)
const CAPITALS: Record<string, { name: (y: number) => string; text: (y: number) => string; from: number }> = {
  byzantium: { from: -146, name: () => 'Byzantium on the Bosporus', text: () => 'Between Europe and Asia, with a harbour that never freezes: a second Rome.' },
  nicomedia: { from: -74, name: () => 'Nicomedia', text: (y) => `${y >= 286 ? 'Diocletian\'s city' : 'The old city of the kings of Bithynia'}, on the roads to the Danube and the East.` },
  mediolanum: { from: -200, name: () => 'Mediolanum', text: () => 'Behind the Alps, a few days from the Rhine and the Danube.' },
  treveri: { from: -51, name: (y) => (y >= -16 ? 'Augusta Treverorum' : 'Treveri on the Moselle'), text: (y) => (y >= -12 ? 'On the Moselle, the Rhine army at the door.' : 'On the Moselle, among the Belgae, a few days from the Rhine.') },
  antiochia: { from: -64, name: () => 'Antioch', text: (y) => `The great city of the East, to watch the ${y >= 224 ? 'Persians' : 'Parthians'}.` },
};
/** the cities Rome holds this year that could be a new Rome */
export const capitalsIn = (year: number): string[] => Object.keys(CAPITALS).filter((k) => year >= CAPITALS[k].from);

function fromAction(id: string, group: DecisionGroup, over: Partial<DecisionDef> = {}): DecisionDef {
  const a = () => ACTIONS.find((x) => x.id === id) as ActionDef;
  return {
    id, group, action: id,
    get name() { return a().name; },
    get desc() { return a().desc; },
    get arg() { return a().arg; },
    shown: (s) => !a().visible || a().visible!(s),
    cost: (s) => ({ money: a().cost?.(s) ?? 0 }),
    odds: (s, arg) => a().odds?.(s, arg) ?? -1,
    run: (s, arg) => a().run(s, arg),
    ...over,
  } as DecisionDef;
}

export const DECISIONS: DecisionDef[] = [
  // ————————————————— MAJOR —————————————————
  {
    id: 'cross_rubicon', name: 'Cross the Rubicon', group: 'major', nameNow: (s) => (s.year < -49 ? 'March on Rome' : 'Cross the Rubicon'), // nobody had said it of that river yet
    desc: 'Lead your legions across the sacred boundary of Italy and march on Rome. Civil war: win it and you are master of the state; lose it and you die a public enemy.',
    // the Rubicon is a frontier of the Republic's Italy (from 42 BC Italy ran to the Alps): not offered once the
    // Principate has begun, even in a Republic that lasted (era.ts, canCrossRubicon)
    gate: { eras: ['republic', 'crisis'], notPaths: ['soldier'], to: -28 },
    reqs: (s) => {
      const cmd = s.player.command;
      return [
        req('Command legions in a province', !!cmd),
        req('A consular: you have held the consulship', rankOf(s, player(s)) >= 4),
        req(`Legions loyal to you (${cmd?.loyalty ?? 0}/70)`, (cmd?.loyalty ?? 0) >= 70),
        req(s.era === 'crisis' ? `The Republic in crisis (stability ${Math.round(s.world.stability)}; the crisis lasts until it recovers above 52)` : `The Republic in crisis (stability ${Math.round(s.world.stability)}: it falls into crisis below 33)`, s.era === 'crisis'),
        req('Never before declared a public enemy', !s.flags.wasHostis),
      ];
    },
    // the odds of winning the whole war fighting steady battles, as things stand (each battle's odds are shown when it is fought)
    odds: (s) => civilWarOdds(civilBattleOdds(s, TACTICS.steady.bonus, TACTICS.steady.spread)),
    run: (s) => (ACTIONS.find((x) => x.id === 'cross_rubicon') as ActionDef).run(s),
  },
  {
    id: 'triumvirate', name: 'Form a Pact of Three', group: 'major',
    desc: 'A private compact with the two greatest men in Rome: you share the consulships, the commands and the courts between you, and the Senate can do nothing. For five years, your partners\' clients and money vote for you. The optimates will call it a conspiracy against the Republic, and they will be right.',
    // no one had thought of it before the men of the last generation (Pompey, Crassus and Caesar, 60 BC): the gate is the age of
    // the great commands (R545d)
    gate: { eras: ['republic', 'crisis'], notPaths: ['soldier'], from: -70 },
    cooldown: 120,
    cost: () => ({ influence: 40 }),
    reqs: (s) => {
      const pc = player(s);
      const ready = rankOf(s, pc) >= 3 && pc.dignitas >= 250; // only then look for partners (it scans every man in Rome)
      const partners = ready ? pactPartners(s) : [];
      return [
        req('You have held the praetorship', rankOf(s, pc) >= 3),
        req(`Dignitas ${pc.dignitas}/250`, pc.dignitas >= 250),
        req(`Two consulars who think well of you and are not your rivals (${ready ? `${partners.length}/2${partners.length ? `: ${partners.map(shortName).join(', ')}` : ''}` : 'looked for once you qualify'})`, partners.length >= 2),
        req('No pact already in force', !pactActive(s) && !s.sflags.pact),
        ...(threeHold(s) ? [req(`The state is not already in the hands of ${{ 1: 'Caesar', 2: 'Antony and Caesar', 3: 'Antony, Lepidus and Caesar' }[holders(s).length]}`, false)] : []),
      ];
    },
    run: (s) => {
      const partners = pactPartners(s);
      s.flags.pactUntil = absMonth(s) + 60;
      s.sflags.pactWith = partners.map((p) => p.id).join(',');
      s.sflags.pact = s.sflags.pactWith; s.flags.pactStrain = 0; // three great men strain each other (engine/greatness.ts)
      for (const p of partners) { addOpinion(p, 15); addRelation(s, p.familyId, 15); }
      history(s, `${shortName(player(s))} made a pact of three with ${partners.map(shortName).join(' and ')}.`);
      log(s, `THE PACT OF THREE: you, ${partners.map(shortName).join(' and ')} divide the Republic between you.`, 'politics');
      return fx.join(`${partners.map(shortName).join(' and ')} clasp your hand. For five years: +8 in elections for the consulship and praetorship, +1 influence a month`, fx.standing(s, 'optimates', -20), fx.standing(s, 'populares', 5), world(s, 'stability', -3, 'Stability'));
    },
  },
  {
    id: 'found_colony', name: 'Found a Colony', group: 'major',
    desc: 'Settle your veterans and the city poor on land of their own, a Roman town in a province, with your name over its gate. Its colonists will be your clients for generations.',
    gate: { notPaths: ['soldier'] },
    cooldown: 120,
    cost: (s) => (isPrinceps(s) ? { treasury: 1_000_000 } : { money: 20_000 }),
    reqs: (s) => [
      ...(notCaesars(s) ? [req('Only Caesar founds colonies now', false)] : []),
      req(imperialNames(s) ? 'Consul now, governing a province, or Princeps' : 'Consul now, or governing a province', player(s).currentOffice === 'consul' || !!s.player.command || isPrinceps(s)),
      req('Veterans to settle: a triumph or a war won in command', ownTriumphs(s) >= 1 || !!s.sflags.lastWonWar || isPrinceps(s)),
      req('Provincial land to settle', COLONY_SITES(s).length > 0),
    ],
    arg: { kind: 'route', label: 'Where?', options: (s) => COLONY_SITES(s) },
    run: (s, arg) => {
      const prov = arg ?? 'gallia_transalpina';
      const nomen = player(s).nomen;
      const name = `Colonia ${nomen.replace(/us$/, 'a')}`;
      provState(s, prov).patron = true;
      s.player.clients += 60;
      history(s, `${shortName(player(s))} founded ${name} in ${PROVINCES[prov]?.name ?? prov}.`);
      log(s, `${name} is founded in ${PROVINCES[prov]?.name ?? prov}. The plough marks out its walls.`, 'good');
      return fx.join(`The augurs take the auspices and a bronze plough marks the walls of ${name}`, isPrinceps(s) ? 'Treasury −1,000,000' : fx.money(s, -20_000), '+60 clients', fx.dignitas(s, 25), fx.popularity(s, 6), world(s, 'plebUnrest', -4, 'Unrest'), world(s, 'alliesDiscontent', -3, 'Allied discontent'), `Your house is now patron of ${PROVINCES[prov]?.name ?? prov}`);
    },
  },
  fromAction('religious_edict', 'major'),
  fromAction('lex_sacra', 'major'),
  fromAction('state_cult', 'major'),
  {
    id: 'pater_patriae', name: 'Accept the Title Father of the Fatherland', group: 'major', once: 'life',
    desc: 'The Senate, the knights and the people offer you the title Pater Patriae, the name Camillus earned when he saved the city from the Gauls. Accept it too soon and it is flattery; accept it when it is earned and it is the crown of a reign.',
    gate: { paths: ['princeps'] },
    reqs: (s) => [
      req(`Princeps for 3 years (${reignYears(s)})`, reignYears(s) >= 3),
      req(`The Senate's favour (${Math.round(s.flags.senateFavour ?? 40)}/50)`, (s.flags.senateFavour ?? 40) >= 50),
      req(`Stability ${Math.round(s.world.stability)}/55`, s.world.stability >= 55),
      req(`Dignitas ${player(s).dignitas}/500`, player(s).dignitas >= 500),
    ],
    run: (s) => {
      history(s, `${shortName(player(s))} was hailed Father of the Fatherland.`);
      return fx.join('The whole Senate rises: "Hail, Father of the Fatherland!"', fx.dignitas(s, 60), fx.popularity(s, 10), sen(s, 10), world(s, 'stability', 3, 'Stability'), prestige(s, 5));
    },
  },
  {
    id: 'dictator_perpetuo', name: 'Dictator for Life', group: 'major', once: 'life',
    desc: 'Why pretend? Take the dictatorship without limit of time: no six months, no colleague, no appeal. The legions will cheer; the Senate will smile, and sharpen its knives.',
    // the dictatorship is a magistracy of the Republic, and it ends with Caesar: after the Ides Antony's law abolished
    // it for ever (Cicero, Philippics 1.3), and no emperor took the name again (Augustus refused it, Res Gestae 5)
    gate: { paths: ['princeps'], to: -45 },
    reqs: (s) => [
      req('The forms of the Republic still stand: no law has yet voted one man the powers of a Princeps', !lawEnacted(s, 'lex_de_imperio')),
      req(`Legions loyal to you (${Math.round(s.flags.legionLoyalty ?? 60)}/70)`, (s.flags.legionLoyalty ?? 60) >= 70),
      req(`Dignitas ${player(s).dignitas}/600`, player(s).dignitas >= 600),
      req(`Stability ${Math.round(s.world.stability)}/40`, s.world.stability >= 40),
      req('Not already Father of the Fatherland (a tyrant cannot be a father)', !s.player.decisions?.[lifeKey(s, 'pater_patriae')]),
    ],
    run: (s) => {
      s.flags.dictatorLife = 1;
      history(s, `${shortName(player(s))} was named dictator for life.`);
      return fx.join('You take the dictatorship without limit of time. The men who voted for it will remember the day', fx.dignitas(s, 80), legions(s, 5), sen(s, -25), world(s, 'stability', -4, 'Stability'), fx.standing(s, 'optimates', -25), 'The Senate\'s favour falls by 0.25 a month while you hold it');
    },
  },
  {
    id: 'divine_life', name: 'Accept Worship as a Living God', group: 'major', once: 'life',
    desc: 'The cities of the East already raise altars to you. Let Rome do the same: a temple, a priest, your image among the gods. The provinces will love it; the Senate will never forgive it.',
    gate: { paths: ['princeps'], faith: 'pagan' },
    reqs: (s) => [
      req(`Princeps for 5 years (${reignYears(s)})`, reignYears(s) >= 5),
      req(`Dignitas ${player(s).dignitas}/800`, player(s).dignitas >= 800),
      req('The Christians are not favoured by law (they would never bow)', christianStatus(s) < 3),
    ],
    run: (s) => {
      s.flags.divineLife = 1;
      history(s, `${shortName(player(s))} was worshipped as a god in his lifetime.`);
      return fx.join('A temple rises to your Genius; your statue stands among the gods', fx.dignitas(s, 100), fx.popularity(s, 5), world(s, 'stability', 2, 'Stability'), sen(s, -20), pax(s, -5), favour(s, -30));
    },
  },
  {
    id: 'divide_empire', name: 'Divide the Empire', group: 'major', once: 'life',
    desc: 'One man cannot hold the Rhine, the Danube and the Euphrates at once. Share the purple with a colleague who will rule the East (or the West) in your name: more armies in the field, fewer usurpers, and a Senate that matters less than ever.',
    gate: { paths: ['princeps'] },
    reqs: (s) => {
      const colleague = heirCandidates(s).find((p) => age(s, p) >= 25);
      return [
        req(`The Empire under strain: two wars at once (${s.world.wars.length}), or the age of crises (from AD 235)`, s.world.wars.length >= 2 || s.year >= 235),
        req(`A grown kinsman to share it (${colleague ? shortName(colleague) : 'none aged 25'})`, !!colleague),
        req(`Legions loyal to you (${Math.round(s.flags.legionLoyalty ?? 60)}/60)`, (s.flags.legionLoyalty ?? 60) >= 60),
        req(`Aged 40 (${age(s, player(s))})`, age(s, player(s)) >= 40),
      ];
    },
    run: (s) => {
      const colleague = heirCandidates(s).find((p) => age(s, p) >= 25)!;
      s.flags.tetrarchy = 1;
      s.sflags.coEmperor = colleague.id;
      s.player.heirId = colleague.id;
      addOpinion(colleague, 30);
      history(s, `${shortName(player(s))} divided the Empire with ${shortName(colleague)}.`);
      return fx.join(`${shortName(colleague)} takes the purple and rides for the frontier; he is your heir`, world(s, 'stability', 8, 'Stability'), world(s, 'militaryStrength', 10, 'Military strength'), sen(s, -10), fx.dignitas(s, 50), 'Every war gains ground faster from now on');
    },
  },
  {
    id: 'new_capital', name: 'Found a New Capital', group: 'major', once: 'life',
    desc: 'Rome is far from every frontier and full of senators who remember the Republic. Build a new Rome where the frontiers need their master.',
    gate: { paths: ['princeps'] },
    cost: () => ({ treasury: 3_000_000 }),
    reqs: (s) => [
      req(`Princeps for 5 years (${reignYears(s)})`, reignYears(s) >= 5),
      req(`Stability ${Math.round(s.world.stability)}/45`, s.world.stability >= 45),
      req(`Dignitas ${player(s).dignitas}/600`, player(s).dignitas >= 600),
    ],
    arg: { kind: 'route', label: 'Where shall the new Rome stand?', options: (s) => capitalsIn(s.year).map((k) => ({ value: k, label: CAPITALS[k].name(s.year), detail: CAPITALS[k].text(s.year) })) },
    run: (s, arg) => {
      const key = arg && CAPITALS[arg] ? arg : capitalsIn(s.year)[0] ?? 'mediolanum';
      const at = CAPITALS[key].name(s.year);
      s.sflags.newCapital = key;
      history(s, `${shortName(player(s))} founded a new capital at ${at}.`);
      log(s, `A NEW ROME: the court moves to ${at}.`, 'politics');
      return fx.join('Treasury −3,000,000', `Walls, a palace, a hippodrome and a senate house rise at ${at}`, fx.dignitas(s, 120), prestige(s, 15), world(s, 'militaryStrength', 6, 'Military strength'), sen(s, -20), world(s, 'stability', -3, 'Stability'));
    },
  },
  {
    id: 'restore_republic', name: 'Restore the Republic', group: 'major', once: 'life',
    desc: 'Lay down your powers, and give the state back to the Senate and the people. The consuls will be elected again, the courts free, and you a private citizen with the greatest name in Rome. Few men have ever done it.',
    gate: { paths: ['princeps'] },
    reqs: (s) => [
      req(`Princeps for 5 years (${reignYears(s)})`, reignYears(s) >= 5),
      req(`Stability ${Math.round(s.world.stability)}/50`, s.world.stability >= 50),
      req(`Aged 45 (${age(s, player(s))})`, age(s, player(s)) >= 45),
      req('Not a living god (gods do not abdicate)', !s.flags.divineLife),
    ],
    run: (s) => {
      const pc = player(s);
      s.era = 'republic';
      s.princepsId = undefined;
      pc.currentOffice = undefined;
      s.player.post = undefined;
      for (const k of ['legionLoyalty', 'senateFavour', 'dictatorLife', 'tetrarchy']) delete s.flags[k];
      delete s.sflags.prefect;
      s.world.popularPower = 50;
      s.player.gloryTotal += 500;
      if (!s.player.achievements.includes('restorer')) s.player.achievements.push('restorer');
      history(s, `${shortName(pc)} laid down his powers and restored the Republic.`);
      log(s, 'THE REPUBLIC RESTORED: the First Citizen lays down his powers. The consuls will be elected again.', 'politics');
      return fx.join('You dismiss your lictors and walk home through the Forum, a private man. No one dares touch you', fx.dignitas(s, 200), prestige(s, 20), world(s, 'stability', 5, 'Stability'), fx.standing(s, 'optimates', 30), fx.standing(s, 'populares', 10));
    },
  },
  fromAction('appoint_prefect', 'major'),

  // ————————————————— PERSONAL AND HOUSE —————————————————
  {
    id: 'agnomen', name: 'Take an Earned Name', group: 'personal', once: 'life',
    desc: 'Great deeds earn a man a name of his own (an agnomen): Africanus, Magnus, Pius, Felix. It passes to no one, but it is carved on everything you build.',
    gate: { minAge: 25 },
    reqs: (s) => [req('A deed worth a name (see the choices)', agnomenOptions(s).some((o) => !o.disabled))],
    arg: { kind: 'route', label: 'Which name?', options: agnomenOptions },
    run: (s, arg) => {
      const pc = player(s);
      const name = arg ?? 'Magnus';
      pc.cognomen = pc.cognomen ? `${pc.cognomen} ${name}` : name;
      history(s, `${pc.praenomen} ${pc.nomen} took the name ${name}.`);
      return fx.join(`Rome calls you ${name}`, fx.dignitas(s, 20), prestige(s, 3));
    },
  },
  {
    id: 'make_will', name: 'Make Your Will', group: 'personal', cooldown: 6,
    desc: 'Put your will in writing, under seven seals: name your heir, and leave legacies that outlive you. One clause at a time; a will can be revised.',
    gate: { minAge: 18 },
    arg: { kind: 'route', label: 'Add to your will', options: WILL_OPTIONS },
    run: (s, arg) => {
      if (arg?.startsWith('heir:')) { const h = s.people[arg.slice(5)]; s.player.heirId = h.id; return `${shortName(h)} is named your heir in your will.`; }
      if (arg?.startsWith('disinherit:')) {
        const h = s.people[arg.slice(11)];
        s.sflags.willDisinherit = [...(s.sflags.willDisinherit ?? '').split(',').filter(Boolean), h.id].join(',');
        addOpinion(h, -40, 'You cut him out of your will');
        return `${shortName(h)} is cut out of your will. He hears of it before the wax is dry (his opinion −40).`;
      }
      if (arg?.startsWith('legacy:')) {
        const f = s.people[arg.slice(7)];
        const size = 5000 * Math.max(1, rankOf(s, player(s)));
        s.sflags.willLegacies = [...(s.sflags.willLegacies ?? '').split(',').filter(Boolean), `${f.id}:${size}`].join(',');
        addOpinion(f, 10, 'You remembered him in your will');
        return `Your will leaves ${size.toLocaleString()} denarii to ${shortName(f)}. Romans read wills as the last word on friendship (his opinion +10).`;
      }
      if (arg === 'people') { s.flags.will_people = 1; return 'Your will leaves 15% of your estate to the Roman people. The Forum will hear of it when it is read.'; }
      if (arg === 'freedom') { s.flags.will_freedom = 1; for (const x of s.player.household ?? []) x.loyalty = Math.min(100, x.loyalty + 15); return 'Your will frees your household at your death. They know it: loyalty +15.'; }
      if (arg === 'tribe') { s.flags.will_tribe = 1; s.flags.tribeFavor = Math.min(10, tribeFavor(s) + 1); return `Your will leaves 5% of your estate to the men of the ${tribus(s)}. The tribe hears of it (goodwill +1 now, ${s.flags.tribeFavor}/10).`; }
      if (arg === 'hospes') { s.flags.will_hospes = 1; return `Your will leaves 2,000 denarii and your silver to ${s.sflags.hospes} of ${s.sflags.hospesAt}, so that the token passes with honour to your son.`; }
      if (arg === 'princeps') { s.flags.will_princeps = 1; const pr = reigningPrinceps(s); if (pr) addOpinion(pr, 8); return `Your will names the Princeps co-heir.${pr ? ` ${shortName(pr)} hears of it: his opinion +8.` : ''}`; }
      return 'Nothing changed.';
    },
  },
  {
    id: 'commentarii', name: 'Write Your Commentaries', group: 'personal', once: 'life',
    desc: 'Tell the story of your campaigns and your offices in your own words, before your enemies tell it in theirs. Good memoirs are read for generations, and your descendants are elected on them.',
    gate: { minAge: 30, minRank: 2 },
    cost: () => ({ money: 2000 }),
    reqs: (s) => [
      req(`Aged 35 (${age(s, player(s))})`, age(s, player(s)) >= 35),
      req('Something to tell: a triumph or a consulship', ownTriumphs(s) >= 1 || hasHeld(player(s), 'consul')),
      req(`Learning ${stat(player(s), 'learning')}/3`, stat(player(s), 'learning') >= 3),
    ],
    odds: (s) => clamp(0.3 + stat(player(s), 'learning') * 0.05 + stat(player(s), 'oratory') * 0.03, 0.1, 0.95),
    run: (s) => {
      const pc = player(s);
      const p = clamp(0.3 + stat(pc, 'learning') * 0.05 + stat(pc, 'oratory') * 0.03, 0.1, 0.95);
      if (rand(s) < p) {
        s.flags.houseMemoirs = (s.flags.houseMemoirs ?? 0) + 1;
        history(s, `${shortName(pc)} published his commentaries.`);
        return fx.join('Plain, swift and persuasive: everyone in Rome is reading them. Your house will be elected on them for generations (+2 in elections)', fx.dignitas(s, 25), prestige(s, 6), fx.money(s, -2000));
      }
      return fx.join('Worthy and long. Your friends praise them; nobody reads them', fx.dignitas(s, 5), fx.money(s, -2000));
    },
  },
  {
    id: 'tomb', name: 'Build Your Tomb on the Appian Way', group: 'personal', once: 'life',
    desc: 'A tomb beside the great road, where every traveller to Rome reads your name and your honours. The house gains prestige now, and more when you are laid in it.',
    gate: { minAge: 35 },
    cost: () => ({ money: 25_000 }),
    reqs: (s) => [
      req(`Aged 40 (${age(s, player(s))})`, age(s, player(s)) >= 40),
      req(`A name worth carving: dignitas ${player(s).dignitas}/80 or house prestige ${s.families[s.playerFamilyId].prestige}/20`, player(s).dignitas >= 80 || s.families[s.playerFamilyId].prestige >= 20),
    ],
    run: (s) => {
      s.flags[`tomb_${s.playerId}`] = 1;
      history(s, `${shortName(player(s))} built his tomb on the Appian Way.`);
      return fx.join('Marble, a portrait in relief, and your honours in letters a foot high', fx.money(s, -25_000), fx.dignitas(s, 6), prestige(s, 4), 'House prestige +6 more when you are laid in it');
    },
  },
  {
    id: 'divine_ancestry', name: 'Claim Descent from a God', group: 'personal', once: 'house',
    desc: 'The Julii come from Venus, the Fabii from Hercules, the Mamilii from Ulysses. Hire genealogists, strike coins, and let Rome know where your house began. If your house is great it will be believed; if not, the Forum will laugh.',
    gate: { faith: 'pagan', minAge: 20 },
    cost: () => ({ money: 10_000 }),
    reqs: (s) => [req(`House prestige ${s.families[s.playerFamilyId].prestige}/10`, s.families[s.playerFamilyId].prestige >= 10)],
    odds: (s) => clamp(0.2 + s.families[s.playerFamilyId].prestige / 80, 0.1, 0.9),
    arg: { kind: 'route', label: 'Descended from…', options: () => ['Venus', 'Mars', 'Hercules', 'Apollo', 'Aeneas of Troy'].map((g) => ({ value: g, label: g, detail: g === 'Aeneas of Troy' ? 'Not a god, but the son of one: the founder of the Roman race.' : `A son of ${g}, long ago.` })) },
    run: (s, arg) => {
      const god = arg ?? 'Venus';
      s.sflags.divineAncestor = god;
      const p = clamp(0.2 + s.families[s.playerFamilyId].prestige / 80, 0.1, 0.9);
      fx.money(s, -10_000);
      if (rand(s) < p) {
        s.flags.divineBelieved = 1;
        history(s, `The ${gentes(player(s).nomen)} claimed descent from ${god}.`);
        return fx.join(`Rome believes it: the ${gentes(player(s).nomen)} are the children of ${god} (+2 in elections)`, '−10,000', prestige(s, 8), fx.dignitas(s, 12), fx.popularity(s, 3));
      }
      return fx.join(`The Forum laughs: "${god}? His grandfather sold fish."`, '−10,000', fx.dignitas(s, -8));
    },
  },
  {
    id: 'transitio', name: 'Go Over to the Plebs', group: 'personal', once: 'life',
    desc: 'A patrician may not be tribune of the plebs. Have yourself adopted by an obliging plebeian, and you may: the tribunate, its veto and its power over the assemblies are yours to seek. Your house will think you mad.',
    gate: { atRome: true, family: ['patrician'], eras: ['republic', 'crisis'] },
    cost: () => ({ influence: 15 }),
    reqs: (s) => [
      req(`Aged 18 (${age(s, player(s))})`, age(s, player(s)) >= 18),
      req('Not yet consul', !hasHeld(player(s), 'consul')),
    ],
    run: (s) => {
      s.flags.transitio = 1;
      history(s, `${shortName(player(s))} went over to the plebs.`);
      return fx.join(`A plebeian of twenty adopts you, a man of ${age(s, player(s))}, before the assembly, and frees you the same afternoon. You are a plebeian: you may be tribune, and lose the patricians\' two years' grace`, fx.standing(s, 'optimates', -15), fx.standing(s, 'populares', 15), fx.dignitas(s, -5));
    },
  },
  {
    id: 'emancipate', name: 'Emancipate a Son', group: 'personal', cooldown: 12,
    desc: 'Release a grown son from your power (emancipatio): he owns his own property and runs his own life, and he no longer inherits your house. A gift for a son you trust, or a way to keep one you don\'t from becoming your heir.',
    gate: { family: ['hasSon'] },
    shown: (s) => playerFamilyMembers(s).some((p) => player(s).childrenIds.includes(p.id) && p.gender === 'm' && age(s, p) >= 16 && !isEmancipated(s, p.id)),
    arg: {
      kind: 'person', label: 'Which son?', options: (s) => playerFamilyMembers(s)
        .filter((p) => player(s).childrenIds.includes(p.id) && p.gender === 'm' && age(s, p) >= 16 && !isEmancipated(s, p.id))
        .map((p) => ({ value: p.id, label: shortName(p), detail: `Aged ${age(s, p)}. His share (peculium): ${fmt(Math.round(Math.max(0, s.player.money) * 0.1))} denarii.${lastHeirInPower(s, p.id) ? ' He is your only heir: once free of your power he inherits only by your will, if no one else is left.' : heirCandidates(s)[0]?.id === p.id ? ' He is your heir now.' : ''}` })),
    },
    run: (s, arg) => {
      const son = s.people[arg!];
      const share = Math.round(Math.max(0, s.player.money) * 0.1);
      const only = lastHeirInPower(s, son.id);
      s.flags[`emancipated_${son.id}`] = 1;
      if (s.player.heirId === son.id) s.player.heirId = undefined;
      addOpinion(son, 25);
      son.ambition = Math.max(son.ambition, 0.7);
      return fx.join(`Three times you sell ${shortName(son)} and three times he is freed, as the old law demands. He is his own man, and no longer your heir${only ? ' by law: no one else is left in your power, so only your will can name him' : ''}`, fx.money(s, -share), 'His opinion +25');
    },
  },
  {
    id: 'divorce', name: 'Divorce Your Wife', group: 'personal',
    desc: 'A Roman marriage ends when either side says so. The dowry goes back (what you have not got of it is a debt), and so does the alliance with her family; and if the marriage bound you to the head of her house, you break faith with him, who was bound to you by the marriage (his opinion −25, his house −15, dignitas −4, your other friends −5).',
    gate: { family: ['married'] },
    run: (s) => divorce(s, s.playerId),
  },
  {
    id: 'voluntary_exile', name: 'Leave Rome Before the Verdict', group: 'personal',
    desc: 'A Roman on trial may leave before the jury votes, as Verres did. You go into exile with most of your fortune instead of being condemned, and the exile is shorter.',
    shown: (s) => s.player.trial?.playerRole === 'defendant',
    run: (s) => {
      const pc = player(s);
      const money = s.player.money;
      const dig = pc.dignitas, pop = s.player.popularity;
      // the service he leaves goes into the line below (exilePlayer would end it too, but its own line is not shown here)
      const served = quitService(s);
      exilePlayer(s, 4, { place: 'massilia', fled: true }); // the text below names Massilia, so the sentence's record does (R449)
      s.player.money = money - Math.round(Math.max(0, money) * 0.15);
      pc.dignitas = Math.round(dig * 0.8);
      s.player.trial = undefined;
      history(s, `${shortName(pc)} went into exile before the verdict.`);
      return `You leave by night for Massilia. The trial lapses.${served ? ` ${served}` : ''} Exile for 4 years; you keep most of your fortune (−${fmt(Math.round(Math.max(0, money) * 0.15))}), dignitas ×0.8${pop > s.player.popularity ? `, popularity −${Math.round(pop - s.player.popularity)}` : ''}.`;
    },
  },
  {
    id: 'roman_death', name: 'A Roman Death', group: 'personal',
    desc: 'Under one man\'s rule a man condemned loses his estate and his name; a man who dies by his own hand before the verdict keeps both for his children. Dictate your last letters, and open your veins in a warm bath among your friends.',
    gate: { eras: ['principate'] },
    shown: (s) => (s.player.trial?.playerRole === 'defendant' || !!player(s).exiled || (reigningPrinceps(s)?.opinion ?? 0) <= -60),
    reqs: (s) => { const h = currentHeir(s); return [req(`An heir to carry on (${h ? shortName(h) : 'none: your house would end'})`, !!h)]; },
    run: (s) => {
      const name = shortName(player(s));
      s.player.trial = undefined;
      history(s, `${name} died a Roman death, and saved his house.`);
      playerDies(s, 'by his own hand, in the old Roman way');
      if (!s.gameOver) { s.families[s.playerFamilyId].prestige += 5; player(s).dignitas += 30; }
      return `${name} dictates his last letters and opens his veins. The estate passes whole to his heir, who is honoured for the father's courage (dignitas +30, house prestige +5).`;
    },
  },
  {
    id: 'vengeance_vow', name: 'Swear a Vow of Vengeance', group: 'personal',
    desc: 'Swear before the gods not to cut your hair or shave until you are avenged on a house that wronged you. Their plans slow while you watch them; within ten years their head must be dead, exiled or humbled, or you are forsworn.',
    descNow: (s) => (isChristian(s) ? 'Swear not to cut your hair or shave until you are avenged on a house that wronged you. Your bishop will not like it. Their plans slow while you watch them; within ten years their head must be dead, exiled or humbled, or you are forsworn.' : 'Swear before the gods not to cut your hair or shave until you are avenged on a house that wronged you. Their plans slow while you watch them; within ten years their head must be dead, exiled or humbled, or you are forsworn.'),
    // a man in the Church's orders swears no vengeance
    shown: (s) => churchRank(s) < 1 && (rivals(s).length > 0 || Object.values(s.families).some((f) => !f.isPlayer && f.relation <= -50)),
    reqs: (s) => [req('No vow already sworn', !s.sflags.vowFam)],
    arg: {
      kind: 'family', label: 'Against which house?', options: (s) => {
        const ids = new Set([...rivals(s).map((r) => r.famId), ...Object.values(s.families).filter((f) => !f.isPlayer && f.relation <= -50).map((f) => f.id)]);
        return [...ids].map((id) => ({ value: id, label: `The ${gentes(s.families[id].nomen)}`, detail: `Relation ${s.families[id].relation}.${rivals(s).some((r) => r.famId === id) ? ' A rival with a plan.' : ''}` }));
      },
    },
    run: (s, arg) => {
      const f = s.families[arg!];
      s.sflags.vowFam = f.id;
      s.sflags.vowHead = f.headId ?? '';
      s.flags.vowUntil = absMonth(s) + 120;
      s.flags.vowPrestige = f.prestige;
      return fx.join(`You swear it ${isChristian(s) ? 'by your own head' : 'before Jupiter'}: no razor touches you until the ${gentes(f.nomen)} are humbled. Their plans go slower while you watch them. Keep it within ten years, and it is worth 25 dignitas; break it, and you lose 15`, fx.stress(s, 5));
    },
  },
  fromAction('choose_patron', 'personal'),
  fromAction('post_resign', 'personal'),
  fromAction('legion_leave', 'personal'),
  fromAction('petition_citizenship', 'personal'),

  // ————————————————— REGULAR —————————————————
  {
    id: 'family_council', name: 'Hold a Family Council', group: 'regular', cooldown: 12,
    desc: 'Gather the house in the atrium under the masks: hear every complaint, settle the quarrels, plan the year.',
    descNow: (s) => `${ancestorsMasked(s) ? 'Gather the house in the atrium under the masks' : 'Gather the house round the hearth'}: hear every complaint, settle the quarrels, plan the year.`,
    gate: { atRome: true },
    shown: (s) => playerFamilyMembers(s).length > 1,
    run: (s) => {
      const fam = playerFamilyMembers(s).filter((p) => p.id !== s.playerId && age(s, p) >= 14);
      for (const p of fam) addOpinion(p, 5);
      if (fam.length) councilQuarrel(s); // and somebody has something to say (engine/domesticum.ts)
      return fx.join(fam.length ? `${fam.length === 1 ? 'One member of the house attends' : `${fam.length} members of the house attend`}. ${fam.length === 1 ? (fam[0].gender === 'f' ? 'Her' : 'His') : 'Their'} opinion of you +5` : 'No one of age comes; you sit alone in the atrium', fx.stress(s, -5));
    },
  },
  {
    id: 'saturnalia', name: 'Keep the Saturnalia Lavishly', group: 'regular', cooldown: 11,
    desc: 'December: the masters serve the slaves at table, everyone wears the felt cap, and the dice are legal. Be generous.',
    shown: (s) => s.month === 11,
    cost: (s) => ({ money: 1500 + 200 * (s.player.household?.length ?? 0) }),
    run: (s) => {
      const c = 1500 + 200 * (s.player.household?.length ?? 0);
      for (const x of s.player.household ?? []) x.loyalty = Math.min(100, x.loyalty + 8);
      s.player.clients += 3;
      return fx.join(inUse('io_saturnalia', s.year) ? 'Io Saturnalia! The household drinks to you (loyalty +8)' : 'The household drinks to you (loyalty +8)', fx.money(s, -c), fx.stress(s, -10), fx.popularity(s, 2), '+3 clients');
    },
  },
  {
    id: 'parentalia', name: 'Honour the Dead at the Parentalia', group: 'regular', cooldown: 11,
    desc: 'February: the days of the dead. Bring wine, bread and violets to the family tomb, and (if your house has earned them) parade the masks of the ancestors.',
    shown: (s) => s.month === 1,
    cost: () => ({ money: 300 }),
    run: (s) => fx.join(!s.player.inRome ? 'You pour wine on the ground of another country, a long way from the tomb, and say the names of your dead one after another' : houseHasMasks(s) ? 'The masks of your ancestors are carried through the streets' : 'You pour wine and scatter violets at the plain tomb of your parents', fx.money(s, -300), pietas(s, 3), fx.stress(s, -4), s.families[s.playerFamilyId].prestige >= 20 ? fx.dignitas(s, 1) : ''),
  },
  {
    id: 'birthday', name: 'Keep Your Birthday', group: 'regular', cooldown: 11,
    desc: 'Your dies natalis: a sacrifice to your Genius, and a dinner for your clients and friends.',
    shown: (s) => s.month === player(s).birthMonth,
    cost: () => ({ money: 800 }),
    run: (s) => { s.player.clients += 2; return fx.join('Cakes, wine and a white lamb for your Genius', fx.money(s, -800), fx.influence(s, 3), '+2 clients'); },
  },
  {
    id: 'strenae', name: 'New Year\'s Gifts to the Princeps', group: 'regular', cooldown: 11,
    desc: 'January: every senator sends the Princeps a gift (strenae) for the new year. It is noticed who sends what.',
    shown: (s) => s.month === 0 && s.era === 'principate' && !!reigningPrinceps(s) && s.princepsId !== s.playerId,
    cost: (s) => ({ money: rankOf(s, player(s)) >= 2 ? 3000 : 1000 }),
    run: (s) => {
      const pr = reigningPrinceps(s)!;
      const c = rankOf(s, player(s)) >= 2 ? 3000 : 1000;
      addOpinion(pr, 6);
      return fx.join(`${shortName(pr)} accepts your gift. His opinion +6`, fx.money(s, -c));
    },
  },
  {
    id: 'baiae', name: 'Take the Waters at Baiae', group: 'regular', cooldown: 11,
    desc: 'Summer on the Bay of Naples: hot springs, oysters, villas on the water, and the most scandalous parties in Italy.',
    // before the villas came (the first that we hear of there are Marius' and his enemies'): the springs, and an inn
    nameNow: (s) => (s.year < -120 ? 'Take the Waters near Cumae' : 'Take the Waters at Baiae'),
    descNow: (s) => (s.year < -120 ? 'Summer on the Bay of Naples: hot springs that smell of eggs, oysters, an inn, and nobody who wants anything.' : 'Summer on the Bay of Naples: hot springs, oysters, villas on the water, and the most scandalous parties in Italy.'),
    shown: (s) => s.month >= 5 && s.month <= 7 && !player(s).exiled && s.player.inRome && !s.player.command && !s.player.soldier && !isCaptive(s),
    cost: () => ({ money: 3000 }),
    odds: (s) => (player(s).traits.includes('honest') ? 0.9 : 0.75),
    run: (s) => {
      const ok = rand(s) < (player(s).traits.includes('honest') ? 0.9 : 0.75);
      const base = fx.join(fx.money(s, -3000), fx.health(s, 8), fx.stress(s, -15));
      return ok ? fx.join('A month of rest in the sun', base) : fx.join(s.year < -120 ? 'Rested, but the Forum asks what a man does with a month of hot water' : 'Rested, but the Forum talks of nothing but your parties', base, fx.popularity(s, -4), fx.standing(s, 'optimates', -3));
    },
  },
  {
    id: 'recitatio', name: 'Give a Public Reading', group: 'regular', cooldown: 12,
    desc: 'Hire a hall, invite the literary world and read your verses or your history aloud. Applause is not guaranteed.',
    gate: { atRome: true },
    shown: (s) => stat(player(s), 'learning') >= 2,
    cost: () => ({ money: 500 }),
    reqs: (s) => [req(`Learning ${stat(player(s), 'learning')}/4`, stat(player(s), 'learning') >= 4)],
    odds: (s) => clamp(0.35 + stat(player(s), 'learning') * 0.06 + stat(player(s), 'oratory') * 0.02, 0.1, 0.95),
    run: (s) => {
      const pc = player(s);
      const ok = rand(s) < clamp(0.35 + stat(pc, 'learning') * 0.06 + stat(pc, 'oratory') * 0.02, 0.1, 0.95);
      return ok ? fx.join('They applaud on their feet', fx.money(s, -500), fx.dignitas(s, 6), fx.influence(s, 2)) : fx.join('Someone snores. Everyone hears it', fx.money(s, -500), fx.dignitas(s, -2), fx.stress(s, 5));
    },
  },
  {
    id: 'statue', name: 'Raise a Statue of Yourself', group: 'regular', cooldown: 60,
    desc: 'Bronze, in a toga or in armour, on a good corner of the Forum. Vanity, but it works.',
    gate: { atRome: true, minRank: 2 },
    cost: () => ({ money: 6000 }),
    reqs: (s) => [req('A curule office held, or dignitas 100', hasHeld(player(s), 'aedile') || hasHeld(player(s), 'praetor') || player(s).dignitas >= 100)],
    run: (s) => fx.join('Your bronze likeness looks down on the Sacred Way', fx.money(s, -6000), fx.dignitas(s, 8), fx.popularity(s, 2), rankOf(s, player(s)) < 4 ? fx.standing(s, 'optimates', -2) : ''),
  },
  {
    id: 'commendatio', name: 'Write Letters of Recommendation', group: 'regular', cooldown: 6,
    desc: 'A word from you to a governor or a magistrate for a client\'s son: a post, a lawsuit settled, a contract won. Each letter costs a little of your credit.',
    gate: { minRank: 2 },
    cost: () => ({ influence: 4 }),
    run: (s) => { s.player.clients += 4; return 'Your letters open doors. +4 clients, influence −4.'; },
  },
  {
    id: 'philosophy', name: 'Embrace a Philosophy', group: 'regular', cooldown: 120,
    desc: 'Follow one of the schools of the Greeks. It shapes how you bear your troubles, and how others see you.',
    gate: { minAge: 18 },
    arg: { kind: 'route', label: 'Which school?', options: (s) => Object.entries(PHILOSOPHIES).map(([k, v]) => ({ value: k, label: v.name, detail: v.text, disabled: s.sflags.philosophy === k ? 'Your school already.' : undefined })) },
    run: (s, arg) => { s.sflags.philosophy = arg ?? 'stoa'; const p = PHILOSOPHIES[s.sflags.philosophy]; return `You follow ${p.name}. ${p.text}`; },
  },
  {
    id: 'sportula', name: 'Set the Morning Dole', group: 'regular', cooldown: 12,
    desc: 'Every morning your clients line up for the sportula, a basket of food or a few coins. How generous is your house?',
    shown: (s) => s.player.clients >= 5,
    arg: {
      kind: 'route', label: 'The sportula shall be…', options: (s) => [
        { value: 'stingy', label: 'Meagre', detail: `Save ${fmt(Math.round(s.player.clients * 2))} denarii a month; clients drift away (−2%/month).` },
        { value: 'customary', label: 'Customary', detail: 'What is expected. No change.' },
        { value: 'lavish', label: 'Lavish', detail: `Costs ${fmt(Math.round(s.player.clients * 3))} denarii a month; new clients come (+2%/month) and popularity grows.` },
      ].map((o) => ({ ...o, disabled: (s.sflags.sportula ?? 'customary') === o.value ? 'Already your custom.' : undefined })),
    },
    run: (s, arg) => { s.sflags.sportula = arg ?? 'customary'; return `The sportula is now ${arg === 'stingy' ? 'meagre' : arg}.`; },
  },
  {
    id: 'sordes', name: 'Wear Mourning to Move the Jury', group: 'regular',
    desc: 'Let your hair and beard grow, dress in a dirty toga and walk the Forum with your weeping children: the old way for an accused man to win pity.',
    gate: { atRome: true },
    shown: (s) => s.player.trial?.playerRole === 'defendant',
    reqs: (s) => [req('Not already in mourning for this trial', s.sflags.sordesTrial !== s.player.trial?.id)],
    run: (s) => { const t = s.player.trial!; s.sflags.sordesTrial = t.id; t.strength = Math.max(0, t.strength - 6); return fx.join('The jurors look away from your children. Case against you −6', fx.popularity(s, 2), fx.dignitas(s, -2)); },
  },
  {
    id: 'sick_vow', name: 'Vow an Offering for a Sick Kinsman', group: 'regular', cooldown: 6,
    desc: 'Promise Aesculapius (or the saints) a silver image of the healed limb, if they spare one of your house.',
    shown: (s) => playerFamilyMembers(s).some((p) => p.health < 35),
    cost: () => ({ money: 500 }),
    run: (s) => {
      const p = playerFamilyMembers(s).filter((x) => x.health < 35).sort((a, b) => a.health - b.health)[0];
      p.health = Math.min(100, p.health + 10);
      return fx.join(`You vow an offering for ${shortName(p)}. Health +10`, fx.money(s, -500), pietas(s, 2));
    },
  },
  {
    id: 'funeral_games', name: 'Give Funeral Games', group: 'regular', cooldown: 36,
    desc: 'Honour a kinsman who died this year or last with gladiators fighting at his pyre, as the great houses do. The people will remember it at the elections.',
    gate: { atRome: true },
    shown: (s) => s.year < LAST_MUNUS && Object.values(s.people).some((p) => !p.alive && p.familyId === s.playerFamilyId && (p.deathYear ?? -9999) >= s.year - 1),
    cost: () => ({ money: 8000 }),
    run: (s) => {
      // the people remember the grandest games of the last six years, not games long past
      const fresh = s.flags.gamesYear === undefined || s.year - s.flags.gamesYear > 6;
      s.flags.gamesScale = fresh ? 4 : Math.max(s.flags.gamesScale ?? 0, 4);
      s.flags.gamesYear = s.year;
      return fx.join('Twenty pairs fight in the Forum in his honour', fx.money(s, -8000), fx.popularity(s, 8), fx.dignitas(s, 4), 'The people will remember your games at the elections');
    },
  },
  {
    id: 'dedicate_spoils', name: 'Dedicate Spoils in the Temple', group: 'regular',
    desc: 'Hang captured arms and a golden crown in the temple of Jupiter on the Capitol: thanks to the god who gave you victory.',
    gate: { atRome: true },
    shown: (s) => ownTriumphs(s) > (s.flags.spoilsDedicated ?? 0),
    cost: () => ({ money: 5000 }),
    run: (s) => { s.flags.spoilsDedicated = ownTriumphs(s); return fx.join('The spoils hang on the temple walls with your name beneath', fx.money(s, -5000), pietas(s, 6), pax(s, 2), fx.dignitas(s, 5)); },
  },
];

/** The checklist for a decision: its own requirements, plus cost, cooldown and once-only rules. */
export function decisionReqs(s: GameState, d: DecisionDef): Req[] {
  const out: Req[] = [...(d.reqs?.(s) ?? [])];
  if (d.action) {
    const a = ACTIONS.find((x) => x.id === d.action);
    const why = a?.blocked?.(s);
    if (why) out.push(req(why, false));
  }
  if (d.arg && out.every((r) => r.ok)) {
    let opts: { disabled?: string }[] = [];
    try { opts = d.arg.options(s); } catch { opts = []; }
    if (!opts.some((o) => !o.disabled)) out.push(req(opts[0]?.disabled ? `Nothing to choose now: ${opts[0].disabled.replace(/\.$/, '').toLowerCase()}` : 'Nothing to choose from now', false));
  }
  const c = d.cost?.(s) ?? {};
  if (c.money) out.push(req(`${fmt(c.money)} denarii`, s.player.money >= c.money));
  if (c.influence) out.push(req(`${c.influence} influence`, s.player.influence >= c.influence));
  if (c.treasury) out.push(req(`${fmt(c.treasury)} denarii from the treasury`, s.world.treasury >= c.treasury));
  const done = s.player.decisions ?? {};
  if (d.once === 'life' && done[lifeKey(s, d.id)] !== undefined) out.push(req('Once in a lifetime: already done', false));
  if (d.once === 'house' && done[d.id] !== undefined) out.push(req('Once for the house: already done', false));
  if (d.cooldown && done[d.id] !== undefined && absMonth(s) - done[d.id] < d.cooldown) { const left = d.cooldown - (absMonth(s) - done[d.id]); out.push(req(`Again in ${left} month${left === 1 ? '' : 's'}`, false)); }
  return out;
}

/** What an exile can still do from Massilia: write, plan, keep faith and settle his household by letter. */
const EXILE_OK = new Set(['make_will', 'commentarii', 'divorce', 'roman_death', 'vengeance_vow', 'emancipate', 'birthday', 'philosophy', 'commendatio', 'sick_vow', 'agnomen', 'family_council']);

/** What is left to a prisoner of war: his own life, and what he swears to himself. */
const CAPTIVE_OK = new Set(['roman_death', 'vengeance_vow']);

export function decisionBlocked(s: GameState, d: DecisionDef): string | null {
  if (s.pending.length) return 'Resolve the pending event first.';
  if (s.gameOver) return 'The game is over.';
  if (captiveBar(s) && !CAPTIVE_OK.has(d.id)) return captiveBar(s);
  if (player(s).exiled && !EXILE_OK.has(d.id) && !d.gate?.paths?.includes('exile')) return exileBar(s);
  const bad = decisionReqs(s, d).find((r) => !r.ok);
  return bad ? bad.label : null;
}

const shownOk = (s: GameState, d: DecisionDef) => { try { return !d.shown || d.shown(s); } catch { return false; } };
const childOnly = (d: DecisionDef) => !!d.gate?.paths?.includes('child');
/** A ward sees only the choices a boy can make; a man never sees them again. */
export const decisionVisible = (s: GameState, d: DecisionDef) => (isWard(s) ? childOnly(d) : true) && gateFails(s, d.gate).length === 0 && shownOk(s, d);
export const visibleDecisions = (s: GameState): DecisionDef[] => DECISIONS.filter((d) => decisionVisible(s, d));
/** Decisions for other kinds of Roman: what another path, rank, family or faith would open. */
export const otherLives = (s: GameState): DecisionDef[] => (isWard(s) ? [] : DECISIONS.filter((d) => !childOnly(d) && gateFails(s, d.gate).length > 0));
export const availableDecisions = (s: GameState): DecisionDef[] => visibleDecisions(s).filter((d) => !decisionBlocked(s, d));

export function takeDecision(s: GameState, id: string, arg?: string): string {
  forget();
  const d = DECISIONS.find((x) => x.id === id);
  if (!d) throw new Error(`Unknown decision ${id}`);
  if (!decisionVisible(s, d)) return 'Not available.';
  const why = decisionBlocked(s, d);
  if (why) return why;
  const c = d.cost?.(s) ?? {};
  const takenBy = s.playerId, name = decisionName(s, d);
  const text = eraFactionWords(s, fx.answer(withCause(name, () => d.run(s, arg))));
  // influence and the treasury are charged here; each decision pays its own denarii (so its text can say so)
  if (c.influence) s.player.influence -= c.influence;
  if (c.treasury) s.world.treasury -= c.treasury;
  const done = DONE(s);
  done[d.id] = absMonth(s);
  done[`${takenBy}:${d.id}`] = absMonth(s);
  log(s, `${name}: ${text}`, 'info');
  return text;
}

/** Ongoing effects of decisions taken. No dice unless a decision is in force, so bot games are untouched. */
export function decisionsMonthly(s: GameState): void {
  const pc = player(s);
  if (!pc?.alive) return;
  const now = absMonth(s);
  // the pact of three
  if (s.flags.pactUntil !== undefined) {
    const partners = (s.sflags.pactWith ?? '').split(',').map((id) => s.people[id]).filter(Boolean);
    if (now >= s.flags.pactUntil || partners.some((p) => !p.alive)) {
      log(s, partners.some((p) => !p.alive) ? 'With one of its partners dead, the pact of three falls apart.' : 'The five years of the pact of three are over.', 'politics');
      delete s.flags.pactUntil; delete s.sflags.pactWith;
    } else s.player.influence += 1;
  }
  // philosophy
  const ph = s.sflags.philosophy;
  if (ph === 'stoa') s.player.stress = Math.max(0, s.player.stress - 0.5);
  if (ph === 'garden') { s.player.stress = Math.max(0, s.player.stress - 0.3); pc.health = Math.min(100, pc.health + 0.15); s.player.influence = Math.max(0, s.player.influence - 0.2); }
  if (ph === 'porch') pc.dignitas += s.month % 6 === 0 ? 1 : 0;
  // the sportula
  const sp = s.sflags.sportula;
  if (sp === 'stingy' || sp === 'lavish') {
    const rate = sp === 'stingy' ? -0.02 : 0.02;
    s.player.money += Math.round(s.player.clients * (sp === 'stingy' ? 2 : -3));
    const acc = (s.flags.sportulaAcc ?? 0) + s.player.clients * rate;
    const whole = Math.trunc(acc);
    s.player.clients = Math.max(0, s.player.clients + whole);
    s.flags.sportulaAcc = acc - whole;
    if (sp === 'lavish') s.player.popularity = Math.min(100, s.player.popularity + 0.2);
  }
  // a dictator for life: the Senate never forgives it
  if (s.flags.dictatorLife && s.princepsId === s.playerId) s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 0.25, 0, 100);
  // the co-emperor's armies
  if (s.flags.tetrarchy && imperialNames(s)) for (const w of s.world.wars) w.progress = Math.min(100, w.progress + 0.5);
  // a vow of vengeance
  const vf = s.sflags.vowFam;
  if (vf && s.flags.vowUntil !== undefined) {
    const f = s.families[vf];
    const head = s.sflags.vowHead ? s.people[s.sflags.vowHead] : undefined;
    const r = (s.rivals ?? []).find((x) => x.famId === vf);
    if (r) r.progress = Math.max(0, r.progress - 1);
    const done = !f || !head || !head.alive || head.exiled || f.prestige <= (s.flags.vowPrestige ?? 0) - 15;
    if (!done && !r && f.relation > -15) {
      // the feud was made up: there is nobody left to be avenged on, and no oath to break
      log(s, `Your house and the ${gentes(f.nomen)} are no longer enemies, and there is nothing left of your vow. You send for the barber.`, 'info');
      delete s.sflags.vowFam; delete s.sflags.vowHead; delete s.flags.vowUntil; delete s.flags.vowPrestige;
    } else if (done) {
      log(s, `Your vow is fulfilled: the ${f ? gentes(f.nomen) : 'enemy house'} are humbled. You shave${isChristian(s) ? '' : ', and sacrifice to Jupiter'}. ${fx.join(fx.dignitas(s, 25), fx.stress(s, -15))}.`, 'good');
      delete s.sflags.vowFam; delete s.sflags.vowHead; delete s.flags.vowUntil; delete s.flags.vowPrestige;
    } else if (now >= s.flags.vowUntil) {
      log(s, `Ten years, and the ${gentes(f.nomen)} still flourish. You are forsworn, and Rome has noticed your beard. ${fx.dignitas(s, -15)}, ${fx.stress(s, 10)}.`, 'bad');
      delete s.sflags.vowFam; delete s.sflags.vowHead; delete s.flags.vowUntil; delete s.flags.vowPrestige;
    }
  }
  // tell the player when a major decision opens
  const seen = (s.player.decisionsOpen ??= []);
  for (const d of visibleDecisions(s).filter((x) => x.group === 'major')) {
    const open = !decisionReqs(s, d).some((r) => !r.ok);
    if (open && !seen.includes(d.id)) { seen.push(d.id); log(s, `A great decision is open to you: ${decisionName(s, d)}. (Decisions)`, 'politics'); }
    if (!open && seen.includes(d.id)) seen.splice(seen.indexOf(d.id), 1);
  }
}

/** Actions now taken from the Decisions tab (hidden on the Actions tab; bots still use them as actions). */
export const MOVED_ACTIONS = new Set(['cross_rubicon', ...DECISIONS.filter((d) => d.action).map((d) => d.action!)]);
