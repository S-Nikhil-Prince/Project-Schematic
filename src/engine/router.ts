import type { PlacedComponent, Wire, Point } from '../types';
import { COMPONENT_DEFS, getPinAbsPos } from './componentDefinitions';


export function routeAllWires(
  components: PlacedComponent[],
  wires: Wire[],
): Map<string, Point[]> {
  const result = new Map<string, Point[]>();

  for (const wire of wires) {
    const fromComp = components.find(c => c.id === wire.fromComponent);
    const toComp = components.find(c => c.id === wire.toComponent);
    if (!fromComp || !toComp) continue;

    const from = getPinAbsPos(fromComp, wire.fromPin);
    const to = getPinAbsPos(toComp, wire.toPin);
    
    result.set(wire.id, [from, ...(wire.waypoints ?? []), to]);
  }

  return result;
}

// ── SVG path string using smooth Bézier curves ────────────────

export function buildPolylinePath(pts: Point[]): string {
  if (pts.length < 2) return '';
  const from = pts[0];
  const to   = pts[pts.length - 1];

  // For simple two-point, use a smooth cubic bézier
  if (pts.length === 2) {
    const dx = Math.abs(to.x - from.x);
    const cpOffset = Math.max(40, dx * 0.5);
    return `M ${from.x},${from.y} C ${from.x + cpOffset},${from.y} ${to.x - cpOffset},${to.y} ${to.x},${to.y}`;
  }

  // With waypoints, use bézier between consecutive points
  let d = `M ${from.x},${from.y}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1], cur = pts[i];
    const dx = Math.abs(cur.x - prev.x);
    const cpOffset = Math.max(30, dx * 0.4);
    d += ` C ${prev.x + cpOffset},${prev.y} ${cur.x - cpOffset},${cur.y} ${cur.x},${cur.y}`;
  }
  return d;
}

