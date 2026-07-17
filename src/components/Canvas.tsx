import React, {
  useRef, useState, useCallback, useEffect, useMemo,
} from 'react';
import { useCircuitStore } from '../store/useCircuitStore';
import { COMPONENT_DEFS, getPinAbsPos } from '../engine/componentDefinitions';
import { GateSymbol } from './GateSymbol';
import { routeAllWires, buildPolylinePath } from '../engine/router';
import type { PlacedComponent, Wire, ComponentType, Point, TextBox } from '../types';

const snap20 = (v: number) => Math.round(v / 20) * 20;

// ── Pending-wire preview: smooth cubic bézier ────────────────

function buildPreviewPath(pts: Point[]): string {
  if (pts.length < 2) return '';
  const from = pts[0];
  const to   = pts[pts.length - 1];

  // For simple two-point, use a smooth cubic bézier
  if (pts.length === 2) {
    const dx = Math.abs(to.x - from.x);
    const cpOffset = Math.max(30, dx * 0.4);
    return `M ${from.x},${from.y} C ${from.x + cpOffset},${from.y} ${to.x - cpOffset},${to.y} ${to.x},${to.y}`;
  }

  // With waypoints, use bézier between consecutive points
  let d = `M ${from.x},${from.y}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1], cur = pts[i];
    const dx = Math.abs(cur.x - prev.x);
    const cpOffset = Math.max(20, dx * 0.35);
    d += ` C ${prev.x + cpOffset},${prev.y} ${cur.x - cpOffset},${cur.y} ${cur.x},${cur.y}`;
  }
  return d;
}

// ── Find nearest compatible pin during wiring ─────────────────

function findNearestSnapPin(
  mouseCanvas: Point,
  components: PlacedComponent[],
  pendingWire: { fromComponent: string; fromPin: string } | null,
  snapRadius: number,
): { compId: string; pinId: string; x: number; y: number; role: string } | null {
  if (!pendingWire) return null;
  let best: { compId: string; pinId: string; x: number; y: number; role: string; dist: number } | null = null;

  for (const comp of components) {
    const def = COMPONENT_DEFS[comp.type];
    for (const pin of def.pins) {
      // Only snap to compatible pins (input/select for forward wiring)
      if (pin.role === 'output') continue;
      if (comp.id === pendingWire.fromComponent) continue;

      const px = comp.x + pin.x;
      const py = comp.y + pin.y;
      const dist = Math.hypot(px - mouseCanvas.x, py - mouseCanvas.y);
      if (dist < snapRadius && (!best || dist < best.dist)) {
        best = { compId: comp.id, pinId: pin.id, x: px, y: py, role: pin.role, dist };
      }
    }
  }
  return best;
}

// ── Wire component ────────────────────────────────────────────

const WireEl = React.memo(function WireEl({
  wire, components, routedPts, isSimulating, selected,
  onSelect, onDelete, onBranch, onWaypointDragStart, onDeleteWaypoint,
}: {
  wire: Wire;
  components: PlacedComponent[];
  routedPts: Point[];
  isSimulating: boolean;
  selected: boolean;
  onSelect: (id: string, multi: boolean) => void;
  onDelete: (id: string) => void;
  onBranch: (wire: Wire, cx: number, cy: number) => void;
  onWaypointDragStart: (wireId: string, wpIndex: number) => void;
  onDeleteWaypoint: (wireId: string, wpIndex: number) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const fromComp = components.find(c => c.id === wire.fromComponent);
  const toComp = components.find(c => c.id === wire.toComponent);
  if (!fromComp || !toComp) return null;

  const wps = wire.waypoints ?? [];
  const path = buildPolylinePath(routedPts);

  // ── Colour & style ────────────────────────────────────────
  let stroke = '#1E3A5F';
  let strokeWidth = 1.8;
  let dashArray: string | undefined;
  let animated = false;
  let glowFilter: string | undefined;
  let extraClass = '';

  if (selected) {
    stroke = '#F59E0B';
    strokeWidth = 2.5;
    glowFilter = 'drop-shadow(0 0 6px rgba(245,158,11,0.4))';
  } else if (isSimulating) {
    if (wire.value === 1) {
      stroke = '#60A5FA';
      dashArray = '8 4';
      animated = true;
      extraClass = 'wire-sim-glow';
      glowFilter = 'drop-shadow(0 0 5px #3B82F680)';
      strokeWidth = 2.2;
    } else {
      stroke = '#2A3A50';
    }
  } else if (hovered) {
    stroke = '#4B8BF5';
    strokeWidth = 2.2;
    glowFilter = 'drop-shadow(0 0 4px rgba(75,139,245,0.3))';
  }

  const midPt = routedPts.length > 0 ? routedPts[Math.floor(routedPts.length / 2)] : { x: 0, y: 0 };

  return (
    <g
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onPointerDown={e => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (e.altKey) {
          onBranch(wire, e.clientX, e.clientY);
        } else {
          onSelect(wire.id, e.ctrlKey || e.metaKey);
        }
      }}
      onDoubleClick={(e) => { e.stopPropagation(); onDelete(wire.id); }}
    >
      {/* Wide invisible hit area */}
      <path d={path} fill="none" stroke="transparent" strokeWidth={14} style={{ cursor: 'pointer' }} />
      {/* Visible wire */}
      <path
        d={path} fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round" strokeLinejoin="round"
        className={animated ? 'wire-active' : extraClass || undefined}
        style={{
          strokeDasharray: dashArray,
          filter: glowFilter,
          transition: 'stroke 0.25s, stroke-width 0.15s, filter 0.3s',
        }}
      />
      {/* Waypoint circles — visible when hovered or selected */}
      {(hovered || selected) && wps.map((wp, i) => (
        <g key={`wp-${i}`}>
          {/* Outer glow ring */}
          <circle
            cx={wp.x} cy={wp.y} r={8}
            fill="none"
            stroke={selected ? '#F59E0B40' : '#3B82F640'}
            strokeWidth={2}
          />
          {/* Inner dot */}
          <circle
            cx={wp.x} cy={wp.y} r={5}
            fill={selected ? '#F59E0B' : '#3B82F6'}
            stroke="#0B1120" strokeWidth={1.5}
            style={{ cursor: 'grab' }}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (e.button === 0 || e.pointerType === 'touch') onWaypointDragStart(wire.id, i);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDeleteWaypoint(wire.id, i);
            }}
          />
        </g>
      ))}
      {/* Hover hint */}
      {hovered && (
        <g>
          {/* Value badge during simulation */}
          {isSimulating && (
            <g transform={`translate(${midPt.x},${midPt.y - 14})`}>
              <rect x={-12} y={-9} width={24} height={18} rx={5}
                fill={wire.value === 1 ? '#1D4ED8' : '#1A2744'}
                stroke={wire.value === 1 ? '#3B82F6' : '#1E3A5F'}
                strokeWidth={0.8} />
              <text x={0} y={5} textAnchor="middle" fontSize={10} fontWeight={700}
                fill={wire.value === 1 ? '#93C5FD' : '#475569'}
                fontFamily="JetBrains Mono, monospace">
                {wire.value}
              </text>
            </g>
          )}
          {/* Action hint */}
          {!isSimulating && (
            <text
              x={midPt.x} y={midPt.y - 10}
              textAnchor="middle" fontSize={8} fill="#475569"
              fontFamily="Inter,sans-serif" pointerEvents="none"
            >
              Alt+click branch · dbl-click delete
            </text>
          )}
        </g>
      )}
    </g>
  );
});

// ── Text box annotation ───────────────────────────────────────

const TB_COLORS = [
  { name: 'White',  value: '#FFFFFF' },
  { name: 'Blue',   value: '#60A5FA' },
  { name: 'Red',    value: '#F87171' },
  { name: 'Green',  value: '#34D399' },
  { name: 'Yellow', value: '#FCD34D' },
  { name: 'Purple', value: '#C084FC' },
];

const TextBoxEl = React.memo(function TextBoxEl({
  tb, selected, editing,
  onPointerDown, onDoubleClick,
}: {
  tb: TextBox;
  selected: boolean;
  editing: boolean;
  onPointerDown: (e: React.PointerEvent, id: string) => void;
  onDoubleClick: (id: string) => void;
}) {
  const lines = tb.text ? tb.text.split('\n') : [''];
  const lineH = tb.fontSize * 1.5;
  const boxH = Math.max(lineH, lines.length * lineH) + 8;
  const color = tb.color ?? '#FFFFFF';
  // Very subtle glow — low opacity so it doesn't overwhelm
  const glowFilter = `drop-shadow(0 0 5px ${color}55)`;

  return (
    <g
      transform={`translate(${tb.x},${tb.y})`}
      onPointerDown={(e) => { if (!e.isPrimary) return; e.stopPropagation(); onPointerDown(e, tb.id); }}
      onDoubleClick={(e) => { e.stopPropagation(); onDoubleClick(tb.id); }}
      style={{ cursor: 'move' }}
    >
      <rect
        x={0} y={0} width={tb.width} height={boxH}
        fill={selected ? 'rgba(59,130,246,0.07)' : 'transparent'}
        stroke={selected ? '#3B82F6' : editing ? '#3B82F6' : `${color}28`}
        strokeWidth={selected ? 1.5 : 1}
        strokeDasharray={selected || editing ? undefined : '5 3'}
        rx={4}
        style={{ filter: selected ? undefined : glowFilter }}
      />
      {!editing && lines.map((line, i) => (
        <text
          key={i}
          x={6} y={tb.fontSize + i * lineH + 2}
          fontSize={tb.fontSize}
          fill={color}
          fontFamily="Inter, ui-sans-serif, sans-serif"
          pointerEvents="none"
          style={{ filter: glowFilter }}
        >
          {line}
        </text>
      ))}
    </g>
  );
});

// ── Component node ────────────────────────────────────────────

const NodeEl = React.memo(function NodeEl({
  comp, selected, isSimulating,
  onMouseDown, onPinMouseDown, onPinMouseUp, onToggle, onPulse, onIncrement, onDecrement, onDpadToggle, onUdCtrInc, onUdCtrDec, onRngInc, onRngDec,
}: {
  comp: PlacedComponent;
  selected: boolean;
  isSimulating: boolean;
  onMouseDown: (e: React.PointerEvent, id: string) => void;
  onPinMouseDown: (e: React.PointerEvent, compId: string, pinId: string) => void;
  onPinMouseUp: (e: React.PointerEvent, compId: string, pinId: string) => void;
  onToggle: (id: string) => void;
  onPulse: (id: string) => void;
  onIncrement?: (id: string) => void;
  onDecrement?: (id: string) => void;
  onDpadToggle?: (id: string, direction: string) => void;
  onUdCtrInc?: (id: string) => void;
  onUdCtrDec?: (id: string) => void;
  onRngInc?: (id: string) => void;
  onRngDec?: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const def = COMPONENT_DEFS[comp.type];

  const handleMouseDown = useCallback((e: React.PointerEvent) => {
    if (!e.isPrimary) return;
    e.stopPropagation();
    if ((e.target as SVGElement).dataset.compPin) return;
    const action = (e.target as SVGElement).dataset.compAction;
    if (action === 'inc') { onIncrement?.(comp.id); return; }
    if (action === 'dec') { onDecrement?.(comp.id); return; }
    if (action?.startsWith('dpad-')) { onDpadToggle?.(comp.id, action.replace('dpad-', '')); return; }
    if (action === 'udctr-inc') { onUdCtrInc?.(comp.id); return; }
    if (action === 'udctr-dec') { onUdCtrDec?.(comp.id); return; }
    if (action === 'rng-inc') { onRngInc?.(comp.id); return; }
    if (action === 'rng-dec') { onRngDec?.(comp.id); return; }
    onMouseDown(e, comp.id);
  }, [comp.id, onMouseDown, onIncrement, onDecrement, onDpadToggle, onUdCtrInc, onUdCtrDec, onRngInc, onRngDec]);

  const handlePinDown = useCallback((e: React.PointerEvent, pinId: string) => {
    e.stopPropagation();
    onPinMouseDown(e, comp.id, pinId);
  }, [comp.id, onPinMouseDown]);

  const handlePinUp = useCallback((e: React.PointerEvent, pinId: string) => {
    e.stopPropagation();
    onPinMouseUp(e, comp.id, pinId);
  }, [comp.id, onPinMouseUp]);

  const handleDblClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (comp.type === 'TOGGLE') onToggle(comp.id);
    if (comp.type === 'PULSE') onPulse(comp.id);
  }, [comp.id, comp.type, onToggle, onPulse]);

  const isInput  = ['INPUT_0','INPUT_1','TOGGLE','CLOCK','PULSE'].includes(comp.type);
  const isOutput = ['LED','PROBE'].includes(comp.type);
  const showLabel = (isInput || isOutput) && comp.customLabel;

  const rotation = comp.rotation ?? 0;
  const rotTransform = rotation !== 0
    ? `translate(${comp.x},${comp.y}) rotate(${rotation},${def.width / 2},${def.height / 2})`
    : `translate(${comp.x},${comp.y})`;

  return (
    <g
      transform={rotTransform}
      onPointerDown={handleMouseDown}
      onDoubleClick={handleDblClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        cursor: isSimulating && (comp.type === 'TOGGLE' || comp.type === 'PULSE') ? 'pointer' : 'grab',
        transition: 'transform 0.08s',
      }}
    >
      <GateSymbol
        type={comp.type} width={def.width} height={def.height}
        selected={selected} isSimulating={isSimulating}
        pinValues={comp.pinValues} hovered={hovered}
      />

      {/* Custom signal label rendered above the component */}
      {showLabel && (
        <g pointerEvents="none">
          {/* Pill background */}
          <rect
            x={def.width / 2 - (comp.customLabel!.length * 4.2 + 12) / 2}
            y={-22}
            width={comp.customLabel!.length * 4.2 + 12}
            height={16}
            rx={4}
            fill={isInput ? '#0F1E3A' : '#0A1E1A'}
            stroke={isInput ? '#1E3A5F' : '#065F46'}
            strokeWidth={0.8}
          />
          <text
            x={def.width / 2}
            y={-11}
            textAnchor="middle"
            fontSize={9}
            fontWeight={600}
            fill={isInput ? '#60A5FA' : '#34D399'}
            fontFamily="JetBrains Mono, monospace"
          >
            {comp.customLabel}
          </text>
        </g>
      )}

      {/* Pin interaction zones */}
      {def.pins.map(pin => (
        <circle
          key={pin.id}
          cx={pin.x} cy={pin.y} r={8}
          fill="transparent"
          style={{ cursor: 'crosshair' }}
          onPointerDown={(e) => handlePinDown(e, pin.id)}
          onPointerUp={(e) => handlePinUp(e, pin.id)}
        />
      ))}
    </g>
  );
});

// ── Canvas ────────────────────────────────────────────────────

interface DragState {
  id: string;
  offsetX: number;
  offsetY: number;
  startX: number;
  startY: number;
  moved: boolean;
}

interface PanState {
  startMouseX: number;
  startMouseY: number;
  startPanX: number;
  startPanY: number;
}

interface SelectionBox {
  startX: number; startY: number;
  curX: number; curY: number;
}

interface WaypointDrag {
  wireId: string;
  wpIndex: number;
}

export const Canvas: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const touchState = useRef({
    initialDist: 0,
    initialZoom: 1,
    initialPanX: 0,
    initialPanY: 0,
    initialCX: 0,
    initialCY: 0,
  });
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    components, wires, selectedIds, zoom, panX, panY,
    isSimulating, pendingWire,
    moveComponent, deleteSelected,
    selectId, selectIds, clearSelection,
    startWire, addWaypoint, completeWire, cancelWire, deleteWire,
    moveWaypoint, deleteWaypoint,
    setZoom, setPan, toggleSwitch, pulseButton, rotateSelected, probedWireIds,
    toolMode, textBoxes, addTextBox, updateTextBox, updateTextBoxColor, moveTextBox,
    incrementBinCtr, decrementBinCtr, toggleDpad, setUdCtrWidth, setRngWidth,
  } = useCircuitStore();

  // Obstacle-aware routed paths for all committed wires
  // We hash ONLY the physical layout (x,y positions and wire connections).
  // This completely prevents the expensive pathfinding algorithm from running during simulation 
  // when component object references change purely due to pin signal changes!
  const layoutHash = components.map(c => `${c.id}:${c.x},${c.y},${c.rotation ?? 0}`).join('|') + '--' + wires.length;

  const routedPaths = useMemo(
    () => routeAllWires(components, wires),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layoutHash]
  );

  // Fan-out junction points — output pins with 2+ outgoing wires
  const junctionPoints = useMemo(() => {
    const counts = new Map<string, { x: number; y: number; count: number }>();
    for (const w of wires) {
      const key = `${w.fromComponent}:${w.fromPin}`;
      if (!counts.has(key)) {
        const comp = components.find(c => c.id === w.fromComponent);
        if (!comp) continue;
        const pos = getPinAbsPos(comp, w.fromPin);
        counts.set(key, { x: pos.x, y: pos.y, count: 0 });
      }
      counts.get(key)!.count++;
    }
    return Array.from(counts.values()).filter(v => v.count >= 2);
  }, [wires, components]);

  const [drag, setDrag] = useState<DragState | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panState, setPanState] = useState<PanState | null>(null);
  const [selBox, setSelBox] = useState<SelectionBox | null>(null);
  const [mouseCanvas, setMouseCanvas] = useState({ x: 0, y: 0 });
  const [spaceDown, setSpaceDown] = useState(false);
  const [shiftDown, setShiftDown] = useState(false);
  const [wpDrag, setWpDrag] = useState<WaypointDrag | null>(null);
  const [snapLines, setSnapLines] = useState<{ x?: number, y?: number }>({});
  const [editingTextBoxId, setEditingTextBoxId] = useState<string | null>(null);
  const [showDemo, setShowDemo] = useState(false);
  const draggedType = useCircuitStore(s => s.draggedType);
  const dragHoverPos = useCircuitStore(s => s.dragHoverPos);

  // ── Nearest snap pin during wiring ────────────────────────
  const snapPin = useMemo(() =>
    findNearestSnapPin(mouseCanvas, components, pendingWire, 30),
    [mouseCanvas, components, pendingWire]
  );

  // ── Coordinate utilities ────────────────────────────────────

  const toCanvas = useCallback((clientX: number, clientY: number) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: (clientX - rect.left - panX) / zoom,
      y: (clientY - rect.top - panY) / zoom,
    };
  }, [panX, panY, zoom]);

  // ── Keyboard shortcuts ──────────────────────────────────────

  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === ' ') { e.preventDefault(); setSpaceDown(true); }
      if (e.key === 'Shift') setShiftDown(true);
      
      if (e.key === 'Escape') { 
        useCircuitStore.getState().cancelWire(); 
        useCircuitStore.getState().clearSelection(); 
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !e.ctrlKey) {
        deleteSelected();
      }
      
      // Tool Hotkeys
      if (e.key === 'v' || e.key === 'V') useCircuitStore.getState().setToolMode('SELECT');
      if (e.key === 'w' || e.key === 'W') useCircuitStore.getState().setToolMode('WIRE');
      if (e.key === 'h' || e.key === 'H') useCircuitStore.getState().setToolMode('PAN');
      if (e.key === 'p' || e.key === 'P') useCircuitStore.getState().setToolMode('PROBE');
      if (e.key === 't' || e.key === 'T') useCircuitStore.getState().setToolMode('TEXT');
      if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey) useCircuitStore.getState().rotateSelected();
      
      // View Hotkeys
      if (e.key === 'f' || e.key === 'F') useCircuitStore.getState().resetView();
      if (e.ctrlKey && e.key === '0') { e.preventDefault(); useCircuitStore.getState().setZoom(1); }
      if (e.ctrlKey && e.key === 'a') { e.preventDefault(); useCircuitStore.getState().selectAll(); }
      if (e.ctrlKey && (e.key === '=' || e.key === '+')) { e.preventDefault(); useCircuitStore.getState().setZoom(useCircuitStore.getState().zoom * 1.15); }
      if (e.ctrlKey && e.key === '-') { e.preventDefault(); useCircuitStore.getState().setZoom(useCircuitStore.getState().zoom * 0.85); }
      
      // History
      if (e.ctrlKey && e.key === 'z') { e.preventDefault(); useCircuitStore.getState().undo(); }
      if (e.ctrlKey && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault(); useCircuitStore.getState().redo();
      }
      if (e.ctrlKey && e.key === 's') { e.preventDefault(); useCircuitStore.getState().saveProject(); }
      
      // Copy & Paste
      if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
        e.preventDefault();
        useCircuitStore.getState().copySelection();
      }
      if (e.ctrlKey && (e.key === 'v' || e.key === 'V')) {
        e.preventDefault();
        useCircuitStore.getState().pasteSelection();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') setSpaceDown(false);
      if (e.key === 'Shift') setShiftDown(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [deleteSelected]);

  // ── Wire click ──────────────────────────────────────────────

  const handleWireClick = useCallback((id: string, multi?: boolean) => {
    const toolMode = useCircuitStore.getState().toolMode;
    if (toolMode === 'PROBE') {
      useCircuitStore.getState().toggleProbe(id);
    } else {
      selectId(id, multi);
    }
  }, [selectId]);

  // ── Mouse down on component ─────────────────────────────────

  const handleCompMouseDown = useCallback((e: React.PointerEvent, id: string) => {
    if (e.button !== 0 && e.pointerType !== 'touch') return;
    // Do NOT capture here — capture is set lazily in handleSvgMouseMove once drag
    // movement is confirmed. Early capture steals pointerup from the component
    // element and breaks click / dblclick (toggle, pulse).

    // If drawing a wire, cancel it rather than starting a drag
    if (useCircuitStore.getState().pendingWire) {
      cancelWire();
      return;
    }

    const pos = toCanvas(e.clientX, e.clientY);
    const comp = useCircuitStore.getState().components.find(c => c.id === id);
    if (!comp) return;

    if (!selectedIds.includes(id)) {
      selectId(id, e.ctrlKey || e.metaKey || e.shiftKey);
    }
    setDrag({
      id, moved: false,
      offsetX: pos.x - comp.x,
      offsetY: pos.y - comp.y,
      startX: comp.x, startY: comp.y,
    });
  }, [toCanvas, selectedIds, selectId, cancelWire]);

  // ── Mouse down on pin ───────────────────────────────────────

  const handlePinMouseDown = useCallback((
    e: React.PointerEvent, compId: string, pinId: string
  ) => {
    if (e.button !== 0 && e.pointerType !== 'touch') return;
    const comps = useCircuitStore.getState().components;
    const comp = comps.find(c => c.id === compId);
    if (!comp) return;
    const def = COMPONENT_DEFS[comp.type];
    const pin = def.pins.find(p => p.id === pinId);
    if (!pin) return;

    const pw = useCircuitStore.getState().pendingWire;

    if (pw && pin.role === 'output') {
      // Redirect: cancel current wire and start fresh from this output
      cancelWire();
      const absPos = getPinAbsPos(comp, pinId);
      startWire({ fromComponent: compId, fromPin: pinId, fromX: absPos.x, fromY: absPos.y, waypoints: [] });
      return;
    }

    if (pw) {
      // Pending wire exists — let mouseUp handle completion on input pins
      return;
    }

    if (pin.role === 'output') {
      const absPos = getPinAbsPos(comp, pinId);
      startWire({ fromComponent: compId, fromPin: pinId, fromX: absPos.x, fromY: absPos.y, waypoints: [] });
    }
  }, [pendingWire, startWire, cancelWire]);

  const handlePinMouseUp = useCallback((
    e: React.PointerEvent, compId: string, pinId: string
  ) => {
    const pw = useCircuitStore.getState().pendingWire;
    if (!pw) return;
    const comp = useCircuitStore.getState().components.find(c => c.id === compId);
    if (!comp) return;
    const def = COMPONENT_DEFS[comp.type];
    const pin = def.pins.find(p => p.id === pinId);
    if (!pin) return;
    if (pin.role === 'input' || pin.role === 'select') {
      completeWire(compId, pinId);
    }
  }, [completeWire]);

  const handleWireBranch = useCallback((wire: Wire, cx: number, cy: number) => {
    const pos = toCanvas(cx, cy);
    useCircuitStore.getState().branchWire(wire.id, { x: snap20(pos.x), y: snap20(pos.y) });
  }, [toCanvas]);

  const handleBgMouseDown = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    const toolMode = useCircuitStore.getState().toolMode;
    if (e.button === 1 || spaceDown || toolMode === 'PAN') {
      e.preventDefault();
      setIsPanning(true);
      setPanState({
        startMouseX: e.clientX,
        startMouseY: e.clientY,
        startPanX: panX,
        startPanY: panY,
      });
      return;
    }
    
    if (e.button === 0 && (shiftDown || toolMode === 'SELECT')) {
      const pos = toCanvas(e.clientX, e.clientY);
      setSelBox({ startX: pos.x, startY: pos.y, curX: pos.x, curY: pos.y });
      if (!e.ctrlKey && !e.metaKey) {
        clearSelection();
      }
    }
  }, [panX, panY, spaceDown, shiftDown, toCanvas, clearSelection]);

  const handleWaypointDragStart = useCallback((wireId: string, wpIndex: number) => {
    setWpDrag({ wireId, wpIndex });
  }, []);

  const handleDeleteWaypoint = useCallback((wireId: string, wpIndex: number) => {
    deleteWaypoint(wireId, wpIndex);
  }, [deleteWaypoint]);

  const handleTbMouseDown = useCallback((e: React.PointerEvent, id: string) => {
    if (e.button !== 0 && e.pointerType !== 'touch') return;
    // Lazy capture — same as handleCompMouseDown.
    const pos = toCanvas(e.clientX, e.clientY);
    const tb = useCircuitStore.getState().textBoxes.find(t => t.id === id);
    if (!tb) return;
    if (!selectedIds.includes(id)) selectId(id, e.ctrlKey || e.metaKey || e.shiftKey);
    setDrag({ id, moved: false, offsetX: pos.x - tb.x, offsetY: pos.y - tb.y, startX: tb.x, startY: tb.y });
  }, [toCanvas, selectedIds, selectId]);

  const handleTbDoubleClick = useCallback((id: string) => {
    setEditingTextBoxId(id);
  }, []);

  // ── SVG mouse events ────────────────────────────────────────

  const handleSvgMouseDown = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!e.isPrimary) return;
    const tm = useCircuitStore.getState().toolMode;
    if (e.button !== 0 && e.button !== 1 && e.pointerType !== 'touch') return;

    // Middle click, Spacebar, or explicit PAN mode -> PAN
    if (e.button === 1 || spaceDown || tm === 'PAN') {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsPanning(true);
      setPanState({
        startMouseX: e.clientX, startMouseY: e.clientY,
        startPanX: panX, startPanY: panY,
      });
      return;
    }

    // TEXT tool: place a new text box on empty canvas click
    if (tm === 'TEXT' && !pendingWire) {
      const pos = toCanvas(e.clientX, e.clientY);
      const id = addTextBox(pos.x, pos.y);
      setEditingTextBoxId(id);
      return;
    }

    if (pendingWire) {
      // If near a snap pin, complete the wire
      if (snapPin) {
        completeWire(snapPin.compId, snapPin.pinId);
        return;
      }
      // Single click on empty canvas → add waypoint
      const pos = toCanvas(e.clientX, e.clientY);
      addWaypoint({ x: snap20(pos.x), y: snap20(pos.y) });
      return;
    }

    // Start selection box — wire/component elements stop propagation on onPointerDown,
    // so this code only runs for genuine background clicks.
    e.currentTarget.setPointerCapture(e.pointerId);
    const pos = toCanvas(e.clientX, e.clientY);
    if (!e.ctrlKey && !e.metaKey) clearSelection();
    setSelBox({ startX: pos.x, startY: pos.y, curX: pos.x, curY: pos.y });
  }, [spaceDown, panX, panY, pendingWire, snapPin, addWaypoint, completeWire, toCanvas, clearSelection, addTextBox]);

  // Right-click cancels wiring
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    if (pendingWire) {
      e.preventDefault();
      cancelWire();
    }
  }, [pendingWire, cancelWire]);

  const handleSvgMouseMove = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!e.isPrimary) return;
    const pos = toCanvas(e.clientX, e.clientY);
    setMouseCanvas(pos);

    if (isPanning && panState) {
      const dx = e.clientX - panState.startMouseX;
      const dy = e.clientY - panState.startMouseY;
      setPan(panState.startPanX + dx, panState.startPanY + dy);
      return;
    }

    if (wpDrag) {
      moveWaypoint(wpDrag.wireId, wpDrag.wpIndex, snap20(pos.x), snap20(pos.y));
      return;
    }

    if (drag) {
      const newX = pos.x - drag.offsetX;
      const newY = pos.y - drag.offsetY;
      const moved = Math.abs(newX - drag.startX) > 3 || Math.abs(newY - drag.startY) > 3;
      if (moved && !drag.moved) {
        setDrag(d => d ? { ...d, moved: true } : d);
        // Lazy capture: only grab pointer now that we know it's a real drag,
        // so quick clicks/double-clicks are not intercepted.
        svgRef.current?.setPointerCapture(e.pointerId);
      }

      const store = useCircuitStore.getState();
      const comps = store.components;
      const sel = store.selectedIds;
      
      let sLines: {x?: number, y?: number} = {};
      const snappedX = Math.round(newX / 20) * 20;
      const snappedY = Math.round(newY / 20) * 20;

      if (sel.length <= 1 || !sel.includes(drag.id)) {
        for (const c of comps) {
          if (c.id === drag.id) continue;
          if (c.x === snappedX) sLines.x = snappedX;
          if (c.y === snappedY) sLines.y = snappedY;
        }
      }
      setSnapLines(sLines);

      if (sel.length > 1 && sel.includes(drag.id)) {
        const comp = comps.find(c => c.id === drag.id);
        const tb = !comp ? store.textBoxes.find(t => t.id === drag.id) : null;
        const curX = comp ? comp.x : (tb ? tb.x : drag.startX);
        const curY = comp ? comp.y : (tb ? tb.y : drag.startY);
        const dx = snappedX - curX;
        const dy = snappedY - curY;
        if (dx !== 0 || dy !== 0) store.moveSelected(dx, dy);
      } else {
        const tb = store.textBoxes.find(t => t.id === drag.id);
        if (tb) {
          moveTextBox(drag.id, snap20(newX), snap20(newY));
        } else {
          moveComponent(drag.id, newX, newY);
        }
      }
      return;
    }

    if (selBox) {
      setSelBox(b => b ? { ...b, curX: pos.x, curY: pos.y } : b);
    }
  }, [toCanvas, isPanning, panState, wpDrag, drag, selBox, setPan, moveWaypoint, moveComponent]);

  const handleSvgMouseUp = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!e.isPrimary) return;
    if (isPanning) {
      setIsPanning(false);
      setPanState(null);
      return;
    }

    if (wpDrag) {
      useCircuitStore.getState()._pushHistory();
      setWpDrag(null);
      return;
    }

    if (drag) {
      setSnapLines({});
      if (!drag.moved) {
        selectId(drag.id, e.ctrlKey || e.metaKey || e.shiftKey);
      } else {
        useCircuitStore.getState()._pushHistory();
      }
      setDrag(null);
      return;
    }

    if (selBox) {
      const x1 = Math.min(selBox.startX, selBox.curX);
      const y1 = Math.min(selBox.startY, selBox.curY);
      const x2 = Math.max(selBox.startX, selBox.curX);
      const y2 = Math.max(selBox.startY, selBox.curY);
      const w = x2 - x1, h = y2 - y1;
      if (w > 5 || h > 5) {
        const comps = useCircuitStore.getState().components;
        const newIds = comps
          .filter(c => {
            const def = COMPONENT_DEFS[c.type];
            const rot = c.rotation ?? 0;
            const W = def.width, H = def.height;
            const bx = (rot === 90 || rot === 270) ? c.x + (W - H) / 2 : c.x;
            const by = (rot === 90 || rot === 270) ? c.y + (H - W) / 2 : c.y;
            const bw = (rot === 90 || rot === 270) ? H : W;
            const bh = (rot === 90 || rot === 270) ? W : H;
            return bx + bw > x1 && bx < x2 && by + bh > y1 && by < y2;
          })
          .map(c => c.id);
        const tbIds = useCircuitStore.getState().textBoxes
          .filter(tb => tb.x + tb.width > x1 && tb.x < x2 && tb.y + 40 > y1 && tb.y < y2)
          .map(tb => tb.id);
        const combined = [...newIds, ...tbIds];
        if (e.shiftKey || shiftDown) {
          const existingIds = useCircuitStore.getState().selectedIds;
          selectIds(Array.from(new Set([...existingIds, ...combined])));
        } else {
          selectIds(combined);
        }
      }
      setSelBox(null);
    }
  }, [isPanning, wpDrag, drag, selBox, selectId, selectIds]);

  // ── Touch events (Mobile/Tablet) ───────────────────────────

  const handleTouchStart = useCallback((e: React.TouchEvent<SVGSVGElement>) => {
    if (e.touches.length === 2) {
      // Cancel any single-finger drag/selection before entering pinch-zoom
      setDrag(null); setSelBox(null); setWpDrag(null);
      e.preventDefault(); // prevent native pinch zoom
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      touchState.current = {
        initialDist: Math.hypot(dx, dy),
        initialZoom: zoom,
        initialPanX: panX,
        initialPanY: panY,
        initialCX: cx,
        initialCY: cy,
      };
      setIsPanning(true);
    } else if (e.touches.length === 1) {
      // Allow browser to translate 1-finger touch to mouse events for selection/dragging
    }
  }, [zoom, panX, panY]);

  const handleTouchMove = useCallback((e: React.TouchEvent<SVGSVGElement>) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      
      const dist = Math.hypot(dx, dy);
      const scale = touchState.current.initialDist > 0 ? dist / touchState.current.initialDist : 1;
      
      let newZoom = touchState.current.initialZoom * scale;
      newZoom = Math.max(0.25, Math.min(4.0, newZoom));
      
      const rect = svgRef.current!.getBoundingClientRect();
      const mx = touchState.current.initialCX - rect.left;
      const my = touchState.current.initialCY - rect.top;
      
      const panShiftX = cx - touchState.current.initialCX;
      const panShiftY = cy - touchState.current.initialCY;
      
      const newPanX = mx - (mx - touchState.current.initialPanX) * (newZoom / touchState.current.initialZoom) + panShiftX;
      const newPanY = my - (my - touchState.current.initialPanY) * (newZoom / touchState.current.initialZoom) + panShiftY;
      
      setZoom(newZoom);
      setPan(newPanX, newPanY);
    }
  }, [setZoom, setPan]);

  const handleTouchEnd = useCallback((e: React.TouchEvent<SVGSVGElement>) => {
    if (e.touches.length < 2) {
      setIsPanning(false);
    }
  }, []);

  // ── Zoom on wheel ───────────────────────────────────────────

  const handleWheel = useCallback((e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    
    // We use deltaMode to distinguish between Mouse Wheel and Trackpad pan
    // Trackpads usually fire DOM_DELTA_PIXEL (0), Mouse wheels fire DOM_DELTA_LINE (1) or PAGE (2)
    const isTrackpadPan = !e.ctrlKey && !e.metaKey && e.deltaMode === 0;

    if (isTrackpadPan) {
      // Two-finger pan (trackpad)
      setPan(panX - e.deltaX, panY - e.deltaY);
    } else {
      // Mouse Wheel OR Trackpad Pinch -> Zoom
      // For mouse wheel, deltaY is usually much larger (e.g., 100). For trackpad pinch, it's small.
      const isPinch = e.ctrlKey || e.metaKey;
      let factor = 1.0;
      if (isPinch) {
        // Reduced sensitivity for trackpad pinch by scaling dynamically with deltaY
        factor = 1 - (Math.max(-50, Math.min(50, e.deltaY)) * 0.004); 
      } else {
        factor = e.deltaY < 0 ? 1.15 : 0.85; // Faster step zoom for mouse wheel
      }
      
      const rect = svgRef.current!.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const newZoom = Math.max(0.25, Math.min(4.0, zoom * factor));
      const newPanX = mx - (mx - panX) * (newZoom / zoom);
      const newPanY = my - (my - panY) * (newZoom / zoom);
      
      setZoom(newZoom);
      setPan(newPanX, newPanY);
    }
  }, [zoom, panX, panY, setZoom, setPan]);

  // Native non-passive listeners to prevent entire website from zooming/panning
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const preventZoom = (e: WheelEvent) => e.preventDefault();
    const preventTouch = (e: TouchEvent) => { if (e.touches.length === 2) e.preventDefault(); };
    el.addEventListener('wheel', preventZoom, { passive: false });
    el.addEventListener('touchmove', preventTouch, { passive: false });
    return () => {
      el.removeEventListener('wheel', preventZoom);
      el.removeEventListener('touchmove', preventTouch);
    }
  }, []);

  // ── Selection box coords ────────────────────────────────────

  const selBoxRect = useMemo(() => {
    if (!selBox) return null;
    return {
      x: Math.min(selBox.startX, selBox.curX),
      y: Math.min(selBox.startY, selBox.curY),
      w: Math.abs(selBox.curX - selBox.startX),
      h: Math.abs(selBox.curY - selBox.startY),
    };
  }, [selBox]);

  // ── Cursor style ────────────────────────────────────────────

  const cursorStyle = spaceDown || isPanning
    ? (isPanning ? 'grabbing' : 'grab')
    : pendingWire ? 'crosshair'
    : toolMode === 'TEXT' ? 'text'
    : 'default';

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  return (
    <div
      id="canvas-container"
      ref={containerRef}
      style={{
        position: 'absolute', inset: 0, overflow: 'hidden',
        background: 'var(--canvas-bg, var(--bg))',
      }}
      onContextMenu={handleContextMenu}
    >
      <svg
        ref={svgRef}
        width="100%" height="100%"
        style={{ display: 'block', cursor: cursorStyle, touchAction: 'none' }}
        onPointerDown={handleSvgMouseDown}
        onPointerMove={handleSvgMouseMove}
        onPointerUp={handleSvgMouseUp}
        onMouseLeave={() => { setDrag(null); setIsPanning(false); setSelBox(null); setWpDrag(null); }}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <defs>
          {/* Fine grid */}
          <pattern id="grid-small" x={panX % (20 * zoom)} y={panY % (20 * zoom)}
            width={20 * zoom} height={20 * zoom} patternUnits="userSpaceOnUse" overflow="visible">
            <circle cx={0} cy={0} r={1.2} fill="var(--grid-dot)" opacity={0.4} />
          </pattern>
          {/* Major grid (every 5 cells) */}
          <pattern id="grid-major" x={panX % (100 * zoom)} y={panY % (100 * zoom)}
            width={100 * zoom} height={100 * zoom} patternUnits="userSpaceOnUse" overflow="visible">
            <rect width={100 * zoom} height={100 * zoom} fill="url(#grid-small)" />
            <circle cx={0} cy={0} r={2.2} fill="var(--grid-dot)" opacity={0.8} />
          </pattern>
          {/* Glow filter */}
          <filter id="glow-blue" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation={3} result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          {/* Snap ring glow filter */}
          <filter id="snap-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur in="SourceGraphic" stdDeviation={4} result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Grid */}
        <rect width="100%" height="100%" fill="url(#grid-major)" />

        {/* Main transform group */}
        <g transform={`translate(${panX},${panY}) scale(${zoom})`}>

          {/* Origin crosshair — subtle reference point */}
          <g opacity={0.15} pointerEvents="none">
            <line x1={-12} y1={0} x2={12} y2={0} stroke="#3B82F6" strokeWidth={1} />
            <line x1={0} y1={-12} x2={0} y2={12} stroke="#3B82F6" strokeWidth={1} />
            <circle cx={0} cy={0} r={2} fill="#3B82F6" />
          </g>

          {/* Wires */}
          {wires.map(w => (
            <WireEl
              key={w.id} wire={w} components={components}
              routedPts={routedPaths.get(w.id) ?? []}
              isSimulating={isSimulating} selected={selectedSet.has(w.id)}
              onSelect={handleWireClick} onDelete={deleteWire}
              onBranch={handleWireBranch}
              onWaypointDragStart={handleWaypointDragStart}
              onDeleteWaypoint={handleDeleteWaypoint}
            />
          ))}

          {/* Probes */}
          {probedWireIds.map(wid => {
            const w = wires.find(x => x.id === wid);
            if (!w) return null;
            const src = components.find(c => c.id === w.fromComponent);
            if (!src) return null;
            const def = COMPONENT_DEFS[src.type];
            if (!def) return null;
            const pin = def.pins.find(p => p.id === w.fromPin);
            if (!pin) return null;
            
            const pos = getPinAbsPos(src, w.fromPin);
            return (
              <g key={`probe-${wid}`} pointerEvents="none">
                <circle cx={pos.x} cy={pos.y} r={10} fill="none" stroke="#F59E0B" strokeWidth={2} opacity={0.8} />
                <path d={`M${pos.x} ${pos.y-6} v12 M${pos.x-6} ${pos.y} h12`} stroke="#F59E0B" strokeWidth={2} />
              </g>
            );
          })}

          {/* Junction dots — shown where one output drives multiple wires */}
          {junctionPoints.map((jp, i) => (
            <g key={`junc-${i}`}>
              <circle
                cx={jp.x} cy={jp.y} r={4}
                fill={isSimulating ? '#3B82F6' : '#4B6EAF'}
                stroke="#0B1120" strokeWidth={1.5}
                pointerEvents="none"
                style={{
                  filter: isSimulating ? 'drop-shadow(0 0 4px #3B82F6)' : 'none',
                }}
              />
            </g>
          ))}

          {/* Pending wire being drawn */}
          {pendingWire && (() => {
            const wps = pendingWire.waypoints ?? [];
            const target = snapPin ? { x: snapPin.x, y: snapPin.y } : mouseCanvas;
            const allPts: Point[] = [
              { x: pendingWire.fromX, y: pendingWire.fromY },
              ...wps,
              target,
            ];
            const path = buildPreviewPath(allPts);
            return (
              <g>
                {/* Preview wire — smooth bézier */}
                <path d={path} fill="none" stroke="#60A5FA" strokeWidth={2}
                  strokeDasharray="6 4" strokeLinecap="round" opacity={0.8}
                  style={{ filter: 'drop-shadow(0 0 4px #3B82F640)' }} />
                {/* Waypoint dots */}
                {wps.map((wp, i) => (
                  <circle key={i} cx={wp.x} cy={wp.y} r={4}
                    fill="#3B82F6" stroke="#0B1120" strokeWidth={1.5} opacity={0.9}
                    pointerEvents="none" />
                ))}
                {/* Mouse follow dot */}
                {!snapPin && (
                  <circle cx={mouseCanvas.x} cy={mouseCanvas.y} r={5}
                    fill="#60A5FA" opacity={0.6} pointerEvents="none"
                    style={{ filter: 'drop-shadow(0 0 6px #3B82F6)' }} />
                )}
                {/* Snap target ring — glowing ring on nearby compatible pin */}
                {snapPin && (
                  <g>
                    <circle cx={snapPin.x} cy={snapPin.y} r={12}
                      fill="none" stroke="#60A5FA" strokeWidth={2} opacity={0.6}
                      style={{ filter: 'url(#snap-glow)' }} />
                    <circle cx={snapPin.x} cy={snapPin.y} r={6}
                      fill="#3B82F6" stroke="#0B1120" strokeWidth={1.5}
                      style={{ filter: 'drop-shadow(0 0 8px #3B82F6)' }} />
                    {/* Label */}
                    <text x={snapPin.x} y={snapPin.y - 16}
                      textAnchor="middle" fontSize={9} fontWeight={600}
                      fill="#60A5FA" fontFamily="Inter,sans-serif"
                      pointerEvents="none">
                      Click to connect
                    </text>
                  </g>
                )}
              </g>
            );
          })()}

          {/* Text Boxes */}
          {textBoxes.map(tb => (
            <TextBoxEl
              key={tb.id}
              tb={tb}
              selected={selectedSet.has(tb.id)}
              editing={editingTextBoxId === tb.id}
              onPointerDown={handleTbMouseDown}
              onDoubleClick={handleTbDoubleClick}
            />
          ))}

          {/* Components */}
          {components.map(comp => {
            const def = COMPONENT_DEFS[comp.type];
            // Viewport Virtualization / Culling 
            const vpL = -panX / zoom;
            const vpR = (-panX + window.innerWidth) / zoom;
            const vpT = -panY / zoom;
            const vpB = (-panY + window.innerHeight) / zoom;
            
            // Add a generous 200px overscan margin for smooth panning and shadows.
            // Use the larger dimension so rotated components aren't clipped early.
            const cullW = Math.max(def.width, def.height);
            const cullH = cullW;
            if (
              comp.x + cullW + 200 < vpL ||
              comp.x - 200 > vpR ||
              comp.y + cullH + 200 < vpT ||
              comp.y - 200 > vpB
            ) {
              return null; // Completely remove off-screen nodes from React tree!
            }

            return (
              <NodeEl
                key={comp.id} comp={comp}
                selected={selectedSet.has(comp.id)}
                isSimulating={isSimulating}
                onMouseDown={handleCompMouseDown}
                onPinMouseDown={handlePinMouseDown}
                onPinMouseUp={handlePinMouseUp}
                onToggle={toggleSwitch}
                onPulse={pulseButton}
                onIncrement={incrementBinCtr}
                onDecrement={decrementBinCtr}
                onDpadToggle={toggleDpad}
                onUdCtrInc={(id: string) => {
                  const c = components.find(x => x.id === id);
                  if (c) setUdCtrWidth(id, (c.pinValues['_bitWidth'] ?? 4) + 1);
                }}
                onUdCtrDec={(id: string) => {
                  const c = components.find(x => x.id === id);
                  if (c) setUdCtrWidth(id, (c.pinValues['_bitWidth'] ?? 4) - 1);
                }}
                onRngInc={(id: string) => {
                  const c = components.find(x => x.id === id);
                  if (c) setRngWidth(id, (c.pinValues['_bitWidth'] ?? 4) + 1);
                }}
                onRngDec={(id: string) => {
                  const c = components.find(x => x.id === id);
                  if (c) setRngWidth(id, (c.pinValues['_bitWidth'] ?? 4) - 1);
                }}
              />
            );
          })}

          {/* Selection box */}
          {selBoxRect && selBoxRect.w > 2 && selBoxRect.h > 2 && (
            <rect
              x={selBoxRect.x} y={selBoxRect.y} width={selBoxRect.w} height={selBoxRect.h}
              fill="rgba(59,130,246,0.06)" stroke="#3B82F6" strokeWidth={1}
              strokeDasharray="6 3" pointerEvents="none"
              rx={3}
            />
          )}

          {/* Drag Hover Preview */}
          {dragHoverPos && draggedType && COMPONENT_DEFS[draggedType] && (
            <rect
              x={dragHoverPos.x}
              y={dragHoverPos.y}
              width={COMPONENT_DEFS[draggedType].width}
              height={COMPONENT_DEFS[draggedType].height}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              pointerEvents="none"
              rx={COMPONENT_DEFS[draggedType].height > 30 ? 6 : 4}
            />
          )}
        </g>
      </svg>

      {/* Empty state */}
      {components.length === 0 && (
        <div style={{
          position: 'absolute', inset: 0, display: 'flex',
          flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          pointerEvents: 'none',
          paddingBottom: '8vh',
        }}>
          <img
            src="/images/logo.png"
            alt="SchematicLab"
            style={{ width: 'min(58vw, 58vh)', objectFit: 'contain' }}
          />

          <p style={{
            margin: '20px 0 0', fontSize: 22, fontWeight: 700,
            color: 'var(--text)', letterSpacing: '-0.01em',
          }}>
            Welcome to <span style={{ color: '#A78BFA' }}>SchematicLab</span>
          </p>

          <p style={{
            margin: '10px 0 0', fontSize: 13,
            color: 'var(--text-muted)', letterSpacing: '0.01em',
          }}>
            Drag &amp; drop components from the sidebar to start
          </p>

          {/* Demo button + credit — needs pointer events */}
          <div style={{ pointerEvents: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, marginTop: 24 }}>
            <button
              onClick={() => setShowDemo(true)}
              style={{
                padding: '9px 28px', borderRadius: 20,
                background: 'linear-gradient(135deg, #4C1D95, #1D4ED8)',
                border: 'none', color: '#E0D9FF',
                fontSize: 13, fontWeight: 600, cursor: 'pointer',
                boxShadow: '0 4px 16px rgba(139,92,246,0.35)',
                transition: 'transform 0.15s, box-shadow 0.15s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(139,92,246,0.5)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.boxShadow = '0 4px 16px rgba(139,92,246,0.35)';
              }}
            >
              Demo — How to use
            </button>

            <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>
              Built by <span style={{ color: '#A78BFA', fontWeight: 600 }}>Nikhil Prince Sodadasi</span>
            </span>
          </div>
        </div>
      )}

      {/* Demo modal */}
      {showDemo && (
        <div
          style={{
            position: 'absolute', inset: 0, zIndex: 50,
            background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(10px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '20px 16px',
          }}
          onClick={() => setShowDemo(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: 'var(--panel)',
              border: '1px solid rgba(139,92,246,0.25)',
              borderRadius: 24,
              padding: '32px 36px 28px',
              width: '92vw', maxWidth: 920,
              maxHeight: '92vh', display: 'flex', flexDirection: 'column',
              boxShadow: '0 40px 100px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)',
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 24, flexShrink: 0 }}>
              <img src="/images/logo.png" alt="" style={{ width: 56, height: 56, objectFit: 'contain' }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>
                  How to use <span style={{ color: '#A78BFA' }}>SchematicLab</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, fontWeight: 500 }}>
                  Everything you need to know — in one place
                </div>
              </div>
            </div>

            {/* Divider */}
            <div style={{
              height: 1, marginBottom: 24, flexShrink: 0,
              background: 'linear-gradient(90deg, transparent, rgba(139,92,246,0.4), transparent)',
            }} />

            {/* Card grid — equal height via grid stretch (default) */}
            <div style={{
              overflowY: 'auto', flex: 1,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gridAutoRows: '1fr',
              gap: 14,
              paddingRight: 6, marginRight: -6,
            }}>
              {([
                ['🧩', 'Add Components',   '#3B82F6', 'Drag any gate, input, output, or flip-flop from the left sidebar onto the canvas. A ghost outline shows exactly where it will land.'],
                ['🔌', 'Wire Them Up',     '#10B981', 'Click an output pin to start a wire, then an input pin to connect. Press W for Wire mode. Click empty canvas to add corner waypoints. Right-click to cancel.'],
                ['↗', 'Branch a Wire',    '#F59E0B', 'Alt+click anywhere on an existing wire to branch it — fan one signal to multiple inputs without redrawing from scratch.'],
                ['▶', 'Run Simulation',   '#A78BFA', 'Hit Run in the toolbar. Signals propagate instantly. Toggle switches, click Pulse buttons, or let the Clock auto-tick at your chosen Hz.'],
                ['🔢', 'Inputs & Counter', '#F472B6', 'Toggle switches flip 0/1. The Binary Counter (+/−) drives binary bits out. Set bit-width (2–8) from the Properties panel on the right.'],
                ['📊', 'Read Outputs',    '#34D399', 'LEDs light green when HIGH. The Logic Probe shows 0/1. The 7-Segment Display shows a hex digit driven by 4 input bits.'],
                ['🔬', 'Probe Waveforms', '#60A5FA', 'Switch to Probe mode (P) and click any wire to tag it. A live waveform chart at the bottom logs every signal change over time.'],
                ['⚙️', 'Properties Panel','#C084FC', 'Select any component to see its settings on the right — rename signals, set clock Hz, read live pin values, or change Binary Counter width.'],
                ['✨', 'Tidy Layout',     '#FCD34D', 'Click Tidy in the toolbar to auto-arrange by logic depth — inputs left, outputs right, gates in between, waypoints cleared for clean routing.'],
                ['🅣', 'Text Annotations','#67E8F9', 'Press T to drop floating text boxes. Double-click to edit. A 6-color picker appears while editing. Drag boxes freely just like components.'],
                ['💾', 'Save & Export',   '#86EFAC', 'Ctrl+S saves your project as JSON — reload any time with Load. Hit Export PNG to capture the full canvas as a high-res image.'],
              ] as [string, string, string, string][]).map(([icon, title, accent, desc]) => (
                <div
                  key={title}
                  style={{
                    background: 'var(--panel2)',
                    border: `1px solid var(--border)`,
                    borderTop: `2px solid ${accent}55`,
                    borderRadius: 14,
                    padding: '18px 18px 16px',
                    display: 'flex', flexDirection: 'column', gap: 10,
                    transition: 'border-color 0.2s, background 0.2s, transform 0.15s, box-shadow 0.2s',
                  }}
                  onMouseEnter={e => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderTopColor = accent;
                    el.style.background = 'var(--panel3)';
                    el.style.transform = 'translateY(-2px)';
                    el.style.boxShadow = `0 8px 24px rgba(0,0,0,0.2), 0 0 0 1px ${accent}22`;
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderTopColor = `${accent}55`;
                    el.style.background = 'var(--panel2)';
                    el.style.transform = 'none';
                    el.style.boxShadow = 'none';
                  }}
                >
                  {/* Icon */}
                  <div style={{
                    width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                    background: `${accent}18`,
                    border: `1px solid ${accent}30`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 18,
                  }}>
                    {icon}
                  </div>

                  {/* Title */}
                  <div style={{
                    fontSize: 13, fontWeight: 700, color: 'var(--text)',
                    letterSpacing: '-0.01em',
                  }}>
                    {title}
                  </div>

                  {/* Description — flex: 1 makes all cards same height */}
                  <div style={{
                    fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.7,
                    flex: 1,
                  }}>
                    {desc}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div style={{
              marginTop: 26, flexShrink: 0,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14,
            }}>
              {/* Divider */}
              <div style={{
                width: '100%', height: 1, marginBottom: 2,
                background: 'linear-gradient(90deg, transparent, rgba(139,92,246,0.3), transparent)',
              }} />

              <button
                onClick={() => setShowDemo(false)}
                style={{
                  padding: '14px 64px', borderRadius: 50,
                  background: 'linear-gradient(135deg, #6D28D9 0%, #2563EB 100%)',
                  border: 'none', color: '#EDE9FE',
                  fontSize: 15, fontWeight: 700, cursor: 'pointer',
                  letterSpacing: '0.01em',
                  boxShadow: '0 4px 20px rgba(109,40,217,0.45), inset 0 1px 0 rgba(255,255,255,0.12)',
                  transition: 'transform 0.15s, box-shadow 0.2s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 32px rgba(109,40,217,0.6), inset 0 1px 0 rgba(255,255,255,0.15)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = '0 4px 20px rgba(109,40,217,0.45), inset 0 1px 0 rgba(255,255,255,0.12)';
                }}
              >
                Got it, let's build!
              </button>

              <span style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.02em' }}>
                Built by{' '}
                <span style={{ color: '#7C5CBF', fontWeight: 600 }}>Nikhil Prince Sodadasi</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Top-left crosshair */}
      <svg style={{ position: 'absolute', top: 24, left: 24, pointerEvents: 'none', opacity: 0.5 }} width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth={1.5}>
        <line x1={12} y1={2} x2={12} y2={22} />
        <line x1={2} y1={12} x2={22} y2={12} />
      </svg>

      {/* Zoom level indicator */}
      <div style={{
        position: 'absolute', bottom: 16, right: 16, zIndex: 5,
        background: 'var(--panel2)',
        border: '1px solid var(--border)',
        borderRadius: 20, padding: '6px 14px',
        fontSize: 11, fontWeight: 700, color: 'var(--text)',
        pointerEvents: 'none',
      }}>
        {Math.round(zoom * 100)}%
      </div>

      {/* Pan mode indicator */}
      {spaceDown && (
        <div style={{
          position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)',
          background: 'var(--panel)', border: '1px solid var(--border2)',
          borderRadius: 8, padding: '5px 16px',
          fontSize: 11, color: 'var(--text-dim)', fontWeight: 500,
          pointerEvents: 'none',
          backdropFilter: 'blur(8px)',
        }}>
          ✋ Pan mode
        </div>
      )}

      {/* Text box editing overlay */}
      {editingTextBoxId && (() => {
        const tb = textBoxes.find(t => t.id === editingTextBoxId);
        if (!tb) return null;
        const color = tb.color ?? '#FFFFFF';
        const screenX = panX + tb.x * zoom;
        const screenY = panY + tb.y * zoom;
        return (
          <>
            {/* Color picker pill — floats above the textarea */}
            <div
              onMouseDown={(e) => e.preventDefault()}
              style={{
                position: 'absolute',
                left: screenX,
                top: screenY - 34,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: 'rgba(10,15,30,0.92)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 20,
                padding: '5px 10px',
                zIndex: 22,
                boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
              }}
            >
              {TB_COLORS.map(c => (
                <button
                  key={c.value}
                  title={c.name}
                  onMouseDown={(e) => { e.preventDefault(); updateTextBoxColor(tb.id, c.value); }}
                  style={{
                    width: 16, height: 16,
                    borderRadius: '50%',
                    background: c.value,
                    border: color === c.value ? `2.5px solid rgba(255,255,255,0.9)` : '2px solid rgba(255,255,255,0.15)',
                    cursor: 'pointer',
                    padding: 0,
                    flexShrink: 0,
                    boxShadow: color === c.value ? `0 0 8px ${c.value}99` : 'none',
                    transition: 'all 0.12s',
                  }}
                />
              ))}
            </div>
            {/* Textarea */}
            <textarea
              autoFocus
              value={tb.text}
              placeholder="Type annotation..."
              onChange={(e) => updateTextBox(tb.id, e.target.value)}
              onBlur={() => setEditingTextBoxId(null)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingTextBoxId(null);
                e.stopPropagation();
              }}
              style={{
                position: 'absolute',
                left: screenX,
                top: screenY,
                width: tb.width * zoom,
                minHeight: tb.fontSize * 1.5 * zoom + 8,
                fontSize: tb.fontSize * zoom,
                fontFamily: 'Inter, ui-sans-serif, sans-serif',
                color: color,
                background: 'rgba(10,15,30,0.93)',
                border: `1.5px solid ${color}60`,
                borderRadius: 4,
                padding: `2px ${6 * zoom}px`,
                resize: 'none',
                outline: 'none',
                boxSizing: 'border-box',
                zIndex: 21,
                lineHeight: 1.5,
                overflowY: 'hidden',
                caretColor: color,
                boxShadow: `0 0 8px ${color}22`,
              }}
              rows={Math.max(1, tb.text.split('\n').length)}
            />
          </>
        );
      })()}
    </div>
  );
};
