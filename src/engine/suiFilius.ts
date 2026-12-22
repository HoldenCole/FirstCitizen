// A grown son (review, change 4): the rooms he wants, the man he does at dinners when you are not there, and then one of
// two turns. If he is fond enough of you, he comes to you with the purse he was offered. If he is not, the cook tells you
// what he has been asking the doctor, and a father has to find out whether his son means to kill him: what he finds, how
// far he trusts it, and what he does at the table are all his own (Seneca tells how Augustus was called to such a house,
// On Mercy 1.15). The rumour of the plot (iudiciumDomesticum.ts idom_son_rumour) opens the same door.
//
// Whether he is guilty is fixed when the thread begins to turn, from what he thinks of you and what you have done; no dice
// are thrown for it, so nothing you look at changes it.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { ARC_DEFS, arcOf, begin, chose, finish, needs, onward, scenes, whose, type Ctx } from './sui';
import { inPower, isPaterfamilias } from './iudiciumDomesticum';
import { addRelation, age, player, shortName, yearLabel } from './util';
import { clamp } from './rng';
import { headOf, rivals } from './rivalState';
import { childrenNow, innerOf, keepInMind, steady } from './intima';
import * as fx from './effects';

const K = 'filius';
const S = (s: GameState): Person | undefined => whose(s, K);
const son = (s: GameState): string => S(s)?.praenomen ?? 'Your son';
const mind = (s: GameState, text: string, v: number): string => { const p = S(s); if (!p) return ''; keepInMind(s, p, text, v); return `his opinion ${v < 0 ? '−' : '+'}${Math.abs(v)}`; };
const pct = (x: number) => `${Math.round(x * 100)}%`;
const foe = (s: GameState) => rivals(s).map((r) => s.families[r.famId]).filter((f) => f && !f.isPlayer).sort((a, b) => a.relation - b.relation)[0];
const foeName = (s: GameState): string => { const f = foe(s), h = f && headOf(s, f); return h ? shortName(h) : 'a man who wishes you no good'; };

const NOTE = 8000, ROOMS = 1500;
/** What is true of the packet: he means it; he owes money, and thought of it, and could not; or he never dreamed of it. */
export type Truth = 'means' | 'owes' | 'false';
/** How likely it looks that he means it, on what a father knows of him. */
export const guiltOf = (s: GameState): number => { const p = S(s); return clamp(0.3 - (p?.opinion ?? 0) / 160 + (chose(s, K, 'cut') ? 0.05 : 0) + (p?.traits.includes('honest') ? -0.1 : 0) + (p?.traits.includes('deceitful') ? 0.1 : 0), 0.08, 0.75); };
const TRUTHS: Truth[] = ['means', 'owes', 'false'];
const truth = (s: GameState): Truth => TRUTHS.find((t) => chose(s, K, `t_${t}`)) ?? 'owes';
/** Fixed once, as the cook opens his mouth. */
function settleTruth(s: GameState): void {
  const a = arcOf(s, K)!;
  if (TRUTHS.some((t) => a.did.includes(`t_${t}`))) return;
  const x = steady(s.seed, a.w, 'packet'), g = guiltOf(s);
  a.did.push(x < g ? 't_means' : x < g + (1 - g) * 0.6 ? 't_owes' : 't_false');
}
const knows = (s: GameState) => chose(s, K, 'knows_debt', 'knows_jar');
const NAMED: Record<Truth, string> = { means: 'he means it', owes: 'he is in debt, and has thought of it, and no more', false: 'somebody wants you to think it of him' };

ARC_DEFS.push({
  key: K, place: 'rome',
  start: (s) => { const p = childrenNow(s).filter((x) => x.gender === 'm' && !x.spouseId && age(s, x) >= 18 && age(s, x) <= 28 && inPower(s, x) && !x.studying && !x.senator).sort((a, b) => a.birthYear - b.birthYear)[0]; return p && isPaterfamilias(s) ? { w: p.id, ev: 'filius_rooms' } : undefined; },
  holds: (s, a) => { const p = s.people[a.w]; return !!p?.alive && !p.exiled && player(s).childrenIds.includes(p.id); },
});
/** After the dinners: what he has become to you decides which way it turns. */
const turnOf = (s: GameState): string => { const p = S(s); return p && inPower(s, p) && p.opinion < (chose(s, K, 'cut', 'kept') ? 20 : 5) ? 'filius_clue' : 'filius_offer'; };
/** The next scene of the same night: straight after this one, not in half a year. */
function now(s: GameState, what: string, next: string): void { onward(s, K, what, next, 0); s.pending.push({ eventId: next, ctx: { pid: arcOf(s, K)!.w } }); }

