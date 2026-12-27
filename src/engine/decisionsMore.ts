// Decisions gated by who you are: your career path, rank, family and faith (see Gate in engine/decisions.ts).
import { inExileCamp } from './exsiliumState';
import { ritesBanned } from './riteLaw';
import { pythiaSpeaks } from './pythia';
import type { GameState, Person } from './types';
import { DECISIONS, type DecisionDef, type Req } from './decisions';
import { clamp, rand } from './rng';
import { addOpinion, addRelation, age, gentes, log, minus, player, playerFamilyMembers, shortName, stat, wearsPurple } from './util';
import { absMonth } from './courts';
import { unitWord } from './soldier';
import { broadStriped } from './station';
import { adopt, adoptionCandidates } from './family';
import { rel } from './religionState';
import { christianStatus } from './faithState';
import { pietas, pax } from './religion';
import { favour, merit } from './faith';
import { churchRank } from './christianEmpire';
import { provState } from './provstate';
import { PROVINCES } from '../data/world';
import * as fx from './effects';

/** What a year at your side teaches a son: up to 10, and never less than he had. */
/** The best speaker in Rome who would have him: no enemy, and not his own kin. */
const advocateNow = (s: GameState): Person | undefined => Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId && p.id !== s.princepsId && p.opinion > -20 && age(s, p) >= 28).sort((a, b) => stat(b, 'oratory') - stat(a, 'oratory') || b.dignitas - a.dignitas || a.id.localeCompare(b.id))[0];

const learnt = (p: Person, k: 'oratory' | 'martial', name: string, none: string): string => { if (p.stats[k] >= 10) return none; p.stats[k]++; return `${name} +1`; };
/** His opinion of you, by what it could still rise. */
const warmer = (p: Person, d: number): string => { const o = p.opinion; addOpinion(p, d); return p.opinion > o ? `his opinion of you +${p.opinion - o}` : 'he could not think better of you than he does'; };

const req = (label: string, ok: boolean): Req => ({ label, ok });
const fmt = (n: number) => n.toLocaleString();
const childrenOf = (s: GameState, g: 'm' | 'f', min: number, max: number): Person[] => player(s).childrenIds.map((id) => s.people[id]).filter((p) => p?.alive && p.gender === g && age(s, p) >= min && age(s, p) <= max);
const wife = (s: GameState) => { const id = player(s).spouseId; return id ? s.people[id] : undefined; };

