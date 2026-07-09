import React, { useRef, useEffect, useState } from 'react';
import { useCircuitStore } from '../store/useCircuitStore';

export const LogicAnalyzer: React.FC = () => {
  const {
    probedWireIds, probeData, clockTick, isSimulating,
    waveformMinimized, setWaveformMinimized,
    resetProbes, clearProbes, tickClock,
  } = useCircuitStore(s => ({
    probedWireIds: s.probedWireIds,
    probeData: s.probeData,
    clockTick: s.clockTick,
    isSimulating: s.isSimulating,
    waveformMinimized: s.waveformMinimized,
    setWaveformMinimized: s.setWaveformMinimized,
    resetProbes: s.resetProbes,
    clearProbes: s.clearProbes,
    tickClock: s.tickClock,
  }));

  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);

  useEffect(() => {
    if (!waveformMinimized && containerRef.current) {
      setWidth(containerRef.current.clientWidth);
    }
    const handleResize = () => {
      if (containerRef.current) setWidth(containerRef.current.clientWidth);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [probedWireIds.length, waveformMinimized]);

  if (probedWireIds.length === 0) return null;

  const MAX_TICKS = 100;
  const startTick = Math.max(0, clockTick - MAX_TICKS);
  const TICK_WIDTH = Math.max(5, (width - 100) / MAX_TICKS);
  const ROW_HEIGHT = 40;

  const isOpen = !waveformMinimized;
  const glowRed = isSimulating && waveformMinimized;

  // ── Shared button style ───────────────────────────────────────
  const btn = (extra?: React.CSSProperties): React.CSSProperties => ({
    background: 'var(--panel2)', border: '1px solid var(--border2)',
    color: 'var(--text)', padding: '4px 10px', borderRadius: 6,
    cursor: 'pointer', fontSize: 11,
    display: 'flex', alignItems: 'center', gap: 4,
    ...extra,
  });

  return (
    <>
      {/* ── Full panel — always mounted, CSS-animated ────────── */}
      <div
        ref={containerRef}
        style={{
          position: 'absolute', bottom: 16, left: '50%',
          width: '80%', maxWidth: 1200,
          zIndex: 10,
          transformOrigin: 'bottom center',
          // Animate: open ↔ collapsed
          transform: isOpen
            ? 'translateX(-50%) scaleY(1)'
            : 'translateX(-50%) scaleY(0)',
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
          transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1), opacity 0.22s ease',
          // Visual chrome
          background: 'var(--panel)', border: '1px solid var(--border)',
          borderRadius: 12, padding: 12,
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          backdropFilter: 'blur(10px)',
          overflowY: 'auto', maxHeight: 300,
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          marginBottom: 8, paddingBottom: 8, borderBottom: '1px solid var(--border2)',
        }}>
          <h3 style={{ margin: 0, fontSize: 13, color: 'var(--text-dim)', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Logic Analyzer
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Manual Tick */}
            <button
              onClick={tickClock}
              disabled={!isSimulating}
              title="Manual clock tick"
              style={btn({
                color: isSimulating ? '#60A5FA' : 'var(--text-muted)',
                borderColor: isSimulating ? 'rgba(59,130,246,0.4)' : 'var(--border2)',
                background: isSimulating ? 'rgba(59,130,246,0.08)' : 'var(--panel2)',
                opacity: isSimulating ? 1 : 0.5,
                cursor: isSimulating ? 'pointer' : 'not-allowed',
              })}>
              {/* Clock icon */}
              <svg width={11} height={11} viewBox="0 0 16 16" fill="none"
                stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <circle cx={8} cy={8} r={6} />
                <polyline points="8,5 8,8 10,9.5" />
              </svg>
              Tick
            </button>

            {/* Tick count */}
            <span style={{ fontSize: 11, color: 'var(--text-muted)', minWidth: 52 }}>
              Tick: {clockTick}
            </span>

            {/* Minimize */}
            <button
              onClick={() => setWaveformMinimized(true)}
              title="Minimize"
              style={btn()}>
              <svg width={11} height={11} viewBox="0 0 16 16" fill="none"
                stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3,5 8,11 13,5" />
              </svg>
              Min
            </button>

            <button onClick={resetProbes} style={btn()}>Reset</button>
            <button onClick={clearProbes} style={btn({ background: '#7F1D1D', border: '1px solid #991B1B', color: '#FECACA' })}>
              Close
            </button>
          </div>
        </div>

        {/* Waveform SVG */}
        <svg width={width - 24} height={probedWireIds.length * ROW_HEIGHT}>
          {probedWireIds.map((wireId, idx) => {
            const data = probeData[wireId] || [];
            const yOffset = idx * ROW_HEIGHT;

            let lastVal = 0;
            const wavePoints: { x: number; y: number }[] = [];

            let dataIdx = 0;
            while (dataIdx < data.length && data[dataIdx].tick <= startTick) {
              lastVal = data[dataIdx].val;
              dataIdx++;
            }

            for (let i = 0; i <= MAX_TICKS; i++) {
              const currentTick = startTick + i;
              while (dataIdx < data.length && data[dataIdx].tick === currentTick) {
                lastVal = data[dataIdx].val;
                dataIdx++;
              }
              const px = 100 + i * TICK_WIDTH;
              const py = yOffset + (lastVal ? 10 : 30);
              if (i > 0) {
                const prevPy = wavePoints[wavePoints.length - 1]?.y ?? py;
                if (prevPy !== py) wavePoints.push({ x: px, y: prevPy });
              }
              wavePoints.push({ x: px, y: py });
            }

            const pathD = wavePoints.length > 0
              ? `M ${wavePoints.map(p => `${p.x} ${p.y}`).join(' L ')}`
              : `M 100 ${yOffset + 30} h ${MAX_TICKS * TICK_WIDTH}`;

            return (
              <g key={wireId}>
                <text x={10} y={yOffset + 24} fill="var(--text)" fontSize={12} fontWeight={600}>
                  Probe {idx + 1}
                </text>
                <text x={70} y={yOffset + 24} fill={lastVal ? '#10B981' : '#64748B'} fontSize={10} fontWeight={700}>
                  {lastVal ? 'HIGH' : 'LOW'}
                </text>
                <rect x={100} y={yOffset} width={MAX_TICKS * TICK_WIDTH} height={ROW_HEIGHT}
                  fill={idx % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent'} />
                <path d={pathD} fill="none" stroke="#F59E0B" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
          <line
            x1={100 + MAX_TICKS * TICK_WIDTH} y1={0}
            x2={100 + MAX_TICKS * TICK_WIDTH} y2={probedWireIds.length * ROW_HEIGHT}
            stroke="#3B82F6" strokeWidth={1} strokeDasharray="4 2" opacity={0.5} />
        </svg>
      </div>

      {/* ── Minimized pill — CSS-animated ────────────────────── */}
      <button
        onClick={() => setWaveformMinimized(false)}
        title="Restore waveform window"
        style={{
          position: 'absolute', bottom: 16, left: 16, zIndex: 6,
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '6px 14px', borderRadius: 20,
          border: `1px solid ${glowRed ? 'rgba(239,68,68,0.5)' : 'var(--border2)'}`,
          background: glowRed ? 'rgba(239,68,68,0.12)' : 'var(--panel2)',
          backdropFilter: 'blur(8px)',
          cursor: 'pointer',
          fontSize: 11, fontWeight: 700,
          color: glowRed ? '#FCA5A5' : 'var(--text-dim)',
          letterSpacing: '0.04em',
          boxShadow: glowRed ? '0 0 16px rgba(239,68,68,0.5), 0 0 6px rgba(239,68,68,0.25)' : 'none',
          animation: glowRed ? 'pulse-glow 1.8s ease-in-out infinite' : 'none',
          // Animate pill in/out
          opacity: waveformMinimized ? 1 : 0,
          transform: waveformMinimized ? 'scale(1)' : 'scale(0.85)',
          pointerEvents: waveformMinimized ? 'auto' : 'none',
          transition: 'opacity 0.22s ease, transform 0.22s ease, box-shadow 0.3s, background 0.3s, border-color 0.3s, color 0.3s',
        }}
      >
        <svg width={12} height={10} viewBox="0 0 24 20" fill="none"
          stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <polyline points="0,10 4,10 4,2 8,2 8,18 12,18 12,2 16,2 16,10 20,10 24,10" />
        </svg>
        Waveforms
      </button>
    </>
  );
};
