import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

// ---------------------------------------------------------------------------------------------
// Kiến trúc 3 lớp (NFR-13, Q-78 → Q-80, docs/architecture.md mục 4).
// Lớp trình bày → lớp nghiệp vụ → lớp truy cập dữ liệu; chỉ gọi xuống, không gọi ngược, không vượt tầng.
// Mỗi nhóm file dưới đây có đúng một luật `no-restricted-imports`; các nhóm không chồng lên nhau.
// Test (`*.test.ts`, `src/test/`) được miễn vì test tích hợp cần đọc CSDL trực tiếp để kiểm tra kết quả.
// ---------------------------------------------------------------------------------------------

const TESTS = ["**/*.test.ts", "**/*.test.tsx", "src/test/**"];

const PRESENTATION_FILES = [
  "src/app/**",
  "src/components/**",
  "src/types/**",
  "src/proxy.ts",
  "src/server/**/actions.ts",
  "src/server/action-state.ts",
  "src/server/auth/session.ts",
  "src/server/auth/config.ts",
];
const BUSINESS_FILES = [
  "src/server/**/service.ts",
  "src/server/**/queries.ts",
  "src/server/**/schemas.ts",
  "src/server/**/pricing.ts",
  "src/server/imports/handlers/**",
  "src/server/auth/roles.ts",
];
const SHARED_FILES = [
  "src/server/**/dto.ts",
  "src/server/shared/**",
  "src/server/errors.ts",
  "src/server/files/rules.ts",
];
const DATA_FILES = ["src/server/**/repository.ts", "src/server/data/**", "src/server/files/storage.ts"];

const prisma = {
  group: [
    "@/generated/prisma",
    "@/generated/prisma/*",
    "**/generated/prisma",
    "**/generated/prisma/**",
    "@prisma/*",
    "pg",
  ],
  message:
    "Chỉ lớp truy cập dữ liệu (repository, src/server/data) được dùng Prisma. Dùng kiểu trong dto.ts hoặc src/server/shared/enums.ts.",
};
const database = {
  group: ["@/lib/db", "@/lib/db.ts", "**/lib/db", "**/lib/db.ts"],
  message: "Chỉ lớp truy cập dữ liệu (repository, src/server/data) được dùng kết nối CSDL.",
};
const dataLayer = {
  group: [
    "@/server/data/*",
    "**/server/data/*",
    "../data/*",
    "@/server/*/repository",
    "**/repository",
    "@/server/files/storage",
    "**/files/storage",
  ],
  message:
    "Không gọi vượt tầng: lớp này phải đi qua lớp nghiệp vụ (service / queries), không gọi thẳng repository.",
};
const presentationLayer = {
  group: [
    "@/app/*",
    "@/components/*",
    "@/server/*/actions",
    "@/server/action-state",
    "@/server/auth/session",
    "@/server/auth/config",
    "**/actions",
    "**/action-state",
    "**/auth/session",
    "**/auth/config",
    "next/*",
    "next-auth",
    "next-auth/*",
    "react",
    "react-dom",
  ],
  message:
    "Không gọi ngược lên lớp trình bày: lớp nghiệp vụ và lớp dữ liệu không phụ thuộc trang, Server Action hay Next.js.",
};
const businessLayer = {
  group: [
    "@/server/*/service",
    "@/server/*/queries",
    "@/server/*/schemas",
    "@/server/auth/roles",
    "**/service",
    "**/queries",
    "**/schemas",
    "**/auth/roles",
    "@/lib/password",
  ],
  message: "Không gọi ngược lên lớp nghiệp vụ: repository chỉ đọc ghi dữ liệu và trả về DTO.",
};
const serverCode = {
  group: ["@/server/*", "@/server/**", "@/app/*", "@/components/*"],
  message: "src/lib chỉ chứa tiện ích không phụ thuộc nghiệp vụ.",
};

const layer = (files, patterns, ignores = []) => ({
  files,
  ignores: [...TESTS, ...ignores],
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

// `import()` động và `require()` không đi qua `no-restricted-imports`: chặn riêng cho Prisma và kết nối CSDL.
const noDynamicDataAccess = {
  files: ["src/**"],
  ignores: [...TESTS, ...DATA_FILES, "src/lib/db.ts"],
  rules: {
    "no-restricted-syntax": [
      "error",
      {
        selector: "ImportExpression[source.value=/(lib\\/db|generated\\/prisma|^@prisma\\/|^pg$)/]",
        message: "Chỉ lớp truy cập dữ liệu được nạp Prisma hoặc kết nối CSDL, kể cả bằng import() động.",
      },
      {
        selector: "CallExpression[callee.name='require']",
        message: "Dùng import thay cho require() để luật phân tầng kiểm tra được.",
      },
    ],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  // Mặc định nghiêm nhất cho mọi file trong src/server: file mới chưa xếp vào lớp nào thì chỉ được dùng lớp nghiệp vụ
  // và DTO. Các nhóm cụ thể bên dưới ghi đè cấu hình này.
  layer(["src/server/**"], [prisma, database, dataLayer, presentationLayer]),
  layer(PRESENTATION_FILES, [prisma, database, dataLayer]),
  layer(BUSINESS_FILES, [prisma, database, presentationLayer]),
  layer(SHARED_FILES, [prisma, database, dataLayer, presentationLayer, businessLayer]),
  layer(DATA_FILES, [presentationLayer, businessLayer]),
  layer(["src/lib/**"], [prisma, database, serverCode], ["src/lib/db.ts"]),
  noDynamicDataAccess,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/generated/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
