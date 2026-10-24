import React from 'react';
import { useCircuitStore } from '../store/useCircuitStore';
import { COMPONENT_DEFS } from '../engine/componentDefinitions';
import type { ComponentType } from '../types';

// ── Truth table data ──────────────────────────────────────────

type Cell = string | number;
type TruthTableDef = {
  headers: string[];
  rows: Cell[][];
  outputCols: number[];
  note?: string;
};

const TRUTH_TABLES: Partial<Record<ComponentType, TruthTableDef>> = {
  AND:  { headers: ['A','B','Y'], outputCols: [2], rows: [[0,0,0],[0,1,0],[1,0,0],[1,1,1]] },
  OR:   { headers: ['A','B','Y'], outputCols: [2], rows: [[0,0,0],[0,1,1],[1,0,1],[1,1,1]] },
  NOT:  { headers: ['A','Y'],    outputCols: [1], rows: [[0,1],[1,0]] },
  NAND: { headers: ['A','B','Y'], outputCols: [2], rows: [[0,0,1],[0,1,1],[1,0,1],[1,1,0]] },
  NOR:  { headers: ['A','B','Y'], outputCols: [2], rows: [[0,0,1],[0,1,0],[1,0,0],[1,1,0]] },
  XOR:  { headers: ['A','B','Y'], outputCols: [2], rows: [[0,0,0],[0,1,1],[1,0,1],[1,1,0]] },
  XNOR: { headers: ['A','B','Y'], outputCols: [2], rows: [[0,0,1],[0,1,0],[1,0,0],[1,1,1]] },
  SRLATCH: {
    headers: ['S','R','Q',"Q'"], outputCols: [2,3],
    rows: [[0,0,'Q',"Q'"],[0,1,0,1],[1,0,1,0],[1,1,'X','X']],
    note: 'S=R=1 is invalid',
  },
  DFF: {
    headers: ['D','Q'], outputCols: [1],
    rows: [[0,0],[1,1]],
    note: 'Clocked on rising ↑ edge',
  },
  JKFF: {
    headers: ['J','K',"Q'"], outputCols: [2],
    rows: [[0,0,'Q'],[0,1,0],[1,0,1],[1,1,"Q'"]],
    note: 'Clocked on rising ↑ edge · 1,1 = toggle',
  },
  TFF: {
    headers: ['T',"Q'"], outputCols: [1],
    rows: [[0,'Q'],[1,"Q'"]],
    note: 'Clocked on rising ↑ edge · T=1 toggles',
  },
  MUX2: {
    headers: ['S','Y'], outputCols: [1],
    rows: [[0,'I0'],[1,'I1']],
    note: 'Y = S ? I1 : I0',
  },
  MUX4: {
    headers: ['S1','S0','Y'], outputCols: [2],
    rows: [[0,0,'I0'],[0,1,'I1'],[1,0,'I2'],[1,1,'I3']],
  },
  MUX8: {
    headers: ['S2','S1','S0','Y'], outputCols: [3],
    rows: [
      [0,0,0,'I0'],[0,0,1,'I1'],[0,1,0,'I2'],[0,1,1,'I3'],
      [1,0,0,'I4'],[1,0,1,'I5'],[1,1,0,'I6'],[1,1,1,'I7'],
    ],
  },
  MUX8_3BIT: {
    headers: ['S2','S1','S0','Output'], outputCols: [3],
    rows: [
      [0,0,0,'I0[2..0]'],[0,0,1,'I1[2..0]'],[0,1,0,'I2[2..0]'],[0,1,1,'I3[2..0]'],
      [1,0,0,'I4[2..0]'],[1,0,1,'I5[2..0]'],[1,1,0,'I6[2..0]'],[1,1,1,'I7[2..0]'],
    ],
    note: 'Selects 3-bit word: Y[2..0] = Is[2..0]',
  },
  DEMUX2: {
    headers: ['S','Y0','Y1'], outputCols: [1,2],
    rows: [[0,'IN',0],[1,0,'IN']],
  },
  DEMUX4: {
    headers: ['S1','S0','→'], outputCols: [2],
    rows: [[0,0,'Y0'],[0,1,'Y1'],[1,0,'Y2'],[1,1,'Y3']],
    note: 'Active output = IN, others = 0',
  },
  ENC42: {
    headers: ['Hi','A1','A0'], outputCols: [1,2],
    rows: [['I0',0,0],['I1',0,1],['I2',1,0],['I3',1,1]],
    note: 'Priority I3 > I2 > I1 > I0',
  },
  ENC83: {
    headers: ['Hi','A2','A1','A0'], outputCols: [1,2,3],
    rows: [
      ['I0',0,0,0],['I1',0,0,1],['I2',0,1,0],['I3',0,1,1],
      ['I4',1,0,0],['I5',1,0,1],['I6',1,1,0],['I7',1,1,1],
    ],
    note: 'Priority I7 > ... > I0',
  },
  PRIENC42: {
    headers: ['Active','Y1','Y0','V'], outputCols: [1,2,3],
    rows: [
      ['None',0,0,0],
      ['D0',0,0,1],
      ['D1',0,1,1],
      ['D2',1,0,1],
      ['D3',1,1,1],
    ],
    note: 'Priority D3 > D2 > D1 > D0. V=1 when any input active.',
  },
  PRIENC83: {
    headers: ['Active','Y2','Y1','Y0','V'], outputCols: [1,2,3,4],
    rows: [
      ['None',0,0,0,0],
      ['D0',0,0,0,1],
      ['D1',0,0,1,1],
      ['D2',0,1,0,1],
      ['D3',0,1,1,1],
      ['D4',1,0,0,1],
      ['D5',1,0,1,1],
      ['D6',1,1,0,1],
      ['D7',1,1,1,1],
    ],
    note: 'Priority D7 > ... > D0. V=1 when any input active.',
  },
  DEC24: {
    headers: ['A1','A0','Y0','Y1','Y2','Y3'], outputCols: [2,3,4,5],
    rows: [[0,0,1,0,0,0],[0,1,0,1,0,0],[1,0,0,0,1,0],[1,1,0,0,0,1]],
  },
  DEC38: {
    headers: ['A2','A1','A0','→'], outputCols: [3],
    rows: [
      [0,0,0,'Y0'],[0,0,1,'Y1'],[0,1,0,'Y2'],[0,1,1,'Y3'],
      [1,0,0,'Y4'],[1,0,1,'Y5'],[1,1,0,'Y6'],[1,1,1,'Y7'],
    ],
    note: 'Active output = 1, others = 0',
  },
  HALFADD: {
    headers: ['A','B','SUM','COUT'], outputCols: [2,3],
    rows: [[0,0,0,0],[0,1,1,0],[1,0,1,0],[1,1,0,1]],
    note: 'SUM = A⊕B, COUT = A·B',
  },
  FULLADD: {
    headers: ['A','B','CIN','SUM','COUT'], outputCols: [3,4],
    rows: [[0,0,0,0,0],[0,0,1,1,0],[0,1,0,1,0],[0,1,1,0,1],[1,0,0,1,0],[1,0,1,0,1],[1,1,0,0,1],[1,1,1,1,1]],
    note: 'SUM = A⊕B⊕CIN, COUT = AB+BCIN+ACIN',
  },
  HALFSUB: {
    headers: ['A','B','DIFF','BOUT'], outputCols: [2,3],
    rows: [[0,0,0,0],[0,1,1,1],[1,0,1,0],[1,1,0,0]],
    note: "DIFF = A⊕B, BOUT = A'·B",
  },
  FULLSUB: {
    headers: ['A','B','BIN','DIFF','BOUT'], outputCols: [3,4],
    rows: [[0,0,0,0,0],[0,0,1,1,1],[0,1,0,1,1],[0,1,1,0,1],[1,0,0,1,0],[1,0,1,0,0],[1,1,0,0,0],[1,1,1,1,1]],
    note: "DIFF = A⊕B⊕BIN, BOUT = A'B+A'BIN+BBIN",
  },
  UDCOUNTER: {
    headers: ['CLK','DIR','Function'], outputCols: [2],
    rows: [
      ['↑', 0, 'Count UP (+1)'],
      ['↑', 1, 'Count DOWN (−1)'],
      ['0 / 1', 'X', 'Hold value'],
    ],
    note: 'Clocked on rising ↑ edge · Wraps at 2^N − 1',
  },
};

