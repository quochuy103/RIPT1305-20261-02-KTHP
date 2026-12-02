# Chủ đề 04: Tích hợp ứng dụng thông qua REST API và cổng thông tin Portal

## Cấu trúc dự án

- `academic-api/` — NestJS + TypeORM + MySQL (`academic_db`), Port **3001**
- `finance-api/` — NestJS + TypeORM + MySQL (`finance_db`) + WebSocket, Port **3002**
- `payment-service/` — NestJS Public Payment Gateway (One-Time QR + Webhook), Port **3003**
- `portal-bff/` — NestJS API Gateway / BFF + JWT RBAC (không kết nối DB), Port **3000**
- `portal-web/` — React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui + React Router + React Hook Form + Zod + Zustand, Port **5173**
- `database/init.sql` — Script SQL tạo sẵn 2 database (`academic_db`, `finance_db`) và seed dữ liệu mẫu cho MySQL (cổng `3306`)
- `postman/Topic04_REST_API_Portal.postman_collection.json` — Postman Collection (dùng biến `{{baseUrl}}`)
- `docs/` — Tài liệu lý thuyết (`theory-and-architecture.md`) và sơ đồ (`images/flow.drawio`)

## Cách chạy nhanh

```bash
# 1. Cài đặt toàn bộ dependencies (nếu chưa cài)
npm run install:all

# 2. Chạy đồng thời cả 5 ứng dụng (tự bật Cloudflare Tunnel và tự gắn PAYMENT_PUBLIC_URL vào finance-api/.env)
npm run dev

# Hoặc chạy riêng Cloudflare Tunnel (tự động cập nhật PAYMENT_PUBLIC_URL vào finance-api/.env):
npm run tunnel

# Hoặc chạy 5 ứng dụng không bật Cloudflare Tunnel:
npm run dev:no-tunnel
```

Truy cập Portal tại: `http://localhost:5173`

## Kịch bản kiểm thử nhanh lỗi 1 API không phản hồi

1. Chạy riêng `academic-api` (`npm run dev:academic`), `portal-bff` (`npm run dev:bff`), `portal-web` (`npm run dev:web`) và **tắt `finance-api`**.
2. Tra cứu `SV001` trên Portal hoặc gọi `GET http://localhost:3000/api/finance/tuitions/SV001` trên Postman:
   - `Academic API` vẫn trả `200 OK` (Card Hồ sơ sinh viên hiển thị bình thường).
   - `Portal BFF` trả `503 Service Unavailable` cho route Finance (Card Học phí hiển thị thông báo tạm ngưng).
