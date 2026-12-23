// A child's fever. Private religion, the kind a Roman father practised when he was afraid: a Greek physician, a
// night on Tiber Island in the temple of Aesculapius waiting for a healing dream, a vow to the god, or a search of the
// house for the curse tablet someone must have hidden there (as Germanicus's friends found under his floor).
import { ritesShut } from './riteLaw';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addRelation, age, gentes, player, shortName } from './util';
import { killPerson } from './family';
import { rel, isChristian } from './religionState';
import { pietas } from './religion';
import { rivals, headOf } from './rivalState';
import * as fx from './effects';
import { oweVow } from './vows';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const PHYSICIAN = 3_000;
const VOW = 10_000;
const kids = (s: GameState): Person[] => player(s).childrenIds.map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && age(s, p) < 12);
const dreamOdds = (s: GameState) => Math.min(0.75, 0.5 + rel(s).pietas / 400);
const kid = (s: GameState, c: Record<string, unknown>) => s.people[String(c.cid)];
/** by the bed: a man at his post abroad hears of a child's fever when it is over */
const atHome = (s: GameState): boolean => s.player.inRome && !s.player.soldier && !s.player.command && !player(s).exiled;
const he = (p: Person) => (p.gender === 'f' ? 'she' : 'he');

function outcome(s: GameState, c: Record<string, unknown>, odds: number, saved: string, extra = ''): string {
  const k = kid(s, c);
  if (chance(s, odds)) return fx.join(`On the seventh day the fever breaks. ${shortName(k)} ${age(s, k) < 2 ? 'takes the breast, and then screams until the whole house is in tears for joy' : 'asks for bread'}. ${saved}`, extra);
  killPerson(s, k, ' of a fever', true);
  return fx.join(`On the seventh night ${shortName(k)} stops breathing. The house is filled with the sound of the women mourning`, fx.stress(s, 12), extra);
}

const EV: Record<string, EventDef> = {
  kin_fever: {
    id: 'kin_fever', image: '🕯', title: (s, c) => `${shortName(kid(s, c))} Has a Fever`,
    weight: (s) => (kids(s).length && atHome(s) ? 0.5 : 0),
    cooldown: 60,
    ctx: (s) => { const k = kids(s); return k.length ? { cid: pick(s, k).id } : undefined; },
    valid: (s, c) => !!kid(s, c)?.alive && atHome(s),
    text: (s, c) => { const k = kid(s, c); return `${shortName(k)}, ${age(s, k) < 1 ? 'not yet a year old' : `aged ${age(s, k)}`}, has had a fever for three days, and it is getting worse, not better. ${he(k)[0].toUpperCase() + he(k).slice(1)} ${age(s, k) < 2 ? 'will not take the breast, and has stopped crying, which is worse' : 'no longer knows the nurse'}. The household goes about on tiptoe and looks at you to see what you will do.`; },
    options: [
      { label: 'Send for the best Greek physician in Rome.', hint: () => `−${PHYSICIAN.toLocaleString()} denarii; ${pct(0.75)} the child lives; otherwise the child dies (stress +12)`,
        blocked: (s) => (s.player.money < PHYSICIAN ? 'You cannot pay a physician.' : null),
        effect: (s, c) => outcome(s, c, 0.75, 'The Greek takes his fee and his credit', fx.money(s, -PHYSICIAN)) },
      { label: 'Carry the child to Tiber Island and sleep in the god’s temple.', labelFn: (s) => (isChristian(s) ? 'Keep vigil all night at the shrine of the martyrs.' : 'Carry the child to Tiber Island and sleep in the god’s temple.'),
        blocked: (s) => (isChristian(s) ? null : ritesShut(s)), hint: (s) => `Free; ${pct(dreamOdds(s))} the child lives, better the more pious you are; otherwise the child dies (stress +12); pietas +3`,
        effect: (s, c) => outcome(s, c, dreamOdds(s), isChristian(s) ? 'The bishop says it was the martyrs' : 'In the night you dreamed of a serpent, and the priests nod', pietas(s, 3)) },
      { label: 'Vow a gift to the god if the child lives.', labelFn: (s) => (isChristian(s) ? 'Vow a gift to the church if the child lives.' : 'Vow a silver offering to Aesculapius if the child lives.'),
        blocked: (s) => (isChristian(s) ? null : ritesShut(s)), hint: () => `${pct(0.65)} the child lives; if so, you owe ${VOW.toLocaleString()} denarii within a year (pietas +5 when you pay; a broken vow is remembered); otherwise the child dies (stress +12)`,
        effect: (s, c) => {
          const out = outcome(s, c, 0.65, 'The god has done his part');
          if (!kid(s, c).alive) return out;
          oweVow(s, VOW, isChristian(s) ? 'the church' : 'Aesculapius', kid(s, c).id);
          return fx.join(out, `you owe ${VOW.toLocaleString()} denarii within the year`);
        } },
      { label: 'Search the house for a curse, and name who put it there.', hint: () => `${pct(0.6)} the child lives; otherwise the child dies (stress +12). A rival house is named: their relation −15; 40% Rome believes you (their head's dignitas −10), otherwise your dignitas −4`,
        hidden: (s) => !rivals(s).length, blocked: (s) => (rivals(s).length ? null : 'You have no enemies to blame.'),
        effect: (s, c) => {
          const r = pick(s, rivals(s)); const f = s.families[r.famId]; const h = headOf(s, f);
          addRelation(s, f.id, -15);
          const believed = chance(s, 0.4) && !!h;
          const blame = believed && h ? fx.join(`Under the threshold your slaves find a lead tablet with ${shortName(kid(s, c))}'s name, nailed through. You name the ${gentes(f.nomen)}, and Rome believes it`, `${shortName(h)}'s dignitas −10`, `the ${gentes(f.nomen)} −15`) : fx.join(`You accuse the ${gentes(f.nomen)} of witchcraft. No one believes you`, fx.dignitas(s, -4), `the ${gentes(f.nomen)} −15`);
          if (h && believed) h.dignitas = Math.max(0, h.dignitas - 10);
          return fx.join(blame, outcome(s, c, 0.6, 'Whatever the tablet was, its power is broken'));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
