// Lớp truy cập dữ liệu của phân hệ lớp học: bảng `classes`, `exam` (thông tin cơ bản), `teacher`.
import type { Prisma } from "@/generated/prisma/client";
import type {
  AdminClassDetail,
  ClassFields,
  ClassListFilter,
  ClassListItem,
  ClassRecord,
  GradebookRow,
  TeacherClassDetail,
  TeacherOption,
} from "@/server/classes/dto";
import { conn, type DbContext } from "@/server/data/client";
import type { ClassStatus, ExamStatus, UserStatus } from "@/server/shared/enums";
import type { PageRequest } from "@/server/shared/paging";

const listSelect = {
  id: true,
  name: true,
  status: true,
  tuitionFee: true,
  depositAmount: true,
  minStudents: true,
  maxStudents: true,
  startDate: true,
  endDate: true,
  course: { select: { id: true, name: true } },
  teacher: { select: { userId: true, user: { select: { name: true, email: true } } } },
} as const satisfies Prisma.ClassSelect;

/** Các cột của bảng `classes` trong `ClassRecord`. */
const recordSelect = {
  id: true,
  courseId: true,
  teacherId: true,
  adminId: true,
  name: true,
  status: true,
  tuitionFee: true,
  depositAmount: true,
  minStudents: true,
  maxStudents: true,
  startDate: true,
  endDate: true,
  dateCreated: true,
} as const satisfies Prisma.ClassSelect;

type ListRow = Prisma.ClassGetPayload<{ select: typeof listSelect }>;

function toListItem({ teacher, ...row }: ListRow): Omit<ClassListItem, "studentCount"> {
  return {
    ...row,
    teacherId: teacher.userId,
    teacherName: teacher.user.name,
    teacherEmail: teacher.user.email,
  };
}

/** Số học viên còn hiệu lực (đã cọc hoặc trả đủ) của từng lớp, dùng cho sĩ số và số chỗ còn lại (BR-08, TD-09). */
export async function countActiveStudents(classIds: number[], ctx?: DbContext): Promise<Map<number, number>> {
  const result = new Map(classIds.map((id) => [id, 0]));
  if (classIds.length === 0) return result;
  const rows = await conn(ctx).studentCourseDetail.groupBy({
    by: ["classId"],
    where: { classId: { in: classIds }, status: { in: ["STUDYING", "COMPLETED"] } },
    _count: { _all: true },
  });
  for (const row of rows) result.set(row.classId, row._count._all);
  return result;
}

export async function listClasses(
  filter: ClassListFilter,
  paging: PageRequest,
): Promise<{ total: number; items: Omit<ClassListItem, "studentCount">[] }> {
  const where: Prisma.ClassWhereInput = {
    ...(filter.status ? { status: filter.status } : {}),
    ...(filter.courseId ? { courseId: filter.courseId } : {}),
  };
  const [total, rows] = await Promise.all([
    conn().class.count({ where }),
    conn().class.findMany({
      where,
      orderBy: [{ startDate: "desc" }, { id: "desc" }],
      skip: paging.skip,
      take: paging.take,
      select: listSelect,
    }),
  ]);
  return { total, items: rows.map(toListItem) };
}

export async function listClassesOfTeacher(
  teacherId: number,
): Promise<Omit<ClassListItem, "studentCount">[]> {
  const rows = await conn().class.findMany({
    where: { teacherId },
    orderBy: [{ startDate: "desc" }, { id: "desc" }],
    select: listSelect,
  });
  return rows.map(toListItem);
}

export async function findClassForAdmin(
  classId: number,
): Promise<Omit<AdminClassDetail, "studentCount" | "editable" | "canChangeTeacher"> | null> {
  // Chọn từng cột: cột mới thêm vào bảng không tự lộ ra ngoài lớp dữ liệu (TD-13).
  const row = await conn().class.findUnique({
    where: { id: classId },
    select: {
      ...recordSelect,
      course: { select: { id: true, name: true, dateEnd: true } },
      teacher: { select: { user: { select: { name: true, email: true } } } },
      admin: { select: { user: { select: { name: true } } } },
      exam: { select: { id: true, name: true, status: true, maxAttempts: true } },
    },
  });
  if (!row) return null;
  const { teacher, admin, ...rest } = row;
  return {
    ...rest,
    teacherName: teacher.user.name,
    teacherEmail: teacher.user.email,
    adminName: admin.user.name,
  };
}

/** Lớp của đúng giảng viên này; lớp của người khác trả về null (BR-20). */
export async function findClassOfTeacher(
  classId: number,
  teacherId: number,
): Promise<Omit<TeacherClassDetail, "studentCount" | "students"> | null> {
  const row = await conn().class.findFirst({
    where: { id: classId, teacherId },
    include: {
      course: {
        select: {
          id: true,
          name: true,
          sections: {
            orderBy: { orderNo: "asc" },
            select: { id: true, name: true, orderNo: true, _count: { select: { lessons: true } } },
          },
        },
      },
      exam: { select: { status: true } },
    },
  });
  if (!row) return null;
  return {
    ...row,
    course: {
      ...row.course,
      sections: row.course.sections.map(({ _count, ...section }) => ({
        ...section,
        lessonCount: _count.lessons,
      })),
    },
  };
}

