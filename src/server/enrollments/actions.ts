"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { type ActionState, toActionState } from "@/server/action-state";
import { requireActor } from "@/server/auth/session";
import { cancelEnrollment, createEnrollment, paySimulated } from "@/server/enrollments/service";
import { formatVnd } from "@/lib/format";

/** Giỏ đăng ký lưu trong cookie HttpOnly của trình duyệt: chỉ là danh sách mã lớp, giá luôn tính lại ở server. */
const CART_COOKIE = "elearning_cart";
const MAX_CART_ITEMS = 10;

/** Đọc giỏ từ cookie (dùng ở trang giỏ). Giá trị lạ bị bỏ qua. */
export async function readCart(): Promise<number[]> {
  const raw = (await cookies()).get(CART_COOKIE)?.value ?? "";
  const ids = raw
    .split(",")
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0);
  return [...new Set(ids)].slice(0, MAX_CART_ITEMS);
}

async function writeCart(ids: number[]) {
  const store = await cookies();
  if (ids.length === 0) {
    store.delete(CART_COOKIE);
    return;
  }
  store.set(CART_COOKIE, ids.join(","), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

/** Thêm một lớp vào giỏ rồi mở trang giỏ. Kiểm tra lớp còn nhận đăng ký nằm ở trang giỏ và lúc tạo đơn. */
export async function addToCartAction(classId: number): Promise<void> {
  await requireActor("STUDENT");
  const cart = await readCart();
  if (!cart.includes(classId)) await writeCart([...cart, classId].slice(-MAX_CART_ITEMS));
  redirect("/student/cart");
}

export async function removeFromCartAction(classId: number): Promise<void> {
  await requireActor("STUDENT");
  await writeCart((await readCart()).filter((id) => id !== classId));
  revalidatePath("/student/cart");
}

/** US-17: tạo đơn từ giỏ với cách trả đã chọn, xoá giỏ rồi chuyển tới trang thanh toán đơn. */
export async function createEnrollmentAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActor("STUDENT");
  // "FULL_VOUCHER": trả đủ và dùng voucher đã chọn ở giỏ (US-56); "FULL": trả đủ, dùng khuyến mãi (nếu có).
  const choice = String(formData.get("paymentPlan") ?? "");
  const useVoucher = choice === "FULL_VOUCHER";
  let enrollmentId: number;
  try {
    enrollmentId = await createEnrollment(actor, {
      classIds: (await readCart()).map(String),
      paymentPlan: (useVoucher ? "FULL" : choice) as "FULL" | "DEPOSIT",
      studentVoucherId: useVoucher ? String(formData.get("studentVoucherId") ?? "") : undefined,
    });
  } catch (error) {
    return toActionState(error, { paymentPlan: choice });
  }
  await writeCart([]);
  revalidatePath("/student", "layout");
  redirect(`/student/orders/${enrollmentId}`);
}

/** US-18: thanh toán giả lập số tiền đang hiện trên trang (Q-89: chỉ khi chưa có khoá Stripe). */
export async function paySimulatedAction(
  enrollmentId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("STUDENT");
  try {
    const result = await paySimulated(actor, {
      enrollmentId,
      expectedAmount: String(formData.get("expectedAmount") ?? ""),
    });
    revalidatePath("/student", "layout");
    return {
      ok: true,
      message:
        result.status === "PAID"
          ? `Đã thanh toán ${formatVnd(result.amount)}. Đơn đã trả đủ, bạn đã vào được lớp.`
          : `Đã đặt cọc ${formatVnd(result.amount)}. Bạn đã vào được lớp; hãy trả phần còn lại trước khi thi cuối kỳ.`,
    };
  } catch (error) {
    revalidatePath(`/student/orders/${enrollmentId}`);
    return toActionState(error);
  }
}

/** US-20: huỷ đơn chưa thanh toán rồi về danh sách đơn. */
export async function cancelEnrollmentAction(enrollmentId: number): Promise<ActionState> {
  const actor = await requireActor("STUDENT");
  try {
    await cancelEnrollment(actor, enrollmentId);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath("/student", "layout");
  redirect("/student/orders");
}
