import React from 'react';
import { useCircuitStore } from '../store/useCircuitStore';
import { COMPONENT_DEFS } from '../engine/componentDefinitions';

export const ValidationPanel: React.FC = () => {
  const { errors, components, selectId, stopSimulation } = useCircuitStore();

  if (errors.length === 0) return null;

  return (
    <div
      className="animate-fade-in"
      style={{
        position: 'absolute',
        bottom: 20, left: '50%', transform: 'translateX(-50%)',
        maxWidth: 520, width: 'calc(100% - 200px)',
        background: 'linear-gradient(135deg, #130608, #1A0A0A)',
        border: '1px solid rgba(239,68,68,0.35)',
        borderRadius: 12,
        padding: '14px 18px',
        boxShadow: '0 8px 40px rgba(239,68,68,0.18), 0 2px 10px rgba(0,0,0,0.6)',
        zIndex: 10,
        pointerEvents: 'all',
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 22, height: 22, borderRadius: 6,
            background: 'rgba(239,68,68,0.15)',
            border: '1px solid rgba(239,68,68,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11,
          }}>
            ⚠
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#EF4444', letterSpacing: '0.06em' }}>
              SIMULATION ERRORS
            </div>
            <div style={{ fontSize: 9, color: '#7F1D1D', marginTop: 1 }}>
              {errors.length} issue{errors.length !== 1 ? 's' : ''} found · fix before running
            </div>
          </div>
        </div>
        <button
          onClick={stopSimulation}
          title="Dismiss"
          style={{
            width: 24, height: 24, borderRadius: 6,
            background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
            color: '#991B1B', fontSize: 14, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            lineHeight: 1, transition: 'all 0.15s',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'rgba(239,68,68,0.18)';
            e.currentTarget.style.color = '#EF4444';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'rgba(239,68,68,0.08)';
            e.currentTarget.style.color = '#991B1B';
          }}
        >
          ×
        </button>
      </div>

      {/* Error list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 140, overflowY: 'auto' }}>
        {errors.map((err, i) => {
          const comp = err.componentId ? components.find(c => c.id === err.componentId) : null;
          const label = comp ? COMPONENT_DEFS[comp.type].label : null;
          return (
            <div
              key={i}
              onClick={() => err.componentId && selectId(err.componentId)}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: 8,
                padding: '6px 10px', borderRadius: 7,
                background: 'rgba(239,68,68,0.06)',
                border: '1px solid rgba(239,68,68,0.12)',
                cursor: err.componentId ? 'pointer' : 'default',
                transition: 'background 0.15s, border-color 0.15s',
              }}
              onMouseEnter={e => {
                if (!err.componentId) return;
                (e.currentTarget as HTMLDivElement).style.background = 'rgba(239,68,68,0.12)';
                (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(239,68,68,0.25)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLDivElement).style.background = 'rgba(239,68,68,0.06)';
                (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(239,68,68,0.12)';
              }}
            >
              <span style={{ color: '#EF4444', fontSize: 10, flexShrink: 0, marginTop: 1 }}>✕</span>
              <span style={{ fontSize: 11, color: '#FCA5A5', lineHeight: 1.6 }}>
                {label && <strong style={{ color: '#F87171' }}>{label}: </strong>}
                {err.message}
              </span>
              {err.componentId && (
                <span style={{ fontSize: 9, color: '#7F1D1D', flexShrink: 0, marginLeft: 'auto', paddingLeft: 4, marginTop: 2 }}>
                  select →
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
