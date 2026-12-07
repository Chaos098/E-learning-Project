// Lớp nghiệp vụ — các thao tác đọc của phân hệ học tập (US-23, US-24).
import { type Actor, assertRole } from "@/server/auth/roles";
import { settleClasses } from "@/server/enrollments/service";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import type { ClassContent, LessonView, MyCourse } from "@/server/learning/dto";
import * as learning from "@/server/learning/repository";

/** US-23: "Môn học của tôi" — các lớp đang học, đã học và đang chờ thanh toán. */
export async function studentMyCourses(actor: Actor | null, now: Date = new Date()): Promise<MyCourse[]> {
  assertRole(actor, "STUDENT");
  await settleClasses(now);
  return learning.listMyCourses(actor.id);
}

async function accessOrThrow(actor: Actor, classId: number) {
  const access = await learning.findClassAccess(actor.id, classId);
  if (!access)
    throw new ForbiddenError("Bạn chưa được mở quyền vào lớp này. Hãy thanh toán đơn đăng ký trước.");
  return access;
}

/** US-24: mục lục của lớp kèm bài đã hoàn thành. Chỉ học viên đã cọc hoặc trả đủ mới xem được (BR-10). */
export async function studentClassContent(actor: Actor | null, classId: number): Promise<ClassContent> {
  assertRole(actor, "STUDENT");
  const access = await accessOrThrow(actor, classId);
  const [outline, completed, courseProcess] = await Promise.all([
    learning.findClassOutline(classId),
    learning.findCompletedLessonIds(access.detailId),
    learning.findCourseProcess(access.detailId),
  ]);
  if (!outline) throw new NotFoundError("Không tìm thấy lớp học.");
  return {
    detailId: access.detailId,
    courseProcess,
    klass: {
      id: outline.id,
      name: outline.name,
      status: outline.status,
      teacherName: outline.teacherName,
      course: { id: outline.course.id, name: outline.course.name },
    },
    sections: outline.course.sections.map((section) => ({
      ...section,
      lessons: section.lessons.map((lesson) => ({ ...lesson, completed: completed.has(lesson.id) })),
    })),
  };
}

/** US-24: nội dung một bài học của lớp, kèm bài trước / bài sau theo thứ tự chương. */
export async function studentGetLesson(
  actor: Actor | null,
  classId: number,
  lessonId: number,
): Promise<LessonView> {
  const content = await studentClassContent(actor, classId);
  const access = await accessOrThrow(actor!, classId);
  const lesson = await learning.findLessonOfCourse(lessonId, access.courseId);
  if (!lesson) throw new NotFoundError("Không tìm thấy bài học trong lớp này.");
  const ordered = content.sections.flatMap((section) => section.lessons);
  const index = ordered.findIndex((item) => item.id === lesson.id);
  const { attachmentUrl, ...rest } = lesson;
  return {
    ...rest,
    hasAttachment: Boolean(attachmentUrl),
    completed: ordered[index]?.completed ?? false,
    previous: index > 0 ? { id: ordered[index - 1]!.id, title: ordered[index - 1]!.title } : null,
    next:
      index >= 0 && index < ordered.length - 1
        ? { id: ordered[index + 1]!.id, title: ordered[index + 1]!.title }
        : null,
    outline: content,
  };
}
