// Lớp truy cập dữ liệu của phân hệ học tập: `student_courses_detail` (tiến độ), `lesson_progress`, nội dung lớp.
import { Prisma } from "@/generated/prisma/client";
import { conn, type DbContext } from "@/server/data/client";
import type { ClassAccess, MyCourse } from "@/server/learning/dto";

const ACTIVE = ["STUDYING", "COMPLETED"] as const;

/** BR-10: học viên đã cọc hoặc trả đủ (dòng `STUDYING` / `COMPLETED`) ở lớp chưa huỷ thì được vào lớp. */
export async function findClassAccess(
  studentId: number,
  classId: number,
  ctx?: DbContext,
): Promise<ClassAccess | null> {
  const row = await conn(ctx).studentCourseDetail.findFirst({
    where: { studentId, classId, status: { in: [...ACTIVE] }, class: { status: { not: "CANCELLED" } } },
    select: { id: true, classId: true, class: { select: { courseId: true } } },
  });
  return row ? { detailId: row.id, classId: row.classId, courseId: row.class.courseId } : null;
}

/** Học viên có quyền vào một lớp nào đó của môn chứa bài học này không (tải file bài học, FR-2.4). */
export async function studentCanAccessLesson(studentId: number, lessonId: number): Promise<boolean> {
  const count = await conn().studentCourseDetail.count({
    where: {
      studentId,
      status: { in: [...ACTIVE] },
      class: {
        status: { not: "CANCELLED" },
        course: { sections: { some: { lessons: { some: { id: lessonId } } } } },
      },
    },
  });
  return count > 0;
}

export async function listMyCourses(studentId: number): Promise<MyCourse[]> {
  const rows = await conn().studentCourseDetail.findMany({
    where: { studentId, status: { not: "CANCELLED" } },
    orderBy: [{ class: { startDate: "desc" } }, { id: "desc" }],
    select: {
      id: true,
      status: true,
      courseProcess: true,
      middleExamPoint: true,
      lastExamPoint: true,
      enrollmentId: true,
      class: {
        select: {
          id: true,
          name: true,
          status: true,
          startDate: true,
          endDate: true,
          teacher: { select: { user: { select: { name: true } } } },
          course: { select: { id: true, name: true } },
        },
      },
    },
  });
  return rows.map((row) => ({
    detailId: row.id,
    status: row.status,
    courseProcess: row.courseProcess.toNumber(),
    middleExamPoint: row.middleExamPoint?.toNumber() ?? null,
    lastExamPoint: row.lastExamPoint?.toNumber() ?? null,
    enrollmentId: row.enrollmentId,
    klass: {
      id: row.class.id,
      name: row.class.name,
      status: row.class.status,
      startDate: row.class.startDate,
      endDate: row.class.endDate,
      teacherName: row.class.teacher.user.name,
      course: row.class.course,
    },
  }));
}

/** Thông tin lớp, chương, bài học (không có nội dung bài) để dựng mục lục. */
export async function findClassOutline(classId: number) {
  const row = await conn().class.findUnique({
    where: { id: classId },
    select: {
      id: true,
      name: true,
      status: true,
      teacher: { select: { user: { select: { name: true } } } },
      course: {
        select: {
          id: true,
          name: true,
          sections: {
            orderBy: { orderNo: "asc" },
            select: {
              id: true,
              name: true,
              orderNo: true,
              description: true,
              lessons: { orderBy: { orderNo: "asc" }, select: { id: true, title: true, orderNo: true } },
            },
          },
        },
      },
    },
  });
  if (!row) return null;
  const { teacher, ...rest } = row;
  return { ...rest, teacherName: teacher.user.name };
}

export async function findLessonOfCourse(lessonId: number, courseId: number) {
  return conn().lesson.findFirst({
    where: { id: lessonId, section: { courseId } },
    select: {
      id: true,
      title: true,
      description: true,
      videoUrl: true,
      content: true,
      attachmentUrl: true,
      orderNo: true,
      section: { select: { id: true, name: true, orderNo: true } },
    },
  });
}

export async function findCompletedLessonIds(detailId: number): Promise<Set<number>> {
  const rows = await conn().lessonProgress.findMany({ where: { detailId }, select: { lessonId: true } });
  return new Set(rows.map((row) => row.lessonId));
}

export async function findCourseProcess(detailId: number): Promise<number> {
  const row = await conn().studentCourseDetail.findUnique({
    where: { id: detailId },
    select: { courseProcess: true },
  });
  return row?.courseProcess.toNumber() ?? 0;
}

/** Ghi "đã hoàn thành" một bài; đã có thì bỏ qua. */
export async function markLessonCompleted(
  ctx: DbContext,
  detailId: number,
  lessonId: number,
  at: Date,
): Promise<void> {
  await ctx.lessonProgress.createMany({
    data: [{ detailId, lessonId, completedAt: at }],
    skipDuplicates: true,
  });
}

/**
 * C2: tính lại tiến độ của mọi học viên đang học / đã học các lớp của môn, sau khi Admin thêm hoặc xoá bài học.
 * Gọi trong cùng transaction với thao tác thêm / xoá bài.
 */
export async function recomputeCourseProgressForCourse(ctx: DbContext, courseId: number): Promise<number> {
  const details = await ctx.studentCourseDetail.findMany({
    where: { status: { in: [...ACTIVE] }, class: { courseId } },
    select: { id: true },
  });
  for (const detail of details) await recomputeCourseProcess(ctx, detail.id, courseId);
  return details.length;
}

/** US-24: `course_process` = số bài đã hoàn thành / tổng số bài của môn (%), làm tròn 2 chữ số. */
export async function recomputeCourseProcess(
  ctx: DbContext,
  detailId: number,
  courseId: number,
): Promise<number> {
  const total = await ctx.lesson.count({ where: { section: { courseId } } });
  const done = await ctx.lessonProgress.count({ where: { detailId, lesson: { section: { courseId } } } });
  const percent = total === 0 ? 0 : Math.round((done / total) * 10000) / 100;
  await ctx.studentCourseDetail.update({
    where: { id: detailId },
    data: { courseProcess: new Prisma.Decimal(Math.min(100, percent)) },
  });
  return percent;
}
