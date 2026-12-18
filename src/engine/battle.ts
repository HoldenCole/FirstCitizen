// A general's battle in three scenes, in one month: the ground (where your scouts let you choose it),
// the deployment (your tactic against the enemy's way of war, on that ground), and the crisis of the day
// (the reserve, your own sword, a legate's flank march, or the drill). Every option shows its odds.
import type { GameState, War } from './types';
import { EVENTS, type EventDef } from './events';
import { battleOdds, endWar, fightBattle, TACTICS, warKind, type Tactic } from './military';
import { avgVeterans, ensureRoster } from './campaign';
import { GROUND_IDS, GROUNDS, KINDS, enemyGround, type Ground } from '../data/warfare';
import { PROVINCES } from '../data/world';
import { chance, clamp, rand, shuffle } from './rng';
import { addOpinion, shortName, stat } from './util';
import { addBond } from './bonds';
import { playerDies } from './family';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const TACTIC_IDS: Tactic[] = ['aggressive', 'steady', 'cautious'];
const warOf = (s: GameState): War | undefined => s.world.wars.find((w) => w.id === s.player.command?.war);
const bat = (s: GameState) => s.player.command?.battle;

/** Your scouts find ground to fight on: none if you have not advanced (the enemy chooses), two, or three deep in his country. */
export function offerGrounds(s: GameState): string[] {
  const cmd = s.player.command!;
  const kind = warKind(warOf(s));
  const advance = cmd.campaign?.advance ?? 0;
  if (advance < 20) return [enemyGround(kind)];
  return shuffle(s, [...GROUND_IDS]).slice(0, advance >= 50 ? 3 : 2);
}

/** Begin a battle: called by the Seek Battle action. */
export function beginBattle(s: GameState): void {
  const cmd = s.player.command!;
  cmd.battle = { grounds: offerGrounds(s) };
  s.pending.push({ eventId: 'battle', ctx: {} });
}

const bestTactic = (s: GameState, g?: Ground): [Tactic, number] =>
  TACTIC_IDS.map((t) => [t, battleOdds(s, t, g)] as [Tactic, number]).reduce((a, b) => (b[1] > a[1] ? b : a));

/** The legate who could take the flank march: your best soldier on the staff. */
function flankLegate(s: GameState) {
  const all = (s.player.command?.staff ?? []).map((id) => s.people[id]).filter((p) => p?.alive);
  // a legate promised the chance to redeem himself (engine/legates.ts) takes the flank
  return all.find((p) => p!.id === s.sflags.legateRedeem) ?? all.sort((a, b) => stat(b!, 'martial') - stat(a!, 'martial'))[0];
}
const flankOdds = (s: GameState) => { const l = flankLegate(s); return l ? clamp(0.3 + stat(l, 'martial') * 0.04 + (l.id === s.sflags.legateRedeem ? 0.1 : 0), 0.2, 0.95) : 0; };
const drillEdge = (s: GameState) => clamp((avgVeterans(s.player.command!) - 50) / 400, -0.06, 0.12);
/** The man who stood over you when you fell: by custom the saved man crowned his saviour with oak (the corona civica)
 *  and honoured him for life as a father (Polybius 6.39). A debt of gratia that is never quite repaid. */
function civica(s: GameState): string {
  const pool = (s.player.command?.staff ?? []).map((id) => s.people[id]).filter((p) => p?.alive && p.id !== s.playerId);
  const l = pool.length ? pool[Math.floor(rand(s) * pool.length)] : undefined;
  if (!l) return 'A centurion you never learn the name of drags you clear';
  addBond(s, 'gratia', l.id, 'he stood over you with his shield when you fell, and wore the oak crown for it');
  addOpinion(l, 15, 'He saved your life in battle');
  return `${shortName(l)} stands over you with his shield until the line closes. By custom you crown him with oak, and you owe him for your life (gratia)`;
}
const LEAD_DEATH = 0.15; // if the day is lost with you in the front rank

