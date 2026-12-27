// The title's "Try a scene": one scene by itself, with a new opponent and new luck each time.
import { sampleGame, type SampleId } from '../engine/samples';
import { store } from './store';

export function trySample(id: SampleId): void {
  const g = sampleGame(id, Math.floor(Math.random() * 1e9));
  if (g) { store.setGame(g, id); store.opusEnd = undefined; if (id === 'plot') { store.plot = true; store.emit(); } if (id === 'opus') { store.opus = true; store.emit(); } }
}
