"use server";

import { revalidatePath } from "next/cache";

import { type ActionState, toActionState } from "@/server/action-state";
import { requireActor } from "@/server/auth/session";
import { completeLesson } from "@/server/learning/service";

/** US-24: nút "Hoàn thành" ở trang bài học. */
export async function completeLessonAction(classId: number, lessonId: number): Promise<ActionState> {
  const actor = await requireActor("STUDENT");
  try {
    const { courseProcess } = await completeLesson(actor, { classId, lessonId });
    revalidatePath(`/student/classes/${classId}`, "layout");
    revalidatePath("/student");
    return { ok: true, message: `Đã hoàn thành. Tiến độ môn học: ${courseProcess}%.` };
  } catch (error) {
    return toActionState(error);
  }
}
