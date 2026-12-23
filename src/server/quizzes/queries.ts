// Lớp nghiệp vụ — đọc quiz cho giảng viên (soạn, chấm) và học viên (làm, xem điểm). BR-24: học viên không nhận đáp án.
import { type Actor, assertRole } from "@/server/auth/roles";
import { NotFoundError } from "@/server/errors";
import type { AttemptQuestion } from "@/server/exams/dto";
import * as learning from "@/server/learning/repository";
import type {
  QuizFeedbackDetail,
  QuizFeedbackRecord,
  StudentQuizDetail,
  StudentQuizList,
  TeacherQuizDetail,
  TeacherQuizOverview,
} from "@/server/quizzes/dto";
import * as quizzes from "@/server/quizzes/repository";
import { classIdSchema, feedbackIdSchema, quizIdSchema, resultIdSchema } from "@/server/quizzes/schemas";
import { finalizeOverdueQuiz } from "@/server/quizzes/service";
import { attemptDeadline, latestScore, processScore, quizMaxScore } from "@/server/shared/scoring";
import { FEEDBACK_STATUSES, type FeedbackStatus } from "@/server/shared/enums";

export async function teacherQuizOverview(
  actor: Actor | null,
  classId: number | string,
): Promise<TeacherQuizOverview> {
  assertRole(actor, "TEACHER");
  const id = classIdSchema.parse(classId);
  const klass = await quizzes.findClassWithSections(id);
  if (!klass || klass.teacherId !== actor.id) throw new NotFoundError("Không tìm thấy lớp bạn dạy.");
  const list = await quizzes.listQuizzesOfClass(id);
  return {
    classId: id,
    className: klass.name,
    courseName: klass.course.name,
    sections: klass.course.sections.map((section) => {
      const quiz = list.find((item) => item.sectionId === section.id);
      if (!quiz) return { ...section, quiz: null };
      return {
        ...section,
        quiz: {
          id: quiz.id,
          classId: quiz.classId,
          sectionId: quiz.sectionId,
          sectionName: quiz.sectionName,
          sectionOrder: quiz.sectionOrder,
          title: quiz.title,
          type: quiz.type,
          description: quiz.description,
          attachmentUrl: quiz.attachmentUrl,
          timeLimit: quiz.timeLimit,
          dueAt: quiz.dueAt,
          maxAttempts: quiz.maxAttempts,
          status: quiz.status,
          publishedAt: quiz.publishedAt,
          resultCount: quiz.resultCount,
        },
      };
    }),
  };
}

export async function teacherGetQuiz(
  actor: Actor | null,
  quizId: number | string,
): Promise<TeacherQuizDetail> {
  assertRole(actor, "TEACHER");
  const quiz = await quizzes.findQuiz(quizIdSchema.parse(quizId));
  if (!quiz || quiz.klass.teacherId !== actor.id)
    throw new NotFoundError("Không tìm thấy quiz của lớp bạn dạy.");
  return { ...quiz, results: await quizzes.listResults({ quizId: quiz.id }), maxScore: quizMaxScore(quiz) };
}

/** US-44: danh sách quiz đã publish của lớp kèm điểm và điểm quá trình. */
export async function studentQuizList(
  actor: Actor | null,
  classId: number | string,
): Promise<StudentQuizList> {
  assertRole(actor, "STUDENT");
  const id = classIdSchema.parse(classId);
  if (!(await learning.findClassAccess(actor.id, id))) throw new NotFoundError("Bạn chưa được vào lớp này.");
  const klass = (await quizzes.findClassWithSections(id))!;
  const list = (await quizzes.listQuizzesOfClass(id)).filter((quiz) => quiz.status !== "DRAFT");
  const results = await quizzes.listResults({ quizIds: list.map((quiz) => quiz.id), studentId: actor.id });
  const items = list.map((quiz) => {
    const mine = results.filter((result) => result.quizId === quiz.id);
    return {
      quizId: quiz.id,
      sectionName: quiz.sectionName,
      sectionOrder: quiz.sectionOrder,
      title: quiz.title,
      type: quiz.type,
      dueAt: quiz.dueAt,
      timeLimit: quiz.timeLimit,
      maxAttempts: quiz.maxAttempts,
      attemptsUsed: mine.length,
      score: latestScore(mine),
      maxScore: quizMaxScore(quiz),
    };
  });
  return {
    classId: id,
    className: klass.name,
    courseName: klass.course.name,
    quizzes: items,
    processScore: processScore(items.map((item) => ({ score: item.score, max: item.maxScore }))),
  };
}

