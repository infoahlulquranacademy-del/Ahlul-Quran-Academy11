import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { apiFetch } from './api.ts';
import { auth, db } from './firebase.ts';
import type { SessionUser } from '../types.ts';

export type CmsBlockKind = 'text' | 'button' | 'color' | 'image' | 'section';

export interface CmsBlockRecord {
  blockId: string;
  kind: CmsBlockKind;
  value: string;
  linkUrl?: string;
  color?: string;
  imageUrl?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface CmsCourseItem {
  courseId: string;
  title: string;
  badge: string;
  duration: string;
  description: string;
  features: string[];
  imageUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  accentColor: string;
  sortOrder: number;
  visible: boolean;
}

export interface CmsEditorTarget {
  targetType: 'block' | 'course';
  blockId: string;
  label: string;
  kind: CmsBlockKind;
  defaultValue: string;
  defaultLinkUrl?: string;
  defaultColor?: string;
  defaultImageUrl?: string;
  defaultCourse?: CmsCourseItem;
}

export function sanitizeCmsHref(raw: string | undefined | null): string {
  const trimmed = (raw || '').trim().slice(0, 500);
  if (!trimmed) return '';
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

export function isValidHexColor(raw: string | undefined | null): boolean {
  if (!raw) return true;
  return /^#[0-9a-fA-F]{6}$/.test(raw.trim());
}

function isVerifiedFirebaseAdmin(): boolean {
  const u = auth.currentUser;
  return Boolean(
    u && u.emailVerified && u.email?.toLowerCase() === 'info.ahlulquranacademy@gmail.com'
  );
}

async function compressImageToDataUrl(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
    throw new Error('Please upload a PNG, JPG, or WEBP image.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Image file must be under 12 MB.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file.'));
    el.src = dataUrl;
  });

  const maxDim = 1440;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const scale = maxDim / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/webp', 0.86);
}

interface CmsContextValue {
  loaded: boolean;
  isAdmin: boolean;
  ctrlHeld: boolean;
  visualEditMode: boolean;
  setVisualEditMode: (v: boolean) => void;
  blocks: Record<string, CmsBlockRecord>;
  courses: Record<string, CmsCourseItem>;
  activeTarget: CmsEditorTarget | null;
  openEditor: (target: CmsEditorTarget) => void;
  closeEditor: () => void;
  getText: (blockId: string, fallback: string) => string;
  getButton: (
    blockId: string,
    fallbackLabel: string,
    fallbackUrl: string,
    fallbackColor?: string
  ) => { label: string; url: string; color: string };
  getImage: (blockId: string, fallbackUrl: string) => string;
  getColor: (blockId: string, fallbackColor: string) => string;
  saveBlock: (input: {
    blockId: string;
    kind: CmsBlockKind;
    value: string;
    linkUrl?: string;
    color?: string;
    imageUrl?: string;
  }) => Promise<void>;
  resetBlock: (blockId: string) => Promise<void>;
  saveCourse: (course: CmsCourseItem) => Promise<void>;
  resetCourse: (courseId: string) => Promise<void>;
  uploadImageAsset: (file: File) => Promise<string>;
  refreshCms: () => Promise<void>;
}

const CmsContext = createContext<CmsContextValue | null>(null);

