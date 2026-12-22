// The surrender of a general. In 137 BC the consul Mancinus, trapped by the Numantines, saved his army by a treaty
// his quaestor Tiberius Gracchus negotiated. The Senate refused to ratify it, and to free Rome of the oath voted to hand
// Mancinus over to the enemy: he was stripped and left in chains before Numantia's gates, and the Numantines would not
// take him (Plutarch, Tiberius Gracchus 5–7; Cicero, de officiis 3.109). When a rival general disgraces himself, the
// Senate can be moved to do the same again.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, player, shortName } from './util';
import { rivals } from './rivalState';
import * as fx from './effects';
import { handOver } from './provstate';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const fineChance = (s: GameState) => fx.checkChance(s, 'oratory', 10);

const seen = (s: GameState) => (s.sflags.deditioWar ?? '').split(',').filter(Boolean);

/** A beaten war whose general is a rival of yours or a man who hates you. */
export function disgraced(s: GameState): { war: string; foe: string; general: Person } | undefined {
  const fams = new Set(rivals(s).map((r) => r.famId));
  for (const w of s.world.wars) {
    const g = s.people[w.commanderId ?? ''];
    if (!g?.alive || g.id === s.playerId || w.progress > -40 || seen(s).includes(w.id)) continue;
    if (fams.has(g.familyId) || g.opinion <= -20) return { war: w.id, foe: w.name, general: g };
  }
  return undefined;
}

export function deditioMonthly(s: GameState): void {
  const pc = player(s);
  if (imperialNames(s) || !pc.senator || pc.exiled || !s.player.inRome || s.gameOver || s.pending.length || !chance(s, 0.2)) return;
  const d = disgraced(s);
  if (!d) return;
  s.sflags.deditioWar = [...seen(s), d.war].slice(-12).join(',');
  s.pending.push({ eventId: 'deditio', ctx: { gid: d.general.id, foe: d.foe } });
}

const EV: Record<string, EventDef> = {
  deditio: {
    id: 'deditio', image: '⛓', title: () => 'A treaty of shame',
    valid: (s, c) => !!s.people[String(c.gid)]?.alive,
    text: (s, c) => { const g = s.people[String(c.gid)]; return `Letters from the front: ${shortName(g)}, beaten and trapped by ${String(c.foe)}, has saved what is left of his army by a treaty, and sworn to it in the name of the Roman people. The terms are shameful. If Rome keeps them she is humbled; if she breaks them she is forsworn, unless she hands over the man who swore.\n\nThe old men remember Mancinus, stripped and chained before the gates of Numantia. The Senate looks for someone to make the motion.`; },
    options: [
      { label: 'Move that he be handed over to the enemy.', labelFn: (s, c) => `Move that ${shortName(s.people[String(c.gid)])} be handed over to the enemy.`,
        hint: () => 'He is ruined: his dignitas −40, his house\'s prestige −15, his opinion −50. The Populares think it cruel (their regard −3); your dignitas +4 for keeping Rome\'s oath clean',
        effect: (s, c) => {
          const g = s.people[String(c.gid)];
          handOver(s, g.id);
          g.dignitas = Math.max(0, g.dignitas - 40);
          const f = s.families[g.familyId]; if (f) f.prestige = Math.max(0, f.prestige - 15);
          addOpinion(g, -50, 'you had him handed over to the enemy in chains');
          for (const w of s.world.wars) if (w.commanderId === g.id) w.commanderId = undefined;
          s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: on ${player(s).praenomen}'s motion, ${shortName(g)} was handed over to ${String(c.foe)} for his shameful treaty.`);
          return fx.join(`The motion carries. ${shortName(g)} is brought before the enemy's gates by the fetial priests, stripped, with his hands bound behind him. The enemy will not take him either; he stands there all day.`, `his dignitas −40, his house's prestige −15, his opinion −50`, fx.standing(s, 'populares', -3), fx.dignitas(s, 4));
        } },
      { label: 'Propose a fine instead, and let him keep his honour.', hint: (s) => `Oratory check ${pct(fineChance(s))}: the Senate agrees (his opinion +15, dignitas +3); if not, they vote to hand him over anyway, without your name on it (his dignitas −40)`,
        effect: (s, c) => {
          const g = s.people[String(c.gid)];
          if (chance(s, fineChance(s))) { addOpinion(g, 15, 'you saved him from the enemy\'s gates'); return fx.join('You remind the Senate how many of its own sons came home alive under that treaty. They fine him and send the treaty back unratified.', `${shortName(g)}'s opinion +15`, fx.dignitas(s, 3)); }
          handOver(s, g.id);
          g.dignitas = Math.max(0, g.dignitas - 40);
          for (const w of s.world.wars) if (w.commanderId === g.id) w.commanderId = undefined;
          return fx.join(`The Senate is in no mood for mercy. ${shortName(g)} is handed over, and his family does not know whether to thank you or not.`, 'his dignitas −40');
        } },
      { label: 'Defend him: he saved twenty thousand Roman lives.', hint: () => 'His opinion +30; your dignitas −3 for standing by a disgrace; the Populares approve (their regard +2)',
        effect: (s, c) => { const g = s.people[String(c.gid)]; handOver(s, g.id); addOpinion(g, 30, 'you defended his treaty'); return fx.join('You say what many think and few will say: that twenty thousand men are alive because he swore. The Senate does not listen, but he hears of it.', `${shortName(g)}'s opinion +30`, fx.dignitas(s, -3), fx.standing(s, 'populares', 2)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
