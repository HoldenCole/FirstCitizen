// The two ways of a cast of the dice are called by what happens in them: "They agree 35%", "They do not 65%". Mostly the
// line itself says it. Where it gives figures only, the scene's own names stand here, by the words of the choice; and
// where a gift of his decides, by that gift. Pure.

/** the gift that decides: how it sounds when it is enough, when it is not, and what it is called beside the odds */
export const GIFTS: Record<string, [string, string, string]> = {
  Oratory: ['You find the words', 'You do not', 'your oratory'],
  Martial: ['You are soldier enough', 'You are not', 'your martial skill'],
  Intrigue: ['You are sly enough', 'You are not', 'your gift for intrigue'],
  Learning: ['You know enough', 'You do not', 'your learning'],
  Stewardship: ['You reckon it right', 'You reckon it wrong', 'your stewardship'],
};

/** a choice whose line gives figures only: what happens, when it goes his way and when it does not */
export const WAYS: Record<string, [string, string]> = {
  'Bet 1,000 on the Blues.': ['The Blues win', 'The Blues lose'],
  'Craft a settlement both can accept.': ['Both accept it', 'Neither will have it'],
  'Ask him in turn how his country is ruled.': ['He tells you', 'He tells you nothing'],
  'Teach him Latin and the laws of the Romans.': ['The boy learns', 'He will not learn'],
  'Watch how he speaks, not what he says.': ['You see how it is done', 'You see nothing in it'],
  'Go round to Sextus Vibius the next morning, and describe the dish to him.': ['He knows the dish', 'He knows nothing of it'],
  'Make a vow to the god of healing.': ['The god hears you', 'He does not'],
  'Sign it. One of these days one of them will be true.': ['It was true', 'It was false'],
  'Thank your mother, and ask for the other set as well.': ['You have both', 'You have neither'],
  // the streets under the emperors
  'Tell her a story.': ['She has not heard it so', 'She has heard it'],
  'Fetch the mess, and carry both.': ['Both are carried', 'It is too much'],
  'Get there first, and say something in his ear.': ['He listens', 'He hits you'],
  'Suggest that they have one half each.': ['They agree to a half', 'They agree against you'],
  'Go up the hill with him, and speak to the cook.': ['The cook gives way', 'He shuts the door'],
  'Tell him to take it, and to look where they have put the stone.': ['Nobody knows him', 'They know him at the gate'],
  'Have them come down, and stand in a row.': ['All of them come down', 'One is over the roof'],
  "Carry the clay one down to Marius' house, and leave him on the step.": ['Marius takes it in', 'It breaks on the corner'],
  'Offer him your own grandfather.': ['The clerk writes him down', 'The clerk has heard it before'],
  'Ask the old woman what was in it besides him.': ['She does not know', 'She names it at once'],
  'Say that it is so, and that you are to see to it.': ['He believes you', 'He wants a letter about it'],
  'Take him to Victor.': ['Victor is at home', 'Victor has gone by the window'],
  'Buy him one.': ['The seal is good', 'The seller is an informer'],
  'Ask the man to dinner.': ['The dinner is a triumph', 'The pike is raw'],
  'Tell him to rub out the senator, and see who comes.': ['The steward comes running', 'Nobody comes'],
  'Go from door to door with him, and help them to remember.': ['They remember', 'They remember otherwise'],
  'Jump on the pole.': ['You are up', 'You are under it'],
  'Light the left side for him.': ['Nobody sees the smoke', 'The officer sees the smoke'],
  'Talk to the man with the cart.': ['He lets the boy go', 'He keeps to his list'],
  'Go in with him, and sell it by the bag.': ['It sells', 'Caesar counts the bags'],
  'Go yourself, stand behind the pillar, and wait.': ['It is only the gardener', "It is one of Caesar's men"],
  'Tell it yourself, at the next dinner, as a story against yourself.': ['They laugh', 'Nobody laughs'],
  'Stand in front of him, with your shield.': ['They stop at the shield', 'They do not stop'],
  'Say that they are beautiful.': ['They are sold in a week', 'Somebody can read them'],
  'Stand in the door, and say what you have seen.': ['The crowd listens', 'The crowd throws stones'],
  'Knock the table over.': ['It goes over', 'It is too heavy'],
  'Say that it is.': ['She laughs', 'She yawns'],
  'Go out, and tell them that it is a street of honest men.': ['They go away', 'They want it proved'],
  'Stand there, and tell him when to stop.': ['You say it in time', 'You say it one blow late'],
  'Go, and give both names.': ['The clerk writes both', 'The clerk asks for her'],
  'Tell him to get down and come home with you.': ['He comes', 'He stays for his father'],
  'Spend the three, quickly, at three different shops.': ['Nobody listens to them ring', 'The cheese man does'],
  'Ask the man, aloud, if you might hear one.': ['It is false', 'It rings true'],
  'Say that the man is a Greek, and kisses doors.': ['It is written down', '"Which doors?"'],
  'Tell them that they must settle it with one another.': ['They fight it out', 'They both want their rent'],
  'Get up a plate for him, one door at a time.': ['The doors open', 'The plate stays half empty'],
  'Teach him to say it.': ['He learns it in time', 'He learns it too well'],
  'Tell him all about the mother.': ['He is moved', 'He is not'],
  'Sit down with him, and open the first.': ['You read them all', 'He gets up and goes'],
  'Take him to the new people yourself, and speak for him.': ['They take him', 'They ask about you'],
  'Tell the magistrate that Hanno is a potter, and knows only pots.': ['It is allowed', 'Hanno is kept'],
  'Say that Bassus knows the ground better than anyone.': ['The general laughs', 'Bassus is sent to the quarry'],
  'Fetch the curtain, and do it for him.': ['He wears it', 'You tread on it'],
  'Stand behind him, and say it for him.': ['The centurion is taken in', 'You get it wrong yourself'],
  'Tell the man that he has moved.': ['He crosses him off', 'He sees the lamp'],
  'Plaster it over.': ['The plaster is dry', 'It comes off on his sleeve'],
  'Give him an apron.': ['They believe the apron', 'They look at the rest of him'],
  'Help the others to break down the bank.': ['The lake is gone', 'A guard is put on it'],
  'Tell him to ask for double, while it lasts.': ['He gets it', 'They take off his roof'],
  'Take him to the tribune, and stand beside him.': ['The tribune believes him', 'He does not'],
  'Speak to the officer about his age.': ['The officer lets him off', 'He counts for himself'],
  // the hour at a great man's side
  'Laugh, and take the arm that is held out to you.': ['It passes for a laugh', 'It comes out too high'],
  '"You drank from the same jar with him in the war, they say."': ['Cato strikes the line out', 'Philo goes with the hides'],
  'Write a half, and hold it out to him without a word.': ['Crassus takes the half', 'Crassus writes a third'],
  '"Say that Domitius has buried three wives, and did not weep for one."': ['He uses it', 'He thinks it cruel'],
  'Laugh, and shake the hand yourself, as hard as you can.': ['The farmer laughs', 'It comes out wrong'],
  'Ask if you may write to Tacitus too.': ['Tacitus answers', 'There is no answer'],
  '"And the law of water?"': ['He gives you all of it', '"Not now"'],
  '"Pliny," you tell the knight. "Of course."': ['The knight is overjoyed', 'The knight has met Pliny'],
  // old enemies
  'Buy it, and have it read out in the Forum.': ['The Forum is yours', 'He reads out the other half'],
  'Tell the boy what it was about.': ['The boy laughs at it', 'He knows it otherwise'],
  // one freed, and hers
  'Send a doctor to her there, and go when you have shut the shop.': ['She is there still', 'She is gone when you come'],
  'Go over the bridge, and carry her home on your back.': ['She lives', 'She dies in your house'],
  'Ask the house to put her back on the door.': ['They put her back', 'They keep her at the washing'],
  'Stop the litter, and tell the lady whose daughter that is.': ['The lady hears you', 'She shuts the curtain'],
  'Ask her if she would come back with you.': ['She comes', 'She stays'],
  'Wait until they have read it.': ['She is in the will', 'She is not'],
  // the lawsuit
  "Get up on the butcher's block, and tell it yourself.": ['They hear you out', 'They drift away'],
  'Tell him to come with you to his father, now.': ['The old man lets you in', 'He comes with a pitchfork'],
  'Stand in the door.': ['The street stands behind you', 'They lift you out of it'],
  'Find out who did it.': ['You find the man', 'They all think it was you'],
  'Shout your name through the grating until somebody stops.': ['Somebody stops', 'They go by faster'],
  'Climb over the gate, and tell the tenants who they pay.': ['The tenants listen', 'Your foot goes through the bar'],
  // small hours in camp
  'Push your bread across to him.': ['He shows you the wood', 'He whistles up his friends'],
  'Walk across it first yourself, with the heaviest mule.': ['The bridge holds', 'The third boat goes'],
  'Say that the rod is wrong.': ['He finds the rod short', 'He finds your spear short'],
  'Tell him that you have the same dream.': ['He moves up for you', 'He sends you out'],
  'Eat a fig.': ['The figs are good', 'The figs are old'],
  'Lose seventeen mules in the river, on paper.': ['The book is right', 'The auditor asks which river'],
  'Point to the right.': ['You come on their camp', 'There is nobody there'],
  'Ask the centurion, out loud, for leave to pay the woman for her bucket.': ['He gives leave', 'You carry his pack'],
  'Sit on it.': ['It says nothing', 'It will not be sat on'],
  'Go. It is one night. You will make it up on the flat.': ['You are back in time', 'You come in with the dust'],
  'Offer to grind for the two tents next to yours, for a tenth.': ["The dog's master pays too", 'He comes with two friends'],
  'Bring your stick down on the ground beside him.': ['The line does as you do', 'You are alone in it'],
  'Say what you saw, and where you were lying.': ['He sends for the trooper', '"So you were there as well"'],
  'Shout, as loud as you can.': ['The whole street gets up', 'He turns round first'],
  'Wrestle him for it.': ['You put him down', 'He puts you down'],
  'Shout, and go for the first of the three.': ['They run', 'The second gets you'],
  'Ask the old man, in his own tongue, how much he can spare.': ['He spares some', 'He has none for you'],
  'Tell him whose you are, and say nothing to the centurion.': ['The centurion notices nothing', 'He asks what was said'],
  'Ask him for the sick man, and not for yourself.': ['He takes you all in', 'He takes in only one'],
  'Say that it means "the father of the flock".': ['The general is touched', 'He knew it already'],
  'Light the fire.': ['It is the enemy', 'It is a fishing boat'],
  'Wait, and be sure of it.': ['It is a fishing boat', 'It is the enemy'],
  'Say your own again, and go on saying it.': ['The clerk writes it', 'He calls the next man'],
  'Ask him to read you the line for the javelin again.': ['He has put it down twice', 'It is quite correct'],
  'Go down at night, and pull the boats in.': ['The corn is landed', 'They have an archer'],
  'Go in first, in your mail, and get to the other side.': ['You get across', 'You get to the middle'],
  'Leave your post, and go and kick him.': ['You are back in time', 'They find an empty post'],
  'Throw a stone at him.': ['You hit him', 'It goes into the ditch'],
  'Ask in the lines who Gavius was.': ['Somebody knew him', 'Nobody remembers him'],
  'Ask him how he used to hold it.': ['He shows you', 'You both go over'],
  'Go out on the flank with the skirmishers, and see what is in there.': ['There is nobody in there', 'There is one, up a tree'],
  'Tell Bigfoot that the places go by turns from tonight.': ['The tent backs you', 'Nobody backs you'],
  'Get the tent to put in one each, and take the dry days by turns.': ['The centurion takes it', 'One of them is a stone'],
  'Go round the tents tonight, and collect it.': ['Every tent pays', 'One tent does not laugh'],
  'Tell them about home, with a lie in it.': ['They have it again and again', 'Somebody asks for your mother'],
  // the ward, and the first years of a man
  'Go in, and sit up with her.': ['You keep well', 'You take the fever'],
  'Go out with a crowbar, on the next night with no moon.': ['Nobody is there', 'He is sitting on it'],
  'Bring it before the magistrates of the town, and speak yourself.': ['They find for you', 'They find against you'],
  'Take somebody in, if he should come.': ['Nobody finds him', 'Four soldiers find him'],
  'Say that they have been in the house for a hundred years.': ['He believes you', 'He knows them'],
  'Go to the buyer, and tell him the truth.': ['He laughs, and keeps it quiet', 'He tells everybody'],
  'Go down to the river, and ask after him.': ['He is known there', 'Nobody knows him'],
  'Keep it, and mention the drains at dinner.': ['Your father takes it as his own', '"Who has been at you?"'],
  'Let him sleep, and give him your cloak in the morning.': ['He is gone before light', 'They are at the door before light'],
  'Take him back yourself, tonight, and ask for him.': ['They hear you', 'They thank you, and beat him'],
  'Tell him which night the porter is drunk.': ['He is over the wall', 'The porter is awake'],
  'Go round the street tonight, and get them all to refuse together.': ['The street holds', 'One door is open'],
  'Pull loose, and run.': ['You get away', 'You get as far as a melon stall'],
  'Call out to him, by your own name, and ask how your brother is.': ['He plays it out', 'He runs'],
  "Say that it is the boy's, and how he came by it.": ['Your patron adds it up', '"The oil is mine"'],
  'Stand in the corridors, for a week, until somebody listens to you about the road.': ['Somebody listens', 'Nobody does'],
  'Write it yourself.': ['They all know the man in it', 'You lose a word'],
  'Say, to anyone who asks, that he had it from you.': ['It is believed', 'He says what he paid'],
  'Tell the agent to plaster it.': ['The plaster holds', 'The plaster comes down'],
  'Buy what is left of the house next door, while its owner is still crying.': ['He takes the four hundred', 'Somebody was there first'],
  'Ask him to stay and hear the rest of it.': ['He stays', 'He goes home to dine'],
  'Go across the river, and tell Eros.': ['Eros hears you out', 'He throws you out'],
  "Tell him that this is not your father's seal.": ['He takes it back', 'He has another to show'],
  'Ask him what he calls a debt.': ['The table roars', '"A what?"'],
  'Lend him the eight hundred.': ['It comes back', 'He writes charming letters'],
  // a boy's days
  'Knock at the doors until one opens.': ['The ninth opens', 'Not one opens'],
  'Tell her that you will come every month, and that you will bring her the news.': ['You go every month', 'You go twice'],
  'Say whose it was.': ['The master lets him stay', 'He takes the stick for it'],
  'Bet them that Rufio will not go up in bare feet.': ['Rufio has a cough', 'He goes up like a cat'],
  'Throw a bone at his father.': ['It hits', 'It misses'],
  'Go into the river after him.': ['You get him out', 'The river takes you both'],
  'Jump across to him.': ['You are across', 'A tile goes'],
  'Shout for nets.': ['The nets come', 'You are in the nets'],
  'Hold the ladder.': ['Nobody comes', 'The baker wakes'],
  'Write under it how he really lives, and do not tell him.': ['She comes', 'She has troubles of her own'],
  'Run for the doctor. Now, through the streets.': ['You bring him', 'They stop you at the corner'],
  'Put up the knife.': ['It goes where she said', 'You lose the knife'],
  'Go to your guardian, and ask him to lend the man something.': ['He puts on his shoes', '"One doesn\'t"'],
  'Put it inside your tunic.': ['Nobody asks', 'He asks what you have there'],
  'Go in and get the old man.': ['You pull him out', 'He carries you out'],
  'Go down there with him first. With the father.': ['He swims', 'He gets as far as the knees'],
  '"Seventeen." To see what he says.': ['He sends you home', 'He writes you down'],
  'Hide, and see who comes.': ['Somebody comes', 'Nobody comes'],
  'Use the other one.': ['Nobody notices', 'He is an inspector'],
  'Bar the door, and keep quiet.': ['He goes away', 'He has a key'],
  "Go and sit on the front step, in everyone's way.": ['A lady asks', 'The porter sees to you'],
  'Tell him that there are elephants.': ['He laughs', 'The crowd believes it'],
  'Sing it, all five, and look at nobody.': ['They want it again', 'You cannot stop laughing'],
  'Go on with them.': ['There is dancing', 'You wake in a doorway'],
};
/** the last day of the suit, however it is spoken for */
for (const say of [
  'Speak for yourself: the ring, the wax, the letter too many.',
  'Let your advocate do it, and sit where they can all see your friends.',
  'Get up, cross the floor, and say what your father did.',
  'Speak for yourself, and keep to the barn.',
  'Have the neighbours called, one after another.',
  'Take one end of the stone, and look at him.',
  'Go through it line by line.',
  'Let the advocate take the interest, and the baker take the rest.',
  'Say: "He owed more than that." And tell them about the twentieth.',
  'Tell them, yourself, whose the basket was.',
  'Call those who will stand beside you, and let them be looked at.',
  'Say her name, and ask him to forgive your house.',
  'Say it yourself, whatever the law says.',
  'Look at the man who promised to say it.',
  'Say to him, quietly, so that no one else hears: "You could take your hand away."',
]) WAYS[say] = ['The case is yours', 'The case is lost'];
/** the same words, however the scene prints its quotation marks and capitals */
const key = (say: string): string => say.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
const BY_SAY = new Map(Object.entries(WAYS).map(([k, v]) => [key(k), v]));
export const wayOf = (say: string | undefined): [string, string] | undefined => (say ? BY_SAY.get(key(say)) : undefined);

