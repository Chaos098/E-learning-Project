// Lớp truy cập dữ liệu của phân hệ môn học: bảng `course`, `section`, `lesson`.
import type { Prisma } from "@/generated/prisma/client";
import type {
  AdminCourseDetail,
  AdminLessonDetail,
  AdminCourseListItem,
  CatalogCourse,
  Course,
  CourseFields,
  CourseListFilter,
  Direction,
  Lesson,
  LessonFields,
  PublicClass,
  PublicCourseDetail,
  Section,
  SectionFields,
} from "@/server/courses/dto";
import { conn, type DbContext } from "@/server/data/client";
import type { CourseStatus } from "@/server/shared/enums";
import type { PageRequest } from "@/server/shared/paging";

// ---------- Môn học ----------

/** Môn ở danh mục kèm học phí của các lớp đang nhận đăng ký; lớp nghiệp vụ tính giá khuyến mãi. */
export type CatalogCourseRow = Pick<CatalogCourse, "id" | "name" | "description" | "sectionCount"> & {
  openClassFees: number[];
};

function nameFilter(q: string | undefined): Prisma.CourseWhereInput {
  const term = q?.trim();
  return term ? { name: { contains: term, mode: "insensitive" } } : {};
}

export async function listPublishedCourses(
  q: string | undefined,
  paging: PageRequest,
): Promise<{ total: number; items: CatalogCourseRow[] }> {
  const where: Prisma.CourseWhereInput = { status: "PUBLISHED", ...nameFilter(q) };
  const [total, rows] = await Promise.all([
    conn().course.count({ where }),
    conn().course.findMany({
      where,
      orderBy: [{ dateCreated: "desc" }, { id: "desc" }],
      skip: paging.skip,
      take: paging.take,
      select: {
        id: true,
        name: true,
        description: true,
        classes: { where: { status: "UPCOMING" }, select: { tuitionFee: true } },
        _count: { select: { sections: true } },
      },
    }),
  ]);
  return {
    total,
    items: rows.map(({ _count, classes, ...course }) => ({
      ...course,
      openClassFees: classes.map((item) => item.tuitionFee),
      sectionCount: _count.sections,
    })),
  };
}

/** Môn `PUBLISHED` kèm tên chương, tên bài và các lớp `UPCOMING`. Không đọc nội dung bài học. */
export async function findPublishedCourseOutline(courseId: number): Promise<
  | (Omit<PublicCourseDetail, "classes" | "promotion"> & {
      classes: Omit<PublicClass, "seatsLeft" | "salePrice" | "percent">[];
    })
  | null
> {
  const course = await conn().course.findFirst({
    where: { id: courseId, status: "PUBLISHED" },
    select: {
      id: true,
      name: true,
      description: true,
      sections: {
        orderBy: { orderNo: "asc" },
        select: {
          id: true,
          name: true,
          orderNo: true,
          lessons: { orderBy: { orderNo: "asc" }, select: { id: true, title: true, orderNo: true } },
        },
      },
      classes: {
        where: { status: "UPCOMING" },
        orderBy: [{ startDate: "asc" }, { id: "asc" }],
        select: {
          id: true,
          name: true,
          tuitionFee: true,
          depositAmount: true,
          startDate: true,
          endDate: true,
          maxStudents: true,
          teacher: { select: { user: { select: { name: true } } } },
        },
      },
    },
  });
  if (!course) return null;
  return {
    ...course,
    classes: course.classes.map(({ teacher, ...item }) => ({ ...item, teacherName: teacher.user.name })),
  };
}

export async function listCoursesForAdmin(
  filter: CourseListFilter,
  paging: PageRequest,
): Promise<{ total: number; items: AdminCourseListItem[] }> {
  const where: Prisma.CourseWhereInput = {
    ...(filter.status ? { status: filter.status } : {}),
    ...nameFilter(filter.q),
  };
  const [total, rows] = await Promise.all([
    conn().course.count({ where }),
    conn().course.findMany({
      where,
      orderBy: [{ dateCreated: "desc" }, { id: "desc" }],
      skip: paging.skip,
      take: paging.take,
      select: {
        id: true,
        name: true,
        status: true,
        dateCreated: true,
        dateEnd: true,
        _count: { select: { sections: true, classes: true } },
      },
    }),
  ]);
  return {
    total,
    items: rows.map(({ _count, ...course }) => ({
      ...course,
      sectionCount: _count.sections,
      classCount: _count.classes,
    })),
  };
}

