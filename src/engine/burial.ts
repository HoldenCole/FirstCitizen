// The unburied dead. In AD 15 Germanicus led his army into the Teutoburg forest, where Varus and three legions had been
// destroyed six years before, and found the bones still lying where the men had fled or stood, and skulls nailed to the
// trees. The army buried them, no man knowing whether he buried a stranger or a kinsman, and Germanicus laid the first
// turf of the mound himself. Tiberius did not approve: the sight of the slain would make the army slower to fight, and a
// general who held the augurate and its ancient rites should not have handled the dead (Tacitus, Annals 1.61-62). On the
// march back his legate Caecina dreamed that Varus rose bloody from the marsh and held out his hand; he pushed it away
// (Annals 1.65). A brother set up a stone at Vetera for a centurion of the Eighteenth who "fell in the war of Varus",
// with a line for what was missing: ossa inferre licebit, "his bones may be brought in here" (CIL XIII 8648). A shade with
// no grave, Romans believed, wandered a hundred years on the near bank of the Styx (Virgil, Aeneid 6.325-330); three
// handfuls of earth set it free (Horace, Odes 1.28).
//
// After you lose a battle in command, or a war in your province, you may go back for the dead. What you choose comes back
// months later: a dream, a letter from the Palatine, the veterans at your door, or the bones themselves.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, player, shortName } from './util';
import { absMonth } from './courts';
import { reigningPrinceps } from './court';
import { collegeOf, collegeTitle } from './religionState';
import { pietas } from './religion';
import { PROVINCES } from '../data/world';
import { HIST_BY_ID } from '../data/histwars';

type Ctx = Record<string, string | number>;

/** months after a defeat during which the dead can still be fetched */
export const WINDOW = 3;
/** monthly chance, while a defeat is fresh, that the centurions come to your tent */
export const BURIAL_CHANCE = 0.5;
/** months between one offer and the next */
export const COOLDOWN = 24;

export const RITES_LOYALTY = 10;
export const RITES_PIETAS = 5;
/** a priest who touches the dead is polluted (Tacitus: an augur should not handle feralia) */
export const PRIEST_PIETAS = -2;
export const RITES_DIGNITAS = 2;
export const RITES_CALM = 4;
export const RITES_SUPPLY = 10;
export const RITES_ADVANCE = 8;
export const PRINCEPS_FROWN = 10;

export const ORDER_LOYALTY = 4;
export const ORDER_PIETAS = 3;

export const CENOTAPH = 5000;
export const CENOTAPH_LOYALTY = -4;

export const MARCH_LOYALTY = -6;
export const MARCH_STRESS = 4;
export const MARCH_ADVANCE = 5;

export const OFFERING = 1500;
export const VETERANS_COST = 2000;
export const FEAST_COST = 500;
export const BONES_COST = 2000;
export const BONES_QUIET = 500;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const sg = (d: number) => (d >= 0 ? `+${d}` : `−${-d}`);
const money = (n: number) => n.toLocaleString('en-US');
/** read-only: rel(s) would create the religion record, and text() must not change state */
const christian = (s: GameState) => !!s.religion?.cults.includes('christ');
const provName = (c: Ctx) => PROVINCES[String(c.prov)]?.name ?? 'the province';
const enemy = (c: Ctx) => String(c.enemy || 'the enemy');

/** The campaign of a war still being fought: a lost war has no advance left to lose. */
const activeCamp = (s: GameState) => (s.player.command?.war ? s.player.command.campaign : undefined);
function camp(s: GameState, supply: number, advance: number): string {
  const c = activeCamp(s);
  if (!c || s.vita) return ''; // the war is on the map, which has its own bread and its own roads
  c.supply = clamp(c.supply + supply, 0, 100);
  c.advance = clamp(c.advance + advance, 0, 100);
  return [supply ? `supply ${sg(supply)}` : '', advance ? `advance ${sg(advance)}` : ''].filter(Boolean).join(', ');
}
const campHint = (s: GameState, supply: number, advance: number) =>
  activeCamp(s) && !s.vita ? [supply ? `supply ${sg(supply)}` : '', advance ? `advance ${sg(advance)}` : ''].filter(Boolean).map((x) => `, ${x}`).join('') : '';
