// The inherited tie as a scene (R406). In the first months of a life whose house holds a friendship beyond the frontier
// (engine/tieAbroad.ts), the friend writes to the young man, in his own voice and naming the old tie, as a guest-friend
// wrote to the son of a house when the father died or the son came of age: Cicero's Diviciacus, Deiotarus' letters to
// the Romans he had served beside (Cicero, For King Deiotarus 39–41). The young man can send what his purse allows,
// answer warmly in his own hand, ask how things stand at the court, or let the letter lie.
// The friend's answer (R432) is one of three or four for each kind of friend, opened by how the letter went: a young
// kinsman commended to the house (Cicero, Letters to Friends 13 passim; Polybius 31.23–24), who comes to a soldier's
// camp or a provincial's town instead of Rome, is named and recorded (engine/exteri.ts) and comes back within two
// years with thanks, among his people's envoys (Strabo 17.1.54) or with his keep repaid; or the court's news with a
// warning, a commission to buy in Rome, a trader commended, a gift, an invitation.
import type { GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type EventOption, type Opening } from './events';
import { clamp, randInt, weightedPick } from './rng';
import { age, player } from './util';
import * as fx from './effects';
import { atWarWithRome, attitudeWord, foreignOf, foreignView, mightWord, powersNow, rulerNow } from './foreignState';
import { atSeat, POWER_DEFS, rulerIn } from '../data/powers';
import { inheritedTie, type Tie } from './tieAbroad';
import { HOST_LISTS, hostNames, hostTown } from './hospites';
import { exterKey, exterus, knowExterus, plainName } from './exteri';
import { failingHeir } from './regisMors';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;

/** The months of the game in which the letter can come (from the second month), and the month by which it comes
 *  whatever else waits. */
export const TIE_LETTER_FROM = 1;
export const TIE_LETTER_BY = 6;
/** What each answer does to the court's regard for you. */
export const TIE_GIFT_REGARD = 6;
export const TIE_WARM_REGARD = 3;
export const TIE_ASK_REGARD = 2;
export const TIE_LIE_REGARD = -5;
/** The friend's answer to the young man's letter (not to one left to lie): it comes 5–8 months after he writes, in
 *  the first quiet month, or 3 months later whatever else waits; once a life. */
export const TIE_REPLY_FROM = 5;
export const TIE_REPLY_TO = 8;
export const TIE_REPLY_WAIT = 3;
/** What the friend asks, as guest-friends asked of each other (Cicero, Letters to Friends 13 passim: a young kinsman
 *  commended to a friend's house), and what each answer does. */
export const TIE_REPLY = { lodge: 300, lodgeRegard: 5, commendRegard: 2, refuseRegard: -3 } as const;
/** The gift a young house can afford: a tenth of the purse, rounded to 50, at least 100 denarii and at most 500. */
export const tieGift = (s: GameState): number => clamp(Math.round(s.player.money / 10 / 50) * 50, 100, 500);

/** How the house came by its tie, for the voice of the letter: a forebear's service to a king, a trading partner, a
 *  soldier father's comrade, a mother's kin across the frontier. */
export function tieKind(t: Tie): 'old' | 'trade' | 'soldier' | 'kin' {
  if (t.bgs.includes('patrician') || t.bgs.includes('nobilis')) return 'old';
  if (t.bgs.includes('novus') || t.bgs.includes('plebs') || t.bgs.includes('socius')) return 'trade';
  if (t.bgs.includes('provincial')) return 'kin';
  return 'soldier';
}

const pidOf = (c: Ctx) => String(c.pid);
const writer = (c: Ctx) => String(c.name || '') || 'A secretary of the court';
const youNow = (s: GameState, c: Ctx) => foreignView(s, pidOf(c))?.you ?? 0;
const after = (s: GameState, c: Ctx, d: number) => clamp(youNow(s, c) + d, -100, 100);
const people = (c: Ctx) => POWER_DEFS[pidOf(c)]?.people ?? 'his people';
const townOf = (s: GameState, c: Ctx) => hostTown(pidOf(c), String(c.name || '') || undefined, s.year);

const OPEN: Opening[] = [
  // a forebear's service to a king
  { ok: (_s, c) => c.kind === 'old' && !!c.name, text: (s, c) => `A letter comes from ${townOf(s, c)}, sealed with a ring you do not know. "${writer(c)} to the son of a house my house has loved," it begins. "Your forebear stood by our kings when it cost him something, and the half of the token he broke with mine is in your house still. I hear you are a man now. Write to me, and let us be to each other what our fathers were."` },
  { ok: (_s, c) => c.kind === 'old' && !!c.name, text: (s, c) => `Among the morning's letters is one in a fine Greek hand from ${townOf(s, c)}. ${writer(c)} writes that he has heard of your coming of age from a Roman trader, and that he raised a cup at the news: "Your family's name is spoken at our court as it was in your grandfather's day. I would not have it forgotten in yours."` },
  { ok: (_s, c) => c.kind === 'old' && !!c.name, text: (s, c) => `Your mother brings you a letter she has kept back until you were old enough to answer it yourself. It is from ${writer(c)}, of ${townOf(s, c)}, and it speaks of the old friendship between your house and the court as if it were yesterday: "The token is broken in two, and each half is good only with the other. Send me word that yours is still kept."` },
  { ok: (_s, c) => c.kind === 'old' && !!c.name, text: (s, c) => `A slave of the court, sent the whole way from ${townOf(s, c)} with one letter, waits in your atrium until you have read it. ${writer(c)} writes: "My father wrote to your father, and his father to yours. I will not be the one who lets the line break. Write to me, and tell me what kind of man the house has made."` },
  { ok: (_s, c) => c.kind === 'old' && !!c.name, text: (s, c) => `The letter from ${townOf(s, c)} is wrapped in purple cloth and smells of the cedar chest it travelled in. ${writer(c)} writes of a dinner long ago at which a forebear of yours and one of his swore friendship over the salt and the wine: "We still keep the cup they drank from. Will the son drink from it one day?"` },
  // a trading partner
  { ok: (_s, c) => c.kind === 'trade' && !!c.name, text: (s, c) => `A ship's master puts a letter in your hand at the door: he sails in ten days and will carry an answer. It is from ${writer(c)}, ${atSeat(townOf(s, c))}, your father's partner in trade for years: "I hear the son keeps the books now. Good. Send me word whether we go on as before, and I will keep the first pick of the season's cargo for your house."` },
  { ok: (_s, c) => c.kind === 'trade' && !!c.name, text: (s, c) => `Pinned to the back of your father's accounts is a page in a foreign hand, and now a letter comes in the same hand: ${writer(c)}, ${atSeat(townOf(s, c))}, your father's old partner, asks whether the son will keep what the father agreed. "A handshake across the sea is worth what the two hands make it worth," he writes. "Mine is still out."` },
  { ok: (_s, c) => c.kind === 'trade' && !!c.name, text: (s, c) => `A trader brings you a letter wrapped in oilcloth. "${writer(c)}, ${atSeat(townOf(s, c))}, to the son of my old partner," it begins. "Your father never cheated me by a single jar, and I never cheated him. They tell me you are a man now. Is the house still trading, and will you trust me as he did?"` },
  { ok: (_s, c) => c.kind === 'trade' && !!c.name, text: (s, c) => `A letter arrives with the first ships of the season, from ${writer(c)} ${atSeat(townOf(s, c))}. It is mostly prices, as his letters to your father always were, and then, at the end: "I owe your house more than coin. If you ever need a friend in ${townOf(s, c)}, you have one. Write and tell me how you do."` },
  { ok: (_s, c) => c.kind === 'trade' && !!c.name, text: (s, c) => `Your father's old clerk brings you a letter that came by a merchant's hand. ${writer(c)}, of ${townOf(s, c)}, has heard that the son of his old friend has put on the toga of a man, and sends his greetings, a little sack of spice for your mother, and a question: will the friendship go on in the next generation?` },
  // a soldier father's comrade
  { ok: (_s, c) => c.kind === 'soldier' && !!c.name, text: (_s, c) => `A letter in rough Latin comes by way of a veteran who served on the frontier. "${writer(c)} to the son of a Roman soldier I was proud to call my friend," it begins. "I have not forgotten your father, and I will not. If his son is the man he was, write to me, and know that there is a house among ${people(c)} that is yours."` },
  { ok: (_s, c) => c.kind === 'soldier' && !!c.name, text: (_s, c) => `Your mother hands you a letter with a smile: "He writes every year. This one is for you." It is from ${writer(c)}, your father's old friend among ${people(c)}, who writes that he has heard the boy is a man now, and asks whether you will keep the friendship your father kept.` },
  { ok: (_s, c) => c.kind === 'soldier' && !!c.name, text: (_s, c) => `A veteran with one arm stops at your door on his way home to his farm, with a letter he has carried from the frontier. It is from ${writer(c)}, among ${people(c)}, your father's old friend from his soldiering days, and it is addressed "to the son of the man who pulled me out of the river."` },
  { ok: (_s, c) => c.kind === 'soldier' && !!c.name, text: (_s, c) => `A letter comes scratched on a thin wooden tablet and bound with cord, in the Latin of the camps. ${writer(c)}, among ${people(c)}, your father's old friend, has heard from a centurion that the soldier's son is grown: "Your father and I shared bread and a cloak in a bad winter. Do the Romans still keep such debts?"` },
  // a mother's kin beyond the frontier
  { ok: (_s, c) => c.kind === 'kin' && !!c.name, text: (_s, c) => `At the market a man in long sleeves asks for your house by your mother's name, not your father's, and gives you a letter from ${writer(c)}, her kinsman: "The old people still tell how she went away to marry a Roman. Come and see us one day, cousin, and bring your sons."` },
  { ok: (_s, c) => c.kind === 'kin' && !!c.name, text: (_s, c) => `Your mother weeps a little over the letter before she gives it to you. It is from her kinsman ${writer(c)}, among ${people(c)}, in a scribe's careful Latin: "Your grandmother is old and asks after you. If you ever cross the river, there is a place for you by our fire."` },
  { ok: (_s, c) => c.kind === 'kin' && !!c.name, text: (_s, c) => `A trader from across the frontier brings a letter, and a word for your mother in her own tongue. It is from ${writer(c)}, her kinsman: "Your mother's people have not forgotten her, nor her son. You are of our blood as well as Rome's. Write to us, cousin, and tell us what kind of man you are."` },
  { ok: (_s, c) => c.kind === 'kin' && !!c.name, text: (_s, c) => `Your mother's kinsman ${writer(c)} has sent a letter across the frontier, written for him by a scribe who knows Latin. He sends a ring of twisted gold, and asks after the boy he last saw at his naming feast: "Do they make a Roman of you? Remember there is a hearth among ${people(c)} where you are kin."` },
  // any tie, when no friend is named: the court itself remembers
  { ok: (_s, c) => !c.name, text: (s, c) => `A secretary passing through Rome on his master's business leaves a letter at your door from ${townOf(s, c)}: the court keeps the names of the Romans who served it well, it says, and your house is among them still. A word from the son would be remembered.` },
  { ok: (_s, c) => !c.name, text: (s, c) => `A letter comes from ${townOf(s, c)} under the seal of the court: a secretary writes, on his master's behalf, that the names of the Romans who once served the throne are kept there, yours among them, and that a word from the son would be welcome.` },
];

