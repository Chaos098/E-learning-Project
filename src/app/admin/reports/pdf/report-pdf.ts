// Dựng file PDF của màn thống kê (US-65): thu chi theo quý / năm và thống kê theo môn.
import { statusLabel } from "@/components/status-badge";
import { formatChange, formatCompactVnd, formatDateTime, formatPercent, formatVnd } from "@/lib/format";
import {
  createReport,
  finishReport,
  groupedChart,
  note,
  type PdfDoc,
  sectionTitle,
  signatures,
  statTiles,
  table,
  thresholdBarChart,
} from "@/lib/pdf";
import type { CourseReport, FinanceReport } from "@/server/reports/dto";
import type { FinanceRow } from "@/server/shared/statistics";

import type { ReportShow } from "../report-params";

const ORG = "Trung tâm đào tạo E-Learning";
/** Cùng bảng màu với biểu đồ trên trang (đã kiểm tra bằng bộ kiểm tra bảng màu). */
const COLORS = { income: "#257de0", expense: "#f47230", profit: "#00b894", flagged: "#ec4647" };

function changeNote(change: number | null): string {
  return change === null ? "Kỳ trước bằng 0, không so sánh được" : `${formatChange(change)} so với kỳ trước`;
}

function financeSection(doc: PdfDoc, report: FinanceReport, show: ReportShow) {
  sectionTitle(doc, `Thu chi ${report.title}`);
  statTiles(doc, [
    {
      label: "Thu thuần",
      value: formatVnd(report.total.netIncome),
      note: changeNote(report.total.incomeChange),
    },
    {
      label: "Tổng chi",
      value: formatVnd(report.total.totalExpense),
      note: changeNote(report.total.expenseChange),
    },
    {
      label: "Lợi nhuận",
      value: formatVnd(report.total.profit),
      note: changeNote(report.total.profitChange),
    },
  ]);
  if (show !== "table") {
    groupedChart(doc, {
      labels: report.months.map((row) => row.label.replace(/^Tháng /, "T").replace(/\/\d{4}$/, "")),
      series: [
        {
          name: "Thu thuần",
          color: COLORS.income,
          kind: "bar",
          values: report.months.map((row) => row.netIncome),
        },
        {
          name: "Tổng chi",
          color: COLORS.expense,
          kind: "bar",
          values: report.months.map((row) => row.totalExpense),
        },
        {
          name: "Lợi nhuận",
          color: COLORS.profit,
          kind: "line",
          values: report.months.map((row) => row.profit),
        },
      ],
      format: formatCompactVnd,
    });
  }
  if (show !== "chart") {
    const rows: FinanceRow[] = [
      ...report.months,
      ...(report.view === "year" ? report.quarters : []),
      report.total,
    ];
    const strong = new Set<number>(
      rows
        .map((row, index) => (row.key.includes("Q") || index === rows.length - 1 ? index : -1))
        .filter((i) => i >= 0),
    );
    table(
      doc,
      [
        { header: "Kỳ", width: 1.2 },
        { header: "Thu từ đơn mới", width: 1.2, align: "right" },
        { header: "Thu đơn tháng trước", width: 1.2, align: "right" },
        { header: "Hoàn tiền", width: 1.1, align: "right" },
        { header: "Thu thuần", width: 1.2, align: "right" },
        { header: "Lương đã trả", width: 1.1, align: "right" },
        { header: "Chi khác", width: 1.1, align: "right" },
        { header: "Tổng chi", width: 1.1, align: "right" },
        { header: "Lợi nhuận", width: 1.2, align: "right" },
        { header: "% LN so kỳ trước", width: 0.9, align: "right" },
      ],
      rows.map((row) => [
        row.label,
        formatVnd(row.newIncome),
        formatVnd(row.oldIncome),
        formatVnd(row.refunds),
        formatVnd(row.netIncome),
        formatVnd(row.salary),
        formatVnd(row.expenses),
        formatVnd(row.totalExpense),
        formatVnd(row.profit),
        formatChange(row.profitChange),
      ]),
      strong,
    );
  }
  note(
    doc,
    "Thu thuần = thu từ đơn mới + thu của đơn tháng trước − hoàn tiền (G-9). Tổng chi = lương đã trả + khoản chi còn hiệu lực. " +
      "Lương đã trả lấy từ bảng lương đã trả của tháng.",
  );
}

