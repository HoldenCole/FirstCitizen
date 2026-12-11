# Playtesting log

First Citizen is tested two ways:

1. **Bot simulations** (`npm run sim`). Headless personas play full 60-year games. The table below is the balance baseline: re-run it after any gameplay change and compare.
2. **Persona reviews.** A human-style pass through the real UI (Playwright screenshots plus play), scored from the points of view of five kinds of strategy player. Each round lists the top complaints and what was done about them.

## Balance baseline (v0.2, SIM_N=4)

| persona | quaestor | praetor | consul | consul age | princeps | civil-war era | end stability | elections won / lost |
|---|---|---|---|---|---|---|---|---|
| careerist (all backgrounds) | 94% | 88% | 50% | 41.8 | 0% | 13% | 49 | 8.1 / 6.6 |
| demagogue | 56% | 50% | 25% | 40 | 0% | 38% | 39 | 6.1 / 15.8 |
| merchant | 88% | 56% | 38% | 41.8 | 0% | 13% | 31 | 5.3 / 20.2 |
| warlord | 100% | 75% | 44% | 41.6 | 6% | 19% | 48 | 4.8 / 21.7 |
| random | 100% | 100% | 75% | 42.7 | 6% | 13% | 30 | 8.9 / 14.6 |
| careerist / patrician | 100% | 100% | 100% | 40 | 0% | 0% | 50 | |
| careerist / nobilis | 100% | 100% | 100% | 42 | 0% | 0% | 58 | |
| careerist / novus | 100% | 100% | 25% | 44 | 0% | 0% | 44 | |
| careerist / plebs | 50% | 50% | 0% | — | 0% | 25% | 54 | |

Reading the table:

- **Background matters a great deal.** Nobles walk to the consulship and new men usually stall at praetor, as in history. Plebeian starts are the hard mode.
- **Persistence pays, but at a price.** The random bot stands every year, so it eventually wins. Each defeat (*repulsa*) costs −5 on the next attempt within 8 years, capped at −15.
- **Becoming Princeps is a gamble.** It needs a consular general with a command and loyal legions while the Republic is in crisis, and the general must win the field. Reckless crossers succeed about half the time; the rest die or flee into exile.
- **Known issue:** the merchant bot still accumulates millions late in life. More late-game money sinks are on the roadmap (Phase 2/5).

### Balance changes in this round

- **Stability.** Slave unrest now drifts toward a rising target instead of climbing forever, and a servile war breaks out when it boils over (which then vents it). A deficit triggers emergency revenue, and the empty-treasury penalty scales with the size of the debt. At most 4 wars can run at once.
- **Civil war:**
  - Loyalist armies no longer collapse just because stability is low.
  - Rebel loyalty gains +2 per victory, down from +5.
  - The odds no longer count martial skill twice.
  - A war still undecided after 36 months ends in favour of whoever leads.
  - A rebel's command can't expire mid-war.
- **Elections.** The *repulsa* penalty above. The Career tab shows both the current chance and the chance with a full campaign ("Stand · 0% → 31%"), since the bare number ignored the canvassing you were about to do.

## Persona reviews

The five reviewers, as defined in the roadmap:

| Persona | Cares about |
|---|---|
| **Min-Maxer** | exploits, dominant strategies, whether numbers are honest |
| **Roleplayer** | story, family, characters, memorable moments |
| **Grand Strategist** | systems interacting, long arcs, meaningful decisions |
| **Casual/Mobile** | clarity, pacing, touch-friendly, "what do I do now?" |
| **Historian** | plausibility, terminology, period feel |

### Round 1 (v0.1 → v0.2)

| Persona | Score | Top complaints | Response |
|---|---|---|---|
| Min-Maxer | 5/10 | Canvassing and largesse stacked linearly, so money bought every election; actions kept compounding dignitas; random play out-performed strategy. | Square-root canvassing and clients, largesse capped with post-election bribery prosecutions, dignitas decay, *repulsa* penalty. |
| Roleplayer | 6/10 | Early deaths ended dynasties within 20 years; not enough happens to family members. | Monthly health recovery, softer injuries, heir-comes-of-age event; marriage and family depth queued in Phase 5. |
| Grand Strategist | 5/10 | Stability ended either near 90 or near 0; the Republic's fate felt random; civil war was trivially winnable. | Target-based stability with a visible breakdown of forces; slave wars; tougher, slower civil wars. |
| Casual/Mobile | 6/10 | Unclear what to do each month; the win % misled before declaring. | "What next?" goals on Overview, projected win chance, nav badges for pending business. |
| Historian | 7/10 | Tribune curb barred past tribunes retroactively; the career ladder ignored the *biennium*. | Curb applies only to tribunes after enactment; biennium and age limits enforced. |

The next round focuses on Senate depth (named speakers, vote trading), office-specific duties and family politics. See Phase 2 in [ROADMAP.md](ROADMAP.md).

### Round 2 (v0.3)

The reviews came from a mid-career save (consul-elect, age 41) on desktop and on an iPhone-sized screen, plus a 200-month run of random play through the UI.

| Persona | Score | Top complaints | Response |
|---|---|---|---|
| Min-Maxer | 7/10 | Money piled up with nothing to buy at the top; "Votive Games" was the only motion; speeches at 95% odds for high-oratory characters. | Lending to senators converts wealth into votes. Routine business varies the agenda. *Open:* speeches against the room should be harder. |
| Roleplayer | 7/10 | Rivals were faceless; the family never cared what you achieved. | Blood feuds with schemes you answer; inherited enmity in the intro; ancestral expectations. |
| Grand Strategist | 7/10 | The Republic stayed stable forever under careful play; offices felt like ranks, not jobs. | Corruption and land hunger now grow back; office duties for aedile, praetor, consul and censor. |
| Casual/Mobile | 6/10 | The top bar used a third of a phone screen; Recent Events was flooded with repeated canvassing; "What next?" went silent outside election season. | Compact top bar; repeats collapsed (×6); next-year election hint. |
| Historian | 8/10 | The consul had no way to set the agenda; the censors' powers were missing. | Consular decrees, *lectio senatus*, public contracts, naming the *princeps senatus*. |

Balance after round 2 (SIM_N=4):

| Persona | Consul | Princeps | End stability |
|---|---|---|---|
| careerist | 56% | 0% | 48 |
| novus | 25% | 0% | 44 |
| warlord | 44% | 0–6% | 42 |

Civil wars break out in 0–6% of games per persona: rare, but possible.

**Next round targets:** law drafting with clauses, faction leadership, the quaestor's lottery and provincial sortition, a campaign map, and harder speeches when arguing against the mood of the House.
