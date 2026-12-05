// Lớp nghiệp vụ — các thao tác đọc của phân hệ lớp học.
import * as accounts from "@/server/accounts/repository";
import { type Actor, assertRole } from "@/server/auth/roles";
import type {
  AdminClassDetail,
  AdminOverview,
  ClassListItem,
  CourseOption,
  TeacherClassDetail,
  TeacherOption,
} from "@/server/classes/dto";
import * as classes from "@/server/classes/repository";
import * as courses from "@/server/courses/repository";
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
  return withStudentCounts(await classes.listClassesOfTeacher(actor.id));
}

/**
 * US-13: chi tiết một lớp của giảng viên. Lớp không thuộc giảng viên thì báo không tìm thấy (BR-20).
 * Danh sách học viên kèm trạng thái đăng ký / thanh toán có từ Sprint 3, khi có bảng `study` và `enrollment` (TD-09).
 */
export async function teacherGetClass(actor: Actor | null, classId: number): Promise<TeacherClassDetail> {
  assertRole(actor, "TEACHER");
  const item = await classes.findClassOfTeacher(classId, actor.id);
  if (!item) throw new NotFoundError("Không tìm thấy lớp học.");
  const [withCount] = await withStudentCounts([item]);
  return { ...withCount!, students: [] };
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
