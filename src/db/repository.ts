import { and, asc, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import { db } from './index.ts';
import {
  academySettings,
  arabicLetterMastery,
  attendance,
  auditLogs,
  authCredentials,
  courses,
  feedback,
  fees,
  gameAttempts,
  hifzProgress,
  leads,
  lessonLogs,
  lessons,
  messages,
  monthlyReports,
  notifications,
  parents,
  parentStudents,
  qaidaProgress,
  quizAttempts,
  quizProgress,
  quranReadingProgress,
  salaries,
  studentPrivate,
  students,
  tajweedAssessments,
  teachers,
  timetable,
} from './schema.ts';
import type { SessionUser } from '../middleware/auth.ts';
import {
  COURSE_OUTLINES,
  QAIDA_TOPICS,
  type CurrencyCode,
  type LanguageCode,
  type MonthlyReportSnapshot,
  type SmartAlert,
} from '../types.ts';

export const ALLOWED_COURSES = [
  'Noorani Qaida',
  'Iqra Book',
  'Quran Reading',
  'Nazra & Tajweed',
  'Hifz Program',
  'Quran Revision',
  'Tafseer & Duas',
] as const;

export const ALLOWED_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const ALLOWED_ATTENDANCE = ['P', 'A', 'T', 'L'] as const;
export const ALLOWED_LEAD_STATUS = [
  'new',
  'under_review',
  'trial',
  'approved',
  'rejected',
  'enrolled',
] as const;

function nowISO(): string {
  return new Date().toISOString();
}

export async function ensureDefaultCourses() {
  try {
    const existing = await db.select({ id: courses.id }).from(courses).limit(1);
    if (existing.length > 0) return;
    for (let i = 0; i < COURSE_OUTLINES.length; i++) {
      const c = COURSE_OUTLINES[i];
      const slug = c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await db
        .insert(courses)
        .values({
          slug,
          title: c.title,
          description: `${c.title} structured international academy curriculum`,
          levelsJson: JSON.stringify(['Beginner', 'Intermediate', 'Advanced']),
          modulesJson: JSON.stringify(c.items),
          sortOrder: i + 1,
        })
        .onConflictDoNothing();
    }
  } catch (error) {
    console.error('Failed seeding default courses:', error);
  }
}

export async function getPublicSettings() {
  try {
    const [row] = await db
      .select()
      .from(academySettings)
      .where(eq(academySettings.id, 'default'))
      .limit(1);
    return {
      academyName: row?.academyName || 'Ahlul Quran Academy',
      logoUrl: row?.logoDataUrl || '/aqa-logo.jpg',
      hasCustomLogo: Boolean(row?.logoDataUrl),
      email: row?.email || 'info.ahlulquranacademy@gmail.com',
      phone: row?.phone || '+92 311 1137113',
      defaultCurrency: (row?.defaultCurrency || 'PKR') as CurrencyCode,
      defaultTimezone: row?.defaultTimezone || 'UTC',
      defaultLanguage: (row?.defaultLanguage === 'ur' ? 'ur' : 'en') as LanguageCode,
      reportFooter: row?.reportFooter || 'Empowering hearts with the light of the Noble Quran.',
      whatsappEnabled: row?.whatsappEnabled ?? true,
      emailEnabled: row?.emailEnabled ?? true,
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    };
  } catch (error) {
    console.error('Database query failed (getPublicSettings):', error);
    return {
      academyName: 'Ahlul Quran Academy',
      logoUrl: '/aqa-logo.jpg',
      hasCustomLogo: false,
      email: 'info.ahlulquranacademy@gmail.com',
      phone: '+92 311 1137113',
      defaultCurrency: 'PKR' as CurrencyCode,
      defaultTimezone: 'UTC',
      defaultLanguage: 'en' as LanguageCode,
      reportFooter: 'Empowering hearts with the light of the Noble Quran.',
      whatsappEnabled: true,
      emailEnabled: true,
      stripeConfigured: false,
    };
  }
}

export async function getPublicFaculty(): Promise<Array<{ id: number; name: string }>> {
  try {
    return await db
      .select({ id: teachers.id, name: teachers.name })
      .from(teachers)
      .where(eq(teachers.status, 'active'))
      .orderBy(asc(teachers.name))
      .limit(12);
  } catch (error) {
    console.error('Database query failed (getPublicFaculty):', error);
    return [];
  }
}

export async function updateAcademyLogo(logoDataUrl: string) {
  await db
    .insert(academySettings)
    .values({
      id: 'default',
      academyName: 'Ahlul Quran Academy',
      logoDataUrl,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: academySettings.id,
      set: { logoDataUrl, updatedAt: new Date() },
    });
  return await getPublicSettings();
}

export async function updateAcademySettings(input: {
  academyName?: string;
  email?: string;
  phone?: string;
  defaultCurrency?: string;
  defaultTimezone?: string;
  defaultLanguage?: string;
  reportFooter?: string;
  whatsappEnabled?: boolean;
  emailEnabled?: boolean;
}) {
  const cur = await getPublicSettings();
  await db
    .insert(academySettings)
    .values({
      id: 'default',
      academyName: input.academyName || cur.academyName,
      logoDataUrl: cur.hasCustomLogo ? cur.logoUrl : '',
      email: input.email ?? cur.email,
      phone: input.phone ?? cur.phone,
      defaultCurrency: input.defaultCurrency || cur.defaultCurrency,
      defaultTimezone: input.defaultTimezone || cur.defaultTimezone,
      defaultLanguage: input.defaultLanguage || cur.defaultLanguage,
      reportFooter: input.reportFooter ?? cur.reportFooter,
      whatsappEnabled: input.whatsappEnabled ?? cur.whatsappEnabled,
      emailEnabled: input.emailEnabled ?? cur.emailEnabled,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: academySettings.id,
      set: {
        academyName: input.academyName || cur.academyName,
        email: input.email ?? cur.email,
        phone: input.phone ?? cur.phone,
        defaultCurrency: input.defaultCurrency || cur.defaultCurrency,
        defaultTimezone: input.defaultTimezone || cur.defaultTimezone,
        defaultLanguage: input.defaultLanguage || cur.defaultLanguage,
        reportFooter: input.reportFooter ?? cur.reportFooter,
        whatsappEnabled: input.whatsappEnabled ?? cur.whatsappEnabled,
        emailEnabled: input.emailEnabled ?? cur.emailEnabled,
        updatedAt: new Date(),
      },
    });
  return await getPublicSettings();
}

export async function logAudit(
  user: SessionUser,
  action: string,
  entityType: string,
  entityId: string | number = '',
  details = ''
) {
  try {
    await db.insert(auditLogs).values({
      actorUid: user.uid,
      actorRole: user.role,
      actorName: user.name,
      action,
      entityType,
      entityId: String(entityId),
      details,
      createdAt: nowISO(),
    });
  } catch (error) {
    console.error('Audit log insert failed:', error);
  }
}

export async function createNotification(input: {
  targetRole: 'owner' | 'teacher' | 'parent' | 'student' | 'all';
  targetUserId?: string;
  studentId?: number | null;
  type: string;
  title: string;
  message: string;
}) {
  try {
    await db.insert(notifications).values({
      targetRole: input.targetRole,
      targetUserId: input.targetUserId || '',
      studentId: input.studentId ?? null,
      type: input.type,
      title: input.title,
      message: input.message,
      isRead: false,
      createdAt: nowISO(),
    });
  } catch (error) {
    console.error('Notification insert failed:', error);
  }
}

function parseJsonArray<T>(raw: string | null | undefined, fallback: T[] = []): T[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function parseJsonObj<T extends Record<string, any>>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function emptyReportSnapshot(): MonthlyReportSnapshot {
  return {
    attendancePct: null,
    classesScheduled: 0,
    classesAttended: 0,
    classesAbsent: 0,
    classesLate: 0,
    lessonsCompleted: 0,
    qaidaCompletedCount: 0,
    qaidaTotalCount: QAIDA_TOPICS.length,
    avgReadingAccuracy: null,
    avgTajweedScore: null,
    latestTajweedGrade: null,
    hifzEntries: 0,
    quizAttemptsCount: 0,
    avgQuizPercentage: null,
    gamesPlayedCount: 0,
    gamesCompletedCount: 0,
    gameAchievements: [],
    arabicLettersSessionsCount: 0,
    arabicLettersMasteredCount: 0,
    arabicLettersTotalCount: 28,
    avgArabicLettersScore: null,
    previousMonth: null,
  };
}

function computeSmartAlertsForScope(params: {
  role: SessionUser['role'];
  students: Array<{ id: number; name: string; fee?: number; discount?: number; scholarship?: number }>;
  attendance: Array<{ studentId: number; date: string; status: string }>;
  tajweedAssessments: Array<{ studentId: number; date: string; numericScore: number; overallGrade: string }>;
  quizAttempts: Array<{ studentId: number | null; percentage: number; status?: string }>;
  fees: Array<{ studentId: number; month: string; amount: number }>;
}): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(today.getDate() - 30);
  const cutoff = thirtyDaysAgo.toISOString().slice(0, 10);
  const currentMonth = today.toISOString().slice(0, 7);

  for (const s of params.students) {
    const recentAtt = params.attendance.filter((a) => a.studentId === s.id && a.date >= cutoff);
    const absences = recentAtt.filter((a) => a.status === 'A').length;
    if (absences >= 3) {
      alerts.push({
        id: `att-abs-${s.id}`,
        severity: 'high',
        category: 'attendance',
        studentId: s.id,
        studentName: s.name,
        title: `${s.name}: Frequent Absences`,
        reason: `${absences} absences recorded in the last 30 days.`,
      });
    } else if (recentAtt.length >= 4) {
      const present = recentAtt.filter((a) => a.status === 'P' || a.status === 'T').length;
      const pct = Math.round((present / recentAtt.length) * 100);
      if (pct < 70) {
        alerts.push({
          id: `att-low-${s.id}`,
          severity: 'medium',
          category: 'attendance',
          studentId: s.id,
          studentName: s.name,
          title: `${s.name}: Low Attendance (${pct}%)`,
          reason: `Attended ${present} of ${recentAtt.length} classes in the last 30 days.`,
        });
      }
    }

    const latestTaj = params.tajweedAssessments.find((t) => t.studentId === s.id);
    if (
      latestTaj &&
      (latestTaj.numericScore < 65 ||
        latestTaj.overallGrade === 'Needs Practice' ||
        latestTaj.overallGrade === 'Requires Revision')
    ) {
      alerts.push({
        id: `taj-${s.id}`,
        severity: 'medium',
        category: 'tajweed',
        studentId: s.id,
        studentName: s.name,
        title: `${s.name}: Tajweed Support Needed`,
        reason: `Latest Tajweed evaluation (${latestTaj.date}): ${latestTaj.overallGrade} (${latestTaj.numericScore}%).`,
      });
    }

    const stuQuizzes = params.quizAttempts
      .filter((q) => q.studentId === s.id && q.status !== 'incomplete')
      .slice(0, 5);
    if (stuQuizzes.length >= 2) {
      const avgQ = Math.round(stuQuizzes.reduce((sum, q) => sum + q.percentage, 0) / stuQuizzes.length);
      if (avgQ < 60) {
        alerts.push({
          id: `quiz-${s.id}`,
          severity: 'low',
          category: 'quiz',
          studentId: s.id,
          studentName: s.name,
          title: `${s.name}: Low Quiz Average (${avgQ}%)`,
          reason: `Average across last ${stuQuizzes.length} quiz attempts is below 60%.`,
        });
      }
    }

    if (params.role === 'owner' || params.role === 'parent') {
      const netFee = Math.max(0, (s.fee || 0) - (s.discount || 0) - (s.scholarship || 0));
      if (netFee > 0) {
        const paid = params.fees
          .filter((f) => f.studentId === s.id && f.month === currentMonth)
          .reduce((sum, f) => sum + Number(f.amount || 0), 0);
        if (paid < netFee && today.getDate() >= 10) {
          alerts.push({
            id: `fee-${s.id}`,
            severity: paid === 0 ? 'high' : 'medium',
            category: 'fee',
            studentId: s.id,
            studentName: s.name,
            title: `${s.name}: ${paid === 0 ? 'Fee Pending' : 'Partial Fee Balance'}`,
            reason: `Paid ${paid} of ${netFee} expected for ${currentMonth}.`,
          });
        }
      }
    }
  }

  return alerts;
}

export async function getBootstrapData(user: SessionUser) {
  await ensureDefaultCourses();
  const settings = await getPublicSettings();

  const courseRows = await db.select().from(courses).orderBy(asc(courses.sortOrder), asc(courses.id));
  const formattedCourses = courseRows.map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
    description: c.description || '',
    levels: parseJsonArray<string>(c.levelsJson),
    modules: parseJsonArray<string>(c.modulesJson),
    sortOrder: c.sortOrder,
  }));

  if (user.role === 'owner') {
    const [
      teacherRows,
      parentRows,
      parentLinkRows,
      credRows,
      studentRows,
      privateRows,
      timetableRows,
      attendanceRows,
      lessonRows,
      lessonLogRows,
      qaidaRows,
      readingRows,
      hifzRows,
      tajweedRows,
      quizAttemptRows,
      gameAttemptRows,
      letterMasteryRows,
      reportRows,
      notificationRows,
      messageRows,
      auditRows,
      feedbackRows,
      feeRows,
      salaryRows,
      leadRows,
    ] = await Promise.all([
      db.select().from(teachers).orderBy(asc(teachers.name)),
      db.select().from(parents).orderBy(asc(parents.name)),
      db.select().from(parentStudents),
      db.select().from(authCredentials),
      db.select().from(students).orderBy(asc(students.name)),
      db.select().from(studentPrivate),
      db.select().from(timetable).orderBy(asc(timetable.time)),
      db.select().from(attendance),
      db.select().from(lessons),
      db.select().from(lessonLogs).orderBy(desc(lessonLogs.date), desc(lessonLogs.id)),
      db.select().from(qaidaProgress),
      db.select().from(quranReadingProgress).orderBy(desc(quranReadingProgress.date), desc(quranReadingProgress.id)),
      db.select().from(hifzProgress).orderBy(desc(hifzProgress.date), desc(hifzProgress.id)),
      db.select().from(tajweedAssessments).orderBy(desc(tajweedAssessments.date), desc(tajweedAssessments.id)),
      db.select().from(quizAttempts).orderBy(desc(quizAttempts.playedAt), desc(quizAttempts.id)),
      db.select().from(gameAttempts).orderBy(desc(gameAttempts.playedAt), desc(gameAttempts.id)),
      db.select().from(arabicLetterMastery).orderBy(asc(arabicLetterMastery.id)),
      db.select().from(monthlyReports).orderBy(desc(monthlyReports.month), desc(monthlyReports.id)),
      db.select().from(notifications).orderBy(desc(notifications.id)).limit(80),
      db.select().from(messages).orderBy(desc(messages.id)).limit(150),
      db.select().from(auditLogs).orderBy(desc(auditLogs.id)).limit(120),
      db.select().from(feedback).orderBy(desc(feedback.date), desc(feedback.id)),
      db.select().from(fees).orderBy(desc(fees.date), desc(fees.id)),
      db.select().from(salaries).orderBy(desc(salaries.date), desc(salaries.id)),
      db.select().from(leads).orderBy(desc(leads.id)),
    ]);

    const teacherLoginSet = new Set(credRows.filter((c) => c.teacherId != null).map((c) => c.teacherId as number));
    const parentLoginSet = new Set(credRows.filter((c) => c.parentId != null).map((c) => c.parentId as number));
    const studentLoginSet = new Set(credRows.filter((c) => c.studentId != null).map((c) => c.studentId as number));
    const privateMap = new Map(privateRows.map((p) => [p.studentId, p]));

    const formattedStudents = studentRows.map((s) => {
      const priv = privateMap.get(s.id);
      return {
        ...s,
        hasLogin: studentLoginSet.has(s.id),
        phone: priv?.phone || '',
        fee: priv?.fee ?? 0,
        currency: (priv?.currency || settings.defaultCurrency) as CurrencyCode,
        discount: priv?.discount ?? 0,
        scholarship: priv?.scholarship ?? 0,
      };
    });

    const formattedTajweed = tajweedRows.map((t) => ({
      ...t,
      scores: parseJsonObj<Record<string, number>>(t.scoresJson, {}),
    }));

    const formattedReports = reportRows.map((r) => ({
      ...r,
      snapshot: parseJsonObj<MonthlyReportSnapshot>(r.snapshotJson, emptyReportSnapshot()),
    }));

    const alerts = computeSmartAlertsForScope({
      role: 'owner',
      students: formattedStudents,
      attendance: attendanceRows,
      tajweedAssessments: formattedTajweed,
      quizAttempts: quizAttemptRows,
      fees: feeRows,
    });

    return {
      settings,
      teachers: teacherRows.map((t) => ({ ...t, hasLogin: teacherLoginSet.has(t.id) })),
      parents: parentRows.map((p) => ({
        ...p,
        hasLogin: parentLoginSet.has(p.id),
        studentIds: parentLinkRows.filter((l) => l.parentId === p.id).map((l) => l.studentId),
      })),
      students: formattedStudents,
      courses: formattedCourses,
      timetable: timetableRows,
      attendance: attendanceRows,
      lessons: lessonRows,
      lessonLogs: lessonLogRows,
      qaidaProgress: qaidaRows,
      quranReadingProgress: readingRows,
      hifzProgress: hifzRows,
      tajweedAssessments: formattedTajweed,
      quizAttempts: quizAttemptRows,
      gameAttempts: gameAttemptRows,
      arabicLetterMastery: letterMasteryRows,
      monthlyReports: formattedReports,
      notifications: notificationRows,
      messages: messageRows,
      auditLogs: auditRows,
      feedback: feedbackRows,
      fees: feeRows,
      salaries: salaryRows,
      leads: leadRows,
      alerts,
    };
  }

  // Outside Google Members get ONLY their own game/quiz sessions and zero ERP data
  if (user.role === 'member') {
    const [memberQuizRows, memberGameRows] = await Promise.all([
      db
        .select()
        .from(quizAttempts)
        .where(and(isNull(quizAttempts.studentId), eq(quizAttempts.userUid, user.uid)))
        .orderBy(desc(quizAttempts.playedAt), desc(quizAttempts.id)),
      db
        .select()
        .from(gameAttempts)
        .where(and(isNull(gameAttempts.studentId), eq(gameAttempts.userUid, user.uid)))
        .orderBy(desc(gameAttempts.playedAt), desc(gameAttempts.id)),
    ]);

    return {
      settings,
      teachers: [],
      parents: [],
      students: [],
      courses: formattedCourses,
      timetable: [],
      attendance: [],
      lessons: [],
      lessonLogs: [],
      qaidaProgress: [],
      quranReadingProgress: [],
      hifzProgress: [],
      tajweedAssessments: [],
      quizAttempts: memberQuizRows,
      gameAttempts: memberGameRows,
      arabicLetterMastery: [],
      monthlyReports: [],
      notifications: [],
      messages: [],
      auditLogs: [],
      feedback: [],
      fees: [],
      salaries: [],
      leads: [],
      alerts: [],
    };
  }

  // Determine allowed student IDs for Teacher, Parent, or Student role
  let scopedStudents: Array<typeof students.$inferSelect> = [];
  let scopedTeachers: Array<typeof teachers.$inferSelect> = [];
  let scopedTimetable: Array<typeof timetable.$inferSelect> = [];
  let feeRows: Array<typeof fees.$inferSelect> = [];
  let privateMap = new Map<number, typeof studentPrivate.$inferSelect>();

  if (user.role === 'teacher' && user.teacherId) {
    const [tRows, sRows, ttRows] = await Promise.all([
      db.select().from(teachers).where(eq(teachers.id, user.teacherId)),
      db.select().from(students).where(eq(students.teacherId, user.teacherId)).orderBy(asc(students.name)),
      db.select().from(timetable).where(eq(timetable.teacherId, user.teacherId)).orderBy(asc(timetable.time)),
    ]);
    scopedTeachers = tRows.map((t) => ({ ...t, phone: '', salary: 0 }));
    scopedStudents = sRows;
    scopedTimetable = ttRows;
  } else if (user.role === 'parent' && user.parentId) {
    const links = await db.select().from(parentStudents).where(eq(parentStudents.parentId, user.parentId));
    const sIds = links.map((l) => l.studentId);
    if (sIds.length > 0) {
      const [sRows, pRows, fRows, ttRows, tRows] = await Promise.all([
        db.select().from(students).where(inArray(students.id, sIds)).orderBy(asc(students.name)),
        db.select().from(studentPrivate).where(inArray(studentPrivate.studentId, sIds)),
        db.select().from(fees).where(inArray(fees.studentId, sIds)).orderBy(desc(fees.date), desc(fees.id)),
        db.select().from(timetable).where(inArray(timetable.studentId, sIds)).orderBy(asc(timetable.time)),
        db.select().from(teachers),
      ]);
      scopedStudents = sRows;
      privateMap = new Map(pRows.map((p) => [p.studentId, p]));
      feeRows = fRows;
      scopedTimetable = ttRows;
      scopedTeachers = tRows.map((t) => ({ ...t, phone: '', salary: 0 }));
    }
  } else if (user.role === 'student' && user.studentId) {
    // Academy Students (passcode login) can view their own progress + search peers' non-private academic info & approved reports
    const [sRows, ttRows, tRows] = await Promise.all([
      db.select().from(students).where(eq(students.status, 'active')).orderBy(asc(students.name)),
      db.select().from(timetable).orderBy(asc(timetable.time)),
      db.select().from(teachers),
    ]);
    const ownMissing = !sRows.some((s) => s.id === user.studentId);
    if (ownMissing) {
      const ownRows = await db.select().from(students).where(eq(students.id, user.studentId));
      scopedStudents = [...ownRows, ...sRows];
    } else {
      scopedStudents = sRows;
    }
    const visibleStudentIds = new Set(scopedStudents.map((s) => s.id));
    scopedTimetable = ttRows.filter((t) => visibleStudentIds.has(t.studentId));
    scopedTeachers = tRows.map((t) => ({ ...t, phone: '', email: '', salary: 0 }));
  }

  const studentIds = scopedStudents.map((s) => s.id);
  const privateScopedIds = user.role === 'student' && user.studentId ? [user.studentId] : studentIds;
  const [
    attendanceRows,
    lessonRows,
    lessonLogRows,
    qaidaRows,
    readingRows,
    hifzRows,
    tajweedRows,
    quizAttemptRows,
    gameAttemptRows,
    letterMasteryRows,
    reportRows,
    messageRows,
    feedbackRows,
    notificationRows,
  ] = await Promise.all([
    studentIds.length ? db.select().from(attendance).where(inArray(attendance.studentId, studentIds)) : Promise.resolve([]),
    studentIds.length ? db.select().from(lessons).where(inArray(lessons.studentId, studentIds)) : Promise.resolve([]),
    studentIds.length
      ? db.select().from(lessonLogs).where(inArray(lessonLogs.studentId, studentIds)).orderBy(desc(lessonLogs.date), desc(lessonLogs.id))
      : Promise.resolve([]),
    studentIds.length ? db.select().from(qaidaProgress).where(inArray(qaidaProgress.studentId, studentIds)) : Promise.resolve([]),
    studentIds.length
      ? db.select().from(quranReadingProgress).where(inArray(quranReadingProgress.studentId, studentIds)).orderBy(desc(quranReadingProgress.date))
      : Promise.resolve([]),
    studentIds.length
      ? db.select().from(hifzProgress).where(inArray(hifzProgress.studentId, studentIds)).orderBy(desc(hifzProgress.date))
      : Promise.resolve([]),
    studentIds.length
      ? db.select().from(tajweedAssessments).where(inArray(tajweedAssessments.studentId, studentIds)).orderBy(desc(tajweedAssessments.date))
      : Promise.resolve([]),
    studentIds.length
      ? db.select().from(quizAttempts).where(inArray(quizAttempts.studentId, studentIds)).orderBy(desc(quizAttempts.playedAt), desc(quizAttempts.id))
      : Promise.resolve([]),
    studentIds.length
      ? db.select().from(gameAttempts).where(inArray(gameAttempts.studentId, studentIds)).orderBy(desc(gameAttempts.playedAt), desc(gameAttempts.id))
      : Promise.resolve([]),
    studentIds.length
      ? db.select().from(arabicLetterMastery).where(inArray(arabicLetterMastery.studentId, studentIds)).orderBy(asc(arabicLetterMastery.id))
      : Promise.resolve([]),
    studentIds.length
      ? db.select().from(monthlyReports).where(inArray(monthlyReports.studentId, studentIds)).orderBy(desc(monthlyReports.month))
      : Promise.resolve([]),
    privateScopedIds.length
      ? db.select().from(messages).where(inArray(messages.studentId, privateScopedIds)).orderBy(desc(messages.id)).limit(100)
      : Promise.resolve([]),
    privateScopedIds.length
      ? db.select().from(feedback).where(inArray(feedback.studentId, privateScopedIds)).orderBy(desc(feedback.date), desc(feedback.id))
      : Promise.resolve([]),
    db
      .select()
      .from(notifications)
      .where(or(eq(notifications.targetRole, user.role), eq(notifications.targetRole, 'all')))
      .orderBy(desc(notifications.id))
      .limit(50),
  ]);

  const formattedStudents = scopedStudents.map((s) => {
    const priv = privateMap.get(s.id);
    if (user.role === 'parent') {
      return {
        ...s,
        phone: priv?.phone || '',
        fee: priv?.fee ?? 0,
        currency: (priv?.currency || settings.defaultCurrency) as CurrencyCode,
        discount: priv?.discount ?? 0,
        scholarship: priv?.scholarship ?? 0,
      };
    }
    if (user.role === 'student') {
      return {
        ...s,
        parent: s.id === user.studentId ? s.parent : '',
        parentEmail: '',
        phone: undefined,
        fee: undefined,
        currency: undefined,
        discount: undefined,
        scholarship: undefined,
      };
    }
    return { ...s, phone: undefined, fee: undefined };
  });

  const formattedTajweed = tajweedRows.map((t) => ({
    ...t,
    scores: parseJsonObj<Record<string, number>>(t.scoresJson, {}),
  }));

  // Parents & students can ONLY view approved or sent reports (never unapproved drafts)
  const visibleReports =
    user.role === 'parent' || user.role === 'student'
      ? reportRows.filter((r) => r.status === 'approved' || r.status === 'sent')
      : reportRows;

  const formattedReports = visibleReports.map((r) => ({
    ...r,
    snapshot: parseJsonObj<MonthlyReportSnapshot>(r.snapshotJson, emptyReportSnapshot()),
  }));

  const alerts = computeSmartAlertsForScope({
    role: user.role,
    students: formattedStudents,
    attendance: attendanceRows,
    tajweedAssessments: formattedTajweed,
    quizAttempts: quizAttemptRows,
    fees: feeRows,
  });

  return {
    settings,
    teachers: scopedTeachers.map((t) => ({ ...t, hasLogin: true })),
    parents: [],
    students: formattedStudents,
    courses: formattedCourses,
    timetable: scopedTimetable,
    attendance: attendanceRows,
    lessons: lessonRows,
    lessonLogs: lessonLogRows,
    qaidaProgress: qaidaRows,
    quranReadingProgress: readingRows,
    hifzProgress: hifzRows,
    tajweedAssessments: formattedTajweed,
    quizAttempts: quizAttemptRows,
    gameAttempts: gameAttemptRows,
    arabicLetterMastery: letterMasteryRows,
    monthlyReports: formattedReports,
    notifications: notificationRows.filter(
      (n) => !n.studentId || privateScopedIds.includes(n.studentId)
    ),
    messages: messageRows,
    auditLogs: [],
    feedback: feedbackRows,
    fees: feeRows,
    salaries: [],
    leads: [],
    alerts,
  };
}

