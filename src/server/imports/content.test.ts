// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// US-63, Q-70 → Q-72 (môn học, chương + bài học, câu hỏi, khuyến mãi, voucher, tham số lương; file xuất nạp lại được),
// US-62 (xuất câu hỏi, điểm, bảng lương), BR-19, BR-20, BR-23, BR-26.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { GET as exportRoute } from "@/app/admin/exports/[kind]/route";
import { db } from "@/lib/db";
import { readTable } from "@/lib/excel";
import type { Actor } from "@/server/auth/roles";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { exportClassScores } from "@/server/exports/queries";
import { normalizeDateTimeCell } from "@/server/imports/schemas";
import { applyImport, previewImport } from "@/server/imports/service";
import { hoursFrom, TestData } from "@/test/factories";

const session = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/server/auth/session", () => ({ getActor: async () => session.actor }));

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let otherTeacher: Actor;
let student: Actor;
let courseId: number;
let classId: number;

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
  otherTeacher = await data.user("TEACHER");
  student = await data.user("STUDENT");
  courseId = (await data.course(admin.id, "PUBLISHED")).id;
  classId = (await data.klass({ courseId, teacherId: teacher.id, adminId: admin.id })).id;
  session.actor = admin;
});

afterAll(() => data.cleanup());

type Cells = Record<string, string | number>;

/** File CSV từ các dòng dạng { cột: giá trị }; mọi cột xuất hiện ở bất kỳ dòng nào đều có trong tiêu đề. */
function file(rows: Cells[]): { name: string; data: Uint8Array } {
  const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const quote = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const lines = [headers, ...rows.map((row) => headers.map((header) => row[header] ?? ""))];
  return {
    name: `nap-${data.tag}.csv`,
    data: new TextEncoder().encode(lines.map((line) => line.map(quote).join(",")).join("\n")),
  };
}

async function exported(kind: string, query = ""): Promise<{ name: string; data: Uint8Array }> {
  const response = await exportRoute(new Request(`http://localhost/admin/exports/${kind}?${query}`), {
    params: Promise.resolve({ kind }),
  });
  expect(response.status).toBe(200);
  return { name: `${kind}.xlsx`, data: new Uint8Array(await response.arrayBuffer()) };
}

describe("US-07 → US-09: nạp môn học, chương và bài học", () => {
  it("thêm môn (mặc định Nháp), sửa môn; cột không có trong file thì giữ nguyên", async () => {
    const name = `Môn nạp ${data.tag}`;
    const result = await applyImport(
      admin,
      "courses",
      file([
        { "Mã môn": "", "Tên môn": name, "Trạng thái": "" },
        { "Mã môn": courseId, "Tên môn": `Đổi tên ${data.tag}`, "Trạng thái": "Đang mở" },
      ]),
    );
    expect(result).toMatchObject({ applied: true, added: 1, updated: 1 });
    expect(await db.course.findFirstOrThrow({ where: { name } })).toMatchObject({
      status: "DRAFT",
      adminId: admin.id,
    });
    await db.course.update({ where: { id: courseId }, data: { description: "Giữ lại" } });
    const again = await applyImport(
      admin,
      "courses",
      file([{ "Mã môn": courseId, "Tên môn": `Môn ${data.tag}` }]),
    );
    expect(again.changes[0]!.fields.map((field) => field.field)).toEqual(["Tên môn"]);
    expect((await db.course.findUniqueOrThrow({ where: { id: courseId } })).description).toBe("Giữ lại");
  });

  it("chương chưa có thì được thêm một lần; đổi tên chương bằng dòng riêng; sai mã thì báo đúng dòng", async () => {
    const chapter = "Chương nạp 1";
    const result = await applyImport(
      admin,
      "lessons",
      file([
        { "Mã bài": "", "Mã môn": courseId, "Tên chương": chapter, "Tên bài học": "Bài A", "Nội dung": "A" },
        { "Mã bài": "", "Mã môn": courseId, "Tên chương": chapter.toUpperCase(), "Tên bài học": "Bài B" },
        { "Mã bài": "", "Mã môn": courseId, "Tên chương": "Chương trống", "Tên bài học": "" },
      ]),
    );
    expect(result).toMatchObject({ applied: true, added: 3, errors: [] });
    const sections = await db.section.findMany({
      where: { courseId },
      orderBy: { orderNo: "asc" },
      include: { lessons: { orderBy: { orderNo: "asc" } } },
    });
    expect(sections.map((row) => [row.name, row.lessons.map((lesson) => lesson.title)])).toEqual([
      [chapter, ["Bài A", "Bài B"]],
      ["Chương trống", []],
    ]);
    const [first, empty] = sections;
    const lesson = first!.lessons[0]!;
    const bad = await previewImport(
      admin,
      "lessons",
      file([
        { "Mã bài": lesson.id, "Mã chương": empty!.id, "Tên chương": "", "Tên bài học": "Bài A" },
        { "Mã bài": lesson.id, "Mã chương": "", "Tên chương": "Tên khác", "Tên bài học": "Bài A" },
        { "Mã bài": "", "Mã môn": courseId, "Tên chương": chapter, "Tên bài học": "V", Video: "http://x.y" },
        { "Mã bài": "", "Mã môn": 999_999_999, "Tên chương": "C", "Tên bài học": "V" },
      ]),
    );
    expect(bad.errors.map((error) => error.line)).toEqual([2, 3, 4, 5]);
    const renamed = await applyImport(
      admin,
      "lessons",
      file([
        { "Mã bài": "", "Mã chương": empty!.id, "Tên chương": "Chương 2", "Tên bài học": "" },
        { "Mã bài": lesson.id, "Mã chương": "", "Tên chương": chapter, "Tên bài học": "Bài A sửa" },
      ]),
    );
    expect(renamed).toMatchObject({ applied: true, added: 0, updated: 2 });
    expect((await db.section.findUniqueOrThrow({ where: { id: empty!.id } })).name).toBe("Chương 2");
    expect(await db.lesson.findUniqueOrThrow({ where: { id: lesson.id } })).toMatchObject({
      title: "Bài A sửa",
      content: "A",
    });
  });
});

