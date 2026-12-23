// The persecutor remembered. The Christians kept the acts of their martyrs, with the magistrate's own questions and
// sentence, and read them aloud every year on the martyr's day, which they called a birthday: the Acts of the
// Scillitan Martyrs (AD 180) name the proconsul Saturninus, the Passion of Perpetua (203) the procurator Hilarianus.
// After the peace of the Church, Lactantius wrote On the Deaths of the Persecutors (c. AD 314-315) to show how God
// had struck down every emperor who hunted the Church: Galerius eaten alive by worms, Maximinus Daia blind and raving
// (De mort. pers. 1, 33, 49). Constantine ordered the confessors' confiscated goods restored to them or their heirs
// (Eusebius, Life of Constantine 2.30-41), and bishops maimed in the mines sat at his councils: he kissed the empty
// eye-socket of Paphnutius at Nicaea (Rufinus, HE 10.4). A man who had sat on a tribunal in the persecution met
// the people he had condemned, or their sons, for the rest of his life. Every option that promised "the Christians
// will remember your name" (faith.ts, religion.ts, christianEmpire.ts) comes due here.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { player } from './util';
import { isWard } from './childState';
import { christianStatus } from './faithState';
import { isChristian, rel } from './religionState';
import { favour } from './faith';
import { pietas } from './religion';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** the chance a search finds most copies of the martyrs' acts before they are copied again */
export const SEIZE_ODDS = 0.4;
/** the chance that buying up a pamphlet in the bookshops kills the story */
export const BUY_ODDS = 0.5;
/** the chance a martyr's son can bring himself to forgive you */
export const forgiveOdds = (s: GameState) => (isChristian(s) ? 0.75 : 0.55);
/** the chance that a refused deacon preaches against you by name */
export const SERMON_ODDS = 0.25;
/** the chance your defence at court (that you obeyed the law of your emperors) is heard */
export const answerOdds = (s: GameState) => fx.checkChance(s, 'oratory', 14);
const BUY = 1500, CHURCH = 5000, RESTORE = 3000, BASILICA = 4000;
const GAP = 18;
const ONCE: Record<string, string> = { persec_acts: 'persecActs', persec_son: 'persecSon', persec_book: 'persecBook', persec_court: 'persecCourt' };

/** the Christians stop holding your tribunal against you; nothing more of this comes */
function lift(s: GameState): string {
  delete s.flags.persecutor;
  s.flags.persecForgiven = 1;
  return 'The Christians will not hold your tribunal against you again';
}
const grim = (s: GameState) => (rel(s).favour ?? 0) <= -25;

/** Monthly: the man who sat on a tribunal in the persecution meets what he did, a few times in his life. */
export function persecutorMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || !pc.alive || s.pending.length || pc.exiled || !s.flags.persecutor || isWard(s) || s.princepsId === s.playerId) return; // these are a magistrate's scenes, not Caesar's
  if (s.flags.persecAt !== undefined && s.stats.monthsPlayed - s.flags.persecAt < GAP) return;
  const st = christianStatus(s);
  const next = st <= 1 && s.year >= 112 && !s.flags.persecActs ? 'persec_acts'
    : st >= 2 && s.year >= 311 && !s.flags.persecSon ? 'persec_son'
    : st >= 2 && s.year >= 314 && s.year <= 340 && !s.flags.persecBook ? 'persec_book'
    : st >= 3 && s.year >= 313 && (pc.senator || (s.player.influence ?? 0) >= 20) && !s.flags.persecCourt ? 'persec_court'
    : undefined;
  if (!next || !chance(s, 0.05)) return;
  s.flags.persecAt = s.stats.monthsPlayed;
  s.flags[ONCE[next]] = 1;
  s.pending.push({ eventId: next, ctx: {} });
}

const marked = (s: GameState) => !!s.flags.persecutor;

