import type { CurrencyCode, LanguageCode } from '../types.ts';

const CURRENCY_META: Record<CurrencyCode, { symbol: string; approxToPkr: number }> = {
  PKR: { symbol: 'Rs ', approxToPkr: 1 },
  USD: { symbol: '$', approxToPkr: 278 },
  GBP: { symbol: '£', approxToPkr: 355 },
  EUR: { symbol: '€', approxToPkr: 302 },
  SAR: { symbol: 'SAR ', approxToPkr: 74 },
  AED: { symbol: 'AED ', approxToPkr: 75.7 },
};

export function formatMoney(amount: number | undefined | null, currency: CurrencyCode = 'PKR'): string {
  const num = Math.round(Number(amount) || 0);
  const meta = CURRENCY_META[currency] || CURRENCY_META.PKR;
  return `${meta.symbol}${num.toLocaleString('en-US')}`;
}

export function convertCurrency(amount: number, from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return amount;
  const fromRate = CURRENCY_META[from]?.approxToPkr ?? 1;
  const toRate = CURRENCY_META[to]?.approxToPkr ?? 1;
  return Math.round((amount * fromRate) / toRate);
}

export function formatInTimezone(isoOrDate: string, timezone = 'UTC'): string {
  try {
    if (!isoOrDate) return '—';
    const d = isoOrDate.includes('T') ? new Date(isoOrDate) : new Date(`${isoOrDate}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return isoOrDate;
    return d.toLocaleDateString('en-GB', {
      timeZone: timezone || 'UTC',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return isoOrDate;
  }
}

export const UI_STRINGS: Record<LanguageCode, Record<string, string>> = {
  en: {
    dashboard: 'Dashboard',
    students: 'Students',
    teachers: 'Teachers',
    admissions: 'Admissions',
    timetable: 'Classes & Timetable',
    courses: 'Courses & Curriculum',
    quranProgress: 'Quran & Qaida Progress',
    tajweed: 'Tajweed Assessments',
    hifz: 'Hifz Progress',
    quizzesGames: 'Quizzes & Games',
    attendance: 'Attendance',
    lessons: 'Homework & Lessons',
    feedback: 'Parent Feedback',
    communication: 'Communication',
    monthlyReports: 'Monthly Student Reports',
    attendanceReports: 'Attendance Reports',
    smartAlerts: 'Academic & Smart Alerts',
    financialReports: 'Financial Reports',
    fees: 'Fees & Payments',
    payroll: 'Teacher Payroll',
    portals: 'Parent & Student Portals',
    accounts: 'Accounts & Backup',
    settings: 'Settings',
    contactMessages: 'Contact Messages',
    registeredUsers: 'Registered Students (Google)',
    websiteCms: 'Website CMS',
    logout: 'Log out',
    home: 'Home',
  },
  ur: {
    dashboard: 'ڈیش بورڈ',
    students: 'طلباء',
    teachers: 'اساتذہ',
    admissions: 'داخلے',
    timetable: 'کلاسز اور ٹائم ٹیبل',
    courses: 'کورسز اور نصاب',
    quranProgress: 'قرآن و قاعدہ پیش رفت',
    tajweed: 'تجوید جائزے',
    hifz: 'حفظ پیش رفت',
    quizzesGames: 'کوئز اور تعلیمی گیمز',
    attendance: 'حاضری',
    lessons: 'اسباق اور ہوم ورک',
    feedback: 'والدین کی رائے',
    communication: 'پیغامات اور رابطہ',
    monthlyReports: 'ماہانہ طالب علم رپورٹس',
    attendanceReports: 'حاضری رپورٹس',
    smartAlerts: 'تعلیمی الرٹس',
    financialReports: 'مالیاتی رپورٹس',
    fees: 'فیس اور ادائیگیاں',
    payroll: 'اساتذہ تنخواہیں',
    portals: 'والدین و طلباء پورٹل',
    accounts: 'اکاؤنٹس اور بیک اپ',
    settings: 'ترتیبات',
    contactMessages: 'رابطہ پیغامات',
    registeredUsers: 'رجسٹرڈ گوگل طلباء',
    websiteCms: 'ویب سائٹ سی ایم ایس',
    logout: 'لاگ آؤٹ',
    home: 'ہوم',
  },
};

export function tr(lang: LanguageCode | undefined, key: string): string {
  const dict = UI_STRINGS[lang === 'ur' ? 'ur' : 'en'];
  return dict[key] || UI_STRINGS.en[key] || key;
}
