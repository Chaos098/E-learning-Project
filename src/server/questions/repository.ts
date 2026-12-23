// Lớp truy cập dữ liệu của ngân hàng câu hỏi: bảng `questions`, `question_option`.
import type { Prisma } from "@/generated/prisma/client";
import { conn, type DbContext } from "@/server/data/client";
import type { QuestionFields, QuestionRecord, TeacherCourse } from "@/server/questions/dto";
import type { QuestionStatus, QuestionType } from "@/server/shared/enums";

const include = {
  teacher: { select: { user: { select: { name: true, email: true } } } },
  options: {
    orderBy: { orderNo: "asc" },
    select: { id: true, content: true, isCorrect: true, orderNo: true },
  },
  _count: { select: { answerDetails: true, examQuestions: true } },
} as const satisfies Prisma.QuestionInclude;

type Row = Prisma.QuestionGetPayload<{ include: typeof include }>;

function toRecord(row: Row): QuestionRecord {
  return {
    id: row.id,
    courseId: row.courseId,
    teacherId: row.teacherId,
    teacherName: row.teacher.user.name,
    teacherEmail: row.teacher.user.email,
    type: row.type,
    description: row.description,
    status: row.status,
    dateCreated: row.dateCreated,
    options: row.options,
    usedInAnswers: row._count.answerDetails,
    usedInExams: row._count.examQuestions,
  };
}

/** BR-20: giảng viên dạy môn khi có ít nhất một lớp chưa huỷ của môn được phân cho mình. */
export async function teacherTeachesCourse(
  teacherId: number,
  courseId: number,
  ctx?: DbContext,
): Promise<boolean> {
  return (await conn(ctx).class.count({ where: { teacherId, courseId, status: { not: "CANCELLED" } } })) > 0;
}

export async function listTeacherCourses(teacherId: number): Promise<TeacherCourse[]> {
  const courses = await conn().course.findMany({
    where: { classes: { some: { teacherId, status: { not: "CANCELLED" } } } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  const counts = await conn().question.groupBy({
    by: ["courseId", "type", "status"],
    where: { courseId: { in: courses.map((course) => course.id) } },
    _count: { _all: true },
  });
  return courses.map((course) => {
    const of = (type: QuestionType | null, status: QuestionStatus) =>
      counts
        .filter(
          (row) =>
            row.courseId === course.id && row.status === status && (type === null || row.type === type),
        )
        .reduce((sum, row) => sum + row._count._all, 0);
    return {
      ...course,
      activeSingle: of("SINGLE", "ACTIVE"),
      activeEssay: of("ESSAY", "ACTIVE"),
      hidden: of(null, "HIDDEN"),
    };
  });
}

export async function findCourseName(courseId: number): Promise<string | null> {
  const row = await conn().course.findUnique({ where: { id: courseId }, select: { name: true } });
  return row?.name ?? null;
}

export async function listQuestions(courseId: number): Promise<QuestionRecord[]> {
  const rows = await conn().question.findMany({
    where: { courseId },
    orderBy: [{ status: "asc" }, { id: "desc" }],
    include,
  });
  return rows.map(toRecord);
}

/** Mọi câu hỏi (hoặc của một môn) kèm tên môn, để xuất Excel (US-62). */
export async function listQuestionsForExport(
  courseId?: number,
): Promise<(QuestionRecord & { courseName: string })[]> {
  const rows = await conn().question.findMany({
    where: courseId ? { courseId } : {},
    orderBy: [{ courseId: "asc" }, { id: "asc" }],
    include: { ...include, course: { select: { name: true } } },
  });
  return rows.map((row) => ({ ...toRecord(row), courseName: row.course.name }));
}

export async function findQuestion(id: number, ctx?: DbContext): Promise<QuestionRecord | null> {
  const row = await conn(ctx).question.findUnique({ where: { id }, include });
  return row ? toRecord(row) : null;
}

function optionRows(options: QuestionFields["options"]) {
  return options.map((option, index) => ({
    content: option.content,
    isCorrect: option.isCorrect,
    orderNo: index + 1,
  }));
}

export async function createQuestion(
  ctx: DbContext,
  teacherId: number,
  fields: QuestionFields,
): Promise<number> {
  const row = await ctx.question.create({
    data: {
      courseId: fields.courseId,
      teacherId,
      type: fields.type,
      description: fields.description,
      dateCreated: new Date(),
      options: { create: optionRows(fields.options) },
    },
    select: { id: true },
  });
  return row.id;
}

/** Sửa nội dung và thay toàn bộ phương án (chỉ khi câu chưa nằm trong bài làm nào, BR-23). */
export async function replaceQuestion(ctx: DbContext, id: number, fields: QuestionFields): Promise<void> {
  await ctx.questionOption.deleteMany({ where: { questionId: id } });
  await ctx.question.update({
    where: { id },
    data: {
      type: fields.type,
      description: fields.description,
      options: { create: optionRows(fields.options) },
    },
  });
}

export async function setQuestionStatus(ctx: DbContext, id: number, status: QuestionStatus): Promise<void> {
  await ctx.question.update({ where: { id }, data: { status } });
}

/** Câu `ACTIVE` của môn theo loại — nguồn để random đề (US-31). */
export async function listActiveQuestionIds(
  courseId: number,
  type: QuestionType,
  ctx?: DbContext,
): Promise<number[]> {
  const rows = await conn(ctx).question.findMany({
    where: { courseId, type, status: "ACTIVE" },
    select: { id: true },
    orderBy: { id: "asc" },
  });
  return rows.map((row) => row.id);
}
