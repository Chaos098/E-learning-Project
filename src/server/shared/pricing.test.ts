// Quy tắc tính giá (US-52, US-53, US-55, US-56; BR-27, BR-28, BR-30, BR-31; G-7, G-8, Q-97). Hàm thuần, không cần CSDL.
import { describe, expect, it } from "vitest";

import {
  describeVoucher,
  discountFor,
  discountPercent,
  orderTotals,
  priceLine,
  priceWithVoucher,
  promotionPhase,
  splitProportionally,
  type DiscountRule,
  type VoucherCartItem,
  type VoucherRule,
  voucherUnusableReason,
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

// ---------- Voucher (US-55, US-56; BR-28, BR-30; G-7, G-8, Q-97) ----------

describe("G-7: chia mức giảm của voucher theo tỉ lệ", () => {
  it("tổng các phần đúng bằng mức giảm, làm tròn xuống, phần lẻ dồn vào phần cuối", () => {
    // 300.000 × 2/3,5 = 171.428,57 → 171.428; phần cuối nhận 128.572
    expect(splitProportionally(300_000, [2_000_000, 1_500_000])).toEqual([171_428, 128_572]);
    expect(splitProportionally(100, [1_000, 1_000, 1_000])).toEqual([33, 33, 34]);
    // 1.001 / 3 = 333,67 → hai phần đầu 333, phần cuối nhận cả 2 đồng lẻ
    expect(splitProportionally(1_001, [10_000, 10_000, 10_000])).toEqual([333, 333, 335]);
  });

  it("phần lẻ dồn vào phần đứng cuối theo thứ tự (đổi thứ tự lớp thì lớp cuối mới nhận phần lẻ)", () => {
    expect(splitProportionally(300_000, [1_500_000, 2_000_000])).toEqual([128_571, 171_429]);
  });

  it("không phần nào vượt trọng số: phần lẻ không chứa hết ở phần cuối thì dồn ngược lên phần trước", () => {
    const shares = splitProportionally(6, [3, 3, 1]);
    expect(shares).toEqual([2, 3, 1]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(6);
  });

  it("mức giảm lớn hơn tổng trọng số thì mỗi phần bằng đúng trọng số (giá sau giảm không âm)", () => {
    expect(splitProportionally(5_000_000, [2_000_000, 1_500_000])).toEqual([2_000_000, 1_500_000]);
  });

  it("phần có trọng số 0 không nhận gì; phần lẻ dồn vào phần cuối có trọng số", () => {
    expect(splitProportionally(500_000, [2_000_000, 0])).toEqual([500_000, 0]);
    expect(splitProportionally(100, [0, 1_000, 0])).toEqual([0, 100, 0]);
    expect(splitProportionally(101, [500, 500, 0])).toEqual([50, 51, 0]);
  });

  it("mức giảm ≤ 0 hoặc mọi trọng số bằng 0 thì mọi phần bằng 0", () => {
    expect(splitProportionally(300_000, [0, 0])).toEqual([0, 0]);
    expect(splitProportionally(0, [1, 2])).toEqual([0, 0]);
    expect(splitProportionally(-5, [1, 2])).toEqual([0, 0]);
    expect(splitProportionally(100, [])).toEqual([]);
  });

  it("với nhiều bộ số ngẫu nhiên: phần nguyên, 0 ≤ phần ≤ trọng số, tổng = min(mức giảm, tổng trọng số)", () => {
    let seed = 20261206;
    const next = (max: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed % (max + 1);
    };
    for (let round = 0; round < 300; round++) {
      const weights = Array.from({ length: 1 + next(4) }, () => (next(3) === 0 ? 0 : next(5_000_000)));
      const total = next(10_000_000);
      const shares = splitProportionally(total, weights);
      const weightSum = weights.reduce((a, b) => a + b, 0);
      expect(shares).toHaveLength(weights.length);
      shares.forEach((share, index) => {
        expect(Number.isInteger(share)).toBe(true);
        expect(share).toBeGreaterThanOrEqual(0);
        expect(share).toBeLessThanOrEqual(weights[index]!);
      });
      expect(shares.reduce((a, b) => a + b, 0)).toBe(weightSum > 0 ? Math.min(total, weightSum) : 0);
    }
  });
});

describe("US-56, BR-28, G-8: giá đơn trả đủ khi dùng voucher (không cộng dồn)", () => {
  const PY = 1;
  const DB = 2;
  // Ví dụ của Q-97: PY-01 môn Python đang giảm 20%, DB-B03 môn CSDL đang giảm 10%.
  const py01: VoucherCartItem = {
    courseId: PY,
    tuitionFee: 2_000_000,
    depositAmount: 500_000,
    promotion: { id: 11, ...percent(20) },
  };
  const dbB03: VoucherCartItem = {
    courseId: DB,
    tuitionFee: 1_500_000,
    depositAmount: 300_000,
    promotion: { id: 12, ...percent(10) },
  };
  const orderVoucher = (rule: DiscountRule, minOrderValue: number | null = null): VoucherRule => ({
    ...rule,
    scope: "ORDER",
    minOrderValue,
    courseIds: [],
  });
  const courseVoucher = (rule: DiscountRule, courseIds: number[]): VoucherRule => ({
    ...rule,
    scope: "COURSE",
    minOrderValue: null,
    courseIds,
  });
  const tuitionOf = (lines: Parameters<typeof orderTotals>[0]) => orderTotals(lines, "FULL").tuition;
  const promotionPrices = (items: VoucherCartItem[]) =>
    items.map((item) => priceLine(item, "FULL", item.promotion));

  it("Q-97, không dùng voucher: mỗi lớp giảm theo khuyến mãi của môn → 2.950.000 ₫", () => {
    expect(tuitionOf(promotionPrices([py01, dbB03]))).toBe(2_950_000);
  });

  it("Q-97, voucher môn Python 25%: PY-01 giảm theo voucher và bỏ khuyến mãi, DB-B03 giữ khuyến mãi → 2.850.000 ₫", () => {
    const { lines, problem } = priceWithVoucher([py01, dbB03], courseVoucher(percent(25), [PY]));
    expect(problem).toBeNull();
    expect(lines).toEqual([
      {
        tuitionFee: 2_000_000,
        depositFee: 500_000,
        discountAmount: 500_000,
        discountSource: "VOUCHER",
        promotionId: null,
        finalFee: 1_500_000,
      },
      {
        tuitionFee: 1_500_000,
        depositFee: 300_000,
        discountAmount: 150_000,
        discountSource: "PROMOTION",
        promotionId: 12,
        finalFee: 1_350_000,
      },
    ]);
    expect(tuitionOf(lines)).toBe(2_850_000);
  });

  it("Q-97, voucher hoá đơn 300.000 ₫: bỏ mọi khuyến mãi, chia theo tỉ lệ giá gốc (G-7) → 3.200.000 ₫", () => {
    const { lines, problem } = priceWithVoucher([py01, dbB03], orderVoucher(amount(300_000)));
    expect(problem).toBeNull();
    expect(lines.map((l) => [l.discountSource, l.promotionId, l.discountAmount, l.finalFee])).toEqual([
      ["VOUCHER", null, 171_428, 1_828_572],
      ["VOUCHER", null, 128_572, 1_371_428],
    ]);
    expect(orderTotals(lines, "FULL")).toEqual({
      originalTotal: 3_500_000,
      discountTotal: 300_000,
      tuition: 3_200_000,
      deposit: 0,
    });
  });

  it("voucher hoá đơn bỏ khuyến mãi kể cả khi khuyến mãi có lợi hơn (học viên tự chọn, hệ thống không chọn hộ)", () => {
    const { lines } = priceWithVoucher([py01, dbB03], orderVoucher(amount(100_000)));
    expect(lines.every((line) => line.discountSource !== "PROMOTION" && line.promotionId === null)).toBe(
      true,
    );
    expect(tuitionOf(lines)).toBe(3_400_000); // đắt hơn 2.950.000 ₫ của khuyến mãi
  });

  it("voucher môn: mọi lớp thuộc môn áp dụng bỏ khuyến mãi; % có mức tối đa tính MỘT lần cho cả voucher rồi chia", () => {
    const pyA: VoucherCartItem = { ...py01 };
    const pyB: VoucherCartItem = { ...py01, tuitionFee: 1_000_000, depositAmount: 200_000 };
    // 50% của 3.000.000 = 1.500.000, chạm trần 300.000 (không phải 300.000 cho mỗi lớp)
    const { lines, problem } = priceWithVoucher([pyA, pyB, dbB03], courseVoucher(percent(50, 300_000), [PY]));
    expect(problem).toBeNull();
    expect(lines.map((l) => [l.discountSource, l.promotionId, l.discountAmount])).toEqual([
      ["VOUCHER", null, 200_000],
      ["VOUCHER", null, 100_000],
      ["PROMOTION", 12, 150_000],
    ]);
    expect(lines[0]!.discountAmount + lines[1]!.discountAmount).toBe(300_000);
  });

  it("voucher môn chia cho nhiều lớp của môn: phần lẻ dồn vào lớp cuối thuộc môn, lớp khác môn không nhận", () => {
    const pyA: VoucherCartItem = { ...py01, tuitionFee: 1_000_000 };
    const pyB: VoucherCartItem = { ...py01, tuitionFee: 1_000_000 };
    const voucher = courseVoucher(amount(100_001), [PY]);
    expect(priceWithVoucher([pyA, pyB, dbB03], voucher).lines.map((l) => l.discountAmount)).toEqual([
      50_000, 50_001, 150_000,
    ]);
    expect(priceWithVoucher([pyA, dbB03, pyB], voucher).lines.map((l) => l.discountAmount)).toEqual([
      50_000, 150_000, 50_001,
    ]);
  });

  it("voucher hoá đơn % có mức tối đa: trần tính trên cả đơn rồi chia theo tỉ lệ", () => {
    // 10% của 3.500.000 = 350.000 → trần 200.000 → 114.285 + 85.715
    const { lines } = priceWithVoucher([py01, dbB03], orderVoucher(percent(10, 200_000)));
    expect(lines.map((l) => l.discountAmount)).toEqual([114_285, 85_715]);
  });

  it("voucher lớn hơn tổng đơn: mỗi lớp về 0 ₫, không âm", () => {
    const { lines } = priceWithVoucher([py01, dbB03], orderVoucher(amount(5_000_000)));
    expect(lines.map((l) => [l.discountAmount, l.finalFee])).toEqual([
      [2_000_000, 0],
      [1_500_000, 0],
    ]);
  });

  it("giá trị đơn tối thiểu tính theo giá gốc (không theo giá sau khuyến mãi); bằng đúng mức tối thiểu thì dùng được", () => {
    // giá gốc 3.500.000 dù giá sau khuyến mãi chỉ 2.950.000
    expect(priceWithVoucher([py01, dbB03], orderVoucher(amount(300_000), 3_500_000)).problem).toBeNull();
  });

  it("chưa đạt giá trị đơn tối thiểu thì báo lý do và giữ giá khuyến mãi", () => {
    const { lines, problem } = priceWithVoucher([py01, dbB03], orderVoucher(amount(300_000), 3_500_001));
    expect(problem).toBe("Voucher cần đơn tối thiểu 3.500.001 ₫ (tính theo giá gốc).");
    expect(lines).toEqual(promotionPrices([py01, dbB03]));
  });

  it("voucher môn không khớp lớp nào trong giỏ thì báo lý do và giữ giá khuyến mãi", () => {
    const { lines, problem } = priceWithVoucher([py01, dbB03], courseVoucher(percent(25), [99]));
    expect(problem).toBe("Voucher không áp dụng cho môn nào trong giỏ.");
    expect(lines).toEqual(promotionPrices([py01, dbB03]));
  });

  it("dòng dùng voucher lưu tiền cọc không vượt học phí", () => {
    const cheap: VoucherCartItem = {
      courseId: PY,
      tuitionFee: 300_000,
      depositAmount: 500_000,
      promotion: null,
    };
    expect(priceWithVoucher([cheap], orderVoucher(amount(100_000))).lines[0]).toMatchObject({
      depositFee: 300_000,
      finalFee: 200_000,
    });
  });
});

describe("US-55, BR-30: voucher trong ví có dùng được lúc này không", () => {
  const validFrom = new Date("2026-12-10T01:00:00Z");
  const validTo = new Date("2026-12-20T01:00:00Z");
  const active = { status: "ACTIVE" as const, validFrom, validTo };
  const during = new Date("2026-12-15T00:00:00Z");

  it("còn hạn, chưa dùng thì dùng được", () => {
    expect(voucherUnusableReason(active, { status: "AVAILABLE" }, during)).toBeNull();
  });

  it("biên ngày bắt đầu: đúng giờ bắt đầu dùng được, sớm hơn 1 ms thì chưa tới ngày", () => {
    expect(voucherUnusableReason(active, { status: "AVAILABLE" }, validFrom)).toBeNull();
    expect(voucherUnusableReason(active, { status: "AVAILABLE" }, new Date(validFrom.getTime() - 1))).toBe(
      "Voucher chưa tới ngày dùng.",
    );
  });

  it("biên hạn dùng: trước hạn 1 ms vẫn dùng được, đúng giờ hết hạn là hết hạn", () => {
    expect(
      voucherUnusableReason(active, { status: "AVAILABLE" }, new Date(validTo.getTime() - 1)),
    ).toBeNull();
    expect(voucherUnusableReason(active, { status: "AVAILABLE" }, validTo)).toBe("Voucher đã hết hạn.");
  });

  it("BR-30: voucher đã dùng thì không dùng lại được, kể cả còn hạn", () => {
    expect(voucherUnusableReason(active, { status: "USED" }, during)).toBe("Voucher đã được dùng.");
  });

  it("mẫu voucher bị huỷ thì voucher đã tặng không dùng được nữa", () => {
    const cancelled = { ...active, status: "CANCELLED" as const };
    expect(voucherUnusableReason(cancelled, { status: "AVAILABLE" }, during)).toBe("Voucher đã bị huỷ.");
    // ưu tiên lý do: đã dùng → bị huỷ → chưa tới ngày → hết hạn
    expect(voucherUnusableReason(cancelled, { status: "USED" }, during)).toBe("Voucher đã được dùng.");
    expect(voucherUnusableReason(cancelled, { status: "AVAILABLE" }, validTo)).toBe("Voucher đã bị huỷ.");
  });
});

describe("US-55: mô tả mức giảm và điều kiện của voucher", () => {
  it("voucher hoá đơn giảm % có mức tối đa và giá trị đơn tối thiểu", () => {
    expect(
      describeVoucher({
        scope: "ORDER",
        discountType: "PERCENT",
        discountValue: 20,
        maxDiscount: 500_000,
        minOrderValue: 3_000_000,
        courses: [],
      }),
    ).toBe("Giảm 20% (tối đa 500.000 ₫) · Voucher hoá đơn · Đơn từ 3.000.000 ₫");
  });

  it("voucher hoá đơn giảm số tiền, không có đơn tối thiểu", () => {
    expect(
      describeVoucher({
        scope: "ORDER",
        discountType: "AMOUNT",
        discountValue: 300_000,
        maxDiscount: null,
        minOrderValue: null,
        courses: [],
      }),
    ).toBe("Giảm 300.000 ₫ · Voucher hoá đơn");
  });

  it("voucher môn liệt kê các môn áp dụng", () => {
    expect(
      describeVoucher({
        scope: "COURSE",
        discountType: "PERCENT",
        discountValue: 25,
        maxDiscount: null,
        minOrderValue: null,
        courses: [{ name: "Python cơ bản" }, { name: "Cơ sở dữ liệu" }],
      }),
    ).toBe("Giảm 25% · Voucher môn: Python cơ bản, Cơ sở dữ liệu");
  });
});
