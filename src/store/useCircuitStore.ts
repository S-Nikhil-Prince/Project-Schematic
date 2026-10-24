import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { PlacedComponent, Wire, ValidationError, PendingWire, HistoryEntry, ComponentType, Point, TextBox } from '../types';
import { simulate, computeWireValues } from '../engine/simulation';
import { validateCircuit } from '../engine/validation';
import { COMPONENT_DEFS, getInitialPinValues, getPinAbsPos } from '../engine/componentDefinitions';
import { canReplace, buildTerminalMap } from '../engine/componentReplace';
import { supabase } from '../lib/supabase';

let _idSeq = 0;
const uid = (prefix = 'c') => `${prefix}_${Date.now()}_${++_idSeq}`;
const snap20 = (v: number) => Math.round(v / 20) * 20;

// ── Clock interval management (outside immer — non-serializable) ──
const _clockIntervals = new Map<string, ReturnType<typeof setTimeout>>();

function clearAllClockIntervals() {
  for (const id of _clockIntervals.values()) clearTimeout(id);
  _clockIntervals.clear();
}

function scheduleClockInterval(compId: string, hz: number) {
  const existing = _clockIntervals.get(compId);
  if (existing !== undefined) clearTimeout(existing);
  if (hz <= 0) return;
  const halfPeriodMs = 1000 / (hz * 2);
  
  const tick = () => {
    // Abort if this specific clock sequence was cancelled (Stop was clicked, or frequency changed)
    if (!_clockIntervals.has(compId)) return;
    
    useCircuitStore.getState()._tickSingleClock(compId);
    
    // We use a cascading setTimeout instead of setInterval.
    // If the simulation is running a very heavy circuit (like massive MUX/DEMUX arrays),
    // tickSingleClock() might take longer than the clock period. 
    // setInterval would queue up back-to-back, completely freezing the UI thread.
    // setTimeout inherently yields control back to the browser for at least ~4ms before the next tick,
    // guaranteeing that the user can ALWAYS click the Stop button, no matter how heavy the circuit is!
    const nextId = setTimeout(tick, Math.max(4, halfPeriodMs));
    _clockIntervals.set(compId, nextId);
  };

  const id = setTimeout(tick, halfPeriodMs);
  _clockIntervals.set(compId, id);
}

// ── Types ─────────────────────────────────────────────────────────

interface CircuitStore {
  components: PlacedComponent[];
  wires: Wire[];
  selectedIds: string[];
  zoom: number;
  panX: number;
  panY: number;
  isSimulating: boolean;
  errors: ValidationError[];
  pendingWire: PendingWire | null;
  history: HistoryEntry[];
  historyIndex: number;
  clockTick: number;
  clockFrequencies: Record<string, number>; // compId -> Hz
  draggedType: ComponentType | null;
  dragHoverPos: Point | null;
  toolMode: 'SELECT' | 'WIRE' | 'PAN' | 'PROBE' | 'TEXT';
  projectName: string;
  textBoxes: TextBox[];
  probedWireIds: string[];
  probeData: Record<string, { tick: number, val: number }[]>;
  waveformMinimized: boolean;

  addComponent: (type: ComponentType, x: number, y: number) => string;
  setDraggedType: (type: ComponentType | null) => void;
  setDragHoverPos: (pos: Point | null) => void;
  moveComponent: (id: string, x: number, y: number) => void;
  moveSelected: (dx: number, dy: number) => void;
  rotateSelected: () => void;
  deleteSelected: () => void;
  selectId: (id: string, multi?: boolean) => void;
  selectIds: (ids: string[]) => void;
  clearSelection: () => void;

  startWire: (pw: PendingWire) => void;
  branchWire: (wireId: string, pt: Point) => void;
  addWaypoint: (pt: Point) => void;
  completeWire: (toComponent: string, toPin: string) => void;
  cancelWire: () => void;
  deleteWire: (id: string) => void;
  moveWaypoint: (wireId: string, idx: number, x: number, y: number) => void;
  deleteWaypoint: (wireId: string, idx: number) => void;

  setZoom: (z: number) => void;
  setPan: (x: number, y: number) => void;
  resetView: () => void;
  setComponentLabel: (id: string, label: string) => void;
  setToolMode: (mode: 'SELECT' | 'WIRE' | 'PAN' | 'PROBE' | 'TEXT') => void;
  addTextBox: (x: number, y: number) => string;
  updateTextBox: (id: string, text: string) => void;
  updateTextBoxColor: (id: string, color: string) => void;
  moveTextBox: (id: string, x: number, y: number) => void;
  selectAll: () => void;
  setProjectName: (name: string) => void;
  toggleProbe: (wireId: string) => void;
  resetProbes: () => void;
  clearProbes: () => void;
  setWaveformMinimized: (v: boolean) => void;
  _recordProbes: () => void;
  copySelection: () => void;
  pasteSelection: () => void;

  incrementBinCtr: (id: string) => void;
  decrementBinCtr: (id: string) => void;
  setBinCtrWidth: (id: string, width: number) => void;
  resetBinCtr: (id: string) => void;
  toggleDpad: (id: string, direction: string) => void;
  setUdCtrWidth: (id: string, width: number) => void;
  resetUdCtr: (id: string) => void;
  setRngWidth: (id: string, width: number) => void;
  setQueueWidth: (id: string, width: number) => void;
  resetQueue: (id: string) => void;

