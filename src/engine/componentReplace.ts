/**
 * Component Replacement Engine
 * 
 * Centralized compatibility and terminal-mapping system for replacing
 * one component with another while preserving wire connections.
 */

import type { ComponentType } from '../types';
import { COMPONENT_DEFS } from './componentDefinitions';

// ── Replacement Families ──────────────────────────────────────

/** Each family defines which types can be swapped with each other */
type FamilyId = 'LOGIC_GATE' | 'MUX' | 'DEMUX' | 'ENCODER' | 'DECODER' | 'FLIP_FLOP' | 'ARITHMETIC' | 'OTHER';

const FAMILY_MAP: Record<string, FamilyId> = {
  // Logic gates
  AND:   'LOGIC_GATE', OR:    'LOGIC_GATE', NOT:   'LOGIC_GATE',
  NAND:  'LOGIC_GATE', NOR:   'LOGIC_GATE', XOR:   'LOGIC_GATE',
  XNOR:  'LOGIC_GATE',
  // Multiplexers
  MUX2:  'MUX', MUX4:  'MUX', MUX8:  'MUX', MUX16: 'MUX', MUX8_3BIT: 'MUX',
  // Demultiplexers
  DEMUX2: 'DEMUX', DEMUX4: 'DEMUX', DEMUX8: 'DEMUX', DEMUX16: 'DEMUX',
  // Encoders
  ENC42: 'ENCODER', ENC83: 'ENCODER', PRIENC42: 'ENCODER', PRIENC83: 'ENCODER',
  // Decoders
  DEC24: 'DECODER', DEC38: 'DECODER',
  // Flip-flops: SRLATCH, DFF, JKFF, TFF
  SRLATCH: 'FLIP_FLOP',
  DFF:     'FLIP_FLOP',
  JKFF:    'FLIP_FLOP',
  TFF:     'FLIP_FLOP',
  // Arithmetic
  HALFADD: 'ARITHMETIC', FULLADD: 'ARITHMETIC',
  HALFSUB: 'ARITHMETIC', FULLSUB: 'ARITHMETIC',
};

const FAMILY_LABELS: Record<FamilyId, string> = {
  LOGIC_GATE: 'Logic Gates',
  MUX: 'Multiplexers',
  DEMUX: 'Demultiplexers',
  ENCODER: 'Encoders',
  DECODER: 'Decoders',
  FLIP_FLOP: 'Flip-Flops',
  ARITHMETIC: 'Arithmetic',
  OTHER: 'Other',
};

export function getFamily(type: ComponentType): FamilyId {
  return FAMILY_MAP[type] ?? 'OTHER';
}

/** Human-readable label for a family */
export function getFamilyLabel(type: ComponentType): string {
  return FAMILY_LABELS[getFamily(type)];
}

// ── Compatibility Check ───────────────────────────────────────

/**
 * Returns the list of component types that `sourceType` can be replaced with.
 * The source type itself is excluded.
 */
export function getCompatibleReplacements(sourceType: ComponentType): ComponentType[] {
  const family = getFamily(sourceType);
  if (family === 'OTHER') return []; // No replacement allowed for uncategorised types

  const result: ComponentType[] = [];
  for (const [type, fam] of Object.entries(FAMILY_MAP)) {
    if (fam === family && type !== sourceType) {
      result.push(type as ComponentType);
    }
  }
  return result;
}

/**
 * Returns ALL component types in the same family as `sourceType`, including itself.
 * Useful for multi-select replacement where we want to show the full family.
 */
export function getFamilyReplacements(sourceType: ComponentType): ComponentType[] {
  const family = getFamily(sourceType);
  if (family === 'OTHER') return [];

  const result: ComponentType[] = [];
  for (const [type, fam] of Object.entries(FAMILY_MAP)) {
    if (fam === family) {
      result.push(type as ComponentType);
    }
  }
  return result;
}

/**
 * Returns true if `sourceType` can be replaced by `targetType`.
 */
export function canReplace(sourceType: ComponentType, targetType: ComponentType): boolean {
  if (sourceType === targetType) return false;
  const srcFamily = getFamily(sourceType);
  const tgtFamily = getFamily(targetType);
  if (srcFamily === 'OTHER' || tgtFamily === 'OTHER') return false;
  return srcFamily === tgtFamily;
}

// ── Terminal Mapping ──────────────────────────────────────────

/**
 * Given a source component type and a target component type, returns a map
 * from source pin IDs to target pin IDs for pins whose logical roles match.
 * 
 * Only pins that exist in both source and target definitions are mapped.
 * Pins that don't have a compatible counterpart are omitted (their wires
 * should be disconnected).
 */
