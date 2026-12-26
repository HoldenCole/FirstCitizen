// What an old choice brings back (review, change 5). Many talks and scenes of the city used to end in "his opinion a
// little up". Here the commonest of them close a door, make a man who acts later, or come back years after: the client
// sent away is a clerk now, the creditor who was asked for three more years sells your note, the man you made the House
// laugh at has found a poet. The choice says what may come of it, and how likely, in its hint; nothing else warns you.
//
// Whether it comes is settled when you choose, from the seed, the choice and the month: no dice are thrown, so a seeded
// game keeps its order. The scene waits in player.echoes and takes the place of a month's chance scene (engine/sui.ts).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import { headOf } from './rivalState';
import { needs, type Ctx } from './sui';
import { keepInMind, steady } from './intima';
import { addOpinion, addRelation, age, player, shortName, yearsBetween } from './util';
import { inWords } from './house';
import * as fx from './effects';

const now = (s: GameState) => s.stats.monthsPlayed;
const pct = (x: number) => `${Math.round(x * 100)}%`;
interface Row {
  /** the choice: event and option ('talk' stands for a word said in another man's house: engine/sermo.ts) */
  at: string; i: number;
  ev: string; p: number;
  /** after how many months, from and to */
  after: [number, number];
  /** what the hint says of it, after the odds */
  says: string;
  /** the man who will come, when he is somebody */
  who?: (s: GameState, c: Ctx) => string | undefined;
  /** what you did, as he will put it: "He ..." */
  did: string;
  when?: (s: GameState, c: Ctx) => boolean;
  /** it needs the choice to have turned out so: read when the choice is done, from its result */
  landed?: (out: string) => boolean;
  /** the same deed in other words, where the scene had several askings */
  told?: (c: Ctx) => string;
}
const id = (k: string) => (_s: GameState, c: Ctx) => (c[k] === undefined ? undefined : String(c[k]));
const head = (k: string) => (s: GameState, c: Ctx) => { const f = s.families[String(c[k] ?? '')]; return f && headOf(s, f)?.id; };
export const ROWS: Row[] = [
  { at: 'talk', i: 0, ev: 'echo_against', p: 0.4, after: [8, 40], says: 'he uses it against you within a few years', did: '' },
  { at: 'salutatio', i: 2, ev: 'echo_clerk', p: 0.3, after: [18, 60], says: 'he will be somebody\'s clerk some day, when you need a paper', did: 'sent me home from his hall with nothing', when: (_s, c) => c.day === undefined },
  { at: 'tribules', i: 2, ev: 'echo_clerk', p: 0.3, after: [18, 60], says: 'he will be somebody\'s clerk some day, when you need a paper', did: 'told me that he could not help every man in the tribe' },
  { at: 'tribules', i: 0, ev: 'echo_tribe', p: 0.4, after: [18, 48], says: 'he remembers it when you need him', did: 'gave me the money when I had nowhere to go', told: (c) => (c.key === 'suit' ? 'stood beside me in court when I had nobody' : c.key === 'feast' ? 'gave the tribe its dinner because I asked him' : 'gave me the money when I had nowhere to go') },
  { at: 'debt_due', i: 2, ev: 'echo_paper', p: 0.35, after: [8, 24], says: 'he tires of waiting, and borrows on your note from somebody who does not like you', who: id('pid'), did: 'asked me for three more years' },
  { at: 'debtor_default', i: 1, ev: 'echo_kept', p: 0.5, after: [18, 60], says: 'he stands up for you when it costs him something', who: id('id'), did: 'tore up my note when I could not pay' },
  { at: 'debtor_default', i: 2, ev: 'echo_son', p: 0.4, after: [30, 84], says: 'his son grows up knowing your name', who: id('id'), did: 'sold my father\'s goods from under him', landed: (o) => !o.includes('to the last as') },
  { at: 'officium_loan', i: 0, ev: 'echo_kept', p: 0.4, after: [18, 60], says: 'he stands up for you when it costs him something', who: id('pid'), did: 'gave it to me in a bad year, and never spoke of it', when: (_s, c) => !c.sum },
  { at: 'officium_loan', i: 3, ev: 'echo_against', p: 0.5, after: [8, 36], says: 'he tells it against you in public', who: id('pid'), did: 'refused me in a bad year, when he owed me better' },
  { at: 'trial_day', i: 1, ev: 'echo_witness', p: 0.25, after: [18, 60], says: 'a witness you broke does not get up again, and somebody of his comes to see you', did: 'made my brother look a liar before the whole court' },
  { at: 'trial_witness', i: 1, ev: 'echo_witness', p: 0.3, after: [12, 48], says: 'somebody of his comes to see you about it', did: 'sent eleven men to my brother\'s door' },
  { at: 'witness_theirs', i: 2, ev: 'echo_witness', p: 0.35, after: [12, 48], says: 'somebody of his comes to see you about it', did: 'sent men to my brother\'s door at night' },
  { at: 'rc_slander', i: 1, ev: 'echo_story', p: 0.35, after: [8, 24], says: 'the story grows while nobody answers it', did: '' },
  { at: 'rival_terms', i: 1, ev: 'echo_against', p: 0.4, after: [8, 30], says: 'he tells it against you in public', who: head('fam'), did: 'was offered terms in good faith, and sent my kinsman down the steps' },
  { at: 'altercatio', i: 2, ev: 'echo_verse', p: 0.35, after: [8, 30], says: 'he pays a poet to do the same to you', who: id('oid'), did: 'made the House laugh at me' },
  { at: 'rival_invective', i: 0, ev: 'echo_verse', p: 0.3, after: [8, 30], says: 'he pays a poet to go on with it', who: head('fam'), did: 'called me what he called me in the House' },
  { at: 'feud_dinner', i: 1, ev: 'echo_verse', p: 0.3, after: [8, 30], says: 'they answer it in verse', who: id('head'), did: 'wrote what he wrote about my house' },
  { at: 'convivium', i: 0, ev: 'echo_against', p: 0.25, after: [8, 30], says: 'the man you passed over tells it against you', who: head('second'), did: 'put another man above me at his own table', when: (_s, c) => Number(c.turn ?? 1) !== 2 },
  { at: 'grain_famine', i: 1, ev: 'echo_bread', p: 0.5, after: [10, 36], says: 'the people find a day to tell you what they thought of it', did: '' },
  { at: 'grain_famine', i: 2, ev: 'echo_thanks', p: 0.5, after: [14, 48], says: 'they remember it when you are in trouble', did: '' },
  { at: 'lustrum', i: 1, ev: 'echo_villa', p: 0.3, after: [10, 36], says: 'though you pass, somebody goes through the lists again later', did: '', when: (s) => player(s).senator, landed: (o) => o.includes('modest, and believed') && !o.includes('writes a mark') },
  { at: 'elder_pupil', i: 1, ev: 'echo_pupil', p: 0.4, after: [36, 90], says: 'he learns from somebody else, and you meet him again', who: id('pid'), did: 'was too tired to teach me' },
  { at: 'protege_asks', i: 1, ev: 'echo_pupil', p: 0.4, after: [36, 90], says: 'he learns from somebody else, and you meet him again', who: id('pid'), did: 'had no room for me in his following' },
  { at: 'balneae_veteranus', i: 2, ev: 'echo_soldier', p: 0.35, after: [6, 24], says: 'the men of his legion hear who passed him by', did: '' },
];
/** Once in a life each, or twice where another man comes. */
const LIMIT: Record<string, number> = { echo_against: 3, echo_verse: 2, echo_kept: 2 };
const open = (s: GameState, r: Row, c: Ctx): boolean => (s.flags[r.ev] ?? 0) < (LIMIT[r.ev] ?? 1) && !(s.player.echoes ?? []).some((e) => e.ev === r.ev) && (r.when?.(s, c) ?? true) && (!r.who || !!s.people[r.who(s, c) ?? '']?.alive);
const rowOf = (at: string, i: number) => ROWS.find((r) => r.at === at && r.i === i);
const line = (r: Row) => `${pct(r.p)}: ${r.says}`;

