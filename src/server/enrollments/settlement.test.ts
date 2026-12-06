// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// US-16 (FR-3.6 → FR-3.8), BR-08, G-4, G-5, G-6, AT-04: chốt sĩ số tại ngày khai giảng, huỷ lớp hoàn tiền, kết thúc lớp.
// settleClasses chạy trên toàn CSDL (kể cả dữ liệu mẫu) nên chỉ khẳng định trên dữ liệu do test này tạo,
// và luôn dùng giờ thật để không chốt sớm các lớp của dữ liệu mẫu.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import type { Actor } from "@/server/auth/roles";
import { studentGetOrder } from "@/server/enrollments/queries";
import { createEnrollment, paySimulated, settleClasses } from "@/server/enrollments/service";
import { ForbiddenError } from "@/server/errors";
import { studentClassContent } from "@/server/learning/queries";
import { dateOnly, hoursFrom, TestData, type TestClassOptions } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let courseId: number;

async function newClass(options: Partial<TestClassOptions> = {}) {
  return data.klass({ courseId, teacherId: teacher.id, adminId: admin.id, ...options });
}

function enroll(student: Actor, classIds: number[], plan: "FULL" | "DEPOSIT") {
  return createEnrollment(student, { classIds: classIds.map(String), paymentPlan: plan });
}

async function payDue(student: Actor, enrollmentId: number) {
  const view = await studentGetOrder(student, enrollmentId);
  return paySimulated(student, { enrollmentId, expectedAmount: view.amountDue });
}

/** Đăng ký rồi trả ngay: "FULL" trả đủ, "DEPOSIT" chỉ cọc, "DEPOSIT+REST" cọc rồi trả nốt. */
async function buyer(classIds: number[], how: "FULL" | "DEPOSIT" | "DEPOSIT+REST" | "UNPAID") {
  const student = await data.user("STUDENT");
  const id = await enroll(student, classIds, how === "FULL" ? "FULL" : "DEPOSIT");
  if (how !== "UNPAID") await payDue(student, id);
  if (how === "DEPOSIT+REST") await payDue(student, id);
  return { student, enrollmentId: id };
}

/** Dời lớp tới ngày khai giảng (ghi thẳng CSDL, bỏ qua BR-35) để chốt sĩ số. */
async function reachStartDate(classId: number, startInDays = 0) {
  await db.class.update({
    where: { id: classId },
    data: { startDate: dateOnly(startInDays), endDate: dateOnly(startInDays + 60) },
  });
}

async function refundsOf(enrollmentId: number) {
  return db.payment.findMany({ where: { enrollmentId, paymentType: "REFUND" }, orderBy: { id: "asc" } });
}

async function classStatus(classId: number) {
  return (await db.class.findUniqueOrThrow({ where: { id: classId } })).status;
}

async function detailOf(enrollmentId: number, classId: number) {
  return db.studentCourseDetail.findFirstOrThrow({ where: { enrollmentId, classId } });
}

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
  courseId = (await data.course(admin.id, "PUBLISHED")).id;
});

afterAll(async () => {
  await data.cleanup();
});

