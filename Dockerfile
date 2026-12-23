# Đóng gói ứng dụng để chạy bằng Docker Compose trên máy cá nhân (NFR-09). Chạy: npm run docker:up
FROM node:24-alpine AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# `postinstall` chạy `prisma generate`; lệnh này chỉ đọc schema, không kết nối CSDL.
RUN npm ci --no-audit --no-fund

# Cập nhật CSDL và nạp dữ liệu mẫu, chạy một lần trước khi ứng dụng khởi động.
FROM deps AS migrate
COPY tsconfig.json ./
COPY src ./src
RUN npx prisma generate
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed"]

FROM deps AS build
COPY . .
RUN npx prisma generate
# Giới hạn file tải lên được ghi vào cấu hình của Next lúc build.
ARG UPLOAD_MAX_MB=10
ENV UPLOAD_MAX_MB=$UPLOAD_MAX_MB NEXT_OUTPUT=standalone NODE_OPTIONS=--max-old-space-size=2048
RUN npm run build

FROM node:24-alpine AS app
WORKDIR /app
ARG UPLOAD_MAX_MB=10
ENV NODE_ENV=production UPLOAD_MAX_MB=$UPLOAD_MAX_MB NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 UPLOAD_DIR=/app/uploads TZ=Asia/Ho_Chi_Minh
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 3000
CMD ["node", "server.js"]
