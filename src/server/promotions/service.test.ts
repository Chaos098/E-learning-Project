// @vitest-environment node
// Test tích hợp — cần CSDL Docker đang chạy (npm run db:up).
// US-51: Admin tạo và quản lý chương trình khuyến mãi theo môn; BR-26; Q-44, Q-47, Q-92.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import { toDateTimeInputValue } from "@/lib/format";
import type { Actor } from "@/server/auth/roles";
import { createEnrollment } from "@/server/enrollments/service";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { adminGetPromotion, adminListPromotions, runningPromotionsFor } from "@/server/promotions/queries";
import {
  cancelPromotion,
  createPromotion,
  deletePromotion,
  endPromotionEarly,
  publishPromotion,
  updatePromotion,
} from "@/server/promotions/service";
import type { PromotionInput } from "@/server/promotions/schemas";
import { hoursFrom, TestData } from "@/test/factories";

const data = new TestData();
let admin: Actor;
let teacher: Actor;
let student: Actor;
/** Mốc gốc, làm tròn tới phút vì ô datetime-local chỉ có tới phút. */
const T0 = new Date(Math.floor(Date.now() / 60_000) * 60_000);
const day = (days: number) => hoursFrom(T0, days * 24);

function input(courseIds: number[], overrides: Partial<PromotionInput> = {}): PromotionInput {
  return {
    name: `Khai giảng ${data.tag}`,
    description: "Giảm cho học viên mới",
    discountType: "PERCENT",
    discountValue: "20",
    maxDiscount: "500000",
    startAt: toDateTimeInputValue(day(1)),
    endAt: toDateTimeInputValue(day(5)),
    courseIds: courseIds.map(String),
    ...overrides,
  };
}

async function newCourse() {
  return (await data.course(admin.id, "PUBLISHED")).id;
}

beforeAll(async () => {
  admin = await data.user("ADMIN");
  teacher = await data.user("TEACHER");
  student = await data.user("STUDENT");
});

afterAll(async () => {
  await data.cleanup();
});

describe("US-51: tạo chương trình khuyến mãi", () => {
  it("Admin tạo chương trình ở trạng thái Nháp, gắn nhiều môn, ghi admin tạo", async () => {
    const [a, b] = [await newCourse(), await newCourse()];
    const created = await createPromotion(admin, input([a, b]));
    expect(created).toMatchObject({
      adminId: admin.id,
      status: "DRAFT",
      discountType: "PERCENT",
      discountValue: 20,
      maxDiscount: 500_000,
      startAt: day(1),
      endAt: day(5),
    });
    data.trackPromotion(created.id);
    const detail = await adminGetPromotion(admin, created.id, T0);
    expect(detail.courses.map((course) => course.id).sort()).toEqual([a, b].sort());
    expect(detail.phase).toBe("DRAFT");
    expect(detail.usageCount).toBe(0);
  });

  it("giảm theo số tiền cố định thì không có mức tối đa", async () => {
    const created = await createPromotion(
      admin,
      input([await newCourse()], { discountType: "AMOUNT", discountValue: "300.000", maxDiscount: "" }),
    );
    data.trackPromotion(created.id);
    expect(created).toMatchObject({ discountType: "AMOUNT", discountValue: 300_000, maxDiscount: null });
  });

  it("US-03: chỉ Admin tạo được chương trình", async () => {
    const courseId = await newCourse();
    await expect(createPromotion(teacher, input([courseId]))).rejects.toThrow(ForbiddenError);
    await expect(createPromotion(student, input([courseId]))).rejects.toThrow(ForbiddenError);
    await expect(createPromotion(null, input([courseId]))).rejects.toThrow(ForbiddenError);
  });

  it("từ chối dữ liệu không hợp lệ: % ngoài 1–100, mức giảm 0, kết thúc trước bắt đầu, không chọn môn", async () => {
    const courseId = await newCourse();
    await expect(createPromotion(admin, input([courseId], { discountValue: "101" }))).rejects.toThrow(
      /tối đa 100%/,
    );
    await expect(createPromotion(admin, input([courseId], { discountValue: "0" }))).rejects.toThrow(
      /lớn hơn 0/,
    );
    await expect(createPromotion(admin, input([courseId], { discountValue: "12.5" }))).rejects.toThrow(
      /số nguyên/,
    );
    await expect(
      createPromotion(
        admin,
        input([courseId], { discountType: "AMOUNT", discountValue: "100000", maxDiscount: "50000" }),
      ),
    ).rejects.toThrow(/chỉ dùng khi giảm theo phần trăm/);
    await expect(
      createPromotion(
        admin,
        input([courseId], {
          startAt: toDateTimeInputValue(day(3)),
          endAt: toDateTimeInputValue(day(3)),
        }),
      ),
    ).rejects.toThrow(/sau thời gian bắt đầu/);
    await expect(createPromotion(admin, input([]))).rejects.toThrow(/ít nhất một môn/);
  });

  it("Q-47: không giới hạn số suất — mọi học viên trả đủ trong thời gian chương trình đều được giảm", async () => {
    const courseId = await newCourse();
    const klass = await data.klass({ courseId, teacherId: teacher.id, adminId: admin.id });
    const created = await createPromotion(admin, input([courseId]));
    data.trackPromotion(created.id);
    await publishPromotion(admin, created.id, T0);
    const students = [await data.user("STUDENT"), await data.user("STUDENT"), await data.user("STUDENT")];
    for (const buyer of students) {
      await createEnrollment(buyer, { classIds: [String(klass.id)], paymentPlan: "FULL" }, day(2));
    }
    const details = await db.studentCourseDetail.findMany({ where: { classId: klass.id } });
    expect(details).toHaveLength(3);
    expect(
      details.every((detail) => detail.promotionId === created.id && detail.discountAmount === 400_000),
    ).toBe(true);
    expect((await adminGetPromotion(admin, created.id, day(2))).usageCount).toBe(3);
  });
});