describe("US-16, G-5: tới ngày khai giảng, lớp đủ sĩ số tối thiểu thì mở", () => {
  it("đủ min_students học viên đã cọc / trả đủ → ONGOING; dòng chưa thanh toán bị huỷ; không hoàn tiền", async () => {
    const klass = await newClass({ minStudents: 2 });
    const paidFull = await buyer([klass.id], "FULL");
    const deposited = await buyer([klass.id], "DEPOSIT");
    const unpaid = await buyer([klass.id], "UNPAID");
    await reachStartDate(klass.id);

    const result = await settleClasses();
    expect(await classStatus(klass.id)).toBe("ONGOING");
    expect(result.cancelled).not.toContain(klass.id);

    expect((await detailOf(paidFull.enrollmentId, klass.id)).status).toBe("STUDYING");
    expect((await detailOf(deposited.enrollmentId, klass.id)).status).toBe("STUDYING");
    expect((await detailOf(unpaid.enrollmentId, klass.id)).status).toBe("CANCELLED");
    // đơn chưa thanh toán không còn lớp nào → huỷ đơn
    expect((await db.enrollment.findUniqueOrThrow({ where: { id: unpaid.enrollmentId } })).status).toBe(
      "CANCELLED",
    );
    for (const { enrollmentId } of [paidFull, deposited, unpaid]) {
      expect(await refundsOf(enrollmentId)).toEqual([]);
    }
  });

  it("đúng bằng sĩ số tối thiểu là đủ (biên)", async () => {
    const klass = await newClass({ minStudents: 1 });
    await buyer([klass.id], "DEPOSIT");
    await reachStartDate(klass.id);
    await settleClasses();
    expect(await classStatus(klass.id)).toBe("ONGOING");
  });

  it("học viên chưa thanh toán không được tính vào sĩ số tối thiểu (BR-08)", async () => {
    const klass = await newClass({ minStudents: 2 });
    await buyer([klass.id], "FULL");
    await buyer([klass.id], "UNPAID");
    await reachStartDate(klass.id);
    await settleClasses();
    expect(await classStatus(klass.id)).toBe("CANCELLED");
  });

  it("lớp chưa tới ngày khai giảng thì giữ UPCOMING (biên: ngày mai)", async () => {
    const klass = await newClass({ minStudents: 5 });
    await buyer([klass.id], "FULL");
    await reachStartDate(klass.id, 1);
    await settleClasses();
    expect(await classStatus(klass.id)).toBe("UPCOMING");
  });

  it("đơn chưa thanh toán còn lớp khác thì chỉ bỏ lớp đã khai giảng, tổng tiền tính lại", async () => {
    const opening = await newClass({ minStudents: 1, tuitionFee: 2_000_000 });
    const later = await newClass({ tuitionFee: 3_000_000, depositAmount: 1_000_000 });
    await buyer([opening.id], "FULL");
    const unpaid = await buyer([opening.id, later.id], "UNPAID");
    await reachStartDate(opening.id);
    await settleClasses();

    const order = await db.enrollment.findUniqueOrThrow({ where: { id: unpaid.enrollmentId } });
    expect(order).toMatchObject({
      status: "PENDING_PAYMENT",
      originalTotal: 3_000_000,
      tuition: 3_000_000,
      deposit: 1_000_000,
    });
    const view = await studentGetOrder(unpaid.student, unpaid.enrollmentId);
    expect(view.amountDue).toBe(1_000_000);
    expect(
      await paySimulated(unpaid.student, { enrollmentId: unpaid.enrollmentId, expectedAmount: 1_000_000 }),
    ).toMatchObject({ status: "DEPOSITED" });
  });
});

