// Lớp nghiệp vụ — đọc thi cuối kỳ cho Admin (lịch thi), học viên (đề, bài làm, kết quả) và giảng viên (chấm bài).
// BR-16: học viên chỉ thấy điểm và đáp án sau khi công bố. BR-24: không gửi đáp án đúng khi đang làm bài.
import { type Actor, assertRole } from "@/server/auth/roles";
import { NotFoundError } from "@/server/errors";
import type {
  AdminExamView,
  AttemptResult,
  AttemptView,
  ExamPreview,
  StudentExamView,
  TeacherExamView,
} from "@/server/exams/dto";
import * as exams from "@/server/exams/repository";
import { answerIdSchema, classIdSchema } from "@/server/exams/schemas";
import { finalizeOverdueAttempts } from "@/server/exams/service";
import * as questions from "@/server/questions/repository";
import {
  attemptDeadline,
  bestScore,
  examLocked,
  examPhase,
  isOverdue,
  pointPerQuestion,
} from "@/server/shared/scoring";

export async function adminExamView(
  actor: Actor | null,
  classId: number | string,
  now: Date = new Date(),
): Promise<AdminExamView> {
  assertRole(actor, "ADMIN");
  const exam = await exams.findExamOfClass(classIdSchema.parse(classId));
  if (!exam) throw new NotFoundError("Không tìm thấy đề thi của lớp.");
  const [counts, answerCount, single, essay] = await Promise.all([
    exams.countExamQuestionsByType(exam.id),
    exams.countAnswers(exam.id),
    questions.listActiveQuestionIds(exam.klass.courseId, "SINGLE"),
    questions.listActiveQuestionIds(exam.klass.courseId, "ESSAY"),
  ]);
  return {
    ...exam,
    phase: examPhase(exam, now),
    singleCount: counts.single,
    essayCount: counts.essay,
    answerCount,
    locked: examLocked(exam, answerCount, now),
    available: { single: single.length, essay: essay.length },
  };
}

function phaseLabel(view: Pick<StudentExamView, "phase" | "attempts" | "exam">): string {
  if (view.exam?.published && view.attempts.length > 0) return "Đã có điểm";
  if (view.phase === "UNSCHEDULED") return "Chưa có lịch thi";
  if (view.phase === "UPCOMING") return "Chưa mở";
  if (view.attempts.some((attempt) => attempt.status !== "IN_PROGRESS") && view.phase === "CLOSED")
    return "Đã làm";
  if (view.phase === "OPEN") return "Đang mở";
  return view.attempts.length > 0 ? "Đã làm" : "Đã đóng";
}

/** US-33: đề thi cuối kỳ của lớp mà học viên đã được mở quyền. */
export async function studentExamView(
  actor: Actor | null,
  classId: number | string,
  now: Date = new Date(),
): Promise<StudentExamView> {
  assertRole(actor, "STUDENT");
  const id = classIdSchema.parse(classId);
  const seat = await exams.findStudentSeat(actor.id, id);
  if (!seat) throw new NotFoundError("Bạn chưa được vào lớp này.");
  const exam = await exams.findExamOfClass(id);
  if (!exam) throw new NotFoundError("Lớp chưa có đề thi.");
  await finalizeOverdueAttempts(exam.id, now);
  const rows = await exams.listStudentAttempts(exam.id, actor.id);
  const published = exam.answersPublishedAt !== null;
  const phase = examPhase(exam, now);
  const attempts = rows.map((row) => ({
    id: row.id,
    attemptNo: row.attemptNo,
    status: row.status,
    startedAt: row.startedAt,
    submittedAt: row.submittedAt,
    score: published ? row.score : null,
  }));
  const inProgress = rows.find((row) => row.status === "IN_PROGRESS") ?? null;
  const blockReason = !seat.paid
    ? "Bạn mới đặt cọc. Hãy trả đủ học phí để được thi cuối kỳ (BR-10)."
    : phase !== "OPEN"
      ? null
      : !inProgress && rows.length >= exam.maxAttempts
        ? `Bạn đã làm đủ ${exam.maxAttempts} lần cho phép.`
        : null;
  const view: StudentExamView = {
    classId: id,
    className: exam.klass.name,
    courseName: exam.klass.courseName,
    exam:
      exam.status === "DISABLED"
        ? null
        : {
            id: exam.id,
            name: exam.name,
            description: exam.description,
            openAt: exam.openAt,
            closeAt: exam.closeAt,
            durationMinutes: exam.durationMinutes,
            maxAttempts: exam.maxAttempts,
            questionCount: exam.questionCount,
            published,
          },
    phase,
    label: "",
    attempts,
    inProgressId: inProgress?.id ?? null,
    canStart: phase === "OPEN" && blockReason === null,
    blockReason,
    finalScore: published ? bestScore(rows.map((row) => row.score)) : null,
  };
  return { ...view, label: phaseLabel(view) };
}

function toResult(full: exams.AttemptFull): AttemptResult {
  const point = pointPerQuestion(full.exam.questionCount ?? full.details.length);
  return {
    answerId: full.attempt.id,
    classId: full.exam.classId,
    examName: full.exam.name ?? "Đề thi cuối kỳ",
    studentName: full.studentName,
    attemptNo: full.attempt.attemptNo,
    status: full.attempt.status,
    score: full.attempt.score,
    submittedAt: full.attempt.submittedAt,
    questions: full.details.map((detail) => ({ ...detail, point })),
  };
}

