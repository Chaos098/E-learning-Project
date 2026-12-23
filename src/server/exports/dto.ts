// Đối tượng dữ liệu (DTO) của file xuất Excel (US-62, Q-71).
import type { GradebookRow } from "@/server/classes/dto";
import type { AttemptStatus } from "@/server/shared/enums";

/** Một lượt thi cuối kỳ hoặc làm quiz. */
export type ScoreRow = {
  title: string;
  studentName: string;
  studentEmail: string;
  attemptNo: number;
  status: AttemptStatus;
  score: number | null;
  submittedAt: Date | null;
};

export type ClassScores = {
  className: string;
  gradebook: GradebookRow[];
  exams: ScoreRow[];
  quizzes: ScoreRow[];
};
