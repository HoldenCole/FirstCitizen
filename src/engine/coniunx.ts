// Those nearest to you as people with minds of their own (review, change 1): your wife, your children as they grow, the
// friend you swore yourself to. Each carries a wish that lasts for years, what you promised, what you did, and perhaps a
// quarrel (Person.inner, engine/intima.ts). Here are the wishes, the scenes in which they are told and quarrelled over,
// the wedding, the friend's death, and what you can do about any of it on their page (nearActions).
//
// The scenes of a wish, a quarrel and a child's marriage take the place of the month's chance scene (nearScene), and are
// never on top of one. The wedding: the flame-coloured veil, the parted hair, "Talassio", the threshold, fire and water,
// "where you are Gaius, I am Gaia" (Plutarch, Roman Questions 1, 29-31, 86-87; Catullus 61; Festus 55L).
import { isEmancipated } from './decisionState';
import { wantWords } from './funus';
import { exileBar } from './exsiliumState';
import { humbleBorn } from './station';
import { houseOfBirth } from './gensName';
import { isFreedman, wasSlave } from './libertusState';
import { hasAtrium, hasSlaves } from './house';
import { herLine, herWays, herWedding, weddingLine } from './matresState';
import { tellIndex } from './told';
import { COURTED_DAYS } from '../data/amores';
import { GIRL_DAYS, GROWN_DAYS, KEYS } from '../data/vota';
import type { GameState, Inner, Person, StatKey } from './types';
import { EVENTS, type EventDef } from './events';
import { bestFriend, childrenNow, friendsNow, innerOf, keepInMind, mindOf, motherNow, motherWidowed, nameOf, saidLines, steady, swornBond, tieOf, wifeNow, type Tie } from './intima';
import { marriageCandidates, noWeddings, proposeMarriage, type Match } from './family';
import { isChristian } from './religionState';
import { veiled } from './virgoState';
import { isWard } from './childState';
import { onThrone } from './whoNow';
import { planVerb, rivals } from './rivalState';
import { rel } from './religionState';
import { ACTIONS, type ActionDef } from './actions';
import { bondYears } from './bonds';
import { houseHasMasks, addOpinion, addRelation, age, gentes, hasHeld, log, player, shortName, stat, STAT_NAMES, yearLabel, ownTriumphs, WED_AGE } from './util';
import * as fx from './effects';
import { lisAtHome } from './lisState';
import { waits } from './primordiaState';

type Ctx = Record<string, string | number>;
const now = (s: GameState) => s.stats.monthsPlayed;
const P = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const f = (p: Person) => p.gender === 'f';
const he = (p: Person) => (f(p) ? 'she' : 'he');
const him = (p: Person) => (f(p) ? 'her' : 'him');
const his = (p: Person) => (f(p) ? 'her' : 'his');
const He = (p: Person) => (f(p) ? 'She' : 'He');
const His = (p: Person) => (f(p) ? 'Her' : 'His');
const has = (p: Person, ...t: string[]) => t.some((x) => p.traits.includes(x));
/** her father's house: she keeps its name */
const birthHouse = (s: GameState, w: Person) => houseOfBirth(s, w);
/** A girl from the neighbours: no house on the lists, and a man of the street for a husband. She came with no nurse and no litter. */
const street = (s: GameState, w: Person): boolean => wasSlave(s, w.id) || (humbleBorn(s) && !player(s).senator && !birthHouse(s, w));
const brotherOf = (s: GameState, w: Person): Person | undefined => { const h = birthHouse(s, w); return h && Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId === h.id && !p.exiled && Math.abs(p.birthYear - w.birthYear) <= 20 && ((!!w.fatherId && p.fatherId === w.fatherId) || p.id === h.headId)); };
const learn = (p: Person, k: StatKey) => { p.stats[k] = Math.min(20, p.stats[k] + 1); return `${his(p)} ${STAT_NAMES[k].toLowerCase()} +1`; };

