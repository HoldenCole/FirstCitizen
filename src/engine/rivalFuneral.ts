// An enemy's funeral. When the head of a rival house dies, his heir (his son, if he has one; else a brother, a
// nephew, a cousin) walks behind the bier and inherits the feud unless something is done about it. You can go and
// speak in praise of the man you fought, go in silence, stay away, or make it plain you are glad: and the heir
// remembers which.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { grievanceText, rivals, headOf, remember } from './rivalState';
import { stateEnemy } from './presence';
import { isWard } from './childState';
import { disgraced } from './exitusState';
import { chance } from './rng';
import { addOpinion, addRelation, freshlyDead, gentes, player, shortName } from './util';
import { sharedWith } from './una';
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
    // his funeral waits for the month's other business, and is not lost to it (R542)
    if (head && was && was !== head.id && s.pending.length && s.player.inRome && !s.people[was]?.alive && freshlyDead(s, s.people[was])) return;
    if (head) s.sflags[key] = head.id;
    if (!was || !head || was === head.id || s.people[was]?.alive) continue;
    // a boy does not answer for his father's quarrels at the pyre (the new head is noted all the same)
    // a man who died proscribed, executed or in exile has no public funeral (Cicero's head was on the Rostra)
    // one man, one funeral: the man all Rome set beside you, or your sworn friend, has been buried as that already
    if (s.sflags.funeralOf === was || s.sflags.amicusDead === was) return;
    if (s.player.inRome && !s.pending.length && !isWard(s) && freshlyDead(s, s.people[was]) && !deniedFuneral(s, s.people[was])) { s.sflags.funeralOf = was; s.pending.push({ eventId: 'rival_funeral', ctx: { fam: r.famId, dead: was, heir: head.id } }); }
    return;
  }
}

/** Whether the dead man is denied a public funeral: he died in exile, or the annals tell of a proscription or an execution. */
export function deniedFuneral(s: GameState, dead: Person | undefined): boolean {
  if (!dead) return false;
  if (dead.exiled || stateEnemy(s, dead)) return true;
  const said = `${shortName(dead)} has died`;
  const told = [...s.log].reverse().find((e) => e.text.startsWith(said) && (dead.deathYear === undefined || e.year >= dead.deathYear - 1));
  return !!told && disgraced(told.text.slice(said.length));
}
const CURULE = ['aedile', 'praetor', 'consul', 'censor', 'dictator'];
const curule = (p: Person | undefined): boolean => !!p?.offices.some((o) => CURULE.includes(o.office));
/** Whether masks of ancestors walk before his bier: a patrician or noble house (prestige 25, as for your own house), or
 *  a father or forefather who held a curule office. A new man's house has none. */
export function ancestralMasks(s: GameState, dead: Person): boolean {
  const f = s.families[dead.familyId];
  if (f?.patrician || (f?.prestige ?? 0) >= 25) return true;
  let p = dead.fatherId ? s.people[dead.fatherId] : undefined;
  for (let i = 0; p && i < 6; i++, p = p.fatherId ? s.people[p.fatherId] : undefined) if (curule(p)) return true;
  return false;
}
/** A mask for the dead man himself: his fathers' masks, or a curule office of his own. */
const hasMask = (s: GameState, dead: Person): boolean => ancestralMasks(s, dead) || curule(dead);

const ctxOk = (s: GameState, c: Record<string, unknown>) => !!s.families[String(c.fam)] && !!s.people[String(c.heir)]?.alive && !deniedFuneral(s, s.people[String(c.dead)]);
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
  if ((k[0] === 'son' || k[0] === 'grandson') && hasMask(s, dead)) return `His ${k[0]} ${shortName(heir)} walks behind the bier in his ${k[1]}'s mask`;
  if (k[0] === 'son' || k[0] === 'grandson') return `His ${k[0]} ${shortName(heir)} walks behind the bier`;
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
      return `${shortName(dead)} is dead, and the ${gentes(f.nomen)} carry him to the Forum${ancestralMasks(s, dead) ? ' with the masks of his ancestors walking before him' : curule(dead) ? ', the first man of his house to earn the right to a mask' : ''}. ${/^your father\b/.test(what) ? 'Your house fought him for years' : sharedWith(s, dead).some((x) => x.v > 0 && /one of his men/.test(x.t)) ? 'You had not long made your peace with him' : 'You fought him for years'}${what ? `: ${lowerStart(what)}` : ''}. ${mourner(s, heir, dead)}, and looks for you in the crowd. What you do today, he will remember.`;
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
      { label: 'Stay away from the pyre.', hint: () => 'The heir\'s opinion −10. The feud goes on',
        effect: (s, c) => { addOpinion(s.people[String(c.heir)], -10, `You stayed away from the funeral of ${deadAs(s, c)}`); return 'When they carry him out to the pyre you are not behind him. The heir notices the empty place'; } },
      { label: 'Let it be known you are glad he is dead.', hint: () => 'Popularity +2 among those who hated him; their relation −20; the heir swears vengeance (opinion −30)',
        effect: (s, c) => { const heir = s.people[String(c.heir)]; addRelation(s, String(c.fam), -20); const was = deadAs(s, c); addOpinion(heir, -30, `You rejoiced at the death of ${was}`); remember(s, String(c.fam), was === 'the head of his house' ? 'you rejoiced at the death of the head of their house' : `you rejoiced at the death of their ${was.slice(4)}`, 'insult'); return fx.join(`You give a dinner the night of the funeral. ${shortName(heir)} swears at the pyre that he will see you in the same state`, fx.popularity(s, 2), 'their relation −20'); } },
    ],
  },
};
Object.assign(EVENTS, EV);
