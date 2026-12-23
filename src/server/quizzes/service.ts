// Lớp nghiệp vụ — quiz theo chương (US-41 → US-44, BR-17, BR-23, BR-24, G-12).
import { type Actor, assertRole } from "@/server/auth/roles";
import { type DbContext, runInTransaction } from "@/server/data/client";
import { BusinessError, NotFoundError } from "@/server/errors";
import { readUpload, saveUpload, type StoredFile } from "@/server/files/storage";
import * as learning from "@/server/learning/repository";
import type { QuizRecord } from "@/server/quizzes/dto";
import * as quizzes from "@/server/quizzes/repository";
import {
  classIdSchema,
  gradeFileSchema,
  type GradeFileInput,
  quizIdSchema,
  type QuizInput,
  quizQuestionSchema,
  type QuizQuestionInput,
  quizSchema,
  resolveFeedbackSchema,
  type ResolveFeedbackInput,
  resultIdSchema,
  feedbackIdSchema,
  feedbackSchema,
} from "@/server/quizzes/schemas";
import {
  attemptDeadline,
  gradeChoice,
  isOverdue,
  latestScore,
  processScore,
  quizMaxScore,
  round2,
} from "@/server/shared/scoring";

/** BR-17: trắc nghiệm làm tối đa 2 lần, nộp file 1 lần. */
const MAX_ATTEMPTS = { MCQ: 2, FILE: 1 } as const;

// ---------- Giảng viên soạn quiz ----------

async function ownQuiz(ctx: DbContext, actor: Actor, quizId: number): Promise<QuizRecord> {
  await quizzes.lockQuiz(ctx, quizId);
  const quiz = await quizzes.findQuiz(quizId, ctx);
  if (!quiz || quiz.klass.teacherId !== actor.id)
    throw new NotFoundError("Không tìm thấy quiz của lớp bạn dạy.");
  return quiz;
}

function assertEditable(quiz: QuizRecord) {
  if (quiz.resultCount > 0) {
    throw new BusinessError("Quiz đã có học viên làm bài nên đã khoá: không sửa, không nhân bản (BR-23).");
  }
  if (quiz.status === "CLOSED") throw new BusinessError("Quiz đã đóng.");
}

/** US-41: giảng viên đứng lớp tạo quiz cho một chương (mỗi chương đúng 1 quiz trong mỗi lớp). */
export async function createQuiz(
  actor: Actor | null,
  classId: number | string,
  input: QuizInput,
): Promise<number> {
  assertRole(actor, "TEACHER");
  const id = classIdSchema.parse(classId);
  const data = quizSchema.parse(input);
  return runInTransaction(async (ctx) => {
    const klass = await quizzes.findClassWithSections(id, ctx);
    if (!klass || klass.teacherId !== actor.id) throw new NotFoundError("Không tìm thấy lớp bạn dạy.");
    if (klass.status === "CANCELLED" || klass.status === "FINISHED") {
      throw new BusinessError("Lớp đã kết thúc hoặc đã huỷ.");
    }
    if (!klass.course.sections.some((section) => section.id === data.sectionId)) {
      throw new BusinessError("Chương không thuộc môn của lớp.");
    }
    const existing = await quizzes.listQuizzesOfClass(id, ctx);
    if (existing.some((quiz) => quiz.sectionId === data.sectionId)) {
      throw new BusinessError("Chương này đã có quiz trong lớp (mỗi chương 1 quiz).");
    }
    return quizzes.createQuiz(ctx, id, data, MAX_ATTEMPTS[data.type]);
  });
}

/** US-41: sửa quiz chưa có bài làm; chỉ đổi dạng khi còn `DRAFT`. Không đổi chương. */
export async function updateQuiz(
  actor: Actor | null,
  quizId: number | string,
  input: QuizInput,
  attachment?: File | null,
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = quizIdSchema.parse(quizId);
  const data = quizSchema.parse(input);
  const stored = attachment && attachment.size > 0 ? await saveUpload("quizzes", attachment) : null;
  await runInTransaction(async (ctx) => {
    const quiz = await ownQuiz(ctx, actor, id);
    assertEditable(quiz);
    if (data.sectionId !== quiz.sectionId) throw new BusinessError("Không đổi được chương của quiz.");
    if (data.type !== quiz.type && quiz.status !== "DRAFT") {
      throw new BusinessError("Quiz đã publish nên không đổi dạng được.");
    }
    await quizzes.updateQuiz(ctx, id, data, MAX_ATTEMPTS[data.type]);
    if (stored) await quizzes.setQuizAttachment(ctx, id, stored);
  });
}

