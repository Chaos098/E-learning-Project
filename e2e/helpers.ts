import { expect, type Locator, type Page } from "@playwright/test";

/** Mật khẩu chung của tài khoản mẫu trong prisma/seed.ts (chỉ dùng trên máy cá nhân). */
export const DEMO_PASSWORD = "matkhau123";

export const ACCOUNTS = {
  admin: "admin@elearning.local",
  teacher: "gv.tranb@elearning.local",
  student: "hv01@elearning.local",
} as const;

export function uniqueSuffix() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export async function login(page: Page, email: string, password = DEMO_PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu").fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
}

/** Trên điện thoại menu thu vào nút ☰; mở nó ra trước khi tìm mục menu. */
export async function openMenu(page: Page) {
  const toggle = page.getByLabel("Mở menu");
  if (await toggle.isVisible()) await toggle.click();
}

/** Danh sách mục menu đang hiển thị. */
export async function menuItems(page: Page) {
  await openMenu(page);
  const nav = page.getByRole("navigation", { name: "Menu" }).filter({ visible: true });
  await expect(nav).toBeVisible();
  return nav.getByRole("link").allTextContents();
}

/** Thông báo lỗi của form (không lẫn với vùng thông báo chuyển trang của Next, cũng có role="alert"). */
export function formAlert(page: Page | Locator) {
  return page.locator('p[role="alert"]');
}

/** Mở một khối <details> (bấm vào summary sẽ đóng lại nếu nó đang mở sẵn). */
export async function openDetails(details: Locator) {
  await details.evaluate((element) => {
    (element as HTMLDetailsElement).open = true;
  });
}

export async function logout(page: Page) {
  await openMenu(page);
  await page.getByRole("button", { name: "Đăng xuất" }).filter({ visible: true }).click();
  await expect(page).toHaveURL("/");
}

const HCM = "Asia/Ho_Chi_Minh";

/** Ngày (yyyy-MM-dd, giờ Việt Nam) cách hôm nay `days` ngày — dùng cho ô `type="date"`. */
export function dateFromToday(days: number) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: HCM }).format(new Date());
  return new Date(new Date(`${today}T00:00:00Z`).getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

/** Thời điểm (yyyy-MM-ddTHH:mm, giờ Việt Nam) cách bây giờ `minutes` phút — dùng cho ô `datetime-local`. */
export function dateTimeFromNow(minutes: number) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: HCM,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(Date.now() + minutes * 60_000))
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** Đăng nhập rồi chờ về đúng trang chủ của vai trò. */
export async function loginAs(page: Page, email: string, home: string) {
  await login(page, email);
  await expect(page).toHaveURL(home);
}

/** Khách tự đăng ký một tài khoản học viên mới (email @e2e.local để được dọn sau khi chạy). */
export async function registerStudent(page: Page, name: string) {
  const email = `hv-${uniqueSuffix()}@e2e.local`;
  await page.goto("/register");
  await page.getByLabel("Họ tên").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByLabel("Nhập lại mật khẩu").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Đăng ký" }).click();
  await expect(page).toHaveURL("/student");
  return email;
}

export const SEED = {
  python: "Lập trình Python cơ bản",
  database: "Cơ sở dữ liệu",
  teacherOption: "Trần Văn B (gv.tranb@elearning.local)",
} as const;

/**
 * Admin (đã đăng nhập) mở một lớp mới đang nhận đăng ký, khai giảng sau hôm nay 20 ngày (BR-35: ≥ 7 ngày).
 * Tên lớp phải bắt đầu bằng "E2E" để được dọn. Trả về mã lớp.
 */
export async function adminOpenClass(
  page: Page,
  options: { course: string; name: string; fee: string; deposit: string; min?: string; max?: string },
) {
  await page.goto("/admin/classes/new");
  await page.getByLabel("Môn học").selectOption({ label: options.course });
  await page.getByLabel("Giảng viên").selectOption({ label: SEED.teacherOption });
  await page.getByLabel("Tên lớp").fill(options.name);
  await page.getByLabel("Học phí (đồng)").fill(options.fee);
  await page.getByLabel("Tiền cọc (đồng)").fill(options.deposit);
  await page.getByLabel("Sĩ số tối thiểu").fill(options.min ?? "1");
  await page.getByLabel("Sĩ số tối đa").fill(options.max ?? "30");
  await page.getByLabel("Ngày khai giảng").fill(dateFromToday(20));
  await page.getByLabel("Ngày kết thúc").fill(dateFromToday(80));
  await page.getByRole("button", { name: "Mở lớp" }).click();
  await expect(page).toHaveURL(/\/admin\/classes\/\d+$/);
  return Number(new URL(page.url()).pathname.split("/").pop());
}

/** Tên lớp E2E duy nhất, tối đa 20 ký tự. */
export function e2eClassName(tag: string) {
  return `E2E${tag}-${uniqueSuffix()}`.slice(0, 20);
}

/** Mở trang chi tiết môn qua ô tìm kiếm của danh mục (không phụ thuộc phân trang). */
export async function openCourseFromCatalog(page: Page, courseName: string, query = courseName) {
  await page.goto("/courses");
  await page.getByLabel("Tìm theo tên môn học").fill(query);
  await page.getByRole("button", { name: "Tìm" }).click();
  await page
    .getByRole("link", { name: new RegExp(courseName) })
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1, name: courseName })).toBeVisible();
}

/** Học viên bấm "Thêm vào giỏ đăng ký" ở lớp `className` trên trang chi tiết môn; được chuyển tới giỏ. */
export async function addClassToCart(page: Page, courseName: string, className: string) {
  await openCourseFromCatalog(page, courseName);
  await page
    .getByTestId("open-class")
    .filter({ hasText: className })
    .getByRole("button", { name: "Thêm vào giỏ đăng ký" })
    .click();
  await expect(page).toHaveURL("/student/cart");
  await expect(page.getByTestId("cart-line").filter({ hasText: `Lớp ${className}` })).toBeVisible();
}
