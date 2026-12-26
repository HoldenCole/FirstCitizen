// Who and what is in a scene, read from its own words (R615), so that the picture beside an event has the wife, the
// thugs or the dying dog of the story in it and not two strangers. Words said aloud and people only spoken of (somebody's
// father, a man dead these ten years) are left out. Pure: no state, no chance. ui/troupe.ts draws what is found.

export type WhoKind = 'woman' | 'vestal' | 'girl' | 'crone' | 'old' | 'man' | 'senator' | 'greek' | 'boy' | 'hand' | 'soldier' | 'officer' | 'priest' | 'gang' | 'foreigner' | 'beggar' | 'crowd';
export type ThingKind = 'dog' | 'puppy' | 'wolf' | 'horse' | 'mule' | 'ox' | 'letter' | 'basket' | 'jar' | 'chest' | 'cart' | 'bier' | 'baby' | 'sack' | 'bird' | 'sword' | 'fire' | 'scroll' | 'goat' | 'goose' | 'hen' | 'knife';
export interface Troupe { who: WhoKind[]; thing?: ThingKind; /** the words speak of his beard, and an old man wears one */ beard?: true }

/** nobody who is only somebody's: "your wife's brother" is the brother */
const OWNER = "(?!['’]s?\\b)";
const re = (w: string): RegExp => new RegExp(`\\b(?:${w})\\b${OWNER}`, 'i');
const WHO: [WhoKind, RegExp][] = [
  ['gang', re('thugs|ruffians|robbers|brigands|bandits|gladiators|(?:two|three|four|five|six|seven|eight|some|several|a dozen|armed) men with (?:cudgels|clubs|knives|sticks|swords|torches)|armed men|a gang')],
  ['vestal', re('(?:an?|the|one|old|young|chief|last) (?:\\w+ )?Vestal(?: Virgin)?|she was a Vestal')],
  ['crone', re('old woman|grandmother|old nurse|old aunt|old widow')],
  ['old', re('old man|old senator|grandfather|old soldier|old clerk|old farmer|old fellow|old friend|old slave|old freedman')],
  ['girl', re('little (?:girl|daughter)|small girl|girl')],
  ['boy', re('boy|child|children|little son|youngster|apprentice')],
  ['woman', re('wife|widow|mother|mother-in-law|daughter|sister|bride|woman|lady|aunt|nurse|midwife|matron|priestess|women|queen|freedwoman|landlady')],
  ['officer', re('centurion|tribune of the soldiers|military tribune|prefect|legate|general|decurion|officer')],
  ['soldier', re('(?<!lead |old )soldiers?|veterans?|legionar(?:y|ies)|recruits?|guards?|guardsm[ae]n|optio|watchm[ae]n|trooper|sentr(?:y|ies)|tentmates?')],
  ['priest', re('priests?|haruspex|augur|flamen|pontiff|bishop|deacon|presbyter|astrologer|soothsayer')],
  ['foreigner', re('Gauls?|Germans?|Dacians?|Parthians?|Numidians?|Goths?|Iberians?|hostage|chief|envoys?|interpreter|Batavian|Persian')],
  ['greek', re('Greek|philosopher|tutor|schoolmaster|teacher|doctor|physician|poet|sculptor|architect|bookseller|grammarian')],
  ['beggar', re('beggar|debtor|exile|prisoner|captive')],
  ['hand', re('slaves?|steward|cook|porter|messenger|runner|clerk|baker|builder|carter|fisherman|shepherd|sailor|groom|muleteer|mule driver|mason|potter|smith|carpenter|farmer|tenant|shopkeeper|barber|fuller|dyer|butcher|bailiff|undertaker|workm[ae]n|servant|courier|freedm[ae]n')],
  ['senator', re('senators?|consul|praetor|aedile|quaestor|censor|tribune|ex-consul|candidate|patron|advocate|magistrate')],
  ['man', re('man|friend|neighbour|clients?|banker|cousin|brother|uncle|father|guests?|merchant|dealer|moneylender|husband|nephew|son|schoolfellow|stranger|agent|fellow')],
  ['crowd', re('crowd|people of the street|everyone|the whole street|a queue')],
];
const THING: [ThingKind, RegExp][] = [
  ['wolf', /\bA wolf, grey\b/], ['puppy', /\b(?:puppy|puppies|pup)\b/i], ['dog', /\b(?:dog|hound|bitch|muzzle|barking)\b/i], ['bier', /\b(?:bier|funeral couch|carry the body|the body lies)\b/i], ['baby', /\b(?:newborn|new baby|the baby|infant)\b/i],
  ['letter', /\b(?:a letter|the letter|letters? (?:from|has|comes)|the seal|tablets?|a note)\b/i], ['mule', /\bmules?\b/i], ['ox', /\b(?:ox|oxen|bull|cow|calf)\b/i], ['horse', /\bhorses?\b/i],
  ['cart', /\b(?:hand)?(?:cart|wagon)\b/i], ['goat', /\b(?:goats?|kid|sheep|lamb)\b(?! thie)/i], ['goose', /\b(?:goose|geese)\b/i], ['hen', /\b(?:hens?|chickens?|cock|peacock)\b/i], ['bird', /\b(?:bird|parrot|raven|quail|crow|dove|pigeon|eagle)\b/i], ['basket', /\b(?:basket|figs|apples|cheese|bread|loaf|eggs|vegetables|mushrooms|flowers)\b/i],
  ['jar', /\b(?:jars?|amphora|wine|oil)\b/i], ['chest', /\b(?:chest|strongbox|silver|coins|purse|gold)\b/i], ['sack', /\b(?:sacks?|grain|barley|corn|bundle)\b/i], ['scroll', /\b(?:books?|scrolls?|poems?|verses|a will|(?:his|her) will|the will of|the accounts|a contract|a list|the list|document)\b/i],
  ['sword', /\bswords?\b/i], ['knife', /\b(?:dagger|knife)\b/i], ['fire', /\b(?:fire|flames|burning)\b/i],
];
/** a fire that is told of because it has gone out */
const COLD = /\bfire (?:is|was|went|has gone) out\b/i;
/** What is only told of: speech, and clauses about the dead and the far away. */
const heard = (t: string): string => t.replace(/<[^>]*>/g, ' ').replace(/\bin the shape of [^.,;]*|\b(?:in your time )?as (?:prefect|governor|consul|praetor|tribune|legate)\b/gi, ' ').replace(/[“"][^”"]*[”"]?/g, ' ').replace(/[^.;:!?]*\b(?:years ago|long ago|has died|is dead|was dead|died|in his day|once upon|at school|in your grandfather|nobody|no one|without a)\b[^.;:!?]*/gi, ' ');

/** The people of the telling in the order it names them, two at the most, and the first thing it puts in the room. */
export function castWords(title: string, text: string): Troupe {
  const t = `${title}. ${heard(text)}`.slice(0, 520), found: { k: WhoKind; at: number; end: number }[] = [];
  for (const [k, r] of WHO) { const m = r.exec(t); if (m && !found.some((f) => m.index < f.end && m.index + m[0].length > f.at)) found.push({ k, at: m.index, end: m.index + m[0].length }); }
  found.sort((a, b) => a.at - b.at);
  // "The Woman by the Tombs" and the old woman of its first line are one
  const one: Partial<Record<WhoKind, WhoKind[]>> = { woman: ['crone', 'girl', 'vestal'], crone: ['vestal'], man: ['old', 'senator', 'greek', 'beggar'] }, is = (k: WhoKind): boolean => found.some((f) => f.k === k);
  let who: WhoKind[] = found.map((f) => f.k).filter((k): boolean => k !== 'crowd' && !one[k]?.some(is)).slice(0, 2);
  // "Thallusa has not been to you for five months ... she will not sit. There is a man in that house": she comes first
  const herself = t.search(/\b[Ss]he (?!who\b)/);
  if (who[0] && !/^(woman|girl|crone|vestal|gang)$/.test(who[0]) && !who.some((k) => /^(woman|girl|crone|vestal)$/.test(k)) && herself >= 0 && !/\b(?:hen|goose)\b/i.test(t) && herself < (found.find((f) => f.k === who[0])?.at ?? 0)) who = ['woman', who[0]];
  if (who.includes('gang')) who = ['gang'];
  if (found.some((f) => f.k === 'crowd')) who.push('crowd');
  // what a story or a joke is about is not standing there
  const seen = t.slice(0, 330).replace(/\b(?:story|stories|joke|song|poem|tale|book)s? about (?:the |an? |his |her )?\w+/gi, '');
  let thing: ThingKind | undefined, first = 1e9;
  for (const [k, r] of THING) { const m = r.exec(seen); if (k === 'fire' && COLD.test(text)) continue; if (m && m.index < first) { first = m.index; thing = k; } }
  // nobody by his trade, but somebody is there: "Phaedrus has them down on the long table … he says"
  if (!who.length && !(thing && /^(dog|puppy|wolf|horse|mule|ox|bird|goat|goose|hen)$/.test(thing))) { const he = t.search(/\b[Hh]e (?!who\b)/), she = t.search(/\b[Ss]he (?!who\b)/); if (he >= 0 || she >= 0) who = [she >= 0 && (he < 0 || she < he) ? 'woman' : 'man']; }
  return { who, ...(thing ? { thing } : {}), ...(who.includes('old') && /\bbeard/i.test(t) && !/\b(?:no|without a) beard/i.test(t) ? { beard: true as const } : {}) };
}
