// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// US-23, US-24, BR-10, AT-05, FR-2.4 (TD-10): học bài, tiến độ, "Môn học của tôi", quyền tải file bài học.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import type { Actor } from "@/server/auth/roles";
import { canDownloadLessonAttachment } from "@/server/courses/queries";
import { studentGetOrder } from "@/server/enrollments/queries";
import { createEnrollment, paySimulated } from "@/server/enrollments/service";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { studentClassContent, studentGetLesson, studentMyCourses } from "@/server/learning/queries";
import { completeLesson } from "@/server/learning/service";
import { TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
/** Môn 2 chương × 2 bài = 4 bài. */
let courseId: number;
let lessons: number[];
/** Môn khác, dùng để thử bài không thuộc lớp. */
let otherLesson: number;

async function newClass(options: { status?: "UPCOMING" | "ONGOING" } = {}) {
  return data.klass({ courseId, teacherId: teacher.id, adminId: admin.id, ...options });
}

/** Học viên mới đăng ký lớp; `pay` = "DEPOSIT" / "FULL" thì thanh toán luôn, "NONE" thì để chờ thanh toán. */
async function studentIn(classId: number, pay: "FULL" | "DEPOSIT" | "NONE" = "DEPOSIT") {
  const student = await data.user("STUDENT");
  const enrollmentId = await createEnrollment(student, {
    classIds: [String(classId)],
    paymentPlan: pay === "NONE" ? "FULL" : pay,
  });
  if (pay !== "NONE") {
    const view = await studentGetOrder(student, enrollmentId);
    await paySimulated(student, { enrollmentId, expectedAmount: view.amountDue });
  }
  return { student, enrollmentId };
}

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
  const made = await data.courseWithLessons(admin.id, 2, 2);
  courseId = made.course.id;
  lessons = made.lessonIds;
  otherLesson = (await data.courseWithLessons(admin.id, 1, 1)).lessonIds[0]!;
});

afterAll(async () => {
  await data.cleanup();
});

describe("BR-10: chỉ học viên đã cọc hoặc trả đủ được vào lớp", () => {
  it("đã cọc thì xem được mục lục lớp theo thứ tự chương, bài; chưa bài nào hoàn thành", async () => {
    const klass = await newClass();
    const { student } = await studentIn(klass.id, "DEPOSIT");
    const content = await studentClassContent(student, klass.id);
    expect(content.klass).toMatchObject({
      id: klass.id,
      course: { id: courseId },
      teacherName: teacher.name,
    });
    expect(content.courseProcess).toBe(0);
    expect(content.sections.map((s) => s.name)).toEqual(["Chương 1", "Chương 2"]);
    expect(content.sections.flatMap((s) => s.lessons.map((l) => [l.id, l.completed]))).toEqual(
      lessons.map((id) => [id, false]),
    );
  });

  it("đơn chưa thanh toán, chưa đăng ký hoặc sai vai trò thì không vào được lớp", async () => {
    const klass = await newClass();
    const { student: pending } = await studentIn(klass.id, "NONE");
    const stranger = await data.user("STUDENT");
    await expect(studentClassContent(pending, klass.id)).rejects.toThrow(ForbiddenError);
    await expect(studentClassContent(stranger, klass.id)).rejects.toThrow(ForbiddenError);
    await expect(studentClassContent(teacher, klass.id)).rejects.toThrow(ForbiddenError);
    await expect(studentClassContent(null, klass.id)).rejects.toThrow(ForbiddenError);
    await expect(studentGetLesson(pending, klass.id, lessons[0]!)).rejects.toThrow(ForbiddenError);
  });

  it("xem bài học có bài trước / bài sau theo thứ tự chương; bài của môn khác thì không tìm thấy", async () => {
    const klass = await newClass();
    const { student } = await studentIn(klass.id, "FULL");
    const first = await studentGetLesson(student, klass.id, lessons[0]!);
    expect(first).toMatchObject({
      id: lessons[0],
      previous: null,
      next: { id: lessons[1] },
      completed: false,
    });
    const crossing = await studentGetLesson(student, klass.id, lessons[2]!);
    expect(crossing).toMatchObject({ previous: { id: lessons[1] }, next: { id: lessons[3] } });
    expect((await studentGetLesson(student, klass.id, lessons[3]!)).next).toBeNull();
    await expect(studentGetLesson(student, klass.id, otherLesson)).rejects.toThrow(NotFoundError);
  });
});

