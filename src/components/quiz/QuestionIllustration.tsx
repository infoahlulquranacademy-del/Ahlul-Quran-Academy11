import React from 'react';

export type QuestionTheme =
  | 'quran'
  | 'kaaba'
  | 'masjid'
  | 'lantern'
  | 'prayer'
  | 'tajweed'
  | 'desert'
  | 'stars';

interface QuestionIllustrationProps {
  image: QuestionTheme;
  question: string;
}

const THEME_CONFIG: Record<
  QuestionTheme,
  {
    label: string;
    bg: string;
    accent: string;
    secondary: string;
  }
> = {
  quran: {
    label: 'Noble Quran & Revelation',
    bg: 'from-[#fdfaf2] via-[#fffdf8] to-[#f4efe1]',
    accent: '#0b1b3d',
    secondary: '#d4a437',
  },
  kaaba: {
    label: 'Sacred House & Pilgrimage',
    bg: 'from-[#faf8f3] via-[#ffffff] to-[#f2ead7]',
    accent: '#0b1b3d',
    secondary: '#d4a437',
  },
  masjid: {
    label: 'Masjid & Community',
    bg: 'from-[#f4f8ff] via-[#ffffff] to-[#eef4ff]',
    accent: '#16306a',
    secondary: '#d4a437',
  },
  lantern: {
    label: 'Ramadan, Light & Guidance',
    bg: 'from-[#fdf9ef] via-[#ffffff] to-[#f7edd2]',
    accent: '#0b1b3d',
    secondary: '#d4a437',
  },
  prayer: {
    label: 'Salah, Wudu & Supplication',
    bg: 'from-[#f3fbf7] via-[#ffffff] to-[#e9f5ef]',
    accent: '#0b1b3d',
    secondary: '#16905f',
  },
  tajweed: {
    label: 'Arabic Letters & Tajweed',
    bg: 'from-[#f7f9ff] via-[#ffffff] to-[#edf1fb]',
    accent: '#0b1b3d',
    secondary: '#2a56c6',
  },
  desert: {
    label: 'Stories of the Prophets',
    bg: 'from-[#fdf8f0] via-[#ffffff] to-[#f6ead8]',
    accent: '#0b1b3d',
    secondary: '#c98a10',
  },
  stars: {
    label: 'Creation, Faith & Hereafter',
    bg: 'from-[#f5f7fc] via-[#ffffff] to-[#ebeff8]',
    accent: '#0b1b3d',
    secondary: '#d4a437',
  },
};

