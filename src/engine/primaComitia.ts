// The first election of a life (R707). A man's first polling day is walked through hour by hour: the line in the morning,
// the visitor at noon, the last men in the lane. Whoever comes for him or speaks against him is somebody this life has
// met, and says why, out of the memory the house keeps (forma.ts marks, acquaintances.ts, the enemy of the house). What
// each of them brings or costs is a number in the election itself (elections.ts candidateScore), so the chance shown is
// the chance there is; and when the names have been read, the margin says whether one of them settled it.
// Only the window opens these scenes (stageBeats.ts openStages), as with the first steps of a battle: a bot answers
// polling_day as it always did.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { againstHim, forHim, GREAT_PLAIN, GREAT_SAYS, LAST, LINE_OPEN, how } from '../data/primaComitia';
import { list as acquaintances, howOf } from './acquaintances';
import { addBond } from './bonds';
import { CERTAIN, chanceAfter, liveRival } from './electionEve';
import { OFFICES } from '../data/offices';
import { projectRace, senateChooses, winChance } from './elections';
import { marks, noteStood, saidBy, stillWronged, stood, type Mark } from './forma';
import { friendsNow, keepInMind, motherNow, nameOf, steady } from './intima';
import { natureOf, type Nature } from './natura';
import { inRomeNow, stateEnemy } from './presence';
import { chance } from './rng';
import { pollYear } from './romanYear';
import { DAY_CROWD, voters, type StageNear } from './stage';
import { yearsBetween, addOpinion, addRelation, age, player, shortName, wearsPurple } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
/** What a man is to the candidate: one with a deed to tell, a small man he met, a friend, his mother, a man of the enemy
 *  house, the rival himself. */
type Tie = 'deed' | 'client' | 'friend' | 'mother' | 'house' | 'rival' | 'great';
interface Comer { id: string; tie: Tie; v: number; d: string }

/** What a story to a whole line is worth, and what a great one is. */
const SMALL = 2, BIG = 3;
const heavy = (v: number): number => (Math.abs(v) >= 20 ? BIG : SMALL);
const WALKED = 1, ANSWER = 7, STEPS_ODDS = 0.6, STEPS_WON = 3, STEPS_LOST = 1, OWNED = 1, TALE_ODDS = 0.7, TALE = 3, FARE = 3_000, FARE_CAUGHT = 0.25;
const GREAT = 3, LANE = 3, EARRINGS = 2, LAST_WON = 3, LAST_LOST = 2, HANDS = 1;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const vs = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
const unitOf = (s: GameState): string => (OFFICES[s.player.candidacy?.office ?? '']?.assembly === 'centuriate' ? 'centuries' : 'tribes');

