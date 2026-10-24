import React from 'react';
import type { ComponentType } from '../types';
import { COMPONENT_DEFS } from '../engine/componentDefinitions';

interface GateSymbolProps {
  type: ComponentType;
  width: number;
  height: number;
  selected: boolean;
  isSimulating: boolean;
  pinValues: Record<string, number>;
  hovered: boolean;
  forceDark?: boolean;
}

// ── Color tokens ─────────────────────────────────────────────
const STROKE_NORM  = '#1E3A5F';
const STROKE_HOV   = '#2A5080';
const STROKE_SEL   = '#3B82F6';
const BUBBLE_FILL  = '#070E1C';
const PIN_OUT_CLR  = '#3B82F6';
const PIN_SEL_CLR  = '#F59E0B';
const PIN_IN_CLR   = '#334155';

// ── Gate shape components ────────────────────────────────────

function GateAnd({ w, h, bubble, gradId }: { w: number; h: number; bubble?: boolean; gradId: string }) {
  const bx = 14, by = 5;
  const bodyRight = bubble ? w - 10 : w - 8;
  const bodyPath = `M ${bx},${by} H ${bx + (bodyRight - bx) * 0.55} Q ${bodyRight},${by} ${bodyRight},${h/2} Q ${bodyRight},${h - by} ${bx + (bodyRight - bx) * 0.55},${h - by} H ${bx} Z`;

  return (
    <g>
      <path d={bodyPath} fill={`url(#${gradId})`} stroke="var(--gs-stroke)" strokeWidth="var(--gs-sw)" strokeLinejoin="round" />
      <line x1={0} y1={h * 0.30} x2={bx} y2={h * 0.30} stroke="var(--gs-stroke)" strokeWidth="1.5" />
      <line x1={0} y1={h * 0.70} x2={bx} y2={h * 0.70} stroke="var(--gs-stroke)" strokeWidth="1.5" />
      {bubble ? (
        <>
          <circle cx={bodyRight + 5} cy={h / 2} r={4} fill="var(--gs-bubble)" stroke="var(--gs-stroke)" strokeWidth="var(--gs-sw)" />
          <line x1={bodyRight + 9} y1={h / 2} x2={w} y2={h / 2} stroke="var(--gs-stroke)" strokeWidth="1.5" />
        </>
      ) : (
        <line x1={bodyRight} y1={h / 2} x2={w} y2={h / 2} stroke="var(--gs-stroke)" strokeWidth="1.5" />
      )}
    </g>
  );
}

function GateOr({ w, h, bubble, extra, gradId }: { w: number; h: number; bubble?: boolean; extra?: boolean; gradId: string }) {
  const lx = extra ? 14 : 8;
  const tipX = bubble ? w - 10 : w - 8;
  const bodyPath = `M ${lx},5 Q ${lx + (tipX - lx) * 0.5},5 ${tipX},${h/2} Q ${lx + (tipX - lx) * 0.5},${h - 5} ${lx},${h - 5} Q ${lx + 14},${h / 2} ${lx},5 Z`;

  return (
    <g>
      {extra && (
        <path d={`M ${lx - 4},5 Q ${lx + 10},${h / 2} ${lx - 4},${h - 5}`}
          fill="none" stroke="var(--gs-stroke)" strokeWidth="1.5" />
      )}
      <path d={bodyPath} fill={`url(#${gradId})`} stroke="var(--gs-stroke)" strokeWidth="var(--gs-sw)" strokeLinejoin="round" />
      <line x1={0} y1={h * 0.30} x2={lx + 4} y2={h * 0.30} stroke="var(--gs-stroke)" strokeWidth="1.5" />
      <line x1={0} y1={h * 0.70} x2={lx + 4} y2={h * 0.70} stroke="var(--gs-stroke)" strokeWidth="1.5" />
      {bubble ? (
        <>
          <circle cx={tipX + 5} cy={h / 2} r={4} fill="var(--gs-bubble)" stroke="var(--gs-stroke)" strokeWidth="var(--gs-sw)" />
          <line x1={tipX + 9} y1={h / 2} x2={w} y2={h / 2} stroke="var(--gs-stroke)" strokeWidth="1.5" />
        </>
      ) : (
        <line x1={tipX} y1={h / 2} x2={w} y2={h / 2} stroke="var(--gs-stroke)" strokeWidth="1.5" />
      )}
    </g>
  );
}

function GateNot({ w, h, gradId }: { w: number; h: number; gradId: string }) {
  const tipX = w - 14;
  return (
    <g>
      <path d={`M 8,5 L ${tipX},${h / 2} L 8,${h - 5} Z`} fill={`url(#${gradId})`} stroke="var(--gs-stroke)" strokeWidth="var(--gs-sw)" strokeLinejoin="round" />
      <circle cx={tipX + 5} cy={h / 2} r={4} fill="var(--gs-bubble)" stroke="var(--gs-stroke)" strokeWidth="var(--gs-sw)" />
      <line x1={0} y1={h / 2} x2={8} y2={h / 2} stroke="var(--gs-stroke)" strokeWidth="1.5" />
      <line x1={tipX + 9} y1={h / 2} x2={w} y2={h / 2} stroke="var(--gs-stroke)" strokeWidth="1.5" />
    </g>
  );
}

// ── LED ──────────────────────────────────────────────────────

function LEDShape({ w, h, on }: { w: number; h: number; on: boolean }) {
  const cx = w / 2 + 6, cy = h / 2, r = 13;
  return (
    <g>
      {/* Background glow layers */}
      {on && (
        <>
          <circle cx={cx} cy={cy} r={r + 14} fill="#064E3B10" />
          <circle cx={cx} cy={cy} r={r + 7} fill="#064E3B20" />
        </>
      )}
      {/* Body */}
      <circle cx={cx} cy={cy} r={r + 3} fill={on ? 'var(--gs-led-on-bg)' : 'var(--gs-led-off-bg)'} />
      {/* LED dome */}
      <circle cx={cx} cy={cy} r={r}
        fill={on ? 'var(--gs-led-on)' : 'var(--gs-led-off)'}
        style={{ filter: on ? 'drop-shadow(0 0 12px #10B981) drop-shadow(0 0 24px #10B98180)' : 'none',
                 transition: 'fill 0.2s, filter 0.3s' }}
      />
      {/* Specular highlights */}
      {on && (
        <>
          <circle cx={cx - 4} cy={cy - 4} r={5} fill="#34D39950" />
          <circle cx={cx - 2} cy={cy - 6} r={2} fill="#6EE7B750" />
        </>
      )}
      {/* Label */}
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={8} fontWeight={700}
        fill={on ? 'var(--gs-led-off-bg)' : 'var(--gs-text)'} fontFamily="Inter,sans-serif"
        style={{ transition: 'fill 0.2s' }}>
        {on ? 'ON' : 'OFF'}
      </text>
      {/* Wire stub */}
      <line x1={0} y1={cy} x2={cx - r - 3} y2={cy}
        stroke={on ? 'var(--gs-led-on)' : 'var(--gs-stroke)'} strokeWidth={1.5} />
      {/* Base */}
      <rect x={2} y={2} width={w - 4} height={h - 4} rx={6}
        fill="none" stroke={on ? 'var(--gs-led-on)' : 'var(--gs-stroke)'} strokeWidth={1} />
    </g>
  );
}

// ── Input ────────────────────────────────────────────────────

function InputShape({ type, w, h, val }: { type: string; w: number; h: number; val: number }) {
  const isHigh = val === 1;
  const accentColor = type === 'CLOCK' ? 'var(--gs-pin-sel)'
    : type === 'TOGGLE' ? '#8B5CF6'
    : type === 'PULSE' ? '#F97316'
    : isHigh ? 'var(--gs-pin-out)' : 'var(--gs-pin-in)';
  const bg = isHigh ? accentColor : 'var(--gs-led-off-bg)';
  const label = type === 'CLOCK' ? 'CLK' : type === 'PULSE' ? 'PLS' : type === 'INPUT_0' ? 'GND' : 'VCC';
  const icon = type === 'CLOCK' ? '≈' : type === 'PULSE' ? '▶' : isHigh ? '1' : '0';

  return (
    <g>
      <rect x={2} y={2} width={w - 4} height={h - 4} rx={8}
        fill={bg} fillOpacity={isHigh ? 0.15 : 1} stroke={accentColor} strokeOpacity={0.6} strokeWidth={1} />
      {type === 'TOGGLE' ? (
        <>
          <text x={w / 2 - 9} y={h / 2 + 5} textAnchor="middle"
            fontSize={13} fontWeight={700} fill={accentColor}
            fontFamily="JetBrains Mono,monospace">⏻</text>
          <text x={w / 2 + 10} y={h / 2 + 6} textAnchor="middle"
            fontSize={16} fontWeight={700} fill={accentColor}
            fontFamily="JetBrains Mono,monospace">{isHigh ? '1' : '0'}</text>
        </>
      ) : (
        <>
          <text x={(w - 2) / 2} y={h / 2 - 3} textAnchor="middle"
            fontSize={13} fontWeight={700} fill={accentColor}
            fontFamily="JetBrains Mono,monospace">
            {icon}
          </text>
          <text x={(w - 2) / 2} y={h / 2 + 9} textAnchor="middle"
            fontSize={8} fill={accentColor} opacity={0.8} fontFamily="Inter,sans-serif">
            {label}
          </text>
        </>
      )}
      {/* Output stub */}
      <line x1={w - 4} y1={h / 2} x2={w} y2={h / 2}
        stroke={accentColor} strokeWidth={1.5} />
    </g>
  );
}

// ── Probe ────────────────────────────────────────────────────