function crisisOdds(s: GameState, extra: number): number {
  const b = bat(s)!;
  return battleOdds(s, b.tactic as Tactic, b.ground as Ground, extra);
}

/** The verdict of the field, with a line for the ground and the enemy. */
function decide(s: GameState, extra: number, line: string): { won: boolean; text: string } {
  const b = bat(s)!;
  const war = warOf(s)!;
  const kind = warKind(war);
  const r = fightBattle(s, b.tactic as Tactic, extra);
  const scene = r.won
    ? { host: 'The war-host breaks all at once, as such hosts do, and the slaughter in the rout is worse than the battle.', horse: 'Caught at last where they cannot ride away, their horsemen are cut down or scattered.', phalanx: 'Once the pikes are disordered the legionaries are in among them with the sword, and the phalanx dies where it stands.', raiders: 'This time they cannot slip away: their bands are caught and broken.' }[kind]
    : { host: 'The rush carries all before it, and your line is swept back over its own camp.', horse: 'Riders are everywhere, and the retreat becomes a running fight back to the camp.', phalanx: 'The hedge of pikes pushes on and on until your line comes apart.', raiders: 'Your cohorts are scattered among the rocks, and each is fought alone.' }[kind];
  return { won: r.won, text: fx.join(line, scene, r.text) };
}

