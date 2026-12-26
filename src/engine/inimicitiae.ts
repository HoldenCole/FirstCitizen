// The enemy whom his father left him (R555). The first page of a noble's life says that the two houses had hated each
// other for twenty years, and that at the funeral none of them came. Here they are met: a boy of theirs in the bath, the
// cause of it, a coffin of their own, a letter that would ruin them, and the day when it is ended or handed on.
// A son took up his father's enmities, and was praised for it: the young Luculli prosecuted the man who had accused their
// father (Plutarch, Lucullus 1; Cicero, On Duties 2.50).
import { headOf } from './rivalState';
import { waits } from './primordiaState';
import { lisOf, lisRuns } from './lisState';
import type { Family, GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { told, type Pick } from './scenae';
import { absMonth } from './courts';
import { isWard } from './childState';
import { age, fullName, gentes, highestOffice, player, shortName, yearLabel } from './util';
import { motherNow, steady } from './intima';
import { OFFICES } from '../data/offices';
import { clamp } from './rng';
import * as fx from './effects';

export const INIM_GAP = [16, 24, 30, 30, 36] as const;
const foe = (s: GameState): Family | undefined => { const f = s.families[s.sflags.inheritedFoe ?? '']; return f && !f.isPlayer ? f : undefined; };
/** A man of theirs: the nearest to his own age, and the eldest. */
const men = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.familyId === s.sflags.inheritedFoe && age(s, p) >= 15);
const youth = (s: GameState): Person | undefined => { const a = age(s, player(s)); return men(s).sort((x, y) => Math.abs(age(s, x) - a) - Math.abs(age(s, y) - a) || (x.id < y.id ? -1 : 1))[0]; };
const elder = (s: GameState): Person | undefined => men(s).sort((x, y) => age(s, y) - age(s, x) || (x.id < y.id ? -1 : 1))[0];
const did = (s: GameState, id: string): string => (s.sflags.inimDid ?? '').split('|').find((x) => x.startsWith(`${id}:`))?.slice(id.length + 1) ?? '';
/** How much he has done to end it, less what he has done to keep it. */
export const inimTally = (s: GameState): number => ['greeted:1', 'laughed:1', 'told:1', 'stops:1', 'went:2', 'stood:1', 'returned:2', 'burned:1', 'stared:-1', 'swore:-1', 'used:-3', 'light:-2'].reduce((n, x) => { const [k, v] = x.split(':'); return n + ((s.sflags.inimDid ?? '').split('|').some((y) => y.endsWith(`:${k}`)) ? Number(v) : 0); }, 0);

interface T { G: string; y: string; e: string; same: boolean; peace: number; oratory: number; did: (id: string) => string; cause: string;
  /** his father has been buried, and none of them came */
  buried: boolean;
  /** he and you have met before: at a dinner, in court (R728) */
  met: boolean }