// ——— who comes ———
const AGO = ['Earlier this year', 'Last year', 'Two years ago', 'Three years ago', 'Four years ago', 'Five years ago', 'Six years ago', 'Seven years ago', 'Eight years ago', 'Nine years ago', 'Ten years ago'];
/** The deed as it is said aloud in a field: "Two years ago he broke my seal." */
function deed(s: GameState, m: Mark): string {
  const x = saidBy(m).replace(/ as a young man$/, '');
  return m.y === undefined ? `${cap(x)}.` : `${AGO[Math.max(0, yearsBetween(m.y, s.year))] ?? 'Years ago'} ${x}.`;
}
const small = (s: GameState, id: string) => (id.startsWith('@') ? acquaintances(s).find((a) => a.id === id.slice(1)) : undefined);
const personOf = (s: GameState, id: unknown): Person | undefined => s.people[String(id ?? '')];
/** The name a scene calls him by; his mother is his mother. */
function nameIn(s: GameState, id: unknown): string {
  const x = String(id ?? ''), a = small(s, x), p = personOf(s, x);
  if (a) return a.name;
  if (!p) return 'A man you do not know';
  return p.id === player(s).motherId ? 'your mother' : p.familyId === s.playerFamilyId || p.gender === 'f' ? nameOf(p) : shortName(p);
}
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const SPITE = /turned against|sold your secrets|told the street|would not take|satire/;
/** He can stand on the Campus today and speak of the candidate. */
const canCome = (s: GameState, id: string): boolean => {
  const p = s.people[id];
  return !!p?.alive && !p.exiled && age(s, p) >= 17 && inRomeNow(s, p) && !stateEnemy(s, p) && !wearsPurple(s, p) && p.id !== s.playerId;
};
/** Those who come on the day, and those who speak against him: the heaviest deed first, and nobody on both sides. */
export function comers(s: GameState): { pro: Comer; con: Comer; third?: Comer } | undefined {
  const c = s.player.candidacy;
  if (!c) return undefined;
  const pc = player(s), field = projectRace(s, c.office).filter((r) => !r.isPlayer).map((r) => r.id), all = marks(s), { best, worst } = all, mother = motherNow(s);
  const kin = (id: string): boolean => s.people[id]?.familyId === s.playerFamilyId || id === pc.motherId || id === pc.spouseId;
  const from = (m: Mark, sign: number): Comer => ({ id: m.pid, tie: 'deed', v: sign * heavy(m.v), d: deed(s, m) });
  const cons: Comer[] = worst.filter((m) => !m.f && stillWronged(s, m, all) && canCome(s, m.pid) && !kin(m.pid) && !field.includes(m.pid)).map((m) => from(m, -1));
  const known = acquaintances(s).filter((a) => a.by === undefined || a.by === s.playerId);
  for (const a of known) if (a.kind === 'client' && SPITE.test(a.after ?? '')) cons.push({ id: `@${a.id}`, tie: 'client', v: -SMALL, d: '' });
  const foe = s.sflags.inheritedFoe, foes = foe ? Object.values(s.people).filter((p) => p.familyId === foe && p.gender === 'm' && stood(s, p.id) !== 1 && p.opinion < 10 && canCome(s, p.id) && !field.includes(p.id)).sort((a, b) => b.dignitas - a.dignitas || a.id.localeCompare(b.id)) : [];
  if (foes[0]) cons.push({ id: foes[0].id, tie: 'house', v: -SMALL, d: '' });
  const rival = liveRival(s)?.id ?? field.find((id) => s.people[id]?.alive && !id.startsWith('_'));
  if (rival && s.people[rival]) cons.push({ id: rival, tie: 'rival', v: -SMALL, d: '' });
  const con = cons[0];
  if (!con) return undefined;
  const pros: Comer[] = best.filter((m) => m.pid !== con.id && stood(s, m.pid) !== -1 && canCome(s, m.pid) && !field.includes(m.pid) && m.pid !== pc.spouseId && m.pid !== mother?.id && !s.people[m.pid].childrenIds.includes(s.playerId) && !pc.childrenIds.includes(m.pid)).map((m) => from(m, 1));
  pros.sort((a, b) => b.v - a.v);
  for (const a of known) if (a.kind === 'client' && a.owed > 0 && !SPITE.test(a.after ?? '')) pros.push({ id: `@${a.id}`, tie: 'client', v: SMALL, d: '' });
  for (const p of friendsNow(s)) if (canCome(s, p.id) && !field.includes(p.id)) pros.push({ id: p.id, tie: 'friend', v: SMALL, d: '' });
  if (mother) pros.push({ id: mother.id, tie: 'mother', v: SMALL, d: '' });
  const pro = pros.find((x) => x.id !== con.id) ?? { id: '', tie: 'client' as Tie, v: SMALL, d: '' };
  // the visitor at noon: the great man he followed, a man of the enemy house in the lane, his mother
  const taken = [pro.id, con.id], great = personOf(s, s.sflags.tiroOf === s.playerId ? s.sflags.tiroPatron : undefined);
  const third: Comer | undefined = great && canCome(s, great.id) && great.opinion >= 0 && !taken.includes(great.id) && !field.includes(great.id) ? { id: great.id, tie: 'great', v: GREAT, d: '' }
    : foes[0] && !taken.includes(foes[0].id) ? { id: foes[0].id, tie: 'house', v: LANE, d: '' }
      : mother && !taken.includes(mother.id) ? { id: mother.id, tie: 'mother', v: EARRINGS, d: '' } : undefined;
  return { pro, con, third };
}

// ——— when ———
/** The first time in his life that he stands on the Campus: no office held, no defeat. */
export function firstPoll(s: GameState): boolean {
  const c = s.player.candidacy;
  return !!c && c.year === pollYear(s) && !senateChooses(s) && s.sflags.primaOf !== s.playerId && !player(s).offices.some((o) => OFFICES[o.office]?.assembly)
    && !Object.keys(s.flags).some((k) => k.startsWith('repulsa'));
}
/** Set the hours of the day in the queue behind the dawn. Rolls nothing; asked twice, it changes nothing. */
export function openPrima(s: GameState): void {
  const at = s.pending.findIndex((p) => p.eventId === 'polling_day');
  if (at < 0 || at > 1 || (at === 1 && s.pending[0].eventId !== 'election_eve') || !firstPoll(s)) return;
  const who = comers(s);
  if (!who) return;
  s.sflags.primaOf = s.playerId;
  for (const [x, side] of [[who.pro, 1], [who.con, -1]] as const) if (s.people[x.id] && x.tie !== 'rival') noteStood(s, x.id, side);
  const { pro, con, third } = who, baskets = s.pending.some((p) => p.eventId === 'polling_baskets');
  const ctx: Ctx = { pro: pro.id, proT: pro.tie, proV: pro.v, proD: pro.d, con: con.id, conT: con.tie, conV: con.v, conD: con.d, ...(third ? { third: third.id, thirdT: third.tie } : {}), n: s.player.generation ?? 0 };
  const day = sure(s) ? ['prima_linea'] : ['prima_linea', 'prima_funis', ...(baskets ? [] : ['prima_extrema'])];
  s.pending.splice(at + 1, 0, ...day.map((eventId) => ({ eventId, ctx: { ...ctx } })));
  const all = s.pending.filter((p) => /^(election_eve|polling_day|prima_|polling_baskets)/.test(p.eventId)), of = all.length + 1;
  all.forEach((p, i) => { p.ctx = { ...p.ctx, main: p.eventId, step: i + 1, of }; });
  s.flags.primaSteps = of;
}

