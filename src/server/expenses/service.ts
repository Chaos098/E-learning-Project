// Lớp nghiệp vụ — khoản chi khác ngoài lương (US-59). Nhập sai thì huỷ, không xoá (BR-19).
import { type Actor, assertRole } from "@/server/auth/roles";
import { type DbContext, runInTransaction, withTransaction } from "@/server/data/client";
import { BusinessError, NotFoundError } from "@/server/errors";
import type { ExpenseRecord } from "@/server/expenses/dto";
import * as expenses from "@/server/expenses/repository";
import { expenseIdSchema, expenseSchema, type ExpenseInput } from "@/server/expenses/schemas";

export async function createExpense(
  actor: Actor | null,
  input: ExpenseInput,
  tx?: DbContext,
): Promise<ExpenseRecord> {
  assertRole(actor, "ADMIN");
  const data = expenseSchema.parse(input);
  return withTransaction(tx, (ctx) => expenses.createExpense(ctx, actor.id, data));
}

/** Sửa khoản chi còn hiệu lực (dùng khi nạp Excel, US-63). Khoản đã huỷ thì không sửa được. */
export async function updateExpense(
  actor: Actor | null,
  expenseId: number | string,
  input: ExpenseInput,
  tx?: DbContext,
): Promise<ExpenseRecord> {
  assertRole(actor, "ADMIN");
  const id = expenseIdSchema.parse(expenseId);
  const data = expenseSchema.parse(input);
  return withTransaction(tx, async (ctx) => {
    const expense = await expenses.findExpense(id, ctx);
    if (!expense) throw new NotFoundError(`Không tìm thấy khoản chi mã ${id}.`);
    if (expense.status === "VOID") throw new BusinessError(`Khoản chi mã ${id} đã huỷ, không sửa được.`);
    await expenses.updateExpense(ctx, id, data);
    return (await expenses.findExpense(id, ctx))!;
  });
}

/** Huỷ khoản chi nhập sai: chuyển `VOID`, không còn tính vào thống kê. */
export async function voidExpense(actor: Actor | null, expenseId: number | string): Promise<void> {
  assertRole(actor, "ADMIN");
  const id = expenseIdSchema.parse(expenseId);
  await runInTransaction(async (ctx) => {
    const expense = await expenses.findExpense(id, ctx);
    if (!expense) throw new NotFoundError("Không tìm thấy khoản chi.");
    if (expense.status === "VOID") throw new BusinessError("Khoản chi đã huỷ trước đó.");
    await expenses.setExpenseStatus(ctx, id, "VOID");
  });
}
