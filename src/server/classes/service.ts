// Lớp nghiệp vụ — các thao tác ghi của phân hệ lớp học (US-12, US-29, FR-3.2).
import { formatDate, todayDate } from "@/lib/format";
import { type Actor, assertRole } from "@/server/auth/roles";
import type { ClassFields, ClassRecord } from "@/server/classes/dto";
import * as classes from "@/server/classes/repository";
import {
  changeTeacherSchema,
  classIdSchema,
  openClassSchema,
  type OpenClassInput,
  updateClassSchema,
  type UpdateClassInput,
} from "@/server/classes/schemas";
import * as courses from "@/server/courses/repository";
import * as enrollments from "@/server/enrollments/repository";
import * as salary from "@/server/salary/repository";
import { type DbContext, withTransaction } from "@/server/data/client";
import { BusinessError, NotFoundError } from "@/server/errors";
import type { ClassStatus } from "@/server/shared/enums";

/** BR-35 (Q-84): ngày khai giảng cách ngày mở lớp ít nhất 7 ngày, để học viên kịp đăng ký trước khi chốt sĩ số. */
export const MIN_DAYS_BEFORE_START = 7;
const DAY_MS = 86_400_000;

/** Ngày khai giảng sớm nhất được phép cho lớp mở vào ngày `openedAt` (giờ server, BR-25). */
export function earliestStartDate(openedAt: Date): Date {
  return new Date(todayDate(openedAt).getTime() + MIN_DAYS_BEFORE_START * DAY_MS);
}

/** Lớp còn sửa được thông tin: chỉ khi đang nhận đăng ký (US-12). */
export function isClassEditable(status: ClassStatus): boolean {
  return status === "UPCOMING";
}

/** Lớp còn đổi được giảng viên: chưa kết thúc và chưa huỷ (FR-3.2). */
export function isTeacherChangeable(status: ClassStatus): boolean {
  return status === "UPCOMING" || status === "ONGOING";
}

function assertStartDate(startDate: Date, openedAt: Date, now: Date) {
  if (startDate.getTime() < todayDate(now).getTime()) {
    throw new BusinessError("Ngày khai giảng không được ở trong quá khứ.");
  }
  const earliest = earliestStartDate(openedAt);
  if (startDate.getTime() < earliest.getTime()) {
    throw new BusinessError(
      `Ngày khai giảng phải cách ngày mở lớp ít nhất ${MIN_DAYS_BEFORE_START} ngày (từ ${formatDate(earliest)} trở đi).`,
    );
  }
}

function assertBeforeCourseEnd(startDate: Date, courseDateEnd: Date | null) {
  if (courseDateEnd && startDate.getTime() > courseDateEnd.getTime()) {
    throw new BusinessError("Ngày khai giảng sau ngày ngừng mở lớp mới của môn học.");
  }
}

/** Giảng viên phải tồn tại và đang hoạt động mới được phân công. */
async function assertActiveTeacher(ctx: DbContext, teacherId: number) {
  const status = await classes.findTeacherAccountStatus(ctx, teacherId);
  if (status === null) throw new BusinessError("Giảng viên không tồn tại.");
  if (status !== "ACTIVE") throw new BusinessError("Giảng viên đang bị khoá, hãy chọn người khác.");
}

function classFields(data: ClassFields): ClassFields {
  return {
    teacherId: data.teacherId,
    name: data.name,
    tuitionFee: data.tuitionFee,
    depositAmount: data.depositAmount,
    minStudents: data.minStudents,
    maxStudents: data.maxStudents,
    startDate: data.startDate,
    endDate: data.endDate,
  };
}

/**
 * US-12: Admin mở lớp cho một môn học và phân công đúng 1 giảng viên (BR-06).
 * Cùng transaction tạo đề thi cuối kỳ `DISABLED` cho lớp (US-29, BR-12).
 * Ngày khai giảng cách hôm nay ít nhất 7 ngày (BR-35) và không sau ngày ngừng mở lớp của môn.
 * Môn Nháp vẫn mở lớp được (Q-85); môn Ngừng thì không (BR-34).
 */
