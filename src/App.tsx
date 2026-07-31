import React, { useState, useEffect } from 'react';
import { Toolbar } from './components/Toolbar';
import { Sidebar } from './components/Sidebar';
import { Canvas } from './components/Canvas';
import { PropertiesPanel } from './components/PropertiesPanel';
import { MiniMap } from './components/MiniMap';
import { ValidationPanel } from './components/ValidationPanel';
import { LogicAnalyzer } from './components/LogicAnalyzer';
import { useCircuitStore } from './store/useCircuitStore';
import { useShallow } from 'zustand/react/shallow';

import { useAuthStore } from './store/useAuthStore';
import { AuthPortal } from './components/AuthPortal';

function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const h = () => setMobile(window.innerWidth < 768);
    window.addEventListener('resize', h);
    return () => window.removeEventListener('resize', h);
  }, []);
  return mobile;
}

export default function App() {
  const initAuth = useAuthStore(s => s.init);
  const { user, loading, guestMode, setGuestMode } = useAuthStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [mobileTab, setMobileTab] = useState<'components' | 'properties' | null>(null);
  const isMobile = useIsMobile();

  // Auto-close mobile overlay when a component is successfully placed
  useEffect(() => {
    const handler = () => setMobileTab(null);
    window.addEventListener('schematic:componentPlaced', handler);
    return () => window.removeEventListener('schematic:componentPlaced', handler);
  }, []);

  // If auth is loading, render a premium splash loading screen
  if (loading) {
    return (
      <div style={{
        height: '100vh', width: '100vw', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', background: '#030712', gap: 16,
      }}>
        <img src="/images/logo.png" alt="SchematicLab Logo" style={{ width: 64, height: 64, objectFit: 'contain', animation: 'pulse 1.5s infinite' }} />
        <span style={{ fontSize: 13, color: '#64748B', fontFamily: 'Inter,sans-serif', fontWeight: 500, letterSpacing: '0.05em' }}>
          LOADING SCHEMATICLAB...
        </span>
      </div>
    );
  }

  // If not logged in and not in guest mode, show the full screen landing/auth portal
  if (!user && !guestMode) {
    return <AuthPortal onExploreGuest={() => setGuestMode(true)} />;
  }

  if (isMobile) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column',
        height: '100vh', width: '100vw', overflow: 'hidden',
        background: 'var(--bg)',
      }}>
        <Toolbar />

        {/* Full-screen canvas */}
        <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
          <Canvas />
          <MiniMap />
          <ValidationPanel />
          <LogicAnalyzer />

          {/* Zoom controls */}
          <div style={{
            position: 'absolute', bottom: 10, left: 16, zIndex: 5,
            display: 'flex', flexDirection: 'column', gap: 4,
          }}>
            <ZoomBtn icon="+" title="Zoom in"    delta={1.2} />
            <ZoomBtn icon="−" title="Zoom out"   delta={0.83} />
            <ZoomBtn icon="⛶" title="Reset view" delta={1} reset />
          </div>
        </div>

        {/* Mobile overlay — Components */}
        {mobileTab === 'components' && (
          <div
            style={{
              position: 'fixed', inset: 0, zIndex: 60,
              background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)',
            }}
            onPointerDown={() => setMobileTab(null)}
          >
            <div
              style={{
                position: 'absolute', left: 0, top: 0, bottom: 0,
                width: 'min(80vw, 300px)',
                background: 'var(--panel)',
                borderRight: '1px solid var(--border)',
                overflowY: 'auto',
                display: 'flex', flexDirection: 'column',
              }}
              onPointerDown={e => e.stopPropagation()}
            >
              <Sidebar />
            </div>
          </div>
        )}

        {/* Mobile overlay — Properties */}
        {mobileTab === 'properties' && (
          <div
            style={{
              position: 'fixed', inset: 0, zIndex: 60,
              background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)',
            }}
            onPointerDown={() => setMobileTab(null)}
          >
            <div
              style={{
                position: 'absolute', right: 0, top: 0, bottom: 0,
                width: 'min(85vw, 280px)',
                background: 'var(--panel)',
                borderLeft: '1px solid var(--border)',
                overflowY: 'auto',
              }}
              onPointerDown={e => e.stopPropagation()}
            >
              <PropertiesPanel />
            </div>
          </div>
        )}

        {/* Bottom tab bar */}
        <div style={{
          height: 58, flexShrink: 0,
          display: 'flex',
          borderTop: '1px solid var(--border)',
          background: 'var(--panel)',
        }}>
          <MobileTabBtn
            active={mobileTab === 'components'}
            label="Components"
            onClick={() => setMobileTab(t => t === 'components' ? null : 'components')}
            icon={
              <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <rect x={3} y={3} width={8} height={8} rx={1.5} />
                <rect x={13} y={3} width={8} height={8} rx={1.5} />
                <rect x={3} y={13} width={8} height={8} rx={1.5} />
                <rect x={13} y={13} width={8} height={8} rx={1.5} />
              </svg>
            }
          />
          <MobileTabBtn
            active={mobileTab === 'properties'}
            label="Properties"
            onClick={() => setMobileTab(t => t === 'properties' ? null : 'properties')}
            icon={
              <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <circle cx={12} cy={12} r={3} />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" />
              </svg>
            }
          />
        </div>
      </div>
    );
  }

  // ── Desktop layout ─────────────────────────────────────────────

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100vh', width: '100vw', overflow: 'hidden',
      background: 'var(--bg)', padding: 10, gap: 10,
    }}>
      <Toolbar />

      <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 10, overflow: 'hidden' }}>

        {/* ── Left sidebar ── */}
        <div
          id="tour-sidebar"
          className="floating-panel"
          style={{
            width: leftCollapsed ? 0 : 224, flexShrink: 0,
            opacity: leftCollapsed ? 0 : 1,
            overflow: 'hidden',
            transition: 'width 0.22s cubic-bezier(0.4,0,0.2,1), opacity 0.18s ease',
            borderWidth: leftCollapsed ? 0 : undefined,
          }}
        >
          <Sidebar />
        </div>

        {/* ── Canvas region ── */}
        <div id="tour-canvas" className="floating-panel" style={{ flex: 1, minWidth: 0, position: 'relative' }}>

          {/* Left toggle */}
          <CollapseBtn
            side="left"
            collapsed={leftCollapsed}
            onClick={() => setLeftCollapsed(v => !v)}
            label="Components"
          />

          {/* Right toggle */}
          <CollapseBtn
            side="right"
            collapsed={rightCollapsed}
            onClick={() => setRightCollapsed(v => !v)}
            label="Properties"
          />

          <Canvas />
          <MiniMap />
          <ValidationPanel />
          <LogicAnalyzer />

          {/* Zoom controls */}
          <div
            id="tour-zoom-controls"
            data-export-ignore="true"
            style={{
              position: 'absolute', bottom: 54, left: 16, zIndex: 5,
              display: 'flex', flexDirection: 'column', gap: 4,
            }}
          >
            <ZoomBtn icon="+" title="Zoom in (Ctrl =)"  delta={1.2} />
            <ZoomBtn icon="−" title="Zoom out (Ctrl -)" delta={0.83} />
            <ZoomBtn icon="⛶" title="Reset view (F)"   delta={1} reset />
          </div>
        </div>

        {/* ── Right properties panel ── */}
        <div
          id="tour-properties"
          className="floating-panel"
          style={{
            width: rightCollapsed ? 0 : 248, flexShrink: 0,
            opacity: rightCollapsed ? 0 : 1,
            overflow: 'hidden',
            transition: 'width 0.22s cubic-bezier(0.4,0,0.2,1), opacity 0.18s ease',
            borderWidth: rightCollapsed ? 0 : undefined,
          }}
        >
          <PropertiesPanel />
        </div>
      </div>
    </div>
  );
}

