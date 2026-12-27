// The veto and the backlash. A law that one bloc hates draws a tribune's veto when you propose it
// (the odds are shown); you can let it lapse, lean on him, buy him, or (as tribune yourself) have the
// tribes depose him, as Tiberius Gracchus did. A radical law that passes leaves heat behind it:
// riots at your door, a dagger in the crowd, a charge of violence once your office no longer shields you.
import type { GameState } from './types';
import { EVENTS, openingText, rollOpening, steadyOpening, type EventDef, type Opening } from './events';
import { LAWS } from '../data/laws';
import { absMonth, scheduleTrial } from './courts';
import { clamp, pick, rand } from './rng';
import { player, stat } from './util';
import { friendly } from './bonds';
import { addHeat } from './backlashState';
import { playerDies } from './family';
import { heirNote } from './heirNote';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const LEAN_INFLUENCE = 12;
const BUY_COST = 8000;
const BODYGUARD_COST = 5000;
const PLOT_WOUND = 0.2;
const PLOT_DEATH = 0.04;

const motionLive = (s: GameState, c: Record<string, string | number>) => {
  const m = s.senate.motion;
  return !!m && m.proposerId === s.playerId && m.lawId === String(c.law) && !m.vetoed;
};
const lapse = (s: GameState) => { if (s.senate.motion) s.senate.motion.vetoed = true; };
const leanChance = (s: GameState) => clamp(0.4 + stat(player(s), 'oratory') * 0.02 + stat(player(s), 'intrigue') * 0.01, 0.1, 0.8);
const canDepose = (s: GameState) => player(s).currentOffice === 'tribune_plebs' && s.senate.motion?.route === 'tribal';

export function backlashMonthly(s: GameState): void {
  const heat = s.flags.backlashHeat ?? 0;
  if (heat <= 0 || s.gameOver) return;
  const pc = player(s);
  if (s.pending.length || !pc.alive || pc.exiled || !s.player.inRome || rand(s) > heat / 40) { s.flags.backlashHeat = heat - 1; return; }
  const kinds = ['backlash_riot'];
  if (heat >= 10) kinds.push('backlash_plot');
  if (!pc.currentOffice && !s.player.trial) kinds.push('backlash_charge', 'backlash_charge');
  const id = pick(s, kinds);
  const c: Record<string, string | number> = {};
  if (id === 'backlash_riot') c.o = rollOpening(s, 'backlashRiot', RIOT_OPEN, c); // the opening is chosen now; the scene's text only reads it
  s.pending.push({ eventId: id, ctx: c });
  s.flags.backlashHeat = Math.max(0, heat - 5);
}

