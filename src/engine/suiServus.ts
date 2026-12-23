// The man who keeps your books (review, change 4): his savings, the woman in another house, the order that he will not
// carry out, and the night when somebody offers him his freedom for yours. A slave could own nothing and marry nobody in
// law; in fact he had his savings and called her his wife, and half the shop signs of Rome belong to men who had been him.
import type { GameState, Servant } from './types';
import { EVENTS } from './events';
import { ARC_DEFS, arcOf, chose, finish, needs, onward, scenes } from './sui';
import { hasAtrium } from './house';
import { SERVANT_NAMES } from './householdState';
import { headOf, rivals } from './rivalState';
import { clamp } from './rng';
import { shortName } from './util';
import { absMonth } from './courts';
import { steady } from './intima';
import * as fx from './effects';

const K = 'servus';
const man = (s: GameState): Servant | undefined => (s.player.household ?? []).find((x) => x.id === arcOf(s, K)?.w);
const nm = (s: GameState): string => arcOf(s, K)?.n ?? 'Your steward';
/** His regard for you, if he stands on the list of the household: the years of work follow from it. */
const loyal = (s: GameState, v: number): string => { const m = man(s); if (!m) return ''; m.loyalty = clamp(m.loyalty + v, 0, 100); return `his loyalty ${v < 0 ? '−' : '+'}${Math.abs(v)}`; };
/** He came home this month or last (engine/family.ts keeps the two dates of his last absence). */
const justHome = (s: GameState): boolean => s.flags.absFrom !== undefined && (s.flags.absTo === undefined || absMonth(s) - s.flags.absTo <= 1);
const PRICE = 1400, SAVED = 400, OFFER = 3000;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const foe = (s: GameState): string => { const f = rivals(s).map((r) => s.families[r.famId]).filter((x) => x && !x.isPlayer).sort((a, b) => a.relation - b.relation)[0], h = f && headOf(s, f); return h ? shortName(h) : 'a man who does not like you'; };
/** What he owes you in his own reckoning: it decides what he does with the offer. */
const reckons = (s: GameState): number => (chose(s, K, 'bought') ? 2 : chose(s, K, 'lent') ? 1 : -2);
/** He is dead: his place on the list of the household is empty. */
const bury = (s: GameState): void => { const m = man(s); if (m) s.player.household = (s.player.household ?? []).filter((x) => x.id !== m.id); };

ARC_DEFS.push({
  key: K, place: 'rome',
  start: (s) => {
    const m = (s.player.household ?? []).filter((x) => !x.freed && !x.thief && ['dispensator', 'scriba', 'nomenclator', 'vilicus'].includes(x.role)).sort((a, b) => (a.role === 'dispensator' ? 0 : 1) - (b.role === 'dispensator' ? 0 : 1) || a.since - b.since)[0];
    if (m) return { w: m.id, ev: 'servus_chreste', n: m.name };
    const taken = new Set((s.player.household ?? []).map((x) => x.name)), names = SERVANT_NAMES.filter((x) => !taken.has(x));
    return hasAtrium(s) && s.stats.monthsPlayed > 60 ? { w: 'steward', ev: 'servus_chreste', n: names[Math.floor(steady(s.seed, s.playerId, 'steward') * names.length)] } : undefined;
  },
  holds: (s, a) => a.w === 'steward' || a.did.some((x) => ['freed', 'heard', 'soldoff'].includes(x)) || (s.player.household ?? []).some((x) => x.id === a.w),
});