function loyalty(s: GameState, d: number): string {
  const cmd = s.player.command;
  if (!cmd) return '';
  cmd.loyalty = clamp(cmd.loyalty + d, 0, 100);
  return `legions' loyalty ${sg(d)}`;
}
const loyHint = (s: GameState, d: number, cap = false) => (s.player.command ? `${cap ? 'L' : 'l'}egions' loyalty ${sg(d)}` : '');
/** Under an emperor: a general who handles the dead, and whom the soldiers love for it, is a man to be watched. */
function frown(s: GameState): string {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  addOpinion(pr, -PRINCEPS_FROWN, 'a general who handled the dead');
  return `the Princeps' opinion −${PRINCEPS_FROWN}`;
}
const frownHint = (s: GameState) => (reigningPrinceps(s) ? `; the Princeps' opinion −${PRINCEPS_FROWN}` : '');
export const ritesPietas = (s: GameState) => (collegeOf(s) ? PRIEST_PIETAS : RITES_PIETAS);
/** Pushing away the hand in the dream: easier for a man whose nerves are steady. */
export const shakeOdds = (s: GameState) => clamp(0.75 - s.player.stress / 200, 0.25, 0.75);

export interface Defeat { at: number; enemy: string; how: 'battle' | 'war' | 'chapter' }

/** A defeat you suffered in command within the last few months and have not yet answered for (read-only). */
export function recentDefeat(s: GameState): Defeat | undefined {
  const cmd = s.player.command;
  if (!cmd) return undefined;
  const now = absMonth(s);
  const seen = s.flags.burialSeen ?? -Infinity;
  const here = PROVINCES[cmd.province]?.name;
  // a lost battle (military.ts fightBattle) or the war lost in your own province (military.ts endWar), from the record
  for (let i = s.log.length - 1; i >= 0; i--) {
    const e = s.log[i];
    const at = e.year * 12 + e.month;
    if (now - at > WINDOW) break;
    if (at <= seen || e.kind !== 'bad') continue;
    const b = /^Defeat against (.+)\.$/.exec(e.text);
    if (b) return { at, enemy: b[1], how: 'battle' };
    const w = /^DISASTER: Roman arms are defeated by (.+) in (.+)\.$/.exec(e.text);
    if (w && w[2] === here) return { at, enemy: w[1], how: 'war' };
  }
  // a turning point of a great war that went against you (histwars.ts applyChapter), while you held the command
  const war = s.world.wars.find((x) => x.id === cmd.war && x.province === cmd.province);
  const at = war?.chapterAt;
  if (!war?.hist || at === undefined || at <= seen || now - at > WINDOW || (cmd.months ?? 0) < now - at) return undefined;
  const chapters = HIST_BY_ID[war.hist]?.chapters ?? [];
  const i = war.chapter ?? 0;
  for (const ch of [chapters[i - 1], chapters[i]]) if (ch && s.sflags[`hwc_${war.hist}_${ch.id}`] === 'lost') return { at, enemy: war.name, how: 'chapter' };
  return undefined;
}

const FOLLOW = ['burialChoice', 'burialEnemy', 'burialProv', 'burialPrinceps'] as const;
function clearFollow(s: GameState): void {
  for (const k of FOLLOW) delete s.sflags[k];
  delete s.flags.burialDue;
}
/** Remember what you did, for the consequence months later. */
function schedule(s: GameState, c: Ctx, choice: string, from: number, to: number): void {
  s.sflags.burialChoice = choice;
  s.sflags.burialEnemy = enemy(c);
  s.sflags.burialProv = String(c.prov);
  const pr = reigningPrinceps(s);
  if (pr) s.sflags.burialPrinceps = pr.id; else delete s.sflags.burialPrinceps;
  s.flags.burialDue = s.stats.monthsPlayed + randInt(s, from, to);
}