// ——— the votes ———
/** What somebody brought or took on the day: it goes into his score, and into the record of who did it. */
function give(s: GameState, who: string, d: number): void {
  const c = s.player.candidacy;
  if (!c || !d) return;
  s.flags.dayVotes = (s.flags.dayVotesYear === c.year ? s.flags.dayVotes ?? 0 : 0) + d;
  s.flags.dayVotesYear = c.year;
  if (!who) return;
  const did = whoDid(s); did.set(who, (did.get(who) ?? 0) + d);
  s.sflags.primaWho = [...did].map(([k, v]) => `${k}=${v}`).join('|');
}
const whoDid = (s: GameState): Map<string, number> => new Map((s.sflags.primaWho ?? '').split('|').filter(Boolean).map((x) => { const i = x.lastIndexOf('='); return [x.slice(0, i), Number(x.slice(i + 1))]; }));
/** A race already won: people still come, and what is said in the line is all that is left to decide. */
const sure = (s: GameState): boolean => now(s) >= 0.985;
const now = (s: GameState, d = 0): number => (s.player.candidacy ? winChance(s, s.player.candidacy.office, d) : 0);
/** "votes +2: your chance becomes 64%" */
const count = (s: GameState, d: number): string => `votes ${vs(d)}, ${then(s, d)}`;
const then = (s: GameState, d: number): string => (sure(s) ? 'and it is won already' : chanceAfter(now(s), now(s, d)));
const base = (c: Ctx): number => Number(c.proV) + Number(c.conV);
/** How many of the thirty-five his agents count for him. */
export function counted(s: GameState, d = 0): number {
  const c = s.player.candidacy;
  if (!c) return 0;
  const g = voters(s, c.office, now(s, d)), all = g.reduce((a, x) => a + x.n, 0);
  return Math.round((35 * g.reduce((a, x) => a + x.yours, 0)) / all);
}
/** The two crowds of the scene, for the picture: a figure for each tribe, and how many of them stood there an hour ago. */
export function primaPoll(s: GameState, id: string, c: Ctx): { mine: number; his: number; was: [number, number]; says: string; us: { id: string; role: string }[]; them: { id: string; role: string }[]; near: StageNear } | undefined {
  if (!/^prima_/.test(id) || !s.player.candidacy) return undefined;
  const first = id === 'prima_linea', mine = counted(s, first ? base(c) : 0), was = first ? counted(s) : Math.min(35, s.flags.primaWas ?? mine);
  const all = unitOf(s) === 'tribes', of = (n: number) => (all ? n : Math.round((n * 193) / 35)), need = all ? 18 : 97;
  const moved = was === mine ? '' : ` ${first ? 'Before they spoke' : 'An hour ago'} it was ${of(was)}.`;
  const did = DID(s), noon = id === 'prima_funis', up = first || (noon ? did === 'walk' : allies(s).includes(String(c.pro)));
  const beside = up && personOf(s, c.pro) ? [{ id: String(c.pro), role: 'for you' }] : [];
  const them = [...(noon && c.third ? [{ id: String(c.third), role: c.thirdT === 'great' ? 'whom you followed' : c.thirdT === 'mother' ? 'your mother' : 'in the shade' }] : []), ...(id !== 'prima_extrema' && did !== 'beat' ? [{ id: String(c.con), role: did === 'own' ? 'silent now' : 'against you' }] : [])].filter((x) => personOf(s, x.id));
  const near: StageNear = { ...(up ? { pro: isF(s, c.pro) ? 'f' as const : 'm' as const } : {}), ...(id !== 'prima_extrema' && did !== 'beat' ? { con: did === 'own' ? 'sits' as const : 'here' as const } : {}), ...(noon && c.thirdT === 'great' ? { great: true } : {}) };
  return { mine, his: 35 - mine, was: [was, 35 - was], us: beside, them, near, says: `Your agents give you ${of(mine)} of ${all ? 35 : 193} ${unitOf(s)}, and ${need} are needed.${moved}` };
}

