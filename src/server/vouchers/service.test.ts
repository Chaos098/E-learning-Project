// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// US-54, US-55, US-56, US-58; BR-22, BR-27, BR-28, BR-29, BR-30; G-6, G-7, G-8; Q-57, Q-58, Q-97.
// settleClasses chạy trên toàn CSDL (kể cả dữ liệu mẫu) nên chỉ khẳng định trên dữ liệu do test này tạo,
// và mọi hàm có gọi settleClasses đều dùng giờ thật (không dời giờ về tương lai).
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import { toDateTimeInputValue } from "@/lib/format";
import type { Actor } from "@/server/auth/roles";
import { getCartPreview, studentGetOrder } from "@/server/enrollments/queries";
import {
  cancelEnrollment,
  createEnrollment,
  DEBT_BLOCK_MESSAGE,
  paySimulated,
  settleClasses,
} from "@/server/enrollments/service";
import { BusinessError, ForbiddenError, NotFoundError } from "@/server/errors";
import {
  adminGetVoucher,
  adminListVouchers,
  studentUsableVouchers,
  studentWallet,
} from "@/server/vouchers/queries";
import type { VoucherInput } from "@/server/vouchers/schemas";
import { cancelVoucher, createVoucher, grantVoucher } from "@/server/vouchers/service";
import { dateOnly, hoursFrom, TestData, type TestClassOptions } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
/** Mốc gốc, làm tròn tới phút vì ô datetime-local chỉ có tới phút. */
const T0 = new Date(Math.floor(Date.now() / 60_000) * 60_000);
const day = (days: number) => hoursFrom(T0, days * 24);

let codeSeq = 0;
const newCode = () => `TV-${data.tag.toUpperCase()}-${++codeSeq}`;

function voucherInput(overrides: Partial<VoucherInput> = {}): VoucherInput {
  return {
    code: newCode(),
    name: `Voucher ${data.tag}`,
    scope: "ORDER",
    discountType: "AMOUNT",
    discountValue: "300000",
    maxDiscount: "",
    minOrderValue: "",
    validFrom: toDateTimeInputValue(day(-1)),
    validTo: toDateTimeInputValue(day(30)),
    courseIds: [],
    ...overrides,
  };
}

async function newClass(courseId: number, options: Partial<TestClassOptions> = {}) {
  return data.klass({ courseId, teacherId: teacher.id, adminId: admin.id, ...options });
}

async function plainClass(options: Partial<TestClassOptions> = {}) {
  return newClass((await data.course(admin.id, "PUBLISHED")).id, options);
}

/**
 * Giỏ theo ví dụ Q-97: PY-01 (2.000.000 ₫, môn Python đang giảm 20%) và DB-B03 (1.500.000 ₫, môn CSDL đang giảm 10%).
 * Mỗi lần gọi tạo môn và chương trình riêng để không ảnh hưởng test khác.
 */
async function q97Cart(window?: { startAt: Date; endAt: Date }) {
  const now = new Date();
  const promoWindow = window ?? { startAt: hoursFrom(now, -1), endAt: hoursFrom(now, 24) };
  const python = await data.course(admin.id, "PUBLISHED");
  const database = await data.course(admin.id, "PUBLISHED");
  const pyPromo = await data.promotion(admin.id, {
    courseIds: [python.id],
    discountValue: 20,
    ...promoWindow,
  });
  const dbPromo = await data.promotion(admin.id, {
    courseIds: [database.id],
    discountValue: 10,
    ...promoWindow,
  });
  const py01 = await newClass(python.id, { tuitionFee: 2_000_000, depositAmount: 500_000 });
  const dbB03 = await newClass(database.id, { tuitionFee: 1_500_000, depositAmount: 300_000 });
  return { python, database, pyPromo, dbPromo, py01, dbB03 };
}

function enroll(
  student: Actor,
  classIds: number[],
  plan: "FULL" | "DEPOSIT",
  studentVoucherId?: number | string,
  now?: Date,
) {
  return createEnrollment(
    student,
    {
      classIds: classIds.map(String),
      paymentPlan: plan,
      ...(studentVoucherId === undefined ? {} : { studentVoucherId: String(studentVoucherId) }),
    },
    now,
  );
}

/** Trả đúng số tiền đang phải trả của đơn (như học viên bấm nút trên trang đơn). */
async function payDue(student: Actor, enrollmentId: number) {
  const view = await studentGetOrder(student, enrollmentId);
  return paySimulated(student, { enrollmentId, expectedAmount: view.amountDue });
}

async function loadOrder(id: number) {
  return db.enrollment.findUniqueOrThrow({
    where: { id },
    include: { details: { orderBy: { id: "asc" } }, payments: { orderBy: { id: "asc" } } },
  });
}

async function owned(studentVoucherId: number) {
  return db.studentVoucher.findUniqueOrThrow({ where: { id: studentVoucherId } });
}

const linePrices = (order: Awaited<ReturnType<typeof loadOrder>>) =>
  order.details.map((d) => [d.discountSource, d.promotionId, d.discountAmount, d.finalFee]);

/** Dời lớp tới ngày khai giảng (ghi thẳng CSDL, bỏ qua BR-35) để chốt sĩ số. */
async function reachStartDate(classId: number) {
  await db.class.update({
    where: { id: classId },
    data: { startDate: dateOnly(0), endDate: dateOnly(60) },
  });
}

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
});

afterAll(async () => {
  await data.cleanup();
});

