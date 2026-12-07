// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// NFR-13, docs/architecture.md mục 4.2 "DTO": repository không trả đối tượng Prisma lên trên.
// Mọi giá trị lớp nghiệp vụ trả cho trang chỉ gồm chuỗi, số, boolean, Date, mảng và object thường:
// không có Decimal, không có `_count`, không có `teacher.user.name` lồng nhau.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { listUsers } from "@/server/accounts/queries";
import type { Actor } from "@/server/auth/roles";
import { loadActiveActor } from "@/server/auth/service";
import {
  adminGetClass,
  adminListClasses,
  adminOverview,
  listActiveTeachers,
  listCoursesForNewClass,
  teacherGetClass,
  teacherListClasses,
} from "@/server/classes/queries";
import { openClass } from "@/server/classes/service";
import {
  adminGetCourse,
  adminGetLesson,
  adminListCourses,
  getPublishedCourseDetail,
  listPublishedCourses,
} from "@/server/courses/queries";
import { createLesson, createSection } from "@/server/courses/service";
import { dateFromToday, TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let courseId: number;
let courseName: string;
let lessonId: number;
let classId: number;

/** Trả về danh sách vị trí có giá trị không phải dữ liệu thuần (rỗng nếu hợp lệ). */
function nonPlainValues(value: unknown, at = "kết quả"): string[] {
  if (value === null || value === undefined) return [];
  if (typeof value === "string" || typeof value === "boolean") return [];
  if (typeof value === "number") return Number.isFinite(value) ? [] : [`${at}: số không hợp lệ`];
  if (value instanceof Date) return [];
  if (Array.isArray(value)) return value.flatMap((item, index) => nonPlainValues(item, `${at}[${index}]`));
  if (typeof value === "object") {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      return [`${at}: đối tượng ${(value as object).constructor?.name ?? "lạ"} (không phải DTO thuần)`];
    }
    return Object.entries(value).flatMap(([key, child]) => {
      const problems: string[] = [];
      if (key.startsWith("_")) problems.push(`${at}.${key}: trường nội bộ của Prisma`);
      if ((key === "teacher" || key === "admin") && child !== null && typeof child === "object") {
        problems.push(`${at}.${key}: quan hệ lồng nhau, cần làm phẳng thành ${key}Name`);
      }
      return [...problems, ...nonPlainValues(child, `${at}.${key}`)];
    });
  }
  return [`${at}: kiểu ${typeof value}`];
}

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER", { coefficient: "1.50" });
  const course = await data.course(admin.id, "PUBLISHED");
  courseId = course.id;
  courseName = course.name;
  const section = await createSection(admin, courseId, { name: "Chương 1" });
  lessonId = (await createLesson(admin, section.id, { title: "Bài 1", content: "Nội dung" })).id;
  const opened = await openClass(admin, {
    courseId: String(courseId),
    teacherId: String(teacher.id),
    name: "DTO-01",
    tuitionFee: "2000000",
    depositAmount: "500000",
    minStudents: "5",
    maxStudents: "30",
    startDate: dateFromToday(14),
    endDate: dateFromToday(60),
  });
  classId = opened.id;
});

afterAll(async () => {
  await data.cleanup();
});

describe("NFR-13: lớp nghiệp vụ trả về DTO thuần, không lộ kiểu Prisma", () => {
  it("US-05: hệ số lương NUMERIC(4,2) trả về kiểu number, không phải Decimal", async () => {
    const result = await listUsers(admin, { q: data.tag, role: "TEACHER" });
    const row = result.users.find((user) => user.id === teacher.id);
    expect(row?.salaryCoefficient).toBe(1.5);
    expect(typeof row?.salaryCoefficient).toBe("number");
    expect(nonPlainValues(result)).toEqual([]);
  });

  it("danh mục và chi tiết môn công khai: số lớp, số chương, tên giảng viên đã làm phẳng", async () => {
    const catalog = await listPublishedCourses({ q: courseName });
    expect(catalog.courses.find((course) => course.id === courseId)).toMatchObject({
      openClassCount: 1,
      sectionCount: 1,
    });
    expect(nonPlainValues(catalog)).toEqual([]);

    const detail = await getPublishedCourseDetail(courseId);
    expect(detail?.classes[0]).toMatchObject({ teacherName: teacher.name, seatsLeft: 30 });
    expect(nonPlainValues(detail)).toEqual([]);
  });

  it("trang môn học, bài học của Admin: adminName, classCount thay cho quan hệ và _count", async () => {
    const list = await adminListCourses(admin, { q: courseName });
    expect(list.courses[0]).toMatchObject({ sectionCount: 1, classCount: 1 });
    expect(nonPlainValues(list)).toEqual([]);

    const course = await adminGetCourse(admin, courseId);
    expect(course).toMatchObject({ adminName: admin.name, classCount: 1 });
    expect(nonPlainValues(course)).toEqual([]);

    const lesson = await adminGetLesson(admin, lessonId);
    expect(lesson.section.course.id).toBe(courseId);
    expect(nonPlainValues(lesson)).toEqual([]);
  });

  it("lớp học của Admin và giảng viên: teacherName, lessonCount, studentCount là giá trị phẳng", async () => {
    const list = await adminListClasses(admin, { courseId });
    expect(list.classes[0]).toMatchObject({
      teacherId: teacher.id,
      teacherName: teacher.name,
      studentCount: 0,
    });
    expect(nonPlainValues(list)).toEqual([]);

    const detail = await adminGetClass(admin, classId);
    expect(detail).toMatchObject({ teacherName: teacher.name, adminName: admin.name, tuitionFee: 2_000_000 });
    expect(nonPlainValues(detail)).toEqual([]);

    const mine = await teacherListClasses(teacher);
    expect(nonPlainValues(mine)).toEqual([]);

    const teaching = await teacherGetClass(teacher, classId);
    expect(teaching.course.sections[0]).toMatchObject({ name: "Chương 1", lessonCount: 1 });
    expect(nonPlainValues(teaching)).toEqual([]);
  });

  it("ô chọn, trang tổng quan và phiên đăng nhập cũng trả về dữ liệu thuần", async () => {
    expect(nonPlainValues(await listActiveTeachers(admin))).toEqual([]);
    expect(nonPlainValues(await listCoursesForNewClass(admin))).toEqual([]);
    expect(nonPlainValues(await adminOverview(admin))).toEqual([]);
    const actor = await loadActiveActor(admin.id);
    expect(actor).toEqual(admin);
    expect(nonPlainValues(actor)).toEqual([]);
  });

  it("bộ kiểm tra nhận ra giá trị không thuần", () => {
    class Decimal {
      constructor(readonly value: string) {}
    }
    expect(nonPlainValues({ a: new Decimal("1.5") })).toHaveLength(1);
    expect(nonPlainValues({ _count: { lessons: 1 } })).toHaveLength(1);
    expect(nonPlainValues({ teacher: { user: { name: "A" } } })).toHaveLength(1);
    expect(nonPlainValues({ a: [1, "x", new Date(), null, { b: true }] })).toEqual([]);
  });
});
