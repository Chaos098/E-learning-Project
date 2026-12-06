-- BR-39 (B10): email không phân biệt hoa / thường. Ứng dụng đã chuyển email về chữ thường khi nhập;
-- chỉ mục này chặn ở CSDL cả dữ liệu ghi bằng script hoặc nạp file (Prisma không khai báo được chỉ mục biểu thức).
UPDATE "user" SET "email" = lower(trim("email")) WHERE "email" <> lower(trim("email"));
CREATE UNIQUE INDEX "user_email_lower_key" ON "user" (lower("email"));