/* ── Mobile tab button ───────────────────────────────────────── */

function MobileTabBtn({ active, label, icon, onClick }: {
  active: boolean;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 4,
        background: active ? 'rgba(139,92,246,0.12)' : 'transparent',
        border: 'none',
        color: active ? '#A78BFA' : '#64748B',
        cursor: 'pointer',
        transition: 'background 0.15s, color 0.15s',
        borderTop: active ? '2px solid #8B5CF6' : '2px solid transparent',
      }}
    >
      {icon}
      <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.02em' }}>{label}</span>
    </button>
  );
}

/* ── Collapse button (desktop) ───────────────────────────────── */

function CollapseBtn({ side, collapsed, onClick, label }: {
  side: 'left' | 'right';
  collapsed: boolean;
  onClick: () => void;
  label: string;
}) {
  const [hov, setHov] = React.useState(false);
  const pos = side === 'left' ? { top: 14, left: 14 } : { top: 14, right: 14 };
  const chevronOpen  = side === 'left' ? '‹' : '›';
  const chevronClose = side === 'left' ? '›' : '‹';

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      title={collapsed ? `Show ${label}` : `Hide ${label}`}
      style={{
        position: 'absolute', zIndex: 10, ...pos,
        display: 'flex', alignItems: 'center', gap: 5,
        padding: collapsed ? '6px 12px' : '6px 10px',
        borderRadius: 20,
        background: hov
          ? 'rgba(139,92,246,0.14)'
          : 'rgba(10,16,32,0.85)',
        border: `1px solid ${hov ? 'rgba(139,92,246,0.4)' : 'rgba(255,255,255,0.08)'}`,
        backdropFilter: 'blur(12px)',
        color: hov ? '#C4B5FD' : '#64748B',
        fontSize: 12, fontWeight: 600,
        cursor: 'pointer',
        transition: 'all 0.18s ease',
        boxShadow: '0 2px 12px rgba(0,0,0,0.35)',
      }}
    >
      <span style={{ fontSize: 14, lineHeight: 1, fontWeight: 300 }}>
        {collapsed ? chevronClose : chevronOpen}
      </span>
      {collapsed && (
        <span style={{ fontSize: 11, letterSpacing: '0.01em' }}>{label}</span>
      )}
    </button>
  );
}