describe("BR-26 (Q-44): một môn không thuộc hai chương trình trùng thời gian", () => {
  it("trùng thời gian ở cùng môn thì báo tên chương trình đang trùng", async () => {
    const courseId = await newCourse();
    const first = await createPromotion(admin, input([courseId], { name: `Tháng 12 ${data.tag}` }));
    data.trackPromotion(first.id);
    await expect(
      createPromotion(
        admin,
        input([courseId], {
          name: "Chồng lấn",
          startAt: toDateTimeInputValue(day(3)),
          endAt: toDateTimeInputValue(day(8)),
        }),
      ),
    ).rejects.toThrow(new RegExp(`Tháng 12 ${data.tag}`));
    // chương trình chứa hẳn bên trong cũng bị chặn
    await expect(
      createPromotion(
        admin,
        input([courseId], { startAt: toDateTimeInputValue(day(2)), endAt: toDateTimeInputValue(day(3)) }),
      ),
    ).rejects.toThrow(/trùng thời gian/);
  });

  it("nối tiếp đúng giờ kết thúc, hoặc khác môn, thì không trùng", async () => {
    const courseId = await newCourse();
    const other = await newCourse();
    const first = await createPromotion(admin, input([courseId]));
    data.trackPromotion(first.id);
    const next = await createPromotion(
      admin,
      input([courseId], { startAt: toDateTimeInputValue(day(5)), endAt: toDateTimeInputValue(day(9)) }),
    );
    data.trackPromotion(next.id);
    const otherCourse = await createPromotion(admin, input([other]));
    data.trackPromotion(otherCourse.id);
    expect(next.id).toBeGreaterThan(0);
    expect(otherCourse.id).toBeGreaterThan(0);
  });

  it("chương trình đã huỷ không chặn chương trình mới", async () => {
    const courseId = await newCourse();
    const first = await createPromotion(admin, input([courseId]));
    data.trackPromotion(first.id);
    await cancelPromotion(admin, first.id, T0);
    const again = await createPromotion(admin, input([courseId]));
    data.trackPromotion(again.id);
    expect(again.status).toBe("DRAFT");
  });

  it("sửa thời gian hoặc thêm môn làm trùng với chương trình khác thì bị chặn", async () => {
    const [a, b] = [await newCourse(), await newCourse()];
    const onA = await createPromotion(admin, input([a]));
    const onB = await createPromotion(admin, input([b]));
    data.trackPromotion(onA.id);
    data.trackPromotion(onB.id);
    await expect(updatePromotion(admin, onB.id, input([a, b]), T0)).rejects.toThrow(/trùng thời gian/);
    // sửa chính nó (không đổi môn) thì không tự trùng với mình
    await expect(
      updatePromotion(admin, onB.id, input([b], { name: "Đổi tên" }), T0),
    ).resolves.toBeUndefined();
  });
});