const CAUSES = [
  'It was about a chair. Your grandfather had put his cloak on it, at the Plebeian Games, and gone to speak to somebody; and when he came back there was a man in it, and the cloak was on the ground. The man said that he had not seen a cloak.',
  'It was about a pear tree. It stood on the line between two farms at Tibur, and one year the pears were taken, all of them, in one night. It was boys. It was known within a month that it had been boys. But by then somebody had said "thief", before a magistrate, and it had been written down.',
  'It was about a dinner. They had asked your father, and he had answered, and the answer was never brought. The slave had dropped it in a drain, and was afraid to say. So they had kept a place for him until dark, with the fish getting cold, before eleven people.',
];
interface Inim { id: string; image: string; title: string; beat: (t: T) => { text: string; opts: Pick[] } }
export const INIM: Inim[] = [
  { id: 'balneum', image: '🛁', title: 'One of Them', beat: (t) => ({
    text: `You have been talking for some time, in the hot room, to a man ${t.met ? 'whom you cannot make out for the steam' : t.same ? 'of about your own age' : 'whom you do not know'}. He is funny about the heat. He has a theory about the attendant. You have told him a thing about your cousin that you had not told to anybody. Then his slave comes with the towels, and says his name.\n\nIt is ${t.y}. He has just been told yours. You sit there, the two of you, side by side on the hot stone, with nothing on, and with twenty years between you. ${t.met ? 'You have met before, with your clothes on, and in company, and were both of you very careful.' : t.buried ? 'None of them had come to the funeral.' : 'None of them has been under your father\'s roof in your lifetime.'} He is trying to remember, one can see, what it is that one does.`,
    opts: [
      { say: 'Ask him what he was going to say about the attendant.', then: 'He tells you. It is worth hearing. You leave by different doors, a little time apart, as if you had been two people doing something wrong', g: { stress: -4, bent: 'kind' as const }, k: 'greeted' },
      { say: 'Get up, and go to the other end.', then: 'It is a small room. The other end is about four paces off. You sit there until you nearly faint, and so does he, since neither of you is going to be the first to be too hot', g: { dignitas: 1, stress: 2 }, k: 'stared' },
      ...(t.buried ? [] : [{ say: 'Ask him if he knows what it is about.', then: '"No," says he. "I thought that you would." It turns out that neither of you had ever liked to ask. You part over it quite shyly, like two people who have broken the same dish', g: { stress: -3 }, k: 'told' }]),
      ...(!t.buried ? [] : [{ say: 'Say: "You did not come to the funeral."', then: '"No," says he. He goes red, or he was red before. "They told us not to. I had got my shoes on." It is a thing that you cannot do anything with. You take it home with you', g: { stress: 3, bent: 'frank' as const }, k: 'told' }]),
    ] }) },
  { id: 'causa', image: '🕯', title: 'What It Was About', beat: (t) => ({
    text: `You have asked everyone in the house what it was that the ${t.G} did, and they have all lowered their voices, and nobody has told you. It is an old freedman of your father's who does, in the end. He is shelling beans. He had been there.\n\n${t.cause}\n\nHe goes on with the beans. He says that there had been a good deal since then: an election; two lawsuits; a dog. But that was what it was. "I should not say so to anybody," says the old man. "Men have died of that."`,
    opts: [
      { say: 'Laugh.', then: 'You cannot help it. He looks at you, quite shocked; and then a bean goes across the floor, and he has to put down the bowl. "Your father never laughed about it," he says, when he can. "Not once. I used to wait for it"', g: { stress: -7, bent: 'kind' as const }, k: 'laughed' },
      { say: 'Say that it was well done of us, and that you will keep it up.', then: 'He nods. He has heard that before, in the same room, and in very nearly the same voice. He gives you some of the beans to do', g: { dignitas: 2, stress: 2 }, k: 'swore' },
      { say: 'Have it written down, as he told it.', then: 'You have it done in two copies. One is for your own box. You do not know yet what the other is for. You had only thought that there ought to be two', g: { stress: -2 }, k: 'told' },
    ] }) },
  { id: 'funus', image: '⚱', title: 'The Cypress on Their Door', beat: (t) => ({
    text: `There is a branch of cypress on the door of the ${t.G}. It is the grandmother, who was ninety, and had been the last of them who could still say how it all began, and said it at dinner. They carry her out this evening. The whole of Rome that matters will walk behind her.\n\n${t.buried ? 'None of them had come to yours. It had been noticed. There had been a place left in the street for them, about as wide as a cart.' : 'None of them has walked behind one of yours for twenty years. It is always noticed. There is a place left in the street for them, about as wide as a cart.'} Your best dark cloak is lying on the chest. You did not tell anybody to put it out.`,
    opts: [
      { say: 'Go, and walk in the place that they had left empty.', then: `Heads turn all the way down the street, like corn. ${t.y} sees you. He does not do anything. But at the corner of the Forum, where it gets narrow, he moves half a pace to the left, so that there is room for one more`, g: { dignitas: 3, stress: 4 }, k: 'went' },
      { say: 'Stand at the end of your own street, with your head covered, until she has gone by.', then: 'It is not going, and it is not staying away. There were nine people who saw you, and they have eleven opinions of it. In the morning there is a honey-cake from that house, of the kind that is given to those who walked', g: { dignitas: 1, stress: 1 }, k: 'stood' },
      { say: 'Have all the lamps in the house lit.', then: 'One can see it from the river. It is a very fine sight. You go through the rooms yourself, afterwards, and put them out one at a time, and it takes much longer than you would have thought', g: { popularity: 1, stress: 6 }, k: 'light' },
    ] }) },
  { id: 'codicilli', image: '✉', title: 'Thirty Denarii', beat: (t) => ({
    text: `A man has come in by the back. He keeps the letters of the ${t.G}, or did, until yesterday, and he has brought one with him. He puts it down on your table, and keeps a finger on it. It is from ${t.e} to a tax-farmer. It says how much, and what for. It would do for a court; it would do for the Rostra; there is even the seal.\n\nHe wants thirty denarii for it. He says that he had thought of you at once.`,
    opts: [
      { say: 'Buy it, and have it read out in the Forum.', p: t.oratory, then: `You read it yourself, slowly, as one does with a will. There is a great silence, and then there is not. ${t.e} is not prosecuted, but he does not come down to the Forum for a year, and when he does he looks at the ground in front of him, as one looks for a coin`, g: { money: -30, influence: 6, popularity: 4, stress: 2 }, bad: `You read it yourself, and ${t.e} gets up, and reads the rest of it: the lower half, which the man had cut off, and had not told you. It was a joke between friends. You had not known that you could hear a whole Forum breathe in`, bg: { money: -30, dignitas: -4, stress: 8 }, k: 'used' },
      { say: 'Buy it, and send it back to them.', then: `You send it without a word. For some days there is nothing. Then your steward finds a jar of pears at the back door, the hard kind, that one has to keep until the winter. There is no word with that either`, g: { money: -30, dignitas: 2, stress: -3 }, k: 'returned' },
      { say: 'Have him put out by the way he came.', then: 'He takes it to somebody else, who gives him twenty. You read it in the Forum like everybody else. It is not very much, when one hears it read by another man', g: { stress: 1, dignitas: 1 }, k: 'burned' },
    ] }) },
  { id: 'finis', image: '🚪', title: 'The Chair', beat: (t) => ({
    text: `${t.peace >= 3
      ? `${t.e} is standing in your hall. He has come in the morning, with the clients, and taken his turn. Your doorkeeper had been so frightened that he had let him in. He is the head of the ${t.G}, and not one of them has been through that door since before you could walk.\n\n"I have a grandson," he says, "who has asked me what it was about." He waits. "And I began to tell him," says the old man. He looks round the hall, at all your people, who are holding their breath, and then at you. "I should like," he says, "to sit down."`
      : `They have sent you a list. It is a custom of theirs, it appears; they do it when there is a new head of the house, or when the old one feels a draught. It is the houses with whom the ${t.G} do not dine. There are four on it. Three of them have died out.\n\nYou are the fourth. Somebody has gone over the letters again, where they had faded. ${t.e} has signed it, and the hand shakes a good deal. The boy who brought it is standing there. He is about eight, and has their nose, and has been told to wait for an answer.`}`,
    opts: t.peace >= 3 ? [
      { say: 'Have a chair brought.', then: 'It is brought. It is the good one. He puts his hand on the seat first, and looks to see that there is no cloak on it; you see him do it; and then he sees that you have seen. Nobody in the hall has any idea why two men of that age should have to hold on to one another', g: { dignitas: 5, influence: 5, stress: -12 }, k: 'peace' },
      { say: 'Say that he may, but that you will stand.', then: 'He sits, and you stand. It is agreed in that way: that nobody is to be asked to dinner, and that nobody is to be asked why. It is not peace. It is a thing which one can hand on to a child without having to explain it', g: { dignitas: 3, stress: -5 }, k: 'truce' },
      { say: 'Tell him that your father had stood.', then: 'He takes it very well. He thanks the doorkeeper on the way out. You have won it, you suppose; you had not known that it could be won. You look for somebody to tell, and find that it would have had to be him', g: { dignitas: 1, stress: 9 }, k: 'kept' },
    ] : [
      { say: 'Tell the boy what it was about.', p: clamp(0.35 + t.peace * 0.1, 0.1, 0.8), then: 'He listens to all of it with his mouth open. "Is that all?" he says. He goes home and says it there, at dinner, in the same voice. You are told that there was a silence, and that then the old man had to be helped from the room, and that it was laughing', g: { stress: -10, influence: 3 }, bad: 'He listens to all of it. "It was not like that," says the boy. He tells you how it was. He has it quite by heart. He is eight, and he has gone white to the lips', bg: { stress: 7 }, k: 'boy' },
      { say: 'Send them a list of your own.', then: 'There is only one name on it. You have it cut in bronze. It is good work, and it will be there when nobody can say who either of you were', g: { dignitas: 2, stress: 4 }, k: 'kept' },
      { say: 'Give the boy a pear, and no answer.', then: 'He does not know if he is allowed to. He looks at it all the way down the street; and at the corner, where he thinks that nobody can see him, he eats it', g: { stress: -3 }, k: 'pear' },
    ] }) },
];
function theirs(s: GameState): T | undefined {
  const f = foe(s), y = youth(s), e = elder(s);
  if (!f || !y || !e) return undefined;
  return { G: gentes(f.nomen), met: !!y.opMods?.length || !!y.deeds?.some((d) => d.to === s.playerId), y: fullName(y), e: shortName(e), same: Math.abs(age(s, y) - age(s, player(s))) <= 5, peace: inimTally(s), oratory: fx.checkChance(s, 'oratory', 9), did: (id) => did(s, id), cause: CAUSES[s.seed % CAUSES.length], buried: s.sflags.background !== 'heir' || !s.people[player(s).fatherId ?? '']?.alive };
}
const home = (s: GameState): boolean => { const pc = player(s); return pc.alive && !pc.exiled && s.player.inRome && !isWard(s) && age(s, pc) >= 16 && !s.player.soldier && !s.player.command && !s.player.staffPost && s.princepsId !== pc.id; };
Object.assign(EVENTS, Object.fromEntries(INIM.map((x) => [`inim_${x.id}`, told({ id: `inim_${x.id}`, image: x.image, title: () => x.title, valid: (s) => home(s) && !s.sflags.inimEnd }, {
  beat: (s) => { const t = theirs(s); return t && x.beat(t); }, acts: 1,
  then: (s, _c, _i, p, out, ok) => {
    const f = foe(s)!, G = gentes(f.nomen);
    s.sflags.inimDid = [s.sflags.inimDid, `${x.id}:${p.k ?? ''}`].filter(Boolean).join('|');
    if (x.id !== 'finis') return;
    const over = p.k === 'peace' || p.k === 'truce' || (p.k === 'boy' && ok);
    s.sflags.inimEnd = over ? 'pax' : 'manet';
    if (over) { // only terms end a feud (util.ts FEUD_CAP): these are the terms
      if (s.sflags.nemesis === f.id) delete s.sflags.nemesis;
      f.relation = Math.max(f.relation, p.k === 'peace' ? 20 : 0);
    }
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${over ? `the enmity of the two houses, yours and the ${G}, was ended by ${shortName(player(s))}` : `${shortName(player(s))} left the enmity of the ${G} to those who come after him`}.`);
    return over ? `${out} The feud with the ${G} is over.` : out;
  },
})])) satisfies Record<string, EventDef>);

/** The month after the toga (R616): who they are, from the one person in the house who has watched them for twenty years. What
 *  it was about she does not know: that is the old freedman's (inim_causa). */
/** Every first month of a life with an enemy had the same mother folding the same toga (R828): she has three ways of coming to it, and what may be answered is the same. */
const matersWay = (s: GameState): 0 | 1 | 2 => (motherNow(s) ? (Math.floor(steady(s.seed, s.playerId, 'mater') * 3) as 0 | 1 | 2) : 0);
const MATER: Record<1 | 2, { text: (them: string, head: string, who: string) => string; then: [asked: string, stops: string, names: string] }> = {
  1: { text: (them, head, who) => `Your mother has the list of those who came to the funeral, and is going down it with a pin. "And these did not," she says. The head of the ${them} is ${head}. ${who === 'he' ? 'It is he who' : `And there is ${who}, who`} has been asking about you. "They won't come with sticks. They'll wait until there is something that you want."`,
    then: ['She puts the pin down. "I should have asked them to it," she says. "Then they would have had to say no." She looks at you, to see if you are laughing. You find out afterwards that she did ask them', '"He said that," she says. "At his own father\'s funeral." She puts the pin through their name, and then she thinks again and takes it out', 'She does not need the list for it. She has them by houses: who married whom, and with how much, and who has never forgiven it. It goes on until the lamps are lit. You had thought that all this time she had been talking about weddings'] },
  2: { text: (them, head, who) => `In the market your mother takes your arm, and turns you round to look at some onions. "That was ${who}, who has been asking about you," she says. "They hated your father. The head of the ${them} is ${head}. They won't come with sticks. They'll wait until there is something that you want."`,
    then: ['She weighs an onion in her hand. "Smile at them," she says. "Every time. They cannot bear it." You find out afterwards that she has done it for twenty years, to all of them, by name', '"He said that," she says. "Just here. He was nineteen, and he had bought me a melon." She puts the onion back, and then she thinks again and buys it', 'She tells you all the way home, hardly moving her lips: who married whom, and with how much, and who has never forgiven it. People greet her, and she greets them in the middle of it. You had thought that all this time she had been talking about weddings'] },
};
EVENTS.inim_mater = told({ id: 'inim_mater', image: '🕯', title: (s) => ['What the Women Know', 'Those Who Did Not Come', 'Look at the Onions'][matersWay(s)], valid: (s) => home(s) && !!theirs(s) }, {
  who: (s) => motherNow(s), acts: 1,
  beat: (s) => {
    const f = foe(s), e = (f && headOf(s, f)) ?? elder(s), t = theirs(s), y = youth(s), m = motherNow(s); // the head is the man whom the Overview names (R711)
    if (!t || !e || !y) return undefined;
    const off = highestOffice(e), she = m ? 'your mother' : 'the old nurse', She = m ? 'Your mother' : 'The old nurse', him = `${fullName(e)}, who is ${age(s, e)}${off ? `, and has been ${OFFICES[off].name.toLowerCase()}` : ''}`;
    const young = y.id === e.id ? 'He has nobody to come after him yet, so he has time for you.' : `Then there is ${shortName(y)}, who is ${age(s, y)}. ${t.same ? 'Whatever you stand for, he will stand for, and in the same year if they can manage it.' : 'He does what he is told in that house, and has been told about you.'}`;
    // the one whom he will have to deal with (engine/lis.ts), if it is neither of these
    const l = lisOf(s), third = l && s.people[l.foe], look = third?.alive && third.familyId === e.familyId && !l!.end ? ` ${third.id === e.id || third.id === y.id ? `It is ${shortName(third)}` : `And there is ${fullName(third)}, who is ${age(s, third)}. It is ${third.gender === 'f' ? 'she' : 'he'}`} who has been asking about you.` : '';
    const way = matersWay(s), other = way ? MATER[way] : undefined;
    if (other) { const who = third?.alive && third.familyId === e.familyId && !l!.end ? third : y, x = other.then; return { text: other.text(t.G, fullName(e), who.id === e.id && way === 1 ? 'he' : fullName(who)), opts: [
      { say: 'Ask her what she would do.', then: x[0], g: { op: 8, said: 'You asked her what she would do', influence: 2 }, k: 'asked' },
      { say: 'Say that it stops with you.', then: x[1], g: { op: 4, said: 'You said that the old feud would stop with you', stress: -2 }, k: 'stops' },
      { say: 'Learn them all by heart, and whom they owe.', then: x[2], g: { influence: 5, stress: 3 }, k: 'names' } ] }; }
    return {
      text: `The house is quiet by the ninth hour. ${She} is folding your father's other toga, the one that he was not carried out in, and it is taking her a long time.\n\n"You had better know who they are," she says. The head of the ${t.G} is ${him}. He laughs in court, before the other man has finished. ${young}${look}\n\n"They will not come with sticks," says ${she}. "It is not that. They will wait until there is something that you want." You ask her what it was about. She says that she had asked your father that every year, and that he used to go red, and look for his shoes.`,
      opts: [
        { say: 'Ask her what she would do.', then: `She stops folding. "I should send a dish of something," she says, "when they have a birth. Not to him. To her." She looks at you, to see if you are laughing. "Nobody has ever asked me," says ${she}. You find out afterwards that she knows the birthdays of all their children`, g: { ...(m ? { op: 8, said: 'You asked her what she would do' } : {}), influence: 2 }, k: 'asked' },
        { say: 'Say that it stops with you.', then: `"He said that," she says. "In the garden. He was nineteen." She finishes the toga, and puts it at the bottom of the chest, and then she thinks again and puts it on the top`, g: { ...(m ? { op: 4, said: 'You said that the old feud would stop with you' } : {}), stress: -2 }, k: 'stops' },
        { say: 'Learn them all by heart, and whom they owe.', then: `She has them by houses, like a woman counting linen: who married whom, and with how much, and who has never forgiven it. It goes on until the lamps are lit. You had thought that all this time she had been talking about weddings`, g: { influence: 5, stress: 3 }, k: 'names' },
      ],
    };
  },
  then: (s, _c, _i, p, out) => { s.sflags.inimDid = [s.sflags.inimDid, `mater:${p.k ?? ''}`].filter(Boolean).join('|'); return out; },
});

/** Wired into turn.ts: one scene every two years or so, in a quiet month. No dice. */
export function inimicitiaeMonthly(s: GameState): void {
  if (s.stats.monthsPlayed <= 3 && s.player.generation === 1 && !s.gameOver && s.sflags.inheritedFoe && !s.sflags.inimDid && s.sflags.background !== 'heir' && age(s, player(s)) <= 18 && home(s) && theirs(s) && !s.pending.some((p) => p.eventId === 'inim_mater')) s.pending.unshift({ eventId: 'inim_mater', ctx: {} });
  // while the one long matter with a man of theirs is being fought (engine/lis.ts), these wait: they are the years after it
  if (lisRuns(s)) { s.flags.inimAt = absMonth(s); return; }
  if (s.gameOver || s.pending.length || !s.sflags.inheritedFoe || s.sflags.inimEnd || !home(s) || !theirs(s)) return;
  // …and what lay between the houses he has found out in it already
  if ((lisOf(s)?.mark ?? 'lapsed') !== 'lapsed' && INIM[s.flags.inimN ?? 0]?.id === 'causa') s.flags.inimN = (s.flags.inimN ?? 0) + 1;
  const now = absMonth(s), n = s.flags.inimN ?? 0;
  s.flags.inimAt ??= now;
  // the houses have made their peace by another road (engine/houses.ts), or the player has carried theirs off
  if (!INIM[n] || (foe(s)!.relation > 0 && s.sflags.nemesis !== s.sflags.inheritedFoe) || now - s.flags.inimAt < INIM_GAP[n] || waits(s, 'inim')) return;
  s.flags.inimN = n + 1; s.flags.inimAt = now;
  s.pending.push({ eventId: `inim_${INIM[n].id}`, ctx: {} });
}
