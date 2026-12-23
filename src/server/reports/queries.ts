// Lớp nghiệp vụ — thống kê thu chi và theo môn (US-60, US-61). Chỉ đọc; mọi Admin xem được (Q-69).
import { todayDate } from "@/lib/format";
import { type Actor, assertRole } from "@/server/auth/roles";
import type { CourseReport, FinanceReport, PaymentExportRow } from "@/server/reports/dto";
import * as reports from "@/server/reports/repository";
import {
  courseFilterSchema,
  type CourseFilterInput,
  financeFilterSchema,
  type FinanceFilterInput,
} from "@/server/reports/schemas";
import * as salary from "@/server/salary/repository";
import {
  aggregateCourseStats,
  buildFinanceTable,
  type MonthAmounts,
  quarterLabel,
  vnMonthStart,
} from "@/server/shared/statistics";
import type { PaymentStatus, PaymentType } from "@/server/shared/enums";

/**
 * US-60: thu, chi, lợi nhuận theo quý (3 tháng) hoặc theo năm (12 tháng, 4 quý), kèm "% so với kỳ trước".
 * Thu tính theo ngày thanh toán thành công, hoàn tiền trừ vào thu (Q-62, Q-63, G-9).
 * Chi = lương đã trả (bảng lương `PAID` của tháng, US-46) + khoản chi khác còn hiệu lực.
 */
export async function financeReport(
  actor: Actor | null,
  input: FinanceFilterInput,
  now: Date = new Date(),
): Promise<FinanceReport> {
  assertRole(actor, "ADMIN");
  const filter = financeFilterSchema.parse(input);
  // Lấy cả năm trước để so sánh tháng 1, quý I và cả năm.
  const from = vnMonthStart(filter.year - 1, 1);
  const to = vnMonthStart(filter.year + 1, 1);
  const [income, expenses, salaries] = await Promise.all([
    reports.monthlyIncome(from, to),
    reports.monthlyExpenses(`${filter.year - 1}-01-01`, `${filter.year + 1}-01-01`),
    salary.monthlyPaidSalaries(
      new Date(Date.UTC(filter.year - 1, 0, 1)),
      new Date(Date.UTC(filter.year + 1, 0, 1)),
    ),
  ]);
  const amounts = new Map<string, MonthAmounts>();
  const entry = (key: string) => {
    if (!amounts.has(key))
      amounts.set(key, { newIncome: 0, oldIncome: 0, refunds: 0, salary: 0, expenses: 0 });
    return amounts.get(key)!;
  };
  for (const row of income) {
    const target = entry(row.month);
    target.newIncome = row.newIncome;
    target.oldIncome = row.oldIncome;
    target.refunds = row.refunds;
  }
  for (const row of expenses) entry(row.month).expenses = row.amount;
  // G-9: lương đã trả (bảng lương `PAID`) tính theo tháng của bảng lương.
  for (const row of salaries) entry(row.month).salary = row.amount;
  return { ...buildFinanceTable(amounts, filter.view, filter.year, filter.quarter), generatedAt: now };
}

/** Ngày "yyyy-MM-dd" ở dạng Date UTC 00:00, như cột DATE do Prisma trả về. */
function dateOnly(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * US-61: số liệu theo môn cho các lớp khai giảng trong năm hoặc quý đã chọn; môn dưới ngưỡng học viên trong
 * `months` tháng gần nhất có nhãn "Cân nhắc ngừng" (Q-65 → Q-67).
 */
export async function courseReport(
  actor: Actor | null,
  input: CourseFilterInput,
  now: Date = new Date(),
): Promise<CourseReport> {
  assertRole(actor, "ADMIN");
  const filter = courseFilterSchema.parse(input);
  const from = filter.quarter
    ? dateOnly(filter.year, 3 * filter.quarter - 2, 1)
    : dateOnly(filter.year, 1, 1);
  const to = filter.quarter
    ? new Date(dateOnly(filter.year, 3 * filter.quarter + 1, 1).getTime() - 86_400_000)
    : dateOnly(filter.year, 12, 31);
  const today = todayDate(now);
  const windowFrom = new Date(today);
  windowFrom.setUTCMonth(windowFrom.getUTCMonth() - filter.months);
  const [courses, period, recent] = await Promise.all([
    reports.listCoursesForStats(),
    reports.classesStartingBetween(from, to),
    reports.classesStartingBetween(windowFrom, today),
  ]);
  const rows = aggregateCourseStats(
    courses,
    period.classes,
    period.details,
    recent.classes,
    recent.details,
    filter.minStudents,
  );
  return {
    filter,
    periodLabel: filter.quarter ? quarterLabel(filter.year, filter.quarter) : `Năm ${filter.year}`,
    from,
    to,
    rows,
    totals: {
      students: rows.reduce((acc, row) => acc + row.students, 0),
      registrations: rows.reduce((acc, row) => acc + row.registrations, 0),
      netRevenue: rows.reduce((acc, row) => acc + row.netRevenue, 0),
    },
    generatedAt: now,
  };
}

/**
 * US-22: Admin theo dõi giao dịch — lọc theo trạng thái, loại (gồm hoàn tiền khi huỷ lớp) và khoảng ngày theo giờ VN
 * (`from`, `to` là ngày "yyyy-MM-dd" đã đổi sang Date, `to` tính hết ngày).
 */
export async function adminListPayments(
  actor: Actor | null,
  filter: { status: PaymentStatus | null; type: PaymentType | null; from: Date | null; to: Date | null },
): Promise<PaymentExportRow[]> {
  assertRole(actor, "ADMIN");
  const VN = 7 * 3_600_000;
  return reports.listPayments(
    filter.from ? new Date(filter.from.getTime() - VN) : null,
    filter.to ? new Date(filter.to.getTime() + 24 * 3_600_000 - VN) : null,
    { status: filter.status, type: filter.type },
  );
}
