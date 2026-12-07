import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { firstParam } from "@/lib/params";
import { homePathFor } from "@/server/auth/roles";
import { getActor } from "@/server/auth/session";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Đăng nhập" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const actor = await getActor();
  if (actor) redirect(homePathFor(actor.role));
  const callbackUrl = firstParam((await searchParams).callbackUrl);

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="border-line shadow-float grid w-full max-w-[460px] gap-4 rounded-xl border bg-white p-5 sm:p-8">
        <div>
          <h1 className="text-ink text-[28px] leading-9 font-bold">Đăng nhập</h1>
          <p className="text-subtle mt-1 text-xs">
            Dùng email và mật khẩu đã đăng ký. Sau khi đăng nhập bạn được đưa về trang chủ của vai trò mình.
          </p>
        </div>
        <LoginForm callbackUrl={callbackUrl} />
      </div>
    </main>
  );
}
