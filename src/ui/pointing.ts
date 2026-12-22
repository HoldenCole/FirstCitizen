/** Is this a screen worked with the fingers? */
export const touch = (): boolean => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
/** What to do with a thing on a drawing to read of it: there is no hovering with a finger. */
export const overWord = (): string => (touch() ? 'Tap' : 'Hover over');
