import React, { useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { Lock, ShieldCheck } from 'lucide-react';
import { apiFetch, setAuthToken } from '../lib/api.ts';
import { auth, googleAuthProvider, syncRegisteredUserToFirestore } from '../lib/firebase.ts';
import type { SessionUser, UserRole } from '../types.ts';

interface LoginViewProps {
  logoUrl: string;
  academyName: string;
  ownerConfigured: boolean;
  portalFallback?: boolean;
  onGoHome?: () => void;
  onGoStudentLogin?: () => void;
  onGoStudentPortal?: () => void;
  onAuthenticated: (user: SessionUser) => void;
}

const STAFF_MODES: Array<{ id: UserRole; label: string }> = [
  { id: 'owner', label: 'Owner / Admin' },
  { id: 'teacher', label: 'Teacher' },
];

export const LoginView: React.FC<LoginViewProps> = ({
  logoUrl,
  academyName,
  ownerConfigured,
  onGoHome,
  onGoStudentLogin,
  onGoStudentPortal,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<UserRole>('owner');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isFirstSetup = mode === 'owner' && !ownerConfigured;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isFirstSetup) {
      if (password.length < 6) {
        setError('Use at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await apiFetch<{ token: string; user: SessionUser }>('/api/auth/claim-owner', {
          method: 'POST',
          body: JSON.stringify({ password }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      } catch (err: any) {
        setError(err?.message || 'Could not save password.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode !== 'owner' && !name.trim()) {
      setError('Enter your teacher name.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: SessionUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          mode,
          name: name.trim(),
          password,
        }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err?.message || 'Wrong credentials or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleOwnerSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await apiFetch<{ token?: string; user: SessionUser }>('/api/auth/firebase', {
        method: 'POST',
        body: JSON.stringify({ idToken, portal: 'owner' }),
      });
      await syncRegisteredUserToFirestore(cred.user, 'owner');
      setAuthToken(res.token || idToken);
      onAuthenticated(res.user);
    } catch (err: any) {
      try {
        if (auth.currentUser) await signOut(auth);
      } catch {
        // ignore cleanup error
      }
      if (err?.code !== 'auth/popup-closed-by-user') {
        setError(err?.message || 'Admin Google sign-in failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="surface-ivory fixed inset-0 z-50 grid place-items-center overflow-y-auto p-5">
      <form
        onSubmit={handleSubmit}
        autoComplete="off"
        className="card-3d grid w-full max-w-[430px] gap-3.5 rounded-3xl p-7 text-center"
      >
        <div className="mx-auto h-22 w-22 overflow-hidden rounded-full border-[3px] border-[#d4a437] bg-[#0b1b3d]">
          <img
            src={logoUrl}
            alt={academyName}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="mx-auto inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[1.8px] text-[#9a6b00]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Academy Staff Access
        </div>

        <h1 className="font-display text-[32px] font-bold leading-tight text-[#0b1b3d]">
          {isFirstSetup ? 'Set Owner Password' : academyName}
        </h1>
        <p className="-mt-1 text-sm text-[#5b6b8f]">
          {isFirstSetup
            ? 'First-time setup: choose an owner password only you know.'
            : 'Sign in with your Owner / Admin or Teacher credentials.'}
        </p>

        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#f1f4fb] p-1">
          {STAFF_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setError('');
              }}
              className={`cursor-pointer rounded-[9px] px-2 py-2 text-xs font-semibold transition sm:text-sm ${
                mode === m.id
                  ? 'bg-white text-[#0b1b3d] shadow-xs'
                  : 'text-[#5b6b8f] hover:text-[#0b1b3d]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode !== 'owner' && (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Teacher name (as added by owner)"
            autoComplete="off"
            className="w-full rounded-[10px] border border-[#e4e8f0] bg-white px-3.5 py-2.5 text-sm text-[#1d2b53] focus:border-transparent focus:outline-2 focus:outline-[#d4a437]"
          />
        )}

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={isFirstSetup ? 'Create password (min 6 characters)' : 'Password'}
          required
          className="w-full rounded-[10px] border border-[#e4e8f0] bg-white px-3.5 py-2.5 text-sm text-[#1d2b53] focus:border-transparent focus:outline-2 focus:outline-[#d4a437]"
        />

        {isFirstSetup && (
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm password"
            required
            className="w-full rounded-[10px] border border-[#e4e8f0] bg-white px-3.5 py-2.5 text-sm text-[#1d2b53] focus:border-transparent focus:outline-2 focus:outline-[#d4a437]"
          />
        )}

        <div className="min-h-[18px] text-[13px] font-medium text-[#d04a3f]">{error}</div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#0b1b3d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16306a] disabled:opacity-60"
        >
          <Lock className="h-4 w-4 text-[#d4a437]" />
          {submitting
            ? 'Signing in…'
            : isFirstSetup
              ? 'Save & Open Workspace'
              : mode === 'owner'
                ? 'Sign in as Owner / Admin'
                : 'Sign in as Teacher'}
        </button>

        {mode === 'owner' && !isFirstSetup && (
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleOwnerSignIn}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#d6e0f0] bg-white px-4 py-2.5 text-xs font-bold text-[#0b1b3d] shadow-xs transition hover:border-[#d4a437] hover:bg-[#f8fafd] disabled:opacity-60"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
            </svg>
            Continue with Admin Google Account
          </button>
        )}

        <div className="mt-2 flex flex-col gap-2 border-t border-[#e4e8f0] pt-3.5">
          {onGoStudentPortal && (
            <button
              type="button"
              onClick={onGoStudentPortal}
              className="cursor-pointer text-xs font-bold text-[#16306a] transition hover:underline"
            >
              Enrolled Student? Open Student Portal (Passcode) →
            </button>
          )}
          {onGoStudentLogin && (
            <button
              type="button"
              onClick={onGoStudentLogin}
              className="cursor-pointer text-xs font-bold text-[#1e40af] transition hover:underline"
            >
              Play Games &amp; Quizzes with Google →
            </button>
          )}
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="cursor-pointer text-xs font-semibold text-[#5b6b8f] transition hover:text-[#0b1b3d] hover:underline"
            >
              ← Back to Home
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
