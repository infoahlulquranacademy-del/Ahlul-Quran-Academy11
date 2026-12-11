import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Gamepad2, GraduationCap, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { apiFetch, setAuthToken } from '../lib/api.ts';
import type { SessionUser } from '../types.ts';
import classroomImg from '../assets/images/hero_royal_classroom_3d_1796897869098.jpg';

interface StudentPortalLoginViewProps {
  logoUrl: string;
  academyName: string;
  onGoHome: () => void;
  onGoGamesGoogle: () => void;
  onGoStaffLogin: () => void;
  onAuthenticated: (user: SessionUser) => void;
}

export const StudentPortalLoginView: React.FC<StudentPortalLoginViewProps> = ({
  logoUrl,
  academyName,
  onGoHome,
  onGoGamesGoogle,
  onGoStaffLogin,
  onAuthenticated,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim()) {
      setError('Enter your Student ID (e.g. AQA-0001) or Full Name.');
      return;
    }
    if (!password) {
      setError('Enter the Academy Passcode created by your teacher or admin.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: SessionUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'student',
          name: identifier.trim(),
          password,
        }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err?.message || 'Wrong Student ID/Name or Passcode.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-navy-world relative min-h-screen overflow-hidden px-4 py-8 text-white">
      <img
        src={classroomImg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
      />
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#38bdf8]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#d4a437]/20 blur-3xl" />

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl flex-col justify-between">
        {/* Top Bar */}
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
              onClick={onGoGamesGoogle}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-[#d4a437]/50 bg-[#16306a]/85 px-4 py-2 text-xs font-bold text-[#fde047] backdrop-blur transition hover:bg-[#1e3a8a] whitespace-nowrap"
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              Games Login (Google)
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

        {/* Center Main Stage */}
        <div className="my-8 grid items-center gap-8 lg:grid-cols-12">
          {/* Left Showcase */}
          <div className="text-center lg:col-span-6 lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-[#d4a437]/40 bg-white/10 px-3.5 py-1.5 text-xs font-bold tracking-wider text-[#fde047] uppercase backdrop-blur-sm">
              <GraduationCap className="h-4 w-4" />
              Enrolled Student Portal
            </div>

            <h1 className="font-display mt-4 text-4xl font-bold leading-tight text-white drop-shadow sm:text-5xl">
              Your Academy Lessons, Homework &amp; Progress
            </h1>

            <p className="mt-3 mx-auto max-w-lg text-base font-medium leading-relaxed text-[#dbeafe] lg:mx-0">
              Sign in with the Student ID and Passcode created by your teacher or Academy administration to complete homework, view monthly reports, and sync quiz scores.
            </p>

            <div className="mt-6 overflow-hidden rounded-3xl border-2 border-[#d4a437]/45 bg-[#07132e]/80 shadow-[0_24px_50px_rgba(3,10,28,0.6)] backdrop-blur">
              <img
                src={classroomImg}
                alt="Ahlul Quran Academy Student Portal"
                className="aspect-[16/9] w-full object-cover"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#07132e]/95 px-4 py-2.5 text-xs font-bold text-[#dbeafe]">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-[#d4a437]" />
                  Homework · Qaida · Tajweed · Approved Reports
                </span>
                <span className="text-[#fde047]">Registered Academy Students</span>
              </div>
            </div>
          </div>

          {/* Right Passcode Login Card */}
          <div className="lg:col-span-6">
            <form
              onSubmit={handleSubmit}
              autoComplete="off"
              className="card-3d-playful mx-auto grid w-full max-w-[430px] gap-4 rounded-[32px] p-7 text-center text-[#0b1b3d] sm:p-8"
            >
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
                    Student Portal Passcode Sign-In
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#bfdbfe] bg-[#eff6ff] px-4 py-3 text-left text-xs font-semibold text-[#1e3a8a]">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#0b1b3d]">
                  <ShieldCheck className="h-4 w-4 text-[#1e40af]" />
                  Official Student Access
                </span>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#334155]">
                  Use the Student ID (e.g. AQA-0001) and Passcode provided by your Academy Teacher or Admin.
                </p>
              </div>

              <div className="space-y-3 text-left">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0b1b3d]">
                    Student ID or Full Name
                  </label>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. AQA-0001 or Ahmed Khan"
                    autoComplete="off"
                    className="w-full rounded-xl border-2 border-[#cbd5e1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0b1b3d] focus:border-[#1e40af] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0b1b3d]">
                    Student Passcode
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter passcode given by teacher/admin"
                    required
                    className="w-full rounded-xl border-2 border-[#cbd5e1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0b1b3d] focus:border-[#1e40af] focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs font-semibold text-[#b91c1c]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="font-kids inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0b1b3d] px-5 py-3.5 text-base font-bold text-white shadow-[0_12px_24px_-8px_rgba(11,27,61,0.55)] transition hover:bg-[#16306a] disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4 text-[#d4a437]" />
                {submitting ? 'Opening Student Portal…' : 'Sign In to Student Portal'}
              </button>

              <p className="text-[11px] font-medium text-[#5b6b8f]">
                Just visiting for Games &amp; Quizzes?{' '}
                <button
                  type="button"
                  onClick={onGoGamesGoogle}
                  className="cursor-pointer font-bold text-[#1e40af] underline-offset-2 hover:underline"
                >
                  Continue with Google
                </button>
              </p>
            </form>
          </div>
        </div>

        <div className="text-center text-xs font-semibold text-[#bfdbfe]">
          All homework, Tajweed logs, quizzes, and Arabic letters sync directly to your official student record.
        </div>
      </div>
    </div>
  );
};