// ——— the wishes ———
interface Want {
  tie: Tie;
  /** does it fit this person now */
  fits: (s: GameState, p: Person) => boolean;
  /** as the page tells it, after "She wants" */
  page: (s: GameState, p: Person) => string;
  /** as she tells it herself */
  asks: (s: GameState, p: Person) => string;
  /** what you can do about it at once; without it, only the years can */
  give?: { label: (p: Person) => string; cost?: number; influence?: number; run: (s: GameState, p: Person) => string };
  /** it has come true of itself */
  done?: (s: GameState, p: Person) => boolean;
  /** remembered of you when it comes true, after "you ..."; and what the quarrel is about if it never does */
  met: string;
  about: string;
}
/** Months since the wedding (the flag that marks it; a marriage from before the game has none, and counts as long). */
const wedFor = (s: GameState, p: Person): number => (s.flags[`wed_${p.id}`] === undefined ? (player(s).spouseId === p.id && !wedNow(s, p) ? 999 : 0) : s.year * 12 + s.month - s.flags[`wed_${p.id}`]);
/** Their wedding night, still to be answered. */
const wedNow = (s: GameState, p: Person): boolean => s.pending.some((e) => (e.eventId === 'nuptiae_meae' || e.eventId === 'sponsa_loquitur') && e.ctx.pid === p.id);
const ownsVilla = (s: GameState) => s.player.properties.some((x) => x.type === 'villa');
/** Twelve months together in Rome with no command and no canvass (counted in Inner.home). */
const HOME_MONTHS = 12;
/** The callers in the hall, as many as there are. */
const hallWords = (s: GameState): string => {
  const n = s.player.clients;
  return n >= 60 ? 'There are sixty men in our hall' : n >= 40 ? 'There are forty men in our hall' : n >= 20 ? 'There are twenty men in our hall' : n >= 10 ? 'There are a dozen men in our hall' : 'There are always men in our hall';
};
export const WANTS: Record<string, Want> = {
  // ——— a wife ———
  letters: { tie: 'wife', fits: (s, p) => stat(p, 'learning') < 14 && !street(s, p), page: () => 'a Greek tutor, and the books she was not given as a girl',
    asks: () => '"My brothers had a Greek for six years. I had a spindle, and sat near the door. I heard about half of Homer that way. I should like to hear the other half."',
    give: { label: (p) => `Buy ${his(p)} the tutor and the books`, cost: 1200, run: (_s, p) => learn(p, 'learning') }, met: 'gave her the books she was never given', about: 'the tutor she never had' },
  villa: { tie: 'wife', fits: (s) => !ownsVilla(s), page: () => 'a house by the sea, away from the callers',
    asks: (s) => `"${hallWords(s)} before it is light. I know their coughs. I want a house by the sea with a door that nobody knocks on. I do not say this year."`,
    done: ownsVilla, met: 'bought a house by the sea', about: 'the house by the sea' },
  brother: { tie: 'wife', fits: (s, p) => !wasSlave(s, p.id) && wedFor(s, p) >= 12 && !!brotherOf(s, p), page: (s, p) => `a good word from you for ${brotherOf(s, p) ? shortName(brotherOf(s, p)!) : 'her brother'}`,
    asks: (s, p) => `"You have dined with my brother eleven times and never once asked him what he hopes for. ${brotherOf(s, p) ? shortName(brotherOf(s, p)!) : 'He'} will not ask you himself. So I am asking. A word from you in the right house would do it."`,
    give: { label: () => 'Speak for her brother', influence: 4, run: (s, p) => { const b = brotherOf(s, p); if (!b) return ''; b.dignitas += 8; keepInMind(s, b, 'spoke for him when his sister asked', 12); addRelation(s, b.familyId, 6); return `${shortName(b)}: dignitas +8, his opinion +12, his house +6`; } }, met: 'put in a word for her brother', about: 'her brother' },
  nurse: { tie: 'wife', fits: (s, p) => !street(s, p) && age(s, p) < 45, page: () => 'freedom for the old nurse who came with her',
    asks: () => '"The old woman who came with me at the wedding carried me before I could walk. She has started to put money by, to buy herself. She is seventy. I would like you to be quicker than she is."',
    give: { label: () => 'Free the old nurse, and pension her', cost: 500, run: () => 'The old woman puts on the cap, and goes on doing exactly what she did before' }, met: 'freed her old nurse', about: 'the old nurse, who died a slave' },
  shrine: { tie: 'wife', fits: (s) => !isChristian(s) || s.year >= 313, page: (s) => (isChristian(s) ? 'a lamp and oil for the church, for ever, in her own name' : 'a shrine mended, with her own name on the stone'),
    asks: (s, p) => (isChristian(s) ? '"The church where I was baptised is dark after the ninth hour. I want to give it oil. Every year, and after I am dead. And I want it said who gave it, which the bishop tells me is vanity."' : street(s, p) ? '"There is a shrine by the fountain, at the corner where I was born, with half a roof. I want to mend it. I want it to say on the stone that I did it, and not whose wife I was. Well. Both."' : '"There is a shrine by the spring, under the hill where I was born, with half a roof. I want to mend it. I want it to say on the stone that I did it, and not whose wife I was. Well. Both."'),
    give: { label: () => 'Pay for it, and let the stone carry her name', cost: 2000, run: (s) => { const r = rel(s); r.pietas = Math.min(100, r.pietas + 2); return 'Pietas +2'; } }, met: 'let her put her own name on a stone', about: 'the stone with her name on it' },
  home: { tie: 'wife', fits: (s, p) => wedFor(s, p) >= 24 && (player(s).offices.length > 0 || !!s.player.candidacy), page: () => 'one year of you at home, holding no command and standing for nothing',
    asks: () => '"I counted. In all the time we have been married you have eaten here, with nobody else at the table, nineteen times. I want a year. No province, no canvass, no friends from the Senate who are just passing. One. I will not ask again."',
    done: (s, p) => (mindOf(s, p).home ?? 0) >= HOME_MONTHS, met: 'gave her a whole year', about: 'the year you never gave her' },
  consul: { tie: 'wife', fits: (s, p) => !wasSlave(s, p.id) && has(p, 'ambitious') && player(s).senator && !hasHeld(player(s), 'consul'), page: () => 'to be the wife of a consul',
    asks: () => '"Do you know what my mother said, when she had seen you? She said: he will be somebody\'s friend all his life. I want to walk past her door behind twelve lictors. You need not tell me that it is unworthy. I know it is."',
    done: (s) => hasHeld(player(s), 'consul'), met: 'became consul, as she had always said that you would', about: 'the twelve lictors' },
  match: { tie: 'wife', fits: (s, p) => !wasSlave(s, p.id) && childrenNow(s).some((k) => f(k) && !k.spouseId && age(s, k) >= 9 && age(s, k) < WED_AGE), page: () => 'a say in whom her daughter marries',
    asks: () => '"I was told at the Kalends, and married by the Ides. I do not complain of it. But when it is our girl, I want to be asked before the man is, and not after."',
    give: { label: () => 'Give her your word on it', run: () => 'You give her your hand on it, as you would to a man' }, met: 'gave her a say in her daughter\'s marriage', about: 'her daughter\'s marriage, settled over her head' },
  mother: { tie: 'wife', fits: (s, p) => !wasSlave(s, p.id) && !!birthHouse(s, p) && age(s, p) < 45 && !(p.fatherId && s.people[p.fatherId]?.alive), // her father may be alive, and then nobody is a widow (R849)
    page: () => 'her widowed mother under your roof',
    asks: () => '"My mother is alone in that house with a cook who robs her. I would like to bring her here. You will say that she talks. She does talk."',
    give: { label: () => 'Send the litter for her mother', cost: 300, run: (s) => fx.join('Her mother arrives with nine chests and an opinion of your cook', fx.stress(s, 2)) }, met: 'took her mother in', about: 'her mother, who died alone' },
  // ——— …and more of them (R711), so that no wife of a life has to say what another said ———
  theatre: { tie: 'wife', fits: (_s, p) => !veiled(_s, p), page: () => 'to sit through one whole play, with you beside her',
    asks: () => '"I have seen the beginning of eleven plays. Then somebody comes, and bends down, and says something in your ear, and we go. I do not know how any of them ended. I should like you to find me one, and stay until they take off the masks."',
    give: { label: () => 'Take her to the play, and stay to the end', cost: 120, run: (s) => fx.join('A man does come. You tell him that you are listening. It ends with a wedding, and she says that she had guessed it', fx.stress(s, -4)) }, met: 'sat beside her until the end of the play', about: 'the plays that you walked out of' },
  window: { tie: 'wife', fits: (s) => hasAtrium(s), page: () => 'a window on the south side, in the room where she works',
    asks: () => '"I sit in there from breakfast until the lamps, and what I look at is a wall. It is a perfectly good wall. I want a hole in it. I want to see who is coming, and what the weather is, and that woman\'s washing. A mason could do it in a day."',
    give: { label: () => 'Send for the mason', cost: 350, run: () => 'It takes nine days, and there is dust in the soup. She has her chair moved before the plaster is dry' }, met: 'had a window cut for her', about: 'the wall she has to look at' },
  own_purse: { tie: 'wife', fits: (s, p) => age(s, p) >= 20 && player(s).senator, page: () => 'money of her own, and nobody to ask what it was for',
    asks: () => '"I asked your steward for forty denarii on market day, and he said: may one know what for? He was quite polite. I run this house. I bring up your children, or I shall. I want a box with a key, and what is in it is nobody\'s business. It will probably be hats."',
    give: { label: () => 'Give her a box, with money in it, and the only key', cost: 1000, run: (_s, p) => learn(p, 'stewardship') }, met: 'gave her a box and never asked what was in it', about: 'the steward, and the forty denarii' },
  birthplace: { tie: 'wife', fits: (s, p) => !wasSlave(s, p.id), page: () => 'to go back once to the farm where she was small',
    asks: () => '"There was a farm that we went to when I was small. It had a well, and you were not allowed to lean over it. I leaned over it. My uncle sold the place. I only want to go and look at it, and lean over the well. It is two days there and two days back. You could read."',
    give: { label: () => 'Take the carriage, and go there with her', cost: 200, run: (s) => fx.join('It is a very small farm. The man who has it now lets her lean over the well. She says a word down it, and will not tell you what the word was', fx.stress(s, -5)) }, met: 'took her back to see the well', about: 'the well, and the four days you could not spare' },
  read_aloud: { tie: 'wife', fits: (s, p) => wedFor(s, p) >= 12 && (!street(s, p) || stat(player(s), 'learning') >= 6), page: () => 'to be read to in the evening, by you and not by a slave',
    asks: () => '"You read to me once, when I had the fever. You did all the voices, and you did them badly. I have been well ever since, and nobody has read me anything. I do not want to have to have a fever."',
    give: { label: () => 'Fetch the book, and begin tonight', run: (s) => fx.join('You do the voices. She corrects you about the old king. By the third evening there are four people listening outside the door', fx.stress(s, -3)) }, met: 'read to her in the evenings, with all the voices', about: 'the evenings, and the book that you left at the same place' },
  first_man: { tie: 'wife', fits: (s, p) => grownBride(s, p) && wedFor(s, p) < 60, page: () => 'leave to look after the grave of her first husband',
    asks: () => '"I had a husband before you. He was not much of a talker. He is out on the road to Tibur, and nobody goes, because his people have died. I should like to take him something in February. I do not want to do it behind your back. That is all. You need not come."',
    give: { label: () => 'Tell her to go, and go with her', cost: 60, run: (s) => { const r = rel(s); r.pietas = Math.min(100, r.pietas + 1); return 'You stand a little way off with the horses. She talks to him for some time, for a man who was not a talker; pietas +1'; } }, met: 'went with her to her first husband\'s grave', about: 'her first husband, whom you would not have named in the house' },
  temper: { tie: 'wife', fits: (s) => hasSlaves(s), page: () => 'that nobody should be beaten in the house where she can hear it',
    asks: () => '"There was a boy beaten here yesterday, for a dish. I dare say that he broke it. I could hear it in my room, and I counted, because one does. I am not a philosopher. Do what you like on the farms. But not here. Not in the house that I live in."',
    give: { label: () => 'Tell the steward that it stops', run: (s) => { for (const x of s.player.household ?? []) x.loyalty = Math.min(100, x.loyalty + 4); return 'The steward says that they will break every dish you have. They break one more, and somebody comes and says so; the household\'s loyalty +4'; } }, met: 'put a stop to the beatings, because she asked it', about: 'the boy, and the dish' },
  // ——— a child, by its years ———
  dog: { tie: 'child', fits: (s, p) => age(s, p) < 12, page: (_s, p) => `the brown puppy at ${his(p)} grandfather's farm`,
    asks: () => '"There is one that nobody wants, because it has one ear. I would feed it myself. I would feed it every day. I would not forget, like the last time, because the last time it was a tortoise."',
    give: { label: () => 'Send for the puppy', cost: 40, run: () => 'It is sick on the mosaic within the hour' }, met: 'let {him} have the puppy with one ear', about: 'the puppy' },
  forum: { tie: 'child', fits: (s, p) => !f(p) && age(s, p) >= 8 && age(s, p) < 14, page: () => 'to walk down to the Forum beside you',
    asks: () => '"Gaius\' father takes him. He stands behind him and nobody minds. He heard a man called a thief in front of everyone. I would not speak. I would only stand there."',
    give: { label: () => 'Take him down with you for a morning', run: (s, p) => fx.join('He stands so still that a client bows to him', learn(p, 'oratory'), fx.stress(s, -2)) }, met: 'took him down to the Forum when he was small', about: 'the mornings when you went down without him' },
  reading: { tie: 'child', fits: (s, p) => f(p) && age(s, p) >= 8 && age(s, p) < 15, page: () => 'to go on with her lessons when her brothers do',
    asks: () => '"He says I have had enough now. I have not had enough. I am better at it than the boys are, and he knows that, and that is why he says it."',
    give: { label: () => 'Tell the tutor to go on', cost: 300, run: (_s, p) => learn(p, 'learning') }, met: 'let her go on with her books', about: 'the lessons that were stopped' },
  purse: { tie: 'child', fits: (s, p) => !f(p) && age(s, p) >= 16 && age(s, p) < 28, page: () => 'money of his own, that he need not account for',
    asks: () => '"I am not in debt. I would tell you if I were. That is, I would tell Mother. I want a purse of my own, and not to be asked by your steward what the oysters were for."',
    give: { label: () => 'Give him an allowance of his own', cost: 1500, run: (_s, p) => { p.dignitas += 2; return 'his dignitas +2'; } }, met: 'trusted him with money of his own', about: 'the steward and his questions' },
  post: { tie: 'child', fits: (s, p) => !f(p) && age(s, p) >= 18 && age(s, p) < 35 && !p.senator, page: () => 'letters from you to the men who give out posts',
    asks: () => '"Everyone thinks that you have spoken for me already. I let them think so. It would be better if it were true."',
    give: { label: () => 'Write the letters', influence: 3, run: (_s, p) => { p.dignitas += 8; return 'his dignitas +8'; } }, met: 'wrote to the great men for him', about: 'the letters you never wrote' },
  visit: { tie: 'child', fits: (_s, p) => f(p) && !!p.spouseId, page: () => 'you to come and see her in her own house',
    asks: () => '"I have been married all this time, and you have not seen the house. I have a fig tree against the south wall. It is not a reason to come. I have looked for a better one."',
    give: { label: () => 'Go to her house, and see the fig tree', run: (s) => fx.join('She shows you every room, and then the tree', fx.stress(s, -4)) }, met: 'came to see her house', about: 'the house you never came to see' },
  // ——— your mother ———
  m_stone: { tie: 'mother', fits: motherWidowed, page: () => 'your father\'s stone cut again, where the letters are wearing',
    asks: () => '"I was at your father\'s stone. The rain has had half his name. In ten years he will be anybody. I should like it cut again, and deeper, while there is somebody who remembers how it was spelled."',
    give: { label: () => 'Send for the stonecutter', cost: 300, run: () => 'She stands beside the man the whole time, and makes him do one letter twice' }, met: 'had your father\'s name cut again, and deeper', about: 'your father\'s stone, with half a name on it' },
  m_knee: { tie: 'mother', fits: (s) => !childrenNow(s).length && age(s, player(s)) >= 20 && age(s, player(s)) < 45, page: () => 'a grandchild',
    asks: () => '"I say nothing. I have never been one of those women. I only mention that the cradle is in the loft, and that I had it mended, and that it was not cheap."',
    done: (s) => childrenNow(s).length > 0, met: 'gave her a grandchild', about: 'the cradle in the loft' },
  m_sister: { tie: 'mother', fits: (s, p) => age(s, p) >= 45, page: () => 'to see her sister at Cumae once more',
    asks: () => '"My sister is at Cumae, and we have not spoken since the business of the earrings. She is older than I am. One of us is going to be sorry, and I would rather that it was not me. It is four days in a carriage."',
    give: { label: () => 'Hire the carriage, and a girl to go with her', cost: 250, run: () => 'She is gone a month. She comes back with the earrings on, and will not say who began it' }, met: 'sent her to see her sister at Cumae', about: 'her sister, whom she never saw again' },
  m_supper: { tie: 'mother', fits: () => true, page: () => 'one supper a month with you, and nobody else at the table',
    asks: () => '"I hear how you are from the fishmonger. He is very well informed. I should like to hear it from you. Once a month. I will not ask about money, and you need not ask about my knees."',
    give: { label: () => 'Sit down with her tonight, and name the day of the next one', run: (s) => fx.join('She asks about money before the eggs', fx.stress(s, -4)) }, met: 'came to supper every month', about: 'the suppers, and the fishmonger' },
  // ——— a friend ———
  verses: { tie: 'friend', fits: () => true, page: (_s, p) => `your honest opinion of what ${he(p)} has written`,
    asks: () => '"I have written something. Do not laugh. It is about our own times, and there is a good deal about you in it. Everyone tells me that it is excellent, which is why I am asking you."',
    give: { label: () => 'Read all nine rolls, and tell him the truth', run: (s) => fx.join('You sit up two nights with it. The fourth roll is very good, and you tell him so, and you tell him about the others', fx.stress(s, 2)) }, met: 'read what he had written, and told him the truth', about: 'the nine rolls you never read' },
  nephew: { tie: 'friend', fits: () => true, page: () => 'a word from you for his sister\'s boy',
    asks: () => '"My sister\'s boy is no genius. He is honest, and gets up early. I have used up my own friends on his brothers. I had hoped not to have to use you."',
    give: { label: () => 'Speak for the boy', influence: 3, run: () => 'The boy comes to thank you, and is as he was described' }, met: 'spoke for his sister\'s boy', about: 'his sister\'s boy' },
  days: { tie: 'friend', fits: () => true, page: () => 'ten days of your company at his farm',
    asks: () => '"When did we last talk for longer than it takes to cross the Forum? Come down to the farm. There is nothing to do there. There is a wall that wants mending, and I have been saving it."',
    give: { label: () => 'Go down to the farm, and mend the wall', run: (s) => fx.join('It is a bad wall when you have done with it, and it is yours', fx.stress(s, -8)) }, met: 'came to the farm and built a bad wall with him', about: 'the ten days you never had' },
  cup: { tie: 'friend', fits: (s) => s.year < 390, page: () => 'his father\'s silver cup, which went to a dealer in a bad year',
    asks: () => '"You remember my father\'s cup. The one with the vine. I sold it, the bad year. It is in a shop off the Forum, and I walk past it. I am not asking you for the money. I do not know what I am asking you for."',
    give: { label: () => 'Buy the cup back for him', cost: 900, run: () => 'You have it sent with no message. He comes himself, that night, and does not know how to begin' }, met: 'bought back his father\'s cup', about: 'his father\'s cup' },
};
Object.assign(wantWords, WANTS); // what his widow says of them at the grave (engine/funus.ts, R710)