describe("US-16, FR-3.7, G-6: lớp thiếu sĩ số bị huỷ và hoàn tiền", () => {
  it("AT-04: hoàn đúng số đã trả cho lớp — cọc nếu mới cọc, giá sau giảm nếu đã trả đủ, học phí nếu cọc rồi trả nốt", async () => {
    const promoCourse = await data.course(admin.id, "PUBLISHED");
    const now = new Date();
    await data.promotion(admin.id, {
      courseIds: [promoCourse.id],
      startAt: hoursFrom(now, -1),
      endAt: hoursFrom(now, 24),
    });
    const klass = await data.klass({
      courseId: promoCourse.id,
      teacherId: teacher.id,
      adminId: admin.id,
      minStudents: 10,
      tuitionFee: 2_000_000,
      depositAmount: 500_000,
    });
    const discounted = await buyer([klass.id], "FULL"); // trả 1.600.000 sau giảm 20%
    const deposited = await buyer([klass.id], "DEPOSIT"); // trả 500.000
    const paidInTwo = await buyer([klass.id], "DEPOSIT+REST"); // trả 2.000.000
    const unpaid = await buyer([klass.id], "UNPAID");
    await reachStartDate(klass.id);

    const result = await settleClasses();
    expect(await classStatus(klass.id)).toBe("CANCELLED");
    expect(result.cancelled).toContain(klass.id);

    const expectRefund = async (enrollmentId: number, amount: number) => {
      const refunds = await refundsOf(enrollmentId);
      expect(refunds).toHaveLength(1);
      expect(refunds[0]).toMatchObject({ amount, status: "SUCCEEDED", method: "SIMULATED" });
      expect(refunds[0]!.transactionCode).toBeTruthy();
      expect(refunds[0]!.paidAt).not.toBeNull();
    };
    await expectRefund(discounted.enrollmentId, 1_600_000);
    await expectRefund(deposited.enrollmentId, 500_000);
    await expectRefund(paidInTwo.enrollmentId, 2_000_000);
    expect(await refundsOf(unpaid.enrollmentId)).toEqual([]);

    // mọi dòng của lớp bị huỷ; đơn không còn lớp nào thì huỷ
    expect(
      await db.studentCourseDetail.count({ where: { classId: klass.id, status: { not: "CANCELLED" } } }),
    ).toBe(0);
    for (const { enrollmentId } of [discounted, deposited, paidInTwo, unpaid]) {
      expect((await db.enrollment.findUniqueOrThrow({ where: { id: enrollmentId } })).status).toBe(
        "CANCELLED",
      );
    }
  });

  it("BR-10: lớp bị huỷ thì học viên không còn quyền vào lớp", async () => {
    const klass = await newClass({ minStudents: 3 });
    const { student } = await buyer([klass.id], "FULL");
    await expect(studentClassContent(student, klass.id)).resolves.toBeDefined();
    await reachStartDate(klass.id);
    await settleClasses();
    await expect(studentClassContent(student, klass.id)).rejects.toThrow(ForbiddenError);
  });

  it("G-4: đơn trả đủ nhiều lớp chỉ hoàn phần của lớp bị huỷ, các lớp khác giữ nguyên", async () => {
    const cancelled = await newClass({ minStudents: 5, tuitionFee: 2_000_000 });
    const kept = await newClass({ tuitionFee: 3_000_000, depositAmount: 1_000_000 });
    const { enrollmentId } = await buyer([cancelled.id, kept.id], "FULL");
    await reachStartDate(cancelled.id);
    await settleClasses();

    expect((await refundsOf(enrollmentId)).map((p) => p.amount)).toEqual([2_000_000]);
    expect((await detailOf(enrollmentId, kept.id)).status).toBe("STUDYING");
    const order = await db.enrollment.findUniqueOrThrow({ where: { id: enrollmentId } });
    expect(order).toMatchObject({ status: "PAID", originalTotal: 3_000_000, tuition: 3_000_000 });
  });

  it("G-4, BR-22: đơn mới cọc nhiều lớp, một lớp bị huỷ → hoàn cọc lớp đó; phần còn lại chỉ tính các lớp còn lại", async () => {
    const cancelled = await newClass({ minStudents: 5, tuitionFee: 2_000_000, depositAmount: 500_000 });
    const kept = await newClass({ tuitionFee: 3_000_000, depositAmount: 1_000_000 });
    const { student, enrollmentId } = await buyer([cancelled.id, kept.id], "DEPOSIT");
    await reachStartDate(cancelled.id);
    await settleClasses();

    expect((await refundsOf(enrollmentId)).map((p) => p.amount)).toEqual([500_000]);
    const view = await studentGetOrder(student, enrollmentId);
    expect(view).toMatchObject({
      status: "DEPOSITED",
      tuition: 3_000_000,
      paid: 1_500_000,
      refunded: 500_000,
      amountDue: 2_000_000,
    });
    await paySimulated(student, { enrollmentId, expectedAmount: 2_000_000 });
    expect((await db.enrollment.findUniqueOrThrow({ where: { id: enrollmentId } })).status).toBe("PAID");
  });

  it("đơn mới cọc mà lớp duy nhất bị huỷ thì hết nợ, đăng ký lớp mới được (BR-22)", async () => {
    const klass = await newClass({ minStudents: 5 });
    const { student, enrollmentId } = await buyer([klass.id], "DEPOSIT");
    await reachStartDate(klass.id);
    await settleClasses();
    expect((await db.enrollment.findUniqueOrThrow({ where: { id: enrollmentId } })).status).toBe("CANCELLED");
    await expect(enroll(student, [(await newClass()).id], "FULL")).resolves.toBeGreaterThan(0);
  });

  it("chạy chốt sĩ số hai lần không hoàn tiền hai lần", async () => {
    const klass = await newClass({ minStudents: 5 });
    const { enrollmentId } = await buyer([klass.id], "FULL");
    await reachStartDate(klass.id);
    await settleClasses();
    await settleClasses();
    expect(await refundsOf(enrollmentId)).toHaveLength(1);
  });

  it("nhiều người mở trang cùng lúc lúc chốt sĩ số: không lỗi và chỉ hoàn tiền một lần", async () => {
    const klass = await newClass({ minStudents: 5 });
    const { enrollmentId } = await buyer([klass.id], "FULL");
    await reachStartDate(klass.id);
    const results = await Promise.allSettled([settleClasses(), settleClasses(), settleClasses()]);
    expect(await refundsOf(enrollmentId)).toHaveLength(1);
    // Mỗi lời gọi là một trang đang mở; lời gọi nào lỗi thì trang đó báo lỗi 500 cho người dùng.
    const errors = results.flatMap((r) =>
      r.status === "rejected"
        ? [`${(r.reason as { code?: string }).code ?? ""} ${String(r.reason).split("\n").at(-1)}`]
        : [],
    );
    expect(errors).toEqual([]);
  });
});

