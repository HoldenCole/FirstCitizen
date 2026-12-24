// What the players of the court, the House and the Rostra share (sim/causaBots.ts, curiaFloorBots.ts, turbaBots.ts).
/** dice of the bot's own, so that what it picks does not lean on the game's */
export const ownDice = (seed: number) => { let x = (seed * 7919 + 13) >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; };
