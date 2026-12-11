import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  Eye,
  Heart,
  Menu,
  Plus,
  Upload,
  Users,
} from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import { formatMoney, tr } from '../lib/i18n.ts';
import {
  COURSES,
  type AttendanceCode,
  type ErpBootstrapData,
  type ErpPage,
  type LanguageCode,
  type LeadStatus,
  type SessionUser,
} from '../types.ts';
import { ErpModals, type ActiveModalState } from './ErpModals.tsx';
import { ErpSidebar } from './erp/ErpSidebar.tsx';
import { StudentProfileModal } from './erp/StudentProfileModal.tsx';
import { MonthlyReportsView } from './erp/MonthlyReportsView.tsx';
import {
  CoursesView,
  HifzView,
  QuizzesHubView,
  QuranProgressView,
  TajweedView,
} from './erp/AcademicModules.tsx';
import {
  AttendanceReportsView,
  CommunicationView,
  DashboardView,
  FinancialReportsView,
  LessonsLogView,
  PortalsManagementView,
  SettingsAndAuditView,
  SmartAlertsView,
  TimetableView,
} from './erp/AnalyticsAndOperations.tsx';

import { StudentAvatar } from './shared/StudentSessionGate.tsx';
import {
  CmsManagerPanel,
  ContactMessagesPanel,
  RegisteredUsersPanel,
} from './erp/AdminFirebaseModules.tsx';

interface ErpWorkspaceProps {
  user: SessionUser;
  data: ErpBootstrapData;
  activePage?: ErpPage;
  profileStudentId?: number | null;
  peersCount: number;
  lastSynced: string;
  liveConnected: boolean;
  clockText: string;
  dateText: string;
  onSelectPage?: (page: ErpPage) => void;
  onSelectProfileStudent?: (id: number | null) => void;
  onRefresh: () => Promise<void>;
  onNotify: (message: string) => void;
  onGoHome: () => void;
  onOpenQuiz: () => void;
  onOpenGames: () => void;
  onOpenLetters: () => void;
  onLogout: () => void;
}

const OWNER_ONLY_PAGES: ErpPage[] = [
  'dash',
  'tch',
  'lead',
  'finrep',
  'fee',
  'pay',
  'portals',
  'acc',
  'set',
  'cmsg',
  'regusers',
  'cms',
];

