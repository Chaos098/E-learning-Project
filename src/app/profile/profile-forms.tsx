"use client";

import { useActionState } from "react";

import { TextField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function NameForm({ action, name }: { action: Action; name: string }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="grid gap-3" aria-label="Sửa họ tên">
      <TextField
        name="name"
        label="Họ tên"
        defaultValue={state.values?.name ?? name}
        errors={state.fieldErrors?.name}
      />
      <FormMessage state={state} />
      <SubmitButton className="w-fit">Lưu họ tên</SubmitButton>
    </form>
  );
}

export function PasswordForm({ action }: { action: Action }) {
  const [state, formAction] = useActionState(action, {});
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="grid gap-3" aria-label="Đổi mật khẩu">
      <TextField
        type="password"
        name="currentPassword"
        label="Mật khẩu hiện tại"
        autoComplete="current-password"
        errors={errors.currentPassword}
      />
      <TextField
        type="password"
        name="newPassword"
        label="Mật khẩu mới"
        autoComplete="new-password"
        hint="Tối thiểu 8 ký tự."
        errors={errors.newPassword}
      />
      <TextField
        type="password"
        name="confirmPassword"
        label="Nhập lại mật khẩu mới"
        autoComplete="new-password"
        errors={errors.confirmPassword}
      />
      <FormMessage state={state} />
      <SubmitButton className="w-fit">Đổi mật khẩu</SubmitButton>
    </form>
  );
}
