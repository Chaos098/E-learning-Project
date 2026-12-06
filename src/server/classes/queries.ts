// Lớp nghiệp vụ — các thao tác đọc của phân hệ lớp học.
import * as accounts from "@/server/accounts/repository";
import { type Actor, assertRole } from "@/server/auth/roles";
import type {
  AdminClassDetail,
  AdminOverview,
  ClassListItem,
  CourseOption,
  PublicStats,
  TeacherClassDetail,
  TeacherOption,
  UpcomingClass,
} from "@/server/classes/dto";
import * as classes from "@/server/classes/repository";
import * as courses from "@/server/courses/repository";
import * as enrollments from "@/server/enrollments/repository";
import { settleClasses } from "@/server/enrollments/service";
import { NotFoundError } from "@/server/errors";
import type { ClassStatus } from "@/server/shared/enums";
import { pageCount, pageRequest } from "@/server/shared/paging";

export const ADMIN_CLASSES_PAGE_SIZE = 20;

async function withStudentCounts<T extends { id: number }>(
  items: T[],
): Promise<(T & { studentCount: number })[]> {
  const counts = await classes.countActiveStudents(items.map((item) => item.id));
  return items.map((item) => ({ ...item, studentCount: counts.get(item.id) ?? 0 }));
}

export async function adminListClasses(
  actor: Actor | null,
  filter: { status?: ClassStatus; courseId?: number; page?: number } = {},
): Promise<{ total: number; page: number; pageCount: number; classes: ClassListItem[] }> {
  assertRole(actor, "ADMIN");
  await settleClasses();
  const paging = pageRequest(filter.page, ADMIN_CLASSES_PAGE_SIZE);
  const { total, items } = await classes.listClasses(
    { status: filter.status, courseId: filter.courseId },
    paging,
  );
  return {
    total,
    page: paging.page,
    pageCount: pageCount(total, ADMIN_CLASSES_PAGE_SIZE),
    classes: await withStudentCounts(items),
  };
}

export async function adminGetClass(actor: Actor | null, classId: number): Promise<AdminClassDetail> {
  assertRole(actor, "ADMIN");
  await settleClasses();
  const item = await classes.findClassForAdmin(classId);
  if (!item) throw new NotFoundError("Không tìm thấy lớp học.");
  const [withCount] = await withStudentCounts([item]);
  return withCount!;
}

/** Giảng viên đang hoạt động, dùng cho ô chọn khi mở lớp / đổi giảng viên. */
export async function listActiveTeachers(actor: Actor | null): Promise<TeacherOption[]> {
  assertRole(actor, "ADMIN");
  return classes.listActiveTeachers();
}

/** Môn học còn mở lớp được (chưa `ARCHIVED`, BR-34). */
export async function listCoursesForNewClass(actor: Actor | null): Promise<CourseOption[]> {
  assertRole(actor, "ADMIN");
  return courses.listCoursesOpenForClasses();
}

/** US-13: các lớp được phân công cho giảng viên đang đăng nhập (BR-20). */
export async function teacherListClasses(actor: Actor | null): Promise<ClassListItem[]> {
  assertRole(actor, "TEACHER");
  await settleClasses();
  return withStudentCounts(await classes.listClassesOfTeacher(actor.id));
}

const ENROLLMENT_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Chờ thanh toán",
  DEPOSITED: "Đã đặt cọc",
  PAID: "Đã trả đủ",
  CANCELLED: "Đã huỷ",
};
const DETAIL_LABELS: Record<string, string> = {
  PENDING: "Chờ thanh toán",
  STUDYING: "Đang học",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã huỷ",
};

/** US-13: chi tiết một lớp của giảng viên, kèm học viên và trạng thái đăng ký / thanh toán. Lớp của người khác → không tìm thấy (BR-20). */
export async function teacherGetClass(actor: Actor | null, classId: number): Promise<TeacherClassDetail> {
  assertRole(actor, "TEACHER");
  const item = await classes.findClassOfTeacher(classId, actor.id);
  if (!item) throw new NotFoundError("Không tìm thấy lớp học.");
  const [withCount] = await withStudentCounts([item]);
  const rows = await enrollments.findStudentsOfClass(item.id);
  const students = rows.map((row) => ({
    id: row.student.user.id,
    name: row.student.user.name,
    email: row.student.user.email,
    enrollmentStatus: DETAIL_LABELS[row.status] ?? row.status,
    paymentStatus: ENROLLMENT_LABELS[row.enrollment.status] ?? row.enrollment.status,
  }));
  return { ...withCount!, students };
}

/** Trang chủ công khai: lớp sắp khai giảng còn nhận đăng ký kèm số chỗ còn lại. */
export async function publicUpcomingClasses(limit = 3): Promise<UpcomingClass[]> {
  await settleClasses();
  return withStudentCounts(await classes.listUpcomingPublicClasses(limit)).then((rows) =>
    rows.map(({ studentCount, ...row }) => ({
      ...row,
      seatsLeft: Math.max(0, row.maxStudents - studentCount),
    })),
  );
}

/** Trang chủ công khai: số môn đang mở, lớp nhận đăng ký, giảng viên, học viên. */
export async function publicStats(): Promise<PublicStats> {
  const [roles, courseStatuses, openClasses] = await Promise.all([
    accounts.countUsersByRole(),
    courses.countCoursesByStatus(),
    classes.countClassesWithStatus("UPCOMING"),
  ]);
  return {
    publishedCourses: courseStatuses.PUBLISHED,
    openClasses,
    teachers: roles.TEACHER,
    students: roles.STUDENT,
  };
}

/** Số liệu cho trang tổng quan của Admin. */
export async function adminOverview(actor: Actor | null): Promise<AdminOverview> {
  assertRole(actor, "ADMIN");
  const [roles, courseStatuses, upcoming, ongoing] = await Promise.all([
    accounts.countUsersByRole(),
    courses.countCoursesByStatus(),
    classes.countClassesWithStatus("UPCOMING"),
    classes.countClassesWithStatus("ONGOING"),
  ]);
  return {
    admins: roles.ADMIN,
    teachers: roles.TEACHER,
    students: roles.STUDENT,
    publishedCourses: courseStatuses.PUBLISHED,
    draftCourses: courseStatuses.DRAFT,
    upcomingClasses: upcoming,
    ongoingClasses: ongoing,
  };
}
