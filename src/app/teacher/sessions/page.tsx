import type { Metadata } from "next";

import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/app-shell";
import { SubmitButton } from "@/components/submit-button";
import { formatDateTime } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import type { TeacherSession } from "@/server/salary/dto";
import { checkInAction, checkOutAction } from "@/server/salary/actions";
import { teacherSessions } from "@/server/salary/queries";

export const metadata: Metadata = { title: "Chấm công" };

const time = (date: Date) =>
  new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

function SessionCard({ session }: { session: TeacherSession }) {
  return (
    <li
      className="border-line grid gap-2 rounded-lg border bg-white p-3 text-sm"
      data-testid="teacher-session"
    >
      <p className="font-semibold">
        {formatDateTime(session.startsAt)} – {time(session.endsAt)} · Lớp {session.className}
      </p>
      <p className="text-subtle text-xs">{session.courseName}</p>
      <p>
        Vào ca: {session.checkInAt ? formatDateTime(session.checkInAt) : "—"} · Ra ca:{" "}
        {session.checkOutAt ? formatDateTime(session.checkOutAt) : "—"}
        {session.checkOutAt ? ` · tính ${session.minutes} phút` : ""}
      </p>
      <div className="flex gap-2">
        {session.canCheckIn ? (
          <ActionForm action={checkInAction.bind(null, session.id)}>
            <SubmitButton size="sm">Vào ca</SubmitButton>
          </ActionForm>
        ) : null}
        {session.canCheckOut ? (
          <ActionForm action={checkOutAction.bind(null, session.id)}>
            <SubmitButton size="sm" variant="outline">
              Ra ca
            </SubmitButton>
          </ActionForm>
        ) : null}
      </div>
    </li>
  );
}

/** Q-95 (b): giảng viên tự chấm công — "Vào ca" từ 15 phút trước giờ bắt đầu, "Ra ca" khi dạy xong (giờ server). */
export default async function TeacherSessionsPage() {
  const actor = await requireActor("TEACHER");
  const view = await teacherSessions(actor);
  return (
    <>
      <PageHeader
        title="Chấm công"
        description="Bấm Vào ca từ 15 phút trước giờ bắt đầu và Ra ca khi dạy xong. Giờ dạy chỉ tính trong khung giờ của lịch: đi muộn, về sớm bị trừ; vào sớm, về muộn không được cộng."
      />
      {view.open.length > 0 ? (
        <section className="grid gap-2" aria-labelledby="open-sessions">
          <h2 id="open-sessions" className="font-semibold">
            Ca chưa ra
          </h2>
          <ul className="grid gap-2">
            {view.open.map((session) => (
              <SessionCard key={session.id} session={session} />
            ))}
          </ul>
        </section>
      ) : null}
      <section className="grid gap-2" aria-labelledby="today-sessions">
        <h2 id="today-sessions" className="font-semibold">
          Hôm nay
        </h2>
        {view.today.length === 0 ? <p className="text-subtle text-sm">Hôm nay không có ca dạy.</p> : null}
        <ul className="grid gap-2">
          {view.today.map((session) => (
            <SessionCard key={session.id} session={session} />
          ))}
        </ul>
      </section>
      <section className="grid gap-2" aria-labelledby="upcoming-sessions">
        <h2 id="upcoming-sessions" className="font-semibold">
          7 ngày tới
        </h2>
        {view.upcoming.length === 0 ? <p className="text-subtle text-sm">Không có ca dạy.</p> : null}
        <ul className="grid gap-2">
          {view.upcoming.map((session) => (
            <SessionCard key={session.id} session={session} />
          ))}
        </ul>
      </section>
    </>
  );
}
