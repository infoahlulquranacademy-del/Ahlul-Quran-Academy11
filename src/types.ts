export const COURSES = [
  'Noorani Qaida',
  'Iqra Book',
  'Quran Reading',
  'Nazra & Tajweed',
  'Hifz Program',
  'Quran Revision',
  'Tafseer & Duas',
] as const;

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const CURRENCIES = ['PKR', 'USD', 'GBP', 'EUR', 'SAR', 'AED'] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export const TIMEZONES = [
  'UTC',
  'Asia/Karachi',
  'Asia/Riyadh',
  'Asia/Dubai',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'America/Toronto',
  'Australia/Sydney',
] as const;

export const QAIDA_TOPICS = [
  { key: 'arabic_letters', label: 'Arabic Letters (Alif – Yaa)' },
  { key: 'letter_recognition', label: 'Letter Recognition & Shapes' },
  { key: 'letter_pronunciation', label: 'Makharij & Letter Pronunciation' },
  { key: 'harakat', label: 'Harakat (Fatha, Kasra, Damma)' },
  { key: 'tanween', label: 'Tanween (Double Vowels)' },
  { key: 'sukoon', label: 'Sukoon (Jazm)' },
  { key: 'madd_letters', label: 'Madd Letters & Extensions' },
  { key: 'shaddah', label: 'Shaddah (Tashdeed)' },
  { key: 'basic_tajweed', label: 'Basic Tajweed Rules' },
  { key: 'reading_practice', label: 'Joined Reading Practice' },
] as const;

export const TAJWEED_CRITERIA = [
  { key: 'makharij', label: 'Makharij (Articulation Points)' },
  { key: 'sifaat', label: 'Sifaat (Characteristics of Letters)' },
  { key: 'letterPronunciation', label: 'Letter Pronunciation Accuracy' },
  { key: 'madd', label: 'Madd (Elongation)' },
  { key: 'ghunnah', label: 'Ghunnah (Nasalization)' },
  { key: 'qalqalah', label: 'Qalqalah (Echoing)' },
  { key: 'ikhfa', label: 'Ikhfa' },
  { key: 'idgham', label: 'Idgham' },
  { key: 'iqlab', label: 'Iqlab' },
  { key: 'izhar', label: 'Izhar' },
  { key: 'fluency', label: 'Reading Fluency' },
  { key: 'overallAccuracy', label: 'Overall Recitation Accuracy' },
] as const;

export type TajweedGrade =
  | 'Excellent'
  | 'Very Good'
  | 'Good'
  | 'Needs Practice'
  | 'Requires Revision';

export type CourseName = (typeof COURSES)[number];
export type DayName = (typeof DAYS)[number];
export type AttendanceCode = 'P' | 'A' | 'T' | 'L';
export type LeadStatus = 'new' | 'under_review' | 'trial' | 'approved' | 'rejected' | 'enrolled';
export type UserRole = 'owner' | 'teacher' | 'parent' | 'student' | 'member';
export type LanguageCode = 'en' | 'ur';
export type StudentStatus = 'active' | 'paused' | 'graduated';
export type TimetableStatus = 'scheduled' | 'completed' | 'rescheduled' | 'cancelled' | 'makeup';
export type LessonStatus = 'taught' | 'completed' | 'partial' | 'needs_revision';
export type MonthlyReportStatus = 'draft' | 'reviewed' | 'approved' | 'sent';

export interface SessionUser {
  uid?: string;
  role: UserRole;
  teacherId: number | null;
  parentId?: number | null;
  studentId?: number | null;
  name: string;
  email: string;
  authSource: 'password' | 'firebase';
}

export interface AcademySettings {
  academyName: string;
  logoUrl: string;
  hasCustomLogo: boolean;
  email: string;
  phone: string;
  defaultCurrency: CurrencyCode;
  defaultTimezone: string;
  defaultLanguage: LanguageCode;
  reportFooter: string;
  whatsappEnabled: boolean;
  emailEnabled: boolean;
  stripeConfigured?: boolean;
}

export interface TeacherRecord {
  id: number;
  name: string;
  phone: string;
  email?: string;
  timezone?: string;
  status?: string;
  salary: number;
  hasLogin: boolean;
}

export interface ParentRecord {
  id: number;
  name: string;
  email: string;
  phone: string;
  country: string;
  timezone: string;
  language: string;
  hasLogin: boolean;
  studentIds: number[];
}

export interface StudentRecord {
  id: number;
  studentCode?: string;
  name: string;
  age: number | null;
  dob?: string;
  parent: string;
  parentEmail?: string;
  country: string;
  timezone?: string;
  language?: string;
  course: CourseName;
  currentLevel?: string;
  status?: StudentStatus;
  days: string;
  time: string;
  photoDataUrl?: string;
  teacherId: number | null;
  joined: string;
  addedBy: 'owner' | 'teacher';
  hasLogin?: boolean;
  phone?: string;
  fee?: number;
  currency?: CurrencyCode;
  discount?: number;
  scholarship?: number;
}

