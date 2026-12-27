// The annalist's voice. The game's log speaks to the player, in the present ("You finish your studies"), and logs a
// choice as the scene's title and the button pressed ("Back to Rome: Return to Rome."). The annals of the house speak
// of him, in the past: "Marcus finished his studies", "Back to Rome: Marcus returned to Rome." These are plain string
// rules, kept to the shapes the game's own lines take. Quoted speech is never touched, and a line the rules do not
// recognise keeps its words.

/** the past of the irregular verbs (base form → simple past) */
const IRREGULAR: Record<string, string> = {
  arise: 'arose', awake: 'awoke', be: 'was', bear: 'bore', beat: 'beat', become: 'became', begin: 'began', bend: 'bent', bet: 'bet',
  bid: 'bid', bind: 'bound', bite: 'bit', bleed: 'bled', blow: 'blew', break: 'broke', breed: 'bred', bring: 'brought', build: 'built',
  burst: 'burst', buy: 'bought', cast: 'cast', catch: 'caught', choose: 'chose', cling: 'clung', come: 'came', cost: 'cost', creep: 'crept',
  cut: 'cut', deal: 'dealt', dig: 'dug', do: 'did', draw: 'drew', drink: 'drank', drive: 'drove', eat: 'ate', fall: 'fell', feed: 'fed',
  feel: 'felt', fight: 'fought', find: 'found', flee: 'fled', fling: 'flung', fly: 'flew', forbid: 'forbade', foresee: 'foresaw',
  foretell: 'foretold', forget: 'forgot', forgive: 'forgave', forsake: 'forsook', forswear: 'forswore', freeze: 'froze', get: 'got',
  give: 'gave', go: 'went', grind: 'ground', grow: 'grew', hang: 'hanged', have: 'had', hear: 'heard', hide: 'hid', hit: 'hit', hold: 'held',
  hurt: 'hurt', keep: 'kept', kneel: 'knelt', know: 'knew', lay: 'laid', lead: 'led', leap: 'leapt', leave: 'left', lend: 'lent', let: 'let',
  light: 'lit', lose: 'lost', make: 'made', mean: 'meant', meet: 'met', mislead: 'misled', mistake: 'mistook', outbid: 'outbid',
  outdo: 'outdid', outrun: 'outran', outspend: 'outspent', overcome: 'overcame', overhear: 'overheard', overtake: 'overtook',
  overrun: 'overran', overthrow: 'overthrew', panic: 'panicked', pay: 'paid', plead: 'pleaded', put: 'put', quit: 'quit', read: 'read', rebuild: 'rebuilt', redo: 'redid',
  repay: 'repaid', rid: 'rid', ride: 'rode', ring: 'rang', rise: 'rose', run: 'ran', say: 'said', see: 'saw', seek: 'sought', sell: 'sold',
  send: 'sent', set: 'set', shake: 'shook', shed: 'shed', shine: 'shone', shoot: 'shot', show: 'showed', shrink: 'shrank', shut: 'shut',
  sing: 'sang', sink: 'sank', sit: 'sat', slay: 'slew', sleep: 'slept', slide: 'slid', sling: 'slung', slit: 'slit', speak: 'spoke',
  speed: 'sped', spend: 'spent', spin: 'spun', spit: 'spat', split: 'split', spread: 'spread', spring: 'sprang', stand: 'stood',
  steal: 'stole', stick: 'stuck', sting: 'stung', stride: 'strode', strike: 'struck', string: 'strung', strive: 'strove', swear: 'swore',
  sweep: 'swept', swim: 'swam', swing: 'swung', take: 'took', teach: 'taught', tear: 'tore', tell: 'told', think: 'thought', throw: 'threw',
  thrust: 'thrust', tread: 'trod', undergo: 'underwent', understand: 'understood', undertake: 'undertook', undo: 'undid', uphold: 'upheld',
  upset: 'upset', wake: 'woke', wear: 'wore', weave: 'wove', wed: 'wed', weep: 'wept', win: 'won', wind: 'wound', withdraw: 'withdrew',
  withhold: 'withheld', withstand: 'withstood', write: 'wrote', wet: 'wet', oversee: 'oversaw', retake: 'retook', retell: 'retold', unbar: 'unbarred', worship: 'worshipped',
};

