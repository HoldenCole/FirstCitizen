/** Is this a screen worked with the fingers? */
export const touch = (): boolean => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
/** How a map is moved about. */
export const zoomWord = (): string => (touch() ? 'Pinch or use + and − to zoom, drag to move.' : 'Turn the mouse wheel to zoom, drag to move.');
/** What to do with a thing on a drawing to read of it: there is no hovering with a finger. */
export const overWord = (): string => (touch() ? 'Tap' : 'Hover over');
