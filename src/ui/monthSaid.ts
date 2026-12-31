// What someone near him says about the month's news, on the card that turns the month (ui/monthTurn.tsx), and the one thing to
// look forward to. Chosen by the news and the month, never by chance, so a month looked at twice says the same.
import type { GameState, Person } from '../engine/types';
import { age, player, shortName } from '../engine/util';
import { patron } from '../engine/tiroPatronus';
import { upcoming, whenText } from '../engine/calendar';
import { festivalOf } from '../engine/religionState';

type Who = 'wife' | 'mother' | 'patron' | 'friend' | 'steward';
/** what the news is about, and what each would say of it: the first of the list who is there says it */
const ABOUT: { of: RegExp; says: Partial<Record<Who, string[]>> }[] = [
  { of: /^Defeat\. You placed/, says: {
    wife: ['They will be sorry by the spring. Eat something.', 'Your toga can be washed. Next year it will be whiter.'],
    mother: ['Your father lost one too. He told nobody but me.'],
    patron: ['Count who did not come to you this morning. It is worth more than the office.'],
    friend: ['I could name you nine men who swore to you and voted for him. I have them written down.'],
    steward: ['The bakers have sent back the loaves we ordered for the crowd, master. They want to be paid all the same.'] } },
  { of: /are elected|You were elected/i, says: {
    wife: ['The door has been knocked on since dawn. I have run out of wine and of cousins.'],
    mother: ['Stand up straight when they come in. They are looking at you now.'],
    patron: ['Remember the ones who came before they knew. There are not many.'],
    friend: ['I always said it. I said it louder today.'],
    steward: ['There are forty at the door who never knew the street before, master.'] } },
  { of: /^A (?:son|daughter) is born/, says: {
    wife: ['Look at the hands. Those are your hands.'], mother: ['You cried louder. The whole street sent to ask.'],
    friend: ['I have hung a wreath on your door. The dog has eaten part of it.'], steward: ['The nurse says it feeds like a soldier, master.'] } },
  { of: /^Wedding: /, says: {
    mother: ['She stepped over the threshold without looking down. I did look.'], wife: ['His people ate well. Nobody quarrelled until the nuts.'],
    patron: ['Two houses at one table. Keep them both hungry for the next one.'], friend: ['I threw the nuts. I hit your uncle.'] } },
  { of: /has died|dies of|is dead/, says: {
    wife: ['Come and sit in here. There is a fire.'], mother: ['I counted this morning whom I can still talk to about the old days.'],
    friend: ['We will drink to it tonight and say nothing.'], steward: ['The cypress is at the door, master. I had it put up myself.'] } },
  { of: /divorces/, says: { mother: ['I never said anything. I want that remembered.'], friend: ['Come to dinner. There will be nobody there whom she knows.'] } },
  { of: /You promised .* time has gone by/, says: { mother: ['You do not have to promise things, you know. People manage without.'], friend: ['She told my sister. So now you know who knows.'] } },
  { of: /cannot pay .* teachers/, says: { wife: ['He is reading the labels on the oil jars. He reads them very well.'], mother: ['Your father sold a field for yours.'] } },
  { of: /\b(?:begins|finishes) (?:Letters|Grammar|Rhetoric)/, says: {
    wife: ['There is ink on the wall, the dog and the dinner.'], mother: ['You hid in the cistern on your first morning. They had to send a slave down.'],
    friend: ['Does he get beaten as we did? Good.'], steward: ['The master asks for his fee and a new stool, sir. He does not say what became of the old one.'] } },
  { of: /^WAR: |\bbegins in\b|\brise in\b/, says: {
    wife: ['How long do they say? They always say a year.'], mother: ['Every war I remember was going to be over by the vintage.'],
    patron: ['Watch who asks for the command, and who asks for the corn contract. The second lot are never beaten.'],
    friend: ['The recruiting officers are in the Suburra already. The taverns are full of men with a limp.'],
    steward: ['Leather is up, master, and bronze. I bought on the first rumour, if I did right.'] } },
  { of: /ends in Roman victory|^VICTORY: the war|^Victory (?:over|in the war against)/, says: {
    wife: ['They are putting garlands on everything in our street. They have done the donkey.'],
    mother: ['Now they will all come home and want land.'], patron: ['A won war is a purse with a consul on the outside. See who opens it.'],
    friend: ['The slave dealers left before the news came. I should like to know who tells them.'], steward: ['Slaves will be cheap till the summer, master.'] } },
  { of: /cut to pieces|^Defeat against|ends in defeat|destroyed|is lost\b/, says: {
    wife: ['The women are at the gate again, asking every cart.'], mother: ['Shut the front door. We shall hear soon enough.'],
    patron: ['The Senate will thank the consul for not despairing. It is what we do instead.'], friend: ['Nobody is talking in the Forum. I never knew it so quiet.'] } },
  { of: /^REJECTED: /, says: {
    patron: ['It will come back under another name. They do.'], friend: ['I counted them twice. Eleven of them were asleep and voted anyway.'],
    wife: ['Then it will be talked about at every dinner till the summer.'] } },
  { of: /complaints against your government/, says: { patron: ['Find out who is paying for their lodging.'], wife: ['There are four of them in the street, looking at our door. They have brought a stool.'], friend: ['They have asked three men to speak for them. The third is thinking about it.'] } },
  { of: /falling into disrepair|Disaster strikes|Your holdings exceed/, says: {
    steward: ['I did mention the roof, master. In the spring, and in the autumn before it.', 'I have only the two eyes, master, and they are both on the other farm.'] } },
  { of: /Gifts arrive|sends the year's accounts|Your company's year \(\+/, says: {
    steward: ['I weighed it twice, master. It is right both times.'], wife: ['Before you spend it: the kitchen.'] } },
  { of: /is elected/, says: { wife: ['He came in and did not know what to do with his hands. Then he laughed.'], mother: ['He looks like your father when he is pleased. Do not tell him.'] } },
];

const flat = (t: string): string => t.replace(/^WAR: |^VICTORY[:!] /, '').replace(/^REJECTED: /, 'The Senate throws it out: ');
/** a line of the day-book as the card tells it: without the crier's capitals, which are for the list */
export const toldLine = (t: string): string => { const x = flat(t); return x[0].toUpperCase() + x.slice(1); };

const there = (s: GameState): Partial<Record<Who, Person | true>> => {
  const pc = player(s), wife = pc.spouseId ? s.people[pc.spouseId] : undefined, mother = pc.motherId ? s.people[pc.motherId] : undefined;
  const friend = s.player.friends?.map((id) => s.people[id]).find((p) => p?.alive && !p.exiled && p.opinion > 0);
  const p = patron(s);
  return { wife: wife?.alive && wife.gender === 'f' && wife.opinion > -10 && age(s, wife) >= 16 ? wife : undefined, mother: mother?.alive && mother.opinion > -10 ? mother : undefined, patron: p?.alive ? p : undefined, friend, steward: age(s, pc) >= 17 && !pc.exiled && s.player.properties.length > 0 ? true : undefined };
};

export interface Said { who?: Person; name: string; words: string }
/** One of his own, on the weightiest piece of the month's news that any of them has a word for. */
export function monthSaid(s: GameState, news: string[]): Said | undefined {
  const near = there(s), pc = player(s), away = !s.player.inRome || !!pc.exiled || !!s.player.command || !!s.player.staffPost || !!s.player.aide;
  const order: Who[] = ['wife', 'friend', 'mother', 'patron', 'steward'];
  for (const t of news) {
    const about = ABOUT.find((a) => a.of.test(t)); if (!about) continue;
    // the dead do not speak of themselves, nor does she of what was done to her
    const can = order.filter((w) => { const p = near[w]; return about.says[w] && p && (p === true || !t.includes(p.nomen + ' ') || !t.includes(shortName(p))); });
    if (!can.length) continue;
    // the day-book knows how often such news has come: each time the next voice or the next line, and after the last nobody says it again
    const lines = can.flatMap((w) => about.says[w]!.map((words) => ({ w, words }))), before = s.log.filter((l) => !news.includes(l.text) && about.of.test(l.text)).length;
    if (before >= lines.length) continue;
    const { w, words } = lines[before], p = near[w];
    const tie = w === 'wife' ? 'your wife' : w === 'mother' ? 'your mother' : w === 'patron' ? 'your patron' : 'your friend';
    if (p === true) return { name: away ? 'Your steward writes' : 'Your steward', words };
    return { who: p, name: `${shortName(p!)}, ${tie}${away ? ', in a letter' : ''}`, words };
  }
  return undefined;
}

/** The one thing to look forward to: his own days before the city's, and a feast before the market. */
export function monthAhead(s: GameState): string | undefined {
  const all = upcoming(s).filter((c) => !c.when && (c.months > 0 || /elections|trial/.test(c.text))), own = all.find((c) => /elections|trial/.test(c.text));
  let next: { text: string; months: number } | undefined = own;
  for (let d = 0; !next && d < 12; d++) { const f = festivalOf(s.year, (s.month + d) % 12); if (f) next = { text: f, months: d }; }
  next ??= all[0]; if (!next) return undefined;
  const n = next.months > 2 ? `in ${['three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'][next.months - 3] ?? next.months} months` : next.months === 2 ? 'in two months' : whenText(next.months);
  return `${next.text[0].toUpperCase()}${next.text.slice(1)}, ${n}.`;
}
