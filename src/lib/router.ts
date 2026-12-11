import type { ErpPage } from '../types.ts';

export type AppRoute =
  | { kind: 'public-home' }
  | { kind: 'login'; portalFallback?: boolean }
  | { kind: 'student-login' }
  | { kind: 'student-portal-login' }
  | { kind: 'choose' }
  | { kind: 'games' }
  | { kind: 'quizzes' }
  | { kind: 'arabic-letters' }
  | { kind: 'student-dashboard' }
  | { kind: 'erp'; page: ErpPage; studentId?: number }
  | { kind: 'notfound'; path: string };

const ERP_PATH_TO_PAGE: Record<string, ErpPage> = {
  '/dashboard': 'dash',
  '/students': 'stu',
  '/teachers': 'tch',
  '/admissions': 'lead',
  '/timetable': 'tt',
  '/courses': 'crs',
  '/quran-progress': 'qprog',
  '/tajweed': 'taj',
  '/hifz': 'hifz',
  '/quizzes-hub': 'quizhub',
  '/attendance': 'att',
  '/lessons': 'lsn',
  '/parent-feedback': 'fb',
  '/communication': 'comm',
  '/reports': 'rep',
  '/attendance-reports': 'attrep',
  '/smart-alerts': 'alerts',
  '/financial-reports': 'finrep',
  '/fees': 'fee',
  '/payroll': 'pay',
  '/portals': 'portals',
  '/accounts': 'acc',
  '/settings': 'set',
  '/contact-messages': 'cmsg',
  '/registered-users': 'regusers',
  '/cms-editor': 'cms',
};

const ERP_PAGE_TO_PATH: Record<ErpPage, string> = Object.entries(ERP_PATH_TO_PAGE).reduce(
  (acc, [path, page]) => {
    acc[page] = path;
    return acc;
  },
  {} as Record<ErpPage, string>
);

const ERP_PAGE_TITLES: Record<ErpPage, string> = {
  dash: 'ERP Dashboard',
  stu: 'Students Directory',
  tch: 'Teachers',
  lead: 'Admissions Inquiries',
  tt: 'Class Timetable',
  crs: 'Courses & Curriculum',
  qprog: 'Quran & Qaida Progress',
  taj: 'Tajweed Assessments',
  hifz: 'Hifz Memorization',
  quizhub: 'Quizzes, Games & Arabic Letters Hub',
  att: 'Daily Attendance',
  lsn: 'Lesson Plans & Logs',
  fb: 'Parent Feedback',
  comm: 'Communication Center',
  rep: 'Monthly Progress Reports',
  attrep: 'Attendance Analytics',
  alerts: 'Smart Alerts',
  finrep: 'Financial Analytics',
  fee: 'Student Fee Collection',
  pay: 'Teacher Payroll',
  portals: 'Parent & Student Portals',
  acc: 'Accounts & Backup',
  set: 'Academy Settings',
  cmsg: 'Contact Messages',
  regusers: 'Registered Firebase Students',
  cms: 'Website CMS Editor',
};

export function normalizePathname(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function parseRoute(pathname: string): AppRoute {
  const clean = normalizePathname(pathname);
  if (clean === '/') return { kind: 'public-home' };
  if (clean === '/login') return { kind: 'login', portalFallback: false };
  if (clean === '/portal-login') return { kind: 'login', portalFallback: true };
  if (clean === '/student-login' || clean === '/games-login') return { kind: 'student-login' };
  if (clean === '/student-portal') return { kind: 'student-portal-login' };
  if (clean === '/choose') return { kind: 'choose' };
  if (clean === '/games') return { kind: 'games' };
  if (clean === '/quizzes') return { kind: 'quizzes' };
  if (clean === '/arabic-letters') return { kind: 'arabic-letters' };
  if (clean === '/student-dashboard') return { kind: 'student-dashboard' };

  const stuMatch = /^\/students\/(\d+)$/.exec(clean);
  if (stuMatch) {
    const id = Number(stuMatch[1]);
    if (Number.isInteger(id) && id > 0) {
      return { kind: 'erp', page: 'stu', studentId: id };
    }
  }

  const page = ERP_PATH_TO_PAGE[clean];
  if (page) {
    return { kind: 'erp', page };
  }

  return { kind: 'notfound', path: clean };
}

export function erpPageToPath(page: ErpPage, studentId?: number): string {
  if (page === 'stu' && studentId) {
    return `/students/${studentId}`;
  }
  return ERP_PAGE_TO_PATH[page] || '/dashboard';
}

export function getRouteTitle(route: AppRoute, academyName = 'Ahlul Quran Academy'): string {
  let prefix = 'Home';
  switch (route.kind) {
    case 'public-home':
      prefix = 'Learn Quran with Joy & Confidence';
      break;
    case 'login':
      prefix = 'Staff Login';
      break;
    case 'student-login':
      prefix = 'Games & Quizzes Google Login';
      break;
    case 'student-portal-login':
      prefix = 'Student Portal Sign-In';
      break;
    case 'choose':
      prefix = 'Learning Hub';
      break;
    case 'games':
      prefix = 'Educational Games';
      break;
    case 'quizzes':
      prefix = 'Islamic Quizzes';
      break;
    case 'arabic-letters':
      prefix = 'Arabic Letters Adventure';
      break;
    case 'student-dashboard':
      prefix = 'Student Learning Portal';
      break;
    case 'erp':
      prefix = route.studentId ? 'Student Profile' : ERP_PAGE_TITLES[route.page] || 'Academy ERP';
      break;
    case 'notfound':
      prefix = 'Page Not Found';
      break;
  }
  return `${prefix} | ${academyName}`;
}

export function navigateTo(path: string, replace = false): void {
  const target = normalizePathname(path);
  const current = normalizePathname(window.location.pathname);
  if (target === current) return;
  if (replace) {
    window.history.replaceState({}, '', target);
  } else {
    window.history.pushState({}, '', target);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
}
