// Đối tượng dữ liệu (DTO) của quiz theo chương (US-41 → US-44).
import type { AttemptStatus, FeedbackStatus, QuizStatus, QuizType } from "@/server/shared/enums";

export type QuizQuestionRecord = {
  id: number;
  orderNo: number;
  content: string;
  point: number;
  options: { id: number; content: string; isCorrect: boolean; orderNo: number }[];
};

export type QuizRecord = {
  id: number;
  classId: number;
  sectionId: number;
  sectionName: string;
  sectionOrder: number;
  title: string;
  type: QuizType;
  description: string | null;
  attachmentUrl: string | null;
  timeLimit: number | null;
  dueAt: Date | null;
  maxAttempts: number;
  status: QuizStatus;
  publishedAt: Date | null;
  questions: QuizQuestionRecord[];
  /** Số bài làm: > 0 thì khoá hẳn (BR-23). */
  resultCount: number;
  klass: { id: number; name: string; teacherId: number; courseId: number; courseName: string };
};

export type QuizFields = {
  sectionId: number;
  title: string;
  type: QuizType;
  description: string | null;
  timeLimit: number | null;
  dueAt: Date | null;
};

export type QuizResultRow = {
  id: number;
  quizId: number;
  studentId: number;
  studentName: string;
  studentEmail: string;
  attemptNo: number;
  status: AttemptStatus;
  score: number | null;
  fileUrl: string | null;
  teacherComment: string | null;
  startedAt: Date;
  submittedAt: Date | null;
};

/** Màn quiz của giảng viên: mỗi chương của môn, quiz (nếu có) của lớp. */
export type TeacherQuizOverview = {
  classId: number;
  className: string;
  courseName: string;
  sections: {
    id: number;
    name: string;
    orderNo: number;
    quiz: Omit<QuizRecord, "questions" | "klass"> | null;
  }[];
};

export type TeacherQuizDetail = QuizRecord & { results: QuizResultRow[]; maxScore: number };

/** Màn quiz của học viên. */
export type StudentQuizItem = {
  quizId: number;
  sectionName: string;
  sectionOrder: number;
  title: string;
  type: QuizType;
  dueAt: Date | null;
  timeLimit: number | null;
  maxAttempts: number;
  attemptsUsed: number;
  /** Điểm lần làm sau cùng đã có điểm (US-44). */
  score: number | null;
  maxScore: number;
};

export type StudentQuizList = {
  classId: number;
  className: string;
  courseName: string;
  quizzes: StudentQuizItem[];
  /** Điểm quá trình (thang 10, G-12). */
  processScore: number | null;
};

export type StudentQuizDetail = {
  quiz: Omit<QuizRecord, "questions" | "klass" | "resultCount"> & {
    questionCount: number;
    maxScore: number;
    className: string;
  };
  attempts: {
    id: number;
    attemptNo: number;
    status: AttemptStatus;
    score: number | null;
    teacherComment: string | null;
    submittedAt: Date | null;
    hasFile: boolean;
  }[];
  inProgressId: number | null;
  canStart: boolean;
  canSubmitFile: boolean;
  blockReason: string | null;
};

/** US-50: báo sai sót quiz đã khoá. */
export type QuizFeedbackRecord = {
  id: number;
  quizId: number;
  quizTitle: string;
  classId: number;
  className: string;
  teacherName: string;
  content: string;
  status: FeedbackStatus;
  adminName: string | null;
  adminNote: string | null;
  createdAt: Date;
  resolvedAt: Date | null;
};

export type QuizFeedbackDetail = QuizFeedbackRecord & { maxScore: number; results: QuizResultRow[] };