const EV: Record<string, EventDef> = {
  // your war cannot end on battles alone: a stronghold, or terms (engine/military.ts monthlyWars)
  enemy_envoys: {
    id: 'enemy_envoys', image: '🕊',
    valid: (s, c) => !!s.world.wars.find((x) => x.id === String(c.war)) && s.player.command?.war === String(c.war),
    title: (s, c) => `Envoys from ${s.world.wars.find((w) => w.id === String(c.war))?.name ?? 'the Enemy'}`,
    text: (s, c) => { const w = s.world.wars.find((x) => x.id === String(c.war)); return `Men with olive branches come to your camp: envoys of ${w?.name ?? 'the enemy'}. They have lost ${s.player.command?.campaign?.wins ?? 0} battles to you, and they ask on what terms Rome will have peace.\n\nA treaty ends the war now. Otherwise it goes on until you take one of their strongholds.`; },
    options: [
      { label: 'Grant them terms: tribute, hostages and their arms.', hint: () => 'The war ends now, won: dignitas +6 (a treaty is less glorious than a surrender, +15)',
        effect: (s, c) => { const w = s.world.wars.find((x) => x.id === String(c.war)); if (!w) return 'They have gone.'; endWar(s, w, true); return fx.join(`The treaty is sworn over a slaughtered pig, in the old way. ${w.name} are at peace with Rome.`, fx.dignitas(s, 6)); } },
      { label: 'Demand their surrender into the faith of the Roman people.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 9))}: they give themselves up and the war is won (dignitas +15); otherwise they go home to fight on, stronger (enemy strength +6)`,
        effect: (s, c) => {
          const w = s.world.wars.find((x) => x.id === String(c.war));
          if (!w) return 'They have gone.';
          if (fx.roll(s, fx.checkChance(s, 'martial', 9))) { endWar(s, w, true); return fx.join('Their chiefs come to your tribunal and lay their swords at your feet: deditio, unconditional surrender.', fx.dignitas(s, 15)); }
          w.enemyStrength = Math.min(100, w.enemyStrength + 6);
          return 'They will not give themselves up to be sold. The envoys go home, and the war goes on. (Enemy strength +6)';
        } },
      { label: 'Send them away: Rome does not treat with an enemy in arms.', hint: () => 'Legion loyalty +3; take a stronghold to end it',
        effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty + 3, 0, 100); return 'The men cheer. They want the plunder of a sack, not a treaty. (Loyalty +3)'; } },
    ],
  },
  battle: {
    id: 'battle', image: '🗺',
    valid: (s) => !!warOf(s) && !!bat(s),
    title: (s) => `Battle against ${warOf(s)?.name ?? 'the enemy'}: the Ground`,
    text: (s) => {
      const cmd = s.player.command!;
      const war = warOf(s)!;
      const kind = KINDS[warKind(war)];
      const b = bat(s)!;
      const forced = b.grounds.length === 1 && (cmd.campaign?.advance ?? 0) < 20;
      const stall = !war.hist && !war.stronghold && war.progress >= 80 ? '\n\nBattles alone will not finish this war now: take one of their strongholds (Besiege a Stronghold), or wait for their envoys.' : '';
      return `You have found ${war.name} in ${PROVINCES[war.province]?.name ?? 'the province'}, with ${cmd.legions} legion${cmd.legions === 1 ? '' : 's'} whose loyalty stands at ${cmd.loyalty}. They are ${kind.name}. ${kind.desc}\n\n${forced ? 'You have not advanced far enough into their country to choose where to fight: they have chosen, and chosen well. (Advance into enemy country first, and your scouts find you ground.)' : `Your scouts have found ${b.grounds.length} places where you could make them fight.`}${stall}`;
    },
    options: [
      ...[0, 1, 2].map((i) => ({
        label: 'Fight here.',
        labelFn: (s: GameState) => { const g = bat(s)?.grounds[i] as Ground | undefined; return g ? `${GROUNDS[g].name}: ${GROUNDS[g].desc}` : ''; },
        hidden: (s: GameState) => !bat(s)?.grounds[i],
        blocked: (s: GameState) => (bat(s)?.grounds[i] ? null : 'No such ground.'),
        hint: (s: GameState) => { const g = bat(s)?.grounds[i] as Ground; const [t, p] = bestTactic(s, g); return `Best tactic here: ${TACTICS[t].name}, ${pct(p)}`; },
        effect: (s: GameState) => {
          const b = bat(s)!;
          b.ground = b.grounds[i];
          s.pending.unshift({ eventId: 'battle_deploy', ctx: {} });
          return `You draw up the army on ${GROUNDS[b.ground as Ground].name.toLowerCase()}.`;
        },
      })),
      {
        label: 'Stay in camp, and wait for better ground.',
        hint: () => 'Supply −8, loyalty −3; your scouts look again (once a battle)',
        hidden: (s) => !!bat(s)?.waited,
        blocked: (s) => (bat(s)?.waited ? 'You have already waited once.' : (s.player.command?.campaign?.supply ?? 0) < 10 ? 'The army is too hungry to wait.' : null),
        effect: (s) => {
          const cmd = s.player.command!;
          const b = bat(s)!;
          if (cmd.campaign) cmd.campaign.supply = clamp(cmd.campaign.supply - 8, 0, 100);
          cmd.loyalty = clamp(cmd.loyalty - 3, 0, 100);
          b.grounds = (cmd.campaign?.advance ?? 0) < 20 && chance(s, 0.5) ? b.grounds : shuffle(s, [...GROUND_IDS]).slice(0, 2);
          b.waited = true;
          s.pending.unshift({ eventId: 'battle', ctx: {} });
          return 'Days of manoeuvre, and grumbling in the ranks. (Supply −8, loyalty −3)';
        },
      },
    ],
  },
  battle_deploy: {
    id: 'battle_deploy', image: '⚔',
    valid: (s) => !!warOf(s) && !!bat(s)?.ground,
    title: () => 'The Deployment',
    text: (s) => {
      const b = bat(s)!;
      const kind = KINDS[warKind(warOf(s))];
      return `${GROUNDS[b.ground as Ground].desc} ${kind.deploy}\n\nHow will you fight?`;
    },
    options: TACTIC_IDS.map((t) => ({
      label: `${TACTICS[t].name}: ${TACTICS[t].desc}`,
      hint: (s: GameState) => `Victory chance ${pct(battleOdds(s, t))} before the crisis of the day`,
      effect: (s: GameState) => {
        bat(s)!.tactic = t;
        s.pending.unshift({ eventId: 'battle_crisis', ctx: {} });
        return `The trumpets sound: ${TACTICS[t].name.toLowerCase()}.`;
      },
    })),
  },
  battle_crisis: {
    id: 'battle_crisis', image: '🔥',
    valid: (s) => !!warOf(s) && !!bat(s)?.tactic,
    title: () => 'The Crisis of the Day',
    text: (s) => `${KINDS[warKind(warOf(s))].crisis}\n\nEvery man near you is looking at you. Your chance now: ${pct(crisisOdds(s, 0))}.`,
    options: [
      {
        label: 'Send in the reserve: the triarii, the veterans of the third line.',
        hint: (s) => `Victory ${pct(crisisOdds(s, 0.07))}; strength −3 in every legion whatever happens`,
        effect: (s) => {
          for (const l of ensureRoster(s, s.player.command!)) l.strength = clamp(l.strength - 3, 0, 100);
          return decide(s, 0.07, 'The old men of the third line go forward, kneeling behind their shields until the last moment.').text;
        },
      },
      {
        label: 'Take the standard and lead them in yourself.',
        hint: (s) => { const p = crisisOdds(s, 0.14); return `Victory ${pct(p)}; ${pct((1 - p) * LEAD_DEATH)} you are killed; about ${pct(0.15 + (1 - p) * 0.2)} you are wounded (health −15), and the officer who saves you is owed as a father (gratia); unhurt, dignitas +6`; },
        effect: (s) => {
          const p = crisisOdds(s, 0.14);
          const { won, text: out } = decide(s, 0.14, 'You seize a standard and go forward on foot. The men cannot let their general die alone.');
          if (!won && chance(s, LEAD_DEATH)) { playerDies(s, 'leading his legions into the enemy line'); return `${out} You do not come back from the front rank.`; }
          if (chance(s, 0.15 + (1 - p) * 0.2)) return fx.join(out, 'You are wounded in the press.', fx.health(s, -15), fx.addTrait(s, 'scarred'), civica(s));
          return fx.join(out, fx.dignitas(s, 6));
        },
      },
      {
        label: 'Send your legate round their flank.',
        labelFn: (s) => { const l = flankLegate(s); return l ? `Send ${shortName(l)} round their flank with the cavalry.` : 'Send a legate round their flank.'; },
        hidden: (s) => !flankLegate(s),
        blocked: (s) => (flankLegate(s) ? null : 'You have no legate to send.'),
        hint: (s) => `${pct(flankOdds(s))} he gets round in time: then victory ${pct(crisisOdds(s, 0.12))}, otherwise ${pct(crisisOdds(s, -0.04))}`,
        effect: (s) => {
          const l = flankLegate(s)!;
          const odds = flankOdds(s);
          if (l.id === s.sflags.legateRedeem) delete s.sflags.legateRedeem;
          return fx.roll(s, odds)
            ? decide(s, 0.12, `${shortName(l)} appears on their flank at the worst moment for them.`).text
            : decide(s, -0.04, `${shortName(l)} loses his way in the broken ground, and comes up too late.`).text;
        },
      },
      {
        label: 'Hold, and trust the drill.',
        hint: (s) => `Your legions' experience decides it: victory ${pct(crisisOdds(s, drillEdge(s)))}`,
        effect: (s) => decide(s, drillEdge(s), drillEdge(s) > 0 ? 'The centurions close the gaps without being told. This is what the drill is for.' : 'Raw troops waver; the centurions do what they can.').text,
      },
    ],
  },
};
Object.assign(EVENTS, EV);

/** The ground a battle is fought on, for the bots: the one with the best odds. */
export function bestGroundIndex(s: GameState): number {
  const b = bat(s);
  if (!b) return 0;
  let best = 0;
  b.grounds.forEach((g, i) => { if (bestTactic(s, g as Ground)[1] > bestTactic(s, b.grounds[best] as Ground)[1]) best = i; });
  return best;
}
export function bestTacticIndex(s: GameState): number {
  const b = bat(s);
  return TACTIC_IDS.indexOf(bestTactic(s, b?.ground as Ground | undefined)[0]);
}