// ——— the words ———
const natureIn = (s: GameState, id: unknown): Nature => { const p = personOf(s, id); return p ? natureOf(p) : (['warm', 'easy', 'timid', 'easy', 'hot'] as Nature[])[Math.floor(steady('prima', String(id)) * 5)]; };
const isF = (s: GameState, id: unknown): boolean => personOf(s, id)?.gender === 'f';
function proText(s: GameState, c: Ctx): string {
  const n = nameIn(s, c.pro), a = small(s, String(c.pro)), i = Math.floor(steady(String(c.pro), 'pro') * 2);
  if (c.proT === 'mother') return `Women have no vote. Your mother has sent eleven men of her household who do, washed, and with their hair cut. The oldest gives you her message with his eyes shut. “She says, stand up straight. She says that she has not slept either.”`;
  if (isF(s, c.pro)) return `A litter stands at the edge of the field with the curtains drawn. Women have no vote, but ${n} has sent over the men of her household who do. The oldest of them tells the line why, as he was told to. “My lady says this. ${c.proD} She says that you may ask anybody.”`;
  if (a) return `Somebody has kept a place for you to shake hands in. It is ${n}, ${howOf(s, a)}, in a toga that belongs to a taller man. He has brought his whole street. He makes each of them say ${how(s.year >= -139)}, and those who get it wrong say it again.`;
  if (c.proT === 'friend') return `${n} has been here since before it was light. He has walked up and down the ropes and has told people stories about the two of you as boys, and some of them are true. “I have eighteen for you,” he says, “and two more who are thinking.”`;
  if (c.proT === 'deed') return forHim(natureIn(s, c.pro), i, n, String(c.proD));
  return 'A baker you have never seen has brought the men of his street. He says that he liked your face on the wall. You thank him for all of them.';
}
function conText(s: GameState, c: Ctx): string {
  const n = nameIn(s, c.con), a = small(s, String(c.con)), i = Math.floor(steady(String(c.con), 'con') * 2), pc = player(s);
  if (a) return `Further down stands ${n}, ${howOf(s, a)}. He came to your door again after that, for something else, and you sent him away. He is telling them about the second time. He leaves out the first.`;
  if (c.conT === 'house') return `Further down stands ${n}. His house and yours were enemies before you were born, and he has not come to vote for you. “Ask him whose son he is,” he says to every man who passes. “Then ask your own father what that means.” Some of them are old enough not to need to ask.`;
  if (c.conT === 'rival') return `Behind you comes ${n}, who wants the same office. Wherever you have shaken a hand, he shakes it again. ${age(s, pc) < 30 ? '“A nice boy,” he says of you, quite kindly. “In ten years, who knows?”' : '“A good man, I am sure,” he says of you. “Had you heard of him before today? No? Nor had I.”'}`;
  return againstHim(natureIn(s, c.con), i, n, String(c.conD));
}
const DID = (s: GameState): string => s.sflags.primaDid ?? '';
/** What has come of the man who spoke against him, an hour later. */
function sinceText(s: GameState, c: Ctx): string {
  const con = nameIn(s, c.con), pro = nameIn(s, c.pro);
  switch (DID(s)) {
    case 'beat': return `You have not seen ${con} since the morning. The men who laughed at him are still telling the others what you said.`;
    case 'lost': return `${cap(con)} is still in the line, and he now has two stories to tell. The second is how you came down to answer the first.`;
    case 'own': return `${cap(con)} is sitting on the grass by the ropes. He has stopped telling people about it. A few of them have asked him why, and he has had to say that you owned to it.`;
    default: return `${isF(s, c.pro) || !c.pro ? 'The men who came for you this morning have' : `${cap(pro)} has`} not left your side. But nobody has answered ${con}, and he is still talking.`;
  }
}
function thirdText(s: GameState, c: Ctx): string {
  const n = nameIn(s, c.third);
  if (c.thirdT === 'great') return `Towards noon ${n} comes across the field with forty people behind him. You followed at his heels once, and carried his tablets. He sees the white toga first, and then who is in it, and he stops. Everybody near him has stopped talking.`;
  if (c.thirdT === 'house') return `Towards noon one of your lanes stops moving. ${cap(n)} has put eighty of his freedmen into the mouth of it, and nobody behind them can get in to vote. He is in the shade, and he lets you come to him. “I might tell them to go and eat,” he says. “If I had your word that you would never bring a man of my house to court. I would take your word.”`;
  if (c.thirdT === 'mother') return 'Towards noon a slave from home finds you in the crowd, and gives you a small bag. Your mother has sold her earrings. The men from the country have had nothing since midnight, she says, and there is a cookshop near the field that will send bread and sausage for that money.';
  return 'Towards noon the sun is straight overhead, and there is no shade between the ropes.';
}
const loud = (s: GameState): boolean => DID(s) === 'walk' || DID(s) === 'lost';
/** How many of the day's people are still on the field for him. */
const allies = (s: GameState): string[] => (s.sflags.primaWith ?? '').split('|').filter(Boolean);
const joins = (s: GameState, id: unknown): void => { if (id && !allies(s).includes(String(id))) s.sflags.primaWith = [...allies(s), String(id)].join('|'); };
/** What they did on the day is remembered as anything else is. */
function mind(s: GameState, id: unknown, text: string, v: number): void {
  const p = personOf(s, id), a = small(s, String(id));
  if (p) keepInMind(s, p, text, v);
  if (a) a.owed += Math.sign(v);
}
const mark = (s: GameState): void => { s.flags.primaWas = counted(s); };
const live = (s: GameState): boolean => !!s.player.candidacy && s.player.candidacy.year === pollYear(s) && !senateChooses(s);

