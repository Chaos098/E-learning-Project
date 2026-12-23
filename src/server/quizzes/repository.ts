// Lớp truy cập dữ liệu của quiz theo chương: bảng `quiz`, `quiz_question`, `quiz_option`, `quiz_result`,
// `quiz_result_detail`, cột `middle_exam_point` của `student_courses_detail`.
import { Prisma } from "@/generated/prisma/client";
import { conn, type DbContext } from "@/server/data/client";
import type { QuizFeedbackRecord, QuizFields, QuizRecord, QuizResultRow } from "@/server/quizzes/dto";
import type { AttemptStatus, FeedbackStatus, QuizStatus } from "@/server/shared/enums";

const quizInclude = {
  section: { select: { name: true, orderNo: true } },
  class: {
    select: { id: true, name: true, teacherId: true, courseId: true, course: { select: { name: true } } },
  },
  questions: {
    orderBy: { orderNo: "asc" },
    include: { options: { orderBy: { orderNo: "asc" } } },
  },
  _count: { select: { results: true } },
} as const satisfies Prisma.QuizInclude;

type QuizRow = Prisma.QuizGetPayload<{ include: typeof quizInclude }>;

function toQuiz(row: QuizRow): QuizRecord {
  return {
    id: row.id,
    classId: row.classId,
    sectionId: row.sectionId,
    sectionName: row.section.name,
    sectionOrder: row.section.orderNo,
    title: row.title,
    type: row.type,
    description: row.description,
    attachmentUrl: row.attachmentUrl,
    timeLimit: row.timeLimit,
    dueAt: row.dueAt,
    maxAttempts: row.maxAttempts,
    status: row.status,
    publishedAt: row.publishedAt,
    resultCount: row._count.results,
    questions: row.questions.map((question) => ({
      id: question.id,
      orderNo: question.orderNo,
      content: question.content,
      point: Number(question.point),
      options: question.options.map((option) => ({
        id: option.id,
        content: option.content,
        isCorrect: option.isCorrect,
        orderNo: option.orderNo,
      })),
    })),
    klass: {
      id: row.class.id,
      name: row.class.name,
      teacherId: row.class.teacherId,
      courseId: row.class.courseId,
      courseName: row.class.course.name,
    },
  };
}

export async function findQuiz(id: number, ctx?: DbContext): Promise<QuizRecord | null> {
  const row = await conn(ctx).quiz.findUnique({ where: { id }, include: quizInclude });
  return row ? toQuiz(row) : null;
}

export async function listQuizzesOfClass(classId: number, ctx?: DbContext): Promise<QuizRecord[]> {
  const rows = await conn(ctx).quiz.findMany({
    where: { classId },
    include: quizInclude,
    orderBy: { section: { orderNo: "asc" } },
  });
  return rows.map(toQuiz);
}

/** Lớp kèm các chương của môn (để giảng viên chọn chương khi tạo quiz). */
export async function findClassWithSections(classId: number, ctx?: DbContext) {
  return conn(ctx).class.findUnique({
    where: { id: classId },
    select: {
      id: true,
      name: true,
      status: true,
      teacherId: true,
      course: {
        select: {
          name: true,
          sections: { orderBy: { orderNo: "asc" }, select: { id: true, name: true, orderNo: true } },
        },
      },
    },
  });
}

export async function lockQuiz(ctx: DbContext, quizId: number): Promise<void> {
  await ctx.$queryRaw`SELECT quiz_id FROM quiz WHERE quiz_id = ${quizId} FOR UPDATE`;
}

export async function createQuiz(ctx: DbContext, classId: number, fields: QuizFields, maxAttempts: number) {
  const row = await ctx.quiz.create({
    data: { classId, ...fields, maxAttempts, dateCreated: new Date() },
    select: { id: true },
  });
  return row.id;
}

export async function updateQuiz(ctx: DbContext, quizId: number, fields: QuizFields, maxAttempts: number) {
  await ctx.quiz.update({ where: { id: quizId }, data: { ...fields, maxAttempts } });
}

export async function setQuizAttachment(ctx: DbContext, quizId: number, attachmentUrl: string | null) {
  await ctx.quiz.update({ where: { id: quizId }, data: { attachmentUrl } });
}

export async function setQuizStatus(ctx: DbContext, quizId: number, status: QuizStatus, publishedAt?: Date) {
  await ctx.quiz.update({ where: { id: quizId }, data: { status, ...(publishedAt ? { publishedAt } : {}) } });
}

