import React, { useRef } from 'react';
import { useCircuitStore } from '../store/useCircuitStore';
import { useShallow } from 'zustand/react/shallow';
import { toPng } from 'html-to-image';
import { useAuthStore } from '../store/useAuthStore';
import { ProjectListModal } from './ProjectListModal';
import { NotificationDropdown, useNotifications } from './NotificationDropdown';
import { supabase } from '../lib/supabase';

const EMOJIS = ['⚡', '🤖', '💻', '🧠', '⚙️', '🚀', '🔬', '🔌', '💾', '💡', '🛠️', '🎮'];

// Define Icons for Tool Modes
const IconCursor = () => <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor"><path d="M7 2l12 11.2-5.8.5 3.3 7.3-2.2.9-3.2-7.4-4.4 4.7z"/></svg>;
const IconWire = () => <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="5" cy="12" r="3"/><circle cx="19" cy="12" r="3"/><path d="M8 12h8"/></svg>;
const IconHand = () => <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor"><path d="M21 10.5h-2.5v-3a1.5 1.5 0 0 0-3 0v4H14v-5a1.5 1.5 0 0 0-3 0v5H9.5v-6a1.5 1.5 0 0 0-3 0v10.5A7.5 7.5 0 0 0 14 23a7.5 7.5 0 0 0 7.5-7.5v-4a1 1 0 0 0-1-1z"/></svg>;
const IconTrash = () => <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>;
const IconCamera = () => <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>;
const IconProbe = () => <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>;

// ── SVG Icon components (lightweight inline) ──────────────────

const Icon = ({ children, size = 14 }: { children: React.ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor"
    strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0 }}>
    {children}
  </svg>
);

const IconNew     = () => <Icon><rect x={3} y={2} width={10} height={12} rx={1.5} /><line x1={6} y1={6} x2={10} y2={6} /><line x1={8} y1={4} x2={8} y2={8} /></Icon>;
const IconSave    = () => <Icon><path d="M4 14h8a1.5 1.5 0 001.5-1.5V5.5L10.5 2H4A1.5 1.5 0 002.5 3.5v9A1.5 1.5 0 004 14z" /><rect x={5} y={9} width={6} height={4} rx={0.5} /><rect x={6} y={2.5} width={4} height={3} rx={0.5} /></Icon>;
const IconLoad    = () => <Icon><path d="M2.5 10V12.5A1.5 1.5 0 004 14h8a1.5 1.5 0 001.5-1.5V10" /><polyline points="5,6 8,3 11,6" /><line x1={8} y1={3} x2={8} y2={11} /></Icon>;
const IconUndo    = () => <Icon><path d="M4 7h6.5a2.5 2.5 0 010 5H9" /><polyline points="6,5 4,7 6,9" /></Icon>;
const IconRedo    = () => <Icon><path d="M12 7H5.5a2.5 2.5 0 000 5H7" /><polyline points="10,5 12,7 10,9" /></Icon>;
const IconFit     = () => <Icon><circle cx={8} cy={8} r={3} /><line x1={8} y1={2} x2={8} y2={4} /><line x1={8} y1={12} x2={8} y2={14} /><line x1={2} y1={8} x2={4} y2={8} /><line x1={12} y1={8} x2={14} y2={8} /></Icon>;
const IconTidy    = () => <Icon><rect x={2} y={3} width={5} height={4} rx={1} /><rect x={9} y={9} width={5} height={4} rx={1} /><line x1={7} y1={5} x2={9} y2={11} /></Icon>;
const IconRotate  = () => <Icon><path d="M4 12C4 7.6 7.6 4 12 4C14.5 4 16.8 5.1 18.4 6.9" /><polyline points="16,3 18.4,6.9 14.7,8.5" /><path d="M20 12C20 16.4 16.4 20 12 20C9.5 20 7.2 18.9 5.6 17.1" /></Icon>;
const IconText    = () => <Icon><line x1={3} y1={4} x2={13} y2={4} /><line x1={8} y1={4} x2={8} y2={13} /><line x1={10} y1={10} x2={14} y2={10} /><line x1={12} y1={10} x2={12} y2={13} /></Icon>;
const IconClear   = () => <Icon><line x1={4} y1={4} x2={12} y2={12} /><line x1={12} y1={4} x2={4} y2={12} /></Icon>;
const IconPlay    = () => <Icon><polygon points="5,3 13,8 5,13" fill="currentColor" stroke="none" /></Icon>;
const IconStop    = () => <Icon><rect x={4} y={4} width={8} height={8} rx={1} fill="currentColor" stroke="none" /></Icon>;
const IconClock   = () => <Icon><circle cx={8} cy={8} r={5.5} /><polyline points="8,5 8,8 10.5,9.5" /></Icon>;

