// Tính điểm, hạn làm bài, trạng thái đề thi và quiz (US-31, US-34, US-35, US-38, US-43, US-44). Hàm thuần.

/** Làm tròn 2 chữ số thập phân (cột NUMERIC(5,2)). */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** BR-14, G-12: đề thang 10, điểm chia đều cho các câu. */
export const EXAM_MAX_SCORE = 10;

export function pointPerQuestion(questionCount: number): number {
  if (questionCount <= 0) return 0;
  return round2(EXAM_MAX_SCORE / questionCount);
}

/** Tổng điểm bài thi, không vượt 10 (làm tròn từng câu có thể làm tổng lệch vài phần trăm). */
export function examScore(points: number[]): number {
  return Math.min(EXAM_MAX_SCORE, round2(points.reduce((sum, point) => sum + point, 0)));
}

/** US-35: câu trắc nghiệm đúng khi phương án đã chọn là phương án đúng; bỏ trống là sai. */
export function gradeChoice(
  chosenOptionId: number | null,
  correctOptionId: number | null,
  point: number,
): { isCorrect: boolean; pointEarned: number } {
  const isCorrect = chosenOptionId !== null && chosenOptionId === correctOptionId;
  return { isCorrect, pointEarned: isCorrect ? point : 0 };
}

/** Thời gian cho phép trễ khi lưu / nộp (độ trễ mạng), sau đó bài bị tự nộp. */
export const SUBMIT_GRACE_MS = 15_000;

/** US-34: hạn làm bài = sớm hơn giữa lúc bắt đầu + thời lượng và giờ đóng đề. */
export function attemptDeadline(startedAt: Date, durationMinutes: number | null, closeAt: Date | null): Date {
  const byDuration = durationMinutes
    ? startedAt.getTime() + durationMinutes * 60_000
    : Number.POSITIVE_INFINITY;
  const byClose = closeAt ? closeAt.getTime() : Number.POSITIVE_INFINITY;
  const end = Math.min(byDuration, byClose);
  return new Date(Number.isFinite(end) ? end : startedAt.getTime() + 24 * 60 * 60_000);
}

export function isOverdue(deadline: Date, now: Date): boolean {
  return now.getTime() > deadline.getTime() + SUBMIT_GRACE_MS;
}

export type ExamPhase = "UNSCHEDULED" | "UPCOMING" | "OPEN" | "CLOSED";

/** G-11: trạng thái đề tính theo giờ server lúc đọc (không có tiến trình nền). */
export function examPhase(
  exam: { status: string; openAt: Date | null; closeAt: Date | null },
  now: Date,
): ExamPhase {
  if (exam.status === "DISABLED" || !exam.openAt || !exam.closeAt) return "UNSCHEDULED";
  if (exam.status === "CLOSED") return "CLOSED";
  if (now.getTime() < exam.openAt.getTime()) return "UPCOMING";
  if (now.getTime() < exam.closeAt.getTime()) return "OPEN";
  return "CLOSED";
}

/** US-31: đề đã mở, đã công bố hoặc đã có bài làm thì khoá lịch và đề (không đổi lịch, không random lại). */
export function examLocked(
  exam: { status: string; openAt: Date | null; answersPublishedAt: Date | null },
  answerCount: number,
  now: Date,
): boolean {
  if (answerCount > 0 || exam.answersPublishedAt) return true;
  return exam.status !== "DISABLED" && exam.openAt !== null && now.getTime() >= exam.openAt.getTime();
}

/** Lấy ngẫu nhiên `count` phần tử khác nhau (Fisher – Yates một phần). `random(n)` trả số nguyên trong [0, n). */
export function sample<T>(items: T[], count: number, random: (max: number) => number): T[] {
  const pool = [...items];
  const take = Math.min(count, pool.length);
  for (let i = 0; i < take; i += 1) {
    const j = i + random(pool.length - i);
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return pool.slice(0, take);
}

/** US-38: điểm cuối kỳ = lần làm có điểm cao nhất. */
export function bestScore(scores: (number | null)[]): number | null {
  const graded = scores.filter((score): score is number => score !== null);
  return graded.length ? Math.max(...graded) : null;
}

/** US-44: điểm của quiz là điểm lần làm sau cùng đã có điểm. */
export function latestScore(attempts: { attemptNo: number; score: number | null }[]): number | null {
  const graded = attempts
    .filter((attempt) => attempt.score !== null)
    .sort((a, b) => b.attemptNo - a.attemptNo);
  return graded[0]?.score ?? null;
}

/**
 * US-44, G-12: điểm quá trình = trung bình điểm quiz các chương đã có điểm, quy về thang 10
 * (`max` là tổng điểm của quiz; quiz nộp file chấm thang 10).
 */
export function processScore(quizzes: { score: number | null; max: number }[]): number | null {
  const scored = quizzes.filter((quiz) => quiz.score !== null && quiz.max > 0);
  if (scored.length === 0) return null;
  const total = scored.reduce((sum, quiz) => sum + (quiz.score! / quiz.max) * 10, 0);
  return round2(total / scored.length);
}

/** Điểm tối đa của quiz: trắc nghiệm = tổng điểm các câu; nộp file chấm thang 10 (G-12). */
export function quizMaxScore(quiz: { type: string; questions: { point: number }[] }): number {
  return quiz.type === "FILE"
    ? 10
    : round2(quiz.questions.reduce((sum, question) => sum + question.point, 0));
}
