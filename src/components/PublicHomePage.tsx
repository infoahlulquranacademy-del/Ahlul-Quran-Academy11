import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Gamepad2,
  Globe2,
  GraduationCap,
  Layers,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Moon,
  Pencil,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { AcademySettings } from '../types.ts';
import { saveContactMessageToFirestore } from '../lib/firebase.ts';
import { EditableSlot, sanitizeCmsHref, useCms, type CmsCourseItem } from '../lib/cms.tsx';
import { CmsVisualEditorDrawer } from './cms/CmsVisualEditorDrawer.tsx';
import heroRoyalNavyImg from '../assets/images/hero_royal_navy_quran_1796897869054.jpg';
import heroRoyalClassroomImg from '../assets/images/hero_royal_classroom_3d_1796897869098.jpg';
import heroQuranImg from '../assets/images/hero_quran_academy_3d_1796727621061.jpg';
import aboutClassroomImg from '../assets/images/about_mission_classroom_3d_1796813669195.jpg';
import lettersCardImg from '../assets/images/arabic_letters_3d_1796727621372.jpg';
import courseQaidaImg from '../assets/images/course_qaida_iqra_3d_1796813668653.jpg';
import courseTajweedImg from '../assets/images/course_tajweed_recitation_1796816842036.jpg';
import courseQuranHifzImg from '../assets/images/course_quran_hifz_3d_1796813669374.jpg';
import courseTranslationImg from '../assets/images/course_quran_translation_1796816842269.jpg';
import courseIslamicStudiesImg from '../assets/images/course_islamic_studies_1796816842999.jpg';
import courseDailyDuasImg from '../assets/images/course_daily_duas_kalimas_1796816842422.jpg';
import heroJoyImg from '../assets/images/hero_joy_quran_3d_1796813668101.jpg';
import liveOnlineClassImg from '../assets/images/live_online_quran_class_1796816843220.jpg';
import gamesGardenImg from '../assets/images/games_garden_quiz_3d_1796813669564.jpg';
import studentWorldImg from '../assets/images/student_portal_world_3d_1796813669906.jpg';

interface PublicHomePageProps {
  settings: AcademySettings;
  isAuthenticated: boolean;
  onGoStaffLogin: () => void;
  onGoStudentAccess: () => void;
  onGoStudentPortal: () => void;
  onGoPortal: () => void;
}

interface AcademyCourseDetail {
  id: string;
  number: string;
  title: string;
  ageGroup: string;
  description: string;
  image: string;
  topics: string[];
}

interface PackagePlan {
  id: string;
  name: string;
  classesLabel: string;
  durationLabel: string;
  priceLabel: string;
  featured?: boolean;
  facilities: string[];
}

interface PublicTeacher {
  id: number;
  name: string;
}

interface HeroSlide {
  eyebrow: string;
  titleLead: string;
  titleAccent: string;
  titleTail: string;
  subtitle: string;
  image: string;
  cardCaption: string;
  cardTag: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    eyebrow: 'Certified Male & Female Qaris · Worldwide',
    titleLead: 'Master',
    titleAccent: 'Tajweed',
    titleTail: 'with expert guidance',
    subtitle:
      'Perfect your recitation with dedicated one-on-one teachers. From Noorani Qaida and Iqra 1–6 to fluent Nazrah and Hifz — personalised for children and adults worldwide.',
    image: heroRoyalNavyImg,
    cardCaption: 'Live 1-on-1 Quran & Tajweed Mastery',
    cardTag: 'Interactive Student Hub',
  },
  {
    eyebrow: 'Structured International Curriculum',
    titleLead: 'Learn the',
    titleAccent: 'Noble Quran',
    titleTail: 'with confidence',
    subtitle:
      'Consistent weekly lessons paired with attendance tracking, Noorani Qaida checkpoints, Tajweed rubrics, and approved monthly parent progress reports.',
    image: heroRoyalClassroomImg,
    cardCaption: 'Connected Classroom & Progress Tracking',
    cardTag: 'Monthly Reports',
  },
  {
    eyebrow: 'Play, Learn & Earn Certificates',
    titleLead: 'Explore',
    titleAccent: 'Quran Games',
    titleTail: '& 30-level quizzes',
    subtitle:
      'Children build confidence with Sound Pad, Catch the Crab, Arabic Letter Safari, sliding puzzles, and 300 illustrated Islamic quiz challenges.',
    image: studentWorldImg,
    cardCaption: '3D Games, Arabic Letters & Quizzes',
    cardTag: 'Google & Passcode Access',
  },
];

const ACADEMY_COURSES: AcademyCourseDetail[] = [
  {
    id: 'noorani-qaida',
    number: '01',
    title: 'Noorani Qaida',
    ageGroup: 'Beginners · Ages 4+',
    description:
      'Step-by-step foundational Arabic reading course introducing letter shapes, accurate articulation (Makharij), and vowels.',
    image: lettersCardImg,
    topics: [
      '28 Arabic alphabet letters & compound forms',
      'Fatha, Kasra, Damma, Tanween & Madd basics',
      'Sukoon, Tashdeed & guided joining drills',
      'Interactive 28-letter audio practice games',
    ],
  },
  {
    id: 'iqra-books',
    number: '02',
    title: 'Iqra Books (Iqra 1 to Iqra 6)',
    ageGroup: 'Structured · Books 1–6',
    description:
      'Complete six-volume guided curriculum taking young learners seamlessly from early phonetic recognition to confident Mushaf recitation.',
    image: courseQaidaImg,
    topics: [
      'Progressive mastery through Iqra Book 1 to 6',
      'Short & long vowel transitions with fluency checks',
      'Practical Tajweed readiness before full Quran',
      'Monthly teacher checkpoint evaluations',
    ],
  },
  {
    id: 'tajweed-course',
    number: '03',
    title: 'Tajweed Course',
    ageGroup: 'All Ages · Applied Rules',
    description:
      'Beautify Quran recitation with classical precision through articulation points, nasalization rules, elongation, and stopping signs.',
    image: courseTajweedImg,
    topics: [
      'Makharij Al-Huroof & Sifaat of every letter',
      'Noon Sakinah, Meem Sakinah & Qalqalah rules',
      'All Madd categories & proper stopping (Waqf)',
      '12-point rubric Tajweed assessment feedback',
    ],
  },
  {
    id: 'quran-reading',
    number: '04',
    title: 'Quran Reading / Nazrah',
    ageGroup: 'Children & Adults · Fluency',
    description:
      'One-on-one live Quran recitation sessions guiding students line by line from Surah Al-Fatihah through fluent completion of the Mushaf.',
    image: heroQuranImg,
    topics: [
      'Daily ayah pacing & attentive teacher listening',
      'Immediate, encouraging pronunciation correction',
      'Rhythm, poise & recitation confidence building',
      'Synced monthly attendance & reading logs',
    ],
  },
  {
    id: 'hifz-ul-quran',
    number: '05',
    title: 'Hifz-ul-Quran',
    ageGroup: 'Ages 6+ · Memorization',
    description:
      'Disciplined memorization program balancing daily new lessons (Sabaq), recent review (Sabqi), and long-term Juz retention (Manzil).',
    image: courseQuranHifzImg,
    topics: [
      'Short Surah, Juz Amma & Full Quran Hifz tracks',
      'Structured daily Sabaq, Sabqi & Manzil tracking',
      'Cumulative revision tests & fluency milestones',
      'Close parent reporting on memorization progress',
    ],
  },
  {
    id: 'quran-translation',
    number: '06',
    title: 'Quran Translation',
    ageGroup: 'Youth & Adults · Meaning',
    description:
      'Connect deeply with the guidance of the Noble Quran through clear word-by-word meanings, core vocabulary, and Surah themes.',
    image: courseTranslationImg,
    topics: [
      'Clear English & Urdu conceptual meanings',
      'Key Quranic vocabulary & recurring roots',
      'Contextual Surah themes & practical reflection',
      'Guided comprehension & lesson summaries',
    ],
  },
  {
    id: 'islamic-studies',
    number: '07',
    title: 'Islamic Studies',
    ageGroup: 'Ages 5–16 · Faith & Character',
    description:
      'Balanced Islamic upbringing covering Aqeedah, Wudu & Salah fundamentals, Islamic history, and noble character (Akhlaq).',
    image: courseIslamicStudiesImg,
    topics: [
      'Five Pillars of Islam & Articles of Faith',
      'Step-by-step Wudu & daily Salah etiquette',
      'Islamic manners, kindness & honesty at home',
      'Reinforced by 30-level Islamic quiz challenges',
    ],
  },
  {
    id: 'daily-duas-kalimas',
    number: '08',
    title: 'Daily Duas and Kalimas',
    ageGroup: 'Ages 4+ · Everyday Sunnah',
    description:
      'Build the beautiful habit of remembering Allah every day with the Six Kalimas and authentic Masnoon supplications with meanings.',
    image: courseDailyDuasImg,
    topics: [
      'All Six Kalimas with clear translation',
      'Duas for waking, meals, masjid, travel & sleep',
      'Duas for parents & seeking beneficial knowledge',
      'Interactive Daily Dua Challenge & memory games',
    ],
  },
  {
    id: 'islamic-stories',
    number: '09',
    title: 'Islamic Stories for Kids',
    ageGroup: 'Ages 4–12 · Inspiration',
    description:
      'Memorable, age-appropriate stories from the lives of the Prophets and Companions that inspire faith, courage, and gratitude.',
    image: heroJoyImg,
    topics: [
      'Stories of Prophets Adam, Nuh, Ibrahim, Musa & Isa',
      'Loving lessons from the Seerah of Muhammad ﷺ',
      'Gentle moral reflection & interactive discussion',
      'Fun quiz levels & milestone certificates',
    ],
  },
];