const MORE: DecisionDef[] = [
  // ————————————————— Soldiers in the ranks —————————————————
  {
    id: 'burial_club', name: 'Join the Burial Club of Your Legion', nameNow: (s) => `Join the Burial Club of Your ${unitWord(s.player.soldier) === 'cohort' ? 'Cohort' : 'Legion'}`, group: 'personal', once: 'life',
    gate: { paths: ['soldier'] },
    descNow: (s) => `A few coins a month to the ${unitWord(s.player.soldier)}'s burial society, and if you fall your comrades will see you buried properly, with a stone and your name on it.`,
    desc: 'A few coins a month to the legion\'s burial society, and if you fall your comrades will see you buried properly, with a stone and your name on it.',
    cost: () => ({ money: 100 }),
    run: (s) => { const sol = s.player.soldier!; sol.bond = Math.min(100, sol.bond + 5); return fx.join('Your name goes on the club\'s roll. Whatever happens, you will not lie in a ditch', fx.money(s, -100), fx.stress(s, -5), 'Bond with your tentmates +5'); },
  },
  {
    id: 'signa_savings', name: 'Deposit Your Savings with the Standards', group: 'regular', cooldown: 12,
    gate: { paths: ['soldier'] },
    descNow: (s) => `The ${unitWord(s.player.soldier)} keeps its men's savings in the shrine of the standards, safe from thieves and dice. You get them back, with your share of the donatives, when you leave the army.`,
    desc: 'The legion keeps its men\'s savings in the shrine of the standards, safe from thieves and dice. You get them back, with your share of the donatives, when you leave the army.',
    reqs: (s) => [req('At least 200 denarii to deposit', s.player.money >= 200)],
    run: (s) => { const d = Math.round(s.player.money / 2); s.player.money -= d; s.flags.signaSavings = (s.flags.signaSavings ?? 0) + d; return `You deposit ${fmt(d)} denarii with the standard-bearer (now ${fmt(s.flags.signaSavings)}). Paid back with a fifth more on your discharge.`; },
  },
  {
    id: 'crack_legion', name: 'Ask for a Transfer to a Veteran Legion', group: 'personal', once: 'life',
    gate: { paths: ['soldier'] },
    shown: (s) => unitWord(s.player.soldier) === 'legion',
    desc: 'The crack legions fight the hardest battles and win the most renown. They take only men their officers vouch for.',
    reqs: (s) => [
      req(`Promoted at least once (${s.player.soldier?.rank ?? 0}/1)`, (s.player.soldier?.rank ?? 0) >= 1),
      req(`Your officers' regard ${s.player.soldier?.regard ?? 0}/50`, (s.player.soldier?.regard ?? 0) >= 50),
      req('Not already in a veteran legion', !s.player.soldier?.crack),
    ],
    odds: (s) => clamp(0.3 + (s.player.soldier?.regard ?? 0) / 150, 0.1, 0.9),
    run: (s) => {
      const sol = s.player.soldier!;
      if (rand(s) < clamp(0.3 + sol.regard / 150, 0.1, 0.9)) { sol.crack = true; return fx.join('Your transfer comes through. You march with the veterans now: harder fights, more renown', fx.stress(s, 5)); }
      sol.regard = Math.max(0, sol.regard - 5);
      return 'The tribune laughs at your petition. Regard −5.';
    },
  },
  {
    id: 'canabae_wife', name: 'Take a Woman in the Camp Town', group: 'personal', once: 'life',
    gate: { paths: ['soldier'], family: ['unmarried'], to: 196 },
    desc: 'A soldier may not marry while he serves. Half the legion has a woman and children in the camp town anyway, and the officers look the other way.',
    cost: () => ({ money: 300 }),
    run: (s) => fx.join('A house of mud brick in the canabae, and someone waiting in it', fx.money(s, -300), fx.stress(s, -15)),
  },
  {
    id: 'sell_leave', name: 'Sell Leave to Your Men', group: 'regular', cooldown: 6,
    gate: { paths: ['soldier'] },
    desc: 'Every centurion does it: a few denarii and a man is excused fatigues, or gets a week in town. Your men will hate you a little for it.',
    reqs: (s) => [req('You are a centurion', (s.player.soldier?.rank ?? 0) >= 3)],
    run: (s) => { const sol = s.player.soldier!; const take = 150 + sol.rank * 60; sol.bond = Math.max(0, sol.bond - 6); return fx.join(`Your men pay, and grumble`, fx.money(s, take), 'Bond −6'); },
  },

  // ————————————————— Knights —————————————————
  {
    id: 'publicani', name: 'Buy Shares in a Tax-Farming Company', group: 'personal', cooldown: 24,
    gate: { paths: ['equestrian'], eras: ['republic', 'crisis'] },
    desc: 'The companies of publicani bid for the right to collect a province\'s taxes. Senators are barred by law; knights grow rich, when the harvest is good and the governor is kind. Paid out in a year.',
    reqs: (s) => [req('No shares already at stake', !s.flags.publicaniStake)],
    odds: () => 0.65,
    arg: {
      kind: 'amount', label: 'How much?', options: (s) => [5000, 20000, 50000].map((v) => ({ value: String(v), label: `${fmt(v)} denarii`, detail: `65%: +60% in a year (${fmt(Math.round(v * 1.6))}); 35%: you lose half.`, disabled: s.player.money < v ? 'Not enough money.' : undefined })),
    },
    run: (s, arg) => { const v = Number(arg ?? 5000); s.player.money -= v; s.flags.publicaniStake = v; s.flags.publicaniAt = absMonth(s); return `You put ${fmt(v)} denarii into the company bidding for the taxes of Asia. Accounts in a year.`; },
  },
  {
    id: 'transvectio', name: 'Ride in the Parade of the Knights', group: 'regular', cooldown: 11,
    gate: { atRome: true, paths: ['equestrian'] },
    shown: (s) => s.month === 6,
    desc: 'The Ides of Quintilis: the knights ride from the temple of Mars to the Capitol in olive crowns and purple-striped cloaks, on horses the state once paid for.',
    cost: () => ({ money: 1000 }),
    run: (s) => fx.join('Five thousand horsemen, and you among them', fx.money(s, -1000), fx.dignitas(s, 3), fx.popularity(s, 2)),
  },
  {
    id: 'latus_clavus', name: 'Ask the Princeps for the Broad Stripe', group: 'personal', once: 'life',
    gate: { paths: ['equestrian'], eras: ['principate'] },
    shown: (s) => !!s.princepsId && s.princepsId !== s.playerId && !broadStriped(s),
    desc: 'A knight\'s son may wear the senator\'s broad purple stripe only by the Princeps\' grant. With it, the road to the quaestorship and the Senate is open to your house (+3 in the quaestorian elections, for your heirs too).',
    reqs: (s) => [req(`The senatorial census: 250,000 denarii (${fmt(Math.round(s.player.money))})`, s.player.money >= 250_000), req(`Dignitas ${player(s).dignitas}/40`, player(s).dignitas >= 40)],
    odds: (s) => clamp(0.35 + (s.people[s.princepsId!]?.opinion ?? 0) / 100, 0.1, 0.95),
    run: (s) => {
      const pr = s.people[s.princepsId!];
      if (rand(s) < clamp(0.35 + pr.opinion / 100, 0.1, 0.95)) { s.flags.latusClavus = 1; return fx.join(`${shortName(pr)} grants it. You wear the broad stripe: your house is senatorial in the Princeps' eyes (+3 when you stand for the quaestorship)`, fx.dignitas(s, 20), fx.standing(s, 'optimates', 3)); }
      return fx.join(`${shortName(pr)} says nothing, which means no`, fx.dignitas(s, -3));
    },
  },

  // ————————————————— Governors and commanders —————————————————
  {
    id: 'aurum_coronarium', name: 'Accept Golden Crowns from the Cities', group: 'regular', cooldown: 12,
    gate: { paths: ['governor'] },
    desc: 'The cities of your province "freely" vote you golden crowns in thanks for your government. Everyone knows what it is. So will the extortion court.',
    run: (s) => {
      const v = 12_000 + (s.player.command?.legions ?? 1) * 2000;
      s.player.repetundaeRisk += 12;
      const cmd = s.player.command!;
      const ps = provState(s, cmd.province);
      ps.prosperity = clamp((ps.prosperity ?? 50) - 3, 0, 100);
      return fx.join('Delegations arrive with crowns of gold on cushions', fx.money(s, v), 'Extortion risk +12', 'Province prosperity −3');
    },
  },
  {
    id: 'grant_citizenship', name: 'Recommend a Provincial for the Citizenship', group: 'regular', cooldown: 12,
    gate: { paths: ['governor'] },
    desc: 'A leading man of the province wants the Roman citizenship. Your letter to Rome can get it for him; he will take your family name, and be your client for ever.',
    cost: () => ({ influence: 5 }),
    run: (s) => { const cmd = s.player.command!; s.player.clients += 10; provState(s, cmd.province).patron = true; return fx.join(`A new citizen in ${PROVINCES[cmd.province]?.name ?? 'your province'} calls himself ${player(s).nomen}`, '+10 clients', 'Influence −5', `Your house is patron of ${PROVINCES[cmd.province]?.name ?? 'the province'}`); },
  },
  {
    id: 'victory_trophy', name: 'Raise a Trophy on the Field', group: 'personal',
    gate: { paths: ['governor'] },
    desc: 'Hang the arms of the beaten enemy on an oak where the battle was won, and later raise a stone trophy in their place, with your name on it.',
    cost: () => ({ money: 4000 }),
    reqs: (s) => [
      req('A war won in this province', !!s.player.command && s.sflags.lastWonWar === s.player.command.province),
      req('No trophy yet in this province', !!s.player.command && !s.flags[`trophy_${s.player.command.province}`]),
    ],
    run: (s) => { s.flags[`trophy_${s.player.command!.province}`] = 1; return fx.join('Your trophy stands over the field', fx.money(s, -4000), fx.dignitas(s, 10), pietas(s, 2)); },
  },
  {
    id: 'son_on_staff', name: 'Take Your Son on Campaign', group: 'regular', cooldown: 12,
    gate: { paths: ['governor'], family: ['hasSon'] },
    shown: (s) => childrenOf(s, 'm', 16, 25).length > 0,
    desc: 'A young noble learns war in his father\'s tent: carrying dispatches, riding with the cavalry, seeing his first battle.',
    arg: { kind: 'person', label: 'Which son?', options: (s) => childrenOf(s, 'm', 16, 25).map((p) => ({ value: p.id, label: shortName(p), detail: `Aged ${age(s, p)}, martial ${stat(p, 'martial')}.` })) },
    run: (s, arg) => { const p = s.people[arg!]; p.dignitas += 5; return fx.join(`${shortName(p)} rides at your side`, learnt(p, 'martial', 'His martial skill', 'The camp has nothing left to teach him (his martial skill unchanged)'), 'his dignitas +5', warmer(p, 8)); },
  },

  // ————————————————— Magistrates and senators —————————————————
  {
    id: 'leaving_oath', name: 'Swear You Kept the Laws', group: 'regular', cooldown: 11,
    gate: { paths: ['magistrate'] },
    shown: (s) => s.month === 11,
    desc: 'On leaving office a magistrate swears before the assembly that he has done nothing against the laws. An honest man swears it gladly. Others, quickly.',
    run: (s) => {
      const dirty = s.player.repetundaeRisk + s.player.bribeRisk > 40;
      return dirty ? fx.join('You swear it in a firm voice. Some in the crowd laugh', fx.dignitas(s, 1), fx.stress(s, 6)) : fx.join('You swear it, and every word is true', fx.dignitas(s, 4), fx.standing(s, 'optimates', 2));
    },
  },
  {
    id: 'sponsor_new_man', name: 'Sponsor a New Man', group: 'personal', cooldown: 24,
    gate: { atRome: true, paths: ['senator'], minRank: 4 },
    desc: 'Take up a promising senator with no consuls among his ancestors, as the Scipios took up Laelius and the Metelli took up Marius (to their cost). He will owe you his career.',
    cost: () => ({ influence: 8 }),
    arg: {
      kind: 'person', label: 'Which man?', options: (s) => Object.values(s.people)
        .filter((p) => p.alive && p.senator && p.gender === 'm' && !p.exiled && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && s.families[p.familyId].prestige < 25 && age(s, p) < 50)
        .sort((a, b) => b.dignitas - a.dignitas).slice(0, 8)
        .map((p) => ({ value: p.id, label: shortName(p), detail: `Aged ${age(s, p)}, dignitas ${p.dignitas}. His opinion of you: ${minus(p.opinion)}.` })),
    },
    run: (s, arg) => { const p = s.people[arg!]; addOpinion(p, 30); addRelation(s, p.familyId, 20); p.ambition = Math.max(p.ambition, 0.8); p.dignitas += 15; s.player.clients += 5; return fx.join(`${shortName(p)} is your man now. His opinion +30, his house +20; he will stand for higher office`, '+5 clients'); },
  },
  {
    id: 'otium', name: 'Withdraw from Public Life', group: 'personal',
    gate: { paths: ['senator'], minAge: 55 },
    shown: (s) => !s.flags.otium,
    desc: 'Retire to your villa and your books, as Cincinnatus went back to his plough. You keep your seat but stand for nothing; your stress melts away.',
    run: (s) => { s.flags.otium = 1; s.player.candidacy = undefined; return fx.join('You retire to the country: no more elections while in retirement, stress −2 a month', fx.stress(s, -10)); },
  },
  {
    id: 'return_negotium', name: 'Return to Public Life', group: 'personal',
    shown: (s) => !!s.flags.otium,
    desc: 'Rome needs you, or you need Rome. Come back to the Forum.',
    run: (s) => { delete s.flags.otium; return fx.join('You come back to the Forum. Your friends pretend to be surprised', fx.influence(s, 2)); },
  },
  {
    id: 'apprentice_advocate', name: 'Attach Yourself to a Great Advocate', group: 'personal', once: 'life',
    gate: { atRome: true, maxRank: 1, notPaths: ['soldier'], minAge: 16, maxAge: 25 },
    desc: 'Follow a famous orator through the Forum for a year, as young men of good family always have: carry his books, sit at his trials, learn how it is done.',
    descNow: (s) => { const p = advocateNow(s); return p ? `Carry the books of ${shortName(p)}, the best speaker in Rome, for a year: sit at his trials, and learn how it is done.` : 'Follow a famous orator through the Forum for a year, and learn how it is done.'; },
    run: (s) => {
      const p = advocateNow(s), up = [fx.improve(s, 'oratory'), fx.influence(s, 3)];
      if (!p) return fx.join('A year at the elbow of the best speaker in Rome', ...up);
      const was = p.opinion; addOpinion(p, 8, 'You carried his books to court for a year');
      return fx.join(`${shortName(p)} gives you his boxes to carry, and does not look round to see if you are there. By the winter he does`, ...up, p.opinion > was ? `his opinion +${p.opinion - was}` : '');
    },
  },

  // ————————————————— Priests and the old gods —————————————————
  {
    id: 'restore_rite', name: 'Revive a Forgotten Rite', group: 'personal', cooldown: 36,
    gate: { paths: ['priest'] },
    desc: 'Dig in the colleges\' books for a rite the ancestors kept and Rome forgot, and perform it again, exactly, to the letter.',
    reqs: (s) => [req(`Learning ${stat(player(s), 'learning')}/4`, stat(player(s), 'learning') >= 4)],
    run: (s) => fx.join('The old words are spoken again on the Capitol', pax(s, 4), pietas(s, 4), fx.dignitas(s, 3)),
  },
  {
    id: 'rex_sacrorum', name: 'Become King of the Sacred Rites', group: 'major', once: 'life',
    gate: { atRome: true, family: ['patrician'], faith: 'pagan', minAge: 45, to: 390 },
    desc: 'The rex sacrorum performs the sacrifices the kings once made. Only a patrician may hold it, for life, and he may hold no other office: the end of your career, and the highest honour among the priests.',
    reqs: (s) => [req('Holding no office now', !player(s).currentOffice), req('Not governing a province', !s.player.command)],
    run: (s) => { s.flags.rexSacrorum = 1; s.player.candidacy = undefined; s.families[s.playerFamilyId].prestige += 6; return fx.join('You are inaugurated King of the Sacred Rites. You will hold no other office', pietas(s, 25), fx.dignitas(s, 15), 'House prestige +6', pax(s, 3)); },
  },
  {
    id: 'delphi', name: 'Consult the Oracle at Delphi', group: 'personal', cooldown: 120,
    // open until the temples are shut by Theodosius' law of February 391 (engine/riteLaw.ts)
    gate: { faith: 'pagan', to: 391, notPaths: ['soldier'] }, shown: (s) => !ritesBanned(s),
    desc: 'Sail to Greece and put your question to Apollo\'s priestess. Her answers are famous for meaning two things at once.',
    cost: () => ({ money: 3000 }),
    run: (s) => {
      const good = rand(s) < 0.6;
      rel(s).omen = { year: s.year, good };
      const line = pythiaSpeaks(s); // the answer is a scene, and comes true one way or the other (engine/pythia.ts)
      return fx.join(`The Pythia has spoken: "${line}" The birds on the way home were ${good ? 'on the right hand' : 'on the left hand, all of them'}`, fx.money(s, -3000), pietas(s, 5), good ? fx.stress(s, -5) : fx.stress(s, 8), `The year's omen: ${good ? 'favourable' : 'unfavourable'}`);
    },
  },
  {
    id: 'eleusis', name: 'Be Initiated at Eleusis', group: 'personal', once: 'life',
    gate: { faith: 'pagan', to: 391, minAge: 18, notPaths: ['soldier'] }, shown: (s) => !ritesBanned(s),
    desc: 'The Mysteries of Demeter, near Athens: what happens in the Hall of Initiation may never be told. Isocrates wrote that those who share in them have sweeter hopes for the end of life and for all eternity.',
    cost: () => ({ money: 2000 }),
    run: (s) => fx.join('You walk the Sacred Way from Athens by torchlight, and see what cannot be told', fx.money(s, -2000), pietas(s, 6), fx.stress(s, -10), fx.dignitas(s, 3)),
  },

  // ————————————————— Christians and the Church —————————————————
  {
    id: 'give_to_poor', name: 'Give Your Wealth to the Poor', group: 'personal', once: 'life',
    gate: { faith: 'christian' },
    desc: '"Go, sell what you have, and give to the poor, and you will have treasure in heaven." Half your fortune to the Church\'s widows, orphans and beggars.',
    reqs: (s) => [req(`A fortune worth giving: 20,000 denarii (${fmt(Math.round(s.player.money))})`, s.player.money >= 20_000)],
    run: (s) => { const v = Math.round(s.player.money / 2); return fx.join('The deacons carry your silver out of the house in baskets', fx.money(s, -v), favour(s, 25), merit(s, 30), fx.popularity(s, 5), fx.stress(s, -10)); },
  },
  {
    id: 'church_manumission', name: 'Free Your Slaves in Church', group: 'personal', once: 'life',
    gate: { faith: 'christian', family: ['household'], from: 316 },
    shown: (s) => (s.player.household ?? []).some((x) => !x.freed),
    desc: 'Since Constantine\'s law, a master may free his slaves before the bishop and the congregation, and they are Romans the moment he says so.',
    run: (s) => { const hh = (s.player.household ?? []).filter((x) => !x.freed); for (const x of hh) { x.freed = true; x.loyalty = Math.min(100, x.loyalty + 30); } s.player.clients += hh.length * 3; return fx.join(`Before the altar you free ${hh.length} of your household`, `+${hh.length * 3} clients`, favour(s, 10), merit(s, 10)); },
  },
  {
    id: 'house_church', name: 'Open Your House as a Church', group: 'personal', once: 'life',
    gate: { faith: 'christian' },
    shown: (s) => christianStatus(s) <= 2,
    desc: 'Give the faithful a hall of your house for the Mass, as rich Christians did before there were basilicas. In a persecution, it is the first place the soldiers will search.',
    run: (s) => {
      const danger = christianStatus(s) === 0;
      return fx.join('Every Sunday before dawn the faithful come to your door', favour(s, 15), merit(s, 15), danger ? fx.stress(s, 10) : '', danger ? 'Under persecution, a dangerous kindness' : '');
    },
  },
  {
    id: 'hide_bishop', name: 'Hide a Hunted Bishop', group: 'personal', cooldown: 24,
    gate: { notPaths: ['princeps'] },
    shown: (s) => christianStatus(s) === 0 && rel(s).christians >= 1 && s.year >= 50,
    desc: 'The bishop of the city is hunted by the governor\'s men. Hide him in your house until it blows over. If he is found there, so are you.',
    odds: () => 0.75,
    run: (s) => {
      if (rand(s) < 0.75) return fx.join('He lives in your storeroom for three months, and is never found', favour(s, 30), merit(s, 15), fx.stress(s, 8));
      const fine = Math.round(Math.max(0, s.player.money) * 0.2);
      return fx.join('The soldiers find him behind your wine jars. He is taken away; you are fined', fx.money(s, -fine), fx.dignitas(s, -20), favour(s, 20), fx.stress(s, 15));
    },
  },
  {
    id: 'hold_synod', name: 'Call a Synod of Bishops', group: 'personal', cooldown: 36,
    gate: { paths: ['clergy'] },
    desc: 'Summon the bishops of your province to settle the date of Easter, the treatment of the lapsed, and who may be ordained.',
    reqs: (s) => [req('You are a bishop', churchRank(s) >= 4)],
    run: (s) => fx.join('Thirty bishops sign the canons you drafted', merit(s, 20), fx.dignitas(s, 10), fx.influence(s, 3)),
  },

  // ————————————————— Family —————————————————
  {
    id: 'tirocinium_fori', name: 'Take Your Son to the Forum', group: 'regular', cooldown: 12,
    gate: { atRome: true, family: ['hasSon'], notPaths: ['soldier'] },
    shown: (s) => childrenOf(s, 'm', 15, 19).length > 0,
    desc: 'The tirocinium fori: a year in the Forum at his father\'s side, hearing the great speakers, meeting your friends, learning who matters.',
    arg: { kind: 'person', label: 'Which son?', options: (s) => childrenOf(s, 'm', 15, 19).map((p) => ({ value: p.id, label: shortName(p), detail: `Aged ${age(s, p)}, oratory ${stat(p, 'oratory')}.` })) },
    run: (s, arg) => { const p = s.people[arg!]; return fx.join(`${shortName(p)} walks the Forum at your side`, learnt(p, 'oratory', 'His oratory', 'There is nothing in the Forum left to teach him (his oratory unchanged)'), warmer(p, 10)); },
  },
  {
    id: 'adopt_heir', name: 'Adopt a Son and Heir', group: 'personal', cooldown: 60,
    gate: { family: ['noSon'], minAge: 35 },
    desc: 'A house without a son ends with you. Adopt a young man from a friendly house, as the great houses do when a line fails: he takes your name and inherits everything.',
    reqs: (s) => [req(`A young man from a friendly house (${adoptionCandidates(s).length} available)`, adoptionCandidates(s).length > 0)],
    arg: { kind: 'person', label: 'Whom?', options: (s) => adoptionCandidates(s).map((p) => ({ value: p.id, label: shortName(p), detail: `Aged ${age(s, p)}, of the ${gentes(p.nomen)}.` })) },
    run: (s, arg) => adopt(s, arg!),
  },
  {
    id: 'adopt_bought', name: 'Buy an Adoption', group: 'personal', cooldown: 60,
    gate: { family: ['noSon'], minAge: 50 },
    shown: (s) => adoptionCandidates(s).length === 0,
    desc: 'No friendly house will give you a son. But a poor branch of any house not your enemy will part with a younger son for silver, and he will take your name and your masks. The Forum will call it a purchase, and it will be right.',
    cost: () => ({ money: 40_000 }),
    reqs: (s) => [req(`A young man of a house not hostile to yours (${adoptionCandidates(s, -30).length} available)`, adoptionCandidates(s, -30).length > 0)],
    arg: { kind: 'person', label: 'Whom?', options: (s) => adoptionCandidates(s, -30).map((p) => ({ value: p.id, label: shortName(p), detail: `Aged ${age(s, p)}, of the ${gentes(p.nomen)}.` })) },
    run: (s, arg) => { const p = s.people[arg!]; const fam = p.familyId; const out = adopt(s, arg!); addRelation(s, fam, 10); return fx.join(out, 'His father\'s house is paid and content (+10). The Forum calls it a purchase', fx.dignitas(s, -3)); },
  },
  {
    id: 'juno_lucina', name: 'Pray to Juno Lucina for a Child', group: 'regular', cooldown: 24,
    gate: { family: ['married', 'childless'], faith: 'pagan', to: 391 },
    shown: (s) => { const w = wife(s); return !ritesBanned(s) && !!w && age(s, w) <= 42; },
    desc: 'On the Matronalia the wives of Rome bring flowers to Juno who brings children into the light. A vow, a sacrifice, and hope.',
    cost: () => ({ money: 500 }),
    run: (s) => { s.flags.fertilityUntil = absMonth(s) + 24; return fx.join('You and your wife make the vow together. A child is likelier for two years (×1.6)', fx.money(s, -500), pietas(s, 2)); },
  },
  {
    id: 'saints_for_child', name: 'Pray to the Saints for a Child', group: 'regular', cooldown: 24,
    gate: { family: ['married', 'childless'], faith: 'christian' },
    shown: (s) => { const w = wife(s); return !!w && age(s, w) <= 42; },
    desc: 'Hannah prayed in the temple and was given Samuel. Keep vigil at a martyr\'s tomb, and give alms.',
    cost: () => ({ money: 500 }),
    run: (s) => { s.flags.fertilityUntil = absMonth(s) + 24; return fx.join('You keep vigil at the martyr\'s tomb. A child is likelier for two years (×1.6)', fx.money(s, -500), merit(s, 2)); },
  },
  {
    id: 'mistress', name: 'Take a Mistress', group: 'regular', cooldown: 24,
    gate: { family: ['married'], minAge: 20 },
    desc: 'A freedwoman with a house on the Aventine, poems, and quiet evenings. Rome expects discretion; your wife\'s family expects more.',
    odds: (s) => (player(s).traits.includes('deceitful') ? 0.85 : 0.65),
    run: (s) => {
      const quiet = rand(s) < (player(s).traits.includes('deceitful') ? 0.85 : 0.65);
      const w = wife(s);
      if (quiet) return fx.join('Discreet, and delightful', s.player.stress > 0 ? fx.stress(s, -12) : 'you had no cares to forget');
      const wf = w ? Object.values(s.families).find((f) => !f.isPlayer && w.nomen.startsWith(f.nomen.slice(0, -2))) : undefined;
      if (wf) addRelation(s, wf.id, -15);
      if (w) addOpinion(w, -20);
      return fx.join('Everyone knows by the end of the month, your wife first', fx.stress(s, -4), fx.popularity(s, -3), wf ? `The ${gentes(wf.nomen)} −15` : '', 'Your wife\'s opinion −20');
    },
  },
  {
    id: 'ask_father', name: 'Ask Your Father for Your Own Household', group: 'personal', once: 'life',
    gate: { family: ['fatherAlive'], minAge: 20 },
    desc: 'You are a grown man living on an allowance. Ask your father to set you up with an estate of your own, as a peculium. He may admire the request, or resent it.',
    odds: (s) => clamp(0.3 + (s.people[s.sflags.heirFather!]?.opinion ?? 0) / 120, 0.1, 0.9),
    run: (s) => {
      const f = s.people[s.sflags.heirFather!];
      if (rand(s) < clamp(0.3 + f.opinion / 120, 0.1, 0.9)) { addOpinion(f, 5); return fx.join(`${shortName(f)} agrees: "About time you learned to run something."`, fx.money(s, 8000)); }
      addOpinion(f, -10);
      return `${shortName(f)} refuses: "When I am dead." His opinion −10.`;
    },
  },
  {
    id: 'forged_pedigree', name: 'Buy an Ancient Pedigree', group: 'personal', once: 'house',
    gate: { family: ['novus'], minRank: 2 },
    desc: 'A Greek scholar will find, for a fee, that your family descends from a companion of Aeneas or a king of Alba. If anyone checks, you will be the joke of the Senate.',
    cost: () => ({ money: 8000 }),
    odds: () => 0.55,
    run: (s) => {
      fx.money(s, -8000);
      if (rand(s) < 0.55) { s.families[s.playerFamilyId].prestige += 10; return fx.join('The pedigree is admired; nobody looks too closely', '−8,000', 'House prestige +10', fx.dignitas(s, 5)); }
      return fx.join('A rival senator reads your "ancient" pedigree aloud in the Curia, laughing', '−8,000', fx.dignitas(s, -10), fx.popularity(s, -2));
    },
  },

  // ————————————————— Exiles —————————————————
  {
    id: 'beg_recall', name: 'Write to Rome Begging Your Recall', group: 'regular', cooldown: 12,
    gate: { paths: ['exile'] }, shown: (s) => !inExileCamp(s), // he went to the war himself: there is no sentence to beg off
    desc: 'Letters to every friend you have left, to your wife, and to every great man who owes you a favour. A recall needs friends and luck.',
    cost: () => ({ influence: 5 }),
    odds: (s) => clamp(0.1 + s.player.influence / 200 + playerFamilyMembers(s).filter((p) => p.senator).length * 0.05 + Math.max(0, s.player.popularity) / 300, 0.05, 0.6),
    run: (s) => {
      const p = clamp(0.1 + s.player.influence / 200 + playerFamilyMembers(s).filter((x) => x.senator).length * 0.05 + Math.max(0, s.player.popularity) / 300, 0.05, 0.6);
      if (rand(s) < p) { s.flags.exileUntil = s.year + 1; return s.princepsId && s.princepsId !== s.playerId ? 'The Princeps signs your recall. You may come home in January.' : 'A tribune carries a law for your recall. You may come home in January.'; }
      return fx.join('Your letters are read, and put away', fx.stress(s, 5));
    },
  },
  {
    id: 'teach_in_exile', name: 'Teach Rhetoric in Exile', group: 'regular', cooldown: 6,
    gate: { paths: ['exile'] }, shown: (s) => !inExileCamp(s), // an army in the field has no portico
    desc: 'The young men of the town where you live in exile will pay to learn oratory from a real Roman senator, even a condemned one.',
    run: (s) => fx.join('Pupils fill your portico', fx.money(s, 1500), rand(s) < 0.4 ? fx.improve(s, 'oratory') : '', fx.stress(s, -4)),
  },
];

