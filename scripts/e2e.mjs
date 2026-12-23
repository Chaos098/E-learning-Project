// Chạy E2E trên bản production và CSDL riêng `elearning_e2e` được tạo mới mỗi lần, nên không phụ thuộc dữ liệu demo
// (khuyến mãi mẫu hết hạn, lớp đã khai giảng…) và không đụng tới CSDL đang dùng.
// Chạy: npm run test:e2e:prod   ·   thêm tham số Playwright: npm run test:e2e:prod -- --project=desktop
import "dotenv/config";

import { execSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { chromium } from "@playwright/test";
import pg from "pg";

const DB_NAME = "elearning_e2e";

const url = new URL(process.env.DATABASE_URL);
url.pathname = "/postgres";
const client = new pg.Client({ connectionString: url.toString() });
await client.connect();
await client.query(`DROP DATABASE IF EXISTS ${DB_NAME} WITH (FORCE)`);
await client.query(`CREATE DATABASE ${DB_NAME}`);
await client.end();
url.pathname = `/${DB_NAME}`;

const env = { ...process.env, DATABASE_URL: url.toString(), E2E_PROD: "1" };
env.E2E_PORT ??= "3110";
// File tải lên trong lúc test nằm ở thư mục tạm, không lẫn vào uploads/ của máy.
const uploads = mkdtempSync(path.join(tmpdir(), "elearning-e2e-"));
env.UPLOAD_DIR = uploads;
// Chưa tải Chromium của Playwright thì dùng Google Chrome đã cài trên máy.
if (!existsSync(chromium.executablePath())) env.E2E_CHANNEL ??= "chrome";

execSync("npx prisma migrate deploy", { stdio: "inherit", env });
if (!process.env.E2E_SKIP_BUILD) execSync("npm run build", { stdio: "inherit", env });

const result = spawnSync("npx", ["playwright", "test", ...process.argv.slice(2)], { stdio: "inherit", env });
rmSync(uploads, { recursive: true, force: true });
process.exit(result.status ?? 1);
