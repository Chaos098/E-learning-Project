// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// US-17, US-18, US-19, US-53; BR-08, BR-21, BR-22, BR-27, BR-28, BR-29; Q-90.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import type { Actor } from "@/server/auth/roles";
import {
  getCartPreview,
  studentDebtNotices,
  studentGetOrder,
  studentListOrders,
} from "@/server/enrollments/queries";
import { createEnrollment, DEBT_BLOCK_MESSAGE, paySimulated } from "@/server/enrollments/service";
import { BusinessError, ForbiddenError, NotFoundError } from "@/server/errors";
import { hoursFrom, TestData, type TestClassOptions } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let courseId: number;

async function newClass(options: Partial<TestClassOptions> = {}) {
  return data.klass({ courseId, teacherId: teacher.id, adminId: admin.id, ...options });
}

/** Môn riêng có khuyến mãi để không ảnh hưởng giá của các test khác. */
async function promotedCourse(
  promo: { startAt: Date; endAt: Date; discountValue?: number; maxDiscount?: number | null } = {
    startAt: hoursFrom(new Date(), -1),
    endAt: hoursFrom(new Date(), 1),
  },
) {
  const course = await data.course(admin.id, "PUBLISHED");
  const promotion = await data.promotion(admin.id, { courseIds: [course.id], ...promo });
  return { courseId: course.id, promotion };
}

async function loadOrder(id: number) {
  return db.enrollment.findUniqueOrThrow({
    where: { id },
    include: { details: { orderBy: { id: "asc" } }, payments: { orderBy: { id: "asc" } } },
  });
}

function enroll(student: Actor, classIds: number[], plan: "FULL" | "DEPOSIT", now?: Date) {
  return createEnrollment(student, { classIds: classIds.map(String), paymentPlan: plan }, now);
}

/** Trả đúng số tiền đang phải trả của đơn (như học viên bấm nút trên trang đơn). */
async function payDue(student: Actor, enrollmentId: number, now?: Date) {
  const view = await studentGetOrder(student, enrollmentId, now);
  return paySimulated(student, { enrollmentId, expectedAmount: view.amountDue }, now);
}

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
  courseId = (await data.course(admin.id, "PUBLISHED")).id;
});

afterAll(async () => {
  await data.cleanup();
});

