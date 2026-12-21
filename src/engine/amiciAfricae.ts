// Rome's first friends in Africa in Hannibal's war (Round 473): two days of the first start's early years, for a
// senator in Rome or a young man of a senatorial or equestrian house there, each once in a game.
// - 213 BC: the Scipios in Spain heard that Syphax, king of the western Numidians, had broken with Carthage, and sent
//   three centurions to him to make a friendship, promising that the Senate and people of Rome would repay whatever he
//   did against the Carthaginians. Syphax asked that one of them stay to teach his foot soldiers, for the Numidians knew
//   nothing but fighting on horseback, to keep their ranks and follow the standards; Quintus Statorius stayed, and the
//   king's envoys went to Spain to swear the treaty (Livy 24.48.2–13). Publius Scipio, the general's son, was curule
//   aedile in Rome that year (Livy 25.2.6). The world's line of the meeting is data/firstContact.ts (numidia): the scene
//   comes the month it is heard, or later in the year. Syphax went over to Carthage in 205/204 BC, when he married
//   Sophonisba, the daughter of Hasdrubal son of Gisgo (Livy 29.23): the man who warned in 213 BC that a king taught Roman
//   drill might turn it on Rome hears of it in 204 BC, and is remembered for it.
// - 210 BC: Italy was starving, its fields wasted up to the gates of Rome, and every land but Egypt at war, so that a
//   Sicilian medimnus of wheat cost fifteen drachmas; the Romans sent to Ptolemy for grain (Polybius 9.11a). Marcus
//   Atilius and Manius Acilius went to Alexandria to renew the friendship, with a toga, a purple tunic and an ivory chair
//   for the king, and an embroidered robe and a purple cloak for the queen (Livy 27.4.10), whom Livy calls Cleopatra; she
//   was Arsinoe, the king's sister. Syphax's envoys were heard in Rome the same year and sent home with a purple toga and
//   tunic, an ivory chair and a golden bowl for their king (Livy 27.4.5–8). Whether Ptolemy sent grain the sources do not
//   say: the game rolls for it, at odds the scene shows. A man who sails with the envoys meets the king and his minister
//   Sosibius, and both go into the house's record of the world (engine/exteri.ts); and the king's great galley of forty
//   banks, rowed by four thousand men and built for show (Athenaeus 5.203e–204a; Plutarch, Demetrius 43.5).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { metRome } from '../data/firstContact';
import { knowExterus } from './exteri';
import { addOpinion, age, log, player, sgn, shortName } from './util';
import { clamp } from './rng';
import * as fx from './effects';

const pct = (p: number): string => `${Math.round(p * 100)}%`;

/** The odds and effects (the hints read these). */
export const AFR = {
  minAge: 16, prestige: 25,
  // 213 BC: Syphax's centurions
  syxSpeakDig: 2, syxSpeakDigYoung: 1, syxScipio: 5, syxWarnDig: 1, syxEchoDig: 3, syxLetter: 0.5,
  // 210 BC: grain from Egypt
  grainMonth: 4, grain: 8,
  graGo: 0.5, graGoStress: 4, graFever: 0.1, graFeverHealth: -10, graLearn: 0.5,
  graSpeak: 0.5, graSpeakDig: 2, graSpeakFailDig: -1,
  graProudDig: 1, graProudPop: -3,
  graQuiet: 0.4,
} as const;

const stands = (s: GameState, id: string): boolean => !!POWER_DEFS[id] && powerExists(POWER_DEFS[id], s.year) && !s.foreign?.[id]?.gone;
const living = (s: GameState, key: string): Person | undefined => Object.values(s.people).find((p) => p.hist === key && p.alive && p.id !== s.playerId);

/** In Rome, of age, free, and a man who would hear it: a senator, or the son of a senatorial or equestrian house. */
export function there(s: GameState): boolean {
  const pc = player(s);
  if (!pc?.alive || pc.exiled || !s.player.inRome || age(s, pc) < AFR.minAge) return false;
  return pc.senator || s.families[s.playerFamilyId].prestige >= AFR.prestige || !!s.flags.equestrian;
}
const pendingHere = (s: GameState): boolean => s.pending.some((p) => p.eventId.startsWith('afr_'));

export function amiciAfricaeMonthly(s: GameState): void {
  if (s.gameOver || s.year < -213 || s.year > -204) return;
  // 213 BC: once the meeting with Syphax is heard (data/firstContact.ts), in its year
  if (s.year === -213 && s.flags.afrSyphax === undefined && metRome(s, 'numidia') && there(s) && !pendingHere(s)) {
    s.flags.afrSyphax = s.year;
    s.pending.push({ eventId: 'afr_syphax', ctx: {} });
  }
  // 210 BC: from May, while Egypt stands
  if (s.year === -210 && s.month >= AFR.grainMonth && s.flags.afrGrain === undefined && stands(s, 'ptolemies') && there(s) && !pendingHere(s)) {
    s.flags.afrGrain = s.year;
    s.pending.push({ eventId: 'afr_frumentum', ctx: {} });
  }
  // 204 BC: Syphax goes over to Carthage, and the man who warned of it is remembered (only the man himself, not his heir)
  if (s.year === -204 && s.month >= 1 && s.sflags.afrSyphaxWarn === s.playerId && s.flags.afrSyphaxEcho === undefined && player(s)?.alive) {
    s.flags.afrSyphaxEcho = s.year;
    log(s, fx.join('News from Africa: Syphax has married Sophonisba, the daughter of Hasdrubal son of Gisgo, and gone over to Carthage with the foot soldiers the Scipios\' centurion taught him. Men remember that you warned of it nine years ago', fx.dignitas(s, AFR.syxEchoDig)), 'politics');
  }
}

