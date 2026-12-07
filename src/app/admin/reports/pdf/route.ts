import { toDateInputValue, todayDate } from "@/lib/format";
import { pdfResponse } from "@/lib/pdf";
import { getActor } from "@/server/auth/session";
import { ForbiddenError } from "@/server/errors";
import { courseReport, financeReport } from "@/server/reports/queries";

import { parseReportParams } from "../report-params";
import { buildCoursePdf, buildFinancePdf } from "./report-pdf";

/** US-65: xuất PDF báo cáo thống kê đang xem, đúng bộ lọc và cách hiển thị (biểu đồ / bảng / cả hai). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const params = parseReportParams(Object.fromEntries(url.searchParams.entries()));
  const actor = await getActor();
  const now = new Date();
  const stamp = toDateInputValue(todayDate());
  try {
    if (params.tab === "courses") {
      const report = await courseReport(actor, {
        year: params.year,
        quarter: params.courseQuarter,
        minStudents: params.minStudents,
        months: params.months,
      });
      // courseReport đã kiểm tra quyền Admin nên `actor` khác null.
      const data = await buildCoursePdf(report, params.show, actor!.name, now);
      return pdfResponse(data, `thong-ke-theo-mon-${params.year}-${stamp}.pdf`);
    }
    const report = await financeReport(actor, {
      view: params.view,
      year: params.year,
      quarter: params.quarter,
    });
    const data = await buildFinancePdf(report, params.show, actor!.name, now);
    const period = params.view === "quarter" ? `-q${params.quarter}` : "";
    return pdfResponse(data, `thu-chi-${params.year}${period}-${stamp}.pdf`);
  } catch (error) {
    if (error instanceof ForbiddenError) return new Response("Chỉ Admin được xuất báo cáo.", { status: 403 });
    throw error;
  }
}