export async function canUserAccessStudent(user: SessionUser, studentId: number): Promise<boolean> {
  if (user.role === 'owner') return true;
  if (user.role === 'teacher') {
    const stu = await getStudentOwnerCheck(studentId);
    return Boolean(stu && user.teacherId && stu.teacherId === user.teacherId);
  }
  if (user.role === 'parent' && user.parentId) {
    const [link] = await db
      .select()
      .from(parentStudents)
      .where(and(eq(parentStudents.parentId, user.parentId), eq(parentStudents.studentId, studentId)))
      .limit(1);
    return Boolean(link);
  }
  if (user.role === 'student') {
    return user.studentId === studentId;
  }
  return false;
}

export async function getStudentOwnerCheck(studentId: number) {
  const [row] = await db.select().from(students).where(eq(students.id, studentId)).limit(1);
  return row || null;
}

export async function createStudentRecord(
  user: SessionUser,
  input: {
    name: string;
    age: number | null;
    dob?: string;
    parent: string;
    parentEmail?: string;
    country: string;
    timezone?: string;
    language?: string;
    course: string;
    currentLevel?: string;
    status?: string;
    days: string;
    time: string;
    photoDataUrl?: string;
    teacherId: number | null;
    joined: string;
    phone?: string;
    fee?: number;
    currency?: string;
    discount?: number;
    scholarship?: number;
  }
) {
  const effectiveTeacherId = user.role === 'teacher' ? user.teacherId : input.teacherId;
  const addedBy = user.role === 'teacher' ? 'teacher' : 'owner';

  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(students)
      .values({
        name: input.name,
        age: input.age,
        dob: input.dob || '',
        parent: input.parent,
        parentEmail: input.parentEmail || '',
        country: input.country,
        timezone: input.timezone || 'UTC',
        language: input.language || 'en',
        course: input.course,
        currentLevel: input.currentLevel || '',
        status: input.status || 'active',
        days: input.days,
        time: input.time,
        photoDataUrl: input.photoDataUrl || '',
        teacherId: effectiveTeacherId,
        joined: input.joined,
        addedBy,
      })
      .returning();

    const code = `AQA-${String(row.id).padStart(4, '0')}`;
    const [withCode] = await tx
      .update(students)
      .set({ studentCode: code })
      .where(eq(students.id, row.id))
      .returning();

    await tx.insert(studentPrivate).values({
      studentId: row.id,
      phone: user.role === 'owner' ? input.phone || '' : '',
      fee: user.role === 'owner' ? input.fee ?? 0 : 0,
      currency: input.currency || 'PKR',
      discount: user.role === 'owner' ? input.discount ?? 0 : 0,
      scholarship: user.role === 'owner' ? input.scholarship ?? 0 : 0,
    });

    // Auto-create or link Parent record if parent name provided by owner
    if (user.role === 'owner' && input.parent.trim()) {
      const existingParents = await tx.select().from(parents);
      const match = existingParents.find(
        (p) =>
          (input.parentEmail && p.email && p.email.toLowerCase() === input.parentEmail.toLowerCase()) ||
          p.name.toLowerCase() === input.parent.trim().toLowerCase()
      );
      let pid = match?.id;
      if (!pid) {
        const [newParent] = await tx
          .insert(parents)
          .values({
            name: input.parent.trim(),
            email: input.parentEmail || '',
            phone: input.phone || '',
            country: input.country,
            timezone: input.timezone || 'UTC',
            language: input.language || 'en',
          })
          .returning();
        pid = newParent.id;
      }
      await tx
        .insert(parentStudents)
        .values({ parentId: pid, studentId: row.id })
        .onConflictDoNothing();
    }

    return withCode;
  });

  await logAudit(user, 'create_student', 'student', created.id, `${created.name} (${created.course})`);
  return created;
}

