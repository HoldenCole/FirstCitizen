// The condemnation of memory. When a hated Princeps died, the Senate could vote to erase him: his statues were thrown
// down, his name chiselled from every inscription in the empire, his coins defaced. After Domitian's murder in AD 96
// the senators "could not contain their joy: they had ladders brought and his shields and images torn down in their
// presence and smashed on the ground" (Suetonius, Domitian 23). Nero in 68, Commodus in 192 and Geta in 212 went the
// same way, and every man who had owed them a favour had his own inscriptions to look to.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, fullName, player } from './util';
import { reigningPrinceps } from './court';
import { isAmicus } from './amicusCaesaris';

export const DAMNED: Record<number, string> = { 68: 'Nero', 96: 'Domitian', 192: 'Commodus', 212: 'Geta' };

export function damnatioMonthly(s: GameState): void {
  const pc = player(s);
  const who = DAMNED[s.year];
  // in this Rome he may still be alive, or never have reigned: only when the throne has passed from him
  const pr = reigningPrinceps(s);
  if (!who || !pr || fullName(pr).includes(who) || s.flags.damnatioYear === s.year || s.era !== 'principate' || !pc.senator || pc.exiled || !s.player.inRome /* the ladders are at the Curia (R837) */ || s.princepsId === s.playerId || s.gameOver || s.pending.length || !chance(s, 0.25)) return;
  s.flags.damnatioYear = s.year;
  s.pending.push({ eventId: 'damnatio', ctx: { who } });
}

const princ = (s: GameState, d: number) => { const pr = reigningPrinceps(s); if (pr && pr.id !== s.playerId) addOpinion(pr, d); return `the new Princeps' opinion ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };

const EV: Record<string, EventDef> = {
  damnatio: {
    id: 'damnatio', image: '🔨', title: (_s, c) => `The Name of ${String(c.who)}`,
    text: (s, c) => `${String(c.who)} is dead, and the Senate has voted that he never was. Ladders are up against the Curia; his gilded shields come down and are smashed on the steps while senators who praised him a month ago cheer. Masons are going through the Forum with chisels, cutting his name out of every dedication. ${isAmicus(s) ? 'You were one of his friends: everyone knows it, and some are watching you.' : 'Over the door of the shrine your family restored stands an inscription thanking him for his help with the cost.'} The new Princeps is said to be pleased by zeal.`,
    options: [
      { label: 'Send your own masons to the inscription before anyone else does.', hint: () => 'Quiet and prudent: dignitas −1; nobody can say you kept his name',
        effect: (s, c) => fx.join(`By morning ${String(c.who)}'s name is a rough strip of fresh-cut stone in the middle of your dedication, like everyone else's.`, fx.dignitas(s, -1)) },
      { label: 'Climb a ladder yourself, in front of the Senate, and swing a hammer.', hint: () => `The new Princeps' opinion +6; the optimates +3; stress +3: you remember what you said about him in his lifetime`,
        effect: (s, c) => fx.join(`You knock the nose off a bronze ${String(c.who)} to great applause. In the evening you find you cannot quite look your secretary in the eye; he copied your panegyric.`, princ(s, 6), fx.standing(s, 'optimates', 3), fx.stress(s, 3)) },
      { label: 'Refuse: he was your Princeps, and you will not spit on the dead.', hint: () => `Dignitas −5 among the zealous; the new Princeps' opinion −8; but the soldiers who loved him remember (popularity +3)`,
        effect: (s, c) => fx.join(`When they call on you to speak against ${String(c.who)}, you say that the Senate took his favours while he lived and might at least let him lie. There is a terrible silence.`, fx.dignitas(s, -5), princ(s, -8), fx.popularity(s, 3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
