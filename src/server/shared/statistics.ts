// Tính số liệu thống kê (US-60, US-61). Hàm thuần, không đọc CSDL: dùng được ở lớp nghiệp vụ, trang, file xuất và test.
import type { CourseDetailStatus, CourseStatus, ClassStatus, EnrollmentStatus } from "@/server/shared/enums";

/** Giờ Việt Nam lệch UTC +7, không có giờ mùa hè (BR-25). */
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Thời điểm 00:00 giờ Việt Nam ngày 1 của tháng `month` (1 – 12) năm `year`; tháng 13 là tháng 1 năm sau. */
export function vnMonthStart(year: number, month: number): Date {
  return new Date(Date.UTC(year, month - 1, 1) - VN_OFFSET_MS);
}

/** Khoá "yyyy-MM" của một tháng. */
export function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** Năm, tháng, quý hiện tại theo giờ Việt Nam. */
export function vnNow(now: Date = new Date()): { year: number; month: number; quarter: number } {
  const local = new Date(now.getTime() + VN_OFFSET_MS);
  const month = local.getUTCMonth() + 1;
  return { year: local.getUTCFullYear(), month, quarter: Math.ceil(month / 3) };
}

const ROMAN = ["I", "II", "III", "IV"];

export function quarterLabel(year: number, quarter: number): string {
  return `Quý ${ROMAN[quarter - 1]}/${year}`;
}

// ---------- Thu, chi, lợi nhuận (US-60, G-9) ----------

/** Số liệu thô của một tháng lấy từ CSDL. */
export type MonthAmounts = {
  /** Tiền cọc / trả đủ / trả nốt của đơn tạo trong cùng tháng. */
  newIncome: number;
  /** Tiền thu trong tháng của đơn tạo ở các tháng trước (chủ yếu là trả phần còn lại). */
  oldIncome: number;
  /** Tiền hoàn trong tháng (số dương). */
  refunds: number;
  /** Lương đã trả: bảng lương `PAID` tính theo tháng của bảng lương (US-46). */
  salary: number;
  /** Khoản chi khác còn hiệu lực. */
  expenses: number;
};

export type FinanceRow = {
  key: string;
  label: string;
  newIncome: number;
  oldIncome: number;
  /** Ghi số âm. */
  refunds: number;
  netIncome: number;
  salary: number;
  expenses: number;
  totalExpense: number;
  profit: number;
  /** % thay đổi của thu thuần so với kỳ trước; `null` nếu kỳ trước bằng 0. */
  incomeChange: number | null;
  /** % thay đổi của lợi nhuận so với kỳ trước; `null` nếu kỳ trước bằng 0. */
  profitChange: number | null;
  /** % thay đổi của tổng chi so với kỳ trước; `null` nếu kỳ trước bằng 0. */
  expenseChange: number | null;
};

const ZERO: MonthAmounts = { newIncome: 0, oldIncome: 0, refunds: 0, salary: 0, expenses: 0 };

function sum(parts: MonthAmounts[]): MonthAmounts {
  return parts.reduce(
    (acc, part) => ({
      newIncome: acc.newIncome + part.newIncome,
      oldIncome: acc.oldIncome + part.oldIncome,
      refunds: acc.refunds + part.refunds,
      salary: acc.salary + part.salary,
      expenses: acc.expenses + part.expenses,
    }),
    ZERO,
  );
}

/** Tỉ lệ thay đổi so với kỳ trước, ví dụ 0.25 = tăng 25%. */
export function changeRatio(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return (current - previous) / Math.abs(previous);
}

function toRow(key: string, label: string, amounts: MonthAmounts, previous: MonthAmounts): FinanceRow {
  const net = (a: MonthAmounts) => a.newIncome + a.oldIncome - a.refunds;
  const profit = (a: MonthAmounts) => net(a) - a.salary - a.expenses;
  return {
    key,
    label,
    newIncome: amounts.newIncome,
    oldIncome: amounts.oldIncome,
    refunds: amounts.refunds === 0 ? 0 : -amounts.refunds,
    netIncome: net(amounts),
    salary: amounts.salary,
    expenses: amounts.expenses,
    totalExpense: amounts.salary + amounts.expenses,
    profit: profit(amounts),
    incomeChange: changeRatio(net(amounts), net(previous)),
    profitChange: changeRatio(profit(amounts), profit(previous)),
    expenseChange: changeRatio(amounts.salary + amounts.expenses, previous.salary + previous.expenses),
  };
}

export type FinanceView = "quarter" | "year";

export type FinanceTable = {
  view: FinanceView;
  year: number;
  quarter: number | null;
  title: string;
  months: FinanceRow[];
  /** Theo năm: 4 quý; theo quý: chỉ quý đang xem. */
  quarters: FinanceRow[];
  /** Tổng của quý / năm đang xem, so với quý / năm trước. */
  total: FinanceRow;
};

/**
 * Bảng thu chi theo quý (mở ra 3 tháng) hoặc theo năm (12 tháng, 4 quý). `amounts` theo khoá "yyyy-MM" và phải có
 * cả năm trước để tính "% so với kỳ trước" của tháng 1, quý I và cả năm.
 */
