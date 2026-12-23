// Lớp nghiệp vụ — đọc lịch học, ca dạy, bảng lương (US-45 → US-47).
import { todayDate } from "@/lib/format";
import { type Actor, assertRole } from "@/server/auth/roles";
import { NotFoundError } from "@/server/errors";
import type { ClassSchedule, SalaryOverview, SalaryRecord, TeacherSession } from "@/server/salary/dto";
import * as salary from "@/server/salary/repository";
import { classIdSchema, monthSchema } from "@/server/salary/schemas";
import { CHECK_IN_EARLY_MS, monthRange } from "@/server/shared/payroll";

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** US-45: lịch học và chấm công của một lớp (Admin). */
export async function adminClassSchedule(
  actor: Actor | null,
  classId: number | string,
): Promise<ClassSchedule> {
  assertRole(actor, "ADMIN");
  const id = classIdSchema.parse(classId);
  const klass = await salary.findClassForSchedule(id);
  if (!klass) throw new NotFoundError("Không tìm thấy lớp học.");
  const sessions = await salary.listClassSessions(id);
  return {
    classId: id,
    className: klass.name,
    status: klass.status,
    sessions,
    totalMinutes: sessions.reduce((sum, session) => sum + session.minutes, 0),
  };
}

/** Q-95 (b): ca dạy của giảng viên — hôm nay, 7 ngày tới, và các ca đã vào mà chưa ra. */
export async function teacherSessions(
  actor: Actor | null,
  now: Date = new Date(),
): Promise<{ today: TeacherSession[]; upcoming: TeacherSession[]; open: TeacherSession[] }> {
  assertRole(actor, "TEACHER");
  const todayStart = new Date(todayDate(now).getTime() - VN_OFFSET_MS);
  const tomorrow = new Date(todayStart.getTime() + DAY_MS);
  const withActions = (list: Awaited<ReturnType<typeof salary.listTeacherSessions>>): TeacherSession[] =>
    list.map((session) => ({
      ...session,
      canCheckIn:
        !session.checkInAt &&
        now.getTime() >= session.startsAt.getTime() - CHECK_IN_EARLY_MS &&
        now.getTime() < session.endsAt.getTime(),
      canCheckOut: session.checkInAt !== null && session.checkOutAt === null,
    }));
  const [today, upcoming, open] = await Promise.all([
    salary.listTeacherSessions(actor.id, todayStart, tomorrow),
    salary.listTeacherSessions(actor.id, tomorrow, new Date(tomorrow.getTime() + 7 * DAY_MS)),
    salary.listOpenSessions(actor.id),
  ]);
  const todayIds = new Set(today.map((session) => session.id));
  return {
    today: withActions(today),
    upcoming: withActions(upcoming),
    open: withActions(open.filter((session) => !todayIds.has(session.id))),
  };
}

/** US-45, US-46: cấu hình lương, bảng lương của tháng và các buổi quên "Ra ca" cần xem lại (G-13). */
export async function adminSalaryOverview(actor: Actor | null, month: string): Promise<SalaryOverview> {
  assertRole(actor, "ADMIN");
  const range = monthRange(monthSchema.parse(month))!;
  const [configs, rate, salaries, sessions] = await Promise.all([
    salary.listConfigs(),
    salary.findRateOn(range.lastDay),
    salary.listSalaries({ month: range.firstDay }),
    salary.listSessionsBetween(range.from, range.to),
  ]);
  return {
    month,
    configs,
    hourlyRate: rate,
    salaries,
    flaggedSessions: sessions.filter((session) => session.flagged),
    total: salaries.reduce((sum, row) => sum + row.totalAmount, 0),
  };
}

/** US-47: giảng viên xem bảng lương đã duyệt / đã trả của chính mình (BR-20). */
export async function teacherSalaries(actor: Actor | null): Promise<SalaryRecord[]> {
  assertRole(actor, "TEACHER");
  return salary.listSalaries({ teacherId: actor.id, statuses: ["APPROVED", "PAID"] });
}
