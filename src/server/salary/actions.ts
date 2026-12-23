"use server";

import { revalidatePath } from "next/cache";

import { type ActionState, formToObject, toActionState } from "@/server/action-state";
import { requireActor } from "@/server/auth/session";
import {
  adjustAttendance,
  advanceSalary,
  calculateSalaries,
  checkIn,
  checkOut,
  createSalaryConfig,
  setClassSchedule,
  setSessionCancelled,
} from "@/server/salary/service";

export async function setClassScheduleAction(
  classId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  const values = formToObject(formData);
  let created: number;
  try {
    created = await setClassSchedule(actor, classId, {
      weekdays: formData.getAll("weekdays").map(String),
      startTime: values.startTime ?? "",
      endTime: values.endTime ?? "",
    });
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath(`/admin/classes/${classId}/schedule`);
  return { ok: true, message: `Đã tạo ${created} buổi học theo lịch.` };
}

export async function setSessionCancelledAction(
  classId: number,
  sessionId: number,
  cancelled: boolean,
): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  try {
    await setSessionCancelled(actor, sessionId, cancelled);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath(`/admin/classes/${classId}/schedule`);
  return { ok: true };
}

export async function adjustAttendanceAction(
  path: string,
  sessionId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  const values = formToObject(formData);
  try {
    await adjustAttendance(actor, sessionId, {
      checkInAt: values.checkInAt,
      checkOutAt: values.checkOutAt,
      reason: values.reason ?? "",
    });
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath(path);
  return { ok: true, message: "Đã sửa chấm công." };
}

export async function checkInAction(sessionId: number): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  try {
    await checkIn(actor, sessionId);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath("/teacher/sessions");
  return { ok: true, message: "Đã vào ca." };
}

export async function checkOutAction(sessionId: number): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  try {
    await checkOut(actor, sessionId);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath("/teacher/sessions");
  return { ok: true, message: "Đã ra ca." };
}

export async function createSalaryConfigAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  const values = formToObject(formData);
  try {
    await createSalaryConfig(actor, {
      effectiveFrom: values.effectiveFrom ?? "",
      hourlyRate: values.hourlyRate ?? "",
    });
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath("/admin/salaries");
  return { ok: true, message: "Đã thêm mức lương theo giờ." };
}

export async function calculateSalariesAction(month: string): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  let result: { written: number; skipped: number };
  try {
    result = await calculateSalaries(actor, month);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath("/admin/salaries");
  return {
    ok: true,
    message: `Đã tính lương cho ${result.written} giảng viên${result.skipped ? `, giữ nguyên ${result.skipped} bảng lương đã duyệt` : ""}.`,
  };
}

export async function advanceSalaryAction(salaryId: number): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  try {
    await advanceSalary(actor, salaryId);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath("/admin/salaries");
  revalidatePath("/admin/reports");
  return { ok: true };
}