export async function updateStudentRecord(
  user: SessionUser,
  studentId: number,
  input: {
    name: string;
    age: number | null;
    dob?: string;
    parent: string;
    parentEmail?: string;
    country: string;
    timezone?: string;
    language?: string;
    course: string;
    currentLevel?: string;
    status?: string;
    days: string;
    time: string;
    photoDataUrl?: string;
    teacherId: number | null;
    joined?: string;
    phone?: string;
    fee?: number;
    currency?: string;
    discount?: number;
    scholarship?: number;
  }
) {
  const updated = await db.transaction(async (tx) => {
    const updateFields: Partial<typeof students.$inferInsert> = {
      name: input.name,
      age: input.age,
      dob: input.dob ?? undefined,
      parent: input.parent,
      parentEmail: input.parentEmail ?? undefined,
      country: input.country,
      timezone: input.timezone || 'UTC',
      language: input.language || 'en',
      course: input.course,
      currentLevel: input.currentLevel ?? undefined,
      status: input.status || 'active',
      days: input.days,
      time: input.time,
    };
    if (input.photoDataUrl !== undefined) {
      updateFields.photoDataUrl = input.photoDataUrl;
    }
    if (user.role === 'owner') {
      updateFields.teacherId = input.teacherId;
      if (input.joined) updateFields.joined = input.joined;
    }

    const [row] = await tx
      .update(students)
      .set(updateFields)
      .where(eq(students.id, studentId))
      .returning();

    if (user.role === 'owner') {
      await tx
        .insert(studentPrivate)
        .values({
          studentId,
          phone: input.phone || '',
          fee: input.fee ?? 0,
          currency: input.currency || 'PKR',
          discount: input.discount ?? 0,
          scholarship: input.scholarship ?? 0,
        })
        .onConflictDoUpdate({
          target: studentPrivate.studentId,
          set: {
            phone: input.phone || '',
            fee: input.fee ?? 0,
            currency: input.currency || 'PKR',
            discount: input.discount ?? 0,
            scholarship: input.scholarship ?? 0,
          },
        });
    }

    return row;
  });

  await logAudit(user, 'update_student', 'student', studentId, `${input.name}`);
  return updated;
}

