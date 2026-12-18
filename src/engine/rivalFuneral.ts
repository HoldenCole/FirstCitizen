// An enemy's funeral. When the head of a rival house dies, his son walks behind the bier wearing his father's
// mask, and inherits his father's feud unless something is done about it. You can go and speak in praise of the
// man you fought, go in silence, stay away, or make it plain you are glad: and the heir remembers which.
import type { GameState } from './types';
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
/** Lower-case a memory's first word only when it is a plain word, never a name ("Gaius Marius..." stays). */
const lowerStart = (m: string): string => (/^(The|He|His|You|Your|A|An|In|At|On|When|They|It|We|Our|After|Before|For)\b/.test(m) ? m.charAt(0).toLowerCase() + m.slice(1) : m);

const EV: Record<string, EventDef> = {
  rival_funeral: {
    id: 'rival_funeral', image: '⚱', title: (s, c) => `The Funeral of ${shortName(s.people[String(c.dead)])}`, valid: ctxOk,
    text: (s, c) => {
      const f = s.families[String(c.fam)]; const dead = s.people[String(c.dead)]; const heir = s.people[String(c.heir)];
      const mem = (s.rivals ?? []).find((r) => r.famId === f.id)?.memory.slice(-1)[0];
      const what = mem ? grievanceText(s, mem) : ''; // "your father prosecuted X" when it was in his time
      return `${shortName(dead)} is dead, and the ${gentes(f.nomen)} carry him to the Forum with the masks of his ancestors walking before him. ${/^your father\b/.test(what) ? 'Your house fought him for years' : 'You fought him for years'}${what ? `: ${lowerStart(what)}` : ''}. His son ${shortName(heir)} walks behind the bier in his father's mask, and looks for you in the crowd. What you do today, he will remember.`;
    },
    options: [
      { label: 'Mount the Rostra and praise the man you fought.', hint: (s) => `Oratory check ${pct(praiseOdds(s))}: their relation +25, the heir's opinion +20, dignitas +3; if it rings false, relation −5`,
        effect: (s, c) => {
          const heir = s.people[String(c.heir)];
          if (chance(s, praiseOdds(s))) { addRelation(s, String(c.fam), 25); addOpinion(heir, 20, 'You praised his father at the funeral'); return fx.join(`You speak of a worthy enemy, and of Rome, which needs such men. ${shortName(heir)} takes your hand afterwards`, `their relation +25`, fx.dignitas(s, 3)); }
          addRelation(s, String(c.fam), -5);
          return fx.join('The crowd hears the old quarrel under every word of praise. So does his son', 'their relation −5');
        } },
      { label: 'Stand in the crowd, bareheaded, in silence.', hint: () => 'Certain: their relation +8; the heir\'s opinion +5',
        effect: (s, c) => { addRelation(s, String(c.fam), 8); addOpinion(s.people[String(c.heir)], 5, 'You came to his father\'s funeral'); return fx.join('You stand with the others until the pyre is lit. He sees you there', 'their relation +8'); } },
      { label: 'Stay away.', hint: () => 'The heir\'s opinion −10. The feud goes on',
        effect: (s, c) => { addOpinion(s.people[String(c.heir)], -10, 'You stayed away from his father\'s funeral'); return 'You have business elsewhere that day. He notices the empty place'; } },
      { label: 'Let it be known you are glad he is dead.', hint: () => 'Popularity +2 among those who hated him; their relation −20; the heir swears vengeance (opinion −30)',
        effect: (s, c) => { const heir = s.people[String(c.heir)]; addRelation(s, String(c.fam), -20); addOpinion(heir, -30, 'You rejoiced at his father\'s death'); remember(s, String(c.fam), 'rejoiced at our father\'s death', 'insult'); return fx.join(`You give a dinner the night of the funeral. ${shortName(heir)} swears at the pyre that he will see you in the same state`, fx.popularity(s, 2), 'their relation −20'); } },
    ],
  },
};
Object.assign(EVENTS, EV);
