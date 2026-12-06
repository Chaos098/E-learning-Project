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
import { settleClasses } from "@/server/enrollments/service";
import { NotFoundError } from "@/server/errors";
import * as learning from "@/server/learning/repository";
import * as promotions from "@/server/promotions/repository";
import type { RunningPromotion } from "@/server/promotions/dto";
import type { CourseStatus } from "@/server/shared/enums";
import { discountFor, discountPercent } from "@/server/shared/pricing";
import { pageCount, pageRequest } from "@/server/shared/paging";

export const CATALOG_PAGE_SIZE = 9;
export const ADMIN_COURSES_PAGE_SIZE = 20;

function badgeOf(promotion: RunningPromotion | undefined, referenceFee: number | null) {
  if (!promotion) return null;
  const fee = referenceFee ?? 0;
  const percent =
    promotion.discountType === "PERCENT" && !promotion.maxDiscount
      ? promotion.discountValue
      : discountPercent(fee, discountFor(fee, promotion));
  return { name: promotion.name, endAt: promotion.endAt, percent };
}

/** US-10, US-52, FR-2.5: danh mục môn `PUBLISHED` (BR-34), tìm theo tên, phân trang, kèm giá khuyến mãi. Trang công khai. */
export async function listPublishedCourses(
  filter: { q?: string; page?: number } = {},
  now: Date = new Date(),
): Promise<{ total: number; page: number; pageCount: number; courses: CatalogCourse[] }> {
  await settleClasses(now);
  const paging = pageRequest(filter.page, CATALOG_PAGE_SIZE);
  const { total, items } = await courses.listPublishedCourses(filter.q, paging);
  const running = await promotions.findRunningPromotions(
    items.map((item) => item.id),
    now,
  );
  return {
    total,
    page: paging.page,
    pageCount: pageCount(total, CATALOG_PAGE_SIZE),
    courses: items.map(({ openClassFees, ...item }) => {
      const promotion = running.get(item.id);
      const minFee = openClassFees.length > 0 ? Math.min(...openClassFees) : null;
      const minSalePrice =
        promotion && openClassFees.length > 0
          ? Math.min(...openClassFees.map((fee) => fee - discountFor(fee, promotion)))
          : null;
      return {
        ...item,
        openClassCount: openClassFees.length,
        minFee,
        minSalePrice,
        promotion: badgeOf(promotion, minFee),
      };
    }),
  };
}

/**
 * US-11, US-52, FR-2.6: chi tiết môn học cho khách / học viên, kèm giá khuyến mãi của từng lớp.
 * Chỉ trả về tên chương và tên bài học — không trả nội dung, video hay file (chưa được mở quyền).
 */
export async function getPublishedCourseDetail(
  courseId: number,
  now: Date = new Date(),
): Promise<PublicCourseDetail | null> {
  await settleClasses(now);
  const course = await courses.findPublishedCourseOutline(courseId);
  if (!course) return null;
  const [counts, running] = await Promise.all([
    classes.countActiveStudents(course.classes.map((item) => item.id)),
    promotions.findRunningPromotions([course.id], now),
  ]);
  const promotion = running.get(course.id);
  const fees = course.classes.map((item) => item.tuitionFee);
  return {
    ...course,
    promotion: badgeOf(promotion, fees.length > 0 ? Math.min(...fees) : null),
    classes: course.classes.map((item) => {
      const discount = promotion ? discountFor(item.tuitionFee, promotion) : 0;
      return {
        ...item,
        seatsLeft: Math.max(0, item.maxStudents - (counts.get(item.id) ?? 0)),
        salePrice: discount > 0 ? item.tuitionFee - discount : null,
        percent: discountPercent(item.tuitionFee, discount),
      };
    }),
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
 * Admin: mọi bài. Giảng viên: bài của môn có lớp mình dạy. Học viên: đã cọc hoặc trả đủ ở một lớp của môn (BR-10, TD-10).
 */
export async function canDownloadLessonAttachment(actor: Actor | null, lessonId: number): Promise<boolean> {
  if (!actor) return false;
  if (actor.role === "ADMIN") return true;
  if (actor.role === "TEACHER") return courses.teacherTeachesLesson(actor.id, lessonId);
  return learning.studentCanAccessLesson(actor.id, lessonId);
}
