"use server";

import { revalidatePath } from "next/cache";

import { type ActionState, formToObject, toActionState } from "@/server/action-state";
import { requireActor } from "@/server/auth/session";
import { requestDecline, reviewDecline } from "@/server/requests/service";

export async function requestDeclineAction(
  classId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  const values = formToObject(formData);
  try {
    await requestDecline(actor, classId, { reason: values.reason ?? "" });
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath(`/teacher/classes/${classId}`);
  return { ok: true, message: "Đã gửi đề xuất, chờ Admin xử lý." };
}

export async function reviewDeclineAction(
  requestId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  const values = formToObject(formData);
  try {
    await reviewDecline(actor, requestId, {
      decision: values.decision === "APPROVED" ? "APPROVED" : "REJECTED",
      newTeacherId: values.newTeacherId,
    });
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath("/admin/requests");
  return {
    ok: true,
    message: values.decision === "APPROVED" ? "Đã duyệt và đổi giảng viên." : "Đã từ chối đề xuất.",
  };
}