Object.assign(EVENTS, scenes(K, {
  servus_chreste: {
    image: '🧮', title: () => 'What He Is Saving For',
    text: (s) => `${nm(s)}, who keeps your books, has asked for the last quarter of an hour of the day. He has never asked for any of it before. He has brought a tablet, and he goes through it as he would go through a farm.\n\nThere is a woman called Chreste. She belongs to a house on the Aventine, where she does the linen. They have been married for four years, he says, and then he corrects himself, since there is no such word for it. He has ${SAVED} denarii put by. Her mistress wants ${PRICE.toLocaleString('en-US')} denarii. At the rate at which he saves, he will be able to buy her in ten years, and he has worked out how old she will be. It is at the foot of the column, and he has underlined it.`,
    options: [
      { label: 'Buy her, and give them the room over the stables.', labelFn: () => 'Buy her, and give the two of them a room with a door.', ...needs(PRICE), hint: () => `−${PRICE.toLocaleString('en-US')} denarii; his loyalty +25`, effect: (s) => { onward(s, K, 'bought', 'servus_widow', 18); return fx.join('He checks the bill of sale for mistakes before he cries. The next morning there is a line in your accounts, in his hand: "Linen: no further cost"', fx.money(s, -PRICE), loyal(s, 25)); } },
      { label: 'Lend him the thousand that he lacks.', ...needs(PRICE - SAVED), hint: () => `−${(PRICE - SAVED).toLocaleString('en-US')} denarii now; his loyalty +12; he will pay it back, and he will be counting`, effect: (s) => { onward(s, K, 'lent', 'servus_widow', 18); return fx.join('He draws up the note himself, and puts in the interest that you had forgotten', fx.money(s, -(PRICE - SAVED)), loyal(s, 12)); } },
      { label: 'Tell him that a man with a wife looks after two households.', hint: () => 'Costs nothing; his loyalty −15; you will still trust him with everything you have', effect: (s) => { onward(s, K, 'refused', 'servus_widow', 18); return fx.join('"Yes," he says. He rubs out the column with the flat end of the stylus, from the bottom to the top. It is the last quarter of an hour that he asks for', loyal(s, -15)); } },
    ],
  },
  servus_widow: {
    image: '📜', title: () => 'An Order Not Carried Out',
    text: (s) => `A month ago you told ${nm(s)} to put a widow out of two rooms that she rents from you by the river. She was three quarters behind. You remember it because it was the only thing that you told him that day that he did not write down.\n\nShe is still there. He tells you so himself, before you have asked. "I went," he says. "She had swept. She had the key ready on the table, and three children sitting in a row on the wall, with their shoes on." He has gone rather grey. "I have entered it as my mistake. If the master would like to give me the order again, I will write it down this time."`,
    options: [
      { label: 'Say that it was a mistake, and that it was yours, and strike it out.', hint: () => '−300 denarii of rent; his loyalty +12; popularity +1', effect: (s) => { onward(s, K, 'struck', turn(s, 2), 22); return fx.join('He strikes it out. It is the straightest line in the book', fx.money(s, -300), loyal(s, 12), fx.popularity(s, 1)); } },
      { label: 'Give her until the Kalends, and send somebody else.', hint: () => '+150 denarii; his loyalty −2', effect: (s) => { onward(s, K, 'grace', turn(s, 0), 22); return fx.join('She pays the half of it. You do not ask who lent it to her. His shoes want mending all that winter', fx.money(s, 150), loyal(s, -2)); } },
      { label: 'Give him the order again.', hint: () => '+300 denarii; his loyalty −14; he will do it', effect: (s) => { onward(s, K, 'putout', turn(s, -2), 22); return fx.join('He writes it down, and reads it back to you. By the evening it is done, and there is a tick beside it', fx.money(s, 300), loyal(s, -14)); } },
    ],
  },
  servus_offer: {
    image: '👛', title: () => 'What Somebody Offered Him',
    text: (s) => `${nm(s)} puts three bags on your desk and opens them, so that you can see that they are full. There are ${OFFER.toLocaleString('en-US')} denarii. It is the most money that he has ever carried that was not yours.\n\nA man met him at the fountain. He was very civil. He comes from ${foe(s)}. For one night with your account books there would be the money, and a ship, and a magistrate at Neapolis who does not ask who has freed a man, or whether anybody has. "I said yes," says ${nm(s)}, "because if I had said no they would have asked somebody else in the house." He squares up the bags. "${chose(s, K, 'bought') ? 'Chreste says that I am to tell you I never thought about it. I did think about it. I thought about it as far as the corner.' : 'I thought about it. I have entered how long.'}"`,
    options: [
      { label: 'Free him, tonight, and let him keep the bags.', hint: () => 'Clients +2, stress −4; he is a free man, and may go where he likes', effect: (s) => { onward(s, K, 'freed', 'servus_shop', 36); const m = man(s); if (m) m.freed = true; return fx.join('You send for a lictor to touch him with the rod, and as there is none to be had at that hour you do it with a ruler, and again properly in the morning. He asks if he may finish the quarter', fx.clients(s, 2), fx.stress(s, -4), loyal(s, 20)); } },
      { label: 'Give them a book to copy. He will know what to put in it.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 7))}: influence +7; otherwise dignitas −3 when it is seen through. His loyalty +4 either way`, effect: (s) => { onward(s, K, 'falsebook', 'servus_shop', 36); const m = man(s); const ok = fx.roll(s, fx.checkChance(s, 'intrigue', 7)); if (m) m.freed = true; return fx.join(ok ? 'It is a beautiful piece of work. In it you are nearly ruined, and they lend their friends money on the strength of it' : 'It is too good. Nobody\'s accounts are as tidy as that, and they send it back to you with a compliment. You free him in the spring all the same', ok ? fx.influence(s, 7) : fx.dignitas(s, -3), loyal(s, 4)); } },
      { label: 'Thank him, take charge of the money, and say that you will remember it in your will.', hint: () => '+3,000 denarii; his loyalty −10; he has heard such things said before', effect: (s) => { onward(s, K, 'inwill', 'servus_chreste_comes', 36); return fx.join('"Under what heading?" he asks', fx.money(s, OFFER), loyal(s, -10)); } },
    ],
  },
  servus_sold: {
    image: '📖', title: () => 'Two Pages of Your Accounts',
    text: (s) => `Two pages of your accounts have been read out in the Forum, by a friend of ${foe(s)}, in a funny voice. They are the two pages that you would have chosen. People who owe you money are being very cheerful to you.\n\nThere is only one man who could have had them copied, and he has not run away. ${nm(s)} is at his desk, with his hands on it. "They gave me five hundred," he says. "It was not for the money. I should like the master to know that. ${chose(s, K, 'refused') ? 'They sold her, you see. The house on the Aventine. In the winter, to a man in Spain. I had seven hundred by then.' : 'I went by those two rooms on my way to the fountain. There is a rope-maker in them now.'}" He has entered the five hundred. It is in the book, under "Received".`,
    options: [
      { label: 'Ask him to sit down, and to tell you all of it.', hint: () => 'Dignitas −4, whatever you do, for what was read out; stress +4; he will not do it twice (his loyalty +30)', effect: (s) => { onward(s, K, 'heard', 'servus_shop', 36); return fx.join('It takes a long time, and you come into it more often than you would have thought. When it is over he asks what he is to do now, and you say that it is the end of the quarter. He opens the book', fx.dignitas(s, -4), fx.stress(s, 4), loyal(s, 30)); } },
      { label: 'Sell him, with a character that says why.', hint: () => '+500 denarii, dignitas −4; stress +2; you lose the best book-keeper that you ever had', effect: (s) => { onward(s, K, 'soldoff', 'servus_chreste_comes', 36); const m = man(s); if (m) s.player.household = (s.player.household ?? []).filter((x) => x.id !== m.id); return fx.join('He leaves the books made up to that morning. The new man cannot find the mistake in them, because there is none', fx.money(s, 500), fx.dignitas(s, -4), fx.stress(s, 2)); } },
      { label: 'Take the keys from him, and put him to counting sacks.', hint: () => 'Dignitas −4; his loyalty −10', effect: (s) => { onward(s, K, 'sacks', 'servus_chreste_comes', 36); return fx.join('He counts them. He is never wrong. He does not lift up his head when you go by, and you begin to go by another way', fx.dignitas(s, -4), loyal(s, -10)); } },
    ],
  },
  servus_shop: {
    image: '🏪', title: () => 'The Sign Over the Shop',
    text: (s) => `There is a new shop in the street of the scribes. It sells ink and tablets, and it does other people's accounts while they wait. The owner is a freedman, with ink on his cuffs, and by law he now has your name in front of his own. He has had it painted on the sign, all of it, and the painter has made the ${nm(s)} at the end a little larger than the rest.\n\n${chose(s, K, 'heard') ? 'You freed him in the end, on the day when he found an error of yours from nine years back, and it was in your favour, and he told you.' : ''} ${chose(s, K, 'bought', 'lent') ? 'Chreste is behind the counter. She has a boy with her who is learning to count, and is doing it on the customers.' : 'He keeps the second stool dusted. Nobody sits on it.'}\n\n"I have made up the last account between us," says ${nm(s)}. "I should like the patron to look it over. I make it that neither of us owes anything. But I have been wrong before."`,
    options: [
      { label: 'Read it to the end, and sign it.', hint: (s) => `Stress −5; clients +1${chose(s, K, 'lent') ? `; he pays back your ${(PRICE - SAVED).toLocaleString('en-US')} denarii` : ''}`, effect: (s) => { finish(s, K, 'signed'); const m = man(s); if (m) m.freed = true; return fx.join('It has the widow in it. It has the quarter of an hour. You sign it, and he dries the ink, and then neither of you knows quite what to do with your hands', fx.stress(s, -5), fx.clients(s, 1), chose(s, K, 'lent') ? fx.money(s, PRICE - SAVED) : ''); } },
      { label: 'Tell him that he has left something out, and buy a gross of tablets.', ...needs(150), hint: () => '−150 denarii; popularity +2, clients +1', effect: (s) => { finish(s, K, 'tablets'); const m = man(s); if (m) m.freed = true; return fx.join('You have it said in the Forum where you get them. By the summer there is a second shop', fx.money(s, -150), fx.popularity(s, 2), fx.clients(s, 1)); } },
      { label: 'Tell him that a freedman\'s name goes smaller on a sign.', hint: () => 'Dignitas +1; stress +2; he will have it painted over', effect: (s) => { finish(s, K, 'smaller'); const m = man(s); if (m) m.freed = true; return fx.join('He has it done the same day. When it rains, the old letters come through', fx.dignitas(s, 1), fx.stress(s, 2)); } },
    ],
  },
  servus_chreste_comes: {
    image: '⚱', title: () => 'A Woman at the Side Door',
    text: (s) => `There is a woman at the side door, of about forty, with red hands. She has asked for you, and not for the steward. "I am Chreste," she says, and waits, and sees that you know the name.${chose(s, K, 'refused') ? ' You had thought that she was in Spain. She was. Her master died there, and freed her, and it has taken her a year to walk back.' : ''}\n\n${chose(s, K, 'soldoff') ? `${nm(s)} is dead. It was his chest, in the winter, in the house of the man you sold him to.` : justHome(s) ? `${nm(s)} is dead. They buried him nine days ago, when you were still on the road. It was his chest.` : `You buried ${nm(s)} nine days ago. It was his chest. You signed for the wood.`} ${chose(s, K, 'inwill') ? 'He used to say that he was in your will. He used to say it as other men say that it may rain.' : 'He had got as far as nine hundred.'} "He never said that he blamed you," says Chreste. "I thought that you ought to have it from me that he did." She is not angry. She has come a long way to put down something heavy.`,
    options: [
      { label: 'Ask her in, and ask her what he was like.', hint: () => 'Stress −3, though not at once', effect: (s) => { finish(s, K, 'asked'); bury(s); return fx.join('He sang, it seems. He could not abide figs. He used to do you, giving an order. She does him doing you, there in the hall, and you both laugh, and then she goes home', fx.stress(s, -3)); } },
      { label: 'Give her what he had saved, and what you owed him.', ...needs(900), hint: () => '−900 denarii; stress −2', effect: (s) => { finish(s, K, 'paidher'); bury(s); return fx.join('She counts it. He must have taught her to. "It is right," she says, and she sounds surprised, and he is on the Via Appia now, under a small stone with a very exact date', fx.money(s, -900), fx.stress(s, -2)); } },
      { label: 'Tell her that you are sorry, and that you have people waiting.', hint: () => 'Stress +5', effect: (s) => { finish(s, K, 'waiting'); bury(s); return fx.join('You have. They have been waiting for some time. You cannot afterwards remember what any of them wanted', fx.stress(s, 5)); } },
    ],
  },
}));
/** Whether he tells you of the offer, or takes it: read before the choice is written down, so the choice comes with it. */
function turn(s: GameState, order: number): string { return reckons(s) + order >= 1 ? 'servus_offer' : 'servus_sold'; }
