import * as accounts from "@/server/accounts/repository";
import type { AccountRecord, UserListItem } from "@/server/accounts/dto";
import { NotFoundError } from "@/server/errors";
import { type Actor, assertRole } from "@/server/auth/roles";
import type { UserRole } from "@/server/shared/enums";
import { pageCount, pageRequest } from "@/server/shared/paging";

export const USERS_PAGE_SIZE = 20;

/** US-05, FR-1.8: danh sách tài khoản, lọc theo vai trò, tìm theo tên hoặc email. */
export async function listUsers(
  actor: Actor | null,
  filter: { role?: UserRole; q?: string; page?: number } = {},
): Promise<{ total: number; page: number; pageCount: number; users: UserListItem[] }> {
  assertRole(actor, "ADMIN");
  const paging = pageRequest(filter.page, USERS_PAGE_SIZE);
  const { total, items } = await accounts.listUsers({ role: filter.role, q: filter.q }, paging);
  return { total, page: paging.page, pageCount: pageCount(total, USERS_PAGE_SIZE), users: items };
}

/** US-04: hồ sơ của chính người dùng; giảng viên thấy hệ số lương nhưng không tự sửa. */
export async function myProfile(actor: Actor | null): Promise<AccountRecord> {
  assertRole(actor, "ADMIN", "TEACHER", "STUDENT");
  const account = await accounts.findAccount(actor.id);
  if (!account) throw new NotFoundError("Không tìm thấy tài khoản.");
  return account;
}
