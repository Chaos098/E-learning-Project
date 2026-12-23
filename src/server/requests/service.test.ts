// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// Sprint 6: US-14, US-15 (đề xuất không dạy), US-04 (hồ sơ, đổi mật khẩu), US-25, US-39 (bảng điểm),
// US-32 (xem trước đề), US-22 (theo dõi giao dịch), US-48, US-49 (tổng quan).
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { myProfile } from "@/server/accounts/queries";
import { changeMyPassword, updateMyName } from "@/server/accounts/service";
import type { Actor } from "@/server/auth/roles";
import { adminOverview, teacherGradebook, teacherOverview } from "@/server/classes/queries";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { previewExam } from "@/server/exams/queries";
import { adminListPayments } from "@/server/reports/queries";
import { adminDeclineRequests, teacherDeclineRequests } from "@/server/requests/queries";
import { requestDecline, reviewDecline } from "@/server/requests/service";
import { TEST_PASSWORD, TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let other: Actor;
let student: Actor;
let classId: number;

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER", { coefficient: "1.80" });
  other = await data.user("TEACHER");
  student = await data.user("STUDENT");
  const course = await data.course(admin.id, "PUBLISHED");
  classId = (
    await data.klass({
      courseId: course.id,
      teacherId: teacher.id,
      adminId: admin.id,
      startInDays: -5,
      status: "ONGOING",
    })
  ).id;
  await data.exam(classId, admin.id);
});

afterAll(async () => {
  await data.cleanup();
});

describe("US-14, US-15: đề xuất không dạy lớp", () => {
  it("lý do bắt buộc; chỉ giảng viên của lớp; mỗi lớp chỉ 1 đề xuất đang chờ", async () => {
    await expect(requestDecline(teacher, classId, { reason: "ngắn" })).rejects.toThrow("tối thiểu 10 ký tự");
    await expect(
      requestDecline(other, classId, { reason: "Tôi bận việc gia đình dài ngày" }),
    ).rejects.toThrow(NotFoundError);
    await requestDecline(teacher, classId, { reason: "Tôi bận việc gia đình dài ngày" });
    await expect(requestDecline(teacher, classId, { reason: "Gửi lần hai cho chắc chắn" })).rejects.toThrow(
      "đang chờ",
    );
    const pending = await adminDeclineRequests(admin, "PENDING");
    expect(pending.some((row) => row.classId === classId && row.teacherId === teacher.id)).toBe(true);
  });

  it("từ chối thì giảng viên tiếp tục dạy và thấy kết quả; gửi lại được", async () => {
    const request = (await teacherDeclineRequests(teacher, classId))[0]!;
    await reviewDecline(admin, request.id, { decision: "REJECTED" });
    expect((await db.class.findUniqueOrThrow({ where: { id: classId } })).teacherId).toBe(teacher.id);
    const mine = await teacherDeclineRequests(teacher, classId);
    expect(mine[0]).toMatchObject({ status: "REJECTED", adminName: admin.name });
    await expect(reviewDecline(admin, request.id, { decision: "REJECTED" })).rejects.toThrow("đã được xử lý");
  });

  it("duyệt thì phải chọn giảng viên khác; lớp chuyển sang giảng viên mới trong cùng transaction", async () => {
    await requestDecline(teacher, classId, { reason: "Lịch dạy trùng với lớp khác" });
    const request = (await teacherDeclineRequests(teacher, classId)).find((row) => row.status === "PENDING")!;
    await expect(reviewDecline(admin, request.id, { decision: "APPROVED" })).rejects.toThrow(
      "chọn giảng viên khác",
    );
    await expect(
      reviewDecline(admin, request.id, { decision: "APPROVED", newTeacherId: String(teacher.id) }),
    ).rejects.toThrow("khác người đề xuất");
    await expect(reviewDecline(teacher, request.id, { decision: "REJECTED" })).rejects.toThrow(
      ForbiddenError,
    );
    await reviewDecline(admin, request.id, { decision: "APPROVED", newTeacherId: String(other.id) });
    expect((await db.class.findUniqueOrThrow({ where: { id: classId } })).teacherId).toBe(other.id);
    const row = await db.classDeclineRequest.findUniqueOrThrow({ where: { id: request.id } });
    expect(row).toMatchObject({ status: "APPROVED", adminId: admin.id });
    // Lớp đã giao cho người khác: giảng viên cũ không gửi đề xuất được nữa.
    await expect(requestDecline(teacher, classId, { reason: "Không còn là lớp của tôi" })).rejects.toThrow(
      NotFoundError,
    );
  });
});