/** Wire into turn.ts, beside abroadMonthly: in the first months of a life with an inherited tie, the friend's letter,
 *  once. It comes in the first quiet month from the second of his life as a man (the start, or his sixteenth year for a
 *  boy), and in the sixth whatever else waits. */
export function tieLetterMonthly(s: GameState): void {
  if (s.gameOver) return;
  if (s.flags.tieLetterDone) { tieReply(s); tieDoor(s); tieTable(s); tieGuest(s); return; }
  const t = inheritedTie(s);
  const pc = player(s);
  if (!t || !pc?.alive || age(s, pc) < 16) return;
  const m = s.stats.monthsPlayed;
  if (s.flags.tieLetterFrom === undefined) {
    // a grown man met long after the start is an old save: the friend's first letter is long past
    if (m > TIE_LETTER_BY && age(s, pc) > 16) { s.flags.tieLetterDone = 1; return; }
    s.flags.tieLetterFrom = m <= TIE_LETTER_BY ? 0 : m;
  }
  const k = m - s.flags.tieLetterFrom;
  if (k > TIE_LETTER_BY) { s.flags.tieLetterDone = 1; return; }
  if (k < TIE_LETTER_FROM || (s.pending.length && k < TIE_LETTER_BY)) return;
  s.flags.tieLetterDone = 1;
  if (!stands(s, t.power)) return;
  const f = foreignView(s, t.power);
  const c: Ctx = { pid: t.power, name: t.friend ? f?.friend ?? '' : '', kind: tieKind(t) };
  c.o = rollOpening(s, 'tie_letter', OPEN, c);
  s.pending.push({ eventId: 'tie_letter', ctx: c });
}

const stands = (s: GameState, id: string) => powersNow(s).some((d) => d.id === id) && !atWarWithRome(s, id);

/** After an answer: when the friend's reply will come (flags.tieReplyAt), what the young man sent (flags.tieAns: 1 a
 *  gift, 2 a warm letter, 3 a question) and the gift's worth (flags.tieGiftSent), which his reply returns in kind. */
function awaitReply(s: GameState, ans: 1 | 2 | 3, gift = 0): void {
  // the friend's young kinsman comes to the door before the answer does (TIE_DOOR), once a life
  if (s.flags.tieDoorAt === undefined && !s.flags.tieDoorDone) s.flags.tieDoorAt = s.stats.monthsPlayed + TIE_DOOR.after;
  s.flags.tieReplyAt = s.stats.monthsPlayed + randInt(s, TIE_REPLY_FROM, TIE_REPLY_TO);
  s.flags.tieAns = ans;
  if (gift) s.flags.tieGiftSent = gift; else delete s.flags.tieGiftSent;
}
/** The friend's reply: in the first quiet month from its time, or TIE_REPLY_WAIT months later whatever waits. What he
 *  asks or offers is drawn from his kind of friend (TIE_ANSWERS), never the house's last; a young man he sends is named
 *  from his court's names when the answer is queued. */
function tieReply(s: GameState): void {
  const at = s.flags.tieReplyAt;
  if (at === undefined) return;
  const m = s.stats.monthsPlayed;
  if (m < at || (s.pending.length && m < at + TIE_REPLY_WAIT)) return;
  const c: Ctx = { ans: s.flags.tieAns ?? 2, gift: s.flags.tieGiftSent ?? 0 };
  delete s.flags.tieReplyAt; delete s.flags.tieAns; delete s.flags.tieGiftSent;
  const t = inheritedTie(s);
  if (!t || !player(s)?.alive || !stands(s, t.power)) return;
  c.pid = t.power;
  c.name = t.friend ? foreignView(s, t.power)?.friend ?? '' : '';
  c.kind = tieKind(t);
  c.far = guestPlace(s);
  // a young man of his house has come to the door and been lodged already (TIE_DOOR): the answer asks something else
  const met = !!s.flags.tieDoorMet;
  const fits = ANSWERS.filter((a) => a.kind === c.kind && (!a.ok || a.ok(s, c)) && !(met && a.set === 'guest'));
  const last = s.flags.tieAskLast;
  const pool = fits.length > 1 ? fits.filter((a) => ANSWERS.indexOf(a) !== last) : fits;
  const a = weightedPick(s, pool, (x) => (x.set === 'guest' ? 1.5 : 1)) ?? ANSWERS[0];
  s.flags.tieAskLast = ANSWERS.indexOf(a);
  c.ask = a.id;
  c.set = a.set;
  if (a.set === 'guest') c.young = youngName(s, t.power, String(c.name));
  c.o = rollOpening(s, 'tie_reply', HEADS, c);
  s.pending.push({ eventId: 'tie_reply', ctx: c });
}
const giftBack = (c: Ctx) => Number(c.gift) || 0;
const pct = (p: number) => `${Math.round(p * 100)}%`;
/** What comes back for a gift, by the kind of friend and what was sent (up to 150, up to 300, more): a friend answers a
 *  gift with one of his own, worth what he was sent (Cicero, Letters to Friends 13 passim; Polybius 31.23–24). */
const RETURN: Record<string, [string, string, string]> = {
  old: ['a pair of drinking cups of chased silver from his own table', 'a silver mixing bowl worked with a hunting scene', 'a gold ring cut with his house\'s seal'],
  trade: ['a sealed jar of the best of his season\'s cargo', 'a bale of fine cloth from his own warehouse', 'a chest of the spices his ships carry, packed in straw'],
  soldier: ['a hunting dog of his country\'s breed, with its collar', 'a sword-belt worked in bronze, such as his chiefs wear', 'a horse\'s harness with silver bosses'],
  kin: ['a cloak of the striped wool your mother\'s people weave', 'a torque of twisted silver, such as their men wear at feasts', 'a gold brooch your grandmother wore at her wedding'],
};
// What an old house friend or a trading partner sends back from his own country (consultant 33, H7: not one gold ring
// from every court), cheapest first: the horses Armenia bred for the Persian kings (Strabo 11.14.9); Mendesian perfume and the
// emeralds of the Red Sea hills (Pliny, Natural History 13.4, 37.65); Numidians who ride without bridles (Livy
// 35.11.7); the tiger-grained citrus-wood tables of the Atlas and Gaetulian purple (Natural History 13.91–96, 9.127);
// the dates and the royal balsam of Jericho (13.44, 12.111–118); the incense road (12.51–65); Pergamene parchment and
// Attalus' cloth of gold (13.70, 8.196); Pontic castoreum and the tunny of Sinope (Virgil, Georgics 1.58; Strabo
// 12.3.11); Galatian scarlet from the oak (Natural History 16.32); British hounds and baskets (Strabo 4.5.2; Martial
// 14.99); amber from the northern sea (Tacitus, Germania 45); Asturian pacers and Celtiberian steel (Natural History
// 8.166; Diodorus 5.33); Noric iron (Horace, Odes 1.16.9); Sarmatian horn-scale corselets (Pausanias 1.21.6);
// Cretan raisin wine (Natural History 14.81); Illyrian iris (13.5, 21.40).
const COURT_GIFTS: Record<string, [string, string, string]> = {
  parthia: ['a pair of silver drinking horns that end in the foreparts of winged horses', 'a length of Seric silk brought west along the caravan road', 'a gold bowl from the king\'s own workshops, a hunt chased round its rim'],
  persia: ['a pair of silver cups chased with vines', 'a length of silk from the caravans of the East', 'a silver dish on which a king on horseback hunts lions'],
  armenia: ['a cloak of the thick Armenian wool', 'a saddle and bridle mounted in silver, of Armenian work', 'a stallion from the pastures where the Armenians breed horses for kings'],
  ptolemies: ['a jar of the perfume they make at Mendes', 'a cup of Alexandrian glass cut like rock crystal', 'a gold ring set with an emerald from the mines in the hills by the Red Sea'],
  numidia: ['a lion\'s skin from the hills', 'a tusk of ivory as long as a man', 'a pair of Numidian horses that are ridden without a bridle'],
  mauri: ['a lion\'s skin from the Atlas', 'a jar of the purple dye of the Gaetulian coast', 'a table of citrus wood from the Atlas, its grain striped like a tiger\'s coat'],
  judaea: ['a basket of the great dates of Jericho', 'a jar of the oil from the olive presses of Galilee', 'a phial of the balsam that grows only in the royal gardens of Judaea'],
  nabataeans: ['a set of the thin painted bowls they make at Petra', 'a packet of frankincense from the caravans of the incense road', 'a jar of myrrh, sealed with his house\'s mark'],
  arabia_felix: ['a packet of frankincense from the trees of the Sabaeans', 'a jar of myrrh', 'a box of cinnamon brought in from across the sea'],
  india: ['a parcel of pepper', 'a length of muslin so fine it passes through a ring', 'a pearl from the southern sea'],
  seleucids: ['a jar of the wine of Laodicea', 'a set of cups of Sidonian glass', 'a robe dyed in the purple of Tyre'],
  pergamon: ['a roll of the parchment they make at Pergamon', 'a bronze statuette from the workshops of the city', 'a cloak of the cloth woven with gold that Attalus first made'],
  pontus: ['a sack of the hazelnuts of Pontus', 'a jar of the salted tunny of Sinope', 'a casket of beaver castoreum from the Pontic rivers'],
  bithynia: ['a basket of the cheeses of the Bithynian hills', 'a table of wood from the forests of Mount Olympus', 'a silver bowl worked at Nicomedia'],
  cappadocia: ['a block of the white salt of the Cappadocian lake', 'a cloak of Cappadocian goat-hair', 'a pair of horses from the Cappadocian plains'],
  galatians: ['a cloak of Galatian wool', 'a jar of the scarlet dye the Galatians gather from the oak', 'a gold torque of the old Gallic kind'],
  macedon: ['a jar of Thasian wine', 'a silver cup from the workshops of Pella', 'a horse bred in the old royal pastures'],
  carthage: ['a basket of Punic pomegranates', 'an ivory comb carved in Carthage', 'a silver bowl of Punic work, with palms and sphinxes round its rim'],
  gauls: ['a ham smoked in the Gallic way', 'a hooded cloak of the thick Gallic wool', 'a gold torque'],
  britons: ['a basket of the British weave', 'a hunting dog of the British breed, with its collar', 'a bar of British gold'],
  germans: ['a jar of the soap they use beyond the Rhine to redden their hair', 'a string of amber from the northern sea', 'a heavy gold arm-ring'],
  iberians: ['a jar of the fish sauce of New Carthage', 'a sword of Celtiberian steel', 'a pair of the Asturian horses that pace instead of trotting'],
  celts: ['a cloak of Celtic wool', 'a sword of Noric iron', 'a gold torque'],
  dacians: ['a pot of Dacian honey', 'a silver cup of Dacian work, plain and heavy', 'a gold bracelet coiled like a serpent, of the kind their nobles wear'],
  thracians: ['a jar of the wine of Maronea', 'a silver drinking horn of Thracian work', 'a pair of Thracian horses'],
  sarmatians: ['a horse-blanket of thick felt', 'a corselet of horn scales, laid like the scales of a pine cone', 'a gold plaque of a stag with its legs folded under it'],
  goths: ['a cloak lined with fur', 'a silver brooch in the shape of a bow', 'a gold neck-ring'],
  bosporus: ['a sack of Bosporan wheat', 'a jar of the salt fish of the Maeotis', 'a pair of gold earrings of Panticapaeum work'],
  palmyra: ['a jar of frankincense from the caravans', 'a length of silk brought by Palmyra\'s merchants from the Euphrates', 'a gold necklace of the heavy kind Palmyrene ladies wear in their portraits'],
  kush: ['an ostrich egg painted with red lines', 'a leopard\'s skin', 'a tusk of ivory as long as a man'],
  cretans: ['a jar of Cretan raisin wine', 'a bow of Cretan horn', 'a Cretan hound'],
  illyrians: ['a jar of the iris perfume of Illyria', 'a pair of hunting dogs', 'a silver brooch of Illyrian work'],
  caledonians: ['a deerskin', 'a hunting hound', 'a heavy bronze armlet of their work'],
};
/** The return gift: from his own country for an old house friend or a trading partner, where the court has its goods;
 *  otherwise the gifts of his kind of friendship. By the price of your gift: up to 150, up to 300, more. */
