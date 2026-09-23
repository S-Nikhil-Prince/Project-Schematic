import type { PlacedComponent, Wire, ComponentType } from '../types';
import { COMPONENT_DEFS } from './componentDefinitions';

// ── Gate logic ────────────────────────────────────────────────

function evalGate(type: ComponentType, inputs: number[]): number {
  switch (type) {
    case 'AND':  return inputs.every(v => v === 1) ? 1 : 0;
    case 'OR':   return inputs.some(v => v === 1) ? 1 : 0;
    case 'NOT':  return inputs[0] === 1 ? 0 : 1;
    case 'NAND': return inputs.every(v => v === 1) ? 0 : 1;
    case 'NOR':  return inputs.some(v => v === 1) ? 0 : 1;
    case 'XOR':  return inputs.reduce((a, b) => a ^ b, 0);
    case 'XNOR': return inputs.reduce((a, b) => a ^ b, 0) ^ 1;
    default: return 0;
  }
}

// ── MUX ──────────────────────────────────────────────────────

function evalMux(type: ComponentType, vals: Record<string, number>): number {
  const selectBits = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s |= ((vals[`s${i}`] ?? 0) << i);
    return s;
  };
  switch (type) {
    case 'MUX2':  return vals[`i${selectBits(1)}`] ?? 0;
    case 'MUX4':  return vals[`i${selectBits(2)}`] ?? 0;
    case 'MUX8':  return vals[`i${selectBits(3)}`] ?? 0;
    case 'MUX16': return vals[`i${selectBits(4)}`] ?? 0;
    default: return 0;
  }
}

// ── DEMUX ─────────────────────────────────────────────────────

function evalDemux(type: ComponentType, vals: Record<string, number>): Record<string, number> {
  const input = vals['in'] ?? 0;
  const selectBits = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s |= ((vals[`s${i}`] ?? 0) << i);
    return s;
  };
  const numOut = type === 'DEMUX2' ? 2 : type === 'DEMUX4' ? 4 : type === 'DEMUX8' ? 8 : 16;
  const nSel = Math.log2(numOut);
  const sel = selectBits(nSel);
  const out: Record<string, number> = {};
  for (let i = 0; i < numOut; i++) out[`y${i}`] = i === sel ? input : 0;
  return out;
}

// ── Encoders ──────────────────────────────────────────────────

function evalEncoder(type: ComponentType, vals: Record<string, number>): Record<string, number> {
  if (type === 'ENC42') {
    let enc = 0;
    for (let i = 3; i >= 0; i--) if (vals[`d${i}`] === 1) { enc = i; break; }
    return { y0: enc & 1, y1: (enc >> 1) & 1 };
  }
  if (type === 'ENC83') {
    let enc = 0;
    for (let i = 7; i >= 0; i--) if (vals[`d${i}`] === 1) { enc = i; break; }
    return { y0: enc & 1, y1: (enc >> 1) & 1, y2: (enc >> 2) & 1 };
  }
  if (type === 'PRIENC42') {
    for (let i = 3; i >= 0; i--) {
      if (vals[`d${i}`] === 1) {
        return { y0: i & 1, y1: (i >> 1) & 1, v: 1 };
      }
    }
    return { y0: 0, y1: 0, v: 0 };
  }
  if (type === 'PRIENC83') {
    for (let i = 7; i >= 0; i--) {
      if (vals[`d${i}`] === 1) {
        return { y0: i & 1, y1: (i >> 1) & 1, y2: (i >> 2) & 1, v: 1 };
      }
    }
    return { y0: 0, y1: 0, y2: 0, v: 0 };
  }
  return {};
}

// ── Decoders ──────────────────────────────────────────────────

function evalDecoder(type: ComponentType, vals: Record<string, number>): Record<string, number> {
  const numIn = type === 'DEC24' ? 2 : 3;
  const numOut = type === 'DEC24' ? 4 : 8;
  let val = 0;
  for (let i = 0; i < numIn; i++) val |= ((vals[`i${i}`] ?? 0) << i);
  
  const out: Record<string, number> = {};
  for (let i = 0; i < numOut; i++) out[`y${i}`] = i === val ? 1 : 0;
  return out;
}

// ── Arithmetic Modules ────────────────────────────────────────