describe("US-26 → US-28: nạp ngân hàng câu hỏi", () => {
  const single = (description: string): Cells => ({
    "Mã câu hỏi": "",
    "Mã môn": courseId,
    "Email giảng viên": teacher.email,
    Loại: "Trắc nghiệm",
    "Nội dung": description,
    "Phương án 1": "Một",
    "Phương án 2": "Hai",
    "Phương án 3": "",
    "Đáp án đúng": "B",
    "Trạng thái": "",
  });

  it("thêm câu trắc nghiệm, tự luận đứng tên giảng viên dạy môn; dữ liệu sai thì báo theo dòng", async () => {
    const essay = {
      ...single(`Tự luận ${data.tag}`),
      Loại: "Tự luận",
      "Phương án 1": "",
      "Phương án 2": "",
      "Đáp án đúng": "",
    };
    const ok = await applyImport(admin, "questions", file([single(`Trắc nghiệm ${data.tag}`), essay]));
    expect(ok).toMatchObject({ applied: true, added: 2 });
    const saved = await db.question.findFirstOrThrow({
      where: { courseId, type: "SINGLE" },
      include: { options: { orderBy: { orderNo: "asc" } } },
    });
    expect(saved.teacherId).toBe(teacher.id);
    expect(saved.options.map((option) => [option.content, option.isCorrect])).toEqual([
      ["Một", false],
      ["Hai", true],
    ]);
    const bad = await previewImport(
      admin,
      "questions",
      file([
        { ...single("Người không dạy môn"), "Email giảng viên": otherTeacher.email },
        { ...single("Đáp án vào ô trống"), "Đáp án đúng": "3" },
        { ...single("Tự luận có phương án"), Loại: "Tự luận" },
        { ...single("Loại lạ không có"), Loại: "Đúng sai" },
      ]),
    );
    expect(bad.errors.map((error) => error.line)).toEqual([2, 3, 4, 5]);
    expect(bad.errors[0]!.message).toContain("không dạy lớp nào");
  });

  it("BR-23: câu đã có trong bài làm thì không sửa nội dung được, chỉ ẩn được", async () => {
    const question = await db.question.findFirstOrThrow({
      where: { courseId, type: "SINGLE" },
      include: { options: true },
    });
    const exam = await data.exam(classId, admin.id);
    await db.examQuestion.create({
      data: { examId: exam.id, questionId: question.id, orderNo: 1 },
    });
    await db.answer.create({
      data: {
        examId: exam.id,
        studentId: student.id,
        attemptNo: 1,
        status: "GRADED",
        score: 7.5,
        submittedAt: new Date(),
        details: { create: { questionId: question.id, chosenOptionId: question.options[0]!.id } },
      },
    });
    const row = { ...single(question.description), "Mã câu hỏi": question.id };
    const edited = await previewImport(admin, "questions", file([{ ...row, "Nội dung": "Nội dung đã đổi" }]));
    expect(edited.errors[0]!.message).toContain("BR-23");
    const hidden = await applyImport(admin, "questions", file([{ ...row, "Trạng thái": "Đã ẩn" }]));
    expect(hidden.changes[0]!.fields).toEqual([{ field: "Trạng thái", before: "Hoạt động", after: "Đã ẩn" }]);
  });
});