describe("US-17: học viên tạo một đơn đăng ký cho một hoặc nhiều lớp", () => {
  it("đơn trả đủ 2 lớp: 1 ENROLLMENT chờ thanh toán, mỗi lớp 1 dòng PENDING lưu học phí lúc đăng ký", async () => {
    const student = await data.user("STUDENT");
    const a = await newClass({ tuitionFee: 2_000_000, depositAmount: 500_000 });
    const b = await newClass({ tuitionFee: 3_000_000, depositAmount: 1_000_000 });
    const id = await enroll(student, [a.id, b.id], "FULL");
    const order = await loadOrder(id);
    expect(order).toMatchObject({
      studentId: student.id,
      status: "PENDING_PAYMENT",
      paymentPlan: "FULL",
      originalTotal: 5_000_000,
      discountTotal: 0,
      tuition: 5_000_000,
      deposit: 0,
    });
    expect(order.dateEnroll).toBeInstanceOf(Date);
    expect(order.details.map((d) => [d.classId, d.status, d.tuitionFee, d.depositFee, d.finalFee])).toEqual([
      [a.id, "PENDING", 2_000_000, 500_000, 2_000_000],
      [b.id, "PENDING", 3_000_000, 1_000_000, 3_000_000],
    ]);
    expect(order.payments).toEqual([]);

    // học phí lớp đổi sau khi đăng ký thì dòng đã tạo giữ nguyên giá lúc đăng ký
    await db.class.update({ where: { id: a.id }, data: { tuitionFee: 2_500_000 } });
    expect((await loadOrder(id)).details[0]!.tuitionFee).toBe(2_000_000);
  });

  it("đơn đặt cọc: tiền cọc của đơn = tổng tiền cọc các lớp", async () => {
    const student = await data.user("STUDENT");
    const a = await newClass({ tuitionFee: 2_000_000, depositAmount: 500_000 });
    const b = await newClass({ tuitionFee: 3_000_000, depositAmount: 1_000_000 });
    const order = await loadOrder(await enroll(student, [a.id, b.id], "DEPOSIT"));
    expect(order).toMatchObject({ paymentPlan: "DEPOSIT", tuition: 5_000_000, deposit: 1_500_000 });
  });

  it("các lớp không có tiền cọc thì không cho chọn đặt cọc", async () => {
    const student = await data.user("STUDENT");
    const free = await newClass({ depositAmount: 0 });
    await expect(enroll(student, [free.id], "DEPOSIT")).rejects.toThrow(/không có tiền cọc/);
  });

  it("US-03: chỉ học viên tạo được đơn", async () => {
    const klass = await newClass();
    await expect(enroll(admin, [klass.id], "FULL")).rejects.toThrow(ForbiddenError);
    await expect(enroll(teacher, [klass.id], "FULL")).rejects.toThrow(ForbiddenError);
    await expect(
      createEnrollment(null, { classIds: [String(klass.id)], paymentPlan: "FULL" }),
    ).rejects.toThrow(ForbiddenError);
  });

  it("từ chối giỏ trống, cách trả không hợp lệ, lớp không tồn tại", async () => {
    const student = await data.user("STUDENT");
    const klass = await newClass();
    await expect(enroll(student, [], "FULL")).rejects.toThrow(/Giỏ đăng ký đang trống/);
    await expect(
      createEnrollment(student, {
        classIds: [String(klass.id)],
        paymentPlan: "LATER" as unknown as "FULL",
      }),
    ).rejects.toThrow(/trả đủ hoặc đặt cọc/);
    await expect(enroll(student, [2_000_000_000], "FULL")).rejects.toThrow(NotFoundError);
    expect(await db.enrollment.count({ where: { studentId: student.id } })).toBe(0);
  });

  it("chỉ đăng ký lớp UPCOMING của môn đang mở", async () => {
    const student = await data.user("STUDENT");
    for (const status of ["ONGOING", "FINISHED", "CANCELLED"] as const) {
      const klass = await newClass({ status });
      await expect(enroll(student, [klass.id], "FULL")).rejects.toThrow(/không còn nhận đăng ký/);
    }
    const archived = await data.course(admin.id, "ARCHIVED");
    const klass = await data.klass({ courseId: archived.id, teacherId: teacher.id, adminId: admin.id });
    await expect(enroll(student, [klass.id], "FULL")).rejects.toThrow(/Môn học không còn mở đăng ký/);
  });

  it("một lớp trong giỏ bị lỗi thì không tạo đơn nào (NFR-03)", async () => {
    const student = await data.user("STUDENT");
    const ok = await newClass();
    const closed = await newClass({ status: "CANCELLED" });
    await expect(enroll(student, [ok.id, closed.id], "FULL")).rejects.toThrow(BusinessError);
    expect(await db.enrollment.count({ where: { studentId: student.id } })).toBe(0);
    expect(await db.studentCourseDetail.count({ where: { studentId: student.id } })).toBe(0);
  });
});

describe("BR-21: không đăng ký trùng lớp", () => {
  it("đã có đơn (chưa huỷ) cho lớp thì không tạo đơn thứ hai cho lớp đó", async () => {
    const student = await data.user("STUDENT");
    const klass = await newClass();
    await enroll(student, [klass.id], "FULL");
    await expect(enroll(student, [klass.id], "DEPOSIT")).rejects.toThrow(/đã đăng ký lớp này/);
  });

  it("đã trả tiền rồi cũng không đăng ký lại được", async () => {
    const student = await data.user("STUDENT");
    const klass = await newClass();
    await payDue(student, await enroll(student, [klass.id], "FULL"));
    await expect(enroll(student, [klass.id], "FULL")).rejects.toThrow(/đã đăng ký lớp này/);
  });

  it("dòng đăng ký đã huỷ thì được đăng ký lại lớp đó", async () => {
    const student = await data.user("STUDENT");
    const klass = await newClass();
    const first = await enroll(student, [klass.id], "FULL");
    await db.studentCourseDetail.updateMany({
      where: { enrollmentId: first },
      data: { status: "CANCELLED" },
    });
    await db.enrollment.update({ where: { id: first }, data: { status: "CANCELLED" } });
    const second = await enroll(student, [klass.id], "FULL");
    expect(second).not.toBe(first);
  });

  it("CSDL chặn hai dòng còn hiệu lực cho cùng học viên và lớp", async () => {
    const student = await data.user("STUDENT");
    const klass = await newClass();
    const id = await enroll(student, [klass.id], "FULL");
    await expect(
      db.studentCourseDetail.create({
        data: {
          enrollmentId: id,
          studentId: student.id,
          classId: klass.id,
          tuitionFee: 1,
          depositFee: 0,
          finalFee: 1,
        },
      }),
    ).rejects.toThrow();
  });
});