export function buildTerminalMap(
  sourceType: ComponentType,
  targetType: ComponentType,
): Map<string, string> {
  const family = getFamily(sourceType);
  const map = new Map<string, string>();

  switch (family) {
    case 'LOGIC_GATE':
      return mapLogicGatePins(sourceType, targetType);
    case 'MUX':
      return mapMuxPins(sourceType, targetType);
    case 'DEMUX':
      return mapDemuxPins(sourceType, targetType);
    case 'ENCODER':
      return mapEncoderPins(sourceType, targetType);
    case 'DECODER':
      return mapDecoderPins(sourceType, targetType);
    case 'FLIP_FLOP':
      return mapFlipFlopPins(sourceType, targetType);
    case 'ARITHMETIC':
      return mapArithmeticPins(sourceType, targetType);
    default:
      return map;
  }
}

// ── Logic Gate Pin Mapping ────────────────────────────────────

function mapLogicGatePins(src: ComponentType, tgt: ComponentType): Map<string, string> {
  const map = new Map<string, string>();
  const srcDef = COMPONENT_DEFS[src];
  const tgtDef = COMPONENT_DEFS[tgt];

  // All 2-input gates: a→a, b→b, out→out
  // NOT has 'in' and 'out'
  // Map by semantic role:
  //   - output 'out' always maps to 'out'
  //   - input 'a' maps to 'a' or 'in' (NOT)
  //   - input 'b' maps to 'b' (if target has it)
  //   - input 'in' maps to 'a' or 'in'

  const srcPins = new Set(srcDef.pins.map(p => p.id));
  const tgtPins = new Set(tgtDef.pins.map(p => p.id));

  // Output always maps
  if (srcPins.has('out') && tgtPins.has('out')) {
    map.set('out', 'out');
  }

  // Input mapping
  if (src === 'NOT' && tgt !== 'NOT') {
    // NOT→2-input gate: 'in' → 'a'
    if (tgtPins.has('a')) map.set('in', 'a');
  } else if (src !== 'NOT' && tgt === 'NOT') {
    // 2-input gate→NOT: 'a' → 'in' (drop 'b')
    if (srcPins.has('a') && tgtPins.has('in')) map.set('a', 'in');
  } else if (src === 'NOT' && tgt === 'NOT') {
    // NOT→NOT: shouldn't happen (same type) but handle gracefully
    if (tgtPins.has('in')) map.set('in', 'in');
  } else {
    // 2-input gate → 2-input gate
    if (srcPins.has('a') && tgtPins.has('a')) map.set('a', 'a');
    if (srcPins.has('b') && tgtPins.has('b')) map.set('b', 'b');
  }

  return map;
}

// ── MUX Pin Mapping ──────────────────────────────────────────

function mapMuxPins(src: ComponentType, tgt: ComponentType): Map<string, string> {
  const map = new Map<string, string>();
  const srcDef = COMPONENT_DEFS[src];
  const tgtDef = COMPONENT_DEFS[tgt];
  const tgtPinSet = new Set(tgtDef.pins.map(p => p.id));

  for (const srcPin of srcDef.pins) {
    const mapped = mapMuxPinById(srcPin.id, src, tgt);
    if (mapped && tgtPinSet.has(mapped)) {
      map.set(srcPin.id, mapped);
    }
  }

  return map;
}

function mapMuxPinById(pinId: string, _src: ComponentType, _tgt: ComponentType): string | null {
  // Data input pins: i0, i1, i2, ... → same ID if it exists on target
  if (/^i\d+$/.test(pinId)) return pinId;

  // Multi-bit data input pins from MUX8_3BIT: i0_0, i0_1, i0_2 → same if exists
  if (/^i\d+_\d+$/.test(pinId)) return pinId;

  // Select pins: s0 → s0, s1 → s1, etc.
  if (/^s\d+$/.test(pinId)) return pinId;

  // Output: 'out' on standard MUXes
  if (pinId === 'out') return 'out';

  // Multi-bit outputs from MUX8_3BIT: y0, y1, y2
  if (/^y\d+$/.test(pinId)) return pinId;

  return null;
}

// ── DEMUX Pin Mapping ─────────────────────────────────────────

function mapDemuxPins(src: ComponentType, tgt: ComponentType): Map<string, string> {
  const map = new Map<string, string>();
  const srcDef = COMPONENT_DEFS[src];
  const tgtDef = COMPONENT_DEFS[tgt];
  const tgtPinSet = new Set(tgtDef.pins.map(p => p.id));

  for (const srcPin of srcDef.pins) {
    const mapped = mapDemuxPinById(srcPin.id);
    if (mapped && tgtPinSet.has(mapped)) {
      map.set(srcPin.id, mapped);
    }
  }

  return map;
}

function mapDemuxPinById(pinId: string): string | null {
  // Input: 'in' → 'in'
  if (pinId === 'in') return 'in';
  // Select pins: s0 → s0, etc.
  if (/^s\d+$/.test(pinId)) return pinId;
  // Output pins: y0, y1, ... → same if exists
  if (/^y\d+$/.test(pinId)) return pinId;
  return null;
}

// ── Encoder Pin Mapping ───────────────────────────────────────

