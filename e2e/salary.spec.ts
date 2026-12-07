import { execSync } from "node:child_process";

import { expect, test } from "@playwright/test";

import { ACCOUNTS, loginAs, uniqueSuffix } from "./helpers";

type Fixture = { month: string; teachers: { email: string; coefficient: string }[] };

test("AT-08 (US-45 → US-47): Admin tính lương tháng cho 3 giảng viên rồi duyệt; giảng viên chỉ thấy bảng lương của mình", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const output = execSync(`npx tsx scripts/e2e-fixture.ts ${uniqueSuffix()} payroll`, { encoding: "utf8" });
  const data = JSON.parse(output.trim().split("\n").pop()!) as Fixture;
  // Lương theo giờ mẫu 150.000 ₫; mỗi giảng viên 4 buổi × 2 giờ; giảng viên 2 vào trễ 15 phút một buổi (Q-95 (c)).
  const expected = ["1.200.000 ₫", "1.743.750 ₫", "2.400.000 ₫"];

  const adminContext = await browser.newContext();
  const admin = await adminContext.newPage();
  await loginAs(admin, ACCOUNTS.admin, "/admin");
  await admin.goto(`/admin/salaries?month=${data.month}`);
  await expect(admin.getByRole("heading", { name: /Bảng lương tháng/ })).toContainText("150.000 ₫");
  await admin.getByRole("button", { name: "Tính lương tháng này" }).click();
  for (const [index, teacher] of data.teachers.entries()) {
    const row = admin.getByTestId("salary-row").filter({ hasText: teacher.email });
    await expect(row).toContainText(expected[index]!);
    await expect(row).toContainText("8 giờ".replace("8", index === 1 ? "7" : "8"));
    await row.getByRole("button", { name: "Duyệt" }).click();
    await expect(row).toContainText("Đã duyệt");
  }
  const first = admin.getByTestId("salary-row").filter({ hasText: data.teachers[0]!.email });
  await first.getByRole("button", { name: "Đánh dấu đã trả" }).click();
  await expect(first.getByText("Đã trả").first()).toBeVisible();

  // Giảng viên 2 chỉ thấy đúng một bảng lương của mình (BR-20).
  const teacherContext = await browser.newContext();
  const teacher = await teacherContext.newPage();
  await loginAs(teacher, data.teachers[1]!.email, "/teacher");
  await teacher.goto("/teacher/salary");
  const mine = teacher.getByTestId("my-salary");
  await expect(mine).toHaveCount(1);
  await expect(mine).toContainText(expected[1]!);
  await expect(mine).toContainText("7 giờ 45 phút");
  await expect(mine).toContainText("Đã duyệt");
  await expect(teacher.getByText(expected[0]!)).toHaveCount(0);
});
