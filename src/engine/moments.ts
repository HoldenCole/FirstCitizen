// The days a man remembers: the first morning of an office, a commission from the emperor, the end of a war. What is said
// on them is here; ui/momentArt.ts draws them, full window (engine/stage.ts, kind "honour"). The consul's day and the new
// senator's are queued by the turn of the year (turn.ts), as they always were. The rest are queued by the window alone
// (openMoments, from ui/stage.tsx), as with the first steps of a battle: they give nothing and cost nothing, so a life
// played without a window misses only the reading.
import * as fx from './effects';
import type { GameState, Person, War } from './types';
import { EVENTS, type EventDef } from './events';
import { OFFICES } from '../data/offices';
import { listed } from './elections';
import { PROVINCES, provinceNameIn } from '../data/world';
import { foeOf } from './battle';
import { absMonth } from './courts';
import { consulship } from './fasti';
import { imperialNames } from './factionNames';
import { POST_BY_ID, postTitle } from './imperial';
import { childrenNow, motherNow, wifeNow } from './intima';
import { caesarInRome } from './presence';
import { isChristian } from './religionState';
import { magistratesTurn } from './romanYear';
import type { StageAsk } from './stage';
import { age, fmtMoney, player, shortName } from './util';

type Ctx = Record<string, string | number>;
const pc = (s: GameState): Person => player(s);

/** How often this man has held the office, this year's among them; and how often men of his house had it before him. */
export const timesIn = (s: GameState, office: string): number => new Set(pc(s).offices.filter((o) => o.office === office && o.year <= s.year).map((o) => o.year)).size;
export const housesBefore = (s: GameState, office: string): boolean => {
  const mine = shortName(pc(s)), rx = new RegExp(`: (.+) took office as ${OFFICES[office]?.name}\\.$`);
  // the birth he chose gave him a consul for a grandfather (events.ts playerHouseHadConsul)
  if (office === 'consul' && ['nobilis', 'patrician'].includes(s.sflags.background ?? '')) return true;
  return s.player.houseHistory.some((l) => { const m = rx.exec(l); return !!m && m[1] !== mine; })
    || Object.values(s.people).some((p) => p.id !== s.playerId && p.familyId === s.playerFamilyId && p.offices.some((o) => o.office === office));
};
/** No ox was led up to Jupiter for a Christian consul, nor for any once the emperors were Christian. */
export const noOx = (s: GameState): boolean => isChristian(s) || s.year >= 324;

