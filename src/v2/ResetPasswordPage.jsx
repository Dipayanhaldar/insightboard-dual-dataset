import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { playButtonClick } from './uiSound.js';

export default function ResetPasswordPage({ token = '', onDone, onRequestNewLink }) {
  const [verifyState, setVerifyState] = useState('checking'); // checking | valid | invalid | success
  const [maskedEmail, setMaskedEmail] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let active = true;
    const cleanToken = String(token || '').trim();
    if (!cleanToken) {
      setVerifyState('invalid');
      setVerifyError('Missing password reset token. Request a new reset link from the sign-in screen.');
      return undefined;
    }

    (async () => {
      try {
        const res = await fetch(`/api/auth/reset-password/verify?token=${encodeURIComponent(cleanToken)}`, {
          cache: 'no-store'
        });
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok || !data.valid) {
          setVerifyState('invalid');
          setVerifyError(data.error || 'This password reset link is invalid or has expired.');
          return;
        }
        setMaskedEmail(data.emailMasked || '');
        setVerifyState('valid');
      } catch {
        if (!active) return;
        setVerifyState('invalid');
        setVerifyError('Could not verify your reset link right now. Please try again.');
      }
    })();

    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(event) {
    event.preventDefault();
    playButtonClick();
    setSubmitError('');

    if (newPassword.length < 10 || newPassword.length > 128) {
      setSubmitError('Password must be between 10 and 128 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setSubmitError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: String(token || '').trim(),
          newPassword
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.error || 'Could not reset your password. Please request a fresh link.');
        return;
      }

      // Remove reset token from the browser URL immediately after consumption
      try {
        window.history.replaceState({}, '', '/');
      } catch {}

      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage(data.message || 'Your password has been updated. Sign in with your new password.');
      setVerifyState('success');
    } catch {
      setSubmitError('Network error while updating your password. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="obs-reset-page" aria-label="Set new password">
      <div className="obs-reset-card" data-testid="reset-password-card">
        <div className="obs-reset-brand">
          <span className="obs-brand-bar" aria-hidden="true" />
          <div>
            <strong>INSIGHTBOARD</strong>
            <span>ACCOUNT RECOVERY</span>
          </div>
        </div>

        {verifyState === 'checking' && (
          <div className="obs-reset-state">
            <RefreshCw size={24} className="v2-spin" />
            <h1>Verifying reset link…</h1>
            <p>Checking your single-use security token.</p>
          </div>
        )}

        {verifyState === 'invalid' && (
          <div className="obs-reset-state">
            <div className="obs-reset-icon-badge tone-coral">
              <ShieldAlert size={22} />
            </div>
            <h1>Reset link expired</h1>
            <p>{verifyError}</p>
            <div className="obs-reset-actions">
              <button
                type="button"
                className="obs-btn-primary"
                onClick={() => {
                  playButtonClick();
                  onRequestNewLink?.();
                }}
              >
                <KeyRound size={15} />
                <span>Request a new reset link</span>
              </button>
              <button
                type="button"
                className="obs-btn-secondary"
                onClick={() => {
                  playButtonClick();
                  onDone?.();
                }}
              >
                <ArrowLeft size={14} />
                <span>Return to dashboard</span>
              </button>
            </div>
          </div>
        )}

        {verifyState === 'valid' && (
          <form onSubmit={handleSubmit} className="obs-reset-form">
            <div className="obs-reset-icon-badge tone-green">
              <Lock size={20} />
            </div>
            <h1>Set new password</h1>
            <p>
              {maskedEmail
                ? `Choose a strong new password for ${maskedEmail}.`
                : 'Choose a strong new password for your InsightBoard account.'}
            </p>

            <label className="obs-reset-field">
              <span>New password (10–128 characters)</span>
              <div className="obs-reset-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  maxLength={128}
                />
                <button
                  type="button"
                  className="obs-reset-eye-btn"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            <label className="obs-reset-field">
              <span>Confirm new password</span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                autoComplete="new-password"
                required
                minLength={10}
                maxLength={128}
              />
            </label>

            {submitError && (
              <div className="obs-reset-alert tone-coral" role="alert">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              className="obs-btn-primary obs-reset-submit"
              disabled={submitting}
            >
              {submitting ? <RefreshCw size={15} className="v2-spin" /> : <Lock size={15} />}
              <span>{submitting ? 'Updating password…' : 'Update password'}</span>
            </button>

            <button
              type="button"
              className="obs-reset-back-link"
              onClick={() => {
                playButtonClick();
                onDone?.();
              }}
            >
              <ArrowLeft size={13} />
              <span>Back to InsightBoard</span>
            </button>
          </form>
        )}

        {verifyState === 'success' && (
          <div className="obs-reset-state">
            <div className="obs-reset-icon-badge tone-green">
              <CheckCircle2 size={24} />
            </div>
            <h1>Password updated</h1>
            <p>{successMessage}</p>
            <div className="obs-reset-actions">
              <button
                type="button"
                className="obs-btn-primary"
                onClick={() => {
                  playButtonClick();
                  onDone?.({ openSignIn: true });
                }}
              >
                <span>Sign in with new password</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