export async function studentGetQuiz(
  actor: Actor | null,
  quizId: number | string,
  now: Date = new Date(),
): Promise<StudentQuizDetail> {
  assertRole(actor, "STUDENT");
  const id = quizIdSchema.parse(quizId);
  const quiz = await quizzes.findQuiz(id);
  if (!quiz || quiz.status === "DRAFT" || !(await learning.findClassAccess(actor.id, quiz.classId))) {
    throw new NotFoundError("Không tìm thấy quiz.");
  }
  for (const result of await quizzes.listResults({ quizId: id, studentId: actor.id })) {
    if (result.status === "IN_PROGRESS") await finalizeOverdueQuiz(result.id, now);
  }
  const mine = await quizzes.listResults({ quizId: id, studentId: actor.id });
  const inProgress = mine.find((result) => result.status === "IN_PROGRESS") ?? null;
  const closed = quiz.status !== "PUBLISHED";
  const late = quiz.type === "FILE" && quiz.dueAt !== null && now.getTime() > quiz.dueAt.getTime();
  const full = mine.length >= quiz.maxAttempts;
  const blockReason = closed
    ? "Quiz đã đóng."
    : late
      ? "Đã quá hạn nộp bài."
      : full && !inProgress
        ? quiz.type === "FILE"
          ? "Bạn đã nộp bài."
          : `Bạn đã làm đủ ${quiz.maxAttempts} lần.`
        : null;
  return {
    quiz: {
      id: quiz.id,
      classId: quiz.classId,
      sectionId: quiz.sectionId,
      sectionName: quiz.sectionName,
      sectionOrder: quiz.sectionOrder,
      title: quiz.title,
      type: quiz.type,
      description: quiz.description,
      attachmentUrl: quiz.attachmentUrl,
      timeLimit: quiz.timeLimit,
      dueAt: quiz.dueAt,
      maxAttempts: quiz.maxAttempts,
      status: quiz.status,
      publishedAt: quiz.publishedAt,
      questionCount: quiz.questions.length,
      maxScore: quizMaxScore(quiz),
      className: quiz.klass.name,
    },
    attempts: mine.map((result) => ({
      id: result.id,
      attemptNo: result.attemptNo,
      status: result.status,
      score: result.score,
      teacherComment: result.teacherComment,
      submittedAt: result.submittedAt,
      hasFile: result.fileUrl !== null,
    })),
    inProgressId: inProgress?.id ?? null,
    canStart: quiz.type === "MCQ" && blockReason === null,
    canSubmitFile: quiz.type === "FILE" && blockReason === null,
    blockReason,
  };
}

/** US-42: lần làm quiz trắc nghiệm đang dở — câu hỏi không kèm đáp án đúng (BR-24). */
export async function studentGetQuizAttempt(
  actor: Actor | null,
  resultId: number | string,
  now: Date = new Date(),
): Promise<{
  quizId: number;
  title: string;
  attemptNo: number;
  deadline: Date | null;
  questions: AttemptQuestion[];
}> {
  assertRole(actor, "STUDENT");
  const id = resultIdSchema.parse(resultId);
  await finalizeOverdueQuiz(id, now);
  const result = await quizzes.findResult(id);
  if (!result || result.studentId !== actor.id) throw new NotFoundError("Không tìm thấy bài làm.");
  const quiz = (await quizzes.findQuiz(result.quizId))!;
  if (result.status !== "IN_PROGRESS") {
    return { quizId: quiz.id, title: quiz.title, attemptNo: result.attemptNo, deadline: null, questions: [] };
  }
  const choices = await quizzes.findResultChoices(id);
  return {
    quizId: quiz.id,
    title: quiz.title,
    attemptNo: result.attemptNo,
    deadline: attemptDeadline(result.startedAt, quiz.timeLimit, null),
    questions: quiz.questions.map((question) => ({
      questionId: question.id,
      orderNo: question.orderNo,
      type: "SINGLE",
      description: question.content,
      point: question.point,
      options: question.options.map((option) => ({ id: option.id, content: option.content })),
      chosenOptionId: choices.get(question.id) ?? null,
      answerText: null,
    })),
  };
}

/** US-50: báo sai sót của một quiz (giảng viên đứng lớp thấy kết quả xử lý). */
export async function teacherQuizFeedbacks(
  actor: Actor | null,
  quizId: number | string,
): Promise<QuizFeedbackRecord[]> {
  assertRole(actor, "TEACHER");
  const quiz = await quizzes.findQuiz(quizIdSchema.parse(quizId));
  if (!quiz || quiz.klass.teacherId !== actor.id)
    throw new NotFoundError("Không tìm thấy quiz của lớp bạn dạy.");
  return quizzes.listFeedbacks({ quizId: quiz.id });
}

/** US-50: danh sách báo sai sót cho Admin (mặc định đang chờ). */
export async function adminQuizFeedbacks(
  actor: Actor | null,
  status?: string,
): Promise<QuizFeedbackRecord[]> {
  assertRole(actor, "ADMIN");
  const filter = (FEEDBACK_STATUSES as readonly string[]).includes(status ?? "")
    ? (status as FeedbackStatus)
    : null;
  return quizzes.listFeedbacks({ status: filter });
}

/** US-50: chi tiết báo sai sót kèm các bài làm của quiz để Admin điều chỉnh điểm. */
export async function adminGetQuizFeedback(
  actor: Actor | null,
  feedbackId: number | string,
): Promise<QuizFeedbackDetail> {
  assertRole(actor, "ADMIN");
  const feedback = await quizzes.findFeedback(feedbackIdSchema.parse(feedbackId));
  if (!feedback) throw new NotFoundError("Không tìm thấy báo sai sót.");
  const quiz = (await quizzes.findQuiz(feedback.quizId))!;
  return {
    ...feedback,
    maxScore: quizMaxScore(quiz),
    results: await quizzes.listResults({ quizId: quiz.id }),
  };
}
