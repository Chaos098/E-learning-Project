// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// US-45 → US-47; BR-18, BR-20, BR-25; Q-83, Q-95; G-13; AT-08.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import { toDateInputValue, toDateTimeInputValue } from "@/lib/format";
import type { Actor } from "@/server/auth/roles";
import { changeTeacher } from "@/server/classes/service";
import { BusinessError, ForbiddenError, NotFoundError } from "@/server/errors";
import { financeReport } from "@/server/reports/queries";
import {
  adminClassSchedule,
  adminSalaryOverview,
  teacherSalaries,
  teacherSessions,
} from "@/server/salary/queries";
import {
  adjustAttendance,
  advanceSalary,
  calculateSalaries,
  checkIn,
  checkOut,
  createSalaryConfig,
  setClassSchedule,
  setSessionCancelled,
} from "@/server/salary/service";
import { salaryAmount } from "@/server/shared/payroll";
import { TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let other: Actor;
let classId: number;
const T0 = new Date();
const minutesAfter = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60_000);

type Session = { id: number; startsAt: Date; endsAt: Date };
let sessions: Session[];
let monthKey: string;
let monthSessions: Session[];

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER", { coefficient: "1.50" });
  other = await data.user("TEACHER");
  const course = await data.course(admin.id, "PUBLISHED");
  classId = (
    await data.klass({
      courseId: course.id,
      teacherId: teacher.id,
      adminId: admin.id,
      startInDays: 10,
      endInDays: 40,
    })
  ).id;
});

afterAll(async () => {
  await data.cleanup();
});

describe("US-45, Q-95 đề xuất 1: lịch học sinh buổi học", () => {
  it("kiểm tra buổi trong tuần, giờ bắt đầu < giờ kết thúc; chỉ Admin đặt lịch", async () => {
    await expect(
      setClassSchedule(admin, classId, { weekdays: [], startTime: "18:00", endTime: "20:00" }, T0),
    ).rejects.toThrow("ít nhất một buổi");
    await expect(
      setClassSchedule(admin, classId, { weekdays: ["2"], startTime: "20:00", endTime: "18:00" }, T0),
    ).rejects.toThrow("Giờ kết thúc phải sau giờ bắt đầu.");
    await expect(
      setClassSchedule(teacher, classId, { weekdays: ["2"], startTime: "18:00", endTime: "20:00" }, T0),
    ).rejects.toThrow(ForbiddenError);
  });

  it("sinh buổi từ ngày khai giảng tới ngày kết thúc; đặt lại lịch thay các buổi chưa chấm công", async () => {
    const first = await setClassSchedule(
      admin,
      classId,
      { weekdays: ["2", "4", "6"], startTime: "18:00", endTime: "20:00" },
      T0,
    );
    expect(first).toBeGreaterThanOrEqual(12);
    const created = await setClassSchedule(
      admin,
      classId,
      { weekdays: ["2", "3", "4", "5", "6", "7", "8"], startTime: "18:00", endTime: "20:00" },
      T0,
    );
    expect(created).toBe(31);
    const schedule = await adminClassSchedule(admin, classId);
    expect(schedule.sessions).toHaveLength(31);
    expect(schedule.sessions.every((s) => s.teacherId === teacher.id && s.minutes === 0)).toBe(true);
    sessions = schedule.sessions;
    monthKey = toDateInputValue(new Date(sessions[0]!.startsAt.getTime() + 7 * 3_600_000)).slice(0, 7);
    monthSessions = sessions.filter(
      (s) => toDateInputValue(new Date(s.startsAt.getTime() + 7 * 3_600_000)).slice(0, 7) === monthKey,
    );
    expect(monthSessions.length).toBeGreaterThanOrEqual(1);
  });
});

describe("Q-95 (b): giảng viên tự chấm công", () => {
  it("vào ca từ 15 phút trước giờ bắt đầu tới hết giờ; chỉ giảng viên của buổi; không vào ca 2 lần", async () => {
    const s = sessions[0]!;
    await expect(checkIn(other, s.id, s.startsAt)).rejects.toThrow(NotFoundError);
    await expect(checkIn(teacher, s.id, minutesAfter(s.startsAt, -16))).rejects.toThrow("15 phút trước");
    await expect(checkIn(teacher, s.id, s.endsAt)).rejects.toThrow("đã kết thúc");
    await expect(checkOut(teacher, s.id, s.startsAt)).rejects.toThrow("chưa vào ca");
    await checkIn(teacher, s.id, minutesAfter(s.startsAt, 5));
    await expect(checkIn(teacher, s.id, minutesAfter(s.startsAt, 6))).rejects.toThrow("đã vào ca");
    const view = await teacherSessions(teacher, minutesAfter(s.startsAt, 10));
    const card = [...view.today, ...view.open].find((item) => item.id === s.id)!;
    expect(card).toMatchObject({ canCheckIn: false, canCheckOut: true });
    await checkOut(teacher, s.id, s.endsAt);
    await expect(checkOut(teacher, s.id, s.endsAt)).rejects.toThrow("đã ra ca");
  });

  it("buổi nghỉ không chấm công được; buổi đã chấm công không cho nghỉ", async () => {
    await expect(setSessionCancelled(admin, sessions[0]!.id, true)).rejects.toThrow(BusinessError);
    const last = sessions[sessions.length - 1]!;
    await setSessionCancelled(admin, last.id, true);
    await expect(checkIn(teacher, last.id, last.startsAt)).rejects.toThrow("đã nghỉ");
  });
});

