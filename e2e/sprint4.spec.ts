import { readFile } from "node:fs/promises";

import { expect, type Page, test } from "@playwright/test";

import {
  ACCOUNTS,
  addClassToCart,
  adminOpenClass,
  dateFromToday,
  dateTimeFromNow,
  e2eClassName,
  formAlert,
  loginAs,
  logout,
  registerStudent,
  SEED,
  uniqueSuffix,
} from "./helpers";

/** Bấm link tải file và trả về tên file gợi ý cùng nội dung. */
async function download(page: Page, linkName: string | RegExp) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: linkName }).first().click(),
  ]);
  const content = await readFile((await file.path())!);
  return { name: file.suggestedFilename(), content };
}

test("AT-09 (US-54 → US-56): Admin tạo voucher hoá đơn và tặng học viên; học viên so sánh hai tổng, dùng voucher, voucher chuyển Đã dùng", async ({
  page,
  browser,
}) => {
  test.setTimeout(180_000);
  const suffix = uniqueSuffix();
  const code = `E2E-${suffix}`.toUpperCase().slice(0, 20);
  const pyClass = e2eClassName("VP");
  const dbClass = e2eClassName("VD");

  // Học viên mới tự đăng ký (ở cửa sổ riêng) để Admin tặng voucher theo email.
  const studentContext = await browser.newContext();
  const student = await studentContext.newPage();
  const studentEmail = await registerStudent(student, `HV Voucher ${suffix}`);

  await loginAs(page, ACCOUNTS.admin, "/admin");
  await adminOpenClass(page, { course: SEED.python, name: pyClass, fee: "2.000.000", deposit: "500.000" });
  await adminOpenClass(page, { course: SEED.database, name: dbClass, fee: "1.500.000", deposit: "400.000" });

  await page.goto("/admin/vouchers/new");
  await page.getByLabel("Tên voucher").fill(`E2E Giảm 300K ${suffix}`);
  await page.getByLabel(/Mã voucher/).fill(code);
  await page.getByLabel("Loại voucher").selectOption("ORDER");
  await page.getByLabel("Hình thức giảm").selectOption("AMOUNT");
  await page.getByLabel("Số tiền giảm (đồng)").fill("300000");
  await page.getByLabel("Dùng từ").fill(dateTimeFromNow(-10));
  await page.getByLabel("Hạn dùng").fill(dateTimeFromNow(3 * 24 * 60));
  await page.getByRole("button", { name: "Tạo voucher" }).click();
  await expect(page).toHaveURL(/\/admin\/vouchers\/\d+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(`E2E Giảm 300K ${suffix}`);
  await page.getByLabel("Hoặc dán danh sách email (mỗi dòng một email)").fill(studentEmail);
  await page.getByRole("button", { name: "Tặng voucher" }).click();
  await expect(page.getByText("Đã tặng cho 1 học viên.")).toBeVisible();

  // Ví voucher: voucher nằm ở nhóm "Còn dùng được".
  await student.goto("/student/vouchers");
  const walletItem = student.getByTestId("wallet-voucher").filter({ hasText: code });
  await expect(walletItem).toBeVisible();

  // Giỏ 2 lớp: Python đang giảm 20% (1.600.000 ₫) + CSDL 1.500.000 ₫ = 3.100.000 ₫ khi dùng khuyến mãi.
  await addClassToCart(student, SEED.python, pyClass);
  await addClassToCart(student, SEED.database, dbClass);
  await student.getByRole("link", { name: new RegExp(code) }).click();
  await expect(student).toHaveURL(/\/student\/cart\?voucher=\d+$/);
  // Voucher hoá đơn bỏ mọi khuyến mãi, giảm 300.000 ₫ trên tổng giá gốc 3.500.000 ₫ (G-8): 3.200.000 ₫.
  await expect(student.getByTestId("voucher-line")).toHaveCount(2);
  const withPromotion = student.getByRole("radio", { name: /Trả đủ, dùng khuyến mãi: 3\.100\.000 ₫/ });
  const withVoucher = student.getByRole("radio", {
    name: new RegExp(`dùng voucher ${code}: 3\\.200\\.000 ₫`),
  });
  await expect(withPromotion).toBeVisible();
  await expect(withVoucher).toBeVisible();
  // Đặt cọc thì tính giá gốc, không dùng voucher.
  await expect(student.getByRole("radio", { name: /Đặt cọc trước/ })).toBeVisible();
  await withVoucher.check();
  await student.getByRole("button", { name: "Tạo đơn và thanh toán" }).click();
  await expect(student).toHaveURL(/\/student\/orders\/\d+$/);
  await expect(student.getByTestId("order-total")).toHaveText("3.200.000 ₫");
  await expect(student.getByText(code).first()).toBeVisible();
  await student.getByRole("button", { name: "Thanh toán 3.200.000 ₫" }).click();
  await expect(student.getByRole("button", { name: /Thanh toán/ })).toHaveCount(0);

  await student.goto("/student/vouchers");
  await expect(student.getByTestId("wallet-voucher").filter({ hasText: code })).toContainText("Đã dùng");
  await studentContext.close();
  await logout(page);
});

test("AT-10 (US-59 → US-62, US-65): Admin nhập 2 khoản chi, xem thống kê thu chi và theo môn, xuất Excel và PDF đúng bộ lọc", async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);
  // Mỗi thiết bị dùng một tháng riêng của năm 2025 (không có dữ liệu mẫu) để chạy song song không lẫn số.
  const month = testInfo.project.name === "mobile" ? 2 : 1;
  const day = `2025-0${month}-15`;
  const suffix = uniqueSuffix();
  await loginAs(page, ACCOUNTS.admin, "/admin");

  await page.goto("/admin/expenses");
  for (const [category, amount] of [
    ["Mặt bằng", "2.000.000"],
    ["Quảng cáo", "500000"],
  ]) {
    await page.getByLabel("Ngày chi").fill(day);
    await page.getByLabel("Loại chi").fill(category);
    await page.getByLabel("Số tiền (đồng)").fill(amount);
    await page.getByLabel("Ghi chú").fill(`E2E ${category} ${suffix}`);
    await page.getByRole("button", { name: "Ghi khoản chi" }).click();
    await expect(
      page.getByTestId("expense-row").filter({ hasText: `E2E ${category} ${suffix}` }),
    ).toHaveCount(1);
  }
  await page.goto(`/admin/expenses?from=${day}&to=${day}`);
  await expect(page.getByTestId("expense-row").filter({ hasText: suffix })).toHaveCount(2);

  // Thống kê thu chi quý I/2025, chỉ bảng.
  await page.goto("/admin/reports?tab=finance&view=quarter&year=2025&q=1&show=table");
  const row = page.getByRole("row").filter({ hasText: `Tháng ${month}/2025` });
  await expect(row).toContainText("2.500.000 ₫");
  await expect(page.getByTestId("kpi").filter({ hasText: "Tổng chi" })).toBeVisible();

  const excel = await download(page, "Xuất Excel");
  expect(excel.name).toMatch(/^thong-ke-2025-q1-.*\.xlsx$/);
  expect(excel.content.subarray(0, 2).toString()).toBe("PK");
  const pdf = await download(page, "Xuất PDF");
  expect(pdf.name).toMatch(/^thu-chi-2025-q1-.*\.pdf$/);
  expect(pdf.content.subarray(0, 4).toString()).toBe("%PDF");

  // Thống kê theo môn: ngưỡng rất cao thì mọi môn đang mở đều "Cân nhắc ngừng" (Q-66).
  const year = dateFromToday(0).slice(0, 4);
  await page.goto(`/admin/reports?tab=courses&year=${year}&cq=all&min=10000&months=12&show=both`);
  const python = page.getByTestId("course-stat").filter({ hasText: SEED.python });
  await expect(python).toContainText("Cân nhắc ngừng");
  const coursePdf = await download(page, "Xuất PDF");
  expect(coursePdf.name).toMatch(new RegExp(`^thong-ke-theo-mon-${year}-.*\\.pdf$`));
  await logout(page);
});

