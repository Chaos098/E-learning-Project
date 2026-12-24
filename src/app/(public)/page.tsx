import { BookOpen, ChartColumn, ChevronRight, Layers, Search, User } from "lucide-react";
import Link from "next/link";

import { CourseCard } from "@/components/course-card";
import { buttonVariants } from "@/components/ui/button";
import { formatDate, todayDate } from "@/lib/format";
import { publicStats, publicUpcomingClasses } from "@/server/classes/queries";
import { listPublishedCourses } from "@/server/courses/queries";

// Trang đọc CSDL nên luôn render theo từng request.
export const dynamic = "force-dynamic";

const STEPS = [
  ["Chọn lớp", "Xem chi tiết môn học, cho một hoặc nhiều lớp còn chỗ vào giỏ đăng ký."],
  ["Tạo đơn đăng ký", "Hệ thống kiểm tra lớp còn nhận, còn chỗ và bạn không còn nợ học phí."],
  ["Thanh toán", "Trả đủ để được giảm giá và thi cuối kỳ, hoặc đặt cọc trước để vào học."],
  ["Học và thi", "Học theo chương, làm quiz, thi cuối kỳ và xem điểm sau khi công bố."],
] as const;

function Metric({
  title,
  value,
  note,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  note: string;
  icon: typeof BookOpen;
}) {
  return (
    <div className="border-line rounded-lg border bg-white p-4">
      <div className="text-subtle flex justify-between gap-2 text-xs">
        <span>{title}</span>
        <span className="bg-brand-wash text-brand-text inline-flex size-8 items-center justify-center rounded-lg">
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <div className="text-ink mt-1 text-2xl leading-[30px] font-bold">{value}</div>
      <div className="text-subtle mt-1 text-xs">{note}</div>
    </div>
  );
}

