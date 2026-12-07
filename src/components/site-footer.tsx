import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/site-header";
import { checkDatabase } from "@/server/system/service";

const fl = "block py-[3px] text-[13px] leading-relaxed text-[#c7d0dd] hover:text-white hover:underline";

/** Chân trang công khai, chứa luôn phần Liên hệ (giao diện demo chuẩn, Q-87). */
export async function SiteFooter() {
  const database = await checkDatabase();
  return (
    <footer id="contact" className="bg-ink px-4 pt-8 pb-5 text-white md:px-20 md:pt-10 md:pb-6">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.6fr]">
        <div>
          <div className="mb-3">
            <Logo dark />
          </div>
          <p className={fl}>
            Trung tâm đào tạo trực tuyến theo lớp: học theo chương, làm quiz, thi cuối kỳ và theo dõi tiến độ
            trên một nền tảng.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-bold text-white">Khám phá</h4>
          <Link href="/courses" className={fl}>
            Tất cả môn học
          </Link>
          <Link href="/#steps" className={fl}>
            Cách đăng ký học
          </Link>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-bold text-white">Hỗ trợ</h4>
          <Link href="/#policy" className={fl}>
            Học phí, đặt cọc và hoàn tiền
          </Link>
          <Link href="/#business" className={fl}>
            E-Learning Business
          </Link>
          <Link href="/#teach" className={fl}>
            Giảng dạy trên E-Learning
          </Link>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-bold text-white">Liên hệ</h4>
          <p className="flex items-start gap-2 py-[3px] text-[13px] text-[#c7d0dd]">
            <MapPin className="text-brand mt-[3px] size-4 flex-none" aria-hidden />
            227 Nguyễn Văn Cừ, Quận 5, TP. Hồ Chí Minh
          </p>
          <p className="flex items-start gap-2 py-[3px] text-[13px] text-[#c7d0dd]">
            <Phone className="text-brand mt-[3px] size-4 flex-none" aria-hidden />
            028 3838 0000 · 08:00 – 20:00, thứ 2 – thứ 7
          </p>
          <p className="flex items-start gap-2 py-[3px] text-[13px] text-[#c7d0dd]">
            <Mail className="text-brand mt-[3px] size-4 flex-none" aria-hidden />
            hotro@elearning.vn
          </p>
        </div>
      </div>
      <div className="text-faint mt-7 flex flex-wrap justify-between gap-3 border-t border-[#22395c] pt-4 text-xs">
        <span>© 2026 E-Learning · Trung tâm đào tạo. Đồ án môn Công nghệ phần mềm.</span>
        <span>
          Hệ thống:{" "}
          <span data-testid="app-status" className="text-[#8be0b0]">
            Đang chạy
          </span>{" "}
          · Cơ sở dữ liệu:{" "}
          <span data-testid="db-status" className={database.ok ? "text-[#8be0b0]" : "text-[#ff9b94]"}>
            {database.ok ? "Đã kết nối" : "Chưa kết nối"}
          </span>
        </span>
      </div>
    </footer>
  );
}
