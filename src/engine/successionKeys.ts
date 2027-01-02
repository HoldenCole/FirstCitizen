// What dies with the head of the house. engine/family.ts playerDies clears the threads of each system by name; this module
// clears the man's own record: what the courts, the voters and the colleges held against him or in his favour.
// tests/r536f.test.ts sets every flag the engine uses, lets the head of the house die, and fails if one is still standing
// that its list of the house's and the world's keys does not name: a new key must be put on one side or the other.
import type { GameState, Person, PlayerState } from './types';

/** His own, by flag. */
export const HIS_FLAGS = [
  'vicusCrowns', 'vicusCall', // the boys of his street, when he is a man (puer.ts, R892)
  'vicusAt', // the season in which the other boys last came out against him (vicus.ts, R886)
  'solus', 'solMan', 'solAt', 'solSeen', 'solShone', 'solAsked', 'solPrize', 'solDomi', 'solGave', 'solPar', 'solCausa', 'solHeir', 'solOlim', 'solDay', 'solDayBoy', // what a man who began with nobody had to do about it; the stone is the house's (solus.ts, R875)
  'viaName', // what he was known for on it (via.ts, R872)
  'oriFirst', 'oriCamp', 'oriFather', 'oriLeft', 'oriWarAt', 'oriGoverned', // what his own birth brought him; the town itself is the house's (origo.ts, R870)
  'askLexAt', 'lexSacraAt', 'missionAt', 'wentWith', 'epiSaid', 'epiHeard', 'foretoldAt', 'foretoldWas', 'foretoldYear', 'foretoldTrue', // what he asked of bishops and seers (R860–R863)
  'leadGone', // a bloc that has had another leader for a month (senate.ts, R835)
  'heresMane', // (heresMane.ts, R710)
  'provN', 'provAt', // the men who came out before the line, and when the last of them did (provocatio.ts, R791)
  'pugnaAt', // when he last fought on the field (pugna.ts, R719)
  'classisWon', // how his last sea battle ended, for its window (imperial.ts, R732)
  'feudPeace', // the month in which he ended a feud (houses.ts, R715d)
  'captEdge', 'captTryAt', 'easterWait', 'fortuneAt', 'officiaAsked', // what he had made ready in captivity, the font he put off, a loan asked back (R893)
  'greetAt', 'occasionAt', // whom he greeted and the chance he took this month (occasio.ts, R720)
  'caniAt', 'iraSalon', 'vernaNursed', // the family after fifty, and what his wife has against him (R711)
  'mos_kind', 'mos_hard', 'mos_frank', 'mos_close', 'mosAt', 'ubiAt',
  'magTrial', 'magLost', 'lacessitAt', 'campLost', 'followAt', 'spoilsDedicated', 'styleMonths', 'tiroGoneAt', 'tribLevies', 'stageEdge',
  // the courts and the Forum
  'caesarWarm', 'insAt', 'insOver', 'provNext', 'gubNext', 'malaBread', 'malaHide', 'malaTry', 'malaLoot', 'defensor', 'defensorAt', 'pleadAt', 'pleadN', 'gubSat', 'magnaNext', 'magnaAftAt', 'scenesN', 'scenesYear', 'lateAt', 'captLife', 'captDoorAt', 'raiseAt', 'raiseBack', 'vowFrom', 'vowAsked', 'vowRich', 'vowAt', 'vowTry', 'vowLast', 'vowKept', 'vowLet', 'vowDone', 'vowSteps',
  'nearAt', 'medium', 'resAt', 'natureSaid', 'natureGrief', 'pythiaAt', 'pythiaYear', 'juryBribes', 'delatorNamed', 'casesWon', 'acqCases', 'vis', 'deposedTribune', 'backlashHeat', 'quaestioBribes', 'falseOmens', 'skiesAt',
  // the polls: his defeats aside (repulsa_, below), what he won for one year's vote and what barred him from it
  'dreamVotes', 'dreamVotesYear', 'favourVotes', 'favourVotesYear', 'friendVotes', 'friendVotesYear', 'beneficiumVotes', 'beneficiumVotesYear',
  'morbusVotes', 'morbusVotesYear', 'promiseVotes', 'promiseVotesYear', 'promiseAskYear', 'handVotes', 'handVotesYear', 'dayVotes', 'dayVotesYear', 'primaWas', 'primaSteps', 'escortVotes', 'escortVotesYear',
  'wallVotes', 'wallVotesYear', 'sodalVotes', 'sodalVotesYear', 'stoodAsideYear', 'gamesYear', 'gamesScale',
  // the office the Senate has laid on him, and what one of the Three has promised (praetura.ts, tresviri.ts)
  'praetYear', 'praetHid', 'praetGames', 'tresYear',
  // his seats, commands and honours
  'boardHeld', 'boardTried', 'warAskedYear', 'triumphWaitUntil', 'triumphDelayed', 'materFar', 'triumphVoted', 'triumphLate', 'wonWarAsCommander', 'statueTerm', 'magnusRefused', 'invHonN',
  'wasHostis', 'boniUntil', 'boniTried', 'recallTried', 'pactOffered', 'pactStrain', 'amicus', 'staffExtortionAsked', 'staffExtortionYear', 'mustVoteAgainst', 'debtVotes',
  'skimAt', 'skimYear', 'skimN', 'skimSeen', 'purgeAt',
  // his years under the standards
  'veteran', 'sawBattle', 'promoDeclined', 'lastPromo', 'soldierWarYear', 'soldierIdle', 'cannSuppAsked', 'cannaeArmy', 'cannAway', 'cannaeCaptive', 'cannHome',
  // what he swore in Gaul in 260, and whom he wrote to in the summer of 337 (galliaeScenes.ts, annus337.ts)
  'gal_out', 'gal_home', 'an_wrote',
  // his first year with the legion, and the battles that come back to him (novicius.ts, dies.ts); his exile's neighbours
  // and letters (parvusOrbis.ts, exsulEpistulae.ts, R555)
  'noviciusAt', 'diesAt', 'orbisFrom', 'orbisLast', 'orbisCamp', 'idesRoad', 'anulusAt', 'epistStudia', 'epistRogatio', 'tutorTook', 'tutorFuitAt', 'fundusAt',
  // his body
  'morbus', 'morbusFeeYear', 'lostActions',
  // his last long absence from his wife (family.ts birthTick)
  'absFrom', 'absTo', 'absBits', 'absBitsAt',
  // what Caesar said to him, and what the courts cost him
  'humNomen', 'humGratia', 'courtsWarn', 'kinDeathN',
  // a freedman's days owed, his patron's calls and grudge, his ward and his seat at Ostia (libertus.ts); his tomb and his kin are the house's
  'libCalls', 'libHeirs', 'libDays', 'libGrudge', 'libPromise', 'libSchool', 'libSocius', 'libWaited', 'libWork', 'libKinAt', 'libKinN', 'libKinPct', 'libMagister', 'libSevir', 'lib_pretium', 'libUxorN', 'libUxorDay', 'lib_vocat',
  // the plot he had joined (coniuratio.ts)
  'coniStep', 'coniAt', 'coniEdge', 'coniCall', 'coniWait', 'coniThanks', 'postLeftAt',
  // the last tribune who forbade a bill of his (backlash.ts)
  'vetoYear', 'vetoEnd',
  // the line of his last month's work at a post (imperial.ts)
  'dutyN',
  // the young man at the bad end of the field, and his father's letter (battlePrice.ts)
  'priceN', 'priceAt', 'priceNext',
  // the one long matter of his first years (lis.ts, R703)
  'lisC', 'lisP', 'lisEndAt', 'lisComit', 'lisFun', 'lisLib', 'lisAdf', 'lisEchoAt', 'lisVotes', 'lisVotesYear',
  'honosVotes', 'honosVotesYear', 'honosEcho', 'honosLot', // (honos.ts, R716)
  // his public stands, quoted (quoted.ts)
  'quotedNext', 'quotedN', 'quotedOff',
];
/** His own, by string flag. */
export const HIS_SFLAGS = ['goTo', 
  'vicusMen', // (puer.ts, R892)
  'vicusWas', // what he won and lost in the streets as a boy (vicus.ts, R886)
  'alNomen', // the name he was born with, if a great house gave him its own (alumnus.ts, R889)
  'solWhy', 'solTook', 'solFoe', 'solHost', 'solPays', // (solus.ts, R875)
  'via', // the road that the head of the house was brought up on (via.ts, R872)
  'oriFather', 'oriBoy', 'oriLeft', // what his father was, what he was like as a boy, and what he was left (origo.ts, R870)
  'vatesMet', 'foretold', 'foretoldBy', 'foretoldWho', // whom he had heard, and what he was told (R861)
  'dinedLast', // who lay beside his guest of honour at the last dinner (engine/convivium.ts, R804)
  'salutAsk', // what the last man at his door came for (engine/salutatio.ts, R800)
  'ways', // how he fights, as his enemies tell it (engine/consuetudo.ts)
  'primigenia', // whether the last Vestal came to him, and was given a house (deorumFinis.ts, R715)
  'exqAnswer', 'heresRest', 'heresThought', 'heresWay', 'heresHome', 'heresWidow', // what he answered at the grave and on his first morning, and what was left him to finish (heresMane.ts, R710)
  'caniWho', 'caniDid', 'iraAfter', 'iraSaid', 'iraWife', 'vernaNurse', // (R711)
  'honos', // his first year, begun in office (honosState.ts, R716)
  'lis', 'lisBride', // (lis.ts, R703)
  'exLeft', // what he took into exile, who came to his last dinner and who did not (exReditus.ts)
  'primaOf', 'primaDid', 'primaWho', 'primaWith', // his first polling day (primaComitia.ts)
  'fledWho', 'campCaesar', 'mosTold', 'ubiKey',
  'stageAir', 'insKind', 'insFoe', 'insDid', 'gubAt', 'gubDid', 'gubSeen', 'casesMine', 'ashSoldier', 'provStory', 'provDid', 'provAt', 'provWas', 'magna', 'magnaDid', 'magnaProv', 'magnaAt', 'magnaAft', 'lateSeen', 'materNupta', 'rcSpoken', 'lateDid', 'captDid', 'raiseSeen', 'vow', 'wants', 'graveWord', 'praetOffice', 'praetFree', 'tresFrom', 'tresOffice', 'tresGave', 'artes', 'curiaClash', 'risingHeld', 'tl_rose_postumus', 'matchNo', 'libMind', 'decianPaper',
  'lastWonWar', 'pythia', 'pythiaRead', 'pythiaSnap', 'pythiaLast', 'councilLast',
  'priceMan', 'priceHow', 'quotedDone', 'friendVotesWhy', 'ranAgainst', 'leaderOf', 'finesTold', 'brideLost', 'pact', 'amicusOf', 'boundMotion', 'boundTo', 'boundVote', 'tribuneWith', 'tribuneProv',
  'novicius', 'noviciusLegion', 'dies', 'diesAsked', 'orbisDid', 'orbisAt', 'orbisPuer', 'tutorFuit', 'tutorNomen', 'tutorHow', 'tutorDid', 'orbisCaesar', 'epistLecta', 'epistNova', 'libOwner',
  'matres', // who his mother is, and what she remembers (matresState.ts, R702)
  'prim', 'primHold', 'aevi', 'aeviCaesar', // what his own life opened with, and what it kept for later (primordia.ts, R575)
  'soldierPatronFamily', 'funeralOf', 'proscribed', 'morbusCare', 'quaestorPost', 'prodigyPatron', 'lastWarProv', 'filiusAt', 'tiroMen', 'tiroThree', 'horaSua', 'talkLast', 'greeted', 'stoodBy', 'coniOf', 'coniMan', 'coniMade', 'amicusDead', 'postLeft',
];
/** Keys made of a prefix and an office, or (R537e) a list of texts he has read (told.ts); what he did in the great
 *  days (hgx_: engine/hingeDays.ts, R538b); and what age did to him (aet: oldAge.ts, R538d);
 *  the deaths still to be told him, and the men he followed (exi_: exitus.ts, R542). */
