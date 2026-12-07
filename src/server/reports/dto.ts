// Đối tượng dữ liệu (DTO) của thống kê (E12, US-60, US-61).
import type { PaymentMethod, PaymentStatus, PaymentType } from "@/server/shared/enums";
import type { CourseStat, FinanceTable } from "@/server/shared/statistics";

export type FinanceReport = FinanceTable & { generatedAt: Date };

export type CourseReportFilter = {
  year: number;
  /** `null`: cả năm. */
  quarter: number | null;
  /** Ngưỡng "Cân nhắc ngừng": dưới `minStudents` học viên trong `months` tháng gần nhất (Q-66). */
  minStudents: number;
  months: number;
};

export type CourseReport = {
  filter: CourseReportFilter;
  periodLabel: string;
  from: Date;
  to: Date;
  rows: CourseStat[];
  totals: { students: number; registrations: number; netRevenue: number };
  generatedAt: Date;
};

/** Một giao dịch để xuất Excel (US-62). */
export type PaymentExportRow = {
  id: number;
  enrollmentId: number;
  studentName: string;
  studentEmail: string;
  paymentType: PaymentType;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  transactionCode: string | null;
  paidAt: Date | null;
};
