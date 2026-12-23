// Lớp truy cập dữ liệu cho thống kê (US-60, US-61): chỉ đọc bảng `payment`, `enrollment`, `expense`, `classes`,
// `student_courses_detail`, `course`. Tháng tính theo giờ Việt Nam (BR-25).
import { conn } from "@/server/data/client";
import type { PaymentExportRow } from "@/server/reports/dto";
import type { PaymentStatus, PaymentType } from "@/server/shared/enums";
import type { StatClass, StatDetail } from "@/server/shared/statistics";

type IncomeRow = { month: string; new_income: bigint; old_income: bigint; refunds: bigint };

/**
 * Thu theo tháng thanh toán thành công trong [from, to) (G-9): thu từ đơn tạo cùng tháng, thu của đơn tạo tháng trước,
 * hoàn tiền.
 */
export async function monthlyIncome(
  from: Date,
  to: Date,
): Promise<{ month: string; newIncome: number; oldIncome: number; refunds: number }[]> {
  // Adapter Prisma gửi / đọc mốc giờ theo giờ "UTC trên đồng hồ" của phiên kết nối (TD-18): khi CSDL đặt múi giờ khác
  // UTC (docker-compose đặt Asia/Ho_Chi_Minh), giá trị lưu bị lệch. Đổi về đúng mốc ứng dụng thấy bằng
  // `AT TIME ZONE current_setting('TimeZone')`, rồi cộng 7 giờ để ra giờ Việt Nam. Đúng cả khi phiên chạy giờ UTC (CI).
  const rows = await conn().$queryRaw<IncomeRow[]>`
    WITH p AS (
      SELECT p.amount, p.payment_type,
        to_char((p.paid_at AT TIME ZONE current_setting('TimeZone')) + interval '7 hours', 'YYYY-MM') AS paid_month,
        to_char((e.date_course_enroll AT TIME ZONE current_setting('TimeZone')) + interval '7 hours', 'YYYY-MM')
          AS enroll_month
      FROM payment p
      JOIN enrollment e ON e.enrollment_id = p.enrollment_id
      WHERE p.status = 'SUCCEEDED' AND p.paid_at >= ${from} AND p.paid_at < ${to}
    )
    SELECT paid_month AS month,
      COALESCE(SUM(amount) FILTER (WHERE payment_type <> 'REFUND' AND enroll_month = paid_month), 0)::bigint
        AS new_income,
      COALESCE(SUM(amount) FILTER (WHERE payment_type <> 'REFUND' AND enroll_month <> paid_month), 0)::bigint
        AS old_income,
      COALESCE(SUM(amount) FILTER (WHERE payment_type = 'REFUND'), 0)::bigint AS refunds
    FROM p
    GROUP BY 1
    ORDER BY 1`;
  return rows.map((row) => ({
    month: row.month,
    newIncome: Number(row.new_income),
    oldIncome: Number(row.old_income),
    refunds: Number(row.refunds),
  }));
}

/** Khoản chi khác còn hiệu lực theo tháng của `expense_date`, từ ngày `fromDay` tới trước ngày `toDay` ("yyyy-MM-dd"). */
export async function monthlyExpenses(
  fromDay: string,
  toDay: string,
): Promise<{ month: string; amount: number }[]> {
  const rows = await conn().$queryRaw<{ month: string; amount: bigint }[]>`
    SELECT to_char(expense_date, 'YYYY-MM') AS month, COALESCE(SUM(amount), 0)::bigint AS amount
    FROM expense
    WHERE status = 'ACTIVE' AND expense_date >= ${fromDay}::date AND expense_date < ${toDay}::date
    GROUP BY 1
    ORDER BY 1`;
  return rows.map((row) => ({ month: row.month, amount: Number(row.amount) }));
}

export async function listCoursesForStats() {
  return conn().course.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, status: true },
  });
}

/** Lớp có ngày khai giảng trong [from, to] (cột DATE) và các dòng đăng ký của chúng. */
export async function classesStartingBetween(
  from: Date,
  to: Date,
): Promise<{ classes: StatClass[]; details: StatDetail[] }> {
  const classes = await conn().class.findMany({
    where: { startDate: { gte: from, lte: to } },
    select: { id: true, courseId: true, status: true, maxStudents: true, startDate: true },
  });
  if (classes.length === 0) return { classes, details: [] };
  const rows = await conn().studentCourseDetail.findMany({
    where: { classId: { in: classes.map((klass) => klass.id) } },
    select: {
      classId: true,
      studentId: true,
      status: true,
      finalFee: true,
      depositFee: true,
      enrollment: { select: { status: true } },
    },
  });
  const details = rows.map(({ enrollment, ...row }) => ({ ...row, enrollmentStatus: enrollment.status }));
  return { classes, details };
}

/** Giao dịch có thời điểm thanh toán trong [from, to) (cả thành công và thất bại), mới nhất trước — để xuất Excel. */
export async function listPayments(
  from: Date | null,
  to: Date | null,
  filter: { status?: PaymentStatus | null; type?: PaymentType | null } = {},
): Promise<PaymentExportRow[]> {
  const rows = await conn().payment.findMany({
    where: {
      ...(from || to ? { paidAt: { ...(from ? { gte: from } : {}), ...(to ? { lt: to } : {}) } } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.type ? { paymentType: filter.type } : {}),
    },
    orderBy: [{ paidAt: "desc" }, { id: "desc" }],
    include: {
      enrollment: {
        select: { id: true, student: { select: { user: { select: { name: true, email: true } } } } },
      },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    enrollmentId: row.enrollment.id,
    studentName: row.enrollment.student.user.name,
    studentEmail: row.enrollment.student.user.email,
    paymentType: row.paymentType,
    method: row.method,
    status: row.status,
    amount: row.amount,
    transactionCode: row.transactionCode,
    paidAt: row.paidAt,
  }));
}

/** US-48: số đơn còn hiệu lực và tiền đã thu (trừ hoàn tiền) từ trước tới nay. */
export async function dashboardTotals(): Promise<{
  enrollments: number;
  collected: number;
  refunded: number;
}> {
  const [enrollments, sums] = await Promise.all([
    conn().enrollment.count({ where: { status: { not: "CANCELLED" } } }),
    conn().payment.groupBy({ by: ["paymentType"], where: { status: "SUCCEEDED" }, _sum: { amount: true } }),
  ]);
  const of = (refund: boolean) =>
    sums
      .filter((row) => (row.paymentType === "REFUND") === refund)
      .reduce((total, row) => total + (row._sum.amount ?? 0), 0);
  return { enrollments, collected: of(false), refunded: of(true) };
}
