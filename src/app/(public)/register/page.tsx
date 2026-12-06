import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { homePathFor } from "@/server/auth/roles";
import { getActor } from "@/server/auth/session";

import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Đăng ký học viên" };

export default async function RegisterPage() {
  const actor = await getActor();
  if (actor) redirect(homePathFor(actor.role));
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="border-line shadow-float grid w-full max-w-[460px] gap-4 rounded-xl border bg-white p-5 sm:p-8">
        <div>
          <h1 className="text-ink text-[28px] leading-9 font-bold">Đăng ký học viên</h1>
          <p className="text-subtle mt-1 text-xs">Tài khoản giảng viên và quản trị do Admin tạo.</p>
        </div>
        <RegisterForm />
      </div>
    </main>
  );
}
