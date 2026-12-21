import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, rand } from './rng';
import { player, shortName, stat, addOpinion, gentes } from './util';
import * as fx from './effects';
import { exilePlayer, sentenceWords } from './courts';
import { playerDies } from './family';
import { civilBattleOdds, civilWarOdds, cwTheatre } from './era';
import { TACTICS, type Tactic } from './military';
import { dynastCivilHint, dynastCivilWar } from './dynastState';
import { imperialNames } from './factionNames';
import { heirNote } from './heirNote';

const pct = (p: number) => `${Math.round(p * 100)}%`;

const cwBattleOdds = (s: GameState, t: Tactic): number => civilBattleOdds(s, TACTICS[t].bonus, TACTICS[t].spread);

const ERA_EVENTS: Record<string, EventDef> = {
  crisis_begins: {
    id: 'crisis_begins', image: '🌩', title: () => 'The Republic in Crisis',
    text: () => 'Riots in the Forum. Tribunes murdered on the Capitol. Generals who will not lay down their commands. Old men in the Senate say the Republic has not been so close to ruin since Hannibal stood at the gates.\n\nIn times like these, men with legions behind them begin to wonder what the laws are worth. (Stability below 33: civil war becomes possible. Commanders with loyal legions may march on Rome.)',
    options: [
      { label: 'Stand for the laws and the Senate.', hint: () => 'Optimates +6; dignitas +3', effect: (s) => fx.join(fx.standing(s, 'optimates', 6), fx.dignitas(s, 3)) },
      { label: 'The people must be heard — reform or ruin.', hint: () => 'Populares +6; popularity +4', effect: (s) => fx.join(fx.standing(s, 'populares', 6), fx.popularity(s, 4)) },
      { label: 'Watch. Wait. Prepare.', hint: () => 'Influence +6', effect: (s) => fx.influence(s, 6) },
    ],
  },
  civil_war: {
    id: 'civil_war', image: '⚔', title: (s) => `${shortName(s.people[s.sflags.cwRebel])} Marches on Rome`,
    text: (s) => {
      const rebel = shortName(s.people[s.sflags.cwRebel]);
      if (!imperialNames(s)) return `${rebel} has crossed into Italy at the head of his legions, declaring he comes to "free the Republic from a faction". The consuls are levying troops in panic; half the Senate is packing for Greece.\n\nEvery man in Rome must choose.`;
      // a war for the throne, empty or held, in the words of its years: no purple and no Praetorians before 27 BC, and no
      // Praetorians after Constantine disbanded them (AD 312)
      const holder = s.princepsId && s.people[s.princepsId]?.alive ? shortName(s.people[s.princepsId]) : '';
      if (s.year < -27) return `${rebel} marches on Rome at the head of his legions ${holder ? `to take the state from ${holder}` : 'to make himself First Citizen'}. The veterans are arming; the Senate says nothing and writes letters to both sides.\n\nEvery man in Rome must choose.`;
      return `${rebel} has crossed the Alps with his legions ${holder ? `to take the purple from ${holder}` : 'to claim the empty throne'}. ${s.year > 312 ? 'The palace guards' : 'The Praetorians'} are sharpening their swords; the Senate says nothing and writes letters to both sides.\n\nEvery man in Rome must choose.`;
    },
    options: [
      { label: 'Stand with those who hold Rome.', hint: (s) => `Optimates +10; populares −5; ${shortName(s.people[s.sflags.cwRebel])} −40${dynastCivilHint(s, 'loyalist')}`,
        effect: (s) => { const dl = dynastCivilWar(s, 'loyalist'); s.sflags.cwSide = 'loyalist'; addOpinion(s.people[s.sflags.cwRebel], -40); return fx.join(fx.standing(s, 'optimates', 10), fx.standing(s, 'populares', -5), dl); } },
      { label: `Join the march on Rome.`, hint: (s) => `Optimates −12; populares +6; ${shortName(s.people[s.sflags.cwRebel])} +40${dynastCivilHint(s, 'rebel')}`,
        effect: (s) => { const dl = dynastCivilWar(s, 'rebel'); s.sflags.cwSide = 'rebel'; addOpinion(s.people[s.sflags.cwRebel], 40); return fx.join(fx.standing(s, 'optimates', -12), fx.standing(s, 'populares', 6), dl); } },
      { label: 'Retire to your villa and wait.', labelFn: (s) => (s.player.soldier ? 'Keep your head down, and go where your legion goes.' : !s.player.inRome ? 'Stay at your post, far from Italy, and wait.' : 'Retire to your villa and wait.'), hint: (s) => `Dignitas −5; stress −5${dynastCivilHint(s, 'neutral')}`, effect: (s) => { const dl = dynastCivilWar(s, 'neutral'); s.sflags.cwSide = 'neutral'; return fx.join(fx.dignitas(s, -5), fx.stress(s, -5), dl); } },
    ],
  },
  rubicon: {
    id: 'rubicon', image: '🎲', title: (s) => (imperialNames(s) ? 'Ave Imperator' : 'Alea Iacta Est'),
    text: (s) => (!imperialNames(s)
      ? 'At dawn your legions wade across the little river that marks the edge of your province. Beyond it, under the law, you are a public enemy. The Senate will declare you hostis. Only victory can make this legal now.\n\nYou must defeat the armies of the Republic in the field. If you win, Rome is yours. If you lose — there is no coming back.'
      // a usurper's words by his years: no emperor and no purple before Augustus' settlement, no shield before Julian's
      : `At dawn your legions break camp and take the road for Italy. They have ${s.year >= 360 ? 'raised you on a shield and hailed you emperor' : s.year >= -27 ? 'hailed you emperor and sworn the oath to you' : 'hailed you imperator and sworn to follow you'}; by the time the news reaches Rome the Senate will have declared you a public enemy, as it must while another man holds the city.\n\nYou must beat his armies in the field. If you win, ${s.year >= -27 ? 'the purple is yours' : 'Rome is yours'} and the Senate will discover that it always loved you. If you lose — there is no coming back.`),
    options: [{ label: 'Forward, to Rome.', effect: (s) => fx.join(fx.standing(s, 'optimates', -40), fx.popularity(s, 5)) }],
  },
  cw_battle: {
    valid: (s) => s.era === 'civil_war',
    id: 'cw_battle', image: '⚔', title: () => 'Battle of the Civil War',
    text: (s) => `The campaign is in ${cwTheatre(s.flags.cwProgress ?? 0)}. The loyalist army blocks your road. Your legions (loyalty ${s.player.command?.loyalty ?? '—'}) face Romans in Roman armour. War progress: ${Math.round(s.flags.cwProgress ?? 0)} (100 = victory).`,
    options: (['aggressive', 'steady', 'cautious'] as Tactic[]).map((t) => ({
      label: `${TACTICS[t].name} — ${TACTICS[t].desc}`,
      hint: (s: GameState) => `Victory chance this battle: ${pct(cwBattleOdds(s, t))} (the whole war at these odds ≈ ${pct(civilWarOdds(cwBattleOdds(s, t), TACTICS[t].spread))}): war +${Math.round(20 * TACTICS[t].spread)}, legion loyalty +2; if beaten, war −${Math.round(18 * TACTICS[t].spread)}, loyalty −8`,
      effect: (s: GameState) => {
        const won = rand(s) < cwBattleOdds(s, t);
        const swing = Math.round((won ? 20 : -18) * TACTICS[t].spread);
        s.flags.cwProgress = (s.flags.cwProgress ?? 0) + swing;
        if (s.player.command) s.player.command.loyalty = clamp(s.player.command.loyalty + (won ? 2 : -8), 0, 100);
        return won ? `The enemy breaks. Their survivors come over to you in droves. (War +${swing})` : `A bloody check. Your men fall back. (War ${swing})`;
      },
    })),
  },
  rubicon_lost: {
    id: 'rubicon_lost', image: '☠', title: () => 'Defeat',
    text: (s) => `Your army is broken. The last of your men surrender, and ${!imperialNames(s) ? 'the consuls’' : s.year >= -27 ? 'the emperor’s' : 'the First Citizen’s'} cavalry close in. A slave offers you a sword.`,
    options: [
      { label: 'Die like a Roman.', hint: (s) => `You die by your own hand${heirNote(s)}`, effect: (s) => { playerDies(s, 'by his own hand after defeat in civil war'); return ''; } },
      { label: 'Flee to the East and beg for mercy later.', hint: (s) => `Escape: ${pct(0.3 + stat(player(s), 'intrigue') * 0.03)}: exile for 10 years (a fine of 35% of your money, dignitas −40%); otherwise you are cut down as you flee${heirNote(s)}`, effect: (s) => {
        if (rand(s) < 0.3 + stat(player(s), 'intrigue') * 0.03) {
          s.player.command = undefined;
          s.flags.wasHostis = 1;
          return exilePlayer(s, 10, { east: true }); // he fled East: a Greek city there, or an Aegean island under the emperors
        }
        playerDies(s, 'cut down while fleeing');
        return '';
      } },
    ],
  },
  became_princeps: {
    id: 'became_princeps', image: '👑', title: () => 'First Citizen',
    text: (s) => `It is over. Your enemies are dead, fled, or kneeling. The Senate — what remains of it — votes you every honour it can invent. ${s.year < 14 ? 'You refuse the crown, of course. You are merely Princeps: first among equals.' : s.year < 284 ? 'You take the names every emperor takes, Caesar and Augustus, and the Senate confers the powers in one decree, as it has for every emperor since Vespasian.' : 'You are Augustus now. Men kneel to kiss the hem of your purple, and the court learns your moods.'}\n\nBut the legions are yours, the treasury is yours, and the elections will return whomever you commend. Now begins the harder task: to rule, and to survive. Keep the legions paid, the Senate flattered, the people fed — and choose an heir worthy of the masks of the ${gentes(s.families[s.playerFamilyId].nomen)}.`,
    options: [
      { label: 'Restore the Republic — in name.', labelFn: (s) => (s.year < 14 ? 'Restore the Republic — in name.' : 'Rule with the Senate, as the good emperors did.'), hint: () => 'Senate favour +15; Optimates +20, dignitas +20', effect: (s) => { s.flags.senateFavour = (s.flags.senateFavour ?? 40) + 15; return fx.join(fx.standing(s, 'optimates', 20), fx.dignitas(s, 20)); } },
      { label: 'Rule openly as Dictator for life.', labelFn: (s) => (s.year < 14 ? 'Rule openly as Dictator for life.' : 'Rule by the army, and let the Senate learn its place.'), hint: () => 'Legion loyalty +10, Senate favour −20; Optimates −20, popularity +6', effect: (s) => { s.flags.legionLoyalty = (s.flags.legionLoyalty ?? 60) + 10; s.flags.senateFavour = (s.flags.senateFavour ?? 40) - 20; return fx.join(fx.standing(s, 'optimates', -20), fx.popularity(s, 6)); } },
    ],
  },
  npc_princeps: {
    id: 'npc_princeps', image: '👑', title: () => 'A Master for Rome',
    text: (s, c) => `${shortName(s.people[s.princepsId!])} rules Rome now, as Princeps. ${Number(c.won) ? 'You chose the winning side, and he does not forget his friends.' : c.side === 'neutral' ? 'You sat out the war. He is coolly polite.' : 'You fought against him. He has offered clemency — this time.'}\n\nUnder the new order, elections are a formality for anyone the Princeps does not favour. Court his friendship, serve in his provinces — or wait for his successor.`,
    options: [{
      label: 'Adapt to the new order.',
      // a sentence while one already runs lengthens it, and the hint says so (courts.ts sentenceWords, R449)
      hint: (s, c) => (Number(c.won) ? 'Dignitas +25; +50,000 denarii; his opinion of you becomes 60' : c.side === 'loyalist' ? `Accept his clemency (his opinion becomes −20): dignitas −15, or 30% his friends have you sentenced instead: ${sentenceWords(s, 4)}` : 'His opinion of you becomes neutral (0); nothing else changes'),
      effect: (s, c) => {
        const pr = s.people[s.princepsId!];
        if (Number(c.won)) {
          pr.opinion = 60;
          return fx.join(fx.dignitas(s, 25), fx.money(s, 50_000));
        }
        if (c.side === 'loyalist') {
          pr.opinion = -20;
          if (chance(s, 0.3)) return fx.join('His friends were not so forgiving', exilePlayer(s, 4, { by: s.princepsId })); // his sentence: Caesar's own islands, and he is the man to write to
          return fx.join('He keeps his word', fx.dignitas(s, -15));
        }
        pr.opinion = 0;
        return 'You keep your head down.';
      },
    }, {
      label: 'Retire to your estates until the storm passes.',
      hint: () => 'Safe: dignitas −30, popularity −10, influence halved; he thinks you harmless (his opinion becomes −5)',
      blocked: (_s, c) => (c.side === 'loyalist' && !Number(c.won) ? null : 'Only for those who fought against him'),
      effect: (s) => {
        s.people[s.princepsId!].opinion = -5;
        const inf = Math.floor(s.player.influence / 2);
        return fx.join('You leave Rome quietly and write letters about agriculture', fx.dignitas(s, -30), fx.popularity(s, -10), fx.influence(s, -inf));
      },
    }],
  },
  republic_saved: {
    id: 'republic_saved', image: '🏛', title: () => 'The Republic Endures',
    text: (_s, c) => `The rebellion is crushed. ${Number(c.won) ? 'Your loyalty is rewarded: the Senate thanks you by name.' : c.side === 'rebel' ? 'You backed the losing side. There are lists being drawn up...' : 'You kept out of it.'}`,
    options: [{
      label: 'So be it.',
      effect: (s, c) => {
        if (Number(c.won)) return fx.join(fx.dignitas(s, 30), fx.standing(s, 'optimates', 10));
        if (c.side === 'rebel') return chance(s, 0.5) ? exilePlayer(s, 5) : fx.join(fx.dignitas(s, -20), fx.money(s, -Math.round(Math.max(0, s.player.money) * 0.3)));
        return '';
      },
    }],
  },
  usurper: {
    id: 'usurper', image: '🦅', title: () => 'Hailed Imperator',
    text: (s, c) => `Your legions have not been paid what they were promised, nor seen their emperor in years. On the frontier, ${shortName(s.people[String(c.rebel)])} has been raised on his soldiers' shields and hailed Imperator. He is marching on Rome.\n\nThe war goes on month by month (the stronger side gains); if it is lost, so is your life.`,
    options: [
      {
        label: 'Buy the army back: a donative to every legion.',
        hint: (s) => `Treasury −3,000,000${s.world.treasury < 3_000_000 ? ' (the treasury cannot pay it)' : ''}; legion loyalty +25; the war swings 30 your way`,
        blocked: (s) => (s.world.treasury < 3_000_000 ? 'The treasury cannot pay it.' : null),
        effect: (s) => { s.world.treasury -= 3_000_000; s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 0) + 25, 0, 100); s.flags.cwProgress = (s.flags.cwProgress ?? 0) - 30; return 'Gold goes north by the wagonload. Treasury −3,000,000; legion loyalty +25; the war swings your way (−30)'; },
      },
      {
        label: 'Take the field yourself.',
        hint: (s) => `${pct(0.35 + stat(player(s), 'martial') * 0.025)}: the war swings 45 your way, legion loyalty +15; otherwise it swings 25 his way and you are wounded (health −20)`,
        effect: (s) => {
          if (rand(s) < 0.35 + stat(player(s), 'martial') * 0.025) { s.flags.cwProgress = (s.flags.cwProgress ?? 0) - 45; s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 0) + 15, 0, 100); return 'The legions see their emperor in armour, and remember their oath. The war swings your way (−45); legion loyalty +15'; }
          s.flags.cwProgress = (s.flags.cwProgress ?? 0) + 25;
          return fx.join('A rout on the road north. The war swings his way (+25)', fx.health(s, -20));
        },
      },
      { label: 'Trust your generals and the Praetorians.', hint: () => 'No cost; the war is fought by others', effect: () => 'You stay in the palace and wait for the dispatches.' },
    ],
  },
  conspiracy: {
    id: 'conspiracy', image: '🗡', title: () => 'Conspiracy!',
    text: (_s, c) => `Your agents uncover a plot against your life. ${c.cause === 'legions' ? 'Officers of the legions, unpaid and resentful, are involved.' : c.cause === 'senate' ? 'Leading senators, nostalgic for liberty, are behind it.' : 'The people’s love has cooled, and the conspirators count on that.'}`,
    options: [
      { label: 'Strike first: arrests and executions.', hint: () => 'Safe: the Senate’s favour −12, popularity −4, stress +8', effect: (s) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 12, 0, 100); return fx.join('The plotters die. The Senate’s favour −12', fx.popularity(s, -4), fx.stress(s, 8)); } },
      { label: 'Pardon them publicly — clementia.', hint: (s) => `Survival: ${pct(0.55 + stat(player(s), 'intrigue') * 0.02)}: the Senate's favour +15, dignitas +15, popularity +5; otherwise the men you pardoned stab you${heirNote(s)}`, effect: (s) => {
        if (rand(s) < 0.55 + stat(player(s), 'intrigue') * 0.02) { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + 15, 0, 100); return fx.join(fx.dignitas(s, 15), fx.popularity(s, 5)); }
        playerDies(s, 'stabbed by conspirators he had pardoned');
        return '';
      } },
      { label: 'Pay a donative to the legions.', hint: () => '−200,000 denarii; legion loyalty +25', blocked: (s) => (s.player.money < 200_000 ? 'Not enough money' : null), effect: (s) => { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 25, 0, 100); return fx.money(s, -200_000); } },
    ],
  },
  imperial_succession: {
    id: 'imperial_succession', image: '👑', title: () => 'A New Princeps',
    text: (s, c) => `${shortName(s.people[String(c.pid)])} is now First Citizen. The courtiers are already rearranging themselves around him.`,
    options: [{ label: 'Pay your respects.', hint: () => 'His opinion of you +10', effect: (s, c) => { const p = s.people[String(c.pid)]; addOpinion(p, 10); return `${shortName(p)}'s opinion of you +10`; } }],
  },
};

Object.assign(EVENTS, ERA_EVENTS);