/** The man of the first scene, by his name there: a tribesman, a caller at the morning hall. */
const nameIn = (s: GameState, c: Ctx): string | undefined => (c.key !== undefined && c.who ? String(c.who) : c.ask !== undefined && c.name ? String(c.name) : c.acq ? (s.player.acquaintances ?? []).find((a) => a.id === c.acq)?.name : undefined);

function bring(s: GameState, r: Row, c: Ctx, pid?: string, did = r.did): void {
  if (!open(s, r, c)) return;
  if (steady(s.seed, r.at, r.i, now(s), pid ?? '') >= r.p) return;
  s.flags[r.ev] = (s.flags[r.ev] ?? 0) + 1;
  const [a, b] = r.after;
  (s.player.echoes ??= []).push({ ev: r.ev, at: now(s) + a + Math.floor(steady(s.seed, r.ev, now(s), 'when') * (b - a)), ctx: { ...(pid ? { pid } : {}), ...(nameIn(s, c) ? { n: nameIn(s, c)! } : {}), did, y: s.year, k: Math.floor(steady(s.seed, now(s), r.ev) * 1000) } });
}
/** For the talks (engine/sermo.ts): the odds the hint shows, and the deed when it is done. */
export const againstOdds = (s: GameState, at: string): string => { const r = rowOf(at, 0)!; return open(s, r, {}) ? `. ${line(r)}` : ''; };
export const comeAfter = (s: GameState, at: string, pid: string, did: string): void => { const r = rowOf(at, 0); if (r) bring(s, r, {}, pid, did); };

