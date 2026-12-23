// Quoted (R560). A man's public stands were on his record and in a historian's questions, and nobody else in Rome ever
// brought them up. Now they are quoted: by a boy who has it by heart, by a man who tells it wrong at dinner, by the other
// side in the House, by somebody it cost something. Each stand (GameState.arcs, engine/arcs.ts) is brought up once, a year
// or more after it was taken, and the man may stand by it, laugh, or take it back; what he says then is remembered too.
import type { Faction, GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { inTheCity } from './arcs';
import { absMonth } from './courts';
import { addOpinion, age, fullName, player, sgn, shortName, yearsBetween } from './util';
import { factionName } from './factionNames';
import { chance, pick } from './rng';
import { headSince } from './historicus';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const lower = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
/** The crises whose two sides were the parties of the Republic; the rest are quoted without a party to please. */
const PARTY = new Set(['gracchi', 'gracchi_echo', 'gaius', 'catiline', 'catiline_echo', 'sulla', 'cannae']);
/** What is no stand, but a thing that befell him or that he kept out of. */
const NO_STAND = /^(Was |Away |In exile|In the ranks|A boy|Went into exile|Left |Hid from|Barred|Stayed home|Kept silent|Took no part|Fled|Cut his|Surrendered|Bought|Begged|Put |Took a share|Recanted|Defended himself|Ransomed)/;

interface Stand { key: string; deed: string; year: number; side: number; party: boolean }
export function stands(s: GameState): Stand[] {
  const since = headSince(s), out: Stand[] = [];
  for (const [id, st] of Object.entries(s.arcs ?? {})) st.stances.forEach((line, i) => {
    const m = /^(.+), (?:(\d+) BC|AD (\d+))$/.exec(line);
    if (!m || NO_STAND.test(m[1])) return;
    const year = m[2] ? -Number(m[2]) : Number(m[3]);
    if (year > since) out.push({ key: `${id}.${i}`, deed: lower(m[1]), year, side: st.sides?.[i] ?? 0, party: PARTY.has(id) });
  });
  return out;
}

/** How many tellings each way has; the house (not the man) goes through them before one comes again (R570). */
const TELLINGS: Record<string, number> = { dinner: 5 };
const nextTelling = (s: GameState, way: string): number => {
  if (!TELLINGS[way]) return 0;
  const n = s.flags.quotedTold ?? 0;
  s.flags.quotedTold = n + 1;
  return n % TELLINGS[way];
};
const WAYS = ['boy', 'dinner', 'house', 'cost'] as const;
export function quotedMonthly(s: GameState): void {
  if (!inTheCity(s) || age(s, player(s)) < 18 || s.pending.length > 1 || absMonth(s) < (s.flags.quotedNext ?? -1e9)) return;
  const done = (s.sflags.quotedDone ?? '').split(' ');
  const ready = stands(s).filter((x) => !done.includes(x.key) && yearsBetween(x.year, s.year) >= 1 && yearsBetween(x.year, s.year) <= 15);
  if (!ready.length || !chance(s, 0.12)) return;
  const x = pick(s, ready);
  const n = s.flags.quotedN = (s.flags.quotedN ?? 0) + 1;
  let way: string = WAYS[(n + (s.flags.quotedOff ??= Math.abs(s.year) % 4)) % WAYS.length];
  if (way === 'house' && (!player(s).senator || !x.party || !x.side)) way = 'dinner';
  // somebody of the other side to say it, where the scene needs a name
  const other: Faction = x.side > 0 ? 'optimates' : 'populares';
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && !p.exiled && p.senator && p.id !== s.playerId && p.familyId !== s.playerFamilyId && !p.currentOffice);
  const foes = men.filter((p) => p.faction === other);
  const who = way === 'house' ? (foes.length ? pick(s, foes) : undefined) : men.length ? pick(s, men) : undefined;
  if (!who) return;
  s.sflags.quotedDone = [...done.filter(Boolean), x.key].join(' ');
  s.flags.quotedNext = absMonth(s) + 14;
  s.pending.push({ eventId: 'quoted', ctx: { way, deed: x.deed, y: x.year, side: x.party ? x.side : 0, w: who.id, t: nextTelling(s, way) } });
}

const ago = (s: GameState, c: Ctx) => { const n = yearsBetween(Number(c.y), s.year); return n === 1 ? 'last year' : `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? n} years ago`; };
const mine = (c: Ctx): Faction => (Number(c.side) > 0 ? 'populares' : 'optimates');
const theirs = (c: Ctx): Faction => (Number(c.side) > 0 ? 'optimates' : 'populares');
const man = (s: GameState, c: Ctx) => s.people[String(c.w)];
const party = (s: GameState, f: Faction, n: number) => `${sgn(n)} standing with the ${factionName(s, f)}`;
const sided = (c: Ctx) => Number(c.side) !== 0;

const when = (s: GameState, c: Ctx) => (yearsBetween(Number(c.y), s.year) === 1 ? 'last year' : ago(s, c));
/** The deed as it is said to him: "how you kept your seat". (In "Gaius Gracchus, his brother's friend" and
 *  "against Opimius at his trial" it is another man's.) */
