import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type SubjectName = 'Mathematics' | 'Physics' | 'Chemistry';
export type QuestionType = 'MCQ' | 'NUMERICAL';
export type RenderMode = 'STRUCTURED_TEXT' | 'HYBRID' | 'IMAGE_FALLBACK';

export interface IContentBlock {
  type: 'text' | 'latex' | 'image' | 'table';
  value: string;
}

export interface IStructuredOption {
  id: string;
  content: IContentBlock[];
}

export interface IQuestion extends Document {
  examinationId: Types.ObjectId;
  examinationVersion: number;
  questionNumber: number;
  subject: SubjectName;
  questionType: QuestionType;
  imageUrl: string;
  imageData?: string;
  options: string[];
  correctAnswer: string;
  positiveMarks: number;
  negativeMarks: number;
  isDeleted: boolean;
  sourcePageNumber?: number;
  questionImageStorageKey?: string;
  extractionMethod?: 'TEXT' | 'OCR' | 'MANUAL' | 'HTML_IMPORT';
  extractedText?: string;
  validationStatus?: 'VERIFIED' | 'NEEDS_REVIEW' | 'MISSING_ANSWER' | 'DUPLICATE' | 'INVALID';
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  renderMode?: RenderMode;
  questionContent?: IContentBlock[];
  structuredOptions?: IStructuredOption[];
  sourcePages?: number[];
}

const questionSchema = new Schema<IQuestion>({
  examinationId: { type: Schema.Types.ObjectId, ref: 'Examination', required: true },
  examinationVersion: { type: Number, required: true, default: 1 },
  questionNumber: { type: Number, required: true },
  subject: { type: String, enum: ['Mathematics', 'Physics', 'Chemistry'], required: true },
  questionType: { type: String, enum: ['MCQ', 'NUMERICAL'], required: true },
  imageUrl: { type: String, required: true },
  imageData: { type: String },
  options: { type: [String], default: ['A', 'B', 'C', 'D'] },
  correctAnswer: { type: String, required: true },
  positiveMarks: { type: Number, required: true, default: 4 },
  negativeMarks: { type: Number, required: true, default: -1 },
  isDeleted: { type: Boolean, default: false },
  sourcePageNumber: { type: Number },
  questionImageStorageKey: { type: String },
  extractionMethod: {
    type: String,
    enum: ['TEXT', 'OCR', 'MANUAL', 'HTML_IMPORT'],
    default: 'TEXT',
  },
  extractedText: { type: String },
  validationStatus: {
    type: String,
    enum: ['VERIFIED', 'NEEDS_REVIEW', 'MISSING_ANSWER', 'DUPLICATE', 'INVALID'],
    default: 'VERIFIED',
  },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },
  renderMode: {
    type: String,
    enum: ['STRUCTURED_TEXT', 'HYBRID', 'IMAGE_FALLBACK'],
    default: 'IMAGE_FALLBACK',
  },
  questionContent: {
    type: [
      {
        type: { type: String, enum: ['text', 'latex', 'image', 'table'], required: true },
        value: { type: String, required: true },
      },
    ],
    default: [],
  },
  structuredOptions: { type: Schema.Types.Mixed, default: [] },
  sourcePages: { type: [Number], default: [] },
});

questionSchema.index(
  { examinationId: 1, examinationVersion: 1, questionNumber: 1 },
  { unique: true }
);

export const Question = mongoose.model<IQuestion>('Question', questionSchema);
