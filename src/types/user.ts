export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: Date;
  updatedAt: Date;
  profile: UserProfile;
  preferences: UserPreferences;
  progress: UserProgress;
}

export interface UserProfile {
  age?: number;
  grade?: string;
  school?: string;
  interests: string[];
  goals: string[];
  learningStyle: LearningStyle;
  personalityType: PersonalityType;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: 'ko' | 'en';
  notifications: NotificationSettings;
  privacy: PrivacySettings;
}

export interface NotificationSettings {
  email: boolean;
  push: boolean;
  studyReminder: boolean;
  progressUpdates: boolean;
  weeklyReport: boolean;
}

export interface PrivacySettings {
  profileVisibility: 'public' | 'private' | 'friends';
  progressVisibility: 'public' | 'private' | 'friends';
  allowDataCollection: boolean;
}

export interface UserProgress {
  totalStudyTime: number;
  completedCourses: string[];
  currentCourses: string[];
  achievements: Achievement[];
  statistics: UserStatistics;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt: Date;
  category: 'study' | 'progress' | 'social' | 'special';
}

export interface UserStatistics {
  dailyStudyTime: number;
  weeklyStudyTime: number;
  monthlyStudyTime: number;
  averageSessionLength: number;
  consistencyStreak: number;
  coursesCompleted: number;
  skillsImproved: number;
}

export interface LearningStyle {
  primary: 'visual' | 'auditory' | 'kinesthetic' | 'reading';
  secondary?: 'visual' | 'auditory' | 'kinesthetic' | 'reading';
  preferredTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  studyEnvironment: 'quiet' | 'background_music' | 'social' | 'flexible';
  learningPace: 'fast' | 'medium' | 'slow' | 'adaptive';
}

export interface PersonalityType {
  type: string; // MBTI 등
  traits: {
    extroversion: number; // 0-100
    sensing: number; // 0-100
    thinking: number; // 0-100
    judging: number; // 0-100
  };
  strengths: string[];
  challenges: string[];
  recommendations: string[];
}

export type UserRole = 'student' | 'teacher' | 'admin';

export interface UserSession {
  id: string;
  userId: string;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  activity: string;
  courseId?: string;
  topicId?: string;
  progress: number;
  notes?: string;
}