// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// US-63 (nạp Excel: xem trước, cả file hoặc không gì, quy tắc như giao diện), US-64 (lịch sử nạp, trước / sau),
// BR-19, BR-33, BR-35, BR-39, Q-72 → Q-74, AT-11.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import type { Actor } from "@/server/auth/roles";
import { ForbiddenError } from "@/server/errors";
import { adminGetImport, adminListImports, importTemplate } from "@/server/imports/queries";
import { applyImport, previewImport } from "@/server/imports/service";
import { dateFromToday, TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let otherTeacher: Actor;
let student: Actor;

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
  otherTeacher = await data.user("TEACHER");
  student = await data.user("STUDENT");
});

afterAll(async () => {
  // Tài khoản do file nạp tạo ra có email chứa tag của lần chạy.
  const created = await db.user.findMany({ where: { email: { contains: data.tag } }, select: { id: true } });
  for (const user of created) data.trackUser(user.id);
  await data.cleanup();
});

function csv(headers: string[], rows: (string | number)[][]): { name: string; data: Uint8Array } {
  const quote = (value: string | number) => {
    const text = String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const text = [headers, ...rows].map((row) => row.map(quote).join(",")).join("\n");
  return { name: `nap-${data.tag}.csv`, data: new TextEncoder().encode(text) };
}

const CLASS_HEADERS = [
  "Mã lớp",
  "Mã môn",
  "Email giảng viên",
  "Tên lớp",
  "Học phí",
  "Tiền cọc",
  "Sĩ số tối thiểu",
  "Sĩ số tối đa",
  "Ngày khai giảng",
  "Ngày kết thúc",
];

/** dd/mm/yyyy cách hôm nay `days` ngày, như người dùng gõ trong Excel. */
function vnDate(days: number): string {
  const [year, month, day] = dateFromToday(days).split("-");
  return `${day}/${month}/${year}`;
}

describe("AT-11: nạp lớp học — lần đầu có lỗi thì không ghi gì, sửa lỗi nạp lại thì thêm 2, sửa 1", () => {
  let courseId: number;
  let existingId: number;
  const name = (suffix: string) => `NAP-${data.tag}-${suffix}`;

  beforeAll(async () => {
    courseId = (await data.course(admin.id, "PUBLISHED")).id;
    const existing = await data.klass({
      courseId,
      teacherId: teacher.id,
      adminId: admin.id,
      name: name("CU"),
      tuitionFee: 2_000_000,
      depositAmount: 500_000,
      minStudents: 5,
      maxStudents: 20,
      startInDays: 20,
      endInDays: 80,
    });
    existingId = existing.id;
  });

  const rows = (badDeposit: string) => [
    ["", courseId, teacher.email, name("A"), "2000000", "500000", 5, 30, vnDate(10), vnDate(70)],
    [
      "",
      courseId,
      otherTeacher.email.toUpperCase(),
      name("B"),
      "1.800.000",
      "400000",
      5,
      25,
      dateFromToday(12),
      dateFromToday(72),
    ],
    [
      existingId,
      courseId,
      otherTeacher.email,
      name("CU"),
      "2100000",
      "500000",
      5,
      25,
      vnDate(20),
      vnDate(80),
    ],
    ["", courseId, teacher.email, name("SAI"), "1000000", badDeposit, 5, 30, vnDate(10), vnDate(40)],
  ];

  it("lần 1: dòng 5 sai (cọc lớn hơn học phí) → báo đúng dòng, không ghi lớp nào, lịch sử ghi FAILED", async () => {
    const result = await applyImport(admin, "classes", csv(CLASS_HEADERS, rows("2000000")));
    expect(result).toMatchObject({ applied: false, rowCount: 4, added: 2, updated: 1 });
    expect(result.errors).toEqual([{ line: 5, message: "Tiền cọc không được lớn hơn học phí." }]);
    expect(result.logId).not.toBeNull();
    const written = await db.class.count({ where: { name: { in: [name("A"), name("B"), name("SAI")] } } });
    expect(written).toBe(0);
    const unchanged = await db.class.findUniqueOrThrow({ where: { id: existingId } });
    expect(unchanged).toMatchObject({ tuitionFee: 2_000_000, maxStudents: 20, teacherId: teacher.id });
    const log = await adminGetImport(admin, result.logId!);
    expect(log).toMatchObject({ status: "FAILED", rowsAdded: 0, rowsUpdated: 0, errorCount: 1 });
  });

  it("lần 2: sửa lỗi rồi nạp lại → thêm 2, sửa 1 trong một lần ghi; lịch sử có giá trị trước / sau", async () => {
    const fixed = rows("300000");
    const result = await applyImport(admin, "classes", csv(CLASS_HEADERS, fixed.slice(0, 3)));
    expect(result).toMatchObject({ applied: true, errors: [], added: 2, updated: 1, unchanged: 0 });
    const created = await db.class.findMany({
      where: { name: { in: [name("A"), name("B")] } },
      orderBy: { name: "asc" },
    });
    expect(created.map((row) => [row.name, row.tuitionFee, row.status])).toEqual([
      [name("A"), 2_000_000, "UPCOMING"],
      [name("B"), 1_800_000, "UPCOMING"],
    ]);
    // Mở lớp qua service nên có đề thi cuối kỳ DISABLED như khi mở trên giao diện (US-29).
    expect(await db.exam.count({ where: { classId: { in: created.map((row) => row.id) } } })).toBe(2);
    const updated = await db.class.findUniqueOrThrow({ where: { id: existingId } });
    expect(updated).toMatchObject({ tuitionFee: 2_100_000, maxStudents: 25, teacherId: otherTeacher.id });

    const log = await adminGetImport(admin, result.logId!);
    expect(log).toMatchObject({ status: "SUCCEEDED", rowsAdded: 2, rowsUpdated: 1, errorCount: 0 });
    const change = log.changes.find((item) => item.action === "UPDATE")!;
    expect(change.key).toBe(`Lớp #${existingId}`);
    expect(change.fields).toEqual([
      { field: "Email giảng viên", before: teacher.email, after: otherTeacher.email },
      { field: "Học phí", before: "2.000.000 ₫", after: "2.100.000 ₫" },
      { field: "Sĩ số tối đa", before: "20", after: "25" },
    ]);
  });

  it("nạp lại đúng file đó: lớp mới đã có tên trùng vẫn là dòng mới (không có mã), lớp đã sửa thì không đổi", async () => {
    const preview = await previewImport(admin, "classes", csv(CLASS_HEADERS, [rows("300000")[2]!]));
    expect(preview).toMatchObject({
      added: 0,
      updated: 0,
      unchanged: 1,
      errors: [],
      logId: null,
      applied: false,
    });
  });

  it("lịch sử nạp có cả hai lần, lọc được theo loại dữ liệu", async () => {
    const logs = await adminListImports(admin, { dataType: "classes" });
    const mine = logs.filter((log) => log.adminName === admin.name);
    expect(mine.map((log) => log.status)).toEqual(["SUCCEEDED", "FAILED"]);
    expect(await adminListImports(admin, { dataType: "expenses" })).not.toContainEqual(
      expect.objectContaining({ id: mine[0]!.id }),
    );
  });

  it("quy tắc như giao diện: BR-35 khai giảng < 7 ngày, giảng viên không tồn tại, không đổi môn của lớp đã có", async () => {
    const otherCourse = await data.course(admin.id, "PUBLISHED");
    const result = await previewImport(
      admin,
      "classes",
      csv(CLASS_HEADERS, [
        ["", courseId, teacher.email, name("GAN"), "1000000", "0", 1, 10, vnDate(3), vnDate(30)],
        [
          "",
          courseId,
          `khongco.${data.tag}@test.local`,
          name("X"),
          "1000000",
          "0",
          1,
          10,
          vnDate(10),
          vnDate(30),
        ],
        [
          existingId,
          otherCourse.id,
          teacher.email,
          name("CU"),
          "2100000",
          "500000",
          5,
          25,
          vnDate(20),
          vnDate(80),
        ],
        ["abc", courseId, teacher.email, name("Y"), "1000000", "0", 1, 10, vnDate(10), vnDate(30)],
      ]),
    );
    expect(result.errors.map((error) => error.line)).toEqual([2, 3, 4, 5]);
    expect(result.errors[0]!.message).toContain("ít nhất 7 ngày");
    expect(result.errors[1]!.message).toContain("Không có giảng viên");
    expect(result.errors[2]!.message).toContain("không đổi môn được");
    expect(result.errors[3]!.message).toContain("không hợp lệ");
  });
});

describe("US-63: xem trước, lỗi cả file, phân quyền", () => {
  const EXPENSE_HEADERS = ["Mã khoản chi", "Ngày chi", "Loại chi", "Số tiền", "Ghi chú"];

  it("xem trước file hợp lệ: không ghi dữ liệu, không ghi lịch sử", async () => {
    const before = await db.expense.count({ where: { adminId: admin.id } });
    const result = await previewImport(
      admin,
      "expenses",
      csv(EXPENSE_HEADERS, [["", "01/12/2031", "Mặt bằng", "15000000", "Thuê"]]),
    );
    expect(result).toMatchObject({ applied: false, added: 1, errors: [], logId: null });
    expect(result.changes[0]!.key).toBe("Khoản chi mới");
    expect(await db.expense.count({ where: { adminId: admin.id } })).toBe(before);
  });

  it("thiếu cột bắt buộc hoặc sai định dạng → lỗi cả file, có ghi lịch sử", async () => {
    const missing = await applyImport(admin, "expenses", csv(["Ngày chi", "Số tiền"], [["01/12/2031", "1"]]));
    expect(missing.errors).toEqual([
      { line: 0, message: expect.stringContaining("Thiếu cột: Mã khoản chi, Loại chi") },
    ]);
    const wrongType = await applyImport(admin, "expenses", {
      name: "a.pdf",
      data: new Uint8Array([1, 2, 3]),
    });
    expect(wrongType.errors[0]!.message).toContain(".xlsx hoặc .csv");
    expect((await adminGetImport(admin, wrongType.logId!)).status).toBe("FAILED");
  });

  it("khoản chi: thêm, sửa, dòng giống hệt thì không đổi; khoản đã huỷ không sửa được (BR-19)", async () => {
    const first = await applyImport(
      admin,
      "expenses",
      csv(EXPENSE_HEADERS, [
        ["", "2031-12-01", "Mặt bằng", "15000000", ""],
        ["", "2031-12-02", "Điện nước", "2000000", "Tháng 12"],
      ]),
    );
    expect(first).toMatchObject({ applied: true, added: 2 });
    const [rent, power] = await db.expense.findMany({
      where: { adminId: admin.id, expenseDate: { gte: new Date("2031-12-01") } },
      orderBy: { id: "asc" },
    });
    await db.expense.update({ where: { id: power!.id }, data: { status: "VOID" } });
    const second = await applyImport(
      admin,
      "expenses",
      csv(EXPENSE_HEADERS, [
        [rent!.id, "01/12/2031", "Mặt bằng", "16.000.000", ""],
        [power!.id, "02/12/2031", "Điện nước", "2500000", "Tháng 12"],
      ]),
    );
    expect(second.errors).toEqual([
      { line: 3, message: `Khoản chi mã ${power!.id} đã huỷ, không sửa được.` },
    ]);
    const third = await applyImport(
      admin,
      "expenses",
      csv(EXPENSE_HEADERS, [
        [rent!.id, "01/12/2031", "Mặt bằng", "16.000.000", ""],
        [power!.id, "02/12/2031", "Điện nước", "2000000", "Tháng 12"],
      ]),
    );
    expect(third).toMatchObject({ applied: true, updated: 1, unchanged: 1 });
    expect(third.changes[0]!.fields).toEqual([
      { field: "Số tiền", before: "15.000.000 ₫", after: "16.000.000 ₫" },
    ]);
  });

  it("chỉ Admin nạp file, xem lịch sử, tải file mẫu", async () => {
    const file = csv(EXPENSE_HEADERS, [["", "01/12/2031", "Mặt bằng", "1", ""]]);
    await expect(previewImport(student, "expenses", file)).rejects.toThrow(ForbiddenError);
    await expect(applyImport(teacher, "expenses", file)).rejects.toThrow(ForbiddenError);
    await expect(adminListImports(null, {})).rejects.toThrow(ForbiddenError);
    await expect(importTemplate(student, "classes")).rejects.toThrow(ForbiddenError);
    await expect(applyImport(admin, "questions", file)).rejects.toThrow();
  });
});

describe("US-63: tài khoản giảng viên / học viên", () => {
  const HEADERS = [
    "Mã tài khoản",
    "Vai trò",
    "Họ tên",
    "Email",
    "Hệ số lương",
    "Trạng thái",
    "Mật khẩu ban đầu",
  ];

  it("tạo giảng viên, học viên; email trùng trong cùng file thì báo ở dòng sau (BR-39)", async () => {
    const teacherEmail = data.email("nap-gv");
    const studentEmail = data.email("nap-hv");
    const result = await applyImport(
      admin,
      "accounts",
      csv(HEADERS, [
        ["", "Giảng viên", "GV Nạp", teacherEmail, "1,5", "", "MatKhau@123"],
        ["", "Học viên", "HV Nạp", studentEmail, "", "Đã khoá", "MatKhau@123"],
        ["", "Học viên", "HV Trùng", studentEmail.toUpperCase(), "", "", "MatKhau@123"],
      ]),
    );
    expect(result.applied).toBe(false);
    expect(result.errors).toEqual([{ line: 4, message: "Email này đã được dùng cho một tài khoản khác." }]);
    expect(await db.user.count({ where: { email: { in: [teacherEmail, studentEmail] } } })).toBe(0);

    const ok = await applyImport(
      admin,
      "accounts",
      csv(HEADERS, [
        ["", "Giảng viên", "GV Nạp", teacherEmail, "1,5", "", "MatKhau@123"],
        ["", "Học viên", "HV Nạp", studentEmail, "", "Đã khoá", "MatKhau@123"],
      ]),
    );
    expect(ok).toMatchObject({ applied: true, added: 2 });
    const users = await db.user.findMany({
      where: { email: { in: [teacherEmail, studentEmail] } },
      include: { teacher: true, student: true },
      orderBy: { email: "asc" },
    });
    const gv = users.find((user) => user.email === teacherEmail)!;
    const hv = users.find((user) => user.email === studentEmail)!;
    expect(Number(gv.teacher!.salaryCoefficient)).toBe(1.5);
    expect(hv).toMatchObject({ role: "STUDENT", status: "LOCKED" });
    expect(hv.student).not.toBeNull();
    expect(hv.hashedPwd).not.toBe("MatKhau@123");
  });

  it("sửa họ tên, hệ số lương, trạng thái; không đổi email, vai trò; không sửa tài khoản Admin", async () => {
    const result = await previewImport(
      admin,
      "accounts",
      csv(HEADERS, [
        [teacher.id, "", "GV Đổi Tên", teacher.email, "2", "", ""],
        [student.id, "Giảng viên", student.name, student.email, "", "", ""],
        [student.id, "", student.name, `moi.${data.tag}@test.local`, "", "", ""],
        [admin.id, "", "Admin mới", admin.email, "", "", ""],
        [student.id, "", student.name, student.email, "1,2", "", ""],
      ]),
    );
    expect(result.changes).toEqual([
      {
        line: 2,
        action: "UPDATE",
        key: `Tài khoản #${teacher.id}`,
        fields: [
          { field: "Họ tên", before: teacher.name, after: "GV Đổi Tên" },
          { field: "Hệ số lương", before: "1", after: "2" },
        ],
      },
    ]);
    expect(result.errors.map((error) => error.line)).toEqual([3, 4, 5, 6]);
    expect(result.errors[0]!.message).toContain("vai trò");
    expect(result.errors[1]!.message).toContain("Không đổi email");
    expect(result.errors[2]!.message).toContain("Admin");
    expect(result.errors[3]!.message).toContain("Học viên không có hệ số lương");
  });
});

describe("US-54, US-63: danh sách tặng voucher", () => {
  it("tặng theo mã voucher + email; người đã có thì không đổi; mã sai hoặc không phải học viên thì báo lỗi", async () => {
    const voucher = await data.voucher(admin.id);
    const headers = ["Mã voucher", "Email học viên"];
    const first = await applyImport(
      admin,
      "voucher-grants",
      csv(headers, [[voucher.code.toLowerCase(), student.email]]),
    );
    expect(first).toMatchObject({ applied: true, added: 1 });
    expect(await db.studentVoucher.count({ where: { voucherId: voucher.id, studentId: student.id } })).toBe(
      1,
    );
    const again = await previewImport(
      admin,
      "voucher-grants",
      csv(headers, [
        [voucher.code, student.email],
        [`KHONG-CO-${data.tag}`, student.email],
        [voucher.code, teacher.email],
      ]),
    );
    expect(again).toMatchObject({ unchanged: 1, added: 0 });
    expect(again.errors.map((error) => error.line)).toEqual([3, 4]);
    expect(again.errors[1]!.message).toContain("không phải học viên đang hoạt động");
  });
});
