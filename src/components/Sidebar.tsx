import React, { useState, useRef, useEffect, useCallback } from 'react';
import { COMPONENT_DEFS, SIDEBAR_ORDER } from '../engine/componentDefinitions';
import { CATEGORIES } from '../types';
import { GatePreview } from './GateSymbol';
import type { ComponentType } from '../types';
import { useCircuitStore } from '../store/useCircuitStore';
import { useShallow } from 'zustand/react/shallow';

const CATEGORY_META: Record<string, { icon: React.ReactNode; color: string }> = {
  'Logic Gates': {
    icon: <svg width={12} height={12} viewBox="0 0 16 16" fill="none" stroke="#3B82F6" strokeWidth={1.5} strokeLinecap="round"><path d="M2,4 H7 Q12,4 12,8 Q12,12 7,12 H2 Z" /></svg>,
    color: '#3B82F6',
  },
  'Inputs': {
    icon: <svg width={12} height={12} viewBox="0 0 16 16" fill="none" stroke="#10B981" strokeWidth={1.5} strokeLinecap="round"><circle cx={6} cy={8} r={4} /><line x1={10} y1={8} x2={14} y2={8} /></svg>,
    color: '#10B981',
  },
  'Outputs': {
    icon: <svg width={12} height={12} viewBox="0 0 16 16" fill="#F59E0B" stroke="none"><circle cx={8} cy={8} r={5} /><circle cx={8} cy={8} r={2.5} fill="#78350F" /></svg>,
    color: '#F59E0B',
  },
  'MUX': {
    icon: <svg width={12} height={12} viewBox="0 0 16 16" fill="none" stroke="#8B5CF6" strokeWidth={1.5} strokeLinecap="round"><path d="M3,3 L3,13 L13,10 L13,6 Z" /></svg>,
    color: '#8B5CF6',
  },
  'DEMUX': {
    icon: <svg width={12} height={12} viewBox="0 0 16 16" fill="none" stroke="#EC4899" strokeWidth={1.5} strokeLinecap="round"><path d="M13,3 L13,13 L3,10 L3,6 Z" /></svg>,
    color: '#EC4899',
  },
  'Encoders': {
    icon: <svg width={12} height={12} viewBox="0 0 16 16" fill="none" stroke="#14B8A6" strokeWidth={1.5} strokeLinecap="round"><rect x={2} y={3} width={12} height={10} rx={2} /><line x1={5} y1={6} x2={11} y2={6} /><line x1={5} y1={8.5} x2={11} y2={8.5} /><line x1={5} y1={11} x2={9} y2={11} /></svg>,
    color: '#14B8A6',
  },
  'Advanced I/O': {
    icon: <svg width={12} height={12} viewBox="0 0 16 16" fill="none" stroke="#E879F9" strokeWidth={1.5} strokeLinecap="round"><rect x={2} y={4} width={12} height={8} rx={2} /><circle cx={6} cy={8} r={2} /><circle cx={11} cy={8} r={1} /></svg>,
    color: '#E879F9',
  },
  'Flip-Flops': {
    icon: <svg width={12} height={12} viewBox="0 0 16 16" fill="none" stroke="#60A5FA" strokeWidth={1.5} strokeLinecap="round"><rect x={2} y={3} width={12} height={10} rx={2} /><path d="M2 8 l3-3 v6 z" /></svg>,
    color: '#60A5FA',
  },
  'FIFO / LIFO': {
    icon: <svg width={12} height={12} viewBox="0 0 16 16" fill="none" stroke="#06B6D4" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><rect x={3} y={2} width={10} height={3} rx={1} /><rect x={3} y={6.5} width={10} height={3} rx={1} /><rect x={3} y={11} width={10} height={3} rx={1} /><path d="M1 3.5 h1 M1 12.5 h1" /></svg>,
    color: '#06B6D4',
  },
  'Decoders': {
    icon: <svg width={12} height={12} viewBox="0 0 16 16" fill="none" stroke="#FB923C" strokeWidth={1.5} strokeLinecap="round"><rect x={2} y={3} width={12} height={10} rx={2} /><line x1={5} y1={6} x2={11} y2={6} /><line x1={5} y1={8.5} x2={11} y2={8.5} /><line x1={5} y1={11} x2={9} y2={11} /></svg>,
    color: '#FB923C',
  },
};

