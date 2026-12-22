// Preact 11 writes style numbers as they stand, and the browser drops a length without a unit. This gives them their "px",
// so style={{ marginTop: 16 }} means what it says.
import { options, type VNode } from 'preact';

const BARE = new Set(['flex', 'flexGrow', 'flexShrink', 'opacity', 'zIndex', 'fontWeight', 'lineHeight', 'order', 'zoom', 'gridRow', 'gridColumn', 'columnCount', 'fillOpacity', 'strokeOpacity', 'strokeWidth', 'aspectRatio', 'scale', 'animationIterationCount']);
export function withPx(style: Record<string, unknown>): Record<string, unknown> {
  let out = style;
  for (const k in style) {
    const v = style[k];
    if (typeof v !== 'number' || v === 0 || BARE.has(k) || k.startsWith('--')) continue;
    if (out === style) out = { ...style };
    out[k] = `${v}px`;
  }
  return out;
}
const before = options.vnode;
options.vnode = (v: VNode) => {
  const p = v.props as { style?: unknown };
  if (typeof v.type === 'string' && p.style && typeof p.style === 'object') p.style = withPx(p.style as Record<string, unknown>);
  before?.(v);
};
