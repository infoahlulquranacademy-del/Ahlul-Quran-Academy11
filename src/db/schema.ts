import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const teachers = pgTable('teachers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').default(''),
  email: text('email').default(''),
  timezone: text('timezone').default('UTC'),
  status: text('status').notNull().default('active'), // 'active' | 'inactive'
  salary: integer('salary').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const parents = pgTable('parents', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').default(''),
  phone: text('phone').default(''),
  country: text('country').default(''),
  timezone: text('timezone').default('UTC'),
  language: text('language').default('en'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const students = pgTable('students', {
  id: serial('id').primaryKey(),
  studentCode: text('student_code').default(''),
  name: text('name').notNull(),
  age: integer('age'),
  dob: text('dob').default(''),
  parent: text('parent').default(''),
  parentEmail: text('parent_email').default(''),
  country: text('country').default(''),
  timezone: text('timezone').default('UTC'),
  language: text('language').default('en'),
  course: text('course').notNull(),
  currentLevel: text('current_level').default(''),
  status: text('status').notNull().default('active'), // 'active' | 'paused' | 'graduated'
  days: text('days').default(''),
  time: text('time').default(''),
  photoDataUrl: text('photo_data_url').default(''),
  teacherId: integer('teacher_id').references(() => teachers.id, {
    onDelete: 'set null',
  }),
  joined: text('joined').notNull(),
  addedBy: text('added_by').notNull().default('owner'), // 'owner' | 'teacher'
  createdAt: timestamp('created_at').defaultNow(),
});

export const parentStudents = pgTable(
  'parent_students',
  {
    id: serial('id').primaryKey(),
    parentId: integer('parent_id')
      .notNull()
      .references(() => parents.id, { onDelete: 'cascade' }),
    studentId: integer('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [uniqueIndex('parent_student_unique_idx').on(table.parentId, table.studentId)]
);

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().default(''),
  role: text('role').notNull(), // 'owner' | 'teacher' | 'parent' | 'student'
  teacherId: integer('teacher_id').references(() => teachers.id, {
    onDelete: 'set null',
  }),
  parentId: integer('parent_id').references(() => parents.id, {
    onDelete: 'set null',
  }),
  studentId: integer('student_id').references(() => students.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const authCredentials = pgTable('auth_credentials', {
  id: text('id').primaryKey(), // 'owner' | 'teacher:<id>' | 'parent:<id>' | 'student:<id>'
  role: text('role').notNull(), // 'owner' | 'teacher' | 'parent' | 'student'
  teacherId: integer('teacher_id').references(() => teachers.id, {
    onDelete: 'cascade',
  }),
  parentId: integer('parent_id').references(() => parents.id, {
    onDelete: 'cascade',
  }),
  studentId: integer('student_id').references(() => students.id, {
    onDelete: 'cascade',
  }),
  salt: text('salt').notNull(),
  passwordHash: text('password_hash').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const academySettings = pgTable('academy_settings', {
  id: text('id').primaryKey(), // 'default'
  academyName: text('academy_name').notNull().default('Ahlul Quran Academy'),
  logoDataUrl: text('logo_data_url').default(''),
  email: text('email').default('info.ahlulquranacademy@gmail.com'),
  phone: text('phone').default('+92 311 1137113'),
  defaultCurrency: text('default_currency').notNull().default('PKR'),
  defaultTimezone: text('default_timezone').notNull().default('UTC'),
  defaultLanguage: text('default_language').notNull().default('en'),
  reportFooter: text('report_footer').default('Empowering hearts with the light of the Noble Quran.'),
  whatsappEnabled: boolean('whatsapp_enabled').notNull().default(true),
  emailEnabled: boolean('email_enabled').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Owner-only PII & fee records
export const studentPrivate = pgTable('student_private', {
  studentId: integer('student_id')
    .primaryKey()
    .references(() => students.id, { onDelete: 'cascade' }),
  phone: text('phone').default(''),
  fee: integer('fee').notNull().default(0),
  currency: text('currency').notNull().default('PKR'),
  discount: integer('discount').notNull().default(0),
  scholarship: integer('scholarship').notNull().default(0),
});

export const timetable = pgTable('timetable', {
  id: serial('id').primaryKey(),
  day: text('day').notNull(),
  time: text('time').notNull(),
  duration: text('duration').notNull().default('30 min'),
  timezone: text('timezone').notNull().default('UTC'),
  status: text('status').notNull().default('scheduled'), // 'scheduled' | 'completed' | 'rescheduled' | 'cancelled' | 'makeup'
  notes: text('notes').default(''),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  teacherId: integer('teacher_id').references(() => teachers.id, {
    onDelete: 'set null',
  }),
});

export const attendance = pgTable(
  'attendance',
  {
    id: serial('id').primaryKey(),
    date: text('date').notNull(), // YYYY-MM-DD
    studentId: integer('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    status: text('status').notNull(), // 'P' | 'A' | 'T' | 'L'
    scheduledTime: text('scheduled_time').default(''),
    remarks: text('remarks').default(''),
  },
  (table) => [uniqueIndex('attendance_date_student_idx').on(table.date, table.studentId)]
);

export const lessons = pgTable('lessons', {
  studentId: integer('student_id')
    .primaryKey()
    .references(() => students.id, { onDelete: 'cascade' }),
  lesson: text('lesson').notNull(),
  note: text('note').default(''),
  status: text('status').notNull().default('taught'), // 'taught' | 'completed' | 'partial' | 'needs_revision'
  homework: text('homework').default(''),
  nextLesson: text('next_lesson').default(''),
  teacherId: integer('teacher_id').references(() => teachers.id, {
    onDelete: 'set null',
  }),
  updatedDate: text('updated_date').default(''),
});

export const lessonLogs = pgTable('lesson_logs', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  teacherId: integer('teacher_id').references(() => teachers.id, {
    onDelete: 'set null',
  }),
  date: text('date').notNull(),
  course: text('course').default(''),
  lesson: text('lesson').notNull(),
  status: text('status').notNull().default('taught'),
  homework: text('homework').default(''),
  nextLesson: text('next_lesson').default(''),
  remarks: text('remarks').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').default(''),
  levelsJson: text('levels_json').notNull().default('[]'),
  modulesJson: text('modules_json').notNull().default('[]'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const qaidaProgress = pgTable(
  'qaida_progress',
  {
    id: serial('id').primaryKey(),
    studentId: integer('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    topicKey: text('topic_key').notNull(),
    topicLabel: text('topic_label').notNull(),
    status: text('status').notNull().default('pending'), // 'pending' | 'in_progress' | 'completed'
    notes: text('notes').default(''),
    updatedBy: text('updated_by').default(''),
    updatedAt: text('updated_at').default(''),
  },
  (table) => [uniqueIndex('qaida_student_topic_idx').on(table.studentId, table.topicKey)]
);

export const quranReadingProgress = pgTable('quran_reading_progress', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  teacherId: integer('teacher_id').references(() => teachers.id, {
    onDelete: 'set null',
  }),
  date: text('date').notNull(),
  surah: text('surah').notNull(),
  ayahFrom: integer('ayah_from').notNull().default(1),
  ayahTo: integer('ayah_to').notNull().default(1),
  accuracy: integer('accuracy').notNull().default(85),
  fluency: integer('fluency').notNull().default(85),
  pronunciation: integer('pronunciation').notNull().default(85),
  tajweedScore: integer('tajweed_score').notNull().default(85),
  needsRevision: boolean('needs_revision').notNull().default(false),
  notes: text('notes').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const hifzProgress = pgTable('hifz_progress', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  teacherId: integer('teacher_id').references(() => teachers.id, {
    onDelete: 'set null',
  }),
  date: text('date').notNull(),
  surah: text('surah').notNull(),
  ayahsMemorized: text('ayahs_memorized').default(''),
  sabaq: text('sabaq').default(''),
  sabqi: text('sabqi').default(''),
  manzil: text('manzil').default(''),
  accuracy: integer('accuracy').notNull().default(90),
  consistency: integer('consistency').notNull().default(90),
  notes: text('notes').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const tajweedAssessments = pgTable('tajweed_assessments', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  teacherId: integer('teacher_id').references(() => teachers.id, {
    onDelete: 'set null',
  }),
  date: text('date').notNull(),
  scoresJson: text('scores_json').notNull().default('{}'),
  overallGrade: text('overall_grade').notNull().default('Good'), // 'Excellent' | 'Very Good' | 'Good' | 'Needs Practice' | 'Requires Revision'
  numericScore: integer('numeric_score').notNull().default(80),
  strengths: text('strengths').default(''),
  improvements: text('improvements').default(''),
  comments: text('comments').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const feedback = pgTable('feedback', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  parent: text('parent').default(''),
  date: text('date').notNull(),
  rating: integer('rating').notNull(),
  comments: text('comments').default(''),
});

// Owner-only fee payments
export const fees = pgTable('fees', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  month: text('month').notNull(), // YYYY-MM
  amount: integer('amount').notNull(),
  currency: text('currency').notNull().default('PKR'),
  exchangeRate: text('exchange_rate').default('1'),
  discount: integer('discount').notNull().default(0),
  method: text('method').notNull(),
  notes: text('notes').default(''),
  date: text('date').notNull(),
});

// Owner-only salary payments
export const salaries = pgTable('salaries', {
  id: serial('id').primaryKey(),
  teacherId: integer('teacher_id')
    .notNull()
    .references(() => teachers.id, { onDelete: 'cascade' }),
  month: text('month').notNull(), // YYYY-MM
  amount: integer('amount').notNull(),
  method: text('method').notNull(),
  date: text('date').notNull(),
});

// Owner-only admission inquiries
export const leads = pgTable('leads', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').default(''),
  email: text('email').default(''),
  country: text('country').default(''),
  preferredLanguage: text('preferred_language').default('en'),
  course: text('course').notNull(),
  status: text('status').notNull().default('new'), // 'new' | 'under_review' | 'trial' | 'approved' | 'rejected' | 'enrolled'
  notes: text('notes').default(''),
  date: text('date').notNull(),
});

// Per-user Quran Quiz & Safari game progress
export const quizProgress = pgTable('quiz_progress', {
  userUid: text('user_uid').primaryKey(),
  studentName: text('student_name').notNull().default(''),
  levelScoresJson: text('level_scores_json').notNull().default('{}'),
  earnedCertificatesJson: text('earned_certificates_json').notNull().default('[]'),
  safariStars: integer('safari_stars').notNull().default(0),
  safariMasteredJson: text('safari_mastered_json').notNull().default('[]'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const quizAttempts = pgTable('quiz_attempts', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id').references(() => students.id, {
    onDelete: 'set null',
  }),
  userUid: text('user_uid').notNull().default(''),
  studentName: text('student_name').notNull().default(''),
  activityType: text('activity_type').notNull().default('Quiz'),
  quizTitle: text('quiz_title').notNull(),
  category: text('category').notNull().default('Quran Quiz'),
  level: integer('level').notNull().default(1),
  totalQuestions: integer('total_questions').notNull().default(10),
  correctAnswers: integer('correct_answers').notNull().default(0),
  incorrectAnswers: integer('incorrect_answers').notNull().default(0),
  percentage: integer('percentage').notNull().default(0),
  durationSec: integer('duration_sec').notNull().default(0),
  attemptNumber: integer('attempt_number').notNull().default(1),
  status: text('status').notNull().default('completed'),
  startedAt: text('started_at').default(''),
  completedAt: text('completed_at').default(''),
  playedAt: text('played_at').notNull(),
  reassignedFromStudentId: integer('reassigned_from_student_id'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const gameAttempts = pgTable('game_attempts', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id').references(() => students.id, {
    onDelete: 'set null',
  }),
  userUid: text('user_uid').notNull().default(''),
  studentName: text('student_name').notNull().default(''),
  activityType: text('activity_type').notNull().default('Game'), // 'Game' | 'Arabic Letters'
  gameName: text('game_name').notNull(),
  category: text('category').notNull().default('Noorani Qaida'),
  levelLabel: text('level_label').default(''),
  score: integer('score').notNull().default(0),
  totalItems: integer('total_items').notNull().default(0),
  correctItems: integer('correct_items').notNull().default(0),
  percentage: integer('percentage').notNull().default(0),
  status: text('status').notNull().default('completed'),
  durationSec: integer('duration_sec').notNull().default(0),
  achievement: text('achievement').default(''),
  attemptNumber: integer('attempt_number').notNull().default(1),
  startedAt: text('started_at').default(''),
  completedAt: text('completed_at').default(''),
  playedAt: text('played_at').notNull(),
  reassignedFromStudentId: integer('reassigned_from_student_id'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const arabicLetterMastery = pgTable(
  'arabic_letter_mastery',
  {
    id: serial('id').primaryKey(),
    studentId: integer('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    letterChar: text('letter_char').notNull(),
    letterName: text('letter_name').notNull(),
    mastered: boolean('mastered').notNull().default(false),
    starsEarned: integer('stars_earned').notNull().default(0),
    practiceCount: integer('practice_count').notNull().default(0),
    lastPracticedAt: text('last_practiced_at').default(''),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [uniqueIndex('arabic_letter_student_char_idx').on(table.studentId, table.letterChar)]
);

export const monthlyReports = pgTable(
  'monthly_reports',
  {
    id: serial('id').primaryKey(),
    studentId: integer('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    month: text('month').notNull(), // YYYY-MM
    status: text('status').notNull().default('draft'), // 'draft' | 'reviewed' | 'approved' | 'sent'
    snapshotJson: text('snapshot_json').notNull().default('{}'),
    teacherStrengths: text('teacher_strengths').default(''),
    teacherImprovements: text('teacher_improvements').default(''),
    teacherComments: text('teacher_comments').default(''),
    nextMonthGoals: text('next_month_goals').default(''),
    approvedBy: text('approved_by').default(''),
    approvedAt: text('approved_at').default(''),
    sentAt: text('sent_at').default(''),
    parentViewedAt: text('parent_viewed_at').default(''),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [uniqueIndex('monthly_report_student_month_idx').on(table.studentId, table.month)]
);

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  targetRole: text('target_role').notNull().default('owner'), // 'owner' | 'teacher' | 'parent' | 'student' | 'all'
  targetUserId: text('target_user_id').default(''),
  studentId: integer('student_id').references(() => students.id, {
    onDelete: 'cascade',
  }),
  type: text('type').notNull().default('info'), // 'info' | 'alert' | 'report' | 'fee' | 'attendance' | 'message'
  title: text('title').notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: text('created_at').notNull(),
});

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  senderUid: text('sender_uid').notNull(),
  senderRole: text('sender_role').notNull(),
  senderName: text('sender_name').notNull(),
  channel: text('channel').notNull().default('in_app'), // 'in_app' | 'whatsapp' | 'email'
  body: text('body').notNull(),
  createdAt: text('created_at').notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorRole: text('actor_role').notNull(),
  actorName: text('actor_name').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').default(''),
  details: text('details').default(''),
  createdAt: text('created_at').notNull(),
});

export const contactMessagesLog = pgTable('contact_messages_log', {
  id: serial('id').primaryKey(),
  firestoreId: text('firestore_id').default(''),
  name: text('name').notNull(),
  email: text('email').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('unread'),
  source: text('source').notNull().default('public_home'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const firebaseUsersDirectory = pgTable('firebase_users_directory', {
  uid: text('uid').primaryKey(),
  name: text('name').notNull().default(''),
  email: text('email').notNull().default(''),
  photoUrl: text('photo_url').notNull().default(''),
  providerId: text('provider_id').notNull().default('google.com'),
  role: text('role').notNull().default('member'),
  emailVerified: boolean('email_verified').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
  lastSignInAt: timestamp('last_sign_in_at').defaultNow(),
});

export const cmsBlocks = pgTable('cms_blocks', {
  blockId: text('block_id').primaryKey(),
  kind: text('kind').notNull().default('text'),
  value: text('value').notNull().default(''),
  linkUrl: text('link_url').notNull().default(''),
  color: text('color').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''),
  updatedBy: text('updated_by').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const cmsCoursesCfg = pgTable('cms_courses_cfg', {
  courseId: text('course_id').primaryKey(),
  title: text('title').notNull(),
  badge: text('badge').notNull().default(''),
  duration: text('duration').notNull().default(''),
  description: text('description').notNull().default(''),
  featuresJson: text('features_json').notNull().default('[]'),
  imageUrl: text('image_url').notNull().default(''),
  ctaLabel: text('cta_label').notNull().default('Enroll Now'),
  ctaUrl: text('cta_url').notNull().default('#registration'),
  accentColor: text('accent_color').notNull().default('#0b1b3d'),
  sortOrder: integer('sort_order').notNull().default(0),
  visible: boolean('visible').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const cmsMediaAssets = pgTable('cms_media_assets', {
  id: text('id').primaryKey(),
  mimeType: text('mime_type').notNull(),
  dataBase64: text('data_base64').notNull(),
  uploadedBy: text('uploaded_by').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const teachersRelations = relations(teachers, ({ many }) => ({
  students: many(students),
  timetableSlots: many(timetable),
  salaries: many(salaries),
}));

export const parentsRelations = relations(parents, ({ many }) => ({
  studentLinks: many(parentStudents),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  teacher: one(teachers, {
    fields: [students.teacherId],
    references: [teachers.id],
  }),
  privateInfo: one(studentPrivate, {
    fields: [students.id],
    references: [studentPrivate.studentId],
  }),
  lessonInfo: one(lessons, {
    fields: [students.id],
    references: [lessons.studentId],
  }),
  attendanceRecords: many(attendance),
  feedbackEntries: many(feedback),
  feePayments: many(fees),
  parentLinks: many(parentStudents),
  lessonLogs: many(lessonLogs),
  qaidaProgress: many(qaidaProgress),
  quranReadingProgress: many(quranReadingProgress),
  hifzProgress: many(hifzProgress),
  tajweedAssessments: many(tajweedAssessments),
  monthlyReports: many(monthlyReports),
  messages: many(messages),
}));
