import React, { useState } from 'react';
import { Modal } from './Modal.tsx';
import {
  COURSES,
  CURRENCIES,
  DAYS,
  TIMEZONES,
  type CourseName,
  type CurrencyCode,
  type DayName,
  type LeadRecord,
  type LessonRecord,
  type LessonStatus,
  type StudentRecord,
  type TeacherRecord,
  type UserRole,
} from '../types.ts';

export type ActiveModalState =
  | null
  | { type: 'addStudent' }
  | { type: 'editStudent'; student: StudentRecord }
  | { type: 'enrollLead'; lead: LeadRecord }
  | { type: 'addTeacher' }
  | { type: 'editTeacher'; teacher: TeacherRecord }
  | { type: 'addTimetable' }
  | { type: 'addLead' }
  | { type: 'collectFee'; student: StudentRecord; suggested: number }
  | { type: 'paySalary'; teacher: TeacherRecord; suggested: number }
  | { type: 'updateLesson'; student: StudentRecord; lesson?: LessonRecord }
  | { type: 'addFeedback' }
  | { type: 'setTeacherPassword'; teacher: TeacherRecord }
  | { type: 'changeOwnPassword' };

interface ErpModalsProps {
  modal: ActiveModalState;
  role: UserRole;
  teachers: TeacherRecord[];
  students: StudentRecord[];
  today: string;
  defaultCurrency: CurrencyCode;
  onClose: () => void;
  onSaveStudent: (payload: Record<string, unknown>, existingId?: number, enrollLeadId?: number) => Promise<void>;
  onSaveTeacher: (payload: Record<string, unknown>, existingId?: number) => Promise<void>;
  onSaveTimetable: (payload: Record<string, unknown>) => Promise<void>;
  onSaveLead: (payload: Record<string, unknown>) => Promise<void>;
  onSaveFee: (studentId: number, amount: number, method: string, currency: CurrencyCode, notes: string) => Promise<void>;
  onSaveSalary: (teacherId: number, amount: number, method: string) => Promise<void>;
  onSaveLesson: (
    studentId: number,
    lesson: string,
    note: string,
    extra: { status: LessonStatus; homework: string; nextLesson: string }
  ) => Promise<void>;
  onSaveFeedback: (payload: Record<string, unknown>) => Promise<void>;
  onSetTeacherPassword: (teacherId: number, password: string) => Promise<void>;
  onChangeOwnPassword: (password: string) => Promise<void>;
}

const inputCls =
  'w-full rounded-[10px] border border-[#e4e8f0] bg-white px-3 py-2 text-sm text-[#1d2b53] focus:border-transparent focus:outline-2 focus:outline-[#d4a437]';
const labelCls = 'grid gap-1 text-xs font-semibold text-[#5b6b8f]';

