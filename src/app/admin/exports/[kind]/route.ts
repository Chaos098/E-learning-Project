import { statusLabel } from "@/components/status-badge";
import { buildWorkbook, defineSheet, type ExcelSheet, excelResponse } from "@/lib/excel";
import { parseDateInput, toDateInputValue, todayDate } from "@/lib/format";
import { enumParam, idParam } from "@/lib/params";
import { ROLE_LABELS } from "@/server/auth/roles";
import { getActor } from "@/server/auth/session";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import {
  exportClasses,
  exportClassScores,
  exportCourses,
  exportExpenses,
  exportPayments,
  exportPromotions,
  exportQuestions,
  exportSalaries,
  exportUsers,
  exportVoucherGrants,
  exportVouchers,
} from "@/server/exports/queries";
import { QUESTION_OPTION_HEADERS } from "@/server/imports/schemas";
import { courseReport, financeReport } from "@/server/reports/queries";
import { CLASS_STATUSES, COURSE_STATUSES, EXPENSE_STATUSES, USER_ROLES } from "@/server/shared/enums";
import { describeVoucher, PROMOTION_PHASE_LABELS } from "@/server/shared/pricing";

import { parseReportParams } from "../../reports/report-params";
import { scoreSheets } from "../score-sheets";

const PAYMENT_TYPE_LABELS: Record<string, string> = {
  DEPOSIT: "Đặt cọc",
  REMAINDER: "Trả phần còn lại",
  FULL: "Trả đủ",
  REFUND: "Hoàn tiền",
};

const SALARY_STATUS_LABELS: Record<string, string> = { DRAFT: "Nháp", APPROVED: "Đã duyệt", PAID: "Đã trả" };

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

type Built = { sheets: ExcelSheet[]; fileName: string; title: string };

