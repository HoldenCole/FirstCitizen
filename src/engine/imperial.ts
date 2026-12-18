// The imperial career. Under the Principate the old elections still happen, but a man's career is
// made by appointment: the Princeps hands out salaried posts to senators and knights who please him.
// Two ladders, as in the Empire itself:
// - senators: broad-stripe tribune, curator of a road, legate of a legion, curator of the waters,
//   prefect of the City, plus governorships (imperial provinces at his pleasure, senatorial by lot)
//   and the suffect consulship as a gift;
// - knights: the three officer posts (tres militiae), procurator, and the great prefectures: the fleet,
//   the grain, Egypt and the Praetorian Guard.
// Each post pays a salary, has duties that build merit, and brings crises. Merit decides how the
// Princeps remembers you when the post ends.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick, rand } from './rng';
import { addOpinion, age, hasHeld, log, player, sgn, shortName, stat, vary } from './util';
import { absMonth } from './courts';
import { giveCommand } from './military';
import { beginCivilWar } from './era';
import { PROVINCES, isRomanIn } from '../data/world';
import * as fx from './effects';
/** A line chosen for this month without drawing on the RNG: event text is rendered again and again. */
const stableLine = <T,>(s: { stats: { monthsPlayed: number } }, xs: T[]): T => xs[s.stats.monthsPlayed % xs.length];

type Track = 'senatorial' | 'equestrian';
type Kind = 'military' | 'fiscal' | 'city' | 'egypt';
export interface PostDef {
  id: string; name: string; latin: string; track: Track; kind: Kind; years: number; salary: number; dignitas: number;
  abroad: boolean; desc: string; needs: (s: GameState) => string | null; opinion: number;
}

const held = (s: GameState, id: string) => (s.player.postsHeld ?? []).includes(id);
const senator = (s: GameState) => player(s).senator;
/** a knight's career is for equestrian families, not the sons of senatorial houses (prestige 40+) */
const knight = (s: GameState) => !!s.flags.equestrian && !player(s).senator && s.families[s.playerFamilyId].prestige < 40;
/** Gallienus (c. AD 262) took the legions from senators and gave them to equestrian officers. */
const noSenatorCommands = (s: GameState) => (s.year >= 262 ? 'Since Gallienus, senators no longer command troops: the legions go to equestrian officers.' : null);
const minAge = (s: GameState, a: number) => (age(s, player(s)) >= a ? null : `You must be ${a}.`);

