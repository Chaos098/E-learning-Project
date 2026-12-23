// Lớp nghiệp vụ — đọc đề xuất không dạy lớp.
import { type Actor, assertRole } from "@/server/auth/roles";
import type { DeclineRequestRecord } from "@/server/requests/dto";
import * as requests from "@/server/requests/repository";
import { REQUEST_STATUSES, type RequestStatus } from "@/server/shared/enums";

/** US-15: danh sách đề xuất cho Admin, lọc theo trạng thái (mặc định đang chờ). */
export async function adminDeclineRequests(
  actor: Actor | null,
  status?: string,
): Promise<DeclineRequestRecord[]> {
  assertRole(actor, "ADMIN");
  const filter = (REQUEST_STATUSES as readonly string[]).includes(status ?? "")
    ? (status as RequestStatus)
    : null;
  return requests.listRequests({ status: filter });
}

/** US-15: giảng viên thấy kết quả các đề xuất của mình (theo lớp nếu truyền `classId`). */
export async function teacherDeclineRequests(
  actor: Actor | null,
  classId?: number,
): Promise<DeclineRequestRecord[]> {
  assertRole(actor, "TEACHER");
  return requests.listRequests({ teacherId: actor.id, ...(classId ? { classId } : {}) });
}
