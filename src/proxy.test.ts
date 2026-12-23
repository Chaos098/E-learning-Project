// @vitest-environment node
// US-02, US-03: proxy chặn theo vai trò và chỉ đọc phiên đăng nhập.
import { NextRequest } from "next/server";
import { encode } from "next-auth/jwt";
import { beforeAll, describe, expect, it } from "vitest";

import proxy from "@/proxy";

const NAMES = ["authjs.session-token", "__Secure-authjs.session-token"];

async function request(path: string, role?: string, cookieName = NAMES[0]!) {
  const headers = new Headers();
  if (role) {
    const token = await encode({
      token: { uid: 1, role } as never,
      secret: process.env.AUTH_SECRET!,
      salt: cookieName,
    });
    headers.set("cookie", `${cookieName}=${token}`);
  }
  return new NextRequest(`http://localhost:3000${path}`, { headers });
}

describe("proxy", () => {
  beforeAll(() => {
    process.env.AUTH_SECRET ||= "khoa-chi-dung-trong-test";
  });

  it("chưa đăng nhập thì về /login kèm đường dẫn cũ", async () => {
    const response = await proxy(await request("/admin/users?page=2"));
    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("callbackUrl")).toBe("/admin/users?page=2");
  });

  it.each(NAMES)("đúng vai trò thì cho qua và không ghi lại cookie phiên (%s)", async (name) => {
    const response = await proxy(await request("/admin", "ADMIN", name));
    expect(response.status).toBe(200);
    // Ghi lại cookie ở đây làm mất tác dụng của "Đăng xuất" khi có prefetch đang chạy.
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("sai vai trò thì nhận 403", async () => {
    expect((await proxy(await request("/admin", "STUDENT"))).status).toBe(403);
  });

  it("cookie giả không được chấp nhận", async () => {
    const fake = new NextRequest("http://localhost:3000/admin", {
      headers: { cookie: `${NAMES[0]}=khong-phai-token` },
    });
    expect((await proxy(fake)).status).toBe(307);
  });
});
