// The last act of a life. From about sixty the body fails by stages, and each stage is a scene: the eyes, the ears, the
// hands, the breath, the names (the gout has its own file, podagra.ts; blindness caecus.ts). He can fight it, hide it, or
// say so and live with it, and then other people have something to say. Rome stops sending him to its armies and roads
// (engine/oldAgeState.ts has the one rule) and gives him honour instead: excused from the House, and asked first in it.
//
// And there is a son. In law a Roman was in his father's power until the father died, at forty as at four: he owned
// nothing, and what he had was his father's by loan (peculium). Cicero's Cato praises old Appius Claudius, blind, who held
// four grown sons, five daughters, a great house and all its clients in his own hand to the last (On Old Age 37); there
// were sons who thought of it otherwise. No paper could make the son head of the house while the father breathed. What a
// father could do was give him the running of everything as his own (libera administratio peculii), the morning hall, the
// ring for the letters, and his own word to the clients. That is what is handed over here (family.ts handHouse). The
// player is the son from that day, and the old man is still in the house, with opinions.
//
// One scene of old age in eight months at most, whichever file it comes from (oldAgeState.ts aetasQuiet).
import { partsGiven } from './gradusState';
import type { GameState, Person } from './types';
import { TRAITS } from '../data/traits';
import { EVENTS, openingIndex, openingText, rollOpening, type EventDef, type Opening } from './events';
import { DECISIONS } from './decisions';
import { chance, clamp, pick, rand } from './rng';
import { newToRome } from './house';
import { addOpinion, addRelation, age, fmtMoney, player, rankOf, shortName, stat, STAT_NAMES } from './util';
import { currentHeir, HAND_AGE, HAND_HEIR_AGE, handBar, handHouse, SEAL_KEPT } from './family';
import { household } from './householdState';
import { headHere, rivals } from './rivalState';
import { imperialNames } from './factionNames';
import { isFreedman } from './libertusState';
import {
  addMemo, AETAS_FROM, aetasQuiet, clearOldHead, healthCeiling, hiddenInf, INFIRMITIES, infirmities, memoOf, oldHead, openInf, type Infirmity,
} from './oldAgeState';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const now = (s: GameState) => s.stats.monthsPlayed;
const P = (s: GameState, id: unknown): Person | undefined => s.people[String(id)];

export const FIGHT_COST = 600;
export const HIDE_OUT = 0.25;
export const HIDE_DIG = -5;
export const HELD_MONTHS = 48;
export const OWN_SHARE = 0.1;
export const OWN_MIN = 2000;
export const PROMISE_MONTHS = 24;
export const PRESS_GAP = 24;
/** The price of saying no, each time. */
export const REFUSE = -15;
export const BREAK = -25;
/** Scenes of old age kept apart by eight months, wherever they are queued. */
const OLD = /^(aet_|pater_|podagra$|caecus$|last_case$|avus_knee$|elder_|senex_bride$|otium_)/;

// —— the body ——

const NEW: Record<string, Opening[]> = {
  dim_eyes: [
    { text: () => 'You have been holding letters further and further off, and tonight your arm is not long enough. The lamp is trimmed twice. The words are there, like men on the far bank of a river, and you cannot tell which of them you know.' },
    { text: () => 'You greet a man warmly at the corner of your own street, by the name of his brother, who is dead. At home you hold up your hand in front of the window and count the fingers, and are not sure of the count.' },
  ],
  deaf: [
    { text: () => 'You answer a question at dinner, and the table goes quiet, and you understand that it was not the question. It has been like this since winter. They have begun to talk to you as one talks to a foreigner.' },
    { text: () => 'You find that you no longer hear the water in the courtyard, and ask the steward when it was turned off. It has not been turned off. He says so twice, the second time a good deal louder.' },
  ],
  tremor: [
    { text: () => 'The cup rattles on the table when you put it down. You look at your hand as if it were someone else\'s, and tell it to be still, and it goes on. You notice that your steward has been filling the cup only half way, and for how long you do not know.' },
    { text: () => 'You seal a letter and the seal is a smear. You melt the wax and try again. At the third the boy who holds the lamp says, looking at the wall, that he could do it if you liked.' },
  ],
  short_breath: [
    { text: () => 'You stop on the stairs to look at a painting you have passed every day for thirty years. There is a hand on your chest from the inside. When it lets go you climb the other six steps and find that you are holding the rail.' },
    { text: () => 'You wake in the dark drowning, and sit up, and it is only the air that will not come. It comes in the end. You sit against the wall until it is light, doing the one thing you never in your life had to think about.' },
  ],
  forgetful: [
    { text: () => 'You have begun a story to your guests, and it is a good one, and you see from their faces that you told it to them an hour ago. No one says so. That is the part you think about afterwards.' },
    { text: () => 'A man takes your hand in the street and speaks of the kindness you did him, and you say all that is proper, and you have no idea who he is. At home you ask what his name was. It was the man whose daughter you gave away last spring.' },
  ],
};
const FIGHT: Record<string, { label: string; good: string; bad: string }> = {
  dim_eyes: { label: 'Send for an oculist, with his salves and his needles.', good: 'He keeps you a month in a dark room with your eyes bound, and stings them with something from a stamped cake. When the cloth comes off you can read your own name, and the line under it', bad: 'A month in a dark room, with your eyes bound and stinging. When the cloth comes off the page is as far away as before, and yellower' },
  deaf: { label: 'Have your ears seen to.', good: 'Warm oil, a wash of vinegar, a small bronze hook, and a sound like a cart going over a bridge. You hear the water in the courtyard', bad: 'Warm oil, a wash of vinegar, a small bronze hook. You smell like a salad, and hear no better' },
  tremor: { label: 'Try what the physicians have: rubbing, cold water, no wine.', good: 'Rubbed every morning like a horse, and sober as one, you pick up a full cup and put it down again without a sound', bad: 'Rubbed every morning like a horse, and sober as one, you pick up a full cup, and they send for a cloth' },
  short_breath: { label: 'Go up into the hills for the air, and take the vinegar and squills.', good: 'Goats, pines, and something in vinegar that you will taste until you die. You walk back up your own stairs talking all the way', bad: 'Goats, pines, and something in vinegar that you will taste until you die. The stairs at home have not grown any shorter' },
  forgetful: { label: 'Go back to school: names, lists and verses, every night before you sleep.', good: 'Every night you say over what you did, whom you saw and what they wanted, and forty lines of Ennius after it. The names come when you call them', bad: 'Every night you say over whom you saw and what they wanted. By the third night you are inventing them' },
};
const LIVE: Record<string, { label: string; why: string; gain: string }> = {
  dim_eyes: { label: 'Say so, and have a slave read to you.', why: 'a slave of the house is set aside to read to you, and books stay open to you', gain: 'You put the letter down and tell them. A boy with a clear voice reads to you from now on, and does not skip, because you ask him questions' },
  deaf: { label: 'Say so, and make them speak up.', why: 'you ask, and they shout', gain: 'You tell the table that you are as deaf as a post and that anyone with something to say may say it to your face. It turns out that a good many of them had been saying it anyway' },
  tremor: { label: 'Say so, and let the boy hold the pen.', why: 'the boy writes and you seal', gain: 'You hold your hand up in front of them all, so that they can see it shake, and then ask for more wine in a deeper cup' },
  short_breath: { label: 'Say so, and stop on the stairs when you like.', why: 'they wait for you', gain: 'You have a chair put on the landing. Within the month your friends are using it too' },
  forgetful: { label: 'Say so, and keep a man at your elbow who knows the names.', why: 'you ask him', gain: 'You tell them that if you have forgotten who they are, it is nothing personal. The man at your elbow says the names, and you say the rest' },
};

export function fightOdds(s: GameState): number {
  return clamp(0.5 + (household(s).some((x) => x.role === 'medicus') ? 0.15 : 0) - (age(s, player(s)) - 60) * 0.012, 0.15, 0.65);
}
const weighs = (k: string): string => {
  const t = TRAITS[k];
  if (!t) return '';
  const st = Object.entries(t.stats ?? {}).map(([n, v]) => `${n} ${v! < 0 ? '−' : '+'}${Math.abs(v!)}`).join(', ');
  return `${t.name} (${st}; the most your health can be, −3)`;
};
const K = (c: Ctx) => (NEW[String(c.k)] ? String(c.k) : 'dim_eyes');
/** He has it for good. */
function takes(s: GameState, k: string): string {
  delete s.flags[`aetHeld_${k}`];
  return fx.addTrait(s, k);
}