export const returnOf = (c: Ctx) => {
  const tier = giftBack(c) <= 150 ? 0 : giftBack(c) <= 300 ? 1 : 2;
  const court = ['old', 'trade'].includes(String(c.kind)) ? COURT_GIFTS[pidOf(c)] : undefined;
  return (court ?? RETURN[String(c.kind)] ?? RETURN.old)[tier];
};
/** "; his return gift +300 denarii", or "". */
const backHint = (c: Ctx) => (giftBack(c) ? `; his return gift, worth ${den(giftBack(c))}, is yours (+${giftBack(c).toLocaleString('en-US')} denarii)` : '');
const backFx = (s: GameState, c: Ctx) => (giftBack(c) ? fx.money(s, giftBack(c)) : '');

/** Where a young man sent to the house would come: to the camp of a man serving with the legions, to the town of a
 *  soldier's, provincial's or ally's house, else to Rome. Rolls no dice. */
export function guestPlace(s: GameState): 'camp' | 'town' | 'rome' {
  if (s.player.soldier || s.player.command) return 'camp';
  return ['miles', 'provincial', 'socius'].includes(s.sflags.background) ? 'town' : 'rome';
}
/** A name as a ruler's list writes it, for telling one man from another (as engine/hospites.ts compares them). */
const nameKey = (n: string) => n.replace(/ of .*$/, '').replace(/\s+[IVXL]+$/, '').toLowerCase().replace(/[^a-z]|[aeiouy]/g, '');
/** The names a young man of this court could bear: its plain names (a man history knows is a grown man in his years),
 *  never the friend's own name and never the name of the man who reigns there this year. */
export function youngNames(s: GameState, pid: string, friend: string): string[] {
  const d = POWER_DEFS[pid];
  const barred = new Set([rulerNow(s, pid), d ? rulerIn(d, s.year)?.name : undefined, friend ? plainName(friend) : undefined].filter((n): n is string => !!n).map(nameKey));
  const dated = new Set((HOST_LISTS[pid] ?? []).filter((h) => h[1] !== -9999).map((h) => h[0]));
  const plain = (HOST_LISTS[pid] ?? []).filter((h) => h[1] === -9999).map((h) => h[0]);
  return [...new Set([...plain, ...hostNames(s, pid)])].filter((n) => !dated.has(n) && !barred.has(nameKey(n)));
}
/** Name the young man: one of his court's names the house does not know yet, if there is one. Rolls the dice. */
function youngName(s: GameState, pid: string, friend: string): string {
  const all = youngNames(s, pid, friend);
  const fresh = all.filter((n) => !exterus(s, pid, n));
  const list = fresh.length ? fresh : all.length ? all : ['Dionysius', 'Apollonius', 'Menippus'].filter((n) => nameKey(n) !== nameKey(friend));
  return list[randInt(s, 0, list.length - 1)];
}
/** ", Dazas," for a named young man (an old save's pending answer has none). */
const yc = (c: Ctx) => (c.young ? `, ${c.young},` : ',');
const youngOf = (c: Ctx) => String(c.young || 'the young man');
const relOf = (c: Ctx) => (c.kind === 'old' ? 'uncle' : c.kind === 'kin' ? 'kinsman' : 'father');
/** The young man as his friend's kin: "his sister's son", "his son", "his young kinsman". */
const kinOf = (c: Ctx) => (c.kind === 'old' ? 'his sister\'s son' : c.kind === 'kin' ? 'his young kinsman' : 'his son');
/** A line on the friend's own record, so that his card names the young man (and what the house did for him). */
function noteFriend(s: GameState, c: Ctx, note: string): void {
  const friend = String(c.name || '');
  if (friend) knowExterus(s, pidOf(c), friend, /^(King|Queen) /.test(friend) ? 'king' : 'friend', { note });
}
/** "his king's envoys", "the envoys of the Gauls", "the envoys of Athens": who sends an embassy to Rome. */
const envoysOf = (s: GameState, c: Ctx) => {
  const d = POWER_DEFS[pidOf(c)];
  if (!d || d.kind === 'tribes') return `the envoys of ${people(c)}`;
  if (d.kind === 'city' || d.kind === 'league') return `the envoys of ${d.name}`;
  const dated = rulerIn(d, s.year);
  return `his ${dated?.queen && dated.name === rulerNow(s, d.id) ? 'queen' : 'king'}'s envoys`;
};
/** "his court", or "his people" for a people without a court; "at his court" or "among his people". */
const tribal = (c: Ctx) => POWER_DEFS[pidOf(c)]?.kind === 'tribes';
const courtOf = (c: Ctx) => (tribal(c) ? 'his people' : 'his court');
const atCourt = (c: Ctx) => (tribal(c) ? 'among his people' : 'at his court');

type AnswerSet = 'guest' | 'news' | 'buy' | 'trader' | 'gift' | 'invite';
interface Answer { id: string; kind: 'old' | 'trade' | 'soldier' | 'kin'; set: AnswerSet; ok?: (s: GameState, c: Ctx) => boolean; text: (s: GameState, c: Ctx) => string }
const inRome = (_s: GameState, c: Ctx) => (c.far || 'rome') === 'rome';
const farText = (c: Ctx, rome: string, camp: string, town: string) => (c.far === 'camp' ? camp : c.far === 'town' ? town : rome);
const newsOf = (s: GameState, c: Ctx) => courtNews(s, pidOf(c)) || `nothing is settled ${atSeat(townOf(s, c))} this year`;

/** What the friend's answer asks or offers, three or four for each kind of friend: a young kinsman commended to the
 *  house (Cicero, Letters to Friends 13 passim; the young man taken into a Roman house, Polybius 31.23–24), the court's
 *  news with a warning, a commission to buy in Rome, a trader commended, a gift, an invitation. A soldier's or a
 *  provincial's house is asked to take the young man in at its camp or town, not in Rome. */
