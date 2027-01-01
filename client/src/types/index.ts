export interface AuthUser {
  id: string;
  role: 'ADMIN' | 'STUDENT';
  fullName: string;
  rollNumber?: string;
  email?: string;
}

export type SubjectName = 'Mathematics' | 'Physics' | 'Chemistry';
export type QuestionType = 'MCQ' | 'NUMERICAL';
export type RenderMode = 'STRUCTURED_TEXT' | 'HYBRID' | 'IMAGE_FALLBACK';

export interface ContentBlock {
  type: 'text' | 'latex' | 'image' | 'table';
  value: string;
}

export interface QuestionItem {
  _id: string;
  questionNumber: number;
  subject: SubjectName;
  questionType: QuestionType;
  imageUrl: string;
  options: string[];
  positiveMarks: number;
  negativeMarks: number;
  isDeleted: boolean;
  renderMode?: RenderMode;
  questionContent?: ContentBlock[];
}

export interface ResponseItem {
  _id?: string;
  questionId: string;
  selectedAnswer: string | null;
  isVisited: boolean;
  isMarkedForReview: boolean;
  revision: number;
}

export interface ExaminationInfo {
  _id: string;
  publicExamId?: string;
  linkActive?: boolean;
  title: string;
  description?: string;
  durationMinutes: number;
  totalQuestions: number;
  maximumMarks: number;
  status: string;
  resultRelease: boolean;
  answerReviewRelease: boolean;
  allowedAttempts?: number;
  attemptsUsed?: number;
  activeAttemptId?: string | null;
  latestAttemptId?: string | null;
  latestAttemptStatus?: string | null;
}
