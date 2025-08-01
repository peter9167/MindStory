export interface MetacognitionStrategy {
  id: string;
  name: string;
  description: string;
  category: StrategyCategory;
  level: DifficultyLevel;
  steps: string[];
  example: string;
  timeRequired: number;
  prerequisites: string[];
  relatedStrategies: string[];
}

export interface StrategyCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  order: number;
}

export interface ThinkingProcess {
  id: string;
  userId: string;
  strategyId: string;
  startedAt: Date;
  completedAt?: Date;
  status: ProcessStatus;
  steps: ProcessStep[];
  reflection: Reflection;
  outcome: ProcessOutcome;
}

export interface ProcessStep {
  stepNumber: number;
  description: string;
  userInput: string;
  completedAt?: Date;
  timeSpent: number;
  difficulty: number;
  notes?: string;
}

export interface Reflection {
  id: string;
  processId: string;
  userId: string;
  questions: ReflectionQuestion[];
  insights: string[];
  improvementAreas: string[];
  nextSteps: string[];
  createdAt: Date;
}

export interface ReflectionQuestion {
  id: string;
  question: string;
  answer: string;
  type: 'open_ended' | 'rating' | 'multiple_choice';
  category: 'awareness' | 'strategy' | 'monitoring' | 'evaluation';
}

export interface ProcessOutcome {
  success: boolean;
  effectiveness: number;
  confidence: number;
  timeEfficiency: number;
  transferability: number;
  learningGains: string[];
  challenges: string[];
}

export interface SelfAwareness {
  id: string;
  userId: string;
  assessmentDate: Date;
  strengths: AwarenessItem[];
  weaknesses: AwarenessItem[];
  preferences: AwarenessItem[];
  goals: AwarenessItem[];
  selfImage: SelfImage;
  metacognitiveBelief: MetacognitiveBelief[];
}

export interface AwarenessItem {
  category: string;
  description: string;
  confidence: number;
  evidence: string[];
  lastUpdated: Date;
}

export interface SelfImage {
  academic: SelfConcept;
  social: SelfConcept;
  emotional: SelfConcept;
  physical: SelfConcept;
}

export interface SelfConcept {
  rating: number;
  description: string;
  factors: string[];
  changeDesire: boolean;
  actionPlans: string[];
}

export interface MetacognitiveBelief {
  statement: string;
  agreement: number;
  impact: 'positive' | 'negative' | 'neutral';
  origin: string;
  changeability: boolean;
}

export interface LearningMonitoring {
  id: string;
  userId: string;
  sessionId: string;
  startTime: Date;
  endTime?: Date;
  checkpoints: MonitoringCheckpoint[];
  interventions: MonitoringIntervention[];
  finalAssessment: MonitoringAssessment;
}

export interface MonitoringCheckpoint {
  timestamp: Date;
  comprehension: number;
  confidence: number;
  engagement: number;
  difficulty: number;
  strategy: string;
  notes?: string;
}

export interface MonitoringIntervention {
  timestamp: Date;
  trigger: string;
  action: string;
  reason: string;
  effectiveness: number;
  duration: number;
}

export interface MonitoringAssessment {
  overallEffectiveness: number;
  strategicAdjustments: string[];
  improvementNeeded: string[];
  strengths: string[];
  recommendedChanges: string[];
}

export interface ReflectionPractice {
  id: string;
  userId: string;
  date: Date;
  type: ReflectionType;
  prompts: ReflectionPrompt[];
  responses: ReflectionResponse[];
  insights: string[];
  actionItems: ActionItem[];
  followUpDate?: Date;
}

export interface ReflectionPrompt {
  id: string;
  question: string;
  category: 'experience' | 'process' | 'outcome' | 'future';
  level: 'surface' | 'deep' | 'critical';
  guidance?: string;
}

export interface ReflectionResponse {
  promptId: string;
  response: string;
  quality: number;
  depth: number;
  insights: string[];
  emotions: string[];
}

export interface ActionItem {
  description: string;
  priority: 'high' | 'medium' | 'low';
  timeline: string;
  resources: string[];
  success_criteria: string[];
  completed: boolean;
}

export interface MetacognitionProgress {
  userId: string;
  overallLevel: number;
  dimensions: ProgressDimension[];
  improvements: ProgressImprovement[];
  challenges: ProgressChallenge[];
  recommendations: ProgressRecommendation[];
  lastAssessment: Date;
}

export interface ProgressDimension {
  dimension: MetacognitionDimension;
  currentLevel: number;
  targetLevel: number;
  progress: number;
  strengths: string[];
  growthAreas: string[];
}

export interface ProgressImprovement {
  area: string;
  improvement: number;
  timeframe: string;
  evidence: string[];
  sustainabilityRisk: number;
}

export interface ProgressChallenge {
  challenge: string;
  severity: 'low' | 'medium' | 'high';
  impact: string;
  strategies: string[];
  timeline: string;
}

export interface ProgressRecommendation {
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  strategies: string[];
  resources: string[];
  timeframe: string;
}

export type ProcessStatus = 'not_started' | 'in_progress' | 'completed' | 'paused' | 'abandoned';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type ReflectionType = 'daily' | 'weekly' | 'project' | 'challenge' | 'success';
export type MetacognitionDimension = 'awareness' | 'strategy' | 'monitoring' | 'evaluation';
export type StrategyType = 'problem_solving' | 'creative_thinking' | 'critical_thinking' | 'decision_making';
export type MonitoringFrequency = 'continuous' | 'periodic' | 'checkpoint' | 'on_demand';