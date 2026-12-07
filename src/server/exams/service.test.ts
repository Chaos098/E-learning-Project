// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// US-26, US-27, US-30, US-31, US-33 → US-38; BR-10, BR-13 → BR-16, BR-20, BR-23, BR-24; G-11, G-12; AT-06.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import { toDateTimeInputValue } from "@/lib/format";
import type { Actor } from "@/server/auth/roles";
import { BusinessError, ForbiddenError, NotFoundError } from "@/server/errors";
import {
  adminExamView,
  studentExamView,
  studentGetAttempt,
  teacherExamView,
  teacherGetAnswer,
} from "@/server/exams/queries";
import {
  gradeEssays,
  publishResults,
  saveAnswer,
  scheduleExam,
  startAttempt,
  submitAttempt,
} from "@/server/exams/service";
import { teacherListQuestions } from "@/server/questions/queries";
import { createQuestion, setQuestionStatus, updateQuestion } from "@/server/questions/service";
import { TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let otherTeacher: Actor;
let paid: Actor;
let paid2: Actor;
let deposited: Actor;
let courseId: number;
let classId: number;

/** Mốc gốc làm tròn phút (ô datetime-local chỉ tới phút). */
const T0 = new Date(Math.ceil(Date.now() / 60_000) * 60_000);
const minutes = (n: number) => new Date(T0.getTime() + n * 60_000);
const input = (date: Date) => toDateTimeInputValue(date);

async function single(text: string, teacherActor = teacher) {
  return createQuestion(teacherActor, {
    courseId,
    type: "SINGLE",
    description: `${text} ${data.tag}`,
    options: ["Sai 1", "Đúng", "Sai 2", ""],
    correct: "2",
  });
}

async function essay(text: string) {
  return createQuestion(teacher, { courseId, type: "ESSAY", description: `${text} ${data.tag}` });
}

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
  otherTeacher = await data.user("TEACHER");
  paid = await data.user("STUDENT");
  paid2 = await data.user("STUDENT");
  deposited = await data.user("STUDENT");
  courseId = (await data.course(admin.id, "PUBLISHED")).id;
  const klass = await data.klass({
    courseId,
    teacherId: teacher.id,
    adminId: admin.id,
    startInDays: -3,
    endInDays: 60,
    status: "ONGOING",
  });
  classId = klass.id;
  await data.exam(classId, admin.id);
  await data.seat(paid.id, classId, "PAID");
  await data.seat(paid2.id, classId, "PAID");
  await data.seat(deposited.id, classId, "DEPOSITED");
});

afterAll(async () => {
  await data.cleanup();
});

describe("US-26, US-27: ngân hàng câu hỏi", () => {
  it("câu trắc nghiệm cần tối thiểu 2 phương án và đúng 1 đáp án đúng; câu tự luận không có phương án", async () => {
    await expect(
      createQuestion(teacher, {
        courseId,
        type: "SINGLE",
        description: "Một phương án thôi",
        options: ["A"],
        correct: "1",
      }),
    ).rejects.toThrow("tối thiểu 2 phương án");
    await expect(
      createQuestion(teacher, {
        courseId,
        type: "SINGLE",
        description: "Chưa chọn đáp án",
        options: ["A", "B"],
      }),
    ).rejects.toThrow("đúng 1 phương án đúng");
    await expect(
      createQuestion(teacher, {
        courseId,
        type: "SINGLE",
        description: "Đáp án ở ô trống",
        options: ["A", "", "B"],
        correct: "2",
      }),
    ).rejects.toThrow("đúng 1 phương án đúng");
    const id = await essay("Tự luận không phương án");
    const row = await db.question.findUniqueOrThrow({ where: { id }, include: { options: true } });
    expect(row.options).toHaveLength(0);
    expect(row.type).toBe("ESSAY");
  });

  it("BR-20: giảng viên không dạy môn thì không soạn / xem được; học viên, Admin không soạn câu hỏi", async () => {
    await expect(single("GV khác", otherTeacher)).rejects.toThrow(NotFoundError);
    await expect(teacherListQuestions(otherTeacher, courseId)).rejects.toThrow(NotFoundError);
    await expect(
      createQuestion(admin, { courseId, type: "ESSAY", description: "Admin soạn" }),
    ).rejects.toThrow(ForbiddenError);
  });

  it("CSDL chặn 2 đáp án đúng cho một câu (chỉ mục duy nhất một phần)", async () => {
    const id = await single("Ràng buộc");
    const option = await db.questionOption.findFirstOrThrow({ where: { questionId: id, isCorrect: false } });
    await expect(
      db.questionOption.update({ where: { id: option.id }, data: { isCorrect: true } }),
    ).rejects.toThrow();
  });
});