export async function upsertAttendanceStatus(
  date: string,
  studentId: number,
  status: string,
  scheduledTime = '',
  remarks = ''
) {
  const [row] = await db
    .insert(attendance)
    .values({ date, studentId, status, scheduledTime, remarks })
    .onConflictDoUpdate({
      target: [attendance.date, attendance.studentId],
      set: { status, scheduledTime, remarks },
    })
    .returning();
  return row;
}

export async function markAllPresentForDate(date: string, studentIds: number[]) {
  if (studentIds.length === 0) return;
  await db.transaction(async (tx) => {
    for (const sid of studentIds) {
      await tx
        .insert(attendance)
        .values({ date, studentId: sid, status: 'P' })
        .onConflictDoUpdate({
          target: [attendance.date, attendance.studentId],
          set: { status: 'P' },
        });
    }
  });
}

export async function upsertLessonRecord(
  studentId: number,
  lessonText: string,
  note: string,
  teacherId: number | null,
  updatedDate: string,
  options?: { status?: string; homework?: string; nextLesson?: string; course?: string }
) {
  const status = options?.status || 'taught';
  const homework = options?.homework || '';
  const nextLesson = options?.nextLesson || '';

  const [row] = await db
    .insert(lessons)
    .values({
      studentId,
      lesson: lessonText,
      note,
      status,
      homework,
      nextLesson,
      teacherId,
      updatedDate,
    })
    .onConflictDoUpdate({
      target: lessons.studentId,
      set: {
        lesson: lessonText,
        note,
        status,
        homework,
        nextLesson,
        teacherId,
        updatedDate,
      },
    })
    .returning();

  // Record in chronological lesson_logs history
  await db.insert(lessonLogs).values({
    studentId,
    teacherId,
    date: updatedDate,
    course: options?.course || '',
    lesson: lessonText,
    status,
    homework,
    nextLesson,
    remarks: note,
  });

  return row;
}

