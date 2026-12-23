// Lists that cost a walk over all the people (the governors of the year, the famous men, the houses) are remembered outside
// the state, and a saved game does not carry them. A loaded game must play as the live one does, so nothing remembered
// may live longer than one move: every move of the game (a month, an action, a decision, an answer) begins with forget(),
// and so begins with no more than a game loaded that moment would know.
let moves = 0;
/** Begin a move with nothing remembered. */
export const forget = (): void => { moves++; };
/** The move being played: part of the key of every list remembered outside the state. */
export const thisMove = (): number => moves;