/** The wrapper keeps the source of what it wraps, for the tests that read an option's source. */
const keep = <F extends (...a: never[]) => unknown>(f: F, from: unknown): F => { const src = String(from); f.toString = () => src; return f; };
let laid = false;
/** Lay the consequences over the scenes, once all of them are registered (engine/game.ts), before the tempers. */
export function layEchoes(): void {
  if (laid) return;
  laid = true;
  for (const r of ROWS) {
    if (r.at === 'talk') continue;
    const o: EventOption | undefined = EVENTS[r.at]?.options[r.i];
    if (!o?.hint) throw new Error(`echo: no option ${r.i} in ${r.at}`);
    const { hint, effect } = o;
    o.hint = keep((s, c) => (open(s, r, c) ? `${hint(s, c).replace(/\.$/, '')}. ${line(r)}` : hint(s, c)), hint);
    o.effect = keep((s, c) => { const pid = r.who?.(s, c); const can = open(s, r, c); const out = effect(s, c); if (can && (r.landed?.(out) ?? true)) bring(s, r, c, pid, r.told?.(c)); return out; }, effect);
  }
}

// ——— the scenes ———
const P = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];
const he = (s: GameState, c: Ctx): string => { const p = P(s, c); return p ? shortName(p) : 'the man'; };
const when = (s: GameState, c: Ctx): string => { const n = yearsBetween(Number(c.y ?? s.year), s.year); return n <= 0 ? 'this year' : n === 1 ? 'last year' : `${inWords(n)} years ago`; };
const alive = (s: GameState, c: Ctx): boolean => { const p = P(s, c); return !!p?.alive && !p.exiled; };
const did = (c: Ctx, x: string) => String(c.did || x);
const NAMES = ['Titus Sextius', 'Gaius Numisius', 'Publius Ofonius', 'Lucius Trebius', 'Marcus Seius', 'Aulus Caesius'];
const nm = (c: Ctx): string => c.n ? String(c.n) : NAMES[Number(c.k ?? 0) % NAMES.length];
const house = (s: GameState, c: Ctx, v: number): string => { const p = P(s, c); if (!p) return ''; addRelation(s, p.familyId, v); return `his house ${v < 0 ? '−' : '+'}${Math.abs(v)}`; };
const op = (s: GameState, c: Ctx, text: string, v: number): string => { const p = P(s, c); if (!p) return ''; keepInMind(s, p, text, v); return `his opinion ${v < 0 ? '−' : '+'}${Math.abs(v)}`; };