function parseMinutesFromTime(timeStr: string): number {
  const [hStr, mStr] = (timeStr || '').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
  return h * 60 + m;
}

function parseDurationMinutes(durStr: string): number {
  const match = /(\d+)/.exec(durStr || '30');
  return match ? Math.max(15, Number(match[1])) : 30;
}

export async function checkTimetableConflict(params: {
  day: string;
  time: string;
  duration: string;
  studentId: number;
  teacherId: number | null;
  excludeId?: number;
}): Promise<string | null> {
  const startA = parseMinutesFromTime(params.time);
  if (startA < 0) return null;
  const endA = startA + parseDurationMinutes(params.duration);

  const daySlots = await db.select().from(timetable).where(eq(timetable.day, params.day));
  for (const slot of daySlots) {
    if (params.excludeId && slot.id === params.excludeId) continue;
    if (slot.status === 'cancelled') continue;
    const startB = parseMinutesFromTime(slot.time);
    if (startB < 0) continue;
    const endB = startB + parseDurationMinutes(slot.duration);
    const overlaps = startA < endB && startB < endA;
    if (!overlaps) continue;

    if (slot.studentId === params.studentId) {
      return `Schedule conflict: This student already has a class on ${params.day} at ${slot.time} (${slot.duration}).`;
    }
    if (params.teacherId && slot.teacherId === params.teacherId) {
      return `Schedule conflict: Selected teacher already has a class on ${params.day} at ${slot.time} (${slot.duration}).`;
    }
  }
  return null;
}

