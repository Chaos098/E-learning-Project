// Lớp nghiệp vụ — các thao tác ghi của phân hệ môn học (US-07 → US-09) và tải file bài học (FR-2.4).
import { todayDate } from "@/lib/format";
import { type Actor, assertRole } from "@/server/auth/roles";
import type { Course, Direction, Lesson, Section } from "@/server/courses/dto";
import * as courses from "@/server/courses/repository";
import {
  courseSchema,
  type CourseInput,
  idSchema,
  lessonSchema,
  type LessonInput,
  moveSchema,
  sectionSchema,
  type SectionInput,
} from "@/server/courses/schemas";
import { canDownloadLessonAttachment } from "@/server/courses/queries";
import { type DbContext, runInTransaction, withTransaction } from "@/server/data/client";
import * as learning from "@/server/learning/repository";
import { BusinessError, NotFoundError } from "@/server/errors";
import { validateUpload } from "@/server/files/rules";
import { deleteUpload, readUpload, type StoredFile, saveUpload } from "@/server/files/storage";

// ---------- Môn học (US-07) ----------

/** US-07: Admin tạo môn học; ghi `admin_id` người tạo, `course_date_created` tự ghi. */
export async function createCourse(actor: Actor | null, input: CourseInput, tx?: DbContext): Promise<Course> {
  assertRole(actor, "ADMIN");
  const data = courseSchema.parse(input);
  return courses.createCourse(
    actor.id,
    { name: data.name, description: data.description, status: data.status, dateEnd: data.dateEnd },
    tx,
  );
}

/** US-07: sửa môn học; "ẩn" là chuyển `ARCHIVED` — không xoá hẳn (BR-19, BR-34). */
export async function updateCourse(
  actor: Actor | null,
  courseId: number | string,
  input: CourseInput,
  tx?: DbContext,
): Promise<Course> {
  assertRole(actor, "ADMIN");
  const id = idSchema.parse(courseId);
  const data = courseSchema.parse(input);
  await getCourseOrThrow(id, tx);
  return courses.updateCourse(
    id,
    { name: data.name, description: data.description, status: data.status, dateEnd: data.dateEnd },
    tx,
  );
}

/**
 * US-61 (Q-66): Admin chuyển môn sang Ngừng ngay từ màn thống kê theo môn. Không xoá (BR-19); lớp đang học vẫn học
 * tiếp, môn không còn hiện ở danh mục công khai và không nhận đăng ký mới (BR-34).
 */
export async function archiveCourse(actor: Actor | null, courseId: number | string): Promise<Course> {
  assertRole(actor, "ADMIN");
  const id = idSchema.parse(courseId);
  const course = await getCourseOrThrow(id);
  if (course.status === "ARCHIVED") throw new BusinessError("Môn học đã ở trạng thái Ngừng.");
  return courses.updateCourse(id, {
    name: course.name,
    description: course.description,
    status: "ARCHIVED",
    dateEnd: course.dateEnd ?? todayDate(),
  });
}

async function getCourseOrThrow(id: number, ctx?: DbContext): Promise<Course> {
  const course = await courses.findCourse(id, ctx);
  if (!course) throw new NotFoundError("Không tìm thấy môn học.");
  return course;
}

async function getSectionOrThrow(id: number, ctx?: DbContext): Promise<Section> {
  const section = await courses.findSection(id, ctx);
  if (!section) throw new NotFoundError("Không tìm thấy chương.");
  return section;
}

async function getLessonOrThrow(id: number, ctx?: DbContext): Promise<Lesson> {
  const lesson = await courses.findLesson(id, ctx);
  if (!lesson) throw new NotFoundError("Không tìm thấy bài học.");
  return lesson;
}

// ---------- Chương (US-08) ----------

