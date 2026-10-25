import React, { useState, useEffect, useRef, useMemo } from 'react';
import { COMPONENT_DEFS } from '../engine/componentDefinitions';
import { getCompatibleReplacements, getFamilyReplacements } from '../engine/componentReplace';
import { GatePreview } from './GateSymbol';
import type { ComponentType } from '../types';

interface ReplacePickerProps {
  sourceType: ComponentType;
  /** Screen coordinates for positioning */
  anchorX: number;
  anchorY: number;
  onSelect: (newType: ComponentType) => void;
  onCancel: () => void;
  /** Number of components being replaced (for multi-select header). Defaults to 1. */
  count?: number;
  /** Family label to show in header when replacing multiple (e.g. "Logic Gates") */
  familyLabel?: string;
}

export const ReplacePicker: React.FC<ReplacePickerProps> = ({
  sourceType, anchorX, anchorY, onSelect, onCancel, count = 1, familyLabel,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const replacements = useMemo(
    () => count > 1 ? getFamilyReplacements(sourceType) : getCompatibleReplacements(sourceType),
    [sourceType, count],
  );

  const filtered = useMemo(() => {
    if (!search.trim()) return replacements;
    const q = search.toLowerCase();
    return replacements.filter(t => {
      const def = COMPONENT_DEFS[t];
      return def.label.toLowerCase().includes(q) || t.toLowerCase().includes(q);
    });
  }, [replacements, search]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [search]);

  // Focus the input on mount
  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  // Close on Escape or click-outside
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onCancel(); }
    };
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onCancel();
    };
    window.addEventListener('keydown', handleKey, true);
    window.addEventListener('pointerdown', handleClick, true);
    return () => {
      window.removeEventListener('keydown', handleKey, true);
      window.removeEventListener('pointerdown', handleClick, true);
    };
  }, [onCancel]);

  // Clamp to viewport bounds
  const style: React.CSSProperties = useMemo(() => {
    const w = 260, maxH = 340;
    const margin = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Horizontal: center on anchor, then clamp
    let x = anchorX - w / 2;
    if (x + w > vw - margin) x = vw - w - margin;
    if (x < margin) x = margin;

    // Vertical: prefer below anchor, flip above if needed, then clamp
    let y = anchorY + 8;
    if (y + maxH > vh - margin) {
      // Try above
      y = anchorY - maxH - 8;
    }
    // Final safety clamp so it never goes off-screen
    if (y + maxH > vh - margin) y = vh - maxH - margin;
    if (y < margin) y = margin;

    return {
      position: 'fixed' as const,
      left: x, top: y,
      width: w,
      maxHeight: maxH,
      zIndex: 10000,
    };
  }, [anchorX, anchorY]);

  const sourceDef = COMPONENT_DEFS[sourceType];

  if (replacements.length === 0) {
    // No compatible replacements — shouldn't happen, but be safe
    return null;
  }

  return (
    <div
      ref={ref}
      style={style}
      onPointerDown={e => e.stopPropagation()}
      onClick={e => e.stopPropagation()}
    >
      <div style={{
        background: 'var(--panel)',
        border: '1px solid var(--border2)',
        borderRadius: 'var(--radius-sm)',
        boxShadow: 'var(--shadow-lg)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        maxHeight: 'inherit',
      }}>
        {/* Header */}
        <div style={{
          padding: '10px 12px 6px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}>
          <svg width={14} height={14} viewBox="0 0 16 16" fill="none" stroke="var(--accent)" strokeWidth={1.5}>
            <path d="M2 8h4l2-4 2 8 2-4h4" />
          </svg>
          <span style={{
            fontSize: 11, fontWeight: 700, color: 'var(--text)',
            letterSpacing: '0.02em',
          }}>
            {count > 1 ? `Replace ${count} ${familyLabel ?? 'Components'}` : `Replace ${sourceDef.label}`}
          </span>
          <span style={{
            marginLeft: 'auto',
            fontSize: 9,
            color: 'var(--text-muted)',
            background: 'var(--panel2)',
            padding: '2px 6px',
            borderRadius: 4,
          }}>
            Shift+R
          </span>
        </div>

        {/* Search */}
        <div style={{ padding: '6px 10px' }}>
          <input
            ref={inputRef}
            type="text"
            placeholder="Search..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => {
              e.stopPropagation();
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(i => Math.min(i + 1, filtered.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(i => Math.max(i - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                if (filtered[selectedIndex]) {
                  onSelect(filtered[selectedIndex]);
                }
              }
            }}
            style={{
              width: '100%',
              padding: '6px 10px',
              background: 'var(--panel2)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              fontSize: 11,
              color: 'var(--text)',
              outline: 'none',
              fontFamily: 'Inter, sans-serif',
            }}
          />
        </div>

        {/* Options list */}
        <div style={{
          overflowY: 'auto',
          flex: 1,
          padding: '2px 6px 6px',
        }}>
          {filtered.length === 0 && (
            <div style={{
              padding: '16px 10px',
              textAlign: 'center',
              fontSize: 11,
              color: 'var(--text-muted)',
            }}>
              No compatible components
            </div>
          )}
          {filtered.map((type, idx) => {
            const def = COMPONENT_DEFS[type];
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={type}
                onClick={() => onSelect(type)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  width: '100%',
                  padding: '7px 10px',
                  background: isSelected ? 'var(--panel2)' : 'transparent',
                  border: isSelected ? '1px solid var(--border)' : '1px solid transparent',
                  borderRadius: 6,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background 0.12s',
                  color: 'var(--text)',
                }}
                onMouseEnter={() => setSelectedIndex(idx)}
              >
                {/* Mini preview */}
                <div style={{
                  width: 32, height: 24,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <GatePreview type={type} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{
                    fontSize: 11, fontWeight: 600,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {def.label}
                  </div>
                  <div style={{
                    fontSize: 9, color: 'var(--text-muted)',
                    fontFamily: 'var(--mono)',
                  }}>
                    {def.pins.length} pins
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