/** What may come next: none he has, none he is holding off, none twice blind. */
function nextInf(s: GameState): Infirmity[] {
  const has = player(s).traits;
  return INFIRMITIES.filter((k) => k !== 'gouty' && !has.includes(k) && !(k === 'dim_eyes' && has.includes('blind'))
    && (s.flags[`aetHeld_${k}`] === undefined || now(s) - s.flags[`aetHeld_${k}`] >= HELD_MONTHS));
}

// —— what the others say of it ——

type Who = 'foe' | 'home' | 'street';
const SAID: Record<Infirmity, Record<Who, (n: string) => string>> = {
  dim_eyes: {
    foe: (n) => `${n} stops you in the colonnade with a friend, holds out his empty hand, and asks what you think of the inscription. His friend looks at the floor.`,
    home: (n) => `${n} has moved every lamp in the house to the room where you sit. You find it out by falling over the place where one of them used to be.`,
    street: (n) => `A client named ${n} leads you round a hole in the road by the elbow, as one leads a cow, and is halfway through his petition before he lets go.`,
  },
  deaf: {
    foe: (n) => `${n}, two seats away, says something about you to his neighbour in his ordinary voice, and watches your face to see whether it has arrived.`,
    home: (n) => `${n} has taken to repeating to you what the others said, a little shorter each time. Tonight an argument that lasted an hour comes to you as "They disagree."`,
    street: (n) => `A client named ${n} asks you for a loan in the morning hall. You say that the weather will hold. He thanks you with tears in his eyes and goes to tell his wife.`,
  },
  tremor: {
    foe: (n) => `${n} lifts his cup to you across the room, and lets his hand shake as he does it, and everyone near him finds something to look at.`,
    home: (n) => `${n} reaches over at dinner and cuts your meat, without stopping what was being said, as it is done for a child.`,
    street: (n) => `The barber, ${n}, asks whether he should do your chin every day now, instead of twice in the week. He has seen what you do to it on the days between.`,
  },
  short_breath: {
    foe: (n) => `${n} takes your arm as you come down from the Capitol and walks you along at a young man's pace, asking questions that need long answers.`,
    home: (n) => `${n} has had your bed carried down to a room by the garden while you were out. "It is cooler," you are told. It is not cooler.`,
    street: (n) => `Your litter-bearers have taken on a fifth man, ${n}, without asking you. You hear one of them tell him that it is not the weight, it is that the old man stops.`,
  },
  forgetful: {
    foe: (n) => `${n} thanks you, in front of eleven people, for the promise you made him yesterday. You made him no promise yesterday. You think that you made him no promise yesterday.`,
    home: (n) => `${n} finds you in the study with your cloak on and asks where you were going. You were going somewhere. You say that you have just come in.`,
    street: (n) => `The man who whispers names to you in the street says "${n}, wool, two sons," and a moment later, because you are looking at him, says it again.`,
  },
  gouty: {
    foe: (n) => `${n} has a stool brought for your foot, by two slaves, down the whole length of the hall, and tells them loudly to be careful of it.`,
    home: (n) => `${n} has hidden the peacock and the old Falernian, and given out that the shops had none.`,
    street: (n) => `Your bearers carry you past the wine shop on the corner, and ${n} the wine-seller comes out to wish your foot good health. He has done well out of it.`,
  },
};
const REMARK = { win: 3, lose: -3, rest: 4 } as const;
const jokeOdds = (s: GameState) => clamp(0.45 + stat(player(s), 'oratory') * 0.02, 0.2, 0.9);

function remarkCtx(s: GameState): Ctx | undefined {
  const all = openInf(s).filter((k) => s.flags[`aetSaid_${k}`] === undefined || now(s) - s.flags[`aetSaid_${k}`] >= 60);
  if (!all.length) return undefined;
  const k = pick(s, all);
  const pc = player(s);
  const r = rivals(s)[0];
  const foe = r && s.player.inRome ? headHere(s, r.famId) : undefined;
  const wife = pc.spouseId ? s.people[pc.spouseId] : undefined;
  const kin = wife?.alive ? wife : pc.childrenIds.map((id) => s.people[id]).find((c) => c?.alive && c.familyId === pc.familyId && age(s, c) >= 12);
  const whos: { who: Who; n: string }[] = [{ who: 'street', n: pick(s, ['Eros', 'Philo', 'Hermes', 'Nicias', 'Dama']) }];
  if (kin) whos.push({ who: 'home', n: kin.id === pc.spouseId ? `Your wife ${shortName(kin)}` : `Your ${kin.gender === 'f' ? 'daughter' : 'son'} ${shortName(kin)}` });
  if (foe) whos.push({ who: 'foe', n: shortName(foe) });
  const w = pick(s, whos);
  s.flags[`aetSaid_${k}`] = now(s);
  return { k, who: w.who, n: w.n };
}
const saidOf = (c: Ctx) => (SAID[String(c.k) as Infirmity] ?? SAID.dim_eyes)[(String(c.who) as Who)] ?? SAID.dim_eyes.street;

// —— the son who waits ——

/** The grown heir who might have the house: the player's son or grandson (a brother does not press like this). */
export function waiting(s: GameState): Person | undefined {
  const h = currentHeir(s);
  return h && h.gender === 'm' && h.fatherId === s.playerId && age(s, h) >= Math.max(24, HAND_HEIR_AGE) && !h.exiled ? h : undefined;
}
/** He has already been given three rooms and a door of his own (aet_premit). Older saves kept only the memory of it. */
const hasDoor = (s: GameState, c: Ctx): boolean => (s.sflags.aetDoor ? s.sflags.aetDoor === String(c.hid) : (s.sflags.aetMemo ?? '').split(',').includes('door'));
/** A house with a steward to check a son's accounts, and a garden for his friends. */
const kept = (s: GameState): boolean => s.player.money >= 5_000 || !!player(s).senator;
const PRESS: Opening[][] = [
  [
    { ok: (s, c) => kept(s) && !hasDoor(s, c), text: (s, c) => `${c.name} stays behind when the table is cleared. He is ${age(s, P(s, c.hid) ?? player(s))}. "The men I put on the toga with have houses," he says. "They have clients who come to their own door. I come to you for the price of a pair of shoes, and I write it down, and your steward checks it." He has plainly said it to himself a good many times on the way here.` },
    { ok: (s, c) => s.player.clients >= 10 && !hasDoor(s, c), text: (s, c) => `The clients are gone from the hall, and ${c.name} is still in it, standing where he has stood every morning since he was a boy: behind your chair, a little to the left. "I am ${age(s, P(s, c.hid) ?? player(s))}," he says. "I should like to know what I am waiting for. I know what it is. I should like to hear you say it is something else."` },
    { ok: (s, c) => !kept(s) && !hasDoor(s, c), text: (s, c) => `${c.name} has mended the lamp, and stays sitting under it. He is ${age(s, P(s, c.hid) ?? player(s))}. "The men I put on the toga with have a door of their own," he says. "I put what I earn in your hand, and you give me back the price of a pair of shoes." He has plainly said it to himself a good many times over the lamp.` },
  ],
  [
    { ok: (s, c) => !!c.wife && !!P(s, c.wife)?.alive && !hasDoor(s, c), text: (s, c) => `It is ${c.name}'s wife ${shortName(P(s, c.wife)!)} who comes, alone, and sits down before you ask her to. "I keep the keys of a cupboard," she says. "I have been married to him all this time, and I keep the keys of one cupboard. He will not tell you that he lies awake. So I am telling you." Your son, when you send for him, is on the other side of the door.` },
    { ok: (s, c) => !hasDoor(s, c), text: (_s, c) => `${c.name} has been to a dinner, and has come home early. Someone's father asked him there, quite kindly, what he had of his own. "I said that all of it would be mine. He said: yes, that is what my son says about me." He has not taken his cloak off. "I laughed. I want you to know that I laughed."` },
    { ok: hasDoor, text: (_s, c) => `${c.name} has walked over from his own door to yours. He has had it for some years now, the door on the street and the three rooms behind it. "People are very kind about them," he says. "They look round, which does not take long, and they ask me when I expect the rest." He has not taken his cloak off. "I tell them that you are in good health. I want you to know that I say it gladly."` },
  ],
  [
    { ok: kept, text: (_s, c) => `Four of ${c.name}'s friends are in your garden, and the voices carry. One has buried his father and is redecorating. One has a province in view and a father who writes his letters for him. "Yours will see us all out," says a third. They stop when they see you, all at once, like boys, and ${c.name} is the only one who does not look away.` },
    { text: (_s, c) => `Two of your oldest clients have started going to ${c.name}'s door in the morning before they come to yours. He sends them on to you. Today he tells you that he has been doing it for a year. "I could have kept them," he says. "I want you to think about why I am telling you."` },
  ],
];
const stage = (c: Ctx) => clamp(Number(c.st) || 0, 0, 2);
const heirOf = (s: GameState, c: Ctx): Person | undefined => { const h = P(s, c.hid); return h?.alive ? h : undefined; };
const ownPrice = (s: GameState) => Math.max(OWN_MIN, Math.round(Math.max(0, s.player.money) * OWN_SHARE));
const memo = (s: GameState, k: string): void => { const l = (s.sflags.aetMemo ?? '').split(',').filter(Boolean); if (!l.includes(k)) s.sflags.aetMemo = [...l, k].join(','); };
const handHint = () => 'The house is his today, and you play on as your son: he keeps 60% of your influence and popularity, 90% of your clients and 70% of your standing with the parties (at a death it would be 40%, 50%, 70% and 50%); you live on in the house as his father';
const handOption = (label: string, extra?: (s: GameState) => void): EventDef['options'][number] => ({
  label, hint: handHint, blocked: (s) => handBar(s), effect: (s) => { const why = handBar(s); if (why) return why; extra?.(s); return handHouse(s); },
});
const refuse = (h: Person, d: number, why: string): string => { addOpinion(h, d, why); return `${shortName(h)}'s opinion of you ${d < 0 ? '−' : '+'}${Math.abs(d)}`; };

