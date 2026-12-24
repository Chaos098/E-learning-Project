// Lớp nghiệp vụ — nạp Excel môn học, chương và bài học, ngân hàng câu hỏi (US-63, Q-71).
import { formatDate, toDateInputValue } from "@/lib/format";
import type { Actor } from "@/server/auth/roles";
import * as courses from "@/server/courses/repository";
import type { Lesson, Section } from "@/server/courses/dto";
import { courseSchema, lessonSchema } from "@/server/courses/schemas";
import {
  createCourse,
  createLesson,
  createSection,
  updateCourse,
  updateLesson,
  updateSection,
} from "@/server/courses/service";
import type { DbContext } from "@/server/data/client";
import { BusinessError, NotFoundError } from "@/server/errors";
import {
  added,
  diffShown,
  optionalCell,
  parseLabel,
  type RowHandler,
  type RowOutcome,
  type Shown,
  text,
} from "@/server/imports/handlers/common";
import * as imports from "@/server/imports/repository";
import { normalizeDateCell, QUESTION_OPTION_HEADERS, rowKeySchema } from "@/server/imports/schemas";
import * as questions from "@/server/questions/repository";
import { questionSchema } from "@/server/questions/schemas";
import { adminCreateQuestion, adminSetQuestionStatus, adminUpdateQuestion } from "@/server/questions/service";
import type { CourseStatus, QuestionStatus, QuestionType } from "@/server/shared/enums";

// ---------- Môn học ----------

const COURSE_STATUS_BY_LABEL: Record<string, CourseStatus> = {
  nháp: "DRAFT",
  "đang mở": "PUBLISHED",
  ngừng: "ARCHIVED",
};
const COURSE_STATUS_LABEL: Record<CourseStatus, string> = {
  DRAFT: "Nháp",
  PUBLISHED: "Đang mở",
  ARCHIVED: "Ngừng",
};

export const importCourse: RowHandler = async (ctx, actor, cells) => {
  const id = rowKeySchema("Mã môn").parse(cells["Mã môn"] ?? "");
  const before = id === null ? null : await courses.findCourse(id, ctx);
  if (id !== null && !before) throw new NotFoundError(`Không tìm thấy môn học mã ${id}.`);
  const status =
    parseLabel(cells["Trạng thái"] ?? "", COURSE_STATUS_BY_LABEL, "Trạng thái") ?? before?.status ?? "DRAFT";
  const input = {
    name: cells["Tên môn"] ?? "",
    description: optionalCell(cells, "Mô tả", before?.description),
    status,
    dateEnd: normalizeDateCell(optionalCell(cells, "Ngày ngừng", toDateInputValue(before?.dateEnd ?? null))),
  };
  const show = (c: {
    name: string;
    description: string | null;
    status: CourseStatus;
    dateEnd: Date | null;
  }): Shown => [
    ["Tên môn", c.name],
    ["Mô tả", text(c.description)],
    ["Trạng thái", COURSE_STATUS_LABEL[c.status]],
    ["Ngày ngừng", c.dateEnd ? formatDate(c.dateEnd) : null],
  ];
  if (!before) {
    const created = await createCourse(actor, input, ctx);
    return { action: "ADD", key: `Môn #${created.id}`, fields: added(show(created)) };
  }
  const fields = diffShown(show(before), show(courseSchema.parse(input)));
  if (fields.length === 0) return { action: "SAME", key: `Môn #${before.id}`, fields };
  await updateCourse(actor, before.id, input, ctx);
  return { action: "UPDATE", key: `Môn #${before.id}`, fields };
};

// ---------- Chương và bài học ----------

const RENAME_HINT =
  "Muốn đổi tên chương, dùng một dòng riêng có Mã chương và Tên chương mới, để trống Mã bài và Tên bài học.";

function assertSameCourse(section: Section, courseCell: string) {
  if (courseCell && courseCell !== String(section.courseId)) {
    throw new BusinessError(`Chương mã ${section.id} thuộc môn mã ${section.courseId}, không đổi môn được.`);
  }
}

async function sectionById(id: number, ctx: DbContext): Promise<Section> {
  const section = await courses.findSection(id, ctx);
  if (!section) throw new NotFoundError(`Không tìm thấy chương mã ${id}.`);
  return section;
}