// —— helpers for the scenes ——
const busy = (s: GameState): string | null => {
  const pc = player(s);
  if (s.player.command || s.player.staffPost || s.player.post) return 'You are needed at your post.';
  if (s.player.soldier) return 'You are serving in the ranks.';
  if (pc.currentOffice) return 'You hold office this year.';
  if (s.player.candidacy) return 'Not while you are standing for office.';
  return null;
};
/** A famous man's opinion of you: "P. Cornelius Scipio's opinion +5". */
function opinion(s: GameState, key: string, d: number, why: string): string {
  const p = living(s, key);
  if (!p) return '';
  addOpinion(p, d, why);
  return `${shortName(p)}'s opinion ${sgn(d)}`;
}
/** Whether the king sends grain: Rome's grain rises if he does. */
function ptolemyAnswers(s: GameState, p: number): { ok: boolean; text: string } {
  if (!fx.roll(s, p)) return { ok: false, text: 'The envoys come home in the autumn with the king\'s thanks for his presents, his friendship renewed, and no grain' };
  s.world.grain = clamp(s.world.grain + AFR.grain, 0, 100);
  return { ok: true, text: `In the autumn the grain ships come in from Alexandria (Grain +${AFR.grain})` };
}
const scipioNote = (s: GameState): string => (living(s, 'africanus') ? `; Publius Scipio's opinion +${AFR.syxScipio}` : '');

