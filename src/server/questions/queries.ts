// Lớp nghiệp vụ — đọc ngân hàng câu hỏi cho giảng viên (US-26). Giảng viên được xem đáp án đúng.
import { type Actor, assertRole } from "@/server/auth/roles";
import { NotFoundError } from "@/server/errors";
import type { QuestionRecord, TeacherCourse } from "@/server/questions/dto";
import * as questions from "@/server/questions/repository";
import { questionIdSchema } from "@/server/questions/schemas";

export async function teacherQuestionCourses(actor: Actor | null): Promise<TeacherCourse[]> {
  assertRole(actor, "TEACHER");
  return questions.listTeacherCourses(actor.id);
}

export async function teacherListQuestions(
  actor: Actor | null,
  courseId: number,
): Promise<{ courseName: string; questions: QuestionRecord[] }> {
  assertRole(actor, "TEACHER");
  if (!(await questions.teacherTeachesCourse(actor.id, courseId))) {
    throw new NotFoundError("Không tìm thấy môn học trong các lớp bạn dạy.");
  }
  const [courseName, list] = await Promise.all([
    questions.findCourseName(courseId),
    questions.listQuestions(courseId),
  ]);
  return { courseName: courseName ?? "", questions: list };
}

export async function teacherGetQuestion(
  actor: Actor | null,
  questionId: number | string,
): Promise<QuestionRecord> {
  assertRole(actor, "TEACHER");
  const question = await questions.findQuestion(questionIdSchema.parse(questionId));
  if (!question || !(await questions.teacherTeachesCourse(actor.id, question.courseId))) {
    throw new NotFoundError("Không tìm thấy câu hỏi.");
  }
  return question;
}