/** Chương theo tên trong môn; chưa có thì thêm vào cuối môn. */
async function sectionByName(
  actor: Actor,
  courseCell: string,
  name: string,
  ctx: DbContext,
): Promise<{ section: Section; created: boolean }> {
  if (!courseCell) throw new BusinessError("Dòng mới phải có mã môn.");
  const courseId = rowKeySchema("Mã môn").parse(courseCell)!;
  if (!name) throw new BusinessError("Dòng mới phải có mã chương hoặc tên chương.");
  if (!(await courses.findCourse(courseId, ctx)))
    throw new NotFoundError(`Không tìm thấy môn học mã ${courseId}.`);
  const existing = await courses.findSectionByName(courseId, name, ctx);
  if (existing) return { section: existing, created: false };
  return { section: await createSection(actor, courseId, { name }, ctx), created: true };
}

/** Dòng chỉ có chương: thêm chương mới hoặc đổi tên chương đã có. */
async function importSectionRow(
  ctx: DbContext,
  actor: Actor,
  sectionId: number | null,
  courseCell: string,
  name: string,
): Promise<RowOutcome> {
  if (sectionId === null) {
    const { section, created } = await sectionByName(actor, courseCell, name, ctx);
    return created
      ? { action: "ADD", key: `Chương #${section.id}`, fields: added([["Tên chương", section.name]]) }
      : { action: "SAME", key: `Chương #${section.id}`, fields: [] };
  }
  const section = await sectionById(sectionId, ctx);
  assertSameCourse(section, courseCell);
  if (!name || name === section.name) return { action: "SAME", key: `Chương #${section.id}`, fields: [] };
  await updateSection(actor, section.id, { name, description: section.description ?? "" }, ctx);
  return {
    action: "UPDATE",
    key: `Chương #${section.id}`,
    fields: [{ field: "Tên chương", before: section.name, after: name }],
  };
}

export const importLesson: RowHandler = async (ctx, actor, cells) => {
  const lessonId = rowKeySchema("Mã bài").parse(cells["Mã bài"] ?? "");
  const sectionId = rowKeySchema("Mã chương").parse(cells["Mã chương"] ?? "");
  const courseCell = (cells["Mã môn"] ?? "").trim();
  const sectionName = (cells["Tên chương"] ?? "").trim();
  const title = (cells["Tên bài học"] ?? "").trim();

  if (lessonId === null && !title) {
    if (["Mô tả", "Video", "Nội dung"].some((header) => (cells[header] ?? "").trim() !== "")) {
      throw new BusinessError("Hãy nhập tên bài học.");
    }
    return importSectionRow(ctx, actor, sectionId, courseCell, sectionName);
  }

  const before = lessonId === null ? null : await courses.findLesson(lessonId, ctx);
  if (lessonId !== null && !before) throw new NotFoundError(`Không tìm thấy bài học mã ${lessonId}.`);

  let section: Section;
  if (before) {
    if (sectionId !== null && sectionId !== before.sectionId) {
      throw new BusinessError(
        `Bài học mã ${before.id} thuộc chương mã ${before.sectionId}, không đổi chương được.`,
      );
    }
    section = await sectionById(before.sectionId, ctx);
  } else if (sectionId !== null) {
    section = await sectionById(sectionId, ctx);
  } else {
    section = (await sectionByName(actor, courseCell, sectionName, ctx)).section;
  }
  assertSameCourse(section, courseCell);
  if (sectionName && sectionName.toLowerCase() !== section.name.toLowerCase()) {
    throw new BusinessError(`Chương mã ${section.id} có tên "${section.name}". ${RENAME_HINT}`);
  }

  const input = {
    title,
    description: optionalCell(cells, "Mô tả", before?.description),
    videoUrl: optionalCell(cells, "Video", before?.videoUrl),
    content: optionalCell(cells, "Nội dung", before?.content),
  };
  const show = (l: Pick<Lesson, "title" | "description" | "videoUrl" | "content">): Shown => [
    ["Tên bài học", l.title],
    ["Mô tả", text(l.description)],
    ["Video", text(l.videoUrl)],
    ["Nội dung", text(l.content)],
  ];
  if (!before) {
    const created = await createLesson(actor, section.id, input, null, ctx);
    return {
      action: "ADD",
      key: `Bài học #${created.id}`,
      fields: added([["Tên chương", section.name], ...show(created)]),
    };
  }
  const fields = diffShown(show(before), show(lessonSchema.parse(input)));
  if (fields.length === 0) return { action: "SAME", key: `Bài học #${before.id}`, fields };
  await updateLesson(actor, before.id, input, {}, ctx);
  return { action: "UPDATE", key: `Bài học #${before.id}`, fields };
};

// ---------- Ngân hàng câu hỏi ----------