describe("US-51: vòng đời chương trình (công bố, sửa, kết thúc sớm, huỷ)", () => {
  it("công bố chương trình Nháp; công bố lần hai bị từ chối", async () => {
    const created = await createPromotion(admin, input([await newCourse()]));
    data.trackPromotion(created.id);
    await publishPromotion(admin, created.id, T0);
    expect((await adminGetPromotion(admin, created.id, T0)).phase).toBe("UPCOMING");
    expect((await adminGetPromotion(admin, created.id, day(2))).phase).toBe("RUNNING");
    expect((await adminGetPromotion(admin, created.id, day(5))).phase).toBe("ENDED");
    await expect(publishPromotion(admin, created.id, T0)).rejects.toThrow(/trạng thái Nháp/);
  });

  it("không công bố chương trình đã qua thời gian kết thúc", async () => {
    const created = await createPromotion(admin, input([await newCourse()]));
    data.trackPromotion(created.id);
    await expect(publishPromotion(admin, created.id, day(6))).rejects.toThrow(/kết thúc đã qua/);
    expect((await db.promotion.findUniqueOrThrow({ where: { id: created.id } })).status).toBe("DRAFT");
  });

  it("chưa bắt đầu thì sửa được mức giảm, thời gian và bỏ môn", async () => {
    const [a, b] = [await newCourse(), await newCourse()];
    const created = await createPromotion(admin, input([a, b]));
    data.trackPromotion(created.id);
    await publishPromotion(admin, created.id, T0);
    await updatePromotion(
      admin,
      created.id,
      input([a], { discountValue: "30", endAt: toDateTimeInputValue(day(6)) }),
      T0,
    );
    const detail = await adminGetPromotion(admin, created.id, T0);
    expect(detail).toMatchObject({ discountValue: 30, endAt: day(6) });
    expect(detail.courses.map((course) => course.id)).toEqual([a]);
  });

  it("đã bắt đầu thì không đổi mức giảm, thời gian, không bỏ môn; chỉ sửa tên và thêm môn", async () => {
    const [a, b] = [await newCourse(), await newCourse()];
    const created = await createPromotion(admin, input([a]));
    data.trackPromotion(created.id);
    await publishPromotion(admin, created.id, T0);
    const running = day(2);

    await expect(
      updatePromotion(admin, created.id, input([a], { discountValue: "50" }), running),
    ).rejects.toThrow(/không đổi được mức giảm/);
    await expect(
      updatePromotion(admin, created.id, input([a], { maxDiscount: "900000" }), running),
    ).rejects.toThrow(/không đổi được mức giảm/);
    await expect(
      updatePromotion(admin, created.id, input([a], { endAt: toDateTimeInputValue(day(9)) }), running),
    ).rejects.toThrow(/không đổi được mức giảm và thời gian/);

    await updatePromotion(admin, created.id, input([a, b], { name: `Đã đổi tên ${data.tag}` }), running);
    const detail = await adminGetPromotion(admin, created.id, running);
    expect(detail.name).toBe(`Đã đổi tên ${data.tag}`);
    expect(detail.courses.map((course) => course.id).sort()).toEqual([a, b].sort());

    await expect(updatePromotion(admin, created.id, input([b]), running)).rejects.toThrow(/không bỏ môn/);
  });

  it("kết thúc sớm chương trình đang diễn ra: thời gian kết thúc = bây giờ, chuyển Đã kết thúc", async () => {
    const created = await createPromotion(admin, input([await newCourse()]));
    data.trackPromotion(created.id);
    await publishPromotion(admin, created.id, T0);
    const running = day(2);
    await endPromotionEarly(admin, created.id, running);
    const detail = await adminGetPromotion(admin, created.id, running);
    expect(detail.endAt).toEqual(running);
    expect(detail.phase).toBe("ENDED");
    await expect(endPromotionEarly(admin, created.id, running)).rejects.toThrow(/đang diễn ra/);
  });

  it("không kết thúc sớm chương trình chưa bắt đầu hoặc còn Nháp", async () => {
    const created = await createPromotion(admin, input([await newCourse()]));
    data.trackPromotion(created.id);
    await expect(endPromotionEarly(admin, created.id, day(2))).rejects.toThrow(/đang diễn ra/);
    await publishPromotion(admin, created.id, T0);
    await expect(endPromotionEarly(admin, created.id, T0)).rejects.toThrow(/đang diễn ra/);
  });

  it("huỷ chương trình chưa bắt đầu; đã huỷ thì giữ lại trong lịch sử và không sửa được", async () => {
    const created = await createPromotion(admin, input([await newCourse()]));
    data.trackPromotion(created.id);
    await publishPromotion(admin, created.id, T0);
    await cancelPromotion(admin, created.id, T0);
    const list = await adminListPromotions(admin, T0);
    expect(list.find((item) => item.id === created.id)?.phase).toBe("CANCELLED");
    await expect(updatePromotion(admin, created.id, input([await newCourse()]), T0)).rejects.toThrow(
      /đã huỷ/,
    );
  });

  it("chương trình đang diễn ra thì không huỷ được, phải kết thúc sớm", async () => {
    const created = await createPromotion(admin, input([await newCourse()]));
    data.trackPromotion(created.id);
    await publishPromotion(admin, created.id, T0);
    await expect(cancelPromotion(admin, created.id, day(2))).rejects.toThrow(/kết thúc sớm/);
  });

  it("US-03: chỉ Admin công bố, sửa, kết thúc sớm, huỷ, xoá, xem danh sách", async () => {
    const created = await createPromotion(admin, input([await newCourse()]));
    data.trackPromotion(created.id);
    for (const actor of [teacher, student, null]) {
      await expect(publishPromotion(actor, created.id, T0)).rejects.toThrow(ForbiddenError);
      await expect(updatePromotion(actor, created.id, input([1]), T0)).rejects.toThrow(ForbiddenError);
      await expect(endPromotionEarly(actor, created.id, T0)).rejects.toThrow(ForbiddenError);
      await expect(cancelPromotion(actor, created.id, T0)).rejects.toThrow(ForbiddenError);
      await expect(deletePromotion(actor, created.id)).rejects.toThrow(ForbiddenError);
      await expect(adminListPromotions(actor, T0)).rejects.toThrow(ForbiddenError);
    }
  });

  it("chương trình không tồn tại thì báo không tìm thấy", async () => {
    await expect(adminGetPromotion(admin, 2_000_000_000, T0)).rejects.toThrow(NotFoundError);
    await expect(publishPromotion(admin, 2_000_000_000, T0)).rejects.toThrow(NotFoundError);
    await expect(deletePromotion(admin, 2_000_000_000)).rejects.toThrow(NotFoundError);
  });
});