const ANSWERS: Answer[] = [
  { id: 'old_guest', kind: 'old', set: 'guest', text: (_s, c) => farText(c,
    `He asks one thing of you: his sister's son${yc(c)} who is to learn Latin and see the Senate before he takes ${tribal(c) ? 'his place among the chiefs' : 'his place at court'}, will be in Rome before the year is out. Will your house take him in for a season?`,
    `He asks one thing of you: his sister's son${yc(c)} who is to take ${tribal(c) ? 'his place among the chiefs' : 'his place at court'}, would see a Roman army with his own eyes first, and will come to your camp before the year is out. Will you take him in for a season, under your eye and out of the centurions' way?`,
    `He asks one thing of you: his sister's son${yc(c)} who is to learn Latin and Roman ways before he takes ${tribal(c) ? 'his place among the chiefs' : 'his place at court'}, would be better taught in a quiet town than in the great city, and will be at your door before the year is out. Will you take him in for a season?`) },
  { id: 'old_news', kind: 'old', set: 'news', text: (s, c) => `He writes what he would not trust to an envoy: ${newsOf(s, c)}. And a warning, for your ear alone: there are men ${atCourt(c)} who say the friendship of the Romans costs more than it gives, and they are listened to. If the right men hear it first from a friend, he writes, they will hear it gently.` },
  { id: 'old_buy', kind: 'old', set: 'buy', ok: inRome, text: () => `He has a commission for a man of taste: a bronze for his hall, of the old Corinthian work, and he has sent ${den(TIE_ASK.buySent)} by the ship's master to pay for it. The dealers will cheat a foreigner, he writes; they will not cheat you.` },
  { id: 'old_invite', kind: 'old', set: 'invite', text: (_s, c) => `He asks you to come to him: ${tribal(c) ? 'the chiefs go up into the hills when the heat breaks, to hunt and feast, and a man of your house should be among their guests' : 'the court goes up into the hills when the heat breaks, to hunt and feast, and a man of your house should be among its guests'}. He knows how the Romans keep their sons busy, he writes; if you cannot come, send someone of your house with your greeting.` },
  { id: 'trade_guest', kind: 'trade', set: 'guest', text: (_s, c) => farText(c,
    `He asks one thing of you: his son${yc(c)} who comes with the spring ships to learn how Romans buy and sell, would rather learn it in an honest house. Will your house take him in for a season?`,
    `He asks one thing of you: his son${yc(c)} who is coming up with the sutlers who follow the legions, to learn how an army is fed and what it pays, will be at your camp before the year is out. Will you take him in for a season, and keep the quartermasters from fleecing him?`,
    `He asks one thing of you: his son${yc(c)} who is to learn the trade of the frontier towns, will be at your door with the next caravan. Will you take him in for a season, and show him who in your town can be trusted?`) },
  { id: 'trade_buy', kind: 'trade', set: 'buy', ok: inRome, text: () => `He sends ${den(TIE_ASK.buySent)} by the ship's master and a list in his clerk's hand: Campanian bronze lamps, good iron tools, and silver plate fit for a man who means to entertain the king's officers. Will you buy them for him and see them loaded?` },
  { id: 'trade_trader', kind: 'trade', set: 'trader', text: (_s, c) => farText(c,
    'He commends to you a trader of his house who comes to Rome with the first cargo of his own and knows no one there: will you stand by him at the harbour and in the Forum, as your father stood by his master?',
    'He commends to you a trader of his house who is bringing the first cargo of his own to the market that follows your legion and knows no one there: will you stand by him with the quartermasters, as your father stood by his master?',
    'He commends to you a trader of his house who is bringing the first cargo of his own to your town and knows no one there: will you stand by him at the market and before the magistrates, as your father stood by his master?') },
  { id: 'trade_wine', kind: 'trade', set: 'gift', text: () => `With his letter come twelve jars of the best wine of his country, under his own seal: let the son of the house drink to the friendship, he writes, or sell it if he must. At market it would fetch ${den(TIE_ASK.goods)}.` },
  { id: 'soldier_guest', kind: 'soldier', set: 'guest', text: (_s, c) => farText(c,
    `He asks one thing of you: his son${yc(c)} who wants to see the city before he takes service with the auxiliaries, will be in Rome before the year is out. Will your house take him in for a season?`,
    `He asks one thing of you: his son${yc(c)} who means to take service with the auxiliaries and would learn the drill first under a Roman's eye, will come to your camp before the year is out. Will you take him in for a season?`,
    `He asks one thing of you: his son${yc(c)} who is on his way to take service with the auxiliaries and would learn the tongue of the camps first in a Roman house, will be at your door before the year is out. Will you take him in for a season?`) },
  { id: 'soldier_horses', kind: 'soldier', set: 'gift', text: () => `With the letter comes a pair of horses of his country's breed, led the whole way by a groom who would not leave them until he saw them in your hands. At market they would fetch ${den(TIE_ASK.goods)}, and more from a man who rides.` },
  { id: 'soldier_invite', kind: 'soldier', set: 'invite', text: () => 'He asks you to come and see him: there is a bed in his house and a horse in his stable for a son of the house he owes so much, and he would show you the country where your people served beside his.' },
  { id: 'soldier_news', kind: 'soldier', set: 'news', text: (s, c) => `He writes as an old soldier writes, plainly: ${newsOf(s, c)}. And a warning he would give no stranger: the young men of the border are restless, and there is talk of raiding when the grass is high. A Roman who knew it first could say so to the right man.` },
  { id: 'kin_guest', kind: 'kin', set: 'guest', text: (_s, c) => farText(c,
    `He asks one thing of you: a young cousin of yours${yc(c)} who has never seen the city, will be in Rome before the year is out. Will your house take him in for a season?`,
    `He asks one thing of you: a young cousin of yours${yc(c)} who would see the Roman soldiers your grandmother's stories are full of, will come to your camp before the year is out. Will you take him in for a season?`,
    `He asks one thing of you: a young cousin of yours${yc(c)} who is to learn Latin and the ways of a Roman town, will be at your door before the year is out. Will you take him in for a season?`) },
  { id: 'kin_invite', kind: 'kin', set: 'invite', text: () => 'He asks you to come for the marriage of his daughter, your cousin, after the harvest: the whole kin will be there, and the old ones want to see your mother\'s son with their own eyes before they die.' },
  { id: 'kin_gift', kind: 'kin', set: 'gift', text: () => `With the letter comes a horse of the breed his people raise, under a saddle-cloth your grandmother wove: a gift from the kin, he writes, so that their cousin need not walk among the Romans. At market it would fetch ${den(TIE_ASK.goods)}.` },
  { id: 'kin_news', kind: 'kin', set: 'news', text: (s, c) => `He writes what the kin hear at the chiefs' fires: ${newsOf(s, c)}. And a warning: the young men talk of crossing to raid when the harvest is in, and some of the old ones no longer tell them no. He tells you so that a man of his blood among the Romans can see it does not end in fire.` },
];
/** The answers' ids, for the tests. */
export const TIE_ANSWERS = ANSWERS.map((a) => a.id);
const setOf = (c: Ctx) => String(c.set || 'guest');
const answerOf = (c: Ctx) => ANSWERS.find((a) => a.id === c.ask) ?? ANSWERS.find((a) => a.kind === c.kind && a.set === 'guest') ?? ANSWERS[0];

/** The numbers of each answer (what it costs, brings and does to their regard for you). */
export const TIE_ASK = {
  newsDig: 2, newsInf: 3, newsRegard: -2, keepRegard: 3, newsCheck: 8, newsGain: 300, newsLoss: 150,
  buySent: 400, buyCheck: 8, buyWin: 5, buyFee: 100, buyOver: 150, buyLoseRegard: 2, buyDealer: 1, buyRefuse: -2,
  clientRegard: 3, clientInf: 2, loan: 500, loanBack: 700, loanP: 0.75, loanWin: 3, loanLose: 1, letterRegard: 1,
  goods: 300, keepGiftRegard: 2, sellRegard: -1, passInf: 3,
  promiseRegard: 1, envoyCost: 200, envoyRegard: 4, visitCost: 400, visitRegard: 8, visitStress: -5, visitInf: -3,
} as const;
/** The young man comes back into the house's life 10–18 months after he was taken in (in the first quiet month, or 3
 *  months later whatever waits: within two years), after going home at the end of his season (6 months); what each
 *  way of coming back does. One taken in by a client writes a cooler letter; one turned away does not write. */
export const TIE_GUEST = {
  from: 10, to: 18, wait: 3, home: 6, gift: 250, coolGift: 100, regard: 3, coolRegard: 1, templeRegard: 2,
  oratory: 8, speakWin: 6, speakDig: 2, speakFail: 2, speakFailDig: -1, influence: 5, influenceRegard: 5, aloof: -1,
  debt: 450, backRegard: 4,
} as const;

/** The friend's answer opens by how your letter went: a gift answered in kind, a warm letter, a question. */
const HEADS: Opening[] = [
  { ok: (_s, c) => Number(c.ans) === 1 && giftBack(c) > 0, text: (s, c) => `${writer(c)} has answered from ${townOf(s, c)}, and your gift has done its work: with his letter comes ${returnOf(c)}, worth about ${den(giftBack(c))}.` },
  { ok: (_s, c) => Number(c.ans) === 1 && giftBack(c) > 0, text: (s, c) => `Your gift reached ${townOf(s, c)} before the winter, and ${writer(c)} answers it in kind: ${returnOf(c)}, worth about ${den(giftBack(c))}, comes with a letter in his own hand thanking the son of the house for remembering the old tie.` },
  { ok: (_s, c) => Number(c.ans) === 1 && giftBack(c) > 0, text: (s, c) => `A ship's master unloads ${returnOf(c)} at your door, worth about ${den(giftBack(c))}, and with it a letter from ${writer(c)} ${atSeat(townOf(s, c))}: a gift is answered with a gift, he writes, as your fathers taught each other.` },
  { ok: (_s, c) => Number(c.ans) === 1 && giftBack(c) > 0, text: (s, c) => `${writer(c)}'s answer comes from ${townOf(s, c)} with a servant who will not go until he has seen it opened: ${returnOf(c)}, worth about ${den(giftBack(c))}, for the house that remembered his.` },
  { ok: (_s, c) => Number(c.ans) !== 3 && !(Number(c.ans) === 1 && giftBack(c) > 0), text: (s, c) => `${writer(c)} has answered your letter from ${townOf(s, c)}. He read it twice, he says, and then read it aloud to his household.` },
  { ok: (_s, c) => Number(c.ans) !== 3 && !(Number(c.ans) === 1 && giftBack(c) > 0), text: (s, c) => `A letter comes back from ${townOf(s, c)} in ${writer(c)}'s own hand, not a secretary's: he has kept yours, he says, beside your father's.` },
  { ok: (_s, c) => Number(c.ans) !== 3 && !(Number(c.ans) === 1 && giftBack(c) > 0), text: (s, c) => `${writer(c)} writes again from ${townOf(s, c)}, at greater length than before: the son writes like the father, he says, and he is glad of it.` },
  { ok: (_s, c) => Number(c.ans) === 3, text: (s, c) => `${writer(c)} writes again from ${townOf(s, c)}, pleased that the son of the house asked how things stand there: a man who asks, he says, is a man who means to come one day.` },
  { ok: (_s, c) => Number(c.ans) === 3, text: (s, c) => `From ${townOf(s, c)} comes ${writer(c)}'s second letter, franker than the first: a man who asks about a court, he writes, deserves the truth about it.` },
  { ok: (_s, c) => Number(c.ans) === 3, text: (s, c) => `${writer(c)} answers your questions from ${townOf(s, c)} at length, and ends with a question of his own.` },
];

/** Take the young man in (lodged: under your roof for a season; else lodged with a client) and set his coming back:
 *  10–18 months on, in one of three ways if he was lodged, as a cooler letter of thanks if he was not. */
