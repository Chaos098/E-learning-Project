// Lớp nghiệp vụ — học bài và tiến độ (US-24, BR-10).
import { type Actor, assertRole } from "@/server/auth/roles";
import { runInTransaction } from "@/server/data/client";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import * as learning from "@/server/learning/repository";
import { completeLessonSchema, type CompleteLessonInput } from "@/server/learning/schemas";

/** US-24: học viên đã được mở quyền vào lớp đánh dấu hoàn thành một bài; tiến độ được tính lại. */
export async function completeLesson(
  actor: Actor | null,
  input: CompleteLessonInput,
  now: Date = new Date(),
): Promise<{ courseProcess: number }> {
  assertRole(actor, "STUDENT");
  const data = completeLessonSchema.parse(input);
  return runInTransaction(async (ctx) => {
    const access = await learning.findClassAccess(actor.id, data.classId, ctx);
    if (!access) throw new ForbiddenError("Bạn chưa được mở quyền vào lớp này.");
    const lesson = await learning.findLessonOfCourse(data.lessonId, access.courseId);
    if (!lesson) throw new NotFoundError("Không tìm thấy bài học trong lớp này.");
    await learning.markLessonCompleted(ctx, access.detailId, lesson.id, now);
    return { courseProcess: await learning.recomputeCourseProcess(ctx, access.detailId, access.courseId) };
  });
}
