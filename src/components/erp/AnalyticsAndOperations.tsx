import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CreditCard,
  DollarSign,
  FileBarChart,
  Filter,
  Heart,
  KeyRound,
  MessageSquare,
  Plus,
  Send,
  Shield,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import { convertCurrency, formatInTimezone, formatMoney } from '../../lib/i18n.ts';
import {
  COURSES,
  CURRENCIES,
  DAYS,
  TIMEZONES,
  type AttendanceCode,
  type CurrencyCode,
  type ErpBootstrapData,
  type ErpPage,
  type LessonStatus,
  type ParentRecord,
  type SessionUser,
  type TimetableStatus,
} from '../../types.ts';
import { BarChart, DonutChart } from '../ErpCharts.tsx';
import type { ActiveModalState } from '../ErpModals.tsx';

function initials(name?: string): string {
  return (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function monthOffsetISO(monthsAgo: number): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - monthsAgo);
  return d.toISOString().slice(0, 7);
}

function monthShortLabel(ym: string): string {
  return new Date(ym + '-15').toLocaleString('en', { month: 'short' });
}

/* ============================================================================
 * 1. EXPANDED ADMIN DASHBOARD (9 KPIs, Date Filters, Charts, Quick Actions, Smart Alerts)
 * ========================================================================== */