export async function addQuizQuestion(
  actor: Actor | null,
  quizId: number | string,
  input: QuizQuestionInput,
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = quizIdSchema.parse(quizId);
  const data = quizQuestionSchema.parse(input);
  await runInTransaction(async (ctx) => {
    const quiz = await ownQuiz(ctx, actor, id);
    assertEditable(quiz);
    if (quiz.type !== "MCQ") throw new BusinessError("Chỉ quiz trắc nghiệm có câu hỏi.");
    await quizzes.addQuizQuestion(ctx, id, data);
  });
}

export async function deleteQuizQuestion(actor: Actor | null, questionId: number | string): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = quizIdSchema.parse(questionId);
  await runInTransaction(async (ctx) => {
    const quizId = await quizzes.findQuizQuestionQuizId(id, ctx);
    if (quizId === null) throw new NotFoundError("Không tìm thấy câu hỏi.");
    assertEditable(await ownQuiz(ctx, actor, quizId));
    await quizzes.deleteQuizQuestion(ctx, id);
  });
}

/** US-41: publish quiz đủ nội dung (trắc nghiệm có câu hỏi; nộp file có mô tả hoặc file đề và hạn nộp ở tương lai). */
export async function publishQuiz(
  actor: Actor | null,
  quizId: number | string,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = quizIdSchema.parse(quizId);
  await runInTransaction(async (ctx) => {
    const quiz = await ownQuiz(ctx, actor, id);
    if (quiz.status !== "DRAFT") throw new BusinessError("Quiz đã publish.");
    if (quiz.type === "MCQ" && quiz.questions.length === 0) throw new BusinessError("Quiz chưa có câu hỏi.");
    if (quiz.type === "FILE") {
      if (!quiz.description && !quiz.attachmentUrl)
        throw new BusinessError("Quiz nộp file cần mô tả đề hoặc file đề.");
      if (!quiz.dueAt || quiz.dueAt.getTime() <= now.getTime())
        throw new BusinessError("Hạn nộp phải ở tương lai.");
    }
    await quizzes.setQuizStatus(ctx, id, "PUBLISHED", now);
  });
}

// ---------- Học viên làm quiz ----------

/** BR-10: học viên đã cọc hoặc trả đủ được làm quiz của lớp; quiz phải đã publish. */
async function studentQuiz(ctx: DbContext, actor: Actor, quizId: number): Promise<QuizRecord> {
  const quiz = await quizzes.findQuiz(quizId, ctx);
  if (!quiz || quiz.status === "DRAFT") throw new NotFoundError("Không tìm thấy quiz.");
  if (!(await learning.findClassAccess(actor.id, quiz.classId, ctx)))
    throw new NotFoundError("Không tìm thấy quiz.");
  return quiz;
}

/** US-44, G-12: tính lại điểm quá trình của học viên trong lớp sau mỗi lần có điểm quiz. */
async function refreshProcessScore(ctx: DbContext, classId: number, studentId: number): Promise<void> {
  const list = (await quizzes.listQuizzesOfClass(classId, ctx)).filter((quiz) => quiz.status !== "DRAFT");
  const results = await quizzes.listResults({ quizIds: list.map((quiz) => quiz.id), studentId }, ctx);
  const point = processScore(
    list.map((quiz) => ({
      max: quizMaxScore(quiz),
      score: latestScore(results.filter((result) => result.quizId === quiz.id)),
    })),
  );
  await quizzes.setMiddleExamPoint(ctx, classId, studentId, point);
}

function quizDeadline(quiz: QuizRecord, startedAt: Date): Date {
  return attemptDeadline(startedAt, quiz.timeLimit, null);
}