/**
 * US-34: bài của học viên. Đang làm: trả câu hỏi không kèm đáp án đúng (BR-24). Đã nộp: chỉ trả kết quả chi tiết sau
 * khi công bố (BR-16), trước đó `result` là `null`.
 */
export async function studentGetAttempt(
  actor: Actor | null,
  answerId: number | string,
  now: Date = new Date(),
): Promise<{ doing: AttemptView | null; result: AttemptResult | null; classId: number; published: boolean }> {
  assertRole(actor, "STUDENT");
  const id = answerIdSchema.parse(answerId);
  let full = await exams.findAttemptFull(id);
  if (!full || full.attempt.studentId !== actor.id) throw new NotFoundError("Không tìm thấy bài làm.");
  const deadline = attemptDeadline(full.attempt.startedAt, full.exam.durationMinutes, full.exam.closeAt);
  if (full.attempt.status === "IN_PROGRESS" && isOverdue(deadline, now)) {
    await finalizeOverdueAttempts(full.exam.id, now);
    full = (await exams.findAttemptFull(id))!;
  }
  const published = full.exam.answersPublishedAt !== null;
  if (full.attempt.status === "IN_PROGRESS") {
    const point = pointPerQuestion(full.exam.questionCount ?? full.details.length);
    return {
      classId: full.exam.classId,
      published,
      result: null,
      doing: {
        answerId: id,
        classId: full.exam.classId,
        examName: full.exam.name ?? "Đề thi cuối kỳ",
        attemptNo: full.attempt.attemptNo,
        status: full.attempt.status,
        deadline,
        questions: full.details.map((detail) => ({
          questionId: detail.questionId,
          orderNo: detail.orderNo,
          type: detail.type,
          description: detail.description,
          point,
          // BR-24: chỉ id và nội dung phương án, không có `isCorrect`.
          options: detail.options.map((option) => ({ id: option.id, content: option.content })),
          chosenOptionId: detail.chosenOptionId,
          answerText: detail.answerText,
        })),
      },
    };
  }
  return { classId: full.exam.classId, published, doing: null, result: published ? toResult(full) : null };
}

/** US-36, US-37: màn thi cuối kỳ của giảng viên đứng lớp. Bài quá hạn được tự nộp trước khi hiển thị. */
export async function teacherExamView(
  actor: Actor | null,
  classId: number | string,
  now: Date = new Date(),
): Promise<TeacherExamView> {
  assertRole(actor, "TEACHER");
  const exam = await exams.findExamOfClass(classIdSchema.parse(classId));
  if (!exam || exam.klass.teacherId !== actor.id) throw new NotFoundError("Không tìm thấy lớp bạn dạy.");
  await finalizeOverdueAttempts(exam.id, now);
  const answers = await exams.listExamAnswers(exam.id);
  const phase = examPhase(exam, now);
  const pendingCount = answers.filter((answer) => answer.status === "SUBMITTED").length;
  const inProgress = answers.filter((answer) => answer.status === "IN_PROGRESS").length;
  const publishBlockReason = exam.answersPublishedAt
    ? "Đã công bố."
    : phase === "UNSCHEDULED"
      ? "Đề chưa có lịch thi."
      : phase !== "CLOSED"
        ? "Đề chưa đóng, học viên vẫn có thể làm bài."
        : inProgress + pendingCount > 0
          ? `Còn ${inProgress + pendingCount} bài chưa chấm xong.`
          : null;
  return {
    classId: exam.classId,
    className: exam.klass.name,
    courseName: exam.klass.courseName,
    exam,
    phase,
    answers: answers.map((answer) => ({
      id: answer.id,
      studentName: answer.studentName,
      studentEmail: answer.studentEmail,
      attemptNo: answer.attemptNo,
      status: answer.status,
      score: answer.score,
      submittedAt: answer.submittedAt,
    })),
    pendingCount,
    canPublish: publishBlockReason === null,
    publishBlockReason,
  };
}

/** US-36: bài làm kèm đáp án đúng để giảng viên của lớp chấm. */
export async function teacherGetAnswer(
  actor: Actor | null,
  answerId: number | string,
): Promise<AttemptResult> {
  assertRole(actor, "TEACHER");
  const full = await exams.findAttemptFull(answerIdSchema.parse(answerId));
  if (!full || full.exam.klass.teacherId !== actor.id) throw new NotFoundError("Không tìm thấy bài làm.");
  return toResult(full);
}

/** US-32: Admin hoặc giảng viên đứng lớp xem trước đề kèm đáp án đúng; học viên không gọi được (BR-24). */
export async function previewExam(actor: Actor | null, classId: number | string): Promise<ExamPreview> {
  assertRole(actor, "ADMIN", "TEACHER");
  const exam = await exams.findExamOfClass(classIdSchema.parse(classId));
  if (!exam || (actor.role === "TEACHER" && exam.klass.teacherId !== actor.id)) {
    throw new NotFoundError("Không tìm thấy đề thi.");
  }
  const questions = await exams.listExamQuestions(exam.id);
  return {
    classId: exam.classId,
    className: exam.klass.name,
    examName: exam.name,
    questionCount: questions.length,
    point: pointPerQuestion(questions.length),
    questions,
  };
}
