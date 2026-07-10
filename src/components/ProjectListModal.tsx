import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useCircuitStore } from '../store/useCircuitStore';

interface ProjectListModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
}

interface CloudProject {
  id: string;
  name: string;
  circuit_data: any;
  updated_at: string;
}

export function ProjectListModal({ isOpen, onClose, userId }: ProjectListModalProps) {
  const [projects, setProjects] = useState<CloudProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const loadProjectFromCloud = useCircuitStore(s => s.loadProjectFromCloud);

  const fetchProjects = async () => {
    if (!supabase) {
      setErrorMsg('Database client not initialized.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('id, name, circuit_data, updated_at')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setProjects(data || []);
    } catch (err: any) {
      console.error("Failed to load projects", err);
      setErrorMsg(err.message || 'Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && userId) {
      fetchProjects();
    }
  }, [isOpen, userId]);

  if (!isOpen) return null;

  const handleLoad = (p: CloudProject) => {
    loadProjectFromCloud(p.id, p.name, p.circuit_data);
    onClose();
  };

  const handleDelete = async (e: React.MouseEvent, p: CloudProject) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete "${p.name}"?`)) return;

    if (!supabase) {
      alert('Database client not initialized.');
      return;
    }

    try {
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', p.id)
        .eq('user_id', userId);

      if (error) throw error;
      setProjects(prev => prev.filter(x => x.id !== p.id));
    } catch (err: any) {
      alert(err.message || 'Failed to delete project');
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(5, 8, 16, 0.7)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: 16, padding: 28, width: 480, maxWidth: '90%',
        boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
        display: 'flex', flexDirection: 'column', gap: 20,
        position: 'relative', color: '#FFFFFF',
      }}>
        {/* Close Button */}
        <button onClick={onClose} style={{
          position: 'absolute', top: 16, right: 16,
          background: 'none', border: 'none', color: '#94A3B8',
          fontSize: 18, cursor: 'pointer', transition: 'color 0.15s',
        }} onMouseEnter={e => e.currentTarget.style.color = '#F3F4F6'}
           onMouseLeave={e => e.currentTarget.style.color = '#94A3B8'}>
          ✕
        </button>

        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: '#F3F4F6' }}>
            My Saved Projects
          </h2>
          <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 4, marginBottom: 0 }}>
            Select a project to load onto the canvas
          </p>
        </div>

        {errorMsg && (
          <div style={{ padding: '8px 12px', borderRadius: 6, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#FCA5A5', fontSize: 12 }}>
            {errorMsg}
          </div>
        )}

        <div style={{
          maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10,
          paddingRight: 6,
        }}>
          {loading ? (
            <div style={{ textAlign: 'center', color: '#94A3B8', padding: '20px 0', fontSize: 13 }}>
              Loading projects...
            </div>
          ) : projects.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#64748B', padding: '30px 0', fontSize: 13 }}>
              No projects saved in the cloud yet
            </div>
          ) : (
            projects.map(p => (
              <div
                key={p.id}
                onClick={() => handleLoad(p)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 16px', borderRadius: 10,
                  background: 'rgba(30, 41, 59, 0.4)', border: '1px solid rgba(255,255,255,0.05)',
                  cursor: 'pointer', transition: 'all 0.15s ease',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = 'rgba(30, 41, 59, 0.7)';
                  e.currentTarget.style.borderColor = 'rgba(139,92,246,0.3)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = 'rgba(30, 41, 59, 0.4)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)';
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#F3F4F6' }}>{p.name}</span>
                  <span style={{ fontSize: 11, color: '#64748B' }}>
                    Last updated: {new Date(p.updated_at).toLocaleString()}
                  </span>
                </div>
                <button
                  onClick={(e) => handleDelete(e, p)}
                  style={{
                    background: 'none', border: 'none', color: '#EF4444',
                    padding: 8, cursor: 'pointer', borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  title="Delete project"
                >
                  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