/** US-08: thêm chương vào cuối môn học. */
export async function createSection(
  actor: Actor | null,
  courseId: number | string,
  input: SectionInput,
  tx?: DbContext,
): Promise<Section> {
  assertRole(actor, "ADMIN");
  const id = idSchema.parse(courseId);
  const data = sectionSchema.parse(input);
  await getCourseOrThrow(id, tx);
  return withTransaction(tx, (ctx) =>
    courses.appendSection(ctx, id, { name: data.name, description: data.description }),
  );
}

export async function updateSection(
  actor: Actor | null,
  sectionId: number | string,
  input: SectionInput,
  tx?: DbContext,
): Promise<Section> {
  assertRole(actor, "ADMIN");
  const id = idSchema.parse(sectionId);
  const data = sectionSchema.parse(input);
  await getSectionOrThrow(id, tx);
  return courses.updateSection(id, { name: data.name, description: data.description }, tx);
}

/** Xoá chương rỗng rồi đánh số lại các chương còn lại. Chương còn bài học thì phải xoá bài trước. */
export async function deleteSection(actor: Actor | null, sectionId: number | string): Promise<void> {
  assertRole(actor, "ADMIN");
  const id = idSchema.parse(sectionId);
  const section = await getSectionOrThrow(id);
  await runInTransaction(async (ctx) => {
    // Đếm trong cùng transaction: bài học thêm vào giữa chừng không bị xoá theo chương (khoá ngoại CASCADE).
    if ((await courses.countLessonsInSection(id, ctx)) > 0)
      throw new BusinessError("Chương còn bài học. Hãy xoá các bài học trong chương trước.");
    if ((await courses.countQuizzesInSection(id, ctx)) > 0)
      throw new BusinessError("Chương đã có quiz trong lớp nên không xoá được (BR-19).");
    await courses.deleteSection(ctx, id);
    await courses.renumberSections(ctx, section.courseId);
  });
}

/** US-08: đổi thứ tự chương bằng cách đổi chỗ với chương liền trước / liền sau. */
export async function moveSection(
  actor: Actor | null,
  input: { id: number | string; direction: Direction },
): Promise<void> {
  assertRole(actor, "ADMIN");
  const data = moveSchema.parse(input);
  await runInTransaction(async (ctx) => {
    const section = await courses.findSection(data.id, ctx);
    if (!section) throw new NotFoundError("Không tìm thấy chương.");
    const neighbor = await courses.findNeighborSection(ctx, section, data.direction);
    if (!neighbor) return;
    await courses.setSectionOrder(ctx, section.id, neighbor.orderNo);
    await courses.setSectionOrder(ctx, neighbor.id, section.orderNo);
  });
}

// ---------- Bài học (US-09) ----------

/** US-09: thêm bài học vào cuối chương; có thể kết hợp video, văn bản và file đính kèm. */
export async function createLesson(
  actor: Actor | null,
  sectionId: number | string,
  input: LessonInput,
  attachment?: File | null,
  tx?: DbContext,
): Promise<Lesson> {
  assertRole(actor, "ADMIN");
  const id = idSchema.parse(sectionId);
  const data = lessonSchema.parse(input);
  await getSectionOrThrow(id, tx);
  const hasFile = attachment && attachment.size > 0;
  if (hasFile) validateUpload(attachment);
  const attachmentUrl = hasFile ? await saveUpload("lessons", attachment) : null;
  try {
    return await withTransaction(tx, async (ctx) => {
      const lesson = await courses.appendLesson(ctx, id, {
        title: data.title,
        description: data.description,
        videoUrl: data.videoUrl,
        content: data.content,
        attachmentUrl,
      });
      // C2: tổng số bài của môn đổi nên tiến độ của học viên đang học phải tính lại.
      const section = await courses.findSection(id, ctx);
      if (section) await learning.recomputeCourseProgressForCourse(ctx, section.courseId);
      return lesson;
    });
  } catch (error) {
    await deleteUpload(attachmentUrl);
    throw error;
  }
}