function prevMonthISO(month: string): string {
  const [yStr, mStr] = month.split('-');
  let y = Number(yStr);
  let m = Number(mStr) - 1;
  if (m <= 0) {
    m = 12;
    y -= 1;
  }
  return `${y}-${String(m).padStart(2, '0')}`;
}

export async function computeMonthlyReportSnapshot(
  studentId: number,
  month: string
): Promise<MonthlyReportSnapshot> {
  const [attRows, logRows, lessonRow, qaidaRows, readingRows, hifzRows, tajRows, quizRows, gameRows, letterRows] =
    await Promise.all([
      db.select().from(attendance).where(eq(attendance.studentId, studentId)),
      db.select().from(lessonLogs).where(eq(lessonLogs.studentId, studentId)),
      db.select().from(lessons).where(eq(lessons.studentId, studentId)).limit(1),
      db.select().from(qaidaProgress).where(eq(qaidaProgress.studentId, studentId)),
      db.select().from(quranReadingProgress).where(eq(quranReadingProgress.studentId, studentId)),
      db.select().from(hifzProgress).where(eq(hifzProgress.studentId, studentId)),
      db
        .select()
        .from(tajweedAssessments)
        .where(eq(tajweedAssessments.studentId, studentId))
        .orderBy(desc(tajweedAssessments.date)),
      db.select().from(quizAttempts).where(eq(quizAttempts.studentId, studentId)),
      db.select().from(gameAttempts).where(eq(gameAttempts.studentId, studentId)),
      db.select().from(arabicLetterMastery).where(eq(arabicLetterMastery.studentId, studentId)),
    ]);

  const metricsForMonth = (ym: string) => {
    const mAtt = attRows.filter((a) => a.date.startsWith(ym));
    const attended = mAtt.filter((a) => a.status === 'P' || a.status === 'T').length;
    const absent = mAtt.filter((a) => a.status === 'A').length;
    const late = mAtt.filter((a) => a.status === 'T').length;
    const attPct = mAtt.length > 0 ? Math.round((attended / mAtt.length) * 100) : null;

    const mLogs = logRows.filter((l) => l.date.startsWith(ym));
    let lessonsDone = mLogs.length;
    if (lessonsDone === 0 && lessonRow[0]?.updatedDate?.startsWith(ym)) lessonsDone = 1;

    const mReading = readingRows.filter((r) => r.date.startsWith(ym));
    const avgRead =
      mReading.length > 0
        ? Math.round(mReading.reduce((s, r) => s + r.accuracy, 0) / mReading.length)
        : null;

    const mTaj = tajRows.filter((t) => t.date.startsWith(ym));
    const avgTaj =
      mTaj.length > 0
        ? Math.round(mTaj.reduce((s, t) => s + t.numericScore, 0) / mTaj.length)
        : null;

    const mHifz = hifzRows.filter((h) => h.date.startsWith(ym));
    const mQuiz = quizRows.filter(
      (q) => q.studentId === studentId && q.status === 'completed' && q.playedAt.startsWith(ym)
    );
    const avgQuiz =
      mQuiz.length > 0
        ? Math.round(mQuiz.reduce((s, q) => s + q.percentage, 0) / mQuiz.length)
        : null;

    const completedActivities = gameRows.filter(
      (g) => g.studentId === studentId && g.status === 'completed' && g.playedAt.startsWith(ym)
    );
    const mGamesOnly = completedActivities.filter((g) => g.activityType !== 'Arabic Letters');
    const mLettersOnly = completedActivities.filter((g) => g.activityType === 'Arabic Letters');

    const gameAchievements = Array.from(
      new Set(mGamesOnly.map((g) => (g.achievement || '').trim()).filter(Boolean))
    );
    const avgLettersScore =
      mLettersOnly.length > 0
        ? Math.round(mLettersOnly.reduce((s, l) => s + (l.percentage || 0), 0) / mLettersOnly.length)
        : null;

    return {
      mAtt,
      attended,
      absent,
      late,
      attPct,
      lessonsDone,
      avgRead,
      mTaj,
      avgTaj,
      mHifz,
      mQuiz,
      avgQuiz,
      mGamesOnly,
      mLettersOnly,
      gameAchievements,
      avgLettersScore,
    };
  };

  const cur = metricsForMonth(month);
  const prevYm = prevMonthISO(month);
  const prev = metricsForMonth(prevYm);
  const masteredCount = letterRows.filter((l) => l.mastered).length;
  const hasPrevData =
    prev.mAtt.length > 0 ||
    prev.lessonsDone > 0 ||
    prev.mQuiz.length > 0 ||
    prev.mTaj.length > 0 ||
    prev.mGamesOnly.length > 0 ||
    prev.mLettersOnly.length > 0;

  return {
    attendancePct: cur.attPct,
    classesScheduled: cur.mAtt.length,
    classesAttended: cur.attended,
    classesAbsent: cur.absent,
    classesLate: cur.late,
    lessonsCompleted: cur.lessonsDone,
    qaidaCompletedCount: qaidaRows.filter((q) => q.status === 'completed').length,
    qaidaTotalCount: QAIDA_TOPICS.length,
    avgReadingAccuracy: cur.avgRead,
    avgTajweedScore: cur.avgTaj,
    latestTajweedGrade: cur.mTaj[0]?.overallGrade ?? tajRows[0]?.overallGrade ?? null,
    hifzEntries: cur.mHifz.length,
    quizAttemptsCount: cur.mQuiz.length,
    avgQuizPercentage: cur.avgQuiz,
    gamesPlayedCount: cur.mGamesOnly.length,
    gamesCompletedCount: cur.mGamesOnly.length,
    gameAchievements: cur.gameAchievements,
    arabicLettersSessionsCount: cur.mLettersOnly.length,
    arabicLettersMasteredCount: masteredCount,
    arabicLettersTotalCount: 28,
    avgArabicLettersScore: cur.avgLettersScore,
    previousMonth: hasPrevData
      ? {
          month: prevYm,
          attendancePct: prev.attPct,
          avgQuizPercentage: prev.avgQuiz,
          avgTajweedScore: prev.avgTaj,
          lessonsCompleted: prev.lessonsDone,
          gamesCompletedCount: prev.mGamesOnly.length,
          arabicLettersMasteredCount: masteredCount,
        }
      : null,
  };
}

