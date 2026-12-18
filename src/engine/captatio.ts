// Captatio, the hunt for legacies. A rich, childless old Roman was courted like a bride: gifts, visits, praise of his
// verses, in the hope of a line in his will (Horace and Juvenal mocked the heredipetae; Pliny was named in dozens of
// wills). Rival houses hunt the same old men. And when you are old yourself, the hunters come to your door.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, randInt } from './rng';
import { age, gentes, player, stat } from './util';
import { rivals, remember } from './rivalState';
import { freshName } from './acquaintances';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const GIFT = 3_000;
const legacy = (s: GameState) => randInt(s, 15, 50) * 1000;
/** Your chance of the main legacy: charm, and your standing. */
export const willOdds = (s: GameState, rival: boolean) => Math.min(0.7, 0.15 + stat(player(s), 'oratory') * 0.025 + stat(player(s), 'intrigue') * 0.015 - (rival ? 0.15 : 0));

export function captatioMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.pending.length || !s.player.inRome) return;
  const now = s.stats.monthsPlayed;
  if (s.sflags.captatioOf && now >= (s.flags.captatioDue ?? 1e9)) {
    s.pending.push({ eventId: 'captatio_will', ctx: { old: s.sflags.captatioOf, sum: s.flags.captatioSum ?? 40_000, rival: s.sflags.captatioRival ?? '' } });
    delete s.sflags.captatioOf; delete s.flags.captatioDue; delete s.flags.captatioSum; delete s.sflags.captatioRival;
    return;
  }
  if (s.sflags.captatioOf || now - (s.flags.captatioAt ?? -99) < 36 || !chance(s, 0.025)) return;
  const a = age(s, pc);
  if (a >= 62) { s.flags.captatioAt = now; s.pending.push({ eventId: 'captatores', ctx: { gift: Math.round(Math.max(2_000, s.player.money * 0.03) / 500) * 500 } }); return; }
  if (a < 28) return;
  s.flags.captatioAt = now;
  const r = rivals(s)[0];
  s.pending.push({ eventId: 'captatio_offer', ctx: { old: freshName(s), sum: legacy(s), rival: r && chance(s, 0.5) ? r.famId : '' } });
}

const EV: Record<string, EventDef> = {
  captatio_offer: {
    id: 'captatio_offer', image: '📜', title: () => 'An Old Man Without Heirs',
    text: (s, c) => `${String(c.old)} is old and rich, with no son and no nephew, and a cough the doctors shake their heads at. His fortune is said to be ${Number(c.sum).toLocaleString()} denarii. Every morning his atrium is full of men who have suddenly discovered his genius for verse.${c.rival ? ` The ${gentes(s.families[String(c.rival)]?.nomen ?? '')} are among them.` : ''}`,
    options: [
      { label: 'Join the hunt: gifts, visits, praise of his verses.', hint: (s, c) => `−${GIFT.toLocaleString()} denarii now; when the will is read (6–24 months), ${pct(willOdds(s, !!c.rival))} you are the heir (+${Number(c.sum).toLocaleString()}), otherwise a token. Dignitas −1 for the chase`,
        blocked: (s) => (s.player.money < GIFT ? `You need ${GIFT.toLocaleString()} denarii for the gifts` : null),
        effect: (s, c) => {
          s.sflags.captatioOf = String(c.old); s.flags.captatioSum = Number(c.sum); s.flags.captatioDue = s.stats.monthsPlayed + randInt(s, 6, 24);
          if (c.rival) s.sflags.captatioRival = String(c.rival);
          return fx.join(`You bring him a cup of Corinthian bronze, and listen to his epic on the Argonauts for two hours`, fx.money(s, -GIFT), fx.dignitas(s, -1));
        } },
      { label: 'A Roman does not hunt legacies.', hint: () => 'Dignitas +2', effect: (s) => fx.join('You let the others stand in line for him', fx.dignitas(s, 2)) },
    ],
  },
  captatio_will: {
    id: 'captatio_will', image: '⚱️', title: () => 'The Will Is Read',
    text: (_s, c) => `${String(c.old)} is dead, and his will is opened before the witnesses who sealed it. The atrium is full of men in mourning who did not know him two years ago.`,
    options: [
      { label: 'Listen for your name.', hint: (s, c) => `${pct(willOdds(s, !!c.rival))} you are the heir (+${Number(c.sum).toLocaleString()} denarii); otherwise a token of 1,000 and the Forum laughs at a hunter who came away with a spoon (dignitas −2)`,
        effect: (s, c) => {
          const rf = c.rival ? s.families[String(c.rival)] : undefined;
          if (chance(s, willOdds(s, !!rf))) {
            if (rf) remember(s, rf.id, 'You took the legacy they hunted', 'insult');
            return fx.join('"Let my heir be..." and the name is yours. The other hunters leave without speaking', fx.money(s, Number(c.sum)), rf ? `the ${gentes(rf.nomen)} will not forget it` : '');
          }
          return fx.join(rf ? `The heir is a ${gentes(rf.nomen).replace(/s$/, '')}. You are left a silver spoon and a line of verse` : 'The heir is a freedman who nursed him. You are left a silver spoon and a line of verse', fx.money(s, 1_000), fx.dignitas(s, -2));
        } },
    ],
  },
  captatores: {
    id: 'captatores', image: '🎁', title: () => 'The Hunters at Your Door',
    text: () => 'You are old, and Rome has noticed. Men you barely know send you thrushes and Chian wine, ask after your cough, and praise the speeches you gave thirty years ago. Each of them hopes to be in your will.',
    options: [
      { label: 'Accept their gifts, and promise nothing.', hint: (_s, c) => `+${Number(c.gift).toLocaleString()} denarii; dignitas −2`, effect: (s, c) => fx.join('Let them pay for the hope', fx.money(s, Number(c.gift)), fx.dignitas(s, -2)) },
      { label: 'Play them against each other for sport.', hint: (s, c) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 8))}: +${(Number(c.gift) * 2).toLocaleString()} denarii and stress −4; if they see through you, dignitas −4`,
        effect: (s, c) => (chance(s, fx.checkChance(s, 'intrigue', 8)) ? fx.join('Each believes he is the favourite, and the gifts double', fx.money(s, Number(c.gift) * 2), fx.stress(s, -4)) : fx.join('They compare notes, and the story goes round the baths', fx.dignitas(s, -4))) },
      { label: 'Drive them off. Your will is for your house.', hint: () => 'Dignitas +2; stress −3', effect: (s) => fx.join('Your porter has orders, and enjoys them', fx.dignitas(s, 2), fx.stress(s, -3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