// —— the old man in the house, after ——

const oldName = (s: GameState, c: Ctx) => String(c.name || (oldHead(s) ? shortName(oldHead(s)!) : 'the old man'));
const relOf = (c: Ctx) => String(c.rel || 'father');
const oldOp = (s: GameState, d: number, why?: string): string => { const o = oldHead(s); if (!o) return ''; addOpinion(o, d, why); return `His opinion of you ${d < 0 ? '−' : '+'}${Math.abs(d)}`; };
const oldAlive = (s: GameState, c: Ctx) => oldHead(s)?.id === String(c.pid);
const oldCtx = (o: Person, rel: string): Ctx => ({ pid: o.id, name: shortName(o), rel });
const bestOf = (p: Person | undefined) => (p ? (['oratory', 'martial', 'intrigue', 'stewardship', 'learning'] as const).reduce((a, b) => (p.stats[b] > p.stats[a] ? b : a)) : 'learning');
const ADVICE: Record<string, string> = {
  oratory: '"You explain too much. When you have won them, sit down. I lost a good case once in the time it took me to say why I had won it."',
  martial: '"See the ground yourself. Not the map, and not the man who has seen it. I sent a man to look at a ford once, and I can tell you his name, and I can tell you where he is buried."',
  intrigue: '"When a man tells you a secret, ask yourself who sent him with it. Then thank him, and look grateful, and find out what he said to the one before you."',
  stewardship: '"Read the accounts from the back. They are honest at the front, because they know that you are fresh. And count the oil yourself, once a year, on a day when no one expects it."',
  learning: '"Read the case they are going to bring against you, and not only yours. I knew a man who could prove anything, and the other side had only to ask him what he would say if he were wrong."',
};
const SCENES = ['pater_consilium', 'pater_sella', 'pater_verbum', 'pater_anulus', 'pater_aeger'] as const;
const doneScenes = (s: GameState) => (s.sflags.oldHeadDone ?? '').split(',').filter(Boolean);
function paterScene(s: GameState, o: Person): string | undefined {
  const did = doneScenes(s);
  const open = SCENES.filter((k) => !did.includes(k) && (k !== 'pater_aeger' || o.health < 60 || age(s, o) >= 70));
  if (!open.length || !s.player.inRome || player(s).exiled || o.exiled) return undefined;
  return pick(s, [...open]);
}
const relNow = (s: GameState, o: Person): string => (player(s).fatherId === o.id ? 'father' : player(s).adoptedBy === o.id ? 'father' : s.people[player(s).fatherId ?? '']?.fatherId === o.id ? 'grandfather' : 'kinsman');

/** Wired into turn.ts after the rotating story hooks: no dice are thrown for a man under fifty-eight whose father has not
 *  handed him the house. */
export function aetasMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  if (!pc.alive) return;
  // the old head is dead and his scene told (or lost): what was between them is over
  if (s.sflags.oldHead && !s.people[s.sflags.oldHead]?.alive && !s.pending.some((p) => p.eventId === 'pater_lectus' || p.eventId === 'pater_procul')) clearOldHead(s);
  const a = age(s, pc);
  const old = oldHead(s);
  /** What must be seen by the street, or said across the breakfast table, waits until he is home. */
  const atHome = s.player.inRome && !pc.exiled;
  if (a < AETAS_FROM && !old) return;
  if (s.pending.some((p) => OLD.test(p.eventId))) { s.flags.aetasAt = now(s); return; }
  if (a >= 60) {
    const top = healthCeiling(s);
    if (pc.health > top) pc.health = Math.max(top, pc.health - 1);
    // what a man hides comes out in its own time: 25% a year
    // (the day is thrown for each month, and the scene waits its turn behind any other scene of old age)
    const hid = infirmities(pc).filter((k) => hiddenInf(s, k));
    if (hid.length && !hid.some((k) => s.flags[`aetHid_${k}`] === 2) && chance(s, HIDE_OUT / 12)) s.flags[`aetHid_${pick(s, hid)}`] = 2;
    const k = hid.find((x) => s.flags[`aetHid_${x}`] === 2);
    if (k && atHome && !s.pending.length && aetasQuiet(s)) {
      delete s.flags[`aetHid_${k}`];
      s.flags.aetasAt = now(s);
      s.pending.push({ eventId: 'aet_patet', ctx: { k } });
      return;
    }
  }
  if (s.pending.length || !aetasQuiet(s)) return;
  const push = (eventId: string, ctx: Ctx) => { s.flags.aetasAt = now(s); s.pending.push({ eventId, ctx }); };
  const h = a >= AETAS_FROM ? waiting(s) : undefined;
  // the day he named has come
  if (s.flags.aetPromise !== undefined && now(s) >= s.flags.aetPromise && atHome) {
    delete s.flags.aetPromise;
    if (h) { push('aet_fides', { hid: h.id, name: shortName(h) }); return; }
  }
  if (!chance(s, 0.09)) return;
  const picks: { w: number; go: () => void }[] = [];
  if (old) { const id = paterScene(s, old); if (id) picks.push({ w: s.flags.oldHeadSeal ? 6 : 4, go: () => { s.sflags.oldHeadDone = [...doneScenes(s), id].join(','); push(id, oldCtx(old, relNow(s, old))); } }); }
  if (a >= 60 && !pc.exiled && s.player.inRome) {
    const reigns = s.princepsId === pc.id; // the crier passes no emperor's door, and no boy shouts at him
    if (!s.flags.aetSixty && a <= 63 && !reigns) picks.push({ w: 20, go: () => { s.flags.aetSixty = 1; push(pc.senator ? 'aet_sexaginta' : 'aet_pons', {}); } });
    const inf = nextInf(s);
    if (inf.length) picks.push({ w: 3, go: () => { const c: Ctx = { k: pick(s, inf) }; c.o = rollOpening(s, `aet_${c.k}`, NEW[String(c.k)], c); push('aet_corpus', c); } });
    if (openInf(s).length) picks.push({ w: 2, go: () => { const c = remarkCtx(s); if (c) push('aet_dictum', c); } });
    if (a >= 62 && (s.flags.aetFirstAt === undefined || now(s) - s.flags.aetFirstAt >= 72)) {
      const high = pc.senator && rankOf(s, pc) >= 3 && s.princepsId !== pc.id;
      const boys = Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.hist && age(s, p) <= 42);
      if (high && boys.length) picks.push({ w: 2, go: () => { s.flags.aetFirstAt = now(s); push('aet_primus', { yid: pick(s, boys).id, q: pick(s, [0, 1, 2]) }); } });
      if (rankOf(s, pc) < 3 && !reigns) picks.push({ w: 2, go: () => { s.flags.aetFirstAt = now(s); push('aet_vicus', { q: pick(s, [0, 1, 2]) }); } });
    }
  }
  if (h && s.player.inRome && !pc.exiled && s.princepsId !== pc.id && s.flags.aetPromise === undefined && partsGiven(s) < 2 // he has the half of it already (gradus.ts)
    && (s.flags.aetPressAt === undefined || now(s) - s.flags.aetPressAt >= PRESS_GAP)) {
    const n = s.flags.aetPressN ?? 0;
    if (n < 3) picks.push({ w: 5, go: () => {
      s.flags.aetPressN = n + 1; s.flags.aetPressAt = now(s);
      const c: Ctx = { hid: h.id, name: shortName(h), st: n, wife: h.spouseId && s.people[h.spouseId]?.alive ? h.spouseId : '' };
      c.o = rollOpening(s, `aet_premit${n}`, PRESS[n], c);
      push('aet_premit', c);
    } });
    else if (h.opinion < 0 && !s.flags.aetGone) picks.push({ w: 5, go: () => { s.flags.aetGone = 1; push('aet_abit', { hid: h.id, name: shortName(h) }); } });
  }
  if (!picks.length) return;
  let r = rand(s) * picks.reduce((t, x) => t + x.w, 0);
  for (const x of picks) { r -= x.w; if (r < 0) { x.go(); return; } }
  picks[picks.length - 1].go();
}

