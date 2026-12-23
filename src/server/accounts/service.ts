import { hashPassword, verifyPassword } from "@/lib/password";
import type { CreatedUser, NewUser } from "@/server/accounts/dto";
import * as accounts from "@/server/accounts/repository";
import * as classes from "@/server/classes/repository";
import {
  accountNameSchema,
  changePasswordSchema,
  type ChangePasswordInput,
  createAdminSchema,
  type CreateAdminInput,
  createStudentSchema,
  type CreateStudentInput,
  createTeacherSchema,
  type CreateTeacherInput,
  registerSchema,
  type RegisterInput,
  setUserStatusSchema,
  updateSalarySchema,
} from "@/server/accounts/schemas";
import { type Actor, assertRole } from "@/server/auth/roles";
import type { DbContext } from "@/server/data/client";
import { DuplicateKeyError } from "@/server/data/errors";
import { BusinessError, NotFoundError } from "@/server/errors";
import type { UserStatus } from "@/server/shared/enums";

const DUPLICATE_EMAIL = "Email này đã được dùng cho một tài khoản khác.";

/** Kiểm tra email trước để báo lỗi sớm; ràng buộc UNIQUE ở CSDL vẫn chặn trường hợp hai người tạo cùng lúc. */
async function createWithUniqueEmail(user: NewUser, ctx?: DbContext): Promise<CreatedUser> {
  if (await accounts.emailExists(user.email, ctx)) throw new BusinessError(DUPLICATE_EMAIL);
  try {
    return await accounts.createUser(user, ctx);
  } catch (error) {
    if (error instanceof DuplicateKeyError) throw new BusinessError(DUPLICATE_EMAIL);
    throw error;
  }
}

/** US-01: khách tự đăng ký tài khoản học viên — 1 dòng `user` + 1 dòng `student` (BR-02). */
export async function registerStudent(input: RegisterInput): Promise<CreatedUser> {
  const data = registerSchema.parse(input);
  return createWithUniqueEmail({
    email: data.email,
    name: data.name,
    hashedPwd: await hashPassword(data.password),
    role: "STUDENT",
  });
}

/** US-05: Admin tạo tài khoản giảng viên (`user` + `teacher` có hệ số lương). */
export async function createTeacher(
  actor: Actor | null,
  input: CreateTeacherInput,
  ctx?: DbContext,
): Promise<CreatedUser> {
  assertRole(actor, "ADMIN");
  const data = createTeacherSchema.parse(input);
  return createWithUniqueEmail(
    {
      email: data.email,
      name: data.name,
      hashedPwd: await hashPassword(data.password),
      role: "TEACHER",
      salaryCoefficient: data.salaryCoefficient,
    },
    ctx,
  );
}

/** US-63: Admin tạo tài khoản học viên (khi nạp danh sách từ Excel). */
export async function createStudent(
  actor: Actor | null,
  input: CreateStudentInput,
  ctx?: DbContext,
): Promise<CreatedUser> {
  assertRole(actor, "ADMIN");
  const data = createStudentSchema.parse(input);
  return createWithUniqueEmail(
    { email: data.email, name: data.name, hashedPwd: await hashPassword(data.password), role: "STUDENT" },
    ctx,
  );
}

/** US-63: sửa họ tên tài khoản giảng viên / học viên. */
export async function renameUser(
  actor: Actor | null,
  input: { userId: number | string; name: string },
  ctx?: DbContext,
): Promise<void> {
  assertRole(actor, "ADMIN");
  const userId = setUserStatusSchema.shape.userId.parse(input.userId);
  const name = accountNameSchema.parse(input.name);
  if (!(await accounts.userExists(userId, ctx))) throw new NotFoundError("Không tìm thấy tài khoản.");
  await accounts.updateUserName(userId, name, ctx);
}

/** US-05, BR-04: Admin tạo tài khoản Admin khác (`user` + `admin`). */
export async function createAdmin(actor: Actor | null, input: CreateAdminInput): Promise<CreatedUser> {
  assertRole(actor, "ADMIN");
  const data = createAdminSchema.parse(input);
  return createWithUniqueEmail({
    email: data.email,
    name: data.name,
    hashedPwd: await hashPassword(data.password),
    role: "ADMIN",
  });
}

/** US-05: sửa hệ số lương của giảng viên. */
export async function updateSalaryCoefficient(
  actor: Actor | null,
  input: { userId: number | string; salaryCoefficient: string },
  ctx?: DbContext,
): Promise<void> {
  assertRole(actor, "ADMIN");
  const data = updateSalarySchema.parse(input);
  if (!(await accounts.teacherExists(data.userId, ctx)))
    throw new NotFoundError("Không tìm thấy giảng viên.");
  await accounts.updateSalaryCoefficient(data.userId, data.salaryCoefficient, ctx);
}

/** US-05: khoá / mở khoá tài khoản. Admin không tự khoá chính mình. */
export async function setUserStatus(
  actor: Actor | null,
  input: { userId: number | string; status: string },
  ctx?: DbContext,
): Promise<{ id: number; status: UserStatus }> {
  assertRole(actor, "ADMIN");
  const data = setUserStatusSchema.parse(input);
  if (data.userId === actor.id && data.status === "LOCKED") {
    throw new BusinessError("Bạn không thể tự khoá tài khoản của mình.");
  }
  if (!(await accounts.userExists(data.userId, ctx))) throw new NotFoundError("Không tìm thấy tài khoản.");
  // BR-38: giảng viên đang dạy lớp chưa kết thúc thì phải đổi giảng viên cho các lớp đó trước khi khoá.
  if (data.status === "LOCKED") {
    const openClasses = await classes.listOpenClassNamesOfTeacher(data.userId, ctx);
    if (openClasses.length > 0) {
      throw new BusinessError(
        `Giảng viên đang dạy lớp ${openClasses.join(", ")}. Hãy đổi giảng viên cho các lớp này trước khi khoá tài khoản.`,
      );
    }
  }
  return accounts.updateUserStatus(data.userId, data.status, ctx);
}

/** US-04: người dùng (mọi vai trò) sửa tên của chính mình. */
export async function updateMyName(actor: Actor | null, input: { name: string }): Promise<void> {
  assertRole(actor, "ADMIN", "TEACHER", "STUDENT");
  const name = accountNameSchema.parse(input.name);
  await accounts.updateUserName(actor.id, name);
}

/** US-04: đổi mật khẩu phải nhập đúng mật khẩu hiện tại (NFR-01: lưu bản băm). */
export async function changeMyPassword(actor: Actor | null, input: ChangePasswordInput): Promise<void> {
  assertRole(actor, "ADMIN", "TEACHER", "STUDENT");
  const data = changePasswordSchema.parse(input);
  const current = await accounts.findPasswordHash(actor.id);
  if (!current || !(await verifyPassword(data.currentPassword, current))) {
    throw new BusinessError("Mật khẩu hiện tại không đúng.");
  }
  await accounts.updatePasswordHash(actor.id, await hashPassword(data.newPassword));
}
