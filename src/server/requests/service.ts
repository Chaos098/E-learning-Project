// Lớp nghiệp vụ — đề xuất không dạy lớp (US-14, US-15, BR-06, BR-20).
import { type Actor, assertRole } from "@/server/auth/roles";
import * as classes from "@/server/classes/repository";
import { changeTeacher } from "@/server/classes/service";
import { runInTransaction } from "@/server/data/client";
import { DuplicateKeyError } from "@/server/data/errors";
import { BusinessError, NotFoundError } from "@/server/errors";
import * as requests from "@/server/requests/repository";
import {
  classIdSchema,
  declineSchema,
  requestIdSchema,
  reviewSchema,
  type ReviewInput,
} from "@/server/requests/schemas";

const PENDING_EXISTS = "Lớp này đã có một đề xuất đang chờ Admin xử lý.";

/** US-14: giảng viên đề xuất không dạy lớp được phân (lớp chưa kết thúc, chưa huỷ; mỗi lớp 1 đề xuất đang chờ). */
export async function requestDecline(
  actor: Actor | null,
  classId: number | string,
  input: { reason: string },
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "TEACHER");
  const id = classIdSchema.parse(classId);
  const data = declineSchema.parse(input);
  await runInTransaction(async (ctx) => {
    const klass = await classes.findClass(id, ctx);
    if (!klass || klass.teacherId !== actor.id) throw new NotFoundError("Không tìm thấy lớp bạn dạy.");
    if (klass.status === "FINISHED" || klass.status === "CANCELLED") {
      throw new BusinessError("Lớp đã kết thúc hoặc đã huỷ, không gửi đề xuất được.");
    }
    if ((await requests.listRequests({ classId: id, status: "PENDING" }, ctx)).length > 0) {
      throw new BusinessError(PENDING_EXISTS);
    }
    try {
      await requests.createRequest(ctx, id, actor.id, data.reason, now);
    } catch (error) {
      if (error instanceof DuplicateKeyError) throw new BusinessError(PENDING_EXISTS);
      throw error;
    }
  });
}

/**
 * US-15: Admin duyệt (phải chọn giảng viên khác, đổi giảng viên trong cùng transaction) hoặc từ chối (giảng viên tiếp
 * tục dạy).
 */
export async function reviewDecline(
  actor: Actor | null,
  requestId: number | string,
  input: ReviewInput,
  now: Date = new Date(),
): Promise<void> {
  assertRole(actor, "ADMIN");
  const id = requestIdSchema.parse(requestId);
  const data = reviewSchema.parse(input);
  await runInTransaction(async (ctx) => {
    await requests.lockRequest(ctx, id);
    const request = await requests.findRequest(id, ctx);
    if (!request) throw new NotFoundError("Không tìm thấy đề xuất.");
    if (request.status !== "PENDING") throw new BusinessError("Đề xuất đã được xử lý.");
    if (data.decision === "APPROVED") {
      if (data.newTeacherId === request.teacherId)
        throw new BusinessError("Hãy chọn giảng viên khác người đề xuất.");
      await changeTeacher(actor, { classId: request.classId, teacherId: String(data.newTeacherId) }, ctx);
    }
    await requests.reviewRequest(ctx, id, data.decision, actor.id, now);
  });
}
