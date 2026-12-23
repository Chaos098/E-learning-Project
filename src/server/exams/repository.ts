// Lớp truy cập dữ liệu của thi cuối kỳ: bảng `exam`, `exam_question`, `answer`, `answer_detail`,
// cột `last_exam_point` của `student_courses_detail`.
import { Prisma } from "@/generated/prisma/client";
import { conn, type DbContext } from "@/server/data/client";
import type { ExamRecord, ExamScheduleFields } from "@/server/exams/dto";
import type { AttemptStatus, QuestionType } from "@/server/shared/enums";

const examInclude = {
  class: {
    select: {
      id: true,
      name: true,
      status: true,
      courseId: true,
      teacherId: true,
      startDate: true,
      endDate: true,
      course: { select: { name: true } },
    },
  },
} as const satisfies Prisma.ExamInclude;

type ExamRow = Prisma.ExamGetPayload<{ include: typeof examInclude }>;

function toExam(row: ExamRow): ExamRecord {
  return {
    id: row.id,
    classId: row.classId,
    status: row.status,
    name: row.name,
    description: row.description,
    questionCount: row.questionCount,
    durationMinutes: row.durationMinutes,
    openAt: row.openAt,
    closeAt: row.closeAt,
    maxAttempts: row.maxAttempts,
    answersPublishedAt: row.answersPublishedAt,
    klass: {
      id: row.class.id,
      name: row.class.name,
      status: row.class.status,
      courseId: row.class.courseId,
      courseName: row.class.course.name,
      teacherId: row.class.teacherId,
      startDate: row.class.startDate,
      endDate: row.class.endDate,
    },
  };
}

export async function findExamOfClass(classId: number, ctx?: DbContext): Promise<ExamRecord | null> {
  const row = await conn(ctx).exam.findUnique({ where: { classId }, include: examInclude });
  return row ? toExam(row) : null;
}

export async function findExam(examId: number, ctx?: DbContext): Promise<ExamRecord | null> {
  const row = await conn(ctx).exam.findUnique({ where: { id: examId }, include: examInclude });
  return row ? toExam(row) : null;
}

/** Khoá dòng đề thi tới hết transaction: lên lịch, bắt đầu làm bài và công bố không chạy chồng. */
export async function lockExam(ctx: DbContext, examId: number): Promise<void> {
  await ctx.$queryRaw`SELECT exam_id FROM exam WHERE exam_id = ${examId} FOR UPDATE`;
}

export async function countExamQuestionsByType(examId: number, ctx?: DbContext) {
  const rows = await conn(ctx).examQuestion.findMany({
    where: { examId },
    select: { question: { select: { type: true } } },
  });
  return {
    single: rows.filter((row) => row.question.type === "SINGLE").length,
    essay: rows.filter((row) => row.question.type === "ESSAY").length,
  };
}

export async function countAnswers(examId: number, ctx?: DbContext): Promise<number> {
  return conn(ctx).answer.count({ where: { examId } });
}

/** US-30, US-31: ghi lịch thi và thay toàn bộ câu của đề. */
export async function scheduleExam(
  ctx: DbContext,
  examId: number,
  adminId: number,
  fields: ExamScheduleFields,
  questionIds: number[],
): Promise<void> {
  await ctx.examQuestion.deleteMany({ where: { examId } });
  await ctx.exam.update({
    where: { id: examId },
    data: { ...fields, adminId, questionCount: questionIds.length, status: "SCHEDULED" },
  });
  await ctx.examQuestion.createMany({
    data: questionIds.map((questionId, index) => ({ examId, questionId, orderNo: index + 1 })),
  });
}

/** BR-10: học viên ở lớp (đã cọc / trả đủ) và trạng thái đơn chứa lớp — chỉ đơn `PAID` mới được thi. */
export async function findStudentSeat(studentId: number, classId: number, ctx?: DbContext) {
  const row = await conn(ctx).studentCourseDetail.findFirst({
    where: {
      studentId,
      classId,
      status: { in: ["STUDYING", "COMPLETED"] },
      class: { status: { not: "CANCELLED" } },
    },
    select: { id: true, lastExamPoint: true, enrollment: { select: { status: true } } },
  });
  return row
    ? {
        detailId: row.id,
        paid: row.enrollment.status === "PAID",
        lastExamPoint: row.lastExamPoint === null ? null : Number(row.lastExamPoint),
      }
    : null;
}

