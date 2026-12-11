import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileBarChart,
  Gamepad2,
  Heart,
  Home,
  KeyRound,
  LogOut,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import { formatInTimezone, formatMoney } from '../../lib/i18n.ts';
import {
  QAIDA_TOPICS,
  type ErpBootstrapData,
  type MonthlyReportRecord,
  type SessionUser,
} from '../../types.ts';
import { ALL_28_LETTERS } from '../games/ArabicLetterSafari.tsx';
import { MonthlyReportPdf } from '../erp/MonthlyReportPdf.tsx';
import { StudentAvatar } from '../shared/StudentSessionGate.tsx';
import { Modal } from '../Modal.tsx';

interface ParentStudentPortalProps {
  user: SessionUser;
  data: ErpBootstrapData;
  clockText: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onGoHome: () => void;
  onOpenQuiz: () => void;
  onOpenGames: () => void;
  onOpenLetters?: () => void;
  onLogout: () => void;
}

type PortalTab = 'overview' | 'schedule' | 'progress' | 'quizzes' | 'reports' | 'fees' | 'messages';

export const ParentStudentPortal: React.FC<ParentStudentPortalProps> = ({
  user,
  data,
  clockText,
  onRefresh,
  onNotify,
  onGoHome,
  onOpenQuiz,
  onOpenGames,
  onOpenLetters,
  onLogout,
}) => {
  const isParent = user.role === 'parent';
  const ownStudentId = isParent ? data.students[0]?.id || 0 : user.studentId || data.students[0]?.id || 0;
  const [selectedStudentId, setSelectedStudentId] = useState<number>(ownStudentId);
  const [peerSearch, setPeerSearch] = useState('');
  const [tab, setTab] = useState<PortalTab>('overview');
  const [previewReport, setPreviewReport] = useState<MonthlyReportRecord | null>(null);
  const [msgBody, setMsgBody] = useState('');
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState('');
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [newPwd, setNewPwd] = useState('');
  const [busy, setBusy] = useState(false);

  const student = data.students.find((s) => s.id === selectedStudentId) || data.students[0];
  const isOwnProfile = isParent || !student || student.id === user.studentId;
  const teacher = student ? data.teachers.find((t) => t.id === student.teacherId) : undefined;

  const filteredStudents = useMemo(() => {
    const q = peerSearch.trim().toLowerCase();
    return data.students.filter((s) => {
      if (!q) return true;
      const code = (s.studentCode || `AQA-${String(s.id).padStart(4, '0')}`).toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        code.includes(q) ||
        s.course.toLowerCase().includes(q) ||
        (s.currentLevel || '').toLowerCase().includes(q)
      );
    });
  }, [data.students, peerSearch]);

  const stuAttendance = useMemo(
    () => (student ? data.attendance.filter((a) => a.studentId === student.id).sort((a, b) => b.date.localeCompare(a.date)) : []),
    [data.attendance, student]
  );
  const stuSchedule = useMemo(
    () => (student ? data.timetable.filter((t) => t.studentId === student.id && t.status !== 'cancelled') : []),
    [data.timetable, student]
  );
  const stuLessons = useMemo(
    () => (student ? data.lessonLogs.filter((l) => l.studentId === student.id) : []),
    [data.lessonLogs, student]
  );
  const stuQaida = useMemo(
    () => (student ? data.qaidaProgress.filter((q) => q.studentId === student.id) : []),
    [data.qaidaProgress, student]
  );
  const stuReading = useMemo(
    () => (student ? data.quranReadingProgress.filter((r) => r.studentId === student.id) : []),
    [data.quranReadingProgress, student]
  );
  const stuHifz = useMemo(
    () => (student ? data.hifzProgress.filter((h) => h.studentId === student.id) : []),
    [data.hifzProgress, student]
  );
  const stuTajweed = useMemo(
    () => (student ? data.tajweedAssessments.filter((t) => t.studentId === student.id) : []),
    [data.tajweedAssessments, student]
  );
  const stuQuizzes = useMemo(
    () => (student ? data.quizAttempts.filter((q) => q.studentId === student.id) : data.quizAttempts),
    [data.quizAttempts, student]
  );
  const stuGames = useMemo(
    () =>
      (student ? data.gameAttempts.filter((g) => g.studentId === student.id) : data.gameAttempts).filter(
        (g) => g.activityType !== 'Arabic Letters'
      ),
    [data.gameAttempts, student]
  );
  const stuLettersAttempts = useMemo(
    () =>
      (student ? data.gameAttempts.filter((g) => g.studentId === student.id) : data.gameAttempts).filter(
        (g) => g.activityType === 'Arabic Letters'
      ),
    [data.gameAttempts, student]
  );
  const stuLetterMastery = useMemo(
    () =>
      student ? (data.arabicLetterMastery || []).filter((m) => m.studentId === student.id) : [],
    [data.arabicLetterMastery, student]
  );
  const masteredLettersCount = stuLetterMastery.filter((m) => m.mastered).length;
  // Backend strictly filters monthlyReports for parents/students to approved/sent only
  const stuReports = useMemo(
    () => (student ? data.monthlyReports.filter((r) => r.studentId === student.id) : []),
    [data.monthlyReports, student]
  );
  const stuFees = useMemo(
    () => (student ? data.fees.filter((f) => f.studentId === student.id) : []),
    [data.fees, student]
  );
  const stuMessages = useMemo(
    () => (student ? data.messages.filter((m) => m.studentId === student.id) : []),
    [data.messages, student]
  );

  const openReportPdf = async (rep: MonthlyReportRecord) => {
    setPreviewReport(rep);
    if (!rep.parentViewedAt) {
      await apiFetch(`/api/erp/reports/${rep.id}/viewed`, { method: 'POST' }).catch(() => {});
      void onRefresh();
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || !msgBody.trim()) return;
    setBusy(true);
    try {
      await apiFetch('/api/erp/messages', {
        method: 'POST',
        body: JSON.stringify({ studentId: student.id, channel: 'in_app', body: msgBody.trim() }),
      });
      setMsgBody('');
      onNotify('Message sent to academy');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not send message');
    } finally {
      setBusy(false);
    }
  };

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setBusy(true);
    try {
      await apiFetch('/api/erp/feedback', {
        method: 'POST',
        body: JSON.stringify({
          studentId: student.id,
          parent: user.name,
          rating: fbRating,
          comments: fbComment.trim(),
        }),
      });
      setFbComment('');
      onNotify('Thank you for your feedback!');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to submit feedback');
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 6) return;
    setBusy(true);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ password: newPwd }),
      });
      setNewPwd('');
      setShowPwdModal(false);
      onNotify('Password updated');
    } catch (err: any) {
      onNotify(err?.message || 'Failed to change password');
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{ id: PortalTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'schedule', label: 'Class Schedule & Attendance' },
    { id: 'progress', label: 'Quran, Qaida & Tajweed' },
    { id: 'quizzes', label: 'Quizzes, Games & Letters' },
    { id: 'reports', label: `Monthly Reports (${stuReports.length})` },
    ...(isParent ? [{ id: 'fees' as const, label: 'Fees & Payments' }] : []),
    ...(isOwnProfile ? [{ id: 'messages' as const, label: 'Messages & Feedback' }] : []),
  ];

  const attPresent = stuAttendance.filter((a) => a.status === 'P' || a.status === 'T').length;
  const attPct = stuAttendance.length ? Math.round((attPresent / stuAttendance.length) * 100) : null;
  const currentMonth = new Date().toISOString().slice(0, 7);
  const netFee = student ? Math.max(0, (student.fee || 0) - (student.discount || 0) - (student.scholarship || 0)) : 0;
  const paidThisMonth = stuFees.filter((f) => f.month === currentMonth).reduce((s, f) => s + f.amount, 0);

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#e4e8f0] bg-white px-4 py-3 md:px-8 no-print">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={data.settings.logoUrl}
              alt={data.settings.academyName}
              className="h-10 w-10 rounded-full border-2 border-[#d4a437] object-cover"
            />
            <div>
              <h1 className="font-display text-xl font-bold text-[#0b1b3d]">
                {data.settings.academyName}
              </h1>
              <div className="text-[11px] font-semibold text-[#9a6b00] uppercase">
                {isParent ? 'Parent Portal' : 'Student Portal'} · {user.name}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isParent && data.students.length > 1 && (
              <select
                value={student?.id || ''}
                onChange={(e) => setSelectedStudentId(Number(e.target.value))}
                className="rounded-xl border border-[#e4e8f0] bg-[#fff6dc] px-3 py-1.5 text-xs font-bold text-[#0b1b3d]"
              >
                {data.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    Child: {s.name}
                  </option>
                ))}
              </select>
            )}
            <span className="hidden text-xs font-bold text-[#2a56c6] sm:inline tabular-nums">{clockText}</span>
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#e4e8f0] px-3 py-1.5 text-xs font-semibold text-[#1d2b53] hover:bg-[#f1f4fb]"
            >
              <Home className="h-3.5 w-3.5" />
              Portal Switch
            </button>
            <button
              type="button"
              onClick={() => setShowPwdModal(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#e4e8f0] px-3 py-1.5 text-xs font-semibold text-[#1d2b53]"
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#0b1b3d] px-3 py-1.5 text-xs font-bold text-[#d4a437]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 space-y-6">
        {!student ? (
          <div className="rounded-2xl border border-[#e4e8f0] bg-white p-10 text-center text-sm text-[#5b6b8f]">
            No student record is linked to your portal account yet. Please contact the academy office.
          </div>
        ) : (
          <>
            {/* Welcome Card */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-br from-[#0b1b3d] to-[#16306a] p-6 text-white">
              <div className="flex items-center gap-4">
                <StudentAvatar student={student} size="lg" />
                <div>
                  <div className="text-xs font-bold tracking-wider text-[#d4a437] uppercase">
                    {student.studentCode} · {student.course}
                    {!isOwnProfile ? ' · Peer Report View' : ''}
                  </div>
                  <h2 className="mt-1 font-display text-3xl font-bold text-white">
                    {isOwnProfile ? `Assalamu Alaikum, ${student.name}` : student.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#c9d3ee]">
                    Teacher: {teacher?.name || 'To be assigned'} · Schedule: {[student.days, student.time].filter(Boolean).join(' · ') || 'TBD'} ({student.timezone || 'UTC'})
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {!isOwnProfile && user.studentId && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(user.studentId!);
                      setTab('overview');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0b1b3d]"
                  >
                    Back to My Profile
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenQuiz}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#d4a437] px-4 py-2 text-xs font-bold text-[#0b1b3d]"
                >
                  <CheckCircle2 className="h-4 w-4" /> Islamic Quizzes
                </button>
                <button
                  type="button"
                  onClick={onOpenGames}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white"
                >
                  <Gamepad2 className="h-4 w-4" /> Educational Games
                </button>
                {onOpenLetters && (
                  <button
                    type="button"
                    onClick={onOpenLetters}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d4a437]/60 bg-white/10 px-4 py-2 text-xs font-bold text-[#f3d27a]"
                  >
                    <Sparkles className="h-4 w-4" /> Arabic Letters
                  </button>
                )}
              </div>
            </div>

            {/* Connected Academy Student Search & Non-Private Reports Directory */}
            {!isParent && data.students.length > 0 && (
              <div className="rounded-2xl border border-[#e4e8f0] bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#16306a]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0b1b3d]">
                      Search Academy Students &amp; Progress ({data.students.length})
                    </span>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5b6b8f]" />
                    <input
                      type="search"
                      value={peerSearch}
                      onChange={(e) => setPeerSearch(e.target.value)}
                      placeholder="Search student name or ID…"
                      className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] py-1.5 pl-9 pr-3 text-xs text-[#0b1b3d] focus:border-[#1e40af] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {filteredStudents.slice(0, 20).map((s) => {
                    const selected = s.id === student.id;
                    const isSelf = s.id === user.studentId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedStudentId(s.id);
                          if (s.id !== user.studentId && tab === 'messages') {
                            setTab('overview');
                          }
                        }}
                        className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                          selected
                            ? 'border-[#0b1b3d] bg-[#0b1b3d] text-white'
                            : 'border-[#e4e8f0] bg-[#f8fafc] text-[#0b1b3d] hover:border-[#d4a437]'
                        }`}
                      >
                        <StudentAvatar student={s} size="sm" />
                        <div>
                          <div className="font-bold whitespace-nowrap">
                            {s.name} {isSelf ? '(You)' : ''}
                          </div>
                          <div className={`text-[10px] ${selected ? 'text-[#fde047]' : 'text-[#5b6b8f]'}`}>
                            {s.studentCode} · {s.course}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  {filteredStudents.length === 0 && (
                    <span className="text-xs text-[#5b6b8f]">No matching students found.</span>
                  )}
                </div>
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`shrink-0 cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
                    tab === t.id
                      ? 'bg-[#0b1b3d] text-[#d4a437]'
                      : 'border border-[#e4e8f0] bg-white text-[#5b6b8f] hover:text-[#0b1b3d]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'overview' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-2xl border border-[#e4e8f0] bg-white p-4">
                    <div className="text-xs text-[#5b6b8f]">Attendance Rate</div>
                    <div className="mt-1 text-2xl font-bold text-[#16905f] tabular-nums">
                      {attPct !== null ? `${attPct}%` : '—'}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#e4e8f0] bg-white p-4">
                    <div className="text-xs text-[#5b6b8f]">Latest Lesson</div>
                    <div className="mt-1 truncate text-sm font-bold text-[#0b1b3d]">
                      {stuLessons[0]?.lesson || data.lessons.find((l) => l.studentId === student.id)?.lesson || '—'}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#e4e8f0] bg-white p-4">
                    <div className="text-xs text-[#5b6b8f]">Latest Tajweed Grade</div>
                    <div className="mt-1 text-lg font-bold text-[#9a6b00]">
                      {stuTajweed[0] ? `${stuTajweed[0].overallGrade} (${stuTajweed[0].numericScore}%)` : '—'}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#e4e8f0] bg-white p-4">
                    <div className="text-xs text-[#5b6b8f]">Monthly Reports</div>
                    <div className="mt-1 text-2xl font-bold text-[#2a56c6] tabular-nums">{stuReports.length}</div>
                  </div>
                </div>

                {/* Notifications (own profile only) */}
                {isOwnProfile && data.notifications.length > 0 && (
                  <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-2">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-[#0b1b3d]">
                      <Bell className="h-4 w-4 text-[#d4a437]" />
                      Recent Updates
                    </h3>
                    {data.notifications.slice(0, 5).map((n) => (
                      <div key={n.id} className="rounded-xl border border-[#e4e8f0] bg-[#f8fafc] px-3 py-2 text-xs">
                        <b>{n.title}:</b> {n.message}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'schedule' && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0b1b3d]">
                    <Calendar className="h-4 w-4 text-[#2a56c6]" />
                    Weekly Class Schedule
                  </h3>
                  {stuSchedule.length === 0 ? (
                    <p className="text-xs text-[#5b6b8f]">No classes scheduled yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {stuSchedule.map((s) => (
                        <div key={s.id} className="flex items-center justify-between rounded-xl border border-[#e4e8f0] p-3 text-xs">
                          <div>
                            <b className="text-sm text-[#0b1b3d]">{s.day} · {s.time}</b>
                            <div className="text-[#5b6b8f]">{s.duration} · {s.timezone || student.timezone}</div>
                          </div>
                          <span className="rounded-full bg-[#fff6dc] px-2.5 py-0.5 font-bold text-[#9a6b00] uppercase">
                            {s.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
                  <h3 className="mb-3 text-sm font-bold text-[#0b1b3d]">Attendance History ({stuAttendance.length})</h3>
                  {stuAttendance.length === 0 ? (
                    <p className="text-xs text-[#5b6b8f]">No attendance records yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-[340px] overflow-y-auto">
                      {stuAttendance.map((a) => (
                        <div key={a.id} className="flex items-center justify-between rounded-xl border border-[#e4e8f0] px-3 py-2 text-xs">
                          <b className="tabular-nums">{a.date}</b>
                          <span className="font-bold text-[#0b1b3d]">
                            {a.status === 'P' ? 'Present' : a.status === 'A' ? 'Absent' : a.status === 'T' ? 'Late' : 'Excused'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'progress' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0b1b3d]">
                    <Sparkles className="h-4 w-4 text-[#d4a437]" />
                    Noorani Qaida Milestones
                  </h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {QAIDA_TOPICS.map((t) => {
                      const row = stuQaida.find((q) => q.topicKey === t.key);
                      const st = row?.status || 'pending';
                      return (
                        <div key={t.key} className="flex items-center justify-between rounded-xl border border-[#e4e8f0] px-3 py-2 text-xs">
                          <span className="font-semibold text-[#1d2b53]">{t.label}</span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${
                              st === 'completed'
                                ? 'bg-[#16905f]/15 text-[#16905f]'
                                : st === 'in_progress'
                                  ? 'bg-[#d4a437]/20 text-[#9a6b00]'
                                  : 'bg-[#f1f4fb] text-[#5b6b8f]'
                            }`}
                          >
                            {st.replace('_', ' ')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
                    <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0b1b3d]">
                      <BookOpen className="h-4 w-4 text-[#2a56c6]" />
                      Lessons &amp; Homework
                    </h4>
                    {stuLessons.length === 0 ? (
                      <p className="text-xs text-[#5b6b8f]">No lessons logged yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {stuLessons.slice(0, 10).map((l) => (
                          <div key={l.id} className="rounded-xl border border-[#e4e8f0] p-3 text-xs">
                            <div className="flex justify-between font-bold text-[#0b1b3d]">
                              <span>{l.lesson}</span>
                              <span className="text-[#5b6b8f]">{l.date}</span>
                            </div>
                            {l.homework && <div className="mt-1 text-[#2a56c6]"><b>Homework:</b> {l.homework}</div>}
                            {l.remarks && <div className="mt-0.5 text-[#5b6b8f]">{l.remarks}</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-4">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-[#0b1b3d]">
                      <Award className="h-4 w-4 text-[#d4a437]" />
                      Tajweed, Quran Reading &amp; Hifz
                    </h4>
                    {stuTajweed.map((t) => (
                      <div key={t.id} className="rounded-xl border border-[#e4e8f0] p-3 text-xs">
                        <div className="flex justify-between font-bold text-[#0b1b3d]">
                          <span>Tajweed: {t.overallGrade} ({t.numericScore}%)</span>
                          <span className="text-[#5b6b8f]">{t.date}</span>
                        </div>
                        {t.comments && <div className="mt-1 text-[#5b6b8f]">{t.comments}</div>}
                      </div>
                    ))}
                    {stuReading.map((r) => (
                      <div key={r.id} className="rounded-xl border border-[#e4e8f0] p-3 text-xs">
                        <b>{r.surah} (Ayah {r.ayahFrom}–{r.ayahTo})</b> · Accuracy {r.accuracy}% · Fluency {r.fluency}%
                      </div>
                    ))}
                    {stuHifz.map((h) => (
                      <div key={h.id} className="rounded-xl border border-[#e4e8f0] p-3 text-xs">
                        <b>Hifz · {h.surah}</b> · Sabaq: {h.sabaq} · Accuracy {h.accuracy}%
                      </div>
                    ))}
                    {stuTajweed.length === 0 && stuReading.length === 0 && stuHifz.length === 0 && (
                      <p className="text-xs text-[#5b6b8f]">No recitation or Tajweed records yet.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'quizzes' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
                    <h3 className="mb-3 text-sm font-bold text-[#0b1b3d]">
                      Islamic Quizzes ({stuQuizzes.length})
                    </h3>
                    {stuQuizzes.length === 0 ? (
                      <p className="text-xs text-[#5b6b8f]">Complete a quiz level to see your score history here.</p>
                    ) : (
                      <div className="space-y-2">
                        {stuQuizzes.map((q) => (
                          <div key={q.id} className="flex items-center justify-between rounded-xl border border-[#e4e8f0] p-3 text-xs">
                            <div>
                              <b className="text-[#0b1b3d]">{q.quizTitle}</b>
                              <div className="text-[#5b6b8f]">
                                {q.playedAt} · {q.correctAnswers}/{q.totalQuestions} correct
                                {q.status === 'incomplete' && (
                                  <span className="ml-1.5 font-bold text-[#c98a10] uppercase">· Incomplete</span>
                                )}
                              </div>
                            </div>
                            <b className={`text-base tabular-nums ${q.status === 'incomplete' ? 'text-[#c98a10]' : 'text-[#16905f]'}`}>
                              {q.percentage}%
                            </b>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
                    <h3 className="mb-3 text-sm font-bold text-[#0b1b3d]">
                      Educational Games ({stuGames.length})
                    </h3>
                    {stuGames.length === 0 ? (
                      <p className="text-xs text-[#5b6b8f]">No educational game sessions played yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {stuGames.map((g) => (
                          <div key={g.id} className="flex items-center justify-between rounded-xl border border-[#e4e8f0] p-3 text-xs">
                            <div>
                              <b className="text-[#0b1b3d]">{g.gameName}</b>
                              <div className="text-[#5b6b8f]">
                                {g.levelLabel || g.category} · {g.playedAt}
                                {g.achievement ? ` · ${g.achievement}` : ''}
                              </div>
                            </div>
                            <b className="text-[#9a6b00] tabular-nums">{g.score} pts</b>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Arabic Letters Learning Mastery */}
                <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-bold text-[#0b1b3d]">
                        <Sparkles className="h-4 w-4 text-[#d4a437]" />
                        Arabic Letters Mastery ({masteredLettersCount} / {ALL_28_LETTERS.length})
                      </h3>
                      <p className="text-xs text-[#5b6b8f]">
                        {stuLettersAttempts.length} Arabic Letters practice &amp; recognition sessions
                      </p>
                    </div>
                    {onOpenLetters && (
                      <button
                        type="button"
                        onClick={onOpenLetters}
                        className="cursor-pointer rounded-xl bg-[#0b1b3d] px-3.5 py-2 text-xs font-bold text-[#d4a437]"
                      >
                        Practice Arabic Letters
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {ALL_28_LETTERS.map((ltr) => {
                      const rec = stuLetterMastery.find((m) => m.letterChar === ltr.char);
                      const done = Boolean(rec?.mastered);
                      return (
                        <div
                          key={ltr.char}
                          className={`rounded-xl border p-2 text-center ${
                            done
                              ? 'border-[#16905f]/40 bg-[#16905f]/10 text-[#0b1b3d]'
                              : 'border-[#e4e8f0] bg-[#fdfbf7] text-[#5b6b8f]'
                          }`}
                        >
                          <div className="text-xl font-bold text-[#0b1b3d]">{ltr.char}</div>
                          <div className="text-[11px] font-semibold">{ltr.name}</div>
                        </div>
                      );
                    })}
                  </div>

                  {stuLettersAttempts.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {stuLettersAttempts.slice(0, 6).map((g) => (
                        <div key={g.id} className="flex items-center justify-between rounded-xl border border-[#e4e8f0] p-3 text-xs">
                          <div>
                            <b className="text-[#0b1b3d]">{g.gameName}</b>
                            <div className="text-[#5b6b8f]">
                              {g.levelLabel || g.category} · {g.playedAt}
                              {g.achievement ? ` · ${g.achievement}` : ''}
                            </div>
                          </div>
                          <b className="text-[#9a6b00] tabular-nums">{g.score} pts</b>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'reports' && (
              <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
                <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-[#0b1b3d]">
                  <FileBarChart className="h-5 w-5 text-[#2a56c6]" />
                  Official Approved Monthly Progress Reports
                </h3>
                {stuReports.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#5b6b8f]">
                    No approved monthly progress reports are published yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {stuReports.map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded-2xl border border-[#e4e8f0] p-4">
                        <div>
                          <b className="text-base text-[#0b1b3d]">Report · {r.month}</b>
                          <div className="text-xs text-[#5b6b8f]">
                            Attendance: {r.snapshot.attendancePct ?? '—'}% · Tajweed: {r.snapshot.latestTajweedGrade || '—'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void openReportPdf(r)}
                          className="cursor-pointer rounded-xl bg-[#0b1b3d] px-4 py-2 text-xs font-bold text-[#d4a437]"
                        >
                          View / Print PDF
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'fees' && isParent && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4 rounded-2xl border border-[#e4e8f0] bg-white p-5">
                  <div>
                    <div className="text-xs text-[#5b6b8f]">Monthly Tuition</div>
                    <div className="mt-1 text-2xl font-bold text-[#0b1b3d] tabular-nums">
                      {formatMoney(netFee, student.currency || data.settings.defaultCurrency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5b6b8f]">Paid This Month</div>
                    <div className="mt-1 text-2xl font-bold text-[#16905f] tabular-nums">
                      {formatMoney(paidThisMonth, student.currency || data.settings.defaultCurrency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5b6b8f]">Balance Due</div>
                    <div className="mt-1 text-2xl font-bold text-[#d04a3f] tabular-nums">
                      {formatMoney(Math.max(0, netFee - paidThisMonth), student.currency || data.settings.defaultCurrency)}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
                  <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0b1b3d]">
                    <CreditCard className="h-4 w-4 text-[#16905f]" />
                    Payment History ({stuFees.length})
                  </h4>
                  {stuFees.length === 0 ? (
                    <p className="text-xs text-[#5b6b8f]">No fee payments recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {stuFees.map((f) => (
                        <div key={f.id} className="flex items-center justify-between rounded-xl border border-[#e4e8f0] px-4 py-2.5 text-xs">
                          <span><b>{f.month}</b> · {f.method} · {f.date}</span>
                          <b className="text-sm text-[#0b1b3d] tabular-nums">{formatMoney(f.amount, f.currency || student.currency || data.settings.defaultCurrency)}</b>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'messages' && isOwnProfile && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-[#0b1b3d]">
                    <MessageSquare className="h-4 w-4 text-[#2a56c6]" />
                    Message Teacher / Academy
                  </h3>
                  <form onSubmit={sendMessage} className="flex gap-2">
                    <input
                      value={msgBody}
                      onChange={(e) => setMsgBody(e.target.value)}
                      placeholder="Write a message to the teacher or academy…"
                      className="flex-1 rounded-xl border border-[#e4e8f0] px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={busy || !msgBody.trim()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#0b1b3d] px-4 py-2 text-xs font-bold text-[#d4a437]"
                    >
                      <Send className="h-3.5 w-3.5" /> Send
                    </button>
                  </form>
                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {stuMessages.map((m) => (
                      <div key={m.id} className="rounded-xl border border-[#e4e8f0] bg-[#f8fafc] p-3 text-xs">
                        <div className="flex justify-between font-bold text-[#0b1b3d]">
                          <span>{m.senderName} ({m.senderRole})</span>
                          <span className="text-[#5b6b8f]">{formatInTimezone(m.createdAt, data.settings.defaultTimezone)}</span>
                        </div>
                        <p className="mt-1 text-sm text-[#1d2b53]">{m.body}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {isParent && (
                  <form onSubmit={submitFeedback} className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-3">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-[#0b1b3d]">
                      <Heart className="h-4 w-4 text-[#d4a437]" />
                      Share Parent Feedback
                    </h3>
                    <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                      Satisfaction Rating
                      <select
                        value={fbRating}
                        onChange={(e) => setFbRating(Number(e.target.value))}
                        className="rounded-xl border border-[#e4e8f0] px-3 py-2 text-sm text-[#0b1b3d]"
                      >
                        <option value={5}>5 – Excellent</option>
                        <option value={4}>4 – Very Good</option>
                        <option value={3}>3 – Good</option>
                        <option value={2}>2 – Needs Improvement</option>
                        <option value={1}>1 – Poor</option>
                      </select>
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                      Comments
                      <textarea
                        rows={3}
                        value={fbComment}
                        onChange={(e) => setFbComment(e.target.value)}
                        placeholder="Share your thoughts on classes, teacher communication, or curriculum…"
                        className="rounded-xl border border-[#e4e8f0] p-3 text-sm"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={busy}
                      className="cursor-pointer rounded-xl bg-[#d4a437] px-4 py-2 text-xs font-bold text-[#0b1b3d]"
                    >
                      Submit Feedback
                    </button>
                  </form>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {previewReport && student && (
        <MonthlyReportPdf
          report={previewReport}
          student={student}
          teacher={teacher}
          settings={data.settings}
          onClose={() => setPreviewReport(null)}
        />
      )}

      {showPwdModal && (
        <Modal open title="Change Portal Password" onClose={() => setShowPwdModal(false)}>
          <form onSubmit={changePassword} className="grid gap-3">
            <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
              New Password (min 6 characters)
              <input
                type="password"
                minLength={6}
                required
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPwdModal(false)}
                className="cursor-pointer rounded-xl border border-[#e4e8f0] px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="cursor-pointer rounded-xl bg-[#d4a437] px-4 py-2 text-xs font-bold text-[#0b1b3d]"
              >
                Update Password
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
