import type { GameState, Person } from './types';
import { chargeable } from './courts';
import { FEMALE_ORDINALS, femaleName, gensOf, gentesFor } from '../data/names';
import { chance, clamp, pick, rand, randInt } from './rng';
import { makePerson } from './newgame';
import { clericHouse } from '../data/contemporaries';
import { KEEP, fadeByNature } from './natura';
import { age, fullName, log, player, rankOf, shortName } from './util';

/** Keep the NPC world alive: marriages, births, cousins arriving, wealth drift, grudges. */
export function npcYearly(s: GameState): void {
  const people = Object.values(s.people);
  // unmarried daughters of the houses, of an age to marry
  const brides = people.filter((p) => p.alive && p.gender === 'f' && !p.spouseId && !p.betrothedTo && p.vestal === undefined && !p.hist
    && p.familyId !== s.playerFamilyId && age(s, p) >= 16 && age(s, p) <= 28);
  for (const fam of Object.values(s.families)) {
    if (fam.isPlayer || clericHouse(fam)) continue; // a bishop's name is no house: no cousins, no sons
    const members = people.filter((p) => p.alive && p.familyId === fam.id);
    const men = members.filter((p) => p.gender === 'm' && age(s, p) >= 16);
    // cadet branches and cousins appear so great houses never vanish entirely
    if (men.length < 2 && chance(s, 0.6)) {
      const g = gensOf(fam.nomen, s.year);
      const p = makePerson(s, {
        familyId: fam.id, gender: 'm', birthYear: s.year - randInt(s, 18, 34), nomen: fam.nomen,
        cognomen: g && g.cognomina.length ? pick(s, g.cognomina) : fam.cognomen, praenomen: g?.praenomina ? pick(s, g.praenomina) : undefined,
        faction: chance(s, 0.75) ? fam.faction : pick(s, ['optimates', 'moderates', 'populares'] as const),
      });
      p.opinion = fam.relation;
      if (!fam.headId || !s.people[fam.headId]?.alive) fam.headId = p.id;
    }
    // marriages & births
    // a great house holds a dozen grown men at most: the bigger it is, the fewer children (and the more go unwed)
    const crowd = men.length >= 12 ? 0.15 : men.length >= 8 ? 0.45 : men.length >= 5 ? 0.8 : 1;
    for (const m of men) {
      if (!m.spouseId && age(s, m) >= 24 && age(s, m) <= 60 && chance(s, 0.25)) {
        // a daughter of another house if one is of age, else a bride from outside the houses we follow
        const bride = brides.find((b) => b.familyId !== fam.id && !b.spouseId && b.alive);
        const w = bride ?? makePerson(s, { familyId: fam.id, gender: 'f', birthYear: s.year - randInt(s, 16, 24), nomen: femaleName(pick(s, gentesFor(s.year)).nomen) });
        w.spouseId = m.id;
        m.spouseId = w.id;
      }
      const w = m.spouseId ? s.people[m.spouseId] : undefined;
      if (w?.alive && age(s, w) < 40 && age(s, m) <= 65 && chance(s, 0.22 * crowd)) { // no fathers of ninety
        const male = chance(s, 0.5);
        let daughters = m.childrenIds.filter((id) => s.people[id]?.gender === 'f').length;
        // no two living women of a house share a name: a cousin's 'Maior' moves the new girl along
        if (!male) while (daughters < FEMALE_ORDINALS.length - 1 && people.some((x) => x.alive && x.gender === 'f' && x.familyId === fam.id && x.cognomen === FEMALE_ORDINALS[daughters])) daughters++;
        const kid = makePerson(s, {
          familyId: fam.id, gender: male ? 'm' : 'f', birthYear: s.year, nomen: male ? fam.nomen : femaleName(fam.nomen),
          cognomen: male ? m.cognomen : FEMALE_ORDINALS[daughters], fatherId: m.id, motherId: w.id, faction: m.faction,
        });
        kid.opinion = fam.relation;
        m.childrenIds.push(kid.id);
        w.childrenIds.push(kid.id);
      }
    }
    // wealth and prestige drift
    fam.wealth = Math.max(20_000, Math.round(fam.wealth * (1 + (rand(s) - 0.45) * 0.1)));
    // relations slowly cool toward neutral, alliances keep them warm
    fam.relation = clamp(Math.round(fam.relation * 0.95 + (fam.alliance ? 3 : 0)), -100, 100);
    // great men make enemies: houses of the opposing camp resent a rising rival
    const pcRank = rankOf(s, player(s));
    if (pcRank >= 3 && s.player.standing[fam.faction] < -15) fam.relation = clamp(fam.relation - 2 - pcRank / 2, -100, 100);
    // individuals' opinions drift toward their house's relation
    for (const m of members) { m.opinion = clamp(Math.round(m.opinion * KEEP + fam.relation * 0.15 + fadeByNature(m)), -100, 100); } // his nature decides how long he keeps a wrong or a kindness (natura.ts)
  }

  // NPCs are not static: active men learn, speak, fight and build reputations offscreen.
  for (const p of people) {
    if (!p.alive || p.gender !== 'm' || p.familyId === s.playerFamilyId) continue;
    const a = age(s, p);
    if (a < 17 || a > 65) continue;
    const drive = 0.15 + p.ambition * 0.35;
    if (p.stats.oratory < 16 && chance(s, drive)) p.stats.oratory++;
    const k = pick(s, ['martial', 'intrigue', 'stewardship', 'learning'] as const);
    if (p.stats[k] < 15 && chance(s, drive * 0.7)) p.stats[k]++;
    if (p.senator) p.dignitas += randInt(s, 0, Math.round(4 + p.ambition * 8));
  }

  // Exiled NPCs may be recalled after some years
  for (const p of people) {
    if (p.alive && p.exiled && p.id !== s.playerId && s.year >= (p.exiledUntil ?? s.year) && chance(s, 0.1)) {
      p.exiled = false; delete p.exiledUntil;
      if (s.families[p.familyId]?.isPlayer) log(s, `${fullName(p)} is recalled from exile and comes home to Rome.`, 'family');
    }
  }

  // Grudges: a hostile house may move against the player
  const pc = player(s);
  const enemies = Object.values(s.families).filter((f) => !f.isPlayer && f.relation < -40);
  if (enemies.length && pc.senator && chargeable(s)) {
    const risk = Math.max(s.player.bribeRisk, s.player.repetundaeRisk);
    if (risk > 25 && chance(s, 0.3 + risk / 200)) {
      s.pending.push({ eventId: 'prosecuted', ctx: { charge: s.player.repetundaeRisk > s.player.bribeRisk ? 'repetundae' : 'ambitus' } });
    }
  }

  // Families expect a share of honours: houses without a recent office grow resentful of high-flyers
  void shortName;
}

export function familyMembers(s: GameState, familyId: string): Person[] {
  return Object.values(s.people).filter((p) => p.alive && p.familyId === familyId);
}
