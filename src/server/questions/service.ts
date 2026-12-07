// Lớp nghiệp vụ — ngân hàng câu hỏi của môn (US-26, US-27, BR-11, BR-20, BR-23).
import { type Actor, assertRole } from "@/server/auth/roles";
import { type DbContext, withTransaction } from "@/server/data/client";
import { BusinessError, NotFoundError } from "@/server/errors";
import * as questions from "@/server/questions/repository";
import {
  questionIdSchema,
  type QuestionInput,
  questionSchema,
  questionStatusSchema,
} from "@/server/questions/schemas";

async function assertTeachesCourse(teacherId: number, courseId: number, ctx?: DbContext) {
  if (!(await questions.teacherTeachesCourse(teacherId, courseId, ctx))) {
    // Không cho biết môn có tồn tại hay không (BR-20).
    throw new NotFoundError("Không tìm thấy môn học trong các lớp bạn dạy.");
  }
}

/** US-26, US-27: giảng viên soạn câu hỏi cho môn mình dạy. */
export async function createQuestion(
  actor: Actor | null,
  input: QuestionInput,
  tx?: DbContext,
): Promise<number> {
  assertRole(actor, "TEACHER");
  const data = questionSchema.parse(input);
  return withTransaction(tx, async (ctx) => {
    await assertTeachesCourse(actor.id, data.courseId, ctx);
    return questions.createQuestion(ctx, actor.id, data);
  });
}

/** Sửa câu hỏi khi chưa nằm trong bài làm nào; đã có bài làm thì chỉ ẩn được (BR-23). Không đổi môn. */
export async function updateQuestion(
  actor: Actor | null,
  questionId: number | string,
  input: QuestionInput,
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = questionIdSchema.parse(questionId);
  const data = questionSchema.parse(input);
  await withTransaction(undefined, async (ctx) => {
    const current = await questions.findQuestion(id, ctx);
    if (!current) throw new NotFoundError("Không tìm thấy câu hỏi.");
    await assertTeachesCourse(actor.id, current.courseId, ctx);
    if (data.courseId !== current.courseId) throw new BusinessError("Không đổi được môn của câu hỏi.");
    if (current.usedInAnswers > 0) {
      throw new BusinessError(
        "Câu hỏi đã có trong bài làm của học viên nên không sửa được, chỉ ẩn được (BR-23).",
      );
    }
    await questions.replaceQuestion(ctx, id, data);
  });
}

/** Ẩn / hiện câu hỏi: câu ẩn không được random vào đề mới; đề đã tạo giữ nguyên. */
export async function setQuestionStatus(
  actor: Actor | null,
  questionId: number | string,
  status: string,
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = questionIdSchema.parse(questionId);
  const next = questionStatusSchema.parse(status);
  await withTransaction(undefined, async (ctx) => {
    const current = await questions.findQuestion(id, ctx);
    if (!current) throw new NotFoundError("Không tìm thấy câu hỏi.");
    await assertTeachesCourse(actor.id, current.courseId, ctx);
    await questions.setQuestionStatus(ctx, id, next);
  });
}
