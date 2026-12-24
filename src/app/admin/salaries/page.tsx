import type { Metadata } from "next";
import Link from "next/link";

import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { SubmitButton } from "@/components/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { formatDate, formatDateTime, formatVnd, todayDate } from "@/lib/format";
import { firstParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import {
  advanceSalaryAction,
  calculateSalariesAction,
  createSalaryConfigAction,
} from "@/server/salary/actions";
import { adminSalaryOverview } from "@/server/salary/queries";

import { SalaryConfigForm } from "./config-form";

export const metadata: Metadata = { title: "Lương giảng viên" };

const SALARY_LABEL: Record<string, string> = { DRAFT: "Nháp", APPROVED: "Đã duyệt", PAID: "Đã trả" };

function hours(minutes: number): string {
  return `${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
}

/**
 * US-45: tính lương tháng = hệ số × giờ dạy (theo chấm công) × lương theo giờ; US-46: duyệt, đánh dấu đã trả.
 * Buổi quên "Ra ca" được liệt kê để Admin xem lại (G-13).
 */
export default async function SalariesPage({ searchParams }: PageProps<"/admin/salaries">) {
  const actor = await requireActor("ADMIN");
  const requested = firstParam((await searchParams).month);
  const month =
    requested && /^\d{4}-(0[1-9]|1[0-2])$/.test(requested)
      ? requested
      : todayDate().toISOString().slice(0, 7);
  const view = await adminSalaryOverview(actor, month);
  return (
    <>
      <PageHeader
        title="Lương giảng viên"
        description="Lương tháng = hệ số lương × số giờ dạy theo chấm công × lương theo giờ (làm tròn xuống). Đi muộn, về sớm bị trừ phút; vào sớm, về muộn không được cộng."
        actions={
          <a
            href={`/admin/exports/salaries?month=${month}`}
            className={buttonVariants({ variant: "outline" })}
          >
            Xuất Excel
          </a>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="grid content-start gap-3" aria-labelledby="salary-month">
          <form method="get" className="flex flex-wrap items-end gap-3" aria-label="Chọn tháng">
            <label className="grid gap-1 text-xs font-semibold">
              Tháng
              <input
                type="month"
                name="month"
                defaultValue={month}
                className="border-line h-9 rounded-md border bg-white px-2 text-sm"
              />
            </label>
            <button type="submit" className={buttonVariants({ variant: "outline" })}>
              Xem
            </button>
          </form>
          <h2 id="salary-month" className="font-semibold">
            Bảng lương tháng {month.slice(5)}/{month.slice(0, 4)} ·{" "}
            {view.hourlyRate === null
              ? "chưa có mức lương theo giờ"
              : `lương theo giờ ${formatVnd(view.hourlyRate)}`}
          </h2>
          <ActionForm action={calculateSalariesAction.bind(null, month)}>
            <SubmitButton disabled={view.hourlyRate === null}>Tính lương tháng này</SubmitButton>
          </ActionForm>
          <DataTable aria-label="Bảng lương">
            <DataTableHead>
              <Th>Giảng viên</Th>
              <Th className="text-right">Hệ số</Th>
              <Th>Giờ dạy</Th>
              <Th className="text-right">Lương</Th>
              <Th>Trạng thái</Th>
              <Th />
            </DataTableHead>
            <DataTableBody>
              {view.salaries.length === 0 ? (
                <EmptyRow colSpan={6}>Chưa tính lương tháng này.</EmptyRow>
              ) : null}
              {view.salaries.map((row) => (
                <Tr key={row.id} data-testid="salary-row">
                  <Td label="Giảng viên">
                    {row.teacherName}
                    <span className="text-subtle block text-xs">{row.teacherEmail}</span>
                  </Td>
                  <Td label="Hệ số" className="text-right tabular-nums">
                    {row.salaryCoefficient}
                  </Td>
                  <Td label="Giờ dạy">{hours(row.totalMinutes)}</Td>
                  <Td label="Lương" className="text-right font-semibold tabular-nums">
                    {formatVnd(row.totalAmount)}
                  </Td>
                  <Td label="Trạng thái">
                    <span className="font-semibold">{SALARY_LABEL[row.status]}</span>
                  </Td>
                  <Td label="Thao tác">
                    {row.status !== "PAID" ? (
                      <ActionForm action={advanceSalaryAction.bind(null, row.id)}>
                        <SubmitButton size="sm" variant="outline">
                          {row.status === "DRAFT" ? "Duyệt" : "Đánh dấu đã trả"}
                        </SubmitButton>
                      </ActionForm>
                    ) : (
                      <span className="text-subtle text-xs">Đã trả</span>
                    )}
                  </Td>
                </Tr>
              ))}
            </DataTableBody>
          </DataTable>
          <p className="text-sm font-semibold">Tổng lương tháng: {formatVnd(view.total)}</p>
          {view.flaggedSessions.length > 0 ? (
            <div
              className="border-er-line bg-er-wash rounded-lg border p-3 text-sm"
              data-testid="flagged-sessions"
            >
              <p className="mb-1 font-semibold">
                Buổi quên &quot;Ra ca&quot; (đang tạm tính tới giờ kết thúc) — hãy xem lại:
              </p>
              <ul className="grid gap-1">
                {view.flaggedSessions.map((session) => (
                  <li key={session.id}>
                    {formatDateTime(session.startsAt)} · {session.teacherName} · lớp{" "}
                    <Link
                      href={`/admin/classes/${session.classId}/schedule`}
                      className="text-brand-text font-semibold"
                    >
                      {session.className}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
        <aside className="border-line grid h-fit gap-3 rounded-xl border bg-white p-4">
          <h2 className="font-semibold">Mức lương theo giờ</h2>
          <ul className="grid gap-1 text-sm">
            {view.configs.length === 0 ? <li className="text-subtle">Chưa có mức lương nào.</li> : null}
            {view.configs.map((config) => (
              <li key={config.id}>
                Từ {formatDate(config.effectiveFrom)}: <b>{formatVnd(config.hourlyRate)}</b> / giờ
                <span className="text-subtle block text-xs">{config.adminName}</span>
              </li>
            ))}
          </ul>
          <SalaryConfigForm action={createSalaryConfigAction} />
        </aside>
      </div>
    </>
  );
}
