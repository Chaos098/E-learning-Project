// Đối tượng dữ liệu (DTO) của ngân hàng câu hỏi (US-26, US-27).
import type { QuestionStatus, QuestionType } from "@/server/shared/enums";

export type QuestionOptionRecord = { id: number; content: string; isCorrect: boolean; orderNo: number };

export type QuestionRecord = {
  id: number;
  courseId: number;
  teacherId: number;
  teacherName: string;
  teacherEmail: string;
  type: QuestionType;
  description: string;
  status: QuestionStatus;
  dateCreated: Date;
  options: QuestionOptionRecord[];
  /** Số câu trả lời đã có trong bài làm: > 0 thì khoá nội dung và đáp án (BR-23). */
  usedInAnswers: number;
  /** Số đề thi đang dùng câu này. */
  usedInExams: number;
};

export type QuestionFields = {
  courseId: number;
  type: QuestionType;
  description: string;
  options: { content: string; isCorrect: boolean }[];
};

/** Môn giảng viên đang dạy (có lớp chưa huỷ) kèm số câu hỏi. */
export type TeacherCourse = {
  id: number;
  name: string;
  activeSingle: number;
  activeEssay: number;
  hidden: number;
};