/** Trang chủ công khai theo giao diện demo chuẩn (Q-87). */
export default async function HomePage() {
  const [catalog, upcoming, stats] = await Promise.all([
    listPublishedCourses({ page: 1 }),
    publicUpcomingClasses(3),
    publicStats(),
  ]);
  const serverNow = new Date().toISOString();

  return (
    <main className="flex-1">
      <section className="bg-brand-gradient grid grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 py-10 text-white md:px-20 md:py-[72px] lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="grid gap-5">
          <span className="w-fit rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
            {upcoming[0] ? `Khai giảng ${formatDate(upcoming[0].startDate)}` : "Học trực tuyến theo lớp"}
          </span>
          <h1 className="text-[28px] leading-9 font-bold text-white md:text-4xl md:leading-[44px]">
            Học trực tuyến theo lớp, có giảng viên đồng hành
          </h1>
          <p className="max-w-2xl">
            Chọn môn học, đăng ký một hoặc nhiều lớp trong cùng một đơn, đặt cọc hoặc trả đủ học phí, học theo
            chương, làm quiz và thi cuối kỳ ngay trên trình duyệt.
          </p>
          <form
            action="/courses"
            className="shadow-float flex max-w-[560px] items-center gap-2 rounded-lg bg-white py-1.5 pr-1.5 pl-3.5"
          >
            <Search className="size-4 text-neutral-500" aria-hidden />
            <input
              name="q"
              placeholder="Tìm môn học theo tên, ví dụ “Python”"
              aria-label="Tìm môn học"
              className="text-body h-9 min-w-0 flex-1 outline-none"
            />
            <button type="submit" className={buttonVariants()}>
              Tìm kiếm
            </button>
          </form>
        </div>
        <div className="text-body shadow-float grid grid-cols-[minmax(0,1fr)] gap-3 rounded-xl bg-white p-5">
          <h2 className="text-ink text-base font-bold">Lớp sắp khai giảng</h2>
          {upcoming.length === 0 ? (
            <p className="text-subtle text-sm">Hiện chưa có lớp nào nhận đăng ký.</p>
          ) : (
            upcoming.map((item) => (
              <Link
                key={item.id}
                href={`/courses/${item.course.id}`}
                className="border-line hover:border-brand hover:bg-brand-soft flex items-center gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-ink truncate font-bold">
                    {item.name} · {item.course.name}
                  </div>
                  <div className="text-subtle text-xs">
                    GV {item.teacherName} · {formatDate(item.startDate)}
                  </div>
                </div>
                <span
                  className={`inline-flex min-h-6 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${item.seatsLeft <= 0 ? "bg-er-wash text-er" : item.seatsLeft <= 5 ? "bg-wa-wash text-wa" : "bg-brand-wash text-brand-text"}`}
                >
                  {item.seatsLeft > 0 ? `Còn ${item.seatsLeft} / ${item.maxStudents} chỗ` : "Hết chỗ"}
                </span>
              </Link>
            ))
          )}
        </div>
      </section>

      <section className="px-4 pt-6 md:px-20 md:pt-10">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Metric
            title="Môn học đang mở"
            value={stats.publishedCourses}
            note={`Cập nhật ${formatDate(todayDate())}`}
            icon={BookOpen}
          />
          <Metric
            title="Lớp nhận đăng ký"
            value={stats.openClasses}
            note="Còn chỗ để đăng ký"
            icon={Layers}
          />
          <Metric title="Giảng viên" value={stats.teachers} note="Có kinh nghiệm giảng dạy" icon={User} />
          <Metric
            title="Học viên"
            value={stats.students.toLocaleString("vi-VN")}
            note="Đã và đang học"
            icon={ChartColumn}
          />
        </div>
      </section>

      <section className="grid gap-5 px-4 py-6 md:px-20 md:py-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-ink text-xl font-bold">Môn học nổi bật</h2>
          <Link href="/courses" className={buttonVariants({ variant: "ghost" })}>
            Xem tất cả môn học <ChevronRight className="size-4" aria-hidden />
          </Link>
        </div>
        {catalog.courses.length === 0 ? (
          <p className="text-subtle">Chưa có môn học nào được mở.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {catalog.courses.slice(0, 4).map((course) => (
              <li key={course.id}>
                <CourseCard course={course} serverNow={serverNow} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="steps" className="grid gap-5 bg-white px-4 py-6 md:px-20 md:py-10">
        <h2 className="text-ink text-xl font-bold">Đăng ký học trong 4 bước</h2>
        <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, text], index) => (
            <li key={title} className="border-brand-line bg-brand-soft grid gap-2 rounded-lg border p-4">
              <span className="bg-brand inline-flex size-8 items-center justify-center rounded-full font-bold text-white">
                {index + 1}
              </span>
              <b className="text-ink">{title}</b>
              <span className="text-subtle text-xs">{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-4 px-4 py-6 md:grid-cols-3 md:px-20 md:py-10">
        <div id="policy" className="border-line rounded-lg border bg-white p-4">
          <h2 className="text-ink mb-2 text-base font-bold">Học phí, đặt cọc và hoàn tiền</h2>
          <p className="text-subtle text-[13px]">
            Trả đủ để được khuyến mãi và được thi cuối kỳ; đặt cọc để vào học trước. Lớp không đủ sĩ số tại
            ngày khai giảng sẽ bị huỷ và hoàn đúng số tiền bạn đã trả.
          </p>
        </div>
        <div id="business" className="border-line rounded-lg border bg-white p-4">
          <h2 className="text-ink mb-2 text-base font-bold">E-Learning Business</h2>
          <p className="text-subtle text-[13px]">
            Đào tạo theo lớp riêng cho doanh nghiệp. Liên hệ trung tâm qua thông tin ở cuối trang để được tư
            vấn.
          </p>
        </div>
        <div id="teach" className="border-line rounded-lg border bg-white p-4">
          <h2 className="text-ink mb-2 text-base font-bold">Giảng dạy trên E-Learning</h2>
          <p className="text-subtle text-[13px]">
            Gửi hồ sơ giảng viên tới hotro@elearning.vn. Trung tâm sẽ liên hệ và tạo tài khoản giảng viên cho
            bạn.
          </p>
        </div>
      </section>
    </main>
  );
}
