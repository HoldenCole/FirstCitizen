// Sejanus. The prefect of the Guard ruled Rome for Tiberius on Capri: men queued at his door, the Senate voted him
// statues, and his friendship was the road to office. On 18 October AD 31 a letter from Capri was read in the Senate,
// and by evening he was strangled and thrown down the Gemonian Stairs; his friends were hunted for years. The knight
// Marcus Terentius saved himself by owning the friendship proudly before the Senate (Tacitus, Annals 6.8); others
// opened their veins (Annals 5-6; Dio 58.10-11; Juvenal 10.56-107).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, player } from './util';
import { exilePlayer, sentenceWords } from './courts';
import { killPerson } from './family';
import { reigningPrinceps } from './court';
import { marked } from './hingeMarks';

export const terentiusOdds = (s: GameState) => Math.min(0.85, fx.checkChance(s, 'oratory', 10));
export const denounceCost = 10;
const sej = (s: GameState): Person | undefined => Object.values(s.people).find((p) => p.hist === 'sejanus' && p.alive);
const fell = (s: GameState) => s.year > 31 || (s.year === 31 && s.month >= 9);

/** He was there when the letter was read, or in the street that afternoon: it is not told to him again. */
const sawIt = (s: GameState) => !!marked(s, 'tib_letter');
export function seianusMonthly(s: GameState): void {
  const pc = player(s);
  // the letter from Capri is read in the Senate on 18 October 31; by evening he is dead, whatever else the month holds
  if (fell(s)) { const p = sej(s); if (p) killPerson(s, p, ', strangled in the Tullianum, his body thrown down the Gemonian Stairs'); }
  if (s.gameOver || s.pending.length || pc.exiled || !pc.senator || s.princepsId === s.playerId) return;
  // in the start of AD 19 the day itself is a scene (engine/tiberiana.ts, October), and the hunt for his friends comes after it
  // his friends are named on the benches of the House: he must be there (the scene has its words for 32 and 33 too)
  if (fell(s) && s.year <= 33 && s.player.inRome && !s.flags.sejFall && !(s.sflags.scenario === 'tiberius' && s.year === 31 && s.month < 10)) {
    s.flags.sejFall = 1;
    s.pending.push({ eventId: s.flags.sejFriend ? 'seianus_fall' : 'seianus_stairs', ctx: {} });
    return;
  }
  if (s.year >= 23 && !fell(s) && !s.flags.sejOffer && s.player.inRome && sej(s) && reigningPrinceps(s)?.hist === 'tiberius_c' && chance(s, 0.03)) {
    s.flags.sejOffer = 1;
    s.pending.push({ eventId: 'seianus_offer', ctx: {} });
  }
}

const EV: Record<string, EventDef> = {
  seianus_offer: {
    id: 'seianus_offer', image: '🛡', title: () => 'The Prefect\'s Friendship',
    valid: (s) => !!sej(s) && !fell(s),
    text: (s) => `${s.year >= 27 ? 'The emperor has gone to Capri and does not come back. Letters from the island go' : s.year === 26 ? 'The emperor has gone to Campania, to dedicate a temple, and does not come back. His letters go' : 'The emperor is tired, and does not hide it. What goes in to him and what comes out goes'} through one man: Aelius Sejanus, prefect of the Guard, who sees senators at dawn in a hall that is fuller than the Senate. His freedman lets you know that the prefect has noticed you. A word from him and the next consulship is as good as yours. A man who refuses the prefect's friendship is remembered, too.`,
    options: [
      { label: 'Join the queue at his door.', hint: () => 'Influence +5; dignitas +2; Sejanus +20; you are known as one of his friends, whatever that may come to mean',
        effect: (s) => { s.flags.sejFriend = 1; const p = sej(s); if (p) addOpinion(p, 20, 'He sought my friendship'); return fx.join('The prefect takes your hand in both of his and calls you by your first name', fx.influence(s, 5), fx.dignitas(s, 2)); } },
      { label: 'Stay away from him, politely.', hint: () => 'Influence −2 (doors close); Sejanus −15', effect: (s) => { const p = sej(s); if (p) addOpinion(p, -15, 'He kept away from me'); return fx.join('You find you are not asked to the right dinners', fx.influence(s, -2), 'Sejanus −15'); } },
    ],
  },
  seianus_fall: {
    id: 'seianus_fall', image: '🪜', title: () => 'The Gemonian Stairs',
    text: (s) => `${sawIt(s) ? 'It was three days before the crowd had finished with the body, and let the river have it.' : 'A letter from Capri, long and rambling, was read in the Senate on the eighteenth of October; at the end of it the emperor asked for Sejanus\'s arrest. By that evening he was strangled in the prison and his body thrown down the Stairs for the crowd to drag about the city.'} Now the lists are being drawn up. Everyone remembers whose hand he took in both of his.`,
    options: [
      { label: 'Own the friendship before the Senate, as Terentius did.', hint: (s) => `Oratory check ${Math.round(terentiusOdds(s) * 100)}%: you are admired and spared (dignitas +5); otherwise you are condemned: ${sentenceWords(s, 5)}`,
        effect: (s) => (chance(s, terentiusOdds(s)) ? fx.join('"I was his friend, as you all were; we honoured the man the emperor honoured." The Senate is shamed into silence, and your accusers are punished', fx.dignitas(s, 5)) : fx.join('The fathers do not want to be reminded of their own visits to his hall', exilePlayer(s, 5))) },
      { label: 'Denounce his other friends before they denounce you.', hint: () => `Dignitas −${denounceCost}; influence +3; you are safe`, effect: (s) => fx.join('You give the consuls three names. They are dead within the month. Nobody looks at you in the Senate any more', fx.dignitas(s, -denounceCost), fx.influence(s, 3)) },
      { label: 'Retire to your villa and wait.', hint: (s) => `50%: you are forgotten (stress +8); otherwise ${sentenceWords(s, 5)}`, effect: (s) => (chance(s, 0.5) ? fx.join('The purge passes your door', fx.stress(s, 8)) : fx.join('An informer remembers you', exilePlayer(s, 5))) },
    ],
  },
  seianus_stairs: {
    id: 'seianus_stairs', image: '🪜', title: () => 'The Fall of Sejanus',
    text: (s) => `${s.year > 31 ? `Sejanus has been dead ${s.year === 32 ? 'since the autumn' : 'for more than a year'}, and his friends are still being named in the Senate.` : sawIt(s) ? 'There is nothing left of Sejanus but the bases of his statues. Now his friends are being named in the Senate, one each day.' : 'Sejanus is dead, thrown down the Gemonian Stairs, and the statues voted to him last month are being pulled down and melted. Now his friends are being named in the Senate, one each day.'} An old acquaintance of yours, who went once or twice to the prefect's dawn levée, is accused this morning and looks to you.`,
    options: [
      { label: 'Speak for him.', hint: () => 'Dignitas +3; stress +5; influence −2 (the informers note your name)', effect: (s) => fx.join('You say he was a fool, not a traitor; he is exiled rather than strangled', fx.dignitas(s, 3), fx.stress(s, 5), fx.influence(s, -2)) },
      { label: 'Join the accusers.', hint: () => 'Influence +3; dignitas −3', effect: (s) => fx.join('Your voice is one of many', fx.influence(s, 3), fx.dignitas(s, -3)) },
      { label: 'Look at your shoes.', hint: () => 'Stress +2', effect: (s) => fx.join('You say nothing, and he is led away', fx.stress(s, 2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
