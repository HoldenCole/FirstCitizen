// A famous case. Now and then an advocate is brought a case that all Rome will watch: a client of a friendly house
// accused, and behind the accuser a great man who wants him ruined (Cicero's defence of Roscius, with Sulla's
// freedman behind the charge). Attack the great man behind the case and win, and you are famous; lose, and you have
// made him an enemy for nothing. Or argue only the facts, or decline.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addRelation, age, gentes, player, shortName } from './util';
import { headOf } from './rivalState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const boldOdds = (s: GameState) => fx.checkChance(s, 'oratory', 10);
const plainOdds = (s: GameState) => Math.max(fx.checkChance(s, 'oratory', 8), fx.checkChance(s, 'learning', 8));
const CHARGES = ['the murder of his father', 'forging a will', 'poisoning his uncle for the inheritance', 'violence against a magistrate'];

function cast(s: GameState) {
  const houses = Object.values(s.families).filter((f) => !f.isPlayer && headOf(s, f));
  const friends = houses.filter((f) => f.relation >= 0);
  if (!friends.length) return undefined;
  const client = pick(s, friends);
  const great = houses.filter((f) => f.id !== client.id).sort((a, b) => (headOf(s, b)!.dignitas - headOf(s, a)!.dignitas))[0];
  if (!great) return undefined;
  return { client: client.id, great: great.id, charge: pick(s, CHARGES) };
}

const EV: Record<string, EventDef> = {
  famous_case: {
    id: 'famous_case', image: '⚖', title: () => 'A Case All Rome Will Watch',
    weight: (s) => (!player(s).exiled && s.player.inRome && age(s, player(s)) >= 20 && (s.flags.casesWon ?? 0) >= 2 && !s.player.trial ? 0.6 : 0),
    cooldown: 48,
    ctx: (s) => cast(s),
    valid: (s, c) => !!s.families[String(c.client)] && !!headOf(s, s.families[String(c.great)]),
    text: (s, c) => {
      const cl = s.families[String(c.client)]; const g = headOf(s, s.families[String(c.great)])!;
      return `A young man of the ${gentes(cl.nomen)} is charged with ${c.charge}. Every advocate in Rome has found a reason to be busy: the accuser is a nobody, but everyone knows who pays him, ${shortName(g)}, who wants the young man's estate. His family comes to you. The trial will be packed.`;
    },
    options: [
      { label: 'Take the case, and name the great man behind it.', hint: (s) => `Oratory check ${pct(boldOdds(s))}: win, and dignitas +8, popularity +4 and his family's gratitude (+15); lose, and dignitas −3. Either way the great man's house turns against you (−15)`,
        effect: (s, c) => {
          const g = headOf(s, s.families[String(c.great)])!;
          addRelation(s, String(c.great), -15);
          if (chance(s, boldOdds(s))) { s.flags.casesWon = (s.flags.casesWon ?? 0) + 1; addRelation(s, String(c.client), 15); return fx.join(`You say the name nobody else would say: ${shortName(g)}. The jury acquits, and the crowd carries you home`, fx.dignitas(s, 8), fx.popularity(s, 4), `the ${gentes(s.families[String(c.client)].nomen)} +15`, `the ${gentes(s.families[String(c.great)].nomen)} −15`); }
          return fx.join(`You name ${shortName(g)}, and the jury, who dine with him, condemn your client`, fx.dignitas(s, -3), `the ${gentes(s.families[String(c.great)].nomen)} −15`);
        } },
      { label: 'Take the case, but argue only the facts.', hint: (s) => `Oratory or learning check ${pct(plainOdds(s))}: win, and dignitas +4 and his family's gratitude (+10); lose, and dignitas −1`,
        effect: (s, c) => {
          if (chance(s, plainOdds(s))) { s.flags.casesWon = (s.flags.casesWon ?? 0) + 1; addRelation(s, String(c.client), 10); return fx.join('You take the evidence apart, witness by witness, and never say whose money is behind it. Acquitted', fx.dignitas(s, 4), `the ${gentes(s.families[String(c.client)].nomen)} +10`); }
          return fx.join('The facts are not enough against that much money', fx.dignitas(s, -1));
        } },
      { label: 'Decline. You are busy too.', hint: () => 'Their relation −5',
        effect: (s, c) => { addRelation(s, String(c.client), -5); return fx.join('You are very sorry. They go to the next door, and the next', `the ${gentes(s.families[String(c.client)].nomen)} −5`); } },
    ],
  },
};
Object.assign(EVENTS, EV);