  runSimulation: () => void;
  stopSimulation: () => void;
  toggleSwitch: (id: string) => void;
  pulseButton: (id: string) => void;
  tickClock: () => void;
  setClockFrequency: (id: string, hz: number) => void;
  _tickSingleClock: (id: string) => void;

  tidyLayout: () => void;
  undo: () => void;
  redo: () => void;
  _pushHistory: () => void;

  replaceComponent: (componentId: string, newType: ComponentType) => boolean;
  replaceComponents: (componentIds: string[], newType: ComponentType) => boolean;

  newProject: () => void;
  saveProject: () => void;
  loadProject: (json: string, filename?: string) => void;
  clearWorkspace: () => void;

  currentProjectId: string | null;
  saveProjectToCloud: (userId: string) => Promise<{ success: boolean; error?: string }>;
  loadProjectFromCloud: (projectId: string, name: string, data: any) => void;
}

// ── Store ─────────────────────────────────────────────────────────

export const useCircuitStore = create<CircuitStore>()(
  immer((set, get) => ({
    components: [],
    wires: [],
    selectedIds: [],
    zoom: 1,
    panX: 80,
    panY: 60,
    isSimulating: false,
    errors: [],
    pendingWire: null,
    history: [],
    historyIndex: -1,
    clockTick: 0,
    clockFrequencies: {},
    draggedType: null,
    dragHoverPos: null,
    toolMode: 'SELECT',
    projectName: 'Untitled Project',
    probedWireIds: [],
    probeData: {},
    waveformMinimized: false,
    textBoxes: [],
    currentProjectId: null,

    // ── Components ────────────────────────────────────────────────

    setDraggedType: (type) => set({ draggedType: type }),
    setDragHoverPos: (pos) => set({ dragHoverPos: pos }),

    addComponent: (type, x, y) => {
      const id = uid('c');
      set(s => {
        s.components.push({
          id, type,
          x: snap20(x), y: snap20(y),
          pinValues: getInitialPinValues(type),
        });
        s.selectedIds = [id];
        if (type === 'CLOCK') s.clockFrequencies[id] = 1;
      });
      get()._pushHistory();
      return id;
    },

    moveComponent: (id, x, y) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (c) { c.x = snap20(x); c.y = snap20(y); }
      });
    },

    moveSelected: (dx, dy) => {
      set(s => {
        const sel = new Set(s.selectedIds);
        for (const c of s.components) {
          if (sel.has(c.id)) {
            c.x = snap20(c.x + dx);
            c.y = snap20(c.y + dy);
          }
        }
        for (const w of s.wires) {
          if (sel.has(w.id) || (sel.has(w.fromComponent) && sel.has(w.toComponent))) {
            if (w.waypoints) {
              for (const wp of w.waypoints) {
                wp.x = Math.round(wp.x + dx);
                wp.y = Math.round(wp.y + dy);
              }
            }
          }
        }
        for (const tb of s.textBoxes) {
          if (sel.has(tb.id)) {
            tb.x = snap20(tb.x + dx);
            tb.y = snap20(tb.y + dy);
          }
        }
      });
    },

    rotateSelected: () => {
      const { selectedIds, components, wires } = get();
      if (selectedIds.length === 0) return;
      const sel = new Set(selectedIds);

      // Compute the group center (average of each selected component's visual center).
      // The visual center is always comp.x + W/2, comp.y + H/2 regardless of rotation.
      let sumCx = 0, sumCy = 0, count = 0;
      for (const c of components) {
        if (!sel.has(c.id)) continue;
        const def = COMPONENT_DEFS[c.type];
        sumCx += c.x + def.width / 2;
        sumCy += c.y + def.height / 2;
        count++;
      }
      if (count === 0) return;
      const gcx = sumCx / count;
      const gcy = sumCy / count;

      set(s => {
        const selSet = new Set(s.selectedIds);

        for (const c of s.components) {
          if (!selSet.has(c.id)) continue;
          const def = COMPONENT_DEFS[c.type];
          const W = def.width, H = def.height;
          const cx = c.x + W / 2;
          const cy = c.y + H / 2;

          if (count === 1) {
            // Single component: rotate shape in place, position unchanged
            c.rotation = ((c.rotation ?? 0) + 90) % 360;
          } else {
            // Group: orbit each component's center 90° CW around the group center.
            // In screen coords (Y down): (dx,dy) → (-dy, dx)
            // Do NOT change individual shape rotation — the group moves as one unit.
            const dx = cx - gcx, dy = cy - gcy;
            const newCx = gcx - dy;
            const newCy = gcy + dx;
            c.x = snap20(newCx - W / 2);
            c.y = snap20(newCy - H / 2);
          }
        }

        for (const w of s.wires) {
          const fromSel = selSet.has(w.fromComponent);
          const toSel   = selSet.has(w.toComponent);
          if (fromSel && toSel) {
            // Both ends in the selection: rotate waypoints with the group
            w.waypoints = (w.waypoints ?? []).map(wp => {
              const dx = wp.x - gcx, dy = wp.y - gcy;
              return { x: Math.round(gcx - dy), y: Math.round(gcy + dx) };
            });
          } else if (fromSel || toSel) {
            // One end moved: clear waypoints so wire re-routes straight
            w.waypoints = [];
          }
        }
      });

      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
    },

    deleteSelected: () => {
      const { selectedIds } = get();
      if (!selectedIds.length) return;
      set(s => {
        const sel = new Set(s.selectedIds);
        for (const id of sel) {
          const existing = _clockIntervals.get(id);
          if (existing !== undefined) { clearInterval(existing); _clockIntervals.delete(id); }
          delete s.clockFrequencies[id];
        }
        s.components = s.components.filter(c => !sel.has(c.id));
        s.wires = s.wires.filter(w => !sel.has(w.fromComponent) && !sel.has(w.toComponent) && !sel.has(w.id));
        s.textBoxes = s.textBoxes.filter(tb => !sel.has(tb.id));
        s.selectedIds = [];
      });
      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
    },

    selectId: (id, multi = false) => {
      set(s => {
        if (multi) {
          const idx = s.selectedIds.indexOf(id);
          if (idx >= 0) s.selectedIds.splice(idx, 1);
          else s.selectedIds.push(id);
        } else {
          s.selectedIds = [id];
        }
      });
    },

    selectIds: (ids) => { set(s => { s.selectedIds = ids; }); },
    clearSelection: () => { set(s => { s.selectedIds = []; }); },

    // ── Wires ─────────────────────────────────────────────────────

    startWire: (pw) => { set(s => { s.pendingWire = { ...pw, waypoints: pw.waypoints ?? [] }; }); },

    branchWire: (wireId, pt) => {
      const { wires, components } = get();
      const wire = wires.find(w => w.id === wireId);
      if (!wire) return;

      const fromComp = components.find(c => c.id === wire.fromComponent);
      const toComp = components.find(c => c.id === wire.toComponent);
      if (!fromComp || !toComp) return;

      const fromPos = getPinAbsPos(fromComp, wire.fromPin);
      const toPos = getPinAbsPos(toComp, wire.toPin);

      // Construct the full array of points for the current wire
      const pts = [fromPos, ...(wire.waypoints || []), toPos];
      
      // Find the segment where the click happened (closest distance)
      let bestIdx = 0;
      let minDist = Infinity;
      
      for (let i = 0; i < pts.length - 1; i++) {
        const A = pts[i];
        const B = pts[i + 1];
        
        // Simple point-to-line-segment distance
        const l2 = (B.x - A.x) ** 2 + (B.y - A.y) ** 2;
        let t = Math.max(0, Math.min(1, ((pt.x - A.x) * (B.x - A.x) + (pt.y - A.y) * (B.y - A.y)) / (l2 || 1)));
        const projX = A.x + t * (B.x - A.x);
        const projY = A.y + t * (B.y - A.y);
        const dist = Math.hypot(pt.x - projX, pt.y - projY);
        
        if (dist < minDist) {
          minDist = dist;
          bestIdx = i;
        }
      }

      set(s => {
        const w = s.wires.find(w => w.id === wireId);
        if (w) {
          // Insert the new waypoint into the existing wire
          if (!w.waypoints) w.waypoints = [];
          w.waypoints.splice(bestIdx, 0, pt);
          
          // Start a new pending wire that shares the path up to this branch point
          const newWaypoints = [...w.waypoints.slice(0, bestIdx + 1)];
          s.pendingWire = {
            fromComponent: wire.fromComponent,
            fromPin: wire.fromPin,
            fromX: fromPos.x,
            fromY: fromPos.y,
            waypoints: newWaypoints,
          };
        }
      });
      get()._pushHistory();
    },

    addWaypoint: (pt) => {
      set(s => { if (s.pendingWire) s.pendingWire.waypoints.push(pt); });
    },

    completeWire: (toComponent, toPin) => {
      const { pendingWire, components, wires } = get();
      if (!pendingWire) return;
      set(s => { s.pendingWire = null; });

      if (pendingWire.fromComponent === toComponent) return;

      const fromComp = components.find(c => c.id === pendingWire.fromComponent);
      const toComp = components.find(c => c.id === toComponent);
      if (!fromComp || !toComp) return;

      const fromDef = COMPONENT_DEFS[fromComp.type];
      const toDef = COMPONENT_DEFS[toComp.type];
      const fromPinDef = fromDef.pins.find(p => p.id === pendingWire.fromPin);
      const toPinDef = toDef.pins.find(p => p.id === toPin);
      if (!fromPinDef || !toPinDef) return;
      if (fromPinDef.role !== 'output') return;
      if (toPinDef.role === 'output') return;

      const alreadyConnected = wires.some(
        w => w.toComponent === toComponent && w.toPin === toPin
      );
      if (alreadyConnected) return;

      set(s => {
        s.wires.push({
          id: uid('w'),
          fromComponent: pendingWire.fromComponent,
          fromPin: pendingWire.fromPin,
          toComponent,
          toPin,
          waypoints: pendingWire.waypoints ?? [],
          value: 0,
        });
      });
      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
    },

    cancelWire: () => { set(s => { s.pendingWire = null; }); },

    deleteWire: (id) => {
      set(s => { s.wires = s.wires.filter(w => w.id !== id); });
      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
    },

    moveWaypoint: (wireId, idx, x, y) => {
      set(s => {
        const w = s.wires.find(w => w.id === wireId);
        if (w && w.waypoints[idx] !== undefined) w.waypoints[idx] = { x, y };
      });
    },

    deleteWaypoint: (wireId, idx) => {
      set(s => {
        const w = s.wires.find(w => w.id === wireId);
        if (w) w.waypoints.splice(idx, 1);
      });
      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
    },

    // ── View ──────────────────────────────────────────────────────

    setZoom: (z) => { set(s => { s.zoom = Math.max(0.08, Math.min(5, z)); }); },
    setPan: (x, y) => { set(s => { s.panX = x; s.panY = y; }); },
    resetView: () => { set(s => { s.zoom = 1; s.panX = 80; s.panY = 60; }); },
    setToolMode: (mode) => { set(s => { s.toolMode = mode; }); },
    setProjectName: (name) => { set(s => { s.projectName = name; }); },

    addTextBox: (x, y) => {
      const id = uid('t');
      set(s => {
        s.textBoxes.push({ id, x: snap20(x), y: snap20(y), text: '', width: 200, fontSize: 13, color: '#FFFFFF' });
        s.selectedIds = [id];
      });
      get()._pushHistory();
      return id;
    },

    updateTextBox: (id, text) => {
      set(s => {
        const tb = s.textBoxes.find(t => t.id === id);
        if (tb) tb.text = text;
      });
      get()._pushHistory();
    },

    updateTextBoxColor: (id, color) => {
      set(s => {
        const tb = s.textBoxes.find(t => t.id === id);
        if (tb) tb.color = color;
      });
      get()._pushHistory();
    },

    moveTextBox: (id, x, y) => {
      set(s => {
        const tb = s.textBoxes.find(t => t.id === id);
        if (tb) { tb.x = x; tb.y = y; }
      });
    },

    toggleProbe: (wireId) => {
      set(s => {
        if (s.probedWireIds.includes(wireId)) {
          s.probedWireIds = s.probedWireIds.filter(id => id !== wireId);
          delete s.probeData[wireId];
        } else {
          s.probedWireIds.push(wireId);
          s.probeData[wireId] = [];
        }
      });
    },
    resetProbes: () => {
      set(s => {
        s.probeData = {};
        s.clockTick = 0;
      });
    },
    clearProbes: () => {
      set(s => {
        s.probedWireIds = [];
        s.probeData = {};
        s.clockTick = 0;
        s.waveformMinimized = false;
        if (s.toolMode === 'PROBE') s.toolMode = 'SELECT';
      });
    },
    setWaveformMinimized: (v) => set({ waveformMinimized: v }),

    _recordProbes: () => {
      set(s => {
        const { probedWireIds, wires, clockTick } = s;
        if (probedWireIds.length === 0) return;
        
        for (const wireId of probedWireIds) {
          const wire = wires.find(w => w.id === wireId);
          if (wire && wire.value !== undefined) {
            if (!s.probeData[wireId]) s.probeData[wireId] = [];
            
            // Only push if value changed or it's the first value (saves memory)
            const arr = s.probeData[wireId];
            if (arr.length === 0 || arr[arr.length - 1].val !== wire.value) {
              arr.push({ tick: clockTick, val: wire.value });
            }
            // Keep last 200 state changes
            if (arr.length > 200) arr.shift();
          }
        }
      });
    },

    copySelection: () => {
      const state = get();
      const sel = new Set(state.selectedIds);
      if (sel.size === 0) return;

      const comps = state.components.filter(c => sel.has(c.id));
      const wires = state.wires.filter(w => sel.has(w.fromComponent) && sel.has(w.toComponent));
      const tbs = state.textBoxes.filter(tb => sel.has(tb.id));

      const payload = JSON.stringify({ type: 'schematic_clipboard', components: comps, wires, textBoxes: tbs });
      navigator.clipboard.writeText(payload).catch(err => console.error("Clipboard write failed", err));
    },

    pasteSelection: async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (!text) return;
        const payload = JSON.parse(text);
        if (payload.type !== 'schematic_clipboard') return;

        const idMap = new Map<string, string>();
        const newComps: PlacedComponent[] = [];
        const newWires: Wire[] = [];

        // Offset to prevent pasting directly on top
        const offsetX = 40;
        const offsetY = 40;

        for (const oldC of payload.components) {
          const newId = uid('c');
          idMap.set(oldC.id, newId);
          newComps.push({
            ...oldC,
            id: newId,
            x: snap20(oldC.x + offsetX),
            y: snap20(oldC.y + offsetY)
          });
        }

        for (const oldW of payload.wires) {
          const newFrom = idMap.get(oldW.fromComponent);
          const newTo = idMap.get(oldW.toComponent);
          if (newFrom && newTo) {
            newWires.push({
              ...oldW,
              id: uid('w'),
              fromComponent: newFrom,
              toComponent: newTo,
              waypoints: oldW.waypoints ? oldW.waypoints.map((wp: any) => ({
                x: Math.round(wp.x + offsetX),
                y: Math.round(wp.y + offsetY)
              })) : []
            });
          }
        }

        const newTbs: TextBox[] = (payload.textBoxes ?? []).map((tb: any) => ({
          ...tb,
          id: uid('t'),
          x: snap20(tb.x + offsetX),
          y: snap20(tb.y + offsetY),
        }));

        set(s => {
          s.components.push(...newComps);
          s.wires.push(...newWires);
          s.textBoxes.push(...newTbs);
          s.selectedIds = [...newComps.map(c => c.id), ...newTbs.map(tb => tb.id)];
        });
        
        get()._pushHistory();
      } catch (err) {
        console.error("Paste failed", err);
      }
    },
    selectAll: () => { set(s => { s.selectedIds = [...s.components.map(c => c.id), ...s.wires.map(w => w.id), ...s.textBoxes.map(tb => tb.id)]; }); },
    setComponentLabel: (id, label) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (c) c.customLabel = label.trim() || undefined;
      });
    },

    // ── Binary Counter ────────────────────────────────────────────

    incrementBinCtr: (id) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (!c || c.type !== 'BINCTR') return;
        const bw = c.pinValues['_bitWidth'] ?? 2;
        const maxVal = (1 << bw) - 1;
        const newVal = Math.min(maxVal, (c.pinValues['_value'] ?? 0) + 1);
        c.pinValues['_value'] = newVal;
        for (let i = 0; i < 8; i++) c.pinValues[`q${i}`] = (newVal >> i) & 1;
      });
      if (get().isSimulating) {
        const { components, wires } = get();
        const simComps = simulate(components, wires);
        const simWires = computeWireValues(simComps, wires);
        set(s => { s.components = simComps; s.wires = simWires; });
        get()._recordProbes();
      }
    },

    decrementBinCtr: (id) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (!c || c.type !== 'BINCTR') return;
        const newVal = Math.max(0, (c.pinValues['_value'] ?? 0) - 1);
        c.pinValues['_value'] = newVal;
        for (let i = 0; i < 8; i++) c.pinValues[`q${i}`] = (newVal >> i) & 1;
      });
      if (get().isSimulating) {
        const { components, wires } = get();
        const simComps = simulate(components, wires);
        const simWires = computeWireValues(simComps, wires);
        set(s => { s.components = simComps; s.wires = simWires; });
        get()._recordProbes();
      }
    },

    setBinCtrWidth: (id, width) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (!c || c.type !== 'BINCTR') return;
        const bw = Math.max(2, Math.min(8, width));
        c.pinValues['_bitWidth'] = bw;
        const maxVal = (1 << bw) - 1;
        const newVal = Math.min(c.pinValues['_value'] ?? 0, maxVal);
        c.pinValues['_value'] = newVal;
        for (let i = 0; i < 8; i++) c.pinValues[`q${i}`] = (newVal >> i) & 1;
      });
      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
    },

    resetBinCtr: (id) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (!c || c.type !== 'BINCTR') return;
        c.pinValues['_value'] = 0;
        for (let i = 0; i < 8; i++) c.pinValues[`q${i}`] = 0;
      });
      if (get().isSimulating) {
        const { components, wires } = get();
        const simComps = simulate(components, wires);
        const simWires = computeWireValues(simComps, wires);
        set(s => { s.components = simComps; s.wires = simWires; });
        get()._recordProbes();
      }
    },

    toggleDpad: (id, direction) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (!c || c.type !== 'DPAD') return;
        const currentActive = c.pinValues['_activeDir'] || 0;
        
        const dirMap: Record<string, number> = {
          '': 0, 'up': 1, 'tr': 2, 'right': 3, 'br': 4, 'down': 5, 'bl': 6, 'left': 7, 'tl': 8
        };
        const dirNum = dirMap[direction] ?? 0;
        
        if (currentActive === dirNum || dirNum === 0) {
          c.pinValues['_activeDir'] = 0;
          c.pinValues['up'] = 0;
          c.pinValues['down'] = 0;
          c.pinValues['left'] = 0;
          c.pinValues['right'] = 0;
        } else {
          c.pinValues['_activeDir'] = dirNum;
          c.pinValues['up'] = (direction === 'up' || direction === 'tl' || direction === 'tr') ? 1 : 0;
          c.pinValues['down'] = (direction === 'down' || direction === 'bl' || direction === 'br') ? 1 : 0;
          c.pinValues['left'] = (direction === 'left' || direction === 'tl' || direction === 'bl') ? 1 : 0;
          c.pinValues['right'] = (direction === 'right' || direction === 'tr' || direction === 'br') ? 1 : 0;
        }
      });
      if (get().isSimulating) get().runSimulation();
    },

    setUdCtrWidth: (id, width) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (!c || c.type !== 'UDCOUNTER') return;
        const w = Math.max(2, Math.min(8, width));
        c.pinValues['_bitWidth'] = w;
        // Clamp value to new max
        const maxVal = (1 << w) - 1;
        if ((c.pinValues['_value'] ?? 0) > maxVal) c.pinValues['_value'] = maxVal;
        // Update bit outputs
        const val = c.pinValues['_value'] ?? 0;
        for (let i = 0; i < 8; i++) {
          c.pinValues[`q${i}`] = i < w ? ((val >> i) & 1) : 0;
        }
      });
      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
    },

    resetUdCtr: (id) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (!c || c.type !== 'UDCOUNTER') return;
        c.pinValues['_value'] = 0;
        for (let i = 0; i < 8; i++) c.pinValues[`q${i}`] = 0;
      });
      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
    },

    setRngWidth: (id, width) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (!c || c.type !== 'RNG') return;
        const w = Math.max(1, Math.min(8, width));
        c.pinValues['_bitWidth'] = w;
        const maxVal = (1 << w) - 1;
        if ((c.pinValues['_value'] ?? 0) > maxVal) c.pinValues['_value'] = maxVal;
        const val = c.pinValues['_value'] ?? 0;
        for (let i = 0; i < 8; i++) {
          c.pinValues[`q${i}`] = i < w ? ((val >> i) & 1) : 0;
        }
      });
      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
    },


    setQueueWidth: (id, width) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (!c || !['FIFO', 'LIFO'].includes(c.type)) return;
        const w = Math.max(1, Math.min(4, width));
        c.pinValues['_bitWidth'] = w;
        // Mask slots to new bit width
        const mask = (1 << w) - 1;
        for (let i = 0; i < 8; i++) {
          if (c.pinValues[`_slot${i}`] !== undefined) {
            c.pinValues[`_slot${i}`] &= mask;
          }
        }
        // Update bit outputs
        const count = c.pinValues['_count'] ?? 0;
        let outVal = 0;
        if (count > 0) {
          if (c.type === 'FIFO') {
            const rdPtr = c.pinValues['_rd_ptr'] ?? 0;
            outVal = c.pinValues[`_slot${rdPtr}`] ?? 0;
          } else {
            outVal = c.pinValues[`_slot${count - 1}`] ?? 0;
          }
        }
        for (let i = 0; i < 4; i++) {
          c.pinValues[`q${i}`] = i < w ? ((outVal >> i) & 1) : 0;
        }
      });
      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
    },

    resetQueue: (id) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (!c || !['FIFO', 'LIFO'].includes(c.type)) return;
        c.pinValues['_count'] = 0;
        c.pinValues['_wr_ptr'] = 0;
        c.pinValues['_rd_ptr'] = 0;
        for (let i = 0; i < 8; i++) c.pinValues[`_slot${i}`] = 0;
        c.pinValues['empty'] = 1;
        c.pinValues['full'] = 0;
        for (let i = 0; i < 4; i++) c.pinValues[`q${i}`] = 0;
      });
      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
    },

    // ── Simulation ────────────────────────────────────────────────

    runSimulation: () => {
      const { components, wires, clockFrequencies } = get();
      const errors = validateCircuit(components, wires);
      if (errors.length > 0) {
        set(s => { s.errors = errors; });
        return;
      }
      const simComps = simulate(components, wires);
      const simWires = computeWireValues(simComps, wires);
      set(s => {
        if (!s.isSimulating) {
          s.probeData = {};
          s.clockTick = 0;
        }
        s.isSimulating = true;
        s.errors = [];
        s.components = simComps;
        s.wires = simWires;
      });
      get()._recordProbes();

      // Start auto-tick intervals for each CLOCK component
      clearAllClockIntervals();
      for (const comp of simComps) {
        if (comp.type === 'CLOCK') {
          const hz = clockFrequencies[comp.id] ?? 1;
          scheduleClockInterval(comp.id, hz);
        }
      }
    },

    stopSimulation: () => {
      clearAllClockIntervals();
      set(s => { s.isSimulating = false; s.errors = []; });
    },

    toggleSwitch: (id) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (c && c.type === 'TOGGLE') {
          c.pinValues['out'] = c.pinValues['out'] === 1 ? 0 : 1;
        }
      });
      if (get().isSimulating) get().runSimulation();
    },

    pulseButton: (id) => {
      if (!get().isSimulating) return;
      // Tick the clock on the rising edge (same as a CLK component would)
      get().tickClock();
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (c && c.type === 'PULSE') c.pinValues['out'] = 1;
      });
      get().runSimulation();
      setTimeout(() => {
        set(s => {
          const c = s.components.find(c => c.id === id);
          if (c && c.type === 'PULSE') c.pinValues['out'] = 0;
        });
        if (get().isSimulating) get().runSimulation();
      }, 120);
    },

    tickClock: () => {
      set(s => {
        s.clockTick += 1;
        for (const c of s.components) {
          if (c.type === 'CLOCK') {
            c.pinValues['out'] = c.pinValues['out'] === 1 ? 0 : 1;
          }
        }
      });
      if (get().isSimulating) get().runSimulation();
    },

    setClockFrequency: (id, hz) => {
      set(s => { s.clockFrequencies[id] = hz; });
      if (get().isSimulating) {
        scheduleClockInterval(id, hz);
      }
    },

    _tickSingleClock: (id) => {
      set(s => {
        const c = s.components.find(c => c.id === id);
        if (c && c.type === 'CLOCK') {
          c.pinValues['out'] = c.pinValues['out'] === 1 ? 0 : 1;
        }
        s.clockTick += 1;
      });
      if (get().isSimulating) {
        // Re-run simulation with updated clock value (light propagation only)
        const { components, wires } = get();
        const simComps = simulate(components, wires);
        const simWires = computeWireValues(simComps, wires);
        set(s => { s.components = simComps; s.wires = simWires; });
        get()._recordProbes();
      }
    },

    // ── Tidy auto-layout ──────────────────────────────────────────

    tidyLayout: () => {
      const { components, wires } = get();
      if (components.length === 0) return;

      const COL_PAD = 120;   // Increased gap between columns
      const ROW_PAD = 80;    // Increased gap between rows
      const START_X = 80;
      const START_Y = 80;

      // driversOf[id] = set of component ids that feed into id
      const driversOf = new Map<string, Set<string>>();
      for (const c of components) { driversOf.set(c.id, new Set()); }
      for (const w of wires) {
        driversOf.get(w.toComponent)?.add(w.fromComponent);
      }

      // 1. Assign Layers (Depth) using DFS to handle cycles gracefully
      const depth = new Map<string, number>();
      const visited = new Set<string>();
      const path = new Set<string>();

      const dfs = (id: string): number => {
        if (path.has(id)) return 0; // Break cycle
        if (visited.has(id)) return depth.get(id) ?? 0;
        
        path.add(id);
        let maxD = 0;
        const drivers = driversOf.get(id) ?? new Set();
        if (drivers.size > 0) {
          for (const drv of drivers) {
            const d = dfs(drv);
            if (d > maxD) maxD = d;
          }
        }
        path.delete(id);
        visited.add(id);
        const myDepth = maxD + 1;
        depth.set(id, myDepth);
        return myDepth;
      };

      for (const c of components) {
        if (!visited.has(c.id)) dfs(c.id);
      }

      // Group by column (depth)
      const cols = new Map<number, string[]>();
      let maxDepth = 0;
      for (const [id, d] of depth) {
        if (!cols.has(d)) cols.set(d, []);
        cols.get(d)!.push(id);
        if (d > maxDepth) maxDepth = d;
      }

      // Determine column X positions
      const colX: number[] = [];
      let curX = START_X;
      for (let d = 1; d <= maxDepth; d++) { // Depths are 1-indexed from our DFS
        colX[d] = curX;
        const ids = cols.get(d) ?? [];
        const maxW = ids.reduce((m, id) => {
          const c = components.find(c => c.id === id)!;
          return Math.max(m, COMPONENT_DEFS[c.type].width);
        }, 60);
        curX += maxW + COL_PAD;
      }

      // Sort within each column using barycenter heuristic
      const newPos = new Map<string, { x: number; y: number }>();

      for (let d = 1; d <= maxDepth; d++) {
        const ids = cols.get(d) ?? [];

        // barycenter: average Y of already-placed drivers in prev column
        const gravity = (id: string): number => {
          const prevDrivers = [...(driversOf.get(id) ?? [])].filter(
            did => (depth.get(did) ?? 0) < d
          );
          if (!prevDrivers.length) {
            const c = components.find(c => c.id === id)!;
            return c.y; // Keep relative vertical ordering if no drivers
          }
          return prevDrivers.reduce((s, did) => {
            const p = newPos.get(did);
            return s + (p ? p.y : 0);
          }, 0) / prevDrivers.length;
        };

        ids.sort((a, b) => gravity(a) - gravity(b));

        let curY = START_Y;
        for (const id of ids) {
          const c = components.find(c => c.id === id)!;
          const def = COMPONENT_DEFS[c.type];
          newPos.set(id, { x: snap20(colX[d]), y: snap20(curY) });
          curY += def.height + ROW_PAD;
        }
      }

      set(s => {
        for (const comp of s.components) {
          const p = newPos.get(comp.id);
          if (p) { comp.x = p.x; comp.y = p.y; }
        }
        for (const w of s.wires) {
          w.waypoints = [];
        }
      });
      get()._pushHistory();
    },

    // ── Component Replacement ─────────────────────────────────────

    replaceComponents: (componentIds, newType) => {
      if (componentIds.length === 0) return false;
      const { components } = get();
      const targets = componentIds
        .map(id => components.find(c => c.id === id))
        .filter((c): c is PlacedComponent => c != null);
      if (targets.length === 0) return false;

      const toModify = targets.filter(c => c.type !== newType && canReplace(c.type, newType));
      if (toModify.length === 0) {
        set(s => { s.selectedIds = componentIds; });
        return false;
      }

      set(s => {
        for (const comp of toModify) {
          const sComp = s.components.find(c => c.id === comp.id);
          if (!sComp) continue;

          const oldType = sComp.type;
          const terminalMap = buildTerminalMap(oldType, newType);

          // 1. Update the component type and pin values, preserving position & rotation
          sComp.type = newType;
          sComp.pinValues = getInitialPinValues(newType);

          // 2. Remap wires using the terminal map
          const wiresToRemove: string[] = [];

          for (const wire of s.wires) {
            const isFrom = wire.fromComponent === comp.id;
            const isTo = wire.toComponent === comp.id;

            if (isFrom) {
              const newPinId = terminalMap.get(wire.fromPin);
              if (newPinId) {
                wire.fromPin = newPinId;
              } else {
                wiresToRemove.push(wire.id);
              }
            }

            if (isTo) {
              const newPinId = terminalMap.get(wire.toPin);
              if (newPinId) {
                wire.toPin = newPinId;
              } else {
                wiresToRemove.push(wire.id);
              }
            }
          }

          // 3. Remove incompatible wires
          if (wiresToRemove.length > 0) {
            const removeSet = new Set(wiresToRemove);
            s.wires = s.wires.filter(w => !removeSet.has(w.id));
          }

          // 4. Handle clock-specific state
          if (oldType === 'CLOCK' && newType !== 'CLOCK') {
            const existing = _clockIntervals.get(comp.id);
            if (existing !== undefined) { clearTimeout(existing); _clockIntervals.delete(comp.id); }
            delete s.clockFrequencies[comp.id];
          }
          if (newType === 'CLOCK' && oldType !== 'CLOCK') {
            s.clockFrequencies[comp.id] = 1;
          }
        }

        // 5. Keep all target components selected
        s.selectedIds = componentIds;
      });

      get()._pushHistory();
      if (get().isSimulating) get().runSimulation();
      return true;
    },

    replaceComponent: (componentId, newType) => {
      return get().replaceComponents([componentId], newType);
    },

    // ── History ───────────────────────────────────────────────────

    _pushHistory: () => {
      const { components, wires, textBoxes, history, historyIndex } = get();
      const entry: HistoryEntry = {
        components: JSON.parse(JSON.stringify(components)),
        wires: JSON.parse(JSON.stringify(wires)),
        textBoxes: JSON.parse(JSON.stringify(textBoxes)),
      };
      set(s => {
        s.history = [...history.slice(0, historyIndex + 1), entry];
        s.historyIndex = s.history.length - 1;
        if (s.history.length > 100) {
          s.history.shift();
          s.historyIndex = s.history.length - 1;
        }
      });
    },

    undo: () => {
      const { historyIndex, history } = get();
      if (historyIndex <= 0) return;
      set(s => {
        s.historyIndex -= 1;
        const e = history[s.historyIndex];
        s.components = e.components;
        s.wires = e.wires;
        s.textBoxes = e.textBoxes ?? [];
        s.selectedIds = [];
      });
      if (get().isSimulating) get().runSimulation();
    },

    redo: () => {
      const { historyIndex, history } = get();
      if (historyIndex >= history.length - 1) return;
      set(s => {
        s.historyIndex += 1;
        const e = history[s.historyIndex];
        s.components = e.components;
        s.wires = e.wires;
        s.textBoxes = e.textBoxes ?? [];
        s.selectedIds = [];
      });
      if (get().isSimulating) get().runSimulation();
    },

    // ── Project ───────────────────────────────────────────────────

    newProject: () => {
      clearAllClockIntervals();
      set(s => {
        s.components = []; s.wires = []; s.selectedIds = [];
        s.textBoxes = [];
        s.errors = []; s.isSimulating = false;
        s.history = []; s.historyIndex = -1;
        s.pendingWire = null; s.clockFrequencies = {};
        s.projectName = 'Untitled Project';
        s.probedWireIds = [];
        s.probeData = {};
        s.waveformMinimized = false;
        s.currentProjectId = null;
      });
    },

    saveProject: () => {
      const state = get();
      let name = state.projectName;
      const input = window.prompt("Enter project name:", name);
      if (input === null) return; // Cancelled by user
      if (input.trim()) {
        name = input.trim();
        set({ projectName: name });
      }

      const { components, wires, clockFrequencies, textBoxes } = get();
      const data = JSON.stringify({ version: '1.1', projectName: name, components, wires, clockFrequencies, textBoxes }, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; 
      a.download = name.endsWith('.json') ? name : `${name}.json`; 
      a.click();
      URL.revokeObjectURL(url);
    },

    loadProject: (json, filename) => {
      clearAllClockIntervals();
      try {
        const data = JSON.parse(json);
        let name = data.projectName;
        if (!name && filename) {
          name = filename.replace(/\.json$/i, '');
        }
        
        set(s => {
          s.projectName = name || 'Untitled Project';
          s.components = data.components ?? [];
          s.wires = data.wires ?? [];
          s.clockFrequencies = data.clockFrequencies ?? {};
          s.textBoxes = data.textBoxes ?? [];
          s.selectedIds = []; s.errors = []; s.isSimulating = false;
          s.pendingWire = null;
          s.currentProjectId = null;
        });
        get()._pushHistory();
      } catch {
        // ignore parse errors
      }
    },

    clearWorkspace: () => {
      clearAllClockIntervals();
      set(s => {
        s.components = []; s.wires = []; s.selectedIds = [];
        s.textBoxes = [];
        s.errors = []; s.isSimulating = false; s.pendingWire = null;
        s.clockFrequencies = {};
      });
      get()._pushHistory();
    },

    saveProjectToCloud: async (userId: string) => {
      if (!supabase) return { success: false, error: 'Database client not initialized' };
      const state = get();
      let name = state.projectName;
      
      if (name === 'Untitled Project') {
        const input = window.prompt("Enter project name to save to cloud:", name);
        if (input === null) return { success: false, error: 'Cancelled by user' };
        if (input.trim()) {
          name = input.trim();
          set({ projectName: name });
        }
      }

      const { components, wires, clockFrequencies, textBoxes, currentProjectId } = get();
      const circuitData = { version: '1.1', components, wires, clockFrequencies, textBoxes };

      try {
        if (currentProjectId) {
          const { error } = await supabase
            .from('projects')
            .update({
              name,
              circuit_data: circuitData,
              updated_at: new Date().toISOString(),
            })
            .eq('id', currentProjectId)
            .eq('user_id', userId);

          if (error) throw error;
        } else {
          const { data, error } = await supabase
            .from('projects')
            .insert({
              user_id: userId,
              name,
              circuit_data: circuitData,
            })
            .select()
            .single();

          if (error) throw error;
          if (data) {
            set({ currentProjectId: data.id });
          }
        }
        return { success: true };
      } catch (err: any) {
        console.error("Cloud save failed", err);
        return { success: false, error: err.message };
      }
    },

    loadProjectFromCloud: (projectId, name, data) => {
      clearAllClockIntervals();
      set(s => {
        s.currentProjectId = projectId;
        s.projectName = name;
        s.components = data.components ?? [];
        s.wires = data.wires ?? [];
        s.clockFrequencies = data.clockFrequencies ?? {};
        s.textBoxes = data.textBoxes ?? [];
        s.selectedIds = []; s.errors = []; s.isSimulating = false;
        s.pendingWire = null;
      });
      get()._pushHistory();
    },
  }))
);
