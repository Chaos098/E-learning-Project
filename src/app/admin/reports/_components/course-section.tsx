import { ActionForm } from "@/components/action-form";
import { ShareBar, ThresholdBarChart } from "@/components/charts";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { SubmitButton } from "@/components/submit-button";
import { formatPercent, formatVnd } from "@/lib/format";
import { archiveCourseAction } from "@/server/courses/actions";
import type { CourseReport } from "@/server/reports/dto";

import type { ReportShow } from "../report-params";

/** US-61: số liệu theo môn, nhãn "Cân nhắc ngừng", chuyển môn sang Ngừng. */
export function CourseSection({ report, show }: { report: CourseReport; show: ReportShow }) {
  const { filter } = report;
  const flagged = report.rows.filter((row) => row.belowThreshold).length;
  return (
    <div className="grid gap-6">
      <p className="text-body text-sm">
        Lớp khai giảng trong <b>{report.periodLabel}</b> · {report.totals.students} học viên ·{" "}
        {report.totals.registrations} lượt đăng ký · doanh thu thuần {formatVnd(report.totals.netRevenue)} ·{" "}
        <b>{flagged}</b> môn dưới ngưỡng {filter.minStudents} học viên trong {filter.months} tháng gần nhất.
      </p>
      {show !== "table" ? (
        <div className="grid gap-6">
          <figure className="border-line rounded-xl border bg-white p-4">
            <figcaption className="text-ink mb-2 text-sm font-semibold">
              Học viên trong {filter.months} tháng gần nhất, so với ngưỡng
            </figcaption>
            <ThresholdBarChart
              rows={report.rows
                .filter((row) => row.courseStatus !== "ARCHIVED")
                .map((row) => ({
                  label: row.courseName,
                  value: row.recentStudents,
                  flagged: row.belowThreshold,
                }))}
              threshold={filter.minStudents}
              valueLabel={`Học viên trong ${filter.months} tháng`}
              title={`Học viên theo môn trong ${filter.months} tháng gần nhất, vạch ngưỡng ${filter.minStudents}`}
            />
          </figure>
          <figure className="border-line rounded-xl border bg-white p-4">
            <figcaption className="text-ink mb-2 text-sm font-semibold">
              Cơ cấu doanh thu thuần theo môn, {report.periodLabel}
            </figcaption>
            <ShareBar
              items={report.rows.map((row) => ({
                key: row.courseId,
                label: row.courseName,
                value: row.netRevenue,
              }))}
              title={`Cơ cấu doanh thu thuần theo môn, ${report.periodLabel}`}
            />
          </figure>
        </div>
      ) : null}
      {show !== "chart" ? (
        <DataTable aria-label={`Thống kê theo môn ${report.periodLabel}`}>
          <DataTableHead>
            <Th>Môn học</Th>
            <Th className="text-right">Học viên</Th>
            <Th className="text-right">Lượt đăng ký</Th>
            <Th className="text-right">Đã hoàn thành</Th>
            <Th className="text-right">Doanh thu thuần</Th>
            <Th className="text-right">Lớp mở / huỷ / sắp mở</Th>
            <Th className="text-right">Lấp đầy</Th>
            <Th className="text-right">HV {filter.months} tháng</Th>
            <Th>Đánh giá</Th>
          </DataTableHead>
          <DataTableBody>
            {report.rows.length === 0 ? (
              <EmptyRow colSpan={9}>Chưa có môn học.</EmptyRow>
            ) : (
              report.rows.map((row) => (
                <Tr key={row.courseId} data-testid="course-stat">
                  <Td label="Môn học">
                    <span className="font-medium">{row.courseName}</span>
                    {row.courseStatus !== "PUBLISHED" ? (
                      <StatusBadge status={row.courseStatus} className="ml-2" />
                    ) : null}
                  </Td>
                  <Td label="Học viên" className="text-right tabular-nums">
                    {row.students}
                  </Td>
                  <Td label="Lượt đăng ký" className="text-right tabular-nums">
                    {row.registrations}
                  </Td>
                  <Td label="Đã hoàn thành" className="text-right tabular-nums">
                    {row.completed}
                  </Td>
                  <Td label="Doanh thu thuần" className="text-right tabular-nums">
                    {formatVnd(row.netRevenue)}
                  </Td>
                  <Td label="Lớp mở / huỷ / sắp mở" className="text-right tabular-nums">
                    {row.classesOpened} / {row.classesCancelled} / {row.classesUpcoming}
                  </Td>
                  <Td label="Lấp đầy" className="text-right tabular-nums">
                    {row.fillRate === null ? "—" : formatPercent(row.fillRate)}
                  </Td>
                  <Td label={`HV ${filter.months} tháng`} className="text-right tabular-nums">
                    {row.recentStudents}
                  </Td>
                  <Td label="Đánh giá">
                    {row.belowThreshold ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-wa-wash text-wa rounded-full px-2.5 py-0.5 text-xs font-semibold">
                          ⚠ Cân nhắc ngừng
                        </span>
                        <ActionForm
                          action={archiveCourseAction.bind(null, row.courseId)}
                          confirmMessage={`Chuyển môn "${row.courseName}" sang Ngừng? Lớp đang học vẫn học tiếp, môn không nhận đăng ký mới.`}
                        >
                          <SubmitButton size="sm" variant="outline">
                            Chuyển sang Ngừng
                          </SubmitButton>
                        </ActionForm>
                      </div>
                    ) : row.courseStatus === "ARCHIVED" ? (
                      <span className="text-subtle text-xs">Đã ngừng</span>
                    ) : (
                      <span className="text-subtle text-xs">Đạt ngưỡng</span>
                    )}
                  </Td>
                </Tr>
              ))
            )}
          </DataTableBody>
        </DataTable>
      ) : null}
      <p className="text-subtle text-xs">
        Học viên: số học viên khác nhau đã cọc hoặc trả đủ (không tính đơn huỷ, lớp bị huỷ đã hoàn tiền).
        Doanh thu thuần: đơn trả đủ tính học phí sau giảm, đơn mới cọc tính tiền cọc. Lấp đầy: số chỗ đã có
        học viên trên tổng chỗ của các lớp không bị huỷ.
      </p>
    </div>
  );
}
