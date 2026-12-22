// The alimenta. Nerva began it and Trajan made it a system: the emperor lent money to the landowners of an Italian
// town against their estates, at about five per cent, and the interest, paid to the town for ever, fed its poor
// children each month. The bronze tablet of Veleia lists fifty-two estates pledged, with their values, and the
// 245 boys and 34 girls they fed (CIL XI 1147). The capital came to about a twelfth of the land's value; the
// lien passed to whoever inherited the land.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, log, player } from './util';
import { reigningPrinceps } from './court';
import { PROPERTY_TYPES } from '../data/world';

const RURAL = ['farm', 'olive', 'vineyard', 'latifundium'];
export const landValue = (s: GameState) => s.player.properties.filter((p) => RURAL.includes(p.type)).reduce((a, p) => a + (PROPERTY_TYPES[p.type]?.cost ?? 0), 0);
export const capital = (s: GameState) => Math.round(landValue(s) * 0.08 / 100) * 100;
export const interest = (cap: number) => Math.max(10, Math.round(cap * 0.05));

export function alimentaMonthly(s: GameState): void {
  // the lien: every January the interest goes to the town's children, from whoever holds the land
  if (s.flags.alimentaCap && s.month === 0 && s.flags.alimentaPaid !== s.year) {
    s.flags.alimentaPaid = s.year;
    const pledged = (s.sflags.alimentaLand ?? '').split(',').filter(Boolean);
    if (pledged.some((id) => s.player.properties.some((p) => p.id === id))) {
      const due = interest(s.flags.alimentaCap);
      s.player.money -= due;
      log(s, `The year's interest on the alimenta goes to the town's children: −${due.toLocaleString()} denarii.`, 'info');
    } else {
      // the pledged estates are gone: a buyer took them only with the lien struck off the price, so the capital is repaid
      s.player.money -= s.flags.alimentaCap;
      log(s, `The estates pledged to the alimenta have left your hands; the lien came off their price: −${s.flags.alimentaCap.toLocaleString()} denarii, and the town's tablet no longer bears your name.`, 'info');
      delete s.flags.alimentaCap; delete s.sflags.alimentaLand;
    }
  }
  const pc = player(s);
  if (s.flags.alimentaSeen || s.year < 98 || s.year > 235 || s.era !== 'principate' || pc.exiled || !s.player.inRome || capital(s) < 500 || s.gameOver || s.pending.length || !chance(s, 0.01)) return;
  s.flags.alimentaSeen = 1;
  s.pending.push({ eventId: 'alimenta', ctx: {} });
}

const princ = (s: GameState, d: number) => { const pr = reigningPrinceps(s); if (pr && pr.id !== s.playerId) addOpinion(pr, d); return `the Princeps' opinion ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };

const EV: Record<string, EventDef> = {
  alimenta: {
    id: 'alimenta', image: '🌾', title: () => 'Bread for the children',
    text: (s) => `The imperial procurator for the alimenta has come down to your town with a clerk and a bronze tablet still blank. The Princeps will lend ${capital(s).toLocaleString()} against your estates, about a twelfth of what they are worth; you, and whoever holds the land after you, will pay ${interest(capital(s)).toLocaleString()} a year to the town for ever, and with it the town will feed its poor boys and girls every month. Your neighbours are signing. The procurator has your name ready to cut.`,
    options: [
      { label: 'Pledge the land and take the loan.', hint: (s) => `+${capital(s).toLocaleString()} now; −${interest(capital(s)).toLocaleString()} every January, for you and your heirs; the Princeps' opinion +5, clients +4`,
        effect: (s) => { const c = capital(s); s.flags.alimentaCap = c; s.sflags.alimentaLand = s.player.properties.filter((p) => RURAL.includes(p.type)).map((p) => p.id).join(',');  return fx.join('Your estates are cut into the bronze with their names and boundaries, beside your neighbours\'. In the market the mothers know whose land feeds their children.', fx.money(s, c), `a lien of ${interest(c).toLocaleString()} a year`, princ(s, 5), fx.clients(s, 4)); } },
      { label: 'Pledge the land, and give the town the capital yourself.', hint: (s) => `No loan: the lien runs without the money (−${interest(capital(s)).toLocaleString()} a year); popularity +5, clients +8, the Princeps' opinion +8`,
        effect: (s) => { const c = capital(s); s.flags.alimentaCap = c; s.sflags.alimentaLand = s.player.properties.filter((p) => RURAL.includes(p.type)).map((p) => p.id).join(',');  return fx.join('You pledge the land and decline the emperor\'s money: the children will eat from your estates, not his. The town council votes you a statue.', `a lien of ${interest(c).toLocaleString()} a year`, fx.popularity(s, 5), fx.clients(s, 8), princ(s, 8)); } },
      { label: 'Decline: your land is not the Treasury\'s.', hint: () => 'The Princeps\' opinion −4; your neighbours think you mean', effect: (s) => fx.join('The procurator writes something on his tablet that is not your name.', princ(s, -4)) },
    ],
  },
};
Object.assign(EVENTS, EV);
