// The gods as a political weapon, and the price of using them. An augur who watches the skies against his
// enemies' laws builds a record that a rival may one day drag into court as sacrilege. When prodigies are
// reported, a senator may lay the blame on a rival's impiety. Pietas becomes something others can attack.
import type { GameState } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, rand } from './rng';
import { addRelation, gentes, player, shortName, wearsPurple } from './util';
import { rel } from './religionState';
import { inRomeNow } from './presence';
import { headHere, rivals, headOf, remember } from './rivalState';
import { scheduleTrial, trialIs, canBeTried } from './courts';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** He has sworn off the skies for life: a month that never comes (JSON has no Infinity). */
export const SWORN_OFF = 1e9;

/** Your answer to the charge of false omens: your name for piety, and how often you have done it. */
export const omenDefence = (s: GameState) => clamp(0.3 + rel(s).pietas / 150 - (s.flags.falseOmens ?? 0) * 0.08, 0.1, 0.9);

/** Monthly: an augur who has watched the skies too often may be called to account. */
export function religionPoliticsMonthly(s: GameState): void {
  const n = s.flags.falseOmens ?? 0;
  if (!n || s.gameOver || !canBeTried(s) || s.pending.some((e) => e.eventId === 'omens_questioned')) return;
  if (chance(s, 0.012 * n)) s.pending.push({ eventId: 'omens_questioned', ctx: {} });
}

// every sky watched counts against you (wrap the existing action so its record is kept)
const watch = ACTIONS.find((a) => a.id === 'watch_skies');
if (watch) {
  const run = watch.run;
  watch.run = (s, arg) => { s.flags.falseOmens = (s.flags.falseOmens ?? 0) + 1; return `${run(s, arg)} (Each sky you watch is remembered: ${s.flags.falseOmens} so far.)`; };
}

const EV: Record<string, EventDef> = {
  omens_questioned: {
    id: 'omens_questioned', image: '⚡', title: () => 'Lightning on a Clear Day',
    text: (s) => `You have watched the skies ${s.flags.falseOmens} time${s.flags.falseOmens === 1 ? '' : 's'}, and every time the omens fell against your enemies. Now a tribune asks in the Forum how the gods came to agree with you so often. If the omens were false, every law they stopped was stopped by sacrilege, and the augur who lied is a criminal.`,
    options: [
      { label: 'Answer him from the Rostra.', hint: (s) => `Your name for piety (${Math.round(rel(s).pietas)}) against your record. Chance the crowd believes you: ${pct(omenDefence(s))} (dignitas +3). If not, you are charged with sacrilege (or, if no senator will put his name to it, dignitas −5)`,
        effect: (s) => {
          if (rand(s) < omenDefence(s)) { s.flags.falseOmens = Math.max(0, (s.flags.falseOmens ?? 0) - 2); return fx.join('You speak of Romulus and the twelve vultures. The crowd decides the gods are on your side', fx.dignitas(s, 3)); }
          const r = rivals(s)[0];
          // the accuser: a rival head, or failing that the most dignified senator of another house
          const head = (r ? headHere(s, r.famId) : undefined)
            ?? Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && inRomeNow(s, p)).sort((a, b) => b.dignitas - a.dignitas)[0];
          if (!head) { s.flags.falseOmens = 0; return fx.join('The crowd jeers, but no senator will put his name to a charge', fx.dignitas(s, -5)); }
          scheduleTrial(s, { charge: 'sacrilege', prosecutorId: head.id, defendantId: s.playerId, playerRole: 'defendant', strength: clamp(30 + (s.flags.falseOmens ?? 0) * 8, 30, 80) });
          s.flags.falseOmens = 0;
          return `The crowd jeers. ${shortName(head)} lays a charge of sacrilege against you: the trial ${trialIs(s)} (Actions, The Courts: prepare your case).`;
        } },
      { label: 'Have your college vouch for you.', hint: () => 'Influence −8; the questions stop, and your record is cleared by one', blocked: (s) => (s.player.influence < 8 ? 'You need 8 influence.' : null),
        effect: (s) => { s.flags.falseOmens = Math.max(0, (s.flags.falseOmens ?? 0) - 1); return fx.join('The augurs close ranks: the science of omens is theirs to judge, not a tribune\'s', fx.influence(s, -8)); } },
      { label: 'Promise to watch the skies no more.', hint: () => 'Dignitas −2; your record is cleared', effect: (s) => { s.flags.falseOmens = 0; s.flags.skiesAt = SWORN_OFF; return fx.join('You swear you will not watch the skies again. The augurs are embarrassed for you', fx.dignitas(s, -2)); } },
    ],
  },
};
Object.assign(EVENTS, EV);

/** At a prodigy, blame a rival's impiety for the gods' anger. */
const blame: EventOption = {
  label: 'Blame the impiety of a rival.',
  labelFn: (s) => { const r = rivals(s)[0]; const h = r ? headOf(s, s.families[r.famId]) : undefined; return h ? `Blame the impiety of ${shortName(h)}.` : 'Blame the impiety of a rival.'; },
  hint: () => 'Peace with the gods +3; popularity +2; his dignitas −15 and his house −15 toward you; they will remember it',
  blocked: (s) => (!player(s).senator ? 'Only a senator speaks in the Senate.' : !rivals(s).some((r) => headOf(s, s.families[r.famId])) ? 'No rival house to blame.' : null),
  effect: (s) => {
    const r = rivals(s).find((x) => headOf(s, s.families[x.famId]))!;
    const h = headOf(s, s.families[r.famId])!;
    h.dignitas = Math.max(0, h.dignitas - 15);
    addRelation(s, r.famId, -15);
    remember(s, r.famId, 'you blamed the prodigies on his impiety', 'insult');
    rel(s).pax = clamp(rel(s).pax + 3, 0, 100);
    return fx.join(`You remind the Senate that the lightning struck the day after ${shortName(h)} skipped the rites at the Latin Festival. Heads turn toward the ${gentes(s.families[r.famId].nomen)}`, 'peace with the gods +3', fx.popularity(s, 2), `${shortName(h)}'s dignitas −15`);
  },
};
EVENTS.prodigy?.options.splice(3, 0, blame);