const list = (l: string[]): string => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const going = (w: War): string => (w.progress >= 35 ? 'which is going well' : w.progress <= -20 ? 'which is going badly' : 'which nobody is winning');
/** What the last men in office have left him, in a few lines, with the figures. */
export function inherited(s: GameState): string {
  const w = s.world, out: string[] = [], wars = w.wars.filter((x) => x.province);
  if (!wars.length) out.push('Last year\'s consuls have left you no war. They have pointed this out to everyone.');
  else if (wars.length === 1) out.push(`Last year's consuls have left you the war against ${foeOf(wars[0].name)}, ${going(wars[0])}.`);
  else out.push(`Last year's consuls have left you ${COUNT[wars.length] ?? wars.length} wars: against ${list(wars.map((x) => foeOf(x.name)))}.`);
  out.push(w.treasury < 0 ? `The treasury owes ${fmtMoney(-w.treasury)} denarii.` : `There are ${fmtMoney(w.treasury)} denarii in the treasury.`);
  if (w.grain < 35) out.push('Bread is short, and the bakers\' street has had soldiers in it.');
  else if (w.plebUnrest > 55) out.push('The poorer quarters are angry, and have been told by several people that they are right.');
  else if (w.slaveUnrest > 55) out.push('The farms south of Capua are putting bars on the slaves\' windows.');
  return out.join(' ');
}
/** Those of his own who are there to see it. */
export const kinThere = (s: GameState): { wife?: Person; mother?: Person; children: Person[] } => ({ wife: wifeNow(s), mother: motherNow(s), children: childrenNow(s).slice(0, 3) });
function family(s: GameState, last?: number): string {
  const k = kinThere(s), again = !!k.wife && last !== undefined && stoodThere(s, k.wife, last), kids = k.children.map((c) => c.praenomen || shortName(c)), small = k.children.some((c) => s.year - c.birthYear < 9);
  const with_ = kids.length ? ` with ${list(kids)}` : '';
  if (k.wife) {
    return again ? `${shortName(k.wife)} is on the steps${with_}, in the place where she stood the last time. She lifts one hand, not very high.`
      : `${shortName(k.wife)} stands at the foot of the steps${with_}. ${small ? 'The smallest has been told not to wave, and is holding one hand down with the other.' : 'She is looking at you as if somebody had told her a thing about you which she had known for years.'}`;
  }
  if (k.mother) return `Your mother has come out in the cold for it. She pulls your toga straight, says that it was straight before, and stands back.`;
  if (kids.length) return `${list(kids)} ${kids.length > 1 ? 'have' : 'has'} a place on the steps, and somebody's cloak to sit on.`;
  return 'You look for a face of your own on the steps, out of habit. Your doorkeeper is there. He has shaved.';
}
/** The first of January of a consul who is not in Rome: he governs a province, or serves in one, and is consul there (R701b). */
function consulAway(s: GameState): string {
  const before = housesBefore(s, 'consul'), n = timesIn(s, 'consul'), year = consulship(s);
  const noble = n > 1 ? 'You have done this before, and that time you could hear the crowd.' : before ? 'Your mask will hang in the atrium beside those of your fathers.' : 'No man of your house has been consul before you. From today your house is noble, and will be when you are dead.';
  return [`You are consul, and you are not there. At Rome your colleague goes up the hill to the Capitol without you. You hear of it ${s.month === 0 ? 'by letter, before the winter is over' : 'by letter'}.`,
    'So you take the oath here, in front of your staff, with a clerk holding the words up for you to read. Everybody who can be spared has been told to stand outside and cheer. They do it well. Then it is the third hour, and there are people waiting with petitions, and none of them has come about that.',
    `${year.startsWith('your') ? `All the same the clerks are writing the year as ${year}. ` : ''}${noble}`].join('\n\n');
}
/** She was his wife already on that day, in that year. */
const stoodThere = (s: GameState, w: Person, year: number): boolean => { const wed = s.flags[`wed_${w.id}`]; return wed === undefined ? age(s, w) - (s.year - year) >= 18 : wed <= year * 12; };
/** The consul's first day. */
function consulText(s: GameState): string {
  if (!s.player.inRome) return consulAway(s);
  const n = timesIn(s, 'consul'), before = housesBefore(s, 'consul'), noble = n > 1 ? '' : before ? 'Your mask will hang in the atrium beside those of your fathers.' : 'No man of your house has been consul before you. From today your house is noble, and will be when you are dead.';
  const year = consulship(s), names = year.startsWith('your') ? `The clerks are already writing the year as ${year}.` : '';
  // R613: from Diocletian the consul gives his name to the year and games to the people, and the prefect calls the House
  const last = imperialNames(s) && s.year > 283 ? `${s.player.post?.id === 'praef_urbi' ? 'You will preside over the Senate, as you always do, since you are prefect of the City as well.' : 'The prefect of the City will preside over the Senate, as he always does.'} You are asked for games in January, and for a toga with gold on it to sit through them in. Nothing else in the world will be required of you.`
    : 'You preside over the Senate: each month you may set its agenda with "Propose a Law". Next year you will govern a great province.';
  let open: string;
  if (noOx(s)) {
    open = n > 1 ? 'You know the way by now: the chair, the shouting, the small coins thrown, the boys on their knees between the horses. The first act of a consul is to set a slave free. This one has had his speech ready since yesterday, and cannot say a word of it.'
      : 'They carry you through the streets in your ivory chair, and small coins are thrown, and the boys go down on their knees between the horses. The first act of a consul is to set a slave free. He is an old man. You turn him round by the shoulders, as the custom is, and he goes on turning after you have let go.';
  } else if (n > 1) {
    open = `Consul for the ${['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'][n] ?? `${n}th`} time. The lictors know your pace now, and the chief of them walks a little slower on the steep part, and says nothing about it. The ox is white, as it was before. You find that you remember the smell of the Capitol on that morning better than you remember what you promised there.`;
  } else if (before) {
    open = 'You were a boy when you first heard this day described, and it was described very often. Now it is you behind the twelve lictors, going up to Jupiter with the whole city on both sides of the road. The ox is white, and has chalk on the places where it was not white enough. All the way up old men tell you how your own people did it.';
  } else {
    open = 'Twelve lictors go up the hill in front of you, one behind another, with the rods on their shoulders. People have been on the steps of the Capitol since it was dark. The ox is white, with gilded horns. It stops half way to look at the view, and the whole Roman state stands still behind it and waits.';
  }
  return [open, family(s, n > 1 ? pc(s).offices.filter((o) => o.office === 'consul' && o.year < s.year).map((o) => o.year).pop() : undefined), `${names} ${inherited(s)}`.trim(), `${noble} ${last}`.trim()].join('\n\n');
}