function initials(name?: string): string {
  return (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

const PAGE_TITLES: Record<ErpPage, string> = {
  dash: 'dashboard',
  stu: 'students',
  tch: 'teachers',
  lead: 'admissions',
  tt: 'timetable',
  crs: 'courses',
  qprog: 'quranProgress',
  taj: 'tajweed',
  hifz: 'hifz',
  quizhub: 'quizzesGames',
  att: 'attendance',
  lsn: 'lessons',
  fb: 'feedback',
  comm: 'communication',
  rep: 'monthlyReports',
  attrep: 'attendanceReports',
  alerts: 'smartAlerts',
  finrep: 'financialReports',
  fee: 'fees',
  pay: 'payroll',
  portals: 'portals',
  acc: 'accounts',
  set: 'settings',
  cmsg: 'contactMessages',
  regusers: 'registeredUsers',
  cms: 'websiteCms',
};

export const ErpWorkspace: React.FC<ErpWorkspaceProps> = ({
  user,
  data,
  activePage: controlledPage,
  profileStudentId: controlledProfileId,
  peersCount,
  lastSynced,
  liveConnected,
  clockText,
  dateText,
  onSelectPage,
  onSelectProfileStudent,
  onRefresh,
  onNotify,
  onGoHome,
  onOpenQuiz,
  onOpenGames,
  onOpenLetters,
  onLogout,
}) => {
  const isOwner = user.role === 'owner';
  const [internalPage, setInternalPage] = useState<ErpPage>(isOwner ? 'dash' : 'stu');
  const [language, setLanguage] = useState<LanguageCode>(data.settings.defaultLanguage || 'en');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifPopover, setShowNotifPopover] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [modal, setModal] = useState<ActiveModalState>(null);
  const [internalProfileId, setInternalProfileId] = useState<number | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const page = controlledPage ?? internalPage;
  const setPage = (next: ErpPage) => {
    setInternalPage(next);
    onSelectPage?.(next);
  };
  const profileStudentId =
    controlledProfileId !== undefined ? controlledProfileId : internalProfileId;
  const setProfileStudentId = (nextId: number | null) => {
    setInternalProfileId(nextId);
    onSelectProfileStudent?.(nextId);
  };

  const todayISO = new Date().toISOString().slice(0, 10);
  const defCur = data.settings.defaultCurrency || 'PKR';

  const activePage: ErpPage = !isOwner && OWNER_ONLY_PAGES.includes(page) ? 'stu' : page;
  const activePageTitle = tr(language, PAGE_TITLES[activePage] || 'dashboard');

  const teacherName = (tid: number | null | undefined) => {
    if (!tid) return '—';
    return data.teachers.find((t) => t.id === tid)?.name || '—';
  };

  const attendanceMapForDate = (date: string) => {
    const map = new Map<number, AttendanceCode>();
    for (const a of data.attendance) {
      if (a.date === date) map.set(a.studentId, a.status);
    }
    return map;
  };

  const todayMarks = useMemo(() => attendanceMapForDate(selectedDate), [data.attendance, selectedDate]);

  const studentPaidForMonth = (studentId: number, month: string) =>
    data.fees
      .filter((f) => f.studentId === studentId && f.month === month)
      .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  const teacherPaidForMonth = (teacherId: number, month: string) =>
    data.salaries
      .filter((s) => s.teacherId === teacherId && s.month === month)
      .reduce((sum, s) => sum + Number(s.amount || 0), 0);

  const handleTwoStepDelete = (key: string, action: () => Promise<void>) => {
    if (confirmDeleteKey === key) {
      setConfirmDeleteKey(null);
      void action();
      return;
    }
    setConfirmDeleteKey(key);
    window.setTimeout(() => {
      setConfirmDeleteKey((prev) => (prev === key ? null : prev));
    }, 2400);
  };

  const saveStudent = async (
    payload: Record<string, unknown>,
    existingId?: number,
    enrollLeadId?: number
  ) => {
    try {
      if (enrollLeadId) {
        await apiFetch(`/api/erp/leads/${enrollLeadId}/enroll`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onNotify('Student enrolled');
      } else if (existingId) {
        await apiFetch(`/api/erp/students/${existingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        onNotify('Student updated');
      } else {
        await apiFetch('/api/erp/students', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onNotify('Student added');
      }
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not save student');
      throw err;
    }
  };

  const saveTeacher = async (payload: Record<string, unknown>, existingId?: number) => {
    try {
      if (existingId) {
        await apiFetch(`/api/erp/teachers/${existingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        onNotify('Teacher updated');
      } else {
        await apiFetch('/api/erp/teachers', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onNotify('Teacher added');
      }
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not save teacher');
      throw err;
    }
  };

  const saveTimetable = async (payload: Record<string, unknown>) => {
    try {
      await apiFetch('/api/erp/timetable', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      onNotify('Class scheduled');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not schedule class');
      throw err;
    }
  };

  const saveLead = async (payload: Record<string, unknown>) => {
    try {
      await apiFetch('/api/erp/leads', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      onNotify('Inquiry added');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not add inquiry');
      throw err;
    }
  };

  const markAttendance = async (studentId: number, status: AttendanceCode) => {
    try {
      await apiFetch('/api/erp/attendance', {
        method: 'POST',
        body: JSON.stringify({ date: selectedDate, studentId, status }),
      });
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not mark attendance');
    }
  };

  const markAllPresent = async () => {
    try {
      await apiFetch('/api/erp/attendance', {
        method: 'POST',
        body: JSON.stringify({ date: selectedDate, markAll: true }),
      });
      onNotify('All students marked present');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not update attendance');
    }
  };

  const exportCsv = () => {
    const q = (v: unknown) => {
      let s = String(v ?? '');
      if (/^[=@]|^[+\-](?![0-9])/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows = [
      ['Code', 'Name', 'Age', 'Parent', 'WhatsApp', 'Country', 'Timezone', 'Course', 'Days', 'Time', 'Teacher', 'Currency', 'Monthly fee'],
      ...data.students.map((s) => [
        s.studentCode || '',
        s.name,
        s.age ?? '',
        s.parent,
        s.phone || '',
        s.country,
        s.timezone || 'UTC',
        s.course,
        s.days,
        s.time,
        teacherName(s.teacherId),
        s.currency || defCur,
        s.fee ?? 0,
      ]),
    ];
    const csv = rows.map((r) => r.map(q).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `students-${todayISO}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const downloadBackup = async () => {
    try {
      const payload = await apiFetch<Record<string, unknown>>('/api/erp/backup');
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aqa-backup-${todayISO}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify('Backup downloaded');
    } catch (err: any) {
      onNotify(err?.message || 'Backup failed');
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await apiFetch<{ count: number }>('/api/erp/restore', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      onNotify(`Restored ${res.count} records`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Invalid backup file');
    } finally {
      e.target.value = '';
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 480 * 1024) {
      onNotify('Please select an image smaller than 480 KB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const result = typeof reader.result === 'string' ? reader.result : '';
        await apiFetch('/api/erp/settings/logo', {
          method: 'POST',
          body: JSON.stringify({ logoDataUrl: result }),
        });
        onNotify('Academy logo updated');
        await onRefresh();
      } catch (err: any) {
        onNotify(err?.message || 'Failed to upload logo');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const resetLogo = async () => {
    try {
      await apiFetch('/api/erp/settings/logo', {
        method: 'POST',
        body: JSON.stringify({ logoDataUrl: '' }),
      });
      onNotify('Reset to default academy logo');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not reset logo');
    }
  };

  const collectedThisMonth = data.fees
    .filter((f) => f.month === selectedMonth)
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const expectedThisMonth = data.students.reduce(
    (sum, s) => sum + Math.max(0, Number(s.fee || 0) - Number(s.discount || 0) - Number(s.scholarship || 0)),
    0
  );
  const pendingThisMonth = Math.max(expectedThisMonth - collectedThisMonth, 0);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.students.filter(
      (s) =>
        (!courseFilter || s.course === courseFilter) &&
        (!q ||
          s.name.toLowerCase().includes(q) ||
          (s.studentCode || '').toLowerCase().includes(q) ||
          s.parent.toLowerCase().includes(q))
    );
  }, [data.students, courseFilter, searchQuery]);

  const countByStatus = (code: AttendanceCode) =>
    data.students.filter((s) => todayMarks.get(s.id) === code).length;

  const monthAbsencesForStudent = (studentId: number) => {
    const ym = selectedDate.slice(0, 7);
    return data.attendance.filter(
      (a) => a.studentId === studentId && a.date.slice(0, 7) === ym && a.status === 'A'
    ).length;
  };

  const unreadNotifs = data.notifications.filter((n) => !n.isRead).length;
  const pendingReportCount = data.monthlyReports.filter(
    (r) => r.month === selectedMonth && (r.status === 'draft' || r.status === 'reviewed')
  ).length;
  const profileStudent = profileStudentId ? data.students.find((s) => s.id === profileStudentId) || null : null;

  return (
    <div className="grid min-h-screen grid-cols-1 bg-white md:grid-cols-[255px_1fr]">
      <ErpSidebar
        role={user.role}
        activePage={activePage}
        academyName={data.settings.academyName}
        logoUrl={data.settings.logoUrl}
        language={language}
        liveConnected={liveConnected}
        lastSynced={lastSynced}
        alertCount={data.alerts.length}
        pendingReportCount={pendingReportCount}
        onSelectPage={(next) => {
          setPage(next);
          setSearchQuery('');
          setCourseFilter('');
        }}
        onGoHome={onGoHome}
        onOpenQuiz={onOpenQuiz}
        onOpenGames={onOpenGames}
        onOpenLetters={onOpenLetters}
        onChangeOwnPassword={() => setModal({ type: 'changeOwnPassword' })}
        onLogout={onLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content */}
      <div className="min-w-0 bg-white">
        <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-[#e4e8f0] bg-white/95 px-4 py-3 backdrop-blur-sm md:px-7 no-print">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex cursor-pointer items-center rounded-lg border border-[#e4e8f0] p-2 text-[#0b1b3d] md:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <h2 className="mr-auto text-lg font-bold text-[#0b1b3d] sm:text-xl">{activePageTitle}</h2>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1d2b53] transition hover:bg-[#f1f4fb] md:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </button>

          <span className="hidden text-[13px] text-[#5b6b8f] lg:inline">{dateText}</span>
          <span className="tabular-nums text-sm font-bold text-[#2a56c6]">{clockText}</span>

          {/* EN / UR Language Toggle */}
          <button
            type="button"
            onClick={() => setLanguage((l) => (l === 'en' ? 'ur' : 'en'))}
            className="cursor-pointer rounded-lg border border-[#e4e8f0] bg-[#f8fafc] px-2.5 py-1 text-[11px] font-bold text-[#0b1b3d]"
            title="Switch Interface Language"
          >
            {language === 'en' ? 'EN' : 'اردو'}
          </button>

          {/* Notification Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotifPopover((v) => !v)}
              className="relative cursor-pointer rounded-lg border border-[#e4e8f0] p-1.5 text-[#0b1b3d] hover:bg-[#f1f4fb]"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-[#d04a3f] text-[9px] font-bold text-white">
                  {unreadNotifs}
                </span>
              )}
            </button>
            {showNotifPopover && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#e4e8f0] bg-white p-3 shadow-2xl z-30">
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#0b1b3d]">
                  <span>Recent Notifications</span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNotifPopover(false);
                      setPage('comm');
                    }}
                    className="cursor-pointer text-[#2a56c6]"
                  >
                    Open Center
                  </button>
                </div>
                {data.notifications.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#5b6b8f]">No notifications</p>
                ) : (
                  <div className="space-y-1.5 max-h-60 overflow-y-auto">
                    {data.notifications.slice(0, 6).map((n) => (
                      <div key={n.id} className="rounded-lg border border-[#e4e8f0] p-2 text-xs">
                        <div className="font-bold text-[#0b1b3d]">{n.title}</div>
                        <div className="text-[#5b6b8f]">{n.message}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <span className="hidden sm:inline rounded-full bg-[#16905f]/12 px-2.5 py-1 text-[11px] font-semibold text-[#16905f] tabular-nums">
            ● {peersCount} online
          </span>
          <div
            title={user.name}
            className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-[#0b1b3d] text-xs font-bold text-[#d4a437]"
          >
            {initials(user.name)}
          </div>
        </header>

        <main className="mx-auto max-w-[1320px] px-4 py-6 pb-14 md:px-7">
          {activePage === 'dash' && isOwner && (
            <DashboardView
              data={data}
              selectedDate={selectedDate}
              selectedMonth={selectedMonth}
              onNavigate={setPage}
              onOpenModal={setModal}
              onOpenStudent={setProfileStudentId}
              onNotify={onNotify}
            />
          )}

          {/* STUDENTS (OWNER VIEW) */}
          {activePage === 'stu' && isOwner && (
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2.5">
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search students, code, parent…"
                  className="rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-2 text-sm focus:border-transparent focus:outline-2 focus:outline-[#d4a437]"
                />
                <select
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                  className="rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-2 text-sm focus:border-transparent focus:outline-2 focus:outline-[#d4a437]"
                >
                  <option value="">All courses</option>
                  {COURSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <div className="ml-auto flex gap-2">
                  <button
                    type="button"
                    onClick={exportCsv}
                    className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53] hover:bg-[#f8fafc]"
                  >
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal({ type: 'addStudent' })}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d] hover:brightness-95"
                  >
                    <Plus className="h-4 w-4" />
                    Add student
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                      <th className="px-4 py-3 text-left font-semibold">Student</th>
                      <th className="px-4 py-3 text-left font-semibold">Course &amp; Status</th>
                      <th className="px-4 py-3 text-left font-semibold">Teacher</th>
                      <th className="px-4 py-3 text-left font-semibold">Lesson</th>
                      <th className="px-4 py-3 text-left font-semibold">Net Fee</th>
                      <th className="px-4 py-3 text-left font-semibold">This month</th>
                      <th className="px-4 py-3 text-right font-semibold" />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-[#5b6b8f]">
                          No students found.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((s) => {
                        const paidAmt = studentPaidForMonth(s.id, selectedMonth);
                        const feeAmt = Math.max(0, Number(s.fee || 0) - Number(s.discount || 0) - Number(s.scholarship || 0));
                        const cur = s.currency || defCur;
                        const les = data.lessons.find((l) => l.studentId === s.id);
                        const statusLabel = !feeAmt
                          ? 'Fee not set'
                          : paidAmt >= feeAmt
                            ? 'Paid'
                            : paidAmt > 0
                              ? 'Partial'
                              : 'Due';
                        const statusCls = !feeAmt
                          ? 'bg-[#c98a10]/15 text-[#c98a10]'
                          : paidAmt >= feeAmt
                            ? 'bg-[#16905f]/15 text-[#16905f]'
                            : paidAmt > 0
                              ? 'bg-[#c98a10]/15 text-[#c98a10]'
                              : 'bg-[#d04a3f]/15 text-[#d04a3f]';
                        const delKey = `stu-${s.id}`;
                        return (
                          <tr key={s.id} className="border-b border-[#e4e8f0] last:border-0 hover:bg-[#f8fafc]/60">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <StudentAvatar student={s} size="sm" />
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => setProfileStudentId(s.id)}
                                    className="cursor-pointer font-bold text-[#0b1b3d] hover:text-[#2a56c6] hover:underline"
                                  >
                                    {s.name}
                                  </button>
                                  <div className="text-xs text-[#5b6b8f]">
                                    {[s.studentCode, s.phone, s.country, s.timezone].filter(Boolean).join(' · ') || '—'}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div>{s.course}</div>
                              <div className="text-[11px] text-[#5b6b8f] uppercase">{s.status || 'active'}</div>
                            </td>
                            <td className="px-4 py-3">{teacherName(s.teacherId)}</td>
                            <td className="px-4 py-3">{les?.lesson || '—'}</td>
                            <td className="px-4 py-3 tabular-nums">{formatMoney(feeAmt, cur)}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusCls}`}>
                                {statusLabel}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setProfileStudentId(s.id)}
                                className="mr-1.5 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0b1b3d] px-2.5 py-1 text-xs font-semibold text-[#d4a437]"
                              >
                                <Eye className="h-3 w-3" />
                                Profile
                              </button>
                              <button
                                type="button"
                                onClick={() => setModal({ type: 'editStudent', student: s })}
                                className="mr-1.5 cursor-pointer rounded-lg border border-[#e4e8f0] px-2.5 py-1 text-xs font-semibold text-[#1d2b53] hover:bg-[#f8fafc]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleTwoStepDelete(delKey, async () => {
                                    await apiFetch(`/api/erp/students/${s.id}`, { method: 'DELETE' });
                                    onNotify('Student removed');
                                    await onRefresh();
                                  })
                                }
                                className="cursor-pointer rounded-lg bg-[#d04a3f]/12 px-2.5 py-1 text-xs font-semibold text-[#d04a3f] hover:bg-[#d04a3f]/20"
                              >
                                {confirmDeleteKey === delKey ? 'Sure?' : 'Delete'}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STUDENTS (TEACHER VIEW) */}
          {activePage === 'stu' && !isOwner && (
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2.5">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                  className="rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-2 text-sm"
                />
                <span className="rounded-full bg-[#16905f]/15 px-2.5 py-1 text-xs font-semibold text-[#16905f] tabular-nums">
                  Present {countByStatus('P')}
                </span>
                <span className="rounded-full bg-[#d04a3f]/15 px-2.5 py-1 text-xs font-semibold text-[#d04a3f] tabular-nums">
                  Absent {countByStatus('A')}
                </span>
                <span className="rounded-full bg-[#c98a10]/15 px-2.5 py-1 text-xs font-semibold text-[#c98a10] tabular-nums">
                  No class {countByStatus('L')}
                </span>
                <div className="ml-auto flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModal({ type: 'addStudent' })}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53] hover:bg-[#f8fafc]"
                  >
                    <Plus className="h-4 w-4" />
                    Add student
                  </button>
                  {data.students.length > 0 && (
                    <button
                      type="button"
                      onClick={markAllPresent}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d] hover:brightness-95"
                    >
                      <Check className="h-4 w-4" />
                      Mark all present
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                      <th className="px-4 py-3 text-left font-semibold">Student</th>
                      <th className="px-4 py-3 text-left font-semibold">Course</th>
                      <th className="px-4 py-3 text-left font-semibold">Current lesson</th>
                      <th className="px-4 py-3 text-left font-semibold">Absent this month</th>
                      <th className="px-4 py-3 text-left font-semibold">Today</th>
                      <th className="px-4 py-3 text-right font-semibold" />
                    </tr>
                  </thead>
                  <tbody>
                    {data.students.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#5b6b8f]">
                          No students assigned to you yet. Ask the owner.
                        </td>
                      </tr>
                    ) : (
                      data.students.map((s) => {
                        const les = data.lessons.find((l) => l.studentId === s.id);
                        const abs = monthAbsencesForStudent(s.id);
                        const mark = todayMarks.get(s.id);
                        return (
                          <tr key={s.id} className="border-b border-[#e4e8f0] last:border-0">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <StudentAvatar student={s} size="sm" />
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => setProfileStudentId(s.id)}
                                    className="cursor-pointer font-bold text-[#0b1b3d] hover:underline"
                                  >
                                    {s.name}
                                  </button>
                                  <div className="text-xs text-[#5b6b8f]">
                                    {[s.country, s.days, s.time].filter(Boolean).join(' · ') || '—'}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">{s.course}</td>
                            <td className="px-4 py-3">
                              {les ? (
                                <div>
                                  <b>{les.lesson}</b>
                                  {les.note && <div className="text-xs text-[#5b6b8f]">{les.note}</div>}
                                </div>
                              ) : (
                                <span className="text-[#5b6b8f]">Not set</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                                  abs > 0
                                    ? 'bg-[#d04a3f]/15 text-[#d04a3f]'
                                    : 'bg-[#16905f]/15 text-[#16905f]'
                                }`}
                              >
                                {abs}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="inline-flex overflow-hidden rounded-[10px] border border-[#e4e8f0]">
                                {(
                                  [
                                    ['P', 'Present', 'bg-[#16905f] text-white'],
                                    ['A', 'Absent', 'bg-[#d04a3f] text-white'],
                                    ['T', 'Late', 'bg-[#7c5cc4] text-white'],
                                    ['L', 'No class', 'bg-[#c98a10] text-white'],
                                  ] as const
                                ).map(([code, label, onCls]) => (
                                  <button
                                    key={code}
                                    type="button"
                                    onClick={() => markAttendance(s.id, code)}
                                    className={`cursor-pointer px-2.5 py-1.5 text-xs font-semibold transition ${
                                      mark === code ? onCls : 'text-[#5b6b8f] hover:bg-[#f8fafc]'
                                    }`}
                                  >
                                    {label}
                                  </button>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setProfileStudentId(s.id)}
                                className="mr-1.5 cursor-pointer rounded-lg bg-[#0b1b3d] px-2.5 py-1 text-xs font-semibold text-[#d4a437]"
                              >
                                Profile
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setModal({ type: 'updateLesson', student: s, lesson: les })
                                }
                                className="cursor-pointer rounded-lg border border-[#e4e8f0] px-2.5 py-1 text-xs font-semibold text-[#1d2b53]"
                              >
                                Update lesson
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TEACHERS (OWNER) */}
          {activePage === 'tch' && isOwner && (
            <div>
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setModal({ type: 'addTeacher' })}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d] hover:brightness-95"
                >
                  <Plus className="h-4 w-4" />
                  Add teacher
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.teachers.length === 0 ? (
                  <div className="col-span-full rounded-2xl border border-[#e4e8f0] bg-white p-8 text-center text-[#5b6b8f]">
                    No teachers yet.
                  </div>
                ) : (
                  data.teachers.map((t) => {
                    const count = data.students.filter((s) => s.teacherId === t.id).length;
                    const delKey = `tch-${t.id}`;
                    return (
                      <div
                        key={t.id}
                        className="rounded-2xl border border-[#e4e8f0] bg-white p-5 shadow-[0_2px_10px_#0b1b3d0a]"
                      >
                        <div className="flex items-center gap-3">
                          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0b1b3d] text-xs font-bold text-[#d4a437]">
                            {initials(t.name)}
                          </div>
                          <div>
                            <b className="block text-[#1d2b53]">{t.name}</b>
                            <span className="text-xs text-[#5b6b8f]">
                              {t.hasLogin ? 'Login ready' : 'No login yet'} · {t.timezone || 'UTC'}
                            </span>
                          </div>
                        </div>
                        <p className="my-3.5 text-sm text-[#5b6b8f] tabular-nums">
                          {t.phone || '—'} {t.email ? `· ${t.email}` : ''}
                          <br />
                          {count} students · {formatMoney(t.salary, 'PKR')}/mo
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setModal({ type: 'editTeacher', teacher: t })}
                            className="cursor-pointer rounded-lg border border-[#e4e8f0] px-3 py-1.5 text-xs font-semibold text-[#1d2b53]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleTwoStepDelete(delKey, async () => {
                                await apiFetch(`/api/erp/teachers/${t.id}`, { method: 'DELETE' });
                                onNotify('Teacher removed');
                                await onRefresh();
                              })
                            }
                            className="cursor-pointer rounded-lg bg-[#d04a3f]/12 px-3 py-1.5 text-xs font-semibold text-[#d04a3f]"
                          >
                            {confirmDeleteKey === delKey ? 'Sure?' : 'Delete'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ATTENDANCE */}
          {activePage === 'att' && (
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2.5">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                  className="rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-2 text-sm"
                />
                <span className="rounded-full bg-[#16905f]/15 px-2.5 py-1 text-xs font-semibold text-[#16905f] tabular-nums">
                  Present {countByStatus('P')}
                </span>
                <span className="rounded-full bg-[#d04a3f]/15 px-2.5 py-1 text-xs font-semibold text-[#d04a3f] tabular-nums">
                  Absent {countByStatus('A')}
                </span>
                <span className="rounded-full bg-[#7c5cc4]/15 px-2.5 py-1 text-xs font-semibold text-[#7c5cc4] tabular-nums">
                  Late {countByStatus('T')}
                </span>
                <span className="rounded-full bg-[#c98a10]/15 px-2.5 py-1 text-xs font-semibold text-[#c98a10] tabular-nums">
                  No class {countByStatus('L')}
                </span>
                <button
                  type="button"
                  onClick={markAllPresent}
                  className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d] hover:brightness-95"
                >
                  <Check className="h-4 w-4" />
                  Mark all present
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                      <th className="px-4 py-3 text-left font-semibold">Student</th>
                      <th className="px-4 py-3 text-left font-semibold">Course</th>
                      <th className="px-4 py-3 text-left font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.students.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-[#5b6b8f]">
                          Add students first.
                        </td>
                      </tr>
                    ) : (
                      data.students.map((s) => {
                        const mark = todayMarks.get(s.id);
                        return (
                          <tr key={s.id} className="border-b border-[#e4e8f0] last:border-0">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <StudentAvatar student={s} size="sm" />
                                <b>{s.name}</b>
                              </div>
                            </td>
                            <td className="px-4 py-3">{s.course}</td>
                            <td className="px-4 py-3">
                              <div className="inline-flex overflow-hidden rounded-[10px] border border-[#e4e8f0]">
                                {(
                                  [
                                    ['P', 'Present', 'bg-[#16905f] text-white'],
                                    ['A', 'Absent', 'bg-[#d04a3f] text-white'],
                                    ['T', 'Late', 'bg-[#7c5cc4] text-white'],
                                    ['L', 'No class', 'bg-[#c98a10] text-white'],
                                  ] as const
                                ).map(([code, label, onCls]) => (
                                  <button
                                    key={code}
                                    type="button"
                                    onClick={() => markAttendance(s.id, code)}
                                    className={`cursor-pointer px-3 py-1.5 text-xs font-semibold transition ${
                                      mark === code ? onCls : 'text-[#5b6b8f] hover:bg-[#f8fafc]'
                                    }`}
                                  >
                                    {label}
                                  </button>
                                ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TIMETABLE */}
          {activePage === 'tt' && (
            <TimetableView
              user={user}
              data={data}
              onAddClass={() =>
                data.students.length ? setModal({ type: 'addTimetable' }) : onNotify('Add a student first')
              }
              onRefresh={onRefresh}
              onNotify={onNotify}
            />
          )}

          {/* ADMISSIONS PIPELINE (OWNER) */}
          {activePage === 'lead' && isOwner && (
            <div>
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setModal({ type: 'addLead' })}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d] hover:brightness-95"
                >
                  <Plus className="h-4 w-4" />
                  New inquiry
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-6">
                {(
                  [
                    ['new', 'New'],
                    ['under_review', 'Review'],
                    ['trial', 'Trial'],
                    ['approved', 'Approved'],
                    ['enrolled', 'Enrolled'],
                    ['rejected', 'Rejected'],
                  ] as Array<[LeadStatus, string]>
                ).map(([st, label]) => {
                  const list = data.leads.filter((l) => l.status === st);
                  return (
                    <div key={st} className="grid content-start gap-2.5 rounded-2xl bg-[#f5f7fc] p-3">
                      <h4 className="px-1.5 pt-1 text-xs font-semibold uppercase tracking-wider text-[#5b6b8f] tabular-nums">
                        {label} · {list.length}
                      </h4>
                      {list.map((l) => {
                        const delKey = `lead-${l.id}`;
                        return (
                          <div
                            key={l.id}
                            className="rounded-2xl border border-[#e4e8f0] bg-white p-3 shadow-[0_2px_8px_#0b1b3d08]"
                          >
                            <b className="text-sm text-[#1d2b53]">{l.name}</b>
                            <div className="mt-0.5 text-xs text-[#5b6b8f]">
                              {l.phone || '—'} · {l.course}
                            </div>
                            {l.notes && <div className="mt-1 text-[11px] text-[#5b6b8f]">{l.notes}</div>}
                            <div className="mt-2.5 flex flex-wrap gap-1">
                              {st !== 'enrolled' && st !== 'rejected' && (
                                <select
                                  value={st}
                                  onChange={async (e) => {
                                    await apiFetch(`/api/erp/leads/${l.id}`, {
                                      method: 'PATCH',
                                      body: JSON.stringify({ status: e.target.value }),
                                    });
                                    await onRefresh();
                                  }}
                                  className="rounded-lg border border-[#e4e8f0] px-1.5 py-1 text-[11px] font-semibold text-[#1d2b53]"
                                >
                                  <option value="new">New</option>
                                  <option value="under_review">Review</option>
                                  <option value="trial">Trial</option>
                                  <option value="approved">Approved</option>
                                  <option value="rejected">Rejected</option>
                                </select>
                              )}
                              {st !== 'enrolled' && (
                                <button
                                  type="button"
                                  onClick={() => setModal({ type: 'enrollLead', lead: l })}
                                  className="cursor-pointer rounded-lg bg-[#d4a437] px-2 py-1 text-[11px] font-semibold text-[#0b1b3d]"
                                >
                                  Enroll
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleTwoStepDelete(delKey, async () => {
                                    await apiFetch(`/api/erp/leads/${l.id}`, { method: 'DELETE' });
                                    await onRefresh();
                                  })
                                }
                                className="cursor-pointer rounded-lg bg-[#d04a3f]/12 px-2 py-1 text-[11px] font-semibold text-[#d04a3f]"
                              >
                                {confirmDeleteKey === delKey ? 'Sure?' : 'Del'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PARENT FEEDBACK */}
          {activePage === 'fb' && (
            <div>
              {(() => {
                const avg =
                  data.feedback.length > 0
                    ? (
                        data.feedback.reduce((sum, f) => sum + Number(f.rating || 0), 0) /
                        data.feedback.length
                      ).toFixed(1)
                    : '—';
                return (
                  <>
                    <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:max-w-lg">
                      <div className="flex items-center gap-3.5 rounded-2xl border border-[#e4e8f0] bg-white p-5 shadow-[0_2px_10px_#0b1b3d0a]">
                        <div className="grid h-11 w-11 place-items-center rounded-[13px] bg-[#d4a437]/20 text-[#c98a10]">
                          <Heart className="h-5 w-5" />
                        </div>
                        <div>
                          <b className="block text-2xl text-[#c98a10] tabular-nums">{avg}</b>
                          <span className="text-xs text-[#5b6b8f]">Average rating</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3.5 rounded-2xl border border-[#e4e8f0] bg-white p-5 shadow-[0_2px_10px_#0b1b3d0a]">
                        <div className="grid h-11 w-11 place-items-center rounded-[13px] bg-[#3a63c9]/15 text-[#3a63c9]">
                          <Users className="h-5 w-5" />
                        </div>
                        <div>
                          <b className="block text-2xl text-[#3a63c9] tabular-nums">
                            {data.feedback.length}
                          </b>
                          <span className="text-xs text-[#5b6b8f]">Feedback received</span>
                        </div>
                      </div>
                    </div>

                    <div className="mb-4 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          data.students.length
                            ? setModal({ type: 'addFeedback' })
                            : onNotify('Add a student first')
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d] hover:brightness-95"
                      >
                        <Plus className="h-4 w-4" />
                        Record feedback
                      </button>
                    </div>

                    <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                            <th className="px-4 py-3 text-left font-semibold">Date</th>
                            <th className="px-4 py-3 text-left font-semibold">Student</th>
                            <th className="px-4 py-3 text-left font-semibold">Parent</th>
                            <th className="px-4 py-3 text-left font-semibold">Rating</th>
                            <th className="px-4 py-3 text-left font-semibold">Comments</th>
                            <th className="px-4 py-3 text-right font-semibold" />
                          </tr>
                        </thead>
                        <tbody>
                          {data.feedback.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-[#5b6b8f]">
                                No feedback yet.
                              </td>
                            </tr>
                          ) : (
                            data.feedback.map((f) => {
                              const stu = data.students.find((s) => s.id === f.studentId);
                              const ratingCls =
                                f.rating >= 4
                                  ? 'bg-[#16905f]/15 text-[#16905f]'
                                  : f.rating === 3
                                    ? 'bg-[#c98a10]/15 text-[#c98a10]'
                                    : 'bg-[#d04a3f]/15 text-[#d04a3f]';
                              const delKey = `fb-${f.id}`;
                              return (
                                <tr key={f.id} className="border-b border-[#e4e8f0] last:border-0">
                                  <td className="px-4 py-3 tabular-nums">{f.date}</td>
                                  <td className="px-4 py-3">
                                    <b>{stu?.name || '—'}</b>
                                  </td>
                                  <td className="px-4 py-3">{f.parent || stu?.parent || '—'}</td>
                                  <td className="px-4 py-3">
                                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${ratingCls}`}>
                                      {'★'.repeat(Math.max(1, Math.min(5, f.rating)))}
                                    </span>
                                  </td>
                                  <td className="min-w-[220px] whitespace-normal px-4 py-3">
                                    {f.comments}
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    {isOwner && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleTwoStepDelete(delKey, async () => {
                                            await apiFetch(`/api/erp/feedback/${f.id}`, {
                                              method: 'DELETE',
                                            });
                                            await onRefresh();
                                          })
                                        }
                                        className="cursor-pointer rounded-lg bg-[#d04a3f]/12 px-2.5 py-1 text-xs font-semibold text-[#d04a3f]"
                                      >
                                        {confirmDeleteKey === delKey ? 'Sure?' : 'Delete'}
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* ACADEMIC MODULES */}
          {activePage === 'crs' && (
            <CoursesView user={user} data={data} onRefresh={onRefresh} onNotify={onNotify} />
          )}
          {activePage === 'qprog' && (
            <QuranProgressView
              user={user}
              data={data}
              onRefresh={onRefresh}
              onNotify={onNotify}
              onOpenStudent={setProfileStudentId}
            />
          )}
          {activePage === 'taj' && (
            <TajweedView user={user} data={data} onRefresh={onRefresh} onNotify={onNotify} />
          )}
          {activePage === 'hifz' && (
            <HifzView user={user} data={data} onRefresh={onRefresh} onNotify={onNotify} />
          )}
          {activePage === 'quizhub' && (
            <QuizzesHubView
              user={user}
              data={data}
              onRefresh={onRefresh}
              onNotify={onNotify}
              onLaunchQuiz={onOpenQuiz}
              onLaunchGames={onOpenGames}
              onLaunchLetters={onOpenLetters}
              onOpenStudent={setProfileStudentId}
            />
          )}

          {/* DAILY OPERATIONS & REPORTS */}
          {activePage === 'lsn' && (
            <LessonsLogView data={data} onRefresh={onRefresh} onNotify={onNotify} />
          )}
          {activePage === 'comm' && (
            <CommunicationView data={data} onRefresh={onRefresh} onNotify={onNotify} />
          )}
          {activePage === 'rep' && (
            <MonthlyReportsView
              user={user}
              data={data}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              onRefresh={onRefresh}
              onNotify={onNotify}
            />
          )}
          {activePage === 'attrep' && (
            <AttendanceReportsView
              data={data}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              onOpenStudent={setProfileStudentId}
            />
          )}
          {activePage === 'alerts' && (
            <SmartAlertsView data={data} onOpenStudent={setProfileStudentId} />
          )}
          {activePage === 'finrep' && isOwner && (
            <FinancialReportsView
              data={data}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
            />
          )}

          {/* FEES (OWNER) */}
          {activePage === 'fee' && isOwner && (
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2.5">
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                  className="rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-2 text-sm"
                />
                <span className="rounded-full bg-[#16905f]/15 px-3 py-1 text-xs font-semibold text-[#16905f] tabular-nums">
                  Collected {formatMoney(collectedThisMonth, defCur)}
                </span>
                <span className="rounded-full bg-[#d04a3f]/15 px-3 py-1 text-xs font-semibold text-[#d04a3f] tabular-nums">
                  Pending {formatMoney(pendingThisMonth, defCur)}
                </span>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                      <th className="px-4 py-3 text-left font-semibold">Student</th>
                      <th className="px-4 py-3 text-left font-semibold">Net Fee</th>
                      <th className="px-4 py-3 text-left font-semibold">Paid</th>
                      <th className="px-4 py-3 text-left font-semibold">Balance</th>
                      <th className="px-4 py-3 text-left font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold" />
                    </tr>
                  </thead>
                  <tbody>
                    {data.students.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#5b6b8f]">
                          Add students first.
                        </td>
                      </tr>
                    ) : (
                      data.students.map((s) => {
                        const paidAmt = studentPaidForMonth(s.id, selectedMonth);
                        const cur = s.currency || defCur;
                        const feeAmt = Math.max(0, Number(s.fee || 0) - Number(s.discount || 0) - Number(s.scholarship || 0));
                        const bal = Math.max(feeAmt - paidAmt, 0);
                        const statusLabel = bal === 0 ? 'Paid' : paidAmt > 0 ? 'Partial' : 'Due';
                        const statusCls =
                          bal === 0
                            ? 'bg-[#16905f]/15 text-[#16905f]'
                            : paidAmt > 0
                              ? 'bg-[#c98a10]/15 text-[#c98a10]'
                              : 'bg-[#d04a3f]/15 text-[#d04a3f]';
                        return (
                          <tr key={s.id} className="border-b border-[#e4e8f0] last:border-0">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0b1b3d] text-xs font-bold text-[#d4a437]">
                                  {initials(s.name)}
                                </div>
                                <div>
                                  <b>{s.name}</b>
                                  {((s.discount || 0) > 0 || (s.scholarship || 0) > 0) && (
                                    <div className="text-[11px] text-[#16905f]">
                                      Discount/Scholarship applied
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 tabular-nums">{formatMoney(feeAmt, cur)}</td>
                            <td className="px-4 py-3 tabular-nums">{formatMoney(paidAmt, cur)}</td>
                            <td className="px-4 py-3 tabular-nums">{formatMoney(bal, cur)}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusCls}`}>
                                {statusLabel}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {bal > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setModal({ type: 'collectFee', student: s, suggested: bal })
                                  }
                                  className="cursor-pointer rounded-lg bg-[#d4a437] px-3 py-1 text-xs font-semibold text-[#0b1b3d]"
                                >
                                  Collect
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <h3 className="mt-6 mb-3 text-[15px] font-semibold text-[#2a56c6]">Recent payments</h3>
              <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                      <th className="px-4 py-3 text-left font-semibold">Date</th>
                      <th className="px-4 py-3 text-left font-semibold">Student</th>
                      <th className="px-4 py-3 text-left font-semibold">Month</th>
                      <th className="px-4 py-3 text-left font-semibold">Method</th>
                      <th className="px-4 py-3 text-left font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.fees.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-[#5b6b8f]">
                          No payments yet.
                        </td>
                      </tr>
                    ) : (
                      data.fees.slice(0, 15).map((f) => (
                        <tr key={f.id} className="border-b border-[#e4e8f0] last:border-0">
                          <td className="px-4 py-3 tabular-nums">{f.date}</td>
                          <td className="px-4 py-3">
                            {data.students.find((s) => s.id === f.studentId)?.name || '—'}
                          </td>
                          <td className="px-4 py-3 tabular-nums">{f.month}</td>
                          <td className="px-4 py-3">{f.method}</td>
                          <td className="px-4 py-3 font-semibold tabular-nums">
                            {formatMoney(f.amount, f.currency || defCur)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TEACHER PAYROLL (OWNER) */}
          {activePage === 'pay' && isOwner && (
            <div>
              {(() => {
                const totalSal = data.teachers.reduce((sum, t) => sum + Number(t.salary || 0), 0);
                const totalPaid = data.teachers.reduce(
                  (sum, t) => sum + teacherPaidForMonth(t.id, selectedMonth),
                  0
                );
                return (
                  <>
                    <div className="mb-4 flex flex-wrap items-center gap-2.5">
                      <input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                        className="rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-2 text-sm"
                      />
                      <span className="rounded-full bg-[#16905f]/15 px-3 py-1 text-xs font-semibold text-[#16905f] tabular-nums">
                        Paid {formatMoney(totalPaid, 'PKR')}
                      </span>
                      <span className="rounded-full bg-[#d04a3f]/15 px-3 py-1 text-xs font-semibold text-[#d04a3f] tabular-nums">
                        Pending {formatMoney(Math.max(totalSal - totalPaid, 0), 'PKR')}
                      </span>
                    </div>

                    <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                            <th className="px-4 py-3 text-left font-semibold">Teacher</th>
                            <th className="px-4 py-3 text-left font-semibold">Salary</th>
                            <th className="px-4 py-3 text-left font-semibold">Paid</th>
                            <th className="px-4 py-3 text-left font-semibold">Balance</th>
                            <th className="px-4 py-3 text-left font-semibold">Status</th>
                            <th className="px-4 py-3 text-right font-semibold" />
                          </tr>
                        </thead>
                        <tbody>
                          {data.teachers.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-[#5b6b8f]">
                                Add teachers first.
                              </td>
                            </tr>
                          ) : (
                            data.teachers.map((t) => {
                              const paidAmt = teacherPaidForMonth(t.id, selectedMonth);
                              const sal = Number(t.salary || 0);
                              const bal = Math.max(sal - paidAmt, 0);
                              const statusLabel = bal === 0 ? 'Paid' : paidAmt > 0 ? 'Partial' : 'Due';
                              const statusCls =
                                bal === 0
                                  ? 'bg-[#16905f]/15 text-[#16905f]'
                                  : paidAmt > 0
                                    ? 'bg-[#c98a10]/15 text-[#c98a10]'
                                    : 'bg-[#d04a3f]/15 text-[#d04a3f]';
                              return (
                                <tr key={t.id} className="border-b border-[#e4e8f0] last:border-0">
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-2.5">
                                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0b1b3d] text-xs font-bold text-[#d4a437]">
                                        {initials(t.name)}
                                      </div>
                                      <div>
                                        <b>{t.name}</b>
                                        <div className="text-xs text-[#5b6b8f]">{t.phone || '—'}</div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 tabular-nums">{formatMoney(sal, 'PKR')}</td>
                                  <td className="px-4 py-3 tabular-nums">{formatMoney(paidAmt, 'PKR')}</td>
                                  <td className="px-4 py-3 tabular-nums">{formatMoney(bal, 'PKR')}</td>
                                  <td className="px-4 py-3">
                                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusCls}`}>
                                      {statusLabel}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    {bal > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setModal({ type: 'paySalary', teacher: t, suggested: bal })
                                        }
                                        className="cursor-pointer rounded-lg bg-[#d4a437] px-3 py-1 text-xs font-semibold text-[#0b1b3d]"
                                      >
                                        Pay salary
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>

                    <h3 className="mt-6 mb-3 text-[15px] font-semibold text-[#2a56c6]">
                      Recent salary payments
                    </h3>
                    <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                            <th className="px-4 py-3 text-left font-semibold">Date</th>
                            <th className="px-4 py-3 text-left font-semibold">Teacher</th>
                            <th className="px-4 py-3 text-left font-semibold">Month</th>
                            <th className="px-4 py-3 text-left font-semibold">Method</th>
                            <th className="px-4 py-3 text-left font-semibold">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.salaries.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-[#5b6b8f]">
                                No payments yet.
                              </td>
                            </tr>
                          ) : (
                            data.salaries.slice(0, 10).map((s) => (
                              <tr key={s.id} className="border-b border-[#e4e8f0] last:border-0">
                                <td className="px-4 py-3 tabular-nums">{s.date}</td>
                                <td className="px-4 py-3">{teacherName(s.teacherId)}</td>
                                <td className="px-4 py-3 tabular-nums">{s.month}</td>
                                <td className="px-4 py-3">{s.method}</td>
                                <td className="px-4 py-3 font-semibold tabular-nums">
                                  {formatMoney(s.amount, 'PKR')}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* PARENT & STUDENT PORTAL ACCOUNTS */}
          {activePage === 'portals' && isOwner && (
            <PortalsManagementView data={data} onRefresh={onRefresh} onNotify={onNotify} />
          )}

          {/* SETTINGS & AUDIT LOG */}
          {activePage === 'set' && isOwner && (
            <SettingsAndAuditView data={data} onRefresh={onRefresh} onNotify={onNotify} />
          )}

          {/* ACCOUNTS & BACKUP (OWNER) */}
          {activePage === 'acc' && isOwner && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5 shadow-[0_2px_10px_#0b1b3d0a]">
                  <h3 className="mb-2 text-[15px] font-semibold text-[#2a56c6]">Owner password</h3>
                  <p className="mb-4 text-sm text-[#5b6b8f]">
                    Only you can open Fees, Teacher Payroll and this page.
                  </p>
                  <button
                    type="button"
                    onClick={() => setModal({ type: 'changeOwnPassword' })}
                    className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
                  >
                    Change owner password
                  </button>
                </div>

                <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5 shadow-[0_2px_10px_#0b1b3d0a]">
                  <h3 className="mb-2 text-[15px] font-semibold text-[#2a56c6]">Academy logo</h3>
                  <p className="mb-4 text-sm text-[#5b6b8f]">
                    Upload your own academy logo (PNG or JPG under 480 KB).
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
                    >
                      <Upload className="h-4 w-4" />
                      Upload logo
                    </button>
                    {data.settings.hasCustomLogo && (
                      <button
                        type="button"
                        onClick={resetLogo}
                        className="cursor-pointer rounded-[10px] border border-[#e4e8f0] px-4 py-2 text-sm font-semibold text-[#1d2b53]"
                      >
                        Reset
                      </button>
                    )}
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      hidden
                      onChange={handleLogoUpload}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5 shadow-[0_2px_10px_#0b1b3d0a]">
                  <h3 className="mb-2 text-[15px] font-semibold text-[#2a56c6]">Backup &amp; restore</h3>
                  <p className="mb-4 text-sm text-[#5b6b8f]">
                    Save all data to a JSON file and restore it anytime.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={downloadBackup}
                      className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
                    >
                      Download backup
                    </button>
                    <button
                      type="button"
                      onClick={() => restoreInputRef.current?.click()}
                      className="cursor-pointer rounded-[10px] border border-[#e4e8f0] px-4 py-2 text-sm font-semibold text-[#1d2b53]"
                    >
                      Restore
                    </button>
                    <input
                      ref={restoreInputRef}
                      type="file"
                      accept=".json"
                      hidden
                      onChange={handleRestoreFile}
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-[15px] font-semibold text-[#2a56c6]">Teacher logins</h3>
                <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                        <th className="px-4 py-3 text-left font-semibold">Teacher</th>
                        <th className="px-4 py-3 text-left font-semibold">Students</th>
                        <th className="px-4 py-3 text-left font-semibold">Login</th>
                        <th className="px-4 py-3 text-right font-semibold" />
                      </tr>
                    </thead>
                    <tbody>
                      {data.teachers.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-[#5b6b8f]">
                            Add teachers first.
                          </td>
                        </tr>
                      ) : (
                        data.teachers.map((t) => {
                          const count = data.students.filter((s) => s.teacherId === t.id).length;
                          return (
                            <tr key={t.id} className="border-b border-[#e4e8f0] last:border-0">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0b1b3d] text-xs font-bold text-[#d4a437]">
                                    {initials(t.name)}
                                  </div>
                                  <b>{t.name}</b>
                                </div>
                              </td>
                              <td className="px-4 py-3 tabular-nums">{count}</td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                    t.hasLogin
                                      ? 'bg-[#16905f]/15 text-[#16905f]'
                                      : 'bg-[#c98a10]/15 text-[#c98a10]'
                                  }`}
                                >
                                  {t.hasLogin ? 'Password set' : 'Not created yet'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setModal({ type: 'setTeacherPassword', teacher: t })}
                                  className="mr-1.5 cursor-pointer rounded-lg border border-[#e4e8f0] px-2.5 py-1 text-xs font-semibold text-[#1d2b53]"
                                >
                                  {t.hasLogin ? 'Change password' : 'Set password'}
                                </button>
                                {t.hasLogin && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await apiFetch(`/api/erp/teachers/${t.id}/password`, {
                                        method: 'DELETE',
                                      });
                                      onNotify('Teacher password cleared');
                                      await onRefresh();
                                    }}
                                    className="cursor-pointer rounded-lg bg-[#d04a3f]/12 px-2.5 py-1 text-xs font-semibold text-[#d04a3f]"
                                  >
                                    Reset
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* CONTACT MESSAGES (OWNER) */}
          {activePage === 'cmsg' && isOwner && <ContactMessagesPanel onNotify={onNotify} />}

          {/* REGISTERED FIREBASE STUDENTS (OWNER) */}
          {activePage === 'regusers' && isOwner && <RegisteredUsersPanel />}

          {/* WEBSITE CMS MANAGER (OWNER) */}
          {activePage === 'cms' && isOwner && <CmsManagerPanel onNotify={onNotify} />}
        </main>
      </div>

      {profileStudent && (
        <StudentProfileModal
          student={profileStudent}
          data={data}
          user={user}
          selectedMonth={selectedMonth}
          onEditStudent={() => {
            const target = profileStudent;
            setProfileStudentId(null);
            setModal({ type: 'editStudent', student: target });
          }}
          onRefresh={onRefresh}
          onNotify={onNotify}
          onClose={() => setProfileStudentId(null)}
        />
      )}

      <ErpModals
        modal={modal}
        role={user.role}
        teachers={data.teachers}
        students={data.students}
        today={todayISO}
        defaultCurrency={defCur}
        onClose={() => setModal(null)}
        onSaveStudent={saveStudent}
        onSaveTeacher={saveTeacher}
        onSaveTimetable={saveTimetable}
        onSaveLead={saveLead}
        onSaveFee={async (studentId, amount, method, currency, notes) => {
          await apiFetch('/api/erp/fees', {
            method: 'POST',
            body: JSON.stringify({ studentId, month: selectedMonth, amount, method, currency, notes }),
          });
          onNotify('Fee recorded');
          await onRefresh();
        }}
        onSaveSalary={async (teacherId, amount, method) => {
          await apiFetch('/api/erp/salaries', {
            method: 'POST',
            body: JSON.stringify({ teacherId, month: selectedMonth, amount, method }),
          });
          onNotify('Salary recorded');
          await onRefresh();
        }}
        onSaveLesson={async (studentId, lesson, note, extra) => {
          await apiFetch(`/api/erp/lessons/${studentId}`, {
            method: 'POST',
            body: JSON.stringify({ lesson, note, ...extra }),
          });
          onNotify('Lesson updated');
          await onRefresh();
        }}
        onSaveFeedback={async (payload) => {
          await apiFetch('/api/erp/feedback', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          onNotify('Feedback saved');
          await onRefresh();
        }}
        onSetTeacherPassword={async (teacherId, password) => {
          await apiFetch(`/api/erp/teachers/${teacherId}/password`, {
            method: 'POST',
            body: JSON.stringify({ password }),
          });
          onNotify('Teacher password saved');
          await onRefresh();
        }}
        onChangeOwnPassword={async (password) => {
          await apiFetch('/api/auth/change-password', {
            method: 'POST',
            body: JSON.stringify({ password }),
          });
          onNotify('Password changed');
        }}
      />
    </div>
  );
};
