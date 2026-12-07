import type { Metadata } from "next";

import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { SubmitButton } from "@/components/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { PrintButton } from "@/components/print-button";
import { formatDate, formatVnd, parseDateInput, toDateInputValue, todayDate } from "@/lib/format";
import { enumParam, firstParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { createExpenseAction, voidExpenseAction } from "@/server/expenses/actions";
import { adminListExpenses } from "@/server/expenses/queries";
import { EXPENSE_CATEGORIES } from "@/server/expenses/schemas";

import { ExpenseForm } from "./expense-form";

export const metadata: Metadata = { title: "Khoản chi" };

/** US-59: ghi, xem, huỷ khoản chi khác ngoài lương; lọc theo ngày và trạng thái; xuất Excel đúng bộ lọc. */
export default async function ExpensesPage({ searchParams }: PageProps<"/admin/expenses">) {
  const actor = await requireActor("ADMIN");
  const sp = await searchParams;
  const fromText = firstParam(sp.from) ?? "";
  const toText = firstParam(sp.to) ?? "";
  const status = enumParam(sp.status, ["ACTIVE", "VOID"] as const) ?? null;
  const expenses = await adminListExpenses(actor, {
    from: parseDateInput(fromText),
    to: parseDateInput(toText),
    status,
  });
  const total = expenses
    .filter((item) => item.status === "ACTIVE")
    .reduce((acc, item) => acc + item.amount, 0);
  const query = new URLSearchParams({ from: fromText, to: toText, status: status ?? "" }).toString();
  return (
    <>
      <PageHeader
        title="Khoản chi khác"
        description="Chi phí ngoài lương (mặt bằng, quảng cáo, phần mềm…). Nhập sai thì huỷ, không xoá; khoản đã huỷ không tính vào thống kê."
        actions={
          <>
            <a href={`/admin/exports/expenses?${query}`} className={buttonVariants({ variant: "outline" })}>
              Xuất Excel
            </a>
            <PrintButton />
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="grid content-start gap-3">
          <form method="get" className="flex flex-wrap items-end gap-3" aria-label="Lọc khoản chi">
            <label className="grid gap-1 text-xs font-semibold">
              Từ ngày
              <input
                type="date"
                name="from"
                defaultValue={fromText}
                className="border-line h-9 rounded-md border bg-white px-2 text-sm"
              />
            </label>
            <label className="grid gap-1 text-xs font-semibold">
              Đến ngày
              <input
                type="date"
                name="to"
                defaultValue={toText}
                className="border-line h-9 rounded-md border bg-white px-2 text-sm"
              />
            </label>
            <label className="grid gap-1 text-xs font-semibold">
              Trạng thái
              <select
                name="status"
                defaultValue={status ?? ""}
                className="border-line h-9 rounded-md border bg-white px-2 text-sm"
              >
                <option value="">Tất cả</option>
                <option value="ACTIVE">Còn hiệu lực</option>
                <option value="VOID">Đã huỷ</option>
              </select>
            </label>
            <button type="submit" className={buttonVariants({ size: "sm" })}>
              Lọc
            </button>
          </form>
          <p className="text-body text-sm">
            {expenses.length} khoản · tổng còn hiệu lực <b>{formatVnd(total)}</b>
          </p>
          <DataTable aria-label="Khoản chi">
            <DataTableHead>
              <Th>Ngày</Th>
              <Th>Loại chi</Th>
              <Th className="text-right">Số tiền</Th>
              <Th>Ghi chú</Th>
              <Th>Người nhập</Th>
              <Th>Trạng thái</Th>
            </DataTableHead>
            <DataTableBody>
              {expenses.length === 0 ? (
                <EmptyRow colSpan={6}>Chưa có khoản chi nào.</EmptyRow>
              ) : (
                expenses.map((item) => (
                  <Tr key={item.id} data-testid="expense-row">
                    <Td label="Ngày">{formatDate(item.expenseDate)}</Td>
                    <Td label="Loại chi">{item.category}</Td>
                    <Td label="Số tiền" className="text-right tabular-nums">
                      {formatVnd(item.amount)}
                    </Td>
                    <Td label="Ghi chú">{item.note ?? "—"}</Td>
                    <Td label="Người nhập">{item.adminName}</Td>
                    <Td label="Trạng thái">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={item.status === "VOID" ? "VOID" : "ACTIVE"} />
                        {item.status === "ACTIVE" ? (
                          <ActionForm
                            action={voidExpenseAction.bind(null, item.id)}
                            confirmMessage="Huỷ khoản chi này? Khoản đã huỷ không tính vào thống kê."
                          >
                            <SubmitButton size="sm" variant="ghost">
                              Huỷ
                            </SubmitButton>
                          </ActionForm>
                        ) : null}
                      </div>
                    </Td>
                  </Tr>
                ))
              )}
            </DataTableBody>
          </DataTable>
        </section>
        <aside className="border-line h-fit rounded-xl border bg-white p-4">
          <h2 className="mb-3 font-semibold">Ghi khoản chi</h2>
          <ExpenseForm
            action={createExpenseAction}
            categories={EXPENSE_CATEGORIES}
            today={toDateInputValue(todayDate())}
          />
          <p className="text-subtle mt-3 text-xs">
            Nhiều khoản cùng lúc: dùng mục Nạp dữ liệu → &quot;Khoản chi&quot;.
          </p>
        </aside>
      </div>
    </>
  );
}
