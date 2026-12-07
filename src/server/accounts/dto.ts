// Đối tượng dữ liệu (DTO) của phân hệ tài khoản: dữ liệu đi qua ranh giới giữa các lớp.
import type { UserRole, UserStatus } from "@/server/shared/enums";

/** Một tài khoản đọc theo id (Admin sửa / nạp Excel). */
export type AccountRecord = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  salaryCoefficient: number | null;
};

/** Tài khoản vừa tạo. */
export type CreatedUser = { id: number; email: string; name: string; role: UserRole };

/** Một dòng trong danh sách tài khoản của Admin (US-05). */
export type UserListItem = {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  dateCreated: Date;
  /** Hệ số lương, chỉ có ở giảng viên. */
  salaryCoefficient: number | null;
};

/** Thông tin đăng nhập: chỉ lớp nghiệp vụ dùng để kiểm tra mật khẩu, không trả lên giao diện. */
export type UserCredentials = {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  hashedPwd: string;
};

/** Người dùng đọc lại theo phiên đăng nhập. */
export type UserIdentity = { id: number; email: string; name: string; role: UserRole; status: UserStatus };

export type UserListFilter = { role?: UserRole; q?: string };

/** Tài khoản cần tạo; mật khẩu đã băm ở lớp nghiệp vụ. */
export type NewUser = {
  email: string;
  name: string;
  hashedPwd: string;
  role: UserRole;
  /** Hệ số lương, bắt buộc khi `role = TEACHER`. */
  salaryCoefficient?: number;
};