const EV: Record<string, EventDef> = {
  prima_linea: {
    id: 'prima_linea', image: '🗳', title: () => 'The Line at the Rope', valid: live,
    text: (s, c) => `${LINE_OPEN[Number(c.n ?? 0) % LINE_OPEN.length](unitOf(s))}\n\n${proText(s, c)}\n\n${conText(s, c)}`,
    options: [
      { label: 'Walk to the bridge beside him.', labelFn: (s, c) => (isF(s, c.pro) || !c.pro ? 'Lead the men who came for you to the bridge yourself.' : `Walk to the bridge beside ${nameIn(s, c.pro)}.`),
        hint: (s, c) => `Votes ${vs(Number(c.proV))} and ${vs(Number(c.conV))}, and +${WALKED} because you are seen together; ${then(s, base(c) + WALKED)}. Nobody answers ${nameIn(s, c.con)}${c.pro ? `; ${isF(s, c.pro) ? 'her' : 'his'} opinion of you +6` : ''}`,
        effect: (s, c) => {
          mark(s); give(s, String(c.pro), Number(c.proV) + WALKED); give(s, String(c.con), Number(c.conV));
          s.sflags.primaDid = 'walk'; joins(s, c.pro); mind(s, c.pro, 'walked to the bridge with me on your first polling day', 6);
          return fx.join(`You go all the way together, and the whole line sees it. At the plank ${isF(s, c.pro) || !c.pro ? 'the oldest of them' : nameIn(s, c.pro)} goes up first. Behind you, somebody asks ${nameIn(s, c.con)} to say that again`, `votes ${vs(base(c) + WALKED)}`);
        } },
      { label: 'Go down the line and answer him.', labelFn: (s, c) => `Go down the line to ${nameIn(s, c.con)}, and answer him.`,
        hint: (s, c) => `Oratory check ${pct(fx.checkChance(s, 'oratory', ANSWER))}: his story costs you nothing, ${then(s, Number(c.proV))}, and his opinion of you −6; otherwise votes ${vs(-1)} more, ${then(s, base(c) - 1)}`,
        effect: (s, c) => {
          mark(s); give(s, String(c.pro), Number(c.proV));
          if (fx.roll(s, fx.checkChance(s, 'oratory', ANSWER))) { s.sflags.primaDid = 'beat'; mind(s, c.con, 'made a crowd laugh at me on the Campus', -6); return fx.join(`You let him finish. Then you ask him one question, and he answers it, and he should not have. The men nearest begin to laugh. ${cap(nameIn(s, c.con))} gets down and goes`, `votes ${vs(Number(c.proV))}`); }
          give(s, String(c.con), Number(c.conV) - 1); s.sflags.primaDid = 'lost';
          return fx.join(`You say too much. He waits until you have done, and says, “But is it true?” You begin again. Men look at their feet, and then at the other candidates`, `votes ${vs(base(c) - 1)}`);
        } },
      { label: 'Say aloud that he is right.', labelFn: (s, c) => `Say aloud that ${nameIn(s, c.con)} is right, and that you did it.`,
        hint: (s, c) => `Dignitas −2; his story costs you ${OWNED} vote less, ${then(s, base(c) + OWNED)}. His opinion of you +10`,
        hidden: (_s, c) => c.conT !== 'deed' && c.conT !== 'client', blocked: (_s, c) => (c.conT !== 'deed' && c.conT !== 'client' ? 'You have done him no wrong' : null),
        effect: (s, c) => {
          mark(s); give(s, String(c.pro), Number(c.proV)); give(s, String(c.con), Number(c.conV) + OWNED); s.sflags.primaDid = 'own'; mind(s, c.con, 'owned to it before the whole line, on the Campus', 10);
          return fx.join(`“It is true,” you say. “I did it. I would not do it now.” It is not what a candidate says, and nobody knows where to look. ${cap(nameIn(s, c.con))} opens his mouth and shuts it again`, fx.dignitas(s, -2), `votes ${vs(base(c) + OWNED)}`);
        } },
      { label: 'Have your clients walk him off the field.', labelFn: (s, c) => `Have your clients walk ${nameIn(s, c.con)} off the field.`,
        hint: (s, c) => `Popularity −3; his house will not forget it, −8. His story costs you nothing: ${then(s, Number(c.proV))}`,
        hidden: (_s, c) => c.conT !== 'house' && c.conT !== 'rival', blocked: (s, c) => (c.conT !== 'house' && c.conT !== 'rival' ? 'He has a grievance: it would only prove it' : s.player.clients < 15 ? 'You need 15 clients for it' : null),
        effect: (s, c) => {
          mark(s); give(s, String(c.pro), Number(c.proV)); s.sflags.primaDid = 'beat'; const p = personOf(s, c.con); if (p) { addRelation(s, p.familyId, -8); addOpinion(p, -10, 'You had me walked off the Campus'); }
          return fx.join(`Fifteen men ask him, very politely, whether he is feeling well, and take him by the elbows. He goes, because he must. People have seen it`, fx.popularity(s, -3), `votes ${vs(Number(c.proV))}`);
        } },
    ],
  },
  prima_funis: {
    id: 'prima_funis', image: '🗳', title: () => 'Noon', valid: live,
    text: (s, c) => `${sinceText(s, c)}\n\n${thirdText(s, c)}`,
    options: [
      { label: 'Ask him to stand at the bridge with you.', labelFn: (s, c) => (c.thirdT === 'great' ? `Ask ${nameIn(s, c.third)} to stand at the bridge with you.` : c.thirdT === 'house' ? `Give ${nameIn(s, c.third)} your word.` : 'Send for the bread, with her money.'),
        hint: (s, c) => (c.thirdT === 'great' ? `You will owe him a service, and he may call it in; ${count(s, GREAT)}` : c.thirdT === 'house' ? `You are bound to him by your word: go to law against him and you break faith; the lane is cleared, ${count(s, LANE)}` : `She has sold them already; ${count(s, EARRINGS)}`),
        hidden: (_s, c) => !c.third, blocked: (s, c) => (!c.third ? 'Nobody has come' : sure(s) && c.thirdT !== 'mother' ? CERTAIN : null),
        effect: (s, c) => {
          mark(s); const id = String(c.third), n = nameIn(s, id);
          if (c.thirdT === 'great') { give(s, id, GREAT); joins(s, id); addBond(s, 'gratia', id, 'he stood at the voting bridge with you on your first polling day'); return fx.join(GREAT_SAYS[natureIn(s, id)] ?? GREAT_PLAIN, `He stands at the plank for an hour with his hand on your shoulder, and says a word to every man who goes up. You owe him for it`, `votes ${vs(GREAT)}`); }
          if (c.thirdT === 'house') { give(s, id, LANE); addBond(s, 'fides', id, 'you gave him your word on the Campus that you would not take his house to court'); return fx.join(`You give it, and he makes you say it again before two witnesses. Then ${n} lifts one finger, and eighty men remember that they are hungry`, `votes ${vs(LANE)}`); }
          give(s, id, EARRINGS); joins(s, id); mind(s, id, 'took what I got for the earrings, and fed the voters with it', 5);
          return fx.join('The baskets come across the field on six heads. Men who have been promised aqueducts all day are given a sausage, and ask who it is from', `votes ${vs(EARRINGS)}`);
        } },
      { label: 'Let him say it from the steps, to everybody.', labelFn: (s, c) => (isF(s, c.pro) || !c.pro ? 'Let the oldest of them say it from the steps, to everybody.' : `Let ${nameIn(s, c.pro)} say it from the steps, to everybody.`),
        hint: (s) => `${pct(STEPS_ODDS)}: ${count(s, STEPS_WON)}; otherwise ${count(s, -STEPS_LOST)}`,
        blocked: (s, c) => (DID(s) !== 'walk' ? `${cap(nameIn(s, c.pro))}${isF(s, c.pro) ? '’s men have' : ' has'} voted and gone home: you did not stay with ${isF(s, c.pro) || !c.pro ? 'them' : 'him'} this morning` : null),
        effect: (s, c) => {
          mark(s); const n = isF(s, c.pro) || !c.pro ? 'The oldest of them' : cap(nameIn(s, c.pro));
          if (chance(s, STEPS_ODDS)) { give(s, String(c.pro), STEPS_WON); return fx.join(`${n} has never spoken to so many people. He says it badly, and he means every word. It goes back through the crowd from mouth to mouth, and it is better by the time that it reaches the ropes`, `votes ${vs(STEPS_WON)}`); }
          give(s, String(c.pro), -STEPS_LOST); return fx.join(`${n} gets up, sees them all, and forgets it. Then he remembers it, from the middle. Somebody at the back asks him to speak up, and somebody else asks him not to`, `votes ${vs(-STEPS_LOST)}`);
        } },
      { label: 'Ask him to tell them that you owned to it.', labelFn: (s, c) => `Ask ${nameIn(s, c.con)} to tell the line how it ended.`,
        hint: (s) => `${pct(TALE_ODDS)}: ${count(s, TALE)}; otherwise he shakes his head, and nothing changes`,
        hidden: (s) => DID(s) !== 'own', blocked: (s) => (DID(s) !== 'own' ? 'You would first have had to tell the truth about it' : null),
        effect: (s, c) => {
          mark(s);
          if (chance(s, TALE_ODDS)) { give(s, String(c.con), TALE); joins(s, c.con); return fx.join(`He thinks about it for a long time. Then he gets up, and goes back to the men he told, all of them, one after another. “He says that he did it,” he tells them. “To my face. I never heard one of them say that before”`, `votes ${vs(TALE)}`); }
          return fx.join('“No,” he says. “I have stopped. That is all you get”', 'votes unchanged');
        } },
      { label: 'Send a man with a purse to quiet him.', labelFn: (s, c) => `Send a man with a purse to quiet ${nameIn(s, c.con)}.`,
        hint: (s, c) => `${100 - Math.round(FARE_CAUGHT * 100)}%: ${count(s, -Number(c.conV))}; otherwise he holds the purse up for all to see, votes −2, bribery exposure +8. Costs ${FARE.toLocaleString('en-US')} denarii`,
        hidden: (s) => !loud(s), blocked: (s) => (!loud(s) ? 'He has nothing more to say' : sure(s) ? CERTAIN : s.player.money < FARE ? `You need ${FARE.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => {
          mark(s); const n = nameIn(s, c.con);
          if (!chance(s, FARE_CAUGHT)) { give(s, String(c.con), -Number(c.conV)); return fx.join(`Your man comes back without the purse. ${cap(n)} remembers that he is expected at home, and tells the last few that he may have mixed you up with somebody`, fx.money(s, -FARE), `votes ${vs(-Number(c.conV))}`); }
          give(s, String(c.con), -2); s.player.bribeRisk += 8; return fx.join(`${cap(n)} holds the purse up over his head and shakes it, so that they can hear. “Three thousand!” he shouts. “And my story was free”`, fx.money(s, -FARE), 'votes −2, bribery exposure +8');
        } },
      { label: 'Ask nothing of anybody, and stay where they can see you.', hint: (s) => `Dignitas +1; stress +2; ${then(s, 0)}`,
        effect: (s, c) => { mark(s); return fx.join(c.thirdT === 'great' ? `${cap(nameIn(s, c.third))} waits a moment longer than he needs to. Then he nods to you, and goes to vote. You did not ask, and he noticed` : c.thirdT === 'house' ? `“No,” you tell him. The eighty men eat their lunch where they stand. Your lane gets through in the end, half of it` : c.thirdT === 'mother' ? 'You send the bag home again, with a message that you wrote twice. Then you go back and stand in the sun' : 'You stand in the sun with the rest of them. An old man offers you half his hat', fx.dignitas(s, 1), fx.stress(s, 2)); } },
    ],
  },
  prima_extrema: {
    id: 'prima_extrema', image: '🗳', title: () => 'The Last Lane', valid: live,
    text: (s) => { const n = counted(s); return `The shadow of the platform has reached the first ropes. ${LAST[n >= 21 ? 'ahead' : n >= 15 ? 'level' : 'behind']}\n\n${withText(s)}`; },
    options: [
      { label: 'Get up on the mounting block, and speak to them.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', ANSWER))}: ${count(s, LAST_WON)}; otherwise ${count(s, -LAST_LOST)}`,
        blocked: (s) => (sure(s) ? CERTAIN : null),
        effect: (s) => {
          mark(s);
          if (fx.roll(s, fx.checkChance(s, 'oratory', ANSWER))) { give(s, '', LAST_WON); return fx.join('You had a speech, and you do not use it. You tell them that you know what time they got up. You tell them one thing that you will do, and nothing else. They look at one another, and the lane begins to move', `votes ${vs(LAST_WON)}`); }
          give(s, '', -LAST_LOST); return fx.join('It was a good speech at home. They hear the beginning of it. Then a child starts to cry, and a man near the front says, quite loudly, that his cow is waiting', `votes ${vs(-LAST_LOST)}`);
        } },
      { label: 'Go down the lane, and take every hand in it.', hint: (s) => `Stress +5; ${count(s, HANDS)}`, blocked: (s) => (sure(s) ? CERTAIN : null),
        effect: (s) => { mark(s); give(s, '', HANDS); return fx.join('There are more of them than it looked. By the end your own hand is swollen, and you have forgotten your nomenclator, and are asking them their names', fx.stress(s, 5), `votes ${vs(HANDS)}`); } },
      { label: 'Send all who stood by you today into the lane.', hint: (s) => `Influence −3; one vote for each of them who is still here, at most 3: ${count(s, Math.min(3, allies(s).length))}`,
        blocked: (s) => (!allies(s).length ? 'You asked nobody to stay, and they have gone home' : sure(s) ? CERTAIN : s.player.influence < 3 ? 'You need 3 influence' : null),
        effect: (s) => { mark(s); const l = allies(s).slice(0, 3); for (const id of l) give(s, id, 1); return fx.join(`They go in from both ends, ${l.map((id) => (isF(s, id) ? `${nameIn(s, id)}’s men` : nameIn(s, id))).join(' and ')}, and the lane has somebody to talk to at last. You see hands going up and down`, fx.influence(s, -3), `votes ${vs(l.length)}`); } },
      { label: 'Go and wait for the count beside your rival.', labelFn: (s) => { const r = rivalHere(s); return r ? `Go and wait for the count beside ${shortName(r)}.` : 'Wait for the count alone.'; },
        hint: (s) => `Dignitas +3${rivalHere(s) ? '; his opinion of you +10' : ''}; some take it that you have given up, ${count(s, -1)}`,
        effect: (s) => { mark(s); give(s, '', -1); const r = rivalHere(s); if (r) keepInMind(s, r, 'came and stood beside me while the votes were counted', 10); return fx.join(r ? `${shortName(r)} looks at you as if you had come to hit him. Then he moves over. “I hate this part,” he says. You tell him that it is your first time. “It does not get better”` : 'You go and sit on the steps of the Villa Publica, and take off one shoe', fx.dignitas(s, 3), 'votes −1'); } },
    ],
  },
};
const rivalHere = (s: GameState): Person | undefined => { const r = personOf(s, liveRival(s)?.id); return r && canCome(s, r.id) ? r : undefined; };
/** Who is still with him, by name. */
function withText(s: GameState): string {
  const l = allies(s).filter((id) => nameIn(s, id) !== 'A man you do not know').map((id) => (isF(s, id) ? `${nameIn(s, id)}’s men` : nameIn(s, id)));
  return !l.length ? 'Of those who came this morning, nobody is left. They voted, and went home to eat.' : `${cap(l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0])} ${l.length > 1 || /men$/.test(l[0]) ? 'are' : 'is'} still here, and waiting for you to say something.`;
}
Object.assign(EVENTS, EV);
DAY_CROWD.of = primaPoll;

// ——— when the names have been read ———
/** Whether one of them settled it: his votes set against the margin of the night (elections.ts lastElection). */
export function primaTold(s: GameState, won: boolean): string {
  const night = s.player.lastElection;
  if (!s.sflags.primaWho || s.sflags.primaOf !== s.playerId || !night || s.flags.dayVotesYear !== night.year) return '';
  const me = night.rows.find((r) => r.id === s.playerId), others = night.rows.filter((r) => r.id !== s.playerId), edge = others[night.seats - 1];
  if (!me || !edge) return '';
  const gap = Math.abs(me.score - edge.score), did = [...whoDid(s)].map(([id, v]) => ({ id, v })).filter((x) => personOf(s, x.id)?.alive || small(s, x.id));
  const best = did.filter((x) => x.v > 0).sort((a, b) => b.v - a.v)[0], bad = did.filter((x) => x.v < 0).sort((a, b) => a.v - b.v)[0];
  const n = (x: { id: string }) => cap(nameIn(s, x.id)), by = Math.max(1, Math.round(gap));
  if (won && best && best.v > gap) return `You were ${by} vote${by === 1 ? '' : 's'} clear of the first man left out, and ${nameIn(s, best.id)} had brought you ${best.v}. Without ${isF(s, best.id) ? 'her' : 'him'} you would have lost. You go and say so.`;
  if (won) return best ? `${n(best)} ${isF(s, best.id) ? 'has heard it before you can send word, and' : 'has lost his voice. He'} says that ${isF(s, best.id) ? 'she' : 'he'} knew it all along.` : '';
  if (bad && -bad.v > gap) return `You missed it by ${by} vote${by === 1 ? '' : 's'}. ${n(bad)} took ${-bad.v} from you this morning. Without ${isF(s, bad.id) ? 'her' : 'him'} your name would have been read out.`;
  if (best && gap < 7) return `You missed it by ${by} vote${by === 1 ? '' : 's'}. ${n(best)} ${isF(s, best.id) ? 'sends to ask' : 'waits until the others have gone, and asks'} whether you will stand again.`;
  return best ? `${n(best)} ${isF(s, best.id) ? 'sends her men home, and pays them for the day herself' : 'walks home with you, and talks about something else'}.` : '';
}
/** The last word of the night, under the names. */
for (const [id, won] of [['election_won', true], ['election_lost', false]] as const) {
  const plain = EVENTS[id].text;
  EVENTS[id].text = (s, c) => { const last = s.player.lastElection?.office === c.office ? primaTold(s, won) : ''; return last ? `${plain(s, c)}\n\n${last}` : plain(s, c); };
}
