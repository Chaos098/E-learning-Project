// Lớp nghiệp vụ của xác thực: kiểm tra mật khẩu, đọc lại người dùng của phiên đăng nhập.
import { verifyPassword } from "@/lib/password";
import * as accounts from "@/server/accounts/repository";
import type { Actor } from "@/server/auth/roles";
import type { UserRole } from "@/server/shared/enums";

export type AuthenticateResult =
  | { status: "ok"; user: { id: number; email: string; name: string; role: UserRole } }
  | { status: "invalid" }
  | { status: "locked" };

/**
 * Kiểm tra email + mật khẩu (US-02).
 * Sai email hoặc sai mật khẩu đều trả về "invalid" để không lộ email nào đã tồn tại.
 * Tài khoản LOCKED chỉ bị báo khoá khi đã nhập đúng mật khẩu.
 */
export async function authenticate(email: string, password: string): Promise<AuthenticateResult> {
  const user = await accounts.findCredentialsByEmail(email.trim().toLowerCase());
  if (!user) return { status: "invalid" };
  const matches = await verifyPassword(password, user.hashedPwd);
  if (!matches) return { status: "invalid" };
  if (user.status === "LOCKED") return { status: "locked" };
  return { status: "ok", user: { id: user.id, email: user.email, name: user.name, role: user.role } };
}

/** Vai trò của tài khoản theo email, để chuyển về đúng trang chủ sau khi đăng nhập. */
export async function roleOfEmail(email: string): Promise<UserRole | null> {
  return (await accounts.findCredentialsByEmail(email.trim().toLowerCase()))?.role ?? null;
}

/** Người dùng của phiên đăng nhập, đọc lại từ CSDL; `null` nếu tài khoản không còn hoặc đã bị khoá. */
export async function loadActiveActor(userId: number): Promise<Actor | null> {
  const user = await accounts.findIdentityById(userId);
  if (!user || user.status !== "ACTIVE") return null;
  return { id: user.id, role: user.role, name: user.name, email: user.email };
}
