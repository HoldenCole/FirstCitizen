// An enemy's funeral. When the head of a rival house dies, his heir (his son, if he has one; else a brother, a
// nephew, a cousin) walks behind the bier and inherits the feud unless something is done about it. You can go and
// speak in praise of the man you fought, go in silence, stay away, or make it plain you are glad: and the heir
// remembers which.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { grievanceText, rivals, headOf, remember } from './rivalState';
import { isWard } from './childState';
import { chance } from './rng';
import { addOpinion, addRelation, gentes, player, shortName } from './util';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const praiseOdds = (s: GameState) => fx.checkChance(s, 'oratory', 8);

/** Monthly: notice when the head of a rival house has changed because he died. */
export function rivalFuneralMonthly(s: GameState): void {
  if (s.gameOver || player(s).exiled) return;
  for (const r of rivals(s)) {
    const f = s.families[r.famId];
    const head = headOf(s, f);
    const key = `rivalHead_${r.famId}`;
    const was = s.sflags[key];
    if (head) s.sflags[key] = head.id;
    if (!was || !head || was === head.id || s.people[was]?.alive) continue;
    // a boy does not answer for his father's quarrels at the pyre (the new head is noted all the same)
    if (s.player.inRome && !s.pending.length && !isWard(s)) s.pending.push({ eventId: 'rival_funeral', ctx: { fam: r.famId, dead: was, heir: head.id } });
    return;
  }
}

const ctxOk = (s: GameState, c: Record<string, unknown>) => !!s.families[String(c.fam)] && !!s.people[String(c.heir)]?.alive;
/** What the new head of the house was to the dead man, by the family tree: [heir is his …, dead was the heir's …].
 *  Empty when the tree does not say (a kinsman of a far branch): the text then speaks of the new head of the house. */
export function kinship(s: GameState, heir: Person, dead: Person): [string, string] | undefined {
  const dad = (p: Person | undefined) => (p?.fatherId ? s.people[p.fatherId] : undefined);
  const hf = dad(heir); const df = dad(dead);
  if (heir.fatherId === dead.id) return ['son', 'father'];
  if (hf && hf.fatherId === dead.id) return ['grandson', 'grandfather'];
  if (dead.fatherId === heir.id) return ['father', 'son'];
  if (hf && df && hf.id === df.id) return ['brother', 'brother'];
  if (hf && df && hf.fatherId && hf.fatherId === df.id) return ['nephew', 'uncle'];
  if (hf && df && df.fatherId && df.fatherId === hf.id) return ['uncle', 'nephew'];
  if (hf && df && hf.fatherId && hf.fatherId === df.fatherId) return ['cousin', 'cousin'];
  return undefined;
}
/** The dead man as the heir would name him ("his father", "his uncle"), or "the head of his house" for a far kinsman. */
const deadAs = (s: GameState, c: Record<string, unknown>) => {
  const k = kinship(s, s.people[String(c.heir)], s.people[String(c.dead)]);
  return k ? `his ${k[1]}` : 'the head of his house';
};
/** How the heir walks behind the bier: a son (or grandson) in the dead man's mask; any other heir as what he is. */
const mourner = (s: GameState, heir: Person, dead: Person): string => {
  const k = kinship(s, heir, dead);
  if (!k) return `${shortName(heir)}, the new head of the house, walks behind the bier`;
  if (k[0] === 'son' || k[0] === 'grandson') return `His ${k[0]} ${shortName(heir)} walks behind the bier in his ${k[1]}'s mask`;
  return `His ${k[0]} ${shortName(heir)}, the new head of the house, walks behind the bier`;
};
/** Lower-case a memory's first word only when it is a plain word, never a name ("Gaius Marius..." stays). */
const lowerStart = (m: string): string => (/^(The|He|His|You|Your|A|An|In|At|On|When|They|It|We|Our|After|Before|For)\b/.test(m) ? m.charAt(0).toLowerCase() + m.slice(1) : m);

const EV: Record<string, EventDef> = {
  rival_funeral: {
    id: 'rival_funeral', image: '⚱', title: (s, c) => `The Funeral of ${shortName(s.people[String(c.dead)])}`, valid: ctxOk,
    text: (s, c) => {
      const f = s.families[String(c.fam)]; const dead = s.people[String(c.dead)]; const heir = s.people[String(c.heir)];
      const mem = (s.rivals ?? []).find((r) => r.famId === f.id)?.memory.slice(-1)[0];
      const what = mem ? grievanceText(s, mem) : ''; // "your father prosecuted X" when it was in his time
      return `${shortName(dead)} is dead, and the ${gentes(f.nomen)} carry him to the Forum with the masks of his ancestors walking before him. ${/^your father\b/.test(what) ? 'Your house fought him for years' : 'You fought him for years'}${what ? `: ${lowerStart(what)}` : ''}. ${mourner(s, heir, dead)}, and looks for you in the crowd. What you do today, he will remember.`;
    },
    options: [
      { label: 'Mount the Rostra and praise the man you fought.', hint: (s) => `Oratory check ${pct(praiseOdds(s))}: their relation +25, the heir's opinion +20, dignitas +3; if it rings false, relation −5`,
        effect: (s, c) => {
          const heir = s.people[String(c.heir)];
          if (chance(s, praiseOdds(s))) { addRelation(s, String(c.fam), 25); addOpinion(heir, 20, `You praised ${deadAs(s, c)} at the funeral`); return fx.join(`You speak of a worthy enemy, and of Rome, which needs such men. ${shortName(heir)} takes your hand afterwards`, `their relation +25`, fx.dignitas(s, 3)); }
          addRelation(s, String(c.fam), -5);
          return fx.join(`The crowd hears the old quarrel under every word of praise. So does ${shortName(s.people[String(c.heir)])}`, 'their relation −5');
        } },
      { label: 'Stand in the crowd, bareheaded, in silence.', hint: () => 'Certain: their relation +8; the heir\'s opinion +5',
        effect: (s, c) => { addRelation(s, String(c.fam), 8); addOpinion(s.people[String(c.heir)], 5, `You came to the funeral of ${deadAs(s, c)}`); return fx.join('You stand with the others until the pyre is lit. He sees you there', 'their relation +8'); } },
      { label: 'Stay away.', hint: () => 'The heir\'s opinion −10. The feud goes on',
        effect: (s, c) => { addOpinion(s.people[String(c.heir)], -10, `You stayed away from the funeral of ${deadAs(s, c)}`); return 'You have business elsewhere that day. He notices the empty place'; } },
      { label: 'Let it be known you are glad he is dead.', hint: () => 'Popularity +2 among those who hated him; their relation −20; the heir swears vengeance (opinion −30)',
        effect: (s, c) => { const heir = s.people[String(c.heir)]; addRelation(s, String(c.fam), -20); const was = deadAs(s, c); addOpinion(heir, -30, `You rejoiced at the death of ${was}`); remember(s, String(c.fam), was === 'the head of his house' ? 'rejoiced at the death of the head of our house' : `rejoiced at the death of our ${was.slice(4)}`, 'insult'); return fx.join(`You give a dinner the night of the funeral. ${shortName(heir)} swears at the pyre that he will see you in the same state`, fx.popularity(s, 2), 'their relation −20'); } },
    ],
  },
};
Object.assign(EVENTS, EV);