function meetGuest(s: GameState, c: Ctx, lodged: boolean): string {
  const pid = pidOf(c);
  const friend = String(c.name || '');
  const y = c.young ? String(c.young) : youngName(s, pid, friend);
  knowExterus(s, pid, y, 'guest', { of: friend ? exterKey(pid, friend) : undefined, at: lodged ? 'house' : undefined,
    note: lodged ? `lodged in your house for a season, at his ${relOf(c)}'s asking` : 'lodged with a client of your house, at your commendation' });
  noteFriend(s, c, lodged ? `${kinOf(c)} ${y} spent a season under your roof` : `${kinOf(c)} ${y} lodged with a client of your house`);
  s.sflags.tieGuest = plainName(y);
  const m = s.stats.monthsPlayed;
  s.flags.tieGuestAt = m + randInt(s, TIE_GUEST.from, TIE_GUEST.to);
  s.flags.tieGuestWay = lodged ? randInt(s, 1, 3) : 1;
  s.flags.tieGuestWarm = lodged ? 1 : 0;
  if (lodged) s.flags.tieGuestHome = m + TIE_GUEST.home; else delete s.flags.tieGuestHome;
  if (lodged) s.flags.tieTableAt = m + TIE_TABLE.after; else delete s.flags.tieTableAt;
  return y;
}

/** The young kinsman at the door (consultant review 34, "first hour": the table scene came to two lives in sixteen,
 *  only when the friend's answer happened to ask for it). Whatever the friend asks in his answer, a young man of his
 *  house comes TIE_DOOR.after months after the son's letter, on an errand of his own, and lodges where the house puts
 *  him: a guest-friend's kin lodged with his host (Cicero, Letters to Friends 13 passim; Polybius 31.23–24). Lodged
 *  under your roof, he comes to your table two months later (TIE_TABLE). Once a life; in the first quiet month from
 *  his time, or TIE_DOOR.wait months later whatever waits; only for a friend with a name. */
export const TIE_DOOR = { after: 2, wait: 2, lodge: 150, lodgeRegard: 3, commendRegard: 1, innRegard: -2 } as const;
function tieDoor(s: GameState): void {
  const at = s.flags.tieDoorAt;
  const m = s.stats.monthsPlayed;
  if (at === undefined || m < at || (s.pending.length && m < at + TIE_DOOR.wait)) return;
  delete s.flags.tieDoorAt;
  s.flags.tieDoorDone = 1;
  const t = inheritedTie(s);
  const friend = t?.friend ? foreignView(s, t.power)?.friend ?? '' : '';
  // the friend's answer came first and commended a young man the house took in: he is the guest, not another
  if (!t || !friend || !player(s)?.alive || !stands(s, t.power) || s.flags.tieGuestAt !== undefined) return;
  const c: Ctx = { pid: t.power, name: friend, kind: tieKind(t), far: guestPlace(s) };
  c.young = youngName(s, t.power, friend);
  c.o = rollOpening(s, 'tie_door', DOOR_OPEN, c);
  s.pending.push({ eventId: 'tie_door', ctx: c });
}
/** "the son of Bithys", "the sister's son of Teres", "the young kinsman of Dazas". */
const kinNoun = (c: Ctx) => (c.kind === 'old' ? 'sister\'s son' : c.kind === 'kin' ? 'young kinsman' : 'son');
/** What brings him: by the kind of friend, and where the house is (Rome, a camp, a provincial town). */
function errandOf(s: GameState, c: Ctx): string {
  const place = tribal(c) ? 'his place among the chiefs' : 'his place at court';
  if (c.kind === 'old') return farText(c, `come to Rome in the train of ${envoysOf(s, c)}, to see the Senate before he takes ${place}`, `come to see a Roman army with his own eyes before he takes ${place}`, `come to learn Latin and Roman ways in a quiet town before he takes ${place}`);
  if (c.kind === 'trade') return farText(c, 'come up from Ostia on one of his father\'s ships, to learn how the Romans buy and sell', 'come up with the sutlers who follow the legions, to learn what an army buys and what it pays', 'come with one of his father\'s caravans, to learn the trade of the frontier towns');
  if (c.kind === 'soldier') return farText(c, 'come to see the city before he takes service with the auxiliaries', 'come to learn the drill under a Roman\'s eye before he takes service with the auxiliaries', 'come to learn the tongue of the camps before he takes service with the auxiliaries');
  return farText(c, 'come all the way to Rome to see the cousin the old people talk of', 'come to see the Roman soldiers your grandmother\'s stories are full of', 'come across the frontier with the traders, to see his cousin');
}
const DOOR_OPEN: Opening[] = [
  { text: (s, c) => `${youngOf(c)}, the ${kinNoun(c)} of ${writer(c)}, is at your door. He has ${errandOf(s, c)}, and he carries his ${relOf(c)}'s greeting and a letter commending him to your house: between your houses the custom is that he lodges with you while he stays.` },
  { text: (s, c) => `A young man in ${tribal(c) ? `the dress of ${people(c)}` : 'foreign clothes'} has been waiting since morning ${farText(c, 'in your atrium', 'outside your tent', 'in your hall')}: ${youngOf(c)}, the ${kinNoun(c)} of ${writer(c)}. He has ${errandOf(s, c)}, and he asks, very correctly, whether the house that knows his ${relOf(c)} has a corner for him while he stays.` },
  { text: (s, c) => `${youngOf(c)}, the ${kinNoun(c)} of ${writer(c)}, set out before your letter reached ${townOf(s, c)}, and he is at your door before its answer. He has ${errandOf(s, c)}, and his ${relOf(c)} told him that the house of his old friend would never let him sleep at an inn.` },
];

/** The young man at your table (consultant review 33, "first hour"): two months into his season under your roof he asks,
 *  over dinner, the question he has been saving, and the house chooses what kind of host it is. Once a life; it comes in
 *  the first quiet month from then, or TIE_TABLE.wait months later whatever else waits, while he is still in the house. */
export const TIE_TABLE = { after: 2, wait: 2, teachRegard: 4, teachStress: 1, askRegard: 2, presentInf: 2, presentRegard: 5, presentDig: 1, leaveRegard: -2 } as const;
function tieTable(s: GameState): void {
  const at = s.flags.tieTableAt;
  const m = s.stats.monthsPlayed;
  if (at === undefined || m < at || (s.pending.length && m < at + TIE_TABLE.wait)) return;
  delete s.flags.tieTableAt;
  const t = inheritedTie(s);
  const name = s.sflags.tieGuest;
  const x = t && name ? exterus(s, t.power, name) : undefined;
  if (!t || !x || x.at !== 'house' || x.by !== s.playerId || !player(s)?.alive || !stands(s, t.power)) return;
  const c: Ctx = { pid: t.power, name: t.friend ? foreignView(s, t.power)?.friend ?? '' : '', kind: tieKind(t), young: x.name, place: guestPlace(s) };
  c.o = rollOpening(s, 'tie_table', TABLE_OPEN, c);
  s.pending.push({ eventId: 'tie_table', ctx: c });
}
const placeOf = (c: Ctx) => String(c.place || 'rome');
/** The great man a guest is presented to: the first man of the House, the legate, the governor on his circuit. */
const greatOf = (c: Ctx) => (placeOf(c) === 'camp' ? 'the legate in his headquarters tent' : placeOf(c) === 'town' ? 'the governor when he comes to hold his assizes' : 'the morning greeting of the first man of the House');
const TABLE_OPEN: Opening[] = [
  // Polybius 6.53 for the masks of the ancestors; 6.27–42 for the camp dug every night
  { ok: (_s, c) => placeOf(c) === 'rome', text: (_s, c) => `${youngOf(c)} has been two months under your roof. He has learned to lie on a couch to eat without looking as if he expects to be robbed, and to say "by Hercules" in the right places. Tonight, over the second cup, he asks the question he has plainly been saving: why do the Romans, who drove out their kings, bow lower to a consul than ${people(c)} bow to theirs?` },
  { ok: (_s, c) => placeOf(c) === 'rome', text: (_s, c) => `Rome has stopped frightening ${youngOf(c)}. In two months he has seen the Forum, the baths, the Circus and a great man's funeral with the masks of his ancestors walking before the bier, and tonight at dinner he wants to know who the masks were, and whether yours will walk one day.` },
  { ok: (_s, c) => placeOf(c) === 'camp', text: (_s, c) => `${youngOf(c)} has been two months in the camp with you, sleeping in your tent and eating what the legion eats. Tonight, by the fire, he asks why the soldiers dig a ditch and raise a rampart every evening when there is no enemy within three days' march.` },
  { ok: (_s, c) => placeOf(c) === 'camp', text: (_s, c) => `Two months with the legion have taught ${youngOf(c)} to march, to curse the centurions and to eat standing up. Tonight, at your fire, he asks what a soldier is paid, and why a man would sign away half his life for it.` },
  { ok: (_s, c) => placeOf(c) === 'town', text: (_s, c) => `${youngOf(c)} has been two months in your house, and the townsmen have stopped staring at his clothes. Tonight, at dinner, he asks why a town so far from Rome keeps Rome's laws and Rome's gods as carefully as if Rome were watching.` },
  { ok: (_s, c) => placeOf(c) === 'town', text: (_s, c) => `After two months under your roof ${youngOf(c)} knows every street of the town and half its gossip. Tonight, over the lamps, he asks why the men here, whose grandfathers fought Rome, now want nothing more than to be her citizens.` },
];
const WAYS = ['thanks', 'envoy', 'debt'] as const;
/** The young man goes home after his season, and comes back into the house's life in the first quiet month from his
 *  time (or TIE_GUEST.wait months later): only while the head of the house who took him in is living. */