const EV: Record<string, EventDef> = {
  afr_syphax: {
    id: 'afr_syphax', image: '🤝', title: () => 'Centurions for a King', valid: there,
    text: (s) => {
      const body = 'They have heard that Syphax, king of the Numidians of the west, has quarrelled with Carthage, and they have sent three centurions across the strait to make a friendship with him, promising that the Senate and people of Rome will repay whatever he does against the Carthaginians. The king received them gladly. His Numidians, he told them, are the best horsemen in Africa and know nothing of fighting on foot, and he asked that one of the three stay with him to teach his foot soldiers to keep their ranks and follow the standards. Quintus Statorius has stayed, and the king\'s envoys have gone to Spain to swear the treaty.';
      if (player(s).senator) return `A letter from the Scipios in Spain is read to the House. ${body}\n\nThe consul asks the House whether it will stand by the Scipios' promise.`;
      const host = living(s, 'africanus') ? 'the young aedile Publius Scipio, the general\'s son,' : 'one of the Cornelii,';
      return `At dinner in the house of ${host} a letter from the Scipios in Spain is read out to the guests. ${body}\n\nThe older guests argue across the couches about what a king will do with Roman drill once he has it.`;
    },
    options: [
      { label: 'Speak for the Scipios\' promise.',
        labelFn: (s) => (player(s).senator ? 'Speak in the House for the Scipios\' promise.' : 'Say that Rome must stand by the Scipios\' word.'),
        hint: (s) => `Dignitas +${player(s).senator ? AFR.syxSpeakDig : AFR.syxSpeakDigYoung}${scipioNote(s)}`,
        effect: (s) => {
          s.sflags.afrSyphaxBy = s.playerId;
          const sen = player(s).senator;
          return fx.join(sen ? 'The House votes to stand by the promise, and the Scipios\' courier goes back to Spain with the decree' : 'A king who fights Carthage is worth a centurion, you say, and the general\'s son raises his cup to you',
            fx.dignitas(s, sen ? AFR.syxSpeakDig : AFR.syxSpeakDigYoung), opinion(s, 'africanus', AFR.syxScipio, 'stood by his father\'s promise to Syphax'));
        } },
      { label: 'Warn that a king taught Roman drill may one day turn it on Rome.',
        hint: () => `Dignitas +${AFR.syxWarnDig}; if Syphax goes over to Carthage within ten years, Dignitas +${AFR.syxEchoDig} then`,
        effect: (s) => {
          s.sflags.afrSyphaxWarn = s.playerId;
          return fx.join('Kings change sides, you say, and keep what they learned. The old men nod; the young ones laugh. Statorius stays in Numidia all the same', fx.dignitas(s, AFR.syxWarnDig));
        } },
      { label: 'Write to Statorius by the next courier, and ask how the Numidians take to the drill.',
        hint: () => `${pct(AFR.syxLetter)} that his answer teaches you something: Martial +1`,
        effect: (s) => (fx.roll(s, AFR.syxLetter)
          ? fx.join('His answer comes in the autumn, in a centurion\'s hand: they learned to dig a camp in a month and to keep their ranks in three, and the king has beaten the Carthaginians in the open field with them. He tells you how he did it, and you read it twice', fx.improve(s, 'martial'))
          : 'No answer comes. The courier was lost at sea, or Statorius has better things to do') },
    ],
  },

  afr_frumentum: {
    id: 'afr_frumentum', image: '🌾', title: () => 'Grain from Egypt', valid: (s) => there(s) && stands(s, 'ptolemies'),
    text: (s) => {
      const sen = player(s).senator;
      const thanks = s.sflags.afrSyphaxBy === s.playerId ? ' One of them asked for you by name, to thank you for speaking for his king three years ago.' : '';
      const you = sen
        ? 'The House is to settle the envoys\' instructions today.'
        : 'Atilius is a friend of your family, and there is room on his ship for a young man who wants to see Alexandria.';
      return `Italy is starving. The armies have eaten the fields bare up to the gates of Rome, and there is no grain to be bought abroad, for every land but Egypt is at war: a Sicilian measure of wheat costs fifteen drachmas, when it can be found at all. The Senate is sending Marcus Atilius and Manius Acilius to Alexandria to renew the friendship with King Ptolemy, with a toga, a purple tunic and an ivory chair for him and an embroidered robe and a purple cloak for the queen, and to ask him for grain.\n\nSyphax's envoys were heard this spring as well, and have gone home with a purple toga, an ivory chair and a golden bowl for their king.${thanks}\n\n${you}`;
    },
    options: [
      { label: 'Sail with the envoys to Alexandria.', blocked: busy,
        hint: () => `${pct(AFR.graGo)} the king sends grain (Grain +${AFR.grain}); Stress +${AFR.graGoStress}; ${pct(AFR.graFever)} a fever at sea (Health ${sgn(AFR.graFeverHealth)}); ${pct(AFR.graLearn)} Learning +1 among the scholars of the Museum; you meet King Ptolemy and his minister Sosibius`,
        effect: (s) => {
          // a king dies when his people's list of rulers says (engine/regisMors.ts); Sosibius died soon after his king,
          // about 203 BC, after twenty years as the first man of the court (Polybius 15.25)
          knowExterus(s, 'ptolemies', 'Ptolemy IV', 'king', { born: -244, note: 'received you with the Senate\'s envoys at Alexandria in 210 BC, when Rome asked him for grain' });
          knowExterus(s, 'ptolemies', 'Sosibius', 'met', { born: -275, note: 'talked of grain and the war with you at Alexandria in 210 BC' }).senex ??= { dies: -203 };
          const fever = fx.roll(s, AFR.graFever);
          const learned = fx.roll(s, AFR.graLearn);
          const a = ptolemyAnswers(s, AFR.graGo);
          return fx.join('You see the lighthouse on Pharos from a day out to sea, and in the harbour the king\'s great galley, which four thousand men row and which has never been to war. Sosibius, who governs for him, hears the envoys out, asks after Hannibal as a man asks after the weather, and promises to put the matter to the king',
            a.text, fx.stress(s, AFR.graGoStress), fever ? fx.join('A fever takes you on the voyage home', fx.health(s, AFR.graFeverHealth)) : '',
            learned ? fx.join('In the Museum an old grammarian shows you the books of the Library', fx.improve(s, 'learning')) : '');
        } },
      { label: 'Speak in the House: ask the king openly for grain, and offer to pay for it.',
        blocked: (s) => (player(s).senator ? null : 'Only a senator speaks in the House.'),
        hint: () => `${pct(AFR.graSpeak)} the king sends grain: Grain +${AFR.grain} and Dignitas +${AFR.graSpeakDig}; else Dignitas ${sgn(AFR.graSpeakFailDig)}`,
        effect: (s) => {
          const a = ptolemyAnswers(s, AFR.graSpeak);
          return fx.join('A starving city cannot afford its pride, you tell the House, and the envoys go with instructions to ask plainly and pay in silver', a.text, fx.dignitas(s, a.ok ? AFR.graSpeakDig : AFR.graSpeakFailDig));
        } },
      { label: 'Say that Rome does not beg kings for bread: let the envoys renew the friendship and no more.',
        hint: () => `Dignitas +${AFR.graProudDig}, Popularity ${sgn(AFR.graProudPop)}; the envoys ask for no grain`,
        effect: (s) => fx.join('The old men approve; the Forum, which is hungry, does not. The envoys carry the presents to Alexandria and ask for nothing', fx.dignitas(s, AFR.graProudDig), fx.popularity(s, AFR.graProudPop)) },
      { label: 'Leave it to the envoys.',
        hint: () => `${pct(AFR.graQuiet)} the king sends grain all the same (Grain +${AFR.grain}); nothing changes for you`,
        effect: (s) => fx.join('You let the envoys go as the House sends them', ptolemyAnswers(s, AFR.graQuiet).text) },
    ],
  },
};
Object.assign(EVENTS, EV);