DECISIONS.push(...MORE);

/** Ongoing effects of these decisions. Rolls dice only while one is in force. */
export function moreDecisionsMonthly(s: GameState): void {
  if (s.flags.signaSavings && !s.player.soldier) {
    const back = Math.round(s.flags.signaSavings * 1.2);
    s.player.money += back;
    log(s, `The standard-bearer pays out your savings: ${fmt(back)} denarii, with your share of the donatives.`, 'good');
    delete s.flags.signaSavings;
  }
  if (s.flags.publicaniStake && absMonth(s) - (s.flags.publicaniAt ?? 0) >= 12) {
    const v = s.flags.publicaniStake;
    if (rand(s) < 0.65) { s.player.money += Math.round(v * 1.6); log(s, `The tax-farming company pays its shareholders: ${fmt(Math.round(v * 1.6))} denarii on your ${fmt(v)}.`, 'good'); }
    else { s.player.money += Math.round(v / 2); log(s, `A bad harvest and a hard governor: the company returns only ${fmt(Math.round(v / 2))} of your ${fmt(v)} denarii.`, 'bad'); }
    delete s.flags.publicaniStake; delete s.flags.publicaniAt;
  }
  if (s.flags.otium) s.player.stress = Math.max(0, s.player.stress - 2);
}