function tieGuest(s: GameState): void {
  const t = inheritedTie(s);
  const name = s.sflags.tieGuest;
  const m = s.stats.monthsPlayed;
  if (s.flags.tieGuestHome !== undefined && m >= s.flags.tieGuestHome) {
    delete s.flags.tieGuestHome;
    const x = t && name ? exterus(s, t.power, name) : undefined;
    if (t && name && x?.at === 'house') knowExterus(s, t.power, name, 'guest', { at: 'home', note: 'went home after his season under your roof' });
  }
  const at = s.flags.tieGuestAt;
  if (at === undefined || m < at || (s.pending.length && m < at + TIE_GUEST.wait)) return;
  const way = WAYS[(s.flags.tieGuestWay ?? 1) - 1] ?? 'thanks';
  const warm = s.flags.tieGuestWarm === 1;
  delete s.flags.tieGuestAt; delete s.flags.tieGuestWay; delete s.flags.tieGuestWarm;
  const x = t && name ? exterus(s, t.power, name) : undefined;
  if (!t || !x || x.by !== s.playerId || !player(s)?.alive || !stands(s, t.power)) return;
  const c: Ctx = { pid: t.power, name: t.friend ? foreignView(s, t.power)?.friend ?? '' : '', kind: tieKind(t), young: x.name, way: warm ? way : 'thanks', warm: warm ? 1 : 0 };
  c.gift = warm ? TIE_GUEST.gift : TIE_GUEST.coolGift;
  c.r = warm ? TIE_GUEST.regard : TIE_GUEST.coolRegard;
  c.o = rollOpening(s, 'tie_guest', GUEST_OPEN, c);
  s.pending.push({ eventId: 'tie_guest', ctx: c });
}
const wayOf = (c: Ctx) => String(c.way || 'thanks');
const GUEST_OPEN: Opening[] = [
  { ok: (_s, c) => wayOf(c) === 'thanks' && Number(c.warm) === 1, text: (s, c) => `A letter comes from ${townOf(s, c)} in a hand you know: ${youngOf(c)}, the young man your house took in, writes from home to thank you, and ${courtOf(c)} thanks you with him. With the letter comes a gift worth ${den(Number(c.gift))}.` },
  { ok: (_s, c) => wayOf(c) === 'thanks' && Number(c.warm) === 1, text: (_s, c) => `${youngOf(c)} has not forgotten his season under your roof. His letter, in a Latin much improved, says his ${relOf(c)} speaks of your house at every dinner, and comes with a gift worth ${den(Number(c.gift))}.` },
  { ok: (_s, c) => wayOf(c) === 'thanks' && Number(c.warm) !== 1, text: (s, c) => `A short letter comes from ${townOf(s, c)}: ${youngOf(c)}, whom you once commended to a client's lodging, thanks your house for its trouble, politely and no more, and sends a small gift worth ${den(Number(c.gift))}.` },
  { ok: (_s, c) => wayOf(c) === 'envoy', text: (s, c) => `${youngOf(c)} has come to Rome among ${envoysOf(s, c)}, older and in better clothes, and the first Roman he writes to is you: the embassy's business will go better, he says, if a man of your house speaks for it.` },
  { ok: (_s, c) => wayOf(c) === 'envoy', text: (s, c) => `Among ${envoysOf(s, c)} who come to Rome this year is ${youngOf(c)}, the young man your house took in, and he asks to see you before they are heard: will you speak for them?` },
  { ok: (_s, c) => wayOf(c) === 'debt', text: (_s, c) => `A banker's slave brings a sealed bag and a letter: ${youngOf(c)}, back among his own people, sends what your house spent on his keep, and half as much again, "for a guest who would not be a burden".` },
  { ok: (_s, c) => wayOf(c) === 'debt', text: (s, c) => `${youngOf(c)} writes from ${townOf(s, c)} that he has come into his share of his family's lands, and that the first debt he means to pay is the one he owes your house: with the letter comes a draft on a banker for the cost of his keep, and half as much again.` },
];

/** Move the court's regard for you and say so, with its numbers. */
function moveRegard(s: GameState, c: Ctx, d: number): string {
  const f = foreignOf(s, pidOf(c));
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}
/** "Their regard for you +3 (10 → 13)". */
const regardHint = (s: GameState, c: Ctx, d: number) => `their regard for you ${sg(d)} (${num(youNow(s, c))} → ${num(after(s, c, d))})`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const NOT = 'Not this letter';
/** An option of one answer set: hidden and blocked for the others (for the bots), as engine/athens.ts does. */
const only = (set: string, o: Omit<EventOption, 'hidden'>): EventOption => ({
  ...o, hidden: (_s, c) => setOf(c) !== set,
  blocked: (s, c) => (setOf(c) !== set ? NOT : o.blocked ? o.blocked(s, c) : null),
});
const onlyWay = (way: string, o: Omit<EventOption, 'hidden'>): EventOption => ({
  ...o, hidden: (_s, c) => wayOf(c) !== way,
  blocked: (s, c) => (wayOf(c) !== way ? NOT : o.blocked ? o.blocked(s, c) : null),
});
const away = (s: GameState) => !!(s.player.soldier || s.player.command || s.player.post || s.player.staffPost);

/** What the friend's answer tells: the court's temper towards Rome, its strength, and the ruler's health (a ruler
 *  whose reign the dated list ends within three years is failing). Rolls no dice. */
export function courtNews(s: GameState, id: string): string {
  const d = POWER_DEFS[id];
  const f = foreignView(s, id);
  if (!d || !f) return '';
  const w = attitudeWord(f.attitude);
  const who = d.kind === 'tribes' ? 'the chiefs are' : 'the court is';
  const temper = `${/Rom/.test(w) ? `${who} ${w}` : `${who} ${w} towards Rome`} (attitude ${num(f.attitude)}), and their ${d.kind === 'tribes' ? 'people' : d.kind} is ${mightWord(f.might)}`;
  const name = rulerNow(s, id);
  if (!name) return d.kind === 'tribes' ? `${temper}; no one man leads ${d.people} this year, and the chiefs quarrel over who should`
    : d.kind === 'city' || d.kind === 'league' ? `${temper}; the magistrates of ${d.name} are at odds, and no one man speaks for them`
      : `${temper}; the throne of ${d.name} stands empty this year, and the nobles quarrel over who should fill it`;
  const dated = rulerIn(d, s.year);
  const failing = !!dated && dated.name === name && dated.to - s.year <= 3;
  const q = !!dated?.queen && dated.name === name;
  // the heir the court looks to, as the friend's letter of the dying king will name him (engine/regisMors.ts, R462)
  const heir = failing ? failingHeir(s, id) : undefined;
  return `${temper}; ${name} ${failing ? `is failing, and the physicians do not expect ${q ? 'her' : 'him'} to see many more winters: men are already choosing whom to follow after ${q ? 'her' : 'him'}${heir ? `, and most look to ${heir}` : ''}` : `is in good health, and ${q ? 'her' : 'his'} hold is firm`}`;
}

