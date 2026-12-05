import { Prisma } from "@/generated/prisma/client";

/** Ghi trùng một cột có ràng buộc UNIQUE. Repository đổi lỗi Prisma thành lỗi này để lớp nghiệp vụ không phụ thuộc Prisma. */
export class DuplicateKeyError extends Error {
  constructor(readonly target?: string) {
    super("Duplicate key");
    this.name = "DuplicateKeyError";
  }
}

/** Chạy một thao tác ghi; lỗi trùng khoá (P2002) được đổi thành DuplicateKeyError. */
export async function translateErrors<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const target = (error.meta as { target?: unknown } | undefined)?.target;
      throw new DuplicateKeyError(Array.isArray(target) ? target.join(",") : String(target ?? ""));
    }
    throw error;
  }
}
