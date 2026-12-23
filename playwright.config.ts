import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${PORT}`;
// E2E_PROD=1: chạy trên bản đã `npm run build` — nhanh và nhẹ hơn dev server (không biên dịch từng trang).
const serverScript = process.env.E2E_PROD ? "start" : "dev";
// E2E_CHANNEL=chrome: dùng Google Chrome đã cài trên máy (hồ sơ tạm riêng) thay cho Chromium của Playwright.
const channel = process.env.E2E_CHANNEL;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  fullyParallel: true,
  // Dev server biên dịch trang ở lần mở đầu tiên nên cần chờ lâu hơn mặc định 5 giây.
  expect: { timeout: 15_000 },
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    // Thao tác không tìm thấy phần tử thì báo lỗi sớm, không chờ hết thời gian của cả test.
    actionTimeout: 20_000,
    channel,
    locale: "vi-VN",
    timezoneId: "Asia/Ho_Chi_Minh",
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run ${serverScript} -- --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