export type AttemptRow = {
  id: number;
  examId: number;
  studentId: number;
  attemptNo: number;
  status: AttemptStatus;
  score: number | null;
  startedAt: Date;
  submittedAt: Date | null;
};

const attemptSelect = {
  id: true,
  examId: true,
  studentId: true,
  attemptNo: true,
  status: true,
  score: true,
  startedAt: true,
  submittedAt: true,
} as const satisfies Prisma.AnswerSelect;

function toAttempt(row: Prisma.AnswerGetPayload<{ select: typeof attemptSelect }>): AttemptRow {
  return { ...row, score: row.score === null ? null : Number(row.score) };
}

export async function listStudentAttempts(
  examId: number,
  studentId: number,
  ctx?: DbContext,
): Promise<AttemptRow[]> {
  const rows = await conn(ctx).answer.findMany({
    where: { examId, studentId },
    orderBy: { attemptNo: "asc" },
    select: attemptSelect,
  });
  return rows.map(toAttempt);
}

export async function listInProgressAttempts(examId: number, ctx?: DbContext): Promise<AttemptRow[]> {
  const rows = await conn(ctx).answer.findMany({
    where: { examId, status: "IN_PROGRESS" },
    select: attemptSelect,
  });
  return rows.map(toAttempt);
}

/** US-34: tạo bài làm và một dòng trả lời (trống) cho mỗi câu của đề. */
export async function createAttempt(
  ctx: DbContext,
  examId: number,
  studentId: number,
  attemptNo: number,
  now: Date,
): Promise<number> {
  const questions = await ctx.examQuestion.findMany({ where: { examId }, select: { questionId: true } });
  const row = await ctx.answer.create({
    data: {
      examId,
      studentId,
      attemptNo,
      startedAt: now,
      details: { create: questions.map((question) => ({ questionId: question.questionId })) },
    },
    select: { id: true },
  });
  return row.id;
}

/** Khoá dòng bài làm: lưu câu trả lời, nộp bài, tự nộp và chấm không chạy chồng. */
export async function lockAttempt(ctx: DbContext, answerId: number): Promise<void> {
  await ctx.$queryRaw`SELECT answer_id FROM answer WHERE answer_id = ${answerId} FOR UPDATE`;
}

/** Bài làm đầy đủ: đề, từng câu (kèm đáp án đúng — lớp nghiệp vụ tự ẩn khi trả cho học viên, BR-24). */
export async function findAttemptFull(answerId: number, ctx?: DbContext) {
  const row = await conn(ctx).answer.findUnique({
    where: { id: answerId },
    select: {
      ...attemptSelect,
      gradedAt: true,
      student: { select: { user: { select: { name: true, email: true } } } },
      exam: { include: { ...examInclude, questions: { select: { questionId: true, orderNo: true } } } },
      details: {
        select: {
          questionId: true,
          chosenOptionId: true,
          answerText: true,
          isCorrect: true,
          pointEarned: true,
          teacherComment: true,
          question: {
            select: {
              type: true,
              description: true,
              options: { orderBy: { orderNo: "asc" }, select: { id: true, content: true, isCorrect: true } },
            },
          },
        },
      },
    },
  });
  if (!row) return null;
  const order = new Map(row.exam.questions.map((question) => [question.questionId, question.orderNo]));
  return {
    attempt: toAttempt(row),
    gradedAt: row.gradedAt,
    studentName: row.student.user.name,
    exam: toExam(row.exam),
    details: row.details
      .map((detail) => ({
        questionId: detail.questionId,
        orderNo: order.get(detail.questionId) ?? 0,
        type: detail.question.type as QuestionType,
        description: detail.question.description,
        options: detail.question.options,
        chosenOptionId: detail.chosenOptionId,
        answerText: detail.answerText,
        isCorrect: detail.isCorrect,
        pointEarned: detail.pointEarned === null ? null : Number(detail.pointEarned),
        teacherComment: detail.teacherComment,
      }))
      .sort((a, b) => a.orderNo - b.orderNo),
  };
}

export type AttemptFull = NonNullable<Awaited<ReturnType<typeof findAttemptFull>>>;

