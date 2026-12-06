// Đối tượng dữ liệu (DTO) của phân hệ môn học: môn học, chương, bài học.
import type { CourseStatus } from "@/server/shared/enums";

/** Ưu đãi đang chạy của một môn, hiện kiểu Udemy (US-52). */
export type PromotionBadge = {
  name: string;
  endAt: Date;
  /** Nhãn "−20%"; giảm theo số tiền cũng quy ra % (Q-43). */
  percent: number;
};

/** Thẻ môn học ở danh mục công khai (US-10, US-52). */
export type CatalogCourse = {
  id: number;
  name: string;
  description: string | null;
  openClassCount: number;
  sectionCount: number;
  /** Học phí thấp nhất trong các lớp đang nhận đăng ký; `null` nếu chưa có lớp. */
  minFee: number | null;
  /** Học phí thấp nhất sau khuyến mãi (trả đủ); `null` nếu không có khuyến mãi. */
  minSalePrice: number | null;
  promotion: PromotionBadge | null;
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
  /** Học phí sau khuyến mãi khi trả đủ; `null` nếu không có khuyến mãi (US-52). */
  salePrice: number | null;
  percent: number;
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
  promotion: PromotionBadge | null;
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
