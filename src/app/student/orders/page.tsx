import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime, formatVnd } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { studentDebtNotices, studentListOrders } from "@/server/enrollments/queries";

import { DebtNoticeBox } from "../_components/debt-notice";

export const metadata: Metadata = { title: "Đơn đăng ký" };

/** Đơn đăng ký của học viên: số đã trả, số còn thiếu; nút thanh toán chỉ ở đơn còn thiếu học phí (Q-90). */
export default async function OrdersPage() {
  const actor = await requireActor("STUDENT");
  const [orders, notices] = await Promise.all([studentListOrders(actor), studentDebtNotices(actor)]);
  return (
    <>
      <PageHeader title="Đơn đăng ký" />
      <DebtNoticeBox notices={notices} />
      <DataTable aria-label="Đơn đăng ký">
        <DataTableHead>
          <Th>Đơn</Th>
          <Th>Lớp</Th>
          <Th>Tổng phải trả</Th>
          <Th>Đã trả</Th>
          <Th>Còn phải trả</Th>
          <Th>Trạng thái</Th>
          <Th>Thao tác</Th>
        </DataTableHead>
        <DataTableBody>
          {orders.length === 0 ? (
            <EmptyRow colSpan={7}>Bạn chưa có đơn đăng ký nào.</EmptyRow>
          ) : (
            orders.map((order) => (
              <Tr key={order.id}>
                <Td label="Đơn">
                  <Link href={`/student/orders/${order.id}`} className="font-medium underline">
                    #{order.id}
                  </Link>
                  <span className="block text-xs text-neutral-500">{formatDateTime(order.dateEnroll)}</span>
                </Td>
                <Td label="Lớp">{order.lines.map((line) => line.klass.name).join(", ")}</Td>
                <Td label="Tổng phải trả">{formatVnd(order.tuition)}</Td>
                <Td label="Đã trả">
                  {formatVnd(order.paid - order.refunded)}
                  {order.refunded > 0 ? (
                    <span className="block text-xs text-neutral-500">
                      đã hoàn {formatVnd(order.refunded)}
                    </span>
                  ) : null}
                </Td>
                <Td label="Còn phải trả" className="tabular-nums">
                  {order.status === "CANCELLED" ? "—" : formatVnd(order.amountDue)}
                </Td>
                <Td label="Trạng thái">
                  <StatusBadge status={order.status} />
                </Td>
                <Td label="Thao tác">
                  {order.amountDue > 0 ? (
                    <Link href={`/student/orders/${order.id}`} className={buttonVariants({ size: "sm" })}>
                      Thanh toán {formatVnd(order.amountDue)}
                    </Link>
                  ) : null}
                </Td>
              </Tr>
            ))
          )}
        </DataTableBody>
      </DataTable>
    </>
  );
}