describe("US-16, FR-3.8: kết thúc lớp sau ngày kết thúc", () => {
  it("lớp ONGOING đã qua end_date → FINISHED, dòng đang học → COMPLETED", async () => {
    const klass = await newClass();
    const { enrollmentId } = await buyer([klass.id], "FULL");
    await db.class.update({
      where: { id: klass.id },
      data: { status: "ONGOING", startDate: dateOnly(-60), endDate: dateOnly(-1) },
    });
    const result = await settleClasses();
    expect(await classStatus(klass.id)).toBe("FINISHED");
    expect(result.finished).toContain(klass.id);
    expect((await detailOf(enrollmentId, klass.id)).status).toBe("COMPLETED");
    expect(await refundsOf(enrollmentId)).toEqual([]);
  });

  it("đúng ngày kết thúc thì lớp vẫn đang học (biên)", async () => {
    const klass = await newClass();
    const { enrollmentId } = await buyer([klass.id], "FULL");
    await db.class.update({
      where: { id: klass.id },
      data: { status: "ONGOING", startDate: dateOnly(-60), endDate: dateOnly(0) },
    });
    await settleClasses();
    expect(await classStatus(klass.id)).toBe("ONGOING");
    expect((await detailOf(enrollmentId, klass.id)).status).toBe("STUDYING");
  });

  it("lớp đã kết thúc học viên vẫn xem lại được nội dung", async () => {
    const klass = await newClass();
    const { student } = await buyer([klass.id], "FULL");
    await db.class.update({
      where: { id: klass.id },
      data: { status: "ONGOING", startDate: dateOnly(-60), endDate: dateOnly(-1) },
    });
    await settleClasses();
    await expect(studentClassContent(student, klass.id)).resolves.toMatchObject({
      klass: { id: klass.id, status: "FINISHED" },
    });
  });
});
