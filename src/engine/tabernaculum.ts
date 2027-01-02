// Life in a general's tent (R876). "Join a General's Staff" was a month's lesson in Rome. It is now a real general, in a real
// province, and a young man goes out to him: at seventeen, or from twelve for a boy with nobody (engine/solus.ts), whom no
// one at home would miss. Once a month he is given something to do, and the army comes to know his name, 0 to 100. There are
// old hands to learn from, and scenes that come once in a life. At 45 he is given a small charge of his own; from 60 he may
// ask for a post, and at 100 he is asked what it shall be: military tribune years before the vote would have him, or a place
// in the ranks above men twice his age, or a letter home. The words are data/tabernaculum.ts; the state, tabernaculumState.ts.
import { ABC, ACIES, ADVENT, CAPTIVUS, CHARTA, CROWNED, CUIUS, DIES, DUTIES, EPISTULA, EQUUS, FINIS, GONE, HANDS, HARENA, LOCUS, MORE_DAYS, MUNUS, NAME_IS, PETITOR, SELLA, TENT_AGE, TENTMATES, TESSERA, TOGA, type Duty, type TentPick, type TentScene } from '../data/tabernaculum';
import { STEP_AT, type RoleId } from '../data/officium';
import { PROVINCES, isRomanIn, provinceNameIn } from '../data/world';
import { STAFF_AMBUSH, STAFF_ROBBERS } from '../data/toldTexts';
import { ACTIONS, notInRome, study, studyOdds } from './actions';
import { isCaptive } from './captiveState';
import { peopleTheMess } from './castellumState';
import { endWardship, isWard, TOGA_AGE } from './childState';
import { absMonth } from './courts';
import { studied } from './education';
import * as fx from './effects';
import { EVENTS } from './events';
import { noteJourney } from './iterVitae';
import { isFreedman } from './libertusState';
import { edge, noteDeeds, noteFight } from './manus';
import type { Way } from './papilio';
import { crossingHint } from './praedones';
import { doneIn, staffOf, stepIn } from './officiumState';
import { joinStaff, staffChance } from './provinces';
import { npcGovernors } from './provstate';
import { isChristian } from './religionState';
import { chance, clamp } from './rng';
import { termEnd } from './romanYear';
import { told } from './scenae';
import { RENOWN_FOR, SOLDIER_RANKS } from './soldier';
import { enlist } from './soldierState';
import { lot, NAMES } from './origoState';
import { orphan, orphanBoy, toMan } from './solusState';
import { sullaOutlawed } from './sullaAway';
import { aideWord, armyName, chargeOf, hisGeneral, leaveTent, tentWar } from './tabernaculumState';
import { tellIndex } from './told';
import type { GameState, Person } from './types';
import { addOpinion, addRelation, addYears, age, designateBar, log, noteServed, player, shortName, stat, yearsBetween } from './util';

type Ctx = Record<string, string | number>;
const me = (s: GameState): number => age(s, player(s));
const provName = (s: GameState, id = s.player.aide?.province ?? ''): string => provinceNameIn(id, s.year);
const reads = (s: GameState): boolean => studied(s, 'letters');
export const mateOf = (s: GameState): string => { const l = TENTMATES.filter((n) => n !== player(s).nomen); return l[lot(s.seed, 'tentmate') % l.length]; };

/** What the army says of him goes up or down, and the line that says so. */
export function name(s: GameState, n: number): string {
  const was = armyName(s); s.flags.tab_name = clamp(was + n, 0, 100);
  const d = armyName(s) - was;
  return d ? `your name in the army ${d < 0 ? '−' : '+'}${Math.abs(d)} (${armyName(s)} of 100)` : `your name in the army ${armyName(s)} of 100`;
}
const nameWord = (n: number | undefined): string => (n ? `your name in the army ${n < 0 ? '−' : '+'}${Math.abs(n)}` : '');
const upper = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

// ————————————————— Going, and coming home —————————————————
const bars = (s: GameState): string | null => notInRome(s) ?? designateBar(s)
  ?? (s.player.command || s.player.staffPost || s.player.post || player(s).currentOffice || s.player.board ? 'You have a post already.' : s.player.candidacy ? 'Not while you are standing for office.' : s.player.trial ? 'You have a trial to answer first.'
    : s.era === 'civil_war' ? 'The generals are all looking at each other this year. It is no time to hold one\'s horse.' : null);
const generals = (s: GameState): [string, Person][] => Object.entries(npcGovernors(s)).filter(([p, g]) => g.alive && !g.exiled && g.id !== s.princepsId && g.id !== s.playerId && !!PROVINCES[p] && !sullaOutlawed(s, g))
  .sort((a, b) => Number(atWar(s, b[0])) - Number(atWar(s, a[0])) || tentChance(s, b[1]) - tentChance(s, a[1]));