const DAYS: Record<string, { title: string; first: (s: GameState) => string; again: (s: GameState) => string }> = {
  praetor: {
    title: 'The Praetor\'s First Morning',
    first: () => 'Your chair has been set on the platform before you come down, and two lictors stand beside it. Your edict has been painted on a white board and hung where people can read it from the ground. An old man reads it aloud, slowly, to three others. They nod at the places where you hoped that somebody would.\n\nThen the crier calls the first case. It is about a wall. Both parties have been waiting for you since last year.',
    again: () => 'There is a mark on the platform where the chair goes. A man of your own house wore some of it. The clerks unroll your edict beside his, to see what you have changed, and are relieved.\n\nTwo lictors make a road through the crowd that nobody was standing in. The crier calls the first case. It is about a wall.',
  },
  aedile: {
    title: 'The Aedile\'s First Morning',
    first: () => 'You begin in the fish market, because an aedile must. You put your thumb in the scale, and the fishmonger looks at your thumb, and at your purple border, and takes his own thumb out of the other side.\n\nBy noon you have been told of a hole in the Street of the Sandal-makers by eleven people, and asked what beasts there will be at the games by everybody else.',
    again: () => 'The last man of your house to be aedile is still spoken of in the fish market, and you have to hear all of it before anybody will show you a scale.\n\nBy noon eleven people have told you of a hole in the Street of the Sandal-makers. It is the same hole.',
  },
  tribune_plebs: {
    title: 'The Tribune Takes His Bench',
    first: () => 'It is a plain bench, not a chair, and nobody walks in front of you with rods. You have no need of them: whoever lays a hand on you is cursed, and his goods belong to Ceres. Your door must stand open day and night from now on. Your cook has asked whether that means the kitchen.\n\nThe first man is on your threshold before it is light. He has walked from Reate to say that he was beaten, and he takes off his tunic to show you.',
    again: () => 'The bench is lower than you had been told by the man of your house who sat on it. The door stands open day and night, and there are people in the atrium whom nobody has ever seen before.\n\nThe first of them has walked from Reate to say that he was beaten, and he takes off his tunic to show you.',
  },
  military_tribune: {
    title: 'Before the Legion',
    first: () => 'You have a new cuirass, and it creaks. The legion is drawn up for you to look at: ten cohorts, and every man in them has seen a young man with a new cuirass before. The first centurion says that they are glad to have you, sir. He says it without moving his face.\n\nThen the trumpet sounds, and five thousand men turn to the left. You turn to the left as well, a little late.',
    again: () => 'It is your grandfather\'s sword, or so your house has always said, and the first centurion looks at it before he looks at you. The legion is drawn up, ten cohorts, and does not cough.\n\nThe trumpet sounds, and five thousand men turn to the left. You are ready for it. You have practised in the garden.',
  },
};
const officeSet = (id: string): 'parade' | 'forum' => (id === 'military_tribune' ? 'parade' : 'forum');
const POST_WORDS: Record<string, string> = {
  military: 'The men are drawn up before the gate, with the emperor\'s image on its pole in front of them. Your letter of appointment is read out, all of it, with his titles, and the titles are longer than the letter. Then it is quiet, and you understand that it is you who are supposed to speak.\n\nYou tell them that you have seen worse. There is a sound along the ranks, which the first centurion does not quite put down.',
  egypt: 'The legions are drawn up on the sand outside Alexandria, and beyond them is the whole city, which has come to see what you look like. Your letter is read in Latin and then in Greek. In Greek it is longer, and somebody laughs.\n\nNo senator may set foot here without the emperor\'s leave. He has sent you because you are not one, and because he expects to have his corn on time.',
  fiscal: 'The magistrates of the town have come out to the gate to meet you, in the order of their importance, about which there has plainly been a quarrel. Your letter is read. They all look at the seal.\n\nThey have brought you a basket of figs. Behind them, on two mules, they have brought the accounts.',
  city: 'Your chair is in its place, and the clerks stand along the wall with last year\'s rolls in their arms. Your letter is read out: the emperor\'s name, his titles, more of his titles, and then you.\n\nNobody has touched the last man\'s ink. You sit down, and forty people wait to hear what you want.',
  guard: 'He takes a sword from the man beside him, and gives it to you with his own hand, as the custom is. Everyone in the room watches the sword. It is the only one that is allowed so near to him.\n\n"Look after me," says the emperor. The last man had that sword too.',
};
/** The prefect of the guard has his sword from the emperor's own hand, if the emperor is there to give it. */
const byHand = (s: GameState, id: string): boolean => { const pr = s.princepsId && s.princepsId !== s.playerId ? s.people[s.princepsId] : undefined; return id === 'praef_praetorio' && !!pr && caesarInRome(s, pr); };
const postWords = (s: GameState, id: string): string => POST_WORDS[byHand(s, id) ? 'guard' : POST_BY_ID[id]?.kind ?? 'city'] ?? POST_WORDS.city;
const postAsk = (s: GameState, id: string): StageAsk['set'] => (byHand(s, id) ? 'hall' : id === 'curator_viarum' || POST_BY_ID[id]?.kind === 'city' ? 'forum' : POST_BY_ID[id]?.kind === 'fiscal' ? 'gate' : 'parade');

