// Lớp nghiệp vụ — các thao tác đọc của phân hệ lớp học.
import { todayDate } from "@/lib/format";
import * as accounts from "@/server/accounts/repository";
import { type Actor, assertRole } from "@/server/auth/roles";
import type {
  AdminClassDetail,
  AdminOverview,
  ClassListItem,
  CourseOption,
  GradebookRow,
  PublicStats,
  TeacherClassDetail,
  TeacherOption,
  TeacherOverview,
  UpcomingClass,
} from "@/server/classes/dto";
import * as classes from "@/server/classes/repository";
import { isClassEditable, isTeacherChangeable } from "@/server/classes/service";
import * as courses from "@/server/courses/repository";
import * as enrollments from "@/server/enrollments/repository";
import { settleClasses } from "@/server/enrollments/service";
import { NotFoundError } from "@/server/errors";
import type { ClassStatus } from "@/server/shared/enums";
import { pageCount, pageRequest } from "@/server/shared/paging";
import * as salary from "@/server/salary/repository";
import * as requests from "@/server/requests/repository";
import * as reports from "@/server/reports/repository";
import * as quizzes from "@/server/quizzes/repository";
import * as examsRepo from "@/server/exams/repository";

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
  return {
    ...withCount!,
    editable: isClassEditable(item.status),
    canChangeTeacher: isTeacherChangeable(item.status),
  };
}

/** Giảng viên đang hoạt động, dùng cho ô chọn khi mở lớp / đổi giảng viên. */
export async function listActiveTeachers(actor: Actor | null): Promise<TeacherOption[]> {
  assertRole(actor, "ADMIN");
  return classes.listTeachersWithStatus("ACTIVE");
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
  const today = todayDate();
  const month = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const [totals, salaries, requestList, feedbackList] = await Promise.all([
    reports.dashboardTotals(),
    salary.listSalaries({ month }),
    requests.listRequests({ status: "PENDING" }),
    quizzes.listFeedbacks({ status: "PENDING" }),
  ]);
  return {
    enrollments: totals.enrollments,
    collectedNet: totals.collected - totals.refunded,
    salaryThisMonth: salaries.reduce((sum, row) => sum + row.totalAmount, 0),
    pendingRequests: requestList.length,
    pendingFeedbacks: feedbackList.length,
    admins: roles.ADMIN,
    teachers: roles.TEACHER,
    students: roles.STUDENT,
    publishedCourses: courseStatuses.PUBLISHED,
    draftCourses: courseStatuses.DRAFT,
    upcomingClasses: upcoming,
    ongoingClasses: ongoing,
  };
}

const GRADEBOOK_SORTS = ["name", "progress", "middle", "final"] as const;
export type GradebookSort = (typeof GRADEBOOK_SORTS)[number];

/** US-25, US-39: bảng tiến độ và bảng điểm của lớp, chỉ giảng viên đứng lớp (BR-20); sắp xếp được. */
export async function teacherGradebook(
  actor: Actor | null,
  classId: number,
  sort: string = "name",
): Promise<{ className: string; courseName: string; rows: GradebookRow[]; sort: GradebookSort }> {
  assertRole(actor, "TEACHER");
  const klass = await classes.findClassOfTeacher(classId, actor.id);
  if (!klass) throw new NotFoundError("Không tìm thấy lớp học.");
  const by = (GRADEBOOK_SORTS as readonly string[]).includes(sort) ? (sort as GradebookSort) : "name";
  const rows = await classes.listGradebook(classId);
  const num = (value: number | null) => value ?? -1;
  rows.sort((a, b) =>
    by === "progress"
      ? b.courseProcess - a.courseProcess
      : by === "middle"
        ? num(b.middleExamPoint) - num(a.middleExamPoint)
        : by === "final"
          ? num(b.lastExamPoint) - num(a.lastExamPoint)
          : a.name.localeCompare(b.name, "vi"),
  );
  return { className: klass.name, courseName: klass.course.name, rows, sort: by };
}

/** US-49: lớp đang dạy, số học viên, bài chờ chấm, đề thi và quiz nộp file sắp tới. */
export async function teacherOverview(actor: Actor | null, now: Date = new Date()): Promise<TeacherOverview> {
  assertRole(actor, "TEACHER");
  const list = (await classes.listClassesOfTeacher(actor.id)).filter(
    (klass) => klass.status === "UPCOMING" || klass.status === "ONGOING",
  );
  const [counts, exams, quizzesSummary] = await Promise.all([
    classes.countActiveStudents(list.map((klass) => klass.id)),
    examsRepo.teacherExamSummary(actor.id, now),
    quizzes.teacherQuizSummary(actor.id, now),
  ]);
  return {
    activeClasses: list.length,
    students: [...counts.values()].reduce((sum, value) => sum + value, 0),
    pendingExamAnswers: exams.pending,
    pendingQuizFiles: quizzesSummary.pending,
    upcomingExams: exams.upcoming,
    openQuizzes: quizzesSummary.open,
  };
}