function evalArithmetic(type: ComponentType, vals: Record<string, number>): Record<string, number> {
  const a = vals['a'] ?? 0;
  const b = vals['b'] ?? 0;
  switch (type) {
    case 'HALFADD': {
      return { sum: a ^ b, cout: a & b };
    }
    case 'FULLADD': {
      const cin = vals['cin'] ?? 0;
      const s = a ^ b ^ cin;
      const c = (a & b) | (b & cin) | (a & cin);
      return { sum: s, cout: c };
    }
    case 'HALFSUB': {
      return { diff: a ^ b, bout: (~a & b) & 1 };
    }
    case 'FULLSUB': {
      const bin = vals['bin'] ?? 0;
      const d = a ^ b ^ bin;
      const bo = ((~a & 1) & b) | ((~a & 1) & bin) | (b & bin);
      return { diff: d, bout: bo };
    }
    default: return {};
  }
}

// ── Flip-Flops ────────────────────────────────────────────────

function evalFlipFlop(
  type: ComponentType,
  vals: Record<string, number>,
  clkPrev: number,
): Record<string, number> {
  const q = vals['q'] ?? 0;
  const nq = vals['nq'] ?? 1;

  if (type === 'SRLATCH') {
    const s = vals['s'] ?? 0;
    const r = vals['r'] ?? 0;
    if (s === 1 && r === 0) return { q: 1, nq: 0 };
    if (s === 0 && r === 1) return { q: 0, nq: 1 };
    if (s === 1 && r === 1) return { q: 1, nq: 1 }; // forbidden state
    return { q, nq }; // hold
  }

  const clk = vals['clk'] ?? 0;
  const rising = clk === 1 && clkPrev === 0;

  if (type === 'DFF') {
    if (!rising) return { q, nq };
    const d = vals['d'] ?? 0;
    return { q: d, nq: d ^ 1 };
  }

  if (type === 'JKFF') {
    if (!rising) return { q, nq };
    const j = vals['j'] ?? 0;
    const k = vals['k'] ?? 0;
    if (j === 1 && k === 0) return { q: 1, nq: 0 };
    if (j === 0 && k === 1) return { q: 0, nq: 1 };
    if (j === 1 && k === 1) return { q: q ^ 1, nq: q };
    return { q, nq }; // hold
  }

  if (type === 'TFF') {
    if (!rising) return { q, nq };
    const t = vals['t'] ?? 0;
    if (t === 1) return { q: q ^ 1, nq: q };
    return { q, nq };
  }

  return { q, nq };
}

// ── Main propagation ──────────────────────────────────────────

const GATES = new Set(['AND','OR','NOT','NAND','NOR','XOR','XNOR']);
const MUXES = new Set(['MUX2','MUX4','MUX8','MUX16','MUX8_3BIT']);
const DEMUXES = new Set(['DEMUX2','DEMUX4','DEMUX8','DEMUX16']);
const ENCODERS = new Set(['ENC42','ENC83','PRIENC42','PRIENC83']);
const DECODERS = new Set(['DEC24','DEC38']);
const ARITHMETIC = new Set(['HALFADD','FULLADD','HALFSUB','FULLSUB']);
const FLIPFLOPS = new Set(['SRLATCH','DFF','JKFF','TFF']);
const EDGE_FF = new Set(['DFF','JKFF','TFF']);
const QUEUE_COMPS = new Set(['FIFO','LIFO']);
const PURE_INPUTS = new Set(['INPUT_0','INPUT_1','TOGGLE','CLOCK','PULSE','BINCTR','DPAD','RNG']);