const EV: Record<string, EventDef> = {
  office_day: {
    id: 'office_day', image: '🏛', title: (_s, c) => DAYS[String(c.office)]?.title ?? OFFICES[String(c.office)]?.name ?? 'The First Morning',
    valid: (s, c) => pc(s).currentOffice === String(c.office) && !!DAYS[String(c.office)],
    stage: (_s, c) => ({ kind: 'honour', set: officeSet(String(c.office)), title: OFFICES[String(c.office)]?.name, place: officeSet(String(c.office)) === 'parade' ? 'In camp' : 'The Forum' }),
    text: (s, c) => { const d = DAYS[String(c.office)]; return `${(Number(c.again) ? d?.again : d?.first)?.(s) ?? ''}\n\n${c.office === 'praetor' ? `${inherited(s)}\n\n` : ''}${OFFICES[String(c.office)]?.duties ?? ''}`; },
    options: [{ label: 'Begin.', hint: () => 'Nothing is asked of you today', effect: () => '' }],
  },
  post_day: {
    id: 'post_day', image: '📜', title: (s, c) => postTitle(s, POST_BY_ID[String(c.id)]).name,
    valid: (s, c) => s.player.post?.id === String(c.id),
    stage: (s, c) => ({ kind: 'honour', set: postAsk(s, String(c.id)), title: byHand(s, String(c.id)) ? 'By the emperor’s hand' : 'By letter of the emperor', place: s.player.post?.province && PROVINCES[s.player.post.province] ? provinceNameIn(s.player.post.province, s.year) : c.id === 'praef_classis' ? 'Misenum' : 'Rome' }),
    text: (s, c) => { const d = POST_BY_ID[String(c.id)]; return `${postWords(s, d.id)}\n\nYou are ${postTitle(s, d).name} (${postTitle(s, d).latin}) for ${d.years} years, at ${d.salary.toLocaleString()} denarii a month.`; },
    options: [{ label: 'Take up your post.', hint: () => 'Nothing is asked of you today', effect: () => '' }],
  },
};
Object.assign(EVENTS, EV);

/** The scenes that were here before, given their picture and more to say. */
Object.assign(EVENTS.consul_year, {
  title: (s: GameState) => { const n = timesIn(s, 'consul'); return n > 1 ? `Consul for the ${['', '', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'][n] ?? `${n}th`} Time` : 'Consul of Rome'; },
  text: consulText,
  stage: (s: GameState): StageAsk => (!s.player.inRome ? { kind: 'honour', set: 'toga', title: 'The first day' } : { kind: 'honour', set: 'capitol', rite: noOx(s) ? 'christian' : 'noble', title: 'The first day', place: noOx(s) ? 'Rome' : 'The Capitol' }),
} satisfies Partial<EventDef>);
EVENTS.consul_year.options[0].labelFn = (s) => (!s.player.inRome ? 'Take the oath where you are.' : noOx(s) ? 'Take your seat in the Senate.' : 'Take the auspices on the Capitol.');
{
  // no ox and no sky to watch: the first day ends in the House, not on the hill (data/sentences.ts has the other)
  const first = EVENTS.consul_year.options[0].effect;
  EVENTS.consul_year.options[0].effect = (s, c) => fx.join(!s.player.inRome ? 'Your own clerks are the first to call you consul, and they do it rather too often' : noOx(s) ? 'The fathers stand up when you come in, and go on standing until you remember that it is you they are waiting for' : '', first(s, c));
}
EVENTS.consul_year.options[0].hint = () => 'Popularity +5, stress +5; the standing of your house +10';
const enrolled = EVENTS.senate_enrolled.text;
/** He has the key of the treasury: the urban quaestor, in the years when quaestors kept it. Augustus gave it to prefects in
 *  28 BC and to praetors in 23, Claudius to quaestors again in AD 44, and Nero to prefects for good in 56 (Tacitus, Annals 13.29). */