export async function saveAnswerDetail(
  ctx: DbContext,
  answerId: number,
  questionId: number,
  value: { chosenOptionId: number | null; answerText: string | null },
): Promise<void> {
  await ctx.answerDetail.update({
    where: { answerId_questionId: { answerId, questionId } },
    data: value,
  });
}

export type DetailGrade = {
  questionId: number;
  isCorrect: boolean | null;
  pointEarned: number | null;
  teacherComment?: string | null;
};

/** Ghi điểm từng câu và trạng thái bài (tự chấm khi nộp, hoặc giảng viên chấm tự luận). */
export async function writeGrades(
  ctx: DbContext,
  answerId: number,
  grades: DetailGrade[],
  attempt: {
    status: AttemptStatus;
    score: number | null;
    submittedAt?: Date;
    gradedAt?: Date | null;
    gradedBy?: number | null;
  },
): Promise<void> {
  for (const grade of grades) {
    await ctx.answerDetail.update({
      where: { answerId_questionId: { answerId, questionId: grade.questionId } },
      data: {
        isCorrect: grade.isCorrect,
        pointEarned: grade.pointEarned === null ? null : new Prisma.Decimal(grade.pointEarned),
        ...(grade.teacherComment !== undefined ? { teacherComment: grade.teacherComment } : {}),
      },
    });
  }
  await ctx.answer.update({
    where: { id: answerId },
    data: {
      status: attempt.status,
      score: attempt.score === null ? null : new Prisma.Decimal(attempt.score),
      ...(attempt.submittedAt ? { submittedAt: attempt.submittedAt } : {}),
      ...(attempt.gradedAt !== undefined ? { gradedAt: attempt.gradedAt } : {}),
      ...(attempt.gradedBy !== undefined ? { gradedBy: attempt.gradedBy } : {}),
    },
  });
}

export async function listExamAnswers(examId: number, ctx?: DbContext) {
  const rows = await conn(ctx).answer.findMany({
    where: { examId },
    orderBy: [{ student: { user: { name: "asc" } } }, { attemptNo: "asc" }],
    select: {
      ...attemptSelect,
      student: { select: { user: { select: { name: true, email: true } } } },
    },
  });
  return rows.map((row) => ({
    ...toAttempt(row),
    studentName: row.student.user.name,
    studentEmail: row.student.user.email,
  }));
}

/** US-37, US-38: công bố đáp án và điểm, đóng đề. */
export async function publishExam(ctx: DbContext, examId: number, now: Date): Promise<void> {
  await ctx.exam.update({ where: { id: examId }, data: { answersPublishedAt: now, status: "CLOSED" } });
}

export async function setLastExamPoint(ctx: DbContext, classId: number, studentId: number, point: number) {
  await ctx.studentCourseDetail.updateMany({
    where: { classId, studentId, status: { in: ["STUDYING", "COMPLETED"] } },
    data: { lastExamPoint: new Prisma.Decimal(point) },
  });
}

/** US-32: câu hỏi của đề kèm phương án và đáp án đúng (chỉ Admin, giảng viên đứng lớp). */
export async function listExamQuestions(examId: number) {
  const rows = await conn().examQuestion.findMany({
    where: { examId },
    orderBy: { orderNo: "asc" },
    select: {
      orderNo: true,
      question: {
        select: {
          id: true,
          type: true,
          description: true,
          options: { orderBy: { orderNo: "asc" }, select: { id: true, content: true, isCorrect: true } },
        },
      },
    },
  });
  return rows.map((row) => ({ orderNo: row.orderNo, ...row.question }));
}

/** US-49: bài thi chờ giảng viên chấm và đề sắp mở của các lớp giảng viên dạy. */
export async function teacherExamSummary(teacherId: number, now: Date) {
  const [pending, upcoming] = await Promise.all([
    conn().answer.count({ where: { status: "SUBMITTED", exam: { class: { teacherId } } } }),
    conn().exam.findMany({
      where: { class: { teacherId }, status: "SCHEDULED", closeAt: { gt: now } },
      orderBy: { openAt: "asc" },
      select: { classId: true, name: true, openAt: true, closeAt: true, class: { select: { name: true } } },
    }),
  ]);
  return {
    pending,
    upcoming: upcoming.map((row) => ({
      classId: row.classId,
      className: row.class.name,
      name: row.name,
      openAt: row.openAt,
      closeAt: row.closeAt,
    })),
  };
}
