"use server";

import { revalidatePath } from "next/cache";

import { type ActionState, formToObject, toActionState } from "@/server/action-state";
import { requireActor } from "@/server/auth/session";
import { createExpense, voidExpense } from "@/server/expenses/service";

export async function createExpenseAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  const values = formToObject(formData);
  try {
    await createExpense(actor, {
      expenseDate: values.expenseDate ?? "",
      category: values.category ?? "",
      amount: values.amount ?? "",
      note: values.note,
    });
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath("/admin/expenses");
  revalidatePath("/admin/reports");
  return { ok: true, message: "Đã ghi khoản chi." };
}

export async function voidExpenseAction(id: number): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  try {
    await voidExpense(actor, id);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath("/admin/expenses");
  revalidatePath("/admin/reports");
  return { ok: true, message: "Đã huỷ khoản chi." };
}
