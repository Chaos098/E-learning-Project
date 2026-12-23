import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { ACCOUNTS, adminOpenClass, e2eClassName, loginAs, openDetails, uniqueSuffix } from "./helpers";

const MB = 1024 * 1024;

test("NFR-01, NFR-10: header bảo mật có trên mọi trang; trang chủ không tràn ngang ở 360 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const response = await page.goto("/");
  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-powered-by"]).toBeUndefined();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("NFR-05: file bài học 3 MB tải lên được, file quá 10 MB bị báo ngay khi chọn; NFR-14: xuất câu hỏi rồi nạp lại không đổi gì", async ({
  page,
}) => {
  const suffix = uniqueSuffix();
  const courseName = `E2E Tải file ${suffix}`;
  await loginAs(page, ACCOUNTS.admin, "/admin");
  await page.goto("/admin/courses");
  const coursePanel = page.locator("details", { hasText: "Tạo môn học" });
  await openDetails(coursePanel);
  await coursePanel.getByLabel("Tên môn học").fill(courseName);
  await coursePanel.getByLabel("Trạng thái").selectOption("PUBLISHED");
  await coursePanel.getByRole("button", { name: "Tạo môn học" }).click();
  await expect(page).toHaveURL(/\/admin\/courses\/\d+$/);
  const courseId = page.url().split("/").pop()!;
  await page.getByLabel("Tên chương").fill("Chương thử");
  await page.getByRole("button", { name: "Thêm chương" }).click();

  await openDetails(page.locator("details", { hasText: "+ Thêm bài học vào chương 1" }));
  await page.getByLabel("Tên bài học").fill("Bài có file lớn");
  const attachment = page.getByLabel("File đính kèm");
  const pdf = (size: number) => ({
    name: "bai-giang.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.alloc(size, "%PDF-1.4 "),
  });
  await attachment.setInputFiles(pdf(11 * MB));
  expect(await attachment.evaluate((input: HTMLInputElement) => input.validationMessage)).toContain(
    "vượt quá 10 MB",
  );
  await attachment.setInputFiles(pdf(3 * MB));
  await page.getByRole("button", { name: "Thêm bài học" }).click();
  await expect(page.getByRole("link", { name: /Bài 1\.1: Bài có file lớn/ })).toContainText("file");

  // TD-17: nạp hai câu hỏi (người soạn phải dạy một lớp của môn), xuất ra Excel rồi nạp lại chính file đó.
  await adminOpenClass(page, {
    course: courseName,
    name: e2eClassName("Q"),
    fee: "1.000.000",
    deposit: "200.000",
  });
  const header =
    "Mã câu hỏi,Mã môn,Email giảng viên,Loại,Nội dung,Phương án 1,Phương án 2,Phương án 3,Phương án 4,Phương án 5,Phương án 6,Đáp án đúng,Trạng thái";
  const template = await page.request.get("/admin/imports/template/questions");
  expect(template.ok()).toBe(true);
  const rows = [
    `,${courseId},${ACCOUNTS.teacher},Trắc nghiệm,E2E câu một ${suffix},Đúng,Sai,,,,,A,Hoạt động`,
    `,${courseId},${ACCOUNTS.teacher},Tự luận,E2E câu hai ${suffix},,,,,,,,Hoạt động`,
  ];
  const check = async (file: { name: string; mimeType: string; buffer: Buffer }) => {
    await page.goto("/admin/imports");
    await page.locator('select[name="kind"]').selectOption("questions");
    await page.getByLabel("File nạp").setInputFiles(file);
    await page.getByRole("button", { name: "Kiểm tra file" }).click();
  };
  await check({
    name: `e2e-cau-hoi-${suffix}.csv`,
    mimeType: "text/csv",
    buffer: Buffer.from([header, ...rows].join("\n"), "utf8"),
  });
  await page.getByRole("button", { name: "Áp dụng" }).click();
  await expect(page.getByTestId("import-message")).toContainText("thêm 2, sửa 0");

  await page.goto(`/admin/courses/${courseId}`);
  const [exported] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Xuất câu hỏi" }).click(),
  ]);
  await check({
    name: `e2e-cau-hoi-${suffix}.xlsx`,
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: await readFile((await exported.path())!),
  });
  await expect(page.getByTestId("import-message")).toContainText("không có thay đổi nào");
});