describe("US-45, BR-18: tính lương tháng", () => {
  beforeAll(async () => {
    // Buổi 2 (nếu cùng tháng): vào sớm, về muộn → không cộng. Buổi 3: quên ra ca → tạm tính, đánh dấu.
    const [, second, third] = monthSessions;
    if (second) {
      await checkIn(teacher, second.id, minutesAfter(second.startsAt, -10));
      await checkOut(teacher, second.id, minutesAfter(second.endsAt, 30));
    }
    if (third) await checkIn(teacher, third.id, third.startsAt);
    await createSalaryConfig(admin, { effectiveFrom: `${monthKey}-01`, hourlyRate: "150.000" });
  });

  const expectedMinutes = () => 115 + (monthSessions[1] ? 120 : 0) + (monthSessions[2] ? 120 : 0);

  it("không trùng ngày hiệu lực; chưa tới tháng thì không tính", async () => {
    await expect(
      createSalaryConfig(admin, { effectiveFrom: `${monthKey}-01`, hourlyRate: "1" }),
    ).rejects.toThrow("Đã có mức lương");
    await expect(calculateSalaries(admin, "2099-01", T0)).rejects.toThrow("Chưa tới tháng này.");
  });

  it("lương = hệ số × giờ dạy × lương theo giờ; quên ra ca được liệt kê để xem lại (G-13)", async () => {
    const later = minutesAfter(sessions[sessions.length - 1]!.endsAt, 60);
    await calculateSalaries(admin, monthKey, later);
    const overview = await adminSalaryOverview(admin, monthKey);
    const row = overview.salaries.find((item) => item.teacherId === teacher.id)!;
    expect(row).toMatchObject({
      status: "DRAFT",
      salaryCoefficient: 1.5,
      totalMinutes: expectedMinutes(),
      hourlyRate: 150_000,
      totalAmount: salaryAmount(1.5, expectedMinutes(), 150_000),
    });
    if (monthSessions[2])
      expect(overview.flaggedSessions.some((s) => s.id === monthSessions[2]!.id)).toBe(true);
  });

  it("Admin sửa chấm công phải ghi lý do; tính lại bảng lương DRAFT theo chấm công mới", async () => {
    const third = monthSessions[2];
    if (!third) return;
    await expect(
      adjustAttendance(admin, third.id, {
        checkInAt: toDateTimeInputValue(third.startsAt),
        checkOutAt: "",
        reason: "",
      }),
    ).rejects.toThrow("lý do");
    await adjustAttendance(admin, third.id, {
      checkInAt: toDateTimeInputValue(third.startsAt),
      checkOutAt: toDateTimeInputValue(minutesAfter(third.startsAt, 60)),
      reason: "Giảng viên quên bấm Ra ca",
    });
    const row = await db.classSession.findUniqueOrThrow({ where: { id: third.id } });
    expect(row).toMatchObject({ adjustedBy: admin.id, adjustReason: "Giảng viên quên bấm Ra ca" });
    await calculateSalaries(admin, monthKey, minutesAfter(sessions[sessions.length - 1]!.endsAt, 60));
    const overview = await adminSalaryOverview(admin, monthKey);
    expect(overview.salaries.find((item) => item.teacherId === teacher.id)!.totalMinutes).toBe(
      expectedMinutes() - 60,
    );
  });

  it("US-46, US-47: duyệt rồi trả; đã duyệt thì không tính lại; giảng viên chỉ thấy bảng lương của mình", async () => {
    const overview = await adminSalaryOverview(admin, monthKey);
    const row = overview.salaries.find((item) => item.teacherId === teacher.id)!;
    expect(await teacherSalaries(teacher)).toHaveLength(0);
    await advanceSalary(admin, row.id);
    const result = await calculateSalaries(
      admin,
      monthKey,
      minutesAfter(sessions[sessions.length - 1]!.endsAt, 60),
    );
    expect(result.skipped).toBeGreaterThanOrEqual(1);
    expect((await teacherSalaries(teacher)).map((item) => item.status)).toEqual(["APPROVED"]);
    expect(await teacherSalaries(other)).toHaveLength(0);
    await advanceSalary(admin, row.id);
    await expect(advanceSalary(admin, row.id)).rejects.toThrow("đã trả");
    await expect(advanceSalary(teacher, row.id)).rejects.toThrow(ForbiddenError);
    // G-9: lương đã trả vào cột "Lương đã trả" của thống kê tháng.
    const report = await financeReport(admin, { view: "year", year: monthKey.slice(0, 4), quarter: "1" });
    const monthRow = report.months[Number(monthKey.slice(5)) - 1]!;
    expect(monthRow.salary).toBeGreaterThanOrEqual(row.totalAmount);
  });
});

describe("Đổi giảng viên lớp", () => {
  it("các buổi tương lai chưa chấm công chuyển sang giảng viên mới; buổi đã chấm công giữ người dạy cũ", async () => {
    await changeTeacher(admin, { classId, teacherId: other.id });
    const schedule = await adminClassSchedule(admin, classId);
    const checked = schedule.sessions.filter((s) => s.checkInAt !== null);
    const free = schedule.sessions.filter((s) => s.checkInAt === null);
    expect(checked.every((s) => s.teacherId === teacher.id)).toBe(true);
    expect(free.every((s) => s.teacherId === other.id)).toBe(true);
  });
});
