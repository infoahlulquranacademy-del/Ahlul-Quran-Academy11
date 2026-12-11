import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  ExternalLink,
  Mail,
  MailOpen,
  Palette,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import {
  auth,
  deleteContactMessageFromFirestore,
  listContactMessagesFromFirestore,
  listRegisteredUsersFromFirestore,
  updateContactMessageStatusInFirestore,
  type FirestoreContactMessage,
  type FirestoreRegisteredUser,
} from '../../lib/firebase.ts';
import { useCms } from '../../lib/cms.tsx';
import { navigateTo } from '../../lib/router.ts';

interface UnifiedContactMessage {
  key: string;
  backendId?: number;
  firestoreId?: string;
  name: string;
  email: string;
  message: string;
  status: 'unread' | 'read';
  source: string;
  createdAt: string;
}

export const ContactMessagesPanel: React.FC<{ onNotify: (msg: string) => void }> = ({ onNotify }) => {
  const [messages, setMessages] = useState<UnifiedContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [selected, setSelected] = useState<UnifiedContactMessage | null>(null);

  const isGoogleAdmin = Boolean(
    auth.currentUser?.emailVerified &&
      auth.currentUser.email?.toLowerCase() === 'info.ahlulquranacademy@gmail.com'
  );

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const merged = new Map<string, UnifiedContactMessage>();

      const backendRes = await apiFetch<{
        messages: Array<{
          id: number;
          firestoreId: string;
          name: string;
          email: string;
          message: string;
          status: 'unread' | 'read';
          source: string;
          createdAt: string;
        }>;
      }>('/api/erp/contact-messages').catch(() => ({ messages: [] }));

      for (const m of backendRes.messages || []) {
        const key = m.firestoreId || `db-${m.id}`;
        merged.set(key, {
          key,
          backendId: m.id,
          firestoreId: m.firestoreId || undefined,
          name: m.name,
          email: m.email,
          message: m.message,
          status: m.status,
          source: m.source || 'public_home',
          createdAt: m.createdAt,
        });
      }

      if (isGoogleAdmin) {
        try {
          const fsList: FirestoreContactMessage[] = await listContactMessagesFromFirestore();
          for (const f of fsList) {
            const existing = merged.get(f.id);
            merged.set(f.id, {
              key: f.id,
              backendId: existing?.backendId,
              firestoreId: f.id,
              name: f.name,
              email: f.email,
              message: f.message,
              status: f.status,
              source: f.source,
              createdAt: f.createdAt || existing?.createdAt || '',
            });
          }
        } catch (err) {
          console.warn('Firestore contact_messages read note:', err);
        }
      }

      const list = Array.from(merged.values()).sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      setMessages(list);
    } finally {
      setLoading(false);
    }
  }, [isGoogleAdmin]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (filter !== 'all' && m.status !== filter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, filter, search]);

  const unreadCount = useMemo(
    () => messages.filter((m) => m.status === 'unread').length,
    [messages]
  );

  const toggleStatus = async (item: UnifiedContactMessage, nextStatus: 'read' | 'unread') => {
    try {
      if (item.backendId) {
        await apiFetch(`/api/erp/contact-messages/${item.backendId}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus }),
        });
      }
      if (item.firestoreId && isGoogleAdmin) {
        await updateContactMessageStatusInFirestore(item.firestoreId, nextStatus);
      }
      setMessages((prev) =>
        prev.map((m) => (m.key === item.key ? { ...m, status: nextStatus } : m))
      );
      if (selected?.key === item.key) {
        setSelected({ ...item, status: nextStatus });
      }
      onNotify(nextStatus === 'read' ? 'Marked as read' : 'Marked as unread');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update status');
    }
  };

  const handleDelete = async (item: UnifiedContactMessage) => {
    try {
      if (item.backendId) {
        await apiFetch(`/api/erp/contact-messages/${item.backendId}`, { method: 'DELETE' });
      }
      if (item.firestoreId && isGoogleAdmin) {
        await deleteContactMessageFromFirestore(item.firestoreId);
      }
      setMessages((prev) => prev.filter((m) => m.key !== item.key));
      if (selected?.key === item.key) setSelected(null);
      onNotify('Contact message deleted');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const openDetails = (item: UnifiedContactMessage) => {
    setSelected(item);
    if (item.status === 'unread') {
      void toggleStatus(item, 'read');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4e8f0] bg-white p-4 shadow-[0_2px_10px_#0b1b3d0a]">
        <div>
          <h3 className="text-base font-bold text-[#0b1b3d]">
            Website Contact Messages ({messages.length})
          </h3>
          <p className="text-xs text-[#5b6b8f]">
            Automatically synced from the homepage Contact Form · {unreadCount} unread
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6b7c9c]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, message…"
              className="rounded-xl border border-[#d6e0f0] bg-[#f8fafd] py-2 pr-3 pl-9 text-xs font-medium text-[#0b1b3d] focus:border-[#d4a437] focus:outline-none"
            />
          </div>
          {(['all', 'unread', 'read'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-bold capitalize transition ${
                filter === tab
                  ? 'bg-[#0b1b3d] text-white'
                  : 'border border-[#e4e8f0] bg-white text-[#44557f] hover:bg-[#f8fafd]'
              }`}
            >
              {tab}
            </button>
          ))}
          <button
            type="button"
            onClick={loadMessages}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4e8f0] bg-white px-3 py-2 text-xs font-bold text-[#0b1b3d] hover:bg-[#f8fafd]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white shadow-[0_2px_10px_#0b1b3d0a]">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-left font-semibold">Sender</th>
              <th className="px-4 py-3 text-left font-semibold">Email</th>
              <th className="px-4 py-3 text-left font-semibold">Message Preview</th>
              <th className="px-4 py-3 text-left font-semibold">Submitted</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-[#5b6b8f]">
                  Loading contact messages…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-[#5b6b8f]">
                  No contact messages match your filter yet.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr
                  key={item.key}
                  className={`border-b border-[#e4e8f0] last:border-0 transition hover:bg-[#f8fafd] ${
                    item.status === 'unread' ? 'bg-[#fffcf2]' : ''
                  }`}
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        item.status === 'unread'
                          ? 'bg-[#fef3c7] text-[#b45309]'
                          : 'bg-[#dcfce7] text-[#15803d]'
                      }`}
                    >
                      {item.status === 'unread' ? (
                        <Mail className="h-3 w-3" />
                      ) : (
                        <MailOpen className="h-3 w-3" />
                      )}
                      {item.status === 'unread' ? 'Unread' : 'Read'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#0b1b3d]">{item.name}</td>
                  <td className="px-4 py-3 text-xs font-medium text-[#1e40af]">{item.email}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-xs text-[#4a6484]">
                    {item.message}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#6b7c9c] whitespace-nowrap">
                    {item.createdAt ? new Date(item.createdAt).toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openDetails(item)}
                      className="mr-1.5 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#d6e0f0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0b1b3d] hover:border-[#d4a437]"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void toggleStatus(item, item.status === 'read' ? 'unread' : 'read')
                      }
                      className="mr-1.5 cursor-pointer rounded-lg border border-[#e4e8f0] px-2.5 py-1 text-xs font-semibold text-[#44557f]"
                    >
                      {item.status === 'read' ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#d04a3f]/12 px-2.5 py-1 text-xs font-semibold text-[#d04a3f] hover:bg-[#d04a3f]/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#07132e]/50 p-4">
          <div className="w-full max-w-lg rounded-3xl border border-[#d6e0f0] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#9a6b00]">
                  Contact Inquiry Detail
                </span>
                <h4 className="text-xl font-bold text-[#0b1b3d]">{selected.name}</h4>
                <a
                  href={`mailto:${selected.email}`}
                  className="text-xs font-semibold text-[#1e40af] hover:underline"
                >
                  {selected.email}
                </a>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-xl bg-[#f1f4fb] text-[#0b1b3d]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-2xl border border-[#e4e8f0] bg-[#f8fafd] p-4 text-sm leading-relaxed whitespace-pre-wrap text-[#1d2b53]">
              {selected.message}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6b7c9c]">
              <span>
                Received: {selected.createdAt ? new Date(selected.createdAt).toLocaleString() : '—'}
              </span>
              <div className="flex gap-2">
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent('Re: Your Inquiry to Ahlul Quran Academy')}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1b3d] px-4 py-2 font-bold text-white"
                >
                  <Mail className="h-3.5 w-3.5 text-[#d4a437]" />
                  Reply by Email
                </a>
                <button
                  type="button"
                  onClick={() => void handleDelete(selected)}
                  className="cursor-pointer rounded-xl bg-[#d04a3f]/12 px-3.5 py-2 font-bold text-[#d04a3f]"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const RegisteredUsersPanel: React.FC = () => {
  const [users, setUsers] = useState<FirestoreRegisteredUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const isGoogleAdmin = Boolean(
    auth.currentUser?.emailVerified &&
      auth.currentUser.email?.toLowerCase() === 'info.ahlulquranacademy@gmail.com'
  );

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const byUid = new Map<string, FirestoreRegisteredUser>();

      const backendRes = await apiFetch<{ users: FirestoreRegisteredUser[] }>(
        '/api/erp/registered-users'
      ).catch(() => ({ users: [] }));
      for (const u of backendRes.users || []) {
        if (u.uid) byUid.set(u.uid, u);
      }

      if (isGoogleAdmin) {
        try {
          const fsUsers = await listRegisteredUsersFromFirestore();
          for (const f of fsUsers) {
            byUid.set(f.uid, { ...byUid.get(f.uid), ...f });
          }
        } catch (err) {
          console.warn('Firestore registered_users read note:', err);
        }
      }

      const sorted = Array.from(byUid.values()).sort(
        (a, b) =>
          new Date(b.lastSignInAt || b.createdAt || 0).getTime() -
          new Date(a.lastSignInAt || a.createdAt || 0).getTime()
      );
      setUsers(sorted);
    } finally {
      setLoading(false);
    }
  }, [isGoogleAdmin]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
    );
  }, [users, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4e8f0] bg-white p-4 shadow-[0_2px_10px_#0b1b3d0a]">
        <div>
          <h3 className="text-base font-bold text-[#0b1b3d]">
            Registered Firebase Auth Users &amp; Emails ({users.length})
          </h3>
          <p className="text-xs text-[#5b6b8f]">
            Automatically fetched whenever students or members register via Firebase Authentication — zero manual entry needed.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6b7c9c]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name, email, UID…"
              className="rounded-xl border border-[#d6e0f0] bg-[#f8fafd] py-2 pr-3 pl-9 text-xs font-medium text-[#0b1b3d] focus:border-[#d4a437] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={loadUsers}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4e8f0] bg-white px-3 py-2 text-xs font-bold text-[#0b1b3d] hover:bg-[#f8fafd]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#e4e8f0] bg-white shadow-[0_2px_10px_#0b1b3d0a]">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e4e8f0] text-[11px] uppercase tracking-wider text-[#9a6b00]">
              <th className="px-4 py-3 text-left font-semibold">Student / Member</th>
              <th className="px-4 py-3 text-left font-semibold">Verified Email</th>
              <th className="px-4 py-3 text-left font-semibold">Role</th>
              <th className="px-4 py-3 text-left font-semibold">Registered On</th>
              <th className="px-4 py-3 text-left font-semibold">Last Sign-In</th>
              <th className="px-4 py-3 text-left font-semibold">Firebase UID</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-[#5b6b8f]">
                  Fetching registered accounts…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-[#5b6b8f]">
                  No registered Firebase accounts found yet.
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u.uid} className="border-b border-[#e4e8f0] last:border-0 hover:bg-[#f8fafd]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      {u.photoURL ? (
                        <img
                          src={u.photoURL}
                          alt={u.name}
                          referrerPolicy="no-referrer"
                          className="h-8 w-8 rounded-full border border-[#d4a437] object-cover"
                        />
                      ) : (
                        <div className="grid h-8 w-8 place-items-center rounded-full bg-[#0b1b3d] text-xs font-bold text-[#d4a437]">
                          {(u.name || 'U').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-[#0b1b3d]">{u.name}</div>
                        <div className="text-[11px] text-[#6b7c9c]">{u.providerId}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1e40af]">
                      <span>{u.email}</span>
                      {u.emailVerified && <CheckCircle2 className="h-3.5 w-3.5 text-[#16a34a]" />}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-bold text-[#0b1b3d] capitalize">
                      <UserCheck className="h-3 w-3 text-[#d4a437]" />
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4a6484] whitespace-nowrap">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4a6484] whitespace-nowrap">
                    {u.lastSignInAt ? new Date(u.lastSignInAt).toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#6b7c9c]">{u.uid}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const CmsManagerPanel: React.FC<{ onNotify: (msg: string) => void }> = ({ onNotify }) => {
  const { blocks, courses, openEditor, setVisualEditMode, saveBlock, resetBlock } = useCms();
  const [heroTitle, setHeroTitle] = useState(blocks['hero_slide_0_title']?.value || '');
  const [heroSubtitle, setHeroSubtitle] = useState(blocks['hero_slide_0_subtitle']?.value || '');
  const [contactPhone, setContactPhone] = useState(blocks['contact_phone']?.value || '');
  const [contactEmail, setContactEmail] = useState(blocks['contact_email']?.value || '');
  const [accentPrimary, setAccentPrimary] = useState(blocks['theme_accent_gold']?.color || '#d4a437');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setHeroTitle(blocks['hero_slide_0_title']?.value || '');
    setHeroSubtitle(blocks['hero_slide_0_subtitle']?.value || '');
    setContactPhone(blocks['contact_phone']?.value || '');
    setContactEmail(blocks['contact_email']?.value || '');
    setAccentPrimary(blocks['theme_accent_gold']?.color || '#d4a437');
  }, [blocks]);

  const handleQuickSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updates: Array<Promise<void>> = [];
      if (heroTitle.trim()) {
        updates.push(
          saveBlock({ blockId: 'hero_slide_0_title', kind: 'text', value: heroTitle.trim() })
        );
      }
      if (heroSubtitle.trim()) {
        updates.push(
          saveBlock({ blockId: 'hero_slide_0_subtitle', kind: 'text', value: heroSubtitle.trim() })
        );
      }
      if (contactPhone.trim()) {
        updates.push(
          saveBlock({ blockId: 'contact_phone', kind: 'text', value: contactPhone.trim() })
        );
      }
      if (contactEmail.trim()) {
        updates.push(
          saveBlock({ blockId: 'contact_email', kind: 'text', value: contactEmail.trim() })
        );
      }
      if (accentPrimary) {
        updates.push(
          saveBlock({
            blockId: 'theme_accent_gold',
            kind: 'color',
            value: 'Primary Gold Accent',
            color: accentPrimary,
          })
        );
      }
      await Promise.all(updates);
      onNotify('CMS homepage settings saved');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save CMS settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#d4a437]/40 bg-gradient-to-r from-[#0b1b3d] to-[#16306a] p-5 text-white shadow-lg">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#f3d279] uppercase">
            <Sparkles className="h-4 w-4" />
            WordPress-Style Visual Page Builder
          </div>
          <h3 className="mt-1 text-lg font-bold">
            Edit Any Section Directly on Your Live Website with Ctrl + Click
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#dbeafe]">
            While signed in as Admin, open your live homepage and hold <b>Ctrl</b> (or toggle the Visual Editor bar) then click any heading, paragraph, button, course card, or image to edit &amp; publish instantly.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setVisualEditMode(true);
            navigateTo('/');
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#d4a437] px-5 py-3 text-xs font-extrabold text-[#0b1b3d] shadow-md transition hover:bg-[#e7bd51]"
        >
          <ExternalLink className="h-4 w-4" />
          Open Live Visual Editor
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleQuickSave}
          className="space-y-4 rounded-2xl border border-[#e4e8f0] bg-white p-5 shadow-[0_2px_10px_#0b1b3d0a]"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-[#0b1b3d]">
            <ShieldCheck className="h-4 w-4 text-[#d4a437]" />
            Quick Homepage &amp; Contact Overrides
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">
              Primary Hero Headline Override
            </label>
            <input
              type="text"
              placeholder="Default: Learn the Holy Quran with Clarity & Joy"
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              className="w-full rounded-xl border border-[#d6e0f0] px-3.5 py-2 text-sm focus:border-[#d4a437] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">
              Hero Subtitle Override
            </label>
            <textarea
              rows={2}
              placeholder="Leave blank to keep academy default…"
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              className="w-full rounded-xl border border-[#d6e0f0] px-3.5 py-2 text-sm focus:border-[#d4a437] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">
                Public Phone / WhatsApp
              </label>
              <input
                type="text"
                placeholder="+92 311 1137113"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full rounded-xl border border-[#d6e0f0] px-3 py-2 text-sm focus:border-[#d4a437] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">
                Public Contact Email
              </label>
              <input
                type="email"
                placeholder="info.ahlulquranacademy@gmail.com"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full rounded-xl border border-[#d6e0f0] px-3 py-2 text-sm focus:border-[#d4a437] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#4a6484] uppercase">
              <Palette className="h-3.5 w-3.5" />
              Primary Gold Accent Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={accentPrimary}
                onChange={(e) => setAccentPrimary(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded-lg border border-[#d6e0f0]"
              />
              <input
                type="text"
                value={accentPrimary}
                onChange={(e) => setAccentPrimary(e.target.value)}
                className="w-32 rounded-xl border border-[#d6e0f0] px-3 py-1.5 font-mono text-xs"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer rounded-xl bg-[#0b1b3d] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#16306a] disabled:opacity-60"
          >
            {saving ? 'Publishing…' : 'Publish Overrides'}
          </button>
        </form>

        <div className="space-y-3 rounded-2xl border border-[#e4e8f0] bg-white p-5 shadow-[0_2px_10px_#0b1b3d0a]">
          <h4 className="text-sm font-bold text-[#0b1b3d]">
            Active Custom CMS Overrides ({Object.keys(blocks).length + Object.keys(courses).length})
          </h4>
          {Object.keys(blocks).length === 0 && Object.keys(courses).length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#d6e0f0] bg-[#f8fafd] p-5 text-center text-xs text-[#5b6b8f]">
              Your site is currently displaying the default academy content. Use the Live Visual Editor (Ctrl + Click) or the quick form to customize any text, link, image, or color.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {Object.values(blocks).map((b) => (
                <div
                  key={b.blockId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#e4e8f0] bg-[#f8fafd] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[#0b1b3d]">{b.blockId}</div>
                    <div className="truncate text-[#5b6b8f]">
                      {b.value || b.imageUrl || b.color || 'Custom override'}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        openEditor({
                          targetType: 'block',
                          blockId: b.blockId,
                          label: b.blockId,
                          kind: b.kind,
                          defaultValue: b.value,
                          defaultLinkUrl: b.linkUrl,
                          defaultColor: b.color,
                          defaultImageUrl: b.imageUrl,
                        })
                      }
                      className="cursor-pointer rounded-lg border border-[#d6e0f0] bg-white px-2.5 py-1 font-semibold text-[#0b1b3d]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void resetBlock(b.blockId)}
                      className="cursor-pointer rounded-lg bg-[#d04a3f]/12 px-2.5 py-1 font-semibold text-[#d04a3f]"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
