import React, { useState, useEffect, useCallback } from 'react';

interface TourStep {
  targetId: string;
  title: string;
  description: string;
  icon: string;
  accent: string;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'auto';
}

const TOUR_STEPS: TourStep[] = [
  {
    targetId: 'tour-sidebar',
    title: 'Components Section',
    description: 'Drag logic gates, switches, LEDs, clocks, flip-flops, and counters from here onto the canvas.',
    icon: '🧩',
    accent: '#3B82F6',
    position: 'right',
  },
  {
    targetId: 'tour-canvas',
    title: 'Schematic Canvas',
    description: 'This is your workspace. Place components, click output pins to start wiring, and Alt+click to branch wires. Scroll to zoom and hold Space to pan.',
    icon: '🎨',
    accent: '#F59E0B',
    position: 'auto',
  },
  {
    targetId: 'tour-properties',
    title: 'Properties Section',
    description: 'Select any placed component to configure its settings — rename signals, change clock frequency, or view live pin voltage states.',
    icon: '⚙️',
    accent: '#C084FC',
    position: 'left',
  },
  {
    targetId: 'tour-tools',
    title: 'Probe & Text Tools',
    description: 'Switch to Probe mode (P) to inspect wire waveforms over time. Use Text mode (T) to place floating annotations with custom colors.',
    icon: '🔬',
    accent: '#60A5FA',
    position: 'bottom',
  },
  {
    targetId: 'tour-file',
    title: 'Save & Export',
    description: 'Save your design to local JSON, load existing schematics, sync to cloud, or export high-resolution PNG images.',
    icon: '💾',
    accent: '#86EFAC',
    position: 'bottom',
  },
  {
    targetId: 'tour-tidy',
    title: 'Tidy & Clear',
    description: 'Click Tidy to automatically organize your circuit by logic depth (inputs left, outputs right). Clear lets you start fresh.',
    icon: '✨',
    accent: '#FCD34D',
    position: 'bottom',
  },
  {
    targetId: 'tour-run-btn',
    title: 'Run Simulation',
    description: 'Click Run to start real-time logic simulation. Watch signals flow through gates and drive outputs instantly.',
    icon: '▶️',
    accent: '#10B981',
    position: 'bottom',
  },
  {
    targetId: 'tour-theme-toggle',
    title: 'Light & Dark Mode',
    description: 'Toggle between sleek Dark Mode and high-contrast Light Mode anytime with a single click.',
    icon: '🌓',
    accent: '#A855F7',
    position: 'bottom',
  },
  {
    targetId: 'tour-notification-bell',
    title: 'Notifications',
    description: 'Check broadcasted messages and updates. Unread notifications show a badge — click to view and dismiss.',
    icon: '🔔',
    accent: '#F472B6',
    position: 'bottom',
  },
  {
    targetId: 'tour-profile',
    title: 'User Account & Profile',
    description: 'Manage account settings, custom avatar emoji, password reset, and find the developer\'s GitHub and LinkedIn links.',
    icon: '👤',
    accent: '#34D399',
    position: 'bottom',
  },
];

interface TooltipPos {
  top: number;
  left: number;
  arrowSide: 'top' | 'bottom' | 'left' | 'right';
}

function computeTooltipPosition(
  rect: DOMRect,
  position: string,
  tooltipW: number,
  tooltipH: number,
): TooltipPos {
  const gap = 16;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // Auto-detect best position
  let pos = position;
  if (pos === 'auto') {
    const spaceRight = vw - rect.right;
    const spaceLeft = rect.left;
    const spaceBottom = vh - rect.bottom;
    const spaceTop = rect.top;

    if (spaceBottom > tooltipH + gap) pos = 'bottom';
    else if (spaceTop > tooltipH + gap) pos = 'top';
    else if (spaceRight > tooltipW + gap) pos = 'right';
    else if (spaceLeft > tooltipW + gap) pos = 'left';
    else pos = 'bottom';
  }

  let top = 0, left = 0;
  let arrowSide: TooltipPos['arrowSide'] = 'top';

  switch (pos) {
    case 'bottom':
      top = rect.bottom + gap;
      left = rect.left + rect.width / 2 - tooltipW / 2;
      arrowSide = 'top';
      break;
    case 'top':
      top = rect.top - tooltipH - gap;
      left = rect.left + rect.width / 2 - tooltipW / 2;
      arrowSide = 'bottom';
      break;
    case 'right':
      top = rect.top + rect.height / 2 - tooltipH / 2;
      left = rect.right + gap;
      arrowSide = 'left';
      break;
    case 'left':
      top = rect.top + rect.height / 2 - tooltipH / 2;
      left = rect.left - tooltipW - gap;
      arrowSide = 'right';
      break;
  }

  // Clamp to viewport
  left = Math.max(12, Math.min(left, vw - tooltipW - 12));
  top = Math.max(12, Math.min(top, vh - tooltipH - 12));

  return { top, left, arrowSide };
}

interface GuidedTourProps {
  onClose: () => void;
}

