import Link from "next/link";

import { formatVnd } from "@/lib/format";
import type { DebtNotice } from "@/server/enrollments/dto";

/** Q-90: thông báo nợ học phí theo từng lớp, dạng mở ra / thu lại. */
export function DebtNoticeBox({ notices }: { notices: DebtNotice[] }) {
  if (notices.length === 0) return null;
  return (
    <details
      className="border-wa-line bg-wa-wash rounded-lg border p-3 text-[13px]"
      data-testid="debt-notice"
    >
      <summary className="text-body cursor-pointer font-semibold">
        ⚠ Bạn còn nợ học phí ({notices.length}) — phải trả đủ trước khi đăng ký lớp mới và trước khi thi cuối
        kỳ
      </summary>
      <ul className="text-body mt-2.5 grid gap-1.5 pl-6">
        {notices.map((notice, index) => (
          <li key={index}>
            Môn {notice.courseName} (lớp {notice.className}) mới đặt cọc {formatVnd(notice.paid)}, còn thiếu{" "}
            <b>{formatVnd(notice.owing)}</b> —{" "}
            <Link href={`/student/orders/${notice.enrollmentId}`} className="underline">
              thanh toán đơn #{notice.enrollmentId}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
