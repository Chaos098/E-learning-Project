// Đối tượng dữ liệu (DTO) của phân hệ đăng ký và thanh toán (E4, US-16 → US-19).
import type { RunningPromotion } from "@/server/promotions/dto";
import type {
  ClassStatus,
  CourseDetailStatus,
  CourseStatus,
  EnrollmentStatus,
  PaymentMethod,
  PaymentPlan,
  PaymentStatus,
  PaymentType,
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

export type CartPreview = {
  lines: CartLine[];
  full: CartTotals;
  deposit: CartTotals;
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
