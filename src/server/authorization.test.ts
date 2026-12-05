// @vitest-environment node
// US-03, BR-20, NFR-13: mọi hàm của lớp nghiệp vụ nhận `actor` phải tự kiểm tra quyền ở server,
// trước khi đọc dữ liệu đầu vào hay chạm CSDL. Không cần CSDL: hàm đúng phải ném ForbiddenError ngay dòng đầu.
import { readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import * as accountsQueries from "@/server/accounts/queries";
import * as accountsService from "@/server/accounts/service";
import type { Actor } from "@/server/auth/roles";
import * as authService from "@/server/auth/service";
import * as classesQueries from "@/server/classes/queries";
import * as classesService from "@/server/classes/service";
import * as coursesQueries from "@/server/courses/queries";
import * as coursesService from "@/server/courses/service";
import { ForbiddenError } from "@/server/errors";
import { USER_ROLES, type UserRole } from "@/server/shared/enums";
import * as systemService from "@/server/system/service";

const MODULES: Record<string, Record<string, unknown>> = {
  "accounts/queries": accountsQueries,
  "accounts/service": accountsService,
  "auth/service": authService,
  "classes/queries": classesQueries,
  "classes/service": classesService,
  "courses/queries": coursesQueries,
  "courses/service": coursesService,
  "system/service": systemService,
};

/** Hàm cần đăng nhập đúng vai trò. */
const GUARDED: Record<string, UserRole[]> = {
  "accounts/queries.listUsers": ["ADMIN"],
  "accounts/service.createTeacher": ["ADMIN"],
  "accounts/service.createAdmin": ["ADMIN"],
  "accounts/service.updateSalaryCoefficient": ["ADMIN"],
  "accounts/service.setUserStatus": ["ADMIN"],
  "classes/queries.adminListClasses": ["ADMIN"],
  "classes/queries.adminGetClass": ["ADMIN"],
  "classes/queries.listActiveTeachers": ["ADMIN"],
  "classes/queries.listCoursesForNewClass": ["ADMIN"],
  "classes/queries.adminOverview": ["ADMIN"],
  "classes/queries.teacherListClasses": ["TEACHER"],
  "classes/queries.teacherGetClass": ["TEACHER"],
  "classes/service.openClass": ["ADMIN"],
  "classes/service.updateClass": ["ADMIN"],
  "classes/service.changeTeacher": ["ADMIN"],
  "courses/queries.adminListCourses": ["ADMIN"],
  "courses/queries.adminGetCourse": ["ADMIN"],
  "courses/queries.adminGetLesson": ["ADMIN"],
  "courses/service.createCourse": ["ADMIN"],
  "courses/service.updateCourse": ["ADMIN"],
  "courses/service.createSection": ["ADMIN"],
  "courses/service.updateSection": ["ADMIN"],
  "courses/service.deleteSection": ["ADMIN"],
  "courses/service.moveSection": ["ADMIN"],
  "courses/service.createLesson": ["ADMIN"],
  "courses/service.updateLesson": ["ADMIN"],
  "courses/service.deleteLesson": ["ADMIN"],
  "courses/service.moveLesson": ["ADMIN"],
};

/** Hàm công khai hoặc tự quyết định quyền theo cách riêng (có test riêng bên dưới hoặc ở file test của phân hệ). */
const PUBLIC: Record<string, string> = {
  "accounts/service.registerStudent": "US-01: khách tự đăng ký",
  "auth/service.authenticate": "US-02: kiểm tra email + mật khẩu khi đăng nhập",
  "auth/service.loadActiveActor": "đọc lại người dùng của phiên đăng nhập",
  "classes/service.earliestStartDate": "hàm thuần của BR-35",
  "courses/queries.listPublishedCourses": "US-10: danh mục công khai",
  "courses/queries.getPublishedCourseDetail": "US-11: chi tiết môn công khai",
  "courses/queries.canDownloadLessonAttachment": "FR-2.4: tự kiểm tra vai trò, trả về true/false",
  "courses/service.downloadLessonAttachment":
    "FR-2.4: tự kiểm tra quyền, trả về trạng thái cho Route Handler",
  "system/service.checkDatabase": "kiểm tra sức khoẻ hệ thống",
};

function exportedFunctions(): Map<string, (...args: unknown[]) => unknown> {
  const result = new Map<string, (...args: unknown[]) => unknown>();
  for (const [moduleName, exports] of Object.entries(MODULES)) {
    for (const [name, value] of Object.entries(exports)) {
      if (typeof value === "function")
        result.set(`${moduleName}.${name}`, value as (...args: unknown[]) => unknown);
    }
  }
  return result;
}

function actorWithRole(role: UserRole): Actor {
  return { id: -1, role, name: `Người thử ${role}`, email: `${role.toLowerCase()}@invalid.test` };
}

function businessModulesOnDisk(dir = "src/server"): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(path.join(process.cwd(), dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...businessModulesOnDisk(rel));
    else if (/^(service|queries)\.ts$/.test(entry.name))
      out.push(rel.replace(/^src\/server\//, "").replace(/\.ts$/, ""));
  }
  return out;
}

describe("US-03, BR-20: kiểm tra quyền ở lớp nghiệp vụ", () => {
  it("test này bao phủ mọi file service.ts / queries.ts trong src/server", () => {
    expect(Object.keys(MODULES).sort()).toEqual(businessModulesOnDisk().sort());
  });

  it("mọi hàm nghiệp vụ đều được phân loại: cần vai trò, hay công khai có lý do", () => {
    const unclassified = [...exportedFunctions().keys()].filter(
      (key) => !(key in GUARDED) && !(key in PUBLIC),
    );
    expect(unclassified, "Thêm hàm mới vào GUARDED (kèm vai trò) hoặc PUBLIC (kèm lý do)").toEqual([]);
    const stale = [...Object.keys(GUARDED), ...Object.keys(PUBLIC)].filter(
      (key) => !exportedFunctions().has(key),
    );
    expect(stale).toEqual([]);
  });

  for (const [key, allowed] of Object.entries(GUARDED)) {
    const denied = USER_ROLES.filter((role) => !allowed.includes(role));
    it(`${key}: chưa đăng nhập hoặc vai trò ${denied.join(", ")} bị từ chối trước khi đọc dữ liệu`, async () => {
      const fn = exportedFunctions().get(key)!;
      // Không truyền dữ liệu đầu vào: nếu hàm kiểm tra dữ liệu / CSDL trước khi kiểm tra quyền thì lỗi sẽ khác ForbiddenError.
      await expect(Promise.resolve().then(() => fn(null))).rejects.toBeInstanceOf(ForbiddenError);
      for (const role of denied) {
        await expect(Promise.resolve().then(() => fn(actorWithRole(role)))).rejects.toBeInstanceOf(
          ForbiddenError,
        );
      }
    });
  }

  it("FR-2.4: khách và học viên (chưa có bảng study) không tải được file bài học", async () => {
    expect(await coursesQueries.canDownloadLessonAttachment(null, 1)).toBe(false);
    expect(await coursesQueries.canDownloadLessonAttachment(actorWithRole("STUDENT"), 1)).toBe(false);
    expect(await coursesService.downloadLessonAttachment(null, 1)).toEqual({ status: "unauthenticated" });
    expect(await coursesService.downloadLessonAttachment(actorWithRole("STUDENT"), 1)).toEqual({
      status: "forbidden",
    });
  });
});
