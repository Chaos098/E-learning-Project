// Lớp nghiệp vụ — thi cuối kỳ: lên lịch và random đề (US-30, US-31), làm bài và nộp bài (US-34), tự chấm trắc nghiệm
// (US-35), giảng viên chấm tự luận (US-36), công bố và ghi điểm cuối kỳ (US-37, US-38).
// BR-10, BR-13 → BR-16, BR-20, BR-24, BR-25; G-11, G-12.
import { randomInt } from "node:crypto";

import { formatDateTime } from "@/lib/format";
import { type Actor, assertRole } from "@/server/auth/roles";
import { type DbContext, runInTransaction } from "@/server/data/client";
import { BusinessError, NotFoundError } from "@/server/errors";
import type { ExamRecord } from "@/server/exams/dto";
import * as exams from "@/server/exams/repository";
import {
  answerIdSchema,
  classIdSchema,
  gradeEssaySchema,
  type GradeEssayInput,
  type SaveAnswerInput,
  saveAnswerSchema,
  scheduleExamSchema,
  type ScheduleExamInput,
} from "@/server/exams/schemas";
import * as questions from "@/server/questions/repository";
import {
  attemptDeadline,
  bestScore,
  examLocked,
  examPhase,
  examScore,
  gradeChoice,
  isOverdue,
  pointPerQuestion,
  sample,
} from "@/server/shared/scoring";

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 00:00 giờ Việt Nam của ngày (cột DATE lưu nửa đêm UTC). */
function vnStartOf(date: Date): Date {
  return new Date(date.getTime() - VN_OFFSET_MS);
}

/**
 * US-30, US-31: Admin lên lịch thi và random đề từ câu `ACTIVE` của môn (không trùng, BR-13). Gọi lại để random lại
 * hoặc đổi lịch khi đề chưa mở và chưa có bài làm.
 */
export async function scheduleExam(
  actor: Actor | null,
  classId: number | string,
  input: ScheduleExamInput,
  now: Date = new Date(),
  random: (max: number) => number = randomInt,
): Promise<void> {
  assertRole(actor, "ADMIN");
  const id = classIdSchema.parse(classId);
  const data = scheduleExamSchema.parse(input);
  await runInTransaction(async (ctx) => {
    const exam = await exams.findExamOfClass(id, ctx);
    if (!exam) throw new NotFoundError("Không tìm thấy đề thi của lớp.");
    await exams.lockExam(ctx, exam.id);
    if (exam.klass.status === "CANCELLED" || exam.klass.status === "FINISHED") {
      throw new BusinessError("Lớp đã kết thúc hoặc đã huỷ, không lên lịch thi được.");
    }
    if (examLocked(exam, await exams.countAnswers(exam.id, ctx), now)) {
      throw new BusinessError("Đề đã mở hoặc đã có bài làm nên không đổi lịch và không random lại được.");
    }
    if (data.openAt.getTime() <= now.getTime()) throw new BusinessError("Giờ mở đề phải ở tương lai.");
    const classStart = vnStartOf(exam.klass.startDate);
    const classEnd = new Date(vnStartOf(exam.klass.endDate).getTime() + DAY_MS);
    if (data.openAt.getTime() < classStart.getTime() || data.closeAt.getTime() > classEnd.getTime()) {
      throw new BusinessError(
        `Lịch thi phải nằm trong thời gian học của lớp (${formatDateTime(classStart)} – ${formatDateTime(classEnd)}).`,
      );
    }
    if (data.durationMinutes * 60_000 > data.closeAt.getTime() - data.openAt.getTime()) {
      throw new BusinessError("Thời gian làm bài dài hơn khoảng mở đề.");
    }
    const [singles, essays] = [
      await questions.listActiveQuestionIds(exam.klass.courseId, "SINGLE", ctx),
      await questions.listActiveQuestionIds(exam.klass.courseId, "ESSAY", ctx),
    ];
    if (singles.length < data.singleCount || essays.length < data.essayCount) {
      throw new BusinessError(
        `Ngân hàng của môn chỉ có ${singles.length} câu trắc nghiệm và ${essays.length} câu tự luận đang dùng.`,
      );
    }
    const picked = [...sample(singles, data.singleCount, random), ...sample(essays, data.essayCount, random)];
    await exams.scheduleExam(
      ctx,
      exam.id,
      actor.id,
      {
        name: data.name,
        description: data.description,
        openAt: data.openAt,
        closeAt: data.closeAt,
        durationMinutes: data.durationMinutes,
        maxAttempts: data.maxAttempts,
      },
      picked,
    );
  });
}

