import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';

interface AuthPortalProps {
  onExploreGuest: () => void;
}

export function AuthPortal({ onExploreGuest }: AuthPortalProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendingEmail, setResendingEmail] = useState('');
  
  const { login, signUp, resendVerification } = useAuthStore();

  // Parse URL hash for Supabase error redirects (e.g. expired verification links)
  useEffect(() => {
    const hash = window.location.hash;
    if (hash && hash.includes('error')) {
      const params = new URLSearchParams(hash.substring(1));
      const errorCode = params.get('error_code');
      const errorDesc = params.get('error_description');
      
      if (errorCode === 'otp_expired') {
        setErrorMsg('Your verification link has expired. Please enter your email below and click "Resend Verification Email" to get a new link.');
      } else if (errorDesc) {
        setErrorMsg(errorDesc.replace(/\+/g, ' '));
      }
      // Clean the URL hash so it doesn't persist on refresh
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  const handleResendVerification = async () => {
    if (!email) {
      setErrorMsg('Please enter your email address first, then click resend.');
      return;
    }
    setResendingEmail(email);
    setErrorMsg('');
    const { error } = await resendVerification(email);
    if (error) {
      setErrorMsg(error.message);
      setResendingEmail('');
    } else {
      setSuccessMsg('A new verification link has been sent!');
      setResendingEmail('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email || !password) {
      setErrorMsg('Please fill in all fields.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);

    if (isSignUp) {
      if (!username || !username.trim()) {
        setErrorMsg('Please enter a username.');
        setIsSubmitting(false);
        return;
      }
      const nameRegex = /^[A-Za-z ]+$/;
      if (!nameRegex.test(username)) {
        setErrorMsg('Username can only contain letters and spaces (no emojis, numbers, or special characters).');
        setIsSubmitting(false);
        return;
      }
      const { error } = await signUp(email, password, username.trim());
      if (error) {
        setErrorMsg(error.message);
      } else {
        setSuccessMsg('Account created! Please check your email for a confirmation link.');
      }
    } else {
      const { error } = await login(email, password);
      if (error) {
        // Show a more helpful message for "Email not confirmed" with a resend option
        if (error.message?.toLowerCase().includes('email not confirmed')) {
          setErrorMsg('EMAIL_NOT_CONFIRMED');
        } else {
          setErrorMsg(error.message);
        }
      }
    }

    setIsSubmitting(false);
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: '#030712',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 2000, overflow: 'hidden',
    }}>
      {/* Glow Effects */}
      <div style={{
        position: 'absolute', width: 450, height: 450, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)',
        top: '10%', left: '15%', filter: 'blur(40px)', pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', width: 450, height: 450, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)',
        bottom: '10%', right: '15%', filter: 'blur(40px)', pointerEvents: 'none',
      }} />

      {/* Main Container Card */}
      <div style={{
        background: 'rgba(15, 23, 42, 0.4)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        borderRadius: 24, padding: '40px 48px', width: 440, maxWidth: '90%',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
        display: 'flex', flexDirection: 'column', gap: 28,
        color: '#FFFFFF', position: 'relative', zIndex: 10,
        animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
      }}>
        {successMsg ? (
          /* Check Email Success Screen */
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, textAlign: 'center', animation: 'fadeIn 0.3s ease-out' }}>
            {/* Header with Mailbox Icon */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 72, height: 72, borderRadius: '50%',
              background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.2)',
              fontSize: 32, boxShadow: '0 8px 24px rgba(139, 92, 246, 0.15)',
            }}>
              📧
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: '#A78BFA' }}>Verify Your Email</h2>
              <p style={{ fontSize: 13, color: '#94A3B8', lineHeight: 1.6, margin: 0 }}>
                We've sent a verification link to your email address:
                <strong style={{ color: '#F1F5F9', display: 'block', margin: '6px 0' }}>{email || resendingEmail}</strong>
                Please open your <strong>Gmail</strong> or email inbox and click the verification link to activate your account.
              </p>
            </div>
            
            <div style={{
              padding: '12px 16px', borderRadius: 12,
              background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.18)',
              color: '#93C5FD', fontSize: 12, fontWeight: 500, lineHeight: 1.5,
            }}>
              ℹ️ Once verified, you will be redirected to <strong style={{ color: '#FFFFFF' }}>schematic-lab.vercel.app</strong> to load your editor automatically.
            </div>

            <button
              onClick={() => { setSuccessMsg(''); setIsSignUp(false); }}
              style={{
                width: '100%', padding: '12px', borderRadius: 10, border: 'none',
                background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF',
                fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                marginTop: 10,
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
            >
              Back to Sign In
            </button>
          </div>
        ) : (
          /* Normal Sign In / Sign Up Form */
          <>
            {/* Header with Logo */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <img src="/images/logo.png" alt="SchematicLab Logo" style={{ width: 64, height: 64, objectFit: 'contain' }} />
              <h1 style={{
                fontSize: 28, fontWeight: 800, margin: 0, letterSpacing: '-0.02em',
                background: 'linear-gradient(135deg, #C084FC, #60A5FA)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              }}>
                Schematic<span style={{ fontWeight: 500 }}>Lab</span>
              </h1>
              <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 4, marginBottom: 0, textAlign: 'center', lineHeight: 1.5 }}>
                {isSignUp ? 'Create a free account to save your schematics and access them anywhere' : 'Sign in to access your saved logic design schematics'}
              </p>
            </div>

            {/* Tab Selection */}
            <div style={{
              display: 'flex', background: 'rgba(30, 41, 59, 0.5)', borderRadius: 12,
              padding: 4, border: '1px solid rgba(255, 255, 255, 0.05)',
            }}>
              <button
                onClick={() => { setIsSignUp(false); setErrorMsg(''); setSuccessMsg(''); }}
                style={{
                  flex: 1, padding: '10px 0', borderRadius: 8, border: 'none',
                  background: !isSignUp ? 'rgba(255,255,255,0.08)' : 'transparent',
                  color: !isSignUp ? '#FFFFFF' : '#94A3B8',
                  fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                }}
              >
                Sign In
              </button>
              <button
                onClick={() => { setIsSignUp(true); setErrorMsg(''); setSuccessMsg(''); }}
                style={{
                  flex: 1, padding: '10px 0', borderRadius: 8, border: 'none',
                  background: isSignUp ? 'rgba(255,255,255,0.08)' : 'transparent',
                  color: isSignUp ? '#FFFFFF' : '#94A3B8',
                  fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                }}
              >
                Create Account
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {isSignUp && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label htmlFor="portal-username" style={{ fontSize: 12, fontWeight: 600, color: '#64748B', letterSpacing: '0.05em' }}>USER NAME</label>
                  <input
                    id="portal-username"
                    type="text"
                    placeholder="e.g. Nikhil Prince"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    style={{
                      padding: '12px 16px', borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.3)', border: '1px solid rgba(255,255,255,0.08)',
                      color: '#FFFFFF', fontSize: 14, outline: 'none', transition: 'all 0.2s',
                    }}
                    onFocus={e => {
                      e.currentTarget.style.borderColor = '#A78BFA';
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(167, 139, 250, 0.15)';
                    }}
                    onBlur={e => {
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="portal-email" style={{ fontSize: 12, fontWeight: 600, color: '#64748B', letterSpacing: '0.05em' }}>EMAIL ADDRESS</label>
                <input
                  id="portal-email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  style={{
                    padding: '12px 16px', borderRadius: 10,
                    background: 'rgba(15, 23, 42, 0.3)', border: '1px solid rgba(255,255,255,0.08)',
                    color: '#FFFFFF', fontSize: 14, outline: 'none', transition: 'all 0.2s',
                  }}
                  onFocus={e => {
                    e.currentTarget.style.borderColor = '#A78BFA';
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(167, 139, 250, 0.15)';
                  }}
                  onBlur={e => {
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="portal-password" style={{ fontSize: 12, fontWeight: 600, color: '#64748B', letterSpacing: '0.05em' }}>PASSWORD</label>
                <input
                  id="portal-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={{
                    padding: '12px 16px', borderRadius: 10,
                    background: 'rgba(15, 23, 42, 0.3)', border: '1px solid rgba(255,255,255,0.08)',
                    color: '#FFFFFF', fontSize: 14, outline: 'none', transition: 'all 0.2s',
                  }}
                  onFocus={e => {
                    e.currentTarget.style.borderColor = '#A78BFA';
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(167, 139, 250, 0.15)';
                  }}
                  onBlur={e => {
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* Error Display */}
              {errorMsg && errorMsg !== 'EMAIL_NOT_CONFIRMED' && (
                <div style={{
                  padding: '10px 14px', borderRadius: 8,
                  background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.18)',
                  color: '#FCA5A5', fontSize: 12.5, fontWeight: 500, lineHeight: 1.4,
                }}>
                  {errorMsg}
                </div>
              )}

              {/* Special "Email not confirmed" error with resend button */}
              {errorMsg === 'EMAIL_NOT_CONFIRMED' && (
                <div style={{
                  padding: '14px 16px', borderRadius: 10,
                  background: 'rgba(251, 191, 36, 0.06)', border: '1px solid rgba(251, 191, 36, 0.18)',
                  color: '#FCD34D', fontSize: 12.5, fontWeight: 500, lineHeight: 1.6,
                  display: 'flex', flexDirection: 'column', gap: 10,
                }}>
                  <span>⚠️ Your email hasn't been verified yet. Check your inbox for the confirmation link, or request a new one below.</span>
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={!!resendingEmail}
                    style={{
                      padding: '8px 14px', borderRadius: 8, border: 'none',
                      background: 'rgba(251, 191, 36, 0.15)', color: '#FCD34D',
                      fontSize: 12, fontWeight: 700, cursor: resendingEmail ? 'not-allowed' : 'pointer',
                      transition: 'all 0.2s', opacity: resendingEmail ? 0.6 : 1,
                    }}
                  >
                    {resendingEmail ? 'Sending...' : '📧 Resend Verification Email'}
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  padding: '14px', borderRadius: 10, border: 'none',
                  background: 'linear-gradient(135deg, #8B5CF6, #3B82F6)',
                  color: '#FFFFFF', fontSize: 14, fontWeight: 700,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s',
                  opacity: isSubmitting ? 0.7 : 1,
                  marginTop: 10,
                  boxShadow: '0 4px 14px rgba(139, 92, 246, 0.3)',
                }}
                onMouseEnter={e => {
                  if (!isSubmitting) {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(139, 92, 246, 0.4)';
                  }
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(139, 92, 246, 0.3)';
                }}
              >
                {isSubmitting ? 'Processing...' : isSignUp ? 'Create Free Account' : 'Sign In'}
              </button>
            </form>

            {/* Guest Option */}
            <div style={{ textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 20 }}>
              <span
                onClick={onExploreGuest}
                style={{
                  color: '#94A3B8', fontSize: 12, cursor: 'pointer', transition: 'color 0.2s',
                  textDecoration: 'underline', textUnderlineOffset: '4px',
                }}
                onMouseEnter={e => e.currentTarget.style.color = '#FFFFFF'}
                onMouseLeave={e => e.currentTarget.style.color = '#94A3B8'}
              >
                Explore Editor as Guest
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