export async function addQuizQuestion(
  ctx: DbContext,
  quizId: number,
  question: { content: string; point: number; options: { content: string; isCorrect: boolean }[] },
): Promise<void> {
  const last = await ctx.quizQuestion.findFirst({
    where: { quizId },
    orderBy: { orderNo: "desc" },
    select: { orderNo: true },
  });
  await ctx.quizQuestion.create({
    data: {
      quizId,
      content: question.content,
      point: new Prisma.Decimal(question.point),
      orderNo: (last?.orderNo ?? 0) + 1,
      options: {
        create: question.options.map((option, index) => ({ ...option, orderNo: index + 1 })),
      },
    },
  });
}

export async function findQuizQuestionQuizId(questionId: number, ctx?: DbContext): Promise<number | null> {
  const row = await conn(ctx).quizQuestion.findUnique({
    where: { id: questionId },
    select: { quizId: true },
  });
  return row?.quizId ?? null;
}

export async function deleteQuizQuestion(ctx: DbContext, questionId: number): Promise<void> {
  await ctx.quizQuestion.delete({ where: { id: questionId } });
}

const resultSelect = {
  id: true,
  quizId: true,
  studentId: true,
  attemptNo: true,
  status: true,
  score: true,
  fileUrl: true,
  teacherComment: true,
  startedAt: true,
  submittedAt: true,
  student: { select: { user: { select: { name: true, email: true } } } },
} as const satisfies Prisma.QuizResultSelect;

function toResult(row: Prisma.QuizResultGetPayload<{ select: typeof resultSelect }>): QuizResultRow {
  return {
    id: row.id,
    quizId: row.quizId,
    studentId: row.studentId,
    studentName: row.student.user.name,
    studentEmail: row.student.user.email,
    attemptNo: row.attemptNo,
    status: row.status,
    score: row.score === null ? null : Number(row.score),
    fileUrl: row.fileUrl,
    teacherComment: row.teacherComment,
    startedAt: row.startedAt,
    submittedAt: row.submittedAt,
  };
}

export async function listResults(
  where: { quizId?: number; quizIds?: number[]; studentId?: number },
  ctx?: DbContext,
): Promise<QuizResultRow[]> {
  const rows = await conn(ctx).quizResult.findMany({
    where: {
      ...(where.quizId ? { quizId: where.quizId } : {}),
      ...(where.quizIds ? { quizId: { in: where.quizIds } } : {}),
      ...(where.studentId ? { studentId: where.studentId } : {}),
    },
    orderBy: [{ student: { user: { name: "asc" } } }, { attemptNo: "asc" }],
    select: resultSelect,
  });
  return rows.map(toResult);
}

export async function findResult(resultId: number, ctx?: DbContext): Promise<QuizResultRow | null> {
  const row = await conn(ctx).quizResult.findUnique({ where: { id: resultId }, select: resultSelect });
  return row ? toResult(row) : null;
}

export async function lockResult(ctx: DbContext, resultId: number): Promise<void> {
  await ctx.$queryRaw`SELECT result_id FROM quiz_result WHERE result_id = ${resultId} FOR UPDATE`;
}

export async function createResult(
  ctx: DbContext,
  data: {
    quizId: number;
    studentId: number;
    attemptNo: number;
    now: Date;
    status: AttemptStatus;
    fileUrl?: string;
    questionIds: number[];
  },
): Promise<number> {
  const row = await ctx.quizResult.create({
    data: {
      quizId: data.quizId,
      studentId: data.studentId,
      attemptNo: data.attemptNo,
      status: data.status,
      startedAt: data.now,
      ...(data.fileUrl ? { fileUrl: data.fileUrl, submittedAt: data.now } : {}),
      details: { create: data.questionIds.map((quizQuestionId) => ({ quizQuestionId })) },
    },
    select: { id: true },
  });
  return row.id;
}

export async function findResultChoices(resultId: number, ctx?: DbContext) {
  const rows = await conn(ctx).quizResultDetail.findMany({
    where: { resultId },
    select: { quizQuestionId: true, chosenOptionId: true },
  });
  return new Map(rows.map((row) => [row.quizQuestionId, row.chosenOptionId]));
}

export async function saveChoice(
  ctx: DbContext,
  resultId: number,
  quizQuestionId: number,
  optionId: number | null,
) {
  await ctx.quizResultDetail.update({
    where: { resultId_quizQuestionId: { resultId, quizQuestionId } },
    data: { chosenOptionId: optionId },
  });
}

export async function writeQuizGrades(
  ctx: DbContext,
  resultId: number,
  grades: { quizQuestionId: number; isCorrect: boolean; pointEarned: number }[],
  score: number,
  now: Date,
): Promise<void> {
  for (const grade of grades) {
    await ctx.quizResultDetail.update({
      where: { resultId_quizQuestionId: { resultId, quizQuestionId: grade.quizQuestionId } },
      data: { isCorrect: grade.isCorrect, pointEarned: new Prisma.Decimal(grade.pointEarned) },
    });
  }
  await ctx.quizResult.update({
    where: { id: resultId },
    data: { status: "GRADED", score: new Prisma.Decimal(score), submittedAt: now, gradedAt: now },
  });
}

