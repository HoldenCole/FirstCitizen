// A young man's years, between the toga and the Senate. Cicero asked the jury to forgive youth its loves ("let some
// allowance be made for that age", Pro Caelio 28); the poet Gallus loved the mime actress Cytheris and made her
// Lycoris in his elegies; the young Antony stood surety for his friend Curio's debts of six million sesterces, until
// Curio's father had him barred from the house (Cicero, Philippics 2.44-46).
// And people remember. Years later the actress may be a great man's mistress: Cytheris rode in an open litter among
// Antony's lictors when he was tribune (Philippics 2.58), and the Lycoris of Gallus' elegies left him for a soldier in
// the Alpine snows (Virgil, Eclogue 10.46-49; Servius says the soldier was Antony) ('youth_love_after'). The friend
// you stood surety for may rise: Curio was tribune in 50 BC and brought Antony into Caesar's friendship (Plutarch,
// Antony 5) ('youth_surety_repaid'); a friend you refused rises too, and remembers ('youth_surety_grudge').
import { waits } from './primordiaState';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, age, highestOffice, log, player, shortName, wearsPurple } from './util';
import { officeship, OFFICES } from '../data/offices';
import { dynastsNow } from './dynastState';
import { inRomeNow } from './presence';
import { addBond, bonded } from './bonds';
import { wellBorn } from './station';
import { girlNames, girlOf } from '../data/actresses';

export const GIFTS = 2000;
export const SURETY = 6000;
export const DEFAULT_ODDS = 0.5;
/** Love elegy in Latin begins with Gallus; before him a young man wrote verses. */
const VERSES = (s: GameState): string => (s.year >= -50 ? 'elegies' : 'verses');
export const poemOdds = (s: GameState) => fx.checkChance(s, 'learning', 8);
// the actresses the sources name are all of the last years of the Republic (Cytheris, Arbuscula, Origo; Dionysia the
// dancer); in another age she has a Greek stage name of the common sort
const FAMOUS = ['Cytheris', 'Arbuscula', 'Dionysia', 'Origo', 'Antiodemis'];
const COMMON = ['Eucharis', 'Thymele', 'Glycera', 'Chelidonium', 'Lycoris'];
// Thymele danced under Domitian (Martial 1.4), and Lycoris is the name Gallus gave his Cytheris. Before the Floralia were
// held every year, from 173 BC (Ovid, Fasti 5.327-330), there is no season of the mimes: she keeps company, as the freedwoman
// Hispala Faecenia did on the Aventine (Livy 39.9), under a name of the kind the comedies give.
const COMEDY = ['Philaenium', 'Phronesium', 'Glycerium', 'Selenium', 'Erotium'];
const MIMES_FROM = -173;
const namesIn = (year: number): string[] => girlNames(year) ?? (year >= -60 && year <= -30 ? FAMOUS.filter((n) => n !== 'Cytheris' || year >= -50) : year < MIMES_FROM ? COMEDY : COMMON.filter((n) => (n !== 'Thymele' || year >= 81) && (n !== 'Lycoris' || year > -30)));
const mimes = (s: GameState) => s.year >= MIMES_FROM;

/** The actress comes back into your life five to ten years after the summer you loved her (months). */
export const LOVE_AFTER_MIN = 60;
export const LOVE_AFTER_MAX = 120;
/** If no great man is there to keep her, the memory fades this many months after it fell due. */
export const LOVE_GIVE_UP = 120;
/** Chance she asks a favour for old times' sake; otherwise her great man is jealous of the past. */
export const FAVOUR_ODDS = 0.5;
/** Her favour: your credit spent with a praetor for her freedman, and her great man told who helped. */
export const FAVOUR_INF = 2;
export const FAVOUR_DIG = 1;
export const FAVOUR_THANKS = 10;
/** Supper with her for old times' sake: the chance her great man hears of it. */
export const SUPPER_STRESS = 8;
export const SUPPER_CAUGHT = 0.35;
export const SUPPER_JEALOUS = 15;
/** A polite refusal: the old men approve, and she tells him you have grown proud. */
export const REFUSE_DIG = 1;
export const REFUSE_COOL = 5;
/** A jealous great man: laugh it off to his face (oratory), send a gift and keep away, or let him be jealous. */
export const laughOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);
export const LAUGH_WIN = 5;
export const LAUGH_LOSE = 10;
export const JEALOUS_GIFT = 2500;
export const GIFT_SETTLES = 5;
export const JEALOUS_COLD = 15;
export const JEALOUS_POP = 2;