export interface TimetableRecord {
  id: number;
  day: DayName;
  time: string;
  duration: string;
  timezone?: string;
  status?: TimetableStatus;
  notes?: string;
  studentId: number;
  teacherId: number | null;
}

export interface AttendanceRecord {
  id: number;
  date: string;
  studentId: number;
  status: AttendanceCode;
  scheduledTime?: string;
  remarks?: string;
}

export interface LessonRecord {
  studentId: number;
  lesson: string;
  note: string;
  status?: LessonStatus;
  homework?: string;
  nextLesson?: string;
  teacherId: number | null;
  updatedDate: string;
}

export interface LessonLogRecord {
  id: number;
  studentId: number;
  teacherId: number | null;
  date: string;
  course: string;
  lesson: string;
  status: LessonStatus;
  homework: string;
  nextLesson: string;
  remarks: string;
}

export interface CourseRecord {
  id: number;
  slug: string;
  title: string;
  description: string;
  levels: string[];
  modules: string[];
  sortOrder: number;
}

export interface QaidaProgressRecord {
  id: number;
  studentId: number;
  topicKey: string;
  topicLabel: string;
  status: 'pending' | 'in_progress' | 'completed';
  notes: string;
  updatedBy: string;
  updatedAt: string;
}

export interface QuranReadingRecord {
  id: number;
  studentId: number;
  teacherId: number | null;
  date: string;
  surah: string;
  ayahFrom: number;
  ayahTo: number;
  accuracy: number;
  fluency: number;
  pronunciation: number;
  tajweedScore: number;
  needsRevision: boolean;
  notes: string;
}

export interface HifzProgressRecord {
  id: number;
  studentId: number;
  teacherId: number | null;
  date: string;
  surah: string;
  ayahsMemorized: string;
  sabaq: string;
  sabqi: string;
  manzil: string;
  accuracy: number;
  consistency: number;
  notes: string;
}

export interface TajweedAssessmentRecord {
  id: number;
  studentId: number;
  teacherId: number | null;
  date: string;
  scores: Record<string, number>;
  overallGrade: TajweedGrade;
  numericScore: number;
  strengths: string;
  improvements: string;
  comments: string;
}

export type ActivityType = 'Quiz' | 'Game' | 'Arabic Letters';

export interface QuizAttemptRecord {
  id: number;
  studentId: number | null;
  userUid: string;
  studentName: string;
  activityType?: ActivityType;
  quizTitle: string;
  category: string;
  level: number;
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  percentage: number;
  durationSec: number;
  attemptNumber?: number;
  status?: 'completed' | 'incomplete';
  startedAt?: string;
  completedAt?: string;
  playedAt: string;
  reassignedFromStudentId?: number | null;
}

export interface GameAttemptRecord {
  id: number;
  studentId: number | null;
  userUid: string;
  studentName: string;
  activityType?: ActivityType;
  gameName: string;
  category: string;
  levelLabel: string;
  score: number;
  totalItems?: number;
  correctItems?: number;
  percentage?: number;
  status: string;
  durationSec: number;
  achievement: string;
  attemptNumber?: number;
  startedAt?: string;
  completedAt?: string;
  playedAt: string;
  reassignedFromStudentId?: number | null;
}

export interface ArabicLetterMasteryRecord {
  id: number;
  studentId: number;
  letterChar: string;
  letterName: string;
  mastered: boolean;
  starsEarned: number;
  practiceCount: number;
  lastPracticedAt: string;
}

export interface MonthlyReportSnapshot {
  attendancePct: number | null;
  classesScheduled: number;
  classesAttended: number;
  classesAbsent: number;
  classesLate: number;
  lessonsCompleted: number;
  qaidaCompletedCount: number;
  qaidaTotalCount: number;
  avgReadingAccuracy: number | null;
  avgTajweedScore: number | null;
  latestTajweedGrade: string | null;
  hifzEntries: number;
  quizAttemptsCount: number;
  avgQuizPercentage: number | null;
  gamesPlayedCount: number;
  gamesCompletedCount?: number;
  gameAchievements?: string[];
  arabicLettersSessionsCount?: number;
  arabicLettersMasteredCount?: number;
  arabicLettersTotalCount?: number;
  avgArabicLettersScore?: number | null;
  previousMonth: {
    month: string;
    attendancePct: number | null;
    avgQuizPercentage: number | null;
    avgTajweedScore: number | null;
    lessonsCompleted: number;
    gamesCompletedCount?: number;
    arabicLettersMasteredCount?: number;
  } | null;
}

export interface MonthlyReportRecord {
  id: number;
  studentId: number;
  month: string;
  status: MonthlyReportStatus;
  snapshot: MonthlyReportSnapshot;
  teacherStrengths: string;
  teacherImprovements: string;
  teacherComments: string;
  nextMonthGoals: string;
  approvedBy: string;
  approvedAt: string;
  sentAt: string;
  parentViewedAt: string;
}