export async function gradeFileResult(
  ctx: DbContext,
  resultId: number,
  score: number,
  comment: string | null,
  now: Date,
): Promise<void> {
  await ctx.quizResult.update({
    where: { id: resultId },
    data: { status: "GRADED", score: new Prisma.Decimal(score), teacherComment: comment, gradedAt: now },
  });
}

export async function setMiddleExamPoint(
  ctx: DbContext,
  classId: number,
  studentId: number,
  point: number | null,
): Promise<void> {
  await ctx.studentCourseDetail.updateMany({
    where: { classId, studentId, status: { in: ["STUDYING", "COMPLETED"] } },
    data: { middleExamPoint: point === null ? null : new Prisma.Decimal(point) },
  });
}

// ---------- US-50: báo sai sót quiz ----------

const feedbackInclude = {
  quiz: { select: { title: true, classId: true, class: { select: { name: true } } } },
  teacher: { select: { user: { select: { name: true } } } },
  admin: { select: { user: { select: { name: true } } } },
} as const satisfies Prisma.QuizFeedbackInclude;

type FeedbackRow = Prisma.QuizFeedbackGetPayload<{ include: typeof feedbackInclude }>;

function toFeedback(row: FeedbackRow): QuizFeedbackRecord {
  return {
    id: row.id,
    quizId: row.quizId,
    quizTitle: row.quiz.title,
    classId: row.quiz.classId,
    className: row.quiz.class.name,
    teacherName: row.teacher.user.name,
    content: row.content,
    status: row.status,
    adminName: row.admin?.user.name ?? null,
    adminNote: row.adminNote,
    createdAt: row.createdAt,
    resolvedAt: row.resolvedAt,
  };
}

export async function createFeedback(
  ctx: DbContext,
  quizId: number,
  teacherId: number,
  content: string,
  now: Date,
) {
  await ctx.quizFeedback.create({ data: { quizId, teacherId, content, createdAt: now } });
}

export async function listFeedbacks(
  where: { quizId?: number; status?: FeedbackStatus | null },
  ctx?: DbContext,
): Promise<QuizFeedbackRecord[]> {
  const rows = await conn(ctx).quizFeedback.findMany({
    where: {
      ...(where.quizId ? { quizId: where.quizId } : {}),
      ...(where.status ? { status: where.status } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: feedbackInclude,
  });
  return rows.map(toFeedback);
}

export async function findFeedback(id: number, ctx?: DbContext): Promise<QuizFeedbackRecord | null> {
  const row = await conn(ctx).quizFeedback.findUnique({ where: { id }, include: feedbackInclude });
  return row ? toFeedback(row) : null;
}

export async function lockFeedback(ctx: DbContext, id: number): Promise<void> {
  await ctx.$queryRaw`SELECT feedback_id FROM quiz_feedback WHERE feedback_id = ${id} FOR UPDATE`;
}

export async function closeFeedback(
  ctx: DbContext,
  id: number,
  status: FeedbackStatus,
  adminId: number,
  adminNote: string,
  now: Date,
): Promise<void> {
  await ctx.quizFeedback.update({ where: { id }, data: { status, adminId, adminNote, resolvedAt: now } });
}

/** US-50: Admin điều chỉnh điểm một bài làm (ghi `adjust_note`), không sửa nội dung quiz. */
export async function adjustResultScore(
  ctx: DbContext,
  resultId: number,
  score: number,
  note: string,
): Promise<void> {
  await ctx.quizResult.update({
    where: { id: resultId },
    data: { score: new Prisma.Decimal(score), adjustNote: note },
  });
}

/** US-49: bài nộp file chờ chấm và quiz nộp file còn hạn của các lớp giảng viên dạy. */
export async function teacherQuizSummary(teacherId: number, now: Date) {
  const [pending, open] = await Promise.all([
    conn().quizResult.count({ where: { status: "SUBMITTED", quiz: { class: { teacherId } } } }),
    conn().quiz.findMany({
      where: { class: { teacherId }, status: "PUBLISHED", dueAt: { gt: now } },
      orderBy: { dueAt: "asc" },
      select: { id: true, classId: true, title: true, dueAt: true, class: { select: { name: true } } },
    }),
  ]);
  return {
    pending,
    open: open.map((row) => ({
      id: row.id,
      classId: row.classId,
      className: row.class.name,
      title: row.title,
      dueAt: row.dueAt,
    })),
  };
}