function courseSection(doc: PdfDoc, report: CourseReport, show: ReportShow) {
  const { filter } = report;
  sectionTitle(doc, `Thống kê theo môn ${report.periodLabel}`);
  statTiles(doc, [
    {
      label: "Học viên",
      value: String(report.totals.students),
      note: "Học viên khác nhau đã cọc hoặc trả đủ",
    },
    {
      label: "Lượt đăng ký",
      value: String(report.totals.registrations),
      note: "Một học viên học 2 lớp tính 2 lượt",
    },
    {
      label: "Doanh thu thuần",
      value: formatVnd(report.totals.netRevenue),
      note: "Không tính lớp đã huỷ và hoàn tiền",
    },
  ]);
  const active = report.rows.filter((row) => row.courseStatus !== "ARCHIVED");
  if (show !== "table" && active.length > 0) {
    thresholdBarChart(doc, {
      rows: active.map((row) => ({
        label: row.courseName,
        value: row.recentStudents,
        flagged: row.belowThreshold,
      })),
      threshold: filter.minStudents,
      thresholdLabel: `Ngưỡng ${filter.minStudents} HV`,
      color: COLORS.income,
      flagColor: COLORS.flagged,
      legend: {
        normal: `Học viên trong ${filter.months} tháng gần nhất`,
        flagged: "Cân nhắc ngừng (dưới ngưỡng)",
      },
    });
  }
  if (show !== "chart") {
    table(
      doc,
      [
        { header: "Môn học", width: 2.2 },
        { header: "Trạng thái", width: 1 },
        { header: "Học viên", width: 0.8, align: "right" },
        { header: "Lượt ĐK", width: 0.8, align: "right" },
        { header: "Hoàn thành", width: 0.9, align: "right" },
        { header: "Doanh thu thuần", width: 1.4, align: "right" },
        { header: "Lớp mở / huỷ / sắp mở", width: 1.2, align: "center" },
        { header: "Lấp đầy", width: 0.8, align: "right" },
        { header: `HV ${filter.months} tháng`, width: 0.9, align: "right" },
        { header: "Đánh giá", width: 1.2 },
      ],
      report.rows.map((row) => [
        row.courseName,
        statusLabel(row.courseStatus),
        String(row.students),
        String(row.registrations),
        String(row.completed),
        formatVnd(row.netRevenue),
        `${row.classesOpened} / ${row.classesCancelled} / ${row.classesUpcoming}`,
        row.fillRate === null ? "—" : formatPercent(row.fillRate),
        String(row.recentStudents),
        row.belowThreshold ? "Cân nhắc ngừng" : row.courseStatus === "ARCHIVED" ? "Đã ngừng" : "Đạt ngưỡng",
      ]),
    );
  }
  note(
    doc,
    `Số liệu của các lớp khai giảng trong ${report.periodLabel}. "Cân nhắc ngừng": dưới ${filter.minStudents} học viên ` +
      `trong ${filter.months} tháng gần nhất (Q-66).`,
  );
}

/** PDF thu chi theo quý / năm. */
export async function buildFinancePdf(
  report: FinanceReport,
  show: ReportShow,
  author: string,
  now: Date,
): Promise<Buffer> {
  const title = `Báo cáo thu chi ${report.title}`;
  const doc = createReport({
    org: ORG,
    title,
    filters: [report.view === "year" ? `Theo năm ${report.year}` : `Theo quý: ${report.title}`],
    author,
    generatedAt: formatDateTime(now),
    landscape: true,
  });
  financeSection(doc, report, show);
  signatures(doc, [{ role: "Người lập", name: author }, { role: "Người duyệt" }]);
  return finishReport(doc, `${ORG} · ${title}`);
}

/** PDF thống kê theo môn. */
export async function buildCoursePdf(
  report: CourseReport,
  show: ReportShow,
  author: string,
  now: Date,
): Promise<Buffer> {
  const title = `Báo cáo thống kê theo môn ${report.periodLabel}`;
  const doc = createReport({
    org: ORG,
    title,
    filters: [
      `Lớp khai giảng trong ${report.periodLabel}`,
      `Ngưỡng: dưới ${report.filter.minStudents} học viên / ${report.filter.months} tháng`,
    ],
    author,
    generatedAt: formatDateTime(now),
    landscape: true,
  });
  courseSection(doc, report, show);
  signatures(doc, [{ role: "Người lập", name: author }, { role: "Người duyệt" }]);
  return finishReport(doc, `${ORG} · ${title}`);
}