type Ctx = Record<string, string | number>;
const RUINED = 'clients and freedmen of the houses your law ruined';
const RIOT_OPEN: Opening[] = [
  { text: () => `Before dawn a crowd of men with clubs, ${RUINED}, comes up your street. They break the shutters, throw stones at the door, and shout what they will do to you.` },
  { text: () => `They come while you are at dinner: a crowd of men with clubs, ${RUINED}. A slave runs in white-faced to say they are breaking down the street door.` },
  { text: () => `In the night someone painted your door with words no one will read aloud, and by morning the men who wrote them are back, ${RUINED}, throwing stones at your shutters.` },
  { ok: (s) => s.year > -58, text: () => `Torches in the street before dawn. Ever since Clodius's gangs burned Cicero's house on the Palatine, every man in Rome knows what a crowd with torches can do, and this one, ${RUINED}, has come to your door.` },
  { text: () => `Market day, and the crowd that came into the city for it finds a better use for the day: led by ${RUINED}, it marches up your street with clubs and stones, shouting your name.` },
  { text: () => `Your porter shakes you awake: there are men in the street, a hundred of them, with clubs. They are ${RUINED}, and they are breaking the shutters and shouting what they will do to you.` },
];
/** What you have put forward, after "your": the law by its name, or its repeal (an old law is not yours to pass). */
const lawName = (c: Ctx) => { const n = LAWS[String(c.law)]?.name; return n ? (Number(c.repeal) ? `repeal of the ${n}` : n) : 'bill'; };
// tribune_veto is queued by backlashState.ts, so its opening is a steady pick seeded by the bill and the month, which
// every option's effect records (markVeto) so that the next veto opens differently
const VETO_OPEN: Opening[] = [
  { text: (_s, c) => `A tribune of the plebs, a young man in the pay of the bill's enemies, steps forward as your ${lawName(c)} is read and speaks one word: "Veto." By law and custom, no vote may now be taken.` },
  { text: (_s, c) => `The voting urns are set out and the citizens are gathering in their pens when a tribune of the plebs pushes to the front and speaks one word against your ${lawName(c)}: "Veto." By law and custom, no vote may now be taken.` },
  { ok: (s) => s.year > -133, text: (_s, c) => `Your ${lawName(c)} has been read, and the herald is about to call the first tribe, when a tribune of the plebs rises and says "Veto," as Octavius once said it to Tiberius Gracchus. By law and custom, no vote may now be taken.` },
  { ok: (s) => player(s).currentOffice === 'tribune_plebs', text: (_s, c) => `One of your own colleagues in the tribunate, a man who dined at your table last month, rises as your ${lawName(c)} is read and speaks one word: "Veto." By law and custom, no vote may now be taken.` },
  { text: (_s, c) => `A young tribune, deep in debt to men who hate your ${lawName(c)}, does what he was paid to do: he stands, raises his hand, and says "Veto." By law and custom, no vote may now be taken.` },
  { text: (_s, c) => `The herald has hardly finished reading your ${lawName(c)} when a tribune of the plebs, sitting on his bench below the speakers' platform, lifts one hand: "Veto." By law and custom, no vote may now be taken.` },
  { text: (_s, c) => `Your friends have filled the Forum since dawn, and the first tribe is about to vote on your ${lawName(c)}, when a tribune you have never spoken to stands up and forbids it: "Veto." By law and custom, no vote may now be taken.` },
  { text: (_s, c) => `You have been warned of it all week, and it comes all the same. As the clerk unrolls your ${lawName(c)}, a tribune puts his hand over the writing. "Veto." By law and custom, no vote may now be taken.` },
  { text: (_s, c) => `Two men in the crowd are pushing a tribune of the plebs forward by the elbows. He looks at them, and at you, and says his word against your ${lawName(c)} so low that the herald has to repeat it: "Veto." By law and custom, no vote may now be taken.` },
  { text: (_s, c) => `A tribune asks leave to speak on your ${lawName(c)}, praises you, praises your father, and at the end of an hour comes to the one word he was sent to say: "Veto." By law and custom, no vote may now be taken.` },
  { text: (_s, c) => `It begins with a groan at the back of the crowd, and then you see him: a tribune climbing the steps while your ${lawName(c)} is still being read. He does not wait for the end of it. "Veto." By law and custom, no vote may now be taken.` },
  { text: (_s, c) => `An honest man, by all accounts, and nobody has paid him: a tribune of the plebs says he has read your ${lawName(c)} three times and believes it will do harm. "Veto." By law and custom, no vote may now be taken.` },
];
/** What the tribes have done before to a tribune who stood against them: nothing, until Tiberius Gracchus had Octavius voted out (133 BC). */
const deposed = (s: GameState): string => (s.flags.deposedTribune !== undefined ? 'It was done at your asking once before, and the Senate has not forgotten it.'
  : s.year > -133 ? 'Tiberius Gracchus had it done to Octavius, and the Senate has called it the beginning of everything since.' : 'It has never been done.');
const vetoOpening = (s: GameState, c: Ctx) => steadyOpening(VETO_OPEN, s, c, 'veto', `${c.law}|${absMonth(s)}`);
const markVeto = (s: GameState, c: Ctx, end: number = END.lapsed) => { s.flags.open_veto = vetoOpening(s, c); s.flags.vetoYear = s.year; s.flags.vetoEnd = end; };
/** How his last veto ended: the same man, if it is the same year, has it on his face. */
const END = { lapsed: 1, leaned: 2, bought: 3, cheated: 4, shamed: 5, brazen: 6, bargained: 7, deposed: 8 };
const SAME_MAN: Record<number, string> = {
  1: 'It is the same tribune as last time, and he does not meet your eye. You rolled up your bill for him once, and he has told people so.',
  2: 'It is the same tribune as last time. You had a word with his father then; the father is standing at the back today with his arms folded.',
  3: 'It is the same tribune as last time. He has spent what you gave him.',
  4: 'It is the same tribune as last time, the one who took your silver and said it all the same. He is wearing some of it.',
  5: 'It is the same tribune as last time, the one you asked who had paid him. He has brought an answer with him this time, and friends to cheer it.',
  6: 'It is the same tribune as last time, the one who laughed when you asked who had paid him.',
  7: 'It is the same tribune as last time. You struck out a clause for him then, and he has come to see what else you would strike out.',
};
const lastVeto = (s: GameState): string => (s.flags.vetoYear === s.year ? SAME_MAN[s.flags.vetoEnd ?? 0] ?? '' : '');
const shameChance = (s: GameState) => fx.checkChance(s, 'oratory', s.flags.vetoYear === s.year && s.flags.vetoEnd === END.shamed ? 13 : 11);