/** What this person may wish for next, by who they are: one at a time, never the same twice from one man. */
function nextWant(s: GameState, p: Person, tie: Tie): string | undefined {
  const m = mindOf(s, p);
  // nor what another of yours has asked you in this life: each says it in the same words
  const told = new Set(Object.values(s.people).filter((x) => x.id !== p.id && x.inner?.to === s.playerId).flatMap((x) => [x.inner!.want, ...(x.inner!.had ?? []), ...(x.inner!.lost ?? [])]));
  const open = Object.entries(WANTS).filter(([id, w]) => w.tie === tie && !told.has(id) && !m.had?.includes(id) && !m.lost?.includes(id) && w.fits(s, p)).map(([id]) => id);
  return open.sort((a, b) => steady(p.id, a, s.playerId) - steady(p.id, b, s.playerId))[0];
}
export const wantOf = (s: GameState, p: Person): Want | undefined => { const id = mindOf(s, p).want; return id ? WANTS[id] : undefined; };
/** The wishes of a life: a wife may have two or three in turn, a child or a friend one, and then another. */
const MAX_WANTS: Record<Tie, number> = { wife: 3, child: 2, friend: 2, mother: 3 };
/** Months between one wish settled and the next. */
const REST = 36;
/** A promise holds for this long; a wish told and left alone turns to a quarrel after this. */
export const PROMISE = 24;
const PATIENCE = 72;
export const MET = 14;
export const BROKEN = -14;
const GIVEN_UP = -8;

function settle(s: GameState, p: Person, met: boolean): void {
  const m = innerOf(s, p), id = m.want;
  if (!id) return;
  (met ? (m.had ??= []) : (m.lost ??= [])).push(id);
  delete m.want; delete m.told; delete m.by; delete m.home;
  m.since = now(s);
}
/** The wish comes true: it is remembered, and any quarrel about it is over. */
function meet(s: GameState, p: Person): string {
  const w = wantOf(s, p)!, m = innerOf(s, p);
  const kept = m.by !== undefined;
  settle(s, p, true);
  delete m.feud;
  keepInMind(s, p, w.met.replace('{him}', him(p)), MET + (kept ? 4 : 0));
  return kept ? `You kept your word (${his(p)} opinion +${MET + 4})` : `${His(p)} opinion +${MET}`;
}
const near = (s: GameState): Person[] => [wifeNow(s), motherNow(s), ...childrenNow(s).filter((k) => age(s, k) >= 7).slice(0, 4), bestFriend(s)].filter((p): p is Person => !!p);

/** Each month: a wish is formed, one comes true, a promise falls due, patience runs out. No dice are thrown, and nothing is shown but a line. */
export function nearMonthly(s: GameState): void {
  if (s.gameOver || isWard(s)) return;
  for (const p of near(s)) {
    const tie = tieOf(s, p)!, m = innerOf(s, p);
    if (!m.want) {
      if ((m.had?.length ?? 0) + (m.lost?.length ?? 0) >= MAX_WANTS[tie] || now(s) - (m.since ?? -REST) < REST) continue;
      const id = nextWant(s, p, tie);
      if (id) { m.want = id; m.since = now(s); }
      continue;
    }
    const w = WANTS[m.want];
    if (!w) { delete m.want; continue; } // a wish from a later version of the game
    // the year is counted from the evening she asked for it
    if (m.want === 'home') m.home = m.told && s.player.inRome && !s.player.command && !s.player.candidacy && !player(s).currentOffice ? (m.home ?? 0) + 1 : 0;
    if (w.done?.(s, p)) { if (m.told) { const died = s.log.slice(-12).some((l) => l.year === s.year && l.month === s.month && l.kind === 'family' && / dies | has died|died in/.test(l.text)); const got = meet(s, p); log(s, died ? `${shortName(p)} has what ${he(p)} asked of you, and does not speak of it this month. ${got}.` : `${shortName(p)} has what ${he(p)} asked of you: you ${w.met.replace('{him}', him(p))}. ${got}.`, 'family'); } else settle(s, p, true); continue; }
    // a wish kept to oneself and grown out of (the puppy, at twenty) is not told any more
    if (!m.told && !w.fits(s, p)) { delete m.want; delete m.home; m.since = now(s) - REST + TELL; continue; }
    if (m.by !== undefined && now(s) >= m.by) {
      const about = w.about;
      settle(s, p, false);
      keepInMind(s, p, 'gave your word and did not keep it', BROKEN);
      m.feud = { at: now(s), about };
      log(s, `You promised ${shortName(p)}, and the time has gone by. ${He(p)} says nothing about it, in a way that you can hear (${his(p)} opinion −${-BROKEN}).`, 'family');
    } else if (m.told && m.by === undefined && now(s) - (m.since ?? 0) > PATIENCE) {
      const about = w.about;
      settle(s, p, false);
      keepInMind(s, p, `let it lie for years: ${about}`, GIVEN_UP);
      m.feud = { at: now(s), about };
    }
  }
}

