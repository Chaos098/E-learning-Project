// Lớp truy cập dữ liệu của phân hệ tài khoản: bảng `user`, `admin`, `teacher`, `student`.
import { Prisma } from "@/generated/prisma/client";
import type {
  CreatedUser,
  NewUser,
  UserCredentials,
  UserIdentity,
  UserListFilter,
  UserListItem,
} from "@/server/accounts/dto";
import { conn } from "@/server/data/client";
import { translateErrors } from "@/server/data/errors";
import type { PageRequest } from "@/server/shared/paging";
import type { UserRole, UserStatus } from "@/server/shared/enums";

const createdUserSelect = { id: true, email: true, name: true, role: true } as const;

export async function findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
  return conn().user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, role: true, status: true, hashedPwd: true },
  });
}

export async function findIdentityById(id: number): Promise<UserIdentity | null> {
  return conn().user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, role: true, status: true },
  });
}

/** Email đã có chưa, không phân biệt hoa / thường (BR-39). */
export async function emailExists(email: string): Promise<boolean> {
  return (await conn().user.count({ where: { email: { equals: email.trim(), mode: "insensitive" } } })) > 0;
}

/**
 * Tạo một dòng `user` và đúng một dòng ở bảng con theo vai trò, trong cùng một lệnh ghi (BR-02).
 * Email trùng thì ném DuplicateKeyError.
 */
export async function createUser(user: NewUser): Promise<CreatedUser> {
  const child =
    user.role === "ADMIN"
      ? { admin: { create: {} } }
      : user.role === "TEACHER"
        ? { teacher: { create: { salaryCoefficient: new Prisma.Decimal(user.salaryCoefficient ?? 1) } } }
        : { student: { create: {} } };
  return translateErrors(() =>
    conn().user.create({
      data: {
        email: user.email.trim().toLowerCase(),
        name: user.name,
        hashedPwd: user.hashedPwd,
        role: user.role,
        ...child,
      },
      select: createdUserSelect,
    }),
  );
}

export async function teacherExists(userId: number): Promise<boolean> {
  return (await conn().teacher.count({ where: { userId } })) > 0;
}

export async function updateSalaryCoefficient(userId: number, coefficient: number): Promise<void> {
  await conn().teacher.update({
    where: { userId },
    data: { salaryCoefficient: new Prisma.Decimal(coefficient) },
  });
}

export async function userExists(id: number): Promise<boolean> {
  return (await conn().user.count({ where: { id } })) > 0;
}

export async function updateUserStatus(
  id: number,
  status: UserStatus,
): Promise<{ id: number; status: UserStatus }> {
  return conn().user.update({ where: { id }, data: { status }, select: { id: true, status: true } });
}

function userWhere(filter: UserListFilter): Prisma.UserWhereInput {
  const q = filter.q?.trim();
  return {
    ...(filter.role ? { role: filter.role } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q.toLowerCase() } },
          ],
        }
      : {}),
  };
}

export async function listUsers(
  filter: UserListFilter,
  paging: PageRequest,
): Promise<{ total: number; items: UserListItem[] }> {
  const where = userWhere(filter);
  const [total, users] = await Promise.all([
    conn().user.count({ where }),
    conn().user.findMany({
      where,
      orderBy: [{ role: "asc" }, { name: "asc" }],
      skip: paging.skip,
      take: paging.take,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        dateCreated: true,
        teacher: { select: { salaryCoefficient: true } },
      },
    }),
  ]);
  return {
    total,
    items: users.map(({ teacher, ...user }) => ({
      ...user,
      salaryCoefficient: teacher ? teacher.salaryCoefficient.toNumber() : null,
    })),
  };
}

/** Số tài khoản theo vai trò, cho trang tổng quan. */
export async function countUsersByRole(): Promise<Record<UserRole, number>> {
  const rows = await conn().user.groupBy({ by: ["role"], _count: { _all: true } });
  const result: Record<UserRole, number> = { ADMIN: 0, TEACHER: 0, STUDENT: 0 };
  for (const row of rows) result[row.role] = row._count._all;
  return result;
}
