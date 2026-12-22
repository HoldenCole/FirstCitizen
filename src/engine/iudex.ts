// The single judge. Most Roman lawsuits were not tried before juries but sent by the praetor to one iudex, a
// senator or knight from the album, who heard the parties and gave judgment alone. Aulus Gellius, young and newly
// named, was given a suit for money with no witnesses and no documents: the plaintiff an honest man of good life,
// the defendant a known rogue. The philosopher Favorinus told him old Cato's rule, to believe the better man; the
// lawyers told him to find for the defendant. Gellius swore that the matter was not clear (non liquet), and was
// excused from judging it (Attic Nights 14.2).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, age, isPrinceps, player, shortName } from './util';
import { freshName } from './acquaintances';

export function iudexMonthly(s: GameState): void {
  const pc = player(s);
  if (isPrinceps(s)) return; // no praetor names the Princeps judge in a private suit
  if (!pc.senator || pc.traits.includes('blind') || pc.exiled || !s.player.inRome || age(s, pc) < 25 || s.year > 300 || s.gameOver || s.pending.length) return;
  if (s.flags.iudexYear && s.year - s.flags.iudexYear < 6) return;
  if (!chance(s, 0.006)) return;
  s.flags.iudexYear = s.year;
  const rogue = Object.values(s.people).find((p) => p.alive && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.playerId && p.opinion < 0 && !p.senator && age(s, p) >= 25);
  s.pending.push({ eventId: 'iudex', ctx: { honest: freshName(s), rogue: rogue?.id ?? '', rogueName: rogue ? shortName(rogue) : freshName(s) } });
}

const rogue = (s: GameState, c: Record<string, unknown>): Person | undefined => { const p = s.people[String(c.rogue ?? '')]; return p?.alive ? p : undefined; };
const rname = (s: GameState, c: Record<string, unknown>) => { const r = rogue(s, c); return r ? shortName(r) : String(c.rogueName); };

const EV: Record<string, EventDef> = {
  iudex: {
    id: 'iudex', image: '📜', title: () => 'You alone must judge',
    valid: (s) => !isPrinceps(s),
    text: (s, c) => `The praetor has named you iudex in a private suit, and there is no jury to hide behind. ${String(c.honest)}, a man of plain life whom everyone calls honest, swears that he lent ${rname(s, c)} ten thousand sesterces and was never repaid. He has no witnesses and no written bond: between friends, he says, who writes things down? ${rname(s, c)}, whom half the Forum calls a cheat, denies the whole thing with a smile and asks where the proof is. The law says the plaintiff must prove his claim. Your conscience says something else.`,
    options: [
      { label: 'Find for the honest man: believe the better of the two, as Cato taught.', labelFn: (s) => (s.year >= -183 ? 'Find for the honest man: believe the better of the two, as Cato taught.' : 'Find for the honest man: believe the better of the two.'), hint: (s, c) => `Dignitas +3, the optimates +2; ${rname(s, c)} goes away your enemy${rogue(s, c) ? ' (his opinion −15)' : ''}; the jurists mutter`,
        effect: (s, c) => { const r = rogue(s, c); if (r) addOpinion(r, -15, 'You found against him as iudex, without evidence'); return fx.join(`You give judgment for ${String(c.honest)}. ${rname(s, c)} pays, and tells everyone that a senator has found against him without a scrap of evidence.`, fx.dignitas(s, 3), fx.standing(s, 'optimates', 2), r ? `${shortName(r)}'s opinion −15` : ''); } },
      { label: 'Find for the defendant: no proof, no claim.', hint: () => 'Learning +1 from the jurists\' praise; popularity −2, for the Forum knows who was lying',
        effect: (s, c) => fx.join(`You give judgment for ${rname(s, c)}, on the law. The jurists nod. ${String(c.honest)} walks out without a word, and the story goes round of the senator who let a cheat keep his money.`, fx.improve(s, 'learning'), fx.popularity(s, -2)) },
      { label: 'Swear that the matter is not clear, and ask to be excused.', hint: () => 'Non liquet: the praetor names another judge; stress −2, and nothing is decided by you',
        effect: (s) => fx.join('You take the oath that the matter is not clear to you. The praetor sighs, excuses you, and sends the case to someone braver or more careless.', fx.stress(s, -2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