export const QuestionIllustration: React.FC<QuestionIllustrationProps> = ({
  image,
  question,
}) => {
  const cfg = THEME_CONFIG[image] || THEME_CONFIG.quran;

  return (
    <div
      className={`relative flex h-44 w-full items-center justify-between overflow-hidden rounded-2xl border border-[#e4e8f0] bg-gradient-to-br ${cfg.bg} px-6 py-4 sm:h-48 sm:px-10`}
      role="img"
      aria-label={`${cfg.label} illustration for ${question}`}
    >
      {/* Decorative geometric arch & subtle gold ring */}
      <svg
        viewBox="0 0 400 180"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        aria-hidden="true"
      >
        <circle cx="330" cy="40" r="88" fill="none" stroke="#d4a437" strokeWidth="1" strokeDasharray="4 4" />
        <circle cx="330" cy="40" r="56" fill="none" stroke="#d4a437" strokeWidth="0.8" />
        <path
          d="M 18 175 L 18 52 Q 62 12 106 52 L 106 175"
          fill="none"
          stroke="#d4a437"
          strokeWidth="0.9"
          opacity="0.6"
        />
      </svg>

      <div className="relative z-10 max-w-xs">
        <span className="text-xs font-bold tracking-widest text-[#9a6b00] uppercase">
          {cfg.label}
        </span>
        <p className="mt-1.5 text-sm font-medium text-[#5b6b8f]">
          Read carefully and choose the best answer below.
        </p>
      </div>

      <div className="relative z-10 flex h-32 w-32 shrink-0 items-center justify-center rounded-2xl border border-[#e4e8f0] bg-white/95 shadow-[0_8px_24px_rgba(11,27,61,0.08)] sm:h-36 sm:w-36">
        {image === 'quran' && (
          <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
            <path d="M25 94 L60 72 L95 94" stroke="#0b1b3d" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M22 48 Q42 38 60 50 Q78 38 98 48 L94 78 Q76 68 60 78 Q44 68 26 78 Z" fill="#fff8e6" stroke="#d4a437" strokeWidth="3" />
            <line x1="60" y1="50" x2="60" y2="78" stroke="#d4a437" strokeWidth="2.5" />
            <line x1="34" y1="56" x2="52" y2="54" stroke="#0b1b3d" strokeWidth="2" strokeLinecap="round" />
            <line x1="34" y1="63" x2="52" y2="61" stroke="#0b1b3d" strokeWidth="2" strokeLinecap="round" />
            <line x1="68" y1="54" x2="86" y2="56" stroke="#0b1b3d" strokeWidth="2" strokeLinecap="round" />
            <line x1="68" y1="61" x2="86" y2="63" stroke="#0b1b3d" strokeWidth="2" strokeLinecap="round" />
            <circle cx="60" cy="24" r="8" fill="#d4a437" opacity="0.25" />
            <path d="M60 18 L62 23 L67 24 L62 25 L60 30 L58 25 L53 24 L58 23 Z" fill="#d4a437" />
          </svg>
        )}
        {image === 'kaaba' && (
          <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
            <rect x="28" y="34" width="64" height="62" rx="4" fill="#0b1b3d" />
            <rect x="28" y="46" width="64" height="8" fill="#d4a437" />
            <rect x="53" y="64" width="14" height="24" rx="2" fill="#d4a437" />
            <circle cx="60" cy="20" r="7" fill="none" stroke="#d4a437" strokeWidth="2.5" />
            <line x1="20" y1="98" x2="100" y2="98" stroke="#d4a437" strokeWidth="3" strokeLinecap="round" />
          </svg>
        )}
        {image === 'masjid' && (
          <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
            <path d="M32 62 Q60 28 88 62 Z" fill="#d4a437" />
            <rect x="30" y="62" width="60" height="34" rx="3" fill="#0b1b3d" />
            <path d="M51 96 L51 76 Q60 66 69 76 L69 96 Z" fill="#fff8e6" />
            <rect x="18" y="44" width="8" height="52" rx="2" fill="#16306a" />
            <rect x="94" y="44" width="8" height="52" rx="2" fill="#16306a" />
            <circle cx="60" cy="24" r="5" fill="#d4a437" />
          </svg>
        )}
        {image === 'lantern' && (
          <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
            <path d="M40 30 A22 22 0 1 0 72 62 A17 17 0 1 1 40 30 Z" fill="#d4a437" />
            <rect x="64" y="42" width="28" height="38" rx="6" fill="#0b1b3d" />
            <rect x="70" y="48" width="16" height="24" rx="3" fill="#fff4cc" />
            <path d="M62 42 L78 30 L94 42 Z" fill="#d4a437" />
            <line x1="78" y1="20" x2="78" y2="30" stroke="#0b1b3d" strokeWidth="2.5" />
          </svg>
        )}
        {image === 'prayer' && (
          <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
            <rect x="30" y="24" width="60" height="72" rx="8" fill="#0b1b3d" />
            <rect x="36" y="30" width="48" height="60" rx="5" fill="#16905f" opacity="0.25" stroke="#d4a437" strokeWidth="2" />
            <path d="M44 76 L44 48 Q60 34 76 48 L76 76 Z" fill="none" stroke="#d4a437" strokeWidth="3" />
            <circle cx="60" cy="54" r="4" fill="#d4a437" />
          </svg>
        )}
        {image === 'tajweed' && (
          <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
            <rect x="20" y="24" width="80" height="72" rx="14" fill="#0b1b3d" />
            <text
              x="60"
              y="72"
              textAnchor="middle"
              fill="#d4a437"
              fontSize="44"
              fontWeight="700"
            >
              ق
            </text>
            <circle cx="34" cy="38" r="3" fill="#d4a437" />
            <circle cx="86" cy="38" r="3" fill="#d4a437" />
          </svg>
        )}
        {image === 'desert' && (
          <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
            <circle cx="84" cy="34" r="12" fill="#d4a437" />
            <path d="M14 88 Q42 54 68 82 Q88 64 106 88 L106 98 L14 98 Z" fill="#c98a10" opacity="0.8" />
            <path d="M14 92 Q50 72 106 90 L106 98 L14 98 Z" fill="#0b1b3d" />
            <path d="M40 76 L40 48 M40 54 L28 46 M40 54 L52 46" stroke="#16905f" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        )}
        {image === 'stars' && (
          <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
            <circle cx="60" cy="60" r="34" fill="#0b1b3d" />
            <path d="M60 32 L66 49 L84 50 L70 61 L75 78 L60 68 L45 78 L50 61 L36 50 L54 49 Z" fill="#d4a437" />
            <circle cx="34" cy="36" r="2.5" fill="#d4a437" />
            <circle cx="88" cy="34" r="2" fill="#d4a437" />
            <circle cx="90" cy="84" r="2.5" fill="#d4a437" />
          </svg>
        )}
      </div>
    </div>
  );
};