export const ErpModals: React.FC<ErpModalsProps> = ({
  modal,
  role,
  teachers,
  students,
  today,
  defaultCurrency,
  onClose,
  onSaveStudent,
  onSaveTeacher,
  onSaveTimetable,
  onSaveLead,
  onSaveFee,
  onSaveSalary,
  onSaveLesson,
  onSaveFeedback,
  onSetTeacherPassword,
  onChangeOwnPassword,
}) => {
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  if (!modal) return null;

  const isOwner = role === 'owner';

  if (modal.type === 'addStudent' || modal.type === 'editStudent' || modal.type === 'enrollLead') {
    const s = modal.type === 'editStudent' ? modal.student : undefined;
    const l = modal.type === 'enrollLead' ? modal.lead : undefined;
    return (
      <StudentFormModal
        key={modal.type === 'editStudent' ? `edit-${s?.id}` : modal.type === 'enrollLead' ? `lead-${l?.id}` : 'add-stu'}
        modalType={modal.type}
        student={s}
        lead={l}
        isOwner={isOwner}
        teachers={teachers}
        today={today}
        defaultCurrency={defaultCurrency}
        busy={busy}
        onClose={onClose}
        onSave={(payload) => run(() => onSaveStudent(payload, s?.id, l?.id))}
      />
    );
  }

  if (modal.type === 'addTeacher' || modal.type === 'editTeacher') {
    const t = modal.type === 'editTeacher' ? modal.teacher : undefined;
    return (
      <Modal open title={t ? 'Edit teacher' : 'New teacher'} onClose={onClose}>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void run(() => onSaveTeacher(Object.fromEntries(fd.entries()), t?.id));
          }}
        >
          <label className={labelCls}>
            Teacher name
            <input name="name" required defaultValue={t?.name || ''} className={inputCls} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Phone
              <input name="phone" defaultValue={t?.phone || ''} className={inputCls} />
            </label>
            <label className={labelCls}>
              Email
              <input name="email" type="email" defaultValue={t?.email || ''} className={inputCls} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Timezone
              <select name="timezone" defaultValue={t?.timezone || 'UTC'} className={inputCls}>
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </label>
            <label className={labelCls}>
              Monthly salary (Rs)
              <input name="salary" type="number" min={0} defaultValue={t?.salary ?? 0} className={inputCls} />
            </label>
          </div>
          <label className={labelCls}>
            Login password (optional, min 6 characters)
            <input name="password" type="password" minLength={6} className={inputCls} />
          </label>
          <div className="mt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
            >
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (modal.type === 'addTimetable') {
    return (
      <Modal open title="Schedule class" onClose={onClose}>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void run(() => onSaveTimetable(Object.fromEntries(fd.entries())));
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Day
              <select name="day" defaultValue="Mon" className={inputCls}>
                {DAYS.map((d: DayName) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelCls}>
              Time
              <input name="time" type="time" required className={inputCls} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Duration
              <select name="duration" defaultValue="30 min" className={inputCls}>
                <option value="30 min">30 min</option>
                <option value="45 min">45 min</option>
                <option value="60 min">60 min</option>
              </select>
            </label>
            <label className={labelCls}>
              Timezone
              <select name="timezone" defaultValue="UTC" className={inputCls}>
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </label>
          </div>
          <label className={labelCls}>
            Student
            <select name="studentId" required className={inputCls}>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          {isOwner && (
            <label className={labelCls}>
              Teacher
              <select name="teacherId" defaultValue="" className={inputCls}>
                <option value="">— student&apos;s teacher —</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="mt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
            >
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (modal.type === 'addLead') {
    return (
      <Modal open title="New admission inquiry" onClose={onClose}>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void run(() => onSaveLead(Object.fromEntries(fd.entries())));
          }}
        >
          <label className={labelCls}>
            Applicant Name
            <input name="name" required className={inputCls} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              WhatsApp number
              <input name="phone" className={inputCls} />
            </label>
            <label className={labelCls}>
              Email
              <input name="email" type="email" className={inputCls} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Country
              <input name="country" className={inputCls} />
            </label>
            <label className={labelCls}>
              Interested in
              <select name="course" defaultValue={COURSES[0]} className={inputCls}>
                {COURSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className={labelCls}>
            Notes
            <input name="notes" placeholder="Preferred timings or background" className={inputCls} />
          </label>
          <div className="mt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
            >
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (modal.type === 'collectFee') {
    const stuCur = modal.student.currency || defaultCurrency;
    return (
      <Modal open title={`Collect fee · ${modal.student.name}`} onClose={onClose}>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void run(() =>
              onSaveFee(
                modal.student.id,
                Number(fd.get('amount')),
                String(fd.get('method')),
                String(fd.get('currency') || stuCur) as CurrencyCode,
                String(fd.get('notes') || '')
              )
            );
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Amount
              <input
                name="amount"
                type="number"
                min={1}
                required
                defaultValue={modal.suggested}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              Currency
              <select name="currency" defaultValue={stuCur} className={inputCls}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <label className={labelCls}>
            Method
            <select name="method" defaultValue="Cash" className={inputCls}>
              <option value="Cash">Cash</option>
              <option value="Bank transfer">Bank transfer</option>
              <option value="JazzCash">JazzCash</option>
              <option value="Easypaisa">Easypaisa</option>
              <option value="Wise / Wire">Wise / International Wire</option>
              <option value="Card">Card / Stripe</option>
            </select>
          </label>
          <label className={labelCls}>
            Receipt Notes (optional)
            <input name="notes" placeholder="Transaction reference" className={inputCls} />
          </label>
          <div className="mt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
            >
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (modal.type === 'paySalary') {
    return (
      <Modal open title={`Pay salary · ${modal.teacher.name}`} onClose={onClose}>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void run(() =>
              onSaveSalary(modal.teacher.id, Number(fd.get('amount')), String(fd.get('method')))
            );
          }}
        >
          <label className={labelCls}>
            Amount (Rs)
            <input
              name="amount"
              type="number"
              min={1}
              required
              defaultValue={modal.suggested}
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            Method
            <select name="method" defaultValue="Cash" className={inputCls}>
              <option value="Cash">Cash</option>
              <option value="Bank transfer">Bank transfer</option>
              <option value="JazzCash">JazzCash</option>
              <option value="Easypaisa">Easypaisa</option>
            </select>
          </label>
          <div className="mt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
            >
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (modal.type === 'updateLesson') {
    return (
      <Modal open title={`Lesson · ${modal.student.name}`} onClose={onClose}>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void run(() =>
              onSaveLesson(
                modal.student.id,
                String(fd.get('lesson') || ''),
                String(fd.get('note') || ''),
                {
                  status: String(fd.get('status') || 'completed') as LessonStatus,
                  homework: String(fd.get('homework') || ''),
                  nextLesson: String(fd.get('nextLesson') || ''),
                }
              )
            );
          }}
        >
          <label className={labelCls}>
            Current lesson (e.g. Para 3, Page 12)
            <input name="lesson" required defaultValue={modal.lesson?.lesson || ''} className={inputCls} />
          </label>
          <label className={labelCls}>
            Status
            <select name="status" defaultValue={modal.lesson?.status || 'completed'} className={inputCls}>
              <option value="completed">Completed</option>
              <option value="taught">Taught</option>
              <option value="partial">Partial</option>
              <option value="needs_revision">Needs Revision</option>
            </select>
          </label>
          <label className={labelCls}>
            Homework (optional)
            <input name="homework" defaultValue={modal.lesson?.homework || ''} className={inputCls} />
          </label>
          <label className={labelCls}>
            Next lesson (optional)
            <input name="nextLesson" defaultValue={modal.lesson?.nextLesson || ''} className={inputCls} />
          </label>
          <label className={labelCls}>
            Teacher note (optional)
            <input name="note" defaultValue={modal.lesson?.note || ''} className={inputCls} />
          </label>
          <div className="mt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
            >
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (modal.type === 'addFeedback') {
    return (
      <Modal open title="Parent feedback" onClose={onClose}>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void run(() => onSaveFeedback(Object.fromEntries(fd.entries())));
          }}
        >
          <label className={labelCls}>
            Student
            <select name="studentId" required className={inputCls}>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Parent / Guardian
              <input name="parent" className={inputCls} />
            </label>
            <label className={labelCls}>
              Date
              <input name="date" type="date" defaultValue={today} className={inputCls} />
            </label>
          </div>
          <label className={labelCls}>
            Rating
            <select name="rating" defaultValue="5" className={inputCls}>
              <option value="5">5 – Excellent</option>
              <option value="4">4 – Very good</option>
              <option value="3">3 – Good</option>
              <option value="2">2 – Needs improvement</option>
              <option value="1">1 – Poor</option>
            </select>
          </label>
          <label className={labelCls}>
            Comments and suggestions
            <input name="comments" className={inputCls} />
          </label>
          <div className="mt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
            >
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (modal.type === 'setTeacherPassword') {
    return (
      <Modal open title={`Set password · ${modal.teacher.name}`} onClose={onClose}>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void run(() => onSetTeacherPassword(modal.teacher.id, String(fd.get('password') || '')));
          }}
        >
          <label className={labelCls}>
            New password (min 6 characters)
            <input name="password" type="password" minLength={6} required className={inputCls} />
          </label>
          <div className="mt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
            >
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (modal.type === 'changeOwnPassword') {
    return (
      <Modal open title={isOwner ? 'Change owner password' : 'Change my password'} onClose={onClose}>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void run(() => onChangeOwnPassword(String(fd.get('password') || '')));
          }}
        >
          <label className={labelCls}>
            New password (min 6 characters)
            <input name="password" type="password" minLength={6} required className={inputCls} />
          </label>
          <div className="mt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
            >
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  return null;
};

function StudentFormModal({
  modalType,
  student,
  lead,
  isOwner,
  teachers,
  today,
  defaultCurrency,
  busy,
  onClose,
  onSave,
}: {
  modalType: 'addStudent' | 'editStudent' | 'enrollLead';
  student?: StudentRecord;
  lead?: LeadRecord;
  isOwner: boolean;
  teachers: TeacherRecord[];
  today: string;
  defaultCurrency: CurrencyCode;
  busy: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const s = student;
  const l = lead;
  const [photoDataUrl, setPhotoDataUrl] = useState<string>(s?.photoDataUrl || '');
  const [photoErr, setPhotoErr] = useState('');

  const title =
    modalType === 'enrollLead'
      ? 'Enroll student'
      : modalType === 'editStudent'
        ? 'Edit student'
        : 'New student';

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoErr('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setPhotoErr('Please choose a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 480 * 1024) {
      setPhotoErr('Please upload an image under 480 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <Modal open title={title} onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const payload = {
            ...Object.fromEntries(fd.entries()),
            photoDataUrl,
          };
          void onSave(payload);
        }}
      >
        <div className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-[#e4e8f0] bg-[#fdfbf7] p-3">
          {photoDataUrl ? (
            <img
              src={photoDataUrl}
              alt="Student preview"
              className="h-14 w-14 rounded-full border-2 border-[#d4a437] object-cover"
            />
          ) : (
            <div className="grid h-14 w-14 place-items-center rounded-full border border-[#d4a437]/50 bg-[#0b1b3d] text-sm font-bold text-[#d4a437]">
              {(s?.name || l?.name || 'ST').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex-1 text-xs">
            <div className="font-bold text-[#0b1b3d]">Student Profile Photo</div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <label className="cursor-pointer rounded-lg border border-[#e4e8f0] bg-white px-3 py-1.5 font-semibold text-[#0b1b3d] hover:border-[#d4a437]">
                Upload Photo
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePhotoFile} />
              </label>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl('')}
                  className="cursor-pointer rounded-lg px-2 py-1.5 font-semibold text-[#d04a3f] hover:bg-[#fff1f2]"
                >
                  Remove
                </button>
              )}
            </div>
            {photoErr && <div className="mt-1 text-[11px] font-semibold text-[#d04a3f]">{photoErr}</div>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={labelCls}>
            {isOwner ? 'Full name' : 'Student name'}
            <input name="name" required defaultValue={s?.name || l?.name || ''} className={inputCls} />
          </label>
          <label className={labelCls}>
            Status
            <select name="status" defaultValue={s?.status || 'active'} className={inputCls}>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="graduated">Graduated</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>
            Age
            <input name="age" type="number" min={1} max={100} defaultValue={s?.age ?? ''} className={inputCls} />
          </label>
          <label className={labelCls}>
            Country
            <input name="country" defaultValue={s?.country || l?.country || ''} className={inputCls} />
          </label>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={labelCls}>
            Parent / Guardian
            <input name="parent" defaultValue={s?.parent || ''} className={inputCls} />
          </label>
          <label className={labelCls}>
            Parent Email
            <input name="parentEmail" type="email" defaultValue={s?.parentEmail || l?.email || ''} className={inputCls} />
          </label>
        </div>
        {isOwner && (
          <label className={labelCls}>
            WhatsApp number
            <input name="phone" defaultValue={s?.phone || l?.phone || ''} className={inputCls} />
          </label>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={labelCls}>
            Course
            <select name="course" defaultValue={s?.course || l?.course || COURSES[0]} className={inputCls}>
              {COURSES.map((c: CourseName) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Current Level
            <input name="currentLevel" placeholder="e.g. Level 2 / Juz 30" defaultValue={s?.currentLevel || ''} className={inputCls} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>
            Timezone
            <select name="timezone" defaultValue={s?.timezone || 'UTC'} className={inputCls}>
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Preferred Language
            <select name="language" defaultValue={s?.language || 'en'} className={inputCls}>
              <option value="en">English</option>
              <option value="ur">Urdu</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>
            Class days
            <input
              name="days"
              placeholder="e.g. Mon, Wed, Fri"
              defaultValue={s?.days || ''}
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            Class time
            <input name="time" type="time" defaultValue={s?.time || ''} className={inputCls} />
          </label>
        </div>
        {isOwner && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className={labelCls}>
                Teacher
                <select name="teacherId" defaultValue={s?.teacherId ?? ''} className={inputCls}>
                  <option value="">— none —</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelCls}>
                Joining date
                <input name="joined" type="date" defaultValue={s?.joined || today} className={inputCls} />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className={labelCls}>
                Currency
                <select name="currency" defaultValue={s?.currency || defaultCurrency} className={inputCls}>
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className={labelCls}>
                Monthly Fee
                <input
                  name="fee"
                  type="number"
                  min={0}
                  required
                  defaultValue={s?.fee ?? 0}
                  className={inputCls}
                />
              </label>
              <label className={labelCls}>
                Discount
                <input name="discount" type="number" min={0} defaultValue={s?.discount ?? 0} className={inputCls} />
              </label>
              <label className={labelCls}>
                Scholarship
                <input name="scholarship" type="number" min={0} defaultValue={s?.scholarship ?? 0} className={inputCls} />
              </label>
            </div>
          </>
        )}
        <div className="mt-2 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-[10px] border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#1d2b53] hover:bg-[#f8fafc]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-[10px] bg-[#d4a437] px-4 py-2 text-sm font-semibold text-[#0b1b3d] hover:brightness-95 disabled:opacity-60"
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
