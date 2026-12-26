// Your sententia. The presiding magistrate asked the senators for their opinions in order of rank: the consuls-elect,
// then the consulars, then the praetorians, down to the pedarii at the back, who never spoke at all and voted with
// their feet when the House divided, crossing the floor to stand beside the man whose sententia they followed.
// Being asked first was an honour and a burden (Caesar was asked early on the Catilinarians, and spoke for mercy).
import type { Faction, GameState, Motion, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import { factionName } from './factionNames';
import { addOpinion, addStanding, hasHeld, player, rankOf, sgn, shortName } from './util';
import { ARGUMENTS, motionStance, seniority, speak, speechChance } from './senate';
import * as fx from './effects';

const FACTIONS: Faction[] = ['optimates', 'moderates', 'populares'];
const pct = (p: number) => `${Math.round(p * 100)}%`;
/** The first word frames the debate: a speech that lands moves every bloc this much more. */
const FRAME = 0.05;

/** Your place in the order of asking (1 = asked first). */
export function askRank(s: GameState): number {
  const pc = player(s);
  const mine = seniority(s, pc);
  return 1 + Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && p.id !== pc.id && p.gender === 'm' && seniority(s, p) > mine).length;
}

/** The argument that suits the House best for this stance (the one with the best odds). */
function bestArg(s: GameState, stance: 'for' | 'against'): keyof typeof ARGUMENTS {
  const keys = (Object.keys(ARGUMENTS) as (keyof typeof ARGUMENTS)[]).filter((k) => k !== 'invective');
  return keys.reduce((a, b) => (speechChance(s, b, stance) > speechChance(s, a, stance) ? b : a));
}

export function senateVoiceMonthly(s: GameState): void {
  const pc = player(s);
  const m = s.senate.motion;
  if (!m || m.asked || s.gameOver || !pc.senator || pc.exiled || pc.currentOffice === 'consul' /* he presides, and asks the others */ || !s.player.inRome || s.pending.length || m.proposerId === pc.id) return;
  if (s.stats.monthsPlayed - (s.flags.voiceAt ?? -99) < 8 || !chance(s, 0.12)) return;
  m.asked = 1;
  s.flags.voiceAt = s.stats.monthsPlayed;
  if (askRank(s) <= 3) {
    s.pending.push({ eventId: 'sententia_first', ctx: { mid: m.id } });
    return;
  }
  const sides = sideMen(s, m);
  if ((sides.for || sides.against) && m.day && m.day.asked !== 'free') m.day.asked = 'never'; // the scene says so
  if (sides.for || sides.against) s.pending.push({ eventId: 'pedarius_walk', ctx: { mid: m.id, forId: sides.for?.id ?? '', againstId: sides.against?.id ?? '' } });
}

/** The most senior speaker on each side of the debate. */
function sideMen(s: GameState, m: Motion): { for?: Person; against?: Person } {
  const out: { for?: Person; against?: Person } = {};
  for (const d of m.debate ?? []) {
    const p = s.people[d.speakerId];
    if (!p?.alive || out[d.stance]) continue;
    out[d.stance] = p;
  }
  return out;
}

const live = (s: GameState, c: Record<string, unknown>) => s.senate.motion?.id === c.mid;

function first(s: GameState, stance: 'for' | 'against'): string {
  const m = s.senate.motion!;
  const arg = bestArg(s, stance);
  const d0 = player(s).dignitas, i0 = s.player.influence;
  const r = speak(s, stance, arg);
  const dd = Math.round(player(s).dignitas - d0), di = Math.round(s.player.influence - i0);
  const parts = [`You speak first, and ${ARGUMENTS[arg].name.toLowerCase()}. ${r.text}`];
  if (r.quality === 'triumph' || r.quality === 'success') {
    const dir = stance === 'for' ? 1 : -1;
    for (const f of FACTIONS) m.support[f] = clamp(m.support[f] + dir * FRAME, 0.01, 0.99);
    parts.push(`the men asked after you answer your words rather than the motion (every bloc ${dir > 0 ? '+' : '−'}${FRAME * 100} points ${stance})`, dd ? `dignitas ${sgn(dd)}` : '', di ? `influence ${sgn(di)}` : '');
  } else {
    player(s).dignitas = Math.max(0, player(s).dignitas - 2);
    parts.push('a poor first word is remembered as the frame of the day', `dignitas −${Math.round(d0 - player(s).dignitas)}`);
  }
  return fx.join(...parts);
}

