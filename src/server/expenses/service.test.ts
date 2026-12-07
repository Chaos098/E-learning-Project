// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// US-59 (khoản chi, BR-19), US-60 (thu chi khớp giao dịch, G-9, BR-25), US-61 (theo môn).
// Số liệu thu chi dùng năm 2031 để không lẫn với dữ liệu mẫu.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import type { Actor } from "@/server/auth/roles";
import { BusinessError, ForbiddenError, NotFoundError } from "@/server/errors";
import { adminListExpenses } from "@/server/expenses/queries";
import { createExpense, updateExpense, voidExpense } from "@/server/expenses/service";
import { courseReport, financeReport } from "@/server/reports/queries";
import { TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let student: Actor;
const YEAR = 2031;

beforeAll(async () => {
  admin = await data.user("ADMIN");
  student = await data.user("STUDENT");
});

afterAll(async () => {
  await data.cleanup();
});

const expense = (overrides: Record<string, string> = {}) => ({
  expenseDate: `${YEAR}-02-10`,
  category: "Mặt bằng",
  amount: "15.000.000",
  note: `test ${data.tag}`,
  ...overrides,
});

describe("US-59: khoản chi khác", () => {
  it("Admin ghi khoản chi: lưu người nhập, tiền là số nguyên VND", async () => {
    const created = await createExpense(admin, expense());
    expect(created).toMatchObject({
      amount: 15_000_000,
      category: "Mặt bằng",
      status: "ACTIVE",
      adminName: admin.name,
    });
    expect(created.expenseDate.toISOString().slice(0, 10)).toBe(`${YEAR}-02-10`);
  });

  it("số tiền phải lớn hơn 0, ngày phải hợp lệ, loại chi tối thiểu 2 ký tự", async () => {
    await expect(createExpense(admin, expense({ amount: "0" }))).rejects.toThrow("Số tiền phải lớn hơn 0.");
    await expect(createExpense(admin, expense({ amount: "1500.5" }))).rejects.toThrow();
    await expect(createExpense(admin, expense({ expenseDate: "31/02/2031" }))).rejects.toThrow();
    await expect(createExpense(admin, expense({ category: "A" }))).rejects.toThrow(
      "Loại chi tối thiểu 2 ký tự.",
    );
  });

  it("BR-19: nhập sai thì huỷ (VOID), không xoá; huỷ lần hai báo lỗi; khoản đã huỷ không sửa được", async () => {
    const created = await createExpense(admin, expense({ amount: "1000000" }));
    await voidExpense(admin, created.id);
    const row = await db.expense.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.status).toBe("VOID");
    await expect(voidExpense(admin, created.id)).rejects.toThrow(BusinessError);
    await expect(updateExpense(admin, created.id, expense())).rejects.toThrow("đã huỷ");
    await expect(voidExpense(admin, 999_999_999)).rejects.toThrow(NotFoundError);
  });

  it("sửa khoản chi còn hiệu lực", async () => {
    const created = await createExpense(admin, expense({ amount: "2000000" }));
    const updated = await updateExpense(
      admin,
      created.id,
      expense({ amount: "2500000", category: "Quảng cáo" }),
    );
    expect(updated).toMatchObject({ amount: 2_500_000, category: "Quảng cáo", status: "ACTIVE" });
  });

  it("lọc theo khoảng ngày và trạng thái", async () => {
    const list = await adminListExpenses(admin, {
      from: new Date(`${YEAR}-02-01T00:00:00Z`),
      to: new Date(`${YEAR}-02-28T00:00:00Z`),
      status: "VOID",
    });
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((item) => item.status === "VOID")).toBe(true);
  });

  it("chỉ Admin ghi / huỷ / xem khoản chi", async () => {
    await expect(createExpense(student, expense())).rejects.toThrow(ForbiddenError);
    await expect(voidExpense(null, 1)).rejects.toThrow(ForbiddenError);
    await expect(adminListExpenses(student, { from: null, to: null, status: null })).rejects.toThrow(
      ForbiddenError,
    );
  });
});

describe("US-60, G-9: thu chi khớp giao dịch và khoản chi", () => {
  beforeAll(async () => {
    // Đơn tạo 20/03/2031 (giờ VN). Trả cọc trong tháng 3 → "thu từ đơn mới" tháng 3.
    // Trả phần còn lại 00:30 ngày 01/04 giờ VN (17:30 UTC ngày 31/03) → "thu của đơn tháng trước" tháng 4 (BR-25).
    // Hoàn 300.000 trong tháng 4. Giao dịch thất bại không tính.
    const enrollment = await db.enrollment.create({
      data: {
        studentId: student.id,
        tuition: 3_000_000,
        deposit: 1_000_000,
        status: "PAID",
        paymentPlan: "DEPOSIT",
        originalTotal: 3_000_000,
        dateEnroll: new Date("2031-03-20T03:00:00Z"),
      },
    });
    const pay = (
      amount: number,
      paymentType: "DEPOSIT" | "REMAINDER" | "REFUND",
      paidAt: string,
      ok = true,
    ) => ({
      enrollmentId: enrollment.id,
      amount,
      paymentType,
      method: "SIMULATED" as const,
      status: ok ? ("SUCCEEDED" as const) : ("FAILED" as const),
      paidAt: new Date(paidAt),
    });
    await db.payment.createMany({
      data: [
        pay(1_000_000, "DEPOSIT", "2031-03-20T03:05:00Z"),
        pay(2_000_000, "REMAINDER", "2031-03-31T17:30:00Z"),
        pay(300_000, "REFUND", "2031-04-15T03:00:00Z"),
        pay(9_000_000, "REMAINDER", "2031-04-16T03:00:00Z", false),
      ],
    });
    await createExpense(admin, expense({ expenseDate: `${YEAR}-04-05`, amount: "700000" }));
    const voided = await createExpense(admin, expense({ expenseDate: `${YEAR}-04-06`, amount: "5000000" }));
    await voidExpense(admin, voided.id);
  });

  it("tách thu theo tháng tạo đơn, trừ hoàn tiền, tính theo giờ Việt Nam", async () => {
    const q1 = await financeReport(admin, { view: "quarter", year: String(YEAR), quarter: "1" });
    const march = q1.months[2]!;
    expect(march).toMatchObject({ newIncome: 1_000_000, oldIncome: 0, netIncome: 1_000_000 });
    const q2 = await financeReport(admin, { view: "quarter", year: String(YEAR), quarter: "2" });
    const april = q2.months[0]!;
    expect(april).toMatchObject({
      newIncome: 0,
      oldIncome: 2_000_000,
      refunds: -300_000,
      netIncome: 1_700_000,
      expenses: 700_000,
      totalExpense: 700_000,
      profit: 1_000_000,
    });
  });

  it("theo năm: tổng thu thuần, khoản chi đã huỷ không tính", async () => {
    const year = await financeReport(admin, { view: "year", year: String(YEAR), quarter: "1" });
    // Khoản chi tháng 2 do các test ở trên tạo cũng nằm trong năm 2031: chỉ khẳng định phần thu và tháng 4.
    expect(year.total.netIncome).toBe(2_700_000);
    expect(year.months[3]!.expenses).toBe(700_000);
    expect(year.quarters).toHaveLength(4);
  });

  it("chỉ Admin xem thống kê", async () => {
    await expect(financeReport(student, { view: "year", year: "2031", quarter: "1" })).rejects.toThrow(
      ForbiddenError,
    );
    await expect(
      courseReport(null, { year: "2031", quarter: null, minStudents: "10", months: "12" }),
    ).rejects.toThrow(ForbiddenError);
  });
});
