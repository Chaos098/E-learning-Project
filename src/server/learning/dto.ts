// Đối tượng dữ liệu (DTO) của phân hệ học tập (E5, US-23, US-24).
import type { ClassStatus, CourseDetailStatus } from "@/server/shared/enums";

/** Một lớp trong "Môn học của tôi". */
export type MyCourse = {
  detailId: number;
  status: CourseDetailStatus;
  courseProcess: number;
  middleExamPoint: number | null;
  lastExamPoint: number | null;
  enrollmentId: number;
  klass: {
    id: number;
    name: string;
    status: ClassStatus;
    startDate: Date;
    endDate: Date;
    teacherName: string;
    course: { id: number; name: string };
  };
};

export type LessonSummary = { id: number; title: string; orderNo: number; completed: boolean };

/** Nội dung lớp mà học viên đã được mở quyền (BR-10). */
export type ClassContent = {
  detailId: number;
  courseProcess: number;
  klass: {
    id: number;
    name: string;
    status: ClassStatus;
    teacherName: string;
    course: { id: number; name: string };
  };
  sections: {
    id: number;
    name: string;
    orderNo: number;
    description: string | null;
    lessons: LessonSummary[];
  }[];
};

export type LessonView = {
  id: number;
  title: string;
  description: string | null;
  videoUrl: string | null;
  content: string | null;
  hasAttachment: boolean;
  orderNo: number;
  section: { id: number; name: string; orderNo: number };
  completed: boolean;
  previous: { id: number; title: string } | null;
  next: { id: number; title: string } | null;
  /** Mục lục của lớp để hiện cột trái (giao diện bài học hai cột). */
  outline: ClassContent;
};

/** Quyền vào lớp của học viên: dòng chi tiết đang học / đã học của một lớp chưa huỷ. */
export type ClassAccess = { detailId: number; classId: number; courseId: number };