const QUESTION = [
  { q: 'whether the money for the new harbour works is to come out of this year or the next', n: 'the harbour' },
  { q: 'whether the envoys from the East are to be heard before the festival or after it', n: 'the envoys' },
  { q: 'what is to be done about two towns in Campania that have been at blows over a wall', n: 'the wall' },
];
const VICUS = [
  'a wall between two shops has been moved a hand\'s breadth in the night, and each man swears that it was the other',
  'a father has promised one daughter to two bakers, and both have sent bread',
  'a dead man\'s mule is claimed by his widow, his brother, and the man who has been feeding it',
];
const primusOdds = (s: GameState) => clamp(0.35 + stat(player(s), 'oratory') * 0.03, 0.15, 0.9);
const vicusOdds = (s: GameState) => clamp(0.45 + stat(player(s), 'learning') * 0.015 + stat(player(s), 'stewardship') * 0.015, 0.2, 0.9);
const winBack = (s: GameState, o?: Person) => clamp(0.5 + (o?.opinion ?? 0) / 200 + stat(player(s), 'oratory') * 0.01, 0.1, 0.9);

const EV: Record<string, EventDef> = {
  aet_corpus: {
    id: 'aet_corpus', image: '🐍', title: (_s, c) => ({ dim_eyes: 'The Page Moves Away', deaf: 'The Water in the Courtyard', tremor: 'The Cup', short_breath: 'The Stairs', forgetful: 'The Name' } as Record<string, string>)[K(c)],
    text: (s, c) => `${openingText(NEW[K(c)], s, c)}\n\nYou are ${age(s, player(s))}. It will not go away by itself, and there are three things a man can do about that.`,
    options: [
      { label: 'Fight it.', labelFn: (_s, c) => FIGHT[K(c)].label,
        hint: (s, c) => `−${FIGHT_COST} denarii, stress +3; ${pct(fightOdds(s))} that it is held off for four years or more; otherwise it stays, as ${weighs(K(c))}, and everyone knows`,
        blocked: (s) => (s.player.money < FIGHT_COST ? `You need ${FIGHT_COST} denarii.` : null),
        effect: (s, c) => {
          const k = K(c), paid = fx.money(s, -FIGHT_COST), st = fx.stress(s, 3);
          if (fx.roll(s, fightOdds(s))) { s.flags[`aetHeld_${k}`] = now(s); return fx.join(FIGHT[k].good, paid, st); }
          return fx.join(FIGHT[k].bad, takes(s, k), paid, st);
        } },
      { label: 'Hide it.', hint: (_s, c) => `It stays, as ${weighs(K(c))}. No one is told, so no one can refuse you a command for it; but each year ${pct(HIDE_OUT)} that it comes out in public (dignitas −${-HIDE_DIG}). Stress +4`,
        effect: (s, c) => { const k = K(c); const t = takes(s, k); s.flags[`aetHid_${k}`] = 1; return fx.join('You say nothing, and arrange your days so that no one will have to ask. It is astonishing how much of a day that takes', t, fx.stress(s, 4)); } },
      { label: 'Say so, and live with it.', labelFn: (_s, c) => LIVE[K(c)].label, hint: (_s, c) => `It stays, as ${weighs(K(c))}. It is known, and ${LIVE[K(c)].why}; stress −5`,
        effect: (s, c) => { const k = K(c); const t = takes(s, k); if (k === 'dim_eyes') s.flags.aetReader = 1; return fx.join(LIVE[k].gain, t, fx.stress(s, -5)); } },
    ],
  },
  aet_patet: {
    id: 'aet_patet', image: '👁', title: () => 'It Comes Out',
    text: (_s, c) => `${({ dim_eyes: 'You are handed a paper in company and asked to read out the third line. You read out the third line, fluently. The paper, someone says after a moment, is upside down.', deaf: 'You have been nodding at a man for some time. He was asking whether you had heard that his son was dead.', tremor: 'You pour the wine at the altar yourself, before everyone, as you have done for thirty years, and it goes over the priest.', short_breath: 'You climb the steps of the temple beside the others, talking, and at the ninth step you stop talking, and at the twelfth you sit down.', forgetful: 'You rise to speak, and have your opening, and it is a good one; and after it there is nothing at all, like a road that ends at a river. You stand there.', gouty: 'You walk into the Forum on your own two feet, to show that you can, and are carried out of it.' } as Record<string, string>)[String(c.k)] ?? 'What you had been hiding is seen.'}\n\nSo now it is known, and known as a thing you had been hiding.`,
    options: [
      { label: '"Yes. For some time now."', hint: () => `Dignitas −${-HIDE_DIG}; stress −6, because it is over`, effect: (s) => fx.join('You say it to the nearest of them, and he says that his father was the same', fx.dignitas(s, HIDE_DIG), fx.stress(s, -6)) },
      { label: 'Turn it into a joke before they can.', hint: (s) => `Your oratory ${pct(jokeOdds(s))}: they laugh with you (popularity +2, no dignitas lost); otherwise dignitas ${HIDE_DIG - 3 < 0 ? '−' : ''}${Math.abs(HIDE_DIG - 3)}`,
        effect: (s) => (fx.roll(s, jokeOdds(s)) ? fx.join('"At my age," you say, "one is glad to be caught at anything." It goes round Rome by nightfall, and it goes round as yours', fx.popularity(s, 2)) : fx.join('It is a good joke. Your voice does something in the middle of it, and no one laughs', fx.dignitas(s, HIDE_DIG - 3))) },
    ],
  },
  aet_dictum: {
    id: 'aet_dictum', image: '👴', title: (_s, c) => (c.who === 'foe' ? 'He Has Noticed' : c.who === 'home' ? 'They Are Being Kind' : 'What the Street Knows'),
    text: (_s, c) => saidOf(c)(String(c.n ?? 'Philo')),
    options: [
      { label: 'Laugh first, and louder.', hint: (s) => `Your oratory ${pct(jokeOdds(s))}: popularity +${REMARK.win}, dignitas +1; otherwise it falls flat, dignitas −${-REMARK.lose}`,
        effect: (s) => (fx.roll(s, jokeOdds(s)) ? fx.join('You say that you have outlived three physicians who told you to be careful of it, and name them. The laugh is yours', fx.popularity(s, REMARK.win), fx.dignitas(s, 1)) : fx.join('You laugh, and find that you are the only one, and stop', fx.dignitas(s, REMARK.lose))) },
      { label: 'Say nothing.', hint: () => 'Stress +2; nothing else', effect: (s) => fx.join('You look at the wall until it is over. You have become good at walls', fx.stress(s, 2)) },
      { label: 'Go home for a month, and let them wonder.', hint: () => `Health +${REMARK.rest}, stress −4; influence −3`, effect: (s) => fx.join('You sit in the garden with your feet up and see no one you do not like, which is a shorter list than it was', fx.health(s, REMARK.rest), fx.stress(s, -4), fx.influence(s, -3)) },
    ],
  },
  aet_sexaginta: {
    id: 'aet_sexaginta', image: '🏛', title: () => 'No One Has Come for You',
    text: (s) => `The House is meeting, and the crier's boy has gone down your street and past your door. You send after him. He is very polite. By the old custom, he says, a senator past sixty is no longer summoned: he comes if he likes, and no one fines him if he stays in bed. It is an honour. He has it by heart, and you are not the first he has said it to this week.\n\nYou are ${age(s, player(s))}, and your toga is already on.`,
    options: [
      { label: 'Go anyway, and be there before the consul.', labelFn: (s) => (imperialNames(s) ? 'Go anyway, and be there before anyone.' : 'Go anyway, and be there before the consul.'), hint: () => 'Dignitas +4; stress +3', effect: (s) => fx.join('You are in your place when the doors open. Men who meant to be late find you there and look at the time', fx.dignitas(s, 4), fx.stress(s, 3)) },
      { label: 'Go when there is something worth hearing.', hint: () => 'Stress −8; influence −3', effect: (s) => fx.join('You go back to bed in your toga, for the pleasure of it. They manage without you, and you find that you can bear that', fx.stress(s, -8), fx.influence(s, -3)) },
      { label: 'Ask the boy to go on calling, for company.', hint: () => 'Popularity +3 (he will tell everyone)', effect: (s) => fx.join('He comes down your street every time after that, and bangs on the door, and shouts your name and your years. The neighbours look forward to it', fx.popularity(s, 3)) },
    ],
  },
  aet_pons: {
    id: 'aet_pons', image: '👴', title: () => 'Off the Bridge',
    text: (s) => `The boys in your street have found out how old you are. "Sixty!" they shout, all the way to the corner. "Off the bridge with him!" It is the oldest joke in Rome, and no one can tell you what it means: that they once threw the old men into the Tiber, or only that they pushed them off the gangway where the votes were cast. You shouted it yourself, at a man called Statius, who had a stick.\n\nYou are ${age(s, player(s))}.`,
    options: [
      { label: 'Chase them.', hint: () => 'Popularity +4; health −2', effect: (s) => fx.join('You get as far as the fountain. One of them brings you a cup of water, and asks whether it was you that knew Statius', fx.popularity(s, 4), fx.health(s, -2)) },
      { label: 'Get yourself a stick.', hint: () => 'Dignitas +1; stress −4', effect: (s) => fx.join('It is a good stick, with a bronze foot. You find that people wait for a man who has one', fx.dignitas(s, 1), fx.stress(s, -4)) },
    ],
  },
  aet_primus: {
    id: 'aet_primus', image: '🏛', title: () => 'You Are Asked First',
    valid: (s, c) => !!P(s, c.yid)?.alive && player(s).senator && s.player.inRome,
    text: (s, c) => `The question is ${QUESTION[Number(c.q) || 0].q}. The consul runs his eye along the front bench, past men who have held everything you have held and more lately, and stops at you. He asks for your opinion before any other. It is not for your party, and it is not for your money. You are ${age(s, player(s))}, and you were there the last time.\n\nThe House waits while you get up. Behind the benches stands ${P(s, c.yid) ? shortName(P(s, c.yid)!) : 'a young man'}, who has been trying to be heard on ${QUESTION[Number(c.q) || 0].n} since the winter.`,
    options: [
      { label: 'Tell them what happened the last time, all of it.', hint: (s) => `Your oratory ${pct(primusOdds(s))}: dignitas +6, influence +4; otherwise you lose them, dignitas −2`,
        effect: (s) => (fx.roll(s, primusOdds(s)) ? fx.join('You give them the names, the sums, and who was drunk. Nobody coughs. Four men after you say only that they agree with you', fx.dignitas(s, 6), fx.influence(s, 4)) : fx.join('Somewhere in the second year of it the consul begins to look at the shadow on the floor. You had not meant to tell the part about the mules', fx.dignitas(s, -2))) },
      { label: 'Three sentences, and sit down.', hint: () => 'Dignitas +2, stress −1', effect: (s) => fx.join('You say what should be done, what it will cost, and that they will not do it. Then you sit. It is the shortest speech of the day and the only one quoted at dinner', fx.dignitas(s, 2), fx.stress(s, -1)) },
      { label: 'Give your turn to the young man behind the benches.', hint: (s, c) => `${P(s, c.yid) ? shortName(P(s, c.yid)!) : 'His'}: opinion of you +20, his house +6; dignitas −1`,
        effect: (s, c) => { const y = P(s, c.yid)!; addOpinion(y, 20, 'You gave him your turn to speak'); addRelation(s, y.familyId, 6); return fx.join(`"I know what I think," you say. "I should like to know what he does." ${shortName(y)} goes white, and then he is rather good. His opinion +20, his house +6`, fx.dignitas(s, -1)); } },
    ],
  },
  aet_vicus: {
    id: 'aet_vicus', image: '⚖', title: () => 'Ask the Old Man',
    text: (s, c) => `They have been shouting in the street since breakfast, and now they are at your door, both sides of it: ${VICUS[Number(c.q) || 0]}. Nobody wants to go to law, which costs money and takes until spring. "Ask the old man," somebody said, and it seems that you are the old man. You are ${age(s, player(s))}. They have brought you a chair, your own, from inside.`,
    options: [
      { label: 'Hear them both, and judge it.', hint: (s) => `Learning and stewardship ${pct(vicusOdds(s))}: clients +5, popularity +3; otherwise popularity −2`,
        effect: (s) => (fx.roll(s, vicusOdds(s)) ? fx.join('You ask each of them one question, and make them answer it in front of the other. It is over by noon. They carry the chair back in', fx.clients(s, 5), fx.popularity(s, 3)) : fx.join('You find for the one who shouts less. By evening it is known why he shouted less', fx.popularity(s, -2))) },
      { label: 'Tell them about the time your father was asked the same thing.', labelFn: (s) => `Tell them about the time your ${isFreedman(s) ? 'old master' : 'father'} was asked the same thing${newToRome(s) && !isFreedman(s) ? ', in the village' : ''}.`, hint: () => 'Popularity +1, stress −3; nothing is settled', effect: (s) => fx.join('It is a long story with a dog in it. By the end they have forgotten what they came for, or have at any rate gone home', fx.popularity(s, 1), fx.stress(s, -3)) },
      { label: 'Shut the door.', hint: () => 'Stress −1', effect: (s) => fx.join('You shut the door. They have still got your chair', fx.stress(s, -1)) },
    ],
  },
  aet_premit: {
    id: 'aet_premit', image: '🚪', arc: { id: 'aetas', stage: 1, of: 3 }, title: (s, c) => ['What He Is Waiting For', hasDoor(s, c) ? 'Three Rooms' : openingIndex(PRESS[1], s, c) === 0 ? 'The Keys of One Cupboard' : 'What He Has of His Own', kept(s) && openingIndex(PRESS[2], s, c) === 0 ? 'Voices in the Garden' : 'Whose Door They Come To'][stage(c)],
    valid: (s, c) => !!heirOf(s, c),
    text: (s, c) => { const h = heirOf(s, c); return `${openingText(PRESS[stage(c)], s, c)}\n\nIn law he is in your power until you die, and ${hasDoor(s, c) ? 'the three rooms are as much yours as this house is' : 'owns nothing that is not yours'}. You are ${age(s, player(s))}. ${h && h.opinion < 0 ? 'He does not love you as he did.' : h && h.opinion >= 40 ? 'He has asked it without raising his voice.' : 'He is trying to be fair about it.'} His opinion of you is ${h ? (h.opinion < 0 ? `−${-Math.round(h.opinion)}` : Math.round(h.opinion)) : 0}.`; },
    options: [
      { label: '"When I am carried out of it, and not before."', hint: () => `His opinion of you −${-REFUSE}; he will ask again, up to three times. The house stays yours`,
        effect: (s, c) => { const h = heirOf(s, c)!; const told = (s.sflags.aetMemo ?? '').split(',').filter((k) => k === 'refused').length; memo(s, 'refused'); return fx.join(['You tell him about old Appius, who was blind and could not be led across a room, and who ruled four grown sons and all their wives from his chair. He says that he has heard about old Appius', 'You begin on old Appius. He finishes it for you, the chair and the four sons and all their wives, and waits to see if there is anything else', 'You open your mouth, and he says, "Not Appius," and you shut it again. That was the whole of the argument'][Math.min(2, told)], refuse(h, REFUSE, 'You would not let go of the house')); } },
      { label: 'Give him something of his own, now.', hint: (s) => `−${fmtMoney(ownPrice(s))} denarii: a small house with his own door; his opinion of you +18, and he will not ask again for five years`,
        blocked: (s, c) => (hasDoor(s, c) ? 'He has a door of his own already.' : s.player.money < ownPrice(s) ? `You need ${fmtMoney(ownPrice(s))} denarii.` : null),
        effect: (s, c) => { const h = heirOf(s, c)!; const paid = fx.money(s, -ownPrice(s)); s.flags.aetPressAt = now(s) + 36; memo(s, 'door'); s.sflags.aetDoor = h.id; return fx.join('Three rooms over a courtyard, with a door on the street. He has a man put on it at once, to open it', paid, refuse(h, 18, 'You gave him a door of his own')); } },
      { label: 'Name a day: two years from now.', hint: () => `His opinion of you +10; the day will come, and to break your word then costs ${-BREAK} of it`,
        effect: (s, c) => { const h = heirOf(s, c)!; s.flags.aetPromise = now(s) + PROMISE_MONTHS; delete s.flags.aetPutOff; memo(s, 'promised'); return fx.join('You name the day. He asks you to say it again, and goes away, and you hear him say it to someone', refuse(h, 10, 'You named a day')); } },
      handOption('Take the keys off your belt, and give them to him.', (s) => memo(s, 'asked')),
    ],
  },
  aet_fides: {
    id: 'aet_fides', image: '🤝', arc: { id: 'aetas', stage: 2, of: 3 }, title: () => 'The Day You Named',
    valid: (s, c) => !!heirOf(s, c),
    text: (s, c) => `${s.flags.aetPutOff ? `A year ago you asked ${c.name || 'your son'} for one year more, and he gave it to you, and this is the end of it. He has not mentioned it. He has not had his hair cut this time.` : `Two years ago you named a day to ${c.name || 'your son'}, and this is the day. He has not mentioned it. He has had his hair cut.`} At breakfast the steward puts the keys beside your plate, where they always lie, and no one in the room looks at them.\n\nYou are ${age(s, player(s))}, and you had thought that you would be older by now.`,
    options: [
      handOption('Push them across the table.', (s) => memo(s, 'kept')),
      { label: 'Ask him for one year more.', hint: () => 'His opinion of you −10; the day is a year off, and there is no asking twice', blocked: (s) => (s.flags.aetPutOff ? 'You have had your year. There is no asking twice.' : null), effect: (s, c) => { const h = heirOf(s, c)!; s.flags.aetPromise = now(s) + 12; s.flags.aetPutOff = 1; return fx.join('"One year," he says, as if it were a coin he had bitten. He goes out by the kitchen', refuse(h, -10, 'You put off the day you had named')); } },
      { label: 'Hang them on your belt, and ask for the bread.', hint: () => `His opinion of you −${-BREAK}. The house stays yours`, effect: (s, c) => { const h = heirOf(s, c)!; memo(s, 'broke'); return fx.join('He passes you the bread', refuse(h, BREAK, 'You broke your word about the house')); } },
    ],
  },
  aet_abit: {
    id: 'aet_abit', image: '🚪', arc: { id: 'aetas', stage: 2, of: 3 }, title: (_s, c) => `${c.name || 'Your Son'} Has Gone`,
    valid: (s, c) => !!heirOf(s, c),
    text: (s, c) => `There is a cart at the side door, and it is nearly full. ${c.name || 'Your son'} ${hasDoor(s, c) ? 'has come for the last of what he left with you, and has put the key of his three rooms on your table. He has taken others, from a friend on the other side of the river, where nobody can tell him who pays for the door' : 'has taken three rooms from a friend on the other side of the river'}. He is still your heir, he says, and still in your power, and he will come on the first of the month as a son should. He has taken his books, and the small bronze boat that you gave him when he was six.\n\nIt will be all over Rome tomorrow whose fault it is, and Rome will be divided.`,
    options: [
      { label: 'Let him go.', hint: () => 'House prestige −3; stress +4', effect: (s) => { s.families[s.playerFamilyId].prestige -= 3; memo(s, 'left'); return fx.join('You stand at the window until the cart is round the corner. The house has never been so quiet. House prestige −3', fx.stress(s, 4)); } },
      { label: 'Go down to the cart, and take hold of the boat.', hint: () => 'His opinion of you +20; dignitas −2, in front of the whole street', effect: (s, c) => { const h = heirOf(s, c)!; memo(s, 'cart'); return fx.join('You cannot think of anything to say, so you hold the boat. After a while he sits down on the tail of the cart, and you sit down next to him. The carter goes for a drink', refuse(h, 20, 'You came down to the cart'), fx.dignitas(s, -2)); } },
      handOption('Go down to the cart, and put the keys in it.', (s) => memo(s, 'cart')),
    ],
  },
  // —— the player is the son from here ——
  pater_claves: {
    id: 'pater_claves', image: '🚪', arc: { id: 'aetas', stage: 3, of: 3 }, title: () => 'The Keys',
    text: (s, c) => {
      const me = player(s), ar = (a: unknown, b: unknown) => (Number(a) === Number(b) ? `${Number(b)}` : `${Number(a)} → ${Number(b)}`);
      return `You are ${shortName(me)}, ${age(s, me)}, and the keys are heavier than you had thought. ${oldName(s, c)} has said it before the household, and the household has looked from him to you and back, and somebody at the rear has begun to cry. ${Number(c.seal) ? 'He has kept the ring. "For letters," he says. "To people you do not know."' : 'He has given you the ring as well. There is a white band on his finger where it was.'}\n\nYour ${relOf(c)} lives. He will have his own rooms, and his place at the table, and his opinions. In law it is all still his, and you both know it, and neither of you will ever mention it.\n\nWhat passes to you: ${fmtMoney(Number(c.inherit) || 0)} denarii; clients ${ar(c.cliB ?? 0, c.cliA ?? 0)}; influence ${ar(c.infB ?? 0, c.infA ?? 0)}; popularity ${ar(c.popB ?? 0, c.popA ?? 0)}. His name and his honours stay with him.`;
    },
    options: [
      { label: 'Kiss his hand, and have his chair put next to yours.', hint: () => `His opinion of you +15; he will sit in the hall each morning, and be greeted first (clients +4, dignitas −1)`,
        effect: (s) => { addMemo(s, 'chair'); return fx.join('The clients greet him first, and then you, and by the end of the month they are no longer sure which of you they came to see. They come, though', oldOp(s, 15, 'You put his chair next to yours'), fx.clients(s, 4), fx.dignitas(s, -1)); } },
      { label: 'Thank him, and send for the accounts.', hint: () => 'Influence +4; his opinion −5', effect: (s) => { addMemo(s, 'accounts'); return fx.join('You read until the lamps are lit. He looks in twice. The second time he says "The oil," and goes away again, and he is right about the oil', fx.influence(s, 4), oldOp(s, -5, 'You sent for the accounts that same day')); } },
      { label: 'Give a dinner for him, and make the whole house say what he has done.', hint: () => '−1,500 denarii; his opinion +10, popularity +3', blocked: (s) => (s.player.money < 1500 ? 'You need 1,500 denarii.' : null),
        effect: (s) => { addMemo(s, 'dinner'); return fx.join('It goes on until the third watch. He corrects them on the dates', fx.money(s, -1500), oldOp(s, 10, 'You gave a dinner for him'), fx.popularity(s, 3)); } },
    ],
  },
  pater_consilium: {
    id: 'pater_consilium', image: '👴', title: () => 'He Has Been Thinking',
    valid: oldAlive,
    text: (s, c) => { const o = oldHead(s); return `Your ${relOf(c)} ${oldName(s, c)}, ${o ? age(s, o) : 70}, comes into your study without knocking, because for thirty years it was his. He has been thinking about how you do things. He sits down in the visitor's chair, and looks at it, as if he had never seen it from this side.\n\n${ADVICE[bestOf(o)]}`; },
    options: [
      { label: 'Put down the pen, and ask him for the rest of it.', hint: (s) => `Your ${STAT_NAMES[bestOf(oldHead(s))].toLowerCase()} +1; his opinion +10; stress +2 (it takes until midnight)`,
        effect: (s) => { addMemo(s, 'heard'); return fx.join('There is a great deal more of it, and about a third is worth having, and he does not know which third', fx.improve(s, bestOf(oldHead(s))), oldOp(s, 10, 'You asked him for the rest of it'), fx.stress(s, 2)); } },
      { label: '"Yes, father." Go on writing.', labelFn: (_s, c) => `"Yes, ${relOf(c)}." Go on writing.`, hint: () => 'His opinion −6; stress −1', effect: (s) => { addMemo(s, 'unheard'); return fx.join('He sits a little longer. "I used to do that," he says, "to mine"', oldOp(s, -6, 'You went on writing'), fx.stress(s, -1)); } },
    ],
  },
  pater_sella: {
    id: 'pater_sella', image: '🪑', title: () => 'Someone Is in Your Chair',
    valid: oldAlive,
    text: (s, c) => `${s.player.clients >= 10 ? 'You come down to the morning hall and it is half empty.' : 'You come down in the morning, and there have been callers.'} ${oldName(s, c)} has been up since before it was light. He is in your chair. He has seen ${s.player.clients >= 60 ? 'thirty of your clients' : s.player.clients >= 10 ? 'half of your clients' : 'everyone who came to your door'} already, and has lent one of them money, promised another your vote, and told a third to his face that he was a thief, which is true, and which you had been keeping for later.\n\n"You were asleep," says your ${relOf(c)}.`,
    options: [
      { label: 'Let him have the mornings.', hint: () => 'Clients +6, his opinion +12, stress −3; influence −6, because it is his word they carry away', effect: (s) => { addMemo(s, 'mornings'); return fx.join('He is good at it. He knows whose mother is ill. You sleep until the second hour, like a man with no cares, and are spoken of accordingly', fx.clients(s, 6), oldOp(s, 12, 'You let him have the mornings'), fx.stress(s, -3), fx.influence(s, -6)); } },
      { label: 'Sit down beside him, and make it a rule: he speaks, you decide.', hint: (s) => `Your oratory and his goodwill ${pct(winBack(s, oldHead(s)))}: he keeps to it (clients +4, influence +2, his opinion +4); otherwise he agrees, and does as he likes (influence −3)`,
        effect: (s) => (fx.roll(s, winBack(s, oldHead(s))) ? (addMemo(s, 'beside'), fx.join('He looks at you for some time. "All right," he says. "But I sit on the right"', fx.clients(s, 4), fx.influence(s, 2), oldOp(s, 4))) : fx.join('"Of course," he says, and tells the next man that you will be paying for his roof', fx.influence(s, -3))) },
      { label: 'Lift him out of it, before everyone.', hint: () => 'Influence +6; his opinion −20, dignitas −3', effect: (s) => { addMemo(s, 'lifted'); return fx.join('You do it with your hand under his arm, quite gently. He weighs nothing. No one in the hall ever mistakes the chair again', fx.influence(s, 6), oldOp(s, -20, 'You lifted him out of the chair before the clients'), fx.dignitas(s, -3)); } },
    ],
  },
  pater_verbum: {
    id: 'pater_verbum', image: '🗣', title: () => 'Not in My Day',
    valid: oldAlive,
    text: (s, c) => (oldHead(s)?.senator && player(s).senator
      ? `You have spoken in the House, and spoken well, and are about to sit down, when someone gets up at the end of the front bench, slowly, with a hand on the man next to him. It is ${oldName(s, c)}. He has not been to the House since the spring. He would only like to say, says your ${relOf(c)}, that he does not agree with a word of it.\n\nThe benches are delighted.`
      : `You have settled a thing with a neighbour, and shaken hands on it, and all the street has seen it. Now the neighbour is back. Your ${relOf(c)}, ${oldName(s, c)}, has been round to see him, and has told him that the house never agreed to it, and that the hand he shook was a boy's.\n\nThe street is delighted.`),
    options: [
      { label: 'Give way to him, in front of them all.', hint: () => 'His opinion +15; popularity +2 (a good son); influence −4', effect: (s, c) => { addMemo(s, 'gaveway'); return fx.join(`"My ${relOf(c)} has been right before," you say. "I was there for some of it." He sits down as if he had been handed something hot`, oldOp(s, 15, 'You gave way to him in public'), fx.popularity(s, 2), fx.influence(s, -4)); } },
      { label: 'Answer him as you would any other man.', hint: (s) => `Your oratory ${pct(primusOdds(s))}: dignitas +5, and he is secretly pleased (opinion +3); otherwise he takes you to pieces, dignitas −4`,
        effect: (s) => (fx.roll(s, primusOdds(s)) ? (addMemo(s, 'answered'), fx.join('You take his three points in order. At the third he starts to smile, and turns it into a cough. "He had that from me," he says to the man next to him, not very quietly', fx.dignitas(s, 5), oldOp(s, 3))) : fx.join('He has been doing this since before you were born, and he taught you your opening', fx.dignitas(s, -4))) },
      { label: 'Have him taken home. He is tired.', hint: () => 'His opinion −15; stress +3; the thing goes your way (influence +3)', effect: (s) => { addMemo(s, 'senthome'); return fx.join('Two of the slaves take an arm each. He goes without a word, and looks back once, at the door', oldOp(s, -15, 'You had him taken home'), fx.stress(s, 3), fx.influence(s, 3)); } },
    ],
  },
  pater_anulus: {
    id: 'pater_anulus', image: '💍', title: () => 'The Ring',
    valid: oldAlive,
    text: (s, c) => (s.flags.oldHeadSeal
      ? `A letter has gone out of the house that you never saw. It is a good letter. It accepts, in the old style, an invitation that you had refused, and it is sealed with the ring that ${oldName(s, c)} kept. "They were friends of mine," says your ${relOf(c)}. "I thought it was a slip."\n\nHe is turning the ring on his finger. It is very loose.`
      : `You find ${oldName(s, c)} in your study in the dark, at the desk, with his hand flat on it. "I only wanted to see it for a moment," says your ${relOf(c)}. He means the ring. He wore it for longer than you have been alive, and he keeps reaching for it, he says, the way one feels for a step that is not there.`),
    options: [
      { label: 'Let him wear it in the house.', hint: () => 'His opinion +15, stress −2; now and then a letter goes out that you never saw (influence −3)', effect: (s) => { addMemo(s, 'lent'); return fx.join('He wears it at dinner, and gives it back to you at the door of his room, every night, like a boy with a toy', oldOp(s, 15, 'You let him wear the ring'), fx.stress(s, -2), fx.influence(s, -3)); } },
      { label: 'Have a copy cut for him, in glass.', hint: () => '−200 denarii; his opinion +6', blocked: (s) => (s.player.money < 200 ? 'You need 200 denarii.' : null), effect: (s) => { addMemo(s, 'glass'); return fx.join('He knows that it is glass. He seals the kitchen accounts with it, and nobody tells him that they had been paid', fx.money(s, -200), oldOp(s, 6)); } },
      { label: 'Tell him that there is one ring, and one hand.', hint: () => 'Influence +4; his opinion −12', effect: (s) => { addMemo(s, 'onehand'); if (s.flags.oldHeadSeal) delete s.flags.oldHeadSeal; return fx.join('"Yes," he says. "That is what I told my brother"', fx.influence(s, 4), oldOp(s, -12, 'You told him there was one hand')); } },
    ],
  },
  pater_aeger: {
    id: 'pater_aeger', image: '🛏', title: () => 'A Bad Winter',
    valid: oldAlive,
    text: (s, c) => `${oldName(s, c)} has been in bed since the new moon. It is nothing, he says. The physician says that it is a number of things, none of them large. Your ${relOf(c)} has asked for you twice today, and both times when you came he wanted to know whether the shutters had been painted. They were painted when you were four. He did one of them himself, he says, with you on his shoulders, and you held the pot.`,
    options: [
      { label: 'Sit with him through it.', hint: () => 'His health +8, his opinion +20; stress +5, influence −3', effect: (s) => { const o = oldHead(s); if (o) o.health = Math.min(90, o.health + 8); addMemo(s, 'sat'); return fx.join('It is eleven nights. You learn the name of a girl who was not your mother, and what he paid for the house, and that he was afraid the whole time. His health +8', oldOp(s, 20, 'You sat with him through the winter'), fx.stress(s, 5), fx.influence(s, -3)); } },
      { label: 'Send him to the sea, with the good physician.', hint: () => '−2,000 denarii; his health +12, his opinion +5', blocked: (s) => (s.player.money < 2000 ? 'You need 2,000 denarii.' : null), effect: (s) => { const o = oldHead(s); if (o) o.health = Math.min(90, o.health + 12); addMemo(s, 'sea'); return fx.join('He writes every week to say that the food is bad and that he has walked as far as the mole. His health +12', fx.money(s, -2000), oldOp(s, 5)); } },
      { label: 'You have a house to run. Look in when you can.', hint: () => 'Influence +2; his opinion −8', effect: (s) => { addMemo(s, 'busy'); return fx.join('You look in when you can. He tells you that he quite understands, and he does, and that is the worst of it', fx.influence(s, 2), oldOp(s, -8, 'You looked in when you could')); } },
    ],
  },
  pater_lectus: {
    id: 'pater_lectus', image: '🕯', title: (_s, c) => `The Deathbed of ${c.name || 'the Old Man'}`,
    text: (s, c) => `They send for you in the last watch of the night. ${c.name || 'The old man'} is ${c.age || 'very old'}, and small in the bed, and quite clear.${!s.player.inRome ? ' You are a long way off, and what follows you have from the people who were in the room.' : ''}\n\n${remembered(s, c)}\n\n${s.player.inRome ? `Your hand is in his. Before it is light he asks for one thing more: that you tell him, as one head of the house to another, how it has been.` : 'He left you a question, with the steward, who has written it down: how has it been, being the head of the house?'}`,
    options: [
      { label: '"Lighter, with you in it."', labelFn: (s) => (s.player.inRome ? '"Lighter, with you in it."' : 'Write it, to be read at the tomb: "Lighter, with you in it."'), hint: () => 'Popularity +3, stress −8', effect: (s) => done(s, !s.player.inRome ? fx.join('They write back that it was read out to him, and that the wind took half of it, and that people have been repeating the other half', fx.popularity(s, 3), fx.stress(s, -8)) : fx.join('"That is not true," he says, and is so pleased that he dies of it, more or less, about an hour later, holding on to your thumb', fx.popularity(s, 3), fx.stress(s, -8))) },
      { label: '"You could have given it to me sooner."', labelFn: (s) => (s.player.inRome ? '"You could have given it to me sooner."' : 'Say it aloud, where you are: "You could have given it to me sooner."'), hint: () => 'Influence +4, stress −4', effect: (s) => done(s, !s.player.inRome ? fx.join('There is nobody to hear it but the man who brought the letter, and he looks at his feet. You can hear quite well what the answer would have been', fx.influence(s, 4), fx.stress(s, -4)) : fx.join('"I know," he says. "So could mine." You both laugh, and he does not get his breath back', fx.influence(s, 4), fx.stress(s, -4))) },
      { label: 'Say nothing, and catch his last breath, as a son should.', labelFn: (s, c) => (s.player.inRome ? `Say nothing, and catch his last breath, as ${relOf(c) === 'grandfather' ? 'a grandson' : /father/.test(relOf(c)) ? 'a son' : 'the next of kin'} should.` : 'Give no answer, and have the last things done in your name.'), hint: () => 'Dignitas +5, stress +3', effect: (s) => done(s, !s.player.inRome ? fx.join('The steward closed his eyes for you, and called him three times by his name, and writes that he did not answer. You read that line again', fx.dignitas(s, 5), fx.stress(s, 3)) : fx.join('You put your mouth to his and take the breath that he is not going to use. Then you close his eyes, and call him three times by his name, and he does not answer', fx.dignitas(s, 5), fx.stress(s, 3))) },
    ],
  },
};