// ---------- Làm bài, nộp bài, tự chấm ----------

/** US-35: tự chấm câu trắc nghiệm; câu tự luận bỏ trống được 0 điểm, câu có bài viết chờ giảng viên chấm. */
function autoGrade(full: exams.AttemptFull) {
  const point = pointPerQuestion(full.exam.questionCount ?? full.details.length);
  const grades: exams.DetailGrade[] = full.details.map((detail) => {
    if (detail.type === "SINGLE") {
      const correct = detail.options.find((option) => option.isCorrect)?.id ?? null;
      return { questionId: detail.questionId, ...gradeChoice(detail.chosenOptionId, correct, point) };
    }
    if (!detail.answerText?.trim())
      return { questionId: detail.questionId, isCorrect: false, pointEarned: 0 };
    return { questionId: detail.questionId, isCorrect: null, pointEarned: null };
  });
  const pending = grades.some((grade) => grade.pointEarned === null);
  return {
    grades,
    status: pending ? ("SUBMITTED" as const) : ("GRADED" as const),
    score: pending ? null : examScore(grades.map((grade) => grade.pointEarned ?? 0)),
  };
}

async function submitInTx(ctx: DbContext, full: exams.AttemptFull, now: Date): Promise<void> {
  const graded = autoGrade(full);
  await exams.writeGrades(ctx, full.attempt.id, graded.grades, {
    status: graded.status,
    score: graded.score,
    submittedAt: now,
    gradedAt: graded.status === "GRADED" ? now : null,
  });
}

function deadlineOf(full: exams.AttemptFull): Date {
  return attemptDeadline(full.attempt.startedAt, full.exam.durationMinutes, full.exam.closeAt);
}

/** G-11: bài quá hạn mà chưa nộp thì tự nộp (khi có người mở trang). Trả về `true` nếu vừa tự nộp. */
async function finalizeIfOverdue(ctx: DbContext, answerId: number, now: Date): Promise<boolean> {
  await exams.lockAttempt(ctx, answerId);
  const full = await exams.findAttemptFull(answerId, ctx);
  if (!full || full.attempt.status !== "IN_PROGRESS" || !isOverdue(deadlineOf(full), now)) return false;
  await submitInTx(ctx, full, now);
  return true;
}

/** Tự nộp mọi bài quá hạn của một đề (giảng viên mở màn chấm, công bố). */
export async function finalizeOverdueAttempts(examId: number, now: Date = new Date()): Promise<number> {
  const open = await exams.listInProgressAttempts(examId);
  let count = 0;
  for (const attempt of open) {
    if (await runInTransaction((ctx) => finalizeIfOverdue(ctx, attempt.id, now))) count += 1;
  }
  return count;
}

/** Bài làm của chính học viên (BR-20); bài của người khác coi như không có. */
async function ownAttempt(ctx: DbContext, actor: Actor, answerId: number) {
  await exams.lockAttempt(ctx, answerId);
  const full = await exams.findAttemptFull(answerId, ctx);
  if (!full || full.attempt.studentId !== actor.id) throw new NotFoundError("Không tìm thấy bài làm.");
  return full;
}