describe("US-24: đánh dấu hoàn thành bài học và tính tiến độ", () => {
  it("AT-05: hoàn thành 3/4 bài → tiến độ 75%; tạo LESSON_PROGRESS theo giờ server", async () => {
    const klass = await newClass();
    const { student } = await studentIn(klass.id);
    const at = new Date("2026-12-05T08:00:00Z");
    expect(await completeLesson(student, { classId: klass.id, lessonId: lessons[0]! }, at)).toEqual({
      courseProcess: 25,
    });
    expect(
      await completeLesson(student, { classId: String(klass.id), lessonId: String(lessons[1]) }),
    ).toEqual({
      courseProcess: 50,
    });
    expect(await completeLesson(student, { classId: klass.id, lessonId: lessons[3]! })).toEqual({
      courseProcess: 75,
    });

    const detail = await db.studentCourseDetail.findFirstOrThrow({
      where: { studentId: student.id, classId: klass.id },
    });
    expect(detail.courseProcess.toNumber()).toBe(75);
    const progress = await db.lessonProgress.findMany({
      where: { detailId: detail.id },
      orderBy: { id: "asc" },
    });
    expect(progress.map((p) => p.lessonId)).toEqual([lessons[0], lessons[1], lessons[3]]);
    expect(progress[0]!.completedAt).toEqual(at);

    const content = await studentClassContent(student, klass.id);
    expect(content.courseProcess).toBe(75);
    expect(content.sections.flatMap((s) => s.lessons.map((l) => l.completed))).toEqual([
      true,
      true,
      false,
      true,
    ]);

    expect(await completeLesson(student, { classId: klass.id, lessonId: lessons[2]! })).toEqual({
      courseProcess: 100,
    });
  });

  it("bấm hoàn thành lại cùng một bài không tăng tiến độ", async () => {
    const klass = await newClass();
    const { student } = await studentIn(klass.id);
    await completeLesson(student, { classId: klass.id, lessonId: lessons[0]! });
    expect(await completeLesson(student, { classId: klass.id, lessonId: lessons[0]! })).toEqual({
      courseProcess: 25,
    });
    expect(
      await db.lessonProgress.count({ where: { lessonId: lessons[0]!, detail: { studentId: student.id } } }),
    ).toBe(1);
  });

  it("tiến độ làm tròn 2 chữ số: 1/3 bài → 33,33%", async () => {
    const { course, lessonIds } = await data.courseWithLessons(admin.id, 1, 3);
    const klass = await data.klass({ courseId: course.id, teacherId: teacher.id, adminId: admin.id });
    const { student } = await studentIn(klass.id);
    expect(await completeLesson(student, { classId: klass.id, lessonId: lessonIds[0]! })).toEqual({
      courseProcess: 33.33,
    });
  });

  it("chưa được mở quyền vào lớp thì không đánh dấu được (BR-10)", async () => {
    const klass = await newClass();
    const { student } = await studentIn(klass.id, "NONE");
    await expect(completeLesson(student, { classId: klass.id, lessonId: lessons[0]! })).rejects.toThrow(
      ForbiddenError,
    );
    expect(await db.lessonProgress.count({ where: { detail: { studentId: student.id } } })).toBe(0);
  });

  it("bài không thuộc môn của lớp thì không tìm thấy, tiến độ không đổi", async () => {
    const klass = await newClass();
    const { student } = await studentIn(klass.id);
    await expect(completeLesson(student, { classId: klass.id, lessonId: otherLesson })).rejects.toThrow(
      NotFoundError,
    );
    expect((await studentClassContent(student, klass.id)).courseProcess).toBe(0);
  });

  it("tiến độ tính riêng cho từng học viên", async () => {
    const klass = await newClass();
    const { student: a } = await studentIn(klass.id);
    const { student: b } = await studentIn(klass.id);
    await completeLesson(a, { classId: klass.id, lessonId: lessons[0]! });
    expect((await studentClassContent(b, klass.id)).courseProcess).toBe(0);
  });

  it("sai vai trò hoặc dữ liệu không hợp lệ bị từ chối", async () => {
    const klass = await newClass();
    await expect(completeLesson(teacher, { classId: klass.id, lessonId: lessons[0]! })).rejects.toThrow(
      ForbiddenError,
    );
    await expect(completeLesson(null, { classId: klass.id, lessonId: lessons[0]! })).rejects.toThrow(
      ForbiddenError,
    );
    const { student } = await studentIn(klass.id);
    await expect(completeLesson(student, { classId: "abc", lessonId: lessons[0]! })).rejects.toThrow(
      /không hợp lệ/,
    );
    await expect(completeLesson(student, { classId: klass.id, lessonId: -1 })).rejects.toThrow();
  });
});

