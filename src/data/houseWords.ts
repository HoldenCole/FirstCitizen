// The words of a great house, and what stands in their place for a man who has none (R541c). Most scenes were written
// for a house with an atrium, a steward and a litter. Told of a man in one room over a dyer's, the steward becomes the
// neighbour who puts his head in, and the callers wait at the door. engine/house.ts says what he lacks. A leaf module.
import type { Swap } from './datedThings';

export type Lack = 'atrium' | 'rooms' | 'steward' | 'slaves' | 'freedman' | 'secretary' | 'cook' | 'litter' | 'land' | 'clients';

/** Any word here in a text sends it through the lists below (one quick test for every line the game shows). */
export const HOUSE_NAMED = /\b(?:[Aa]trium|peristyle|stewards?|door-?keeper|porter|nomenclator|litter|secretary|bailiff|slaves?|freedm[ae]n|clients|cook|estates|stair|third floor|your (?:hall|villa|garden|porch|library)|courtyard|stables?|study|the (?:hall|garden|porch)|masks|mosaic|seven days)\b/;

/** A quick test for the lines below. */
export const FATHER_NAMED = /\b[Yy]our (?:(?:grand)?(?:father|mother|brother)|family's friends|family is worth|aunt|family (?:has|wishes)|cousin|kinsman)\b|\byour family has heard/;
/** Lines that give a man a father or a grandfather at Rome, told of one whose people never saw the city. */
export const NO_FOREBEARS: Swap[] = [
  [/\ba little wine for the Lares, as your father did\b/g, 'a little wine for the Lares, as you were first shown how to'],
  [/\bYou are standing where your father stood, at the end of the gangway\b/g, 'You are standing at the end of the gangway, which nobody of your name has done before'],
  [/\bHe has your father's hands\b/g, 'He has your hands'],
  [/\bIt is gold, and it was your father's\b/g, 'It is gold, and it is the only gold you ever had'],
  [/\byour grandfather threw away his shield, and bought another on the way home\b/g, 'you were caught once with another man\'s purse, and paid him to say nothing'],
  [/\bIt was a present from your aunt\b/g, 'It cost you a month'],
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
  [/\bYour grandfather could have told you what they looked like\. It was Sulla's time, and he had never got over it\./g, "The woman who sells you oil can tell you what they looked like. It was Sulla's time, and she lost a husband to one."],
  [/\btrust your family's friends among the fathers\b/g, 'trust that nobody will come so far for one man'],
  [/\bAn old friend of your father's has a word with the consul, and your name\b/g, 'The tribune you served under has a word with the consul, and your name'],
  [/\bYour father's friends cannot help you\b/g, 'Nobody speaks for you'],
  [/\bas his letters to your father always were\b/g, 'as his letters always are'],
  [/\bA man of your family is worth that\b/g, 'You look like a man who has friends'],
  [/\bYour father said a Roman's word is his whole estate\b/g, "They say a Roman's word is his whole estate"],
  [/\bYour father used to say that a man\b/g, 'There is a saying that a man'],
];
/** Lines that give the man who began with nobody (engine/solus.ts, R875) a family to speak of. */
export const NOBODYS: Swap[] = [
  [/\bEnd it, as your family wishes\b/g, 'End it, as everybody tells you to'], [/\bYour family has heard about it from\b/g, 'You have heard about it yourself from'],
  [/\bYour friends are envious; your family has heard\b/g, 'Your friends are envious; the whole street has heard'],
  [/\band the old men of your house do not hold their tongues\b/g, 'and the old men on the corner do not hold their tongues'],
  [/\bAsk your kinsman to put your name to him\b/g, 'Ask a man you know to put your name to him'],
  [/\bGive him your father's old cuirass\b/g, 'Give him an old cuirass off a stall'],
  [/\bNot his; your father's\b/g, 'Not his; a dead man\'s'],
  [/\bYour mother would like to know\b/g, 'Somebody at home would like to know'],
  [/\bhe has asked your aunt what you earn\b/g, 'he has asked the baker what you earn'], [/\bYour aunt has noticed it\b/g, 'The baker has noticed it'],
  [/\ba little sack of spice for your mother\b/g, 'a little sack of spice for your table'],
  [/\b(?:the farm|the house) of your cousin\b/g, 'the farm of a man you know'],
  [/\bYou have told him a thing about your cousin that\b/g, 'You have told him a thing about yourself that'],
  [/\bnear your cousin's farm\b/g, 'on the road to Tusculum'],
  [/\bAn old friend of your father's, who rides among\b/g, 'A man who was once kind to you, and who rides among'], [/\bAsk your father's friend to put your name to him\b/g, 'Ask the man to put your name to him'],
  [/\bthe son of your father's cook\b/g, 'the son of a cook whom you know'],
  [/\bYour kinsman (?=[A-Z])/g, 'One of your name, '], [/\bYou thank your kinsman and stay\b/g, 'You thank him and stay'],
  [/\bYour people have a niche in a common tomb, behind the great ones, with a name painted under it\b/g, 'Your own people are somewhere in the common ground, behind the great tombs, and you have never found out where'],
  [/\bYour uncle\b/g, 'The man next door'], [/\byour uncle\b/g, 'the man next door'],
  [/\bYour family thinks of\b/g, 'Everybody else thinks of'], [/\ban old friend of your family has put your name forward\b/g, 'somebody who once knew your father has put your name forward'],
  [/\bStay in your father's house\b/g, 'Stay in the house you have'],
  [/\bas you asked after your mother\b/g, 'as you asked how he was'], [/\bas he asked after your mother\b/g, 'as he asked how you were'],
  [/\bthe one your grandfather washed in\b/g, 'the one the old men wash in'],
  [/\ban old freedman of your father's\b/g, 'an old man who had been your father\'s slave'],
  [/\bGo round to your father's friends, one by one, and ask\b/g, 'Go round to everybody you know, one by one, and ask'],
];
/** What a boyhood on a stair takes for granted, for the boy who has nobody (R878): he sleeps where he has been let sleep, and
 *  no nurse, no cousin and no four flights go with it. For all of them, wherever they are. */
export const NOBODYS_BOY: Swap[] = [
  // the butcher's son, the poulterer's son and the Greek (data/pueritia.ts)
  [/\bthere is a parcel on your step, in\b/g, 'there is a parcel where you sleep, in'],
  [/\bThe lane between your house and the dyer's\b/g, 'The lane between the cook-shop and the dyer\'s'],
  [/\bYou sit on the bed\. You wait for the noise\b/g, 'You sit down on the bottom step. You wait for the noise'], [/\bThat night the whole house is talking about it\b/g, 'That night the whole street is talking about it'],
  [/(?<!water up\. )\bThere are two men with sticks on the stair, sent by\b/g, 'You are carrying somebody\'s water up. There are two men with sticks on the stair, sent by'],
  [/\bThere is a hen on your bed\. She has come up four flights by herself\b/g, 'There is a hen in the place where you sleep. She has come a long way by herself'], [/\bon the second landing she gets into\b/g, 'on the way she gets into'],
  [/\bHe comes up the four flights every day with an egg\b/g, 'He comes every day with an egg'], [/\band your own house is the one behind the wall\b/g, 'and there are four houses behind the wall'],
  [/\bEverybody on the stair says so\b/g, 'Everybody in the street says so'], [/\byou say, and you go up\. From the window you can see\b/g, 'you say, and you walk off. From the corner you can see'],
  [/\bas it would take to go up four flights and come down again\b/g, 'as it would take you to come back'],
  [/\bOn the fourth floor, under the tiles, there lives a Greek\b/g, 'On the fourth floor of the house at the corner, under the tiles, there lives a Greek'], [/\bas you went by with the soup\b/g, 'as you went by with somebody\'s soup'],
  [/\bYou take it out of your own\. You learn alpha\b/g, 'There is generally a bowl over, if one carries for the cook-shop. You learn alpha'],
  // the days
  [/\bYou have let go of the hand that you were told not to let go of\b/g, 'You have got in as far as you can by yourself, and it is not far'],
  [/\bhe turns you round by the shoulders, and there are your own people, white as cheese, running\b/g, 'when you turn round there are only backs, and one of them has a bald patch'],
  [/\bSay at home that he ought to be asked to dinner\b/g, 'Ask him to eat with you, where you eat'],
  [/\bPansa came to your house that evening\b/g, 'Pansa came to find you that evening'],
  [/"Give my respects at home," he says/g, '"My respects to whoever sent you," he says'], [/\bAt home they weigh the beans\b/g, 'They are weighed again when you bring them'], [/\bYou tell them at home that it was a pound\b/g, 'You say that it was a pound'],
  [/\bputs a basin by the bed\b/g, 'puts a basin by your head'], [/\bIt takes a cousin, a letter and some money\b/g, 'It takes a whole day, a letter and somebody else\'s money'], [/\bYou run past your own door\b/g, 'You run past your own corner'],
  // a day of illness, a sign in the sky, a lesson by lamplight (engine/childhood.ts, events.ts, twelveTables.ts)
  [/\bThe women of the stair dose you\b/g, 'The women of the street dose you'],
  [/\bThe whole household saw it\b/g, 'Half the street saw it'], [/\bBy evening half the street has heard\b/g, 'By evening the other half has heard'], [/\bYour mother tells no one, and everyone\b/g, 'You tell no one, and everyone knows'],
  [/\bIt burns on the hearth, before the Lares\. Nobody in the house speaks\b/g, 'It burns on the altar at the crossroads. Nobody there speaks'],
  [/\buntil your nurse takes the lamp away\b/g, 'until somebody takes the lamp away'], [/\bHave a slave boy whisper it\b/g, 'Have another boy whisper it'],
  [/\bThe household slaves will not go near it\b/g, 'Nobody will go near it'], [/\bstrikes the roof of your house during\b/g, 'strikes the roof over your head during'], [/\bon the lintel of your door\b/g, 'on the lintel, just over your head'],
  [/\bin your bedchamber\. (?:Your steward|Your neighbour|One of them|Somebody|The man next door) wants to kill them; the women of the house will not let him\b/g, 'where you sleep. One of the boys wants to kill them, and an old woman will not let him'],
  [/\bthere are fewer at your salutation\b/g, 'there are fewer people at the fountain'], [/\bFlee to the countryside with the household\b/g, 'Get out of the city until it is over'],
  [/\bYour slave lies under the awning\b/g, 'He lies under the awning'], [/\bFerox sleeps on your bed and bites your schoolmaster\b/g, 'Ferox sleeps on your feet, and bites whoever wakes you'],
  [/\bA dog is for the door, not the bed\b/g, 'You have enough to do to feed one of you'],
  [/\bAnswer boldly, with your father's name and your own\b/g, 'Answer boldly, and say that you are nobody\'s'],
];
/** For all of them but the one whom his father's friend has: there is no guardian. */
export const UNGUARDED: Swap[] = [
  [/\bYour guardian makes the vow at\b/g, 'You make the vow yourself, when you can stand, at'], [/\bThe old centurion your guardian hired to teach you\b/g, 'The old centurion who has been got to teach you'],
  [/\bYour (?:mother|guardian) has talked of nothing else\b/g, 'Everybody who ever fed you has told you so'], [/\bYour (?:mother|guardian) has been writing letters\b/g, 'You have been asking at doors'],
  [/\bYour teacher comes to the house to speak to your guardian\b/g, 'Your teacher would like to speak to whoever has you'], [/\bTell your guardian\b/g, 'Tell somebody grown'],
  [/\bYour guardian must agree to hand back the estate\b/g, 'There is nobody whose leave you need'], [/^Your guardian\.$/g, 'Nobody.'],
];
/** And the boy who has an arch by the river, and not so much as a door. */
export const ARCH_BOY: Swap[] = [
  [/\bIt is your job to bring the water up\b/g, 'You bring people\'s water up, for what they give you'], [/\bstrikes the roof over your head during\b/g, 'strikes the bridge during'],
  [/\bon the lintel, just over your head\b/g, 'on the arch, just over your head'], [/\bthere is a door, and a dog\b/g, 'there is an arch, and a dog'], [/\basking people about a door and a dog\b/g, 'asking people about an arch and a dog'],
  [/\bHe will not come in\b/g, 'He will not sit down'], [/\bstand in the yard, cutting at a post\b/g, 'stand by the river, cutting at a post'], [/\bGo in, and say nothing about it\b/g, 'Go down, and say nothing about it'],
  [/\bThe woman next door sits by you\b/g, 'The woman from the cook-shop sits by you'],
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
    [/\bYour mother has been writing letters\b/g, 'Your guardian has been writing letters'],
    [/\bYour mother has talked of nothing else\b/g, 'Your guardian has talked of nothing else'],
    [/\bYour mother has the list\. She keeps it in her head\b/g, 'Your old nurse has the list. She keeps it in her head'],
    [/\bYour mother has told the neighbours\b/g, 'Your people have told the neighbours'],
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
    // the room where a great man keeps his papers (R611): another man has a table, or the end of one
    [/\bnever sits in your study\. She says that it smells of ink\. Today she looks round for the chair\./g, 'never sits while you are at your accounts. She finds something to scrub. Today she dries her hands and looks round for the stool.'],
    [/\bRetire to your study, away from the noise\b/g, 'Go up on the roof with a book, away from the noise'],
    [/\bThe accounts come to your study in three chests\b/g, 'The accounts come to your door in three chests, and there is hardly room left to stand'],
    [/\bsits in your study in its own chests and ledgers\b/g, 'sits beside your bed in its own chests and ledgers'],
    [/\boutside your study\b/g, 'outside your door'], [/\b(comes|come|came) to your study\b/g, '$1 to your door'], [/\binto your study\b/g, 'into your room'], [/\bfinds you in the study\b/g, 'finds you by the door'],
    [/\bthe hinge of the study\b/g, 'the hinge of the door'], ...yours('study', 'your room'),
    [/\bA Dealer in the Atrium\b/g, 'A Dealer at the Door'],
    [/\bwaits in the atrium: /g, 'waits on the step: '], [/\bwait for you in the atrium\b/g, 'wait for you in the street'],
    [/\bstands at the back of the atrium while\b/g, 'stands at the back of the room while'], [/\bHe stands in the atrium with his stylus case\b/g, 'He stands inside the door with his stylus case'],
    [/\bunshaven, and waits in the atrium\b/g, 'unshaven, and waits below in the street'], [/\bYou embrace him in the atrium, where the clients can see\b/g, 'You embrace him in the street, where everybody can see'],
    [/\byou sit with him in the peristyle\b/g, 'you sit with him on the bench by the door'], [/\bThe will is read in the atrium before\b/g, 'The will is read by the hearth before'],
    [/\bThe hall is very well swept\b/g, 'Nobody has to be asked to move up on the stair'],
    [/\bthe atrium is full, and three parties\b/g, 'the street is full, and three parties'], [/\bThe tables run out of the atrium into the street\b/g, 'The tables run the whole length of the street'],
    [/\bThe consuls' man is still standing in the hall, and has seen it\b/g, 'The consuls\' man is still standing in the doorway, and has seen it'],
    [/\bstand about in the hall in good cloaks\b/g, 'stand about before your door in good cloaks'],
    [/\bThere (are|were) forty people in the hall\b/g, 'There $1 people waiting at the door'], [/\bThere is nobody in the hall who does not know\b/g, 'There is nobody in the street who does not know'],
    [/\bcoming over the garden wall with a sack\b/g, 'coming in over the roof with a sack'],
    [/\bYou can hear it from the garden, like the sea\b/g, 'You can hear it from your window, like the sea'], [/\bYou sit in the garden with your feet up\b/g, 'You sit on the step with your feet up'],
    [/\bIt is sick on the mosaic within the hour\b/g, 'It is sick on your sandals within the hour'],
    [/\bA Fight in the Courtyard\b/g, 'A Fight in the Yard'], [/\bhave fought in the courtyard\b/g, 'have fought in the yard'],
    [/\bSend him away: the masks of the ancestors are enough\b/g, 'Send him away: people know what you look like'],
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
    [/\bThe household slaves will not go near it\b/g, 'Nobody will go near it'],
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
