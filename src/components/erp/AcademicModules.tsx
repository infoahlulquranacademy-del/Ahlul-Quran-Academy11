import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Gamepad2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import {
  QAIDA_TOPICS,
  TAJWEED_CRITERIA,
  type CourseRecord,
  type ErpBootstrapData,
  type SessionUser,
} from '../../types.ts';

interface ModuleCommonProps {
  user: SessionUser;
  data: ErpBootstrapData;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onOpenStudent?: (studentId: number) => void;
}

const inputCls =
  'w-full rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-2 text-sm text-[#1d2b53] focus:border-transparent focus:outline-2 focus:outline-[#d4a437]';

/* ============================================================================
 * 1. COURSES & CURRICULUM (Editable by Admin, Viewable by All)
 * ========================================================================== */
export const CoursesView: React.FC<ModuleCommonProps> = ({ user, data, onRefresh, onNotify }) => {
  const isOwner = user.role === 'owner';
  const [editing, setEditing] = useState<CourseRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [levelsText, setLevelsText] = useState('');
  const [modulesText, setModulesText] = useState('');
  const [busy, setBusy] = useState(false);

  const openEdit = (c: CourseRecord) => {
    setEditing(c);
    setCreating(false);
    setTitle(c.title);
    setDescription(c.description);
    setLevelsText(c.levels.join(', '));
    setModulesText(c.modules.join('\n'));
  };

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setTitle('');
    setDescription('');
    setLevelsText('Beginner, Intermediate, Advanced');
    setModulesText('Module 1\nModule 2\nRevision & Assessment');
  };

  const saveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      const levels = levelsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const modules = modulesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      if (editing) {
        await apiFetch(`/api/erp/courses/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ title: title.trim(), description: description.trim(), levels, modules }),
        });
        onNotify('Course updated');
      } else {
        await apiFetch('/api/erp/courses', {
          method: 'POST',
          body: JSON.stringify({ title: title.trim(), description: description.trim(), levels, modules }),
        });
        onNotify('Course created');
      }
      setEditing(null);
      setCreating(false);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to save course');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5b6b8f]">
          Academy courses, structured curriculum milestones, and live student enrollment counts.
        </p>
        {isOwner && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#d4a437] px-4 py-2 text-xs font-bold text-[#0b1b3d] hover:brightness-95"
          >
            <Plus className="h-4 w-4" />
            Add Course
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.courses.map((c) => {
          const count = data.students.filter((s) => s.course === c.title).length;
          return (
            <div
              key={c.id}
              className="flex flex-col rounded-2xl border border-[#e4e8f0] bg-white p-5 shadow-[0_2px_10px_#0b1b3d0a]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-[#0b1b3d]">{c.title}</h3>
                  {c.description && <p className="mt-1 text-xs text-[#5b6b8f]">{c.description}</p>}
                </div>
                <span className="shrink-0 rounded-full bg-[#3a63c9]/12 px-2.5 py-0.5 text-xs font-semibold text-[#3a63c9] tabular-nums">
                  {count} students
                </span>
              </div>

              {c.levels.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.levels.map((lvl) => (
                    <span
                      key={lvl}
                      className="rounded-md bg-[#fff6dc] px-2 py-0.5 text-[11px] font-semibold text-[#9a6b00]"
                    >
                      {lvl}
                    </span>
                  ))}
                </div>
              )}

              <ul className="mt-3.5 flex-1 list-disc space-y-1.5 pl-5 text-xs text-[#1d2b53]">
                {c.modules.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>

              {isOwner && (
                <div className="mt-4 border-t border-[#e4e8f0] pt-3 text-right">
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#e4e8f0] px-3 py-1 text-xs font-semibold text-[#1d2b53] hover:bg-[#f8fafc]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Curriculum
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {(editing || creating) && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#0b1b3d]/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={saveCourse}
            className="w-full max-w-lg space-y-3 rounded-2xl border border-[#e4e8f0] bg-white p-6 shadow-2xl"
          >
            <h3 className="font-display text-2xl font-bold text-[#0b1b3d]">
              {editing ? `Edit Course · ${editing.title}` : 'New Academy Course'}
            </h3>
            <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
              Course Title
              <input value={title} onChange={(e) => setTitle(e.target.value)} required className={inputCls} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
              Description
              <input value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
              Levels (comma separated)
              <input value={levelsText} onChange={(e) => setLevelsText(e.target.value)} className={inputCls} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
              Curriculum Modules (one per line)
              <textarea
                rows={4}
                value={modulesText}
                onChange={(e) => setModulesText(e.target.value)}
                className={inputCls}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setCreating(false);
                }}
                className="cursor-pointer rounded-[10px] border border-[#e4e8f0] px-4 py-2 text-xs font-bold text-[#1d2b53]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-xs font-bold text-[#0b1b3d]"
              >
                {busy ? 'Saving…' : 'Save Course'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. NOORANI QAIDA & QURAN READING PROGRESS
 * ========================================================================== */
export const QuranProgressView: React.FC<ModuleCommonProps> = ({
  user,
  data,
  onRefresh,
  onNotify,
  onOpenStudent,
}) => {
  const isOwner = user.role === 'owner';
  const [selectedStudentId, setSelectedStudentId] = useState<number | ''>(data.students[0]?.id ?? '');
  const [busy, setBusy] = useState(false);

  // Quran Reading log form
  const [surah, setSurah] = useState('');
  const [ayahFrom, setAyahFrom] = useState('1');
  const [ayahTo, setAyahTo] = useState('10');
  const [accuracy, setAccuracy] = useState('90');
  const [fluency, setFluency] = useState('88');
  const [pronunciation, setPronunciation] = useState('90');
  const [tajweedScore, setTajweedScore] = useState('85');
  const [needsRevision, setNeedsRevision] = useState(false);
  const [notes, setNotes] = useState('');

  const activeSid = Number(selectedStudentId) || data.students[0]?.id || 0;
  const activeStudent = data.students.find((s) => s.id === activeSid);
  const stuQaida = data.qaidaProgress.filter((q) => q.studentId === activeSid);
  const stuReading = data.quranReadingProgress.filter((r) => r.studentId === activeSid);

  const completedQaidaCount = QAIDA_TOPICS.filter(
    (t) => stuQaida.find((q) => q.topicKey === t.key)?.status === 'completed'
  ).length;
  const qaidaPct = Math.round((completedQaidaCount / QAIDA_TOPICS.length) * 100);

  const updateQaidaTopic = async (
    topicKey: string,
    topicLabel: string,
    status: 'pending' | 'in_progress' | 'completed'
  ) => {
    if (!activeSid) return;
    setBusy(true);
    try {
      await apiFetch('/api/erp/qaida-progress', {
        method: 'POST',
        body: JSON.stringify({ studentId: activeSid, topicKey, topicLabel, status }),
      });
      onNotify(`Updated ${topicLabel}`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to update Qaida milestone');
    } finally {
      setBusy(false);
    }
  };

  const submitReadingLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSid || !surah.trim()) return;
    setBusy(true);
    try {
      await apiFetch('/api/erp/quran-reading', {
        method: 'POST',
        body: JSON.stringify({
          studentId: activeSid,
          surah: surah.trim(),
          ayahFrom: Number(ayahFrom),
          ayahTo: Number(ayahTo),
          accuracy: Number(accuracy),
          fluency: Number(fluency),
          pronunciation: Number(pronunciation),
          tajweedScore: Number(tajweedScore),
          needsRevision,
          notes: notes.trim(),
        }),
      });
      setSurah('');
      setNotes('');
      setNeedsRevision(false);
      onNotify('Quran reading log saved');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not save reading log');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#e4e8f0] bg-white p-4">
        <label className="text-xs font-bold text-[#5b6b8f]">
          Select Student
          <select
            value={activeSid || ''}
            onChange={(e) => setSelectedStudentId(Number(e.target.value))}
            className="ml-2 rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-1.5 text-sm font-semibold text-[#0b1b3d]"
          >
            {data.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.course})
              </option>
            ))}
          </select>
        </label>
        {activeStudent && onOpenStudent && (
          <button
            type="button"
            onClick={() => onOpenStudent(activeStudent.id)}
            className="ml-auto cursor-pointer rounded-xl border border-[#e4e8f0] px-3 py-1.5 text-xs font-bold text-[#2a56c6] hover:bg-[#f8fafc]"
          >
            Open Full Student Profile
          </button>
        )}
      </div>

      {!activeStudent ? (
        <div className="rounded-2xl border border-[#e4e8f0] bg-white p-10 text-center text-sm text-[#5b6b8f]">
          Add students to start tracking Noorani Qaida and Quran Reading progress.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Noorani Qaida Visual Checklist */}
          <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold text-[#0b1b3d]">
                  <Sparkles className="h-4 w-4 text-[#d4a437]" />
                  Noorani Qaida Roadmap
                </h3>
                <p className="text-xs text-[#5b6b8f]">
                  {completedQaidaCount} of {QAIDA_TOPICS.length} foundational topics completed
                </p>
              </div>
              <span className="rounded-full bg-[#16905f]/15 px-3 py-1 text-xs font-bold text-[#16905f] tabular-nums">
                {qaidaPct}%
              </span>
            </div>

            <div className="mb-4 h-2.5 overflow-hidden rounded-full bg-[#f1f4fb]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#d4a437] to-[#16905f] transition-all"
                style={{ width: `${qaidaPct}%` }}
              />
            </div>

            <div className="space-y-2">
              {QAIDA_TOPICS.map((t) => {
                const row = stuQaida.find((q) => q.topicKey === t.key);
                const status = row?.status || 'pending';
                return (
                  <div
                    key={t.key}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4e8f0] px-3 py-2.5"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#0b1b3d]">{t.label}</div>
                      {row?.updatedAt && (
                        <div className="text-[11px] text-[#5b6b8f]">
                          Updated {row.updatedAt} by {row.updatedBy}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1">
                      {(['pending', 'in_progress', 'completed'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={busy}
                          onClick={() => void updateQaidaTopic(t.key, t.label, st)}
                          className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold capitalize transition ${
                            status === st
                              ? st === 'completed'
                                ? 'bg-[#16905f] text-white'
                                : st === 'in_progress'
                                  ? 'bg-[#d4a437] text-[#0b1b3d]'
                                  : 'bg-[#0b1b3d] text-white'
                              : 'bg-[#f1f4fb] text-[#5b6b8f] hover:bg-[#e4e8f0]'
                          }`}
                        >
                          {st.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quran Reading Tracker & History */}
          <div className="space-y-5">
            <form onSubmit={submitReadingLog} className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-3">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#0b1b3d]">
                <BookOpen className="h-4 w-4 text-[#2a56c6]" />
                Log Quran Reading Session
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f] sm:col-span-1">
                  Surah Name
                  <input
                    value={surah}
                    onChange={(e) => setSurah(e.target.value)}
                    placeholder="e.g. Al-Baqarah"
                    required
                    className={inputCls}
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                  Ayah From
                  <input
                    type="number"
                    min={1}
                    value={ayahFrom}
                    onChange={(e) => setAyahFrom(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                  Ayah To
                  <input
                    type="number"
                    min={1}
                    value={ayahTo}
                    onChange={(e) => setAyahTo(e.target.value)}
                    className={inputCls}
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                  Accuracy %
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={accuracy}
                    onChange={(e) => setAccuracy(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                  Fluency %
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={fluency}
                    onChange={(e) => setFluency(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                  Pronunciation %
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={pronunciation}
                    onChange={(e) => setPronunciation(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
                  Tajweed %
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={tajweedScore}
                    onChange={(e) => setTajweedScore(e.target.value)}
                    className={inputCls}
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#d04a3f]">
                  <input
                    type="checkbox"
                    checked={needsRevision}
                    onChange={(e) => setNeedsRevision(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  Mark for Revision
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional teacher notes…"
                  className="flex-1 rounded-[10px] border border-[#e4e8f0] px-3 py-1.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-xs font-bold text-[#0b1b3d]"
                >
                  Save Reading Log
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
              <h4 className="mb-3 text-sm font-bold text-[#0b1b3d]">Reading History ({stuReading.length})</h4>
              {stuReading.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#5b6b8f]">No Quran reading logs recorded yet.</p>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {stuReading.map((r) => (
                    <div key={r.id} className="rounded-xl border border-[#e4e8f0] p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <b className="text-sm text-[#0b1b3d]">
                          {r.surah} · Ayah {r.ayahFrom}–{r.ayahTo}
                        </b>
                        <div className="flex items-center gap-2">
                          <span className="text-[#5b6b8f] tabular-nums">{r.date}</span>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/erp/quran-reading/${r.id}`, { method: 'DELETE' });
                                onNotify('Reading record removed');
                                await onRefresh();
                              }}
                              className="cursor-pointer text-[#d04a3f] hover:opacity-75"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-3 text-[#1d2b53]">
                        <span>Accuracy: <b>{r.accuracy}%</b></span>
                        <span>Fluency: <b>{r.fluency}%</b></span>
                        <span>Pronunciation: <b>{r.pronunciation}%</b></span>
                        <span>Tajweed: <b>{r.tajweedScore}%</b></span>
                        {r.needsRevision && <span className="font-bold text-[#d04a3f]">Needs Revision</span>}
                      </div>
                      {r.notes && <div className="mt-1 text-[#5b6b8f]">{r.notes}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 3. TAJWEED ASSESSMENTS (12 Criteria Evaluator)
 * ========================================================================== */
export const TajweedView: React.FC<ModuleCommonProps> = ({ user, data, onRefresh, onNotify }) => {
  const isOwner = user.role === 'owner';
  const [studentId, setStudentId] = useState<number>(data.students[0]?.id || 0);
  const [scores, setScores] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const c of TAJWEED_CRITERIA) init[c.key] = 4;
    return init;
  });
  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [comments, setComments] = useState('');
  const [busy, setBusy] = useState(false);

  const numericScore = useMemo(() => {
    const vals = TAJWEED_CRITERIA.map((c) => scores[c.key] ?? 4);
    const total = vals.reduce((s, v) => s + v, 0);
    return Math.round((total / (vals.length * 5)) * 100);
  }, [scores]);

  const gradePreview =
    numericScore >= 90
      ? 'Excellent'
      : numericScore >= 80
        ? 'Very Good'
        : numericScore >= 70
          ? 'Good'
          : numericScore >= 55
            ? 'Needs Practice'
            : 'Requires Revision';

  const submitAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSid = studentId || data.students[0]?.id;
    if (!targetSid) return;
    setBusy(true);
    try {
      await apiFetch('/api/erp/tajweed-assessments', {
        method: 'POST',
        body: JSON.stringify({
          studentId: targetSid,
          scores,
          numericScore,
          overallGrade: gradePreview,
          strengths: strengths.trim(),
          improvements: improvements.trim(),
          comments: comments.trim(),
        }),
      });
      setStrengths('');
      setImprovements('');
      setComments('');
      onNotify(`Saved Tajweed assessment (${gradePreview})`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to save assessment');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submitAssessment} className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-[#0b1b3d]">
              <Award className="h-5 w-5 text-[#d4a437]" />
              New 12-Point Tajweed Assessment
            </h3>
            <p className="text-xs text-[#5b6b8f]">Rate each Tajweed pillar from 1 (Needs Support) to 5 (Mastered).</p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={studentId || data.students[0]?.id || ''}
              onChange={(e) => setStudentId(Number(e.target.value))}
              className="rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-2 text-sm font-semibold text-[#0b1b3d]"
            >
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <div className="rounded-xl bg-[#0b1b3d] px-3.5 py-2 text-center text-xs text-white">
              <span className="font-bold text-[#d4a437] tabular-nums">{numericScore}%</span> · {gradePreview}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TAJWEED_CRITERIA.map((c) => {
            const val = scores[c.key] ?? 4;
            return (
              <div key={c.key} className="rounded-xl border border-[#e4e8f0] p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#1d2b53]">
                  <span>{c.label}</span>
                  <span className="font-bold text-[#9a6b00]">{val}/5</span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setScores((prev) => ({ ...prev, [c.key]: n }))}
                      className={`flex-1 cursor-pointer rounded-lg py-1 text-xs font-bold transition ${
                        val === n
                          ? 'bg-[#d4a437] text-[#0b1b3d]'
                          : 'bg-[#f1f4fb] text-[#5b6b8f] hover:bg-[#e4e8f0]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Strengths
            <input
              value={strengths}
              onChange={(e) => setStrengths(e.target.value)}
              placeholder="e.g. Clear Makharij & steady Madd"
              className={inputCls}
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Focus Areas
            <input
              value={improvements}
              onChange={(e) => setImprovements(e.target.value)}
              placeholder="e.g. Qalqalah emphasis on end stops"
              className={inputCls}
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Examiner Comments
            <input
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Overall guidance for next month"
              className={inputCls}
            />
          </label>
        </div>

        <div className="text-right">
          <button
            type="submit"
            disabled={busy || data.students.length === 0}
            className="cursor-pointer rounded-[10px] bg-[#d4a437] px-5 py-2 text-xs font-bold text-[#0b1b3d] disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Record Tajweed Assessment'}
          </button>
        </div>
      </form>

      {/* Assessments History Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
              <th className="px-4 py-3 text-left font-semibold">Date</th>
              <th className="px-4 py-3 text-left font-semibold">Student</th>
              <th className="px-4 py-3 text-left font-semibold">Score &amp; Grade</th>
              <th className="px-4 py-3 text-left font-semibold">Strengths &amp; Focus</th>
              <th className="px-4 py-3 text-right font-semibold" />
            </tr>
          </thead>
          <tbody>
            {data.tajweedAssessments.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#5b6b8f]">
                  No Tajweed assessments recorded yet.
                </td>
              </tr>
            ) : (
              data.tajweedAssessments.map((t) => {
                const stu = data.students.find((s) => s.id === t.studentId);
                return (
                  <tr key={t.id} className="border-b border-[#e4e8f0] last:border-0">
                    <td className="px-4 py-3 tabular-nums text-xs">{t.date}</td>
                    <td className="px-4 py-3 font-bold text-[#0b1b3d]">{stu?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-[#fff6dc] px-2.5 py-0.5 text-xs font-bold text-[#9a6b00]">
                        {t.overallGrade} · {t.numericScore}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#1d2b53]">
                      {t.strengths && <div><b>Strengths:</b> {t.strengths}</div>}
                      {t.improvements && <div className="text-[#5b6b8f]"><b>Improve:</b> {t.improvements}</div>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isOwner && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/erp/tajweed-assessments/${t.id}`, { method: 'DELETE' });
                            onNotify('Assessment deleted');
                            await onRefresh();
                          }}
                          className="cursor-pointer rounded-lg bg-[#d04a3f]/10 px-2.5 py-1 text-xs font-semibold text-[#d04a3f]"
                        >
                          Delete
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
  );
};

/* ============================================================================
 * 4. HIFZ PROGRAM TRACKER
 * ========================================================================== */
export const HifzView: React.FC<ModuleCommonProps> = ({ user, data, onRefresh, onNotify }) => {
  const isOwner = user.role === 'owner';
  const [onlyHifzCourse, setOnlyHifzCourse] = useState(false);
  const candidateStudents = useMemo(
    () =>
      onlyHifzCourse
        ? data.students.filter((s) => s.course.toLowerCase().includes('hifz') || s.course.toLowerCase().includes('revision'))
        : data.students,
    [data.students, onlyHifzCourse]
  );

  const [studentId, setStudentId] = useState<number>(candidateStudents[0]?.id || data.students[0]?.id || 0);
  const [surah, setSurah] = useState('');
  const [ayahsMemorized, setAyahsMemorized] = useState('');
  const [sabaq, setSabaq] = useState('');
  const [sabqi, setSabqi] = useState('');
  const [manzil, setManzil] = useState('');
  const [accuracy, setAccuracy] = useState('92');
  const [consistency, setConsistency] = useState('90');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const submitHifz = async (e: React.FormEvent) => {
    e.preventDefault();
    const sid = studentId || candidateStudents[0]?.id || data.students[0]?.id;
    if (!sid || !surah.trim()) return;
    setBusy(true);
    try {
      await apiFetch('/api/erp/hifz-progress', {
        method: 'POST',
        body: JSON.stringify({
          studentId: sid,
          surah: surah.trim(),
          ayahsMemorized: ayahsMemorized.trim(),
          sabaq: sabaq.trim(),
          sabqi: sabqi.trim(),
          manzil: manzil.trim(),
          accuracy: Number(accuracy),
          consistency: Number(consistency),
          notes: notes.trim(),
        }),
      });
      setSurah('');
      setAyahsMemorized('');
      setSabaq('');
      setSabqi('');
      setManzil('');
      setNotes('');
      onNotify('Hifz progress logged');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to save Hifz log');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submitHifz} className="rounded-2xl border border-[#e4e8f0] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#0b1b3d]">
            <ClipboardCheck className="h-5 w-5 text-[#9a6b00]" />
            Daily Hifz Sabaq / Sabqi / Manzil Log
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#5b6b8f]">
            <input
              type="checkbox"
              checked={onlyHifzCourse}
              onChange={(e) => setOnlyHifzCourse(e.target.checked)}
              className="h-4 w-4 rounded"
            />
            Filter Hifz/Revision students only
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Student
            <select
              value={studentId || candidateStudents[0]?.id || ''}
              onChange={(e) => setStudentId(Number(e.target.value))}
              className={inputCls}
            >
              {candidateStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.course})
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Current Surah / Juz
            <input
              value={surah}
              onChange={(e) => setSurah(e.target.value)}
              placeholder="e.g. Juz 30 · An-Naba"
              required
              className={inputCls}
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Ayahs Memorized / Total Range
            <input
              value={ayahsMemorized}
              onChange={(e) => setAyahsMemorized(e.target.value)}
              placeholder="e.g. Ayah 1–20"
              className={inputCls}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Sabaq (New Lesson)
            <input value={sabaq} onChange={(e) => setSabaq(e.target.value)} placeholder="Ayah 16–20" className={inputCls} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Sabqi (Recent Revision)
            <input value={sabqi} onChange={(e) => setSabqi(e.target.value)} placeholder="Last 7 pages" className={inputCls} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Manzil (Old Revision)
            <input value={manzil} onChange={(e) => setManzil(e.target.value)} placeholder="Half Juz" className={inputCls} />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Memorization Accuracy %
            <input type="number" min={0} max={100} value={accuracy} onChange={(e) => setAccuracy(e.target.value)} className={inputCls} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Consistency %
            <input type="number" min={0} max={100} value={consistency} onChange={(e) => setConsistency(e.target.value)} className={inputCls} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#5b6b8f]">
            Notes
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Mistakes or pace notes" className={inputCls} />
          </label>
          <button
            type="submit"
            disabled={busy || candidateStudents.length === 0}
            className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2.5 text-xs font-bold text-[#0b1b3d] disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save Hifz Log'}
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
              <th className="px-4 py-3 text-left font-semibold">Date</th>
              <th className="px-4 py-3 text-left font-semibold">Student</th>
              <th className="px-4 py-3 text-left font-semibold">Surah &amp; Ayahs</th>
              <th className="px-4 py-3 text-left font-semibold">Sabaq / Sabqi / Manzil</th>
              <th className="px-4 py-3 text-left font-semibold">Accuracy</th>
              <th className="px-4 py-3 text-right font-semibold" />
            </tr>
          </thead>
          <tbody>
            {data.hifzProgress.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#5b6b8f]">
                  No Hifz memorization logs yet.
                </td>
              </tr>
            ) : (
              data.hifzProgress.map((h) => {
                const stu = data.students.find((s) => s.id === h.studentId);
                return (
                  <tr key={h.id} className="border-b border-[#e4e8f0] last:border-0">
                    <td className="px-4 py-3 text-xs tabular-nums">{h.date}</td>
                    <td className="px-4 py-3 font-bold text-[#0b1b3d]">{stu?.name || '—'}</td>
                    <td className="px-4 py-3 text-xs">
                      <b>{h.surah}</b>
                      {h.ayahsMemorized && <div className="text-[#5b6b8f]">{h.ayahsMemorized}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#1d2b53]">
                      Sabaq: {h.sabaq || '—'} · Sabqi: {h.sabqi || '—'} · Manzil: {h.manzil || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-[#16905f] tabular-nums">
                      {h.accuracy}% ({h.consistency}% cons.)
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isOwner && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/erp/hifz-progress/${h.id}`, { method: 'DELETE' });
                            onNotify('Hifz entry removed');
                            await onRefresh();
                          }}
                          className="cursor-pointer rounded-lg bg-[#d04a3f]/10 px-2.5 py-1 text-xs font-semibold text-[#d04a3f]"
                        >
                          Delete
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
  );
};

/* ============================================================================
 * 5. QUIZZES, EDUCATIONAL GAMES & ARABIC LETTERS HUB
 * ========================================================================== */
interface QuizzesHubProps {
  user: SessionUser;
  data: ErpBootstrapData;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onLaunchQuiz?: () => void;
  onLaunchGames?: () => void;
  onLaunchLetters?: () => void;
  onOpenStudent?: (studentId: number) => void;
}

export const QuizzesHubView: React.FC<QuizzesHubProps> = ({
  user,
  data,
  onRefresh,
  onNotify,
  onLaunchQuiz,
  onLaunchGames,
  onLaunchLetters,
  onOpenStudent,
}) => {
  const canReassign = user.role === 'owner' || user.role === 'teacher';
  const [tab, setTab] = useState<'quizzes' | 'games' | 'letters'>('quizzes');
  const [studentFilter, setStudentFilter] = useState('');
  const [reassignTarget, setReassignTarget] = useState<{
    kind: 'quiz' | 'game';
    id: number;
    toStudentId: number;
  } | null>(null);
  const [reassignBusy, setReassignBusy] = useState(false);

  const completedQuizzes = useMemo(
    () => data.quizAttempts.filter((q) => q.status !== 'incomplete'),
    [data.quizAttempts]
  );
  const gameAttemptsOnly = useMemo(
    () => data.gameAttempts.filter((g) => g.activityType !== 'Arabic Letters'),
    [data.gameAttempts]
  );
  const letterAttemptsOnly = useMemo(
    () => data.gameAttempts.filter((g) => g.activityType === 'Arabic Letters'),
    [data.gameAttempts]
  );

  const avgQuiz = useMemo(() => {
    if (completedQuizzes.length === 0) return null;
    return Math.round(
      completedQuizzes.reduce((s, q) => s + q.percentage, 0) / completedQuizzes.length
    );
  }, [completedQuizzes]);

  const filteredQuizzes = data.quizAttempts.filter(
    (q) => !studentFilter || String(q.studentId) === studentFilter
  );
  const filteredGames = gameAttemptsOnly.filter(
    (g) => !studentFilter || String(g.studentId) === studentFilter
  );
  const filteredLetters = letterAttemptsOnly.filter(
    (g) => !studentFilter || String(g.studentId) === studentFilter
  );
  const masteredLettersTotal = (data.arabicLetterMastery || []).filter(
    (m) => m.mastered && (!studentFilter || String(m.studentId) === studentFilter)
  ).length;

  const confirmReassign = async () => {
    if (!reassignTarget || !reassignTarget.toStudentId) return;
    setReassignBusy(true);
    try {
      const endpoint =
        reassignTarget.kind === 'quiz'
          ? `/api/erp/quiz-attempts/${reassignTarget.id}/reassign`
          : `/api/erp/game-attempts/${reassignTarget.id}/reassign`;
      await apiFetch(endpoint, {
        method: 'PATCH',
        body: JSON.stringify({ studentId: reassignTarget.toStudentId }),
      });
      const targetName =
        data.students.find((s) => s.id === reassignTarget.toStudentId)?.name || 'student';
      setReassignTarget(null);
      onNotify(`Activity reassigned to ${targetName}`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not reassign activity');
    } finally {
      setReassignBusy(false);
    }
  };

  const renderReassignCell = (kind: 'quiz' | 'game', rowId: number, currentStudentId: number | null) => {
    if (!canReassign || data.students.length < 2) return <td className="px-4 py-3" />;
    const others = data.students.filter((s) => s.id !== currentStudentId);
    if (others.length === 0) return <td className="px-4 py-3" />;
    const isEditing = reassignTarget?.kind === kind && reassignTarget.id === rowId;
    return (
      <td className="px-4 py-3 text-right">
        {!isEditing ? (
          <button
            type="button"
            onClick={() =>
              setReassignTarget({ kind, id: rowId, toStudentId: others[0].id })
            }
            className="cursor-pointer rounded-lg border border-[#e4e8f0] bg-white px-2.5 py-1 text-xs font-semibold text-[#5b6b8f] hover:border-[#d4a437] hover:text-[#0b1b3d]"
          >
            Reassign
          </button>
        ) : (
          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
            <select
              value={reassignTarget.toStudentId}
              onChange={(e) =>
                setReassignTarget((prev) =>
                  prev ? { ...prev, toStudentId: Number(e.target.value) } : null
                )
              }
              className="rounded-lg border border-[#e4e8f0] bg-white px-2 py-1 text-xs font-semibold text-[#0b1b3d]"
            >
              {others.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={reassignBusy}
              onClick={() => void confirmReassign()}
              className="cursor-pointer rounded-lg bg-[#0b1b3d] px-2.5 py-1 text-xs font-bold text-[#d4a437]"
            >
              {reassignBusy ? 'Saving…' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => setReassignTarget(null)}
              className="cursor-pointer rounded-lg border border-[#e4e8f0] px-2 py-1 text-xs font-semibold text-[#5b6b8f]"
            >
              Cancel
            </button>
          </div>
        )}
      </td>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4e8f0] bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl bg-[#f8fafc] px-3.5 py-2 text-xs">
            <span className="text-[#5b6b8f]">Completed Quizzes:</span>{' '}
            <b className="text-[#0b1b3d] tabular-nums">{completedQuizzes.length}</b>
          </div>
          <div className="rounded-xl bg-[#f8fafc] px-3.5 py-2 text-xs">
            <span className="text-[#5b6b8f]">Avg Quiz Score:</span>{' '}
            <b className="text-[#16905f] tabular-nums">{avgQuiz !== null ? `${avgQuiz}%` : '—'}</b>
          </div>
          <div className="rounded-xl bg-[#f8fafc] px-3.5 py-2 text-xs">
            <span className="text-[#5b6b8f]">Game Sessions:</span>{' '}
            <b className="text-[#9a6b00] tabular-nums">{gameAttemptsOnly.length}</b>
          </div>
          <div className="rounded-xl bg-[#f8fafc] px-3.5 py-2 text-xs">
            <span className="text-[#5b6b8f]">Arabic Letters Sessions:</span>{' '}
            <b className="text-[#2a56c6] tabular-nums">{letterAttemptsOnly.length}</b>
          </div>
          <div className="rounded-xl bg-[#f8fafc] px-3.5 py-2 text-xs">
            <span className="text-[#5b6b8f]">Letters Mastered:</span>{' '}
            <b className="text-[#16905f] tabular-nums">{masteredLettersTotal}</b>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {onLaunchQuiz && (
            <button
              type="button"
              onClick={onLaunchQuiz}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#0b1b3d] px-3.5 py-2 text-xs font-bold text-[#d4a437]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Open Quran Quiz
            </button>
          )}
          {onLaunchGames && (
            <button
              type="button"
              onClick={onLaunchGames}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#d4a437] px-3.5 py-2 text-xs font-bold text-[#0b1b3d]"
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              Open Educational Games
            </button>
          )}
          {onLaunchLetters && (
            <button
              type="button"
              onClick={onLaunchLetters}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#d4a437]/60 bg-[#fff9e8] px-3.5 py-2 text-xs font-bold text-[#0b1b3d]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#9a6b00]" />
              Open Arabic Letters
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setTab('quizzes')}
          className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'quizzes' ? 'bg-[#0b1b3d] text-[#d4a437]' : 'border border-[#e4e8f0] bg-white text-[#5b6b8f]'
          }`}
        >
          Islamic Quizzes ({filteredQuizzes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('games')}
          className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'games' ? 'bg-[#0b1b3d] text-[#d4a437]' : 'border border-[#e4e8f0] bg-white text-[#5b6b8f]'
          }`}
        >
          Educational Games ({filteredGames.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('letters')}
          className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'letters' ? 'bg-[#0b1b3d] text-[#d4a437]' : 'border border-[#e4e8f0] bg-white text-[#5b6b8f]'
          }`}
        >
          Arabic Letters ({filteredLetters.length})
        </button>
        <select
          value={studentFilter}
          onChange={(e) => setStudentFilter(e.target.value)}
          className="ml-auto rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-1.5 text-sm"
        >
          <option value="">All students</option>
          {data.students.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.name} ({s.studentCode || `ID-${s.id}`})
            </option>
          ))}
        </select>
      </div>

      {tab === 'quizzes' ? (
        <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                <th className="px-4 py-3 text-left font-semibold">Date</th>
                <th className="px-4 py-3 text-left font-semibold">Student</th>
                <th className="px-4 py-3 text-left font-semibold">Quiz / Level</th>
                <th className="px-4 py-3 text-left font-semibold">Score &amp; Status</th>
                <th className="px-4 py-3 text-left font-semibold">Duration</th>
                <th className="px-4 py-3 text-right font-semibold" />
              </tr>
            </thead>
            <tbody>
              {filteredQuizzes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#5b6b8f]">
                    No quiz attempts recorded yet.
                  </td>
                </tr>
              ) : (
                filteredQuizzes.map((q) => (
                  <tr key={q.id} className="border-b border-[#e4e8f0] last:border-0">
                    <td className="px-4 py-3 text-xs tabular-nums">{q.playedAt}</td>
                    <td className="px-4 py-3 font-bold text-[#0b1b3d]">
                      {onOpenStudent && q.studentId ? (
                        <button
                          type="button"
                          onClick={() => onOpenStudent(q.studentId!)}
                          className="cursor-pointer hover:text-[#2a56c6] hover:underline"
                        >
                          {q.studentName}
                        </button>
                      ) : (
                        q.studentName
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <b>{q.quizTitle}</b> · {q.category} · Attempt #{q.attemptNumber || 1}
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums">
                      <span className={q.status === 'incomplete' ? 'text-[#c98a10]' : 'text-[#16905f]'}>
                        {q.percentage}% ({q.correctAnswers}/{q.totalQuestions})
                      </span>
                      {q.status === 'incomplete' && (
                        <span className="ml-1.5 text-[11px] font-semibold text-[#c98a10] uppercase">
                          · Incomplete
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5b6b8f] tabular-nums">{q.durationSec}s</td>
                    {renderReassignCell('quiz', q.id, q.studentId)}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
                <th className="px-4 py-3 text-left font-semibold">Date</th>
                <th className="px-4 py-3 text-left font-semibold">Student</th>
                <th className="px-4 py-3 text-left font-semibold">Activity &amp; Level</th>
                <th className="px-4 py-3 text-left font-semibold">Score / Accuracy</th>
                <th className="px-4 py-3 text-left font-semibold">Achievement &amp; Status</th>
                <th className="px-4 py-3 text-right font-semibold" />
              </tr>
            </thead>
            <tbody>
              {(tab === 'games' ? filteredGames : filteredLetters).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#5b6b8f]">
                    {tab === 'games'
                      ? 'No educational game sessions recorded yet.'
                      : 'No Arabic Letters practice sessions recorded yet.'}
                  </td>
                </tr>
              ) : (
                (tab === 'games' ? filteredGames : filteredLetters).map((g) => (
                  <tr key={g.id} className="border-b border-[#e4e8f0] last:border-0">
                    <td className="px-4 py-3 text-xs tabular-nums">{g.playedAt}</td>
                    <td className="px-4 py-3 font-bold text-[#0b1b3d]">
                      {onOpenStudent && g.studentId ? (
                        <button
                          type="button"
                          onClick={() => onOpenStudent(g.studentId!)}
                          className="cursor-pointer hover:text-[#2a56c6] hover:underline"
                        >
                          {g.studentName}
                        </button>
                      ) : (
                        g.studentName
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <b>{g.gameName}</b> · {g.levelLabel || g.category} · Attempt #{g.attemptNumber || 1}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#9a6b00] tabular-nums">
                      {g.score} pts
                      {typeof g.percentage === 'number' && g.percentage > 0 ? ` (${g.percentage}%)` : ''}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#1d2b53]">
                      <span>{g.achievement || g.status}</span>
                      {g.status === 'incomplete' && (
                        <span className="ml-1.5 font-semibold text-[#c98a10] uppercase">· Incomplete</span>
                      )}
                    </td>
                    {renderReassignCell('game', g.id, g.studentId)}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
