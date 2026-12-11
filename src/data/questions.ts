import { QUESTIONS_PART_1, type RawQuestion } from './questionsPart1.ts';
import { QUESTIONS_PART_2 } from './questionsPart2.ts';
import type { QuestionTheme } from '../components/quiz/QuestionIllustration.tsx';

export interface QuizOption {
  id: string;
  text: string;
}

export interface PreparedQuestion {
  id: string;
  level: number;
  q: string;
  image: QuestionTheme;
  options: QuizOption[];
  correctOptionId: string;
}

export const CHALLENGE_COUNT = 6;
export const LEVEL_COUNT = 30;

const ALL_RAW_QUESTIONS: RawQuestion[] = [...QUESTIONS_PART_1, ...QUESTIONS_PART_2];

function seededOrder<T>(items: T[], seedStr: string): T[] {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const j = Math.abs(hash) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const PREPARED_QUESTIONS: PreparedQuestion[] = ALL_RAW_QUESTIONS.map((raw) => {
  const labeled = [
    { id: 'c', text: raw.correct },
    { id: 'w1', text: raw.wrong[0] },
    { id: 'w2', text: raw.wrong[1] },
    { id: 'w3', text: raw.wrong[2] },
  ];
  return {
    id: raw.id,
    level: raw.level,
    q: raw.q,
    image: raw.image,
    options: seededOrder(labeled, raw.id),
    correctOptionId: 'c',
  };
});

export function getLevel(level: number): {
  level: number;
  tier: 'Easy' | 'Medium' | 'Hard';
  questions: PreparedQuestion[];
} {
  const clamped = Math.max(1, Math.min(LEVEL_COUNT, level));
  const tier = clamped <= 10 ? 'Easy' : clamped <= 20 ? 'Medium' : 'Hard';
  const questions = PREPARED_QUESTIONS.filter((q) => q.level === clamped);
  return { level: clamped, tier, questions };
}

export function getChallenge(challenge: number): {
  challenge: number;
  startLevel: number;
  endLevel: number;
  questions: PreparedQuestion[];
} {
  const clamped = Math.max(1, Math.min(CHALLENGE_COUNT, challenge));
  const startLevel = (clamped - 1) * 5 + 1;
  const endLevel = clamped * 5;
  const questions = PREPARED_QUESTIONS.filter(
    (q) => q.level >= startLevel && q.level <= endLevel
  );
  return { challenge: clamped, startLevel, endLevel, questions };
}

export function isChallengeUnlocked(challenge: number, earned: number[]): boolean {
  if (challenge <= 1) return true;
  return earned.includes(challenge - 1);
}

export function isRunComplete(questions: PreparedQuestion[], answers: string[]): boolean {
  return (
    questions.length > 0 &&
    answers.length === questions.length &&
    answers.every((a) => a !== '')
  );
}

export function calculateScore(questions: PreparedQuestion[], answers: string[]): number {
  let score = 0;
  for (let i = 0; i < questions.length; i++) {
    if (questions[i] && answers[i] === questions[i].correctOptionId) {
      score++;
    }
  }
  return score;
}