export function buildFinanceTable(
  amounts: Map<string, MonthAmounts>,
  view: FinanceView,
  year: number,
  quarter: number,
): FinanceTable {
  const month = (y: number, m: number) => amounts.get(monthKey(y, m)) ?? ZERO;
  const prevMonth = (y: number, m: number) => (m === 1 ? month(y - 1, 12) : month(y, m - 1));
  const quarterSum = (y: number, q: number) => sum([1, 2, 3].map((i) => month(y, 3 * (q - 1) + i)));
  const prevQuarter = (y: number, q: number) => (q === 1 ? quarterSum(y - 1, 4) : quarterSum(y, q - 1));
  const monthRow = (m: number) =>
    toRow(monthKey(year, m), `Tháng ${m}/${year}`, month(year, m), prevMonth(year, m));
  const quarterRow = (q: number) =>
    toRow(`${year}-Q${q}`, quarterLabel(year, q), quarterSum(year, q), prevQuarter(year, q));

  if (view === "year") {
    const yearSum = (y: number) => sum([1, 2, 3, 4].map((q) => quarterSum(y, q)));
    return {
      view,
      year,
      quarter: null,
      title: `Năm ${year}`,
      months: Array.from({ length: 12 }, (_, index) => monthRow(index + 1)),
      quarters: [1, 2, 3, 4].map(quarterRow),
      total: toRow(String(year), `Năm ${year}`, yearSum(year), yearSum(year - 1)),
    };
  }
  const total = quarterRow(quarter);
  return {
    view,
    year,
    quarter,
    title: quarterLabel(year, quarter),
    months: [1, 2, 3].map((i) => monthRow(3 * (quarter - 1) + i)),
    quarters: [total],
    total,
  };
}

// ---------- Theo môn học (US-61) ----------

export type StatClass = {
  id: number;
  courseId: number;
  status: ClassStatus;
  maxStudents: number;
  startDate: Date;
};

export type StatDetail = {
  classId: number;
  studentId: number;
  status: CourseDetailStatus;
  finalFee: number;
  depositFee: number;
  enrollmentStatus: EnrollmentStatus;
};

export type CourseStat = {
  courseId: number;
  courseName: string;
  courseStatus: CourseStatus;
  /** Học viên khác nhau đã cọc hoặc trả đủ (không tính đơn huỷ, đã hoàn). */
  students: number;
  /** Lượt đăng ký (một học viên học 2 lớp của môn tính 2 lượt). */
  registrations: number;
  completed: number;
  /** Doanh thu thuần: trả đủ tính học phí sau giảm, mới cọc tính tiền cọc; lớp bị huỷ đã hoàn nên không tính. */
  netRevenue: number;
  classesOpened: number;
  classesCancelled: number;
  classesUpcoming: number;
  seats: number;
  seatsFilled: number;
  /** Tỉ lệ lấp đầy chỗ của các lớp không bị huỷ; `null` nếu không có lớp. */
  fillRate: number | null;
  /** Học viên khác nhau trong cửa sổ ngưỡng (ví dụ 12 tháng gần nhất). */
  recentStudents: number;
  /** Dưới ngưỡng → nhãn "Cân nhắc ngừng" (môn đã Ngừng thì không gắn nhãn). */
  belowThreshold: boolean;
};

const ACTIVE: CourseDetailStatus[] = ["STUDYING", "COMPLETED"];

function distinctStudents(classIds: Set<number>, details: StatDetail[]): number {
  return new Set(
    details.filter((d) => classIds.has(d.classId) && ACTIVE.includes(d.status)).map((d) => d.studentId),
  ).size;
}

/**
 * Gộp số liệu theo môn cho các lớp khai giảng trong kỳ (`classes`, `details`) và đếm học viên trong cửa sổ ngưỡng
 * (`recentClasses`, `recentDetails`). Sắp xếp theo doanh thu thuần giảm dần.
 */
export function aggregateCourseStats(
  courses: { id: number; name: string; status: CourseStatus }[],
  classes: StatClass[],
  details: StatDetail[],
  recentClasses: StatClass[],
  recentDetails: StatDetail[],
  minStudents: number,
): CourseStat[] {
  const rows = courses.map((course): CourseStat => {
    const own = classes.filter((klass) => klass.courseId === course.id);
    const ids = new Set(own.map((klass) => klass.id));
    const active = details.filter((d) => ids.has(d.classId) && ACTIVE.includes(d.status));
    const notCancelled = own.filter((klass) => klass.status !== "CANCELLED");
    const notCancelledIds = new Set(notCancelled.map((klass) => klass.id));
    const seats = notCancelled.reduce((acc, klass) => acc + klass.maxStudents, 0);
    const seatsFilled = active.filter((d) => notCancelledIds.has(d.classId)).length;
    const recentIds = new Set(recentClasses.filter((klass) => klass.courseId === course.id).map((k) => k.id));
    const recentStudents = distinctStudents(recentIds, recentDetails);
    return {
      courseId: course.id,
      courseName: course.name,
      courseStatus: course.status,
      students: distinctStudents(ids, details),
      registrations: active.length,
      completed: active.filter((d) => d.status === "COMPLETED").length,
      netRevenue: active.reduce(
        (acc, d) =>
          acc +
          (d.enrollmentStatus === "PAID"
            ? d.finalFee
            : d.enrollmentStatus === "DEPOSITED"
              ? d.depositFee
              : 0),
        0,
      ),
      classesOpened: own.filter((klass) => klass.status === "ONGOING" || klass.status === "FINISHED").length,
      classesCancelled: own.filter((klass) => klass.status === "CANCELLED").length,
      classesUpcoming: own.filter((klass) => klass.status === "UPCOMING").length,
      seats,
      seatsFilled,
      fillRate: seats > 0 ? seatsFilled / seats : null,
      recentStudents,
      belowThreshold: course.status !== "ARCHIVED" && recentStudents < minStudents,
    };
  });
  return rows.sort((a, b) => b.netRevenue - a.netRevenue || a.courseName.localeCompare(b.courseName, "vi"));
}
