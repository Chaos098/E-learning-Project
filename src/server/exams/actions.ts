"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { type ActionState, formToObject, toActionState } from "@/server/action-state";
import { requireActor } from "@/server/auth/session";
import {
  gradeEssays,
  publishResults,
  saveAnswer,
  scheduleExam,
  startAttempt,
  submitAttempt,
} from "@/server/exams/service";

export async function scheduleExamAction(
  classId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  const values = formToObject(formData);
  try {
    await scheduleExam(actor, classId, {
      name: values.name ?? "",
      description: values.description,
      openAt: values.openAt ?? "",
      closeAt: values.closeAt ?? "",
      durationMinutes: values.durationMinutes ?? "",
      maxAttempts: values.maxAttempts ?? "",
      singleCount: values.singleCount ?? "",
      essayCount: values.essayCount ?? "",
    });
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath(`/admin/classes/${classId}`);
  return { ok: true, message: "Đã lên lịch thi và tạo đề." };
}

export async function startAttemptAction(classId: number): Promise<ActionState> {
  const actor = await requireActor("STUDENT");
  let answerId: number;
  try {
    answerId = await startAttempt(actor, classId);
  } catch (error) {
    return toActionState(error);
  }
  redirect(`/student/exams/${answerId}`);
}

/** Lưu một câu (gọi từ trang làm bài mỗi khi học viên chọn / gõ). */
export async function saveAnswerAction(
  answerId: number,
  questionId: number,
  value: { optionId: number | null } | { text: string },
): Promise<ActionState> {
  const actor = await requireActor("STUDENT");
  try {
    await saveAnswer(actor, answerId, {
      questionId,
      ...("optionId" in value ? { optionId: value.optionId } : { text: value.text }),
    });
  } catch (error) {
    return toActionState(error);
  }
  return { ok: true };
}

export async function submitAttemptAction(answerId: number): Promise<ActionState> {
  const actor = await requireActor("STUDENT");
  try {
    await submitAttempt(actor, answerId);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath(`/student/exams/${answerId}`);
  return { ok: true, message: "Đã nộp bài." };
}

export async function gradeEssaysAction(
  classId: number,
  answerId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  const questionIds = formData.getAll("questionId").map(String);
  const points = formData.getAll("point").map(String);
  const comments = formData.getAll("comment").map(String);
  try {
    await gradeEssays(
      actor,
      answerId,
      questionIds.map((questionId, index) => ({
        questionId,
        point: points[index] ?? "",
        comment: comments[index] ?? "",
      })),
    );
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath(`/teacher/classes/${classId}/exam`);
  redirect(`/teacher/classes/${classId}/exam`);
}

export async function publishResultsAction(classId: number): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  try {
    await publishResults(actor, classId);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath(`/teacher/classes/${classId}/exam`);
  return { ok: true, message: "Đã công bố đáp án và điểm." };
}