async function gradeMcq(ctx: DbContext, quiz: QuizRecord, resultId: number, studentId: number, now: Date) {
  const choices = await quizzes.findResultChoices(resultId, ctx);
  const grades = quiz.questions.map((question) => {
    const correct = question.options.find((option) => option.isCorrect)?.id ?? null;
    return {
      quizQuestionId: question.id,
      ...gradeChoice(choices.get(question.id) ?? null, correct, question.point),
    };
  });
  const score = round2(grades.reduce((sum, grade) => sum + grade.pointEarned, 0));
  await quizzes.writeQuizGrades(ctx, resultId, grades, score, now);
  await refreshProcessScore(ctx, quiz.classId, studentId);
}

/** US-42: bắt đầu một lần làm quiz trắc nghiệm (tối đa 2 lần); đang có lần dở thì trả lại lần đó. */
export async function startQuiz(
  actor: Actor | null,
  quizId: number | string,
  now: Date = new Date(),
): Promise<number> {
  assertRole(actor, "STUDENT");
  const id = quizIdSchema.parse(quizId);
  return runInTransaction(async (ctx) => {
    await quizzes.lockQuiz(ctx, id);
    const quiz = await studentQuiz(ctx, actor, id);
    if (quiz.type !== "MCQ") throw new BusinessError("Quiz này là dạng nộp file.");
    if (quiz.status !== "PUBLISHED") throw new BusinessError("Quiz đã đóng.");
    const mine = await quizzes.listResults({ quizId: id, studentId: actor.id }, ctx);
    const open = mine.find((result) => result.status === "IN_PROGRESS");
    if (open) {
      if (!isOverdue(quizDeadline(quiz, open.startedAt), now)) return open.id;
      await gradeMcq(ctx, quiz, open.id, actor.id, now);
    }
    if (mine.length >= quiz.maxAttempts) throw new BusinessError(`Bạn đã làm đủ ${quiz.maxAttempts} lần.`);
    return quizzes.createResult(ctx, {
      quizId: id,
      studentId: actor.id,
      attemptNo: mine.length + 1,
      now,
      status: "IN_PROGRESS",
      questionIds: quiz.questions.map((question) => question.id),
    });
  });
}

async function ownResult(ctx: DbContext, actor: Actor, resultId: number) {
  await quizzes.lockResult(ctx, resultId);
  const result = await quizzes.findResult(resultId, ctx);
  if (!result || result.studentId !== actor.id) throw new NotFoundError("Không tìm thấy bài làm.");
  const quiz = (await quizzes.findQuiz(result.quizId, ctx))!;
  return { result, quiz };
}

/** US-42: lưu phương án đã chọn; hết giờ thì tự nộp. */
export async function saveQuizAnswer(
  actor: Actor | null,
  resultId: number | string,
  input: { questionId: number | string; optionId: number | null },
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "STUDENT");
  const id = resultIdSchema.parse(resultId);
  const questionId = quizIdSchema.parse(input.questionId);
  const expired = await runInTransaction(async (ctx) => {
    const { result, quiz } = await ownResult(ctx, actor, id);
    if (result.status !== "IN_PROGRESS") throw new BusinessError("Bài đã nộp, không sửa được nữa.");
    if (isOverdue(quizDeadline(quiz, result.startedAt), now)) {
      await gradeMcq(ctx, quiz, id, actor.id, now);
      return true;
    }
    const question = quiz.questions.find((item) => item.id === questionId);
    if (!question) throw new NotFoundError("Câu hỏi không thuộc quiz này.");
    if (input.optionId !== null && !question.options.some((option) => option.id === input.optionId)) {
      throw new BusinessError("Phương án không thuộc câu hỏi này.");
    }
    await quizzes.saveChoice(ctx, id, questionId, input.optionId);
    return false;
  });
  if (expired) throw new BusinessError("Đã hết giờ làm quiz, bài đã được tự nộp.");
}

/** US-42, US-43: nộp quiz trắc nghiệm, hệ thống chấm ngay. */
export async function submitQuiz(
  actor: Actor | null,
  resultId: number | string,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "STUDENT");
  const id = resultIdSchema.parse(resultId);
  await runInTransaction(async (ctx) => {
    const { result, quiz } = await ownResult(ctx, actor, id);
    if (result.status !== "IN_PROGRESS") return;
    await gradeMcq(ctx, quiz, id, actor.id, now);
  });
}

