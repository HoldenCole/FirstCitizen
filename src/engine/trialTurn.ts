// The other side's surprise (R707): between the witnesses and the speech of a great trial somebody is called whom nobody
// had announced, and what he tells is something the man of the game really did (forma.ts marks, his broken promises, his
// thunder that was paid for, his purses at the elections). A man with nothing of the kind behind him gets a liar. What he
// did with the witnesses opens some of the answers and shuts others, and his answer opens or shuts words in the speech.
// Every answer's worth goes into trial.edge, so the chance shown is the chance there is. Only the window opens the scene
// (stageBeats.ts leadsOf); a bot goes from the witnesses to the speech as before.
import type { GameState, Person } from './types';
import { EVENTS, toVerdict, type EventDef, type EventOption } from './events';
import { benchWords } from './bench';
import { addBond } from './bonds';
import { deciders, trialChance } from './courts';
import { marks, saidBy } from './forma';
import { keepInMind, motherNow, steady } from './intima';
import { inRomeNow, stateEnemy } from './presence';
import { age, player, shortName, wearsPurple, yearsBetween } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** What each answer is worth, in parts of the whole. */
const LEFT = -0.05, OWN = -0.02, CROSS = 0.05, CROSS_LOST = -0.08, FRIEND = 0.02;
const LAST = 0.12, LAST_LOST = -0.06, PLAIN = 0.1, PLAIN_LOST = -0.04;

const canStand = (s: GameState, p: Person | undefined): p is Person => !!p?.alive && !p.exiled && age(s, p) >= 17 && inRomeNow(s, p) && !stateEnemy(s, p) && !wearsPurple(s, p) && p.id !== s.playerId;
const parties = (s: GameState): string[] => { const t = s.player.trial; return t ? [t.prosecutorId, t.defendantId, ...(t.voices ?? []).map((v) => v.id)] : []; };
/** Whom the other side has found, and what he has to tell. */
export function surprise(s: GameState): Ctx {
  const pc = player(s), mine = (id: string) => s.people[id]?.familyId === s.playerFamilyId || id === pc.motherId || id === pc.spouseId || pc.childrenIds.includes(id) || (!!pc.fatherId && s.people[id]?.fatherId === pc.fatherId), out = parties(s);
  const { best, worst } = marks(s), ok = (id: string) => canStand(s, s.people[id]) && !out.includes(id);
  const m = worst.find((x) => ok(x.pid) && !mine(x.pid));
  const back = best.find((x) => ok(x.pid) && x.pid !== m?.pid && x.pid !== pc.spouseId && !x.f && x.pid !== motherNow(s)?.id);
  const base: Ctx = back ? { back: back.pid } : {};
  if (m) {
    const n = m.y === undefined ? 0 : yearsBetween(m.y, s.year), said = saidBy(m).replace(/ as a young man$/, '');
    return { ...base, k: 'man', w: m.pid, d: `${n === 1 ? `Last year ${said}` : WORDS[n] ? `${WORDS[n]} years ago ${said}` : cap(said)}.` };
  }
  if (s.flags.falseOmens) return { ...base, k: 'augur' };
  if (s.player.bribeRisk >= 25) return { ...base, k: 'purse' };
  if (s.flags.promisesBroken) return { ...base, k: 'word' };
  return { ...base, k: 'liar' };
}
const WORDS = ['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
/** A great charge, and a scene that has not been played. */
export const hasTurn = (s: GameState): boolean => { const t = s.player.trial; return !!t && t.charge !== 'civil' && t.turn === undefined && t.day !== undefined; };

const isF = (s: GameState, c: Ctx): boolean => s.people[String(c.w)]?.gender === 'f';
const nameW = (s: GameState, c: Ctx): string => (c.k === 'man' && s.people[String(c.w)] ? shortName(s.people[String(c.w)]) : 'the witness');
const oppName = (s: GameState): string => { const t = s.player.trial!, p = s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId]; return p ? shortName(p) : 'the other side'; };
const OPEN: ((o: string) => string)[] = [
  (o) => `You think that the witnesses are done. Then ${o} gets up again. “One more,” he says. “He is not on the list.” A way opens in the crowd.`,
  (o) => `${cap(o)} has whispered to a slave, and the slave has run. Now he is back, and somebody is with him. “With the court’s leave,” says ${o}, “there is one thing that you have not heard.”`,
  (o) => `There is a stir at the back. ${cap(o)} does not turn his head, so he knew that it would come. Somebody is being helped up on to the platform.`,
];
function tale(s: GameState, c: Ctx): string {
  const n = cap(nameW(s, c));
  switch (c.k) {
    case 'man': return `It is ${n}. You know at once what it will be. “I have nothing to say about the charge,” ${isF(s, c) ? 'she' : 'he'} says. “I can only tell you what sort of man this is. ${c.d}” ${isF(s, c) ? 'She' : 'He'} looks at ${deciders(s)}, and not at you.`;
    case 'augur': return 'It is a small man with a clerk’s stoop, who used to hold the staff for the augur. “It thundered on the day that he needed it to,” he says. “I was there. The sky was blue. I counted the money.” Somebody laughs, and is told to be quiet.';
    case 'purse': return 'It is a man you have paid, more than once, to carry purses to the tribes. He has a new cloak on. “I never asked what they were for,” he says. “Nobody ever asked me that. I can tell you how many there were.” He does.';
    case 'word': return 'It is an old man in a farmer’s boots. “He stood in our market,” he says, “and he promised us a thing, and we voted for him. All of us, my brother with his bad leg. I only came to ask him when.” He waits, as if you might tell him now.';
    default: return 'You have never seen him before. He says that he was your doorkeeper for eleven years. He weeps. He knows terrible things about you, and tells them one after another, in order, like a boy who has learned a list.';
  }
}
/** How the first turn went, which the second remembers (events.ts nextBeat). */
const broke = (s: GameState): boolean => s.player.trial?.day === 'broke', beaten = (s: GameState): boolean => s.player.trial?.day === 'beaten';
const hard = (s: GameState, c: Ctx): number => 9 - (broke(s) ? 2 : 0) - (c.k === 'liar' ? 2 : 0);
const after = (s: GameState, d: number): string => pct(withEdge(s, d));
/** The chance with `d` more on the scales, measured and put back. */
function withEdge(s: GameState, d: number): number { const t = s.player.trial!, was = t.edge; t.edge = (was ?? 0) + d; const p = trialChance(s, 'self'); if (was === undefined) delete t.edge; else t.edge = was; return p; }
function move(s: GameState, how: NonNullable<NonNullable<GameState['player']['trial']>['turn']>, d: number, line: string): string {
  const t = s.player.trial!; t.was = trialChance(s, 'self'); t.turn = how; t.edge = (t.edge ?? 0) + d;
  return fx.join(benchWords(s, line), `(your chance ${d < 0 ? '−' : '+'}${Math.round(Math.abs(d) * 100)}%)`);
}
const backer = (s: GameState, c: Ctx): Person | undefined => { const p = s.people[String(c.back ?? '')]; return canStand(s, p) ? p : undefined; };

