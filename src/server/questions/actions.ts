"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { type ActionState, formToObject, toActionState } from "@/server/action-state";
import { requireActor } from "@/server/auth/session";
import { createQuestion, setQuestionStatus, updateQuestion } from "@/server/questions/service";

function questionInput(formData: FormData) {
  const values = formToObject(formData);
  return {
    values,
    input: {
      courseId: values.courseId ?? "",
      type: values.type ?? "",
      description: values.description ?? "",
      options: formData.getAll("options").map(String),
      correct: values.correct,
    },
  };
}

export async function createQuestionAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  const { values, input } = questionInput(formData);
  try {
    await createQuestion(actor, input);
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath("/teacher/questions");
  return { ok: true, message: "Đã thêm câu hỏi." };
}

export async function updateQuestionAction(
  questionId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  const { values, input } = questionInput(formData);
  try {
    await updateQuestion(actor, questionId, input);
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath("/teacher/questions");
  redirect(`/teacher/questions?course=${input.courseId}`);
}

export async function setQuestionStatusAction(questionId: number, status: string): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  try {
    await setQuestionStatus(actor, questionId, status);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath("/teacher/questions");
  return { ok: true, message: status === "HIDDEN" ? "Đã ẩn câu hỏi." : "Đã hiện câu hỏi." };
}