/** G-11: bài quiz quá giờ được tự nộp khi học viên mở lại. */
export async function finalizeOverdueQuiz(resultId: number, now: Date = new Date()): Promise<void> {
  await runInTransaction(async (ctx) => {
    await quizzes.lockResult(ctx, resultId);
    const result = await quizzes.findResult(resultId, ctx);
    if (!result || result.status !== "IN_PROGRESS") return;
    const quiz = (await quizzes.findQuiz(result.quizId, ctx))!;
    if (isOverdue(quizDeadline(quiz, result.startedAt), now))
      await gradeMcq(ctx, quiz, resultId, result.studentId, now);
  });
}

/** US-42: nộp file cho quiz nộp file — 1 lần, trước hạn nộp, file theo NFR-05. */
export async function submitQuizFile(
  actor: Actor | null,
  quizId: number | string,
  file: File | null,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "STUDENT");
  const id = quizIdSchema.parse(quizId);
  if (!file || file.size === 0) throw new BusinessError("Hãy chọn file bài làm.");
  // Kiểm tra quyền và hạn trước khi ghi file ra đĩa.
  await runInTransaction(async (ctx) => {
    const quiz = await studentQuiz(ctx, actor, id);
    if (quiz.type !== "FILE") throw new BusinessError("Quiz này là dạng trắc nghiệm.");
  });
  const stored = await saveUpload("quiz-submissions", file);
  await runInTransaction(async (ctx) => {
    await quizzes.lockQuiz(ctx, id);
    const quiz = await studentQuiz(ctx, actor, id);
    if (quiz.status !== "PUBLISHED") throw new BusinessError("Quiz đã đóng.");
    if (quiz.dueAt && now.getTime() > quiz.dueAt.getTime()) throw new BusinessError("Đã quá hạn nộp bài.");
    const mine = await quizzes.listResults({ quizId: id, studentId: actor.id }, ctx);
    if (mine.length >= quiz.maxAttempts) throw new BusinessError("Bạn đã nộp bài cho quiz này.");
    await quizzes.createResult(ctx, {
      quizId: id,
      studentId: actor.id,
      attemptNo: mine.length + 1,
      now,
      status: "SUBMITTED",
      fileUrl: stored,
      questionIds: [],
    });
  });
}

/** US-43: giảng viên của lớp chấm bài nộp file (thang 10). */
export async function gradeQuizFile(
  actor: Actor | null,
  resultId: number | string,
  input: GradeFileInput,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = resultIdSchema.parse(resultId);
  const data = gradeFileSchema.parse(input);
  await runInTransaction(async (ctx) => {
    await quizzes.lockResult(ctx, id);
    const result = await quizzes.findResult(id, ctx);
    if (!result) throw new NotFoundError("Không tìm thấy bài làm.");
    const quiz = await quizzes.findQuiz(result.quizId, ctx);
    if (!quiz || quiz.klass.teacherId !== actor.id) throw new NotFoundError("Không tìm thấy bài làm.");
    if (quiz.type !== "FILE" || result.status === "IN_PROGRESS")
      throw new BusinessError("Bài này không chấm tay.");
    await quizzes.gradeFileResult(ctx, id, data.score, data.comment, now);
    await refreshProcessScore(ctx, quiz.classId, result.studentId);
  });
}

// ---------- Tải file ----------

export type QuizFileDownload = { status: "ok"; file: StoredFile } | { status: "forbidden" | "missing" };

/** File đề của quiz nộp file: giảng viên của lớp và học viên của lớp (quiz đã publish). */
export async function downloadQuizAttachment(actor: Actor | null, quizId: number): Promise<QuizFileDownload> {
  if (!actor) return { status: "forbidden" };
  const quiz = await quizzes.findQuiz(quizId);
  if (!quiz?.attachmentUrl) return { status: "missing" };
  const allowed =
    (actor.role === "TEACHER" && quiz.klass.teacherId === actor.id) ||
    (actor.role === "STUDENT" &&
      quiz.status !== "DRAFT" &&
      (await learning.findClassAccess(actor.id, quiz.classId)) !== null);
  if (!allowed) return { status: "forbidden" };
  try {
    return { status: "ok", file: await readUpload(quiz.attachmentUrl) };
  } catch {
    return { status: "missing" };
  }
}

