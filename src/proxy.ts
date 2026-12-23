import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

import { requiredRoleForPath } from "@/server/auth/roles";
import type { UserRole } from "@/server/shared/enums";

const SECURE_COOKIE = "__Secure-authjs.session-token";

/**
 * Vai trò trong cookie phiên, chỉ đọc. Không dùng `auth()` của Auth.js ở đây: `auth()` ghi lại cookie phiên trong mọi
 * phản hồi, nên một yêu cầu tải trước (prefetch) về sau lúc bấm "Đăng xuất" sẽ khôi phục phiên vừa xoá.
 */
async function sessionRole(request: NextRequest): Promise<UserRole | null> {
  // Cookie dài được Auth.js chia thành nhiều phần có đuôi ".0", ".1"…
  const secureCookie = request.cookies.getAll().some((cookie) => cookie.name.startsWith(SECURE_COOKIE));
  const token = await getToken({ req: request, secret: process.env.AUTH_SECRET, secureCookie });
  return (token?.role as UserRole | undefined) ?? null;
}

// Lớp chặn sớm theo khu vực (US-03). Quyết định cuối cùng vẫn nằm ở requireActor() và
// assertRole() trong từng trang, server action và service.
export default async function proxy(request: NextRequest) {
  const required = requiredRoleForPath(request.nextUrl.pathname);
  if (!required) return NextResponse.next();

  const role = await sessionRole(request);
  if (!role) {
    const loginUrl = new URL("/login", request.nextUrl);
    loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }
  if (role !== required) {
    return NextResponse.rewrite(new URL("/403", request.nextUrl), { status: 403 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/teacher/:path*", "/student/:path*"],
};