export async function openClass(
  actor: Actor | null,
  input: OpenClassInput,
  now: Date = new Date(),
  tx?: DbContext,
): Promise<ClassRecord> {
  assertRole(actor, "ADMIN");
  const data = openClassSchema.parse(input);
  assertStartDate(data.startDate, now, now);
  return withTransaction(tx, async (ctx) => {
    const course = await courses.findCourse(data.courseId, ctx);
    if (!course) throw new NotFoundError("Không tìm thấy môn học.");
    if (course.status === "ARCHIVED") throw new BusinessError("Môn học đã ngừng, không mở lớp mới được.");
    assertBeforeCourseEnd(data.startDate, course.dateEnd);
    await assertActiveTeacher(ctx, data.teacherId);
    return classes.createClassWithExam(ctx, data.courseId, actor.id, classFields(data), "DISABLED");
  });
}

/**
 * Sửa thông tin lớp: chỉ khi lớp còn `UPCOMING` (đang nhận đăng ký).
 * Đổi ngày khai giảng thì ngày mới vẫn phải cách ngày mở lớp ít nhất 7 ngày và không ở quá khứ.
 */
export async function updateClass(
  actor: Actor | null,
  classId: number | string,
  input: UpdateClassInput,
  now: Date = new Date(),
  tx?: DbContext,
): Promise<ClassRecord> {
  assertRole(actor, "ADMIN");
  const id = classIdSchema.parse(classId);
  const data = updateClassSchema.parse(input);
  return withTransaction(tx, async (ctx) => {
    // Khoá dòng lớp: thanh toán cũng khoá dòng này khi lấy chỗ, nên số học viên dưới đây không đổi giữa chừng.
    await enrollments.lockClasses(ctx, [id]);
    const current = await classes.findClass(id, ctx);
    if (!current) throw new NotFoundError("Không tìm thấy lớp học.");
    if (!isClassEditable(current.status)) throw new BusinessError("Chỉ sửa được lớp đang nhận đăng ký.");
    // BR-37: sĩ số tối đa không nhỏ hơn số học viên đã cọc hoặc trả đủ.
    const active = (await classes.countActiveStudents([id], ctx)).get(id) ?? 0;
    if (data.maxStudents < active) {
      throw new BusinessError(
        `Lớp đã có ${active} học viên đã cọc hoặc trả đủ; sĩ số tối đa không được nhỏ hơn ${active}.`,
      );
    }
    if (current.startDate.getTime() !== data.startDate.getTime()) {
      assertStartDate(data.startDate, current.dateCreated, now);
    }
    const course = await courses.findCourse(current.courseId, ctx);
    assertBeforeCourseEnd(data.startDate, course?.dateEnd ?? null);
    await assertActiveTeacher(ctx, data.teacherId);
    return classes.updateClass(ctx, id, classFields(data));
  });
}

/** FR-3.2: đổi giảng viên của lớp chưa kết thúc / chưa huỷ. */
export async function changeTeacher(
  actor: Actor | null,
  input: { classId: number | string; teacherId: number | string },
  tx?: DbContext,
): Promise<ClassRecord> {
  assertRole(actor, "ADMIN");
  const data = changeTeacherSchema.parse(input);
  return withTransaction(tx, async (ctx) => {
    const current = await classes.findClass(data.classId, ctx);
    if (!current) throw new NotFoundError("Không tìm thấy lớp học.");
    if (!isTeacherChangeable(current.status)) {
      throw new BusinessError("Lớp đã kết thúc hoặc đã huỷ, không đổi giảng viên được.");
    }
    await assertActiveTeacher(ctx, data.teacherId);
    // US-45: các buổi học từ nay chưa chấm công chuyển sang giảng viên mới (giờ dạy tính cho người dạy thực tế).
    await salary.reassignFutureSessions(ctx, data.classId, data.teacherId, new Date());
    return classes.setClassTeacher(ctx, data.classId, data.teacherId);
  });
}
