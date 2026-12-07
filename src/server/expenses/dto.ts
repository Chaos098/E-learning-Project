// Đối tượng dữ liệu (DTO) của khoản chi khác (US-59).
import type { ExpenseStatus } from "@/server/shared/enums";

export type ExpenseRecord = {
  id: number;
  expenseDate: Date;
  category: string;
  amount: number;
  note: string | null;
  status: ExpenseStatus;
  createdAt: Date;
  adminName: string;
};

export type ExpenseFields = { expenseDate: Date; category: string; amount: number; note: string | null };

export type ExpenseFilter = { from: Date | null; to: Date | null; status: ExpenseStatus | null };