const EV: Record<string, EventDef> = {
  persec_acts: {
    id: 'persec_acts', image: '📜', title: () => 'The Acts of the Martyrs', valid: marked,
    text: () => 'A clerk of your office brings you a little book, copied in a fair hand, that the Christians of the city pass from house to house. It is the record of your tribunal: the questions you asked, the answers they gave, and the sentence in your own words. They read it aloud every year on the day the condemned died, and they call that day a birthday.',
    options: [
      { label: 'Seize every copy.', hint: () => `Pietas +2; the Christians' regard −10; ${pct(SEIZE_ODDS)}: most copies are burned, otherwise they multiply (stress +3)`,
        effect: (s) => { const parts = [pietas(s, 2), favour(s, -10)]; if (fx.roll(s, SEIZE_ODDS)) parts.push('Your men find most of the copies, and burn them in the forum'); else parts.push('Your men burn a dozen copies. By the next month there are forty', fx.stress(s, 3)); return fx.join(...parts); } },
      { label: 'Read it yourself.', hint: () => 'Stress +3; from now on 1% more each month that a Christian comes to talk with you',
        effect: (s) => { s.flags.sawMartyrs = 1; return fx.join('You read it at night, twice. One answer stays with you: "Today we are martyrs in heaven. Thanks be to God"', fx.stress(s, 3)); } },
      { label: 'Let them read what they like.', hint: () => 'No change', effect: () => 'You drop the book in the brazier unread. Let them have their birthdays.' },
    ],
  },
  persec_son: {
    id: 'persec_son', image: '🕊', title: () => 'The Martyr\'s Son', valid: marked,
    text: (s) => `A young deacon waits in your atrium beside the bishop's secretary. His mother was one of those you sent to the governor in the persecution. He has not come to accuse you, he says: the persecution is over, and the bishop told him to forgive. He has come to see whether he can.${grim(s) ? ' Behind him, in the street, a knot of Christians watches your door.' : ''}`,
    options: [
      { label: 'Ask his forgiveness.', hint: (s) => `${pct(forgiveOdds(s))}: he forgives you (the Christians' regard +15, stress −5, and they will not hold your tribunal against you again); otherwise he cannot, and goes (stress +4)`,
        effect: (s) => fx.roll(s, forgiveOdds(s)) ? fx.join('He is silent for a long time. Then he takes your hand in both of his', favour(s, 15), fx.stress(s, -5), lift(s)) : fx.join('He tries. He cannot. He bows and goes, and you hear him weeping in the street', fx.stress(s, 4)) },
      { label: 'Pay his family back what was confiscated.', hint: () => `−${RESTORE.toLocaleString()} denarii; the Christians' regard +10; they will not hold your tribunal against you again`,
        blocked: (s) => (s.player.money < RESTORE ? `You need ${RESTORE.toLocaleString()} denarii.` : null),
        effect: (s) => fx.join('Your steward counts it out: the house, the loom, the price of the slaves sold at auction, with interest', fx.money(s, -RESTORE), favour(s, 10), lift(s)) },
      { label: 'Refuse to see him.', hint: () => `The Christians' regard −10; ${pct(SERMON_ODDS)}: he preaches against you by name (dignitas −4)`,
        effect: (s) => { const parts = ['Your porter sends him away', favour(s, -10)]; if (fx.roll(s, SERMON_ODDS)) parts.push('On Sunday he tells the whole church what you did to his mother', fx.dignitas(s, -4)); return fx.join(...parts); } },
    ],
  },
  persec_book: {
    id: 'persec_book', image: '📖', title: () => 'On the Deaths of the Persecutors', valid: marked,
    text: (s) => `A book is being copied in every Christian house: Lactantius' On the Deaths of the Persecutors, which tells how God struck down every emperor who hunted the Church, Galerius eaten alive by worms, Maximinus blind and raving. You are far too small to be in it. But the copyists of your city have added a page of their own, about the magistrate who sent their brothers to the beasts, and they have spelled your name correctly.${grim(s) ? ' Children shout it after your litter.' : ''}`,
    options: [
      { label: 'Buy up the copies in the bookshops.', hint: () => `−${BUY.toLocaleString()} denarii; ${pct(BUY_ODDS)}: the story dies, otherwise it spreads anyway (dignitas −3)`,
        blocked: (s) => (s.player.money < BUY ? `You need ${BUY.toLocaleString()} denarii.` : null),
        effect: (s) => fx.roll(s, BUY_ODDS) ? fx.join('Your freedmen buy every copy in the Argiletum. The page is not copied again', fx.money(s, -BUY)) : fx.join('You buy two hundred copies, which tells the city there was something worth buying', fx.money(s, -BUY), fx.dignitas(s, -3)) },
      { label: 'Endow a shrine to the martyrs, in expiation.', hint: () => `−${CHURCH.toLocaleString()} denarii; the Christians' regard +20; they will not hold your tribunal against you again`,
        blocked: (s) => (s.player.money < CHURCH ? `You need ${CHURCH.toLocaleString()} denarii.` : null),
        effect: (s) => fx.join('Over the graves of the men you condemned, a little shrine goes up with your name on the lintel, as the donor', fx.money(s, -CHURCH), favour(s, 20), lift(s)) },
      { label: 'Let it be read.', hint: () => 'Dignitas −3; stress +3', effect: (s) => fx.join('You did your duty under the law of the time. Rome does not see it that way any more', fx.dignitas(s, -3), fx.stress(s, 3)) },
    ],
  },
  persec_court: {
    id: 'persec_court', image: '👁', title: () => 'Your Name at Court', valid: marked,
    text: () => 'Your name is read out for a post at the emperor\'s court. At the table sits a bishop with one eye gone and a leg that drags, put out and lamed in the mines in the persecution; the emperor kisses his empty eye-socket when he greets him. The bishop says only that he remembers you, and that he prays for you.',
    options: [
      { label: 'Give to the emperor\'s new basilica.', hint: () => `−${BASILICA.toLocaleString()} denarii; influence +3; the Christians' regard +10; they will not hold your tribunal against you again`,
        blocked: (s) => (s.player.money < BASILICA ? `You need ${BASILICA.toLocaleString()} denarii.` : null),
        effect: (s) => fx.join('Your gift buys a column of green marble for the new basilica, and the bishop blesses it', fx.money(s, -BASILICA), fx.influence(s, 3), favour(s, 10), lift(s)) },
      { label: 'Answer that you obeyed the law of your emperors, as he now obeys his.', hint: (s) => `${pct(answerOdds(s))} (oratory): the emperor likes the answer (influence +2); otherwise influence −6`,
        effect: (s) => fx.roll(s, answerOdds(s)) ? fx.join('The emperor laughs, and says that is what he wants in a servant', fx.influence(s, 2)) : fx.join('The table goes quiet. The post goes to someone else', fx.influence(s, -6)) },
      { label: 'Withdraw your name.', hint: () => 'Influence −3; stress +3', effect: (s) => fx.join('You plead your health, and go home', fx.influence(s, -3), fx.stress(s, 3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
