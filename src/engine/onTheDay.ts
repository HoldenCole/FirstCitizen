// What history did on its own day where the simulation's dice would do something else or nothing (round 537): Fabius named
// dictator after Trasimene, Caesar elected chief priest and carrying his land law, Mancinus handed over. Each comes once,
// only while the man it names is alive and free, and never over something the player has already made otherwise.
//
// Sources:
// - Fabius dictator after Trasimene, June 217 BC: Livy 22.8; Polybius 3.87.
// - Caesar elected Pontifex Maximus in 63 BC over Q. Catulus and P. Servilius Isauricus: Suetonius, Julius 13; Plutarch,
//   Caesar 7; Dio 37.37. (The month is not known; the game tells it in the later half of the year.)
// - Caesar's land law, 59 BC: Dio 38.1-7; Plutarch, Caesar 14; Appian, Civil Wars 2.10-12.
// - Mancinus given back to the Numantines in 136 BC, taken by the consul L. Furius Philus: Cicero, De Officiis 3.109;
//   Appian, Iberica 83; Velleius 2.1.5.
import type { GameState, Person } from './types';
import { applyWorldDeltas, lawEnacted, log, player, shortName } from './util';
import { LAWS } from '../data/laws';
import { nameDictatorOnTheDay } from './dictator';
import { holdOutcome } from './sceneDate';

const man = (s: GameState, key: string): Person | undefined => Object.values(s.people).find((p) => p.hist === key && p.alive && !p.exiled && p.id !== s.playerId);
const once = (s: GameState, k: string): boolean => { if (s.flags[`day_${k}`]) return false; s.flags[`day_${k}`] = 1; return true; };

export function onTheDayMonthly(s: GameState): void {
  if (s.gameOver || (s.era !== 'republic' && s.era !== 'crisis')) return;
  if (s.year === -217 && s.sflags.hwc_hannibal_trasimene === 'lost' && !s.sflags.dictator) {
    const f = man(s, 'fabius');
    if (f && once(s, 'fabius')) {
      nameDictatorOnTheDay(s, f);
      holdOutcome(s, [s.year, s.month], 'han_trasimene', /is named dictator for six months/); // not before the crowd has been asked (R708)
    }
  }
  if (s.year === -136 && s.month >= 5) {
    const m = Object.values(s.people).find((p) => p.alive && p.nomen === 'Hostilius' && p.cognomen === 'Mancinus' && s.flags[`handedOver_${p.id}`] !== undefined);
    // a soldier of that army stands on the guard himself (engine/clades.ts clades_mancinus_3)
    if (m && s.player.soldier?.province !== 'hispania_citerior' && once(s, 'mancinus')) log(s, `The Senate has refused the treaty of Numantia, and to free Rome of the oath it has given back the man who swore it. A priest led ${shortName(m)} to the gates of the town, stripped and with his hands tied. The Numantines would not take him.`, 'world');
  }
  if (s.year === -63 && s.month >= 7) {
    const c = man(s, 'caesar');
    const pm = s.magistrates.pontifex_maximus?.find((id) => s.people[id]?.alive);
    if (c && !pm && !s.pending.some((e) => e.eventId === 'pm_race') && once(s, 'caesarPM')) {
      s.magistrates.pontifex_maximus = [c.id];
      c.offices.push({ office: 'pontifex_maximus', year: s.year });
      log(s, `The tribes elect ${shortName(c)} Pontifex Maximus, chief priest of Rome for life, over two consulars. He had borrowed so much to buy the votes that he told his mother at the door that she would see him come home chief priest, or not at all.`, 'politics');
    }
  }
  if (s.year === -59 && s.month >= 2) {
    const c = man(s, 'caesar');
    if (c && s.magistrates.consul?.includes(c.id) && !lawEnacted(s, 'lex_agraria') && once(s, 'caesarLand')) {
      s.laws.push({ id: 'lex_agraria', enactedYear: s.year, proposerId: c.id });
      applyWorldDeltas(s, LAWS.lex_agraria.onEnact);
      const b = man(s, 'bibulus');
      // a man who was in the Forum that day has seen it (engine/bibulusConsul.ts, R543b)
      if (s.flags.hgx_bibulus) log(s, `The land law of ${shortName(c)} is carried by the tribes: public land for the poor and for Pompey's veterans.`, 'politics');
      else log(s, `${shortName(c)} cannot get his land law past the Senate, and takes it to the people.${b && s.magistrates.consul.includes(b.id) ? ` His colleague ${shortName(b)} comes down to the Forum to forbid it; his rods are broken and he is driven out.` : ''} The law is carried: public land for the poor and for Pompey's veterans. ${player(s).senator ? 'You swear to it with the rest of the Senate, as the law itself requires.' : 'Every senator must swear to it.'}`, 'politics');
    }
  }
}
