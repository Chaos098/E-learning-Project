// @vitest-environment node
// Test tích hợp cho nhóm 1 (06/12): các lỗ hổng dữ liệu B1 → B4, B6, B10, C2 — cần CSDL Docker đang chạy.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import { registerStudent, setUserStatus } from "@/server/accounts/service";
import type { Actor } from "@/server/auth/roles";
import { authenticate } from "@/server/auth/service";
import { updateClass } from "@/server/classes/service";
import { createLesson, deleteLesson } from "@/server/courses/service";
import { cancelEnrollment, createEnrollment, paySimulated } from "@/server/enrollments/service";
import { BusinessError, NotFoundError } from "@/server/errors";
import { completeLesson } from "@/server/learning/service";
import { dateFromToday, TEST_PASSWORD, TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
});

afterAll(async () => {
  await data.cleanup();
});

async function openClass(options: { courseId?: number; maxStudents?: number } = {}) {
  const courseId = options.courseId ?? (await data.course(admin.id, "PUBLISHED")).id;
  return data.klass({
    courseId,
    teacherId: teacher.id,
    adminId: admin.id,
    maxStudents: options.maxStudents ?? 30,
  });
}

/** Học viên đăng ký và trả đủ một lớp (giá gốc 2.000.000 ₫, không có khuyến mãi). */
async function paidStudent(classId: number) {
  const student = await data.user("STUDENT");
  const enrollmentId = await createEnrollment(student, { classIds: [String(classId)], paymentPlan: "FULL" });
  await paySimulated(student, { enrollmentId, expectedAmount: 2_000_000 });
  return student;
}

async function progressOf(studentId: number, classId: number) {
  const detail = await db.studentCourseDetail.findFirstOrThrow({ where: { studentId, classId } });
  return detail.courseProcess.toNumber();
}

describe("B1 (BR-36, Q-94): không xoá bài học đã có học viên học", () => {
  it("bài đã có người hoàn thành thì báo lỗi rõ ràng, bài chưa ai học thì xoá được", async () => {
    const { course, lessonIds } = await data.courseWithLessons(admin.id, 1, 2);
    const klass = await openClass({ courseId: course.id });
    const student = await paidStudent(klass.id);
    await completeLesson(student, { classId: klass.id, lessonId: lessonIds[0]! });

    await expect(deleteLesson(admin, lessonIds[0]!)).rejects.toThrow(/đã có học viên học/);
    await expect(deleteLesson(admin, lessonIds[0]!)).rejects.toBeInstanceOf(BusinessError);
    expect(await db.lesson.count({ where: { id: lessonIds[0]! } })).toBe(1);

    await expect(deleteLesson(admin, lessonIds[1]!)).resolves.toBeUndefined();
    // C2: còn 1 bài và học viên đã học bài đó → 100%
    expect(await progressOf(student.id, klass.id)).toBe(100);
  });
});

describe("C2: tiến độ được tính lại khi Admin thêm hoặc xoá bài học", () => {
  it("thêm bài thì tiến độ giảm, xoá bài chưa ai học thì tiến độ tăng lại", async () => {
    const { course, lessonIds } = await data.courseWithLessons(admin.id, 1, 2);
    const klass = await openClass({ courseId: course.id });
    const student = await paidStudent(klass.id);
    const other = await paidStudent(klass.id);
    await completeLesson(student, { classId: klass.id, lessonId: lessonIds[0]! });
    expect(await progressOf(student.id, klass.id)).toBe(50);

    const lesson = await db.lesson.findUniqueOrThrow({ where: { id: lessonIds[0]! } });
    const added = await createLesson(admin, lesson.sectionId, { title: "Bài thêm" });
    expect(await progressOf(student.id, klass.id)).toBe(33.33);
    expect(await progressOf(other.id, klass.id)).toBe(0);

    await deleteLesson(admin, added.id);
    expect(await progressOf(student.id, klass.id)).toBe(50);
  });
});

describe("B2 (BR-37): sĩ số tối đa không nhỏ hơn số học viên đã cọc hoặc trả đủ", () => {
  it("chặn giảm sĩ số tối đa xuống dưới số đã đăng ký, cho phép bằng đúng số đó", async () => {
    const klass = await openClass();
    await paidStudent(klass.id);
    await paidStudent(klass.id);
    const input = (maxStudents: string) => ({
      teacherId: String(teacher.id),
      name: klass.name,
      tuitionFee: "2000000",
      depositAmount: "500000",
      minStudents: "1",
      maxStudents,
      startDate: dateFromToday(14),
      endDate: dateFromToday(70),
    });
    await expect(updateClass(admin, klass.id, input("1"))).rejects.toThrow(/đã có 2 học viên/);
    expect((await db.class.findUniqueOrThrow({ where: { id: klass.id } })).maxStudents).toBe(30);
    await expect(updateClass(admin, klass.id, input("2"))).resolves.toMatchObject({ maxStudents: 2 });
  });
});

