// Two imperial edicts that touched every household. In AD 212 Caracalla made all free men of the empire citizens
// (the Constitutio Antoniniana; Papyrus Giessen 40); Dio, who hated him, says the point was to make them all pay the
// inheritance tax, which he doubled to a tenth (Dio 78.9). In AD 301 Diocletian fixed the highest price of more than
// a thousand goods and wages, on pain of death; goods vanished from the markets and blood was shed over trifles until
// the law was let lapse (Lactantius, De Mortibus Persecutorum 7).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, player, shortName } from './util';
import { grantCitizenship, isCitizen } from './citizenState';
import { reigningPrinceps } from './court';
import { PROPERTY_TYPES } from '../data/world';

export const BLACK_ODDS = 0.2;
/** What the fixed prices cost a landowner over the years the edict was enforced: 8% of your money, at least 1,000. */
export const edictLoss = (s: GameState) => Math.max(1000, Math.round(Math.max(0, s.player.money) * 0.08 / 100) * 100);

export function edictsMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled || s.princepsId === s.playerId) return;
  if (s.year === 212 && !s.flags.edict212) { s.flags.edict212 = 1; s.pending.push({ eventId: 'edict_caracalla', ctx: {} }); return; }
  if (s.year === 301 && s.month >= 11 && !s.flags.edict301 && s.player.properties.some((p) => PROPERTY_TYPES[p.type]?.rural)) { s.flags.edict301 = 1; s.pending.push({ eventId: 'edict_prices', ctx: {} }); }
}

const emp = (s: GameState) => reigningPrinceps(s);
const EV: Record<string, EventDef> = {
  edict_caracalla: {
    id: 'edict_caracalla', image: '📜', title: () => 'All Free Men Are Citizens',
    text: (s) => `The edict is posted in every forum of the empire: by the grace of the emperor, every free man within its borders is a Roman citizen. ${isCitizen(s) ? 'The name you were born to is suddenly worn by Syrian boatmen and Moorish shepherds. Your lawyer points out the other clause: every new citizen now owes the tax on inheritances, which the emperor has just doubled to a tenth.' : 'You are among them: the thing your fathers petitioned for, fought for and paid for has been handed to you on a notice board.'}`,
    options: [
      { label: 'Give thanks publicly for the emperor\'s generosity.', hint: (s) => `${isCitizen(s) ? '' : 'You become a citizen; '}−500 denarii for a dedication; ${emp(s) ? `${shortName(emp(s)!)} +10` : 'dignitas +1'}`,
        blocked: (s) => (s.player.money < 500 ? 'You need 500 denarii' : null),
        effect: (s) => { const e = emp(s); if (e) addOpinion(e, 10, 'You praised my edict'); return fx.join(grantCitizenship(s, 'by the edict of Antoninus'), 'An altar to the emperor\'s generosity, with your name on the base', fx.money(s, -500), e ? `${shortName(e)} +10` : fx.dignitas(s, 1)); } },
      { label: 'Say nothing, and count what it will cost.', hint: (s) => `${isCitizen(s) ? '' : 'You become a citizen; '}stress +2`, effect: (s) => fx.join(grantCitizenship(s, 'by the edict of Antoninus'), 'Your steward redoes the sums for your heirs', fx.stress(s, 2)) },
    ],
  },
  edict_prices: {
    id: 'edict_prices', image: '⚖', title: () => 'The Edict on Maximum Prices',
    text: () => `The emperors have fixed the highest lawful price of everything from a pound of pork to a lawyer's fee, carved in stone in every city, with death for any man who sells above it. Your bailiff writes from the estates: at the new price the oil and wine will not pay for the hands that make them. The merchants are already holding their goods back, and the markets are empty.`,
    options: [
      { label: 'Sell at the lawful price.', hint: (s) => `−${edictLoss(s).toLocaleString('en-US')} denarii over the years the edict is enforced; dignitas +1`, effect: (s) => fx.join('Your oil goes to market at the price on the stone', fx.money(s, -edictLoss(s)), fx.dignitas(s, 1)) },
      { label: 'Hold your harvest back until the law lapses.', hint: () => 'Popularity −3 (the city goes hungry while your barns are full); no loss', effect: (s) => fx.join('Your barns stay locked; a crowd throws stones at your gate', fx.popularity(s, -3)) },
      { label: 'Sell quietly above the price.', hint: () => `No loss; ${Math.round(BLACK_ODDS * 100)}% an informer reports you (dignitas −6, −5,000 denarii to buy your life from the governor)`,
        effect: (s) => (chance(s, BLACK_ODDS) ? fx.join('An informer names you; the governor lets you buy your head back', fx.dignitas(s, -6), fx.money(s, -5000)) : 'Your oil goes out by night to men who pay what it is worth.') },
    ],
  },
};
Object.assign(EVENTS, EV);