describe("US-54: Admin tạo mẫu voucher", () => {
  it("voucher hoá đơn: lưu mức giảm, điều kiện, hạn dùng, người tạo; mã viết thường được đổi thành chữ hoa", async () => {
    const code = newCode();
    const created = await createVoucher(
      admin,
      voucherInput({
        code: code.toLowerCase(),
        discountType: "PERCENT",
        discountValue: "20",
        maxDiscount: "500.000",
        minOrderValue: "3000000",
      }),
      T0,
    );
    expect(created).toMatchObject({
      code,
      scope: "ORDER",
      discountType: "PERCENT",
      discountValue: 20,
      maxDiscount: 500_000,
      minOrderValue: 3_000_000,
      validFrom: day(-1),
      validTo: day(30),
      source: "MANUAL",
      status: "ACTIVE",
      courses: [],
    });
    expect((await db.voucher.findUniqueOrThrow({ where: { id: created.id } })).adminId).toBe(admin.id);
  });

  it("voucher môn: lưu danh sách môn áp dụng", async () => {
    const a = await data.course(admin.id, "PUBLISHED");
    const b = await data.course(admin.id, "DRAFT"); // môn Nháp vẫn chọn được, chỉ môn Ngừng bị chặn
    const created = await createVoucher(
      admin,
      voucherInput({
        scope: "COURSE",
        discountType: "PERCENT",
        discountValue: "25",
        courseIds: [String(a.id), String(b.id)],
      }),
      T0,
    );
    expect(created.scope).toBe("COURSE");
    expect(created.minOrderValue).toBeNull();
    expect(created.courses.map((c) => c.id)).toEqual([a.id, b.id].sort((x, y) => x - y));
  });

  it("bỏ trống mã thì hệ thống tự sinh mã khác nhau", async () => {
    const one = await createVoucher(admin, voucherInput({ code: "" }), T0);
    const two = await createVoucher(admin, voucherInput({ code: undefined }), T0);
    expect(one.code).toMatch(/^VC-[0-9A-F]{8}$/);
    expect(two.code).toMatch(/^VC-[0-9A-F]{8}$/);
    expect(one.code).not.toBe(two.code);
  });

  it("mã trùng (không phân biệt hoa / thường) thì báo lỗi tiếng Việt và không tạo thêm", async () => {
    const code = newCode();
    await createVoucher(admin, voucherInput({ code }), T0);
    const duplicate = createVoucher(admin, voucherInput({ code: code.toLowerCase() }), T0);
    await expect(duplicate).rejects.toBeInstanceOf(BusinessError);
    await expect(createVoucher(admin, voucherInput({ code }), T0)).rejects.toThrow(
      `Mã voucher "${code}" đã tồn tại. Hãy đặt mã khác.`,
    );
    expect(await db.voucher.count({ where: { code } })).toBe(1);
  });

  it("voucher môn phải chọn ít nhất một môn; môn đã ngừng hoặc không tồn tại bị từ chối", async () => {
    const before = await db.voucher.count({ where: { adminId: admin.id } });
    await expect(createVoucher(admin, voucherInput({ scope: "COURSE", courseIds: [] }), T0)).rejects.toThrow(
      /ít nhất một môn/,
    );
    const archived = await data.course(admin.id, "ARCHIVED");
    await expect(
      createVoucher(admin, voucherInput({ scope: "COURSE", courseIds: [String(archived.id)] }), T0),
    ).rejects.toThrow(/không tồn tại hoặc đã ngừng/);
    await expect(
      createVoucher(admin, voucherInput({ scope: "COURSE", courseIds: ["2000000000"] }), T0),
    ).rejects.toThrow(/không tồn tại hoặc đã ngừng/);
    await expect(
      createVoucher(
        admin,
        voucherInput({
          scope: "COURSE",
          minOrderValue: "1000000",
          courseIds: [String((await data.course(admin.id)).id)],
        }),
        T0,
      ),
    ).rejects.toThrow(/chỉ dùng với voucher hoá đơn/);
    expect(await db.voucher.count({ where: { adminId: admin.id } })).toBe(before);
  });

  it("hạn dùng đã qua, đúng bằng giờ hiện tại, hoặc không sau ngày bắt đầu thì bị từ chối", async () => {
    await expect(
      createVoucher(
        admin,
        voucherInput({ validFrom: toDateTimeInputValue(day(-3)), validTo: toDateTimeInputValue(day(-1)) }),
        T0,
      ),
    ).rejects.toThrow("Hạn dùng phải sau thời điểm hiện tại.");
    await expect(
      createVoucher(
        admin,
        voucherInput({ validFrom: toDateTimeInputValue(day(-3)), validTo: toDateTimeInputValue(T0) }),
        T0,
      ),
    ).rejects.toThrow("Hạn dùng phải sau thời điểm hiện tại.");
    await expect(
      createVoucher(
        admin,
        voucherInput({ validFrom: toDateTimeInputValue(day(5)), validTo: toDateTimeInputValue(day(5)) }),
        T0,
      ),
    ).rejects.toThrow(/Hạn dùng phải sau ngày bắt đầu/);
    await expect(createVoucher(admin, voucherInput({ validTo: "31/12/2026" }), T0)).rejects.toThrow(
      /Hạn dùng không hợp lệ/,
    );
  });

  it("mức giảm không hợp lệ bị từ chối: % > 100, bằng 0, số lẻ, số tiền kèm mức tối đa; 100% là biên hợp lệ", async () => {
    const before = await db.voucher.count({ where: { adminId: admin.id } });
    await expect(
      createVoucher(admin, voucherInput({ discountType: "PERCENT", discountValue: "101" }), T0),
    ).rejects.toThrow(/tối đa 100%/);
    await expect(createVoucher(admin, voucherInput({ discountValue: "0" }), T0)).rejects.toThrow(
      /Mức giảm phải lớn hơn 0/,
    );
    await expect(createVoucher(admin, voucherInput({ discountValue: "1500.5" }), T0)).rejects.toThrow(
      /số nguyên đồng/,
    );
    await expect(createVoucher(admin, voucherInput({ maxDiscount: "100000" }), T0)).rejects.toThrow(
      /chỉ dùng khi giảm theo phần trăm/,
    );
    await expect(
      createVoucher(
        admin,
        voucherInput({ discountType: "PERCENT", discountValue: "20", maxDiscount: "0" }),
        T0,
      ),
    ).rejects.toThrow(/Mức giảm tối đa phải lớn hơn 0/);
    await expect(createVoucher(admin, voucherInput({ code: "MÃ SAI" }), T0)).rejects.toThrow(/3 – 50 ký tự/);
    await expect(createVoucher(admin, voucherInput({ name: "ab" }), T0)).rejects.toThrow(/tối thiểu 3 ký tự/);
    expect(await db.voucher.count({ where: { adminId: admin.id } })).toBe(before);

    const full = await createVoucher(
      admin,
      voucherInput({ discountType: "PERCENT", discountValue: "100" }),
      T0,
    );
    expect(full.discountValue).toBe(100);
  });

  it("US-03: chỉ Admin tạo được voucher", async () => {
    const student = await data.user("STUDENT");
    for (const actor of [teacher, student, null]) {
      await expect(createVoucher(actor, voucherInput(), T0)).rejects.toBeInstanceOf(ForbiddenError);
    }
  });
});