function mapEncoderPins(src: ComponentType, tgt: ComponentType): Map<string, string> {
  const map = new Map<string, string>();
  const srcDef = COMPONENT_DEFS[src];
  const tgtDef = COMPONENT_DEFS[tgt];
  const tgtPinSet = new Set(tgtDef.pins.map(p => p.id));

  for (const srcPin of srcDef.pins) {
    // Data inputs: d0, d1, ... → same ID
    // Encoded outputs: y0, y1, y2, ... → same ID
    // Valid output: v → v
    if (/^d\d+$/.test(srcPin.id) || /^y\d+$/.test(srcPin.id) || srcPin.id === 'v') {
      if (tgtPinSet.has(srcPin.id)) {
        map.set(srcPin.id, srcPin.id);
      }
    }
  }

  return map;
}

// ── Decoder Pin Mapping ───────────────────────────────────────

function mapDecoderPins(src: ComponentType, tgt: ComponentType): Map<string, string> {
  const map = new Map<string, string>();
  const srcDef = COMPONENT_DEFS[src];
  const tgtDef = COMPONENT_DEFS[tgt];
  const tgtPinSet = new Set(tgtDef.pins.map(p => p.id));

  for (const srcPin of srcDef.pins) {
    // Inputs: i0, i1, i2 → same ID
    // Outputs: y0, y1, ... → same ID
    if (/^i\d+$/.test(srcPin.id) || /^y\d+$/.test(srcPin.id)) {
      if (tgtPinSet.has(srcPin.id)) {
        map.set(srcPin.id, srcPin.id);
      }
    }
  }

  return map;
}

// ── Flip-Flop Pin Mapping ─────────────────────────────────────

function mapFlipFlopPins(src: ComponentType, tgt: ComponentType): Map<string, string> {
  const map = new Map<string, string>();

  // Outputs Q and NQ are common to all 4 flip-flops
  map.set('q', 'q');
  map.set('nq', 'nq');

  // Clock is common to DFF, JKFF, TFF
  const hasClock = (type: ComponentType) => type === 'DFF' || type === 'JKFF' || type === 'TFF';
  if (hasClock(src) && hasClock(tgt)) {
    map.set('clk', 'clk');
  }

  // SR <-> JK pin mappings
  if (src === 'SRLATCH' && tgt === 'JKFF') {
    map.set('s', 'j');
    map.set('r', 'k');
  } else if (src === 'JKFF' && tgt === 'SRLATCH') {
    map.set('j', 's');
    map.set('k', 'r');
  }

  return map;
}

// ── Arithmetic Pin Mapping ────────────────────────────────────

function mapArithmeticPins(src: ComponentType, tgt: ComponentType): Map<string, string> {
  const map = new Map<string, string>();
  const srcDef = COMPONENT_DEFS[src];
  const tgtDef = COMPONENT_DEFS[tgt];
  const tgtPinSet = new Set(tgtDef.pins.map(p => p.id));

  // Inputs: a, b always compatible
  if (tgtPinSet.has('a')) map.set('a', 'a');
  if (tgtPinSet.has('b')) map.set('b', 'b');

  // Carry-in / Borrow-in: cin↔bin (same logical role)
  const srcHasCin = srcDef.pins.some(p => p.id === 'cin');
  const srcHasBin = srcDef.pins.some(p => p.id === 'bin');
  if (srcHasCin && tgtPinSet.has('cin')) map.set('cin', 'cin');
  else if (srcHasCin && tgtPinSet.has('bin')) map.set('cin', 'bin');
  else if (srcHasBin && tgtPinSet.has('bin')) map.set('bin', 'bin');
  else if (srcHasBin && tgtPinSet.has('cin')) map.set('bin', 'cin');

  // Sum/Diff: sum↔diff (primary result)
  const srcHasSum = srcDef.pins.some(p => p.id === 'sum');
  const srcHasDiff = srcDef.pins.some(p => p.id === 'diff');
  if (srcHasSum && tgtPinSet.has('sum')) map.set('sum', 'sum');
  else if (srcHasSum && tgtPinSet.has('diff')) map.set('sum', 'diff');
  else if (srcHasDiff && tgtPinSet.has('diff')) map.set('diff', 'diff');
  else if (srcHasDiff && tgtPinSet.has('sum')) map.set('diff', 'sum');

  // Carry-out / Borrow-out: cout↔bout (same logical role)
  const srcHasCout = srcDef.pins.some(p => p.id === 'cout');
  const srcHasBout = srcDef.pins.some(p => p.id === 'bout');
  if (srcHasCout && tgtPinSet.has('cout')) map.set('cout', 'cout');
  else if (srcHasCout && tgtPinSet.has('bout')) map.set('cout', 'bout');
  else if (srcHasBout && tgtPinSet.has('bout')) map.set('bout', 'bout');
  else if (srcHasBout && tgtPinSet.has('cout')) map.set('bout', 'cout');

  return map;
}
