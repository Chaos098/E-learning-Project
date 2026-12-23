// Đối tượng dữ liệu (DTO) của thi cuối kỳ (US-30 → US-38).
import type { AttemptStatus, ClassStatus, ExamStatus, QuestionType } from "@/server/shared/enums";
import type { ExamPhase } from "@/server/shared/scoring";

/** Đề thi kèm lớp, dùng nội bộ ở lớp nghiệp vụ. */
export type ExamRecord = {
  id: number;
  classId: number;
  status: ExamStatus;
  name: string | null;
  description: string | null;
  questionCount: number | null;
  durationMinutes: number | null;
  openAt: Date | null;
  closeAt: Date | null;
  maxAttempts: number;
  answersPublishedAt: Date | null;
  klass: {
    id: number;
    name: string;
    status: ClassStatus;
    courseId: number;
    courseName: string;
    teacherId: number;
    startDate: Date;
    endDate: Date;
  };
};

export type ExamScheduleFields = {
  name: string;
  description: string | null;
  openAt: Date;
  closeAt: Date;
  durationMinutes: number;
  maxAttempts: number;
};

/** US-30, US-31: màn lên lịch thi của Admin. */
export type AdminExamView = ExamRecord & {
  phase: ExamPhase;
  singleCount: number;
  essayCount: number;
  answerCount: number;
  /** Đã mở đề hoặc đã có bài làm thì khoá lịch và đề. */
  locked: boolean;
  available: { single: number; essay: number };
};

export type AttemptSummary = {
  id: number;
  attemptNo: number;
  status: AttemptStatus;
  startedAt: Date;
  submittedAt: Date | null;
  /** Chỉ có sau khi công bố (BR-16). */
  score: number | null;
};

/** US-33: trang đề thi của học viên. */
export type StudentExamView = {
  classId: number;
  className: string;
  courseName: string;
  exam: {
    id: number;
    name: string | null;
    description: string | null;
    openAt: Date | null;
    closeAt: Date | null;
    durationMinutes: number | null;
    maxAttempts: number;
    questionCount: number | null;
    published: boolean;
  } | null;
  phase: ExamPhase;
  /** Nhãn US-33: Chưa mở / Đang mở / Đã đóng / Đã làm / Đã có điểm. */
  label: string;
  attempts: AttemptSummary[];
  inProgressId: number | null;
  canStart: boolean;
  /** Lý do không vào thi được (ví dụ mới đặt cọc, BR-10). */
  blockReason: string | null;
  finalScore: number | null;
};

/** Một câu trong bài đang làm: không có đáp án đúng (BR-24). */
export type AttemptQuestion = {
  questionId: number;
  orderNo: number;
  type: QuestionType;
  description: string;
  point: number;
  options: { id: number; content: string }[];
  chosenOptionId: number | null;
  answerText: string | null;
};

export type AttemptView = {
  answerId: number;
  classId: number;
  examName: string;
  attemptNo: number;
  status: AttemptStatus;
  deadline: Date;
  questions: AttemptQuestion[];
};

/** Kết quả một câu sau khi công bố, hoặc khi giảng viên chấm. */
export type ResultQuestion = {
  questionId: number;
  orderNo: number;
  type: QuestionType;
  description: string;
  point: number;
  options: { id: number; content: string; isCorrect: boolean }[];
  chosenOptionId: number | null;
  answerText: string | null;
  isCorrect: boolean | null;
  pointEarned: number | null;
  teacherComment: string | null;
};

export type AttemptResult = {
  answerId: number;
  classId: number;
  examName: string;
  studentName: string;
  attemptNo: number;
  status: AttemptStatus;
  score: number | null;
  submittedAt: Date | null;
  questions: ResultQuestion[];
};

/** US-36, US-37: màn thi cuối kỳ của giảng viên. */
export type TeacherExamView = {
  classId: number;
  className: string;
  courseName: string;
  exam: ExamRecord;
  phase: ExamPhase;
  answers: {
    id: number;
    studentName: string;
    studentEmail: string;
    attemptNo: number;
    status: AttemptStatus;
    score: number | null;
    submittedAt: Date | null;
  }[];
  pendingCount: number;
  canPublish: boolean;
  publishBlockReason: string | null;
};

/** US-32: xem trước đề kèm đáp án đúng (học viên không xem được). */
export type ExamPreview = {
  classId: number;
  className: string;
  examName: string | null;
  questionCount: number;
  point: number;
  questions: {
    id: number;
    orderNo: number;
    type: QuestionType;
    description: string;
    options: { id: number; content: string; isCorrect: boolean }[];
  }[];
};