describe("US-54: tặng voucher cho một hoặc nhiều học viên", () => {
  it("tặng nhiều học viên một lần, chọn trong danh sách và dán email (không phân biệt hoa / thường); trùng thì chỉ tặng một lần", async () => {
    const [s1, s2, s3] = [await data.user("STUDENT"), await data.user("STUDENT"), await data.user("STUDENT")];
    const voucher = await data.voucher(admin.id);
    const result = await grantVoucher(
      admin,
      voucher.id,
      {
        studentIds: [String(s1.id), String(s2.id), String(s2.id)],
        emails: `${s3.email.toUpperCase()}\n${s1.email}`,
      },
      T0,
    );
    expect(result).toEqual({ granted: 3, skipped: [] });
    const rows = await db.studentVoucher.findMany({
      where: { voucherId: voucher.id },
      orderBy: { studentId: "asc" },
    });
    expect(rows.map((r) => [r.studentId, r.status, r.grantedBy, r.usedEnrollmentId])).toEqual(
      [s1.id, s2.id, s3.id].sort((x, y) => x - y).map((id) => [id, "AVAILABLE", admin.id, null]),
    );
    expect(rows.every((r) => r.grantedAt.getTime() === T0.getTime())).toBe(true);
  });

  it("học viên đã có voucher (kể cả đã dùng) thì bỏ qua và báo tên; người mới vẫn được tặng", async () => {
    const holder = await data.user("STUDENT");
    const fresh = await data.user("STUDENT");
    const voucher = await data.voucher(admin.id);
    await grantVoucher(admin, voucher.id, { studentIds: [String(holder.id)] }, T0);
    const result = await grantVoucher(
      admin,
      voucher.id,
      { studentIds: [String(holder.id), String(fresh.id)] },
      T0,
    );
    expect(result).toEqual({ granted: 1, skipped: [`${holder.name} (đã có voucher này)`] });
    expect(await db.studentVoucher.count({ where: { voucherId: voucher.id, studentId: holder.id } })).toBe(1);

    // đã dùng voucher rồi cũng không được tặng lại
    const sv = await db.studentVoucher.findFirstOrThrow({
      where: { voucherId: voucher.id, studentId: holder.id },
    });
    await enroll(holder, [(await plainClass()).id], "FULL", sv.id);
    expect(await grantVoucher(admin, voucher.id, { studentIds: [String(holder.id)] }, T0)).toEqual({
      granted: 0,
      skipped: [`${holder.name} (đã có voucher này)`],
    });
  });

  it("email không phải học viên đang hoạt động và học viên bị khoá thì báo lại, không tặng", async () => {
    const ok = await data.user("STUDENT");
    const lockedById = await data.user("STUDENT", { status: "LOCKED" });
    const lockedByEmail = await data.user("STUDENT", { status: "LOCKED" });
    const unknown = data.email("khong-co-tai-khoan");
    const voucher = await data.voucher(admin.id);
    const result = await grantVoucher(
      admin,
      voucher.id,
      {
        studentIds: [String(ok.id), String(lockedById.id), String(teacher.id)],
        emails: [teacher.email, lockedByEmail.email, unknown].join(", "),
      },
      T0,
    );
    expect(result.granted).toBe(1);
    expect(result.skipped).toEqual(
      expect.arrayContaining([
        `${teacher.email} (không phải học viên đang hoạt động)`,
        `${lockedByEmail.email} (không phải học viên đang hoạt động)`,
        `${unknown} (không phải học viên đang hoạt động)`,
        "2 học viên không còn hoạt động",
      ]),
    );
    expect(result.skipped).toHaveLength(4);
    const holders = await db.studentVoucher.findMany({ where: { voucherId: voucher.id } });
    expect(holders.map((h) => h.studentId)).toEqual([ok.id]);
  });

  it("voucher đã huỷ, đã hết hạn (kể cả đúng giờ hết hạn) hoặc không tồn tại thì không tặng được", async () => {
    const student = await data.user("STUDENT");
    const input = { studentIds: [String(student.id)] };
    const cancelled = await data.voucher(admin.id, { status: "CANCELLED" });
    await expect(grantVoucher(admin, cancelled.id, input, T0)).rejects.toThrow(
      "Voucher đã huỷ, không tặng được.",
    );
    const expired = await data.voucher(admin.id, {
      validFrom: hoursFrom(T0, -48),
      validTo: hoursFrom(T0, -1),
    });
    await expect(grantVoucher(admin, expired.id, input, T0)).rejects.toThrow(
      "Voucher đã hết hạn, không tặng được.",
    );
    const endsNow = await data.voucher(admin.id, { validFrom: hoursFrom(T0, -48), validTo: T0 });
    await expect(grantVoucher(admin, endsNow.id, input, T0)).rejects.toThrow(/hết hạn/);
    await expect(grantVoucher(admin, 2_000_000_000, input, T0)).rejects.toBeInstanceOf(NotFoundError);
    expect(await db.studentVoucher.count({ where: { studentId: student.id } })).toBe(0);

    // voucher chưa tới ngày bắt đầu vẫn tặng trước được
    const upcoming = await data.voucher(admin.id, {
      validFrom: hoursFrom(T0, 48),
      validTo: hoursFrom(T0, 96),
    });
    expect((await grantVoucher(admin, upcoming.id, input, T0)).granted).toBe(1);
  });

  it("phải chọn ít nhất một học viên hoặc nhập email; chỉ Admin được tặng", async () => {
    const voucher = await data.voucher(admin.id);
    await expect(grantVoucher(admin, voucher.id, { studentIds: [], emails: "  \n " }, T0)).rejects.toThrow(
      /ít nhất một học viên hoặc nhập email/,
    );
    const student = await data.user("STUDENT");
    for (const actor of [teacher, student, null]) {
      await expect(
        grantVoucher(actor, voucher.id, { studentIds: [String(student.id)] }, T0),
      ).rejects.toBeInstanceOf(ForbiddenError);
    }
    expect(await db.studentVoucher.count({ where: { voucherId: voucher.id } })).toBe(0);
  });

  it("Admin xem được số đã tặng, số đã dùng và danh sách người giữ voucher", async () => {
    const [a, b] = [await data.user("STUDENT"), await data.user("STUDENT")];
    const voucher = await data.voucher(admin.id);
    await grantVoucher(admin, voucher.id, { studentIds: [String(a.id), String(b.id)] }, T0);
    const svA = await db.studentVoucher.findFirstOrThrow({
      where: { voucherId: voucher.id, studentId: a.id },
    });
    const orderId = await enroll(a, [(await plainClass()).id], "FULL", svA.id);
    const detail = await adminGetVoucher(admin, voucher.id);
    expect(detail).toMatchObject({ id: voucher.id, grantedCount: 2, usedCount: 1 });
    expect(detail.holders.find((h) => h.studentId === a.id)).toMatchObject({
      email: a.email,
      status: "USED",
      usedEnrollmentId: orderId,
    });
    expect(detail.holders.find((h) => h.studentId === b.id)).toMatchObject({
      status: "AVAILABLE",
      usedEnrollmentId: null,
    });
    const listed = (await adminListVouchers(admin)).find((item) => item.id === voucher.id);
    expect(listed).toMatchObject({ grantedCount: 2, usedCount: 1 });
    await expect(adminGetVoucher(a, voucher.id)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(adminGetVoucher(admin, 2_000_000_000)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("hai lần tặng đồng thời cho cùng học viên: học viên chỉ nhận một voucher", async () => {
    const student = await data.user("STUDENT");
    const voucher = await data.voucher(admin.id);
    const input = { studentIds: [String(student.id)] };
    const results = await Promise.all([
      grantVoucher(admin, voucher.id, input, T0),
      grantVoucher(admin, voucher.id, input, T0),
    ]);
    expect(results.map((r) => r.granted).sort()).toEqual([0, 1]);
    expect(await db.studentVoucher.count({ where: { voucherId: voucher.id, studentId: student.id } })).toBe(
      1,
    );
  });
});

describe("US-54: huỷ mẫu voucher", () => {
  it("mẫu chưa ai dùng thì huỷ được; voucher đã tặng chuyển sang nhóm hết hạn / bị huỷ và không dùng được nữa", async () => {
    const student = await data.user("STUDENT");
    const { voucher, studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    await cancelVoucher(admin, voucher.id);
    expect((await db.voucher.findUniqueOrThrow({ where: { id: voucher.id } })).status).toBe("CANCELLED");

    const wallet = await studentWallet(student);
    expect(wallet.expired.map((item) => item.studentVoucherId)).toEqual([studentVoucherId]);
    expect(wallet.usable).toEqual([]);
    await expect(enroll(student, [(await plainClass()).id], "FULL", studentVoucherId)).rejects.toThrow(
      "Voucher đã bị huỷ.",
    );
    await expect(cancelVoucher(admin, voucher.id)).rejects.toThrow(/đã huỷ trước đó/);
  });

  it("đã có học viên dùng (kể cả đơn chưa thanh toán đang giữ voucher) thì không huỷ được", async () => {
    const student = await data.user("STUDENT");
    const { voucher, studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    await enroll(student, [(await plainClass()).id], "FULL", studentVoucherId);
    await expect(cancelVoucher(admin, voucher.id)).rejects.toThrow(/đã được dùng 1 lần, không huỷ được/);
    expect((await db.voucher.findUniqueOrThrow({ where: { id: voucher.id } })).status).toBe("ACTIVE");
  });

  it("voucher được trả về ví sau khi huỷ đơn thì lại huỷ được mẫu", async () => {
    const student = await data.user("STUDENT");
    const { voucher, studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    const orderId = await enroll(student, [(await plainClass()).id], "FULL", studentVoucherId);
    await cancelEnrollment(student, orderId);
    await expect(cancelVoucher(admin, voucher.id)).resolves.toBeUndefined();
  });

  // US-54, NFR-03: createEnrollment khoá chia sẻ dòng voucher nên Admin huỷ mẫu phải chờ đơn commit rồi mới đếm lượt dùng.
  // Test giữ khoá dòng `student` để createEnrollment dừng ngay sau khi đã đọc voucher (lúc ghi đơn, kiểm tra khoá ngoại
  // tới student), rồi cho Admin huỷ mẫu — tái hiện tất định cuộc đua cũ (lỗi đã sửa ngày 06/12).
  it("Admin huỷ mẫu đúng lúc học viên đang tạo đơn dùng voucher đó: không có voucher vừa bị huỷ vừa đã dùng", async () => {
    const student = await data.user("STUDENT");
    const klass = await plainClass();
    const { voucher, studentVoucherId } = await data.walletVoucher(admin.id, student.id);

    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    let locked!: () => void;
    const lockTaken = new Promise<void>((resolve) => (locked = resolve));
    const holder = db.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT user_id FROM student WHERE user_id = ${student.id} FOR UPDATE`;
        locked();
        await gate;
      },
      { timeout: 20_000 },
    );
    await lockTaken;

    const enrolling = enroll(student, [klass.id], "FULL", studentVoucherId);
    enrolling.catch(() => undefined);
    // Chờ tới khi createEnrollment bị chặn ở khoá (đã qua bước đọc và khoá voucher trong ví).
    for (let i = 0; i < 150; i++) {
      const [row] = await db.$queryRaw<{ n: bigint }[]>`
        SELECT count(*) AS n FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'`;
      if (Number(row!.n) > 0) break;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    const cancelling = cancelVoucher(admin, voucher.id);
    cancelling.catch(() => undefined);
    // Cài đặt đúng thì việc huỷ phải chờ đơn xong; cài đặt hiện tại thì huỷ xong ngay.
    await Promise.race([
      cancelling.catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, 1_500)),
    ]);
    release();
    await Promise.allSettled([enrolling, cancelling, holder]);

    const template = await db.voucher.findUniqueOrThrow({ where: { id: voucher.id } });
    const sv = await owned(studentVoucherId);
    expect({ template: template.status, owned: sv.status }).not.toEqual({
      template: "CANCELLED",
      owned: "USED",
    });
  });

  it("voucher không tồn tại thì báo không tìm thấy; chỉ Admin được huỷ", async () => {
    await expect(cancelVoucher(admin, 2_000_000_000)).rejects.toBeInstanceOf(NotFoundError);
    const voucher = await data.voucher(admin.id);
    for (const actor of [teacher, await data.user("STUDENT"), null]) {
      await expect(cancelVoucher(actor, voucher.id)).rejects.toBeInstanceOf(ForbiddenError);
    }
    expect((await db.voucher.findUniqueOrThrow({ where: { id: voucher.id } })).status).toBe("ACTIVE");
  });
});

describe("US-55: ví voucher chia ba nhóm", () => {
  it("còn dùng được (kể cả chưa tới ngày bắt đầu) · đã dùng · hết hạn hoặc bị huỷ; chỉ thấy voucher của mình", async () => {
    const student = await data.user("STUDENT");
    const other = await data.user("STUDENT");
    const now = new Date();
    const course = await data.course(admin.id, "PUBLISHED", `Python ví ${data.tag}`);
    const usable = await data.walletVoucher(admin.id, student.id, {
      scope: "COURSE",
      courseIds: [course.id],
      discountType: "PERCENT",
      discountValue: 25,
    });
    const upcoming = await data.walletVoucher(admin.id, student.id, {
      validFrom: hoursFrom(now, 48),
      validTo: hoursFrom(now, 96),
    });
    const used = await data.walletVoucher(admin.id, student.id);
    const orderId = await enroll(student, [(await plainClass()).id], "FULL", used.studentVoucherId);
    const expired = await data.walletVoucher(admin.id, student.id, {
      validFrom: hoursFrom(now, -48),
      validTo: hoursFrom(now, -1),
    });
    const cancelled = await data.walletVoucher(admin.id, student.id, { status: "CANCELLED" });
    await data.walletVoucher(admin.id, other.id);

    const wallet = await studentWallet(student, now);
    const ids = (items: { studentVoucherId: number }[]) =>
      items.map((i) => i.studentVoucherId).sort((a, b) => a - b);
    expect(ids(wallet.usable)).toEqual(
      [usable.studentVoucherId, upcoming.studentVoucherId].sort((a, b) => a - b),
    );
    expect(ids(wallet.used)).toEqual([used.studentVoucherId]);
    expect(ids(wallet.expired)).toEqual(
      [expired.studentVoucherId, cancelled.studentVoucherId].sort((a, b) => a - b),
    );
    expect(wallet.used[0]).toMatchObject({ status: "USED", usedEnrollmentId: orderId });
    // mỗi voucher kèm mức giảm, điều kiện, hạn dùng và các môn áp dụng
    expect(wallet.usable.find((i) => i.studentVoucherId === usable.studentVoucherId)?.voucher).toMatchObject({
      scope: "COURSE",
      discountType: "PERCENT",
      discountValue: 25,
      validTo: usable.voucher.validTo,
      courses: [{ id: course.id, name: `Python ví ${data.tag}` }],
    });

    // voucher dùng được ngay lúc này (giỏ đăng ký) không gồm voucher chưa tới ngày
    expect((await studentUsableVouchers(student, now)).map((i) => i.studentVoucherId)).toEqual([
      usable.studentVoucherId,
    ]);
  });

  it("biên hạn dùng: đúng giờ hết hạn thì chuyển sang nhóm hết hạn", async () => {
    const student = await data.user("STUDENT");
    const { voucher, studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    const before = await studentWallet(student, new Date(voucher.validTo.getTime() - 1));
    expect(before.usable.map((i) => i.studentVoucherId)).toEqual([studentVoucherId]);
    const at = await studentWallet(student, voucher.validTo);
    expect(at.expired.map((i) => i.studentVoucherId)).toEqual([studentVoucherId]);
  });

  it("US-03: chỉ học viên xem được ví của mình", async () => {
    await expect(studentWallet(admin)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(studentWallet(teacher)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(studentWallet(null)).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("US-56, BR-28, G-8: dùng voucher khi tạo đơn trả đủ", () => {
  it("voucher hoá đơn: mọi dòng giảm bằng voucher, bỏ mọi khuyến mãi, chia theo tỉ lệ giá gốc (G-7); voucher được giữ cho đơn", async () => {
    const { py01, dbB03 } = await q97Cart();
    const student = await data.user("STUDENT");
    const { studentVoucherId, voucher } = await data.walletVoucher(admin.id, student.id);
    const now = new Date();
    const id = await enroll(student, [py01.id, dbB03.id], "FULL", studentVoucherId, now);

    const order = await loadOrder(id);
    expect(order).toMatchObject({
      originalTotal: 3_500_000,
      discountTotal: 300_000,
      tuition: 3_200_000,
      deposit: 0,
    });
    expect(linePrices(order)).toEqual([
      ["VOUCHER", null, 171_428, 1_828_572],
      ["VOUCHER", null, 128_572, 1_371_428],
    ]);
    expect(await owned(studentVoucherId)).toMatchObject({
      status: "USED",
      usedEnrollmentId: id,
      usedAt: now,
    });

    // hoá đơn ghi rõ voucher đã dùng và từng dòng giảm; trả đúng 3.200.000 ₫
    const view = await studentGetOrder(student, id);
    expect(view).toMatchObject({
      voucher: { code: voucher.code, scope: "ORDER" },
      amountDue: 3_200_000,
      priceChanged: false,
    });
    expect(view.lines.map((l) => [l.discountSource, l.discountAmount])).toEqual([
      ["VOUCHER", 171_428],
      ["VOUCHER", 128_572],
    ]);
    expect(await paySimulated(student, { enrollmentId: id, expectedAmount: 3_200_000 })).toEqual({
      amount: 3_200_000,
      status: "PAID",
    });
    const paid = await loadOrder(id);
    expect(paid.payments.map((p) => [p.paymentType, p.amount])).toEqual([["FULL", 3_200_000]]);
    expect(linePrices(paid)).toEqual(linePrices(order));
    expect((await owned(studentVoucherId)).status).toBe("USED");
  });

  it("Q-97 voucher môn Python 25%: lớp Python giảm theo voucher và bỏ khuyến mãi, lớp CSDL giữ khuyến mãi → 2.850.000 ₫", async () => {
    const { python, dbPromo, py01, dbB03 } = await q97Cart();
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id, {
      scope: "COURSE",
      courseIds: [python.id],
      discountType: "PERCENT",
      discountValue: 25,
    });
    const id = await enroll(student, [py01.id, dbB03.id], "FULL", studentVoucherId);
    const order = await loadOrder(id);
    expect(linePrices(order)).toEqual([
      ["VOUCHER", null, 500_000, 1_500_000],
      ["PROMOTION", dbPromo.id, 150_000, 1_350_000],
    ]);
    expect(order).toMatchObject({ originalTotal: 3_500_000, discountTotal: 650_000, tuition: 2_850_000 });
    await payDue(student, id);
    expect((await loadOrder(id)).payments[0]!.amount).toBe(2_850_000);
  });

  it("giỏ hiện hai tổng để học viên tự chọn: khuyến mãi 2.950.000 ₫ so với voucher môn 2.850.000 ₫ / voucher hoá đơn 3.200.000 ₫", async () => {
    const { python, py01, dbB03 } = await q97Cart();
    const student = await data.user("STUDENT");
    const courseVoucher = await data.walletVoucher(admin.id, student.id, {
      scope: "COURSE",
      courseIds: [python.id],
      discountType: "PERCENT",
      discountValue: 25,
    });
    const orderVoucher = await data.walletVoucher(admin.id, student.id);
    const otherCourse = await data.course(admin.id, "PUBLISHED");
    const unrelated = await data.walletVoucher(admin.id, student.id, {
      scope: "COURSE",
      courseIds: [otherCourse.id],
    });

    const noVoucher = await getCartPreview(student, [py01.id, dbB03.id]);
    expect(noVoucher.full.tuition).toBe(2_950_000);
    expect(noVoucher.voucher).toBeNull();
    expect(noVoucher.vouchers.map((v) => v.studentVoucherId).sort((a, b) => a - b)).toEqual(
      [courseVoucher.studentVoucherId, orderVoucher.studentVoucherId, unrelated.studentVoucherId].sort(
        (a, b) => a - b,
      ),
    );

    const withCourse = await getCartPreview(
      student,
      [py01.id, dbB03.id],
      new Date(),
      courseVoucher.studentVoucherId,
    );
    expect(withCourse.full.tuition).toBe(2_950_000);
    expect(withCourse.voucher).toMatchObject({
      problem: null,
      totals: { tuition: 2_850_000, discountTotal: 650_000 },
    });

    const withOrder = await getCartPreview(
      student,
      [py01.id, dbB03.id],
      new Date(),
      orderVoucher.studentVoucherId,
    );
    expect(withOrder.voucher?.totals.tuition).toBe(3_200_000);
    expect(withOrder.voucher?.prices[py01.id]).toMatchObject({
      discountSource: "VOUCHER",
      discountAmount: 171_428,
    });

    const withUnrelated = await getCartPreview(
      student,
      [py01.id, dbB03.id],
      new Date(),
      unrelated.studentVoucherId,
    );
    expect(withUnrelated.voucher?.problem).toBe("Voucher không áp dụng cho môn nào trong giỏ.");

    // xem trước không giữ voucher
    expect((await owned(courseVoucher.studentVoucherId)).status).toBe("AVAILABLE");
  });

  it("BR-27, Q-57: đơn đặt cọc không dùng được voucher; voucher vẫn còn trong ví, không tạo đơn", async () => {
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    await expect(enroll(student, [(await plainClass()).id], "DEPOSIT", studentVoucherId)).rejects.toThrow(
      "Chỉ đơn trả đủ mới dùng được voucher.",
    );
    expect(await owned(studentVoucherId)).toMatchObject({ status: "AVAILABLE", usedEnrollmentId: null });
    expect(await db.enrollment.count({ where: { studentId: student.id } })).toBe(0);
  });

  it("BR-20: voucher của học viên khác hoặc không tồn tại thì báo không tìm thấy", async () => {
    const owner = await data.user("STUDENT");
    const thief = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, owner.id);
    const klass = await plainClass();
    await expect(enroll(thief, [klass.id], "FULL", studentVoucherId)).rejects.toBeInstanceOf(NotFoundError);
    await expect(enroll(thief, [klass.id], "FULL", 2_000_000_000)).rejects.toBeInstanceOf(NotFoundError);
    // giỏ cũng không tính giá theo voucher của người khác
    const preview = await getCartPreview(thief, [klass.id], new Date(), studentVoucherId);
    expect(preview.voucher).toBeNull();
    expect(preview.vouchers).toEqual([]);
    expect(await owned(studentVoucherId)).toMatchObject({ status: "AVAILABLE", usedEnrollmentId: null });
    expect(await db.enrollment.count({ where: { studentId: thief.id } })).toBe(0);
  });

  it("BR-30: voucher đã dùng không dùng lại được cho đơn khác", async () => {
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    const first = await enroll(student, [(await plainClass()).id], "FULL", studentVoucherId);
    await expect(enroll(student, [(await plainClass()).id], "FULL", studentVoucherId)).rejects.toThrow(
      "Voucher đã được dùng.",
    );
    expect(await owned(studentVoucherId)).toMatchObject({ status: "USED", usedEnrollmentId: first });
    expect(await db.enrollment.count({ where: { studentId: student.id } })).toBe(1);
  });

  it("BR-28: CSDL không cho hai voucher cùng gắn vào một đơn, và USED phải đi kèm đơn đã dùng", async () => {
    const student = await data.user("STUDENT");
    const one = await data.walletVoucher(admin.id, student.id);
    const two = await data.walletVoucher(admin.id, student.id);
    const orderId = await enroll(student, [(await plainClass()).id], "FULL", one.studentVoucherId);
    await expect(
      db.studentVoucher.update({
        where: { id: two.studentVoucherId },
        data: { status: "USED", usedEnrollmentId: orderId, usedAt: new Date() },
      }),
    ).rejects.toThrow();
    await expect(
      db.studentVoucher.update({ where: { id: two.studentVoucherId }, data: { status: "USED" } }),
    ).rejects.toThrow();
    expect((await owned(two.studentVoucherId)).status).toBe("AVAILABLE");
  });

  it("chưa đạt giá trị đơn tối thiểu (tính theo giá gốc) thì bị từ chối, voucher vẫn AVAILABLE; đúng bằng mức tối thiểu thì dùng được", async () => {
    const { py01, dbB03 } = await q97Cart();
    const student = await data.user("STUDENT");
    const tooHigh = await data.walletVoucher(admin.id, student.id, { minOrderValue: 3_500_001 });
    await expect(enroll(student, [py01.id, dbB03.id], "FULL", tooHigh.studentVoucherId)).rejects.toThrow(
      "Voucher cần đơn tối thiểu 3.500.001 ₫ (tính theo giá gốc).",
    );
    expect(await owned(tooHigh.studentVoucherId)).toMatchObject({
      status: "AVAILABLE",
      usedEnrollmentId: null,
    });
    expect(await db.enrollment.count({ where: { studentId: student.id } })).toBe(0);

    // giá sau khuyến mãi chỉ 2.950.000 ₫ nhưng giá gốc 3.500.000 ₫ đạt mức tối thiểu
    const exact = await data.walletVoucher(admin.id, student.id, { minOrderValue: 3_500_000 });
    const id = await enroll(student, [py01.id, dbB03.id], "FULL", exact.studentVoucherId);
    expect((await loadOrder(id)).tuition).toBe(3_200_000);
  });

  it("voucher chưa tới ngày bắt đầu hoặc đã hết hạn thì không dùng được", async () => {
    const student = await data.user("STUDENT");
    const now = new Date();
    const klass = await plainClass();
    const upcoming = await data.walletVoucher(admin.id, student.id, {
      validFrom: hoursFrom(now, 2),
      validTo: hoursFrom(now, 48),
    });
    await expect(enroll(student, [klass.id], "FULL", upcoming.studentVoucherId, now)).rejects.toThrow(
      "Voucher chưa tới ngày dùng.",
    );
    const expired = await data.walletVoucher(admin.id, student.id, {
      validFrom: hoursFrom(now, -48),
      validTo: hoursFrom(now, -1),
    });
    await expect(enroll(student, [klass.id], "FULL", expired.studentVoucherId, now)).rejects.toThrow(
      "Voucher đã hết hạn.",
    );
    expect(await db.enrollment.count({ where: { studentId: student.id } })).toBe(0);
  });

  it("voucher môn không áp dụng cho lớp nào trong giỏ thì bị từ chối", async () => {
    const student = await data.user("STUDENT");
    const otherCourse = await data.course(admin.id, "PUBLISHED");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id, {
      scope: "COURSE",
      courseIds: [otherCourse.id],
    });
    await expect(enroll(student, [(await plainClass()).id], "FULL", studentVoucherId)).rejects.toThrow(
      "Voucher không áp dụng cho môn nào trong giỏ.",
    );
    expect((await owned(studentVoucherId)).status).toBe("AVAILABLE");
  });

  it("mã voucher không hợp lệ bị từ chối; bỏ trống thì đơn không dùng voucher và vẫn được khuyến mãi", async () => {
    const student = await data.user("STUDENT");
    const { py01, pyPromo } = await q97Cart();
    await expect(enroll(student, [py01.id], "FULL", "abc")).rejects.toThrow(/Voucher không hợp lệ/);
    await expect(enroll(student, [py01.id], "FULL", "-1")).rejects.toThrow();
    const id = await enroll(student, [py01.id], "FULL", "");
    expect(linePrices(await loadOrder(id))).toEqual([["PROMOTION", pyPromo.id, 400_000, 1_600_000]]);
    expect(await db.studentVoucher.count({ where: { usedEnrollmentId: id } })).toBe(0);
  });

  it("NFR-03: lớp trong giỏ bị lỗi thì không tạo đơn và voucher không bị giữ", async () => {
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    const ok = await plainClass();
    const closed = await plainClass({ status: "CANCELLED" });
    await expect(enroll(student, [ok.id, closed.id], "FULL", studentVoucherId)).rejects.toThrow(
      /không còn nhận đăng ký/,
    );
    expect((await owned(studentVoucherId)).status).toBe("AVAILABLE");
  });

  it("US-58, BR-22: còn đơn mới đặt cọc thì dùng voucher cũng không tạo được đơn mới", async () => {
    const student = await data.user("STUDENT");
    await payDue(student, await enroll(student, [(await plainClass()).id], "DEPOSIT"));
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    await expect(enroll(student, [(await plainClass()).id], "FULL", studentVoucherId)).rejects.toThrow(
      DEBT_BLOCK_MESSAGE,
    );
    expect((await owned(studentVoucherId)).status).toBe("AVAILABLE");
  });

  it("hai đơn tạo đồng thời với cùng một voucher: chỉ một đơn thành công, voucher gắn với đơn đó", async () => {
    for (let round = 0; round < 3; round++) {
      const student = await data.user("STUDENT");
      const { studentVoucherId } = await data.walletVoucher(admin.id, student.id);
      const [a, b] = [await plainClass(), await plainClass()];
      const results = await Promise.allSettled([
        enroll(student, [a.id], "FULL", studentVoucherId),
        enroll(student, [b.id], "FULL", studentVoucherId),
      ]);
      const ok = results.filter((r): r is PromiseFulfilledResult<number> => r.status === "fulfilled");
      const failed = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
      expect(ok).toHaveLength(1);
      expect(failed).toHaveLength(1);
      expect(String(failed[0]!.reason)).toMatch(/Voucher đã được dùng/);
      expect(await owned(studentVoucherId)).toMatchObject({ status: "USED", usedEnrollmentId: ok[0]!.value });
      expect(await db.enrollment.count({ where: { studentId: student.id } })).toBe(1);
    }
  });
});

describe("BR-29, G-8: tính lại giá lúc thanh toán đơn có voucher", () => {
  it("voucher môn: khuyến mãi của lớp khác môn hết hạn sau khi tạo đơn thì lớp đó về giá gốc, lớp dùng voucher giữ nguyên", async () => {
    const now = new Date();
    // Khuyến mãi chạy từ 3 giờ trước tới 1 giờ trước; đơn tạo lúc 2 giờ trước, thanh toán bây giờ.
    const { python, py01, dbB03 } = await q97Cart({ startAt: hoursFrom(now, -3), endAt: hoursFrom(now, -1) });
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id, {
      scope: "COURSE",
      courseIds: [python.id],
      discountType: "PERCENT",
      discountValue: 25,
    });
    const id = await enroll(student, [py01.id, dbB03.id], "FULL", studentVoucherId, hoursFrom(now, -2));
    expect((await loadOrder(id)).tuition).toBe(2_850_000);

    const view = await studentGetOrder(student, id, now);
    expect(view).toMatchObject({ amountDue: 3_000_000, priceChanged: true });
    await expect(paySimulated(student, { enrollmentId: id, expectedAmount: 2_850_000 }, now)).rejects.toThrow(
      /3\.000\.000/,
    );
    await paySimulated(student, { enrollmentId: id, expectedAmount: 3_000_000 }, now);
    const order = await loadOrder(id);
    expect(order).toMatchObject({ status: "PAID", tuition: 3_000_000, discountTotal: 500_000 });
    expect(linePrices(order)).toEqual([
      ["VOUCHER", null, 500_000, 1_500_000],
      ["NONE", null, 0, 1_500_000],
    ]);
    expect((await owned(studentVoucherId)).status).toBe("USED");
  });

  it("voucher hoá đơn: khuyến mãi hết hạn sau khi tạo đơn thì giá không đổi", async () => {
    const now = new Date();
    const { py01, dbB03 } = await q97Cart({ startAt: hoursFrom(now, -3), endAt: hoursFrom(now, -1) });
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    const id = await enroll(student, [py01.id, dbB03.id], "FULL", studentVoucherId, hoursFrom(now, -2));
    const view = await studentGetOrder(student, id, now);
    expect(view).toMatchObject({ amountDue: 3_200_000, priceChanged: false });
    await paySimulated(student, { enrollmentId: id, expectedAmount: 3_200_000 }, now);
    expect(linePrices(await loadOrder(id))).toEqual([
      ["VOUCHER", null, 171_428, 1_828_572],
      ["VOUCHER", null, 128_572, 1_371_428],
    ]);
  });

  it("voucher hoá đơn: khuyến mãi bắt đầu sau khi tạo đơn cũng không được cộng thêm vào dòng nào (không cộng dồn)", async () => {
    const now = new Date();
    // Khuyến mãi bắt đầu 1 giờ trước, đơn tạo 2 giờ trước. Voucher 1 ₫ để dòng đầu nhận phần chia 0 ₫ (vẫn ghi
    // VOUCHER vì thuộc phạm vi voucher): dòng đó không được lấy khuyến mãi vì đơn đã dùng voucher hoá đơn.
    const { py01, dbB03 } = await q97Cart({ startAt: hoursFrom(now, -1), endAt: hoursFrom(now, 24) });
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id, { discountValue: 1 });
    const id = await enroll(student, [py01.id, dbB03.id], "FULL", studentVoucherId, hoursFrom(now, -2));
    expect(linePrices(await loadOrder(id))).toEqual([
      ["VOUCHER", null, 0, 2_000_000],
      ["VOUCHER", null, 1, 1_499_999],
    ]);
    const view = await studentGetOrder(student, id, now);
    expect(view).toMatchObject({ amountDue: 3_499_999, priceChanged: false });
    await paySimulated(student, { enrollmentId: id, expectedAmount: 3_499_999 }, now);
    const order = await loadOrder(id);
    expect(order.details.every((d) => d.promotionId === null && d.discountSource !== "PROMOTION")).toBe(true);
  });

  // G-8: lớp thuộc môn của voucher môn mà phần chia voucher bằng 0 ₫ vẫn ghi VOUCHER, nên lúc thanh toán không bị cộng
  // khuyến mãi của môn (lỗi cũ: ghi NONE rồi bị cộng khuyến mãi; đã sửa ngày 06/12).
  it("voucher môn: lớp thuộc môn voucher có phần chia 0 ₫ không được cộng khuyến mãi khi thanh toán", async () => {
    const now = new Date();
    const python = await data.course(admin.id, "PUBLISHED");
    await data.promotion(admin.id, {
      courseIds: [python.id],
      discountValue: 20,
      startAt: hoursFrom(now, -1),
      endAt: hoursFrom(now, 24),
    });
    const pyA = await newClass(python.id, { tuitionFee: 2_000_000 });
    const pyB = await newClass(python.id, { tuitionFee: 2_000_000 });
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id, {
      scope: "COURSE",
      courseIds: [python.id],
      discountValue: 1,
    });
    const id = await enroll(student, [pyA.id, pyB.id], "FULL", studentVoucherId, now);
    expect((await loadOrder(id)).tuition).toBe(3_999_999);
    const view = await studentGetOrder(student, id, now);
    expect(view).toMatchObject({ amountDue: 3_999_999, priceChanged: false });
  });
});

describe("US-58, BR-30: trả voucher khi huỷ đơn hoặc huỷ lớp", () => {
  it("huỷ đơn chưa thanh toán: voucher về ví (AVAILABLE, bỏ liên kết đơn) và dùng lại được cho đơn mới", async () => {
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    const klass = await plainClass();
    const first = await enroll(student, [klass.id], "FULL", studentVoucherId);
    await cancelEnrollment(student, first);
    expect((await loadOrder(first)).status).toBe("CANCELLED");
    expect(await owned(studentVoucherId)).toMatchObject({
      status: "AVAILABLE",
      usedEnrollmentId: null,
      usedAt: null,
    });
    expect((await studentWallet(student)).usable.map((i) => i.studentVoucherId)).toEqual([studentVoucherId]);

    const second = await enroll(student, [klass.id], "FULL", studentVoucherId);
    expect(await owned(studentVoucherId)).toMatchObject({ status: "USED", usedEnrollmentId: second });
    expect((await loadOrder(second)).tuition).toBe(1_700_000);
  });

  it("voucher đã quá hạn lúc huỷ đơn vẫn được trả về nhưng nằm ở nhóm hết hạn và không dùng được", async () => {
    const student = await data.user("STUDENT");
    const { voucher, studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    const id = await enroll(student, [(await plainClass()).id], "FULL", studentVoucherId);
    const now = new Date();
    await db.voucher.update({
      where: { id: voucher.id },
      data: { validFrom: hoursFrom(now, -48), validTo: hoursFrom(now, -1) },
    });
    await cancelEnrollment(student, id);
    expect((await owned(studentVoucherId)).status).toBe("AVAILABLE");
    const wallet = await studentWallet(student);
    expect(wallet.expired.map((i) => i.studentVoucherId)).toEqual([studentVoucherId]);
    expect(wallet.usable).toEqual([]);
    await expect(enroll(student, [(await plainClass()).id], "FULL", studentVoucherId)).rejects.toThrow(
      "Voucher đã hết hạn.",
    );
  });

  it("đơn đã thanh toán thì không huỷ được ở đây, voucher vẫn USED; học viên khác không huỷ được đơn", async () => {
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    const id = await enroll(student, [(await plainClass()).id], "FULL", studentVoucherId);
    await expect(cancelEnrollment(await data.user("STUDENT"), id)).rejects.toBeInstanceOf(NotFoundError);
    expect((await owned(studentVoucherId)).status).toBe("USED");
    await payDue(student, id);
    await expect(cancelEnrollment(student, id)).rejects.toThrow(/Chỉ huỷ được đơn chưa thanh toán/);
    expect(await owned(studentVoucherId)).toMatchObject({ status: "USED", usedEnrollmentId: id });
  });

  it("lớp bị huỷ vì không đủ sĩ số: hoàn đúng số đã trả sau giảm (G-6) và trả voucher về ví", async () => {
    const klass = await plainClass({ minStudents: 2, tuitionFee: 2_000_000 });
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    const id = await enroll(student, [klass.id], "FULL", studentVoucherId);
    expect(await payDue(student, id)).toEqual({ amount: 1_700_000, status: "PAID" });

    await reachStartDate(klass.id);
    const result = await settleClasses(new Date());
    expect(result.cancelled).toContain(klass.id);

    const order = await loadOrder(id);
    expect(order.status).toBe("CANCELLED");
    expect(order.details[0]!.status).toBe("CANCELLED");
    expect(order.payments.filter((p) => p.paymentType === "REFUND").map((p) => p.amount)).toEqual([
      1_700_000,
    ]);
    expect(await owned(studentVoucherId)).toMatchObject({
      status: "AVAILABLE",
      usedEnrollmentId: null,
      usedAt: null,
    });
    expect((await studentWallet(student)).usable.map((i) => i.studentVoucherId)).toEqual([studentVoucherId]);
  });

  it("đơn hai lớp dùng voucher hoá đơn, chỉ một lớp bị huỷ: hoàn phần sau giảm của lớp đó, voucher vẫn USED, tổng đơn tính lại", async () => {
    const cancelled = await plainClass({ minStudents: 2, tuitionFee: 2_000_000 });
    const kept = await plainClass({ minStudents: 1, tuitionFee: 1_500_000 });
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    const id = await enroll(student, [cancelled.id, kept.id], "FULL", studentVoucherId);
    expect(await payDue(student, id)).toEqual({ amount: 3_200_000, status: "PAID" });

    await reachStartDate(cancelled.id);
    await settleClasses(new Date());

    const order = await loadOrder(id);
    expect(order.payments.filter((p) => p.paymentType === "REFUND").map((p) => p.amount)).toEqual([
      1_828_572,
    ]);
    expect(order.details.map((d) => [d.classId, d.status])).toEqual([
      [cancelled.id, "CANCELLED"],
      [kept.id, "STUDYING"],
    ]);
    expect(order).toMatchObject({
      status: "PAID",
      originalTotal: 1_500_000,
      discountTotal: 128_572,
      tuition: 1_371_428,
    });
    expect(await owned(studentVoucherId)).toMatchObject({ status: "USED", usedEnrollmentId: id });
  });

  it("voucher môn: lớp dùng voucher bị huỷ, lớp còn lại chỉ có khuyến mãi → hoàn phần sau voucher và trả voucher về ví", async () => {
    const python = await data.course(admin.id, "PUBLISHED");
    const database = await data.course(admin.id, "PUBLISHED");
    const now = new Date();
    await data.promotion(admin.id, {
      courseIds: [database.id],
      discountValue: 10,
      startAt: hoursFrom(now, -1),
      endAt: hoursFrom(now, 24),
    });
    const pyClass = await newClass(python.id, { minStudents: 2, tuitionFee: 2_000_000 });
    const dbClass = await newClass(database.id, { minStudents: 1, tuitionFee: 1_500_000 });
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id, {
      scope: "COURSE",
      courseIds: [python.id],
      discountType: "PERCENT",
      discountValue: 25,
    });
    const id = await enroll(student, [pyClass.id, dbClass.id], "FULL", studentVoucherId);
    expect(await payDue(student, id)).toEqual({ amount: 2_850_000, status: "PAID" });

    await reachStartDate(pyClass.id);
    await settleClasses(new Date());

    const order = await loadOrder(id);
    expect(order.payments.filter((p) => p.paymentType === "REFUND").map((p) => p.amount)).toEqual([
      1_500_000,
    ]);
    expect(order).toMatchObject({ status: "PAID", tuition: 1_350_000 });
    expect(await owned(studentVoucherId)).toMatchObject({ status: "AVAILABLE", usedEnrollmentId: null });
  });

  it("đơn chưa thanh toán dùng voucher mà lớp đã chốt sĩ số: dòng bị huỷ, đơn huỷ và voucher về ví", async () => {
    const klass = await plainClass({ minStudents: 1 });
    const buyer = await data.user("STUDENT");
    await payDue(buyer, await enroll(buyer, [klass.id], "FULL"));
    const student = await data.user("STUDENT");
    const { studentVoucherId } = await data.walletVoucher(admin.id, student.id);
    const id = await enroll(student, [klass.id], "FULL", studentVoucherId);

    await reachStartDate(klass.id);
    await settleClasses(new Date());

    expect((await db.class.findUniqueOrThrow({ where: { id: klass.id } })).status).toBe("ONGOING");
    const order = await loadOrder(id);
    expect(order.status).toBe("CANCELLED");
    expect(order.payments).toEqual([]);
    expect(await owned(studentVoucherId)).toMatchObject({ status: "AVAILABLE", usedEnrollmentId: null });
  });
});