function done(s: GameState, out: string): string { clearOldHead(s); return out; }

const REMEMBER: Record<string, string> = {
  outlived: '"I gave it to him," he says, "and he went first. No one told me that could happen." He looks at you as if you were a coin that he had found in an old coat.',
  refused: '"The first time you asked me," he says, "I told you about old Appius. I had been afraid of that conversation for a year. It was all I could think of."',
  promised: '"I named you a day. Do you remember? I used to count them. I dare say that you did too."',
  kept: '"I pushed them across the table," he says, "and you had had your hair cut. I nearly could not, for looking at it."',
  broke: '"I broke my word to you once," he says, "over the bread. You passed it to me. I have had better men than you shout at me and minded less."',
  door: '"You had that door on the street," he says. "I walked past it, some evenings. It was a good door."',
  cart: '"I still have the boat," he says. "You can have it back now."',
  left: '"I watched you to the corner," he says. "I ought to have come down."',
  asked: '"You asked, and I gave it to you, and you looked as if I had hit you."',
  chair: '"You put my chair next to yours. I want you to know that I noticed that."',
  accounts: '"You sent for the accounts the same day. I was so angry. I would have done it myself."',
  dinner: '"That was a good dinner. They had the dates wrong."',
  heard: '"You used to let me talk. Some of it was all right, I think."',
  unheard: '"You went on writing," he says, but not as if it mattered.',
  mornings: '"They gave me back the mornings. I was nobody after the fifth hour, but I had the mornings."',
  beside: '"I sat on the right," he says. "That was in the terms."',
  lifted: '"You lifted me out of it," he says. "I had been wondering how long you would let me sit there. I would have liked it to be longer."',
  gaveway: '"You gave way to me, in front of all of them. I was wrong, you know. I looked it up."',
  answered: '"You had me on the third point," he says. "I taught you that."',
  senthome: '"They took me by the arms." He does not finish that one.',
  lent: '"Here," he says, and it is the ring, from the hand under the blanket. He had not given it back last night. "I forgot," he says. He had not forgotten.',
  glass: 'He gives you the glass ring, and closes your hand on it. "Have it reset," he says.',
  onehand: '"One ring," he says, "and one hand. You were right. I never said that you were right."',
  sat: '"You had the winter with me," he says. "I would not have asked."',
  sea: '"The food was bad," he says. "I went as far as the mole."',
  busy: '"You had a house to run," he says. "So had I. I never went in to mine at all."',
  seal: 'He is working at the ring. "I should have given you this with the rest. I wanted there to be something that you had to come and ask me for."',
  ring: '',
};
/** The heaviest of what was between them, at most three, in the order that it happened. */
function remembered(s: GameState, _c: Ctx): string {
  const WEIGHT = ['outlived', 'broke', 'lifted', 'cart', 'left', 'refused', 'sat', 'kept', 'senthome', 'gaveway', 'lent', 'seal', 'onehand', 'busy', 'mornings', 'glass', 'chair', 'beside', 'answered', 'asked', 'heard', 'dinner', 'unheard', 'accounts', 'door', 'sea', 'promised'];
  const all = memoOf(s).filter((k) => REMEMBER[k]);
  const top = [...all].sort((a, b) => WEIGHT.indexOf(a) - WEIGHT.indexOf(b)).slice(0, 3);
  const lines = all.filter((k) => top.includes(k)).map((k) => REMEMBER[k]);
  return lines.length ? lines.join('\n\n') : '"It was a good house," he says. "I had it from my father. I did not lose much of it."';
}

