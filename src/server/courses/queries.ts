// Lớp nghiệp vụ — các thao tác đọc của phân hệ môn học.
import { type Actor, assertRole } from "@/server/auth/roles";
import * as classes from "@/server/classes/repository";
import type {
  AdminCourseDetail,
  AdminCourseListItem,
  AdminLessonDetail,
  CatalogCourse,
  PublicCourseDetail,
} from "@/server/courses/dto";
import * as courses from "@/server/courses/repository";
import { NotFoundError } from "@/server/errors";
import type { CourseStatus } from "@/server/shared/enums";
import { pageCount, pageRequest } from "@/server/shared/paging";

export const CATALOG_PAGE_SIZE = 9;
export const ADMIN_COURSES_PAGE_SIZE = 20;

/** US-10, FR-2.5: danh mục môn học `PUBLISHED`, tìm theo tên, phân trang. Trang công khai (BR-34). */
export async function listPublishedCourses(
  filter: { q?: string; page?: number } = {},
): Promise<{ total: number; page: number; pageCount: number; courses: CatalogCourse[] }> {
  const paging = pageRequest(filter.page, CATALOG_PAGE_SIZE);
  const { total, items } = await courses.listPublishedCourses(filter.q, paging);
  return { total, page: paging.page, pageCount: pageCount(total, CATALOG_PAGE_SIZE), courses: items };
}

/**
 * US-11, FR-2.6: chi tiết môn học cho khách / học viên.
 * Chỉ trả về tên chương và tên bài học — không trả nội dung, video hay file (chưa được mở quyền).
 */
export async function getPublishedCourseDetail(courseId: number): Promise<PublicCourseDetail | null> {
  const course = await courses.findPublishedCourseOutline(courseId);
  if (!course) return null;
  const counts = await classes.countActiveStudents(course.classes.map((item) => item.id));
  return {
    ...course,
    classes: course.classes.map((item) => ({
      ...item,
      seatsLeft: Math.max(0, item.maxStudents - (counts.get(item.id) ?? 0)),
    })),
  };
}

/** Danh sách môn học cho Admin (mọi trạng thái). */
export async function adminListCourses(
  actor: Actor | null,
  filter: { q?: string; status?: CourseStatus; page?: number } = {},
): Promise<{ total: number; page: number; pageCount: number; courses: AdminCourseListItem[] }> {
  assertRole(actor, "ADMIN");
  const paging = pageRequest(filter.page, ADMIN_COURSES_PAGE_SIZE);
  const { total, items } = await courses.listCoursesForAdmin({ q: filter.q, status: filter.status }, paging);
  return { total, page: paging.page, pageCount: pageCount(total, ADMIN_COURSES_PAGE_SIZE), courses: items };
}

/** Môn học kèm toàn bộ chương và bài học để Admin soạn nội dung. */
export async function adminGetCourse(actor: Actor | null, courseId: number): Promise<AdminCourseDetail> {
  assertRole(actor, "ADMIN");
  const course = await courses.findCourseForAdmin(courseId);
  if (!course) throw new NotFoundError("Không tìm thấy môn học.");
  return course;
}

export async function adminGetLesson(actor: Actor | null, lessonId: number): Promise<AdminLessonDetail> {
  assertRole(actor, "ADMIN");
  const lesson = await courses.findLessonForAdmin(lessonId);
  if (!lesson) throw new NotFoundError("Không tìm thấy bài học.");
  return lesson;
}

/**
 * FR-2.4: ai được tải file đính kèm của bài học.
 * Admin: mọi bài. Giảng viên: bài của môn có lớp mình dạy.
 * Học viên: từ Sprint 3, khi đã được mở quyền vào lớp của môn (BR-10, TD-10) — hiện chưa có bảng `study` nên chưa cho tải.
 */
export async function canDownloadLessonAttachment(actor: Actor | null, lessonId: number): Promise<boolean> {
  if (!actor) return false;
  if (actor.role === "ADMIN") return true;
  if (actor.role === "TEACHER") return courses.teacherTeachesLesson(actor.id, lessonId);
  return false;
}
