// Lớp nghiệp vụ — đọc toàn bộ dữ liệu theo bộ lọc để xuất Excel (US-62, Q-71, Q-73). Không phân trang.
import * as accounts from "@/server/accounts/repository";
import type { UserListItem } from "@/server/accounts/dto";
import { type Actor, assertRole } from "@/server/auth/roles";
import type { ClassListItem } from "@/server/classes/dto";
import * as classes from "@/server/classes/repository";
import type { AdminCourseDetail } from "@/server/courses/dto";
import * as courses from "@/server/courses/repository";
import type { ExpenseFilter, ExpenseRecord } from "@/server/expenses/dto";
import * as expenses from "@/server/expenses/repository";
import type { PromotionListItem } from "@/server/promotions/dto";
import * as promotions from "@/server/promotions/repository";
import type { PaymentExportRow } from "@/server/reports/dto";
import * as reports from "@/server/reports/repository";
import type { ClassStatus, CourseStatus, UserRole } from "@/server/shared/enums";
import { promotionPhase } from "@/server/shared/pricing";
import type { VoucherListItem } from "@/server/vouchers/dto";
import * as vouchers from "@/server/vouchers/repository";

/** Giới hạn số dòng mỗi lần xuất, tránh làm treo server. */
const ALL = { skip: 0, take: 50_000 };

export async function exportUsers(
  actor: Actor | null,
  filter: { role?: UserRole; q?: string } = {},
): Promise<UserListItem[]> {
  assertRole(actor, "ADMIN");
  return (await accounts.listUsers(filter, ALL)).items;
}

/** Môn học kèm chương và bài học. */
export async function exportCourses(
  actor: Actor | null,
  filter: { q?: string; status?: CourseStatus } = {},
): Promise<AdminCourseDetail[]> {
  assertRole(actor, "ADMIN");
  const { items } = await courses.listCoursesForAdmin(filter, ALL);
  const result: AdminCourseDetail[] = [];
  for (const item of items) {
    const detail = await courses.findCourseForAdmin(item.id);
    if (detail) result.push(detail);
  }
  return result;
}

export async function exportClasses(
  actor: Actor | null,
  filter: { status?: ClassStatus; courseId?: number } = {},
): Promise<ClassListItem[]> {
  assertRole(actor, "ADMIN");
  const { items } = await classes.listClasses(filter, ALL);
  const counts = await classes.countActiveStudents(items.map((item) => item.id));
  return items.map((item) => ({ ...item, studentCount: counts.get(item.id) ?? 0 }));
}

export async function exportPromotions(
  actor: Actor | null,
  now: Date = new Date(),
): Promise<PromotionListItem[]> {
  assertRole(actor, "ADMIN");
  return (await promotions.listPromotions()).map((item) => ({ ...item, phase: promotionPhase(item, now) }));
}

export async function exportVouchers(actor: Actor | null): Promise<VoucherListItem[]> {
  assertRole(actor, "ADMIN");
  return vouchers.listVouchers();
}

export async function exportExpenses(actor: Actor | null, filter: ExpenseFilter): Promise<ExpenseRecord[]> {
  assertRole(actor, "ADMIN");
  return expenses.listExpenses(filter);
}

/** Giao dịch thanh toán, hoàn tiền trong khoảng thời gian (chỉ xuất, không nạp lại — Q-71). */
export async function exportPayments(
  actor: Actor | null,
  range: { from: Date | null; to: Date | null },
): Promise<PaymentExportRow[]> {
  assertRole(actor, "ADMIN");
  return reports.listPayments(range.from, range.to);
}