/** What comes back of your choice, if it can come now. */
function followUp(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const ctx: Ctx = { enemy: s.sflags.burialEnemy ?? 'the enemy', prov: s.sflags.burialProv ?? '' };
  const choice = s.sflags.burialChoice;
  if (choice === 'left') return { eventId: 'burial_dream', ctx };
  if (choice === 'rites') {
    const pr = reigningPrinceps(s);
    if (pr && pr.id === s.sflags.burialPrinceps) return { eventId: 'burial_palatine', ctx: { ...ctx, pr: pr.id } };
    return s.player.inRome ? { eventId: 'burial_veterans', ctx } : undefined;
  }
  if (choice === 'cenotaph' && s.player.inRome) return { eventId: 'burial_bones', ctx };
  return undefined;
}

export function burialMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled) return;
  const due = s.flags.burialDue;
  if (s.sflags.burialChoice && due !== undefined && s.stats.monthsPlayed >= due) {
    const f = followUp(s);
    if (f && chance(s, 0.5)) { clearFollow(s); s.pending.push(f); return; }
    if (!f && s.stats.monthsPlayed - due > 36) clearFollow(s); // the moment has passed
  }
  const cmd = s.player.command;
  if (!cmd) return;
  if (s.flags.burialAt !== undefined && s.stats.monthsPlayed - s.flags.burialAt < COOLDOWN) return;
  const d = recentDefeat(s);
  if (!d || !chance(s, BURIAL_CHANCE)) return;
  s.flags.burialAt = s.stats.monthsPlayed;
  s.flags.burialSeen = d.at;
  s.pending.push({ eventId: 'burial_field', ctx: { enemy: d.enemy, how: d.how, prov: cmd.province, dead: Math.max(1, cmd.legions) * randInt(s, 8, 20) * 100 } });
}

