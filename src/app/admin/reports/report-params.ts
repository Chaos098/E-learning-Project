// Bộ lọc của màn thống kê đọc từ URL; dùng chung cho trang, file Excel và file PDF để file xuất đúng bộ lọc đang chọn
// (US-62, US-65, Q-75).
import { firstParam } from "@/lib/params";
import { vnNow } from "@/server/shared/statistics";

export type ReportTab = "finance" | "courses";
export type ReportShow = "both" | "chart" | "table";

export type ReportParams = {
  tab: ReportTab;
  view: "quarter" | "year";
  year: number;
  quarter: number;
  /** Bộ lọc quý của thống kê theo môn; `null`: cả năm. */
  courseQuarter: number | null;
  minStudents: number;
  months: number;
  show: ReportShow;
};

type SearchParams = Record<string, string | string[] | undefined>;

function intIn(value: string | undefined, min: number, max: number, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
}

export function parseReportParams(searchParams: SearchParams, now: Date = new Date()): ReportParams {
  const current = vnNow(now);
  const get = (key: string) => firstParam(searchParams[key]);
  const cq = get("cq");
  return {
    tab: get("tab") === "courses" ? "courses" : "finance",
    view: get("view") === "year" ? "year" : "quarter",
    year: intIn(get("year"), 2000, 2100, current.year),
    quarter: intIn(get("q"), 1, 4, current.quarter),
    courseQuarter: cq === "all" || cq === undefined ? null : intIn(cq, 1, 4, current.quarter),
    minStudents: intIn(get("min"), 1, 10000, 10),
    months: intIn(get("months"), 1, 60, 12),
    show: get("show") === "chart" ? "chart" : get("show") === "table" ? "table" : "both",
  };
}

export function reportQuery(params: ReportParams, overrides: Partial<ReportParams> = {}): string {
  const p = { ...params, ...overrides };
  const query = new URLSearchParams({
    tab: p.tab,
    view: p.view,
    year: String(p.year),
    q: String(p.quarter),
    cq: p.courseQuarter === null ? "all" : String(p.courseQuarter),
    min: String(p.minStudents),
    months: String(p.months),
    show: p.show,
  });
  return query.toString();
}