const EV: Record<string, EventDef> = {
  trial_turn: {
    id: 'trial_turn', image: '⚖', title: () => 'One More Witness', valid: (s) => !!s.player.trial,
    text: (s, c) => benchWords(s, `${OPEN[Math.floor(steady('turn', s.player.trial?.id ?? '', s.year) * OPEN.length)](oppName(s))}\n\n${tale(s, c)}\n\n${broke(s) ? 'The jurors have already seen one of these fall to pieces in your hands, and they look at you to see it done again.' : beaten(s) ? 'The jurors remember how the last one got the better of you.' : 'The jurors have stopped talking to each other.'} Your chance now: ${pct(trialChance(s, 'self'))}.`),
    options: [
      { label: 'Say that it is true.', labelFn: (_s, c) => (c.k === 'purse' ? 'Say that it is true, and that every man here has done it.' : 'Say that it is true, and that you did it.'),
        hint: (s) => `Your chance −2% (${after(s, OWN)}). In your speech you can come back to it`,
        hidden: (_s, c) => c.k === 'liar', blocked: (_s, c) => (c.k === 'liar' ? 'There is not a word of truth in it' : null),
        effect: (s, c) => { const p = s.people[String(c.w)]; if (p) keepInMind(s, p, 'said in court that I had told the truth', 8); if (c.k === 'purse') s.player.bribeRisk += 5; return move(s, 'own', OWN, `“Yes,” you say. “That is what I did.” The jurors sit up. They were ready for an hour of argument. ${cap(oppName(s))} looks through his notes for what he had meant to say next${c.k === 'purse' ? ' (bribery exposure +5)' : ''}`); } },
      { label: 'Take the witness apart.', labelFn: (s, c) => (c.k === 'liar' ? 'Ask him to describe the door he kept.' : `Take ${nameW(s, c)} apart, question by question.`),
        hint: (s, c) => `Oratory check ${pct(fx.checkChance(s, 'oratory', hard(s, c)))}${broke(s) ? ' (easier: they have seen you do it)' : ''}: your chance +5% (${after(s, CROSS)}); otherwise your chance −8% (${after(s, CROSS_LOST)})`,
        blocked: (s) => (beaten(s) ? 'The last witness got the better of you, and nobody would sit through it again' : null),
        effect: (s, c) => {
          const p = s.people[String(c.w)];
          if (fx.roll(s, fx.checkChance(s, 'oratory', hard(s, c)))) { if (p) keepInMind(s, p, 'made a fool of me before a whole court', -10); return move(s, 'cross', CROSS, c.k === 'liar' ? 'He says that it was green. Forty men in the crowd have stood at that door every morning, and they begin to shout. He gets down by himself' : `You ask when it was, and who else was there, and who paid for the journey today. By the sixth question the answers do not fit together. ${cap(isF(s, c) ? 'she' : 'he')} stops in the middle of one`); }
          return move(s, 'lost', CROSS_LOST, c.k === 'liar' ? 'He looks at you for a long time. “You always were hard on us, master,” he says. The jurors do not like the way you stand there after that' : `You ask one question too many, and get an answer to it. It is worse than the first story. The jurors write it down`);
        } },
      { label: 'Ask a friend to answer for you.', labelFn: (s, c) => { const b = backer(s, c); return b ? `Look along your benches to ${shortName(b)}.` : 'Ask a friend to answer for you.'; },
        hint: (s) => `He gets up and swears for you: your chance +2% (${after(s, FRIEND)}). You will owe him a service for it`,
        hidden: (s, c) => !backer(s, c), blocked: (s, c) => (!backer(s, c) ? 'Nobody on your benches can answer it' : null),
        effect: (s, c) => { const b = backer(s, c)!; addBond(s, 'gratia', b.id, 'he got up and swore for you when they sprang a witness on you'); return move(s, 'friend', FRIEND, `${shortName(b)} is on his feet before you have finished looking at him. “I will tell you what he did for me,” he says, and he tells them, and swears to it. It answers nothing that was said. It helps. You owe him for it`); } },
      { label: 'Let it stand, and say nothing yet.', hint: (s) => `Your chance −5% (${after(s, LEFT)}). You keep your answer for the speech, when nobody may answer back`,
        effect: (s) => move(s, 'left', LEFT, `You shake your head, and sit down. A murmur goes along the benches. ${cap(oppName(s))} smiles at his friends, and then he looks at you again, and stops`) },
    ],
  },
};
Object.assign(EVENTS, EV);

