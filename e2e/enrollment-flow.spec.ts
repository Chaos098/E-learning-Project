import { expect, type Page, test } from "@playwright/test";

import {
  ACCOUNTS,
  addClassToCart,
  adminOpenClass,
  e2eClassName,
  loginAs,
  openCourseFromCatalog,
  openDetails,
  registerStudent,
  SEED,
} from "./helpers";

/**
 * Demo cuối Sprint 3 (PLAN.md): đăng ký nhiều lớp, trả đủ / đặt cọc, thanh toán giả lập, vào lớp học bài,
 * khuyến mãi theo môn. Dùng chương trình mẫu "Khai giảng tháng 12" (Python −20%, tối đa 500.000 ₫) trong prisma/seed.ts.
 * Mỗi kịch bản tự mở lớp mới (tên "E2E…", khai giảng sau 20 ngày) và tự đăng ký học viên mới (@e2e.local)
 * để chạy lại được nhiều lần và không phụ thuộc lớp mẫu có thể đã bị tự huỷ (G-5).
 */

const PROMO_NAME = "Khai giảng tháng 12";
const COUNTDOWN = /Còn (\d+ ngày )?\d{2}:\d{2}:\d{2} với giá này/;

/** Admin mở các lớp cần cho kịch bản rồi đăng xuất (xoá cookie). */
async function openClassesAsAdmin(
  page: Page,
  classes: { course: string; name: string; fee: string; deposit: string }[],
) {
  await loginAs(page, ACCOUNTS.admin, "/admin");
  for (const item of classes) await adminOpenClass(page, item);
  await page.context().clearCookies();
}

function myCourse(page: Page, className: string) {
  return page.getByTestId("my-course").filter({ hasText: `Lớp ${className}` });
}