export const HIS_PREFIXES = ['cas', 'exd_', 'mkt_', 'pur_', 'pro_', 'gra_', 'tab_', 'solIn_', 'solLine_', 'ira_', 'noOrders_', 'echo_', 'repulsa_', 'repulsaYear_', 'told_', 'hgx_', 'aet', 'exi_', 'ver_', 'campN_', 'sat_', 'hab_', 'thr_', 'puer_', 'vox_', 'ripaN_', 'cst_', 'pue_', 'mos_', 'loved_', 'vates_', 'epi_', 'creed_', 'neg_', 'art_', 'par_', 'plb_', 'captD_', 'captN_'];
/** String keys of a prefix and a person: what he promised or refused a man in talk (sermo.ts). */
export const HIS_SPREFIXES = ['pro_', 'gra_', 'tab_', 'talk_', 'magnus_', 'res_', 'aet', 'exi_', 'thr_', 'puer_', 'vox_', 'pue_', 'vita_'];

/** Every field of PlayerState, and whose it is: 'his' is cleared for the heir, 'house' passes to him (whole or in part), and
 *  'system' is settled by the code named. The compiler refuses a new field until it is given a side. */
export const PLAYER_FIELDS: Record<keyof PlayerState, 'his' | 'house' | 'system'> = {
  repetundaeRisk: 'his', bribeRisk: 'his', prosecutions: 'his', board: 'his', ambition: 'his', certamen: 'his', certPast: 'his', amor: 'system', amorOut: 'system', amorPast: 'system', mos: 'his', focus: 'his', reserve: 'his', quietUntil: 'his', lastStudy: 'his', lastElection: 'his',
  candidacy: 'his', command: 'his', staffPost: 'his', aide: 'his', officium: 'his', post: 'his', postsHeld: 'his', trial: 'his', soldier: 'his', calling: 'his', side: 'his', sideDone: 'his', decorations: 'his', deeds: 'his', palus: 'his', friends: 'his', heirId: 'his', arcs: 'his', echoes: 'his', mates: 'his',
  works: 'house', company: 'house', opus: 'house', money: 'house', influence: 'house', popularity: 'house', clients: 'house', standing: 'house', stress: 'house', properties: 'house', houseHistory: 'house', generation: 'house', gloryTotal: 'house',
  achievements: 'house', ambitionsDone: 'house', favours: 'house', triumphs: 'house', decisionsOpen: 'house', decisionsSeen: 'house', household: 'house', ventures: 'house', loans: 'house', debts: 'house',
  style: 'house', journeys: 'house', acquaintances: 'house', actionsLeft: 'house', inRome: 'house',
  // decisions: keyed by the man who took them (decisions.ts lifeKey); bonds: bonds.ts inheritBonds; diplomas, schooling:
  // education.ts inheritSchooling; tongues: linguae.ts newTongues; kinRun: kept while the kinsman is still standing
  decisions: 'system', bonds: 'system', diplomas: 'system', schooling: 'system', tongues: 'system', kinRun: 'system',
};

