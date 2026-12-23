"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { type ActionState, formToObject, toActionState } from "@/server/action-state";
import { requireActor } from "@/server/auth/session";
import {
  addQuizQuestion,
  createQuiz,
  deleteQuizQuestion,
  gradeQuizFile,
  publishQuiz,
  reportQuizIssue,
  resolveQuizFeedback,
  saveQuizAnswer,
  startQuiz,
  submitQuiz,
  submitQuizFile,
  updateQuiz,
} from "@/server/quizzes/service";

function quizInput(values: Record<string, string>) {
  return {
    sectionId: values.sectionId ?? "",
    title: values.title ?? "",
    type: values.type ?? "",
    description: values.description,
    timeLimit: values.timeLimit,
    dueAt: values.dueAt,
  };
}

export async function createQuizAction(
  classId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  const values = formToObject(formData);
  let quizId: number;
  try {
    quizId = await createQuiz(actor, classId, quizInput(values));
  } catch (error) {
    return toActionState(error, values);
  }
  redirect(`/teacher/classes/${classId}/quizzes/${quizId}`);
}

export async function updateQuizAction(
  classId: number,
  quizId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  const values = formToObject(formData);
  const file = formData.get("attachment");
  try {
    await updateQuiz(actor, quizId, quizInput(values), file instanceof File ? file : null);
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath(`/teacher/classes/${classId}/quizzes/${quizId}`);
  return { ok: true, message: "Đã lưu quiz." };
}

export async function addQuizQuestionAction(
  classId: number,
  quizId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  const values = formToObject(formData);
  try {
    await addQuizQuestion(actor, quizId, {
      content: values.content ?? "",
      point: values.point ?? "",
      options: formData.getAll("options").map(String),
      correct: values.correct,
    });
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath(`/teacher/classes/${classId}/quizzes/${quizId}`);
  return { ok: true, message: "Đã thêm câu hỏi." };
}

export async function deleteQuizQuestionAction(
  classId: number,
  quizId: number,
  questionId: number,
): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  try {
    await deleteQuizQuestion(actor, questionId);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath(`/teacher/classes/${classId}/quizzes/${quizId}`);
  return { ok: true };
}

export async function publishQuizAction(classId: number, quizId: number): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  try {
    await publishQuiz(actor, quizId);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath(`/teacher/classes/${classId}/quizzes/${quizId}`);
  return { ok: true, message: "Đã publish quiz." };
}

export async function gradeQuizFileAction(
  classId: number,
  quizId: number,
  resultId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  const values = formToObject(formData);
  try {
    await gradeQuizFile(actor, resultId, { score: values.score ?? "", comment: values.comment });
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath(`/teacher/classes/${classId}/quizzes/${quizId}`);
  return { ok: true, message: "Đã chấm bài." };
}

export async function startQuizAction(quizId: number): Promise<ActionState> {
  const actor = await requireActor("STUDENT");
  let resultId: number;
  try {
    resultId = await startQuiz(actor, quizId);
  } catch (error) {
    return toActionState(error);
  }
  redirect(`/student/quiz-attempts/${resultId}`);
}

export async function saveQuizAnswerAction(
  resultId: number,
  questionId: number,
  value: { optionId: number | null } | { text: string },
): Promise<ActionState> {
  const actor = await requireActor("STUDENT");
  try {
    await saveQuizAnswer(actor, resultId, {
      questionId,
      optionId: "optionId" in value ? value.optionId : null,
    });
  } catch (error) {
    return toActionState(error);
  }
  return { ok: true };
}

export async function submitQuizAction(resultId: number): Promise<ActionState> {
  const actor = await requireActor("STUDENT");
  try {
    await submitQuiz(actor, resultId);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath(`/student/quiz-attempts/${resultId}`);
  return { ok: true, message: "Đã nộp bài." };
}

export async function submitQuizFileAction(
  quizId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("STUDENT");
  const file = formData.get("file");
  try {
    await submitQuizFile(actor, quizId, file instanceof File ? file : null);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath(`/student/quizzes/${quizId}`);
  return { ok: true, message: "Đã nộp bài." };
}

export async function reportQuizIssueAction(
  classId: number,
  quizId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("TEACHER");
  const values = formToObject(formData);
  try {
    await reportQuizIssue(actor, quizId, { content: values.content ?? "" });
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath(`/teacher/classes/${classId}/quizzes/${quizId}`);
  return { ok: true, message: "Đã gửi báo sai sót cho Admin." };
}

export async function resolveQuizFeedbackAction(
  feedbackId: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  const values = formToObject(formData);
  const resultIds = formData.getAll("resultId").map(String);
  const scores = formData.getAll("score").map(String);
  try {
    await resolveQuizFeedback(actor, feedbackId, {
      decision: values.decision === "REJECTED" ? "REJECTED" : "RESOLVED",
      adminNote: values.adminNote ?? "",
      adjustments: resultIds.map((resultId, index) => ({ resultId, score: scores[index] ?? "" })),
    });
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath(`/admin/quiz-feedback/${feedbackId}`);
  revalidatePath("/admin/quiz-feedback");
  return {
    ok: true,
    message: values.decision === "REJECTED" ? "Đã từ chối báo sai sót." : "Đã xử lý và điều chỉnh điểm.",
  };
}