const HIM = /\b(king|governor|steward|clerk|bishop|overseer|man|officer|paymaster|centurion|informer|general|proconsul|judge|boy|son|father|captain|priest|doctor|prefect|porter|emperor|consul|tribune|prince|magistrate|envoy|soldier|slinger|guard|surgeon|friend|rival|Caesar|censor|praetor|jailer|slave|guardian)$/i, HER = /\b(mother|wife|daughter|queen|woman|girl|lady|sister|widow)$/i;
const AUX = 'is|are|was|were|has|have|had|can|cannot|could|will|would|may|might|must|shall|should';
const BASES = 'die|live|get|find|keep|lose|win|go|come|take|give|hold|turn|choose|pay|agree|refuse|run|hear|fall|reach|escape|save|bring|know|see|stand|break|hate|part|embrace|leave|send|let|catch|kill|accept|drop|stay|make|carry|persuade|pass|beat|strike|cut|look|laugh|believe|decide|do|want|learn|talk|walk|rise|vote|clear|overhear|recognise|say|speak|slip|join|yield|march|yell|love|like|hurt|burn|crowd|cheer|call|throw|sell|buy|open|put|begin|bear|show|answer|notice|scatter|abandon|vanish|melt|multiply|credit|shut|bite|meet|sit';
/** a phrase that only looks like a clause: "six legions", "sworn friends", "better with more clients" */
const NO_CLAUSE = /^(?:better|less|more|most|proof|full|sworn|half|half-empty|false|nothing but|colonies|the corona|exile|(?:two|three|four|five|six|seven|eight|nine|ten)\b)/i;
interface Said { subject: string; verb: string; not: boolean }
/** the subject and the verb of a short plain clause in the present; nothing where there is no telling */
export function clauseOf(t: string): Said | undefined {
  if (NO_CLAUSE.test(t)) return undefined;
  const a = new RegExp(`^(he|she|it|they|you|we|there|nobody|no one|somebody|someone|something|nothing|that|this) ((?:${AUX})\\b|[a-z]+)( not\\b)?`, 'i').exec(t); if (a) return { subject: a[1].toLowerCase(), verb: a[2].toLowerCase(), not: !!a[3] || a[2] === 'cannot' };
  const w = t.split(' ');
  for (let i = 1; i < Math.min(w.length, 7); i++) {
    const v = w[i].replace(/[,.:;]$/, ''), before = w[i - 1], subject = w.slice(0, i).join(' '), said = { subject, verb: v, not: w[i + 1] === 'not' || v === 'cannot' };
    if (new RegExp(`^(?:${AUX})$`).test(v)) return said;
    if (/^(?:the|a|an|his|her|your|their|of|in|at|on|for|to|with|by|and|or|from|no|some|two|three|four)$/i.test(before) || (/['’]s?$/.test(before) && !/^(?:comes|goes|takes|sees|hears)$/.test(v))) continue;
    if (/^[a-z]+(?<!s)s$/.test(v) && !/[a-z]s$/.test(before)) return said;
    if (new RegExp(`^(?:${BASES})$`).test(v) && (/s$|^(?:men|people)$/.test(before) || (i > 2 && /^(?:the|his|her|your|their)$/i.test(w[0]) && /[^'’]s$|^(?:men|people)$/.test(w[1])))) return said;
  }
  return undefined;
}
/** a clause turned round, in as few words as a man would use: "He takes it", "He does not"; "They do not like it", "They do" */
export function denied(t: string): string | undefined {
  if (/^you die\b/i.test(t)) return 'You live';
  if (/^you live\b/i.test(t)) return 'You die';
  if (/^there is no\b/i.test(t)) return 'There is';
  const c = clauseOf(t); if (!c || /^(?:that|this)$/.test(c.subject)) return undefined;
  const aux = new RegExp(`^(?:${AUX})$`).test(c.verb) ? c.verb.replace('cannot', 'can') : undefined, of = c.subject.replace(/ (?:at|of|in|on|with|who|from)\b.*$/, '');
  const none = /^(?:nobody|no one|nothing)$/.exec(c.subject)?.[0]; if (none) return `${none === 'nothing' ? 'Something' : 'Somebody'} ${aux ?? 'does'}`;
  if (/^(?:somebody|someone|something)\b/i.test(c.subject)) return `${/thing/i.test(c.subject) ? 'Nothing' : 'Nobody'} ${aux ?? 'does'}`;
  const many = /^(?:are|were|have)$/.test(c.verb) || new RegExp(`^(?:${BASES})$`).test(c.verb);
  const one = /^(?:he|she|it|they|you|we|there)$/.test(c.subject) ? c.subject : many ? 'they' : HER.test(of) ? 'she' : HIM.test(of) || (/^(?:[A-Z][a-z]*\.? ?)+$/.test(of) && !/^(?:The|Rome|House|A|An)\b/.test(of)) ? 'he' : 'it';
  const verb = aux ?? (/^(?:they|you|we)$/.test(one) ? 'do' : 'does');
  return `${one[0].toUpperCase()}${one.slice(1)} ${c.not ? verb : verb === 'can' ? 'cannot' : `${verb} not`}`;
}
