// Lớp nghiệp vụ — đọc khoản chi khác (US-59).
import { type Actor, assertRole } from "@/server/auth/roles";
import type { ExpenseFilter, ExpenseRecord } from "@/server/expenses/dto";
import * as expenses from "@/server/expenses/repository";

export async function adminListExpenses(
  actor: Actor | null,
  filter: ExpenseFilter = { from: null, to: null, status: null },
): Promise<ExpenseRecord[]> {
  assertRole(actor, "ADMIN");
  return expenses.listExpenses(filter);
}
