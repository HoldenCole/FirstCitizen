// The road to the citizenship, for an Italian ally or a provincial auxiliary. A non-citizen can serve,
// trade and make friends, but cannot vote or stand for office. The citizenship comes by valour (a crown
// on the field), by rank (a centurion's staff), by long service (an auxiliary's diploma), by law, by the
// Social War, or by petition through a powerful patron.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { grantCitizenship, isCitizen } from './citizenState';
import { comradeMid, keepMates } from './soldierState';
import { clamp, rand } from './rng';
import { absMonth } from './courts';
import { withdraw } from './arcs';
import { CAMPS } from './exsiliumState';
import { addOpinion, log, player, shortName, stat, yearLabel } from './util';
import * as fx from './effects';

export { isCitizen, grantCitizenship } from './citizenState';

const VALOUR = ['civica', 'muralis', 'graminea'];
export const VALOUR_CHANCE = 0.4;
/** A prisoner stands in no line: he is asked when he is with the army again (engine/captivitas.ts). */
const held = (s: GameState) => !!s.sflags.capt && s.sflags.captId === s.playerId;
const pending = (s: GameState, id: string) => s.pending.some((e) => e.eventId === id);

function grant(s: GameState, why: string, kind: string): void {
  const text = grantCitizenship(s, why);
  if (text) s.pending.push({ eventId: 'civitas_granted', ctx: { why, kind } });
}

export function citizenshipMonthly(s: GameState): void {
  if (isCitizen(s)) return;
  // a man who fought for Italia, and has not come home, is on no roll: he has it by the peace that lets him back (R601)
  if (s.flags.italiaRebel && player(s).exiled) return;
  const origin = s.sflags.origin;
  const decs = s.player.decorations ?? [];
  // each crown for valour is a chance that the general will ask for the citizenship for you
  const crowns = decs.filter((d) => VALOUR.includes(d)).length;
  if (crowns > (s.flags.crownsWeighed ?? 0)) {
    s.flags.crownsWeighed = crowns;
    if (rand(s) < VALOUR_CHANCE) return grant(s, 'for valour on the field, by the general\'s decree', 'valour');
    log(s, 'Your crown is admired, but the general does not ask the citizenship for you. Not this time.', 'event');
  }
  if (origin === 'socius') {
    if (s.laws.some((l) => l.id === 'lex_civitate')) return grant(s, 'by the law that made the Italian allies citizens', 'law');
    const sw = s.world.wars.find((w) => w.hist === 'social');
    if (sw && s.sflags.loyalAlly && (sw.chapter ?? 0) >= 3) return grant(s, 'by the law rewarding the allies who stayed loyal', 'law');
    if (!sw && s.sflags.hw_social && s.sflags.hw_social !== 'missed') return grant(s, 'by the peace that ended the Social War: all Italy is Roman now', 'law');
    if (sw && s.player.soldier && !held(s) && !s.sflags.alliedChoice && !pending(s, 'socius_rising')) s.pending.push({ eventId: 'socius_rising', ctx: {} });
  }
}

/** The last towns of Italia gave up in the course of 89 BC, and Samnium held out into the next year (Livy, Periochae 75-76). */
const PEACE_IN_ITALY = -88;

