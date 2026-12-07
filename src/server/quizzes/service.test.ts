// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// US-41 → US-44; BR-10, BR-17, BR-20, BR-23, BR-24; G-11, G-12; AT-07.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import { toDateTimeInputValue } from "@/lib/format";
import type { Actor } from "@/server/auth/roles";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import {
  studentGetQuiz,
  studentGetQuizAttempt,
  studentQuizList,
  teacherGetQuiz,
} from "@/server/quizzes/queries";
import {
  addQuizQuestion,
  createQuiz,
  deleteQuizQuestion,
  downloadQuizSubmission,
  gradeQuizFile,
  publishQuiz,
  saveQuizAnswer,
  startQuiz,
  submitQuiz,
  submitQuizFile,
  updateQuiz,
} from "@/server/quizzes/service";
import { TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let otherTeacher: Actor;
let student: Actor;
let deposited: Actor;
let outsider: Actor;
let classId: number;
let sections: number[];

const T0 = new Date(Math.ceil(Date.now() / 60_000) * 60_000);
const minutes = (n: number) => new Date(T0.getTime() + n * 60_000);

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
  otherTeacher = await data.user("TEACHER");
  student = await data.user("STUDENT");
  deposited = await data.user("STUDENT");
  outsider = await data.user("STUDENT");
  const { course } = await data.courseWithLessons(admin.id, 3, 1);
  sections = (await db.section.findMany({ where: { courseId: course.id }, orderBy: { orderNo: "asc" } })).map(
    (s) => s.id,
  );
  classId = (
    await data.klass({
      courseId: course.id,
      teacherId: teacher.id,
      adminId: admin.id,
      startInDays: -2,
      status: "ONGOING",
    })
  ).id;
  await data.seat(student.id, classId, "PAID");
  await data.seat(deposited.id, classId, "DEPOSITED");
});

afterAll(async () => {
  await data.cleanup();
});

const mcqInput = (sectionId: number, overrides: Record<string, string> = {}) => ({
  sectionId: String(sectionId),
  title: "Quiz chương 1",
  type: "MCQ",
  timeLimit: "10",
  ...overrides,
});

describe("US-41: giảng viên soạn quiz", () => {
  let mcqId: number;

  it("bắt buộc chọn dạng; trắc nghiệm cần thời gian, nộp file cần hạn nộp; mỗi chương 1 quiz trong lớp", async () => {
    await expect(createQuiz(teacher, classId, mcqInput(sections[0]!, { timeLimit: "" }))).rejects.toThrow(
      "thời gian làm",
    );
    await expect(
      createQuiz(teacher, classId, mcqInput(sections[0]!, { type: "FILE", timeLimit: "" })),
    ).rejects.toThrow("hạn nộp");
    await expect(createQuiz(teacher, classId, mcqInput(sections[0]!, { type: "ESSAY" }))).rejects.toThrow();
    mcqId = await createQuiz(teacher, classId, mcqInput(sections[0]!));
    await expect(createQuiz(teacher, classId, mcqInput(sections[0]!))).rejects.toThrow("đã có quiz");
    const quiz = await db.quiz.findUniqueOrThrow({ where: { id: mcqId } });
    expect(quiz).toMatchObject({ status: "DRAFT", maxAttempts: 2, type: "MCQ", timeLimit: 10 });
  });

  it("BR-20: giảng viên khác, học viên không soạn quiz của lớp", async () => {
    await expect(createQuiz(otherTeacher, classId, mcqInput(sections[1]!))).rejects.toThrow(NotFoundError);
    await expect(createQuiz(student, classId, mcqInput(sections[1]!))).rejects.toThrow(ForbiddenError);
    await expect(teacherGetQuiz(otherTeacher, mcqId)).rejects.toThrow(NotFoundError);
  });

  it("câu hỏi quiz: điểm > 0, tối thiểu 2 phương án, đúng 1 đáp án đúng; publish cần có câu hỏi", async () => {
    await expect(publishQuiz(teacher, mcqId, T0)).rejects.toThrow("chưa có câu hỏi");
    await expect(
      addQuizQuestion(teacher, mcqId, {
        content: "Câu 0 điểm",
        point: "0",
        options: ["A", "B"],
        correct: "1",
      }),
    ).rejects.toThrow("lớn hơn 0");
    await addQuizQuestion(teacher, mcqId, {
      content: "Câu 1",
      point: "1",
      options: ["Sai", "Đúng"],
      correct: "2",
    });
    await addQuizQuestion(teacher, mcqId, {
      content: "Câu 2",
      point: "3",
      options: ["Đúng", "Sai", "Sai nữa"],
      correct: "1",
    });
    await addQuizQuestion(teacher, mcqId, {
      content: "Câu nháp",
      point: "1",
      options: ["A", "B"],
      correct: "1",
    });
    const draft = await teacherGetQuiz(teacher, mcqId);
    await deleteQuizQuestion(teacher, draft.questions[2]!.id);
    // Đổi dạng được khi còn DRAFT.
    await updateQuiz(
      teacher,
      mcqId,
      mcqInput(sections[0]!, { title: "Quiz chương 1 (sửa)", timeLimit: "15" }),
    );
    await publishQuiz(teacher, mcqId, T0);
    const quiz = await teacherGetQuiz(teacher, mcqId);
    expect(quiz).toMatchObject({
      status: "PUBLISHED",
      title: "Quiz chương 1 (sửa)",
      timeLimit: 15,
      maxScore: 4,
    });
    expect(quiz.questions).toHaveLength(2);
    // Đã publish thì không đổi dạng.
    await expect(
      updateQuiz(
        teacher,
        mcqId,
        mcqInput(sections[0]!, { type: "FILE", dueAt: toDateTimeInputValue(minutes(600)) }),
      ),
    ).rejects.toThrow("không đổi dạng");
  });
});