describe("US-04: hồ sơ cá nhân, đổi mật khẩu", () => {
  it("sửa tên; giảng viên thấy hệ số lương", async () => {
    await updateMyName(teacher, { name: "Giảng viên đổi tên" });
    expect(await myProfile(teacher)).toMatchObject({
      name: "Giảng viên đổi tên",
      salaryCoefficient: 1.8,
      role: "TEACHER",
    });
    expect((await myProfile(student)).salaryCoefficient).toBeNull();
    await expect(myProfile(null)).rejects.toThrow(ForbiddenError);
  });

  it("đổi mật khẩu phải đúng mật khẩu cũ, nhập lại khớp, khác mật khẩu cũ", async () => {
    await expect(
      changeMyPassword(student, {
        currentPassword: "sai-mat-khau",
        newPassword: "matkhau-moi-1",
        confirmPassword: "matkhau-moi-1",
      }),
    ).rejects.toThrow("Mật khẩu hiện tại không đúng.");
    await expect(
      changeMyPassword(student, {
        currentPassword: TEST_PASSWORD,
        newPassword: "matkhau-moi-1",
        confirmPassword: "khac",
      }),
    ).rejects.toThrow("không khớp");
    await expect(
      changeMyPassword(student, {
        currentPassword: TEST_PASSWORD,
        newPassword: TEST_PASSWORD,
        confirmPassword: TEST_PASSWORD,
      }),
    ).rejects.toThrow("phải khác");
    await changeMyPassword(student, {
      currentPassword: TEST_PASSWORD,
      newPassword: "matkhau-moi-1",
      confirmPassword: "matkhau-moi-1",
    });
    const user = await db.user.findUniqueOrThrow({ where: { id: student.id } });
    expect(await verifyPassword("matkhau-moi-1", user.hashedPwd)).toBe(true);
    expect(user.hashedPwd).not.toBe("matkhau-moi-1");
  });
});

describe("US-25, US-39, US-32, US-22, US-48, US-49", () => {
  it("bảng điểm lớp: chỉ giảng viên đứng lớp; sắp xếp theo tiến độ", async () => {
    const s1 = await data.user("STUDENT");
    const s2 = await data.user("STUDENT");
    const d1 = await data.seat(s1.id, classId);
    const d2 = await data.seat(s2.id, classId);
    await db.studentCourseDetail.update({
      where: { id: d1.id },
      data: { courseProcess: 20, middleExamPoint: 7 },
    });
    await db.studentCourseDetail.update({
      where: { id: d2.id },
      data: { courseProcess: 80, lastExamPoint: 9 },
    });
    const book = await teacherGradebook(other, classId, "progress");
    expect(book.rows.map((row) => row.studentId)).toEqual([s2.id, s1.id]);
    expect(book.rows[1]).toMatchObject({ middleExamPoint: 7, lastExamPoint: null, courseProcess: 20 });
    await expect(teacherGradebook(teacher, classId)).rejects.toThrow(NotFoundError);
  });

  it("xem trước đề: Admin và giảng viên đứng lớp; học viên không gọi được", async () => {
    expect((await previewExam(admin, classId)).questions).toEqual([]);
    expect((await previewExam(other, classId)).classId).toBe(classId);
    await expect(previewExam(teacher, classId)).rejects.toThrow(NotFoundError);
    await expect(previewExam(student, classId)).rejects.toThrow(ForbiddenError);
  });

  it("theo dõi giao dịch: lọc theo loại và trạng thái", async () => {
    const enrollment = await db.enrollment.create({
      data: {
        studentId: student.id,
        tuition: 1_000_000,
        deposit: 0,
        status: "PAID",
        originalTotal: 1_000_000,
      },
    });
    await db.payment.createMany({
      data: [
        {
          enrollmentId: enrollment.id,
          amount: 1_000_000,
          paymentType: "FULL",
          method: "SIMULATED",
          status: "SUCCEEDED",
          paidAt: new Date(),
        },
        {
          enrollmentId: enrollment.id,
          amount: 300_000,
          paymentType: "REFUND",
          method: "SIMULATED",
          status: "SUCCEEDED",
          paidAt: new Date(),
        },
      ],
    });
    const refunds = await adminListPayments(admin, {
      status: "SUCCEEDED",
      type: "REFUND",
      from: null,
      to: null,
    });
    expect(refunds.every((row) => row.paymentType === "REFUND")).toBe(true);
    expect(refunds.some((row) => row.enrollmentId === enrollment.id && row.amount === 300_000)).toBe(true);
    await expect(
      adminListPayments(teacher, { status: null, type: null, from: null, to: null }),
    ).rejects.toThrow(ForbiddenError);
  });

  it("tổng quan Admin và giảng viên", async () => {
    const stats = await adminOverview(admin);
    expect(stats.enrollments).toBeGreaterThanOrEqual(1);
    expect(stats.collectedNet).toBeGreaterThanOrEqual(700_000);
    const mine = await teacherOverview(other);
    expect(mine).toMatchObject({ activeClasses: 1, students: 2, pendingExamAnswers: 0 });
  });
});
