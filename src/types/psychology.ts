export interface PsychologyTest {
  id: string;
  title: string;
  description: string;
  version: string;
  sections: TestSection[];
  scoring: ScoringSystem;
  timeLimit?: number;
  instructions: string[];
}

export interface TestSection {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  timeLimit?: number;
  required: boolean;
}

export interface Question {
  id: string;
  question: string;
  options: string[];
  category: string;
  weight?: number;
  reverse?: boolean;
  explanation?: string;
}

export interface TestResponse {
  id: string;
  userId: string;
  testId: string;
  startedAt: Date;
  completedAt?: Date;
  responses: QuestionResponse[];
  status: 'in_progress' | 'completed' | 'abandoned';
  timeSpent: number;
}

export interface QuestionResponse {
  questionId: string;
  answer: string;
  answerIndex: number;
  timeSpent: number;
  confidence?: number;
}

export interface TestResult {
  id: string;
  userId: string;
  testId: string;
  completedAt: Date;
  scores: CategoryScore[];
  personalityProfile: PersonalityProfile;
  learningRecommendations: LearningRecommendation[];
  detailedAnalysis: DetailedAnalysis;
}

export interface CategoryScore {
  category: string;
  score: number;
  percentile: number;
  description: string;
  level: 'low' | 'medium' | 'high';
}

export interface PersonalityProfile {
  primaryType: string;
  secondaryType?: string;
  traits: PersonalityTrait[];
  strengths: string[];
  challenges: string[];
  description: string;
}

export interface PersonalityTrait {
  name: string;
  value: number;
  description: string;
  implications: string[];
}

export interface LearningRecommendation {
  category: string;
  title: string;
  description: string;
  strategies: string[];
  priority: 'high' | 'medium' | 'low';
  estimatedImpact: number;
}

export interface DetailedAnalysis {
  summary: string;
  keyInsights: string[];
  developmentAreas: DevelopmentArea[];
  actionPlan: ActionItem[];
  nextSteps: string[];
}

export interface DevelopmentArea {
  area: string;
  currentLevel: string;
  targetLevel: string;
  timeframe: string;
  strategies: string[];
}

export interface ActionItem {
  title: string;
  description: string;
  timeline: string;
  difficulty: 'easy' | 'medium' | 'hard';
  resources: string[];
}

export interface ScoringSystem {
  categories: Record<string, CategoryScoring>;
  personality: Record<string, PersonalityScoring>;
  learning_style: Record<string, LearningStyleScoring>;
  motivation: Record<string, MotivationScoring>;
}

export interface CategoryScoring {
  high: string;
  medium: string;
  low: string;
  weights: Record<string, number>;
}

export interface PersonalityScoring {
  type: string;
  description: string;
  characteristics: string[];
  learningPreferences: string[];
}

export interface LearningStyleScoring {
  style: string;
  description: string;
  techniques: string[];
  environment: string[];
}

export interface MotivationScoring {
  type: string;
  description: string;
  drivers: string[];
  strategies: string[];
}

export type TestStatus = 'not_started' | 'in_progress' | 'completed' | 'expired';
export type QuestionType = 'multiple_choice' | 'rating_scale' | 'yes_no' | 'text_input';
export type PersonalityCategory = 'extroversion' | 'sensing' | 'thinking' | 'judging';
export type LearningStyleCategory = 'visual' | 'auditory' | 'kinesthetic' | 'reading';
export type MotivationCategory = 'achievement' | 'learning' | 'competition' | 'security';