describe("US-30, US-31: Admin lên lịch thi, random đề", () => {
  let hiddenId: number;

  beforeAll(async () => {
    for (let i = 1; i <= 6; i += 1) await single(`Trắc nghiệm ${i}`);
    await essay("Tự luận 1");
    hiddenId = await single("Câu bị ẩn");
    await setQuestionStatus(teacher, hiddenId, "HIDDEN");
  });

  const schedule = (overrides: Record<string, string> = {}, now = T0) =>
    scheduleExam(
      admin,
      classId,
      {
        name: "Thi cuối kỳ",
        description: "",
        openAt: input(minutes(60)),
        closeAt: input(minutes(180)),
        durationMinutes: "30",
        maxAttempts: "2",
        singleCount: "4",
        essayCount: "1",
        ...overrides,
      },
      now,
    );

  it("kiểm tra giờ mở trước giờ đóng, giờ mở ở tương lai, nằm trong thời gian học, đủ câu trong ngân hàng", async () => {
    await expect(schedule({ closeAt: input(minutes(30)) })).rejects.toThrow(
      "Giờ đóng đề phải sau giờ mở đề.",
    );
    await expect(schedule({ openAt: input(minutes(-10)) })).rejects.toThrow("Giờ mở đề phải ở tương lai.");
    await expect(schedule({ closeAt: input(minutes(100 * 24 * 60)) })).rejects.toThrow(
      "trong thời gian học của lớp",
    );
    await expect(schedule({ singleCount: "50" })).rejects.toThrow("Ngân hàng của môn chỉ có");
    await expect(schedule({ durationMinutes: "500" })).rejects.toThrow("dài hơn khoảng mở đề");
    await expect(schedule({}, T0).then(() => scheduleExam(teacher, classId, {} as never))).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("random đúng số câu, không trùng, chỉ lấy câu ACTIVE; random lại được trước giờ mở", async () => {
    await schedule();
    const exam = await db.exam.findUniqueOrThrow({
      where: { classId },
      include: { questions: { include: { question: true } } },
    });
    expect(exam).toMatchObject({
      status: "SCHEDULED",
      questionCount: 5,
      durationMinutes: 30,
      maxAttempts: 2,
    });
    expect(exam.questions).toHaveLength(5);
    expect(new Set(exam.questions.map((row) => row.questionId)).size).toBe(5);
    expect(exam.questions.every((row) => row.question.status === "ACTIVE")).toBe(true);
    expect(exam.questions.some((row) => row.questionId === hiddenId)).toBe(false);
    expect(exam.questions.filter((row) => row.question.type === "ESSAY")).toHaveLength(1);
    await schedule({ singleCount: "3" });
    expect(await db.examQuestion.count({ where: { examId: exam.id } })).toBe(4);
    await schedule();
    const view = await adminExamView(admin, classId, T0);
    expect(view).toMatchObject({ phase: "UPCOMING", locked: false, singleCount: 4, essayCount: 1 });
  });

  it("đã tới giờ mở thì khoá: không đổi lịch, không random lại", async () => {
    await expect(schedule({}, minutes(61))).rejects.toThrow("không random lại được");
    expect((await adminExamView(admin, classId, minutes(61))).locked).toBe(true);
  });
});

describe("US-33 → US-38: làm bài, chấm, công bố (AT-06)", () => {
  let first: number;

  it("US-33: học viên thấy trạng thái Chưa mở; mới đặt cọc thì không vào thi được (BR-10)", async () => {
    expect((await studentExamView(paid, classId, minutes(10))).label).toBe("Chưa mở");
    const blocked = await studentExamView(deposited, classId, minutes(70));
    expect(blocked.canStart).toBe(false);
    expect(blocked.blockReason).toContain("trả đủ học phí");
    await expect(startAttempt(deposited, classId, minutes(70))).rejects.toThrow("trả đủ học phí");
    await expect(startAttempt(paid, classId, minutes(10))).rejects.toThrow("không trong thời gian mở");
  });

  it("US-34, BR-24: bắt đầu làm bài — câu hỏi không kèm đáp án đúng; bắt đầu lại thì trả bài đang dở", async () => {
    first = await startAttempt(paid, classId, minutes(70));
    expect(await startAttempt(paid, classId, minutes(71))).toBe(first);
    const attempt = await studentGetAttempt(paid, first, minutes(71));
    expect(attempt.doing).not.toBeNull();
    expect(attempt.doing!.questions).toHaveLength(5);
    expect(JSON.stringify(attempt.doing)).not.toContain("isCorrect");
    expect(attempt.doing!.deadline).toEqual(minutes(100));
    await expect(studentGetAttempt(paid2, first, minutes(71))).rejects.toThrow(NotFoundError);
  });

  it("US-34, US-35: lưu từng câu; nộp bài thì trắc nghiệm được chấm ngay, còn tự luận chờ chấm", async () => {
    const attempt = (await studentGetAttempt(paid, first, minutes(72))).doing!;
    const exam = await db.exam.findUniqueOrThrow({ where: { classId } });
    const singles = attempt.questions.filter((question) => question.type === "SINGLE");
    const essayQuestion = attempt.questions.find((question) => question.type === "ESSAY")!;
    // Chọn đúng 3 câu, sai 1 câu.
    for (const [index, question] of singles.entries()) {
      const correct = await db.questionOption.findFirstOrThrow({
        where: { questionId: question.questionId, isCorrect: true },
      });
      const wrong = question.options.find((option) => option.id !== correct.id)!;
      await saveAnswer(
        paid,
        first,
        { questionId: question.questionId, optionId: index === 0 ? wrong.id : correct.id },
        minutes(73),
      );
    }
    await saveAnswer(
      paid,
      first,
      { questionId: essayQuestion.questionId, text: "Bài viết của học viên" },
      minutes(74),
    );
    await expect(
      saveAnswer(paid, first, { questionId: singles[0]!.questionId, optionId: 999_999_999 }, minutes(74)),
    ).rejects.toThrow("Phương án không thuộc câu hỏi này.");
    // Tải lại trang vẫn giữ bài.
    const reloaded = (await studentGetAttempt(paid, first, minutes(75))).doing!;
    expect(reloaded.questions.find((q) => q.type === "ESSAY")!.answerText).toBe("Bài viết của học viên");

    await submitAttempt(paid, first, minutes(80));
    const answer = await db.answer.findUniqueOrThrow({ where: { id: first }, include: { details: true } });
    expect(answer.status).toBe("SUBMITTED");
    expect(answer.score).toBeNull();
    const auto = answer.details.filter((detail) => detail.questionId !== essayQuestion.questionId);
    expect(auto.filter((detail) => detail.isCorrect).length).toBe(3);
    expect(auto.reduce((sum, detail) => sum + Number(detail.pointEarned), 0)).toBe(6);
    expect(exam.questionCount).toBe(5);
    await expect(
      saveAnswer(paid, first, { questionId: essayQuestion.questionId, text: "Sửa" }, minutes(81)),
    ).rejects.toThrow("Bài đã nộp");
  });

  it("BR-16: trước khi công bố học viên không thấy điểm và đáp án", async () => {
    const view = await studentExamView(paid, classId, minutes(90));
    expect(view.attempts[0]).toMatchObject({ status: "SUBMITTED", score: null });
    expect(view.finalScore).toBeNull();
    const after = await studentGetAttempt(paid, first, minutes(90));
    expect(after).toMatchObject({ doing: null, result: null, published: false });
  });

  it("G-11: bài quá giờ được tự nộp khi có người mở trang; câu tự luận bỏ trống được 0 điểm", async () => {
    const late = await startAttempt(paid2, classId, minutes(100));
    const attempt = (await studentGetAttempt(paid2, late, minutes(101))).doing!;
    const pick = attempt.questions.find((question) => question.type === "SINGLE")!;
    const correct = await db.questionOption.findFirstOrThrow({
      where: { questionId: pick.questionId, isCorrect: true },
    });
    await saveAnswer(paid2, late, { questionId: pick.questionId, optionId: correct.id }, minutes(102));
    // Hết 30 phút làm bài (+ thời gian cho phép trễ) thì bài tự nộp; lưu tiếp bị từ chối.
    await expect(
      saveAnswer(paid2, late, { questionId: pick.questionId, optionId: null }, minutes(131)),
    ).rejects.toThrow("Đã hết giờ làm bài");
    const answer = await db.answer.findUniqueOrThrow({ where: { id: late } });
    expect(answer).toMatchObject({ status: "GRADED" });
    expect(Number(answer.score)).toBe(2);
  });

  it("US-34: không vượt số lần làm cho phép", async () => {
    const second = await startAttempt(paid, classId, minutes(140));
    await submitAttempt(paid, second, minutes(141));
    await expect(startAttempt(paid, classId, minutes(142))).rejects.toThrow("đủ 2 lần");
  });

  it("US-36: chỉ giảng viên của lớp chấm; điểm không vượt điểm của câu; chấm đủ thì bài GRADED", async () => {
    const result = await teacherGetAnswer(teacher, first);
    const essayQuestion = result.questions.find((question) => question.type === "ESSAY")!;
    expect(essayQuestion.answerText).toBe("Bài viết của học viên");
    await expect(teacherGetAnswer(otherTeacher, first)).rejects.toThrow(NotFoundError);
    await expect(
      gradeEssays(otherTeacher, first, [
        { questionId: String(essayQuestion.questionId), point: "1", comment: "" },
      ]),
    ).rejects.toThrow(NotFoundError);
    await expect(
      gradeEssays(teacher, first, [
        { questionId: String(essayQuestion.questionId), point: "3", comment: "" },
      ]),
    ).rejects.toThrow("tối đa là 2");
    await gradeEssays(
      teacher,
      first,
      [{ questionId: String(essayQuestion.questionId), point: "1,5", comment: "Khá" }],
      minutes(150),
    );
    const answer = await db.answer.findUniqueOrThrow({ where: { id: first } });
    expect(answer).toMatchObject({ status: "GRADED", gradedBy: teacher.id });
    expect(Number(answer.score)).toBe(7.5);
  });

  it("US-37: chưa đóng đề thì chưa công bố được; còn bài chưa chấm thì chưa công bố", async () => {
    await expect(publishResults(teacher, classId, minutes(160))).rejects.toThrow("Đề chưa đóng");
    const view = await teacherExamView(teacher, classId, minutes(160));
    expect(view.canPublish).toBe(false);
    // Lần làm thứ 2 của `paid` có câu tự luận bỏ trống nên đã tự chấm xong.
    expect(view.answers.every((answer) => answer.status === "GRADED")).toBe(true);
  });

  it("US-37, US-38: công bố khi đã đóng; ghi điểm cuối kỳ là lần cao nhất; học viên thấy điểm và đáp án", async () => {
    await publishResults(teacher, classId, minutes(181));
    const exam = await db.exam.findUniqueOrThrow({ where: { classId } });
    expect(exam.status).toBe("CLOSED");
    expect(exam.answersPublishedAt).not.toBeNull();
    const details = await db.studentCourseDetail.findMany({
      where: { classId, studentId: { in: [paid.id, paid2.id] } },
    });
    const point = (studentId: number) =>
      Number(details.find((detail) => detail.studentId === studentId)!.lastExamPoint);
    expect(point(paid.id)).toBe(7.5);
    expect(point(paid2.id)).toBe(2);
    const view = await studentExamView(paid, classId, minutes(200));
    expect(view).toMatchObject({ label: "Đã có điểm", finalScore: 7.5 });
    const result = (await studentGetAttempt(paid, first, minutes(200))).result!;
    expect(result.score).toBe(7.5);
    expect(result.questions.some((question) => question.options.some((option) => option.isCorrect))).toBe(
      true,
    );
    await expect(publishResults(teacher, classId, minutes(201))).rejects.toThrow(BusinessError);
  });

  it("BR-23: câu đã có trong bài làm thì không sửa được, chỉ ẩn được", async () => {
    const used = await db.answerDetail.findFirstOrThrow({ where: { answerId: first } });
    await expect(
      updateQuestion(teacher, used.questionId, { courseId, type: "ESSAY", description: "Sửa câu đã dùng" }),
    ).rejects.toThrow("chỉ ẩn được");
    await setQuestionStatus(teacher, used.questionId, "HIDDEN");
    expect((await db.question.findUniqueOrThrow({ where: { id: used.questionId } })).status).toBe("HIDDEN");
  });
});
