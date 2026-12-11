import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { authCredentials, parents, parentStudents, profiles, students, teachers } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

export type UserRole = 'owner' | 'teacher' | 'parent' | 'student' | 'member';

export interface SessionUser {
  uid: string;
  role: UserRole;
  teacherId: number | null;
  parentId: number | null;
  studentId: number | null;
  name: string;
  email: string;
  authSource: 'password' | 'firebase';
}

export interface AuthRequest extends Request {
  user?: SessionUser;
}

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
function getSessionSecret(): string {
  return process.env.SESSION_SECRET || EPHEMERAL_SECRET;
}

export const SESSION_COOKIE_NAME = 'aqa_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function getOwnerEmail(): string {
  return (process.env.OWNER_EMAIL || 'info.ahlulquranacademy@gmail.com').trim().toLowerCase();
}

export async function hashPassword(password: string, existingSalt?: string): Promise<{ salt: string; hash: string }> {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, buf) => {
      if (err) reject(err);
      else resolve(buf);
    });
  });
  return { salt, hash: derived.toString('hex') };
}

export async function verifyPassword(password: string, salt: string, expectedHash: string): Promise<boolean> {
  const { hash } = await hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

interface SignedPayload {
  uid: string;
  role: UserRole;
  teacherId: number | null;
  parentId: number | null;
  studentId: number | null;
  name: string;
  email: string;
  authSource?: 'password' | 'firebase';
  exp: number;
}

export function signSessionToken(user: Omit<SessionUser, 'authSource'> & { authSource?: 'password' | 'firebase' }): string {
  const payload: SignedPayload = {
    uid: user.uid,
    role: user.role,
    teacherId: user.teacherId,
    parentId: user.parentId,
    studentId: user.studentId,
    name: user.name,
    email: user.email,
    authSource: user.authSource || 'password',
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedPayload;
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    if (
      payload.role !== 'owner' &&
      payload.role !== 'teacher' &&
      payload.role !== 'parent' &&
      payload.role !== 'student' &&
      payload.role !== 'member'
    ) {
      return null;
    }

    return {
      uid: payload.uid,
      role: payload.role,
      teacherId: payload.teacherId ?? null,
      parentId: payload.parentId ?? null,
      studentId: payload.studentId ?? null,
      name: payload.name || payload.role.toUpperCase(),
      email: payload.email || '',
      authSource: payload.authSource === 'firebase' ? 'firebase' : 'password',
    };
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
  });
}

export interface FirebaseResolvedDetails {
  user: SessionUser;
  photoURL: string;
  providerId: string;
  emailVerified: boolean;
}

/**
 * Resolves Google / Firebase sign-in.
 * Only allows Owner promotion when portal === 'owner' and email matches verified getOwnerEmail().
 * Otherwise assigns strictly Outside Member (`role: 'member'`), never creating ERP student rows.
 */
export async function resolveFirebaseSignIn(
  idToken: string,
  portal: 'member' | 'student' | 'owner' = 'member'
): Promise<FirebaseResolvedDetails | null> {
  const decoded = await adminAuth.verifyIdToken(idToken);
  const email = (decoded.email || '').trim().toLowerCase();
  const uid = decoded.uid;
  const emailVerified = decoded.email_verified !== false;

  if (!email || !emailVerified) {
    return null;
  }

  const isOwnerEmail = email === getOwnerEmail();
  if (portal === 'owner' && !isOwnerEmail) {
    return null;
  }

  const assignedRole: UserRole = portal === 'owner' && isOwnerEmail ? 'owner' : 'member';
  const rawName = typeof decoded.name === 'string' ? decoded.name.trim().slice(0, 120) : '';
  const fallbackName = email.split('@')[0].replace(/[._-]+/g, ' ').trim().slice(0, 80) || 'Member';
  const displayName = rawName || fallbackName;
  const photoURL = typeof decoded.picture === 'string' ? decoded.picture.trim().slice(0, 600) : '';
  const providerId = String(decoded.firebase?.sign_in_provider || 'google.com').slice(0, 64);

  await db
    .insert(profiles)
    .values({
      uid,
      email,
      role: assignedRole,
      studentId: null,
      teacherId: null,
      parentId: null,
    })
    .onConflictDoUpdate({
      target: profiles.uid,
      set: {
        email,
        role: assignedRole,
        studentId: null,
        teacherId: null,
        parentId: null,
      },
    });

  return {
    user: {
      uid,
      role: assignedRole,
      teacherId: null,
      parentId: null,
      studentId: null,
      name: displayName,
      email,
      authSource: 'firebase',
    },
    photoURL,
    providerId,
    emailVerified,
  };
}

