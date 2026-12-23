import { execSync } from "node:child_process";

import { expect, test } from "@playwright/test";

import { ACCOUNTS, DEMO_PASSWORD, login, loginAs, logout, registerStudent, uniqueSuffix } from "./helpers";

type Fixture = { classId: number; className: string };

test("US-14, US-15: giảng viên xin không dạy lớp; Admin duyệt và giao lớp cho giảng viên khác", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const output = execSync(`npx tsx scripts/e2e-fixture.ts ${uniqueSuffix()}`, { encoding: "utf8" });
  const data = JSON.parse(output.trim().split("\n").pop()!) as Fixture;

  const teacher = await (await browser.newContext()).newPage();
  await loginAs(teacher, ACCOUNTS.teacher, "/teacher");
  await expect(teacher.getByTestId("teacher-overview")).toBeVisible();
  await teacher.goto(`/teacher/classes/${data.classId}`);
  await teacher
    .getByLabel("Lý do không dạy được lớp này")
    .fill("Tôi có lịch công tác dài ngày trong tháng tới.");
  await teacher.getByRole("button", { name: "Gửi đề xuất" }).click();
  await expect(teacher.getByTestId("decline-requests")).toContainText("Đang chờ");

  const admin = await (await browser.newContext()).newPage();
  await loginAs(admin, ACCOUNTS.admin, "/admin");
  await admin.goto("/admin/requests?status=PENDING");
  const row = admin.getByTestId("decline-request").filter({ hasText: data.className });
  await row
    .getByLabel("Giảng viên thay thế (khi duyệt)")
    .selectOption({ label: "Lê Thị C (gv.lec@elearning.local)" });
  await row.getByRole("button", { name: "Duyệt và đổi giảng viên" }).click();
  await expect(admin.getByTestId("decline-request").filter({ hasText: data.className })).toHaveCount(0);
  await admin.goto("/admin/requests?status=APPROVED");
  await expect(admin.getByTestId("decline-request").filter({ hasText: data.className })).toContainText(
    "Đã duyệt",
  );
  await admin.goto(`/admin/classes/${data.classId}`);
  await expect(admin.getByRole("definition").filter({ hasText: "Lê Thị C" }).first()).toBeVisible();

  // Lớp đã giao cho người khác: giảng viên cũ không còn thấy lớp.
  const response = await teacher.goto(`/teacher/classes/${data.classId}`);
  expect(response?.status()).toBe(404);
});

test("US-04: người dùng sửa tên và đổi mật khẩu (phải nhập mật khẩu cũ), đăng nhập lại bằng mật khẩu mới", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const email = await registerStudent(page, `HV Hồ sơ ${uniqueSuffix()}`);
  await page.goto("/profile");
  await expect(page.getByTestId("profile-info")).toContainText(email);
  const nameForm = page.getByRole("form", { name: "Sửa họ tên" });
  await nameForm.getByLabel("Họ tên").fill("Học viên Đổi Tên");
  await nameForm.getByRole("button", { name: "Lưu họ tên" }).click();
  await expect(page.getByText(/Đã lưu họ tên/)).toBeVisible();

  const form = page.getByRole("form", { name: "Đổi mật khẩu" });
  await form.getByLabel("Mật khẩu hiện tại").fill("sai-mat-khau");
  await form.getByLabel("Mật khẩu mới", { exact: true }).fill("matkhau-moi-123");
  await form.getByLabel("Nhập lại mật khẩu mới").fill("matkhau-moi-123");
  await form.getByRole("button", { name: "Đổi mật khẩu" }).click();
  await expect(form.getByText("Mật khẩu hiện tại không đúng.")).toBeVisible();
  await form.getByLabel("Mật khẩu hiện tại").fill(DEMO_PASSWORD);
  await form.getByLabel("Mật khẩu mới", { exact: true }).fill("matkhau-moi-123");
  await form.getByLabel("Nhập lại mật khẩu mới").fill("matkhau-moi-123");
  await form.getByRole("button", { name: "Đổi mật khẩu" }).click();
  await expect(form.getByText("Đã đổi mật khẩu.")).toBeVisible();

  await logout(page);
  await login(page, email, "matkhau-moi-123");
  await expect(page).toHaveURL("/student");
});

test("US-22, US-48: Admin xem tổng quan và theo dõi giao dịch hoàn tiền", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin, "/admin");
  await expect(page.getByText("Tiền đã thu")).toBeVisible();
  await page.goto("/admin/payments?type=REFUND");
  await expect(page.getByTestId("payment-totals")).toContainText("giao dịch");
  const rows = page.getByTestId("payment-row");
  const count = await rows.count();
  for (let i = 0; i < count; i += 1) await expect(rows.nth(i)).toContainText("Hoàn tiền");
});