/** File bài nộp: học viên nộp bài và giảng viên của lớp. */
export async function downloadQuizSubmission(
  actor: Actor | null,
  resultId: number,
): Promise<QuizFileDownload> {
  if (!actor) return { status: "forbidden" };
  const result = await quizzes.findResult(resultId);
  if (!result?.fileUrl) return { status: "missing" };
  const quiz = await quizzes.findQuiz(result.quizId);
  const allowed =
    (actor.role === "STUDENT" && result.studentId === actor.id) ||
    (actor.role === "TEACHER" && quiz?.klass.teacherId === actor.id);
  if (!allowed) return { status: "forbidden" };
  try {
    return { status: "ok", file: await readUpload(result.fileUrl) };
  } catch {
    return { status: "missing" };
  }
}

// ---------- US-50: báo sai sót quiz đã khoá ----------

/** US-50: giảng viên đứng lớp báo sai sót của quiz đã publish cho Admin (trạng thái `PENDING`). */
export async function reportQuizIssue(
  actor: Actor | null,
  quizId: number | string,
  input: { content: string },
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = quizIdSchema.parse(quizId);
  const data = feedbackSchema.parse(input);
  await runInTransaction(async (ctx) => {
    const quiz = await quizzes.findQuiz(id, ctx);
    if (!quiz || quiz.klass.teacherId !== actor.id)
      throw new NotFoundError("Không tìm thấy quiz của lớp bạn dạy.");
    if (quiz.status === "DRAFT")
      throw new BusinessError("Quiz còn nháp thì sửa trực tiếp, không cần báo sai sót.");
    await quizzes.createFeedback(ctx, id, actor.id, data.content, now);
  });
}

/**
 * US-50: Admin xử lý báo sai sót — chấp nhận thì điều chỉnh điểm các bài làm bị ảnh hưởng (ghi `adjust_note`, không
 * sửa nội dung quiz) rồi tính lại điểm quá trình; hoặc từ chối. Giảng viên thấy kết quả.
 */
export async function resolveQuizFeedback(
  actor: Actor | null,
  feedbackId: number | string,
  input: ResolveFeedbackInput,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "ADMIN");
  const id = feedbackIdSchema.parse(feedbackId);
  const data = resolveFeedbackSchema.parse(input);
  await runInTransaction(async (ctx) => {
    await quizzes.lockFeedback(ctx, id);
    const feedback = await quizzes.findFeedback(id, ctx);
    if (!feedback) throw new NotFoundError("Không tìm thấy báo sai sót.");
    if (feedback.status !== "PENDING") throw new BusinessError("Báo sai sót đã được xử lý.");
    const quiz = (await quizzes.findQuiz(feedback.quizId, ctx))!;
    const changed = new Set<number>();
    if (data.decision === "RESOLVED") {
      const max = quizMaxScore(quiz);
      const results = await quizzes.listResults({ quizId: quiz.id }, ctx);
      for (const adjustment of data.adjustments) {
        if (adjustment.score === null) continue;
        const result = results.find((item) => item.id === adjustment.resultId);
        if (!result) throw new BusinessError("Bài làm không thuộc quiz này.");
        if (result.status !== "GRADED") throw new BusinessError("Chỉ điều chỉnh được bài đã có điểm.");
        if (adjustment.score > max) throw new BusinessError(`Điểm điều chỉnh tối đa là ${max}.`);
        if (adjustment.score === result.score) continue;
        await quizzes.adjustResultScore(
          ctx,
          result.id,
          adjustment.score,
          `${data.adminNote} (từ ${result.score ?? 0} thành ${adjustment.score}, ${now.toISOString().slice(0, 10)})`,
        );
        changed.add(result.studentId);
      }
    }
    await quizzes.closeFeedback(ctx, id, data.decision, actor.id, data.adminNote, now);
    for (const studentId of changed) await refreshProcessScore(ctx, quiz.classId, studentId);
  });
}