/** From the rumour in the Forum (iudiciumDomesticum.ts): say nothing, and find out first. */
function findOutFirst(s: GameState, pid: string): string {
  const a = arcOf(s, K);
  if (!a || a.w !== pid) begin(s, K, pid, 'filius_proof');
  settleTruth(s);
  now(s, 'rumour', 'filius_proof');
  return fx.join('You tell the men who bring it to you that you had heard it already, and that it is dull. Then you go home, and ask for the keys to his rooms', fx.stress(s, 2));
}

const SAFE = 'If you are wrong about him he will not forget it';

Object.assign(EVENTS, scenes(K, {
  filius_rooms: {
    image: '🔑', title: (s) => `${son(s)} Wants Rooms of His Own`,
    text: (s) => `${son(s)} has made a list. That is how you know that it is serious. He is ${S(s) ? age(s, S(s)!) : 'grown'}, and there are two rooms to let over a bookseller's, on the far side of the Forum, and four of his friends already live in that street. He would be home for dinner on the days that you had guests. He would pay for them himself, only that, as you know, the law gives a son in his father's power nothing whatever that is his.\n\n"I can hear you cough from my bed," he says, "and you can hear me come in." It is true. You have lain awake and counted the steps.`,
    options: [
      { label: 'Give him the rooms, and money to live in them.', ...needs(ROOMS), hint: () => `−${ROOMS.toLocaleString('en-US')} denarii; his opinion +10; you will not be the first to hear what goes on there`, effect: (s) => { onward(s, K, 'rooms', 'filius_mimic', 16); return fx.join('He takes the old couch, the good lamp, and a slave who was no use to you. The house is very quiet', fx.money(s, -ROOMS), mind(s, 'let him have rooms of his own', 10)); } },
      { label: 'Yes, if he keeps his own accounts, and shows them to you.', ...needs(ROOMS / 2), hint: () => `−${ROOMS / 2} denarii; his opinion +3`, effect: (s) => { onward(s, K, 'books', 'filius_mimic', 16); return fx.join('The first month\'s has an entry that reads "Sundries: 212"', fx.money(s, -ROOMS / 2), mind(s, 'let him have his rooms, and asked for the accounts', 3)); } },
      { label: 'Not until he is married.', hint: () => 'Costs nothing; his opinion −9', effect: (s) => { onward(s, K, 'kept', 'filius_mimic', 16); return fx.join('He folds up the list. For a week he comes in by the window, and then he stops troubling to be quiet', mind(s, 'kept him at home like a boy', -9)); } },
    ],
  },
  filius_mimic: {
    image: '🎭', title: () => 'He Does You at Dinners',
    text: (s) => `It is a friend who tells you, because it is always a friend. ${son(s)} is asked everywhere this winter, and the reason is that after the second cup he does you. He does the cough. He does the way you stop before you name a sum of money, as if you had heard a noise. He does you losing a sandal and refusing to notice. There is one about you and the steward and a missing duck that makes grown men weep.\n\n"It is really very like," says your friend. "I thought that you ought to know. He is quite fond about it. On the whole."`,
    options: [
      { label: 'Ask him to do it for you.', hint: () => 'His opinion +12, stress −3; dignitas −1: this will be told as well', effect: (s) => { const r = mind(s, 'asked to see him do you, and laughed', 12); onward(s, K, 'laughed', turnOf(s), 18); return fx.join('He goes white, and then he does it, badly at first. You had not known about the sandal. When he has done, you do him, coming in late with your shoes in your hand', r, fx.stress(s, -3), fx.dignitas(s, -1)); } },
      { label: 'Say nothing to him, and halve what you give him.', hint: () => '+400 denarii over the year; his opinion −12; he will work out why', effect: (s) => { onward(s, K, 'cut', '', 0); const r = mind(s, 'cut his money and would not say why', -12); arcOf(s, K)!.st = turnOf(s); arcOf(s, K)!.at = s.stats.monthsPlayed + 14; return fx.join('He is asked everywhere the next winter as well, and now there is one about you and an abacus', r, fx.money(s, 400)); } },
      { label: 'Have it out with him, that night, at the top of your voice.', hint: () => 'Stress −4; his opinion −7', effect: (s) => { const r = mind(s, 'shouted at him for making fun of you', -7); onward(s, K, 'shouted', turnOf(s), 18); return fx.join('You stop before you name the sum that he costs you. You both hear it', r, fx.stress(s, -4)); } },
    ],
  },

  // ——— the good turn ———
  filius_offer: {
    image: '👛', title: () => 'A Purse on the Table',
    text: (s) => `${son(s)} comes in without knocking and puts a purse on your table, and stands back from it as if it might go off by itself. It holds five thousand denarii. It is from ${foeName(s)}, or from a man who dines with him, and all that is wanted for it is your letters of the last two years, for one night, to be copied.\n\n"He said that everyone knew how things stood between us," says ${son(s)}. "${chose(s, K, 'laughed') ? 'I suppose he had seen me do the duck.' : chose(s, K, 'shouted') ? 'I suppose somebody had heard the shouting.' : 'I do not know what he had heard.'} I told him that I would think about it. I have had it for three days."`,
    options: [
      { label: 'Ask him what he thinks should be done with it.', hint: () => 'His opinion +12; dignitas +3', effect: (s) => { onward(s, K, 'trusted', 'filius_rostra', 30); return fx.join('He thinks. The next morning, at the hour when the Forum is fullest, he gives it back to the man, coin by coin, and counts aloud', mind(s, 'asked him what he would do, and let him do it', 12), fx.dignitas(s, 3)); } },
      { label: 'Give him some letters to be copied. You will write them tonight.', hint: (s) => `His opinion +5. Intrigue check ${pct(fx.checkChance(s, 'intrigue', 8))}: influence +8, that house loses by what it believes; otherwise it is seen through (dignitas −4)`, effect: (s) => { onward(s, K, 'forged', 'filius_rostra', 30); const ok = fx.roll(s, fx.checkChance(s, 'intrigue', 8)); return fx.join(ok ? 'You have not enjoyed an evening so much for years. He does your style better than you do. They act on it for a month before they find that there is no such person as Bassus of Ariminum' : 'They read it aloud at dinner, and somebody asks who Bassus of Ariminum may be', mind(s, 'sat up with him forging your own letters', 5), ok ? fx.influence(s, 8) : fx.dignitas(s, -4)); } },
      { label: 'Ask him why it took him three days.', hint: () => 'His opinion −12; stress +2', effect: (s) => { onward(s, K, 'threedays', 'filius_rostra', 30); return fx.join('"Because it was five thousand denarii," he says. It is an honest answer. You think of what to say to it some hours after he has gone', mind(s, 'asked him why it had taken him three days', -12), fx.stress(s, 2)); } },
    ],
  },
  filius_rostra: {
    image: '🗣', title: () => 'He Does You Once More',
    text: (s) => `${son(s)} is to speak for a client of the house, his first case that matters, and you have gone and stood behind a pillar, like a man waiting for somebody else. He is good. He is quick, and he is clear, and the jurors like him. Then he comes to the sum of money that the thing turns on, and he stops before he names it, as if he had heard a noise.\n\nIt is not a joke. Nobody laughs. The whole court leans forward to hear what the number is, and it comes to you that this is what it was always for, and that he had to go to a good many dinners to find it out.${chose(s, K, 'threedays') ? ' He has not told you that he was speaking today. You had it from the barber.' : ''}`,
    options: [
      { label: 'Come out from behind the pillar.', hint: () => 'His opinion +12; stress −5; dignitas +2', effect: (s) => { finish(s, K, 'seen'); return fx.join('He sees you, and coughs. It is your cough. This time he had not meant to do it', mind(s, 'came to hear him, and let him see you', 12), fx.stress(s, -5), fx.dignitas(s, 2)); } },
      { label: 'Go home before the end, and say at dinner that you hear it went well.', hint: () => 'His opinion −2; stress +2; you will keep it to yourself', effect: (s) => { finish(s, K, 'pillar'); return fx.join('"Who told you?" he asks. You say that people talk. He looks pleased, and then he looks at your sandals, which have the dust of the court on them', mind(s, 'would not say that you had come to hear him', -2), fx.stress(s, 2)); } },
      { label: 'Tell him that evening where the argument was weak.', hint: () => 'His opinion −6; his oratory +1', effect: (s) => { finish(s, K, 'marked'); const p = S(s); if (p) p.stats.oratory = Math.min(20, p.stats.oratory + 1); return fx.join('He listens to all of it. You are quite right. The next time, he sends to ask what day you will be out of the city', mind(s, 'told him where his first speech was weak', -6), 'his oratory +1'); } },
    ],
  },

  // ——— the other turn: played, step by step ———
  filius_clue: {
    image: '🏺', title: () => 'What He Asked the Doctor',
    text: (s) => `The cook has asked to speak to you, and has shut the door behind him, which he has never done. He does not want to say it. ${son(s)} was talking to the doctor on the stairs. He asked him how many drops you take, to sleep. He asked if you take them in wine. And then he laughed, and asked how many it would be for a horse.\n\n"It may be nothing," says the cook. "The young master likes to know things. Only, he has started coming home for dinner." It is so. He has been home four nights in the week, and very pleasant, and has poured your wine for you.`,
    options: [
      { label: 'Go through his rooms while he is out.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 7))}: you find whatever there is; otherwise you find it, and he finds that you have been there (his opinion −10)`, effect: (s) => { settleTruth(s); const ok = fx.roll(s, fx.checkChance(s, 'intrigue', 7)); now(s, ok ? 'searched' : 'caught', 'filius_proof'); return fx.join(ok ? 'You put everything back where it was, down to the dust' : 'You are putting back the last box when you hear him on the stairs. He looks at the box, and at you, and says that dinner is ready', ok ? '' : mind(s, 'went through his things', -10)); } },
      { label: 'Have him followed for a week, and pour your own wine.', ...needs(300), hint: () => '−300 denarii; stress +4; you will know where he goes, and he will not', effect: (s) => { settleTruth(s); now(s, 'followed', 'filius_proof'); return fx.join('You say that the doctor has forbidden you wine. He says that he is sorry to hear it, and drinks yours', fx.money(s, -300), fx.stress(s, 4)); } },
      { label: 'Ask him, at once, what he wanted to know it for.', hint: (s) => `You will have only his face to go by. As you know him, ${pct(guiltOf(s))} that he means you harm`, effect: (s) => { settleTruth(s); now(s, 'asked', 'filius_table'); const t = truth(s); return t === 'false' ? '"Because you were snoring like a horse," he says. He seems to be waiting for you to laugh. You sit down to eat' : '"To know," he says, a little too soon, and then he asks you to sit down, because the fish is getting cold'; } },
      { label: 'Send the cook back to his kitchen, and think no more of it.', hint: (s) => `Stress +3; as you know him, ${pct(guiltOf(s))} that he means it, and then it is in the wine (health −35)`, effect: (s) => { settleTruth(s); const t = truth(s); if (t === 'means') { now(s, 'drank', 'filius_table'); return fx.join('You are ill for nine days. The doctor calls it the mussels. Nobody else had eaten fewer mussels than you. On the tenth night you come down to dinner, and your son pours the wine', fx.health(s, -35), fx.stress(s, 3)); } finish(s, K, 'letlie'); return fx.join('Nothing happens. He goes on coming home to dinner, and in a month or two he stops. You never find out what he wanted, and you go on wondering about it at odd times for years', fx.stress(s, 3)); } },
    ],
  },
  filius_proof: {
    image: '📜', title: () => 'The Packet and the Note',
    text: (s) => `${chose(s, K, 'followed') ? 'He was followed to two doors.' : chose(s, K, 'rumour') ? 'You go through his rooms with your own hands, like a bailiff.' : 'There were two things in the box where he used to keep his knucklebones.'} The one is a druggist's, near the Porta Capena, and what came from it is a twist of papyrus with a grey powder in it, and no name. The other is a moneylender's. There is a note for ${NOTE.toLocaleString('en-US')} denarii in your son's hand, and the day on which it is to be paid is not a day. It says: "when my father is dead".\n\nSuch notes are not rare. Half the young men of his street have signed one. It is only that the other half of them have not been asking about drops.`,
    options: [
      { label: 'Go to the druggist, and ask him what it is.', ...needs(200), hint: () => '−200 denarii; you will know what was sold, and for what', effect: (s) => { now(s, 'knows_jar', 'filius_table'); const t = truth(s); return fx.join(t === 'means' ? 'He needs some time to remember, and two hundred denarii. It was not for rats, he says. The young man asked twice whether it had a taste' : t === 'owes' ? 'It is chalk. "I sell them chalk," says the druggist. "They come in here with that face, and I sell them chalk. Yours came back the next day and asked me if it could be undone. I told him that it could"' : 'He has never seen your son. A man came with a slave\'s haircut and good shoes, and paid double to have it wrapped without a name, and to have it said, if anyone should ask, that it was for your house', fx.money(s, -200)); } },
      { label: 'Go to the moneylender, and buy the note.', ...needs(NOTE), hint: () => `−${NOTE.toLocaleString('en-US')} denarii; you will hold it yourself, and know what the money was for`, effect: (s) => { now(s, 'knows_debt', 'filius_table'); arcOf(s, K)!.did.push('note'); const t = truth(s); return fx.join(t === 'means' ? '"He asked me if I could wait until the Kalends," says the moneylender, counting. "I said, how can you know that? He said that he had a feeling"' : t === 'owes' ? 'It was dice, and then it was dice to win back the dice. "He cried," says the moneylender. "They do not usually cry. I put another two in the hundred on it, for safety"' : 'The hand is very like your son\'s, but he has never in his life spelled "father" that way. "I was told that he would not be shown it," says the moneylender, and then wishes that he had not said so', fx.money(s, -NOTE)); } },
      { label: 'You have seen enough. Go down to dinner.', hint: (s) => `Stress +5; you know no more than you did: ${pct(guiltOf(s))} that he means it`, effect: (s) => { now(s, 'seen', 'filius_table'); return fx.join('You put the packet in one fold of your cloak and the note in another', fx.stress(s, 5)); } },
    ],
  },
  filius_table: {
    image: '🍷', title: () => 'Two Cups',
    text: (s) => `There are only the two of you at dinner. ${son(s)} has sent the boy out and is pouring the wine himself. He pours yours first. He has your father's hands. You taught him to pour, when he had to use both of them, and he used to put out his tongue.\n\n"You are looking at me," he says.\n\n${knows(s) ? `You know what you know: ${NAMED[truth(s)]}.` : 'You do not know. That is the worst of it. You have a son of whom you do not know.'} Your cup is in front of you. ${chose(s, K, 'drank') ? 'You have drunk from it once already, and it took you nine days.' : 'It is the red one with the chipped foot, which you have had since before he was born.'}`,
    options: [
      { label: 'Pick up the cup, look at him, and drink.', hint: (s) => knows(s) ? (truth(s) === 'means' ? 'You know what is in it. 60% he strikes it out of your hand (his opinion +25); otherwise health −40' : 'You know that there is nothing in it. His opinion +15; stress −4') : `${pct(1 - guiltOf(s))} there is nothing in it (his opinion +15); otherwise 60% he strikes it out of your hand, and if he does not, health −40`,
        effect: (s) => {
          const t = truth(s);
          if (t !== 'means') { onward(s, K, 'drankwith', 'filius_after', 26); return fx.join(t === 'owes' ? 'You drink the whole of it. He watches you do it, and at the bottom of the cup he puts his face in his hands, and tells you about the money, and the packet, and the river that he threw it in, or meant to' : 'You drink the whole of it, and hold out the cup for more. "They told me that you suspected me of something," he says. "I did not know how to ask you what it was"', mind(s, 'drank the cup that he poured, and looked at him', 15), fx.stress(s, -4)); }
          if (fx.roll(s, 0.6)) { onward(s, K, 'struck', 'filius_after', 26); return fx.join('It is at your lips when he hits it out of your hand. It goes across the floor and does not break. Neither of you says anything, for as long as it takes the boy to come in, and look, and go out again', mind(s, 'drank from the cup, knowing what was in it', 25), fx.stress(s, 4)); }
          onward(s, K, 'let', 'filius_after', 26);
          return fx.join('He lets you. He sits with you afterwards, too, and it is he who sends for the doctor, and the doctor who saves you. You will never know which of those two sons was the true one', fx.health(s, -40), fx.stress(s, 6));
        } },
      { label: 'Put the packet and the note beside his plate, and go on eating.', hint: () => `Stress +3; he must speak first. If he is guilty or in debt he will tell you all of it (his opinion +5); if he is neither, ${SAFE.charAt(0).toLowerCase()}${SAFE.slice(1)} (−15)`, blocked: (s) => (chose(s, K, 'asked', 'drank') && !knows(s) ? 'You have nothing to put there' : null),
        effect: (s) => {
          const t = truth(s), guilty = t !== 'false';
          onward(s, K, guilty ? 'confessed' : 'wronged', 'filius_after', 26);
          return fx.join(t === 'means' ? 'You have finished the fish before he speaks. "I had thought that you would be old," he says, "by now." Then he takes the red cup, and empties it into the lamp, and it spits' : t === 'owes' ? 'It comes out in no order at all, the dice, the friends, the druggist, the feeling when he had it in his hand. You had forgotten that he hiccups when he cries' : `He reads the note through, and then he reads it again. "That is not how I spell it," he says. ${foe(s) ? `By the next evening he has found out whose steward paid the druggist. It is ${foeName(s)}'s.` : 'By the next evening he has found the man who paid the druggist, and the man will not say who paid him.'} He puts the receipt beside your plate, and does not sit down`, guilty ? mind(s, 'laid the packet beside his plate, and let him speak', 5) : mind(s, 'believed that he would poison you', -15), fx.stress(s, 3), !guilty && foe(s) ? (addRelation(s, foe(s)!.id, -15), 'that house −15') : '');
        } },
      { label: 'Tell him that his debts are paid, and that nothing else will be said.', labelFn: (s) => (chose(s, K, 'note') ? 'Burn the note in the lamp in front of him, and say nothing else.' : 'Tell him that his debts are paid, and that nothing else will be said.'), hint: (s) => `${chose(s, K, 'note') ? 'You have paid it already' : `−${NOTE.toLocaleString('en-US')} denarii`}; his opinion +22. If he meant it, 20% he will mean it again, and you will have to know when`, blocked: (s) => (!chose(s, K, 'note') && s.player.money < NOTE ? `You need ${NOTE.toLocaleString('en-US')} denarii` : null),
        effect: (s) => {
          const again = truth(s) === 'means' && fx.roll(s, 0.2);
          onward(s, K, again ? 'again' : 'pardoned', 'filius_after', again ? 14 : 26);
          return fx.join('He looks at you for some time. "How long have you known?" he asks. You ask him to pass the bread', chose(s, K, 'note') ? '' : fx.money(s, -NOTE), mind(s, 'paid what he owed, and never said what you knew', 22));
        } },
      { label: 'Get up, and send for the kinsmen. Let the house judge him.', hint: () => 'You will sit in judgment on him tomorrow before your kinsmen, with everything that a father may do', blocked: (s) => { const p = S(s); return p && inPower(s, p) && isPaterfamilias(s) ? null : 'He is no longer in your power'; }, effect: (s) => { const w = arcOf(s, K)!.w; finish(s, K, 'judged'); s.pending.push({ eventId: 'idom_council', ctx: { pid: w, kind: 'plot', council: 'kin' } }); return 'He finishes pouring. "Shall I put on the grey now," he says, "or in the morning?"'; } },
      { label: 'Tell him that he leaves tonight, for the farm, and stays there.', hint: () => 'His opinion −20; stress −2; you will sleep, and you will not have asked him', effect: (s) => { onward(s, K, 'sentoff', 'filius_after', 30); return fx.join('He does not ask you why. You think about that afterwards, more than about anything that he said. He takes the mule', mind(s, 'sent him out of the house at night and would not say why', -20), fx.stress(s, -2)); } },
    ],
  },
  filius_after: {
    image: '🍇', title: (s) => (chose(s, K, 'sentoff') ? 'He Comes Back From the Farm' : chose(s, K, 'again') ? 'The Red Cup Again' : 'He Drinks First'),
    text: (s) => chose(s, K, 'sentoff')
      ? `${son(s)} is standing in your hall with a mule and two jars. He is brown, and his hands have split. He has been over two years at the farm, and the bailiff writes that he gets up before the men. "It is the new wine," he says. "I made it. I did not know how to send it to you, so I have brought it." He looks at the jars. "I thought that you might not want to drink it."\n\nSo that is what he has been thinking about, in the vines.`
      : chose(s, K, 'again')
        ? `The cook has shut the door behind him again. This time he has brought the jar.\n\n${son(s)} is at the table. He has been a good son for more than a year. He has laughed at the right places. He has asked after your sleep. When you come in he has filled the red cup, and he sees your face, and he sees the cook's, and he puts both of his hands flat on the table, like a man on a ship.`
        : `It has been more than two years, and neither of you has ever spoken about it. But when he dines with you, ${son(s)} pours your cup first, and then he picks it up and drinks from it, and sets it down in front of you. ${chose(s, K, 'wronged') ? 'He does it with a little bow. He does it when there are guests. He has not forgiven you.' : 'He does it quite simply, the way that another man would wipe a knife.'} The guests take it for some old custom of your house. One of them has started doing it in his own.`,
    options: [
      { label: 'Take the cup before he can taste it, and drink.', labelFn: (s) => (chose(s, K, 'sentoff') ? 'Open a jar, there in the hall, and drink.' : chose(s, K, 'again') ? 'Pour it on the floor, and tell him that you are tired.' : 'Take the cup before he can taste it, and drink.'), hint: (s) => (chose(s, K, 'again') ? 'His opinion +15; stress +5; it is the last time, and you will have to believe that' : 'His opinion +20; stress −6'),
        effect: (s) => { const again = chose(s, K, 'again'); finish(s, K, 'ended'); delete innerOf(s, S(s)!).feud; return again ? fx.join('"So am I," he says. It is the first true thing that he has told you for three years. You sit there, the two of you, until it is light', mind(s, 'poured the second cup on the floor', 15), fx.stress(s, 5)) : fx.join(chose(s, K, 'sentoff') ? 'It is thin, and it is sour, and there is a good deal of leaf in it. You have a second cup. "It wants another year," he says, and you say that you all do' : 'He stands there with his hand out. "It was never in that one," he says at last. It is the only thing that either of you ever says about it', mind(s, 'drank first', 20), fx.stress(s, -6)); } },
      { label: 'Let him do it.', labelFn: (s) => (chose(s, K, 'sentoff') ? 'Thank him, and have it put in the cellar.' : chose(s, K, 'again') ? 'Send him abroad, with an allowance, for good.' : 'Let him do it.'), ...needs(0), hint: (s) => (chose(s, K, 'again') ? '−3,000 denarii; his opinion −20; stress +4' : 'His opinion −6; stress +2'), effect: (s) => {
        const again = chose(s, K, 'again'); finish(s, K, 'letstand');
        if (again) { s.player.houseHistory.push(`${yearLabel(s.year)}: ${player(s).praenomen} ${player(s).nomen} sent his son ${son(s)} away from his table, and would not say why.`); return fx.join('He writes to you from Rhodes, twice a year, about the weather', fx.money(s, -3000), mind(s, 'sent him abroad for good', -20), fx.stress(s, 4)); }
        return fx.join(chose(s, K, 'sentoff') ? 'He sees the slave carry the jars down, and he hears the key. He is back on the road before noon' : 'It is a good wine, and it has never tasted of anything', mind(s, 'let him go on proving it', -6), fx.stress(s, 2)); } },
      { label: 'Tell him, in front of the guests, whose fault it was.', labelFn: (s) => (chose(s, K, 'sentoff') ? 'Tell him that you should have asked him, that night.' : chose(s, K, 'again') ? 'Call the kinsmen. You pardoned him once.' : 'Tell him, when the guests have gone, that some of it was your doing.'), hint: (s) => (chose(s, K, 'again') ? 'You will judge him tomorrow, before your kinsmen, and with the jar on the table (stress +4)' : 'His opinion +14; stress +3'), effect: (s) => {
        const again = chose(s, K, 'again'), w = arcOf(s, K)!.w; finish(s, K, 'spoke');
        if (again && inPower(s, S(s) ?? s.people[w]) && isPaterfamilias(s)) { s.pending.push({ eventId: 'idom_council', ctx: { pid: w, kind: 'plot', council: 'kin' } as Ctx }); return fx.join('"Yes," he says. "I would"', fx.stress(s, 4)); }
        return fx.join('He thinks about it. "Some," he says. And after a while: "Do you remember that you taught me to pour?"', mind(s, 'said that some of it had been your doing', 14), fx.stress(s, 3)); } },
    ],
  },
}));

// the rumour in the Forum has one more answer than a court: to find out (always last, so that the older choices keep their numbers)
EVENTS.idom_son_rumour.options.push({
  label: 'Say nothing to anyone, and find out first.', hint: () => 'Stress +2. No verdict and no council yet: you go through his rooms tonight, and sit down to dinner with him; what you do then is for you to settle',
  blocked: (s, c) => (inPower(s, s.people[String(c.pid)]) ? null : 'He is no longer in your power'), effect: (s, c) => findOutFirst(s, String(c.pid)),
});
