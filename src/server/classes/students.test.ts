// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// TD-09, BR-08, US-13: sĩ số lớp tính theo học viên đã cọc / trả đủ; giảng viên thấy danh sách học viên của lớp mình.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import type { Actor } from "@/server/auth/roles";
import { adminGetClass, teacherGetClass } from "@/server/classes/queries";
import { studentGetOrder } from "@/server/enrollments/queries";
import { createEnrollment, paySimulated } from "@/server/enrollments/service";
import { NotFoundError } from "@/server/errors";
import { TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let otherTeacher: Actor;
let classId: number;
let full: Actor;
let deposited: Actor;
let pending: Actor;
let cancelled: Actor;

async function join(name: string, pay: "FULL" | "DEPOSIT" | "NONE") {
  const student = await data.user("STUDENT");
  await db.user.update({ where: { id: student.id }, data: { name } });
  const enrollmentId = await createEnrollment(student, {
    classIds: [String(classId)],
    paymentPlan: pay === "NONE" ? "FULL" : pay,
  });
  if (pay !== "NONE") {
    const view = await studentGetOrder(student, enrollmentId);
    await paySimulated(student, { enrollmentId, expectedAmount: view.amountDue });
  }
  return { ...student, name, enrollmentId };
}

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
  otherTeacher = await data.user("TEACHER");
  const course = await data.course(admin.id, "PUBLISHED");
  classId = (await data.klass({ courseId: course.id, teacherId: teacher.id, adminId: admin.id })).id;
  full = await join(`An ${data.tag}`, "FULL");
  deposited = await join(`Bình ${data.tag}`, "DEPOSIT");
  pending = await join(`Chi ${data.tag}`, "NONE");
  const dropped = await join(`Dũng ${data.tag}`, "NONE");
  cancelled = dropped;
  await db.studentCourseDetail.updateMany({
    where: { enrollmentId: dropped.enrollmentId },
    data: { status: "CANCELLED" },
  });
});

afterAll(async () => {
  await data.cleanup();
});

describe("TD-09, BR-08: sĩ số lớp", () => {
  it("chỉ đếm học viên đã cọc hoặc trả đủ, không đếm đơn chưa thanh toán hay đã huỷ", async () => {
    expect((await adminGetClass(admin, classId)).studentCount).toBe(2);
    expect((await teacherGetClass(teacher, classId)).studentCount).toBe(2);
  });
});

describe("US-13 (TD-09): giảng viên xem học viên của lớp", () => {
  it("danh sách gồm tên, email, trạng thái học và thanh toán; không có dòng đã huỷ", async () => {
    const detail = await teacherGetClass(teacher, classId);
    expect(detail.students).toEqual([
      {
        id: full.id,
        name: full.name,
        email: full.email,
        enrollmentStatus: "Đang học",
        paymentStatus: "Đã trả đủ",
      },
      {
        id: deposited.id,
        name: deposited.name,
        email: deposited.email,
        enrollmentStatus: "Đang học",
        paymentStatus: "Đã đặt cọc",
      },
      {
        id: pending.id,
        name: pending.name,
        email: pending.email,
        enrollmentStatus: "Chờ thanh toán",
        paymentStatus: "Chờ thanh toán",
      },
    ]);
    expect(detail.students.some((s) => s.id === cancelled.id)).toBe(false);
  });

  it("BR-20: giảng viên khác không xem được lớp và danh sách học viên", async () => {
    await expect(teacherGetClass(otherTeacher, classId)).rejects.toThrow(NotFoundError);
  });
});
