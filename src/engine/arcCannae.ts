// Hannibal in Italy, 217–216 BC: the news from Trasimene, the dictator who would not fight, the
// election of 216, Cannae, and the captives. The scenes follow the war as it has really gone in
// this game: a battle the consul won is told as won. Below 0 is Fabius' patience; above 0, battle.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ARCS, inTheCity, living, takeSide } from './arcs';
import { age, player } from './util';
import { playerDies } from './family';
import { heirNote } from './heirNote';
import { rand } from './rng';
import * as fx from './effects';
import { isFreedman, NO_LEGION } from './libertusState';
import { clearCapt, soldIntoGreece, takeCaptive } from './captivitas';

const ARC = 'cannae';
const OF = 5;
const tag = (stage: number) => ({ id: ARC, stage, of: OF });
const pct = (p: number) => `${Math.round(p * 100)}%`;

/** How a chapter of the war with Hannibal went: 'won', 'lost', or undefined if not yet fought. */
const battle = (s: GameState, ch: string) => s.sflags[`hwc_hannibal_${ch}`] as 'won' | 'lost' | undefined;
const lost = (s: GameState, ch: string) => battle(s, ch) === 'lost';
const warOn = (s: GameState) => s.world.wars.some((w) => w.hist === 'hannibal');
const fabius = (s: GameState) => (living(s, 'fabius') ? 'Fabius' : 'the dictator');
const atTheBattle = (s: GameState) => s.flags.cannaeArmy === 1;
const captive = (s: GameState) => s.flags.cannaeCaptive === 1;

const ESCAPE_DEATH = 0.15;
const STAND_DEATH = 0.4;
const SPEAK_DIFF = 11;
const BREAKOUT_DIFF = 12;
const OWN_RANSOM = 5000;
const SLAVES_COST = 3000;

function comeHome(s: GameState): void {
  const pc = player(s);
  pc.exiled = false;
  s.player.inRome = true;
  delete s.flags.exileUntil;
  delete s.flags.cannaeCaptive;
  clearCapt(s);
}
/** Sold with the rest: from here he is a captive like any other (engine/captivitas.ts), whom his house may buy back, and no exile. */
function sold(s: GameState): void {
  const pc = player(s);
  delete s.flags.cannaeCaptive;
  if (pc.exiled && s.flags.withdrawn) { pc.exiled = false; delete s.flags.exileUntil; delete s.flags.withdrawn; } // saves from before he was held as a captive
  if (!s.sflags.capt) takeCaptive(s, 'hannibal', 'staff', 'cannae');
  soldIntoGreece(s);
}

ARCS[ARC] = {
  id: ARC, title: 'Hannibal in Italy',
  start: warOn,
  stages: [
    { year: -217, month: 3, eventId: 'han_trasimene', present: inTheCity,
      // the scene waits for the battle by the lake (or for the war's end)
      ready: (s) => !!battle(s, 'trasimene') || !warOn(s) || s.year > -216,
      absent: (s) => (lost(s, 'trasimene') ? `News from Rome: with one consul dead and the other cut off, the people have elected ${fabius(s)} dictator. His first acts are to the gods: a sacred spring is vowed, and the Sibylline books consulted.` : '') },
    { year: -217, month: 8, eventId: 'han_minucius', present: (s) => inTheCity(s) && lost(s, 'trasimene'),
      absent: (s) => (lost(s, 'trasimene') ? `News from Rome: the tribune Metilius has carried a law making Minucius, the master of horse, equal in command to ${fabius(s)}. Within weeks Minucius walks into one of Hannibal's traps, and ${fabius(s)} has to march out and save him.` : '') },
    { year: -216, month: 1, eventId: 'han_election', present: inTheCity,
      absent: () => 'News from Rome: the consuls for the year are Lucius Aemilius Paullus and Gaius Terentius Varro, a butcher\'s son who promises to finish the war the day he sees Hannibal. The Senate votes eight legions, the largest army Rome has ever raised.' },
    { year: -216, month: 2,
      eventId: (s) => (atTheBattle(s) ? (lost(s, 'cannae') ? 'han_field' : 'han_field_won') : lost(s, 'cannae') ? 'han_mourning' : 'han_relief'),
      ready: (s) => !!battle(s, 'cannae') || !warOn(s) || s.year > -215,
      present: (s) => !!battle(s, 'cannae') && (atTheBattle(s) ? player(s).alive && !player(s).exiled : inTheCity(s)),
      absent: (s) => (lost(s, 'cannae') ? `News from Rome: the whole city is wailing. ${fabius(s) === 'Fabius' ? 'Fabius' : 'The Senate'} has horsemen out on the Appian Way for news, the women kept indoors, the gates guarded, and mourning limited to thirty days.` : ''),
      after: (s) => { if (atTheBattle(s) && !s.pending.some((e) => e.eventId.startsWith('han_field'))) delete s.flags.cannaeArmy; } },
    { year: -216, month: 9, eventId: (s) => (captive(s) ? 'han_captive' : 'han_varro'),
      present: (s) => (captive(s) ? player(s).alive : inTheCity(s) && lost(s, 'cannae')),
      absent: (s) => (lost(s, 'cannae') ? 'News from Rome: when Varro came home from Cannae the Senate went out to meet him, and thanked him because he had not despaired of the Republic. It would not ransom the eight thousand prisoners in Hannibal\'s camp.' : '') },
  ],
};

