import { ShellFrame, type ShellNavItem } from "@/components/shell-frame";
import { logoutAction } from "@/server/accounts/actions";
import { type Actor, homePathFor } from "@/server/auth/roles";
import type { UserRole } from "@/server/shared/enums";

/** Menu theo vai trò (giao diện demo chuẩn, Q-87). Mục chưa làm sẽ được thêm ở sprint tương ứng. */
const NAV: Record<UserRole, ShellNavItem[]> = {
  ADMIN: [
    { href: "/admin", label: "Tổng quan", icon: "home", exact: true },
    { href: "/admin/users", label: "Tài khoản", icon: "users" },
    { href: "/admin/courses", label: "Môn học", icon: "book" },
    { href: "/admin/classes", label: "Lớp học", icon: "layers" },
    { href: "/admin/requests", label: "Đề xuất", icon: "inbox" },
    { href: "/admin/quiz-feedback", label: "Báo sai sót quiz", icon: "question" },
    { href: "/admin/promotions", label: "Khuyến mãi", icon: "tag" },
    { href: "/admin/vouchers", label: "Voucher", icon: "ticket" },
    { href: "/admin/payments", label: "Giao dịch", icon: "wallet" },
    { href: "/admin/expenses", label: "Khoản chi", icon: "receipt" },
    { href: "/admin/reports", label: "Thống kê", icon: "chart" },
    { href: "/admin/imports", label: "Nạp dữ liệu", icon: "upload" },
    { href: "/admin/salaries", label: "Lương", icon: "wallet" },
  ],
  TEACHER: [
    { href: "/teacher", label: "Lớp của tôi", icon: "book", exact: true },
    { href: "/teacher/questions", label: "Ngân hàng câu hỏi", icon: "question" },
    { href: "/teacher/sessions", label: "Chấm công", icon: "clock" },
    { href: "/teacher/salary", label: "Bảng lương", icon: "wallet" },
  ],
  STUDENT: [
    { href: "/student", label: "Môn học của tôi", icon: "home", exact: true },
    { href: "/student/cart", label: "Giỏ đăng ký", icon: "cart" },
    { href: "/student/orders", label: "Đơn đăng ký", icon: "wallet" },
    { href: "/student/vouchers", label: "Ví voucher", icon: "ticket" },
    { href: "/courses", label: "Danh mục môn học", icon: "book" },
  ],
};

const PORTALS: Record<UserRole, { portal: string; role: string }> = {
  ADMIN: { portal: "Cổng Quản trị", role: "Quản trị viên" },
  TEACHER: { portal: "Cổng Giảng viên", role: "Giảng viên" },
  STUDENT: { portal: "Cổng Học viên", role: "Học viên" },
};

/** Khung trang sau khi đăng nhập (US-03, FR-1.5): menu riêng cho từng vai trò. */
export function AppShell({
  actor,
  cartCount,
  children,
}: {
  actor: Actor;
  cartCount?: number;
  children: React.ReactNode;
}) {
  const info = PORTALS[actor.role];
  return (
    <ShellFrame
      portal={info.portal}
      roleLabel={info.role}
      name={actor.name}
      email={actor.email}
      homeHref={homePathFor(actor.role)}
      nav={NAV[actor.role]}
      cartCount={actor.role === "STUDENT" ? (cartCount ?? 0) : undefined}
      logout={logoutAction}
    >
      {children}
    </ShellFrame>
  );
}

/** Tiêu đề trang kèm nút chính bên phải. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-ink text-xl leading-7 font-bold">{title}</h1>
        {description ? <div className="text-subtle mt-1 text-[13px]">{description}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