/** What he may say in his speech because of it. Behind the old answers, so that nobody who counts them is misled. */
const MORE: EventOption[] = [
  { label: 'Speak of the thing you owned to.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: your chance +10%, or −4%`,
    hidden: (s) => s.player.trial?.turn !== 'own', blocked: (s) => (s.player.trial?.turn !== 'own' ? 'You have owned to nothing here' : null),
    effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 8)) ? toVerdict(s, PLAIN, benchWords(s, '“You heard me say what I did,” you begin. “You did not have to drag it out of me. So believe me now, when I tell you what I did not do.” Nobody coughs until you have finished')) : toVerdict(s, PLAIN_LOST, benchWords(s, 'You come back to it, and it sounds worse the second time. The jurors had begun to forget it'))) },
  { label: 'Answer the last witness now.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: your chance +12%, or −6%`,
    hidden: (s) => s.player.trial?.turn !== 'left', blocked: (s) => (s.player.trial?.turn !== 'left' ? 'There is nothing left unanswered' : null),
    effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 8)) ? toVerdict(s, LAST, benchWords(s, 'You leave it to the very end. Then you take the story from the beginning, slowly, and put back everything that was left out of it. The other side is on its feet, and is told that its time is over')) : toVerdict(s, LAST_LOST, benchWords(s, 'They have been waiting for it since noon, and it is not enough. “Is that all?” somebody says, quite clearly, from the benches'))) },
];
EVENTS.trial_speech.options.push(...MORE);
