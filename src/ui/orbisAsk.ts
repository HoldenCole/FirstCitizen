// "What is this?" on the map of the known world (R775): what each part of that page answers. The window that says it, and how it is
// asked, are those of the wars (ui/conquestAsk.tsx). Nothing here tells what anyone means to do.
import type { Answer, Table } from './conquestAsk';
import { bandsOf, besieged, fullAt, hostAt, income, KEPT, land, landsOf, midOf, mostHosts, nameOf, oddsOf, seatOf, townOf, wayTo, worthOf, type Host, type Orbis } from '../engine/conquest/orbis';
import { GIFTS, GROUND, pct, surname, TRICKS } from './conquestKit';

const n = (x: number, a: string, b = `${a}s`): string => `${x} ${x === 1 ? a : b}`, up = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** A country: whose seat it is, or what comes of marching there, or what it is worth. */
export function landSays(o: Orbis, k: string, h?: Host): Answer {
  const l = land(o, k), x = hostAt(o, k), way = h && k !== h.at ? wayTo(o, h, k) : undefined, seat = o.realms.findIndex((q, i) => !q.fell && seatOf(o, i) === k), own = o.owner[k] === o.me, walls = l.walls ? `${n(o.garr[k], 'band')} on its walls: ${o.garr[k]} turns of hunger` : `${n(o.garr[k], 'band')} of its own, and no walls`;
  const odds = way && way !== 'move' ? oddsOf(o, way === 'sit' ? { ...h!, at: k } : h!, k) : undefined;
  const head = besieged(o, k) ? `${townOf(l)} is shut in: each turn takes a band from it` : seat === o.me ? o.realms[seat].moved ? 'This is your last seat. Lose it, and you have lost' : 'This is your seat. Lose it once, and it moves' : seat >= 0 ? `The seat of ${midOf(o, seat)}${o.realms[seat].moved ? ': take it, and they fall' : ': it moves once, and then they fall'}` : odds !== undefined ? way === 'sit' ? `First to its walls. A storm next turn has ${pct(odds)}` : way === 'land' ? `First a fight at sea, at ${pct(odds)}` : `Against ${x && x.p !== o.me ? surname(x.chief.name) : 'its own men'} the staff say ${pct(odds)}` : `${l.name}: ${l.worth} silver for every two turns that it is held`;
  return { head, more: `${up(GROUND[l.ground])}. ${walls}.${own ? ` It can hold ${fullAt(o, k)}.` : ''}` };
}
export const orbisTable = (o: Orbis, h?: Host): Table => [
  ['.orb-at', (e) => (e.dataset.place ? landSays(o, e.dataset.place, h) : undefined)],
  ['.orb-roll li', (e) => { const i = [...e.parentElement!.children].indexOf(e), q = o.realms[i]; return !q ? undefined : q.fell ? { head: `${nameOf(o, i)}: gone from the map` } : { head: `The number is how many countries they hold: ${landsOf(o, i).length}`, more: i === o.me ? `With five you may have two armies, with ten three. Now ${mostHosts(o, i)}.` : q.moved ? 'Their seat has moved once. Take it again, and they are gone.' : 'Their seat can move once more.' }; }],
  ['.cq-date', () => ({ head: 'A turn is a season, and there is no last one', more: 'It ends when your last seat falls, or all of theirs.' })],
  ['.cq-top .cq-count', (e) => { const i = [...e.parentElement!.querySelectorAll('.cq-count')].indexOf(e), r = o.realms[o.me], more = Math.floor(Math.max(0, bandsOf(o, o.me) - KEPT) / 2);
    return i === 0 ? { head: `Your countries are worth ${worthOf(o, o.me)}: half of that, and 2 more`, more: more ? `Bands beyond ${KEPT} cost you ${more} a turn. In all ${income(o, o.me)}.` : `More than ${KEPT} bands would cost silver each turn.` } : i === 1 ? { head: 'With as many ships as they have, you land unopposed', more: 'With fewer you must win a fight at sea first.' } : r.trick ? { head: `${TRICKS[r.trick][0]}: ${TRICKS[r.trick][1]}`, more: 'You hold one at a time.' } : undefined; }],
  ['.cq-men', () => ({ head: 'How many men in a hundred are left in this band' })],
  ['.cq-chief', () => (h ? { head: `${h.chief.name}: at no health he is dead`, more: `He has ${Math.round(h.chief.health)} of 100.${h.chief.gift ? ` ${up(GIFTS[h.chief.gift])}.` : ''}` } : undefined)],
  ['.cq-band', () => ({ head: 'A band: about a legion\'s tenth part, or a tribe' })],
  ['.fg-verb', (e) => { const t = e.textContent ?? ''; return /Storm the walls/.test(t) ? { head: 'A storm costs many men, and hunger only time' } : /March to its walls/.test(t) ? { head: 'He camps there. Each turn the town loses a band' } : /Fight at sea and land/.test(t) ? { head: 'Two fights: the ships first, and then the shore' } : /Attack/.test(t) ? { head: 'The number is what the staff think of a common battle', more: 'Fought well, a battle beats it.' } : /March there/.test(t) ? { head: 'An army marches once in a turn' } : /Another band/.test(t) ? { head: 'More bands on the walls, and hunger takes longer' } : /Raise an army/.test(t) ? { head: 'Two bands of foot, and a man to lead them' } : /Fill the ranks/.test(t) ? { head: 'New men for the thin bands, all at once' } : /Levy/.test(t) ? { head: 'Men, ships and stratagems, for silver' } : undefined; }],
  ['.cq-go', () => ({ head: 'Then each of the others moves, one after another' })],
];