export const yours = (c: Ctx) => String(c.deed).replace(/\bhis\b(?! brother|(?<=\bat his) trial)/g, 'your');
/** One deed told wrong at a dinner, in five houses; with each, what he answers if he stands by it. */
const DINNER: { text: (s: GameState, c: Ctx) => string; stand: string; joke: string; back: string }[] = [
  { text: (s, c) => `At ${shortName(man(s, c))}'s table a man you have never met is telling the story of ${when(s, c)}, and how you ${yours(c)}. He was there, he says. In his version it was raining, you had a torch in your hand, and you said something very fine in Greek.\n\nIt was dry. You remember that you had a cold. ${shortName(man(s, c))} is looking at you over the cup to see what you will do.`,
    stand: '"No torch," you say, "and no Greek. The rest is true, and I would do it tomorrow." It is quiet for a moment. Then somebody fills your cup.',
    joke: 'You say that you would give a good deal to have been there. It gets a better laugh than the story did, and he tells it with that in it now.',
    back: 'The stranger puts his cup down. It has quite spoiled his story. Your host sees you to the door himself, which he does not do for everybody.' },
  { text: (s, c) => `Two old men at ${shortName(man(s, c))}'s dinner have fallen out about ${when(s, c)}, and how you ${yours(c)}. One of them says that you did it out of principle. The other says that you did it to please a rich uncle. They have got as far as money on it, and they are three places down the table from you.\n\nThen one of them sees who it is, and both of them hold out their hands to you, palm up, like men waiting for their change.`,
    stand: '"Principle," you say, "and I would do it again. I never had the uncle." The one who has lost pays up in small silver, slowly, coin by coin, so that everybody may see how much it is.',
    joke: 'You say that you did it for a bet, and that you have never been paid either. They laugh, and keep their money, and are friends again.',
    back: 'You tell them that there was a reason, and that it was a bad one. Neither of them has bet on that. They look at the money, and in the end it goes to the flute-girl.' },
  { text: (s, c) => `${shortName(man(s, c))} has a nephew who is writing a history, and he has been put beside you. He has the roll with him, under the cushion. He is at ${when(s, c)}, he says, and how you ${yours(c)}; he has given you a speech for it, of about a page. "You will have said something of the kind," he says.\n\nYou said nothing of the kind. You read it holding it well away from you, on account of the light. It is rather better than anything you ever did say.`,
    stand: 'You strike out the speech with your thumbnail, and leave the deed. "That I did," you tell him, "and I would do it again. I was not so long about it." He looks at the hole in his page as at a dead bird.',
    joke: 'You ask him if you may have a copy, to learn it. He says very seriously that you may, and the table is so delighted that he has to have it explained to him.',
    back: 'You tell him to put it that you came to be sorry for it. He asks how one would spell that, in a speech. He writes it small, in the margin.' },
  { text: (s, c) => `There is an actor at ${shortName(man(s, c))}'s dinner who does people. He has done the host, and an augur with something in his teeth. Now he gets up, and pulls his mantle over one shoulder as you do, and does ${when(s, c)}, and how you ${yours(c)}. He does it without a word. He has got your way of looking for somewhere to put your hands.\n\nNobody dares to laugh before you do. You had not known about the hands.`,
    stand: '"That is how it was," you say, "and I should do it no better the second time; but I should do it." He bows to you, in his own person, and somebody throws him an orange.',
    joke: 'You get up and do the actor doing you. It is a poor performance, and it is the success of the evening.',
    back: 'You tell him that he has left out the end, where the man goes home and wishes that he had not. He thinks about it. "One cannot play that," he says.' },
  { text: (s, c) => `Dinner is over at ${shortName(man(s, c))}'s, and the men have moved up to make room for the lamp. Somebody has begun on where each of them was ${when(s, c)}, the day that you ${yours(c)}. One had been buying a mule. One had been in bed. It turns out that everybody can remember exactly what he had in his hand when he was told of it.\n\nThen they have been all round the table, and it is you who are left.`,
    stand: '"I was there," you say. "I should be there again." Nobody can go on from that, and nobody tries. The man with the mule says, after a time, that she had been a very good mule.',
    joke: 'You say that you wish you had been buying the mule. Everybody wants to know, then, what he gave for her.',
    back: 'You say that you have wondered since whether you were not better in bed as well. The man who had been in bed moves up, and gives you the good cushion.' },
];
const TEXT: Record<string, (s: GameState, c: Ctx) => string> = {
  boy: (s, c) => `There is a school under the awning by the Sacred Way, and you are past it before you hear your own name. A boy of ten is on his feet, reciting, with one arm out like a speaker. The theme today is a man who ${c.deed}. He has it nearly right. He has given you a longer nose, by the way he is holding his head.\n\nThe master sees you, and goes grey. "It was ${ago(s, c)}, sir," he says. "They like the recent ones."`,
  dinner: (s, c) => DINNER[Number(c.t ?? 0) % DINNER.length].text(s, c),
  house: (s, c) => `It is a small matter, some money for a road, and you have said your four sentences. Then ${fullName(man(s, c))} gets up. "I am always glad to hear from him," he says. "I only ask the House to remember who is speaking. This is the man who ${c.deed}." It was ${ago(s, c)}. He sits down. He has not said a word about the road.\n\nSeveral hundred faces turn round to see how you take it.`,
  cost: (s, c) => `A woman stops your litter by putting her hand on the pole. She is not a beggar; her shoes are good. "You ${yours(c)}," she says. "${cap(ago(s, c))}. I had a brother who was on the other side of it." The bearers look at you. She does not seem to want anything. "I wanted to see what you looked like," she says.`,
};
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const TITLE: Record<string, string> = { boy: 'A Theme for Boys', dinner: 'As He Tells It', house: 'Who Is Speaking', cost: 'Her Hand on the Pole' };

