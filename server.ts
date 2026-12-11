import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';
import { and, eq, isNull } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { createPool, db } from './src/db/index.ts';
import { sendContactEmails } from './src/lib/email.ts';
import {
  arabicLetterMastery,
  authCredentials,
  courses,
  feedback,
  fees,
  gameAttempts,
  hifzProgress,
  leads,
  lessons,
  messages,
  monthlyReports,
  notifications,
  parents,
  parentStudents,
  qaidaProgress,
  quizAttempts,
  quranReadingProgress,
  salaries,
  studentPrivate,
  students,
  tajweedAssessments,
  teachers,
  timetable,
  attendance,
} from './src/db/schema.ts';
import {
  ALLOWED_ATTENDANCE,
  ALLOWED_COURSES,
  ALLOWED_DAYS,
  ALLOWED_LEAD_STATUS,
  canUserAccessStudent,
  checkTimetableConflict,
  computeMonthlyReportSnapshot,
  createNotification,
  createStudentRecord,
  deleteFeedbackRow,
  deleteTimetableRow,
  getBootstrapData,
  getExportBackupPayload,
  getPublicFaculty,
  getPublicSettings,
  getQuizProgress,
  getStudentOwnerCheck,
  logAudit,
  markAllPresentForDate,
  saveQuizProgress,
  updateAcademyLogo,
  updateAcademySettings,
  updateStudentRecord,
  upsertAttendanceStatus,
  upsertLessonRecord,
} from './src/db/repository.ts';
import {
  clearSessionCookie,
  findParentByIdentifier,
  findStudentByIdentifier,
  findTeacherByName,
  hashPassword,
  isOwnerPasswordConfigured,
  requireAuth,
  requireOwner,
  requireStaff,
  resolveFirebaseSignIn,
  resolveMemberFirebaseUser,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  verifySessionFromTokenOrCookie,
  type AuthRequest,
  type SessionUser,
} from './src/middleware/auth.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

function cleanStr(val: unknown, max = 160): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, max);
}

function cleanInt(val: unknown, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.round(n));
}

