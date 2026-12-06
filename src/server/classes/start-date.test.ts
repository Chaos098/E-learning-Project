// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// BR-35 (Q-84): ngày khai giảng cách ngày mở lớp ít nhất 7 ngày; ngày tính theo giờ server ở Việt Nam (BR-25).
// Truyền `now` cố định để test không phụ thuộc giờ chạy.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ZodError } from "zod";

import { db } from "@/lib/db";
import type { Actor } from "@/server/auth/roles";
import { earliestStartDate, MIN_DAYS_BEFORE_START, openClass, updateClass } from "@/server/classes/service";
import { BusinessError } from "@/server/errors";
import { dateFromToday, TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let courseId: number;

const at = (iso: string) => new Date(iso);
const day = (value: string) => new Date(`${value}T00:00:00Z`);

function fields(overrides: Record<string, string> = {}) {
  return {
    teacherId: String(teacher.id),
    name: "BR35",
    tuitionFee: "1000000",
    depositAmount: "200000",
    minStudents: "1",
    maxStudents: "20",
    startDate: "2030-01-17",
    endDate: "2030-03-01",
    ...overrides,
  };
}

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
  courseId = (await data.course(admin.id, "PUBLISHED")).id;
});

afterAll(async () => {
  await data.cleanup();
});

describe("BR-35: ngày khai giảng sớm nhất", () => {
  it("bằng ngày mở lớp cộng 7 ngày", () => {
    expect(MIN_DAYS_BEFORE_START).toBe(7);
    expect(earliestStartDate(at("2026-12-02T03:00:00Z"))).toEqual(day("2026-12-09"));
  });

  it("BR-25: tính theo ngày ở Việt Nam, không theo ngày UTC", () => {
    // 23:30 UTC ngày 02/12 đã là 06:30 sáng 03/12 ở Việt Nam.
    expect(earliestStartDate(at("2026-12-02T23:30:00Z"))).toEqual(day("2026-12-10"));
    // 16:59 UTC ngày 02/12 vẫn là 23:59 ngày 02/12 ở Việt Nam.
    expect(earliestStartDate(at("2026-12-02T16:59:00Z"))).toEqual(day("2026-12-09"));
  });
});

describe("BR-35: Admin mở lớp", () => {
  const now = at("2030-01-10T03:00:00Z"); // 10:00 ngày 10/01/2030 giờ Việt Nam

  it("khai giảng đúng 7 ngày sau ngày mở lớp thì mở được", async () => {
    const created = await openClass(
      admin,
      { ...fields({ name: "BR35-7" }), courseId: String(courseId) },
      now,
    );
    expect(created.startDate).toEqual(day("2030-01-17"));
  });

  it("khai giảng sau 6 ngày bị từ chối, thông báo nêu ngày sớm nhất được phép", async () => {
    await expect(
      openClass(admin, { ...fields({ startDate: "2030-01-16" }), courseId: String(courseId) }, now),
    ).rejects.toThrow(/ít nhất 7 ngày \(từ 17\/01\/2030/);
  });

  it("mở lúc 00:30 sáng giờ Việt Nam (còn là hôm trước theo UTC) vẫn tính từ ngày Việt Nam", async () => {
    const earlyMorning = at("2030-01-09T17:30:00Z"); // 00:30 ngày 10/01/2030 giờ Việt Nam
    await expect(
      openClass(admin, { ...fields({ startDate: "2030-01-16" }), courseId: String(courseId) }, earlyMorning),
    ).rejects.toThrow(BusinessError);
  });

  it("bị từ chối thì không tạo lớp", async () => {
    const before = await db.class.count({ where: { courseId } });
    await expect(
      openClass(admin, { ...fields({ startDate: "2030-01-12" }), courseId: String(courseId) }, now),
    ).rejects.toThrow(/ít nhất 7 ngày/);
    expect(await db.class.count({ where: { courseId } })).toBe(before);
  });
});

describe("BR-35: sửa lớp đã mở", () => {
  async function classOpenedDaysAgo(daysAgo: number, startInDays: number, name: string) {
    const created = await openClass(admin, {
      ...fields({ name, startDate: dateFromToday(30), endDate: dateFromToday(90) }),
      courseId: String(courseId),
    });
    await db.class.update({
      where: { id: created.id },
      data: {
        dateCreated: new Date(Date.now() - daysAgo * 86_400_000),
        startDate: day(dateFromToday(startInDays)),
      },
    });
    return created.id;
  }

  it("mốc 7 ngày tính từ ngày mở lớp, không phải ngày sửa", async () => {
    const id = await classOpenedDaysAgo(3, 30, "BR35-MOVE");
    // Mở lớp cách đây 3 ngày → ngày khai giảng sớm nhất là hôm nay + 4.
    await expect(
      updateClass(
        admin,
        id,
        fields({ name: "BR35-MOVE", startDate: dateFromToday(2), endDate: dateFromToday(90) }),
      ),
    ).rejects.toThrow(/ít nhất 7 ngày/);
    const moved = await updateClass(
      admin,
      id,
      fields({ name: "BR35-MOVE", startDate: dateFromToday(4), endDate: dateFromToday(90) }),
    );
    expect(moved.startDate).toEqual(day(dateFromToday(4)));
  });

  it("không đổi ngày khai giảng thì sửa được các thông tin khác", async () => {
    const id = await classOpenedDaysAgo(10, 2, "BR35-KEEP");
    const updated = await updateClass(
      admin,
      id,
      fields({ name: "BR35-KEEP-2", startDate: dateFromToday(2), endDate: dateFromToday(90) }),
    );
    expect(updated.name).toBe("BR35-KEEP-2");
  });

  it("không dời ngày khai giảng về quá khứ", async () => {
    const id = await classOpenedDaysAgo(20, 5, "BR35-PAST");
    await expect(
      updateClass(
        admin,
        id,
        fields({ name: "BR35-PAST", startDate: dateFromToday(-1), endDate: dateFromToday(90) }),
      ),
    ).rejects.toThrow(/quá khứ/);
  });
});

describe("Sửa lớp với mã lớp không hợp lệ", () => {
  it("báo dữ liệu không hợp lệ hoặc không tìm thấy, không để lọt lỗi Prisma", async () => {
    const error = await updateClass(admin, "abc", fields()).catch((caught: unknown) => caught);
    expect(error instanceof ZodError || error instanceof BusinessError, String(error)).toBe(true);
  });
});