export async function resolveMemberFirebaseUser(idToken: string): Promise<SessionUser | null> {
  const resolved = await resolveFirebaseSignIn(idToken, 'member');
  return resolved ? resolved.user : null;
}

export async function resolveStudentFirebaseUser(idToken: string): Promise<SessionUser | null> {
  return resolveMemberFirebaseUser(idToken);
}

export async function resolveFirebaseUser(idToken: string): Promise<SessionUser | null> {
  return resolveMemberFirebaseUser(idToken);
}

export async function isOwnerPasswordConfigured(): Promise<boolean> {
  if (process.env.OWNER_PASSCODE && process.env.OWNER_PASSCODE.trim().length > 0) {
    return true;
  }
  const [row] = await db
    .select({ id: authCredentials.id })
    .from(authCredentials)
    .where(eq(authCredentials.id, 'owner'))
    .limit(1);
  return !!row;
}

export async function verifySessionFromTokenOrCookie(
  authHeader: string | undefined,
  cookieHeader: string | undefined
): Promise<{ user: SessionUser | null; viaCookie: boolean }> {
  const validateActiveUser = async (sessionUser: SessionUser): Promise<SessionUser | null> => {
    if (sessionUser.role === 'teacher' && sessionUser.teacherId) {
      const [t] = await db.select({ id: teachers.id, status: teachers.status }).from(teachers).where(eq(teachers.id, sessionUser.teacherId)).limit(1);
      if (!t || t.status === 'inactive') return null;
    }
    if (sessionUser.role === 'parent' && sessionUser.parentId) {
      const [p] = await db.select({ id: parents.id }).from(parents).where(eq(parents.id, sessionUser.parentId)).limit(1);
      if (!p) return null;
    }
    if (sessionUser.role === 'student' && sessionUser.studentId) {
      const [s] = await db.select({ id: students.id, status: students.status }).from(students).where(eq(students.id, sessionUser.studentId)).limit(1);
      if (!s || s.status !== 'active') return null;
    }
    return sessionUser;
  };

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    const sessionUser = verifySessionToken(token);
    if (sessionUser) {
      const valid = await validateActiveUser(sessionUser);
      return { user: valid, viaCookie: false };
    }
    try {
      const fbUser = await resolveStudentFirebaseUser(token);
      if (fbUser) return { user: fbUser, viaCookie: false };
    } catch {
      return { user: null, viaCookie: false };
    }
    return { user: null, viaCookie: false };
  }

  const cookies = parseCookieHeader(cookieHeader);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    const sessionUser = verifySessionToken(cookieToken);
    if (sessionUser) {
      const valid = await validateActiveUser(sessionUser);
      return { user: valid, viaCookie: true };
    }
  }

  return { user: null, viaCookie: false };
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { user, viaCookie } = await verifySessionFromTokenOrCookie(
      req.headers.authorization,
      req.headers.cookie
    );

    if (!user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase());
    if (viaCookie && isMutation) {
      const xrw = req.headers['x-requested-with'];
      const origin = req.headers.origin;
      const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
      let originOk = true;
      if (origin && host) {
        try {
          originOk = new URL(origin).host === host;
        } catch {
          originOk = false;
        }
      }
      if (xrw !== 'XMLHttpRequest' || !originOk) {
        res.status(403).json({ error: 'CSRF validation failed' });
        return;
      }
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    res.status(401).json({ error: 'Unauthorized' });
  }
};

export const requireOwner = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'owner') {
    res.status(403).json({ error: 'Owner access required' });
    return;
  }
  next();
};

export const requireStaff = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || (req.user.role !== 'owner' && req.user.role !== 'teacher')) {
    res.status(403).json({ error: 'Staff access required' });
    return;
  }
  next();
};

export async function findTeacherByName(name: string) {
  const normalized = name.trim().toLowerCase();
  const [teacher] = await db
    .select()
    .from(teachers)
    .where(sql`LOWER(TRIM(${teachers.name})) = ${normalized}`)
    .limit(1);
  return teacher || null;
}

export async function findParentByIdentifier(identifier: string) {
  const normalized = identifier.trim().toLowerCase();
  const [parent] = await db
    .select()
    .from(parents)
    .where(sql`LOWER(TRIM(${parents.email})) = ${normalized} OR LOWER(TRIM(${parents.name})) = ${normalized}`)
    .limit(1);
  return parent || null;
}

export async function findStudentByIdentifier(identifier: string) {
  const normalized = identifier.trim().toLowerCase();
  const [stu] = await db
    .select()
    .from(students)
    .where(sql`LOWER(TRIM(${students.studentCode})) = ${normalized} OR LOWER(TRIM(${students.name})) = ${normalized}`)
    .limit(1);
  return stu || null;
}