export async function findClass(classId: number, ctx?: DbContext): Promise<ClassRecord | null> {
  return conn(ctx).class.findUnique({ where: { id: classId } });
}

export async function countClassesWithStatus(status: ClassStatus): Promise<number> {
  return conn().class.count({ where: { status } });
}

/** Lớp đang nhận đăng ký của môn đã mở, sớm nhất trước (trang chủ công khai). */
export async function listUpcomingPublicClasses(limit: number) {
  const rows = await conn().class.findMany({
    where: { status: "UPCOMING", course: { status: "PUBLISHED" } },
    orderBy: [{ startDate: "asc" }, { id: "asc" }],
    take: limit,
    select: {
      id: true,
      name: true,
      startDate: true,
      maxStudents: true,
      course: { select: { id: true, name: true } },
      teacher: { select: { user: { select: { name: true } } } },
    },
  });
  return rows.map(({ teacher, ...row }) => ({ ...row, teacherName: teacher.user.name }));
}

/** Tên các lớp chưa kết thúc, chưa huỷ của một giảng viên (B6: không khoá giảng viên đang dạy). */
export async function listOpenClassNamesOfTeacher(teacherId: number, ctx?: DbContext): Promise<string[]> {
  const rows = await conn(ctx).class.findMany({
    where: { teacherId, status: { in: ["UPCOMING", "ONGOING"] } },
    orderBy: { startDate: "asc" },
    select: { name: true },
  });
  return rows.map((row) => row.name);
}

/** Giảng viên có tài khoản ở trạng thái `status`, xếp theo tên. */
export async function listTeachersWithStatus(status: UserStatus): Promise<TeacherOption[]> {
  const rows = await conn().teacher.findMany({
    where: { user: { status } },
    orderBy: { user: { name: "asc" } },
    select: { userId: true, user: { select: { name: true, email: true } } },
  });
  return rows.map((row) => ({ id: row.userId, name: row.user.name, email: row.user.email }));
}

/** Trạng thái tài khoản của giảng viên; `null` nếu người này không phải giảng viên. */
export async function findTeacherAccountStatus(
  ctx: DbContext,
  teacherId: number,
): Promise<UserStatus | null> {
  const teacher = await ctx.teacher.findUnique({
    where: { userId: teacherId },
    select: { user: { select: { status: true } } },
  });
  return teacher?.user.status ?? null;
}

/** Tạo lớp kèm đề thi cuối kỳ ở trạng thái `examStatus` trong cùng lệnh ghi (US-29). */
export async function createClassWithExam(
  ctx: DbContext,
  courseId: number,
  adminId: number,
  fields: ClassFields,
  examStatus: ExamStatus,
): Promise<ClassRecord> {
  return ctx.class.create({
    data: { courseId, adminId, ...fields, exam: { create: { adminId, status: examStatus } } },
  });
}

export async function updateClass(
  ctx: DbContext,
  classId: number,
  fields: ClassFields,
): Promise<ClassRecord> {
  return ctx.class.update({ where: { id: classId }, data: fields });
}

export async function setClassTeacher(
  ctx: DbContext,
  classId: number,
  teacherId: number,
): Promise<ClassRecord> {
  return ctx.class.update({ where: { id: classId }, data: { teacherId } });
}

/** US-25, US-39: học viên của lớp (đã cọc / trả đủ) kèm tiến độ, điểm quá trình, điểm cuối kỳ, bài thi điểm cao nhất. */
export async function listGradebook(classId: number): Promise<GradebookRow[]> {
  const rows = await conn().studentCourseDetail.findMany({
    where: { classId, status: { in: ["STUDYING", "COMPLETED"] } },
    select: {
      studentId: true,
      status: true,
      courseProcess: true,
      middleExamPoint: true,
      lastExamPoint: true,
      student: { select: { user: { select: { name: true, email: true } } } },
    },
  });
  const answers = await conn().answer.findMany({
    where: { exam: { classId }, studentId: { in: rows.map((row) => row.studentId) }, score: { not: null } },
    orderBy: [{ score: "desc" }, { attemptNo: "asc" }],
    select: { id: true, studentId: true },
  });
  const best = new Map<number, number>();
  for (const answer of answers) if (!best.has(answer.studentId)) best.set(answer.studentId, answer.id);
  return rows.map((row) => ({
    studentId: row.studentId,
    name: row.student.user.name,
    email: row.student.user.email,
    status: row.status,
    courseProcess: Number(row.courseProcess),
    middleExamPoint: row.middleExamPoint === null ? null : Number(row.middleExamPoint),
    lastExamPoint: row.lastExamPoint === null ? null : Number(row.lastExamPoint),
    bestAnswerId: best.get(row.studentId) ?? null,
  }));
}