test("AT-11 (US-63, US-64): nạp file lớp có 1 dòng sai thì không ghi gì; sửa rồi nạp lại thì thêm 2, sửa 1; lịch sử có cả hai lần", async ({
  page,
}) => {
  test.setTimeout(150_000);
  const suffix = uniqueSuffix();
  await loginAs(page, ACCOUNTS.admin, "/admin");
  const existingName = e2eClassName("IC");
  const existingId = await adminOpenClass(page, {
    course: SEED.python,
    name: existingName,
    fee: "2.000.000",
    deposit: "500.000",
  });
  await page.goto("/admin/courses?q=Python");
  const href = await page.getByRole("link", { name: SEED.python }).first().getAttribute("href");
  const courseId = href!.split("/").pop()!;

  await page.goto("/admin/imports");
  await page.getByRole("region", { name: "Nạp file" }).getByLabel("Loại dữ liệu").selectOption("classes");
  const template = await download(page, /Tải file mẫu/);
  expect(template.name).toBe("mau-nap-classes.xlsx");

  const header =
    "Mã lớp,Mã môn,Email giảng viên,Tên lớp,Học phí,Tiền cọc,Sĩ số tối thiểu,Sĩ số tối đa,Ngày khai giảng,Ngày kết thúc";
  const start = dateFromToday(20);
  const end = dateFromToday(80);
  const newA = e2eClassName("IA");
  const newB = e2eClassName("IB");
  const lines = (badDeposit: string) => [
    `,${courseId},${ACCOUNTS.teacher},${newA},2000000,500000,1,30,${start},${end}`,
    `,${courseId},${ACCOUNTS.teacher},${newB},"2.200.000",400000,1,25,${start},${end}`,
    `${existingId},${courseId},${ACCOUNTS.teacher},${existingName},2100000,500000,1,25,${start},${end}`,
    `,${courseId},${ACCOUNTS.teacher},${e2eClassName("IX")},1000000,${badDeposit},1,30,${start},${end}`,
  ];
  const upload = async (fileName: string, rows: string[]) => {
    await page.getByLabel("File nạp").setInputFiles({
      name: fileName,
      mimeType: "text/csv",
      buffer: Buffer.from([header, ...rows].join("\n"), "utf8"),
    });
    await page.getByRole("button", { name: "Kiểm tra file" }).click();
  };

  // Lần 1: dòng 5 có tiền cọc lớn hơn học phí.
  const badFile = `e2e-lop-sai-${suffix}.csv`;
  await upload(badFile, lines("2000000"));
  await expect(page.getByTestId("import-message")).toContainText("còn 1 dòng lỗi nên chưa ghi gì");
  const error = page.getByTestId("import-error");
  await expect(error).toHaveCount(1);
  await expect(error).toContainText("5");
  await expect(error).toContainText("Tiền cọc không được lớn hơn học phí.");
  await expect(page.getByRole("button", { name: "Áp dụng" })).toBeDisabled();

  // Lần 2: bỏ dòng sai, xem trước rồi áp dụng.
  const goodFile = `e2e-lop-${suffix}.csv`;
  await upload(goodFile, lines("0").slice(0, 3));
  await expect(page.getByTestId("import-message")).toContainText("hợp lệ");
  await expect(page.getByTestId("import-change")).toHaveCount(3);
  await page.getByRole("button", { name: "Áp dụng" }).click();
  await expect(page.getByTestId("import-message")).toContainText("thêm 2, sửa 1");
  await expect(formAlert(page)).toHaveCount(0);

  // Lịch sử nạp: cả hai lần, mở chi tiết lần thành công thấy giá trị trước / sau.
  await page.goto("/admin/imports?type=classes");
  await expect(page.getByTestId("import-log").filter({ hasText: badFile })).toContainText("Thất bại");
  const success = page.getByTestId("import-log").filter({ hasText: goodFile });
  await expect(success).toContainText("Thành công");
  await success.getByRole("link", { name: "Xem chi tiết" }).click();
  await expect(page).toHaveURL(/\/admin\/imports\/\d+$/);
  const updated = page.getByTestId("import-change").filter({ hasText: `Lớp #${existingId}` });
  await expect(updated).toContainText("2.000.000 ₫");
  await expect(updated).toContainText("2.100.000 ₫");

  await page.goto(`/admin/classes/${existingId}`);
  await expect(page.getByLabel("Học phí (đồng)")).toHaveValue(/^2\.?100\.?000$/);
  await logout(page);
});
