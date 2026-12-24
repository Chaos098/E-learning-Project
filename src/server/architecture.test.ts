// @vitest-environment node
// NFR-13 (Q-78 → Q-80), docs/architecture.md mục 4: lưới an toàn thứ hai bên cạnh ESLint.
// Quét import của mọi file trong src/ và khẳng định quy tắc 3 lớp: chỉ gọi xuống, không gọi ngược, không vượt tầng,
// chỉ lớp truy cập dữ liệu dùng Prisma. Bắt cả những gì `no-restricted-imports` bỏ sót: import tương đối
// ("../../lib/db"), import() động, require(), và file mới chưa thuộc nhóm nào.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const CODE_FILE = /\.(tsx?|mts|cts|jsx?|mjs|cjs)$/;

type Layer = "presentation" | "business" | "data" | "shared" | "util" | "test";

const LAYER_LABEL: Record<Layer, string> = {
  presentation: "trình bày",
  business: "nghiệp vụ",
  data: "truy cập dữ liệu",
  shared: "dùng chung (DTO)",
  util: "tiện ích src/lib",
  test: "test",
};

/** Nhóm file theo docs/architecture.md mục 4.1 – 4.2 (cùng nhóm với eslint.config.mjs). `null`: chưa thuộc nhóm nào. */
function layerOf(rel: string): Layer | null {
  if (/\.test\.tsx?$/.test(rel) || rel.startsWith("src/test/")) return "test";
  if (rel === "src/lib/db.ts") return "data";
  if (rel.startsWith("src/lib/")) return "util";
  if (
    rel.startsWith("src/app/") ||
    rel.startsWith("src/components/") ||
    rel.startsWith("src/types/") ||
    rel === "src/proxy.ts" ||
    rel === "src/server/action-state.ts" ||
    rel === "src/server/auth/session.ts" ||
    rel === "src/server/auth/config.ts" ||
    /^src\/server\/(?:.+\/)?actions\.ts$/.test(rel)
  ) {
    return "presentation";
  }
  if (
    /^src\/server\/(?!shared\/)(?:.+\/)?(?:service|queries|schemas|pricing)\.ts$/.test(rel) ||
    rel.startsWith("src/server/imports/handlers/") ||
    rel === "src/server/auth/roles.ts"
  ) {
    return "business";
  }
  if (
    /^src\/server\/(?:.+\/)?dto\.ts$/.test(rel) ||
    rel.startsWith("src/server/shared/") ||
    rel === "src/server/errors.ts" ||
    rel === "src/server/files/rules.ts"
  ) {
    return "shared";
  }
  if (
    /^src\/server\/(?:.+\/)?repository\.ts$/.test(rel) ||
    rel.startsWith("src/server/data/") ||
    rel === "src/server/files/storage.ts"
  ) {
    return "data";
  }
  return null;
}

function walk(dirRel: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(path.join(ROOT, dirRel), { withFileTypes: true })) {
    const rel = path.posix.join(dirRel, entry.name);
    if (entry.isDirectory()) {
      if (rel === "src/generated") continue;
      out.push(...walk(rel));
    } else if (CODE_FILE.test(entry.name)) {
      out.push(rel);
    }
  }
  return out;
}

/** Bỏ chú thích để chữ "import" trong comment không bị tính. */
function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\"'`])\/\/.*$/gm, "$1");
}

const IMPORT_PATTERNS = [
  // import x from "a" · import { a, type B } from "a" · import type * as X from "a" · export { a } from "a" (kể cả nhiều dòng)
  /\b(?:import|export)\s+(?:type\s+)?[\w*{}\s,$]*?\s*from\s*["']([^"']+)["']/g,
  // import "a" (chỉ để chạy side effect)
  /\bimport\s*["']([^"']+)["']/g,
  // import("a") động
  /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
  // require("a")
  /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g,
];

function importSpecifiers(code: string): string[] {
  const clean = stripComments(code);
  const found = new Set<string>();
  for (const pattern of IMPORT_PATTERNS) {
    for (const match of clean.matchAll(pattern)) found.add(match[1]!);
  }
  return [...found];
}