function ProbeShape({ w, h, val }: { w: number; h: number; val: number }) {
  const isHigh = val === 1;
  return (
    <g>
      <rect x={2} y={2} width={w - 4} height={h - 4} rx={6}
        fill="var(--gs-bubble)" stroke={isHigh ? 'var(--gs-pin-out)' : 'var(--gs-stroke)'} strokeWidth={1} />
      <text x={w / 2} y={h / 2 - 3} textAnchor="middle" fontSize={8}
        fill="var(--gs-text-dim)" fontFamily="Inter,sans-serif">PROBE</text>
      <text x={w / 2} y={h / 2 + 9} textAnchor="middle" fontSize={14} fontWeight={700}
        fill={isHigh ? 'var(--gs-pin-out)' : 'var(--gs-text-dim)'} fontFamily="JetBrains Mono,monospace"
        style={{ filter: isHigh ? 'drop-shadow(0 0 4px var(--gs-pin-out))' : 'none' }}>
        {isHigh ? '1' : '0'}
      </text>
      <line x1={0} y1={h / 2} x2={2} y2={h / 2}
        stroke={isHigh ? 'var(--gs-pin-out)' : 'var(--gs-stroke)'} strokeWidth={1.5} />
    </g>
  );
}

// ── Flip-Flop ─────────────────────────────────────────────────

function FlipFlopShape({ type, w, h, q, gradId }: { type: string; w: number; h: number; q: number; gradId: string }) {
  const mainLabel = type === 'SRLATCH' ? 'SR' : type === 'DFF' ? 'D' : type === 'JKFF' ? 'JK' : 'T';
  const subLabel  = type === 'SRLATCH' ? 'Latch' : 'F-F';
  const isClocked = type !== 'SRLATCH';
  // CLK pin is at y=60 for DFF/TFF and y=45 for JKFF
  const clkY = type === 'JKFF' ? 45 : 60;

  return (
    <g>
      <rect x={2} y={2} width={w - 4} height={h - 4} rx={7}
        fill={`url(#${gradId})`} />
      {/* Type label */}
      <text x={w / 2} y={h / 2 - 3}
        textAnchor="middle" fontSize={15} fontWeight={700}
        fill="var(--gs-text)" fontFamily="Inter,sans-serif">
        {mainLabel}
      </text>
      <text x={w / 2} y={h / 2 + 12}
        textAnchor="middle" fontSize={8} fill="var(--gs-text-dim)"
        fontFamily="Inter,sans-serif">
        {subLabel}
      </text>
      {/* Rising-edge triangle marker on CLK pin */}
      {isClocked && (
        <path d={`M 4,${clkY - 6} L 13,${clkY} L 4,${clkY + 6}`}
          fill="none" stroke="var(--gs-text-dim)" strokeWidth={1.2} />
      )}
      {/* Q state dot (top-right corner) */}
      <circle cx={w - 14} cy={14} r={6}
        fill={q === 1 ? 'rgba(59,130,246,0.18)' : 'rgba(255,255,255,0.04)'}
        stroke={q === 1 ? 'var(--gs-pin-out)' : 'var(--gs-text-dim)'} strokeWidth={1}
      />
      <text x={w - 14} y={18} textAnchor="middle" fontSize={8} fontWeight={700}
        fill={q === 1 ? 'var(--gs-pin-out)' : 'var(--gs-text-dim)'}
        fontFamily="JetBrains Mono,monospace" pointerEvents="none">
        {q}
      </text>
    </g>
  );
}

// ── 7-Segment Display ─────────────────────────────────────────

// [a, b, c, d, e, f, g] — true = segment ON
const SEG_MAP: boolean[][] = [
  [1,1,1,1,1,1,0], // 0
  [0,1,1,0,0,0,0], // 1
  [1,1,0,1,1,0,1], // 2
  [1,1,1,1,0,0,1], // 3
  [0,1,1,0,0,1,1], // 4
  [1,0,1,1,0,1,1], // 5
  [1,0,1,1,1,1,1], // 6
  [1,1,1,0,0,0,0], // 7
  [1,1,1,1,1,1,1], // 8
  [1,1,1,1,0,1,1], // 9
  [1,1,1,0,1,1,1], // A
  [0,0,1,1,1,1,1], // b
  [1,0,0,1,1,1,0], // C
  [0,1,1,1,1,0,1], // d
  [1,0,0,1,1,1,1], // E
  [1,0,0,0,1,1,1], // F
].map(row => row.map(Boolean));

const HEX_CHARS = ['0','1','2','3','4','5','6','7','8','9','A','b','C','d','E','F'];

function SevenSegShape({ w: _w, h: _h, pinValues }: {
  w: number; h: number;
  pinValues: Record<string, number>;
}) {
  const isLight = document.documentElement?.dataset?.theme === 'light';

  // Direct segment control from pins a, b, c, d, e, f, g
  const segs = [
    (pinValues['a'] ?? 0) === 1,
    (pinValues['b'] ?? 0) === 1,
    (pinValues['c'] ?? 0) === 1,
    (pinValues['d'] ?? 0) === 1,
    (pinValues['e'] ?? 0) === 1,
    (pinValues['f'] ?? 0) === 1,
    (pinValues['g'] ?? 0) === 1,
  ];

  // Geometry — centered vertically (sy=33) and horizontally (sx=22)
  const T = 5;    // segment thickness
  const SV = 24;  // vertical segment length
  const SL = 28;  // horizontal segment length
  const sx = 22;  // segment area left x
  const sy = 33;  // segment area top y (centered vertically)

  const ON_CLR    = '#10B981';
  const OFF_CLR   = isLight ? '#E2E8F0' : '#041C12';
  const ON_GLOW   = `drop-shadow(0 0 6px ${ON_CLR}bb) drop-shadow(0 0 12px ${ON_CLR}44)`;
  const panelBg   = isLight ? '#F1F5F9' : 'var(--gs-seg-panel)';
  const strokeClr = isLight ? '#E2E8F0' : '#10B98130';
  const stubClr   = isLight ? '#94A3B8' : '#334155';

  // [x, y, w, h] for each segment: a b c d e f g
  const rects: [number,number,number,number][] = [
    [sx+2,        sy,               SL, T],   // a top
    [sx+2+SL,     sy+T+1,           T,  SV],  // b top-right
    [sx+2+SL,     sy+T+SV+T+1,      T,  SV],  // c bottom-right
    [sx+2,        sy+T+SV+T+SV,     SL, T],   // d bottom
    [sx,          sy+T+SV+T+1,      T,  SV],  // e bottom-left
    [sx,          sy+T+1,           T,  SV],  // f top-left
    [sx+2,        sy+T+SV,          SL, T],   // g middle
  ];

  const pinYs = [15, 30, 45, 60, 75, 90, 105];

  return (
    <g>
      {/* Panel background */}
      <rect x={12} y={5} width={58} height={115} rx={6} style={{ fill: panelBg }} />
      <rect x={12} y={5} width={58} height={115} rx={6}
        fill="none" stroke={strokeClr} strokeWidth={1} />

      {/* Segments */}
      {rects.map(([x, y, rw, rh], i) => (
        <rect key={i} x={x} y={y} width={rw} height={rh} rx={1.5}
          fill={segs[i] ? ON_CLR : OFF_CLR}
          style={{
            filter: segs[i] ? ON_GLOW : 'none',
            transition: 'fill 0.1s, filter 0.15s',
          }}
        />
      ))}

      {/* Decimal point */}
      <circle cx={sx+2+SL+T+3} cy={sy+T+SV+T+SV+T-3} r={2.5}
        fill={OFF_CLR} />

      {/* Label at top-right */}
      <text x={64} y={14} textAnchor="end" fontSize={6} fontWeight={600}
        fill="var(--gs-text-dim)" fontFamily="Inter, sans-serif" letterSpacing="0.5">
        7-SEG
      </text>

      {/* Pin stubs on left */}
      {pinYs.map((py, idx) => (
        <line key={idx} x1={0} y1={py} x2={12} y2={py} stroke={stubClr} strokeWidth={1.5} />
      ))}
    </g>
  );
}

// ── 8-Bit Binary Display ──────────────────────────────────────

function Bin2DecShape({ w, h, pinValues }: { w: number; h: number; pinValues: Record<string, number> }) {
  const isLight = document.documentElement?.dataset?.theme === 'light';
  let val = 0;
  for (let i = 0; i < 8; i++) {
    if (pinValues[`d${i}`] === 1) val |= (1 << i);
  }
  const binStr = val.toString(2).padStart(8, '0');
  const decStr = val.toString(10);
  const hexStr = '0x' + val.toString(16).toUpperCase().padStart(2, '0');
  const octStr = '0o' + val.toString(8).padStart(3, '0');

  return (
    <g>
      {/* Main card background */}
      <rect x={12} y={5} width={w - 16} height={h - 10} rx={6}
        fill={isLight ? '#F8FAFC' : '#06101E'}
        stroke={isLight ? '#CBD5E1' : '#3B82F640'} strokeWidth={1} />
      <text x={(w + 8) / 2} y={20} textAnchor="middle" fontSize={7.5} fontWeight={700}
        fill="#3B82F6" letterSpacing="0.08em" fontFamily="JetBrains Mono, monospace">
        8-BIT ALL DISPLAY
      </text>

      {/* Primary Display Box (Displays binary number in a single line) */}
      <rect x={18} y={26} width={w - 28} height={42} rx={5}
        fill={isLight ? '#0F172A' : '#020617'}
        stroke="#3B82F660" strokeWidth={1.5}
        style={{ filter: 'drop-shadow(0 0 6px rgba(59,130,246,0.25))' }} />
      <text x={(w + 8) / 2} y={53} textAnchor="middle" fontSize={17} fontWeight={800}
        fill="#60A5FA" letterSpacing="0.08em" fontFamily="JetBrains Mono, monospace"
        style={{ filter: 'drop-shadow(0 0 8px rgba(96,165,250,0.6))' }}>
        {binStr}
      </text>

      {/* Values OUTSIDE primary display box below it */}
      <g transform="translate(0, 76)">
        <text x={(w + 8) / 2} y={15} textAnchor="middle" fontSize={9.5} fontWeight={700}
          fill="#38BDF8" fontFamily="JetBrains Mono, monospace">
          DEC : {decStr}
        </text>
        <text x={(w + 8) / 2} y={34} textAnchor="middle" fontSize={9.5} fontWeight={700}
          fill="#F472B6" fontFamily="JetBrains Mono, monospace">
          HEX : {hexStr}
        </text>
        <text x={(w + 8) / 2} y={53} textAnchor="middle" fontSize={9.5} fontWeight={700}
          fill="#C084FC" fontFamily="JetBrains Mono, monospace">
          OCT : {octStr}
        </text>
      </g>
    </g>
  );
}

