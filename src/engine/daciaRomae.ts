// The end of Trajan's Dacian war as Rome saw it. engine/bellumDacicum.ts tells the four days of the war to a man who
// serves in it; a man who does not learns of them where he is: in the House, in the street, or in a camp on another
// river. Two days are his:
//
//  - The king's head, AD 106. Decebalus killed himself when his capital was taken; his head was carried to Rome (Dio
//    68.14.3) and thrown on the Gemonian stairs (Fasti Ostienses for AD 106). The scene is told the month after
//    Sarmizegetusa falls in this game's war, and only if it falls under Trajan.
//  - The games, AD 107. Trajan came home, embassies came to him from as far as India, and he gave shows on 123 days in
//    which some eleven thousand beasts were killed and ten thousand gladiators fought (Dio 68.15.1).
//
// A house that knows Bicilis, the king's companion (engine/exteri.ts), has a third thing to think of on both days.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { reigningPrinceps } from './court';
import { isWard } from './childState';
import { fateOf, moveRegard, recordsNamed } from './exteri';
import { seatOf } from './bellumDacicum';
import { addOpinion, player, sgn, shortName } from './util';
import { ofStanding } from './station';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
/** The effects (the hints read these). */
export const ROMAE = {
  shoutStress: -3, thanksCaesar: 4, thanksInfluence: 2, goldInfluence: 1, goldStress: 1, askRegard: 5, askStress: 2, askCaesar: -2,
  gamesCost: 1_000, gamesPop: 2, gamesStress: -4, gamesDig: 1, lookRegard: 5, lookStress: 2, drinkStress: -4,
} as const;

const trajan = (s: GameState): Person | undefined => { const pr = reigningPrinceps(s); return pr?.hist === 'trajan_f' ? pr : undefined; };
const wonIt = (s: GameState): boolean => s.sflags.hwc_dacia_sarmizegetusa === 'won';
/** The friend, if the house has one there or under its roof, and he is not dead. */
const friend = (s: GameState): 'house' | 'away' | undefined => { const f = fateOf(s, 'dacians', 'Bicilis'); return !f || f === 'dead' ? undefined : f === 'house' ? 'house' : 'away'; };
const free = (s: GameState): boolean => { const pc = player(s); return !s.gameOver && pc.alive && !pc.exiled && !isWard(s) && s.princepsId !== s.playerId && !s.player.command; };
const opinion = (s: GameState, d: number, why: string): string => { const pr = trajan(s); if (!pr) return ''; addOpinion(pr, d, why); return `Caesar's opinion ${sgn(d)}`; };
function regard(s: GameState, d: number): string {
  const x = recordsNamed(s, 'dacians', 'Bicilis')[0];
  return x ? `Bicilis' regard for you ${sgn(moveRegard(s, x, d))}` : '';
}
/** He was in the war himself: a day of it was his (engine/bellumDacicum.ts). */
const served = (s: GameState): boolean => ['dac_tapae', 'dac_pons', 'dac_rex'].some((k) => s.flags[k] !== undefined) || s.flags.dacTribServed !== undefined;

export function daciaRomaeMonthly(s: GameState): void {
  if (s.year < 106 || s.year > 107 || s.pending.length || !free(s) || !trajan(s) || !wonIt(s)) return;
  // no news of Dacia for a man who is in it
  if (s.flags.dacCaput === undefined && s.year === 106 && !seatOf(s) && ![s.player.command?.province, s.player.staffPost?.province, s.player.post?.province, s.player.soldier?.province].includes('dacia')) {
    // a man in the war was there when the king died; anyone else hears of it now
    s.flags.dacCaput = s.year;
    if (s.flags.dac_rex === undefined) s.pending.push({ eventId: 'dac_caput', ctx: { at: s.player.inRome ? (player(s).senator ? 'house' : 'street') : 'away' } });
    return;
  }
  if (s.flags.dacLudi === undefined && s.year === 107 && s.month >= 5 && s.player.inRome) {
    s.flags.dacLudi = s.year;
    s.pending.push({ eventId: 'dac_ludi', ctx: { served: served(s) ? 1 : 0 } });
  }
}