/** US-09: sửa bài học. Có file mới thì thay file cũ; `removeAttachment` để bỏ file đính kèm. */
export async function updateLesson(
  actor: Actor | null,
  lessonId: number | string,
  input: LessonInput,
  options: { attachment?: File | null; removeAttachment?: boolean } = {},
  tx?: DbContext,
): Promise<Lesson> {
  assertRole(actor, "ADMIN");
  const id = idSchema.parse(lessonId);
  const data = lessonSchema.parse(input);
  const lesson = await getLessonOrThrow(id, tx);

  const file = options.attachment && options.attachment.size > 0 ? options.attachment : null;
  if (file) validateUpload(file);
  const newAttachment = file ? await saveUpload("lessons", file) : null;
  const attachmentUrl = newAttachment ?? (options.removeAttachment ? null : lesson.attachmentUrl);

  try {
    const updated = await courses.updateLesson(
      id,
      {
        title: data.title,
        description: data.description,
        videoUrl: data.videoUrl,
        content: data.content,
        attachmentUrl,
      },
      tx,
    );
    if (lesson.attachmentUrl && lesson.attachmentUrl !== attachmentUrl)
      await deleteUpload(lesson.attachmentUrl);
    return updated;
  } catch (error) {
    await deleteUpload(newAttachment);
    throw error;
  }
}

/**
 * Xoá bài học (cùng file đính kèm) rồi đánh số lại các bài còn lại trong chương.
 * BR-36 (Q-94 phương án a): bài đã có học viên hoàn thành thì không xoá được, để giữ lịch sử học tập (BR-19).
 * Xoá xong thì tính lại tiến độ của học viên đang học môn (C2).
 */
export async function deleteLesson(actor: Actor | null, lessonId: number | string): Promise<void> {
  assertRole(actor, "ADMIN");
  const id = idSchema.parse(lessonId);
  const lesson = await getLessonOrThrow(id);
  await runInTransaction(async (ctx) => {
    if ((await courses.countLessonProgress(ctx, id)) > 0) {
      throw new BusinessError(
        "Bài học đã có học viên học nên không xoá được. Hãy sửa nội dung bài học thay vì xoá.",
      );
    }
    const section = await courses.findSection(lesson.sectionId, ctx);
    await courses.deleteLesson(ctx, id);
    await courses.renumberLessons(ctx, lesson.sectionId);
    if (section) await learning.recomputeCourseProgressForCourse(ctx, section.courseId);
  });
  await deleteUpload(lesson.attachmentUrl);
}

/** US-09: đổi thứ tự bài học trong chương. */
export async function moveLesson(
  actor: Actor | null,
  input: { id: number | string; direction: Direction },
): Promise<void> {
  assertRole(actor, "ADMIN");
  const data = moveSchema.parse(input);
  await runInTransaction(async (ctx) => {
    const lesson = await courses.findLesson(data.id, ctx);
    if (!lesson) throw new NotFoundError("Không tìm thấy bài học.");
    const neighbor = await courses.findNeighborLesson(ctx, lesson, data.direction);
    if (!neighbor) return;
    await courses.setLessonOrder(ctx, lesson.id, neighbor.orderNo);
    await courses.setLessonOrder(ctx, neighbor.id, lesson.orderNo);
  });
}

// ---------- Tải file bài học (FR-2.4, NFR-05) ----------

export type AttachmentDownload =
  { status: "unauthenticated" | "forbidden" | "missing" } | { status: "ok"; file: StoredFile };

/** Kiểm tra quyền rồi đọc file đính kèm của bài học. File không còn trên đĩa thì báo `missing`. */
export async function downloadLessonAttachment(
  actor: Actor | null,
  lessonId: number,
): Promise<AttachmentDownload> {
  if (!actor) return { status: "unauthenticated" };
  if (!(await canDownloadLessonAttachment(actor, lessonId))) return { status: "forbidden" };
  const lesson = await courses.findLesson(lessonId);
  if (!lesson?.attachmentUrl) return { status: "missing" };
  try {
    return { status: "ok", file: await readUpload(lesson.attachmentUrl) };
  } catch {
    return { status: "missing" };
  }
}
