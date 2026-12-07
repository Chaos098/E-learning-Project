import "server-only";

import { redirect } from "next/navigation";

import { auth } from "@/server/auth/config";
import type { Actor } from "@/server/auth/roles";
import { loadActiveActor } from "@/server/auth/service";
import type { UserRole } from "@/server/shared/enums";

/**
 * Người dùng hiện tại, đọc lại từ CSDL ở mỗi request.
 * Trả về null nếu chưa đăng nhập, tài khoản không còn hoặc đã bị khoá.
 */
export async function getActor(): Promise<Actor | null> {
  const session = await auth();
  const uid = session?.user?.uid;
  if (typeof uid !== "number") return null;
  return loadActiveActor(uid);
}

/**
 * Dùng ở đầu trang và server action (US-03): chưa đăng nhập thì về /login,
 * sai vai trò thì về trang 403.
 */
export async function requireActor(...roles: UserRole[]): Promise<Actor> {
  const actor = await getActor();
  if (!actor) redirect("/login");
  if (roles.length > 0 && !roles.includes(actor.role)) redirect("/403");
  return actor;
}
