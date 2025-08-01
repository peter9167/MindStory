export interface Course {
  id: string;
  title: string;
  description: string;
  category: CourseCategory;
  level: CourseLevel;
  duration: string;
  modules: CourseModule[];
  prerequisites: string[];
  objectives: string[];
  tags: string[];
  instructor?: Instructor;
  rating?: number;
  enrollmentCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CourseModule {
  id: string;
  title: string;
  description: string;
  order: number;
  duration: string;
  topics: Topic[];
  assessment?: Assessment;
  prerequisites: string[];
  isOptional: boolean;
}

export interface Topic {
  id: string;
  title: string;
  description: string;
  type: TopicType;
  content: TopicContent;
  activities: Activity[];
  resources: Resource[];
  estimatedTime: number;
  difficulty: number;
  order: number;
}

export interface TopicContent {
  id: string;
  type: ContentType;
  data: unknown;
  metadata: ContentMetadata;
}

export interface ContentMetadata {
  version: string;
  lastUpdated: Date;
  author: string;
  language: string;
  accessibility: AccessibilityInfo;
}

export interface AccessibilityInfo {
  hasAudioDescription: boolean;
  hasSubtitles: boolean;
  hasTranscription: boolean;
  isScreenReaderFriendly: boolean;
}

export interface Activity {
  id: string;
  title: string;
  description: string;
  type: ActivityType;
  instructions: string[];
  timeLimit?: number;
  maxAttempts?: number;
  passingScore?: number;
  resources: Resource[];
  rubric?: Rubric;
}

export interface Resource {
  id: string;
  title: string;
  type: ResourceType;
  url?: string;
  content?: string;
  metadata: ResourceMetadata;
}

export interface ResourceMetadata {
  fileSize?: number;
  duration?: number;
  format?: string;
  downloadable: boolean;
  lastUpdated: Date;
}

export interface Assessment {
  id: string;
  title: string;
  type: AssessmentType;
  questions: AssessmentQuestion[];
  timeLimit?: number;
  attempts: number;
  passingScore: number;
  feedback: AssessmentFeedback;
  weightInCourse: number;
}

export interface AssessmentQuestion {
  id: string;
  question: string;
  type: QuestionType;
  options?: string[];
  correctAnswer: unknown;
  explanation?: string;
  points: number;
  difficulty: number;
  tags: string[];
}

export interface AssessmentFeedback {
  immediate: boolean;
  showCorrectAnswers: boolean;
  showExplanations: boolean;
  customMessages: FeedbackMessage[];
}

export interface FeedbackMessage {
  condition: string;
  message: string;
  tone: 'encouraging' | 'neutral' | 'constructive';
}

export interface Rubric {
  id: string;
  title: string;
  criteria: RubricCriterion[];
  scale: RubricScale;
}

export interface RubricCriterion {
  id: string;
  criterion: string;
  description: string;
  weight: number;
  levels: RubricLevel[];
}

export interface RubricLevel {
  level: number;
  label: string;
  description: string;
  points: number;
}

export interface RubricScale {
  type: 'numeric' | 'letter' | 'descriptive';
  min: number;
  max: number;
  labels?: string[];
}

export interface LearningProgress {
  id: string;
  userId: string;
  courseId: string;
  enrolledAt: Date;
  lastAccessedAt: Date;
  completionPercentage: number;
  status: ProgressStatus;
  moduleProgress: ModuleProgress[];
  totalTimeSpent: number;
  averageScore: number;
  achievements: string[];
  notes: string[];
}

export interface ModuleProgress {
  moduleId: string;
  status: ProgressStatus;
  completionPercentage: number;
  topicProgress: TopicProgress[];
  timeSpent: number;
  averageScore: number;
  startedAt: Date;
  completedAt?: Date;
}

export interface TopicProgress {
  topicId: string;
  status: ProgressStatus;
  completionPercentage: number;
  activityProgress: ActivityProgress[];
  timeSpent: number;
  score?: number;
  attempts: number;
  lastAttemptAt: Date;
}

export interface ActivityProgress {
  activityId: string;
  status: ProgressStatus;
  score?: number;
  attempts: number;
  timeSpent: number;
  completedAt?: Date;
  feedback?: string;
}

export interface LearningSession {
  id: string;
  userId: string;
  courseId: string;
  moduleId?: string;
  topicId?: string;
  activityId?: string;
  startTime: Date;
  endTime?: Date;
  duration: number;
  interactionCount: number;
  focusScore: number;
  engagementScore: number;
  notes?: string;
}

export interface Instructor {
  id: string;
  name: string;
  email: string;
  bio: string;
  expertise: string[];
  rating: number;
  experience: number;
  qualifications: string[];
  courses: string[];
}

export type CourseCategory = 'self-improvement' | 'ai-learning' | 'ai-clinic' | 'general';
export type CourseLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export type TopicType = 'lesson' | 'exercise' | 'assessment' | 'project' | 'discussion';
export type ContentType = 'text' | 'video' | 'audio' | 'interactive' | 'simulation';
export type ActivityType = 'reading' | 'watching' | 'listening' | 'quiz' | 'assignment' | 'project' | 'discussion';
export type ResourceType = 'document' | 'video' | 'audio' | 'link' | 'tool' | 'dataset';
export type AssessmentType = 'quiz' | 'assignment' | 'project' | 'exam' | 'peer_review';
export type QuestionType = 'multiple_choice' | 'true_false' | 'fill_blank' | 'essay' | 'code' | 'matching';
export type ProgressStatus = 'not_started' | 'in_progress' | 'completed' | 'paused' | 'failed';