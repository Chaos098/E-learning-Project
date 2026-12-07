// Đối tượng dữ liệu (DTO) của lịch học, chấm công và lương (US-45 → US-47, Q-95).
import type { SalaryStatus, SessionStatus } from "@/server/shared/enums";

export type SessionRecord = {
  id: number;
  classId: number;
  className: string;
  courseName: string;
  teacherId: number;
  teacherName: string;
  startsAt: Date;
  endsAt: Date;
  status: SessionStatus;
  checkInAt: Date | null;
  checkOutAt: Date | null;
  adjustReason: string | null;
  adjustedAt: Date | null;
  /** Phút dạy được tính và cờ "quên Ra ca" (G-13). */
  minutes: number;
  flagged: boolean;
};

export type ClassSchedule = {
  classId: number;
  className: string;
  status: string;
  sessions: SessionRecord[];
  totalMinutes: number;
};

/** Ca dạy của giảng viên: được bấm Vào ca / Ra ca khi nào. */
export type TeacherSession = SessionRecord & { canCheckIn: boolean; canCheckOut: boolean };

export type SalaryConfigRecord = {
  id: number;
  effectiveFrom: Date;
  hourlyRate: number;
  adminName: string;
  createdAt: Date;
};

export type SalaryRecord = {
  id: number;
  teacherId: number;
  teacherName: string;
  teacherEmail: string;
  month: Date;
  salaryCoefficient: number;
  totalMinutes: number;
  hourlyRate: number;
  totalAmount: number;
  status: SalaryStatus;
  dateCreated: Date;
};

export type SalaryOverview = {
  month: string;
  configs: SalaryConfigRecord[];
  /** Lương theo giờ áp dụng cho tháng đang xem; `null` nếu chưa có cấu hình. */
  hourlyRate: number | null;
  salaries: SalaryRecord[];
  /** Buổi quên "Ra ca" trong tháng để Admin xem lại (G-13). */
  flaggedSessions: SessionRecord[];
  total: number;
};
