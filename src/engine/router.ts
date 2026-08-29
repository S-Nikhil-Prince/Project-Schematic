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

// ── SVG path string using orthogonal (H→V) line segments ─────

export function buildPolylinePath(pts: Point[]): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1], cur = pts[i];
    if (prev.x !== cur.x && prev.y !== cur.y) {
      // Insert an L-bend corner: horizontal first, then vertical
      d += ` L ${cur.x},${prev.y} L ${cur.x},${cur.y}`;
    } else {
      d += ` L ${cur.x},${cur.y}`;
    }
  }
  return d;
}

