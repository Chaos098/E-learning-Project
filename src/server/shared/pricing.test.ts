// Quy tắc tính giá (US-52, US-53; BR-27, BR-28, BR-31). Hàm thuần, không cần CSDL.
import { describe, expect, it } from "vitest";

import {
  discountFor,
  discountPercent,
  orderTotals,
  priceLine,
  promotionPhase,
  type DiscountRule,
} from "@/server/shared/pricing";

const percent = (value: number, maxDiscount: number | null = null): DiscountRule => ({
  discountType: "PERCENT",
  discountValue: value,
  maxDiscount,
});
const amount = (value: number): DiscountRule => ({
  discountType: "AMOUNT",
  discountValue: value,
  maxDiscount: null,
});

describe("BR-31: số tiền giảm của một lớp", () => {
  it("giảm theo % tính trên học phí lớp", () => {
    expect(discountFor(2_000_000, percent(20))).toBe(400_000);
  });

  it("làm tròn xuống tới đồng", () => {
    // 15% của 1.999.999 = 299.999,85 → 299.999
    expect(discountFor(1_999_999, percent(15))).toBe(299_999);
    // 33% của 1.000.001 = 330.000,33 → 330.000
    expect(discountFor(1_000_001, percent(33))).toBe(330_000);
  });

  it("giảm theo % không vượt mức giảm tối đa (Q-43)", () => {
    expect(discountFor(5_000_000, percent(20, 500_000))).toBe(500_000);
    // chưa chạm trần thì giữ nguyên
    expect(discountFor(2_000_000, percent(20, 500_000))).toBe(400_000);
  });

  it("giảm theo số tiền cố định", () => {
    expect(discountFor(2_000_000, amount(300_000))).toBe(300_000);
  });

  it("giá sau giảm không âm: số giảm không vượt học phí", () => {
    expect(discountFor(200_000, amount(300_000))).toBe(200_000);
    expect(discountFor(2_000_000, percent(100))).toBe(2_000_000);
  });

  it("lớp học phí 0 ₫ thì không giảm", () => {
    expect(discountFor(0, percent(50))).toBe(0);
    expect(discountFor(0, amount(100_000))).toBe(0);
  });
});

describe("Q-43, BR-31: nhãn % giảm khi hiển thị", () => {
  it("giảm theo % hiện đúng %", () => {
    expect(discountPercent(2_000_000, 400_000)).toBe(20);
  });

  it("giảm theo số tiền được quy ra % làm tròn tới hàng đơn vị", () => {
    expect(discountPercent(3_000_000, 500_000)).toBe(17); // 16,67%
    expect(discountPercent(3_000_000, 450_000)).toBe(15);
    expect(discountPercent(2_000_000, 250_000)).toBe(13); // 12,5% → 13
  });

  it("không giảm hoặc học phí 0 ₫ thì 0%", () => {
    expect(discountPercent(2_000_000, 0)).toBe(0);
    expect(discountPercent(0, 100)).toBe(0);
  });
});

describe("US-53, BR-27, BR-28: giá một lớp theo cách trả", () => {
  const klass = { tuitionFee: 2_000_000, depositAmount: 500_000 };
  const promo = { id: 7, ...percent(20) };

  it("trả đủ có khuyến mãi: lưu giá gốc, số giảm, chương trình đã dùng, số phải trả", () => {
    expect(priceLine(klass, "FULL", promo)).toEqual({
      tuitionFee: 2_000_000,
      depositFee: 500_000,
      discountAmount: 400_000,
      discountSource: "PROMOTION",
      promotionId: 7,
      finalFee: 1_600_000,
    });
  });

  it("đặt cọc thì luôn tính giá gốc dù môn đang khuyến mãi (Q-46)", () => {
    expect(priceLine(klass, "DEPOSIT", promo)).toEqual({
      tuitionFee: 2_000_000,
      depositFee: 500_000,
      discountAmount: 0,
      discountSource: "NONE",
      promotionId: null,
      finalFee: 2_000_000,
    });
  });

  it("trả đủ khi môn không có khuyến mãi thì giá gốc, không ghi chương trình", () => {
    expect(priceLine(klass, "FULL", null)).toMatchObject({
      discountAmount: 0,
      discountSource: "NONE",
      promotionId: null,
      finalFee: 2_000_000,
    });
  });

  it("tiền cọc không vượt học phí", () => {
    expect(priceLine({ tuitionFee: 300_000, depositAmount: 500_000 }, "DEPOSIT", null).depositFee).toBe(
      300_000,
    );
  });

  it("giảm 100% thì giá sau giảm là 0, không âm", () => {
    const line = priceLine(klass, "FULL", { id: 1, ...percent(100) });
    expect(line.finalFee).toBe(0);
    expect(line.discountAmount).toBe(2_000_000);
  });
});

describe("US-17: tổng tiền của đơn", () => {
  const a = { tuitionFee: 2_000_000, depositFee: 500_000, discountAmount: 400_000 };
  const b = { tuitionFee: 3_000_000, depositFee: 1_000_000, discountAmount: 0 };

  it("đơn trả đủ: tổng gốc, tổng giảm, số phải trả; không có tiền cọc", () => {
    expect(orderTotals([a, b], "FULL")).toEqual({
      originalTotal: 5_000_000,
      discountTotal: 400_000,
      tuition: 4_600_000,
      deposit: 0,
    });
  });

  it("đơn đặt cọc: tiền cọc là tổng cọc của các lớp", () => {
    const noDiscount = [
      { ...a, discountAmount: 0 },
      { ...b, discountAmount: 0 },
    ];
    expect(orderTotals(noDiscount, "DEPOSIT")).toEqual({
      originalTotal: 5_000_000,
      discountTotal: 0,
      tuition: 5_000_000,
      deposit: 1_500_000,
    });
  });

  it("đơn không còn dòng nào thì mọi tổng bằng 0", () => {
    expect(orderTotals([], "FULL")).toEqual({ originalTotal: 0, discountTotal: 0, tuition: 0, deposit: 0 });
  });
});

describe("US-51: giai đoạn của chương trình theo giờ server", () => {
  const startAt = new Date("2026-12-10T01:00:00Z");
  const endAt = new Date("2026-12-20T01:00:00Z");

  it("đã công bố: Sắp diễn ra → Đang diễn ra → Đã kết thúc theo giờ hiện tại", () => {
    const promo = { status: "PUBLISHED" as const, startAt, endAt };
    expect(promotionPhase(promo, new Date("2026-12-09T00:00:00Z"))).toBe("UPCOMING");
    expect(promotionPhase(promo, startAt)).toBe("RUNNING"); // biên: đúng giờ bắt đầu là đang diễn ra
    expect(promotionPhase(promo, new Date("2026-12-15T00:00:00Z"))).toBe("RUNNING");
    expect(promotionPhase(promo, endAt)).toBe("ENDED"); // biên: đúng giờ kết thúc là đã kết thúc
  });

  it("Nháp và Đã huỷ giữ nguyên dù đang trong khoảng thời gian", () => {
    const during = new Date("2026-12-15T00:00:00Z");
    expect(promotionPhase({ status: "DRAFT", startAt, endAt }, during)).toBe("DRAFT");
    expect(promotionPhase({ status: "CANCELLED", startAt, endAt }, during)).toBe("CANCELLED");
  });
});
