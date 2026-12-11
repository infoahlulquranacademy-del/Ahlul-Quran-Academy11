import React, { useMemo, useState } from 'react';
import { CheckCircle2, Eye, FileText, RefreshCw, Send, Sparkles } from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import type { ErpBootstrapData, MonthlyReportRecord, SessionUser } from '../../types.ts';
import { MonthlyReportPdf } from './MonthlyReportPdf.tsx';

interface MonthlyReportsViewProps {
  user: SessionUser;
  data: ErpBootstrapData;
  selectedMonth: string;
  onChangeMonth: (month: string) => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const MonthlyReportsView: React.FC<MonthlyReportsViewProps> = ({
  user,
  data,
  selectedMonth,
  onChangeMonth,
  onRefresh,
  onNotify,
}) => {
  const isOwner = user.role === 'owner';
  const [statusFilter, setStatusFilter] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<MonthlyReportRecord | null>(null);
  const [preview, setPreview] = useState<MonthlyReportRecord | null>(null);

  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [comments, setComments] = useState('');
  const [goals, setGoals] = useState('');

  const monthReports = useMemo(() => {
    return data.monthlyReports.filter(
      (r) => r.month === selectedMonth && (!statusFilter || r.status === statusFilter)
    );
  }, [data.monthlyReports, selectedMonth, statusFilter]);

  const generateAll = async () => {
    setBusy(true);
    try {
      const res = await apiFetch<{ count: number }>('/api/erp/reports/generate', {
        method: 'POST',
        body: JSON.stringify({ month: selectedMonth }),
      });
      onNotify(`Generated/refreshed ${res.count} monthly reports`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not generate reports');
    } finally {
      setBusy(false);
    }
  };

  const generateSingle = async (studentId: number) => {
    setBusy(true);
    try {
      await apiFetch('/api/erp/reports/generate', {
        method: 'POST',
        body: JSON.stringify({ month: selectedMonth, studentId }),
      });
      onNotify('Monthly report prepared');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to generate report');
    } finally {
      setBusy(false);
    }
  };

  const openEditor = (rep: MonthlyReportRecord) => {
    setEditing(rep);
    setStrengths(rep.teacherStrengths || '');
    setImprovements(rep.teacherImprovements || '');
    setComments(rep.teacherComments || '');
    setGoals(rep.nextMonthGoals || '');
  };

  const saveReportChanges = async (nextStatus?: MonthlyReportRecord['status']) => {
    if (!editing) return;
    setBusy(true);
    try {
      await apiFetch(`/api/erp/reports/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          teacherStrengths: strengths,
          teacherImprovements: improvements,
          teacherComments: comments,
          nextMonthGoals: goals,
          status: nextStatus || editing.status,
        }),
      });
      onNotify(nextStatus ? `Report marked ${nextStatus}` : 'Report saved');
      setEditing(null);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to save report');
    } finally {
      setBusy(false);
    }
  };

  const updateStatus = async (rep: MonthlyReportRecord, status: MonthlyReportRecord['status']) => {
    setBusy(true);
    try {
      await apiFetch(`/api/erp/reports/${rep.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      onNotify(`Report marked ${status}`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Status update failed');
    } finally {
      setBusy(false);
    }
  };

  const missingStudents = data.students.filter(
    (s) => !data.monthlyReports.some((r) => r.studentId === s.id && r.month === selectedMonth)
  );

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#e4e8f0] bg-white p-4">
        <label className="text-xs font-semibold text-[#5b6b8f]">
          Month
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => e.target.value && onChangeMonth(e.target.value)}
            className="ml-2 rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-1.5 text-sm text-[#0b1b3d]"
          />
        </label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-1.5 text-sm text-[#1d2b53]"
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="reviewed">Teacher Reviewed</option>
          <option value="approved">Admin Approved</option>
          <option value="sent">Sent to Parent</option>
        </select>
        <button
          type="button"
          disabled={busy || data.students.length === 0}
          onClick={generateAll}
          className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#d4a437] px-4 py-2 text-xs font-bold text-[#0b1b3d] hover:brightness-95 disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Generate / Refresh All ({data.students.length})
        </button>
      </div>

      {/* Reports Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
              <th className="px-4 py-3 text-left font-semibold">Student</th>
              <th className="px-4 py-3 text-left font-semibold">Attendance</th>
              <th className="px-4 py-3 text-left font-semibold">Lessons</th>
              <th className="px-4 py-3 text-left font-semibold">Tajweed</th>
              <th className="px-4 py-3 text-left font-semibold">Quizzes</th>
              <th className="px-4 py-3 text-left font-semibold">Games &amp; Letters</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {monthReports.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-[#5b6b8f]">
                  No reports generated for {selectedMonth} yet. Click &ldquo;Generate / Refresh All&rdquo; above.
                </td>
              </tr>
            ) : (
              monthReports.map((r) => {
                const stu = data.students.find((s) => s.id === r.studentId);
                if (!stu) return null;
                const badgeCls =
                  r.status === 'sent'
                    ? 'bg-[#16905f]/15 text-[#16905f]'
                    : r.status === 'approved'
                      ? 'bg-[#2a56c6]/15 text-[#2a56c6]'
                      : r.status === 'reviewed'
                        ? 'bg-[#d4a437]/20 text-[#9a6b00]'
                        : 'bg-[#f1f4fb] text-[#5b6b8f]';
                return (
                  <tr key={r.id} className="border-b border-[#e4e8f0] last:border-0">
                    <td className="px-4 py-3">
                      <b className="text-[#0b1b3d]">{stu.name}</b>
                      <div className="text-xs text-[#5b6b8f]">{stu.course}</div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {r.snapshot.attendancePct !== null ? `${r.snapshot.attendancePct}%` : '—'}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{r.snapshot.lessonsCompleted}</td>
                    <td className="px-4 py-3">
                      {r.snapshot.latestTajweedGrade || '—'}
                      {r.snapshot.avgTajweedScore !== null ? ` (${r.snapshot.avgTajweedScore}%)` : ''}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {r.snapshot.avgQuizPercentage !== null ? `${r.snapshot.avgQuizPercentage}%` : '—'}
                      <div className="text-[11px] text-[#5b6b8f]">
                        {r.snapshot.quizAttemptsCount} completed
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">
                      <div>
                        <b>{r.snapshot.gamesCompletedCount ?? r.snapshot.gamesPlayedCount ?? 0}</b> games
                      </div>
                      <div className="text-[11px] text-[#9a6b00]">
                        {r.snapshot.arabicLettersMasteredCount ?? 0}/{r.snapshot.arabicLettersTotalCount ?? 28} letters
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${badgeCls}`}>
                        {r.status}
                      </span>
                      {r.parentViewedAt && (
                        <div className="mt-0.5 text-[10px] font-semibold text-[#16905f]">Parent viewed</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditor(r)}
                        className="mr-1.5 cursor-pointer rounded-lg border border-[#e4e8f0] px-2.5 py-1 text-xs font-semibold text-[#1d2b53] hover:bg-[#f8fafc]"
                      >
                        Review / Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreview(r)}
                        className="mr-1.5 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#e4e8f0] px-2.5 py-1 text-xs font-semibold text-[#2a56c6] hover:bg-[#f8fafc]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        PDF
                      </button>
                      {isOwner && r.status !== 'approved' && r.status !== 'sent' && (
                        <button
                          type="button"
                          onClick={() => void updateStatus(r, 'approved')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#16905f] px-2.5 py-1 text-xs font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </button>
                      )}
                      {isOwner && r.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => void updateStatus(r, 'sent')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0b1b3d] px-2.5 py-1 text-xs font-bold text-[#d4a437]"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Mark Sent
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

      {/* Students without a report yet for selected month */}
      {missingStudents.length > 0 && (
        <div className="rounded-2xl border border-[#e4e8f0] bg-[#f8fafc] p-4">
          <div className="mb-2 text-xs font-bold text-[#5b6b8f] uppercase">
            Students missing {selectedMonth} draft ({missingStudents.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {missingStudents.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={busy}
                onClick={() => void generateSingle(s.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0b1b3d] hover:border-[#d4a437]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#d4a437]" />
                Generate · {s.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Report Review Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#0b1b3d]/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[#e4e8f0] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-2xl font-bold text-[#0b1b3d]">
                <FileText className="h-5 w-5 text-[#d4a437]" />
                Review Monthly Report ({editing.month})
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="cursor-pointer text-xs font-bold text-[#5b6b8f] hover:text-[#0b1b3d]"
              >
                Close
              </button>
            </div>
            <div className="space-y-3">
              <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                Strengths &amp; Achievements
                <textarea
                  rows={2}
                  value={strengths}
                  onChange={(e) => setStrengths(e.target.value)}
                  className="w-full rounded-[10px] border border-[#e4e8f0] p-2.5 text-sm text-[#1d2b53]"
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                Areas for Improvement
                <textarea
                  rows={2}
                  value={improvements}
                  onChange={(e) => setImprovements(e.target.value)}
                  className="w-full rounded-[10px] border border-[#e4e8f0] p-2.5 text-sm text-[#1d2b53]"
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                Teacher Comments
                <textarea
                  rows={2}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="w-full rounded-[10px] border border-[#e4e8f0] p-2.5 text-sm text-[#1d2b53]"
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                Next Month Learning Goals
                <textarea
                  rows={2}
                  value={goals}
                  onChange={(e) => setGoals(e.target.value)}
                  className="w-full rounded-[10px] border border-[#e4e8f0] p-2.5 text-sm text-[#1d2b53]"
                />
              </label>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void saveReportChanges()}
                className="cursor-pointer rounded-[10px] border border-[#e4e8f0] px-4 py-2 text-xs font-bold text-[#1d2b53]"
              >
                Save Draft
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void saveReportChanges('reviewed')}
                className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-xs font-bold text-[#0b1b3d]"
              >
                Save &amp; Mark Reviewed
              </button>
              {isOwner && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void saveReportChanges('approved')}
                  className="cursor-pointer rounded-[10px] bg-[#16905f] px-4 py-2 text-xs font-bold text-white"
                >
                  Approve Report
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Printable PDF Preview */}
      {preview && (() => {
        const stu = data.students.find((s) => s.id === preview.studentId);
        if (!stu) return null;
        const tch = data.teachers.find((t) => t.id === stu.teacherId);
        return (
          <MonthlyReportPdf
            report={preview}
            student={stu}
            teacher={tch}
            settings={data.settings}
            onClose={() => setPreview(null)}
            onMarkSent={
              isOwner && preview.status === 'approved'
                ? () => updateStatus(preview, 'sent')
                : undefined
            }
          />
        );
      })()}
    </div>
  );
};