const EV: Record<string, EventDef> = {
  burial_field: {
    id: 'burial_field', image: '⚱', title: () => 'The Unburied Dead',
    valid: (s) => !!s.player.command,
    text: (s, c) => {
      const lead = c.how === 'war' ? `The war against ${enemy(c)} is lost, and the army is falling back.`
        : c.how === 'chapter' ? `The day went against you, and the field belongs to ${enemy(c)}.`
        : `The enemy has drawn off from the field where your line broke.`;
      const belief = christian(s)
        ? 'The bishop\'s men say the dead must lie in the earth to wait for the resurrection, and the men believe it.'
        : 'A shade with no grave, the old belief goes, wanders a hundred years on the near bank of the Styx; three handfuls of earth would set it free. Every man in the ranks knows it, and every man is thinking that next time it could be him.';
      const precedent = s.year >= 15 ? ' When Germanicus found the bones of Varus\' legions in the Teutoburg forest, he laid the first turf of their mound with his own hands, and Tiberius held that a general, and an augur, should not have touched the dead.' : '';
      const pr = reigningPrinceps(s);
      const watch = pr ? ` ${shortName(pr)} will hear of whatever you do.` : '';
      const col = collegeOf(s);
      const m = col ? collegeTitle(s.year, col).member : '';
      const priest = col ? ` You are ${/^[AEIOU]/.test(m) ? 'an' : 'a'} ${m}: by the old rules a priest should not be polluted by the dead.` : '';
      return `${lead} On the field in ${provName(c)}, some ${money(Number(c.dead) || 1000)} Romans lie where they fell, stripped by the victors, and the crows were at them by first light. In the camp the centurions are counting the missing. They wait outside your tent with the tribunes: will the general bring their friends in?\n\n${belief}${precedent}${watch}${priest}`;
    },
    options: [
      { label: 'Go back to the field, and lay the first turf of the mound with your own hands.',
        hint: (s) => `${loyHint(s, RITES_LOYALTY, true)}, pietas ${sg(ritesPietas(s))}${collegeOf(s) ? ' (a priest has touched the dead)' : ''}, dignitas +${RITES_DIGNITAS}, stress −${RITES_CALM}${campHint(s, -RITES_SUPPLY, -RITES_ADVANCE)}${frownHint(s)}. The men will not forget it`,
        effect: (s, c) => {
          const out = fx.join(
            'For two days the army buries its own, no man knowing whether the bones he lays in the earth are a stranger\'s or a kinsman\'s. You cut the first turf of the mound yourself, and the men see you do it.',
            loyalty(s, RITES_LOYALTY), pietas(s, ritesPietas(s)), fx.dignitas(s, RITES_DIGNITAS), fx.stress(s, -RITES_CALM), camp(s, -RITES_SUPPLY, -RITES_ADVANCE), frown(s));
          schedule(s, c, 'rites', 6, 14);
          return out;
        } },
      { label: 'Order the burial, and keep your own hands clean.',
        hint: (s) => `${loyHint(s, ORDER_LOYALTY, true)}, pietas +${ORDER_PIETAS}${campHint(s, -RITES_SUPPLY, 0)}`,
        effect: (s) => fx.join(
          'A cohort goes back under a tribune with spades and lime. You perform the purification of the army when they return, and do not go near the pits.',
          loyalty(s, ORDER_LOYALTY), pietas(s, ORDER_PIETAS), camp(s, -RITES_SUPPLY, 0)) },
      { label: 'Leave them, and pay for a cenotaph outside Rome with all their names on it.',
        hint: (s) => `−${money(CENOTAPH)} denarii; dignitas +3, popularity +3, pietas +2; ${loyHint(s, CENOTAPH_LOYALTY)} (the men see their friends left for the crows)`,
        blocked: (s) => (s.player.money < CENOTAPH ? `You need ${money(CENOTAPH)} denarii.` : null),
        effect: (s, c) => {
          const words = s.year >= 10 ? 'as on the stone a brother set up for a centurion who fell in the war of Varus' : 'in case the field ever gives them back';
          const out = fx.join(
            `You write to your freedmen in Rome: an empty tomb by the road outside the gate, with every name the clerks can find, and under the names, ${words}, the words ossa inferre licebit: their bones may be brought in here.`,
            fx.money(s, -CENOTAPH), fx.dignitas(s, 3), fx.popularity(s, 3), pietas(s, 2), loyalty(s, CENOTAPH_LOYALTY));
          schedule(s, c, 'cenotaph', 8, 20);
          return out;
        } },
      { label: 'March on. The living come first.',
        hint: (s) => `${loyHint(s, MARCH_LOYALTY, true)}, stress +${MARCH_STRESS}${campHint(s, 0, MARCH_ADVANCE)}. The men will remember`,
        effect: (s, c) => {
          const out = fx.join(
            'The army marches at dawn. Nobody says anything, but in the column the men keep looking back at the birds over the field.',
            loyalty(s, MARCH_LOYALTY), fx.stress(s, MARCH_STRESS), camp(s, 0, MARCH_ADVANCE));
          schedule(s, c, 'left', 3, 9);
          return out;
        } },
    ],
  },

  // marched on: the dead come to you (Caecina's dream, Annals 1.65)
  burial_dream: {
    id: 'burial_dream', image: '🌫', title: () => 'The Dead in the Marsh',
    text: (s, c) => `You dream you are back on the field in ${provName(c)} where you left them after the fight with ${enemy(c)}. The ground has turned to marsh, and the dead are standing up out of it, black with mud and blood, and they know you. One of them wades nearer, holds out his hand to you, and calls you by your name.\n\nYou wake with the lamp out and your heart going like a drum.${s.year >= 15 ? ' Caecina, Germanicus\' legate, dreamed the same on the road back from the Teutoburg: Varus rising from the swamp and holding out his hand. He pushed it away.' : ''}`,
    options: [
      { label: 'Make offerings to their shades, and raise an altar to the Manes.',
        labelFn: (s) => (christian(s) ? 'Have prayers said for their souls, and give alms in their names.' : 'Make offerings to their shades, and raise an altar to the Manes.'),
        hint: () => `−${money(OFFERING)} denarii; pietas +4, stress −8`,
        blocked: (s) => (s.player.money < OFFERING ? `You need ${money(OFFERING)} denarii.` : null),
        effect: (s) => fx.join(christian(s) ? 'A priest says the names over the altar, and the poor at the church door eat in their memory' : 'Black victims for the gods below, wine and milk poured into the earth, and an altar to the Manes of the men you left', fx.money(s, -OFFERING), pietas(s, 4), fx.stress(s, -8)) },
      { label: 'Push the hand away.',
        hint: (s) => `${pct(shakeOdds(s))} it is only a dream, and it passes (stress +2); otherwise it comes back night after night (stress +10, health −5). A calmer man shakes it off more easily`,
        effect: (s) => (chance(s, shakeOdds(s))
          ? fx.join('You push the hand away, and turn over, and in the morning it is only a dream', fx.stress(s, 2))
          : fx.join('You push the hand away, and the next night it is held out again, and the next', fx.stress(s, 10), fx.health(s, -5))) },
      { label: 'Send a detachment back to bury them, late as it is.',
        hidden: (s, c) => s.player.command?.province !== String(c.prov),
        blocked: (s, c) => (s.player.command?.province !== String(c.prov) ? 'You no longer command in that province.' : null),
        hint: (s) => `${loyHint(s, 5, true)}, pietas +3, stress −6${campHint(s, -RITES_SUPPLY, 0)}`,
        effect: (s) => fx.join('The detachment comes back a week later, quiet, with a list of the names it could read', loyalty(s, 5), pietas(s, 3), fx.stress(s, -6), camp(s, -RITES_SUPPLY, 0)) },
    ],
  },

  // buried them yourself, under an emperor: Tiberius' displeasure (Annals 1.62)
  burial_palatine: {
    id: 'burial_palatine', image: '📜', title: () => 'A Letter from the Palatine',
    valid: (s, c) => reigningPrinceps(s)?.id === String(c.pr),
    text: (s, c) => {
      const pr = s.people[String(c.pr)];
      return `A letter from ${pr ? shortName(pr) : 'the Princeps'}, in his own hand. He has heard that you buried the dead of ${provName(c)} with your own hands. A commander, he writes, and a man who sacrifices for Rome, should not handle the dead; and an army that has spent days among its own bones does not march the faster for it against the enemy.\n\nHe does not write what everyone on the Palatine is thinking: that a general the soldiers love is a general to be watched.`;
    },
    options: [
      { label: 'Answer that you did your duty by the dead, and would do it again.', hint: () => 'The Princeps\' opinion −6; dignitas +3, pietas +2',
        effect: (s, c) => { const pr = s.people[String(c.pr)]; if (pr) addOpinion(pr, -6, 'he defended handling the dead'); return fx.join('Your answer is short and respectful, and does not give an inch. It is read aloud in more than one senator\'s house', 'the Princeps\' opinion −6', fx.dignitas(s, 3), pietas(s, 2)); } },
      { label: 'Write humbly: the soldiers wished it, and you gave way to them.', hint: () => 'The Princeps\' opinion +6; dignitas −3 (you have put it on your own men)',
        effect: (s, c) => { const pr = s.people[String(c.pr)]; if (pr) addOpinion(pr, 6, 'he admitted his fault'); return fx.join('The answer from the Palatine is kind, and brief. The men who dug the graves hear what you wrote about them', 'the Princeps\' opinion +6', fx.dignitas(s, -3)); } },
    ],
  },

  // buried them yourself: the men remember
  burial_veterans: {
    id: 'burial_veterans', image: '🛡', title: () => 'The Men Who Dug the Graves',
    valid: (s) => s.player.inRome && !player(s).exiled,
    text: (_s, c) => `A crowd of sunburnt men is waiting in your atrium at the morning greeting: veterans of your army in ${provName(c)}, home with their discharge. They dug the graves with you after the fight with ${enemy(c)}, and they have not forgotten who cut the first turf. They have come to greet their general, and some of them, it turns out, need a patron: a plot of land, a debt, a quarrel with a neighbour.`,
    options: [
      { label: 'Take them all into your clientela, and help them settle.', hint: () => `−${money(VETERANS_COST)} denarii; clients +6, popularity +2`,
        blocked: (s) => (s.player.money < VETERANS_COST ? `You need ${money(VETERANS_COST)} denarii.` : null),
        effect: (s) => fx.join('Land is found, debts are paid, a neighbour is spoken to. They come to your door every morning now, and they vote in a body', fx.money(s, -VETERANS_COST), fx.clients(s, 6), fx.popularity(s, 2)) },
      { label: 'Greet each man by name, and feast them.', hint: () => `−${money(FEAST_COST)} denarii; clients +2, popularity +1`,
        blocked: (s) => (s.player.money < FEAST_COST ? `You need ${money(FEAST_COST)} denarii.` : null),
        effect: (s) => fx.join('A long dinner, and the old songs of the camp. Two of them stay on as your men', fx.money(s, -FEAST_COST), fx.clients(s, 2), fx.popularity(s, 1)) },
      { label: 'Thank them, and send them home.', hint: () => 'Clients +1 (an old centurion stays)',
        effect: (s) => fx.join('They go, a little disappointed. One old centurion stays behind and asks if he may come again', fx.clients(s, 1)) },
    ],
  },

  // the cenotaph: ossa inferre licebit (CIL XIII 8648)
  burial_bones: {
    id: 'burial_bones', image: '⚱', title: () => 'Ossa Inferre Licebit',
    valid: (s) => s.player.inRome && !player(s).exiled,
    text: (_s, c) => `Your cenotaph for the dead of ${provName(c)} stands by the road outside the gate, with the old words cut under their names: their bones may be brought in here. Now they have been. The next army to pass that way gathered what it found on the field where the fight with ${enemy(c)} was lost, and sent it home in chests; no one can say whose bones are whose. The families are at the tomb already.`,
    options: [
      { label: 'Lay them in the tomb with a full funeral, at your cost.', hint: () => `−${money(BONES_COST)} denarii; pietas +4, popularity +3, dignitas +1`,
        blocked: (s) => (s.player.money < BONES_COST ? `You need ${money(BONES_COST)} denarii.` : null),
        effect: (s) => fx.join('Flute-players, mourners, a pyre for the form of it, and the chests laid in the tomb by the road. The widows walk behind you', fx.money(s, -BONES_COST), pietas(s, 4), fx.popularity(s, 3), fx.dignitas(s, 1)) },
      { label: 'Pay the carriers, and let the families lay them in quietly.', hint: () => `−${money(BONES_QUIET)} denarii; pietas +1, popularity +1`,
        blocked: (s) => (s.player.money < BONES_QUIET ? `You need ${money(BONES_QUIET)} denarii.` : null),
        effect: (s) => fx.join('The families do it themselves, at dusk, and send you their thanks', fx.money(s, -BONES_QUIET), pietas(s, 1), fx.popularity(s, 1)) },
      { label: 'Leave it to the families.', hint: () => 'Popularity −2 (they say the general wanted a monument, not his dead)',
        effect: (s) => fx.join('The chests stand by the tomb for a month before someone pays to have them put inside', fx.popularity(s, -2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