const QUESTION_TYPE_BY_LABEL: Record<string, QuestionType> = { "trắc nghiệm": "SINGLE", "tự luận": "ESSAY" };
const QUESTION_TYPE_LABEL: Record<QuestionType, string> = { SINGLE: "Trắc nghiệm", ESSAY: "Tự luận" };
const QUESTION_STATUS_BY_LABEL: Record<string, QuestionStatus> = { "hoạt động": "ACTIVE", "đã ẩn": "HIDDEN" };
const QUESTION_STATUS_LABEL: Record<QuestionStatus, string> = { ACTIVE: "Hoạt động", HIDDEN: "Đã ẩn" };

/** Đáp án đúng ghi bằng số thứ tự (1, 2, …) hoặc chữ cái (A, B, …). */
function correctNumber(value: string): string {
  const cell = value.trim().toUpperCase();
  return /^[A-Z]$/.test(cell) ? String(cell.charCodeAt(0) - 64) : cell;
}

export const importQuestion: RowHandler = async (ctx, actor, cells) => {
  const id = rowKeySchema("Mã câu hỏi").parse(cells["Mã câu hỏi"] ?? "");
  const before = id === null ? null : await questions.findQuestion(id, ctx);
  if (id !== null && !before) throw new NotFoundError(`Không tìm thấy câu hỏi mã ${id}.`);
  const courseCell = (cells["Mã môn"] ?? "").trim();
  const email = (cells["Email giảng viên"] ?? "").trim().toLowerCase();
  const type = parseLabel(cells["Loại"] ?? "", QUESTION_TYPE_BY_LABEL, "Loại câu hỏi") ?? before?.type;
  const status = parseLabel(cells["Trạng thái"] ?? "", QUESTION_STATUS_BY_LABEL, "Trạng thái");
  if (!type) throw new BusinessError("Câu hỏi mới phải có loại (Trắc nghiệm hoặc Tự luận).");
  const options = QUESTION_OPTION_HEADERS.map((header) => cells[header] ?? "");
  const correct = correctNumber(cells["Đáp án đúng"] ?? "");
  if (type === "ESSAY" && (correct || options.some((option) => option.trim()))) {
    throw new BusinessError("Câu tự luận không có phương án và đáp án đúng.");
  }
  const input = {
    courseId: courseCell || String(before?.courseId ?? ""),
    type,
    description: cells["Nội dung"] ?? "",
    options,
    correct,
  };
  const show = (
    q: { type: QuestionType; description: string; options: { content: string; isCorrect: boolean }[] },
    shownStatus: QuestionStatus,
  ): Shown => {
    const right = q.options.findIndex((option) => option.isCorrect);
    return [
      ["Loại", QUESTION_TYPE_LABEL[q.type]],
      ["Nội dung", q.description],
      ...QUESTION_OPTION_HEADERS.map((header, index): Shown[number] => [
        header,
        text(q.options[index]?.content),
      ]),
      ["Đáp án đúng", right < 0 ? null : String(right + 1)],
      ["Trạng thái", QUESTION_STATUS_LABEL[shownStatus]],
    ];
  };

  if (!before) {
    if (!courseCell) throw new BusinessError("Câu hỏi mới phải có mã môn.");
    if (!email) throw new BusinessError("Câu hỏi mới phải có email giảng viên soạn.");
    const teacherId = await imports.findUserIdByEmail(email, "TEACHER", ctx);
    if (teacherId === null) throw new BusinessError(`Không có giảng viên với email ${email}.`);
    const createdId = await adminCreateQuestion(actor, teacherId, input, ctx);
    if (status === "HIDDEN") await adminSetQuestionStatus(actor, createdId, status, ctx);
    const created = (await questions.findQuestion(createdId, ctx))!;
    return {
      action: "ADD",
      key: `Câu hỏi #${createdId}`,
      fields: added([
        ["Mã môn", String(created.courseId)],
        ["Email giảng viên", email],
        ...show(created, created.status),
      ]),
    };
  }

  const authorEmail = await imports.findUserEmail(before.teacherId, ctx);
  if (email && email !== authorEmail?.toLowerCase()) {
    throw new BusinessError(`Câu hỏi mã ${before.id} do ${authorEmail} soạn, không đổi người soạn được.`);
  }
  const nextStatus = status ?? before.status;
  const parsed = questionSchema.parse(input);
  const contentChanged =
    parsed.courseId !== before.courseId ||
    diffShown(show(before, before.status), show(parsed, before.status)).length > 0;
  if (contentChanged) await adminUpdateQuestion(actor, before.id, input, ctx);
  if (nextStatus !== before.status) await adminSetQuestionStatus(actor, before.id, nextStatus, ctx);
  const fields = diffShown(show(before, before.status), show(parsed, nextStatus));
  return { action: fields.length ? "UPDATE" : "SAME", key: `Câu hỏi #${before.id}`, fields };
};