/* ── Zoom buttons ────────────────────────────────────────────── */

function ZoomBtn({ icon, title, delta, reset }: {
  icon: string; title: string; delta: number; reset?: boolean;
}) {
  const [hov, setHov] = React.useState(false);
  const { zoom, panX, panY, setZoom, setPan, resetView } = useCircuitStore(useShallow(s => ({
    zoom: s.zoom, panX: s.panX, panY: s.panY,
    setZoom: s.setZoom, setPan: s.setPan, resetView: s.resetView,
  })));

  return (
    <button
      title={title}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      onClick={() => {
        if (reset) { resetView(); return; }
        const vw = window.innerWidth / 2, vh = window.innerHeight / 2;
        const nz = Math.max(0.25, Math.min(4.0, zoom * delta));
        setPan(vw - (vw - panX) * (nz / zoom), vh - (vh - panY) * (nz / zoom));
        setZoom(nz);
      }}
      style={{
        width: 34, height: 34, borderRadius: 10,
        background: hov ? 'rgba(139,92,246,0.15)' : 'rgba(10,16,32,0.85)',
        border: `1px solid ${hov ? 'rgba(139,92,246,0.4)' : 'rgba(255,255,255,0.08)'}`,
        backdropFilter: 'blur(12px)',
        color: hov ? '#C4B5FD' : '#4E637A',
        fontSize: 16, fontWeight: 400,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer',
        transition: 'all 0.16s ease',
        boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
        lineHeight: 1, userSelect: 'none',
      }}
    >
      {icon}
    </button>
  );
}
