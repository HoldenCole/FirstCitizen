// The street war. In the fifties BC Rome had no police, and politics was fought with gangs: Clodius's freedmen and
// shopkeepers from the clubs of the Subura against Milo's gladiators. They broke up assemblies, besieged houses and
// burned the Senate house. It ended in January 52 on the Via Appia near Bovillae, where the two men met by chance with
// their retinues; Milo's slaves killed Clodius at an inn. Milo was tried for it with soldiers ringing the Forum,
// Cicero lost his nerve and his speech, and Milo went into exile at Massilia, where he said he was glad, because
// otherwise he would never have tasted its mullets. When your rival's house hires a gang leader, you must answer.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { scheduleTrial, trialIs, trialWhen } from './courts';
import { enemyOf } from './rivalState';
import { chance, pick } from './rng';
import { age, player, shortName } from './util';
import * as fx from './effects';

const LEADERS = ['Sextus Fannius the Tanner', 'Decimus Lurco, called the Butcher', 'Publius Ancharius Niger', 'Quintus Titius Scaeva', 'a freedman called Damio'];
export const GLADIATORS = 8_000;
export const BRIBE = 5_000;
export const BEATS = 4;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const mine = (s: GameState) => s.flags.gang ?? 0;
const his = (s: GameState) => s.flags.gangFoe ?? 0;
export const chargeChance = (s: GameState) => fx.checkChance(s, 'oratory', 14);
export const escapeChance = (s: GameState) => fx.checkChance(s, 'martial', 10);
const lead = (s: GameState) => s.sflags.gangLead ?? 'the gang leader';

export function streetWarMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || !s.player.inRome || s.pending.length) return;
  if (s.sflags.gangLead) {
    if (s.stats.monthsPlayed - (s.flags.gangAt ?? 0) < 3) return;
    s.flags.gangAt = s.stats.monthsPlayed;
    const n = (s.flags.gangBeat ?? 0) + 1; s.flags.gangBeat = n;
    if (n % 2 === 0) s.flags.gangFoe = his(s) + 1; // his patron keeps paying
    s.pending.push({ eventId: n > BEATS ? 'street_bovillae' : 'street_beat', ctx: { line: pick(s, [0, 1, 2, 3]) } });
    return;
  }
  if (s.flags.gangWarSeen || imperialNames(s) || s.year < -70 || !pc.senator || age(s, pc) < 28 || !chance(s, 0.005)) return;
  const foe = enemyOf(s);
  if (!foe) return;
  s.flags.gangWarSeen = 1; s.flags.gangFoe = 2; s.flags.gangBeat = 0; s.flags.gangAt = s.stats.monthsPlayed;
  s.sflags.gangLead = pick(s, LEADERS); s.sflags.gangPatron = foe.id;
  s.pending.push({ eventId: 'street_start', ctx: { pid: foe.id } });
}

function end(s: GameState): void { delete s.sflags.gangLead; delete s.sflags.gangPatron; delete s.flags.gangBeat; delete s.flags.gangAt; delete s.flags.gangFoe; }
const odds = (s: GameState) => `your men ${mine(s)}, his ${his(s)}`;