export async function getExportBackupPayload() {
  const [
    teacherRows,
    parentRows,
    parentLinkRows,
    studentRows,
    privateRows,
    timetableRows,
    attendanceRows,
    lessonRows,
    lessonLogRows,
    qaidaRows,
    readingRows,
    hifzRows,
    tajweedRows,
    reportRows,
    feedbackRows,
    feeRows,
    salaryRows,
    leadRows,
  ] = await Promise.all([
    db.select().from(teachers).orderBy(asc(teachers.id)),
    db.select().from(parents).orderBy(asc(parents.id)),
    db.select().from(parentStudents).orderBy(asc(parentStudents.id)),
    db.select().from(students).orderBy(asc(students.id)),
    db.select().from(studentPrivate),
    db.select().from(timetable).orderBy(asc(timetable.id)),
    db.select().from(attendance).orderBy(asc(attendance.id)),
    db.select().from(lessons),
    db.select().from(lessonLogs).orderBy(asc(lessonLogs.id)),
    db.select().from(qaidaProgress).orderBy(asc(qaidaProgress.id)),
    db.select().from(quranReadingProgress).orderBy(asc(quranReadingProgress.id)),
    db.select().from(hifzProgress).orderBy(asc(hifzProgress.id)),
    db.select().from(tajweedAssessments).orderBy(asc(tajweedAssessments.id)),
    db.select().from(monthlyReports).orderBy(asc(monthlyReports.id)),
    db.select().from(feedback).orderBy(asc(feedback.id)),
    db.select().from(fees).orderBy(asc(fees.id)),
    db.select().from(salaries).orderBy(asc(salaries.id)),
    db.select().from(leads).orderBy(asc(leads.id)),
  ]);

  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    teachers: teacherRows,
    parents: parentRows,
    parentStudents: parentLinkRows,
    students: studentRows,
    studentPrivate: privateRows,
    timetable: timetableRows,
    attendance: attendanceRows,
    lessons: lessonRows,
    lessonLogs: lessonLogRows,
    qaidaProgress: qaidaRows,
    quranReadingProgress: readingRows,
    hifzProgress: hifzRows,
    tajweedAssessments: tajweedRows,
    monthlyReports: reportRows,
    feedback: feedbackRows,
    fees: feeRows,
    salaries: salaryRows,
    leads: leadRows,
  };
}