export const CmsProvider: React.FC<{
  user: SessionUser | null;
  onNotify?: (msg: string) => void;
  children: React.ReactNode;
}> = ({ user, onNotify, children }) => {
  const isAdmin = user?.role === 'owner';
  const [loaded, setLoaded] = useState(false);
  const [ctrlHeld, setCtrlHeld] = useState(false);
  const [visualEditMode, setVisualEditMode] = useState(false);
  const [blocks, setBlocks] = useState<Record<string, CmsBlockRecord>>({});
  const [courses, setCourses] = useState<Record<string, CmsCourseItem>>({});
  const [activeTarget, setActiveTarget] = useState<CmsEditorTarget | null>(null);

  const refreshCms = useCallback(async () => {
    const nextBlocks: Record<string, CmsBlockRecord> = {};
    const nextCourses: Record<string, CmsCourseItem> = {};

    try {
      const apiData = await apiFetch<{ blocks: CmsBlockRecord[]; courses: CmsCourseItem[] }>(
        '/api/cms'
      );
      for (const b of apiData.blocks || []) {
        if (b?.blockId) nextBlocks[b.blockId] = b;
      }
      for (const c of apiData.courses || []) {
        if (c?.courseId) nextCourses[c.courseId] = c;
      }
    } catch {
      // Fall back cleanly to Firestore / defaults
    }

    try {
      const [fsBlocks, fsCourses] = await Promise.all([
        getDocs(query(collection(db, 'cms_content'), limit(200))),
        getDocs(query(collection(db, 'cms_courses'), limit(60))),
      ]);
      for (const d of fsBlocks.docs) {
        const data = d.data();
        const blockId = String(data.blockId || d.id);
        if (!nextBlocks[blockId]) {
          nextBlocks[blockId] = {
            blockId,
            kind: (data.kind as CmsBlockKind) || 'text',
            value: String(data.value || ''),
            linkUrl: data.linkUrl ? String(data.linkUrl) : undefined,
            color: data.color ? String(data.color) : undefined,
            imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
            updatedBy: data.updatedBy ? String(data.updatedBy) : undefined,
          };
        }
      }
      for (const d of fsCourses.docs) {
        const data = d.data();
        const courseId = String(data.courseId || d.id);
        if (!nextCourses[courseId]) {
          nextCourses[courseId] = {
            courseId,
            title: String(data.title || ''),
            badge: String(data.badge || ''),
            duration: String(data.duration || ''),
            description: String(data.description || ''),
            features: Array.isArray(data.features) ? data.features.map(String) : [],
            imageUrl: String(data.imageUrl || ''),
            ctaLabel: String(data.ctaLabel || 'Enroll Now'),
            ctaUrl: String(data.ctaUrl || '#registration'),
            accentColor: String(data.accentColor || '#0b1b3d'),
            sortOrder: Number(data.sortOrder) || 0,
            visible: data.visible !== false,
          };
        }
      }
    } catch {
      // Ignore offline/initial empty read
    }

    setBlocks(nextBlocks);
    setCourses(nextCourses);
    setLoaded(true);
  }, []);

  useEffect(() => {
    void refreshCms();
  }, [refreshCms]);

  useEffect(() => {
    if (!isAdmin) {
      setCtrlHeld(false);
      setVisualEditMode(false);
      setActiveTarget(null);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Control' || e.ctrlKey) {
        setCtrlHeld(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control' || !e.ctrlKey) {
        setCtrlHeld(false);
      }
    };
    const onBlur = () => setCtrlHeld(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [isAdmin]);

  const openEditor = useCallback(
    (target: CmsEditorTarget) => {
      if (!isAdmin) return;
      setActiveTarget(target);
    },
    [isAdmin]
  );

  const closeEditor = useCallback(() => {
    setActiveTarget(null);
  }, []);

  const getText = useCallback(
    (blockId: string, fallback: string) => {
      const b = blocks[blockId];
      if (!b || !b.value) return fallback;
      return b.value;
    },
    [blocks]
  );

  const getButton = useCallback(
    (blockId: string, fallbackLabel: string, fallbackUrl: string, fallbackColor = '') => {
      const b = blocks[blockId];
      if (!b) return { label: fallbackLabel, url: fallbackUrl, color: fallbackColor };
      const safeUrl = sanitizeCmsHref(b.linkUrl) || fallbackUrl;
      return {
        label: b.value || fallbackLabel,
        url: safeUrl,
        color: isValidHexColor(b.color) && b.color ? b.color : fallbackColor,
      };
    },
    [blocks]
  );

  const getImage = useCallback(
    (blockId: string, fallbackUrl: string) => {
      const b = blocks[blockId];
      if (!b || !b.imageUrl) return fallbackUrl;
      return sanitizeCmsHref(b.imageUrl) || fallbackUrl;
    },
    [blocks]
  );

  const getColor = useCallback(
    (blockId: string, fallbackColor: string) => {
      const b = blocks[blockId];
      if (!b || !b.color || !isValidHexColor(b.color)) return fallbackColor;
      return b.color;
    },
    [blocks]
  );

  const saveBlock = useCallback(
    async (input: {
      blockId: string;
      kind: CmsBlockKind;
      value: string;
      linkUrl?: string;
      color?: string;
      imageUrl?: string;
    }) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const cleanId = input.blockId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      const safeLink = sanitizeCmsHref(input.linkUrl);
      const safeColor = isValidHexColor(input.color) ? (input.color || '').trim() : '';
      const safeImage = sanitizeCmsHref(input.imageUrl);

      const saved = await apiFetch<CmsBlockRecord>(`/api/cms/blocks/${cleanId}`, {
        method: 'PUT',
        body: JSON.stringify({
          kind: input.kind,
          value: input.value.slice(0, 2500),
          linkUrl: safeLink,
          color: safeColor,
          imageUrl: safeImage,
        }),
      });

      if (isVerifiedFirebaseAdmin()) {
        try {
          await setDoc(doc(db, 'cms_content', cleanId), {
            blockId: cleanId,
            kind: input.kind,
            value: input.value.slice(0, 2500),
            linkUrl: safeLink,
            color: safeColor,
            imageUrl: safeImage,
            updatedBy: auth.currentUser?.email || 'admin',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Firestore CMS mirror note:', err);
        }
      }

      setBlocks((prev) => ({ ...prev, [cleanId]: saved }));
      onNotify?.('Website change saved & published');
    },
    [isAdmin, onNotify]
  );

  const resetBlock = useCallback(
    async (blockId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const cleanId = blockId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      await apiFetch(`/api/cms/blocks/${cleanId}`, { method: 'DELETE' });
      if (isVerifiedFirebaseAdmin()) {
        try {
          await deleteDoc(doc(db, 'cms_content', cleanId));
        } catch {
          // ignore
        }
      }
      setBlocks((prev) => {
        const next = { ...prev };
        delete next[cleanId];
        return next;
      });
      onNotify?.('Restored default section content');
    },
    [isAdmin, onNotify]
  );

  const saveCourse = useCallback(
    async (course: CmsCourseItem) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const cleanId = course.courseId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      const payload: CmsCourseItem = {
        ...course,
        courseId: cleanId,
        ctaUrl: sanitizeCmsHref(course.ctaUrl) || '#registration',
        imageUrl: sanitizeCmsHref(course.imageUrl),
        accentColor: isValidHexColor(course.accentColor) ? course.accentColor : '#0b1b3d',
      };
      const saved = await apiFetch<CmsCourseItem>(`/api/cms/courses/${cleanId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      if (isVerifiedFirebaseAdmin()) {
        try {
          await setDoc(doc(db, 'cms_courses', cleanId), {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Firestore course CMS mirror note:', err);
        }
      }
      setCourses((prev) => ({ ...prev, [cleanId]: saved }));
      onNotify?.(`Updated course "${saved.title}"`);
    },
    [isAdmin, onNotify]
  );

  const resetCourse = useCallback(
    async (courseId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const cleanId = courseId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      await apiFetch(`/api/cms/courses/${cleanId}`, { method: 'DELETE' });
      if (isVerifiedFirebaseAdmin()) {
        try {
          await deleteDoc(doc(db, 'cms_courses', cleanId));
        } catch {
          // ignore
        }
      }
      setCourses((prev) => {
        const next = { ...prev };
        delete next[cleanId];
        return next;
      });
      onNotify?.('Course reset to academy default');
    },
    [isAdmin, onNotify]
  );

  const uploadImageAsset = useCallback(
    async (file: File) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const compressed = await compressImageToDataUrl(file);
      const uploaded = await apiFetch<{ id: string; url: string }>('/api/cms/media', {
        method: 'POST',
        body: JSON.stringify({ dataUrl: compressed }),
      });
      return uploaded.url;
    },
    [isAdmin]
  );

  const value = useMemo<CmsContextValue>(
    () => ({
      loaded,
      isAdmin,
      ctrlHeld,
      visualEditMode,
      setVisualEditMode,
      blocks,
      courses,
      activeTarget,
      openEditor,
      closeEditor,
      getText,
      getButton,
      getImage,
      getColor,
      saveBlock,
      resetBlock,
      saveCourse,
      resetCourse,
      uploadImageAsset,
      refreshCms,
    }),
    [
      loaded,
      isAdmin,
      ctrlHeld,
      visualEditMode,
      blocks,
      courses,
      activeTarget,
      openEditor,
      closeEditor,
      getText,
      getButton,
      getImage,
      getColor,
      saveBlock,
      resetBlock,
      saveCourse,
      resetCourse,
      uploadImageAsset,
      refreshCms,
    ]
  );

  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>;
};

export function useCms(): CmsContextValue {
  const ctx = useContext(CmsContext);
  if (!ctx) {
    throw new Error('useCms must be used inside CmsProvider');
  }
  return ctx;
}

interface EditableSlotProps {
  target: CmsEditorTarget;
  children: React.ReactNode;
  className?: string;
  as?: 'div' | 'span';
}

export const EditableSlot: React.FC<EditableSlotProps> = ({
  target,
  children,
  className = '',
  as = 'div',
}) => {
  const { isAdmin, ctrlHeld, visualEditMode, openEditor } = useCms();
  const editHighlightActive = isAdmin && (ctrlHeld || visualEditMode);

  const handleClickCapture = (e: React.MouseEvent) => {
    if (!isAdmin) return;
    if (e.ctrlKey || e.metaKey || visualEditMode) {
      e.preventDefault();
      e.stopPropagation();
      openEditor(target);
    }
  };

  const Tag = as;
  if (!isAdmin) {
    return <>{children}</>;
  }

  return (
    <Tag
      onClickCapture={handleClickCapture}
      title={editHighlightActive ? `Click to edit: ${target.label}` : undefined}
      className={`${className} ${
        editHighlightActive
          ? 'relative cursor-pointer rounded-lg outline-2 outline-dashed outline-[#d4a437] outline-offset-4 transition-all hover:bg-[#d4a437]/10'
          : ''
      }`}
    >
      {children}
      {editHighlightActive && (
        <span className="pointer-events-none absolute -top-3 right-1 z-30 rounded bg-[#0b1b3d] px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-[#f3d279] shadow-md uppercase">
          Edit
        </span>
      )}
    </Tag>
  );
};