describe("US-42 → US-44: học viên làm quiz, chấm, điểm quá trình (AT-07)", () => {
  let mcqId: number;
  let fileId: number;

  beforeAll(async () => {
    mcqId = (await db.quiz.findFirstOrThrow({ where: { classId, sectionId: sections[0]! } })).id;
    fileId = await createQuiz(teacher, classId, {
      sectionId: String(sections[1]!),
      title: "Bài tập chương 2",
      type: "FILE",
      description: "Viết chương trình tính tổng",
      dueAt: toDateTimeInputValue(minutes(24 * 60)),
    });
    await publishQuiz(teacher, fileId, T0);
    // Quiz chương 3 còn DRAFT: học viên không thấy.
    await createQuiz(teacher, classId, mcqInput(sections[2]!, { title: "Quiz nháp" }));
  });

  async function answerAll(resultId: number, correct: boolean) {
    const attempt = await studentGetQuizAttempt(student, resultId, minutes(1));
    expect(JSON.stringify(attempt)).not.toContain("isCorrect");
    for (const question of attempt.questions) {
      const right = await db.quizOption.findFirstOrThrow({
        where: { quizQuestionId: question.questionId, isCorrect: true },
      });
      const wrong = question.options.find((option) => option.id !== right.id)!;
      await saveQuizAnswer(
        student,
        resultId,
        { questionId: question.questionId, optionId: correct ? right.id : wrong.id },
        minutes(2),
      );
    }
  }

  it("học viên ngoài lớp không thấy quiz; quiz nháp không hiện; mới cọc vẫn làm quiz được (BR-10)", async () => {
    await expect(studentQuizList(outsider, classId)).rejects.toThrow(NotFoundError);
    await expect(startQuiz(outsider, mcqId, minutes(1))).rejects.toThrow(NotFoundError);
    const list = await studentQuizList(deposited, classId);
    expect(list.quizzes.map((quiz) => quiz.title)).toEqual(["Quiz chương 1 (sửa)", "Bài tập chương 2"]);
  });

  it("lần 1 làm đúng hết được 4 / 4; quiz bị khoá ngay khi có bài làm (BR-23)", async () => {
    const first = await startQuiz(student, mcqId, minutes(1));
    await expect(
      addQuizQuestion(teacher, mcqId, { content: "Thêm", point: "1", options: ["A", "B"], correct: "1" }),
    ).rejects.toThrow("đã khoá");
    await answerAll(first, true);
    await submitQuiz(student, first, minutes(3));
    const result = await db.quizResult.findUniqueOrThrow({ where: { id: first } });
    expect(result.status).toBe("GRADED");
    expect(Number(result.score)).toBe(4);
  });

  it("US-44: điểm quiz là lần sau cùng — lần 2 làm sai hết thì điểm là 0; không làm được lần 3", async () => {
    const second = await startQuiz(student, mcqId, minutes(5));
    await answerAll(second, false);
    await submitQuiz(student, second, minutes(6));
    await expect(startQuiz(student, mcqId, minutes(7))).rejects.toThrow("đủ 2 lần");
    const detail = await studentGetQuiz(student, mcqId, minutes(7));
    expect(detail.attempts.map((attempt) => attempt.score)).toEqual([4, 0]);
    expect(detail.canStart).toBe(false);
    const list = await studentQuizList(student, classId);
    expect(list.quizzes[0]!.score).toBe(0);
  });

  it("G-11: lần làm quá giờ được tự nộp và chấm khi mở lại", async () => {
    const attempt = await startQuiz(deposited, mcqId, minutes(10));
    await expect(
      saveQuizAnswer(deposited, attempt, { questionId: 1, optionId: null }, minutes(26)),
    ).rejects.toThrow("hết giờ");
    expect((await db.quizResult.findUniqueOrThrow({ where: { id: attempt } })).status).toBe("GRADED");
  });

  it("quiz nộp file: nộp 1 lần trước hạn; giảng viên chấm; điểm quá trình = trung bình quy về thang 10", async () => {
    const file = new File(["print(sum([1, 2]))"], "bai-lam.py", { type: "text/x-python" });
    await expect(submitQuizFile(student, mcqId, file, minutes(10))).rejects.toThrow("trắc nghiệm");
    await expect(
      submitQuizFile(student, fileId, new File(["late"], "muon.pdf"), minutes(24 * 60 + 1)),
    ).rejects.toThrow("quá hạn");
    await submitQuizFile(
      student,
      fileId,
      new File(["print(3)"], "bai-lam.pdf", { type: "application/pdf" }),
      minutes(10),
    );
    await expect(
      submitQuizFile(
        student,
        fileId,
        new File(["again"], "lan-2.pdf", { type: "application/pdf" }),
        minutes(11),
      ),
    ).rejects.toThrow("đã nộp");
    const result = await db.quizResult.findFirstOrThrow({ where: { quizId: fileId, studentId: student.id } });
    expect(result).toMatchObject({ status: "SUBMITTED", attemptNo: 1 });
    expect((await downloadQuizSubmission(student, result.id)).status).toBe("ok");
    expect((await downloadQuizSubmission(deposited, result.id)).status).toBe("forbidden");
    expect((await downloadQuizSubmission(otherTeacher, result.id)).status).toBe("forbidden");

    await expect(gradeQuizFile(otherTeacher, result.id, { score: "8" })).rejects.toThrow(NotFoundError);
    await expect(gradeQuizFile(teacher, result.id, { score: "11" })).rejects.toThrow("Điểm từ 0 tới 10.");
    await gradeQuizFile(teacher, result.id, { score: "8", comment: "Tốt" }, minutes(20));
    const list = await studentQuizList(student, classId);
    expect(list.quizzes[1]!.score).toBe(8);
    // Quiz trắc nghiệm lần sau cùng 0 / 4 → 0; nộp file 8 / 10 → 8; trung bình 4.
    expect(list.processScore).toBe(4);
    const seat = await db.studentCourseDetail.findFirstOrThrow({ where: { classId, studentId: student.id } });
    expect(Number(seat.middleExamPoint)).toBe(4);
  });
});