const EV: Record<string, EventDef> = {
  dac_caput: {
    id: 'dac_caput', image: '👑', title: (_s, c) => (c.at === 'away' ? 'News of Dacia' : 'The Head on the Stairs'),
    valid: (s) => !!trajan(s) && wonIt(s),
    text: (s, c: Ctx) => {
      const b = friend(s);
      const his = b === 'house' && c.at === 'away' ? '\n\nBicilis is in your house in Rome. Somebody will have told him by now. He will want to know whether the eyes were shut.'
        : b === 'house' ? '\n\nBicilis is standing in your courtyard. Somebody has already told him. He asks you whether the eyes were shut.'
        : b === 'away' ? '\n\nYou know one man up there by name. Bicilis was the king\'s companion, and nobody in Rome can tell you what has become of the king\'s companions.' : '';
      if (c.at === 'house') return `The letter is wound with laurel. The consul reads it to the House standing: Sarmizegetusa is taken, Decebalus is dead by his own hand, and Dacia is a province of the Roman people. The fathers are on their feet and shouting before he has reached the end. Then they go out to see the rest of it, for the king's head has come with the letter, and it is lying on the Gemonian stairs, where the bodies of traitors are thrown.${his}`;
      if (c.at === 'street') return `You hear the shouting from the next street and run with everyone else. The laurelled letters have come: Sarmizegetusa is taken, Decebalus is dead by his own hand, and Dacia belongs to Rome. They have sent his head. It has been thrown down on the Gemonian stairs, a grey thing with a long beard, and the crowd is six deep, and a man beside you is holding up his little son to see.${his}`;
      return `A rider brings the news with the post. Sarmizegetusa is taken, Decebalus is dead by his own hand, and Dacia is a province of the Roman people. The king's head has gone to Rome, to be thrown on the Gemonian stairs. The man reads it all out twice, because nobody believed the first time that it was over.${his}`;
    },
    options: [
      { label: 'Shout with the rest.', labelFn: (_s, c) => (c.at === 'away' ? 'Drink to it with whoever is there.' : 'Shout with the rest.'), hint: () => `Stress ${sgn(ROMAE.shoutStress)}`,
        effect: (s) => fx.join('Twenty years ago this king took a Roman army and a Roman eagle. Nobody goes home before dark', fx.stress(s, ROMAE.shoutStress)) },
      { label: 'Move that Caesar be voted a thanksgiving and games.', hidden: (_s, c) => c.at !== 'house', blocked: (s) => (player(s).senator ? null : 'You do not sit in the Senate.'),
        hint: () => `Caesar's opinion ${sgn(ROMAE.thanksCaesar)}, Influence ${sgn(ROMAE.thanksInfluence)}`,
        effect: (s) => fx.join('Forty men had the same thought, and you were on your feet first. It is carried without a count, and your name goes to the Danube at the head of the decree', opinion(s, ROMAE.thanksCaesar, 'moved the thanksgiving for Dacia'), fx.influence(s, ROMAE.thanksInfluence)) },
      { label: 'Ask who will have the mines.', hidden: (_s, c) => c.at === 'away', blocked: (_s, c) => (c.at === 'away' ? 'Nobody here knows.' : null),
        hint: () => `Influence ${sgn(ROMAE.goldInfluence)}, Stress ${sgn(ROMAE.goldStress)}`,
        effect: (s) => fx.join(ofStanding(s) ? 'Dacia has more gold than any kingdom Rome ever took. By evening you know which of Caesar\'s procurators will have the mines, and you have dined with his cousin' : 'Dacia has more gold than any kingdom Rome ever took. The contractors are already hiring diggers and clerks behind the Temple of Castor, and you stand near enough to learn their names', fx.influence(s, ROMAE.goldInfluence), fx.stress(s, ROMAE.goldStress)) },
      { label: 'Ask after Bicilis.', labelFn: (s) => (friend(s) === 'house' ? 'Tell him they were shut, and sit with him.' : 'Ask everyone who has come from the Danube about Bicilis.'),
        hidden: (s, c) => !friend(s) || (friend(s) === 'house' && c.at === 'away'), blocked: (s, c) => (!friend(s) ? 'You know nobody in Dacia.' : friend(s) === 'house' && c.at === 'away' ? 'He is in your house in Rome.' : null),
        hint: (s) => `Bicilis' regard for you ${sgn(ROMAE.askRegard)}, Stress ${sgn(ROMAE.askStress)}${friend(s) === 'house' ? '' : `, Caesar's opinion ${sgn(ROMAE.askCaesar)} (it is noticed whom you ask for)`}`,
        effect: (s) => (friend(s) === 'house'
          ? fx.join('He nods. He tells you that the king had a good voice and sang badly, and that he was afraid of nothing but his sister. You have not heard him say so much in a year', regard(s, ROMAE.askRegard), fx.stress(s, ROMAE.askStress))
          : fx.join('A trooper with a bandaged hand has heard the name. The Romans want that man alive, he says, for something he knows. He looks at you for a while after he has said it', regard(s, ROMAE.askRegard), fx.stress(s, ROMAE.askStress), opinion(s, ROMAE.askCaesar, 'asked after a man of Decebalus'))) },
    ],
  },
  dac_ludi: {
    id: 'dac_ludi', image: '🏟', title: () => 'A Hundred and Twenty-Three Days',
    valid: (s) => !!trajan(s) && s.player.inRome,
    text: (s, c: Ctx) => {
      const b = friend(s);
      return `The Dacian war is over, and ${shortName(trajan(s)!)} has come home to celebrate it. There will be shows on a hundred and twenty-three days. Ten thousand gladiators are to fight in them, and the ships at Ostia are unloading beasts by the thousand; at night, when the wind is right, the whole city can hear them. Envoys have come from as far away as India to sit in Caesar's box and be shown what Rome is.\n\nThere are Dacian captives in the sand this morning, given their own curved swords to die with.${Number(c.served) ? ' You know those swords. You have seen what they do to a shield arm.' : ''}${b === 'house' ? ' Bicilis has not left his room.' : b === 'away' ? ' You find that you are looking at their faces, one after another.' : ''}`;
    },
    options: [
      { label: 'Take your seat, and stay for the fights.', hint: () => `Stress ${sgn(ROMAE.gamesStress)}`,
        effect: (s) => fx.join('You go on nine days of the hundred and twenty-three. By the end you cannot remember which beasts you saw on which', fx.stress(s, ROMAE.gamesStress)) },
      { label: `Hire a stand and seat your clients in it (${ROMAE.gamesCost.toLocaleString('en-US')} denarii).`, labelFn: (s) => `Hire places for your ${s.player.clients >= 10 ? 'clients' : 'neighbours'} (${ROMAE.gamesCost.toLocaleString('en-US')} denarii).`,
        hint: () => `−${ROMAE.gamesCost.toLocaleString('en-US')} denarii; Popularity ${sgn(ROMAE.gamesPop)}`,
        blocked: (s) => (s.player.money < ROMAE.gamesCost ? `You need ${ROMAE.gamesCost.toLocaleString('en-US')} denarii.` : null),
        effect: (s) => fx.join('They talk of it for years: the day they sat in the shade and saw forty lions, and who had paid', fx.money(s, -ROMAE.gamesCost), fx.popularity(s, ROMAE.gamesPop)) },
      { label: 'Find the men who came home from it.', hidden: (_s, c) => !Number(c.served), blocked: (_s, c) => (Number(c.served) ? null : 'You were not in that war.'),
        hint: () => `Stress ${sgn(ROMAE.drinkStress)}, Dignitas ${sgn(ROMAE.gamesDig)}`,
        effect: (s) => fx.join('There is a wine-shop by the Porta Capena where the discharged men go. You leave the amphitheatre at noon and sit there until dark, and nobody in the room says the word Dacia, and nobody needs to', fx.stress(s, ROMAE.drinkStress), fx.dignitas(s, ROMAE.gamesDig)) },
      { label: 'Look for his face among the captives.', labelFn: (s) => (friend(s) === 'house' ? 'Stay at home with Bicilis.' : 'Look for his face among the captives.'), hidden: (s) => !friend(s), blocked: (s) => (friend(s) ? null : 'You know nobody in Dacia.'),
        hint: () => `Bicilis' regard for you ${sgn(ROMAE.lookRegard)}, Stress ${sgn(ROMAE.lookStress)}`,
        effect: (s) => (friend(s) === 'house'
          ? fx.join('You play at dice with him all morning with the shutters closed. The shouting comes over the roofs every time a man goes down, and each time he stops, and waits, and throws again', regard(s, ROMAE.lookRegard), fx.stress(s, ROMAE.lookStress))
          : fx.join('You pay a keeper to let you walk along the cages before the gates open. He is not there. A boy with a Dacian cap tells you, in soldier\'s Latin, that he will remember a Roman who asked', regard(s, ROMAE.lookRegard), fx.stress(s, ROMAE.lookStress))) },
    ],
  },
};
Object.assign(EVENTS, EV);
