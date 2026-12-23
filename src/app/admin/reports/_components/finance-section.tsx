import { FinanceChart, LineChart } from "@/components/charts";
import { DataTable, DataTableBody, DataTableHead, Td, Th, Tr } from "@/components/data-table";
import { formatChange, formatVnd } from "@/lib/format";
import type { FinanceReport } from "@/server/reports/dto";
import type { FinanceRow } from "@/server/shared/statistics";

import type { ReportShow } from "../report-params";

function Tile({ label, value, change }: { label: string; value: number; change: number | null }) {
  return (
    <div className="border-line rounded-xl border bg-white p-4" data-testid="kpi">
      <p className="text-subtle text-xs font-semibold">{label}</p>
      <p className="text-ink mt-1 text-xl font-bold">{formatVnd(value)}</p>
      <p className="text-subtle mt-1 text-xs">
        {change === null ? "Kỳ trước bằng 0, không so sánh được" : `${formatChange(change)} so với kỳ trước`}
      </p>
    </div>
  );
}

function FinanceTableRow({ row, strong }: { row: FinanceRow; strong?: boolean }) {
  const cls = strong ? "font-semibold" : undefined;
  return (
    <Tr className={strong ? "bg-neutral-50" : undefined}>
      <Td label="Kỳ" className={cls}>
        {row.label}
      </Td>
      <Td label="Thu từ đơn mới" className="text-right tabular-nums">
        {formatVnd(row.newIncome)}
      </Td>
      <Td label="Thu đơn tháng trước" className="text-right tabular-nums">
        {formatVnd(row.oldIncome)}
      </Td>
      <Td label="Hoàn tiền" className="text-right tabular-nums">
        {formatVnd(row.refunds)}
      </Td>
      <Td label="Thu thuần" className={`text-right tabular-nums ${cls ?? ""}`}>
        {formatVnd(row.netIncome)}
      </Td>
      <Td label="Lương đã trả" className="text-right tabular-nums">
        {formatVnd(row.salary)}
      </Td>
      <Td label="Chi khác" className="text-right tabular-nums">
        {formatVnd(row.expenses)}
      </Td>
      <Td label="Tổng chi" className="text-right tabular-nums">
        {formatVnd(row.totalExpense)}
      </Td>
      <Td label="Lợi nhuận" className={`text-right tabular-nums ${cls ?? ""}`}>
        {formatVnd(row.profit)}
      </Td>
      <Td label="% lợi nhuận so với kỳ trước" className="text-right tabular-nums">
        {formatChange(row.profitChange)}
      </Td>
    </Tr>
  );
}

/** US-60: thu, chi, lợi nhuận theo quý hoặc năm. */
export function FinanceSection({ report, show }: { report: FinanceReport; show: ReportShow }) {
  const months = report.months.map((row) => ({
    label:
      report.view === "year" ? `T${row.key.slice(5).replace(/^0/, "")}` : row.label.replace(/\/\d{4}$/, ""),
    title: row.label,
    income: row.netIncome,
    expense: row.totalExpense,
    profit: row.profit,
  }));
  return (
    <div className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Tile
          label={`Thu thuần ${report.title}`}
          value={report.total.netIncome}
          change={report.total.incomeChange}
        />
        <Tile label="Tổng chi" value={report.total.totalExpense} change={report.total.expenseChange} />
        <Tile label="Lợi nhuận" value={report.total.profit} change={report.total.profitChange} />
      </div>
      {show !== "table" ? (
        <div className="grid gap-6">
          <figure className="border-line rounded-xl border bg-white p-4">
            <figcaption className="text-ink mb-2 text-sm font-semibold">
              Thu – chi và lợi nhuận theo tháng, {report.title}
            </figcaption>
            <FinanceChart
              points={months}
              title={`Thu thuần, tổng chi và lợi nhuận theo tháng, ${report.title}`}
            />
          </figure>
          <figure className="border-line rounded-xl border bg-white p-4">
            <figcaption className="text-ink mb-2 text-sm font-semibold">
              Thu thuần theo tháng, {report.title}
            </figcaption>
            <LineChart
              points={months.map((point) => ({
                label: point.label,
                title: point.title,
                value: point.income,
              }))}
              title={`Thu thuần theo tháng, ${report.title}`}
            />
          </figure>
        </div>
      ) : null}
      {show !== "chart" ? (
        <DataTable aria-label={`Thu chi ${report.title}`}>
          <DataTableHead>
            <Th>Kỳ</Th>
            <Th className="text-right">Thu từ đơn mới</Th>
            <Th className="text-right">Thu đơn tháng trước</Th>
            <Th className="text-right">Hoàn tiền</Th>
            <Th className="text-right">Thu thuần</Th>
            <Th className="text-right">Lương đã trả</Th>
            <Th className="text-right">Chi khác</Th>
            <Th className="text-right">Tổng chi</Th>
            <Th className="text-right">Lợi nhuận</Th>
            <Th className="text-right">% so kỳ trước</Th>
          </DataTableHead>
          <DataTableBody>
            {report.months.map((row) => (
              <FinanceTableRow key={row.key} row={row} />
            ))}
            {report.view === "year"
              ? report.quarters.map((row) => <FinanceTableRow key={row.key} row={row} strong />)
              : null}
            <FinanceTableRow row={report.total} strong />
          </DataTableBody>
        </DataTable>
      ) : null}
      <p className="text-subtle text-xs">
        Thu tính theo ngày thanh toán thành công; &quot;Thu đơn tháng trước&quot; là tiền thu trong tháng của
        đơn tạo ở các tháng trước (chủ yếu là trả phần còn lại); hoàn tiền trừ vào thu. Lương đã trả lấy từ
        bảng lương đã đánh dấu &quot;Đã trả&quot; của tháng. Chi khác chỉ tính khoản chi chưa huỷ.
      </p>
    </div>
  );
}
