// Đối tượng dữ liệu (DTO) của đề xuất không dạy lớp (US-14, US-15).
import type { ClassStatus, RequestStatus } from "@/server/shared/enums";

export type DeclineRequestRecord = {
  id: number;
  classId: number;
  className: string;
  classStatus: ClassStatus;
  courseName: string;
  teacherId: number;
  teacherName: string;
  teacherEmail: string;
  reason: string;
  status: RequestStatus;
  adminName: string | null;
  createdAt: Date;
  reviewedAt: Date | null;
};