// ── Truth table renderer ──────────────────────────────────────

function TruthTable({ type }: { type: ComponentType }) {
  const tt = TRUTH_TABLES[type];
  if (!tt) return null;

  const cellColor = (val: Cell, isOutput: boolean): string => {
    if (val === 'X') return '#F59E0B';
    if (!isOutput) return 'var(--text-dim)';
    if (val === 0) return 'var(--text-muted)';
    if (val === 1) return '#10B981';
    return 'var(--accent)';
  };

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{
        fontSize: 11, fontWeight: 700, color: '#8B5CF6',
        letterSpacing: '0.06em', textTransform: 'uppercase' as const,
        marginBottom: 8,
      }}>
        Truth Table
      </div>
      <div style={{
        background: 'var(--panel2)', borderRadius: 8,
        border: '1px solid var(--border)', overflow: 'hidden',
      }}>
        <table style={{
          width: '100%', borderCollapse: 'collapse',
          fontFamily: 'JetBrains Mono, monospace', fontSize: 10,
        }}>
          <thead>
            <tr style={{ background: 'var(--panel3)' }}>
              {tt.headers.map((h, i) => (
                <th key={i} style={{
                  padding: '5px 4px', fontWeight: 700,
                  color: tt.outputCols.includes(i) ? 'var(--accent)' : 'var(--text-dim)',
                  borderBottom: '1px solid var(--border)',
                  borderRight: i < tt.headers.length - 1 ? '1px solid var(--border)' : 'none',
                  textAlign: 'center', letterSpacing: '0.04em',
                  fontSize: 9,
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tt.rows.map((row, ri) => (
              <tr key={ri} style={{ background: ri % 2 === 1 ? 'var(--panel3)' : 'transparent' }}>
                {row.map((cell, ci) => {
                  const isOut = tt.outputCols.includes(ci);
                  return (
                    <td key={ci} style={{
                      padding: '4px 4px', textAlign: 'center',
                      color: cellColor(cell, isOut),
                      fontWeight: isOut ? 700 : 400,
                      borderRight: ci < row.length - 1 ? '1px solid var(--border)' : 'none',
                    }}>
                      {String(cell)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tt.note && (
        <div style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 5, lineHeight: 1.5 }}>
          {tt.note}
        </div>
      )}
    </div>
  );
}

// ── Shared UI atoms ───────────────────────────────────────────

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div style={{
    fontSize: 11, fontWeight: 700, color: '#8B5CF6',
    letterSpacing: '0.06em', textTransform: 'uppercase' as const,
    marginBottom: 12, marginTop: 16,
  }}>
    {children}
  </div>
);

const PropRow = ({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) => (
  <div style={{
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '5px 0', borderBottom: '1px solid var(--border)',
    gap: 8,
  }}>
    <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>{label}</span>
    <span style={{
      fontSize: 11, color: 'var(--text-dim)', textAlign: 'right',
      fontFamily: mono ? 'JetBrains Mono, monospace' : undefined,
    }}>
      {value}
    </span>
  </div>
);

const BitBadge = ({ val, label }: { val: number; label: string }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, minWidth: 26 }}>
    <div style={{
      width: 24, height: 24, borderRadius: 6,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: val === 1
        ? 'linear-gradient(135deg, #1D4ED8, #2563EB)'
        : 'linear-gradient(135deg, #1A2744, #1F2937)',
      border: `1px solid ${val === 1 ? '#3B82F6' : '#1E3A5F'}`,
      fontSize: 12, fontWeight: 700,
      color: val === 1 ? '#93C5FD' : 'var(--text-muted)',
      fontFamily: 'JetBrains Mono, monospace',
      boxShadow: val === 1 ? '0 0 10px rgba(59,130,246,0.35)' : 'none',
      transition: 'all 0.25s',
    }}>
      {val}
    </div>
    <span style={{ fontSize: 8, color: 'var(--text-muted)', letterSpacing: '0.02em', fontWeight: 500 }}>{label}</span>
  </div>
);

// ── Clock frequency control ───────────────────────────────────

const FREQ_PRESETS = [
  { label: '0.5', hz: 0.5 },
  { label: '1', hz: 1 },
  { label: '2', hz: 2 },
  { label: '5', hz: 5 },
  { label: '10', hz: 10 },
];

function ClockFrequencyControl({ compId }: { compId: string }) {
  const { clockFrequencies, setClockFrequency, isSimulating } = useCircuitStore();
  const hz = clockFrequencies[compId] ?? 1;

  return (
    <div style={{ marginTop: 14 }}>
      <div style={{
        fontSize: 10, fontWeight: 700, color: '#F59E0B',
        letterSpacing: '0.10em', textTransform: 'uppercase' as const,
        marginBottom: 8,
      }}>
        Clock Frequency
      </div>

      {/* Current value display */}
      <div style={{
        background: 'linear-gradient(135deg, #1A1200, #1F1500)',
        border: '1px solid #78350F',
        borderRadius: 8, padding: '8px 12px',
        marginBottom: 10, textAlign: 'center',
      }}>
        <span style={{
          fontSize: 22, fontWeight: 700,
          color: '#F59E0B', fontFamily: 'JetBrains Mono, monospace',
        }}>
          {hz < 1 ? hz.toFixed(1) : hz}
        </span>
        <span style={{ fontSize: 11, color: '#92400E', marginLeft: 4 }}>Hz</span>
        <div style={{ fontSize: 9, color: 'var(--text-dim)', marginTop: 2 }}>
          T = {(1000 / hz).toFixed(0)} ms period
        </div>
      </div>

      {/* Slider */}
      <input
        type="range"
        min={0.1} max={10} step={0.1}
        value={hz}
        onChange={e => setClockFrequency(compId, parseFloat(e.target.value))}
        style={{
          width: '100%', marginBottom: 8,
          accentColor: '#F59E0B', cursor: 'pointer',
        }}
      />

      {/* Preset chips */}
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' as const }}>
        {FREQ_PRESETS.map(p => (
          <button
            key={p.hz}
            onClick={() => setClockFrequency(compId, p.hz)}
            style={{
              padding: '3px 8px', borderRadius: 5, fontSize: 10, fontWeight: 600,
              background: Math.abs(hz - p.hz) < 0.05 ? 'var(--warning)' : 'var(--panel2)',
              border: `1px solid ${Math.abs(hz - p.hz) < 0.05 ? 'var(--warning)' : 'var(--border)'}`,
              color: Math.abs(hz - p.hz) < 0.05 ? '#000000' : 'var(--text-muted)',
              cursor: 'pointer', transition: 'all 0.15s',
              fontFamily: 'JetBrains Mono, monospace',
            }}
          >
            {p.label}Hz
          </button>
        ))}
      </div>

      {isSimulating && (
        <div style={{
          marginTop: 8, fontSize: 10, color: '#92400E',
          display: 'flex', alignItems: 'center', gap: 5,
        }}>
          <span style={{
            width: 6, height: 6, borderRadius: '50%',
            background: '#F59E0B', display: 'inline-block',
            animation: 'pulse-glow 1s infinite',
          }} />
          Auto-ticking at {hz} Hz
        </div>
      )}
    </div>
  );
}

// ── Binary Counter controls ───────────────────────────────────

function BinCtrControls({ comp }: { comp: import('../types').PlacedComponent }) {
  const { incrementBinCtr, decrementBinCtr, setBinCtrWidth, resetBinCtr } = useCircuitStore();
  const bitWidth = comp.pinValues['_bitWidth'] ?? 2;
  const value    = comp.pinValues['_value'] ?? 0;
  const maxVal   = (1 << bitWidth) - 1;
  const ACCENT   = '#A78BFA';
  const ACCENT_DIM = '#4C1D95';
  const ACCENT_BG  = '#0D0820';

  return (
    <div style={{ marginTop: 14 }}>
      <SectionLabel>Counter Control</SectionLabel>

      {/* Value display */}
      <div style={{
        textAlign: 'center', padding: '10px 0', marginBottom: 10,
        background: 'linear-gradient(135deg, #0D0820, #140B2E)',
        borderRadius: 8, border: `1px solid ${ACCENT_DIM}`,
      }}>
        <div style={{
          fontSize: 28, fontWeight: 800, color: ACCENT,
          fontFamily: 'JetBrains Mono, monospace',
          filter: `drop-shadow(0 0 8px ${ACCENT}60)`,
        }}>
          {value}
        </div>
        <div style={{ fontSize: 11, color: '#7C3AED', marginTop: 2, fontFamily: 'JetBrains Mono, monospace' }}>
          0x{value.toString(16).toUpperCase().padStart(2, '0')}
          &nbsp;·&nbsp;
          {value.toString(2).padStart(bitWidth, '0')}
        </div>
        <div style={{ fontSize: 9, color: ACCENT_DIM, marginTop: 2 }}>
          Range: 0 – {maxVal}
        </div>
      </div>

      {/* ±1 buttons */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        {([['−', () => decrementBinCtr(comp.id), value <= 0],
           ['+', () => incrementBinCtr(comp.id), value >= maxVal]] as [string, () => void, boolean][]).map(([label, fn, disabled]) => (
          <button key={label} onClick={fn} disabled={disabled}
            style={{
              flex: 1, padding: '10px 0',
              background: disabled ? 'var(--panel2)' : ACCENT_BG,
              border: `1px solid ${disabled ? 'var(--border)' : ACCENT_DIM}`,
              borderRadius: 8, color: disabled ? 'var(--text-muted)' : ACCENT,
              fontSize: 20, fontWeight: 700,
              cursor: disabled ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s', fontFamily: 'JetBrains Mono, monospace',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Reset */}
      <button onClick={() => resetBinCtr(comp.id)}
        style={{
          width: '100%', padding: '6px 0', marginBottom: 12,
          background: 'var(--panel2)', border: '1px solid var(--border)',
          borderRadius: 6, color: 'var(--text-muted)', fontSize: 11,
          cursor: 'pointer', transition: 'all 0.15s',
        }}
      >
        Reset to 0
      </button>

      {/* Bit-width selector */}
      <div style={{
        fontSize: 10, fontWeight: 700, color: ACCENT,
        letterSpacing: '0.10em', textTransform: 'uppercase' as const, marginBottom: 8,
      }}>
        Bit Width
      </div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' as const }}>
        {[2,3,4,5,6,7,8].map(bw => (
          <button key={bw} onClick={() => setBinCtrWidth(comp.id, bw)}
            style={{
              padding: '4px 8px', borderRadius: 5, fontSize: 11, fontWeight: 600,
              background: bitWidth === bw ? ACCENT_DIM : 'var(--panel2)',
              border: `1px solid ${bitWidth === bw ? '#7C3AED' : 'var(--border)'}`,
              color: bitWidth === bw ? ACCENT : 'var(--text-muted)',
              cursor: 'pointer', transition: 'all 0.15s',
              fontFamily: 'JetBrains Mono, monospace',
            }}
          >
            {bw}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 9, color: 'var(--text-dim)', marginTop: 6 }}>
        {bitWidth}-bit: q0 (LSB) – q{bitWidth - 1} (MSB) active
      </div>
    </div>
  );
}

// ── Up/Down Counter controls ──────────────────────────────────

function UdCtrControls({ comp }: { comp: import('../types').PlacedComponent }) {
  const { setUdCtrWidth, resetUdCtr } = useCircuitStore();
  const bitWidth = Math.max(2, Math.min(8, comp.pinValues['_bitWidth'] ?? 4));
  const maxVal   = (1 << bitWidth) - 1;
  const value    = Math.max(0, Math.min(maxVal, comp.pinValues['_value'] ?? 0));
  const dir      = comp.pinValues['dir'] ?? 0; // 0 = UP, 1 = DOWN

  const ACCENT     = '#06B6D4';
  const ACCENT_DIM = '#083344';
  const ACCENT_BG  = '#061A24';
  const UP_CLR     = '#10B981';
  const DOWN_CLR   = '#EF4444';

  return (
    <div style={{ marginTop: 14 }}>
      <SectionLabel>Counter Control</SectionLabel>

      {/* Value & State Display */}
      <div style={{
        textAlign: 'center', padding: '10px 0', marginBottom: 10,
        background: `linear-gradient(135deg, ${ACCENT_BG}, #0B192C)`,
        borderRadius: 8, border: `1px solid ${ACCENT_DIM}`,
      }}>
        <div style={{
          fontSize: 28, fontWeight: 800, color: ACCENT,
          fontFamily: 'JetBrains Mono, monospace',
          filter: `drop-shadow(0 0 8px ${ACCENT}60)`,
        }}>
          {value}
        </div>
        <div style={{ fontSize: 11, color: '#38BDF8', marginTop: 2, fontFamily: 'JetBrains Mono, monospace' }}>
          0x{value.toString(16).toUpperCase().padStart(2, '0')}
          &nbsp;·&nbsp;
          {value.toString(2).padStart(bitWidth, '0')}
        </div>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          marginTop: 6, padding: '2px 8px', borderRadius: 4,
          fontSize: 10, fontWeight: 700,
          background: dir === 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
          color: dir === 0 ? UP_CLR : DOWN_CLR,
          border: `1px solid ${dir === 0 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          fontFamily: 'JetBrains Mono, monospace',
        }}>
          {dir === 0 ? '▲ DIR = 0 (COUNT UP)' : '▼ DIR = 1 (COUNT DOWN)'}
        </div>
        <div style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 4 }}>
          Range: 0 – {maxVal}
        </div>
      </div>

      {/* Reset Option */}
      <button
        onClick={() => resetUdCtr(comp.id)}
        style={{
          width: '100%', padding: '7px 0', marginBottom: 12,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          background: 'var(--panel2)', border: '1px solid var(--border)',
          borderRadius: 6, color: 'var(--text)', fontSize: 11, fontWeight: 600,
          cursor: 'pointer', transition: 'all 0.15s',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.borderColor = ACCENT;
          e.currentTarget.style.color = ACCENT;
          e.currentTarget.style.background = 'rgba(6, 182, 212, 0.08)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.borderColor = 'var(--border)';
          e.currentTarget.style.color = 'var(--text)';
          e.currentTarget.style.background = 'var(--panel2)';
        }}
      >
        <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        Reset Counter to 0
      </button>

      {/* Bit-width selector */}
      <div style={{
        fontSize: 10, fontWeight: 700, color: ACCENT,
        letterSpacing: '0.10em', textTransform: 'uppercase' as const, marginBottom: 8,
      }}>
        Bit Width
      </div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' as const }}>
        {[2, 3, 4, 5, 6, 7, 8].map(bw => (
          <button
            key={bw}
            onClick={() => setUdCtrWidth(comp.id, bw)}
            style={{
              padding: '4px 8px', borderRadius: 5, fontSize: 11, fontWeight: 600,
              background: bitWidth === bw ? ACCENT_DIM : 'var(--panel2)',
              border: `1px solid ${bitWidth === bw ? ACCENT : 'var(--border)'}`,
              color: bitWidth === bw ? ACCENT : 'var(--text-muted)',
              cursor: 'pointer', transition: 'all 0.15s',
              fontFamily: 'JetBrains Mono, monospace',
            }}
          >
            {bw}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 9, color: 'var(--text-dim)', marginTop: 6 }}>
        {bitWidth}-bit: Q0 (LSB) – Q{bitWidth - 1} (MSB) active · Range 0–{maxVal}
      </div>
    </div>
  );
}

// ── Wire detail ───────────────────────────────────────────────

function WireDetails() {
  const { selectedIds, wires, components } = useCircuitStore();
  const wire = wires.find(w => w.id === selectedIds[0]);
  if (!wire) return null;

  const fromComp = components.find(c => c.id === wire.fromComponent);
  const toComp = components.find(c => c.id === wire.toComponent);
  const fromDef = fromComp ? COMPONENT_DEFS[fromComp.type] : null;
  const toDef = toComp ? COMPONENT_DEFS[toComp.type] : null;
  const fromPin = fromDef?.pins.find(p => p.id === wire.fromPin);
  const toPin = toDef?.pins.find(p => p.id === wire.toPin);

  return (
    <>
      <SectionLabel>Wire</SectionLabel>
      <div style={{
        textAlign: 'center', padding: '12px 0', marginBottom: 10,
        background: wire.value === 1
          ? 'linear-gradient(135deg, #0D2050, #0F2860)'
          : 'linear-gradient(135deg, #111827, #1A2230)',
        borderRadius: 8, border: `1px solid ${wire.value === 1 ? '#1E40AF' : '#1E293B'}`,
      }}>
        <span style={{
          fontSize: 28, fontWeight: 800,
          color: wire.value === 1 ? '#3B82F6' : '#374151',
          fontFamily: 'JetBrains Mono, monospace',
          filter: wire.value === 1 ? 'drop-shadow(0 0 10px #3B82F6)' : 'none',
        }}>
          {wire.value}
        </span>
        <div style={{ fontSize: 10, color: wire.value === 1 ? '#1D4ED8' : '#374151', marginTop: 2, fontWeight: 600 }}>
          {wire.value === 1 ? 'HIGH' : 'LOW'}
        </div>
      </div>
      <PropRow label="From" value={`${fromDef?.label ?? '?'} · ${fromPin?.label ?? wire.fromPin}`} />
      <PropRow label="To" value={`${toDef?.label ?? '?'} · ${toPin?.label ?? wire.toPin}`} />
      <div style={{ marginTop: 10, fontSize: 10, color: 'var(--text-dim)', lineHeight: 1.6 }}>
        Double-click wire to delete
      </div>
    </>
  );
}

// ── Signal label control ──────────────────────────────────────

function SignalLabelControl({ compId, isInput }: { compId: string; isInput: boolean }) {
  const { components, setComponentLabel } = useCircuitStore();
  const comp = components.find(c => c.id === compId);
  const [draft, setDraft] = React.useState(comp?.customLabel ?? '');

  // Keep draft in sync if external change
  React.useEffect(() => {
    setDraft(comp?.customLabel ?? '');
  }, [comp?.customLabel]);

  const accent = isInput ? '#3B82F6' : '#10B981';
  const accentDim = isInput ? '#1E3A5F' : '#065F46';
  const accentBg = isInput ? '#0F1E3A' : '#0A1E1A';

  return (
    <div style={{ marginTop: 14 }}>
      <div style={{
        fontSize: 10, fontWeight: 700, color: accent,
        letterSpacing: '0.10em', textTransform: 'uppercase' as const,
        marginBottom: 6,
      }}>
        Signal Name
      </div>
      <div style={{ position: 'relative' }}>
        <input
          value={draft}
          maxLength={16}
          placeholder={isInput ? 'e.g. A, CLK_IN…' : 'e.g. OUT, Y…'}
          onChange={e => setDraft(e.target.value)}
          onBlur={() => setComponentLabel(compId, draft)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              setComponentLabel(compId, draft);
              (e.target as HTMLInputElement).blur();
            }
            if (e.key === 'Escape') {
              setDraft(comp?.customLabel ?? '');
              (e.target as HTMLInputElement).blur();
            }
          }}
          style={{
            width: '100%',
            background: accentBg,
            border: `1px solid ${accentDim}`,
            borderRadius: 6,
            padding: '6px 30px 6px 8px',
            fontSize: 11,
            fontFamily: 'JetBrains Mono, monospace',
            color: accent,
            outline: 'none',
            transition: 'border-color 0.2s, box-shadow 0.2s',
          }}
          onFocus={e => {
            e.currentTarget.style.borderColor = accent;
            e.currentTarget.style.boxShadow = `0 0 0 3px ${accent}18`;
          }}
          onBlurCapture={e => {
            e.currentTarget.style.borderColor = accentDim;
            e.currentTarget.style.boxShadow = 'none';
          }}
        />
        {/* Clear button */}
        {draft && (
          <button
            onClick={() => { setDraft(''); setComponentLabel(compId, ''); }}
            style={{
              position: 'absolute', right: 6, top: '50%',
              transform: 'translateY(-50%)',
              background: 'none', border: 'none',
              color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer', lineHeight: 1,
              padding: '0 2px',
            }}
            onMouseEnter={e => (e.currentTarget.style.color = '#EF4444')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            ×
          </button>
        )}
      </div>
      <div style={{ fontSize: 9, color: 'var(--text-dim)', marginTop: 4 }}>
        Enter or click away to apply · shown on canvas
      </div>
    </div>
  );
}

// ── Component detail ──────────────────────────────────────────

function ComponentDetails() {
  const { selectedIds, components, isSimulating, toggleSwitch, pulseButton } = useCircuitStore();
  const comp = components.find(c => c.id === selectedIds[0]);
  if (!comp) return null;

  const def = COMPONENT_DEFS[comp.type];
  const inputPins = def.pins.filter(p => p.role === 'input');
  const outputPins = def.pins.filter(p => p.role === 'output');
  const selectPins = def.pins.filter(p => p.role === 'select');

  const isIOInput  = ['INPUT_0','INPUT_1','TOGGLE','CLOCK','PULSE'].includes(comp.type);
  const isIOOutput = ['LED'].includes(comp.type);
  const isFF = ['SRLATCH','DFF','JKFF','TFF'].includes(comp.type);

  return (
    <>
      <SectionLabel>{def.label}</SectionLabel>

      <PropRow label="Type" value={comp.type} mono />
      <PropRow label="Position" value={`(${comp.x}, ${comp.y})`} mono />

      {/* Signal naming for inputs and outputs */}
      {(isIOInput || isIOOutput) && (
        <SignalLabelControl compId={comp.id} isInput={isIOInput} />
      )}

      {/* CLOCK frequency */}
      {comp.type === 'CLOCK' && <ClockFrequencyControl compId={comp.id} />}

      {/* Binary Counter */}
      {comp.type === 'BINCTR' && <BinCtrControls comp={comp} />}

      {/* Up/Down Counter */}
      {comp.type === 'UDCOUNTER' && <UdCtrControls comp={comp} />}

      {/* TOGGLE button */}
      {comp.type === 'TOGGLE' && (
        <div style={{ marginTop: 14 }}>
          <SectionLabel>Switch Control</SectionLabel>
          <button
            onClick={() => toggleSwitch(comp.id)}
            style={{
              width: '100%', padding: '10px 12px',
              background: comp.pinValues['out'] === 1
                ? 'linear-gradient(135deg, #1D4ED8, #2563EB)'
                : 'var(--panel2)',
              border: `1px solid ${comp.pinValues['out'] === 1 ? 'var(--accent)' : 'var(--border)'}`,
              borderRadius: 8, color: 'var(--text)', fontSize: 12, fontWeight: 600,
              cursor: 'pointer', transition: 'all 0.2s',
              boxShadow: comp.pinValues['out'] === 1 ? '0 0 12px rgba(59,130,246,0.3)' : 'none',
            }}
          >
            <div style={{ fontSize: 18, marginBottom: 2 }}>
              {comp.pinValues['out'] === 1 ? '⬆' : '⬇'}
            </div>
            {comp.pinValues['out'] === 1 ? 'HIGH (1)' : 'LOW (0)'}
            <div style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>Click to toggle</div>
          </button>
        </div>
      )}

      {/* PULSE button */}
      {comp.type === 'PULSE' && (
        <div style={{ marginTop: 14 }}>
          <SectionLabel>Pulse Control</SectionLabel>
          <button
            onClick={() => pulseButton(comp.id)}
            disabled={!isSimulating}
            style={{
              width: '100%', padding: '10px 12px',
              background: comp.pinValues['out'] === 1
                ? 'linear-gradient(135deg, #C2410C, #F97316)'
                : 'var(--panel2)',
              border: `1px solid ${comp.pinValues['out'] === 1 ? '#F97316' : 'var(--border)'}`,
              borderRadius: 8, color: 'var(--text)', fontSize: 12, fontWeight: 600,
              cursor: isSimulating ? 'pointer' : 'not-allowed',
              opacity: isSimulating ? 1 : 0.5,
              transition: 'all 0.2s',
              boxShadow: comp.pinValues['out'] === 1 ? '0 0 12px rgba(249,115,22,0.4)' : 'none',
            }}
          >
            <div style={{ fontSize: 16, marginBottom: 2 }}>▶</div>
            {comp.pinValues['out'] === 1 ? 'PULSING...' : 'Fire Pulse'}
            <div style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>
              {isSimulating ? 'Dbl-click on canvas or click here' : 'Start simulation first'}
            </div>
          </button>
        </div>
      )}

      {/* Flip-Flop state display */}
      {isFF && isSimulating && (
        <div style={{ marginTop: 14 }}>
          <SectionLabel>Flip-Flop State</SectionLabel>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{
              flex: 1, padding: '8px 0', textAlign: 'center' as const,
              background: comp.pinValues['q'] === 1 ? 'rgba(59,130,246,0.15)' : 'var(--panel2)',
              border: `1px solid ${comp.pinValues['q'] === 1 ? 'var(--accent)' : 'var(--border)'}`,
              borderRadius: 8,
            }}>
              <div style={{ fontSize: 9, color: 'var(--text-muted)', marginBottom: 2 }}>Q</div>
              <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace',
                color: comp.pinValues['q'] === 1 ? 'var(--accent)' : 'var(--text-dim)' }}>
                {comp.pinValues['q'] ?? 0}
              </div>
            </div>
            <div style={{
              flex: 1, padding: '8px 0', textAlign: 'center' as const,
              background: comp.pinValues['nq'] === 1 ? 'rgba(59,130,246,0.15)' : 'var(--panel2)',
              border: `1px solid ${comp.pinValues['nq'] === 1 ? 'var(--accent)' : 'var(--border)'}`,
              borderRadius: 8,
            }}>
              <div style={{ fontSize: 9, color: 'var(--text-muted)', marginBottom: 2 }}>Q'</div>
              <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace',
                color: comp.pinValues['nq'] === 1 ? 'var(--accent)' : 'var(--text-dim)' }}>
                {comp.pinValues['nq'] ?? 1}
              </div>
            </div>
          </div>
          {comp.type !== 'SRLATCH' && (
            <div style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 6, textAlign: 'center' as const }}>
              Triggered on rising edge of CLK
            </div>
          )}
        </div>
      )}

      {/* Pin values when simulating */}
      {isSimulating && (inputPins.length + outputPins.length + selectPins.length) > 0 && (
        <div style={{ marginTop: 14 }}>
          <SectionLabel>Pin Values</SectionLabel>

          {inputPins.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: 'var(--text-dim)', marginBottom: 6, fontWeight: 600 }}>Inputs</div>
              <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: 6 }}>
                {inputPins.map(p => <BitBadge key={p.id} val={comp.pinValues[p.id] ?? 0} label={p.label} />)}
              </div>
            </div>
          )}

          {selectPins.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: 'var(--text-dim)', marginBottom: 6, fontWeight: 600 }}>Select</div>
              <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: 6 }}>
                {selectPins.map(p => <BitBadge key={p.id} val={comp.pinValues[p.id] ?? 0} label={p.label} />)}
              </div>
            </div>
          )}

          {outputPins.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: 'var(--text-dim)', marginBottom: 6, fontWeight: 600 }}>Outputs</div>
              <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: 6 }}>
                {outputPins.map(p => <BitBadge key={p.id} val={comp.pinValues[p.id] ?? 0} label={p.label} />)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MUX selected input info */}
      {isSimulating && ['MUX2','MUX4','MUX8','MUX16','MUX8_3BIT'].includes(comp.type) && (() => {
        const selectBits = def.pins.filter(p => p.role === 'select').length;
        let sel = 0;
        for (let i = 0; i < selectBits; i++) sel |= ((comp.pinValues[`s${i}`] ?? 0) << i);
        const outStr = comp.type === 'MUX8_3BIT'
          ? `[${comp.pinValues['y2'] ?? 0}, ${comp.pinValues['y1'] ?? 0}, ${comp.pinValues['y0'] ?? 0}]`
          : `${comp.pinValues['out'] ?? 0}`;
        return (
          <div style={{
            marginTop: 10, padding: '10px 12px',
            background: 'var(--panel2)',
            borderRadius: 8, border: '1px solid var(--border)',
          }}>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4, fontWeight: 600 }}>Active path</div>
            <div style={{
              fontSize: 13, fontWeight: 700, color: '#3B82F6',
              fontFamily: 'JetBrains Mono, monospace',
            }}>
              I{sel} → Y = {outStr}
            </div>
          </div>
        );
      })()}

      {/* Truth table */}
      <TruthTable type={comp.type} />
    </>
  );
}

// ── Main export ───────────────────────────────────────────────

export const PropertiesPanel: React.FC = () => {
  const { selectedIds, wires, components, resetUdCtr } = useCircuitStore();
  const isWireSelected = selectedIds.length === 1 && selectedIds[0].startsWith('w_');

  return (
    <aside style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div style={{ padding: '16px 16px 12px', flexShrink: 0 }}>
        <div style={{
          fontSize: 11, fontWeight: 700, color: '#8B5CF6',
          letterSpacing: '0.06em', textTransform: 'uppercase' as const,
        }}>
          Properties
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 16px 16px' }}>
        {selectedIds.length === 0 && (
          <div style={{ color: 'var(--text-dim)', fontSize: 12, textAlign: 'center', marginTop: 48, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {/* Empty state icon */}
            <svg width={48} height={48} viewBox="0 0 48 48" fill="none" style={{ marginBottom: 16 }}>
              {/* Box */}
              <rect x={12} y={16} width={10} height={10} rx={2} stroke="#8B5CF6" strokeWidth={2} />
              {/* Wire */}
              <line x1={22} y1={21} x2={26} y2={21} stroke="#475569" strokeWidth={1.5} strokeDasharray="2 2" />
              {/* Circle */}
              <circle cx={31} cy={21} r={4} stroke="#10B981" strokeWidth={2} />
              {/* Bottom dashed box */}
              <rect x={16} y={34} width={16} height={6} rx={2} stroke="#334155" strokeWidth={1.5} strokeDasharray="2 2" />
            </svg>
            <div style={{ color: 'var(--text)', lineHeight: 1.5 }}>
              Select a component<br />or wire to inspect
            </div>
          </div>
        )}
        {selectedIds.length === 1 && isWireSelected && <WireDetails />}
        {selectedIds.length === 1 && !isWireSelected && <ComponentDetails />}
        {selectedIds.length > 1 && (
          <>
            <SectionLabel>Multi-select</SectionLabel>
            <div style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 6, fontWeight: 500 }}>
              {selectedIds.length} items
            </div>
            {selectedIds.length > 1 && selectedIds.every(id => components.find(c => c.id === id)?.type === 'UDCOUNTER') && (
              <button
                onClick={() => {
                  for (const id of selectedIds) {
                    resetUdCtr(id);
                  }
                }}
                style={{
                  width: '100%', padding: '7px 0', marginBottom: 10,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  background: 'var(--panel2)', border: '1px solid var(--border)',
                  borderRadius: 6, color: 'var(--text)', fontSize: 11, fontWeight: 600,
                  cursor: 'pointer', transition: 'all 0.15s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = '#06B6D4';
                  e.currentTarget.style.color = '#06B6D4';
                  e.currentTarget.style.background = 'rgba(6, 182, 212, 0.08)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.color = 'var(--text)';
                  e.currentTarget.style.background = 'var(--panel2)';
                }}
              >
                <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                Reset All Counters to 0
              </button>
            )}
            <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.6 }}>
              Press <span className="kbd-badge">Del</span> to remove all selected
            </div>
          </>
        )}
      </div>

    </aside>
  );
};
