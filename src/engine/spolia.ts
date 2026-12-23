// The spolia opima. The rarest honour in Rome: the armour of an enemy king or chief, stripped by a Roman commander who
// had killed him with his own hand, and dedicated to Jupiter Feretrius. Romulus won them, Cossus, and Marcellus in
// 222 BC against the Gaul Viridomarus; no one else. In 29 BC Marcus Crassus killed a Bastarnian king in single combat
// and claimed them, and Octavian, who could not allow a rival such glory, found an antiquarian reason to refuse.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { reigningPrinceps } from './court';
import { chance, clamp } from './rng';
import { addOpinion, age, player, shortName } from './util';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const duelChance = (s: GameState) => fx.checkChance(s, 'martial', 12);
const yl = (s: GameState) => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);
/** From Octavian's refusal on, the honour is the Princeps' to give or keep. */
const caesarDecides = (s: GameState) => !!reigningPrinceps(s) && reigningPrinceps(s)!.id !== s.playerId;

const NO_KING = ['servile', 'aristonicus', 'spartacus', 'sertorius', 'social', 'hannibal', 'numantia', 'batavi'];
/** Foes with no king to ride out: slaves, rebels, brigands, pirates, rioters, raiders, peasant bands. */
const LEADERLESS = /rebel|brigand|pirate|rioter|raider|slave|armies|tribes|Bagaudae|Bucoli|sheikh/i;
/** "Jugurtha of Numidia" and "King Decebalus" are kings already; a people gets "a king of". */
export const kingOf = (foe: string) => (/\bking\b/i.test(foe) || / of [A-Z]/.test(foe) ? foe : `a king of ${foe}`);

export function spoliaMonthly(s: GameState): void {
  const pc = player(s);
  const cmd = s.player.command;
  if (s.flags.spoliaSeen || !cmd?.war || s.gameOver || s.pending.length || age(s, pc) > 55 || !chance(s, 0.01)) return;
  const war = s.world.wars.find((w) => w.id === cmd.war);
  // only a foe with a king or war-chief who could ride out: not slaves, rebels, Roman renegades or Hannibal
  if (!war || (war.hist && NO_KING.includes(war.hist)) || LEADERLESS.test(war.name)) return;
  s.flags.spoliaSeen = 1;
  s.pending.push({ eventId: 'spolia_challenge', ctx: { foe: war.name } });
}

/** The hundreds of years of Rome, counted from 753 BC. */
const HUNDREDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const EV: Record<string, EventDef> = {
  spolia_challenge: {
    id: 'spolia_challenge', image: '⚔', title: () => 'The King Rides Out',
    text: (s, c) => `Before the lines close, ${c.foe ? kingOf(String(c.foe)) : 'the enemy king'} rides out alone between the armies, in gilded armour, and calls for the Roman general by name. It is the old way of war, older than legions: his warriors fall silent to watch, and so do your men.\n\nIf you kill him with your own hand you may strip his armour and dedicate it to Jupiter Feretrius: the spolia opima, won by three men in ${HUNDREDS[Math.round((s.year + 753) / 100)]} hundred years.`,
    valid: (s) => !!s.player.command,
    options: [
      { label: 'Ride out and meet him.', hint: (s) => `Martial check ${pct(duelChance(s))}: you kill him (the army's loyalty +15, and you may claim the spolia opima); otherwise you are badly wounded (health −30, loyalty −10)`,
        effect: (s) => {
          const cmd = s.player.command!;
          if (fx.roll(s, duelChance(s))) { cmd.loyalty = clamp(cmd.loyalty + 15, 0, 100); s.pending.push({ eventId: 'spolia_claim', ctx: {} }); return `The two of you meet between the armies. It is over quickly. Your men roar your name, and his army breaks without a blow. You strip the gilded armour from his body yourself. (Loyalty +15)`; }
          cmd.loyalty = clamp(cmd.loyalty - 10, 0, 100);
          return fx.join('His spear takes you under the shield. Your bodyguard rides out to drag you back, and the men see their general carried from the field. (Loyalty −10)', fx.health(s, -30));
        } },
      { label: 'Send your best centurion in your place.', hint: () => 'No spolia: only a general can win them. Loyalty +3 if he wins', effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty + 3, 0, 100); return 'Your senior centurion kills the king in three strokes, and the men cheer him, not you. (Loyalty +3)'; } },
      { label: 'Ignore him: a Roman general does not duel.', hint: () => 'Loyalty −3 (the men wanted a show)', effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty - 3, 0, 100); return 'You order the trumpets. The king rides back, laughing. (Loyalty −3)'; } },
    ],
  },
  spolia_claim: {
    id: 'spolia_claim', image: '🛡', title: () => 'The Spolia Opima',
    text: (s) => (caesarDecides(s)
      ? `You write to Rome that you have killed the enemy king with your own hand, and ask to dedicate his armour to Jupiter Feretrius as Romulus did. ${shortName(reigningPrinceps(s)!)}'s answer comes back by the next courier, very gracious. His antiquarians have found that only a commander fighting under his own auspices may win the spolia opima; and the auspices, of course, are his.`
      : 'You write to the Senate that you have killed the enemy king with your own hand, and ask to dedicate his armour to Jupiter Feretrius, as Romulus and Cossus and Marcellus did. The old men read the letter twice. Nobody alive has seen it done.'),
    options: [
      { label: 'Claim the honour.', labelFn: (s) => (caesarDecides(s) ? 'Insist on your right to the honour.' : 'Carry the armour up the Capitol yourself.'),
        hint: (s) => (caesarDecides(s) ? `Caesar's opinion −30; dignitas +6 (Rome knows what you did, and what he did)` : 'Dignitas +25, popularity +8: your name beside Romulus\' for ever'),
        effect: (s) => {
          if (caesarDecides(s)) { addOpinion(reigningPrinceps(s)!, -30, 'you insisted on the spolia opima'); return fx.join('You write again, more firmly. There is no third letter. Rome talks of nothing else, quietly.', fx.dignitas(s, 6)); }
          s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} killed an enemy king with his own hand, and dedicated the spolia opima to Jupiter Feretrius.`);
          return fx.join('You climb the Capitol on foot with the gilded armour bound to an oak trunk on your shoulder, as Romulus did, and hang it in the little temple of Jupiter Feretrius. You are the fourth man ever to do it.', fx.dignitas(s, 25), fx.popularity(s, 8));
        } },
      { label: 'Yield the point gracefully.', hidden: (s) => !caesarDecides(s), blocked: (s) => (caesarDecides(s) ? null : 'The Senate will not refuse you'), hint: () => 'Caesar\'s opinion +10; dignitas +3',
        effect: (s) => { addOpinion(reigningPrinceps(s)!, 10, 'you yielded the spolia opima'); return fx.join('You write that Caesar\'s scholarship is, as always, beyond reproach. The armour goes into his temple instead of yours.', fx.dignitas(s, 3)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