const atWar = (s: GameState, prov: string): boolean => s.world.wars.some((w) => w.province === prov);
/** A tent has more room than a staff has, and a boy takes up very little. */
export const tentChance = (s: GameState, g: Person): number => clamp(staffChance(s, g) + 0.2 + armyName(s) / 250, 0.1, 0.95);

function goTo(s: GameState, g: Person, prov: string): string {
  const boy = isWard(s), at = provName(s, prov), left: string[] = [];
  if (s.player.schooling) { left.push('Your lessons in Rome stop.'); if (s.player.schooling.course === 'letters') s.flags.tab_abc = Math.min(ABC.of - 1, (s.player.schooling.months ?? 0) * 2); delete s.player.schooling; }
  s.player.aide = { general: g.id, province: prov, since: absMonth(s) };
  s.player.inRome = false;
  noteJourney(s, prov, 'staff', aideWord(s));
  noteServed(s, g.id);
  log(s, `You go out to ${at}, ${boy ? 'to be the boy in' : 'to a place in'} the tent of ${shortName(g)}.`, 'war');
  if (!s.flags.tab_did_advent) { s.flags.tab_did_advent = 1; s.flags.tab_since = absMonth(s); s.flags.tab_at = absMonth(s); s.pending.push({ eventId: 'tab_advent', ctx: {} }); }
  return [`${shortName(g)} says yes. ${boy ? 'He says that you may hold his horse, and that you are not to talk to it.' : 'He says that you will sleep where there is room, and eat what there is.'} You set out for ${at}, and will be there for as long as he has it, or until you ask leave to go.`, ...left].join(' ');
}
/** The next man, if there is one that he could serve. */
const nextOf = (s: GameState): Person | undefined => { const a = s.player.aide; if (!a) return undefined; const g = npcGovernors(s)[a.province]; return g?.alive && !g.exiled && g.id !== a.general && g.id !== s.princepsId && g.id !== s.playerId && !sullaOutlawed(s, g) ? g : undefined; };
function serveNext(s: GameState, g: Person): void { s.player.aide!.general = g.id; noteServed(s, g.id); log(s, `${shortName(g)} has ${provName(s)} now, and you are in the tent still.`, 'war'); }