describe("B3 (BR-34): không thanh toán đơn của môn đã ngừng", () => {
  it("môn chuyển sang Ngừng sau khi tạo đơn thì thanh toán bị từ chối, đơn vẫn chờ thanh toán", async () => {
    const course = await data.course(admin.id, "PUBLISHED");
    const klass = await openClass({ courseId: course.id });
    const student = await data.user("STUDENT");
    const enrollmentId = await createEnrollment(student, {
      classIds: [String(klass.id)],
      paymentPlan: "FULL",
    });
    await db.course.update({ where: { id: course.id }, data: { status: "ARCHIVED" } });

    await expect(paySimulated(student, { enrollmentId, expectedAmount: 2_000_000 })).rejects.toThrow(
      /không còn mở đăng ký/,
    );
    const order = await db.enrollment.findUniqueOrThrow({ where: { id: enrollmentId } });
    expect(order.status).toBe("PENDING_PAYMENT");
    expect(await db.payment.count({ where: { enrollmentId } })).toBe(0);
  });
});

describe("B4 (US-20): huỷ đơn chưa thanh toán", () => {
  it("huỷ đơn chờ thanh toán: đơn và các dòng chuyển Đã huỷ, đăng ký lại được chính lớp đó", async () => {
    const klass = await openClass();
    const student = await data.user("STUDENT");
    const enrollmentId = await createEnrollment(student, {
      classIds: [String(klass.id)],
      paymentPlan: "FULL",
    });
    // Đang có đơn chờ thì không tạo đơn thứ hai cho cùng lớp (BR-21)
    await expect(
      createEnrollment(student, { classIds: [String(klass.id)], paymentPlan: "FULL" }),
    ).rejects.toThrow(/đã đăng ký/);

    await cancelEnrollment(student, enrollmentId);
    const order = await db.enrollment.findUniqueOrThrow({
      where: { id: enrollmentId },
      include: { details: true },
    });
    expect(order.status).toBe("CANCELLED");
    expect(order.details.every((detail) => detail.status === "CANCELLED")).toBe(true);
    await expect(cancelEnrollment(student, enrollmentId)).rejects.toThrow(/chưa thanh toán/);

    const again = await createEnrollment(student, { classIds: [String(klass.id)], paymentPlan: "FULL" });
    expect(again).not.toBe(enrollmentId);
  });

  it("không huỷ được đơn đã thanh toán hoặc đơn của người khác", async () => {
    const klass = await openClass();
    const student = await data.user("STUDENT");
    const stranger = await data.user("STUDENT");
    const enrollmentId = await createEnrollment(student, {
      classIds: [String(klass.id)],
      paymentPlan: "DEPOSIT",
    });
    await expect(cancelEnrollment(stranger, enrollmentId)).rejects.toBeInstanceOf(NotFoundError);
    await paySimulated(student, { enrollmentId, expectedAmount: 500_000 });
    await expect(cancelEnrollment(student, enrollmentId)).rejects.toThrow(/chưa thanh toán/);
    expect((await db.enrollment.findUniqueOrThrow({ where: { id: enrollmentId } })).status).toBe("DEPOSITED");
  });
});

describe("B6 (BR-38): không khoá giảng viên đang dạy lớp chưa kết thúc", () => {
  it("báo tên lớp cần đổi giảng viên; lớp đã kết thúc thì khoá được", async () => {
    const busy = await data.user("TEACHER");
    const course = await data.course(admin.id, "PUBLISHED");
    const klass = await data.klass({ courseId: course.id, teacherId: busy.id, adminId: admin.id });
    await expect(setUserStatus(admin, { userId: busy.id, status: "LOCKED" })).rejects.toThrow(
      new RegExp(`đang dạy lớp ${klass.name}`),
    );
    await db.class.update({ where: { id: klass.id }, data: { status: "FINISHED" } });
    await expect(setUserStatus(admin, { userId: busy.id, status: "LOCKED" })).resolves.toMatchObject({
      status: "LOCKED",
    });
  });
});

describe("B10 (BR-39): email không phân biệt hoa / thường", () => {
  it("lưu chữ thường, chặn trùng khác hoa / thường cả ở ứng dụng và CSDL, đăng nhập được bằng chữ hoa", async () => {
    const email = data.email("hoathuong");
    const created = await registerStudent({
      name: "Hoa Thường",
      email: email.toUpperCase(),
      password: TEST_PASSWORD,
      confirmPassword: TEST_PASSWORD,
    });
    expect(created.email).toBe(email);
    await expect(
      registerStudent({ name: "Trùng", email, password: TEST_PASSWORD, confirmPassword: TEST_PASSWORD }),
    ).rejects.toThrow(/đã được dùng/);
    // Ghi thẳng CSDL (như script hoặc nạp file) cũng bị chỉ mục lower(email) chặn
    await expect(
      db.user.create({ data: { email: email.toUpperCase(), name: "X", hashedPwd: "x", role: "STUDENT" } }),
    ).rejects.toThrow();
    const result = await authenticate(email.toUpperCase(), TEST_PASSWORD);
    expect(result.status).toBe("ok");
  });
});