/** The friend comes back five to ten years after the bond was settled (months), sooner if he has already risen; a man
 *  who has not risen by then waits at most this many months more. */
export const SURETY_AFTER_MIN = 60;
export const SURETY_AFTER_MAX = 120;
export const SURETY_RISE_WAIT = 60;
/** What a grateful friend does for you: his voice now (influence), a favour owed (beneficium), or only his love. */
export const REPAY_INF = 5;
export const REPAY_BOND_OPINION = 10;
export const REPAY_FRIEND_OPINION = 20;
export const REPAY_DIG = 1;
/** A friend you refused: make it up to his face (oratory), send a gift fit for his rank, or let him talk. */
export const mendOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);
export const MEND_WIN = 20;
export const MEND_LOSE = 5;
export const MEND_STRESS = 3;
export const GRUDGE_GIFT = 2500;
export const GIFT_MENDS = 10;
export const GRUDGE_INF = 3;
export const GRUDGE_COLD = 5;

/** The great man who could keep a famous actress now: the dynast of the hour, else the first of the famous men, else
 *  the first senator in Rome (never you, your house or the emperor). Pure: no dice. */
export function greatMan(s: GameState): Person | undefined {
  const ok = (p: Person) => p.alive && !p.exiled && p.gender === 'm' && p.id !== s.playerId && !wearsPurple(s, p) && p.familyId !== s.playerFamilyId && age(s, p) >= 30 && inRomeNow(s, p);
  const byDig = (a: Person, b: Person) => b.dignitas - a.dignitas;
  const men = Object.values(s.people).filter(ok);
  return dynastsNow(s).filter(ok)[0] ?? men.filter((p) => p.hist).sort(byDig)[0] ?? men.filter((p) => p.senator).sort(byDig)[0];
}
/** He has risen: a seat in the Senate or a magistracy beyond the military tribunate. */
const risen = (p: Person) => p.senator || !!highestOffice(p) || (!!p.currentOffice && p.currentOffice !== 'military_tribune');

function armLove(s: GameState, name: string, way: 'open' | 'poems'): void {
  s.sflags.youthLoveName = name; s.sflags.youthLoveWay = way; s.sflags.youthBy = s.playerId;
  s.flags.youthLoveAfterAt = s.stats.monthsPlayed + randInt(s, LOVE_AFTER_MIN, LOVE_AFTER_MAX);
}
function armSurety(s: GameState, pid: string, way: 'paid' | 'cleared' | 'refused' | 'told'): void {
  s.sflags.suretyOwed = pid; s.sflags.suretyWay = way; s.sflags.youthBy = s.playerId;
  s.flags.suretyBackAt = s.stats.monthsPlayed + randInt(s, SURETY_AFTER_MIN, SURETY_AFTER_MAX);
}
const clearLove = (s: GameState) => { delete s.sflags.youthLoveName; delete s.sflags.youthLoveWay; delete s.flags.youthLoveAfterAt; };
const clearSurety = (s: GameState) => { delete s.sflags.suretyOwed; delete s.sflags.suretyWay; delete s.flags.suretyBackAt; };

/** The actress, a great man's mistress now. */
function loveAfter(s: GameState): boolean {
  const due = s.flags.youthLoveAfterAt;
  if (due === undefined || s.stats.monthsPlayed < due) return false;
  const g = greatMan(s);
  if (!g) { if (s.stats.monthsPlayed - due > LOVE_GIVE_UP) clearLove(s); return false; }
  s.pending.push({ eventId: 'youth_love_after', ctx: { name: s.sflags.youthLoveName ?? namesIn(s.year)[0], way: s.sflags.youthLoveWay ?? 'open', gid: g.id, kind: chance(s, FAVOUR_ODDS) ? 'favour' : 'jealous' } });
  clearLove(s);
  return true;
}
/** The friend of the surety, risen. */
function suretyAfter(s: GameState): boolean {
  const due = s.flags.suretyBackAt;
  if (due === undefined || s.stats.monthsPlayed < due) return false;
  const f = s.people[s.sflags.suretyOwed ?? ''];
  if (!f?.alive || f.exiled) { clearSurety(s); return false; }
  if (!risen(f) && s.stats.monthsPlayed - due < SURETY_RISE_WAIT) return false;
  const way = s.sflags.suretyWay ?? 'cleared';
  s.pending.push({ eventId: way === 'refused' || way === 'told' ? 'youth_surety_grudge' : 'youth_surety_repaid', ctx: { pid: f.id, way } });
  clearSurety(s);
  return true;
}