const EV: Record<string, EventDef> = {
  echo_clerk: {
    id: 'echo_clerk', image: '📜', title: () => 'The Man at the Desk',
    text: (s, c) => `You need a copy of a deed, and it is wanted by noon, and the clerk at the record office is in no hurry at all. He finds his lamp. He finds a pen, and does not like it. Then he looks up, and says his name, which is ${nm(c)}, and that he came to you once.\n\n"He ${did(c, 'sent me home from his hall with nothing')}," he says, to the clerk at the next desk, as if you were a deed yourself. "It was ${when(s, c)}. It was raining." He has your paper under his elbow. He would like you to see that it is there.`,
    options: [
      { label: 'Say that you remember it, and that it was badly done.', hint: () => 'Dignitas −1; you have the paper by noon; popularity +1', effect: (s) => fx.join('He had prepared for everything but that. He stamps it, and blows on the wax for you', fx.dignitas(s, -1), fx.popularity(s, 1)) },
      { label: 'Put a coin on the desk.', ...needs(100), hint: () => '−100 denarii; you have the paper by noon', effect: (s) => fx.join('He looks at it for some time before he puts his hand over it. "It would have cost you no more than that then," he says', fx.money(s, -100)) },
      { label: 'Tell him whose friend you are, and wait.', hint: () => 'Stress +4; influence −3: it is noon, and then it is evening', effect: (s) => fx.join('He quite sees that. There is a form for it', fx.stress(s, 4), fx.influence(s, -3)) },
    ],
  },
  echo_tribe: {
    id: 'echo_tribe', image: '🤝', title: () => 'A Man of Your Tribe Again',
    text: (s, c) => `A man has been waiting for you outside your house since before it was light, and he does not want anything, which takes your porter some time to understand. It is ${nm(c)}. "He ${did(c, 'gave me the money when I had nowhere to go')}," he tells the porter. "It was ${when(s, c)}."\n\nHe has a carter's business now, with four mules. A carter hears things. There is a man going about the wine-shops, he says, asking who has a grievance against you, and buying drinks for whoever thinks of one. He knows where the man lodges. He has brought two of his brothers.`,
    options: [
      { label: 'Ask them to go and talk to the man.', hint: () => 'Influence +3; popularity −1', effect: (s) => fx.join('They talk to him about mules, all three of them, for one whole evening. He leaves by the Capuan road', fx.influence(s, 3), fx.popularity(s, -1)) },
      { label: 'Thank them, and give them breakfast in the hall with everyone else.', hint: () => 'Clients +2, popularity +2', effect: (s) => fx.join('He sits up very straight, and eats like a man in a temple. After that you see him at elections, with a great many cousins', fx.clients(s, 2), fx.popularity(s, 2)) },
    ],
  },
  echo_paper: {
    id: 'echo_paper', image: '💰', title: () => 'Your Note Is in Other Hands', valid: (s, c) => alive(s, c) && (s.player.debts ?? []).some((d) => d.personId === c.pid),
    text: (s, c) => `${he(s, c)} needed money before the three years were up. He has borrowed on what you owe him, and handed over the tablets, to a man of business who acts for people who would like to see you embarrassed, and the man of business has come to introduce himself. He is all smiles. He would not dream of pressing you. He only thinks that it might be awkward if it were known in the Forum, on some morning when you were about to stand up and say something.\n\n"He ${did(c, 'asked me for three more years')}," ${he(s, c)} has told him, it appears. "I do not say that he will not pay. I say that I am tired of asking."`,
    options: [
      { label: 'Pay the man something for his silence.', ...needs(1500), hint: () => '−1,500 denarii', effect: (s) => fx.join('He writes you a receipt. It says "for advice"', fx.money(s, -1500)) },
      { label: 'Stand up in the Forum yourself, and say what you owe, and to whom.', hint: () => 'Dignitas −3; popularity +4; stress −3', effect: (s) => fx.join('There is a silence, and then someone at the back calls out what he owes, and to whom, and then they are all doing it', fx.dignitas(s, -3), fx.popularity(s, 4), fx.stress(s, -3)) },
      { label: 'Go to your creditor, and ask him why he did not come to you.', hint: () => 'His opinion −10; stress +2; influence −2 while it is talked about', effect: (s, c) => fx.join('"I did come to you," he says', op(s, c, 'came to complain of what he had done with your note', -10), fx.stress(s, 2), fx.influence(s, -2)) },
    ],
  },
  echo_kept: {
    id: 'echo_kept', image: '🏛', title: (s, c) => `${he(s, c)} Stands Up`, valid: alive,
    text: (s, c) => `It is one of those days when everybody seems to have agreed beforehand that you are to be sneered at. You are not even sure what for. There is a ring of men about you under the portico, and the wit of the party has just got into his stride, when somebody pushes through them. It is ${he(s, c)}. He is not a man for scenes. He has gone quite red.\n\n"He ${did(c, 'gave it to me in a bad year, and never spoke of it')}," he says. "${when(s, c).replace(/^./, (x) => x.toUpperCase())}. I have never told anyone. I ought to have told everyone. What did any of you ever do?" It costs him something: two of the men in the ring are men he needs.`,
    options: [
      { label: 'Take his arm, and walk out with him.', hint: () => 'Dignitas +3; his opinion +8, his house +6', effect: (s, c) => fx.join('Neither of you says anything until the fish market. Then he asks how your family is', fx.dignitas(s, 3), op(s, c, 'took his arm before them all', 8), house(s, c, 6)) },
      { label: 'Thank him, and make his peace with the two of them.', hint: () => 'Influence −2; popularity +2; his opinion +12, his house +10', blocked: (s) => (s.player.influence < 2 ? 'You need 2 influence' : null), effect: (s, c) => fx.join('It takes you a week of dinners. He never finds out that you did it, and then of course he does', fx.influence(s, -2), fx.popularity(s, 2), op(s, c, 'made his peace for him after he had spoken up for you', 12), house(s, c, 10)) },
    ],
  },
  echo_son: {
    id: 'echo_son', image: '🗡', title: () => 'He Knew Your Name', valid: (s, c) => !!P(s, c),
    text: (s, c) => `A young man has been following you since the temple steps. He is not good at it. When you turn round he does not run. He is about twenty, and his cloak has been a good one, and he is the son of ${he(s, c)}.\n\n"I wanted to see what you looked like," he says. "I had made you taller." He used to have a room with a painted wall, with birds on it. The men who came for the furniture took the shutters too, and it rained in on the birds. "It was ${when(s, c)}," he says. "You sold them from under us, with my father sitting there. I have thought every day about what I would say to you, and I find that it is only that."`,
    options: [
      { label: 'Tell him that it was the law, and that you are sorry about the birds.', hint: () => 'Stress +4; his house +4', effect: (s, c) => fx.join('He nods. He had expected one of them, but not both. You see him sometimes after that, across the Forum, looking', fx.stress(s, 4), house(s, c, 4)) },
      { label: 'Give him what he needs to begin again.', ...needs(2000), hint: () => '−2,000 denarii; his house +15; popularity +1', effect: (s, c) => fx.join('He looks at the tablet for a long time, and you think that he will tear it up. "I have two sisters," he says, as if it were your fault, and takes it', fx.money(s, -2000), house(s, c, 15), fx.popularity(s, 1)) },
      { label: 'Call your people, and have him moved on.', hint: () => 'His house −15; 25% he throws the stone that he had in his cloak (health −8)', effect: (s, c) => { const hit = fx.roll(s, 0.25); return fx.join(hit ? 'He has a very good arm. You wear it over your eye for a month, and tell people that it was a door' : 'He goes quietly. On the ground where he was standing there is a stone about the size of an egg', house(s, c, -15), hit ? fx.health(s, -8) : ''); } },
    ],
  },
  echo_witness: {
    id: 'echo_witness', image: '⚖', title: () => 'The Brother of a Witness',
    text: (s, c) => `There is a fuller at your door, with cracked hands. He will not give his business to the porter. He will wait. When you come down he tells you his name, and it is ${nm(c)}, and he has a brother, who was a witness once.\n\n"He ${did(c, 'made my brother look a liar before the whole court')}," he says, and he is talking about you, to you. "${when(s, c).replace(/^./, (x) => x.toUpperCase())}. ${String(c.did).startsWith('sent') ? 'So he did not come and say what he had seen, and that is on record too. He does not go out now. He sits and tells it to the wall, as he would have told it.' : 'He is not a liar. He saw what he saw. He does not go out now. He sits and tells it to the wall, to see if it comes out better.'}" He has not come to threaten you. He wants to know one thing, and it is whether you believed him, at the time.`,
    options: [
      { label: 'Go with him, and hear the brother tell it.', hint: () => 'Stress +5; popularity +3; dignitas +1', effect: (s, c) => fx.join(String(c.did).startsWith('sent') ? 'It takes him three tries. He tells you what he saw, and it is what you had always been afraid that he saw. You tell him that a court would have believed him' : 'It takes him three tries. It was a grey mule, and not a brown one, and it was that which you broke him on. You tell him that he was right about the mule', fx.stress(s, 5), fx.popularity(s, 3), fx.dignitas(s, 1)) },
      { label: 'Say that it was a trial, and that this is what a trial is.', hint: () => 'Stress +2; popularity −3', effect: (s) => fx.join('"Yes," says the fuller. "He said that you would say that." He tells it all over the quarter, and tells it very fairly', fx.stress(s, 2), fx.popularity(s, -3)) },
      { label: 'Give him something for the brother.', ...needs(300), hint: () => '−300 denarii; popularity +1', effect: (s) => fx.join('He takes it, and holds it as if it were somebody else\'s hat', fx.money(s, -300), fx.popularity(s, 1)) },
    ],
  },
  echo_story: {
    id: 'echo_story', image: '🗣', title: () => 'The Story Has Been Growing',
    text: (s, c) => `You let a story go by once, ${when(s, c)}, because it was too silly to answer. It has not wasted its time. It has a name in it now, and a place, and a slave-girl who saw it. Your barber told it to you this morning, as something that had happened to another man, and got as far as the slave-girl before he saw your face in the bronze.\n\nHe has gone on shaving you. "I did think," he says after a time, "that he sounded a good deal like you."`,
    options: [
      { label: 'Tell the barber what really happened, slowly, and leave him a large coin.', ...needs(50), hint: () => '−50 denarii; popularity +2: by the evening it will be all over the city', effect: (s) => fx.join('It is a much duller story. He improves it a little, for the trade, and in a month it is the only one that anybody tells', fx.money(s, -50), fx.popularity(s, 2)) },
      { label: 'Find the man who began it, and make him say it to you in the Forum.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: dignitas +3, popularity +2; otherwise popularity −5: now everyone has heard it`, effect: (s) => fx.roll(s, fx.checkChance(s, 'oratory', 8)) ? fx.join('He gets as far as the slave-girl. You ask him her name. He says one, and forty people say another', fx.dignitas(s, 3), fx.popularity(s, 2)) : fx.join('He tells it better than he ever has', fx.popularity(s, -5)) },
      { label: 'Let it go by again.', hint: () => 'Popularity −4; dignitas −1', effect: (s) => fx.join('It is in a farce by the autumn. They have got your walk', fx.popularity(s, -4), fx.dignitas(s, -1)) },
    ],
  },
  echo_against: {
    id: 'echo_against', image: '🗣', title: (s, c) => `${he(s, c)} Has Kept It`, valid: alive,
    text: (s, c) => `You had a small thing to ask of the city this month, the sort of thing that is nodded through: a guarantee for a friend, a place on a list. ${Number(c.k) % 2 ? `It is being nodded through when ${he(s, c)} gets to his feet. He is in no hurry.` : `You have six men with you who will speak for it. Then ${he(s, c)} strolls over, and joins them, as if by chance.`} "I should only like to be sure that we all know who is asking," he says. "He ${did(c, 'laughed at me in my own house')}. It was ${when(s, c)}. I dare say that he has forgotten it."\n\nYou had. It comes back to you while he is speaking, down to what was on the table. The others are looking at their shoes. They are not against you. They only do not want to be the first.`,
    options: [
      { label: 'Say: "I had forgotten. You should have told me sooner that it hurt."', hint: () => 'The thing you asked for is lost (influence −4); his opinion +10; dignitas +1', effect: (s, c) => fx.join('It does not get you your place on the list. But he sits down rather suddenly, and at the end he waits for you by the door', fx.influence(s, -4), op(s, c, 'owned that you had hurt him, before other men', 10), fx.dignitas(s, 1)) },
      { label: 'Answer him in front of them.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: you have what you asked for (influence +4); otherwise it is lost, and more (influence −6, dignitas −2). His house −8 either way`, effect: (s, c) => { const ok = fx.roll(s, fx.checkChance(s, 'oratory', 8)); return fx.join(ok ? 'You say that a man who can carry a thing like that for so long must have very little else to carry. They laugh, and nod, and it goes through. He laughs too. You had better remember that he did' : 'You are witty about it. It is what he said that you were', ok ? fx.influence(s, 4) : fx.join(fx.influence(s, -6), fx.dignitas(s, -2)), house(s, c, -8)); } },
      { label: 'Withdraw it, and ask again in the spring.', hint: () => 'Influence −3; stress +3', effect: (s) => fx.join('In the spring there is somebody else\'s name on the list', fx.influence(s, -3), fx.stress(s, 3)) },
    ],
  },
  echo_verse: {
    id: 'echo_verse', image: '🖋', title: () => 'Nine Lines About You', valid: alive,
    text: (s, c) => `They were on the wall by the baths this morning, and by noon they were on six other walls. They are nine lines long, and they scan. They are about a man who talks so much that his own echo has asked for a change of valley. He is not named, but he has your nose.\n\nPoets who scan are not cheap, and it takes no great wit to see who has paid this one. "He ${did(c, 'made the House laugh at me')}," ${he(s, c)} has been saying to anyone who asks him whether he has read them. "It was ${when(s, c)}. I did not know that he was so fond of a joke."`,
    options: [
      { label: 'Learn them by heart, and recite them at the baths yourself.', hint: () => 'Dignitas −1; popularity +5; stress −3', effect: (s) => fx.join('You do the echo in a different voice. After that nobody else can tell it half so well, and they stop', fx.dignitas(s, -1), fx.popularity(s, 5), fx.stress(s, -3)) },
      { label: 'Find the poet, and pay him more.', ...needs(1200), hint: () => '−1,200 denarii; his patron\'s house −8; popularity +2', effect: (s, c) => fx.join('He is charming, and quite without shame, and wants to know if you would like it in elegiacs. The next nine lines are about a man who had to hire his wit by the yard', fx.money(s, -1200), house(s, c, -8), fx.popularity(s, 2)) },
      { label: 'Have the walls whitewashed.', ...needs(200), hint: () => '−200 denarii; popularity −4; stress +2', effect: (s) => fx.join('By the morning somebody has written the lines on the whitewash, where they show up better', fx.money(s, -200), fx.popularity(s, -4), fx.stress(s, 2)) },
    ],
  },
  echo_bread: {
    id: 'echo_bread', image: '🌾', title: () => 'Crusts',
    text: (s, c) => `It is a day of games, and you come in a little late to your seat. For a moment it is quiet. Then something hits you on the shoulder. It is a crust. There is another, and then they are coming from all over the upper benches, hard as knucklebones, and very well aimed. They have been saving them up. They must have been doing it for days.\n\nNobody shouts. It would be easier if they shouted. It was ${when(s, c)} that you held back the grain until it was at the top, and you had thought that it was over, since nobody had said anything.`,
    options: [
      { label: 'Pick one up, and eat it.', hint: () => 'Dignitas −3; popularity +7; stress +2', effect: (s) => fx.join('It takes a good deal of eating. They watch you do it, down to the last of it, bench over bench, and then somebody up there begins to laugh, and you know that you will live', fx.dignitas(s, -3), fx.popularity(s, 7), fx.stress(s, 2)) },
      { label: 'Send down to the granaries, and give a loaf to every bench.', ...needs(3000), hint: () => '−3,000 denarii; popularity +10', effect: (s) => fx.join('They take it. "He can count, then," says a woman behind you, not very quietly', fx.money(s, -3000), fx.popularity(s, 10)) },
      { label: 'Get up, and go home.', hint: () => 'Popularity −6; stress +4', effect: (s) => fx.join('They stop at once. They let you go down all those steps in perfect silence, and you have never known steps to be so long', fx.popularity(s, -6), fx.stress(s, 4)) },
    ],
  },
  echo_thanks: {
    id: 'echo_thanks', image: '🌾', title: () => 'What the Bakers Say',
    text: (s, c) => `Somebody has put it about that you are ruined, and it is bad for you, true or not, because the men who have lent you money, or might, have all begun to be at home in the afternoons. This morning there was to have been a crowd of them at your door.\n\nThere is a crowd. It is bakers. There are porters behind them, and a great many women with baskets, and they have filled the street from end to end, and no creditor could get through it with a ram. ${when(s, c).replace(/^./, (x) => x.toUpperCase())} you gave away your grain when you could have had the price of a farm for it. "We heard that you were short," says a man with flour in his eyebrows. He has brought you a loaf.`,
    options: [
      { label: 'Come down, and eat it with them in the street.', hint: () => 'Popularity +4, clients +3; stress −6', effect: (s) => fx.join('By the time that the creditors come back it is evening, and they have decided that a man with a street like that is a very fair risk', fx.popularity(s, 4), fx.clients(s, 3), fx.stress(s, -6)) },
      { label: 'Ask them to go and stand in the Forum instead.', hint: () => 'Influence +5; popularity −1', effect: (s) => fx.join('They stand there until noon. They do not say anything. Three men who had been going to speak against you find that they have a cold', fx.influence(s, 5), fx.popularity(s, -1)) },
    ],
  },
  echo_villa: {
    id: 'echo_villa', image: '📋', title: () => 'A Clerk With Time on His Hands', valid: (s) => player(s).senator,
    text: (s, c) => `When you declared your fortune, ${when(s, c)}, there was a villa that slipped your mind. It has not slipped everyone's. A young clerk of the record office, who has nothing to do and is good at it, has been setting the census lists beside the lists of the road-menders, and the road-menders have a milestone that stands, they say, "at the gate of" you.\n\nHe has not told his chief. He has come to you first. He says that this is out of respect. He is looking about him at the furniture in a way that is not quite respect.`,
    options: [
      { label: 'Go to the office yourself, and have the list put right.', hint: () => 'Dignitas −3; −800 denarii in fines; stress −2', effect: (s) => fx.join('It is a very quiet morning. The clerk has to write it in himself, and presses rather hard', fx.dignitas(s, -3), fx.money(s, -800), fx.stress(s, -2)) },
      { label: 'Find him a better post, a long way off.', hint: () => 'Influence −4', blocked: (s) => (s.player.influence < 4 ? 'You need 4 influence' : null), effect: (s) => fx.join('He is very happy in Sardinia. He writes. He always mentions the climate, and the villa', fx.influence(s, -4)) },
      { label: 'Show him the door. Who will listen to a clerk?', hint: () => '40% somebody does: dignitas −8, popularity −3; otherwise nothing', effect: (s) => fx.roll(s, 0.4) ? fx.join('A great many people. It is read out with the milestone in it', fx.dignitas(s, -8), fx.popularity(s, -3)) : 'Nobody does, as it turns out. For a year you send your letters to the villa by a roundabout road' },
    ],
  },
  echo_pupil: {
    id: 'echo_pupil', image: '🎓', title: (s, c) => `What Became of ${he(s, c)}`, valid: alive,
    text: (s, c) => { const p = P(s, c)!; return `You have come to hear a case that does not concern you, because everyone says that the man for the other side is worth hearing. He is. He is ${age(s, p)}, he never raises his voice, and he takes a bad case apart as a cook takes apart a bird. It is ${he(s, c)}. You turned him away once, ${when(s, c)}.\n\nHe sees you, afterwards, and comes across. He is perfectly pleasant. "He ${did(c, 'was too tired to teach me')}," he tells the men who are with him, "and so I went to somebody who was not. I have often thought that I ought to thank him." It is hard to say whether he means it. He has learned that, too.`; },
    options: [
      { label: 'Tell him that you were a fool, and where his second argument might have been stronger.', hint: () => 'His opinion +18; dignitas −1; stress −1', effect: (s, c) => fx.join('He takes out his tablets, there in the street, and writes it down. The men with him do not know where to look', op(s, c, 'said that you had been a fool to turn him away', 18), fx.dignitas(s, -1), fx.stress(s, -1)) },
      { label: 'Congratulate him, and let him go.', hint: () => 'His opinion −4', effect: (s, c) => { const p = P(s, c); if (p) addOpinion(p, -4, 'You had nothing to say to him'); return 'He goes. There are a good many young men behind him, and you find yourself counting them. His opinion −4'; } },
      { label: 'Say that you always knew what he would come to.', hint: () => 'His opinion −8, dignitas +1: the men with him will believe it', effect: (s, c) => fx.join('"Did you?" he says. "You might have mentioned it"', op(s, c, 'claimed that you had always known what he would come to', -8), fx.dignitas(s, 1)) },
    ],
  },
  echo_soldier: {
    id: 'echo_soldier', image: '🛡', title: () => 'Seven Old Soldiers',
    text: (s, c) => `There was an old soldier at the baths once, ${when(s, c)}, rubbing his back against the wall because he had nobody to scrape it for him. You went by. You remember it now because there are seven of them today, all in a row in the hot room, and as you come in they turn round together and begin to rub their backs against the wall.\n\nThey keep time. They keep their eyes to the front. It is beautifully done, and the whole of the hot room has stopped to look at it, and at you.`,
    options: [
      { label: 'Take up a scraper, and begin at the left of the line.', hint: () => 'Dignitas −2; popularity +6; clients +1', effect: (s) => fx.join('They number off. The fourth has a hole in his shoulder that you can put a finger in, and he tells you to mind the edges', fx.dignitas(s, -2), fx.popularity(s, 6), fx.clients(s, 1)) },
      { label: 'Give each of them a slave for the day, and wine.', ...needs(250), hint: () => '−250 denarii; popularity +3', effect: (s) => fx.join('"Seven slaves," says the eldest. "And there was only the one of him." But they drink the wine', fx.money(s, -250), fx.popularity(s, 3)) },
      { label: 'Go and bathe somewhere else.', hint: () => 'Popularity −4; stress +2', effect: (s) => fx.join('It is all over the city by night. Boys do it to you in the street, against the walls', fx.popularity(s, -4), fx.stress(s, 2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