describe("US-51, US-54, US-45: nạp khuyến mãi, voucher, tham số lương", () => {
  const promotion = (name: string, from: string, to: string): Cells => ({
    "Mã chương trình": "",
    "Tên chương trình": name,
    "Hình thức": "Phần trăm",
    "Mức giảm": 20,
    "Giảm tối đa": "500000",
    "Bắt đầu": from,
    "Kết thúc": to,
    "Mã các môn": String(courseId),
  });

  it("khuyến mãi: thêm ở trạng thái Nháp, sửa được, trùng thời gian thì báo lỗi (BR-26)", async () => {
    const name = `KM nạp ${data.tag}`;
    const ok = await applyImport(
      admin,
      "promotions",
      file([promotion(name, "01/03/2035 08:00", "10/03/2035")]),
    );
    expect(ok).toMatchObject({ applied: true, added: 1 });
    const saved = await db.promotion.findFirstOrThrow({ where: { name } });
    expect(saved).toMatchObject({ status: "DRAFT", discountValue: 20, maxDiscount: 500_000 });
    expect(saved.startAt.toISOString()).toBe("2035-03-01T01:00:00.000Z");
    const next = await previewImport(
      admin,
      "promotions",
      file([
        { ...promotion(name, "2035-03-01 08:00", "2035-03-12"), "Mã chương trình": saved.id },
        promotion(`${name} trùng`, "05/03/2035", "06/03/2035"),
        { ...promotion(`${name} sai môn`, "05/05/2035", "06/05/2035"), "Mã các môn": "999999999" },
      ]),
    );
    expect(next.changes[0]!.fields).toEqual([
      {
        field: "Kết thúc",
        before: expect.stringContaining("10/03/2035"),
        after: expect.stringContaining("12/03/2035"),
      },
    ]);
    expect(next.errors.map((error) => error.line)).toEqual([3, 4]);
    expect(next.errors[0]!.message).toContain("trùng thời gian");
  });

  it("voucher: thêm, không sửa nội dung voucher đã tạo, huỷ được khi chưa ai dùng", async () => {
    const code = `NAP-${data.tag.toUpperCase()}`;
    const row: Cells = {
      "Mã voucher": code,
      "Tên voucher": "Voucher nạp",
      Loại: "Hoá đơn",
      "Hình thức": "Số tiền",
      "Mức giảm": "200000",
      "Đơn tối thiểu": "1000000",
      "Dùng từ": "01/01/2035",
      "Hạn dùng": "28/02/2035 23:59",
      "Trạng thái": "Hoạt động",
    };
    expect(await applyImport(admin, "vouchers", file([row]))).toMatchObject({ applied: true, added: 1 });
    expect(await previewImport(admin, "vouchers", file([row]))).toMatchObject({ unchanged: 1, errors: [] });
    const edited = await previewImport(admin, "vouchers", file([{ ...row, "Mức giảm": "300000" }]));
    expect(edited.errors[0]!.message).toContain("không sửa được nội dung");
    const cancelled = await applyImport(admin, "vouchers", file([{ ...row, "Trạng thái": "Đã huỷ" }]));
    expect(cancelled).toMatchObject({ applied: true, updated: 1 });
    expect((await db.voucher.findUniqueOrThrow({ where: { code } })).status).toBe("CANCELLED");
  });

  it("tham số lương: thêm mức mới; nạp lại thì không đổi; khác số tiền cùng ngày thì báo lỗi (Q-83)", async () => {
    const row = { "Ngày hiệu lực": "01/07/2041", "Lương theo giờ": "220.000" };
    expect(await applyImport(admin, "salary-config", file([row]))).toMatchObject({ applied: true, added: 1 });
    expect(await previewImport(admin, "salary-config", file([row]))).toMatchObject({ unchanged: 1 });
    const other = await previewImport(admin, "salary-config", file([{ ...row, "Lương theo giờ": "230000" }]));
    expect(other.errors[0]!.message).toContain("Đã có mức lương");
  });
});