const youngFriend = (s: GameState): Person | undefined => {
  const fr = (s.player.friends ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !p.exiled && p.gender === 'm');
  if (fr.length) return pick(s, fr);
  const pool = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && !p.hist && p.familyId !== s.playerFamilyId && Math.abs(age(s, p) - age(s, player(s))) <= 4);
  return pool.length ? pick(s, pool) : undefined;
};

export function iuventusMonthly(s: GameState): void {
  const pc = player(s); const a = age(s, pc);
  if (s.gameOver || pc.exiled) return;
  // an heir does not inherit his father's actress, nor his father's friends' debts
  if (s.sflags.youthBy !== undefined && s.sflags.youthBy !== s.playerId) { clearLove(s); clearSurety(s); delete s.sflags.youthBy; }
  if (s.flags.suretyAt !== undefined && s.stats.monthsPlayed - s.flags.suretyAt >= 18) {
    delete s.flags.suretyAt; const who = s.people[s.sflags.suretyFor ?? '']; delete s.sflags.suretyFor;
    const paid = chance(s, DEFAULT_ODDS);
    if (paid) log(s, fx.join(`${who ? shortName(who) : 'Your friend'} cannot pay; the moneylenders come to you, as his surety`, fx.money(s, -SURETY)), 'bad');
    else log(s, `${who ? shortName(who) : 'Your friend'} pays his debts after all (his father died and left him enough). Your name comes off the bond.`, 'good');
    if (who) armSurety(s, who.id, paid ? 'paid' : 'cleared');
  }
  if (s.pending.length) return;
  // the mimes at the Floralia, the moneylenders on the Sacred Way and the great men's litters are Rome's: none of it
  // reaches a man in camp or abroad
  if (!s.player.inRome || s.player.soldier) return;
  if (loveAfter(s) || suretyAfter(s)) return;
  if (a < 16 || a > 24) return;
  if (!s.flags.youthLove && !pc.spouseId && a <= 21 && !waits(s, 'youth_love') && chance(s, 0.03)) { s.flags.youthLove = 1; s.pending.push({ eventId: 'youth_love', ctx: { name: pick(s, namesIn(s.year)) } }); return; }
  if (!s.flags.youthSurety && a >= 17 && !waits(s, 'youth_surety') && chance(s, 0.02)) {
    const f = youngFriend(s); if (!f) return;
    s.flags.youthSurety = 1; s.pending.push({ eventId: 'youth_surety', ctx: { pid: f.id } });
  }
}