/** regular verbs the game's lines use: the first words of its choices, and the verbs of its news */
const REGULAR = `
  abandon abdicate abide abstain wreck pen accept accuse acquit act adapt add adopt advance agree aim allow ally answer apologise appeal appear
  apply appoint apprentice approve argue arm arrange arrest arrive ask assume attach attack attempt attend auction avenge avoid await
  back ban banish bar bark beg behead believe besiege betray betroth billet blame bless block blockade boast borrow bow bribe bridge
  burn bury call calm campaign cancel canvass cap capture carry cashier celebrate challenge champion change charge charm chase cheat
  cheer claim clean clear climb close collect command commit commute compel complain complete concede congratulate condemn confess confiscate confront
  consecrate consider consult contest continue convict copy correct count court cover crack craft cross crown crucify crush cure curse
  dare decide declare decimate decline dedicate default defeat defend defer defy delay deliver demand denounce deny depart depose deserve
  desert destroy devote dictate die dine disagree discharge discover discredit dismiss disown display distribute divide divorce donate
  doubt drag drill drop drown earn elect emancipate embrace employ end endow enforce enjoy enlist enrol enter entertain entrench equip
  escape escort establish exchange excuse execute exile expel expiate explain expose extend face fail fear fine finish fix flatter
  flog follow force form fortify found free fulfil gamble garrison gather govern grab grant greet grieve guard guess guide haggle hail halt hand
  harden hasten hate head heal help hire honour hope host hug hunt hurry ignore imprison improve impress inform inherit insist insult intend
  introduce invade invent invest invite join joke judge jump kill kiss knock land last laugh launch lean learn lie lift like limit
  linger list listen live lodge look love man manage march marry master match matter mount mourn move murder name need negotiate
  nominate note obey object observe obtain occupy offer omit open oppose order organise outlaw overlook own owe paint pardon pass patrol permit
  persuade petition pick pitch place plan plant play please pledge plot plunder point post pour praise pray preach prefer prepare present
  preserve press pretend prevent proclaim promise prop propose proscribe prosecute protect protest prove provide publish pull punish purge push
  question raise ransom reach recall recant receive recognise recommend reconcile recover recruit refer reform refuse regret reign reject
  fire file rout adjust rejoice relieve remain remember remind remit remove rename rent repair repeat replace reply report reprimand request require rescue
  resign resist resolve respond requisition rest restore retain retire retreat return reveal revise revolt reward roll ruin rule sack sacrifice
  sail salute save scorn scout seal search seat second secure seize serve settle shadow shame share shield shore shout side sign signal slip smash sound
  spare spy start starve stay steer step stop store storm study submit succeed sue suffer suggest summon supply support surrender surround
  suspect swallow talk tax thank threaten tip tolerate touch trace trade train transfer travel trust try turn uncover understate unite
  urge use veil visit vote vow wait walk wall want warn wash watch water wave weigh welcome wish wonder work worry worship wound yield
  acknowledge admire advise announce applaud award bargain bathe check clap commend confer counsel disband double dress endure feast fill fold halve hush lack erupt vanish
  default isolate load lock melt mock nod nudge pension quote rage raid roam recite release renew surprise treat volunteer
  accompany admonish aid alter amuse anoint assemble assign assist assure atone audit bake beckon bid boil breathe
  bridle brush carve censure chant chat chew chop cite coax comb comfort compare compose conceal conclude conduct
  confirm conquer conspire construct contribute convince cook cough crawl crouch cry curb dance dangle date declaim
  decorate descend describe detain dig dip direct disinherit dispatch dispose dispute dissolve dive dodge drain empty
  encourage engage engrave entrust erase evict examine exempt exhibit expand explore fasten fence fetch fish flap float
  fumble fund gallop gasp gaze gild glance glare grin grip groan growl grumble grunt guarantee hammer handle harangue
  harness haul heap heed hesitate hoard hoist howl hum humble hurl imagine imitate impose indulge inquire insert
  inspect install instruct intercept interrogate interrupt intervene invert invoke jot kick kindle knit lash lecture
  lengthen levy lick limp loosen lower lure maintain measure meddle mediate mend mention mingle miscount moan mop
  mutter nail narrow neglect nibble nurse oblige oversee pack patch peel perch perform pin plaster plough pocket poke
  polish ponder postpone practise predict preside prod produce profane prolong pronounce prorogue provoke prune pursue
  quarrel quash quell rattle rearrange reassure rebuke reckon recount reduce refill reinforce rejoin reopen repeal
  resent resume retake retell retort retrace reunite revive revoke ridicule rinse rouse row rub salvage savage scatter
  scold scrape scratch scream scribble scrub seethe segregate sever shake sharpen shave shift shiver shorten shrug sigh
  sketch skim slam smear smell smile smooth snap snatch sneer sneeze sniff snore snort snub soak soften soothe sort sow
  speculate splash spoil sponsor squeeze squint stab stack stagger stake stammer stamp stare startle stir stitch stoop
  straighten strangle strengthen stretch strip stroke stroll struggle stumble stutter summarise supervise suppress
  survive swap sway sweeten switch sympathise tame tap taste tease tend terminate thatch tidy tie tighten toast toss
  tow trample translate trap treasure tremble trick trim trudge tuck tug tumble tune twist unbar unfold unload unlock
  unpack unroll unseal untie unveil uproot usher vacate venture violate wake waken wander warm waste weaken weed wet
  whip whisper whistle whitewash widen wipe withdraw wither wrap wrestle yawn yell
  spell smoke bale roast rob dice pole unchain swat race chalk faint pound house crow
`.trim().split(/\s+/);

/** verbs that take a doubled consonant in the past (admit → admitted) beyond the one-syllable rule */
const DOUBLE = new Set(['admit', 'commit', 'permit', 'submit', 'omit', 'acquit', 'refer', 'prefer', 'confer', 'defer', 'transfer', 'regret', 'compel', 'expel', 'propel', 'repel', 'rebel', 'control', 'patrol', 'occur', 'equip', 'outwit', 'abet', 'enrol', 'extol']);

const VERBS = new Set<string>([...Object.keys(IRREGULAR), ...REGULAR]);
/** verbs that are as often nouns ("the votes", "his hand", "a fine"): verbs only where nothing else fits */
const NOUNISH = new Set(['house', 'race', 'dice', 'pole', 'crow', 'chalk', 'smoke', 'spell', 'roast', 'fire', 'file', 'rout', 'audit', 'fish', 'fund', 'bid', 'date', 'stamp', 'nail', 'plaster', 'levy', 'savage', 'stake', 'wet', 'fence', 'drain', 'spoil', 'sort', 'smile', 'groan', 'cough', 'quarrel', 'smell', 'curb', 'whistle', 'scratch', 'polish', 'row', 'patch', 'lecture', 'heap', 'pin', 'stroke', 'toast', 'trap', 'trick', 'waste', 'weed', 'whip', 'whisper', 'warm', 'tie', 'taste', 'stack', 'switch', 'stretch', 'splash', 'snap', 'sigh', 'shrug', 'shift', 'scream', 'rattle', 'pocket', 'poke', 'pack', 'nurse', 'measure', 'lash', 'knit', 'kick', 'handle', 'hammer', 'guarantee', 'grip', 'grin', 'glance', 'float', 'dispute', 'direct', 'dance', 'cry', 'crouch', 'cook', 'comfort', 'chat', 'brush', 'aid', 'narrow', 'empty', 'humble', 'lower', 'venture', 'treasure', 'tap', 'tune', 'tug', 'twist', 'trim', 'tease', 'swap', 'struggle', 'stroll', 'stir', 'stare', 'stab', 'smooth', 'sketch', 'strip', 'repeal', 'dispatch', 'dip', 'hum', 'howl', 'growl', 'plough', 'sway', 'yawn', 'yell', 'tow', 'toss', 'shiver', 'prune', 'bargain', 'check', 'counsel', 'double', 'dress', 'feast', 'fill', 'fold', 'load', 'lock', 'panic', 'pension', 'quote', 'release', 'surprise', 'treat', 'award', 'lack', 'reign', 'back', 'bar', 'court', 'post', 'wall', 'bridge', 'shadow', 'fine', 'second', 'garrison', 'shore', 'lean', 'own', 'exile', 'honour', 'order', 'return', 'rule', 'play', 'love', 'vote', 'name', 'face', 'hand', 'step', 'work', 'land', 'water', 'man', 'seat', 'store', 'guard', 'force', 'block', 'cover', 'master', 'champion', 'host', 'sound', 'press', 'rent', 'cap', 'tip', 'pitch', 'guide', 'count', 'share', 'shout', 'trace', 'draw', 'ransom', 'wave', 'roll', 'lodge', 'fix', 'mount', 'search', 'contest', 'purge', 'drill', 'chase', 'joke', 'desert', 'bow', 'march', 'charge', 'report', 'promise', 'claim', 'demand', 'offer', 'reward', 'plan', 'act', 'appeal', 'pass', 'end', 'start', 'match', 'study', 'judge', 'arm', 'list', 'note', 'fear', 'hope', 'need', 'want', 'wish', 'last', 'mean', 'like', 'matter', 'light', 'present', 'object', 'question', 'signal', 'supply', 'support', 'change', 'display', 'escort', 'found', 'cast', 'spring', 'ring', 'string', 'wind', 'bear', 'deal', 'cost', 'set', 'cut', 'hit', 'fall', 'rise', 'run', 'ride', 'swim', 'show', 'stand', 'sack', 'wound', 'place', 'point', 'protest', 'rest', 'sail', 'trade', 'train', 'travel', 'visit', 'wonder', 'kiss', 'knock', 'jump', 'pull', 'touch', 'murder', 'tax', 'plot', 'drop', 'gamble', 'feed', 'lie', 'stay', 'turn', 'walk', 'talk', 'look', 'call', 'help', 'cross', 'free', 'close', 'open', 'spy', 'crown', 'curse', 'cure', 'dare', 'doubt', 'heal', 'kill', 'side', 'form', 'shield', 'scout', 'default', 'complete', 'head']);
/** what a verb's object or complement may start with ("charm the company", "work them hard") */
const OBJECT = new Set(['the', 'a', 'an', 'his', 'her', 'their', 'your', 'its', 'our', 'my', 'him', 'them', 'it', 'us', 'me', 'every', 'all', 'no', 'out', 'up', 'down', 'off', 'away', 'on', 'in', 'to', 'with', 'for', 'at', 'back', 'nothing', 'everything', 'some', 'more', 'what', 'whatever', 'each', 'both', 'this', 'that', 'these', 'those', 'one', 'two', 'three', 'home', 'yourself', 'himself', 'over', 'through', 'into', 'by', 'from']);
/** a word after which the next is a noun, not a verb ("the votes", "his will", "a rise") */
const NOUN_BEFORE = new Set(['a', 'an', 'the', 'his', 'her', 'their', 'your', 'its', 'our', 'my', 'this', 'that', 'these', 'those', 'every', 'each', 'no', 'any', 'some', 'whose', 'of', 'to', 'in', 'on', 'at', 'by', 'for', 'with', 'from', 'into', 'than', 'as', 'new', 'old', 'great', 'good', 'last', 'first', 'free', 'own', 'whole', "people's", 'such', 'ill', 'is', 'was', 'are', 'were', 'be', 'been']);

