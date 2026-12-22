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