export async function findCourseForAdmin(courseId: number): Promise<AdminCourseDetail | null> {
  const course = await conn().course.findUnique({
    where: { id: courseId },
    include: {
      admin: { select: { user: { select: { name: true } } } },
      sections: { orderBy: { orderNo: "asc" }, include: { lessons: { orderBy: { orderNo: "asc" } } } },
      _count: { select: { classes: true } },
    },
  });
  if (!course) return null;
  // Ghi rõ từng trường: cột mới thêm vào bảng không tự lộ ra ngoài lớp dữ liệu (TD-13).
  return {
    id: course.id,
    adminId: course.adminId,
    name: course.name,
    description: course.description,
    status: course.status,
    dateCreated: course.dateCreated,
    dateEnd: course.dateEnd,
    adminName: course.admin.user.name,
    classCount: course._count.classes,
    sections: course.sections.map((section) => ({
      id: section.id,
      courseId: section.courseId,
      name: section.name,
      description: section.description,
      orderNo: section.orderNo,
      lessons: section.lessons.map((lesson) => ({
        id: lesson.id,
        sectionId: lesson.sectionId,
        title: lesson.title,
        description: lesson.description,
        videoUrl: lesson.videoUrl,
        content: lesson.content,
        attachmentUrl: lesson.attachmentUrl,
        orderNo: lesson.orderNo,
      })),
    })),
  };
}

export async function findCourse(courseId: number, ctx?: DbContext): Promise<Course | null> {
  return conn(ctx).course.findUnique({ where: { id: courseId } });
}

/** Môn học Admin chọn được khi mở lớp: chưa `ARCHIVED` (BR-34). */
export async function listCoursesOpenForClasses(): Promise<
  { id: number; name: string; status: CourseStatus; dateEnd: Date | null }[]
> {
  return conn().course.findMany({
    where: { status: { not: "ARCHIVED" } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, status: true, dateEnd: true },
  });
}

export async function countCoursesByStatus(): Promise<Record<CourseStatus, number>> {
  const rows = await conn().course.groupBy({ by: ["status"], _count: { _all: true } });
  const result: Record<CourseStatus, number> = { DRAFT: 0, PUBLISHED: 0, ARCHIVED: 0 };
  for (const row of rows) result[row.status] = row._count._all;
  return result;
}

export async function createCourse(adminId: number, fields: CourseFields, ctx?: DbContext): Promise<Course> {
  return conn(ctx).course.create({ data: { adminId, ...fields } });
}

export async function updateCourse(courseId: number, fields: CourseFields, ctx?: DbContext): Promise<Course> {
  return conn(ctx).course.update({ where: { id: courseId }, data: fields });
}

// ---------- Chương ----------

export async function findSection(sectionId: number, ctx?: DbContext): Promise<Section | null> {
  return conn(ctx).section.findUnique({ where: { id: sectionId } });
}

/** Chương theo tên trong môn, không phân biệt hoa / thường (nạp Excel, US-63). */
export async function findSectionByName(
  courseId: number,
  name: string,
  ctx?: DbContext,
): Promise<Section | null> {
  return conn(ctx).section.findFirst({
    where: { courseId, name: { equals: name, mode: "insensitive" } },
    orderBy: { orderNo: "asc" },
  });
}

export async function countLessonsInSection(sectionId: number, ctx?: DbContext): Promise<number> {
  return conn(ctx).lesson.count({ where: { sectionId } });
}

/** Số quiz của chương trong các lớp (Sprint 5): chương đã có quiz thì không xoá được. */
export async function countQuizzesInSection(sectionId: number, ctx?: DbContext): Promise<number> {
  return conn(ctx).quiz.count({ where: { sectionId } });
}

/** Thêm chương vào cuối môn học (số thứ tự = lớn nhất + 1). Gọi trong transaction. */
export async function appendSection(
  ctx: DbContext,
  courseId: number,
  fields: SectionFields,
): Promise<Section> {
  const last = await ctx.section.aggregate({ where: { courseId }, _max: { orderNo: true } });
  return ctx.section.create({ data: { courseId, ...fields, orderNo: (last._max.orderNo ?? 0) + 1 } });
}

export async function updateSection(
  sectionId: number,
  fields: SectionFields,
  ctx?: DbContext,
): Promise<Section> {
  return conn(ctx).section.update({ where: { id: sectionId }, data: fields });
}