test("AT-09 (hiển thị): khách thấy môn Python có giá gạch ngang, nhãn −20% và đếm ngược", async ({
  page,
}) => {
  const pyClass = e2eClassName("PY");
  await openClassesAsAdmin(page, [
    { course: SEED.python, name: pyClass, fee: "2.000.000", deposit: "500.000" },
  ]);

  // Danh mục: thẻ môn có nhãn khuyến mãi, giá "Từ" sau giảm, giá gốc gạch ngang, đếm ngược (US-52)
  await page.goto("/courses");
  await page.getByLabel("Tìm theo tên môn học").fill("Python");
  await page.getByRole("button", { name: "Tìm" }).click();
  const card = page.getByRole("link", { name: new RegExp(SEED.python) });
  await expect(card).toContainText("−20%");
  await expect(card.getByTestId("price-sale")).toContainText("Từ 1.600.000 ₫");
  await expect(card.locator("s")).toHaveText("2.000.000 ₫");
  const cardCountdown = card.getByTestId("promotion-countdown");
  await expect(cardCountdown).toHaveText(COUNTDOWN);
  const firstTick = await cardCountdown.textContent();
  await expect(cardCountdown).not.toHaveText(firstTick ?? "");

  // Chi tiết môn: khối khuyến mãi và giá từng lớp
  await card.click();
  await expect(page.getByRole("heading", { level: 1, name: SEED.python })).toBeVisible();
  const promotion = page.getByTestId("course-promotion");
  await expect(promotion).toContainText("−20%");
  await expect(promotion).toContainText(PROMO_NAME);
  await expect(promotion).toContainText("Áp dụng khi trả đủ học phí.");
  await expect(promotion.getByTestId("promotion-countdown")).toHaveText(COUNTDOWN);

  const openClass = page.getByTestId("open-class").filter({ hasText: pyClass });
  const price = openClass.getByTestId("price-sale");
  await expect(price).toContainText("1.600.000 ₫");
  await expect(price).toContainText("−20%");
  await expect(price.locator("s")).toHaveText("2.000.000 ₫");
  await expect(openClass).toContainText("Cọc 500.000 ₫");

  // Khách chưa đăng nhập không có nút thêm vào giỏ, chỉ có nút đăng nhập để đăng ký
  await expect(page.getByRole("button", { name: "Thêm vào giỏ đăng ký" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Đăng nhập để đăng ký" })).toBeVisible();
});

test("AT-03 (trả đủ), AT-05: học viên đăng ký 2 lớp, trả đủ với giá khuyến mãi, vào lớp học 3 bài và tiến độ tăng", async ({
  page,
}) => {
  test.setTimeout(150_000);
  const pyClass = e2eClassName("PY");
  const dbClass = e2eClassName("DB");
  await openClassesAsAdmin(page, [
    { course: SEED.python, name: pyClass, fee: "2.000.000", deposit: "500.000" },
    { course: SEED.database, name: dbClass, fee: "1.500.000", deposit: "400.000" },
  ]);

  await registerStudent(page, "Học viên E2E trả đủ");
  await expect(page.getByText("Bạn chưa đăng ký lớp nào.")).toBeVisible();

  // US-17: cho 2 lớp của 2 môn vào giỏ
  await addClassToCart(page, SEED.python, pyClass);
  await addClassToCart(page, SEED.database, dbClass);
  const lines = page.getByTestId("cart-line");
  await expect(lines).toHaveCount(2);
  const pyLine = lines.filter({ hasText: `Lớp ${pyClass}` });
  await expect(pyLine.getByTestId("price-sale")).toContainText("1.600.000 ₫");
  await expect(pyLine.getByTestId("price-sale")).toContainText("−20%");
  await expect(pyLine).toContainText(PROMO_NAME);
  await expect(pyLine.getByTestId("promotion-countdown")).toHaveText(COUNTDOWN);
  const dbLine = lines.filter({ hasText: `Lớp ${dbClass}` });
  await expect(dbLine.getByTestId("price-sale")).toHaveCount(0);
  await expect(dbLine).toContainText("1.500.000 ₫");

  // US-53, BR-27: trả đủ thì được giảm; đặt cọc thì tính theo giá gốc
  const full = page.getByRole("radio", { name: /Trả đủ học phí/ });
  const deposit = page.getByRole("radio", { name: /Đặt cọc trước/ });
  await expect(full).toBeChecked();
  const fullOption = page.locator("label").filter({ has: full });
  await expect(fullOption).toContainText("Trả đủ học phí: 3.100.000 ₫");
  await expect(fullOption).toContainText("Đã giảm 400.000 ₫ nhờ khuyến mãi (giá gốc 3.500.000 ₫)");
  await deposit.check();
  const depositOption = page.locator("label").filter({ has: deposit });
  await expect(depositOption).toContainText("Đặt cọc trước: 900.000 ₫");
  await expect(depositOption).toContainText("Trả phần còn lại 2.600.000 ₫ sau");
  await expect(depositOption).toContainText("giá gốc 3.500.000 ₫");
  await full.check();
  await expect(full).toBeChecked();

  // US-17, US-18: tạo đơn rồi thanh toán giả lập
  await page.getByRole("button", { name: "Tạo đơn và thanh toán" }).click();
  await expect(page).toHaveURL(/\/student\/orders\/\d+$/);
  await expect(page.getByRole("heading", { level: 1, name: /Đơn đăng ký #\d+/ })).toBeVisible();
  await expect(page.getByTestId("order-total")).toHaveText("3.100.000 ₫");
  await expect(page.getByTestId("order-line").filter({ hasText: pyClass })).toContainText(
    `Giảm 400.000 ₫ (${PROMO_NAME})`,
  );
  await page.getByRole("button", { name: "Thanh toán 3.100.000 ₫" }).click();
  // Thanh toán xong: có giao dịch trả đủ, đơn "Đã trả đủ", hết nút thanh toán
  await expect(page.getByText(/Trả đủ · giả lập/)).toBeVisible();
  await expect(page.getByText("Đã trả đủ", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Thanh toán/ })).toHaveCount(0);
  await expect(page.getByRole("status"), "Học viên phải thấy thông báo đã thanh toán").toContainText(
    "Đã thanh toán 3.100.000 ₫. Đơn đã trả đủ, bạn đã vào được lớp.",
    { timeout: 3_000 },
  );
  await page.reload();
  await expect(page.getByText("Đã trả đủ", { exact: true })).toBeVisible();

  // US-19, US-23: "Môn học của tôi" có 2 lớp đang học, tiến độ 0%
  await page.getByRole("link", { name: "Vào Môn học của tôi" }).click();
  await expect(page).toHaveURL("/student");
  await expect(page.getByTestId("my-course")).toHaveCount(2);
  await expect(page.getByTestId("debt-notice")).toHaveCount(0);
  for (const name of [pyClass, dbClass]) {
    await expect(myCourse(page, name)).toContainText("Đang học");
    await expect(myCourse(page, name).getByTestId("course-progress")).toHaveText("0%");
  }

  // US-24, AT-05: môn Cơ sở dữ liệu có 5 bài; hoàn thành 1 bài → 20%, 3 bài → 60%
  await myCourse(page, dbClass).getByRole("link", { name: "Vào lớp học" }).click();
  await expect(page).toHaveURL(/\/student\/classes\/\d+$/);
  const classUrl = page.url();
  await expect(page.getByRole("heading", { level: 1, name: SEED.database })).toBeVisible();
  await page.getByRole("link", { name: "Bài 1.1: Bảng, khoá chính, khoá ngoại" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Bài 1.1: Bảng, khoá chính, khoá ngoại" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Hoàn thành" }).click();
  await expect(page.getByTestId("lesson-completed")).toBeVisible();

  await page.goto("/student");
  await expect(myCourse(page, dbClass).getByTestId("course-progress")).toHaveText("20%");

  await page.goto(classUrl);
  await page.getByRole("link", { name: "Bài 1.2: Sơ đồ ERD" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bài 1.2: Sơ đồ ERD" })).toBeVisible();
  await page.getByRole("button", { name: "Hoàn thành" }).click();
  await expect(page.getByTestId("lesson-completed")).toBeVisible();
  // Nút "Bài sau" đi sang bài đầu của chương kế tiếp
  await page.getByRole("link", { name: "Bài sau" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bài 2.1: SELECT và WHERE" })).toBeVisible();
  await page.getByRole("button", { name: "Hoàn thành" }).click();
  await expect(page.getByTestId("lesson-completed")).toBeVisible();

  await page.goto(classUrl);
  await expect(page.getByText("Tiến độ 60%")).toBeVisible();
  await expect(page.getByText("✓ Đã học")).toHaveCount(3);

  await page.goto("/student");
  const dbCard = myCourse(page, dbClass);
  await expect(dbCard.getByTestId("course-progress")).toHaveText("60%");
  await expect(dbCard.getByRole("progressbar", { name: "Tiến độ học" })).toHaveAttribute(
    "aria-valuenow",
    "60",
  );
  await expect(myCourse(page, pyClass).getByTestId("course-progress")).toHaveText("0%");
});

test("AT-03 (đặt cọc), BR-22: học viên đặt cọc thì thấy thông báo nợ, bị chặn đăng ký thêm; trả phần còn lại thì hết nợ", async ({
  page,
}) => {
  test.setTimeout(150_000);
  const firstClass = e2eClassName("DBA");
  const secondClass = e2eClassName("DBB");
  await openClassesAsAdmin(page, [
    { course: SEED.database, name: firstClass, fee: "1.500.000", deposit: "400.000" },
    { course: SEED.database, name: secondClass, fee: "1.500.000", deposit: "400.000" },
  ]);

  await registerStudent(page, "Học viên E2E đặt cọc");

  // Đặt cọc 1 lớp
  await addClassToCart(page, SEED.database, firstClass);
  await page.getByRole("radio", { name: /Đặt cọc trước: 400\.000 ₫/ }).check();
  await page.getByRole("button", { name: "Tạo đơn và thanh toán" }).click();
  await expect(page).toHaveURL(/\/student\/orders\/\d+$/);
  const orderId = new URL(page.url()).pathname.split("/").pop();
  await expect(page.getByText("Đặt cọc trước", { exact: false }).first()).toBeVisible();
  await page.getByRole("button", { name: "Đặt cọc 400.000 ₫" }).click();
  await expect(page.getByRole("status")).toContainText("Đã đặt cọc 400.000 ₫. Bạn đã vào được lớp");

  // Q-90: thông báo nợ theo từng lớp; đã cọc thì vào được lớp (BR-10)
  await page.goto("/student");
  const notice = page.getByTestId("debt-notice");
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("Bạn còn nợ học phí (1)");
  await openDetails(notice);
  await expect(notice).toContainText(
    `Môn ${SEED.database} (lớp ${firstClass}) mới đặt cọc 400.000 ₫, còn thiếu 1.100.000 ₫`,
  );
  await expect(myCourse(page, firstClass).getByRole("link", { name: "Vào lớp học" })).toBeVisible();

  // BR-22: còn đơn mới đặt cọc thì không tạo được đơn mới
  await addClassToCart(page, SEED.database, secondClass);
  await expect(
    page.getByRole("alert").filter({ hasText: "Bạn còn đơn mới đặt cọc chưa trả đủ học phí" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Tạo đơn và thanh toán" })).toBeDisabled();

  // Trang đơn đăng ký: đơn còn thiếu có nút thanh toán phần còn lại
  await page.goto("/student/orders");
  await expect(page.getByTestId("debt-notice")).toBeVisible();
  await expect(page.getByRole("link", { name: "Thanh toán 1.100.000 ₫" })).toBeVisible();

  // Trả phần còn lại từ liên kết trong thông báo nợ
  await openDetails(page.getByTestId("debt-notice"));
  await page.getByRole("link", { name: `thanh toán đơn #${orderId}` }).click();
  await expect(page).toHaveURL(`/student/orders/${orderId}`);
  await page.getByRole("button", { name: "Trả phần còn lại 1.100.000 ₫" }).click();
  await expect(page.getByText(/Trả phần còn lại · giả lập/)).toBeVisible();
  await expect(page.getByText("Đã trả đủ", { exact: true })).toBeVisible();
  await expect(page.getByRole("status"), "Học viên phải thấy thông báo đã trả phần còn lại").toContainText(
    "Đã thanh toán 1.100.000 ₫. Đơn đã trả đủ",
    { timeout: 3_000 },
  );

  await page.goto("/student");
  await expect(page.getByTestId("debt-notice")).toHaveCount(0);
  await expect(myCourse(page, firstClass)).toContainText("Đang học");

  // Hết nợ: lớp thứ hai vẫn trong giỏ và tạo đơn được
  await page.goto("/student/cart");
  await expect(page.getByTestId("cart-line").filter({ hasText: `Lớp ${secondClass}` })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Bạn còn đơn mới đặt cọc" })).toHaveCount(0);
  const checkout = page.getByRole("button", { name: "Tạo đơn và thanh toán" });
  await expect(checkout).toBeEnabled();
  await checkout.click();
  await expect(page).toHaveURL(/\/student\/orders\/\d+$/);
  await expect(page.getByRole("button", { name: "Thanh toán 1.500.000 ₫" })).toBeVisible();
});

test("BR-10: học viên chưa đăng ký lớp thì không vào được nội dung lớp", async ({ page }) => {
  const dbClass = e2eClassName("DBX");
  await loginAs(page, ACCOUNTS.admin, "/admin");
  const classId = await adminOpenClass(page, {
    course: SEED.database,
    name: dbClass,
    fee: "1.500.000",
    deposit: "400.000",
  });
  await page.context().clearCookies();

  await registerStudent(page, "Học viên E2E chưa đăng ký");
  await page.goto(`/student/classes/${classId}`);
  await expect(page).toHaveURL("/student");

  // Khách xem chi tiết môn vẫn chỉ thấy tên bài, không thấy nội dung
  await page.context().clearCookies();
  await openCourseFromCatalog(page, SEED.database, "Cơ sở dữ liệu");
  await expect(page.getByText("Bài 1.1: Bảng, khoá chính, khoá ngoại")).toBeVisible();
  await expect(page.getByText('Nội dung bài "Bảng, khoá chính, khoá ngoại"')).toHaveCount(0);
});

test("US-20 (B4): học viên huỷ đơn chưa thanh toán rồi đăng ký lại được chính lớp đó", async ({ page }) => {
  const className = e2eClassName("CX");
  await openClassesAsAdmin(page, [
    { course: SEED.database, name: className, fee: "1.200.000", deposit: "300.000" },
  ]);
  await registerStudent(page, "Học viên E2E Huỷ đơn");

  await addClassToCart(page, SEED.database, className);
  await page.getByRole("button", { name: "Tạo đơn và thanh toán" }).click();
  await expect(page).toHaveURL(/\/student\/orders\/\d+$/);

  // Nút "Huỷ đơn" có hộp xác nhận (thao tác không hoàn tác được)
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Huỷ đơn" }).click();
  await expect(page).toHaveURL("/student/orders");
  await expect(page.getByRole("row").filter({ hasText: className })).toContainText("Đã huỷ");

  // Đơn đã huỷ không giữ chỗ đăng ký: cho lại lớp vào giỏ và tạo đơn mới được
  await addClassToCart(page, SEED.database, className);
  await expect(page.getByRole("button", { name: "Tạo đơn và thanh toán" })).toBeEnabled();
});
