import React from 'react';

export type SafariAnimal =
  | 'camel'
  | 'rabbit'
  | 'bird'
  | 'frog'
  | 'turtle'
  | 'lion'
  | 'owl'
  | 'trophy';

export const SafariAnimalIcon: React.FC<{ animal: SafariAnimal; className?: string }> = ({
  animal,
  className = 'h-10 w-10',
}) => {
  switch (animal) {
    case 'camel':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 38V24l4-4 5 3 5-5 5 4 3-10h5l2 4-4 3-1 10v11h-4v-9h-9v9h-4v-9h-5v9z" fill="#e8a735" stroke="#1b263b" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="38" cy="14" r="1.5" fill="#1b263b" />
        </svg>
      );
    case 'rabbit':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="19" cy="14" rx="3.5" ry="9" fill="#e5e7eb" stroke="#1b263b" strokeWidth="2.5" />
          <ellipse cx="29" cy="14" rx="3.5" ry="9" fill="#e5e7eb" stroke="#1b263b" strokeWidth="2.5" />
          <circle cx="24" cy="30" r="11" fill="#f3f4f6" stroke="#1b263b" strokeWidth="2.5" />
          <circle cx="20" cy="28" r="1.8" fill="#1b263b" />
          <circle cx="28" cy="28" r="1.8" fill="#1b263b" />
          <circle cx="24" cy="32" r="2" fill="#ec4899" />
        </svg>
      );
    case 'bird':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 30c0-9 7-16 16-16 5 0 8 4 8 8 0 9-6 14-14 14-4 0-8-2-10-6z" fill="#ef4444" stroke="#1b263b" strokeWidth="2.5" />
          <polygon points="36,20 43,22 36,25" fill="#f59e0b" stroke="#1b263b" strokeWidth="2" />
          <circle cx="31" cy="19" r="1.8" fill="#1b263b" />
        </svg>
      );
    case 'frog':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="17" cy="17" r="5" fill="#4ade80" stroke="#1b263b" strokeWidth="2.5" />
          <circle cx="31" cy="17" r="5" fill="#4ade80" stroke="#1b263b" strokeWidth="2.5" />
          <ellipse cx="24" cy="29" rx="14" ry="10" fill="#4ade80" stroke="#1b263b" strokeWidth="2.5" />
          <circle cx="17" cy="17" r="2" fill="#1b263b" />
          <circle cx="31" cy="17" r="2" fill="#1b263b" />
          <path d="M18 31c3 3 9 3 12 0" fill="none" stroke="#1b263b" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'turtle':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M10 31c0-9 6-15 14-15s14 6 14 15H10z" fill="#22c55e" stroke="#1b263b" strokeWidth="2.5" />
          <circle cx="40" cy="28" r="4" fill="#86efac" stroke="#1b263b" strokeWidth="2.5" />
          <rect x="13" y="31" width="5" height="6" rx="2" fill="#86efac" stroke="#1b263b" strokeWidth="2" />
          <rect x="30" y="31" width="5" height="6" rx="2" fill="#86efac" stroke="#1b263b" strokeWidth="2" />
        </svg>
      );
    case 'lion':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="25" r="14" fill="#d97706" stroke="#1b263b" strokeWidth="2.5" />
          <circle cx="24" cy="26" r="9.5" fill="#fcd34d" stroke="#1b263b" strokeWidth="2.2" />
          <circle cx="20.5" cy="24" r="1.7" fill="#1b263b" />
          <circle cx="27.5" cy="24" r="1.7" fill="#1b263b" />
          <polygon points="22,28 26,28 24,30.5" fill="#1b263b" />
        </svg>
      );
    case 'owl':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="24" cy="27" rx="12" ry="13" fill="#b45309" stroke="#1b263b" strokeWidth="2.5" />
          <circle cx="19" cy="22" r="4.5" fill="#fef3c7" stroke="#1b263b" strokeWidth="2" />
          <circle cx="29" cy="22" r="4.5" fill="#fef3c7" stroke="#1b263b" strokeWidth="2" />
          <circle cx="19" cy="22" r="1.8" fill="#1b263b" />
          <circle cx="29" cy="22" r="1.8" fill="#1b263b" />
          <polygon points="22,26 26,26 24,30" fill="#f59e0b" />
        </svg>
      );
    case 'trophy':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M15 11h18v11c0 5-4 9-9 9s-9-4-9-9V11z" fill="#facc15" stroke="#1b263b" strokeWidth="2.5" />
          <path d="M15 14h-4c0 5 2 7 4 7M33 14h4c0 5-2 7-4 7" fill="none" stroke="#1b263b" strokeWidth="2.5" />
          <rect x="21" y="31" width="6" height="6" fill="#facc15" stroke="#1b263b" strokeWidth="2" />
          <rect x="16" y="37" width="16" height="4" rx="1.5" fill="#facc15" stroke="#1b263b" strokeWidth="2" />
        </svg>
      );
  }
};