async function build(kind: string, url: URL): Promise<Built | null> {
  const actor = await getActor();
  const p = Object.fromEntries(url.searchParams.entries());
  const stamp = toDateInputValue(todayDate());
  switch (kind) {
    case "users": {
      const role = enumParam(p.role, USER_ROLES);
      const rows = await exportUsers(actor, { role, q: p.q || undefined });
      return {
        title: "Tài khoản",
        fileName: `tai-khoan-${stamp}.xlsx`,
        sheets: [
          defineSheet(
            "Tài khoản",
            [
              { header: "Mã tài khoản", type: "int", value: (r) => r.id },
              { header: "Họ tên", width: 28, value: (r) => r.name },
              { header: "Email", width: 32, value: (r) => r.email },
              { header: "Vai trò", value: (r) => ROLE_LABELS[r.role] },
              { header: "Trạng thái", value: (r) => statusLabel(r.status) },
              { header: "Hệ số lương", value: (r) => r.salaryCoefficient },
              { header: "Ngày tạo", type: "datetime", width: 18, value: (r) => r.dateCreated },
            ],
            rows,
          ),
        ],
      };
    }
    case "courses": {
      const status = enumParam(p.status, COURSE_STATUSES);
      const rows = await exportCourses(actor, { q: p.q || undefined, status });
      const lessons = rows.flatMap((course) =>
        course.sections.flatMap((section) =>
          (section.lessons.length ? section.lessons : [null]).map((lesson) => ({ course, section, lesson })),
        ),
      );
      return {
        title: "Môn học",
        fileName: `mon-hoc-${stamp}.xlsx`,
        sheets: [
          defineSheet(
            "Môn học",
            [
              { header: "Mã môn", type: "int", value: (r) => r.id },
              { header: "Tên môn", width: 32, value: (r) => r.name },
              { header: "Mô tả", width: 40, value: (r) => r.description },
              { header: "Trạng thái", value: (r) => statusLabel(r.status) },
              { header: "Số chương", type: "int", value: (r) => r.sections.length },
              { header: "Số lớp", type: "int", value: (r) => r.classCount },
              { header: "Ngày tạo", type: "datetime", width: 18, value: (r) => r.dateCreated },
              { header: "Ngày ngừng", type: "date", value: (r) => r.dateEnd },
            ],
            rows,
          ),
          defineSheet(
            "Chương - bài học",
            [
              { header: "Mã môn", type: "int", value: (r) => r.course.id },
              { header: "Tên môn", width: 28, value: (r) => r.course.name },
              { header: "Mã chương", type: "int", value: (r) => r.section.id },
              { header: "Thứ tự chương", type: "int", value: (r) => r.section.orderNo },
              { header: "Tên chương", width: 28, value: (r) => r.section.name },
              { header: "Mã bài", type: "int", value: (r) => r.lesson?.id ?? null },
              { header: "Tên bài học", width: 32, value: (r) => r.lesson?.title ?? null },
              { header: "Mô tả", width: 32, value: (r) => r.lesson?.description ?? null },
              { header: "Video", width: 30, value: (r) => r.lesson?.videoUrl ?? null },
              { header: "Nội dung", width: 40, value: (r) => r.lesson?.content ?? null },
            ],
            lessons,
          ),
        ],
      };
    }
    case "classes": {
      const status = enumParam(p.status, CLASS_STATUSES);
      const rows = await exportClasses(actor, { status, courseId: idParam(p.courseId) ?? undefined });
      return {
        title: "Lớp học",
        fileName: `lop-hoc-${stamp}.xlsx`,
        sheets: [
          defineSheet(
            "Lớp học",
            [
              { header: "Mã lớp", type: "int", value: (r) => r.id },
              { header: "Tên lớp", value: (r) => r.name },
              { header: "Mã môn", type: "int", value: (r) => r.course.id },
              { header: "Môn học", width: 28, value: (r) => r.course.name },
              { header: "Giảng viên", width: 24, value: (r) => r.teacherName },
              { header: "Email giảng viên", width: 30, value: (r) => r.teacherEmail },
              { header: "Học phí", type: "money", width: 16, value: (r) => r.tuitionFee },
              { header: "Tiền cọc", type: "money", width: 16, value: (r) => r.depositAmount },
              { header: "Sĩ số tối thiểu", type: "int", value: (r) => r.minStudents },
              { header: "Sĩ số tối đa", type: "int", value: (r) => r.maxStudents },
              { header: "Đã đăng ký", type: "int", value: (r) => r.studentCount },
              { header: "Ngày khai giảng", type: "date", value: (r) => r.startDate },
              { header: "Ngày kết thúc", type: "date", value: (r) => r.endDate },
              { header: "Trạng thái", value: (r) => statusLabel(r.status) },
            ],
            rows,
          ),
        ],
      };
    }
    case "promotions": {
      const rows = await exportPromotions(actor);
      return {
        title: "Khuyến mãi",
        fileName: `khuyen-mai-${stamp}.xlsx`,
        sheets: [
          defineSheet(
            "Khuyến mãi",
            [
              { header: "Mã chương trình", type: "int", value: (r) => r.id },
              { header: "Tên chương trình", width: 30, value: (r) => r.name },
              { header: "Mô tả", width: 36, value: (r) => r.description },
              { header: "Hình thức", value: (r) => (r.discountType === "PERCENT" ? "Phần trăm" : "Số tiền") },
              { header: "Mức giảm", type: "int", value: (r) => r.discountValue },
              { header: "Giảm tối đa", type: "money", width: 16, value: (r) => r.maxDiscount },
              { header: "Bắt đầu", type: "datetime", width: 18, value: (r) => r.startAt },
              { header: "Kết thúc", type: "datetime", width: 18, value: (r) => r.endAt },
              { header: "Mã các môn", width: 16, value: (r) => r.courseIds.join(", ") },
              { header: "Môn học", width: 40, value: (r) => r.courseNames.join(", ") },
              { header: "Giai đoạn", value: (r) => PROMOTION_PHASE_LABELS[r.phase] },
              { header: "Lớp đã dùng", type: "int", value: (r) => r.usageCount },
            ],
            rows,
          ),
        ],
      };
    }
    case "vouchers": {
      const rows = await exportVouchers(actor);
      return {
        title: "Voucher",
        fileName: `voucher-${stamp}.xlsx`,
        sheets: [
          defineSheet(
            "Voucher",
            [
              { header: "Mã voucher", width: 18, value: (r) => r.code },
              { header: "Tên voucher", width: 30, value: (r) => r.name },
              { header: "Loại", value: (r) => (r.scope === "ORDER" ? "Hoá đơn" : "Môn học") },
              { header: "Hình thức", value: (r) => (r.discountType === "PERCENT" ? "Phần trăm" : "Số tiền") },
              { header: "Mức giảm", type: "int", value: (r) => r.discountValue },
              { header: "Giảm tối đa", type: "money", width: 16, value: (r) => r.maxDiscount },
              { header: "Đơn tối thiểu", type: "money", width: 16, value: (r) => r.minOrderValue },
              { header: "Mã các môn", width: 16, value: (r) => r.courses.map((c) => c.id).join(", ") },
              { header: "Mô tả mức giảm", width: 50, value: (r) => describeVoucher(r) },
              { header: "Dùng từ", type: "datetime", width: 18, value: (r) => r.validFrom },
              { header: "Hạn dùng", type: "datetime", width: 18, value: (r) => r.validTo },
              { header: "Đã tặng", type: "int", value: (r) => r.grantedCount },
              { header: "Đã dùng", type: "int", value: (r) => r.usedCount },
              { header: "Trạng thái", value: (r) => (r.status === "CANCELLED" ? "Đã huỷ" : "Hoạt động") },
            ],
            rows,
          ),
          defineSheet(
            "Danh sách tặng",
            [
              { header: "Mã voucher", width: 18, value: (r) => r.code },
              { header: "Email học viên", width: 32, value: (r) => r.studentEmail },
              { header: "Họ tên", width: 26, value: (r) => r.studentName },
              { header: "Ngày tặng", type: "datetime", width: 18, value: (r) => r.grantedAt },
              { header: "Trạng thái", value: (r) => statusLabel(r.status) },
            ],
            await exportVoucherGrants(actor),
          ),
        ],
      };
    }
    case "expenses": {
      const rows = await exportExpenses(actor, {
        from: parseDateInput(p.from ?? ""),
        to: parseDateInput(p.to ?? ""),
        status: enumParam(p.status, EXPENSE_STATUSES) ?? null,
      });
      return {
        title: "Khoản chi",
        fileName: `khoan-chi-${stamp}.xlsx`,
        sheets: [
          defineSheet(
            "Khoản chi",
            [
              { header: "Mã khoản chi", type: "int", value: (r) => r.id },
              { header: "Ngày chi", type: "date", value: (r) => r.expenseDate },
              { header: "Loại chi", width: 20, value: (r) => r.category },
              { header: "Số tiền", type: "money", width: 16, value: (r) => r.amount },
              { header: "Ghi chú", width: 36, value: (r) => r.note },
              { header: "Trạng thái", value: (r) => (r.status === "VOID" ? "Đã huỷ" : "Còn hiệu lực") },
              { header: "Người nhập", width: 22, value: (r) => r.adminName },
            ],
            rows,
          ),
        ],
      };
    }
    case "questions": {
      const rows = await exportQuestions(actor, idParam(p.courseId) ?? undefined);
      return {
        title: "Ngân hàng câu hỏi",
        fileName: `cau-hoi-${stamp}.xlsx`,
        sheets: [
          defineSheet(
            "Câu hỏi",
            [
              { header: "Mã câu hỏi", type: "int", value: (r) => r.id },
              { header: "Mã môn", type: "int", value: (r) => r.courseId },
              { header: "Môn học", width: 28, value: (r) => r.courseName },
              { header: "Email giảng viên", width: 30, value: (r) => r.teacherEmail },
              { header: "Loại", value: (r) => (r.type === "SINGLE" ? "Trắc nghiệm" : "Tự luận") },
              { header: "Nội dung", width: 50, value: (r) => r.description },
              ...QUESTION_OPTION_HEADERS.map((header, index) => ({
                header,
                width: 24,
                value: (r: (typeof rows)[number]) => r.options[index]?.content ?? null,
              })),
              {
                header: "Đáp án đúng",
                type: "int",
                value: (r) => {
                  const right = r.options.findIndex((option) => option.isCorrect);
                  return right < 0 ? null : right + 1;
                },
              },
              { header: "Trạng thái", value: (r) => statusLabel(r.status) },
              { header: "Số bài làm", type: "int", value: (r) => r.usedInAnswers },
            ],
            rows,
          ),
        ],
      };
    }
    case "scores": {
      const classId = idParam(p.classId);
      if (!classId) return null;
      const scores = await exportClassScores(actor, classId);
      return {
        title: `Điểm lớp ${scores.className}`,
        fileName: `diem-${scores.className}-${stamp}.xlsx`,
        sheets: scoreSheets(scores),
      };
    }
    case "salaries": {
      const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(p.month ?? "") ? p.month! : stamp.slice(0, 7);
      const { salaries, configs } = await exportSalaries(actor, month);
      return {
        title: `Bảng lương ${month}`,
        fileName: `bang-luong-${month}-${stamp}.xlsx`,
        sheets: [
          defineSheet(
            `Bảng lương ${month}`,
            [
              { header: "Giảng viên", width: 26, value: (r) => r.teacherName },
              { header: "Email", width: 30, value: (r) => r.teacherEmail },
              { header: "Hệ số lương", value: (r) => r.salaryCoefficient },
              { header: "Số phút dạy", type: "int", value: (r) => r.totalMinutes },
              { header: "Lương theo giờ", type: "money", width: 16, value: (r) => r.hourlyRate },
              { header: "Tổng lương", type: "money", width: 18, value: (r) => r.totalAmount },
              { header: "Trạng thái", value: (r) => SALARY_STATUS_LABELS[r.status] },
            ],
            salaries,
          ),
          defineSheet(
            "Tham số lương",
            [
              { header: "Ngày hiệu lực", type: "date", value: (r) => r.effectiveFrom },
              { header: "Lương theo giờ", type: "money", width: 16, value: (r) => r.hourlyRate },
              { header: "Người nhập", width: 24, value: (r) => r.adminName },
            ],
            configs,
          ),
        ],
      };
    }
    case "payments": {
      const from = parseDateInput(p.from ?? "");
      const to = parseDateInput(p.to ?? "");
      const rows = await exportPayments(actor, {
        // Ngày lọc hiểu theo giờ Việt Nam: từ 00:00 ngày `from` tới hết ngày `to`.
        from: from ? new Date(from.getTime() - VN_OFFSET_MS) : null,
        to: to ? new Date(to.getTime() + DAY_MS - VN_OFFSET_MS) : null,
      });
      return {
        title: "Giao dịch",
        fileName: `giao-dich-${stamp}.xlsx`,
        sheets: [
          defineSheet(
            "Giao dịch",
            [
              { header: "Mã giao dịch", type: "int", value: (r) => r.id },
              { header: "Đơn", type: "int", value: (r) => r.enrollmentId },
              { header: "Học viên", width: 24, value: (r) => r.studentName },
              { header: "Email", width: 30, value: (r) => r.studentEmail },
              { header: "Loại", value: (r) => PAYMENT_TYPE_LABELS[r.paymentType] ?? r.paymentType },
              {
                header: "Số tiền",
                type: "money",
                width: 16,
                value: (r) => (r.paymentType === "REFUND" ? -r.amount : r.amount),
              },
              { header: "Cách trả", value: (r) => (r.method === "SIMULATED" ? "Giả lập" : "Stripe") },
              { header: "Trạng thái", value: (r) => statusLabel(r.status) },
              { header: "Thời điểm", type: "datetime", width: 18, value: (r) => r.paidAt },
              { header: "Mã tham chiếu", width: 30, value: (r) => r.transactionCode },
            ],
            rows,
          ),
        ],
      };
    }
    case "report": {
      const params = parseReportParams(p);
      const finance = await financeReport(actor, {
        view: params.view,
        year: params.year,
        quarter: params.quarter,
      });
      const courses = await courseReport(actor, {
        year: params.year,
        quarter: params.courseQuarter,
        minStudents: params.minStudents,
        months: params.months,
      });
      const financeRows = [
        ...finance.months,
        ...(finance.view === "year" ? finance.quarters : []),
        finance.total,
      ];
      return {
        title: `Thống kê ${finance.title}`,
        fileName: `thong-ke-${params.year}${params.view === "quarter" ? `-q${params.quarter}` : ""}-${stamp}.xlsx`,
        sheets: [
          defineSheet(
            `Thu chi ${finance.title}`,
            [
              { header: "Kỳ", width: 16, value: (r) => r.label },
              { header: "Thu từ đơn mới", type: "money", width: 18, value: (r) => r.newIncome },
              { header: "Thu đơn tháng trước", type: "money", width: 18, value: (r) => r.oldIncome },
              { header: "Hoàn tiền", type: "money", width: 16, value: (r) => r.refunds },
              { header: "Thu thuần", type: "money", width: 18, value: (r) => r.netIncome },
              { header: "Lương đã trả", type: "money", width: 16, value: (r) => r.salary },
              { header: "Chi khác", type: "money", width: 16, value: (r) => r.expenses },
              { header: "Tổng chi", type: "money", width: 16, value: (r) => r.totalExpense },
              { header: "Lợi nhuận", type: "money", width: 18, value: (r) => r.profit },
              { header: "% lợi nhuận so kỳ trước", type: "percent", width: 14, value: (r) => r.profitChange },
            ],
            financeRows,
          ),
          defineSheet(
            `Theo môn ${courses.periodLabel}`,
            [
              { header: "Môn học", width: 30, value: (r) => r.courseName },
              { header: "Trạng thái môn", value: (r) => statusLabel(r.courseStatus) },
              { header: "Học viên", type: "int", value: (r) => r.students },
              { header: "Lượt đăng ký", type: "int", value: (r) => r.registrations },
              { header: "Đã hoàn thành", type: "int", value: (r) => r.completed },
              { header: "Doanh thu thuần", type: "money", width: 18, value: (r) => r.netRevenue },
              { header: "Lớp đã mở", type: "int", value: (r) => r.classesOpened },
              { header: "Lớp bị huỷ", type: "int", value: (r) => r.classesCancelled },
              { header: "Lớp sắp mở", type: "int", value: (r) => r.classesUpcoming },
              { header: "Tỉ lệ lấp đầy", type: "percent", value: (r) => r.fillRate },
              { header: `HV ${params.months} tháng gần nhất`, type: "int", value: (r) => r.recentStudents },
              {
                header: "Đánh giá",
                width: 18,
                value: (r) =>
                  r.belowThreshold
                    ? "Cân nhắc ngừng"
                    : r.courseStatus === "ARCHIVED"
                      ? "Đã ngừng"
                      : "Đạt ngưỡng",
              },
            ],
            courses.rows,
          ),
        ],
      };
    }
    default:
      return null;
  }
}

/** US-62: xuất Excel các bảng của Admin và các bảng thống kê, đúng bộ lọc đang chọn (Q-71, Q-73, Q-77). */
export async function GET(request: Request, ctx: RouteContext<"/admin/exports/[kind]">) {
  const { kind } = await ctx.params;
  try {
    const built = await build(kind, new URL(request.url));
    if (!built) return new Response("Không có loại dữ liệu này.", { status: 404 });
    const actor = await getActor();
    const data = await buildWorkbook(built.sheets, {
      title: built.title,
      author: actor?.name ?? "E-Learning",
    });
    return excelResponse(data, built.fileName);
  } catch (error) {
    if (error instanceof ForbiddenError) return new Response("Chỉ Admin được xuất dữ liệu.", { status: 403 });
    if (error instanceof NotFoundError) return new Response(error.message, { status: 404 });
    throw error;
  }
}