const EV: Record<string, EventDef> = {
  tie_letter: {
    id: 'tie_letter', image: '✉️', title: () => 'A Letter from an Old Friend of the House',
    valid: (s, c) => stands(s, pidOf(c)),
    text: (s, c) => `${openingText(OPEN, s, c)} Their regard for your house stands at ${num(youNow(s, c))}.`,
    options: [
      { label: 'Send a gift the house can afford, with your answer.',
        hint: (s, c) => `Costs ${den(tieGift(s))} (a tenth of your purse, 100–500). Their regard for you ${sg(TIE_GIFT_REGARD)} (${num(youNow(s, c))} → ${num(after(s, c, TIE_GIFT_REGARD))})`,
        blocked: (s) => (s.player.money < tieGift(s) ? `You need ${den(tieGift(s))}.` : null),
        effect: (s, c) => { const g = tieGift(s); awaitReply(s, 1, g); return fx.join(`You send your answer with a gift chosen for the man, and he will know the house still keeps faith`, fx.money(s, -g), moveRegard(s, c, TIE_GIFT_REGARD)); } },
      { label: 'Write back warmly, in your own hand.',
        hint: (s, c) => `Free. Their regard for you ${sg(TIE_WARM_REGARD)} (${num(youNow(s, c))} → ${num(after(s, c, TIE_WARM_REGARD))})`,
        effect: (s, c) => { awaitReply(s, 2); return fx.join(`You write back at length, in your own hand, of your father, your house and your hopes, and seal it with the family ring`, moveRegard(s, c, TIE_WARM_REGARD)); } },
      { label: 'Answer, and ask him how things stand at his court.',
        hint: (s, c) => `Free. Their regard for you ${sg(TIE_ASK_REGARD)} (${num(youNow(s, c))} → ${num(after(s, c, TIE_ASK_REGARD))}); his answer tells you the court's temper towards Rome, its strength and the ruler's health`,
        effect: (s, c) => {
          awaitReply(s, 3);
          const news = courtNews(s, pidOf(c));
          return fx.join(`You answer, and ask what a Roman should know of ${people(c)}. His reply comes within the season: ${news}`, moveRegard(s, c, TIE_ASK_REGARD));
        } },
      { label: 'Let the letter lie unanswered.',
        hint: (s, c) => `Their regard for you ${sg(TIE_LIE_REGARD)} (${num(youNow(s, c))} → ${num(after(s, c, TIE_LIE_REGARD))}): an old friendship left to cool`,
        effect: (s, c) => fx.join(`The letter goes into a chest unanswered. In ${townOf(s, c)} they will notice`, moveRegard(s, c, TIE_LIE_REGARD)) },
    ],
  },
  tie_reply: {
    id: 'tie_reply', image: '📜', title: () => 'An Answer from Beyond the Frontier',
    valid: (s, c) => stands(s, pidOf(c)),
    text: (s, c) => `${openingText(HEADS, s, c)} ${answerOf(c).text(s, c)} Their regard for your house stands at ${num(youNow(s, c))}.`,
    options: [
      // a young kinsman commended to the house (the first three keep their places and numbers: tests/qa31.test.ts)
      only('guest', { label: 'Take the young man in for the season.',
        hint: (s, c) => `His keep costs ${den(TIE_REPLY.lodge)}${backHint(c)}. ${cap(regardHint(s, c, TIE_REPLY.lodgeRegard))}. Within two years he will remember it: a letter and a gift from home, a place in an embassy to Rome that asks you to speak for it, or his keep repaid with interest`,
        blocked: (s, c) => (s.player.money + giftBack(c) < TIE_REPLY.lodge ? `You need ${den(TIE_REPLY.lodge)} for his keep.` : null),
        effect: (s, c) => { const y = meetGuest(s, c, true); return fx.join(`${y} comes before the winter, shy and watchful, and leaves after his season able to swear in Latin and owing your house a debt his family will remember`, backFx(s, c), fx.money(s, -TIE_REPLY.lodge), moveRegard(s, c, TIE_REPLY.lodgeRegard)); } }),
      only('guest', { label: 'Commend him to a client who keeps a decent lodging.',
        hint: (s, c) => `Free${backHint(c)}. ${cap(regardHint(s, c, TIE_REPLY.commendRegard))}. Within two years a cooler letter of thanks will come, with a gift worth ${den(TIE_GUEST.coolGift)}`,
        effect: (s, c) => { const y = meetGuest(s, c, false); return fx.join(`You find ${y} a room with a client of the house and ask him to dinner twice. It is enough, and he writes home that it was`, backFx(s, c), moveRegard(s, c, TIE_REPLY.commendRegard)); } }),
      only('guest', { label: 'Excuse yourself: the house has no room this year.',
        hint: (s, c) => `${giftBack(c) ? `You keep his gift (+${giftBack(c).toLocaleString('en-US')} denarii). ` : ''}${cap(regardHint(s, c, TIE_REPLY.refuseRegard))}. The young man will not write to your house`,
        effect: (s, c) => {
          noteFriend(s, c, `your house would not take in ${kinOf(c)}${c.young ? ` ${c.young}` : ''}`);
          return fx.join(`You write a courteous letter of regret. In ${townOf(s, c)} it is read as what it is, and ${youngOf(c)} will not write to your house`, backFx(s, c), moveRegard(s, c, TIE_REPLY.refuseRegard));
        } }),
      // the court's news, with a warning
      only('news', { label: 'Carry his warning to the men who should hear it.',
        hint: (s, c) => `+${TIE_ASK.newsDig} Dignitas, +${TIE_ASK.newsInf} Influence: you are known to have the court's ear${backHint(c)}. ${cap(regardHint(s, c, TIE_ASK.newsRegard))}, when word gets back that his letters are read aloud`,
        effect: (s, c) => fx.join('You take the letter to the men who decide such things, and they mark the name of the Roman who knew first', backFx(s, c), fx.dignitas(s, TIE_ASK.newsDig), fx.influence(s, TIE_ASK.newsInf), moveRegard(s, c, TIE_ASK.newsRegard)) }),
      only('news', { label: 'Keep his confidence, and thank him for it.',
        hint: (s, c) => `Free${backHint(c)}. ${cap(regardHint(s, c, TIE_ASK.keepRegard))}: a friend who can be told things`,
        effect: (s, c) => fx.join('You burn the letter and write to thank him. He will tell you more next time', backFx(s, c), moveRegard(s, c, TIE_ASK.keepRegard)) }),
      only('news', { label: 'Trade on the news before it is known.',
        hint: (s, c) => `Stewardship check ${pct(fx.checkChance(s, 'stewardship', TIE_ASK.newsCheck))}: +${TIE_ASK.newsGain} denarii if you read it right, −${TIE_ASK.newsLoss} denarii if not${backHint(c)}. Their regard for you unchanged (${num(youNow(s, c))})`,
        effect: (s, c) => {
          const won = fx.roll(s, fx.checkChance(s, 'stewardship', TIE_ASK.newsCheck));
          return fx.join(won ? 'You buy and sell before the news reaches the Forum, and read it right' : 'You buy and sell on his news, but the markets have heard it already', backFx(s, c), fx.money(s, won ? TIE_ASK.newsGain : -TIE_ASK.newsLoss));
        } }),
      // a commission to buy in Rome
      only('buy', { label: 'Choose it yourself, and haggle hard.',
        hint: (s, c) => `Stewardship check ${pct(fx.checkChance(s, 'stewardship', TIE_ASK.buyCheck))}: he is delighted (their regard for you ${sg(TIE_ASK.buyWin)}) and insists you keep ${den(TIE_ASK.buyFee)} for your trouble (+${TIE_ASK.buyFee} denarii); if not, you overpay and make up the difference (−${TIE_ASK.buyOver} denarii; their regard for you ${sg(TIE_ASK.buyLoseRegard)})${backHint(c)}`,
        blocked: (s, c) => (s.player.money + giftBack(c) < TIE_ASK.buyOver ? `You need ${den(TIE_ASK.buyOver)} in case you overpay.` : null),
        effect: (s, c) => {
          const won = fx.roll(s, fx.checkChance(s, 'stewardship', TIE_ASK.buyCheck));
          return won ? fx.join('You go round the dealers for a week and buy well; he writes that the whole court has admired it', backFx(s, c), fx.money(s, TIE_ASK.buyFee), moveRegard(s, c, TIE_ASK.buyWin))
            : fx.join('The dealer sees you coming. You make up what you overpaid from your own purse, and he never knows', backFx(s, c), fx.money(s, -TIE_ASK.buyOver), moveRegard(s, c, TIE_ASK.buyLoseRegard));
        } }),
      only('buy', { label: 'Hand his list to a dealer and send the goods on.',
        hint: (s, c) => `Free${backHint(c)}. ${cap(regardHint(s, c, TIE_ASK.buyDealer))}`,
        effect: (s, c) => fx.join('A dealer fills the list at his own prices, and the goods go on the next ship', backFx(s, c), moveRegard(s, c, TIE_ASK.buyDealer)) }),
      only('buy', { label: 'Send his money back with your regrets.',
        hint: (s, c) => `${giftBack(c) ? `You keep his gift (+${giftBack(c).toLocaleString('en-US')} denarii). ` : ''}${cap(regardHint(s, c, TIE_ASK.buyRefuse))}`,
        effect: (s, c) => fx.join('You send his money back with a polite letter: you have no eye for such things', backFx(s, c), moveRegard(s, c, TIE_ASK.buyRefuse)) }),
      // a trader commended
      only('trader', { label: 'Take his man as your client and stand by him.',
        hint: (s, c) => `+1 Clients, −${TIE_ASK.clientInf} Influence (a word with the officials who matter)${backHint(c)}. ${cap(regardHint(s, c, TIE_ASK.clientRegard))}`,
        blocked: (s) => (s.player.influence < TIE_ASK.clientInf ? `You need ${TIE_ASK.clientInf} Influence.` : null),
        effect: (s, c) => fx.join('The trader comes to your morning greeting with the other clients, and nobody cheats him twice', backFx(s, c), fx.clients(s, 1), fx.influence(s, -TIE_ASK.clientInf), moveRegard(s, c, TIE_ASK.clientRegard)) }),
      only('trader', { label: 'Lend him the price of his first cargo.',
        hint: (_s, c) => `Costs ${den(TIE_ASK.loan)}${backHint(c)}. ${pct(TIE_ASK.loanP)}: he sells well and repays ${den(TIE_ASK.loanBack)} by the autumn (+${TIE_ASK.loanBack} denarii; their regard for you ${sg(TIE_ASK.loanWin)}); otherwise his cargo is lost and the money with it (their regard for you ${sg(TIE_ASK.loanLose)})`,
        blocked: (s, c) => (s.player.money + giftBack(c) < TIE_ASK.loan ? `You need ${den(TIE_ASK.loan)}.` : null),
        effect: (s, c) => {
          const won = fx.roll(s, TIE_ASK.loanP);
          return fx.join(won ? 'His cargo sells well, and he repays you with interest before the autumn' : 'His cargo is lost to a storm off the coast, and your money with it', backFx(s, c), fx.money(s, -TIE_ASK.loan), won ? fx.money(s, TIE_ASK.loanBack) : '', moveRegard(s, c, won ? TIE_ASK.loanWin : TIE_ASK.loanLose));
        } }),
      only('trader', { label: 'Give him a letter to the right men, and no more.',
        hint: (s, c) => `Free${backHint(c)}. ${cap(regardHint(s, c, TIE_ASK.letterRegard))}`,
        effect: (s, c) => fx.join('You give the trader a letter of introduction, and he makes what he can of it', backFx(s, c), moveRegard(s, c, TIE_ASK.letterRegard)) }),
      // a gift of horses, wine or a horse
      only('gift', { label: 'Keep it, and thank him as it deserves.',
        hint: (s, c) => `+1 Dignitas (a gift from beyond the frontier is talked of)${backHint(c)}. ${cap(regardHint(s, c, TIE_ASK.keepGiftRegard))}`,
        effect: (s, c) => fx.join('You keep his gift and write to thank him, and half the city hears of it', backFx(s, c), fx.dignitas(s, 1), moveRegard(s, c, TIE_ASK.keepGiftRegard)) }),
      only('gift', { label: 'Sell it at market.',
        hint: (s, c) => `+${TIE_ASK.goods} denarii${backHint(c)}. ${cap(regardHint(s, c, TIE_ASK.sellRegard))}: he will hear of it`,
        effect: (s, c) => fx.join('It fetches a good price. In time he hears where his gift went', backFx(s, c), fx.money(s, TIE_ASK.goods), moveRegard(s, c, TIE_ASK.sellRegard)) }),
      only('gift', { label: 'Give it on to a great man, in your own name.',
        hint: (s, c) => `+${TIE_ASK.passInf} Influence${backHint(c)}. Their regard for you unchanged (${num(youNow(s, c))})`,
        effect: (s, c) => fx.join('You give it on to a man whose favour you need, and he remembers who gave it', backFx(s, c), fx.influence(s, TIE_ASK.passInf)) }),
      // an invitation
      only('invite', { label: 'Promise to come when your duties allow.',
        hint: (s, c) => `Free${backHint(c)}. ${cap(regardHint(s, c, TIE_ASK.promiseRegard))}`,
        effect: (s, c) => fx.join('You promise to come when you can. He has heard Romans promise before', backFx(s, c), moveRegard(s, c, TIE_ASK.promiseRegard)) }),
      only('invite', { label: 'Send a freedman with gifts in your place.',
        hint: (s, c) => `Costs ${den(TIE_ASK.envoyCost)}${backHint(c)}. ${cap(regardHint(s, c, TIE_ASK.envoyRegard))}`,
        blocked: (s, c) => (s.player.money + giftBack(c) < TIE_ASK.envoyCost ? `You need ${den(TIE_ASK.envoyCost)}.` : null),
        effect: (s, c) => fx.join('Your freedman goes in your place with gifts and your greeting, and is feasted as if he were you', backFx(s, c), fx.money(s, -TIE_ASK.envoyCost), moveRegard(s, c, TIE_ASK.envoyRegard)) }),
      only('invite', { label: 'Go to him for a season.',
        hint: (s, c) => `Costs ${den(TIE_ASK.visitCost)}${backHint(c)}. ${cap(regardHint(s, c, TIE_ASK.visitRegard))}, ${TIE_ASK.visitStress} Stress, ${TIE_ASK.visitInf} Influence (a season out of sight)`.replace(/-(\d)/g, '−$1'),
        blocked: (s, c) => (away(s) ? 'You cannot leave your post this year.' : s.player.money + giftBack(c) < TIE_ASK.visitCost ? `You need ${den(TIE_ASK.visitCost)}.` : null),
        effect: (s, c) => fx.join('You go to him for the season, and are feasted, hunted and shown to every man of weight in his country', backFx(s, c), fx.money(s, -TIE_ASK.visitCost), moveRegard(s, c, TIE_ASK.visitRegard), fx.stress(s, TIE_ASK.visitStress), fx.influence(s, TIE_ASK.visitInf)) }),
    ],
  },
  tie_table: {
    id: 'tie_table', image: '🍽', title: () => 'The Guest at Your Table',
    valid: (s, c) => stands(s, pidOf(c)),
    text: (s, c) => `${openingText(TABLE_OPEN, s, c)} Their regard for your house stands at ${num(youNow(s, c))}.`,
    options: [
      { label: 'Answer him at length, and teach him his letters each morning.',
        hint: (s, c) => `Stress +${TIE_TABLE.teachStress}. ${cap(regardHint(s, c, TIE_TABLE.teachRegard))}: he will write home in Latin`,
        effect: (s, c) => { noteGuest(s, c, 'learned his Latin letters at your table'); return fx.join('You answer as well as you can, which takes most of the night, and every morning after that you sit with him over a wax tablet. By the end of his season he writes a fair hand and argues like a lawyer', fx.stress(s, TIE_TABLE.teachStress), moveRegard(s, c, TIE_TABLE.teachRegard)); } },
      { label: 'Ask him about his own people: their gods, their feuds, their rulers.',
        hint: (s, c) => `${cap(regardHint(s, c, TIE_TABLE.askRegard))}, and you hear how things stand ${atCourt(c)}`,
        effect: (s, c) => { noteGuest(s, c, 'told you of his people over dinner'); const news = courtNews(s, pidOf(c)); return fx.join(`He talks until the lamps gutter, glad to be asked${news ? `. By his account ${news}` : ''}`, moveRegard(s, c, TIE_TABLE.askRegard)); } },
      { label: 'Present him to the greatest man you know.',
        hint: (s, c) => `Influence −${TIE_TABLE.presentInf} (a favour asked); Dignitas +${TIE_TABLE.presentDig}, for a guest from beyond the frontier is talked of; ${regardHint(s, c, TIE_TABLE.presentRegard)}`,
        blocked: (s) => (s.player.influence < TIE_TABLE.presentInf ? `You need ${TIE_TABLE.presentInf} Influence.` : null),
        effect: (s, c) => { noteGuest(s, c, `was presented by your house at ${greatOf(c)}`); return fx.join(`You take him to ${greatOf(c)}, and the great man is gracious to him for a quarter of an hour. ${youngOf(c)} will tell the story for the rest of his life`, fx.influence(s, -TIE_TABLE.presentInf), fx.dignitas(s, TIE_TABLE.presentDig), moveRegard(s, c, TIE_TABLE.presentRegard)); } },
      { label: 'Leave him to your steward: you have work.',
        hint: (s, c) => cap(regardHint(s, c, TIE_TABLE.leaveRegard)),
        effect: (s, c) => { noteGuest(s, c, 'was left to the steward of your house'); return fx.join('You plead business and leave him to the steward. He is fed and housed and shown the sights, and he notices', moveRegard(s, c, TIE_TABLE.leaveRegard)); } },
    ],
  },
  tie_door: {
    id: 'tie_door', image: '🤝', title: (_s, c) => `${youngOf(c)} at Your Door`,
    valid: (s, c) => stands(s, pidOf(c)) && !!player(s)?.alive,
    text: (s, c) => `${openingText(DOOR_OPEN, s, c)} Their regard for your house stands at ${num(youNow(s, c))}.`,
    options: [
      { label: 'Take him in while he stays.',
        hint: (s, c) => `His keep costs ${den(TIE_DOOR.lodge)}. ${cap(regardHint(s, c, TIE_DOOR.lodgeRegard))}. In two months he will sit at your table with the question he has been saving, and within two years he will remember your house: a letter and a gift from home, a place in an embassy to Rome, or his keep repaid`,
        blocked: (s) => (s.player.money < TIE_DOOR.lodge ? `You need ${den(TIE_DOOR.lodge)} for his keep.` : null),
        effect: (s, c) => { const y = meetGuest(s, c, true); s.flags.tieDoorMet = 1; return fx.join(`${y} is given a room off the garden and a place at your table, and his ${relOf(c)} will hear of it`, fx.money(s, -TIE_DOOR.lodge), moveRegard(s, c, TIE_DOOR.lodgeRegard)); } },
      { label: 'Commend him to a client who keeps a decent lodging.',
        hint: (s, c) => `Free. ${cap(regardHint(s, c, TIE_DOOR.commendRegard))}. Within two years a cooler letter of thanks will come, with a gift worth ${den(TIE_GUEST.coolGift)}`,
        effect: (s, c) => { const y = meetGuest(s, c, false); s.flags.tieDoorMet = 1; return fx.join(`You find ${y} a room with a client of the house and ask him to dinner once. It is enough, and he writes home that it was`, moveRegard(s, c, TIE_DOOR.commendRegard)); } },
      { label: 'Send him on to an inn, with your excuses.',
        hint: (s, c) => `Free. ${cap(regardHint(s, c, TIE_DOOR.innRegard))}: his ${relOf(c)} will hear where his kinsman slept`,
        effect: (s, c) => {
          s.flags.tieDoorMet = 1;
          noteFriend(s, c, `your house sent ${kinOf(c)} ${youngOf(c)} to an inn`);
          return fx.join(`${youngOf(c)} bows and goes, and in ${townOf(s, c)} they will know where he slept`, moveRegard(s, c, TIE_DOOR.innRegard));
        } },
    ],
  },
  tie_guest: {
    id: 'tie_guest', image: '🏛️', title: () => 'The Young Man Your House Took In',
    valid: (s, c) => stands(s, pidOf(c)),
    text: (s, c) => `${openingText(GUEST_OPEN, s, c)} Their regard for your house stands at ${num(youNow(s, c))}.`,
    options: [
      onlyWay('thanks', { label: 'Keep the gift, and write back warmly.',
        hint: (s, c) => `+${Number(c.gift) || 0} denarii. ${cap(regardHint(s, c, Number(c.r) || 0))}`,
        effect: (s, c) => { noteGuest(s, c, 'wrote from home to thank your house, with a gift'); return fx.join(`You write back to ${youngOf(c)} as to a son of the house`, fx.money(s, Number(c.gift) || 0), moveRegard(s, c, Number(c.r) || 0)); } }),
      onlyWay('thanks', { label: 'Dedicate it at a temple, in his name.',
        hint: (s, c) => `+1 Dignitas. ${cap(regardHint(s, c, (Number(c.r) || 0) + TIE_GUEST.templeRegard))}`,
        effect: (s, c) => { noteGuest(s, c, 'sent a gift your house dedicated in his name'); return fx.join(`You dedicate his gift in a temple with his name cut beneath yours, and ${courtOf(c)} hears of it`, fx.dignitas(s, 1), moveRegard(s, c, (Number(c.r) || 0) + TIE_GUEST.templeRegard)); } }),
      onlyWay('envoy', { label: 'Speak for the embassy, as he asks.',
        hint: (s, c) => `Oratory check ${pct(fx.checkChance(s, 'oratory', TIE_GUEST.oratory))}: their regard for you ${sg(TIE_GUEST.speakWin)} and +${TIE_GUEST.speakDig} Dignitas if you carry it; if not, their regard for you ${sg(TIE_GUEST.speakFail)} and −${-TIE_GUEST.speakFailDig} Dignitas (now ${num(youNow(s, c))})`,
        effect: (s, c) => {
          const won = fx.roll(s, fx.checkChance(s, 'oratory', TIE_GUEST.oratory));
          noteGuest(s, c, `came to Rome among ${envoysOf(s, c)}, and your house spoke for them${won ? ' and carried it' : ' in vain'}`);
          return won ? fx.join('You speak for the embassy and carry the day; the envoys go home with what they came for', fx.dignitas(s, TIE_GUEST.speakDig), moveRegard(s, c, TIE_GUEST.speakWin))
            : fx.join('You speak for the embassy, but the house is cold and the envoys go home with half of what they asked', fx.dignitas(s, TIE_GUEST.speakFailDig), moveRegard(s, c, TIE_GUEST.speakFail));
        } }),
      onlyWay('envoy', { label: 'Work for them quietly with your friends.',
        hint: (s, c) => `−${TIE_GUEST.influence} Influence. ${cap(regardHint(s, c, TIE_GUEST.influenceRegard))}`,
        blocked: (s) => (s.player.influence < TIE_GUEST.influence ? `You need ${TIE_GUEST.influence} Influence.` : null),
        effect: (s, c) => { noteGuest(s, c, `came to Rome among ${envoysOf(s, c)}, and your house worked for them`); return fx.join('A word here and a dinner there, and the embassy is heard kindly', fx.influence(s, -TIE_GUEST.influence), moveRegard(s, c, TIE_GUEST.influenceRegard)); } }),
      onlyWay('envoy', { label: 'Receive him kindly, but keep out of the embassy\'s business.',
        hint: (s, c) => `Free. ${cap(regardHint(s, c, TIE_GUEST.aloof))}`,
        effect: (s, c) => { noteGuest(s, c, `came to Rome among ${envoysOf(s, c)}`); return fx.join(`You dine with ${youngOf(c)} and say nothing of the embassy. He understands, and is a little cooler for it`, moveRegard(s, c, TIE_GUEST.aloof)); } }),
      onlyWay('debt', { label: 'Take the money, as he means you to.',
        hint: () => `+${TIE_GUEST.debt} denarii: the ${TIE_REPLY.lodge} his keep cost, and half as much again`,
        effect: (s, c) => { noteGuest(s, c, 'repaid the cost of his keep, with interest'); return fx.join('You take it, and write that the account between your houses is closed and the friendship open', fx.money(s, TIE_GUEST.debt)); } }),
      onlyWay('debt', { label: 'Send it back: guests are not accounts.',
        hint: (s, c) => `+1 Dignitas. ${cap(regardHint(s, c, TIE_GUEST.backRegard))}`,
        effect: (s, c) => { noteGuest(s, c, 'offered to repay his keep, and your house would not take it'); return fx.join(`You send the money back with a letter: a guest is not an account. It is read aloud ${atCourt(c)}`, fx.dignitas(s, 1), moveRegard(s, c, TIE_GUEST.backRegard)); } }),
    ],
  },
};
/** Add the young man's coming back to his record. */
function noteGuest(s: GameState, c: Ctx, note: string): void {
  if (c.young) knowExterus(s, pidOf(c), String(c.young), 'guest', { note });
}
Object.assign(EVENTS, EV);
