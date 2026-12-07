// Đối tượng dữ liệu (DTO) của phân hệ đăng ký và thanh toán (E4, US-16 → US-19).
import type { RunningPromotion } from "@/server/promotions/dto";
import type {
  ClassStatus,
  CourseDetailStatus,
  CourseStatus,
  DiscountSource,
  EnrollmentStatus,
  PaymentMethod,
  PaymentPlan,
  PaymentStatus,
  PaymentType,
  VoucherScope,
} from "@/server/shared/enums";
import type { PriceLine } from "@/server/shared/pricing";

/** Lớp đưa vào giỏ đăng ký. */
export type CartClass = {
  id: number;
  name: string;
  status: ClassStatus;
  tuitionFee: number;
  depositAmount: number;
  maxStudents: number;
  startDate: Date;
  endDate: Date;
  teacherName: string;
  course: { id: number; name: string; status: CourseStatus };
};

/** Một dòng của giỏ: giá theo hai cách trả và lý do không đăng ký được (nếu có). */
export type CartLine = {
  klass: CartClass;
  seatsLeft: number;
  promotion: RunningPromotion | null;
  full: PriceLine;
  deposit: PriceLine;
  /** Lý do lớp này không đăng ký được; `null` nếu được. */
  problem: string | null;
};

export type CartTotals = { originalTotal: number; discountTotal: number; tuition: number; deposit: number };

/** Voucher trong ví dùng được cho giỏ (US-56). */
export type CartVoucherOption = { studentVoucherId: number; code: string; name: string; summary: string };

/** Giá của giỏ khi dùng voucher đã chọn — để so sánh với giá dùng khuyến mãi (G-8). */
export type CartVoucherQuote = {
  studentVoucherId: number;
  code: string;
  name: string;
  /** Lý do voucher không áp dụng được cho giỏ này; `null` nếu được. */
  problem: string | null;
  totals: CartTotals;
  /** Giá từng lớp khi dùng voucher, theo mã lớp. */
  prices: Record<number, PriceLine>;
};

export type CartPreview = {
  lines: CartLine[];
  full: CartTotals;
  deposit: CartTotals;
  vouchers: CartVoucherOption[];
  voucher: CartVoucherQuote | null;
  /** BR-22: còn đơn mới đặt cọc thì không tạo đơn mới. */
  blockedByDebt: boolean;
  canCheckout: boolean;
};

export type OrderLine = {
  detailId: number;
  status: CourseDetailStatus;
  tuitionFee: number;
  depositFee: number;
  discountAmount: number;
  discountSource: DiscountSource;
  finalFee: number;
  promotionName: string | null;
  klass: {
    id: number;
    name: string;
    status: ClassStatus;
    startDate: Date;
    course: { id: number; name: string };
  };
};

export type PaymentRecord = {
  id: number;
  amount: number;
  paymentType: PaymentType;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionCode: string | null;
  paidAt: Date | null;
};

export type Order = {
  id: number;
  studentId: number;
  status: EnrollmentStatus;
  paymentPlan: PaymentPlan;
  tuition: number;
  deposit: number;
  originalTotal: number;
  discountTotal: number;
  dateEnroll: Date;
  /** Voucher đã dùng cho đơn (US-56); mỗi đơn tối đa một voucher. */
  voucher: { code: string; name: string; scope: VoucherScope } | null;
  lines: OrderLine[];
  payments: PaymentRecord[];
};

/** Đơn kèm số đã trả, số phải trả tiếp và giá tính lại theo giờ hiện tại (BR-29). */
export type OrderView = Order & {
  paid: number;
  refunded: number;
  /** Số tiền của lần thanh toán tiếp theo; 0 nếu không còn gì phải trả. */
  amountDue: number;
  dueType: PaymentType | null;
  /** Giá tạm tính đã đổi so với lúc tạo đơn (khuyến mãi hết hạn hoặc bị huỷ). */
  priceChanged: boolean;
};

/** Thông báo nợ học phí theo từng lớp (Q-90). */
export type DebtNotice = {
  enrollmentId: number;
  className: string;
  courseName: string;
  paid: number;
  owing: number;
};

/** Kết quả chốt lớp theo ngày (US-16). */
export type SettlementResult = { opened: number[]; cancelled: number[]; finished: number[]; refunds: number };
