import type { PlacedComponent, Wire, ValidationError } from '../types';
import { COMPONENT_DEFS } from './componentDefinitions';

const PURE_INPUTS = new Set(['INPUT_0','INPUT_1','TOGGLE','CLOCK','PULSE','BINCTR']);
const PURE_OUTPUTS = new Set(['LED','PROBE','SEVENSEG','BIN2DEC','BIN2OCT','BIN2HEX','RGBLED','DOTMATRIX']);

// Components where input pins are optional (unconnected inputs default to 0)
const OPTIONAL_INPUT_COMPONENTS = new Set([
  'BIN2DEC',
  'BIN2OCT',
  'BIN2HEX',
  'PRIENC42',
  'PRIENC83',
  'MUX8_3BIT',
]);

export function validateCircuit(
  components: PlacedComponent[],
  wires: Wire[],
): ValidationError[] {
  const errors: ValidationError[] = [];
  if (components.length === 0) {
    errors.push({ message: 'No components placed on canvas.' });
    return errors;
  }

  // Build set of connected destination pins: "compId:pinId"
  const connectedDst = new Set(wires.map(w => `${w.toComponent}:${w.toPin}`));

  // Build set of connected source pins
  const connectedSrc = new Set(wires.map(w => `${w.fromComponent}:${w.fromPin}`));

  // Check for multiple drivers on the same destination pin
  const dstCount = new Map<string, number>();
  for (const w of wires) {
    const key = `${w.toComponent}:${w.toPin}`;
    dstCount.set(key, (dstCount.get(key) ?? 0) + 1);
  }
  for (const [key, cnt] of dstCount) {
    if (cnt > 1) {
      const [cid] = key.split(':');
      const comp = components.find(c => c.id === cid);
      if (comp) {
        const def = COMPONENT_DEFS[comp.type];
        errors.push({
          message: `${def.label}: multiple wires driving the same input pin`,
          componentId: cid,
        });
      }
    }
  }

  for (const comp of components) {
    if (PURE_INPUTS.has(comp.type)) continue;
    if (OPTIONAL_INPUT_COMPONENTS.has(comp.type)) continue;
    const def = COMPONENT_DEFS[comp.type];

    // Check all required input and select pins
    for (const pin of def.pins) {
      if (pin.role === 'output') continue;
      const key = `${comp.id}:${pin.id}`;
      if (!connectedDst.has(key)) {
        errors.push({
          message: `${def.label} — pin "${pin.label}" is not connected`,
          componentId: comp.id,
        });
      }
    }

    // Warn if output has no consumers (soft warning, not blocking)
    if (!PURE_OUTPUTS.has(comp.type)) {
      for (const pin of def.pins) {
        if (pin.role === 'output') {
          const key = `${comp.id}:${pin.id}`;
          if (!connectedSrc.has(key)) {
            // Only warn if it's not an output-type component
          }
        }
      }
    }
  }

  return errors;
}