const EV: Record<string, EventDef> = {
  street_start: {
    id: 'street_start', image: '🗡', title: (s) => `${lead(s).replace(/^a /, 'A ')}`,
    text: (s, c) => { const p = s.people[String(c.pid)]; return `There is a new man in the Subura: ${lead(s)}, who runs the street clubs from the Argiletum to the Esquiline gate, and who is paid, everyone knows, by ${p ? shortName(p) : 'your enemies'}. Yesterday his men broke up your friends' meeting in the Forum with clubs and stones. Today they are outside your door, singing. There are no police in Rome. There is only what you can hire. (${odds(s)})`; },
    options: [
      { label: 'Answer force with force.', hint: () => `−${GLADIATORS.toLocaleString()} denarii; your men +1. The street war begins: every few months his men come again, and what you do decides how it ends`, blocked: (s) => (s.player.money < GLADIATORS ? 'Not enough money' : null),
        effect: (s) => { s.flags.gang = mine(s) + 1; return fx.join(fx.money(s, -GLADIATORS), 'You send your freedman to the gladiator schools at Capua; twenty men come back with him (your men +1).'); } },
      { label: 'Complain to the consuls.', hint: () => 'Dignitas +1; the consuls do nothing; the street war begins all the same', effect: (s) => fx.join('The consuls express their concern. The singing goes on.', fx.dignitas(s, 1)) },
    ],
  },
  street_beat: {
    id: 'street_beat', image: '🔥', title: () => 'The Gangs',
    text: (s, c) => `${['His men stone your litter on the Sacred Way.', 'A fire is set against the wall of your house in the night.', 'Your clients are beaten on their way to your morning door.', 'His men take the steps of the Temple of Castor and will not let your friends vote.'][Number(c.line) % 4]} ${lead(s)} is winning the streets. (${odds(s)}; ${BEATS + 1 - (s.flags.gangBeat ?? 0)} more rounds before it comes to a reckoning)`,
    options: [
      { label: 'Hire gladiators from Capua.', hint: () => `−${GLADIATORS.toLocaleString()} denarii; your men +1`, blocked: (s) => (s.player.money < GLADIATORS ? 'Not enough money' : null),
        effect: (s) => { s.flags.gang = mine(s) + 1; return fx.join(fx.money(s, -GLADIATORS), 'Twenty men with scars and short swords move into the back rooms of your house.'); } },
      { label: 'Buy off his captains.', hint: () => `−${BRIBE.toLocaleString()} denarii; his men −1`, blocked: (s) => (s.player.money < BRIBE ? 'Not enough money' : null),
        effect: (s) => { s.flags.gangFoe = Math.max(0, his(s) - 1); return fx.join(fx.money(s, -BRIBE), 'Two of his lieutenants discover that they have other business.'); } },
      { label: 'Charge him in the court for violence.', hint: (s) => `Oratory check ${pct(chargeChance(s))} (his patron bribes the jury): he is condemned and the street war ends (dignitas +6); otherwise he is acquitted, his men grow bolder (his men +1) and dignitas −2`,
        effect: (s) => { if (fx.roll(s, chargeChance(s))) { const n = lead(s); end(s); return fx.join(`${n} is condemned de vi and leaves Rome by night. His clubs go quiet.`, fx.dignitas(s, 6)); } s.flags.gangFoe = his(s) + 1; return fx.join('The jury acquits him by three votes. Men say the votes cost a hundred thousand each.', fx.dignitas(s, -2)); } },
      { label: 'Keep your head down.', hint: (s) => (his(s) > mine(s) ? 'Popularity −3, stress +4 (his men rule the street)' : 'Nothing: your men hold your street (were his the stronger: popularity −3, stress +4)'),
        effect: (s) => (his(s) > mine(s) ? fx.join('You stay at home. Rome notices.', fx.popularity(s, -3), fx.stress(s, 4)) : 'Your gladiators keep the street outside your house. His men go elsewhere.') },
    ],
  },
  street_bovillae: {
    id: 'street_bovillae', image: '⚔', title: () => 'On the Via Appia',
    text: (s) => `You are riding out to your villa along the Via Appia with your household and your men when, near Bovillae, you meet ${lead(s)} coming the other way with his. The road is narrow. Somebody throws a spear. (${odds(s)})`,
    options: [
      { labelFn: (s) => (mine(s) >= his(s) ? 'Let your men finish him.' : 'Fight your way through.'), label: 'Fight.',
        hint: (s) => (mine(s) >= his(s) ? `He dies at the inn where he takes refuge. You will stand trial for violence (de vi) ${trialWhen(s)}; popularity −4` : `Martial check ${pct(escapeChance(s))}: you break through (health −10); otherwise you are badly hurt (health −30, dignitas −5)`),
        effect: (s) => {
          const n = lead(s); const patron = s.sflags.gangPatron; const stronger = mine(s) >= his(s); end(s);
          if (stronger) {
            const foe = (patron && s.people[patron]?.alive ? s.people[patron] : undefined) ?? enemyOf(s);
            if (foe && !s.player.trial) scheduleTrial(s, { charge: 'vis', prosecutorId: foe.id, defendantId: s.playerId, playerRole: 'defendant', strength: 65 });
            return fx.join(`Your slaves drag ${n} out of the inn and kill him in the road. By night his followers carry the body into the Forum and burn it with the benches of the Senate house.`, fx.popularity(s, -4), foe ? `${shortName(foe)} charges you with violence: the trial ${trialIs(s)}.` : '');
          }
          if (fx.roll(s, escapeChance(s))) return fx.join('You cut your way through with your own sword and ride for Rome.', fx.health(s, -10));
          return fx.join('You are carried home on a door. You live; the war is lost.', fx.health(s, -30), fx.dignitas(s, -5));
        } },
      { label: 'Hold your men back, and let him pass.', hint: () => 'He lives; the war ends without a reckoning; dignitas −2', effect: (s) => { end(s); return fx.join('The two retinues pass each other with their hands on their swords. Nothing happens. Next year he is somebody else\'s problem.', fx.dignitas(s, -2)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