interface DashboardViewProps {
  data: ErpBootstrapData;
  selectedDate: string;
  selectedMonth: string;
  onNavigate: (page: ErpPage) => void;
  onOpenModal: (modal: ActiveModalState) => void;
  onOpenStudent: (studentId: number) => void;
  onNotify: (msg: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  selectedDate,
  selectedMonth,
  onNavigate,
  onOpenModal,
  onOpenStudent,
  onNotify,
}) => {
  const [range, setRange] = useState<'today' | 'week' | 'month' | 'last_month' | 'custom'>('month');
  const [customStart, setCustomStart] = useState(() => monthOffsetISO(0) + '-01');
  const [customEnd, setCustomEnd] = useState(() => new Date().toISOString().slice(0, 10));

  const todayISO = new Date().toISOString().slice(0, 10);
  const currentDayName = DAYS[(new Date().getDay() + 6) % 7];
  const defCur = data.settings.defaultCurrency || 'PKR';

  const dateBounds = useMemo(() => {
    const now = new Date();
    if (range === 'today') return { start: todayISO, end: todayISO, month: todayISO.slice(0, 7) };
    if (range === 'week') {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      return { start: d.toISOString().slice(0, 10), end: todayISO, month: todayISO.slice(0, 7) };
    }
    if (range === 'last_month') {
      const lm = monthOffsetISO(1);
      return { start: `${lm}-01`, end: `${lm}-31`, month: lm };
    }
    if (range === 'custom') {
      return { start: customStart, end: customEnd, month: customEnd.slice(0, 7) };
    }
    return { start: `${selectedMonth}-01`, end: `${selectedMonth}-31`, month: selectedMonth };
  }, [range, customStart, customEnd, selectedMonth, todayISO]);

  const todayMarks = useMemo(() => {
    const map = new Map<number, AttendanceCode>();
    for (const a of data.attendance) {
      if (a.date === selectedDate) map.set(a.studentId, a.status);
    }
    return map;
  }, [data.attendance, selectedDate]);

  const presentToday = data.students.filter((s) => todayMarks.get(s.id) === 'P').length;
  const absentToday = data.students.filter((s) => todayMarks.get(s.id) === 'A').length;

  const collectedRange = useMemo(() => {
    return data.fees
      .filter((f) => f.month === dateBounds.month || (f.date >= dateBounds.start && f.date <= dateBounds.end))
      .reduce((sum, f) => sum + convertCurrency(Number(f.amount || 0), f.currency || 'PKR', defCur), 0);
  }, [data.fees, dateBounds, defCur]);

  const expectedFees = useMemo(() => {
    return data.students.reduce((sum, s) => {
      const net = Math.max(0, Number(s.fee || 0) - Number(s.discount || 0) - Number(s.scholarship || 0));
      return sum + convertCurrency(net, s.currency || 'PKR', defCur);
    }, 0);
  }, [data.students, defCur]);

  const pendingFees = Math.max(0, expectedFees - collectedRange);
  const openAdmissions = data.leads.filter((l) => l.status !== 'enrolled' && l.status !== 'rejected').length;

  const last7Days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - 6 + i);
        return d.toISOString().slice(0, 10);
      }),
    []
  );

  const attendancePct7Days = useMemo(
    () =>
      last7Days.map((day) => {
        const recs = data.attendance.filter((a) => a.date === day);
        if (recs.length === 0) return 0;
        const p = recs.filter((r) => r.status === 'P' || r.status === 'T').length;
        return Math.round((p / recs.length) * 100);
      }),
    [data.attendance, last7Days]
  );

  const last6Months = useMemo(() => [5, 4, 3, 2, 1, 0].map(monthOffsetISO), []);
  const monthlyCollectedSeries = useMemo(
    () =>
      last6Months.map((ym) =>
        data.fees
          .filter((f) => f.month === ym)
          .reduce((sum, f) => sum + convertCurrency(Number(f.amount || 0), f.currency || 'PKR', defCur), 0)
      ),
    [data.fees, last6Months, defCur]
  );

  const teacherName = (tid: number | null | undefined) =>
    data.teachers.find((t) => t.id === tid)?.name || '—';

  const kpis = [
    { label: 'Active Students', value: String(data.students.filter((s) => s.status !== 'paused').length), color: '#3a63c9', bg: '#3a63c91a', icon: <Users className="h-5 w-5" /> },
    { label: 'Active Teachers', value: String(data.teachers.length), color: '#0b1b3d', bg: '#0b1b3d14', icon: <UserCheck className="h-5 w-5" /> },
    { label: 'Scheduled Classes', value: String(data.timetable.filter((t) => t.status !== 'cancelled').length), color: '#2a56c6', bg: '#2a56c61a', icon: <Calendar className="h-5 w-5" /> },
    { label: 'Present Today', value: `${presentToday} / ${data.students.length}`, color: '#16905f', bg: '#16905f1a', icon: <Check className="h-5 w-5" /> },
    { label: 'Absent Today', value: String(absentToday), color: '#d04a3f', bg: '#d04a3f1a', icon: <AlertTriangle className="h-5 w-5" /> },
    { label: 'Fees Collected', value: formatMoney(collectedRange, defCur), color: '#c98a10', bg: '#c98a101a', icon: <CreditCard className="h-5 w-5" /> },
    { label: 'Pending Fees', value: formatMoney(pendingFees, defCur), color: '#d04a3f', bg: '#d04a3f1a', icon: <DollarSign className="h-5 w-5" /> },
    { label: 'Open Admissions', value: String(openAdmissions), color: '#9a6b00', bg: '#d4a43726', icon: <Filter className="h-5 w-5" /> },
    { label: 'Smart Alerts', value: String(data.alerts.length), color: '#d04a3f', bg: '#d04a3f14', icon: <Bell className="h-5 w-5" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner & 8 Quick Actions */}
      <div className="rounded-[20px] bg-gradient-to-br from-[#0b1b3d] via-[#13295c] to-[#16306a] px-6 py-6 text-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-[30px] font-bold leading-tight text-white">
              Assalamu Alaikum!
            </h3>
            <p className="mt-1 text-sm text-[#c9d3ee]">
              Unified Quran Academy Administration, Progress Tracking, Monthly Reports &amp; Global Portals.
            </p>
          </div>
          {/* Date Range Filter */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-white/10 p-1.5 text-xs">
            {([
              ['today', 'Today'],
              ['week', 'This Week'],
              ['month', 'This Month'],
              ['last_month', 'Last Month'],
              ['custom', 'Custom'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 font-semibold transition ${
                  range === key ? 'bg-[#d4a437] text-[#0b1b3d]' : 'text-white/85 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {range === 'custom' && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-lg bg-white/15 px-2.5 py-1 text-white"
            />
            <span>to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-lg bg-white/15 px-2.5 py-1 text-white"
            />
          </div>
        )}

        {/* 8 Quick Actions */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpenModal({ type: 'addStudent' })}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/20 bg-white/12 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#d4a437] hover:text-[#0b1b3d]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Student
          </button>
          <button
            type="button"
            onClick={() => onOpenModal({ type: 'addTeacher' })}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/20 bg-white/12 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#d4a437] hover:text-[#0b1b3d]"
          >
            <UserCheck className="h-3.5 w-3.5" /> Add Teacher
          </button>
          <button
            type="button"
            onClick={() =>
              data.students.length ? onOpenModal({ type: 'addTimetable' }) : onNotify('Add a student first')
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/20 bg-white/12 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#d4a437] hover:text-[#0b1b3d]"
          >
            <Calendar className="h-3.5 w-3.5" /> Schedule Class
          </button>
          <button
            type="button"
            onClick={() => onNavigate('att')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/20 bg-white/12 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#d4a437] hover:text-[#0b1b3d]"
          >
            <Check className="h-3.5 w-3.5" /> Mark Attendance
          </button>
          <button
            type="button"
            onClick={() => onNavigate('rep')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/20 bg-white/12 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#d4a437] hover:text-[#0b1b3d]"
          >
            <FileBarChart className="h-3.5 w-3.5" /> Monthly Reports
          </button>
          <button
            type="button"
            onClick={() => onNavigate('fee')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/20 bg-white/12 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#d4a437] hover:text-[#0b1b3d]"
          >
            <CreditCard className="h-3.5 w-3.5" /> Record Fee
          </button>
          <button
            type="button"
            onClick={() => onNavigate('taj')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/20 bg-white/12 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#d4a437] hover:text-[#0b1b3d]"
          >
            <Award className="h-3.5 w-3.5" /> Tajweed Assessment
          </button>
          <button
            type="button"
            onClick={() => onNavigate('comm')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/20 bg-white/12 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#d4a437] hover:text-[#0b1b3d]"
          >
            <Send className="h-3.5 w-3.5" /> Message Parent
          </button>
        </div>
      </div>

      {/* 9 KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="flex items-center gap-3.5 rounded-2xl border border-[#e4e8f0] bg-white p-4 shadow-[0_2px_10px_#0b1b3d08]"
          >
            <div
              className="grid h-11 w-11 shrink-0 place-items-center rounded-[13px]"
              style={{ backgroundColor: k.bg, color: k.color }}
            >
              {k.icon}
            </div>
            <div className="min-w-0">
              <b className="block truncate text-2xl leading-tight tabular-nums" style={{ color: k.color }}>
                {k.value}
              </b>
              <span className="text-xs text-[#5b6b8f]">{k.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Smart Alerts Summary */}
      {data.alerts.length > 0 && (
        <div className="rounded-2xl border border-[#f5d0cc] bg-[#fff8f7] p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#b83227]">
              <AlertTriangle className="h-4 w-4" />
              Students Needing Attention ({data.alerts.length})
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="cursor-pointer text-xs font-bold text-[#b83227] underline"
            >
              View All Alerts
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.alerts.slice(0, 3).map((al) => (
              <button
                key={al.id}
                type="button"
                onClick={() => al.studentId && onOpenStudent(al.studentId)}
                className="cursor-pointer rounded-xl border border-[#f5d0cc] bg-white p-3 text-left transition hover:border-[#d04a3f]"
              >
                <div className="flex items-center justify-between text-xs">
                  <b className="text-[#0b1b3d]">{al.studentName}</b>
                  <span className="rounded-full bg-[#d04a3f]/15 px-2 py-0.5 text-[10px] font-bold text-[#d04a3f] uppercase">
                    {al.severity}
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-[#1d2b53]">{al.title}</div>
                <div className="text-[11px] text-[#5b6b8f]">{al.reason}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
          <h3 className="mb-3.5 text-[15px] font-semibold text-[#2a56c6]">Attendance · Last 7 Days (%)</h3>
          <BarChart
            values={attendancePct7Days}
            labels={last7Days.map((d) => d.slice(8))}
            color="#16905f"
            formatValue={(v) => `${v}%`}
          />
        </div>
        <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
          <h3 className="mb-3.5 text-[15px] font-semibold text-[#2a56c6]">
            Fee Collection · 6 Months ({defCur})
          </h3>
          <BarChart
            values={monthlyCollectedSeries}
            labels={last6Months.map(monthShortLabel)}
            color="#d4a437"
            formatValue={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
          />
        </div>
      </div>

      {/* Charts Row 2: Course Distribution & Teacher Workload */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
          <h3 className="mb-3.5 text-[15px] font-semibold text-[#2a56c6]">Course Distribution</h3>
          {data.students.length > 0 ? (
            <DonutChart
              items={COURSES.map((c) => [c, data.students.filter((s) => s.course === c).length])}
            />
          ) : (
            <div className="py-8 text-center text-sm text-[#5b6b8f]">No students enrolled yet</div>
          )}
        </div>

        <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
          <h3 className="mb-3.5 text-[15px] font-semibold text-[#2a56c6]">
            Today&apos;s Classes · {currentDayName}
          </h3>
          {(() => {
            const todays = data.timetable
              .filter((t) => t.day === currentDayName && t.status !== 'cancelled')
              .sort((a, b) => a.time.localeCompare(b.time));
            if (todays.length === 0) {
              return <div className="py-8 text-center text-sm text-[#5b6b8f]">No classes scheduled today</div>;
            }
            return (
              <div className="divide-y divide-[#e4e8f0] max-h-[220px] overflow-y-auto">
                {todays.map((t) => {
                  const stu = data.students.find((s) => s.id === t.studentId);
                  return (
                    <div key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="flex items-center gap-3">
                        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0b1b3d] text-xs font-bold text-[#d4a437]">
                          {initials(stu?.name)}
                        </div>
                        <div>
                          <button
                            type="button"
                            onClick={() => stu && onOpenStudent(stu.id)}
                            className="cursor-pointer text-sm font-bold text-[#1d2b53] hover:text-[#2a56c6]"
                          >
                            {stu?.name || '—'}
                          </button>
                          <div className="text-xs text-[#5b6b8f]">
                            {t.time} ({t.duration}) · {teacherName(t.teacherId)}
                          </div>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#f1f4fb] px-2.5 py-0.5 text-[10px] font-bold text-[#5b6b8f] uppercase">
                        {t.status || 'scheduled'}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Recent Students (Clickable) */}
      <div>
        <h3 className="mb-3 text-[15px] font-semibold text-[#2a56c6]">Recent Students (click to open profile)</h3>
        <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                <th className="px-4 py-3 text-left font-semibold">Student</th>
                <th className="px-4 py-3 text-left font-semibold">Course</th>
                <th className="px-4 py-3 text-left font-semibold">Country</th>
                <th className="px-4 py-3 text-left font-semibold">Teacher</th>
              </tr>
            </thead>
            <tbody>
              {data.students.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[#5b6b8f]">
                    No students registered yet.
                  </td>
                </tr>
              ) : (
                [...data.students]
                  .sort((a, b) => b.joined.localeCompare(a.joined) || b.id - a.id)
                  .slice(0, 6)
                  .map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => onOpenStudent(s.id)}
                      className="cursor-pointer border-b border-[#e4e8f0] last:border-0 hover:bg-[#f8fafc]"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0b1b3d] text-xs font-bold text-[#d4a437]">
                            {initials(s.name)}
                          </div>
                          <div>
                            <b className="text-[#0b1b3d]">{s.name}</b>
                            <div className="text-[11px] text-[#5b6b8f]">{s.studentCode}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">{s.course}</td>
                      <td className="px-4 py-3">{s.country || '—'}</td>
                      <td className="px-4 py-3">{teacherName(s.teacherId)}</td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Teachers Overview */}
      <div>
        <h3 className="mb-3 text-[15px] font-semibold text-[#2a56c6]">Teachers Workload &amp; Summary</h3>
        <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                <th className="px-4 py-3 text-left font-semibold">Teacher</th>
                <th className="px-4 py-3 text-left font-semibold">Students</th>
                <th className="px-4 py-3 text-left font-semibold">Classes / Week</th>
                <th className="px-4 py-3 text-left font-semibold">Present Today</th>
                <th className="px-4 py-3 text-left font-semibold">Monthly Fees</th>
              </tr>
            </thead>
            <tbody>
              {data.teachers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#5b6b8f]">
                    No teachers added yet.
                  </td>
                </tr>
              ) : (
                data.teachers.map((t) => {
                  const assigned = data.students.filter((s) => s.teacherId === t.id);
                  const classesCnt = data.timetable.filter((tt) => tt.teacherId === t.id && tt.status !== 'cancelled').length;
                  const pres = assigned.filter((s) => todayMarks.get(s.id) === 'P').length;
                  const totalFees = assigned.reduce(
                    (sum, s) => sum + convertCurrency(Number(s.fee || 0), s.currency || 'PKR', defCur),
                    0
                  );
                  return (
                    <tr key={t.id} className="border-b border-[#e4e8f0] last:border-0">
                      <td className="px-4 py-3 font-bold text-[#0b1b3d]">{t.name}</td>
                      <td className="px-4 py-3 tabular-nums">{assigned.length}</td>
                      <td className="px-4 py-3 tabular-nums">{classesCnt}</td>
                      <td className="px-4 py-3 tabular-nums">{pres} / {assigned.length}</td>
                      <td className="px-4 py-3 tabular-nums">{formatMoney(totalFees, defCur)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. TIMETABLE VIEW (Weekly Board / Daily View / Monthly Overview + Conflict & Statuses)
 * ========================================================================== */
interface TimetableViewProps {
  user: SessionUser;
  data: ErpBootstrapData;
  onAddClass: () => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const TimetableView: React.FC<TimetableViewProps> = ({
  data,
  onAddClass,
  onRefresh,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<'weekly' | 'daily' | 'monthly'>('weekly');
  const [selectedDay, setSelectedDay] = useState(DAYS[(new Date().getDay() + 6) % 7]);
  const [teacherFilter, setTeacherFilter] = useState('');

  const visibleSlots = useMemo(
    () =>
      data.timetable.filter((t) => !teacherFilter || String(t.teacherId) === teacherFilter),
    [data.timetable, teacherFilter]
  );

  const updateStatus = async (id: number, status: TimetableStatus) => {
    try {
      await apiFetch(`/api/erp/timetable/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      onNotify(`Class marked ${status}`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to update class');
    }
  };

  const removeSlot = async (id: number) => {
    try {
      await apiFetch(`/api/erp/timetable/${id}`, { method: 'DELETE' });
      onNotify('Class removed');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to delete class');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#e4e8f0] bg-white p-3.5">
        <div className="flex gap-1 rounded-xl bg-[#f1f4fb] p-1">
          {(['weekly', 'daily', 'monthly'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setViewMode(m)}
              className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold capitalize ${
                viewMode === m ? 'bg-[#0b1b3d] text-[#d4a437]' : 'text-[#5b6b8f]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <select
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
          className="rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-1.5 text-sm"
        >
          <option value="">All teachers</option>
          {data.teachers.map((t) => (
            <option key={t.id} value={String(t.id)}>
              {t.name}
            </option>
          ))}
        </select>

        {viewMode === 'daily' && (
          <select
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value as (typeof DAYS)[number])}
            className="rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-1.5 text-sm"
          >
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={onAddClass}
          className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#d4a437] px-4 py-2 text-xs font-bold text-[#0b1b3d]"
        >
          <Plus className="h-4 w-4" />
          Schedule Class
        </button>
      </div>

      {viewMode === 'weekly' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {DAYS.map((d) => {
            const slots = visibleSlots
              .filter((t) => t.day === d)
              .sort((a, b) => a.time.localeCompare(b.time));
            return (
              <div key={d} className="rounded-2xl border border-[#e4e8f0] bg-white p-3">
                <div className="mb-2.5 flex items-center justify-between border-b border-[#e4e8f0] pb-2">
                  <b className="text-xs font-bold text-[#0b1b3d] uppercase">{d}</b>
                  <span className="text-[11px] text-[#5b6b8f] tabular-nums">{slots.length}</span>
                </div>
                <div className="space-y-2">
                  {slots.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[#5b6b8f]">Open</p>
                  ) : (
                    slots.map((t) => {
                      const stu = data.students.find((s) => s.id === t.studentId);
                      const tch = data.teachers.find((x) => x.id === t.teacherId);
                      return (
                        <div key={t.id} className="rounded-xl border border-[#e4e8f0] bg-[#f8fafc] p-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <b className="text-[#0b1b3d] tabular-nums">{t.time}</b>
                            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#5b6b8f]">
                              {t.duration}
                            </span>
                          </div>
                          <div className="mt-1 font-bold text-[#1d2b53]">{stu?.name || '—'}</div>
                          <div className="text-[11px] text-[#5b6b8f]">{tch?.name || 'Unassigned'}</div>
                          <div className="mt-1 text-[10px] font-semibold uppercase text-[#9a6b00]">
                            {t.status || 'scheduled'} · {t.timezone || stu?.timezone || 'UTC'}
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1">
                            <button
                              type="button"
                              onClick={() => void updateStatus(t.id, 'completed')}
                              className="cursor-pointer rounded bg-[#16905f]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#16905f]"
                            >
                              Done
                            </button>
                            <button
                              type="button"
                              onClick={() => void updateStatus(t.id, 'rescheduled')}
                              className="cursor-pointer rounded bg-[#c98a10]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#c98a10]"
                            >
                              Resched
                            </button>
                            <button
                              type="button"
                              onClick={() => void removeSlot(t.id)}
                              className="ml-auto cursor-pointer text-[#d04a3f]"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'daily' && (
        <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                <th className="px-4 py-3 text-left font-semibold">Time</th>
                <th className="px-4 py-3 text-left font-semibold">Student</th>
                <th className="px-4 py-3 text-left font-semibold">Teacher</th>
                <th className="px-4 py-3 text-left font-semibold">Timezone</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleSlots
                .filter((t) => t.day === selectedDay)
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((t) => {
                  const stu = data.students.find((s) => s.id === t.studentId);
                  const tch = data.teachers.find((x) => x.id === t.teacherId);
                  return (
                    <tr key={t.id} className="border-b border-[#e4e8f0] last:border-0">
                      <td className="px-4 py-3 font-bold tabular-nums">{t.time} ({t.duration})</td>
                      <td className="px-4 py-3 font-semibold text-[#0b1b3d]">{stu?.name || '—'}</td>
                      <td className="px-4 py-3">{tch?.name || '—'}</td>
                      <td className="px-4 py-3 text-xs text-[#5b6b8f]">{t.timezone || stu?.timezone || 'UTC'}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-[#fff6dc] px-2.5 py-0.5 text-xs font-bold text-[#9a6b00] uppercase">
                          {t.status || 'scheduled'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1">
                        {(['completed', 'rescheduled', 'cancelled', 'makeup'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => void updateStatus(t.id, st)}
                            className="cursor-pointer rounded-lg border border-[#e4e8f0] px-2 py-1 text-[11px] font-semibold capitalize hover:bg-[#f8fafc]"
                          >
                            {st}
                          </button>
                        ))}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      {viewMode === 'monthly' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DAYS.map((d) => {
            const count = visibleSlots.filter((t) => t.day === d && t.status !== 'cancelled').length;
            return (
              <div key={d} className="rounded-2xl border border-[#e4e8f0] bg-white p-4">
                <div className="text-xs font-bold text-[#9a6b00] uppercase">{d}</div>
                <div className="mt-1 text-2xl font-bold text-[#0b1b3d] tabular-nums">{count * 4}</div>
                <div className="text-xs text-[#5b6b8f]">Projected monthly classes ({count}/wk)</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 3. LESSONS & HOMEWORK LOGS VIEW
 * ========================================================================== */
export const LessonsLogView: React.FC<{
  data: ErpBootstrapData;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}> = ({ data, onRefresh, onNotify }) => {
  const [studentId, setStudentId] = useState<number>(data.students[0]?.id || 0);
  const [lesson, setLesson] = useState('');
  const [status, setStatus] = useState<LessonStatus>('completed');
  const [homework, setHomework] = useState('');
  const [nextLesson, setNextLesson] = useState('');
  const [remarks, setRemarks] = useState('');
  const [filterSid, setFilterSid] = useState('');
  const [busy, setBusy] = useState(false);

  const submitLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const sid = studentId || data.students[0]?.id;
    if (!sid || !lesson.trim()) return;
    setBusy(true);
    try {
      await apiFetch(`/api/erp/lessons/${sid}`, {
        method: 'POST',
        body: JSON.stringify({
          lesson: lesson.trim(),
          status,
          homework: homework.trim(),
          nextLesson: nextLesson.trim(),
          note: remarks.trim(),
        }),
      });
      setLesson('');
      setHomework('');
      setNextLesson('');
      setRemarks('');
      onNotify('Lesson & homework saved');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to save lesson log');
    } finally {
      setBusy(false);
    }
  };

  const visibleLogs = data.lessonLogs.filter(
    (l) => !filterSid || String(l.studentId) === filterSid
  );

  return (
    <div className="space-y-6">
      <form onSubmit={submitLesson} className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-3">
        <h3 className="flex items-center gap-2 text-base font-bold text-[#0b1b3d]">
          <BookOpen className="h-5 w-5 text-[#2a56c6]" />
          Record Class Lesson &amp; Homework
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Student
            <select
              value={studentId || data.students[0]?.id || ''}
              onChange={(e) => setStudentId(Number(e.target.value))}
              className="w-full rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm text-[#0b1b3d]"
            >
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.course})
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Lesson Covered Today
            <input
              value={lesson}
              onChange={(e) => setLesson(e.target.value)}
              placeholder="e.g. Qaida Lesson 8 · Madd"
              required
              className="w-full rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Completion Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LessonStatus)}
              className="w-full rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm"
            >
              <option value="completed">Completed</option>
              <option value="taught">Taught</option>
              <option value="partial">Partial</option>
              <option value="needs_revision">Needs Revision</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Assigned Homework
            <input
              value={homework}
              onChange={(e) => setHomework(e.target.value)}
              placeholder="e.g. Revise Page 14 five times"
              className="w-full rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Next Planned Lesson
            <input
              value={nextLesson}
              onChange={(e) => setNextLesson(e.target.value)}
              placeholder="e.g. Qaida Lesson 9"
              className="w-full rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Teacher Remarks
            <input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Feedback for parent/student"
              className="w-full rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm"
            />
          </label>
        </div>
        <div className="text-right">
          <button
            type="submit"
            disabled={busy || data.students.length === 0}
            className="cursor-pointer rounded-[10px] bg-[#d4a437] px-5 py-2 text-xs font-bold text-[#0b1b3d]"
          >
            {busy ? 'Saving…' : 'Save Lesson & Homework'}
          </button>
        </div>
      </form>

      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-[#0b1b3d]">Lesson &amp; Homework History ({visibleLogs.length})</h4>
        <select
          value={filterSid}
          onChange={(e) => setFilterSid(e.target.value)}
          className="rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-1.5 text-xs"
        >
          <option value="">All students</option>
          {data.students.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
              <th className="px-4 py-3 text-left font-semibold">Date</th>
              <th className="px-4 py-3 text-left font-semibold">Student</th>
              <th className="px-4 py-3 text-left font-semibold">Lesson</th>
              <th className="px-4 py-3 text-left font-semibold">Homework &amp; Next</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {visibleLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#5b6b8f]">
                  No lesson history recorded yet.
                </td>
              </tr>
            ) : (
              visibleLogs.map((l) => {
                const stu = data.students.find((s) => s.id === l.studentId);
                return (
                  <tr key={l.id} className="border-b border-[#e4e8f0] last:border-0">
                    <td className="px-4 py-3 text-xs tabular-nums">{l.date}</td>
                    <td className="px-4 py-3 font-bold text-[#0b1b3d]">{stu?.name || '—'}</td>
                    <td className="px-4 py-3 text-xs">
                      <b>{l.lesson}</b>
                      {l.remarks && <div className="text-[#5b6b8f]">{l.remarks}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {l.homework && <div><b>HW:</b> {l.homework}</div>}
                      {l.nextLesson && <div className="text-[#5b6b8f]"><b>Next:</b> {l.nextLesson}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-[#f1f4fb] px-2.5 py-0.5 text-[11px] font-bold text-[#0b1b3d] uppercase">
                        {l.status}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. ATTENDANCE REPORTS VIEW
 * ========================================================================== */
export const AttendanceReportsView: React.FC<{
  data: ErpBootstrapData;
  selectedMonth: string;
  onChangeMonth: (m: string) => void;
  onOpenStudent: (id: number) => void;
}> = ({ data, selectedMonth, onChangeMonth, onOpenStudent }) => {
  const rows = useMemo(() => {
    return data.students.map((s) => {
      const logs = data.attendance.filter((a) => a.studentId === s.id && a.date.startsWith(selectedMonth));
      const present = logs.filter((a) => a.status === 'P').length;
      const late = logs.filter((a) => a.status === 'T').length;
      const absent = logs.filter((a) => a.status === 'A').length;
      const excused = logs.filter((a) => a.status === 'L').length;
      const pct = logs.length > 0 ? Math.round(((present + late) / logs.length) * 100) : null;
      return { student: s, total: logs.length, present, late, absent, excused, pct };
    });
  }, [data.students, data.attendance, selectedMonth]);

  const exportCsv = () => {
    const csvRows = [
      ['Student', 'Course', 'Present', 'Late', 'Absent', 'Excused', 'Attendance %'],
      ...rows.map((r) => [
        r.student.name,
        r.student.course,
        r.present,
        r.late,
        r.absent,
        r.excused,
        r.pct !== null ? `${r.pct}%` : '—',
      ]),
    ];
    const csv = csvRows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-report-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4e8f0] bg-white p-4">
        <label className="text-xs font-bold text-[#5b6b8f]">
          Report Month
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => e.target.value && onChangeMonth(e.target.value)}
            className="ml-2 rounded-[10px] border border-[#e4e8f0] px-3 py-1.5 text-sm text-[#0b1b3d]"
          />
        </label>
        <button
          type="button"
          onClick={exportCsv}
          className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-xs font-bold text-[#0b1b3d] hover:bg-[#f8fafc]"
        >
          Export Attendance CSV
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
              <th className="px-4 py-3 text-left font-semibold">Student</th>
              <th className="px-4 py-3 text-left font-semibold">Course</th>
              <th className="px-4 py-3 text-left font-semibold">Present</th>
              <th className="px-4 py-3 text-left font-semibold">Late</th>
              <th className="px-4 py-3 text-left font-semibold">Absent</th>
              <th className="px-4 py-3 text-left font-semibold">Excused</th>
              <th className="px-4 py-3 text-left font-semibold">Rate</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.student.id}
                onClick={() => onOpenStudent(r.student.id)}
                className="cursor-pointer border-b border-[#e4e8f0] last:border-0 hover:bg-[#f8fafc]"
              >
                <td className="px-4 py-3 font-bold text-[#0b1b3d]">{r.student.name}</td>
                <td className="px-4 py-3 text-xs">{r.student.course}</td>
                <td className="px-4 py-3 text-[#16905f] font-bold tabular-nums">{r.present}</td>
                <td className="px-4 py-3 text-[#c98a10] font-bold tabular-nums">{r.late}</td>
                <td className="px-4 py-3 text-[#d04a3f] font-bold tabular-nums">{r.absent}</td>
                <td className="px-4 py-3 text-[#5b6b8f] tabular-nums">{r.excused}</td>
                <td className="px-4 py-3 font-bold tabular-nums">
                  {r.pct !== null ? (
                    <span className={r.pct < 75 ? 'text-[#d04a3f]' : 'text-[#16905f]'}>{r.pct}%</span>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. SMART ALERTS VIEW
 * ========================================================================== */
export const SmartAlertsView: React.FC<{
  data: ErpBootstrapData;
  onOpenStudent: (id: number) => void;
}> = ({ data, onOpenStudent }) => {
  return (
    <div className="space-y-4">
      <p className="text-sm text-[#5b6b8f]">
        Rule-based automated monitoring flags repeated absences, low Tajweed/quiz scores, stalled progress, or overdue fees.
      </p>
      {data.alerts.length === 0 ? (
        <div className="rounded-2xl border border-[#e4e8f0] bg-white p-10 text-center text-sm text-[#16905f] font-semibold">
          All active students are on track. No alerts right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.alerts.map((a) => (
            <div
              key={a.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-[#e4e8f0] bg-white p-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      a.severity === 'high'
                        ? 'bg-[#d04a3f]/15 text-[#d04a3f]'
                        : a.severity === 'medium'
                          ? 'bg-[#c98a10]/15 text-[#c98a10]'
                          : 'bg-[#3a63c9]/15 text-[#3a63c9]'
                    }`}
                  >
                    {a.severity} · {a.category}
                  </span>
                  <b className="text-sm text-[#0b1b3d]">{a.studentName}</b>
                </div>
                <div className="text-xs font-bold text-[#1d2b53]">{a.title}</div>
                <div className="text-xs text-[#5b6b8f]">{a.reason}</div>
              </div>
              {a.studentId && (
                <button
                  type="button"
                  onClick={() => onOpenStudent(a.studentId!)}
                  className="shrink-0 cursor-pointer rounded-xl bg-[#0b1b3d] px-3 py-1.5 text-xs font-bold text-[#d4a437]"
                >
                  Inspect
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 6. COMMUNICATION & NOTIFICATIONS VIEW
 * ========================================================================== */
export const CommunicationView: React.FC<{
  data: ErpBootstrapData;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}> = ({ data, onRefresh, onNotify }) => {
  const [studentId, setStudentId] = useState<number>(data.students[0]?.id || 0);
  const [channel, setChannel] = useState<'in_app' | 'whatsapp' | 'email'>('in_app');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  const activeSid = studentId || data.students[0]?.id || 0;
  const activeStu = data.students.find((s) => s.id === activeSid);
  const thread = data.messages.filter((m) => m.studentId === activeSid);

  const sendMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSid || !body.trim()) return;
    setBusy(true);
    try {
      await apiFetch('/api/erp/messages', {
        method: 'POST',
        body: JSON.stringify({ studentId: activeSid, channel, body: body.trim() }),
      });
      setBody('');
      onNotify('Message sent');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to send');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Messaging Center */}
      <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#0b1b3d]">
            <MessageSquare className="h-5 w-5 text-[#2a56c6]" />
            Parent &amp; Student Messaging
          </h3>
          <select
            value={activeSid || ''}
            onChange={(e) => setStudentId(Number(e.target.value))}
            className="rounded-[10px] border border-[#e4e8f0] px-3 py-1.5 text-xs font-semibold text-[#0b1b3d]"
          >
            {data.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.parent || 'No parent listed'})
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={sendMsg} className="space-y-2">
          <div className="flex gap-2">
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as any)}
              className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-xs font-semibold"
            >
              <option value="in_app">In-App Portal</option>
              <option value="whatsapp">Log WhatsApp Note</option>
              <option value="email">Log Email Note</option>
            </select>
            <input
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={`Message about ${activeStu?.name || 'student'}…`}
              className="flex-1 rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={busy || !body.trim() || !activeSid}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] bg-[#0b1b3d] px-4 py-2 text-xs font-bold text-[#d4a437]"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </button>
          </div>
        </form>

        <div className="space-y-2 max-h-[380px] overflow-y-auto">
          {thread.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#5b6b8f]">No messages for this student yet.</p>
          ) : (
            thread.map((m) => (
              <div key={m.id} className="rounded-xl border border-[#e4e8f0] bg-[#f8fafc] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <b className="text-[#0b1b3d]">
                    {m.senderName} <span className="uppercase text-[#9a6b00]">({m.senderRole})</span>
                  </b>
                  <span className="text-[#5b6b8f]">
                    {m.channel} · {formatInTimezone(m.createdAt, data.settings.defaultTimezone)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#1d2b53]">{m.body}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Academy Notifications Center */}
      <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-3">
        <h3 className="flex items-center gap-2 text-base font-bold text-[#0b1b3d]">
          <Bell className="h-5 w-5 text-[#d4a437]" />
          Notifications Log ({data.notifications.length})
        </h3>
        <div className="space-y-2 max-h-[450px] overflow-y-auto">
          {data.notifications.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#5b6b8f]">No notifications yet.</p>
          ) : (
            data.notifications.map((n) => (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-xs ${
                  n.isRead ? 'border-[#e4e8f0] bg-white' : 'border-[#f1dc9b] bg-[#fffdf5]'
                }`}
              >
                <div>
                  <div className="font-bold text-[#0b1b3d]">{n.title}</div>
                  <div className="mt-0.5 text-[#5b6b8f]">{n.message}</div>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/erp/notifications/${n.id}/read`, { method: 'POST' });
                      await onRefresh();
                    }}
                    className="shrink-0 cursor-pointer rounded-lg border border-[#e4e8f0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1d2b53]"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 7. FINANCIAL REPORTS VIEW (Owner only)
 * ========================================================================== */
export const FinancialReportsView: React.FC<{
  data: ErpBootstrapData;
  selectedMonth: string;
  onChangeMonth: (m: string) => void;
}> = ({ data, selectedMonth, onChangeMonth }) => {
  const defCur = data.settings.defaultCurrency || 'PKR';

  const summary = useMemo(() => {
    const collected = data.fees
      .filter((f) => f.month === selectedMonth)
      .reduce((s, f) => s + convertCurrency(Number(f.amount || 0), f.currency || 'PKR', defCur), 0);
    const grossExpected = data.students.reduce(
      (s, stu) => s + convertCurrency(Number(stu.fee || 0), stu.currency || 'PKR', defCur),
      0
    );
    const discountsTotal = data.students.reduce(
      (s, stu) =>
        s +
        convertCurrency(Number(stu.discount || 0) + Number(stu.scholarship || 0), stu.currency || 'PKR', defCur),
      0
    );
    const netExpected = Math.max(0, grossExpected - discountsTotal);
    const payrollPaid = data.salaries
      .filter((p) => p.month === selectedMonth)
      .reduce((s, p) => s + Number(p.amount || 0), 0);
    const payrollExpected = data.teachers.reduce((s, t) => s + Number(t.salary || 0), 0);
    return { collected, grossExpected, discountsTotal, netExpected, payrollPaid, payrollExpected };
  }, [data.fees, data.students, data.salaries, data.teachers, selectedMonth, defCur]);

  const byCurrency = useMemo(() => {
    const map = new Map<CurrencyCode, number>();
    for (const f of data.fees.filter((x) => x.month === selectedMonth)) {
      const c = (f.currency || 'PKR') as CurrencyCode;
      map.set(c, (map.get(c) || 0) + Number(f.amount || 0));
    }
    return Array.from(map.entries());
  }, [data.fees, selectedMonth]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4e8f0] bg-white p-4">
        <label className="text-xs font-bold text-[#5b6b8f]">
          Statement Month
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => e.target.value && onChangeMonth(e.target.value)}
            className="ml-2 rounded-[10px] border border-[#e4e8f0] px-3 py-1.5 text-sm text-[#0b1b3d]"
          />
        </label>
        <span className="text-xs font-semibold text-[#5b6b8f]">Reporting currency: <b>{defCur}</b></span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e4e8f0] bg-white p-4">
          <div className="text-xs text-[#5b6b8f]">Net Expected Revenue</div>
          <div className="mt-1 text-2xl font-bold text-[#0b1b3d] tabular-nums">{formatMoney(summary.netExpected, defCur)}</div>
          <div className="text-[11px] text-[#5b6b8f]">Discounts/Scholarships: {formatMoney(summary.discountsTotal, defCur)}</div>
        </div>
        <div className="rounded-2xl border border-[#e4e8f0] bg-white p-4">
          <div className="text-xs text-[#5b6b8f]">Collected Revenue</div>
          <div className="mt-1 text-2xl font-bold text-[#16905f] tabular-nums">{formatMoney(summary.collected, defCur)}</div>
        </div>
        <div className="rounded-2xl border border-[#e4e8f0] bg-white p-4">
          <div className="text-xs text-[#5b6b8f]">Pending Receivables</div>
          <div className="mt-1 text-2xl font-bold text-[#d04a3f] tabular-nums">
            {formatMoney(Math.max(0, summary.netExpected - summary.collected), defCur)}
          </div>
        </div>
        <div className="rounded-2xl border border-[#e4e8f0] bg-white p-4">
          <div className="text-xs text-[#5b6b8f]">Teacher Payroll Paid / Due</div>
          <div className="mt-1 text-2xl font-bold text-[#9a6b00] tabular-nums">{formatMoney(summary.payrollPaid, 'PKR')}</div>
          <div className="text-[11px] text-[#5b6b8f]">Budgeted: {formatMoney(summary.payrollExpected, 'PKR')}</div>
        </div>
      </div>

      {byCurrency.length > 0 && (
        <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
          <h4 className="mb-3 text-sm font-bold text-[#0b1b3d]">Multi-Currency Receipts ({selectedMonth})</h4>
          <div className="flex flex-wrap gap-3">
            {byCurrency.map(([cur, total]) => (
              <div key={cur} className="rounded-xl border border-[#e4e8f0] bg-[#f8fafc] px-4 py-2 text-sm font-bold text-[#0b1b3d]">
                {cur}: {formatMoney(total, cur)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 8. PARENT & STUDENT PORTAL ACCESS MANAGEMENT (Owner only)
 * ========================================================================== */
export const PortalsManagementView: React.FC<{
  data: ErpBootstrapData;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}> = ({ data, onRefresh, onNotify }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [password, setPassword] = useState('');
  const [selectedSids, setSelectedSids] = useState<number[]>([]);
  const [studentPwdMap, setStudentPwdMap] = useState<Record<number, string>>({});
  const [parentPwdMap, setParentPwdMap] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);

  const toggleSid = (sid: number) =>
    setSelectedSids((prev) => (prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid]));

  const createParent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await apiFetch('/api/erp/parents', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          country: country.trim(),
          password: password.trim(),
          studentIds: selectedSids,
        }),
      });
      setName('');
      setEmail('');
      setPhone('');
      setCountry('');
      setPassword('');
      setSelectedSids([]);
      onNotify('Parent portal account created');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not create parent account');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={createParent} className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-4">
        <h3 className="flex items-center gap-2 text-base font-bold text-[#0b1b3d]">
          <Shield className="h-5 w-5 text-[#d4a437]" />
          Create Parent Portal Account (Supports Multiple Children)
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Parent Full Name *" required className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm" />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Parent Email (for login)" className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp / Phone" className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm" />
          <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Country" className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm" />
          <input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Portal Password (min 6 chars)" className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm" />
        </div>
        <div>
          <div className="mb-2 text-xs font-bold text-[#5b6b8f]">Link Children to Parent Account:</div>
          <div className="flex flex-wrap gap-2">
            {data.students.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => toggleSid(s.id)}
                className={`cursor-pointer rounded-xl border px-3 py-1 text-xs font-semibold ${
                  selectedSids.includes(s.id)
                    ? 'border-[#0b1b3d] bg-[#0b1b3d] text-[#d4a437]'
                    : 'border-[#e4e8f0] bg-[#f8fafc] text-[#1d2b53]'
                }`}
              >
                {s.name} ({s.studentCode || s.id})
              </button>
            ))}
          </div>
        </div>
        <div className="text-right">
          <button type="submit" disabled={busy} className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-xs font-bold text-[#0b1b3d]">
            {busy ? 'Creating…' : 'Create Parent Account'}
          </button>
        </div>
      </form>

      {/* Existing Parents */}
      <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-3">
        <h4 className="text-sm font-bold text-[#0b1b3d]">Parent Portal Accounts ({data.parents.length})</h4>
        <div className="space-y-2.5">
          {data.parents.length === 0 ? (
            <p className="text-xs text-[#5b6b8f]">No parent portal accounts created yet.</p>
          ) : (
            data.parents.map((p: ParentRecord) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e4e8f0] p-3 text-xs">
                <div>
                  <b className="text-sm text-[#0b1b3d]">{p.name}</b>
                  <div className="text-[#5b6b8f]">
                    {p.email || 'No email'} · {p.phone || 'No phone'} · Children:{' '}
                    {p.studentIds.map((id) => data.students.find((s) => s.id === id)?.name || `#${id}`).join(', ') || 'None'}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 font-bold ${p.hasLogin ? 'bg-[#16905f]/15 text-[#16905f]' : 'bg-[#c98a10]/15 text-[#c98a10]'}`}>
                    {p.hasLogin ? 'Active Login' : 'No Password'}
                  </span>
                  <input
                    type="password"
                    placeholder="New password"
                    value={parentPwdMap[p.id] || ''}
                    onChange={(e) => setParentPwdMap((m) => ({ ...m, [p.id]: e.target.value }))}
                    className="w-32 rounded-lg border border-[#e4e8f0] px-2 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const pw = parentPwdMap[p.id] || '';
                      if (pw.length < 6) return onNotify('Min 6 characters');
                      await apiFetch(`/api/erp/parents/${p.id}/password`, { method: 'POST', body: JSON.stringify({ password: pw }) });
                      setParentPwdMap((m) => ({ ...m, [p.id]: '' }));
                      onNotify('Parent password updated');
                      await onRefresh();
                    }}
                    className="cursor-pointer rounded-lg bg-[#0b1b3d] px-2.5 py-1 font-bold text-[#d4a437]"
                  >
                    Set Pwd
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/erp/parents/${p.id}`, { method: 'DELETE' });
                      onNotify('Parent account removed');
                      await onRefresh();
                    }}
                    className="cursor-pointer rounded-lg bg-[#d04a3f]/12 px-2.5 py-1 font-bold text-[#d04a3f]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Student Portal Passwords */}
      <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-3">
        <h4 className="text-sm font-bold text-[#0b1b3d]">Student Portal Logins (Login with Student Name or Student ID e.g. AQA-0001)</h4>
        <div className="space-y-2">
          {data.students.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4e8f0] p-3 text-xs">
              <div>
                <b className="text-[#0b1b3d]">{s.name}</b> <span className="text-[#5b6b8f]">({s.studentCode})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 font-bold ${s.hasLogin ? 'bg-[#16905f]/15 text-[#16905f]' : 'bg-[#f1f4fb] text-[#5b6b8f]'}`}>
                  {s.hasLogin ? 'Enabled' : 'No Login'}
                </span>
                <input
                  type="password"
                  placeholder="Min 6 chars"
                  value={studentPwdMap[s.id] || ''}
                  onChange={(e) => setStudentPwdMap((m) => ({ ...m, [s.id]: e.target.value }))}
                  className="w-32 rounded-lg border border-[#e4e8f0] px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const pw = studentPwdMap[s.id] || '';
                    if (pw.length < 6) return onNotify('Min 6 characters');
                    await apiFetch(`/api/erp/students/${s.id}/password`, { method: 'POST', body: JSON.stringify({ password: pw }) });
                    setStudentPwdMap((m) => ({ ...m, [s.id]: '' }));
                    onNotify('Student password set');
                    await onRefresh();
                  }}
                  className="cursor-pointer rounded-lg bg-[#d4a437] px-2.5 py-1 font-bold text-[#0b1b3d]"
                >
                  Save
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 9. ACADEMY SETTINGS & AUDIT LOGS (Owner only)
 * ========================================================================== */
export const SettingsAndAuditView: React.FC<{
  data: ErpBootstrapData;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}> = ({ data, onRefresh, onNotify }) => {
  const [academyName, setAcademyName] = useState(data.settings.academyName);
  const [email, setEmail] = useState(data.settings.email || '');
  const [phone, setPhone] = useState(data.settings.phone || '');
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(data.settings.defaultCurrency || 'PKR');
  const [defaultTimezone, setDefaultTimezone] = useState(data.settings.defaultTimezone || 'UTC');
  const [defaultLanguage, setDefaultLanguage] = useState<'en' | 'ur'>(data.settings.defaultLanguage || 'en');
  const [reportFooter, setReportFooter] = useState(data.settings.reportFooter || '');
  const [whatsappEnabled, setWhatsappEnabled] = useState(data.settings.whatsappEnabled);
  const [emailEnabled, setEmailEnabled] = useState(data.settings.emailEnabled);
  const [busy, setBusy] = useState(false);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/api/erp/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          academyName,
          email,
          phone,
          defaultCurrency,
          defaultTimezone,
          defaultLanguage,
          reportFooter,
          whatsappEnabled,
          emailEnabled,
        }),
      });
      onNotify('Academy settings saved');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not update settings');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={saveSettings} className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-4">
        <h3 className="text-base font-bold text-[#0b1b3d]">International Academy Configuration</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Academy Name
            <input value={academyName} onChange={(e) => setAcademyName(e.target.value)} className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm text-[#0b1b3d]" />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Official Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm text-[#0b1b3d]" />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            WhatsApp / Phone
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm text-[#0b1b3d]" />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Default Currency
            <select value={defaultCurrency} onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)} className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm text-[#0b1b3d]">
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Default Timezone
            <select value={defaultTimezone} onChange={(e) => setDefaultTimezone(e.target.value)} className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm text-[#0b1b3d]">
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Default UI Language
            <select value={defaultLanguage} onChange={(e) => setDefaultLanguage(e.target.value as 'en' | 'ur')} className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm text-[#0b1b3d]">
              <option value="en">English</option>
              <option value="ur">Urdu (اردو)</option>
            </select>
          </label>
        </div>

        <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
          Monthly Report Signature Footer
          <input value={reportFooter} onChange={(e) => setReportFooter(e.target.value)} className="rounded-[10px] border border-[#e4e8f0] px-3 py-2 text-sm text-[#0b1b3d]" />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#1d2b53]">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={whatsappEnabled} onChange={(e) => setWhatsappEnabled(e.target.checked)} />
              Enable WhatsApp Share Links
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={emailEnabled} onChange={(e) => setEmailEnabled(e.target.checked)} />
              Enable Email Report Share
            </label>
          </div>
          <button type="submit" disabled={busy} className="cursor-pointer rounded-[10px] bg-[#d4a437] px-5 py-2 text-xs font-bold text-[#0b1b3d]">
            {busy ? 'Saving…' : 'Save Settings'}
          </button>
        </div>

        {/* Honest Stripe Status Note */}
        <div className="rounded-xl border border-[#e4e8f0] bg-[#f8fafc] p-3 text-xs text-[#5b6b8f]">
          <b className="text-[#0b1b3d]">Online Card Gateway (Stripe):</b>{' '}
          {data.settings.stripeConfigured
            ? 'Stripe API key configured on server.'
            : 'Not configured (set STRIPE_SECRET_KEY in environment to activate live online card checkout). Manual/Bank/Cash fee collection is active.'}
        </div>
      </form>

      {/* Audit Logs */}
      <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
        <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-[#0b1b3d]">
          <KeyRound className="h-4 w-4 text-[#d4a437]" />
          Security &amp; Activity Audit Log ({data.auditLogs.length})
        </h3>
        <div className="max-h-[360px] overflow-y-auto space-y-1.5 text-xs">
          {data.auditLogs.length === 0 ? (
            <p className="text-[#5b6b8f]">No audit records yet.</p>
          ) : (
            data.auditLogs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e4e8f0] px-3 py-2">
                <div>
                  <b className="text-[#0b1b3d]">{log.actorName}</b>{' '}
                  <span className="text-[#5b6b8f]">({log.actorRole})</span> ·{' '}
                  <span className="font-semibold text-[#2a56c6]">{log.action}</span> ·{' '}
                  <span>{log.entityType} #{log.entityId}</span>
                  {log.details && <span className="text-[#5b6b8f]"> — {log.details}</span>}
                </div>
                <span className="text-[11px] text-[#5b6b8f] tabular-nums">{log.createdAt.slice(0, 16).replace('T', ' ')}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