describe("BR-08: sĩ số tối đa", () => {
  it("lớp đã đủ học viên đã cọc / trả đủ thì không nhận đơn mới", async () => {
    const klass = await newClass({ maxStudents: 1 });
    const first = await data.user("STUDENT");
    await payDue(first, await enroll(first, [klass.id], "DEPOSIT"));
    const late = await data.user("STUDENT");
    await expect(enroll(late, [klass.id], "FULL")).rejects.toThrow(/hết chỗ/);
  });

  it("đơn chưa thanh toán không giữ chỗ: ai trả trước được vào, người sau bị báo hết chỗ khi trả", async () => {
    const klass = await newClass({ maxStudents: 1 });
    const a = await data.user("STUDENT");
    const b = await data.user("STUDENT");
    const orderA = await enroll(a, [klass.id], "FULL");
    const orderB = await enroll(b, [klass.id], "FULL");
    await payDue(a, orderA);
    await expect(paySimulated(b, { enrollmentId: orderB, expectedAmount: 2_000_000 })).rejects.toThrow(
      /hết chỗ/,
    );
    const orderBAfter = await loadOrder(orderB);
    expect(orderBAfter.status).toBe("PENDING_PAYMENT");
    expect(orderBAfter.payments).toEqual([]);
  });

  it("hai học viên trả cùng lúc cho chỗ cuối cùng: chỉ một người được vào lớp", async () => {
    const klass = await newClass({ maxStudents: 1 });
    const a = await data.user("STUDENT");
    const b = await data.user("STUDENT");
    const [orderA, orderB] = [await enroll(a, [klass.id], "FULL"), await enroll(b, [klass.id], "FULL")];
    const results = await Promise.allSettled([
      paySimulated(a, { enrollmentId: orderA, expectedAmount: 2_000_000 }),
      paySimulated(b, { enrollmentId: orderB, expectedAmount: 2_000_000 }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.studentCourseDetail.count({ where: { classId: klass.id, status: "STUDYING" } })).toBe(1);
  });
});

describe("BR-22: còn đơn mới đặt cọc thì không tạo đơn mới", () => {
  it("đơn DEPOSITED chặn đơn mới với thông báo yêu cầu trả phần còn lại; trả đủ rồi thì đăng ký tiếp được", async () => {
    const student = await data.user("STUDENT");
    const first = await newClass();
    const next = await newClass();
    const id = await enroll(student, [first.id], "DEPOSIT");
    await payDue(student, id);
    await expect(enroll(student, [next.id], "FULL")).rejects.toThrow(DEBT_BLOCK_MESSAGE);

    const preview = await getCartPreview(student, [next.id]);
    expect(preview.blockedByDebt).toBe(true);
    expect(preview.canCheckout).toBe(false);

    await payDue(student, id);
    expect((await loadOrder(id)).status).toBe("PAID");
    await expect(enroll(student, [next.id], "FULL")).resolves.toBeGreaterThan(0);
  });

  it("đơn chỉ chờ thanh toán (chưa cọc) thì không chặn đơn mới", async () => {
    const student = await data.user("STUDENT");
    await enroll(student, [(await newClass()).id], "DEPOSIT");
    await expect(enroll(student, [(await newClass()).id], "FULL")).resolves.toBeGreaterThan(0);
  });

  it("có hai đơn chờ thanh toán: đặt cọc đơn thứ nhất rồi thì không thanh toán được đơn thứ hai", async () => {
    const student = await data.user("STUDENT");
    const one = await enroll(student, [(await newClass()).id], "DEPOSIT");
    const two = await enroll(student, [(await newClass()).id], "FULL");
    await payDue(student, one);
    await expect(paySimulated(student, { enrollmentId: two, expectedAmount: 2_000_000 })).rejects.toThrow(
      DEBT_BLOCK_MESSAGE,
    );
    expect((await loadOrder(two)).status).toBe("PENDING_PAYMENT");
  });

  it("Q-90: thông báo nợ tính theo từng lớp của đơn đã cọc", async () => {
    const student = await data.user("STUDENT");
    const a = await newClass({ name: `NO-A-${data.tag}`, tuitionFee: 2_000_000, depositAmount: 500_000 });
    const b = await newClass({ name: `NO-B-${data.tag}`, tuitionFee: 3_000_000, depositAmount: 1_000_000 });
    const id = await enroll(student, [a.id, b.id], "DEPOSIT");
    expect(await studentDebtNotices(student)).toEqual([]);
    await payDue(student, id);
    const notices = await studentDebtNotices(student);
    expect(notices.map((n) => [n.className, n.paid, n.owing])).toEqual([
      [`NO-A-${data.tag}`, 500_000, 1_500_000],
      [`NO-B-${data.tag}`, 1_000_000, 2_000_000],
    ]);
  });
});

describe("US-18, US-19: thanh toán giả lập và kích hoạt đơn", () => {
  it("trả đủ: tạo PAYMENT FULL thành công, đơn PAID, các lớp STUDYING, thêm STUDY", async () => {
    const student = await data.user("STUDENT");
    const a = await newClass();
    const b = await newClass({ tuitionFee: 1_500_000, depositAmount: 300_000 });
    const id = await enroll(student, [a.id, b.id], "FULL");
    const paidAt = new Date();
    const result = await paySimulated(student, { enrollmentId: id, expectedAmount: "3500000" }, paidAt);
    expect(result).toEqual({ amount: 3_500_000, status: "PAID" });

    const order = await loadOrder(id);
    expect(order.status).toBe("PAID");
    expect(order.details.map((d) => d.status)).toEqual(["STUDYING", "STUDYING"]);
    expect(order.payments).toHaveLength(1);
    expect(order.payments[0]).toMatchObject({
      amount: 3_500_000,
      paymentType: "FULL",
      method: "SIMULATED",
      status: "SUCCEEDED",
      paidAt,
    });
    expect(order.payments[0]!.transactionCode).toBeTruthy();
    const studies = await db.study.findMany({
      where: { studentId: student.id },
      orderBy: { classId: "asc" },
    });
    expect(studies.map((s) => s.classId)).toEqual([a.id, b.id].sort((x, y) => x - y));
  });

  it("đặt cọc: PAYMENT DEPOSIT bằng tổng cọc, đơn DEPOSITED, vào được lớp; trả phần còn lại (REMAINDER) thì PAID", async () => {
    const student = await data.user("STUDENT");
    const a = await newClass({ tuitionFee: 2_000_000, depositAmount: 500_000 });
    const b = await newClass({ tuitionFee: 3_000_000, depositAmount: 1_000_000 });
    const id = await enroll(student, [a.id, b.id], "DEPOSIT");

    expect(await paySimulated(student, { enrollmentId: id, expectedAmount: 1_500_000 })).toEqual({
      amount: 1_500_000,
      status: "DEPOSITED",
    });
    let order = await loadOrder(id);
    expect(order.status).toBe("DEPOSITED");
    expect(order.details.every((d) => d.status === "STUDYING")).toBe(true);
    expect(await db.study.count({ where: { studentId: student.id } })).toBe(2);

    const view = await studentGetOrder(student, id);
    expect(view).toMatchObject({ paid: 1_500_000, amountDue: 3_500_000, dueType: "REMAINDER" });
    await expect(paySimulated(student, { enrollmentId: id, expectedAmount: 5_000_000 })).rejects.toThrow(
      BusinessError,
    );
    expect(await paySimulated(student, { enrollmentId: id, expectedAmount: 3_500_000 })).toEqual({
      amount: 3_500_000,
      status: "PAID",
    });
    order = await loadOrder(id);
    expect(order.status).toBe("PAID");
    expect(order.payments.map((p) => [p.paymentType, p.amount])).toEqual([
      ["DEPOSIT", 1_500_000],
      ["REMAINDER", 3_500_000],
    ]);
  });

  it("đơn đã trả đủ thì không còn khoản nào phải thanh toán", async () => {
    const student = await data.user("STUDENT");
    const id = await enroll(student, [(await newClass()).id], "FULL");
    await payDue(student, id);
    await expect(paySimulated(student, { enrollmentId: id, expectedAmount: 0 })).rejects.toThrow(
      /không còn khoản nào/,
    );
    expect((await loadOrder(id)).payments).toHaveLength(1);
  });

  it("số tiền gửi lên khác số phải trả thì báo số mới, không ghi gì", async () => {
    const student = await data.user("STUDENT");
    const id = await enroll(student, [(await newClass()).id], "FULL");
    await expect(paySimulated(student, { enrollmentId: id, expectedAmount: 1_000 })).rejects.toThrow(
      /2\.000\.000/,
    );
    const order = await loadOrder(id);
    expect(order.status).toBe("PENDING_PAYMENT");
    expect(order.payments).toEqual([]);
    expect(order.details.every((d) => d.status === "PENDING")).toBe(true);
    expect(await db.study.count({ where: { studentId: student.id } })).toBe(0);
  });

  it("từ chối số tiền không hợp lệ", async () => {
    const student = await data.user("STUDENT");
    const id = await enroll(student, [(await newClass()).id], "FULL");
    await expect(paySimulated(student, { enrollmentId: id, expectedAmount: "abc" })).rejects.toThrow(
      /không hợp lệ/,
    );
    await expect(paySimulated(student, { enrollmentId: id, expectedAmount: -1 })).rejects.toThrow();
  });

  it("BR-20: không thanh toán / xem được đơn của học viên khác; sai vai trò bị từ chối", async () => {
    const owner = await data.user("STUDENT");
    const other = await data.user("STUDENT");
    const id = await enroll(owner, [(await newClass()).id], "FULL");
    await expect(paySimulated(other, { enrollmentId: id, expectedAmount: 2_000_000 })).rejects.toThrow(
      NotFoundError,
    );
    await expect(studentGetOrder(other, id)).rejects.toThrow(NotFoundError);
    await expect(paySimulated(admin, { enrollmentId: id, expectedAmount: 2_000_000 })).rejects.toThrow(
      ForbiddenError,
    );
    await expect(paySimulated(null, { enrollmentId: id, expectedAmount: 2_000_000 })).rejects.toThrow(
      ForbiddenError,
    );
    expect((await loadOrder(id)).status).toBe("PENDING_PAYMENT");
  });

  it("lớp không còn nhận đăng ký sau khi tạo đơn thì không thanh toán được", async () => {
    const student = await data.user("STUDENT");
    const klass = await newClass();
    const id = await enroll(student, [klass.id], "FULL");
    await db.class.update({ where: { id: klass.id }, data: { status: "ONGOING" } });
    await expect(paySimulated(student, { enrollmentId: id, expectedAmount: 2_000_000 })).rejects.toThrow(
      /không còn nhận đăng ký/,
    );
    expect((await loadOrder(id)).payments).toEqual([]);
  });

  it("US-21: danh sách đơn hiện số đã trả và số còn phải trả", async () => {
    const student = await data.user("STUDENT");
    const id = await enroll(
      student,
      [await newClass()].map((k) => k.id),
      "DEPOSIT",
    );
    await payDue(student, id);
    const orders = await studentListOrders(student);
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({
      id,
      status: "DEPOSITED",
      paid: 500_000,
      refunded: 0,
      amountDue: 1_500_000,
    });
  });
});

describe("US-53, BR-27, BR-28: áp giá khuyến mãi khi tạo đơn", () => {
  it("đơn trả đủ được giảm theo chương trình đang chạy; mỗi dòng lưu giá gốc, số giảm, chương trình, số phải trả", async () => {
    const { courseId: promoCourse, promotion } = await promotedCourse();
    const promoted = await data.klass({ courseId: promoCourse, teacherId: teacher.id, adminId: admin.id });
    const plain = await newClass({ tuitionFee: 1_000_000 });
    const student = await data.user("STUDENT");
    const order = await loadOrder(await enroll(student, [promoted.id, plain.id], "FULL"));
    expect(order).toMatchObject({ originalTotal: 3_000_000, discountTotal: 400_000, tuition: 2_600_000 });
    expect(order.details[0]).toMatchObject({
      tuitionFee: 2_000_000,
      discountAmount: 400_000,
      discountSource: "PROMOTION",
      promotionId: promotion.id,
      finalFee: 1_600_000,
    });
    // BR-28: lớp không thuộc môn khuyến mãi thì không được giảm
    expect(order.details[1]).toMatchObject({
      discountAmount: 0,
      discountSource: "NONE",
      promotionId: null,
      finalFee: 1_000_000,
    });
  });

  it("Q-46: đơn đặt cọc tính giá gốc dù môn đang khuyến mãi", async () => {
    const { courseId: promoCourse } = await promotedCourse();
    const klass = await data.klass({ courseId: promoCourse, teacherId: teacher.id, adminId: admin.id });
    const student = await data.user("STUDENT");
    const id = await enroll(student, [klass.id], "DEPOSIT");
    const order = await loadOrder(id);
    expect(order).toMatchObject({ discountTotal: 0, tuition: 2_000_000, deposit: 500_000 });
    expect(order.details[0]).toMatchObject({ discountAmount: 0, promotionId: null, finalFee: 2_000_000 });
    // trả cọc rồi trả phần còn lại cũng theo giá gốc
    await payDue(student, id);
    await payDue(student, id);
    const paid = await loadOrder(id);
    expect(paid.payments.reduce((sum, p) => sum + p.amount, 0)).toBe(2_000_000);
    expect(paid.details[0]!.promotionId).toBeNull();
  });

  it("giảm theo % có mức tối đa", async () => {
    const { courseId: promoCourse } = await promotedCourse({
      startAt: hoursFrom(new Date(), -1),
      endAt: hoursFrom(new Date(), 1),
      discountValue: 50,
      maxDiscount: 300_000,
    });
    const klass = await data.klass({ courseId: promoCourse, teacherId: teacher.id, adminId: admin.id });
    const order = await loadOrder(await enroll(await data.user("STUDENT"), [klass.id], "FULL"));
    expect(order.details[0]).toMatchObject({ discountAmount: 300_000, finalFee: 1_700_000 });
  });

  it("chương trình chưa bắt đầu, còn Nháp hoặc đã huỷ thì không giảm", async () => {
    const now = new Date();
    const course = await data.course(admin.id, "PUBLISHED");
    await data.promotion(admin.id, {
      courseIds: [course.id],
      startAt: hoursFrom(now, 2),
      endAt: hoursFrom(now, 5),
    });
    await data.promotion(admin.id, {
      courseIds: [course.id],
      status: "DRAFT",
      startAt: hoursFrom(now, -5),
      endAt: hoursFrom(now, -3),
    });
    await data.promotion(admin.id, {
      courseIds: [course.id],
      status: "CANCELLED",
      startAt: hoursFrom(now, -1),
      endAt: hoursFrom(now, 1),
    });
    const klass = await data.klass({ courseId: course.id, teacherId: teacher.id, adminId: admin.id });
    const order = await loadOrder(await enroll(await data.user("STUDENT"), [klass.id], "FULL", now));
    expect(order.discountTotal).toBe(0);
    expect(order.details[0]!.promotionId).toBeNull();
  });

  it("US-52: giỏ hiện giá trả đủ sau giảm và giá đặt cọc theo giá gốc", async () => {
    const { courseId: promoCourse } = await promotedCourse();
    const klass = await data.klass({ courseId: promoCourse, teacherId: teacher.id, adminId: admin.id });
    const student = await data.user("STUDENT");
    const preview = await getCartPreview(student, [klass.id]);
    expect(preview.canCheckout).toBe(true);
    expect(preview.full).toEqual({
      originalTotal: 2_000_000,
      discountTotal: 400_000,
      tuition: 1_600_000,
      deposit: 0,
    });
    expect(preview.deposit).toMatchObject({ discountTotal: 0, tuition: 2_000_000, deposit: 500_000 });
  });

  it("giỏ báo lý do lớp không đăng ký được và không cho tạo đơn", async () => {
    const student = await data.user("STUDENT");
    const full = await newClass({ maxStudents: 1 });
    const buyer = await data.user("STUDENT");
    await payDue(buyer, await enroll(buyer, [full.id], "FULL"));
    const ok = await newClass();
    const preview = await getCartPreview(student, [ok.id, full.id]);
    expect(preview.lines.find((l) => l.klass.id === full.id)?.problem).toMatch(/hết chỗ/);
    expect(preview.lines.find((l) => l.klass.id === ok.id)?.problem).toBeNull();
    expect(preview.canCheckout).toBe(false);
  });
});

describe("BR-29 (Q-45): giá khuyến mãi của đơn chưa thanh toán được tính lại lúc thanh toán", () => {
  it("còn trong thời gian khuyến mãi thì giữ giá giảm", async () => {
    const { courseId: promoCourse, promotion } = await promotedCourse();
    const klass = await data.klass({ courseId: promoCourse, teacherId: teacher.id, adminId: admin.id });
    const student = await data.user("STUDENT");
    const id = await enroll(student, [klass.id], "FULL");
    expect(await paySimulated(student, { enrollmentId: id, expectedAmount: 1_600_000 })).toEqual({
      amount: 1_600_000,
      status: "PAID",
    });
    const order = await loadOrder(id);
    expect(order).toMatchObject({ tuition: 1_600_000, discountTotal: 400_000 });
    expect(order.details[0]).toMatchObject({ promotionId: promotion.id, finalFee: 1_600_000 });
  });

  it("hết hạn giữa lúc tạo đơn và lúc trả: về giá gốc, báo số tiền mới trước khi trả", async () => {
    const now = new Date();
    // Chương trình đã chạy từ 3 giờ trước tới 1 giờ trước; đơn tạo lúc 2 giờ trước, thanh toán bây giờ.
    const { courseId: promoCourse } = await promotedCourse({
      startAt: hoursFrom(now, -3),
      endAt: hoursFrom(now, -1),
    });
    const klass = await data.klass({ courseId: promoCourse, teacherId: teacher.id, adminId: admin.id });
    const student = await data.user("STUDENT");
    const id = await enroll(student, [klass.id], "FULL", hoursFrom(now, -2));
    expect((await loadOrder(id)).tuition).toBe(1_600_000);

    const view = await studentGetOrder(student, id, now);
    expect(view).toMatchObject({ amountDue: 2_000_000, priceChanged: true, discountTotal: 0 });

    await expect(paySimulated(student, { enrollmentId: id, expectedAmount: 1_600_000 }, now)).rejects.toThrow(
      /2\.000\.000/,
    );
    expect((await loadOrder(id)).status).toBe("PENDING_PAYMENT");

    expect(await paySimulated(student, { enrollmentId: id, expectedAmount: 2_000_000 }, now)).toEqual({
      amount: 2_000_000,
      status: "PAID",
    });
    const order = await loadOrder(id);
    expect(order).toMatchObject({
      status: "PAID",
      tuition: 2_000_000,
      originalTotal: 2_000_000,
      discountTotal: 0,
    });
    expect(order.details[0]).toMatchObject({
      discountAmount: 0,
      discountSource: "NONE",
      promotionId: null,
      finalFee: 2_000_000,
    });
    expect(order.payments[0]!.amount).toBe(2_000_000);
  });

  it("chương trình bị huỷ trước khi trả thì đơn về giá gốc", async () => {
    const { courseId: promoCourse, promotion } = await promotedCourse();
    const klass = await data.klass({ courseId: promoCourse, teacherId: teacher.id, adminId: admin.id });
    const student = await data.user("STUDENT");
    const id = await enroll(student, [klass.id], "FULL");
    await db.promotion.update({ where: { id: promotion.id }, data: { status: "CANCELLED" } });
    await expect(paySimulated(student, { enrollmentId: id, expectedAmount: 1_600_000 })).rejects.toThrow(
      BusinessError,
    );
    await paySimulated(student, { enrollmentId: id, expectedAmount: 2_000_000 });
    expect((await loadOrder(id)).details[0]!.finalFee).toBe(2_000_000);
  });

  it("đơn đã trả đủ thì giữ nguyên giá giảm dù chương trình đã kết thúc", async () => {
    const now = new Date();
    const { courseId: promoCourse, promotion } = await promotedCourse({
      startAt: hoursFrom(now, -3),
      endAt: hoursFrom(now, -1),
    });
    const klass = await data.klass({ courseId: promoCourse, teacherId: teacher.id, adminId: admin.id });
    const student = await data.user("STUDENT");
    const id = await enroll(student, [klass.id], "FULL", hoursFrom(now, -2));
    await paySimulated(student, { enrollmentId: id, expectedAmount: 1_600_000 }, hoursFrom(now, -2));
    const view = await studentGetOrder(student, id, now);
    expect(view).toMatchObject({ status: "PAID", tuition: 1_600_000, amountDue: 0, priceChanged: false });
    expect(view.lines[0]).toMatchObject({ finalFee: 1_600_000, promotionName: promotion.name });
  });
});
