// Curse tablets (defixiones). Thin sheets of lead, scratched with a name and the gods asked to bind his tongue, his
// limbs or his luck, rolled up, pierced with a nail and dropped in a grave or a well. Thousands survive. Cicero tells
// how the orator Curio forgot his whole speech in court and blamed the spells of Titinia (Brutus 217); when Germanicus
// died, lead tablets with his name were found under the floor (Tacitus, Annals 2.69). Magic that harmed was a crime
// under the Twelve Tables and, from Sulla, under the law on poisoners (lex Cornelia de sicariis et veneficis).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, player, shortName } from './util';
import { enemyOf, remember } from './rivalState';
import { pietas } from './religion';
import { isChristian } from './religionState';

export const WITCH = 800;
export const BIND_ODDS = 0.3;
export const EXPOSE_ODDS = 0.15;
export const PURIFY = 500;
export const huntOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 7);
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function defixioMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || !s.player.inRome || isChristian(s)) return;
  if (s.flags.defixioAt !== undefined && s.stats.monthsPlayed - s.flags.defixioAt < 48) return;
  const contest = !!s.player.candidacy || !!s.player.trial;
  if (!chance(s, contest ? 0.03 : 0.006)) return;
  const e = enemyOf(s);
  if (!e) return;
  s.flags.defixioAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: chance(s, 0.5) ? 'defixio_offer' : 'defixio_found', ctx: { pid: e.id } });
}

const E = (s: GameState, c: Record<string, unknown>): Person => s.people[String(c.pid)];
const exposed = (s: GameState, c: Record<string, unknown>) => {
  remember(s, E(s, c).familyId, 'had a witch curse him', 'insult');
  addOpinion(E(s, c), -25, 'You tried to curse me');
  return fx.join('The witch is taken up by the aediles and names you to save herself', fx.dignitas(s, -5), fx.popularity(s, -3), `${shortName(E(s, c))} −25`);
};

const EV: Record<string, EventDef> = {
  defixio_offer: {
    id: 'defixio_offer', image: '🪨', title: () => 'The woman by the tombs',
    valid: (s, c) => !!E(s, c)?.alive,
    text: (s, c) => `An old woman who sells charms by the tombs outside the Esquiline Gate sends word through your cook: for ${WITCH.toLocaleString('en-US')} denarii she will write ${shortName(E(s, c))}'s name on lead, give him to the gods below, and drop him in a fresh grave. His tongue will stick, his feet will stumble. It is a crime, and a thousand Romans do it every year.`,
    options: [
      { label: 'Pay her. Bind him.', hint: (s, c) => `−${WITCH.toLocaleString('en-US')} denarii; pietas −3; ${pct(BIND_ODDS)} ${shortName(E(s, c))} falls ill (his health −15); ${pct(EXPOSE_ODDS)} she is caught and names you (dignitas −5, popularity −3, he −25 and his house remembers)`,
        blocked: (s) => (s.player.money < WITCH ? `You need ${WITCH.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => {
          const out = [fx.money(s, -WITCH), pietas(s, -3)];
          if (chance(s, BIND_ODDS)) { const e = E(s, c); e.health = Math.max(1, e.health - 15); out.push(`within the month ${shortName(e)} is in bed with a fever no doctor can name (his health −15)`); }
          else out.push('nothing seems to happen to him');
          if (chance(s, EXPOSE_ODDS)) out.push(exposed(s, c));
          return fx.join(...out);
        } },
      { label: 'Send her away.', hint: () => 'Pietas +1', effect: (s) => fx.join('Your cook is told never to bring you such a message again', pietas(s, 1)) },
      { label: 'Report her to the aediles, and let it be known.', hint: (s, c) => `Dignitas +1; ${shortName(E(s, c))} learns someone wanted him cursed, and suspects you anyway (−5)`,
        effect: (s, c) => { addOpinion(E(s, c), -5, 'Someone wanted me cursed'); return fx.join('The aediles whip her out of the city', fx.dignitas(s, 1), `${shortName(E(s, c))} −5`); } },
    ],
  },
  defixio_found: {
    id: 'defixio_found', image: '📜', title: () => 'Lead under the floor',
    valid: (s, c) => !!E(s, c)?.alive,
    text: () => `Your steward, mending the floor of the dining room, finds a rolled sheet of lead pierced with a bronze nail. Unrolled, it has your name scratched on it backwards, and below it: "I give him to the gods below. Bind his tongue, his mind, his hands." The household is frightened. Someone in Rome hates you enough to pay for this, and someone in your house let them in.`,
    options: [
      { label: `Have the house purified by a haruspex (${PURIFY.toLocaleString('en-US')} denarii).`, hint: () => `−${PURIFY.toLocaleString('en-US')} denarii; stress −5; pietas +2`,
        blocked: (s) => (s.player.money < PURIFY ? `You need ${PURIFY.toLocaleString('en-US')} denarii` : null),
        effect: (s) => fx.join('Sulphur, laurel and a black lamb; the household sleeps again', fx.money(s, -PURIFY), fx.stress(s, -5), pietas(s, 2)) },
      { label: 'Find out who paid for it.', hint: (s, c) => `Intrigue check ${pct(huntOdds(s))}: the trail leads to ${shortName(E(s, c))} (influence +3 when you let it be known; he −10 and his house remembers); otherwise it goes cold (stress +5)`,
        effect: (s, c) => {
          if (!fx.roll(s, huntOdds(s))) return fx.join('The slave who did it has run; the trail goes cold', fx.stress(s, 5));
          const e = E(s, c); addOpinion(e, -10, 'He found out about the tablet'); remember(s, e.familyId, 'was shown to have cursed you', 'insult');
          return fx.join(`A frightened kitchen boy names ${shortName(e)}'s freedman. You make sure the Forum hears it`, fx.influence(s, 3), `${shortName(e)} −10`);
        } },
      { label: 'Laugh it off in public.', hint: () => 'Dignitas +1; stress +3 (you laugh less in private)', effect: (s) => fx.join('"If lead could kill, Rome would have no senators"', fx.dignitas(s, 1), fx.stress(s, 3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
