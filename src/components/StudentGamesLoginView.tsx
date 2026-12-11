import React, { useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { ArrowLeft, Gamepad2, GraduationCap, Lock, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { auth, googleAuthProvider, syncRegisteredUserToFirestore } from '../lib/firebase.ts';
import { apiFetch, setAuthToken } from '../lib/api.ts';
import type { SessionUser } from '../types.ts';
import worldImg from '../assets/images/student_portal_world_3d_1796813669906.jpg';
import royalHeroImg from '../assets/images/hero_royal_navy_quran_1796897869054.jpg';

interface StudentGamesLoginViewProps {
  logoUrl: string;
  academyName: string;
  onGoHome: () => void;
  onGoStudentPortal: () => void;
  onGoStaffLogin: () => void;
  onAuthenticated: (user: SessionUser) => void;
}

export const StudentGamesLoginView: React.FC<StudentGamesLoginViewProps> = ({
  logoUrl,
  academyName,
  onGoHome,
  onGoStudentPortal,
  onGoStaffLogin,
  onAuthenticated,
}) => {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await apiFetch<{ token?: string; user: SessionUser }>('/api/auth/firebase', {
        method: 'POST',
        body: JSON.stringify({ idToken, portal: 'member' }),
      });
      await syncRegisteredUserToFirestore(cred.user, 'member');
      setAuthToken(res.token || idToken);
      onAuthenticated(res.user);
    } catch (err: any) {
      try {
        if (auth.currentUser) await signOut(auth);
      } catch {
        // ignore cleanup failure
      }
      if (err?.code !== 'auth/popup-closed-by-user') {
        setError(
          err?.message ||
            'Could not complete Google sign-in. Please verify your Google email and try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-navy-world relative min-h-screen overflow-hidden px-4 py-8 text-white">
      <img
        src={royalHeroImg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
      />
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#38bdf8]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#d4a437]/20 blur-3xl" />

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl flex-col justify-between">
        {/* Top Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/25 bg-white/95 px-4 py-2 text-xs font-bold text-[#0b1b3d] shadow-md transition hover:bg-white sm:text-sm whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4 text-[#16306a]" />
            Back to Home
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoStudentPortal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-[#d4a437]/50 bg-[#16306a]/85 px-4 py-2 text-xs font-bold text-[#fde047] backdrop-blur transition hover:bg-[#1e3a8a] whitespace-nowrap"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Student Portal (Passcode)
            </button>
            <button
              type="button"
              onClick={onGoStaffLogin}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-white/25 bg-[#07132e]/85 px-4 py-2 text-xs font-bold text-white backdrop-blur transition hover:bg-[#0b1b3d] whitespace-nowrap"
            >
              <Lock className="h-3.5 w-3.5 text-[#d4a437]" />
              Staff Login
            </button>
          </div>
        </div>

        {/* Main Center Stage */}
        <div className="my-8 grid items-center gap-8 lg:grid-cols-12">
          {/* Left 3D Showcase */}
          <div className="text-center lg:col-span-6 lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-[#d4a437]/40 bg-white/10 px-3.5 py-1.5 text-xs font-bold tracking-wider text-[#fde047] uppercase backdrop-blur-sm">
              <Sparkles className="h-4 w-4" />
              Islamic Games &amp; Quizzes Access
            </div>

            <h1 className="font-kids mt-4 text-4xl font-bold leading-tight text-white drop-shadow sm:text-5xl">
              Play, Learn &amp; Explore Quran Games!
            </h1>

            <p className="mt-3 mx-auto max-w-lg text-base font-medium leading-relaxed text-[#dbeafe] lg:mx-0">
              Sign in with Google to jump straight into QuranEra-style Arabic games, sliding puzzles, 30-level Islamic quizzes, and Arabic Letters Safari.
            </p>

            <div className="mt-6 overflow-hidden rounded-3xl border-2 border-[#d4a437]/45 bg-[#07132e]/80 shadow-[0_24px_50px_rgba(3,10,28,0.6)] backdrop-blur">
              <img
                src={worldImg}
                alt="Ahlul Quran Academy Interactive Learning World"
                className="aspect-[16/9] w-full object-cover"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#07132e]/95 px-4 py-2.5 text-xs font-bold text-[#dbeafe]">
                <span className="inline-flex items-center gap-1.5">
                  <Gamepad2 className="h-4 w-4 text-[#d4a437]" />
                  Sound Pad · Catch the Crab · Sliding Puzzle · 30-Level Quiz
                </span>
                <span className="inline-flex items-center gap-1 text-[#fde047]">
                  <Star className="h-3.5 w-3.5 fill-[#fde047]" />
                  Guest Member Access
                </span>
              </div>
            </div>
          </div>

          {/* Right Card: GOOGLE SIGN-IN ONLY */}
          <div className="lg:col-span-6">
            <div className="card-3d-playful mx-auto grid w-full max-w-[420px] gap-5 rounded-[32px] p-7 text-center text-[#0b1b3d] sm:p-9">
              <div className="mx-auto flex items-center gap-3">
                <img
                  src={logoUrl}
                  alt={academyName}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-full border-2 border-[#d4a437] object-cover shadow-sm"
                />
                <div className="text-left">
                  <div className="font-kids text-lg font-bold text-[#0b1b3d]">
                    {academyName}
                  </div>
                  <div className="text-xs font-bold text-[#1e40af]">
                    Games &amp; Quizzes Access
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#bfdbfe] bg-[#eff6ff] px-4 py-3.5 text-left text-xs font-semibold text-[#1e3a8a]">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#0b1b3d]">
                  <ShieldCheck className="h-4 w-4 text-[#1e40af]" />
                  One-Click Google Access
                </span>
                <p className="mt-1 text-[11px] leading-relaxed text-[#334155]">
                  Sign in with your Google account to unlock Educational Games, 30-Level Islamic Quizzes, and Arabic Letters immediately as a guest member.
                </p>
              </div>

              {error && (
                <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs font-semibold text-[#b91c1c]">
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={submitting}
                className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 border-[#0b1b3d] bg-[#0b1b3d] px-5 py-4 text-base font-bold text-white shadow-[0_14px_26px_-10px_rgba(11,27,61,0.55)] transition hover:bg-[#16306a] disabled:opacity-60"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                </span>
                {submitting ? 'Signing in with Google…' : 'Continue with Google'}
              </button>

              <p className="text-[11px] font-medium text-[#5b6b8f]">
                Enrolled Academy Student? Use the{' '}
                <button
                  type="button"
                  onClick={onGoStudentPortal}
                  className="cursor-pointer font-bold text-[#1e40af] underline-offset-2 hover:underline"
                >
                  Student Portal
                </button>{' '}
                with your Academy Passcode.
              </p>
            </div>
          </div>
        </div>

        <div className="text-center text-xs font-semibold text-[#bfdbfe]">
          {academyName} · Interactive Quran Games, Puzzles, Arabic Letters &amp; 30-Level Quizzes
        </div>
      </div>
    </div>
  );
};
