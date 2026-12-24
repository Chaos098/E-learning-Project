// Lớp nghiệp vụ — lịch học, chấm công giảng viên và lương tháng (US-45 → US-47, BR-18, BR-25, Q-83, Q-95, G-13).
import { todayDate } from "@/lib/format";
import { type Actor, assertRole } from "@/server/auth/roles";
import { type DbContext, runInTransaction, withTransaction } from "@/server/data/client";
import { DuplicateKeyError } from "@/server/data/errors";
import { BusinessError, NotFoundError } from "@/server/errors";
import * as salary from "@/server/salary/repository";
import {
  adjustSchema,
  type AdjustInput,
  classIdSchema,
  monthSchema,
  salaryConfigSchema,
  type SalaryConfigInput,
  salaryIdSchema,
  scheduleSchema,
  type ScheduleInput,
  sessionIdSchema,
} from "@/server/salary/schemas";
import {
  CHECK_IN_EARLY_MS,
  generateSessions,
  monthRange,
  salaryAmount,
  workedMinutes,
} from "@/server/shared/payroll";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * US-45, Q-95 đề xuất 1: Admin đặt lịch học theo tuần; hệ thống sinh buổi học từ ngày khai giảng (hoặc từ ngày mai nếu
 * lớp đã học) tới ngày kết thúc. Đặt lại lịch chỉ thay các buổi tương lai chưa chấm công.
 */
export async function setClassSchedule(
  actor: Actor | null,
  classId: number | string,
  input: ScheduleInput,
  now: Date = new Date(),
): Promise<number> {
  assertRole(actor, "ADMIN");
  const id = classIdSchema.parse(classId);
  const data = scheduleSchema.parse(input);
  return runInTransaction(async (ctx) => {
    const klass = await salary.findClassForSchedule(id, ctx);
    if (!klass) throw new NotFoundError("Không tìm thấy lớp học.");
    if (klass.status === "CANCELLED" || klass.status === "FINISHED") {
      throw new BusinessError("Lớp đã kết thúc hoặc đã huỷ, không đặt lịch học được.");
    }
    const tomorrow = new Date(todayDate(now).getTime() + DAY_MS);
    const firstDay = klass.startDate.getTime() > tomorrow.getTime() ? klass.startDate : tomorrow;
    const sessions = generateSessions(firstDay, klass.endDate, data.weekdays, data.startTime, data.endTime);
    if (sessions.length === 0)
      throw new BusinessError("Lịch này không có buổi nào trong thời gian còn lại của lớp.");
    // 00:00 giờ Việt Nam của ngày đầu tiên được thay lịch (luôn sau thời điểm hiện tại).
    const from = new Date(firstDay.getTime() - 7 * 3_600_000);
    return salary.replaceSessionsFrom(ctx, id, klass.teacherId, from, sessions);
  });
}

/** Admin đánh dấu buổi nghỉ (dời buổi, nghỉ lễ): buổi nghỉ không tính giờ dạy. Buổi đã chấm công thì không nghỉ được. */
export async function setSessionCancelled(
  actor: Actor | null,
  sessionId: number | string,
  cancelled: boolean,
): Promise<void> {
  assertRole(actor, "ADMIN");
  const id = sessionIdSchema.parse(sessionId);
  await runInTransaction(async (ctx) => {
    await salary.lockSession(ctx, id);
    const session = await salary.findSession(id, ctx);
    if (!session) throw new NotFoundError("Không tìm thấy buổi học.");
    if (cancelled && session.checkInAt)
      throw new BusinessError("Buổi đã có chấm công, không chuyển thành buổi nghỉ được.");
    await salary.setSessionStatus(ctx, id, cancelled ? "CANCELLED" : "SCHEDULED");
  });
}

/** Q-95 (b): giảng viên tự bấm "Vào ca" từ 15 phút trước giờ bắt đầu tới hết giờ học của buổi mình dạy. */
export async function checkIn(
  actor: Actor | null,
  sessionId: number | string,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = sessionIdSchema.parse(sessionId);
  await runInTransaction(async (ctx) => {
    await salary.lockSession(ctx, id);
    const session = await salary.findSession(id, ctx);
    if (!session || session.teacherId !== actor.id)
      throw new NotFoundError("Không tìm thấy buổi dạy của bạn.");
    if (session.status === "CANCELLED") throw new BusinessError("Buổi này đã nghỉ.");
    if (session.checkInAt) throw new BusinessError("Bạn đã vào ca buổi này.");
    if (now.getTime() < session.startsAt.getTime() - CHECK_IN_EARLY_MS) {
      throw new BusinessError("Chỉ vào ca được từ 15 phút trước giờ bắt đầu.");
    }
    if (now.getTime() >= session.endsAt.getTime())
      throw new BusinessError("Buổi học đã kết thúc, không vào ca được nữa.");
    await salary.setCheckIn(ctx, id, now);
  });
}

/** Q-95 (b): giảng viên bấm "Ra ca" sau khi đã vào ca. Về muộn không được cộng giờ (Q-95 (c), (d)). */
export async function checkOut(
  actor: Actor | null,
  sessionId: number | string,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = sessionIdSchema.parse(sessionId);
  await runInTransaction(async (ctx) => {
    await salary.lockSession(ctx, id);
    const session = await salary.findSession(id, ctx);
    if (!session || session.teacherId !== actor.id)
      throw new NotFoundError("Không tìm thấy buổi dạy của bạn.");
    if (!session.checkInAt) throw new BusinessError("Bạn chưa vào ca buổi này.");
    if (session.checkOutAt) throw new BusinessError("Bạn đã ra ca buổi này.");
    await salary.setCheckOut(ctx, id, now);
  });
}