export function GuidedTour({ onClose }: GuidedTourProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [animating, setAnimating] = useState(false);

  const step = TOUR_STEPS[currentStep];
  const totalSteps = TOUR_STEPS.length;

  const measureTarget = useCallback(() => {
    const el = document.getElementById(step.targetId);
    if (el) {
      setTargetRect(el.getBoundingClientRect());
    } else {
      setTargetRect(null);
    }
  }, [step.targetId]);

  useEffect(() => {
    measureTarget();
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget);
    return () => {
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget);
    };
  }, [measureTarget]);

  const goToStep = (idx: number) => {
    setAnimating(true);
    setTimeout(() => {
      setCurrentStep(idx);
      setAnimating(false);
    }, 180);
  };

  const handleNext = () => {
    if (currentStep < totalSteps - 1) goToStep(currentStep + 1);
    else onClose();
  };

  const handleBack = () => {
    if (currentStep > 0) goToStep(currentStep - 1);
  };

  const tooltipW = 340;
  const tooltipH = 240;
  const padding = 10;

  const tooltipPos = targetRect
    ? computeTooltipPosition(targetRect, step.position || 'auto', tooltipW, tooltipH)
    : { top: window.innerHeight / 2 - tooltipH / 2, left: window.innerWidth / 2 - tooltipW / 2, arrowSide: 'top' as const };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999 }}>
      {/* Dark overlay with spotlight cutout using SVG */}
      <svg
        width="100%" height="100%"
        style={{ position: 'absolute', inset: 0 }}
      >
        <defs>
          <mask id="tour-mask">
            <rect width="100%" height="100%" fill="white" />
            {targetRect && (
              <rect
                x={targetRect.left - padding}
                y={targetRect.top - padding}
                width={targetRect.width + padding * 2}
                height={targetRect.height + padding * 2}
                rx={12}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%" height="100%"
          fill="rgba(0,0,0,0.65)"
          mask="url(#tour-mask)"
          onClick={onClose}
          style={{ cursor: 'pointer' }}
        />
      </svg>

      {/* Spotlight border glow */}
      {targetRect && (
        <div
          style={{
            position: 'absolute',
            top: targetRect.top - padding,
            left: targetRect.left - padding,
            width: targetRect.width + padding * 2,
            height: targetRect.height + padding * 2,
            borderRadius: 12,
            border: `2px solid ${step.accent}`,
            boxShadow: `0 0 20px ${step.accent}44, 0 0 40px ${step.accent}22, inset 0 0 20px ${step.accent}11`,
            pointerEvents: 'none',
            transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        />
      )}

      {/* Tooltip card */}
      <div
        style={{
          position: 'absolute',
          top: tooltipPos.top,
          left: tooltipPos.left,
          width: tooltipW,
          background: 'var(--panel-glass, var(--panel))',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: `1px solid ${step.accent}44`,
          borderRadius: 18,
          padding: '22px 24px 18px',
          boxShadow: `var(--shadow-xl), 0 0 0 1px ${step.accent}22, var(--panel-shine)`,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          color: 'var(--text)',
          opacity: animating ? 0 : 1,
          transform: animating ? 'translateY(8px)' : 'translateY(0)',
          transition: 'opacity 0.18s ease, transform 0.18s ease',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10, flexShrink: 0,
            background: `${step.accent}18`,
            border: `1px solid ${step.accent}40`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20,
          }}>
            {step.icon}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.01em' }}>
              {step.title}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, marginTop: 2 }}>
              Step {currentStep + 1} of {totalSteps}
            </div>
          </div>
          {/* Close button */}
          <button
            onClick={onClose}
            title="Close Tutorial"
            style={{
              width: 24, height: 24, borderRadius: 6, border: 'none',
              background: 'var(--border)', color: 'var(--text-muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', fontSize: 12, transition: 'all 0.15s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(239,68,68,0.15)';
              e.currentTarget.style.color = '#F87171';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'var(--border)';
              e.currentTarget.style.color = 'var(--text-muted)';
            }}
          >
            ✕
          </button>
        </div>

        {/* Description */}
        <p style={{
          fontSize: 12.5, color: 'var(--text-dim)', lineHeight: 1.7, margin: 0, fontWeight: 450,
        }}>
          {step.description}
        </p>

        {/* Step dots */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 4, flexWrap: 'wrap' }}>
          {TOUR_STEPS.map((_, idx) => (
            <button
              key={idx}
              onClick={() => goToStep(idx)}
              style={{
                width: idx === currentStep ? 16 : 6,
                height: 6,
                borderRadius: 3,
                border: 'none',
                background: idx === currentStep
                  ? `linear-gradient(135deg, ${step.accent}, ${step.accent}CC)`
                  : 'var(--border2)',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                padding: 0,
              }}
            />
          ))}
        </div>

        {/* Navigation buttons */}
        <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
          <button
            onClick={handleBack}
            disabled={currentStep === 0}
            style={{
              flex: 1, padding: '9px 0', borderRadius: 8,
              border: '1px solid var(--border2)',
              background: currentStep === 0 ? 'transparent' : 'var(--panel2)',
              color: currentStep === 0 ? 'var(--text-muted)' : 'var(--text)',
              fontSize: 12, fontWeight: 600, cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => {
              if (currentStep > 0) {
                e.currentTarget.style.background = 'var(--border)';
              }
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = currentStep === 0 ? 'transparent' : 'var(--panel2)';
            }}
          >
            ← Back
          </button>
          <button
            onClick={handleNext}
            style={{
              flex: 1, padding: '9px 0', borderRadius: 8,
              border: 'none',
              background: currentStep === totalSteps - 1
                ? 'linear-gradient(135deg, #10B981, #059669)'
                : `linear-gradient(135deg, ${step.accent}, ${step.accent}CC)`,
              color: '#FFFFFF',
              fontSize: 12, fontWeight: 700, cursor: 'pointer',
              transition: 'all 0.15s',
              boxShadow: `0 4px 12px ${step.accent}33`,
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'none'}
          >
            {currentStep === totalSteps - 1 ? "✓ Let's Build!" : 'Next →'}
          </button>
        </div>
      </div>
    </div>
  );
}