const PACKAGE_PLANS: PackagePlan[] = [
  {
    id: 'foundation',
    name: 'Weekend / 2-Day Plan',
    classesLabel: '2 Classes per Week (8 / Month)',
    durationLabel: '30 Minutes per Live 1-on-1 Class',
    priceLabel: 'Custom Fee · Confirmed per Family & Currency',
    facilities: [
      'Live 1-on-1 certified teacher session',
      'Flexible timezone & weekend slot choices',
      'Full access to Quran Games, Duas & Arabic Letters',
      'Monthly progress report for parents',
    ],
  },
  {
    id: 'standard',
    name: 'Standard / 3-Day Plan',
    classesLabel: '3 Classes per Week (12 / Month)',
    durationLabel: '30 Minutes per Live 1-on-1 Class',
    priceLabel: 'Custom Fee · Confirmed per Family & Currency',
    featured: true,
    facilities: [
      'Balanced weekly pace for Qaida, Iqra & Tajweed',
      'Dedicated male or female instructor option',
      '30-Level Islamic Quiz & certificate access',
      'Sibling & family schedule coordination',
    ],
  },
  {
    id: 'intensive',
    name: 'Intensive / 5-Day Plan',
    classesLabel: '5 Classes per Week (20 / Month)',
    durationLabel: '30–45 Minutes per Live 1-on-1 Class',
    priceLabel: 'Custom Fee · Confirmed per Family & Currency',
    facilities: [
      'Ideal for Hifz-ul-Quran & fluent Nazrah progress',
      'Daily Sabaq, Sabqi & Manzil revision tracking',
      'Priority scheduling & make-up class flexibility',
      'Detailed monthly Tajweed & memorization snapshot',
    ],
  },
];

const WHY_CHOOSE_FEATURES = [
  {
    title: 'Qualified Quran Teachers',
    desc: 'Structured instruction led by vetted scholars and reciters trained in Tajweed and child-friendly pedagogy.',
    icon: GraduationCap,
  },
  {
    title: 'Personalized Online Classes',
    desc: 'Lessons paced thoughtfully around each student’s age, level, native language, and learning goals.',
    icon: Sparkles,
  },
  {
    title: 'Flexible Class Timings',
    desc: 'Convenient time slots coordinated seamlessly across UK, Europe, North America, Gulf, and Asia.',
    icon: Clock,
  },
  {
    title: 'One-to-One Learning',
    desc: 'Undivided individual teacher attention ensuring clarity, patience, and strong teacher-student rapport.',
    icon: UserCheck,
  },
  {
    title: 'Student Progress Tracking',
    desc: 'Live attendance, Noorani Qaida checkpoints, Hifz revision logs, and approved monthly parent reports.',
    icon: FileText,
  },
  {
    title: 'Interactive Learning',
    desc: 'Connected 3D Quran games, 28 Arabic letter activities, sliding puzzles, and 30-level quizzes.',
    icon: Gamepad2,
  },
  {
    title: 'Courses for Children and Adults',
    desc: 'Dedicated Beginner Qaida & stories for young kids alongside Tajweed, Nazrah, and translation for adults.',
    icon: Users,
  },
  {
    title: 'International Online Education',
    desc: 'A unified academy platform built for Muslim households connecting securely from anywhere in the world.',
    icon: Globe2,
  },
];

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About Us' },
  { id: 'courses', label: 'Courses' },
  { id: 'live-classes', label: 'Live Classes' },
  { id: 'games-showcase', label: 'Games & Quizzes' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'resources', label: 'Resources' },
  { id: 'contact', label: 'Contact Us' },
] as const;

const RevealOnScroll: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`${visible ? 'reveal-slow-visible' : 'reveal-slow-hidden'} ${className}`}
    >
      {children}
    </div>
  );
};