/**
 * US-34: bắt đầu một lần làm bài. Chỉ khi đề đang mở, học viên đã trả đủ học phí (BR-10), còn lượt; đang có bài dở
 * thì trả lại bài đó.
 */
export async function startAttempt(
  actor: Actor | null,
  classId: number | string,
  now: Date = new Date(),
): Promise<number> {
  assertRole(actor, "STUDENT");
  const id = classIdSchema.parse(classId);
  // Bài dở đã quá hạn được tự nộp trước khi tính lượt.
  const before = await exams.findExamOfClass(id);
  if (before) {
    for (const attempt of await exams.listStudentAttempts(before.id, actor.id)) {
      if (attempt.status === "IN_PROGRESS")
        await runInTransaction((ctx) => finalizeIfOverdue(ctx, attempt.id, now));
    }
  }
  return runInTransaction(async (ctx) => {
    const seat = await exams.findStudentSeat(actor.id, id, ctx);
    if (!seat) throw new NotFoundError("Bạn chưa được vào lớp này.");
    const exam = await exams.findExamOfClass(id, ctx);
    if (!exam) throw new NotFoundError("Lớp chưa có đề thi.");
    await exams.lockExam(ctx, exam.id);
    if (!seat.paid) throw new BusinessError("Bạn cần trả đủ học phí mới được thi cuối kỳ (BR-10).");
    if (examPhase(exam, now) !== "OPEN") throw new BusinessError("Đề thi không trong thời gian mở.");
    const attempts = await exams.listStudentAttempts(exam.id, actor.id, ctx);
    const open = attempts.find((attempt) => attempt.status === "IN_PROGRESS");
    if (open) return open.id;
    if (attempts.length >= exam.maxAttempts) {
      throw new BusinessError(`Bạn đã làm đủ ${exam.maxAttempts} lần cho phép.`);
    }
    return exams.createAttempt(ctx, exam.id, actor.id, attempts.length + 1, now);
  });
}

/** US-34: lưu ngay trả lời của một câu. Hết giờ thì bài được tự nộp và báo lỗi. */
export async function saveAnswer(
  actor: Actor | null,
  answerId: number | string,
  input: SaveAnswerInput,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "STUDENT");
  const id = answerIdSchema.parse(answerId);
  const data = saveAnswerSchema.parse(input);
  const expired = await runInTransaction(async (ctx) => {
    const full = await ownAttempt(ctx, actor, id);
    if (full.attempt.status !== "IN_PROGRESS") throw new BusinessError("Bài đã nộp, không sửa được nữa.");
    if (isOverdue(deadlineOf(full), now)) {
      await submitInTx(ctx, full, now);
      return true;
    }
    const detail = full.details.find((item) => item.questionId === data.questionId);
    if (!detail) throw new NotFoundError("Câu hỏi không thuộc đề này.");
    if (detail.type === "SINGLE") {
      if (data.optionId !== null && !detail.options.some((option) => option.id === data.optionId)) {
        throw new BusinessError("Phương án không thuộc câu hỏi này.");
      }
      await exams.saveAnswerDetail(ctx, id, data.questionId, {
        chosenOptionId: data.optionId,
        answerText: null,
      });
    } else {
      await exams.saveAnswerDetail(ctx, id, data.questionId, { chosenOptionId: null, answerText: data.text });
    }
    return false;
  });
  if (expired) throw new BusinessError("Đã hết giờ làm bài, bài đã được tự nộp.");
}

/** US-34, US-35: nộp bài; câu trắc nghiệm được chấm ngay. */
export async function submitAttempt(
  actor: Actor | null,
  answerId: number | string,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "STUDENT");
  const id = answerIdSchema.parse(answerId);
  await runInTransaction(async (ctx) => {
    const full = await ownAttempt(ctx, actor, id);
    if (full.attempt.status !== "IN_PROGRESS") return;
    await submitInTx(ctx, full, now);
  });
}

// ---------- Giảng viên chấm, công bố ----------