function cleanNullableInt(val: unknown): number | null {
  if (val === '' || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function cleanImageDataUrl(val: unknown): string | undefined {
  if (val === undefined) return undefined;
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  const valid = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
  if (!valid || trimmed.length > 680000) return undefined;
  return trimmed;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

interface AuthedSocket extends WebSocket {
  user?: SessionUser;
  isAlive?: boolean;
}

const wss = new WebSocketServer({ noServer: true });
const clients = new Set<AuthedSocket>();

function broadcastPeerCount() {
  const authedCount = Array.from(clients).filter((c) => c.readyState === WebSocket.OPEN && c.user).length;
  const payload = JSON.stringify({ type: 'PEERS', count: Math.max(authedCount, 1) });
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN && client.user) {
      client.send(payload);
    }
  }
}

function broadcastSync(scope: 'owner_only' | 'all' | { teacherId: number | null }, actorUid?: string) {
  for (const client of clients) {
    if (client.readyState !== WebSocket.OPEN || !client.user) continue;
    const isOwner = client.user.role === 'owner';
    let shouldNotify = false;
    if (scope === 'owner_only') {
      shouldNotify = isOwner;
    } else if (scope === 'all') {
      shouldNotify = true;
    } else {
      shouldNotify =
        isOwner ||
        client.user.role === 'parent' ||
        client.user.role === 'student' ||
        (scope.teacherId !== null && client.user.teacherId === scope.teacherId);
    }
    if (shouldNotify) {
      client.send(
        JSON.stringify({
          type: 'SYNC_UPDATE',
          self: actorUid ? client.user.uid === actorUid : false,
        })
      );
    }
  }
}

function sanitizeSafeHref(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 500);
  if (!trimmed) return '';
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Public academy branding & settings
  app.get('/api/erp/settings', async (_req, res) => {
    const settings = await getPublicSettings();
    res.json(settings);
  });

  // Safe non-PII public faculty summary
  app.get('/api/public/showcase', async (_req, res) => {
    const publicTeachers = await getPublicFaculty();
    res.json({ teachers: publicTeachers });
  });

  // Public student trial/course registration (saves directly into ERP Admissions leads)
  app.post('/api/public/register', async (req, res) => {
    try {
      const name = cleanStr(req.body?.name, 120);
      const email = cleanStr(req.body?.email, 120);
      const phone = cleanStr(req.body?.phone, 40);
      const ageRaw = cleanStr(req.body?.age, 12);
      const courseInput = cleanStr(req.body?.course, 80);
      const packageInput = cleanStr(req.body?.packageName, 80);
      const country = cleanStr(req.body?.country, 80);

      if (!name || (!phone && !email)) {
        res.status(400).json({ error: 'Please provide your name and phone/WhatsApp or email.' });
        return;
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }

      const courseMap: Record<string, (typeof ALLOWED_COURSES)[number]> = {
        'Noorani Qaida': 'Noorani Qaida',
        'Iqra Books (Iqra 1 to Iqra 6)': 'Iqra Book',
        'Tajweed Course': 'Nazra & Tajweed',
        'Quran Reading / Nazrah': 'Quran Reading',
        'Hifz-ul-Quran': 'Hifz Program',
        'Quran Translation': 'Quran Revision',
        'Islamic Studies': 'Tafseer & Duas',
        'Daily Duas and Kalimas': 'Tafseer & Duas',
        'Islamic Stories for Kids': 'Tafseer & Duas',
      };
      const mappedCourse =
        courseMap[courseInput] ||
        (ALLOWED_COURSES.includes(courseInput as (typeof ALLOWED_COURSES)[number])
          ? (courseInput as (typeof ALLOWED_COURSES)[number])
          : 'Noorani Qaida');

      const summaryParts = [
        courseInput ? `Requested Course: ${courseInput}` : '',
        packageInput ? `Selected Plan: ${packageInput}` : '',
        ageRaw ? `Age: ${ageRaw}` : '',
      ].filter(Boolean);

      const [created] = await db
        .insert(leads)
        .values({
          name,
          phone,
          email,
          country,
          preferredLanguage: 'en',
          course: mappedCourse,
          status: 'new',
          notes: `[Website Registration] ${summaryParts.join(' · ')}`.slice(0, 400),
          date: todayISO(),
        })
        .returning({ id: leads.id });

      await createNotification({
        targetRole: 'owner',
        type: 'registration',
        title: 'New Website Student Registration',
        message: `${name} inquired about ${courseInput || mappedCourse}${packageInput ? ` (${packageInput})` : ''}.`,
      });
      broadcastSync('owner_only');
      res.status(201).json({ ok: true, id: created.id });
    } catch (error) {
      console.error('Public registration error:', error);
      res.status(500).json({ error: 'Unable to submit registration right now.' });
    }
  });

  // Public contact message (saves into ERP Admissions + contact_messages_log, notifies Owner, & dispatches Resend emails)
  app.post('/api/public/contact', async (req, res) => {
    try {
      const name = cleanStr(req.body?.name, 80);
      const email = cleanStr(req.body?.email, 140).toLowerCase();
      const message = cleanStr(req.body?.message, 2000);
      const firestoreId = cleanStr(req.body?.firestoreId, 128);
      const source = cleanStr(req.body?.source, 40) || 'public_home';

      if (!name || name.length < 2 || !email || !message || message.length < 3) {
        res.status(400).json({ error: 'Name, email, and message are required.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }

      const [created] = await db
        .insert(leads)
        .values({
          name,
          phone: '',
          email,
          country: '',
          preferredLanguage: 'en',
          course: 'Tafseer & Duas',
          status: 'new',
          notes: `[Website Contact] ${message}`.slice(0, 400),
          date: todayISO(),
        })
        .returning({ id: leads.id });

      const pool = createPool();
      const logResult = await pool.query(
        `INSERT INTO contact_messages_log (firestore_id, name, email, message, status, source)
         VALUES ($1, $2, $3, $4, 'unread', $5) RETURNING id, created_at`,
        [firestoreId, name, email, message, source]
      );

      await createNotification({
        targetRole: 'owner',
        type: 'contact',
        title: 'New Website Contact Message',
        message: `${name} (${email}): ${message.slice(0, 120)}`,
      });
      broadcastSync('owner_only');

      const emailResult = await sendContactEmails({ name, email, message });

      res.status(201).json({
        ok: true,
        id: created.id,
        contactLogId: logResult.rows[0]?.id ?? null,
        emailResult,
      });
    } catch (error) {
      console.error('Public contact error:', error);
      res.status(500).json({ error: 'Unable to send message right now.' });
    }
  });

  app.get('/api/auth/status', async (_req, res) => {
    try {
      const ownerConfigured = await isOwnerPasswordConfigured();
      res.json({ ownerConfigured });
    } catch (error) {
      console.error('Auth status error:', error);
      res.status(500).json({ error: 'Unable to check authentication status' });
    }
  });

  app.get('/api/auth/session', async (req, res) => {
    try {
      const { user } = await verifySessionFromTokenOrCookie(
        req.headers.authorization,
        req.headers.cookie
      );
      if (!user) {
        res.json({ user: null });
        return;
      }
      res.json({
        user: {
          uid: user.uid,
          role: user.role,
          teacherId: user.teacherId,
          parentId: user.parentId,
          studentId: user.studentId,
          name: user.name,
          email: user.email,
          authSource: user.authSource,
        },
      });
    } catch (error) {
      console.error('Session check error:', error);
      res.json({ user: null });
    }
  });

  app.post('/api/auth/claim-owner', async (req, res) => {
    try {
      const configured = await isOwnerPasswordConfigured();
      if (configured) {
        res.status(409).json({ error: 'Owner password is already configured.' });
        return;
      }
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
        return;
      }
      const { salt, hash } = await hashPassword(password);
      const inserted = await db
        .insert(authCredentials)
        .values({
          id: 'owner',
          role: 'owner',
          teacherId: null,
          salt,
          passwordHash: hash,
          updatedAt: new Date(),
        })
        .onConflictDoNothing()
        .returning({ id: authCredentials.id });

      if (inserted.length === 0) {
        res.status(409).json({ error: 'Owner password has already been claimed.' });
        return;
      }

      const user: Omit<SessionUser, 'authSource'> = {
        uid: 'owner',
        role: 'owner',
        teacherId: null,
        parentId: null,
        studentId: null,
        name: 'Owner',
        email: '',
      };
      const token = signSessionToken(user);
      setSessionCookie(res, token);
      res.json({ token, user: { ...user, authSource: 'password' } });
    } catch (error) {
      console.error('Claim owner error:', error);
      res.status(500).json({ error: 'Failed to set owner password.' });
    }
  });

  // Multi-role login: Owner, Teacher, Parent, Student
  app.post('/api/auth/login', async (req, res) => {
    try {
      const modeRaw = cleanStr(req.body?.mode, 20);
      const mode: SessionUser['role'] =
        modeRaw === 'teacher' || modeRaw === 'parent' || modeRaw === 'student' ? modeRaw : 'owner';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!password) {
        res.status(400).json({ error: 'Password is required.' });
        return;
      }

      if (mode === 'owner') {
        const envPass = process.env.OWNER_PASSCODE?.trim();
        let valid = false;
        if (envPass) {
          const a = Buffer.from(password);
          const b = Buffer.from(envPass);
          valid = a.length === b.length && (await import('node:crypto')).timingSafeEqual(a, b);
        } else {
          const [cred] = await db
            .select()
            .from(authCredentials)
            .where(eq(authCredentials.id, 'owner'))
            .limit(1);
          if (!cred) {
            res.status(400).json({ error: 'Owner password is not set yet.' });
            return;
          }
          valid = await verifyPassword(password, cred.salt, cred.passwordHash);
        }

        if (!valid) {
          res.status(401).json({ error: 'Wrong password.' });
          return;
        }

        const user: Omit<SessionUser, 'authSource'> = {
          uid: 'owner',
          role: 'owner',
          teacherId: null,
          parentId: null,
          studentId: null,
          name: 'Owner',
          email: '',
        };
        const token = signSessionToken(user);
        setSessionCookie(res, token);
        res.json({ token, user: { ...user, authSource: 'password' } });
        return;
      }

      const identifier = cleanStr(req.body?.name, 140);
      if (!identifier) {
        res.status(400).json({ error: 'Enter your name, email, or student code.' });
        return;
      }

      if (mode === 'teacher') {
        const teacher = await findTeacherByName(identifier);
        if (!teacher) {
          res.status(401).json({ error: 'Wrong name or password.' });
          return;
        }
        if (teacher.status === 'inactive') {
          res.status(403).json({ error: 'Teacher account is inactive. Contact administration.' });
          return;
        }
        const [cred] = await db
          .select()
          .from(authCredentials)
          .where(eq(authCredentials.id, `teacher:${teacher.id}`))
          .limit(1);
        if (!cred) {
          res.status(401).json({ error: 'Login not configured yet. Ask the owner to set your password.' });
          return;
        }
        const valid = await verifyPassword(password, cred.salt, cred.passwordHash);
        if (!valid) {
          res.status(401).json({ error: 'Wrong name or password.' });
          return;
        }
        const user: Omit<SessionUser, 'authSource'> = {
          uid: `teacher:${teacher.id}`,
          role: 'teacher',
          teacherId: teacher.id,
          parentId: null,
          studentId: null,
          name: teacher.name,
          email: teacher.email || '',
        };
        const token = signSessionToken(user);
        setSessionCookie(res, token);
        res.json({ token, user: { ...user, authSource: 'password' } });
        return;
      }

      if (mode === 'parent') {
        const parent = await findParentByIdentifier(identifier);
        if (!parent) {
          res.status(401).json({ error: 'Wrong parent email/name or password.' });
          return;
        }
        const [cred] = await db
          .select()
          .from(authCredentials)
          .where(eq(authCredentials.id, `parent:${parent.id}`))
          .limit(1);
        if (!cred) {
          res.status(401).json({ error: 'Parent portal login not configured yet. Contact the academy.' });
          return;
        }
        const valid = await verifyPassword(password, cred.salt, cred.passwordHash);
        if (!valid) {
          res.status(401).json({ error: 'Wrong parent email/name or password.' });
          return;
        }
        const user: Omit<SessionUser, 'authSource'> = {
          uid: `parent:${parent.id}`,
          role: 'parent',
          teacherId: null,
          parentId: parent.id,
          studentId: null,
          name: parent.name,
          email: parent.email || '',
        };
        const token = signSessionToken(user);
        setSessionCookie(res, token);
        res.json({ token, user: { ...user, authSource: 'password' } });
        return;
      }

      // Student login (strictly requires active approved student)
      const stu = await findStudentByIdentifier(identifier);
      if (!stu) {
        res.status(401).json({ error: 'Wrong student name/ID or password.' });
        return;
      }
      if (stu.status !== 'active') {
        res.status(403).json({
          error: 'Your student account is paused or not approved for games yet. Please contact Ahlul Quran Academy administration.',
        });
        return;
      }
      const [cred] = await db
        .select()
        .from(authCredentials)
        .where(eq(authCredentials.id, `student:${stu.id}`))
        .limit(1);
      if (!cred) {
        res.status(401).json({ error: 'Student login not configured yet. Ask the academy admin.' });
        return;
      }
      const valid = await verifyPassword(password, cred.salt, cred.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Wrong student name/ID or password.' });
        return;
      }
      const user: Omit<SessionUser, 'authSource'> = {
        uid: `student:${stu.id}`,
        role: 'student',
        teacherId: null,
        parentId: null,
        studentId: stu.id,
        name: stu.name,
        email: '',
      };
      const token = signSessionToken(user);
      setSessionCookie(res, token);
      res.json({ token, user: { ...user, authSource: 'password' } });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Authentication failed.' });
    }
  });

  // Google Auth for Outside Members & verified Owner Admin sign-in
  app.post('/api/auth/firebase', async (req, res) => {
    try {
      const portal = cleanStr(req.body?.portal, 24);
      if (portal !== 'member' && portal !== 'student' && portal !== 'owner') {
        res.status(403).json({
          error: 'Google sign-in is not allowed for this portal.',
        });
        return;
      }
      const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken : '';
      if (!idToken) {
        res.status(400).json({ error: 'Missing Google sign-in token.' });
        return;
      }
      const resolved = await resolveFirebaseSignIn(idToken, portal as 'member' | 'student' | 'owner');
      if (!resolved) {
        res.status(403).json({
          error:
            portal === 'owner'
              ? 'Admin Google sign-in is restricted to the academy owner email (info.ahlulquranacademy@gmail.com).'
              : 'Google sign-in requires a valid verified email address.',
        });
        return;
      }

      const { user: fbUser, photoURL, providerId, emailVerified } = resolved;
      const pool = createPool();
      await pool.query(
        `INSERT INTO firebase_users_directory (uid, name, email, photo_url, provider_id, role, email_verified, created_at, last_sign_in_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
         ON CONFLICT (uid) DO UPDATE SET
           name = EXCLUDED.name,
           email = EXCLUDED.email,
           photo_url = EXCLUDED.photo_url,
           provider_id = EXCLUDED.provider_id,
           role = EXCLUDED.role,
           email_verified = EXCLUDED.email_verified,
           last_sign_in_at = NOW()`,
        [fbUser.uid, fbUser.name, fbUser.email, photoURL, providerId, fbUser.role, emailVerified]
      );

      const token = signSessionToken(fbUser);
      setSessionCookie(res, token);
      res.json({
        token,
        user: {
          uid: fbUser.uid,
          role: fbUser.role,
          teacherId: fbUser.teacherId,
          parentId: fbUser.parentId,
          studentId: fbUser.studentId,
          name: fbUser.name,
          email: fbUser.email,
          authSource: fbUser.authSource,
        },
      });
    } catch (error) {
      console.error('Firebase auth error:', error);
      res.status(401).json({ error: 'Invalid or expired Google sign-in token.' });
    }
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.post('/api/auth/change-password', requireAuth, async (req: AuthRequest, res) => {
    try {
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Minimum 6 characters required.' });
        return;
      }
      const user = req.user!;
      if (user.role === 'owner' && process.env.OWNER_PASSCODE?.trim()) {
        res.status(400).json({ error: 'Owner passcode is managed by environment secret.' });
        return;
      }
      const credId =
        user.role === 'owner'
          ? 'owner'
          : user.role === 'teacher'
            ? `teacher:${user.teacherId}`
            : user.role === 'parent'
              ? `parent:${user.parentId}`
              : `student:${user.studentId}`;
      const { salt, hash } = await hashPassword(password);
      await db
        .insert(authCredentials)
        .values({
          id: credId,
          role: user.role,
          teacherId: user.teacherId,
          parentId: user.parentId,
          studentId: user.studentId,
          salt,
          passwordHash: hash,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: authCredentials.id,
          set: { salt, passwordHash: hash, updatedAt: new Date() },
        });
      res.json({ ok: true });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ error: 'Failed to update password.' });
    }
  });

  // Role-scoped ERP bootstrap
  app.get('/api/erp/bootstrap', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = await getBootstrapData(req.user!);
      res.json(data);
    } catch (error: any) {
      console.error('Bootstrap error:', error);
      res.status(500).json({ error: error?.message || 'Failed to load data' });
    }
  });

  // Settings (Owner only)
  app.post('/api/erp/settings/logo', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const logoDataUrl = typeof req.body?.logoDataUrl === 'string' ? req.body.logoDataUrl.trim() : '';
      if (logoDataUrl !== '') {
        const validImage = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(logoDataUrl);
        if (!validImage || logoDataUrl.length > 680000) {
          res.status(400).json({ error: 'Please upload a PNG, JPG, or WebP image under 500 KB.' });
          return;
        }
      }
      const updated = await updateAcademyLogo(logoDataUrl);
      await logAudit(req.user!, 'update_logo', 'settings', 'default', '');
      broadcastSync('all', req.user!.uid);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Could not save logo' });
    }
  });

  app.patch('/api/erp/settings', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const updated = await updateAcademySettings({
        academyName: cleanStr(req.body?.academyName, 120) || undefined,
        email: cleanStr(req.body?.email, 120),
        phone: cleanStr(req.body?.phone, 60),
        defaultCurrency: cleanStr(req.body?.defaultCurrency, 8) || 'PKR',
        defaultTimezone: cleanStr(req.body?.defaultTimezone, 60) || 'UTC',
        defaultLanguage: req.body?.defaultLanguage === 'ur' ? 'ur' : 'en',
        reportFooter: cleanStr(req.body?.reportFooter, 240),
        whatsappEnabled: req.body?.whatsappEnabled !== false,
        emailEnabled: req.body?.emailEnabled !== false,
      });
      await logAudit(req.user!, 'update_settings', 'settings', 'default', updated.defaultCurrency);
      broadcastSync('all', req.user!.uid);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Could not update settings' });
    }
  });

  // Students CRUD (Staff)
  app.post('/api/erp/students', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const name = cleanStr(req.body?.name, 120);
      const course = cleanStr(req.body?.course, 60);
      if (!name) {
        res.status(400).json({ error: 'Student name is required.' });
        return;
      }
      if (!ALLOWED_COURSES.includes(course as (typeof ALLOWED_COURSES)[number])) {
        res.status(400).json({ error: 'Invalid course selected.' });
        return;
      }

      const ageRaw = req.body?.age;
      const age = ageRaw === '' || ageRaw === null || ageRaw === undefined ? null : cleanInt(ageRaw, 0);
      const teacherId = cleanNullableInt(req.body?.teacherId);
      const joined = cleanStr(req.body?.joined, 10) || todayISO();

      const photoDataUrl = cleanImageDataUrl(req.body?.photoDataUrl) || '';

      const created = await createStudentRecord(req.user!, {
        name,
        age,
        dob: cleanStr(req.body?.dob, 10),
        parent: cleanStr(req.body?.parent, 120),
        parentEmail: cleanStr(req.body?.parentEmail, 120),
        country: cleanStr(req.body?.country, 80),
        timezone: cleanStr(req.body?.timezone, 60) || 'UTC',
        language: req.body?.language === 'ur' ? 'ur' : 'en',
        course,
        currentLevel: cleanStr(req.body?.currentLevel, 80),
        status: cleanStr(req.body?.status, 20) || 'active',
        days: cleanStr(req.body?.days, 80),
        time: cleanStr(req.body?.time, 20),
        photoDataUrl,
        teacherId,
        joined,
        phone: cleanStr(req.body?.phone, 40),
        fee: cleanInt(req.body?.fee, 0),
        currency: cleanStr(req.body?.currency, 8) || 'PKR',
        discount: cleanInt(req.body?.discount, 0),
        scholarship: cleanInt(req.body?.scholarship, 0),
      });

      broadcastSync({ teacherId: created.teacherId }, req.user!.uid);
      res.json(created);
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to add student' });
    }
  });

  app.patch('/api/erp/students/:id', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.params.id);
      if (!studentId) {
        res.status(400).json({ error: 'Invalid student ID.' });
        return;
      }
      const existing = await getStudentOwnerCheck(studentId);
      if (!existing) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      if (req.user!.role === 'teacher' && existing.teacherId !== req.user!.teacherId) {
        res.status(403).json({ error: 'You can only edit your own students.' });
        return;
      }

      const name = cleanStr(req.body?.name, 120);
      const course = cleanStr(req.body?.course, 60);
      if (!name || !ALLOWED_COURSES.includes(course as (typeof ALLOWED_COURSES)[number])) {
        res.status(400).json({ error: 'Valid student name and course are required.' });
        return;
      }

      const ageRaw = req.body?.age;
      const age = ageRaw === '' || ageRaw === null || ageRaw === undefined ? null : cleanInt(ageRaw, 0);

      const photoDataUrl = cleanImageDataUrl(req.body?.photoDataUrl);

      const updated = await updateStudentRecord(req.user!, studentId, {
        name,
        age,
        dob: cleanStr(req.body?.dob, 10),
        parent: cleanStr(req.body?.parent, 120),
        parentEmail: cleanStr(req.body?.parentEmail, 120),
        country: cleanStr(req.body?.country, 80),
        timezone: cleanStr(req.body?.timezone, 60) || existing.timezone || 'UTC',
        language: req.body?.language === 'ur' ? 'ur' : 'en',
        course,
        currentLevel: cleanStr(req.body?.currentLevel, 80),
        status: cleanStr(req.body?.status, 20) || existing.status || 'active',
        days: cleanStr(req.body?.days, 80),
        time: cleanStr(req.body?.time, 20),
        photoDataUrl,
        teacherId: cleanNullableInt(req.body?.teacherId),
        joined: cleanStr(req.body?.joined, 10) || existing.joined,
        phone: cleanStr(req.body?.phone, 40),
        fee: cleanInt(req.body?.fee, 0),
        currency: cleanStr(req.body?.currency, 8) || 'PKR',
        discount: cleanInt(req.body?.discount, 0),
        scholarship: cleanInt(req.body?.scholarship, 0),
      });

      broadcastSync('all', req.user!.uid);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to update student' });
    }
  });

  app.delete('/api/erp/students/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.params.id);
      if (!studentId) {
        res.status(400).json({ error: 'Invalid student ID.' });
        return;
      }
      await db.delete(students).where(eq(students.id, studentId));
      await logAudit(req.user!, 'delete_student', 'student', studentId);
      broadcastSync('all', req.user!.uid);
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete student error:', error);
      res.status(500).json({ error: 'Failed to delete student.' });
    }
  });

  app.post('/api/erp/students/:id/password', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.params.id);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!studentId || password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Passcode must be at least 6 characters.' });
        return;
      }
      const stu = await getStudentOwnerCheck(studentId);
      if (!stu) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      if (!(await canUserAccessStudent(req.user!, studentId))) {
        res.status(403).json({ error: 'You can only set passcodes for your assigned students.' });
        return;
      }
      const { salt, hash } = await hashPassword(password);
      await db
        .insert(authCredentials)
        .values({
          id: `student:${studentId}`,
          role: 'student',
          studentId,
          salt,
          passwordHash: hash,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: authCredentials.id,
          set: { salt, passwordHash: hash, updatedAt: new Date() },
        });
      broadcastSync({ teacherId: stu.teacherId }, req.user!.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to set student passcode.' });
    }
  });

  app.delete('/api/erp/students/:id/password', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.params.id);
      if (!studentId) {
        res.status(400).json({ error: 'Invalid student ID.' });
        return;
      }
      if (!(await canUserAccessStudent(req.user!, studentId))) {
        res.status(403).json({ error: 'Not authorized to clear passcode for this student.' });
        return;
      }
      await db.delete(authCredentials).where(eq(authCredentials.id, `student:${studentId}`));
      broadcastSync('all', req.user!.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to clear student passcode.' });
    }
  });

  // Parents Portal Account CRUD (Owner only)
  app.post('/api/erp/parents', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const name = cleanStr(req.body?.name, 120);
      if (!name) {
        res.status(400).json({ error: 'Parent name is required.' });
        return;
      }
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password && (password.length < 6 || password.length > 128)) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }
      const studentIds: number[] = Array.isArray(req.body?.studentIds)
        ? req.body.studentIds.map((x: unknown) => Number(x)).filter((n: number) => Number.isInteger(n) && n > 0)
        : [];

      const [created] = await db
        .insert(parents)
        .values({
          name,
          email: cleanStr(req.body?.email, 120),
          phone: cleanStr(req.body?.phone, 40),
          country: cleanStr(req.body?.country, 80),
          timezone: cleanStr(req.body?.timezone, 60) || 'UTC',
          language: req.body?.language === 'ur' ? 'ur' : 'en',
        })
        .returning();

      for (const sid of studentIds) {
        await db.insert(parentStudents).values({ parentId: created.id, studentId: sid }).onConflictDoNothing();
      }
      if (password) {
        const { salt, hash } = await hashPassword(password);
        await db.insert(authCredentials).values({
          id: `parent:${created.id}`,
          role: 'parent',
          parentId: created.id,
          salt,
          passwordHash: hash,
          updatedAt: new Date(),
        });
      }
      await logAudit(req.user!, 'create_parent', 'parent', created.id, name);
      broadcastSync('owner_only', req.user!.uid);
      res.json(created);
    } catch (error) {
      console.error('Create parent error:', error);
      res.status(500).json({ error: 'Failed to create parent account.' });
    }
  });

  app.patch('/api/erp/parents/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const parentId = cleanNullableInt(req.params.id);
      if (!parentId) {
        res.status(400).json({ error: 'Invalid parent ID.' });
        return;
      }
      const name = cleanStr(req.body?.name, 120);
      if (!name) {
        res.status(400).json({ error: 'Parent name is required.' });
        return;
      }
      const [updated] = await db
        .update(parents)
        .set({
          name,
          email: cleanStr(req.body?.email, 120),
          phone: cleanStr(req.body?.phone, 40),
          country: cleanStr(req.body?.country, 80),
          timezone: cleanStr(req.body?.timezone, 60) || 'UTC',
          language: req.body?.language === 'ur' ? 'ur' : 'en',
        })
        .where(eq(parents.id, parentId))
        .returning();

      if (Array.isArray(req.body?.studentIds)) {
        await db.delete(parentStudents).where(eq(parentStudents.parentId, parentId));
        for (const rawSid of req.body.studentIds) {
          const sid = Number(rawSid);
          if (Number.isInteger(sid) && sid > 0) {
            await db.insert(parentStudents).values({ parentId, studentId: sid }).onConflictDoNothing();
          }
        }
      }

      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password && password.length >= 6) {
        const { salt, hash } = await hashPassword(password);
        await db
          .insert(authCredentials)
          .values({
            id: `parent:${parentId}`,
            role: 'parent',
            parentId,
            salt,
            passwordHash: hash,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: authCredentials.id,
            set: { salt, passwordHash: hash, updatedAt: new Date() },
          });
      }

      broadcastSync('owner_only', req.user!.uid);
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to update parent account.' });
    }
  });

  app.post('/api/erp/parents/:id/password', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const parentId = cleanNullableInt(req.params.id);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!parentId || password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }
      const { salt, hash } = await hashPassword(password);
      await db
        .insert(authCredentials)
        .values({
          id: `parent:${parentId}`,
          role: 'parent',
          parentId,
          salt,
          passwordHash: hash,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: authCredentials.id,
          set: { salt, passwordHash: hash, updatedAt: new Date() },
        });
      broadcastSync('owner_only', req.user!.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to set parent password.' });
    }
  });

  app.delete('/api/erp/parents/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const parentId = cleanNullableInt(req.params.id);
      if (!parentId) {
        res.status(400).json({ error: 'Invalid parent ID.' });
        return;
      }
      await db.delete(parents).where(eq(parents.id, parentId));
      broadcastSync('owner_only', req.user!.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete parent.' });
    }
  });

  // Teachers CRUD (Owner only)
  app.post('/api/erp/teachers', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const name = cleanStr(req.body?.name, 120);
      if (!name) {
        res.status(400).json({ error: 'Teacher name is required.' });
        return;
      }
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password && (password.length < 6 || password.length > 128)) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }

      const [created] = await db
        .insert(teachers)
        .values({
          name,
          phone: cleanStr(req.body?.phone, 40),
          email: cleanStr(req.body?.email, 120),
          timezone: cleanStr(req.body?.timezone, 60) || 'UTC',
          status: cleanStr(req.body?.status, 20) || 'active',
          salary: cleanInt(req.body?.salary, 0),
        })
        .returning();

      if (password) {
        const { salt, hash } = await hashPassword(password);
        await db.insert(authCredentials).values({
          id: `teacher:${created.id}`,
          role: 'teacher',
          teacherId: created.id,
          salt,
          passwordHash: hash,
          updatedAt: new Date(),
        });
      }

      await logAudit(req.user!, 'create_teacher', 'teacher', created.id, name);
      broadcastSync('owner_only', req.user!.uid);
      res.json(created);
    } catch (error) {
      console.error('Create teacher error:', error);
      res.status(500).json({ error: 'Failed to add teacher.' });
    }
  });

  app.patch('/api/erp/teachers/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const teacherId = cleanNullableInt(req.params.id);
      if (!teacherId) {
        res.status(400).json({ error: 'Invalid teacher ID.' });
        return;
      }
      const name = cleanStr(req.body?.name, 120);
      if (!name) {
        res.status(400).json({ error: 'Teacher name is required.' });
        return;
      }
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password && (password.length < 6 || password.length > 128)) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }

      const [updated] = await db
        .update(teachers)
        .set({
          name,
          phone: cleanStr(req.body?.phone, 40),
          email: cleanStr(req.body?.email, 120),
          timezone: cleanStr(req.body?.timezone, 60) || 'UTC',
          status: cleanStr(req.body?.status, 20) || 'active',
          salary: cleanInt(req.body?.salary, 0),
        })
        .where(eq(teachers.id, teacherId))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Teacher not found.' });
        return;
      }

      if (password) {
        const { salt, hash } = await hashPassword(password);
        await db
          .insert(authCredentials)
          .values({
            id: `teacher:${teacherId}`,
            role: 'teacher',
            teacherId,
            salt,
            passwordHash: hash,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: authCredentials.id,
            set: { salt, passwordHash: hash, updatedAt: new Date() },
          });
      }

      await logAudit(req.user!, 'update_teacher', 'teacher', teacherId, name);
      broadcastSync({ teacherId }, req.user!.uid);
      res.json(updated);
    } catch (error) {
      console.error('Update teacher error:', error);
      res.status(500).json({ error: 'Failed to update teacher.' });
    }
  });

  app.delete('/api/erp/teachers/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const teacherId = cleanNullableInt(req.params.id);
      if (!teacherId) {
        res.status(400).json({ error: 'Invalid teacher ID.' });
        return;
      }
      await db.delete(teachers).where(eq(teachers.id, teacherId));
      await logAudit(req.user!, 'delete_teacher', 'teacher', teacherId);
      broadcastSync('all', req.user!.uid);
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete teacher error:', error);
      res.status(500).json({ error: 'Failed to delete teacher.' });
    }
  });

  app.post('/api/erp/teachers/:id/password', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const teacherId = cleanNullableInt(req.params.id);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!teacherId || password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }
      const [t] = await db.select().from(teachers).where(eq(teachers.id, teacherId)).limit(1);
      if (!t) {
        res.status(404).json({ error: 'Teacher not found.' });
        return;
      }
      const { salt, hash } = await hashPassword(password);
      await db
        .insert(authCredentials)
        .values({
          id: `teacher:${teacherId}`,
          role: 'teacher',
          teacherId,
          salt,
          passwordHash: hash,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: authCredentials.id,
          set: { salt, passwordHash: hash, updatedAt: new Date() },
        });
      broadcastSync('owner_only', req.user!.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to set teacher password.' });
    }
  });

  app.delete('/api/erp/teachers/:id/password', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const teacherId = cleanNullableInt(req.params.id);
      if (!teacherId) {
        res.status(400).json({ error: 'Invalid teacher ID.' });
        return;
      }
      await db.delete(authCredentials).where(eq(authCredentials.id, `teacher:${teacherId}`));
      broadcastSync('owner_only', req.user!.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to reset teacher password.' });
    }
  });

  // Courses CRUD (Owner only)
  app.post('/api/erp/courses', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const title = cleanStr(req.body?.title, 100);
      if (!title) {
        res.status(400).json({ error: 'Course title is required.' });
        return;
      }
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4);
      const levels = Array.isArray(req.body?.levels) ? req.body.levels.map((x: unknown) => cleanStr(x, 60)).filter(Boolean) : [];
      const modules = Array.isArray(req.body?.modules) ? req.body.modules.map((x: unknown) => cleanStr(x, 120)).filter(Boolean) : [];
      const [created] = await db
        .insert(courses)
        .values({
          slug,
          title,
          description: cleanStr(req.body?.description, 300),
          levelsJson: JSON.stringify(levels),
          modulesJson: JSON.stringify(modules),
          sortOrder: cleanInt(req.body?.sortOrder, 10),
        })
        .returning();
      broadcastSync('all', req.user!.uid);
      res.json(created);
    } catch {
      res.status(500).json({ error: 'Failed to create course.' });
    }
  });

  app.patch('/api/erp/courses/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      const title = cleanStr(req.body?.title, 100);
      if (!id || !title) {
        res.status(400).json({ error: 'Valid course ID and title required.' });
        return;
      }
      const levels = Array.isArray(req.body?.levels) ? req.body.levels.map((x: unknown) => cleanStr(x, 60)).filter(Boolean) : [];
      const modules = Array.isArray(req.body?.modules) ? req.body.modules.map((x: unknown) => cleanStr(x, 120)).filter(Boolean) : [];
      const [updated] = await db
        .update(courses)
        .set({
          title,
          description: cleanStr(req.body?.description, 300),
          levelsJson: JSON.stringify(levels),
          modulesJson: JSON.stringify(modules),
        })
        .where(eq(courses.id, id))
        .returning();
      broadcastSync('all', req.user!.uid);
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to update course.' });
    }
  });

  // Attendance (Staff only)
  app.post('/api/erp/attendance', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const date = cleanStr(req.body?.date, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        res.status(400).json({ error: 'Invalid date format.' });
        return;
      }

      if (req.body?.markAll === true) {
        const ownStudents =
          req.user!.role === 'owner'
            ? await db.select({ id: students.id }).from(students)
            : req.user!.teacherId
              ? await db.select({ id: students.id }).from(students).where(eq(students.teacherId, req.user!.teacherId))
              : [];
        await markAllPresentForDate(
          date,
          ownStudents.map((s) => s.id)
        );
        await logAudit(req.user!, 'mark_all_present', 'attendance', date, `${ownStudents.length} students`);
        broadcastSync({ teacherId: req.user!.teacherId }, req.user!.uid);
        res.json({ ok: true });
        return;
      }

      const studentId = cleanNullableInt(req.body?.studentId);
      const status = cleanStr(req.body?.status, 4);
      if (!studentId || !ALLOWED_ATTENDANCE.includes(status as (typeof ALLOWED_ATTENDANCE)[number])) {
        res.status(400).json({ error: 'Invalid student or attendance status.' });
        return;
      }
      const student = await getStudentOwnerCheck(studentId);
      if (!student) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      if (req.user!.role === 'teacher' && student.teacherId !== req.user!.teacherId) {
        res.status(403).json({ error: 'You can only mark attendance for your own students.' });
        return;
      }

      const saved = await upsertAttendanceStatus(
        date,
        studentId,
        status,
        cleanStr(req.body?.scheduledTime, 20) || student.time || '',
        cleanStr(req.body?.remarks, 200)
      );
      await logAudit(req.user!, 'mark_attendance', 'attendance', studentId, `${date}: ${status}`);
      broadcastSync({ teacherId: student.teacherId }, req.user!.uid);
      res.json(saved);
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to save attendance' });
    }
  });

  // Lessons & History Logs (Staff only)
  app.post('/api/erp/lessons/:studentId', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.params.studentId);
      if (!studentId) {
        res.status(400).json({ error: 'Invalid student ID.' });
        return;
      }
      const student = await getStudentOwnerCheck(studentId);
      if (!student) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      if (req.user!.role === 'teacher' && student.teacherId !== req.user!.teacherId) {
        res.status(403).json({ error: 'You can only update lessons for your own students.' });
        return;
      }
      const lesson = cleanStr(req.body?.lesson, 240);
      if (!lesson) {
        res.status(400).json({ error: 'Lesson text is required.' });
        return;
      }
      const note = cleanStr(req.body?.note, 400);
      const teacherId = req.user!.role === 'teacher' ? req.user!.teacherId : student.teacherId;
      const saved = await upsertLessonRecord(studentId, lesson, note, teacherId, todayISO(), {
        status: cleanStr(req.body?.status, 30) || 'taught',
        homework: cleanStr(req.body?.homework, 240),
        nextLesson: cleanStr(req.body?.nextLesson, 240),
        course: student.course,
      });
      await logAudit(req.user!, 'update_lesson', 'lesson', studentId, lesson);
      broadcastSync({ teacherId: student.teacherId }, req.user!.uid);
      res.json(saved);
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to update lesson' });
    }
  });

  // Noorani Qaida Progress
  app.post('/api/erp/qaida-progress', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.body?.studentId);
      const topicKey = cleanStr(req.body?.topicKey, 60);
      const topicLabel = cleanStr(req.body?.topicLabel, 120);
      const status = cleanStr(req.body?.status, 20) || 'in_progress';
      if (!studentId || !topicKey || !topicLabel) {
        res.status(400).json({ error: 'Student and topic are required.' });
        return;
      }
      if (!(await canUserAccessStudent(req.user!, studentId))) {
        res.status(403).json({ error: 'Not authorized for this student.' });
        return;
      }
      const [row] = await db
        .insert(qaidaProgress)
        .values({
          studentId,
          topicKey,
          topicLabel,
          status,
          notes: cleanStr(req.body?.notes, 240),
          updatedBy: req.user!.name,
          updatedAt: todayISO(),
        })
        .onConflictDoUpdate({
          target: [qaidaProgress.studentId, qaidaProgress.topicKey],
          set: {
            status,
            notes: cleanStr(req.body?.notes, 240),
            updatedBy: req.user!.name,
            updatedAt: todayISO(),
          },
        })
        .returning();
      broadcastSync('all', req.user!.uid);
      res.json(row);
    } catch {
      res.status(500).json({ error: 'Failed to update Qaida progress.' });
    }
  });

  // Quran Reading Progress
  app.post('/api/erp/quran-reading', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.body?.studentId);
      const surah = cleanStr(req.body?.surah, 120);
      if (!studentId || !surah) {
        res.status(400).json({ error: 'Student and Surah are required.' });
        return;
      }
      if (!(await canUserAccessStudent(req.user!, studentId))) {
        res.status(403).json({ error: 'Not authorized for this student.' });
        return;
      }
      const student = await getStudentOwnerCheck(studentId);
      const [created] = await db
        .insert(quranReadingProgress)
        .values({
          studentId,
          teacherId: req.user!.teacherId ?? student?.teacherId ?? null,
          date: cleanStr(req.body?.date, 10) || todayISO(),
          surah,
          ayahFrom: Math.max(1, cleanInt(req.body?.ayahFrom, 1)),
          ayahTo: Math.max(1, cleanInt(req.body?.ayahTo, 1)),
          accuracy: Math.min(100, cleanInt(req.body?.accuracy, 85)),
          fluency: Math.min(100, cleanInt(req.body?.fluency, 85)),
          pronunciation: Math.min(100, cleanInt(req.body?.pronunciation, 85)),
          tajweedScore: Math.min(100, cleanInt(req.body?.tajweedScore, 85)),
          needsRevision: Boolean(req.body?.needsRevision),
          notes: cleanStr(req.body?.notes, 400),
        })
        .returning();
      broadcastSync('all', req.user!.uid);
      res.json(created);
    } catch {
      res.status(500).json({ error: 'Failed to record Quran reading progress.' });
    }
  });

  app.delete('/api/erp/quran-reading/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid ID.' });
      await db.delete(quranReadingProgress).where(eq(quranReadingProgress.id, id));
      broadcastSync('all', req.user!.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete record.' });
    }
  });

  // Hifz Progress
  app.post('/api/erp/hifz-progress', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.body?.studentId);
      const surah = cleanStr(req.body?.surah, 120);
      if (!studentId || !surah) {
        res.status(400).json({ error: 'Student and Surah are required.' });
        return;
      }
      if (!(await canUserAccessStudent(req.user!, studentId))) {
        res.status(403).json({ error: 'Not authorized for this student.' });
        return;
      }
      const student = await getStudentOwnerCheck(studentId);
      const [created] = await db
        .insert(hifzProgress)
        .values({
          studentId,
          teacherId: req.user!.teacherId ?? student?.teacherId ?? null,
          date: cleanStr(req.body?.date, 10) || todayISO(),
          surah,
          ayahsMemorized: cleanStr(req.body?.ayahsMemorized, 60),
          sabaq: cleanStr(req.body?.sabaq, 160),
          sabqi: cleanStr(req.body?.sabqi, 160),
          manzil: cleanStr(req.body?.manzil, 160),
          accuracy: Math.min(100, cleanInt(req.body?.accuracy, 90)),
          consistency: Math.min(100, cleanInt(req.body?.consistency, 90)),
          notes: cleanStr(req.body?.notes, 400),
        })
        .returning();
      broadcastSync('all', req.user!.uid);
      res.json(created);
    } catch {
      res.status(500).json({ error: 'Failed to save Hifz progress.' });
    }
  });

  app.delete('/api/erp/hifz-progress/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid ID.' });
      await db.delete(hifzProgress).where(eq(hifzProgress.id, id));
      broadcastSync('all', req.user!.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete Hifz record.' });
    }
  });

  // Tajweed Assessments
  app.post('/api/erp/tajweed-assessments', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.body?.studentId);
      if (!studentId) {
        res.status(400).json({ error: 'Student is required.' });
        return;
      }
      if (!(await canUserAccessStudent(req.user!, studentId))) {
        res.status(403).json({ error: 'Not authorized for this student.' });
        return;
      }
      const student = await getStudentOwnerCheck(studentId);
      const rawScores = req.body?.scores && typeof req.body.scores === 'object' ? req.body.scores : {};
      const cleanScores: Record<string, number> = {};
      let sum = 0;
      let count = 0;
      for (const [k, v] of Object.entries(rawScores)) {
        const val = Math.min(5, Math.max(1, Math.round(Number(v) || 3)));
        cleanScores[k] = val;
        sum += val;
        count++;
      }
      const numericScore =
        typeof req.body?.numericScore === 'number'
          ? Math.min(100, Math.max(0, Math.round(req.body.numericScore)))
          : count > 0
            ? Math.round((sum / (count * 5)) * 100)
            : 80;

      const grade =
        cleanStr(req.body?.overallGrade, 30) ||
        (numericScore >= 90
          ? 'Excellent'
          : numericScore >= 80
            ? 'Very Good'
            : numericScore >= 70
              ? 'Good'
              : numericScore >= 55
                ? 'Needs Practice'
                : 'Requires Revision');

      const [created] = await db
        .insert(tajweedAssessments)
        .values({
          studentId,
          teacherId: req.user!.teacherId ?? student?.teacherId ?? null,
          date: cleanStr(req.body?.date, 10) || todayISO(),
          scoresJson: JSON.stringify(cleanScores),
          overallGrade: grade,
          numericScore,
          strengths: cleanStr(req.body?.strengths, 400),
          improvements: cleanStr(req.body?.improvements, 400),
          comments: cleanStr(req.body?.comments, 600),
        })
        .returning();

      await logAudit(req.user!, 'create_tajweed_assessment', 'tajweed', created.id, `${grade} (${numericScore}%)`);
      broadcastSync('all', req.user!.uid);
      res.json(created);
    } catch {
      res.status(500).json({ error: 'Failed to save Tajweed assessment.' });
    }
  });

  app.delete('/api/erp/tajweed-assessments/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid ID.' });
      await db.delete(tajweedAssessments).where(eq(tajweedAssessments.id, id));
      broadcastSync('all', req.user!.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete assessment.' });
    }
  });

  // Timetable with Conflict Detection & Status Updates
  app.post('/api/erp/timetable', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const day = cleanStr(req.body?.day, 10);
      const time = cleanStr(req.body?.time, 20);
      const duration = cleanStr(req.body?.duration, 20) || '30 min';
      const studentId = cleanNullableInt(req.body?.studentId);
      if (!ALLOWED_DAYS.includes(day as (typeof ALLOWED_DAYS)[number]) || !time || !studentId) {
        res.status(400).json({ error: 'Day, time, and student are required.' });
        return;
      }
      const student = await getStudentOwnerCheck(studentId);
      if (!student) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      if (req.user!.role === 'teacher' && student.teacherId !== req.user!.teacherId) {
        res.status(403).json({ error: 'You can only schedule classes for your own students.' });
        return;
      }
      const teacherId =
        req.user!.role === 'teacher'
          ? req.user!.teacherId
          : cleanNullableInt(req.body?.teacherId) ?? student.teacherId;

      const conflict = await checkTimetableConflict({ day, time, duration, studentId, teacherId });
      if (conflict) {
        res.status(409).json({ error: conflict });
        return;
      }

      const [created] = await db
        .insert(timetable)
        .values({
          day,
          time,
          duration,
          timezone: cleanStr(req.body?.timezone, 60) || student.timezone || 'UTC',
          status: cleanStr(req.body?.status, 20) || 'scheduled',
          notes: cleanStr(req.body?.notes, 200),
          studentId,
          teacherId,
        })
        .returning();

      broadcastSync({ teacherId }, req.user!.uid);
      res.json(created);
    } catch (error) {
      console.error('Create timetable error:', error);
      res.status(500).json({ error: 'Failed to schedule class.' });
    }
  });

  app.patch('/api/erp/timetable/:id', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid class ID.' });
      const [existing] = await db.select().from(timetable).where(eq(timetable.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Class not found.' });
      if (req.user!.role === 'teacher' && existing.teacherId !== req.user!.teacherId) {
        res.status(403).json({ error: 'Cannot edit another teacher class.' });
        return;
      }

      const nextDay = cleanStr(req.body?.day, 10) || existing.day;
      const nextTime = cleanStr(req.body?.time, 20) || existing.time;
      const nextDur = cleanStr(req.body?.duration, 20) || existing.duration;
      const nextStatus = cleanStr(req.body?.status, 20) || existing.status;

      if (nextStatus !== 'cancelled') {
        const conflict = await checkTimetableConflict({
          day: nextDay,
          time: nextTime,
          duration: nextDur,
          studentId: existing.studentId,
          teacherId: existing.teacherId,
          excludeId: id,
        });
        if (conflict) {
          res.status(409).json({ error: conflict });
          return;
        }
      }

      const [updated] = await db
        .update(timetable)
        .set({
          day: nextDay,
          time: nextTime,
          duration: nextDur,
          status: nextStatus,
          notes: req.body?.notes !== undefined ? cleanStr(req.body.notes, 200) : existing.notes,
        })
        .where(eq(timetable.id, id))
        .returning();

      broadcastSync('all', req.user!.uid);
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to update class.' });
    }
  });

  app.delete('/api/erp/timetable/:id', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid class ID.' });
        return;
      }
      const ok = await deleteTimetableRow(id, req.user!);
      if (!ok) {
        res.status(403).json({ error: 'Cannot delete this class.' });
        return;
      }
      broadcastSync('all', req.user!.uid);
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete timetable error:', error);
      res.status(500).json({ error: 'Failed to remove class.' });
    }
  });

  // Monthly Reports Generation, Review, Approval & Viewing
  app.post('/api/erp/reports/generate', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const month = cleanStr(req.body?.month, 7);
      if (!/^\d{4}-\d{2}$/.test(month)) {
        res.status(400).json({ error: 'Valid YYYY-MM month is required.' });
        return;
      }
      const singleStudentId = cleanNullableInt(req.body?.studentId);
      const targetStudents = singleStudentId
        ? await db.select().from(students).where(eq(students.id, singleStudentId))
        : req.user!.role === 'owner'
          ? await db.select().from(students)
          : req.user!.teacherId
            ? await db.select().from(students).where(eq(students.teacherId, req.user!.teacherId))
            : [];

      if (singleStudentId && !(await canUserAccessStudent(req.user!, singleStudentId))) {
        res.status(403).json({ error: 'Not authorized for this student.' });
        return;
      }

      const generated = [];
      for (const s of targetStudents) {
        const snapshot = await computeMonthlyReportSnapshot(s.id, month);
        const [saved] = await db
          .insert(monthlyReports)
          .values({
            studentId: s.id,
            month,
            status: 'draft',
            snapshotJson: JSON.stringify(snapshot),
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [monthlyReports.studentId, monthlyReports.month],
            set: {
              snapshotJson: JSON.stringify(snapshot),
              updatedAt: new Date(),
            },
          })
          .returning();
        generated.push(saved);
      }
      await logAudit(req.user!, 'generate_monthly_reports', 'report', month, `${generated.length} reports`);
      broadcastSync('all', req.user!.uid);
      res.json({ ok: true, count: generated.length, reports: generated });
    } catch (error) {
      console.error('Generate reports error:', error);
      res.status(500).json({ error: 'Failed to generate monthly reports.' });
    }
  });

  app.patch('/api/erp/reports/:id', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid report ID.' });
      const [existing] = await db.select().from(monthlyReports).where(eq(monthlyReports.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Report not found.' });
      if (!(await canUserAccessStudent(req.user!, existing.studentId))) {
        res.status(403).json({ error: 'Not authorized.' });
        return;
      }

      const requestedStatus = cleanStr(req.body?.status, 20) || existing.status;
      if ((requestedStatus === 'approved' || requestedStatus === 'sent') && req.user!.role !== 'owner') {
        res.status(403).json({ error: 'Only Admin/Owner can approve or send official reports.' });
        return;
      }

      const now = new Date().toISOString();
      const [updated] = await db
        .update(monthlyReports)
        .set({
          teacherStrengths:
            req.body?.teacherStrengths !== undefined ? cleanStr(req.body.teacherStrengths, 500) : existing.teacherStrengths,
          teacherImprovements:
            req.body?.teacherImprovements !== undefined
              ? cleanStr(req.body.teacherImprovements, 500)
              : existing.teacherImprovements,
          teacherComments:
            req.body?.teacherComments !== undefined ? cleanStr(req.body.teacherComments, 800) : existing.teacherComments,
          nextMonthGoals:
            req.body?.nextMonthGoals !== undefined ? cleanStr(req.body.nextMonthGoals, 500) : existing.nextMonthGoals,
          status: requestedStatus,
          approvedBy: requestedStatus === 'approved' ? req.user!.name : existing.approvedBy,
          approvedAt: requestedStatus === 'approved' && !existing.approvedAt ? now : existing.approvedAt,
          sentAt: requestedStatus === 'sent' ? now : existing.sentAt,
          updatedAt: new Date(),
        })
        .where(eq(monthlyReports.id, id))
        .returning();

      if (requestedStatus === 'approved' || requestedStatus === 'sent') {
        const stu = await getStudentOwnerCheck(existing.studentId);
        await createNotification({
          targetRole: 'parent',
          studentId: existing.studentId,
          type: 'report',
          title: `Monthly Progress Report (${existing.month})`,
          message: `The ${existing.month} progress report for ${stu?.name || 'your child'} is now ready.`,
        });
      }

      await logAudit(req.user!, 'update_monthly_report', 'report', id, `Status: ${requestedStatus}`);
      broadcastSync('all', req.user!.uid);
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to update report.' });
    }
  });

  app.post('/api/erp/reports/:id/viewed', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid report ID.' });
      const [existing] = await db.select().from(monthlyReports).where(eq(monthlyReports.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Report not found.' });
      if (!(await canUserAccessStudent(req.user!, existing.studentId))) {
        res.status(403).json({ error: 'Not authorized.' });
        return;
      }
      if (!existing.parentViewedAt && (req.user!.role === 'parent' || req.user!.role === 'student')) {
        await db
          .update(monthlyReports)
          .set({ parentViewedAt: new Date().toISOString() })
          .where(eq(monthlyReports.id, id));
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to mark report viewed.' });
    }
  });

  // Feedback (Staff or Parent for linked child)
  app.post('/api/erp/feedback', requireAuth, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.body?.studentId);
      if (!studentId) {
        res.status(400).json({ error: 'Student is required.' });
        return;
      }
      if (!(await canUserAccessStudent(req.user!, studentId))) {
        res.status(403).json({ error: 'Not authorized for this student.' });
        return;
      }
      const student = await getStudentOwnerCheck(studentId);
      if (!student) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      const rating = Math.min(5, Math.max(1, cleanInt(req.body?.rating, 5)));
      const [created] = await db
        .insert(feedback)
        .values({
          studentId,
          parent: cleanStr(req.body?.parent, 120) || student.parent || req.user!.name,
          date: cleanStr(req.body?.date, 10) || todayISO(),
          rating,
          comments: cleanStr(req.body?.comments, 600),
        })
        .returning();

      broadcastSync({ teacherId: student.teacherId }, req.user!.uid);
      res.json(created);
    } catch {
      res.status(500).json({ error: 'Failed to save feedback.' });
    }
  });

  app.delete('/api/erp/feedback/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid feedback ID.' });
      await deleteFeedbackRow(id);
      broadcastSync('all', req.user!.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete feedback.' });
    }
  });

  // Communication Messages & Notifications
  app.post('/api/erp/messages', requireAuth, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.body?.studentId);
      const body = cleanStr(req.body?.body, 1000);
      const channel = cleanStr(req.body?.channel, 20) || 'in_app';
      if (!studentId || !body) {
        res.status(400).json({ error: 'Student and message text are required.' });
        return;
      }
      if (!(await canUserAccessStudent(req.user!, studentId))) {
        res.status(403).json({ error: 'Not authorized for this student.' });
        return;
      }
      const [created] = await db
        .insert(messages)
        .values({
          studentId,
          senderUid: req.user!.uid,
          senderRole: req.user!.role,
          senderName: req.user!.name,
          channel,
          body,
          createdAt: new Date().toISOString(),
        })
        .returning();

      const stu = await getStudentOwnerCheck(studentId);
      await createNotification({
        targetRole: req.user!.role === 'parent' || req.user!.role === 'student' ? 'owner' : 'parent',
        studentId,
        type: 'message',
        title: `New message regarding ${stu?.name || 'Student'}`,
        message: `${req.user!.name}: ${body.slice(0, 120)}`,
      });

      broadcastSync('all', req.user!.uid);
      res.json(created);
    } catch {
      res.status(500).json({ error: 'Failed to send message.' });
    }
  });

  app.post('/api/erp/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid notification ID.' });
      await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to mark notification read.' });
    }
  });

  // Owner-only: Admissions Leads
  app.post('/api/erp/leads', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const name = cleanStr(req.body?.name, 120);
      const course = cleanStr(req.body?.course, 60);
      if (!name || !ALLOWED_COURSES.includes(course as (typeof ALLOWED_COURSES)[number])) {
        res.status(400).json({ error: 'Name and course are required.' });
        return;
      }
      const [created] = await db
        .insert(leads)
        .values({
          name,
          phone: cleanStr(req.body?.phone, 40),
          email: cleanStr(req.body?.email, 120),
          country: cleanStr(req.body?.country, 80),
          preferredLanguage: cleanStr(req.body?.preferredLanguage, 20) || 'en',
          course,
          status: 'new',
          notes: cleanStr(req.body?.notes, 400),
          date: todayISO(),
        })
        .returning();
      broadcastSync('owner_only', req.user!.uid);
      res.json(created);
    } catch {
      res.status(500).json({ error: 'Failed to add inquiry.' });
    }
  });

  app.patch('/api/erp/leads/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      const status = cleanStr(req.body?.status, 20);
      if (!id || !ALLOWED_LEAD_STATUS.includes(status as (typeof ALLOWED_LEAD_STATUS)[number])) {
        res.status(400).json({ error: 'Invalid lead update.' });
        return;
      }
      const [updated] = await db
        .update(leads)
        .set({
          status,
          notes: req.body?.notes !== undefined ? cleanStr(req.body.notes, 400) : undefined,
        })
        .where(eq(leads.id, id))
        .returning();
      broadcastSync('owner_only', req.user!.uid);
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to update inquiry.' });
    }
  });

  app.post('/api/erp/leads/:id/enroll', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      const name = cleanStr(req.body?.name, 120);
      const course = cleanStr(req.body?.course, 60);
      if (!id || !name || !ALLOWED_COURSES.includes(course as (typeof ALLOWED_COURSES)[number])) {
        res.status(400).json({ error: 'Valid student details are required.' });
        return;
      }
      const ageRaw = req.body?.age;
      const age = ageRaw === '' || ageRaw === null || ageRaw === undefined ? null : cleanInt(ageRaw, 0);

      const created = await createStudentRecord(req.user!, {
        name,
        age,
        parent: cleanStr(req.body?.parent, 120),
        parentEmail: cleanStr(req.body?.parentEmail, 120),
        country: cleanStr(req.body?.country, 80),
        timezone: cleanStr(req.body?.timezone, 60) || 'UTC',
        course,
        days: cleanStr(req.body?.days, 80),
        time: cleanStr(req.body?.time, 20),
        teacherId: cleanNullableInt(req.body?.teacherId),
        joined: cleanStr(req.body?.joined, 10) || todayISO(),
        phone: cleanStr(req.body?.phone, 40),
        fee: cleanInt(req.body?.fee, 0),
        currency: cleanStr(req.body?.currency, 8) || 'PKR',
      });

      await db.update(leads).set({ status: 'enrolled' }).where(eq(leads.id, id));
      broadcastSync('all', req.user!.uid);
      res.json(created);
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to enroll lead' });
    }
  });

  app.delete('/api/erp/leads/:id', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid lead ID.' });
      await db.delete(leads).where(eq(leads.id, id));
      broadcastSync('owner_only', req.user!.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete inquiry.' });
    }
  });

  // Owner-only: Multi-Currency Fees
  app.post('/api/erp/fees', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const studentId = cleanNullableInt(req.body?.studentId);
      const month = cleanStr(req.body?.month, 7);
      const amount = cleanInt(req.body?.amount, 0);
      const method = cleanStr(req.body?.method, 40) || 'Cash';
      if (!studentId || !/^\d{4}-\d{2}$/.test(month) || amount <= 0) {
        res.status(400).json({ error: 'Valid student, month, and positive amount are required.' });
        return;
      }
      const [created] = await db
        .insert(fees)
        .values({
          studentId,
          month,
          amount,
          currency: cleanStr(req.body?.currency, 8) || 'PKR',
          exchangeRate: cleanStr(req.body?.exchangeRate, 20) || '1',
          discount: cleanInt(req.body?.discount, 0),
          method,
          notes: cleanStr(req.body?.notes, 200),
          date: todayISO(),
        })
        .returning();
      await logAudit(req.user!, 'collect_fee', 'fee', created.id, `${amount} (${month})`);
      broadcastSync('owner_only', req.user!.uid);
      res.json(created);
    } catch {
      res.status(500).json({ error: 'Failed to record fee payment.' });
    }
  });

  // Owner-only: Salaries
  app.post('/api/erp/salaries', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const teacherId = cleanNullableInt(req.body?.teacherId);
      const month = cleanStr(req.body?.month, 7);
      const amount = cleanInt(req.body?.amount, 0);
      const method = cleanStr(req.body?.method, 40) || 'Cash';
      if (!teacherId || !/^\d{4}-\d{2}$/.test(month) || amount <= 0) {
        res.status(400).json({ error: 'Valid teacher, month, and positive amount are required.' });
        return;
      }
      const [created] = await db
        .insert(salaries)
        .values({
          teacherId,
          month,
          amount,
          method,
          date: todayISO(),
        })
        .returning();
      await logAudit(req.user!, 'pay_salary', 'salary', created.id, `${amount} (${month})`);
      broadcastSync('owner_only', req.user!.uid);
      res.json(created);
    } catch {
      res.status(500).json({ error: 'Failed to record salary payment.' });
    }
  });

  // Owner-only: Backup & Restore
  app.get('/api/erp/backup', requireAuth, requireOwner, async (_req, res) => {
    try {
      const payload = await getExportBackupPayload();
      res.json(payload);
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Backup export failed.' });
    }
  });

  app.post('/api/erp/restore', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const body = req.body;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid backup file.' });
        return;
      }
      const teacherMap = new Map<string, number>();
      const studentMap = new Map<string, number>();
      let count = 0;

      await db.transaction(async (tx) => {
        if (Array.isArray(body.teachers)) {
          for (const t of body.teachers) {
            const name = cleanStr(t?.name, 120);
            if (!name) continue;
            const [ins] = await tx
              .insert(teachers)
              .values({
                name,
                phone: cleanStr(t?.phone, 40),
                email: cleanStr(t?.email, 120),
                salary: cleanInt(t?.salary, 0),
              })
              .returning();
            if (t?.id !== undefined) teacherMap.set(String(t.id), ins.id);
            count++;
          }
        }
        if (Array.isArray(body.students)) {
          const privList = Array.isArray(body.studentPrivate) ? body.studentPrivate : [];
          const privById = new Map<string, { phone?: string; fee?: number; currency?: string }>();
          for (const p of privList) {
            if (p?.studentId !== undefined) privById.set(String(p.studentId), p);
          }
          for (const s of body.students) {
            const name = cleanStr(s?.name, 120);
            if (!name) continue;
            const oldTid = s?.teacherId ?? s?.teacher;
            const mappedTid = oldTid ? teacherMap.get(String(oldTid)) ?? null : null;
            const course = ALLOWED_COURSES.includes(s?.course) ? s.course : 'Noorani Qaida';
            const [ins] = await tx
              .insert(students)
              .values({
                name,
                age: s?.age ? cleanInt(s.age, 0) : null,
                parent: cleanStr(s?.parent, 120),
                country: cleanStr(s?.country, 80),
                course,
                days: cleanStr(s?.days, 80),
                time: cleanStr(s?.time, 20),
                teacherId: mappedTid,
                joined: cleanStr(s?.joined, 10) || todayISO(),
                addedBy: s?.addedBy === 'teacher' || s?.by === 'teacher' ? 'teacher' : 'owner',
              })
              .returning();
            const priv = s?.id !== undefined ? privById.get(String(s.id)) : undefined;
            await tx.insert(studentPrivate).values({
              studentId: ins.id,
              phone: cleanStr(priv?.phone ?? s?.phone, 40),
              fee: cleanInt(priv?.fee ?? s?.fee, 0),
              currency: cleanStr(priv?.currency ?? s?.currency, 8) || 'PKR',
            });
            if (s?.id !== undefined) studentMap.set(String(s.id), ins.id);
            count++;
          }
        }
        if (Array.isArray(body.timetable)) {
          for (const item of body.timetable) {
            const sid = studentMap.get(String(item?.studentId ?? item?.student));
            if (!sid) continue;
            const tid = teacherMap.get(String(item?.teacherId ?? item?.teacher)) ?? null;
            const day = ALLOWED_DAYS.includes(item?.day) ? item.day : 'Mon';
            await tx.insert(timetable).values({
              day,
              time: cleanStr(item?.time, 20) || '09:00',
              duration: cleanStr(item?.duration ?? item?.dur, 20) || '30 min',
              studentId: sid,
              teacherId: tid,
            });
            count++;
          }
        }
        if (Array.isArray(body.attendance)) {
          for (const a of body.attendance) {
            const sid = studentMap.get(String(a?.studentId));
            const date = cleanStr(a?.date, 10);
            const status = cleanStr(a?.status, 4);
            if (!sid || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !ALLOWED_ATTENDANCE.includes(status as any)) continue;
            await tx
              .insert(attendance)
              .values({ date, studentId: sid, status })
              .onConflictDoUpdate({
                target: [attendance.date, attendance.studentId],
                set: { status },
              });
            count++;
          }
        }
        if (Array.isArray(body.lessons)) {
          for (const l of body.lessons) {
            const sid = studentMap.get(String(l?.studentId ?? l?.id));
            if (!sid || !cleanStr(l?.lesson, 240)) continue;
            const tid = teacherMap.get(String(l?.teacherId ?? l?.tid)) ?? null;
            await tx
              .insert(lessons)
              .values({
                studentId: sid,
                lesson: cleanStr(l?.lesson, 240),
                note: cleanStr(l?.note, 400),
                teacherId: tid,
                updatedDate: cleanStr(l?.updatedDate ?? l?.date, 10) || todayISO(),
              })
              .onConflictDoUpdate({
                target: lessons.studentId,
                set: {
                  lesson: cleanStr(l?.lesson, 240),
                  note: cleanStr(l?.note, 400),
                  teacherId: tid,
                  updatedDate: cleanStr(l?.updatedDate ?? l?.date, 10) || todayISO(),
                },
              });
            count++;
          }
        }
        if (Array.isArray(body.feedback)) {
          for (const f of body.feedback) {
            const sid = studentMap.get(String(f?.studentId ?? f?.sid));
            if (!sid) continue;
            await tx.insert(feedback).values({
              studentId: sid,
              parent: cleanStr(f?.parent, 120),
              date: cleanStr(f?.date, 10) || todayISO(),
              rating: Math.min(5, Math.max(1, cleanInt(f?.rating, 5))),
              comments: cleanStr(f?.comments, 600),
            });
            count++;
          }
        }
        if (Array.isArray(body.fees)) {
          for (const f of body.fees) {
            const sid = studentMap.get(String(f?.studentId ?? f?.sid));
            const month = cleanStr(f?.month, 7);
            const amount = cleanInt(f?.amount, 0);
            if (!sid || !/^\d{4}-\d{2}$/.test(month) || amount <= 0) continue;
            await tx.insert(fees).values({
              studentId: sid,
              month,
              amount,
              method: cleanStr(f?.method, 40) || 'Cash',
              date: cleanStr(f?.date, 10) || todayISO(),
            });
            count++;
          }
        }
        if (Array.isArray(body.salaries)) {
          for (const s of body.salaries) {
            const tid = teacherMap.get(String(s?.teacherId ?? s?.tid));
            const month = cleanStr(s?.month, 7);
            const amount = cleanInt(s?.amount, 0);
            if (!tid || !/^\d{4}-\d{2}$/.test(month) || amount <= 0) continue;
            await tx.insert(salaries).values({
              teacherId: tid,
              month,
              amount,
              method: cleanStr(s?.method, 40) || 'Cash',
              date: cleanStr(s?.date, 10) || todayISO(),
            });
            count++;
          }
        }
        if (Array.isArray(body.leads)) {
          for (const l of body.leads) {
            const name = cleanStr(l?.name, 120);
            if (!name) continue;
            const course = ALLOWED_COURSES.includes(l?.course) ? l.course : 'Noorani Qaida';
            const status = ALLOWED_LEAD_STATUS.includes(l?.status) ? l.status : 'new';
            await tx.insert(leads).values({
              name,
              phone: cleanStr(l?.phone, 40),
              course,
              status,
              date: cleanStr(l?.date, 10) || todayISO(),
            });
            count++;
          }
        }
      });

      await logAudit(req.user!, 'restore_backup', 'system', 'backup', `${count} records`);
      broadcastSync('all', req.user!.uid);
      res.json({ ok: true, count });
    } catch (error) {
      console.error('Restore error:', error);
      res.status(500).json({ error: 'Invalid backup file or restore failed.' });
    }
  });

  // Quiz & Games Progress + Detailed Attempts Analytics
  app.get('/api/quiz/progress', requireAuth, async (req: AuthRequest, res) => {
    try {
      const progress = await getQuizProgress(req.user!.uid);
      res.json(progress);
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to load quiz progress.' });
    }
  });

  app.put('/api/quiz/progress', requireAuth, async (req: AuthRequest, res) => {
    try {
      const studentName = cleanStr(req.body?.studentName, 40);
      const rawScores = req.body?.levelScores;
      const levelScores: Record<string, number> = {};
      if (rawScores && typeof rawScores === 'object' && !Array.isArray(rawScores)) {
        for (const [k, v] of Object.entries(rawScores)) {
          const lvl = Number(k);
          const sc = Number(v);
          if (Number.isInteger(lvl) && lvl >= 1 && lvl <= 30 && Number.isFinite(sc) && sc >= 0 && sc <= 10) {
            levelScores[String(lvl)] = Math.round(sc);
          }
        }
      }
      const rawEarned: unknown[] = Array.isArray(req.body?.earnedCertificates)
        ? req.body.earnedCertificates
        : [];
      const earnedCertificates: number[] = Array.from(
        new Set<number>(
          rawEarned.filter(
            (n): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 6
          )
        )
      ).sort((a, b) => a - b);

      const safariStars = cleanInt(req.body?.safariStars, 0);
      const rawMastered: unknown[] = Array.isArray(req.body?.safariMastered)
        ? req.body.safariMastered
        : [];
      const safariMastered: string[] = Array.from(
        new Set<string>(
          rawMastered.filter(
            (s): s is string => typeof s === 'string' && s.length > 0 && s.length <= 16
          )
        )
      ).slice(0, 32);

      const saved = await saveQuizProgress(req.user!.uid, {
        studentName,
        levelScores,
        earnedCertificates,
        safariStars,
        safariMastered,
      });
      res.json(saved);
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to save quiz progress.' });
    }
  });

  app.post('/api/erp/quiz-attempts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const isMember = req.user!.role === 'member';
      const studentId = isMember
        ? null
        : req.user!.role === 'student'
          ? req.user!.studentId
          : cleanNullableInt(req.body?.studentId);

      let resolvedStudentName = req.user!.name || 'Guest Learner';
      if (!isMember) {
        if (!studentId) {
          res.status(400).json({ error: 'Student selection is required before saving a quiz attempt.' });
          return;
        }
        if (!(await canUserAccessStudent(req.user!, studentId))) {
          res.status(403).json({ error: 'Not authorized to record attempts for this student.' });
          return;
        }
        const student = await getStudentOwnerCheck(studentId);
        if (!student) {
          res.status(404).json({ error: 'Selected student not found.' });
          return;
        }
        resolvedStudentName = student.name;
      }

      const quizTitle = cleanStr(req.body?.quizTitle, 120) || 'Quran Quiz';
      const existingSame = isMember
        ? await db
            .select({ id: quizAttempts.id })
            .from(quizAttempts)
            .where(and(isNull(quizAttempts.studentId), eq(quizAttempts.userUid, req.user!.uid), eq(quizAttempts.quizTitle, quizTitle)))
        : await db
            .select({ id: quizAttempts.id })
            .from(quizAttempts)
            .where(and(eq(quizAttempts.studentId, studentId!), eq(quizAttempts.quizTitle, quizTitle)));

      const totalQuestions = Math.max(1, cleanInt(req.body?.totalQuestions, 10));
      const correctAnswers = Math.min(totalQuestions, cleanInt(req.body?.correctAnswers, 0));
      const incorrectAnswers = Math.max(0, totalQuestions - correctAnswers);
      const percentage = Math.round((correctAnswers / totalQuestions) * 100);
      const status = req.body?.status === 'incomplete' ? 'incomplete' : 'completed';
      const nowIso = new Date().toISOString();

      const [created] = await db
        .insert(quizAttempts)
        .values({
          studentId,
          userUid: req.user!.uid,
          studentName: resolvedStudentName,
          activityType: 'Quiz',
          quizTitle,
          category: cleanStr(req.body?.category, 80) || 'Quran Quiz',
          level: Math.max(1, cleanInt(req.body?.level, 1)),
          totalQuestions,
          correctAnswers,
          incorrectAnswers,
          percentage,
          durationSec: cleanInt(req.body?.durationSec, 0),
          attemptNumber: existingSame.length + 1,
          status,
          startedAt: cleanStr(req.body?.startedAt, 40) || nowIso,
          completedAt: status === 'completed' ? cleanStr(req.body?.completedAt, 40) || nowIso : '',
          playedAt: todayISO(),
        })
        .returning();
      broadcastSync(isMember ? 'owner_only' : 'all', req.user!.uid);
      res.json(created);
    } catch {
      res.status(500).json({ error: 'Failed to record quiz attempt.' });
    }
  });

  app.post('/api/erp/game-attempts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const isMember = req.user!.role === 'member';
      const studentId = isMember
        ? null
        : req.user!.role === 'student'
          ? req.user!.studentId
          : cleanNullableInt(req.body?.studentId);

      let resolvedStudentName = req.user!.name || 'Guest Learner';
      if (!isMember) {
        if (!studentId) {
          res.status(400).json({ error: 'Student selection is required before saving an activity.' });
          return;
        }
        if (!(await canUserAccessStudent(req.user!, studentId))) {
          res.status(403).json({ error: 'Not authorized to record activities for this student.' });
          return;
        }
        const student = await getStudentOwnerCheck(studentId);
        if (!student) {
          res.status(404).json({ error: 'Selected student not found.' });
          return;
        }
        resolvedStudentName = student.name;
      }

      const activityType = req.body?.activityType === 'Arabic Letters' ? 'Arabic Letters' : 'Game';
      const gameName = cleanStr(req.body?.gameName, 120) || 'Learning Game';
      const existingSame = isMember
        ? await db
            .select({ id: gameAttempts.id })
            .from(gameAttempts)
            .where(and(isNull(gameAttempts.studentId), eq(gameAttempts.userUid, req.user!.uid), eq(gameAttempts.gameName, gameName)))
        : await db
            .select({ id: gameAttempts.id })
            .from(gameAttempts)
            .where(and(eq(gameAttempts.studentId, studentId!), eq(gameAttempts.gameName, gameName)));

      const totalItems = cleanInt(req.body?.totalItems, 0);
      const correctItems = totalItems > 0 ? Math.min(totalItems, cleanInt(req.body?.correctItems, 0)) : cleanInt(req.body?.correctItems, 0);
      const explicitPct = req.body?.percentage;
      const percentage =
        typeof explicitPct === 'number' && Number.isFinite(explicitPct)
          ? Math.min(100, Math.max(0, Math.round(explicitPct)))
          : totalItems > 0
            ? Math.round((correctItems / totalItems) * 100)
            : 100;
      const status = req.body?.status === 'incomplete' ? 'incomplete' : 'completed';
      const nowIso = new Date().toISOString();

      const [created] = await db
        .insert(gameAttempts)
        .values({
          studentId,
          userUid: req.user!.uid,
          studentName: resolvedStudentName,
          activityType,
          gameName,
          category: cleanStr(req.body?.category, 80) || (activityType === 'Arabic Letters' ? 'Arabic Letters' : 'Islamic Games'),
          levelLabel: cleanStr(req.body?.levelLabel, 60),
          score: cleanInt(req.body?.score, 0),
          totalItems,
          correctItems,
          percentage,
          status,
          durationSec: cleanInt(req.body?.durationSec, 0),
          achievement: cleanStr(req.body?.achievement, 160),
          attemptNumber: existingSame.length + 1,
          startedAt: cleanStr(req.body?.startedAt, 40) || nowIso,
          completedAt: status === 'completed' ? cleanStr(req.body?.completedAt, 40) || nowIso : '',
          playedAt: todayISO(),
        })
        .returning();
      broadcastSync(isMember ? 'owner_only' : 'all', req.user!.uid);
      res.json(created);
    } catch {
      res.status(500).json({ error: 'Failed to record game session.' });
    }
  });

  app.post('/api/erp/arabic-letters/mastery', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.user!.role === 'member') {
        res.json({ ok: true, memberOnly: true });
        return;
      }
      const studentId =
        req.user!.role === 'student'
          ? req.user!.studentId
          : cleanNullableInt(req.body?.studentId);
      const letterChar = cleanStr(req.body?.letterChar, 12);
      const letterName = cleanStr(req.body?.letterName, 40);
      if (!studentId || !letterChar || !letterName) {
        res.status(400).json({ error: 'Student ID and Arabic letter details are required.' });
        return;
      }
      if (!(await canUserAccessStudent(req.user!, studentId))) {
        res.status(403).json({ error: 'Not authorized for this student.' });
        return;
      }
      const [existing] = await db
        .select()
        .from(arabicLetterMastery)
        .where(
          and(
            eq(arabicLetterMastery.studentId, studentId),
            eq(arabicLetterMastery.letterChar, letterChar)
          )
        )
        .limit(1);

      const nowIso = new Date().toISOString();
      const mastered = Boolean(req.body?.mastered) || Boolean(existing?.mastered);
      const starsEarned = Math.max(existing?.starsEarned ?? 0, cleanInt(req.body?.starsEarned, 1));
      const practiceCount = (existing?.practiceCount ?? 0) + 1;

      const [saved] = await db
        .insert(arabicLetterMastery)
        .values({
          studentId,
          letterChar,
          letterName,
          mastered,
          starsEarned,
          practiceCount,
          lastPracticedAt: nowIso,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [arabicLetterMastery.studentId, arabicLetterMastery.letterChar],
          set: {
            letterName,
            mastered,
            starsEarned,
            practiceCount,
            lastPracticedAt: nowIso,
            updatedAt: new Date(),
          },
        })
        .returning();

      broadcastSync('all', req.user!.uid);
      res.json(saved);
    } catch {
      res.status(500).json({ error: 'Failed to save Arabic letter mastery.' });
    }
  });

  app.patch('/api/erp/quiz-attempts/:id/reassign', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      const targetStudentId = cleanNullableInt(req.body?.targetStudentId);
      if (!id || !targetStudentId) {
        res.status(400).json({ error: 'Valid attempt ID and target student ID are required.' });
        return;
      }
      const [existing] = await db.select().from(quizAttempts).where(eq(quizAttempts.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Quiz attempt not found.' });
        return;
      }
      if (existing.studentId && !(await canUserAccessStudent(req.user!, existing.studentId))) {
        res.status(403).json({ error: 'Not authorized to modify this student record.' });
        return;
      }
      if (!(await canUserAccessStudent(req.user!, targetStudentId))) {
        res.status(403).json({ error: 'Not authorized for target student.' });
        return;
      }
      const targetStudent = await getStudentOwnerCheck(targetStudentId);
      if (!targetStudent) {
        res.status(404).json({ error: 'Target student not found.' });
        return;
      }
      const existingSame = await db
        .select({ id: quizAttempts.id })
        .from(quizAttempts)
        .where(and(eq(quizAttempts.studentId, targetStudentId), eq(quizAttempts.quizTitle, existing.quizTitle)));

      const [updated] = await db
        .update(quizAttempts)
        .set({
          studentId: targetStudent.id,
          studentName: targetStudent.name,
          reassignedFromStudentId: existing.studentId ?? null,
          attemptNumber: existingSame.length + 1,
        })
        .where(eq(quizAttempts.id, id))
        .returning();

      await logAudit(
        req.user!,
        'reassign_quiz_attempt',
        'quiz_attempt',
        id,
        `Reassigned ${existing.quizTitle} from #${existing.studentId ?? 'unassigned'} to #${targetStudent.id} (${targetStudent.name})`
      );
      broadcastSync('all', req.user!.uid);
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to reassign quiz attempt.' });
    }
  });

  app.patch('/api/erp/game-attempts/:id/reassign', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      const targetStudentId = cleanNullableInt(req.body?.targetStudentId);
      if (!id || !targetStudentId) {
        res.status(400).json({ error: 'Valid activity ID and target student ID are required.' });
        return;
      }
      const [existing] = await db.select().from(gameAttempts).where(eq(gameAttempts.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Activity attempt not found.' });
        return;
      }
      if (existing.studentId && !(await canUserAccessStudent(req.user!, existing.studentId))) {
        res.status(403).json({ error: 'Not authorized to modify this activity record.' });
        return;
      }
      if (!(await canUserAccessStudent(req.user!, targetStudentId))) {
        res.status(403).json({ error: 'Not authorized for target student.' });
        return;
      }
      const targetStudent = await getStudentOwnerCheck(targetStudentId);
      if (!targetStudent) {
        res.status(404).json({ error: 'Target student not found.' });
        return;
      }
      const existingSame = await db
        .select({ id: gameAttempts.id })
        .from(gameAttempts)
        .where(and(eq(gameAttempts.studentId, targetStudentId), eq(gameAttempts.gameName, existing.gameName)));

      const [updated] = await db
        .update(gameAttempts)
        .set({
          studentId: targetStudent.id,
          studentName: targetStudent.name,
          reassignedFromStudentId: existing.studentId ?? null,
          attemptNumber: existingSame.length + 1,
        })
        .where(eq(gameAttempts.id, id))
        .returning();

      await logAudit(
        req.user!,
        'reassign_game_attempt',
        'game_attempt',
        id,
        `Reassigned ${existing.gameName} (${existing.activityType}) from #${existing.studentId ?? 'unassigned'} to #${targetStudent.id} (${targetStudent.name})`
      );
      broadcastSync('all', req.user!.uid);
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to reassign activity attempt.' });
    }
  });

  // Admin Contact Messages Management (PostgreSQL mirror alongside Firestore)
  app.get('/api/erp/contact-messages', requireAuth, requireOwner, async (_req, res) => {
    try {
      const pool = createPool();
      const result = await pool.query(
        `SELECT id, firestore_id, name, email, message, status, source, created_at, updated_at
         FROM contact_messages_log
         ORDER BY created_at DESC
         LIMIT 250`
      );
      res.json({
        messages: result.rows.map((r) => ({
          id: r.id,
          firestoreId: r.firestore_id || '',
          name: r.name,
          email: r.email,
          message: r.message,
          status: r.status === 'read' ? 'read' : 'unread',
          source: r.source || 'public_home',
          createdAt: r.created_at ? new Date(r.created_at).toISOString() : '',
          updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : '',
        })),
      });
    } catch (error) {
      console.error('List contact messages error:', error);
      res.status(500).json({ error: 'Failed to load contact messages.' });
    }
  });

  app.patch('/api/erp/contact-messages/:id', requireAuth, requireOwner, async (req, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      const status = req.body?.status === 'read' ? 'read' : 'unread';
      if (!id) {
        res.status(400).json({ error: 'Invalid message ID.' });
        return;
      }
      const pool = createPool();
      await pool.query(
        `UPDATE contact_messages_log SET status = $1, updated_at = NOW() WHERE id = $2`,
        [status, id]
      );
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to update message status.' });
    }
  });

  app.delete('/api/erp/contact-messages/:id', requireAuth, requireOwner, async (req, res) => {
    try {
      const id = cleanNullableInt(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid message ID.' });
        return;
      }
      const pool = createPool();
      await pool.query(`DELETE FROM contact_messages_log WHERE id = $1`, [id]);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete contact message.' });
    }
  });

  // Admin Registered Firebase Users Auto-Sync List (zero manual email entry)
  app.get('/api/erp/registered-users', requireAuth, requireOwner, async (_req, res) => {
    try {
      const pool = createPool();
      const result = await pool.query(`
        SELECT
          COALESCE(f.uid, p.uid) AS uid,
          COALESCE(NULLIF(f.name, ''), SPLIT_PART(p.email, '@', 1)) AS name,
          COALESCE(NULLIF(f.email, ''), p.email) AS email,
          COALESCE(f.photo_url, '') AS photo_url,
          COALESCE(f.provider_id, 'google.com') AS provider_id,
          COALESCE(f.role, p.role, 'member') AS role,
          COALESCE(f.email_verified, TRUE) AS email_verified,
          COALESCE(f.created_at, p.created_at) AS created_at,
          COALESCE(f.last_sign_in_at, p.created_at) AS last_sign_in_at
        FROM profiles p
        FULL OUTER JOIN firebase_users_directory f ON p.uid = f.uid
        WHERE COALESCE(NULLIF(f.email, ''), p.email) <> ''
        ORDER BY COALESCE(f.last_sign_in_at, p.created_at) DESC NULLS LAST
        LIMIT 300
      `);
      res.json({
        users: result.rows.map((r) => ({
          uid: r.uid,
          name: r.name || 'Student',
          email: r.email,
          photoURL: r.photo_url || '',
          providerId: r.provider_id || 'google.com',
          role: r.role || 'member',
          emailVerified: Boolean(r.email_verified),
          createdAt: r.created_at ? new Date(r.created_at).toISOString() : '',
          lastSignInAt: r.last_sign_in_at ? new Date(r.last_sign_in_at).toISOString() : '',
        })),
      });
    } catch (error) {
      console.error('List registered users error:', error);
      res.status(500).json({ error: 'Failed to fetch registered users.' });
    }
  });

  // WordPress-style CMS Content & Media Endpoints
  app.get('/api/cms', async (_req, res) => {
    try {
      const pool = createPool();
      const [blocksRes, coursesRes] = await Promise.all([
        pool.query(`SELECT block_id, kind, value, link_url, color, image_url, updated_by, updated_at FROM cms_blocks`),
        pool.query(`SELECT course_id, title, badge, duration, description, features_json, image_url, cta_label, cta_url, accent_color, sort_order, visible, updated_at FROM cms_courses_cfg ORDER BY sort_order ASC`),
      ]);
      res.json({
        blocks: blocksRes.rows.map((b) => ({
          blockId: b.block_id,
          kind: b.kind,
          value: b.value,
          linkUrl: b.link_url,
          color: b.color,
          imageUrl: b.image_url,
          updatedBy: b.updated_by,
          updatedAt: b.updated_at ? new Date(b.updated_at).toISOString() : '',
        })),
        courses: coursesRes.rows.map((c) => {
          let features: string[] = [];
          try {
            const parsed = JSON.parse(c.features_json || '[]');
            if (Array.isArray(parsed)) features = parsed.map(String).slice(0, 8);
          } catch {
            features = [];
          }
          return {
            courseId: c.course_id,
            title: c.title,
            badge: c.badge || '',
            duration: c.duration || '',
            description: c.description || '',
            features,
            imageUrl: c.image_url || '',
            ctaLabel: c.cta_label || 'Enroll Now',
            ctaUrl: c.cta_url || '#registration',
            accentColor: c.accent_color || '#0b1b3d',
            sortOrder: Number(c.sort_order) || 0,
            visible: Boolean(c.visible),
            updatedAt: c.updated_at ? new Date(c.updated_at).toISOString() : '',
          };
        }),
      });
    } catch (error) {
      console.error('CMS fetch error:', error);
      res.status(500).json({ error: 'Failed to load website CMS data.' });
    }
  });

  app.put('/api/cms/blocks/:blockId', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const blockId = cleanStr(req.params.blockId, 64);
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(blockId)) {
        res.status(400).json({ error: 'Invalid CMS block ID.' });
        return;
      }
      const kindRaw = cleanStr(req.body?.kind, 20);
      const kind = ['text', 'button', 'color', 'image', 'section'].includes(kindRaw) ? kindRaw : 'text';
      const value = cleanStr(req.body?.value, 2500);
      const linkUrl = sanitizeSafeHref(req.body?.linkUrl);
      const colorRaw = cleanStr(req.body?.color, 16);
      const color = /^$|^#[0-9a-fA-F]{6}$/.test(colorRaw) ? colorRaw : '';
      const imageUrlRaw = cleanStr(req.body?.imageUrl, 600);
      const imageUrl = sanitizeSafeHref(imageUrlRaw);
      const updatedBy = cleanStr(req.user?.email || req.user?.name || 'Admin', 140);

      const pool = createPool();
      await pool.query(
        `INSERT INTO cms_blocks (block_id, kind, value, link_url, color, image_url, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
         ON CONFLICT (block_id) DO UPDATE SET
           kind = EXCLUDED.kind,
           value = EXCLUDED.value,
           link_url = EXCLUDED.link_url,
           color = EXCLUDED.color,
           image_url = EXCLUDED.image_url,
           updated_by = EXCLUDED.updated_by,
           updated_at = NOW()`,
        [blockId, kind, value, linkUrl, color, imageUrl, updatedBy]
      );
      await logAudit(req.user!, 'cms_update_block', 'cms_block', blockId, `${kind}: ${value.slice(0, 80)}`);
      res.json({
        blockId,
        kind,
        value,
        linkUrl,
        color,
        imageUrl,
        updatedBy,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('CMS block update error:', error);
      res.status(500).json({ error: 'Failed to save CMS block.' });
    }
  });

  app.delete('/api/cms/blocks/:blockId', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const blockId = cleanStr(req.params.blockId, 64);
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(blockId)) {
        res.status(400).json({ error: 'Invalid CMS block ID.' });
        return;
      }
      const pool = createPool();
      await pool.query(`DELETE FROM cms_blocks WHERE block_id = $1`, [blockId]);
      await logAudit(req.user!, 'cms_reset_block', 'cms_block', blockId, 'Reset to default');
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to reset CMS block.' });
    }
  });

  app.put('/api/cms/courses/:courseId', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const courseId = cleanStr(req.params.courseId, 64);
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(courseId)) {
        res.status(400).json({ error: 'Invalid course ID.' });
        return;
      }
      const title = cleanStr(req.body?.title, 120);
      const badge = cleanStr(req.body?.badge, 60);
      const duration = cleanStr(req.body?.duration, 60);
      const description = cleanStr(req.body?.description, 600);
      if (title.length < 2 || description.length < 4) {
        res.status(400).json({ error: 'Course title and description are required.' });
        return;
      }
      const features = Array.isArray(req.body?.features)
        ? req.body.features.map((f: unknown) => cleanStr(f, 120)).filter(Boolean).slice(0, 8)
        : [];
      const imageUrl = sanitizeSafeHref(req.body?.imageUrl);
      const ctaLabel = cleanStr(req.body?.ctaLabel, 40) || 'Enroll Now';
      const ctaUrl = sanitizeSafeHref(req.body?.ctaUrl) || '#registration';
      const accentRaw = cleanStr(req.body?.accentColor, 16);
      const accentColor = /^$|^#[0-9a-fA-F]{6}$/.test(accentRaw) ? accentRaw : '#0b1b3d';
      const sortOrder = cleanInt(req.body?.sortOrder, 0);
      const visible = req.body?.visible !== false;

      const pool = createPool();
      await pool.query(
        `INSERT INTO cms_courses_cfg (course_id, title, badge, duration, description, features_json, image_url, cta_label, cta_url, accent_color, sort_order, visible, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
         ON CONFLICT (course_id) DO UPDATE SET
           title = EXCLUDED.title,
           badge = EXCLUDED.badge,
           duration = EXCLUDED.duration,
           description = EXCLUDED.description,
           features_json = EXCLUDED.features_json,
           image_url = EXCLUDED.image_url,
           cta_label = EXCLUDED.cta_label,
           cta_url = EXCLUDED.cta_url,
           accent_color = EXCLUDED.accent_color,
           sort_order = EXCLUDED.sort_order,
           visible = EXCLUDED.visible,
           updated_at = NOW()`,
        [
          courseId,
          title,
          badge,
          duration,
          description,
          JSON.stringify(features),
          imageUrl,
          ctaLabel,
          ctaUrl,
          accentColor,
          sortOrder,
          visible,
        ]
      );
      await logAudit(req.user!, 'cms_update_course', 'cms_course', courseId, title);
      res.json({
        courseId,
        title,
        badge,
        duration,
        description,
        features,
        imageUrl,
        ctaLabel,
        ctaUrl,
        accentColor,
        sortOrder,
        visible,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('CMS course save error:', error);
      res.status(500).json({ error: 'Failed to save course.' });
    }
  });

  app.delete('/api/cms/courses/:courseId', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const courseId = cleanStr(req.params.courseId, 64);
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(courseId)) {
        res.status(400).json({ error: 'Invalid course ID.' });
        return;
      }
      const pool = createPool();
      await pool.query(`DELETE FROM cms_courses_cfg WHERE course_id = $1`, [courseId]);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete course override.' });
    }
  });

  app.post('/api/cms/media', requireAuth, requireOwner, async (req: AuthRequest, res) => {
    try {
      const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
      const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Upload a valid PNG, JPG, or WEBP image.' });
        return;
      }
      const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
      const base64Body = match[2];
      if (base64Body.length > 1400000) {
        res.status(400).json({ error: 'Image is too large (max ~1 MB after compression).' });
        return;
      }
      const assetId = `cms_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`;
      const pool = createPool();
      await pool.query(
        `INSERT INTO cms_media_assets (id, mime_type, data_base64, uploaded_by) VALUES ($1, $2, $3, $4)`,
        [assetId, mimeType, base64Body, cleanStr(req.user?.email || req.user?.name || 'Admin', 140)]
      );
      res.status(201).json({ id: assetId, url: `/api/cms/media/${assetId}` });
    } catch (error) {
      console.error('CMS media upload error:', error);
      res.status(500).json({ error: 'Failed to upload image.' });
    }
  });

  app.get('/api/cms/media/:id', async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 80);
      if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
        res.status(400).end();
        return;
      }
      const pool = createPool();
      const result = await pool.query(
        `SELECT mime_type, data_base64 FROM cms_media_assets WHERE id = $1 LIMIT 1`,
        [id]
      );
      if (!result.rows[0]) {
        res.status(404).end();
        return;
      }
      const buf = Buffer.from(result.rows[0].data_base64, 'base64');
      res.setHeader('Content-Type', result.rows[0].mime_type);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(buf);
    } catch {
      res.status(500).end();
    }
  });

  // Unmatched /api/* routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);

  server.on('upgrade', async (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (url.pathname !== '/ws') return;
    const { user } = await verifySessionFromTokenOrCookie(undefined, request.headers.cookie);
    wss.handleUpgrade(request, socket, head, (ws: AuthedSocket) => {
      ws.user = user || undefined;
      ws.isAlive = true;
      clients.add(ws);
      if (ws.user) broadcastPeerCount();
      wss.emit('connection', ws, request);
    });
  });

  wss.on('connection', (ws: AuthedSocket) => {
    ws.on('pong', () => {
      ws.isAlive = true;
    });
    ws.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg?.type === 'AUTH' && typeof msg.token === 'string') {
          const { user } = await verifySessionFromTokenOrCookie(`Bearer ${msg.token}`, undefined);
          if (user) {
            ws.user = user;
            broadcastPeerCount();
          }
        }
      } catch {
        // ignore
      }
    });
    ws.on('close', () => {
      clients.delete(ws);
      broadcastPeerCount();
    });
  });

  const heartbeat = setInterval(() => {
    for (const ws of clients) {
      if (ws.isAlive === false) {
        clients.delete(ws);
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);

  server.on('close', () => clearInterval(heartbeat));

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Ahlul Quran Academy server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
