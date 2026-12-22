// The Year of the Four Emperors, AD 68–70, from the inside. The emperors rise and fall on history's dates
// (engine/imperialBeats.ts tells their deaths); these scenes put the player in the city as it happens:
// Galba's coming, the Forum on 15 January, Bedriacum, Vitellius' table, the Capitol in flames, and the
// reckoning under Mucianus. The tally runs above 0 for the Flavian side, below for Vitellius'.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ARCS, arcState, inTheCity, living, reachable, takeSide } from './arcs';
import { addOpinion, log, player } from './util';
import { playerDies } from './family';
import { heirNote } from './heirNote';
import { rand } from './rng';
import * as fx from './effects';
import { gateEvents } from './timeline';

const ARC = 'four_emperors';
const OF = 6;
const tag = (stage: number) => ({ id: ARC, stage, of: OF });
/** history is holding its course (you have not taken the purple yourself) */
const onCourse = (s: GameState) => s.flags.fourEmperors === 1;
const here = (s: GameState) => onCourse(s) && inTheCity(s);
const tally = (s: GameState) => arcState(s, ARC)?.tally ?? 0;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const like = (s: GameState, key: string, d: number, why: string) => { const p = living(s, key); if (p) addOpinion(p, d, why); };

export const OTHO_LOAN = 8000;
export const OTHO_REPAY = 16_000;
export const PISO_DEATH = 0.15;
export const BEDRIACUM_DEATH = 0.1;
export const SABINUS_FOUND = 0.25;
export const CAPITOL_DEATH = 0.06; // on the way up; the rest of the danger is on the hill (engine/capitoliumArdens.ts hg_cap_hill)
export const HIDE_FOUND = 0.15;
const MUTINA_DIFF = 12;
const RECKON_DIFF = 13;

/** What he saw of it, straight after (engine/bedriacum.ts, R543b). */
function follow(s: GameState, eventId: string, words: string): string {
  s.flags.hgx_bedriacum = 1;
  s.pending.unshift({ eventId, ctx: {} });
  return words;
}
/** Otho pays his debts, if he lived to wear the purple. */
function othoRepays(s: GameState): void {
  if (!s.flags.othoLoan) return;
  s.flags.othoLoan = 0;
  const otho = living(s, 'otho');
  if (otho && s.princepsId === otho.id) {
    s.player.money += OTHO_REPAY;
    addOpinion(otho, 10, 'You lent him money before he was emperor');
    log(s, `The emperor Otho remembers his creditors: ${OTHO_REPAY.toLocaleString()} denarii arrive at your door.`, 'good');
  } else log(s, 'Otho\'s debts die with his hopes. Your loan is gone.', 'bad');
}

ARCS[ARC] = {
  id: ARC, title: 'The Year of Four Emperors',
  start: onCourse,
  stages: [
    { year: 68, month: 9, eventId: 'fe_galba', present: here, absent: () => '' },
    { year: 69, month: 0, eventId: 'fe_forum', present: here, absent: () => '' },
    { year: 69, month: 3, eventId: 'fe_bedriacum', present: here, absent: () => '', after: othoRepays },
    { year: 69, month: 7, eventId: 'fe_table', present: here, absent: () => '' },
    { year: 69, month: 11, eventId: 'fe_capitol', present: here, absent: () => '' },
    { year: 70, month: 1, eventId: 'fe_reckoning', present: (s) => s.flags.fourEmperors !== 2 && reachable(s) && s.player.inRome && tally(s) !== 0, absent: () => '' },
  ],
};