// ── 4-Bit Binary to Octal Display ─────────────────────────────

function Bin2OctShape({ w, h, pinValues }: { w: number; h: number; pinValues: Record<string, number> }) {
  const isLight = document.documentElement?.dataset?.theme === 'light';
  let val = 0;
  for (let i = 0; i < 4; i++) {
    if (pinValues[`d${i}`] === 1) val |= (1 << i);
  }
  const str = val.toString(8).padStart(2, '0');

  return (
    <g>
      <rect x={12} y={5} width={w - 16} height={h - 10} rx={6}
        fill={isLight ? '#F8FAFC' : '#0B132B'}
        stroke={isLight ? '#CBD5E1' : '#8B5CF640'} strokeWidth={1} />
      <text x={(w + 8) / 2} y={20} textAnchor="middle" fontSize={7.5} fontWeight={700}
        fill="#8B5CF6" letterSpacing="0.06em" fontFamily="JetBrains Mono, monospace">
        OCTAL
      </text>
      {/* Readout */}
      <rect x={16} y={26} width={w - 24} height={38} rx={5}
        fill={isLight ? '#0F172A' : '#030712'}
        stroke="#8B5CF650" strokeWidth={1} />
      <text x={(w + 8) / 2} y={52} textAnchor="middle" fontSize={22} fontWeight={800}
        fill="#C084FC" fontFamily="JetBrains Mono, monospace"
        style={{ filter: 'drop-shadow(0 0 8px rgba(192,132,252,0.5))' }}>
        {str}
      </text>
      <text x={(w + 8) / 2} y={76} textAnchor="middle" fontSize={7}
        fill="var(--gs-text-muted)" fontFamily="JetBrains Mono, monospace">
        BIN: {val.toString(2).padStart(4, '0')}
      </text>
    </g>
  );
}

// ── 4-Bit Binary to Hex Display ───────────────────────────────

function Bin2HexShape({ w, h, pinValues }: { w: number; h: number; pinValues: Record<string, number> }) {
  const isLight = document.documentElement?.dataset?.theme === 'light';
  let val = 0;
  for (let i = 0; i < 4; i++) {
    if (pinValues[`d${i}`] === 1) val |= (1 << i);
  }
  const str = val.toString(16).toUpperCase();

  return (
    <g>
      <rect x={12} y={5} width={w - 16} height={h - 10} rx={6}
        fill={isLight ? '#F8FAFC' : '#140D26'}
        stroke={isLight ? '#CBD5E1' : '#EC489940'} strokeWidth={1} />
      <text x={(w + 8) / 2} y={20} textAnchor="middle" fontSize={7.5} fontWeight={700}
        fill="#EC4899" letterSpacing="0.06em" fontFamily="JetBrains Mono, monospace">
        HEX
      </text>
      {/* Readout */}
      <rect x={16} y={26} width={w - 24} height={38} rx={5}
        fill={isLight ? '#0F172A' : '#030712'}
        stroke="#EC489950" strokeWidth={1} />
      <text x={(w + 8) / 2} y={53} textAnchor="middle" fontSize={24} fontWeight={800}
        fill="#F472B6" fontFamily="JetBrains Mono, monospace"
        style={{ filter: 'drop-shadow(0 0 8px rgba(244,114,182,0.5))' }}>
        {str}
      </text>
      <text x={(w + 8) / 2} y={76} textAnchor="middle" fontSize={7}
        fill="var(--gs-text-muted)" fontFamily="JetBrains Mono, monospace">
        BIN: {val.toString(2).padStart(4, '0')}
      </text>
    </g>
  );
}

// ── Binary Counter ─────────────────────────────────────────────

function BinCtrShape({ w, h, pinValues, isSimulating }: {
  w: number; h: number;
  pinValues: Record<string, number>;
  isSimulating: boolean;
}) {
  const bitWidth = Math.max(2, Math.min(8, pinValues['_bitWidth'] ?? 2));
  const value    = pinValues['_value'] ?? 0;
  const maxVal   = (1 << bitWidth) - 1;
  const bits     = Array.from({ length: 8 }, (_, i) => pinValues[`q${i}`] ?? 0);

  // q0 (LSB) at bottom (y=140), q7 (MSB) at top (y=14), 18 px pitch
  // pinYs[i] = y coordinate for bit i
  const pinYs = Array.from({ length: 8 }, (_, i) => 140 - i * 18);

  const ACCENT       = '#A78BFA';
  const ACCENT_DIM   = '#4C1D95';
  const BIT_ON       = '#C4B5FD';

  return (
    <g>
      {/* Panel background */}
      <rect x={2} y={2} width={82} height={h - 4} rx={7}
        style={{ fill: 'var(--gs-ctr-panel)' }} stroke={ACCENT_DIM} strokeWidth={0.8} />

      {/* Left column: bit indicators + pin stubs (q0=bottom, q7=top) */}
      {pinYs.map((py, i) => {
        const active = i < bitWidth;
        const on     = active && isSimulating && bits[i] === 1;

        const circleStroke = active ? (on ? BIT_ON : ACCENT_DIM) : 'var(--gs-ctr-inactive-stroke)';
        const circleFill   = active ? (on ? BIT_ON : ACCENT_DIM + '55') : 'var(--gs-ctr-inactive-fill)';
        const stubColor    = active ? (on ? BIT_ON : ACCENT_DIM) : 'var(--gs-ctr-inactive-stroke)';
        const labelColor   = active ? (on ? ACCENT : '#3D2474') : 'var(--gs-ctr-inactive-label)';

        return (
          <g key={i}>
            {/* Pin stub from panel edge → wire connection point */}
            <line x1={84} y1={py} x2={w} y2={py}
              stroke={stubColor} strokeWidth={1.5} />
            {/* Bit indicator circle */}
            <circle cx={12} cy={py} r={5}
              fill={circleFill} stroke={circleStroke} strokeWidth={1}
              style={{
                transition: 'fill 0.12s, filter 0.18s',
                filter: on ? `drop-shadow(0 0 5px ${BIT_ON})` : 'none',
              }}
            />
            {/* Bit value inside circle when simulating */}
            {active && isSimulating && (
              <text x={12} y={py + 3.5} textAnchor="middle" fontSize={5.5} fontWeight={700}
                fill={on ? '#1E0F4A' : ACCENT_DIM}
                fontFamily="JetBrains Mono, monospace" pointerEvents="none">
                {bits[i]}
              </text>
            )}
            {/* qi label — bright for active, near-invisible for inactive */}
            <text x={22} y={py + 3.5} textAnchor="start" fontSize={6} fontWeight={600}
              fill={labelColor}
              fontFamily="JetBrains Mono, monospace" pointerEvents="none">
              q{i}
            </text>
          </g>
        );
      })}

      {/* Vertical divider */}
      <line x1={36} y1={8} x2={36} y2={h - 8}
        stroke={ACCENT_DIM} strokeWidth={0.5} opacity={0.5} />

      {/* Header */}
      <text x={62} y={17} textAnchor="middle" fontSize={9} fontWeight={800}
        fill={ACCENT} fontFamily="Inter, sans-serif" letterSpacing="0.6"
        pointerEvents="none">
        BIN CTR
      </text>

      {/* n-bit badge */}
      <rect x={40} y={21} width={42} height={13} rx={3}
        style={{ fill: 'var(--gs-ctr-btn)' }} stroke={ACCENT_DIM} strokeWidth={0.6} />
      <text x={61} y={31} textAnchor="middle" fontSize={8} fontWeight={600}
        fill={ACCENT} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        {bitWidth}-bit
      </text>

      {/* Value display box */}
      <rect x={40} y={37} width={42} height={44} rx={5}
        style={{ fill: 'var(--gs-ctr-display)' }} stroke={ACCENT_DIM} strokeWidth={0.7} />
      {/* Decimal value */}
      <text x={61} y={64} textAnchor="middle" fontSize={21} fontWeight={700}
        fill={ACCENT} fontFamily="JetBrains Mono, monospace" pointerEvents="none"
        style={{ filter: `drop-shadow(0 0 6px ${ACCENT}55)` }}>
        {value}
      </text>
      {/* Hex inside box */}
      <text x={61} y={76} textAnchor="middle" fontSize={7.5} fontWeight={600}
        style={{ fill: 'var(--gs-ctr-hex)' }} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        0x{value.toString(16).toUpperCase().padStart(2, '0')}
      </text>

      {/* Range */}
      <text x={61} y={90} textAnchor="middle" fontSize={7}
        style={{ fill: 'var(--gs-ctr-range)' }} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        0 – {maxVal}
      </text>

      {/* Divider */}
      <line x1={41} y1={96} x2={81} y2={96} stroke={ACCENT_DIM} strokeWidth={0.5} />

      {/* − button */}
      <rect x={41} y={100} width={18} height={16} rx={3}
        style={{ fill: 'var(--gs-ctr-btn)', cursor: 'pointer' }} stroke={ACCENT_DIM} strokeWidth={0.7}
        data-comp-action="dec"
      />
      <text x={50} y={111.5} textAnchor="middle" fontSize={13} fontWeight={700}
        style={{ fill: 'var(--gs-ctr-btn-text)' }} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        −
      </text>

      {/* + button */}
      <rect x={63} y={100} width={18} height={16} rx={3}
        style={{ fill: 'var(--gs-ctr-btn)', cursor: 'pointer' }} stroke={ACCENT_DIM} strokeWidth={0.7}
        data-comp-action="inc"
      />
      <text x={72} y={111.5} textAnchor="middle" fontSize={13} fontWeight={700}
        style={{ fill: 'var(--gs-ctr-btn-text)' }} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        +
      </text>
    </g>
  );
}

