import React, { useMemo } from 'react';
import { useCircuitStore } from '../store/useCircuitStore';
import { useShallow } from 'zustand/react/shallow';
import { COMPONENT_DEFS } from '../engine/componentDefinitions';

const MAP_W = 100;
const MAP_H = 68;
const PADDING = 40;

export const MiniMap: React.FC = () => {
  const { components, wires, panX, panY, zoom } = useCircuitStore();

  const { scale, offsetX, offsetY, viewRect } = useMemo(() => {
    if (components.length === 0) {
      return { scale: 1, offsetX: 0, offsetY: 0, viewRect: null };
    }

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const c of components) {
      const def = COMPONENT_DEFS[c.type];
      minX = Math.min(minX, c.x);
      minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x + def.width);
      maxY = Math.max(maxY, c.y + def.height);
    }

    minX -= PADDING; minY -= PADDING;
    maxX += PADDING; maxY += PADDING;

    const cw = maxX - minX, ch = maxY - minY;
    const sc = Math.min(MAP_W / cw, MAP_H / ch, 0.8);

    const ox = (MAP_W - cw * sc) / 2 - minX * sc;
    const oy = (MAP_H - ch * sc) / 2 - minY * sc;

    const vw = window.innerWidth - 195 - 205;
    const vh = window.innerHeight - 48;
    const vx1 = -panX / zoom;
    const vy1 = -panY / zoom;
    const vx2 = vx1 + vw / zoom;
    const vy2 = vy1 + vh / zoom;

    const vRect = {
      x: Math.max(0, vx1 * sc + ox),
      y: Math.max(0, vy1 * sc + oy),
      w: Math.min(MAP_W, (vx2 - vx1) * sc),
      h: Math.min(MAP_H, (vy2 - vy1) * sc),
    };

    return { scale: sc, offsetX: ox, offsetY: oy, viewRect: vRect };
  }, [components, panX, panY, zoom]);

  if (components.length === 0) return null;

  return (
    <div style={{
      position: 'absolute',
      bottom: 56,
      right: 16,
      zIndex: 4,
      width: MAP_W,
      height: MAP_H,
      background: 'var(--panel)',
      border: '1px solid var(--border)',
      borderRadius: 12,
      overflow: 'hidden',
      boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
      pointerEvents: 'none',
    }}>
      <svg width={MAP_W} height={MAP_H}>
        {/* Wires */}
        {wires.map(w => {
          const fc = components.find(c => c.id === w.fromComponent);
          const tc = components.find(c => c.id === w.toComponent);
          if (!fc || !tc) return null;
          const def_f = COMPONENT_DEFS[fc.type];
          const def_t = COMPONENT_DEFS[tc.type];
          const sx = (fc.x + def_f.width) * scale + offsetX;
          const sy = (fc.y + def_f.height / 2) * scale + offsetY;
          const ex = tc.x * scale + offsetX;
          const ey = (tc.y + def_t.height / 2) * scale + offsetY;
          return (
            <line key={w.id} x1={sx} y1={sy} x2={ex} y2={ey}
              stroke={w.value === 1 ? '#60A5FA50' : '#1E3A5F'} strokeWidth={0.8} />
          );
        })}

        {/* Components */}
        {components.map(c => {
          const def = COMPONENT_DEFS[c.type];
          const x = c.x * scale + offsetX;
          const y = c.y * scale + offsetY;
          const w = def.width * scale;
          const h = def.height * scale;
          return (
            <rect key={c.id}
              x={x} y={y}
              width={Math.max(w, 2)} height={Math.max(h, 2)}
              rx={1} fill="#1D4ED828" stroke="#3B82F650" strokeWidth={0.5}
            />
          );
        })}

        {/* Viewport indicator */}
        {viewRect && (
          <rect
            x={viewRect.x} y={viewRect.y}
            width={Math.max(viewRect.w, 3)} height={Math.max(viewRect.h, 3)}
            fill="#3B82F608" stroke="#3B82F6" strokeWidth={0.8} rx={1.5}
          />
        )}
      </svg>

      {/* Map label */}
      <div style={{
        position: 'absolute', top: 3, left: 5,
        fontSize: 7, color: '#1E3A5F',
        letterSpacing: '0.1em', fontWeight: 700,
        textTransform: 'uppercase' as const,
        background: 'rgba(7,14,28,0.6)',
        padding: '1px 4px', borderRadius: 3,
      }}>
        MAP
      </div>
    </div>
  );
};