const EV: Record<string, EventDef> = {
  fe_galba: {
    id: 'fe_galba', image: '🦅', arc: tag(1), title: () => 'The Old Man From Spain',
    valid: here,
    text: () => `Galba is coming up the Flaminian Way at last, sixty-nine years old and carried in a litter. At the Milvian Bridge the marines Nero had raised came out to ask for their standards; he had his cavalry ride them down. In Rome he has cancelled Nero's gifts and refused the Praetorians the donative they were promised: "I levy soldiers; I do not buy them."\n\nMarcus Salvius Otho, who came with him from Lusitania and expected to be named his heir, is deep in debt and dining the Praetorian centurions one by one.`,
    options: [
      { label: 'Ride out to meet the emperor on the road.', hint: () => 'Influence +3; Galba remembers who came out to meet him (his opinion +15)', effect: (s) => { const gb = s.princepsId ? s.people[s.princepsId] : undefined; if (gb?.alive) addOpinion(gb, 15, 'You rode out to meet him on the road'); return fx.join('Galba looks at you from his litter for a long moment, and nods', fx.influence(s, 3)); } },
      { label: `Lend Otho money.`, blocked: (s) => (s.player.money < OTHO_LOAN ? `You need ${OTHO_LOAN.toLocaleString()} denarii.` : null),
        hint: () => `−${OTHO_LOAN.toLocaleString()} denarii now; he swears to repay ${OTHO_REPAY.toLocaleString()} if his fortunes rise`,
        effect: (s) => { s.flags.othoLoan = 1; like(s, 'otho', 15, 'You lent him money when he needed it'); return fx.join('Otho embraces you. He embraces everyone. He will remember you, he says', fx.money(s, -OTHO_LOAN)); } },
      { label: 'Keep away from both.', hint: () => 'No change', effect: () => 'You watch the old man\'s entry from a roof on the Via Lata, and go home.' },
    ],
  },
  fe_forum: {
    id: 'fe_forum', image: '🗡', arc: tag(2), title: () => 'The Fifteenth of January',
    valid: here,
    text: () => `You are in the Forum when it happens. A rumour runs through the crowd that Otho has been killed in the Praetorian camp; Galba is carried out in his litter to see. It is a lie. Horsemen of the Guard come at a gallop through the Basilica Aemilia, the crowd scatters, and the litter goes over by the Lacus Curtius. "Strike, if it is for the good of Rome," the old man says, and offers his throat.\n\nPiso, the young heir Galba adopted five days ago, is wounded and has fled into the temple of Vesta. The soldiers are looking for him.`,
    options: [
      { label: 'Get Piso out of the temple.', hint: (s) => `${pct(PISO_DEATH)} you are cut down with him${heirNote(s)}; dignitas +6 if you live, though he will not. Otho will know who tried (his opinion −20)`,
        effect: (s) => {
          if (rand(s) < PISO_DEATH) { playerDies(s, 'cut down by the Praetorians at the temple of Vesta, trying to save Piso'); return ''; }
          like(s, 'otho', -20, 'You tried to save Galba\'s heir');
          return fx.join('A Vestal\'s slave hides him while you argue at the door. They find him all the same, an hour later, and kill him on the steps', fx.dignitas(s, 6), takeSide(s, ARC, 0, 'Tried to save Piso at the temple of Vesta'));
        } },
      { label: 'Go to the Praetorian camp and hail Otho.', hint: () => 'Otho\'s favour (his opinion +20), influence +5; men who wanted Galba dead will count you their own', effect: (s) => { s.flags.feOthonian = 1; like(s, 'otho', 20, 'You hailed him at the Praetorian camp'); return fx.join('The senators are hurrying out to the camp to be seen. You are among the first', fx.influence(s, 5), takeSide(s, ARC, 0, 'Hailed Otho at the Praetorian camp')); } },
      { label: 'Go home, and bar the door.', hint: () => 'Stress +3', effect: (s) => fx.join('By evening the heads of Galba and Piso are on poles in the camp', fx.stress(s, 3)) },
    ],
  },
  fe_bedriacum: {
    id: 'fe_bedriacum', image: '⚔️', arc: tag(3), title: () => 'North to the Po',
    valid: here,
    text: () => `The legions of the Rhine have hailed Aulus Vitellius and are over the Alps. Otho marches north to meet them with the Praetorians, the gladiators and the legions he can reach. He is taking much of the Senate with him, to keep it where he can see it; the rest he leaves behind under guard. His generals tell him to wait for the Danube legions. He will not wait.`,
    options: [
      { label: 'Ride with Otho\'s army.', hint: (s) => `${pct(BEDRIACUM_DEATH)} you die before the battle is well begun${heirNote(s)}; martial +1 and stress +4 if you live, and there is worse to come on the field. Vitellius will know you fought him (his opinion −20)`,
        effect: (s) => {
          if (rand(s) < BEDRIACUM_DEATH) { playerDies(s, 'killed on the Po, in the first fighting, for Otho'); return ''; }
          like(s, 'vitellius', -20, 'You fought for Otho at Bedriacum');
          return follow(s, 'hg_bed_field', fx.join('You go up the Flaminian Way behind Otho, who walks in front of the standards in an iron corselet, unshaven, on foot, and not at all like himself. At Placentia and at the Po there is fighting, and your side has the better of it', fx.improve(s, 'martial'), fx.stress(s, 4), takeSide(s, ARC, 0, 'Fought for Otho at Bedriacum')));
        } },
      { label: 'Go north with the Senate.', blocked: (s) => (player(s).senator ? null : 'Otho takes the senators. No one has sent for you.'), hint: (s) => `At Mutina the soldiers turn on the senators: oratory check ${pct(fx.checkChance(s, 'oratory', MUTINA_DIFF))} to calm them (dignitas +5), or stress +10 and a beating (health −10)`,
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'oratory', MUTINA_DIFF))) return follow(s, 'hg_bed_mutina', fx.join('The news of the defeat comes to Mutina, and the soldiers say that the senators are glad of it. You stand on a cart and talk to them until the swords go back into their sheaths', fx.dignitas(s, 5), takeSide(s, ARC, 0, 'Calmed Otho\'s soldiers at Mutina')));
          return follow(s, 'hg_bed_mutina', fx.join('The news of the defeat comes to Mutina, and the soldiers say that the senators are glad of it. They drag you out of the town hall by the toga. Their officers stop it, barely', fx.stress(s, 10), fx.health(s, -10)));
        } },
      { label: 'Plead illness and stay in Rome.', hint: () => 'Dignitas −2', effect: (s) => follow(s, 'hg_bed_ceres', fx.join('Your doctor writes a letter. Nobody believes it, and in a few weeks nobody cares', fx.dignitas(s, -2))) },
    ],
  },
  fe_table: {
    id: 'fe_table', image: '🍷', arc: tag(4), title: () => 'At Vitellius\' Table',
    valid: here,
    text: () => `Vitellius has been in Rome a month. He dines four times a day and invites himself to the houses of the great, who ruin themselves to feed him: one dinner was a dish of pike livers, pheasant brains, peacock brains and flamingo tongues. His German legionaries sleep in the porticoes and die of the Roman summer.\n\nOn the first of July the legions of Egypt hailed Titus Flavius Vespasianus emperor, and the East and the Danube have followed. Vespasian's elder brother, Flavius Sabinus, is still prefect of the city, and men are visiting his house after dark.`,
    options: [
      { label: 'Send word to Sabinus that you are with his brother.', hint: () => `${pct(SABINUS_FOUND)} Vitellius' spies learn of it (stress +10, a fine of a fifth of your money); Vespasian will remember (his opinion +15)`,
        effect: (s) => {
          like(s, 'vespasian', 15, 'You sent word that you were with him, in Vitellius\' Rome');
          if (rand(s) < SABINUS_FOUND) return fx.join('Your letter is found on a slave at the Colline Gate. Vitellius is too fat and too frightened to kill you, but not to fine you', fx.stress(s, 10), fx.money(s, -Math.round(Math.max(0, s.player.money) * 0.2)), takeSide(s, ARC, 1, 'Sent word to Flavius Sabinus in Vitellius\' Rome'));
          return fx.join('Sabinus sends back a ring and no letter. That is answer enough', takeSide(s, ARC, 1, 'Sent word to Flavius Sabinus in Vitellius\' Rome'));
        } },
      { label: 'Give Vitellius a dinner.', hint: () => '−5,000 denarii; influence +4; his favour, for what it is worth (his opinion +20)', effect: (s) => { like(s, 'vitellius', 20, 'You gave him a dinner he still talks about'); return fx.join('He eats for six hours and goes home in a litter, asleep', fx.money(s, -5000), fx.influence(s, 4), takeSide(s, ARC, -1, 'Feasted the emperor Vitellius')); } },
      { label: 'Keep your head down.', hint: () => 'No change', effect: () => 'You keep to your house and your accounts, and wait to see who wins.' },
    ],
  },
  fe_capitol: {
    id: 'fe_capitol', image: '🔥', arc: tag(5), title: () => 'The Capitol Burns',
    // a man who went up in the night with Sabinus is on the hill already (engine/capitoliumArdens.ts)
    valid: (s) => here(s) && !s.flags.hgx_hill,
    text: (s) => `${s.flags.hgx_capitol ? 'The nineteenth.' : 'The Flavian armies are at Narnia. Vitellius has tried to abdicate in the Forum, holding out his dagger to the consul; the soldiers and the mob would not let him go. Flavius Sabinus, who had come to take the surrender, has fled with his friends up the Capitol, Vespasian\'s young son Domitian among them.'}\n\nThis morning the Vitellians are storming the hill. There is smoke over the houses on the slope, and then a different smoke. The temple of Jupiter Best and Greatest, the heart of Rome, has caught, and you can see it from every street in the city. Nobody is putting it out. People stand in their doorways with their hands at their sides.`,
    options: [
      { label: 'Go up the Capitol to Sabinus.', hint: (s) => `${pct(CAPITOL_DEATH)} you die in the fire${heirNote(s)}; if you live, you are inside when they break in, and that can cost your life too; Vespasian's favour (his opinion +10), dignitas +2 and health −3`,
        effect: (s) => {
          if (rand(s) < CAPITOL_DEATH) { playerDies(s, 'killed on the way up the burning Capitol to Flavius Sabinus'); return ''; }
          like(s, 'vespasian', 10, 'You went up the burning Capitol to his brother');
          s.flags.hgx_hill = 1;
          s.pending.unshift({ eventId: 'hg_cap_hill', ctx: {} });
          return fx.join('You go up by the back, by the hundred steps, with your toga over your face, and somebody on the wall who is about to drop a stone on you knows you just in time', fx.dignitas(s, 2), fx.health(s, -3), takeSide(s, ARC, 2, 'Went up the burning Capitol with Flavius Sabinus'));
        } },
      { label: 'Hide one of the Flavians in your house.', hint: () => `${pct(HIDE_FOUND)} the Vitellians search the house (health −20); Vespasian will not forget it (his opinion +25)`,
        effect: (s) => {
          like(s, 'vespasian', 25, 'You hid his kinsman from the Vitellians');
          const r = rand(s) < HIDE_FOUND ? fx.join('They break down your door and beat your porter half to death. They do not look in the wine cellar', fx.health(s, -20)) : 'Clemens, who is Sabinus\' younger son, comes over your wall with his hair singed. He sleeps three nights among the oil jars, and asks each morning, politely, whether his father is dead';
          return fx.join(r, takeSide(s, ARC, 2, 'Hid a Flavian from the Vitellians'));
        } },
      { label: 'Stay indoors.', hint: () => 'Stress +4', effect: (s) => fx.join('The ash from Jupiter\'s temple falls in your courtyard for two days', fx.stress(s, 4)) },
    ],
  },
  fe_reckoning: {
    id: 'fe_reckoning', image: '⚖️', arc: tag(6), title: () => 'The Reckoning',
    valid: (s) => reachable(s) && s.player.inRome,
    text: (s) => (tally(s) > 0
      ? `Vespasian is still in Egypt, but his man Mucianus rules Rome in his name, with young Domitian playing at being Caesar. The Senate has voted Vespasian every power in a single law. Today Mucianus reads out the names of the men who kept faith with the Flavians in the bad months, and yours is among them.`
      : `Vespasian is still in Egypt, but his man Mucianus rules Rome in his name. The new regime is making lists. On one of them are the men who sat at Vitellius' table and gave him their money and their praise, and yours is there.`),
    options: [
      { label: 'Accept what is offered.', labelFn: (s) => (tally(s) > 0 ? 'Accept the thanks of the new regime.' : 'Make your peace with Mucianus.'),
        hint: (s) => (tally(s) > 0 ? 'Dignitas +10, influence +8' : `A gift of a tenth of your money (−${Math.round(Math.max(0, s.player.money) * 0.1).toLocaleString()} denarii); the matter is closed`),
        effect: (s) => {
          if (tally(s) > 0) { like(s, 'vespasian', 10, 'You kept faith in the year of four emperors'); return fx.join('A seat near the consuls at the games, and a place on the emperor\'s list of friends', fx.dignitas(s, 10), fx.influence(s, 8)); }
          return fx.join('Mucianus counts the money twice and forgets your name', fx.money(s, -Math.round(Math.max(0, s.player.money) * 0.1)));
        } },
      { label: 'Stand on your record in the Senate.', labelFn: (s) => (tally(s) > 0 ? 'Join Helvidius Priscus in attacking the informers of Nero\'s day.' : 'Answer for yourself in the Senate.'), blocked: (s) => (player(s).senator ? null : 'Only a senator speaks in the House.'),
        hint: (s) => (tally(s) > 0 ? 'Dignitas +4; the new emperor dislikes a Senate that remembers its liberty (Vespasian\'s opinion −5)' : `Oratory check ${pct(fx.checkChance(s, 'oratory', RECKON_DIFF))}: you clear your name (dignitas +3), or lose a fifth of your money and dignitas −8`),
        effect: (s) => {
          if (tally(s) > 0) { like(s, 'vespasian', -5, 'You stood with Helvidius against the informers'); return fx.join('Helvidius goes for Eprius Marcellus like a hound. You go with him. The Senate cheers, and the palace takes note', fx.dignitas(s, 4)); }
          if (fx.roll(s, fx.checkChance(s, 'oratory', RECKON_DIFF))) return fx.join('You remind the Senate how many of them dined with Vitellius too. The matter is dropped', fx.dignitas(s, 3));
          return fx.join('The Senate is in no mood for excuses', fx.money(s, -Math.round(Math.max(0, s.player.money) * 0.2)), fx.dignitas(s, -8));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);

// The premises of the year's scenes (R526, engine/timeline.ts): each comes only while the emperor it shows is the one on
// the throne, and the man who will pull him down is alive. Galba is the scenario's pretender, known by his name.
const galbaRules = (s: GameState): boolean => { const p = s.princepsId ? s.people[s.princepsId] : undefined; return !!p?.alive && p.cognomen === 'Galba'; };
gateEvents(EVENTS, ['fe_galba'], { test: galbaRules });
gateEvents(EVENTS, ['fe_forum'], { test: galbaRules, alive: ['otho'] });
gateEvents(EVENTS, ['fe_bedriacum'], { rules: 'otho', alive: ['vitellius'] });
gateEvents(EVENTS, ['fe_table', 'fe_capitol'], { rules: 'vitellius' });