const EV: Record<string, EventDef> = {
  tribune_veto: {
    id: 'tribune_veto', image: '✋', title: () => 'Veto',
    valid: motionLive,
    text: (s, c) => `${VETO_OPEN[vetoOpening(s, c)].text(s, c)}${lastVeto(s) ? `\n\n${lastVeto(s)}` : ''}${canDepose(s) ? '\n\nYou are a tribune yourself. The tribes could vote him out of office, here and now. ' + deposed(s) : ''}`,
    options: [
      { label: 'Let the bill lapse.', hint: () => 'Dignitas −2', effect: (s, c) => { markVeto(s, c); lapse(s); return fx.join('You roll up the bill. Another year, perhaps', fx.dignitas(s, -2)); } },
      { label: 'Lean on him.', hint: (s) => `Influence −${LEAN_INFLUENCE}; ${pct(leanChance(s))} he withdraws his veto; otherwise the bill lapses`, blocked: (s) => (s.player.influence < LEAN_INFLUENCE ? `Needs ${LEAN_INFLUENCE} influence.` : null), effect: (s, c) => {
        const yields = rand(s) < leanChance(s);
        markVeto(s, c, yields ? END.leaned : END.lapsed);
        s.player.influence -= LEAN_INFLUENCE;
        if (yields) return fx.join('A word with his father, a word with his creditors. He discovers he was mistaken', `Influence −${LEAN_INFLUENCE}`);
        lapse(s);
        return fx.join('He has stronger friends than you. The bill lapses', `Influence −${LEAN_INFLUENCE}`);
      } },
      { label: 'Buy him.', hint: () => `−${BUY_COST.toLocaleString()} denarii; 60% he withdraws, otherwise the bill lapses; bribery exposure +10`, blocked: (s) => (s.player.money < BUY_COST ? `Needs ${BUY_COST.toLocaleString()} denarii.` : null), effect: (s, c) => {
        s.player.bribeRisk += 10;
        const paid = fx.money(s, -BUY_COST), kept = rand(s) < 0.6;
        markVeto(s, c, kept ? END.bought : END.cheated);
        if (kept) return fx.join('He takes the money and remembers an urgent journey to his estates', paid, 'Bribery exposure +10');
        lapse(s);
        return fx.join('He takes the money and keeps his veto', paid, 'Bribery exposure +10');
      } },
      { label: 'Have the tribes depose him.', hint: () => 'The bill goes to the vote; popularity +4; −15 standing with the Optimates, and the backlash will be fierce', blocked: (s) => (canDepose(s) ? null : 'Only a tribune carrying a bill to the Plebeian Council can do this.'), effect: (s, c) => {
        markVeto(s, c, END.deposed);
        addHeat(s, 10);
        s.flags.deposedTribune = s.year;
        return fx.join('Tribe after tribe votes him out of office, and your freedmen drag him from the Rostra. The vote on your bill goes ahead. The Senate calls it tyranny', fx.standing(s, 'optimates', -15), fx.popularity(s, 4));
      } },
      { label: 'Ask him, in front of everyone, who paid him.', hint: (s) => `Oratory check, ${pct(shameChance(s))}: he withdraws his veto, popularity +3; otherwise the bill lapses and people laugh (dignitas −4)`, effect: (s, c) => {
        const won = fx.roll(s, shameChance(s));
        markVeto(s, c, won ? END.shamed : END.brazen);
        if (won) return fx.join('You ask it quietly, and then you wait, and the crowd waits with you. He looks for a face in it, and the face has gone. He says that on reflection he does not object', fx.popularity(s, 3));
        lapse(s);
        return fx.join('"Nobody," he says. "Who paid you?" It gets a very good laugh, and the bill lapses in the middle of it', fx.dignitas(s, -4));
      } },
      { label: 'Strike out the clause he was sent to stop.', hint: () => 'He withdraws his veto and a weaker bill goes to the vote; popularity −4, Optimates +2', effect: (s, c) => {
        markVeto(s, c, END.bargained);
        return fx.join('It takes an hour, with a stylus, on the steps. He goes away with his clause, you keep the rest, and a man at the front who had walked in from Tibur for that clause goes away too', fx.popularity(s, -4), fx.standing(s, 'optimates', 2));
      } },
    ],
  },
  backlash_riot: {
    id: 'backlash_riot', image: '🔥', title: () => 'Stones at Your Door',
    valid: (s) => player(s).alive && s.player.inRome,
    text: (s, c) => openingText(RIOT_OPEN, s, c),
    options: [
      { label: 'Arm your clients and drive them off.', hint: (s) => (s.player.clients >= 50 ? 'Popularity +3, dignitas +2; exposure to a charge of violence' : 'You need 50 clients for this'), blocked: (s) => (s.player.clients < 50 ? 'You need at least 50 clients.' : null), effect: (s) => { s.flags.vis = (s.flags.vis ?? 0) + 1; return fx.join('Your clients pour out of the side streets with staves. The rioters scatter', fx.popularity(s, 3), fx.dignitas(s, 2)); } },
      { label: 'Bar the doors and wait.', hint: () => '−3,000 denarii in damage; stress +6', effect: (s) => fx.join('By noon they have gone, and so has your porter\'s nose and half your roof tiles', fx.money(s, -3000), fx.stress(s, 6)) },
      { label: 'Go out and speak to them.', hint: (s) => `Oratory check, ${pct(fx.checkChance(s, 'oratory', 11))}: popularity +5; failure: health −15`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 11))
        ? fx.join('You stand on your own doorstep and talk until the clubs come down. Some of them stay to listen', fx.popularity(s, 5))
        : fx.join('A stone catches you above the eye before your slaves drag you back in', fx.health(s, -15))) },
    ],
  },
  backlash_plot: {
    id: 'backlash_plot', image: '🗡', title: () => 'A Dagger in the Crowd',
    valid: (s) => player(s).alive && s.player.inRome,
    text: () => 'A freedman you do not know stops you on the Sacred Way and whispers that men have been paid to put a knife in you as you go down to the Forum. He will not say by whom. He does not wait for a reward.',
    options: [
      { label: 'Hire a bodyguard of gladiators.', hint: () => `−${BODYGUARD_COST.toLocaleString()} denarii; you are safe`, blocked: (s) => (s.player.money < BODYGUARD_COST ? `Needs ${BODYGUARD_COST.toLocaleString()} denarii.` : null), effect: (s) => fx.join('Six Samnites walk around you for a month. Nobody comes close', fx.money(s, -BODYGUARD_COST)) },
      { label: 'Go about as before.', hint: (s) => `${pct(PLOT_WOUND)} you are stabbed (health −30); ${pct(PLOT_DEATH)} you die of it${heirNote(s)}; dignitas +3 otherwise`, effect: (s) => {
        const r = rand(s);
        if (r < PLOT_DEATH) { playerDies(s, 'stabbed in the crowd on the Sacred Way by a man no one could afterwards describe'); return ''; }
        if (r < PLOT_WOUND) return fx.join('In the press by the Regia something cold goes in under your ribs. Your clients carry you home', fx.health(s, -30));
        return fx.join('You walk down to the Forum every morning as you always have. Rome notices', fx.dignitas(s, 3));
      } },
      { label: 'Leave for the country for a while.', hint: () => 'Stress −5; popularity −3', effect: (s) => fx.join('A month at your farm. Your enemies say you ran', fx.stress(s, -5), fx.popularity(s, -3)) },
    ],
  },
  backlash_charge: {
    id: 'backlash_charge', image: '⚖', title: () => 'A Charge of Violence',
    valid: (s) => player(s).alive && !s.player.trial && !player(s).currentOffice,
    text: (s) => `Your office no longer protects you, and the men your law ruined have found a prosecutor. The charge is public violence: ${s.flags.deposedTribune ? 'the tribune dragged from the Rostra' : (s.flags.vis ?? 0) > 0 ? 'your armed clients in the streets' : 'the riots your law caused'}. The trial is next month.`,
    options: [{ label: 'Prepare your defence.', hint: () => 'The trial: plead yourself, hire an advocate, or bribe. Condemned means exile', effect: (s) => {
      const strength = clamp(40 + (s.flags.deposedTribune ? 20 : 0) + (s.flags.vis ?? 0) * 5, 30, 85);
      const pros = Object.values(s.people).find((p) => p.alive && p.senator && p.faction === 'optimates' && p.id !== s.playerId && !s.families[p.familyId]?.isPlayer && !friendly(s, p.id));
      if (!pros) return 'They cannot find a man willing to bring it. The charge is dropped.';
      scheduleTrial(s, { charge: 'vis', prosecutorId: pros.id, defendantId: s.playerId, playerRole: 'defendant', strength });
      return 'You have a month (Actions, The Courts: prepare your case).';
    } }],
  },
};
Object.assign(EVENTS, EV);