async function teacherExam(actor: Actor, exam: ExamRecord | null): Promise<ExamRecord> {
  if (!exam || exam.klass.teacherId !== actor.id)
    throw new NotFoundError("Không tìm thấy đề thi của lớp bạn dạy.");
  return exam;
}

/** US-36: giảng viên của lớp chấm câu tự luận (điểm ≤ điểm của câu). Chấm đủ thì bài chuyển `GRADED`. */
export async function gradeEssays(
  actor: Actor | null,
  answerId: number | string,
  input: GradeEssayInput,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = answerIdSchema.parse(answerId);
  const entries = gradeEssaySchema.parse(input);
  await runInTransaction(async (ctx) => {
    await exams.lockAttempt(ctx, id);
    const full = await exams.findAttemptFull(id, ctx);
    if (!full) throw new NotFoundError("Không tìm thấy bài làm.");
    await teacherExam(actor, full.exam);
    if (full.exam.answersPublishedAt) throw new BusinessError("Đã công bố điểm, không chấm lại được.");
    if (full.attempt.status === "IN_PROGRESS") throw new BusinessError("Học viên chưa nộp bài.");
    const point = pointPerQuestion(full.exam.questionCount ?? full.details.length);
    const byQuestion = new Map(entries.map((entry) => [entry.questionId, entry]));
    const grades: exams.DetailGrade[] = full.details.map((detail) => {
      const entry = byQuestion.get(detail.questionId);
      if (detail.type !== "ESSAY" || !entry) {
        return {
          questionId: detail.questionId,
          isCorrect: detail.isCorrect,
          pointEarned: detail.pointEarned,
        };
      }
      if (entry.point !== null && entry.point > point) {
        throw new BusinessError(`Điểm câu ${detail.orderNo} tối đa là ${point}.`);
      }
      return {
        questionId: detail.questionId,
        isCorrect: entry.point === null ? null : entry.point >= point,
        pointEarned: entry.point,
        teacherComment: entry.comment,
      };
    });
    const done = grades.every((grade) => grade.pointEarned !== null);
    await exams.writeGrades(ctx, id, grades, {
      status: done ? "GRADED" : "SUBMITTED",
      score: done ? examScore(grades.map((grade) => grade.pointEarned ?? 0)) : null,
      gradedAt: done ? now : null,
      gradedBy: actor.id,
    });
  });
}

/**
 * US-37, US-38: công bố đáp án và điểm khi đề đã đóng và mọi bài đã `GRADED`; ghi điểm cuối kỳ (lần cao nhất) vào hồ
 * sơ học viên.
 */
export async function publishResults(
  actor: Actor | null,
  classId: number | string,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = classIdSchema.parse(classId);
  const exam = await teacherExam(actor, await exams.findExamOfClass(id));
  await finalizeOverdueAttempts(exam.id, now);
  await runInTransaction(async (ctx) => {
    await exams.lockExam(ctx, exam.id);
    const current = (await exams.findExam(exam.id, ctx))!;
    if (current.answersPublishedAt) throw new BusinessError("Đã công bố trước đó.");
    if (examPhase(current, now) !== "CLOSED")
      throw new BusinessError("Đề chưa đóng, học viên vẫn có thể làm bài.");
    const answers = await exams.listExamAnswers(exam.id, ctx);
    const pending = answers.filter((answer) => answer.status !== "GRADED").length;
    if (pending > 0) throw new BusinessError(`Còn ${pending} bài chưa chấm xong.`);
    await exams.publishExam(ctx, exam.id, now);
    const byStudent = new Map<number, (number | null)[]>();
    for (const answer of answers) {
      byStudent.set(answer.studentId, [...(byStudent.get(answer.studentId) ?? []), answer.score]);
    }
    for (const [studentId, scores] of byStudent) {
      const best = bestScore(scores);
      if (best !== null) await exams.setLastExamPoint(ctx, exam.classId, studentId, best);
    }
  });
}
