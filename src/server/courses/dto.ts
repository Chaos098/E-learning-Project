// Đối tượng dữ liệu (DTO) của phân hệ môn học: môn học, chương, bài học.
import type { CourseStatus } from "@/server/shared/enums";

/** Thẻ môn học ở danh mục công khai (US-10). */
export type CatalogCourse = {
  id: number;
  name: string;
  description: string | null;
  openClassCount: number;
  sectionCount: number;
};

/** Lớp đang nhận đăng ký, hiện ở trang chi tiết môn (US-11). */
export type PublicClass = {
  id: number;
  name: string;
  teacherName: string;
  tuitionFee: number;
  depositAmount: number;
  startDate: Date;
  endDate: Date;
  maxStudents: number;
  seatsLeft: number;
};

/** Chi tiết môn học cho khách: chỉ tên chương, tên bài học — không có nội dung bài (US-11). */
export type PublicCourseDetail = {
  id: number;
  name: string;
  description: string | null;
  sections: {
    id: number;
    name: string;
    orderNo: number;
    lessons: { id: number; title: string; orderNo: number }[];
  }[];
  classes: PublicClass[];
};

export type AdminCourseListItem = {
  id: number;
  name: string;
  status: CourseStatus;
  dateCreated: Date;
  dateEnd: Date | null;
  sectionCount: number;
  classCount: number;
};

export type Lesson = {
  id: number;
  sectionId: number;
  title: string;
  description: string | null;
  videoUrl: string | null;
  content: string | null;
  attachmentUrl: string | null;
  orderNo: number;
};

export type Section = {
  id: number;
  courseId: number;
  name: string;
  description: string | null;
  orderNo: number;
};

export type Course = {
  id: number;
  adminId: number;
  name: string;
  description: string | null;
  status: CourseStatus;
  dateCreated: Date;
  dateEnd: Date | null;
};

/** Môn học kèm toàn bộ chương và bài học để Admin soạn nội dung (US-07 → US-09). */
export type AdminCourseDetail = Course & {
  adminName: string;
  classCount: number;
  sections: (Section & { lessons: Lesson[] })[];
};

/** Bài học kèm chương và môn để Admin sửa (US-09). */
export type AdminLessonDetail = Lesson & {
  section: { id: number; name: string; orderNo: number; course: { id: number; name: string } };
};

export type CourseListFilter = { q?: string; status?: CourseStatus };

export type CourseFields = {
  name: string;
  description: string | null;
  status: CourseStatus;
  dateEnd: Date | null;
};

export type SectionFields = { name: string; description: string | null };

export type LessonFields = {
  title: string;
  description: string | null;
  videoUrl: string | null;
  content: string | null;
};

export type Direction = "up" | "down";