// ── D-Pad ──────────────────────────────────────────────────────

function DPadShape({ w, h, pinValues, isSimulating }: {
  w: number; h: number;
  pinValues: Record<string, number>;
  isSimulating: boolean;
}) {
  const cx = w / 2, cy = h / 2;
  const radius = 38; // distance from center to button center
  const btnR = 10.5; // button radius

  const dirs = [
    { id: 'up',    label: '▲', x: cx, y: cy - radius },
    { id: 'tr',    label: '↗', x: cx + radius * 0.7071, y: cy - radius * 0.7071 },
    { id: 'right', label: '▶', x: cx + radius, y: cy },
    { id: 'br',    label: '↘', x: cx + radius * 0.7071, y: cy + radius * 0.7071 },
    { id: 'down',  label: '▼', x: cx, y: cy + radius },
    { id: 'bl',    label: '↙', x: cx - radius * 0.7071, y: cy + radius * 0.7071 },
    { id: 'left',  label: '◀', x: cx - radius, y: cy },
    { id: 'tl',    label: '↖', x: cx - radius * 0.7071, y: cy - radius * 0.7071 },
  ];

  const isLight = document.documentElement?.dataset?.theme === 'light';

  const ACTIVE = '#3B82F6';
  const INACTIVE = isLight ? '#E2E8F0' : '#152244';
  const ACTIVE_GLOW = `drop-shadow(0 0 6px ${ACTIVE}88)`;
  
  const activeDirNum = pinValues['_activeDir'] || 0;
  const dirMapReverse = ['', 'up', 'tr', 'right', 'br', 'down', 'bl', 'left', 'tl'];
  const activeDir = dirMapReverse[activeDirNum] || '';

  return (
    <g>
      {/* Outer base circle */}
      <circle cx={cx} cy={cy} r={56} fill="var(--gs-bubble)" stroke="var(--gs-stroke)" strokeWidth={1.5} />
      
      {/* Radial lines for look and feel */}
      {dirs.map(d => (
        <line key={`line-${d.id}`} x1={cx} y1={cy} x2={d.x} y2={d.y} stroke="var(--gs-stroke)" strokeWidth={1} opacity={0.3} />
      ))}
      
      {/* Center circle */}
      <circle cx={cx} cy={cy} r={16} fill="var(--gs-bg2)" stroke="var(--gs-stroke)" strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={6} fill="var(--gs-stroke)" opacity={0.2} />

      {dirs.map(d => {
        const on = isSimulating && activeDir === d.id;
        const textFillColor = on ? '#FFFFFF' : (isLight ? '#475569' : 'var(--gs-text)');
        return (
          <g key={d.id}>
            {/* Clickable circle button */}
            <circle cx={d.x} cy={d.y} r={btnR}
              fill={on ? ACTIVE : INACTIVE}
              stroke={on ? ACTIVE : 'var(--gs-stroke)'}
              strokeWidth={1.2}
              data-comp-action={`dpad-${d.id}`}
              style={{
                cursor: isSimulating ? 'pointer' : 'default',
                filter: on ? ACTIVE_GLOW : 'none',
                transition: 'fill 0.12s, filter 0.15s',
              }}
            />
            {/* Arrow/direction label */}
            <text x={d.x} y={d.y + 3.5}
              textAnchor="middle" fontSize={10} fontWeight={700}
              fill={textFillColor}
              fontFamily="Inter,sans-serif" pointerEvents="none"
              style={{ transition: 'fill 0.12s' }}>
              {d.label}
            </text>
          </g>
        );
      })}

      {/* Label */}
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={6} fontWeight={800}
        fill="var(--gs-text-dim)" fontFamily="Inter,sans-serif" pointerEvents="none" opacity={0.6}>
        D-PAD
      </text>
    </g>
  );
}

// ── RNG ──────────────────────────────────────────────────────

function RNGShape({ w, h, pinValues, isSimulating }: {
  w: number; h: number;
  pinValues: Record<string, number>;
  isSimulating: boolean;
}) {
  const bitWidth = Math.max(1, Math.min(8, pinValues['_bitWidth'] ?? 4));
  const value    = pinValues['_value'] ?? 0;
  const maxVal   = (1 << bitWidth) - 1;
  const bits     = Array.from({ length: 8 }, (_, i) => pinValues[`q${i}`] ?? 0);

  // q0 (LSB) at bottom (y=140), q7 (MSB) at top (y=14), 18 px pitch
  const pinYs = Array.from({ length: 8 }, (_, i) => 140 - i * 18);

  const ACCENT = '#F97316';
  const ACCENT_DIM = '#7C2D12';
  const BIT_ON = '#FDBA74';

  return (
    <g>
      {/* Panel background */}
      <rect x={2} y={2} width={82} height={h - 4} rx={7}
        style={{ fill: 'var(--gs-ctr-panel)' }} stroke={ACCENT_DIM} strokeWidth={0.8} />

      {/* Left column: bit indicators + pin stubs (q0=bottom, q7=top) */}
      {pinYs.map((py, i) => {
        const active = i < bitWidth;
        const on     = active && isSimulating && bits[i] === 1;

        const circleStroke = active ? (on ? BIT_ON : ACCENT_DIM) : 'var(--gs-ctr-inactive-stroke)';
        const circleFill   = active ? (on ? BIT_ON : ACCENT_DIM + '55') : 'var(--gs-ctr-inactive-fill)';
        const stubColor    = active ? (on ? BIT_ON : ACCENT_DIM) : 'var(--gs-ctr-inactive-stroke)';
        const labelColor   = active ? (on ? ACCENT : '#7C2D12') : 'var(--gs-ctr-inactive-label)';

        return (
          <g key={i}>
            {/* Pin stub */}
            <line x1={84} y1={py} x2={w} y2={py}
              stroke={stubColor} strokeWidth={1.5} />
            {/* Bit indicator circle */}
            <circle cx={12} cy={py} r={5}
              fill={circleFill} stroke={circleStroke} strokeWidth={1}
              style={{
                transition: 'fill 0.12s, filter 0.18s',
                filter: on ? `drop-shadow(0 0 5px ${BIT_ON})` : 'none',
              }}
            />
            {/* Bit value */}
            {active && isSimulating && (
              <text x={12} y={py + 3.5} textAnchor="middle" fontSize={5.5} fontWeight={700}
                fill={on ? '#431407' : ACCENT_DIM}
                fontFamily="JetBrains Mono, monospace" pointerEvents="none">
                {bits[i]}
              </text>
            )}
            {/* Label */}
            <text x={22} y={py + 3.5} textAnchor="start" fontSize={6} fontWeight={600}
              fill={labelColor}
              fontFamily="JetBrains Mono, monospace" pointerEvents="none">
              q{i}
            </text>
          </g>
        );
      })}

      {/* Vertical divider */}
      <line x1={36} y1={8} x2={36} y2={h - 8}
        stroke={ACCENT_DIM} strokeWidth={0.5} opacity={0.5} />

      {/* Header */}
      <text x={62} y={17} textAnchor="middle" fontSize={9} fontWeight={800}
        fill={ACCENT} fontFamily="Inter, sans-serif" letterSpacing="0.6"
        pointerEvents="none">
        RNG
      </text>

      {/* n-bit badge */}
      <rect x={40} y={21} width={42} height={13} rx={3}
        style={{ fill: 'var(--gs-ctr-btn)' }} stroke={ACCENT_DIM} strokeWidth={0.6} />
      <text x={61} y={31} textAnchor="middle" fontSize={8} fontWeight={600}
        fill={ACCENT} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        {bitWidth}-bit
      </text>

      {/* Value display box */}
      <rect x={40} y={37} width={42} height={44} rx={5}
        style={{ fill: 'var(--gs-ctr-display)' }} stroke={ACCENT_DIM} strokeWidth={0.7} />
      {/* Decimal value */}
      <text x={61} y={64} textAnchor="middle" fontSize={21} fontWeight={700}
        fill={ACCENT} fontFamily="JetBrains Mono, monospace" pointerEvents="none"
        style={{ filter: `drop-shadow(0 0 6px ${ACCENT}55)` }}>
        {isSimulating ? value : '?'}
      </text>
      {/* Hex inside box */}
      <text x={61} y={76} textAnchor="middle" fontSize={7.5} fontWeight={600}
        style={{ fill: 'var(--gs-ctr-hex)' }} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        {isSimulating ? `0x${value.toString(16).toUpperCase().padStart(2, '0')}` : '0x??'}
      </text>

      {/* Range */}
      <text x={61} y={90} textAnchor="middle" fontSize={7}
        style={{ fill: 'var(--gs-ctr-range)' }} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        0 – {maxVal}
      </text>

      {/* Divider */}
      <line x1={41} y1={96} x2={81} y2={96} stroke={ACCENT_DIM} strokeWidth={0.5} />

      {/* − button */}
      <rect x={41} y={100} width={18} height={16} rx={3}
        style={{ fill: 'var(--gs-ctr-btn)', cursor: 'pointer' }} stroke={ACCENT_DIM} strokeWidth={0.7}
        data-comp-action="rng-dec"
      />
      <text x={50} y={111.5} textAnchor="middle" fontSize={13} fontWeight={700}
        style={{ fill: 'var(--gs-ctr-btn-text)' }} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        −
      </text>

      {/* + button */}
      <rect x={63} y={100} width={18} height={16} rx={3}
        style={{ fill: 'var(--gs-ctr-btn)', cursor: 'pointer' }} stroke={ACCENT_DIM} strokeWidth={0.7}
        data-comp-action="rng-inc"
      />
      <text x={72} y={111.5} textAnchor="middle" fontSize={13} fontWeight={700}
        style={{ fill: 'var(--gs-ctr-btn-text)' }} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        +
      </text>
    </g>
  );
}

// ── RGB LED ──────────────────────────────────────────────────