/** Q-95 đề xuất 6: Admin sửa chấm công (giảng viên quên bấm), bắt buộc ghi lý do; lưu người sửa và thời điểm. */
export async function adjustAttendance(
  actor: Actor | null,
  sessionId: number | string,
  input: AdjustInput,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "ADMIN");
  const id = sessionIdSchema.parse(sessionId);
  const data = adjustSchema.parse(input);
  await runInTransaction(async (ctx) => {
    await salary.lockSession(ctx, id);
    const session = await salary.findSession(id, ctx);
    if (!session) throw new NotFoundError("Không tìm thấy buổi học.");
    if (session.status === "CANCELLED") throw new BusinessError("Buổi này đã nghỉ.");
    await salary.adjustSession(ctx, id, {
      checkInAt: data.checkInAt,
      checkOutAt: data.checkOutAt,
      adminId: actor.id,
      reason: data.reason,
      now,
    });
  });
}

/** Q-83, Q-95 (a): thêm mức lương theo giờ chung có ngày hiệu lực (không sửa mức cũ để không đổi lương các tháng trước). */
export async function createSalaryConfig(
  actor: Actor | null,
  input: SalaryConfigInput,
  tx?: DbContext,
): Promise<void> {
  assertRole(actor, "ADMIN");
  const data = salaryConfigSchema.parse(input);
  await withTransaction(tx, async (ctx) => {
    if (await salary.configExists(data.effectiveFrom, ctx)) {
      throw new BusinessError("Đã có mức lương hiệu lực từ ngày này.");
    }
    try {
      await salary.createConfig(ctx, actor.id, data.effectiveFrom, data.hourlyRate);
    } catch (error) {
      if (error instanceof DuplicateKeyError)
        throw new BusinessError("Đã có mức lương hiệu lực từ ngày này.");
      throw error;
    }
  });
}

/**
 * US-45, BR-18: tính lương tháng cho mọi giảng viên có buổi dạy trong tháng. Lương = hệ số × (tổng phút dạy ÷ 60) ×
 * lương theo giờ hiệu lực tới cuối tháng, làm tròn xuống. Bảng lương `DRAFT` được tính lại; đã duyệt thì giữ nguyên
 * (US-46). Trả về số bảng lương đã ghi.
 */
export async function calculateSalaries(
  actor: Actor | null,
  month: string,
  now: Date = new Date(),
): Promise<{ written: number; skipped: number }> {
  assertRole(actor, "ADMIN");
  const range = monthRange(monthSchema.parse(month))!;
  if (range.from.getTime() > now.getTime()) throw new BusinessError("Chưa tới tháng này.");
  return runInTransaction(async (ctx) => {
    await salary.lockSalariesOfMonth(ctx, range.firstDay);
    const rate = await salary.findRateOn(range.lastDay, ctx);
    if (rate === null) throw new BusinessError("Chưa có mức lương theo giờ hiệu lực cho tháng này.");
    const sessions = await salary.listSessionsBetween(range.from, range.to, ctx);
    const minutesByTeacher = new Map<number, number>();
    for (const session of sessions) {
      minutesByTeacher.set(
        session.teacherId,
        (minutesByTeacher.get(session.teacherId) ?? 0) + workedMinutes(session).minutes,
      );
    }
    const existing = await salary.listSalaries({ month: range.firstDay }, ctx);
    const locked = new Set(existing.filter((row) => row.status !== "DRAFT").map((row) => row.teacherId));
    const coefficients = await salary.findTeacherCoefficients([...minutesByTeacher.keys()], ctx);
    let written = 0;
    for (const [teacherId, minutes] of minutesByTeacher) {
      if (locked.has(teacherId)) continue;
      const coefficient = coefficients.get(teacherId) ?? 1;
      await salary.upsertDraft(ctx, {
        teacherId,
        adminId: actor.id,
        month: range.firstDay,
        salaryCoefficient: coefficient,
        totalMinutes: minutes,
        hourlyRate: rate,
        totalAmount: salaryAmount(coefficient, minutes, rate),
        now,
      });
      written += 1;
    }
    return { written, skipped: [...minutesByTeacher.keys()].filter((id) => locked.has(id)).length };
  });
}

/** US-46: duyệt (DRAFT → APPROVED) rồi đánh dấu đã trả (APPROVED → PAID). */
export async function advanceSalary(actor: Actor | null, salaryId: number | string): Promise<void> {
  assertRole(actor, "ADMIN");
  const id = salaryIdSchema.parse(salaryId);
  await runInTransaction(async (ctx) => {
    const row = await salary.findSalary(id, ctx);
    if (!row) throw new NotFoundError("Không tìm thấy bảng lương.");
    await salary.lockSalariesOfMonth(ctx, row.month);
    if (row.status === "PAID") throw new BusinessError("Bảng lương đã trả.");
    await salary.setSalaryStatus(ctx, id, row.status === "DRAFT" ? "APPROVED" : "PAID");
  });
}