describe("Q-70: file xuất ra nạp lại được, không sửa gì thì không có thay đổi", () => {
  it.each([
    ["users", "accounts", () => `q=${data.tag}`],
    ["courses", "courses", () => `q=${data.tag}`],
    ["courses", "lessons", () => `q=${data.tag}`],
    ["classes", "classes", () => `courseId=${courseId}`],
    ["questions", "questions", () => `courseId=${courseId}`],
  ])("xuất %s → nạp %s: mọi dòng không đổi", async (exportKind, importKind, query) => {
    const result = await previewImport(admin, importKind, await exported(exportKind, query()));
    expect(result.errors).toEqual([]);
    expect(result.changes).toEqual([]);
    expect(result.unchanged).toBeGreaterThan(0);
  });

  it("khuyến mãi, voucher, danh sách tặng, khoản chi, tham số lương: các dòng của test không đổi", async () => {
    const voucher = await data.voucher(admin.id, { scope: "COURSE", courseIds: [courseId] });
    await data.giveVoucher(voucher.id, student.id);
    await data.promotion(admin.id, {
      courseIds: [courseId],
      startAt: hoursFrom(new Date(), 24 * 400),
      endAt: hoursFrom(new Date(), 24 * 410),
    });
    await db.expense.create({
      data: {
        adminId: admin.id,
        expenseDate: new Date("2036-01-02"),
        category: `Loại ${data.tag}`,
        amount: 1_500_000,
      },
    });
    const cases = [
      [
        "promotions",
        "promotions",
        "Khuyến mãi",
        (row: Cells) => String(row["Tên chương trình"]).includes(data.tag),
      ],
      ["vouchers", "vouchers", "Voucher", (row: Cells) => row["Mã voucher"] === voucher.code],
      ["vouchers", "voucher-grants", "Danh sách tặng", (row: Cells) => row["Mã voucher"] === voucher.code],
      ["expenses", "expenses", "Khoản chi", (row: Cells) => row["Loại chi"] === `Loại ${data.tag}`],
      ["salaries", "salary-config", "Tham số lương", (row: Cells) => row["Người nhập"] === admin.name],
    ] as const;
    for (const [exportKind, importKind, sheet, mine] of cases) {
      const source = await exported(exportKind);
      const rows = (await readTable(source.data, source.name, sheet)).rows
        .map((row) => row.cells)
        .filter(mine);
      expect(rows.length, importKind).toBeGreaterThan(0);
      const result = await previewImport(admin, importKind, file(rows));
      expect(result, importKind).toMatchObject({ errors: [], changes: [], unchanged: rows.length });
    }
  });
});

describe("US-62, BR-20: xuất điểm của lớp", () => {
  it("Admin và giảng viên của lớp xem được từng lượt thi; giảng viên khác và học viên thì không", async () => {
    const scores = await exportClassScores(teacher, classId);
    expect(scores.exams).toEqual([
      expect.objectContaining({ studentEmail: student.email, attemptNo: 1, score: 7.5, status: "GRADED" }),
    ]);
    expect((await exportClassScores(admin, classId)).exams).toHaveLength(1);
    await expect(exportClassScores(otherTeacher, classId)).rejects.toThrow(NotFoundError);
    await expect(exportClassScores(student, classId)).rejects.toThrow(ForbiddenError);
  });
});

describe("Ô ngày giờ trong file", () => {
  it.each([
    ["01/03/2027 8:05", "2027-03-01T08:05"],
    ["2027-03-01T08:05", "2027-03-01T08:05"],
    ["1-3-2027 08:05:30", "2027-03-01T08:05"],
    ["01/03/2027", "2027-03-01T00:00"],
    ["hôm nay", "hôm nay"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeDateTimeCell(input)).toBe(expected);
  });
});
