import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { SubmitButton } from "@/components/submit-button";
import { formatDateTime, toDateTimeInputValue } from "@/lib/format";
import { idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import {
  adjustAttendanceAction,
  setClassScheduleAction,
  setSessionCancelledAction,
} from "@/server/salary/actions";
import { adminClassSchedule } from "@/server/salary/queries";

import { AdjustAttendanceForm } from "../../../_components/adjust-attendance-form";
import { ScheduleForm } from "./schedule-form";

export const metadata: Metadata = { title: "Lịch học và chấm công" };

const time = (date: Date) =>
  new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

/** US-45, Q-95: lịch học của lớp (sinh buổi học), buổi nghỉ, chấm công từng buổi và Admin sửa chấm công. */
export default async function ClassSchedulePage({ params }: PageProps<"/admin/classes/[id]/schedule">) {
  const actor = await requireActor("ADMIN");
  const id = idParam((await params).id);
  if (!id) notFound();
  const schedule = await adminClassSchedule(actor, id).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const path = `/admin/classes/${id}/schedule`;
  const now = new Date();
  const editable = schedule.status === "UPCOMING" || schedule.status === "ONGOING";
  return (
    <>
      <nav aria-label="Đường dẫn" className="mb-2 text-sm text-neutral-500">
        <Link href={`/admin/classes/${id}`} className="hover:underline">
          Lớp {schedule.className}
        </Link>{" "}
        / <span className="text-neutral-800">Lịch học và chấm công</span>
      </nav>
      <PageHeader
        title={`Lịch học lớp ${schedule.className}`}
        description={`${schedule.sessions.length} buổi · đã dạy ${Math.floor(schedule.totalMinutes / 60)} giờ ${schedule.totalMinutes % 60} phút (tính theo chấm công)`}
      />
      {editable ? (
        <section className="border-line max-w-xl rounded-xl border bg-white p-4">
          <h2 className="mb-2 font-semibold">Đặt lịch học</h2>
          <p className="text-subtle mb-3 text-xs">
            Sinh buổi học từ ngày khai giảng (hoặc từ ngày mai nếu lớp đang học) tới ngày kết thúc. Đặt lại
            lịch chỉ thay các buổi chưa chấm công.
          </p>
          <ScheduleForm action={setClassScheduleAction.bind(null, id)} />
        </section>
      ) : null}
      <DataTable aria-label="Buổi học">
        <DataTableHead>
          <Th>Buổi</Th>
          <Th>Giảng viên</Th>
          <Th>Vào ca</Th>
          <Th>Ra ca</Th>
          <Th>Phút dạy</Th>
          <Th>Thao tác</Th>
        </DataTableHead>
        <DataTableBody>
          {schedule.sessions.length === 0 ? <EmptyRow colSpan={6}>Lớp chưa có lịch học.</EmptyRow> : null}
          {schedule.sessions.map((session) => (
            <Tr key={session.id} data-testid="class-session">
              <Td label="Buổi">
                {formatDateTime(session.startsAt)} – {time(session.endsAt)}
                {session.status === "CANCELLED" ? <span className="text-er ml-1 text-xs">(nghỉ)</span> : null}
              </Td>
              <Td label="Giảng viên">{session.teacherName}</Td>
              <Td label="Vào ca">{session.checkInAt ? formatDateTime(session.checkInAt) : "—"}</Td>
              <Td label="Ra ca">
                {session.checkOutAt ? formatDateTime(session.checkOutAt) : "—"}
                {session.flagged ? (
                  <span className="text-er block text-xs">Quên ra ca — tạm tính tới giờ kết thúc</span>
                ) : null}
                {session.adjustReason ? (
                  <span className="text-subtle block text-xs">Đã sửa: {session.adjustReason}</span>
                ) : null}
              </Td>
              <Td label="Phút dạy">{session.minutes}</Td>
              <Td label="Thao tác">
                <div className="grid gap-1">
                  {session.checkInAt ? null : (
                    <ActionForm
                      action={setSessionCancelledAction.bind(
                        null,
                        id,
                        session.id,
                        session.status !== "CANCELLED",
                      )}
                    >
                      <SubmitButton variant="outline" size="sm">
                        {session.status === "CANCELLED" ? "Học lại" : "Cho nghỉ"}
                      </SubmitButton>
                    </ActionForm>
                  )}
                  {session.status === "SCHEDULED" && session.startsAt.getTime() < now.getTime() ? (
                    <details>
                      <summary className="text-brand-text cursor-pointer text-xs font-semibold">
                        Sửa chấm công
                      </summary>
                      <AdjustAttendanceForm
                        action={adjustAttendanceAction.bind(null, path, session.id)}
                        checkInAt={toDateTimeInputValue(session.checkInAt)}
                        checkOutAt={toDateTimeInputValue(session.checkOutAt)}
                      />
                    </details>
                  ) : null}
                </div>
              </Td>
            </Tr>
          ))}
        </DataTableBody>
      </DataTable>
    </>
  );
}