function RGBLEDShape({ w, h, pinValues, isSimulating }: {
  w: number; h: number;
  pinValues: Record<string, number>;
  isSimulating: boolean;
}) {
  const r = isSimulating ? (pinValues['r'] ?? 0) : 0;
  const g = isSimulating ? (pinValues['g'] ?? 0) : 0;
  const b = isSimulating ? (pinValues['b'] ?? 0) : 0;
  const anyOn = r || g || b;

  const rVal = r ? 255 : 0;
  const gVal = g ? 255 : 0;
  const bVal = b ? 255 : 0;
  const color = `rgb(${rVal},${gVal},${bVal})`;

  const cx = w / 2 + 6, cy = h / 2, radius = 16;

  return (
    <g>
      {/* Outer ring */}
      <rect x={2} y={2} width={w - 4} height={h - 4} rx={6}
        fill="none" stroke={anyOn ? color : 'var(--gs-stroke)'} strokeWidth={1} />

      {/* Background glow */}
      {anyOn && (
        <>
          <circle cx={cx} cy={cy} r={radius + 12} fill={color} opacity={0.06} />
          <circle cx={cx} cy={cy} r={radius + 6} fill={color} opacity={0.12} />
        </>
      )}

      {/* LED dome outer */}
      <circle cx={cx} cy={cy} r={radius + 2}
        fill={anyOn ? color : '#0A1628'} opacity={anyOn ? 0.3 : 1} />

      {/* LED dome inner */}
      <circle cx={cx} cy={cy} r={radius}
        fill={anyOn ? color : '#1A2744'}
        style={{
          filter: anyOn ? `drop-shadow(0 0 10px ${color}) drop-shadow(0 0 20px ${color}80)` : 'none',
          transition: 'fill 0.15s, filter 0.2s',
        }}
      />

      {/* Specular highlights */}
      {anyOn && (
        <>
          <circle cx={cx - 4} cy={cy - 5} r={5} fill="#FFFFFF" opacity={0.25} />
          <circle cx={cx - 2} cy={cy - 7} r={2} fill="#FFFFFF" opacity={0.35} />
        </>
      )}

      {/* Label */}
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={7} fontWeight={700}
        fill={anyOn ? '#000000' : 'var(--gs-text-dim)'}
        fontFamily="Inter,sans-serif" opacity={anyOn ? 0.5 : 1}>
        RGB
      </text>

      {/* Color channel indicators */}
      <circle cx={cx - 10} cy={cy + radius + 6} r={3}
        fill={r ? '#FF0000' : '#330000'} stroke="#1A0000" strokeWidth={0.5}
        style={{ filter: r ? 'drop-shadow(0 0 3px #FF000088)' : 'none' }} />
      <circle cx={cx} cy={cy + radius + 6} r={3}
        fill={g ? '#00FF00' : '#003300'} stroke="#001A00" strokeWidth={0.5}
        style={{ filter: g ? 'drop-shadow(0 0 3px #00FF0088)' : 'none' }} />
      <circle cx={cx + 10} cy={cy + radius + 6} r={3}
        fill={b ? '#0000FF' : '#000033'} stroke="#00001A" strokeWidth={0.5}
        style={{ filter: b ? 'drop-shadow(0 0 3px #0000FF88)' : 'none' }} />

      {/* Wire stubs */}
      <line x1={0} y1={15} x2={4} y2={15} stroke={r ? '#FF4444' : 'var(--gs-stroke)'} strokeWidth={1.5} />
      <line x1={0} y1={30} x2={4} y2={30} stroke={g ? '#44FF44' : 'var(--gs-stroke)'} strokeWidth={1.5} />
      <line x1={0} y1={45} x2={4} y2={45} stroke={b ? '#4444FF' : 'var(--gs-stroke)'} strokeWidth={1.5} />
    </g>
  );
}

// ── 8×8 Dot Matrix ───────────────────────────────────────────

function DotMatrixShape({ w, h, pinValues, isSimulating }: {
  w: number; h: number;
  pinValues: Record<string, number>;
  isSimulating: boolean;
}) {
  const GRID_SIZE = 8;
  const DOT_R = 5;
  const startX = 25;
  const startY = 12;
  const spacingX = 19;
  const spacingY = 22;

  const ON_CLR = '#10B981';
  const OFF_CLR = '#0A1A12';
  const ON_GLOW = `drop-shadow(0 0 3px ${ON_CLR}AA)`;

  return (
    <g>
      {/* Panel background */}
      <rect x={14} y={4} width={w - 18} height={h - 12} rx={6}
        fill="#030A06" stroke="#0D3320" strokeWidth={0.8} />

      {/* 8x8 LED grid */}
      {Array.from({ length: GRID_SIZE }, (_, row) =>
        Array.from({ length: GRID_SIZE }, (_, col) => {
          const rowOn = isSimulating && (pinValues[`r${row}`] ?? 0) === 1;
          const colOn = isSimulating && (pinValues[`c${col}`] ?? 0) === 1;
          const on = rowOn && colOn;

          const cx = startX + col * spacingX;
          const cy = startY + row * spacingY;

          return (
            <circle key={`${row}-${col}`}
              cx={cx} cy={cy} r={DOT_R}
              fill={on ? ON_CLR : OFF_CLR}
              style={{
                filter: on ? ON_GLOW : 'none',
                transition: 'fill 0.08s, filter 0.1s',
              }}
            />
          );
        })
      )}

      {/* Title */}
      <text x={w / 2} y={h - 4} textAnchor="middle" fontSize={7} fontWeight={600}
        fill="#0D3320" fontFamily="Inter,sans-serif" pointerEvents="none">
        8×8 DOT MATRIX
      </text>
    </g>
  );
}



// ── Up/Down Counter ──────────────────────────────────────────

function UDCounterShape({ w, h, pinValues, isSimulating }: {
  w: number; h: number;
  pinValues: Record<string, number>;
  isSimulating: boolean;
}) {
  const isLight = document.documentElement?.dataset?.theme === 'light';

  const bitWidth = Math.max(2, Math.min(8, pinValues['_bitWidth'] ?? 4));
  const value    = pinValues['_value'] ?? 0;
  const maxVal   = (1 << bitWidth) - 1;
  const dir      = pinValues['dir'] ?? 0;
  const bits     = Array.from({ length: 8 }, (_, i) => pinValues[`q${i}`] ?? 0);

  const pinYs = [20, 40, 60, 80, 100, 120, 140, 160]; // q7..q0

  const ACCENT     = '#06B6D4';
  const ACCENT_DIM = isLight ? '#CFFAFE' : '#164E63';
  const BIT_ON     = isLight ? '#0891B2' : '#67E8F9';
  const UP_CLR     = '#10B981';
  const DOWN_CLR   = '#F43F5E';
  
  const upBg       = isLight ? '#D1FAE5' : '#052E16';
  const downBg     = isLight ? '#FFE4E6' : '#4C0519';

  const pinOffLine   = isLight ? '#E2E8F0' : '#0A1520';
  const pinOffCircle = isLight ? '#F1F5F9' : '#060C18';
  const pinOffStroke = isLight ? '#CBD5E1' : '#0E1E2E';
  const labelOffClr  = isLight ? '#94A3B8' : '#1A3D4D';

  return (
    <g>
      {/* Panel background */}
      <rect x={2} y={2} width={w - 4} height={h - 4} rx={7}
        fill="var(--gs-ctr-panel)" stroke={ACCENT_DIM} strokeWidth={0.8} />

      {/* Bit indicators on right side */}
      {pinYs.map((py, idx) => {
        const bitIdx = 7 - idx; // q7 at top, q0 at bottom
        const active = bitIdx < bitWidth;
        const on     = active && isSimulating && bits[bitIdx] === 1;

        return (
          <g key={idx}>
            {/* Pin stub */}
            <line x1={w - 4} y1={py} x2={w} y2={py}
              stroke={active ? (on ? BIT_ON : ACCENT_DIM) : pinOffLine} strokeWidth={1.5} />
            {/* Bit indicator */}
            <circle cx={w - 14} cy={py} r={5}
              fill={active ? (on ? BIT_ON : ACCENT_DIM + '55') : pinOffCircle}
              stroke={active ? (on ? BIT_ON : ACCENT_DIM) : pinOffStroke} strokeWidth={1}
              style={{
                transition: 'fill 0.12s, filter 0.18s',
                filter: on ? `drop-shadow(0 0 5px ${BIT_ON})` : 'none',
              }}
            />
            {active && isSimulating && (
              <text x={w - 14} y={py + 3.5} textAnchor="middle" fontSize={5.5} fontWeight={700}
                fill={on ? (isLight ? '#FFFFFF' : '#042F2E') : ACCENT_DIM}
                fontFamily="JetBrains Mono, monospace" pointerEvents="none">
                {bits[bitIdx]}
              </text>
            )}
            {/* Label */}
            <text x={w - 24} y={py + 3.5} textAnchor="end" fontSize={6} fontWeight={600}
              fill={active ? (on ? ACCENT : (isLight ? '#0891B2' : '#1A3D4D')) : labelOffClr}
              fontFamily="JetBrains Mono, monospace" pointerEvents="none">
              Q{bitIdx}
            </text>
          </g>
        );
      })}

      {/* Left side: CLK and DIR labels */}
      {/* CLK rising-edge triangle */}
      <path d="M 4,24 L 13,30 L 4,36" fill="none" stroke={ACCENT} strokeWidth={1.2} />
      <text x={16} y={33} fontSize={7} fontWeight={600} fill={ACCENT}
        fontFamily="JetBrains Mono, monospace" pointerEvents="none">CLK</text>

      {/* DIR label */}
      <text x={6} y={63} fontSize={7} fontWeight={600} fill="#F59E0B"
        fontFamily="JetBrains Mono, monospace" pointerEvents="none">DIR</text>

      {/* Divider */}
      <line x1={6} y1={78} x2={w - 6} y2={78} stroke={ACCENT_DIM} strokeWidth={0.5} opacity={0.5} />

      {/* Header */}
      <text x={w / 2} y={92} textAnchor="middle" fontSize={8} fontWeight={800}
        fill={ACCENT} fontFamily="Inter, sans-serif" letterSpacing="0.5" pointerEvents="none">
        UD CTR
      </text>

      {/* Direction indicator */}
      <rect x={10} y={98} width={w - 20} height={16} rx={4}
        fill={dir === 0 ? upBg : downBg} stroke={dir === 0 ? UP_CLR : DOWN_CLR} strokeWidth={0.7} />
      <text x={w / 2} y={109.5} textAnchor="middle" fontSize={9} fontWeight={700}
        fill={dir === 0 ? UP_CLR : DOWN_CLR}
        fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        {dir === 0 ? '▲ UP' : '▼ DOWN'}
      </text>

      {/* Bit width badge */}
      <rect x={10} y={118} width={w - 20} height={14} rx={3}
        fill="var(--gs-ctr-btn)" stroke={ACCENT_DIM} strokeWidth={0.6} />
      <text x={w / 2} y={128.5} textAnchor="middle" fontSize={8} fontWeight={600}
        fill={isLight ? 'var(--gs-text)' : ACCENT} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        {bitWidth}-bit
      </text>

      {/* Value display */}
      <rect x={10} y={136} width={w - 20} height={40} rx={5}
        fill="var(--gs-ctr-display)" stroke={ACCENT_DIM} strokeWidth={0.7} />
      <text x={w / 2} y={162} textAnchor="middle" fontSize={22} fontWeight={700}
        fill={isLight ? '#0E7490' : ACCENT} fontFamily="JetBrains Mono, monospace" pointerEvents="none"
        style={{ filter: isLight ? 'none' : `drop-shadow(0 0 6px ${ACCENT}55)` }}>
        {value}
      </text>
      <text x={w / 2} y={173} textAnchor="middle" fontSize={7.5} fontWeight={600}
        fill={isLight ? '#0891B2' : ACCENT_DIM} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        0x{value.toString(16).toUpperCase().padStart(2, '0')}
      </text>

      {/* Range + buttons */}
      <text x={w / 2} y={186} textAnchor="middle" fontSize={7}
        fill={isLight ? '#0891B2' : ACCENT_DIM} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        0 – {maxVal}
      </text>

      {/* − button (decrease bit width) */}
      <rect x={10} y={190} width={18} height={9} rx={2}
        fill="var(--gs-ctr-btn)" stroke={ACCENT_DIM} strokeWidth={0.6}
        data-comp-action="udctr-dec" style={{ cursor: 'pointer' }} />
      <text x={19} y={197} textAnchor="middle" fontSize={9} fontWeight={700}
        fill="var(--gs-ctr-btn-text)" fontFamily="JetBrains Mono, monospace" pointerEvents="none">−</text>

      {/* RST button (reset to 0) */}
      <rect x={34} y={190} width={32} height={9} rx={2}
        fill="var(--gs-ctr-btn)" stroke={ACCENT_DIM} strokeWidth={0.6}
        data-comp-action="udctr-reset" style={{ cursor: 'pointer' }} />
      <text x={50} y={197} textAnchor="middle" fontSize={7} fontWeight={700}
        fill="var(--gs-ctr-btn-text)" fontFamily="JetBrains Mono, monospace" pointerEvents="none">RST</text>

      {/* + button (increase bit width) */}
      <rect x={w - 28} y={190} width={18} height={9} rx={2}
        fill="var(--gs-ctr-btn)" stroke={ACCENT_DIM} strokeWidth={0.6}
        data-comp-action="udctr-inc" style={{ cursor: 'pointer' }} />
      <text x={w - 19} y={197} textAnchor="middle" fontSize={9} fontWeight={700}
        fill="var(--gs-ctr-btn-text)" fontFamily="JetBrains Mono, monospace" pointerEvents="none">+</text>
    </g>
  );
}