describe("Q-92: xoá hay chỉ huỷ chương trình", () => {
  it("chương trình chưa có đơn nào dùng (kể cả Nháp) thì xoá hẳn được", async () => {
    const courseId = await newCourse();
    const draft = await createPromotion(admin, input([courseId]));
    await deletePromotion(admin, draft.id);
    expect(await db.promotion.findUnique({ where: { id: draft.id } })).toBeNull();
    expect(await db.promotionCourse.count({ where: { promotionId: draft.id } })).toBe(0);
  });

  it("chương trình đã có đơn dùng thì không xoá được, vẫn huỷ / kết thúc sớm được", async () => {
    const courseId = await newCourse();
    const klass = await data.klass({ courseId, teacherId: teacher.id, adminId: admin.id });
    const created = await createPromotion(admin, input([courseId]));
    data.trackPromotion(created.id);
    await publishPromotion(admin, created.id, T0);
    const running = day(2);
    await createEnrollment(student, { classIds: [String(klass.id)], paymentPlan: "FULL" }, running);

    expect((await adminGetPromotion(admin, created.id, running)).usageCount).toBe(1);
    await expect(deletePromotion(admin, created.id)).rejects.toThrow(/không xoá được/);
    expect(await db.promotion.findUnique({ where: { id: created.id } })).not.toBeNull();
    await endPromotionEarly(admin, created.id, running);
    expect((await adminGetPromotion(admin, created.id, running)).phase).toBe("ENDED");
  });
});

describe("US-52: chương trình đang diễn ra của từng môn", () => {
  it("chỉ chương trình đã công bố và trong khoảng [bắt đầu, kết thúc) được áp", async () => {
    const [published, draft] = [await newCourse(), await newCourse()];
    const p = await createPromotion(admin, input([published]));
    const d = await createPromotion(admin, input([draft]));
    data.trackPromotion(p.id);
    data.trackPromotion(d.id);
    await publishPromotion(admin, p.id, T0);

    expect((await runningPromotionsFor([published, draft], day(2))).get(published)?.id).toBe(p.id);
    expect((await runningPromotionsFor([published, draft], day(2))).has(draft)).toBe(false);
    expect((await runningPromotionsFor([published], T0)).has(published)).toBe(false);
    expect((await runningPromotionsFor([published], day(1))).has(published)).toBe(true);
    expect((await runningPromotionsFor([published], day(5))).has(published)).toBe(false);

    await endPromotionEarly(admin, p.id, day(2));
    expect((await runningPromotionsFor([published], hoursFrom(day(2), 1))).has(published)).toBe(false);
  });
});
