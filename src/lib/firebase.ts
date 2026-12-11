import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const storage = getStorage(app);

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export const CONTACT_LIMITS = {
  NAME_MAX: 80,
  EMAIL_MAX: 140,
  MESSAGE_MAX: 2000,
  SOURCE_MAX: 40,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
};

export interface FirestoreContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  status: 'unread' | 'read';
  source: string;
  readByUid?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FirestoreRegisteredUser {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  providerId: string;
  role: 'member' | 'student' | 'owner';
  emailVerified: boolean;
  createdAt: string;
  lastSignInAt: string;
}

function toIsoDate(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  return '';
}

export async function saveContactMessageToFirestore(input: {
  name: string;
  email: string;
  message: string;
  source?: string;
}): Promise<string> {
  const safeName = input.name.trim().slice(0, CONTACT_LIMITS.NAME_MAX);
  const safeEmail = input.email.trim().toLowerCase().slice(0, CONTACT_LIMITS.EMAIL_MAX);
  const safeMessage = input.message.trim().slice(0, CONTACT_LIMITS.MESSAGE_MAX);
  const safeSource = (input.source || 'public_home').trim().slice(0, CONTACT_LIMITS.SOURCE_MAX);

  if (safeName.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (!CONTACT_LIMITS.EMAIL_REGEX.test(safeEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (safeMessage.length < 3) {
    throw new Error('Please write a message (at least 3 characters).');
  }

  const msgRef = doc(collection(db, 'contact_messages'));
  const path = `contact_messages/${msgRef.id}`;
  try {
    await setDoc(msgRef, {
      name: safeName,
      email: safeEmail,
      message: safeMessage,
      status: 'unread',
      source: safeSource,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return msgRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listContactMessagesFromFirestore(): Promise<FirestoreContactMessage[]> {
  const path = 'contact_messages';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        email: String(data.email || ''),
        message: String(data.message || ''),
        status: data.status === 'read' ? 'read' : 'unread',
        source: String(data.source || 'public_home'),
        readByUid: data.readByUid ? String(data.readByUid) : undefined,
        createdAt: toIsoDate(data.createdAt),
        updatedAt: toIsoDate(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateContactMessageStatusInFirestore(
  messageId: string,
  status: 'read' | 'unread'
): Promise<void> {
  const path = `contact_messages/${messageId}`;
  try {
    await updateDoc(doc(db, 'contact_messages', messageId), {
      status,
      readByUid: auth.currentUser?.uid || '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteContactMessageFromFirestore(messageId: string): Promise<void> {
  const path = `contact_messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'contact_messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncRegisteredUserToFirestore(
  fbUser: User,
  role: 'member' | 'student' | 'owner' = 'member'
): Promise<void> {
  if (!fbUser?.uid || !fbUser.email || !fbUser.emailVerified) return;
  const uid = fbUser.uid.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  if (uid.length < 4) return;
  const path = `registered_users/${uid}`;
  const docRef = doc(db, 'registered_users', uid);

  const safeName = (fbUser.displayName || fbUser.email.split('@')[0] || 'Student').trim().slice(0, 120);
  const safeEmail = fbUser.email.trim().toLowerCase().slice(0, 140);
  const safePhoto = (fbUser.photoURL || '').slice(0, 600);
  const providerId = (fbUser.providerData?.[0]?.providerId || 'google.com').slice(0, 64);

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        uid,
        name: safeName,
        email: safeEmail,
        photoURL: safePhoto,
        providerId,
        role: role === 'owner' && safeEmail === 'info.ahlulquranacademy@gmail.com' ? 'owner' : 'member',
        emailVerified: Boolean(fbUser.emailVerified),
        createdAt: serverTimestamp(),
        lastSignInAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        name: safeName,
        photoURL: safePhoto,
        emailVerified: Boolean(fbUser.emailVerified),
        lastSignInAt: serverTimestamp(),
      });
    }
  } catch (error) {
    // Non-fatal during login if user rules deny non-verified or transient offline error; still log structured info
    console.warn('Registered user Firestore sync skipped:', error instanceof Error ? error.message : String(error));
  }
}

export async function listRegisteredUsersFromFirestore(): Promise<FirestoreRegisteredUser[]> {
  const path = 'registered_users';
  try {
    const q = query(collection(db, path), orderBy('lastSignInAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        name: String(data.name || ''),
        email: String(data.email || ''),
        photoURL: String(data.photoURL || ''),
        providerId: String(data.providerId || 'google.com'),
        role: data.role === 'owner' || data.role === 'student' ? data.role : 'member',
        emailVerified: Boolean(data.emailVerified),
        createdAt: toIsoDate(data.createdAt),
        lastSignInAt: toIsoDate(data.lastSignInAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
