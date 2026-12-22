# The iteration loop (the user's standing order, 22 December 2026)

Keep going without asking, for at least twelve cycles. One cycle:

1. **Complete QA**: every start, every tab, desktop and phone, light and dark, long games, saves; text, history and logic.
2. **Fix** everything the QA found.
3. **Fresh ratings** by outside raters who have not seen earlier scores, compared with the best games of the kind.
4. **Three passes of fixing and improving** on what the ratings say, worst first.
5. Full suite, sim after gameplay changes, release, one push. Then a brand new cycle.

Balance tuning stays on hold. Keep pushes few (each can send an email). It is an RPG, not a strategy game.

The user has approved keeping `main` current: after each finished cycle push the same commit to `main` too.

Commits are authored as HoldenCole (`git config author.name` / `author.email`, the GitHub no-reply address; never the private one). Set it again in a fresh checkout.

| Cycle | QA defects found / fixed | Ratings (overall) | What the three passes did | Commit |
|---|---|---|---|---|
| 1 | 120 numbered (Empire 44, Republic 33, screens 28, rules 15); all merged with the unseen-scenes sweep; suite 3,000 of 3,002, the two failures were test faults | RPG player 6.5, historian 6, interface and Steam 5 | 1: title screen, new life in steps, menu, keys and controller, notes; family tree, wide pages, Forum and dark maps; truth gate; dated things; conversations. 2: the whole cast drawn as living faces, the face editor, battles, trials, elections, triumphs and funerals on a full-screen stage, eleven days of history staged, old age and handing over the house. 3: a freedman's life from the first day, daily life by period, choices told in words with odds and money in figures. Suite 3,253 tests, crash check 60 games, all pass | the "Cycle 1" commit |
| 2 | four testers (Republic, Empire, screens, rules); the confirmed ones fixed before the ratings | RPG player 6.5, historian 7.3, interface 6.5 | 1: the everyday screens: calendar and ranks as text, plain words in place of boxes, the marriage shortlist. 2: scenes know who the hero is; a second telling in other words; the family's lives over years; close deaths and turning points as scenes. 3: the Senate's day; eight famous events lived from inside; history kept on its dated course until the player changes it. Suite 3,518 tests, crash check 26 games, all pass | the "Cycle 2" commit |
| 3 | four testers (Republic, Empire, screens, rules); the confirmed ones fixed before the ratings | RPG player 7.5, historian 7.5, interface 6.5 | 1: the count held tribe by tribe with the result last, people in place of squares, weddings and great moments as full scenes, results as separate facts, true colours. 2: scenes know the hero's rank (an emperor's days, a poor man's days); a plot against the emperor built over months; long stories for patrons, rivals and friends; a look back at forty; a fall in several scenes; what is said at the grave. 3: a passed-over man's year returns to the real lists; Gaul and Palmyra, the emperors of 251-285, late offices; opinions on hover, arrow keys through actions and decisions, right backdrops, the governor who really followed. 3,759 tests in 506 files, all pass; crash check 26 games, all pass | the "Cycle 3" commit |
| 4 | four testers (Republic, Empire, screens, rules); the confirmed ones fixed before the ratings | RPG player 8.5, historian 7.5, interface 7.5 | 1: the turn of the month as a page of its own; small faces fill their frames; pickers by keys and controller; figures that show what changed; new pictures for everyday places; long tellings with the answers beside them; a shorter first page. 2: taking the throne as six scenes, a boy emperor and his regent, an emperor's own days; the one left in slavery, exile, the conscript's camp. 3: real emperors and consuls to AD 455 with the sack of Rome lived; offices, trials and the Senate's business by age; a tenth beginning under Tiberius | see the log |