/** Đổi "@/x" và "./x", "../x" thành đường dẫn file trong repo; gói npm giữ nguyên tên. */
function resolveTarget(fromRel: string, specifier: string): { kind: "file" | "package"; id: string } {
  let base: string;
  if (specifier.startsWith("@/")) base = `src/${specifier.slice(2)}`;
  else if (specifier.startsWith(".")) base = path.posix.join(path.posix.dirname(fromRel), specifier);
  else return { kind: "package", id: specifier };
  const clean = path.posix.normalize(base).replace(/\.(tsx?|mts|cts|jsx?|mjs|cjs)$/, "");
  for (const ext of [".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    if (existsSync(path.join(ROOT, clean + ext))) return { kind: "file", id: clean + ext };
  }
  return { kind: "file", id: clean };
}

const PRISMA_PACKAGE = /^(?:@prisma\/|prisma(?:\/|$)|pg(?:\/|$))/;
const FRAMEWORK_PACKAGE = /^(?:next|next-auth|react|react-dom)(?:\/|$)/;

/** Lý do một import vi phạm quy tắc phân tầng; `null` nếu hợp lệ. */
function violation(fromRel: string, specifier: string): string | null {
  const from = layerOf(fromRel);
  if (!from || from === "test") return null;
  const target = resolveTarget(fromRel, specifier);

  if (target.kind === "package") {
    if (PRISMA_PACKAGE.test(target.id) && from !== "data") {
      return "chỉ lớp truy cập dữ liệu được dùng Prisma / driver CSDL";
    }
    if (FRAMEWORK_PACKAGE.test(target.id) && from !== "presentation") {
      return "chỉ lớp trình bày được phụ thuộc Next.js, Auth.js, React";
    }
    return null;
  }

  if (target.id.startsWith("src/generated/")) {
    return from === "data" ? null : "chỉ lớp truy cập dữ liệu được dùng Prisma Client sinh ra";
  }
  if (target.id === "src/lib/db.ts" && from !== "data") {
    return "chỉ lớp truy cập dữ liệu được dùng kết nối CSDL (@/lib/db)";
  }
  if (!target.id.startsWith("src/")) return null;
  const to = layerOf(target.id);
  if (to === "test") return "mã sản phẩm không được import file test";

  switch (from) {
    case "presentation":
      if (to === "data") return "không gọi vượt tầng: lớp trình bày phải đi qua service / queries";
      return null;
    case "business":
      if (to === "presentation") return "không gọi ngược lên lớp trình bày";
      return null;
    case "data":
      if (to === "presentation" || to === "business") return "lớp truy cập dữ liệu không gọi ngược lên trên";
      if (target.id === "src/lib/password.ts") return "băm mật khẩu là việc của lớp nghiệp vụ";
      return null;
    case "shared":
      if (to === "presentation" || to === "business" || to === "data") {
        return "DTO / dùng chung không phụ thuộc lớp nào khác";
      }
      return null;
    case "util":
      if (target.id.startsWith("src/server/") || to === "presentation") {
        return "src/lib chỉ chứa tiện ích không phụ thuộc nghiệp vụ";
      }
      return null;
  }
}

const SOURCE_FILES = walk("src");
const PRODUCT_FILES = SOURCE_FILES.filter((rel) => layerOf(rel) !== "test");

describe("NFR-13: bộ quét import nhận ra mọi cách import", () => {
  it("đọc import tĩnh, nhiều dòng, export-from, import side effect, import() động và require()", () => {
    const code = [
      `import type { A } from "@/a";`,
      `import {\n  b,\n  type C,\n} from "../b";`,
      `export { d } from "./d";`,
      `export * as e from "@/e";`,
      `import "server-only";`,
      `const f = await import("@/lib/db");`,
      `const g = require("pg");`,
      `// import { x } from "@/chu-thich";`,
      `/* import { y } from "@/chu-thich-khoi"; */`,
    ].join("\n");
    expect(importSpecifiers(code).sort()).toEqual(
      ["../b", "./d", "@/a", "@/e", "@/lib/db", "pg", "server-only"].sort(),
    );
  });

  it("bắt import tương đối né luật ESLint, ví dụ service import ../../lib/db", () => {
    expect(violation("src/server/classes/service.ts", "../../lib/db")).toMatch(/kết nối CSDL/);
    expect(violation("src/server/classes/service.ts", "../../generated/prisma/client")).toMatch(/Prisma/);
    expect(violation("src/app/admin/page.tsx", "../../server/files/storage")).toMatch(/vượt tầng/);
    expect(violation("src/server/classes/repository.ts", "./service")).toMatch(/ngược/);
    expect(violation("src/server/classes/service.ts", "../auth/session")).toMatch(/ngược/);
    expect(violation("src/server/classes/service.ts", "pg")).toMatch(/Prisma/);
    expect(violation("src/server/classes/service.ts", "next/navigation")).toMatch(/Next/);
  });

  it("cho phép các hướng gọi đúng", () => {
    expect(violation("src/app/admin/page.tsx", "@/server/classes/queries")).toBeNull();
    expect(violation("src/server/classes/service.ts", "@/server/classes/repository")).toBeNull();
    expect(violation("src/server/classes/service.ts", "@/server/data/client")).toBeNull();
    expect(violation("src/server/classes/repository.ts", "@/generated/prisma/client")).toBeNull();
    expect(violation("src/server/classes/repository.ts", "@/server/classes/dto")).toBeNull();
    expect(violation("src/server/classes/dto.ts", "@/server/shared/enums")).toBeNull();
  });
});

describe("NFR-13: mọi file mã nguồn thuộc đúng một lớp", () => {
  it("quét được mã nguồn trong src/", () => {
    expect(PRODUCT_FILES.length).toBeGreaterThan(30);
    expect(PRODUCT_FILES).toContain("src/server/classes/service.ts");
  });

  it("không có file mới nằm ngoài các nhóm của docs/architecture.md mục 4 (file đó sẽ không bị kiểm tra)", () => {
    const unclassified = PRODUCT_FILES.filter((rel) => layerOf(rel) === null);
    expect(unclassified, "Đặt tên file theo quy ước (service / queries / repository / dto …)").toEqual([]);
  });

  it("ESLint có luật no-restricted-imports cho mọi file mã nguồn (không file nào lọt khỏi eslint.config.mjs)", async () => {
    const eslint = new ESLint({ cwd: ROOT });
    const uncovered: string[] = [];
    for (const rel of PRODUCT_FILES) {
      if (rel === "src/lib/db.ts") continue;
      const config = (await eslint.calculateConfigForFile(path.join(ROOT, rel))) as {
        rules?: Record<string, unknown>;
      };
      const rule = config.rules?.["no-restricted-imports"];
      const severity = Array.isArray(rule) ? rule[0] : rule;
      if (severity !== 2 && severity !== "error") uncovered.push(rel);
    }
    expect(uncovered).toEqual([]);
  }, 60_000);
});

describe("NFR-13: quy tắc phụ thuộc giữa các lớp", () => {
  it("chỉ gọi xuống, không gọi ngược, không vượt tầng; chỉ lớp dữ liệu dùng Prisma (kể cả import tương đối, động)", () => {
    const problems: string[] = [];
    for (const rel of PRODUCT_FILES) {
      const code = readFileSync(path.join(ROOT, rel), "utf8");
      for (const specifier of importSpecifiers(code)) {
        const reason = violation(rel, specifier);
        if (reason) problems.push(`${rel} [${LAYER_LABEL[layerOf(rel)!]}] → "${specifier}": ${reason}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("lớp nghiệp vụ chỉ lấy các hàm mở transaction và kiểu DbContext từ src/server/data/client, không tự truy vấn bằng conn()", () => {
    const allowed = new Set(["runInTransaction", "withTransaction", "runLongTransaction", "DbContext"]);
    const problems: string[] = [];
    const named = /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;
    const namespace = /import\s+(?:type\s+)?\*\s+as\s+\w+\s+from\s*["']([^"']+)["']/g;
    for (const rel of PRODUCT_FILES.filter((file) => layerOf(file) === "business")) {
      const code = stripComments(readFileSync(path.join(ROOT, rel), "utf8"));
      for (const match of code.matchAll(named)) {
        if (resolveTarget(rel, match[2]!).id !== "src/server/data/client.ts") continue;
        const names = match[1]!
          .split(",")
          .map(
            (part) =>
              part
                .replace(/\btype\b/, "")
                .trim()
                .split(/\s+as\s+/)[0]!,
          )
          .filter(Boolean);
        for (const name of names) {
          if (!allowed.has(name)) problems.push(`${rel}: import ${name}`);
        }
      }
      for (const match of code.matchAll(namespace)) {
        if (resolveTarget(rel, match[1]!).id === "src/server/data/client.ts") {
          problems.push(`${rel}: import * từ data/client`);
        }
      }
      // ctx chỉ là "thẻ" để truyền cho repository (mục 4.2): không gọi ctx.<bảng>.findMany(...) trong lớp nghiệp vụ.
      for (const match of code.matchAll(/\bctx\.(\w+)\.(\w+)\s*\(/g)) {
        problems.push(`${rel}: truy vấn trực tiếp ctx.${match[1]}.${match[2]}()`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("NFR-03: hàm nghiệp vụ gọi từ 2 thao tác ghi repository trở lên thì phải chạy trong runInTransaction", () => {
    const WRITE = /\b(\w+)\.((?:create|update|delete|set|append|renumber|insert|upsert|remove)\w*)\s*\(/g;
    const problems: string[] = [];
    for (const rel of PRODUCT_FILES.filter((file) => /\/service\.ts$/.test(file))) {
      const code = stripComments(readFileSync(path.join(ROOT, rel), "utf8"));
      const repositoryAliases = new Set(
        [...code.matchAll(/import\s+\*\s+as\s+(\w+)\s+from\s*["']([^"']+)["']/g)]
          .filter((match) => /repository$/.test(match[2]!))
          .map((match) => match[1]!),
      );
      const chunks = code.split(/\n(?=(?:export\s+)?(?:async\s+)?function\s)/);
      for (const chunk of chunks) {
        const name = /function\s+(\w+)/.exec(chunk)?.[1];
        if (!name) continue;
        const writes = [...chunk.matchAll(WRITE)].filter((match) => repositoryAliases.has(match[1]!));
        // Hàm nhận `ctx: DbContext` là hàm phụ, luôn được gọi bên trong một transaction đã mở.
        const takesContext = /\(\s*ctx:\s*DbContext\b/.test(chunk);
        if (writes.length >= 2 && !chunk.includes("runInTransaction(") && !takesContext) {
          problems.push(`${rel}: ${name}() ghi ${writes.length} lần ngoài transaction`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