const EV: Record<string, EventDef> = {
  quoted: {
    id: 'quoted', image: '🗣', title: (_s, c) => TITLE[String(c.way)] ?? TITLE.dinner,
    valid: (s, c) => inTheCity(s) && !!man(s, c)?.alive,
    text: (s, c) => (TEXT[String(c.way)] ?? TEXT.dinner)(s, c),
    options: [
      {
        label: 'Say that you did, and that you would do it again.',
        hint: (s, c) => (sided(c) ? `${party(s, mine(c), 4)}, ${party(s, theirs(c), -3)}; dignitas +1` : 'Dignitas +2'),
        effect: (s, c) => {
          const line = c.way === 'boy' ? 'You say it to the boy, not to the master. He looks at you with his mouth open, and then he says, "In that case you should stand up straighter."'
            : c.way === 'house' ? '"I did," you say, "and the road still needs mending." There is a laugh, and it is not his.'
              : c.way === 'cost' ? 'She nods slowly. "Good," she says. "I would have hated it if you were sorry. I would not have known what to do with that."'
                : DINNER[Number(c.t ?? 0) % DINNER.length].stand;
          return sided(c) ? fx.join(line, fx.standing(s, mine(c), 4), fx.standing(s, theirs(c), -3), fx.dignitas(s, 1)) : fx.join(line, fx.dignitas(s, 2));
        },
      },
      {
        label: 'Turn it aside with a joke.',
        hint: () => 'Popularity +2, stress −2; it settles nothing',
        effect: (s, c) => fx.join(c.way === 'boy' ? 'You ask what mark he will get. "It depends whether you are staying, sir," says the master, and thirty boys fall off their benches.'
          : c.way === 'house' ? 'You say that you are flattered: you had not known he was awake that day. Even his own side laughs, a little late.'
            : c.way === 'cost' ? 'You say that most people are disappointed. She does not laugh, but one of the bearers does, and it is over.'
              : DINNER[Number(c.t ?? 0) % DINNER.length].joke, fx.popularity(s, 2), fx.stress(s, -2)),
      },
      {
        label: 'Say that you have thought about it since, and that you were wrong.',
        hint: (s, c) => (sided(c) ? `${party(s, theirs(c), 6)}, ${party(s, mine(c), -6)}; dignitas −1; it goes round the city` : 'Dignitas −2, stress −6'),
        effect: (s, c) => {
          const line = c.way === 'boy' ? 'The boy waits for the rest of it. "That is not in the theme," he says. The master writes it down.'
            : c.way === 'house' ? 'Nobody in that house has said such a thing in living memory. He half gets up again, and finds that he has nothing to say.'
              : c.way === 'cost' ? 'She takes her hand off the pole. She stands there for some time. "He was not wrong about everything either," she says, "my brother", and goes off down the hill.'
                : DINNER[Number(c.t ?? 0) % DINNER.length].back;
          return sided(c) ? fx.join(line, fx.standing(s, theirs(c), 6), fx.standing(s, mine(c), -6), fx.dignitas(s, -1)) : fx.join(line, fx.dignitas(s, -2), fx.stress(s, -6));
        },
      },
      {
        label: 'Ask him, in front of them all, where he was that day.',
        hidden: (_s, c) => c.way !== 'house', blocked: (_s, c) => (c.way === 'house' ? null : 'Nobody here has accused you of anything.'),
        hint: (s) => `Oratory check: ${Math.round(fx.checkChance(s, 'oratory', 11) * 100)}% dignitas +4, his opinion −15; otherwise dignitas −3`,
        effect: (s, c) => {
          const ok = fx.roll(s, fx.checkChance(s, 'oratory', 11)), p = man(s, c);
          if (ok) { addOpinion(p, -15, 'You asked him in the House where he had been'); return fx.join(`He was at his villa. He says so. "For the whole of it?" you ask, very politely. For the whole of it. (${shortName(p)}'s opinion −15)`, fx.dignitas(s, 4)); }
          return fx.join('He was there, it turns out, about six feet from you, and he has a better memory for what you said than you have. He gives it to them with the gestures.', fx.dignitas(s, -3));
        },
      },
    ],
  },
};
Object.assign(EVENTS, EV);