describe("US-23: Môn học của tôi", () => {
  it("hiện lớp, giảng viên, trạng thái, tiến độ, điểm của các lớp đang học và đang chờ thanh toán; không hiện lớp đã huỷ", async () => {
    const studying = await newClass();
    const pendingClass = await newClass();
    const droppedClass = await newClass();
    const { student } = await studentIn(studying.id, "FULL");
    await createEnrollment(student, { classIds: [String(pendingClass.id)], paymentPlan: "FULL" });
    const dropped = await createEnrollment(student, {
      classIds: [String(droppedClass.id)],
      paymentPlan: "FULL",
    });
    await db.studentCourseDetail.updateMany({
      where: { enrollmentId: dropped },
      data: { status: "CANCELLED" },
    });
    await completeLesson(student, { classId: studying.id, lessonId: lessons[0]! });

    const mine = await studentMyCourses(student);
    const byClass = new Map(mine.map((item) => [item.klass.id, item]));
    expect([...byClass.keys()].sort()).toEqual([studying.id, pendingClass.id].sort());
    expect(byClass.get(studying.id)).toMatchObject({
      status: "STUDYING",
      courseProcess: 25,
      middleExamPoint: null,
      lastExamPoint: null,
      klass: { teacherName: teacher.name, course: { id: courseId }, status: "UPCOMING" },
    });
    expect(byClass.get(pendingClass.id)?.status).toBe("PENDING");
  });

  it("chỉ thấy lớp của chính mình; sai vai trò bị từ chối", async () => {
    const klass = await newClass();
    await studentIn(klass.id);
    const other = await data.user("STUDENT");
    expect(await studentMyCourses(other)).toEqual([]);
    await expect(studentMyCourses(admin)).rejects.toThrow(ForbiddenError);
  });
});

describe("FR-2.4 (TD-10): học viên tải file đính kèm của bài học", () => {
  it("được tải khi đã cọc hoặc trả đủ ở một lớp của môn; chưa thanh toán hoặc môn khác thì không", async () => {
    const klass = await newClass();
    const { student: paid } = await studentIn(klass.id, "DEPOSIT");
    const { student: pending } = await studentIn(klass.id, "NONE");
    expect(await canDownloadLessonAttachment(paid, lessons[0]!)).toBe(true);
    expect(await canDownloadLessonAttachment(paid, otherLesson)).toBe(false);
    expect(await canDownloadLessonAttachment(pending, lessons[0]!)).toBe(false);
    expect(await canDownloadLessonAttachment(null, lessons[0]!)).toBe(false);
  });

  it("lớp bị huỷ thì mất quyền tải file", async () => {
    const klass = await newClass();
    const { student } = await studentIn(klass.id);
    await db.class.update({ where: { id: klass.id }, data: { status: "CANCELLED" } });
    expect(await canDownloadLessonAttachment(student, lessons[0]!)).toBe(false);
  });
});
