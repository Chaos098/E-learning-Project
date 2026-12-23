// Đối tượng dữ liệu (DTO) của phân hệ lớp học.
import type { CourseDetailStatus, ClassStatus, CourseStatus, ExamStatus } from "@/server/shared/enums";

/** Các cột của bảng `classes`. */
export type ClassRecord = {
  id: number;
  courseId: number;
  teacherId: number;
  adminId: number;
  name: string;
  status: ClassStatus;
  tuitionFee: number;
  depositAmount: number;
  minStudents: number;
  maxStudents: number;
  startDate: Date;
  endDate: Date;
  dateCreated: Date;
};

/** Một dòng trong danh sách lớp (Admin, giảng viên). */
export type ClassListItem = {
  id: number;
  name: string;
  status: ClassStatus;
  tuitionFee: number;
  depositAmount: number;
  minStudents: number;
  maxStudents: number;
  startDate: Date;
  endDate: Date;
  course: { id: number; name: string };
  teacherId: number;
  teacherName: string;
  teacherEmail: string;
  /** Số học viên đã cọc hoặc trả đủ (BR-08). */
  studentCount: number;
};

export type ExamSummary = { id: number; name: string | null; status: ExamStatus; maxAttempts: number };

/** Chi tiết lớp cho Admin (US-12). */
export type AdminClassDetail = ClassRecord & {
  course: { id: number; name: string; dateEnd: Date | null };
  teacherName: string;
  teacherEmail: string;
  adminName: string;
  exam: ExamSummary | null;
  studentCount: number;
  /** Quy tắc của service trả sẵn cho trang: lớp còn sửa được thông tin / còn đổi được giảng viên. */
  editable: boolean;
  canChangeTeacher: boolean;
};

/** Học viên trong lớp của giảng viên (US-13; có dữ liệu từ Sprint 3). */
export type ClassStudent = {
  id: number;
  name: string;
  email: string;
  enrollmentStatus: string;
  paymentStatus: string;
};

/** Chi tiết lớp cho giảng viên được phân công (US-13). */
export type TeacherClassDetail = ClassRecord & {
  course: {
    id: number;
    name: string;
    sections: { id: number; name: string; orderNo: number; lessonCount: number }[];
  };
  exam: { status: ExamStatus } | null;
  studentCount: number;
  students: ClassStudent[];
};

export type TeacherOption = { id: number; name: string; email: string };

export type CourseOption = { id: number; name: string; status: CourseStatus; dateEnd: Date | null };

/** Số liệu cho trang tổng quan của Admin. */
export type AdminOverview = {
  admins: number;
  teachers: number;
  students: number;
  publishedCourses: number;
  draftCourses: number;
  upcomingClasses: number;
  ongoingClasses: number;
  /** US-48: đơn còn hiệu lực, tiền đã thu thuần, tổng lương tháng hiện tại, việc đang chờ Admin. */
  enrollments: number;
  collectedNet: number;
  salaryThisMonth: number;
  pendingRequests: number;
  pendingFeedbacks: number;
};

/** US-49: tổng quan của giảng viên. */
export type TeacherOverview = {
  activeClasses: number;
  students: number;
  pendingExamAnswers: number;
  pendingQuizFiles: number;
  upcomingExams: {
    classId: number;
    className: string;
    name: string | null;
    openAt: Date | null;
    closeAt: Date | null;
  }[];
  openQuizzes: { id: number; classId: number; className: string; title: string; dueAt: Date | null }[];
};

/** Lớp sắp khai giảng ở trang chủ công khai. */
export type UpcomingClass = {
  id: number;
  name: string;
  startDate: Date;
  maxStudents: number;
  seatsLeft: number;
  teacherName: string;
  course: { id: number; name: string };
};

/** Số liệu công khai ở trang chủ. */
export type PublicStats = {
  publishedCourses: number;
  openClasses: number;
  teachers: number;
  students: number;
};

export type ClassListFilter = { status?: ClassStatus; courseId?: number };

/** Các trường Admin nhập khi mở / sửa lớp. */
export type ClassFields = {
  teacherId: number;
  name: string;
  tuitionFee: number;
  depositAmount: number;
  minStudents: number;
  maxStudents: number;
  startDate: Date;
  endDate: Date;
};

/** US-25, US-39: một dòng của bảng tiến độ / bảng điểm lớp. */
export type GradebookRow = {
  studentId: number;
  name: string;
  email: string;
  status: CourseDetailStatus;
  courseProcess: number;
  /** Điểm quá trình (trung bình quiz, G-12). */
  middleExamPoint: number | null;
  /** Điểm cuối kỳ (sau khi công bố, US-38). */
  lastExamPoint: number | null;
  /** Bài thi điểm cao nhất (mở chi tiết). */
  bestAnswerId: number | null;
};