// ── FIFO / LIFO Queue ─────────────────────────────────────────

function QueueShape({ type, w, h, pinValues, isSimulating }: {
  type: 'FIFO' | 'LIFO';
  w: number; h: number;
  pinValues: Record<string, number>;
  isSimulating: boolean;
}) {
  const isLight = document.documentElement?.dataset?.theme === 'light';
  const isFIFO = type === 'FIFO';
  const bitWidth = Math.max(1, Math.min(4, pinValues['_bitWidth'] ?? 4));
  const count = Math.max(0, Math.min(8, pinValues['_count'] ?? 0));
  const wrPtr = (pinValues['_wr_ptr'] ?? 0) % 8;
  const rdPtr = (pinValues['_rd_ptr'] ?? 0) % 8;
  const empty = (pinValues['empty'] ?? (count === 0 ? 1 : 0)) === 1;
  const full = (pinValues['full'] ?? (count === 8 ? 1 : 0)) === 1;

  // Colors
  const ACCENT     = isFIFO ? '#06B6D4' : '#A855F7';
  const ACCENT_DIM = isFIFO ? (isLight ? '#E0F2FE' : '#082F49') : (isLight ? '#F3E8FF' : '#2E1065');
  const PANEL_BG   = isLight ? '#F8FAFC' : '#070A14';
  const PANEL_STR  = isFIFO ? (isLight ? '#BAE6FD' : '#0C4A6E') : (isLight ? '#E9D5FF' : '#4C1D95');
  const ROW_BG_ON  = isFIFO ? (isLight ? '#E0F2FE' : '#0C2A44') : (isLight ? '#F3E8FF' : '#28104E');
  const ROW_BG_OFF = isLight ? '#F1F5F9' : '#0B1120';
  const ROW_STR_ON = isFIFO ? '#0284C7' : '#9333EA';
  const ROW_STR_OFF= isLight ? '#E2E8F0' : '#1E293B';
  const TEXT_ON    = isFIFO ? (isLight ? '#0369A1' : '#7DD3FC') : (isLight ? '#6B21A8' : '#D8B4FE');
  const TEXT_OFF   = isLight ? '#94A3B8' : '#334155';
  const LABEL_CLR  = isFIFO ? (isLight ? '#0284C7' : '#38BDF8') : (isLight ? '#7C3AED' : '#C084FC');

  // Rack metrics
  const rackX = 46;
  const rackW = 128;
  const rowH  = 16;
  const gap   = 2;
  const padTop = 32;

  return (
    <g>
      {/* Panel background */}
      <rect x={2} y={2} width={w - 4} height={h - 4} rx={8}
        fill={PANEL_BG} stroke={PANEL_STR} strokeWidth={1} />

      {/* Header title */}
      <text x={w / 2} y={15} textAnchor="middle" fontSize={9} fontWeight={800}
        fill={ACCENT} fontFamily="Inter, sans-serif" letterSpacing="0.5" pointerEvents="none">
        {isFIFO ? 'FIFO QUEUE' : 'LIFO STACK'}
      </text>

      {/* Count badge */}
      <rect x={w / 2 - 26} y={18} width={52} height={11} rx={3}
        fill={ACCENT_DIM} stroke={PANEL_STR} strokeWidth={0.5} />
      <text x={w / 2} y={26.5} textAnchor="middle" fontSize={7} fontWeight={700}
        fill={LABEL_CLR} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        {count}/8 WORDS
      </text>

      {/* Status indicator: FULL */}
      <circle cx={w - 18} cy={35} r={3}
        fill={full ? '#EF4444' : (isLight ? '#FEE2E2' : '#2D1517')}
        stroke={full ? '#DC2626' : (isLight ? '#FCA5A5' : '#451A1D')}
        strokeWidth={0.8}
        style={{ filter: full ? 'drop-shadow(0 0 4px #EF4444)' : 'none' }} />
      <text x={w - 24} y={37.5} textAnchor="end" fontSize={6} fontWeight={700}
        fill={full ? '#EF4444' : TEXT_OFF} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        FULL
      </text>

      {/* Status indicator: EMPTY */}
      <circle cx={w - 18} cy={65} r={3}
        fill={empty ? '#10B981' : (isLight ? '#D1FAE5' : '#0F291E')}
        stroke={empty ? '#059669' : (isLight ? '#6EE7B7' : '#134E36')}
        strokeWidth={0.8}
        style={{ filter: empty ? 'drop-shadow(0 0 4px #10B981)' : 'none' }} />
      <text x={w - 24} y={67.5} textAnchor="end" fontSize={6} fontWeight={700}
        fill={empty ? '#10B981' : TEXT_OFF} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        EMP
      </text>

      {/* 8 Memory Slots */}
      {Array.from({ length: 8 }, (_, idx) => {
        const slotVal = pinValues[`_slot${idx}`] ?? 0;
        const isOccupied = isFIFO
          ? (count > 0 && ((idx - rdPtr + 8) % 8 < count))
          : (idx < count);

        const ry = padTop + idx * (rowH + gap);
        const isWrTarget = isFIFO && idx === wrPtr && count < 8;
        const isRdTarget = isFIFO && idx === rdPtr && count > 0;
        const isTop = !isFIFO && count > 0 && idx === count - 1;

        return (
          <g key={idx}>
            {/* Pointer arrows on left/right */}
            {isFIFO && isRdTarget && (
              <text x={rackX - 4} y={ry + rowH / 2 + 2.5} textAnchor="end"
                fontSize={6.5} fontWeight={800} fill="#F59E0B"
                fontFamily="JetBrains Mono, monospace" pointerEvents="none">
                RD▶
              </text>
            )}
            {isFIFO && isWrTarget && (
              <text x={rackX + rackW + 4} y={ry + rowH / 2 + 2.5} textAnchor="start"
                fontSize={6.5} fontWeight={800} fill="#10B981"
                fontFamily="JetBrains Mono, monospace" pointerEvents="none">
                ◀WR
              </text>
            )}
            {!isFIFO && isTop && (
              <text x={rackX - 4} y={ry + rowH / 2 + 2.5} textAnchor="end"
                fontSize={6.5} fontWeight={800} fill="#EC4899"
                fontFamily="JetBrains Mono, monospace" pointerEvents="none">
                TOP▶
              </text>
            )}

            {/* Row box */}
            <rect x={rackX} y={ry} width={rackW} height={rowH} rx={3}
              fill={isOccupied ? ROW_BG_ON : ROW_BG_OFF}
              stroke={isOccupied ? ROW_STR_ON : ROW_STR_OFF}
              strokeWidth={isOccupied ? 1 : 0.6}
              style={{
                transition: 'fill 0.15s, stroke 0.15s',
                filter: isOccupied ? `drop-shadow(0 0 2px ${ROW_STR_ON}44)` : 'none',
              }}
            />

            {/* Address tag: [0] .. [7] */}
            <text x={rackX + 5} y={ry + rowH / 2 + 2.5}
              fontSize={7} fontWeight={700}
              fill={isOccupied ? LABEL_CLR : TEXT_OFF}
              fontFamily="JetBrains Mono, monospace" pointerEvents="none">
              [{idx}]
            </text>

            {/* Binary data bits: e.g. 1010 */}
            <text x={rackX + rackW / 2 - 4} y={ry + rowH / 2 + 2.5} textAnchor="middle"
              fontSize={7.5} fontWeight={700}
              fill={isOccupied ? TEXT_ON : TEXT_OFF}
              fontFamily="JetBrains Mono, monospace" pointerEvents="none">
              {isOccupied
                ? (isSimulating ? (slotVal & ((1 << bitWidth) - 1)).toString(2).padStart(bitWidth, '0') : '0'.repeat(bitWidth))
                : '\u2013'.repeat(bitWidth)}
            </text>

            {/* Hex nibble: 0x5 */}
            <text x={rackX + rackW - 6} y={ry + rowH / 2 + 2.5} textAnchor="end"
              fontSize={7} fontWeight={700}
              fill={isOccupied ? ACCENT : TEXT_OFF}
              fontFamily="JetBrains Mono, monospace" pointerEvents="none">
              {isOccupied ? `0x${(slotVal & ((1 << bitWidth) - 1)).toString(16).toUpperCase()}` : ''}
            </text>
          </g>
        );
      })}

      {/* Bottom controls: [ − ] {bitWidth}-bit [ + ] and [ RST ] */}
      {/* − button */}
      <rect x={rackX} y={h - 22} width={18} height={13} rx={3}
        fill={ACCENT_DIM} stroke={PANEL_STR} strokeWidth={0.6}
        data-comp-action="queue-dec" style={{ cursor: 'pointer' }} />
      <text x={rackX + 9} y={h - 13} textAnchor="middle" fontSize={11} fontWeight={700}
        fill={LABEL_CLR} fontFamily="JetBrains Mono, monospace" pointerEvents="none">{'\u2212'}</text>

      {/* Bit width text */}
      <text x={rackX + 44} y={h - 13} textAnchor="middle" fontSize={7.5} fontWeight={700}
        fill={LABEL_CLR} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        {bitWidth}-bit
      </text>

      {/* + button */}
      <rect x={rackX + 68} y={h - 22} width={18} height={13} rx={3}
        fill={ACCENT_DIM} stroke={PANEL_STR} strokeWidth={0.6}
        data-comp-action="queue-inc" style={{ cursor: 'pointer' }} />
      <text x={rackX + 77} y={h - 12.5} textAnchor="middle" fontSize={10} fontWeight={700}
        fill={LABEL_CLR} fontFamily="JetBrains Mono, monospace" pointerEvents="none">+</text>

      {/* Reset button */}
      <rect x={rackX + 94} y={h - 22} width={34} height={13} rx={3}
        fill={ACCENT_DIM} stroke={PANEL_STR} strokeWidth={0.6}
        data-comp-action="queue-reset" style={{ cursor: 'pointer' }} />
      <text x={rackX + 111} y={h - 13} textAnchor="middle" fontSize={7} fontWeight={700}
        fill={LABEL_CLR} fontFamily="JetBrains Mono, monospace" pointerEvents="none">
        RST
      </text>
    </g>
  );
}

