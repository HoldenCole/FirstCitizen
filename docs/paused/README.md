# Paused fixes

Work stopped on 28 December 2026 to make the Steam page. `r854-fixes.patch` holds the last batch of fixes, which are not in the game yet.

To take it up again: `git am docs/paused/r854-fixes.patch`, then the whole test suite, `npm run sim`, `npm run release`, and delete this folder.

Done so far: type check, the batch's own tests, and the two older tests it had upset. Not done: a full test run on the finished batch, and the balance run.
