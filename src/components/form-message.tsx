import type { ActionState } from "@/server/action-state";

/** Thông báo chung của form: lỗi (đỏ) hoặc thành công (xanh). Có chữ, không chỉ dựa vào màu (NFR-12). */
export function FormMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return state.ok ? (
    <p
      role="status"
      className="border-ok-line bg-ok-wash text-body rounded-lg border px-3 py-2.5 text-[13px]"
    >
      ✓ {state.message}
    </p>
  ) : (
    <p role="alert" className="border-er-line bg-er-wash text-body rounded-lg border px-3 py-2.5 text-[13px]">
      ⚠ {state.message}
    </p>
  );
}

/** Lỗi của một ô nhập, gắn với ô bằng `aria-describedby`. */
export function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="text-er text-xs">
      {errors[0]}
    </p>
  );
}