const N = (c: Record<string, unknown>) => String(c.name);
const F = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
const G = (s: GameState, c: Record<string, unknown>) => s.people[String(c.gid)];
const gName = (s: GameState, c: Record<string, unknown>) => (G(s, c) ? shortName(G(s, c)) : 'her great man');
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** Where the friend stands now. */
function riseText(f: Person): string {
  const n = shortName(f);
  if (f.currentOffice === 'tribune_plebs') return `${n} is tribune of the plebs now, with the veto in his hand`;
  if (f.currentOffice && f.currentOffice !== 'military_tribune' && OFFICES[f.currentOffice]) return `${n} holds the ${officeship(f.currentOffice)} now`;
  const h = highestOffice(f);
  if (h) return `${n} has held the ${officeship(h)}, and sits in the Senate`;
  if (f.senator) return `${n} sits in the Senate now`;
  return `${n} has come into his father's estate and his father's clients, and his word carries in his tribe`;
}
const father = (s: GameState) => { const f = s.people[player(s).fatherId ?? '']; return f?.alive && !f.exiled ? f : undefined; };
const EV: Record<string, EventDef> = {
  youth_love: {
    id: 'youth_love', image: '🎭', title: (_s, c) => N(c),
    text: (s, c) => girlOf(c.name, s.year)?.text ?? `${mimes(s) ? `${N(c)} ${s.month === 3 || s.month === 4 ? 'dances' : 'danced'} in the mimes at the Floralia, a freedwoman with a laugh you can hear from the back of the theatre` : `${N(c)} has a house on the slope of the Aventine, a freedwoman with a laugh you can hear from the street`}. Half the young men of Rome are in love with her. For a month, by some miracle, she has preferred you. Your friends are envious; your family has heard.`,
    options: [
      { label: 'Love her openly, and pay for it.', hint: () => `−${GIFTS.toLocaleString('en-US')} denarii in gifts; stress −10; dignitas −1 (the old men talk). She will care, whatever she says`, blocked: (s) => (s.player.money < GIFTS ? `You need ${GIFTS.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => { armLove(s, N(c), 'open'); return fx.join(girlOf(c.name, s.year)?.summer ?? `A month of suppers, litters and ${s.year < -150 ? 'a borrowed house by the sea' : 'a villa at Baiae'} with ${N(c)}`, fx.money(s, -GIFTS), fx.stress(s, -10), fx.dignitas(s, -1)); } },
      { label: 'Write her poems instead of buying her pearls.', hint: (s) => `Learning check ${Math.round(poemOdds(s) * 100)}%: your ${VERSES(s)} are copied all over Rome (popularity +2, learning +1); otherwise she laughs at them (stress +3). She keeps them either way`,
        effect: (s, c) => { armLove(s, N(c), 'poems'); return chance(s, poemOdds(s)) ? fx.join(`Your ${VERSES(s)} to "${N(c)}" are sung at dinner parties all over the city`, fx.popularity(s, 2), fx.improve(s, 'learning')) : fx.join(`${N(c)} reads your verses aloud to her friends, doing your voice`, fx.stress(s, 3)); } },
      { label: 'End it, as your family wishes.', hint: (s) => `Stress +6${father(s) ? `; ${shortName(father(s)!)} +10` : ''}; dignitas +1`,
        effect: (s, c) => { const f = father(s); if (f) addOpinion(f, 10, 'He ended it, as we wished'); return fx.join(`You do not go to see ${N(c)} again`, fx.stress(s, 6), f ? `${shortName(f)} +10` : '', fx.dignitas(s, 1)); } },
    ],
  },
  youth_surety: {
    id: 'youth_surety', image: '🎲', title: (s, c) => `${shortName(F(s, c))} Needs a Surety`,
    valid: (s, c) => !!F(s, c)?.alive,
    text: (s, c) => `${shortName(F(s, c))} owes the moneylenders on the Sacred Way more than his father knows: dice, a racehorse, a girl, a dinner that got out of hand. They will extend it if a friend ${wellBorn(s) ? 'of good family' : 'whose name they know'} puts his name to the bond as surety. He asks you, with the charm that got him into debt in the first place.`,
    options: [
      { label: 'Put your name to the bond.', hint: (s, c) => `${shortName(F(s, c))} +15 now; in 18 months, ${Math.round(DEFAULT_ODDS * 100)}% he defaults and you pay ${SURETY.toLocaleString('en-US')} denarii. He will know who signed`,
        effect: (s, c) => { const f = F(s, c); addOpinion(f, 15, 'He stood surety for me'); s.flags.suretyAt = s.stats.monthsPlayed; s.sflags.suretyFor = f.id; return fx.join(`You sign. ${shortName(f)} embraces you and goes straight back to the dice`, `${shortName(f)} +15`); } },
      { label: 'Refuse him.', hint: (s, c) => `${shortName(F(s, c))} −15`, effect: (s, c) => { addOpinion(F(s, c), -15, 'He would not stand surety for me'); armSurety(s, F(s, c).id, 'refused'); return `${shortName(F(s, c))} laughs it off, and does not ask you to dinner again (−15).`; } },
      { label: 'Tell his father.', hint: (s, c) => `${shortName(F(s, c))} −30; dignitas +1 (the old men approve)`, effect: (s, c) => { addOpinion(F(s, c), -30, 'He told my father'); armSurety(s, F(s, c).id, 'told'); return fx.join(`His father pays the debts and bars the door to his son's friends, including you`, `${shortName(F(s, c))} −30`, fx.dignitas(s, 1)); } },
    ],
  },
  youth_love_after: {
    id: 'youth_love_after', image: '🎭', title: (_s, c) => `${N(c)} Again`,
    valid: (s, c) => !!G(s, c)?.alive && !G(s, c).exiled,
    text: (s, c) => {
      const g = shortName(G(s, c));
      const then = c.way === 'poems' ? `your ${VERSES(s)} to her` : girlOf(c.name, s.year) ? 'your summer with her' : s.year < -150 ? 'your summer by the sea' : 'your summer at Baiae';
      const like = s.year < -48 || N(c) === 'Cytheris' || G(s, c).hist === 'antony' ? '' : ', as Cytheris rode among Antony\'s lictors';
      const now = `Years have passed since ${N(c)} ${girlOf(c.name, s.year)?.then ?? (mimes(s) ? 'danced at the Floralia' : 'kept her house on the Aventine')} and preferred you. She rides through Rome now in an open litter among ${g}'s attendants${like}, and men who would not once have been seen with her wait at her door.`;
      return c.kind === 'favour'
        ? `${now} She has not forgotten ${then}. A note in her own hand asks, for old times' sake, that you speak to the praetor for a freedman of hers in a lawsuit. ${g} need not know; or he may hear of it from her, and think well of you.`
        : `${now} And ${g} has heard of ${then}${c.way === 'poems' ? ', sung at a dinner where he was a guest' : ''}. Great men do not like to share even the past${s.year >= -37 ? '; Gallus lost his Lycoris to a soldier, and wrote poems about it' : ''}. ${g}'s friends have begun to speak of you coolly.`;
    },
    options: [
      { label: 'Speak for her freedman.',
        hint: (s, c) => `Influence −${FAVOUR_INF} (your credit with the praetor), dignitas −${FAVOUR_DIG} (an errand of hers); ${gName(s, c)} +${FAVOUR_THANKS} when she tells him who helped`,
        hidden: (_s, c) => c.kind !== 'favour', blocked: (_s, c) => (c.kind !== 'favour' ? 'She asks nothing of you.' : null),
        effect: (s, c) => { const g = G(s, c); addOpinion(g, FAVOUR_THANKS, 'You did my lady a kindness'); return fx.join(`The praetor finds for her freedman. ${N(c)} sends a single rose, and ${shortName(g)} greets you by name in the Forum`, fx.influence(s, -FAVOUR_INF), fx.dignitas(s, -FAVOUR_DIG), `${shortName(g)} +${FAVOUR_THANKS}`); } },
      { label: 'Go to supper with her, for old times\' sake.',
        hint: (s, c) => `Stress −${SUPPER_STRESS}; ${pct(SUPPER_CAUGHT)} ${gName(s, c)} hears of it (his opinion −${SUPPER_JEALOUS})`,
        hidden: (_s, c) => c.kind !== 'favour', blocked: (_s, c) => (c.kind !== 'favour' ? 'She has not asked you.' : null),
        effect: (s, c) => {
          const st = fx.stress(s, -SUPPER_STRESS);
          if (!chance(s, SUPPER_CAUGHT)) return fx.join(`An evening of old songs and older jokes; she still laughs the same way, and no one tells ${shortName(G(s, c))}`, st);
          const g = G(s, c); addOpinion(g, -SUPPER_JEALOUS, 'You dined with my mistress');
          return fx.join(`A pleasant evening, and by morning ${shortName(g)} knows every course of it`, st, `${shortName(g)} −${SUPPER_JEALOUS}`);
        } },
      { label: 'Send a courteous refusal.',
        hint: (s, c) => `Dignitas +${REFUSE_DIG} (the old men approve); ${gName(s, c)} −${REFUSE_COOL} (she tells him you have grown proud)`,
        hidden: (_s, c) => c.kind !== 'favour', blocked: (_s, c) => (c.kind !== 'favour' ? 'She asks nothing of you.' : null),
        effect: (s, c) => { const g = G(s, c); addOpinion(g, -REFUSE_COOL, 'You slighted my mistress'); return fx.join(`You write that you remember her dancing with pleasure, and that the praetor is a hard man to ask`, fx.dignitas(s, REFUSE_DIG), `${shortName(g)} −${REFUSE_COOL}`); } },
      { label: 'Call on him, and laugh it off as a boy\'s folly.',
        hint: (s, c) => `Oratory check ${pct(laughOdds(s))}: he laughs with you (${gName(s, c)} +${LAUGH_WIN}); otherwise he hears a rival (−${LAUGH_LOSE})`,
        hidden: (_s, c) => c.kind === 'favour', blocked: (_s, c) => (c.kind === 'favour' ? 'He is not jealous.' : null),
        effect: (s, c) => {
          const g = G(s, c);
          if (chance(s, laughOdds(s))) { addOpinion(g, LAUGH_WIN, 'He laughed off his old affair'); return `"We were all poets at nineteen," you tell ${shortName(g)}, "and all bad ones." He laughs, and pours you his own wine (+${LAUGH_WIN}).`; }
          addOpinion(g, -LAUGH_LOSE, 'He made light of my mistress'); return `You make light of it, and ${shortName(g)} hears a man making light of ${N(c)}. He does not laugh (−${LAUGH_LOSE}).`;
        } },
      { label: 'Send him a gift, and keep away from her.',
        labelFn: () => `Send him a gift, and keep away from her (${JEALOUS_GIFT.toLocaleString('en-US')} denarii).`,
        hint: (s, c) => `−${JEALOUS_GIFT.toLocaleString('en-US')} denarii; ${gName(s, c)} +${GIFT_SETTLES}`,
        hidden: (_s, c) => c.kind === 'favour',
        blocked: (s, c) => (c.kind === 'favour' ? 'He is not jealous.' : s.player.money < JEALOUS_GIFT ? `You need ${JEALOUS_GIFT.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => { const g = G(s, c); addOpinion(g, GIFT_SETTLES, 'He sent a handsome gift and kept his distance'); return fx.join(`A Corinthian bronze goes to ${shortName(g)}'s house with your compliments, and you cross the street when her litter passes`, fx.money(s, -JEALOUS_GIFT), `${shortName(g)} +${GIFT_SETTLES}`); } },
      { label: 'Let him be jealous.',
        hint: (s, c) => `${gName(s, c)} −${JEALOUS_COLD}; popularity +${JEALOUS_POP} (the city enjoys the story)`,
        hidden: (_s, c) => c.kind === 'favour', blocked: (_s, c) => (c.kind === 'favour' ? 'He is not jealous.' : null),
        effect: (s, c) => { const g = G(s, c); addOpinion(g, -JEALOUS_COLD, 'He loved my mistress first'); return fx.join(`The story goes round every barber's shop in Rome, and ${shortName(g)} hears it in all of them`, `${shortName(g)} −${JEALOUS_COLD}`, fx.popularity(s, JEALOUS_POP)); } },
    ],
  },
  youth_surety_repaid: {
    id: 'youth_surety_repaid', image: '🤝', title: (s, c) => `${shortName(F(s, c))} Remembers`,
    valid: (s, c) => !!F(s, c)?.alive && !F(s, c).exiled,
    text: (s, c) => `${riseText(F(s, c))}. ${c.way === 'paid' ? `When he could not pay, you paid the moneylenders ${SURETY.toLocaleString('en-US')} denarii for him, and never asked for it back.` : 'You put your name to his bond when no one else would; he paid in the end, but he remembers who signed.'}${s.year >= -48 ? ' Curio, tribune in 50 BC, brought Antony, who had stood surety for his debts, into Caesar\'s friendship.' : ''} ${shortName(F(s, c))} comes to your morning reception himself, ahead of the line, and asks what he can do for you.`,
    options: [
      { label: 'Ask for his voice now, at the Rostra and in the Senate.',
        hint: () => `Influence +${REPAY_INF}`,
        effect: (s, c) => fx.join(`${shortName(F(s, c))} speaks of you in public as the friend who stood by him, and men who did not know it take note`, fx.influence(s, REPAY_INF)) },
      { label: 'Let him owe you a favour, to call in when you need it.',
        hint: (s, c) => `He owes you (beneficium): call it in from Politics for votes at your election, his following or a purse; ${shortName(F(s, c))} +${REPAY_BOND_OPINION}`,
        blocked: (s, c) => (bonded(s, String(c.pid), 'beneficium') ? 'He already owes you a favour.' : null),
        effect: (s, c) => { const f = F(s, c); addBond(s, 'beneficium', f.id, 'you stood surety for his debts when you were young'); addOpinion(f, REPAY_BOND_OPINION, 'He stood surety for me when no one else would'); return fx.join(`${shortName(f)} takes your hand: whatever you ask, whenever you ask it`, `he owes you a favour (beneficium)`, `${shortName(f)} +${REPAY_BOND_OPINION}`); } },
      { label: 'Ask nothing. Friends do not keep accounts.',
        hint: (s, c) => `${shortName(F(s, c))} +${REPAY_FRIEND_OPINION}; dignitas +${REPAY_DIG}`,
        effect: (s, c) => { const f = F(s, c); addOpinion(f, REPAY_FRIEND_OPINION, 'He asked nothing for the old debt'); return fx.join(`You tell him the bond was paid long ago. He does not forget that either`, `${shortName(f)} +${REPAY_FRIEND_OPINION}`, fx.dignitas(s, REPAY_DIG)); } },
    ],
  },
  youth_surety_grudge: {
    id: 'youth_surety_grudge', image: '🎲', title: (s, c) => `${shortName(F(s, c))} Has Not Forgotten`,
    valid: (s, c) => !!F(s, c)?.alive && !F(s, c).exiled,
    text: (s, c) => `${riseText(F(s, c))}. ${c.way === 'told' ? 'You told his father about his debts, years ago; the old man paid them and barred his door to his son\'s friends.' : 'Years ago, when he needed a name on his bond, you would not give yours.'} He has not forgotten. At a dinner this month he lets fall a joke about friends who count their money, and the men who know the story laugh.`,
    options: [
      { label: 'Go to his house and make it up.',
        hint: (s, c) => `Oratory check ${pct(mendOdds(s))}: ${shortName(F(s, c))} +${MEND_WIN}; otherwise he −${MEND_LOSE} and stress +${MEND_STRESS}`,
        effect: (s, c) => {
          const f = F(s, c);
          if (chance(s, mendOdds(s))) { addOpinion(f, MEND_WIN, 'He came to make it up'); return `You tell ${shortName(f)} you were young and careful, and that he was young and in debt, and that you were both fools. He laughs at last (+${MEND_WIN}).`; }
          addOpinion(f, -MEND_LOSE, 'He came begging, years too late'); return fx.join(`${shortName(f)} hears you out in the atrium and does not ask you to sit`, `${shortName(f)} −${MEND_LOSE}`, fx.stress(s, MEND_STRESS));
        } },
      { label: 'Send a gift fit for his new standing.',
        labelFn: () => `Send a gift fit for his new standing (${GRUDGE_GIFT.toLocaleString('en-US')} denarii).`,
        hint: (s, c) => `−${GRUDGE_GIFT.toLocaleString('en-US')} denarii; ${shortName(F(s, c))} +${GIFT_MENDS}`,
        blocked: (s) => (s.player.money < GRUDGE_GIFT ? `You need ${GRUDGE_GIFT.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => { const f = F(s, c); addOpinion(f, GIFT_MENDS, 'He sent a handsome gift'); return fx.join(`A silver service goes to ${shortName(f)}'s house with your compliments on his success`, fx.money(s, -GRUDGE_GIFT), `${shortName(f)} +${GIFT_MENDS}`); } },
      { label: 'Let him talk.',
        hint: (s, c) => `Influence −${GRUDGE_INF} (his jokes go round); ${shortName(F(s, c))} −${GRUDGE_COLD}`,
        effect: (s, c) => { const f = F(s, c); addOpinion(f, -GRUDGE_COLD, 'He did not even trouble to answer'); return fx.join(`${shortName(f)}'s joke goes round the Forum, and grows in the telling`, fx.influence(s, -GRUDGE_INF), `${shortName(f)} −${GRUDGE_COLD}`); } },
    ],
  },
};
Object.assign(EVENTS, EV);