function SidebarItem({ type }: { type: ComponentType }) {
  const def = COMPONENT_DEFS[type];
  const [isDragging, setIsDragging] = useState(false);
  const [hovered, setHovered] = useState(false);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    useCircuitStore.getState().setDraggedType(type);
    setIsDragging(true);

    const ghost = document.createElement('div');
    ghost.style.cssText = [
      'position:fixed', 'pointer-events:none', 'z-index:9999',
      'background:rgba(59,130,246,0.13)', 'border:1.5px dashed #3B82F6',
      'border-radius:8px', 'padding:5px 12px',
      'font-size:11px', 'font-weight:600', 'color:#93C5FD',
      'font-family:Inter,sans-serif', 'white-space:nowrap',
      'transform:translate(-50%,-50%)',
      `left:${e.clientX}px`, `top:${e.clientY}px`,
      'box-shadow:0 4px 16px rgba(59,130,246,0.22)',
    ].join(';');
    ghost.textContent = def.label;
    document.body.appendChild(ghost);

    const canvasEl = document.getElementById('canvas-container');

    const onMove = (ev: PointerEvent) => {
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;
      if (!canvasEl) return;
      const r = canvasEl.getBoundingClientRect();
      if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
        const s = useCircuitStore.getState();
        const cx = Math.round((ev.clientX - r.left - s.panX) / s.zoom / 20) * 20;
        const cy = Math.round((ev.clientY - r.top - s.panY) / s.zoom / 20) * 20;
        useCircuitStore.getState().setDragHoverPos({ x: cx, y: cy });
      } else {
        useCircuitStore.getState().setDragHoverPos(null);
      }
    };

    const onUp = (ev: PointerEvent) => {
      ghost.remove();
      useCircuitStore.getState().setDraggedType(null);
      useCircuitStore.getState().setDragHoverPos(null);
      setIsDragging(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);

      if (!canvasEl) return;
      const r = canvasEl.getBoundingClientRect();
      if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
        const s = useCircuitStore.getState();
        s.addComponent(type, (ev.clientX - r.left - s.panX) / s.zoom, (ev.clientY - r.top - s.panY) / s.zoom);
        window.dispatchEvent(new CustomEvent('schematic:componentPlaced'));
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }, [type, def.label]);

  return (
    <div
      onPointerDown={handlePointerDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '6px 8px', borderRadius: 6,
        background: isDragging
          ? 'rgba(59,130,246,0.12)'
          : hovered
          ? 'rgba(255,255,255,0.04)'
          : 'transparent',
        border: `1px solid ${isDragging ? 'rgba(59,130,246,0.3)' : hovered ? '#1E3A5F' : 'transparent'}`,
        cursor: 'grab',
        transition: 'all 0.15s ease',
        userSelect: 'none',
        touchAction: 'none',
        marginBottom: 1,
      }}
    >
      {/* Icon preview */}
      <div style={{
        width: 36, height: 30,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, opacity: hovered ? 1 : 0.75,
        transition: 'opacity 0.15s',
      }}>
        <GatePreview type={type} />
      </div>

      {/* Label */}
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{
          fontSize: 11, fontWeight: 500,
          color: hovered ? '#CBD5E1' : 'var(--text-dim)',
          lineHeight: 1.2, transition: 'color 0.15s',
          whiteSpace: 'nowrap' as const, overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          {def.label}
        </div>
        <div style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>
          {def.pins.filter(p => p.role === 'input').length}in ·{' '}
          {def.pins.filter(p => p.role === 'output').length}out
        </div>
      </div>

      <div style={{
        opacity: hovered ? 0.6 : 0,
        transition: 'opacity 0.15s',
        flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 2,
      }}>
        {[0,1,2].map(i => (
          <div key={i} style={{ display: 'flex', gap: 2 }}>
            <div style={{ width: 2, height: 2, borderRadius: 1, background: '#475569' }} />
            <div style={{ width: 2, height: 2, borderRadius: 1, background: '#475569' }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function CategorySection({ name, types, forceOpen, forceClose }: { name: string; types: ComponentType[], forceOpen: number, forceClose: number }) {
  const [open, setOpen] = useState(['Logic Gates','Inputs','Outputs'].includes(name));
  useEffect(() => { if (forceOpen > 0) setOpen(true); }, [forceOpen]);
  useEffect(() => { if (forceClose > 0) setOpen(false); }, [forceClose]);
  const meta = CATEGORY_META[name] ?? { icon: '▸', color: 'var(--text-muted)' };
  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (contentRef.current) {
      setContentHeight(contentRef.current.scrollHeight);
    }
  }, [types.length]);

  return (
    <div style={{ marginBottom: 4 }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 10,
          padding: '8px 8px', background: 'transparent',
          borderRadius: 8, border: 'none',
          fontSize: 10, fontWeight: 700, letterSpacing: '0.04em',
          textTransform: 'uppercase' as const,
          color: open ? 'var(--text)' : 'var(--text-dim)',
          cursor: 'pointer', transition: 'all 0.2s',
        }}
        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
      >
        <span style={{ display: 'flex', alignItems: 'center' }}>{meta.icon}</span>
        <span style={{ flex: 1, textAlign: 'left' }}>{name}</span>
        <span style={{
          fontSize: 10, color: 'var(--text-dim)', fontWeight: 600,
          background: 'var(--panel2)', padding: '2px 8px', borderRadius: 12,
        }}>
          {types.length}
        </span>
        <span style={{
          fontSize: 10, transition: 'transform 0.2s ease', color: 'var(--text-muted)',
          transform: open ? 'rotate(90deg)' : 'rotate(0deg)',
          display: 'flex', alignItems: 'center',
        }}>
          <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </span>
      </button>

      <div
        ref={contentRef}
        className="category-items"
        style={{
          maxHeight: open ? (contentHeight ?? 999) : 0,
          opacity: open ? 1 : 0,
          padding: open ? '2px 4px 4px' : '0 4px',
        }}
      >
        {types.map(t => <SidebarItem key={t} type={t} />)}
      </div>
    </div>
  );
}

export const Sidebar: React.FC = () => {
  const [search, setSearch] = useState('');
  const [forceOpen, setForceOpen] = useState(0);
  const [forceClose, setForceClose] = useState(0);

  const byCategory = CATEGORIES.reduce<Record<string, ComponentType[]>>((acc, cat) => {
    acc[cat] = SIDEBAR_ORDER.filter(t => {
      const def = COMPONENT_DEFS[t];
      if (def.category !== cat) return false;
      if (!search) return true;
      return (
        def.label.toLowerCase().includes(search.toLowerCase()) ||
        t.toLowerCase().includes(search.toLowerCase())
      );
    });
    return acc;
  }, {});

  return (
    <aside style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      {/* Header */}
      <div style={{ padding: '16px 16px 12px', flexShrink: 0 }}>
        <div style={{
          fontSize: 11, fontWeight: 700, color: '#8B5CF6',
          letterSpacing: '0.06em', textTransform: 'uppercase' as const,
          marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <span>Components</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setForceOpen(f => f + 1)} style={{ background: 'transparent', border: 'none', color: '#64748B', fontSize: 9, cursor: 'pointer', textTransform: 'uppercase', padding: 0, fontWeight: 700 }} onMouseEnter={e => e.currentTarget.style.color = '#94A3B8'} onMouseLeave={e => e.currentTarget.style.color = '#64748B'}>Expand All</button>
            <button onClick={() => setForceClose(f => f + 1)} style={{ background: 'transparent', border: 'none', color: '#64748B', fontSize: 9, cursor: 'pointer', textTransform: 'uppercase', padding: 0, fontWeight: 700 }} onMouseEnter={e => e.currentTarget.style.color = '#94A3B8'} onMouseLeave={e => e.currentTarget.style.color = '#64748B'}>Collapse All</button>
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search components..."
            style={{
              width: '100%', background: 'var(--panel2)',
              border: '1px solid var(--border)', borderRadius: 20,
              padding: '8px 28px 8px 32px',
              fontSize: 12, color: 'var(--text-dim)',
              outline: 'none',
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}
            onFocus={e => {
              e.currentTarget.style.borderColor = '#8B5CF6';
              e.currentTarget.style.boxShadow = '0 0 0 3px rgba(139, 92, 246, 0.1)';
            }}
            onBlur={e => {
              e.currentTarget.style.borderColor = 'var(--border)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          />
          {/* Search icon */}
          <svg width={14} height={14} viewBox="0 0 16 16" fill="none" stroke="#475569"
            strokeWidth={1.8} strokeLinecap="round"
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
            <circle cx={7} cy={7} r={4.5} />
            <line x1={10.5} y1={10.5} x2={14} y2={14} />
          </svg>
          {/* Clear button */}
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{
                position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                background: 'rgba(255,255,255,0.1)', border: 'none', color: 'var(--text-dim)', fontSize: 10,
                cursor: 'pointer', padding: '2px 6px', borderRadius: 10, lineHeight: 1,
              }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.2)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
            >
              /
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px 16px' }}>
        {CATEGORIES.map(cat => {
          const types = byCategory[cat];
          if (!types || types.length === 0) return null;
          return <CategorySection key={cat} name={cat} types={types} forceOpen={forceOpen} forceClose={forceClose} />;
        })}
      </div>

      {/* Footer */}
      <div style={{
        padding: '10px 16px',
        borderTop: '1px solid var(--border)',
        flexShrink: 0,
        fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.7,
        display: 'flex', alignItems: 'center', gap: 6,
      }}>
        <svg width={10} height={10} viewBox="0 0 16 16" fill="none" stroke="#475569" strokeWidth={1.5} strokeLinecap="round" style={{ flexShrink: 0 }}>
          <circle cx={8} cy={8} r={5.5} />
          <line x1={8} y1={5} x2={8} y2={8.5} />
          <circle cx={8} cy={11} r={0.5} fill="#475569" />
        </svg>
        Drag and Drop Components onto the Schematic Window
      </div>
    </aside>
  );
};