export const PublicHomePage: React.FC<PublicHomePageProps> = ({
  settings,
  isAuthenticated,
  onGoStaffLogin,
  onGoStudentAccess,
  onGoStudentPortal,
  onGoPortal,
}) => {
  const [heroIdx, setHeroIdx] = useState(0);
  const [selectedCourse, setSelectedCourse] = useState<AcademyCourseDetail | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [facultyList, setFacultyList] = useState<PublicTeacher[]>([]);
  const {
    isAdmin,
    visualEditMode,
    setVisualEditMode,
    courses: cmsCourses,
    getText,
    getButton,
    getImage,
    getColor,
  } = useCms();

  // Registration form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAge, setRegAge] = useState('');
  const [regCourse, setRegCourse] = useState('Noorani Qaida');
  const [regPackage, setRegPackage] = useState('Standard / 3-Day Plan');
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regResult, setRegResult] = useState<{ ok: boolean; msg: string } | null>(null);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactResult, setContactResult] = useState<{ ok: boolean; msg: string } | null>(null);

  // Slow-motion Hero slider (6.5s interval)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/public/showcase')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.teachers)) {
          setFacultyList(data.teachers);
        }
      })
      .catch(() => {
        // fallback cleanly to editable faculty slots
      });
    return () => {
      active = false;
    };
  }, []);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleEnrollPlan = (packageName: string, courseTitle?: string) => {
    setRegPackage(packageName);
    if (courseTitle) setRegCourse(courseTitle);
    scrollToSection('registration');
  };

  const handleRegistrationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegResult(null);
    if (!regName.trim() || (!regPhone.trim() && !regEmail.trim())) {
      setRegResult({
        ok: false,
        msg: 'Please enter the student name and at least a phone/WhatsApp number or email.',
      });
      return;
    }
    setRegSubmitting(true);
    try {
      const res = await fetch('/api/public/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName.trim(),
          email: regEmail.trim(),
          phone: regPhone.trim(),
          age: regAge.trim(),
          course: regCourse,
          packageName: regPackage,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRegResult({ ok: false, msg: data?.error || 'Could not submit registration.' });
      } else {
        setRegResult({
          ok: true,
          msg: 'JazakAllahu Khayran! Your registration request has been sent to our Academy Administration.',
        });
        setRegName('');
        setRegEmail('');
        setRegPhone('');
        setRegAge('');
      }
    } catch {
      setRegResult({ ok: false, msg: 'Network error. Please try again or reach us on WhatsApp.' });
    } finally {
      setRegSubmitting(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactResult(null);
    const trimmedName = contactName.trim();
    const trimmedEmail = contactEmail.trim();
    const trimmedMessage = contactMessage.trim();
    if (trimmedName.length < 2 || !trimmedEmail || trimmedMessage.length < 3) {
      setContactResult({ ok: false, msg: 'Please fill in your name, valid email, and message.' });
      return;
    }
    setContactSubmitting(true);
    let firestoreId = '';
    try {
      try {
        firestoreId = await saveContactMessageToFirestore({
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
          source: 'public_home',
        });
      } catch (fsErr) {
        console.warn('Firestore contact_messages fallback to API:', fsErr);
      }

      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
          firestoreId,
          source: 'public_home',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok && !firestoreId) {
        setContactResult({ ok: false, msg: data?.error || 'Could not send message.' });
      } else {
        const visitorEmailSent = Boolean(data?.emailResult?.visitorSent);
        setContactResult({
          ok: true,
          msg: visitorEmailSent
            ? 'JazakAllahu Khayran! Message saved & confirmation email sent to your inbox.'
            : 'Message received! Our team will respond shortly InShaAllah.',
        });
        setContactName('');
        setContactEmail('');
        setContactMessage('');
      }
    } catch {
      if (firestoreId) {
        setContactResult({
          ok: true,
          msg: 'Message received! Our team will respond shortly InShaAllah.',
        });
        setContactName('');
        setContactEmail('');
        setContactMessage('');
      } else {
        setContactResult({ ok: false, msg: 'Network error. Please message us on WhatsApp or email.' });
      }
    } finally {
      setContactSubmitting(false);
    }
  };

  const academyDisplayName = getText('brand_name', settings.academyName);
  const academyEmail = getText('contact_email', settings.email || 'info.ahlulquranacademy@gmail.com');
  const contactPhone = getText('contact_phone', settings.phone || '+92 311 1137113');
  const whatsappDigits = contactPhone.replace(/[^0-9]/g, '') || '923111137113';
  const academyAddress = getText('contact_address', 'Khanna Rd, Sadiqabad, Rawalpindi, 46300, Pakistan');
  const academyPlusCode = getText('contact_plus_code', 'J3HQ+XM Rawalpindi, Pakistan');
  const goldAccentColor = getColor('theme_accent_gold', '#d4a437');
  const mapsDirectionsUrl =
    'https://www.google.com/maps/search/?api=1&query=Khanna+Rd,+Sadiqabad,+Rawalpindi,+46300,+Pakistan';
  const mapsEmbedUrl =
    'https://maps.google.com/maps?q=Khanna+Rd,+Sadiqabad,+Rawalpindi,+46300,+Pakistan&t=&z=15&ie=UTF8&iwloc=&output=embed';

  const currentSlide = HERO_SLIDES[heroIdx];
  const heroPrimaryBtn = getButton('hero_primary_cta', 'Book a Free Trial', '#registration');
  const heroSecondaryBtn = getButton(
    'hero_secondary_cta',
    'Play Games Free',
    '/games'
  );

  const navigateOrScroll = (url: string, fallbackAction?: () => void) => {
    const clean = sanitizeCmsHref(url);
    if (clean.startsWith('#')) {
      scrollToSection(clean.slice(1));
      return;
    }
    if (clean.startsWith('/')) {
      window.history.pushState({}, '', clean);
      window.dispatchEvent(new PopStateEvent('popstate'));
      return;
    }
    if (clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('mailto:') || clean.startsWith('tel:')) {
      window.location.assign(clean);
      return;
    }
    fallbackAction?.();
  };

  const resolvedCourses: AcademyCourseDetail[] = ACADEMY_COURSES.map((base, idx) => {
    const ov = cmsCourses[base.id];
    if (!ov) return base;
    return {
      id: base.id,
      number: base.number,
      title: ov.title || base.title,
      ageGroup: ov.badge || base.ageGroup,
      description: ov.description || base.description,
      image: ov.imageUrl || base.image,
      topics: ov.features?.length ? ov.features : base.topics,
      _sortOrder: ov.sortOrder ?? idx,
      _visible: ov.visible,
    } as AcademyCourseDetail & { _sortOrder?: number; _visible?: boolean };
  }).filter((c: any) => c._visible !== false);

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#1d2b53]">
      {/* SINGLE-ROW THREE-ZONE ACADEMY HEADER (Royal Navy & Gold) */}
      <header className="sticky top-0 z-40 border-b border-[#dbe4f3] bg-white/95 shadow-xs backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Zone 1: Academy Logo & Name */}
          <EditableSlot
            target={{
              targetType: 'block',
              blockId: 'brand_name',
              label: 'Academy Header Name',
              kind: 'text',
              defaultValue: settings.academyName,
            }}
          >
            <button
              type="button"
              onClick={() => scrollToSection('home')}
              className="flex min-w-0 shrink-0 cursor-pointer items-center gap-3 text-left"
            >
              <img
                src={settings.logoUrl}
                alt={academyDisplayName}
                referrerPolicy="no-referrer"
                className="h-10 w-10 shrink-0 rounded-full border-2 border-[#d4a437] object-cover"
              />
              <span className="font-display whitespace-nowrap text-xl font-bold tracking-tight text-[#0b1b3d] sm:text-2xl">
                {academyDisplayName}
              </span>
            </button>
          </EditableSlot>

          {/* Zone 2: Smooth-Scroll Links on ONE Home Page */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-4 text-[13px] font-semibold text-[#334155] xl:flex"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="cursor-pointer whitespace-nowrap py-1 transition hover:text-[#1e40af]"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Student Portal + Staff Login CTAs + Mobile Drawer Button */}
          <div className="flex shrink-0 items-center gap-2">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onGoPortal}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0b1b3d] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#16306a] whitespace-nowrap sm:text-sm"
              >
                Open Hub
                <ArrowRight className="h-4 w-4 text-[#fde047]" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onGoStudentPortal}
                  className="hidden cursor-pointer items-center gap-1.5 rounded-xl border border-[#16306a] bg-[#eff6ff] px-3.5 py-2 text-xs font-bold text-[#0b1b3d] transition hover:bg-[#dbeafe] sm:inline-flex whitespace-nowrap"
                >
                  <GraduationCap className="h-3.5 w-3.5 text-[#1e40af]" />
                  Student Portal
                </button>
                <button
                  type="button"
                  onClick={onGoStaffLogin}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0b1b3d] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#16306a] whitespace-nowrap sm:text-sm"
                >
                  <Lock className="h-3.5 w-3.5 text-[#d4a437]" />
                  Staff Login
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#dbe4f3] bg-white text-[#0b1b3d] xl:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#dbe4f3] bg-white px-5 py-4 xl:hidden">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-bold text-[#1d2b53] hover:bg-[#eff6ff] hover:text-[#1e40af]"
                >
                  {item.label}
                </button>
              ))}
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onGoStudentPortal();
                  }}
                  className="cursor-pointer rounded-xl bg-[#eff6ff] px-3 py-2 text-left text-xs font-bold text-[#0b1b3d] sm:hidden"
                >
                  Student Portal
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* SECTION 1: MONUMENTAL 3D ROYAL NAVY SLOW-MOTION SLIDING HERO */}
      <section
        id="home"
        className="relative min-h-[600px] overflow-hidden bg-[#050f26] text-white"
      >
        {/* Crossfading Slow-Motion Background Slides */}
        {HERO_SLIDES.map((slide, idx) => (
          <div
            key={slide.eyebrow}
            aria-hidden={idx !== heroIdx}
            className={`pointer-events-none absolute inset-0 transition-opacity duration-[1600ms] ease-out ${
              idx === heroIdx ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              src={slide.image}
              alt=""
              referrerPolicy="no-referrer"
              className="hero-slow-zoom h-full w-full object-cover opacity-35"
            />
          </div>
        ))}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050f26]/95 via-[#0b1b3d]/82 to-[#16306a]/65" />
        <div className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-[#d4a437]/15 blur-3xl" />

        {/* Subtle Arabic Bismillah Archway */}
        <div
          aria-hidden="true"
          className="font-arabic pointer-events-none absolute left-1/2 top-5 -translate-x-1/2 whitespace-nowrap text-5xl font-bold tracking-wider text-[#d4a437]/15 sm:text-7xl"
        >
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Big Typography Column (Synced with Active Slide) */}
            <div key={heroIdx} className="hero-caption-enter lg:col-span-6">
              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: `hero_slide_${heroIdx}_eyebrow`,
                  label: `Hero Slide ${heroIdx + 1} Tagline`,
                  kind: 'text',
                  defaultValue: currentSlide.eyebrow,
                }}
              >
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#d4a437]/45 bg-[#0b1b3d]/80 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#fde047] backdrop-blur-xs">
                  <Moon className="h-3.5 w-3.5 fill-[#fde047]" />
                  <span>{getText(`hero_slide_${heroIdx}_eyebrow`, currentSlide.eyebrow)}</span>
                </div>
              </EditableSlot>

              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: `hero_slide_${heroIdx}_title`,
                  label: `Hero Slide ${heroIdx + 1} Headline`,
                  kind: 'text',
                  defaultValue: `${currentSlide.titleLead} ${currentSlide.titleAccent} ${currentSlide.titleTail}`,
                }}
              >
                <h1
                  className="font-display mt-5 font-bold leading-[1.03] text-white text-balance"
                  style={{ fontSize: 'clamp(2.65rem, 5vw, 4.35rem)' }}
                >
                  {getText(
                    `hero_slide_${heroIdx}_title`,
                    `${currentSlide.titleLead} ${currentSlide.titleAccent} ${currentSlide.titleTail}`
                  ) === `${currentSlide.titleLead} ${currentSlide.titleAccent} ${currentSlide.titleTail}` ? (
                    <>
                      {currentSlide.titleLead}{' '}
                      <span className="text-[#facc15]">{currentSlide.titleAccent}</span>{' '}
                      {currentSlide.titleTail}
                    </>
                  ) : (
                    getText(
                      `hero_slide_${heroIdx}_title`,
                      `${currentSlide.titleLead} ${currentSlide.titleAccent} ${currentSlide.titleTail}`
                    )
                  )}
                </h1>
              </EditableSlot>

              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: `hero_slide_${heroIdx}_subtitle`,
                  label: `Hero Slide ${heroIdx + 1} Description`,
                  kind: 'text',
                  defaultValue: currentSlide.subtitle,
                }}
              >
                <p className="mt-5 max-w-xl text-base leading-relaxed text-[#dbeafe] sm:text-lg">
                  {getText(`hero_slide_${heroIdx}_subtitle`, currentSlide.subtitle)}
                </p>
              </EditableSlot>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <EditableSlot
                  target={{
                    targetType: 'block',
                    blockId: 'hero_primary_cta',
                    label: 'Hero Primary Button',
                    kind: 'button',
                    defaultValue: 'Book a Free Trial',
                    defaultLinkUrl: '#registration',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => navigateOrScroll(heroPrimaryBtn.url, () => scrollToSection('registration'))}
                    style={heroPrimaryBtn.color ? { background: heroPrimaryBtn.color } : undefined}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gold-gradient px-6 py-3.5 text-sm font-extrabold text-[#0b1b3d] shadow-[0_16px_32px_-10px_rgba(212,164,55,0.65)] transition hover:brightness-105 whitespace-nowrap sm:text-base"
                  >
                    <BookOpen className="h-4 w-4" />
                    {heroPrimaryBtn.label}
                  </button>
                </EditableSlot>
                <EditableSlot
                  target={{
                    targetType: 'block',
                    blockId: 'hero_secondary_cta',
                    label: 'Hero Secondary Button',
                    kind: 'button',
                    defaultValue: 'Play Games Free',
                    defaultLinkUrl: '/games',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => navigateOrScroll(heroSecondaryBtn.url, onGoStudentAccess)}
                    style={heroSecondaryBtn.color ? { backgroundColor: heroSecondaryBtn.color } : undefined}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white hover:text-[#0b1b3d] whitespace-nowrap sm:text-base"
                  >
                    <Gamepad2 className="h-4 w-4 text-[#fde047]" />
                    {heroSecondaryBtn.label}
                  </button>
                </EditableSlot>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/15 pt-5 text-xs font-semibold text-[#bfdbfe]">
                <span>One-to-One Live Classes</span>
                <span aria-hidden="true">·</span>
                <span>9 Structured Courses</span>
                <span aria-hidden="true">·</span>
                <span>Student Portal &amp; Reports</span>
                <span aria-hidden="true">·</span>
                <span>QuranEra Games &amp; Quizzes</span>
              </div>
            </div>

            {/* Right 3D Sliding Visual Card */}
            <div className="relative lg:col-span-6">
              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: `hero_slide_${heroIdx}_image`,
                  label: `Hero Slide ${heroIdx + 1} Showcase Image`,
                  kind: 'image',
                  defaultValue: currentSlide.cardCaption,
                  defaultImageUrl: currentSlide.image,
                }}
              >
                <div className="card-3d-navy relative overflow-hidden rounded-3xl p-2.5">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#07132e]">
                    {HERO_SLIDES.map((slide, idx) => (
                      <img
                        key={slide.cardCaption}
                        src={getImage(`hero_slide_${idx}_image`, slide.image)}
                        alt={slide.cardCaption}
                        referrerPolicy="no-referrer"
                        className={`hero-slow-zoom absolute inset-0 h-full w-full object-cover transition-opacity duration-[1600ms] ease-out ${
                          idx === heroIdx ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-3 pb-1.5 text-xs font-semibold text-[#dbeafe]">
                    <span>{getText(`hero_slide_${heroIdx}_image`, currentSlide.cardCaption)}</span>
                    <span style={{ color: goldAccentColor }} className="text-[#fde047]">{currentSlide.cardTag}</span>
                  </div>
                </div>
              </EditableSlot>

              {/* Floating 3D Bismillah Corner Card */}
              <div className="card-3d float-3d mt-4 inline-block rounded-2xl border border-[#dbe4f3] bg-white px-5 py-3 text-center text-[#0b1b3d] sm:absolute sm:-bottom-5 sm:-left-5 sm:mt-0">
                <div dir="rtl" className="font-arabic text-2xl font-bold leading-none text-[#16306a]">
                  بِسْمِ اللهِ
                </div>
                <div className="mt-1 text-[11px] font-bold text-[#5b6b8f]">In the name of Allah</div>
              </div>
            </div>
          </div>

          {/* Monumental Bottom Slide Indicator Bars */}
          <div className="mt-10 flex items-center justify-center gap-2.5">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.titleAccent}
                type="button"
                aria-label={`Show slide ${idx + 1}: ${slide.titleAccent}`}
                onClick={() => setHeroIdx(idx)}
                className={`h-2 cursor-pointer rounded-full transition-all duration-700 ${
                  idx === heroIdx ? 'w-10 bg-[#facc15]' : 'w-4 bg-white/30 hover:bg-white/60'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2: ABOUT OUR ACADEMY (Shining White + Navy 3D Depth) */}
      <section
        id="about"
        className="bg-shining-white relative border-b border-[#e4eaf5] py-16 sm:py-20"
      >
        <RevealOnScroll className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[2.5px] text-[#9a6b00]">
              About Us
            </p>
            <EditableSlot
              target={{
                targetType: 'block',
                blockId: 'about_heading',
                label: 'About Us Heading',
                kind: 'text',
                defaultValue: 'About Our Academy',
              }}
            >
              <h2 className="font-display mt-2 text-3xl font-bold text-[#0b1b3d] sm:text-5xl text-balance">
                {getText('about_heading', 'About Our Academy')}
              </h2>
            </EditableSlot>
            <EditableSlot
              target={{
                targetType: 'block',
                blockId: 'about_subheading',
                label: 'About Us Subtitle',
                kind: 'text',
                defaultValue:
                  'Dedicated to spreading the knowledge of the Holy Quran worldwide with excellence, warmth, and authenticity.',
              }}
            >
              <p className="mt-3 text-sm leading-relaxed text-[#5b6b8f] sm:text-base">
                {getText(
                  'about_subheading',
                  'Dedicated to spreading the knowledge of the Holy Quran worldwide with excellence, warmth, and authenticity.'
                )}
              </p>
            </EditableSlot>
          </div>

          {/* Two-Column Academy Intro & Image */}
          <div className="mt-12 grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: 'about_image',
                  label: 'About Section Photo',
                  kind: 'image',
                  defaultValue: 'Ahlul Quran Academy learning environment',
                  defaultImageUrl: aboutClassroomImg,
                }}
              >
                <div className="card-3d overflow-hidden rounded-3xl p-2">
                  <img
                    src={getImage('about_image', aboutClassroomImg)}
                    alt="Ahlul Quran Academy learning environment"
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                  />
                </div>
              </EditableSlot>
            </div>

            <div className="lg:col-span-7">
              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: 'about_intro_title',
                  label: 'About Intro Title',
                  kind: 'text',
                  defaultValue: `${academyDisplayName} — Structured Teaching & Sincere Guidance`,
                }}
              >
                <h3 className="font-display text-2xl font-bold text-[#0b1b3d] sm:text-3xl">
                  {getText(
                    'about_intro_title',
                    `${academyDisplayName} — Structured Teaching & Sincere Guidance`
                  )}
                </h3>
              </EditableSlot>
              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: 'about_intro_p1',
                  label: 'About Paragraph 1',
                  kind: 'text',
                  defaultValue:
                    'Our academy unites traditional Quranic scholarship with thoughtfully designed modern online learning tools. Whether a child is learning their very first Arabic letter in Noorani Qaida or an adult is refining Tajweed and Quran translation, every student receives steady, encouraging mentorship tailored to their pace.',
                }}
              >
                <p className="mt-3 text-base leading-relaxed text-[#334155]">
                  {getText(
                    'about_intro_p1',
                    'Our academy unites traditional Quranic scholarship with thoughtfully designed modern online learning tools. Whether a child is learning their very first Arabic letter in Noorani Qaida or an adult is refining Tajweed and Quran translation, every student receives steady, encouraging mentorship tailored to their pace.'
                  )}
                </p>
              </EditableSlot>
              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: 'about_intro_p2',
                  label: 'About Paragraph 2',
                  kind: 'text',
                  defaultValue:
                    'Enrolled students log into their dedicated Student Portal via teacher-assigned passcodes to track lessons, homework, and official reports—while families and guests can explore Quran games, Arabic Letters, and 30-level Islamic quizzes seamlessly.',
                }}
              >
                <p className="mt-3 text-sm leading-relaxed text-[#5b6b8f]">
                  {getText(
                    'about_intro_p2',
                    'Enrolled students log into their dedicated Student Portal via teacher-assigned passcodes to track lessons, homework, and official reports—while families and guests can explore Quran games, Arabic Letters, and 30-level Islamic quizzes seamlessly.'
                  )}
                </p>
              </EditableSlot>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('courses')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0b1b3d] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#16306a]"
                >
                  Browse All 9 Courses
                  <ArrowRight className="h-4 w-4 text-[#d4a437]" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('registration')}
                  className="cursor-pointer rounded-xl border border-[#16306a]/30 bg-white px-5 py-2.5 text-sm font-bold text-[#0b1b3d] transition hover:bg-[#eff6ff]"
                >
                  Request Trial Assessment
                </button>
              </div>
            </div>
          </div>

          {/* 3 Pillar Cards: Mission, Vision, Teaching Approach */}
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            <div className="card-3d card-3d-hover rounded-2xl p-7">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#0b1b3d] text-white">
                <Sparkles className="h-6 w-6 text-[#fde047]" />
              </div>
              <h3 className="font-display mt-5 text-2xl font-bold text-[#0b1b3d]">Our Mission</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#5b6b8f]">
                To provide authentic Quranic education to students worldwide, making reciting, memorizing, and understanding Allah’s Book accessible, encouraging, and deeply meaningful for every family.
              </p>
            </div>

            <div className="card-3d card-3d-hover rounded-2xl p-7">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#0b1b3d] text-white">
                <Moon className="h-6 w-6 text-[#fde047]" />
              </div>
              <h3 className="font-display mt-5 text-2xl font-bold text-[#0b1b3d]">Our Vision</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#5b6b8f]">
                To nurture a confident global community of young and adult learners whose hearts are anchored in the Noble Quran, guided by accurate Tajweed and noble Islamic character.
              </p>
            </div>

            <div className="card-3d card-3d-hover rounded-2xl p-7">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#0b1b3d] text-white">
                <BookOpen className="h-6 w-6 text-[#fde047]" />
              </div>
              <h3 className="font-display mt-5 text-2xl font-bold text-[#0b1b3d]">
                Our Teaching Approach
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#5b6b8f]">
                Patient one-to-one live instruction paired with structured lesson logs, gentle recitation feedback, interactive revision games, and monthly parent progress summaries.
              </p>
            </div>
          </div>
        </RevealOnScroll>
      </section>

      {/* SECTION 3: OUR TEACHERS */}
      <section id="teachers" className="border-b border-[#e4eaf5] bg-white py-16">
        <RevealOnScroll className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[2.5px] text-[#9a6b00]">
              Our Faculty
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#0b1b3d] sm:text-4xl">
              Our Teachers
            </h2>
            <p className="mt-2.5 text-sm text-[#5b6b8f] sm:text-base">
              Dedicated male and female instructors guiding students with sincerity, patience, and structured curriculum accountability.
            </p>
          </div>

          {facultyList.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {facultyList.map((teacher) => (
                <article
                  key={teacher.id}
                  className="card-3d card-3d-hover flex flex-col rounded-2xl bg-[#f8fafd] p-6"
                >
                  <div className="flex items-center gap-4">
                    <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-[#d4a437]/45 bg-[#0b1b3d] font-display text-2xl font-bold text-[#fde047]">
                      {teacher.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-display text-2xl font-bold text-[#0b1b3d]">
                        {teacher.name}
                      </h3>
                      <div className="text-xs font-bold text-[#1e40af]">
                        Active Academy Instructor
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 space-y-1.5 border-t border-[#e4eaf5] pt-4 text-xs text-[#5b6b8f]">
                    <div>
                      <strong className="text-[#0b1b3d]">Qualification:</strong> Configured in Academy ERP
                    </div>
                    <div>
                      <strong className="text-[#0b1b3d]">Experience:</strong> Live 1-on-1 Online Instruction
                    </div>
                    <div>
                      <strong className="text-[#0b1b3d]">Specialization:</strong> Qaida, Nazrah, Tajweed &amp; Hifz
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  role: 'Senior Quran & Tajweed Instructor',
                  spec: 'Noorani Qaida, Nazrah & Applied Tajweed',
                  slot: 'Male & Female Faculty Assigned per Student Preference',
                },
                {
                  role: 'Hifz-ul-Quran & Revision Specialist',
                  spec: 'Sabaq, Sabqi & Manzil Memorization Supervision',
                  slot: 'Structured Daily Memorization & Progress Tracking',
                },
                {
                  role: 'Children’s Islamic Studies Mentor',
                  spec: 'Iqra 1–6, Daily Duas, Kalimas & Islamic Stories',
                  slot: 'Patient Child-Friendly One-on-One Teaching',
                },
              ].map((template) => (
                <article
                  key={template.role}
                  className="card-3d card-3d-hover flex flex-col rounded-2xl bg-[#f8fafd] p-6"
                >
                  <div className="flex items-center gap-4">
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[#d4a437]/40 bg-[#0b1b3d] text-[#fde047]">
                      <GraduationCap className="h-7 w-7" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#0b1b3d]">
                        {template.role}
                      </h3>
                      <div className="text-xs font-semibold text-[#1e40af]">
                        Verified Faculty Profile
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 space-y-1.5 border-t border-[#e4eaf5] pt-4 text-xs text-[#5b6b8f]">
                    <div>
                      <strong className="text-[#0b1b3d]">Qualification &amp; Experience:</strong> Managed by Academy Owner in Teachers Directory
                    </div>
                    <div>
                      <strong className="text-[#0b1b3d]">Specialization:</strong> {template.spec}
                    </div>
                    <div>
                      <strong className="text-[#0b1b3d]">Availability:</strong> {template.slot}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </RevealOnScroll>
      </section>

      {/* SECTION 4: WHY CHOOSE AHLUL QURAN ACADEMY? */}
      <section id="why-us" className="border-b border-[#e4eaf5] bg-[#eff5fc] py-16">
        <RevealOnScroll className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[2.5px] text-[#1e40af]">
              Our Distinction
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#0b1b3d] sm:text-4xl">
              Why Choose {settings.academyName}?
            </h2>
            <p className="mt-2.5 text-sm text-[#5b6b8f] sm:text-base">
              Thoughtfully organized classes, trusted communication, and engaging digital tools under one roof.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="card-3d card-3d-hover rounded-2xl bg-white p-6"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#eff6ff] text-[#16306a]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#0b1b3d]">{feat.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5b6b8f]">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </RevealOnScroll>
      </section>

      {/* SECTION 5: COMPLETE 9 COURSES */}
      <section
        id="courses"
        className="relative border-b border-[#e4eaf5] bg-gradient-to-r from-[#ffffff] via-[#f8fafd] to-[#eef4fc] py-16 sm:py-20"
      >
        <RevealOnScroll className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[2.5px] text-[#9a6b00]">
              Our Courses
            </p>
            <EditableSlot
              target={{
                targetType: 'block',
                blockId: 'courses_heading',
                label: 'Courses Section Title',
                kind: 'text',
                defaultValue: 'Our Online Quran Classes for Kids and Adults',
              }}
            >
              <h2 className="font-display mt-2 text-3xl font-bold text-[#0b1b3d] sm:text-5xl text-balance">
                {getText('courses_heading', 'Our Online Quran Classes for Kids and Adults')}
              </h2>
            </EditableSlot>
            <EditableSlot
              target={{
                targetType: 'block',
                blockId: 'courses_subtitle',
                label: 'Courses Section Subtitle',
                kind: 'text',
                defaultValue:
                  'Comprehensive Quranic and Islamic curriculum tailored to every age and learning pace.',
              }}
            >
              <p className="mt-3 text-sm text-[#5b6b8f] sm:text-base">
                {getText(
                  'courses_subtitle',
                  'Comprehensive Quranic and Islamic curriculum tailored to every age and learning pace.'
                )}
              </p>
            </EditableSlot>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {resolvedCourses.map((course, idx) => {
              const cmsCourseDefault: CmsCourseItem = {
                courseId: course.id,
                title: course.title,
                badge: course.ageGroup,
                duration: '30-45 min · 1-on-1',
                description: course.description,
                features: course.topics,
                imageUrl: course.image,
                ctaLabel: 'Explore Course',
                ctaUrl: '#registration',
                accentColor: '#0b1b3d',
                sortOrder: idx,
                visible: true,
              };
              return (
                <EditableSlot
                  key={course.id}
                  target={{
                    targetType: 'course',
                    blockId: course.id,
                    label: `Course Card: ${course.title}`,
                    kind: 'section',
                    defaultValue: course.title,
                    defaultCourse: cmsCourseDefault,
                  }}
                >
                  <article className="card-3d card-3d-hover flex h-full flex-col overflow-hidden rounded-2xl bg-white">
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#eff6ff]">
                      <img
                        src={course.image}
                        alt={course.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition duration-500 hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <div className="text-xs font-bold text-[#9a6b00]">
                        {course.number} · {course.ageGroup}
                      </div>
                      <h3 className="font-display mt-1 text-2xl font-bold text-[#0b1b3d]">
                        {course.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#5b6b8f] sm:text-sm">
                        {course.description}
                      </p>

                      <ul className="mt-4 flex-1 space-y-1.5 border-t border-[#eff4fc] pt-4 text-xs font-medium text-[#1d2b53]">
                        {course.topics.map((topic) => (
                          <li key={topic} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d4a437]" />
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        type="button"
                        onClick={() => setSelectedCourse(course)}
                        className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0b1b3d] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#16306a] sm:text-sm"
                      >
                        {cmsCourses[course.id]?.ctaLabel || 'Explore Course'}
                        <ArrowRight className="h-4 w-4 text-[#d4a437]" />
                      </button>
                    </div>
                  </article>
                </EditableSlot>
              );
            })}
          </div>
        </RevealOnScroll>
      </section>

      {/* SECTION 6: LIVE CLASSES SECTION */}
      <section id="live-classes" className="border-b border-[#e4eaf5] bg-white py-16">
        <RevealOnScroll className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[2px] text-[#1e40af]">
              <Video className="h-4 w-4" />
              <span>Interactive Live Classes</span>
            </div>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#0b1b3d] sm:text-4xl">
              Live One-to-One Online Quran Classes
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569] sm:text-base">
              Learn comfortably from home with attentive live sessions structured around consistent weekly recitation, pronunciation clarity, and encouraging teacher guidance.
            </p>

            <ul className="mt-6 space-y-3 text-sm font-semibold text-[#1d2b53]">
              {[
                'One-to-one Quran learning tailored to student pace',
                'Qualified male and female teachers, where applicable',
                'Flexible class scheduling across global timezones',
                'Personalized learning plans from Qaida to Hifz & Translation',
                'Student progress monitoring & monthly family reports',
              ].map((point) => (
                <li key={point} className="flex items-center gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#eff6ff] text-[#1e40af]">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('registration')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0b1b3d] px-6 py-3.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#16306a]"
              >
                Join Classes
                <ArrowRight className="h-4 w-4 text-[#fde047]" />
              </button>
              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#d4a437] bg-[#f8fafd] px-6 py-3.5 text-sm font-bold text-[#0b1b3d] transition hover:bg-[#eff6ff]"
              >
                <MessageCircle className="h-4 w-4 text-[#1e40af]" />
                WhatsApp Inquiry
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="card-3d overflow-hidden rounded-3xl bg-[#f8fafd] p-2.5">
              <img
                src={liveOnlineClassImg}
                alt="Live one-to-one online Quran class setup"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full rounded-2xl object-cover"
              />
            </div>
          </div>
        </RevealOnScroll>
      </section>

      {/* SECTION 7: GAMES & QUIZZES SHOWCASE (3D Royal Navy + Gold World) */}
      <section
        id="games-showcase"
        className="bg-navy-world relative overflow-hidden py-16 text-white sm:py-20"
      >
        <img
          src={studentWorldImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-18 mix-blend-luminosity"
        />
        <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-[#d4a437]/20 blur-3xl" />

        <RevealOnScroll className="relative z-10 mx-auto max-w-7xl px-5 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#d4a437]/40 bg-white/10 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[2px] text-[#fde047] backdrop-blur-xs">
                <Gamepad2 className="h-4 w-4" />
                <span>Children’s Interactive Studio</span>
              </div>
              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: 'games_section_title',
                  label: 'Games Showcase Heading',
                  kind: 'text',
                  defaultValue: 'Learn, Play & Explore!',
                }}
              >
                <h2 className="font-kids mt-3 text-4xl font-bold text-white sm:text-5xl">
                  {getText('games_section_title', 'Learn, Play & Explore!')}
                </h2>
              </EditableSlot>
              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: 'games_section_desc',
                  label: 'Games Showcase Description',
                  kind: 'text',
                  defaultValue:
                    'Anyone can jump right into QuranEra-inspired Arabic games, sliding puzzles, Arabic Letters Safari, and 30-level quizzes with no login required—or sign in with Google or your Student Portal passcode to sync progress.',
                }}
              >
                <p className="mt-3 text-base leading-relaxed text-[#dbeafe]">
                  {getText(
                    'games_section_desc',
                    'Anyone can jump right into QuranEra-inspired Arabic games, sliding puzzles, Arabic Letters Safari, and 30-level quizzes with no login required—or sign in with Google or your Student Portal passcode to sync progress.'
                  )}
                </p>
              </EditableSlot>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigateOrScroll('/games', onGoStudentAccess)}
                className="font-kids inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#facc15] px-7 py-4 text-base font-bold text-[#0b1b3d] shadow-[0_14px_30px_-10px_rgba(250,204,21,0.65)] transition hover:scale-[1.02]"
              >
                <Gamepad2 className="h-5 w-5" />
                Play Games Now
              </button>
              <button
                type="button"
                onClick={() => navigateOrScroll('/quizzes', onGoStudentAccess)}
                className="font-kids inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/35 bg-white/10 px-6 py-4 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                <Trophy className="h-5 w-5 text-[#fde047]" />
                30-Level Quizzes
              </button>
            </div>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <article className="card-3d-hover overflow-hidden rounded-3xl border-2 border-white/40 bg-white text-[#0b1b3d] shadow-xl">
              <img
                src={studentWorldImg}
                alt="Mosque & Islamic learning islands world"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="p-6">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0284c7]">
                  <Compass className="h-4 w-4" />
                  Arabic Letters Safari
                </div>
                <h3 className="font-kids mt-1.5 text-xl font-bold text-[#0b1b3d]">
                  28 Huroof Soundboard &amp; Map
                </h3>
                <p className="mt-1.5 text-sm text-[#475569]">
                  Guided audio pronunciation, frog lily-pad jumps, letter balloons, and explorer stars for young beginners.
                </p>
              </div>
            </article>

            <article className="card-3d-hover overflow-hidden rounded-3xl border-2 border-white/40 bg-white text-[#0b1b3d] shadow-xl">
              <img
                src={courseQaidaImg}
                alt="Interactive Islamic games and puzzles"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="p-6">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1e40af]">
                  <Star className="h-4 w-4" />
                  QuranEra &amp; Puzzle Hub
                </div>
                <h3 className="font-kids mt-1.5 text-xl font-bold text-[#0b1b3d]">
                  Sound Pad, Crab Catch &amp; Sliding Puzzle
                </h3>
                <p className="mt-1.5 text-sm text-[#475569]">
                  Practise Sound Pad, Catch the Crab, Unlock the Gate, 3D Arabic Sliding Puzzle, Word Search &amp; Duas.
                </p>
              </div>
            </article>

            <article className="card-3d-hover overflow-hidden rounded-3xl border-2 border-white/40 bg-white text-[#0b1b3d] shadow-xl">
              <img
                src={gamesGardenImg}
                alt="Quran quiz hub and certificates"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="p-6">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#b45309]">
                  <Trophy className="h-4 w-4" />
                  Quran Quiz &amp; Certificates
                </div>
                <h3 className="font-kids mt-1.5 text-xl font-bold text-[#0b1b3d]">
                  30 Levels &amp; 6 Milestone Awards
                </h3>
                <p className="mt-1.5 text-sm text-[#475569]">
                  Explore 300 illustrated questions across Easy, Medium &amp; Hard levels and earn printable academy certificates.
                </p>
              </div>
            </article>
          </div>
        </RevealOnScroll>
      </section>

      {/* SECTION 8: PRICING AND PACKAGES */}
      <section id="pricing" className="border-b border-[#e4eaf5] bg-[#f8fafd] py-16">
        <RevealOnScroll className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[2.5px] text-[#9a6b00]">
              Pricing &amp; Packages
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#0b1b3d] sm:text-4xl">
              Flexible Class Packages
            </h2>
            <p className="mt-2.5 text-sm text-[#5b6b8f] sm:text-base">
              Choose a weekly schedule rhythm that suits your family. Exact tuition is confirmed in your local currency ({settings.defaultCurrency}) during admission.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {PACKAGE_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`card-3d-hover flex flex-col rounded-2xl border p-7 transition ${
                  plan.featured
                    ? 'border-[#16306a] bg-white shadow-[0_22px_45px_-16px_rgba(11,27,61,0.28)]'
                    : 'border-[#dbe4f3] bg-white shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-2xl font-bold text-[#0b1b3d]">{plan.name}</h3>
                  {plan.featured && (
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#9a6b00]">
                      Most Popular
                    </span>
                  )}
                </div>

                <div className="mt-3 text-sm font-extrabold text-[#1e40af] tabular-nums">
                  {plan.classesLabel}
                </div>
                <div className="mt-1 text-xs font-semibold text-[#5b6b8f]">
                  {plan.durationLabel}
                </div>

                <div className="mt-4 rounded-xl border border-[#e4eaf5] bg-[#f4f7fc] px-4 py-3 text-xs font-bold text-[#0b1b3d]">
                  {plan.priceLabel}
                </div>

                <ul className="mt-5 flex-1 space-y-2.5 text-xs font-medium text-[#334155]">
                  {plan.facilities.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1e40af]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => handleEnrollPlan(plan.name)}
                  className={`mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition ${
                    plan.featured
                      ? 'bg-[#0b1b3d] text-white hover:bg-[#16306a]'
                      : 'border border-[#0b1b3d] bg-white text-[#0b1b3d] hover:bg-[#eff6ff]'
                  }`}
                >
                  Enroll Now
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </RevealOnScroll>
      </section>

      {/* SECTION 9: LEARNING RESOURCES */}
      <section id="resources" className="border-b border-[#e4eaf5] bg-white py-16">
        <RevealOnScroll className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[2.5px] text-[#1e40af]">
              Resources
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#0b1b3d] sm:text-4xl">
              Student &amp; Parent Learning Resources
            </h2>
            <p className="mt-2.5 text-sm text-[#5b6b8f] sm:text-base">
              Connected tools helping every learner revise confidently between live sessions.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="card-3d card-3d-hover rounded-2xl bg-[#f8fafd] p-6">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#eff6ff] text-[#1e40af]">
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-[#0b1b3d]">
                Noorani Qaida &amp; Iqra Roadmap
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#5b6b8f]">
                Topic-by-topic tracking covering alphabet recognition, Harakat, Sukoon, Shaddah, and Books 1–6 checkpoints.
              </p>
              <button
                type="button"
                onClick={() => navigateOrScroll('/arabic-letters', onGoStudentAccess)}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-extrabold text-[#1e40af] hover:underline"
              >
                Open Arabic Letters Studio
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="card-3d card-3d-hover rounded-2xl bg-[#f8fafd] p-6">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#fef3c7] text-[#b45309]">
                <Award className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-[#0b1b3d]">
                30-Level Quran Quiz Guide
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#5b6b8f]">
                Illustrated Islamic knowledge questions organized across Easy, Medium, and Hard challenges leading to 6 milestone certificates.
              </p>
              <button
                type="button"
                onClick={() => navigateOrScroll('/quizzes', onGoStudentAccess)}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-extrabold text-[#9a6b00] hover:underline"
              >
                Access Quiz Challenges
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="card-3d card-3d-hover rounded-2xl bg-[#f8fafd] p-6">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#0369a1]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-[#0b1b3d]">
                Approved Student Portal &amp; Reports
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#5b6b8f]">
                Enrolled students sign in via their academy passcode to review homework, progress, and approved monthly reports.
              </p>
              <button
                type="button"
                onClick={isAuthenticated ? onGoPortal : onGoStudentPortal}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-extrabold text-[#0b1b3d] hover:underline"
              >
                Open Student Portal
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </RevealOnScroll>
      </section>

      {/* SECTION 10: JOIN US / REGISTRATION SECTION */}
      <section
        id="registration"
        className="border-b border-[#e4eaf5] bg-gradient-to-b from-[#eff5fc] via-[#f8fafd] to-[#eef4fc] py-16 sm:py-20"
      >
        <RevealOnScroll className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[2.5px] text-[#9a6b00]">
              Join Us
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#0b1b3d] sm:text-5xl">
              Register Now
            </h2>
            <p className="mt-2.5 text-sm text-[#5b6b8f] sm:text-base">
              Start your Quranic learning journey with us. Select your preferred course and schedule below.
            </p>
          </div>

          <div className="mt-12 grid items-stretch gap-8 lg:grid-cols-12">
            {/* Left Framed Photo + Corner Card */}
            <div className="relative lg:col-span-5">
              <div className="card-3d relative h-full overflow-hidden rounded-3xl p-2">
                <img
                  src={heroJoyImg}
                  alt="Join students learning Quran with certified teachers"
                  referrerPolicy="no-referrer"
                  className="h-full min-h-[280px] w-full rounded-2xl object-cover"
                />
                <div className="absolute bottom-5 left-5 right-5 flex items-center gap-3 rounded-2xl border border-[#dbe4f3] bg-white/95 p-4 shadow-md backdrop-blur-xs">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0b1b3d] text-[#fde047]">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#0b1b3d]">Join Our Students</div>
                    <div className="text-xs text-[#5b6b8f]">
                      Learning Quran with qualified teachers worldwide
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Connected Registration Form */}
            <div className="lg:col-span-7">
              <form
                onSubmit={handleRegistrationSubmit}
                className="card-3d h-full rounded-3xl bg-white p-6 sm:p-8"
              >
                <h3 className="font-display text-2xl font-bold text-[#0b1b3d]">
                  Registration Form
                </h3>
                <p className="mt-1 text-xs text-[#5b6b8f]">
                  Fill in your details below — our administration receives every inquiry live.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="reg-name"
                      className="block text-xs font-bold text-[#1d2b53]"
                    >
                      Student or Parent Full Name *
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Enter full name"
                      className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafd] px-4 py-2.5 text-sm text-[#0b1b3d] outline-hidden focus:border-[#1e40af]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-bold text-[#1d2b53]"
                    >
                      Email Address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="family@example.com"
                      className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafd] px-4 py-2.5 text-sm text-[#0b1b3d] outline-hidden focus:border-[#1e40af]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-phone"
                      className="block text-xs font-bold text-[#1d2b53]"
                    >
                      Phone / WhatsApp Number *
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+44 / +1 / +92 ..."
                      className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafd] px-4 py-2.5 text-sm text-[#0b1b3d] outline-hidden focus:border-[#1e40af]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-age"
                      className="block text-xs font-bold text-[#1d2b53]"
                    >
                      Student Age
                    </label>
                    <input
                      id="reg-age"
                      type="number"
                      min={3}
                      max={99}
                      value={regAge}
                      onChange={(e) => setRegAge(e.target.value)}
                      placeholder="e.g. 8"
                      className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafd] px-4 py-2.5 text-sm text-[#0b1b3d] outline-hidden focus:border-[#1e40af]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-course"
                      className="block text-xs font-bold text-[#1d2b53]"
                    >
                      Select Course *
                    </label>
                    <select
                      id="reg-course"
                      value={regCourse}
                      onChange={(e) => setRegCourse(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafd] px-4 py-2.5 text-sm text-[#0b1b3d] outline-hidden focus:border-[#1e40af]"
                    >
                      {ACADEMY_COURSES.map((c) => (
                        <option key={c.id} value={c.title}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="reg-package"
                      className="block text-xs font-bold text-[#1d2b53]"
                    >
                      Select Weekly Plan *
                    </label>
                    <select
                      id="reg-package"
                      value={regPackage}
                      onChange={(e) => setRegPackage(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafd] px-4 py-2.5 text-sm text-[#0b1b3d] outline-hidden focus:border-[#1e40af]"
                    >
                      {PACKAGE_PLANS.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name} — {p.classesLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {regResult && (
                  <div
                    role="status"
                    className={`mt-4 rounded-xl border px-4 py-3 text-xs font-bold ${
                      regResult.ok
                        ? 'border-[#1e40af]/30 bg-[#eff6ff] text-[#1e3a8a]'
                        : 'border-[#d04a3f]/30 bg-[#fef2f2] text-[#b91c1c]'
                    }`}
                  >
                    {regResult.msg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={regSubmitting}
                  className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0b1b3d] px-6 py-3.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#16306a] disabled:opacity-60"
                >
                  {regSubmitting ? 'Submitting Registration...' : 'Register Now'}
                  <ArrowRight className="h-4 w-4 text-[#d4a437]" />
                </button>
              </form>
            </div>
          </div>
        </RevealOnScroll>
      </section>

      {/* SECTION 11: CONTACT US */}
      <section
        id="contact"
        className="border-b border-[#e4eaf5] bg-gradient-to-b from-[#ffffff] to-[#f4f7fc] py-16 sm:py-20"
      >
        <RevealOnScroll className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[2.5px] text-[#9a6b00]">
              Contact
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#0b1b3d] sm:text-5xl">
              Contact Us
            </h2>
            <p className="mt-2.5 text-sm text-[#5b6b8f] sm:text-base">
              Get in touch with us to start your Quranic learning journey.
            </p>
          </div>

          <div className="mt-12 grid items-start gap-8 lg:grid-cols-12">
            {/* Left: Direct Academy Info & Google Maps */}
            <div className="space-y-4 lg:col-span-5">
              <div className="mb-4">
                <EditableSlot
                  target={{
                    targetType: 'block',
                    blockId: 'contact_heading',
                    label: 'Contact Section Title',
                    kind: 'text',
                    defaultValue: 'Get In Touch',
                  }}
                >
                  <h3 className="font-display text-2xl font-bold text-[#0b1b3d]">
                    {getText('contact_heading', 'Get In Touch')}
                  </h3>
                </EditableSlot>
                <EditableSlot
                  target={{
                    targetType: 'block',
                    blockId: 'contact_subtitle',
                    label: 'Contact Section Subtitle',
                    kind: 'text',
                    defaultValue:
                      'We are here to answer your questions about classes, schedules, and student accounts. Reach out directly through any channel below.',
                  }}
                >
                  <p className="mt-1.5 text-sm leading-relaxed text-[#5b6b8f]">
                    {getText(
                      'contact_subtitle',
                      'We are here to answer your questions about classes, schedules, and student accounts. Reach out directly through any channel below.'
                    )}
                  </p>
                </EditableSlot>
              </div>

              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: 'contact_email',
                  label: 'Public Contact Email',
                  kind: 'text',
                  defaultValue: academyEmail,
                }}
              >
                <a
                  href={`mailto:${academyEmail}`}
                  className="card-3d card-3d-hover flex items-center gap-4 rounded-2xl p-5"
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#0b1b3d] text-[#fde047]">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0b1b3d]">Email</div>
                    <div className="truncate text-sm font-semibold text-[#334155]">{academyEmail}</div>
                  </div>
                </a>
              </EditableSlot>

              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: 'contact_phone',
                  label: 'Public WhatsApp / Phone',
                  kind: 'text',
                  defaultValue: contactPhone,
                }}
              >
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="card-3d card-3d-hover flex items-center gap-4 rounded-2xl p-5"
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#0b1b3d] text-[#fde047]">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#0b1b3d]">WhatsApp / Phone</div>
                    <div className="text-sm font-semibold text-[#334155] tabular-nums">{contactPhone}</div>
                  </div>
                </a>
              </EditableSlot>

              <EditableSlot
                target={{
                  targetType: 'block',
                  blockId: 'contact_address',
                  label: 'Academy Address',
                  kind: 'text',
                  defaultValue: academyAddress,
                }}
              >
                <a
                  href={mapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="card-3d card-3d-hover flex items-start gap-4 rounded-2xl p-5"
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#0b1b3d] text-[#fde047]">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0b1b3d]">Academy Location</div>
                    <div className="mt-0.5 text-sm font-semibold text-[#334155]">
                      {academyAddress}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#5b6b8f]">
                      <span>Plus Code: {academyPlusCode}</span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#1e40af]">
                        <Clock className="h-3.5 w-3.5" />
                        9:00 AM – 6:00 PM
                      </span>
                    </div>
                    <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-extrabold text-[#1e40af]">
                      Get Directions on Google Maps
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </a>
              </EditableSlot>

              <div className="card-3d overflow-hidden rounded-2xl p-2">
                <iframe
                  title="Ahlul Quran Academy Location Map — Khanna Rd, Sadiqabad, Rawalpindi"
                  src={mapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-52 w-full rounded-xl border-0"
                />
              </div>
            </div>

            {/* Right: Connected Contact Form */}
            <div className="lg:col-span-7">
              <form
                onSubmit={handleContactSubmit}
                className="card-3d rounded-3xl bg-white p-6 sm:p-8"
              >
                <h3 className="font-display text-2xl font-bold text-[#0b1b3d]">
                  Send Us a Message
                </h3>

                <div className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-bold text-[#1d2b53]"
                    >
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Enter your name"
                      className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafd] px-4 py-2.5 text-sm text-[#0b1b3d] outline-hidden focus:border-[#1e40af]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-bold text-[#1d2b53]"
                    >
                      Your Email *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafd] px-4 py-2.5 text-sm text-[#0b1b3d] outline-hidden focus:border-[#1e40af]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-bold text-[#1d2b53]"
                    >
                      Your Message *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tell us which course or class timing you are looking for..."
                      className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafd] px-4 py-2.5 text-sm text-[#0b1b3d] outline-hidden focus:border-[#1e40af]"
                    />
                  </div>
                </div>

                {contactResult && (
                  <div
                    role="status"
                    className={`mt-4 rounded-xl border px-4 py-3 text-xs font-bold ${
                      contactResult.ok
                        ? 'border-[#1e40af]/30 bg-[#eff6ff] text-[#1e3a8a]'
                        : 'border-[#d04a3f]/30 bg-[#fef2f2] text-[#b91c1c]'
                    }`}
                  >
                    {contactResult.msg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={contactSubmitting}
                  className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0b1b3d] px-6 py-3.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#16306a] disabled:opacity-60"
                >
                  <Send className="h-4 w-4 text-[#d4a437]" />
                  {contactSubmitting ? 'Sending Message...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        </RevealOnScroll>
      </section>

      {/* SECTION 12: COMPLETE ACADEMY FOOTER (Deep Royal Navy) */}
      <footer className="bg-[#050f26] py-14 text-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="grid gap-10 md:grid-cols-12">
            {/* Academy Logo & Description */}
            <div className="md:col-span-4">
              <div className="flex items-center gap-3">
                <img
                  src={settings.logoUrl}
                  alt={settings.academyName}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded-full border-2 border-[#d4a437] object-cover"
                />
                <div className="font-display text-2xl font-bold text-white">
                  {settings.academyName}
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#bfdbfe]">
                {settings.reportFooter || 'Empowering hearts with the light of the Noble Quran.'} Qualified male and female teachers, structured Quran &amp; Islamic education, and interactive learning worldwide.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#38bdf8]" />
                  WhatsApp
                </a>
                <a
                  href={`mailto:${academyEmail}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
                >
                  <Mail className="h-3.5 w-3.5 text-[#fde047]" />
                  Email Us
                </a>
              </div>
            </div>

            {/* Quick Navigation Links */}
            <div className="md:col-span-3">
              <h4 className="text-xs font-extrabold uppercase tracking-widest text-[#fde047]">
                Quick Links
              </h4>
              <ul className="mt-3.5 space-y-2 text-xs font-semibold text-[#dbeafe]">
                {NAV_ITEMS.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => scrollToSection(item.id)}
                      className="cursor-pointer hover:text-white hover:underline"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Course Links */}
            <div className="md:col-span-3">
              <h4 className="text-xs font-extrabold uppercase tracking-widest text-[#fde047]">
                Our Courses
              </h4>
              <ul className="mt-3.5 space-y-2 text-xs font-semibold text-[#dbeafe]">
                {ACADEMY_COURSES.slice(0, 6).map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedCourse(c)}
                      className="cursor-pointer text-left hover:text-white hover:underline"
                    >
                      {c.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Portals & Direct Contact */}
            <div className="md:col-span-2">
              <h4 className="text-xs font-extrabold uppercase tracking-widest text-[#fde047]">
                Portals
              </h4>
              <div className="mt-3.5 flex flex-col items-start gap-2.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={isAuthenticated ? onGoPortal : onGoStudentAccess}
                  className="cursor-pointer text-[#fde047] hover:underline"
                >
                  Games Login (Google)
                </button>
                <button
                  type="button"
                  onClick={isAuthenticated ? onGoPortal : onGoStudentPortal}
                  className="cursor-pointer text-[#dbeafe] hover:text-white hover:underline"
                >
                  Student Portal (Passcode)
                </button>
                <button
                  type="button"
                  onClick={isAuthenticated ? onGoPortal : onGoStaffLogin}
                  className="cursor-pointer text-[#dbeafe] hover:text-white hover:underline"
                >
                  {isAuthenticated ? 'Workspace Hub' : 'Staff Login'}
                </button>
              </div>
              <div className="mt-5 space-y-1.5 text-[11px] text-[#93c5fd]">
                <div className="truncate">{academyEmail}</div>
                <div className="tabular-nums">{contactPhone}</div>
                <div className="leading-relaxed text-[#dbeafe]">
                  {academyAddress} ({academyPlusCode})
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-[#93c5fd]">
            <span>© {new Date().getFullYear()} {settings.academyName}. All rights reserved.</span>
            <span>Authentic Quranic &amp; Islamic Education Online</span>
          </div>
        </div>
      </footer>

      {/* FLOATING WHATSAPP ACTION BUTTON */}
      <a
        href={`https://wa.me/${whatsappDigits}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Ahlul Quran Academy on WhatsApp"
        title="Chat on WhatsApp"
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#22c55e] text-white shadow-[0_12px_28px_rgba(22,163,74,0.45)] transition hover:scale-105 hover:bg-[#16a34a]"
      >
        <MessageCircle className="h-7 w-7" aria-hidden="true" />
      </a>

      {/* Interactive Course Details Modal */}
      {selectedCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050f26]/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-[#dbe4f3] bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedCourse(null)}
              aria-label="Close course overview"
              className="absolute right-4 top-4 z-10 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-white/95 text-[#0b1b3d] shadow-md hover:bg-[#eff6ff]"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={selectedCourse.image}
              alt={selectedCourse.title}
              referrerPolicy="no-referrer"
              className="aspect-[16/9] w-full object-cover"
            />
            <div className="p-6 sm:p-7">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#9a6b00]">
                Course {selectedCourse.number} · {selectedCourse.ageGroup}
              </div>
              <h3 className="font-display mt-1 text-3xl font-bold text-[#0b1b3d]">
                {selectedCourse.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                {selectedCourse.description}
              </p>
              <ul className="mt-4 space-y-2 rounded-2xl bg-[#eff6ff] p-4 text-xs font-semibold text-[#0b1b3d]">
                {selectedCourse.topics.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1e40af]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedCourse(null)}
                  className="cursor-pointer rounded-xl border border-[#cbd5e1] px-4 py-2.5 text-xs font-bold text-[#334155]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const title = selectedCourse.title;
                    setSelectedCourse(null);
                    handleEnrollPlan(regPackage, title);
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0b1b3d] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#16306a]"
                >
                  Register for This Course
                  <ArrowRight className="h-4 w-4 text-[#d4a437]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN-ONLY VISUAL CMS FLOATING CONTROLS & SIDE DRAWER */}
      {isAdmin && (
        <div className="fixed bottom-5 left-5 z-50 flex flex-wrap items-center gap-2 rounded-2xl border border-[#d4a437]/50 bg-[#0b1b3d]/95 px-3.5 py-2 text-xs font-bold text-white shadow-2xl backdrop-blur">
          <Sparkles className="h-4 w-4 text-[#f3d279]" />
          <span className="hidden sm:inline">Admin CMS: Hold Ctrl + Click block</span>
          <button
            type="button"
            onClick={() => setVisualEditMode(!visualEditMode)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-extrabold transition ${
              visualEditMode
                ? 'bg-[#d4a437] text-[#0b1b3d]'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Pencil className="h-3 w-3" />
            {visualEditMode ? 'Visual Edit: ON' : 'Toggle Visual Edit'}
          </button>
          <button
            type="button"
            onClick={onGoPortal}
            className="cursor-pointer rounded-xl border border-white/25 bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-[#f3d279] hover:bg-white/20"
          >
            Dashboard
          </button>
        </div>
      )}
      <CmsVisualEditorDrawer />
    </div>
  );
};
