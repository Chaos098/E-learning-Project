// TD-18: adapter Prisma gửi và đọc mốc giờ (TIMESTAMPTZ) theo giờ UTC nhưng không kèm múi giờ. Nếu phiên kết nối chạy
// múi giờ khác (CSDL Docker đặt TZ Asia/Ho_Chi_Minh), giá trị lưu xuống bị lệch so với `now()` và hàm giờ trong SQL.
// Mọi kết nối của ứng dụng, seed và script đều đặt phiên ở UTC; giờ Việt Nam chỉ dùng khi hiển thị (BR-25).
export const PG_SESSION_OPTIONS = "-c TimeZone=UTC";