// ── Tool button ───────────────────────────────────────────────

interface ToolBtnProps {
  label: string;
  title: string;
  onClick: () => void;
  variant?: 'default' | 'primary' | 'success' | 'danger' | 'warning';
  disabled?: boolean;
  icon?: React.ReactNode;
}

function ToolBtn({ label, title, onClick, variant = 'default', disabled, icon }: ToolBtnProps) {
  const isLight = document.documentElement.dataset.theme === 'light';
  const styles: Record<string, { bg: string; border: string; color: string; hoverBg: string }> = {
    default: { 
      bg: 'transparent', border: 'transparent', 
      color: isLight ? '#475569' : 'var(--text-dim)', 
      hoverBg: isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)' 
    },
    primary: { 
      bg: isLight ? 'rgba(37,99,235,0.1)' : 'rgba(59,130,246,0.10)', 
      border: 'transparent', 
      color: isLight ? '#2563EB' : '#60A5FA', 
      hoverBg: isLight ? 'rgba(37,99,235,0.2)' : 'rgba(59,130,246,0.18)' 
    },
    success: { 
      bg: isLight ? 'rgba(5,150,105,0.1)' : 'rgba(16,185,129,0.08)', 
      border: 'transparent', 
      color: isLight ? '#059669' : '#34D399', 
      hoverBg: isLight ? 'rgba(5,150,105,0.2)' : 'rgba(16,185,129,0.16)' 
    },
    danger:  { 
      bg: isLight ? 'rgba(220,38,38,0.1)' : 'rgba(239,68,68,0.08)',  
      border: 'transparent', 
      color: isLight ? '#DC2626' : '#FCA5A5', 
      hoverBg: isLight ? 'rgba(220,38,38,0.2)' : 'rgba(239,68,68,0.16)' 
    },
    warning: { 
      bg: isLight ? 'rgba(217,119,6,0.1)' : 'rgba(245,158,11,0.08)', 
      border: 'transparent', 
      color: isLight ? '#D97706' : '#FCD34D', 
      hoverBg: isLight ? 'rgba(217,119,6,0.2)' : 'rgba(245,158,11,0.16)' 
    },
  };
  const s = styles[variant];

  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '5px 10px', borderRadius: 16,
        border: `1px solid ${s.border}`,
        background: s.bg,
        fontSize: 12, fontWeight: 500,
        color: s.color,
        transition: 'all 0.15s ease',
        whiteSpace: 'nowrap' as const,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.35 : 1,
      }}
      onMouseEnter={e => {
        if (disabled) return;
        const el = e.currentTarget as HTMLElement;
        el.style.background = s.hoverBg;
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.background = s.bg;
      }}
    >
      {icon}
      {label}
    </button>
  );
}

function ToolModeBtn({ icon, label, title, active, onClick }: {
  icon: React.ReactNode; label: string; title: string;
  active: boolean; onClick: () => void;
}) {
  const isLight = document.documentElement.dataset.theme === 'light';
  
  const c = active ? (isLight ? '#2563EB' : '#3B82F6') : 'var(--text-dim)';
  const bg = active ? (isLight ? 'rgba(37,99,235,0.1)' : 'rgba(59,130,246,0.15)') : 'transparent';
  const h = active ? (isLight ? 'rgba(37,99,235,0.15)' : 'rgba(59,130,246,0.2)') : 'var(--bg-hover)';

  return (
    <button
      onClick={onClick} title={title}
      style={{
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '5px 10px', borderRadius: 16, border: active ? '1px solid rgba(59,130,246,0.3)' : '1px solid transparent', 
        background: bg,
        color: c, cursor: 'pointer', transition: 'all 0.15s',
        fontSize: 12, fontWeight: active ? 600 : 500,
      }}
      onMouseEnter={e => e.currentTarget.style.background = h}
      onMouseLeave={e => e.currentTarget.style.background = bg}
    >
      {icon}
      {label}
    </button>
  );
}

