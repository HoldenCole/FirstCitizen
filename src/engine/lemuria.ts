// The Lemuria. On three nights in May the restless dead walked in Roman houses. At midnight the father of the house got
// up barefoot, made a sign with his fingers to keep the ghosts off, washed his hands in spring water, and walked
// through the house throwing black beans over his shoulder without looking back, saying nine times: "With these I
// redeem me and mine." Then he clashed bronze and said nine times: "Ghosts of my fathers, go out!" (Ovid, Fasti 5.429).
// The children were meant to be asleep.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, player, shortName } from './util';
import { guardianOf } from './childState';
import { isChristian } from './religionState';
import { pietas } from './religion';
import * as fx from './effects';

export const PEEK_FRIGHT = 0.5;

/** Who walks the house: your father, or the man who stands in his place. */
const walker = (s: GameState): Person | undefined => {
  const f = s.people[player(s).fatherId ?? ''];
  return f?.alive ? f : guardianOf(s);
};
/** Someone of your house who died lately: the boy is sure it is his ghost. */
export const lateDead = (s: GameState): Person | undefined =>
  Object.values(s.people).filter((p) => !p.alive && p.familyId === s.playerFamilyId && p.id !== s.playerId && (p.deathYear ?? -9999) >= s.year - 2)
    .sort((a, b) => (b.deathYear ?? 0) - (a.deathYear ?? 0))[0];
const eligible = (s: GameState) => { const a = age(s, player(s)); return a >= 6 && a <= 13 && s.month === 4 && !isChristian(s) && s.year < 390; };

const EV: Record<string, EventDef> = {
  child_lemuria: {
    id: 'child_lemuria', image: '🫘', title: () => 'The Lemuria',
    weight: (s) => (eligible(s) && !s.flags.lemuriaSeen ? 3 : 0), cooldown: 999,
    valid: (s) => eligible(s),
    text: (s) => {
      const w = walker(s); const d = lateDead(s);
      const who = w ? (w.id === player(s).fatherId ? 'your father' : shortName(w)) : 'the master of the house';
      return `You wake in the dark. It is the middle of the night in May, the nights when the dead come back, and someone is walking barefoot through the house: ${who}. You hear water splash in a basin, then a soft rattle on the floor, and his voice, very low: "With these I redeem me and mine." Nine times. He is throwing black beans behind him, and he must not look back.${d ? `\n\nYou know whose ghost it is. ${shortName(d)} has been dead ${s.year - (d.deathYear ?? s.year) < 1 ? 'only a few months' : 'not two years'}, and you are sure ${d.gender === 'f' ? 'she' : 'he'} is in the atrium now, picking up the beans.` : ''}\n\nYou were told to sleep.`;
    },
    options: [
      { label: 'Shut your eyes tight, and say the words with him.', hint: () => 'Pietas +2; stress +2',
        effect: (s) => { s.flags.lemuriaSeen = 1; return fx.join('You say "with these I redeem me and mine" under the blanket, nine times, and then the bronze clashes and he tells the ghosts to go. In the morning there are no beans on the floor.', pietas(s, 2), fx.stress(s, 2)); } },
      { label: 'Open your eyes and look.', hint: () => `${Math.round(PEEK_FRIGHT * 100)}% you see something in the dark that you will remember all your life (stress +6, Pious); otherwise only a frightened man, and you understand something about grown men (intrigue +1, Cynical)`,
        effect: (s) => {
          s.flags.lemuriaSeen = 1;
          if (chance(s, PEEK_FRIGHT)) return fx.join('Behind him, where the beans fall, something stoops. You do not breathe until the bronze clashes.', fx.stress(s, 6), fx.addTrait(s, 'pious'));
          const w = walker(s);
          return fx.join(`It is only ${w ? shortName(w) : 'the master of the house'}, barefoot in his old tunic, his lips moving, his hand shaking as he throws the beans. He looks more afraid than you are.`, fx.improve(s, 'intrigue'), fx.addTrait(s, 'cynical'));
        } },
      { label: 'Speak to the ghost.', labelFn: (s) => { const d = lateDead(s); return d ? `Whisper to ${shortName(d)}.` : 'Speak to the ghost.'; },
        hint: () => 'Stress −4 if it is someone you loved; and you are no longer afraid of the dark (Brave)',
        blocked: (s) => (!lateDead(s) ? 'No one of your house has died lately' : null), hidden: (s) => !lateDead(s),
        effect: (s) => { s.flags.lemuriaSeen = 1; const d = lateDead(s)!; return fx.join(`You whisper into the dark that you miss ${shortName(d)}, and that ${d.gender === 'f' ? 'she' : 'he'} can stay if ${d.gender === 'f' ? 'she wants' : 'he wants'}. Nobody answers. You sleep better than you have since the funeral.`, fx.stress(s, -4), fx.addTrait(s, 'brave')); } },
    ],
  },
};
Object.assign(EVENTS, EV);