export const POSTS: PostDef[] = [
  { id: 'trib_lat', name: 'Broad-Stripe Tribune', latin: 'tribunus laticlavius', track: 'senatorial', kind: 'military', years: 2, salary: 150, dignitas: 6, abroad: true, opinion: -10,
    desc: 'Second in command of a legion at nineteen, as the son of a senatorial house: the first step of a senator\'s career.',
    needs: (s) => noSenatorCommands(s) ?? (senator(s) ? 'Too senior.' : age(s, player(s)) > 26 ? 'For young men only (under 27).' : minAge(s, 18) ?? (s.families[s.playerFamilyId].prestige < 25 && !s.flags.equestrian ? 'Only sons of senatorial or equestrian houses.' : held(s, 'trib_lat') ? 'Already held.' : null)) },
  { id: 'curator_viarum', name: 'Curator of a Great Road', latin: 'curator viae', track: 'senatorial', kind: 'fiscal', years: 2, salary: 400, dignitas: 10, abroad: false, opinion: 0,
    desc: 'Keep the Via Appia or the Flaminia in repair: contracts, milestones and the gratitude of every town along it.',
    needs: (s) => (!hasHeld(player(s), 'quaestor') ? 'For former quaestors.' : null) },
  { id: 'leg_legionis', name: 'Legate of a Legion', latin: 'legatus legionis', track: 'senatorial', kind: 'military', years: 3, salary: 900, dignitas: 20, abroad: true, opinion: 15,
    desc: 'Command five thousand legionaries on the frontier, under the governor. A legion that loves its legate is the most dangerous thing in the Empire.',
    needs: (s) => noSenatorCommands(s) ?? (!hasHeld(player(s), 'praetor') && !(hasHeld(player(s), 'quaestor') && age(s, player(s)) >= 30) ? 'For former praetors (or former quaestors over 30).' : null) },
  { id: 'curator_aquarum', name: 'Curator of the Waters', latin: 'curator aquarum', track: 'senatorial', kind: 'city', years: 3, salary: 1000, dignitas: 25, abroad: false, opinion: 20,
    desc: 'Nine aqueducts, seven hundred slaves, and every rich man in Rome tapping the pipes illegally. A consular\'s post.',
    needs: (s) => (!hasHeld(player(s), 'consul') ? 'For former consuls.' : null) },
  { id: 'praef_urbi', name: 'Prefect of the City', latin: 'praefectus urbi', track: 'senatorial', kind: 'city', years: 5, salary: 1600, dignitas: 50, abroad: false, opinion: 45,
    desc: 'Rome itself: the urban cohorts, the courts of the city, order in the streets while the Princeps is away. The summit of a senator\'s career.',
    needs: (s) => (!hasHeld(player(s), 'consul') ? 'For former consuls.' : minAge(s, 45)) },
  { id: 'praef_coh', name: 'Prefect of a Cohort', latin: 'praefectus cohortis', track: 'equestrian', kind: 'military', years: 2, salary: 300, dignitas: 6, abroad: true, opinion: -10,
    desc: 'The first of the three officer posts of a knight: five hundred auxiliaries on the frontier.',
    needs: (s) => (!knight(s) ? 'For knights (equites) of equestrian families, not senators or their sons.' : minAge(s, 20) ?? (held(s, 'praef_coh') ? 'Already held.' : null)) },
  { id: 'trib_ang', name: 'Narrow-Stripe Tribune', latin: 'tribunus angusticlavius', track: 'equestrian', kind: 'military', years: 2, salary: 400, dignitas: 8, abroad: true, opinion: -5,
    desc: 'The second officer post: a staff tribune of a legion, with the cohorts in your charge.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'praef_coh') ? 'After the prefecture of a cohort.' : held(s, 'trib_ang') ? 'Already held.' : null) },
  { id: 'praef_alae', name: 'Prefect of a Cavalry Wing', latin: 'praefectus alae', track: 'equestrian', kind: 'military', years: 2, salary: 600, dignitas: 12, abroad: true, opinion: 0,
    desc: 'The third officer post: five hundred horsemen, the eyes and fist of the army.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'trib_ang') ? 'After the narrow-stripe tribunate.' : held(s, 'praef_alae') ? 'Already held.' : null) },
  { id: 'procurator', name: 'Procurator of a Province', latin: 'procurator Augusti', track: 'equestrian', kind: 'fiscal', years: 3, salary: 1100, dignitas: 15, abroad: true, opinion: 5,
    desc: 'The Princeps\' own steward in a province: his taxes, his estates, his mines, and a quiet eye on the governor.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'praef_coh') && !s.flags.primipilaris ? 'After an officer post, or as a former first spear.' : null) },
  { id: 'praef_classis', name: 'Prefect of the Fleet', latin: 'praefectus classis Misenensis', track: 'equestrian', kind: 'military', years: 3, salary: 1500, dignitas: 25, abroad: false, opinion: 20,
    desc: 'The fleet at Misenum: fifty warships, ten thousand sailors, the sea lanes of the grain.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'procurator') ? 'After a procuratorship.' : null) },
  { id: 'praef_annonae', name: 'Prefect of the Grain', latin: 'praefectus annonae', track: 'equestrian', kind: 'city', years: 3, salary: 1800, dignitas: 30, abroad: false, opinion: 25,
    desc: 'Feed a million people. The grain fleets, the warehouses at Ostia, the dole. If bread runs short, the crowd knows your name.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'procurator') ? 'After a procuratorship.' : null) },
  { id: 'praef_aegypti', name: 'Prefect of Egypt', latin: 'praefectus Aegypti', track: 'equestrian', kind: 'egypt', years: 3, salary: 2500, dignitas: 45, abroad: true, opinion: 40,
    desc: 'No senator may set foot in Egypt without leave. Its prefect, a knight, rules the richest land on earth like a pharaoh, with two legions and the grain of Rome.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'praef_annonae') && !held(s, 'praef_classis') ? 'After the grain or the fleet.' : null) },
  { id: 'praef_praetorio', name: 'Praetorian Prefect', latin: 'praefectus praetorio', track: 'equestrian', kind: 'city', years: 5, salary: 3000, dignitas: 60, abroad: false, opinion: 55,
    desc: 'Commander of the Guard, the Princeps\' right hand, judge of appeals. The most powerful man in Rome who is not the Princeps, and often the most dangerous.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'praef_aegypti') && !held(s, 'praef_annonae') ? 'After Egypt or the grain.' : null) },
];
export const POST_BY_ID: Record<string, PostDef> = Object.fromEntries(POSTS.map((p) => [p.id, p]));

/** Senatorial provinces are governed by proconsuls chosen by lot; the rest belong to the Princeps. */
export const SENATORIAL = new Set(['asia', 'africa', 'macedonia', 'hispania_ulterior', 'gallia_transalpina', 'sicilia', 'cilicia']);
export const provinceKind = (s: GameState, id: string) => (s.era !== 'principate' ? 'republican' : SENATORIAL.has(id) ? 'senatorial' : 'imperial');

const reigning = (s: GameState) => (s.era === 'principate' && s.princepsId && s.princepsId !== s.playerId ? s.people[s.princepsId] : undefined);
const busy = (s: GameState) => !!(s.player.post || s.player.command || s.player.staffPost || s.player.soldier || player(s).exiled);
const frontier = (s: GameState) => {
  const wars = s.world.wars.filter((w) => PROVINCES[w.province] && !PROVINCES[w.province].theatre);
  if (wars.length) return pick(s, wars).province;
  return pick(s, ['pannonia', 'britannia', 'syria', 'hispania_citerior', 'dacia'].filter((p) => PROVINCES[p] && isRomanIn(PROVINCES[p], s.year)));
};

export const careerTrack = (s: GameState): Track => (knight(s) ? 'equestrian' : 'senatorial');
export const postSalary = (s: GameState) => (s.player.post ? POST_BY_ID[s.player.post.id]?.salary ?? 0 : 0);

export function postOdds(s: GameState, def: PostDef): number {
  const pr = reigning(s);
  if (!pr) return 0;
  const pc = player(s);
  return clamp(0.3 + (pr.opinion - def.opinion) / 80 + pc.dignitas / 1500 + (s.flags.amicus ? 0.1 : 0) + stat(pc, def.kind === 'military' ? 'martial' : def.kind === 'fiscal' ? 'stewardship' : 'oratory') * 0.015, 0.05, 0.9);
}

/** the posts past the officer grades: a man commanded before he stewarded a province (Pflaum's careers: procurators were rarely under thirty) */
const SENIOR = new Set(['procurator', 'praef_classis', 'praef_annonae', 'praef_aegypti', 'praef_praetorio', 'leg_legionis', 'curator_aquarum', 'praef_urbi']);
export function eligiblePosts(s: GameState): PostDef[] {
  const a = age(s, player(s));
  if (a < 18) return []; // no boy is made an officer of Caesar's, whatever his father held
  return POSTS.filter((p) => !p.needs(s) && (a >= 30 || !SENIOR.has(p.id)));
}

export function takePost(s: GameState, id: string): string {
  const def = POST_BY_ID[id];
  const province = def.abroad ? (def.kind === 'egypt' ? 'aegyptus' : frontier(s)) : undefined;
  s.player.post = { id, since: absMonth(s), until: absMonth(s) + def.years * 12, merit: 50, province };
  if (def.abroad) s.player.inRome = false;
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} was made ${def.name}${province ? ` in ${PROVINCES[province]?.name ?? province}` : ''}.`);
  log(s, `You are appointed ${def.name} (${def.latin})${province ? ` in ${PROVINCES[province]?.name}` : ''}.`, 'good');
  return fx.join(`You are ${def.name}${province ? ` in ${PROVINCES[province]?.name}` : ''} for ${def.years} years`, fx.dignitas(s, def.dignitas), `Salary ${def.salary.toLocaleString()} a month`);
}

function endPost(s: GameState, why: 'term' | 'resign' | 'recalled'): string {
  const post = s.player.post!;
  const def = POST_BY_ID[post.id];
  delete s.player.post;
  if (!player(s).exiled && !s.player.command) s.player.inRome = true;
  (s.player.postsHeld ??= []).push(post.id);
  const pr = reigning(s);
  const parts: string[] = [];
  if (why === 'term') {
    const d = Math.round((post.merit - 50) / 4);
    if (pr) addOpinion(pr, d);
    parts.push(`Your merit in the post: ${Math.round(post.merit)}/100`);
    if (pr) parts.push(`${shortName(pr)}'s opinion ${sgn(d)}`);
    if (post.merit >= 70) parts.push(fx.dignitas(s, Math.round(def.dignitas / 2)));
  } else if (why === 'resign' && pr) { addOpinion(pr, -8); parts.push(`${shortName(pr)}'s opinion −8`); }
  else if (why === 'recalled') parts.push(fx.dignitas(s, -Math.round(def.dignitas / 2)));
  log(s, `Your term as ${def.name} ends.`, 'event');
  return fx.join(...parts);
}

// ————————————————— Monthly —————————————————

export function imperialMonthly(s: GameState): void {
  // a scenario's pretender rises in spring
  // (Constantine crossed the Alps in spring but reached Rome only in October 312)
  if (s.sflags.pretender && s.era === 'principate' && s.month >= (s.people[s.sflags.pretender]?.hist === 'constantine' ? 8 : 3) && s.people[s.sflags.pretender]?.alive) {
    const id = s.sflags.pretender;
    delete s.sflags.pretender;
    s.sflags.cwFromPrincipate = '1';
    beginCivilWar(s, id, 'senate');
    return;
  }
  const pc = player(s);
  const post = s.player.post;
  const pr = reigning(s);
  // a post lapses with the Princeps who gave it, if no emperor rules any more, or if you hold a command instead
  if (post && (s.era !== 'principate' || s.player.command)) {
    (s.player.postsHeld ??= []).push(post.id);
    delete s.player.post;
    if (!s.player.command && !player(s).exiled) s.player.inRome = true;
    log(s, `Your post as ${POST_BY_ID[post.id]?.name ?? 'an imperial officer'} lapses.`, 'event');
    return;
  }
  if (post) {
    post.merit = clamp(post.merit - 0.6, 0, 100);
    const def = POST_BY_ID[post.id];
    if (absMonth(s) >= post.until) { s.pending.push({ eventId: 'post_ends', ctx: { id: post.id } }); return; }
    if (post.merit < 15 && pr && chance(s, 0.1)) { s.pending.push({ eventId: 'post_recalled', ctx: { id: post.id } }); return; }
    if (chance(s, 0.1) && !s.pending.some((e) => e.eventId.startsWith('post_'))) s.pending.push({ eventId: `post_${def.kind}`, ctx: { id: post.id } });
    return;
  }
  if (!pr || busy(s) || s.gameOver) return;
  // the Princeps offers a post to a man he likes
  if (pr.opinion >= 0 && chance(s, 0.025 + Math.max(0, pr.opinion) / 2500)) {
    const opts = eligiblePosts(s).filter((p) => pr.opinion >= p.opinion - 10).sort((a, b) => b.salary - a.salary);
    if (opts.length && !s.pending.some((e) => e.eventId === 'post_offer')) s.pending.push({ eventId: 'post_offer', ctx: { id: opts[0].id } });
  }
  // January: the lot for the senatorial provinces
  if (s.month === 0 && pc.senator && s.player.inRome) {
    const lastPr = pc.offices.filter((o) => o.office === 'praetor').map((o) => o.year).pop();
    const lastCos = pc.offices.filter((o) => o.office === 'consul').map((o) => o.year).pop();
    const consular = lastCos !== undefined && s.year - lastCos >= 5;
    const praetorian = lastPr !== undefined && s.year - lastPr >= 3;
    if ((consular || praetorian) && chance(s, 0.3)) {
      const pool = (consular ? ['asia', 'africa'] : ['macedonia', 'hispania_ulterior', 'gallia_transalpina', 'sicilia', 'cilicia']).filter((p) => PROVINCES[p] && isRomanIn(PROVINCES[p], s.year));
      if (pool.length) s.pending.push({ eventId: 'proconsul_lot', ctx: { province: pick(s, pool), consular: consular ? 1 : 0 } });
    }
  }
  // a suffect consulship as a gift
  if (pc.senator && hasHeld(pc, 'praetor') && !hasHeld(pc, 'consul') && age(s, pc) >= 33 && pr.opinion >= 30 && chance(s, 0.015)) s.pending.push({ eventId: 'suffect_offer', ctx: {} });
}

// ————————————————— Events —————————————————

const merit = (s: GameState, d: number) => { const p = s.player.post; if (!p) return ''; const b = p.merit; p.merit = clamp(p.merit + d, 0, 100); const g = Math.round(p.merit - b); return g ? `Merit ${g > 0 ? '+' : ''}${g}` : ''; };
const postName = (c: Record<string, unknown>) => POST_BY_ID[String(c.id)]?.name ?? 'your post';
const provOf = (s: GameState) => (s.player.post?.province ? PROVINCES[s.player.post.province]?.name : 'Rome');

/** what a month at each kind of post looks like */
const DUTY: Record<string, string[]> = {
  military: ['You inspect the camp ditches and find them two feet shallow. The centurions dig.', 'A month of route marches, weapons drill and arguments about the grain ration.', 'You ride the forts along the frontier and read the scouts\' reports by lamplight.', 'Deserters are brought in; you sit in judgement under the standards.'],
  fiscal: ['You audit the accounts of the imperial estates and find a steward who has been inventive.', 'A month of contracts, receipts and letters to the Palatine about arrears.', 'You ride out to see the mines for yourself. The overseers are not pleased to see you.', 'The tax-collectors\' returns are late again. You send soldiers to remind them.'],
  city: ['Petitioners from dawn to dusk, and a stack of reports from the watch.', 'You walk the city with your staff and see what the reports leave out.', 'A month of hearings, rosters and complaints from senators who expect favours.', 'A warehouse collapses at the river port; you spend a week on the inquiry.'],
  // the road curator has his own month: milestones and culverts, not tax returns
  curator_viarum: ['You ride the road from milestone to milestone and note every rut. The contractors will hear of each one.', 'A spring flood carries off a culvert below a hill town; you spend the month on masons and gravel.', 'The landowners along the road owe its upkeep by ancient custom, and every one of them has a reason why not this year.', 'You inspect the posting-stations and find the post horses lent out to the station-master\'s friends.', 'A new bridge is to be built in stone; you read the bids and choose the one that will not fall down.'],
  egypt: ['You sail up the Nile to inspect the dykes before the flood.', 'The grain fleet sails for Ostia on time, which is all Rome asks of you.', 'Riots between Greeks and Jews in Alexandria take a week to quiet.', 'You hear petitions in the great hall at Alexandria, in Greek, all day.'],
};

const EV: Record<string, EventDef> = {
  post_offer: {
    id: 'post_offer', image: '📜', title: (_s, c) => `The Princeps Offers: ${postName(c)}`,
    valid: (s, c) => !busy(s) && !!reigning(s) && !POST_BY_ID[String(c.id)].needs(s),
    text: (s, c) => { const d = POST_BY_ID[String(c.id)]; return `A letter sealed with the Princeps' ring. ${shortName(reigning(s)!)} has decided to make you ${d.name} (${d.latin}).\n\n${d.desc}\n\nIt is for ${d.years} years, at a salary of ${d.salary.toLocaleString()} denarii a month. One does not refuse the Princeps lightly.`; },
    options: [
      { label: 'Accept with gratitude.', hint: (_s, c) => { const d = POST_BY_ID[String(c.id)]; return `${d.name} for ${d.years} years: dignitas +${d.dignitas}, salary ${d.salary.toLocaleString()} a month${d.abroad ? '; you leave Rome' : ''}; his opinion +3`; }, effect: (s, c) => { addOpinion(reigning(s)!, 3); return takePost(s, String(c.id)); } },
      { label: 'Decline, pleading your health.', hint: () => 'His opinion −6', effect: (s) => { addOpinion(reigning(s)!, -6); return 'He accepts your excuse, coolly.'; } },
    ],
  },
  post_ends: {
    id: 'post_ends', image: '🏛', title: (_s, c) => `The End of Your Term: ${postName(c)}`,
    valid: (s, c) => s.player.post?.id === String(c.id),
    text: (s, c) => { const m = s.player.post?.merit ?? 50; return `Your successor arrives with his letters of appointment. Your years as ${postName(c)} are over. ${m >= 70 ? 'The reports that went to the Palatine about you were glowing.' : m >= 40 ? 'You did what was asked, no more, no less.' : 'The reports that went to the Palatine were not kind.'}`; },
    options: [{ label: 'Hand over your post.', effect: (s) => endPost(s, 'term') }],
  },
  post_recalled: {
    id: 'post_recalled', image: '✉', title: () => 'Recalled',
    valid: (s, c) => s.player.post?.id === String(c.id),
    text: (s, c) => `A courier from the Palatine: you are relieved of your post as ${postName(c)}, effective at once, "so that you may rest". Everyone in ${provOf(s)} knows what it means.`,
    options: [{ label: 'Go home.', effect: (s) => endPost(s, 'recalled') }],
  },
  post_military: {
    id: 'post_military', image: '⚔', title: () => 'Trouble on the Frontier',
    valid: (s) => !!s.player.post,
    text: (s, c) => `As ${postName(c)} in ${provOf(s)}: ${stableLine(s, ['raiders have crossed the river at night and burned a fort', 'the men have not been paid for four months and are refusing to drill', 'a tribal king beyond the frontier asks to become a friend of Rome, and wants gifts', 'a centurion has flogged a soldier to death, and the cohort is muttering'])}.`,
    options: [
      { label: 'Lead from the front.', hint: (s) => `${Math.round(clamp(0.5 + stat(player(s), 'martial') * 0.03, 0.3, 0.9) * 100)}%: merit +15 and dignitas +5; otherwise merit −5 and a wound (health −10)`, effect: (s) => (rand(s) < clamp(0.5 + stat(player(s), 'martial') * 0.03, 0.3, 0.9) ? fx.join(merit(s, 15), fx.dignitas(s, 5)) : fx.join(merit(s, -5), fx.health(s, -10))) },
      { label: 'Pay from your own purse to settle it.', hint: () => '−3,000 denarii; merit +8; the men love you', effect: (s) => fx.join(fx.money(s, -3000), merit(s, 8), fx.clients(s, 4)) },
      { label: 'Write to the governor and wait for orders.', hint: () => 'Merit −4', effect: (s) => merit(s, -4) || 'You wait.' },
    ],
  },
  post_fiscal: {
    id: 'post_fiscal', image: '💰', title: () => 'The Accounts',
    valid: (s) => !!s.player.post,
    text: (s, c) => `As ${postName(c)}: ${stableLine(s, ['a contractor offers you a tenth of a fat contract if he gets it', 'the books of your predecessor do not add up, and he was a friend of the Princeps', 'a town begs to have its arrears forgiven after a bad harvest', 'a freedman of the Palatine asks you to overlook irregularities on an imperial estate'])}.`,
    options: [
      { label: 'Do it by the book.', hint: () => 'Merit +10; no friends made', effect: (s) => fx.join(merit(s, 10), fx.dignitas(s, 2)) },
      { label: 'Take the money.', hint: () => '+8,000 denarii; merit −6; 25%: it reaches the Princeps (his opinion −15)', effect: (s) => { const parts = [fx.money(s, 8000), merit(s, -6)]; if (rand(s) < 0.25 && reigning(s)) { addOpinion(reigning(s)!, -15); parts.push('It reaches the Princeps: his opinion −15'); } return fx.join(...parts); } },
      { label: 'Be generous to the town.', hint: () => 'Merit −3; popularity +4; clients +6', effect: (s) => fx.join(merit(s, -3), fx.popularity(s, 4), fx.clients(s, 6)) },
    ],
  },
  post_city: {
    id: 'post_city', image: '🔥', title: () => 'Trouble in Rome',
    valid: (s) => !!s.player.post,
    text: (s, c) => `As ${postName(c)}: ${stableLine(s, ['fire has broken out in the tenements below the Esquiline', 'the grain ships are late and the bakeries are shutting', 'two gangs of the Circus factions are fighting in the streets', 'a senator\'s slaves have murdered their master, and by law all four hundred must die'])}.`,
    options: [
      { label: 'Take charge in person.', hint: (s) => `${Math.round(clamp(0.5 + stat(player(s), 'stewardship') * 0.03, 0.3, 0.9) * 100)}%: merit +14 and popularity +4; otherwise merit −6`, effect: (s) => (rand(s) < clamp(0.5 + stat(player(s), 'stewardship') * 0.03, 0.3, 0.9) ? fx.join(merit(s, 14), fx.popularity(s, 4)) : merit(s, -6)) },
      { label: 'Use force, and quickly.', hint: () => 'Merit +6; popularity −5', effect: (s) => fx.join(merit(s, 6), fx.popularity(s, -5)) },
      { label: 'Report it to the Palatine and let them decide.', hint: () => 'Merit −3', effect: (s) => merit(s, -3) || 'You report it.' },
    ],
  },
  post_egypt: {
    id: 'post_egypt', image: '🐊', title: () => 'Egypt',
    valid: (s) => !!s.player.post,
    text: (s) => `As Prefect of Egypt: ${stableLine(s, ['the Nile flood is low, and the grain fleet for Rome will be short', 'Greeks and Jews are rioting in Alexandria again', 'the priests of a temple in the south ask for their old privileges back'])}. Rome is watching, and Rome is hungry.`,
    options: [
      { label: 'Send Rome every grain you can, whatever it costs Egypt.', hint: () => 'Merit +12; Egypt suffers; grain in Rome +6', effect: (s) => { s.world.grain = clamp(s.world.grain + 6, 0, 100); return fx.join(merit(s, 12), 'Grain +6'); } },
      { label: 'Keep order with the legions.', hint: () => 'Merit +6', effect: (s) => merit(s, 6) || 'Order is kept.' },
      { label: 'Take your share, as prefects do.', hint: () => '+20,000 denarii; merit −8; 30%: the Princeps hears (opinion −20)', effect: (s) => { const parts = [fx.money(s, 20_000), merit(s, -8)]; if (rand(s) < 0.3 && reigning(s)) { addOpinion(reigning(s)!, -20); parts.push('The Princeps hears: opinion −20'); } return fx.join(...parts); } },
    ],
  },
  proconsul_lot: {
    id: 'proconsul_lot', image: '🏺', title: (_s, c) => `The Lot Falls on You: ${PROVINCES[String(c.province)]?.name}`,
    valid: (s) => !busy(s),
    text: (_s, c) => `In the Senate the urn is shaken and the names drawn for the senatorial provinces, as in the old Republic. ${PROVINCES[String(c.province)]?.name} falls to you, for one year, as proconsul with twelve lictors. ${Number(c.consular) ? 'It is one of the two great provinces kept for former consuls.' : 'A peaceful province: assizes, petitions, and the chance to get rich honestly or otherwise.'}`,
    options: [
      { label: 'Go out as proconsul.', hint: (_s, c) => `Govern ${PROVINCES[String(c.province)]?.name} as proconsul for a year, with 1 legion; you leave Rome`, effect: (s, c) => giveCommand(s, Number(c.consular) ? 'consul' : 'praetor', String(c.province), { legions: 1, years: 1 }) },
      { label: 'Excuse yourself and stay in Rome.', hint: () => 'Nothing', effect: () => 'Another man takes the province.' },
    ],
  },
  suffect_offer: {
    id: 'suffect_offer', image: '🪑', title: () => 'A Suffect Consulship',
    valid: (s) => !hasHeld(player(s), 'consul') && !!reigning(s),
    text: (s) => `${shortName(reigning(s)!)} has put your name on the list: you will be suffect consul for the autumn months, after the ordinary consuls step down. It is not the January consulship that names the year, but it is the consulship, and your house will have its consular mask.`,
    options: [
      { label: 'Accept the fasces.', hint: () => 'You become consul (suffect): dignitas +60, influence +10; his opinion +3', effect: (s) => { const pc = player(s); pc.offices.push({ office: 'consul', year: s.year }); addOpinion(reigning(s)!, 3); s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(pc)} was suffect consul.`); return fx.join('You are consul (suffect)', fx.dignitas(s, 60), fx.influence(s, 10)); } },
      { label: 'Decline, with thanks: a man should earn the January fasces.', hint: () => 'His opinion −6; the people admire the modesty (popularity +2).', effect: (s) => { addOpinion(reigning(s)!, -6); return fx.join(`${shortName(reigning(s)!)}'s opinion −6`, fx.popularity(s, 2)); } },
    ],
  },
};
Object.assign(EVENTS, EV);

// ————————————————— Actions —————————————————

ACTIONS.push(
  {
    id: 'petition_post', name: 'Petition the Princeps for a Post', category: 'politics',
    desc: 'Send a petition (libellus) to the Palatine, with the right friends to put it in his hand. The odds depend on his opinion of you, your dignitas, and how great a post you ask for.',
    visible: (s) => !!reigning(s) && !busy(s),
    blocked: (s) => (s.player.influence < 10 ? 'You need 10 influence to get a petition read.' : absMonth(s) - (s.flags.petitionPostAt ?? -1e6) < 6 ? 'Your last petition is still on his desk.' : null),
    arg: { kind: 'route', label: 'Which post?', options: (s) => POSTS.filter((p) => p.track === (knight(s) ? 'equestrian' : 'senatorial')).map((p) => ({ value: p.id, label: `${p.name} (${p.latin})`, detail: `${p.desc} ${p.years} years, ${p.salary.toLocaleString()}/month. Odds ${Math.round(postOdds(s, p) * 100)}%.`, disabled: p.needs(s) ?? undefined })) },
    odds: (s, arg) => (arg && POST_BY_ID[arg] ? postOdds(s, POST_BY_ID[arg]) : 0),
    run: (s, arg) => {
      const def = POST_BY_ID[arg ?? ''];
      if (!def) return 'No post chosen.';
      s.flags.petitionPostAt = absMonth(s);
      const paid = fx.influence(s, -10);
      if (rand(s) < postOdds(s, def)) return fx.join(paid, takePost(s, def.id));
      return fx.join(paid, 'The answer comes back through a freedman: not at present.');
    },
  },
  {
    id: 'post_duty', name: 'Attend to Your Post', category: 'office',
    desc: 'Inspections, reports, judgements, the endless correspondence with the Palatine. Merit decides how you are remembered when the post ends.',
    visible: (s) => !!s.player.post,
    run: (s) => {
      const def = POST_BY_ID[s.player.post!.id];
      const m = merit(s, 9 + Math.round(stat(player(s), def.kind === 'military' ? 'martial' : 'stewardship') / 3));
      // once your record is spotless, the work still earns you something: the Princeps hears of it
      const pr = reigning(s);
      const extra = m ? '' : pr ? (addOpinion(pr, 2), `Your record is already spotless; the Palatine notices (${shortName(pr)}'s opinion +2)`) : fx.dignitas(s, 1);
      return fx.join(vary(s, DUTY[def.id] ?? DUTY[def.kind] ?? DUTY.city, s.stats.monthsPlayed), m, extra, fx.stress(s, 3));
    },
  },
  {
    id: 'post_skim', name: 'Profit from Your Post', category: 'office',
    desc: 'Every post has its perquisites, official and otherwise. Take them.',
    visible: (s) => !!s.player.post,
    odds: () => 0.8,
    run: (s) => {
      const def = POST_BY_ID[s.player.post!.id];
      const gain = def.salary * 3;
      const parts = [fx.money(s, gain), merit(s, -6)];
      if (rand(s) < 0.2 && reigning(s)) { addOpinion(reigning(s)!, -10); parts.push('Word reaches the Palatine: his opinion −10'); }
      return fx.join(...parts);
    },
  },
  {
    id: 'post_resign', name: 'Resign Your Post', category: 'office',
    desc: 'Ask to be released early. The Princeps does not like men who leave his service.',
    visible: (s) => !!s.player.post,
    run: (s) => endPost(s, 'resign'),
  },
);