export async function deleteSection(ctx: DbContext, sectionId: number): Promise<void> {
  await ctx.section.delete({ where: { id: sectionId } });
}

/** Đánh số lại các chương của môn thành 1, 2, 3… theo thứ tự hiện tại. */
export async function renumberSections(ctx: DbContext, courseId: number): Promise<void> {
  const rest = await ctx.section.findMany({
    where: { courseId },
    orderBy: { orderNo: "asc" },
    select: { id: true },
  });
  for (const [index, item] of rest.entries()) {
    await ctx.section.update({ where: { id: item.id }, data: { orderNo: index + 1 } });
  }
}

/** Chương liền trước (`up`) hoặc liền sau (`down`) trong cùng môn. */
export async function findNeighborSection(
  ctx: DbContext,
  section: Section,
  direction: Direction,
): Promise<Section | null> {
  return ctx.section.findFirst({
    where: {
      courseId: section.courseId,
      orderNo: direction === "up" ? { lt: section.orderNo } : { gt: section.orderNo },
    },
    orderBy: { orderNo: direction === "up" ? "desc" : "asc" },
  });
}

export async function setSectionOrder(ctx: DbContext, sectionId: number, orderNo: number): Promise<void> {
  await ctx.section.update({ where: { id: sectionId }, data: { orderNo } });
}

// ---------- Bài học ----------

export async function findLesson(lessonId: number, ctx?: DbContext): Promise<Lesson | null> {
  return conn(ctx).lesson.findUnique({ where: { id: lessonId } });
}

export async function findLessonForAdmin(lessonId: number): Promise<AdminLessonDetail | null> {
  return conn().lesson.findUnique({
    where: { id: lessonId },
    include: {
      section: {
        select: { id: true, name: true, orderNo: true, course: { select: { id: true, name: true } } },
      },
    },
  });
}

export async function appendLesson(
  ctx: DbContext,
  sectionId: number,
  fields: LessonFields & { attachmentUrl: string | null },
): Promise<Lesson> {
  const last = await ctx.lesson.aggregate({ where: { sectionId }, _max: { orderNo: true } });
  return ctx.lesson.create({ data: { sectionId, ...fields, orderNo: (last._max.orderNo ?? 0) + 1 } });
}

export async function updateLesson(
  lessonId: number,
  fields: LessonFields & { attachmentUrl: string | null },
  ctx?: DbContext,
): Promise<Lesson> {
  return conn(ctx).lesson.update({ where: { id: lessonId }, data: fields });
}

/** Số lượt học viên đã hoàn thành bài học này (B1, BR-36: đã có người học thì không xoá). */
export async function countLessonProgress(ctx: DbContext, lessonId: number): Promise<number> {
  return ctx.lessonProgress.count({ where: { lessonId } });
}

export async function deleteLesson(ctx: DbContext, lessonId: number): Promise<void> {
  await ctx.lesson.delete({ where: { id: lessonId } });
}

export async function renumberLessons(ctx: DbContext, sectionId: number): Promise<void> {
  const rest = await ctx.lesson.findMany({
    where: { sectionId },
    orderBy: { orderNo: "asc" },
    select: { id: true },
  });
  for (const [index, item] of rest.entries()) {
    await ctx.lesson.update({ where: { id: item.id }, data: { orderNo: index + 1 } });
  }
}

export async function findNeighborLesson(
  ctx: DbContext,
  lesson: Lesson,
  direction: Direction,
): Promise<Lesson | null> {
  return ctx.lesson.findFirst({
    where: {
      sectionId: lesson.sectionId,
      orderNo: direction === "up" ? { lt: lesson.orderNo } : { gt: lesson.orderNo },
    },
    orderBy: { orderNo: direction === "up" ? "desc" : "asc" },
  });
}

export async function setLessonOrder(ctx: DbContext, lessonId: number, orderNo: number): Promise<void> {
  await ctx.lesson.update({ where: { id: lessonId }, data: { orderNo } });
}

/** Giảng viên có dạy lớp nào của môn chứa bài học này không (FR-2.4). */
export async function teacherTeachesLesson(teacherId: number, lessonId: number): Promise<boolean> {
  const count = await conn().class.count({
    where: { teacherId, course: { sections: { some: { lessons: { some: { id: lessonId } } } } } },
  });
  return count > 0;
}