const EV: Record<string, EventDef> = {
  han_trasimene: {
    id: 'han_trasimene', image: '🌫', arc: tag(1), title: (s) => (lost(s, 'trasimene') ? 'We Have Been Beaten' : 'News from the Lake'),
    valid: inTheCity,
    text: (s) => (lost(s, 'trasimene')
      ? `The crowd has filled the Forum since dawn, and the women stand at the gates asking every rider for news. Near sunset the praetor climbs the Rostra and says only: "We have been beaten in a great battle."\n\nThe consul's army is gone in the mist by Lake Trasimene. Hannibal stands between Rome and the other consul's army. No dictator has led an army since the war for Sicily, thirty years ago, and there is no consul in reach to name one. The people will have to choose.`
      : 'The consul\'s army came out of the mist by Lake Trasimene in order, and Hannibal slipped away south rather than fight it. The city breathes. But he is still in Italy, burning farms, and the Senate is divided: wear him down, or force a battle and end it.'),
    options: [
      { label: 'Call for Fabius as dictator.', hint: () => '+6 standing with the Optimates; a vote for patience', effect: (s) => fx.join(`"Slow" they call him. ${living(s, 'fabius') ? 'Fabius' : 'The old augur'} goes first to the temples, and then to the army`, fx.standing(s, 'optimates', 6), takeSide(s, ARC, -1, 'Called for Fabius as dictator')) },
      { label: 'Call for a general who will fight.', hint: () => '+6 standing with the Populares; a vote for battle', effect: (s) => fx.join('The crowd takes up your shout. Rome has never yet waited for an enemy to go home', fx.standing(s, 'populares', 6), takeSide(s, ARC, 1, 'Called for a general who would fight Hannibal')) },
      { label: 'Go to the temples.', hint: () => 'Stress −4, dignitas +2', effect: (s) => fx.join('The priests say the rites were neglected. You bring an offering to the Capitol with the rest of the frightened city', fx.stress(s, -4), fx.dignitas(s, 2), takeSide(s, ARC, 0)) },
    ],
  },
  han_minucius: {
    id: 'han_minucius', image: '⚖', arc: tag(2), title: () => 'Hannibal\'s Paedagogus',
    valid: (s) => inTheCity(s) && lost(s, 'trasimene'),
    text: (s) => `${fabius(s) === 'Fabius' ? 'Fabius' : 'The dictator'} shadows Hannibal through the hills and will not fight him. Hannibal has burned the Falernian plain under his eyes, and spared ${fabius(s) === 'Fabius' ? 'Fabius\'' : 'the dictator\'s'} own farm, so that Rome will suspect him. The soldiers call their general "Hannibal's paedagogus", the slave who trails a schoolboy.\n\nWhile the dictator was in Rome for the sacrifices, his master of horse, Minucius${s.families[s.playerFamilyId]?.nomen === 'Minucius' ? ', a kinsman of yours,' : ','} won a skirmish. Now the tribune Metilius proposes something never done before: to make the master of horse equal in command to the dictator.`,
    options: [
      { label: 'Vote for the bill.', hint: () => '+6 standing with the Populares, −4 with the Optimates', effect: (s) => fx.join('The bill passes. Minucius takes half the army and marches out to find Hannibal', fx.standing(s, 'populares', 6), fx.standing(s, 'optimates', -4), takeSide(s, ARC, 2, 'Voted to make Minucius equal to the dictator')) },
      { label: 'Speak for the dictator.', hint: (s) => `Oratory check, ${pct(fx.checkChance(s, 'oratory', SPEAK_DIFF))}: dignitas +5, or influence −2; +6 standing with the Optimates`, effect: (s) => {
        const ok = fx.roll(s, fx.checkChance(s, 'oratory', SPEAK_DIFF));
        return fx.join(ok ? 'You tell them that an enemy who wants a battle should not be given one. Some of them listen, though the bill passes all the same' : 'They shout you down: "Hannibal\'s other paedagogus!" The bill passes', ok ? fx.dignitas(s, 5) : fx.influence(s, -2), fx.standing(s, 'optimates', 6), takeSide(s, ARC, -2, 'Spoke for Fabius against the Metilian law'));
      } },
      { label: 'Stay away from the vote.', hint: () => 'No change', effect: (s) => fx.join('The bill passes without you', takeSide(s, ARC, 0)) },
    ],
  },
  han_election: {
    id: 'han_election', image: '🗳', arc: tag(3), title: () => 'Eight Legions',
    valid: inTheCity,
    text: () => 'The levy for the year. The people want the war ended, and they have made Gaius Terentius Varro consul: a butcher\'s son risen by his tongue, who promises to finish Hannibal the day he sees him. The nobles have given him a colleague to hold him back, Lucius Aemilius Paullus, careful, of the old school, who beat the Illyrians three years ago.\n\nThe Senate has voted them eight legions and as many allies: the largest army Rome has ever raised. The young men of every great house are going with it.',
    options: [
      { label: 'Cheer Varro when he speaks.', hint: () => '+8 standing with the Populares, −4 with the Optimates', effect: (s) => fx.join('Varro tells the crowd that the nobles brought the war to Italy, and that he will end it. He and Paullus will command on alternate days', fx.standing(s, 'populares', 8), fx.standing(s, 'optimates', -4), takeSide(s, ARC, 2, 'Cheered Varro when he promised to finish the war')) },
      { label: 'Stand with Paullus and the men who want patience.', hint: () => '+8 standing with the Optimates', effect: (s) => fx.join('Paullus says in the Senate that he would rather be blamed by a fool than praised by Hannibal. He and Varro will command on alternate days', fx.standing(s, 'optimates', 8), takeSide(s, ARC, -1, 'Stood with Paullus, who wanted patience')) },
      { label: 'Ride with the legions.', hint: () => 'Dignitas +3. You will be on the field when they meet Hannibal, and a battle can cost your life',
        blocked: (s) => (isFreedman(s) ? NO_LEGION : age(s, player(s)) > 46 ? 'At your age you would only slow the column.' : player(s).currentOffice && player(s).currentOffice !== 'military_tribune' ? 'You hold office in Rome this year.' : null),
        effect: (s) => { s.flags.cannaeArmy = 1; return fx.join('You are given a horse and a place among the young officers. The column marches out in the summer, toward Apulia', fx.dignitas(s, 3), takeSide(s, ARC, 1, 'Rode with the eight legions against Hannibal')); } },
    ],
  },
  han_field: {
    id: 'han_field', image: '⚔', arc: tag(4), title: () => 'Cannae',
    valid: (s, c) => player(s).alive && (c.man === undefined || c.man === s.playerId), // not his heir, if he fell on the wing before it (engine/cannaeEquites.ts, R538b)
    text: () => 'A hot plain by the river Aufidus, the dust blowing into Roman faces. Hannibal\'s centre bowed back before the legions, and the legions pressed into it, deeper and deeper. Then the Africans on both his wings turned inward, and the Numidian horse came in behind.\n\nThere is no front any more. Men are packed too tight to lift their swords. The consul Paullus sits on a stone in the middle of it, bleeding from a sling-stone.',
    options: [
      { label: 'Cut your way out with the young tribunes.', hint: (s) => `${pct(ESCAPE_DEATH)} you die${heirNote(s)}; otherwise health −15 and dignitas +6`, effect: (s) => {
        delete s.flags.cannaeArmy;
        if (rand(s) < ESCAPE_DEATH) { playerDies(s, 'killed at Cannae, in the ring of Hannibal\'s army'); return ''; }
        s.flags.cannHome = 1; // the decree of 215 BC will find him at home (engine/cannenses.ts, R489)
        return fx.join('A few hundred of you break through and ride all night to Canusium', fx.health(s, -15), fx.dignitas(s, 6), takeSide(s, ARC, 0, 'Cut his way out of the ring at Cannae'));
      } },
      { label: 'Stand with the consul.', hint: (s) => `${pct(STAND_DEATH)} you die beside him${heirNote(s)}; if you live, health −25 and a decoration`, effect: (s) => {
        delete s.flags.cannaeArmy;
        if (rand(s) < STAND_DEATH) { playerDies(s, 'killed at Cannae, beside the consul Paullus'); return ''; }
        s.flags.cannHome = 1; // the decree of 215 BC will find him at home (engine/cannenses.ts, R489)
        return fx.join('Paullus will not take your horse. "Tell the Senate to fortify the city," he says, and turns back to the enemy. You are carried off the field among the dead and wake at Canusium', fx.health(s, -25), fx.decorate(s, 'phalerae', 'at Cannae'), takeSide(s, ARC, 0, 'Stood beside the consul Paullus at Cannae'));
      } },
      { label: 'Throw down your arms.', hint: () => 'You live, as Hannibal\'s prisoner; dignitas −10', effect: (s) => {
        delete s.flags.cannaeArmy;
        s.flags.cannaeCaptive = 1;
        takeCaptive(s, 'hannibal', 'staff', 'cannae');
        return fx.join('You are marched to Hannibal\'s camp with eight thousand others', fx.dignitas(s, -10), takeSide(s, ARC, 0, 'Surrendered at Cannae'));
      } },
    ],
  },
  han_field_won: {
    id: 'han_field_won', image: '🦅', date: [-216, 7], arc: tag(4), title: () => 'Cannae',
    valid: (s) => player(s).alive,
    text: () => 'The second of August, on a hot plain by the river Aufidus. Hannibal\'s centre bows back before the legions, inviting them in. You and half the young officers have told the consul since dawn what that means, and this time he has listened: the legions stop where they stand.\n\nNow it hangs on the wings. If the Roman horse holds the river bank, the trap will close on empty ground.',
    options: [
      { label: 'Ride with the horse, and after him when he goes.', hint: () => 'Martial +1, dignitas +6', effect: (s) => { delete s.flags.cannaeArmy; return fx.join('By evening his wings have closed on nothing, and he falls back across the river with you behind him. The largest army that Rome ever raised is still alive', fx.improve(s, 'martial'), fx.dignitas(s, 6)); } },
      { label: 'Stay with the legions, and carry in the wounded.', hint: () => 'Popularity +4, clients +2', effect: (s) => { delete s.flags.cannaeArmy; return fx.join('By evening Hannibal has gone back across the river, and the largest army that Rome ever raised is still alive. The men of your tribe remember who carried them off the field', fx.popularity(s, 4), fx.clients(s, 2)); } },
    ],
  },
  han_mourning: {
    id: 'han_mourning', image: '🕯', arc: tag(4), title: () => 'After Cannae',
    valid: inTheCity,
    text: (s) => `Forty-eight thousand men in an afternoon, and nobody has finished counting. A consul, eighty senators, and as many again taken alive as would fill a town. There is no house in Rome without a dead son, and the women wail in every street.\n\n${fabius(s) === 'Fabius' ? 'Fabius' : 'The oldest senator'} moves the Senate: horsemen out on the Appian Way for news, the women kept indoors, mourning limited to thirty days, the gates guarded so that no one flees. The Sibylline books are opened, and order a man and a woman of the Gauls, and a man and a woman of the Greeks, buried alive in the cattle market. Hannibal has sent an envoy to talk of peace. He is waiting outside the walls.`,
    options: [
      { label: 'Stand with Fabius: no envoy, no peace.', hint: () => '+6 standing with the Optimates, dignitas +3', effect: (s) => fx.join('The envoy is told to leave Roman territory before nightfall', fx.standing(s, 'optimates', 6), fx.dignitas(s, 3), takeSide(s, ARC, -1, 'Stood with Fabius after Cannae: no envoy, no peace')) },
      { label: 'Say openly that Rome should hear him.', hint: () => '−10 standing with the Optimates, popularity −6, dignitas −6', effect: (s) => fx.join('Men turn away from you in the Forum. The envoy is sent away unheard all the same', fx.standing(s, 'optimates', -10), fx.popularity(s, -6), fx.dignitas(s, -6), takeSide(s, ARC, 0, 'Spoke for hearing Hannibal\'s envoy after Cannae')) },
      { label: 'Give slaves for the new legions.', hint: () => `−${SLAVES_COST.toLocaleString()} denarii; dignitas +5, popularity +4`, effect: (s) => fx.join('The state is buying eight thousand slaves to arm. You give yours freely, and they march out as the volunteer legions', fx.money(s, -SLAVES_COST), fx.dignitas(s, 5), fx.popularity(s, 4), takeSide(s, ARC, 0, 'Gave slaves to the volunteer legions after Cannae')) },
      // the slaves bought for the legions were asked one by one whether they would serve (Livy 22.57.11)
      { label: 'Go down to the table where they are asking the slaves whether they will serve.', hidden: (s) => !isFreedman(s), blocked: (s) => (isFreedman(s) ? null : 'You have never been a slave.'), hint: () => 'Popularity +4, stress +2', effect: (s) => fx.join('Each man is asked it by himself, and may say no. Nobody has asked them anything before. Some of them know you, and look across at the cap you came in. "What is it like?" one says, and you tell him, as well as you can, while the clerk waits', fx.popularity(s, 4), fx.stress(s, 2), takeSide(s, ARC, 0, 'Spoke to the slaves who were enrolled after Cannae')) },
    ],
  },
  han_relief: {
    id: 'han_relief', image: '🌿', arc: tag(4), title: () => 'The Army Lives',
    valid: inTheCity,
    text: () => 'The riders on the Appian Way bring good news for once: the consuls met Hannibal by Cannae, and would not walk into his trap. The great army is whole. The temples are thrown open, and the people crowd in with garlands.\n\nHannibal is still in Italy.',
    options: [
      { label: 'Give games of thanks.', hint: () => '−2,000 denarii; popularity +6', effect: (s) => fx.join('Two days of games in the Circus', fx.money(s, -2000), fx.popularity(s, 6), takeSide(s, ARC, 1)) },
      { label: 'Remind them the war is not over.', hint: () => 'Dignitas +3, +4 standing with the Optimates', effect: (s) => fx.join('Old men nod. The young men are already in the taverns', fx.dignitas(s, 3), fx.standing(s, 'optimates', 4), takeSide(s, ARC, -1)) },
    ],
  },
  han_varro: {
    id: 'han_varro', image: '⛓', arc: tag(5), title: () => 'The Captives',
    valid: (s) => inTheCity(s) && lost(s, 'cannae'),
    text: () => `Varro has come home from Cannae, the consul who wanted the battle. The Senate went out of the city to meet him, all of it, and thanked him because he had not despaired of the Republic.\n\nNow ten envoys stand in the Curia from Hannibal's camp. Eight thousand Romans are prisoners there, and Hannibal will sell them back. Their mothers wait outside. Manlius Torquatus rises: men who surrendered with swords in their hands are worth nothing to Rome.`,
    options: [
      { label: 'Vote to ransom them.', labelFn: (s) => (player(s).senator ? 'Vote to ransom them.' : 'Shout for the ransom with the mothers at the door.'), hint: () => 'Popularity +6, −4 standing with the Optimates', effect: (s) => fx.join(player(s).senator ? 'You lose the vote. The envoys go back empty-handed, and the mothers at the door curse the Senate' : 'The Senate refuses. The envoys go back empty-handed, and the mothers at the door curse the Senate', fx.popularity(s, 6), fx.standing(s, 'optimates', -4), takeSide(s, ARC, 1, player(s).senator ? 'Voted to ransom the captives of Cannae' : 'Spoke for ransoming the captives of Cannae')) },
      { label: 'Vote with Torquatus.', labelFn: (s) => (player(s).senator ? 'Vote with Torquatus.' : 'Say in the Forum that Torquatus is right.'), hint: () => '+6 standing with the Optimates, dignitas +4, popularity −4', effect: (s) => fx.join('Not a coin. Hannibal sells the captives into Greece, and Rome raises new legions', fx.standing(s, 'optimates', 6), fx.dignitas(s, 4), fx.popularity(s, -4), takeSide(s, ARC, -1, player(s).senator ? 'Voted against ransoming the captives of Cannae' : 'Spoke against ransoming the captives of Cannae')) },
      { label: 'Ransom men of your tribe yourself.', hint: () => '−3,000 denarii; clients +3, popularity +2', effect: (s) => fx.join('A few families buy their own back. Yours is one of them', fx.money(s, -3000), fx.clients(s, 3), fx.popularity(s, 2), takeSide(s, ARC, 0, 'Ransomed men of his tribe after Cannae')) },
    ],
  },
  han_captive: {
    id: 'han_captive', image: '⛓', arc: tag(5), title: () => 'In Hannibal\'s Camp',
    valid: (s) => player(s).alive && captive(s),
    text: () => 'Hannibal sent ten of you to Rome on your oath to come back, to ask the Senate for your ransom. The Senate refused. One of the ten tried to stay, saying he had kept his oath by returning to the camp for something he forgot; the Senate sent him back in chains.\n\nHannibal is selling the rest of you into Greece.',
    options: [
      { label: 'Buy your own freedom.', hint: () => `−${OWN_RANSOM.toLocaleString()} denarii; home now, dignitas −6`,
        blocked: (s) => (s.player.money < OWN_RANSOM ? `You need ${OWN_RANSOM.toLocaleString()} denarii.` : null),
        effect: (s) => { comeHome(s); s.flags.cannHome = 2; return fx.join('Your steward\'s silver reaches the camp. You are home by winter, and no one at dinner asks how', fx.money(s, -OWN_RANSOM), fx.dignitas(s, -6)); } },
      { label: 'Try to escape.', hint: (s) => `Martial check, ${pct(fx.checkChance(s, 'martial', BREAKOUT_DIFF))}: home and dignitas +5; otherwise health −15, and you are sold with the rest`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'martial', BREAKOUT_DIFF))) { comeHome(s); s.flags.cannHome = 2; return fx.join('You go over the stockade on a moonless night and walk to Rome on goat paths', fx.dignitas(s, 5)); }
        sold(s);
        return fx.join('The Numidians ride you down before dawn. By the new moon you are in Achaea, with a chain on your ankle, and a master', fx.health(s, -15));
      } },
      { label: 'Wait.', hint: () => 'Stress +10; years as a slave in Greece, until you get away or your house buys you back', effect: (s) => { sold(s); return fx.join('You are sold to a master in Achaea', fx.stress(s, 10)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
