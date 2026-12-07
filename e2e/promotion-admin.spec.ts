import { expect, type Page, test } from "@playwright/test";

import {
  ACCOUNTS,
  adminOpenClass,
  dateTimeFromNow,
  e2eClassName,
  formAlert,
  loginAs,
  openDetails,
  uniqueSuffix,
} from "./helpers";

/** Admin (đã đăng nhập) tạo môn học đang mở. */
async function createPublishedCourse(page: Page, courseName: string) {
  await page.goto("/admin/courses");
  const panel = page.locator("details", { hasText: "Tạo môn học" });
  await openDetails(panel);
  await panel.getByLabel("Tên môn học").fill(courseName);
  await panel.getByLabel("Mô tả").fill("Môn học tạo bởi kịch bản E2E khuyến mãi.");
  await panel.getByLabel("Trạng thái").selectOption("PUBLISHED");
  await panel.getByRole("button", { name: "Tạo môn học" }).click();
  await expect(page).toHaveURL(/\/admin\/courses\/\d+$/);
}

/** Admin (đã đăng nhập) điền form tạo chương trình giảm theo % và bấm "Lưu nháp". */
async function fillPromotion(
  page: Page,
  options: { name: string; percent: string; startInMinutes: number; endInMinutes: number; course: string },
) {
  await page.goto("/admin/promotions");
  await page.getByRole("link", { name: "+ Tạo chương trình" }).click();
  await expect(page).toHaveURL("/admin/promotions/new");
  await page.getByLabel("Tên chương trình").fill(options.name);
  await page.getByLabel("Mô tả").fill("Chương trình tạo bởi kịch bản E2E.");
  await page.getByLabel("Hình thức giảm").selectOption("PERCENT");
  await page.getByLabel("Mức giảm (%)").fill(options.percent);
  await page.getByLabel("Bắt đầu").fill(dateTimeFromNow(options.startInMinutes));
  await page.getByLabel("Kết thúc").fill(dateTimeFromNow(options.endInMinutes));
  await page.getByRole("checkbox", { name: options.course, exact: true }).check();
  await page.getByRole("button", { name: "Lưu nháp" }).click();
}

const DAY = 24 * 60;

test("US-51, US-52: Admin tạo, công bố, kết thúc sớm, huỷ, xoá chương trình khuyến mãi; khách thấy giá giảm; trùng thời gian bị chặn", async ({
  page,
}) => {
  test.setTimeout(150_000);
  page.on("dialog", (dialog) => dialog.accept());
  const suffix = uniqueSuffix();
  const courseName = `E2E KM ${suffix}`;
  const className = e2eClassName("KM");
  const promoName = `E2E Giảm 25% ${suffix}`;

  await loginAs(page, ACCOUNTS.admin, "/admin");
  await createPublishedCourse(page, courseName);
  await adminOpenClass(page, { course: courseName, name: className, fee: "1.000.000", deposit: "200.000" });

  // Tạo chương trình đang diễn ra (bắt đầu 10 phút trước, kết thúc sau 3 ngày) → Nháp → Công bố
  await fillPromotion(page, {
    name: promoName,
    percent: "25",
    startInMinutes: -10,
    endInMinutes: 3 * DAY,
    course: courseName,
  });
  await expect(page).toHaveURL(/\/admin\/promotions\/\d+$/);
  const promoUrl = page.url();
  await expect(page.getByRole("heading", { level: 1, name: promoName })).toBeVisible();
  await expect(page.getByText("Nháp", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Công bố" }).click();
  await expect(page.getByText("Đang diễn ra", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Kết thúc sớm" })).toBeVisible();

  // Danh sách chương trình
  await page.goto("/admin/promotions");
  await expect(page.getByRole("link", { name: promoName })).toBeVisible();

  // Khách thấy giá giảm ở danh mục và chi tiết môn (US-52)
  await page.context().clearCookies();
  await page.goto("/courses");
  await page.getByLabel("Tìm theo tên môn học").fill(suffix);
  await page.getByRole("button", { name: "Tìm" }).click();
  const card = page.getByRole("link", { name: new RegExp(courseName) });
  await expect(card).toContainText("−25%");
  await expect(card.getByTestId("price-sale")).toContainText("Từ 750.000 ₫");
  await expect(card.locator("s")).toHaveText("1.000.000 ₫");
  await card.click();
  await expect(page.getByRole("heading", { level: 1, name: courseName })).toBeVisible();
  const promotion = page.getByTestId("course-promotion");
  await expect(promotion).toContainText("−25%");
  await expect(promotion).toContainText(promoName);
  await expect(promotion.getByTestId("promotion-countdown")).toHaveText(
    /Còn 2 ngày \d{2}:\d{2}:\d{2} với giá này/,
  );
  const openClass = page.getByTestId("open-class").filter({ hasText: className });
  await expect(openClass.getByTestId("price-sale")).toContainText("750.000 ₫");
  await expect(openClass.getByTestId("price-sale")).toContainText("−25%");
  const courseUrl = page.url();

  // Q-44: tạo chương trình trùng thời gian cho cùng môn thì bị báo lỗi kèm tên chương trình đang trùng
  await loginAs(page, ACCOUNTS.admin, "/admin");
  await fillPromotion(page, {
    name: `E2E Trùng ${suffix}`,
    percent: "10",
    startInMinutes: DAY,
    endInMinutes: 2 * DAY,
    course: courseName,
  });
  const overlap = formAlert(page).filter({ hasText: "trùng thời gian" });
  await expect(overlap).toBeVisible();
  await expect(overlap).toContainText(`"${courseName}" (chương trình "${promoName}")`);
  await expect(page).toHaveURL("/admin/promotions/new");
  await expect(page.getByLabel("Tên chương trình")).toHaveValue(`E2E Trùng ${suffix}`);

  // Chương trình sắp diễn ra (sau khi chương trình đầu kết thúc): công bố → huỷ → xoá
  const futureName = `E2E Sắp tới ${suffix}`;
  await fillPromotion(page, {
    name: futureName,
    percent: "15",
    startInMinutes: 5 * DAY,
    endInMinutes: 6 * DAY,
    course: courseName,
  });
  await expect(page).toHaveURL(/\/admin\/promotions\/\d+$/);
  await page.getByRole("button", { name: "Công bố" }).click();
  await expect(page.getByText("Sắp diễn ra", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Huỷ chương trình" }).click();
  await expect(page.getByText("Đã huỷ", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Xoá" }).click();
  await expect(page).toHaveURL("/admin/promotions");
  await expect(page.getByRole("link", { name: futureName })).toHaveCount(0);

  // Kết thúc sớm chương trình đang diễn ra → khách thấy lại giá gốc
  await page.goto(promoUrl);
  await page.getByRole("button", { name: "Kết thúc sớm" }).click();
  await expect(page.getByText("Đã kết thúc", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Kết thúc sớm" })).toHaveCount(0);

  await page.context().clearCookies();
  await page.goto(courseUrl);
  await expect(page.getByRole("heading", { level: 1, name: courseName })).toBeVisible();
  await expect(page.getByTestId("course-promotion")).toHaveCount(0);
  const plainClass = page.getByTestId("open-class").filter({ hasText: className });
  await expect(plainClass.getByTestId("price-sale")).toHaveCount(0);
  await expect(plainClass).toContainText("1.000.000 ₫");
});