export interface NotificationRecord {
  id: number;
  targetRole: string;
  targetUserId: string;
  studentId: number | null;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface MessageRecord {
  id: number;
  studentId: number;
  senderUid: string;
  senderRole: string;
  senderName: string;
  channel: 'in_app' | 'whatsapp' | 'email';
  body: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: number;
  actorUid: string;
  actorRole: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface FeedbackRecord {
  id: number;
  studentId: number;
  parent: string;
  date: string;
  rating: number;
  comments: string;
}

export interface FeeRecord {
  id: number;
  studentId: number;
  month: string;
  amount: number;
  currency?: CurrencyCode;
  exchangeRate?: string;
  discount?: number;
  method: string;
  notes?: string;
  date: string;
}

export interface SalaryRecord {
  id: number;
  teacherId: number;
  month: string;
  amount: number;
  method: string;
  date: string;
}

export interface LeadRecord {
  id: number;
  name: string;
  phone: string;
  email?: string;
  country?: string;
  preferredLanguage?: string;
  course: CourseName;
  status: LeadStatus;
  notes?: string;
  date: string;
}

export interface SmartAlert {
  id: string;
  severity: 'high' | 'medium' | 'low';
  category: 'attendance' | 'academic' | 'tajweed' | 'quiz' | 'fee';
  studentId: number | null;
  studentName: string;
  title: string;
  reason: string;
}

export interface ErpBootstrapData {
  settings: AcademySettings;
  teachers: TeacherRecord[];
  parents: ParentRecord[];
  students: StudentRecord[];
  courses: CourseRecord[];
  timetable: TimetableRecord[];
  attendance: AttendanceRecord[];
  lessons: LessonRecord[];
  lessonLogs: LessonLogRecord[];
  qaidaProgress: QaidaProgressRecord[];
  quranReadingProgress: QuranReadingRecord[];
  hifzProgress: HifzProgressRecord[];
  tajweedAssessments: TajweedAssessmentRecord[];
  quizAttempts: QuizAttemptRecord[];
  gameAttempts: GameAttemptRecord[];
  arabicLetterMastery: ArabicLetterMasteryRecord[];
  monthlyReports: MonthlyReportRecord[];
  notifications: NotificationRecord[];
  messages: MessageRecord[];
  auditLogs: AuditLogRecord[];
  feedback: FeedbackRecord[];
  fees: FeeRecord[];
  salaries: SalaryRecord[];
  leads: LeadRecord[];
  alerts: SmartAlert[];
}

export type AppScreen = 'choose' | 'erp' | 'games' | 'quiz' | 'letters' | 'student-dashboard';

export interface QuizProgressData {
  studentName: string;
  levelScores: Record<string, number>;
  earnedCertificates: number[];
  safariStars: number;
  safariMastered: string[];
}

export type ErpPage =
  | 'dash'
  | 'stu'
  | 'tch'
  | 'lead'
  | 'tt'
  | 'crs'
  | 'qprog'
  | 'taj'
  | 'hifz'
  | 'quizhub'
  | 'att'
  | 'lsn'
  | 'fb'
  | 'comm'
  | 'rep'
  | 'attrep'
  | 'alerts'
  | 'finrep'
  | 'fee'
  | 'pay'
  | 'portals'
  | 'acc'
  | 'set'
  | 'cmsg'
  | 'regusers'
  | 'cms';

export const COURSE_OUTLINES: ReadonlyArray<{ title: CourseName; items: string[] }> = [
  {
    title: 'Noorani Qaida',
    items: [
      'Arabic letters and recognition',
      'Joining letters and word shapes',
      'Harakat and tanween',
      'Sukoon, shaddah and madd',
      'Reading practice and revision',
    ],
  },
  {
    title: 'Iqra Book',
    items: [
      'Step-by-step progress through the Iqra levels',
      'Letters with short vowels',
      'Longer vowels and joining',
      'Reading drills and revision',
      'Moving on to Quran reading',
    ],
  },
  {
    title: 'Quran Reading',
    items: [
      'Surah-by-surah fluent recitation',
      'Ayah pause (Waqf) awareness',
      'Pronunciation & rhythm refinement',
      'Daily revision routines',
    ],
  },
  {
    title: 'Nazra & Tajweed',
    items: [
      'Makharij and Sifaat',
      'Noon Sakinah and Tanween',
      'Meem Sakinah rules',
      'Madd categories',
      'Waqf and applied recitation',
    ],
  },
  {
    title: 'Hifz Program',
    items: [
      'New lesson (Sabaq)',
      'Recent revision (Sabqi)',
      'Previous revision (Manzil)',
      'Accuracy and fluency checks',
      'Periodic progress reviews',
    ],
  },
  {
    title: 'Quran Revision',
    items: [
      'Targeted Surah & Juz consolidation',
      'Weak verse reinforcement',
      'Timed recitation checks',
    ],
  },
  {
    title: 'Tafseer & Duas',
    items: [
      'Daily duas and etiquettes',
      'Stories from the Seerah',
      'Basic beliefs and worship',
      'Good manners and character',
      'Review and simple activities',
    ],
  },
];