export function simulate(
  components: PlacedComponent[],
  wires: Wire[],
): PlacedComponent[] {
  // Use lazy-cloning! Retain exact object references for React.memo unless a pin value changes.
  const compMap = new Map<string, PlacedComponent>(
    components.map(c => [c.id, c])
  );

  const updatePin = (id: string, pinId: string, val: number): boolean => {
    const comp = compMap.get(id);
    if (!comp) return false;
    if (comp.pinValues[pinId] === val) return false;

    // It changed! Create a new reference for React.memo
    const newComp = { ...comp, pinValues: { ...comp.pinValues, [pinId]: val } };
    compMap.set(id, newComp);
    return true;
  };

  // Snapshot CLK_PREV for edge-triggered FFs BEFORE any propagation.
  // This lets us detect 0→1 transitions within this simulation run.
  const ffClkSnapshot = new Map<string, number>();
  const ffWrSnapshot = new Map<string, number>();
  const ffRdSnapshot = new Map<string, number>();
  const transitionedComps = new Set<string>();
  for (const comp of components) {
    if (EDGE_FF.has(comp.type) || comp.type === 'UDCOUNTER' || QUEUE_COMPS.has(comp.type)) {
      ffClkSnapshot.set(comp.id, comp.pinValues['_clk_prev'] ?? 0);
    }
    if (QUEUE_COMPS.has(comp.type)) {
      ffWrSnapshot.set(comp.id, comp.pinValues['_wr_prev'] ?? 0);
      ffRdSnapshot.set(comp.id, comp.pinValues['_rd_prev'] ?? 0);
    }
    // RNG: randomize output on every simulation tick
    if (comp.type === 'RNG') {
      const bitWidth = Math.max(1, Math.min(8, comp.pinValues['_bitWidth'] ?? 4));
      let value = 0;
      for (let i = 0; i < 8; i++) {
        const bitVal = i < bitWidth ? (Math.random() < 0.5 ? 1 : 0) : 0;
        updatePin(comp.id, `q${i}`, bitVal);
        if (bitVal === 1) {
          value |= (1 << i);
        }
      }
      updatePin(comp.id, '_value', value);
    }
  }

  for (let iter = 0; iter < 25; iter++) {
    let changed = false;

    // Step 1: propagate wire values into destination pins
    for (const w of wires) {
      const src = compMap.get(w.fromComponent);
      if (!src) continue;
      const v = src.pinValues[w.fromPin] ?? 0;
      if (updatePin(w.toComponent, w.toPin, v)) {
        changed = true;
      }
    }

    // Step 2: evaluate each component's output
    // We convert values to array first because we might modify compMap during iteration
    const compsToEval = Array.from(compMap.values());
    for (const comp of compsToEval) {
      if (PURE_INPUTS.has(comp.type)) continue;

      if (GATES.has(comp.type)) {
        const def = COMPONENT_DEFS[comp.type];
        const inputs = def.pins.filter(p => p.role === 'input').map(p => comp.pinValues[p.id] ?? 0);
        const val = evalGate(comp.type, inputs);
        if (updatePin(comp.id, 'out', val)) changed = true;
      } else if (MUXES.has(comp.type)) {
        if (comp.type === 'MUX8_3BIT') {
          const s = ((comp.pinValues['s2'] ?? 0) << 2) | ((comp.pinValues['s1'] ?? 0) << 1) | (comp.pinValues['s0'] ?? 0);
          const y2 = comp.pinValues[`i${s}_2`] ?? 0;
          const y1 = comp.pinValues[`i${s}_1`] ?? 0;
          const y0 = comp.pinValues[`i${s}_0`] ?? 0;
          if (updatePin(comp.id, 'y2', y2)) changed = true;
          if (updatePin(comp.id, 'y1', y1)) changed = true;
          if (updatePin(comp.id, 'y0', y0)) changed = true;
        } else {
          const val = evalMux(comp.type, comp.pinValues);
          if (updatePin(comp.id, 'out', val)) changed = true;
        }
      } else if (DEMUXES.has(comp.type)) {
        const outs = evalDemux(comp.type, comp.pinValues);
        for (const [k, v] of Object.entries(outs)) {
          if (updatePin(comp.id, k, v)) changed = true;
        }
      } else if (ENCODERS.has(comp.type)) {
        const outs = evalEncoder(comp.type, comp.pinValues);
        for (const [k, v] of Object.entries(outs)) {
          if (updatePin(comp.id, k, v)) changed = true;
        }
      } else if (DECODERS.has(comp.type)) {
        const outs = evalDecoder(comp.type, comp.pinValues);
        for (const [k, v] of Object.entries(outs)) {
          if (updatePin(comp.id, k, v)) changed = true;
        }
      } else if (ARITHMETIC.has(comp.type)) {
        const outs = evalArithmetic(comp.type, comp.pinValues);
        for (const [k, v] of Object.entries(outs)) {
          if (updatePin(comp.id, k, v)) changed = true;
        }
      } else if (FLIPFLOPS.has(comp.type)) {
        const clkPrev = ffClkSnapshot.get(comp.id) ?? 0;
        const clkNow = comp.pinValues['clk'] ?? 0;
        const rising = clkNow === 1 && clkPrev === 0;
        let outs: Record<string, number>;
        if (rising && comp.type !== 'SRLATCH') {
          if (!transitionedComps.has(comp.id)) {
            transitionedComps.add(comp.id);
            outs = evalFlipFlop(comp.type, comp.pinValues, clkPrev);
          } else {
            // Already transitioned, return current output state to hold
            outs = { q: comp.pinValues['q'] ?? 0, nq: comp.pinValues['nq'] ?? 1 };
          }
        } else {
          outs = evalFlipFlop(comp.type, comp.pinValues, clkPrev);
        }
        for (const [k, v] of Object.entries(outs)) {
          if (updatePin(comp.id, k, v)) changed = true;
        }
      } else if (comp.type === 'UDCOUNTER') {
        const clkPrev = ffClkSnapshot.get(comp.id) ?? 0;
        const clkNow = comp.pinValues['clk'] ?? 0;
        const rising = clkNow === 1 && clkPrev === 0;
        if (rising && !transitionedComps.has(comp.id)) {
          transitionedComps.add(comp.id);
          const bitWidth = Math.max(2, Math.min(8, comp.pinValues['_bitWidth'] ?? 4));
          const maxVal = (1 << bitWidth) - 1;
          const dir = comp.pinValues['dir'] ?? 0;
          let value = comp.pinValues['_value'] ?? 0;
          if (dir === 0) {
            value = value >= maxVal ? 0 : value + 1; // count UP, wrap
          } else {
            value = value <= 0 ? maxVal : value - 1; // count DOWN, wrap
          }
          updatePin(comp.id, '_value', value);
          for (let i = 0; i < 8; i++) {
            const bitVal = i < bitWidth ? ((value >> i) & 1) : 0;
            updatePin(comp.id, `q${i}`, bitVal);
          }
          changed = true;
        }

      } else if (QUEUE_COMPS.has(comp.type)) {
        const rst = comp.pinValues['rst'] ?? 0;
        if (rst === 1) {
          if (updatePin(comp.id, '_count', 0)) changed = true;
          if (updatePin(comp.id, '_wr_ptr', 0)) changed = true;
          if (updatePin(comp.id, '_rd_ptr', 0)) changed = true;
          for (let i = 0; i < 8; i++) {
            if (updatePin(comp.id, `_slot${i}`, 0)) changed = true;
          }
          if (updatePin(comp.id, 'empty', 1)) changed = true;
          if (updatePin(comp.id, 'full', 0)) changed = true;
          for (let i = 0; i < 4; i++) {
            if (updatePin(comp.id, `q${i}`, 0)) changed = true;
          }
        } else {
          // Triggering logic:
          // If CLK pin is wired, use synchronous CLK rising edge with WR / RD enable.
          // If CLK pin is not wired, detect rising edge directly on WR / RD.
          const hasClkWire = wires.some(w => w.toComponent === comp.id && w.toPin === 'clk');
          const clkPrev = ffClkSnapshot.get(comp.id) ?? 0;
          const clkNow = comp.pinValues['clk'] ?? 0;
          const clkRising = clkNow === 1 && clkPrev === 0;

          const wrPrev = ffWrSnapshot.get(comp.id) ?? 0;
          const wrNow = comp.pinValues['wr'] ?? comp.pinValues['push'] ?? 0;
          const rdPrev = ffRdSnapshot.get(comp.id) ?? 0;
          const rdNow = comp.pinValues['rd'] ?? comp.pinValues['pop'] ?? 0;

          const doWr = hasClkWire ? (clkRising && wrNow === 1) : (wrNow === 1 && wrPrev === 0);
          const doRd = hasClkWire ? (clkRising && rdNow === 1) : (rdNow === 1 && rdPrev === 0);
          const triggered = hasClkWire ? clkRising : (doWr || doRd);

          if (triggered && !transitionedComps.has(comp.id)) {
            transitionedComps.add(comp.id);
            const bitWidth = Math.max(1, Math.min(4, comp.pinValues['_bitWidth'] ?? 4));

            // Read parallel input data up to bitWidth
            let inData = 0;
            for (let i = 0; i < bitWidth; i++) {
              inData |= ((comp.pinValues[`d${i}`] ?? 0) << i);
            }

            const slots = Array.from({ length: 8 }, (_, i) => comp.pinValues[`_slot${i}`] ?? 0);
            let count = comp.pinValues['_count'] ?? 0;

            if (comp.type === 'FIFO') {
              let wrPtr = comp.pinValues['_wr_ptr'] ?? 0;
              let rdPtr = comp.pinValues['_rd_ptr'] ?? 0;

              if (doWr && doRd) {
                if (count === 0) {
                  slots[wrPtr] = inData;
                  wrPtr = (wrPtr + 1) % 8;
                  count = 1;
                } else if (count === 8) {
                  rdPtr = (rdPtr + 1) % 8;
                  slots[wrPtr] = inData;
                  wrPtr = (wrPtr + 1) % 8;
                } else {
                  slots[wrPtr] = inData;
                  wrPtr = (wrPtr + 1) % 8;
                  rdPtr = (rdPtr + 1) % 8;
                }
              } else if (doWr) {
                if (count < 8) {
                  slots[wrPtr] = inData;
                  wrPtr = (wrPtr + 1) % 8;
                  count++;
                }
              } else if (doRd) {
                if (count > 0) {
                  rdPtr = (rdPtr + 1) % 8;
                  count--;
                }
              }

              if (updatePin(comp.id, '_wr_ptr', wrPtr)) changed = true;
              if (updatePin(comp.id, '_rd_ptr', rdPtr)) changed = true;
            } else {
              // LIFO (Stack)
              if (doWr && doRd) {
                if (count === 0) {
                  slots[0] = inData;
                  count = 1;
                } else {
                  slots[count - 1] = inData;
                }
              } else if (doWr) {
                if (count < 8) {
                  slots[count] = inData;
                  count++;
                }
              } else if (doRd) {
                if (count > 0) {
                  count--;
                }
              }
            }

            if (updatePin(comp.id, '_count', count)) changed = true;
            for (let i = 0; i < 8; i++) {
              if (updatePin(comp.id, `_slot${i}`, slots[i])) changed = true;
            }
          }

          // Static output pin computation
          const bitWidth = Math.max(1, Math.min(4, comp.pinValues['_bitWidth'] ?? 4));
          const count = comp.pinValues['_count'] ?? 0;
          const emptyVal = count === 0 ? 1 : 0;
          const fullVal = count === 8 ? 1 : 0;

          let outVal = 0;
          if (count > 0) {
            if (comp.type === 'FIFO') {
              const rdPtr = comp.pinValues['_rd_ptr'] ?? 0;
              outVal = comp.pinValues[`_slot${rdPtr}`] ?? 0;
            } else {
              // LIFO: top of stack
              outVal = comp.pinValues[`_slot${count - 1}`] ?? 0;
            }
          }

          if (updatePin(comp.id, 'empty', emptyVal)) changed = true;
          if (updatePin(comp.id, 'full', fullVal)) changed = true;
          for (let i = 0; i < 4; i++) {
            const qVal = i < bitWidth ? ((outVal >> i) & 1) : 0;
            if (updatePin(comp.id, `q${i}`, qVal)) changed = true;
          }
        }
      }
    }

    if (!changed) break;
  }

  // After propagation: update _clk_prev for edge-triggered FFs so
  // the NEXT simulation run can detect the next rising edge correctly.
  for (const comp of Array.from(compMap.values())) {
    if (EDGE_FF.has(comp.type) || comp.type === 'UDCOUNTER' || QUEUE_COMPS.has(comp.type)) {
      const clkNow = comp.pinValues['clk'] ?? 0;
      updatePin(comp.id, '_clk_prev', clkNow);
    }
    if (QUEUE_COMPS.has(comp.type)) {
      const wrNow = comp.pinValues['wr'] ?? comp.pinValues['push'] ?? 0;
      const rdNow = comp.pinValues['rd'] ?? comp.pinValues['pop'] ?? 0;
      updatePin(comp.id, '_wr_prev', wrNow);
      updatePin(comp.id, '_rd_prev', rdNow);
    }
  }

  return Array.from(compMap.values());
}

// Compute wire values from final simulation state
export function computeWireValues(
  components: PlacedComponent[],
  wires: Wire[],
): Wire[] {
  const compMap = new Map(components.map(c => [c.id, c]));
  return wires.map(w => {
    const src = compMap.get(w.fromComponent);
    const val = src ? (src.pinValues[w.fromPin] ?? 0) : 0;
    return { ...w, value: val };
  });
}