function BoxShape({ w, h, label, sublabel }: { w: number; h: number; label: string; sublabel?: string }) {
  const [idSuffix] = React.useState(() => Math.random().toString(36).slice(2, 8));
  const gradId = `box-grad-${label}-${w}-${h}-${idSuffix}`;
  return (
    <g>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="var(--gs-box-bg1)" />
          <stop offset="100%" stopColor="var(--gs-box-bg2)" />
        </linearGradient>
      </defs>
      <rect x={2} y={2} width={w - 4} height={h - 4} rx={7}
        fill={`url(#${gradId})`} />
      <text x={w / 2} y={sublabel ? h / 2 - 4 : h / 2 + 4}
        textAnchor="middle" fontSize={11} fontWeight={700}
        fill="var(--gs-text)" fontFamily="Inter,sans-serif">
        {label}
      </text>
      {sublabel && (
        <text x={w / 2} y={h / 2 + 10}
          textAnchor="middle" fontSize={9} fill="var(--gs-text-dim)"
          fontFamily="JetBrains Mono,sans-serif">
          {sublabel}
        </text>
      )}
    </g>
  );
}

// ── Pin circles ───────────────────────────────────────────────

function PinCircles({
  type, pinValues, isSimulating, hovered,
}: {
  type: ComponentType;
  pinValues: Record<string, number>;
  isSimulating: boolean;
  hovered: boolean;
  forceDark?: boolean;
}) {
  const def = COMPONENT_DEFS[type];
  return (
    <>
      {def.pins.map(pin => {
        const val = pinValues[pin.id] ?? 0;
        const isOut = pin.role === 'output';
        const isSel = pin.role === 'select';

        let fill = 'var(--gs-pin-bg)';
        let stroke = 'var(--gs-pin-in)';
        if (isOut) stroke = 'var(--gs-pin-out)';
        if (isSel) stroke = 'var(--gs-pin-sel)';

        if (isSimulating) {
          fill = val === 1 ? 'var(--gs-stroke-hov)' : 'var(--gs-pin-bg)';
          if (val === 1) stroke = isOut ? 'var(--gs-pin-out)' : isSel ? 'var(--gs-pin-sel)' : 'var(--gs-pin-out)';
        }

        const r = hovered ? 5 : 4;

        return (
          <g key={pin.id}>
            <circle cx={pin.x} cy={pin.y} r={r}
              fill={fill} stroke={stroke} strokeWidth={1.5}
              data-comp-pin={pin.id}
              style={{
                transition: 'r 0.12s, fill 0.2s, filter 0.3s',
                filter: isSimulating && val === 1 ? `drop-shadow(0 0 5px ${stroke})` : 'none',
              }}
            />
            {/* Pin label — always visible (dim), brighter on hover */}
            <text
              x={isOut ? pin.x + 9 : pin.x - 9}
              y={pin.y + 3.5}
              textAnchor={isOut ? 'start' : 'end'}
              fontSize={7.5} fill={stroke} opacity={hovered ? 0.8 : 0.4}
              fontFamily="JetBrains Mono, monospace"
              pointerEvents="none"
              style={{ transition: 'opacity 0.15s' }}
            >
              {pin.label}
            </text>
            {/* Value label when simulating */}
            {isSimulating && (
              <text
                x={isOut ? pin.x + 10 : pin.x - 10}
                y={pin.y - 6}
                textAnchor={isOut ? 'start' : 'end'}
                fontSize={8} fontWeight={700}
                fill={val === 1 ? stroke : 'var(--gs-text-dim)'}
                fontFamily="JetBrains Mono, monospace"
                pointerEvents="none"
              >
                {val}
              </text>
            )}
          </g>
        );
      })}
    </>
  );
}

// ── Main export ───────────────────────────────────────────────

