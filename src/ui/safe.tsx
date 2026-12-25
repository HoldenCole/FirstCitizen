// A page that cannot be drawn must never take the game with it (R769). Whatever stands inside is caught when it falls, and the
// player is offered a way on: the battle is settled, or the page is opened again. The game itself is on the shelf as it was.
import { Component, type ComponentChildren } from 'preact';

interface Props { /** what it says he can do instead, and what that does */ on?: { name: string; run: () => void }; children: ComponentChildren }
export class Safe extends Component<Props, { broke?: true }> {
  state: { broke?: true } = {};
  componentDidCatch(e: unknown): void { console.error(e); this.setState({ broke: true }); }
  render({ on, children }: Props, { broke }: { broke?: true }) {
    if (!broke) return children;
    return <div class="safe" role="alert"><h1>This page could not be shown</h1><p>That is our fault, not yours. What was saved is kept.</p>
      {on && <button class="btn primary" data-first onClick={() => { on.run(); this.setState({ broke: undefined }); }}>{on.name}</button>}
      <button class={`btn ${on ? '' : 'primary'}`} onClick={() => location.reload()}>Open the game again</button></div>;
  }
}
