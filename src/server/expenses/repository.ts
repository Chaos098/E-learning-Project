// Lớp truy cập dữ liệu của khoản chi khác: bảng `expense`.
import type { Prisma } from "@/generated/prisma/client";
import { conn, type DbContext } from "@/server/data/client";
import type { ExpenseFields, ExpenseFilter, ExpenseRecord } from "@/server/expenses/dto";
import type { ExpenseStatus } from "@/server/shared/enums";

const include = {
  admin: { select: { user: { select: { name: true } } } },
} as const satisfies Prisma.ExpenseInclude;

type Row = Prisma.ExpenseGetPayload<{ include: typeof include }>;

function toRecord(row: Row): ExpenseRecord {
  return {
    id: row.id,
    expenseDate: row.expenseDate,
    category: row.category,
    amount: row.amount,
    note: row.note,
    status: row.status,
    createdAt: row.createdAt,
    adminName: row.admin.user.name,
  };
}

export async function listExpenses(filter: ExpenseFilter): Promise<ExpenseRecord[]> {
  const rows = await conn().expense.findMany({
    where: {
      expenseDate: { ...(filter.from ? { gte: filter.from } : {}), ...(filter.to ? { lte: filter.to } : {}) },
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: [{ expenseDate: "desc" }, { id: "desc" }],
    include,
  });
  return rows.map(toRecord);
}

export async function findExpense(id: number, ctx?: DbContext): Promise<ExpenseRecord | null> {
  const row = await conn(ctx).expense.findUnique({ where: { id }, include });
  return row ? toRecord(row) : null;
}

export async function createExpense(
  ctx: DbContext,
  adminId: number,
  fields: ExpenseFields,
): Promise<ExpenseRecord> {
  return toRecord(await ctx.expense.create({ data: { adminId, ...fields, createdAt: new Date() }, include }));
}

export async function updateExpense(
  ctx: DbContext,
  id: number,
  fields: Partial<ExpenseFields>,
): Promise<void> {
  await ctx.expense.update({ where: { id }, data: fields });
}

export async function setExpenseStatus(ctx: DbContext, id: number, status: ExpenseStatus): Promise<void> {
  await ctx.expense.update({ where: { id }, data: { status } });
}
