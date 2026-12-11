import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, syncRegisteredUserToFirestore } from './lib/firebase.ts';
import { apiFetch, getAuthToken, setAuthToken } from './lib/api.ts';
import { CmsProvider } from './lib/cms.tsx';
import {
  erpPageToPath,
  getRouteTitle,
  navigateTo,
  normalizePathname,
  parseRoute,
  type AppRoute,
} from './lib/router.ts';
import type {
  AcademySettings,
  ErpBootstrapData,
  SessionUser,
} from './types.ts';
import { PublicHomePage } from './components/PublicHomePage.tsx';
import { LoginView } from './components/LoginView.tsx';
import { StudentGamesLoginView } from './components/StudentGamesLoginView.tsx';
import { StudentPortalLoginView } from './components/StudentPortalLoginView.tsx';
import { ChooseScreen } from './components/ChooseScreen.tsx';
import { ErpWorkspace } from './components/ErpWorkspace.tsx';
import { LearningGames } from './components/LearningGames.tsx';
import { QuranQuiz } from './components/quiz/QuranQuiz.tsx';
import { ArabicLettersModule } from './components/ArabicLettersModule.tsx';
import { ParentStudentPortal } from './components/portals/ParentStudentPortal.tsx';
import { NotFoundPage } from './components/NotFoundPage.tsx';
import { FirestoreErrorBoundary } from './components/shared/FirestoreErrorBoundary.tsx';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [ownerConfigured, setOwnerConfigured] = useState(true);
  const [settings, setSettings] = useState<AcademySettings>({
    academyName: 'Ahlul Quran Academy',
    logoUrl: '/aqa-logo.jpg',
    hasCustomLogo: false,
    email: '',
    phone: '',
    defaultCurrency: 'PKR',
    defaultTimezone: 'UTC',
    defaultLanguage: 'en',
    reportFooter: 'Ahlul Quran Academy · Official Student Progress Report',
    whatsappEnabled: true,
    emailEnabled: true,
  });
  const [user, setUser] = useState<SessionUser | null>(null);
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRoute(window.location.pathname)
  );
  const [data, setData] = useState<ErpBootstrapData | null>(null);
  const [peersCount, setPeersCount] = useState(1);
  const [liveConnected, setLiveConnected] = useState(false);
  const [lastSynced, setLastSynced] = useState('');
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef<number | null>(null);
  const intendedPathRef = useRef<string | null>(null);

  const [now, setNow] = useState(() => new Date());

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2800);
  }, []);

  const fetchBootstrap = useCallback(async () => {
    const res = await apiFetch<ErpBootstrapData>('/api/erp/bootstrap');
    setData(res);
    setSettings(res.settings);
    setLastSynced(
      new Date().toLocaleTimeString('en', {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      })
    );
  }, []);

  // Listen to browser navigation (Back / Forward / navigateTo)
  useEffect(() => {
    const syncRoute = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  // Update dynamic browser page title on route or settings change
  useEffect(() => {
    document.title = getRouteTitle(route, settings.academyName);
  }, [route, settings.academyName]);

  // Remember protected deep link when unauthenticated so post-login preserves destination
  useEffect(() => {
    if (!booting && !user) {
      if (
        route.kind !== 'public-home' &&
        route.kind !== 'login' &&
        route.kind !== 'student-login' &&
        route.kind !== 'student-portal-login' &&
        route.kind !== 'notfound'
      ) {
        intendedPathRef.current = normalizePathname(window.location.pathname);
      }
    }
  }, [booting, user, route]);

  // Redirect already authenticated users off login views, and keep outside Google members away from ERP/Portal routes
  useEffect(() => {
    if (!user) return;
    if (
      route.kind === 'login' ||
      route.kind === 'student-login' ||
      route.kind === 'student-portal-login'
    ) {
      const dest =
        user.role === 'member'
          ? intendedPathRef.current && ['/games', '/quizzes', '/arabic-letters'].includes(intendedPathRef.current)
            ? intendedPathRef.current
            : '/choose'
          : intendedPathRef.current || '/choose';
      intendedPathRef.current = null;
      navigateTo(dest, true);
      return;
    }
    if (
      user.role === 'member' &&
      (route.kind === 'erp' || route.kind === 'student-dashboard')
    ) {
      navigateTo('/choose', true);
    }
  }, [user, route]);

  const recordQuizAttempt = useCallback(
    async (attempt: {
      studentId: number;
      studentName: string;
      quizTitle: string;
      category: string;
      level: number;
      totalQuestions: number;
      correctAnswers: number;
      durationSec: number;
      status: 'completed' | 'incomplete';
      startedAt: string;
      completedAt?: string;
    }) => {
      if (!user) return;
      try {
        await apiFetch('/api/erp/quiz-attempts', {
          method: 'POST',
          body: JSON.stringify({
            ...attempt,
            activityType: 'Quiz',
          }),
        });
        await fetchBootstrap();
      } catch (err: any) {
        showToast(err?.message || 'Could not save quiz score');
      }
    },
    [user, fetchBootstrap, showToast]
  );

  const recordGameOrLetterAttempt = useCallback(
    async (attempt: {
      studentId: number;
      studentName: string;
      activityType: 'Game' | 'Arabic Letters';
      gameName: string;
      category: string;
      levelLabel: string;
      score: number;
      totalItems?: number;
      correctItems?: number;
      percentage?: number;
      status: string;
      durationSec: number;
      achievement?: string;
      startedAt: string;
      completedAt?: string;
    }) => {
      if (!user) return;
      try {
        await apiFetch('/api/erp/game-attempts', {
          method: 'POST',
          body: JSON.stringify(attempt),
        });
        await fetchBootstrap();
      } catch (err: any) {
        showToast(err?.message || 'Could not save activity session');
      }
    },
    [user, fetchBootstrap, showToast]
  );

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Sync any active verified Firebase user into Firestore registered_users directory (strictly member role)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser && fbUser.email && fbUser.emailVerified) {
        void syncRegisteredUserToFirestore(fbUser, 'member');
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [pubSettings, authStatus, sess] = await Promise.all([
          apiFetch<AcademySettings>('/api/erp/settings'),
          apiFetch<{ ownerConfigured: boolean }>('/api/auth/status'),
          apiFetch<{ user: SessionUser | null }>('/api/auth/session'),
        ]);
        if (cancelled) return;
        setSettings(pubSettings);
        setOwnerConfigured(authStatus.ownerConfigured);
        if (sess.user) {
          setUser(sess.user);
        }
      } catch {
        // handled cleanly by LoginView / PublicHomePage
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load ERP data & connect real-time WebSocket once authenticated
  useEffect(() => {
    if (!user) {
      setData(null);
      setLiveConnected(false);
      return;
    }

    let closed = false;
    void fetchBootstrap().catch(() => {
      showToast('Could not load academy data');
    });

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);

    ws.onopen = () => {
      if (closed) return;
      setLiveConnected(true);
      const token = getAuthToken();
      if (token) {
        ws.send(JSON.stringify({ type: 'AUTH', token }));
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg?.type === 'PEERS' && typeof msg.count === 'number') {
          setPeersCount(Math.max(1, msg.count));
        } else if (msg?.type === 'SYNC_UPDATE') {
          void fetchBootstrap().then(() => {
            if (!msg.self) showToast('Updated live');
          });
        }
      } catch {
        // ignore malformed frames
      }
    };

    ws.onclose = () => {
      if (!closed) setLiveConnected(false);
    };

    return () => {
      closed = true;
      ws.close();
    };
  }, [user, fetchBootstrap, showToast]);

  const handleAuthenticated = (nextUser: SessionUser) => {
    setUser(nextUser);
    setOwnerConfigured(true);
    const dest =
      nextUser.role === 'member'
        ? intendedPathRef.current && ['/games', '/quizzes', '/arabic-letters'].includes(intendedPathRef.current)
          ? intendedPathRef.current
          : '/choose'
        : intendedPathRef.current || '/choose';
    intendedPathRef.current = null;
    navigateTo(dest, true);
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    try {
      if (auth.currentUser) await signOut(auth);
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setData(null);
    intendedPathRef.current = null;
    navigateTo('/', true);
  };

  const clockText = now.toLocaleTimeString('en', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
  const dateText = now.toLocaleDateString('en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  if (booting) {
    return (
      <div className="surface-ivory grid min-h-screen place-items-center p-6 text-center">
        <div className="grid gap-3">
          <img
            src={settings.logoUrl}
            alt={settings.academyName}
            referrerPolicy="no-referrer"
            className="mx-auto h-20 w-20 rounded-full border-2 border-[#d4a437] object-cover"
          />
          <h1 className="font-display text-3xl font-bold text-[#0b1b3d]">
            {settings.academyName}
          </h1>
          <p className="text-sm text-[#5b6b8f]">Connecting…</p>
        </div>
      </div>
    );
  }

  const isStaff = user?.role === 'owner' || user?.role === 'teacher';
  const defaultWorkspacePath =
    user?.role === 'parent' || user?.role === 'student'
      ? '/student-dashboard'
      : '/choose';

  const renderContent = () => {
    if (route.kind === 'public-home') {
      return (
        <PublicHomePage
          settings={settings}
          isAuthenticated={Boolean(user)}
          onGoStaffLogin={() => navigateTo('/login')}
          onGoStudentAccess={() => {
            intendedPathRef.current = '/choose';
            navigateTo('/student-login');
          }}
          onGoStudentPortal={() => {
            intendedPathRef.current = '/student-dashboard';
            navigateTo('/student-portal');
          }}
          onGoPortal={() => navigateTo(defaultWorkspacePath)}
        />
      );
    }

    if (route.kind === 'notfound') {
      return (
        <NotFoundPage
          path={route.path}
          academyName={settings.academyName}
          isAuthenticated={Boolean(user)}
          onGoHome={() => navigateTo('/')}
          onGoWorkspace={() => navigateTo(user ? defaultWorkspacePath : '/login')}
        />
      );
    }

    if (!user) {
      if (route.kind === 'student-portal-login' || route.kind === 'student-dashboard') {
        return (
          <StudentPortalLoginView
            logoUrl={settings.logoUrl}
            academyName={settings.academyName}
            onGoHome={() => navigateTo('/')}
            onGoGamesGoogle={() => {
              intendedPathRef.current = '/choose';
              navigateTo('/student-login');
            }}
            onGoStaffLogin={() => navigateTo('/login')}
            onAuthenticated={handleAuthenticated}
          />
        );
      }

      if (
        route.kind === 'student-login' ||
        route.kind === 'games' ||
        route.kind === 'quizzes' ||
        route.kind === 'arabic-letters' ||
        route.kind === 'choose'
      ) {
        return (
          <StudentGamesLoginView
            logoUrl={settings.logoUrl}
            academyName={settings.academyName}
            onGoHome={() => navigateTo('/')}
            onGoStudentPortal={() => {
              intendedPathRef.current = '/student-dashboard';
              navigateTo('/student-portal');
            }}
            onGoStaffLogin={() => navigateTo('/login')}
            onAuthenticated={handleAuthenticated}
          />
        );
      }

      return (
        <LoginView
          logoUrl={settings.logoUrl}
          academyName={settings.academyName}
          ownerConfigured={ownerConfigured}
          portalFallback={route.kind === 'login' ? Boolean(route.portalFallback) : false}
          onGoHome={() => navigateTo('/')}
          onGoStudentLogin={() => navigateTo('/student-login')}
          onGoStudentPortal={() => {
            intendedPathRef.current = '/student-dashboard';
            navigateTo('/student-portal');
          }}
          onAuthenticated={handleAuthenticated}
        />
      );
    }

    if (route.kind === 'choose') {
      return (
        <ChooseScreen
          user={user}
          logoUrl={settings.logoUrl}
          academyName={settings.academyName}
          onOpenErp={() =>
            navigateTo(
              user.role === 'parent' || user.role === 'student'
                ? '/student-dashboard'
                : user.role === 'owner'
                  ? '/dashboard'
                  : '/students'
            )
          }
          onOpenGames={() => navigateTo('/games')}
          onOpenQuiz={() => navigateTo('/quizzes')}
          onOpenLetters={() => navigateTo('/arabic-letters')}
          onGoPublicHome={() => navigateTo('/')}
          onLogout={handleLogout}
        />
      );
    }

    if (!data) {
      return (
        <div className="surface-ivory grid min-h-screen place-items-center text-sm text-[#5b6b8f]">
          Loading academy records…
        </div>
      );
    }

    if (route.kind === 'games') {
      return (
        <LearningGames
          user={user}
          logoUrl={settings.logoUrl}
          academyName={settings.academyName}
          clockText={clockText}
          students={data.students}
          gameAttempts={data.gameAttempts}
          onGameAttempt={recordGameOrLetterAttempt}
          onOpenArabicLetters={() => navigateTo('/arabic-letters')}
          onGoStudentsDir={isStaff ? () => navigateTo('/students') : undefined}
          onGoHome={() => navigateTo('/choose')}
          onLogout={handleLogout}
        />
      );
    }

    if (route.kind === 'quizzes') {
      return (
        <QuranQuiz
          user={user}
          logoUrl={settings.logoUrl}
          academyName={settings.academyName}
          students={data.students}
          quizAttempts={data.quizAttempts}
          onAttemptComplete={recordQuizAttempt}
          onGoStudentsDir={isStaff ? () => navigateTo('/students') : undefined}
          onGoHome={() => navigateTo('/choose')}
          onLogout={handleLogout}
        />
      );
    }

    if (route.kind === 'arabic-letters') {
      return (
        <ArabicLettersModule
          user={user}
          logoUrl={settings.logoUrl}
          academyName={settings.academyName}
          clockText={clockText}
          students={data.students}
          masteryRecords={data.arabicLetterMastery || []}
          letterAttempts={data.gameAttempts.filter((g) => g.activityType === 'Arabic Letters')}
          onRefresh={fetchBootstrap}
          onRecordActivity={recordGameOrLetterAttempt}
          onGoStudentsDir={isStaff ? () => navigateTo('/students') : undefined}
          onGoHome={() => navigateTo('/choose')}
          onLogout={handleLogout}
        />
      );
    }

    if (
      route.kind === 'student-dashboard' ||
      user.role === 'parent' ||
      user.role === 'student'
    ) {
      return (
        <ParentStudentPortal
          user={user}
          data={data}
          clockText={clockText}
          onRefresh={fetchBootstrap}
          onNotify={showToast}
          onGoHome={() => navigateTo('/choose')}
          onOpenQuiz={() => navigateTo('/quizzes')}
          onOpenGames={() => navigateTo('/games')}
          onOpenLetters={() => navigateTo('/arabic-letters')}
          onLogout={handleLogout}
        />
      );
    }

    const erpRoute = route.kind === 'erp' ? route : { kind: 'erp' as const, page: 'dash' as const };
    return (
      <ErpWorkspace
        user={user}
        data={data}
        activePage={erpRoute.page}
        profileStudentId={erpRoute.studentId ?? null}
        onSelectPage={(nextPage) => navigateTo(erpPageToPath(nextPage))}
        onSelectProfileStudent={(stuId) =>
          navigateTo(stuId ? `/students/${stuId}` : '/students')
        }
        peersCount={peersCount}
        lastSynced={lastSynced}
        liveConnected={liveConnected}
        clockText={clockText}
        dateText={dateText}
        onRefresh={fetchBootstrap}
        onNotify={showToast}
        onGoHome={() => navigateTo('/choose')}
        onOpenQuiz={() => navigateTo('/quizzes')}
        onOpenGames={() => navigateTo('/games')}
        onOpenLetters={() => navigateTo('/arabic-letters')}
        onLogout={handleLogout}
      />
    );
  };

  return (
    <FirestoreErrorBoundary>
      <CmsProvider user={user} onNotify={showToast}>
        {renderContent()}

        {toast && (
          <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#0b1b3d] px-5 py-2.5 text-sm font-medium text-white shadow-lg">
            {toast}
          </div>
        )}
      </CmsProvider>
    </FirestoreErrorBoundary>
  );
}