/** "admit" → "admitted", "go" → "went", "force-march" → "force-marched" */
export function pastOf(verb: string): string {
  const v = verb.toLowerCase();
  if (v.includes('-')) { const i = v.lastIndexOf('-'); return v.slice(0, i + 1) + pastOf(v.slice(i + 1)); }
  if (IRREGULAR[v]) return IRREGULAR[v];
  if (v.endsWith('e')) return `${v}d`;
  if (/[^aeiou]y$/.test(v)) return `${v.slice(0, -1)}ied`;
  if (DOUBLE.has(v) || /^[^aeiou]*[aeiou][bdgklmnprt]$/.test(v) || (v.length > 4 && /[^aeiou][aeiou]l$/.test(v))) return `${v}${v.slice(-1)}ed`;
  return `${v}ed`;
}

/** "go" → "goes", "carry" → "carries" */
function thirdOf(v: string): string {
  if (v === 'be') return 'is';
  if (v === 'have') return 'has';
  if (v === 'do') return 'does';
  if (/(s|sh|ch|x|z|o)$/.test(v)) return `${v}es`;
  if (/[^aeiou]y$/.test(v)) return `${v.slice(0, -1)}ies`;
  return `${v}s`;
}
/** every known verb's third person, back to its base ("goes" → "go") */
const THIRD = new Map<string, string>([...VERBS].filter((v) => v !== 'be' && v !== 'have' && v !== 'do').map((v) => [thirdOf(v), v]));
/** every simple past the rules can make: a word already in the past is left alone */
const PASTS = new Set<string>([...VERBS].map(pastOf));

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const unstop = (t: string) => t.replace(/[.!]$/, '');
const stop = (t: string) => (/[.!?…”"']$/.test(t) || /[.!?]\)$/.test(t) ? t : `${t}.`);

/** quoted speech out of the way while the rules run, and back again after */
function shield(text: string): { text: string; back: (t: string) => string } {
  const held: string[] = [];
  const out = text.replace(/"[^"]*"|“[^”]*”/g, (m) => { held.push(m); return `\u0001${held.length - 1}\u0001`; });
  return { text: out, back: (t) => t.replace(/\u0001(\d+)\u0001/g, (_m, i) => held[Number(i)]) };
}

/** the man the annals speak of: named the first time in a line, then he/him/his */
export class Who {
  told = false;
  constructor(readonly name: string) {}
  he(): string { const w = this.told ? 'he' : this.name; this.told = true; return w; }
  him(): string { const w = this.told ? 'him' : this.name; this.told = true; return w; }
  his(): string { const w = this.told ? 'his' : this.name.endsWith('s') ? `${this.name}'` : `${this.name}'s`; this.told = true; return w; }
}

type Tok = { w: string; word: boolean };
function tokens(t: string): Tok[] {
  return [...t.matchAll(/([A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'’-]*)|([^A-Za-z\u00C0-\u024F]+)/g)].map((m) => ({ w: m[0], word: !!m[1] }));
}
/** a separator that ends a clause, so that the next words start afresh (": ", "; ", ". ", " — ", a quotation) */
const BREAK = /[:;.!?—–\u0001]/;
/** the index of the next (step 1) or last (step −1) word within the clause, or −1 */
function near(toks: Tok[], i: number, step: 1 | -1): number {
  for (let j = i + step; j >= 0 && j < toks.length; j += step) {
    if (toks[j].word) return j;
    if (BREAK.test(toks[j].w)) return -1;
  }
  return -1;
}
const wordAt = (toks: Tok[], j: number) => (j >= 0 && j < toks.length ? toks[j].w.toLowerCase().replace(/’/g, "'") : '');
/** drop a word and the space after it ("has died" → "died") */
function drop(toks: Tok[], i: number): void {
  toks[i].w = '';
  const sp = toks[i + 1];
  if (sp && !sp.word) sp.w = sp.w.replace(/^ /, '');
}

/** "you" with the auxiliary after it, in the past ("you are" → "he was") */
const AUX_AFTER_YOU: Record<string, string> = { are: 'was', were: 'was', have: 'had', had: 'had', will: 'would', would: 'would', can: 'could', cannot: 'could not', could: 'could', do: 'did', did: 'did', must: 'had to', may: 'might', might: 'might', should: 'should', shall: 'would', ought: 'ought' };
const YOU_CONTRACTED: Record<string, string> = { "you're": 'was', "you've": 'had', "you'll": 'would', "you'd": 'would' };
/** the other auxiliaries in the present, and their past */
const AUX: Record<string, string> = { is: 'was', are: 'were', "isn't": "wasn't", "aren't": "weren't", has: 'had', have: 'had', "hasn't": "hadn't", "haven't": "hadn't", does: 'did', "doesn't": "didn't", "won't": "wouldn't", cannot: 'could not', "can't": "couldn't" };
/** words before which "have" is not the present ("to have", "would have") */
const MODAL = new Set(['to', 'will', 'would', 'could', 'should', 'shall', 'might', 'must', 'may', 'can', 'not', 'cannot', 'never']);
/** the news verbs a plural subject takes in the present ("the Gaetuli rise", "the censors name") */
const NEWS = new Set(['settle', 'vanish', 'surprise', 'raid', 'roam', 'land', 'wipe', 'tear', 'attack', 'overrun', 'seize', 'fence', 'rise', 'fall', 'set', 'name', 'elect', 'vote', 'choose', 'declare', 'march', 'flee', 'come', 'go', 'take', 'win', 'lose', 'refuse', 'agree', 'meet', 'gather', 'hail', 'recall', 'restore', 'offer', 'send', 'give', 'sail', 'fight', 'rebel', 'revolt', 'surrender', 'cheer', 'mourn', 'demand', 'find', 'make', 'hold', 'carry', 'pass', 'reject', 'accept', 'condemn', 'acquit', 'raise', 'break', 'burn', 'sack', 'besiege', 'defeat', 'crush', 'invade', 'cross', 'return', 'arrive', 'leave', 'enter', 'throw', 'strike', 'kill', 'murder', 'proclaim', 'salute', 'depose', 'swear', 'appoint', 'grant', 'pardon', 'banish', 'want', 'say', 'stand', 'walk', 'call', 'remember', 'forget', 'know', 'see', 'hear', 'ask', 'pay', 'owe', 'keep', 'bring', 'begin', 'end', 'speak', 'think', 'wait', 'stay', 'turn', 'die', 'marry', 'divorce', 'look', 'default', 'complete', 'abide', 'side', 'fail', 'obey', 'pour', 'tell', 'live']);
/** plurals without an s ("the people make it law") */
const PLURAL = /^(people|men|women|children|cattle|plebs)$/;
/** verbs that take "of" ("think of", "dispose of"); any other word that has "of" after it in a list is a noun ("praise of his verses") */
const TAKES_OF = new Set(['think', 'hear', 'speak', 'dispose', 'tell', 'learn', 'dream', 'beware', 'approve', 'complain', 'accuse', 'be', 'die', 'boast', 'repent', 'talk']);
/** verbs that may stand alone after "and", with nothing to say what they did ("open your eyes and look") */
const ALONE = new Set(['look', 'talk', 'march', 'walk', 'wait', 'rest', 'ride', 'turn', 'run', 'stay', 'sail', 'drop', 'dance', 'smile', 'help', 'fall', 'rise', 'stand', 'knock', 'shout', 'cry', 'stare', 'bow', 'return', 'swim']);

/** "you" (and the verb after it) at token i: the subject or the object of its clause */
/** adverbs that may stand between "you" and its verb ("you alone saved", "you always have") */
const YOU_ADVERB = new Set(['alone', 'always', 'never', 'really', 'only', 'still', 'once', 'also', 'too', 'truly', 'yourself', 'all', 'both', 'ever', 'often', 'rarely', 'already', 'just']);
/** words after which "you" is an object, whatever follows ("have you excused", "let you go") */
const YOU_OBJECT = new Set(['have', 'had', 'let', 'make', 'made', 'see', 'saw', 'want', 'wanted', 'keep', 'kept', 'find', 'found', 'leave', 'left', 'get', 'got', 'thank', 'told', 'tell', 'give', 'gave', 'ask', 'asked', 'help', 'helped', 'for', 'to', 'with', 'by', 'from', 'against', 'at', 'on', 'of', 'about', 'without', 'behind', 'like', 'upon', 'beside']);

/** "both of you" is more than the man himself */
const COUNTED = /^(two|three|four|both|all|rest)$/;

function youAt(toks: Tok[], i: number, who: Who, cased: (x: string) => string): boolean {
  const pw = wordAt(toks, near(toks, i, -1));
  let ni = near(toks, i, 1);
  if (YOU_ADVERB.has(wordAt(toks, ni)) && near(toks, ni, 1) >= 0) ni = near(toks, ni, 1);
  const nw = wordAt(toks, ni);
  if (ni >= 0 && AUX_AFTER_YOU[nw]) { toks[i].w = cased(who.he()); toks[ni].w = AUX_AFTER_YOU[nw]; return true; }
  if (!YOU_OBJECT.has(pw)) {
    if (ni >= 0 && VERBS.has(nw) && !(NOUNISH.has(nw) && near(toks, ni, 1) >= 0 && !OBJECT.has(wordAt(toks, near(toks, ni, 1))))) { toks[i].w = cased(who.he()); toks[ni].w = pastOf(nw); return true; }
    if (ni >= 0 && (PASTS.has(nw) || /ed$/.test(nw))) { toks[i].w = cased(who.he()); return true; }
  }
  toks[i].w = cased(who.him());
  return false;
}

/**
 * A log sentence in the annalist's voice: "you" becomes the man (by name the first time, then he/him/his), and the
 * verb of each clause goes into the past ("Disaster strikes your insula" → "Disaster struck Marcus' insula").
 */
export function pastVoice(text: string, name: string, who = new Who(name)): string {
  const sh = shield(text);
  const toks = tokens(sh.text);
  let done = false; // the clause's verb is in the past already, or has been put there
  let at = -10; // where it was: a verb joined to it by "and" follows it ("rises and marches")
  let fresh = true; // at the start of a clause
  let mine = false; // the clause's subject is the man himself ("you speak …, and need no interpreter")
  let opened = false; // after ", and": a new clause, with a subject of its own or the last one's ("…, and the censors strike him")
  let apposed = false; // a participle stood after the subject ("The Frisii, squeezed for a tribute, hang the soldiers …")
  let comma = false; // a comma since the last verb: another subject and its verb may follow
  let rel = false; // in "what you owed him", a subject whose verb is still to come
  let inSub = false; // in a clause of its own, where only a verb beyond doubt is put in the past
  let many = false; // the last verb had a plural subject ("the legions tear down …, and hail")
  let sentence = true; // at the start of a sentence: only there does a word take a capital
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (!t.word) {
      if (BREAK.test(t.w)) { done = false; fresh = true; opened = false; mine = false; rel = false; inSub = false; many = false; apposed = false; comma = false; } else if (/,/.test(t.w)) comma = true;
      if (/[.!?]["”’)]*\s+$/.test(t.w)) sentence = true;
      continue;
    }
    const first = fresh; fresh = false;
    const capital = sentence; sentence = false;
    const cased = (x: string) => (capital ? cap(x) : x);
    const w = t.w; const lw = wordAt(toks, i);
    const prev = wordAt(toks, near(toks, i, -1)); const pi = near(toks, i, -1);
    const next = wordAt(toks, near(toks, i, 1));
    if (w === name) { who.told = true; continue; }
    if (/^(and|but|so|yet)$/.test(lw) && /,\s*$/.test(toks[i - 1]?.w ?? '')) { done = false; opened = true; continue; }
    if (/^(he|she|it|they)$/.test(lw) && /,\s*$/.test(toks[i - 1]?.w ?? '')) done = false; // "Raised a slave, she stays a slave"
    if (lw === 'you' && prev === 'of' && COUNTED.test(wordAt(toks, near(toks, pi, -1)))) { t.w = 'them'; continue; }
    if (lw === 'you') { if (youAt(toks, i, who, cased)) { done = true; mine = true; at = near(toks, i, 1); } continue; }
    if (YOU_CONTRACTED[lw]) { t.w = cased(`${who.he()} ${YOU_CONTRACTED[lw]}`); done = true; at = i; continue; }
    if (lw === 'your') { t.w = /^(house|family|line)$/.test(next) ? cased('the') : cased(who.his()); continue; }
    if (lw === 'yours') { t.w = who.his(); continue; }
    if (lw === 'yourself') { t.w = 'himself'; continue; }
    if (w !== w.toLowerCase() && !first) continue; // a capital mid-clause is a name or a title, not a verb
    // "Nerva is dead" as the news itself: he died ("word comes that Nerva is dead" stays "was dead")
    if (lw === 'is' && next === 'dead' && !done) {
      const di = near(toks, i, 1), after = toks.slice(di + 1).map((x) => x.w).join('');
      if (/^(\.|$|,(?! (and )?buried)| and has )/.test(after) && !toks.slice(0, i).some((x) => /^that$/i.test(x.w) || /:/.test(x.w))) { drop(toks, i); toks[di].w = 'died'; done = true; at = i; continue; }
    }
    if (opened && lw === 'what') { rel = true; continue; }
    if (/^(that|which|who|whom|when|while|until|because|where|what)$/.test(lw)) { if (done) { done = false; inSub = true; } continue; } // a clause of its own ("storms took so many that your share pays nothing")
    if (rel && done && THIRD.has(lw) && /^(him|her|them|it|me)$/.test(prev)) { t.w = pastOf(THIRD.get(lw)!); rel = false; at = i; continue; }
    // "a friendship he means to repay", "now reigns as king": a verb wherever it stands
    if (THIRD.has(lw) && (/^(he|she|it)$/.test(prev) || (/^(now|still)$/.test(prev) && NOUNISH.has(THIRD.get(lw)!)))) { t.w = pastIn(THIRD.get(lw)!, next); done = true; at = i; comma = false; opened = false; continue; }
    if ((lw === 'may' || lw === 'shall') && (VERBS.has(next) || next === 'have')) { t.w = cased(lw === 'may' ? 'might' : 'should'); done = true; at = i; continue; }
    // the auxiliaries, wherever they stand
    if ((lw === 'has' || lw === 'have') && next === 'died') { drop(toks, i); done = true; at = i; continue; }
    if (AUX[lw] && !(lw === 'have' && MODAL.has(prev))) { t.w = cased(AUX[lw]); done = true; at = i; continue; }
    if (lw === 'do' && next === 'not' && !MODAL.has(prev)) { t.w = cased('did'); done = true; at = i; continue; }
    if ((lw === 'will' || lw === 'can' || lw === 'must') && ((lw === 'can' && next) || VERBS.has(next) || next === 'not' || next === 'never') && !NOUN_BEFORE.has(prev)) { t.w = cased(lw === 'will' ? 'would' : lw === 'can' ? 'could' : 'had to'); done = true; at = i; continue; }
    if (/^let$/.test(wordAt(toks, near(toks, pi, -1))) || (pi >= 0 && prev === 'let')) continue; // ("let the consuls see")
    // the clause's own verb, once (and a verb joined to it)
    const proper = /^[A-Z]/.test(toks[near(toks, i, 1)]?.w ?? ''); // "sail out in hundreds of boats and raid Byzantium"
    const reach = i - at <= 14 || (many && proper && VERBS.has(lw)) || (THIRD.has(lw) && (!NOUNISH.has(THIRD.get(lw)!) || OBJECT.has(next))); // a third person after "and" is a verb however far off the first one was
    const joined = (done && reach && /^(and|then)$/.test(prev)) || (done && THIRD.has(lw) && (!NOUNISH.has(THIRD.get(lw)!) || OBJECT.has(next)) && /,\s*$/.test(toks[i - 1]?.w ?? '')) || // "laid down the office, dismisses his lictors"
      (many && done && VERBS.has(lw) && OBJECT.has(next) && /,\s*$/.test(toks[i - 1]?.w ?? '')) || // "The Caledonians rise in arms, attack the forts …"
      (apposed && VERBS.has(lw) && OBJECT.has(next) && /,\s*$/.test(toks[i - 1]?.w ?? '')) ||
      (done && comma && THIRD.has(lw) && !NOUNISH.has(THIRD.get(lw)!) && OBJECT.has(next) && /^[A-Z]/.test(toks[pi]?.w ?? '')) || // "Paulinus crossed the Atlas, Geta beats the Moors"
      (opened && /^(and|then|but)$/.test(prev));
    if (done && !joined) continue;
    // after "the", "his", "Marcus'", "the year's" comes a noun ("the year's keep", "Marcus' works")
    if (!joined && ((NOUN_BEFORE.has(prev) && !(prev === 'that' && THIRD.has(lw) && (inSub || OBJECT.has(next)))) || /['’]s?$/.test(prev))) continue;
    if ((PASTS.has(lw) || (/ed$/.test(lw) && /,\s*$/.test(toks[i - 1]?.w ?? ''))) && !VERBS.has(lw) && !THIRD.has(lw)) { if (!done && /,\s*$/.test(toks[i - 1]?.w ?? '')) apposed = true; done = true; at = i; opened = false; comma = false; continue; }
    const base = THIRD.get(lw);
    const subjectish = pi >= 0 && (/^[A-Z]/.test(toks[pi].w) || /^(he|she|it|who|which|that|they)$/.test(prev));
    // a word with a verb of its own after it is that verb's subject ("Roman arms are defeated")
    if (/^(is|are|was|were|has|have|had|will|would|can|could|may|might|must)$/.test(next)) continue;
    // "Storms took enough": a word with a past after it is that verb's subject, a plural noun
    if (base && !joined && !subjectish && PASTS.has(next) && !VERBS.has(next)) continue;
    if (base) {
      if (!NOUNISH.has(base) || joined || subjectish || next === 'due' || (!inSub && /^(the|a)$/.test(wordAt(toks, near(toks, pi, -1))) && (OBJECT.has(next) || next === 'without')) || (!inSub && /^(with|in|to|at)$/.test(next) && pi >= 0) || (next === '' && /,\s*$/.test(toks[i - 1]?.w ?? ''))) { t.w = cased(base === 'lie' ? 'lay' : pastOf(base)); done = true; at = i; opened = false; }
      continue;
    }
    if (prev === 'who' && VERBS.has(lw) && OBJECT.has(next)) { t.w = pastOf(lw); done = true; at = i; opened = false; many = true; continue; } // "the soldiers who collect it"
    if (joined && mine && VERBS.has(lw) && (!NOUNISH.has(lw) || OBJECT.has(next))) { t.w = pastOf(lw); done = true; at = i; opened = false; continue; }
    if (apposed && joined && VERBS.has(lw)) { t.w = pastOf(lw); done = true; at = i; opened = false; many = true; continue; }
    if (joined && many && VERBS.has(lw) && (!NOUNISH.has(lw) || OBJECT.has(next) || proper)) { t.w = pastOf(lw); done = true; at = i; opened = false; continue; }
    if (NEWS.has(lw) && pi >= 0 && (joined || subjectish || /(s|i|ae)$/.test(prev) || PLURAL.test(prev) || (!NOUNISH.has(lw) && !inSub && OBJECT.has(next)))) { t.w = cased(pastOf(lw)); done = true; at = i; opened = false; many = true; }
  }
  let out = toks.map((x) => x.w).join('');
  // a shouted rubric in the log ("WAR:", "VICTORY!") is a plain one in the annals
  out = out.replace(/^([A-Z]{3,})(?=[:!])/, (m) => cap(m.toLowerCase()));
  return cap(sh.back(out));
}

/** words after which a verb is not joined on but governs a noun ("help for the poor", "land to the veterans") */
const LINK_STOP = new Set(['for', 'of', 'to', 'and', 'or', 'from', 'in', 'at', 'on', 'with', 'by', 'than']);
/** words that open a clause of its own, whose verb is in the present too ("until the storm passes", "men who hold land") */
const SUBORDINATE = new Set(['until', 'when', 'as', 'if', 'while', 'because', 'before', 'after', 'unless', 'since', 'though', 'although', 'who', 'which', 'that', 'what', 'whatever', 'where', 'whoever', 'how', 'whether']);
/** participles that are not the simple past ("the king the Germans have chosen") */
const PARTICIPLE = /^(been|chosen|given|taken|done|gone|seen|known|come|fallen|broken|written|sworn|won|drawn|risen|run|sung|become|begun|eaten|forgotten|hidden|spoken|stolen|thrown|torn|worn)$/;
/** the past of a verb where the next word decides it ("lie low" → "lay low", "lie" alone → "lied") */
const pastIn = (lw: string, next: string) => (lw === 'lie' && /^(low|still|down|in|hidden|quiet|awake|with|beside|there)$/.test(next) ? 'lay' : pastOf(lw));
/** is this word (lower case) a verb the rules know ("force-march" by its last part)? */
export const isVerb = (lw: string) => VERBS.has(lw.includes('-') ? lw.slice(lw.lastIndexOf('-') + 1) : lw);

/** is this word (lower case) a verb's third person ("names", "stands")? */
export const isThird = (lw: string) => THIRD.has(lw);
/** is this word (lower case) a simple past the rules know ("owed", "took")? */
export const isPast = (lw: string) => PASTS.has(lw);

/** an imperative clause in the past ("Pay your own slaves to fight the fire" → "paid his own slaves to fight the fire"), or null */
function imperativePast(clause: string, who: Who): string | null {
  const sh = shield(clause.trim());
  const toks = tokens(sh.text);
  let vi = toks.findIndex((t) => t.word);
  if (vi < 0) return null;
  // an adverb may come first ("Politely decline")
  if (/ly$/i.test(toks[vi].w) && !VERBS.has(wordAt(toks, vi))) {
    const ni = near(toks, vi, 1);
    if (ni < 0 || /,/.test(toks.slice(vi + 1, ni).map((x) => x.w).join(''))) return null;
    toks[vi].w = toks[vi].w.toLowerCase();
    vi = ni;
  }
  const lead = wordAt(toks, vi);
  if (lead === 'never' || lead === "don't" || (lead === 'do' && wordAt(toks, near(toks, vi, 1)) === 'not')) {
    // "Never give battle" → "never gave battle"; "Do not pay" → "did not pay"
    let ni = near(toks, vi, 1);
    if (lead === 'do') { drop(toks, ni); ni = near(toks, ni, 1); toks[vi].w = 'did not'; } else if (lead === "don't") toks[vi].w = 'did not';
    else toks[vi].w = 'never';
    if (ni < 0 || !VERBS.has(wordAt(toks, ni))) return null;
    if (lead === 'never') toks[ni].w = pastIn(wordAt(toks, ni), wordAt(toks, near(toks, ni, 1)));
    vi = ni;
  } else {
    if (!isVerb(lead) || (toks[vi].w !== cap(lead) && toks[vi].w !== lead)) return null;
    if (NOUNISH.has(lead) && /^\s*[,:]/.test(toks[vi + 1]?.w ?? '')) {
      // "Water, barley and no more feasts" is a list; "Stay, and pay" or "Charge: close fast" a deed
      const after = wordAt(toks, vi + 2);
      if (!VERBS.has(after) && after !== 'and' && after !== 'then') return null;
    }
    toks[vi].w = pastIn(lead, wordAt(toks, near(toks, vi, 1)));
  }
  let told = -9; // where the last verb of a clause within it stood
  let sub = -1; // where a clause of its own began ("until the storm passes")
  for (let i = vi + 1; i < toks.length; i++) {
    const t = toks[i];
    if (!t.word) continue;
    const lw = wordAt(toks, i);
    const pi = near(toks, i, -1);
    const prev = wordAt(toks, pi);
    const sep = toks[i - 1]?.w ?? '';
    const after = near(toks, i, 1);
    const nextW = wordAt(toks, after);
    // a verb joined to it ("Attend and charm the company", "Go out ..., and make your own offering", "Settle: give him the land")
    const colon = /[:—]\s*$/.test(sep);
    const linked = /^(and|or|then|but)$/.test(prev) || /[,;:—]\s*$/.test(sep);
    const commaAnd = /^(and|then)$/.test(prev) && pi > 0 && /,\s*$/.test(toks[pi - 1].w);
    const plain = t.w === lw || (colon && t.w === cap(lw));
    if (linked && plain && VERBS.has(lw) && lw !== 'like' && !(lw === 'have' && prev === 'to')) {
      // "Tell her to leave him and come home": the second verb hangs on the "to" of the first
      if (prev === 'and' && !/,\s*$/.test(toks[pi - 1]?.w ?? '') && toks.slice(vi, pi).some((x, k, xs) => x.w.toLowerCase() === 'to' && VERBS.has(xs[k + 2]?.w ?? '') && !xs.slice(k).some((y) => /[,;:—]/.test(y.w)))) continue;
      const nounish = NOUNISH.has(lw);
      const takes = after >= 0 ? (OBJECT.has(nextW) || TAKES_OF.has(lw) || !LINK_STOP.has(nextW)) : commaAnd || colon || (ALONE.has(lw) && prev === 'and');
      if ((!nounish || takes) && !(nextW === 'of' && !TAKES_OF.has(lw))) {
        t.w = pastIn(lw, nextW);
        if (colon) toks[i - 1].w = sep.replace(/[:—]\s*$/, (m) => `${m.startsWith('—') ? ' —' : ':'} ${who.he()} `).replace(/^\s+(?=—)/, ' ');
        continue;
      }
    }
    if (SUBORDINATE.has(lw)) { sub = i; continue; }
    if (lw === 'you' && prev === 'of' && COUNTED.test(wordAt(toks, near(toks, pi, -1)))) { t.w = 'them'; continue; }
    if (lw === 'you') { youAt(toks, i, who, (x) => x); continue; }
    if (YOU_CONTRACTED[lw]) { t.w = `${who.he()} ${YOU_CONTRACTED[lw]}`; continue; }
    if (lw === 'your' || lw === 'yours') { t.w = 'his'; continue; }
    if (lw === 'yourself' || lw === 'myself') { t.w = 'himself'; continue; }
    if (lw === 'me') { t.w = 'him'; continue; } // a button may speak as he does ("let me be a boy")
    if (lw === 'my' || lw === 'mine') { t.w = 'his'; continue; }
    if (lw === 'can' && (VERBS.has(nextW) || nextW === 'be') && !NOUN_BEFORE.has(prev)) { t.w = 'could'; continue; } // "a gift the house can afford"
    // "what he wants" → "what he wanted"; "until the storm passes" → "until the storm passed"; "men who hold land" → "men who held land"
    // what is asked for is not told as done ("Move that the cities be left free", "Urge that the envoys go home")
    const asked = sub >= 0 && wordAt(toks, sub) === 'that' && !/^(the|a|an)$/.test(wordAt(toks, near(toks, near(toks, sub, -1), -1))) && toks.slice(vi, sub).some((x) => /^(move|propose|ask|urge|beg|demand|request|order|insist|moved|proposed|asked|urged|begged|demanded|requested|ordered|insisted)$/i.test(x.w));
    const inClause = sub >= 0 && i - sub <= 8 && !asked;
    if (/^(he|she|it|they)$/.test(prev) || inClause) {
      const base = THIRD.get(lw);
      const plural = prev === 'who' || prev === 'they' || (inClause && lw !== 'be' && /[^s'’]s$/.test(prev) && !/^(his|this|its|as|is|was)$/.test(prev)); // "until the chests come"
      if (base && !(NOUN_BEFORE.has(prev) && prev !== 'that')) { t.w = base === 'lie' ? 'lay' : pastOf(base); sub = -1; }
      else if (AUX[lw] && !(lw === 'have' && MODAL.has(prev))) { t.w = AUX[lw]; sub = -1; }
      else if ((lw === 'may' || lw === 'can' || lw === 'shall') && (VERBS.has(nextW) || /^(not|never|be|have)$/.test(nextW))) { t.w = lw === 'may' ? 'might' : lw === 'can' ? 'could' : 'should'; sub = -1; }
      else if (lw === 'will' && !NOUN_BEFORE.has(prev) && (VERBS.has(nextW) || /^(not|never|always|be|have)$/.test(nextW))) { t.w = 'would'; sub = -1; } // ("as the will asks" is a noun)
      else if (plural && VERBS.has(lw) && (prev === 'they' || !NOUNISH.has(lw))) { t.w = pastOf(lw); sub = -1; }
      if (t.w !== lw) { told = i; continue; }
    }
    // the other verbs of the sentence: one tense to the end ("refused: the border was the border", "told him Rome paid what it pleased")
    const urged = asked || toks.slice(vi, i).some((x) => /^(move|propose|urge|insist|moved|proposed|urged|insisted)$/i.test(x.w));
    const shown = /^(this|that|these|those|now|still)$/.test(prev);
    if (urged || (NOUN_BEFORE.has(prev) && !shown)) continue;
    if (/^(is|are|has|does|isn't|aren't|hasn't|doesn't)$/.test(lw)) { t.w = AUX[lw]; told = i; continue; }
    if (lw === 'have' && /s$|^(men|people|they|who)$/.test(prev) && (isPast(nextW) || PARTICIPLE.test(nextW))) { t.w = 'had'; told = i; continue; }
    if ((lw === 'do' && nextW === 'not') || (/^(will|can|may|shall)$/.test(lw) && (nextW || /^(he|she|they|it|everyone)$/.test(prev)) && !LINK_STOP.has(nextW) && !/['’]s?$/.test(prev) && /^\s*$/.test(nextW ? toks[i + 1]?.w ?? '' : ''))) { t.w = lw === 'do' ? 'did' : lw === 'will' ? 'would' : lw === 'can' ? 'could' : lw === 'may' ? 'might' : 'should'; told = i; continue; }
    const third = THIRD.get(lw), before = near(toks, pi, -1), named = pi > vi && /^[A-Z]/.test(toks[pi].w) && !/['’]s?$/.test(prev);
    if (third && t.w === lw && (named || shown || (/^(the|a|first|his|her|their|neither|own)$/.test(wordAt(toks, before)) && !LINK_STOP.has(prev) && (!NOUNISH.has(third) || OBJECT.has(nextW))) || (told === pi - 2 && /^(and|or)$/.test(prev)) || (told > 0 && prev === 'and' && /,\s*$/.test(toks[pi - 1]?.w ?? '') && (!NOUNISH.has(third) || OBJECT.has(nextW))))) { t.w = pastIn(third, nextW); told = i; }
  }
  return sh.back(toks.map((x) => x.w).join(''));
}

/** a text's sentences: not split at the dot of a Roman first name ("Give her to M. Aurelius.") */
export function sentencesOf(t: string): string[] {
  return t.split(/(?<!(?:^|[\s(])(?:[A-Z]|M'|Sp|Ti|Cn|Ser|Sex|Ap|Mam|Num|St)\.)(?<=[.!?])\s+(?=[A-Z])/);
}

/** first words that mark a choice as something said, not done ("So be it.", "I will serve the Republic.") */
const SAID = /^(I|I'm|I'll|I've|I'd|My|We|We'll|Our|So|Yes|No|Not|Never|Excellent|Splendid|Well|Such|Rome|It|One day|Dreams|For|Forward)\b/;
/** a finite verb in a choice that is a statement ("A dog is for the door, not the bed.") */
const FINITE = /\b(is|are|was|were|will|would|must|does|do|did|has|have|had|can|cannot|could|should|shall|may|might)\b/;

/** words someone said, as the annals give them: “So be it,” said Marcus. */
function saidBy(words: string, who: Who, then = ''): string {
  const w = words.trim().replace(/^["“]|["”]$/g, '');
  const quoted = /[?!]$/.test(w) ? w : `${unstop(w).replace(/,$/, '')},`;
  return stop(`“${quoted}” said ${who.he()}${then ? `, and ${unstop(then)}` : ''}`);
}

/**
 * A choice made in a scene, as the annals tell it: "Return to Rome." → "Marcus returned to Rome.", "So be it." →
 * "“So be it,” said Marcus.", "A quiet family celebration." → "Marcus chose a quiet family celebration."
 * Words of no shape the rules know keep their words, with "you" made "he".
 */
export function choiceVoice(label: string, name: string, who = new Who(name)): string {
  const L = label.trim().replace(/\s+/g, ' ');
  if (!L) return L;
  // the deed's own words speak of him as "he": the subject in front names him first
  const inner = new Who(name); inner.told = true;
  // he speaks for himself ("Let me be a boy a little longer", "Push me")
  const letMe = L.match(/^Let me ([a-z].+)$/), doMe = L.match(/^([A-Z][a-z]+) me\.$/);
  if (letMe) return stop(`${cap(who.he())} asked to ${letMe[1].replace(/\bmy\b/g, 'his').replace(/\bme\b/g, 'him')}`);
  if (doMe && VERBS.has(doMe[1].toLowerCase()) && !IRREGULAR[doMe[1].toLowerCase()]) return `${cap(who.he())} asked to be ${pastOf(doMe[1])}.`;
  // a quotation, perhaps with what was done after it: "Such is fortune." Walk on.
  const q = L.match(/^["“](.+?)["”]\s*(.*)$/);
  if (q) {
    // words, and the rest of them after "you say" ("He lost," you say. "Somebody does.") (R835)
    const more = /^you say\.\s*["“](.+)["”]\.?$/.exec(q[2].trim());
    if (more) return `${saidBy(q[1], who)} “${stop(more[1])}”`;
    const rest = q[2].trim();
    const did = rest ? imperativePast(rest, inner) : null;
    const and = rest && !did ? rest.match(/^(?:And|Then) ([a-z]+)\b(.*)$/) : null;
    if (and && VERBS.has(and[1])) return saidBy(q[1], who, `${pastIn(and[1], '')}${pastVoice(`x${and[2]}`, name, inner).slice(1)}`);
    if (rest && !did) return stop(`${saidBy(q[1], who).replace(/\.$/, '')}: ${pastVoice(rest, name, inner)}`);
    return saidBy(q[1], who, did ?? '');
  }
  const times = L.match(/^([A-Z][a-z]+), (once|twice|[a-z]+ times)\.$/);
  if (times && VERBS.has(times[1].toLowerCase())) return `${cap(who.he())} ${pastOf(times[1])}, ${times[2]}.`;
  // a deed: the first sentence's imperative in the past, and the imperatives after it joined on
  const sh = shield(L);
  const sentences = sentencesOf(sh.text).map(sh.back);
  const deed = imperativePast(sentences[0], inner);
  if (deed) {
    // the reason a button gives after its colon is said to the player, in the present ("Keep the house: there is too much to do.")
    const why = deed.match(/^([^:]{8,}): (?!he |["“])[^"“]+$/);
    let out = `${cap(who.he())} ${unstop(why && (FINITE.test(deed.slice(why[1].length)) || (deed.slice(why[1].length).match(/[a-z]+/g) ?? []).some((w) => THIRD.has(w) && !NOUNISH.has(THIRD.get(w)!))) ? why[1] : deed)}`;
    for (const more of sentences.slice(1)) {
      const did = imperativePast(more, inner);
      if (!did) break;
      out += `, and ${unstop(did)}`;
    }
    return stop(out);
  }
  // a name for the choice, then what was done ("Clemency: pardon them all.")
  const np = L.match(/^([A-Z][a-z]+(?: [a-z]+){0,2})(?::| —) (.+)$/);
  if (np && !VERBS.has(np[1].split(' ')[0].toLowerCase())) {
    const did = imperativePast(np[2].replace(/^./, (c) => c.toLowerCase()), inner);
    if (did) { const subject = cap(who.he()); return stop(`${subject} chose ${np[1].toLowerCase()}: he ${unstop(did.split(/(?<=[.!?])\s/)[0])}`); }
  }
  // somebody or something of his, chosen ("Your mother.", "Her name.")
  const own = L.match(/^(Your|My|Her|His|Their) ([a-z][a-z' -]*)\.$/);
  if (own && !FINITE.test(own[2]) && !own[2].split(' ').some((w) => THIRD.has(w) || PASTS.has(w))) return `${cap(who.he())} chose ${/^(Your|My)$/.test(own[1]) ? 'his' : own[1].toLowerCase()} ${own[2]}.`;
  // a deed after its hour, or after its reason ("At dusk, take him your cloak.", "He is the treasury's man: leave him alone.")
  const later = L.match(/^((?:At|In|After|Before|On|By|He|She|They)\b[^",:]*)([,:]) ([a-z].+)$/), then = later && VERBS.has(later[3].split(/[ ,.]/)[0]) && !NOUNISH.has(later[3].split(/[ ,.]/)[0]) ? imperativePast(later[3], inner) : null;
  if (then) return stop(`${pastVoice(later![1], name, inner)}${later![2]} ${who.he()} ${then}`);
  // a statement about him ("You are a Christian, baptised as a child.")
  if (/^(You|Your|He|His|She|They)\b/.test(L)) return pastVoice(L, name, who);
  // something said
  if (SAID.test(L) || FINITE.test(L.split(/[.:;—]/)[0])) return saidBy(L, who);
  // a thing chosen ("A feast for half of Rome.")
  if (/^(A|An|The|Splendid|Decent|Every|Young|Only|Water|Fortified)\b/.test(L)) {
    // a deed joined to the thing ("A new one, and gild it yourself.")
    const plus = L.match(/^([^"“:]+?)(, and|:) ([a-z].+)$/), deed2 = plus && VERBS.has(plus[3].split(' ')[0]) && !(plus[2] === ':' && NOUNISH.has(plus[3].split(' ')[0])) ? imperativePast(plus[3], inner) : null;
    const thing = `${pastVoice(deed2 ? plus![1] : L, name, inner)}${deed2 ? `${plus![2]}${plus![2] === ':' ? ' he' : ''} ${deed2}` : ''}`.replace(/^(The|A|An|Splendid|Decent|Every|Young|Only|Water|Fortified)\b/, (m) => m.toLowerCase());
    return stop(`${cap(who.he())} chose ${thing}`);
  }
  // anything else keeps its words, but speaks of him, not to him ("With your century." → "With his century.")
  return pastVoice(L, name, inner);
}