export const GateSymbol: React.FC<GateSymbolProps> = ({
  type, width: w, height: h, selected, isSimulating, pinValues, hovered, forceDark,
}) => {

  const isLight = document.documentElement?.dataset?.theme === 'light' && !forceDark;

  const vars = isLight ? {
    '--gs-bg1': '#FFFFFF',
    '--gs-bg2': '#F1F5F9',
    '--gs-bubble': '#FFFFFF',
    '--gs-stroke': '#475569',
    '--gs-stroke-hov': '#334155',
    '--gs-stroke-sel': '#3B82F6',
    '--gs-pin-in': '#64748B',
    '--gs-pin-out': '#3B82F6',
    '--gs-pin-sel': '#F59E0B',
    '--gs-pin-bg': '#FFFFFF',
    '--gs-text': '#1E293B',
    '--gs-text-dim': '#64748B',
    '--gs-led-off': '#94A3B8',
    '--gs-led-off-bg': '#E2E8F0',
    '--gs-led-on': '#10B981',
    '--gs-led-on-bg': '#D1FAE5',
    '--gs-box-bg1': '#FFFFFF',
    '--gs-box-bg2': '#F1F5F9',
    '--gs-ctr-panel': '#E8EDF5',
    '--gs-ctr-display': '#D0DAF0',
    '--gs-ctr-btn': '#BCC8E0',
    '--gs-ctr-btn-text': '#3730A3',
    '--gs-ctr-range': '#6B7280',
    '--gs-ctr-hex': '#7C3AED',
    '--gs-ctr-inactive-fill': '#CBD5E1',
    '--gs-ctr-inactive-stroke': '#94A3B8',
    '--gs-ctr-inactive-label': '#94A3B8',
    '--gs-seg-panel': '#0E0203',
  } : {
    '--gs-bg1': hovered ? '#152244' : '#0F1E3A',
    '--gs-bg2': hovered ? '#0F1E3A' : '#091528',
    '--gs-bubble': BUBBLE_FILL,
    '--gs-stroke': STROKE_NORM,
    '--gs-stroke-hov': STROKE_HOV,
    '--gs-stroke-sel': STROKE_SEL,
    '--gs-pin-in': PIN_IN_CLR,
    '--gs-pin-out': PIN_OUT_CLR,
    '--gs-pin-sel': PIN_SEL_CLR,
    '--gs-pin-bg': '#0B1120',
    '--gs-text': '#94A3B8',
    '--gs-text-dim': '#334155',
    '--gs-led-off': '#1A2744',
    '--gs-led-off-bg': '#0A1628',
    '--gs-led-on': '#10B981',
    '--gs-led-on-bg': '#052E16',
    '--gs-box-bg1': '#0F2038',
    '--gs-box-bg2': '#091528',
    '--gs-ctr-panel': '#07091A',
    '--gs-ctr-display': '#050813',
    '--gs-ctr-btn': '#1E1040',
    '--gs-ctr-btn-text': '#A78BFA',
    '--gs-ctr-range': '#3B1A6A',
    '--gs-ctr-hex': '#7C3AED',
    '--gs-ctr-inactive-fill': '#060C18',
    '--gs-ctr-inactive-stroke': '#1E2D40',
    '--gs-ctr-inactive-label': '#1B2638',
    '--gs-seg-panel': '#080101',
  } as any;

  vars['--gs-sw'] = selected ? '2' : '1.5';
  const bodyStroke = selected ? 'var(--gs-stroke-sel)' : hovered ? 'var(--gs-stroke-hov)' : 'var(--gs-stroke)';

  const sw = selected ? 2 : 1.5;
  const isGate    = ['AND','OR','NOT','NAND','NOR','XOR','XNOR'].includes(type);
  const isFF      = ['SRLATCH','DFF','JKFF','TFF'].includes(type);
  const isSevSeg  = type === 'SEVENSEG';
  const isBin2Dec = type === 'BIN2DEC';
  const isBin2Oct = type === 'BIN2OCT';
  const isBin2Hex = type === 'BIN2HEX';
  const isBinCtr  = type === 'BINCTR';
  const isDpad    = type === 'DPAD';
  const isDotMat  = type === 'DOTMATRIX';
  const isRgbLed  = type === 'RGBLED';
  const isUdCtr   = type === 'UDCOUNTER';
  const isRng     = type === 'RNG';
  const isQueue   = type === 'FIFO' || type === 'LIFO';
  const hasOwnPanel = isGate || isSevSeg || isBin2Dec || isBin2Oct || isBin2Hex || isBinCtr || isDpad || isDotMat || isRgbLed || isUdCtr || isRng || isQueue;

  // Unique gradient ID per gate type to avoid SVG ID collisions across instances
  const [idSuffix] = React.useState(() => Math.random().toString(36).slice(2, 8));
  const gradId = `gate-body-grad-${type}-${w}-${h}-${idSuffix}`;
  
  

  

  const renderBody = () => {
    switch (type) {
      case 'AND':   return <GateAnd w={w} h={h} gradId={gradId} />;
      case 'NAND':  return <GateAnd w={w} h={h} bubble gradId={gradId} />;
      case 'OR':    return <GateOr w={w} h={h} gradId={gradId} />;
      case 'NOR':   return <GateOr w={w} h={h} bubble gradId={gradId} />;
      case 'XOR':   return <GateOr w={w} h={h} extra gradId={gradId} />;
      case 'XNOR':  return <GateOr w={w} h={h} bubble extra gradId={gradId} />;
      case 'NOT':   return <GateNot w={w} h={h} gradId={gradId} />;
      case 'LED':
        return <LEDShape w={w} h={h} on={isSimulating && (pinValues['in'] ?? 0) === 1} />;
      case 'PROBE':
        return <ProbeShape w={w} h={h} val={isSimulating ? (pinValues['in'] ?? 0) : 0} />;
      case 'SEVENSEG':
        return <SevenSegShape w={w} h={h} pinValues={pinValues} />;
      case 'BIN2DEC':
        return <Bin2DecShape w={w} h={h} pinValues={pinValues} />;
      case 'BIN2OCT':
        return <Bin2OctShape w={w} h={h} pinValues={pinValues} />;
      case 'BIN2HEX':
        return <Bin2HexShape w={w} h={h} pinValues={pinValues} />;
      case 'INPUT_0':
      case 'INPUT_1':
      case 'TOGGLE':
      case 'CLOCK':
      case 'PULSE':
        return <InputShape type={type} w={w} h={h} val={pinValues['out'] ?? 0} />;
      case 'BINCTR':
        return <BinCtrShape w={w} h={h} pinValues={pinValues} isSimulating={isSimulating} />;
      case 'SRLATCH':
      case 'DFF':
      case 'JKFF':
      case 'TFF':
        return <FlipFlopShape type={type} w={w} h={h} q={pinValues['q'] ?? 0} gradId={gradId} />;
      case 'DPAD':
        return <DPadShape w={w} h={h} pinValues={pinValues} isSimulating={isSimulating} />;
      case 'RNG':
        return <RNGShape w={w} h={h} pinValues={pinValues} isSimulating={isSimulating} />;
      case 'RGBLED':
        return <RGBLEDShape w={w} h={h} pinValues={pinValues} isSimulating={isSimulating} />;
      case 'DOTMATRIX':
        return <DotMatrixShape w={w} h={h} pinValues={pinValues} isSimulating={isSimulating} />;
      case 'UDCOUNTER':
        return <UDCounterShape w={w} h={h} pinValues={pinValues} isSimulating={isSimulating} />;
      case 'FIFO':
      case 'LIFO':
        return <QueueShape type={type} w={w} h={h} pinValues={pinValues} isSimulating={isSimulating} />;
      case 'MUX2':   return <BoxShape w={w} h={h} label="MUX" sublabel="2:1" />;
      case 'MUX4':   return <BoxShape w={w} h={h} label="MUX" sublabel="4:1" />;
      case 'MUX8':   return <BoxShape w={w} h={h} label="MUX" sublabel="8:1" />;
      case 'MUX16':     return <BoxShape w={w} h={h} label="MUX" sublabel="16:1" />;
      case 'MUX8_3BIT': return <BoxShape w={w} h={h} label="3-BIT MUX" sublabel="8:1" />;
      case 'DEMUX2':    return <BoxShape w={w} h={h} label="DEMUX" sublabel="1:2" />;
      case 'DEMUX4':    return <BoxShape w={w} h={h} label="DEMUX" sublabel="1:4" />;
      case 'DEMUX8':    return <BoxShape w={w} h={h} label="DEMUX" sublabel="1:8" />;
      case 'DEMUX16':   return <BoxShape w={w} h={h} label="DEMUX" sublabel="1:16" />;
      case 'ENC42':     return <BoxShape w={w} h={h} label="ENC" sublabel="4→2" />;
      case 'ENC83':     return <BoxShape w={w} h={h} label="ENC" sublabel="8→3" />;
      case 'PRIENC42':  return <BoxShape w={w} h={h} label="PRI-ENC" sublabel="4:2" />;
      case 'PRIENC83':  return <BoxShape w={w} h={h} label="PRI-ENC" sublabel="8:3" />;
      case 'DEC24':  return <BoxShape w={w} h={h} label="DEC" sublabel="2→4" />;
      case 'DEC38':  return <BoxShape w={w} h={h} label="DEC" sublabel="3→8" />;
      case 'HALFADD':return <BoxShape w={w} h={h} label="HA" sublabel="Half Add" />;
      case 'FULLADD':return <BoxShape w={w} h={h} label="FA" sublabel="Full Add" />;
      case 'HALFSUB':return <BoxShape w={w} h={h} label="HS" sublabel="Half Sub" />;
      case 'FULLSUB':return <BoxShape w={w} h={h} label="FS" sublabel="Full Sub" />;
      default: return null;
    }
  };

  return (
    <g style={{ transition: 'transform 0.08s', ...vars } as React.CSSProperties}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="var(--gs-bg1)" />
          <stop offset="100%" stopColor="var(--gs-bg2)" />
        </linearGradient>
      </defs>
      

      {/* Box outline — components with custom panels draw their own */}
      {!hasOwnPanel && (
        <rect x={1} y={1} width={w - 2} height={h - 2} rx={7}
          fill="none" stroke={bodyStroke} strokeWidth={sw} />
      )}
      {/* SEVENSEG: selection border styled as a subtle frame around panel */}
      {isSevSeg && selected && (
        <rect x={9} y={2} width={50} height={71} rx={7}
          fill="none" stroke={bodyStroke} strokeWidth={sw} />
      )}
      {/* BINCTR: selection ring around the full panel */}
      {isBinCtr && selected && (
        <rect x={1} y={1} width={w - 2} height={h - 2} rx={8}
          fill="none" stroke={bodyStroke} strokeWidth={sw} />
      )}
      {/* Queue: selection ring around the full panel */}
      {isQueue && selected && (
        <rect x={1} y={1} width={w - 2} height={h - 2} rx={8}
          fill="none" stroke={bodyStroke} strokeWidth={sw} />
      )}

      {renderBody()}

      {/* Selection glow ring — animated pulse */}
      {selected && (
        <rect x={-4} y={-4} width={w + 8} height={h + 8} rx={10}
          fill="none" stroke="#3B82F6" strokeWidth={1.2}
          strokeDasharray="6 3" opacity={0.5}
          className="selection-ring"
          style={{ filter: 'drop-shadow(0 0 4px rgba(59,130,246,0.3))' }}
        />
      )}

      <PinCircles
        type={type} pinValues={pinValues}
        isSimulating={isSimulating} hovered={hovered}
      />
    </g>
  );
};

// ── Sidebar preview (compact) ─────────────────────────────────

export function GatePreview({ type }: { type: ComponentType }) {
  const def = COMPONENT_DEFS[type];
  const scale = Math.min(36 / def.width, 28 / def.height, 0.9);
  const vw = def.width * scale;
  const vh = def.height * scale;
  return (
    <svg
      width={vw} height={vh}
      viewBox={`0 0 ${def.width} ${def.height}`}
      style={{ display: 'block', overflow: 'visible' }}
    >
      <GateSymbol
        type={type} width={def.width} height={def.height}
        selected={false} isSimulating={false}
        pinValues={{}} hovered={false} forceDark={true}
      />
    </svg>
  );
}
