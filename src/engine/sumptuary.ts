// The sumptuary men. Rome passed law after law against the dinner table: the lex Fannia of 161 BC capped a feast at
// a hundred asses and forbade any fowl but one hen, not fattened; Sulla's and Lepidus' laws followed, and were
// ignored. Caesar as dictator meant his: he posted guards in the provision market to seize forbidden delicacies, and
// sometimes sent lictors and soldiers into dining rooms to carry dishes off the tables (Suetonius, Julius 43).
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { lawEnacted, player } from './util';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const FINE = 2000;
export const BRIBE = 800;
export const TELLS = 0.2;
const hideOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 8);
const caesar = (s: GameState) => s.year >= -46 && s.year <= -44 && s.people[s.sflags.dictator ?? '']?.hist === 'caesar';

export function sumptuaryMonthly(s: GameState): void {
  const pc = player(s);
  if (!(caesar(s) || lawEnacted(s, 'lex_sumptuaria')) || imperialNames(s) || !s.player.inRome || pc.exiled || s.player.money < 20_000 || s.gameOver || s.pending.length) return;
  if (s.flags.sumptuaryYear && s.year - s.flags.sumptuaryYear < 8) return;
  if (!chance(s, 0.01)) return;
  s.flags.sumptuaryYear = s.year;
  s.pending.push({ eventId: 'sumptuary_lictor', ctx: {} });
}

const EV: Record<string, EventDef> = {
  sumptuary_lictor: {
    id: 'sumptuary_lictor', image: '🐟', title: () => 'The Law at the Door',
    text: (s) => `Your guests have just reclined when the porter comes in white-faced: ${caesar(s) ? 'a lictor of the Dictator' : 'an aedile\'s men'} at the door, with soldiers, asking to see what is being served. In the kitchen a mullet worth more than a farmhand sits on its silver dish beside the fattened thrushes, and the law says one hen, not fattened. Your guests have gone very quiet. One of them, you notice, is smiling.`,
    options: [
      { label: 'Have the fish carried out the back while you keep them talking.', hint: (s) => `Intrigue check (${pct(hideOdds(s))}): the dinner is saved and the guests delighted (popularity +2); or they find it (fine −${FINE}, dignitas −3)`,
        effect: (s) => {
          if (fx.roll(s, hideOdds(s))) return fx.join('You show the lictor round the kitchen yourself, discussing the price of beans, while the mullet leaves over the garden wall in a slave\'s arms. It comes back for the second course to applause.', fx.popularity(s, 2));
          return fx.join('A soldier opens the wrong cupboard. The mullet is carried out through the dining room on its dish, like a captive in a triumph.', fx.money(s, -FINE), fx.dignitas(s, -3));
        } },
      { label: `Pay the lictor to see nothing (${BRIBE}).`, hint: () => `−${BRIBE}; ${pct(TELLS)} he reports you anyway: dignitas −4`,
        blocked: (s) => (s.player.money < BRIBE ? `You need ${BRIBE} denarii.` : null),
        effect: (s) => {
          if (fx.roll(s, TELLS)) return fx.join('He takes the purse, and the next day reports you anyway, and the purse too.', fx.money(s, -BRIBE), fx.dignitas(s, -4));
          return fx.join('A purse changes hands at the door, and the lictor discovers that the house smells only of turnips.', fx.money(s, -BRIBE));
        } },
      { label: 'Serve turnips, as Cato did, and send the mullet to the soldiers.', labelFn: (s) => (s.year >= -194 ? 'Serve turnips, as Cato did, and send the mullet to the soldiers.' : 'Serve turnips, and send the mullet to the soldiers.'), hint: () => 'The guests sulk (popularity −1); the optimates +3, dignitas +2, stress +2',
        effect: (s) => fx.join('Turnips, beans, a hard cheese and a sour wine; your guests eat in silence and leave early. The story goes round that you live like the old Romans.', fx.popularity(s, -1), fx.standing(s, 'optimates', 3), fx.dignitas(s, 2), fx.stress(s, 2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