/** Clear the dead man's own record (engine/family.ts playerDies, once the heir has his place). */
export function dropPersonal(s: GameState, deadId: string, heir: Person): void {
  for (const k of HIS_FLAGS) delete s.flags[k];
  for (const k of HIS_SFLAGS) delete s.sflags[k];
  for (const k of Object.keys(s.flags)) if (HIS_PREFIXES.some((p) => k.startsWith(p))) delete s.flags[k];
  for (const k of Object.keys(s.sflags)) if (HIS_SPREFIXES.some((p) => k.startsWith(p))) delete s.sflags[k];
  // a triumph another general has asked for still goes to the House
  if (s.sflags.triumphPetitionId === deadId) { delete s.flags.triumphPetition; delete s.sflags.triumphPetitionId; }
  if (s.sflags.dictator === deadId) { delete s.sflags.dictator; delete s.flags.dictatorUntil; }
  if (!heir.exiled) delete s.flags.withdrawn; // he withdrew from Rome, not his heir
  const p = s.player;
  p.repetundaeRisk = 0;
  p.bribeRisk = 0;
  p.lastStudy = {};
  delete p.prosecutions; delete p.board; delete p.ambition; delete p.certamen; delete p.certPast; delete p.focus; delete p.quietUntil; delete p.lastElection; delete p.arcs; delete p.side; delete p.sideDone; delete p.echoes; delete p.mates;
  // the kinsman he backed is still standing, unless he is the new head of the house
  if (p.kinRun?.pid === heir.id) delete p.kinRun;
}