const EV: Record<string, EventDef> = {
  civitas_granted: {
    id: 'civitas_granted', image: '📜', title: () => 'Civis Romanus Sum',
    text: (s, c) => {
      const pc = player(s);
      const tail = c.kind === 'valour'
        ? 'The general reads the decree in front of the whole army. The men of the legions, who used to call you "ally" with a sneer, bang their shields.'
        : c.kind === 'law' ? 'The censors\' clerks enrol you in a Roman tribe, with ten thousand others, in a single morning.'
        : 'A clerk records your name in the register and hands you a little bronze tablet. It is the most valuable thing you own.';
      return `${pc.praenomen} ${pc.nomen}: you are a citizen of Rome, ${c.why}.\n\n${tail}\n\nYou may vote in the assemblies, stand for office when you are old enough and rich enough, and appeal to the people if a magistrate lays hands on you. Your sons will be born Roman.`;
    },
    options: [
      { label: 'Take a Roman name for the register, and keep your own in your heart.', hint: () => 'Dignitas +5; stress −10', effect: (s) => fx.join(fx.dignitas(s, 5), fx.stress(s, -10)) },
      { label: 'Celebrate with your comrades.', hint: (s) => `−30 denarii; stress −15${s.player.soldier ? '; bond +10' : ''}`, effect: (s) => { if (s.player.soldier) s.player.soldier.bond = clamp(s.player.soldier.bond + 10, 0, 100); return fx.join(fx.money(s, -30), fx.stress(s, -15), s.player.soldier ? 'bond with your tentmates +10' : ''); } },
    ],
  },
  socius_rising: {
    id: 'socius_rising', image: '🔥', title: () => 'Italia Against Rome',
    valid: (s) => !held(s),
    text: (s) => `News comes up the road: the allies have risen. Your own people, your father's town, have sworn an oath to a new state called Italia, with its own consuls and its own silver, and are marching against Rome.\n\nThe Roman officers watch the allied cohorts with new eyes. Two of your tentmates are already talking about slipping away in the night. ${s.player.soldier ? `${comradeMid(s.player.soldier.comrades[0])} asks what you will do.` : ''}`,
    options: [
      {
        label: 'Stay with the legion. Rome will have to reward the allies who kept faith.',
        hint: () => 'Officers\' regard +12; tentmates bond −10; Optimates +5; you become a citizen as soon as Rome gives way to the loyal allies',
        effect: (s) => {
          s.sflags.alliedChoice = 'loyal';
          s.sflags.loyalAlly = '1';
          const sol = s.player.soldier;
          if (sol) { sol.regard = clamp(sol.regard + 12, 0, 100); sol.bond = clamp(sol.bond - 10, 0, 100); }
          return fx.join('You keep your place in the line, and the officers see it; the men of your tent do not forgive it', 'officers\' regard +12', 'bond −10', fx.standing(s, 'optimates', 5));
        },
      },
      {
        label: 'Ask to be posted far from Italy.',
        hint: () => 'You sit the war out in the provinces; officers\' regard −5',
        effect: (s) => {
          s.sflags.alliedChoice = 'away';
          const sol = s.player.soldier;
          if (sol) { sol.regard = clamp(sol.regard - 5, 0, 100); sol.province = s.sflags.garrison ?? 'hispania_citerior'; }
          return 'You are sent to a quiet province to wait for the war to end, officers\' regard −5';
        },
      },
      {
        label: 'Desert to Italia, and fight for your own people.',
        hint: (s) => `You leave the legion with nothing; away from Rome until ${yearLabel(Math.max(s.year + 1, PEACE_IN_ITALY))}; health −15; clients +20; popularity +4; Populares +12, Optimates −20; you are a citizen when the war ends, as all Italy will be, but Rome remembers`,
        effect: (s) => {
          s.sflags.alliedChoice = 'rebel';
          keepMates(s);
          delete s.player.soldier;
          delete s.flags.soldierIdle;
          s.flags.italiaRebel = 1;
          withdraw(s, Math.max(1, PEACE_IN_ITALY - s.year), `town:${CAMPS.italia}`); // he sees Rome again when there is peace (R570)
          return fx.join('You slip away by night with two of your tentmates, and go up into the hills to fight for Italia. You will not see Rome before there is peace; the men from your father\'s town will remember who stood with them', fx.health(s, -15), fx.clients(s, 20), fx.standing(s, 'populares', 12), fx.standing(s, 'optimates', -20), fx.popularity(s, 4));
        },
      },
    ],
  },
};
Object.assign(EVENTS, EV);

export function petitionOdds(s: GameState): number {
  const pc = player(s);
  const patron = s.sflags.soldierPatronFamily ? s.families[s.sflags.soldierPatronFamily] : undefined;
  return clamp(0.12 + pc.dignitas / 250 + (patron ? Math.max(0, patron.relation) / 200 : 0) + stat(pc, 'oratory') * 0.015 + s.player.clients / 600, 0.05, 0.85);
}

ACTIONS.push({
  id: 'petition_citizenship', name: 'Petition for the Citizenship', category: 'self',
  desc: 'With gifts to the right freedmen and a letter from a great patron, a man of standing can be granted the citizenship by decree. Better patrons and more dignitas raise the odds.',
  visible: (s) => !isCitizen(s) && !s.player.soldier,
  cost: () => 2500,
  blocked: (s) => {
    if (s.player.money < 2500) return 'The gifts cost 2,500 denarii.';
    const last = s.flags.petitionAt ?? -1e6;
    if (absMonth(s) - last < 12) return 'Your last petition is still remembered. Wait a year.';
    return null;
  },
  odds: petitionOdds,
  gain: () => 'You become a Roman citizen, with the vote and the right to stand for office; if refused, the gifts are lost and you wait a year',
  run: (s) => {
    const p = petitionOdds(s);
    s.flags.petitionAt = absMonth(s);
    const paid = fx.money(s, -2500);
    if (rand(s) < p) {
      const patron = s.sflags.soldierPatronFamily ? s.families[s.sflags.soldierPatronFamily] : undefined;
      const head = patron?.headId ? s.people[patron.headId] : undefined;
      if (head) addOpinion(head, 5);
      const by = s.era === 'principate' ? 'by decree of the Princeps' : head ? `on the motion of ${shortName(head)}` : 'by a decree of the people';
      grant(s, by, 'petition');
      return fx.join(`The petition is granted, ${by}`, paid);
    }
    return fx.join('The petition is refused. Perhaps next year, with a better patron', paid);
  },
});