Object.assign(EVENTS, EV);

DECISIONS.push({
  id: 'hand_over', name: 'Hand the House to Your Heir', group: 'major',
  desc: 'You are still alive, and he is a grown man. In law he is in your power until you die; but you can give him the running of everything as his own, the morning hall and your word to the clients, and live on in the house. You play on as your heir, with his father at the table.',
  gate: { minAge: HAND_AGE },
  shown: (s) => { const h = currentHeir(s); return !!h && h.id !== s.sflags.oldHead && age(s, h) >= 16; },
  reqs: (s) => { const why = handBar(s, true); return [{ label: why ?? 'Your heir is of age, and you hold nothing for Rome', ok: !why }]; },
  arg: { kind: 'route', label: 'On what terms?', options: (s) => { const h = currentHeir(s); const n = h ? shortName(h) : 'your heir'; return [
    { value: 'all', label: 'Everything, and the ring', detail: `${n} starts with 60% of your influence and popularity, 90% of your clients and 70% of your standing with the parties. The old man thinks the better of him for being trusted (+10).` },
    { value: 'seal', label: 'Everything but the ring', detail: `${n} starts with ${pct(SEAL_KEPT)} of your influence, because letters still go out under the old man's seal; the rest is the same. He will meddle more.` },
  ]; } },
  run: (s, arg) => handHouse(s, arg === 'seal', true),
});
