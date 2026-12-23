import { cn } from "@/lib/utils";

type Tone = "gray" | "blue" | "green" | "red" | "amber" | "violet";

/** Màu nhãn theo `.tag-*` của giao diện demo. */
const TONES: Record<Tone, string> = {
  gray: "bg-neutral-100 text-neutral-600",
  blue: "bg-brand-wash text-brand-text",
  green: "bg-ok-wash text-ok",
  red: "bg-er-wash text-er",
  amber: "bg-wa-wash text-wa",
  violet: "bg-vi-wash text-vi",
};

/** Nhãn trạng thái theo wireframe: xám (nháp, chưa mở), xanh dương (đang diễn ra), xanh lá (hoàn thành), đỏ (huỷ). */
const LABELS: Record<string, { label: string; tone: Tone }> = {
  // user.status
  ACTIVE: { label: "Hoạt động", tone: "green" },
  LOCKED: { label: "Đã khoá", tone: "red" },
  // course.course_status
  DRAFT: { label: "Nháp", tone: "gray" },
  PUBLISHED: { label: "Đang mở", tone: "blue" },
  ARCHIVED: { label: "Ngừng", tone: "red" },
  // classes.status
  UPCOMING: { label: "Nhận đăng ký", tone: "blue" },
  ONGOING: { label: "Đang học", tone: "green" },
  FINISHED: { label: "Đã kết thúc", tone: "gray" },
  CANCELLED: { label: "Đã huỷ", tone: "red" },
  // exam.status
  DISABLED: { label: "Chưa mở", tone: "gray" },
  SCHEDULED: { label: "Đã lên lịch", tone: "amber" },
  OPEN: { label: "Đang mở", tone: "blue" },
  CLOSED: { label: "Đã đóng", tone: "green" },
  // enrollment.status, student_courses_detail.status
  PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "gray" },
  DEPOSITED: { label: "Đã đặt cọc", tone: "amber" },
  PAID: { label: "Đã trả đủ", tone: "green" },
  PENDING: { label: "Chờ thanh toán", tone: "amber" },
  STUDYING: { label: "Đang học", tone: "blue" },
  COMPLETED: { label: "Đã hoàn thành", tone: "green" },
  // student_voucher.status
  AVAILABLE: { label: "Chưa dùng", tone: "blue" },
  USED: { label: "Đã dùng", tone: "green" },
  // voucher (tính từ hạn dùng, không lưu)
  VALID: { label: "Còn hiệu lực", tone: "blue" },
  EXPIRED: { label: "Hết hạn", tone: "gray" },
  // expense.status
  VOID: { label: "Đã huỷ", tone: "red" },
  // import_log.status, payment.status
  SUCCEEDED: { label: "Thành công", tone: "green" },
  FAILED: { label: "Thất bại", tone: "red" },
  // questions.status
  HIDDEN: { label: "Đã ẩn", tone: "gray" },
  // answer.status, quiz_result.status
  IN_PROGRESS: { label: "Đang làm", tone: "blue" },
  SUBMITTED: { label: "Chờ chấm", tone: "amber" },
  GRADED: { label: "Đã chấm", tone: "green" },
  // Trạng thái đề thi tính theo giờ (G-11)
  UNSCHEDULED: { label: "Chưa có lịch", tone: "gray" },
  // salary.status
  APPROVED: { label: "Đã duyệt", tone: "blue" },
  // class_decline_request.status, quiz_feedback.status (PENDING dùng nhãn chung)
  REJECTED: { label: "Đã từ chối", tone: "red" },
  RESOLVED: { label: "Đã xử lý", tone: "green" },
  WAITING: { label: "Đang chờ", tone: "amber" },
};

export function statusLabel(status: string): string {
  return LABELS[status]?.label ?? status;
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const item = LABELS[status] ?? { label: status, tone: "gray" as Tone };
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONES[item.tone],
        className,
      )}
    >
      {item.label}
    </span>
  );
}