const Sep = () => (
  <div style={{
    width: 1, height: 16, margin: '0 2px', flexShrink: 0,
    background: 'var(--border)',
    alignSelf: 'center',
  }} />
);

const getInitials = (user: any) => {
  const username = user.user_metadata?.username;
  if (username) {
    const parts = username.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return username.substring(0, 2).toUpperCase();
  }
  return (user.email || 'U').substring(0, 2).toUpperCase();
};

export const Toolbar: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, logout, setGuestMode, updateAvatarEmoji } = useAuthStore();
  const [projectListModalOpen, setProjectListModalOpen] = React.useState(false);
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [customEmoji, setCustomEmoji] = React.useState('');
  const [notifOpen, setNotifOpen] = React.useState(false);
  const { notifications: notifList, unreadCount, dismiss: dismissNotif } = useNotifications(user?.id);

  React.useEffect(() => {
    if (dropdownOpen) {
      setCustomEmoji(user?.user_metadata?.avatar_emoji || '');
    }
  }, [dropdownOpen, user?.user_metadata?.avatar_emoji]);

  const {
    isSimulating, historyIndex, historyLen, toolMode, projectName,
    newProject, saveProject, loadProject,
    runSimulation, stopSimulation,
    clearWorkspace, undo, redo, resetView,
    tidyLayout, setToolMode, deleteSelected, rotateSelected,
    saveProjectToCloud, currentProjectId,
  } = useCircuitStore(useShallow(s => ({
    isSimulating: s.isSimulating,
    historyIndex: s.historyIndex,
    historyLen: s.history.length,
    toolMode: s.toolMode,
    projectName: s.projectName,
    newProject: s.newProject, saveProject: s.saveProject, loadProject: s.loadProject,
    runSimulation: s.runSimulation, stopSimulation: s.stopSimulation,
    clearWorkspace: s.clearWorkspace, undo: s.undo, redo: s.redo, resetView: s.resetView,
    tidyLayout: s.tidyLayout, setToolMode: s.setToolMode,
    deleteSelected: s.deleteSelected, rotateSelected: s.rotateSelected,
    saveProjectToCloud: s.saveProjectToCloud, currentProjectId: s.currentProjectId,
  })));

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < historyLen - 1;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => loadProject(ev.target?.result as string, file.name);
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExport = async () => {
    const node = document.getElementById('canvas-container');
    if (!node) return;
    try {
      const isLight = document.documentElement?.dataset?.theme === 'light';
      const bgColor = isLight ? '#F0F4F8' : '#04070F';
      const dataUrl = await toPng(node, {
        backgroundColor: bgColor,
        filter: (domNode: any) => {
          if (domNode && typeof domNode.getAttribute === 'function') {
            if (domNode.getAttribute('data-export-ignore') === 'true') {
              return false;
            }
          }
          return true;
        },
      });
      const link = document.createElement('a');
      link.download = `${projectName}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to export image', err);
    }
  };

  const handleSave = async () => {
    if (user) {
      const chooseCloud = window.confirm("Save to Supabase Cloud?\n\nClick OK to save to the cloud, or Cancel to download locally as a JSON file.");
      if (chooseCloud) {
        const { success, error } = await saveProjectToCloud(user.id);
        if (success) {
          alert("Project successfully saved to the cloud!");
        } else {
          alert(`Failed to save to cloud: ${error || 'Unknown error'}`);
        }
        return;
      }
    }
    saveProject();
  };

  const handleResetPassword = async () => {
    if (!user?.email) return;
    if (!supabase) {
      alert("Database client not initialized.");
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      alert("Password reset email sent! Please check your inbox.");
    } catch (err: any) {
      alert(`Failed to send reset email: ${err.message}`);
    }
  };

  const BtnGroup = ({ children }: { children: React.ReactNode }) => (
    <div style={{
      display: 'flex', background: 'var(--panel2)', borderRadius: 20,
      padding: 4, gap: 4, border: '1px solid var(--border)',
    }}>
      {children}
    </div>
  );

  return (
    <header id="tour-toolbar" className="floating-panel" style={{
      height: 56, minHeight: 56,
      flexDirection: 'row', alignItems: 'center',
      padding: '0 16px', gap: 16,
      flexShrink: 0,
      position: 'relative',
      zIndex: 100,
      overflow: 'visible',
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingRight: 8, flexShrink: 0 }}>
        <img src="/images/logo.png" alt="SchematicLab logo" style={{ width: 28, height: 28, objectFit: 'contain' }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', letterSpacing: '0.01em', lineHeight: 1.2 }}>
            Schematic<span style={{ color: '#8B5CF6' }}>Lab</span>
          </span>
          <span style={{
            fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.01em',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 100,
          }}>
            {projectName}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 12, overflowX: 'auto', overflowY: 'hidden', scrollbarWidth: 'none' }}>
        <div id="tour-tools">
          <BtnGroup>
            <ToolModeBtn label="Probe" title="Logic Probe (P)" icon={<IconProbe />} active={toolMode === 'PROBE'} onClick={() => setToolMode('PROBE')} />
            <ToolModeBtn label="Text" title="Add Text Annotation (T)" icon={<IconText />} active={toolMode === 'TEXT'} onClick={() => setToolMode(toolMode === 'TEXT' ? 'SELECT' : 'TEXT')} />
            <Sep />
            <ToolBtn label="Rotate" title="Rotate Selection 90° CW (R)" icon={<IconRotate />} onClick={rotateSelected} />
            <ToolBtn label="Del" title="Delete Selection (Del)" icon={<IconTrash />} variant="danger" onClick={deleteSelected} />
          </BtnGroup>
        </div>
        
        <Sep />

        {/* File */}
        <div id="tour-file">
          <BtnGroup>
            <ToolBtn label="New" title="New project" icon={<IconNew />} onClick={() => { if (window.confirm('New project? Unsaved work will be lost.')) newProject(); }} />
            <ToolBtn label="Save" title="Save project" icon={<IconSave />} onClick={handleSave} />
            <ToolBtn label="Load" title="Load .json" icon={<IconLoad />} onClick={() => fileInputRef.current?.click()} />
            {user && (
              <ToolBtn
                label="My Cloud"
                title="Manage cloud projects"
                icon={
                  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 10h-.01M17 14h.01M13 14h.01M12 10h.01M11 14h.01M16 10h.01M20 12.58A5 5 0 0 1 18 22H6a5 5 0 0 1-4-8 5 5 0 0 1 8-5 5 5 0 0 1 10 3.58z"></path>
                  </svg>
                }
                onClick={() => setProjectListModalOpen(true)}
              />
            )}
            <ToolBtn label="Export" title="Export as PNG" icon={<IconCamera />} onClick={handleExport} />
          </BtnGroup>
        </div>

        <Sep />

        {/* View */}
        <div id="tour-tidy">
          <BtnGroup>
            <ToolBtn label="Undo" title="Ctrl+Z" icon={<IconUndo />} onClick={undo} disabled={!canUndo} />
            <ToolBtn label="Redo" title="Ctrl+Y" icon={<IconRedo />} onClick={redo} disabled={!canRedo} />
            <Sep />
            <ToolBtn label="Tidy" title="Auto-arrange by logic depth" icon={<IconTidy />} onClick={tidyLayout} />
            <ToolBtn label="Clear" title="Clear workspace" icon={<IconClear />} onClick={() => { if (window.confirm('Clear all components and wires?')) clearWorkspace(); }} variant="warning" />
          </BtnGroup>
        </div>

        <Sep />

        {/* Simulation */}
        {!isSimulating ? (
          <button id="tour-run-btn" onClick={runSimulation} style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '6px 18px', borderRadius: 20, border: 'none',
            background: 'linear-gradient(135deg, #8B5CF6, #3B82F6)',
            color: '#FFFFFF', fontSize: 13, fontWeight: 600,
            cursor: 'pointer', boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3)',
            transition: 'transform 0.1s, box-shadow 0.15s',
          }} onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
             onMouseLeave={e => e.currentTarget.style.transform = 'none'}>
            <IconPlay /> Run
          </button>
        ) : (
          <BtnGroup>
            <ToolBtn label="Stop" title="Stop simulation" icon={<IconStop />} variant="danger" onClick={stopSimulation} />
          </BtnGroup>
        )}
      </div>

      {/* Right controls */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexShrink: 0, position: 'relative' }}>
        {/* Notification Bell */}
        {user && (
          <div id="tour-notification-bell" style={{ position: 'relative' }}>
            <button
              onClick={() => { setNotifOpen(!notifOpen); setDropdownOpen(false); }}
              title="Notifications"
              style={{
                width: 28, height: 28, borderRadius: '50%',
                background: notifOpen ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
                border: '1px solid var(--border2)',
                color: notifOpen ? '#8B5CF6' : 'var(--text-dim)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', transition: 'all 0.15s', position: 'relative',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.3)';
                e.currentTarget.style.color = '#8B5CF6';
              }}
              onMouseLeave={e => {
                if (!notifOpen) {
                  e.currentTarget.style.borderColor = 'var(--border2)';
                  e.currentTarget.style.color = 'var(--text-dim)';
                }
              }}
            >
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </button>
            {/* Unread Badge */}
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: -4, right: -4,
                background: 'linear-gradient(135deg, #EF4444, #DC2626)',
                color: '#FFFFFF', fontSize: 9, fontWeight: 800,
                minWidth: 16, height: 16, borderRadius: 8,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '0 4px', boxShadow: '0 2px 6px rgba(239, 68, 68, 0.4)',
                border: '2px solid var(--panel)',
                pointerEvents: 'none',
              }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
            <NotificationDropdown
              userId={user.id}
              isOpen={notifOpen}
              onClose={() => setNotifOpen(false)}
              unreadCount={unreadCount}
              notifications={notifList}
              onDismiss={dismissNotif}
            />
          </div>
        )}

        {/* User Account controls */}
        {user ? (
          <div id="tour-profile" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* User Initials/Emoji Badge */}
            <button
              onClick={() => { setDropdownOpen(!dropdownOpen); setNotifOpen(false); }}
              title={`Logged in as ${user.email}. Click to toggle account menu.`}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: 28, height: 28, borderRadius: '50%',
                background: 'linear-gradient(135deg, #8B5CF6, #3B82F6)',
                color: '#FFFFFF', border: 'none', cursor: 'pointer',
                fontSize: user.user_metadata?.avatar_emoji ? 14 : 11,
                fontWeight: 700,
                boxShadow: '0 2px 8px rgba(139, 92, 246, 0.2)',
                transition: 'transform 0.1s',
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              {user.user_metadata?.avatar_emoji ? (
                <span>{user.user_metadata.avatar_emoji}</span>
              ) : (
                getInitials(user)
              )}
            </button>
          </div>
        ) : (
          <button
            onClick={() => setGuestMode(false)}
            style={{
              padding: '5px 12px', borderRadius: 12, border: '1px solid var(--border2)',
              background: 'transparent', color: 'var(--text-dim)', fontSize: 11, fontWeight: 600,
              cursor: 'pointer', transition: 'all 0.15s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(139, 92, 246, 0.08)';
              e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.3)';
              e.currentTarget.style.color = '#8B5CF6';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.borderColor = 'var(--border2)';
              e.currentTarget.style.color = 'var(--text-dim)';
            }}
          >
            Sign In
          </button>
        )}

        <button
          id="tour-theme-toggle"
          title="Toggle Light/Dark Theme"
          onClick={() => {
            const isLight = document.documentElement.dataset.theme === 'light';
            document.documentElement.dataset.theme = isLight ? 'dark' : 'light';
            useCircuitStore.setState({});
          }}
          style={{
            width: 28, height: 28, borderRadius: '50%',
            background: 'transparent', border: '1px solid var(--border2)',
            color: 'var(--text-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}>
          {document.documentElement.dataset.theme === 'light' ? (
            <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
          ) : (
            <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx={12} cy={12} r={5}/><line x1={12} y1={1} x2={12} y2={3}/><line x1={12} y1={21} x2={12} y2={23}/><line x1={4.22} y1={4.22} x2={5.64} y2={5.64}/><line x1={18.36} y1={18.36} x2={19.78} y2={19.78}/><line x1={1} y1={12} x2={3} y2={12}/><line x1={21} y1={12} x2={23} y2={12}/><line x1={4.22} y1={19.78} x2={5.64} y2={18.36}/><line x1={18.36} y1={5.64} x2={19.78} y2={4.22}/></svg>
          )}
        </button>

        {/* Dropdown Menu */}
        {user && dropdownOpen && (() => {
          const trimmedEmoji = customEmoji.trim();
          const isEmojiValid = trimmedEmoji.length === 0 || Array.from(trimmedEmoji).length === 1;

          const handleSaveEmoji = async () => {
            if (!isEmojiValid) return;
            const { error } = await updateAvatarEmoji(trimmedEmoji);
            if (error) {
              alert(`Failed to save profile icon: ${error.message}`);
            } else {
              alert("Profile icon updated successfully!");
            }
          };

          return (
            <>
              {/* Backdrop click-away helper */}
              <div
                onClick={() => setDropdownOpen(false)}
                style={{
                  position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                  zIndex: 998, background: 'transparent',
                }}
              />

              {/* Dropdown Card */}
              <div style={{
                position: 'absolute', top: 38, right: 0, width: 260,
                background: 'var(--panel)',
                backdropFilter: 'blur(12px)',
                border: '1px solid var(--border)',
                borderRadius: 16, padding: 18,
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(139, 92, 246, 0.1)',
                display: 'flex', flexDirection: 'column', gap: 14,
                zIndex: 999, color: 'var(--text)',
              }}>
                {/* Profile Header */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, margin: '4px 0' }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    width: 52, height: 52, borderRadius: '50%',
                    background: 'linear-gradient(135deg, #8B5CF6, #3B82F6)',
                    color: '#FFFFFF', fontSize: user.user_metadata?.avatar_emoji ? 22 : 16,
                    fontWeight: 700,
                    boxShadow: '0 4px 14px rgba(139, 92, 246, 0.3)',
                  }}>
                    {user.user_metadata?.avatar_emoji ? (
                      <span>{user.user_metadata.avatar_emoji}</span>
                    ) : (
                      getInitials(user)
                    )}
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', textAlign: 'center' }}>
                    {user.user_metadata?.username || 'User'}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', wordBreak: 'break-all' }}>
                    {user.email}
                  </span>
                </div>

                <div style={{ height: 1, background: 'var(--border)' }} />

                {/* Custom Emoji Input */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>CUSTOM PROFILE ICON (EMOJI)</span>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      type="text"
                      maxLength={4}
                      value={customEmoji}
                      onChange={e => setCustomEmoji(e.target.value)}
                      placeholder="e.g. 🤖"
                      style={{
                        width: 48, height: 36, borderRadius: 10, textAlign: 'center',
                        background: 'rgba(15, 23, 42, 0.4)', border: '1px solid var(--border2)',
                        color: 'var(--text)', fontSize: 16, outline: 'none', transition: 'border-color 0.2s',
                      }}
                      onFocus={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                      onBlur={e => e.currentTarget.style.borderColor = 'var(--border2)'}
                    />
                    <button
                      onClick={handleSaveEmoji}
                      disabled={!isEmojiValid}
                      style={{
                        flex: 1, height: 36, borderRadius: 10, border: 'none',
                        background: isEmojiValid ? 'linear-gradient(135deg, #8B5CF6, #3B82F6)' : 'var(--panel2)',
                        color: isEmojiValid ? '#FFFFFF' : 'var(--text-muted)',
                        fontSize: 12, fontWeight: 600, cursor: isEmojiValid ? 'pointer' : 'not-allowed',
                        transition: 'all 0.2s',
                        boxShadow: isEmojiValid ? '0 4px 12px rgba(139, 92, 246, 0.25)' : 'none',
                      }}
                    >
                      Save Icon
                    </button>
                  </div>
                  {!isEmojiValid && customEmoji.length > 0 && (
                    <span style={{ fontSize: 9, color: '#F87171', textAlign: 'center' }}>Enter an emoji</span>
                  )}
                </div>

                <div style={{ height: 1, background: 'var(--border)' }} />

                {/* Premium Action Tiles */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      setProjectListModalOpen(true);
                    }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
                      background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border2)',
                      color: 'var(--text-dim)', borderRadius: 10, textAlign: 'left',
                      cursor: 'pointer', transition: 'all 0.15s', width: '100%',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = 'var(--border)';
                      e.currentTarget.style.transform = 'translateX(2px)';
                      e.currentTarget.style.color = 'var(--text)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.color = 'var(--text-dim)';
                    }}
                  >
                    <span style={{ fontSize: 14 }}>📁</span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <span style={{ fontSize: 11, fontWeight: 600 }}>My Cloud Saves</span>
                      <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>Manage cloud schematic files</span>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      handleResetPassword();
                    }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
                      background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border2)',
                      color: 'var(--text-dim)', borderRadius: 10, textAlign: 'left',
                      cursor: 'pointer', transition: 'all 0.15s', width: '100%',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = 'var(--border)';
                      e.currentTarget.style.transform = 'translateX(2px)';
                      e.currentTarget.style.color = 'var(--text)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.color = 'var(--text-dim)';
                    }}
                  >
                    <span style={{ fontSize: 14 }}>🔑</span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <span style={{ fontSize: 11, fontWeight: 600 }}>Reset Password</span>
                      <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>Send password reset link</span>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      saveProject();
                    }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
                      background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border2)',
                      color: 'var(--text-dim)', borderRadius: 10, textAlign: 'left',
                      cursor: 'pointer', transition: 'all 0.15s', width: '100%',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = 'var(--border)';
                      e.currentTarget.style.transform = 'translateX(2px)';
                      e.currentTarget.style.color = 'var(--text)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.color = 'var(--text-dim)';
                    }}
                  >
                    <span style={{ fontSize: 14 }}>📥</span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <span style={{ fontSize: 11, fontWeight: 600 }}>Export Local JSON</span>
                      <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>Backup current schematic</span>
                    </div>
                  </button>
                </div>

                <div style={{ height: 1, background: 'var(--border)' }} />

                {/* Social Links */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>CONNECT WITH ME</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                  <a
                    href="https://github.com/S-Nikhil-Prince"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      padding: '8px 10px', borderRadius: 10, textDecoration: 'none',
                      background: 'var(--border)', border: '1px solid var(--border2)',
                      color: 'var(--text)', fontSize: 11, fontWeight: 600,
                      cursor: 'pointer', transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.08)';
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)';
                      e.currentTarget.style.transform = 'translateY(-1px)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                      e.currentTarget.style.borderColor = 'var(--border2)';
                      e.currentTarget.style.transform = 'none';
                    }}
                  >
                    <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                    </svg>
                    GitHub
                  </a>
                  <a
                    href="https://www.linkedin.com/in/nikhil-prince-sodadasi/"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      padding: '8px 10px', borderRadius: 10, textDecoration: 'none',
                      background: 'rgba(10, 102, 194, 0.08)', border: '1px solid rgba(10, 102, 194, 0.2)',
                      color: '#60A5FA', fontSize: 11, fontWeight: 600,
                      cursor: 'pointer', transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = 'rgba(10, 102, 194, 0.18)';
                      e.currentTarget.style.borderColor = 'rgba(10, 102, 194, 0.35)';
                      e.currentTarget.style.transform = 'translateY(-1px)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = 'rgba(10, 102, 194, 0.08)';
                      e.currentTarget.style.borderColor = 'rgba(10, 102, 194, 0.2)';
                      e.currentTarget.style.transform = 'none';
                    }}
                  >
                    <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                    </svg>
                    LinkedIn
                  </a>
                  </div>
                </div>

                <div style={{ height: 1, background: 'var(--border)' }} />

                {/* Sign Out */}
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    if (window.confirm('Sign out of your account?')) logout();
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8, padding: '10px',
                    background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.15)',
                    color: '#FCA5A5', fontSize: 12, fontWeight: 600, borderRadius: 10,
                    cursor: 'pointer', transition: 'all 0.15s', justifyContent: 'center',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.18)';
                    e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.08)';
                    e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.15)';
                  }}
                >
                  🚪 Sign Out
                </button>
              </div>
            </>
          );
        })()}

        {/* Modals */}
        {user && (
          <ProjectListModal isOpen={projectListModalOpen} onClose={() => setProjectListModalOpen(false)} userId={user.id} />
        )}
      </div>

      <input ref={fileInputRef} type="file" accept=".json"
        style={{ display: 'none' }} onChange={handleFileChange} />
    </header>
  );
};