// ————————————————— The scenes —————————————————
function scene(id: string, image: string, get: (s: GameState, c: Ctx) => TentScene, more?: (s: GameState, k: string | undefined, ok: boolean, c: Ctx) => string | void, ok?: (s: GameState, c: Ctx) => boolean): void {
  /** he has his whole name once in a scene, and is the general after that */
  const put = (s: GameState, t: string, first = false): string => t.replace(/\{gen\}('s)?/g, (_m, own: string | undefined, at: number) => { const g = hisGeneral(s); if (first && g) { first = false; const n = shortName(g); return own ? (n.endsWith('s') ? `${n}'` : `${n}'s`) : n; } return `${at === 0 || /(^|\n|[.?!]"?) ?$/.test(t.slice(0, at)) ? 'T' : 't'}he general${own ?? ''}`; }).replace(/\{prov\}/g, () => provName(s)).replace(/\{mate\}/g, () => mateOf(s));
  const full = (s: GameState, c: Ctx): TentScene => {
    const x = get(s, c);
    const pick = (o: TentPick): TentPick => ({ ...o, say: put(s, o.say), then: put(s, o.then), ...(o.bad ? { bad: put(s, o.bad) } : {}), also: [nameWord(o.m), put(s, o.also ?? ''), o.up ? `${NAMES[o.up]} +1` : ''].filter(Boolean).join(', ') || undefined, alsoBad: nameWord(o.bm) || undefined });
    return { ...x, title: put(s, x.title), text: put(s, x.text, true), opts: x.opts.map(pick) };
  };
  EVENTS[id] = told({ id, image, title: (s, c) => full(s, c).title, valid: (s, c) => !!s.player.aide && (ok?.(s, c) ?? true) }, {
    beat: (s, c) => (s.player.aide ? full(s, c) : undefined), who: (s) => { const g = hisGeneral(s); return g?.alive ? g : undefined; }, acts: 1, most: 4,
    then: (s, c, i, x, out, went) => {
      const o = full(s, c).opts[i], n = went ? o.m : o.bm, plus = [n ? name(s, n) : '', o.up && went ? fx.improve(s, o.up) : ''].filter(Boolean).join('; ');
      const body = plus ? (/\n\n[^\n]*\.$/.test(out) ? `${out.slice(0, -1)}; ${plus}.` : `${out}\n\n${upper(plus)}.`) : out;
      return [body, more?.(s, x.k, went, c) || ''].filter(Boolean).join('\n\n');
    },
  });
}
/** The watchword was the name of a god, or a virtue, or under the Christian emperors "God with us" and the names of saints. */
const WORDS: [string, string][] = [['Hercules', 'Mercury'], ['Neptune', 'Triton'], ['Minerva', 'Vesta'], ['Castor', 'Pollux']], SAINTS: [string, string][] = [['Peter', 'Paul'], ['Stephen', 'Lawrence']];
const grown = (s: GameState): number => Math.max(0, me(s) - 12) * 0.4;

scene('tab_advent', '⛺', (s) => ADVENT(isWard(s)));
scene('tab_charta', '🗺', (s) => CHARTA(fx.checkChance(s, 'oratory', 4 + grown(s) / 2)));
scene('tab_tessera', '🌧', (s) => { const saint = isChristian(s) && s.year >= 340, l = saint ? SAINTS : WORDS, [w, n] = l[lot(s.seed, 'tessera') % l.length]; return TESSERA(w, n, saint); });
scene('tab_epistula', '🕯', (s) => EPISTULA(reads(s)));
scene('tab_sal', '🌾', () => HARENA);
scene('tab_captivus', '🪨', () => CAPTIVUS);
scene('tab_dies', '⚔', (s) => DIES(fx.checkChance(s, 'martial', 5 + grown(s) / 2)));
scene('tab_sella', '🍲', () => SELLA);
scene('tab_equus', '🐎', (s) => EQUUS(fx.checkChance(s, 'martial', 3 + grown(s) / 2)));
scene('tab_hospes', '🧺', () => PETITOR);
scene('tab_cuius', '🍷', () => CUIUS, undefined, orphan);
scene('tab_toga', '👦', () => TOGA, (s) => {
  endWardship(s);
  delete s.sflags.guardian; for (const k of ['guardianHonesty', 'guardianSkim', 'guardianFound']) delete s.flags[k];
  toMan(s);
}, isWard);
scene('tab_munus', '🗝', (s) => MUNUS(reads(s)), (s, k) => {
  s.flags.tab_charge = Number(k?.slice(1) ?? 1);
  const d = DUTIES.find((x) => x.charge === s.flags.tab_charge), of = s.player.officium;
  if (d && of) { const r = d.id as RoleId; if (stepIn(s, of.role) < 1) of.role = r; s.flags[`tab_rl_${r}`] = Math.max(1, stepIn(s, r)); s.flags[`tab_rn_${r}`] = Math.max(STEP_AT[1], doneIn(s, r)); } // it is his place on the staff as well (R908)
  return `${d?.name ?? 'It'}: that is yours now, for ${NAME_IS.pay} denarii a month, and you do it the better for it (odds +${Math.round(NAME_IS.perCharge * 4.5)}%).`;
});

// —— the battle, the ladder of his name, and more days in the tent (R892) ——
const can = (s: GameState) => (k: Parameters<typeof fx.checkChance>[1], d: number): number => clamp(fx.checkChance(s, k, d + grown(s) / 2) + (k === 'martial' ? edge(s) : 0), 0.05, 0.95);
/** He has had a fight: it counts for him as any other does, and a good one is a man killed. */
const fought = (s: GameState, k: string | undefined, ok: boolean): string => (k === 'fight' ? [noteFight(s, ok), ok ? noteDeeds(s, { kills: 1 }) : ''].filter(Boolean).join(' ') : '');
scene('tab_acies', '⚔', (s, c) => ACIES(Number(c.n) || 0, can(s)), (s, k, ok) => fought(s, k, ok));
for (const n of [0, 1, 2]) scene(`tab_gradus${n}`, '⛺', () => CROWNED(n));
for (const [id, d] of Object.entries(MORE_DAYS)) scene(`tab_${id}`, d.scene(() => 0.5).image, (s) => d.scene(can(s)), (s, k, ok) => fought(s, k, ok));
/** Where his name has come to on the way to the post, something happens by itself: at 20, at 35, and at 75. */
const LADDER = [20, 35, 75];

/** What a man might be given: no officer who was a slave or is no citizen, and no knight or lord's son in the ranks. */
const mayCommand = (s: GameState): boolean => !isFreedman(s) && !s.flags.peregrinus;
const mayMarch = (s: GameState): boolean => !isFreedman(s) && !s.flags.equestrian && !player(s).senator && !s.flags.veteran && s.families[s.playerFamilyId].prestige < 25;
const rankFor = (s: GameState): number => (armyName(s) >= 85 && stat(player(s), 'martial') >= 6 ? 3 : 2);
const tribuneUntil = (s: GameState): number => addYears(s.year, 1);
scene('tab_locus', '✒', (s) => LOCUS({ poor: !s.flags.equestrian && s.year < 260, officer: mayCommand(s), ranks: mayMarch(s) ? `${/^[AEIO]/.test(SOLDIER_RANKS[rankFor(s)].name) ? 'an' : 'a'} ${SOLDIER_RANKS[rankFor(s)].name.toLowerCase()}` : undefined, until: termEnd(tribuneUntil(s)), age: me(s) }), (s, k) => {
  const a = s.player.aide!, g = hisGeneral(s)!;
  s.flags.tab_offer = 1;
  if (k === 'tribune') {
    leaveTent(s, false);
    joinStaff(s, g, a.province, 'tribune');
    s.player.staffPost!.untilYear = tribuneUntil(s);
    if (!player(s).offices.some((o) => o.office === 'military_tribune')) player(s).offices.push({ office: 'military_tribune', year: s.year });
    s.flags.tab_post = 1;
    log(s, `${shortName(g)} makes you a military tribune, at ${me(s)}.`, 'war');
    s.player.houseHistory.push(`${s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`}: ${shortName(player(s))} was made a military tribune in ${provName(s, a.province)}, at ${me(s)}.`);
    return `You are a military tribune, on the staff of ${shortName(g)}. ${upper(fx.dignitas(s, 8))}.`;
  }
  if (k === 'ranks') {
    const rank = rankFor(s);
    leaveTent(s, false);
    if (s.player.calling) delete s.player.calling;
    const sol = enlist(s, a.province);
    if (s.flags.peregrinus) { sol.unit = 'auxilia'; peopleTheMess(s); }
    sol.rank = rank; sol.renown = RENOWN_FOR[rank]; sol.regard = 45;
    s.flags.tab_post = 1;
    log(s, `${shortName(g)} makes you ${rank === 3 ? 'a ' : ''}${SOLDIER_RANKS[rank].title}, at ${me(s)}.`, 'war');
    s.player.houseHistory.push(`${s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`}: ${shortName(player(s))} was made ${rank === 3 ? 'a ' : ''}${SOLDIER_RANKS[rank].title} in ${provName(s, a.province)}, at ${me(s)}.`);
    return `You are ${rank === 3 ? 'a ' : ''}${SOLDIER_RANKS[rank].title}, with ${SOLDIER_RANKS[rank].pay} denarii a month. The men of your fire are ${sol.comrades.join('; ')}.`;
  }
  if (k === 'letter') { addRelation(s, g.familyId, 15); leaveTent(s); log(s, `You come home to Rome with a letter from ${shortName(g)}.`, 'info'); return `You are in Rome again. His house thinks the better of yours: relation +15.`; }
}, (s) => !isWard(s));

const goneHow = (s: GameState): 'dead' | 'banished' | 'purple' | undefined => { const g = hisGeneral(s); return !g?.alive ? 'dead' : g.exiled ? 'banished' : g.id === s.princepsId ? 'purple' : undefined; };
scene('tab_finis', '📦', (s, c) => { const n = nextOf(s), how = goneHow(s); return how ? GONE(how, n && shortName(n)) : FINIS(Number(c.n) || 0, n && shortName(n), tentWar(s)); }, (s, k) => {
  const n = nextOf(s);
  if (k === 'stay' && n) { serveNext(s, n); return; }
  const at = provName(s), g = hisGeneral(s), known = armyName(s) >= 40 && g?.alive && !g.exiled; leaveTent(s); log(s, `You come home to Rome from ${at}.`, 'info');
  // a young man whom the army knew does not come home as he went out (R892)
  if (known) { addRelation(s, g!.familyId, 12); return `He takes you round to five houses in the first week, and says the same thing in each of them. ${upper(fx.join(fx.influence(s, 4), fx.popularity(s, 2), 'his house +12'))}`; }
});

// ————————————————— Month by month —————————————————
interface Row { id: string; from?: number; when?: (s: GameState) => boolean }
const POOL: Row[] = [
  { id: 'tessera' }, { id: 'charta' }, { id: 'equus' }, { id: 'sal' }, { id: 'hospes', when: (s) => !tentWar(s) },
  { id: 'captivus', when: tentWar }, { id: 'epistula', when: tentWar }, { id: 'dies', from: TENT_AGE.line, when: tentWar }, { id: 'sella', from: TENT_AGE.line, when: tentWar },
  { id: 'cuius', when: orphan },
  ...Object.entries(MORE_DAYS).map(([id, d]): Row => ({ id, from: d.from, when: d.when === 'war' ? tentWar : d.when === 'peace' ? (s) => !tentWar(s) : undefined })),
];
/** The months between one scene and the next. */
const REST = 2;
export function tabMonthly(s: GameState): void {
  const a = s.player.aide;
  if (!a || s.gameOver || !player(s).alive) return;
  if (player(s).exiled || s.player.soldier || s.player.command || s.player.staffPost || s.player.post?.province || s.princepsId === s.playerId) { delete s.player.aide; return; } // something else has taken him out of the tent
  if (isCaptive(s)) return;
  if (!isRomanIn(PROVINCES[a.province], s.year)) { leaveTent(s); log(s, 'You are home from a province that Rome no longer has.', 'info'); return; }
  if (chargeOf(s)) s.player.money += NAME_IS.pay;
  if (s.pending.some((e) => e.eventId.startsWith('tab_'))) return;
  if (goneHow(s) || npcGovernors(s)[a.province]?.id !== a.general) {
    const n = s.flags.tab_finis ?? 0, next = nextOf(s);
    // a parting within months of his coming is none: he goes over to the next with the tent (R892)
    if (!goneHow(s) && next && absMonth(s) - (s.flags.tab_since ?? absMonth(s)) < 10) { serveNext(s, next); return; }
    s.flags.tab_finis = n + 1;
    // three partings are told; after that he stays with whoever comes, and may ask leave when he likes
    if (n >= 3 && next && !goneHow(s)) serveNext(s, next); else s.pending.push({ eventId: 'tab_finis', ctx: { n } });
    return;
  }
  if (s.pending.length > 1) return;
  const now = absMonth(s), say = (id: string): void => { s.flags.tab_at = now; s.flags[`tab_did_${id}`] = 1; s.pending.push({ eventId: `tab_${id}`, ctx: {} }); };
  if (now - (s.flags.tab_at ?? -1e9) < REST) return;
  if (!s.flags.tab_did_munus && armyName(s) >= NAME_IS.charge) { say('munus'); return; }
  // he need not wait for the March when he is sixteen, if the general says that he is a man
  if (isWard(s) && me(s) >= TENT_AGE.toga && armyName(s) >= NAME_IS.offer) { s.flags[`toga_${s.playerId}`] = 1; say('toga'); return; }
  if (!s.flags.tab_offer && !isWard(s) && me(s) >= TENT_AGE.post && armyName(s) >= NAME_IS.offer) { say('locus'); return; }
  // the army fights in the summer, and he is there: once in four months at the most, and never a summer without it
  if (tentWar(s) && me(s) >= TENT_AGE.line && s.month >= 3 && s.month <= 9 && now - (s.flags.tab_acies ?? -1e9) >= 4) { const n = s.flags.tab_aciesN ?? 0; s.flags.tab_acies = now; s.flags.tab_aciesN = n + 1; s.flags.tab_at = now; s.pending.push({ eventId: 'tab_acies', ctx: { n: n % 4 } }); return; }
  const step = LADDER.findIndex((at, i) => armyName(s) >= at && !s.flags[`tab_did_gradus${i}`]); if (step >= 0) { say(`gradus${step}`); return; }
  const left = POOL.filter((r) => !s.flags[`tab_did_${r.id}`] && me(s) >= (r.from ?? 0) && (r.when?.(s) ?? true)).sort((x, y) => lot(s.seed, `tab_${x.id}`) - lot(s.seed, `tab_${y.id}`));
  if (left.length) say(left[0].id);
}

// ————————————————— What his name is worth (R892) —————————————————
interface Spend { id: string; /** how well the army must know him: asking takes none of it away */ need: number; name: string; gives: (s: GameState) => string; p?: (s: GameState) => number; why?: (s: GameState) => string | undefined; shown?: (s: GameState) => boolean; run: (s: GameState, ok: boolean) => string }
const wait = (s: GameState, k: string, n: number): string | undefined => { const d = n - (absMonth(s) - (s.flags[k] ?? -1e9)); return d > 0 ? `Not for another ${d} month${d === 1 ? '' : 's'}` : undefined; };
export const SPENDS: readonly Spend[] = [
  { id: 'turma', need: 25, name: 'Thirty horsemen, for a week', gives: (s) => `you find out what is over the hills${tentWar(s) ? ', for the war +3' : ''}: dignitas +3, 40 to 90 denarii, his opinion +4; if it goes badly health −10`, p: (s) => can(s)('martial', 6), why: (s) => (me(s) < TENT_AGE.scouts ? `Not before you are ${TENT_AGE.scouts}` : player(s).health < 40 ? 'You are not well enough' : wait(s, 'tab_turma', 4)),
    run: (s, ok) => {
      s.flags.tab_turma = absMonth(s); const g = hisGeneral(s), f = noteFight(s, ok), w = s.world.wars.find((x) => x.province === staffOf(s)!.prov);
      if (!ok) return fx.join('They are thirty very experienced men, and you had wanted to go by the valley. So had somebody else', fx.health(s, -10), f);
      if (g) addOpinion(g, 4); if (w) w.progress = Math.min(w.hist ? 90 : 100, w.progress + 3);
      return fx.join('On the second day they stop calling you "the young gentleman". On the fifth you come round a hill, and there is a mule train there, and nobody had been expecting anybody', fx.money(s, 40 + lot(s.seed, `turma${absMonth(s)}`) % 51), fx.dignitas(s, 3), 'his opinion +4', w ? 'the war +3' : '', f); } },
  { id: 'rome', need: 40, name: 'Have him write home about you', gives: () => 'dignitas +3, influence +4, and his house thinks the better of yours (+8)', why: (s) => wait(s, 'tab_rome', 8),
    run: (s) => { s.flags.tab_rome = absMonth(s); const g = hisGeneral(s); if (g) addRelation(s, g.familyId, 8); return fx.join('He writes it himself, standing up. He asks how you spell your name', fx.dignitas(s, 3), fx.influence(s, 4), 'his house +8'); } },
  { id: 'gift', need: 30, name: 'Take your share of what was won', gives: () => '60 to 140 denarii', shown: tentWar, why: (s) => wait(s, 'tab_gift', 6),
    run: (s) => { s.flags.tab_gift = absMonth(s); return fx.join('The quartermaster counts it out on a drumhead shield, and looks at you over it, and puts on one more', fx.money(s, 60 + lot(s.seed, `gift${absMonth(s)}`) % 81)); } },
  { id: 'doctor', need: 30, name: 'A month with the one-armed tribune', gives: () => 'he teaches the two best of them every year: martial or stewardship +1', why: (s) => wait(s, 'tab_doctor', 12),
    run: (s) => { s.flags.tab_doctor = absMonth(s); const st = player(s).stats; return fx.join('He has you lay out a battle with beans, and then he moves one bean', fx.improve(s, st.martial <= st.stewardship ? 'martial' : 'stewardship')); } },
  { id: 'next', need: 35, name: 'Ask for a word with another general', gives: () => 'you are moved to where there is a war', shown: (s) => !!s.player.aide && !tentWar(s) && generals(s).some(([p]) => atWar(s, p) && p !== s.player.aide!.province),
    run: (s) => { const [p, g] = generals(s).find(([x]) => atWar(s, x) && x !== s.player.aide!.province)!; s.player.aide = { general: g.id, province: p, since: absMonth(s) }; noteJourney(s, p, 'staff', aideWord(s)); noteServed(s, g.id); log(s, `You go over to the tent of ${shortName(g)}, in ${provName(s, p)}.`, 'war'); return `${shortName(g)} reads the letter, and then he reads you. "You will find it noisier here," says he. You are in ${provName(s, p)}`; } },
];
/** What he may ask for with it now, for his page and for the picker. */
export function tentOwed(s: GameState): Way[] {
  if (!staffOf(s)) return [];
  return SPENDS.filter((x) => x.shown?.(s) ?? true).map((x) => ({ id: x.id, name: x.name, p: x.p?.(s) ?? 1, gives: x.gives(s), cost: '', why: armyName(s) < x.need ? `The army must know your name at ${x.need}: it is at ${armyName(s)}` : x.why?.(s) }));
}
ACTIONS.push({
  id: 'tent_spend', name: 'Use Your Name', category: 'camp', desc: 'The army knows your name. That is worth something, if you ask.',
  descNow: (s) => `The army has your name at ${armyName(s)} of 100. That opens doors: thirty horsemen, a letter to Rome, a share of what was won. Asking takes nothing from it.`,
  visible: (s) => !!staffOf(s), blocked: (s) => (tentOwed(s).some((w) => !w.why) ? null : 'There is nothing that you could ask for now.'),
  arg: { kind: 'route', label: 'What will you ask for?', options: (s) => tentOwed(s).map((w) => ({ value: w.id, label: w.name, detail: `${w.p < 1 ? `${Math.round(w.p * 100)}%: ` : ''}${upper(w.gives)}`, disabled: w.why })) },
  run: (s, id) => { const x = SPENDS.find((q) => q.id === id) ?? SPENDS[1]; return x.run(s, x.p ? fx.roll(s, x.p(s)) : true).replace(/([^.!?"])$/, '$1.'); },
});

// ————————————————— What he can do —————————————————
const dutyOdds = (s: GameState, d: Duty): number => fx.checkChance(s, d.k, 3 + grown(s) - (d.charge && d.charge === chargeOf(s) ? NAME_IS.perCharge : 0));
const askOdds = (s: GameState): number => (s.flags.tab_offer ? 1 : clamp(0.3 + (armyName(s) - NAME_IS.ask) * 0.0175, 0.3, 0.95));
const lineOf = (s: GameState, key: string, list: readonly string[]): string => { const n = s.flags[key] ?? 0; s.flags[key] = n + 1; return list[n % list.length]; };
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const inTent = (s: GameState): boolean => !!s.player.aide;
const fit = (s: GameState, d: Duty): boolean => me(s) >= (d.from ?? 0) && (!d.read || reads(s));
/** The least age at which a general will have him. */
export const tentFrom = (s: GameState): number => (orphan(s) ? TENT_AGE.orphan : TENT_AGE.any);

const join = ACTIONS.find((a) => a.id === 'contubernium')!;
Object.assign(join, {
  descNow: (s: GameState) => `${isWard(s) ? 'There is nobody at home to say that you are too young. Go out to a province, and hold a general\'s horse.' : 'Contubernium: go out to a province, and live in a commander\'s tent as his aide.'} Do well, and the army comes to know your name, and there is a post in it sooner than any vote would give you one.${armyName(s) ? ` The army remembers you already: ${armyName(s)} of 100.` : ''}`,
  visible: (s: GameState) => !s.player.aide && !player(s).exiled && me(s) >= tentFrom(s) && me(s) <= TENT_AGE.last && player(s).gender === 'm' && (!isWard(s) || orphanBoy(s)) && !player(s).senator && !s.player.soldier && !s.player.staffPost && !s.player.command,
  blocked: (s: GameState) => bars(s) ?? (generals(s).length ? null : 'Nobody is choosing his young men just now. They go out in January.'),
  arg: {
    kind: 'person', label: 'Whose tent will you ask for a place in?',
    options: (s: GameState) => generals(s).map(([prov, g]) => ({ value: g.id, label: `${shortName(g)} — ${provName(s, prov)}`, detail: `${atWar(s, prov) ? `at war with ${s.world.wars.find((w) => w.province === prov)!.name}` : 'at peace'} · his opinion ${Math.round(g.opinion)} · ${pct(tentChance(s, g))} he says yes${crossingHint(s, prov, 'the crossing').replace(/^; /, ' · ')}` })),
  },
  odds: (s: GameState, id?: string) => (id && s.people[id] ? tentChance(s, s.people[id]) : Math.max(0, ...generals(s).map(([, g]) => tentChance(s, g)))),
  run: (s: GameState, id?: string) => {
    const hit = generals(s).find(([, g]) => g.id === id) ?? (id ? undefined : generals(s)[0]);
    if (!hit) return 'He has already gone.';
    if (fx.roll(s, tentChance(s, hit[1]))) return goTo(s, hit[1], hit[0]);
    addOpinion(hit[1], -2);
    return `${shortName(hit[1])} looks you up and down. "I have eleven of them already," says he, "and I do not know what any of them is for." His opinion −2.`;
  },
});
ACTIONS.push(
  {
    id: 'tent_serve', name: 'Do Something for Him', category: 'camp',
    desc: 'The general has something for you to do, once a month. Do it well, and the army hears of it.',
    descNow: (s) => `There is something for you to do in the tent, once a month. The army has your name at ${armyName(s)} of 100: ${isWard(s) && armyName(s) >= NAME_IS.ask ? `at ${NAME_IS.offer}, from ${TENT_AGE.toga} years old, he will give you your toga himself; otherwise you have it at ${TOGA_AGE}. After that you may ask for a real post.` : armyName(s) < NAME_IS.charge && !s.flags.tab_did_munus ? `at ${NAME_IS.charge} you are given a charge of your own, and from ${NAME_IS.ask} you may ask for a real post.` : armyName(s) < NAME_IS.ask ? `from ${NAME_IS.ask} you may ask for a real post.` : 'you may ask for a real post, and the higher it stands the likelier he is to say yes.'}`,
    visible: inTent,
    blocked: (s) => (s.flags.tab_served === absMonth(s) ? 'You have done your work for this month.' : null),
    arg: { kind: 'route', label: 'What will you do?', options: (s) => DUTIES.filter((d) => fit(s, d)).map((d) => ({ value: d.id, label: d.name, detail: `${d.say} ${NAMES[d.k]} ${pct(dutyOdds(s, d))}: your name in the army +${d.good ?? NAME_IS.good}, his opinion +1; otherwise +${NAME_IS.bad}, stress +2${d.hurt ? `, and health −${d.hurt}` : ''}${d.id === 'exploratio' && me(s) >= 17 ? '; there may be an ambush' : ''}` })) },
    run: (s, id) => {
      const d = DUTIES.find((x) => x.id === id && fit(s, x)) ?? DUTIES[0], ok = fx.roll(s, dutyOdds(s, d)), g = hisGeneral(s);
      s.flags.tab_served = absMonth(s);
      if (ok && g) addOpinion(g, 1);
      const out = `${lineOf(s, `tab_l_${d.id}_${ok ? 'y' : 'n'}`, ok ? d.yes : d.no)} ${upper(name(s, ok ? d.good ?? NAME_IS.good : NAME_IS.bad))}; ${ok ? 'his opinion +1' : [fx.stress(s, 2), d.hurt ? fx.health(s, -d.hurt) : ''].filter(Boolean).join('; ')}.`;
      // the ambush on the road that the old staff had, once in three years at most (events.ts tribune_skirmish)
      if (d.id === 'exploratio' && me(s) >= 17 && yearsBetween((s.flags.staffSkirmish as number | undefined) ?? -9999, s.year) >= 3 && chance(s, 0.15)) {
        const war = tentWar(s), v = s.flags.staffSkirmish === undefined ? 1 : 2;
        s.flags.staffSkirmish = s.year;
        s.pending.push({ eventId: 'tribune_skirmish', ctx: { staff: 1, aide: war ? v : 0, prov: war ? s.player.aide!.province : '', war: war ? 1 : 0, say: tellIndex(s, war ? 'staffAmbush' : 'staffRobbers', (war ? STAFF_AMBUSH : STAFF_ROBBERS).map((_l, i) => i)) } });
      }
      return out;
    },
  },
  {
    id: 'tent_learn', name: 'Ask the Old Hands', category: 'camp',
    desc: 'There are men here who know something, and have nothing to do in the evening.',
    descNow: (s) => (reads(s) ? 'There are men here who know something, and have nothing to do in the evening.' : `There are men here who know something, and have nothing to do in the evening. The secretary will teach you to read: ${s.flags.tab_abc ?? 0} of ${ABC.of} lessons.`),
    visible: inTent,
    arg: { kind: 'route', label: 'Whom will you ask?', options: (s) => HANDS.map((h) => ({ value: h.id, label: h.name, detail: h.id === 'scriba' && !reads(s) ? `${h.say} Letters: lesson ${(s.flags.tab_abc ?? 0) + 1} of ${ABC.of}, and at the last of them you can read (learning +2)` : studyOdds(s, h.k) === undefined ? `${h.say} There is nothing that he could teach you.` : `${h.say} ${pct(studyOdds(s, h.k)!)}: ${NAMES[h.k]} +1` })) },
    run: (s, id) => {
      const h = HANDS.find((x) => x.id === id) ?? HANDS[0];
      if (h.id === 'scriba' && !reads(s)) {
        const n = s.flags.tab_abc = (s.flags.tab_abc ?? 0) + 1;
        if (n < ABC.of) return `${ABC.line[(n - 1) % ABC.line.length]} Letters: ${n} of ${ABC.of} lessons.`;
        (s.player.diplomas ??= []).push('letters');
        log(s, 'You have learned to read, in a tent.', 'family');
        return `${ABC.done} ${upper(fx.improve(s, 'learning', 2))}.`;
      }
      return study(s, h.k, h.line, [h.line[1]]);
    },
  },
  {
    id: 'tent_ask', name: 'Ask Him for a Real Post', category: 'camp',
    desc: 'Tell him that you would like to be something.',
    descNow: (s) => (s.flags.tab_offer ? 'He has the sheet still, at the bottom of the heap, with the space in it.' : `Tell him that you would like to be something: a military tribune, if you were born free and a citizen, or an officer of the ranks. ${armyName(s) >= NAME_IS.ask ? `If he says no, your name in the army −8, and you do not ask again for six months.` : `He will not hear of it until the army knows your name: ${armyName(s)} of ${NAME_IS.ask}.`}`),
    visible: (s) => inTent(s) && !isWard(s),
    blocked: (s) => (armyName(s) < NAME_IS.ask && !s.flags.tab_offer ? `The army must know your name first: ${armyName(s)} of ${NAME_IS.ask}.` : me(s) < TENT_AGE.post ? `He will not hear of it before you are ${TENT_AGE.post}.` : !s.flags.tab_offer && absMonth(s) - (s.flags.tab_asked ?? -99) < 6 ? 'You asked him not long ago. Let him forget it.' : null),
    odds: askOdds,
    run: (s) => {
      if (fx.roll(s, askOdds(s))) { s.flags.tab_did_locus = 1; s.pending.push({ eventId: 'tab_locus', ctx: {} }); return 'He goes on writing for some time. Then he moves a heap of things off the box.'; }
      s.flags.tab_asked = absMonth(s);
      return `"You would like to be something," says he. "So would they all. Go and see to the horse." ${upper(name(s, -8))}; ${fx.stress(s, 3)}.`;
    },
  },
  {
    id: 'tent_home', name: 'Ask Leave to Go Home', category: 'camp',
    desc: 'You can go back to Rome. The army keeps your name, if you should ever come out again.',
    descNow: () => 'You can go back to Rome. He will think a little less of you for it (opinion −4). The army keeps your name, if you should ever come out again.',
    visible: inTent,
    run: (s) => {
      const g = hisGeneral(s), at = provName(s);
      if (g?.alive) addOpinion(g, -4);
      leaveTent(s); log(s, `You come home to Rome from ${at}.`, 'info');
      return `He gives you a mule, and something to eat on the way, and he has gone back to the map before you are through the flap. You are in Rome again${g?.alive ? '; his opinion −4' : ''}.`;
    },
  },
);
