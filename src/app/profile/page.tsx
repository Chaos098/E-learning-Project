import type { Metadata } from "next";

import { PageHeader } from "@/components/app-shell";
import { changeMyPasswordAction, updateMyNameAction } from "@/server/accounts/actions";
import { myProfile } from "@/server/accounts/queries";
import { ROLE_LABELS } from "@/server/auth/roles";
import { requireActor } from "@/server/auth/session";

import { NameForm, PasswordForm } from "./profile-forms";

export const metadata: Metadata = { title: "Hồ sơ cá nhân" };

/** US-04: xem, sửa họ tên, đổi mật khẩu (phải nhập mật khẩu cũ); giảng viên xem hệ số lương nhưng không tự sửa. */
export default async function ProfilePage() {
  const actor = await requireActor();
  const profile = await myProfile(actor);
  return (
    <>
      <PageHeader title="Hồ sơ cá nhân" />
      <dl className="grid gap-2 text-sm sm:grid-cols-3" data-testid="profile-info">
        <div className="border-line rounded-lg border p-3">
          <dt className="text-subtle text-xs">Email (tên đăng nhập)</dt>
          <dd className="font-semibold">{profile.email}</dd>
        </div>
        <div className="border-line rounded-lg border p-3">
          <dt className="text-subtle text-xs">Vai trò</dt>
          <dd className="font-semibold">{ROLE_LABELS[profile.role]}</dd>
        </div>
        {profile.salaryCoefficient !== null ? (
          <div className="border-line rounded-lg border p-3">
            <dt className="text-subtle text-xs">Hệ số lương (Admin cập nhật)</dt>
            <dd className="font-semibold">{String(profile.salaryCoefficient).replace(".", ",")}</dd>
          </div>
        ) : null}
      </dl>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="border-line rounded-xl border bg-white p-4">
          <h2 className="mb-3 font-semibold">Thông tin</h2>
          <NameForm action={updateMyNameAction} name={profile.name} />
        </section>
        <section className="border-line rounded-xl border bg-white p-4">
          <h2 className="mb-3 font-semibold">Đổi mật khẩu</h2>
          <PasswordForm action={changeMyPasswordAction} />
        </section>
      </div>
    </>
  );
}