export const keepsTreasury = (s: GameState): boolean => s.player.inRome && (s.sflags.quaestorPost ?? 'urbanus') === 'urbanus' && (s.year < -28 || (s.year >= 44 && s.year < 56));
/** The first day of the others. */
const QUAESTOR_WORK: Record<string, string> = {
  urbanus: 'The treasury is in other hands than a quaestor\'s now, and what they give you is the decrees of the Senate: to be copied fair, compared, and carried up the hill. The chief clerk has seen eleven quaestors come and go. He shows you where to sign.',
  ostiensis: 'Your lot is Ostia, and the corn. A clerk of the harbour has come up the river to show you the lists. There are forty ships on them, and he can tell you which nine will be late.',
  militaris: 'Your lot is a consul\'s army, and its pay. The chests are counted out to you by a man who has done it for eleven quaestors, and you sign for each of them.',
  provincialis: 'Your lot is a province, and a governor\'s accounts. The clerk who goes with them has seen eleven quaestors come and go. He shows you where to sign, and then he shows you where to sign again.',
};
const CAESARS_QUAESTOR = 'You are to read out the emperor\'s letters to the Senate. One comes on your third morning. It is about aqueducts. You practised it at home before supper, with your household sitting in a row, and now you find that there is a word in the second line which was not there when you practised.';
Object.assign(EVENTS.senate_enrolled, {
  stage: (s: GameState): StageAsk => (keepsTreasury(s) ? { kind: 'honour', set: 'treasury', title: 'Quaestor', place: 'The Temple of Saturn' } : { kind: 'honour', set: 'curia', title: 'Quaestor', place: s.player.inRome ? 'The Senate House' : 'On your post' }),
  text: (s: GameState, c: Ctx) => !keepsTreasury(s) ? `${(s.year >= -27 && s.sflags.quaestorPost === 'militaris' ? CAESARS_QUAESTOR : undefined) ?? QUAESTOR_WORK[s.sflags.quaestorPost ?? ''] ?? QUAESTOR_WORK.urbanus}\n\n${enrolled(s, c)}` : `${housesBefore(s, 'quaestor')
    ? 'The key of the treasury has a mark on it, where a man of your house once used it to open an oyster. The chief clerk has told the story to nine quaestors since. He tells it to you now, and gives you the key.'
    : 'They give you the key of the treasury at the temple of Saturn, and it is as long as your hand. The chief clerk has seen eleven quaestors come and go. He shows you where to sign, and then he shows you where to sign again.'} ${s.world.treasury < 0 ? `The state owes ${fmtMoney(-s.world.treasury)} denarii.` : `Behind the door are ${fmtMoney(s.world.treasury)} denarii, and all of it is somebody else's.`}\n\n${enrolled(s, c)}`,
} satisfies Partial<EventDef>);
EVENTS.senate_enrolled.options[0].hint = () => 'Dignitas +5';
/** The day an office or a commission begins, put first in the queue once. Only the window asks (ui/stage.tsx onStage). */
export function openMoments(s: GameState): void {
  if (s.gameOver || !s.stats.monthsPlayed || pc(s).exiled) return;
  const now = absMonth(s), office = pc(s).currentOffice ?? '';
  const seat = magistratesTurn(s) && DAYS[office] && !listed(s, office, s.year) && pc(s).offices.some((o) => o.office === office && o.year === s.year) && (office === 'praetor' || pc(s).offices.length === 1);
  if (seat && s.flags.told_dayOffice !== now) { s.flags.told_dayOffice = now; s.pending.unshift({ eventId: 'office_day', ctx: { office, again: housesBefore(s, office) ? 1 : 0 } }); }
  const post = s.player.post, def = post && POST_BY_ID[post.id];
  if (post && def && def.track !== 'humble' && imperialNames(s) && post.since === now && s.flags.told_dayPost !== now) { s.flags.told_dayPost = now; s.pending.unshift({ eventId: 'post_day', ctx: { id: post.id } }); }
}