export async function deleteFeedbackRow(id: number) {
  await db.delete(feedback).where(eq(feedback.id, id));
}

export async function deleteTimetableRow(id: number, user: SessionUser) {
  if (user.role === 'owner') {
    await db.delete(timetable).where(eq(timetable.id, id));
    return true;
  }
  if (!user.teacherId) return false;
  const deleted = await db
    .delete(timetable)
    .where(and(eq(timetable.id, id), eq(timetable.teacherId, user.teacherId)))
    .returning();
  return deleted.length > 0;
}

export async function getQuizProgress(userUid: string) {
  try {
    const [row] = await db
      .select()
      .from(quizProgress)
      .where(eq(quizProgress.userUid, userUid))
      .limit(1);

    if (!row) {
      return {
        studentName: '',
        levelScores: {} as Record<string, number>,
        earnedCertificates: [] as number[],
        safariStars: 0,
        safariMastered: [] as string[],
      };
    }

    let levelScores: Record<string, number> = {};
    let earnedCertificates: number[] = [];
    let safariMastered: string[] = [];

    try {
      const parsed = JSON.parse(row.levelScoresJson);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        levelScores = Object.fromEntries(
          Object.entries(parsed).filter(
            (entry): entry is [string, number] =>
              typeof entry[1] === 'number' && entry[1] >= 0 && entry[1] <= 10
          )
        );
      }
    } catch {
      levelScores = {};
    }

    try {
      const parsed = JSON.parse(row.earnedCertificatesJson);
      if (Array.isArray(parsed)) {
        earnedCertificates = parsed.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 6);
      }
    } catch {
      earnedCertificates = [];
    }

    try {
      const parsed = JSON.parse(row.safariMasteredJson);
      if (Array.isArray(parsed)) {
        safariMastered = parsed.filter((s): s is string => typeof s === 'string').slice(0, 40);
      }
    } catch {
      safariMastered = [];
    }

    return {
      studentName: row.studentName || '',
      levelScores,
      earnedCertificates,
      safariStars: Math.max(0, row.safariStars || 0),
      safariMastered,
    };
  } catch (error) {
    console.error('Database query failed (getQuizProgress):', error);
    return {
      studentName: '',
      levelScores: {} as Record<string, number>,
      earnedCertificates: [] as number[],
      safariStars: 0,
      safariMastered: [] as string[],
    };
  }
}

export async function saveQuizProgress(
  userUid: string,
  input: {
    studentName: string;
    levelScores: Record<string, number>;
    earnedCertificates: number[];
    safariStars: number;
    safariMastered: string[];
  }
) {
  const levelScoresJson = JSON.stringify(input.levelScores);
  const earnedCertificatesJson = JSON.stringify(input.earnedCertificates);
  const safariMasteredJson = JSON.stringify(input.safariMastered);

  await db
    .insert(quizProgress)
    .values({
      userUid,
      studentName: input.studentName,
      levelScoresJson,
      earnedCertificatesJson,
      safariStars: input.safariStars,
      safariMasteredJson,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: quizProgress.userUid,
      set: {
        studentName: input.studentName,
        levelScoresJson,
        earnedCertificatesJson,
        safariStars: input.safariStars,
        safariMasteredJson,
        updatedAt: new Date(),
      },
    });

  return input;
}
