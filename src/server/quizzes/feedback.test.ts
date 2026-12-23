// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up). US-50, BR-23, G-12.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import type { Actor } from "@/server/auth/roles";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { adminGetQuizFeedback, adminQuizFeedbacks, teacherQuizFeedbacks } from "@/server/quizzes/queries";
import {
  addQuizQuestion,
  createQuiz,
  publishQuiz,
  reportQuizIssue,
  resolveQuizFeedback,
  saveQuizAnswer,
  startQuiz,
  submitQuiz,
} from "@/server/quizzes/service";
import { TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let other: Actor;
let student: Actor;
let classId: number;
let quizId: number;
let resultId: number;

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
  other = await data.user("TEACHER");
  student = await data.user("STUDENT");
  const { course } = await data.courseWithLessons(admin.id, 1, 1);
  const section = await db.section.findFirstOrThrow({ where: { courseId: course.id } });
  classId = (
    await data.klass({
      courseId: course.id,
      teacherId: teacher.id,
      adminId: admin.id,
      startInDays: -2,
      status: "ONGOING",
    })
  ).id;
  await data.seat(student.id, classId, "DEPOSITED");
  quizId = await createQuiz(teacher, classId, {
    sectionId: String(section.id),
    title: "Quiz có câu sai",
    type: "MCQ",
    timeLimit: "10",
  });
  // Câu 2 bị đánh dấu nhầm đáp án đúng.
  await addQuizQuestion(teacher, quizId, {
    content: "Câu 1",
    point: "2",
    options: ["Đúng", "Sai"],
    correct: "1",
  });
  await addQuizQuestion(teacher, quizId, {
    content: "Câu 2 (đáp án đặt nhầm)",
    point: "2",
    options: ["Đúng thật", "Sai"],
    correct: "2",
  });
  await publishQuiz(teacher, quizId);
  resultId = await startQuiz(student, quizId);
  const questions = await db.quizQuestion.findMany({
    where: { quizId },
    include: { options: true },
    orderBy: { orderNo: "asc" },
  });
  for (const question of questions) {
    // Học viên chọn phương án thực sự đúng (phương án đầu tiên) cho cả hai câu.
    await saveQuizAnswer(student, resultId, {
      questionId: question.id,
      optionId: question.options.find((o) => o.orderNo === 1)!.id,
    });
  }
  await submitQuiz(student, resultId);
});

afterAll(async () => {
  await data.cleanup();
});

describe("US-50: báo sai sót quiz đã khoá, Admin điều chỉnh điểm", () => {
  it("bài bị chấm sai do đáp án đặt nhầm: 2 / 4; điểm quá trình 5", async () => {
    const result = await db.quizResult.findUniqueOrThrow({ where: { id: resultId } });
    expect(Number(result.score)).toBe(2);
    const seat = await db.studentCourseDetail.findFirstOrThrow({ where: { classId, studentId: student.id } });
    expect(Number(seat.middleExamPoint)).toBe(5);
  });

  it("chỉ giảng viên đứng lớp gửi báo sai sót; mô tả tối thiểu 10 ký tự", async () => {
    await expect(reportQuizIssue(other, quizId, { content: "Câu 2 sai đáp án rồi" })).rejects.toThrow(
      NotFoundError,
    );
    await expect(reportQuizIssue(teacher, quizId, { content: "sai" })).rejects.toThrow("tối thiểu 10 ký tự");
    await reportQuizIssue(teacher, quizId, { content: "Câu 2 đặt nhầm đáp án đúng, đáp án đúng là A." });
    expect((await adminQuizFeedbacks(admin, "PENDING")).some((row) => row.quizId === quizId)).toBe(true);
    await expect(adminQuizFeedbacks(teacher)).rejects.toThrow(ForbiddenError);
  });

  it("Admin điều chỉnh điểm (ghi chú, không vượt điểm tối đa); điểm quá trình được tính lại; nội dung quiz không đổi", async () => {
    const feedback = (await teacherQuizFeedbacks(teacher, quizId))[0]!;
    const detail = await adminGetQuizFeedback(admin, feedback.id);
    expect(detail.maxScore).toBe(4);
    expect(detail.results.map((row) => row.id)).toContain(resultId);
    await expect(
      resolveQuizFeedback(admin, feedback.id, {
        decision: "RESOLVED",
        adminNote: "Cộng điểm câu 2",
        adjustments: [{ resultId: String(resultId), score: "5" }],
      }),
    ).rejects.toThrow("tối đa là 4");
    await resolveQuizFeedback(admin, feedback.id, {
      decision: "RESOLVED",
      adminNote: "Cộng điểm câu 2 do đặt nhầm đáp án",
      adjustments: [{ resultId: String(resultId), score: "4" }],
    });
    const result = await db.quizResult.findUniqueOrThrow({ where: { id: resultId } });
    expect(Number(result.score)).toBe(4);
    expect(result.adjustNote).toContain("Cộng điểm câu 2 do đặt nhầm đáp án");
    const seat = await db.studentCourseDetail.findFirstOrThrow({ where: { classId, studentId: student.id } });
    expect(Number(seat.middleExamPoint)).toBe(10);
    const questions = await db.quizQuestion.count({ where: { quizId } });
    expect(questions).toBe(2);
    const mine = await teacherQuizFeedbacks(teacher, quizId);
    expect(mine[0]).toMatchObject({ status: "RESOLVED", adminName: admin.name });
    await expect(
      resolveQuizFeedback(admin, feedback.id, { decision: "REJECTED", adminNote: "Xử lý lại lần nữa" }),
    ).rejects.toThrow("đã được xử lý");
  });

  it("Admin từ chối: điểm giữ nguyên", async () => {
    await reportQuizIssue(teacher, quizId, { content: "Câu 1 hình như cũng có vấn đề" });
    const pending = (await teacherQuizFeedbacks(teacher, quizId)).find((row) => row.status === "PENDING")!;
    await resolveQuizFeedback(admin, pending.id, {
      decision: "REJECTED",
      adminNote: "Câu 1 đúng, không điều chỉnh",
    });
    expect(Number((await db.quizResult.findUniqueOrThrow({ where: { id: resultId } })).score)).toBe(4);
    expect((await db.quizFeedback.findUniqueOrThrow({ where: { id: pending.id } })).status).toBe("REJECTED");
  });
});