// ——— the scenes: a wish told, a quarrel had out ———
const TELL = 5; // months a wish is kept to oneself before it is told
const askers = (s: GameState): Person[] => near(s).filter((p) => { const m = mindOf(s, p); return !!m.want && !m.told && now(s) - (m.since ?? 0) >= TELL && !!WANTS[m.want]?.fits(s, p); });
const quarrellers = (s: GameState): Person[] => near(s).filter((p) => { const m = mindOf(s, p); return !!m.feud && !m.feud.had && now(s) - m.feud.at >= 3; });
const calmTime = (s: GameState) => s.player.inRome && !player(s).exiled && !s.player.soldier && !isWard(s);
const canGive = (s: GameState, w: Want): string | null => (!w.give ? 'Only time can give that' : w.give.cost && s.player.money < w.give.cost ? `You need ${den(w.give.cost)}` : w.give.influence && s.player.influence < w.give.influence ? `You need ${w.give.influence} influence` : null);
const price = (w: Want): string => [w.give?.cost ? `−${den(w.give.cost)}` : '', w.give?.influence ? `influence −${w.give.influence}` : ''].filter(Boolean).join('; ');
/** Give what was asked, and say what it did. */
function giveNow(s: GameState, p: Person): string {
  const w = wantOf(s, p)!, g = w.give!;
  return fx.join(g.run(s, p), g.cost ? fx.money(s, -g.cost) : '', g.influence ? fx.influence(s, -g.influence) : '', meet(s, p));
}
/** How each of them comes to you when it has been done. */
const GIVEN: Record<Tie, (p: Person, n: number) => string> = {
  wife: (_p, n) => ['She comes in with the lamp when the slaves have gone, and does not put it down. For once she has not got her sentence ready.', 'She has told nobody. She goes about the house with it all day, and at dinner she gives you the best piece, and looks at the wall.', 'You find her walking up and down in the passage. She was going to thank you, she says, and has been trying to think how her mother did it.'][n % 3],
  mother: (_p, n) => ['She has told the cook, and the neighbour, and the neighbour\'s cook. To you she says that you look thin, and stays where she is, in the doorway.', 'She says that there was no need. She says it three times, and each time she sits down a little nearer to you.', 'She sends you a dish of the thing you liked when you were six. You have not liked it since. She has come to see you eat it.'][n % 3],
  child: (p) => `There is a noise at your door, of somebody trying to make none. ${He(p)} has been told to go to bed twice, and has come to look at you first.`,
  friend: (_p, n) => ['He has walked over after dinner, without a slave, and stands about in your hall and reads the names under the masks.', 'He comes at dawn with your callers, and stands in the line with them, and will not be let in first. When it is his turn he has forgotten what he meant to say.', 'He has brought a jar of something from his own farm. It is not good, and you both know it, and you open it.'][n % 3],
};
const until = (s: GameState): string => { const a = s.year * 12 + s.month + PROMISE; let y = Math.floor(a / 12); if (s.year < 0 && y >= 0) y += 1; return yearLabel(y); };
function promise(s: GameState, p: Person): string {
  const m = innerOf(s, p);
  m.told = 1; m.by = now(s) + PROMISE;
  addOpinion(p, 6, 'You gave your word');
  return `${He(p)} looks at you to see whether you mean it (${his(p)} opinion +6). You have until ${until(s)}`;
}
const WHERE: Record<Tie, [string | ((s: GameState, p: Person) => string), (s: GameState, p: Person) => string][]> = {
  wife: [
    ['A Word Before the Lamps Go Out', (s, p) => `${hasSlaves(s) ? `${nameOf(p)} has sent the slaves to bed.` : `${nameOf(p)} has put the fire out early.`} That is never by accident.`],
    ['Your Wife Puts Down Her Wool', (_s, p) => `${nameOf(p)} puts the wool down in her lap, which she never does while she is talking of the household.`],
    ['Something She Has Been Meaning to Say', (_s, p) => `You are half out of the door when ${nameOf(p)} says that it will keep. You have been married long enough to come back and sit down.`],
  ],
  child: [
    [(s, p) => (age(s, p) < 14 ? 'A Small Petitioner' : `${nameOf(p)} Has a Question`), (s, p) => (age(s, p) < 14 ? `${hasAtrium(s) ? `${nameOf(p)} is waiting at the end of the line of clients, behind a fuller and a dealer in mules, and` : `${nameOf(p)} has been walking up and down outside the door, talking under ${his(p)} breath, and now comes in, and`} has the speech by heart.` : `${nameOf(p)} finds you alone, and asks first how you are, which is how you know.`)],
    ['Your Child Asks', (s, p) => (age(s, p) < 14 ? `${nameOf(p)} has been sitting on the step outside ${hasAtrium(s) ? 'your study' : 'the door'} since the second hour, very quietly, so that it can be heard.` : `${nameOf(p)} walks with you as far as the corner, and then as far as the next one.`)],
  ],
  mother: [
    ['Your Mother Sits Down', (s, p) => (hasAtrium(s) ? `${nameOf(p)} never sits in your study. She says that it smells of ink. Today she looks round for the chair.` : `${nameOf(p)} is on her feet from morning to night, and says that she thinks better so. Today she looks round for the stool.`)],
    ['Your Mother Has Been Thinking', (_s, p) => `${nameOf(p)} asks whether you are eating, and whether you are sleeping, and does not listen to either answer.`],
  ],
  friend: [
    ['Your Friend Stays Behind', (_s, p) => `The other guests have called for their torches. ${shortName(p)} is still looking for his second sandal.`],
    ['An Old Friend Asks', (s, p) => { const b = swornBond(s, p.id); const { years: y, own } = b ? bondYears(s, b) : { years: 0, own: true }; return `${!own && y > 1 ? `In ${y} years ${shortName(p)}'s house has asked nothing of yours` : `${shortName(p)} has asked nothing of you ${y > 1 ? `in ${y} years` : 'since you gave each other your hands'}`}. He goes twice round the garden before he starts.`; }],
  ],
};
/** A friend who has asked before does not say that he never has. */
const askedBefore = (s: GameState, p: Person, last: number): string => { const y = Math.floor((now(s) - last) / 12); return `${shortName(p)} asked you for something ${y < 1 ? 'not a year ago' : y === 1 ? 'a year ago' : `${y} years ago`}, and has not forgotten it, and says so first. He goes twice round the garden before he starts.`; };
const where = (s: GameState, p: Person): [string, string] => { const tie = tieOf(s, p) ?? 'friend'; const l = WHERE[tie]; const x = l[Math.floor(steady(p.id, mindOf(s, p).want ?? '', 'where') * l.length)]; return [typeof x[0] === 'string' ? x[0] : x[0](s, p), x[1](s, p)]; };

const FEUD_TEXT: Record<Tie, (s: GameState, p: Person, about: string) => string> = {
  wife: (_s, p, about) => `It begins with the salt. ${nameOf(p)} asks who moved it, and you say that nobody moved it, and by the end of the meal she has said what it is really about: ${about}. ${has(p, 'wrathful') ? 'She says it standing up.' : has(p, 'calm') ? 'She says it quite quietly, and has the year and the month.' : 'She says it to the wall behind you.'} "You remember every vote you ever lost," she says. "I thought that you might remember this."`,
  child: (s, p, about) => (age(s, p) < 14 ? `${nameOf(p)} will not come to table, and will not say why. The nurse says why: ${about}.` : `${nameOf(p)} says it in front of your guests, lightly, as a joke, and everyone laughs but the two of you. It is about ${about}.`),
  // she lives in his house: the neighbours do not have to tell him how she is
  mother: (s, p, about) => `${hasSlaves(s) ? `${nameOf(p)} has taken her meals in her own room for nine days, and has told the maid, and not you, that nothing is the matter. When you go in to see her she` : `${nameOf(p)} has eaten her supper for nine days with her face to the window, and has told the woman next door, and not you, that nothing is the matter. When you ask her she`} calls you by your full name. It is about ${about}. "I did not send for you," she says. "I know how busy you are. Everyone tells me."`,
  friend: (_s, p, about) => `${shortName(p)} has not been to your house for two months. You meet him by chance under a portico in the rain, and he talks about the weather, and then he does not talk about the weather. It is ${about}. "I never asked you for much," he says.`,
};
const PEACE: Record<Tie, number> = { wife: 1000, child: 200, friend: 500, mother: 300 };

// ——— the wedding ———
const wed = (s: GameState, c: Ctx) => { const p = P(s, c); return !!p?.alive && player(s).spouseId === p.id; };
/** What the bride makes of it, by her temper and her years. */
function brideMind(s: GameState, w: Person): 'glad' | 'duty' | 'afraid' | 'other' {
  const x = steady(w.id, 'bride');
  if (age(s, w) >= 22) return x < 0.6 ? 'duty' : 'glad';
  return has(w, 'craven') || x < 0.25 ? 'afraid' : has(w, 'ambitious', 'brave') || x > 0.7 ? 'glad' : x > 0.55 ? 'other' : 'duty';
}
const BRIDE: Record<ReturnType<typeof brideMind>, string> = {
  glad: '"Yes," she says at once, and then, because that seemed too short: "I had you pointed out to me at the games. I asked for you. You may as well know it now as in ten years."',
  duty: '"My father wishes it," she says, and thinks about it. "I do not wish against it. I do not know you. I expect that comes afterwards, or it does not."',
  afraid: '"No," she says, and puts a hand over her mouth. Then she takes the hand away. "It is not you. It is the house. I have never slept in another house." You tell her that a strange house stops being strange in about a month.',
  other: '"There was someone," she says. "Nobody that my father would have to dinner. He has gone to Asia. I will not speak of it again, but I would rather you had it from me than from my cousins."',
};
/** The same question put to a woman who has kept a house before: she has had time to think about it. */
const BRIDE_GROWN: Record<'glad' | 'duty', string> = {
  glad: '"Yes," she says. "I had three names put in front of me, and I have buried enough aunts to know what each of them would be like in a sickroom. I took yours. You need not look so pleased. It was a short list."',
  duty: '"I wish not to live in my brother\'s house," she says. "That is the truth of it, and there are worse reasons. I can keep accounts, and I do not cry at dinner. Whether I wish for you I will tell you in a year, when I have some grounds."',
};
const grownBride = (s: GameState, w: Person): boolean => age(s, w) >= 24;
/** What each says who hears his faults told over beforehand, and how she comes to say anything at all. */
const saysToFault = (s: GameState, w: Person): string => {
  const me = player(s), k = has(me, 'wrathful') ? 0 : has(me, 'lazy') ? 1 : has(me, 'greedy') ? 2 : has(me, 'ambitious') ? 3 : 4;
  if (grownBride(s, w)) return ['"Then I shall go into the garden until you have finished," she says. "I am not a girl, and I do not break when I am shouted at. I only remember it"', '"Nor do I, if I can help it," she says. "We shall need one good slave who does"', '"Good," she says. "I count them too. We can compare"',
    '"They all are out a great deal," she says. "It is not the being out. It is the coming home and telling it all twice"', '"Every man snores," she says. "It is a question of which room"'][k];
  return ['"My uncle shouts," she says. "He is not sorry afterwards." She thinks about it. "That would be better"', '"My brother does that," she says, and for the first time you see her smile', '"All of them?" she says. "Every day?" and for the first time you see her smile', '"What is everything?" she says. You begin to tell her. After a while the nurse coughs in the lane', '"My great-uncle does that," she says, "and one gets quite fond of it," and for the first time you see her smile'][k];
};
// ——— a child of an age to marry ———
const MATCH_EVERY = 48;
/** The aunts do not send a man who wants sons to a woman older than this. */
const OLDEST_BRIDE = 30;
/** What is said of a child still unmarried, by its years: the matter comes up every four, and not in the same words. */
const UNWED = {
  son: ['The matchmaking aunts have begun to look at him the way dealers look at a horse.', 'His friends are married, all but two, and their wives have begun to ask him to dinner with their cousins.', 'He has got used to his own rooms, and to being asked about it. He has an answer ready for each aunt.', 'The aunts have stopped sending him to look at girls. They have begun to send you.', 'People no longer ask when. They ask if there is something the matter, and are told that there is not, and nod.'],
  daughter: ['Her friends are pinning up their hair like married women, one after another, and she has been to more weddings this year than you have.', 'Most of her friends have a child by now. They are all very fond of her, they say, since she is always free to hold it.', 'She has run half of your house for years, and the callers have begun to speak to her as they do to a married woman.', 'She does not go to weddings now if she can help it. She sends something useful.', 'The women have stopped talking about it when she comes in.'],
  caesarSon: ['There is no house in Rome that has not a girl who might do, and every one of them has been mentioned to you.', 'Four senators have told you this month that a throne needs grandsons. Three of them have daughters.', 'The question is asked in the camps as well, in the form of a song.', 'It has become a matter of state, and he answers it like one, with a delay.', 'The heralds have begun to leave his marriage out of the prayers, so as not to seem to press.'],
  caesarDaughter: ['Whoever marries her will be thought of whenever you have a cough, and everybody at your table knows it.', 'Men of good family grow thoughtful when they are put next to her at dinner.', 'She has been spoken of for eleven men in five years, and has kept a list.', 'She says that you are afraid of a son-in-law. She says it kindly.', 'Nobody asks any more. They look at you, and then at her, and praise the fish.'],
} as const;
const unwed = (s: GameState, k: Person): string => { const l = UNWED[onThrone(s) ? (f(k) ? 'caesarDaughter' : 'caesarSon') : f(k) ? 'daughter' : 'son']; return l[Math.min(l.length - 1, Math.max(0, Math.floor((age(s, k) - (f(k) ? WED_AGE : 20)) / 4)))]; };
/** The mother's word on the match, by the same count. */
const HER_WORD = ['I have seen worse. You have seen worse.', 'The mother is dull, but one does not marry the mother.', 'We have said no to better, and I still know their names.', 'I am too old to go on looking at other people\'s curtains.', 'I should take it, if I were asked. I am not asking to be asked.'] as const;
const best = (s: GameState, k: Person): Match | undefined => marriageCandidates(s, k.id).filter((m) => m.acceptChance >= 0.3 && Math.abs(age(s, m.person) - age(s, k)) <= 15 && (f(k) || age(s, m.person) <= OLDEST_BRIDE))
  .sort((a, b) => b.acceptChance * (1 + stat(b.person, 'learning') / 40) - a.acceptChance * (1 + stat(a.person, 'learning') / 40))[0];
export const ofAge = (s: GameState, k: Person): boolean => !k.spouseId && !k.betrothedTo && k.vestal === undefined && !k.exiled && !isEmancipated(s, k.id) && k.familyId === s.playerFamilyId && !k.studying && !veiled(s, k)
  && (f(k) ? age(s, k) >= WED_AGE && age(s, k) <= 32 : age(s, k) >= 20 && age(s, k) <= 40);
/** The child whose match is to be put before you: once in four years for each. */
const dueToWed = (s: GameState): Person | undefined => childrenNow(s).filter((x) => ofAge(s, x) && now(s) - (mindOf(s, x).matchAt ?? -99) >= MATCH_EVERY).sort((a, b) => a.birthYear - b.birthYear)[0];
/** Months between two scenes of those nearest to you. */
const NEAR_EVERY = 6;
/** The scene that one of yours is waiting to have with you: it takes the place of the month's chance scene (engine/turn.ts),
 *  so the year has no more scenes in it than before. A quarrel first, then a child to be married, then a wish. */
export function nearScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  if (!calmTime(s) || now(s) - (s.flags.nearAt ?? -99) < NEAR_EVERY) return undefined;
  const q = quarrellers(s)[0], a = askers(s)[0], k = dueToWed(s);
  let out: { eventId: string; ctx: Ctx } | undefined;
  if (q) out = { eventId: 'near_quarrel', ctx: { pid: q.id } };
  else if (k && !noWeddings(s)) { const m = best(s, k); innerOf(s, k).matchAt = now(s) - (m ? 0 : MATCH_EVERY - 12); if (m) out = { eventId: 'nubilis', ctx: { pid: k.id, to: m.person.id } }; }
  if (!out && a && !waits(s, 'near') && !lisAtHome(s)) { const m = innerOf(s, a); out = { eventId: 'near_asks', ctx: m.asked === undefined ? { pid: a.id } : { pid: a.id, last: m.asked } }; m.asked = now(s); }
  if (out) s.flags.nearAt = now(s);
  return out;
}
const matchNow = (s: GameState, c: Ctx): Match | undefined => { const k = P(s, c); return k && marriageCandidates(s, k.id).find((m) => m.person.id === String(c.to)); };
const pctOf = (x: number) => `${Math.round(x * 100)}%`;
/** What the child would say, were it asked: fixed for the pair, so asking changes nothing but what you know. */
const willing = (k: Person, to: string) => steady(k.id, to, 'willing') > 0.4;

const EV: Record<string, EventDef> = {
  sponsa_loquitur: {
    id: 'sponsa_loquitur', image: '🕯', title: () => 'The Day Before the Wedding', valid: wed,
    text: (s, c) => { const w = P(s, c)!;
      return grownBride(s, w)
        ? `By custom you should not see her until tomorrow. But there is a closed litter in the lane, and ${shortName(w)} gets out of it by herself, puts back her cloak, and pays the bearers to wait. "I know," she says. "It is not usual. I have done this the usual way once, and I first saw him through a veil."\n\n${nameOf(w)} is ${age(s, w)}. She has run a house before this one, and is looking at your hall as if she were counting the lamps. "Your people and mine have talked of nothing but a dowry," she says, "and in all that time nobody has told either of us anything of use. I have until the bearers get bored. Is there something you wish to ask me, or something you wish to say?"`
        : `By custom you should not see her until tomorrow. But ${street(s, w) ? `${shortName(w)}'s aunt is at your door, with a cloak over her head, and in the lane behind her there is somebody under another cloak. "She wants to speak to you," the aunt says` : `${shortName(w)}'s old nurse is at your door, with a cloak over her head, and in the lane behind her there is a closed litter. "She wants to speak to you," the nurse says`}, "before it is done, and not after. I told her that it is not usual."\n\n${nameOf(w)} is ${age(s, w)}. She has bitten the skin beside one thumb, and is holding that hand inside the other. ${age(s, w) < 17 ? 'She has plainly got it by heart, and says it to the foot of your lamp-stand. "You have asked my family a great many questions about me," she says. "How I spin, and whether I have had the fever. I should like to be asked one."' : '"I will be short," she says. "You have asked my family a great many questions about me. I should like to be asked one."'}`; },
    options: [
      { label: 'Ask her whether she wishes for this marriage.', hint: () => 'Her opinion +8; you will know what she thinks', effect: (s, c) => { const w = P(s, c)!; keepInMind(s, w, 'asked her what she wished before the wedding', 8); s.pending.push({ eventId: 'nuptiae_meae', ctx: { pid: w.id, v: tellIndex(s, grownBride(s, w) ? 'vowsG' : 'vows', [0, 1, 2]), ...herWedding(s) } }); const x = brideMind(s, w); return fx.join(grownBride(s, w) ? BRIDE_GROWN[x === 'glad' ? 'glad' : 'duty'] : BRIDE[x], 'Her opinion +8'); } },
      { label: 'Tell her what she is marrying: your debts, your temper, your hopes.', hint: () => 'Her opinion +5; stress −3', effect: (s, c) => { const w = P(s, c)!; const pc = player(s); keepInMind(s, w, 'told her the truth about yourself before the wedding', 5); s.pending.push({ eventId: 'nuptiae_meae', ctx: { pid: w.id, v: tellIndex(s, grownBride(s, w) ? 'vowsG' : 'vows', [0, 1, 2]), ...herWedding(s) } }); return fx.join(`You tell her that ${has(pc, 'wrathful') ? 'you shout, and are sorry afterwards' : has(pc, 'lazy') ? 'you do not get up early' : has(pc, 'greedy') ? 'you count the spoons' : has(pc, 'ambitious') ? 'you want everything, and will be out a great deal' : 'you snore, and mean well'}. ${saysToFault(s, w)}`, 'her opinion +5', fx.stress(s, -3)); } },
      { label: 'Tell her that these things are settled between the houses.', hint: (s, c) => `Her opinion −8${P(s, c) && birthHouse(s, P(s, c)!) ? '; her father\'s house +3, when it hears' : ''}`, effect: (s, c) => { const w = P(s, c)!; keepInMind(s, w, 'told her that it was settled between the houses', -8); const h = birthHouse(s, w); if (h) addRelation(s, h.id, 3); s.pending.push({ eventId: 'nuptiae_meae', ctx: { pid: w.id, v: tellIndex(s, grownBride(s, w) ? 'vowsG' : 'vows', [0, 1, 2]), ...herWedding(s) } }); return `${grownBride(s, w) ? '"So they are," she says. "Well, it was a long way to come to be told that." She has not looked at the lamps again.' : '"Yes," she says. "I had heard that it was."'} ${!grownBride(s, w) && street(s, w) ? 'The two cloaks go' : 'The litter goes'} back down the lane. Her opinion −8${h ? ', her house +3' : ''}`; } },
    ],
  },
  nuptiae_meae: {
    id: 'nuptiae_meae', image: '💍', stage: (s, c) => ({ them: [String(c.pid)], kind: 'honour', set: 'wedding', rite: isChristian(s) && s.year >= 313 ? 'christian' : player(s).senator || s.flags.equestrian || houseHasMasks(s) ? 'noble' : 'plain', title: 'The wedding', place: s.player.inRome ? 'Rome' : 'Your house' }), title: (s, c) => (P(s, c) ? `You Marry ${shortName(P(s, c)!)}` : 'Your Wedding'), valid: wed,
    text: (s, c) => { const w = P(s, c)!; const xian = isChristian(s) && s.year >= 313; const want = wantOf(s, w) ?? WANTS[nextWant(s, w, 'wife') ?? lastWish(s, w)];
      const list = grownBride(s, w) ? GROWN_DAYS : GIRL_DAYS;
      return `${c.am ? COURTED_DAYS[(Number(c.v) || 0) % COURTED_DAYS.length]({ N: nameOf(w), x: xian }) : list[(Number(c.v) || 0) % list.length]({ N: nameOf(w), x: xian, st: street(s, w) })}${weddingLine(c)}\n\nNow the guests have gone, and the two of you sit by the hearth ${c.am ? 'with your shoes off' : 'like people waiting for a ship'}. You ask her what she hopes for. ${want.asks(s, w)}`; },
    options: [
      { label: 'Give her your word that she shall have it.', hint: (s) => `Her opinion +6. You have ${PROMISE / 12} years, until ${until(s)}; a word not kept costs ${-BROKEN} of her opinion, and a quarrel`, effect: (s, c) => { const w = P(s, c)!; tellIt(s, w); return promise(s, w); } },
      { label: 'Tell her that you will remember it.', hint: () => 'Her opinion +3; nothing is promised', effect: (s, c) => { const w = P(s, c)!; tellIt(s, w); keepInMind(s, w, 'sat up and listened on the night of the wedding', 3); return '"People say that," she says. But she has told you now, and will know. Her opinion +3'; } },
      { label: 'Tell her what you hope for.', hint: () => 'Stress −4; her opinion +2', effect: (s, c) => { const w = P(s, c)!; tellIt(s, w); keepInMind(s, w, 'told her your hopes on the night of the wedding', 2); return fx.join(`You talk until the fire is low: ${player(s).senator ? 'the offices, and what your father never got, and the men who are in the way' : `the name you mean to make, and what ${wasSlave(s, player(s).fatherId ?? '') || !humbleBorn(s) ? 'your father never had' : 'your people never had'}`}. She asks two questions, and they are both good ones`, 'her opinion +2', fx.stress(s, -4)); } },
      { label: 'Give her the keys, and say that the household is hers.', hint: (s) => `Her opinion +4; dignitas +1: it is ${humbleBorn(s) ? 'how a good house is begun' : 'what your grandfather did'}`, effect: (s, c) => { const w = P(s, c)!; tellIt(s, w); keepInMind(s, w, 'put the keys into her hand on the first night', 4); return fx.join(KEYS[tellIndex(s, 'keys', [0, 1, 2])], 'her opinion +4', fx.dignitas(s, 1)); } },
    ],
  },
  // the evening of the day on which it was done (R728)
  near_given: {
    id: 'near_given', image: '🕯', title: (s, c) => (P(s, c)?.gender === 'f' ? 'What She Had Asked For' : 'What He Had Asked For'),
    valid: (s, c) => !!P(s, c)?.alive && calmTime(s),
    text: (s, c) => { const p = P(s, c)!; return `${nameOf(p)} had wanted ${c.what}, and today you saw to it. ${GIVEN[c.k as Tie](p, String(c.what ?? '').length)}`; },
    options: [
      { label: 'Ask what was expected of you.', labelFn: (s, c) => `Ask ${P(s, c) ? him(P(s, c)!) : 'them'} what ${P(s, c) ? he(P(s, c)!) : 'they'} thought that you would say.`, hint: (s, c) => `${P(s, c) ? His(P(s, c)!) : 'Their'} opinion +2`,
        effect: (s, c) => { const p = P(s, c)!; keepInMind(s, p, `asked ${him(p)} what ${he(p)} had expected of you`, 2); return `"That you would forget," ${he(p)} says. "I had all of it ready, what I should say to you when you had." ${He(p)} seems a little sorry to lose it (${his(p)} opinion +2)`; } },
      { label: 'Say nothing, and make room on the bench.', hint: () => 'Stress −4', effect: (s, c) => { const p = P(s, c)!; return fx.join(`${He(p)} sits down. Nobody in the house asks you for anything until the lamp wants oil`, fx.stress(s, -4)); } },
      { label: 'Say that you should not have had to be asked.', hint: (s) => `Stress +1; ${s.people[s.playerId] ? 'it will be remembered: opinion +4' : ''}`, effect: (s, c) => { const p = P(s, c)!; keepInMind(s, p, `said that you should not have had to be asked`, 4); return fx.join(`"Yes," ${he(p)} says. ${He(p)} does not say it unkindly, and does not take it back either (${his(p)} opinion +4)`, fx.stress(s, 1)); } },
    ],
  },
  near_asks: {
    id: 'near_asks', image: '🗣', title: (s, c) => (P(s, c) ? where(s, P(s, c)!)[0] : 'Someone Near to You'),
    valid: (s, c) => { const p = P(s, c); return !!p?.alive && !!tieOf(s, p) && !!wantOf(s, p); },
    text: (s, c) => { const p = P(s, c)!; return `${c.last !== undefined && tieOf(s, p) === 'friend' && where(s, p)[0] === 'An Old Friend Asks' ? askedBefore(s, p, Number(c.last)) : where(s, p)[1]}\n\n${wantOf(s, p)!.asks(s, p)}`; },
    options: [
      { label: 'Do it.', labelFn: (s, c) => { const p = P(s, c), w = p && wantOf(s, p); return w?.give ? `${w.give.label(p!)}.` : 'Do it.'; }, hint: (s, c) => { const p = P(s, c), w = p && wantOf(s, p); return [w ? price(w) : '', `${p ? his(p) : 'their'} opinion +${MET}`].filter(Boolean).join('; '); },
        blocked: (s, c) => { const p = P(s, c), w = p && wantOf(s, p); return w ? canGive(s, w) : 'It has passed'; }, effect: (s, c) => { const p = P(s, c)!; innerOf(s, p).told = 1; return giveNow(s, p); } },
      { label: 'Give your word on it.', hint: (s, c) => { const p = P(s, c); const w = p ? his(p) : 'their'; return `${p ? His(p) : 'Their'} opinion +6. You have until ${until(s)}; a word not kept costs ${-BROKEN} of ${w} opinion, and a quarrel`; }, effect: (s, c) => promise(s, P(s, c)!) },
      { label: 'Say truthfully that you do not know when, or whether.', hint: (s, c) => `${P(s, c) ? His(P(s, c)!) : 'Their'} opinion −2; nothing is promised`, effect: (s, c) => { const p = P(s, c)!; innerOf(s, p).told = 1; addOpinion(p, -2, 'You could not say when'); return `${He(p)} nods. It is an answer, at any rate (${his(p)} opinion −2)`; } },
      { label: 'Laugh, and talk of something else.', hint: (s, c) => `${P(s, c) ? His(P(s, c)!) : 'Their'} opinion −9; ${P(s, c) ? he(P(s, c)!) : 'they'} will not ask again`, effect: (s, c) => { const p = P(s, c)!; const about = wantOf(s, p)!.about; settle(s, p, false); keepInMind(s, p, `laughed when ${he(p)} asked you for something`, -9); innerOf(s, p).feud = { at: now(s), about }; return `${He(p)} laughs too, a moment late (${his(p)} opinion −9)`; } },
    ],
  },
  near_quarrel: {
    id: 'near_quarrel', image: '🎭', title: (s, c) => (P(s, c) ? `You and ${tieOf(s, P(s, c)!) === 'mother' ? 'Your Mother' : nameOf(P(s, c)!)} Have It Out` : 'A Quarrel at Home'),
    valid: (s, c) => { const p = P(s, c); return !!p?.alive && !!tieOf(s, p) && !!mindOf(s, p).feud; },
    text: (s, c) => { const p = P(s, c)!; return FEUD_TEXT[tieOf(s, p)!](s, p, mindOf(s, p).feud!.about); },
    options: [
      { label: 'Say that you were wrong.', hint: (s) => `The quarrel ends; opinion +8; stress +${has(player(s), 'wrathful', 'ambitious') ? 6 : 3}`, effect: (s, c) => { const p = P(s, c)!; delete innerOf(s, p).feud; keepInMind(s, p, 'said that you had been wrong', 8); return fx.join(`It takes you three attempts. ${He(p)} lets you make all three, and then puts something on your plate`, `${his(p)} opinion +8`, fx.stress(s, has(player(s), 'wrathful', 'ambitious') ? 6 : 3)); } },
      { label: 'Send a gift, and say nothing.', labelFn: (s, c) => { const p = P(s, c); return p && tieOf(s, p) ? `Send ${him(p)} something costly, and say nothing.` : 'Send a gift, and say nothing.'; }, hint: (s, c) => { const p = P(s, c); const t = (p && tieOf(s, p)) || 'wife'; return `−${den(PEACE[t])}; opinion +3; 50% the quarrel ends there, otherwise it goes on`; },
        blocked: (s, c) => { const p = P(s, c); const t = (p && tieOf(s, p)) || 'wife'; return s.player.money < PEACE[t] ? `You need ${den(PEACE[t])}` : null; },
        effect: (s, c) => { const p = P(s, c)!; const cost = PEACE[tieOf(s, p)!]; const m = innerOf(s, p); addOpinion(p, 3, 'You sent a gift after the quarrel'); const over = fx.roll(s, 0.5); if (over) delete m.feud; else m.feud!.had = 1; return fx.join(over ? `${He(p)} wears it, or uses it, and it is over` : `It is thanked for, and put away in a chest. It is not over`, fx.money(s, -cost), `${his(p)} opinion +3`); } },
      { label: 'Stand your ground. You had your reasons.', hint: () => 'Opinion −6; stress −2; the quarrel goes on', effect: (s, c) => { const p = P(s, c)!; innerOf(s, p).feud!.had = 1; keepInMind(s, p, 'would not say that you had been wrong', -6); return fx.join(`You give them, in order, like a speech. They are good reasons. ${He(p)} has gone before the last one`, `${his(p)} opinion −6`, fx.stress(s, -2)); } },
    ],
  },
  nubilis: {
    id: 'nubilis', image: '💍', title: (s, c) => { const k = P(s, c); return !k ? 'Of an Age to Marry' : age(s, k) >= (f(k) ? 23 : 28) ? `${nameOf(k)} Is Still Not Married` : `${nameOf(k)} Is of an Age to Marry`; },
    valid: (s, c) => { const k = P(s, c); return !!k?.alive && ofAge(s, k) && !!matchNow(s, c); },
    text: (s, c) => { const k = P(s, c)!, m = matchNow(s, c)!, w = wifeNow(s); const say = w && mindOf(s, w).had?.includes('match') && f(k);
      return `${nameOf(k)} is ${age(s, k)}. ${unwed(s, k)} ${w ? `${nameOf(w)} has been to see the ${gentes(m.familyName)}. "${shortName(m.person)}," she says. "${age(s, m.person)}, sound teeth, and ${stat(m.person, 'learning') >= 10 ? 'reads' : stat(m.person, 'stewardship') >= 10 ? 'can keep accounts' : has(m.person, 'honest') ? 'does not lie' : 'a good laugh'}. ${HER_WORD[Math.min(HER_WORD.length - 1, Math.max(0, Math.floor((age(s, k) - (f(k) ? WED_AGE : 20)) / 4)))]}"${say ? ' You promised her a say in this, and she is having it.' : ''}` : `A friend of the ${gentes(m.familyName)} lets fall, in the baths, that ${shortName(m.person)} is ${age(s, m.person)} and not promised to anyone.`}`; },
    options: [
      { label: 'Send to them.', labelFn: (s, c) => { const m = matchNow(s, c); return m ? `Send to the ${gentes(m.familyName)} for ${shortName(m.person)}.` : 'Send to them.'; },
        hint: (s, c) => { const k = P(s, c), m = matchNow(s, c); return m && k ? `${pctOf(m.acceptChance)} they agree: the houses are joined (their house +30)${f(k) ? `; her dowry costs ${den(Math.round(Math.max(1000, s.player.money * 0.05)))}` : `; the dowry brings ${den(m.dowry)}`}. Otherwise their house −3` : 'They have answered already'; },
        effect: (s, c) => { const k = P(s, c)!; const ask = willing(k, String(c.to)); const r = proposeMarriage(s, k.id, String(c.to)); if (!r.ok) return r.text; const v = ask ? 4 : -8; keepInMind(s, k, ask ? `found ${him(k)} a good match` : `married ${him(k)} off without asking`, v); return fx.join(r.text, ask ? `${nameOf(k)} seems content with it (${his(k)} opinion +4)` : `${nameOf(k)} hears of it from the slaves (${his(k)} opinion −8)`); } },
      { label: 'Ask the one who would have to live with it.', labelFn: (s, c) => (P(s, c) ? `Ask ${nameOf(P(s, c)!)} first.` : 'Ask first.'), hint: (s, c) => `${P(s, c) ? His(P(s, c)!) : 'Their'} opinion +6; if the answer is yes you send to them (${pctOf(matchNow(s, c)?.acceptChance ?? 0.5)} they agree), and if it is no you do not`,
        effect: (s, c) => { const k = P(s, c)!; keepInMind(s, k, `asked ${him(k)} before you sent to anyone`, 6); if (!willing(k, String(c.to))) return `${nameOf(k)} thinks about it for longer than you expected, and says no, and gives a reason, and it is not a foolish one. You let the matter drop (${his(k)} opinion +6)`; const r = proposeMarriage(s, k.id, String(c.to)); return fx.join(`${nameOf(k)} goes red, and says that one could do worse (${his(k)} opinion +6)`, r.text); } },
      { label: 'Not yet.', hint: () => `It will come up again in ${MATCH_EVERY / 12} years, or whenever you like in the Family rooms`, effect: (s, c) => { const k = P(s, c)!; return f(k) ? `${nameOf(k)} goes on pinning up other girls' hair.` : `${nameOf(k)} receives the news calmly.`; } },
    ],
  },
  amicus_mortuus: {
    id: 'amicus_mortuus', image: '⚱', title: (_s, c) => `${String(c.name ?? 'Your Friend')} Is Dead`, valid: (s, c) => c.to === undefined || c.to === s.playerId,
    text: (s, c) => { const y = Number(c.years ?? 0); const p = P(s, c); const away = !s.player.inRome;
      return `${away ? 'The letter is in a hand you do not know, so you know before you have opened it.' : 'His door is standing open, and there is a branch of cypress over it.'} ${String(c.name)} has died${String(c.cause ?? '')}${p ? `, at ${age(s, p)}` : ''}.\n\n${Number(c.boy) ? 'You have known him since you were both small enough to be beaten for the same crime.' : y >= 2 ? `He was ${Number(c.house) ? 'a sworn friend of your house' : 'your sworn friend'} for ${y} years.` : 'You had only lately given each other your hands.'}${c.why && !Number(c.boy) ? ` It began like this: ${String(c.why)}.` : ''}${c.kept ? ` He used to bring one thing up, when he had been drinking: ${String(c.kept).replace(/^(.*?): you/, 'how in $1 you')}.` : ''}\n\nYou keep turning round to tell him about it.`; },
    options: [
      { label: 'Walk behind the bier, and speak if they ask you.', labelFn: (s) => (s.player.inRome ? 'Walk behind the bier, and speak if they ask you.' : 'Write to his house, and say what he was.'), hint: () => 'Stress +4; dignitas +1; his house +8', effect: (s, c) => { const p = P(s, c); if (p) addRelation(s, p.familyId, 8); return fx.join(s.player.inRome ? (['They ask you. You had something ready, and say something else', 'You tell the story of the borrowed mule. His brother laughs, and then he cannot stop, and has to be held up', 'You say that he paid what he owed and came when he was sent for. People nod. It is not said of many'][Math.abs(s.year) % 3]) : 'It is the shortest letter you ever wrote, and takes you two days', fx.stress(s, 4), fx.dignitas(s, 1), 'his house +8'); } },
      { label: 'Stay in, and see nobody.', hint: () => 'Stress +2; popularity −1', effect: (s) => fx.join('In the spring you find one of his sandals behind a couch', fx.stress(s, 2), fx.popularity(s, -1)) },
      { label: 'Go to his son.', labelFn: (s, c) => (s.people[String(c.son)] ? `Go to his son ${s.people[String(c.son)].praenomen}, and tell him that he has a friend.` : 'Go to his son.'), hint: () => 'Stress +4; his son\'s opinion +25, his house +10', hidden: (s, c) => !s.people[String(c.son)]?.alive, blocked: (s, c) => (s.people[String(c.son)]?.alive ? null : 'He left no son'),
        effect: (s, c) => { const k = s.people[String(c.son)]; keepInMind(s, k, 'came to him on the day his father died', 25); addRelation(s, k.familyId, 10); return fx.join(`He has his father's way of standing. You had not been ready for that`, fx.stress(s, 4), 'his opinion +25, his house +10'); } },
    ],
  },
};
Object.assign(EVENTS, EV);
/** When every wish has been had: the one that was asked longest ago of all that fit her still. */
const lastWish = (s: GameState, p: Person): string => (['read_aloud', 'theatre', 'shrine'].find((id) => WANTS[id].fits(s, p) && !mindOf(s, p).had?.includes(id)) ?? 'shrine');
function tellIt(s: GameState, p: Person): void {
  const m = innerOf(s, p);
  if (!m.want) { const id = nextWant(s, p, tieOf(s, p) ?? 'wife') ?? lastWish(s, p); m.want = id; m.since = now(s); }
  m.told = 1;
}

// ——— on their page: talk, counsel, a present, what was asked, a promise, peace ———
const TALK_EVERY = 3, COUNSEL_EVERY = 6, GIFT_EVERY = 12;
/** On your side: fond, something of hers granted, and no quarrel. She is worth asking twice as often. */
export const allied = (s: GameState, p: Person): boolean => p.opinion >= 50 && (mindOf(s, p).had?.length ?? 0) > 0 && !mindOf(s, p).feud;
const everyone = (s: GameState): Person[] => [wifeNow(s), motherNow(s), ...childrenNow(s).filter((k) => age(s, k) >= 7), ...friendsNow(s)].filter((p): p is Person => !!p);
const ROLE: Record<Tie, (p: Person) => string> = { wife: () => 'your wife', child: (p) => (f(p) ? 'your daughter' : 'your son'), friend: () => 'your friend', mother: () => 'your mother' };
const soon = (s: GameState, last: number | undefined, every: number, p: Person): string | undefined => { const left = every - (now(s) - (last ?? -99)); return left > 0 ? `You did so lately; ${he(p)} would wonder what you wanted. In ${left} month${left > 1 ? 's' : ''}.` : undefined; };
const opts = (s: GameState, list: Person[], detail: (p: Person) => string, why: (p: Person) => string | undefined = () => undefined) => list.map((p) => ({ value: p.id, label: shortName(p), detail: `${ROLE[tieOf(s, p)!](p)}. ${detail(p)}`.replace(/^./, (x) => x.toUpperCase()), disabled: p.exiled ? `${He(p)} is in exile.` : why(p) }));

const TALK: Record<'wife' | 'boy' | 'grown' | 'friend' | 'mother', ((s: GameState, p: Person) => string | undefined)[]> = {
  wife: [
    (s, p) => (saidLines(s, p)[0]?.v < 0 ? `She lets you talk. Then she says: "I have not forgotten, you know." She does not say what, and you do not ask. ${saidLines(s, p)[0].text}` : undefined),
    (s) => (s.player.candidacy ? '"You are saying their names in your sleep," she tells you. "The voters. Last night you promised a fuller a bridge."' : undefined),
    (s) => (s.player.trial ? '"Eat," she says. "They cannot condemn you before the Kalends. Eat."' : undefined),
    (s) => (s.player.stress >= 60 ? 'She takes the tablets out of your hand without a word, and shuts them, and puts them where you cannot see them.' : undefined),
    (s) => (s.player.money < 0 ? '"I have looked at what we owe," she says. "I can read a column of figures. I only want you to know that I know."' : undefined),
    (s) => (childrenNow(s).length ? 'You talk about the children until the oil gives out, and neither of you says a word about the Senate.' : undefined),
    () => 'She tells you what the baker\'s wife said to the priest\'s wife. It takes some time. You find that you want to know how it ends.',
    (_s, p) => `You ask her what she was like as a girl. "Worse," says ${nameOf(p)}.`,
    () => 'She has been reading the letters you leave about. "You are kinder on paper," she says, and hands them back to you in order.',
    () => 'She has heard from the fuller\'s wife that you were seen laughing in the street. She would like to know what it was about, and it takes you the whole of supper to remember.',
    () => 'She tells you which of your friends she can stand. It is a short list, and she goes over it twice to be fair.',
  ],
  boy: [
    () => 'You are shown a scab, a dead beetle and a drawing of a horse, or it may be of you.',
    (s) => isFreedman(s) ? '"Why is he a slave?" You say that you were one. You are looked at for some time. "But you came back," you are told.' : '"Why is he a slave?" You give the answer that your father gave you. It does not sound any better.',
    (s) => (ownTriumphs(s) > 0 ? 'You are asked to tell the battle again, with the part that you left out the last time.' : undefined),
    () => 'You hear the whole of today\'s lesson, from the beginning, with one breath between the two halves of it.',
  ],
  grown: [
    (_s, p) => (p.opinion < 0 ? `"Yes, Father," says ${nameOf(p)}, at each place where an answer is wanted.` : undefined),
    (_s, p) => `${nameOf(p)} disagrees with you about the Greeks, politely, and then less politely, and you both enjoy it.`,
    (s) => (player(s).senator ? 'You are asked what you would have done differently. You start with something small.' : undefined),
    () => 'You walk as far as the river and back. Not much is said. It is a good walk.',
  ],
  mother: [
    (s) => (s.player.trial ? '"Your grandfather was tried twice," she says. "He wore the same tunic both times, and he would not let me wash it. Wear the old one."' : undefined),
    (s) => (s.player.candidacy ? '"The butcher\'s wife asked me what you would do for the quarter," she says. "I said that you would do more than you say, because you say so little to me."' : undefined),
    (s) => (s.player.stress >= 60 ? 'She looks at you, and sends out for a hen, and does not say what the hen is for.' : undefined),
    (s) => (childrenNow(s).length ? 'She tells you what you were like at that age. The children have come in to listen. It is worse than you remembered.' : undefined),
    (s) => (player(s).senator ? '"I saw you go by with the other senators," she says. "You were the only one who was not looking at his own feet. Your father looked at his feet."' : undefined),
    () => 'She has kept a story about your aunt until you had time for it. You have time for about half.',
    () => 'She goes through the dead of the street, one door after another, and what each of them died of. She is very cheerful.',
  ],
  friend: [
    (s) => (s.player.trial ? '"I shall be on your bench," he says, "in black, looking like a widow. I have practised."' : undefined),
    (s) => (s.player.candidacy ? 'He has a list of the men who will tell you that they are voting for you. He has marked the ones who will.' : undefined),
    () => 'He tells the story of the innkeeper at Capua. You have heard it nine times, and it has got better.',
    () => 'You say things about the great men of the city that neither of you would say in front of a lamp.',
    () => 'He asks how you are, and waits, until you have to tell him.',
  ],
};
/** What you hear from them that is worth knowing: always true, and drawn from what stands in the state. */
function counselOf(s: GameState, p: Person): string {
  const out: string[] = [];
  const pc = player(s);
  const r = rivals(s)[0];
  if (r && s.families[r.famId]) out.push(`"The ${gentes(s.families[r.famId].nomen)} are ${planVerb(s, r.plan)}. ${r.progress >= 70 ? 'They are nearly there. I would not wait' : r.progress >= 35 ? 'They are about half way' : 'It is only talk as yet, but it is their talk'}."`);
  const thief = (s.player.household ?? []).find((x) => (x as { thief?: boolean }).thief);
  if (thief) out.push(`"${thief.name} has new shoes. Look at his accounts. I say no more."`);
  const men = Object.values(s.people).filter((x) => x.alive && x.senator && !x.exiled && x.familyId !== s.playerFamilyId && x.dignitas > 80);
  const foe = men.slice().sort((a, b) => a.opinion - b.opinion)[0], well = men.slice().sort((a, b) => b.opinion - a.opinion || b.dignitas - a.dignitas)[0];
  if (foe && foe.opinion < -15) out.push(`"Of all the great men, the one who truly dislikes you is ${shortName(foe)}. He smiles too much when you are named."`);
  if (well && well.opinion > 10) out.push(`"${shortName(well)} is not only being polite, as you think. He likes you. Use it, or at least answer his letters."`);
  if (s.player.candidacy) { const k = s.player.popularity; out.push(k >= 45 ? '"They know your face in the Subura. Ask the rich for their votes; the poor have made up their minds."' : '"Nobody in the bakeries has an opinion about you. That is worse than a bad one. Give them something to look at."'); }
  const k = childrenNow(s).find((x) => ofAge(s, x));
  if (k && k.id !== p.id) { const m = best(s, k); if (m) out.push(`"For ${nameOf(k)}, I would look at the ${gentes(m.familyName)}. They would say yes, more likely than not."`); }
  if (s.player.stress >= 65) out.push('"You are not well. Everyone can see it, and some of them are pleased. Go away for a month."');
  if (s.player.money < 0) out.push('"Sell something. A man who owes money is asked for favours by people whom he cannot refuse."');
  if (!out.length) out.push(pc.dignitas > 200 ? '"You have no enemy who matters this year. Do not go and find one."' : '"They do not talk about you at the baths, for good or ill. You have time."');
  return out[Math.floor(steady(p.id, now(s), 'counsel') * out.length)];
}
/** The mother's line about the dead of the street, which only the first of the mothers would say so cheerfully. */
const OF_THE_DEAD = 6;
const talkLine = (s: GameState, p: Person): string => {
  const tie = tieOf(s, p)!, hers = tie === 'mother' ? herLine(s, p) : '';
  if (hers) return hers;
  const kind = tie === 'wife' ? 'wife' : tie === 'friend' ? 'friend' : tie === 'mother' ? 'mother' : age(s, p) < 14 ? 'boy' : 'grown';
  const list = TALK[kind].map((x) => x(s, p)), ways = tie === 'mother' ? herWays(s, p) : [];
  if (ways.length) { list[OF_THE_DEAD] = undefined; list.push(...ways); } // she has a manner of her own
  return list[tellIndex(s, `talk_${kind}`, list.map((x, i) => (x ? i : -1)).filter((i) => i >= 0))] ?? '';
};
const home = (s: GameState): string | null => (player(s).exiled ? exileBar(s) : !s.player.inRome ? 'You are far from home.' : null);
const shown = (list: (s: GameState) => Person[]) => (s: GameState): boolean => !isWard(s) && !s.player.soldier && list(s).length > 0;
const wishing = (s: GameState) => everyone(s).filter((p) => !p.exiled && mindOf(s, p).told && wantOf(s, p));
const estranged = (s: GameState) => everyone(s).filter((p) => mindOf(s, p).feud);
const giftCost = (s: GameState) => 200 + 100 * Math.min(8, Math.floor(player(s).dignitas / 40));

/** What the button says on the person's own page. */
export function nearName(id: string, p: Person): string | undefined {
  const x: Record<string, string> = { near_talk: `Talk with ${him(p)}`, near_counsel: `Ask ${his(p)} counsel`, near_gift: `Give ${him(p)} a present`, near_grant: `Give ${him(p)} what ${he(p)} asked for`, near_promise: `Give ${him(p)} your word`, near_peace: `Make peace with ${him(p)}` };
  return x[id];
}
/** The first talks with each of them are scenes (engine/sessions.ts, which reads this file and so gives itself in here). */
let firstTalk: ((s: GameState, p: Person, tail: string) => boolean) | undefined;
export const satWithFirst = (f: NonNullable<typeof firstTalk>): void => { firstTalk = f; };
export const NEAR_ACTIONS: ActionDef[] = [
  { id: 'near_talk', name: 'Talk With One of Yours', category: 'social', desc: 'An evening with your wife, your mother, a child or a sworn friend, and nothing on the table but the lamp. You may learn what is wished for.',
    visible: shown(everyone), blocked: home,
    arg: { kind: 'person', label: 'With whom?', options: (s) => opts(s, everyone(s), (p) => `Opinion +3; stress −3${mindOf(s, p).want && !mindOf(s, p).told ? `. There is something ${he(p)} has not said` : ''}`, (p) => soon(s, mindOf(s, p).talk, TALK_EVERY, p)) },
    run: (s, arg) => { const p = s.people[String(arg)], m = innerOf(s, p); m.talk = now(s); addOpinion(p, 3, 'You sat and talked'); const w = wantOf(s, p); const line = w && !m.told ? w.asks(s, p) : talkLine(s, p); if (w && !m.told) m.told = 1; const out = fx.join(line, `${his(p)} opinion +3`, fx.stress(s, -3)); firstTalk?.(s, p, out); return out; } },
  { id: 'near_counsel', name: 'Ask One of Yours for Counsel', category: 'social', desc: 'Your wife, your mother, a grown child or a sworn friend hears what is not said to you. What they tell you is true, and somebody wants you to know it.',
    visible: shown((s) => everyone(s).filter((p) => age(s, p) >= 16)), blocked: home,
    arg: { kind: 'person', label: 'Whom will you ask?', options: (s) => opts(s, everyone(s).filter((p) => age(s, p) >= 16), (p) => `Opinion +2, and one true thing about your affairs${allied(s, p) ? '. On your side, and can be asked twice as often' : ''}`, (p) => (mindOf(s, p).feud ? `There is a quarrel between you. ${He(p)} says that you have never needed advice before.` : soon(s, mindOf(s, p).counsel, allied(s, p) ? COUNSEL_EVERY / 2 : COUNSEL_EVERY, p))) },
    run: (s, arg) => { const p = s.people[String(arg)]; innerOf(s, p).counsel = now(s); addOpinion(p, 2, 'You asked for counsel'); return fx.join(counselOf(s, p), `${his(p)} opinion +2`); } },
  { id: 'near_gift', name: 'Give One of Yours a Present', category: 'social', desc: 'Something chosen by you, and not by your steward.', cost: giftCost,
    visible: shown(everyone), blocked: (s) => home(s) ?? (s.player.money < giftCost(s) ? `You need ${den(giftCost(s))}.` : null),
    arg: { kind: 'person', label: 'For whom?', options: (s) => opts(s, everyone(s), (p) => `Opinion +${has(p, 'greedy') ? 9 : 6}`, (p) => soon(s, mindOf(s, p).gift, GIFT_EVERY, p)) },
    run: (s, arg) => { const p = s.people[String(arg)], tie = tieOf(s, p)!; innerOf(s, p).gift = now(s); const v = has(p, 'greedy') ? 9 : 6; const what = tie === 'wife' ? ['a pair of pearls that do not match, which she prefers', 'a green glass flask from Sidon', 'a cloak the colour of the sea in winter'] : tie === 'child' && age(s, p) < 14 ? ['a wooden horse on wheels', 'a set of knucklebones in real ivory', 'a small bronze boat that floats'] : tie === 'mother' ? ['a shawl from Patavium, which she says is too good to wear', 'a lamp with a proper wick', 'a jar of the honey she had as a girl'] : ['a ring with a cut stone', 'a roll of verses in a good hand', 'a knife with a bone handle']; const g = what[Math.floor(steady(p.id, now(s), 'gift') * what.length)]; keepInMind(s, p, `gave ${him(p)} ${g.replace(/, which.*/, '')}`, v); return fx.join(`You give ${him(p)} ${g}`, fx.money(s, -giftCost(s)), `${his(p)} opinion +${v}`); } },
  { id: 'near_grant', name: 'Give What Was Asked of You', category: 'social', desc: 'One of yours has told you what is wished for. Do it.',
    visible: shown((s) => wishing(s).filter((p) => wantOf(s, p)!.give)), blocked: home,
    arg: { kind: 'person', label: 'Whose wish?', options: (s) => opts(s, wishing(s).filter((p) => wantOf(s, p)!.give), (p) => { const w = wantOf(s, p)!; return [`${w.give!.label(p)}`, price(w), `opinion +${MET + (mindOf(s, p).by !== undefined ? 4 : 0)}`].filter(Boolean).join('; '); }, (p) => canGive(s, wantOf(s, p)!) ?? undefined) },
    run: (s, arg) => { const p = s.people[String(arg)], w = wantOf(s, p)!, what = w.page(s, p), k = tieOf(s, p)!, out = giveNow(s, p); s.pending.push({ eventId: 'near_given', ctx: { pid: p.id, what, k } }); return out; } },
  { id: 'near_promise', name: 'Give Your Word to One of Yours', category: 'social', ap: 0, desc: `Promise what was asked. You have ${PROMISE / 12} years; a word not kept is a quarrel.`,
    visible: shown((s) => wishing(s).filter((p) => mindOf(s, p).by === undefined)), blocked: home,
    arg: { kind: 'person', label: 'To whom?', options: (s) => opts(s, wishing(s).filter((p) => mindOf(s, p).by === undefined), (p) => `${He(p)} wants ${wantOf(s, p)!.page(s, p)}. Opinion +6 now; −${-BROKEN} if it is not done by ${until(s)}`) },
    run: (s, arg) => promise(s, s.people[String(arg)]) },
  { id: 'near_peace', name: 'Make Peace With One of Yours', category: 'social', desc: 'Go and say that you were wrong. It is best done standing.',
    visible: shown(estranged), blocked: home,
    arg: { kind: 'person', label: 'With whom?', options: (s) => opts(s, estranged(s), (p) => `The quarrel is about ${mindOf(s, p).feud!.about}. It ends; opinion +8; stress +3`) },
    run: (s, arg) => { const p = s.people[String(arg)]; delete innerOf(s, p).feud; keepInMind(s, p, 'came to make peace', 8); return fx.join(`${He(p)} hears you to the end. "Well," ${he(p)} says. "Sit down, then."`, `${his(p)} opinion +8`, fx.stress(s, 3)); } },
];
ACTIONS.push(...NEAR_ACTIONS);

/** What the page shows of a near person's mind: the wish, the promise, the quarrel, and what is remembered. */
export function nearLines(s: GameState, p: Person): { head: string; lines: string[]; said: { text: string; v: number }[] } | undefined {
  const tie = tieOf(s, p);
  if (!tie || isWard(s)) return undefined;
  const m: Inner = mindOf(s, p), w = wantOf(s, p), lines: string[] = [];
  if (w && m.told) lines.push(`${He(p)} wants ${w.page(s, p)}.${m.by !== undefined ? ` You gave your word: ${m.by - now(s)} months are left.` : ''}${!w.give ? ' Only the years can bring it.' : ''}`);
  else if (w) lines.push(`There is something ${he(p)} wants, and has not told you. Talk with ${him(p)}.`);
  else if (m.had?.length) lines.push(`${He(p)} has asked nothing more of you.`);
  if (m.feud) lines.push(`There is a quarrel between you, about ${m.feud.about}.`);
  else if (allied(s, p)) lines.push(`${He(p)} is on your side, and lets it be known.`);
  if (m.by === undefined && (m.lost?.length ?? 0) > 0 && !m.feud) lines.push(`${He(p)} no longer speaks of ${WANTS[m.lost![m.lost!.length - 1]]?.about ?? 'it'}.`);
  return { head: tie === 'friend' ? 'Between the two of you' : `What ${he(p)} carries about you`, lines, said: saidLines(s, p).slice(0, 5) };
}
