// The words of a great house, and what stands in their place for a man who has none (R541c). Most scenes were written
// for a house with an atrium, a steward and a litter. Told of a man in one room over a dyer's, the steward becomes the
// neighbour who puts his head in, and the callers wait at the door. engine/house.ts says what he lacks. A leaf module.
import type { Swap } from './datedThings';

export type Lack = 'atrium' | 'rooms' | 'steward' | 'slaves' | 'freedman' | 'secretary' | 'cook' | 'litter' | 'land' | 'clients';

/** Any word here in a text sends it through the lists below (one quick test for every line the game shows). */
export const HOUSE_NAMED = /\b(?:atrium|peristyle|stewards?|door-?keeper|porter|nomenclator|litter|secretary|bailiff|slaves?|freedm[ae]n|clients|cook|estates|stair|third floor|your (?:hall|villa|garden)|courtyard|stables?)\b/;

/** A quick test for the lines below. */
export const FATHER_NAMED = /\b[Yy]our (?:grand)?(?:father|mother|brother)\b/;
/** Lines that give a man a father or a grandfather at Rome, told of one whose people never saw the city. */
export const NO_FOREBEARS: Swap[] = [
  [/a case for it from your grandfather's time\b/g, 'a case for it from the last war'],
  [/\byour father had two years of it back, and showed people the coins\b/g, 'the baker had two years of it back once, and showed people the coins'],
  [/\band your grandfather ate with them\b/g, 'and the old owner ate with them'],
  [/\bas far as your grandfather's beauty\b/g, 'as far as the beauty of your people'],
  [/\bfrom under your father's floor\b/g, 'from under your own floor'],
  [/\bthan there were in your father's time\b/g, 'than there were ten years ago'],
  [/\bof a town that your grandfather once did a favour\b/g, 'of a town where you once did somebody a favour'],
  [/\bthat you were of their tribe, or your father was\b/g, 'that you were a man from outside Rome yourself'],
  [/\bwhat your grandfather would have said\b/g, 'what a farmer would have said'],
  [/\ba consular who owes your father a favour\b/g, 'a consular who owes you a favour'],
  [/\byour grandfather, a mule, and an election\b/g, 'your village, a mule, and an election'],
  [/\bYour father said a Roman's word is his whole estate\b/g, "They say a Roman's word is his whole estate"],
  [/\bYour father used to say that a man\b/g, 'There is a saying that a man'],
];
/** Lines in which one of his family speaks or has a cloak to mend, told when there is no such person. */
export const KIN_DEAD: Record<'father' | 'mother' | 'brother', Swap[]> = {
  father: [
    [/\band your father does not hold his tongue\b/g, 'and the old men of your house do not hold their tongues'],
    [/\bYour father says that it is a mercy\b/g, 'Your friends say that it is a mercy'],
    [/\byou have been told by your father who he is\b/g, 'you have been told by several people who he is'],
  ],
  mother: [
    [/\bYour mother has let you know that\b/g, 'Your old nurse has let you know that'],
    [/\bYour mother has asked the bishop\b/g, 'Your old nurse has asked the bishop'],
  ],
  brother: [[/\bthat your brother's cloak wants mending\b/g, 'that your winter cloak wants mending']],
};

/** "Your X" and "your X" at once. */
const yours = (what: string, to: string): Swap[] => [[new RegExp(`\\bYour ${what}\\b`, 'g'), to.charAt(0).toUpperCase() + to.slice(1)], [new RegExp(`\\byour ${what}\\b`, 'g'), to]];

/** In this order: what a tenement lacks as well as an atrium is said first. */
export const HOUSE_SWAPS: { lack: Lack; swaps: Swap[] }[] = [
  // ——— the hall ———
  { lack: 'rooms', swaps: [
    [/\b(is|are) back in your atrium\b/g, '$1 back at your door'],
    [/\bYour atrium is (crowded|busy) at dawn, a few dozen togas\b/g, 'The stair to your door is $1 at dawn, a few dozen togas'],
    [/\bYour atrium is crowded at dawn; the line runs out into the street\b/g, 'The stair to your door is crowded at dawn; the line runs down into the street'],
    [/\bwait in your atrium at dawn\b/g, 'wait on the stair at dawn'],
    [/\b(waits?|waiting|waited|stands?|standing|crowded) (among the clients |with [\w ]{1,30} )?in your atrium\b/g, '$1 $2at your door'],
    [/\bin your atrium\b/g, 'in your room'], [/\binto your atrium\b/g, 'into your room'], [/\bto your atrium\b/g, 'to your door'], [/\bfrom your atrium\b/g, 'from your window'],
    ...yours('atrium', 'your room'),
    [/\bin your (?:own )?hall\b/g, 'in your room'], [/\byour (?:own )?hall\b/g, 'your room'],
  ] },
  { lack: 'atrium', swaps: [
    [/\b(is|are) back in your atrium\b/g, '$1 back at your door'],
    [/\bYour atrium is (crowded|busy) at dawn\b/g, 'The street before your door is $1 at dawn'],
    [/; the line runs out into the street\b/g, '; the line runs round the corner'],
    [/\bwait in your atrium at dawn\b/g, 'wait at your door at dawn'],
    [/\b(waits?|waiting|waited|stands?|standing) (among the clients |with [\w ]{1,30} )?in your atrium\b/g, '$1 $2in your front room'],
    [/\bin your atrium\b/g, 'in your front room'], [/\binto your atrium\b/g, 'into your front room'], [/\bto your atrium\b/g, 'to your door'], [/\bfrom your atrium\b/g, 'from your window'],
    ...yours('atrium', 'your front room'),
    [/\bmoved your bed into the atrium\b/g, 'moved your bed to the door'],
    [/\bmasks in the atrium\b/g, 'masks in the great houses'],
    [/\bthe roof of the atrium has been mended\b/g, 'the roof has been mended'],
    [/\bOthers in the atrium saw it\b/g, 'Others at the door saw it'],
    [/\bthe clients in the atrium\b/g, 'the people at the door'], [/\bThe atrium is full of\b/g, 'The street door is thick with'],
    [/\bcomes to the atrium\b/g, 'comes to the door'], [/\bcome to the atrium\b/g, 'come to the door'],
    [/\bmore women than men in the atrium\b/g, 'more women than men on the pavement'],
    [/\bWhen the atrium is empty\b/g, 'When the callers have gone'],
    [/\bshrine to ([^.]{1,40}) in the atrium\b/g, 'shrine to $1 in the corner'],
    [/\byour peristyle is open to the sky\b/g, 'your new porch is open to the sky'], [/\byour (?:peristyle|courtyard)\b/g, 'the yard'],
    [/\bin your stable yard\b/g, 'in the yard of the inn'], [/\b(to|in) your stables?\b/g, '$1 the stable at the corner'],
    [/\byour own garden\b|\byour garden\b/g, 'the yard'], [/\bgoing out by the garden\b/g, 'going out by the back'], [/\bGo out by the garden\b/g, 'Go out by the back'],
    [/\bin your hall\b/g, 'in your front room'], [/\byour (?:own )?hall\b/g, 'your front room'],
    [/\bacross the court\b/g, 'across the yard'],
    // who opens the door
    [/\bYour (?:own )?(?:door-?keeper|porter) has (orders|been)\b/g, 'The man at the street door has $1'],
    [/\byour (?:own )?(?:door-?keeper|porter)'s nose\b/g, 'the neighbour\'s nose'],
    ...yours('own door-?keeper', 'the man at your own street door'), ...yours('(?:door-?keeper|porter)', 'the man at the street door'),
    [/\byour nomenclator whispers names as fast as he can\b/g, 'a friend at your elbow whispers names as fast as he can'],
    [/\bYour nomenclator brings one of them forward\b/g, 'One of them comes forward'], ...yours('nomenclator', 'the friend at your elbow'),
  ] },
  { lack: 'litter', swaps: [
    [/\b(sees|see|saw) your litter\b/g, '$1 you'], [/\bbehind your litter\b/g, 'behind you'], [/\bwhen your litter (goes|went|passes) by\b/g, 'when you go by'],
    [/\bYour litter is never\b/g, 'You are never'], [/\bstones at your litter\b/g, 'stones at you'],
    [/\bare in your litter before\b/g, 'are in a hired chair before'], [/\bin your litter\b/g, 'in a hired chair'], ...yours('litter', 'your hired chair'),
  ] },
  { lack: 'cook', swaps: [
    [/\bGo to bed, and give the cook the day\b/g, 'Go to bed, and eat nothing all day'],
    [/\bopinion of your cook\b/g, 'opinion of your cooking'], [/\bYou give your cook a long holiday\b/g, 'You let the fire go out, and eat plain'],
    [/\bpraise your cook, your couches\b/g, 'praise your dinner, your lamp'], ...yours('cook', 'the cook at the corner'),
  ] },
  { lack: 'secretary', swaps: [
    [/\blook your secretary in the eye; he copied\b/g, 'look the copyist in the eye; he copied'], ...yours('own secretary', 'your own copyist'), [/\bYour secretary\b/g, 'The copyist'], [/(?<!becomes |him |lose )\byour secretary\b/g, 'the copyist'],
  ] },
  // ——— who serves him ———
  { lack: 'steward', swaps: [
    [/\byour (?:own )?steward's accounts\b/g, 'your own accounts'], [/\bYour (?:own )?steward's accounts\b/g, 'Your own accounts'],
    [/\byour steward's careful hand\b/g, 'a neighbour\'s careful hand'], [/\bYour steward's cousin\b/g, 'A neighbour\'s cousin'], [/\byour steward's cousin\b/g, 'a neighbour\'s cousin'],
    [/\bA steward goes east with the deeds\b/g, 'An agent goes east with the deeds'],
    [/\bbefore whom your steward sets\b/g, 'before whom is set'],
    [/\bthe steward puts the keys\b/g, 'she puts the keys'],
    ...yours('steward, a freedman you trust with the keys', 'an old friend you trust with the keys'),
    ...yours('(?:own )?steward', 'your neighbour'),
  ] },
  { lack: 'slaves', swaps: [
    [/\bYour (?:own )?slaves (whitewash|scrub)\b/g, 'You and two friends $1'], [/\byour slaves (?:are )?tied\b/g, 'everyone on board is tied'],
    [/\bthat your slaves must love you\b/g, 'that your friends must love you'],
    [/\bYou give him two slaves from your own household\b/g, 'You hire him two men'],
    ...yours('(?:own )?slaves', 'your friends'), [/\bYour slave\b/g, 'Your friend'], [/\byour slave\b(?! secretary)/g, 'your friend'],
    [/\bA slave of your household\b/g, 'A slave of the camp'],
  ] },
  { lack: 'freedman', swaps: [
    [/\bYour freedman\b/g, 'Your friend'], [/\b(Y|y)our freedmen\b(?! take note|'s loyalty)/g, '$1our friends'], [/\b(send|sent|sends|tells?|tell|kisses|takes|with|for|to|by|from|in) your freedman\b/g, '$1 your friend'],
    [/\byour freedman (says|has|knows|hears|had)\b/g, 'your friend $1'],
  ] },
  { lack: 'land', swaps: [
    ...yours('bailiff', 'your cousin in the country'), [/\bpressing business at your estates\b/g, 'pressing business in the country'],
    [/\bnear your estates\b/g, 'near your cousin\'s farm'], [/\byour villa(?: by the sea)?\b/g, 'a friend\'s house by the sea'],
  ] },
  { lack: 'clients', swaps: [
    [/\bYour clients wait at your door\b/g, 'Your callers wait at your door'], [/\bYour (?:own )?clients\b/g, 'Your friends'], [/(?<!as |among |% of |are |join )\byour (?:own )?clients\b/g, 'your friends'],
  ] },
];

/** The other way about: a poor man's stair told of a man with a house of his own. */
export const FOR_ATRIUM: Swap[] = [
  [/\bYour own room is on the third floor of a wooden house\b\.?/g, 'Your own house has marble in front, and behind it the beams are as old as the house and as dry.'],
  [/\bthe whole stair is doing it, and an old woman on the first floor is telling\b/g, 'the whole street is doing it, and an old woman at a window opposite is telling'],
  [/\bthey know your name on that stair now\b/g, 'they have seen you with a bucket now'],
  [/\bThe reader lives on your own stair\./g, 'The reader rents the room over your own gate.'],
  [/\bthere are feet on your stair for a long time, going down\b/g, 'there are feet over your gate for a long time, going down'],
  [/\blisten for boots on the stair\b/g, 'listen for boots at the gate'],
];
