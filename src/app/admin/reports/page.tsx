import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { requireActor } from "@/server/auth/session";
import { courseReport, financeReport } from "@/server/reports/queries";
import { quarterLabel } from "@/server/shared/statistics";

import { CourseSection } from "./_components/course-section";
import { FinanceSection } from "./_components/finance-section";
import { parseReportParams, type ReportParams, reportQuery } from "./report-params";

export const metadata: Metadata = { title: "Thống kê" };

const selectClass = "border-line h-9 rounded-md border bg-white px-2 text-sm";

function Segmented({
  items,
  label,
}: {
  items: { href: string; text: string; active: boolean }[];
  label: string;
}) {
  return (
    <nav aria-label={label} className="border-line inline-flex rounded-lg border bg-white p-0.5">
      {items.map((item) => (
        <Link
          key={item.text}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-semibold",
            item.active ? "bg-brand-wash text-brand-text" : "text-subtle hover:text-ink",
          )}
        >
          {item.text}
        </Link>
      ))}
    </nav>
  );
}

function Filters({ params }: { params: ReportParams }) {
  const years = Array.from({ length: 5 }, (_, index) => params.year + 1 - index);
  return (
    <form method="get" className="flex flex-wrap items-end gap-3" aria-label="Bộ lọc thống kê">
      <input type="hidden" name="tab" value={params.tab} />
      <input type="hidden" name="show" value={params.show} />
      {params.tab === "finance" ? (
        <>
          <label className="grid gap-1 text-xs font-semibold">
            Xem theo
            <select name="view" defaultValue={params.view} className={selectClass}>
              <option value="quarter">Quý (3 tháng)</option>
              <option value="year">Năm (12 tháng, 4 quý)</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Năm
            <select name="year" defaultValue={params.year} className={selectClass}>
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Quý
            <select name="q" defaultValue={params.quarter} className={selectClass}>
              {[1, 2, 3, 4].map((q) => (
                <option key={q} value={q}>
                  {quarterLabel(params.year, q).replace(/\/\d{4}$/, "")}
                </option>
              ))}
            </select>
          </label>
          <input type="hidden" name="cq" value={params.courseQuarter ?? "all"} />
          <input type="hidden" name="min" value={params.minStudents} />
          <input type="hidden" name="months" value={params.months} />
        </>
      ) : (
        <>
          <label className="grid gap-1 text-xs font-semibold">
            Năm khai giảng
            <select name="year" defaultValue={params.year} className={selectClass}>
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Quý
            <select name="cq" defaultValue={params.courseQuarter ?? "all"} className={selectClass}>
              <option value="all">Cả năm</option>
              {[1, 2, 3, 4].map((q) => (
                <option key={q} value={q}>
                  {quarterLabel(params.year, q).replace(/\/\d{4}$/, "")}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Ngưỡng: dưới (học viên)
            <input
              type="number"
              name="min"
              min={1}
              defaultValue={params.minStudents}
              className={cn(selectClass, "w-24")}
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            trong (tháng gần nhất)
            <input
              type="number"
              name="months"
              min={1}
              max={60}
              defaultValue={params.months}
              className={cn(selectClass, "w-24")}
            />
          </label>
          <input type="hidden" name="view" value={params.view} />
          <input type="hidden" name="q" value={params.quarter} />
        </>
      )}
      <button type="submit" className={buttonVariants({ size: "sm" })}>
        Xem
      </button>
    </form>
  );
}

/** US-60, US-61: thống kê thu chi theo quý / năm và theo môn; xuất Excel, PDF đúng bộ lọc (US-62, US-65). */
export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const actor = await requireActor("ADMIN");
  const params = parseReportParams(await searchParams);
  const query = reportQuery(params);
  const finance =
    params.tab === "finance"
      ? await financeReport(actor, { view: params.view, year: params.year, quarter: params.quarter })
      : null;
  const courses =
    params.tab === "courses"
      ? await courseReport(actor, {
          year: params.year,
          quarter: params.courseQuarter,
          minStudents: params.minStudents,
          months: params.months,
        })
      : null;

  return (
    <>
      <PageHeader
        title="Thống kê"
        description="Thu tính theo ngày thanh toán; số liệu tự tính lại từ dữ liệu gốc, không sửa trực tiếp được (G-10)."
        actions={
          <>
            <a href={`/admin/exports/report?${query}`} className={buttonVariants({ variant: "outline" })}>
              Xuất Excel
            </a>
            <a href={`/admin/reports/pdf?${query}`} className={buttonVariants({ variant: "outline" })}>
              Xuất PDF
            </a>
          </>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Loại thống kê"
          items={[
            {
              href: `?${reportQuery(params, { tab: "finance" })}`,
              text: "Thu chi",
              active: params.tab === "finance",
            },
            {
              href: `?${reportQuery(params, { tab: "courses" })}`,
              text: "Theo môn",
              active: params.tab === "courses",
            },
          ]}
        />
        <Segmented
          label="Cách hiển thị"
          items={[
            {
              href: `?${reportQuery(params, { show: "chart" })}`,
              text: "Biểu đồ",
              active: params.show === "chart",
            },
            {
              href: `?${reportQuery(params, { show: "table" })}`,
              text: "Bảng",
              active: params.show === "table",
            },
            {
              href: `?${reportQuery(params, { show: "both" })}`,
              text: "Cả hai",
              active: params.show === "both",
            },
          ]}
        />
      </div>
      <Filters params={params} />
      {finance ? <FinanceSection report={finance} show={params.show} /> : null}
      {courses ? <CourseSection report={courses} show={params.show} /> : null}
    </>
  );
}