const EV: Record<string, EventDef> = {
  sententia_first: {
    id: 'sententia_first',
    image: '🏛',
    title: () => 'Rogatus Sententiam',
    text: (s) => {
      const m = s.senate.motion;
      return `"${shortName(player(s))}, dic, quid censes?" The consul turns to you before any other man on the benches. ${m ? `The motion is "${m.title}".` : ''} Whatever you say first, the men asked after you must answer. The princeps senatus watches you with his hands folded.`;
    },
    valid: (s, c) => live(s, c),
    options: [
      {
        label: 'Speak for the motion, and set the frame',
        hint: (s) => `Your best argument: ${pct(speechChance(s, bestArg(s, 'for'), 'for'))} to land. If it lands, every bloc a further +${FRAME * 100} points, dignitas +3 and influence +2 (twice as much for a triumph); if not, dignitas −2 (−4 if you stumble outright). Counts as your speech`,
        effect: (s) => first(s, 'for'),
      },
      {
        label: 'Speak against it, and set the frame',
        hint: (s) => `Your best argument: ${pct(speechChance(s, bestArg(s, 'against'), 'against'))} to land. If it lands, every bloc a further −${FRAME * 100} points, dignitas +3 and influence +2 (twice as much for a triumph); if not, dignitas −2 (−4 if you stumble outright). Counts as your speech`,
        effect: (s) => first(s, 'against'),
      },
      {
        label: 'Say you agree with the princeps senatus',
        hint: () => 'His opinion +10; dignitas −1, for a man asked first who says nothing of his own',
        blocked: (s) => {
          const ps = s.senate.princepsSenatus ? s.people[s.senate.princepsSenatus] : undefined;
          return !ps?.alive || ps.id === s.playerId ? 'There is no princeps senatus to defer to' : null;
        },
        hidden: (s) => { const ps = s.senate.princepsSenatus ? s.people[s.senate.princepsSenatus] : undefined; return !ps?.alive || ps.id === s.playerId; },
        effect: (s) => {
          const ps = s.people[s.senate.princepsSenatus!];
          addOpinion(ps, 10, 'You followed his sententia when you were asked first');
          return fx.join(`"I agree with ${shortName(ps)}." A murmur on the benches; the old man inclines his head`, `${shortName(ps)}'s opinion +10`, fx.dignitas(s, -1));
        },
      },
    ],
  },
  pedarius_walk: {
    id: 'pedarius_walk',
    image: '🏛',
    title: () => 'The House Divides',
    text: (s, c) => {
      const a = s.people[String(c.forId)];
      const b = s.people[String(c.againstId)];
      const sides = [a ? `${shortName(a)}, who spoke for the motion, stands by the statue of Victory` : '', b ? `${shortName(b)}, who spoke against, by the door` : ''].filter(Boolean).join('; ');
      return `"Qui hoc censetis, illuc transite; qui alia omnia, in hanc partem." ${rankOf(s, player(s)) >= 3 || hasHeld(player(s), 'praetor') ? 'You were not asked for your opinion today: the consul had what he wanted from the first few, and has put it to the vote before it came down to you.' : 'You were not asked for your opinion: men of your rank seldom are.'} Now the senators rise and cross the floor. ${sides}. Where you stand will be seen.`;
    },
    valid: (s, c) => live(s, c) && player(s).currentOffice !== 'consul',
    options: [
      {
        labelFn: (s, c) => { const p = s.people[String(c.forId)]; return `Cross to ${p ? shortName(p) : 'nobody'}`; },
        label: 'Cross to the man who spoke for it',
        hint: () => 'His opinion +10; his bloc’s standing +2; the silent men near you follow (his bloc +2 points for)',
        blocked: (s, c) => (s.people[String(c.forId)]?.alive ? null : 'No one spoke for it'),
        hidden: (s, c) => !s.people[String(c.forId)]?.alive,
        effect: (s, c) => walk(s, s.people[String(c.forId)], 'for'),
      },
      {
        labelFn: (s, c) => { const p = s.people[String(c.againstId)]; return `Cross to ${p ? shortName(p) : 'nobody'}`; },
        label: 'Cross to the man who spoke against it',
        hint: () => 'His opinion +10; his bloc’s standing +2; the silent men near you follow (his bloc +2 points against)',
        blocked: (s, c) => (s.people[String(c.againstId)]?.alive ? null : 'No one spoke against it'),
        hidden: (s, c) => !s.people[String(c.againstId)]?.alive,
        effect: (s, c) => walk(s, s.people[String(c.againstId)], 'against'),
      },
      {
        label: 'Linger by the pillars until the count is taken',
        hint: () => 'No one is pleased and no one offended; stress −2',
        effect: (s) => fx.join('You stand among the pillars, studying the ceiling, until the lictors have counted', fx.stress(s, -2)),
      },
    ],
  },
};

function walk(s: GameState, p: Person, side: 'for' | 'against'): string {
  const m = s.senate.motion!;
  addOpinion(p, 10, 'You crossed the floor to stand with him');
  m.playerStance = side;
  addStanding(s, p.faction, 2);
  m.support[p.faction] = clamp(m.support[p.faction] + (side === 'for' ? 0.02 : -0.02), 0.01, 0.99);
  const st = motionStance(m);
  const other = FACTIONS.filter((f) => f !== p.faction && Math.sign(st[f]) === (side === 'for' ? -1 : 1));
  for (const f of other) addStanding(s, f, -1);
  return fx.join(`You cross the floor and stand at ${shortName(p)}'s shoulder. He notices`, `${shortName(p)}'s opinion +10`, `${factionName(s, p.faction)} standing +2`, other.length ? `${other.join(', ')} standing −1` : '');
}

Object.assign(EVENTS, EV);
